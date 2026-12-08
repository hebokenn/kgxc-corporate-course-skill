# 视觉风格预设、本机风格拓展与去 AI 味守则（v2.1.0）

> 一门课的高级感不只是换个主色——必须先选定**视觉艺术媒介（Style Preset）**，再叠加 **16 套高对比色板**，二者正交组合；并支持用户在本机持续拓展专属风格。v2.1.0 将八大风格深度绑定至全部 `WM.*` 实体原语、SVG 笔触滤镜、圆角/直角规范与语义色保护。

## 1. 八套真正不同艺术媒介的内置视觉风格（像“素描 / 液态玻璃 / 版画 / 水彩 / 黑板 / 水墨 / 胶片”的画种区别）

在制作偏好确认阶段直接提供给用户选择（支持在 HTML 预览页底部 HUD 实时一键切换对比）。八套风格通过**底层 SVG 滤镜、纸纹/画布/黑板/银盐材质、光学折射、笔触线条与图表画法**拉开本质视觉差异，绝不是简单换配色或换对齐：

| 风格 ID | 中文名 | 视觉媒介定位 | 底层材质与线条笔触 | Chrome 与字幕 | 最适合场景 |
| --- | --- | --- | --- | --- | --- |
| `hand-drawn` | **手绘素描风** | 纸上钢笔素描与彩铅笔记 | 真实素描纸纤维肌理、微抖钢笔滤镜（`#kg-sketch-ink`）、彩铅斜线排线阴影（`#kg-hatch-*`）、荧光笔手涂高亮与红铅笔手绘双圈、清晰黑体字 | `course` + 纸感编辑字幕 | 知识科普、新人通识、原理白板拆解、生动门店培训 |
| `apple-liquid-glass` | **苹果液态玻璃风** | Apple Liquid Glass 光学折射 | 柔和流动光学背景场、`backdrop-filter: blur(32px) saturate(190%)` 液态玻璃折射透镜、顶部镜面高光折边、圆润 `30px` 胶囊与光学遮罩展开 | `minimal` + 电影纯净字幕 | 产品发布、旗舰宣传片、战略宣贯、高端品牌与系统演示 |
| `editorial-print` | **纯中文纸刊版画风** | 美术馆中文画册印刷 | **100% 纯中文、零英文装饰小字**；高克重米纸底、`0px` 刀切直角、纯油墨扁平纸面图表与中文序号（`一 / 二 / 三`） | `course` + 纸感编辑字幕 | 制度规则、价格财务拆解、方法论与管理课 |
| `bold-poster` | **丝网版画海报风** | 波普丝网印刷与展览海报 | 印刷网点肌理、高反差撞色大色块斜切、`2.5px` 粗黑轮廓 + `6px` 实心硬偏移投影、超粗海报字与强节奏硬切 | `minimal` / `none` + 电影纯净字幕 | 开营大片、活动宣发、强观念冲击 |
| `watercolor` | **水彩插画风** | 冷压水彩纸 × 湿边透明水色 | 冷压水彩纸肌理、湿边晕染滤镜（`#kg-watercolor-edge`）、柔和透明水色光晕与清晰现代字体 | `course` + 纸感编辑字幕 | 服务礼仪、情绪管理、企业文化、客户沟通软技能 |
| `chalkboard` | **粉笔黑板风** | 深墨绿教室黑板 × 粉笔笔触 | 墨绿炭黑板面颗粒、粉笔擦痕底纹、粉笔颗粒滤镜（`#kg-chalk-stroke`）与斜线粉笔涂抹（`#kg-chalk-hatch`） | `course` + 电影纯净字幕 | 定价算账、逻辑推导、方法拆解、考前带练 |
| `ink-wash` | **东方宣纸水墨风** | 手工宣纸纤维 × 浓淡泼墨 | 米白宣纸纤维纹、水墨晕染滤镜（`#kg-ink-wash`）、朱砂方印点睛与纯中文宋体留白美学（零装饰英文） | `course` + 纸感编辑字幕 | 领导力修炼、品牌价值观、管理心法、国风特辑 |
| `cinema-film` | **35mm 胶片电影风** | 银盐胶片颗粒 × 暗房调色 | 细腻 35mm 银盐颗粒、暖琥珀/青灰暗房光学晕光、宽银幕暗角与电影级纯净字幕 | `minimal` + 电影纯净字幕 | 案例复盘、门店故事、品牌纪录片、高质感宣传片 |

## 1.2 本机自定义风格拓展入口（永久保存，升级 Skill 不丢失）

用户随时可以在内置 8 套之外拓展自己的专属画种风格（如油画、木刻版画、建筑蓝图、拼贴剪纸、企业 VI 专版等），统一保存在本机目录：

- **本机持久化目录**：`~/.local/share/kgxc-course/styles/*.json`（可通过环境变量 `KGXC_CUSTOM_STYLES_DIR` 覆盖）。
- **自动发现**：所有保存在该目录的 `*.json` 自定义风格会被 `build_live_preview.mjs`、`audit_live_preview.mjs` 和 `render_director_incremental.mjs` 自动加载，升级 Skill 不会被覆盖。
- **三种拓展入口**：
  1. **HTML 预览页可视化拓展**：打开任意课程的 `live_preview.html` → 点击底部控制条右侧 **`+ 拓展风格`** → 选择视觉媒介基底（继承滤镜/材质）、定制底色/墨色/强调色/字体/自定义 CSS → 点「立即预览并暂存」实时看效果，再点「导出保存到本机 (.json)」放入 `~/.local/share/kgxc-course/styles/`。
  2. **CLI 命令行管理**（`scripts/manage_styles.mjs`）：
     - `node SKILL_DIR/scripts/manage_styles.mjs list`（查看 8 套内置 + 全部本机自定义风格）
     - `node SKILL_DIR/scripts/manage_styles.mjs create --id oil-painting --name "古典油画风" --from watercolor --canvas "#F3EAD8" --ink "#241B14" --accent "#9E2A2B"`
     - `node SKILL_DIR/scripts/manage_styles.mjs import ~/Downloads/oil-painting.json`
     - `node SKILL_DIR/scripts/manage_styles.mjs remove --id oil-painting`
  3. **直接对话让 AI 创建**：用户只需说「帮我新增一个 XX 风格（如建筑蓝图/古典油画）并保存到本机」，Agent 调用 `manage_styles.mjs create` 生成包含专属 SVG 滤镜与 CSS 材质规则的 JSON 文件并立即生效。

## 1.5 九大 Awwwards / Apple.com 级高级网页动效原语（内置 47 个原语）

- **开场动画**：`WM.preloaderIntro(opts, sT)`（00→100% 巨字计数 + 细线拉满 + 上下双幕帘撕裂展开）
- **遮罩展开**：`WM.clipMaskExpand(innerHtml, progress, opts)`（圆角小窗 / 圆形光圈 `clip-path: inset(... round ...)` 平滑撑满全幅 + 内部微缩景深）
- **视差滚动**：`WM.parallaxLayers(layers, scrollP, opts)`（远/中/前景多景深差速位移）
- **吸顶导航**：`WM.stickyNavFrame(navItems, activeIdx, bodyHtml, scrollY, opts)`（导航条毛玻璃吸顶锁定 + 下方长内容流畅滚动并高亮当前章节）
- **滚动渐显**：`WM.scrollReveal(items, scrollProgress, opts)`（随虚拟视口进入自动位移 + 去模糊 + 清晰锁定）
- **悬停菜单**：`WM.hoverMenuShowcase(items, activeFloat, openP, opts)`（虚拟光标滑过悬浮导航栏 + 磁吸高亮滑块 + 弹簧下拉 Mega-Menu）
- **巨字跑马灯**：`WM.kineticMarquee(rows, sT, opts)`（88–120px 实心字与 `-webkit-text-stroke` 镂空描边字双行反向高速流动）
- **横向滚动**：`WM.horizontalScrollGallery(panels, scrollP, opts)`（全幅画廊横向推拉 + 面板内部独立视差 + 顶部进度标尺）
- **滚动叙事**：`WM.scrollytelling(pinnedHtml, beats, progress, opts)`（一侧核心视觉吸屏连续形变，另一侧叙事章节垂直滚过视口聚焦）

## 2. 去 AI 味视觉红线（强制遵守）

1. **禁止“AI 蓝紫极光 + 48px 科技网格”**：深色高潮统一使用纯炭黑 / 暖炭黑 / 极克制微光材质，绝不铺满蓝紫粉霓虹渐变加背景网格。
2. **禁止满屏圆角卡片堆砌**：不要习惯性把一切文字和图表都套进 `border-radius: 22px + 粗边框 + 重阴影` 的 SaaS 卡片里；优先使用无框巨字（`WM.kineticHero`）、发丝线分屏（`WM.editorialSplit`）、建筑数字标尺（`WM.metricRuler`）和直接铺在画布上的无框图表。
3. **禁止无意义的英文装饰 Kicker**：中文课程页面严禁在标题上方硬塞 `DOCUMENT TO COURSE AST`、`01 · LOCAL AUDIO ENGINE`、`LAYER 02 · DOM STAGE`、`ZERO DRIFT` 这类装饰性全大写英文；需要眉标时用克制的中文编号或业务短词（如 `01 / 价格口径`）。
4. **禁止半屏干空超过 1.5 秒**：等待下一句台词期间，舞台不得空置大半屏或飘浮孤立的圆点/线条；用前置构图锚点或渐进视觉铺垫保持画面平衡。
5. **禁止老式粗黑描边字幕**：统一走 `VM.drawCleanCaption` 现代排版字幕（`cinema` / `editorial` / `glass_pill`），不再使用厚重黑框描边白字。
6. **禁止场景根容器写死不透明底色 & 必须标注 `data-wm-surface="1"`**：所有非实景场景的最外层 `<div>` 必须使用 `background:transparent;`（严禁覆盖 `.dom-stage-layer` 的底幕），信息主面板/卡片标注 `data-wm-surface="1"`（所有 `env.WM` 物理原语已自动注入），语义正/误高亮标注 `data-wm-tone="ok|bad|warn"` 以免在深色黑板或胶片风中被统一漂白，确保切换 8 套风格时纸纹/水彩/黑板/液态玻璃/网点/胶片材质及 SVG 线条滤镜联动生效。

## 3. 一码多皮省 Token 标准流程：1 套主风格过审 → 用户自选 → 定稿压制 MP4

1. **一码多皮（只写 1 份语义场景脚本）**：使用 `var(--surface)` / `var(--ink)` / `var(--accent)` 等语义变量与 `data-wm-surface="1"` 构建单份 `scenes.js`，`build_live_preview.mjs` 1 秒内打包出自带 8 套视觉媒介切换栏的 `live_preview.html`；底部 HTML 分段章节进度条（`#dom-progress-bar`）同步适配各风格材质，实景剧场与软件 UI 特写自动屏蔽深色底色倒灌。
2. **省 Token 审计纪律（只审 1 套主风格，禁全量 8 套读图）**：模型默认**仅针对当次选定的 1 套默认/首选风格**执行 `node SKILL_DIR/scripts/audit_live_preview.mjs --style <chosen>` 过 S/B/C 三时刻与过程防退化门槛（`dom_overflow` / `opacity_lightup` / `opening_spoiler_dump` / `static_ppt_grid` / `cover_leak`），严禁每次把 8 套全部截图读入上下文浪费视觉 Token；其余 7 套风格完全留给用户在浏览器里零成本自由点选对比。
3. **用户拍板后再压单风格 MP4**：发给用户交互式 HTML 预览后，若用户拍板改用了另一套风格，**只需针对最终拍板的那 1 套风格补跑 1 次快速抽帧比对确认无误**，随后调用 `render_director_incremental.mjs` 按这 1 套风格渲染最终 MP4 与双门禁终审。
