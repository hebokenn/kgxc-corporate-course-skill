---
name: corporate-training-motion
description: 酷果星创企业培训课程视频制作总路由入口（3.2.0 模块化架构）。按 5 大串行主工序 Skill + 6 个阶段 4 专业子模块 Skill（正向参考 / 分镜 / 视觉构图 / 动效编排 / 声音拟音 / 独立质检）协同运作；本入口仅负责版本立项状态路由与底层脚本托管，严禁再加载已归档旧单体规则。
---

# 酷果星创课程视频制作 · 模块化总路由（v3.2）

> 本架构采用 **5 大串行主工序 + 7 个阶段 4 专业子模块（正向参考 / 分镜 / 视觉构图 / 门店表演 / 动效编排 / 声音拟音 / 独立质检）**，职责严格隔离、按固定先后顺序调度，杜绝模块间规则打架。

## 0. 开工前唯一总索引（严禁满仓盲搜）

- **所有跨 Skill 共享资产的唯一真相源（SSOT）**：`.agents/skills/_shared/`
- **开工必读总表**：
  - 机器总索引（优先查阅）：`.agents/skills/_shared/ASSET_REGISTRY.json`
  - 人类速查地图：`.agents/skills/_shared/CATALOG.md`
  - 刷新与断链巡检：`/opt/homebrew/bin/node .agents/skills/_shared/scripts/build_asset_registry.mjs --check`
- **四条跨模块全局硬规**：① 单课风格锁死 **「1 主基调（60%–70%）+ 最多 2–3 套情绪功能变体」** 防拼接怪；② 底部核心文字/注脚/控件严守 **`y <= 890`**（避开 `y > 912` 手机字幕带）；③ 实景 AR（S15）与纪实引文（S04）强制调用 `_shared/media/store_photos/` 真门店照片；④ 人物出镜强制调用 `_shared/runtime/actors/actors_v3_cute.js`（`CourseActorsCute`），严禁手拼 SVG 火柴人。

## 1. 启动前先读版本状态

1. 检查课程目录下 `project_state.json` 与 `versions/vX/state.json`：
   - **新课立项**：初始化 `versions/v1/`，从阶段 1 开始；
   - **整课重做**：只读保留 `v1`，新开 `versions/v2/`；
   - **单段重做**：严禁覆盖旧段（保留 `sc03_v1.js`），新开 `sc03_v2.js` 并在 `scene_versions` 中标记 `selected`；
   - **续做**：按 `current_stage` 直接进入对应阶段。

## 2. 五大主工序串行顺序（每阶段必须人工确认）

| 阶段 | Skill 名称 | 路径 | 人工确认闸门 |
| :---: | :--- | :--- | :--- |
| **1** | **输入源拆解** | `../course-source-ingest/SKILL.md` | Gate 1：确认原件读全、自动识别的门头/截图清单与本课素材白名单 |
| **2** | **ATD 大纲规划** | `../course-outliner/SKILL.md` | Gate 2：确认大纲结构并通过 `check_outline.py` 自动校验 |
| **3** | **ATD 编剧** | `../course-scriptwriter/SKILL.md` | Gate 3：确认逐字稿、`caption_chunks` 意群断句与 `speaker_id` 角色分工 |
| **4** | **导演总控（严格 6 步串行）** | `../video-director-hub/SKILL.md` | Gate 4a 锁偏好与白名单 → 依序调 **美学 / 动效 / 声音 / 独立质检** → Gate 4b 16:9 预演拍板 |
| **5** | **渲染与输出** | `../video-render-delivery/SKILL.md` | Gate 5：稳定增量压制 + 固定片头片尾 + 联合终检 + 桌面归档确认 |

## 3. 阶段 4 独立挂载的 7 个专业子模块（禁止打架顺序）

1. **Step 4.1.2 / 4.4 `../video-audio-sfx/SKILL.md`**：配音前置生成真声与 `aligned_timeline.json`，以及白名单拟音卡点与 `-14 LUFS` 广播级混音；
2. **Step 4.1.3 / 4.1.6 `../video-positive-references/SKILL.md`（v3.0）**：**16 大情绪视觉流派（S01–S16，全量 YouTube 1080p 真原片对照）** + 36 套跨流派样片、T1–T13 物理转场矩阵（含 T13 共享锚点扩景）与实战经验手册；
3. **Step 4.1.6 `../video-storyboard-animator/SKILL.md`（v3.0）**：唯一分镜施工单 `storyboard_spec_<sid>.json`（含 `S01–S16` 风格预算校验与 `shared_element_anchor` 防洗屏重画校验）与 `validate_storyboard.py` 硬校验；
4. **Step 4.2 `../video-layout-aesthetics/SKILL.md`（v6.0）**：唯一裁决 **16 套视觉流派与防拼接怪配对律**、真实门店照 AR 叠加（S15/S04）、官方 `CourseActorsCute` 人物规范、字幕安全区 `y <= 890`、非僵化 `ArtKit` 数学防错与去塑料感高级美术工艺；
5. **Step 4.2b `../video-store-acting/SKILL.md`**：凡含门店情景演绎必读；裁决防开场干念冻人、`waypoints` 连续走位防瞬移、三拍真实动作衔接、带尾针气泡与 `WM.deviceMockup` 模拟真机演示；
6. **Step 4.3 `../video-motion-choreography/SKILL.md`（v4.5）**：唯一裁决连续运镜、`T13` 共享锚点延续优先、`MotionChoreo` v3.6 动效原语（含 `svgPathDrawStyle` / `endpointDotOpacity` / `transitionSharedAnchor` / `svgViewBoxLerp`）与按词卡点；
7. **Step 4.5 `../video-asset-visual-qa/SKILL.md`（v4.5）**：独立裁判，执行素材白名单拦截、1080p 真实 DOM 几何/动态/防瞬移 + Chrome `getTotalLength()` 路径防截断硬门禁与三联图美学核验，拥有一票否决权。
