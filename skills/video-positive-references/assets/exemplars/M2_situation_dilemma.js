// M2_situation_dilemma.js — M2 正向高分代码样板（对标 REF-04 TED-Ed 困境推演 + REF-06 按语义触发）
// 核心招式：WM.storeStage 角色舞台 + 右上角硬约束牌面 + 先演直觉错解标红 -> 再演破局正解翠绿翻转
registerScene('EXEMPLAR-M2-SITUATION', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
  const WM = window.WM || {};
  const sT = st.sceneT;
  const clamp01 = MC.clamp01;
  const easeOut = MC.easeOutCubic;

  const t1 = atStep(steps, 1, 0);      // 困境与约束条件亮相
  const t2 = atStep(steps, 2, 7.0);    // 直觉错解（硬怼/拖延 -> 标红预警）
  const t3 = atStep(steps, 3, 14.5);   // 破局正解（先共情+具体补救 -> 翠绿翻盘）

  const isWrong = sT >= t2 && sT < t3;
  const isRight = sT >= t3;

  const wrongP = clamp01((sT - t2) / 0.50);
  const rightP = clamp01((sT - t3) / 0.50);

  // 约束条件随状态动态变化（体现 REF-04 约束牌面化）
  const timeLeft = isRight ? '2 小时内回应' : (isWrong ? '已超时 48h' : '黄金 24h 窗口');
  const trustScore = isRight ? '4.8 ★ 回升' : (isWrong ? '3.9 ★ 下滑' : '4.3 ★ 预警');
  const badgeColor = isRight ? '#059669' : (isWrong ? '#DC2626' : '#2563EB');

  // WM.storeStage 绑定规范：actor.id 必须与 lines.json 的 speaker_id 逐字一致，显式数字 height
  const stageHtml = typeof WM.storeStage === 'function'
    ? WM.storeStage({
        location: '收银台前',
        height: 620,
        actors: [
          { id: 'customer', role: 'customer', mood: isRight ? 'happy' : 'angry', speaking: sT < t2 },
          { id: 'manager', role: 'manager', mood: isRight ? 'confident' : 'concerned', speaking: sT >= t2 },
        ],
      })
    : `<div style="height:620px;border-radius:24px;background:#E2E8F0;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:800;color:#334155;">WM.storeStage('收银台前', height: 620)</div>`;

  return `
    <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#F4F6FA;font-family:'PingFang SC','SF Pro Display',sans-serif;overflow:hidden;">
      <!-- 顶部左侧主标题（自动预留右上角 Logo 安全区 248px） -->
      <div style="position:absolute;left:72px;top:36px;max-width:calc(100% - 340px);z-index:10;">
        <div style="font-size:22px;font-weight:800;color:${badgeColor};letter-spacing:0.10em;line-height:1.42;">
          ${isRight ? '破局正解 · 挽回口碑' : (isWrong ? '直觉错解 · 踩坑预警' : '门店情境 · 突发差评困境')}
        </div>
        <div style="font-size:44px;font-weight:900;color:#0F172A;line-height:1.42;">
          顾客当场抱怨等待太久，店长第一步该说什么？
        </div>
      </div>

      <!-- 主舞台：左侧 WM.storeStage 角色演绎 + 右侧状态与约束推演栏 -->
      <div style="position:absolute;left:72px;right:72px;top:156px;bottom:176px;display:grid;grid-template-columns:minmax(0, 62%) minmax(0, 35%);justify-content:space-between;align-items:center;gap:36px;">
        <div style="position:relative;border-radius:26px;overflow:hidden;box-shadow:0 20px 50px rgba(15,23,42,0.10);">
          ${stageHtml}
        </div>

        <div style="display:flex;flex-direction:column;gap:24px;">
          <!-- 硬约束状态牌（对标 REF-04 约束条件可视化） -->
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
            <div style="padding:18px 22px;border-radius:18px;background:#FFFFFF;border-top:4px solid ${badgeColor};box-shadow:0 10px 28px rgba(15,23,42,0.06);">
              <div style="font-size:20px;font-weight:700;color:#64748B;line-height:1.38;">响应窗口</div>
              <div style="font-size:28px;font-weight:900;color:${badgeColor};line-height:1.42;margin-top:4px;">${timeLeft}</div>
            </div>
            <div style="padding:18px 22px;border-radius:18px;background:#FFFFFF;border-top:4px solid ${badgeColor};box-shadow:0 10px 28px rgba(15,23,42,0.06);">
              <div style="font-size:20px;font-weight:700;color:#64748B;line-height:1.38;">门店口碑趋势</div>
              <div style="font-size:28px;font-weight:900;color:${badgeColor};line-height:1.42;margin-top:4px;">${trustScore}</div>
            </div>
          </div>

          <!-- 错解 vs 正解对比推演 -->
          <div style="padding:24px 28px;border-radius:20px;background:${isWrong ? '#FEF2F2' : '#FFFFFF'};border:2px solid ${isWrong ? '#DC2626' : 'rgba(15,23,42,0.08)'};opacity:${isRight ? '0.45' : (sT >= t2 ? easeOut(wrongP).toFixed(3) : '0.35')};">
            <div style="font-size:22px;font-weight:900;color:#DC2626;line-height:1.42;">❌ 直觉错解：辩解流程</div>
            <div style="font-size:26px;font-weight:700;color:#1E293B;line-height:1.45;margin-top:6px;">
              「今天周末人多，前面还有 5 位，您再等等」
            </div>
          </div>

          <div style="padding:24px 28px;border-radius:20px;background:${isRight ? '#ECFDF5' : '#FFFFFF'};border:2px solid ${isRight ? '#10B981' : 'rgba(15,23,42,0.08)'};opacity:${isRight ? easeOut(rightP).toFixed(3) : '0.28'};transform:scale(${isRight ? '1.03' : '0.97'});">
            <div style="font-size:22px;font-weight:900;color:#059669;line-height:1.42;">✅ 破局正解：共情 + 明确时间 + 补偿</div>
            <div style="font-size:26px;font-weight:800;color:#0F172A;line-height:1.45;margin-top:6px;">
              「实在抱歉让您久等，我马上帮您插队预检，预计 5 分钟内搞定」
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
});
