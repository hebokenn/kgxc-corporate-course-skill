# 视觉风格预设、本机风格拓展与去 AI 味守则（v11.4.0）

> 一门课的高级感不只是换个主色——必须先选定**视觉艺术媒介（Style Preset）**，再叠加 **16 套高对比色板**，二者正交组合；并支持用户在本机持续拓展专属风格。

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

## 3. 省资源标准流程：先交互式 HTML 预览确认，再压制全片 MP4

1. **先出 60fps HTML 实时预览**：用 `build_live_preview.mjs` 在 1 秒内打包单文件交互预览页（同步配音与转场，内置 8 套艺术媒介 + 本机自定义风格实时切换与 `+ 拓展风格` 工坊）。
2. **先跑 5 秒无压片自检**：运行 `node SKILL_DIR/scripts/audit_live_preview.mjs --preview <live_preview.html> --out-dir <audit_dir>`，直接对 HTML 预览执行 **DOM 溢出 + 字幕区碰撞 + 跨元素文字/节点重叠（`element_overlap`）** 硬检验，并导出各场高清截图供目视核查。
3. **用户拍板后再压 MP4**：把通过自检的交互式 HTML 预览发给用户（双击浏览器即看 60fps 真动效，还能切风格、拓展新风格）；**待用户明确确认画面、节奏和风格后**，再调用 `render_director_incremental.mjs` 渲染最终 MP4 与双门禁终审，避免反复白渲视频浪费算力与时间。
