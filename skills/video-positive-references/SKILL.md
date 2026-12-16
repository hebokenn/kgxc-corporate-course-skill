---
name: video-positive-references
description: 【导演子模块 · 正向审美与节奏参考库 v3.0】在 Step 4.1.3 定调视觉圣经、Step 4.1.6 分镜设计、以及 Step 4.2/4.3 构图与动效编码前调用。以 16 套真抓 YouTube 1080p 正片关键帧（S01–S16）+ 像素级复刻对照标本库为最高基准（严禁用封面图替代正片），配套 36 套跨流派样片、13 模态物理转场库（T1–T13）与实战经验手册。
---

# 正向审美与节奏参考库 Skill（`video-positive-references` v3.0）

> **定位**：以**真实 1080p YouTube 正片关键帧**为审美底线（**严禁拿封面图脑补充数**）！所有参考资产已统一归仓至 `.agents/skills/_shared/media/style_benchmarks/`（通过 `.agents/skills/_shared/ASSET_REGISTRY.json` 一键检索）：
> - **16 大情绪流派 4×4 总览墙**：`.agents/skills/_shared/media/style_benchmarks/styleframes/ref_styles_S01_S16_4x4.png`
> - **16 套真原片 vs 复刻交互标本页**：`.agents/skills/_shared/runtime/styles/art_presets_gallery.html`
> - **16 套真原片原始帧目录**：`.agents/skills/_shared/media/style_benchmarks/youtube_originals/`（`orig_S01` ~ `orig_S16`）
> - **实战导演手册**：[动效与视觉导演实战经验手册](references/motion_craft_playbook.md)（`S01–S16` × `C1–C6` × `T1–T13`）

## 1. 四条正向核心铁律（跨模式通用）

1. **榜样优先于死约束（源自 `REF-10` 翔宇工作流）**
   - 规则堆得太死，AI 会拼出“四不像 PPT”；完全放开又会退化成保守模板。
   - **做法**：在 `storyboard_brief` 明确本场绑定的**风格榜样（`REF-XX` + 对应 `assets/exemplars/M*.js`）**与观众情绪目标，再交给动效阶段自由演进。
2. **按语义节拍触发变化，拒绝机械按秒硬动（源自 `REF-01` / `REF-06` / `REF-09`）**
   - 画面“动”的目的不是凑频率，而是帮观众消化新信息或切换注意力焦点。
   - 仅在引入新变量、转折词（“但是/问题在于/其实”）、关键数字或反常识结论时，触发 4 种正向节奏切换之一：① 景别微推/跳切（1.15x–1.25x）；② 三镜头递进 B-roll；③ 关键词大字/画中画切入；④ `data-state` 状态色阶翻转。
3. **手机端“瞬间辨识度”硬基准（源自 `REF-07` 影视飓风 145 位 UP 主调研）**
   - 字幕与核心标签的本质是时间维度上的排版：目标是在手机小屏上“一眼读完且不抢主视觉”。
   - **硬基准**：优先方正无衬线黑体（思源黑体/苹方/得意黑）；单行字幕建议 ≤ 13 字，快语速时按**≤ 4 字/秒**阅读负荷精简口水词；全片锁死一套版式，底部 `y > 912` 为手机端字幕安全带。
4. **先出 1 场样帧定调 + 第三方观众视角看片（源自 `REF-10` 翔宇工作流）**
   - 批量开工前先跑通 1 场样片锁住调性与组件密度，避免整集跑偏。
   - 机器过检后必须切换成**“没看过代码的普通观众视角”**看三联图：留白够不够、第一眼焦点在哪、手机小屏能不能一眼看清。

## 2. M1–M4 视觉样帧 + 品质标尺代码样板速查表

| 媒介模式 | 对标视频 | 视觉参考样帧（先看图） | 品质标尺代码样板（学规范，勿填空） | 核心正向招式 |
| :--- | :--- | :--- | :--- | :--- |
| **M1 实景 / 门店案例** | `REF-14` `REF-09` `REF-07` | `assets/visual_refs/ref_M1_store_case.png` | `assets/exemplars/M1_store_case_ledger.js` | 全出血实景无框大字钩子 → 霜白拉焦 → 门店盈亏硬账条 → 3 项整改动作 |
| **M2 角色 / 情境推演** | `REF-04` `REF-05` `REF-06` | `assets/visual_refs/ref_M2_situation_dilemma.png` | `assets/exemplars/M2_situation_dilemma.js` | `WM.storeStage` 角色舞台 + 右侧硬约束状态牌 + 先演直觉错解标红 → 破局正解翠绿翻转 |
| **M3 UI / 真机聚光** | `REF-07` `REF-08` `REF-13` | `assets/visual_refs/ref_M3_phone_spotlight.png` | `assets/exemplars/M3_phone_spotlight_chapters.js` | `.vla-split-m3` 56/40 硬分屏 + 「痛点↔动作」对称聚焦列表 + 单焦点真机聚光圈 |
| **M4 机制 / A/B 对比** | `REF-01` `REF-02` `REF-03` | `assets/visual_refs/ref_M4_mechanism_ab.png` | `assets/exemplars/M4_mechanism_ab_compare.js` | 开放点阵舞台 + 单变量递进 SVG 收益曲线 + 同屏镜像反常识算式对比 + `data-state` 翻转 |
| **四模式总览** | `REF-01` ~ `REF-15` | `assets/visual_refs/ref_golden_overview_2x2.png` | `references/playbook_by_mode.md` | 15 条逐片精拆手册 + `references/candidate_audit_log.md` 建档审计日志 |
| **真实复刻标杆 A1 v2（HBR 浅色三段语法）** | `SAMPLE-15` (`A1-HBR`) | `assets/visual_refs/ref_A1_hbr_replica_2x2.png`（原片：`ref_A1_hbr_original_2x2.png`） | `assets/exemplars/A1_hbr_focus_morph_retail.js` | **无左顶栏+T1/T12全绿标杆**：纯居中圆孔拉焦 + 5人物景深问号 → **T1 圆形光圈**三环形变3D饼图 → **T12 视差叠层**旧观念飘散+深海蓝金印 |
| **真实复刻标杆 A2 v2（F.Learning 企培 M2）** | `SAMPLE-16` (`A2-FLEARNING`) | `assets/visual_refs/ref_A2_flearning_replica_2x2.png`（原片：`ref_A2_flearning_original_2x2.png`） | `assets/exemplars/A2_flearning_store_eval_loop.js` | **无左顶栏+T8/T7全绿标杆**：顶部评分通栏联动 `WM.storeStage` 对话 → **T8 表盘360°扇扫**四节点闭环 → **T7 对开拉帘**全出血 50/50 对比+5级标尺 |
| **真实复刻标杆 A5 v2（Solair M3 界面聚光）** | `SAMPLE-17` (`A5-SOLAIR`) | `assets/visual_refs/ref_A5_solair_replica_2x2.png`（原片：`ref_A5_solair_original_2x2.png`） | `assets/exemplars/A5_solair_m3_ui_spotlight.js` | **无左顶栏+T2/T5全绿标杆**：3D斜透视后台磨砂玻璃拖拽 → **T2 Z轴穿镜**看板虚化+柱图抽离聚焦 → **T5 景深拉焦**手机3D转正+前景铃铛通知 |
| **真实复刻标杆 A3 v2（What a Story 团队带教 M2）** | `SAMPLE-18` (`A3-WHATASTORY`) | `assets/visual_refs/ref_A3_whatastory_replica_2x2.png`（原片：`ref_A3_whatastory_original_2x2.png`） | `assets/exemplars/A3_whatastory_team_coaching.js` | **无左顶栏+T11/T10全绿标杆**：居中三取景框痛点扫描 → **T11 电影动感甩镜**白板翻金星+三人 `WM.storeStage` 晨会 → **T10 百叶切片**红球弹跳三支柱 |
| **真实复刻标杆 A4 v2（Notion M3 知识库与改写）** | `SAMPLE-19` (`A4-NOTION`) | `assets/visual_refs/ref_A4_notion_replica_2x2.png`（原片：`ref_A4_notion_original_2x2.png`） | `assets/exemplars/A4_notion_minimal_doc_ui.js` | **无左顶栏+T9/T4全绿标杆**：纯暖纸白滚轮胶囊定题 → **T9 3D透视翻面**全幅浅蓝制度速查+溯源脚标 → **T4 右向切屏**珊瑚红文档选区+@规范改写 |
| **真实复刻标杆 A6 v2（HBR 五力与利润挤压 M4）** | `SAMPLE-20` (`A6-HBR-5FORCES`) | `assets/visual_refs/ref_A6_hbr_5forces_replica_2x2.png`（封面：`ref_A6_hbr_5forces_cover.jpg`） | `assets/exemplars/A6_hbr_five_forces_retail.js` | **无左顶栏+T4/T1全绿标杆**：全出血双色不对称箭头 → **T4 垂向色块推挤**挤压 7 席位 → **T1 圆形光圈**五力星图转增长折线 |
| **真实复刻标杆 A7（Ordinary Folk 几何形变与穿镜 M4）** | `SAMPLE-21` (`A7-ORDINARY-FOLK`) | `assets/visual_refs/ref_A7_ordinaryfolk_replica_2x2.png`（封面：`ref_A7_ordinaryfolk_cover.jpg`） | `assets/exemplars/A7_ordinaryfolk_morph_zoom.js` | **无顶栏居中几何全绿标杆**：**T3 原地几何收拢**核心菱形 → **T2 Z轴穿镜**八向 3D 柔光粉彩球阵 → **T1 光圈**同心椭圆增长飞轮 |
| **真实复刻标杆 A8（Optious 动态大字开场与章节 M1）** | `SAMPLE-22` (`A8-OPTIOUS`) | `assets/visual_refs/ref_A8_optious_replica_2x2.png`（封面：`ref_A8_optious_cover.jpg`） | `assets/exemplars/A8_optious_kinetic_opener.js` | **M1 高燃开场与章节转场标杆**：三行跑马灯骤停 85% 留白砸字 → **T4 18° 斜向推挤**横向拉伸+三层套娃框 → **T5 景深拉焦**章节封面 |
| **跨流派国际顶级美术精拆（14 部）** | `SAMPLE-23` ~ `SAMPLE-36` | `assets/visual_refs/S23_*_cover.jpg` ~ `S36_*_cover.jpg` | `../video-layout-aesthetics/references/art_direction_craft_guide.md` | Vox / Economist / FT / PolyMatter / 3Blue1Brown / Cleo Abram / Buff / Ravie / BUCK / Figma / Linear / Apple / Kurzgesagt：**P1–P6 美学预设 + 无描边/1.5px 工艺 + T13 共享锚点** |
| **独立 13 模态物理转场库（T1–T13）** | `T1` ~ `T13` | `assets/visual_refs/ref_transitions_12modes.png` | `assets/transitions/T_gallery_12modes.js` | 光圈 / Z轴穿镜 / 形变 / 色块推挤 / 拉焦 / 纵移 / 对开拉帘 / 扇扫 / 3D翻面 / 百叶切片 / 甩镜 / 视差叠层 / **T13 共享元素锚点扩景（同概念强制首选）** |
| **实战经验手册（核心必读）** | `P1–P6` × `C1–C6` × `T1–T13` | `references/motion_craft_playbook.md` | `references/sample_library/sample_library.json` | 6 套美学预设 + 6 大构图母式 + 13 转场语义选型矩阵 + 11 条 1080p 美术/几何/渲染排坑经验 |

## 3. 在导演流程中的标准调用方式（防千篇一律铁律）

> **核心边界：样板是「品质标尺」，不是「填空模板」。**
> - **锁死不变（保下限）**：明暗基调、右上角 Logo 安全区（`x > 1672, y < 86`）、底部手机端字幕安全带（`y > 912`）、大字行高（`>= 1.38`）、留白密度与单焦点原则。
> - **每场必变（防雷同）**：视觉隐喻/SVG 图形类型（曲线/雷达/天平/漏斗/时钟/阶梯矩阵等，整集 M4 隐喻零重复）、构图签名（`layout_signature` 相邻镜头严禁重复）、转场物理手法。
> - **反填空硬规**：严禁把 `assets/exemplars/M*.js` 当成固定模板反复换字填空；整集内同一套样板构图最多直接复用 **1 次**，其余同模式场次只对齐它的对比度、字号层级与留白水准，具体图形与构图必须随台词内容重新长出来。

1. **Step 4.1.3（锁定 `visual_bible.json`）**：查看 `assets/visual_refs/ref_golden_overview_2x2.png`，把整集明暗基调、安全区和手机端可读性基准一次定死。
2. **Step 4.1.6（输出 `storyboard_brief_<sid>.md`）**：每场分镜简报显式写明 `positive_ref: REF-XX`（学哪一招节奏/叙事技法），并由 `pacing_map.json` + `validate_storyboard.py` 强制校验相邻构图与 M4 隐喻零重复。
3. **Step 4.2 / 4.3（编写场景 JS）**：参考对应 `assets/exemplars/M*.js` 的接口规范与视觉完成度标准，按本场具体台词意象原创构图，严禁退回静态文字卡片墙，也严禁机械复制同一构图。
4. **Step 4.5（质检与复盘）**：对比 `assets/visual_refs/ref_M*.png` 目视核验三联图：① 手机端主标题与数字是否一眼看清；② 画面变化是否踩在语义转折点上；③ 同屏是否保持唯一视觉焦点且与前一场构图有明显区分。

## Final Checklist（调用本模块时必核）
- [ ] 已查阅对应模式的视觉参考样帧（`assets/visual_refs/ref_M*.png`）与代码样板（`assets/exemplars/M*.js`）
- [ ] 本批每个场景已在分镜简报中绑定 1 个 `REF-XX` 正向招式
- [ ] 字幕与核心标签满足手机端“瞬间辨识度”基准，未侵入右上角 Logo 区或底部字幕安全带
- [ ] 审片已结合机器过检与“普通观众体感”复核
