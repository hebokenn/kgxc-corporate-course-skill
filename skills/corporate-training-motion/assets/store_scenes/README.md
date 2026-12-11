# 门店分类矢量舞台资产库 (`store_scenes`)

所有课程通用的 Apple 授权专营店（APR）矢量舞台素材库，按真实门店动线分类存放，支持中文或英文别名按需调用，并自动注入到实时预览（`build_live_preview.mjs`）和最终渲染（`render_director_incremental.mjs`）管线。

## 可用场景分类

| 文件 | 英文 ID | 中文别名 | 典型适用场景 | 默认纵深层次 |
| :--- | :--- | :--- | :--- | :--- |
| `01_storefront_entrance.js` | `storefront_entrance` | `门前` / `门头` / `门口` | 进店迎宾、门前引流、离店送别 | 人物在 `front`，左侧有迎宾立牌 |
| `02_front_hall.js` | `front_hall` | `前场` / `前厅` / `大厅` | 前场巡场、动线沟通、开放区域接待 | 人物在 `front`，开阔无遮挡 |
| `03_display_table.js` | `display_table` | `展桌前` / `体验桌` / `展台` | 产品演示、上手体验、新机设置教学 | 店员 `behind`（展桌遮挡下半身），顾客 `front` |
| `04_cashier_counter.js` | `cashier_counter` | `收银台前` / `服务台` / `柜台` | 交付结账、好评开口、售后接待 | 店员 `behind`（收银台遮挡下半身），顾客 `front` |
| `05_back_office.js` | `back_office` | `后场` / `班前会` / `维修区` | 晨会辅导、复盘沟通、内部交接 | 人物在 `front`，后方为白板与备件架 |

## 在场景脚本中调用方式

```js
WM.storeStage({
  scene: '收银台前', // 也支持 '门前' / '前场' / '展桌前' / '后场' 或英文 ID
  sceneOpts: { brandName: 'KG 酷果' }, // 可选：按课程或客户替换门头/铭牌名称
  camera: { scale: 1.0, tx: 0, ty: 0 }, // 统一镜头容器：背景、人物、前景台面、气泡同步缩放
  actors: [
    { id: 'staff_01', x: 560, y: 744, scale: 1.05, facing: 'right', depth: 'behind', pose: 'stand', expr: 'warm' },
    { id: 'cust_01',  x: 1188, y: 758, scale: 1.05, facing: 'left',  depth: 'front',  pose: 'stand', expr: 'calm' }
  ],
  steps: [
    { start: 0.2, end: 4.5, speaker: 'staff_01', text: '新机已经设置好了，您先看看还有没有要调的？' },
    { start: 4.6, end: 7.2, speaker: 'cust_01',  text: '挺好的，没问题了。' }
  ]
}, sT);
```
