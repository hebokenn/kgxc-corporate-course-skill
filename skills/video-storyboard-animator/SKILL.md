---
name: video-storyboard-animator
description: 【导演核心中间层 · Step 4.1.6 视觉锚定与秒级节拍分镜 v3.0】在编写任何场景 JS 前调用。砍掉形式主义填表，聚焦视觉锚定、摄影机与单焦方案、以及绑定真实时间轴的秒级微动作节拍表（每 2–3 秒一个视觉动词、屏幕短词硬预算），并强制通过 scripts/validate_storyboard.py 硬校验。
---

# 视觉锚定与秒级节拍分镜 Skill（`video-storyboard-animator` v3.0）

> **唯一事实来源**：本模块的 `storyboard_spec_<scene_id>.json`（`schema: "kgxc-storyboard-spec/3"`）是编码前唯一分镜契约。**未通过脚本校验前，下游严禁写任何场景代码。**（旧版 `v2` 仍受脚本向后兼容，新场一律用 `v3`。）

## 1. 硬校验命令（写完分镜立即执行）

```bash
python3 .agents/skills/video-storyboard-animator/scripts/validate_storyboard.py \
  --spec versions/vX/04_director/storyboard_spec_<scene_id>.json \
  --lines versions/vX/03_script/epXX_lines.json \
  --aligned-timeline versions/vX/05_audio/epXX/aligned_timeline.json \
  --state-json versions/vX/state.json \
  --all-specs-dir versions/vX/04_director
```
只要退出码非 `0`，必须按报错修改分镜 JSON 直至全绿，才能进入 Step 4.2 编码。

## 2. 砍掉形式主义填表，只聚焦决定画面质量的 4 件事

开工每一场前，**先用 `read_file` 真实查看 1 张本场对应的风格原片参考帧**（来自 `.agents/skills/_shared/media/style_benchmarks/styleframes/` 或 `ref_styles_S01_S16_4x4.png`），绝不只在 JSON 里填流派代号。每个镜头只写清 4 件事：

1. **视觉锚定（`visual_anchor`）**：
   - `ref_frame`：实际查看并锚定的参考图路径或风格帧 ID；
   - `hero`：本场唯一视觉隐喻/主角（严禁默认套多栏列表或白圆角卡片墙）。
2. **摄影机与单焦演进方案（`camera_plan` + `layout_signature`）**：
   - 写清镜头和主角怎么动：优先用 **`MC.cameraRigStyle`（虚拟摄影机推拉横移）**、**`MC.singleFocusRelay`（单焦点居中演透 → 缩移归档 → 下一主角接力）**、`WM.storeStage`（门店实演）或 `S15` 空间跟拍；
   - 相邻子镜头严禁重复 `layout_signature`；同集内跨场严禁 ≥3 场复读同一容器模板（多案例课必须为不同案例分配不同叙事容器）。
3. **秒级微动作节拍表（`cues` · 彻底消灭“念大段文字、画面干等”）**：
   - 对照 `aligned_timeline.json` 的真实时间戳，把每句口播按 **每 2–3 秒至少 1 个视觉动词** 拆细；
   - **硬门禁 1（防干等）**：开镜前空窗 `<= 2.0s`、任意相邻 `cue` 间隔 `<= 3.8s`、尾拍留白 `<= 4.5s`（仅背景缓慢放大不算新视觉动作！）；
   - **硬门禁 2（控屏幕字）**：每条 `screen_text` 净字数 **`<= 28` 字**（推荐主词 `<= 10` 字 + 短注 `<= 16` 字），完整逻辑交给配音与底部字幕，画面只演动作、对比和结构；
   - 禁用“淡入呈现 / 展示要点 / 静置显示 / 依次淡入”等空泛 PPT 动词，改写“聚合 / 拆分 / 推近 / 拉焦 / 缩移归档 / 划掉 / 曲线跃升”。
4. **必要数据锁**：
   - `beat_ids` 与 `speaking_actors` 逐字对齐 `lines.json`（无角色填 `[]`）；
   - 同概念跨镜（如 1 阶 → 3 阶）必写 `shared_element_anchor` 并用 `T13` / `T3`，严禁 `T4/T7/T8/T10` 洗屏重画；
   - 实拍素材 ID 均在 Gate 1 白名单内，门店照用 `_shared/media/store_photos/`，人物用 `CourseActorsCute`。

## 3. `storyboard_spec_<scene_id>.json` v3 极简骨架

```json
{
  "schema": "kgxc-storyboard-spec/3",
  "scene_id": "EP05A-SC01",
  "art_preset": "S15",
  "visual_anchor": {
    "ref_frame": ".agents/skills/_shared/media/style_benchmarks/styleframes/ref_styles_S01_S16_4x4.png#S15",
    "hero": "真实门店空间动线 + 10案例聚合5组红绿对照轨道 + 店长双目标单焦接力"
  },
  "shots": [
    {
      "shot_id": "EP05A-SC01-S02",
      "beat_ids": ["ep05a_sc01_02"],
      "layout_signature": "ten_to_five_group_morph_track",
      "camera_plan": "MC.cameraRigStyle 拉远铺开10案例 -> 吸合5组红绿轨 -> 推近拉焦前3组",
      "speaking_actors": [],
      "transition_id": "T5",
      "transition_to_next": "景深拉焦推入店长双目标单焦接力",
      "cues": [
        { "t_sec": 0.2, "phrase": "十个真实神秘访客案例", "verb": "铺开", "visual_action": "10枚案例档案格沿中轴快速展开", "screen_text": "10 个真实案例" },
        { "t_sec": 2.8, "phrase": "分成五组", "verb": "聚合", "visual_action": "10格两两吸合为5组红低分vs绿高分双轨", "screen_text": "5 组 · 一反一正" },
        { "t_sec": 5.2, "phrase": "先拆透前三组", "verb": "推近拉焦", "visual_action": "镜头推近左侧3组，后2组后退压暗虚化", "screen_text": "本集拆透前 3 组" },
        { "t_sec": 7.6, "phrase": "迎宾洞察", "verb": "依次点亮", "visual_action": "第1→2→3组按词卡点弹亮触点标牌", "screen_text": "迎宾洞察 · 惊喜体验 · 新手接待" }
      ]
    }
  ]
}
```

## Final Checklist（交稿前必核）
- [ ] 开工前已用 `read_file` 真实看过对应风格参考帧
- [ ] `validate_storyboard.py`（传入 `--aligned-timeline` 与 `--all-specs-dir`）退出码 `0`：零 `>3.8s` 视觉空窗、零超密屏幕字、零跨场模板复读
- [ ] 所有实拍素材与角色 ID 与白名单及 `lines.json` 完全一致
