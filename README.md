<div align="center">

<h1>企业内训动态课程制作套件</h1>
<p><strong>KGXC Corporate Course Skill Suite · v3.1.0</strong></p>

<p>
  <strong>把公司制度 PDF、产品手册、PPT 或操作录屏，直接变成一线员工爱看的 1080p 动态实战课与交互式教学课件。</strong><br/>
  装进 AI 助手里的 11 人专业制片团队 · 5 大门店实景演播 · 14 位接地角色 · 8 种艺术画风 · 本机离线配音 · 独立自动质检
</p>

<p>
  <a href="https://github.com/hebokenn/kgxc-corporate-course-skill/releases/tag/v3.1.0"><img src="https://img.shields.io/badge/version-v3.1.0-0A84FF?style=for-the-badge" alt="Version v3.1.0"/></a>
  <img src="https://img.shields.io/badge/roles-11%20Studio%20Skills-111827?style=for-the-badge" alt="11 Studio Skills"/>
  <img src="https://img.shields.io/badge/stages-5%20Store%20Scenes-E11D48?style=for-the-badge" alt="5 Store Scenes"/>
  <img src="https://img.shields.io/badge/styles-8%20Visual%20Media-7C3AED?style=for-the-badge" alt="8 Visual Media"/>
  <img src="https://img.shields.io/badge/audio-Offline%20Qwen3--TTS-059669?style=for-the-badge" alt="Offline Qwen3-TTS"/>
  <img src="https://img.shields.io/badge/platform-macOS%20arm64-374151?style=for-the-badge" alt="macOS arm64"/>
</p>

<p>
  <a href="https://hebokenn.github.io/kgxc-corporate-course-skill/"><strong>在线产品主页 ↗</strong></a>
  &nbsp;·&nbsp;
  <a href="https://hebokenn.github.io/kgxc-corporate-course-skill/promo-v31-preview.html"><strong>观看 v3.1.0 能力宣传片（60fps 实时预览）↗</strong></a>
  &nbsp;·&nbsp;
  <a href="https://hebokenn.github.io/kgxc-corporate-course-skill/store-scenes-v31.html"><strong>体验 5 大门店实景演播台 ↗</strong></a>
  &nbsp;·&nbsp;
  <a href="#30-秒快速安装"><strong>30 秒安装</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/hebokenn/kgxc-corporate-course-skill/releases/tag/v3.1.0"><strong>下载 v3.1.0</strong></a>
</p>

</div>

---

## 这是什么？能帮你解决什么问题？

如果你是第一次打开这个项目，可以用一句话理解它：

> **它是一套安装在 AI 编程助手（支持 Skill 的工作流环境）里的“11 人企业内训制片团队”。**

在企业培训、门店督导或业务宣贯中，把一份几十页的制度文档、产品卖点或软件操作流程，做成一节 **3 分钟、员工真正愿意看完并能上手的动态实战微课**，往往面临两难：
- **找外包或人工剪辑**：写稿、分镜、配音、做动画，一节课动辄耗时 **3–5 天**，改一句政策又要重新返工；
- **用普通 AI 工具直出**：把所有工作塞进一个大提示词，极易出现画面廉价（实拍照片乱贴简笔画、满屏文字卡片墙）、文字截断遮挡、配音与画面脱节、改一幕被迫重做全片。

**v3.1.0 的解法很简单：不再让一个 AI 硬扛所有事，而是按真实课程制片厂的分工，拆成 11 个专业岗位接力合作。** 你只需要提供原始资料，并在 5 个关键节点点头拍板，就能在几十分钟内拿到：
1. **广播级 1080p 动态课程视频**（含实景话术演练、动态图解、本机离线配音、精准字幕与背景混音）；
2. **独立交互式教学课件**（如果你不需要视频，可直接输出 HTML 互动网页课件、PPTX 讲义与随堂测验）。

---

## 立即在线体验（v3.1.0 真实引擎直出）

无需本地安装，打开浏览器即可直接感受 v3.1.0 的核心表现力：

- **[观看全新 v3.1.0 能力宣传片预览（60fps 实时演播）↗](https://hebokenn.github.io/kgxc-corporate-course-skill/promo-v31-preview.html)**
  实时演播 6 幕完整能力（文档转微课 → 11 岗位协同 → 5 大门店实景 → 聚光灯与物理算账 → 离线配音与质检拦截 → 单幕热重做），支持在播放过程中 **一键切换 8 种视觉画风**。
- **[体验 5 大门店实景交互演播台（store-scenes-v31.html）↗](https://hebokenn.github.io/kgxc-corporate-course-skill/store-scenes-v31.html)**
  直接试玩 5 套可复用门店空间（门前、前场、展桌、实心收银台、后场班前会）与 14 位接地角色，支持启停动画、开关对话气泡以及测试台前台后三层景深遮挡。
- **[试听本机离线配音效果](https://hebokenn.github.io/kgxc-corporate-course-skill/#audio-qa)**：[沉稳男声 `didi`](https://hebokenn.github.io/kgxc-corporate-course-skill/media/voices/didi-audition.mp3) · [清亮女声 `pipi`](https://hebokenn.github.io/kgxc-corporate-course-skill/media/voices/pipi-audition.mp3)

---

## 11 个模块分别扮演什么角色？

这套套件把课程生产拆成 **11 个职责清晰的岗位（Skill）**，每个岗位只干自己最擅长的事，彼此有明确的交接标准和防冲突规则：

```mermaid
flowchart LR
    A["业务资料<br/>PDF / PPT / 录屏"] --> B["资料研究员<br/>吃透内容与素材"]
    B -->|"人工确认 1"| C["课程大纲策划<br/>排好教学节奏"]
    C -->|"人工确认 2"| D["金牌口播编剧<br/>写成自然话术与字幕"]
    D -->|"人工确认 3"| E["总导演统筹<br/>美术 + 动效 + 配音"]
    E --> F["独立质检官<br/>全幕扫描 · 一票否决"]
    F -->|"不达标打回"| E
    F -->|"全部通过 · 人工确认 4"| G["后期渲染师<br/>增量加速导出 1080p"]
```

| 扮演角色 | 起什么作用（通俗说明） | 对应模块（Skill） |
| :--- | :--- | :--- |
| **1. 总制片人** | 统筹全局进度与历史版本；支持 **单幕热重做**（只改第 3 幕不影响全片），并按需分流到“动态视频”或“纯课件”路线 | `corporate-training-motion` |
| **2. 教学设计师** | 当你只需要给员工发 **互动网页课件、PPT 讲义、随堂测验** 而不需要视频时，由它直接独立产出 | `elearning-course-design` |
| **3. 资料研究员** | 完整吃透几十页 PDF / PPT / Word / 录屏（含语音转录与关键帧），整理出可追溯页码的知识要点与实拍素材清单 | `course-source-ingest` |
| **4. 课程大纲策划** | 按成年人最易吸收的逻辑排课（抛痛点 → 讲规则 → 踩坑对比 → 标准动作 → 随堂检验），先让你拍板再写稿 | `course-outliner` |
| **5. 金牌口播编剧** | 把生硬制度改写成自然顺口的老师讲解或店员对话，拆好符合呼吸节奏的短字幕，确保核心考点不遗漏 | `course-scriptwriter` |
| **6. 总导演** | 统筹整集画面节奏，避免连续几幕长得一样；按严格顺序协调美术、动效、配音与质检，杜绝互相打架 | `video-director-hub` |
| **7. 视觉美术指导** | 把控构图与审美：实拍图绝不乱贴卡通、逻辑讲解拒绝文字卡片墙、自动避让右上角企业 Logo，支持 8 种画风切换 | `video-layout-aesthetics` |
| **8. 动效与运镜师** | 提供 47+ 帧精确确定性物理动效（聚光灯放大镜、瀑布算账、合规闸门、拓扑流光）与两段式平滑推拉运镜 | `video-motion-choreography` |
| **9. 配音与混音师** | 先 10 秒出估算预览审稿，确认后在本机离线合成自然人声（支持声音克隆），自动对齐字幕并做 `-14 LUFS` 广播混音 | `video-audio-sfx` |
| **10. 独立质检官** | **裁判与运动员分离，拥有一票否决权**：全幕自动扫描文字溢出、Logo 被挡、画面穿帮与静态 PPT，不达标不放行 | `video-asset-visual-qa` |
| **11. 后期渲染师** | 自动拼装品牌片头片尾并导出 1080p 成片与字幕；只修改局部幕次时自动复用缓存，综合渲染提速 **2.11×** | `video-render-delivery` |

---

## 核心能力亮点

### 1. 5 大真实门店实景 & 14 位接地演播角色（开箱即用）

做一线销售、零售门店或窗口服务培训时，话术演练最容易显得生硬。v3.1.0 内置 5 套高保真矢量门店空间与 14 位角色（7 位员工 + 7 位便装顾客），零滑步走路、站立不交叉腿、口型与气泡自动避让：

| 场景 | 空间与道具亮点 | 典型培训用途 |
| :--- | :--- | :--- |
| **01 · 门前 / 门头** | 玻璃橱窗立面、品牌门头、迎宾立牌与进店动线 | 迎宾首问、门口拦截、客流引导 |
| **02 · 前场 / 前厅** | 暖木石材展厅、品牌灯箱墙、开阔巡场空间 | 主动破冰、需求探寻、巡场观察 |
| **03 · 展桌前 / 体验桌** | 纯白实心体验桌、立式真机陈列、台前台后三层遮挡 | 产品上手演示、权益对比、异议化解 |
| **04 · 收银台前 / 服务台** | 实心白色收银台（零空心穿帮）、满载手机壳配件墙、银白扫码立牌 | 结账收口、口碑邀约、私域加粉 |
| **05 · 后场 / 班前会** | 班前会白板、备件货架与多人围合站位 | 晨会复盘、政策宣贯、收货交接 |

### 2. 四种画面分工模式 + 八种艺术画风一键切换

- **4 种互斥画面模式（绝不串味）**：
  - **实景定调（M1）**：全屏实拍摄影 + 压暗渐层，严禁在实拍图上乱贴简笔画；
  - **门店演练（M2）**：调用 5 大门店实景与 14 位角色同框演戏；
  - **软件教学（M3）**：手机/系统操作界面独立分区 + 聚光灯放大镜聚焦；
  - **机制图解（M4）**：严禁堆砌文字卡片墙，改用瀑布图、闸门、拓扑流光演进复杂规则。
- **8 种内置艺术画风（支持团队私有风格永久扩展）**：苹果液态玻璃 · 35mm 胶片电影 · 手绘素描 · 纯中文纸刊版画 · 丝网海报 · 水彩插画 · 粉笔黑板 · 东方宣纸水墨。

### 3. 数据不出内网的离线配音 & 三道自动质检

- **本机离线配音**：基于 Apple Silicon 本机运行 Qwen3-TTS（无需云端付费 API，涉密制度不出内网），内置男声 `didi` / 女声 `pipi` 并支持自定义音色克隆，自动按 `-14 LUFS` 广播响度标准混音并做背景乐人声闪避。
- **三道自动质检（Gate A / B / C）**：素材白名单核验 → 100% 全幕 1920×1080 几何扫描（专抓文字溢出、Logo 区碰撞、实拍混贴卡通、静态 PPT 等 9 类缺陷）→ 1280px 三帧拼图复核，全部通过才允许交付。

### 4. 品牌零侵入解耦，不限行业

套件默认自带零售门店示例品牌包（酷果星创 KGXC）。其他企业、连锁品牌或知识团队只需替换 `brands/` 目录下的 Logo、配色与片头片尾配置，即可无缝变成自己的专属内训课程工厂，无需改动核心逻辑。

---

## 30 秒快速安装

```bash
git clone https://github.com/hebokenn/kgxc-corporate-course-skill.git
cd kgxc-corporate-course-skill
./install.sh
```

> 升级已有安装：在仓库目录执行 `git pull && ./install.sh`，已配置的自定义品牌与私有音色不会被覆盖。

### 推荐本地运行环境

- **设备**：macOS arm64（Apple Silicon M1/M2/M3/M4，支持本机离线语音合成与并行渲染）
- **基础工具**：Node.js ≥ 18 · Python ≥ 3.10 · FFmpeg ≥ 6.0 · Google Chrome

---

## 文档导航与历史归档

- **进阶指南**：[完整使用手册](docs/USAGE.md) · [角色与门店规范](docs/CHARACTERS.md) · [动效原语清单](docs/MOTION.md) · [音效与配音指南](docs/SOUND.md) · [自定义音色克隆](docs/VOICE.md) · [依赖说明](docs/DEPENDENCIES.md) · [发版流程](docs/RELEASING.md)
- **历史版本归档**：[旧版主页与历史验证报告索引](docs/ARCHIVE.md) · [网页版归档页 ↗](https://hebokenn.github.io/kgxc-corporate-course-skill/archive.html) · [完整变更日志](docs/CHANGELOG.md)

---

## 开源协议与联系

- **许可协议**：[PolyForm Noncommercial 1.0.0](LICENSE)（个人学习、开源研究与非商业用途免费；企业商业部署或定制请联系授权）。
- **作者与维护**：`@hebokenn` · 商务合作：[2803546261@qq.com](mailto:2803546261@qq.com)

---

## 版本更新

### 3.1.0 · 11 岗位协同制片厂 + 5 大门店实景演播 + 全新宣传片预览

- **11 个专业化 Skill 防冲突架构**：正式拆分为总控路由、独立课件底座、5 个串行制作阶段（配 5 道人工拍板门禁）与 4 个独立视觉/动效/配音/质检模块，彻底告别单一大提示词的连锁崩坏。
- **5 大 Apple 授权门店交互实景 & 14 位接地角色**：新增门前、前场、展桌前、实心白色收银台（满载手机壳配件墙与银白扫码立牌）、后场班前会 5 套复用实景，修复交叉腿与滑步问题，并上线 [在线交互演播台](https://hebokenn.github.io/kgxc-corporate-course-skill/store-scenes-v31.html)。
- **全新 v3.1.0 能力宣传片 60fps 实时预览上线**：发布 [promo-v31-preview.html](https://hebokenn.github.io/kgxc-corporate-course-skill/promo-v31-preview.html)，实时演播 6 幕核心能力并支持一键切换 8 种艺术画风。
- **M1–M4 媒介严格隔离 + 两段式运镜 + 独立 3-Gate 视觉质检**：严禁实拍混贴卡通与逻辑幕文字卡片墙，独立质检官具备一票否决权。
- **单幕热重做 & 2.11× 增量并行渲染**：支持非破坏式版本回退与单幕热替换，配合 SHA-256 缓存大幅缩短局部修改渲染耗时。
- **面向首次访客重写产品主页并归档历史文档**：全面升级 `README.md` 与 `docs/index.html`，将 v2.3–v11 历史主页及 70 余份阶段性验证报告统一归档至 `docs/archive/`。

<details>
<summary>查看历史版本演进（v11.4 → v5.x → v2.3）</summary>

- **v11.x（2026-12）**：47+ 确定性动效原语、8 种艺术视觉媒介与本地风格扩展、60fps 交互预览工作台。
- **v9.x–v10.x（2026-11）**：品牌资产零侵入解耦、双人对话同框演播引擎、增量渲染缓存。
- **v7.x–v8.x（2026-11）**：本机离线 Qwen3-TTS 音色克隆与防尾音截断补丁、`-14 LUFS` 广播级响度与人声闪避。
- **v5.x–v6.x（2026-10）**：交互式课件分支（HTML/PPTX/PDF）、多风格矩阵与自动化审核工作台。
- **v2.3–v4.x（2026-10）**：初代企业内训动态课引擎，完整历史记录与验证档案保留在 [docs/ARCHIVE.md](docs/ARCHIVE.md) 与 [docs/CHANGELOG.md](docs/CHANGELOG.md)。

</details>
