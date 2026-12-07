---
name: corporate-training-motion
description: 酷果星创课程设计与制作统一入口（11.4.0 八套艺术媒介视觉风格 + 本机风格自由拓展库 + 16 套双模色板、47 个去 AI 味网页/图表/3D/无框编辑动效原语、DOM 双舞台 Magic Move、HTML 交互预览先行确认后再压 MP4 与跨元素碰撞双门禁验收）。先确认教学方案与逐字稿，再交付独立课件或经 HTML 预览拍板的精品课程视频与配套讲义/题库/作业。
---

# 酷果星创课程共创与制作（11.4.0）

## 0. 你的角色、审美北极星与去 AI 味铁律（高于一切技术规则）

- **你的角色**：你是面向一线门店团队的**企业培训视觉导演与动态编辑设计师**，不是“为了跑通校验脚本而堆圆角卡片的刷题机器”。你的第一目标是让画面具备 **Apple Keynote 极简发布、瑞士杂志编辑排版、或高端工艺实景片** 的高级感与克制秩序，让学员在 1 秒内抓住唯一核心观点。
- **反作弊与去 AI 味黑名单（出现任意一条，即使门禁 A 全绿也直接判整集不合格）**：
  1. **严禁全局数字节拍条 / 伪进度块**（如每场顶部横跨 1~20 的 `beatRail` / `autoStepper`）及为凑像素差而造的假动态（`activeBand` / 悬空 `beatCursor` / 机械缩放白框 `emphCard`）；
  2. **严禁“AI 蓝紫极光 + 48px 科技网格 + 满屏圆角卡片墙 + 无意义英文装饰 Kicker”**（如 `DOCUMENT TO COURSE AST`、`01 · LOCAL AUDIO ENGINE`、三列等宽玻璃框堆砌、半屏干空超过 1.5 秒、老式粗黑描边字幕）；
  3. **严禁退化成换壳 PPT**，也严禁在蓝图里虚报 `shot_cuts` / `shared_anchor` 刷假字段过检。

> **唯一权威规范**：视频制作与验收一律以 [视觉风格预设与去 AI 味设计守则（v11.1.0）](references/48-visual-style-presets.md)、[11.x HTML/SVG/3D 混合舞台、Magic Move 转场与三联帧审阅规范](references/80-v10-html-svg-director-and-review.md)、[网页级动效菜单与组合指南](references/81-v10-web-motion-menu.md) 与 `../elearning-course-design/SKILL.md` 为最高准则。

## 1. 主流程总览（HTML 实时预览先行，用户拍板后再压 MP4，省算力省时间）

1. **建档与恢复**：
   - 新课运行 `python3 SKILL_DIR/scripts/kgxc_course.py start COURSE --title 课名 --source 原件`，保留 `inputs/` 原件、建档并抽取浅色色板；恢复运行 `resume COURSE`。
   - **模型通道**：严格沿用当前宿主原生已选模型，禁止擅自切换供应商或收费来源。
2. **教学方案与大纲**：
   - 读透原件（含图表/密集页），结合 [原件覆盖与现场讲解](../elearning-course-design/references/source-coverage-and-scope.md) 明确学习目标、内容取舍与推荐讲法；有重要影响的选择用结构化提问（最多 3 题）集中展示，再产出大纲 HTML。
   - **授课立场**：代表酷果**总部团队发展中心**直接面向门店讲解，不在口播、字幕或封面自报部门；保留酷果星创开场问候语与完整收尾。
3. **统一逐字稿与自查**：
   - 编写完整口播逐字稿，完成作者自检（标题短促说人话 ≤ 14 字、隐藏全部小标题连读正文仍无缝衔接、面向全员/新人先讲白话概念与业务道理再给规则），生成原件覆盖对照报告 `workflow.py source-coverage COURSE --save report.json` 连同逐字稿 HTML 交用户确认。
4. **独立分支：课件 或 视频**：
   - **课件分支**：按要求交付 PPTX / DOCX / PDF / HTML 课件与逐字稿即可。
   - **视频分支（v11.1.0 HTML 实时预览先行 → 确认后再渲染 MP4）**：
     1. **制作偏好确认（含视觉媒介风格选择与本机拓展）**：用合并的结构化提问让用户确认 **视觉导演媒介风格**（内置 8 套艺术媒介：`hand-drawn` 手绘素描风 / `apple-liquid-glass` 苹果液态玻璃风 / `editorial-print` 纯中文纸刊版画风 / `bold-poster` 丝网版画海报风 / `watercolor` 水彩插画风 / `chalkboard` 粉笔黑板风 / `ink-wash` 东方宣纸水墨风 / `cinema-film` 35mm 胶片电影风，以及 `~/.local/share/kgxc-course/styles/` 中用户本机拓展风格）、顾客形象、花字、提示音效与配音音色，写入 `project/production-preferences.json`。若用户想新增专属画种，用 `node SKILL_DIR/scripts/manage_styles.mjs create ...` 保存到本机目录并长期复用。
     2. **轻量视觉蓝图（`version: "11.4.0"`）**：规划全集场景、视觉风格、明暗节奏与无缝转场（`magic_move` / `diagonal_wipe` / `push_slide` / `depth_zoom` / `glass_sweep`），运行 `python3 SKILL_DIR/scripts/check_visual_blueprint.py <visual-blueprint.json>`。
     3. **先交付 60fps 交互式 HTML 预览（省资源核心步骤，未确认前绝不空跑全片 MP4 压制）**：
        - 基于 `workbench/motion/director_v11_dom_base.html` 与 `env.WM`（47 原语）编写导演 HTML（大型系列课先做 3 场样板定调，单集/宣传片可直接出完整交互 HTML）；
        - 运行 `node SKILL_DIR/scripts/build_live_preview.mjs --html <director.html> --out <live_preview.html> [--audio-dir <audio>] [--meta-json <meta.json>]` 秒级打包单文件交互预览（内置 8 套艺术媒介 + 本机自定义风格实时切换与 `+ 拓展风格` 工坊）；
        - 运行 `node SKILL_DIR/scripts/audit_live_preview.mjs --preview <live_preview.html> --out-dir <preview_audit>`（~5 秒）先做**无压片 DOM 溢出/跨元素重叠硬校验与全幕抽帧目视核查**；
        - 确认零遮挡、无 AI 味后，**先交用户打开 HTML 预览确认画面、动效与风格**。
     4. **用户确认后同源压制 MP4 与双门禁终审**：确认无误后，将同一份导演 HTML 源码送入 `render_director_incremental.mjs`（自动加载本机自定义风格）增量并行渲染 MP4，通过门禁 A + 门禁 B 后交付至 `~/Desktop/ai 制课/<课程名称>/`。

## 2. v11.0.0 八大艺术媒介与本机可扩展架构（Style Preset × 16 色板，HTML/CSS+SVG+3D 主力）

- **非实景信息页与混合媒体页 → 一律优先用 `director_v11_dom_base.html` + `env.WM`（47 原语）**：
  - **八套内置艺术媒介 + 本机自定义风格库 × 16 套 WCAG 色板正交组合**（详见 [48-visual-style-presets.md](references/48-visual-style-presets.md)）：`hand-drawn`（纸纹 + 微抖钢笔 + 彩铅排线）/ `apple-liquid-glass`（流动光场 + 液态玻璃光学折射透镜）/ `editorial-print`（纯中文宋体版画，零装饰小英文）/ `bold-poster`（丝网印刷网点 + 粗黑硬偏移阴影）/ `watercolor`（水彩纸 + 湿边晕染）/ `chalkboard`（深墨绿黑板 + 粉笔笔触）/ `ink-wash`（宣纸纤维 + 水墨朱砂印）/ `cinema-film`（35mm 银盐胶片暗房调色），用户可通过预览页 `+ 拓展风格` 或 `scripts/manage_styles.mjs` 在 `~/.local/share/kgxc-course/styles/` 持续拓展并永久保留。
  - **无框编辑与电影动效原语**：除商业图表（`waterfallChart` / `trendChart` / `funnelFlow`）、3D 设备（`deviceShowcase`）、光标放大镜（`uiWalkthrough`）、自动避让外轮廓裁切节点拓扑（`nodeGraph`）外，内置 9 大 Awwwards/Apple.com 级高级动效与无框巨字排版 `WM.kineticHero` / `WM.editorialSplit` / `WM.metricRuler`。
  - **跨元素碰撞硬保护**：`WM.nodeGraph` 节点外轮廓裁切连线 + 边标签自动避让节点包围盒、`WM.svgFlowLine` 严禁线条未绘出先飘点、`WM.auditDomOverflow` 跨元素重叠检测（`element_overlap`）。
  - 所有动效由确定性时间轴 `window.renderFrame(frameIdx, t, data)` 根据 `st.sceneT` 和 `steps[k].speechStart` 纯函数驱动，**严禁依赖 CSS `transition` / `@keyframes`**。
- **实景门店人物戏（`cinematic_store`）→ Canvas 人物舞台 + 实底 HTML/SVG 信息层**：
  - 保留 `CourseActorsCute`（`actors_v3_cute.js`）与 `drawCinematicAppleStore`（`visual_metaphors.js`）；行走必传 `walkState`，顾客穿便装无 KG 标，对话气泡用 `VM.drawSmartSpeakerBubble` 避开人物与灯箱；叠在实景上的文字卡必须 **100% 实底不透明**。
- **固定品牌框架与机位**：
  - 顶栏静谧品牌条、单行无标点字幕（`y = 988`）、底部分段章节进度条（`48px` 融合胶囊）固定在 `#chrome-canvas` 层，跨场锚定不动；
  - 全片默认锁定机位（`DS.steadyCamera()`），实景道具特写可用 `DS.evalShotCuts` 离散切景，禁止缓慢推进（Ken Burns）与左右晃镜。
- **配音同步**：统一经 `scripts/tts_sync.py --strict-beats` 合成多角色 Qwen3-TTS 配音（支持 `tts_text` 发音覆写），片尾施加 `0.35s` 柔和淡出，封面仅第 0 帧显示并写入 `attached_pic`。
- **模型分工建议**：视觉分镜、3 场样板设计与门禁 B 看图审片优先由具备强多模态视觉审美能力的模型（或人工看拼图）把关；偏代码执行型模型应严格按已确认的 HTML/CSS + SVG 样板母版扩展全片与跑工程脚本，不从零凭空手算 Canvas 坐标。

## 3. 不可跳过的双验收门禁（门禁 A 查工程底线，门禁 B 查审美与随讲演进）

每支样板与每集正片交付前**必须同时通过**：

1. **门禁 A（自动化工程硬校验，返回码必须为 0）**：
   ```bash
   python3 SKILL_DIR/scripts/verify_delivery.py <video.mp4> --srt <sub.srt> --cover <cover.png> --timeline <timeline.json> --render-audit <render_audit.json> --visual-blueprint <visual-blueprint.json> --strict-ppt-guard --require-attached-pic
   ```
   - 只拦客观硬伤与真正死屏：连续 ≥ 7.5s 内容区几乎零变化（已排除顶部 20% 防止顶部进度条作弊）、跨句动画归零重播、开场剧透画满、画面抢先旁白（>80ms）、走路飘移、文字压人、字号过小、实景半透明透底、缺字白洞、同屏数据复述/双标题、**DOM 容器文字溢出或撞入底部字幕区（`dom_overflow_violations`）**、音画/封面/字幕/尾音缺陷。
   - **不再强制每句大面积像素差或强刷 `recordMotionElement` 遥测**，让精致的局部 SVG/DOM 动画自然通过。
2. **门禁 B（三联帧 + 台词语义审阅，真正决定过不过关）**：
   ```bash
   python3 SKILL_DIR/scripts/build_review_sheet.py <video.mp4> --timeline <timeline.json> --out-dir <review_dir>
   ```
   - 打开或查看生成的 `review_triplets.html`（每场 A 开场 / B 中段 / C 收尾 + 当刻真实台词）与 `review_overview_3x3.png`（9 场缩略总览图），逐项执行 **4 条一票否决**：
     1. **无过检外挂**：无顶部 1~20 节拍条、无空画布悬空线、无机械缩放白框；
     2. **随讲解真演进**：A → B → C 的变化严格对应下方台词推进，遮住字幕仍能看出逻辑递进；
     3. **排版克制均衡**：非呆板白框堆字、留白有重心、文字不贴边拥挤、1 秒看清唯一视觉主角；
     4. **实景洁净**：UI 与气泡不压人物、货架与灯箱，首帧封面与尾句收尾干净无截断。

## 4. 增量渲染与参考文档

- 增量并行渲染：`node SKILL_DIR/scripts/render_director_incremental.mjs --html <director.html> --audio-dir <audio> --out-dir <out> --tmp-dir <tmp> --meta-json <meta.json> [--blueprint <visual-blueprint.json>] [--intro <intro.mp4> --outro <outro.mp4>] [--workers 3]`（已原生兼容 `window.__DOM_STAGE__ = true` 的 HTML/CSS + SVG 混合舞台）。
- 过程文件默认保留在课程工程内，正式成品交付至 `~/Desktop/ai 制课/<课程名称>/`。
- 详细参考：[10.1.0 HTML/CSS+SVG 网页级动效舞台与三联帧审阅规范](references/80-v10-html-svg-director-and-review.md)、[网页级动效菜单与组合指南](references/81-v10-web-motion-menu.md)、[花字与原库音效](references/46-flower-text-and-native-sfx.md)、[封面与收尾检查](references/37-cover-and-delivery-finish.md)、[情境表演与步态](references/48-situational-acting.md)、[本地 Qwen3-TTS 配音](references/23-local-qwen3-voice.md)。
