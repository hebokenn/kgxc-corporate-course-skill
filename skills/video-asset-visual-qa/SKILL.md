---
name: video-asset-visual-qa
description: 【独立质检模块 · Step 4.5 / 阶段 5 终检 v2.0】裁判与运动员分离。执行素材白名单门禁 + 1080p 全场景自动抽帧体检（100% 场景覆盖、右上角 Logo 避让区、简笔画 SVG 拦截、文字溢出与动效变化率检测），拥有一票否决权。
---

# 素材纯净度与视觉几何质检 Skill（`video-asset-visual-qa` v2.0）

> **在导演链路中的顺序**：**Step 4.5**（位于 Step 4.4 声音卡点之后、Step 4.6 人工 16:9 预演拍板之前）；并在阶段 5 成片输出前复检一次。

## 1. 两道硬闸门

### 闸门 A：素材白名单与静音门禁
- 校验 `lines.json`、`scenes/*.js`、`director.html` 中所有图片/视频引用均在 Gate 1 白名单内，严禁混入 `excluded_media`；
- 拦截未显式声明 `muted` 的 `<video>` 标签。

### 闸门 B：1920×1080 全场景几何、审美与动态实测
脚本自动按 `--aligned-timeline`（或 `lines.json` / `window.__DATA__`）为**每一个场景**生成入场、中段、高潮 3 个抽检点（100% 覆盖全部场景），拦截以下硬伤：
1. **文字越界** (`TEXT_OVERFLOW`)：`scrollHeight > clientHeight + 4`；
2. **右上角常驻 Logo 避让区碰撞** (`LOGO_ZONE_COLLISION`)：任何文案/徽章侵入 `x > 1672, y < 86`；
3. **满屏空长条占位块** (`OVERSIZED_EMPTY_PILL`)：宽 `> 700px` 且文字占比 `< 28%`；
4. **禁用低质感简笔画 SVG** (`CRUDE_EMPTY_SHELF_SVG` / `CRUDE_CARTOON_SVG`)：拦截手绘简笔画人物与空方框货架背景；**放行 M4 合法机制舞台内的声明式矢量图解**（`.vla-mechanism-svg` 或带 `data-mechanism-node` 标记）；
5. **实景与卡通混叠 / 卡片压叠** (`PHOTO_CARTOON_MIX` / `CARD_OVERLAP`)；
6. **静态 PPT 告警** (`STATIC_PPT_SCENE`)：整场多时间点无位移/缩放/镜头运动变化；
7. **规则场退化文字墙与缺状态翻转** (`LOGIC_SCENE_TEXT_WALL` / `MISSING_STATE_FLIP`)：凡是编剧标为 `logic_mechanism`（或舞台声明 `.vla-mechanism-stage`）的场次，拦截无 `data-mechanism-node` 状态元件却堆叠文字卡片墙、或中段/高潮抽帧间未发生任何 `data-state` 状态翻转的“伪动效卡片”；
8. **装饰胶囊/徽章穿字重叠** (`DECORATIVE_TEXT_COLLISION`)：拦截任何浮动胶囊、轨道徽章或标签侵入大字主标题（`fontSize >= 38px`）包围盒的穿字事故；
9. **全屏方框卡片墙拦截** (`EXCESSIVE_CARD_WALL`)：无大主体实景/物理舞台时，拦截同屏堆叠 `≥ 4` 张方框文字卡片的 PPT 卡片墙构图。

### 闸门 C：全场景 1280px 三联图看图自审（Render → Look → Fix，省 Token 闭环）
- 质检脚本自动把**每个场景**的入场（S）/ 中段（B）/ 高潮（C）3 帧拼成 **1 张 1280px 宽三联图**（`contact_sheet_<scene_id>.png`，写入 `--out` 同目录的 `contact_sheets/` 下，并在报告 `contact_sheets` 字段返回路径）；
- 导演调用多模态看图扫一遍每场联图，重点核查 3 件事：① 画面构图、文字与图形有没有遮挡/歪斜/留白漏边；② 隐喻或人物动作一眼能否看懂；③ 终帧状态与文案是否自洽；
- 发现明显视觉硬伤时微调 1 轮再交用户做 Gate 4b 拍板，严禁死循环。

## 2. 执行命令

```bash
node .agents/skills/video-asset-visual-qa/scripts/audit_asset_and_geometry.mjs \
  --source-bundle versions/v1/01_source/source_bundle.json \
  --state-json versions/v1/state.json \
  --lines versions/v1/03_script/lines.json \
  --aligned-timeline versions/v1/05_audio/aligned_timeline.json \
  --scenes-dir versions/v1/04_director/scenes \
  --html versions/v1/04_director/director.html \
  --out versions/v1/04_director/qa_visual_report.json
```
