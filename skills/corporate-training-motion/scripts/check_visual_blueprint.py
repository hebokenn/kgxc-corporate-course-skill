#!/usr/bin/env python3
"""v9.0.0 Episode Visual Diversity Blueprint validator & Markdown table generator.

Prevents AI minimal-path template recycling before any rendering code is written by checking:
1. Single L1 headline per non-store scene (no stacked double titles).
2. Zero same-screen data duplication between primary visual and secondary/insight zone.
3. Single-use cap (<= 1 per episode) for built-in chart primitives (encouraging custom business visuals).
4. No adjacent non-store scene cloning of identical (layout_skeleton + primary_visual).
5. Capsule/floating-tag restraint (discouraging floating pill walls).
"""
import argparse
import json
import re
from pathlib import Path

BUILTIN_SINGLE_USE_CHARTS = {
    'sculpture_bar', 'vertical_bar', 'horizontal_bars', 'horizontal_spotlight_bars',
    'pictogram_grid', 'journey_funnel', 'kpi_rail', 'pie_chart', 'donut_chart',
}

ALLOWED_TRANSITION_TYPES = {
    'cut', 'none', 'shot_cut',
    'shared_anchor', 'shared_canvas_morph', 'actor_carry',
    'magic_move', 'diagonal_wipe', 'push_slide', 'depth_zoom', 'glass_sweep',
    'slide', 'paper_slide', 'card_flip', 'wipe', 'iris', 'zoom_through',
}
CONTINUOUS_CONTINUITY_MODES = {
    'shared_anchor', 'shared_canvas_morph', 'actor_carry', 'shot_cut', 'magic_move',
}
ALLOWED_CONTINUITY_MODES = CONTINUOUS_CONTINUITY_MODES | {'chapter_break'}
PPT_PAGE_FLIP_TRANSITIONS = {'slide', 'paper_slide', 'card_flip', 'wipe'}
ALLOWED_CAMERA_POLICIES = {'locked', 'shot_cuts'}
HIGH_EMPHASIS_TRANSITIONS = {'paper_slide', 'card_flip', 'wipe', 'iris', 'zoom_through', 'diagonal_wipe', 'depth_zoom', 'glass_sweep'}
ALLOWED_TRANSITION_SFX = {
    'none', 'page_turn', 'paper_slide', 'wind_swoosh', 'studio_forward', 'zen_wake',
}
ALLOWED_CHOREOGRAPHY_MODES = {
    'hero_to_dock', 'center_grow_row', 'full_to_split', 'accordion_stack',
    'radial_cycle', 'timeline_spotlight', 'editorial_strip',
    'bespoke_metaphor', 'custom_choreo',
    'camera_tour', 'actor_staging', 'steady_board',
    'conveyor_gate', 'balance_ledger', 'money_pipe', 'relay_track',
    'stamp_verdict', 'radar_zones', 'store_stage', 'stage_3d',
}
BUILTIN_SINGLE_USE_STAGES = {
    'radial_cycle', 'timeline_spotlight', 'editorial_strip',
    'hero_to_dock', 'center_grow_row',
    'conveyor_gate', 'balance_ledger', 'money_pipe', 'relay_track',
    'stamp_verdict', 'radar_zones', 'stage_3d',
}
LAZY_MOTION_PLAN_RE = re.compile(
    r'(原地淡入|静态展示|套模板|虚线占位|固定网格|待定|TBD|placeholder|缓慢推进|慢推|匀速推进|左右摇晃|左右晃动|镜头漂移|微推|ken\s*burns|开场画满|全屏画满|开场铺满|提前画出|预先铺满|逐步点亮|变亮展示|先灰后亮|像素密度|铺满率|vDim|dim-opacity|四列卡片|三列等宽)',
    re.IGNORECASE,
)

REDUNDANT_ROLE_PATTERNS = re.compile(
    r'(duplicate|repeat_chart|mirror_kpi|same_data|copy_left|重复|复述|镜像指标)',
    re.IGNORECASE,
)

ALLOWED_BUSINESS_ENGLISH = {
    'iphone', 'ipad', 'mac', 'macbook', 'imac', 'apple', 'applecare', 'airpods', 'watch',
    'mycoach', 'nps', 'wow', 'sop', 'kpi', 'vip', 'smb', 'a4', 'kg', 'kgxc', 'qr',
    'app', 'apps', 'ai', 'crm', 'pos', 'sku', 'o2o', 'b2b', 'b2c', 'ios', 'macos', 'ipados',
    'usb', 'usb-c', 'srt', 'mp4', 'pdf', 'ppt', 'pptx', 'docx', 'html', 'wcag', 'tts',
    'ceo', 'hr', 'it', 'ok', 'vs', 'pro', 'max', 'mini', 'plus', 'air', 'ultra', 'studio',
    'icloud', 'facetime', 'imessage', 'airdrop', 'siri', 'id', 'appleid', 'live', 'photo',
    'livephoto', 'qwen', 'qwen3', 'r5', 'r8', 'oled', 'hdmi', 'wifi', 'wi-fi', 'esim',
}

DECORATIVE_ENGLISH_TEMPLATE_WORDS = {
    'step', 'layer', 'pillar', 'drill', 'handout', 'workbook', 'checklist', 'summary',
    'insight', 'insights', 'takeaway', 'takeaways', 'roadmap', 'playbook', 'framework',
    'overview', 'module', 'section', 'chapter', 'agenda', 'cadence', 'fulcrum',
    'roleplay', 'transparency', 'highlight', 'highlights', 'principle', 'principles',
}


def detect_decorative_english(text: str, allow_terms=None) -> list:
    raw = str(text or '').strip()
    if not raw:
        return []
    allowed = set(ALLOWED_BUSINESS_ENGLISH)
    for term in (allow_terms or []):
        k = str(term or '').strip().lower()
        if k:
            allowed.add(k)
    found = []
    for sp in re.findall(r"[A-Z0-9][A-Z0-9+'-]*(?:\s+[A-Z0-9][A-Z0-9+'-]*)+", raw):
        words = [w for w in sp.split() if re.search(r'[A-Z]{2,}', w)]
        non_allowed = [w for w in words if w.lower().rstrip('+') not in allowed]
        if len(non_allowed) >= 2:
            found.append(sp.strip())
    for tok in re.findall(r'\b[A-Z]{4,}\b', raw):
        low = tok.lower()
        if low in DECORATIVE_ENGLISH_TEMPLATE_WORDS and low not in allowed and not any(tok in f for f in found):
            found.append(tok)
    return list(dict.fromkeys(found))


def _norm(val) -> str:
    return str(val or '').strip().lower()


def validate_blueprint(data) -> dict:
    scenes = data.get('scenes') if isinstance(data, dict) else data
    episode = data.get('episode', '') if isinstance(data, dict) else ''
    errors = []
    warnings = []

    if not isinstance(scenes, list) or not scenes:
        return {
            'ok': False,
            'episode': episode,
            'scene_count': 0,
            'errors': ['视觉多样性蓝图缺少有效的 scenes 列表'],
            'warnings': [],
            'pattern_counts': {},
            'custom_visual_count': 0,
        }

    pattern_scenes = {}
    custom_primary_scenes = {}
    stage_scenes = {}
    skeleton_scenes = {}
    non_store_with_skeleton = 0
    consec_skeleton = ''
    consec_skeleton_scenes = []
    consec_choreo = ''
    consec_choreo_scenes = []
    custom_visual_count = 0
    non_store_count = 0
    prev_non_store = None
    prev_transition_type = None
    prev_transition_scene = None
    seen_ids = set()
    allow_en = data.get('allow_english_terms') if isinstance(data, dict) else None
    bp_version = str(data.get('version') or '').strip() if isinstance(data, dict) else ''
    is_v23 = bp_version.startswith(('2.3', '3.'))
    is_v22 = bp_version.startswith(('2.2', '2.3', '3.'))
    is_v21 = bp_version.startswith(('2.1', '2.2', '2.3', '3.'))
    is_v10 = bp_version.startswith('10.') or (is_v21 and not is_v22)
    strict_v91 = (
        bp_version.startswith(('9.1', '9.2', '9.3', '9.4', '9.5'))
        or is_v21
        or (isinstance(data, dict) and data.get('require_motion_plan') is True)
    )
    strict_v93 = (
        bp_version.startswith(('9.3', '9.4', '9.5'))
        or is_v21
        or (isinstance(data, dict) and data.get('require_transitions') is True)
    )
    strict_v94 = (
        bp_version.startswith(('9.4', '9.5'))
        or is_v21
        or (isinstance(data, dict) and data.get('require_continuity') is True)
    )
    media_asset_scenes = {}
    prev_media_assets = set()
    prev_media_scene = None
    non_cut_transition_count = 0
    transition_eligible_count = 0
    continuous_link_count = 0
    non_chapter_link_count = 0
    ppt_flip_count = 0
    consec_ppt_flips = []

    for idx, sc in enumerate(scenes):
        if not isinstance(sc, dict):
            errors.append(f'第 {idx + 1} 项场景格式无效（必须为对象）')
            continue
        sid = str(sc.get('scene_id') or '').strip()
        if not sid:
            errors.append(f'第 {idx + 1} 项缺少 scene_id')
            continue
        if sid in seen_ids:
            errors.append(f'场景 ID 重复: {sid}')
        seen_ids.add(sid)

        lk = _norm(sc.get('layout_kind') or 'kinetic_metaphor')
        skeleton = _norm(sc.get('layout_skeleton'))
        primary = _norm(sc.get('primary_visual'))
        secondary = str(sc.get('secondary_role') or '').strip()
        l1 = str(sc.get('l1_headline') or '').strip()
        callout = _norm(sc.get('callout_style'))

        if not skeleton:
            errors.append(f'{sid}: 缺少 12 栏版式骨架 layout_skeleton（如 center_focus / full_journey / top_hero_bottom_takeaway / grid_7_5 / grid_5_7 / split_compare / store_wide）')
        if not primary:
            errors.append(f'{sid}: 缺少唯一主视觉形态 primary_visual')

        if lk != 'cinematic_store':
            non_store_count += 1
            if not l1:
                errors.append(f'{sid}: 非实景场景必须声明唯一 L1 观点标题 l1_headline')
            if isinstance(sc.get('headline_count'), int) and sc['headline_count'] > 1:
                errors.append(f'{sid}: 声明了 {sc["headline_count"]} 套主标题（上限 1 套），禁止双标题叠罗汉')

        for copy_field in ('l1_headline', 'eyebrow', 'kicker', 'secondary_label'):
            copy_val = str(sc.get(copy_field) or '').strip()
            if copy_val:
                bad_en = detect_decorative_english(copy_val, allow_en)
                if bad_en:
                    errors.append(
                        f'{sid}: {copy_field} 含有无业务意义的英文装饰词（{" / ".join(bad_en)}），请改为清晰中文'
                    )

        if sc.get('duplicates_primary_data') is True or (secondary and REDUNDANT_ROLE_PATTERNS.search(secondary)):
            errors.append(
                f'{sid}: 辅助区 secondary_role ("{secondary}") 与主视觉重复展示同一组数据，请改为留白或更高一维的洞察/归因'
            )

        if callout == 'floating_pill_wall' or (isinstance(sc.get('capsule_count'), int) and sc['capsule_count'] > 2):
            errors.append(
                f'{sid}: 漂浮圆角胶囊过多（callout_style={callout or "default"}, capsule_count={sc.get("capsule_count")}），请改用无框排版 + 细引导线 Callout'
            )

        if sc.get('use_skeleton_placeholders') is True and sc.get('allow_placeholder_form') is not True:
            errors.append(
                f'{sid}: 禁止默认使用虚线灰条骨架占位槽（易显 PPT 填空感），请改用 hero_to_dock / center_grow_row / accordion_stack 动态重排'
            )

        choreo = _norm(sc.get('motion_choreography'))
        if choreo:
            if choreo not in ALLOWED_CHOREOGRAPHY_MODES:
                errors.append(
                    f'{sid}: motion_choreography "{choreo}" 无效（允许：{", ".join(sorted(ALLOWED_CHOREOGRAPHY_MODES))}）'
                )
            elif lk != 'cinematic_store':
                if choreo in BUILTIN_SINGLE_USE_STAGES:
                    stage_scenes.setdefault(choreo, []).append(sid)
                if choreo in ('bespoke_metaphor', 'custom_choreo'):
                    consec_choreo = ''
                    consec_choreo_scenes = []
                elif choreo == consec_choreo:
                    consec_choreo_scenes.append(sid)
                    if len(consec_choreo_scenes) == 3:
                        errors.append(
                            f'非实景场景连续 3 场复用同一种空间编舞 "{choreo}"（{", ".join(consec_choreo_scenes)}），请按本场内容语义切换专属动态编舞'
                        )
                else:
                    consec_choreo = choreo
                    consec_choreo_scenes = [sid]
        elif lk != 'cinematic_store':
            consec_choreo = ''
            consec_choreo_scenes = []

        raw_plan = sc.get('motion_beat_plan')
        if raw_plan is not None:
            if isinstance(raw_plan, list):
                plan_steps = [str(x or '').strip() for x in raw_plan if str(x or '').strip()]
                plan_text = ' → '.join(plan_steps)
                if len(plan_steps) < 2 or len(plan_text) < 16:
                    errors.append(f'{sid}: motion_beat_plan 至少写清 2 个随口播推进的真实物理演变阶段（开始怎么呈现 → 讲到哪句怎么缩放/移动/变形）')
            else:
                plan_text = str(raw_plan).strip()
                if len(plan_text) < 16:
                    errors.append(f'{sid}: motion_beat_plan 过于简略（< 16 字），请具体写出元素如何随口播缩放、移动或变形')
            if LAZY_MOTION_PLAN_RE.search(plan_text):
                errors.append(f'{sid}: motion_beat_plan 包含惰性静态/套模板描述（"{plan_text[:48]}"），请改写为基于内容的真实动态编排')
        elif strict_v91 and lk not in ('cinematic_store', 'summary_board'):
            errors.append(f'{sid}: v9.1 蓝图要求非实景动态场景必填 motion_beat_plan，写明本场专属意象如何随口播缩放、移动或变形')

        tr_raw = sc.get('transition_in')
        tr_type = None
        if tr_raw is not None:
            if isinstance(tr_raw, str):
                tr_type = _norm(tr_raw)
                tr_sfx = None
            elif isinstance(tr_raw, dict):
                tr_type = _norm(tr_raw.get('type'))
                tr_sfx = _norm(tr_raw.get('sfx')) if tr_raw.get('sfx') is not None else None
            else:
                errors.append(f'{sid}: transition_in 格式无效（需为字符串或对象）')
                tr_sfx = None
            if tr_type and tr_type not in ALLOWED_TRANSITION_TYPES:
                errors.append(
                    f'{sid}: transition_in 类型 "{tr_type}" 不在低认知负荷白名单内（允许：{", ".join(sorted(ALLOWED_TRANSITION_TYPES))}）'
                )
            if tr_sfx and tr_sfx not in ALLOWED_TRANSITION_SFX:
                errors.append(
                    f'{sid}: transition_in 音效 "{tr_sfx}" 无效（允许：{", ".join(sorted(ALLOWED_TRANSITION_SFX))}）'
                )
            if (
                tr_type in HIGH_EMPHASIS_TRANSITIONS
                and prev_transition_type == tr_type
                and prev_transition_scene
            ):
                errors.append(
                    f'{sid}: 与前一场景 {prev_transition_scene} 连续使用同一种高强调转场 "{tr_type}"，易产生视觉疲劳；日常推进请改用 slide 或错开转场语义'
                )
        prev_transition_type = tr_type
        prev_transition_scene = sid
        if idx > 0:
            transition_eligible_count += 1
            if tr_type and tr_type not in ('cut', 'none'):
                non_cut_transition_count += 1
            if tr_type in PPT_PAGE_FLIP_TRANSITIONS:
                ppt_flip_count += 1
                consec_ppt_flips.append(sid)
                if strict_v94 and len(consec_ppt_flips) == 3:
                    errors.append(
                        f'连续 3 场使用整页翻页式转场（{", ".join(consec_ppt_flips)}），易产生 PPT 割裂感，请改用 shared_anchor / shared_canvas_morph / actor_carry 连续衔接'
                    )
            else:
                consec_ppt_flips = []

        # v9.4.0: Locked camera / discrete shot-cuts policy + cross-scene continuity link
        cam_policy = _norm(sc.get('camera_policy'))
        if strict_v94:
            if cam_policy and cam_policy not in ALLOWED_CAMERA_POLICIES:
                errors.append(
                    f'{sid}: camera_policy "{cam_policy}" 不合法（v9.4.0 仅允许 locked 定机位 或 shot_cuts 分镜切换，禁止慢推/摇晃运镜）'
                )
            if choreo == 'camera_tour':
                errors.append(
                    f'{sid}: v9.4.0 禁用靠运镜游走的 motion_choreography "camera_tour"，请改用元素位移/形变/重排或分镜切景'
                )
            if idx > 0:
                cl = sc.get('continuity_link')
                if not isinstance(cl, dict):
                    errors.append(
                        f'{sid}: v9.4.0 要求除首场外必填 continuity_link（写明 mode: shared_anchor/shared_canvas_morph/actor_carry/shot_cut/chapter_break 与 carry_element）'
                    )
                else:
                    cl_mode = _norm(cl.get('mode'))
                    carry = str(cl.get('carry_element') or '').strip()
                    if cl_mode not in ALLOWED_CONTINUITY_MODES:
                        errors.append(
                            f'{sid}: continuity_link.mode "{cl_mode}" 无效（允许：{", ".join(sorted(ALLOWED_CONTINUITY_MODES))}）'
                        )
                    else:
                        if cl_mode == 'shared_anchor' and len(carry) < 4:
                            errors.append(
                                f'{sid}: continuity_link.mode=shared_anchor 必须写清具体承接元素 carry_element（≥ 4 字）'
                            )
                        if is_v23 and (cl_mode == 'magic_move' or tr_type == 'magic_move'):
                            if re.search(r'(→|->|_badge\b|_tag\b|_chip\b|小胶囊|小标签|角落角标|过渡徽章)', carry, re.IGNORECASE):
                                errors.append(
                                    f'{sid}: magic_move 承接元素 carry_element ("{carry}") 不能是带箭头的过渡小胶囊/角标，请共享真实主体图形或改用其他转场'
                                )
                        if cl_mode != 'chapter_break':
                            non_chapter_link_count += 1
                            if cl_mode in CONTINUOUS_CONTINUITY_MODES:
                                continuous_link_count += 1

        # v9.3.1: Real photo / screenshot asset anti-recycling & readability check
        raw_assets = sc.get('media_assets')
        cur_assets = set()
        if isinstance(raw_assets, list):
            for a in raw_assets:
                aid = _norm(a)
                if not aid:
                    continue
                cur_assets.add(aid)
                media_asset_scenes.setdefault(aid, []).append(sid)
            if cur_assets and prev_media_assets:
                shared = sorted(cur_assets & prev_media_assets)
                if shared and prev_media_scene:
                    errors.append(
                        f'{sid}: 与前一场景 {prev_media_scene} 连续复用同一实拍/截图素材（{", ".join(shared)}），请切换画面素材或改用原创信息图/情境演绎'
                    )
        prev_media_assets = cur_assets
        prev_media_scene = sid if cur_assets else None

        if strict_v93 and ('screenshot' in primary or 'capture' in primary):
            plan_str = ' '.join(str(x) for x in raw_plan) if isinstance(raw_plan, list) else str(raw_plan or '')
            if not re.search(r'(放大|特写|高亮|聚焦|重绘|标注|聚光|拆解|zoom|callout|highlight|redraw)', plan_str, re.IGNORECASE):
                errors.append(
                    f'{sid}: 截图类主视觉 ({primary}) 的 motion_beat_plan 须写明局部放大特写、高亮标注或高清重绘交互，禁止整张原图静态缩贴'
                )

        is_custom = primary.startswith('custom:') or primary.startswith('custom_') or _norm(secondary).startswith('custom:')
        if is_custom:
            custom_visual_count += 1
            if is_v23 and lk != 'cinematic_store' and (primary.startswith('custom:') or primary.startswith('custom_')):
                custom_primary_scenes.setdefault(primary, []).append(sid)

        # v2.3.1: Optional per-beat visual design map check (enforces beat-1 immediate visual & no multi-beat laziness)
        beat_map = sc.get('beat_visual_map')
        if beat_map is not None:
            if not isinstance(beat_map, list) or len(beat_map) < 1:
                errors.append(f'{sid}: beat_visual_map 必须为非空数组（逐句对应画面变化）')
            else:
                first_desc = str(beat_map[0] or '').strip()
                if not first_desc or re.search(r'(留空|空屏|空白|仅标题|等第\s*2\s*句|暂无画面)', first_desc):
                    errors.append(f'{sid}: beat_visual_map[0] 第 1 句不能留空屏或仅显示标题，请安排首帧即时视觉主体')
                for bi, bdesc in enumerate(beat_map):
                    bs = str(bdesc or '').strip()
                    if len(bs) < 4:
                        errors.append(f'{sid}: beat_visual_map[{bi}] 描述过短，请写清该句口播对应的画面变化')
                    elif LAZY_MOTION_PLAN_RE.search(bs):
                        errors.append(f'{sid}: beat_visual_map[{bi}] 包含偷懒静态写法（"{bs[:36]}"）')

        if is_v21 and isinstance(sc.get('estimated_sec'), (int, float)) and float(sc['estimated_sec']) > 36.0:
            errors.append(
                f'{sid}: v2.1 禁止超长静态大场景（estimated_sec={sc["estimated_sec"]}s > 36s），请按动作单元拆分为 10–20s 连续小场景并配 magic_move / push_slide 衔接'
            )

        if not (primary.startswith('custom:') or primary.startswith('custom_')) and primary in BUILTIN_SINGLE_USE_CHARTS:
            pattern_scenes.setdefault(primary, []).append(sid)

        if lk != 'cinematic_store':
            if (
                prev_non_store is not None
                and skeleton
                and primary
                and prev_non_store['skeleton'] == skeleton
                and prev_non_store['primary'] == primary
            ):
                errors.append(
                    f'{sid}: 与前一非实景场景 {prev_non_store["scene_id"]} 复用了相同的版式骨架 ({skeleton}) 与主视觉形态 ({primary})，请切换构图或图形语言'
                )
            if skeleton:
                non_store_with_skeleton += 1
                skeleton_scenes.setdefault(skeleton, []).append(sid)
                if skeleton == consec_skeleton:
                    consec_skeleton_scenes.append(sid)
                    if len(consec_skeleton_scenes) == 3:
                        errors.append(
                            f'非实景场景连续 3 场复用同一版式骨架 "{skeleton}"（{", ".join(consec_skeleton_scenes)}），请切换居中留白/全宽流程/上下分层/镜像分工等构图避免画面死板'
                        )
                else:
                    consec_skeleton = skeleton
                    consec_skeleton_scenes = [sid]
            else:
                consec_skeleton = ''
                consec_skeleton_scenes = []
            prev_non_store = {'scene_id': sid, 'skeleton': skeleton, 'primary': primary}

    max_builtin_repeat = 1 if is_v22 else (3 if is_v10 else 1)
    for pat, sids in sorted(pattern_scenes.items()):
        if len(sids) > max_builtin_repeat:
            errors.append(
                f'同一集内内置图表原语 "{pat}" 重复出现 {len(sids)} 次（上限 {max_builtin_repeat} 次）：{", ".join(sids)}；请穿插其他信息图或定制 SVG 视觉'
            )

    if is_v23:
        for cpat, sids in sorted(custom_primary_scenes.items()):
            if len(sids) > 1:
                errors.append(
                    f'v2.3+ 禁止多个非实景场景复用同一泛化定制形态 "{cpat}"（出现 {len(sids)} 次：{", ".join(sids)}），请为每个场景独立命名并设计专属视觉意象'
                )

    for stg, sids in sorted(stage_scenes.items()):
        if len(sids) > max_builtin_repeat and (strict_v91 or is_v10 or is_v22):
            errors.append(
                f'同一集内预置动效原语 "{stg}" 重复出现 {len(sids)} 次（上限 {max_builtin_repeat} 次）：{", ".join(sids)}；请按本场业务内容新画专属定制 SVG/HTML 图形转化组件'
            )

    if non_store_with_skeleton >= 4:
        for sk, sids in sorted(skeleton_scenes.items()):
            if len(sids) / non_store_with_skeleton > 0.5:
                errors.append(
                    f'版式骨架 "{sk}" 在非实景场景中占比过高（{len(sids)}/{non_store_with_skeleton} > 50%：{", ".join(sids)}），请在居中留白、全宽流程、上下分层与左右交替间切换构图'
                )

    if is_v22:
        if non_store_count >= 4 and custom_visual_count * 10 < non_store_count * 6:
            errors.append(
                f'v2.2 反模板复用硬门禁要求单集业务定制图形 (custom:*) 占比 ≥ 60%（当前 {custom_visual_count}/{non_store_count}），请为每场内容量身新画图形转化组件，勿反复套天平/管道/雷达'
            )
    elif not is_v10:
        if non_store_count >= 4 and custom_visual_count == 0:
            errors.append(
                f'本集有 {non_store_count} 个非实景信息场景，但未规划任何业务现场定制图形 (custom:*)；严禁整集纯套内置组件排列组合'
            )
        elif strict_v91 and non_store_count >= 4 and custom_visual_count * 2 < non_store_count:
            errors.append(
                f'v9.1 反套模板要求单集业务定制图形 (custom:*) 占比 ≥ 50%（当前 {custom_visual_count}/{non_store_count}），请按每场内容语义原创视觉意象'
            )
    elif non_store_count >= 6 and custom_visual_count == 0:
        warnings.append('建议在本集至少规划 1–2 个贴合本课业务的定制 SVG 图形 (custom:*)，增强课程记忆点')

    for aid, sids in sorted(media_asset_scenes.items()):
        if len(sids) > 3:
            errors.append(
                f'同一实拍/截图素材 "{aid}" 在本集重复出现 {len(sids)} 次（上限 3 次）：{", ".join(sids)}；禁止拿少量门店照/截图循环当墙纸'
            )

    if strict_v93 and transition_eligible_count >= 2:
        tr_ratio = non_cut_transition_count / transition_eligible_count
        if tr_ratio < 0.6:
            errors.append(
                f'v9.3+ 跨场景连续衔接/转场覆盖率过低（{non_cut_transition_count}/{transition_eligible_count} = {tr_ratio:.0%} < 60%），请为场景切换配置 shared_anchor/shared_canvas_morph/actor_carry/shot_cut 等连续过渡'
            )

    if strict_v94 and transition_eligible_count >= 4:
        ppt_ratio = ppt_flip_count / transition_eligible_count
        if ppt_ratio > 0.25:
            errors.append(
                f'v9.4.0 整页翻页式转场（slide/paper_slide/card_flip/wipe）占比过高（{ppt_flip_count}/{transition_eligible_count} = {ppt_ratio:.0%} > 25%），仅大章节切换使用，日常推进请改用 shared_anchor / shared_canvas_morph / actor_carry / shot_cut'
            )
    if strict_v94 and non_chapter_link_count >= 2:
        cont_ratio = continuous_link_count / non_chapter_link_count
        if cont_ratio < 0.75:
            errors.append(
                f'v9.4.0 非大章节切换的连续承接占比过低（{continuous_link_count}/{non_chapter_link_count} = {cont_ratio:.0%} < 75%）'
            )

    return {
        'ok': not errors,
        'episode': episode,
        'scene_count': len(scenes),
        'non_store_scene_count': non_store_count,
        'custom_visual_count': custom_visual_count,
        'pattern_counts': {k: len(v) for k, v in pattern_scenes.items()},
        'media_asset_counts': {k: len(v) for k, v in media_asset_scenes.items()},
        'transition_coverage': round(non_cut_transition_count / transition_eligible_count, 3) if transition_eligible_count else 1.0,
        'continuity_coverage': round(continuous_link_count / non_chapter_link_count, 3) if non_chapter_link_count else 1.0,
        'ppt_flip_ratio': round(ppt_flip_count / transition_eligible_count, 3) if transition_eligible_count else 0.0,
        'errors': errors,
        'warnings': warnings,
    }


def render_markdown_table(data) -> str:
    scenes = data.get('scenes') if isinstance(data, dict) else data
    episode = data.get('episode', '未命名剧集') if isinstance(data, dict) else '未命名剧集'
    lines = [
        f'# 全集视觉多样性蓝图 · {episode}',
        '',
        '| 场景 | 类型 | 12 栏骨架 | L1 唯一标题 | 主视觉形态 | 辅助/洞察区（零数据复述） | 标注方式 |',
        '| --- | --- | --- | --- | --- | --- | --- |',
    ]
    for sc in scenes or []:
        if not isinstance(sc, dict):
            continue
        lines.append(
            f'| {sc.get("scene_id", "")} | {sc.get("layout_kind", "")} | {sc.get("layout_skeleton", "")} '
            f'| {sc.get("l1_headline", "—")} | {sc.get("primary_visual", "")} '
            f'| {sc.get("secondary_role", "none")} | {sc.get("callout_style", "leader_line")} |'
        )
    lines.append('')
    return '\n'.join(lines)


def check_blueprint_file(path: Path) -> dict:
    data = json.loads(path.read_text(encoding='utf-8'))
    return validate_blueprint(data)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('blueprint', type=Path, help='Path to visual-blueprint.json')
    p.add_argument('--markdown-out', type=Path, help='Optional path to write human-readable Markdown schedule')
    args = p.parse_args()
    data = json.loads(args.blueprint.read_text(encoding='utf-8'))
    res = validate_blueprint(data)
    if args.markdown_out:
        args.markdown_out.parent.mkdir(parents=True, exist_ok=True)
        args.markdown_out.write_text(render_markdown_table(data), encoding='utf-8')
    print(json.dumps(res, ensure_ascii=False, indent=2))
    raise SystemExit(0 if res['ok'] else 1)


if __name__ == '__main__':
    main()
