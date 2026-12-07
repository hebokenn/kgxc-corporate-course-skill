#!/usr/bin/env python3
"""Gate B Visual Review Sheet Generator (v10.0.0).

Extracts A (opening +1s) / B (midpoint) / C (closing -0.5s) frames for every scene
along with the exact spoken narration line at each timestamp, and outputs:
  1. review_triplets.html   — self-contained visual review sheet (zero external deps)
  2. review_overview_3x3.png — 9-frame contact sheet for a 10-second squint test
  3. review_manifest.json   — structured timestamps & narration lines

Usage:
  python3 build_review_sheet.py <video.mp4> --timeline <timeline.json> --out-dir <review_dir>
"""
import argparse
import base64
import html
import json
import shutil
import subprocess
import tempfile
from pathlib import Path


def find_bin(name: str) -> str:
    found = shutil.which(name)
    if found:
        return found
    for prefix in ('/opt/homebrew/bin', '/usr/local/bin', '/usr/bin'):
        cand = Path(prefix) / name
        if cand.is_file():
            return str(cand)
    raise FileNotFoundError(f'找不到可执行文件 {name}，请确认已安装 ffmpeg')


def group_scenes(beats: list) -> list:
    scenes = []
    for b in beats:
        sid = str(b.get('scene_id') or b.get('id') or 'scene')
        st = float(b.get('start', 0.0))
        et = float(b.get('end', st + 0.5))
        if scenes and scenes[-1]['scene_id'] == sid:
            scenes[-1]['end'] = max(scenes[-1]['end'], et)
            scenes[-1]['beats'].append(b)
        else:
            scenes.append({
                'scene_id': sid,
                'layout_kind': str(b.get('layout_kind') or ''),
                'start': st,
                'end': et,
                'beats': [b],
            })
    return scenes


def line_at(beats: list, ts: float) -> str:
    for b in beats:
        if float(b.get('start', 0.0)) - 0.05 <= ts <= float(b.get('end', 0.0)) + 0.05:
            return str(b.get('text') or '').strip()
    if not beats:
        return ''
    closest = min(beats, key=lambda b: abs(((float(b.get('start', 0)) + float(b.get('end', 0))) * 0.5) - ts))
    return str(closest.get('text') or '').strip()


def extract_frame(ffmpeg_bin: str, video: Path, ts: float, out_path: Path, width: int = 640) -> None:
    subprocess.run([
        ffmpeg_bin, '-v', 'error', '-y',
        '-ss', f'{max(0.0, ts):.3f}', '-i', str(video),
        '-frames:v', '1',
        '-vf', f'scale={width}:-1',
        str(out_path),
    ], check=True)


def build_overview_3x3(ffmpeg_bin: str, mid_frames: list, out_png: Path) -> bool:
    if not mid_frames:
        return False
    n = len(mid_frames)
    if n >= 9:
        picks = [mid_frames[round(i * (n - 1) / 8)] for i in range(9)]
    else:
        picks = list(mid_frames) + [mid_frames[-1]] * (9 - n)
    args = [ffmpeg_bin, '-v', 'error', '-y']
    for p in picks:
        args.extend(['-i', str(p)])
    layout = '0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0|0_h0+h3|w0_h0+h3|w0+w1_h0+h3'
    filter_complex = (
        '[0:v][1:v][2:v][3:v][4:v][5:v][6:v][7:v][8:v]'
        f'xstack=inputs=9:layout={layout}[out]'
    )
    args.extend(['-filter_complex', filter_complex, '-map', '[out]', str(out_png)])
    subprocess.run(args, check=True)
    return True


def render_html(video: Path, rows: list) -> str:
    cards = []
    for idx, r in enumerate(rows, 1):
        cols = []
        for slot in ('A', 'B', 'C'):
            item = r['frames'][slot]
            b64 = item['b64']
            ts = item['ts']
            text = html.escape(item['text'] or '（无台词）')
            label = {'A': 'A · 开场', 'B': 'B · 中段', 'C': 'C · 收尾'}[slot]
            cols.append(
                f'<div class="frame-col">'
                f'<div class="frame-tag">{label} <span>{ts:.1f}s</span></div>'
                f'<img src="data:image/jpeg;base64,{b64}" alt="{html.escape(r["scene_id"])}_{slot}" />'
                f'<div class="line-text">“{text}”</div>'
                f'</div>'
            )
        cards.append(
            f'<section class="scene-row">'
            f'<div class="scene-head">'
            f'<span class="scene-idx">#{idx:02d}</span>'
            f'<strong>{html.escape(r["scene_id"])}</strong>'
            f'<span class="meta">{html.escape(r["layout_kind"] or "scene")} · {r["start"]:.1f}s–{r["end"]:.1f}s ({r["dur"]:.1f}s, {r["beat_count"]} 句)</span>'
            f'</div>'
            f'<div class="triplet">{"".join(cols)}</div>'
            f'</section>'
        )

    return f'''<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>门禁 B 三联帧审阅表 · {html.escape(video.name)}</title>
<style>
  * {{ box-sizing: border-box; }}
  body {{ margin: 0; padding: 28px 36px 64px; background: #F4F6FA; color: #1A243B; font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif; }}
  header {{ background: #FFFFFF; border: 1px solid #D8E0EE; border-radius: 14px; padding: 20px 24px; margin-bottom: 24px; }}
  h1 {{ margin: 0 0 8px; font-size: 22px; }}
  .sub {{ color: #52607A; font-size: 14px; margin-bottom: 14px; }}
  .veto {{ display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 18px; background: #FFF5F6; border: 1px solid #F3C4CE; border-radius: 10px; padding: 12px 16px; font-size: 13px; color: #7C1E33; }}
  .veto div {{ line-height: 1.5; }}
  .scene-row {{ background: #FFFFFF; border: 1px solid #DCE3F0; border-radius: 14px; padding: 16px 18px; margin-bottom: 18px; }}
  .scene-head {{ display: flex; align-items: baseline; gap: 10px; margin-bottom: 12px; }}
  .scene-idx {{ background: #1F49A3; color: #FFF; font-weight: 800; font-size: 12px; padding: 2px 8px; border-radius: 999px; }}
  .scene-head strong {{ font-size: 16px; }}
  .scene-head .meta {{ color: #63708A; font-size: 13px; }}
  .triplet {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }}
  .frame-col {{ background: #F8FAFD; border: 1px solid #E3E8F2; border-radius: 10px; padding: 10px; }}
  .frame-tag {{ display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; color: #1F49A3; margin-bottom: 6px; }}
  .frame-tag span {{ color: #6B7892; font-weight: 600; }}
  .frame-col img {{ width: 100%; height: auto; display: block; border-radius: 6px; border: 1px solid #D5DEEC; }}
  .line-text {{ margin-top: 8px; font-size: 13px; line-height: 1.45; color: #22304D; }}
</style>
</head>
<body>
<header>
  <h1>门禁 B · 场景三联帧与台词审阅表（{html.escape(video.name)}）</h1>
  <div class="sub">共 {len(rows)} 个场景 · 每场抽取 A（开场）/ B（中段）/ C（收尾）三帧，配对应时刻真实口播台词。</div>
  <div class="veto">
    <div><strong>一票否决 1｜反过检外挂：</strong>画面是否存在无教学意义的顶部数字节拍条、空画布悬空线或机械缩放白框？</div>
    <div><strong>一票否决 2｜随讲演进：</strong>A → B → C 的变化是否真实对应下方台词推进？遮住字幕能否看出逻辑递进？</div>
    <div><strong>一票否决 3｜版式质感：</strong>是否退化成呆板白框堆字、左右留白失衡或文字拥挤贴边？</div>
    <div><strong>一票否决 4｜实景洁净：</strong>门店实景中 UI/文字是否压住人物、货架或灯箱？1 秒能否看清唯一视觉主角？</div>
  </div>
</header>
{"".join(cards)}
</body>
</html>
'''


def build_review_sheet(video: Path, timeline_path: Path, out_dir: Path, thumb_width: int = 640) -> dict:
    ffmpeg_bin = find_bin('ffmpeg')
    tl_raw = json.loads(timeline_path.read_text(encoding='utf-8'))
    beats = tl_raw.get('timeline') or tl_raw.get('lines') or []
    scenes = group_scenes(beats)
    if not scenes:
        raise SystemExit('timeline.json 未包含任何场景/Beat')

    out_dir.mkdir(parents=True, exist_ok=True)
    rows = []
    all_frame_paths = []

    with tempfile.TemporaryDirectory(prefix='kgxc_review_') as tmp:
        tmp_dir = Path(tmp)
        for idx, sc in enumerate(scenes):
            dur = max(0.2, sc['end'] - sc['start'])
            t_a = sc['start'] + min(4.0, max(1.0, dur * 0.12))
            t_b = sc['start'] + dur * 0.5
            t_c = max(t_b, sc['end'] - min(0.5, dur * 0.12))
            frame_info = {}
            for slot, ts in (('A', t_a), ('B', t_b), ('C', t_c)):
                img_path = tmp_dir / f'{idx:02d}_{slot}.jpg'
                extract_frame(ffmpeg_bin, video, ts, img_path, width=thumb_width)
                b64 = base64.b64encode(img_path.read_bytes()).decode('ascii')
                frame_info[slot] = {
                    'ts': round(ts, 2),
                    'text': line_at(sc['beats'], ts),
                    'b64': b64,
                }
                all_frame_paths.append(img_path)
            rows.append({
                'scene_id': sc['scene_id'],
                'layout_kind': sc['layout_kind'],
                'start': round(sc['start'], 2),
                'end': round(sc['end'], 2),
                'dur': round(dur, 2),
                'beat_count': len(sc['beats']),
                'frames': frame_info,
            })

        overview_png = out_dir / 'review_overview_3x3.png'
        build_overview_3x3(ffmpeg_bin, all_frame_paths, overview_png)

    html_out = out_dir / 'review_triplets.html'
    html_out.write_text(render_html(video, rows), encoding='utf-8')

    manifest = {
        'video': str(video),
        'timeline': str(timeline_path),
        'scene_count': len(rows),
        'triplets_html': str(html_out),
        'overview_3x3_png': str(out_dir / 'review_overview_3x3.png'),
        'scenes': [
            {
                'scene_id': r['scene_id'],
                'layout_kind': r['layout_kind'],
                'start': r['start'],
                'end': r['end'],
                'dur': r['dur'],
                'frames': {k: {'ts': v['ts'], 'text': v['text']} for k, v in r['frames'].items()},
            }
            for r in rows
        ],
    }
    manifest_out = out_dir / 'review_manifest.json'
    manifest_out.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    return manifest


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('video', type=Path, help='Encoded final MP4')
    p.add_argument('--timeline', type=Path, required=True, help='timeline.json or audio_manifest.json')
    p.add_argument('--out-dir', type=Path, required=True, help='Output directory for review sheets')
    p.add_argument('--thumb-width', type=int, default=640, help='Thumbnail width in px (default 640)')
    args = p.parse_args()
    res = build_review_sheet(args.video, args.timeline, args.out_dir, thumb_width=args.thumb_width)
    print(json.dumps({k: v for k, v in res.items() if k != 'scenes'}, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
