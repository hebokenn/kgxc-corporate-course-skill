// M1_store_case_ledger.js — M1 正向高分代码样板（对标 REF-14 勇哥门店现场诊断 + REF-09 节奏切换 + REF-07 手机端大字）
// 核心招式：全出血实景开场零浮卡 -> 霜白景深拉焦 -> 门店盈亏账本动态条 -> 整改动作翠绿定格
registerScene('EXEMPLAR-M1-STORE-CASE', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
  const DS = window.DirectorStage;
  const sT = st.sceneT;
  const dur = Math.max(1, st.sceneDur || 24);
  const clamp01 = MC.clamp01;
  const easeIO = MC.easeInOutCubic;
  const easeOut = MC.easeOutCubic;
  const A = window.__SOURCE_ASSETS__ || {};
  const imgStore = A['IMG-01'] ? A['IMG-01'].dataUri : '';

  const t1 = atStep(steps, 1, 0);      // Shot 1：问题现场（实景大字钩子）
  const t2 = atStep(steps, 2, 6.5);    // Shot 2：现场算硬账（日流水 / 固定成本 / 盈亏线）
  const t3 = atStep(steps, 3, 15.5);   // Shot 3：整改动作（翠绿高亮收束）

  // 1. 连续 Ken Burns 缓推 + Shot1->Shot2 霜白景深拉焦
  const kb = MC.kenBurnsStyle(clamp01(sT / dur), 1.0, 1.075, -16, -6);
  const rackP = clamp01((sT - (t2 - 0.50)) / 0.65);
  const rackBlur = (rackP * 14).toFixed(2);
  const frostOp = (0.90 * easeIO(rackP)).toFixed(3);

  // 2. Shot 1 权重（0.50s 显式重叠淡出）
  const s1In = easeOut(clamp01((sT - t1) / 0.36));
  const s1Out = easeIO(clamp01((sT - (t2 - 0.50)) / 0.50));
  const s1Op = (s1In * (1 - s1Out)).toFixed(3);
  const s1Y = ((1 - s1In) * 18 - s1Out * 24).toFixed(1);

  // 3. Shot 2 账本三项按语义错峰入场（营收 vs 成本 -> 亏损警示）
  const s2In = easeIO(clamp01((sT - (t2 - 0.10)) / 0.50));
  const s2Out = easeIO(clamp01((sT - (t3 - 0.50)) / 0.50));
  const s2Op = (s2In * (1 - s2Out)).toFixed(3);
  const revVal = MC.countUpValue(0, 2500, clamp01((sT - (t2 + 0.35)) / 0.85), 0);
  const costVal = MC.countUpValue(0, 1282, clamp01((sT - (t2 + 2.40)) / 0.85), 0);
  const lossP = clamp01((sT - (t2 + 5.20)) / 0.55);
  const shakeStyle = (sT >= t2 + 5.20 && sT <= t2 + 5.60) ? MC.cameraShakeStyle(clamp01((sT - (t2 + 5.20)) / 0.38), 2.8) : '';

  // 4. Shot 3 整改动作（3 个落地动作按节拍依次点亮）
  const s3In = easeIO(clamp01((sT - (t3 - 0.10)) / 0.50));
  const fix1P = MC.followThroughLag(sT, t3 + 0.40, 0.00, 0.42);
  const fix2P = MC.followThroughLag(sT, t3 + 0.40, 1.40, 0.42);
  const fix3P = MC.followThroughLag(sT, t3 + 0.40, 2.80, 0.42);

  return `
    <div class="vla-hero-bleed" style="background:#F4F6FA;font-family:'PingFang SC','SF Pro Display',sans-serif;${shakeStyle}">
      ${imgStore ? `<img src="${imgStore}" alt="门店实景" style="${kb}filter:blur(${rackBlur}px) saturate(${(1.04 - 0.14 * rackP).toFixed(2)});" />` : ''}
      <div class="vla-hero-scrim-left" style="opacity:${(0.85 * (1 - rackP)).toFixed(3)};"></div>
      <div class="vla-surface-dotgrid" style="position:absolute;inset:0;background-color:rgba(244,246,250,${frostOp});pointer-events:none;"></div>

      <!-- Shot 1：全出血实景 + 无框电影大字钩子（远离底部字幕区） -->
      <div style="position:absolute;left:96px;bottom:188px;max-width:1180px;z-index:6;opacity:${s1Op};transform:translate3d(0,${s1Y}px,0);pointer-events:none;">
        <div style="display:inline-flex;align-items:center;gap:10px;padding:6px 18px;border-radius:999px;background:rgba(220,38,38,0.88);color:#FFFFFF;font-size:22px;font-weight:800;line-height:1.38;margin-bottom:18px;">
          门店真实诊断 · 痛点现场
        </div>
        <div style="font-size:74px;font-weight:900;color:#FFFFFF;line-height:1.42;text-shadow:0 8px 28px rgba(0,0,0,0.45);">
          出品不差，为什么天天在亏钱？
        </div>
        <div style="margin-top:10px;font-size:30px;font-weight:600;color:rgba(241,245,249,0.95);line-height:1.42;">
          先别急着投流，30 秒把门店硬账算清楚
        </div>
      </div>

      <!-- Shot 2：无浮卡门店盈亏账本条（数字大号高对比，手机小屏一眼看清） -->
      <div style="position:absolute;left:96px;right:96px;top:148px;bottom:188px;z-index:7;display:flex;flex-direction:column;justify-content:center;gap:34px;opacity:${s2Op};pointer-events:none;">
        <div style="max-width:1460px;">
          <div style="font-size:22px;font-weight:800;letter-spacing:0.12em;color:#2563EB;line-height:1.42;">STEP 01 · 现场算硬账</div>
          <div style="font-size:50px;font-weight:900;color:#0F172A;line-height:1.42;margin-top:4px;">看似日入 2500，扣完固定成本倒亏 32 元</div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:40px;align-items:end;padding-top:16px;border-top:2px solid rgba(15,23,42,0.12);">
          <div>
            <div style="font-size:24px;font-weight:700;color:#475569;line-height:1.42;">日均营业额（50% 毛利）</div>
            <div style="font-size:96px;font-weight:900;color:#0F172A;line-height:1.38;">¥${revVal}</div>
            <div style="font-size:24px;font-weight:700;color:#059669;line-height:1.42;">实际日毛利 ≈ ¥1,250</div>
          </div>
          <div>
            <div style="font-size:24px;font-weight:700;color:#475569;line-height:1.42;">房租 + 人工 + 水电日摊</div>
            <div style="font-size:96px;font-weight:900;color:#DC2626;line-height:1.38;">¥${costVal}</div>
            <div style="font-size:24px;font-weight:700;color:#64748B;line-height:1.42;">500 + 666 + 116 / 天</div>
          </div>
          <div style="opacity:${easeOut(lossP).toFixed(3)};transform:translate3d(0,${((1 - easeOut(lossP)) * 18).toFixed(1)}px,0);border-left:5px solid #DC2626;padding-left:28px;">
            <div style="font-size:24px;font-weight:800;color:#DC2626;line-height:1.42;">诊断结论</div>
            <div style="font-size:52px;font-weight:900;color:#991B1B;line-height:1.42;">-¥32 / 天</div>
            <div style="font-size:24px;font-weight:700;color:#334155;line-height:1.42;">单品复购低，投流越推越亏</div>
          </div>
        </div>
      </div>

      <!-- Shot 3：三项落地整改动作（细线标尺 + 翠绿点亮） -->
      <div style="position:absolute;left:96px;right:96px;top:148px;bottom:188px;z-index:8;display:flex;flex-direction:column;justify-content:center;gap:32px;opacity:${s3In.toFixed(3)};pointer-events:none;">
        <div>
          <div style="font-size:22px;font-weight:800;letter-spacing:0.12em;color:#059669;line-height:1.42;">STEP 02 · 现场整改动作</div>
          <div style="font-size:50px;font-weight:900;color:#0F172A;line-height:1.42;margin-top:4px;">先调产品结构与复购，再上点评套餐</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:36px;">
          ${[
            { no: '01', title: '大单品降分量降价', sub: '128元调至88元，降低进店门槛', p: fix1P },
            { no: '02', title: '补高频家常炒菜', sub: '把月复购1次拉升为周复购2次', p: fix2P },
            { no: '03', title: '上双人/四人点评套餐', sub: '先做评价与口碑，再自然承接流量', p: fix3P },
          ].map((item) => `
            <div style="border-top:5px solid #10B981;padding-top:20px;opacity:${easeOut(item.p).toFixed(3)};transform:translate3d(0,${((1 - easeOut(item.p)) * 16).toFixed(1)}px,0);">
              <div style="font-size:24px;font-weight:900;color:#059669;line-height:1.42;">ACTION ${item.no}</div>
              <div style="font-size:36px;font-weight:900;color:#0F172A;line-height:1.42;margin-top:6px;">${item.title}</div>
              <div style="font-size:24px;font-weight:600;color:#475569;line-height:1.45;margin-top:8px;">${item.sub}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
});
