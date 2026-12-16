// A3_whatastory_team_coaching.js — A3 正向高分复刻样板 v2（What a Story 团队带教 M2 · 无左顶栏 + T11 甩镜 + T10 百叶切片）
// 视觉升级：彻底去掉重复左上顶栏与水平横移
//   Shot 1 (0..7.4s)   : 黑白灰 + 酷果品牌红高低错落三取景框（居中标头，无左上模板条）
//   Trans 1->2 (T11)   : MC.transitionWhipPan — 电影级极速动感甩镜切入晨会共创现场
//   Shot 2 (7.4..15.0s): 居中白板红警翻金星 + WM.storeStage 店长双顾问真实互动 + 红色点赞齐亮
//   Trans 2->3 (T10)   : MC.transitionShutterBlinds — 5 道 102° 建筑斜百叶切片展开三支柱舞台 + 红球贝塞尔弹跳
registerScene('A3_WHATASTORY', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
  const WM = window.WebMotion;
  const DS = window.DirectorStage;
  const sT = st.sceneT;
  const dur = Math.max(1, st.sceneDur || 22.0);
  const clamp01 = MC.clamp01;
  const easeOut = MC.easeOutCubic;
  const easeIO = MC.easeInOutCubic;

  const lines = st.sceneLines || [];
  const phraseAt = (lineIdx, phrase, fallback, pad = 0.06) => {
    const ln = lines[lineIdx];
    if (ln && DS && typeof DS.phraseTime === 'function') {
      const v = DS.phraseTime(ln, phrase, st.sceneStart || 0, pad);
      if (Number.isFinite(v)) return v;
    }
    return fallback;
  };

  const t1 = atStep(steps, 1, 0.0);
  const t2 = atStep(steps, 2, 7.4);
  const t3 = atStep(steps, 3, 11.4);
  const t4 = atStep(steps, 4, 15.0);

  const tCard2    = phraseAt(0, '状态下滑',   t1 + 1.95, 0.05);
  const tCard3    = phraseAt(0, '协同卡壳',   t1 + 3.65, 0.05);
  const tStarFlip = phraseAt(2, '一起拆解',   t3 + 0.45, -0.05);
  const tBounce2  = phraseAt(3, '盘中做示范', t4 + 1.95, 0.05);
  const tBounce3  = phraseAt(3, '晚间给肯定', t4 + 3.65, 0.05);

  // ---------------- Shot 1 (0..7.4s): 高低错落三取景框 ----------------
  const c1P = MC.followThroughLag(sT, t1 + 0.25, 0.0, 0.55);
  const c2P = MC.followThroughLag(sT, tCard2,    0.0, 0.55);
  const c3P = MC.followThroughLag(sT, tCard3,    0.0, 0.55);
  const scanState = c3P >= 0.5 ? 'three_exposed' : 'scanning';

  // ---------------- T11 转场 (1 -> 2): 电影级动感甩镜横扫 ----------------
  const s2WhipP = clamp01((sT - (t2 - 0.45)) / 0.72);
  const s2Whip = MC.transitionWhipPan(s2WhipP, 'left');

  // ---------------- Shot 2 (7.4..15.0s): 白板红预警翻金星 + WM.storeStage 店长双顾问互动 ----------------
  const starP = easeIO(clamp01((sT - tStarFlip) / 0.95));
  const isStar = starP >= 0.45;
  const like1P = MC.followThroughLag(sT, tStarFlip + 0.35, 0.00, 0.45);
  const like2P = MC.followThroughLag(sT, tStarFlip + 0.55, 0.00, 0.45);
  const like3P = MC.followThroughLag(sT, tStarFlip + 0.75, 0.00, 0.45);

  const stageHtml = (WM && typeof WM.storeStage === 'function')
    ? WM.storeStage({
        scene: '前场',
        steps,
        actors: [
          {
            id: 'manager',
            preset: 'manager_male',
            roleLabel: '黑衣店长',
            fromX: 430,
            toX: 520,
            walkStart: t2,
            facing: 'right',
            mood: isStar ? 'happy' : 'neutral',
            gesture: isStar ? 'present' : 'talk',
            scale: 1.44,
          },
          {
            id: 'staff_a',
            preset: 'staff_bun',
            roleLabel: '顾问小琳',
            fromX: 1020,
            toX: 980,
            walkStart: t2,
            facing: 'left',
            mood: isStar ? 'happy' : 'confused',
            gesture: isStar ? 'nod' : 'idle',
            scale: 1.44,
          },
          {
            id: 'staff_b',
            preset: 'staff_male_part',
            roleLabel: '顾问小凯',
            fromX: 1360,
            toX: 1290,
            walkStart: t2,
            facing: 'left',
            mood: isStar ? 'happy' : 'neutral',
            gesture: isStar ? 'present' : 'idle',
            scale: 1.44,
          },
        ],
      }, sT, { height: 505 })
    : '';

  // ---------------- T10 转场 (2 -> 3): 5 道 102° 建筑斜百叶切片 ----------------
  const s3BlindP = clamp01((sT - (t4 - 0.55)) / 0.85);
  const s3BlindStyle = MC.transitionShutterBlinds(s3BlindP, 5, 102);

  // ---------------- Shot 3 (15.0..22.0s): 品牌红核心球贝塞尔弹跳三支柱 ----------------
  const p1Lit = easeOut(clamp01((sT - (t4 + 0.35)) / 0.55));
  const p2Lit = easeOut(clamp01((sT - tBounce2) / 0.55));
  const p3Lit = easeOut(clamp01((sT - tBounce3) / 0.55));

  let orbX = 520, orbY = 305;
  if (sT >= t4 + 0.9 && sT < tBounce2 + 0.55) {
    const bp = clamp01((sT - (tBounce2 - 0.65)) / 0.70);
    const be = easeIO(bp);
    orbX = 520 + (960 - 520) * be;
    orbY = 305 - Math.sin(be * Math.PI) * 76;
  } else if (sT >= tBounce2 + 0.55) {
    const bp = clamp01((sT - (tBounce3 - 0.65)) / 0.70);
    const be = easeIO(bp);
    orbX = 960 + (1400 - 960) * be;
    orbY = 305 - Math.sin(be * Math.PI) * 76;
  }
  const activePillarCount = (p1Lit > 0.5 ? 1 : 0) + (p2Lit > 0.5 ? 1 : 0) + (p3Lit > 0.5 ? 1 : 0);
  const outroP = clamp01((sT - (dur - 0.68)) / 0.58);
  const outroStyle = MC.outroClearStyle(outroP, -18);

  const globalState = s3BlindP > 0.5
    ? `shot3_lit_${activePillarCount}`
    : (s2WhipP > 0.5 ? (isStar ? 'shot2_gold_stars' : 'shot2_red_alerts') : `shot1_${scanState}`);

  return `
    <div class="vla-mechanism-stage" data-mechanism-node="whatastory-coaching" data-state="${globalState}" style="position:fixed;inset:0;width:1920px;height:1080px;background:#F4F6FA;overflow:hidden;${outroStyle}">

      <!-- ==================== SHOT 1 (被 T11 极速甩镜左甩离场): 黑白灰+酷果红高低错落三取景框 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#F4F6FA;${s2Whip.outStyle}">
        <div class="vla-surface-dotgrid" style="position:absolute;inset:0;opacity:0.50;"></div>
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <!-- 居中极简杂志标头（无左上红条模板） -->
          <text x="960" y="106" text-anchor="middle" fill="#D63A2F" font-size="24" font-weight="800" letter-spacing="5">团队内耗扫描</text>
          <text x="960" y="168" text-anchor="middle" fill="#111827" font-size="50" font-weight="900">晨会只顾施压不共创，团队很快陷入三大内耗</text>

          <!-- 取景框 1（左上） -->
          <g transform="translate(440, 445) scale(${c1P.toFixed(3)})" opacity="${c1P.toFixed(3)}">
            <rect x="-195" y="-160" width="390" height="300" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="2" />
            <path d="M -210 -136 L -210 -174 L -172 -174 M 172 -174 L 210 -174 L 210 -136 M -210 116 L -210 154 L -172 154 M 172 154 L 210 154 L 210 116" fill="none" stroke="#1F2937" stroke-width="4" />
            <rect x="-112" y="22" width="224" height="16" rx="4" fill="#374151" />
            <rect x="-80" y="-54" width="68" height="70" rx="8" fill="#E5E7EB" stroke="#9CA3AF" stroke-width="2" />
            <rect x="8" y="-76" width="72" height="92" rx="8" fill="#F3F4F6" stroke="#9CA3AF" stroke-width="2" />
            <circle cx="82" cy="-94" r="30" fill="#D63A2F" />
            <text x="82" y="-83" text-anchor="middle" fill="#FFFFFF" font-size="32" font-weight="900">!</text>
            <text x="0" y="96" text-anchor="middle" fill="#111827" font-size="28" font-weight="900">指标压顶 · 单向批评</text>
            <text x="0" y="130" text-anchor="middle" fill="#6B7280" font-size="19" font-weight="600">指标单向施压</text>
          </g>

          <!-- 取景框 2（中下错落） -->
          <g transform="translate(960, 610) scale(${c2P.toFixed(3)})" opacity="${c2P.toFixed(3)}">
            <rect x="-195" y="-160" width="390" height="300" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="2" />
            <path d="M -210 -136 L -210 -174 L -172 -174 M 172 -174 L 210 -174 L 210 -136 M -210 116 L -210 154 L -172 154 M 172 154 L 210 154 L 210 116" fill="none" stroke="#1F2937" stroke-width="4" />
            <rect x="-104" y="-92" width="36" height="122" fill="#D1D5DB" />
            <rect x="-48" y="-62" width="36" height="92" fill="#D1D5DB" />
            <rect x="8" y="-32" width="36" height="62" fill="#9CA3AF" />
            <rect x="64" y="-8" width="36" height="38" fill="#D63A2F" />
            <polyline points="-98,-108 -26,-80 28,-48 92,-14" fill="none" stroke="#D63A2F" stroke-width="5" stroke-linecap="round" />
            <polygon points="100,-10 78,-12 90,-30" fill="#D63A2F" />
            <text x="0" y="96" text-anchor="middle" fill="#111827" font-size="28" font-weight="900">状态下滑 · 士气低迷</text>
            <text x="0" y="130" text-anchor="middle" fill="#6B7280" font-size="19" font-weight="600">状态持续下滑</text>
          </g>

          <!-- 取景框 3（右上错落） -->
          <g transform="translate(1480, 445) scale(${c3P.toFixed(3)})" opacity="${c3P.toFixed(3)}">
            <rect x="-195" y="-160" width="390" height="300" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="2" />
            <path d="M -210 -136 L -210 -174 L -172 -174 M 172 -174 L 210 -174 L 210 -136 M -210 116 L -210 154 L -172 154 M 172 154 L 210 154 L 210 116" fill="none" stroke="#1F2937" stroke-width="4" />
            <circle cx="-12" cy="-34" r="72" fill="#E5E7EB" />
            <path d="M -12 -34 L -12 -106 A 72 72 0 0 1 56 -12 Z" fill="#374151" />
            <path d="M 10 -48 L 78 -24 A 72 72 0 0 0 10 -120 Z" fill="#D63A2F" />
            <text x="0" y="96" text-anchor="middle" fill="#111827" font-size="28" font-weight="900">协同卡壳 · 各自为战</text>
            <text x="0" y="130" text-anchor="middle" fill="#6B7280" font-size="19" font-weight="600">团队各自为战</text>
          </g>
        </svg>
      </div>

      <!-- ==================== SHOT 2 (T11 甩镜切入): 晨会白板翻星 + WM.storeStage 三人共创 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#F4F6FA;${s2Whip.inStyle}">
        <div class="vla-surface-dotgrid" style="position:absolute;inset:0;opacity:0.45;"></div>

        <div style="position:absolute;left:72px;top:36px;width:1570px;height:218px;display:grid;grid-template-columns:1fr 680px;gap:28px;align-items:center;">
          <div>
            <div style="display:inline-flex;align-items:center;gap:10px;padding:6px 16px;border-radius:999px;background:${isStar ? '#FEF3C7' : '#FEE2E2'};">
              <span style="font-size:20px;font-weight:900;color:${isStar ? '#B45309' : '#D63A2F'};line-height:1.38;">
                ${isStar ? '★ 正向共创 · 瓶颈翻星达标' : '▲ 晨会复盘 · 识别 3 个转化卡点'}
              </span>
            </div>
            <div style="margin-top:10px;font-size:44px;font-weight:900;color:#111827;line-height:1.38;">
              用「先肯定，再一起拆解」<br/>把批评会变成全员共创会
            </div>
          </div>

          <div style="background:#FFFFFF;border:2.5px solid #E5E7EB;border-radius:16px;padding:16px 24px;box-shadow:0 12px 28px rgba(15,23,42,0.06);">
            <svg class="vla-mechanism-svg" width="628" height="176" viewBox="0 0 628 176" style="display:block;width:628px;height:176px;">
              <line x1="20" y1="150" x2="608" y2="150" stroke="#CBD5E1" stroke-width="2.5" />
              ${[
                { x: 54,  h0: 56, h1: 108, flag: true,  label: '迎宾' },
                { x: 162, h0: 84, h1: 98,  flag: false, label: '演示' },
                { x: 270, h0: 46, h1: 112, flag: true,  label: '异议' },
                { x: 378, h0: 78, h1: 96,  flag: false, label: '配单' },
                { x: 486, h0: 52, h1: 116, flag: true,  label: '复购' },
              ].map((b) => {
                const h = (b.h0 + (b.h1 - b.h0) * starP).toFixed(1);
                const y = (150 - Number(h)).toFixed(1);
                const col = b.flag ? (isStar ? '#1F2937' : '#6B7280') : '#CBD5E1';
                const badge = b.flag
                  ? (isStar
                      ? `<text x="${b.x + 26}" y="${(Number(y) - 10).toFixed(1)}" text-anchor="middle" fill="#F5A623" font-size="30" font-weight="900">★</text>`
                      : `<polygon points="${b.x + 26},${(Number(y) - 34).toFixed(1)} ${b.x + 10},${(Number(y) - 8).toFixed(1)} ${b.x + 42},${(Number(y) - 8).toFixed(1)}" fill="#D63A2F" /><text x="${b.x + 26}" y="${(Number(y) - 12).toFixed(1)}" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="900">!</text>`)
                  : '';
                return `
                  <rect x="${b.x}" y="${y}" width="52" height="${h}" rx="5" fill="${col}" />
                  ${badge}
                  <text x="${b.x + 26}" y="172" text-anchor="middle" fill="#4B5563" font-size="17" font-weight="700">${b.label}</text>`;
              }).join('')}
            </svg>
          </div>
        </div>

        <div style="position:absolute;left:72px;right:72px;top:272px;display:flex;justify-content:center;">
          <div style="position:relative;width:1776px;border-radius:20px;overflow:hidden;box-shadow:0 20px 48px rgba(15,23,42,0.08);">
            ${stageHtml}
            ${[
              { x: 265,  y: 120, p: like1P },
              { x: 1445, y: 86,  p: like2P },
              { x: 1555, y: 155, p: like3P },
            ].map((lk) => `
              <div style="position:absolute;left:${lk.x}px;top:${lk.y}px;width:62px;height:62px;border-radius:50%;background:#D63A2F;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:30px;box-shadow:0 10px 24px rgba(214,58,47,0.38);opacity:${lk.p.toFixed(3)};transform:scale(${(0.4 + 0.6 * lk.p).toFixed(3)});z-index:20;">👍</div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- ==================== SHOT 3 (T10 五道建筑斜百叶切片展开): 红球弹跳三大带教支柱 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#FFFFFF;${s3BlindStyle}">
        <div class="vla-surface-dotgrid" style="position:absolute;inset:0;opacity:0.40;"></div>
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <!-- 居中极简标头 -->
          <text x="960" y="106" text-anchor="middle" fill="#D63A2F" font-size="24" font-weight="800" letter-spacing="5">每日带教三节奏</text>
          <text x="960" y="168" text-anchor="middle" fill="#111827" font-size="50" font-weight="900">把「先肯定、再带教」落进门店每日三节奏</text>

          <!-- 两条二次贝塞尔弹跳虚线 -->
          <path d="M 520 315 Q 740 220 960 315" fill="none" stroke="#D63A2F" stroke-width="3.5" stroke-dasharray="10 10" opacity="${p2Lit.toFixed(3)}" />
          <path d="M 960 315 Q 1180 220 1400 315" fill="none" stroke="#D63A2F" stroke-width="3.5" stroke-dasharray="10 10" opacity="${p3Lit.toFixed(3)}" />

          <!-- 三大圆环支柱 + 底部干净三阶梯 -->
          ${[
            { x: 520,  num: '01', title: '晨会定共识', sub: '只抓 1 个焦点目标', p: p1Lit, stepH: 44, stepTag: '步调统一' },
            { x: 960,  num: '02', title: '盘中做示范', sub: '带看带练不空讲',   p: p2Lit, stepH: 68, stepTag: '动作落地' },
            { x: 1400, num: '03', title: '晚间给肯定', sub: '先赞亮点再复盘',   p: p3Lit, stepH: 92, stepTag: '团队攀升' },
          ].map((pl) => {
            const lit = pl.p >= 0.45;
            const sc = (0.86 + 0.14 * pl.p).toFixed(3);
            const barY = (820 - pl.stepH * pl.p).toFixed(1);
            return `
              <rect x="${pl.x - 140}" y="${barY}" width="280" height="${(pl.stepH * pl.p).toFixed(1)}" rx="10" fill="${lit ? '#FEF2F2' : '#F1F5F9'}" stroke="${lit ? '#D63A2F' : '#CBD5E1'}" stroke-width="2.5" />
              <text x="${pl.x}" y="${(Number(barY) + Math.min(34, pl.stepH * 0.64)).toFixed(1)}" text-anchor="middle" fill="${lit ? '#D63A2F' : '#94A3B8'}" font-size="22" font-weight="800" opacity="${pl.p.toFixed(3)}">${pl.stepTag}</text>
              <g transform="translate(${pl.x}, 475) scale(${sc})">
                <circle cx="0" cy="0" r="94" fill="#FFFFFF" stroke="${lit ? '#D63A2F' : '#CBD5E1'}" stroke-width="${lit ? 7 : 3}" />
                <circle cx="0" cy="0" r="74" fill="${lit ? '#FEF2F2' : '#F8FAFC'}" />
                <text x="0" y="14" text-anchor="middle" fill="${lit ? '#D63A2F' : '#94A3B8'}" font-size="44" font-weight="900">${pl.num}</text>
                <text x="0" y="138" text-anchor="middle" fill="#111827" font-size="34" font-weight="900">${pl.title}</text>
                <text x="0" y="178" text-anchor="middle" fill="#6B7280" font-size="24" font-weight="600">${pl.sub}</text>
              </g>`;
          }).join('')}

          <!-- 酷果红核心能量球 -->
          <g transform="translate(${orbX.toFixed(1)}, ${orbY.toFixed(1)})">
            <circle cx="0" cy="0" r="44" fill="#D63A2F" />
            <circle cx="0" cy="0" r="54" fill="none" stroke="#D63A2F" stroke-width="2.5" opacity="0.32" />
            <text x="0" y="-4" text-anchor="middle" fill="#FFFFFF" font-size="18" font-weight="900">YES</text>
            <text x="0" y="17" text-anchor="middle" fill="#FDE68A" font-size="18" font-weight="900">AND</text>
          </g>
        </svg>
      </div>
    </div>
  `;
});
