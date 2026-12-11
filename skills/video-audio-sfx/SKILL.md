---
name: video-audio-sfx
description: 【独立声音与拟音模块 · Step 4.4 v2.0】负责两拍制配音（预演估算 → 本地 Qwen3-TTS 真实合成与毫秒时间轴回填）、按 caption_chunks 生成纯净字幕、严格白名单拟音（approved_sfx_registry.json）毫秒卡点与 -14 LUFS / -1 dBTP / 人声闪避广播级混音。可独立调用执行单点配音/拟音返工，无需唤醒导演总控。
---

# 声音、配音与拟音制作 Skill（`video-audio-sfx` v2.0）

> **在导演链路中的顺序**：**Step 4.4**（位于 Step 4.3 `video-motion-choreography` 之后、Step 4.5 `video-asset-visual-qa` 之前）；也可在单独返工“换音色 / 调字幕断句 / 加拟音 / 重混响度”时直接独立调用。

## 1. 两拍制音频工作流（兼顾改稿速度与成片精度）

### 第 1 拍：导演预演期（轻量化规划，不急着跑 TTS）
- 根据阶段 3 `script_package.json` 确定多角色音色分工（默认主讲 `didi`，女角 `pipi`，男角 `Dylan / Eric`，走本机 Qwen3-TTS，严禁擅自切换收费通道）；
- 读取编剧 `state_beats` 中的语义 `sfx_cue`，规划每场音效埋点清单（`sfx_plan.json`）；
- 16:9 交互预演阶段使用估算语速快速驱动画面，方便低成本改台词、换画风、调转场。

### 第 2 拍：预演确认后、进渲染前（正式合成与精准卡点）
- 调用本地配音同步脚本（`../corporate-training-motion/scripts/tts_sync.py --strict-beats`）正式合成多角色 WAV 音轨与按 `caption_chunks` 意群切分的无多余空格短字幕，保留 `speaker_id` 输出毫秒级 `05_audio/aligned_timeline.json`；
- 将真实毫秒级 `speechStart / speechEnd` 自动回填给选定的各场 `scenes/scXX_vY.js`，完成精准卡点、角色口型对齐与 `J-cut / L-cut` 衔接；
- 片尾末句保留 `0.35s` 柔和自然收尾，严禁截断或混入多余杂音。

## 2. 音效素材体系（白名单硬锁死 + 动作节拍精准卡点）

- **唯一合法白名单登记表**：所有拟音与转场音必须从 **`assets/approved_sfx_registry.json`** 取用：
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
