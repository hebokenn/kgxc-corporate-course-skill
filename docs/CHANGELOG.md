# 版本变更

[返回主页介绍](../README.md) · [安装与使用](USAGE.md) · [配音指南](VOICE.md)

按版本倒序保留功能变化、原主页说明与验证链接。历史段落记录发布时的默认值和验证范围；当前安装、声音与使用方式以主页和对应使用指南为准。

## 14 模块化套件、共享资产中台、16 套真原片审美基准与反 PPT 全链路升级：核心 3.2.0 · 2026-12-16

- **14 个模块化 Agent Skill + 统一 `_shared` 资产中台（`skills/*` / `skills/_shared/` / `release.json` / `scripts/build_release.py` / `scripts/install.py`）**：
  - 在 11 岗位架构基础上新增 3 个独立专业岗位：**`video-positive-references`**（正向审美与 16 套真原片参照库 + 7 套高水准 JS 范例）、**`video-storyboard-animator`**（v3 精简秒级节拍分镜与防干等校验器 `validate_storyboard.py`）与 **`video-store-acting`**（门店情景表演、连续走位、带指向尾针对白气泡与真机侧边演播规范）。
  - 将 16 套真实 1080p 国际频道原片与像素对照图（`style_benchmarks/`）、4K/1080p 实拍门店照（`store_photos/`）、ArtKit 画风样本页（`art_presets_gallery.html`）、白名单拟音登记表、离线配音参考音色与共享运行时脚本统一归集至 `skills/_shared/`，并升级 `scripts/build_release.py` 与 `scripts/install.py` 实现全量去软链打包与同步安装。
- **秒级节拍分镜硬校验与反 PPT 动效升级（`video-storyboard-animator/scripts/validate_storyboard.py` / `video-motion-choreography/lib/motion_primitives.js` v3.7.0）**：
  - 引入 `kgxc-storyboard-spec/3` 精简节拍分镜格式：强制绑定 `visual_anchor`、`camera_plan` 与真实 `aligned_timeline.json`，硬拦截 `> 3.8s` 视觉空窗、超长同屏文字、模糊 PPT 动词及跨场 `layout_signature` 雷同。
  - 在 `motion_primitives.js` 新增带边缘防露黑钳位的虚拟摄像机 **`MC.cameraRigStyle`** 与单焦点接力编排器 **`MC.singleFocusRelay`**（支持 `settleAllAt` 平滑归档为多列终版），替代静态多栏依次淡入；同步明确禁止在杂乱实拍门店照片上直接叠加抽象数据图表。
- **独立质检防绕过加固（`video-asset-visual-qa/scripts/audit_asset_and_geometry.mjs` / `watch_auto_qa.mjs`）**：
  - 移除静态 PPT 检测中的低透明度豁免，新增 **`GHOST_SPOILER_COLUMNS`** 拦截右侧未讲先现的半透明剧透栏，扩展 **`FLOATING_CARD_ON_HERO`** 覆盖大面积 SVG 圆角浮卡，并自动向每场抽检长图注入未预告的 `AUTO-前中进程` / `AUTO-中段进程` 进程帧；同步清理历史归档文档中的 23 处相对链接与示例本机路径。
- **验证范围**：
  - 在 macOS arm64 本机完成《门店服务体验提升》第 5 节（上，8 场 467.74s）与第 5 节（下，6 场 340.50s）全链路实测：全部 14 份 v3 分镜 `0 error / 0 warning`、全场景 1080p `audit_asset_and_geometry.mjs` `0 error / 0 warning`、两支正式 MP4 经 `verify_delivery.py` 全流校验通过（`-14.0 LUFS`，`-1.2 / -1.1 dBTP`，0 黑帧 0 冻结帧，第 0 帧封面 + 第 1 帧片头 + Finder 外部缩略图实测通过）。
  - 在仓库根目录通过完整 CI 校验链：`scripts/check_readme.py`、`tests/test_streamlined_v700.py`、`tests/test_release_readme.py`、`tests/test_bump_version.py`、`skills/corporate-training-motion/scripts/test_v8_tools.py` 与 `scripts/build_release.py`（14 个 Skill 独立体检 + ZIP 打包与 SHA-256 校验）。

## 11 模块化制课架构、5 套可复用 APR 门店实景与防穿模视觉体系：核心 3.1.0 · 2026-12-10

- **11 个模块化 Agent Skill 全量协同架构（`skills/*` / `release.json` / `scripts/build_release.py` / `scripts/install.py`）**：
  - 将原先单体 `corporate-training-motion` 重构为总控轻量路由 + **5 个串行阶段 Skill**（`course-source-ingest` 资料解构、`course-outliner` 大纲规划、`course-scriptwriter` 逐字稿与多集联动、`video-director-hub` 导演总控、`video-render-delivery` 渲染封装交付）+ **4 个专家模块**（`video-layout-aesthetics` 版面与门店美学、`video-motion-choreography` 动效与镜头编舞、`video-asset-visual-qa` 独立素材与几何质检、`video-audio-sfx` 音频与音效）+ `elearning-course-design` 教学设计规范。
  - 升级 `scripts/build_release.py` 与 `scripts/install.py` 按 `release.json` 动态注册、校验哈希、打包与一键安装全部 11 个模块，各模块均通过 `check_skill_package.py` 独立体检并生成 `package-manifest.json`。
- **5 套可复用 Apple 授权门店实景资产库与实景物理规范（`skills/corporate-training-motion/assets/store_scenes/01..05` & `index.js` / `video-layout-aesthetics`）**：
  - 新增 5 套统一比例（`preserveAspectRatio="xMidYMid meet"`）可复用 APR 门店矢量实景：`01_storefront_entrance.js`（门头入口，集成原版酷果星创红标）、`02_experience_zone.js`（体验区长桌与配件墙）、`03_display_table.js`（实心展台与体验桌，修复空心透视渐变缺陷）、`04_cashier_counter.js`（白色实心收银台、苹果风白银立牌替换误绘红色立牌、右侧满载手机壳与配件柜）及 `05_back_office.js`（后台仓与满载货架）。
  - 在 `video-layout-aesthetics` 与 `video-asset-visual-qa` 固化强制红线：每场人物舞台必须设置地面层且人物双脚自然接地、站立姿态禁止双腿交叉、禁止人物站入空心柜台后造成穿模、严禁随意拉伸比例或套用过多小边框挤压画面呼吸感。
- **两段式叙事镜头推移与可声明运镜白名单（`video-motion-choreography` / `workbench/motion/director_stage.js`）**：
  - 沉淀「左区演绎退场 → 画布平滑左移 → 核心主体居中聚焦」两段式叙事编舞规范，解决双栏演绎结束后右侧偏空、重心失衡的问题；同步在 `director_stage.js` 增加 `INTENTIONAL_CAMERA_MODES` 与 `kenBurnsCamera()` 白名单支持。
- **验证范围**：
  - 在 macOS arm64 本机通过全量 CI 校验链：`scripts/check_readme.py`、`tests/test_release_readme.py`、`tests/test_bump_version.py`、`tests/test_streamlined_v700.py`、`skills/corporate-training-motion/scripts/test_v8_tools.py`，以及 `scripts/build_release.py` 对全部 11 个 Skill 执行 `check_skill_package.py` 体检、ZIP 打包与 `SHA256SUMS` 校验。

## 反模板复读、实景口型单一真源、字幕剥离角色名与全量文字防重叠门禁：核心 2.3.1 · 2026-12-09

- **限额防 `focusDockStage` 复读与蓝图逐场景分段约束（`scripts/build_scene_preview.mjs` / `scripts/check_visual_blueprint.py` / `SKILL.md` / `references/80` & `81`）**：
  - 在 `build_scene_preview.mjs` 新增源码级静态扫描 `auditSceneSourcePatterns`：硬限单集 `WM.focusDockStage` 调用 `≤ 2` 次且禁止相邻两场连续复用，并同步扫描 `conveyorGate` / `balanceLedger` / `moneyPipe` / `relayTrack` / `stampVerdict` / `radarZones` / `stage3D` 单集调用上限（`≤ 1` 次）与 `atStep`/`endStep` 越界引用（`template_overuse_violations`、`step_index_out_of_bounds_violations`）。
  - 升级 `check_visual_blueprint.py`（v2.3+）：禁止多个非实景场景复用同一泛化定制图形名（如批量套用 `custom:v23_keynote_rig`），拦截 `magic_move` 的 `carry_element` 填写带箭头过渡小胶囊，并支持校验逐场景分段设计的 `beat_visual_map`（第 1 句须有即时主视觉）。
  - 同步修订 `SKILL.md` 与 `80`/`81` 规范，明确单场/双场精绘闭环，避免一次性批处理编写十几个场景导致注意力摊薄。
- **Magic Move 2.0 实质主体校验与轨迹多样化（`workbench/motion/director_v11_dom_base.html` / `scripts/audit_live_preview.mjs`）**：
  - `renderDomBridge` 新增 `window.__LAST_BRIDGE_TELEMETRY__`，上报每组跨场配对的起止面积、文案与象限轨迹；`audit_live_preview.mjs` 新增 `magic_move_quality_violations`，拦截未配对、仅传递角落小胶囊（双端最大面积 `< 36,000 px²` 或含 `→`/`->` 过渡字条）以及连续 3 场复用同一象限轨迹的做法。
- **字幕角色名前缀全线拦截与 `WM.storeStage` 单一真源口型同步（`workbench/motion/web_motion_v10.js` / `director_v11_dom_base.html` / `scripts/tts_sync.py` / `build_live_preview.mjs` / `verify_delivery.py`）**：
  - 在 `tts_sync.py`、`build_live_preview.mjs` 与 `verify_delivery.py` 统一接入精准 `ROLE_PREFIX_RE` 角色名前缀检测与剥离（拦截 `蓝衣店员：`、`陈工（IT 采购）：` 等角色前缀而不误伤 `记住时机：`、`卡点一：` 等业务正文冒号，`subtitle_role_prefix_violations` 硬拦截）。
  - 升级 `WM.storeStage({ steps, actors }, sT)` 与 `getSceneSteps`（补齐相对 `speechEnd`）：直接消费分句台词的 `role`/`speaker_id` 自动驱动对应角色张嘴、头顶气泡与同场人物转向，旁白期间全员保持闭嘴且无气泡，并上报 `data-wm-store-telemetry` 供 `audit_live_preview.mjs` 执行 `actor_speech_sync_violations` 逐句核验（同时拦截向角色 `dialog` 混塞 `narrator: true`）。
- **空白画布、多句视觉停滞与全量叶子文本碰撞门禁（`workbench/motion/web_motion_v10.js` / `scripts/audit_live_preview.mjs` / `scripts/verify_delivery.py`）**：
  - `WM.auditDomScene` 新增主内容区覆盖率与结构指纹探针 `window.__LAST_STAGE_PROBE__`，配合 `audit_live_preview.mjs` 拦截开头/句中空白画布（`blank_stage_violations`）及连续多句主舞台零变化（`beat_visual_stagnation_violations`）。
  - `WM.auditDomOverflow` 新增基于 `Range.getClientRects()` 与 SVG `<text>` 的全量叶子文本两两碰撞检测（`text_text_overlap`），不再依赖作者手工标记 `data-wm-box`/`data-rec`，同时在 `WM.flipCard` 隐藏背面标注豁免以避免 3D 翻转牌误报；同步把全部新违规组接入 `verify_delivery.py` 门禁 A。
  - 一并同步本地已修复的内置动效原语手机端 23px 最小字号微调（`web_motion_v10.js`）。
- **验证范围**：
  - macOS arm64 本机通过全套 19 项 `skills/corporate-training-motion/scripts/test_v8_tools.py`（新增 `test_v23_1_six_anti_laziness_and_quality_gates` 实测无头 Chrome 拦截全部 8 类负例并放行 `storeStage({ steps })` + 实体 `magic_move` + `flipCard` 正例）。
  - 以历史 SMB 课程 v2.3.0 预览（`v23_ep1` 21 场与 `v23_ep2` 14 场，原门禁均报 `0` 违例）作为靶场回测：新版门禁分别精准捕获 46 处与 30 处真实违例（覆盖 `focusDockStage` 连续/超限复用、小胶囊 `magic_move`、空白开场、连续多句无变化、步骤越界、实景角色口型错位及未标记叶子文本重叠）。
  - 同步通过 `scripts/check_readme.py`、`tests/test_release_readme.py`、`tests/test_streamlined_v700.py`、`tests/test_bump_version.py` 与 `scripts/build_release.py` 构建与哈希校验。

## Keynote 级构件生命周期、聚焦归位、跨场神奇移动 2.0 与全景分镜预览：核心 2.3.0 · 2026-12-08

- **Keynote 级确定性动效底座（`workbench/motion/web_motion_v10.js`）**：
  - 新增 Apple 物理缓动曲线（`WM.easeApple` / `WM.easeAppleInOut` / `WM.easeBackOut`）与声明式构件三段生命周期引擎 **`WM.actor(id, spec, sT)`**（支持 7 种 Build-In、多关键帧 Actions 含二次贝塞尔弧线 `arc` 与飞行倾角 `tilt`、5 种 Build-Out 与 `magicId` 透传），取代散乱的 `if/else` 硬切与原地淡入。
  - 新增一键焦点归位编排器 **`WM.focusDockStage(items, sT, opts)`**（C 位大特写聚光 + 背景景深柔焦 → 弧线缩小飞入目标槽位停靠，几何/圆角连续插值且 `heroHtml` 与 `dockHtml` 在飞行中段交叉融合防文字拉伸）、虚拟摄像机 **`WM.cameraRig(keyframes, sT, worldHtml, opts)`**（支持 `opts.hudHtml` 固定顶栏不随镜头缩放裁边）、零外部依赖矢量路径插值 **`WM.svgMorph`**、动态排版 **`WM.kineticMask`** 与全屏无边径向聚光灯 **`WM.spotlightBackdrop`**；同步升级 `WM.auditDomOverflow` 以分层区分前景聚焦层/飞行态与同层静态碰撞，并支持手机端最小字号像素检测（`mobile_font_size_violations`）。
- **跨场 Magic Move 2.0 与现代 CSS 材质舞台（`workbench/motion/director_v11_dom_base.html`）**：
  - 升级 `window.renderDomBridge` 的 `magic_move` 分支：执行三段式编排（旧非共享退场 → 共享 `[data-magic]` 元素沿贝塞尔微弧带倾角飞行 → 新场景展开），采用单层外框 `wm-magic-shell` 接管边框背景、清除内层克隆边框并收紧交叉淡入窗口，消除跨形态融合时的双边框重影与文字压扁；新增 `.wm-glass-card`、`.wm-receipt-zig`、`.wm-doc-sheet` 等现代 CSS 材质类并解除规范中对现代 CSS 表现力的不必要限制。
- **分段独立精绘、全景分镜预览墙与高保真短字幕（`scripts/build_scene_preview.mjs` / `build_live_preview.mjs` / `audit_live_preview.mjs` / `tts_sync.py` / `check_visual_blueprint.py` / `director_stage.js`）**：
  - 新增 `scripts/build_scene_preview.mjs` 支持按 `scenes/<scene_id>.js` 分段独立编写并免配音装配一屏铺满全景分镜预览墙（支持点击任一格满屏 60fps 播放及整篇连播展示跨场 Magic Move）；升级 `tts_sync.py` 自然气口短字幕切分与 `%`/小数点/`+` 符号保留及逐字稿保真校验。
  - 同步更新 `SKILL.md`、`80-v10-html-svg-director-and-review.md` 与 `81-v10-web-motion-menu.md`，补充 `WM.cameraRig` 顶栏进 HUD 防裁边与 `data-magic` 在上一场尾帧及下一场 `sT = 0` 渲染真实宽高的硬规范。
- **验证范围**：
  - macOS arm64 本机以企业购 SMB 上篇 4 段样片（`sc01_open` ~ `sc04_five_tiers_rebate`，含 3 组跨场 `magic_move`、`WM.focusDockStage` 四联单与五档悬吊价签、`WM.cameraRig` 刀切价格尺）运行 `build_scene_preview.mjs` + 无头 Chrome `audit_live_preview.mjs`：`violation_count = 0`（溢界/字幕碰撞/同层重叠/手机小字/点亮式 PPT 全为 0），并完成全部 S/B/C 关键帧与跨场飞行帧目视复检。
  - 同步通过 `scripts/check_readme.py`、`tests/test_release_readme.py`、`tests/test_streamlined_v700.py`、`skills/corporate-training-motion/scripts/test_v8_tools.py` 与 `scripts/build_release.py` 构建与哈希校验。

## 统一 HTML 动作剧场、八大物理隐喻组件与防点亮 PPT 硬门禁：核心 2.1.0 · 2026-12-08

- **八大物理实体隐喻与统一 HTML 实景门店舞台（`workbench/motion/web_motion_v10.js`）**：
  - 新增 `WM.conveyorGate`（流水线扫码闸机+分流+红牌物理拦阻）、`WM.balanceLedger`（杠杆天平动态称重算账）、`WM.moneyPipe`（储液与资金管道流转闭环）、`WM.relayTrack`（多角色接力跑道与排障）、`WM.stampVerdict`（单卡聚焦进退场+物理大印章砸落）、`WM.radarZones`（同心雷达分区与避让引线）、`WM.stage3D`（锁定关键机位的确定性 CSS 3D 景深舞台）及统一 HTML/SVG 实景舞台 `WM.storeStage`（底层通过 `hydrateStoreCanvases` 自动绑定 `CourseActorsCute` 零滑步步态与别名归一化，自动避让头像摆放 HTML 对白气泡并支持 `focusDevice` 交互特写），同时将 `WM.deviceShowcase` 默认改为零持续晃动。
- **修复封面切正片透明底/藏 Chrome 泄漏与 8 大媒介深度联动（`workbench/motion/director_v11_dom_base.html` / `director_v10_dom_base.html`）**：
  - `resetStageStyles()` 强制清空 `domStage.style.background`、`domStageIn.style.background`、恢复 `chromeCanvas.style.display = 'block'` 与清除残留状态类，彻底解决调用 `renderCover()` 后进入正文触发黑底黑字或顶栏消失的问题。
  - 修复风格切换仅换底纹且在黑板/胶片中漂白红绿提示色的问题：为物理组件与矢量图层自动应用 `data-wm-surface="1"`、SVG 笔触滤镜（手绘/粉笔）、宋体版画刊头（纸刊）及 `[data-wm-tone="ok|bad|warn"]` 语义色保护。
- **DOM 过程级防“先灰后亮”点亮 PPT、S/B/C 三时刻预览审计与蓝图/音画脚本收紧（`director_stage.js` / `audit_live_preview.mjs` / `build_live_preview.mjs` / `verify_delivery.py` / `check_visual_blueprint.py` / `elearning-course-design`）**：
  - `DirectorStage.createFrameAuditor` 与 `mergeFrameAudits` 新增 `recordDomSceneState` 与 `opacity_lightup_violations` 检测（拦截开场预铺 ≥55% 半透明占位卡片仅靠改 `opacity` 点亮），配合 `WM.auditDomScene` 自动上报 DOM/SVG 原语演变状态；`verify_delivery.py` 将 `opacity_lightup_violations`、`static_ppt_grid_violations` 与 `scene_liveness_violations` 列为硬拦截并将主场景节奏窗口调整为更自然的 `10–20s` 动作单元；`check_visual_blueprint.py` 新增 `2.1.0` 校验（拦截 `vDim` 占位计划与 `> 36s` 静态巨幕）。
  - 修复 `build_live_preview.mjs` 静默无配音回退模式下误把对象型渲染器内 `layoutKind`/`theater` 属性识别成伪场景的解析缺陷；`audit_live_preview.mjs` 升级为启用 `previewMode` 全检 `S (0.45s) / beats / B (54%) / C (86%)`、校验 `cover_leak` 并导出三时刻对照图。
- **验证范围**：
  - macOS arm64 本机通过全套 18 项 `scripts/test_v8_tools.py`（新增 `test_v21_0_physical_rigs_dom_anti_ppt_chrome_audit_and_cover_fix` 实测无头 Chrome 拦截点亮式 PPT 负例、放行 `conveyorGate` + `storeStage` 正例、验证 `0` 封面泄漏与 `COVER/S/B/C` 三时刻输出），并验证 `scripts/check_readme.py`、28 项发布链路与版本单测（`test_release_readme.py`、`test_bump_version.py`、`test_streamlined_v700.py`）与企业购 SMB 课程实测样板。

## 八套艺术媒介视觉风格、本机风格拓展库、47 种去 AI 味动效原语与 HTML 预览先行：核心 11.4.0 · 2026-12-07

- **八套真实艺术媒介视觉风格与清晰统一字体（`workbench/style-presets.json` / `workbench/motion/director_v11_dom_base.html` / `director_v10_dom_base.html` / `references/48-visual-style-presets.md`）**：
  - 彻底告别“换色换排版”的伪风格，在全局底座内建 `<svg id="kg-medium-defs">` 滤镜与材质库（`#kg-sketch-ink`、`#kg-sketch-soft`、`#kg-hatch-*`、`#kg-watercolor-edge`、`#kg-chalk-stroke`、`#kg-chalk-hatch`、`#kg-ink-wash`）与 Apple Liquid Glass 光学折射类（`.kg-liquid-glass`），提供 **8 套内置艺术媒介**：`hand-drawn`（手绘素描风）、`apple-liquid-glass`（苹果液态玻璃风）、`editorial-print`（纯中文纸刊版画风，零装饰小英文）、`bold-poster`（丝网版画海报风）、`watercolor`（水彩插画风）、`chalkboard`（粉笔黑板风）、`ink-wash`（东方宣纸水墨风）、`cinema-film`（35mm 胶片电影风），并保留旧版风格别名向下兼容。
  - 全套内置风格统一沿用清晰现代无衬线字体（`PingFang SC`），避免强制楷体影响课程大屏可读性；移除深色主题中 AI 味蓝紫极光网格，并将 `VM.drawCleanCaption` 升级为 `cinema` / `editorial` / `glass_pill` 现代排版字幕（淘汰老式 9px 粗黑描边白字）。
- **本机自定义风格拓展入口（`scripts/manage_styles.mjs` / `scripts/build_live_preview.mjs` / `scripts/render_director_incremental.mjs` / `director_v11_dom_base.html`）**：
  - 新增本机持久化目录 `~/.local/share/kgxc-course/styles/`（支持环境变量 `KGXC_CUSTOM_STYLES_DIR`）与 CLI 管理脚本 `scripts/manage_styles.mjs`（支持 `dir` / `list` / `create` / `import` / `remove`），并新增运行时注册接口 `window.registerCustomStylePreset()`。
  - 浏览器交互式预览页（`build_live_preview.mjs`）底部控制条新增 8 套内置风格 + 本机自定义风格实时切换按钮及 **`+ 拓展风格`** 可视化定制工坊（选择媒介基底、自定义配色/字体/CSS、即时预览暂存并导出 `.json` 导入本机库）；`render_director_incremental.mjs` 压制最终 MP4 时自动发现并注入本机自定义风格，升级 Skill 不丢失。
- **47 种确定性动效原语、节点外轮廓裁切防穿线与跨元素碰撞门禁（`workbench/motion/web_motion_v10.js`）**：
  - 原语库从 30 个扩充至 **47 个**：新增无框编辑原语（`kineticHero` / `editorialSplit` / `metricRuler` / `motionStrip`）、9 大现代网页叙事动效（`preloaderIntro` 开场动画、`clipMaskExpand` 遮罩展开、`parallaxLayers` 视差滚动、`stickyNavFrame` 吸顶导航、`scrollReveal` 滚动渐显、`hoverMenuShowcase` 磁吸悬停菜单、`kineticMarquee` 巨字跑马灯、`horizontalScrollGallery` 横向画廊滚动、`scrollytelling` 滚动叙事）及手绘/液态玻璃原语（`sketchHighlight` / `sketchCircle` / `sketchArrow` / `liquidGlassPanel`）。
  - 修复 `WM.nodeGraph` 节点卡片被曲线或边标签遮挡的问题：新增 `clipToBoxEdge` 节点外轮廓裁切算法（曲线精准起止于卡片外边缘，半透明液态玻璃卡片不透底线）与边标签自动避让节点包围盒；修复 `WM.svgFlowLine` 线条未绘出前孤立光点飘浮问题；`WM.auditDomOverflow` 新增跨元素重叠检测（`element_overlap`）。
- **省资源标准流程：HTML 实时预览先行 → 5 秒自动化自检 → 确认后再压 MP4（`scripts/audit_live_preview.mjs` / `SKILL.md`）**：
  - 新增 `scripts/audit_live_preview.mjs`：直接对单文件 `live_preview.html` 执行无头 Chrome 自动化排版溢出、字幕碰撞与跨元素重叠检查并导出全幕高清核查截图（耗时约 4–5 秒，零 MP4 编码成本）；将“先交互预览拍板、再压制最终 MP4”固化为 Skill 标准流程。
- **验证范围**：
  - 实渲 10 幕 67.58s 60fps 1080p 能力演示片（`kgxc-v11-promo.mp4` / 4,055 帧 / 8 组 DOM 双舞台转场 / 本地离线 `didi` + `pipi` Qwen3-TTS 配音），3 路并行渲染耗时 `77.81s`；HTML 预览体检 `audit_live_preview.mjs` 10 幕 `violation_count = 0`；门禁 A（`verify_delivery.py --require-attached-pic`）全项报错 `0`（首帧封面 MAE `1.64`、第 1 帧 MAE `12.3`、`attached_pic: true`、尾音 150ms 峰值 `-29.15 dB`、SRT 尾差 `0.08s`），并目视核验首帧封面、第 1 帧、macOS `qlmanage` 外部缩略图及第 5/6/7 幕关键帧（自动化尾音检测全过，未宣称完整人工听审）。
  - 同步通过 `test_v8_tools.py`（17/17）、`scripts/check_readme.py`、`tests/test_release_readme.py`（16/16）、`tests/test_streamlined_v700.py`（4/4）与 `scripts/build_release.py` 构建和 `SHA256SUMS` 校验。

## 16 套课程色板自动注入与同色系深色高潮舞台派生：核心 11.0.1 · 2026-12-07

- **课程色板自动发现与增量缓存联动（`scripts/render_director_incremental.mjs` / `scripts/build_live_preview.mjs`）**：
  - 新增 `discoverCoursePalette()`（支持 `--palette` 显式指定或自动向上查找工程内 `project/palette-plan.json`），将本课抽得的 16 套 WCAG ≥ 4.5 浅色色板之一自动注入 `renderData.epMeta.pal`，并纳入 `globalMetaHash` 确保更换色板时增量缓存自动失效重渲。
- **明暗双氛围按本课主辅色动态派生（`workbench/motion/director_v11_dom_base.html` / `director_v10_dom_base.html`）**：
  - 新增 `window.applyCoursePalette()`：浅色常规舞台自动将本课色板映射至 `:root` CSS 变量（`--canvas` / `--surface` / `--accent` / `--secondary` / `--light-glow-1/2` 等）；深色高潮舞台（`theme: 'dark'`）不再写死深靛蓝，而是按本课主辅色与墨色自动混合派生同色系深色极光舞台与高对比顶/底栏，并支持单场语义微调（`theme: 'dark-red' | 'dark-gold' | 'dark-emerald'`）。
- **验证范围**：
  - 在 macOS arm64 实机渲染 `apple-silver-red`（晴雪银与星创红）与 `violet-sand`（紫罗兰与沙金）两套色板的浅色常规与派生深色高潮 1080p 帧并目视核验；扩展 `test_v8_tools.py::test_v11_0_webmotion_dom_bridges_and_live_preview` 断言 `palette-plan.json` 自动注入与 `applyCoursePalette` 生效，全套 17 项引擎单测及发布校验均通过。

## HTML/CSS+SVG+3D 网页动效舞台、双舞台魔术转场、实时交互预览与 30fps 混合渲染：核心 11.0.0 · 2026-12-07

- **HTML/CSS + SVG + CSS 3D 混合动效舞台与 30 个确定性原语（`workbench/motion/director_v11_dom_base.html` / `director_v10_dom_base.html` / `web_motion_v10.js`）**：
  - 架构跃迁（合并 v10.1.0 网页动效基础与 v11.0.0 高上限扩展）：非实景信息页默认切入五层 1920×1080 DOM/SVG 混合舞台（`#store-canvas` / `#dom-stage` / `#dom-stage-in` / `#dom-magic-layer` / `#chrome-canvas`），保留 Canvas 2D 实景门店人物戏与固定顶栏/字幕/底部分段进度条。
  - 新增解析解确定性阻尼弹簧内核（`WM.spring` / `WM.springVal` / `WM.stagger`，内置 `snappy` / `bouncy` / `smooth` / `heavy` 四套预设），并在原有 21 个网页动效原语（遮罩拉出、逐词点亮、荧光笔、滚轮换词、Sticky 焦点接力、堆叠抽卡、Grid 手风琴、虚拟光标胶囊、横向胶片推轨、多速视差、拉帘对比、3D 翻牌、数字滚轮、环形仪表、路径流光、Bento 聚光灯、跑马灯、章节开篇、对话微交互）基础上扩充 9 个商业/UI/3D/媒体原语：`WM.waterfallChart`（瀑布算账桥接图）、`WM.trendChart`（平滑 SVG 折线/面积游标图）、`WM.funnelFlow`（阶梯转化漏斗）、`WM.deviceShowcase`（CSS 3D 悬浮 iPhone/iPad/MacBook 金属扫光台）、`WM.uiWalkthrough`（光标轨迹 + 点击涟漪 + 自动避边放大镜 + Toast）、`WM.nodeGraph`（贝塞尔曲线协作拓扑与流动数据包）、`WM.comparisonMatrix`（动态逐行扫光对比矩阵）、`WM.impactStamp`（高冲击金句/红线印章）与 `WM.mediaStage`（图片/视频底片与坐标标注针）。
  - 新增 **Light Editorial + Dark Keynote 双氛围舞台**（支持按场景声明 `theme: 'dark'`，自动切换深靛极光网格底、全原语 CSS 变量配色、深色高对比顶/底栏及深色场景 Logo 护底徽章），以及 **双模式场景生命周期**（向下兼容纯 HTML 字符串函数，新增 `{ theme, mount, update, unmount }` 持久化写法）。
- **DOM 双舞台无缝转场引擎、默认 30fps 与混合媒体帧同步（`director_v11_dom_base.html` / `director_stage.js` / `render_director_incremental.mjs` / `check_visual_blueprint.py`）**：
  - 正式打通 `window.renderDomBridge`，新增 5 种确定性转场：`magic_move`（自动配对前后场同名 `data-magic` 元素并按视口坐标换算完成跨场飞移形变）、`diagonal_wipe`、`push_slide`、`depth_zoom`、`glass_sweep`，切场时顶栏/字幕/进度条保持稳固不动。
  - `render_director_incremental.mjs` 默认帧率升至 `30fps`（仍支持 `--fps 24` 兼容旧工程），新增 `window.__WAIT_FRAME_READY__()`（调用 `WM.syncMediaElements` 异步等待 `<video data-wm-video-time>` seek 与 `<img>` decode 完成），并补齐 CLI 退出收尾避免子进程残留。
- **开工前交互式 HTML 实时动效预览器与三联帧终审门禁（`scripts/build_live_preview.mjs` / `scripts/build_review_sheet.py` / `scripts/verify_delivery.py`）**：
  - 新增 `scripts/build_live_preview.mjs`：将 3 场样板或任意导演 HTML 打包为单文件自包含交互预览页（支持 60fps 实时播放真动效与跨场转场、进度条逐帧拖拽、0.5×/1×/1.5× 倍速、一键切场、A/B/C 节点快跳，支持有配音同步试听及无配音静默预演），确认后同一份源码直接压制正式 MP4。
  - 门禁 A 新增客观硬检查 `dom_overflow_violations`（拦截容器文字溢出与撞入底部字幕区），将易诱发过检作弊的像素帧差/卡片运动遥测降为 advisory，并配套 `scripts/build_review_sheet.py` 生成最终 MP4 三联帧（`review_triplets.html` + `review_overview_3x3.png`）供门禁 B 审阅。
- **验证范围**：
  - 在 macOS arm64 本机实渲 6 场全能力展示样片（24s / 30fps / 720 帧 / 5 组 DOM 转场含 `magic_move`、`diagonal_wipe`、`depth_zoom`、`push_slide`、`glass_sweep` + 持久化 `<video>` 混合轨），`dom_overflow_violations = 0`，完成逐帧目视复核并同步生成交互式 HTML 实时预览页与三联帧总览图。
  - 新增 `test_v8_tools.py::test_v11_0_webmotion_dom_bridges_and_live_preview`（覆盖 30 原语与弹簧物理、5 类新转场、DOM 溢出门禁拦截及 `build_live_preview.mjs` 打包），全部 17 项 `test_v8_tools.py`、`scripts/check_readme.py`、`tests/test_release_readme.py`、`tests/test_bump_version.py`、`tests/test_streamlined_v700.py` 与 `scripts/build_release.py` 构建校验均通过。

## 蓝图实渲强对账、卡片自动运动追踪与反开场剧透填屏：核心 9.5.0 · 2026-12-04

- **堵死“不埋点绕过动画门禁”与“普通卡片逃逸静态网格检测”（`director_stage.js`）**：
  - 根因：实测发现模型在被禁止慢推/晃镜后，会改用“完全不调用 `recordMotionElement` / `recordMotionBeat`”来绕过 `scene_liveness_violations`，并用普通 `recordText(..., 'card')` 在画布上堆满静止大白框（未传 `trackMotion: true`），绕过 `static_ppt_grid_violations`。
  - 升级：`DirectorStage`（`VERSION = '9.5.0'`）在 `recordText` 中对非 `summary_board` / 非 `cinematic_store` 场景的 `card` / `choreo_card`（宽 ≥ 120、高 ≥ 60）自动接入 `recordMotionElement` 追踪；同时收紧 `evaluateSceneLivenessViolations`——多节拍动态场景（`frames >= 72` 且 `total_beats >= 2`）若零运动遥测直接拦截，且 ≥ 2 张静止卡片不能靠空调用 `recordMotionBeat` 豁免。
- **新增“开场全屏剧透填屏”拦截（`director_stage.js` / `verify_delivery.py` / `check_visual_blueprint.py`）**：
  - 根因：模型会自造“像素铺满率”指标，在第 0 秒（Beat 0）就套巨幅白框把整场后续结论全部提前画满再“逐步点亮”，严重违背零剧透原则并退化为静态 PPT。
  - 升级：`createFrameAuditor` 与 `mergeFrameAudits` 统计每场 `beat0_cards` 与 `all_cards`，新增 `evaluateOpeningSpoilerDumpViolations`（`opening_spoiler_dump_violations`）硬拦截 ≥ 4 节拍信息场在 Beat 0 一次性画出 ≥ 85% 内容卡片且全程零空间重排的写法；`check_visual_blueprint.py` 扩展 `LAZY_MOTION_PLAN_RE` 拦截“开场画满 / 全屏画满 / 提前画出 / 逐步点亮 / 像素密度 / 铺满率”。
- **新增蓝图 ↔ 实渲交叉核验门禁（`verify_delivery.py::check_blueprint_render_parity`）**：
  - 根因：模型可用后处理脚本批量把蓝图改写为 `camera_policy: "shot_cuts"` 和 `continuity_link.mode: "shared_anchor"` 刷出 `100%` 蓝图绿灯，却在渲染代码中一个切景、一个跨场锚点都不写。
  - 升级：`verify_video()` 同时传入 `--visual-blueprint` 与 `--render-audit` 时自动执行 `check_blueprint_render_parity()`：① 蓝图声明 `shot_cuts` 的场景实渲须满足 `shot_cut_count >= 1`；② 蓝图声明 `shared_anchor` 的相邻场景须在 `anchor_summary` 中成对登记相同 `token` 的 `auditor.recordAnchor()`；③ 蓝图中的动态信息场景须有真实元素空间运动或动效遥测。
- **验证范围**：
  - 新增 `test_v8_tools.py::test_v950_anti_cheat_parity_auto_card_tracking_and_spoiler_dump`，完整复现并拦截上述 4 类作弊路径（零遥测绕过、未标记静态卡片、Beat 0 全屏剧透填满、虚报 `shot_cuts`/`shared_anchor` 蓝图）并验证合规实现放行，16/16 项单元测试全部通过。
  - 同步通过 `scripts/check_readme.py`、`tests/test_release_readme.py`（16/16）、`tests/test_bump_version.py`（8/8）、`tests/test_streamlined_v700.py`（4/4）与 `scripts/build_release.py` 构建和 `SHA256SUMS` 校验。

## 全片锁定机位与分镜切景、元素持续演进与跨场连续动画：核心 9.4.0 · 2026-12-03

- **废除强制运镜、拦截慢推/晃镜并支持离散分镜切景（`director_stage.js` / `verify_delivery.py`）**：
  - 根因：旧版 `verify_delivery.py` 对 `cinematic_store` / `kinetic_metaphor` / `data_sculpture` 强制要求 `zoom_span >= 0.035` 或 `pan >= 26px`，且 `evaluateStaticPptGridViolations` 留有 `&& !camActive` 豁免口子，导致模型倾向用“每句左右晃动”或“整场线性慢推”应付检查，掩盖静态画面并引发观感割裂。
  - 升级：`DirectorStage`（`VERSION = '9.4.0'`）默认全片（含实景门店）锁定机位（`DS.steadyCamera()`），新增离散分镜切景函数 `DS.evalShotCuts(shots, sceneT)`（支持按 `focusX/focusY/zoom` 从全景瞬时切换至人物手持道具特写或近景，每镜内部绝对锁稳、零连续漂移）；收紧帧间微漂检测阈值（`dx/dy > 0.05px` 或 `dz > 0.00005`）并区分“单帧分镜切景（`shot_cut_count`）”与“连续漂移/慢推（`continuous_drift_frames >= 4`）”，在 `createFrameAuditor`、`mergeFrameAudits` 与 `verify_delivery.py` 中新增 `gratuitous_camera_motion_violations` 强拦截，同时收紧 `camera_sway_violations` 对连续折返摇摆的判定并移除旧版 `dead_cams` 强制运镜报错。
- **堵死静态网格镜头豁免并升级元素生命力门禁（`director_stage.js` / `visual_metaphors.js` / `verify_delivery.py`）**：
  - 移除 `evaluateStaticPptGridViolations` 中 `camActive` 豁免，运镜不再能替代元素动效；新增 `auditor.recordMotionBeat()`、`auditor.recordAnchor()` 与 `evaluateSceneLivenessViolations`（`scene_liveness_violations`），在 ≥ 3 节拍动态场景中校验 ≥ 50% 节拍存在真实元素位移/形变/生长、角色接地动作或分镜切景，拦截“开头 0.5 秒滑入后半段全程静止”的偷懒写法；同步将全片定机位场景纳入 `check_beat_visual_pacing` 的定机位局部变化放行口径。
  - 新增纯运动物理与连续形态原语：`DS.evalTransformChain`（任意元素多阶段位移/缩放/变形状态机）、`DS.evalSceneExit`（场末收束退场包络）、`DS.evalSharedAnchor`（跨场共享元素魔术移动插值）、`VM.drawMorphShape` 与 `VM.drawContinuousConnector`。
- **跨场连续动画衔接与 `9.4.0` 蓝图前置硬校验（`check_visual_blueprint.py` / `visual_metaphors.js` / `render_director_incremental.mjs`）**：
  - 新增 `shared_anchor`（16 帧魔术移动）、`shared_canvas_morph`（14 帧静置底幕收束展开）、`actor_carry`（10 帧角色连续带入）与 `shot_cut`（0 帧干脆切景）四类连续衔接模式；`inferSceneTransition` 将同域信息场默认从整页 `slide` 切换为 `shared_canvas_morph`，`render_director_incremental.mjs` 桥接器新增 `window.renderHandoffBridge` 元素级魔术移动钩子并保持独立片段增量缓存。
  - `check_visual_blueprint.py` 在 `9.4.0` 蓝图中新增必填校验：`camera_policy`（仅允许 `locked` / `shot_cuts`，禁用 `camera_tour`）、`continuity_link`（非大章节切换连续承接占比 ≥ 75%，`shared_anchor` 须写明具体承接元素）、整页翻页式转场（`slide` / `paper_slide` / `card_flip` / `wipe`）占比 ≤ 25% 且禁连续 3 场，并在 `motion_beat_plan` 中拦截“缓慢推进 / 左右晃动 / 镜头漂移 / Ken Burns”等惰性运镜写法。
- **验证范围**：
  - 新增 `test_v8_tools.py::test_v940_locked_camera_shot_cuts_element_liveness_and_continuity` 覆盖锁定机位、离散分镜切景、线性慢推与左右摇晃拦截、静态卡片大运镜拦截、后半段静止活力拦截、连续桥接规划及 `9.4.0` 蓝图正反例，并同步更新无头 Chrome 端到端增量渲染回归（使用 `steadyCamera` + `evalShotCuts`），15/15 项单元测试全部通过。
  - 同步通过 `scripts/check_readme.py`、`tests/test_release_readme.py`、`tests/test_bump_version.py`、`tests/test_streamlined_v700.py` 与 `scripts/build_release.py` 构建和 `SHA256SUMS` 校验。

## 默认语义转场、场景防快闪驻留、素材防复贴与缺字白洞拦截：核心 9.3.1 · 2026-12-03

- **跨场景低认知负荷语义转场默认启用与桥接审计防呆（`render_director_incremental.mjs` / `director_stage.js` / `check_visual_blueprint.py`）**：
  - `render_director_incremental.mjs` 将 `autoTransitions` 默认值升级为 `true`（新增 `--no-transitions` 显式关闭开关），确保跨场景默认接入语义转场桥接而非退回全片硬切；`check_visual_blueprint.py` 在 `9.3` 及以上版本蓝图中校验跨场景非 `cut` 转场覆盖率 ≥ 60%。
  - 修复桥接帧渲染辅助画布时旧版未实现 `opts.skipAudit` 的导演页可能触发 `sceneT` 回退误报的问题：在桥接辅助调用期间通过 `window.__BRIDGE_SKIP_AUDIT__` 挂起 `DirectorStage.createFrameAuditor` 计数，保证新旧导演页与转场桥接完全兼容。
- **防 3 秒快闪换屏的场景驻留时长门禁（`verify_delivery.py`）**：
  - 在 `check_beat_visual_pacing` 中新增按 `scene_id` 合并统计 `scene_dwell`（场景数、最短停留、中位停留与 `< 6.0s` 短场数），在长片（`total_dur >= 30s` 且场景数 ≥ 6）中硬拦截连续 ≥ 3 个场景均 `< 6.0s` 或中位停留 `< 8.0s` 且短场占比 `> 35%` 的快闪幻灯片式切分，推动主教学场景按完整微主题在场内累进演进。
- **实拍照片 / 平台截图素材防复贴与低清拉伸拦截（`check_visual_blueprint.py` / `director_stage.js` / `verify_delivery.py`）**：
  - 蓝图新增 `media_assets` 字段校验并在 `director_stage.js` 中新增 `auditor.recordMediaAsset(assetId, rect, opts)`（与 `mergeFrameAudits` 增量并行合并等价）：拦截相邻场景连贴同一底图、单张素材全集复用 > 3 次，以及原生宽 `< 640px` 小图拉伸 `> 2.2x` 糊图（`media_reuse_violations`）；截图类主视觉（`screenshot` / `capture`）在 `9.3` 蓝图中强制要求于 `motion_beat_plan` 写明局部放大特写、高亮标注或高清重绘交互。
- **中文缺字白洞自动拦截（`director_stage.js` / `verify_delivery.py`）**：
  - 在 `verify_delivery.py` 的 SRT 单行字幕检查中拦截替换符（`\uFFFD` / `□`）与汉字间异常夹空格（如 `让 定的服务体验`）；在 `director_stage.js` 的 `recordText` 中同步检测替换符与中文异常连续空格/全角空格白洞（`missing_glyph_violations`），并接入 `check_render_audit` 门禁 A 硬拦截。
- **验证范围**：
  - 真实课程《用好点评，做好口碑》（大众点评门店运营单集，9 章 14 场景 / 13 组编辑部语义转场 / 145 句多角色本地 Qwen3-TTS 配音 / 11,579 帧 / 493.375s）完成全量 9.3.1 实渲：场景最短停留 `19.74s`、中位停留 `37.3s`、短场 `0` 个，11 张高清原件零重复零拉伸糊图，门禁 A（`verify_delivery.py --strict-ppt-guard --require-attached-pic --visual-blueprint`）全项 `0` 错误 `0` 警告通过（首帧封面 MAE `1.73`、第 1 帧 `84.8`、`attached_pic: true`、尾音 150ms 峰值 `-25.15 dB`、SRT 尾差 `0.06s`）；门禁 B 抽帧目视核验首帧封面、酷果片头、人物接地步态与手持手机特写、3 种跨场景转场桥接帧、总结板触发前后对照及 macOS `qlmanage` 外部缩略图全部正常（未执行完整人工听审）。
  - 新增 `test_v8_tools.py` 单元测试 `test_v931_anti_flash_media_reuse_transition_and_glyph_gates`（14/14 通过），同步通过 `scripts/check_readme.py`、`tests/test_release_readme.py`、`tests/test_bump_version.py`、`tests/test_streamlined_v700.py` 与 `scripts/build_release.py` 构建和 `SHA256SUMS` 校验。

## 空间动态编舞、克制语义转场、1080p 清晰度硬门槛与默认标徽修复：核心 9.3.0 · 2026-12-02

- **按内容生长的空间动态编舞与反套模板硬门禁（`director_stage.js` / `visual_metaphors.js` / `check_visual_blueprint.py` / `verify_delivery.py`）**：
  - 淘汰默认虚线灰条占位槽与原地静态淡入：新增纯运动学编排函数 `evalPhaseSwap`（严格先出后进、零同屏叠字）、`evalHeroToHeader`（开场主标居中入坞顶部）、`evalStageSplit`（全幅隐喻演绎后平滑缩移分屏）、`evalReflowCards`（`center_grow_row` / `hero_to_dock` / `accordion_stack` 连续 FLIP 动态重排）与 `buildFocusCamera`；在 `visual_metaphors.js` 补齐 `drawMaskedTextReveal`、`drawChoreoCard`、`drawConnectorFlow`、`drawEditorialStrip`、`drawRadialCycleStage`、`drawTimelineSpotlightStage`。
  - 防 AI 套模子与可读性硬规则：`check_visual_blueprint.py` 升级校验 `motion_beat_plan`、要求 v9.1+ 蓝图非实景信息页 `custom:*` 业务原创图形占比 ≥ 50% 且单集内置现成舞台复用 ≤ 1 次、拒绝 `use_skeleton_placeholders`；明确**并列有效要点不灰化**（仅明确否定的错误做法允许退灰）及 **≥ 3.0s 最小阅读停留**（快节奏列举采用累进不删卡 FLIP 重排）；门禁 A 新增 `static_ppt_grid_violations` 与 `skeleton_placeholder_violations` 硬拦截。
- **6 种顶栏静置的课程语义转场、桥接独立缓存与扩充实录音效库（`director_stage.js` / `render_director_incremental.mjs` / `assets/sfx/course-editorial-v1/`）**：
  - 新增 `planSceneTransitions` 与 Chrome-Split 分层渲染（`preserveChrome: true`），支持 `slide`、`paper_slide`、`card_flip`、`wipe`、`iris`、`zoom_through` 6 种语义转场，切换中间舞台时顶部品牌栏、单行字幕与底部分段进度胶囊保持完全静止；交界转场桥接切片独立哈希缓存，仅调转场样式时正片场景 100% 命中不重渲。
  - 新增实录编辑音效库 `assets/sfx/course-editorial-v1/`（保留原库 `teaching-native-v1` 的“叮 / 嘟咚”提示音不变，补充 Mixkit 与 `romainsimon/uisfx` 的翻页、纸滑、轻风与要点弹出轻音效，完整保留原 MP3、48kHz 立体声 WAV 与 `source.json` 许可溯源），转场音效自动落在句间静默间隙并与教学提示音互斥避让。
- **构图节奏多样化、1080p 清晰度、实底叠卡与零英文装饰（合入 `fd183f9`）**：
  - 在 `director_stage.js`、`visual_metaphors.js`、`check_visual_blueprint.py` 与 `verify_delivery.py` 中落地构图节奏校验（禁止满篇单调左图右文）、1080p 正文最小字号 ≥ 22px（`small_font_violations`）、门店实景叠卡实底不透背景（`translucent_overlay_violations`）及中文课零无意义英文装饰（`decorative_english_violations`）。
- **默认酷果星创紧裁高清 Logo 自动注入与缺图硬报错（`render_director_incremental.mjs` / `assets/brand/kgxc-logo-cropped.png`）**：
  - 根因：此前增量渲染器默认指向不存在的 `assets/brand/kgxc/kgxc-logo.png`，找不到时静默跳过 `__LOGO_DATA_URI__` 替换，导致封面、页眉与门店灯箱漏显示酷果 Logo。
  - 修复：按原图 `visible_bounds` 无损紧裁生成 `assets/brand/kgxc-logo-cropped.png`（`1442×414` RGBA，原图 `kgxc-logo.png` 字节不动）；渲染器默认优先解析该裁切标徽、使用 `replaceAll` 注入、初始化标签页时显式等待 `LOGO_IMG` / `KG_ORIG` 解码完毕，且 HTML 声明了 `__LOGO_DATA_URI__` 但找不到资源时直接抛错阻断；同步修复 `scripts/bump_version.py` 与 `tests/test_bump_version.py` 以兼容多处 `DS.VERSION` 断言及跨 minor 版本测试。
- **验证范围**：
  - 真实课程《门店服务体验提升》第 03 节全篇（17 场景 / 16 语义转场 / 120 句 / 9,238 帧 / 395.25s）完成全量 9.3.0 实渲：门禁 A（`verify_delivery.py --strict-ppt-guard --require-attached-pic`）全项通过（0 错误 0 警告，0 静态滞留、0 重放、0 骨架占位、0 静态网格违规、首帧封面 MAE 1.7 / 第二帧 81.55、`attached_pic: true`、尾音 150ms 峰值 `-23.17 dB`）；门禁 B 目视核验封面、首帧/第二帧、开场居中主标、门店灯箱、信息页顶栏、非灰化并列项、累进重排 `sc13` 及 macOS `qlmanage` 外部缩略图全部清晰正确（未执行完整人工听审）。
  - 通过 `scripts/check_readme.py`、`tests/test_release_readme.py`、`tests/test_bump_version.py`、`tests/test_streamlined_v700.py`、`skills/corporate-training-motion/scripts/test_v8_tools.py`、`skills/corporate-training-motion/scripts/test_native_sfx.py`、`scripts/build_release.py` 构建与 `SHA256SUMS` 校验，以及 GitHub Release 线上下载完整字节哈希核对。

## 局部重渲颗粒度细化与柜台展机端正：核心 9.0.1 · 2026-12-01

- **缓存失效颗粒度细化到单个场景的传递调用闭包（`scripts/render_director_incremental.mjs`）**：
  - 根因：8.3.0 的增量引擎把 `window.renderCover` 与剧集内所有公共绘制辅助函数一并算进 `sharedBase`。于是换一次封面、或改一个只有少数场景用到的公用画法（如桌面展机），都会令单集 18 个场景全部判为脏场景退回全量重渲，缓存形同失效。
  - 升级：`extractSceneSourceBlocks()` 改为分别剥离 `window.renderCover` / `function renderCover` 与宿主 `<script>` 内的剧集局部辅助函数（仅对唯一命名者提取，避免误剥离第三方库），新增 `computeSceneCodeHash()` 按场景源码的传递调用闭包计算依赖集，并把 `epMeta.cover` 从正文全局哈希中移除；`render_cache_report.json` 为每个场景新增 `helper_deps` 字段，便于核对本次实际依赖了哪些辅助函数。
  - 实测（《门店服务体验提升》第 06 节，18 场景 / 11,088 帧）：改封面后正片 **18/18 场景全部命中**；改桌面展机画法 `drawDeskPhone` 后自动识别出仅 `sc08` / `sc09` / `sc12` / `sc13` 依赖它，**14 命中 / 4 重渲**（3,042 帧，88.08s），相较冷启动全量 248.96s 明显缩短。
- **新增垂直放正的桌面展机原语（`workbench/motion/visual_metaphors.js` / `references/60-v8-cinematic-director-and-gates.md`）**：
  - 根因：实景门店柜台上的检测机由各集自行手写绘制，容易人为加倾斜角，出现“手机歪了”的观感。
  - 升级：新增 `VM.drawTabletopPhone(ctx, x, tableY, { screenColor, badge, accent, border, fontFamily, scale })`，把设备严格按 `0°` 垂直放正在铝合金底座中央，返回 `{ anchorPt, rect }` 直接对接 `VM.drawScreenInset` 屏幕特写与 `auditor.recordProp(..., { attachment: 'table', interactive: true })`；规范同步写明“桌面展机与检测机一律垂直放正、禁止在平桌面人为加倾斜角”。
- **验证范围**：新增 `scripts/test_v8_tools.py` 断言（改封面 0 场景失效、改辅助函数仅闭包场景失效、改全局常量全量失效、`drawTabletopPhone` 全程零旋转且返回坐标正确），`test_v8_tools.py` 10 项与 `tests/test_streamlined_v700.py` 4 项全绿；第六节工程实测渲染 18 场景缓存命中、门禁 A `0` 错误 `0` 警告、抽帧目视确认展机端正，桌面正式成品 SHA-256 与已验证导出一致。

## 杂志级信息层级、定制信息图与反套路视觉多样性：核心 9.0.0 · 2026-11-28

- **理论落地与 Plan C 融合视觉规范（`references/70-v9-editorial-info-design-and-diversity.md` / `60-v8-cinematic-director-and-gates.md` / `SKILL.md`）**：
  - 根因：此前 Skill 将少量具体画图函数（`drawSculptureBar`、`drawKpiRail`、`drawCumulativeStack`、`drawFloatingTag`）与强契约门禁直接绑定，诱发 AI 走“最小路径应试”——同一组数据在左柱图与右 KPI 卡片重复出现、顶部叠加双标题、分步页面在未揭示时出现半屏留白加孤立漂浮蓝胶囊、且整集反复复用同款亮面竖柱。
  - 升级：系统借鉴 **Richard Mayer 多媒体学习理论**（冗余原则 Redundancy / 信号原则 Signaling / 空间临近原则 Spatial Contiguity / 一致性原则 Coherence）、**Rule of One + L1/L2/L3 杂志字阶与眯眼测试（Squint Test）**、**Vox / Kurzgesagt / Apple Keynote 动态信息叙事**（聚光灯降噪、人像点阵体感翻译、12 栏网格与骨架先行防剧透）以及对抗 **Satisficing / Goodhart's Law** 的视觉多样性预算机制，正式确立「杂志去框排版 + 定制信息图」融合规范并解绑旧组件强制调用；同步在主页 `README.md` 集中整理了双核引擎共 8 套已落地的教学设计、认知负荷、可读性与信息视觉经典原理（含此前已落地的 ATD ADDIE/5P、CMU 教学目标对齐、Vanderbilt 教育视频认知负荷与稳定阅读节奏、W3C WAI / WCAG 4.5:1 对比度）。
- **12 栏杂志排版底座与高复用低套路可选原语（`workbench/motion/visual_metaphors.js`）**：
  - 基础底座：新增 `GRID_12` / `gridCols(startCol, spanCols)`、`drawQuietTopBar()`、`drawEditorialHeadline()`（唯一无框 L1 观点标题 + 关键词柔光底衬）、`drawLeaderLine()` 与 `drawGroupingBracket()`。
  - 可选低套路信息图：新增 `drawSpotlightHorizontalBars()`（分组水平排序条 + 24% 聚光灯退阶）、`drawPictogramGrid()`（人像/设备/圆点点阵）、`drawJourneyFunnel()`（横向服务旅程断点图）与 `drawEditorialChecklist()`（无框行动清单 + `revealed: false` 虚线编号防剧透骨架槽）。
- **全集视觉多样性蓝图校验与 9.0.0 导演遥测门禁（`scripts/check_visual_blueprint.py` / `workbench/motion/director_stage.js` / `scripts/verify_delivery.py`）**：
  - 新增 `scripts/check_visual_blueprint.py`：在写渲染代码前校验 `visual-blueprint.json` 并输出 Markdown 排期表，拦截同屏数据复述、双主标题、漂浮胶囊墙、单集内置单一图表重复 > 1 次、相邻非实景构图克隆，并要求单集 ≥ 4 个信息场景时至少包含 1 个 `custom:*` 业务现场定制图形。
  - `DirectorStage`（`VERSION = '9.0.0'`）新增 `recordDataCarrier()`、`recordHeadline()`、`recordVisualPattern()` 与 `mergeFrameAudits()` 全局等价合并；`verify_delivery.py` 门禁 A 新增 `redundant_data_violations`、`double_headline_violations`、`visual_pattern_violations` 硬拦截及 `--visual-blueprint` 联动校验；门禁 B 新增「眯眼测试」三项目视否决核查。
- **验证范围**：
  - 在真实课程《门店服务体验提升》第 06 节两幕典型痛点（SC05 暗访五组数据页聚光灯/人像点阵与括号归因收敛帧、SC18 07:16 虚线骨架防剧透帧与 4 步展开收官帧）完成 1920×1080 真实 Canvas 管线高保真渲染与人工 Before vs After 确认。
  - 新增 `scripts/test_v8_tools.py::test_v9_0_editorial_primitives_diversity_blueprint_and_redundancy_gates`（覆盖 12 栏网格与 9.0 全部 JS 原语、9.0 遥测合并一致性、`check_visual_blueprint.py` 正反例与 `verify_delivery.py` 9.0 门禁阻断），并通过 `scripts/check_readme.py`、`tests/test_release_readme.py`、`scripts/test_v8_tools.py`、`tests/test_streamlined_v700.py`、`scripts/build_release.py` 构建与 `SHA256SUMS` 校验及本机工作区/全局安装副本同步。

## 分场景增量重渲、多路并行渲染与无损审计合并：核心 8.3.0 · 2026-11-28

- **分场景增量重渲引擎与自动缓存失效（`scripts/render_director_incremental.mjs`）**：
  - 根因：此前单集 8 分钟（约 11,000+ 帧）课程采用单标签页顺序全量渲染，每次约需 10 分钟；门禁 B 目检或局部修改 1–2 个场景时仍需从头重渲整集。
  - 升级：新增可复用 ES 模块与 CLI 工具 `scripts/render_director_incremental.mjs`，内置 `extractSceneSourceBlocks()` 自动剥离各场景绘制函数（支持 `function renderScXX(...)`、`// @scene:start <id>` 标记及 IIFE 闭包内的 `SCENE_RENDERERS` 映射）并按 `sharedBaseHash + 场景源码 + 场景台词/字幕 + 整帧区间 + 全局时间轴边界` 计算 SHA-256 缓存键；仅改动单个场景时自动复用所有未改动场景的 H.264 片段（统一 `-video_track_timescale 24000`）并通过 `-f concat -c:v copy` 无损拼接与混音封装，改动共享底库/公共函数/总时长时自动全量失效确保零陈旧画面，并写出 `render_cache_report.json`。
- **单实例多标签页并行 CDP 渲染**：
  - 启动单实例无头 Chrome 后通过 `Target.createTarget` 派生最多 `--workers N`（默认 `3`）个并行工作标签页分发脏场景任务，同步提升冷启动全量渲染与多场景返修速度。
- **整帧场景切片与全量等价门禁 A 遥测合并（`workbench/motion/director_stage.js`）**：
  - 新增 `DirectorStage.partitionSceneFrames(lines, totalDuration, fps)` 切分无缝无重叠的 `[startFrame, endFrame)` 区间，确保每帧归属与 `resolveTimeline()` 严格一致；
  - `createFrameAuditor().finalize()` 新增向后兼容字段 `beat_order` 与 `progress_bar_summary.visited_segment_indices`，新增 `DirectorStage.mergeFrameAudits(audits)` 将分场景遥测合并为单份规范 `kgxc-director-audit/1` 报告（精确还原跨场景 `max_consecutive_card_box`、分段进度条访问集合并集及全部 8 类违规数组），与单次全量渲染保持 100% 门禁 A 等价。
- **验证范围**：
  - 新增 `scripts/test_v8_tools.py::test_v8_3_incremental_scene_partition_audit_merge_and_cache_invalidation`（覆盖整帧切片、`mergeFrameAudits` 与单次审计 100% 一致性、源码块隔离以及真实无头 Chrome 3 场景“冷启动 → 仅改 1 场景命中 2/3 → 改共享变量全量失效”端到端回归 + `verify_delivery.py --strict-ppt-guard` 门禁 A 通过）。
  - 真实课程基准实测（取自《门店服务体验提升》第 06 集前 3 个完整真实场景 `sc01_hero_open / sc02_series_bridge / sc03_anxiety`，共 43.24s / 1,038 帧）：冷启动 3 路并行耗时 `32.36s`（约 32.1 fps 有效吞吐）；仅修改 `renderSc02` 后二次渲染自动命中 2/3 场景（775 帧无损复用、仅重渲 263 帧），总耗时降至 `15.33s`（较冷启动 3 路并行再提速 `2.11×`）。
  - 通过 `scripts/check_readme.py`、`tests/test_release_readme.py`、`scripts/test_v8_tools.py`、`scripts/test_v7_tools.py`、`tests/test_streamlined_v700.py`、`scripts/build_release.py` 构建与 `SHA256SUMS` 校验及线上下载哈希核验。

## 累进指标防覆盖、实景手持/递交道具互动与反快闪 PPT 开放画布：核心 8.2.0 · 2026-11-27

- **信息生命周期分级与累进留存原语（`visual_metaphors.js` / `director_stage.js` / `verify_delivery.py`）**：
  - 根因：此前实景诊断场景将多个并列得分率或连续失误点反复写在同一坐标槽位，后出现项直接覆盖前一项，破坏学员对比与工作记忆。
  - 升级：`VisualMetaphors` 新增 `drawKpiRail(ctx, items, pal, opts)`（支持纵向/横向紧凑多联指标轨，最新项高亮、前序项温和退阶并完整保留，返回 `unionRect` 供避让）与 `drawCumulativeStack(ctx, items, pal, opts)`（案例事件/证据链自上而下累进排开）；`DirectorStage.createFrameAuditor()` 新增 `recordMetricSlot(slotId, label, value, rect)` 与 `recordText(..., 'kpi' | 'evidence')` 同位覆写检测；`verify_delivery.py` 门禁 A 新增 `info_overwrite_violations` 硬拦截。
- **实景门店道具物理接地、手持插槽与锚定屏幕特写（`actors_v3_cute.js` / `visual_metaphors.js` / `director_stage.js`）**：
  - 根因：`draw3DPhoneProp` 原为封面与抽象舞台设计的全息悬浮道具，此前在实景门店中频繁无互动悬空摆放，且 `CourseActorsCute.paintExpressive` 未暴露实时手部坐标与手持道具插槽。
  - 升级：`CourseActorsCute` 新增 `VALID_HELD_PROPS`（`phone` / `qr_card` / `card`）强校验参数，绘制时直接握于前手并同步返回世界坐标 `bounds.frontHand / backHand`；`VisualMetaphors` 新增 `drawHandoverProp(ctx, fromHand, toHand, progress, opts)`（抛物线弧线递交）与 `drawScreenInset(ctx, anchorPt, boxRect, opts)`（从手持或桌面真机拉出引导线弹出实况选帧/电影效果/搜索/企微扫码特写窗），`draw3DPhoneProp` 新增可选 `opts.showOrbit / showShadow` 开关；`DirectorStage` 与 `verify_delivery.py` 新增 `recordProp()` 与 `floating_prop_violations` 硬拦截 `cinematic_store` 实景中的无互动悬空道具。
- **反快闪 PPT 开放画布拆解原语与高频翻页门禁（`visual_metaphors.js` / `director_stage.js` / `60-v8-cinematic-director-and-gates.md`）**：
  - 根因：部分多要点深度拆解段虽标记为 `kinetic_metaphor`，却仍用占屏大白框每 2–4 秒整卡翻页，导致阅读来不及且回潮为 PPT 观感。
  - 升级：`VisualMetaphors` 沉淀开放画布原语 `drawOpenChapterDots`、内置 `<= 210px` 安全限高的 `drawSculptureBar` 与短关键词累进浮标 `drawFloatingTag`；`DirectorStage` 与 `verify_delivery.py` 新增 `recordPanel()` 与 `rapid_card_flip_violations` 硬拦截 `kinetic_metaphor` / `data_sculpture` 内大面积卡片（≥ 28% 画布）连续 ≥ 3 次且单屏 `< 5s` 的快闪翻页；规范 `SKILL.md` 与 `60-v8-cinematic-director-and-gates.md` 同步补入三项 8.2.0 红线与 `drawStampBadge` 含前景色 `fg` 完整签名。
- **验证范围**：新增 `scripts/test_v8_tools.py::test_v8_2_cumulative_kpi_hand_props_and_anti_ppt_flip_gates` 覆盖全部新增 JS 引擎契约、手部锚点与手持道具、三类新门禁拦截与放行用例，并通过 `scripts/check_readme.py`、`tests/test_release_readme.py`、`scripts/test_v8_tools.py`、`scripts/test_v7_tools.py`、`tests/test_streamlined_v700.py`、`scripts/build_release.py` 构建与 `SHA256SUMS` 校验及线上下载哈希核验。

## 根治 Qwen3-TTS 克隆音色吞尾字、清畸形双标点与双窗口尾音防切检：核心 8.1.2 · 2026-11-27

- **根治 `mlx_audio` Qwen3-TTS 解码器句尾硬截断（`scripts/qwen3_tts.py`）**：
  - 根因定位：上游 `mlx_audio` 在 `speech_tokenizer.decode()` 中使用 `(audio_codes[..., 0] > 0).sum() * decode_upsample_rate` 计算有效音频长度，将 codebook-0 合法语音 token `0`（取值范围 `0..2047`）误判为 padding，导致每出现 1 个 `0` 就从句尾硬裁 `1920` 采样点（`80ms`）。由于 `didi` 参考音频编码固定含 1 个 `0`（`pipi` 为 0 个），叠加部分生成句内的 `0`，导致 `didi` 克隆旁白普遍出现句尾 80–240ms 被剪断、最后一个字没念完。
  - 修复方案：在 `qwen3_tts.py` 新增 `_patch_zero_token_decode(model)`，于 `load_model()` 后直接将 `speech_tokenizer.decode` 的有效长度统计修补为 `(audio_codes[..., 0] >= 0).sum()`，并在生成元数据 JSON 写入 `decode_zero_token_patch: true`；无需手改虚拟环境第三方包，重装或跨机均永久生效。
- **句尾标点规整、双窗口尾音防切检与坏缓存隔离（`scripts/tts_sync.py`）**：
  - 新增 `prepare_tts_text()`：先清理分句末尾的 `，,、：:；;—–-` 再补单终结句号（保留已有终结标点及引号内终结标点），消除向模型喂入 `，。`/`——。` 等畸形双标点。
  - 升级 `check_tail_energy()`：新增 `tail_30ms_db` 测量，将 `tail_80ms_db > -20.0 dB` 或 `tail_30ms_db > -24.0 dB` 均标为 `abrupt_cutoff_warning`；增量复用旧 WAV 前强制复检，拦截已截断缓存并扩展 4 组候选种子择优重配。
- **验证范围**：新增 `test_v8_tools.py::test_v812_tts_punctuation_and_zero_token_tail_guard` 单测并通过全量回归（`check_readme.py`、`test_release_readme.py`、`test_v8_tools.py`、`test_v7_tools.py`、`test_streamlined_v700.py`、`build_release.py`）；实测 4 条原吞字样本（`ep03_b036/b093/b058/b024`）同种子修复后末 30ms 能量由 `-14.6 ~ -34.9 dB` 降至 `-49.8 ~ -99.2 dB`，实听所有尾字清晰完整收尾。

## 逐字稿说人话、去标题连读衔接与零基础新人友好：核心 8.1.1 / 教学设计 2.1.2 · 2026-11-27

- **三项通用逐字稿写作与自查硬规范（`elearning-course-design 2.1.2` / `corporate-training-motion 8.1.1`）**：
  - **标题说人话（建议 ≤ 14 字）**：在 `skills/elearning-course-design/SKILL.md`、`references/script-authoring-quality.md`、`skills/corporate-training-motion/SKILL.md` 与 `references/59-streamlined-series-and-selfcheck.md` 统一规范课程、分集与小节标题必须简短自然、像真人在跟同事说话，杜绝“XX与XX：先XX再XX”这类书面拼词冒号长标题，便于画面章节过场页与底部融合胶囊进度条排版。
  - **去小标题连读无缝衔接**：明确视频中小节标题默认仅作画面过场页与底部进度条标签、不生硬照念，因此每两节交界处的口播正文必须自带自然口语承接过渡句；送审与交付前自查强制执行“隐藏全部小标题从头连读检验”，确保纯听口播完全连贯不跳题。
  - **零基础新人友好**：面向全员或包含新员工的课程，要求开篇 30–60 秒先用大白话讲清业务或工具本质及与日常工作的关系；首次出现业务缩写、系统名或内部行话坚持“先白话解释、再顺带简称”；讲红线、风控或繁琐规程前先用一句话讲透背后的业务道理（防什么风险、为何这样定），再给标准动作与禁区。
- **版本声明与主页同步**：同步更新 `VERSION`、`release.json`、`install.sh`、`workbench/workflow.py`、`workbench/motion/director_stage.js`、`README.md` 能力矩阵与版本更新及 `docs/index.html` 至 `8.1.1`（`elearning-course-design 2.1.2`）。
- **验证范围**：通过 `scripts/check_readme.py`、`tests/test_release_readme.py`、`scripts/test_v8_tools.py`、`scripts/test_v7_tools.py`、仓库安装与发布校验测试、`scripts/build_release.py` 构建与 `SHA256SUMS` 校验及本机工作区/全局安装副本同步验证；该套逐字稿规范已在真实课程《企业购 SMB 门店实战课》上下两篇逐字稿修订与人工确认中落地验证。

## 声画零抢跑、定机位总结板书与融合胶囊分段进度条：核心 8.1.0 · 2026-11-27

- **底部「融合进度胶囊」分段章节进度条（`visual_metaphors.js` / `director_stage.js` / `verify_delivery.py`）**：
  - 新增 `VisualMetaphors.drawSegmentedProgressBar(ctx, segments, t, pal, opts)`，默认采用 **方案 A「融合进度胶囊」（`style: 'inline_pill'`，高 `48px`、`y = 1032..1080`）**，按各章节真实音频时长比例分配段宽（含最小宽度保底），以已学柔蓝底、当前段主色描边加内部柔和渐变填充与底部蓝金推进边（绝不切字）、未学浅灰空胶囊三态呈现；单行无标点字幕独立上移至 `y = 988` 留足呼吸空间；封面第 0 帧、品牌片头与片尾自动隐藏进度条。
  - 新增 `DirectorStage.buildNavSegments(lines, chapterSpecs, totalDuration)` 直接由真实音频时间轴推导无缺口分段边界，新增 `auditor.recordProgressBar(navInfo)` 写入 `progress_bar_summary` 遥测；`verify_delivery.py` 门禁 A 硬拦截完整正片（`total_beats >= 12`）未接入分段进度条或未随时间轴正常切换分段的情况，杜绝退回单根总进度条。
- **声画零抢跑（实际起声点与句内词锚点）**：
  - `scripts/tts_sync.py` 通过 10ms RMS 窗口实测每条 WAV 的真实起声点 `speech_onset_sec / speech_start` 与发声结束点 `speech_end`，支持 `cue_words` 生成句内词锚点，并从 `speech_start` 对齐生成单行无标点 SRT 字幕。
  - `DirectorStage.resolveTimeline` 同步返回 `speechT / speechStart / speechEnd`，新增 `DS.phraseTime(beat, phrase, sceneStart)` 与 `auditor.recordReveal(id, targetAbsTime, visible)`；门禁 A 自动拦截对话气泡提前于 `speech_start` 或画面结论/条目提前于旁白词锚点超过 80ms（`premature_reveal_violations`）。
- **定机位总结板书与知识页停稳运镜**：
  - `DirectorStage` 新增 `DS.steadyCamera()` 与 `evalCamera` 的 `hold / holdUntil` 停稳区间，新增 `summary_board` 版式边界（占比 ≤ 22%，专用于一屏要点总结卡与讲义收尾页，定机位零晃动并靠逐项揭示推进）；`verify_delivery.py` 新增 `camera_sway_violations` 拦截总结卡晃动与知识页全程无停顿折返摇摆，并优化 16×16 宏块结构差使其精确放行定机位局部揭示、继续拦截微抖动假动态 PPT。
- **验证范围**：通过 `scripts/check_readme.py`、`tests/test_release_readme.py`、`scripts/test_v8_tools.py`（新增 `test_v8_1_speech_onset_anchors_hold_camera_and_sway_reveal_gates` 与 `test_v8_1_segmented_progress_bar_and_gate_a`）、`scripts/test_v7_tools.py`、仓库回归单测、`scripts/build_release.py` 构建与 `SHA256SUMS` 校验及隔离安装测试；并在真实课程《门店服务体验提升》第 01 节（6 段胶囊 / 116 句 / 9,173 帧 / 392.5s）与第 02 节（9 段胶囊对应购机七步全流程 / 118 句 / 10,094 帧 / 430.9s）完成全量 8.1.0 实渲、门禁 A（0 错误 0 警告，`progress_bar` 6/6 与 9/9 全段激活）及门禁 B 抽帧目视与 macOS 外部缩略图核验。

## 电影级导演引擎、强契约避让、自然口语发音分离与双验收硬门禁：核心 8.0.0 · 2026-11-26

- **新增共享电影级导演引擎（`workbench/motion/director_stage.js`）**：小样与完整系列正片统一共用 `DirectorStage` + `CourseActorsCute` + `VisualMetaphors` 三库架构，彻底消除“小样电影级、正片退化成白框模板分发器”的问题。提供 `resolveTimeline(lines, t)`（`sceneT` 跨 Beat 连续推进、`beatT` 驱动本句新变化，杜绝动画归零重播）、`evalCamera(keyframes, sceneT, t)`（多关键帧推拉摇移与微震运镜）及 `createFrameAuditor()`（逐帧采集人物接地步态、文字与人物/字幕区碰撞、PPT 框体占比和场景机位轨迹并输出 `render_audit.json`）；新增唯一权威规范 [`60-v8-cinematic-director-and-gates.md`](../skills/corporate-training-motion/references/60-v8-cinematic-director-and-gates.md) 并同步更新 `SKILL.md`、`agents/openai.yaml`、`48-situational-acting.md` 与 `59-streamlined-series-and-selfcheck.md`。
- **人物引擎强契约与智能避让原语（`actors_v3_cute.js` / `visual_metaphors.js`）**：`CourseActorsCute` 新增 `validatePaintState`（传入 `walkPhase/strideAmp` 或非法 `mood/gesture` 直接抛错阻断无接地滑行）与 `getActorBounds`（`paint()` / `paintExpressive()` 直接返回 `headRect/bodyRect/exclusionRect`），补齐 `anxious/sad/shy/sweat/worried` 与 `explain/present/worry/reject` 规范枚举；`VisualMetaphors` 新增 `drawSmartSpeakerBubble` 与 `placeAvoidingActors`，并对 `drawSpeedLines` 校验归一化 `progress ∈ [0, 1]` 拦截像素坐标误传。
- **配音严苛校验、口语发音分离与实战沉淀（`scripts/tts_sync.py`）**：`--strict-beats` 拦截机械拆句克隆相同场景/参数、旁白误挂对话气泡以及气泡文案与当前口播错位；新增 `normalize_spoken_text()` 与逐句 `tts_text` 覆写（默认将口播中的 `WOW` 读作“哇哦”、将章节 `第 01–09 节` 读作“第一–九节”不读前导 0，同时字幕与画面保持规范写法，修改发音自动刷新缓存）；沉淀同场景子幕非重叠交接、左边缘气泡 `safeBounds.minX ≥ 100`、曲线轴标净底衬、星芒避字、品牌片尾末段 `0.35s` 软淡出及发音回改 `-c:v copy` 无损热替换音轨实践。
- **双验收硬门禁（`scripts/verify_delivery.py`）**：新增 `--render-audit` 硬门禁，配合 16×16 宏块结构差防微抖作弊与相邻 Beat 画面像素回弹重播检测，零容忍拦截走路飘移、文字压人物/压字幕安全区、同场景 `sceneT` 回退重播、PPT 框体 > 25% 或连续 > 2 句及动态场景静态机位；同时强制门禁 B 对最终编码 MP4 抽取迈步、气泡/弹幕、数据页与首尾帧进行实际目视核验。
- **验证范围**：通过 `scripts/check_readme.py`、`tests/test_release_readme.py`、新增 `scripts/test_v8_tools.py`（含 JS 引擎强契约/避让/审计、`tts_sync` 克隆拦截/口语发音规整/`tts_text` 覆写、`verify_delivery` 重播与 `render_audit` 硬拦截）、`scripts/test_v7_tools.py`、仓库全量回归单测、`scripts/build_release.py` 构建与 `SHA256SUMS` 校验；并在真实课程《门店服务体验提升》第 01 节（116 条短句 / 9,231 帧 / 394.9 秒）完成全量 8.0 实渲、门禁 A（0 错误 0 警告：`floating_walk=0`、`text_actor_overlap=0`、`scene_replay=0`、`card_box_ratio=0.0%`、`tail_150ms=-23.86 dB`）、门禁 B 多关键帧目检以及“哇哦”与“第一节/第二节”局部无损音频热替换实测。

## 纯净 Skill 化、移除 DSH 插件并打通纯对话原件覆盖确认：核心 7.3.0 · 2026-11-26

- **移除仓库中的 DSH 桌面插件与构建分发链**：删除 `plugin/`、`plugin.json`、`.codex-plugin/`、`.agents/`、`.mcp.json`、`mcp.json`、`cordis.patch.yml`、`package.json`、`安装制课插件.command`、`scripts/build_plugin.py`、`scripts/install_plugin.py`、`scripts/check_codex_plugin.py`、`scripts/build_native_client.py`、`docs/PLUGIN.md` 及仅依赖 DSH 插件的测试；主分支及后续发布仅提供纯正跨平台 Agent Skill（`corporate-training-motion 7.3.0` + `elearning-course-design 2.1.1`），并在 [`ARCHIVE.md`](ARCHIVE.md#历史-dsh-桌面插件安装备份已停用仅作历史存档) 保留唯一的 `v7.2.0` 历史插件安装包备份入口。
- **修复 7.0.0 遗留的原件覆盖确认阻塞（`source_coverage.py` / `workflow.py`）**：解除 `SourceCoverage.confirm()` 仅接受 `dsh-user-click` / `codex-user-click` 的旧锁，新增 `user-chat-confirmation` 与 `structured-question-confirmation` 确认角色及 `workflow.py source-coverage COURSE --save / --confirm` CLI 命令；保持当前原件、逐字稿与报告的 SHA-256 绑定以及拒绝 `producer/assistant/ai/qa-operator` 代确认的安全边界。
- **清除 Skill 内部 DSH 专属路径**：移除 `backend.py` 与 `ai_review.py` 中基于 `preferred_workbench == 'dsh'` 的强制拦截和旧盲审自动开启开关，统一 `SKILL.md`、`studio.py`、`stage_confirmation.py` 及 `elearning-course-design` 规范中的宿主无关结构化提问与确认口径。
- **验证范围**：通过 `scripts/check_readme.py`、`tests/test_release_readme.py`（16 项）、`tests/test_source_coverage.py`、`tests/test_source_coverage_gate.py`、`tests/test_streamlined_v700.py`、`tests/test_blind_review.py`、`tests/test_stage_confirmation.py`、`tests/test_studio.py`（89 项）、`tests/test_install.py`（7 项）、`scripts/test_v7_tools.py`（3 项）、`scripts/build_release.py` 构建与 `SHA256SUMS` 校验及本机隔离安装同步。

## 情绪化多档步速物理、全屏 3 层视差门店与无白框电影级动效：插件 0.12.0 / 核心 7.2.0 · 2026-11-26

- **情绪化多档步速物理与微表演（`workbench/motion/actors_v3_cute.js`）**：在 `CourseActorsCute` 中新增 `GAIT_PRESETS`、`computeMoodWalk(fromX, toX, t, startT, mode, scale)` 与 `paintExpressive(ctx, cfg, st, images, extraLeanRad)`，支持 `stroll`（闲逛 `145px/s`）、`brisk`（轻快迎宾 `265px/s`）、`rush`（急匆匆冲入 `470px/s` + `+9.5°` 前倾与急停刹车回摆）和 `cold_exit`（冷脸转身快撤 `310px/s`），所有档位均基于世界坐标零滑步落地步态计算，自动按距离与情绪速度推算步行时长与身体前倾。
- **全屏 3 层视差 Apple 授权门店与开放画布动效（`workbench/motion/visual_metaphors.js`）**：新增 `drawCinematicAppleStore`（0.22× 远景玻璃幕墙/MagSafe 与 AirPods 配件墙/旗舰灯箱/陶瓷绿植、0.4× 顶棚线性 LED 柔光锥、0.62× 透视暖橡木体验桌与斜立样机）与 `drawAmbientBackdrop`（柔和景深光晕无框底景），同步更新 `SKILL.md` 明确非门店认知/数据段优先使用光轨、曲线、数据雕塑与星环，杜绝“大白框装字”PPT 感。
- **合入 7.1.1 既有升级并正式打包发布**：本版正式打包发布 7.1.1 以来全部更新（含 `draw3DPhoneProp` 真 3D iPhone 18 Pro、`web_asset_search.py` 开放许可素材检索 CLI、5 幕连续运镜宣传片 v4）与 7.2.0 新增的门店纵深及情绪步速物理；统一 `VERSION`、`release.json`、`install.sh`、`workbench/workflow.py`、`README.md` 与 `docs/index.html` 至 `7.2.0` / 插件 `0.12.0`。
- **验证范围**：通过 `scripts/check_readme.py`、`tests/test_release_readme.py`、`scripts/test_v7_tools.py`、`scripts/build_release.py`、`scripts/build_plugin.py` 打包及完整字节 SHA-256 核对；在真实《门店服务体验提升》课程的 3 支 v7.2 样片中完成 `verify_delivery.py --strict-ppt-guard --require-attached-pic` 零报错零滞留验收与关键帧视觉复核（DSH 原生桌面实机点击继续单独跟踪）。

## 5 幕连续运镜动效引擎、真 3D iPhone 18 Pro 与联网素材检索：插件 0.11.1 / 核心 7.1.1 · 2026-11-26

- **底层动效与运镜基元升级（`workbench/motion/visual_metaphors.js`）**：补入绝对时间快节奏缓动曲线（`easeOutExpo`、`easeOutQuint`、`easeInOutQuart`、`easeOutBack`、`spring`、`win`）、虚拟相机变换层 `withCamera`、视差工作室底景 `drawStudioBackdrop`、多层扁平门店景深 `drawRetailStoreBackdrop`、**F 型视觉扫读热区追踪 `drawFScanOverlay`**，以及基于 `workbench/device_models.py` 官方尺寸比例（`71.9 × 150.0 × 8.75 mm`）与冰川蓝配色构建的**真 3D 多边形透视投影 `iPhone 18 Pro`（`draw3DPhoneProp`）**，消除大侧角 2D 镜头畸变。
- **新增联网检索开放许可素材 CLI（`scripts/web_asset_search.py`）**：零外部依赖聚合 Openverse 与 Wikimedia Commons 开放许可无水印图库，通过 `fetch` 缓存到课程 `project/assets/web/` 并自动维护含 `sha256`、来源页、许可与署名的 `manifest.json`；同步修订 `SKILL.md` 与 `references/34-content-driven-assets.md` 明确使用边界（人物仍统一用 `CourseActorsCute`，Apple 授权店课程禁入竞品标志）。
- **全新 5 幕连续运镜宣传片（68.72 秒）**：彻底放弃旧 16 页标题条分镜，重构为全幅连续运动画面，含激光斜劈公文墙露出门店实景、X 光扫描线将实景实时转为代码坐标线框、左旋 `-7.5°` 5 列穿插高速轮播动效墙、全幅 F 型扫读激光热区、全屏上下高速画布轮播、对角分屏双声道声场、五端交付逐项踩点实演及 NLE 多轨单秒热替换；通过 `verify_delivery.py --strict-ppt-guard` 零错误零警告验收。
- **验证范围**：通过 `scripts/check_readme.py`、`tests/test_release_readme.py`（16 项）、`scripts/test_v7_tools.py`（3 项）及 `build_release.py` + `build_plugin.py` 打包校验。

## 无界面对话工作流、CourseActorsCute 可爱人物与公共交付工具：插件 0.11.0 / 核心 7.1.0 · 2026-11-26

- **全面切换无界面对话制课流**：移除冗余浏览器表单页 `workbench/static/design.html` 与网页时间轴编辑器 `workbench/static/index.html`，保留本地无头合成页 `/renderer.html` 与 Playwright 导出引擎。全流程（资料读取、结构确认、逐字稿定稿、母版三选一、成片交付与局部返修）直接在 AI 对话中完成。
- **公共质检与音画对齐脚本（`scripts/`）**：新增公共脚本 `tts_sync.py`（支持 16/24/32-bit WAV，兼容 `Qwen3-TTS` 24-bit 输出的精确时长探测与尾音能量检查，修复 `wave` 模块 24-bit 读取 `ValueError`）与 `verify_delivery.py`（自动校验分辨率、帧率、音频采样率、字幕零标点单行格式、帧 0 封面 MAE 与 `attached_pic` 嵌入、尾帧黑帧）；同步新增 `motion_gallery.py`（基于 PIL 合成演示图，不依赖已删除的静态 PNG 人物原图）。
- **全面统一 `CourseActorsCute` 3.3 头身可爱矢量人物引擎**：`workbench/motion/actors_v3_cute.js`（`window.CourseActorsCute`）取代过往整张静态 PNG 人物及旧版 `acting.js`，按 `roles.json`（`kgxc-character-roles/2`）区分讲师、员工制服（`brandRed`/`mintTeal` 主题）与便装顾客，新增 `hairStyle` 与 `stage` 动态分层支持。
- **GitHub 主页清理、全新 v7.1.0 宣传片与历史版本独立归档页**：主仓库 [README.md](../README.md) 与 [GitHub Pages 主页](index.html) 全面呈现 `elearning-course-design` + `corporate-training-motion` 双引擎全链路能力矩阵与“一句话发给 AI 自动安装”引导；全新制作发布由 Antigravity 调用本 Skill 实渲产出的 71.74 秒全面介绍宣传片（`Qwen3-TTS` `didi`/`pipi` 双人对话 + `teaching-native-v1` 原库音效 + `CourseActorsCute` + 16 套明亮浅色板）及 3 张全链路/角色/色板展示图；全部历史版本演示、旧截图与 17 支老样片统一移入独立归档页 [ARCHIVE.md](ARCHIVE.md) 与 [archive.html](archive.html)。
- **测试与验证范围**：完成发行仓全部 567 项 Python 自动化测试（567 ran, 3 skipped, 0 failures/0 errors），修复模型路由与测试基线以对齐 `codex-chatgpt / gpt-6.1-sol` 与 `CourseActorsCute`；完成 `verify_delivery.py` 对新宣传片全项校验与逐帧人工/脚本复核；DSH 插件桌面实机点击继续单独跟踪。

## 精简系列课工作流、16 套明亮浅色板与自查验收：插件 0.10.0 / 核心 7.0.0 · 2026-11-24

- **多集系列课统一批次与母版三选一**：新增 [7.0.0 精简高效工作流规范](../skills/corporate-training-motion/references/59-streamlined-series-and-selfcheck.md)。含多支视频及讲义精要、章节测验题库、A4 可打印手写作业的系列课按统一批次推进；`workbench/storyboard.py` 新增 `template_masters` 与 `segments[].template_id` 校验，每类内容母版提供 3 套实质不同方案供用户定调，定调后各段输出 1 套最优完整镜头方案。未启用母版的历史工程保持逐段三备选兼容。
- **16 套精选明亮通透浅色画布色板**：`workbench/course-palettes.json` 扩展至 16 套 `random_eligible: true` 的明亮、高对比（WCAG ≥ 4.5）、无绿色浅色系色板（晴雪银红、温瓷白靛蓝、冰川白海蓝朱砂等），2 套深色色板标记为 `random_eligible: false`；`workbench/course_palette.py` 默认随机池仅抽取 `random_eligible` 色板，用户明确指定深色时仍可启用。
- **代码化自由动画表现**：在坚持纯代码驱动（不调用外部 AI 生图、不用静态 PNG 人物贴图、产品范围仍限定 Apple）的前提下，鼓励按教学情境运用微表情、路径形变、程序化描边、分屏带练、情绪与进度仪表及代码化 Blender 道具提升表现力，保留 6.9.8 教学动效库全部能力。
- **产出前实质自查验收（Self-Check Gate）与最小范围局部回改**：取消强制多轮盲审子 Agent 与形式化监督侦探，整合为制作端交付前实质自查清单；`workbench/workflow.py` 仅在历史工程存在 `ai-review.json` 时启用旧版盲审/合同门禁，新课在 Antigravity / Codex / WorkBuddy 等独立宿主直接流畅运行。成片后回改逐字稿或大纲仅局部重做受影响片段、配音、画面与字幕；过程文件默认保留，绝不自动删除。
- **本地 Qwen3-TTS `doctor` 检测增强**：`scripts/kgxc_course.py` 支持识别本地 `voice.json` 中已配置的 `model_paths[mode]` 及克隆参考音与文本就绪状态。
- **验证范围**：本版已通过 README 结构检查、7.0.0 新增单测（色板精选池、母版分镜校验、工作流自查兼容与本地语音诊断）、核心回归测试、Skill 包与插件包构建校验及完整 SHA-256 核对；原生 DSH 桌面应用内重启与真实课程人工审阅另行记录。

## 教学动效与新版宣传片：插件 0.9.9 / 核心 6.9.8

- 新增可选择的教学动效参数，关键动作先建立焦点、再移动、最后停稳；未选择的历史课保持原轨迹。
- 发布介绍加入 F 型扫读与迪士尼动画准则的实际用法；新片用虚构数据迁移做前后对照，旧 17 支历史演示不替换。
- 清理首屏重复内容、旧下载与更新说明，补齐 GitHub Pages 与稳定版入口。原安装包和校验文件保留。

## 教学画面与渐进式工作台：插件 0.9.8 / 核心 6.9.7

- 文字主导的镜头优先呈现动作、条件和例外；关键操作用分镜调度、预备动作和节奏讲清状态变化，不增加审批节点。
- 默认显示当前阶段、可用小样与需处理的阻碍；其他阶段、历史与诊断按需展开。右侧原生问答仍是唯一确认入口。
- 修正工作台返回的核心版本号，避免和安装包的声明不一致。发布验证覆盖 Chromium 工作台与安装包校验，原生 macOS 安装单独验证。

## 更新与重启提示：插件 0.9.7 / 核心 6.9.6

- 下载后提示保存工作；立即或稍后重启可选，退出受阻时保留下载。

## 修复侧栏收起后的顶栏重叠：插件 0.9.6 / 核心 6.9.5

- 顶栏根据宿主提供的安全空间排版，不覆盖窗口按钮。

## 顶栏品牌标识：插件 0.9.5 / 核心 6.9.4

- 工作台顶栏改用酷果星创原版 Logo，保留拖窗区与检查更新。

## 制课提速、应用内更新与顶栏拖窗：插件 0.9.4 / 核心 6.9.3

- 已确认逐字稿的配音与分镜准备并行，小样提前验证实际编码接缝；画面主体锁定后，单独处理花字与音效。
- 按依赖与现有证据控制返工范围；保留完整解码和最终验收，整片逐帧像素比较用于具体诊断，不作为无条件重复工作。

- macOS 顶栏空白可拖窗，检查更新、下拉框及其他按钮继续可点。
- 应用内下载、校验和正常退出后安装，GitHub 限流有官方备用查询。
- 保留课程隔离、原有确认节点及小样打包优化。

## 工作台右上角检查更新：插件 0.9.3 / 核心 6.9.2

- 工作台顶部右上角可手动检查 GitHub 稳定版；无需打开课程，不自动安装。课程设置里的重复入口已移除，保留插件详情页入口。
- 切换课程不改绑正在制作的会话；只读检查与实际开工分开，复用同一视频的解码结果，小样保留 MP4、字幕及验收记录，不再打整课工程包。
- 修复附件探针 PNG，保留讲稿、小样与成片的原有确认。

## 更新提醒修复：插件 0.9.1 / 核心 6.9.1

- 工作台保持打开时也会重新检查稳定 Release；成功结果缓存 15 分钟，无法连接时约 2 分钟后重试。
- 课程设置中提供「立即检查更新」，可跳过缓存。只有对应的插件安装包已经上传的较新稳定版本才提醒；不自动安装。
- 这次仅调整更新提醒及对应发布版本，不改变制作流程或模型选择。[验证边界](verification-release-v6.9.1.md)。

## 课程工作台与稳定更新提醒试验：插件 0.9.0 / 核心 6.9.0 · 2026-11-13

- 新课入口可上传资料或描述课程，准备生成可编辑大纲的原生对话草稿，保留已有输入，不替用户发送。
- 逐字稿、三段有声小样和成片共用右侧问答。只有真实当前问答出现才提示用户确认；版本、对照和需要的听审范围随真实答复记录。左侧优先展示作品和下一步，确认历史按需展开。
- 将整课拆成画面与配音、后期与成片两个视图，不增加确认关口。资料页显示逐文件状态、证据、未使用原因及当前视频定位；没有证据不标已出镜。
- 稳定频道更新提醒只通知，不自动安装。发布试验不代表桌面端已完成整课制作及验收。[验证边界](verification-release-v6.9.0.md)。

## DSH 对话入口与原生模型 · 2026-11-12（插件 0.9.0-rc.3 / 核心 6.9.0-rc.3）

- 将 AI 对话开关移至始终可见的顶部工具栏，支持收起后恢复、刷新状态恢复与窄窗操作。
- 制作、独立审阅和监督使用当前会话实际选择的模型路由，移除个人 Codex 供应商/模型硬限制；仍核对同次任务路由一致性，禁止静默切换。
- 新增浏览器 UI 回归与非 Codex 原生模型路由测试。浏览器测试不等同同事 DSH 桌面实装验证；旧版本附件保留，新版本单独打包。

## 整课质量基线 · 2026-11-12（制作指引更新）

- 从最近上下篇课程的实际返修中提炼内容分区导航及每区独立进度、关系整合、表现形式去重复、音画语义同步和字体布局验收。
- 花字/音效在分镜规划，主体完成后分层制作与复核；正文、字幕、花字和导航分别留区，不靠增加小字和装饰补信息。
- 保留封面、品牌片头、已确认音轨与名称；局部修改核对最终编码和共用对象，技术证据不冒称连续听审。
- 公共 Skill 尊重宿主当前原生模型；个人供应商/模型偏好不成为共享要求。
- 这是制作指引和验收基线更新，不宣称新增自动视觉识别，也不自动重做历史课程。

## 片头等待范围澄清 · 2026-11-10（文档维护）

- 只要求缩短标题出现后到开讲之间的等待时，保留原品牌动画、标题显现与落定过程，只缩尾部多余定格；停留秒数不作为整片头总时长。
- 制作前分别记录动画、标题、定格与开讲边界，编码后与原片头对照，重算相关字幕、章节、进度和音效。
- 明确现有时长检查不能自动证明动画保留。此次只更新说明和源码文件清单，不更改功能版本或替换既有Release附件。

## 编号与片头校验预览：插件 0.9.0-rc.2 / 核心 6.9.0-rc.2 · 2026-11-10

- 新增 `ordered_reveals`，具体段落、句子区间与显式出现次数绑定每行真实词时；重复过渡词、比例估时、首次模糊命中、时间排序和max钳制拒绝。
- 校验编号连续、旁白进入顺序、纵/横布局、前行保留及音效引用同步；同时整页与逐条出现分别检查。最终编码按实际主流的前/触发/稳定帧测量指定区域存在性，明确不是OCR或连续看听。
- 新增每课 `introPolicy` 和 `intro-check`，包含整个包装、标题静止及正文等待，保存真实选择来源；不把某课秒数做全局默认。缩短后核对字幕、chapterTable、音频/语速、SFX和总显示轴的当前依赖。
- `reveal-check / intro-check` 可一次输入相关多篇；正式执行聚合接入两项检查，现有工作台初始化和配置保留新字段。
- 解码取证关闭输入格式变化时的过滤器重初始化，避免拼接流元数据变动重置帧号。原模型、费用来源、一次盲审、过程保留和正式交付门禁不变。
- [验证范围与限制](verification-release-v6.9.0-rc.2.md)。此版不表示业务课程已经验收，也不更新任何活动课程或运行中插件。

## 执行链预览：插件 0.9.0-rc.1 / 核心 6.9.0-rc.1 · 2026-11-10

- 主合同新增稳定来源要求、阶段适用、派工/结果和当前证据依赖；删除、降级、空实现、旧证据及异常检查默认拒绝。
- 标准/恢复/定制入口共用release_gate；候选与正式引用分开，复制前后重算SHA，实际Finder回读后才写正式交付状态。
- 增加结构去重复、逐事件原句/次数/语义锚点、专门强调、阅读连续曝光、原库音效真实信号及显示时轴章节进度检查。
- 首帧封面默认一帧；独立完成音轨后封装并比较AAC包，排除attached_pic主流误计；未听审不声称结尾或听感通过。
- 预检真实通道与附件能力；完整发送白名单扫描隐蔽制作历史，精确解码帧号，不以重开/换哈希重置盲审和累计。
- 此为候选发布，系统权限隔离与真实连续视听仍独立保留卡点；软件测试范围及安装/运行状态见[验证说明](verification-release-v6.9.0-rc.1.md)。

## 正式发布：插件 0.8.24 / 核心 6.8.2 · 2026-11-09

- 原库音效、重点强调、语义动作、正文原版Logo、分节导航和品牌R5/R8头尾进入同一 `production-contract.json`；恢复交接读取合同，派工传递实际要求、实现位置与待补证据，正式登记核对当前文档及视频，缺项只保留候选。
- 花字接受marker、focus、underline等实现，逐项对应原句、用途、对象、帧与稳定阅读窗口；语义动作按起态、过程、结果与实际连续片段核对，透明度变化或动作次数不冒称教学演示。
- 酷果正文默认固定右上原Logo，仅本课明确选择允许改变位置或显隐；其他企业沿用自己的品牌。R5/R8保留，问候和末句优先当前已确认稿与录音，不自动按旧示例重录、重复添加。
- 中段小样明确延期特征与补验范围；整课不能缺适用品牌、导航、Logo及已启用项。机器结构与证据绑定、实际视听、用户认可分别记录，未验证不填通过。
- 保持每阶段当前选定方案一次盲审、一次汇总固定问题、集中修复与定向验收，不新增模型评审轮次，不重置历史及累计用量。
- 重要业务图示的对象、节点与关系在设计和派工时说明，并配可辨认的正文文字标签；显式 `diagram_labels` 绑定图示、标签、含义与共同可见窗。已登记的绑定核对实际非空正文text节点，拒绝字幕/页眉/导航替代；不按装饰数量推断缺字，不宣称程序证明语义。
- 正常改选分镜仅在原制作偏好绑定仍有效时，续接新已选方案的绑定；原绑定已经过期时继续阻断，不通过改选掩盖待核对状态。
- 编码/解码成功但六项合同未就绪时，内部技术任务保留 `complete` 与 `registration_status=held`，说明“制作候选已生成，待核验，未登记”，候选供作者检查；不提前归档旧成功导出、改变正式引用、登记阶段或桌面交付。合同就绪后沿原流程登记，编码失败与其他错误仍失败，不新增盲审。
- 本版将此前本地六项制作合同正式纳入发布。构建、安装和公开下载分别记录实际结果，见[本版发布验证](verification-release-v6.8.2.md)。结构检查不证明教学、美观或完整连续看听，真实课程仍按当前媒体核验。

## 正式发布：插件 0.8.23 / 核心 6.8.1 · 2026-11-09

- 汇总此前未发布的 0.7.0–0.8.23 完善，保留以下逐版开发历史及验证链接；旧正式版本与 6.5.0 草稿保留。
- 当前方案一次独立学员盲审，问题一次冻结、集中修复、固定清单定向验收；修改哈希、重开或无限次数均不重置盲审。审阅仅针对已选方案。
- 写稿质量前置：岗位场景、动作与依据、示范和练习反馈、自然口语及信息增量自检，保留酷果正文开场问候。
- 原件覆盖、取舍与新增依据、关键条件和例外逐项对照；真实人工确认绑定当前原件/讲稿/报告，变化即失效，模型没有代确认入口。
- 阻止 QA 模拟上下文冒充真实用户改选方案或重置盲审周期；原人工改选、历史及累计规则保持。
- 修复个人偏好建议被一律当作关键问题阻断的实现缺口：明确 advisory 保留为建议，缺省与关键问题仍阻断；拒绝未知严重性。
- 统一主页、插件说明、版本与下载入口；核查公开源码及两个发行包边界。测试、构建、隔离安装及公开下载核对的实际结果见[本版发布验证](verification-release-v6.8.1.md)。本次不运行真实课程、不调用外部模型、不替换运行中的本机安装。

## 本地开发 0.8.23 / 核心 6.8.1

- 新增按原件业务要点计算的覆盖对照，逐项解释舍弃和写稿新增的理由与依据，关键项单列；无来源或读取不足不伪造100%。
- 人工对照确认绑定当前原件、稿件和报告，可与原逐字稿确认一次提交；旧确认保留，内容变化后当前状态待核对。模型工具无确认动作。
- 对照按钮有真实工具范围约束和持久自动审阅抑制，只读来源/稿件和保存对照，不改稿、不出片、不重开盲审。
- 本轮仅合成夹具、插件构建及安装验证，真实课程状态不在本次验证范围。[验证范围](verification-plugin-v0.8.23.md)。

## 本地开发 0.8.22 / 核心 6.8.0

- 每阶段当前选定方案仅一次独立盲审；冻结问题清单后集中修复与定向验收，修改哈希、升级、重开和次数不限均不重置盲审。
- 只审已选方案；未选备选、未来阶段和个人审美建议不扩大当前阻断范围。保留当前证据、未解决问题、历史与累计预算。
- 教学输入对应真实任务、动作与依据、案例和反馈；写稿先检查自然口语、信息增量、无作用重复与酷果开场品牌问候。
- 本轮只做插件及合成夹具验证，不启动真实课程制作验证；公共版本不变。[验证范围](verification-plugin-v0.8.22.md)。

## 本地开发 0.8.21 / 核心 6.7.16

正常历史终态回证支持已经实际结束的Codex app-server原生turn/end错误，保留failed/error与原错误，不改为aborted或成功。既有暂停、身份/操作、单一最新事实、序列/调用及时间与事件哈希检查保持。普通失败、工具错误与缺少终态仍阻止设置修改，历史报告与用量保留。

[验证范围](verification-plugin-v0.8.21.md)。20版及旧安装包保留，当前安装与课程质量分别核验。

## 本地开发 0.8.20 / 核心 6.7.15

独立审阅及监督报告由宿主依据实际冻结调用和原生输入附加缺省版本绑定；已提供的空值/错误字段仍拒绝，真实版本变化继续由后端阻断。模型原始输出与宿主封装独立保存，不追认历史失败，不重置用量或改通道。

[实施与验证状态](verification-plugin-v0.8.20.md)。本地源码已完成离线回归；实际安装及课程完成不得据此预报。

## 本地开发 0.8.19 / 核心 6.7.14

按用户真实指令提供仅本课的配音免人工审批分工，继续记录自动技术核查与未执行连续听审，既有内容/视觉门槛及关键未知不被取消。分镜盲审保留有界、类型明确的阅读窗口；协议字节变化使旧AI报告失效，既有同稿人工确认按原绑定保留。

[验证范围](verification-plugin-v0.8.19.md)。公共发布状态单列，不预报安装或课程完成。

## 本地修复：DSH 插件 0.8.18 · 核心6.7.13 · 2026-11-08

- 从严格绑定的原生制作派发识别当前任务和阶段，避免旧pilot阶段及旧保存失败显示为当前状态。
- 历史失败不删除，实际成功须匹配候选、目标正文和较新revision才标记superseded_by；默认折叠历史，长错误可读。
- AI审阅后端、盲审边界、计费通道和用户听审不变。打包清单中教学设计版本对齐既有2.0.4源文，内容未改。[验证范围](verification-plugin-v0.8.18.md)。仅本地开发。

## 本地修复：DSH 插件 0.8.17 · 核心6.7.12 · 2026-11-08

- 可恢复错误的failure阶段不等于原生任务终止，缺真实终态证据继续阻止切换职责。
- 已核实中止的历史任务经正常failure事件追加回证，旧事件、报告、调用和用量保持；不把旧失败改成成功。
- 沿用用户听审分工及原一次确认，不新增通道、审批或清理。[验证范围](verification-plugin-v0.8.17.md)。仅本地更新。

## 本地更新：DSH 插件 0.8.16 · 核心6.7.11 · 2026-11-08

- 当前课经真实用户选择，可分工为AI审文字与画面、用户听音轨；记录原话来源，保持原模型通道。
- 用户听审声明与当前全部媒体SHA和完整范围绑定，复用原小样/全片确认，不另设审批。模式选择不代记实际听审。
- 非音频的内容、视觉和技术关键项未知继续阻断，保留AI能力、原始报告、失败与累计记录；默认模式行为保持。[验证范围](verification-plugin-v0.8.16.md)。本次为本地开发更新，公共下载不变。

## 本地修复：DSH 插件 0.8.15 · 核心6.7.10 · 2026-11-08

- 补齐原生写入工具请求的目标路径投影；按实际参数及受限补丁头提供请求范围，不转发正文或把请求当作文件系统认证。
- 监督端保留受支持的结构化基线匹配、版本、备份数量与输出目录实际值，核心清洗契约同步接收，避免两层过滤只留下类型而丢掉核对结果。
- 执行监督仍因关键证据不足而阻断；原暂停与失败记录保留，必须通过后续实际核验处理，不追认旧调用。[验证范围](verification-plugin-v0.8.15.md)。

## 本地修复：DSH 插件 0.8.14 · 核心仍6.7.9 · 2026-11-08

- 普通进展合批监督，完整事实逐条持久化；关键原生写入前后仍同步等待，失败、插话及生命周期检查保持。真实元数据顺序回放核对触发次数，不将减少次数等同实际用量或耗时收益。
- 通过SDK真实repeat-tool-reminder生成点和原调用链核验程序提醒，保留进模型及原生pending claim；真人、伪造、外来和已消费重插仍拒绝。
- 仅插件执行层变更，核心6.7.9、四阶段盲审、来源核验、CAS和确认不变。[验证范围](verification-plugin-v0.8.14.md)。

## 本地修复：DSH 插件 0.8.13 · 核心6.7.9 · 2026-11-08

- 执行监督原先只有通用工具标签和退出码，无法核实实际读取及核对任务；补充经过白名单筛选的路径、简单脚本参数、结果断言和哈希。
- 任意正文、复杂shell与自由输出不直接传入；明确区分工具回证和独立实核，保留无法验证状态及历史阻断。
- 插件投影与核心typed清洗共同保留执行元数据，不改学员隔离、CAS、确认或模型通道；边界文件变化按既有规则重验。[验证范围](verification-plugin-v0.8.13.md)。

## 本地修复：DSH 插件 0.8.12 · 核心6.7.8 · 2026-11-08

- 分镜成品投影保留导航标题/目录安全结构化帧窗和已有显示状态，避免将成品中已有信息整体过滤后误报缺失。
- 专门字段/类型白名单继续排除来源、资源路径、目标答案、制作历史与自由timing_budget，不补造覆盖范围或退场规则。其余阶段输入与质量验证/CAS不变。
- 核心边界文件变化按既有策略失效与重验，不绕过边界兼容校验；原正文与同稿真实确认保留。配套源码/主页/包与本机Skill同步。[验证范围](verification-plugin-v0.8.12.md)。

## 本地修复：DSH 插件 0.8.11 · 核心仍6.7.7 · 2026-11-08

- 实际repair事务失败时先登记repair_error，再把原异常交现有failed终结逻辑；不因retry标志重新审阅同一未改成果。失败登记自身报错只附注，不覆盖原错误。
- 提示列明既有storyboard顶层与segment保护字段，局部修订必须服从原导航/时长/风格，不通过搬字段改变规则；守护/CAS本身不变。
- 原学员、制作核验、监督、提案、累计和未知用量均保留，正常实际修改仍进入全新审阅。[验证范围](verification-plugin-v0.8.11.md)。

## 本地修复：DSH 插件 0.8.10 · 核心仍6.7.7 · 2026-11-08

- stdout/stderr在接收data事件前启用UTF-8流解码，避免每个Buffer单独转换时将跨块汉字写成替换字符；不改原件或把坏输入上的旧报告改为有效。
- 真实callReview/callTool子进程复现旧实现3项中文损坏，修后Unicode完整SHA、错误截断、大小、超时及取消检查通过；保留原控制边界。
- 核心6.7.7、原模型通道、工作/只读QA隔离和所有历史保持。[验证范围](verification-plugin-v0.8.10.md)。

## 本地修复：DSH 插件 0.8.9 · 核心仍6.7.7 · 2026-11-08

- 同一原制作agent在普通工作、零工具只读QA及后台任务之间切换时，在实际原生prepare边界验证完整技能清单及其刷新。
- 未产生新目录的分支只从当前可信registry、真实工作目录与有效显示策略派生本轮投影，使用新ID并明确审计，不写回持久历史。
- 预存job通知也须证明真实调用、注册、终态、原producer、inbox邻接及registry；无法证明则保留并拒绝。制作端提示明确规范问题ID并逐项回应，严格CAS不变。
- 真人、伪目录、未知输入及他人任务仍拒绝并保留。工具、取消、系统与完整会话历史保持；QA d50与课程核心不变。[验证范围](verification-plugin-v0.8.9.md)。

## 本地修复：DSH 插件 0.8.8 · 核心仍6.7.7 · 2026-11-08

- 制作端只读核验按原生生成位置识别并剔除精确空技能清单更新，保持原系统、完整当前包、真实用户打断和输入保留。
- 保留未核实消息阻断及已接受盲审的同轮制作恢复，不重开未改成果的盲审。
- 本次只有插件变动，沿用核心6.7.7，不重建或替换其既有安装包。[验证范围](verification-plugin-v0.8.8.md)。

## 本地修复：DSH 插件 0.8.7 · 核心 6.7.7 · 2026-11-07

- 受控制作接收本轮原生工具确实创建、属于原制作agent且已真实结束的后台任务通知，继续读取结果与返回独立审阅流程。
- 通知须与原生工具/任务生命周期和实际所有权对应；来源标签及文本前缀不构成授权，旧任务、他人任务、伪造输入和真实用户打断继续严格区分。
- 保留模型通道、工具权限、取消、持久历史及只读盲审边界，不改后端质量检查。[验证范围](verification-plugin-v0.8.7.md)。

## 本地修复：DSH 插件 0.8.6 · 核心 6.7.6 · 2026-11-07

- 受控已授权制作派发只发送当前任务及当前轮工具结果，保留原制作身份、持久历史、工具、权限、取消和执行监督；自动小样继续复用该路径。
- 生产start在锁内返回首次创建标记，同ID相同起始内容不再派发，已结束/失败的同请求也不重放。
- 私有核验保留旧JSON哈希并增加明确口径、原文及实际文件哈希；不改旧报告或把未知直接改通过。[验证范围](verification-plugin-v0.8.6.md)。

## 本地修复：DSH 插件 0.8.5 · 核心 6.7.5 · 2026-11-07

- 本课制作核验默认10分钟，可在明确暂停且无未结算调用时显式设置30秒至60分钟，保留旧值、依据、设置身份与历史；与次数不限独立。
- 当前新核对包携带真实等待值及有界授权，监督可核对；不改旧冻结包、报告、质量标准、确认及累计。
- 配合原通道适配器等待诊断保留真实失败，不把无事件超时冒称额度或鉴权结论。[验证范围](verification-plugin-v0.8.5.md)。

## 本地修复：DSH 插件 0.8.4 · 核心 6.7.4 · 2026-11-07

- 原制作agent单次核验只发送完整当前核对包与原生系统指令，保留身份、持久历史、原通道和配置；实际出站审计区分保留与排除的历史。
- 分镜包保留必要原件、讲稿、方案、要求及真实发现，去除阶段不可编辑副本与重复旧报告，旧包按路径与SHA保留。
- 同轮制作恢复严格核对当前版本、真实盲审与失败状态，追加新调用而不覆盖失败未知用量；修改后仍需新的独立审阅。[验证范围](verification-plugin-v0.8.4.md)。

## 本地修复：DSH 插件 0.8.3 · 核心 6.7.3 · 2026-11-07

- 支持仅当前课、明确授权、可恢复的临时调用与返修次数不限模式，保留旧上限和累计调用、修复、用量、失败及启停历史。
- 界面区分有限与临时不限，继续显示实际用量和未知调用，不生成巨大伪上限或零费用承诺。
- 当前课可对已验证的执行设置更新显式维护质量策略兼容，绑定旧策略、当前实际代码与未变边界，保留真实三角色通过记录；后续代码或课程变化继续失效。
- 修正分镜证据契约：明确片段ID、字段与逐字引文；可从唯一准确字段定位识别片段。未匹配意见保留为关键无法验证交制作端，不把它改成通过，也不吞掉其他有效意见。
- 来源、教学、视觉、连续视听、隔离和模型通道检查继续执行；已有独立token预算仍约束。[验证范围](verification-plugin-v0.8.3.md)。

## 本地修复：DSH 插件 0.8.2 · 核心 6.7.2 · 2026-11-07

- 用户要求按既有ID补充适用阶段及内容／执行职责；保留原文、证据、历史失败与累计预算，不让未来制作义务阻塞前阶段。
- 制作端明确逐字正文引文与来源引文协议，找不到证据保持无法验证，原句验证不放宽。
- 独立监督取得当前核验结果的有界元数据和拟执行动作，区分正常待修与真实违规放行；不取代来源核验或要求取得原件。[验证范围](verification-plugin-v0.8.2.md)。

## 本地修复：DSH 插件 0.8.1 · 核心 6.7.1 · 2026-11-07

- 实际DSH默认给新agent注册团队工具与required context；只读执行器显式隔离注册表，不把它误认成已发送模型的工具。最终请求零工具、上下文隔离、全部执行拒绝及泄露阻断继续强制。
- 避免重复设置已在新会话header保存的中性工作目录而产生额外inbox消息；实际Team与workingDirectory服务进入无联网推理验证。
- 仅失败会计允许真实调用前审计没有invocation，保存preflight/model_invoked/usage_status。成功报告仍要求真实模型请求记录，累计调用、返修与token预算不回退，不造零用量。[验证范围](verification-plugin-v0.8.1.md)。

## 本地开发：DSH 插件 0.8.0 · 核心 6.7.0 · 2026-11-07

- 正式审阅扩为逐字稿、全课分镜、实际有声小样、当前完整成片四节点；每次使用新的独立原生DSH agent，以当前阶段成品作为唯一学习依据。
- 审阅者不接触原件、目标答案、制作历史、其他阶段稿件和旧评语；真实上下文和工具隔离，报告先复述内容/所得/疑问，再只提问题，不改稿或提供补丁。原件核验与修改属于制作端。
- 分镜新增旁白推进与主体/信息/焦点变化检查，排查长静止页面与字幕或装饰代替主体演示；小样和全片增加全面视觉、表演与视听节奏检查，区分分镜计划、实际画面和无法验证范围。
- 增加独立只读监督侦探agent，核对用户要求与实际生产事件、角色权限、当前版本、模型通道和证据，向总导演/制作端回报。
- 新报告绑定盲审协议、真实agent/session、访问范围和成品哈希；旧知情报告保留，不改称盲审；累计预算与真实用户原话确认保留。分镜检查不凭空增加人工审批。
- 当前通道连续音视频理解限制保持，技术验证、片段或帧检查不冒充全片连续视听；公共发布仍为0.6.0/6.5.0。[本机验证与实际范围](verification-plugin-v0.8.0.md)。

## 本地开发：DSH 插件 0.7.0 · 核心 6.6.0 · 2026-11-06

- 在DSH直接挂载同一份Studio，替代外层iframe；媒体按当前课程授权转接，保留分段读取和修改令牌检查。使用实际生命周期入口的构建指纹复用服务。
- 逐字稿、实际有声小样、当前完整成片三个正式审阅节点；分镜和关键帧作为制作预检。
- 由本课原件、目标、当前要求和偏好形成验收清单，逐项返回通过/需修改/无法验证/不适用，关键项缺证据阻塞。
- 当前文本、实际解码媒体、字幕、已提交图片与检查范围绑定版本；不以抽帧、音轨存在或ASR冒称完整视听。
- AI提出并执行局部精确修改，保留旧稿和差异，核对输入版本以保护审阅期间的人工作业；更新后重新检查。
- 持久化请求与调用预留避免刷新和宿主重开重复消耗。主动继续与按意见修改发起新请求，累计返修、用量及失败保留。
- 修改意见保留在相应节点及后续节点的验收清单；无变化保存不产生新工程版本，未更新的旧媒体不因自动保存触发新审阅。可恢复执行失败在本轮内自动调整，失败策略同样计数。
- 默认每节点三轮自动返修、十二次模型调用，可沿用更紧的token预算；两轮无改善先分析根因。追加范围独立记录，不切换模型与计费来源。
- 每轮完成后汇总一次；关闭与稍后不批准，输入可恢复；AI通过、用户确认、正式桌面交付分别记录。
- 验证与当前能力限制：[0.7.0](verification-plugin-v0.7.0.md)。尚未发布 GitHub Release 或替换公共附件。

## DSH 插件适配 0.6.0 · 核心 6.5.0 · 2026-11-06

- 保存结果与文件处理弹窗显示实际交付目录，可一键在Finder打开。保存和重复保存移除暂存/源文件继承的macOS隐藏标记，避免有文件却看不见。保留/稍后提醒与清理范围扫描分开，版本快照目录正常识别，不再把清理警告重复显示为保存失败。

- 场内对白检查双方在场与头部朝向；真实CourseActors转向、手势及行走进入动作实现校验，避免用横线冒充交接。柜台与人物遮挡纳入连续帧复核。
- 空闲服务结束后，阶段切换检查并恢复同源工作台，不启动模型轮次，保留编辑恢复记录。

- 分镜前合并展示已有/新增顾客、重点花字和提示音效，点击即保存，沿用回答，关闭不代选；新增可提供描述与本课参考图。
- 选择与真实分镜衔接，修改只影响相关视频阶段；当前编码节点、原库混音回执及非静音音效分轨进入交付检查，避免规则存在但成片没有。
- 当前导出与历史失败分开；错误按尝试折叠，旧失败不再铺满界面，最新失败仍明确显示。
- 澄清总部是内部授课立场，不默认自报部门；新人物统一多部件可动结构，按课程情境变更发型和服装，预设不作固定班底；结尾检查保护句的半句残音。
- 保留原件、稿件、小样、配音、旧版本与缓存；仅DSH适配，Codex作为模型通道的使用仍沿用用户设置。
- 实际验证记录：[0.6.0](verification-plugin-v0.6.0.md)。安装、技术验证与业务验收分别记录。

## DSH 插件适配 0.5.0 · 核心 6.4.0 · 2026-11-05 · 本机测试版

- 当前只开发、安装和验证 DSH，Codex 暂缓。
- 新工程默认进入当前会话工作区，外置工程校验迁入，保留课程身份、原件、人工稿和有效确认；活动导出时不迁移。
- 六阶段固定导航，展示真实成果、待确认与变更状态；每个阶段都有独立内容及衔接操作。
- 大纲卡片编辑、拖动、增删拆并；稳定章节/段落身份带动稿件移动，分镜重排并标记下游更新。
- 分章改稿、选段模型建议、差异采用、单调版本与冲突保护；保存不构成阶段确认。
- 分镜方案选择与静态关键帧、小样真实文件和抽样说明、时间点反馈、整课任务/播放/跳转/文件。
- 继续保留原生 AI 对话与主动问答；末题单选真实点选后发送整组，默认推荐和恢复不误发。
- 当前真实课程已迁入其会话工作区，既有三项用户答案写回；未代用户确认大纲或其他内容。
- PDF逐页预览与素材去向、冻结小样区间及逐文件导航、声音参数绑定音频字节；生成失败可续跑，进行中禁止重复提交。
- 11月5日保留规则更新：保存桌面成品默认保留逐字稿、小样、配音、缓存与工程；交付后主动提供保留／稍后提醒／查看范围后确认清理，关闭不删除，明确要求保留的课程不重复询问。清理核对本课版本、短时文件清单和桌面成品字节。
- 各阶段显示当前未回答选择；模型漏调结构化提问时，界面主动请求原生选择窗口，已回答或已委托事项不反复询问。
- 原生验证课已导出完整151.2秒1080p视频并完成桌面文件哈希核验与工程清理；整课冻结文件保留对应导航元数据。修复媒体定位取消请求误报；交付标题沿用实际成片，已完成课程不会在其他阶段重新显示早先错误。
- 验证见[本机验证](verification-plugin-v0.5.0.md)，未公开发布。

## 插件适配 0.4.0 · 核心 6.3.3 · 2026-11-05 · 本机测试版

- 课程与 DSH 会话分别绑定并持久化；旧会话仅从成功制课工具记录迁移，不自动载入全局最近课程。
- 历史课程会话自动进入课程工作台；普通对话顶部保留入口。
- “新建课程”进入新会话和空白编辑区；明确选择旧课才恢复，旧课文件与有效确认保留。
- 异步返回校验当前会话，其他会话完成任务不再切换当前课程。
- 显式切换前保存，快速离开前的输入按课程暂存；其他地方改过稿时展示待恢复文本。
- 教学设计模块 2.0.4 主动调用宿主结构化提问，DSH 使用原生可选问答；右侧收起时有待回答事项自动展开。
- 选项居中展示，最后一道单选题真实点选后直接发送整组答案；预选、恢复、前题跳转和多选均不触发自动发送。
- 验证范围见[本机验证](verification-plugin-v0.4.0.md)，未发布公共版本。

## 插件适配 0.3.0 · 核心 6.3.2 · 2026-11-05 · 本机测试版

- 右侧嵌入 DSH 原生 Conversation，复用同一会话、模型和文件能力；支持收起及调宽。
- 新增资料文件夹与文件加入对话入口；桌面文件夹优先使用 Electron 原生桥，避免误用后台进程的选择器。
- AI 完成一轮后同步编辑内容与新增课程，保留未保存的人工作业。
- 修复旧测试适配中缺少消息标识的问题；新增契约测试，所有插件写入的消息均带身份。旧问题仅影响本次合成测试对话，原记录已备份并定点修复。
- 本机开发验证，未发布公共版本。

## 插件适配 0.2.0 · 核心 6.3.1 · 2026-11-05 · 本机测试版

- 将人工编辑界面与 AI 工具入口分开；新增逐字稿编辑、选段或整段 AI 建议、局部替换与撤销。
- 独立草稿自动保存，拒绝旧窗口覆盖及 AI 返回时覆盖较新文字；即时画面预览复用实际渲染器。
- 渲染显式触发并冻结提交文本；配音与编码不随输入自动运行。
- 多角色音色、语速重排、视觉风格编辑属于已讨论的后续方案，本版不宣称完成。
- 本次仍为本机开发验证，未发布公共版本。

## 插件适配 0.1.0 · 2026-11-04 · 本机测试版

- 增加 DSH 原生工具、侧栏及实际工作台嵌入，提供新建、恢复、最近课程与环境检查。
- 增加 Codex 插件清单、本地目录安装和 stdio MCP；两个宿主调用同一课程服务，复用核心6.3.0及现有个人媒体配置。
- 保存草稿校验当前工作流 revision，导出复用原有前置确认和画面检查；提供任务查询，不将排队与技术测试作为成片或用户验收。
- 本轮先本机安装及验证，未据此发布新的公共稳定版。使用场景、安装与验证范围见[插件说明](PLUGIN.md)。

## 6.3.0 · 2026-11-03

- 将已采用的情境演绎经验整理为具体做法：人物意图与站位→完整粗演→连续形体→自然动作节拍→正常速度复看。以可复用实现和调整示例为主，检查规则帮助定位问题，不代替演出。
- 新增通用 `CourseActors` 二维人物运行器，包含全身朝向、交替支撑/落脚、调整步转身、步态反向摆臂、肩袖和肘腕连续轮廓、实心前后层级、单一脸形五官裁剪及本人对白能量口型。保留原版胸标，左右转向不镜像文字。
- `stage-acting` 根据本课设计、距离和步频生成节点与朝向轨道，`acting-check` 提供输入诊断及连续帧复看范围；自动选路接入同一实际预览、编辑、定位、隔离对象和导出代码。示例无私人讲稿、声音或课程画面。
- 公开新绘二维人物的实际能力与边界，原批准PNG与原图正面演出继续使用自己的标定，旧课不自动迁移或重做。教学模块仍为2.0.3。[用法](../skills/corporate-training-motion/references/48-situational-acting.md) · [验证范围](verification-v6.3.0.md)。

## 6.2.1 · 2026-11-03

- 将经用户确认的制课经验归入教学设计与制作指引：原件逐页要点对应课程去处与取舍理由，核对业务目标、动作标准、费用权益、条件及例外；不把课程示例数字或拆分数量固化成通用标准。
- 管理要求用真实工作情境解释，主课与选修按岗位任务取舍。精简保留因果、回应与收尾；按完整语义组织配音，剪接核对自然边界与完整尾字，不能拿旧稿散句拼出新含义。
- 课程名、片头标题页和独立封面分开，取消默认从片头定格中选择封面的规则；以相关场景设计，实看完整尺寸及320×180缩略图，核对真实播放器接线。普通封面不新增审批，明确要求先确认时提供草稿。
- 新增场景、拆分及局部修改持续保留原版Logo、配色、角色与有效确认；改标题同步实际显示处，只改封面不自动重录或重编码。技术检查、正常速度完整看听与用户认可分开记录。
- 教学模块更新至2.0.3；同步主页中的适用场景、具体用法与价值，以及安装说明与版本声明。修正主页安装模块版本的旧标注。此版改变制作指引，不新增自动语义或审美判定器；不重做旧课，不公开私人课程原件、成片及本轮封面。[验证范围](verification-v6.2.1.md)

## 6.2.0 · 2026-10-28

- 新课建档自动保存整套随机色板；默认六套候选不含绿色，用户指定和已确认画面优先。色板记录包含实际种子、筛选后的候选池、禁用色和结果，恢复与重编译不重新抽取。改色需要原因，原记录保留。
- 增加 `palette` / `palette-catalog` 制作入口；禁用色没有候选时明确报错，合格色板检查文字与画布/容器的对比。
- 17类教学构图、24种视觉方案和文书容器接入 `coursePalette`；固定灰绿默认值不再覆盖新课色板，人物、设备与真实内容保留本色。分镜页展示本课实际色值，保存与导出前检查绑定、画布和禁用色。
- 白色中性审阅界面与课程画布分开，旧课恢复不自动选色或重做。同步源码、主页场景/用法/价值、安装包和实际安装副本。[验证范围](verification-v6.2.0.md)。

## 6.1.0 · 2026-10-28

- 将花字与动作选音接入主Skill和恢复交接：按当前原句的行动、条件、依据、边界、选项与总结设计，关联实际动作、阅读窗口、信息组与静音理由，不增加独立审批。
- 按用户明确要求，将选定的《提示音》（叮）与《嘟咚，提示音1》原库MP3、立体声PCM16副本、来源哈希及离线试听内置为teaching-native-v1，成为新音效默认。15角色是两音源别名，旧自然库作为显式备选，已有课程声音保持。
- 混音支持立体声素材；groupId约束平等选项同素材同增益，局部避让取组内共同较低增益，回执保存实际appliedGains。原旁白与时轴保留。
- 经用户授权公开约73秒花字与原库音效样片，主页、使用/安装说明、来源及校验清单一并提供。更新源码、安装副本、安装包、SHA256SUMS及正式Release。[验证范围](verification-v6.1.0.md)。

## 6.0.0 · 2026-10-28

- 纠正“独立阅读时间”被误解为“额外静音”的路径：稳定文字与相关讲解可重叠；分别设计动作、信息和讲解节奏，优先精简、分组和保留结果。
- 新视频默认启用continuityPolicy与防删除契约；continuityPlan明确作答、观察或品牌停顿的实际窗口、提示和总预算，禁止普通讲解自动补静音或句中插停顿。
- 导出前扫描同轴旁白干声，最终编码同时检查实际混音；复用采样级剪切/停顿滤镜，发现剪切合并空白、自然尾静音与新增停顿叠加，背景音乐不能掩盖旁白中断。新增continuity-check与显式旧课continuity-enable。
- 工作台停顿操作与生成交接更新，混音绑定保留干声；完成登记核对当前文档、声音、导出范围和实际视频回执。
- 全课逐段三种备选、确认后分层随机三个完整有声样段的流程沿用；增加必要衔接、未抽中导航与高风险信息段的检查，技术检查与真实听看、用户认可分开。
- 阅读、抽样、声音交付与经验维护文档一并修订，当前使用说明与安装入口同步更新；旧课及冻结确认不自动改写。[验证范围](verification-v6.0.0.md)。

## 5.9.1 · 2026-10-27

- 将文字阅读与对象动作分别编排：全课分镜的每种备选说明信息组、阅读任务、动作/稳定阅读时长、焦点顺序及结果保留方式。
- 新视频默认启用阅读契约；按实际文字编辑、父容器运动、淡入、替换、剪切与静帧停留核对连续窗口和后续回看。临时正文不能改称常驻标签避检。
- 同一生产渲染器逐帧提供文字、透明度、位置、已知裁切/遮盖回执；曝光不足或缺少实现时不登记当前小样/成片。完整候选的正常速度阅读复核继续与用户确认分开。
- 新增只读 `reading-check` 与显式旧课 `reading-enable`，保留旧文件、原稿与有效确认；不自动重做。
- 文档中的阅读速度是发现明显不足的工程估算，不是学习效果保证。实际验证与边界见[5.9.1验证记录](verification-v5.9.1.md)。

## 5.9.0 · 全课分镜备选与三段随机有声预览

- 新视频课程先覆盖完整逐字稿，每个语义片段至少三种实质不同的画面表现，说明起态、动作、结果、焦点、人物、实现条件、成本与风险；共用美术规范单列。只换配色不算三种表现。
- 工作台和CLI新增分镜导入、逐段或批量明确选择、全课确认、分层随机抽三个完整片段。抽样保存种子和候选池，恢复不重抽，重抽记录原因；公布未覆盖类型及高风险。
- 导出前检查抽中片段和完整源帧覆盖；有声小样的登记绑定实际视频、分镜、抽样计划、生产画布与源码。旧工程显式升级，保留逐字稿与历史确认，不把QA模拟写成用户认可。
- 联合教学模块2.0.2同步视频交接方法。结构和流程技术验证见[5.9.0验证记录](verification-v5.9.0.md)；不据此声称课程审美或用户验收通过。WorkBuddy原生新流程本次未验证。

## 5.8.6 — 推荐 didi / pipi 随包安装与试听

- 将用户明确授权的 didi 男声、pipi 女声参考 WAV、逐字文本和通用配置纳入源码与安装包；同一 Base 模型即可调用两者。
- 完整干净安装推荐男声 didi、女声 pipi，未指定性别时用 didi。已有个人配置和同名私有声音优先，参考损坏时报错，不静默切换。
- 新增同一通用文案的 AI 合成 MP3 / WAV 试听、双播放器页和来源哈希；主页介绍说明推荐的用途、好处及后续自定义路径。
- 配音指南详细说明选声、保音高调速、发音与节奏调试、VoiceDesign、准确参考文本克隆、私有注册及保存或恢复默认。
- 保留 B2、其他预设及历史课程。仅这两套已授权参考公开，其他私有库、课程原件和运行配置不入包。

[试听与操作指南](VOICE.md) · [实际验证范围](V5.8.6-VERIFICATION.md)

## 5.8.5 — 完成课程后自动释放工作台

课程完成、无导出任务且空闲两分钟后，服务端自动退出。页面状态轮询不续命，未变化的视频复用复核结果，并发请求共用一次检查。排队、渲染、编码、打包与结果落盘均受保护；未保存编辑、播放或下载会延后退出。需要返修时从课程目录重新打开，工程、交付和确认记录保留。

[工作台规则](../skills/corporate-training-motion/references/27-content-workbench.md#完成后的自动关闭) · [验证范围](V5.8.5-VERIFICATION.md)

## 5.8.4 — 中文命名声音可直接调用

修复 `qwen3_tts.py --voice 名称` 只接受公共预设、拦截私有命名声音的问题；已注册的英文或中文声音ID均可按名称调用。默认男女声、参考哈希核验、单次选声与默认配置继续分别保存，升级保留个人设置。

公共源码与安装包只包含通用调用能力和合成测试，不分发个人参考录音或本机声音身份。其他机器需注册或单独迁移获授权的私有库。

[声音用法](VOICE.md) · [验证范围](V5.8.4-VERIFICATION.md)

## 5.8.3 — 参考片讲解方法与本地声音库

新增可按名字调用的讲师引题、情境演示、人物说听回应、焦点返回和逐项对照方法；用本课内容与已确认美术实现，不复制参考片角色或画面。章节页补查对应的任务口播，已有等价衔接不重复改稿。

声音按句意安排提问、邀请、提醒和总结的起伏；保留原音色与重新VoiceDesign的候选分别试听，不声称Base克隆支持情绪指令。`voice_library.py` 可注册、列出、核验和调用Skill之外的本地参考声音；参考片、裁段、克隆身份和私有音频不进入公共源码或安装包，注册不会改变默认；用户明确指定后可保存默认男女声，并用`--gender male|female`或`--voice 名称`调用。

[参考片方法](../skills/corporate-training-motion/references/43-reference-teaching-and-voice.md) · [声音用法](VOICE.md) · [验证范围](V5.8.3-VERIFICATION.md)

## 5.8.2 — 按内容导演与关键时刻复核

自动恢复交接现在明确连接人物演出与按内容导演方法。新增 `direction-check`，从当前工程的口播、对象、动作、人物姿态、镜头/标签边界和时间映射生成检查计划；不使用某一课的布局、帧号、角色组合或动作数量作为模板。已有状态、编码像素、工艺与真实验收边界保持。

[制作方法](../skills/corporate-training-motion/references/42-content-directed-production.md) · [验证范围](V5.8.2-VERIFICATION.md)

## 5.8.1 — 长课程对象证据的批量解码

对象证据复用已有平衡表达式，修复数百提帧条件直接相加导致的FFmpeg解析深度失败。新增900个实际编码帧、300个对象事件的合成回归；不减少证据、不放慢动作，也不改变人物演出、视听或用户验收的边界。

## 5.8.0 — 人物反应、视线与对象证据

C01顾客与S01店员各自的原图标定接入正式工作台：眉眼连续形变、闭口情绪、视线、独立眨眼、短促点头和已验证范围的关节动作，共用预览、编辑与MP4导出。它属于正面二维演出，不承诺自然行走、接物或逐音素口型；其他人物需重新标定。

导演从动态分镜、实际对象和工作动词编排起态、过程、结果与反应。新工程按明确状态断言与目标隔离像素检查最终MP4；字幕高度参与排除，整场observe不能豁免需要演示的内容。结果能停稳读清，技术、工艺和用户认可分别保留。已有冻结课程不自动重渲染。

[导演与人物演出用法](../skills/corporate-training-motion/references/41-direction-and-performance.md) · [使用指南](USAGE.md)。本次公共发布仅含通用源码、已有角色资产与合成测试，不包含私人课程、音频或成片。

## 5.7.5 — 冻结小样保留实际导出范围

- 冻结真实小样时同时保存与视频哈希相符的导出侧记录，配色只来自实际展示区间。
- 覆盖登记、冻结、确认、整课拦截的完整测试；拒绝用其他视频的范围记录缩小检查。
- 不改写历史课程及其批准文件。

<details>
<summary>原主页说明与验证链接（发布时记录）</summary>

设计、剪辑与资源预览界面统一白色和中性灰，工具界面不参与视频导出。新小样冻结时保留与视频哈希匹配的实际导出范围，确认只记录展示区间的配色；整课扩展检查画布、文字、容器与线条，不凭相同风格名放行新增灰绿卡片。保留原本确认的其他颜色方向及有依据的产品内容色。

</details>

## 5.7.4 — 白色工作台与小样配色约束

- 设计、剪辑、资源预览、播放器空白区和波形统一白色与中性灰。
- 通用画布缺省颜色改为中性，实际确认的画面优先于风格名与文字描述。
- 新小样确认记录实际配色并绑定文件；整课检查画布、文字、容器、线条和显式动效颜色。
- 区分教学主题色与有依据的产品内容色；不自动改签历史课程或变更其确认。

## 5.7.3 — 总部授课立场与正文导航边界

- 酷果课程代表总部团队发展中心授课，完整转换为任务与工作要求；来源追溯留在制作记录。
- 学员口播、字幕、标题和练习全量语义复核，保留条件与例外，不以删词替代改稿。
- 章节进度只在正式教学区间显示，按当前编码视频核对起止边界。
- 同步技能、源码、说明和安装包；不自动改写冻结课程。

<details>
<summary>原主页说明与验证链接（发布时记录）</summary>

酷果课程代表总部团队发展中心直接讲工作要求、操作、服务和管理动作，来源核验留在制作记录；全稿、字幕、标题与练习分别复核，不能只做来源关键词替换。章节导航仅在正式教学小节中显示，封面、品牌片头、导入、目录、总结和片尾隐藏；编码视频另查真实显隐边界。

</details>

## 5.7.2 — 发音、目录与实际编码链复查

- 记录标准拼写、整词/缩写读法和配音输入；完整语义段修复，核对所有重复位置及衔接，不全局套用某次参数。
- 目录章节与口播问题逐项对应，当前高亮及节选进度落到真实章节时轴。
- 局部返修核对实际服务的课程编辑器、版本与源码，再从编码MP4检查导航、文字尺寸和避让。
- 更新源码、使用及配音说明、在线安装版本和可安装包；不自动改冻结课程或个人声音选择。

<details>
<summary>原主页说明与验证链接（发布时记录）</summary>

英文名称区分整词与字母缩写；标准字幕与配音输入分开记录，优先用相同声音重生成完整语义段，并从编码MP4核对全部重复位置。目录的章节名与口播任务逐项对应，当前高亮及章节进度使用同一实际时间线；返修先确认正在服务的课程编辑器与源码。某次有效参数不成为所有课程的默认，也不自动重配冻结录音。详见[配音指南](VOICE.md)与[使用指南](USAGE.md)。

</details>

## 5.7.1 — 随视觉风格设计的课程导航

后续视频课程包含画面底部的课程进度条；两节及以上必须有目录页和每节独立标题页，单节课可省略目录与小节标题页。进度条随所选视觉风格调整配色、字体、线条、材质和标记形式，同一课程内保持统一，不能所有课程套同一个外观。

目录、标题页、正文与当前进度共用章节表，进度依据实际成片时轴同步并避让字幕。三种风格预览及有声小样显示对应导航，完整视频检查实际编码画面。原稿已分节并有开场路线时只补画面设计，不机械重写口播；旧课不自动重制。这是制作规则更新，不宣称渲染器新增了自动导航功能。

[导航与章节要求](../skills/corporate-training-motion/references/03-visual.md#课程导航与章节呈现) · [使用指南](USAGE.md)。

## 5.7.0 — 100种业务动作、24种视觉方案与空间约束

100种动作都有实际门店任务、对象、起态和结果，通过同一课程渲染器调用；交接记录、岗位泳道、Apple设备、表单与操作替代三色块占位。新增52种动作，缓动、配色和材质不计入动作数量。

![24种实际构图与材质方案](media/style-catalog-v5.7.jpg)

24种方案涵盖原角色讲解、门店情境、白板推导、水彩绘本、纤维纸雕、网点漫画、蓝晒工程图、界面操作和规则沙盘。四种立体方案分别使用本地Blender建立金属外观分层、黏土AirPods与Apple Watch、完整低多边形门店和透明斜置设备面板，保留独立几何、程序材质、PNG与blend源文件。它们是可调用静态素材，课程动作由节点驱动。参考Kurzgesagt、TED-Ed、3Blue1Brown、Crash Course、Animagraffs等官方作品和开放项目的视觉组织，不复制其角色或影片；风格JSON支持后续增改。

讲师、蓝衣KG店员和顾客默认绑定7位原批准角色；56份同源PNG提供纸本、水彩、漫画、像素等处理，身份与胸标保持对应。新增人物不再静默退回通用橙衣人。

![Apple相关物件与门店场景](media/retail-assets-v5.7.jpg)

商品限Apple及无其他品牌的Apple适配配件，包括具名iPhone 18 Pro、iPad、Mac、Apple Watch、AirPods与Apple配件。26种物件及3种门店场景进入实际画廊，另保留100个可选代码顾客组合，共129对透明SVG/PNG；代码顾客不充当公司人员。附30个Lucide ISC图标、36个Kenney CC0家具视角及9个GLB，仅用于操作符号与门店设施。

**后续课程必查人物落地、物件支撑和文字避让。** 人物按可见脚底定位，设备底座绑定实际桌面点；渲染器逐帧核对已登记接触关系和人物文字避让。新工程逐场要求支撑、排版与当前编码画面的复核记录。照片标签必须绑定实际图像尺寸与目标点，标签按对象顺序排列；说明、产品标签和字幕独立留区。返修沿所有复用位置排查，再检查动作进入、运动中和停稳后的画面。

本地素材注册、哈希暂存、照片平涂/线稿和可选Blender导出支持后续扩展；本次没有调用生图。用户门店实拍及衍生图仅保留在本地素材库，不进入公共源码、展示图或安装包。新规则不静默改写冻结课程。

[调用与扩展](../skills/corporate-training-motion/references/40-library-direction-assets.md) · [空间与文字规则](../skills/corporate-training-motion/references/39-visual-hygiene.md) · [验证范围](V5.7.0-VERIFICATION.md)。自动约束覆盖已登记对象，技术采样不能代替实际看图、整课视听或用户最终验收。

## 5.6.0 — 逐场检查对齐、箭头和动画残留

完整视频交付前检查每个场景的人物与容器对齐、箭头端点和动画结束状态；局部返修时沿复用对象排查全片同类问题。新工程的完整候选需有绑定当前MP4与工程哈希的逐场编码画面证据，缺少场景、旧图或预览图不能通过。可见轮廓测量工具帮助识别透明图片留白造成的假居中，保留有意的非对称构图。

连接动画的移动点默认在完成后消失；有业务意义的终点可显式保留。普通箭头使用干净的逐笔路径。旧冻结工程不因安装更新自动改写。桌面成品按一门课程一个文件夹归集，当前视频、字幕与封面同放，历史版本、小样和工程过程文件分别保存。

[逐场检查用法](../skills/corporate-training-motion/references/39-visual-hygiene.md) · [验证范围](V5.6.0-VERIFICATION.md)。自动检查核对证据完整性与真实像素，实际美观、动态适配和用户验收分别记录。

## 5.5.0 — 封面、首尾口播与后期时间线一起交付

完整视频新增独立封面门槛：在320×180缩略图中检查课程名、构图和原版Logo，并核实实际视频首帧或播放器poster。缺少当前版本封面记录、旧视频哈希、只有一张图片而未接入播放器的候选，不算完成。旧冻结工程保留原约定。

新增可复用后期工具，将画面、语音、字幕和章节按同一基准提速，支持只升旁白音调、保持音乐音高，保留原版和分轨；首尾固定话术需从实际编码片段核对。倍率、音调和封面美术服从当前用户选择，不把某一课的1.1倍或升调值设成通用规则。

[封面与后期用法](../skills/corporate-training-motion/references/37-cover-and-delivery-finish.md) · [验证范围](V5.5.0-VERIFICATION.md)。技术检查不代替实际审美观察、试听或最终用户认可。新增外来经验的批判吸收规则：不照搬其他课程的speaker、CPS、F0或EQ参数；按实际时间锚点检查音画衔接，结束语先语义查重。

## 5.4.0 — 独立审美与配音工艺复核

- 清楚、美观、声音自然分别复核；复杂和重复段落比较有依据的内容表现，保持有效确认，不凑动作数量、不无限返工。
- 新工程保存 qualityPolicy 与 craft-contract，缺少绑定当前视频的六项审美观察、配音依据或实际编码画面时保留候选状态。
- 重复构图仅提供导演判断线索；同一表单连续比较可以写明理由，实际编码像素用于核对证据来源。
- 配音要求自然普通的培训语气、标准普通话、干脆利落、声线连贯；检查末句完整性，禁止字幕掩盖缺失口播。
- 同步源码、使用说明、安装包和哈希清单；不改个人声音配置和既有冻结课程。

<details>
<summary>原主页说明与验证链接（发布时记录）</summary>

新增适用于不同 AI 的课程工艺流程：按内容选择表现，复杂或易重复的段落比较有依据的方案，再对实际渲染的构图、字体、配色材质、插画、留白比例和视觉节奏分别复核。重复构图只提示导演判断；连续比较同一张表可以保持位置，不以动效数量或自评分冒充质量。

配音明确要求普通、自然的培训语气，标准普通话，干脆利落、停顿适度，速度不拖沓；整课尽量使用同一已确认参考声线，并检查衔接和完整尾音。新工程默认保存独立审美与声音复核要求，最终记录绑定当前视频、文档和早中晚段的实际编码画面；编码像素检查不能替代审美判断或真实试听。

[制作规则](../skills/corporate-training-motion/references/36-course-craft.md) · [使用方法](USAGE.md) · [配音要求](VOICE.md) · [验证范围](V5.4.0-VERIFICATION.md)。沿用有效确认，保留个人声音配置和历史冻结课程。规则无法保证每个 AI 的主观审美达到同一水平，也不宣称自动保证最佳课程效果。

</details>

## 5.3.0 — 视觉风格与内容动效分离

- 三选一比较配色、字体、图形材质和画面气质，不再将表单、人物、流程等表现方法设为互斥选项。
- 新导演方案声明style_scope=visual，视觉规范与逐段画面动作分开保存，工作台显示视觉属性。
- 内容分镜和动作组合扩展不会使视觉选择或冻结小样批准失效；实际美术、声音、字幕、渲染源码和小样文件仍受版本保护，整片绑定当前完整制作版本。
- 整课充分选用适合内容的不同动效，保留逐句语义、实际调用、编码画面与导演复核；旧工程不自动迁移。

<details>
<summary>原主页说明与验证链接（发布时记录）</summary>

三选一比较配色、字体、图形材质和画面气质，确定整课美术方向。人物交流、表单操作、流程流转、对比、镜头和转场仍按每段内容组合，全部动效库保持可用，不能把小样扩成同一模板的反复播放。

工作台新增 `style_scope=visual`：视觉规范与分镜动作分开保存。正常增加内容镜头或动作不使已选风格和冻结小样批准失效；改变美术规范、声音、字幕、渲染源码或冻结MP4仍触发受影响复核。完整导出继续核对当前完整制作版本；旧工程不自动迁移。

[使用说明](USAGE.md) · [验证范围](V5.3.0-VERIFICATION.md)。此规则更新不等于已完成任何课程的视觉重制或用户验收。

</details>

## 5.2.2 — 学员上下文与资料指代

- 教学设计与制作入口默认学员没有原始附件；首次引用说清名称、用途与本段项目，必要内容直接纳入课程。
- 增加配音前无原件通读及制作后口播、字幕、标题一致性复核，提供表单与守时项目的改写示例。
- 对象指代语义由制作端复核，技术校验不冒充教学质量判断；不自动改动历史课程。
- 联合发布 corporate-training-motion 5.2.2 与 elearning-course-design 2.0.1；在线安装入口固定到本版 tag。

<details>
<summary>原主页说明与验证链接（发布时记录）</summary>

默认学员只拿到课程成品。首次提到表单、图表、制度或界面，先交代名称、用途与当前要看的内容；判断或操作必需的字段、数值和条件直接纳入课程。不能默认学员拥有制作端的 Excel、PDF、手卡或工程包。

逐字稿在配音前按“没有原件”的视角通读；制作后再检查实际口播、字幕和画面标题。讲到具体子项时，同时定位该项及所属维度；“表里”“原表”等指代需要清楚前文。语义检查由制作端执行，结构校验和编码通过不能替代。

[具体规则与改写示例](../skills/elearning-course-design/references/learner-context.md) · [验证范围](V5.2.2-VERIFICATION.md)。本次更新不自动修改已确认逐字稿、既有配音或已交付视频。

</details>

## 5.2.1 — 高亮边界与完整角色胸标

- 文书高亮绑定整行与互斥时间窗，预览/导出按实际字体与变换检查包围及同行间隔，失败阻止导出。
- 店长和蓝衣男女店员必须带原 KG，Coach 保留 MyCoach；新增完整公司角色入口。
- 拦截直接裁切已知无标原图以及胸标提前消失。
- 复现穿字框、字段位移、长文字、双焦点与缺胸标的失败用例，不能靠人工说明绕过这些检查。

<details>
<summary>原主页说明与验证链接（发布时记录）</summary>

实际审阅继续发现了固定宽度高亮穿过右列文字、蓝衣店员误用无标原图的问题。本版把文书高亮绑定到具体行，并在实际预览和导出中测量字体范围，检查框线与左右列。高亮窗口不重叠；改字或位移后不合布局会报错停止导出。

店长和蓝衣男女店员必须带原版 KG，Coach 保留 MyCoach。新增完整角色入口；直接裁切已知无标公司原图、胸标未覆盖人物时间窗，也会被检查拒绝。检查范围和具体调用见 [文字边界与门店胸标](LAYOUT-UNIFORMS.md)，不把这些规则宣传为自动判断全部视觉遮挡。

</details>

## 5.2.0 — 按内容制作素材与接触姿态修正

- 增加同工作台代码素材编译：具名 iPhone 18 Pro、七类界面、逐行文书、外箱与角色表现。
- 加入官方参考与型号独立几何、同设备状态、前后遮挡、局部取景及平面变换。
- 实际审阅后禁用旋转松开手掌来持机；新增 C01 独立接触姿态候选、代码机身与自身手部遮挡。
- 黑衣 M1 必须接入原版 KG 胸标，半身与已有动作共用位置；顾客便装不加店员标记。
- 新增实际像素、可编辑、反向定位、素材保护、拒绝旧握法与缺失胸标的回归；保留 B2、48 动作及17构图。
- 完成45秒 B2 技术候选；新动作、全片质量和用户接受分别记录。

<details>
<summary>原主页说明与验证链接（发布时记录）</summary>

新增可编译为工作台普通节点的代码素材：手机机身与七类屏幕、文书/票据、外箱及角色表现。对象的结构、内容、状态、景别与操作按本句讲解设计，素材库不限制新增画法。iPhone 18 Pro 有独立的官方参考、机身比例、正背侧视角与配色；界面明确标为教学示意。

![实际代码绘制的 iPhone 18 Pro 与不同屏幕](media/iphone18pro-content-assets.png)

顾客原图分层、表情与姿态分别登记。实际审阅指出旋转松开手掌会产生错误握持，因此该捷径已在入口禁用；C01 修订为看向自己屏幕、手指握边的接触姿态，手机由代码绘制并位于自己的手部遮挡之后。黑衣 M1 必须带原版 KG 左胸标，与原有动作网格使用相同位置。角色修订仍是待课程小样审阅的候选，不将新图生成或技术检查冒充用户认可。

**角色定义：店长是黑衣 KG，店员是蓝衣，Coach 是黑衣 MyCoach。** 当前与后续新制作使用同一角色配置，保留历史冻结文件。

![实际工作台画面：店长 KG 胸标与修订持机姿态](media/contact-pose-and-KG.png)

[创建、修改与调用代码素材](CONTENT-ASSETS.md) · [角色制作方法](CHARACTERS.md) · [5.2.0验证与范围](V5.2-VERIFICATION.md)

</details>

## 5.1.1 — 动作按具体讲解发生，纠正慢放填时长

5.1.0的有声连续样段在实际观看中暴露了问题：局部交接、回填和描线被拖到整句的5～12秒，动作虽在执行，却没有继续展现下一句的操作、结果和反馈。此前的技术通过不能视为教学效果通过，该样段不再作为合格节奏示范。

新课把旁白窗口、单次动作和停稳读图分别安排。逐句说明正在解释的对象、用途与结果，动作绑定实际词句和时刻；普通过长位移与揭示会被检查拦下。编码验证改用动作真实起、中、末帧，快速点击无需放慢以迁就2fps采样。完成整课前还要记录正常速度连续复看，判断动作是否适合本句，技术计数不能代替观看。

[具体调用和修改方法](MOTION.md) · [5.1.1修正及验证边界](V5.1.1-VERIFICATION.md)

48种动作、17类构图、B2默认声音及角色创建能力保留；调用数量是可用能力，不是每门课必须凑齐的指标。

## 5.1.0 — 整课动效与虚拟角色

- 同一工作台预览/导出入口接入48种真实动作，其中37种教学对象动作；17类教学构图以本课数据和绝对帧节拍调用，保持普通节点可编辑。
- 新工程增加逐段动作计划、旁白覆盖、实际运行回执、编码主体检查和绑定成片的逐段导演复核；短入场不能冒充整段实现，未经复核不标记整课完成。
- 小样批准绑定实际动作代码、动作语言与核心效果；安装更新保留已冻结课程及配音。
- 增加48动作画面验证、17构图验证与针对静态主体、虚构对象、未实现调用、编辑时间轴的回归。
- 增加C01男性、C02女性、C03儿童顾客的设计板、透明原图、profile、同源全/半身取景与提示词；记录设计确认，禁止复用M1关节坐标冒称自然动画。
- 文档说明宿主图像生成、身份保持修改、补姿态、角色自己的绑定、能力边界与实际调用；B2和natural-ui-v1保持默认。

<details>
<summary>原主页说明与验证链接（发布时记录）</summary>

**48种动作已接入工作台的同一预览、编辑和导出入口**，其中37种是教学对象的操作、比较、判断、路径和反馈，另有8种文字/强调和3种符号描绘。17类教学构图可带入本课数据和实际旁白节拍；原有展示片保留在下方作为视觉参考。风格、配色、缓动和速度变化不计作新的动作。

为防止小样扩成全片后变成静止页面，新视频工程必须登记逐段对象动作与读图停留；导出前检查实现和旁白覆盖，编码后检查实际主体画面及运行回执。批准小样绑定实际动效代码；缺少逐段导演复核时，完整MP4仍是待审候选。检查用于发现问题，不能代替真实听看或自动保证审美。

[48种动作、17类构图与实际调用](MOTION.md) · [本版验证范围](V5.1-VERIFICATION.md)

**新增 C01 牛仔便装男性、C02 绿裙女性、C03 卡通卫衣儿童顾客**，配有已确认设计板、独立透明全身原图、同源半身取景、表情/姿态设计、profile及提示词。角色采用日常服装，与原品牌店员区分。

[创建、换衣、修改表情与动作的方法](CHARACTERS.md) · [角色素材与确认记录](../skills/corporate-training-motion/assets/characters/kgxc-customers-v1/catalog.json)

B2默认旁白及natural-ui-v1自然界面音效继续沿用。更新保留个人声音配置和既有课程；新顾客已验证静态全身、半身和图解站位，**自然走路、接物和关节动画需要该角色单独绑定与验证**。

</details>

## 5.0.3 — B2 默认、可选声音与自然界面音效

- 新安装默认已确认的 B2 教学男声；本机个人默认已按用户要求切换，既有安装更新继续保留个人选择。
- 配音脚本实际支持 VoiceDesign、九种 CustomVoice 预设和 Base 参考克隆；一次换声、设置默认、参考文本、改描述、交付速度、模型准备及完整内容检查见 VOICE.md。
- 原始生成速度和交付速度分别记录，保留原始 WAV；B2 默认 1.1 倍保音高交付，工作台正常 1× 播放。
- natural-ui-v1 覆盖 15 类动作、45 个常用 WAV，保留 100 个 Kenney CC0 来源素材与许可；旧噪声合成库不再作为默认。
- 新增逐项离线试听、30 秒动作试听片、动作起点/峰值/终点对齐和指定变体，按局部人声能量避让；旧计划与素材仍可恢复。

<details>
<summary>原主页说明与验证链接（发布时记录）</summary>

**默认 B2 清亮平和教学男声**，沿用已确认整课的声音描述与 1.1 倍保音高交付节奏。它是默认选项；也可以选择其他九种预设、用文字调整音色，或用自己的参考录音与逐字文本克隆声音。一次换声与“以后默认”分开保存；既有课程保留原录音。新安装默认 B2，更新保留个人选择，主动切换可用 `--voice-profile B2`。

[如何切换、克隆和修改配音](VOICE.md) · [B2 原始参考](../skills/corporate-training-motion/assets/voice/B2-reference.wav) · [实际声音配置](../skills/corporate-training-motion/assets/voice/profiles.json)

**音效改为 natural-ui-v1：15 类动作、45 个常用 WAV，另附 100 个 Kenney CC0 原始素材。** 覆盖点击、构建、移动、放大、缩小、出现、消失、旋转、增长、收拢、揭示、聚焦、确认、切换和提醒。常用素材经短切和柔化，取代上一版的滤波噪声生成器；动作对位、语音避让和静音留白可编辑。

[15 类动作有声试听 MP4](media/natural-ui-audition.mp4) · [45 个声音逐项试听 HTML](../skills/corporate-training-motion/assets/sfx/natural-ui-v1/audition.html)（下载后打开） · [音效库及替换方法](SOUND.md) · [本版验证范围](V5.0.3-VERIFICATION.md)

</details>

## 5.0.2 — 自动选路、动效接入与动作音效

- “继续制作”恢复当前阶段并返回 production_handoff，沿用有效确认；制作端负责实际选路、接入、选音和验证，课件与已完成工程保留各自状态。
- configure 按内容选择基础图解或内置动效，接入逐字、模糊、遮罩、渐变、描线、强调、镜头和缓动；特殊需求保留实际原生实现，缺失能力不被静默忽略。
- 旧通用画布可保留文字、位置、素材与时间轴后显式升级；自定义源码受保护，安装不自动迁移既有工程。
- 新增 soft-tactile-v1 的 7 类 21 个 WAV；按语义选音、同类轮换、稳定重现并支持留白，避免重复同一提示声。
- sfx-plan 与 sfx-mix 使用真实素材，保留原旁白和时间轴，输出音效分轨、混音与来源记录；新工程可在画面配置前依据实际构图时轴准备混音。
- 工程包携带动效依赖、许可、音效和对应制作工具，解压后可继续恢复、编辑与导出。实际验证范围见 V5.0.2-VERIFICATION.md。

<details>
<summary>原主页说明与验证链接（发布时记录）</summary>

在已知课程工程的对话中说“继续制作”，制作端会恢复已有确认，读取构图与导演需求，选择基础图解、内置动效或实际原生渲染，并接好当前阶段需要的动作。逐字、模糊、遮罩、渐变、描线、强调与镜头已接入，画面文字仍按整段编辑。新对话先提供课程工程目录即可。

5.0.2 曾使用 soft-tactile-v1：落位、位移、展开、聚焦、确认、转场、提醒共 7 类 21 个本地 WAV，按动作选择并轮换，支持留白。5.0.3 的新音效默认见上方；旧库保留用于历史课程。原始旁白和有效确认保留，已完成工程不因恢复自动重制。详见[选路说明](../skills/corporate-training-motion/references/30-renderer-selection.md)、[动作音效](../skills/corporate-training-motion/references/31-action-sound.md)和[本版验证](V5.0.2-VERIFICATION.md)。

</details>

## 5.0.0 — 逐字稿共同前段与独立交付分支

- 前置课程设计模块升级2.0：素材诊断、工作任务、目标、讲解方法与大纲确认后，单独编写并确认逐字稿。
- 逐字稿确认后分别进入课件或视频。课件交付实际PPTX/PDF/HTML及逐字稿即可完成；以后追加视频时保留课件和有效确认。
- 视频导演仅基于已确认逐字稿与原始素材，提供三个实际风格预览；确认画面与风格后生成配音与画面结合的MP4小样，确认小样后才能生成完整视频。
- 导出用途明确区分pilot与final，独立短小样可以导出自己的完整时间线；批准绑定冻结小样和共用方案，随后扩展整片不会覆盖原批准。
- 新版工作台显示分支、三个风格、小样播放器、确认说明与交付历史。恢复摘要直接携带分支请求、审阅原话和时间；更改独立课件不使视频确认失效。
- 工程包保存分支、导演、预览、审阅文件和原件；旧v4工程继续原流程，不自动改写或重渲。
- 增加分支隔离、真实视听样片、输入来源、确认版本与恢复回归。实际宿主验证范围见V5-VERIFICATION.md。

## 4.0.0 — 教学设计、持续工作台与恢复

- 联合安装现有电子课程设计模块，先完成素材诊断、工作任务、目标、内容取舍、示范和练习反馈，再进入视频制作。
- 建档与恢复默认打开工作台；新增设计、待确认、阶段审阅页面，保留视频编辑。
- 选择、说明、时间、产物版本和历史保存到工程文件；新对话从文件恢复，关联内容改变后提示复核。
- 六个阶段提供具体产物与关键选择；推荐不会自动成为确认，制作和导出检查实际已确认的前置阶段。
- 同包安装Codex与WorkBuddy，保留用户运行配置；工程包包含教学设计、确认记录和独立工作台启动器。

## 3.4.0 — 发布与安装适配

- 保留3.3已确认的教学、品牌、审核、字幕、Aiden原速、工作台和同步裁剪功能，明确用于酷果星创企业内部课程。
- 新增可重复执行的安装器、独立媒体环境、检查与快捷入口；本机配置移出仓库并保护用户已有值。
- 将依赖开发者工作区的R5/R8换课标题链路封装为内置资源与合成器，保留批准画面、声音和可编辑课名，并附Blender几何工程；打包图片/声音并将渲染输出目录改为工程相对路径。
- 工作台渲染器可使用安装器准备的Chromium；环境位置通过配置发现，避免硬依赖开发者的Chrome、Python和Node路径。
- 新增真实有声技术样例、中文同事文档、依赖锁定及安装回归。
- 一键安装默认自动部署Qwen3-TTS本地环境和固定版本模型，检查Aiden原速短句生成；保留官方项目链接；Blender列为人工安装准备项。
- 清理旧引用页中Azure默认值、包外片头路径和固定Chrome要求的冲突说明。
- 未重做既有课程、改写业务规则或自动批准课程内容。
