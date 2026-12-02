# 9.0.0 杂志级信息层级、定制信息图与反套路视觉多样性规范

> **适用范围**：本规范与 [电影级导演引擎、强契约与交付硬门禁](60-v8-cinematic-director-and-gates.md) 共同构成 `9.0.0` 唯一权威规范。它确立了 **「杂志/Keynote 极简去框排版 + Vox/Kurzgesagt 定制信息图」融合标准（Plan C）**，专门根治 AI 在制课中的四大退化问题：**左右信息重复、双标题叠罗汉、随机漂浮胶囊贴纸、以及反复复用少量内置柱状图做排列组合（最小路径执行）**。

---

## 1. 借鉴的经典信息设计与多媒体学习原理

本规范并非主观审美偏好，而是将以下四套经典信息设计原理直接工程化为可校验的渲染约束与门禁：

1. **Richard Mayer 多媒体学习理论（Cognitive Theory of Multimedia Learning）**：
   - **冗余原则（Redundancy Principle）**：通过 **三通道分工（Triangulation）** 降低认知负荷——旁白讲故事与因果，主图形展比例与结构，画面文字仅作极简锚点；**严禁同屏用两套视觉载体复述同一组数据**（如左侧柱状图与右侧 KPI 卡片重复列出同一批数值）。
   - **信号原则（Signaling Principle）**：通过 **聚光灯降噪（Spotlight Dimming）** 引导视线——多条目并列时，讲到哪一项只高亮哪一项，其余条目自动退阶至 `24%–35%` 柔和透明态，消除“满屏高亮、目不暇接”。
   - **空间临近原则（Spatial Contiguity Principle）**：标注文字紧贴对象或以极细引导线（`drawLeaderLine`）、分组大括号（`drawGroupingBracket`）精确锚定，禁止用无指向的漂浮彩色胶囊到处乱贴。
   - **一致性原则（Coherence Principle）**：剔除无叙事作用的装饰边框、多重标题堆叠与杂乱视觉噪音，留白服务于主焦点。
2. **唯一视觉重心与三级信息层级（Rule of One + Visual Hierarchy）**：
   - **L1 观点大标题（每屏仅 1 套）**：采用无框杂志排版（左侧细竖标 + 轻眉标 + 单行强主张大标题 + 关键词柔光底衬），严禁“页眉标题 + 红胶囊副标 + 居中标题 + 漂浮蓝胶囊”叠加。
   - **L2 唯一视觉主角（占屏 60%–70%）**：每个信息场景只服务一个视觉主角，辅助区若留有空间，必须提供**更高一维的洞察、体感翻译或归因结论**，形成**「主从信息分工（不限定左右方位）」或居中放大留白**，绝不能机械把每页都塞进“左图右文”分栏。
   - **L3 语义标注（Callout）**：仅人物台词使用对话气泡；重点提示优先用细引导线、大括号、下划线或局部高光，不再把普通标题和行动清单塞进宽窄不一的圆角胶囊。
3. **12 栏网格、骨架节奏多样化与骨架先行防剧透（Editorial 12-Column Grid + Skeleton Rhythm）**：
   - 所有非实景信息页统一对齐 **12 栏网格（`x = 120..1800`，栏距 `24px`）**，按内容在多种构图骨架间自然切换，例如 **居中单主角大留白（`center_focus`）**、**全宽横向流/时间轴（`full_journey`）**、**上主视觉 + 下结论锚点（`top_hero_bottom_takeaway`）**、**左右分工并交替镜像（`grid_7_5` / `grid_5_7`）**、**双面对比（`split_compare`）**、**沉浸式大隐喻/实景画布（`full_bleed` / `store_wide`）**，严禁把整集信息页锁死成千篇一律的“左图右文”模板。
   - 对需要逐项揭示的行动清单或步骤页，在未讲到对应 Beat 前使用**虚线编号骨架槽（Skeleton-First）**保持版面重心稳健，既 100% 严守零剧透铁律，又避免半屏空荡荡、孤立飘标签。
4. **1080p 清晰可读底线、实景实底隔离与零装饰英文（Readability & Pure-Chinese Hygiene）**：
   - **最小清晰字号底线（1920×1080 画布）**：需要学员主动阅读的卡片/清单核心条目正文 **≥ 22px**（推荐 `24–26px`），副文/眉标/分组标签 **≥ 18px**（推荐 `20px`），禁止 `15–17px` 蚂蚁字；单侧空间宁可精简条数、不靠缩字硬塞。**必要小字豁免**：数据来源/口径表注（`footnote`）、图表坐标刻度（`axis`）、缩微道具屏内 UI（`prop_ui`）、圆点序号角标（`badge`）、底部分段进度条（`progress_bar`）与微缩注记（`micro`）按实际比例缩放，不触发字号拦截。
   - **实景叠卡必须 100% 实底，退阶绝不靠整卡降透明**：盖在门店实景、货架或纹理背景上的信息卡，底板强制实色不透明（禁 `rgba(..., <1)`）；做聚光灯退阶或非焦点弱化时，**严禁对带底板的卡片整体降低 `ctx.globalAlpha`**（会导致后面货架与色块直接透出糊住文字），而应保持实底、仅将内部文字与描边切换为实色中灰；门店实景里避免左右同时挂复述卡片挤压空间，并优先避开杂乱货架区。
   - **中文培训课禁用无意义装饰性英文（放行真实业务术语）**：眉标（eyebrow/kicker）、步骤编号、卡片标题与副标一律使用清晰中文，**严禁自造全大写英文装饰短语或版面套话标签**（如 `TRANSPARENCY KEYS`、`ROOT CAUSE`、`PILLAR 01`、`DRILL 01`、`STEP A`、`LAYER 01`、`DECISION FULCRUM`、`HIGH-SCORE SCRIPT`、`TRAINING CADENCE`、`HANDOUT`、`WORKBOOK`）；**正常英文产品/功能名与真实技术/业务缩写全部放行**（如 `iPhone`、`True Tone`、`Find My`、`Genius Bar`、`Spatial Audio`、`AppleCare+`、`MyCoach`、`OLED`、`HDMI`、`Wi-Fi`、`eSIM`、`NPS`、`WOW`、`SOP`、`KPI`、`A4`），英文或双语专项课亦可通过 `allow_english_terms` 显式放行。
5. **数据语义决定图形形态 & 对抗最小路径偷懒（Data-to-Visual Matching + Anti-Satisficing）**：
   - 流程和方法论高度复用，但**画面绝不做现有组件的排列组合**。按真实业务逻辑匹配图形语言：
     - 群体占比（如 `近 2/3`、`>60%`）→ **人像/图标点阵（Pictogram）**（Kurzgesagt 招牌，直给体感）；
     - 多项中文长标签排序对比 → **分组水平排序条 + 聚光灯（Spotlight Horizontal Bars）**；
     - 跨环节流程/流失断点 → **横向服务旅程断点图（Journey Funnel）**；
     - 行动打卡/步骤闭环 → **无框极简行动清单（Editorial Checklist + Skeleton Slots）**；
     - 业务专属机理/表单/对象 → **按本课业务现场定制原生 Canvas/SVG 图形（`custom:*`）**（如透明报价单、设备体检仪、对比天平、作业手册实物缩影等）。

---

## 2. 9.0.0 基础能力 + 低套路可选原语（`VisualMetaphors`）

> **重要解绑原则**：所有图表与板书原语均为**可选工具之一**，不再作为必须调用的硬契约。`drawSculptureBar`、`drawKpiRail`、`drawCumulativeStack`、`drawFloatingTag` 仅保留向后兼容与按需选用，**严禁默认把它们排列组合当作通用解题模子**；`drawFloatingTag` 不得用于常规主标题与行动清单，同屏漂浮胶囊总数 ≤ 2。

| 分类 | API | 定位与用法 |
| --- | --- | --- |
| **12 栏网格与可读底线** | `VM.GRID_12` / `VM.gridCols(startCol, spanCols)`<br>`VM.READABILITY` | 计算严格对齐 `120..1800` 的列起始 `x` 与宽度 `w`，并提供 1080p 最小清晰字号常量（正文 `≥ 22px`、副文 `≥ 18px`）与实底叠卡规范 |
| **静谧顶栏与 L1 标题** | `VM.drawQuietTopBar(ctx, logoImg, epLabel, epTitle, pal, opts)`<br>`VM.drawEditorialHeadline(ctx, x, y, kicker, headline, pal, opts)` | 静谧品牌眉栏 + 每屏唯一无框 L1 观点大标题（纯中文眉标，支持关键词柔光底衬） |
| **指向与归因 Callout** | `VM.drawLeaderLine(ctx, x1, y1, x2, y2, opts)`<br>`VM.drawGroupingBracket(ctx, x, yTop, yBot, targetX, opts)` | 将主图特定条目或分组直接连接到体感翻译/核心归因区（不限左右方位） |
| **低套路信息图（可选）** | `VM.drawSpotlightHorizontalBars(ctx, x, y, w, items, pal, opts)`<br>`VM.drawPictogramGrid(ctx, x, y, w, h, pal, opts)`<br>`VM.drawJourneyFunnel(ctx, x, y, w, steps, pal, opts)`<br>`VM.drawEditorialChecklist(ctx, x, y, w, items, pal, opts)` | 分别对应「分组水平排序 + 聚光灯」「人像/设备点阵」「横向旅程断点」「无框清单 + 防剧透骨架槽」（内置清晰字号与实底非透色退阶）；与业务定制 `custom:*` 图形搭配使用 |

---

## 3. 全集视觉多样性蓝图（写渲染代码前的必过前置关）

在全课分镜确认后、编写导演渲染 HTML 前，必须先为每集产出 `visual-blueprint.json` 并通过校验：

```bash
python3 SKILL_DIR/scripts/check_visual_blueprint.py <visual-blueprint.json> --markdown-out <visual-blueprint.md>
```

每个场景必须声明：
- `scene_id`、`layout_kind`、`layout_skeleton`（12 栏骨架，如 `center_focus` / `full_journey` / `top_hero_bottom_takeaway` / `grid_7_5` / `grid_5_7` / `split_compare` / `full_bleed` / `store_wide`）
- `l1_headline`（非实景场景必填唯一纯中文观点标题；禁无意义英文装饰）
- `primary_visual`（唯一主视觉形态；业务定制原生图形以 `custom:` 开头，如 `custom:repair_quote_sheet`）
- `secondary_role`（辅助区职责，严禁复述主图数据；可为 `none`、`insight_pictogram`、`bracket_attribution`、`custom:workbook_artifact` 等）
- `callout_style`（如 `leader_line` / `grouping_bracket` / `speaker_bubble` / `spotlight`）

**硬性反偷懒与反死板拦截规则**：
1. **同屏零数据复述**：辅助区不得重复展示主视觉同一组数值/指标；
2. **单集同形态上限**：内置单一图表原语（`sculpture_bar`、`horizontal_spotlight_bars`、`pictogram_grid`、`journey_funnel`、`kpi_rail` 等）同一集内**最多出现 1 次**；
3. **相邻非实景防克隆 + 骨架节奏多样性**：
   - 相邻两个非实景场景禁止复用相同的 `layout_skeleton` + `primary_visual`；
   - 同一种非实景版式骨架（尤其是 `grid_7_5` 这类左右分栏）**连续出现 ≤ 2 场**；
   - 单集非实景场景 ≥ 4 个时，任何单一版式骨架占比 **≤ 50%**，防止整集陷入机械分栏；
4. **必须包含业务现场定制图形**：当单集非实景信息场景 ≥ 4 个时，至少包含 **1 个 `custom:*` 业务定制视觉**，禁止整集纯靠内置原语排列组合；
5. **漂浮胶囊克制与纯中文洁净**：禁止 `floating_pill_wall`，单场景漂浮胶囊 `capsule_count <= 2`；标题与眉标禁止出现无业务意义的装饰性英文。

---

## 4. 9.0.0 导演遥测与门禁 A/B 升级

1. **运行期遥测（`DirectorStage.createFrameAuditor` + `mergeFrameAudits`）**：
   - `auditor.recordDataCarrier(carrierId, dataFingerprint, rect, kind)`：拦截同屏双载体复述同一组数据（`redundant_data_violations`）；
   - `auditor.recordHeadline(headlineId, rect, opts)` / `auditor.recordText(id, rect, kind, opts)`：拦截同屏叠加多套 L1 主标题（`double_headline_violations`）；传入可选 `{ text, fontSize, bgAlpha, cardAlpha }` 时，同步自动拦截**无意义装饰性英文（`decorative_english_violations`）**、**1080p 过小字号（`small_font_violations`，正文 `< 22px` / 副文 `< 18px`）** 与 **实景门店半透明叠卡透底（`translucent_overlay_violations`）**；
   - `auditor.recordVisualPattern(patternKind, { skeleton })`：跨整集（含分场景增量并行合并后）拦截内置图表重复超限、相邻构图克隆、**连续同骨架 > 2 场**与**单一骨架占比 > 50%**（`visual_pattern_violations`）。
2. **门禁 A 联动校验**：
   ```bash
   python3 SKILL_DIR/scripts/verify_delivery.py <final.mp4> \
     --srt <final.srt> --cover <cover.png> --timeline <timeline.json> \
     --render-audit <render_audit.json> --visual-blueprint <visual-blueprint.json> \
     --strict-ppt-guard --require-attached-pic
   ```
3. **门禁 B 新增「眯眼测试（Squint Test）」与清晰度否决核查**：
   实际查看抽帧成片时，以下任意一项不通过必须返修：
   - 画面中是否存在**两块区域重复展示同一组数据或文案**（含实景门店左右同时挂复述卡片）？
   - 眯眼看画面，能否 1 秒识别出**唯一的 L1 观点标题与唯一的视觉主角**（无双标题叠罗汉、无漂浮胶囊乱贴）？
   - 整集非实景信息页是否呈现出**多样的构图节奏（居中留白/全宽流程/上下分层/左右交替）与贴合业务的图形语言**，而非满篇“左图右文”或重复套柱图/卡片模子？
   - 卡片与清单文字是否**字号清晰（正文 ≥ 22px）、实底不透背后货架纹理、无莫名其妙的英文装饰词**？
