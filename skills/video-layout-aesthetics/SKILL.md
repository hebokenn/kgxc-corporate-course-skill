---
name: video-layout-aesthetics
description: 【导演子模块 · Step 4.2 视觉构图与高级美术秩序 v6.0】在 Step 4.1.6 分镜过检后、编写动效前调用。唯一裁决 16 大真原片情绪流派（S01–S16）与“1主基调+2-3情绪变体”防拼接怪配对律、真实门店照 AR 叠加（S15/S04）、官方 CourseActorsCute 人物硬规、底部字幕安全区 y<=890、非僵化 ArtKit 数学防错与去塑料感高级美术工艺。
---

# 视觉构图与高级美术秩序 Skill（`video-layout-aesthetics` v6.0）

> **顺序**：Step 4.2（`validate_storyboard.py` 通过后调用）。所有视觉与素材路径先查 `.agents/skills/_shared/ASSET_REGISTRY.json`。
> **16 套真原片视觉基准（唯一美学锚点）**：
> - **4×4 总览墙**：`.agents/skills/_shared/media/style_benchmarks/styleframes/ref_styles_S01_S16_4x4.png`
> - **可交互原片对照标本页**：`.agents/skills/_shared/runtime/styles/art_presets_gallery.html`
> - **可选非僵化数学防错底座**：`.agents/skills/_shared/runtime/styles/artkit.js`（`window.ArtKit`）
> - **高级工艺细则**：[高美感视觉美术与 SVG 工艺实战手册](references/art_direction_craft_guide.md)

## 0. 五条新增硬铁律（v6.0 最高优先级）

1. **「防拼接怪」单课风格配对律（严禁乱切 16 套大杂烩）**：
   - 16 套流派（`S01–S16`）是整套课程体系的视觉弹药库，**单节课程严禁大杂烩乱切**！
   - 每节课在 Step 4.1.3 必须锁死：**1 套耐看型主基调（占全片 60%–70%，如 `S04 / S05 / S06 / S07 / S10 / S13`）+ 最多 2–3 套情绪功能变体**（如 `S01` 开篇震场 / `S02` 痛点警示 / `S03` 金句转场 / `S14` 纯白骤停 / `S15` 实景 AR / `S09` 收尾留白），并通过 `ArtKit.validateStylePairing(primary, variants)` 校验。
2. **底部手机端字幕安全区硬红线（`y <= 890`）**：
   - 所有场景核心文字、数据注脚、卡片与交互控件底部边界必须严格控制在 **`y <= 890`**（调用 `ArtKit.clampSafeY(y, height)` 兜底），彻底避开 `y > 912` 手机端字幕安全带。
3. **真实门店照片硬规（防“两张皮”铁律 · 严禁当抽象图壁纸）**：
   - 清晰真实门店照（`.agents/skills/_shared/media/store_photos/`）**只允许用于两种场景**：① 纯电影氛围开篇/收尾（无框大字）；② **真的在指认门店物理空间位置**的极简 AR（参考 `compare_S15.png`，每标仅 2–4 字且直指实物）。
   - **严禁把清晰、杂乱的门店货架照片垫在抽象分组/话术对比/流程复盘后面当壁纸**，更严禁在照片上硬贴暗灰半透明后台大屏框（`rgba(...)` HUD 框）！抽象逻辑、对比、数据与复盘一律使用本课主基调干净画布（如 `S06` 暖纸、`S13` 暖陶粉、`S14` 纯白、`A1/A6/A8`）。
   - **编码前真原片一对一读图读码**：禁止只扫 4×4 缩略图或只写代号；写每场前必须 `read_file` 对应高清 `compare_SXX.png`（或 `ref_A*_replica_2x2.png`）+ `art_presets_gallery.html` / `exemplars/A*.js` 对应源码，直接继承原片的底色、留白、0px 扁平色块与手绘笔触。
4. **现成官方人物资产硬规（严禁 SVG 手拼火柴人）**：
   - 凡需要人物出镜的场景（含 `S10` 温暖纸艺、M2 门店情景演绎等），**一律调用现成官方多部件可动人物引擎 `.agents/skills/_shared/runtime/actors/actors_v3_cute.js`（`window.CourseActorsCute`）**，严禁 AI 再用 SVG 圆形/梯形硬拼火柴人！
   - 若某页不需要人物，就做纯粹的物象/排版/数据隐喻；一旦出人物，员工必须佩戴原版 `kg-original.png`，顾客穿便装禁员工制服与 KG 标，且双脚落地带接触阴影。
5. **`ArtKit` 防套壳僵化声明（自由创作优先）**：
   - `.agents/skills/_shared/runtime/styles/artkit.js` **只负责兜底高频几何与数学防错**（`pathLength="1000"`、16 套色板 Token、`y <= 890` 限位、防穿字避让 `avoidTextCollision`、标准 AR 叠加片段），**严禁把所有业务画面锁死在少数固定组件里**。
   - **唯一创作原则**：有合适防错工具就调用，没有就对照 16 套 YouTube 真原片样帧（`art_presets_gallery.html`）自由原创构图，**严禁退化成“顶居中 48px 标题 + 下方三张等大白圆角卡片”的 PPT 套壳**！每帧必须有唯一、一眼锁定的视觉焦点（Focal Point）。

## 1. 八条基础美术与构图秩序（首尾锁定）

1. **视觉圣经与 S01–S16 流派唯一基准**：全程服从 `04_director/visual_bible.json` 锁定的主基调与 2–3 套情绪变体（彻底告别千篇一律的米白 PPT，善用暗场电光/砖红警示/纯白骤停/深炭数据/实景 AR 制造情绪起伏）；严禁单场超出本课锁定的流派预算。
2. **去塑料感三大硬规（80/15/5 控色 + 两极描边 + 浅底零脏发光）**：
   - **色彩克制 80/15/5**：80% 中性纸白/灰阶 + 15% 低饱和承托面 + **≤10–15% 焦点强调色**；严禁高饱和纯红/纯绿/纯蓝大面积同屏硬撞；双边对比优先用低刺眼稳重色阶（如砖红 `#C23B3B` vs 松石青 `#1D7A6E`）；
   - **两极描边克制（0px 无描边 vs 1–1.5px 发丝线）**：主体图形、柱体、台阶、图标一律 **0px 无描边**（靠明度阶梯、三层内叠着色、极轻柔影或硬偏移影塑形）；仅在坐标轴、工程网格、卡片外框与引导引线使用 **`1px–1.5px` 发丝线**，彻底禁用 `3.5px–6px` 饱和彩边大白胶囊与粗描边梯形；
   - **浅色底严禁脏霓虹发光**：浅色画布上严禁给 SVG 折线/曲线套用 `drop-shadow(0 0 8px+ ...)` 模糊外晕（会把干净矢量糊成脏灯管）；表达走势改用**干净锐利实线（`3.5–5px`）+ 极浅面积渐变（`opacity: 0.14 → 0`）**。
3. **编辑部字阶反差（3:1）与 ≥45% 呼吸留白**：
   - 严禁全屏文字清一色 `font-weight="900"` 粗黑体互相打架；强制拉开四档字阶：L0 巨字钩子（`120–176px`, `800–900`） / L1 主标题（`46–54px`, `800`, `line-height >= 1.38`） / L2 要点标题（`26–30px`, `700`） / L3 辅助标注与眉标（`18–22px`, `400–500` 中灰 `#64748B`，数字开 `tabular-nums`）；
   - 单帧净留白保持 **`>= 45%`**（蓝图/金句帧 `60%+`）；优先使用无框分组、`1px` 细分隔线、荧光记号笔半透明底衬（`.vla-highlighter`）和图表末端直标，取代满屏套框胶囊；
   - **严禁小字英文装饰眉标**（`DECORATIVE_ENGLISH_EYEBROW`），仅保留 `iPhone`/`AppleCare+`/`Live Photo`/`SOP` 等真实业务专词。
4. **SVG 几何精准与端点强绑定（彻底消灭歪线、截断、脱节、穿字）**：
   - **强制 `pathLength="1000"` 归一化画线**：所有做生长动画的 `<path>` / `<line>` / `<polyline>` 必须显式写 `pathLength="1000"` 并调用 `MC.svgPathDrawStyle(p)`，**严禁手猜弧长**（QA 脚本已用 Chrome 原生 `getTotalLength()` 硬拦截 `SVG_PATH_LENGTH_TRUNCATION`）；
   - **终点圆点滞后强绑定**：终点锚点圆（精致白芯彩边环）必须使用 `MC.endpointDotOpacity(p, 0.90)`，仅在路径画抵终点后点亮，严禁线条在半路、远处悬空浮着一个孤点；
   - **轴对称公式与零穿字避让**：折线转折/凹槽坐标必须用数学公式保证左右严格轴对称（`leftDx === rightDx`）并精准对齐上方标签中心 `cx`；文字标注与曲线主体保持 `>= 24px` 净距（置于末端右侧或波峰/波谷外侧），严禁曲线斜切穿过文字胶囊；
   - **构图重心稳立原则**：当一幕引入单阶段元素（如“第一阶安心石”）且下一幕将扩展为多阶段时，本幕必须让它**居中稳稳落位**（严禁偏左 `x=640` 再拖半屏空虚线），并在切入下一幕时交由 `T13` 共享锚点缩移扩景。
5. **安全区、去壳化与反同质化构图母式**：
   - 右上角 `x > 1672, y < 86` 为品牌 Logo 独占区；左对齐顶栏必设 `max-width: calc(100% - 260px)`，居中顶栏严禁 `left:0; right:0`，必须限宽 `left:280px; width:1360px` 或用 SVG `<text x="960" text-anchor="middle">`；底部 `y > 912` 为手机端字幕安全带，章节条每段 `≤ 5 汉字`；
   - 默认开放画布（`open_stage`）或全出血（`fullbleed`），`renderSceneShell` 整集 ≤ 30%；严禁 M1 实景叠浮卡（`FLOATING_CARD_ON_HERO`）和静态无焦点卡片墙（`EXCESSIVE_CARD_WALL`）；
   - 从 `motion_craft_playbook.md` 的 6 大构图母式（`C1–C6`）轮换，同集多场 M2 必须轮换舞台景别与顶部结构。
6. **M1–M4 媒介严格隔离（禁止图不对题）**：
   - **M1 纯实景（`.vla-hero-bleed`）**：全出血铺满 + 方向性暗角 + 无框大字；严禁拿空店照硬充具体服务动作配图；
   - **M2 门店角色舞台**：`WM.storeStage`（`'门前'/'前场'/'展桌前'/'收银台前'/'后场'`）推荐 `height: 760–820` + `cameraZoom: 1.32–1.48`，顶部用紧凑半透明悬浮胶囊取代 160px 大白条；严禁把卡通人贴在实景照片上；
   - **M3 硬分屏真机聚光灯**：`.vla-split-m3` + `.vla-phone-spotlight` + 底层轻虚化或局部聚光，禁止在界面上画粗暴红框；
   - **M4 逻辑机制舞台（`.vla-mechanism-stage`）**：按 `P1–P6` 预设绘制精密几何/物理图形（曲线面积图、1px 坐标、无描边分层阶梯、雷达、地铁正交连线），单节点标签 `≤ 6 字`，严禁用圆角 `<rect>` 文字盒墙冒充。
7. **零售行业世界观与原版品牌资产**：禁用工厂拉闸、挂锁、压力表等工业机械隐喻；人物双脚接地带接触阴影且 1:1 等比；背景酷果 Logo 仅复用 `window.__BRAND_LOGO_URI__`。
8. **`WM.storeStage` 五条绑定锁**：`actor.id` 逐字对齐 `lines.json` 的 `speaker_id`；**严禁对 `steps` 使用 `Array.isArray(steps)` 切片**（直接传 `steps` + `stepRange: [startStep, endStep]`）；显式传数字像素 `height` 及 `cameraZoom`；多段走位统一用 `waypoints`。

## 2. 美术正反例对照（❌ 塑料感硬伤 vs ✅ 顶级高级感）

- **情绪/数据曲线图（彻底告别图 2 式歪线脱节脏发光）**
  - ❌ 错：`<path d="M 180 540 ... 840 775" stroke="#DC2626" stroke-width="10" style="${MC.pathFlowStyle(p, 540, '#DC2626')}" />` + 提前悬空的 `<circle cx="840" cy="775" opacity="${p}" />` + 穿过曲线的 `stroke-width="3.5"` 粗边胶囊
  - ✅ 对：`<path d="..." pathLength="1000" stroke="#C23B3B" stroke-width="4.5" style="${MC.svgPathDrawStyle(p)}" />` + 极浅线性面积渐变（`0.14 → 0`）+ 抵达终点才亮的白芯双环锚点 `MC.endpointDotOpacity(p, 0.90)` + 置于曲线净空处（净距 `≥ 28px`）的 `1px` 细边无粗框标注
- **风险底线 / 阶梯图形（彻底告别图 1/3 式歪坑截断与粗描边塑料梯形）**
  - ❌ 错：手写不对称 V 坑 `420 → 460 → 540` 且 `pathLength` 写短截断第 3 项；用 `stroke="#10B981" stroke-width="5"` 粗绿描边画 4 点梯形并偏左丢在 `x=640`
  - ✅ 对：公式生成 `cx ± halfW` 轴对称断点 + `pathLength="1000"` 全长贯通；用 `P5` 无描边三层立体块（柔影 + 深阶侧厚面 + 浅净顶面 + 清晰编号圆标）居中稳立，下一镜通过 `T13` 缩移成 01 阶
- **M1 / M2 排版与角色绑定**
  - ❌ 错：实景叠 5 块 `rgba(255,255,255,0.92)` 卡片墙；或 `WM.storeStage({ actors: [{ id: 'mgr_01' }], style: 'height:100%' })`
  - ✅ 对：实景 `MC.heroRackFocus` 拉焦 + 暖纸浅色无框大字排版；`WM.storeStage({ actors: [{ id: 'manager' }], height: 760, cameraZoom: 1.32 })`

## Final Checklist（美术构图编码完必核）
- [ ] 已严守本课 `visual_bible.json` 的 **「1 主基调 + ≤3 情绪变体」防拼接怪配对律**，未乱切流派也未退回三张白卡片 PPT
- [ ] **底部字幕安全区硬检**：所有核心文字、注脚与控件底部严格 `y <= 890`（绝不侵入 `y > 912`）
- [ ] S15/S04 已使用 `.agents/skills/_shared/media/store_photos/` 真实门店照片；凡出人物已调用官方 `CourseActorsCute`（零手拼火柴人）
- [ ] 主体图形零粗彩描边（0px 或 1–1.5px 发丝线），浅色底无模糊霓虹发光，有效留白 `>= 45%`，单帧有唯一视觉主次焦点
- [ ] 所有动画 `<path>`/`<line>` 均写 `pathLength="1000"`，终点圆点与路径抵达同步，折线轴对称且曲线与文字零穿插
- [ ] 右上角 `x > 1672, y < 86` 零侵入、大字 `line-height >= 1.38`、`WM.storeStage` 参数无误
