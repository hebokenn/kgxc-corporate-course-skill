---
name: video-audio-sfx
description: 【独立声音与拟音模块 · Step 4.1.2 / 4.4 v2.1】负责配音前置（本地 Qwen3-TTS 真实合成与毫秒时间轴 `aligned_timeline.json` 生成）、按 caption_chunks 生成纯净字幕、严格白名单拟音（approved_sfx_registry.json）毫秒卡点与 -14 LUFS / -1 dBTP / 人声闪避广播级混音。可独立调用执行单点配音/拟音返工，无需唤醒导演总控。
---

# 声音、配音与拟音制作 Skill（`video-audio-sfx` v2.1）

> **在导演链路中的顺序**：**Step 4.1.2（配音前置）**先生成真声与毫秒时间轴，再于 **Step 4.4（拟音与混音）**完成白名单音效卡点与响度终混；也可在单独返工“换音色 / 调字幕断句 / 加拟音 / 重混响度”时直接独立调用。

## 1. 配音前置与精准卡点工作流（与导演总控统一口径）

### 第 1 步（Step 4.1.2）：导演编码前先跑真声与时间轴
- 根据阶段 3 `script_package.json` / `epXX_lines.json` 确定多角色标准普通话音色分工（走本机 Qwen3-TTS，严禁擅自切换收费通道）：
  - **推荐标准普通话音色池（按年龄性别严格匹配）**：主讲 `didi`；青年/中年男角优先 **`B2`（清亮自然，建议 `delivery_rate: 1.12–1.15`）或 `Ryan`**；`Uncle_Fu` 音色明显偏苍老且语速较慢，**仅限 50 岁以上中老年男性角色使用，严禁套给年轻男顾客**；女角 `pipi / Vivian / Serena`；
  - **严禁使用方言预设**：`Dylan`（北京京腔）与 `Eric`（四川方言）**默认禁用**（`tts_sync.py` 已硬拦截，严禁给普通话顾客或员工套方言音色）；
- 立即调用本地配音同步脚本（`../corporate-training-motion/scripts/tts_sync.py --strict-beats`）合成多角色 WAV 音轨与**逐字匹配口播原话**的 `caption_chunks` 意群短字幕（严禁删改浓缩字幕），保留 `speaker_id` 输出毫秒级 `05_audio/aligned_timeline.json`；
- 后续所有单场与整集 16:9 预览均直接绑定真实音轨与毫秒级 `speechStart / speechEnd`，彻底杜绝“预演估算语速 → 渲染后声画错位”的返工。

### 第 2 步（Step 4.4）：拟音卡点与广播级混音
- 读取编剧 `state_beats` 中的语义 `sfx_cue` 与场景实际翻转时间点，写入 `05_audio/beat_sfx_events.json` 并规划 `sfx_plan.json`；
- 混音脚本严格对齐毫秒点混入白名单拟音，执行 `-14 LUFS / -1 dBTP` 与人声闪避；
- 片尾末句保留 `0.35s` 柔和自然收尾，严禁截断或混入多余杂音。

## 2. 音效素材体系（白名单硬锁死 + 动作节拍精准卡点）

- **唯一合法白名单登记表与合一音源库（SSOT）**：所有拟音与转场音必须从 **`.agents/skills/_shared/media/sfx/approved_sfx_registry.json`**（旧路径 `assets/approved_sfx_registry.json` 软链兼容）取用，200+ 真实音频统一归档于 `.agents/skills/_shared/media/sfx/audio_files/`，Qwen3-TTS 配音参考音色位于 `.agents/skills/_shared/media/voice/qwen3_profiles/profiles.json`：
  - **核心常驻已确认音（`core_confirmed`）**：`confirm_ding`（《提示音》叮）与 `pop_dudong`（《嘟咚，提示音1》）——高频核心提示音，优先沿用；
  - **现代编排已确认音（`editorial_confirmed`）**：`switch_click`、`step_tick`、`card_snap`、`highlight_chime`、`flip_page`、`paper_slide`、`whoosh_soft`、`slide_forward`、`iris_glow`。
- **硬拦截未确认/难听合成音**：**严禁**在混音中混入未在 `assets/approved_sfx_registry.json` 登记的外部素材或程序合成刺耳蜂鸣音。
- **动作帧与拟音共享时间真源（`beat_sfx_events.json`）**：
  - 编剧在 `state_beats` 中仅填语义标签 `sfx_cue`（如 `switch_click` / `step_tick` / `confirm_ding` / `pop_dudong`）；
  - 导演在时间轴回填时将每个状态翻转的精确秒数写入 `05_audio/beat_sfx_events.json`，混音脚本直接对齐该毫秒点混入白名单音效。
- **外部高质量音源扩充流程（Pixabay / Freesound / Mixkit）**：
  - 当白名单缺少特定真实拟音时，从 **Pixabay / Freesound / Mixkit** 挑选 2–3 个真实录制的高质感短样本供用户**盲听拍板**；
  - 仅将用户确认选中的样本登记写入 `assets/approved_sfx_registry.json` 后方可进入混音，后续所有课程永久复用。

## 3. 专业广播级声音与混音标准（硬红线）

| 指标 | 硬性标准 | 说明 |
| :--- | :--- | :--- |
| **综合响度** | **`-14 LUFS`**（误差 ±1 LU） | 对齐 YouTube / B站 / 现代在线网课主流平台标准 |
| **真峰值上限** | **`-1 dBTP`** | 防止任何压缩转码产生破音削波 |
| **人声闪避（Ducking）** | **必须开启** | BGM 常规约 `-22 LUFS`，人声口播进入时侧链自动闪避至 `-30 LUFS`（Attack `80ms` / Release `350ms`） |
| **音效电平** | 低于人声 `6–12 dB` | 点睛不抢戏，绝不盖过关键数字和口播 |
