// A1_hbr_focus_morph_retail.js — A1 正向高分复刻样板 v2（HBR《Satisfy Needs》· 无左顶栏 + T1 光圈 + T12 视差叠层）
// 视觉升级：彻底去掉重复左上顶栏与水平横移
//   Shot 1 (0..6.2s)   : HBR 圆孔失焦→锐利拉焦 + 5 人物景深问号群（纯居中大留白）
//   Trans 1->2 (T1)    : MC.transitionIrisExpand — 从圆孔中心径向绽放切入精力配比舞台
//   Shot 2 (6.2..14.2s): 居中编辑部标题 + 三色矢量圆盘联动无缝形变为 3D 立体分层饼图
//   Trans 2->3 (T12)   : MC.transitionParallaxStack — 饼图微缩沉底，旧观念飘散+深海蓝聚光金印丝滑上推覆盖
registerScene('A1_HBR', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
  const DS = window.DirectorStage;
  const sT = st.sceneT;
  const dur = Math.max(1, st.sceneDur || 21.0);
  const clamp01 = MC.clamp01;
  const easeOut = MC.easeOutCubic;
  const easeIO = MC.easeInOutCubic;

  const lines = st.sceneLines || [];
  const phraseAt = (lineIdx, phrase, fallback, pad = 0.08) => {
    const ln = lines[lineIdx];
    if (ln && DS && typeof DS.phraseTime === 'function') {
      const v = DS.phraseTime(ln, phrase, st.sceneStart || 0, pad);
      if (Number.isFinite(v)) return v;
    }
    return fallback;
  };

  const t1 = atStep(steps, 1, 0.0);
  const t2 = atStep(steps, 2, 6.2);
  const t3 = atStep(steps, 3, 14.2);

  const tFocusClear = phraseAt(0, '产品参数',       t1 + 0.70, 0.05);
  const tQDepth     = phraseAt(0, '只顾着讲参数',   t1 + 2.35, 0.05);
  const tOrb2       = phraseAt(1, '两成走流程',     t2 + 1.15, 0.05);
  const tOrb3       = phraseAt(1, '一成',           t2 + 2.15, 0.05);
  const tMorph      = phraseAt(1, '立刻现形',       t2 + 4.35, -0.15);
  const tScatter    = phraseAt(2, '放下',           t3 + 0.70, 0.05);
  const tStamp      = phraseAt(2, '满足顾客真实需求', t3 + 2.55, 0.05);

  // ---------------- Shot 1 (0..6.2s): 圆孔拉焦 + 5 人物景深问号群 ----------------
  const irisP = easeIO(clamp01((sT - t1) / 1.20));
  const rackP = clamp01((sT - tFocusClear) / 0.85);
  const rackStyle = MC.rackFocusStyle(1 - rackP, 11);
  const irisRadius = (242 + irisP * 48).toFixed(1);
  const qGroupP = easeOut(clamp01((sT - tQDepth) / 0.90));

  const silhouettes = [
    { x: 350,  scale: 0.78, color: '#2EB7A7', delay: 0.00, qColor: '#2EB7A7' },
    { x: 600,  scale: 0.92, color: '#F5B82E', delay: 0.12, qColor: '#D99B00' },
    { x: 960,  scale: 1.16, color: '#0B428C', delay: 0.05, qColor: '#0B428C' },
    { x: 1300, scale: 0.72, color: '#CBD5E1', delay: 0.20, qColor: '#94A3B8' },
    { x: 1550, scale: 0.88, color: '#2EB7A7', delay: 0.15, qColor: '#2EB7A7' },
  ];
  const silSvg = silhouettes.map((p, idx) => {
    const enter = MC.followThroughLag(sT, tQDepth, p.delay, 0.55);
    const dy = ((1 - enter) * 40).toFixed(1);
    const qFloat = (Math.sin(sT * 2.6 + idx * 1.3) * 5).toFixed(1);
    return `
      <g transform="translate(${p.x}, ${(835 + Number(dy)).toFixed(1)}) scale(${p.scale})" opacity="${enter.toFixed(3)}">
        <circle cx="0" cy="-98" r="34" fill="${p.color}" />
        <path d="M -52 0 C -50 -52, -30 -64, 0 -64 C 30 -64, 50 -52, 52 0 Z" fill="${p.color}" />
        <path d="M -18 -198 C -18 -226, 20 -226, 20 -200 C 20 -182, 0 -178, 0 -164" fill="none" stroke="${p.qColor}" stroke-width="6.5" stroke-linecap="round" transform="translate(0, ${qFloat})" />
        <circle cx="0" cy="${(-150 + Number(qFloat)).toFixed(1)}" r="4.4" fill="${p.qColor}" />
      </g>`;
  }).join('');

  // ---------------- T1 转场 (1 -> 2): 圆形光圈从圆孔焦点径向绽放 ----------------
  const s2IrisP = clamp01((sT - (t2 - 0.55)) / 0.90);
  const s2IrisStyle = MC.transitionIrisExpand(s2IrisP, 50, 38, 130);

  // ---------------- Shot 2 (6.2..14.2s): 三色矢量圆盘 -> 连续形变立体 3D 饼图 ----------------
  const morphP = easeIO(clamp01((sT - tMorph) / 1.05));
  const orb1P = MC.followThroughLag(sT, t2 + 0.10, 0.0, 0.45);
  const orb2P = MC.followThroughLag(sT, tOrb2, 0.0, 0.45);
  const orb3P = MC.followThroughLag(sT, tOrb3, 0.0, 0.45);
  const beltSpin = ((sT - t2) * 38).toFixed(1);
  const beltPathStyle = MC.pathFlowStyle(clamp01((sT - (t2 + 0.20)) / 0.85), 1200, 'rgba(148,163,184,0.65)');
  const calloutP = easeOut(clamp01((sT - (tMorph + 0.50)) / 0.60));
  const pct1 = MC.countUpValue(0, 70, calloutP, 0);
  const pct2 = MC.countUpValue(0, 20, calloutP, 0);
  const pct3 = MC.countUpValue(0, 10, calloutP, 0);

  const ringOpacity = (1 - clamp01((morphP - 0.15) / 0.50)).toFixed(3);
  const ringScale = (1 - morphP * 0.28).toFixed(3);
  const pieOpacity = clamp01((morphP - 0.22) / 0.50).toFixed(3);
  const pieScale = (0.72 + 0.28 * easeOut(clamp01((morphP - 0.18) / 0.65))).toFixed(3);
  const mechState = morphP >= 0.5 ? 'morphed' : 'linked';

  // ---------------- T12 转场 (2 -> 3): 苹果风视差叠层上推覆盖 ----------------
  const s3StackP = clamp01((sT - (t3 - 0.55)) / 0.90);
  const s3Stack = MC.transitionParallaxStack(s3StackP, 'up');

  // ---------------- Shot 3 (14.2..21.0s): 旧观念飘散 -> 深海蓝聚光圆孔 + 金色标牌定格 ----------------
  const spotP = easeIO(clamp01((sT - (tScatter + 0.35)) / 0.85));
  const stampP = clamp01((sT - tStamp) / 0.52);
  const stampEase = easeOut(stampP);
  const stampScale = (1.40 - 0.40 * stampEase).toFixed(3);
  const stampRot = (-3.2 * (1 - stampEase)).toFixed(2);
  const outroP = clamp01((sT - (dur - 0.68)) / 0.58);
  const outroStyle = MC.outroClearStyle(outroP, -18);

  const oldWords = [
    { text: '背参数',   x: 240,  y: 230, size: 54, dy: -110 },
    { text: '硬推销',   x: 1360, y: 225, size: 62, dy: -130 },
    { text: '催成交',   x: 280,  y: 650, size: 58, dy: -95  },
    { text: '拼低价',   x: 1410, y: 670, size: 50, dy: -120 },
    { text: '只看货',   x: 880,  y: 175, size: 46, dy: -140 },
    { text: '照念脚本', x: 820,  y: 745, size: 44, dy: -85  },
  ];
  const oldWordsHtml = oldWords.map((w, i) => {
    const p = clamp01((sT - (tScatter + i * 0.06)) / 0.80);
    const e = easeIO(p);
    const op = ((1 - e) * 0.48).toFixed(3);
    const ty = (e * w.dy).toFixed(1);
    const blur = (e * 6).toFixed(1);
    return `<div style="position:absolute;left:${w.x}px;top:${w.y}px;font-size:${w.size}px;font-weight:800;line-height:1.42;color:#334155;letter-spacing:0.04em;opacity:${op};transform:translate3d(0,${ty}px,0);filter:blur(${blur}px);pointer-events:none;">${w.text}</div>`;
  }).join('');

  const globalState = s3StackP > 0.5
    ? (stampP >= 0.5 ? 'shot3_stamped' : 'shot3_scattering')
    : (s2IrisP > 0.5 ? `shot2_${mechState}` : (rackP >= 0.5 ? 'shot1_focused' : 'shot1_blurred'));

  return `
    <div class="vla-mechanism-stage" data-mechanism-node="hbr-satisfy-needs" data-state="${globalState}" style="position:fixed;inset:0;width:1920px;height:1080px;background:#F4F6FA;overflow:hidden;${outroStyle}">

      <!-- ==================== 前两幕复合底盒（在 T12 视差叠层时缓慢微缩沉底） ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;transform-origin:50% 50%;${s3Stack.outStyle}">

        <!-- SHOT 1: 无顶栏纯居中圆孔拉焦 + 5 人物景深问号群 -->
        <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#F4F6FA;">
          <div class="vla-surface-dotgrid" style="position:absolute;inset:0;opacity:0.55;"></div>
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <defs>
              <radialGradient id="hbrBlueGrad" cx="45%" cy="38%" r="65%">
                <stop offset="0%" stop-color="#1D5CC6" />
                <stop offset="100%" stop-color="#092E6E" />
              </radialGradient>
            </defs>
            <g transform="translate(960, ${(470 - qGroupP * 145).toFixed(1)}) scale(${(1 - qGroupP * 0.24).toFixed(3)})">
              <circle cx="0" cy="0" r="${irisRadius}" fill="url(#hbrBlueGrad)" />
              <circle cx="0" cy="0" r="${(Number(irisRadius) + 16).toFixed(1)}" fill="none" stroke="#CBD5E1" stroke-width="2.5" stroke-dasharray="7 9" />
              <g style="${rackStyle}">
                <text x="0" y="-12" text-anchor="middle" fill="#FFFFFF" font-size="52" font-weight="900" font-family="Georgia,'Songti SC','PingFang SC',serif">只看产品，不看需求</text>
                <text x="0" y="42" text-anchor="middle" fill="#F5B82E" font-size="24" font-weight="700" letter-spacing="3">营销近视症</text>
              </g>
            </g>
            ${silSvg}
          </svg>
        </div>

        <!-- SHOT 2 (T1 圆形光圈径向绽放进入): 居中三色圆盘 -> 连续形变立体 3D 饼图 -->
        <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#F8FAFC;${s2IrisStyle}">
          <div class="vla-surface-dotgrid" style="position:absolute;inset:0;opacity:0.45;"></div>
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <!-- 居中极简编辑部标头（取代左上红条模板） -->
            <text x="960" y="114" text-anchor="middle" fill="#0F766E" font-size="24" font-weight="800" letter-spacing="5">精力配比真相</text>
            <text x="960" y="176" text-anchor="middle" fill="#0F172A" font-size="50" font-weight="900">三项投入一联动，失衡的精力配比立刻现形</text>

            <!-- 阶段 A：三色矢量圆盘 + 封闭传导连线 -->
            <g transform="translate(960, 520) scale(${ringScale})" opacity="${ringOpacity}">
              <path d="M -210 -95 L 220 -115 C 295 -115, 325 -30, 275 40 L 115 205 C 55 265, -45 265, -105 205 L -265 40 C -315 -25, -285 -95, -210 -95 Z"
                    fill="rgba(255,255,255,0.72)" stroke="#94A3B8" stroke-width="8" stroke-linejoin="round" style="${beltPathStyle}" />
              <g transform="translate(-170, -50) scale(${orb1P.toFixed(3)})">
                <circle cx="0" cy="0" r="108" fill="#0B428C" />
                <circle cx="0" cy="0" r="90" fill="none" stroke="rgba(255,255,255,0.38)" stroke-width="5" stroke-dasharray="14 10" transform="rotate(${beltSpin})" />
                <text x="0" y="10" text-anchor="middle" fill="#FFFFFF" font-size="30" font-weight="900">讲参数</text>
              </g>
              <g transform="translate(15, 138) scale(${orb2P.toFixed(3)})">
                <circle cx="0" cy="0" r="92" fill="#F5B82E" />
                <circle cx="0" cy="0" r="76" fill="none" stroke="rgba(255,255,255,0.48)" stroke-width="5" stroke-dasharray="12 10" transform="rotate(-${beltSpin})" />
                <text x="0" y="10" text-anchor="middle" fill="#0F172A" font-size="28" font-weight="900">走流程</text>
              </g>
              <g transform="translate(195, -48) scale(${orb3P.toFixed(3)})">
                <circle cx="0" cy="0" r="68" fill="#2EB7A7" />
                <circle cx="0" cy="0" r="54" fill="none" stroke="rgba(255,255,255,0.52)" stroke-width="4" stroke-dasharray="10 8" transform="rotate(${beltSpin})" />
                <text x="0" y="8" text-anchor="middle" fill="#FFFFFF" font-size="24" font-weight="900">问需求</text>
              </g>
            </g>

            <!-- 阶段 B：连续形变后的 HBR 立体分层 3D 饼图 + 细线数据标注 -->
            <g transform="translate(960, 560) scale(${pieScale})" opacity="${pieOpacity}">
              <ellipse cx="0" cy="30" rx="250" ry="132" fill="#0A367A" opacity="0.18" />
              <path d="M -250 0 A 250 132 0 0 0 250 0 L 250 38 A 250 132 0 0 1 -250 38 Z" fill="#1E9E8F" />
              <path d="M 0 0 L 0 -132 A 250 132 0 1 1 -198 80 Z" fill="#0B428C" stroke="#F8FAFC" stroke-width="8" />
              <path d="M 0 0 L -198 80 A 250 132 0 0 1 -160 -101 Z" fill="#F5B82E" stroke="#F8FAFC" stroke-width="8" />
              <path d="M 0 0 L -160 -101 A 250 132 0 0 1 0 -132 Z" fill="#2EB7A7" stroke="#F8FAFC" stroke-width="8" />
              <g opacity="${calloutP.toFixed(3)}">
                <polyline points="215,-20 315,-72 560,-72" fill="none" stroke="#0B428C" stroke-width="3.5" />
                <circle cx="215" cy="-20" r="6" fill="#0B428C" />
                <text x="328" y="-90" fill="#0B428C" font-size="44" font-weight="900">${pct1}% 讲参数</text>
                <text x="328" y="-38" fill="#475569" font-size="24" font-weight="600">只顾介绍配置与卖点</text>

                <polyline points="-225,18 -325,58 -570,58" fill="none" stroke="#D99B00" stroke-width="3.5" />
                <circle cx="-225" cy="18" r="6" fill="#D99B00" />
                <text x="-570" y="40" fill="#B45309" font-size="40" font-weight="900">${pct2}% 走流程</text>
                <text x="-570" y="92" fill="#475569" font-size="24" font-weight="600">机械完成接待动作</text>

                <polyline points="-85,-118 -185,-190 -490,-190" fill="none" stroke="#0F766E" stroke-width="3.5" />
                <circle cx="-85" cy="-118" r="6" fill="#2EB7A7" />
                <text x="-490" y="-208" fill="#0F766E" font-size="40" font-weight="900">仅 ${pct3}% 问需求</text>
                <text x="-490" y="-158" fill="#475569" font-size="24" font-weight="600">真正听懂顾客要解决什么</text>
              </g>
            </g>
          </svg>
        </div>
      </div>

      <!-- ==================== SHOT 3 (T12 苹果风视差叠层上推覆盖): 旧观念飘散 + 深海蓝聚光金印 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#FFFFFF;${s3Stack.inStyle}">
        <div style="position:absolute;left:0;top:0;width:1920px;height:10px;background:#0B428C;"></div>
        <div class="vla-surface-dotgrid" style="position:absolute;inset:0;opacity:0.40;"></div>

        ${oldWordsHtml}

        <!-- 绝对居中深海蓝聚光圆孔 + 金色双线标牌定格 -->
        <div style="position:absolute;left:50%;top:50%;width:660px;height:660px;margin-left:-330px;margin-top:-355px;border-radius:50%;background:radial-gradient(circle at 42% 35%, #1D5CC6 0%, #092E6E 100%);box-shadow:0 32px 72px rgba(9,46,110,0.28);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;transform:scale(${(0.35 + 0.65 * spotP).toFixed(3)});opacity:${spotP.toFixed(3)};">
          <div style="font-size:22px;font-weight:700;letter-spacing:0.18em;color:#93C5FD;line-height:1.38;">核心思维破局</div>
          <div style="padding:20px 48px;background:linear-gradient(135deg,#FCD34D 0%,#EAB308 100%);border:4px solid #FEF3C7;box-shadow:0 14px 32px rgba(0,0,0,0.28);opacity:${clamp01(stampP * 2.4).toFixed(3)};transform:scale(${stampScale}) rotate(${stampRot}deg);">
            <div style="font-size:50px;font-weight:900;color:#0A2558;line-height:1.42;white-space:nowrap;">满足顾客真实需求</div>
          </div>
          <div style="font-size:30px;font-weight:600;color:#E2E8F0;line-height:1.45;text-align:center;max-width:520px;opacity:${easeOut(clamp01((sT - (tStamp + 0.25)) / 0.50)).toFixed(3)};">
            顾客买的不是 1/4 英寸的电钻<br/>而是墙上那个精准的洞
          </div>
        </div>
      </div>
    </div>
  `;
});
