---
name: video-render-delivery
description: 【阶段 5 · 渲染与输出 v3.1】在阶段 4 通过 video-asset-visual-qa 质检与 Gate 4 人工确认后使用。专注稳定增量压制 MP4、自动补齐响度尾帧防丢帧、默认满幅零白边封面、拼接固定片头片尾、联合 video-asset-visual-qa 执行终检并归档交付。
---

# 阶段 5 · 渲染与输出 Skill（`video-render-delivery` v3.1）

> **本模块职责边界**：只专注**稳定压制与交付封装**。不擅自改逐字稿、不改构图美学、不绕过独立质检模块。

## 1. 渲染前必检

1. 读取 `versions/vX/state.json`，确认：
   - `gates.04_director.status === "approved"`；
   - 阶段 4 的 `video-asset-visual-qa` 报告 `ok === true`（零跨主题串料、零溢出压字）；
   - 每场均已锁定 `scene_versions[sc].selected` 与真实时间轴 `05_audio/aligned_timeline.json`。

## 2. 四步稳定压制与装配流程

1. **增量并行压制正片**：
   - 调用 `../corporate-training-motion/scripts/render_director_incremental.mjs` 压制 `1920×1080`、`30fps` 正片；
   - 已内置：相对 `audioDir` 自动解析 `mix_wav`、响度标准化后自动 `apad` 补齐尾帧（杜绝 `-shortest` 吞帧报错）、默认封面兜底与零白边满幅重置。
2. **拼接固定片头片尾（Bookends）**：
   - 若 `specs.bookends.enabled === true`，挂载 `../corporate-training-motion/assets/bookends/` 资产与工作区 `course-bookends/` 母版工程产出的固定片头片尾（`R5-intro` + `R8-outro`，`.agents/skills/course-bookends/` 仅保留旧课程兼容路径），校验哈希与接缝无黑帧、无爆音。
3. **写入第 0 帧满幅独立封面**：
   - 封面以零内边距满幅渲染并写入 `attached_pic`，第 2 帧平滑进入片头/正片。
4. **联合终检与桌面归档**：
   - 先执行 `../video-asset-visual-qa/scripts/audit_asset_and_geometry.mjs` 复核素材纯净度与几何体检；
   - 再执行 `../corporate-training-motion/scripts/verify_delivery.py` 核查 MP4 技术指标（帧率、黑帧、冻结帧、实测响度 `-14 LUFS / -1 dBTP`、字幕漂移）；
   - 全部通过后归档交付至 `~/Desktop/ai 制课/<课程名称>/`（MP4 + SRT + 封面 PNG），保留 `versions/vX/` 全部历史过程文件。

## 3. 人工对话确认闸门（Gate 5 · 强制）

交付完成后向用户汇报：关键抽帧核验、素材白名单与几何体检结果、实测响度与桌面成品路径，确认后更新 `gates.05_render.status = "approved"`。
