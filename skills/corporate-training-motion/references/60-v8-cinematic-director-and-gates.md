# 9.5.0 元素驱动导演引擎、强契约与交付硬门禁（唯一权威规范）

> **优先级声明**：本规范与 [9.5.0 杂志级信息层级、跨场连续动画与反套路视觉多样性规范](70-v9-editorial-info-design-and-diversity.md) 共同构成 `9.5.0` 视频制作、人物演出、信息层级、道具互动、定机位与分镜切换、蓝图实渲对账、避让、分场景增量并行渲染与验收的**最高权威规范**。当 `references/` 目录下的历史 6.x / 7.0.0 / 8.x / 9.3 / 9.4 文档与 9.5.0 冲突时，**一律以 9.5.0 为准**。

---

## 1. 小样即正片引擎原型（彻底消除“正片连小样都不如”）

1. **同一套引擎代码贯通小样与全片**：
   - 小样与完整系列正片**必须共用同一份基于 `DirectorStage` + `CourseActorsCute` + `VisualMetaphors` 的渲染内核与场景模块**。
   - **严禁**小样手写电影级逐镜演出、到全片时另起炉灶改写成简陋的“20+ 个白框填字模板分发器”。
   - 完整系列每集的表现丰富度、镜头调度与人物演出精度**只能高于或等于已确认小样，绝不允许降级**。
2. **三件核心前端库必须同时加载**：
   - `workbench/motion/actors_v3_cute.js`（`window.CourseActorsCute`）
   - `workbench/motion/visual_metaphors.js`（`window.VisualMetaphors`）
   - `workbench/motion/director_stage.js`（`window.DirectorStage`）

---

## 2. 强契约 API 速查表（错参即抛错，禁止凭记忆瞎传）

### 2.1 `window.CourseActorsCute`（人物引擎）

- **行走必传 `walkState`**（严禁传 `walkPhase` / `strideAmp`，8.0.0 会在运行期直接 `throw Error`）：
  ```js
  const ws = CA.computeMoodWalk(fromX, toX, sceneT, startT, 'brisk', 1.72);
  // 合法步速模式: 'stroll' | 'brisk' | 'rush' | 'cold_exit'
  const bounds = CA.paintExpressive(ctx, cfg, {
    x: ws.x, footY: 850, scale: 1.72, facing: 1,
    walkState: ws, // ← 必填！缺少则直接导致走路飘移并被审计拦截
    speaking: true, t, mood: 'happy', gesture: 'explain', blink,
  }, ACTOR_IMAGES);
  ```
- **唯一合法 `mood` 枚举**（传其它值直接抛错）：
  `happy` | `neutral` | `tense` | `confused` | `cold` | `anxious` | `sad` | `shy` | `sweat` | `worried`
- **唯一合法 `gesture` 枚举**（传其它值直接抛错）：
  `idle` | `welcome` | `point` | `wave` | `push_away` | `explain` | `present` | `worry` | `reject`
- **手持道具插槽 `heldProp` 与实时手部锚点（8.2.0 新增）**：
  - 合法 `heldProp` 类型：`phone` | `qr_card` | `card`（支持简写 `'phone'` 或对象 `{ type: 'phone', screenColor: '#6AA6FF', tilt: -0.18 }`；传未知类型直接抛错）。
  - `bounds = CA.paintExpressive(...)` 与 `CA.getActorBounds(st)` 实时返回世界坐标手部锚点 `bounds.frontHand` / `bounds.backHand`（用于对接 `VM.drawHandoverProp` 递交动画或 `VM.drawScreenInset` 屏幕特写引导线）。
- **实时人物包围盒与防重叠锚点**：
  `const bounds = CA.getActorBounds(st)`（`paint()` 与 `paintExpressive()` 也会直接返回 `bounds`）：
  - `bounds.headX / headY / mouthY / footY / rootX / frontHand / backHand`
  - `bounds.headRect`、`bounds.bodyRect`、`bounds.exclusionRect`

### 2.2 `window.VisualMetaphors`（空间避让、累进留存、道具互动与开放画布原语）

- **速度线精确签名**（传像素坐标如 `1300` 直接抛错）：
  `VM.drawSpeedLines(ctx, progress /* 0..1 */, dir /* -1 | 1 */, color, count)`
- **印章徽章精确签名**（切勿漏传前景色 `fg`，否则 `progress` 错位导致印章隐形）：
  `VM.drawStampBadge(ctx, cx, cy, text, bg, fg, progress, angle = -0.07, fontSize = 24)`
- **防重叠对话气泡**（强制替代手写坐标气泡）：
  `const rect = VM.drawSmartSpeakerBubble(ctx, speakerBounds, text, { progress, border, exclusionRects: [otherActorBounds.exclusionRect, logoLightboxRect] })`
- **弹幕/标签/花字自动避让人物**：
  `const safeRect = VM.placeAvoidingActors(candidateRect, [staffBounds.exclusionRect, custBounds.exclusionRect])`
  弹幕与浮标必须经过 `placeAvoidingActors` 计算后绘制，严禁压住人物头部、眼睛或背景 Logo。
- **9.0.0 杂志级排版底座与低套路可选信息图原语（详见 [70 号规范](70-v9-editorial-info-design-and-diversity.md)）**：
  - 网格与唯一 L1 标题：`VM.GRID_12` / `VM.gridCols(startCol, spanCols)`、`VM.drawQuietTopBar(...)`、`VM.drawEditorialHeadline(...)`；
  - 指向与归因 Callout：`VM.drawLeaderLine(...)`、`VM.drawGroupingBracket(...)`；
  - 低套路可选信息图：`VM.drawSpotlightHorizontalBars(...)`（分组水平条 + 聚光灯退阶）、`VM.drawPictogramGrid(...)`（人像/设备点阵）、`VM.drawJourneyFunnel(...)`（横向旅程断点）、`VM.drawEditorialChecklist(...)`（无框行动清单 + 虚线防剧透骨架槽）。
  - **组件解绑原则**：上述原语与旧版 `drawSculptureBar` / `drawKpiRail` / `drawCumulativeStack` / `drawFloatingTag` 均为**可选工具**，严禁为过门禁而将同一组数据同时塞进主图表与右侧 `drawKpiRail` 重复展示，严禁反复用 `drawSculptureBar` 做整集排列组合，也禁止用 `drawFloatingTag` 冒充主标题或行动清单。
- **累进留存原语（按需选用，防原地覆盖）**：
  - 同一场景内并列多条指标或连续事件点须在清晰网格中累进排开（优先选用 `VM.drawSpotlightHorizontalBars` / `VM.drawEditorialChecklist` / 业务定制图形，亦可按需选用 `VM.drawKpiRail` / `VM.drawCumulativeStack`），**严禁在同一坐标原地改字覆盖前一条**，更**严禁在已有主图表时再用右侧 `drawKpiRail` 复述同一组数字**。
- **物理递交道具、垂直放正桌面展机与锚定屏幕特写（根治实景悬空与歪斜手机）**：
  - `VM.drawTabletopPhone(ctx, x, tableY, { screenColor, badge, accent, scale })`：在柜台底座上**严格垂直（`0°`，禁止在平桌面人为加倾斜角）**放置检测/展示真机，返回 `{ anchorPt, rect }` 直接对接 `VM.drawScreenInset` 与 `auditor.recordProp(..., { attachment: 'table', interactive: true })`。
  - `VM.drawHandoverProp(ctx, staffBounds.frontHand, custBounds.frontHand, progress, { type: 'phone' | 'qr_card' })`：沿抛物线弧度在两人手部锚点间传递真机或企微卡。
  - `VM.drawScreenInset(ctx, anchorPt, boxRect, { mode: 'camera_live' | 'video_cinema' | 'search_loading' | 'qr_wechat', title, subtitle, progress })`：从手持手机或桌面展机拉出引导线弹出真机功能特写窗，讲完即收回。
  - `VM.draw3DPhoneProp(..., opts)` 新增可选 `{ showOrbit: false, showShadow: false }`；全息轨道悬浮 3D 手机**仅限封面与抽象隐喻舞台，严禁在 `cinematic_store` 实景里无互动悬空摆放**。
- **旧版开放画布原语（仅按需可选，单集内同类图表 ≤ 1 次）**：
  - `VM.drawOpenChapterDots` / `VM.drawSculptureBar` / `VM.drawFloatingTag` 保留向后兼容；新课优先使用 9.0.0 的 `drawEditorialHeadline`、`drawSpotlightHorizontalBars`、`drawPictogramGrid`、`drawJourneyFunnel`、`drawEditorialChecklist` 及按本课业务现场定制的原生 Canvas/SVG 图形。
- **底部「分段章节进度条」（默认「融合进度胶囊」方案 A，高 `48px`，严禁退化为单根总进度条）**：
  ```js
  const navSegments = DS.buildNavSegments(data.lines, CHAPTER_NAV_SPECS, data.totalDuration);
  const navInfo = VM.drawSegmentedProgressBar(ctx, navSegments, t, PAL, { style: 'inline_pill' });
  if (AUDITOR && navInfo) AUDITOR.recordProgressBar(navInfo);
  ```
  按真实音频时长比例分配段宽（带最小宽度保底），自动区分已学（柔蓝底）、当前推进（主色描边 + 内部柔和渐变填充 + 底部蓝金细边推进，绝不切字）、未学（浅灰空胶囊）；单行无标点字幕置于 `y = 988` 独立留空。封面第 0 帧、片头与片尾不显示进度条。

### 2.3 `window.DirectorStage`（双层时间轴 + 发声锚点 + 停稳运镜 + 渲染遥测）

- **双层时间轴状态机 + 发声起点与词锚点（彻底消灭“动画重播”与“画面抢先旁白”）**：
  ```js
  const st = DS.resolveTimeline(data.lines, t);
  // st.sceneT: 当前连续场景内的单调递增时间 —— 跨 Beat 绝不归零！
  // st.speechT: 扣除 TTS 句首静音后的实际发声推进时间 —— 气泡/句首触发统一用 speechT！
  // DS.phraseTime(beat, '关键词', st.sceneStart): 计算句内指定词真正说出口的 sceneT 时刻，绝不提前抢跑！
  const formulaAt = DS.phraseTime(steps[4].line, '体验等于实际感知', st.sceneStart);
  ```
- **全片锁定机位（`steadyCamera`）与干脆分镜切换（`evalShotCuts`），彻底禁止慢推与晃镜（9.4.0）**：
  ```js
  // 默认：所有信息/隐喻/总结/实景场景一律锁定机位（零慢推、零晃动）
  const cam = DS.steadyCamera();

  // 实景人物拿道具/演示界面需要特写或近景时：用离散分镜切景（每镜内部绝对锁稳，瞬时切景）
  const cam = DS.evalShotCuts([
    { at: 0.0, id: 'wide',    x: 0, y: 0, zoom: 1.0 },
    { at: t3,  id: 'prop_cu', focusX: staffBounds.frontHand.x, focusY: staffBounds.frontHand.y, zoom: 1.48 },
    { at: t5,  id: 'medium',  x: 0, y: 0, zoom: 1.0 },
  ], st.sceneT);

  // 画面推进靠元素物理演变与跨场接力，绝不靠镜头慢推/左右晃动
  const hero = DS.evalTransformChain([
    { at: 0.0, x: 960, y: 460, w: 680, h: 220, scale: 1.12, holdUntil: t2 },
    { at: t2 + 0.55, x: 160, y: 210, w: 420, h: 120, scale: 0.92, ease: 'easeInOutQuart' },
  ], st.sceneT);
  auditor.recordMotionElement('hero_card', hero, { scale: hero.scale });
  auditor.recordMotionBeat('path_grow'); // 非卡片图形/曲线/道具演进时登记当前节拍活力
  auditor.recordAnchor('smb_badge', hero, { side: 'out' }); // 跨场共享元素魔术移动锚点
  ```
- **渲染遥测审计（生成 `render_audit.json`）**：
  ```js
  auditor.beginFrame(frameIdx, t, st, st.layoutKind, cam);
  const staffBounds = CA.paintExpressive(ctx, CAST.staff, staffState, ACTOR_IMAGES);
  auditor.recordActor('staff', staffBounds, staffState.walkState);
  auditor.recordReveal('summary_col1', st.sceneStart + col1At, sT >= col1At);
  auditor.recordMetricSlot('kpi_1', '发掘线索得分率', '< 10%', kpiRect); // 同槽位改写不同指标将被门禁 A 拦截
  auditor.recordProp('demo_phone', phoneRect, { attachment: 'hand', interactive: true }); // 实景无互动悬空将被拦截
  auditor.recordPanel('board_main', panelRect, { contentKey: beat.id }); // 巨幅卡片高频快闪翻页将被拦截
  auditor.recordHeadline('sc05_l1', headlineRes.rect); // 9.0.0: 同屏双 L1 标题将被拦截
  auditor.recordDataCarrier('left_bars', ['>60%', '>50%', '近2/3', '>1/5', '21%'], bars.rect, 'horizontal_bars'); // 9.0.0: 同屏双载体复述同一组数据将被拦截
  auditor.recordVisualPattern('horizontal_spotlight_bars', { skeleton: 'grid_7_5' }); // 9.0.0: 同集内置图表重复超限与相邻构图克隆将被拦截
  const bubbleRect = VM.drawSmartSpeakerBubble(ctx, staffBounds, st.beat.speaker_bubble, { ... });
  if (bubbleRect) auditor.recordText('bubble', bubbleRect, 'bubble');
  // 渲染完毕调用 auditor.finalize() 写出 render_audit.json
  ```
- **分场景整帧切片、自动缓存失效与并行渲染（8.3.0 / 9.0.0 持续沿用）**：
  - `DirectorStage.partitionSceneFrames(lines, totalDuration, fps = 24)`：按连续 `scene_id` 切出无缝无重叠的精确整帧区间 `[startFrame, endFrame)`，保证每帧归属与 `resolveTimeline(lines, f / fps)` 完全一致。
  - `DirectorStage.mergeFrameAudits(segmentAudits)`：按场景顺序无损合并各场景的 `auditor.finalize()` 遥测（含跨场景连续 `card_box` 计数、分段进度条已访问集合并集、全部 11 类违规数组含 9.0.0 反冗余/反模板重复统计与镜头汇总），产出与全量单次渲染 100% 等价的 `render_audit.json`。
  - 共享增量并行渲染引擎：`node SKILL_DIR/scripts/render_director_incremental.mjs --html <director.html> --audio-dir <audio> --out-dir <out> --tmp-dir <tmp> --meta-json <meta.json> [--intro <intro.mp4> --outro <outro.mp4>] [--workers 3]`。
    - 要求导演 HTML 将各场景绘制函数命名为 `function renderScXX(...)`（或使用 `// @scene:start <id>` … `// @scene:end <id>` 标记）并在 `SCENE_RENDERERS` 中映射，即可实现**改 1 个场景只重渲该场景、改 `window.renderCover` / `epMeta.cover` 零正文场景失效、改剧集局部辅助函数（如 `drawDeskPhone`）仅重渲实际传递调用该函数的场景、改共享库/全局常量/`renderFrame`/总时长则自动全量失效重渲**；多标签页并行渲染脏场景后以 `-f concat -c:v copy` 无损拼接并产出 `render_cache_report.json`。

---

## 3. 音画同步、禁止抢跑重播、定机位总结与去 PPT 化红线

1. **禁止机械切句克隆场景，严禁画面抢先旁白出现**：
   - `lines.json` 中每个 Beat 必须声明 `scene_id`、`layout_kind`（`cinematic_store` | `kinetic_metaphor` | `data_sculpture` | `summary_board` | `card_box`）和本句专属的 `visual_cue`（说明这句口播让画面产生什么新推进）。
   - 相邻两条 Beat 若共享同一个 `scene_id`（同一场戏/同一视觉舞台），**严禁把入场动画绑定到 `beatT` 导致跨句归零重播**；必须用 `sceneT` 承接连续动作与已完成状态。
   - **声画严禁抢跑（零剧透铁律）**：
     - 严禁在场景刚切入 `sT = 0` 时就把后续多个 Beat 才讲到的条目、三栏要点、多阶标题或剧透标签一口气全画出来——必须**讲到哪条、哪条才出现**；
     - 严禁对步骤切换写负偏移（如 `t3 - 0.1`、`t4 - 0.15`、`t4 - 0.3`）；
     - 对话气泡必须用 `st.speechT`（扣除 `tts_sync.py` 实测的 `speech_onset_sec` 句首静音，人开口再出泡）；句内中后段的核心公式、数字结论、结尾“谢谢大家”等必须绑定 `DS.phraseTime(beat, phrase, sceneStart)`，并在渲染器里调用 `auditor.recordReveal(id, targetAbsTime, visible)` 供门禁 A 硬检。
   - 对话气泡 `speaker_bubble` 必须与当前 Beat 的 `role` 和口播正文实时对齐，禁止旁白说话时挂角色气泡，禁止后一句仍残留上一句气泡。
2. **必须通过 `tts_sync.py --strict-beats` 合成配音**：
   - `tts_sync.py` 自动实测每条 WAV 的真实起声点 `speech_onset_sec / speech_start / speech_end` 与可选 `cue_words` 锚点，并从 `speech_start` 对齐生成单行无标点字幕。禁止另写临时脚本绕过校验。
3. **PPT 框体、反快闪翻页与定机位总结板书硬边界（8.2.0 升级）**：
   - `card_box`（白框/圆角卡片排字，仅限必要横向对比）占全集 Beat 数**严格 ≤ 25%**，且**严禁连续超过 2 个 Beat**。
   - **严禁把大面积整屏翻页卡片伪装成 `kinetic_metaphor` / `data_sculpture`**：案例深度拆解、要点对照段严禁用一个占屏 ≥ 28% 的大框每 2–4 秒清空重写文字（快闪 PPT，学员根本来不及看）。必须改用**开放画布累进舞台**（每个分析主题稳定停留 **10–24 秒**，以人物对照 + 立体雕塑/天平/温度计/峰终曲线 + `VM.drawFloatingTag` 累进保留）；门禁 A 通过 `rapid_card_flip_violations` 硬拦截连续 ≥ 3 次、单屏 `< 5s` 的大面积卡片快闪翻页。
   - `summary_board`（专用于一屏要点总结卡、讲义/练习收尾清单，占全集 Beat 数 **≤ 22%**）：不受 `card_box` 连续 2 Beat 上限约束，但**必须使用 `DS.steadyCamera()` 定机位零晃动**（`pan_span_px ≤ 12` 且 `zoom_span ≤ 0.025`），严禁把总结页伪装成 `kinetic_metaphor` 塞假运镜，画面推进必须由“讲到哪栏/哪条才逐项揭示”驱动。
   - 其余主教学段落必须使用实景纵深门店演绎（`cinematic_store`）、开放画布视觉隐喻动画（`kinetic_metaphor`）或立体数据雕塑/动态曲线（`data_sculpture`），且曲线、柱图、公式高亮必须有真实绘制演进。
4. **信息生命周期分级与实景道具物理接地铁律（8.2.0 新增）**：
   - **禁止并列信息原地覆盖**：只有「对话气泡（`bubble`）」和「同一物理量状态演变（如温度升高、天平倾斜）」允许原地替换。凡是同场内的**并列诊断得分率（如状态 `<30%` 与建联 `<10%`）或连续案例失误链**，必须使用 `VM.drawKpiRail` / `VM.drawCumulativeStack` 累进排开（旧条目温和退阶但完整可读），并通过 `auditor.recordMetricSlot()` / `recordText(..., 'kpi' | 'evidence')` 接受门禁 A `info_overwrite_violations` 校验。
   - **实景门店禁止无互动悬空道具**：`cinematic_store` 实景门店背景的展示桌本身已摆放接地真机，**平时对话/迎宾/口播阶段严禁在画面正中额外漂浮一台带轨道圈的 `draw3DPhoneProp`**。凡剧情需要手机/名片互动（现查资料、演示功能、递机试拍、递企微码），必须采用**三层接地法**：① `CourseActorsCute` 的 `heldProp` 直接握在手心；② `VM.drawHandoverProp(fromHand, toHand, p)` 沿弧线真实递交；③ `VM.drawScreenInset(anchorPt, boxRect, opts)` 拉出引导线展示真实功能界面并在讲完后收回。全息悬浮 3D 手机仅限封面及抽象隐喻舞台，门禁 A 通过 `floating_prop_violations` 硬拦截实景悬空道具。
5. **全片锁定机位 + 分镜切景 + 元素持续演进红线（9.4.0 替代旧“强制运镜”）**：
   - **彻底废除“动态场景必须有运镜”要求**：`cinematic_store` / `kinetic_metaphor` / `data_sculpture` / `summary_board` / `card_box` 全片默认锁定机位（`DS.steadyCamera()`）；**严禁任何缓慢推进（Ken Burns）、平移漂移或左右摇晃运镜**（门禁 A 通过 `gratuitous_camera_motion_violations` 与 `camera_sway_violations` 硬拦截，凡连续漂移 `>= 4` 帧且 `zoom_span > 0.008` 或 `pan_span_px > 6` 直接不通过）；
   - **允许干脆的分镜切换（`DS.evalShotCuts`）**：实景门店或细节说明需要切近景/特写（例如人物拿起手机、递交企微码、聚焦界面按钮）时，用离散分镜切景（每镜内部绝对锁稳、切点单帧瞬切，零连续漂移）；
   - **元素生命力硬底线（`scene_liveness_violations`）**：画面推进由元素位移、形变、路径生长、FLIP 重排、人物接地动作或分镜切景完成，要求 ≥ 3 个节拍的动态场景中至少 **50% 以上的节拍**存在真实元素演进，杜绝“开头 0.5 秒滑入、后面全程静止”或“靠运镜掩盖静态网格”。
6. **口播发音分离、构图安全距与局部热替换一致性**：
   - **发音与字幕分离（`tts_text` + 默认口语规整）**：`tts_sync.py` 默认将口播中的 `WOW` 规整为“哇哦”、将章节前导零 `第 01 节`–`第 09 节` 规整为“第一节”–“第九节”（不读“零一/零二”），同时保持字幕与画面原样；其他英文缩写、专有名词或多音字可直接为该 Beat 指定 `tts_text` 覆写发音（改动自动触发增量重配与缓存刷新）。
   - **同场景子幕非重叠交接与左边缘气泡安全距**：同一 `scene_id` 内从上一子幕切入下一子幕时，上一子幕的浮标/清单必须在下一子幕人物入场前完全淡出；靠近左侧站位的人物调用 `drawSmartSpeakerBubble` 时显式设置 `safeBounds.minX ≥ 100`（并计入 `zoom > 1` 放大裁边），确保气泡不贴边截断。
   - **曲线轴标净底衬与装饰粒子避字**：波形/折线横穿时间轴刻度时为刻度加柔和底衬，星芒等装饰粒子置于卡片或徽章两侧留白处，不飘压标题文字。
   - **片尾音乐软淡出与热替换一致性**：拼接品牌片尾（如 R5/R8 `outro-1080p24.mp4`）时对片尾音轨最后 `0.35s` 施加 `afade=t=out` 柔和淡出；若采用 `-c:v copy` 局部热替换重配音频，必须确保所有重配 WAV 严格锁在原渲染 `timeline.json` 槽位内，且 `.srt` 与 `timeline.json` 尾部漂移 ≤ 0.8s（门禁 A 自动校验）；一旦时长变动影响句内锚点或节奏，必须按最新 `audio_manifest.json` 同步重渲。

---

## 4. 不可跳过的双验收门禁（不通过禁止交付）

每支小样与每集正片在交付前，**必须同时通过以下两道门禁**：

### 门禁 A：自动化硬校验（零容忍，返回码必须为 0）
```bash
python3 SKILL_DIR/scripts/verify_delivery.py <final.mp4> \
  --srt <final.srt> \
  --cover <cover.png> \
  --timeline <timeline.json> \
  --render-audit <render_audit.json> \
  --strict-ppt-guard \
  --require-attached-pic
```
该命令会自动阻断：
- 任意 1 帧人物无接地步态滑行/飘移（`floating_walk_violations > 0`）
- 任意 1 处文字/气泡/弹幕与人物头身或字幕安全区重叠（`text_actor_overlap_violations > 0`）
- 任意 1 处跨 Beat 动画归零重播（画面像素回弹检测 + `scene_replay_violations > 0`）
- **任意 1 处画面元素或对话气泡抢先旁白起声点/词锚点超过 80ms（`premature_reveal_violations > 0`）**
- **任意 1 处并列指标或事件卡片在同一坐标原地覆盖前一条（`info_overwrite_violations > 0`）**
- **任意 1 处 `cinematic_store` 实景门店出现无接地、无手部绑定、无互动的悬空道具（`floating_prop_violations > 0`）**
- **任意 1 处 `kinetic_metaphor` / `data_sculpture` 场景内用巨幅卡片每 2–4 秒连续整屏翻页冒充动效（`rapid_card_flip_violations > 0`）**
- **任意 1 个场景存在禁止的缓慢推进/平移漂移/左右摇晃运镜（`gratuitous_camera_motion_violations > 0` 或 `camera_sway_violations > 0`）**
- **任意 1 个动态场景缺乏持续元素演进、故意漏报运动遥测或仅开头短暂入场后半段静止（`scene_liveness_violations > 0` 或 `static_ppt_grid_violations > 0`，`recordText(..., 'card')` 自动追踪且运镜不再豁免）**
- **任意 1 个多节拍信息场景在 Beat 0 开场就一次性画满 85% 以上内容卡片且无空间重排（`opening_spoiler_dump_violations > 0`，禁止为凑像素密度提前剧透铺满静态白框）**
- **蓝图与实渲交叉核验不通过（`blueprint_render_parity`：蓝图声明 `shot_cuts` 但 `shot_cut_count=0`、声明 `shared_anchor` 但前后场未成对登记 `auditor.recordAnchor(token, rect)`、或动态场景无真实元素运动遥测）**
- **任意 1 处同屏双载体复述同一组数据（`redundant_data_violations > 0`）、同屏叠双 L1 标题（`double_headline_violations > 0`）、同集内置图表/骨架连用超限与相邻模板克隆（`visual_pattern_violations > 0`）**
- **任意 1 处中文界面无意义装饰性英文（`decorative_english_violations > 0`）、1080p 过小字号（`small_font_violations > 0`）或实景门店半透明叠卡透底（`translucent_overlay_violations > 0`）**
- 可选 `--visual-blueprint <visual-blueprint.json>` 蓝图未通过 9.4.0 定机位/分镜策略、跨场连续衔接、视觉多样性、骨架节奏、纯中文洁净与反冗余硬检
- 靠微抖镜头欺骗静态帧检测（16×16 宏块结构差拦截，同时对全片定机位下的真实局部/元素演进精确放行）
- PPT 框体占比 > 25% 或连续 > 2 个 Beat，或 `summary_board` 占比 > 22%
- 完整正片未接入分段章节进度条（退化为单根总进度条或未随时间轴切换分段）
- SRT 字幕与渲染 `timeline.json` 尾部漂移 > 0.8s
- 音画解码错误、48kHz AAC 异常、封面停超过第 0 帧、单行无标点字幕错误、尾音截断风险

### 门禁 B：真实成片抽帧目视核验（必须实际查看编码后图像）
交付前必须从**最终编码 MP4** 中抽取关键帧并用图像读取工具实际目视检查，至少覆盖：
1. **人物迈步中段帧**（确认双腿真实迈开弯曲、脚底着地阴影吻合、非僵腿飘移）；
2. **对话气泡 / 弹幕 / 花字高峰帧**（确认文字完全避开人脸、身体与背景 Logo，且气泡文案与当前底部字幕同步）；
3. **关键结论、并列指标与总结卡的“触发前 0.2s vs 触发后 0.4s”对照帧**（确认未讲到的条目/结论/结尾问候绝不提前剧透，并列得分率与案例失误链累进留存不原地覆盖，深度拆解开放画布无快闪 PPT 框感，一屏总结卡构图完全稳固不晃动）；
4. **实景门店道具接地与互动帧**（确认平时对话无悬空漂浮的孤立 3D 手机，演示/递机/查资料时手机真正在手或经引导线弹出特写屏）；
5. **首帧封面、第 1 帧片头、结尾总结卡与末句收尾**；
6. **9.0.0「眯眼测试（Squint Test）」与清晰度否决核查**：每帧仅 1 套 L1 观点标题与 1 个视觉主角、零双载体重复复述同一组数据、零漂浮胶囊贴纸墙、全集非实景页具有多样的构图骨架节奏与贴合业务的图形语言（非满篇左图右文或柱图/卡片排列组合），且卡片/清单字号清晰（正文 ≥ 22px）、实景叠卡实底不透背后货架、无多余英文装饰词。

发现任何上述缺陷，必须在渲染端修完并重跑门禁 A + 门禁 B 后方可交付用户。
