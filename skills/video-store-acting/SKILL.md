---
name: video-store-acting
description: 【导演核心子模块 · Step 4.2b 门店情景表演、道具调度与真机演示规范 v1.0】凡包含门店人物情景演绎（WM.storeStage / 顾客与顾问互动）的场景必须调用。唯一裁决：防开场干念冻人、waypoints 连续走位防瞬移、三拍真实动作衔接（放下手头活/低头玩手机/递交真机/无声离岗）、带人物指向尾针的对白气泡、微反应情绪徽章、以及模拟真实 iPhone/Apple Watch 界面的 WM.deviceMockup 侧边演播规范。
---

# 门店情景表演、道具调度与真机演示规范（Step 4.2b · v1.0）

> **定位**：解决企培动画中“角色直愣愣站桩、瞬移闪烁、文字说放下手头活画面却没动作、演示手机却只画个抽象文字框、开场旁白干念人物冻住”的五大顽疾。凡含人物出镜或 `WM.storeStage` 的场次，在编写分镜与编码前必须加载本 Skill。
> **唯一官方人物与实拍资产（先查 `.agents/skills/_shared/ASSET_REGISTRY.json`）**：
> - **官方可动人物引擎（强制）**：`.agents/skills/_shared/runtime/actors/actors_v3_cute.js`（`window.CourseActorsCute`）+ 角色规范 `.agents/skills/_shared/runtime/actors/roles.json` + 原版胸标 `.agents/skills/_shared/runtime/actors/kg-original.png`；**严禁 AI 用 SVG 圆形/梯形硬拼火柴人！**
> - **真实门店高清实拍库（S15/S04 专用）**：`.agents/skills/_shared/media/store_photos/manifest.json`（9 张 8K/4K 实拍）。

---

## 铁律 1 · 禁止开场干念冻人（Anti-Frozen-Intro）

- **严禁**在旁白朗读案例引入语、背景概括或神秘访客得分数据时，提前把门店舞台与静止不动的角色挂在画面上干等 6–10 秒！
- **正确做法（二选一）**：
  1. **独立引言动效转实景**：Beat 1（案例背景/低分数据拍）先用全屏动效对比卡或动态得分仪表盘承接，讲到具体顾客进店/互动（Beat 2）时，通过推镜/拉帘切入动态运转中的门店舞台；
  2. **开场即带连续走位表演**：若 Beat 1 直接进门店，角色从第 `0.0s` 起就必须处于连续动态行为中（如店长满屏巡店行走、顾客推门进店张望、员工在展桌整理设备），绝不允许超过 `1.5s` 的双人木偶静立。

---

## 铁律 2 · `waypoints` 连续走位锁（彻底消灭“超人瞬移”）

- **严禁**在多段走位场景里用 `sT >= tX ? x2 : x1` 动态改 `toX` 和 `walkStart` 同时把 `fromX` 写死——这会导致时间跨越 `tX` 时角色瞬间闪回 `fromX` 再重跑！
- **唯一合法多段走位写法**：统一向 `WM.storeStage` 传入 `waypoints` 数组，引擎按时间轴自动做 $C^0$ 连续插值，数学上杜绝瞬移与闪烁：
  ```js
  {
    id: 'customer_m',
    preset: 'cust_male_glasses',
    roleLabel: '张先生（选礼物）',
    waypoints: [
      { t: 0,      x: 340, facing: 'right' },                 // 初始入场点
      { t: t2,     x: 560, dur: 2.2, facing: 'right' },       // 进店自逛
      { t: tWalk,  x: 730, dur: 1.6, facing: 'right' },       // 主动走近顾问
      { t: tLeave, x: 280, dur: 2.2, facing: 'left', lockFacing: true }, // 失望转身离店
    ],
    scale: 1.58,
  }
  ```
- 质检门禁 `ACTOR_TELEPORT_JUMP` 会自动比对相邻采样帧中角色水平位移，单次非走动跳变超过阈值直接阻断交付。

---

## 铁律 3 · 三拍真实表演法则（Show, Don't Tell）

口播里每出现一个具体动作，画面必须拆成 **「起手前态 → 动作转折 → 落地结果」** 三拍演出来，不得只靠字幕文字脑补：

| 口播常见情节 | 必须落地的三拍表演（手势 + 道具 + 走位 + 徽章） |
|---|---|
| **放下手头活，微笑迎上** | ① 起手：`x=1300`, `gesture:'working'`, `prop:'tablet'`（正低头在展桌忙手头活）→ ② 转折：`gesture:'put_down'`（顺手放回平板/台面，抬头露出 `mood:'happy'`）→ ③ 迎上：沿 `waypoints` 迈步到 `x=1010`，`gesture:'welcome'` 热情招呼 |
| **自逛几分钟无人理** | 顾客沿 `waypoints` 左右踱步张望 + `gesture:'worry'` + 头顶 `badge:'wait'`（`⏱ 3分钟`）；员工背对或偏站远端 `gesture:'look_phone'`, `prop:'phone'`, `mood:'cold'` |
| **吧台扎堆聊天玩手机** | 至少 2 名员工同框站收银台/吧台右侧，面对面 `gesture:'look_phone'` / `explain` + `prop:'phone'` + `lockFacing:true`，完全无视左侧刚进门的新手顾客 |
| **冷淡顶撞 / 敷衍敷衍** | 员工 `mood:'cold'`, `gesture:'reject'` 或 `'shrug'` / `'push_away'`；顾客立刻切 `mood:'confused'` 或 `'sad'` + 头顶 `badge:'awkward'`（`···`） |
| **聊到一半无声离岗** | 员工直接 `facing:'right'`, `lockFacing:true` 沿 `waypoints` 走出右边缘（`x=1660`）；顾客孤立原地 `mood:'sad'`, `gesture:'worry'` + `badge:'alert'`（`!`） |
| **现场演示并递给顾客上手** | 员工 `gesture:'hand_over'`, `prop:'phone'` 递出设备 → 下一拍顾客 `prop:'phone'`, `gesture:'present'`, `mood:'happy'` + 头顶 `badge:'sparkle'`（`✦`），同时触发侧边真实设备模拟屏 `WM.deviceMockup` |
| **自然加企微 / 微笑送别** | 员工 `gesture:'present'`, `prop:'qr_card'`, `mood:'happy'`；顾客 `mood:'happy'` + `badge:'heart'`，最后 `gesture:'wave'` 送别 |

> 完整 8 大表演模板与代码片段见 [acting_beat_patterns.md](references/acting_beat_patterns.md)。

---

## 铁律 4 · 带指向尾针的情绪化对白气泡

- 对白气泡严禁再使用“漂浮在半空、不知谁说的方盒子”。
- `WM.storeStage` 已升级为**自动带方向尾针（Speech Tail）指向说话角色嘴部/头部**、大圆角（`20px`）、按角色语义分色（高分顾问翠绿/蓝、低分顾问冷灰/警示红、顾客暖琥珀）的现代漫画教学气泡；
- 角色对白句**必须直接传 `steps` + `stepRange: [start, end]`**（绝不对对象 `steps` 做 `Array.isArray(steps)` 切片），保证角色张嘴动画与气泡 100% 实时同步。

---

## 铁律 5 · 模拟真实设备的虚拟演示屏（`WM.deviceMockup` · 全家桶四设备）

- 当口播提到 **“演示手机 / 手表 / iPad / Mac 功能（防抖、游戏散热、睡眠血氧、微距拍花、实况照片、手写分屏、移动办公、数据迁移）”** 时，**严禁只画一个抽象折线或纯文字提示框**！
- 必须调用 `WM.deviceMockup({ device, mode, ... }, sT)` 在画面一侧平滑滑入**拟真苹果设备屏幕**，同时让门店舞台自由向另一侧让位（缩左/缩右/缩上/缩下/推远皆可）：
  - **`device: 'iphone'`**（钛金属边框 + 灵动岛 + 状态栏）：`game_thermal`（游戏满帧不烫）、`action_mode`（相机动作模式防抖取景框）、`macro_flower`（微距装饰花与调色滑条）、`live_photo`（实况照片 5 帧挑最佳主图）、`ios_migrate`（快速开始一对一数据迁移）；
  - **`device: 'watch'`**（表冠 + OLED 黑色表盘）：`health_sleep`（血氧 99% 圆环 + 睡眠阶段柱状图 + 实时心率波）；
  - **`device: 'ipad'`**（横屏极窄边框 + 顶部磁吸 Apple Pencil）：`ipad_notes`（Split View 分屏随手记批注 + 右侧参考文档）；
  - **`device: 'mac'`**（**务必放置在真实零售体验桌面上 + 桌面接地阴影**，带顶栏、多任务窗口与程序坞）：`mac_office` / `mac_continuity`（移动办公流畅不卡 + 跨屏隔空投送接力）。

---

## 铁律 6 · 门店场景布置、构图与多向自由让位

- **5 套门店景别按剧情轮换**（避免全集清一色 `展桌前`）：`门前`、`前场`、`展桌前`、`收银台前`、`后场`。
- **人物落地与放大取景**：门店主舞台高度建议 `750–780px`，中近景取景 `cameraZoom: 1.18–1.32`、`actor.scale: 1.56–1.62`；若场景背景墙带有原版 `KG酷果` Logo（如 `收银台前`），需调好 `focusX` 保证背景 Logo 完整露出、不被镜头边缘裁切也不被角标压住。
- **多向自由让位（Zero-Ghost Staging）**：当门店实演需要配合右侧/上方/下方要点卡片或真机演示屏时，先让门店大画面满幅呈现，讲到对应要点或真机演示时再**平滑缩左、缩右、缩上、缩下、缩小或放大**让出空间，绝不提前放半透明幽灵卡片占位。
