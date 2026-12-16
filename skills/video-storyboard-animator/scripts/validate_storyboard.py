#!/usr/bin/env python3
"""Stage 4.1.6 storyboard spec validation gate for video-storyboard-animator.

Validates storyboard_spec_<scene_id>.json (unified single source of truth replacing shot_plan.json):
- Required top-level fields & valid medium_mode (M1..M4)
- Required shot fields: shot_id, beat_ids, duration_hint_sec, ai_video_prompt,
  staging_and_coordinates (bg/mg/fg), entrances_and_exits, camera_and_depth,
  disney_principles (>=3), transition_to_next (no hard cut), layout_signature,
  shell_mode (fullbleed/open_stage/shell), speaking_actors
- Adjacent shots in the same scene MUST NOT reuse the same layout_signature
- Cross-checks beat_ids & speaking_actors against lines.json (zero actor ID typos)
- Cross-checks referenced IMG-XX / VID-XX against state.json media whitelist
- Optional episode-wide renderSceneShell (shell_mode == 'shell') <= 30% check
"""
import argparse
import json
import re
import sys
from pathlib import Path

VALID_MODES = {'M1', 'M2', 'M3', 'M4'}
VALID_SHELL_MODES = {'fullbleed', 'open_stage', 'shell'}
BANNED_VAGUE_PROMPTS = ('展示要点', '淡入呈现', '展示对比卡片', '平铺卡片', '展示文字', '静置显示', '依次淡入')
BANNED_HARD_CUTS = {'硬切', '直接切换', '淡入淡出', '切屏', 'hard cut'}
MEDIA_ID_RE = re.compile(r'\b(?:IMG|VID)-\d{2,3}\b')
HARDCODED_ACTOR_SUFFIX_RE = re.compile(r'^(?:staff|cust|customer|mgr|manager)_0?\d+$', re.IGNORECASE)
STRIP_PUNCT_RE = re.compile(r'[\s·•—\-:：,，.。!！?？/\\|()（）\[\]【】「」“”"\'、]+')


def load_lines(path: Path) -> list:
    raw = json.loads(path.read_text(encoding='utf-8'))
    if isinstance(raw, list):
        return raw
    if isinstance(raw, dict):
        return raw.get('lines') or raw.get('beats') or []
    return []


def load_timeline_beats(path: Path) -> dict:
    if not path or not path.is_file():
        return {}
    try:
        raw = json.loads(path.read_text(encoding='utf-8'))
    except Exception:
        return {}
    out = {}
    for ln in raw.get('lines') or []:
        bid = str(ln.get('id') or '')
        if bid and isinstance(ln.get('start'), (int, float)) and isinstance(ln.get('end'), (int, float)):
            out[bid] = ln
    return out


def validate_v3_shot(
    sh: dict,
    sh_id: str,
    scene_id: str,
    scene_beats: dict,
    timeline_beats: dict,
    approved_media: set,
    excluded_media: set,
    errors: list,
    warnings: list,
):
    beat_ids = sh.get('beat_ids')
    if not isinstance(beat_ids, list) or not beat_ids:
        errors.append(f'{sh_id}: 缺少非空 beat_ids')
        beat_ids = []
    else:
        for bid in beat_ids:
            if scene_beats and str(bid) not in scene_beats:
                errors.append(f'{sh_id}: beat_id "{bid}" 不属于场景 {scene_id} 的 lines.json')

    # Determine real shot duration from aligned_timeline if available, else duration_hint_sec
    tl_matches = [timeline_beats[str(b)] for b in beat_ids if str(b) in timeline_beats]
    if tl_matches:
        shot_dur = max(0.5, max(x['end'] for x in tl_matches) - min(x['start'] for x in tl_matches))
    else:
        dur = sh.get('duration_hint_sec')
        shot_dur = float(dur) if isinstance(dur, (int, float)) and dur > 0 else 0.0
    if shot_dur < 1.5 or shot_dur > 60.0:
        errors.append(f'{sh_id}: 镜头时长异常 ({shot_dur:.1f}s)，请检查 beat_ids 或 duration_hint_sec')

    cam = str(sh.get('camera_plan') or sh.get('camera_and_depth') or '').strip()
    if len(cam) < 6:
        errors.append(f'{sh_id}: 缺少 camera_plan（摄影机推拉/单焦演进方案，至少 6 字）')

    cues = sh.get('cues')
    if not isinstance(cues, list) or not cues:
        errors.append(f'{sh_id}: v3 分镜必须提供秒级视觉节拍表 cues（每 2–3 秒一个视觉动词，防止画面干等）')
    else:
        times = []
        for ci, c in enumerate(cues, 1):
            if not isinstance(c, dict):
                errors.append(f'{sh_id}.cues[{ci}]: 必须为对象')
                continue
            t_sec = c.get('t_sec')
            if not isinstance(t_sec, (int, float)) or t_sec < 0:
                errors.append(f'{sh_id}.cues[{ci}]: 缺少合法相对秒数 t_sec (>= 0)')
            else:
                times.append(float(t_sec))
            verb = str(c.get('verb') or '').strip()
            action = str(c.get('visual_action') or '').strip()
            if not verb or len(action) < 6:
                errors.append(f'{sh_id}.cues[{ci}]: 必须写清视觉动词 verb 与具象画面动作 visual_action（>= 6 字）')
            for vague in BANNED_VAGUE_PROMPTS:
                if vague in action or vague in verb:
                    errors.append(f'{sh_id}.cues[{ci}]: 含空泛 PPT 表述 "{vague}"，请改为具体形变/运镜/交互动作')
            screen_text = str(c.get('screen_text') or '').strip()
            clean_len = len(STRIP_PUNCT_RE.sub('', screen_text))
            if clean_len > 28:
                errors.append(
                    f'{sh_id}.cues[{ci}]: screen_text 过密（净字数 {clean_len} > 28，"{screen_text[:18]}..."），请压缩为主词<=10字+短注<=16字，完整逻辑交给配音与字幕'
                )

        if times and shot_dur >= 4.0:
            times_sorted = sorted(times)
            if times_sorted[0] > 2.0:
                errors.append(f'{sh_id}: 开镜前 {times_sorted[0]:.1f}s 无视觉动作（超过 2.0s 红线），严禁开场干等')
            for a, b in zip(times_sorted, times_sorted[1:]):
                gap = b - a
                if gap > 3.8:
                    errors.append(f'{sh_id}: {a:.1f}s -> {b:.1f}s 之间存在 {gap:.1f}s 视觉空窗（> 3.8s 红线），请拆出中间视觉动作防干等')
            tail_gap = shot_dur - times_sorted[-1]
            if tail_gap > 4.5:
                errors.append(f'{sh_id}: 最后一个 cue ({times_sorted[-1]:.1f}s) 距镜头结束 ({shot_dur:.1f}s) 间隔 {tail_gap:.1f}s（> 4.5s 红线），请补充收束动作或归档动作')

    trans_id = str(sh.get('transition_id') or '').strip()
    shared_anchor = str(sh.get('shared_element_anchor') or '').strip()
    if shared_anchor and trans_id.upper() in {'T4', 'T7', 'T8', 'T10'}:
        errors.append(
            f'{sh_id}: 已声明共享视觉锚点 shared_element_anchor="{shared_anchor}"，严禁使用整屏覆写转场 {trans_id} 洗屏重画，请改用 T13 或 T3'
        )
    trans = str(sh.get('transition_to_next') or '').strip()
    if trans and trans.lower() in BANNED_HARD_CUTS:
        errors.append(f'{sh_id}: transition_to_next 禁止仅写 "{trans}"')

    actors = sh.get('speaking_actors')
    if not isinstance(actors, list):
        errors.append(f'{sh_id}: speaking_actors 必须为数组（无角色发言时填 []）')
    else:
        for act in actors:
            if HARDCODED_ACTOR_SUFFIX_RE.match(str(act)):
                errors.append(f'{sh_id}: speaking_actors 含硬编码标杆后缀 ID "{act}"，必须与 lines.json 的 speaker_id 逐字一致')
        if scene_beats and beat_ids:
            expected_actors = sorted({
                str(scene_beats[str(bid)].get('speaker_id'))
                for bid in beat_ids
                if str(bid) in scene_beats and str(scene_beats[str(bid)].get('speaker_id') or 'narrator') != 'narrator'
            })
            missing = [a for a in expected_actors if a not in actors]
            if missing:
                errors.append(f'{sh_id}: lines.json 存在非旁白发言人 {missing}，未写入 speaking_actors')

    if approved_media or excluded_media:
        blob = json.dumps(sh, ensure_ascii=False)
        for mid in sorted(set(MEDIA_ID_RE.findall(blob))):
            if mid in excluded_media:
                errors.append(f'{sh_id}: 引用了排除清单素材 {mid}')
            elif approved_media and mid not in approved_media:
                errors.append(f'{sh_id}: 引用了不在 Gate 1 白名单内的素材 {mid}')

    return beat_ids


def validate_storyboard(
    spec_path: Path,
    lines_path: Path = None,
    state_path: Path = None,
    all_specs_dir: Path = None,
    aligned_timeline_path: Path = None,
) -> dict:
    spec = json.loads(spec_path.read_text(encoding='utf-8'))
    errors = []
    warnings = []

    schema = str(spec.get('schema') or '').strip()
    is_v3 = schema == 'kgxc-storyboard-spec/3'
    is_legacy_v1 = schema not in {'kgxc-storyboard-spec/2', 'kgxc-storyboard-spec/3'}

    scene_id = str(spec.get('scene_id') or '').strip()
    mode = str(spec.get('medium_mode') or ('M4' if is_v3 else '')).strip()
    shots = spec.get('shots')

    if not scene_id:
        errors.append('缺少 scene_id')
    if not is_v3 and mode not in VALID_MODES:
        errors.append(f'medium_mode 非法 ({mode!r})，必须为 M1 / M2 / M3 / M4')
    if is_v3:
        anchor = spec.get('visual_anchor')
        if not isinstance(anchor, dict) or not str(anchor.get('hero') or '').strip() or not str(anchor.get('ref_frame') or '').strip():
            errors.append('v3 分镜必须声明 visual_anchor: { ref_frame: "已核验参考图/风格帧", hero: "本场唯一视觉隐喻/主角" }')
    if not isinstance(shots, list) or not shots:
        errors.append('shots 必须为非空数组（建议每场 2–5 个子镜头）')
        shots = []
    elif len(shots) > 6:
        warnings.append(f'单场拆出 {len(shots)} 个子镜头，建议控制在 2–5 个以防节奏过碎')

    # Prepare lines.json cross-check
    scene_beats = {}
    if lines_path and lines_path.is_file():
        for ln in load_lines(lines_path):
            if str(ln.get('scene_id') or ln.get('scene') or '') == scene_id:
                scene_beats[str(ln.get('id') or '')] = ln

    # Prepare aligned_timeline beats (auto-discover if not passed)
    tl_path = aligned_timeline_path
    if not tl_path:
        cand_dir = spec_path.parent.parent / '05_audio'
        if cand_dir.is_dir():
            found = sorted(cand_dir.glob('*/aligned_timeline.json'))
            if found:
                tl_path = found[0]
    timeline_beats = load_timeline_beats(tl_path)

    # Prepare media whitelist cross-check
    approved_media = set()
    excluded_media = set()
    if state_path and state_path.is_file():
        st = json.loads(state_path.read_text(encoding='utf-8'))
        prefs = (st.get('specs') or {}).get('director_preferences') or {}
        approved_media = set(prefs.get('approved_media_refs') or prefs.get('selected_media_ids') or [])
        excluded_media = set(prefs.get('excluded_media') or [])

    prev_sig = None
    prev_trans_id = None
    covered_beat_ids = set()
    seen_shot_ids = set()

    for idx, sh in enumerate(shots, 1):
        if not isinstance(sh, dict):
            errors.append(f'shots[{idx}] 不是对象')
            continue

        sh_id = str(sh.get('shot_id') or f'shot#{idx}').strip()
        if sh_id in seen_shot_ids:
            errors.append(f'重复的 shot_id: {sh_id}')
        seen_shot_ids.add(sh_id)

        if is_v3:
            b_ids = validate_v3_shot(
                sh, sh_id, scene_id, scene_beats, timeline_beats,
                approved_media, excluded_media, errors, warnings,
            )
            for bid in b_ids:
                covered_beat_ids.add(str(bid))
            sig = str(sh.get('layout_signature') or '').strip()
            if not sig:
                errors.append(f'{sh_id}: 缺少 layout_signature（构图签名，用于相邻与跨场防雷同）')
            else:
                if prev_sig and sig == prev_sig:
                    errors.append(f'{sh_id}: 相邻子镜头连续复用相同 layout_signature "{sig}"')
                prev_sig = sig
            continue

        beat_ids = sh.get('beat_ids')
        if not isinstance(beat_ids, list) or not beat_ids:
            errors.append(f'{sh_id}: 缺少非空 beat_ids')
            beat_ids = []
        else:
            for bid in beat_ids:
                covered_beat_ids.add(str(bid))
                if scene_beats and str(bid) not in scene_beats:
                    errors.append(f'{sh_id}: beat_id "{bid}" 不属于场景 {scene_id} 的 lines.json')

        dur = sh.get('duration_hint_sec')
        if not isinstance(dur, (int, float)) or dur < 2.0 or dur > 45.0:
            errors.append(f'{sh_id}: duration_hint_sec 异常 ({dur!r})，应为 2–45 秒数值')
        elif dur > 18.0:
            warnings.append(f'{sh_id}: 子镜头时长 {dur}s 偏长（建议 3–12s），请确保中段有明确焦点迁移')

        prompt = str(sh.get('ai_video_prompt') or '').strip()
        if len(prompt) < 20:
            errors.append(f'{sh_id}: ai_video_prompt 过短（< 20 字），必须写清景别、主体位置与连续动作')
        for vague in BANNED_VAGUE_PROMPTS:
            if vague in prompt:
                errors.append(f'{sh_id}: ai_video_prompt 含空泛表述 "{vague}"，必须改为具象视觉动作')

        staging = sh.get('staging_and_coordinates')
        if not isinstance(staging, dict) or not all(str(staging.get(k) or '').strip() for k in ('bg', 'mg', 'fg')):
            errors.append(f'{sh_id}: staging_and_coordinates 必须完整声明 bg / mg / fg 三层')

        exits = sh.get('entrances_and_exits')
        if not isinstance(exits, list) or not exits:
            errors.append(f'{sh_id}: entrances_and_exits 必须列出至少 1 个元素的进退场规则')

        cam = str(sh.get('camera_and_depth') or '').strip()
        if len(cam) < 8:
            errors.append(f'{sh_id}: camera_and_depth 缺失或过短')

        disney = sh.get('disney_principles')
        if not isinstance(disney, list) or len(disney) < 3:
            errors.append(f'{sh_id}: disney_principles 必须至少落地 3 条迪士尼动画法则（当前 {len(disney) if isinstance(disney, list) else 0}）')

        trans = str(sh.get('transition_to_next') or '').strip()
        if not trans:
            errors.append(f'{sh_id}: 缺少 transition_to_next（与下一镜头衔接方式）')
        elif trans.lower() in BANNED_HARD_CUTS:
            errors.append(f'{sh_id}: transition_to_next 禁止仅写 "{trans}"，必须说明物理衔接手法')

        trans_id = str(sh.get('transition_id') or '').strip()
        shared_anchor = str(sh.get('shared_element_anchor') or '').strip()
        if shared_anchor and trans_id.upper() in {'T4', 'T7', 'T8', 'T10'}:
            errors.append(
                f'{sh_id}: 已声明共享视觉锚点 shared_element_anchor="{shared_anchor}"，严禁使用整屏覆写转场 {trans_id} 洗屏重画，请改用 T13（共享锚点缩移/viewBox扩景）或 T3（原地形变）'
            )
        if trans_id:
            if prev_trans_id and trans_id == prev_trans_id and trans_id.upper() not in {'OUTRO_CLEAR', 'T13'}:
                warnings.append(f'{sh_id}: 相邻子镜头连续复用相同转场模态 transition_id "{trans_id}"，建议从 T1–T13 独立转场库切换不同物理手法以防审美疲劳')
            prev_trans_id = trans_id

        sig = str(sh.get('layout_signature') or '').strip()
        if not sig:
            (warnings if is_legacy_v1 else errors).append(f'{sh_id}: 缺少 layout_signature（构图签名，用于相邻子镜头防复用）')
        else:
            if prev_sig and sig == prev_sig:
                errors.append(f'{sh_id}: 相邻子镜头连续复用相同 layout_signature "{sig}"')
            prev_sig = sig

        shell_mode = str(sh.get('shell_mode') or '').strip()
        if shell_mode not in VALID_SHELL_MODES:
            (warnings if is_legacy_v1 else errors).append(f'{sh_id}: shell_mode 非法 ({shell_mode!r})，必须为 fullbleed / open_stage / shell')

        actors = sh.get('speaking_actors')
        if not isinstance(actors, list):
            (warnings if is_legacy_v1 else errors).append(f'{sh_id}: speaking_actors 必须为数组（无角色发言时填 []）')
            actors = []
        else:
            for act in actors:
                if HARDCODED_ACTOR_SUFFIX_RE.match(str(act)):
                    errors.append(f'{sh_id}: speaking_actors 含硬编码标杆后缀 ID "{act}"，必须与 lines.json 的 speaker_id 逐字一致')
            if scene_beats and beat_ids:
                expected_actors = sorted({
                    str(scene_beats[str(bid)].get('speaker_id'))
                    for bid in beat_ids
                    if str(bid) in scene_beats and str(scene_beats[str(bid)].get('speaker_id') or 'narrator') != 'narrator'
                })
                missing = [a for a in expected_actors if a not in actors]
                if missing:
                    errors.append(f'{sh_id}: lines.json 存在非旁白发言人 {missing}，未写入 speaking_actors')

        # Media whitelist audit inside shot text
        if approved_media or excluded_media:
            blob = json.dumps(sh, ensure_ascii=False)
            for mid in sorted(set(MEDIA_ID_RE.findall(blob))):
                if mid in excluded_media:
                    errors.append(f'{sh_id}: 引用了排除清单素材 {mid}')
                elif approved_media and mid not in approved_media:
                    errors.append(f'{sh_id}: 引用了不在 Gate 1 白名单内的素材 {mid}')

    if scene_beats:
        uncovered = sorted(set(scene_beats.keys()) - covered_beat_ids)
        if uncovered:
            errors.append(f'场景 {scene_id} 有台词未被任何 shot 覆盖：{uncovered}')

    # Episode-wide shell_mode <= 30% & cross-scene layout repetition check if directory given
    shell_ratio = None
    if all_specs_dir and all_specs_dir.is_dir():
        ep_prefix = scene_id.split('-')[0] if '-' in scene_id else ''
        total_shots = 0
        shell_shots = 0
        sig_to_scenes = {}
        opening_sigs = []
        for p in sorted(all_specs_dir.glob(f'storyboard_spec_{ep_prefix}*.json')):
            try:
                other = json.loads(p.read_text(encoding='utf-8'))
            except Exception:
                continue
            other_sid = str(other.get('scene_id') or p.stem)
            other_shots = other.get('shots') or []
            if other_shots:
                first_sig = str(other_shots[0].get('layout_signature') or '').strip()
                if first_sig:
                    opening_sigs.append((other_sid, first_sig))
            seen_in_scene = set()
            for s in other_shots:
                total_shots += 1
                if str(s.get('shell_mode') or '') == 'shell':
                    shell_shots += 1
                sg = str(s.get('layout_signature') or '').strip()
                if sg and sg not in seen_in_scene:
                    seen_in_scene.add(sg)
                    sig_to_scenes.setdefault(sg, []).append(other_sid)
        if total_shots > 0:
            shell_ratio = round(shell_shots / total_shots, 3)
            if shell_ratio > 0.30:
                errors.append(f'整集 renderSceneShell (shell_mode="shell") 占比 {shell_ratio:.1%} 超过 30% 红线 ({shell_shots}/{total_shots})')
        # Flag cross-scene layout copy-pasting (especially for v3)
        cur_sigs = {str(s.get('layout_signature') or '').strip() for s in shots if str(s.get('layout_signature') or '').strip()}
        for sg in sorted(cur_sigs):
            owners = sig_to_scenes.get(sg) or []
            if len(owners) >= 3:
                (errors if is_v3 else warnings).append(
                    f'跨场版式复读：layout_signature "{sg}" 在整集 {len(owners)} 个场景中重复出现 ({owners})，请为不同案例切换叙事容器'
                )
        for i in range(1, len(opening_sigs)):
            prev_s, prev_sg = opening_sigs[i - 1]
            cur_s, cur_sg = opening_sigs[i]
            if cur_s == scene_id and cur_sg == prev_sg:
                (errors if is_v3 else warnings).append(
                    f'相邻场景开场版式雷同：{prev_s} 与 {cur_s} 均以 "{cur_sg}" 开场，请切换首镜视觉容器'
                )

    return {
        'schema': 'kgxc-storyboard-check/2' if is_v3 else 'kgxc-storyboard-check/1',
        'ok': len(errors) == 0,
        'scene_id': scene_id,
        'medium_mode': mode,
        'shot_count': len(shots),
        'shell_ratio': shell_ratio,
        'error_count': len(errors),
        'warning_count': len(warnings),
        'errors': errors,
        'warnings': warnings,
    }


def main():
    ap = argparse.ArgumentParser(description='Validate Stage 4.1.6 storyboard_spec_<scene_id>.json')
    ap.add_argument('--spec', type=Path, required=True)
    ap.add_argument('--lines', type=Path, default=None)
    ap.add_argument('--state-json', type=Path, default=None)
    ap.add_argument('--all-specs-dir', type=Path, default=None)
    ap.add_argument('--aligned-timeline', type=Path, default=None)
    args = ap.parse_args()
    res = validate_storyboard(args.spec, args.lines, args.state_json, args.all_specs_dir, args.aligned_timeline)
    print(json.dumps(res, ensure_ascii=False, indent=2))
    sys.exit(0 if res['ok'] else 1)


if __name__ == '__main__':
    main()
