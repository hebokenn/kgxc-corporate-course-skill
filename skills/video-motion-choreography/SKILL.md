---
name: video-motion-choreography
description: 【导演子模块 · Step 4.3 动效编排与镜头节奏 v2.0】在 Step 4.2 视觉构图确定后调用。底座已自动注入 window.MotionChoreo，唯一负责物理缓动、镜头缓推/聚焦、错峰入场与结尾清场，彻底告别静态 PPT 淡入。
---

# 动效编排与镜头节奏 Skill（`video-motion-choreography` v2.0）

> **在导演链路中的顺序**：**Step 4.3**（位于 Step 4.2 `video-layout-aesthetics` 构图定型之后、Step 4.4 声音卡点与 Step 4.5 `video-asset-visual-qa` 质检之前）。
> **底座自动注入**：`lib/motion_primitives.js`（`window.MotionChoreo`）已由 `build_scene_preview.mjs` 与 `render_director_incremental.mjs` **自动内联进渲染底座**，各场景脚本可直接调用，并自动向底座上报真实镜头状态（不再触发 `steadyCamera` 误报）。

## 1. 告别静态 PPT 的四条动效铁律

1. **禁止纯透明度切页**：每场主视觉与卡片入场必须带位移、缩放或遮罩揭示（`springCardStyle`、`elevatedSlideStyle`、`matteRevealStyle`），严禁只改 `opacity: 0 → 1`。
2. **全生命周期闭环（进场 → 停留微动 → 退场/清场）**：
   - **进场期**：按口播先后错峰（`staggerProgress`）落位；
   - **停留阅读期**：M1 实景图默认配 `kenBurnsStyle` 缓推，手机真机配 `spotlightLensStyle` 局部聚焦放大，多卡片用 `spotlightFocus` 做焦点抬升与非焦点轻压；
   - **退场与结尾清场期**：进入尾句时前序元素必须调用 `outroClearStyle` 平滑清场。
3. **贴字动态强调**：反例删除线用 `strikeProgress` 驱动 `--strike-progress: 0 → 1`，关键词用 `highlightWipeStyle` 扫光。
4. **帧级确定性驱动**：所有动效严格由 `(frame, t)` 确定性计算，确保预演与导出 100% 一致。

## 2. 底座内置 `window.MotionChoreo` 容器动效原语

- `springCardStyle(p, distY)`：弹簧位移+缩放入场
- `elevatedSlideStyle(p, dir, distPx)`：侧向滑入+轻抬（适合对话浮层、手机真机）
- `matteRevealStyle(p, dir, distPx)`：遮罩揭示
- `kenBurnsStyle(sceneProgress, from, to, panX, panY)`：实景慢推（自动上报镜头运动）
- `spotlightLensStyle(p, zoomTo, focusYOffsetPx)`：真机局部聚光灯缩放（自动上报镜头运动）
- `strikeProgress(localT, dur)` / `highlightWipeStyle(p)` / `spotlightFocus(isActive)` / `outroClearStyle(outroProgress)`

## 3. 开放创作与通用物理原子原语（专用于 M4 逻辑机制场，严禁被清单锁死）

在 M4（`.vla-mechanism-stage`）场次中，严禁只用 `springCardStyle` 把文字卡弹进来就结束，同时**严禁把内置原语当成封闭菜单导致所有视频千篇一律**：

- **开放创作铁律**：底座跑在 1920×1080 无头 Chrome 中，**鼓励按编剧定制的物理隐喻自由组合 SVG 滤镜、CSS 3D 透视（`perspective` / `rotateX/Y`）或 HTML5 Canvas 绘制任意图形动画**，只要满足两个硬条件：① 全部由 `(frame, t)` 确定性计算（禁用 `Math.random()`、CSS `transition` 与 `requestAnimationFrame`）；② 同步更新元件的 `data-mechanism-node` 与 `data-state` 属性供 Step 4.5 质检验证。
- **通用物理原子原语（百搭任意题材，可自由拼装）**：
  - `pathFlowStyle(progress, totalLength, glowColor)`：任意 SVG 路径生长、电流/动线/轨迹导通与回退
  - `flip3DStyle(p, axis)`：3D 透视翻转（正反面切换、概念反转、立体层叠）
  - `tiltBalanceStyle(angleDeg, p)`：天平倾角、杠杆摆动、指针偏转与弹性阻尼
  - `rippleBurstStyle(p, color)`：波纹扩散、雷达命中脉冲、声波涟漪
  - `dominoChainStyle(localT, index, stepSec)`：多米诺连锁推倒、阶梯递进与中途阻断
  - `orbitPositionStyle(angleDeg, radiusX, radiusY)`：飞轮循环、轨道公转与焦点围绕
  - `countUpValue(from, to, p, decimals)`：确定性数值滚动计数（用于金额、百分比、倒计时、温度计读数）
  - `cameraShakeStyle(p, amplitudePx)`：冲击/阻断瞬间的舞台微震（自动上报镜头运动）
- **常用业务快捷脚手架（仅作快速起手，非强制模板）**：
  - `switchToggleStyle(isOn, transitionP)` / `gateLockStyle(status, pulseP)` / `gaugeLevelStyle(fromPct, toPct, p)` / `stampImpactStyle(p)` / `splitCompareStyle(p, side)`

## 4. 双段居中运镜与退场清场法则（告别半屏长时间空洞）

凡是包含“前段铺垫/反例/红线 → 后段落地/正解/示范”的两阶段场景（含 M3 双栏对比、M4 左右机制演绎），**严禁**从第 0 秒就把画面硬切成左右两半导致右侧长时间大面积留白：

1. **第一阶段先居中聚焦**：口播前半段时，将主舞台/左半主体通过确定性水平位移（如 SVG `panX` 或容器 `translateX`）平滑偏置到画面视觉中心，让观众注意力聚焦在正在演绎的动作上；
2. **前段演完即退场/退居次要**：前段信息讲完后，已完成的反例或红线组执行明确的退场位移与淡出（或降权压暗），不留在画面里抢主视觉；
3. **画布平滑左移，后段主角居中落位**：进入后段口播时，镜头/画布平滑左移（用 `easeOutCubic` / `easeInOutCubic` 帧级计算），把核心主角（如顾客 + 自主评价手机、真机高亮示范区）带到画面中心完成终态定格；
4. **多图层运镜同步**：若同时存在 SVG 舞台与前置人物 `<canvas>`，两者必须共享同一确定性 `panX` 曲线，保证角色脚底与地面层严格锁定、绝不漂移错位。

## 5. 创意动效 Showreel 级连续转场与镜头语言（红线 · 永久固化）

为避免每幕都是孤立的“淡入 → 静止 → 硬切”产生机械 PPT 感，后续制作默认引入以下连续镜头语言：

1. **幕间与段间无缝形态转场**：
   - 优先使用 **形态变形（Morph，如文档拉伸展开成 16:9 电影视口）**、**斜切光刃/画风扫过（Diagonal Clip-Path Wipe）**、**缓推变焦（Dolly Zoom）** 与 **水平连续长镜头推拉** 连接前后两段内容，减少生硬黑屏硬切。
2. **全画布级动效，拒绝“方框内小动画”**：
   - 运镜、缩放与揭示动画应直接作用于整个 `1920×1080` 画布或超大视觉主角，而不是把零散小动效关在各自独立的方框卡片里。
3. **物理弹性与有机呼吸感**：
   - 主体入场与柱体/数字生长优先使用带阻尼回弹的确定性弹簧函数（`1 - exp(-k*t) * cos(w*t)`）与 `easeInOutCubic` 运镜；声波、流光路径与聚光灯在停留期保持柔和连续微动，确保每一秒画面都是活的。

