#!/usr/bin/env python3
"""Minimal-visual-beat Qwen3-TTS synthesizer with incremental cache, tail safety check, and exact timeline/SRT output.

Usage:
  python3 tts_sync.py --lines lines.json --out-dir project/audio/ep01
  python3 tts_sync.py --lines lines.json --out-dir project/audio/ep01 --mix narration.wav --srt captions.srt
"""
import argparse
import array
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TTS_SCRIPT = ROOT / 'scripts/qwen3_tts.py'
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
if str(Path(__file__).resolve().parent) not in sys.path:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
try:
    from workbench.runtime import ensure_macos_path
    ensure_macos_path()
except Exception:
    for _p in ('/opt/homebrew/bin', '/usr/local/bin'):
        if os.path.isdir(_p) and _p not in os.environ.get('PATH', '').split(os.pathsep):
            os.environ['PATH'] = os.environ.get('PATH', '') + os.pathsep + _p


def sha_text(voice: str, text: str) -> str:
    return hashlib.sha256(f'{voice}\0{text.strip()}'.encode('utf-8')).hexdigest()


def probe_wav(wav: Path) -> dict:
    out = subprocess.check_output(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=sample_rate,channels', '-of', 'json', str(wav)],
        text=True,
    )
    data = json.loads(out)
    stream = (data.get('streams') or [{}])[0]
    return {
        'duration': float(data['format']['duration']),
        'sample_rate': int(stream.get('sample_rate', 24000)),
        'channels': int(stream.get('channels', 1)),
    }


def check_tail_energy(wav: Path, sample_rate: int = None) -> dict:
    """Measure final 30ms & 80ms RMS to catch abrupt mid-syllable EOS/decode cutoffs, plus speech onset/end bounds."""
    sr = sample_rate or probe_wav(wav)['sample_rate']
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(wav), '-ac', '1', '-f', 'f32le', '-'])
    try:
        import numpy as np
        samples = np.frombuffer(raw, dtype='<f4')
        total_dur = len(samples) / float(sr) if sr else 0.0
        peak = float(np.max(np.abs(samples))) if len(samples) else 0.0
        tail_n = min(len(samples), int(sr * 0.08))
        tail_rms = float(np.sqrt(np.mean(samples[-tail_n:] ** 2))) if tail_n else 0.0
        tail_db = 20.0 * math.log10(max(tail_rms, 1e-7))
        tail30_n = min(len(samples), int(sr * 0.03))
        tail30_rms = float(np.sqrt(np.mean(samples[-tail30_n:] ** 2))) if tail30_n else 0.0
        tail30_db = 20.0 * math.log10(max(tail30_rms, 1e-7))
        abrupt = (tail_db > -20.0) or (tail30_db > -24.0)

        win_n = max(1, int(sr * 0.01))
        n_wins = len(samples) // win_n
        onset_sec = 0.0
        speech_end_sec = total_dur
        if n_wins > 0:
            frames = samples[:n_wins * win_n].reshape(n_wins, win_n)
            rms = np.sqrt(np.mean(frames ** 2, axis=1))
            thresh = max(0.012, peak * 0.035)
            active = np.where(rms >= thresh)[0]
            if len(active):
                onset_sec = min(float(active[0]) * 0.01, total_dur * 0.45)
                speech_end_sec = min(total_dur, float(active[-1] + 1) * 0.01)
    except ImportError:
        # Pure-Python fallback when numpy is unavailable (BUG-008)
        samples = array.array('f')
        samples.frombytes(raw[:(len(raw) // 4) * 4])
        if sys.byteorder != 'little':
            samples.byteswap()
        n = len(samples)
        total_dur = n / float(sr) if sr else 0.0
        peak = max((abs(s) for s in samples), default=0.0)
        tail_n = min(n, int(sr * 0.08))
        tail_rms = math.sqrt(sum(s * s for s in samples[-tail_n:]) / tail_n) if tail_n else 0.0
        tail_db = 20.0 * math.log10(max(tail_rms, 1e-7))
        tail30_n = min(n, int(sr * 0.03))
        tail30_rms = math.sqrt(sum(s * s for s in samples[-tail30_n:]) / tail30_n) if tail30_n else 0.0
        tail30_db = 20.0 * math.log10(max(tail30_rms, 1e-7))
        abrupt = (tail_db > -20.0) or (tail30_db > -24.0)

        win_n = max(1, int(sr * 0.01))
        n_wins = n // win_n
        onset_sec = 0.0
        speech_end_sec = total_dur
        if n_wins > 0:
            thresh = max(0.012, peak * 0.035)
            first_act = None
            last_act = None
            for wi in range(n_wins):
                seg = samples[wi * win_n:(wi + 1) * win_n]
                w_rms = math.sqrt(sum(s * s for s in seg) / win_n)
                if w_rms >= thresh:
                    if first_act is None:
                        first_act = wi
                    last_act = wi
            if first_act is not None:
                onset_sec = min(float(first_act) * 0.01, total_dur * 0.45)
                speech_end_sec = min(total_dur, float(last_act + 1) * 0.01)

    return {
        'peak_linear': round(peak, 4),
        'tail_80ms_db': round(tail_db, 2),
        'tail_30ms_db': round(tail30_db, 2),
        'abrupt_cutoff_warning': abrupt,
        'speech_onset_sec': round(onset_sec, 3),
        'speech_end_sec': round(max(speech_end_sec, onset_sec + 0.05), 3),
    }


def compute_phrase_anchors(text: str, speech_start: float, speech_end: float, cue_words: list = None) -> dict:
    """Estimate intra-beat timestamps for explicit cue_words (and clauses) inside [speech_start, speech_end]."""
    raw = str(text or '').strip()
    span = max(0.08, float(speech_end) - float(speech_start))
    # Build character-level weighted cumulative time map (punctuation gets small pause weight)
    import unicodedata
    weights = []
    clean_chars = []
    clean_to_raw = []
    for idx, ch in enumerate(raw):
        if ch.isspace():
            weights.append(0.15)
        elif unicodedata.category(ch).startswith('P'):
            weights.append(0.75 if ch in '，。！？；：——' else 0.25)
        else:
            weights.append(1.0)
            clean_chars.append(ch.lower())
            clean_to_raw.append(idx)
    total_w = sum(weights) or 1.0
    cum = []
    acc = 0.0
    for w in weights:
        cum.append(acc / total_w)
        acc += w
    clean_str = ''.join(clean_chars)

    anchors = {}
    for phrase in (cue_words or []):
        ph = str(phrase or '').strip()
        if not ph:
            continue
        clean_ph = _strip_all_punctuation(ph).replace(' ', '').lower()
        if not clean_ph:
            continue
        pos = clean_str.find(clean_ph)
        if pos >= 0:
            raw_idx = clean_to_raw[pos]
            anchors[ph] = round(speech_start + span * cum[raw_idx], 3)
    return anchors


ROLE_PREFIX_RE = re.compile(
    r'^(?:(?:旁白|讲师|主播|主持人|老师|店长|黑衣店长|店员|蓝衣店员|导购|销售|顾问|客服|顾客|客户|老板|采购|行政|财务|经理|主管|员工|新人|学员|路人|[甲乙丙丁AB]|小[\u4e00-\u9fff]|[\u4e00-\u9fff]{1,2}(?:工|总|姐|哥|叔|姨|经理|主管|店长|店员|老师|先生|女士|同学))(?:[（(][^）)]{1,14}[）)])?|[\u4e00-\u9fffA-Za-z0-9]{1,6}[（(][^）)]{1,14}[）)])\s*[：:]\s*'
)


def detect_role_prefix(text: str) -> str:
    """Return matched speaker/role prefix (e.g. '蓝衣店员：') if accidentally embedded in spoken/subtitle text."""
    m = ROLE_PREFIX_RE.match(str(text or '').strip())
    return m.group(0).strip() if m else ''


def strip_role_prefix(text: str) -> str:
    """Strip any leading speaker/role prefix so role names never leak into SRT captions or TTS speech."""
    return ROLE_PREFIX_RE.sub('', str(text or '').strip()).strip()


def _strip_all_punctuation(text: str) -> str:
    """Strip decorative punctuation for caption display while preserving semantic symbols (%, decimal ., +, X-POS)
    and converting pause marks (、，；：) into clean spacing so clauses never glue together."""
    import unicodedata
    s = strip_role_prefix(text)
    out = []
    n = len(s)
    for i, ch in enumerate(s):
        prev_c = s[i - 1] if i > 0 else ''
        next_c = s[i + 1] if i + 1 < n else ''
        # Preserve semantic business symbols: %, decimal point (4.0), plus (AppleCare+, T+1), hyphenated tokens (X-POS)
        if ch == '%' or ch == '+':
            out.append(ch)
            continue
        if ch == '.' and prev_c.isdigit() and next_c.isdigit():
            out.append('.')
            continue
        if ch == ',' and prev_c.isdigit() and next_c.isdigit():
            out.append(',')
            continue
        if ch == '-' and (prev_c.isalnum() and next_c.isalnum()):
            out.append('-')
            continue
        if ch in '，、；：；—–/':
            out.append(' ')
            continue
        if unicodedata.category(ch).startswith('P'):
            out.append(' ' if ch in '。！？!?' else '')
        else:
            out.append(ch)
    res = re.sub(r'\s+', ' ', ''.join(out)).strip()
    # Add subtle breathing space between %/ASCII-num and adjacent CJK characters so '3%Mac' or '10%保护壳' never collide
    res = re.sub(r'([0-9%A-Za-z+])([\u4e00-\u9fff])', r'\1 \2', res)
    res = re.sub(r'([\u4e00-\u9fff])([0-9A-Za-z])', r'\1 \2', res)
    return re.sub(r'\s+', ' ', res).strip()


_ZH_CHAPTER_DIGITS = {'1': '一', '2': '二', '3': '三', '4': '四', '5': '五', '6': '六', '7': '七', '8': '八', '9': '九'}


def prepare_tts_text(spoken: str) -> str:
    """Ensure clean single sentence-final punctuation for Qwen3-TTS without malformed '，。' / '——。' pairs."""
    s = str(spoken or '').strip()
    if not s:
        return s
    # Replace dangling continuation punctuation (comma/pause/colon/semicolon/dash) with a clean full stop
    cleaned = re.sub(r'[，,、：:；;—–\-]+$', '', s).rstrip()
    if not cleaned:
        return s
    # Already ends cleanly with terminal punctuation (or closing quote right after terminal punctuation)
    if cleaned[-1] in '。！？.!?…':
        return cleaned
    if len(cleaned) >= 2 and cleaned[-1] in '”」』》）】"\'' and cleaned[-2] in '。！？.!?…':
        return cleaned
    return cleaned + '。'


def normalize_spoken_text(text: str) -> str:
    """Normalize display text into natural Chinese spoken text for TTS without altering captions.

    - Pronounce 'WOW' as '哇哦' instead of awkward English spelling.
    - Drop leading zeros in chapter labels ('第 01 节' -> '第一节', '第 02 节' -> '第二节').
    """
    spoken = str(text or '').strip()
    spoken = re.sub(r'\s*\bWOW\b\s*', '哇哦', spoken, flags=re.IGNORECASE)
    spoken = re.sub(r'第\s*0([1-9])\s*节', lambda m: f'第{_ZH_CHAPTER_DIGITS[m.group(1)]}节', spoken)
    return spoken


def _cjk_char_len(s: str) -> float:
    """Visual character width in CJK em units (CJK=1.0, ASCII/digit/symbol=0.55)."""
    total = 0.0
    for ch in re.sub(r'\s+', '', str(s or '')):
        total += 1.0 if ord(ch) > 127 else 0.55
    return total


def _split_long_clause(clause: str, max_chars: float = 16.0) -> list:
    if _cjk_char_len(clause) <= max_chars:
        return [clause]
    # Prefer splitting at existing spaces (from 顿号、/pause) near the middle
    tokens = [t for t in clause.split(' ') if t]
    if len(tokens) >= 2:
        best_idx, best_diff = 1, 999.0
        total = sum(_cjk_char_len(t) for t in tokens)
        acc = 0.0
        for idx in range(1, len(tokens)):
            acc += _cjk_char_len(tokens[idx - 1])
            diff = abs(acc - total / 2)
            if diff < best_diff:
                best_diff = diff
                best_idx = idx
        left = ' '.join(tokens[:best_idx]).strip()
        right = ' '.join(tokens[best_idx:]).strip()
        if left and right:
            return _split_long_clause(left, max_chars) + _split_long_clause(right, max_chars)
    # Fallback: split near middle on safe Chinese connectors without cutting numbers/ASCII words
    mid = len(clause) // 2
    for delta in range(0, max(2, len(clause) // 3)):
        for pos in (mid + delta, mid - delta):
            if 4 <= pos <= len(clause) - 4:
                if clause[pos - 1] in '和与或但就再并把给向在的了':
                    return [clause[:pos].strip(), clause[pos:].strip()]
    return [clause]


def _list_available_tts_voices() -> set:
    """Query qwen3_tts.py --list-voices once for fail-fast voice validation (BUG-08)."""
    if not TTS_SCRIPT.is_file():
        return set()
    try:
        out = subprocess.check_output([sys.executable, str(TTS_SCRIPT), '--list-voices'], text=True, stderr=subprocess.DEVNULL, timeout=15)
        voices = set()
        # qwen3_tts.py --list-voices emits a JSON catalog (profiles / local_profiles),
        # not a plain line list. Parse the JSON first; keep the line parser only as a
        # fallback for a line-oriented variant, and never let numeric seed windows
        # (e.g. "  9.1," inside a clip-seconds array) be mistaken for voice ids.
        try:
            catalog = json.loads(out)
        except ValueError:
            catalog = None
        if isinstance(catalog, dict):
            for key in ('profiles', 'voices'):
                for name in (catalog.get(key) or {}):
                    voices.add(str(name))
            for rec in (catalog.get('local_profiles') or []):
                if isinstance(rec, dict) and rec.get('id'):
                    voices.add(str(rec['id']))
            if catalog.get('default'):
                voices.add(str(catalog['default']))
            return voices
        for ln in out.splitlines():
            s = ln.strip()
            if not s or s.startswith('#') or s.startswith('='):
                continue
            if re.fullmatch(r'[-*\s]*\d+(?:\.\d+)?,?', s):
                continue
            m = re.match(r'^[-*\s]*([A-Za-z\u4e00-\u9fff][A-Za-z0-9_\-\u4e00-\u9fff]*)\s*$', s)
            if m:
                voices.add(m.group(1))
        return voices
    except Exception:
        return set()


def split_single_line_captions(text: str, start: float, duration: float, max_chars: float = 16.0, explicit_chunks: list = None) -> list:
    """v2.3.0: Honor author-curated caption_chunks first so clauses never break mid-phrase (e.g. '第一...第二').
    Falls back to natural breathing-clause splitting when caption_chunks is absent."""
    chunks = []
    if isinstance(explicit_chunks, list) and explicit_chunks:
        for item in explicit_chunks:
            cp = _strip_all_punctuation(str(item or '').strip())
            # Strip spaces between adjacent CJK characters so verify_delivery never flags CJK-space-CJK holes
            cp = re.sub(r'([\u4e00-\u9fff])\s+([\u4e00-\u9fff])', r'\1\2', cp)
            if cp:
                chunks.append(cp)

    if not chunks:
        raw_parts = [s.strip() for s in re.split(r'(?<=[，。！？；：——])', str(text or '').strip()) if s.strip()]
        clean_parts = []
        for part in raw_parts:
            cp = _strip_all_punctuation(part)
            if cp:
                clean_parts.extend(_split_long_clause(cp, max_chars=max_chars))

        # Merge only ultra-short fragments (<=4 em) with neighbor when combined <= 15 em,
        # never gluing a leading ordinal ('第一'/'第二'/'第三'/'缺一条') onto the tail of the previous clause.
        for cp in clean_parts:
            is_lead_marker = bool(re.match(r'^(?:第[一二三四五六七八九十0-9]+|缺一条|记住|注意)', cp))
            if (chunks and not is_lead_marker
                    and (_cjk_char_len(chunks[-1]) <= 4.0 or _cjk_char_len(cp) <= 4.0)
                    and (_cjk_char_len(chunks[-1]) + _cjk_char_len(cp) <= 15.0)):
                chunks[-1] = f'{chunks[-1]}  {cp}'
            else:
                chunks.append(cp)

        # Guard minimum readable duration (>= 0.62s for any single cue when mergeable <= 18 em)
        while len(chunks) > 1:
            total_w = sum(max(1.0, _cjk_char_len(c)) for c in chunks) or 1.0
            spans = [duration * (max(1.0, _cjk_char_len(c)) / total_w) for c in chunks]
            min_i = min(range(len(spans)), key=lambda i: spans[i])
            if spans[min_i] >= 0.62:
                break
            cands = []
            if min_i > 0:
                cands.append((min_i - 1, _cjk_char_len(chunks[min_i - 1]) + _cjk_char_len(chunks[min_i])))
            if min_i + 1 < len(chunks):
                cands.append((min_i, _cjk_char_len(chunks[min_i]) + _cjk_char_len(chunks[min_i + 1])))
            best_pos, comb_len = min(cands, key=lambda x: x[1])
            if comb_len > 18.5:
                break
            chunks[best_pos:best_pos + 2] = [f'{chunks[best_pos]}  {chunks[best_pos + 1]}']

    if not chunks:
        cleaned = _strip_all_punctuation(text)
        if cleaned:
            chunks = _split_long_clause(cleaned, max_chars=max_chars)
    total_len = sum(max(1.0, _cjk_char_len(c)) for c in chunks) or 1.0
    cursor = start
    cues = []
    for chunk in chunks:
        span = duration * (max(1.0, _cjk_char_len(chunk)) / total_len)
        cues.append({'start': round(cursor, 3), 'end': round(cursor + span, 3), 'text': chunk})
        cursor += span
    return cues


def check_script_fidelity(source_text: str, lines: list, min_ratio: float = 0.88) -> dict:
    """v2.2.0: Verify that beat-split lines faithfully preserve an approved full script without silent truncation."""
    # Strip markdown headings/separators from source script
    src_body_lines = []
    for ln in str(source_text or '').splitlines():
        s = ln.strip()
        if not s or s.startswith('#') or s.startswith('---'):
            continue
        src_body_lines.append(s)
    src_clean = re.sub(r'[^\u4e00-\u9fffA-Za-z0-9%.+]+', '', ''.join(src_body_lines))
    dst_clean = re.sub(r'[^\u4e00-\u9fffA-Za-z0-9%.+]+', '', ''.join(str(x.get('text') or '') for x in (lines or [])))
    ratio = (len(dst_clean) / len(src_clean)) if src_clean else 1.0
    src_pcts = set(re.findall(r'\d+(?:\.\d+)?%', ''.join(src_body_lines)))
    dst_pcts = set(re.findall(r'\d+(?:\.\d+)?%', ' '.join(str(x.get('text') or '') for x in (lines or []))))
    missing_pcts = sorted(src_pcts - dst_pcts)
    src_nums = set(re.findall(r'\d[\d,]*(?:\.\d+)?', ''.join(src_body_lines)))
    dst_joined = ' '.join(str(x.get('text') or '') for x in (lines or []))
    dst_nums_norm = {n.replace(',', '') for n in re.findall(r'\d[\d,]*(?:\.\d+)?', dst_joined)}
    missing_nums = sorted({n for n in src_nums if len(n.replace(',', '')) >= 3 and n.replace(',', '') not in dst_nums_norm})
    ok = ratio >= min_ratio and not missing_pcts
    return {
        'ok': ok,
        'source_chars': len(src_clean),
        'lines_chars': len(dst_clean),
        'retention_ratio': round(ratio, 3),
        'missing_percents': missing_pcts,
        'missing_key_numbers': missing_nums[:20],
    }


def fmt_srt(sec: float) -> str:
    ms = max(0, round(sec * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


def synthesize_beats(lines: list, out_dir: Path, gap_seconds: float = 0.22,
                     lead_seconds: float = 0.18, tail_pad_seconds: float = 0.30,
                     mix_out: Path = None, srt_out: Path = None, no_punctuation: bool = True,
                     max_beat_chars: int = 36, max_beat_seconds: float = 7.5,
                     max_screen_chars: int = 35, strict_beats: bool = False,
                     normalize_spoken: bool = True, timeline_out: Path = None,
                     state_json: Path = None, allow_bypass_gate: bool = False,
                     allow_dialect: bool = False) -> dict:
    """Synthesize 1-beat-1-visual Qwen3-TTS clips, check tail safety and beat granularity, and emit manifest + aligned_timeline + SRT."""
    if state_json is not None:
        import gate_guard
        gate_guard.enforce_gate(state_json, '05_audio', allow_bypass=allow_bypass_gate)
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = out_dir / 'audio_manifest.json'
    previous = {}
    if manifest_path.is_file():
        try:
            old = json.loads(manifest_path.read_text(encoding='utf-8'))
            previous = {row['id']: row for row in old.get('lines', []) if isinstance(row, dict) and row.get('id')}
        except (ValueError, KeyError):
            previous = {}

    entries = []
    cursor = lead_seconds
    all_cues = []
    warnings = []
    beat_errors = []
    valid_voices = _list_available_tts_voices()

    DIALECT_VOICES = {'Dylan': '北京方言', 'Eric': '四川方言'}
    for beat_idx, item in enumerate(lines):
        lid = str(item['id'])
        voice = str(item.get('voice', 'didi'))
        if voice in DIALECT_VOICES and not allow_dialect:
            raise ValueError(
                f'{lid}: 音色 "{voice}" 为{DIALECT_VOICES[voice]}预设，标准普通话企培课程禁用方言音色；请改用普通话男声（didi / B2 / Ryan / Uncle_Fu）或女声（pipi / Vivian / Serena）'
            )
        if valid_voices and voice not in valid_voices:
            raise ValueError(f'{lid}: 无效音色 "{voice}"，可用音色请运行 qwen3_tts.py --list-voices（已知：{sorted(valid_voices)[:12]}）')
        role = str(item.get('role', '旁白'))
        text = str(item['text']).strip()
        if not text:
            raise ValueError(f'分镜配音文本为空: {lid}')
        role_prefix = detect_role_prefix(text)
        if role_prefix:
            msg = f'{lid}: 口播/字幕正文包含角色名前缀 "{role_prefix}"，请移至 role / speaker_id 字段，严禁把角色名写入字幕与配音'
            warnings.append(msg)
            beat_errors.append(msg)
            text = strip_role_prefix(text)
        clean_text = _strip_all_punctuation(text).replace(' ', '')
        clean_len = len(clean_text)
        if clean_len > max_beat_chars:
            msg = f'{lid}: 口播过长 ({clean_len} 字 > {max_beat_chars})，建议拆分为多个独立视觉意象 Beat 以防退化为 PPT'
            warnings.append(msg)
            beat_errors.append(msg)
        screen_text = str(item.get('screen_text', '')).strip()
        if screen_text:
            screen_len = len(_strip_all_punctuation(screen_text).replace(' ', ''))
            if screen_len > max_screen_chars:
                msg = f'{lid}: 同屏正文过密 ({screen_len} 字 > {max_screen_chars})，请精简为锚点词交由口播展开'
                warnings.append(msg)
                beat_errors.append(msg)

        # v8.0.0: Block mechanical sub-beat splitting that clones identical scene & params without distinct visual_cue
        if beat_idx > 0:
            prev_item = lines[beat_idx - 1]
            cur_scene = item.get('scene_id') or item.get('scene')
            prev_scene = prev_item.get('scene_id') or prev_item.get('scene')
            if cur_scene and cur_scene == prev_scene:
                p_cur = {k: v for k, v in (item.get('params') or {}).items() if k not in ('sub_idx', 'sub_total')}
                p_prev = {k: v for k, v in (prev_item.get('params') or {}).items() if k not in ('sub_idx', 'sub_total')}
                cur_cue = str(item.get('visual_cue', '')).strip()
                prev_cue = str(prev_item.get('visual_cue', '')).strip()
                if p_cur == p_prev and (not cur_cue or cur_cue == prev_cue):
                    msg = f'{lid}: 与上一条 {prev_item.get("id")} 场景及参数完全雷同且无独立 visual_cue，禁止机械拆句后重播同一画面'
                    warnings.append(msg)
                    beat_errors.append(msg)

        # v8.0.0: Check dialogue bubble alignment with spoken audio
        params_dict = item.get('params') or {}
        bubble_txt = str(item.get('speaker_bubble') or params_dict.get('bubble') or '').strip()
        if bubble_txt:
            if role == '旁白' and not params_dict.get('narrator_quote'):
                msg = f'{lid}: 旁白口播却挂载了角色对话气泡（{bubble_txt[:16]}），请核对说话人与音频角色是否匹配'
                warnings.append(msg)
                beat_errors.append(msg)
            clean_bubble = _strip_all_punctuation(bubble_txt).replace(' ', '')
            if clean_bubble and clean_text:
                overlap = sum(1 for ch in set(clean_bubble) if ch in clean_text) / max(1, len(set(clean_bubble)))
                if overlap < 0.25:
                    msg = f'{lid}: 对话气泡文案与本条口播内容不匹配（重合度 {overlap:.0%}），禁止跨句沿用旧气泡'
                    warnings.append(msg)
                    beat_errors.append(msg)
        raw_override = item.get('tts_text')
        if raw_override is not None and str(raw_override).strip():
            spoken = str(raw_override).strip()
        else:
            spoken = normalize_spoken_text(text) if normalize_spoken else text
        digest = sha_text(voice, spoken)
        txt_file = out_dir / f'{lid}.txt'
        wav_file = out_dir / f'{lid}.wav'
        prev = previous.get(lid, {})
        reuse = (prev.get('text_voice_sha256') == digest and wav_file.is_file() and wav_file.stat().st_size > 2000)
        if reuse:
            try:
                if check_tail_energy(wav_file)['abrupt_cutoff_warning']:
                    reuse = False
            except Exception:
                reuse = False
        if not reuse:
            for old_artifact in [wav_file, wav_file.with_suffix('.wav.json'), wav_file.with_name(f'{lid}.raw.wav')]:
                if old_artifact.exists():
                    old_artifact.unlink()
            tts_text = prepare_tts_text(spoken)
            txt_file.write_text(tts_text, encoding='utf-8')
            cmd = [sys.executable, str(TTS_SCRIPT), '--voice', voice, '--text-file', str(txt_file), '--out', str(wav_file)]
            if item.get('delivery_rate') is not None:
                cmd += ['--delivery-rate', str(item['delivery_rate'])]
            subprocess.run(cmd, check=True)
            best_tail = check_tail_energy(wav_file)
            if best_tail['abrupt_cutoff_warning']:
                for alt_seed in (20261021, 20261022, 20261023, 20261024):
                    cand = out_dir / f'{lid}.retry_{alt_seed}.wav'
                    for old_c in [cand, cand.with_suffix('.wav.json'), cand.with_name(f'{lid}.retry_{alt_seed}.raw.wav')]:
                        if old_c.exists():
                            old_c.unlink()
                    retry_cmd = [sys.executable, str(TTS_SCRIPT), '--voice', voice, '--seed', str(alt_seed), '--text-file', str(txt_file), '--out', str(cand)]
                    if item.get('delivery_rate') is not None:
                        retry_cmd += ['--delivery-rate', str(item['delivery_rate'])]
                    subprocess.run(retry_cmd, check=True)
                    cand_tail = check_tail_energy(cand)
                    if max(cand_tail['tail_80ms_db'], cand_tail['tail_30ms_db']) < max(best_tail['tail_80ms_db'], best_tail['tail_30ms_db']):
                        cand.replace(wav_file)
                        best_tail = cand_tail
                    for old_c in [cand, cand.with_suffix('.wav.json'), cand.with_name(f'{lid}.retry_{alt_seed}.raw.wav')]:
                        if old_c.exists():
                            old_c.unlink()
                    if not best_tail['abrupt_cutoff_warning']:
                        break
        info = probe_wav(wav_file)
        tail = check_tail_energy(wav_file, sample_rate=info['sample_rate'])
        if tail['abrupt_cutoff_warning']:
            warnings.append(
                f'{lid}: 尾部能量偏高 (80ms={tail["tail_80ms_db"]} dB, 30ms={tail["tail_30ms_db"]} dB)，建议人工听检确认末字未截断'
            )
        if info['duration'] > max_beat_seconds:
            msg = f'{lid}: 音频时长 {info["duration"]:.2f}s 超过 {max_beat_seconds:.1f}s，单镜易滞留成 PPT'
            warnings.append(msg)
            beat_errors.append(msg)
        start = round(cursor, 3)
        end = round(cursor + info['duration'], 3)
        onset_sec = float(tail.get('speech_onset_sec', 0.0))
        speech_start = round(start + onset_sec, 3)
        speech_end = round(min(end, max(speech_start + 0.08, start + float(tail.get('speech_end_sec', info['duration'])))), 3)
        cue_words = item.get('cue_words') or []
        anchors = compute_phrase_anchors(text, speech_start, speech_end, cue_words) if cue_words else {}
        explicit_chunks = item.get('caption_chunks') if isinstance(item.get('caption_chunks'), list) else None
        cues = split_single_line_captions(text, speech_start, max(0.08, speech_end - speech_start), explicit_chunks=explicit_chunks) if no_punctuation else [
            {'start': speech_start, 'end': speech_end, 'text': text}
        ]
        all_cues.extend(cues)
        entry = {
            'id': lid,
            'beat_index': beat_idx,
            'voice': voice,
            'role': role,
            'text': text,
            'text_chars': clean_len,
            'text_voice_sha256': digest,
            'wav': str(wav_file),
            'reused': reuse,
            'start': start,
            'end': end,
            'speech_onset_sec': round(onset_sec, 3),
            'speech_start': speech_start,
            'speech_end': speech_end,
            'duration': round(info['duration'], 3),
            'tail_check': tail,
        }
        if anchors:
            entry['anchors'] = anchors
        if spoken != text:
            entry['tts_text'] = spoken
        for optional_key in (
            'scene_id', 'scene', 'speaker_id', 'speaker_label', 'caption_chunks',
            'layout_kind', 'visual_cue', 'visual_metaphor', 'visual_intent', 'media_refs',
            'screen_text', 'scene_tag', 'speaker_bubble', 'params', 'sfx', 'flower_text',
            'cue_words', 'audio_lead_sec',
        ):
            if item.get(optional_key) is not None:
                entry[optional_key] = item[optional_key]
        entries.append(entry)
        cursor = end + gap_seconds

    if strict_beats and beat_errors:
        raise ValueError('Strict Beat 校验未通过:\n' + '\n'.join(beat_errors))

    total_duration = round(cursor - gap_seconds + tail_pad_seconds, 3) if entries else 0.0
    manifest = {
        'schema': 'kgxc-tts-sync/1',
        'total_duration': total_duration,
        'gap_seconds': gap_seconds,
        'lead_seconds': lead_seconds,
        'tail_pad_seconds': tail_pad_seconds,
        'warnings': warnings,
        'lines': entries,
    }

    if mix_out and entries:
        mix_out.parent.mkdir(parents=True, exist_ok=True)
        cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'anullsrc=r=48000:cl=stereo:d={total_duration:.3f}']
        filters = []
        mix_inputs = ['[0:a]']
        for idx, entry in enumerate(entries, start=1):
            cmd += ['-i', entry['wav']]
            # Support J-cut / L-cut audio_lead_sec (BUG-005): positive leads audio ahead of visual cut
            lead_shift = float(entry.get('audio_lead_sec') or 0.0)
            delay_ms = max(0, round((entry['start'] - lead_shift) * 1000))
            filters.append(f'[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={delay_ms}|{delay_ms}[a{idx}]')
            mix_inputs.append(f'[a{idx}]')
        filters.append(f'{"".join(mix_inputs)}amix=inputs={len(mix_inputs)}:duration=longest:normalize=0,alimiter=limit=0.95:level=0[out]')
        cmd += ['-filter_complex', ';'.join(filters), '-map', '[out]', '-c:a', 'pcm_s24le', '-ar', '48000', str(mix_out)]
        subprocess.run(cmd, check=True)
        manifest['mix_wav'] = str(mix_out)

    if srt_out:
        srt_out.parent.mkdir(parents=True, exist_ok=True)
        srt_text = ''.join(
            f'{i}\n{fmt_srt(c["start"])} --> {fmt_srt(c["end"])}\n{c["text"]}\n\n'
            for i, c in enumerate(all_cues, start=1)
        )
        srt_out.write_text(srt_text, encoding='utf-8')
        manifest['srt'] = str(srt_out)

    # Emit canonical aligned_timeline.json (BUG-007) for Stage 4/5 audio-driven scene alignment
    resolved_timeline = timeline_out if timeline_out is not None else (out_dir / 'aligned_timeline.json')
    scene_groups = []
    for entry in entries:
        sid = entry.get('scene_id') or entry.get('scene') or entry['id']
        if scene_groups and scene_groups[-1]['scene_id'] == sid:
            scene_groups[-1]['end'] = max(scene_groups[-1]['end'], entry['end'])
            scene_groups[-1]['beats'].append(entry['id'])
        else:
            scene_groups.append({
                'scene_id': sid,
                'start': entry['start'],
                'end': entry['end'],
                'audio_lead_sec': float(entry.get('audio_lead_sec') or 0.0),
                'beats': [entry['id']],
            })
    for sg in scene_groups:
        sg['duration'] = round(max(0.0, sg['end'] - sg['start']), 3)
    aligned_timeline = {
        'schema': 'kgxc-aligned-timeline/1',
        'total_duration': total_duration,
        'gap_seconds': gap_seconds,
        'lead_seconds': lead_seconds,
        'tail_pad_seconds': tail_pad_seconds,
        'scenes': scene_groups,
        'lines': [
            {
                'id': e['id'],
                'scene_id': e.get('scene_id') or e.get('scene'),
                'role': e.get('role'),
                'speaker_id': e.get('speaker_id'),
                'speaker_label': e.get('speaker_label'),
                'voice': e.get('voice'),
                'start': e['start'],
                'end': e['end'],
                'speech_start': e['speech_start'],
                'speech_end': e['speech_end'],
                'duration': e['duration'],
                'audio_lead_sec': float(e.get('audio_lead_sec') or 0.0),
                'anchors': e.get('anchors') or {},
                'text': e['text'],
            }
            for e in entries
        ],
    }
    resolved_timeline.parent.mkdir(parents=True, exist_ok=True)
    resolved_timeline.write_text(json.dumps(aligned_timeline, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    manifest['aligned_timeline'] = str(resolved_timeline)

    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return manifest


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--lines', type=Path, required=True, help='JSON file with list of {id, voice, role, text}')
    p.add_argument('--out-dir', type=Path, required=True)
    p.add_argument('--gap', type=float, default=0.22)
    p.add_argument('--lead', type=float, default=0.18)
    p.add_argument('--tail-pad', type=float, default=0.30)
    p.add_argument('--mix', type=Path, help='Optional output path for mixed 48kHz stereo WAV')
    p.add_argument('--srt', type=Path, help='Optional output path for synchronized single-line SRT')
    p.add_argument('--timeline-out', type=Path, help='Output path for aligned_timeline.json (default: <out-dir>/aligned_timeline.json)')
    p.add_argument('--state-json', type=Path, help='Optional versions/vX/state.json to enforce 05_audio gate')
    p.add_argument('--allow-bypass-gate', action='store_true', help='Warn only if prerequisite gates are not approved')
    p.add_argument('--max-beat-chars', type=int, default=28)
    p.add_argument('--max-beat-seconds', type=float, default=5.8)
    p.add_argument('--max-screen-chars', type=int, default=35)
    p.add_argument('--strict-beats', action='store_true')
    p.add_argument('--no-spoken-normalize', action='store_true', help='Disable default spoken pronunciation normalization (e.g. WOW->哇哦, 第02节->第二节)')
    p.add_argument('--allow-dialect', action='store_true', help='Explicitly allow dialect voices (Dylan/Eric); disabled by default for standard Mandarin courses')
    args = p.parse_args()
    raw = json.loads(args.lines.read_text(encoding='utf-8'))
    lines = raw['lines'] if isinstance(raw, dict) else raw
    # Always keep narration.wav and captions.srt atomically synced with aligned_timeline.json
    resolved_mix = args.mix if args.mix is not None else (args.out_dir / 'narration.wav')
    resolved_srt = args.srt if args.srt is not None else (args.out_dir / 'captions.srt')
    result = synthesize_beats(
        lines, args.out_dir, args.gap, args.lead, args.tail_pad, resolved_mix, resolved_srt,
        max_beat_chars=args.max_beat_chars, max_beat_seconds=args.max_beat_seconds,
        max_screen_chars=args.max_screen_chars, strict_beats=args.strict_beats,
        normalize_spoken=not args.no_spoken_normalize,
        timeline_out=args.timeline_out,
        state_json=args.state_json,
        allow_bypass_gate=args.allow_bypass_gate,
        allow_dialect=args.allow_dialect,
    )
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
