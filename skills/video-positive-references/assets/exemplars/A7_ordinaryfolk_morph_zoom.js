// A7_ordinaryfolk_morph_zoom.js — A7 正向高分复刻样板（M4 极简几何形变与 Z 轴穿镜 · 对标 Ordinary Folk《Webflow》）
// 核心视觉 DNA（与 HBR / F.Learning / Notion / Solair 彻底区隔）：
//   1. 无左上标题栏、无浮卡、无水平横移，100% 居中对称柔光几何诗学（Radial-Gradient 3D Pastel Spheres）
//   2. 电光蓝引导光球（Hero Dot #384BFF）贯通三幕作为视线指针
//   3. 转场组合：Shot 1 T3 原地几何收拢形变 -> T2 Z 轴穿镜隧道 -> Shot 2 八向对称辐射球阵 -> T1 圆形光圈绽放 -> Shot 3 同心椭圆飞轮
registerScene('A7_ORDINARYFOLK', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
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
  const t2 = atStep(steps, 2, 7.5);
  const t3 = atStep(steps, 3, 15.0);

  const tCoalesce = phraseAt(0, '收拢',     t1 + 2.40, 0.04);
  const tCore     = phraseAt(0, '体验核心', t1 + 4.40, 0.04);
  const tRadiate  = phraseAt(1, '对称辐射', t2 + 2.30, -0.05);
  const tFlywheel = phraseAt(2, '增长飞轮', t3 + 2.40, 0.05);

  // ---------------- Shot 1 (0..7.5s): 9 枚零散柔光块 -> T3 收拢形变为正中 45° 核心菱形 ----------------
  const morphP = clamp01((sT - tCoalesce) / 1.85);
  const diamondP = easeIO(clamp01((sT - tCore) / 1.15));
  const scatteredTiles = [
    { sx: 380,  sy: 230, srot: -24, fill: '#A695FF', label: '话术' },
    { sx: 760,  sy: 195, srot:  16, fill: '#63B3FF', label: '迎宾' },
    { sx: 1410, sy: 245, srot:  28, fill: '#FF94B2', label: '陈列' },
    { sx: 320,  sy: 520, srot:  18, fill: '#36CFC9', label: '演示' },
    { sx: 960,  sy: 520, srot:   0, fill: '#384BFF', label: '核心' },
    { sx: 1520, sy: 515, srot: -19, fill: '#FFC53D', label: '配件' },
    { sx: 460,  sy: 760, srot: -14, fill: '#63B3FF', label: '试机' },
    { sx: 1030, sy: 790, srot:  22, fill: '#A695FF', label: '收银' },
    { sx: 1460, sy: 745, srot: -26, fill: '#FF94B2', label: '回访' },
  ];
  const diamondBox = MC.transitionShapeMorph(
    diamondP,
    { x: 830, y: 390, w: 260, h: 260, rx: 48, rot: 0 },
    { x: 800, y: 360, w: 320, h: 320, rx: 36, rot: 45 }
  );

  // ---------------- T2 转场 (1 -> 2): Z 轴穿镜推拉 ----------------
  const s2ZoomP = clamp01((sT - (t2 - 0.65)) / 1.25);
  const s2Zoom = MC.transitionMatchZoom(s2ZoomP, { outMaxScale: 3.15, inStartScale: 0.42 });

  // ---------------- Shot 2 (7.5..15.0s): 十字扫描 -> 八向对称 3D 柔光粉彩球阵 ----------------
  const scanP = easeOut(clamp01((sT - (t2 + 0.15)) / 1.20));
  const radP = clamp01((sT - tRadiate) / 1.65);
  const heroAng = ((sT - t2) * 58) % 360; // 持续顺时针公转，确保中段动效饱满
  const primaryOrbs = [
    { name: '01 引流', sub: '主动破冰', ang: -90, r: 235, grad: 'url(#orbBlue)',     tx: 0,    ty: -358 },
    { name: '02 体验', sub: '真机上手', ang:   0, r: 330, grad: 'url(#orbLavender)', tx: 468,  ty: 8 },
    { name: '03 方案', sub: '痛点匹配', ang:  90, r: 225, grad: 'url(#orbMint)',     tx: 0,    ty: 335 },
    { name: '04 成交', sub: '价值闭环', ang: 180, r: 330, grad: 'url(#orbPeach)',    tx: -468, ty: 8 },
  ];
  const auxOrbs = [
    { ang: -45, r: 235, grad: 'url(#orbAmber)',    size: 32 },
    { ang:  45, r: 235, grad: 'url(#orbBlue)',     size: 28 },
    { ang: 135, r: 235, grad: 'url(#orbPeach)',    size: 32 },
    { ang: 225, r: 235, grad: 'url(#orbLavender)', size: 28 },
  ];

  // ---------------- T1 转场 (2 -> 3): 圆形光圈由体验核心绽放 ----------------
  const s3IrisP = clamp01((sT - (t3 - 0.65)) / 0.95);
  const s3IrisStyle = MC.transitionIrisExpand(s3IrisP, 50, 48, 130);

  // ---------------- Shot 3 (15.0..22.0s): 四层同心椭圆飞轮 + 暖金朝阳定格 ----------------
  const s3Local = Math.max(0, sT - t3);
  const spinDeg = s3Local * 78 + s3Local * s3Local * 8; // 温和角动量加速
  const dawnP = easeOut(clamp01((sT - tFlywheel) / 1.20));
  const outroP = clamp01((sT - (dur - 0.65)) / 0.55);
  const outroStyle = MC.outroClearStyle(outroP, -18);

  const stageState = s3IrisP > 0.5
    ? (dawnP > 0.4 ? 'flywheel_sunrise' : 'flywheel_orbiting')
    : (s2ZoomP > 0.5 ? (radP > 0.35 ? 'radial_constellation' : 'crosshair_scan') : (diamondP > 0.4 ? 'coalesced_diamond' : 'scattered_chaos'));

  const sharedDefs = `
    <defs>
      <radialGradient id="orbBlue" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#93C5FD" />
        <stop offset="55%" stop-color="#384BFF" />
        <stop offset="100%" stop-color="#1E3A8A" />
      </radialGradient>
      <radialGradient id="orbLavender" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#DDD6FE" />
        <stop offset="55%" stop-color="#8B78FF" />
        <stop offset="100%" stop-color="#5B21B6" />
      </radialGradient>
      <radialGradient id="orbPeach" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#FFE4E6" />
        <stop offset="55%" stop-color="#FF8FAB" />
        <stop offset="100%" stop-color="#E11D48" />
      </radialGradient>
      <radialGradient id="orbMint" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#CCFBF1" />
        <stop offset="55%" stop-color="#22C7B8" />
        <stop offset="100%" stop-color="#0F766E" />
      </radialGradient>
      <radialGradient id="orbAmber" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#FEF3C7" />
        <stop offset="55%" stop-color="#F59E0B" />
        <stop offset="100%" stop-color="#B45309" />
      </radialGradient>
      <radialGradient id="dawnGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FEF08A" stop-opacity="0.95" />
        <stop offset="60%" stop-color="#FDE68A" stop-opacity="0.35" />
        <stop offset="100%" stop-color="#FAF9F5" stop-opacity="0" />
      </radialGradient>
    </defs>
  `;

  return `
    <div class="vla-mechanism-stage" data-mechanism-node="ordinaryfolk-geometry" data-state="${stageState}" style="position:fixed;inset:0;width:1920px;height:1080px;background:#F4F7FC;overflow:hidden;${outroStyle}">

      <!-- ==================== SHOT 1 (T3 原地几何收拢形变 -> T2 Z轴穿镜退场) ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#F4F7FC;transform-origin:50% 48%;${s2Zoom.outStyle}">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          ${sharedDefs}
          <!-- 极细中心十字坐标网格 -->
          <line x1="960" y1="90" x2="960" y2="900" stroke="#DBEAFE" stroke-width="2" />
          <line x1="220" y1="520" x2="1700" y2="520" stroke="#DBEAFE" stroke-width="2" />

          <!-- 9 枚零散柔光几何块经 transitionShapeMorph 自动向正中 3x3 聚拢收核 -->
          ${scatteredTiles.map((tl, idx) => {
            const col = (idx % 3) - 1;
            const row = Math.floor(idx / 3) - 1;
            const targetX = 960 + col * 112 * (1 - diamondP * 0.75);
            const targetY = 520 + row * 112 * (1 - diamondP * 0.75);
            const cur = MC.transitionShapeMorph(
              morphP,
              { x: tl.sx, y: tl.sy, w: 126, h: 84, rx: 20, rot: tl.srot },
              { x: targetX, y: targetY, w: 84, h: 84, rx: 22, rot: 0 }
            );
            const tileOp = (1 - diamondP * 0.85).toFixed(3);
            return `
              <g transform="translate(${cur.x.toFixed(1)}, ${cur.y.toFixed(1)}) rotate(${cur.rot.toFixed(1)})" opacity="${tileOp}">
                <rect x="${(-cur.w / 2).toFixed(1)}" y="${(-cur.h / 2).toFixed(1)}" width="${cur.w.toFixed(1)}" height="${cur.h.toFixed(1)}" rx="${cur.rx.toFixed(1)}" fill="${tl.fill}" opacity="0.22" stroke="${tl.fill}" stroke-width="3" />
                <text x="0" y="9" text-anchor="middle" fill="#1E293B" font-size="24" font-weight="800">${tl.label}</text>
              </g>`;
          }).join('')}

          <!-- 收拢成形后的发光 45° 核心菱形（Z 轴穿镜之门） -->
          <g opacity="${diamondP.toFixed(3)}">
            <g transform="rotate(${diamondBox.rot.toFixed(1)}, 960, 520)">
              <rect x="${diamondBox.x.toFixed(1)}" y="${diamondBox.y.toFixed(1)}" width="${diamondBox.w.toFixed(1)}" height="${diamondBox.h.toFixed(1)}" rx="${diamondBox.rx.toFixed(1)}" fill="#FFFFFF" stroke="#384BFF" stroke-width="6" />
              <rect x="${(diamondBox.x + 36).toFixed(1)}" y="${(diamondBox.y + 36).toFixed(1)}" width="${(diamondBox.w - 72).toFixed(1)}" height="${(diamondBox.h - 72).toFixed(1)}" rx="24" fill="#EFF4FF" stroke="#8B78FF" stroke-width="3" stroke-dasharray="10 8" />
            </g>
            <circle cx="960" cy="520" r="34" fill="url(#orbBlue)" />
            <text x="960" y="795" text-anchor="middle" fill="#1E1B4B" font-size="40" font-weight="900">收拢零散动作 · 聚焦唯一体验核心</text>
          </g>
        </svg>
      </div>

      <!-- ==================== SHOT 2 (T2 Z轴穿镜进入): 十字扫描 + 八向对称 3D 粉彩球阵 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#F4F7FC;transform-origin:50% 48%;${s2Zoom.inStyle}">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          ${sharedDefs}
          <!-- 八向对称细坐标轴（十字 + 45° 对角线） -->
          <g transform="translate(960, 510)" opacity="${scanP.toFixed(3)}">
            <line x1="${(-420 * scanP).toFixed(1)}" y1="0" x2="${(420 * scanP).toFixed(1)}" y2="0" stroke="#CBD5E1" stroke-width="2" />
            <line x1="0" y1="${(-340 * scanP).toFixed(1)}" x2="0" y2="${(340 * scanP).toFixed(1)}" stroke="#CBD5E1" stroke-width="2" />
            <line x1="${(-260 * scanP).toFixed(1)}" y1="${(-260 * scanP).toFixed(1)}" x2="${(260 * scanP).toFixed(1)}" y2="${(260 * scanP).toFixed(1)}" stroke="#E2E8F0" stroke-width="1.5" stroke-dasharray="8 8" />
            <line x1="${(-260 * scanP).toFixed(1)}" y1="${(260 * scanP).toFixed(1)}" x2="${(260 * scanP).toFixed(1)}" y2="${(-260 * scanP).toFixed(1)}" stroke="#E2E8F0" stroke-width="1.5" stroke-dasharray="8 8" />
            <circle cx="0" cy="0" r="${(295 * scanP).toFixed(1)}" fill="none" stroke="#DBEAFE" stroke-width="2.5" stroke-dasharray="10 10" />
            <circle cx="0" cy="0" r="${(170 * scanP).toFixed(1)}" fill="none" stroke="#C7D2FE" stroke-width="2" />

            <!-- 4 枚 45° 辅助柔光小球 -->
            ${auxOrbs.map((ob, idx) => {
              const sp = MC.springOut(clamp01((radP - idx * 0.08) / 0.65), 1.35);
              const rad = (ob.ang * Math.PI) / 180;
              const ox = Math.cos(rad) * ob.r * sp;
              const oy = Math.sin(rad) * ob.r * sp;
              return `<circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="${(ob.size * Math.min(1, sp)).toFixed(1)}" fill="${ob.grad}" opacity="${Math.min(1, sp * 1.4).toFixed(3)}" />`;
            }).join('')}

            <!-- 4 枚主方位 3D 径向渐变粉彩球体 + 极简外置字标 -->
            ${primaryOrbs.map((ob, idx) => {
              const sp = MC.springOut(clamp01((radP - idx * 0.10) / 0.68), 1.38);
              const rad = (ob.ang * Math.PI) / 180;
              const ox = Math.cos(rad) * ob.r * sp;
              const oy = Math.sin(rad) * ob.r * sp;
              const lbOp = easeOut(clamp01((radP - 0.35 - idx * 0.08) / 0.40));
              return `
                <line x1="0" y1="0" x2="${ox.toFixed(1)}" y2="${oy.toFixed(1)}" stroke="#94A3B8" stroke-width="2.5" opacity="${(lbOp * 0.55).toFixed(3)}" />
                <circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="${(58 * Math.min(1.06, sp)).toFixed(1)}" fill="${ob.grad}" opacity="${Math.min(1, sp * 1.5).toFixed(3)}" />
                <g opacity="${lbOp.toFixed(3)}">
                  <text x="${ob.tx}" y="${ob.ty - 6}" text-anchor="middle" fill="#0F172A" font-size="30" font-weight="900">${ob.name}</text>
                  <text x="${ob.tx}" y="${ob.ty + 28}" text-anchor="middle" fill="#64748B" font-size="22" font-weight="700">${ob.sub}</text>
                </g>`;
            }).join('')}

            <!-- 电光蓝视觉引导球（沿内轨持续公转） -->
            <g style="${MC.orbitPositionStyle(heroAng, 170, 170)}">
              <circle cx="0" cy="0" r="18" fill="url(#orbBlue)" stroke="#FFFFFF" stroke-width="4" />
            </g>

            <!-- 正中纯白母核圆盘 -->
            <circle cx="0" cy="0" r="112" fill="#FFFFFF" stroke="#384BFF" stroke-width="6" />
            <text x="0" y="-8" text-anchor="middle" fill="#384BFF" font-size="22" font-weight="800" letter-spacing="3">体验核心</text>
            <text x="0" y="32" text-anchor="middle" fill="#0F172A" font-size="36" font-weight="900">顾客体验</text>
          </g>
        </svg>
      </div>

      <!-- ==================== SHOT 3 (T1 圆形光圈由体验圆心绽放): 同心椭圆飞轮 -> 朝阳定格 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#FAF9F5;${s3IrisStyle}">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          ${sharedDefs}
          <!-- 极简暖白朝阳辉光 -->
          <circle cx="960" cy="510" r="390" fill="url(#dawnGlow)" opacity="${(0.45 + 0.55 * dawnP).toFixed(3)}" />

          <!-- 4 层透视倾斜同心椭圆飞轮轨道 + 4 颗公转业务光球（内环短轴 118 > 中心圆 82+18 彻底零碰撞） -->
          <g transform="translate(960, 520)">
            ${[
              { rx: 560, ry: 228, rot: -12, stroke: '#93C5FD', orb: 'url(#orbBlue)',     phase:   0, r: 24 },
              { rx: 455, ry: 188, rot: -12, stroke: '#C4B5FD', orb: 'url(#orbLavender)', phase:  90, r: 22 },
              { rx: 350, ry: 152, rot: -12, stroke: '#FDA4AF', orb: 'url(#orbPeach)',    phase: 180, r: 20 },
              { rx: 245, ry: 118, rot: -12, stroke: '#5EEAD4', orb: 'url(#orbMint)',     phase: 270, r: 18 },
            ].map((trk, idx) => {
              const ang = spinDeg * (1 + idx * 0.22) + trk.phase;
              const rad = (ang * Math.PI) / 180;
              const ox = Math.cos(rad) * trk.rx;
              const oy = Math.sin(rad) * trk.ry;
              return `
                <g transform="rotate(${trk.rot})">
                  <ellipse cx="0" cy="0" rx="${trk.rx}" ry="${trk.ry}" fill="none" stroke="${trk.stroke}" stroke-width="3.5" opacity="0.85" />
                  <circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="${trk.r}" fill="${trk.orb}" stroke="#FFFFFF" stroke-width="3.5" />
                </g>`;
            }).join('')}

            <!-- 正中发光朝阳核心 -->
            <circle cx="0" cy="0" r="82" fill="#FFFFFF" stroke="#F59E0B" stroke-width="6" />
            <text x="0" y="-6" text-anchor="middle" fill="#B45309" font-size="20" font-weight="800" letter-spacing="3">增长飞轮</text>
            <text x="0" y="30" text-anchor="middle" fill="#1E1B4B" font-size="32" font-weight="900">自驱增长</text>
          </g>

          <!-- 顶部居中极简杂志标语 + 底部地平线收口（严格避让 Logo 与底部字幕） -->
          <g opacity="${dawnP.toFixed(3)}">
            <text x="960" y="132" text-anchor="middle" fill="#384BFF" font-size="24" font-weight="800" letter-spacing="5">EXPERIENCE 增长飞轮</text>
            <text x="960" y="196" text-anchor="middle" fill="#1E1B4B" font-size="52" font-weight="900">四维同心运转 · 单店进入自驱增长周期</text>
            <line x1="360" y1="818" x2="1560" y2="818" stroke="#CBD5E1" stroke-width="2" />
            <text x="960" y="862" text-anchor="middle" fill="#475569" font-size="26" font-weight="700">引流获客   ·   深度体验   ·   精准方案   ·   信任复购</text>
          </g>
        </svg>
      </div>
    </div>
  `;
});
