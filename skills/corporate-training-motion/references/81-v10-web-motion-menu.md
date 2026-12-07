# 11.0.0 网页级动效菜单与组合指南（`window.WebMotion` / `env.WM`，30 原语）

> **设计原则**：门店培训视频不是死板的 Word/PPT，而是面向一线伙伴的**Apple 发布会级互动网页与商业动态信息图作品**。
> 本清单采用 **「菜单式自由选型与大胆组合 + 两条防退化底线」**：
> - **正向自由选型**：鼓励跨类混搭、明暗节奏交替（Light Editorial + Dark Keynote 高潮）与跨场 `data-magic` 无缝飞移转场；
> - **两条防退化底线**：
>   1. 任何非实景信息页**严禁整页只有白框 + 简单 `opacity` 淡入**，每场至少调用 1 种实质动效原语（`WM.*` 或原生 SVG 路径/标尺）；
>   2. **相邻两场不重复同一种主舞台动效结构**，让全片保持持续的视觉新鲜感与吸睛节奏。

所有原语已内置于 `workbench/motion/web_motion_v10.js`（v11.0.0，由 `director_v11_dom_base.html` 自动挂载为 `window.WebMotion` / `env.WM`），全部自动适配浅色与 `theme: 'dark'` 深色舞台，**全部为纯函数确定性驱动，严禁使用 CSS `transition` 或 `@keyframes`。**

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
