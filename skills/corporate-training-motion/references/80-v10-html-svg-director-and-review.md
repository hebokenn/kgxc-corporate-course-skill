# 11.0.0 HTML/SVG/3D 混合舞台、Magic Move 转场与三联帧审阅规范

> **最高权威声明**：本规范为 `11.0.0` 视频制作与验收的最高准则。当历史 6.x–10.x 文档与本规范冲突时，**一律以本规范为准**。

## 1. v11.0.0 相对 v10.1.0 的核心能力跃迁

1. **DOM 双舞台无缝转场 + 共享元素 Magic Move（FLIP）**：
   - `director_v11_dom_base.html`（并已同步回写至 `director_v10_dom_base.html`）内置双 DOM 舞台（`#dom-stage` / `#dom-stage-in`）与 `#dom-magic-layer`，正式打通 `window.renderDomBridge`。
   - 支持 `magic_move`（自动匹配前后两场同名 `data-magic="key"` 元素，跨场丝滑飞移形变）、`diagonal_wipe`、`push_slide`、`depth_zoom`、`glass_sweep`，顶栏/字幕/进度条 `#chrome-canvas` 全程锁定不动。
2. **双模式场景生命周期 + 精准混合媒体帧同步**：
   - 保持 `(st, t, steps, env) => htmlString` 极简写法；
   - 新增持久化对象写法 `{ theme?: 'dark'|'light', mount(el, env), update(el, st, t, steps, env), unmount?(el) }`，同场仅挂载一次 DOM，原生承载 `<video>` 录屏/AI 短片/实拍底片与持久化 SVG/Canvas；
   - 渲染器自动等待 `window.__WAIT_FRAME_READY__()`（调用 `WM.syncMediaElements` 精确 seek `<video data-wm-video-time>` 与 decode `<img>`），确保混合媒体 0 黑帧、0 错帧。
3. **16 套课程色板自动联动明暗双氛围（Light Editorial + 派生 Dark Keynote）**：
   - `render_director_incremental.mjs` 与 `build_live_preview.mjs` 自动读取本课 `project/palette-plan.json`（或 `--palette` / `epMeta.pal`）并注入 `director_v11_dom_base.html`；
   - 常规信息页自动继承本课抽到的 16 套高对比浅色色板之一（含专属底色、主辅色与柔光晕）；高潮/开篇/红线场声明 `theme: 'dark'` 时，自动按本课主辅色派生同色系深色极光舞台与高对比顶/底栏（还支持 `theme: 'dark-red' | 'dark-gold' | 'dark-emerald'` 按语义微调聚光色），彻底告别千课一色。
4. **物理弹簧内核 + 30 个高阶动效原语 + 默认 30fps**：
   - `WebMotion` 内置解析解阻尼弹簧 `WM.spring(sT, at, { preset: 'snappy'|'bouncy'|'smooth'|'heavy' })` 与 `WM.stagger`，新增 9 个商业/UI/3D/媒体原语（详见 [81-v10-web-motion-menu.md](81-v10-web-motion-menu.md)）；
   - `render_director_incremental.mjs` 默认 `30fps`（支持 `--fps 24` 兼容旧工程），推轨、3D 翻牌、弹簧回弹与转场全面丝滑。

## 2. 混合舞台开发契约（基于 `workbench/motion/director_v11_dom_base.html`）

1. **五层 1920×1080 舞台结构**：
   - `#store-canvas`（z-index 1）：仅在 `st.layoutKind === 'cinematic_store'` 时显示，用于绘制门店背景、可动人物与手持道具；
   - `#dom-stage`（z-index 2）：承载当前场景的 HTML/CSS + SVG + CSS3D + 混合媒体排版与 `WM.*` 动效；
   - `#dom-stage-in`（z-index 3）与 `#dom-magic-layer`（z-index 4）：仅在跨场转场桥接帧启用，负责进场舞台合成与 `data-magic` 共享元素飞移；
   - `#chrome-canvas`（z-index 5）：绘制固定静谧顶栏、单行字幕（`y = 988`）与底部分段进度条，自动随 `light`/`dark` 主题切换配色。
2. **确定性时间轴驱动（严禁依赖 CSS `transition` / `@keyframes` / `requestAnimationFrame`）**：
   - Chrome CDP 按帧调用 `window.renderFrame(frameIdx, t, data)` 截屏，所有动画与视频时间点均由 `st.sceneT` 纯函数计算。
3. **绝对禁止的过检作弊清单**：
   - 禁止在任何场景顶部或侧边添加与教学无关的 `1 2 3 ... N` 节拍数字条（`drawBeatRail` / `autoStepper`）；
   - 禁止提前在空白画布上画出未出场区域的悬空圆点/竖线（`beatCursor`）；
   - 禁止为了凑动态而给呆板白框统一套机械放大/上浮（`emphCard` / `beatPop`）或无意义深色跳块（`activeBand`）。

## 3. 3 场交互式 HTML 动效样板先行流程（Live Preview First）

在编写整集 15–30 个场景代码前，必须先完成以下闭环：
1. 从本课挑选 **3 个最具代表性的场景**：1 个实景门店/混合媒体页、1 个核心数据/算账信息图（优先 `WM.waterfallChart` / `WM.trendChart`）、1 个**高密度多要点/规则/案例页**（使用 `WM.stickyFocus` / `WM.cardStack` / `WM.filmstrip` / `WM.comparisonMatrix`）；
2. 编写这 3 场并配 1 处 `magic_move` 或 `diagonal_wipe` 转场，运行：
   ```bash
   node SKILL_DIR/scripts/build_live_preview.mjs --html <pilot.html> --out <pilot_preview.html> [--audio-dir <audio>] [--meta-json <meta.json>]
   ```
   生成**单文件可双击打开的交互式 HTML 实时动效预览页**（支持 60fps 实时播放真动效与跨场转场、进度条拖拽、0.5×/1×/1.5× 倍速、一键切场、A/B/C 节点快跳与可选配音同步），无需先等 FFmpeg 压片即可交用户直观拍板；
3. 确认动效丝滑度、审美质感与排版清晰度均过关后，将同一份导演 HTML 按 [网页级动效菜单](81-v10-web-motion-menu.md) 扩展至全片并压制正式 30fps MP4；终审时再通过 `build_review_sheet.py` 生成 MP4 三联帧过门禁 B。

## 4. 门禁 A 与门禁 B 的分工标准

- **门禁 A（`verify_delivery.py`）**：
  - 像素防死屏仅检测中段内容区（排除顶部 20% 与底部 20%），允许精致的局部 SVG/DOM 演进，仅在连续 `≥ 7.5s` 几乎零变化时拦截；
  - 客观硬门禁：音画解码、48kHz AAC、首帧封面与 `attached_pic`、单行无标点字幕、防抢跑、防开场剧透画满、走路飘移、文字压人、最小字号、实底不透、缺字白洞、以及 **`dom_overflow_violations`（容器文字溢出或撞入底部字幕区）**。
- **门禁 B（`build_review_sheet.py` 三联帧 + 台词审阅）**：
  - 每次交付前必须生成并实际查看 `review_triplets.html` 与 `review_overview_3x3.png`；
  - 逐场核验 4 条一票否决项：① 无过检外挂装饰；② A → B → C 随下方台词真实递进且动效有视觉吸引力；③ 非呆板白框堆字、无文字溢出/标签抄错、1 秒看清唯一视觉主角；④ 实景与深色高潮舞台洁净、首帧封面与尾句收尾干净无截断。
