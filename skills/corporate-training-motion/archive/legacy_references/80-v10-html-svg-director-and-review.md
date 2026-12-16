# 2.3.0 去 PPT 化 Keynote 级动效导演与一屏铺满 HTML 审阅规范

> **最高权威声明**：本规范为 `2.3.0` 视频制作与验收的最高准则。当历史 6.x–2.2 文档与本规范冲突时，**一律以本规范为准**。

## 1. v2.3.0 六大核心升级（彻底根治 PPT/Excel 卡片感、原地淡入与硬切翻页）

1. **打破 PPT 母版壳子与卡片牢笼（去 PPT/Excel 感第一准则）**：
   - 不再全场机械套用 `renderSceneShell` 顶部标题栏 + 中间白底圆角 Div 卡片网格；
   - 鼓励使用无框全画幅剧场舞台（`data-wm-theater="full"`）、编排式动态排版（`WM.kineticMask` 蒙版破土字、大号数字滚轮、手绘划注）、真实 SVG 实物造型（带锯齿边/条码的真实热敏小票、带红章/抬头线的合规单据、刀切比例标尺、发光曲线管路）以及现代 CSS 景深模糊、径向聚光灯与玻璃质感。
2. **Keynote 级构件生命周期与 `Focus-to-Dock` 限额使用**：
   - **禁止卡片出生就焊死在网格角落原地淡入**；同时**严禁偷懒把 `WM.focusDockStage` 当万能模板反复复读**——单集硬上限 **≤ 2 次且严禁相邻两场连用**；多要点/多规则场景应交替采用标尺切割、实物单据、瀑布/天平算账、泳道接力、单卡盖章、摄像机巡游、横向胶片、3D 设备特写与无框动态排版等差异化形态；
   - 任意独立视觉构件用 **`WM.actor(id, { in, actions, out, magicId }, sT)`** 编排完整的「出现 → 多段动作（位移/缩放/弧线/虚化/换态）→ 退场」生命周期，彻底消灭 `if/else` 瞬间蒸发。
3. **虚拟摄像机镜头 + 有实体意义的跨场「Magic Move 2.0」**：
   - 复杂结构/多步骤推演用 **`WM.cameraRig(keyframes, sT, worldHtml, opts)`** 在大画布上做平滑推近（Zoom In 看细节）→ 横移（Pan 切节点）→ 拉远（Pull Out 看全景）；**常驻顶栏/眉标必须放 `opts.hudHtml` 不随镜头缩放，且推近幅度需留安全边距，抽帧目视核对无裁边**；
   - **Magic Move 2.0 必须传递真实视觉主角**：仅当相邻两场共享真实核心实体（如主数字块、核心单据/小票、设备、主图表模块，单端面积 `≥ 36,000 px²`）时才使用 `magic_move`（且上一场尾帧与下一场 `sT = 0` 均须渲染真实宽高）；**严禁在角落放带 `→` 的小字胶囊从底部飞到右上角敷衍**；话题切换或无共同实体时，改用 `diagonal_wipe` / `push_slide` / `depth_zoom` / `glass_sweep` / `shot_cut`。
4. **逐场景分段精绘 + 零空白画布 + 单一真源角色口型**：
   - 每场先在蓝图写明 `beat_visual_map`（第 1 句即有主视觉就位，连续 ≥ 2 句必有实质画面变化），每写完 1–2 个 `scenes/<scene_id>.js` 即用 `--scenes` 跑单场 `audit_live_preview.mjs` 验收（拦截空屏、步骤越界、全量叶子文本重叠），严禁一口气批处理写完十几个场景；
   - `lines.json` 的 `text` 严禁带 `角色名：` 前缀（说话人统一写 `role` + `speaker_id` + `speaker_label`）；实景门店场统一传 `WM.storeStage({ steps, actors }, sT)` 由 `steps` 自动驱动角色张嘴与气泡——旁白期间全员闭嘴无气泡，对话期间对应 `speaker_id` 准确开口。
5. **手机优先大字号与自然气口短字幕**：
   - 1920×1080 画布下：主标题 `48–64px`、聚焦标题 `40–52px`、正文/要点 `≥ 28–32px`、停靠摘要/刻度 `≥ 22–24px`、底部字幕 `40–44px`；字幕控制在 8–16 视觉字并保留 `%`/小数点/`+`。
6. **逐句声画强绑定 + 完整逐字稿保真**：
   - 每一句 `beat` 严格对应一个有因果的镜头或构件状态变化；已确认逐字稿保留率 `≥ 90%` 且核心数字/前提/算式零丢失。

## 2. 舞台开发准则

- **放开现代 CSS 表现力 + 确定性时间轴驱动**：放心使用现代 CSS（`clip-path`、`backdrop-filter`、`filter: blur/drop-shadow`、3D `perspective`、`color-mix`、渐变光带等），所有动画状态由 `st.sceneT` 与 `steps[k].speechStart` 确定性计算，确保 60fps 拖拽预览与 30fps MP4 导出逐帧一致；
- **黑名单零容忍**：严禁满屏静态白卡片原地淡入、严禁顶部 `1~20` 数字节拍条、严禁无业务意义的乱晃卡片、严禁 `if/else` 突兀蒸发闪切。

## 3. 交付闭环（Preview First → 门禁 A + 门禁 B）

1. 先执行 `node SKILL_DIR/scripts/check_visual_blueprint.py <blueprint.json>`（`version: "2.1.0"`）；
2. 编写 1 套语义化场景代码的导演 HTML（全部配色走 `var(--surface)` / `var(--ink)` / `var(--accent)` 等变量，严禁硬编码背景色）→ `build_live_preview.mjs` 打包内含 8 套实时风格切换栏的交互预览 → **只对默认选定的 1 套主风格跑 Chrome `audit_live_preview.mjs`（`0` 违规 + 抽查 `*_S / *_B / *_C.jpg`）**，其余风格交由用户在浏览器本地零成本切看对比，避免全量跑 8 套审计图浪费视觉 token；
3. 用户确定最终风格后（若不同于初审主风格，仅对定稿风格补做 1 次 `audit_live_preview.mjs` 快速比对确认），再用 `render_director_incremental.mjs` 并行压制单风格 MP4，运行 `verify_delivery.py --strict-ppt-guard --require-attached-pic`（门禁 A 全绿）与 `build_review_sheet.py`（门禁 B）完成交付。
