# 酷果星创 · 全局 Skill 能力与共享资产总索引（CATALOG）

> **开工铁律**：新开制课或改片任务前，**只查本目录与 `ASSET_REGISTRY.json`**，严禁满仓库盲搜！  
> 唯一真相源（SSOT）：`.agents/skills/_shared/` ｜ 机器总索引：[`ASSET_REGISTRY.json`](ASSET_REGISTRY.json) ｜ 刷新与断链巡检：`/opt/homebrew/bin/node .agents/skills/_shared/scripts/build_asset_registry.mjs --check`

---

## 一、全链路 4 条全局红线（所有 Skill 强制共享）

1. **防“拼接怪”风格配对律**：单节课程严禁乱切 16 套大杂烩！必须锁死 **「1 套主基调（占全片 60%–70%）+ 最多 2–3 套情绪功能变体（如开篇震场 / 痛点警示 / 金句转场 / 实景 AR / 收尾留白）」**。
2. **手机端字幕安全区红线（`y <= 890`）**：所有场景核心文字、注脚、控件底部边界严格控制在 `y <= 890`，绝不侵入 `y > 912` 字幕带。
3. **真实门店照硬规（S15 / S04）**：实景 AR 标注与纪实引文强制调用 `_shared/media/store_photos/` 真门店高清实拍作底图，严禁用 SVG 多边形硬画假门店。
4. **官方人物硬规**：凡需人物出镜一律调用 `_shared/runtime/actors/actors_v3_cute.js`（`CourseActorsCute`），严禁 AI 手拼 SVG 圆形/梯形火柴人；员工戴原版 `KG` 标，顾客穿便装禁工标。

---

## 二、14 个活跃 Skill 总路由表

| 工序阶段 | Skill ID | 核心职责 | 入口文档 |
| :--- | :--- | :--- | :--- |
| 0 · 总路由 | `corporate-training-motion` | 版本立项总路由 + 底层 Python 工作台与脚本宿主 | `.agents/skills/corporate-training-motion/SKILL.md` |
| 2 · ATD大纲 | `course-outliner` | ATD 成人学习大纲与零源文件补齐规划 | `.agents/skills/course-outliner/SKILL.md` |
| 3 · ATD编剧 | `course-scriptwriter` | 逐字稿、字幕块与脚本硬校验 | `.agents/skills/course-scriptwriter/SKILL.md` |
| 1 · 拆解精加工 | `course-source-ingest` | PDF/PPT/实拍拆解与即用素材精加工 | `.agents/skills/course-source-ingest/SKILL.md` |
| 专项 · 锦囊模板 | `kgxc-template` | 酷果星创锦囊/锦囊卡专用视觉模板（普通视频不自动触发） | `.agents/skills/kgxc-template/SKILL.md` |
| 4.5/5 · 独立质检 | `video-asset-visual-qa` | 1080p DOM 几何硬门禁 + 三联图目视终检（一票否决权） | `.agents/skills/video-asset-visual-qa/SKILL.md` |
| 4.1.2/4.4 · 声音拟音 | `video-audio-sfx` | Qwen3-TTS 真实配音、字幕时间轴、白名单拟音与 -14 LUFS 混音 | `.agents/skills/video-audio-sfx/SKILL.md` |
| 4 · 导演总控 | `video-director-hub` | 阶段 4 六步串行调度、节流与人工闸门 | `.agents/skills/video-director-hub/SKILL.md` |
| 4.2 · 视觉构图 | `video-layout-aesthetics` | 16 套视觉圣经、真实门店 AR 叠加、字幕安全区 y<=890 | `.agents/skills/video-layout-aesthetics/SKILL.md` |
| 4.3 · 动效编排 | `video-motion-choreography` | T1-T13 物理转场、SVG pathLength=1000 与按词卡点 | `.agents/skills/video-motion-choreography/SKILL.md` |
| 4.1.3 · 正向参考 | `video-positive-references` | 16 大情绪流派 + 36 套跨流派参考库与转场手册 | `.agents/skills/video-positive-references/SKILL.md` |
| 5 · 渲染交付 | `video-render-delivery` | 增量压制 MP4、首帧封面、固定片头片尾拼接与桌面归档 | `.agents/skills/video-render-delivery/SKILL.md` |
| 4.2b · 门店表演 | `video-store-acting` | CourseActorsCute 官方人物走位、三拍衔接与真机演示 | `.agents/skills/video-store-acting/SKILL.md` |
| 4.1.6 · 分镜编导 | `video-storyboard-animator` | 精准分镜施工单、共享锚点与迪士尼节拍编排 | `.agents/skills/video-storyboard-animator/SKILL.md` |

---

## 三、统一前端运行时（`_shared/runtime/` · SSOT）

| 资产模块 | 唯一规范路径（SSOT） | 老路径兼容软链 | 说明 |
| :--- | :--- | :--- | :--- |
| **官方可动人物引擎** | `_shared/runtime/actors/actors_v3_cute.js` | `corporate-training-motion/workbench/motion/actors_v3_cute.js` | 店长(2) / 蓝衣店员(5) / 便装顾客(6+)，配 `roles.json` 与 `kg-original.png` |
| **动效与 T1–T13 转场原语** | `_shared/runtime/motion/motion_primitives.js` | `video-motion-choreography/lib/motion_primitives.js` | 含 T13 共享锚点、`svgPathDrawStyle`、`endpointDotOpacity` |
| **舞台 / 材质 / 特效引擎** | `_shared/runtime/motion/{director_stage,effects,retail-effects,surface-materials}.js` | `corporate-training-motion/workbench/motion/*.js` | 门店舞台与物理特效底座 |
| **视觉样式表 / 标本页 / ArtKit** | `_shared/runtime/styles/{layout-aesthetics.css,art_presets_gallery.html,artkit.js}` | `video-layout-aesthetics/assets/*` | 16 套标本页 + CSS 美术类 + 非僵化几何防错/AR 叠加底座（不锁死创作） |
| **门店分层矢量舞台（5套）** | `_shared/runtime/store_stages/store_scenes/` | `corporate-training-motion/assets/store_scenes/` | 01 门头 / 02 前厅 / 03 体验台 / 04 收银台 / 05 休息区 |

---

## 四、统一即用素材库（`_shared/media/` · SSOT）

### 1. 真实高清门店照片库（9 张 8K/4K 酷果星创实拍 · `_shared/media/store_photos/`）
| ID | 原图分辨率 | 1080p 极速渲染版 | 画面与景别 | 推荐流派 |
| :--- | :---: | :--- | :--- | :---: |
| `store_01_front_wide` | `8064x4536` | `.agents/skills/_shared/media/store_photos/web_1080p/store_01_front_wide_1080p.jpg` | 正面门头广角（KG 酷果 + Apple 标 + 玻璃入口） | S15, S04 |
| `store_02_front_angle` | `8064x4536` | `.agents/skills/_shared/media/store_photos/web_1080p/store_02_front_angle_1080p.jpg` | 45° 斜角门头 + 玻璃入口暖光纵深 | S15, S04 |
| `store_03_interior_demo_wide` | `8064x4536` | `.agents/skills/_shared/media/store_photos/web_1080p/store_03_interior_demo_wide_1080p.jpg` | 室内超广角真机体验台 + iPhone Pro 灯箱 + 右侧配件墙 | S15, S04 |
| `store_04_interior_reverse_wide` | `8064x4536` | `.agents/skills/_shared/media/store_photos/web_1080p/store_04_interior_reverse_wide_1080p.jpg` | 室内反角广角（左配件墙 + 中央体验桌 + 右灯箱） | S15 |
| `store_05_interior_center_aisle` | `8064x4536` | `.agents/skills/_shared/media/store_photos/web_1080p/store_05_interior_center_aisle_1080p.jpg` | 室内中轴对称纵深全景（体验桌双列 + 前景通道） | S04, S15 |
| `store_06_blackframe_front_4k` | `4096x2304` | `.agents/skills/_shared/media/store_photos/web_1080p/store_06_blackframe_front_4k_1080p.jpg` | 新版黑框门头正面全景（4K） | S15, S04 |
| `store_07_blackframe_front_2k` | `2276x1280` | `.agents/skills/_shared/media/store_photos/web_1080p/store_07_blackframe_front_2k_1080p.jpg` | 新版黑框门头正面（2K 轻量版） | S15 |
| `store_08_newstore_interior_watch_island` | `2276x1280` | `.agents/skills/_shared/media/store_photos/web_1080p/store_08_newstore_interior_watch_island_1080p.jpg` | 新版室内全景（黑底配件墙 + Apple Watch 圆台 + Pro 体验台） | S15, S04 |
| `store_09_newstore_pro_air_wall` | `2276x1280` | `.agents/skills/_shared/media/store_photos/web_1080p/store_09_newstore_pro_air_wall_1080p.jpg` | 新版室内宽幅展台全景（Pro + Air 灯箱） | S15 |

### 2. 16 大情绪视觉流派基准库（`_shared/media/style_benchmarks/`）
- **4×4 总览墙**：`.agents/skills/_shared/media/style_benchmarks/styleframes/ref_styles_S01_S16_4x4.png`
- **交互标本页**：`.agents/skills/_shared/runtime/styles/art_presets_gallery.html`

| 编号 | 流派名称 | 角色定位 | 对标 YouTube 正片原帧 | 实拍底图 / 官方人物要求 |
| :---: | :--- | :--- | :--- | :--- |
| **S01** | 暗夜电光发布会 | `accent_opener` | Ravie Showreel @ 00:29 | 纯矢量/排版 |
| **S02** | 满幅砖红数据警示 | `accent_alert` | PolyMatter @ 01:08 | 纯矢量/排版 |
| **S03** | 瑞士撞色金句暴击 | `accent_chapter` | Vox Typography @ 00:38 | 纯矢量/排版 |
| **S04** | 纪实实拍衬线引文 | `primary_or_case` | Vox Editorial @ 02:40 | 强制真门店照片 |
| **S05** | 暗黑玻璃神经流光 | `primary_system` | Linear Releases @ 00:06 | 纯矢量/排版 |
| **S06** | 经济学人权威数据 | `primary_data` | The Economist @ 04:50 | 纯矢量/排版 |
| **S07** | 深紫星云无描边隐喻 | `primary_concept` | Kurzgesagt Immune @ 02:10 | 纯矢量/排版 |
| **S08** | 电光紫潮酷实操UI | `variant_practice` | Ravie Showreel @ 00:16 | 纯矢量/排版 |
| **S09** | 鼠尾草灰电影留白 | `accent_outro` | Cleo Abram @ 01:57 | 纯矢量/排版 |
| **S10** | 暖沙纸艺官方群像 | `primary_story` | BUCK Sydney @ 00:05 | 强制 CourseActorsCute |
| **S11** | 极黑双波纹几何干涉 | `variant_mechanism` | Cleo Abram @ 10:08 | 纯矢量/排版 |
| **S12** | 深炭灰五阶热力分布 | `variant_dark_data` | Vox Dark Data @ 02:51 | 纯矢量/排版 |
| **S13** | 暖陶粉双行心理译码 | `primary_empathy` | School of Life @ 02:05 | 纯矢量/排版 |
| **S14** | 极致纯白骤停爆破字 | `accent_reset` | Optious Showreel @ 00:12 | 纯矢量/排版 |
| **S15** | 真实门店AR空间标注 | `variant_spatial_ar` | Vox Spatial AR @ 03:29 | 强制真门店照片 |
| **S16** | 深海青双核镜像对照 | `variant_contrast` | Kurzgesagt Teal @ 06:28 | 纯矢量/排版 |

### 3. 品牌、音效、配音与道具库一览
| 资产大类 | 唯一规范路径（SSOT） | 规模 / 关键文件 |
| :--- | :--- | :--- |
| **原版品牌 Logo** | `_shared/media/brand/kgxc/kgxc-logo-cropped.png` | 严禁文字拼假 Logo，右上角与门店背景统一复用 |
| **固定片头片尾母版** | `_shared/media/bookends/kgxc/` | `intro-background.mkv`、`outro-background.mkv`、`CourseTitle.otf` |
| **拟音白名单 + 音源合一** | `_shared/media/sfx/approved_sfx_registry.json` & `audio_files/` | 白名单 JSON + 200 个真实 WAV/MP3 音频 |
| **Qwen3-TTS 配音音色** | `_shared/media/voice/qwen3_profiles/profiles.json` | 内置 `didi` / `pipi` / `B2` 推荐参考音频 |
| **Apple & 门店矢量道具** | `_shared/media/props_retail_v1/retail-v1/catalog.json` | 59 个 SVG+PNG 道具 |
| **3D 材质球 & 开源家具** | `_shared/media/props_3d_materials/` | `material-heroes-v1/` + `open-source/kenney-furniture/` |
| **插画与网页组件库** | `_shared/media/illustration_lib/` | 376 个文件（含语法参考与素材） |
| **课程契约模板** | `_shared/templates/course_contracts/` | 14 份标准 JSON/MD 模板 |

---

## 五、全流程核心命令行速查

| 阶段 | 用途 | 规范命令路径 |
| :---: | :--- | :--- |
| 全局 | 刷新总索引 + 断链巡检（--check） | `.agents/skills/_shared/scripts/build_asset_registry.mjs` |
| 全局 | SSOT 单向同步到 litemotion/（方案 A 保留品牌中性） | `.agents/skills/_shared/scripts/sync_ssot_to_litemotion.mjs` |
| 1 | 输入源拆解与素材精加工 | `.agents/skills/course-source-ingest/scripts/ingest_sources.py` |
| 2 | ATD 大纲硬校验 | `.agents/skills/course-outliner/scripts/check_outline.py` |
| 3 | 逐字稿与字幕块硬校验 | `.agents/skills/course-scriptwriter/scripts/validate_script.py` |
| 4.1.2 | 本地 Qwen3-TTS 真实配音合成 | `.agents/skills/corporate-training-motion/scripts/qwen3_tts.py` |
| 4.1.6 | 分镜施工单硬校验 | `.agents/skills/video-storyboard-animator/scripts/validate_storyboard.py` |
| 4.3 | 构建交互预览页 | `.agents/skills/corporate-training-motion/scripts/build_live_preview.mjs` |
| 4.5 | 1080p DOM 几何 + SVG 弧长 + 浅底发光硬质检 | `.agents/skills/video-asset-visual-qa/scripts/audit_asset_and_geometry.mjs` |
| 5 | 增量压制 1080p MP4 | `.agents/skills/corporate-training-motion/scripts/render_director_incremental.mjs` |
| 全局 | 各阶段闸门状态守卫 | `.agents/skills/corporate-training-motion/scripts/gate_guard.mjs` |

---

## 六、仓外目录边界声明（严禁误删 / 日常制课不盲搜）

- `courses/`：5 门业务课程独立工程，老路径软链已保其 100% 兼容，保持零改动。
- `大众点评/门店照片/`：真实门店照业务原件夹，仅复制归档到 `_shared/media/store_photos/`，原件零删除。
- `litemotion/`：开源下游镜像，由 `sync_ssot_to_litemotion.mjs`（方案 A）单向同步并保留品牌中性。
- `course-bookends/`、`training-motion-workflow/`、`docs/training-production/`、`outputs/kgxc-corporate-course-skill/`、`generated_images/`：历史/发布/专项源工程，日常制课不检索。
