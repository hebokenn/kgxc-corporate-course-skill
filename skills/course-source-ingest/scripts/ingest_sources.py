#!/usr/bin/env python3
"""Stage 1 dedicated source ingestion script for course-source-ingest (BUG-001 + BUG-V01..V12).

Zero third-party Python dependencies required:
- Parses .pptx via stdlib zipfile + xml.etree.ElementTree (slides, tables, notesSlides, embedded media)
- Parses .pdf via Homebrew/system pdftotext + pdfinfo (auto-adding /opt/homebrew/bin to PATH)
- Parses .mp4/.mov/.mkv/.webm via ffprobe + ffmpeg + whisper-cli:
  * Cumulative local business glossary (~/.local/share/kgxc-course/asr-glossary.json) with whisper-cli
    --prompt injection + post-correction + CLI accumulation (--add-glossary-term / --add-glossary-fix)
  * Adaptive keyframe cap with explicit tail-truncation warning & caption-masked perceptual near-dup dedup
  * Semantic KP chunking via keyframe scene changes + ffmpeg silencedetect pauses (topic_needs_review=True)
  * Sentence-boundary-snapped clip slicing + companion keyframe sequences + full clip metadata
  * Source relation & potential cross-source term ambiguity hints
  * Structured health status & exit codes (0=ok, 2=degraded, 3=fatal; --allow-degraded to force 0)
- Archives read-only copies into courses/<name>/inputs/ and records inputs_specs in state.json
"""
import argparse
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile
from datetime import datetime, timezone
from pathlib import Path

DEFAULT_MACOS_PATHS = ['/opt/homebrew/bin', '/usr/local/bin']
IMAGE_EXTS = {'.jpg', '.jpeg', '.png', '.webp', '.heic', '.bmp', '.gif'}
DOC_EXTS = {'.pptx', '.pdf', '.md', '.txt', '.docx'}
VIDEO_EXTS = {'.mp4', '.mov', '.mkv', '.webm'}
STOREFRONT_KEYWORDS = ('门头', '招牌', '外景', '酷果', 'storefront', 'facade')
AMBIGUOUS_BUSINESS_TERMS = ('申诉', '售后', '评价', '退款', '差评', '核销', '履约')

SKILL_DIR = Path(__file__).resolve().parents[1]
SEED_GLOSSARY_PATH = SKILL_DIR / 'config' / 'asr-glossary-default.json'
DEFAULT_USER_GLOSSARY_PATH = Path.home() / '.local' / 'share' / 'kgxc-course' / 'asr-glossary.json'


def ensure_macos_path():
    current = [p for p in os.environ.get('PATH', '').split(os.pathsep) if p]
    for d in DEFAULT_MACOS_PATHS:
        if Path(d).is_dir() and d not in current:
            current.append(d)
    os.environ['PATH'] = os.pathsep.join(current)


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def fmt_mmss(sec):
    sec = max(0.0, float(sec or 0.0))
    m = int(sec // 60)
    s = int(round(sec - m * 60))
    if s == 60:
        m += 1
        s = 0
    return f'{m:02d}:{s:02d}'


def fmt_srt_ts(sec):
    ms = max(0, int(round(float(sec or 0.0) * 1000)))
    h = ms // 3600000
    mi = (ms % 3600000) // 60000
    s = (ms % 60000) // 1000
    r = ms % 1000
    return f'{h:02d}:{mi:02d}:{s:02d},{r:03d}'


# ---------------------------------------------------------------------------
# Cumulative Local Business Glossary (BUG-V01)
# ---------------------------------------------------------------------------

def _read_glossary_file(path):
    p = Path(path)
    if not p.is_file():
        return {'terms': [], 'replacements': {}}
    try:
        raw = json.loads(p.read_text(encoding='utf-8'))
        terms = [str(t).strip() for t in (raw.get('terms') or []) if str(t).strip()]
        repl = {str(k).strip(): str(v).strip() for k, v in (raw.get('replacements') or {}).items()
                if str(k).strip() and str(v).strip()}
        return {'terms': terms, 'replacements': repl}
    except Exception:
        return {'terms': [], 'replacements': {}}


def load_cumulative_glossary(user_glossary_path=None, extra_glossary_path=None,
                             add_terms=None, add_fixes=None, save_to_local=True):
    """Load seed + local cumulative glossary + optional extra file, and persist new additions locally."""
    local_path = Path(user_glossary_path).expanduser().resolve() if user_glossary_path else DEFAULT_USER_GLOSSARY_PATH
    seed = _read_glossary_file(SEED_GLOSSARY_PATH)
    local_exists = local_path.is_file()
    local_data = _read_glossary_file(local_path) if local_exists else {'terms': [], 'replacements': {}}
    extra = _read_glossary_file(extra_glossary_path) if extra_glossary_path else {'terms': [], 'replacements': {}}

    merged_terms = []
    seen_terms = set()
    for src in (seed['terms'], local_data['terms'], extra['terms'], add_terms or []):
        for t in src:
            t = str(t).strip()
            if t and t.lower() not in seen_terms:
                seen_terms.add(t.lower())
                merged_terms.append(t)

    merged_repl = {}
    for src in (seed['replacements'], local_data['replacements'], extra['replacements']):
        merged_repl.update(src)

    for fix in (add_fixes or []):
        if '=' in str(fix):
            wrong, right = str(fix).split('=', 1)
            wrong, right = wrong.strip(), right.strip()
            if wrong and right:
                merged_repl[wrong] = right
                if right.lower() not in seen_terms:
                    seen_terms.add(right.lower())
                    merged_terms.append(right)

    should_write = save_to_local and (not local_exists or bool(add_terms) or bool(add_fixes) or bool(extra_glossary_path))
    if should_write:
        try:
            local_path.parent.mkdir(parents=True, exist_ok=True)
            payload = {
                'schema': 'kgxc-asr-glossary/1',
                'updated_at': datetime.now(timezone.utc).astimezone().isoformat(timespec='seconds'),
                'terms': merged_terms,
                'replacements': merged_repl,
            }
            local_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        except Exception:
            pass

    return {
        'local_path': str(local_path),
        'terms': merged_terms,
        'replacements': merged_repl,
    }


def apply_asr_glossary(segments, glossary):
    """Apply deterministic glossary replacements to ASR segments and record every hit for Gate 1 review."""
    repl = glossary.get('replacements') or {}
    if not repl or not segments:
        return [dict(s) for s in segments], [], []

    # Sort longest wrong tokens first to prevent partial shadowing
    ordered = sorted(repl.items(), key=lambda kv: -len(kv[0]))
    hit_counts = {}
    corrected_segments = []
    for seg in segments:
        txt = seg['text']
        for wrong, right in ordered:
            if not wrong or wrong == right:
                continue
            # ASCII tokens match case-insensitively on ASCII alphanumeric boundaries (so CJK neighbors like 在XBOX上 match)
            if re.fullmatch(r'[A-Za-z0-9_-]+', wrong):
                pat = re.compile(rf'(?<![A-Za-z0-9]){re.escape(wrong)}(?![A-Za-z0-9])', re.IGNORECASE)
            else:
                pat = re.compile(re.escape(wrong))
            new_txt, n = pat.subn(right, txt)
            if n > 0:
                txt = new_txt
                key = (wrong, right)
                hit_counts[key] = hit_counts.get(key, 0) + n
        cseg = dict(seg)
        cseg['raw_text'] = seg['text']
        cseg['text'] = txt
        corrected_segments.append(cseg)

    hits = [
        {'wrong': w, 'correct': r, 'count': c}
        for (w, r), c in sorted(hit_counts.items(), key=lambda kv: (-kv[1], kv[0][0]))
    ]
    pending_review = [f'{h["wrong"]}→{h["correct"]}({h["count"]}处)' for h in hits]
    return corrected_segments, hits, pending_review


def write_srt_file(segments, out_path):
    blocks = []
    for idx, seg in enumerate(segments, 1):
        blocks.append(f"{idx}\n{fmt_srt_ts(seg['start_sec'])} --> {fmt_srt_ts(seg['end_sec'])}\n{seg['text']}\n")
    Path(out_path).write_text('\n'.join(blocks), encoding='utf-8')


# ---------------------------------------------------------------------------
# Media Probing & Video Ingest (BUG-V02..V07, V12)
# ---------------------------------------------------------------------------

def probe_image_size(path):
    """Use macOS sips to inspect image width/height without Pillow."""
    sips = shutil.which('sips')
    if not sips:
        return None, None
    try:
        r = subprocess.run([sips, '-g', 'pixelWidth', '-g', 'pixelHeight', str(path)],
                           capture_output=True, text=True, check=False)
        w = re.search(r'pixelWidth:\s*(\d+)', r.stdout)
        h = re.search(r'pixelHeight:\s*(\d+)', r.stdout)
        return (int(w.group(1)) if w else None), (int(h.group(1)) if h else None)
    except Exception:
        return None, None


def _parse_fps(rate_str):
    if not rate_str or rate_str == '0/0':
        return None
    if '/' in rate_str:
        num, den = rate_str.split('/', 1)
        try:
            n, d = float(num), float(den)
            return round(n / d, 3) if d > 0 else None
        except ValueError:
            return None
    try:
        return round(float(rate_str), 3)
    except ValueError:
        return None


def probe_video_metadata(path):
    """Probe video/audio stream specs via ffprobe without crashing on corrupt files."""
    ensure_macos_path()
    ffprobe = shutil.which('ffprobe')
    if not ffprobe:
        return {'ok': False, 'error': 'ffprobe not found in PATH', 'warnings': ['缺少 ffprobe，无法探测视频规格']}
    p = Path(path)
    if not p.is_file() or p.stat().st_size == 0:
        return {'ok': False, 'error': 'Video file is empty (0 bytes) or unreadable', 'warnings': ['视频文件为 0 字节或不可读']}
    cmd = [
        ffprobe, '-v', 'error',
        '-show_entries', 'format=duration,size,bit_rate,format_name',
        '-show_entries', 'stream=index,codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels,duration',
        '-of', 'json', str(p),
    ]
    r = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if r.returncode != 0 or not r.stdout.strip():
        return {
            'ok': False,
            'error': f'ffprobe failed (rc={r.returncode}): {(r.stderr or "").strip()[:240]}',
            'warnings': ['视频文件损坏或格式不受支持，无法解析'],
        }
    try:
        data = json.loads(r.stdout)
    except Exception as exc:
        return {'ok': False, 'error': f'ffprobe JSON parse error: {exc}', 'warnings': ['视频探针输出异常']}

    streams = data.get('streams') or []
    fmt = data.get('format') or {}
    v_stream = next((s for s in streams if s.get('codec_type') == 'video'), None)
    a_stream = next((s for s in streams if s.get('codec_type') == 'audio'), None)
    if not v_stream:
        return {'ok': False, 'error': 'No video stream found', 'warnings': ['文件不含有效视频轨道']}

    duration = float(fmt.get('duration') or v_stream.get('duration') or 0.0)
    width = int(v_stream.get('width') or 0) or None
    height = int(v_stream.get('height') or 0) or None
    fps = _parse_fps(v_stream.get('r_frame_rate'))
    bit_rate_kbps = round(float(fmt['bit_rate']) / 1000.0, 1) if fmt.get('bit_rate') else None
    has_audio = a_stream is not None
    audio_sr = int(a_stream.get('sample_rate') or 0) if has_audio else None
    audio_ch = int(a_stream.get('channels') or 0) if has_audio else None

    warnings = []
    low_res = bool(width and height and (width < 1280 or height < 720))
    if low_res:
        warnings.append(f'低清视频（{width}x{height}），挂载到 1080p 画布时请使用静音画中画/设备框或关键帧序列，严禁全屏放大发糊')
    if fps and abs(fps - 30.0) > 0.5:
        warnings.append(f'非标帧率（{fps}fps），下游切片或成片合成需统一重采样至 30fps')
    if not has_audio:
        warnings.append('无音轨（纯画面录屏），已自动跳过语音转写并走关键帧拆解')
    elif audio_sr and audio_sr != 48000:
        warnings.append(f'音频采样率为 {audio_sr}Hz，下游混音需重采样至 48000Hz')

    return {
        'ok': True,
        'duration_sec': round(duration, 2),
        'duration_label': fmt_mmss(duration),
        'width': width,
        'height': height,
        'aspect_ratio': round(width / height, 3) if (width and height) else None,
        'orientation': 'landscape' if (width and height and width >= height) else ('portrait' if (width and height) else 'unknown'),
        'low_resolution': low_res,
        'fps': fps,
        'video_codec': v_stream.get('codec_name'),
        'bit_rate_kbps': bit_rate_kbps,
        'has_audio': has_audio,
        'audio_codec': a_stream.get('codec_name') if has_audio else None,
        'audio_sample_rate': audio_sr,
        'audio_channels': audio_ch,
        'warnings': warnings,
    }


def discover_whisper_model(explicit_path=None):
    """Find a local whisper.cpp ggml-*.bin model. Explicit missing path fails loudly."""
    if explicit_path:
        p = Path(explicit_path).expanduser().resolve()
        if p.is_file():
            return str(p), None
        return None, f'指定的 Whisper 模型文件不存在：{p}'

    env_path = os.environ.get('WHISPER_MODEL_PATH')
    if env_path:
        p = Path(env_path).expanduser().resolve()
        if p.is_file():
            return str(p), None

    home = Path.home()
    search_dirs = [
        home / '.cache' / 'whisper.cpp',
        home / '.cache' / 'whisper',
        home / 'Library' / 'Application Support' / 'com.capptivo.desktop' / 'whisper',
        Path('/opt/homebrew/share/whisper-cpp'),
        Path('/usr/local/share/whisper-cpp'),
    ]
    found = []
    for d in search_dirs:
        if d.is_dir():
            for f in sorted(d.glob('ggml-*.bin')):
                if f.is_file() and f.stat().st_size > 1024 * 1024:
                    found.append(f)
    if not found:
        return None, '未检测到本地 Whisper 模型（ggml-*.bin），请通过 --whisper-model 指定路径或下载模型至 ~/.cache/whisper.cpp/'

    priority = ('large-v3-turbo', 'large-v3', 'large', 'medium', 'small', 'base', 'tiny')
    def rank(p):
        name = p.name.lower()
        for i, key in enumerate(priority):
            if key in name:
                return (i, -p.stat().st_size)
        return (len(priority), -p.stat().st_size)

    found.sort(key=rank)
    return str(found[0]), None


def _parse_srt_file(srt_path):
    text = Path(srt_path).read_text(encoding='utf-8', errors='replace').replace('\ufeff', '').strip()
    if not text:
        return []
    def to_sec(ts):
        m = re.match(r'(\d+):(\d+):(\d+)[,.](\d+)', ts.strip())
        if not m:
            return 0.0
        h, mi, s, ms = map(int, m.groups())
        return round(h * 3600 + mi * 60 + s + ms / 1000.0, 2)

    segments = []
    for block in re.split(r'\r?\n\s*\r?\n', text):
        lines = [ln.strip() for ln in block.splitlines() if ln.strip()]
        if len(lines) < 2:
            continue
        ts_idx = 1 if '-->' in lines[1] else (0 if '-->' in lines[0] else -1)
        if ts_idx < 0:
            continue
        a, b = lines[ts_idx].split('-->', 1)
        body = ' '.join(lines[ts_idx + 1:]).strip()
        if not body:
            continue
        segments.append({
            'index': len(segments) + 1,
            'start_sec': to_sec(a),
            'end_sec': to_sec(b),
            'text': body,
        })
    return segments


def detect_audio_silences(wav_path, noise_db=-32, min_dur=0.6):
    """Detect real speech pauses via ffmpeg silencedetect for semantic KP boundaries (BUG-V03)."""
    ffmpeg = shutil.which('ffmpeg')
    if not ffmpeg or not Path(wav_path).is_file():
        return []
    r = subprocess.run(
        [ffmpeg, '-v', 'info', '-i', str(wav_path), '-af', f'silencedetect=noise={noise_db}dB:d={min_dur}', '-f', 'null', '-'],
        capture_output=True, text=True, check=False,
    )
    pauses = []
    for m in re.finditer(r'silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)', r.stderr or ''):
        end_t = float(m.group(1))
        dur = float(m.group(2))
        pauses.append(round(end_t - dur * 0.5, 2))
    return pauses


def transcribe_video_audio(video_path, work_dir, asset_id, whisper_model=None, language='zh',
                           skip_asr=False, glossary=None):
    """Extract 16kHz mono WAV, inject cumulative business glossary into whisper-cli, and post-correct."""
    ensure_macos_path()
    if skip_asr:
        return {'status': 'skipped_by_flag', 'model': None, 'segments': [], 'char_count': 0,
                'asr_review_required': False, 'glossary_hits': [], 'pending_review_terms': [], 'warning': None}

    ffmpeg = shutil.which('ffmpeg')
    whisper_cli = shutil.which('whisper-cli')
    if not ffmpeg:
        return {'status': 'missing_ffmpeg', 'model': None, 'segments': [], 'char_count': 0,
                'asr_review_required': True, 'glossary_hits': [], 'pending_review_terms': [], 'warning': '缺少 ffmpeg，无法抽取视频音轨'}
    if not whisper_cli:
        return {'status': 'missing_cli', 'model': None, 'segments': [], 'char_count': 0,
                'asr_review_required': True, 'glossary_hits': [], 'pending_review_terms': [], 'warning': '缺少 whisper-cli（可通过 brew install whisper-cpp 安装）'}

    model_path, model_err = discover_whisper_model(whisper_model)
    if not model_path:
        return {'status': 'missing_model', 'model': None, 'segments': [], 'char_count': 0,
                'asr_review_required': True, 'glossary_hits': [], 'pending_review_terms': [], 'warning': model_err}

    out_dir = Path(work_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    wav_path = out_dir / f'{asset_id}_audio_16k.wav'
    prefix = out_dir / f'{asset_id}_transcript'

    r_wav = subprocess.run(
        [ffmpeg, '-v', 'error', '-y', '-i', str(video_path), '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', str(wav_path)],
        capture_output=True, text=True, check=False,
    )
    if r_wav.returncode != 0 or not wav_path.is_file() or wav_path.stat().st_size == 0:
        return {
            'status': 'audio_extract_failed',
            'model': model_path,
            'segments': [],
            'char_count': 0,
            'asr_review_required': True,
            'glossary_hits': [],
            'pending_review_terms': [],
            'warning': f'音轨抽取失败：{(r_wav.stderr or "").strip()[:200]}',
        }

    cmd = [whisper_cli, '-m', model_path, '-f', str(wav_path), '-l', language, '-osrt', '-oj', '-of', str(prefix), '-t', '4']
    prompt_terms = (glossary or {}).get('terms') or []
    if prompt_terms:
        prompt_str = '以下是课程业务专有名词：' + '、'.join(prompt_terms[:60]) + '。'
        cmd += ['--prompt', prompt_str]

    r_asr = subprocess.run(cmd, capture_output=True, text=True, check=False)
    srt_path = Path(f'{prefix}.srt')
    json_path = Path(f'{prefix}.json')
    if r_asr.returncode != 0 or not srt_path.is_file():
        return {
            'status': 'asr_failed',
            'model': model_path,
            'segments': [],
            'char_count': 0,
            'asr_review_required': True,
            'glossary_hits': [],
            'pending_review_terms': [],
            'warning': f'whisper-cli 转写失败 (rc={r_asr.returncode})：{(r_asr.stderr or "").strip()[:200]}',
        }

    raw_segments = _parse_srt_file(srt_path)
    segments, glossary_hits, pending_review_terms = apply_asr_glossary(raw_segments, glossary or {})
    corrected_srt = out_dir / f'{asset_id}_transcript_corrected.srt'
    write_srt_file(segments, corrected_srt)
    silence_pauses = detect_audio_silences(wav_path)

    full_text = ' '.join(s['text'] for s in segments)
    notes = []
    model_name = Path(model_path).name.lower()
    if any(k in model_name for k in ('tiny', 'base', 'small')):
        notes.append(f'当前使用轻量模型（{Path(model_path).name}）转写，已应用本机业务词表（命中 {len(glossary_hits)} 组校正），Gate 1 仍请人工复核专有名词。')
    if glossary and glossary.get('local_path'):
        notes.append(f'本机累计词表路径：{glossary["local_path"]}（可用 --add-glossary-term / --add-glossary-fix 持续沉淀新词）')

    return {
        'status': 'ok',
        'model': model_path,
        'glossary_path': (glossary or {}).get('local_path'),
        'wav_path': str(wav_path),
        'srt_path': str(srt_path),
        'corrected_srt_path': str(corrected_srt),
        'json_path': str(json_path) if json_path.is_file() else None,
        'segment_count': len(segments),
        'char_count': len(re.sub(r'\s+', '', full_text)),
        'preview': full_text[:300],
        'segments': segments,
        'silence_pauses': silence_pauses,
        'asr_review_required': True,
        'glossary_hits': glossary_hits,
        'pending_review_terms': pending_review_terms,
        'notes': notes,
        'warning': None,
    }


def _thumb_gray_top78(img_path):
    """Decode a 24x12 grayscale thumbnail of the top 78% of an image (masking bottom subtitle band, BUG-V06)."""
    ffmpeg = shutil.which('ffmpeg')
    if not ffmpeg:
        return None
    r = subprocess.run(
        [ffmpeg, '-v', 'error', '-i', str(img_path),
         '-vf', 'crop=iw:ih*0.78:0:0,scale=24:12,format=gray',
         '-f', 'rawvideo', '-'],
        capture_output=True, check=False,
    )
    return r.stdout if r.returncode == 0 and len(r.stdout) == 24 * 12 else None


def _gray_mad(a, b):
    if not a or not b or len(a) != len(b):
        return 999.0
    return sum(abs(x - y) for x, y in zip(a, b)) / float(len(a))


def extract_video_keyframes(video_path, frames_dir, asset_id, duration_sec,
                            max_keyframes=None, scene_threshold=0.22, near_dup_mad=6.5, min_gap_sec=1.0):
    """Extract scene-change + periodic fallback keyframes with adaptive cap, min-gap + perceptual dedup & tail warning (BUG-03, BUG-04)."""
    ensure_macos_path()
    ffmpeg = shutil.which('ffmpeg')
    if not ffmpeg:
        return [], {'truncated': False, 'uncovered_tail_sec': 0.0, 'near_dup_dropped': 0}, '缺少 ffmpeg，无法抽取关键帧'

    out_dir = Path(frames_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    dur = float(duration_sec or 60.0)
    effective_cap = int(max_keyframes) if max_keyframes else max(48, int(math.ceil(dur / 8.0)))
    interval = min(25.0, max(10.0, round(dur / max(1, effective_cap), 2)))
    vf = f"select='if(isnan(prev_selected_t),1,gt(scene,{scene_threshold})+gte(t-prev_selected_t,{interval}))',showinfo"
    pattern = str(out_dir / f'{asset_id}_kf_%03d.jpg')
    raw_limit = max(effective_cap * 3, int(math.ceil(dur / 4.0)) + 20)
    cmd = [
        ffmpeg, '-v', 'info', '-y', '-i', str(video_path),
        '-vf', vf, '-fps_mode', 'vfr', '-frames:v', str(raw_limit), '-q:v', '4', pattern,
    ]
    r = subprocess.run(cmd, capture_output=True, text=True, check=False)
    pts_list = [float(m.group(1)) for m in re.finditer(r'pts_time:([0-9.]+)', r.stderr or '')]

    raw_files = sorted(out_dir.glob(f'{asset_id}_kf_*.jpg'))
    seen_hashes = set()
    kept_frames = []
    last_thumb = None
    near_dup_dropped = 0
    truncated = False

    for idx, f in enumerate(raw_files):
        ts = round(pts_list[idx], 2) if idx < len(pts_list) else round(idx * interval, 2)
        h = sha256_file(f)
        if h in seen_hashes:
            f.unlink(missing_ok=True)
            continue
        # BUG-04: Drop bursts closer than min_gap_sec (default 1.0s) to previous kept keyframe
        if kept_frames and (ts - kept_frames[-1]['timestamp_sec']) < min_gap_sec:
            near_dup_dropped += 1
            kept_frames[-1]['merged_until_sec'] = ts
            f.unlink(missing_ok=True)
            continue
        thumb = _thumb_gray_top78(f)
        if last_thumb is not None and thumb is not None and _gray_mad(last_thumb, thumb) < near_dup_mad:
            near_dup_dropped += 1
            if kept_frames:
                kept_frames[-1]['merged_until_sec'] = ts
            f.unlink(missing_ok=True)
            continue
        if len(kept_frames) >= effective_cap:
            truncated = True
            f.unlink(missing_ok=True)
            continue
        seen_hashes.add(h)
        last_thumb = thumb
        kept_frames.append({
            'id': f'{asset_id}-KF-{len(kept_frames) + 1:02d}',
            'timestamp_sec': ts,
            'timestamp_label': fmt_mmss(ts),
            'merged_until_sec': ts,
            'path': str(f),
            'sha256': h[:16],
        })

    last_ts = kept_frames[-1]['merged_until_sec'] if kept_frames else 0.0
    uncovered_tail = max(0.0, round(dur - last_ts, 2))
    warn = None
    # BUG-03: Warn whenever tail gap exceeds 5.0s (whether truncated or sparse end)
    if uncovered_tail > 5.0:
        warn = (
            f'关键帧尾段自 {fmt_mmss(last_ts)} 起有 {uncovered_tail:.1f} 秒未覆盖'
            + (f'（已触及上限 {effective_cap} 张，请调高 --max-keyframes）' if truncated else '（尾段画面静止或转场稀疏，请人工核查末尾内容）')
        )
    meta = {
        'effective_cap': effective_cap,
        'truncated': truncated,
        'uncovered_tail_sec': uncovered_tail,
        'near_dup_dropped': near_dup_dropped,
    }
    return kept_frames, meta, warn


def _snap_clip_window(segments, target_start, min_dur=10.0, max_dur=24.0, total_dur=60.0):
    """Snap clip start/end strictly to complete ASR sentence boundaries (BUG-V04)."""
    if not segments:
        s0 = max(0.0, min(target_start, max(0.0, total_dur - 2.0)))
        s1 = min(total_dur, s0 + min(15.0, total_dur - s0))
        return round(s0, 2), round(s1, 2), ''

    start_idx = min(range(len(segments)), key=lambda i: abs(segments[i]['start_sec'] - target_start))
    s0 = segments[start_idx]['start_sec']
    end_idx = start_idx
    for j in range(start_idx, len(segments)):
        cand_dur = segments[j]['end_sec'] - s0
        if cand_dur <= max_dur:
            end_idx = j
            if cand_dur >= min_dur:
                break
        else:
            break
    s1 = segments[end_idx]['end_sec']
    summary_text = ' '.join(segments[k]['text'] for k in range(start_idx, end_idx + 1)).strip()
    return round(s0, 2), round(s1, 2), summary_text


def export_video_clips(video_path, clip_specs, clips_dir, asset_id, has_audio=True,
                       normalize_delivery=True, export_clip_frames=True, keyframes=None):
    """Slice reusable video clips with frame-accurate re-encoding, full metadata, keyframe_ids & companion frames (BUG-06)."""
    ensure_macos_path()
    ffmpeg = shutil.which('ffmpeg')
    if not ffmpeg or not clip_specs:
        return []
    out_dir = Path(clips_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    kf_list = keyframes or []
    exported = []
    for idx, spec in enumerate(clip_specs, 1):
        start_s = max(0.0, float(spec.get('start_sec', 0.0)))
        end_s = float(spec.get('end_sec', start_s + 10.0))
        dur = max(1.0, end_s - start_s)
        out_mp4 = out_dir / f'{asset_id}_clip{idx:02d}.mp4'
        cmd = [ffmpeg, '-v', 'error', '-y', '-ss', f'{start_s:.2f}', '-i', str(video_path), '-t', f'{dur:.2f}']
        if normalize_delivery:
            cmd += ['-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '20']
            if has_audio:
                cmd += ['-af', 'aresample=48000,aformat=channel_layouts=stereo', '-c:a', 'aac', '-b:a', '160k']
            else:
                cmd += ['-an']
        else:
            cmd += ['-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-pix_fmt', 'yuv420p']
            cmd += (['-c:a', 'aac', '-b:a', '160k'] if has_audio else ['-an'])
        cmd += ['-movflags', '+faststart', str(out_mp4)]
        r = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if r.returncode == 0 and out_mp4.is_file() and out_mp4.stat().st_size > 0:
            cmeta = probe_video_metadata(out_mp4)
            frames_dir = None
            frame_count = 0
            if export_clip_frames:
                fdir = out_dir / f'{asset_id}_clip{idx:02d}_frames'
                fdir.mkdir(parents=True, exist_ok=True)
                subprocess.run(
                    [ffmpeg, '-v', 'error', '-y', '-i', str(out_mp4), '-vf', 'fps=1', '-q:v', '4',
                     str(fdir / 'frame_%03d.jpg')],
                    capture_output=True, check=False,
                )
                frame_count = len(list(fdir.glob('frame_*.jpg')))
                frames_dir = str(fdir)
            linked_kfs = [k['id'] for k in kf_list if start_s - 2.0 <= k['timestamp_sec'] <= end_s + 2.0]
            if not linked_kfs and kf_list:
                mid = (start_s + end_s) * 0.5
                nearest = min(kf_list, key=lambda k: abs(k['timestamp_sec'] - mid))
                linked_kfs = [nearest['id']]
            summary_snip = (spec.get('content_summary') or '').strip()
            auto_label = spec.get('label') or (f'片段 {idx}：{summary_snip[:16]}（{fmt_mmss(start_s)}-{fmt_mmss(end_s)}）' if summary_snip else f'待确认切片 {idx}（{fmt_mmss(start_s)}-{fmt_mmss(end_s)}）')
            exported.append({
                'clip_id': f'{asset_id}-CLIP-{idx:02d}',
                'path': str(out_mp4),
                'frames_dir': frames_dir,
                'frame_sequence_count': frame_count,
                'keyframe_ids': linked_kfs,
                'start_sec': round(start_s, 2),
                'end_sec': round(end_s, 2),
                'timestamp_range': f'{fmt_mmss(start_s)}-{fmt_mmss(end_s)}',
                'duration_sec': round(dur, 2),
                'width': cmeta.get('width'),
                'height': cmeta.get('height'),
                'fps': cmeta.get('fps'),
                'sample_rate': cmeta.get('audio_sample_rate'),
                'label': auto_label,
                'content_summary': (summary_snip or '待 Gate 1 人工补充内容说明')[:220],
                'suggested_usage': spec.get('suggested_usage') or '建议作为静音画中画/设备框演示，或调用 companion 关键帧序列挂载',
                'sentence_aligned': bool(spec.get('sentence_aligned', False)),
                'normalized_30fps_48k': bool(normalize_delivery),
            })
    return exported


def build_video_knowledge_points(video_rec, start_kp_idx, min_window_sec=35.0, max_window_sec=110.0):
    """Build semantic video KP-XX entries anchored on keyframe scene changes + audio silence pauses (BUG-V03, V12)."""
    kps = []
    kp_idx = start_kp_idx
    asset_id = video_rec['id']
    rel = video_rec['relative_path']
    keyframes = video_rec.get('keyframes') or []
    asr = video_rec.get('asr') or {}
    segments = asr.get('segments') or []
    silences = asr.get('silence_pauses') or []

    def matching_kfs(s0, s1):
        hits = [kf['id'] for kf in keyframes if s0 - 2.0 <= kf['timestamp_sec'] <= s1 + 2.0][:6]
        if not hits and keyframes:
            # BUG-05: Always attach nearest keyframe fallback so no video KP has empty keyframe_ids
            mid = (s0 + s1) * 0.5
            nearest = min(keyframes, key=lambda kf: abs(kf['timestamp_sec'] - mid))
            hits = [nearest['id']]
        return hits

    if segments:
        # Combine visual scene-change timestamps & audio silence pauses as semantic cut candidates
        scene_ts = sorted({kf['timestamp_sec'] for kf in keyframes[1:]} | set(silences))
        cur_start = segments[0]['start_sec']
        cur_end = segments[0]['end_sec']
        cur_texts = [segments[0]['text']]
        seg_num = 0

        def flush_chunk(s0, s1, texts, boundary_reason):
            nonlocal kp_idx, seg_num
            kp_idx += 1
            seg_num += 1
            joined = ' '.join(texts).strip()
            kps.append({
                'id': f'KP-{kp_idx:02d}',
                'kp_kind': 'content',
                'source_type': 'video',
                'media_id': asset_id,
                'source_file': rel,
                'start_sec': round(s0, 2),
                'end_sec': round(s1, 2),
                'timestamp_range': f'{fmt_mmss(s0)}-{fmt_mmss(s1)}',
                'title': f'【待确认主题】视频段落 {seg_num:02d}（{fmt_mmss(s0)}-{fmt_mmss(s1)}）',
                'topic_needs_review': True,
                'topic_suggestion': joined[:32],
                'boundary_reason': boundary_reason,
                'text_preview': joined[:260],
                'keyframe_ids': matching_kfs(s0, s1),
            })

        for seg in segments[1:]:
            elapsed = seg['start_sec'] - cur_start
            near_anchor = any(abs(seg['start_sec'] - a) <= 3.5 for a in scene_ts)
            if (elapsed >= min_window_sec and near_anchor) or elapsed >= max_window_sec:
                reason = 'scene_or_silence_anchor' if near_anchor else 'max_window_fallback'
                flush_chunk(cur_start, cur_end, cur_texts, reason)
                cur_start = seg['start_sec']
                cur_texts = []
            cur_end = seg['end_sec']
            cur_texts.append(seg['text'])
        if cur_texts:
            flush_chunk(cur_start, cur_end, cur_texts, 'end_of_video')
    elif keyframes:
        step = max(1, min(4, len(keyframes)))
        for i in range(0, len(keyframes), step):
            grp = keyframes[i:i + step]
            s0 = grp[0]['timestamp_sec']
            s1 = grp[-1]['merged_until_sec']
            kp_idx += 1
            kps.append({
                'id': f'KP-{kp_idx:02d}',
                'kp_kind': 'placeholder',
                'source_type': 'video',
                'media_id': asset_id,
                'source_file': rel,
                'start_sec': round(s0, 2),
                'end_sec': round(s1, 2),
                'timestamp_range': f'{fmt_mmss(s0)}-{fmt_mmss(s1)}',
                'title': f'【无转写占位】视频画面节点 {fmt_mmss(s0)}-{fmt_mmss(s1)}',
                'topic_needs_review': True,
                'text_preview': f'包含 {len(grp)} 张关键帧，无语音转写文稿，需人工结合画面确认要点',
                'keyframe_ids': [g['id'] for g in grp],
            })
    return kps, kp_idx


def parse_video_asset(path, rel, asset_id, media_out_dir=None, whisper_model=None,
                      skip_video_asr=False, max_keyframes=None, export_clips=False,
                      clips_json=None, max_video_clips=3, glossary=None):
    meta = probe_video_metadata(path)
    rec = {
        'id': asset_id,
        'type': 'video',
        'relative_path': rel,
        'source_path': str(path),
        'sha256': sha256_file(path) if Path(path).is_file() else None,
        'probe_ok': meta.get('ok', False),
        'warnings': list(meta.get('warnings') or []),
    }
    if not meta.get('ok'):
        rec['error'] = meta.get('error')
        rec['asr'] = {'status': 'probe_failed', 'segments': [], 'char_count': 0,
                      'asr_review_required': True, 'glossary_hits': [], 'pending_review_terms': []}
        rec['keyframes'] = []
        rec['keyframe_count'] = 0
        rec['clips'] = []
        return rec

    rec.update({k: v for k, v in meta.items() if k not in ('ok', 'warnings')})
    if re.fullmatch(r'[0-9a-fA-F]{16,}', Path(path).stem):
        rec['warnings'].append('原视频文件名为无语义哈希乱码，请结合转写文稿与关键帧在 Gate 1 补写中文主题说明')

    vid_work_dir = Path(media_out_dir) / f'{asset_id}_work' if media_out_dir else None
    frames_dir = Path(media_out_dir) / f'{asset_id}_frames' if media_out_dir else None

    if frames_dir:
        kfs, kf_meta, kf_warn = extract_video_keyframes(path, frames_dir, asset_id, rec['duration_sec'], max_keyframes=max_keyframes)
        rec['keyframes'] = kfs
        rec['keyframe_count'] = len(kfs)
        rec['keyframe_meta'] = kf_meta
        if kf_warn:
            rec['warnings'].append(kf_warn)
    else:
        rec['keyframes'] = []
        rec['keyframe_count'] = 0

    if not rec['has_audio']:
        rec['asr'] = {'status': 'no_audio_stream', 'model': None, 'segments': [], 'char_count': 0,
                      'asr_review_required': False, 'glossary_hits': [], 'pending_review_terms': [], 'warning': None}
    elif vid_work_dir:
        asr = transcribe_video_audio(path, vid_work_dir, asset_id, whisper_model=whisper_model,
                                     skip_asr=skip_video_asr, glossary=glossary)
        rec['asr'] = asr
        if asr.get('warning'):
            rec['warnings'].append(asr['warning'])
    else:
        rec['asr'] = {'status': 'skipped_no_output_dir', 'model': None, 'segments': [], 'char_count': 0,
                      'asr_review_required': False, 'glossary_hits': [], 'pending_review_terms': [], 'warning': None}

    clips = []
    if export_clips and media_out_dir:
        clip_specs = []
        if clips_json and Path(clips_json).is_file():
            raw_clips = json.loads(Path(clips_json).read_text(encoding='utf-8'))
            clip_specs = raw_clips if isinstance(raw_clips, list) else (raw_clips.get(asset_id) or raw_clips.get('clips') or [])
        else:
            segs = (rec.get('asr') or {}).get('segments') or []
            total = rec['duration_sec'] or 60.0
            if segs:
                anchors = [0.1, 0.45, 0.8][:max_video_clips]
                used_ranges = []
                for idx_a, ratio in enumerate(anchors, 1):
                    s0, s1, csum = _snap_clip_window(segs, total * ratio, min_dur=10.0, max_dur=24.0, total_dur=total)
                    if any(abs(s0 - u0) < 2.0 for u0, _ in used_ranges):
                        continue
                    used_ranges.append((s0, s1))
                    clip_specs.append({
                        'start_sec': s0,
                        'end_sec': s1,
                        'label': f'待确认切片 {idx_a}（{fmt_mmss(s0)}-{fmt_mmss(s1)}）',
                        'content_summary': csum,
                        'sentence_aligned': True,
                    })
            elif rec.get('keyframes'):
                # BUG-V07 fallback: when ASR is unavailable, slice around keyframe timestamps
                kfs = rec['keyframes']
                step = max(1, len(kfs) // max(1, max_video_clips))
                for idx_k, kf in enumerate(kfs[::step][:max_video_clips], 1):
                    s0 = kf['timestamp_sec']
                    s1 = min(total, s0 + min(15.0, max(2.0, total - s0)))
                    if s1 - s0 >= 1.5:
                        clip_specs.append({
                            'start_sec': s0,
                            'end_sec': s1,
                            'label': f'关键帧兜底切片 {idx_k}（{fmt_mmss(s0)}-{fmt_mmss(s1)}）',
                            'content_summary': '语音转写不可用，基于画面关键帧自动切出',
                            'sentence_aligned': False,
                        })
            elif total >= 2.0:
                clip_specs.append({
                    'start_sec': 0.0,
                    'end_sec': min(15.0, total),
                    'label': f'开场兜底切片（00:00-{fmt_mmss(min(15.0, total))}）',
                    'content_summary': '语音转写不可用，切出开场片段供核验',
                    'sentence_aligned': False,
                })
        if clip_specs:
            clips = export_video_clips(
                path, clip_specs[:max_video_clips], Path(media_out_dir), asset_id,
                has_audio=rec['has_audio'], keyframes=rec.get('keyframes') or []
            )
    rec['clips'] = clips
    return rec


# ---------------------------------------------------------------------------
# Document Parsing & Source Relation (BUG-V05, V08, V12)
# ---------------------------------------------------------------------------

def extract_xml_text(xml_bytes):
    root = ET.fromstring(xml_bytes)
    lines = []
    ns_a = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
    for p in root.iter(f'{ns_a}p'):
        runs = [t.text for t in p.iter(f'{ns_a}t') if t.text]
        text = ''.join(runs).strip()
        if text:
            lines.append(text)
    return lines


def parse_pptx(path, media_out_dir=None, extract_media=False):
    slides = []
    embedded_media = []
    with zipfile.ZipFile(path, 'r') as zf:
        names = zf.namelist()
        slide_files = sorted(
            [n for n in names if re.match(r'^ppt/slides/slide(\d+)\.xml$', n)],
            key=lambda n: int(re.search(r'slide(\d+)\.xml$', n).group(1)),
        )
        for sf in slide_files:
            num = int(re.search(r'slide(\d+)\.xml$', sf).group(1))
            body_lines = extract_xml_text(zf.read(sf))
            note_file = f'ppt/notesSlides/notesSlide{num}.xml'
            notes_lines = extract_xml_text(zf.read(note_file)) if note_file in names else []
            notes_lines = [ln for ln in notes_lines if ln != str(num)]
            slides.append({
                'page': num,
                'title': body_lines[0] if body_lines else f'Slide {num}',
                'lines': body_lines,
                'notes': notes_lines,
            })
        media_files = sorted(n for n in names if n.startswith('ppt/media/') and not n.endswith('/'))
        for mf in media_files:
            ext = Path(mf).suffix.lower()
            info = zf.getinfo(mf)
            rec = {'source_member': mf, 'ext': ext, 'size_bytes': info.file_size}
            if extract_media and media_out_dir and ext in IMAGE_EXTS:
                stem = re.sub(r'[^a-zA-Z0-9._-]+', '_', Path(path).stem)[:24]
                out_path = Path(media_out_dir) / f'{stem}_{Path(mf).name}'
                out_path.parent.mkdir(parents=True, exist_ok=True)
                out_path.write_bytes(zf.read(mf))
                rec['extracted_path'] = str(out_path)
            embedded_media.append(rec)
    return {
        'type': 'pptx',
        'file': str(path),
        'name': Path(path).name,
        'sha256': sha256_file(path),
        'page_count': len(slides),
        'slides': slides,
        'embedded_media_count': len(embedded_media),
        'embedded_media': embedded_media,
    }


def parse_pdf(path):
    ensure_macos_path()
    pdfinfo = shutil.which('pdfinfo')
    pdftotext = shutil.which('pdftotext')
    page_count = None
    if pdfinfo:
        r = subprocess.run([pdfinfo, str(path)], capture_output=True, text=True, check=False)
        m = re.search(r'^Pages:\s*(\d+)', r.stdout, re.M)
        if m:
            page_count = int(m.group(1))
    pages = []
    warning = None
    if pdftotext:
        r = subprocess.run([pdftotext, '-layout', str(path), '-'], capture_output=True, text=True, check=False)
        if r.returncode == 0:
            raw_pages = r.stdout.split('\f')
            if raw_pages and not raw_pages[-1].strip():
                raw_pages = raw_pages[:-1]
            for idx, content in enumerate(raw_pages, 1):
                lines = [ln.strip() for ln in content.splitlines() if ln.strip()]
                pages.append({'page': idx, 'title': lines[0] if lines else f'Page {idx}', 'lines': lines})
            if page_count is None:
                page_count = len(pages)
        else:
            warning = f'pdftotext failed (rc={r.returncode}): {r.stderr.strip()}'
    else:
        warning = 'pdftotext not found in PATH (install poppler via brew install poppler)'
    return {
        'type': 'pdf',
        'file': str(path),
        'name': Path(path).name,
        'sha256': sha256_file(path),
        'page_count': page_count or len(pages),
        'pages': pages,
        'warning': warning,
    }


def parse_text_doc(path):
    text = Path(path).read_text(encoding='utf-8', errors='replace')
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    return {
        'type': Path(path).suffix.lstrip('.').lower(),
        'file': str(path),
        'name': Path(path).name,
        'sha256': sha256_file(path),
        'page_count': 1,
        'pages': [{'page': 1, 'title': lines[0] if lines else Path(path).name, 'lines': lines}],
    }


def _extract_cjk_bigrams(text):
    chunks = re.findall(r'[\u4e00-\u9fff]{2,}', text or '')
    grams = set()
    for ch in chunks:
        for i in range(len(ch) - 1):
            grams.add(ch[i:i + 2])
    return grams


def build_source_relations(documents, media_assets):
    """Build machine-suggested primary/supplement roles & cross-source term ambiguity alerts (BUG-V05)."""
    relations = []
    primary_doc = None
    for d in documents:
        if re.search(r'(^|[^0-9])01([^0-9]|$)', d['name']):
            primary_doc = d
            break
    if not primary_doc and documents:
        primary_doc = documents[0]

    def doc_text(d):
        units = d.get('slides') or d.get('pages') or []
        return ' '.join(' '.join((u.get('lines') or []) + (u.get('notes') or [])) for u in units)

    primary_text = doc_text(primary_doc) if primary_doc else ''
    primary_grams = _extract_cjk_bigrams(primary_text)

    rank = 0
    for d in documents:
        rank += 1
        is_primary = (d is primary_doc)
        txt = doc_text(d)
        grams = _extract_cjk_bigrams(txt)
        overlap = round(len(grams & primary_grams) / max(1, len(grams)), 3) if (primary_grams and grams) else 0.0
        relations.append({
            'source_file': d['relative_path'],
            'source_type': d['type'],
            'role': 'primary' if is_primary else 'supplement',
            'source_priority_rank': 1 if is_primary else rank + 1,
            'topic_zh': (d.get('slides') or d.get('pages') or [{}])[0].get('title') or Path(d['name']).stem,
            'summary_zh': f'{d["type"].upper()} 共 {d.get("page_count", 0)} 页',
            'overlap_with_primary': 1.0 if is_primary else overlap,
            'conflict_notes': [],
            'evidence': 'machine_suggested',
        })

    for m in media_assets:
        if m.get('type') != 'video':
            continue
        rank += 1
        asr = m.get('asr') or {}
        vtxt = ' '.join(s.get('text', '') for s in (asr.get('segments') or []))
        vgrams = _extract_cjk_bigrams(vtxt)
        overlap = round(len(vgrams & primary_grams) / max(1, len(vgrams)), 3) if (primary_grams and vgrams) else 0.0
        conflict_notes = []
        if primary_doc and vtxt and overlap < 0.18:
            shared_ambig = [t for t in AMBIGUOUS_BUSINESS_TERMS if t in vtxt and t in primary_text]
            note = f'视频与主课件《{primary_doc["name"]}》词汇重合度较低（{overlap:.1%}），疑似不同业务线或独立扩展模块，请 Gate 1 人工确认是否并入本课'
            if shared_ambig:
                note += f'；注意同词不同义风险（共同出现：{"、".join(shared_ambig)}）'
            conflict_notes.append(note)
        relations.append({
            'source_file': m['relative_path'],
            'media_id': m['id'],
            'source_type': 'video',
            'role': 'supplement',
            'source_priority_rank': rank + 1,
            'topic_zh': '【待 Gate 1 人工命名】参考视频',
            'summary_zh': f'时长 {m.get("duration_label", "00:00")}，转写 {asr.get("char_count", 0)} 字' if m.get('probe_ok') else f'解析失败：{m.get("error")}',
            'overlap_with_primary': overlap,
            'conflict_notes': conflict_notes,
            'evidence': 'machine_suggested',
        })
    return relations


def collect_sources(input_dir, extract_media_dir=None, extract_pptx_media=False, priority_keywords=None,
                    whisper_model=None, skip_video_asr=False, max_keyframes=None,
                    export_video_clips_flag=False, video_clips_json=None, max_video_clips=3,
                    glossary=None):
    input_path = Path(input_dir).resolve()
    if not input_path.exists():
        raise FileNotFoundError(f'Input path not found: {input_path}')
    kw = tuple(priority_keywords or STOREFRONT_KEYWORDS)

    documents = []
    media_assets = []
    seen_img_hashes = {}
    img_idx = 0
    vid_idx = 0

    files = []
    for root_dir, _dirs, fnames in os.walk(input_path, followlinks=True):
        _dirs[:] = [d for d in _dirs if not d.startswith('.')]
        for fn in fnames:
            if fn.startswith('.'):
                continue
            fp = Path(root_dir) / fn
            if fp.is_file():
                files.append(fp)
    files.sort()
    for f in files:
        ext = f.suffix.lower()
        rel = str(f.relative_to(input_path))
        if ext == '.pptx':
            doc = parse_pptx(f, media_out_dir=extract_media_dir, extract_media=extract_pptx_media)
            doc['relative_path'] = rel
            documents.append(doc)
        elif ext == '.pdf':
            doc = parse_pdf(f)
            doc['relative_path'] = rel
            documents.append(doc)
        elif ext in {'.md', '.txt'}:
            doc = parse_text_doc(f)
            doc['relative_path'] = rel
            documents.append(doc)
        elif ext in IMAGE_EXTS:
            h = sha256_file(f)
            is_dup = h in seen_img_hashes
            w, h_px = probe_image_size(f)
            img_idx += 1
            asset_id = f'IMG-{img_idx:02d}'
            # BUG-01: Classify images by resolution & aspect ratio in addition to filename
            ar = round(w / h_px, 3) if (w and h_px) else None
            is_mobile_screenshot = bool(w and h_px and (h_px / max(1, w) >= 1.75) and w >= 700)
            is_highres_landscape_photo = bool(w and h_px and w >= 1600 and (1.25 <= (w / max(1, h_px)) <= 2.25))
            is_priority = any(k.lower() in f.name.lower() for k in kw) or is_highres_landscape_photo
            image_role = (
                'mobile_app_screenshot' if is_mobile_screenshot else (
                    'storefront_or_real_photo' if is_priority else 'general_image'
                )
            )
            usage_hint = (
                '竖屏 App 截图：挂载时必须装入宽度 ≤400px 手机框，严禁满幅拉伸' if is_mobile_screenshot else (
                    '高清横幅实拍素材：适合 M1 纯实景开场或 M3 硬分屏，严禁叠贴扁平卡通小人' if is_priority else '常规配图'
                )
            )
            rec = {
                'id': asset_id,
                'type': 'image',
                'relative_path': rel,
                'source_path': str(f),
                'sha256': h,
                'duplicate_of': seen_img_hashes.get(h),
                'width': w,
                'height': h_px,
                'aspect_ratio': ar,
                'orientation': 'landscape' if (w and h_px and w >= h_px) else ('portrait' if (w and h_px) else 'unknown'),
                'image_role': image_role,
                'usage_hint': usage_hint,
                'priority_storefront': is_priority,
            }
            if not is_dup:
                seen_img_hashes[h] = asset_id
            if extract_media_dir and not is_dup:
                dst = Path(extract_media_dir) / f'{asset_id}_{f.name}'
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(f, dst)
                rec['extracted_path'] = str(dst)
            media_assets.append(rec)
        elif ext in VIDEO_EXTS:
            vid_idx += 1
            asset_id = f'VID-{vid_idx:02d}'
            vrec = parse_video_asset(
                f, rel, asset_id,
                media_out_dir=extract_media_dir,
                whisper_model=whisper_model,
                skip_video_asr=skip_video_asr,
                max_keyframes=max_keyframes,
                export_clips=export_video_clips_flag,
                clips_json=video_clips_json,
                max_video_clips=max_video_clips,
                glossary=glossary,
            )
            media_assets.append(vrec)

    knowledge_points = []
    kp_idx = 0
    for doc in documents:
        units = doc.get('slides') or doc.get('pages') or []
        for unit in units:
            if not unit.get('lines') and not unit.get('notes'):
                continue
            kp_idx += 1
            knowledge_points.append({
                'id': f'KP-{kp_idx:02d}',
                'kp_kind': 'content',
                'source_type': doc['type'],
                'source_file': doc['relative_path'],
                'page': unit['page'],
                'title': unit.get('title') or f"Page {unit['page']}",
                'text_preview': ' / '.join((unit.get('lines') or [])[:4])[:220],
                'has_speaker_notes': bool(unit.get('notes')),
                'notes_preview': ' '.join(unit.get('notes') or [])[:220] if unit.get('notes') else None,
            })

    video_assets = [m for m in media_assets if m.get('type') == 'video']
    video_content_kps = 0
    video_placeholder_kps = 0
    for vrec in video_assets:
        vkps, kp_idx = build_video_knowledge_points(vrec, kp_idx)
        knowledge_points.extend(vkps)
        for kp in vkps:
            if kp.get('kp_kind') == 'placeholder':
                video_placeholder_kps += 1
            else:
                video_content_kps += 1

    video_parsed = [v for v in video_assets if v.get('probe_ok')]
    video_failed = [v for v in video_assets if not v.get('probe_ok')]
    video_no_audio = [v for v in video_parsed if not v.get('has_audio')]

    # BUG-V07: Structured health status & degraded reasons
    degraded_reasons = []
    for d in documents:
        if d.get('warning'):
            degraded_reasons.append(f'{d["relative_path"]}: {d["warning"]}')
    for v in video_failed:
        degraded_reasons.append(f'{v["relative_path"]}: 解析失败 ({v.get("error")})')
    for v in video_parsed:
        asr_st = (v.get('asr') or {}).get('status')
        if asr_st in ('missing_model', 'missing_cli', 'missing_ffmpeg', 'audio_extract_failed', 'asr_failed'):
            degraded_reasons.append(f'{v["relative_path"]}: ASR={asr_st} ({(v.get("asr") or {}).get("warning")})')
        elif asr_st == 'no_audio_stream':
            degraded_reasons.append(f'{v["relative_path"]}: 无音轨，仅走关键帧拆解')
        kf_m = v.get('keyframe_meta') or {}
        if kf_m.get('truncated'):
            degraded_reasons.append(f'{v["relative_path"]}: 关键帧触发上限截断')
        elif float(kf_m.get('uncovered_tail_sec') or 0.0) > 5.0:
            degraded_reasons.append(f'{v["relative_path"]}: 关键帧尾段 {kf_m["uncovered_tail_sec"]}s 未覆盖')

    if video_failed and not documents and not video_parsed:
        health_status = 'failed'
    elif degraded_reasons:
        health_status = 'degraded'
    else:
        health_status = 'ok'

    source_relation = build_source_relations(documents, media_assets)
    content_kp_count = sum(1 for k in knowledge_points if k.get('kp_kind') != 'placeholder')
    placeholder_kp_count = sum(1 for k in knowledge_points if k.get('kp_kind') == 'placeholder')

    return {
        'schema': 'kgxc-source-bundle/1',
        'generated_at': datetime.now(timezone.utc).astimezone().isoformat(timespec='seconds'),
        'input_root': str(input_path),
        'summary': {
            'health_status': health_status,
            'degraded': health_status != 'ok',
            'degraded_reasons': degraded_reasons,
            'document_count': len(documents),
            'total_pages': sum(d.get('page_count') or 0 for d in documents),
            'video_count': len(video_assets),
            'video_parsed_count': len(video_parsed),
            'video_failed_count': len(video_failed),
            'video_no_audio_count': len(video_no_audio),
            'total_video_duration_sec': round(sum(v.get('duration_sec') or 0.0 for v in video_parsed), 2),
            'knowledge_point_count': content_kp_count,
            'content_kp_count': content_kp_count,
            'placeholder_kp_count': placeholder_kp_count,
            'video_knowledge_point_count': video_content_kps,
            'video_placeholder_kp_count': video_placeholder_kps,
            'media_asset_count': len(media_assets),
            'unique_image_count': len(seen_img_hashes),
            'priority_storefront_images': [m['id'] for m in media_assets if m.get('priority_storefront') and not m.get('duplicate_of')],
            'glossary_path': (glossary or {}).get('local_path'),
        },
        'source_relation': source_relation,
        'documents': documents,
        'knowledge_points': knowledge_points,
        'media_assets': media_assets,
    }


def init_course_workspace(course_dir, course_name, version, bundle, parent_version=None):
    course_path = Path(course_dir).resolve()
    ver_dir = course_path / 'versions' / version
    state_path = ver_dir / 'state.json'
    if state_path.exists():
        raise FileExistsError(f'Version already exists (never overwrite prior version): {state_path}')
    for sub in ('01_source/extracted_media', '02_outline', '03_script', '04_director/scenes', '05_audio/sfx', '06_delivery'):
        (ver_dir / sub).mkdir(parents=True, exist_ok=True)
    inputs_dir = course_path / 'inputs'
    inputs_dir.mkdir(parents=True, exist_ok=True)

    # BUG-V08: Archive read-only copies of raw documents & videos into inputs/ (skip if identical hash)
    inputs_sha = {}
    inputs_specs = {}
    for d in bundle['documents']:
        inputs_sha[d['relative_path']] = d['sha256']
        src = Path(d['file'])
        dst = inputs_dir / d['relative_path']
        if src.is_file() and (not dst.is_file() or sha256_file(dst) != d['sha256']):
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
    for m in bundle['media_assets']:
        if m.get('type') == 'video':
            if m.get('sha256'):
                inputs_sha[m['relative_path']] = m['sha256']
            src = Path(m['source_path'])
            dst = inputs_dir / m['relative_path']
            if src.is_file() and (not dst.is_file() or sha256_file(dst) != m.get('sha256')):
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(src, dst)
            inputs_specs[m['relative_path']] = {
                'media_id': m['id'],
                'probe_ok': m.get('probe_ok', False),
                'width': m.get('width'),
                'height': m.get('height'),
                'fps': m.get('fps'),
                'audio_sample_rate': m.get('audio_sample_rate'),
                'low_resolution': m.get('low_resolution', False),
                'warnings': m.get('warnings') or [],
            }

    state = {
        'schema': 'kgxc-course-version/1',
        'course_name': course_name,
        'version': version,
        'parent_version': parent_version,
        'aspect_ratio': '16:9',
        'resolution': '1920x1080',
        'fps': 30,
        'inputs_sha256': inputs_sha,
        'inputs_specs': inputs_specs,
        'specs': {
            'bookends': {'enabled': True, 'intro': 'R5-intro', 'outro': 'R8-outro'},
            'director_preferences': {
                'tone': 'light',
                'style_preset': None,
                'animated_actors': True,
                'bottom_progress_bar': True,
                'source_media_enabled': True,
                'selected_media_ids': bundle['summary']['priority_storefront_images'],
                'bookends_enabled': True,
                'confirmed_at': None,
            },
        },
        'gates': {
            '01_source': {'status': 'pending', 'approved_at': None},
            '02_outline': {'status': 'pending', 'approved_at': None},
            '03_script': {'status': 'pending', 'approved_at': None},
            '04_director': {'status': 'pending', 'approved_at': None},
            '05_render': {'status': 'pending', 'approved_at': None},
        },
        'scene_versions': {},
    }
    state_path.write_text(json.dumps(state, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    proj_state_path = course_path / 'project_state.json'
    proj_state = json.loads(proj_state_path.read_text(encoding='utf-8')) if proj_state_path.is_file() else {
        'course_name': course_name,
        'versions': [],
    }
    if version not in proj_state.get('versions', []):
        proj_state.setdefault('versions', []).append(version)
    proj_state['active_version'] = version
    proj_state['updated_at'] = datetime.now(timezone.utc).astimezone().isoformat(timespec='seconds')
    proj_state_path.write_text(json.dumps(proj_state, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return ver_dir, state_path


def write_summary_md(bundle, out_path):
    s = bundle['summary']
    status_label = {'ok': '可交接（需 Gate 1 人工确认）', 'degraded': '部分降级（需人工核查提示项）', 'failed': '解析失败'}.get(s.get('health_status'), '未知')
    lines = [
        '# 阶段 1 · 输入源拆解摘要',
        '',
        f"- **总体状态**：{status_label}",
        f"- 扫描目录：`{bundle['input_root']}`",
        f"- 文档数量：{s['document_count']} 份（共 {s['total_pages']} 页）",
        f"- 参考视频：成功 {s.get('video_parsed_count', 0)} 份 / 失败 {s.get('video_failed_count', 0)} 份 / 无音轨 {s.get('video_no_audio_count', 0)} 份（有效总时长 {fmt_mmss(s.get('total_video_duration_sec', 0))}）",
        f"- 有效知识点条目：{s.get('content_kp_count', 0)} 条（其中来自视频 {s.get('video_knowledge_point_count', 0)} 条）；无转写占位节点：{s.get('placeholder_kp_count', 0)} 条",
        f"- 多媒体素材：{s['media_asset_count']} 份（去重后图片 {s['unique_image_count']} 张，优先门头素材：{', '.join(s['priority_storefront_images']) or '无'}）",
    ]
    if s.get('degraded_reasons'):
        lines.append('')
        lines.append('## 降级与异常提示')
        for r in s['degraded_reasons']:
            lines.append(f'- {r}')

    if bundle.get('source_relation'):
        lines.append('')
        lines.append('## 多源主次与关系初判（需 Gate 1 拍板）')
        for rel in bundle['source_relation']:
            role_zh = '核心主干' if rel['role'] == 'primary' else '补充来源'
            lines.append(f"- `{rel['source_file']}`（{role_zh}，与主课件重合度 {rel['overlap_with_primary']:.1%}）· {rel['topic_zh']} · {rel['summary_zh']}")
            for cn in rel.get('conflict_notes') or []:
                lines.append(f'  - 关系提醒：{cn}')

    lines.append('')
    lines.append('## 文档清单')
    for d in bundle['documents']:
        warn = f"（警告：{d['warning']}）" if d.get('warning') else ''
        lines.append(f"- `{d['relative_path']}` · {d['type'].upper()} · {d['page_count']} 页 · SHA256 `{d['sha256'][:12]}`{warn}")

    videos = [m for m in bundle['media_assets'] if m.get('type') == 'video']
    if videos:
        lines.append('')
        lines.append('## 参考视频拆解清单')
        for v in videos:
            if not v.get('probe_ok'):
                lines.append(f"- `{v['id']}` `{v['relative_path']}` · **解析失败**：{v.get('error')}")
                continue
            asr = v.get('asr') or {}
            asr_desc = f"转写 {asr.get('status')}（{asr.get('char_count', 0)} 字 / {asr.get('segment_count', 0)} 句）"
            kf_meta = v.get('keyframe_meta') or {}
            lines.append(
                f"- `{v['id']}` `{v['relative_path']}` · {v.get('duration_label')} · "
                f"{v.get('width')}x{v.get('height')} @ {v.get('fps')}fps · "
                f"关键帧 {v.get('keyframe_count', 0)} 张（去重过滤 {kf_meta.get('near_dup_dropped', 0)} 张）· "
                f"切片 {len(v.get('clips') or [])} 段 · {asr_desc}"
            )
            if asr.get('pending_review_terms'):
                lines.append(f"  - 待人工复核术语校正：{', '.join(asr['pending_review_terms'])}")
            for w in v.get('warnings') or []:
                lines.append(f"  - 提示：{w}")
            for n in (asr.get('notes') or []):
                lines.append(f"  - 校对提醒：{n}")

    lines.append('')
    lines.append('## 优先门头与实拍素材')
    for m in bundle['media_assets']:
        if m.get('type') != 'image':
            continue
        tag = '【优先门头】' if m.get('priority_storefront') else ''
        dup = f"（与 {m['duplicate_of']} 重复）" if m.get('duplicate_of') else ''
        dims = f"{m.get('width')}x{m.get('height')}" if m.get('width') else '未知分辨率'
        lines.append(f"- `{m['id']}` {tag}`{m['relative_path']}` ({dims}){dup}")
    Path(out_path).write_text('\n'.join(lines) + '\n', encoding='utf-8')


def main():
    ensure_macos_path()
    ap = argparse.ArgumentParser(description='Stage 1 course source ingest (PPTX/PDF/Video/Media -> source_bundle.json)')
    ap.add_argument('--input-dir', help='Folder containing raw source PPTX/PDF/Video/media files')
    ap.add_argument('--out-bundle', help='Path to write source_bundle.json')
    ap.add_argument('--out-summary', help='Path to write ingest_summary.md')
    ap.add_argument('--extract-media-dir', help='Optional directory to copy deduplicated images & extract video frames/transcripts/clips')
    ap.add_argument('--extract-pptx-media', action='store_true', help='Also export embedded ppt/media/* images')
    ap.add_argument('--whisper-model', default=None, help='Explicit path to local whisper.cpp ggml-*.bin model')
    ap.add_argument('--glossary-path', default=None, help='Override local cumulative glossary path (default: ~/.local/share/kgxc-course/asr-glossary.json)')
    ap.add_argument('--asr-glossary', default=None, help='Optional extra course-specific glossary JSON to merge')
    ap.add_argument('--add-glossary-term', action='append', default=[], help='Append a business term to local cumulative glossary (repeatable)')
    ap.add_argument('--add-glossary-fix', action='append', default=[], help='Append a wrong=correct replacement to local cumulative glossary (repeatable)')
    ap.add_argument('--no-save-glossary', action='store_true', help='Do not persist glossary updates to local cumulative store')
    ap.add_argument('--skip-video-asr', action='store_true', help='Skip Whisper ASR transcription for videos (probe + keyframes only)')
    ap.add_argument('--max-keyframes', type=int, default=None, help='Maximum deduplicated keyframes per video (default: adaptive max(48, ceil(dur/8)))')
    ap.add_argument('--export-video-clips', action='store_true', help='Export sentence-aligned reusable video clips + companion frames')
    ap.add_argument('--video-clips-json', default=None, help='Optional JSON specifying exact clip timestamps to export')
    ap.add_argument('--max-video-clips', type=int, default=3, help='Maximum clips per video when --export-video-clips is set')
    ap.add_argument('--allow-degraded', action='store_true', help='Return exit code 0 even when degraded/warnings occur')
    ap.add_argument('--init-course-dir', help='Optional courses/<name> directory to initialize versions/<ver>/state.json')
    ap.add_argument('--course-name', help='Course name when using --init-course-dir')
    ap.add_argument('--version', default='v1', help='Version name (default: v1)')
    ap.add_argument('--parent-version', default=None, help='Parent version when creating v2+')
    args = ap.parse_args()

    glossary = load_cumulative_glossary(
        user_glossary_path=args.glossary_path,
        extra_glossary_path=args.asr_glossary,
        add_terms=args.add_glossary_term,
        add_fixes=args.add_glossary_fix,
        save_to_local=not args.no_save_glossary,
    )

    # Allow standalone glossary management without --input-dir
    if not args.input_dir:
        if args.add_glossary_term or args.add_glossary_fix or args.asr_glossary:
            print(json.dumps({
                'status': 'glossary_updated',
                'local_path': glossary['local_path'],
                'term_count': len(glossary['terms']),
                'replacement_count': len(glossary['replacements']),
            }, ensure_ascii=False, indent=2))
            sys.exit(0)
        ap.error('--input-dir is required unless updating glossary with --add-glossary-term / --add-glossary-fix')

    extract_media_dir = args.extract_media_dir
    if args.init_course_dir and not extract_media_dir:
        extract_media_dir = str(Path(args.init_course_dir).resolve() / 'versions' / args.version / '01_source' / 'extracted_media')

    bundle = collect_sources(
        args.input_dir,
        extract_media_dir=extract_media_dir,
        extract_pptx_media=args.extract_pptx_media,
        whisper_model=args.whisper_model,
        skip_video_asr=args.skip_video_asr,
        max_keyframes=args.max_keyframes,
        export_video_clips_flag=args.export_video_clips,
        video_clips_json=args.video_clips_json,
        max_video_clips=args.max_video_clips,
        glossary=glossary,
    )

    out_bundle = args.out_bundle
    out_summary = args.out_summary
    if args.init_course_dir:
        cname = args.course_name or Path(args.init_course_dir).name
        ver_dir, state_path = init_course_workspace(
            args.init_course_dir, cname, args.version, bundle, parent_version=args.parent_version
        )
        out_bundle = out_bundle or str(ver_dir / '01_source' / 'source_bundle.json')
        out_summary = out_summary or str(ver_dir / '01_source' / 'ingest_summary.md')
        print(f'[INIT] Created {state_path}')

    if out_bundle:
        Path(out_bundle).parent.mkdir(parents=True, exist_ok=True)
        Path(out_bundle).write_text(json.dumps(bundle, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print(f'[OK] Wrote {out_bundle}')
    else:
        print(json.dumps(bundle['summary'], ensure_ascii=False, indent=2))

    if out_summary:
        Path(out_summary).parent.mkdir(parents=True, exist_ok=True)
        write_summary_md(bundle, out_summary)
        print(f'[OK] Wrote {out_summary}')

    hs = bundle['summary']['health_status']
    if not args.allow_degraded:
        if hs == 'failed':
            sys.exit(3)
        if hs == 'degraded':
            sys.exit(2)


if __name__ == '__main__':
    main()
