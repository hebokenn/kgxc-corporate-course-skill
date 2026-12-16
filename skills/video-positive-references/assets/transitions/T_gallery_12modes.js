// T_gallery_12modes.js — 独立 12 模态物理转场样板库（T1–T12 · 36s 全集）
// 将“版式构成”与“物理转场”彻底解耦，每 3 秒实演 1 种确定性转场原语：
//   T1  (0..3s)   MC.transitionIrisExpand    — 圆形光圈扩张
//   T2  (3..6s)   MC.transitionMatchZoom     — Z 轴穿镜推拉
//   T3  (6..9s)   MC.transitionShapeMorph    — 几何原地匹配形变
//   T4  (9..12s)  MC.transitionColorWipe     — 斜向色块推挤
//   T5  (12..15s) MC.transitionRackHandover  — 景深拉焦接力
//   T6  (15..18s) WM.cameraRig + Vertical    — 纵向滑移运镜
//   T7  (18..21s) MC.transitionSplitCurtain  — 中心对开拉帘
//   T8  (21..24s) MC.transitionClockWipe     — 表盘 360° 扇形扫描
//   T9  (24..27s) MC.transitionFlipPage3D    — 3D 透视空间翻面
//   T10 (27..30s) MC.transitionShutterBlinds — 百叶窗切片交错
//   T11 (30..33s) MC.transitionWhipPan       — 电影级动感甩镜
//   T12 (33..36s) MC.transitionParallaxStack — 苹果风视差叠层覆盖
registerScene('T_GALLERY', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
  const WM = window.WebMotion;
  const sT = st.sceneT;
  const dur = Math.max(1, st.sceneDur || 36.0);
  const clamp01 = MC.clamp01;
  const easeOut = MC.easeOutCubic;
  const easeIO = MC.easeInOutCubic;

  const segLen = 3.0;
  const modeIdx = Math.min(11, Math.floor(sT / segLen));
  const localT = sT - modeIdx * segLen;
  const modeMeta = [
    { id: 'T1',  name: 'T1 · 圆形光圈扩张', fn: 'transitionIrisExpand',    accent: '#D63A2F' },
    { id: 'T2',  name: 'T2 · Z 轴穿镜推拉', fn: 'transitionMatchZoom',     accent: '#0284C7' },
    { id: 'T3',  name: 'T3 · 几何匹配形变', fn: 'transitionShapeMorph',    accent: '#7C3AED' },
    { id: 'T4',  name: 'T4 · 斜向色块推挤', fn: 'transitionColorWipe',     accent: '#059669' },
    { id: 'T5',  name: 'T5 · 景深拉焦接力', fn: 'transitionRackHandover',  accent: '#D97706' },
    { id: 'T6',  name: 'T6 · 纵向连续运镜', fn: 'cameraRig (Vertical)',    accent: '#E11D48' },
    { id: 'T7',  name: 'T7 · 中心对开拉帘', fn: 'transitionSplitCurtain',  accent: '#0F766E' },
    { id: 'T8',  name: 'T8 · 表盘扇形扫描', fn: 'transitionClockWipe',     accent: '#4F46E5' },
    { id: 'T9',  name: 'T9 · 3D 空间翻面',  fn: 'transitionFlipPage3D',    accent: '#DC2626' },
    { id: 'T10', name: 'T10 · 百叶窗切片',  fn: 'transitionShutterBlinds', accent: '#0369A1' },
    { id: 'T11', name: 'T11 · 电影动感甩镜', fn: 'transitionWhipPan',       accent: '#EA580C' },
    { id: 'T12', name: 'T12 · 视差叠层覆盖', fn: 'transitionParallaxStack', accent: '#111827' },
  ];
  const cur = modeMeta[modeIdx];
  const segVis = (idx) => (modeIdx === idx ? 'opacity:1;' : 'opacity:0;visibility:hidden;');
  const pSeg = (idx, startOff = 0.45, span = 1.65) =>
    modeIdx === idx ? clamp01((localT - startOff) / span) : 0;

  // T1
  const t1Style = MC.transitionIrisExpand(pSeg(0, 0.45, 1.65), 50, 50, 115);
  // T2
  const t2 = MC.transitionMatchZoom(pSeg(1, 0.45, 1.70), { outMaxScale: 2.8, inStartScale: 0.44 });
  // T3
  const t3P = pSeg(2, 0.40, 1.55);
  const t3Box = MC.transitionShapeMorph(
    t3P,
    { x: 750, y: 310, w: 420, h: 420, rx: 48, rot: -10 },
    { x: 350, y: 415, w: 1220, h: 210, rx: 105, rot: 0 }
  );
  const t3Nodes = easeOut(clamp01((t3P - 0.30) / 0.55));
  // T4
  const t4Style = MC.transitionColorWipe(pSeg(3, 0.45, 1.60), 'diagonal', 16);
  // T5
  const t5 = MC.transitionRackHandover(pSeg(4, 0.35, 1.75), 16);
  // T6
  const t6P = easeIO(pSeg(5, 0.35, 1.65));
  const panY = (700 * t6P).toFixed(1);
  const t6Line = MC.pathFlowStyle(t6P, 850, '#E11D48');
  const t6RigFrames = [
    { at: 0.0, x: 960, y: 510, zoom: 1.00, dur: 0.05 },
    { at: 0.35, x: 960, y: 510, zoom: 1.02, dur: 1.65, ease: 'appleInOut' },
    { at: 2.1, x: 960, y: 510, zoom: 1.00, dur: 0.70, ease: 'easeOut' },
  ];
  const t6World = `
    <div style="position:absolute;left:0;top:0;width:1920px;height:1020px;background:#F8FAFC;overflow:hidden;">
      <svg class="vla-mechanism-svg" width="1920" height="1020" viewBox="0 ${panY} 1920 1020" style="position:absolute;left:0;top:0;width:1920px;height:1020px;">
        <line x1="960" y1="530" x2="960" y2="1190" stroke="#E2E8F0" stroke-width="6" stroke-dasharray="12 10" />
        <line x1="960" y1="530" x2="960" y2="1190" stroke="#E11D48" stroke-width="7" stroke-linecap="round" style="${t6Line}" />
        <circle cx="960" cy="480" r="140" fill="#FFF1F2" stroke="#E11D48" stroke-width="6" />
        <text x="960" y="496" text-anchor="middle" fill="#0F172A" font-size="44" font-weight="900">门店首问</text>
        <rect x="808" y="810" width="304" height="60" rx="30" fill="#E11D48" />
        <text x="960" y="849" text-anchor="middle" fill="#FFFFFF" font-size="25" font-weight="900">↓ 纵向摄影机滑移</text>
        <circle cx="960" cy="1210" r="158" fill="#ECFDF5" stroke="#059669" stroke-width="7" />
        <text x="960" y="1226" text-anchor="middle" fill="#0F172A" font-size="44" font-weight="900">信任复购闭环</text>
      </svg>
    </div>`;

  // T7 对开拉帘
  const t7Style = MC.transitionSplitCurtain(pSeg(6, 0.45, 1.65), 'horizontal');
  // T8 表盘 360° 扇扫
  const t8Style = MC.transitionClockWipe(pSeg(7, 0.40, 1.75));
  // T9 3D 翻面
  const t9 = MC.transitionFlipPage3D(pSeg(8, 0.40, 1.80), 'left', 1800);
  // T10 百叶窗切片（5 道 102° 建筑斜百叶）
  const t10Style = MC.transitionShutterBlinds(pSeg(9, 0.45, 1.65), 5, 102);
  // T11 电影动感甩镜
  const t11 = MC.transitionWhipPan(pSeg(10, 0.50, 1.50), 'left');
  // T12 视差叠层覆盖
  const t12 = MC.transitionParallaxStack(pSeg(11, 0.40, 1.70), 'up');

  const outroP = clamp01((sT - (dur - 0.60)) / 0.50);
  const outroStyle = MC.outroClearStyle(outroP, -18);

  return `
    <div class="vla-mechanism-stage" data-mechanism-node="transition-gallery-12" data-state="${cur.id}" style="position:fixed;inset:0;width:1920px;height:1080px;background:#F4F6FA;overflow:hidden;${outroStyle}">

      <!-- T1: 圆形光圈扩张 -->
      <div style="position:absolute;inset:0;background:#F8FAFC;${segVis(0)}">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <circle cx="960" cy="540" r="120" fill="#D63A2F" />
          <text x="960" y="554" text-anchor="middle" fill="#FFFFFF" font-size="38" font-weight="900">核心焦点</text>
        </svg>
        <div style="position:absolute;inset:0;background:#E0F2FE;${t1Style}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <circle cx="960" cy="540" r="335" fill="none" stroke="#0284C7" stroke-width="5" stroke-dasharray="14 12" opacity="0.55" />
            <circle cx="960" cy="540" r="230" fill="#FFFFFF" stroke="#0284C7" stroke-width="8" />
            <text x="960" y="520" text-anchor="middle" fill="#0369A1" font-size="26" font-weight="800" letter-spacing="3">圆形光圈扩张</text>
            <text x="960" y="580" text-anchor="middle" fill="#0F172A" font-size="54" font-weight="900">由点破面展开</text>
          </svg>
        </div>
      </div>

      <!-- T2: Z 轴穿镜推拉 -->
      <div style="position:absolute;inset:0;background:#FFFBEB;${segVis(1)}">
        <div style="position:absolute;inset:0;background:#E0F2FE;transform-origin:50% 50%;${t2.outStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <circle cx="960" cy="540" r="340" fill="none" stroke="#0284C7" stroke-width="10" />
            <circle cx="960" cy="540" r="220" fill="#FFFFFF" stroke="#0284C7" stroke-width="8" />
          </svg>
        </div>
        <div style="position:absolute;inset:0;transform-origin:50% 50%;${t2.inStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="480" y="300" width="960" height="480" rx="44" fill="#FFFFFF" stroke="#F59E0B" stroke-width="7" />
            <text x="960" y="490" text-anchor="middle" fill="#B45309" font-size="28" font-weight="800" letter-spacing="4">Z 轴穿镜推拉</text>
            <text x="960" y="576" text-anchor="middle" fill="#0F172A" font-size="66" font-weight="900">纵深穿梭进入新空间</text>
          </svg>
        </div>
      </div>

      <!-- T3: 几何匹配形变 -->
      <div style="position:absolute;inset:0;background:#F4F6FA;${segVis(2)}">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <g transform="rotate(${t3Box.rot.toFixed(2)}, ${(t3Box.x + t3Box.w / 2).toFixed(1)}, ${(t3Box.y + t3Box.h / 2).toFixed(1)})">
            <rect x="${t3Box.x.toFixed(1)}" y="${t3Box.y.toFixed(1)}" width="${t3Box.w.toFixed(1)}" height="${t3Box.h.toFixed(1)}" rx="${t3Box.rx.toFixed(1)}" fill="#FFFFFF" stroke="#7C3AED" stroke-width="8" />
          </g>
          <g opacity="${t3Nodes.toFixed(3)}">
            <circle cx="${(960 - 400 * t3Nodes).toFixed(1)}" cy="520" r="56" fill="#7C3AED" />
            <text x="${(960 - 400 * t3Nodes).toFixed(1)}" y="532" text-anchor="middle" fill="#FFFFFF" font-size="32" font-weight="900">听清</text>
            <line x1="${(960 - 325 * t3Nodes).toFixed(1)}" y1="520" x2="${(960 - 75 * t3Nodes).toFixed(1)}" y2="520" stroke="#C4B5FD" stroke-width="6" />
            <circle cx="960" cy="520" r="56" fill="#7C3AED" />
            <text x="960" y="532" text-anchor="middle" fill="#FFFFFF" font-size="32" font-weight="900">演示</text>
            <line x1="${(960 + 75 * t3Nodes).toFixed(1)}" y1="520" x2="${(960 + 325 * t3Nodes).toFixed(1)}" y2="520" stroke="#C4B5FD" stroke-width="6" />
            <circle cx="${(960 + 400 * t3Nodes).toFixed(1)}" cy="520" r="56" fill="#7C3AED" />
            <text x="${(960 + 400 * t3Nodes).toFixed(1)}" y="532" text-anchor="middle" fill="#FFFFFF" font-size="32" font-weight="900">促单</text>
          </g>
        </svg>
      </div>

      <!-- T4: 斜向色块推挤 -->
      <div style="position:absolute;inset:0;background:#F4F6FA;${segVis(3)}">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <rect x="350" y="415" width="1220" height="210" rx="105" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="6" />
          <text x="960" y="536" text-anchor="middle" fill="#64748B" font-size="44" font-weight="800">旧节奏 · 静态步骤陈列</text>
        </svg>
        <div style="position:absolute;inset:0;background:#ECFDF5;${t4Style}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="0" y="0" width="40" height="1080" fill="#059669" />
            <text x="960" y="450" text-anchor="middle" fill="#047857" font-size="30" font-weight="800" letter-spacing="6">斜向色块推挤</text>
            <text x="960" y="590" text-anchor="middle" fill="#064E3B" font-size="124" font-weight="900">斜向切屏 · 破局</text>
          </svg>
        </div>
      </div>

      <!-- T5: 景深拉焦接力 -->
      <div style="position:absolute;inset:0;background:#F8FAFC;${segVis(4)}">
        <div style="position:absolute;inset:0;transform-origin:50% 50%;${t5.outStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="260" y="210" width="1400" height="620" rx="48" fill="#E2E8F0" />
            <text x="960" y="340" text-anchor="middle" fill="#475569" font-size="72" font-weight="900">旧主体失焦退居后景</text>
          </svg>
        </div>
        <div style="position:absolute;inset:0;transform-origin:50% 50%;${t5.inStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="440" y="340" width="1040" height="390" rx="36" fill="#FFFBEB" stroke="#D97706" stroke-width="7" />
            <text x="960" y="458" text-anchor="middle" fill="#B45309" font-size="28" font-weight="800" letter-spacing="5">景深拉焦接力</text>
            <text x="960" y="578" text-anchor="middle" fill="#0F172A" font-size="82" font-weight="900">新焦点锐利合焦</text>
          </svg>
        </div>
      </div>

      <!-- T6: 纵向滑移运镜 -->
      <div style="position:absolute;inset:0;overflow:hidden;${segVis(5)}">
        ${WM.cameraRig(t6RigFrames, localT, t6World, { viewW: 1920, viewH: 1080, worldW: 1920, worldH: 1020, clip: true })}
      </div>

      <!-- T7: 中心对开拉帘 -->
      <div style="position:absolute;inset:0;background:#E2E8F0;${segVis(6)}">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <rect x="0" y="0" width="956" height="1080" fill="#CBD5E1" />
          <rect x="964" y="0" width="956" height="1080" fill="#CBD5E1" />
          <text x="340" y="555" text-anchor="middle" fill="#334155" font-size="60" font-weight="900">表面误区</text>
          <text x="1580" y="555" text-anchor="middle" fill="#334155" font-size="60" font-weight="900">表层现象</text>
        </svg>
        <div style="position:absolute;inset:0;background:#F0FDFA;${t7Style}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="440" y="320" width="1040" height="420" rx="36" fill="#FFFFFF" stroke="#0F766E" stroke-width="8" />
            <text x="960" y="468" text-anchor="middle" fill="#0F766E" font-size="28" font-weight="800" letter-spacing="5">中心对开拉帘</text>
            <text x="960" y="585" text-anchor="middle" fill="#0F172A" font-size="88" font-weight="900">对开拉帘 · 揭晓真相</text>
          </svg>
        </div>
      </div>

      <!-- T8: 表盘 360° 扇形扫描 -->
      <div style="position:absolute;inset:0;background:#F8FAFC;${segVis(7)}">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <circle cx="960" cy="540" r="300" fill="none" stroke="#CBD5E1" stroke-width="8" stroke-dasharray="16 12" />
          <text x="960" y="556" text-anchor="middle" fill="#64748B" font-size="56" font-weight="900">09:00 早班晨会</text>
        </svg>
        <div style="position:absolute;inset:0;background:#EEF2FF;${t8Style}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <circle cx="960" cy="540" r="300" fill="#FFFFFF" stroke="#4F46E5" stroke-width="10" />
            <text x="960" y="495" text-anchor="middle" fill="#4338CA" font-size="28" font-weight="800" letter-spacing="4">表盘扇形扫描</text>
            <text x="960" y="582" text-anchor="middle" fill="#1E1B4B" font-size="68" font-weight="900">21:00 闭环复盘</text>
          </svg>
        </div>
      </div>

      <!-- T9: 3D 透视空间翻面 -->
      <div style="position:absolute;inset:0;background:#F4F6FA;${segVis(8)}">
        <div style="position:absolute;inset:0;transform-origin:50% 50%;${t9.outStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="340" y="250" width="1240" height="560" rx="40" fill="#FEE2E2" stroke="#DC2626" stroke-width="8" />
            <text x="960" y="470" text-anchor="middle" fill="#991B1B" font-size="32" font-weight="800">顾客表面抱怨</text>
            <text x="960" y="585" text-anchor="middle" fill="#7F1D1D" font-size="88" font-weight="900">❌ 顾客表面狠话</text>
          </svg>
        </div>
        <div style="position:absolute;inset:0;transform-origin:50% 50%;${t9.inStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="340" y="250" width="1240" height="560" rx="40" fill="#DCFCE7" stroke="#16A34A" stroke-width="8" />
            <text x="960" y="470" text-anchor="middle" fill="#166534" font-size="32" font-weight="800" letter-spacing="4">3D 翻面 · 真实需求</text>
            <text x="960" y="585" text-anchor="middle" fill="#14532D" font-size="88" font-weight="900">✓ 一秒翻面见真需求</text>
          </svg>
        </div>
      </div>

      <!-- T10: 百叶窗多条切片交错 -->
      <div style="position:absolute;inset:0;background:#F8FAFC;${segVis(9)}">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <rect x="260" y="280" width="1400" height="490" rx="32" fill="#E2E8F0" />
          <text x="960" y="555" text-anchor="middle" fill="#475569" font-size="76" font-weight="900">旧模块 · 传统陈列</text>
        </svg>
        <div style="position:absolute;inset:0;background:#E0F2FE;${t10Style}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="260" y="280" width="1400" height="490" rx="32" fill="#0369A1" />
            <text x="960" y="478" text-anchor="middle" fill="#BAE6FD" font-size="30" font-weight="800" letter-spacing="6">五道百叶切片</text>
            <text x="960" y="592" text-anchor="middle" fill="#FFFFFF" font-size="92" font-weight="900">建筑百叶切片切场</text>
          </svg>
        </div>
      </div>

      <!-- T11: 电影级极速甩镜 -->
      <div style="position:absolute;inset:0;background:#FFF7ED;${segVis(10)}">
        <div style="position:absolute;inset:0;background:#F1F5F9;${t11.outStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <text x="960" y="565" text-anchor="middle" fill="#334155" font-size="96" font-weight="900">拖沓冗长旧流程 →</text>
          </svg>
        </div>
        <div style="position:absolute;inset:0;background:#FFF7ED;${t11.inStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="300" y="310" width="1320" height="430" rx="36" fill="#FFFFFF" stroke="#EA580C" stroke-width="8" />
            <text x="960" y="472" text-anchor="middle" fill="#C2410C" font-size="30" font-weight="800" letter-spacing="6">电影动感甩镜</text>
            <text x="960" y="590" text-anchor="middle" fill="#0F172A" font-size="96" font-weight="900">极速甩镜 · 高燃切入</text>
          </svg>
        </div>
      </div>

      <!-- T12: 苹果风视差叠层覆盖 -->
      <div style="position:absolute;inset:0;background:#E2E8F0;${segVis(11)}">
        <div style="position:absolute;inset:0;background:#F8FAFC;transform-origin:50% 50%;${t12.outStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="240" y="190" width="1440" height="660" rx="40" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="5" />
            <text x="960" y="340" text-anchor="middle" fill="#64748B" font-size="62" font-weight="900">底层旧幕 · 微缩后退沉底</text>
          </svg>
        </div>
        <div style="position:absolute;inset:0;background:#FFFFFF;${t12.inStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="0" y="0" width="1920" height="14" fill="#111827" />
            <text x="960" y="475" text-anchor="middle" fill="#475569" font-size="30" font-weight="800" letter-spacing="6">视差叠层覆盖</text>
            <text x="960" y="598" text-anchor="middle" fill="#0F172A" font-size="98" font-weight="900">视差叠层 · 丝滑上推覆盖</text>
          </svg>
        </div>
      </div>

      <!-- 顶部居中极简模态胶囊（完全避让右上 Logo） -->
      <div style="position:absolute;left:50%;top:42px;transform:translateX(-50%);display:inline-flex;align-items:center;gap:14px;padding:12px 28px;border-radius:999px;background:rgba(255,255,255,0.96);border:2px solid ${cur.accent};box-shadow:0 8px 24px rgba(15,23,42,0.08);">
        <span style="width:14px;height:14px;border-radius:999px;background:${cur.accent};display:inline-block;"></span>
        <span style="font-size:24px;font-weight:900;color:#0F172A;line-height:1.38;">${cur.name}</span>
        <span style="font-size:20px;font-weight:700;color:#64748B;line-height:1.38;">MC.${cur.fn}</span>
      </div>
    </div>
  `;
});
