# 门店情景表演 8 大经典套路模板（源自 2D 培训动画实战提炼）

> 本手册沉淀自 Vyond / Animation Mentor / 2D 客服情景培训动画实战语法，直接映射到 `WM.storeStage` + `actors_v3_cute.js` + `WM.deviceMockup`。

---

## 1. 合法动作、表情、道具与微反应速查表

### 手势 (`gesture`)
- `idle`：自然站立（仅作过渡，单人连续 `idle` 不超过 2 秒）
- `working`：低头忙手头活/整理展台设备（配合 `prop: 'tablet'` 或 `'clipboard'`）
- `put_down`：顺手放下手头活并抬头转向（配合 `working` → `put_down` → `welcome` 三拍衔接！）
- `welcome`：双臂/单臂热情张开迎宾
- `wave`：微笑挥手打招呼或送别
- `explain`：手势比划讲解/倾听回应
- `present`：手掌向前展示设备或二维码
- `hand_over`：主动前伸手臂将真机递到顾客手中
- `point`：冷漠远指方向（低分案例专用）
- `look_phone`：低头沉迷看手机（低分红线专用）
- `check_watch`：抬腕查看手表健康数据（手表破冰专用）
- `reject` / `push_away` / `shrug`：生硬顶撞 / 摆手推拒 / 摊手敷衍（低分案例专用）
- `worry`：手扶下巴/局促焦虑（顾客等待、被冷落或新手紧张）

### 表情 (`mood`)
- 正向：`happy`（微笑/开心）、`neutral`（平和）
- 负向/冲突：`cold`（冷淡面无表情）、`confused`（困惑皱眉）、`worried`（担忧）、`tense`（局促紧张）、`anxious`（焦急）、`sad`（失望沮丧）、`shy`（腼腆新手）

### 手持道具 (`prop`)
- `'phone'`：钛金属智能手机
- `'tablet'`：门店理货/盘点平板（用于“放下手头活”起手拍！）
- `'qr_card'`：企业微信/联系二维码卡片
- `'card'`：服务保障卡/名片

### 头顶微反应徽章 (`badge`)
- `'wait'`：等待超时计时气泡（如 `⏱ 3分钟`）
- `'sparkle'`：灵光一闪/惊喜时刻（`✦` 金色星芒，用于“眼睛一亮”“WOW时刻”）
- `'awkward'`：冷场无语（`···` 灰蓝三点，用于“说完冷场”“把天聊死”）
- `'alert'`：警觉/震惊（`!` 红色感叹号，用于“无声离岗”）
- `'heart'`：暖心满意（`♥` 暖红爱心，用于“交个朋友”“微笑送别”）

---

## 2. 八大情景标准三拍脚本模板

### 模板 A：放下手头活，微笑迎上（高分迎宾）
1. `t0 .. t0+1.8s`：员工站在 `x=1320`，`facing:'right'`（面向展柜），`gesture:'working'`, `prop:'tablet'`。
2. `t0+1.8s .. t0+2.8s`：顾客进门触发，员工切 `gesture:'put_down'`, `prop:null`, `mood:'happy'`, `facing:'left'`（明确呈现“放下活转身微笑”）。
3. `t0+2.8s .. t0+4.6s`：沿 `waypoints` 迈步至 `x=1030`，`gesture:'welcome'` 热情迎上，接对白气泡。

### 模板 B：顾客自逛冷落 + 员工玩手机（低分迎宾）
1. 顾客沿 `waypoints` 从 `x=350 -> 560 -> 480 -> 680` 来回踱步看机，`mood:'worried'`, `gesture:'worry'`, `badge:'wait'`。
2. 员工靠右 `x=1260`, `lockFacing:true`, `facing:'right'`, `gesture:'look_phone'`, `prop:'phone'`, `mood:'cold'`，直到顾客走到身前才懒散转身 `gesture:'point'`。

### 模板 C：吧台扎堆闲聊 + 无声离岗（纪律红线）
1. 收银台前配置 **2 名员工**（`staff_bad` at `x=1140` + `staff_colleague` at `x=1320`），面对面 `gesture:'look_phone'` / `explain` + `prop:'phone'`。
2. 新手顾客独自走近询问 → 员工 `gesture:'push_away'` 冷回一句 → 下一拍员工直接 `facing:'right'`, `lockFacing:true` 沿 `waypoints` 走到 `x=1660` 离画；顾客留原地 `mood:'sad'`, `gesture:'worry'`, `badge:'alert'`。

### 模板 D：真机递交上手 + 侧边真实手机演示（高分演示）
1. 员工先 `gesture:'present'`, `prop:'phone'` 讲解痛点翻译；
2. 同步门店舞台平滑向左侧缩移（或推远让出右侧 ~480px 净空区），右侧滑入 `WM.deviceMockup({ device:'iphone', mode:'game_thermal' | 'action_mode' })`；
3. 讲到“递给顾客亲手试拍”时，员工切 `gesture:'hand_over'`, `prop:'phone'`，0.8 秒后顾客切 `prop:'phone'`, `gesture:'present'`, `mood:'happy'`, `badge:'sparkle'`！

### 模板 E：手表破冰 → 微距装饰花 → 实况照片惊喜三连
1. 破冰拍：员工 `gesture:'check_watch'` + 侧边滑入 `WM.deviceMockup({ device:'watch', mode:'health_sleep' })`；
2. 微距拍：员工举机 `prop:'phone'`, `gesture:'present'` + 设备屏切换为 `mode:'macro_flower'`；
3. 捕线索惊喜拍：员工头顶闪现 `badge:'sparkle'`，设备屏切换为 `mode:'live_photo'`，底部 5 帧胶卷动态滑选「最佳帧 ★」，顾客 `mood:'happy'`, `badge:'heart'`！
