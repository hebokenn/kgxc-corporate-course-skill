// M3_phone_spotlight_chapters.js — M3 正向高分代码样板（对标 REF-07 影视飓风 + REF-08 志祺七七 + REF-13 西索对称清单）
// 核心招式：.vla-split-m3 硬分屏 + 左侧「痛点↔动作」编号聚焦列表 + 右侧真机聚光圈按词移动
registerScene('EXEMPLAR-M3-PHONE-SPOTLIGHT', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
  const sT = st.sceneT;
  const A = window.__SOURCE_ASSETS__ || {};
  const imgPhone = A['IMG-PHONE-01'] ? A['IMG-PHONE-01'].dataUri : '';

  const t1 = atStep(steps, 1, 0);     // 动作 1：核对营业时间与电话
  const t2 = atStep(steps, 2, 7.5);   // 动作 2：置顶 3 张实拍门头与环境图
  const t3 = atStep(steps, 3, 15.0);  // 动作 3：24h 内回复最新中差评

  const activeIdx = sT >= t3 ? 2 : (sT >= t2 ? 1 : 0);

  // 真机聚光圈坐标随语义节拍平滑迁移（单焦点，绝不堆 3 个红框）
  const spotBoxes = [
    { top: 110, left: 18, width: 320, height: 84, label: '核对电话与营业时间' },
    { top: 220, left: 18, width: 320, height: 156, label: '更新高清门头与展桌实拍' },
    { top: 410, left: 18, width: 320, height: 120, label: '24h 内真诚回复评价' },
  ];
  const curSpot = spotBoxes[activeIdx];

  const items = [
    { no: '01', pain: '痛点：电话空号/时间过时', fix: '每周一核验门店基础信息' },
    { no: '02', pain: '痛点：相册陈旧杂乱', fix: '置顶 3 张清晰门头与服务实拍' },
    { no: '03', pain: '痛点：差评挂首页无人理', fix: '24 小时内逐条回应并留解决路径' },
  ];

  return `
    <div class="vla-surface-dotgrid" style="position:absolute;inset:0;width:1920px;height:1080px;background-color:#F4F6FA;font-family:'PingFang SC','SF Pro Display',sans-serif;overflow:hidden;">
      <!-- 固定章节顶栏（对标 REF-08 工业化固定骨架，自动避让右上角 Logo 248px） -->
      <div class="vla-header">
        <div style="display:flex;align-items:center;gap:16px;">
          <span class="vla-pill" style="background:#DBEAFE;color:#1D4ED8;">门店页体检 · ${activeIdx + 1}/3</span>
          <h1 class="vla-header-title" style="color:#0F172A;line-height:1.42;">大众点评门面 3 步自查清单</h1>
        </div>
      </div>

      <!-- 主舞台：M3 硬分屏（左 56% 对称要点列表 + 右 40% 真机聚光灯） -->
      <div class="vla-stage">
        <div class="vla-split-m3">
          <div style="display:flex;flex-direction:column;gap:26px;">
            ${items.map((it, i) => {
              const act = i === activeIdx;
              const done = i < activeIdx;
              const focus = MC.activeFocusState(act ? 1 : 0, 1, { focusScale: 1.03, idleScale: 0.97, idleOpacity: done ? 0.72 : 0.36, shiftY: -4 });
              return `
                <div style="padding:24px 30px;border-radius:20px;background:${act ? '#FFFFFF' : 'rgba(255,255,255,0.65)'};border-left:6px solid ${act ? '#2563EB' : (done ? '#10B981' : '#CBD5E1')};box-shadow:${act ? '0 18px 42px rgba(37,99,235,0.14)' : 'none'};transform:${focus.transform};opacity:${focus.opacity.toFixed(3)};">
                  <div style="display:flex;align-items:center;gap:12px;">
                    <span style="font-size:22px;font-weight:900;color:${act ? '#2563EB' : (done ? '#059669' : '#64748B')};line-height:1.38;">${done ? '✓' : it.no}</span>
                    <span style="font-size:24px;font-weight:700;color:#DC2626;line-height:1.42;">${it.pain}</span>
                  </div>
                  <div style="font-size:34px;font-weight:900;color:#0F172A;line-height:1.42;margin-top:8px;">${it.fix}</div>
                </div>
              `;
            }).join('')}
          </div>

          <div style="display:flex;flex-direction:column;align-items:center;gap:18px;">
            <div class="vla-phone-spotlight">
              <div class="vla-phone-screen" style="height:640px;">
                ${imgPhone
                  ? `<img src="${imgPhone}" alt="大众点评门店页" style="width:100%;height:100%;object-fit:cover;display:block;" />`
                  : `<div style="width:100%;height:100%;background:linear-gradient(180deg,#F8FAFC 0%,#E2E8F0 100%);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800;color:#475569;">真机截图占位</div>`}
                <div class="vla-spotlight-dim"></div>
                <div class="vla-spotlight-ring" style="top:${curSpot.top}px;left:${curSpot.left}px;width:${curSpot.width}px;height:${curSpot.height}px;"></div>
              </div>
            </div>
            <div style="font-size:24px;font-weight:800;color:#1D4ED8;line-height:1.42;">▲ 当前聚焦：${curSpot.label}</div>
          </div>
        </div>
      </div>
    </div>
  `;
});
