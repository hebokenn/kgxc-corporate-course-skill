#!/usr/bin/env python3
"""Unified post-render technical & packaging self-check for delivered MP4/SRT/cover.

Verifies stream integrity, 48kHz AAC full decode, audio tail energy,
single-frame (frame 0) cover policy, attached_pic, and single-line SRT hygiene.
Note: Technical pass never substitutes for human/visual listening and aesthetics.
"""
import argparse
import json
import math
import os
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

_ROOT = Path(__file__).resolve().parents[1]
if str(_ROOT) not in sys.path:
    sys.path.insert(0, str(_ROOT))
try:
    from workbench.runtime import ensure_macos_path
    ensure_macos_path()
except Exception:
    for _p in ('/opt/homebrew/bin', '/usr/local/bin'):
        if os.path.isdir(_p) and _p not in os.environ.get('PATH', '').split(os.pathsep):
            os.environ['PATH'] = os.environ.get('PATH', '') + os.pathsep + _p


def probe(path: Path) -> dict:
    return json.loads(subprocess.check_output(
        ['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(path)],
        text=True,
    ))


def read_srt(path: Path) -> list:
    content = path.read_text(encoding='utf-8-sig').strip()
    if not content:
        return []
    def parse_ts(ts):
        h, m, s, ms = map(int, re.split('[:,]', ts))
        return h * 3600 + m * 60 + s + ms / 1000.0
    cues = []
    for block in re.split(r'\n\s*\n', content):
        lines = block.splitlines()
        if len(lines) < 3 or ' --> ' not in lines[1]:
            raise ValueError(f'SRT 格式无效: {block[:60]}')
        a, b = lines[1].split(' --> ')
        cues.append({'start': parse_ts(a), 'end': parse_ts(b), 'text': '\n'.join(lines[2:])})
    return cues


def frame_rgb(video: Path, frame_index: int, stream_index: int) -> bytes:
    return subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', str(video), '-map', f'0:{stream_index}',
        '-vf', f'select=eq(n\\,{frame_index}),scale=320:180,format=rgb24',
        '-frames:v', '1', '-f', 'rawvideo', '-',
    ])


def sample_frames_rgb(video: Path, frame_indices: list, stream_index: int) -> dict:
    """Decode multiple frame indices in chunked ffmpeg passes (320x180 rgb24) to avoid select-expr parser limits."""
    unique = sorted({max(0, int(i)) for i in frame_indices})
    if not unique:
        return {}
    stride = 320 * 180 * 3
    out = {}
    batch_size = 50
    for start in range(0, len(unique), batch_size):
        batch = unique[start:start + batch_size]
        expr = '+'.join(f'eq(n\\,{i})' for i in batch)
        raw = subprocess.check_output([
            'ffmpeg', '-v', 'error', '-i', str(video), '-map', f'0:{stream_index}',
            '-vf', f'select={expr},scale=320:180,format=rgb24',
            '-fps_mode', 'passthrough', '-f', 'rawvideo', '-',
        ])
        for pos, idx in enumerate(batch):
            if (pos + 1) * stride <= len(raw):
                out[idx] = raw[pos * stride:(pos + 1) * stride]
    return out


def _bytes_mae(buf_a: bytes, buf_b: bytes) -> float:
    """Mean absolute difference across equal-length RGB byte buffers (with numpy or pure-Python fallback, BUG-008)."""
    try:
        import numpy as np
        a = np.frombuffer(buf_a, dtype=np.uint8).astype(np.float32)
        b = np.frombuffer(buf_b, dtype=np.uint8).astype(np.float32)
        return float(np.mean(np.abs(a - b))) if len(a) else 0.0
    except ImportError:
        n = min(len(buf_a), len(buf_b))
        if not n:
            return 0.0
        return sum(abs(x - y) for x, y in zip(buf_a[:n], buf_b[:n])) / float(n)


def _main_canvas_mae(buf_a: bytes, buf_b: bytes) -> float:
    """Compare main content canvas (rows 36..144 of 180px, excluding top chrome/cheat-bar band & bottom caption zone)."""
    row_stride = 320 * 3
    lo, hi = 36 * row_stride, 144 * row_stride
    return _bytes_mae(buf_a[lo:hi], buf_b[lo:hi])


def _coarse_structure_stats(buf_a: bytes, buf_b: bytes) -> tuple:
    """Return (coarse_mae, top3_block_mae) on 6x20 macro-blocks (18x16 each) of the middle content band.

    Excludes top chrome/cheat-rail band (rows 0..35) and bottom caption/progress band (rows 144..179)
    so a fake top progress bar can never spoof content motion.
    """
    try:
        import numpy as np
        arr_a = np.frombuffer(buf_a, dtype=np.uint8).reshape(180, 320, 3)[36:144].astype(np.float32)
        arr_b = np.frombuffer(buf_b, dtype=np.uint8).reshape(180, 320, 3)[36:144].astype(np.float32)
        coarse_a = arr_a.reshape(6, 18, 20, 16, 3).mean(axis=(1, 3))
        coarse_b = arr_b.reshape(6, 18, 20, 16, 3).mean(axis=(1, 3))
        block_diff = np.mean(np.abs(coarse_a - coarse_b), axis=2)
        coarse_mae = float(np.mean(block_diff))
        top3_blk = float(np.mean(np.sort(block_diff.ravel())[-3:]))
        return coarse_mae, top3_blk
    except ImportError:
        row_stride = 320 * 3
        block_diffs = []
        pix_per_block = 18 * 16
        for br in range(6):
            r0 = 36 + br * 18
            for bc in range(20):
                c0 = bc * 16 * 3
                sa = [0, 0, 0]
                sb = [0, 0, 0]
                for dr in range(18):
                    base = (r0 + dr) * row_stride + c0
                    sl_a = buf_a[base:base + 48]
                    sl_b = buf_b[base:base + 48]
                    sa[0] += sum(sl_a[0::3]); sa[1] += sum(sl_a[1::3]); sa[2] += sum(sl_a[2::3])
                    sb[0] += sum(sl_b[0::3]); sb[1] += sum(sl_b[1::3]); sb[2] += sum(sl_b[2::3])
                d = (abs(sa[0] - sb[0]) + abs(sa[1] - sb[1]) + abs(sa[2] - sb[2])) / (3.0 * pix_per_block)
                block_diffs.append(d)
        coarse_mae = sum(block_diffs) / float(len(block_diffs) or 1)
        top3_blk = sum(sorted(block_diffs)[-3:]) / 3.0 if block_diffs else 0.0
        return coarse_mae, top3_blk


def _coarse_structure_mae(buf_a: bytes, buf_b: bytes) -> float:
    return _coarse_structure_stats(buf_a, buf_b)[0]


def _parse_fps(rate_str: str) -> float:
    if not rate_str:
        return 24.0
    if '/' in str(rate_str):
        num, den = str(rate_str).split('/', 1)
        return float(num) / max(float(den), 1.0)
    return float(rate_str)


def check_beat_visual_pacing(video: Path, stream_index: int, fps: float, total_dur: float,
                             timeline_path: Path, max_static_span: float = 7.5,
                             min_scene_change_mae: float = 0.45,
                             steady_scenes: set = None) -> dict:
    """v10.0.0: Dead-screen floor & beat-boundary animation replay check.

    Only blocks genuine dead screens (>= 7.5s with near-zero content-band pixel change)
    and beat-boundary animation resets. Never forces large-area pixel diffs that incentivize
    cheat progress bars or gratuitous card zooming; semantic animation quality is judged in Gate B.
    """
    data = json.loads(timeline_path.read_text(encoding='utf-8'))
    beats = data.get('timeline') or data.get('lines') or []
    steady_scenes = steady_scenes or set()
    issues = []
    if not beats:
        return {'beats_checked': 0, 'stagnant_spans': [], 'replay_pairs': [], 'issues': ['timeline.json 未包含任何配音 Beat']}

    def _is_steady_board(beat: dict) -> bool:
        return (beat.get('layout_kind') == 'summary_board') or (beat.get('scene_id') in steady_scenes)

    max_frame = max(1, int(total_dur * fps) - 1)
    beat_frames = []
    all_indices = []
    for b in beats:
        start = float(b.get('start', 0.0))
        end = float(b.get('end', start + 0.5))
        dur_b = max(0.1, end - start)
        pad = min(0.25, dur_b * 0.2)
        s_f = max(1, min(max_frame, round((start + pad) * fps)))
        mid_f = max(1, min(max_frame, round(((start + end) * 0.5) * fps)))
        e_f = max(1, min(max_frame, round((end - pad) * fps)))
        beat_frames.append((b, s_f, mid_f, e_f))
        all_indices.extend([s_f, mid_f, e_f])

    frames = sample_frames_rgb(video, all_indices, stream_index)
    stagnant_spans = []
    replay_pairs = []
    run_beats = [beats[0]]
    run_start = float(beats[0].get('start', 0.0))
    transitions = []

    def _has_real_visual_change(buf_a: bytes, buf_b: bytes, is_steady_pair: bool) -> tuple:
        mae = _main_canvas_mae(buf_a, buf_b)
        coarse, top3_blk = _coarse_structure_stats(buf_a, buf_b)
        # Subtle localized SVG/DOM reveals (a growing path, sliding marker, strikethrough, card entry)
        # naturally have small whole-frame MAE; pass any genuine content-band change.
        local_reveal = (top3_blk >= 3.5) or (coarse >= 0.25)
        changed = (mae >= min_scene_change_mae) or local_reveal
        return changed, mae, coarse, top3_blk

    for idx in range(1, len(beats)):
        prev_b, prev_s, prev_mid, prev_e = beat_frames[idx - 1]
        cur_b, cur_s, cur_mid, cur_e = beat_frames[idx]
        if prev_mid in frames and cur_mid in frames:
            steady_pair = _is_steady_board(prev_b) and _is_steady_board(cur_b)
            changed_mid, mae_m, coarse_m, top3_m = _has_real_visual_change(frames[prev_mid], frames[cur_mid], steady_pair)
            changed_end, mae_e, coarse_e, top3_e = (False, 0.0, 0.0, 0.0)
            if prev_e in frames and cur_e in frames:
                changed_end, mae_e, coarse_e, top3_e = _has_real_visual_change(frames[prev_e], frames[cur_e], steady_pair)
            use_end = (top3_e > top3_m and mae_e >= mae_m) or (changed_end and not changed_mid)
            mae = mae_e if use_end else mae_m
            coarse = coarse_e if use_end else coarse_m
            top3_blk = top3_e if use_end else top3_m
            transitions.append({
                'from': prev_b['id'], 'to': cur_b['id'],
                'main_mae': round(mae, 2), 'coarse_mae': round(coarse, 2), 'top3_block_mae': round(top3_blk, 2),
            })
            is_stagnant = not (changed_mid or changed_end)
            if is_stagnant:
                run_beats.append(cur_b)
            else:
                span = float(run_beats[-1].get('end', 0.0)) - run_start
                if len(run_beats) >= 2 and span >= max_static_span:
                    ids = ','.join(str(x.get('id')) for x in run_beats)
                    stagnant_spans.append({'beats': [x.get('id') for x in run_beats], 'seconds': round(span, 2)})
                    issues.append(f'连续 Beat ({ids}) 持续 {span:.1f}s 主画面几乎未切换（含微抖动静态 PPT 滞留），请为每句配置真实意象推进')
                run_beats = [cur_b]
                run_start = float(cur_b.get('start', 0.0))

        # Detect animation reset / replay across adjacent beats
        if prev_s in frames and prev_e in frames and cur_s in frames:
            prev_anim = _main_canvas_mae(frames[prev_s], frames[prev_e])
            snap_to_start = _main_canvas_mae(frames[cur_s], frames[prev_s])
            diff_from_end = _main_canvas_mae(frames[cur_s], frames[prev_e])
            if prev_anim >= 3.0 and snap_to_start <= 2.2 and diff_from_end >= snap_to_start + 2.0:
                replay_pairs.append({
                    'from': prev_b.get('id'), 'to': cur_b.get('id'),
                    'prev_anim_mae': round(prev_anim, 2),
                    'snap_to_start_mae': round(snap_to_start, 2),
                    'diff_from_end_mae': round(diff_from_end, 2),
                })
                issues.append(
                    f'Beat {prev_b.get("id")} -> {cur_b.get("id")} 检测到动画归零重播（新句起点回弹至上句起点），请使用 DirectorStage 连续 sceneT 状态机'
                )

    span = float(run_beats[-1].get('end', 0.0)) - run_start
    if len(run_beats) >= 2 and span >= max_static_span:
        ids = ','.join(str(x.get('id')) for x in run_beats)
        stagnant_spans.append({'beats': [x.get('id') for x in run_beats], 'seconds': round(span, 2)})
        issues.append(f'连续 Beat ({ids}) 持续 {span:.1f}s 主画面几乎未切换（含微抖动静态 PPT 滞留），请为每句配置真实意象推进')

    for b, s_f, _, e_f in beat_frames:
        dur_b = float(b.get('end', 0.0)) - float(b.get('start', 0.0))
        if dur_b > max_static_span and s_f in frames and e_f in frames:
            changed_single, _, _, _ = _has_real_visual_change(frames[s_f], frames[e_f], _is_steady_board(b))
            if not changed_single:
                issues.append(f'Beat {b.get("id")} 时长 {dur_b:.1f}s 且首尾主画面变化过小，建议拆句或补强视觉演进')

    # v9.3.1: Scene dwell-time anti-flash-PPT check (prevents 3-second hyper-fragmented slide flipping)
    scene_runs = []
    for b in beats:
        sid = str(b.get('scene_id') or b.get('id') or '')
        s_t = float(b.get('start', 0.0))
        e_t = float(b.get('end', s_t))
        if scene_runs and scene_runs[-1]['scene_id'] == sid:
            scene_runs[-1]['end'] = max(scene_runs[-1]['end'], e_t)
            scene_runs[-1]['beats'] += 1
        else:
            scene_runs.append({'scene_id': sid, 'start': s_t, 'end': e_t, 'beats': 1})
    scene_durs = [round(max(0.0, r['end'] - r['start']), 2) for r in scene_runs]
    scene_dwell_stats = {
        'scene_count': len(scene_runs),
        'min_sec': min(scene_durs) if scene_durs else 0.0,
        'median_sec': sorted(scene_durs)[len(scene_durs) // 2] if scene_durs else 0.0,
        'short_scene_count': sum(1 for d in scene_durs if d < 5.5),
    }
    if total_dur >= 30.0 and len(scene_runs) >= 6:
        short_run = []
        max_short_run = []
        for r, d in zip(scene_runs, scene_durs):
            if d < 5.0:
                short_run.append((r['scene_id'], d))
                if len(short_run) > len(max_short_run):
                    max_short_run = list(short_run)
            else:
                short_run = []
        if len(max_short_run) >= 3:
            seq = ', '.join(f'{sid}({d:.1f}s)' for sid, d in max_short_run[:5])
            issues.append(
                f'连续 {len(max_short_run)} 个场景停留均 <5.0s（{seq}），存在快闪换屏风险，请合并为 10–20s 连续动作单元场景'
            )
        short_ratio = scene_dwell_stats['short_scene_count'] / len(scene_runs)
        if scene_dwell_stats['median_sec'] < 6.5 and short_ratio > 0.40:
            issues.append(
                f'全集场景切分过碎（中位停留 {scene_dwell_stats["median_sec"]:.1f}s < 6.5s，短场占比 {short_ratio:.0%} > 40%），请保持主教学场景 10–20s 动作演进'
            )

    return {
        'beats_checked': len(beats),
        'transitions': transitions,
        'stagnant_spans': stagnant_spans,
        'replay_pairs': replay_pairs,
        'scene_dwell': scene_dwell_stats,
        'issues': issues,
    }


def check_render_audit(audit_path: Path, max_card_box_ratio: float = 0.25,
                       max_consecutive_card_box: int = 2,
                       max_summary_board_ratio: float = 0.22,
                       progress_bar_enabled: bool = True) -> dict:
    """Validate DirectorStage render_audit.json telemetry as a non-negotiable v9.0 hard gate."""
    data = json.loads(audit_path.read_text(encoding='utf-8'))
    errors = []
    floating = data.get('floating_walk_violations') or []
    overlaps = data.get('text_actor_overlap_violations') or []
    replays = data.get('scene_replay_violations') or []
    sways = data.get('camera_sway_violations') or []
    raw_gratuitous = data.get('gratuitous_camera_motion_violations') or []
    # BUG-003: Allow declared intentional smooth camera motion (e.g. ken_burns / slow_push_in) with zero direction reversals
    gratuitous_cams = [
        g for g in raw_gratuitous
        if not (isinstance(g, dict) and g.get('intentional_camera') is True and int(g.get('direction_reversals', 0)) == 0)
    ]
    liveness_violations = data.get('scene_liveness_violations') or []
    spoiler_dumps = data.get('opening_spoiler_dump_violations') or []
    opacity_lightups = data.get('opacity_lightup_violations') or []
    premature = data.get('premature_reveal_violations') or []
    info_overwrites = data.get('info_overwrite_violations') or []
    floating_props = data.get('floating_prop_violations') or []
    rapid_flips = data.get('rapid_card_flip_violations') or []
    redundant_data = data.get('redundant_data_violations') or []
    double_headlines = data.get('double_headline_violations') or []
    decorative_english = data.get('decorative_english_violations') or []
    small_fonts = data.get('small_font_violations') or []
    translucent_overlays = data.get('translucent_overlay_violations') or []
    skeleton_placeholders = data.get('skeleton_placeholder_violations') or []
    missing_glyphs = data.get('missing_glyph_violations') or []
    dom_overflows = data.get('dom_overflow_violations') or []
    media_reuses = data.get('media_reuse_violations') or []
    static_ppt_grids = data.get('static_ppt_grid_violations') or []
    visual_patterns = data.get('visual_pattern_violations') or []
    template_overuses = data.get('template_overuse_violations') or []
    magic_move_qualities = data.get('magic_move_quality_violations') or []
    subtitle_role_prefixes = data.get('subtitle_role_prefix_violations') or []
    actor_speech_syncs = data.get('actor_speech_sync_violations') or []
    blank_stages = data.get('blank_stage_violations') or []
    beat_stagnations = data.get('beat_visual_stagnation_violations') or []
    step_oobs = data.get('step_index_out_of_bounds_violations') or []
    card_ratio = float(data.get('card_box_ratio', 0.0))
    summary_ratio = float(data.get('summary_board_ratio', 0.0))
    max_consec = int(data.get('max_consecutive_card_box', 0))
    cams = data.get('camera_summary') or []

    if floating:
        sample = floating[0]
        errors.append(
            f'检测到 {len(floating)} 帧人物无接地步态滑行/飘移（如 {sample.get("beat_id")} {sample.get("actor")} dx={sample.get("dx")}px），必须传入 walkState'
        )
    if overlaps:
        sample = overlaps[0]
        errors.append(
            f'检测到 {len(overlaps)} 处文字/气泡/弹幕与人物或字幕安全区重叠（如 {sample.get("beat_id")} {sample.get("text_id")} 压住 {sample.get("actor")}）'
        )
    if replays:
        sample = replays[0]
        errors.append(
            f'检测到 {len(replays)} 处同场景内 sceneT 回退归零重播（如 {sample.get("scene_id")} / {sample.get("beat_id")}）'
        )
    if sways:
        sample = sways[0]
        errors.append(
            f'检测到 {len(sways)} 个场景存在无意义镜头晃动/漂移（如 {sample.get("scene_id")} {sample.get("layout_kind")}: {sample.get("reason")}）'
        )
    if gratuitous_cams:
        sample = gratuitous_cams[0]
        errors.append(
            f'检测到 {len(gratuitous_cams)} 个场景存在禁止的缓慢推进/平移漂移运镜（如 {sample.get("scene_id")} 连续漂移 {sample.get("continuous_drift_frames")} 帧, zoom={sample.get("zoom_span")}, pan={sample.get("pan_span_px")}px），请全片锁定机位（DS.steadyCamera）或使用分镜切景（DS.evalShotCuts），靠元素动画推进画面'
        )
    if liveness_violations:
        sample = liveness_violations[0]
        errors.append(
            f'检测到 {len(liveness_violations)} 个动态场景缺乏真实元素/实体隐喻演进（如 {sample.get("scene_id")}: {sample.get("reason")}）'
        )
    if opacity_lightups:
        sample = opacity_lightups[0]
        errors.append(
            f'检测到 {len(opacity_lightups)} 个场景存在先灰后亮“点亮式 PPT”退化（{sample.get("reason") or sample.get("scene_id")}），禁止提前排满半透明卡片仅靠改 opacity 点亮'
        )
    if spoiler_dumps:
        sample = spoiler_dumps[0]
        errors.append(
            f'检测到 {len(spoiler_dumps)} 个场景存在开场全屏剧透/静态填满 PPT（{sample.get("reason") or sample.get("scene_id")}），严禁为凑像素密度在 Beat 0 提前画满后续结论'
        )
    if premature:
        sample = premature[0]
        errors.append(
            f'检测到 {len(premature)} 处画面元素抢先旁白出现（如 {sample.get("scene_id")}/{sample.get("beat_id")} {sample.get("item_id")} 提前 {sample.get("lead_sec")}s），请绑定 speech_start / phraseTime'
        )
    if info_overwrites:
        sample = info_overwrites[0]
        errors.append(
            f'检测到 {len(info_overwrites)} 处并列指标/事件卡片原地覆盖前一条（如 {sample.get("scene_id")}/{sample.get("beat_id")} {sample.get("prev_label")} -> {sample.get("next_label")}），请改用 VM.drawKpiRail / VM.drawCumulativeStack 累进保留'
        )
    if floating_props:
        sample = floating_props[0]
        errors.append(
            f'检测到 {len(floating_props)} 处实景门店无互动悬空道具（如 {sample.get("scene_id")}/{sample.get("beat_id")} {sample.get("prop_id")}），请改用桌面展机、heldProp / drawHandoverProp 或 drawScreenInset'
        )
    if rapid_flips:
        sample = rapid_flips[0]
        errors.append(
            f'检测到 {len(rapid_flips)} 处大面积卡片高频翻页快闪 PPT（如 {sample.get("scene_id")} 连续 {sample.get("swaps")} 次翻页，均停 {sample.get("avg_sec")}s），请改用开放画布累进舞台（10-24s/主题）'
        )
    if redundant_data:
        sample = redundant_data[0]
        errors.append(
            f'检测到 {len(redundant_data)} 处同屏双载体重复展示同一组数据（如 {sample.get("scene_id")}/{sample.get("beat_id")} {sample.get("carriers")}），请删除复述卡片并改用主图居中留白或“证据 + 高一维洞察”分工（不限左右方位）'
        )
    if double_headlines:
        sample = double_headlines[0]
        errors.append(
            f'检测到 {len(double_headlines)} 处同屏叠加多套 L1 主标题（如 {sample.get("scene_id")}/{sample.get("beat_id")} {sample.get("headline_ids")}），每屏请仅保留唯一观点大标题'
        )
    if decorative_english:
        sample = decorative_english[0]
        errors.append(
            f'检测到 {len(decorative_english)} 处中文画面出现无业务意义的英文装饰词（如 {sample.get("scene_id")}/{sample.get("text_id")}: {sample.get("tokens")}），请改为清晰中文'
        )
    if small_fonts:
        sample = small_fonts[0]
        errors.append(
            f'检测到 {len(small_fonts)} 处 1080p 画布过小字号（如 {sample.get("scene_id")}/{sample.get("text_id")} {sample.get("font_size")}px < {sample.get("min_font_size")}px），请放大字号或精简单卡内容'
        )
    if translucent_overlays:
        sample = translucent_overlays[0]
        errors.append(
            f'检测到 {len(translucent_overlays)} 处实景门店叠放卡片采用半透明底板或整卡降透明（如 {sample.get("scene_id")}/{sample.get("text_id")}），请改用 100% 实底并用实色灰字退阶'
        )
    if skeleton_placeholders:
        sample = skeleton_placeholders[0]
        errors.append(
            f'检测到 {len(skeleton_placeholders)} 处信息页使用虚线灰条骨架占位槽（如 {sample.get("scene_id")}/{sample.get("placeholder_id")}），请改用 DS.evalReflowCards 动态重排或主角入坞'
        )
    if missing_glyphs:
        sample = missing_glyphs[0]
        errors.append(
            f'检测到 {len(missing_glyphs)} 处画面文字疑似缺字白洞/乱码（如 {sample.get("scene_id")}/{sample.get("text_id")}: {sample.get("text")}），请核查字体字形覆盖与文案'
        )
    if dom_overflows:
        sample = dom_overflows[0]
        errors.append(
            f'检测到 {len(dom_overflows)} 处 DOM 容器文字溢出或撞入底部字幕区（含叶子文本重叠，如 {sample.get("scene_id")}/{sample.get("item_id")} reason={sample.get("reason")}），请精简文案或改用 Sticky/手风琴/堆叠抽卡等动态舞台'
        )
    for label, grp in [
        ('模板复用超限（如 focusDockStage 反复套用）', template_overuses),
        ('Magic Move 敷衍小胶囊或同轨迹复读', magic_move_qualities),
        ('字幕包含角色名前缀', subtitle_role_prefixes),
        ('实景角色口型与旁白/对白错位', actor_speech_syncs),
        ('主舞台空白画布', blank_stages),
        ('连续多句口播主舞台无画面承接', beat_stagnations),
        ('场景步骤索引越界（atStep/endStep）', step_oobs),
    ]:
        if grp:
            s0 = grp[0]
            errors.append(f'检测到 {len(grp)} 处{label}（如 {s0.get("scene_id")}: {s0.get("reason")}）')
    if media_reuses:
        sample = media_reuses[0]
        errors.append(
            f'检测到 {len(media_reuses)} 处实拍/截图素材高频重复或低清拉伸糊图（{sample.get("reason") or sample.get("asset_id")}），请减少贴图复用或改用高清局部特写/原创图示'
        )
    if static_ppt_grids:
        sample = static_ppt_grids[0]
        errors.append(
            f'检测到 {len(static_ppt_grids)} 个场景退化为静态网格 PPT（{sample.get("reason") or sample.get("scene_id")}），请改用 WM 动作舞台或空间重排动画'
        )
    if visual_patterns:
        sample = visual_patterns[0]
        errors.append(
            f'检测到 {len(visual_patterns)} 处同集图表/版式骨架重复超限（{sample.get("reason") or sample.get("pattern")}），请切换构图骨架或按业务定制原生图形'
        )
    if card_ratio > max_card_box_ratio:
        errors.append(
            f'PPT 框体版式占比超标（{card_ratio:.1%} > {max_card_box_ratio:.0%} 上限），请将白框卡片改写为实景演出或开放画布动效'
        )
    if summary_ratio > max_summary_board_ratio:
        errors.append(
            f'定机位总结板书占比超标（{summary_ratio:.1%} > {max_summary_board_ratio:.0%} 上限），summary_board 仅用于总结卡与收尾清单'
        )
    if max_consec > max_consecutive_card_box:
        errors.append(
            f'连续出现 {max_consec} 个 PPT 框体 Beat（上限 {max_consecutive_card_box} 个），禁止连续卡片翻页'
        )
    # v9.4.0: Mandatory camera motion (dead_cams) is retired. All scenes default to locked framing
    # (`DS.steadyCamera()` or discrete `DS.evalShotCuts()`); motion is enforced via element liveness
    # (`scene_liveness_violations` + `static_ppt_grid_violations`) and anti-drift (`gratuitous_camera_motion_violations`).
    for c in cams:
        if c.get('intentional_camera') is True and int(c.get('direction_reversals', 0)) == 0:
            continue
        if int(c.get('continuous_drift_frames', 0)) >= 4 and (
            float(c.get('zoom_span', 0.0)) > 0.008 or float(c.get('pan_span_px', 0.0)) > 6.0
        ) and not gratuitous_cams:
            errors.append(
                f'检测到场景 {c.get("scene_id")} 存在缓慢推进/平移漂移运镜（连续漂移 {c.get("continuous_drift_frames")} 帧），请改为锁定机位、分镜切景或显式声明 DS.kenBurnsCamera()'
            )
            break

    pb = data.get('progress_bar_summary')
    total_beats = int(data.get('total_beats', 0))
    pb_explicitly_disabled = (not progress_bar_enabled) or (isinstance(pb, dict) and pb.get('mode') == 'disabled')
    if total_beats >= 12 and not pb_explicitly_disabled:
        if not isinstance(pb, dict) or pb.get('mode') != 'segmented' or int(pb.get('segment_count', 0)) < 2:
            errors.append(
                '未检测到分段章节进度条（禁止退化为单根总进度条），请调用 VisualMetaphors.drawSegmentedProgressBar + DirectorStage.buildNavSegments 并记录 auditor.recordProgressBar()'
            )
        elif int(pb.get('visited_segments', 0)) < min(2, int(pb.get('segment_count', 0))):
            errors.append(
                f'分段进度条未随时间轴正常切换（仅激活 {pb.get("visited_segments", 0)}/{pb.get("segment_count", 0)} 段），请检查 buildNavSegments 场景绑定'
            )

    steady_scenes = [
        c.get('scene_id') for c in cams
        if c.get('scene_id') and (
            c.get('layout_kind') == 'summary_board'
            or (
                int(c.get('continuous_drift_frames', 0)) == 0
                and (
                    int(c.get('shot_cut_count', 0)) > 0
                    or (float(c.get('zoom_span', 0.0)) <= 0.008 and float(c.get('pan_span_px', 0.0)) <= 6.0)
                )
            )
        )
    ]
    return {
        'total_frames': data.get('total_frames', 0),
        'total_beats': total_beats,
        'card_box_ratio': card_ratio,
        'summary_board_ratio': summary_ratio,
        'max_consecutive_card_box': max_consec,
        'floating_walk_count': len(floating),
        'text_actor_overlap_count': len(overlaps),
        'scene_replay_count': len(replays),
        'camera_sway_count': len(sways),
        'gratuitous_camera_motion_count': len(gratuitous_cams),
        'scene_liveness_count': len(liveness_violations),
        'opening_spoiler_dump_count': len(spoiler_dumps),
        'opacity_lightup_count': len(opacity_lightups),
        'premature_reveal_count': len(premature),
        'info_overwrite_count': len(info_overwrites),
        'floating_prop_count': len(floating_props),
        'rapid_card_flip_count': len(rapid_flips),
        'redundant_data_count': len(redundant_data),
        'double_headline_count': len(double_headlines),
        'decorative_english_count': len(decorative_english),
        'small_font_count': len(small_fonts),
        'translucent_overlay_count': len(translucent_overlays),
        'skeleton_placeholder_count': len(skeleton_placeholders),
        'missing_glyph_count': len(missing_glyphs),
        'media_reuse_count': len(media_reuses),
        'static_ppt_grid_count': len(static_ppt_grids),
        'visual_pattern_violation_count': len(visual_patterns),
        'progress_bar': pb,
        'steady_scenes': steady_scenes,
        'dead_camera_scenes': [],
        'errors': errors,
    }


def check_blueprint_render_parity(blueprint_path: Path, audit_path: Path) -> dict:
    """v9.5.0: Cross-check visual-blueprint.json claims against actual render_audit.json telemetry.

    Blocks blueprint-vs-code fakery where an AI post-processes JSON to pass check_visual_blueprint.py
    (claiming `shot_cuts`, `shared_anchor`, or spatial choreography) without implementing it in JS.
    """
    bp_raw = json.loads(blueprint_path.read_text(encoding='utf-8'))
    bp_scenes = bp_raw.get('scenes') if isinstance(bp_raw, dict) else bp_raw
    audit = json.loads(audit_path.read_text(encoding='utf-8'))
    if not isinstance(bp_scenes, list) or not isinstance(audit, dict):
        return {'checked_scenes': 0, 'errors': []}

    cam_by_scene = {c.get('scene_id'): c for c in (audit.get('camera_summary') or []) if c.get('scene_id')}
    motion_by_scene = {m.get('scene_id'): m for m in (audit.get('motion_summary') or []) if m.get('scene_id')}
    liveness_by_scene = {lv.get('scene_id'): lv for lv in (audit.get('liveness_summary') or []) if lv.get('scene_id')}
    anchors_by_scene = {}
    for rec in (audit.get('anchor_summary') or []):
        sid = rec.get('scene_id')
        if sid:
            anchors_by_scene[sid] = {str(a.get('token')) for a in (rec.get('anchors') or []) if a and a.get('token')}

    errors = []
    checked = 0
    for idx, sc in enumerate(bp_scenes):
        if not isinstance(sc, dict):
            continue
        sid = str(sc.get('scene_id') or '').strip()
        if not sid or sid not in cam_by_scene:
            continue
        checked += 1
        cam = cam_by_scene[sid]
        lk = str(sc.get('layout_kind') or cam.get('layout_kind') or '').strip().lower()
        cam_policy = str(sc.get('camera_policy') or '').strip().lower()
        frames = int(cam.get('frames', 0))
        shot_cuts = int(cam.get('shot_cut_count', 0))

        # 1. shot_cuts claimed in blueprint must actually cut in render telemetry
        if cam_policy == 'shot_cuts' and frames >= 48 and shot_cuts < 1:
            errors.append(
                f'蓝图与实渲不符：{sid} 声明了 camera_policy="shot_cuts"，但实渲 shot_cut_count=0；请实际调用 DS.evalShotCuts 实现近景/特写切换，或将蓝图改为 locked'
            )

        # 2. shared_anchor claimed in blueprint must register matching anchor tokens in both adjacent scenes
        cl = sc.get('continuity_link') if isinstance(sc.get('continuity_link'), dict) else {}
        cl_mode = str(cl.get('mode') or '').strip().lower()
        tr_raw = sc.get('transition_in')
        tr_type = str(tr_raw.get('type') if isinstance(tr_raw, dict) else (tr_raw or '')).strip().lower()
        if idx > 0 and (cl_mode == 'shared_anchor' or tr_type == 'shared_anchor'):
            prev_sid = str(bp_scenes[idx - 1].get('scene_id') or '').strip() if isinstance(bp_scenes[idx - 1], dict) else ''
            if prev_sid and prev_sid in cam_by_scene:
                shared = anchors_by_scene.get(prev_sid, set()) & anchors_by_scene.get(sid, set())
                if not shared:
                    errors.append(
                        f'蓝图与实渲不符：{prev_sid} → {sid} 声明了 shared_anchor 共享元素魔术移动，但实渲未在前后场景成对登记相同 token 的 auditor.recordAnchor()；严禁用后处理器刷假蓝图'
                    )

        # v10.0.0: Dropped mandatory recordMotionElement telemetry check for DOM/SVG scenes;
        # real narration-driven animation is verified via Gate B triplet+narration review sheets.

    return {'checked_scenes': checked, 'errors': errors}


def measure_loudness_ebur128(video: Path, audio_stream_index: int = None) -> dict:
    """Measure EBU R128 Integrated Loudness (LUFS), LRA (LU), and True Peak (dBTP) via FFmpeg (BUG-009)."""
    map_arg = f'0:{audio_stream_index}' if audio_stream_index is not None else '0:a:0'
    proc = subprocess.run([
        'ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-v', 'info',
        '-i', str(video), '-map', map_arg, '-af', 'ebur128=peak=true', '-f', 'null', '-',
    ], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    stderr = proc.stderr or ''
    summary_idx = stderr.rfind('Summary:')
    summary_text = stderr[summary_idx:] if summary_idx >= 0 else stderr
    i_match = re.search(r'I:\s*(-?[0-9]+(?:\.[0-9]+)?)\s*LUFS', summary_text)
    lra_match = re.search(r'LRA:\s*(-?[0-9]+(?:\.[0-9]+)?)\s*LU', summary_text)
    peak_match = re.search(r'Peak:\s*(-?[0-9]+(?:\.[0-9]+)?)\s*dBFS', summary_text)
    return {
        'ok': proc.returncode == 0 and i_match is not None,
        'integrated_lufs': float(i_match.group(1)) if i_match else None,
        'lra_lu': float(lra_match.group(1)) if lra_match else None,
        'true_peak_dbtp': float(peak_match.group(1)) if peak_match else None,
    }


def detect_black_and_freeze(video: Path, video_stream_index: int = 0,
                            black_min_sec: float = 0.3, freeze_min_sec: float = 2.5) -> dict:
    """Scan rendered video for black frames (>= 0.3s) and long freezes (>= 2.5s) via FFmpeg (BUG-V11)."""
    proc = subprocess.run([
        'ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-v', 'info',
        '-i', str(video), '-map', f'0:{video_stream_index}',
        '-vf', f'blackdetect=d={black_min_sec}:pix_th=0.10,freezedetect=n=-60dB:d={freeze_min_sec}',
        '-f', 'null', '-',
    ], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    stderr = proc.stderr or ''
    blacks = []
    for m in re.finditer(r'black_start:([0-9.]+)\s+black_end:([0-9.]+)\s+black_duration:([0-9.]+)', stderr):
        blacks.append({
            'start': round(float(m.group(1)), 3),
            'end': round(float(m.group(2)), 3),
            'duration': round(float(m.group(3)), 3),
        })
    freezes = []
    for m in re.finditer(r'freeze_start:\s*([0-9.]+).*?freeze_end:\s*([0-9.]+)\s+freeze_duration:\s*([0-9.]+)', stderr, re.S):
        freezes.append({
            'start': round(float(m.group(1)), 3),
            'end': round(float(m.group(2)), 3),
            'duration': round(float(m.group(3)), 3),
        })
    return {
        'ok': proc.returncode == 0 and len(blacks) == 0,
        'black_segments': blacks,
        'freeze_segments': freezes,
    }


def verify_video(video: Path, srt: Path = None, cover: Path = None,
                 require_attached_pic: bool = False, check_first_frame_cover: bool = True,
                 strict_no_punctuation: bool = True, max_srt_chars: int = 28,
                 timeline: Path = None, visual_audit: Path = None,
                 render_audit: Path = None, strict_ppt_guard: bool = False,
                 visual_blueprint: Path = None, state_json: Path = None,
                 progress_bar_enabled: bool = None, skip_loudness: bool = False,
                 target_lufs_min: float = -15.0, target_lufs_max: float = -13.0,
                 max_true_peak: float = -1.0, expected_fps: float = None,
                 skip_black_check: bool = False) -> dict:
    errors = []
    warnings = []
    report = {'video': str(video), 'ok': False, 'errors': errors, 'warnings': warnings, 'checks': {}}

    if not video.is_file():
        errors.append('视频文件不存在')
        return report

    meta = probe(video)
    main_videos = [s for s in meta.get('streams', []) if s.get('codec_type') == 'video' and not s.get('disposition', {}).get('attached_pic')]
    attached = [s for s in meta.get('streams', []) if s.get('codec_type') == 'video' and s.get('disposition', {}).get('attached_pic')]
    audios = [s for s in meta.get('streams', []) if s.get('codec_type') == 'audio']

    if len(main_videos) != 1:
        errors.append(f'主视频流数量异常: {len(main_videos)}')
        return report
    if len(audios) != 1:
        errors.append(f'音频流数量异常: {len(audios)}')
        return report

    v = main_videos[0]
    a = audios[0]
    dur = float(meta['format'].get('duration', 0))
    if (v.get('width'), v.get('height')) != (1920, 1080):
        errors.append(f'分辨率非 1920x1080: {v.get("width")}x{v.get("height")}')
    if v.get('pix_fmt') != 'yuv420p':
        errors.append(f'像素格式非 yuv420p: {v.get("pix_fmt")}')
    # BUG-V11: Assert expected frame rate (default 30fps or state.json fps; pass 0 to skip)
    actual_fps = _parse_fps(v.get('avg_frame_rate') or v.get('r_frame_rate'))
    target_fps = expected_fps
    if target_fps is None:
        target_fps = 30.0
        if state_json is not None and state_json.is_file():
            try:
                st_fps = json.loads(state_json.read_text(encoding='utf-8')).get('fps')
                if st_fps:
                    target_fps = float(st_fps)
            except Exception:
                pass
    if target_fps and target_fps > 0 and abs(actual_fps - float(target_fps)) > 0.5:
        errors.append(f'成片帧率不达标（实测 {actual_fps:.2f}fps，要求 {float(target_fps):.0f}fps），请统一重采样输出')
    if a.get('sample_rate') != '48000':
        errors.append(f'音频采样率非 48000Hz: {a.get("sample_rate")}')
    if dur <= 0:
        errors.append('视频时长无效')

    if not skip_black_check:
        bf = detect_black_and_freeze(video, v['index'])
        report['checks']['black_and_freeze'] = bf
        if bf['black_segments']:
            b0 = bf['black_segments'][0]
            errors.append(
                f'检测到 {len(bf["black_segments"])} 处异常黑帧（如 {b0["start"]}s–{b0["end"]}s 持续 {b0["duration"]}s），禁止交付含黑屏片段'
            )
        if bf['freeze_segments']:
            f0 = bf['freeze_segments'][0]
            warnings.append(
                f'检测到 {len(bf["freeze_segments"])} 处长静帧（如 {f0["start"]}s–{f0["end"]}s 持续 {f0["duration"]}s），请人工核查是否符合预期'
            )

    if require_attached_pic and not attached:
        errors.append('容器缺少 attached_pic 封面流')
    if cover is not None and not cover.is_file():
        errors.append(f'封面文件不存在: {cover}')

    # Full decode + audio stats
    decode = subprocess.run([
        'ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-v', 'info', '-xerror', '-err_detect', 'explode',
        '-i', str(video), '-map', f'0:{v["index"]}', '-map', f'0:{a["index"]}',
        '-af', 'astats=metadata=0:reset=0', '-f', 'null', '-',
    ], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    if decode.returncode != 0:
        errors.append('完整音视频流解码存在错误')
    peaks = re.findall(r'Peak level dB:\s*(-?(?:inf|[0-9]+(?:\.[0-9]+)?))', decode.stderr)
    if not peaks or float(peaks[-1]) <= -90:
        errors.append('音轨完全静音或无有效音频样本')

    # Tail audio cutoff check (last 0.15s)
    tail_start = max(0.0, dur - 0.15)
    tail_probe = subprocess.run([
        'ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-v', 'info',
        '-ss', f'{tail_start:.3f}', '-i', str(video), '-map', f'0:{a["index"]}',
        '-af', 'astats=metadata=0:reset=0', '-f', 'null', '-',
    ], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    tail_peaks = re.findall(r'Peak level dB:\s*(-?(?:inf|[0-9]+(?:\.[0-9]+)?))', tail_probe.stderr)
    tail_db = float(tail_peaks[-1]) if tail_peaks else -999.0
    if tail_db > -18.0:
        warnings.append(f'最后 0.15s 峰值较高 ({tail_db:.1f} dB)，请人工确认尾句完整无截断或多余起音')

    # EBU R128 loudness & True Peak gate (BUG-009): target -14 +/- 1 LUFS, True Peak <= -1.0 dBTP
    if not skip_loudness:
        loud = measure_loudness_ebur128(video, a['index'])
        report['checks']['loudness'] = loud
        if not loud.get('ok') or loud.get('integrated_lufs') is None:
            errors.append('无法通过 FFmpeg ebur128 测量成片响度（LUFS / True Peak）')
        else:
            lufs = loud['integrated_lufs']
            tp = loud.get('true_peak_dbtp')
            if lufs < target_lufs_min or lufs > target_lufs_max:
                errors.append(
                    f'成片响度超出标准范围（实测 {lufs:.1f} LUFS，目标 {target_lufs_min:.1f}..{target_lufs_max:.1f} LUFS），请经过 loudnorm=-14 LUFS 归一化后重新封装'
                )
            if tp is not None and tp > max_true_peak:
                errors.append(
                    f'成片音频真峰值过高（实测 {tp:.2f} dBTP > {max_true_peak:.1f} dBTP 上限），存在削波失真风险'
                )

    # Cover frame 0 vs frame 1 check (must not linger on static cover beyond frame 0)
    if check_first_frame_cover and cover and cover.is_file():
        f0 = frame_rgb(video, 0, v['index'])
        f1 = frame_rgb(video, 1, v['index'])
        cov = subprocess.check_output([
            'ffmpeg', '-v', 'error', '-i', str(cover), '-vf', 'scale=320:180,format=rgb24', '-f', 'rawvideo', '-',
        ])
        diff0 = _bytes_mae(f0, cov)
        diff1 = _bytes_mae(f1, cov)
        report['checks']['cover_frame0_mae'] = round(diff0, 2)
        report['checks']['cover_frame1_mae'] = round(diff1, 2)
        if diff0 > 12.0:
            errors.append(f'第 0 帧与封面图差异过大 (MAE={diff0:.1f})，首帧封面未写入')
        if diff1 < 2.0:
            errors.append(f'第 1 帧仍停留在封面图 (MAE={diff1:.1f})，违反默认仅首帧封面规范')

    # SRT checks
    if srt is not None:
        if not srt.is_file():
            errors.append(f'字幕文件不存在: {srt}')
        else:
            cues = read_srt(srt)
            if not cues:
                errors.append('字幕文件为空')
            for i, c in enumerate(cues):
                if '\n' in c['text']:
                    errors.append(f'字幕第 {i + 1} 条包含换行，须为单行')
                    break
                if len(c['text']) > max_srt_chars:
                    warnings.append(f'字幕第 {i + 1} 条较长 ({len(c["text"])} 字): {c["text"]}')
                if strict_no_punctuation and any(unicodedata.category(ch).startswith('P') for ch in c['text']):
                    errors.append(f'字幕第 {i + 1} 条含标点: {c["text"]}')
                    break
                if re.search(r'[\uFFFD\u25A1\u25AF]|[\u4e00-\u9fff][ \u3000]+[\u4e00-\u9fff]', c['text']):
                    errors.append(f'字幕第 {i + 1} 条检测到缺字白洞或中文异常空格: {c["text"]}')
                    break
                if re.match(r'^(?:(?:旁白|讲师|主播|主持人|黑衣店长|蓝衣店员|陈工|林主管|顾客|店长|店员)(?:[（(][^）)]{1,14}[）)])?\s*[：:]|(?:旁白|讲师|主播|主持人|黑衣店长|蓝衣店员|陈工|林主管)\s+)', c['text']):
                    errors.append(f'字幕第 {i + 1} 条包含角色名前缀，请从台词 text 中移除角色名: {c["text"]}')
                    break
                if i > 0 and cues[i - 1]['end'] > c['start'] + 0.002:
                    errors.append(f'字幕第 {i} 与 {i + 1} 条时间重叠')
                    break
                if c['end'] > dur + 0.1:
                    errors.append(f'字幕第 {i + 1} 条超出视频总时长')
                    break
            report['checks']['srt_cues'] = len(cues)

    effective_pb = True if progress_bar_enabled is None else bool(progress_bar_enabled)
    if progress_bar_enabled is None and state_json is not None and state_json.is_file():
        try:
            st = json.loads(state_json.read_text(encoding='utf-8'))
            prefs = (st.get('specs') or {}).get('director_preferences') or {}
            if 'bottom_progress_bar' in prefs:
                effective_pb = bool(prefs['bottom_progress_bar'])
        except Exception:
            pass

    steady_scenes = set()
    if render_audit is not None:
        if not render_audit.is_file():
            errors.append(f'渲染遥测审计文件不存在: {render_audit}')
        else:
            ra = check_render_audit(render_audit, progress_bar_enabled=effective_pb)
            report['checks']['render_audit'] = ra
            steady_scenes = set(ra.get('steady_scenes') or [])
            errors.extend(ra['errors'])

    if timeline is not None:
        if not timeline.is_file():
            errors.append(f'时间轴文件不存在: {timeline}')
        else:
            fps = _parse_fps(v.get('avg_frame_rate') or v.get('r_frame_rate'))
            pacing = check_beat_visual_pacing(video, v['index'], fps, dur, timeline, steady_scenes=steady_scenes)
            report['checks']['beat_pacing'] = pacing
            target = errors if strict_ppt_guard else warnings
            target.extend(pacing['issues'])
            if srt is not None and srt.is_file():
                tl_data = json.loads(timeline.read_text(encoding='utf-8'))
                tl_beats = tl_data.get('timeline') or tl_data.get('lines') or []
                srt_cues = read_srt(srt)
                if tl_beats and srt_cues:
                    tail_drift = abs(float(srt_cues[-1]['end']) - float(tl_beats[-1].get('end', 0.0)))
                    report['checks']['srt_timeline_tail_drift_sec'] = round(tail_drift, 3)
                    if tail_drift > 0.8:
                        errors.append(
                            f'字幕文件与渲染时间轴尾部漂移 {tail_drift:.2f}s（请核对局部配音热替换后 .srt 与 timeline.json 是否同步）'
                        )

    if visual_audit is not None:
        if not visual_audit.is_file():
            errors.append(f'画面密度审计文件不存在: {visual_audit}')
        else:
            audit_data = json.loads(visual_audit.read_text(encoding='utf-8'))
            overloaded = [
                row for row in audit_data.get('beats', [])
                if int(row.get('screen_chars', 0)) > 45
            ]
            report['checks']['visual_audit_beats'] = len(audit_data.get('beats', []))
            report['checks']['overloaded_screen_beats'] = [r.get('id') for r in overloaded]
            if overloaded:
                msg = f'同屏文字过载（>45 字）的镜头: {", ".join(str(r.get("id")) for r in overloaded)}'
                (errors if strict_ppt_guard else warnings).append(msg)

    if visual_blueprint is not None:
        if not visual_blueprint.is_file():
            errors.append(f'全集视觉多样性蓝图文件不存在: {visual_blueprint}')
        else:
            from check_visual_blueprint import check_blueprint_file
            bp = check_blueprint_file(visual_blueprint)
            report['checks']['visual_blueprint'] = bp
            errors.extend(bp.get('errors') or [])
            if render_audit is not None and render_audit.is_file():
                parity = check_blueprint_render_parity(visual_blueprint, render_audit)
                report['checks']['blueprint_render_parity'] = parity
                errors.extend(parity.get('errors') or [])

    report['checks'].update({
        'resolution': f'{v.get("width")}x{v.get("height")}',
        'fps': v.get('avg_frame_rate'),
        'duration': round(dur, 3),
        'sample_rate': a.get('sample_rate'),
        'has_attached_pic': bool(attached),
        'tail_150ms_peak_db': None if math.isinf(tail_db) else round(tail_db, 2),
        'scope': 'technical decode, single-frame cover, SRT, beat-pacing/replay anti-cheat, v9.0 DirectorStage render_audit & visual diversity blueprint hard gate',
    })
    report['ok'] = not errors
    return report


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('video', type=Path)
    p.add_argument('--srt', type=Path)
    p.add_argument('--cover', type=Path)
    p.add_argument('--timeline', type=Path, help='Optional tts_sync timeline.json to detect stagnant PPT stretches and animation replays')
    p.add_argument('--visual-audit', type=Path, help='Optional per-beat screen_chars / visual_metaphor audit JSON')
    p.add_argument('--render-audit', type=Path, help='v9.0 DirectorStage render_audit.json hard gate (blocks floating walk, overlap, redundancy, double headline, pattern repeat, PPT >25%%, dead camera)')
    p.add_argument('--visual-blueprint', type=Path, help='v9.0 visual-blueprint.json diversity & anti-redundancy check')
    p.add_argument('--state-json', type=Path, help='Optional versions/vX/state.json to sync bottom_progress_bar preference')
    p.add_argument('--no-progress-bar', action='store_true', help='Skip segmented progress bar requirement when progress bar is disabled')
    p.add_argument('--skip-loudness', action='store_true', help='Skip EBU R128 loudness & True Peak gate')
    p.add_argument('--target-lufs-min', type=float, default=-15.0)
    p.add_argument('--target-lufs-max', type=float, default=-13.0)
    p.add_argument('--max-true-peak', type=float, default=-1.0)
    p.add_argument('--expected-fps', type=float, default=None, help='Expected frame rate (default 30 or state.json fps; pass 0 to disable)')
    p.add_argument('--skip-black-check', action='store_true', help='Skip blackdetect/freezedetect scan')
    p.add_argument('--strict-ppt-guard', action='store_true', help='Fail instead of warn when PPT stagnation, animation replay, or dense text is found')
    p.add_argument('--require-attached-pic', action='store_true')
    p.add_argument('--no-first-frame-cover', action='store_true')
    p.add_argument('--allow-punctuation', action='store_true')
    args = p.parse_args()
    res = verify_video(
        args.video, args.srt, args.cover,
        require_attached_pic=args.require_attached_pic,
        check_first_frame_cover=not args.no_first_frame_cover,
        strict_no_punctuation=not args.allow_punctuation,
        timeline=args.timeline,
        visual_audit=args.visual_audit,
        render_audit=args.render_audit,
        strict_ppt_guard=args.strict_ppt_guard,
        visual_blueprint=args.visual_blueprint,
        state_json=args.state_json,
        progress_bar_enabled=False if args.no_progress_bar else None,
        skip_loudness=args.skip_loudness,
        target_lufs_min=args.target_lufs_min,
        target_lufs_max=args.target_lufs_max,
        max_true_peak=args.max_true_peak,
        expected_fps=args.expected_fps,
        skip_black_check=args.skip_black_check,
    )
    print(json.dumps(res, ensure_ascii=False, indent=2))
    raise SystemExit(0 if res['ok'] else 1)


if __name__ == '__main__':
    main()
