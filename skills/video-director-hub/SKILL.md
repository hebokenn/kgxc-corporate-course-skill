---
name: video-director-hub
description: 【阶段 4 · 导演总控 v5.0】在阶段 3 逐字稿经人工确认后使用。只管 6 步串行调度、单批次 ≤2 场节流、冲突仲裁与人工闸门，所有细则按需加载对应专业子 Skill，消除重复与规则打架。
---

# 阶段 4 · 导演总控 Skill（`video-director-hub` v5.0）

> **定位**：总指挥与阶段闸门。开工前必须先查唯一总索引 `.agents/skills/_shared/ASSET_REGISTRY.json`（或 `.agents/skills/_shared/CATALOG.md`）拿齐门店照片、人物引擎、风格基准、动效与音效路径，严禁满仓盲搜；具体构图、动效、音频、质检细则均由唯一权威子 Skill 负责，绝不在本文件重复抄写。

## 1. 严格串行顺序与唯一权威表

| 步骤 | 动作与产出 | 唯一权威 Skill / 硬校验脚本 |
| :---: | :--- | :--- |
| **4.1** | 确认 5 项制作偏好 + 素材白名单 + 核对 `.agents/skills/_shared/ASSET_REGISTRY.json` | 本模块（Gate 4a） |
| **4.1.2** | **配音前置**：跑真实 TTS 生成 `05_audio/aligned_timeline.json` | `../video-audio-sfx/SKILL.md` |
| **4.1.3** | 锁定整集视觉圣经 `04_director/visual_bible.json`：**严守“防拼接怪”配对律——从 `S01–S16` 中锁死「1 套主基调（占全片 60%–70%）+ 最多 2–3 套情绪功能变体」**，并标定底部字幕安全区 `y <= 890` | `../video-layout-aesthetics/SKILL.md` + `../video-positive-references/SKILL.md` |
| **4.1.5** | 输出全集节奏总表 `04_director/pacing_map.json`（多案例课强制分配**差异化叙事容器**，严禁 3 组案例换皮套同一模板；相邻不重复媒介与构图母式，同概念跨镜强制 `T13` 共享锚点） | 本模块 |
| **4.1.6** | **视觉锚定 + 秒级节拍分镜（v3）**：先用 `read_file` 真实看 1 张风格参考帧，再输出精简 `storyboard_spec_<sid>.json`（`schema: v3`，每 2–3s 一个视觉动词、屏幕短词 `<=28` 字、防跨场复读） | `../video-storyboard-animator/SKILL.md` + `validate_storyboard.py` |
| **4.2** | 高级美术构图、16 流派真原片审美、真实门店照 AR（S15/S04）、官方 `CourseActorsCute` 人物、非僵化 `ArtKit` 数学防错与 `y <= 890` 安全区 | `../video-layout-aesthetics/SKILL.md` |
| **4.2b** | **门店情景表演、道具调度与真机模拟演示**（凡含 `WM.storeStage` 必读） | `../video-store-acting/SKILL.md` |
| **4.3** | 连续运镜、`T13` 共享锚点扩景优先、迪士尼原语与按词卡点 | `../video-motion-choreography/SKILL.md` |
| **4.4** | 白名单拟音卡点与 `-14 LUFS` 混音 | `../video-audio-sfx/SKILL.md` |
| **4.5** | 单场 1080p 自动质检 + 三联图核验（按需盲审） | `../video-asset-visual-qa/SKILL.md` + `audit_asset_and_geometry.mjs` |
| **4.6** | 交付带真声 16:9 整集预演，锁定 `selected` 版本（Gate 4b） | 本模块 |

## 2. 阶段硬门禁与节流铁律（由脚本强制执行）

1. **单次产出上限 ≤ 2 场**：严禁一轮对话连续编写 3 个以上场景；`build_scene_preview.mjs` 会在脚本层直接拒绝超限批次。
2. **前置产物未过检禁止编码**：每场必须先通过 `validate_storyboard.py`（退出码 `0`）并产出 `storyboard_spec_<sid>.json`；否则 `build_scene_preview.mjs` 直接拒绝构建。
3. **红灯即停（Hard Stop）**：上一场 `qa_<prev_sid>.json` 未达 `ok: true` 或 `contact_sheets` 为空时，脚本直接拦截下一场构建，必须原地修绿。
4. **版本保留不覆盖**：重做单场时保留 `_v1.js`，新开 `_v2.js` 并在 `state.json` 的 `scene_versions` 更新 `candidates` 与 `selected`。
5. **旁白-画面严格同步**：只展示当前 Beat 已开口内容（零提前剧透、零脑补未提及数据）；整集预演必须装配全部场景并绑定真声与真实 SRT。

## 3. 导演开场两项刚性动作与 5 项偏好（Gate 4a）

- **开工前报动作单**：动手前简明列出本批场次编号、唯一视觉主角、转场手法与调用模块；用户口述效果涉及专业术语时顺手附注（如 `Matte Reveal`、`Ken Burns`、`Morph`、`Stagger`、`Ducking`）。
- **Gate 4a 确认 5 项偏好写入 `state.json`**：① 明暗基调与画风；② 是否启用纯矢量卡通演绎；③ 底部进度条开关（单场预览隐藏、整集统一叠加，章节名 ≤ 5 汉字）；④ Gate 1 素材白名单与排除清单；⑤ 固定片头片尾（`R5-intro` / `R8-outro`）。

## Final Checklist（每批交付前必核）
- [ ] 已锁定 `visual_bible.json` 与 `aligned_timeline.json`（真声前置）
- [ ] 本批仅 1–2 场，且每场均通过 `validate_storyboard.py`（退出码 `0`）
- [ ] `build_scene_preview.mjs` 无门禁报错，`audit_asset_and_geometry.mjs` `ok: true` 且三联图非空
- [ ] 已目视复核三联图与图文语义对齐（如用户明确要求独立盲审，则再补跑一次独立 Sub-agent 复核）
