---
name: video-layout-aesthetics
description: 【导演子模块 · Step 4.2 视觉构图与美学秩序 v2.0】在导演锁定偏好与素材白名单后、编写动效之前调用。唯一负责右上角常驻Logo避让区、安全区网格、高质感母版组件选型与禁用简笔画SVG，彻底消除PPT线框感、顶栏打架与文字越界。
---

# 视觉构图与美学秩序 Skill（`video-layout-aesthetics` v2.0）

> **在导演链路中的顺序**：**Step 4.2**（位于 Step 4.1 素材白名单锁定之后、Step 4.3 `video-motion-choreography` 动效编排之前）。
> **底座自动注入**：`assets/layout-aesthetics.css` 已由 `build_scene_preview.mjs` 与 `render_director_incremental.mjs` **自动内联进渲染底座**，所有 `.vla-*` 与 `.l1-head` 类名开箱即用。

## 1. 右上角常驻 Logo 与自动避让铁律（红线 1）

1. **品牌 Logo 固定常驻右上角**：渲染底座已在正片全程右上角（`right: 36px, top: 24px`，安全避让区 `x > 1672, y < 86`）绘制带微磨砂底衬的品牌 Logo，正片不再绘制左上角全宽品牌条。
2. **左侧主标题干净透气 + 右侧自动避让**：
   - `.l1-head` 已默认内置 `display: flex; padding-right: 248px;`；
   - **禁止**把任何标签、徽章、按钮或文字放入右上角 `x > 1672, y < 86` 的 Logo 避让区；
   - 左上角仅放简洁单焦点标题（可选轻眉标，与主标题间距清晰，与正文区保持 `≥ 24px` 净空）。

## 2. 媒介隔离与禁用低质感简笔画（红线 2）

严禁把卡通人贴在实景照片上，**同时禁止用代码手绘简笔画 SVG 卡通人或十几个空方框拼出的“极简货架”**。每场只从以下 **4 种媒介模式**中选 1 种：
- **M1 纯实景电影感（`.vla-hero-bleed`）**：100% 铺满 `1920×1080` 画布（绝不留米色外边框）+ 方向性暗角渐变（`.vla-hero-scrim-left` / `.vla-hero-scrim-bottom`）+ 简洁文字浮层（避开照片原有店招/Logo）。
- **M2 电影感实景对话浮层（`.vla-dialogue-cinematic`）**：用真实门店图做轻度高斯模糊压暗背景 + 左右交错高质感圆角对话气泡与头像徽章，彻底取代僵硬的简笔画 SVG 小人。
- **M3 硬分屏物理隔离 + 真机聚光灯（`.vla-split-m3` + `.vla-phone-spotlight`）**：左侧高质感层次卡片（`.vla-elevated-card` / `.vla-glass-panel`），右侧真机竖屏框；手机截图必须配合局部压暗（`.vla-spotlight-dim`）与高亮聚焦框（`.vla-spotlight-ring`），禁止把蓝色气泡直接糊在杂乱页面上。
- **M4 逻辑机制与视觉隐喻舞台（`.vla-mechanism-stage`）**：专用于编剧标为 `logic_mechanism` 的抽象规则、条件、阈值与流程场次，正式接入 `4E-scene-elements.md` 的开放画布动态原语（串联开关与电路、液位池、阻断闸门、雷达扫描、天平对比、物理砸章等）。
  - **高质感矢量放行**：禁用简笔画小人 ≠ 禁用高质感机制图解；M4 舞台内的机制图形须挂载 `.vla-mechanism-svg` 与 `data-mechanism-node` / `data-state` 属性（配合柔光投影、渐变描边、通电发光态与断电灰度态）。
  - **反卡片墙铁律**：M4 场次的主视觉**严禁**退化为多张并排的 `.vla-elevated-card` 文字列表；单个机制节点标签控制在 `≤ 6 字`，卡片仅允许作为角落轻量标注。

## 3. 消灭 PPT 线框感与错位框线（红线 3）

1. **用层次卡片取代扁平彩色线框盒子**：在 M1/M3 信息区优先使用 `.vla-elevated-card` / `.vla-glass-panel`（柔和投影、微弱边框、清晰字号层级），避免大面积米色底上孤零零飘着光秃秃的粗线框矩形；遇到抽象规则机制场优先选 M4 而不是堆卡片。
2. **精准贴字删除线（`.vla-strike-inline`）**：删除线必须绑定在包裹错误文案的 `span.vla-strike-inline` 上，宽度严格等于文字本身，绝不允许红线拖出空白处。
3. **禁止满屏空胶囊条与固定高度卡片**：所有徽章使用 `.vla-pill`（`width: fit-content`），所有多行卡片 `height: auto`。

## 4. 材质、光影与氛围滤镜层（告别扁平矢量感）

底座 `layout-aesthetics.css` 已内置开箱即用的后期光影与材质类，M4 机制舞台与信息场**无需手写几十行复杂滤镜**，直接按需叠加即可获得电影级立体质感：
- **空间底纹**：`.vla-surface-dotgrid`（精密点阵底纹）/ `.vla-surface-grid`（极细工程网格底纹）；
- **环境光影**：`.vla-ambient-glow`（顶部径向柔和氛围光晕）/ `.vla-vignette-soft`（边缘电影感柔和暗角）/ `.vla-film-grain`（微弱胶片颗粒叠层，纯确定性 SVG 纹理）；
- **元件材质**：`.vla-node-glass`（高透磨砂玻璃高光节点）/ `.vla-node-metal`（微拉丝金属光泽节点）；
- **SVG 发光与投影约定**：在 `.vla-mechanism-svg` 内优先配合柔和 `drop-shadow` 与线性/径向渐变描边，禁止高饱和纯平色块裸奔。

## 5. 通用门店矢量舞台资产库与标杆参考（跨课程复用）

- **分类门店矢量舞台（`WM.storeStage`）**：底座已自动注入 `corporate-training-motion/assets/store_scenes/`，内置 5 个 APR 专营店矢量场景，按需传入 `scene` 即可直接调用，支持 `depth: 'behind' | 'front'` 三层前景遮挡与统一 `camera` 推拉：
  - `'门前'`（`storefront_entrance`）· `'前场'`（`front_hall`）· `'展桌前'`（`display_table`）· `'收银台前'`（`cashier_counter`）· `'后场'`（`back_office`）
- **高质感参考样例**：编写 M2 门店对话与 M4 机制示意时，可直接参考 `corporate-training-motion/examples/benchmarks/m2_store_dialogue_benchmark.js` 与 `m4_mechanism_benchmark.js`。

## 6. 零售门店视觉世界观与三大空间铁律（红线 4 · 永久固化）

面向 APR / 零售门店培训课程，以下规范在所有后续新课中强制生效：

1. **零售行业视觉世界观（禁止工厂/机房隐喻）**：
   - 表达规则边界、合规红线或服务流程时，**严禁**使用工厂拉闸刀、红挂锁、工业压力表、机房控制台、机械臂敲击等重工业意象；
   - 优先使用**零售门店语境下的动态隐喻**：体验台面、服务边界线/桌牌、真机界面（如顾客自主评价屏）、礼券/弹窗在服务边界被退回，以及真实顾客的表情与互动反馈。
2. **每场人物戏必设明确地面层（严禁悬空）**：
   - 只要画面出现可动人物（`CourseActors` / `CourseActorsCute`），背景必须具备清晰的**地面层（地板/台面边界 + 接地阴影）**，角色双脚稳稳踩在地面线上，绝不允许悬空漂浮在海报或背景墙上。
3. **严格 1:1 等比锁（严禁压扁或拉伸）**：
   - 调用 `WM.storeStage` 时必须显式传入与宿主容器一致的 `height`（引擎会自动通过 `.wm-store-fit` 做 `fitScale` 等比缩放），同时门店 SVG 必须使用 `preserveAspectRatio="xMidYMid meet"`，**严禁**对 `<canvas>` 或 SVG 强制 `height: 100%` 导致非等比压缩或裁掉地面层。
4. **品牌 Logo 原图唯一复用（严禁手写拼字）**：
   - 门店背景墙、灯箱、柜台等处需要出现品牌 Logo 时，**必须**直接复用渲染底座注入的 `window.__BRAND_LOGO_URI__`（即与右上角一致的原版 `kgxc-logo-cropped.png`），严禁手写 `KG 酷果 [果]` 等拼凑文字替代。

