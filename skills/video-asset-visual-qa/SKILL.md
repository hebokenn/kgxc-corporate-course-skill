---
name: video-asset-visual-qa
description: 【独立质检模块 · Step 4.5 / 阶段 5 终检 v5.0】裁判与运动员彻底分离：优先读取场景显式暴露的 window.__QA_BEATS__ 完画时间戳数组精确抽帧拼长图（告别黑盒百分比盲猜），执行 1080p DOM 实测 + Chrome 原生 SVG 路径弧长防截断 + 浅底脏发光检测，再逐场目视核验长图美学质感、字幕安全区 y<=890 与语义对齐，拥有一票否决权。
---

# 素材纯净度与视觉几何质检 Skill（`video-asset-visual-qa` v5.0）

> **顺序**：Step 4.5（每完成 1–2 场立即执行，严禁等全集写完再补跑）及阶段 5 终检。**退出码非 `0` 或长图为空时原地熔断，严禁推进下一场。**

## 0. 显式完画时间戳 + 自动中段进程抽帧协议（防完画藏拙）

- 编写场景 JS 时，在 `registerScene(sceneId, ...)` 顶部显式暴露本场每个子镜头的完画时间戳 `window.__QA_BEATS__[scene_id]`；
- **`audit_asset_and_geometry.mjs` 不再只信作者自报的完画帧**：对 `>= 10s` 的场景，脚本会自动注入 `AUTO-前中进程` / `AUTO-中段进程` 两张过程抽检帧，同步执行全量 DOM 审计并按时间序拼入 `contact_sheet_<scene_id>.png`，彻底暴露“半透明幽灵列”“左满右空干等”等中段 PPT 硬伤。

## 1. 硬校验命令（退出码非 0 即熔断）

```bash
node .agents/skills/video-asset-visual-qa/scripts/audit_asset_and_geometry.mjs \
  --source-bundle versions/v1/01_source/source_bundle.json \
  --state-json versions/v1/state.json \
  --lines versions/v1/03_script/epXX_lines.json \
  --aligned-timeline versions/v1/05_audio/epXX/aligned_timeline.json \
  --scenes-dir versions/v1/04_director/scenes \
  --html versions/v1/04_director/epXX/preview_<scene_id>.html \
  --out versions/v1/04_director/epXX/qa_<scene_id>.json
```
（后台自动监听：`node .agents/skills/video-asset-visual-qa/scripts/watch_auto_qa.mjs`）

## 2. 自动化硬门禁拦截清单（脚本输出 `ok: false` 即打回 `owner_skill`）

- **闸门 A（素材与代码卫生）**：白名单/排除清单校验、`<video muted>`、`HARD_CUT_PPT_SWITCH`（`display:none` / `if(phase)` 硬切）、`MISSING_MOTION_PRIMITIVES`（零真实原语硬拦截；仅 1 个原语给 `SINGLE_MOTION_PRIMITIVE` 提示）。
- **闸门 B（1080p 几何、主题与反 PPT 实测）**：
  - `TEXT_OVERFLOW`（仅在 `overflow: hidden/clip` 真裁切或溢出 `> 16px` 时硬拦截，轻微未裁切行高余量降级为 `TEXT_OVERFLOW_MINOR` 警告）；
  - `LOGO_ZONE_COLLISION`（基于 `Range.getClientRects()` 实测真实文字边界是否侵入 `x>1672, y<86`，避免容器 `padding` 误报）、`CARD_OVERLAP`、`DECORATIVE_TEXT_COLLISION`、`OVERSIZED_EMPTY_PILL`；
  - `STATIC_PPT_SCENE`（全量 DOM 采样）、`GHOST_SPOILER_COLUMNS`（硬拦截同排右侧未讲列以 `opacity 0.10..0.45` 半透明幽灵占位，且半透明不再豁免 PPT 检测）、`EXCESSIVE_CARD_WALL` / `PPT_SLIDE_TEMPLATE`、`FLOATING_CARD_ON_HERO`（同步覆盖 HTML 浮卡与 `.vla-hero-bleed` 内 SVG 大圆角 `<rect>` 浮卡）；
  - `STATIC_FREEZE`（中段 2.5s 死屏）、`THEME_DRIFT`（纯舞台背离 `visual_bible.json` 明暗极性，M1/大面积门店实拍图自动豁免）、`LOGIC_SCENE_TEXT_WALL` / `MISSING_STATE_FLIP`、`CRUDE_EMPTY_SHELF_SVG` / `CRUDE_CARTOON_SVG`、`PHOTO_CARTOON_MIX`；
  - **`SVG_PATH_LENGTH_TRUNCATION`（硬拦截）**：Chrome 原生实测 `el.getTotalLength()`，拦截手猜弧长小于真实路径长度导致线条半路截断、终点圆点悬空脱节的画线动画（强制加 `pathLength="1000"`）；
  - **`SVG_NEON_GLOW_ON_LIGHT`（警告）**：拦截浅色底上给 SVG 曲线/折线加 `>=6px` 模糊发光阴影造成的糊边脏线条。
- **闸门 C（白屏与三联图硬条件）**：`PREVIEW_BLANK_GUARD`（像素标准差 `stddev < 2.5` 纯色/白屏硬熔断）、`CONTACT_SHEET_FAILED`（`contact_sheets` 必须非空，失败一律判 FAIL）。

## 3. 三联图目视核验与按需盲审协议（与 `AGENTS.md` 一致）

脚本全绿后，先**逐场目视核验 `contact_sheet_<scene_id>.png`** 对照本场台词确认以下 5 项无硬伤；**日常默认不再强制启动独立盲审 Sub-agent**，仅当用户明确要求时按需启动一次（不带编码历史，仅传三联图 + 台词 + 5 项清单）：
   - **① 原片并排审美比对（反“两张皮”与反前端大屏 HUD）**：把本场长图与选定的高清 `compare_SXX.png` / `ref_A*.png` 并排对照——是否继承了原片的干净画布、留白比例与美术语言？是否把清晰杂乱货架照片硬垫在抽象逻辑图后面造成“两张皮”？是否滑回了暗灰半透明后台黑框 + 粗彩边？只要审美落差明显，即使脚本 `0 error` 也直接判不通过；
   - **② 线条几何精准与跨镜连贯性（反歪线 & 反洗屏重画）**：折线是否左右轴对称并对准标签中心、曲线是否完整连至终点圆点且零穿字；若相邻子镜头包含同一核心概念（如 1 阶 → 3 阶），是否通过 `T13` 共享锚点衔接而非洗屏重画；
   - **③ 图文语义对齐（反图不对题 & 反剧透）**：画面元素是否严格匹配该场台词，无无关空店照硬凑动作，无未提及的脑补数据；
   - **④ 排版与避让**：文字清晰无截断、无溢框、右上角 Logo 区及底部字幕带零遮挡；
   - **⑤ 人物表现（如有角色）**：双脚接地、比例正常、情景对话场发言帧张嘴且气泡不挡脸。

任意一项存在硬伤时，原地修改并重跑 `audit_asset_and_geometry.mjs` 直至全部通过。

## Final Checklist（质检放行前必核）
- [ ] `qa_<scene_id>.json` 为 `ok: true`、`error_count: 0`
- [ ] `contact_sheets` 非空且三联图文件真实可读、无白屏
- [ ] 已完成三联图 5 项核验（如用户明确要求独立盲审，则已补跑独立 Sub-agent）
