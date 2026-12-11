---
name: corporate-training-motion
description: 酷果星创企业培训课程视频制作总路由入口（3.1.0 模块化架构）。按 5 大串行工序 Skill + 3 个独立视觉/动效/质检模块 Skill 协同运作；本入口仅负责版本立项状态路由与底层脚本托管，严禁再加载已归档旧单体规则。
---

# 酷果星创课程视频制作 · 模块化总路由（v3.1）

> 本架构采用 **5 大串行主工序 + 3 个独立专业模块（美学 / 动效 / 质检）**，职责严格隔离、按固定先后顺序调度，杜绝模块间规则打架。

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

## 3. 阶段 4 独立挂载的 3 个专业模块（禁止打架顺序）

1. **Step 4.2 `../video-layout-aesthetics/SKILL.md`**：唯一裁决顶栏去堆叠、媒介隔离（严禁实景贴卡通）、黄金构图母版与弹性框线；
2. **Step 4.3 `../video-motion-choreography/SKILL.md`**：唯一裁决 `MotionChoreo` 动效原语、全生命周期与结尾清场；
3. **Step 4.5 `../video-asset-visual-qa/SKILL.md`**：独立裁判，执行素材白名单拦截与 1080p 真实 DOM 几何/动态体检，拥有一票否决权。
