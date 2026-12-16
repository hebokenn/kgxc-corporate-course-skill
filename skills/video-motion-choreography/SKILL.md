---
name: video-motion-choreography
description: 【导演子模块 · Step 4.3 子场景连续动效与镜头节奏 v4.5】在 Step 4.2 构图定型后调用。唯一裁决连续运镜、共享元素锚点延续（T13 最高优先级）、SVG pathLength=1000 精准画线与端点绑定、迪士尼原语落地、按词卡点（DS.phraseTime）与单调焦点锁存，严禁整屏硬切与 CSS transition。
---

# 动效编排与镜头节奏 Skill（`video-motion-choreography` v4.5）

> **顺序**：Step 4.3（构图定型后调用）。唯一真相源位于 `.agents/skills/_shared/runtime/motion/motion_primitives.js`（`window.MotionChoreo` v3.7，旧路径 `lib/motion_primitives.js` 保持软链兼容），可选数学防错与标准 AR 叠加层位于 `.agents/skills/_shared/runtime/styles/artkit.js`（`window.ArtKit`，非僵化按需调用，不锁死创作），所有动效 100% 由 `(frame, t)` 纯函数驱动。

## 0. 反 PPT 两大基础导演范式（默认替代 `flex` 多栏平铺 + `opacity` 淡入）

凡是多要点复盘、步骤拆解或案例对比场，**优先直接调用以下两个零心智负担原语**，让写连续运镜比写三栏 PPT 更短：
1. **声明式虚拟摄影机 `MC.cameraRigStyle(sT, keyframes)`**：传入 `[{ t, x, y, scale, rotate }]` 关键帧数组，驱动整幅舞台或空间画布做真实推拉横移（替代整场机位锁死不动）。
2. **单焦点接力演进 `MC.singleFocusRelay(sT, itemStarts, opts)`**：自动管理每个焦点的三态——未讲到前严格 `hidden`（`opacity: 0`，零幽灵占位）→ 当前主角居中放大独舞（`hero`）→ 下一项进场时前项平滑缩移至归档位（`archived`），末拍按 `settleAllAt` 齐整收束（彻底替代多栏静置依次点亮）。

## 1. 六条动效红线（首尾锁定）

1. **严禁整屏硬切、场间闪白与假运镜**：禁止 `if (phase === N) return ...` 或 `≥ 2` 处 `display:${phase ? ... : 'none'}` 翻页；**除整集最后一个场景尾拍外，中间场次禁止对整屏底板调用 `outroClearStyle` 淡出成空白底色**（防止下一场第 0 帧跳出造成场间闪烁，只做前景轻退或直接用 `T1–T13` 衔接）；禁止手写与原语冲突的双重 `visibility:hidden` 截断；禁止只调 `MC.reportCameraState({ moving: true })` 却无真实 DOM `transform` 变化；每场至少真实调用 `≥ 1` 个 `MotionChoreo` 原语或 `WM.*` 物理舞台组件。
2. **共享元素锚点延续（T13）优先于整屏覆写转场（严禁洗屏重画同一概念）**：
   - 当 Shot N 尾拍与 Shot N+1 首拍共享同一个核心实体或阶段（如 S01 尾拍刚铺下“第一阶安心石”，S02 展开“01/02/03 三阶安心石”；或局部节点拉远展露全景矩阵），**严禁使用 `T8` 表盘扇扫 / `T4` 色块推挤 / `T10` 百叶窗把前屏抹掉再重画一遍**！
   - 必须优先调用 **`T13` `MC.transitionSharedAnchor(p, from, to)`** 或 **`MC.svgViewBoxLerp(p, fromBox, toBox)`**：先将冗余旧区平滑淡出/上推离场，保留该共享核心锚点，直接通过连续位移/缩放将其过渡到下一幕目标位，再顺势长出新增阶段！
3. **SVG 画线必须 `pathLength="1000"` + 终点强绑定 + 零浅底脏发光**：
   - 所有路径生长动画必须在 `<path>`/`<line>` 上写 **`pathLength="1000"`** 并使用 **`MC.svgPathDrawStyle(p)`**，严禁手猜弧长导致线条半路截断、画不到终点；
   - 终点圆点必须绑定 **`MC.endpointDotOpacity(p, 0.90)`**，杜绝线在半路、远方孤零零悬空一个圆点；
   - 浅色画布上严禁给曲线/折线套用模糊霓虹发光阴影。
4. **严禁非确定性样式**：禁止 CSS `transition`、`@keyframes`、`Math.random()`、`requestAnimationFrame`。
5. **角色要有真实“演技”，严禁直愣愣罚站**：
   - **M2 情景对话场**：① 必须直接传 `steps` + `stepRange` 让角色发言全程张嘴并弹出清晰对白气泡；② 必须编排真实物理动作脚本（反面案例演出来：背身扎堆、低头看手机 `prop:'phone'`、中途转身离岗 `toX` 走开；正面案例演出来：主动迎上、微笑招手 `gesture:'welcome'`、抬手演示 `gesture:'present'` + `prop:'phone'`、递企微码 `prop:'qr_card'`）；③ 旁白解说具体产品功能（如防抖实拍、实况照片选帧、数据迁移）时，必须在画面侧边或前景叠出“真机功能微演窗口”，与人物动作同步演活内容；
   - **单人案例拆解 / 板书分析场**：允许开场出镜 2–3 秒建立身份后平滑推镜进入全宽板书/机理图，严禁在左侧硬留无动作摆设小人。
6. **2.5 秒防死屏 + 零半透明剧透、多向自由让位与顺序焦点锁存**：
   - 任意 ≥ 12s 场景中段每 2.5s 必须有真实焦点迁移或几何变化；
   - **严禁把尚未讲到的要点卡、圆环节点、步骤列表提前以 `opacity: 0.2~0.4` 的半透明幽灵态摆在画面上等点亮！** 没讲到的内容必须完全隐去（`opacity: 0` 或未滑入视口），绝不提前剧透；
   - **多向自由让位**：先让当前唯一主角占满/居中呈现；当新要点或真机演示登场时，视剧情构图自由选择让位方向（缩左/缩右/缩上/缩下/缩放）把当前主体丝滑移位归档，新要素从 `opacity: 0` 干净滑入；
   - 所有按词卡点必须使用 `DS.phraseTime(beat, '关键词', st.sceneStart, 0.02)`（`pad >= 0`）；编号列表/步骤激活索引 `curIdx` 必须单调不减并在尾段锁存末项（`holdLast`）。

## 2. 正反例对照（❌ 错 vs ✅ 对）

- **切场与要点亮相（反半透明剧透 & 反 PPT 硬切）**
  - ❌ 错：把未讲到的第 2/3 个圆环或卡片提前以 `opacity: 0.28` 排满屏幕，讲到时只改一下透明度；或写 `if (sT < t2) return htmlA; else return htmlB;`
  - ✅ 对：未讲到的要素 `opacity: 0` 完全隐藏；当前主角先居中/满屏，讲到下一个要点时通过缩左/缩右/缩上/缩下/缩放平滑让位，新要素从无到有干净滑入
- **按词卡点（反机械均分）**
  - ❌ 错：`const idx = Math.floor(frac * 4);` 或 `pad = -0.15`（旁白未说到画面就抢跑）
  - ✅ 对：`const t2 = DS.phraseTime(beat, '在岗期间', st.sceneStart, 0.02);`
- **顺序焦点防回跳**
  - ❌ 错：`const f = sp.findIndex(x => x.isFocused); curIdx = f >= 0 ? (offset + f) : offset;`（`frac > 0.92` 失焦时 `5 → 4` 倒跳）
  - ✅ 对：`curIdx = Math.max(curIdx, activeIdx);`（单调递进并在节拍尾段锁存末项）

## 3. 核心原语速查（`window.MotionChoreo` v3.6）

- **独立 13 模态物理转场库（`T1–T13` · 同概念跨镜强制优先 `T13`，题材切换时从 `T1–T12` 按语义轮换且相邻不复读）**：
  - **`T13` `MC.transitionSharedAnchor(p, from, to)` / `MC.svgViewBoxLerp(p, fromBox, toBox)`** — **共享元素锚点缩移 / 单画布 `viewBox` 拉远扩景（同概念 1→多、局部→全局演进最高优先级首选，严禁洗屏重画！）**；
  - `T1` `MC.transitionIrisExpand(p, cxPct, cyPct, maxRadiusPct)` — 圆形光圈径向扩张（单点破面、核心绽放）；
  - `T2` `MC.transitionMatchZoom(p, opts)` — Z 轴穿镜推拉（穿透中心门/工作台直入底层细节）；
  - `T3` `MC.transitionShapeMorph(p, fromBox, toBox)` — 几何匹配原地无缝形变（零散收拢、单概念延展为多节点轨）；
  - `T4` `MC.transitionColorWipe(p, direction, slantPct)` — 方向/斜向色块推挤（`'up'|'down'|'left'|'right'|'diagonal'`，全出血色块切换与章节破局）；
  - `T5` `MC.transitionRackHandover(p, maxBlur)` — 景深虚实拉焦接力（由动入静、复杂演示柔和收束到手机端或章节页）；
  - `T6` `WM.cameraRig`（水平横移 / SVG `viewBox` 纵向滑移）— 连续世界空间移动（仅在需要空间连贯轴时使用，单集 ≤ 2 次）；
  - `T7` `MC.transitionSplitCurtain(p, axis)` — 中心对开/上下拉帘（揭晓真相、50/50 分屏对比亮相）；
  - `T8` `MC.transitionClockWipe(p)` — 表盘 360° 扇形扫描（时间推进、早晚班复盘、SOP 周期闭环）；
  - `T9` `MC.transitionFlipPage3D(p, dir, persp)` — 3D 透视空间翻面（错解↔正解、表面话术↔真实需求反转）；
  - `T10` `MC.transitionShutterBlinds(p, slices, angleDeg)` — 建筑百叶窗切片交错（多维度拆解、三支柱/模块切场）；
  - `T11` `MC.transitionWhipPan(p, dir)` — 电影级极速动感甩镜（高燃对比反转、快节奏切景）；
  - `T12` `MC.transitionParallaxStack(p, dir)` — 苹果风视差叠层覆盖（旧结论微缩压暗沉底、新总结丝滑上推覆盖）。
  - 12 模态实渲参考图与交互样板：`../video-positive-references/assets/visual_refs/ref_transitions_12modes.png` 与 `assets/transitions/T_gallery_12modes.js`。
- **四大镜头语法组件**：`splitFocusCompare`（左右推拉对比）、`multiPointSpotlight`（3–5 要点夺焦）、`stepRelayTrack`（主体 A 上推让位给 B）、`heroRackFocus`（实景拉焦入浅色舞台）。
- **迪士尼物理原语**：`anticipationScale`（预备蓄力）、`squashStretchStyle`（挤压回弹）、`arcTransformStyle`（贝塞尔弧线）、`followThroughLag`（错峰惯性跟随）、`rackFocusStyle`（景深拉焦）、`cameraShakeStyle`（撞击微震）。
- **容器与机理原语**：`svgPathDrawStyle`（必配 `pathLength="1000"`，零截断零脏发光）、`endpointDotOpacity`（终点圆点滞后强绑定）、`matteRevealStyle`、`springCardStyle`、`elevatedSlideStyle`、`kenBurnsStyle`、`spotlightLensStyle`、`highlightWipeStyle`、`strikeProgress`、`pathFlowStyle`、`countUpValue`、`outroClearStyle`。

## Final Checklist（动效编码完必核）
- [ ] 零 `if(phase===N)` 硬切、零 `display:none` 翻页、零 CSS `transition`
- [ ] 同概念跨镜衔接（如 1 阶 → 3 阶）已用 `T13`（`transitionSharedAnchor` / `svgViewBoxLerp`）延续锚点，未洗屏重画
- [ ] 所有画线 `<path>`/`<line>` 均带 `pathLength="1000"` + `MC.svgPathDrawStyle` + `MC.endpointDotOpacity`，浅底零脏发光
- [ ] 真实调用 `≥ 1` 个 `MotionChoreo` / `WM.*` 物理组件（复杂多段场建议 `≥ 2` 个），且 2.5s 内无死屏
- [ ] 多要点均用 `DS.phraseTime` 按词触发，顺序焦点尾段单调锁存不回跳
- [ ] M2 情景对话场角色发言全程在场张嘴；仅整集末场尾拍执行 `outroClearStyle` 清场
