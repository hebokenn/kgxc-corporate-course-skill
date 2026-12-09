# 2.3.0 Keynote 级构件生命周期、镜头语言与动效原语菜单（`window.WebMotion` / `env.WM`）

> **设计原则（v2.3.1 最高优先级）**：**彻底消灭 PPT 母版壳子、Excel 卡片墙与 `focusDockStage` 模板复读！每一场都应逐场景独立分段设计，具备专属图形结构、从第 1 句即就位的主视觉、全量叶子文本零重叠，以及有真实主体承接的转场。**
> - **首选核心引擎（≥ 60% 场景必用）**：`WM.actor`（构件三段生命周期）+ `WM.cameraRig`（虚拟摄像机推拉摇移）+ `WM.svgMorph`（真实矢量形变）+ `WM.kineticMask`（动态排版）+ `WM.customRig` 现场原创 SVG/HTML 图形；
> - **限额原语（源码级硬门禁）**：**`WM.focusDockStage` 单集硬上限 ≤ 2 次且严禁相邻两场连用**；`conveyorGate` / `balanceLedger` / `moneyPipe` / `relayTrack` / `stampVerdict` / `radarZones` / `stage3D` 单集各最多用 **1 次**。

所有原语均内置于 `workbench/motion/web_motion_v10.js`（v2.3.0），放开现代 CSS 高级表现（`clip-path`、`backdrop-filter`、`filter: blur`、3D `perspective`、`color-mix`、径向聚光灯），动画数值由 `st.sceneT` 与 `steps[k].speechStart` 确定性计算，**严禁 `font-size < 22px` 的电脑小字**。

---

## 0. v2.3.0 Keynote 级核心导演引擎（绝对主力）

- **`WM.focusDockStage(items, sT, opts)` — 焦点放大 → 弧线缩小停靠（治“卡片生下来就焊死在网格角落”）**：
  - `items: [{ id, at, dockAt, flyDur?, dockRect: {x,y,w,h}, heroRect?, heroHtml, dockHtml, accent?, bg?, border?, magicId?, out? }]`
  - 效果：每项出场先占屏幕 C 位大特写（自动触发景深虚化 + 径向聚光灯），讲完后沿优雅二次贝塞尔弧线 + 轻微飞行倾角平滑缩小飞入指定停靠槽位（如左上角 1 号位），外框几何与圆角连续形变，内部从 `heroHtml` 详版无缝交叉切换为 `dockHtml` 摘要版（零拉伸零锯齿）。
- **`WM.actor(id, spec, sT)` — 构件三段生命周期（Build In → Multi-Keyframe Actions → Build Out）**：
  - `spec: { rect, radius?, z?, mode?, in: { at, dur, type: 'pop_center'|'mask_up'|'iris'|'slide_left'|'slide_right'|'drop_spring'|'flip_3d' }, actions: [{ at, to, rect?, scale?, rotate?, arc?, tilt?, opacity?, blur?, radius?, z?, mode?, ease? }], out?: { at, dur, type: 'shrink_out'|'blur_fade'|'slide_up'|'slide_left'|'clip_collapse' }, magicId? }`
  - 效果：任何独立物体/单据/徽章/公式/结论条都拥有完整的出现、任意次空间移动变形与优雅退场。
- **`WM.cameraRig(keyframes, sT, worldHtml, opts)` — 虚拟摄像机推拉摇移**：
  - `keyframes: [{ at, dur?, x, y, zoom, rotate?, ease? }]`
  - 效果：在大画布上平滑推近特写（`zoom: 1.5~1.8`）、横摇切换焦点、拉远展示全景（`zoom: 1.0`），彻底打破 1920×1080 死框。
  - **防裁边硬规范**：顶部常驻上下文、章节眉标或全局徽章**一律放进 `opts.hudHtml`**（固定在镜头外层，不随镜头缩放裁切）；非超大世界画布场景下推近幅度控制在安全边距内（如 `zoom ≤ 1.06` 或在 `worldW/worldH` 留出余量），并在抽帧目视审阅时必检四角边缘无裁字。
- **`WM.svgMorph(pointsA, pointsB, progress, opts)` — 确定性 SVG 路径形变**：
  - 传入两组任意顶点数的多边形点列，零外部依赖自动重采样并插值输出平滑闭合 SVG `d` 路径。
- **`WM.kineticMask(html, sT, at, opts)` & `WM.spotlightBackdrop(focusRect, strength, opts)`**：
  - 蒙版破土动态排版（带轻微速度倾角）+ 电影感全屏无边径向聚光灯遮罩；搭配 Apple Keynote 物理缓动 `WM.easeApple` / `WM.easeAppleInOut` / `WM.easeBackOut`。
- **跨场 Magic Move 2.0（`data-magic="shared_key"`）**：
  - 仅在上一场与下一场共享**真实核心视觉实体**（如主数字块、核心单据/小票、设备、主图表模块，至少一端面积 `≥ 36,000 px²`）时标注相同 `data-magic="key"`；**严禁用带 `→` 的角落小胶囊敷衍，也严禁连续 3 场复用相同“底部→右上角”轨迹**；无共同实体时改用 `diagonal_wipe` / `push_slide` / `depth_zoom` / `glass_sweep` / `shot_cut`。
  - **配对必检规范**：带 `data-magic` 的共享锚点必须在**上一场收尾帧**和**下一场第 0 帧（`sT = 0`）**都已渲染出真实宽高（不可在 `sT = 0` 时 `display:none` 或 `width:0` 隐藏），否则跨场桥接阶段无法测得目标几何导致配对落空。
- **`WM.customRig(id, progress, stateTag, innerHtml, opts)` / `WM.svgDrawStyle` / `WM.clipRevealStyle` / `WM.enterStyle` / `WM.storeStage`**：
  - 定制图形审计包装器与门店实景角色舞台，全兼容保留。

## 1. 可选预置物理原语（单集每个最多使用 1 次，严禁硬塞不匹配业务）

1. **`WM.conveyorGate(items, sT, opts)`** — 订单审核 / 合规红线传送带闸机
   - `items: [{ id, title, tag?, status: 'pass'|'review'|'block', at, reason?, verdictLabel? }]`
   - 动作过程：工单随传送带滑入中部扫描闸机 → 扫描激光下跳检测 → 放行单向右入库 / 复核单向下分流 / 违规单触发红牌栏杆物理砸落阻截并退场，顶部仅高亮当前在检项。
2. **`WM.balanceLedger(cfg, sT, opts)`** — 杠杆天平算账 / 成本收益对比秤
   - `cfg: { leftLabel, rightLabel, maxScale?, items: [{ side: 'left'|'right', label, amount, weight?, display?, at }], summaryTitle?, footerNote? }`
   - 动作过程：筹码块按讲稿时间掉落到左右吊盘，实时压低重侧秤杆角度并滚动累加净差额与右侧明细。
3. **`WM.moneyPipe(cfg, sT, opts)`** — 资金回流 / 返利池 / 结算流转管线
   - `cfg: { nodes: [{ id, x, y, title, sub?, tone?, baseFill? }], flows: [{ from, to, label, packetLabel?, amount?, at, dur?, mode?: 'loop'|'direct'|'leak', fillGain? }] }`
   - 动作过程：矢量管道生长，密封金币/资金胶囊沿曲线脉冲流动，到达目标舱后实时抬升储液液位。
4. **`WM.relayTrack(cfg, sT, opts)`** — 多角色协同接力 / 卡点排障轨道
   - `cfg: { lanes: [{ id, label, color? }], stations: [{ id, lane, xFrac, label, at, status?: 'ok'|'jam', jamNote?, resolveAt?, resolveNote? }] }`
   - 动作过程：发光接力信号棒跨角色泳道穿行推进，遇到堵点亮红警示，触达解决节点后弹绿解除阻塞继续奔赴下一棒。
5. **`WM.stampVerdict(cards, sT, opts)`** — 单卡聚焦翻阅 & 物理盖章判正误（替代多误区平铺网）
   - `cards: [{ id, tag?, title, detail, verdict: 'ok'|'bad'|'warn', verdictLabel, at, stampAt?, fixNote? }]`
   - 动作过程：顶部仅留微小已判编号点（1✓ 2✕），画面正中同一时刻只展示 **1 张当前病例/案例卡**，讲到定性句时倾斜大印章弹簧砸落并展开纠偏动作，切下一条即流畅轮替。
6. **`WM.radarZones(cfg, sT, opts)`** — 同心波纹分区与多维信号雷达
   - `cfg: { centerLabel?, zones: [{ rFrac, label, at, color? }], signals: [{ angleDeg, rFrac, label, sub?, at, status }] }`
   - 动作过程：分层半径圈随口播渐次扩开，信号点弹出并沿象限自动引出不碰撞的精简标签。
7. **`WM.stage3D(cfg, sT, opts)`** — 确定性 CSS 3D 多平面景深舞台
   - `cfg: { cameraStops: [{ at, dur?, rx, ry, tz?, tx?, ty? }], grid?: boolean, layers: [{ html, x, y, z, rx?, ry?, w?, enterAt?, exitAt? }] }`
   - 动作过程：支持三维透视斜视角与空间平面分层入场，切视角时平滑 spring 到新机位后锁定不晃动。
8. **`WM.storeStage(cfg, sT, opts)`** — **统一 HTML/SVG 门店实景角色舞台（全片唯一实景写法）**
   - `cfg: { backdrop?: 'apple_zone'|'service_desk'|'smb_meeting', signTitle?, tableProp?: 'iphone'|'ipad'|'macbook', steps, actors: [{ id, preset, roleLabel?, fromX, toX, walkStart?, facing?, mood?, gesture?, prop?, at? }], focusDevice?: { at, end?, device?, screenHtml, actions? } }`
   - **单一真源口型驱动（强制）**：传入当前场景的 `steps`（`lines.json` 每句标明 `role` 与 `speaker_id`，旁白 `role: 'narrator'` 无 `speaker_id`），引擎自动驱动对应 `actor.id` 在 `[speechStart, speechEnd]` 准时张嘴、弹气泡并让同场其他角色朝向说话人；**旁白期间全员闭嘴无气泡，严禁手工往角色 `dialog` 塞 `narrator: true`**。

---

## 0. 物理弹簧内核与跨场转场（所有场景通用）

- **`WM.spring(sT, at, { preset: 'snappy' | 'bouncy' | 'smooth' | 'heavy' })`**：解析解确定性阻尼弹簧，带克制物理过冲与惯性；
- **`WM.springVal(from, to, sT, at, opts)`** / **`WM.stagger(index, baseAt, step)`**：弹簧插值与交错节奏器；
- **DOM 双舞台无缝转场**（在蓝图 `transition_in` 中声明）：
  - `magic_move`：前后两场给共享核心元素标 `data-magic="key"`，自动跨场飞移形变；
  - `diagonal_wipe`（斜切幕布）、`push_slide`（带景深微缩推轨）、`depth_zoom`（景深层次切景）、`glass_sweep`（光带扫屏）。

---

## 9 大教学场景 → 30 个可自由组合的动效原语

### 1. 章节开篇 / 抛出大命题 / 暗夜高潮收束
- **`WM.chapterOpener(numStr, title, subtitle, sT, at, opts)`**：超大浅色章节号 + 基线遮罩弹起 + 品牌细线横扫。
- **`WM.impactStamp(text, subtext, sT, at, opts)`** *(v11 新增)*：发布会级冲击金句/红线印章——从大到小弹簧砸落 + 径向微光光环扩散，搭配 `theme: 'dark'` 效果极炸。
- **`WM.curtainWipe(html, progress, { mode: 'left' | 'up' | 'diagonal' })`**：幕布或斜切 `clip-path` 揭幕。
- **`WM.marquee(words, sT, { speed, reverse })`**：双行反向匀速慢滚行业词/痛点词带。
- **`WM.parallaxStyle(sT, speed, 'x' | 'y', base)`**：多速视差分层景深。

### 2. 讲核心金句 / 底层逻辑 / 必须记住的一句话
- **`WM.lightUpText(text, sT, at, dur, opts)`**：Apple 官网经典逐词灰度点亮。
- **`WM.maskLine(html, sT, at, opts)` / `WM.splitWords(words, sT, at, opts)`**：基线裁切线利落拉出 / 逐词交错拉出。
- **`WM.slotWord(words, activeFloat, opts)`**：机械翻页滚轮换词。
- **`WM.highlighter(text, sT, at, dur, opts)` + `WM.svgRoughUnderline(w, p)`**：荧光笔扫涂 + SVG 手绘波浪下划线。

### 3. 讲多条规则 / 政策红线 / 长清单（≥ 4 条，严禁铺满屏白框）
- **`WM.stickyFocus(items, activeIdx, transP, opts)`**：左侧固定总览索引 + 右侧单条主角舞台。
- **`WM.cardStack(items, activeFloat, opts)`**：Apple / GSAP 堆叠抽卡，旧卡缩小上收叠后。
- **`WM.accordion(items, activeIdx, openP, opts)`**：CSS Grid `0fr → 1fr` 平滑手风琴。
- **`WM.focusPill(items, activeFloat, opts)`**：Linear / Vercel 虚拟光标胶囊滑选。

### 4. 讲多案例 / 协作架构 / 多步骤流程
- **`WM.nodeGraph(nodes, edges, sT, opts)`** *(v11 新增)*：平滑贝塞尔曲线协作拓扑图 + 节点弹簧弹出 + 方向箭头 + 多路发光信号数据包沿曲线流动。
- **`WM.filmstrip(items, activeFloat, opts)`**：横向胶片推轨，当前案例居中放大，上下项左右露边预告。
- **`WM.svgFlowLine(points, progress, { pulseProgress })`**：轻量化折线路径生长 + 信号光点。

### 5. 讲价格差 / 算账 / 趋势增长 / 转化漏斗
- **`WM.waterfallChart(items, sT, at, opts)`** *(v11 新增)*：售价/补贴/成本/净利**动态瀑布桥接图**，逐柱弹簧生长 + 桥接虚线 + 正负语义色。
- **`WM.trendChart(series, sT, at, opts)`** *(v11 新增)*：平滑 SVG **折线/面积图**生长 + 游标光点沿曲线滑动 + 实时跟随悬浮数值气泡。
- **`WM.funnelFlow(stages, sT, at, opts)`** *(v11 新增)*：阶梯**转化漏斗与分流图** + 转化率指标。
- **`WM.odometer(targetStr, progress, opts)`**：纵列数字滚轮计数器。
- **`WM.radialGauge(percent, progress, opts)`**：SVG 环形进度弧 + 中心大号数字。

### 6. 讲误区纠偏 / 方案横评 / 错误 vs 标准话术
- **`WM.comparisonMatrix(cols, rows, activeRowFloat, opts)`** *(v11 新增)*：动态**逐行扫光对比矩阵** + 对勾/红叉徽章，专治多维度方案或权益横评。
- **`WM.curtainCompare(beforeHtml, afterHtml, progress, opts)`**：拉帘前后对比滑杆。
- **`WM.flipCard(frontHtml, backHtml, progress, opts)`**：3D 翻转牌（`rotateY(180deg)`）。
- **`WM.svgRedStrike(w, h, p)`**：SVG 粗红叉/横线利落划除错法。

### 7. 讲产品卖点 / 3D 设备 / 系统操作演示
- **`WM.deviceShowcase(screenHtml, sT, opts)`** *(v11 新增)*：**CSS 3D 悬浮设备扫光台**（`iphone` / `ipad` / `macbook` 逼真机身 + 3D 倾角微浮 + 动态金属玻璃扫光）。
- **`WM.uiWalkthrough(screenHtml, actions, sT, opts)`** *(v11 新增)*：**交互界面操作演示器**（平滑光标轨迹 → 点击涟漪波纹 → 圆形放大镜局部特写 → 弹簧 Toast 反馈）。
- **`WM.chatMockup(messages, sT, opts)`**：极简微信/小程序对话微交互气泡。

### 8. 讲多维度总览 / 体系框架 / 能力矩阵
- **`WM.bentoCell(html, isActive, { span, spotX, spotY })`**：Bento Grid 非对称拼图 + 径向聚光灯。

### 9. 混合实拍 / 录屏 / AI 短片 / 产品大图包装
- **`WM.mediaStage(mediaSpec, sT, opts)`** *(v11 新增)*：支持 `image` 与 `video`（自动确定性帧同步）+ 暗角保护层 + 弹簧坐标标注针 `pins` + 叠加文案层。

---

## 高级组合示范（鼓励自由混搭 + 跨场衔接）

- **高潮开篇 → 算账拆解**：Scene 1 用 `theme: 'dark'` + `WM.impactStamp` 抛出核心数字（标 `data-magic="hero-num"`）→ `transition_in: "magic_move"` 无缝飞入 Scene 2 的 `WM.waterfallChart` 逐项拆账。
- **产品与系统操作**：`theme: 'dark'` + 左侧 `WM.deviceShowcase`（3D iPhone 扫光）+ 右侧 `WM.uiWalkthrough`（光标点击 + 圆形放大镜 + Toast 成功提示）。
- **经营复盘与方案横评**：`WM.trendChart` 趋势游标演进 + `WM.funnelFlow` 拆解转化卡点 → `diagonal_wipe` 切入 `WM.comparisonMatrix` 逐行亮出标准动作。
