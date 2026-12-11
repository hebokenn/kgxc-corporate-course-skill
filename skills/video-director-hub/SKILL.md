---
name: video-director-hub
description: 【阶段 4 · 导演总控 v3.1】在阶段 3 逐字稿经人工确认后使用。严格按 6 步不可打架先后顺序调度独立模块：Step 4.1 偏好与素材白名单锁定 → Step 4.2 video-layout-aesthetics 构图与媒介隔离 → Step 4.3 video-motion-choreography 动效原语编排 → Step 4.4 声音两拍制卡点 → Step 4.5 video-asset-visual-qa 独立质检 → Step 4.6 16:9 人工预演拍板。
---

# 阶段 4 · 导演总控 Skill（`video-director-hub` v3.1）

> **本模块定位**：视频视听制作总指挥。本身只管**顺序调度、边界仲裁与人工闸门**，绝不与子模块抢规则。

## 1. 严格先后顺序与防打架仲裁表（铁律）

每制作 1–2 场，**必须严格按 Step 4.1 → 4.6 串行推进**；每一步只有唯一权威模块，下游**严禁**推翻上游已锁定决策：

| 顺序 | 阶段动作 | 唯一权威模块 | 负责锁定什么 | 严禁越界触碰 |
| :---: | :--- | :--- | :--- | :--- |
| **Step 4.1** | 制作偏好与素材白名单锁定 | `video-director-hub` + Gate 1 清单 | 确认 5 项制作偏好；锁定 `approved_media_refs` 与 `excluded_media`；运行 `pack_source_assets.py` 一键打包 `window.__SOURCE_ASSETS__` | 不定构图、不写动画 |
| **Step 4.1.5** | **全集节奏总表（Pacing Map）** | `video-director-hub` | 动工画第 1 场前通读全集 `lines.json`，输出 `04_director/pacing_map.json`（每场的媒介模式 M1–M4、节奏松紧度、M4 隐喻名、转场方式），硬约束：**禁止连续 3 场同一种媒介模式**、**全集 M4 隐喻零重复**，随 Gate 4a 一并确认 | 不写具体 CSS 与帧代码 |
| **Step 4.2** | 视觉构图与媒介隔离 | **`../video-layout-aesthetics/SKILL.md`** | 底座自动注入 `layout-aesthetics.css`；唯一决定：① 媒介模式（M1 纯实景满幅 / M2 实景压暗对话浮层 / M3 硬分屏真机聚光灯 / **M4 逻辑机制与视觉隐喻舞台 `.vla-mechanism-stage`**，禁用简笔画小人 SVG 但放行高质感机制 SVG）；② 材质与光影质感层；③ 右上角常驻 Logo 自动避让（`padding-right: 248px`）与高质感卡片/贴字删除线 | 不写缓动时间、不改台词 |
| **Step 4.3** | 动效编排与镜头节奏 | **`../video-motion-choreography/SKILL.md`** | 底座自动注入 `window.MotionChoreo`；唯一决定：① 调用容器动效原语与**机制状态原语**（`pathFlowStyle`/`switchToggleStyle`/`gateLockStyle`/`gaugeLevelStyle`/`stampImpactStyle`/`splitCompareStyle`）承接编剧 `state_beats`；② 全生命周期（进场 → 状态演变/微动 → 结尾清场）；③ 真实镜头状态上报 | 不改 Step 4.2 网格、间距与媒介模式 |
| **Step 4.4** | 声音两拍制（预演埋点 → 真实卡点） | **`../video-audio-sfx/SKILL.md`** | 唯一决定：校验音色、按 `caption_chunks` 意群生成无多余空格字幕、保留 `speaker_id` 输出 `aligned_timeline.json`、白名单拟音（`approved_sfx_registry.json`）与 `beat_sfx_events.json` 毫秒卡点、`-14 LUFS` 混音 | 不改构图与动效类型，只回填精准时间戳 |
| **Step 4.5** | 素材纯净度 + 1080p 全场景几何/审美/动态质检 | **`../video-asset-visual-qa/SKILL.md`** | 传 `--aligned-timeline` 实现 100% 全场景抽帧；放行 M4 声明式机制 SVG 并输出 M4 三联图供轻量看图自审，拦截非白名单素材、右上角 Logo 碰撞、简笔画 SVG、空长条、溢框、静态 PPT 与规则场退化文字墙（`LOGIC_SCENE_TEXT_WALL` / `MISSING_STATE_FLIP`） | 只出具违规报告并按 `owner_skill` 打回，不私自改代码 |
| **Step 4.6** | 16:9 交互预演人工拍板（Gate 4b） | `video-director-hub` | 仅当 Step 4.5 全绿（退出码 0）后，展示 16:9 预演并请用户锁定各场 `selected` 版本，更新 `gates.04_director.status = approved` | Step 4.5 未过严禁放行 |

### 模块冲突唯一仲裁规则
- 构图、顶栏、间距、框线、画风媒介与材质光影冲突 → **`video-layout-aesthetics` 唯一裁决**；
- 缓动、进退场、机制状态演变、清场、镜头微动、转场冲突 → **`video-motion-choreography` 唯一裁决**；
- 字幕断句、音色、说话人、拟音白名单、时间轴冲突 → **`video-audio-sfx` 唯一裁决**；
- 能否进入预演与渲染 → **`video-asset-visual-qa` 唯一裁决**。

## 2. 导演开场两条刚性动作

1. **开工前先报顺序与模块**：动手前向用户简明说明本场选用的媒介模式（M1/M2/M3/M4）、构图母版与调用的模块顺序。
2. **专业名词同步**：凡是用户用大白话描述的效果，回复中顺手附上专业名词（如遮罩揭示 `Matte Reveal`、镜头缓推 `Ken Burns`、错峰递进 `Stagger`、人声闪避 `Ducking`）。

## 3. 制作偏好确认（Step 4.1 · Gate 4a）

绘制第 1 场前必须确认 5 项偏好并写入 `versions/vX/state.json`：
1. **明暗基调与画风**（浅色/深色及画风预设）；
2. **是否启用纯矢量卡通演绎**（若启用，仅允许在 M2 纯矢量舞台中使用，严禁糊在实拍照片上）；
3. **底部章节进度条开关**；
4. **Gate 1 素材白名单与排除清单**（明确勾选 `approved_media_refs` 与 `excluded_media`）；
5. **固定片头片尾**（`R5-intro` / `R8-outro`）。

## 4. 分段精绘与不覆盖铁律

- 每次只精绘 **1–2 场**，绝不一口气刷完全集；
- 单段重做时保留 `scXX_v1.js`，新开 `scXX_v2.js` 并在 `state.json` 的 `scene_versions` 中记录候选与 `selected` 版本。

## 5. 协同调度的独立专业 Skill（旧 `modules/` 已归档，避免规则打架）

- **`../video-layout-aesthetics/SKILL.md`**（Step 4.2 视觉构图、M1–M4 媒介隔离、材质光影与 `references/scene-elements.md`）
- **`../video-motion-choreography/SKILL.md`**（Step 4.3 动效编排、开放物理原子原语与 `references/camera-editing.md`）
- **`../video-audio-sfx/SKILL.md`**（Step 4.4 两拍制配音、白名单拟音与广播级混音）
- **`../video-asset-visual-qa/SKILL.md`**（Step 4.5 双岗哨质检、M4 三联图看图自审与 `references/delivery-final-qa.md`）
