// T_gallery_6modes.js — 独立 6 模态物理转场样板库（T1–T6）
// 彻底打破“千篇一律顶栏+水平横移”：一屏逐一实演 6 种确定性物理转场原语
//   T1 (0..4s)   : MC.transitionIrisExpand   — 圆形光圈径向扩张
//   T2 (4..8s)   : MC.transitionMatchZoom    — Z 轴穿镜纵深穿梭
//   T3 (8..12s)  : MC.transitionShapeMorph   — 几何体原地无缝匹配形变
//   T4 (12..16s) : MC.transitionColorWipe    — 16° 斜向高反差色块推挤切屏
//   T5 (16..20s) : MC.transitionRackHandover — 景深虚实拉焦接力
//   T6 (20..24s) : WM.cameraRig + Vertical   — 纵向连续摄影机滑移（非水平横移）
registerScene('T_GALLERY', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
  const WM = window.WebMotion;
  const sT = st.sceneT;
  const dur = Math.max(1, st.sceneDur || 24.0);
  const clamp01 = MC.clamp01;
  const easeOut = MC.easeOutCubic;
  const easeIO = MC.easeInOutCubic;

  const modeIdx = Math.min(5, Math.floor(sT / 4.0));
  const modeMeta = [
    { id: 'T1', name: 'T1 · 圆形光圈扩张', fn: 'MC.transitionIrisExpand', accent: '#D63A2F' },
    { id: 'T2', name: 'T2 · Z 轴穿镜推拉', fn: 'MC.transitionMatchZoom',  accent: '#0284C7' },
    { id: 'T3', name: 'T3 · 几何匹配形变', fn: 'MC.transitionShapeMorph', accent: '#7C3AED' },
    { id: 'T4', name: 'T4 · 斜向色块推挤', fn: 'MC.transitionColorWipe',  accent: '#059669' },
    { id: 'T5', name: 'T5 · 景深拉焦接力', fn: 'MC.transitionRackHandover', accent: '#D97706' },
    { id: 'T6', name: 'T6 · 纵向连续运镜', fn: 'WM.cameraRig (Vertical)', accent: '#E11D48' },
  ];
  const curMode = modeMeta[modeIdx];

  // ---------------- T1 (0.0..4.0s): 圆形光圈扩张 ----------------
  const t1IrisP = clamp01((sT - 0.85) / 1.75);
  const t1IrisStyle = MC.transitionIrisExpand(t1IrisP, 50, 50, 115);
  const t1DotScale = (1 + 0.16 * Math.sin(clamp01(sT / 0.85) * Math.PI)).toFixed(3);
  const seg1Vis = sT < 4.0 ? 1 : 0;

  // ---------------- T2 (4.0..8.0s): Z 轴穿镜推拉 ----------------
  const t2ZoomP = clamp01((sT - 4.75) / 1.95);
  const t2Zoom = MC.transitionMatchZoom(t2ZoomP, { outMaxScale: 2.9, inStartScale: 0.44 });
  const seg2Vis = sT >= 4.0 && sT < 8.0 ? 1 : 0;

  // ---------------- T3 (8.0..12.0s): 几何匹配形变 ----------------
  const t3MorphP = clamp01((sT - 8.55) / 1.75);
  const box = MC.transitionShapeMorph(
    t3MorphP,
    { x: 750, y: 310, w: 420, h: 420, rx: 48, rot: -10, scale: 1 },
    { x: 350, y: 415, w: 1220, h: 210, rx: 105, rot: 0, scale: 1 }
  );
  // 节点在形变过半即弹性浮现，绝不出现空白空框
  const t3NodesP = easeOut(clamp01((t3MorphP - 0.32) / 0.55));
  const seg3Vis = sT >= 8.0 && sT < 12.0 ? 1 : 0;

  // ---------------- T4 (12.0..16.0s): 斜向色块推挤切屏 ----------------
  const t4WipeP = clamp01((sT - 12.55) / 1.75);
  const t4WipeStyle = MC.transitionColorWipe(t4WipeP, 'diagonal', 16);
  // 揭幕层文字直接满不透明度就位，斜向幕布划过即露出锐利深墨翡翠大字
  const seg4Vis = sT >= 12.0 && sT < 16.0 ? 1 : 0;

  // ---------------- T5 (16.0..20.0s): 景深拉焦接力 ----------------
  const t5RackP = clamp01((sT - 16.45) / 1.85);
  const t5Rack = MC.transitionRackHandover(t5RackP, 16);
  const seg5Vis = sT >= 16.0 && sT < 20.0 ? 1 : 0;

  // ---------------- T6 (20.0..24.0s): 纵向连续摄影机滑移 ----------------
  const seg6Vis = sT >= 20.0 ? 1 : 0;
  const t6Local = Math.max(0, sT - 20.0);
  const t6PanP = easeIO(clamp01((t6Local - 0.45) / 1.75));
  const panY = (700 * t6PanP).toFixed(1); // SVG viewBox 纵移 0 -> 700，杜绝容器高度超 1080px
  const t6LineP = easeIO(clamp01((t6Local - 0.25) / 1.80));
  const t6LineStyle = MC.pathFlowStyle(t6LineP, 850, '#E11D48');
  const camKeyframes = [
    { at: 0.00, x: 960, y: 510, zoom: 1.00, dur: 0.05 },
    { at: 0.45, x: 960, y: 510, zoom: 1.025, dur: 1.75, ease: 'appleInOut' },
    { at: 2.35, x: 960, y: 510, zoom: 1.00, dur: 0.90, ease: 'easeOut' },
  ];
  const outroP = clamp01((sT - (dur - 0.65)) / 0.55);
  const outroStyle = MC.outroClearStyle(outroP, -18);

  const t6WorldHtml = `
    <div style="position:absolute;left:0;top:0;width:1920px;height:1020px;background:#F8FAFC;overflow:hidden;">
      <svg class="vla-mechanism-svg" width="1920" height="1020" viewBox="0 ${panY} 1920 1020" style="position:absolute;left:0;top:0;width:1920px;height:1020px;">
        <!-- 贯通上下两幕的纵向红轴 -->
        <line x1="960" y1="530" x2="960" y2="1190" stroke="#E2E8F0" stroke-width="6" stroke-dasharray="12 10" />
        <line x1="960" y1="530" x2="960" y2="1190" stroke="#E11D48" stroke-width="7" stroke-linecap="round" style="${t6LineStyle}" />
        <!-- 上半幕：起点节点（避让顶部胶囊） -->
        <circle cx="960" cy="480" r="142" fill="#FFF1F2" stroke="#E11D48" stroke-width="6" />
        <text x="960" y="466" text-anchor="middle" fill="#881337" font-size="28" font-weight="800">STAGE A</text>
        <text x="960" y="516" text-anchor="middle" fill="#0F172A" font-size="44" font-weight="900">门店首问</text>
        <!-- 中段连线提示 -->
        <rect x="808" y="810" width="304" height="62" rx="31" fill="#E11D48" />
        <text x="960" y="850" text-anchor="middle" fill="#FFFFFF" font-size="26" font-weight="900">↓ 纵向摄影机滑移</text>
        <!-- 下半幕：闭环节点（纵移到位后完全居中于 y=510 处，避让底部字幕） -->
        <circle cx="960" cy="1210" r="160" fill="#ECFDF5" stroke="#059669" stroke-width="7" />
        <text x="960" y="1192" text-anchor="middle" fill="#065F46" font-size="28" font-weight="800">STAGE B</text>
        <text x="960" y="1248" text-anchor="middle" fill="#0F172A" font-size="46" font-weight="900">信任复购闭环</text>
      </svg>
    </div>
  `;

  return `
    <div class="vla-mechanism-stage" data-mechanism-node="transition-gallery" data-state="${curMode.id}" style="position:fixed;inset:0;width:1920px;height:1080px;background:#F4F6FA;overflow:hidden;${outroStyle}">

      <!-- ==================== T1: 圆形光圈扩张 (0..4s) ==================== -->
      <div style="position:absolute;inset:0;opacity:${seg1Vis};pointer-events:none;background:#F8FAFC;">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <g transform="translate(960, 540) scale(${t1DotScale})">
            <circle cx="0" cy="0" r="118" fill="#D63A2F" />
            <circle cx="0" cy="0" r="154" fill="none" stroke="#FCA5A5" stroke-width="4" stroke-dasharray="10 10" />
            <text x="0" y="14" text-anchor="middle" fill="#FFFFFF" font-size="38" font-weight="900">核心焦点</text>
          </g>
        </svg>
        <div style="position:absolute;inset:0;background:#E0F2FE;${t1IrisStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <circle cx="960" cy="540" r="340" fill="none" stroke="#0284C7" stroke-width="5" stroke-dasharray="14 12" opacity="0.55" />
            <circle cx="960" cy="540" r="235" fill="#FFFFFF" stroke="#0284C7" stroke-width="8" />
            <text x="960" y="520" text-anchor="middle" fill="#0369A1" font-size="28" font-weight="800" letter-spacing="3">IRIS EXPAND</text>
            <text x="960" y="582" text-anchor="middle" fill="#0F172A" font-size="56" font-weight="900">由点破面展开</text>
          </svg>
        </div>
      </div>

      <!-- ==================== T2: Z 轴穿镜推拉 (4..8s) ==================== -->
      <div style="position:absolute;inset:0;opacity:${seg2Vis};pointer-events:none;background:#FFFBEB;">
        <div style="position:absolute;inset:0;background:#E0F2FE;transform-origin:50% 50%;${t2Zoom.outStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <circle cx="960" cy="540" r="340" fill="none" stroke="#0284C7" stroke-width="10" />
            <circle cx="960" cy="540" r="220" fill="#FFFFFF" stroke="#0284C7" stroke-width="8" />
            <text x="960" y="558" text-anchor="middle" fill="#0369A1" font-size="44" font-weight="900">穿入内核</text>
          </svg>
        </div>
        <div style="position:absolute;inset:0;transform-origin:50% 50%;${t2Zoom.inStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="480" y="290" width="960" height="500" rx="44" fill="#FFFFFF" stroke="#F59E0B" stroke-width="7" />
            <text x="960" y="485" text-anchor="middle" fill="#B45309" font-size="30" font-weight="800" letter-spacing="4">MATCH ZOOM TUNNEL</text>
            <text x="960" y="575" text-anchor="middle" fill="#0F172A" font-size="68" font-weight="900">纵深穿梭进入新空间</text>
          </svg>
        </div>
      </div>

      <!-- ==================== T3: 几何匹配形变 (8..12s) ==================== -->
      <div style="position:absolute;inset:0;opacity:${seg3Vis};pointer-events:none;background:#F4F6FA;">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <g transform="rotate(${box.rot.toFixed(2)}, ${(box.x + box.w / 2).toFixed(1)}, ${(box.y + box.h / 2).toFixed(1)})">
            <rect x="${box.x.toFixed(1)}" y="${box.y.toFixed(1)}" width="${box.w.toFixed(1)}" height="${box.h.toFixed(1)}" rx="${box.rx.toFixed(1)}" fill="#FFFFFF" stroke="#7C3AED" stroke-width="8" />
          </g>
          <g opacity="${(1 - clamp01(t3MorphP * 1.9)).toFixed(3)}">
            <text x="960" y="505" text-anchor="middle" fill="#6D28D9" font-size="30" font-weight="800">SHAPE MORPH</text>
            <text x="960" y="566" text-anchor="middle" fill="#0F172A" font-size="52" font-weight="900">单一概念</text>
          </g>
          <g opacity="${t3NodesP.toFixed(3)}">
            <circle cx="${(960 - 400 * t3NodesP).toFixed(1)}" cy="520" r="56" fill="#7C3AED" />
            <text x="${(960 - 400 * t3NodesP).toFixed(1)}" y="532" text-anchor="middle" fill="#FFFFFF" font-size="32" font-weight="900">听清</text>
            <line x1="${(960 - 325 * t3NodesP).toFixed(1)}" y1="520" x2="${(960 - 75 * t3NodesP).toFixed(1)}" y2="520" stroke="#C4B5FD" stroke-width="6" />
            <circle cx="960" cy="520" r="56" fill="#7C3AED" />
            <text x="960" y="532" text-anchor="middle" fill="#FFFFFF" font-size="32" font-weight="900">演示</text>
            <line x1="${(960 + 75 * t3NodesP).toFixed(1)}" y1="520" x2="${(960 + 325 * t3NodesP).toFixed(1)}" y2="520" stroke="#C4B5FD" stroke-width="6" />
            <circle cx="${(960 + 400 * t3NodesP).toFixed(1)}" cy="520" r="56" fill="#7C3AED" />
            <text x="${(960 + 400 * t3NodesP).toFixed(1)}" y="532" text-anchor="middle" fill="#FFFFFF" font-size="32" font-weight="900">促单</text>
          </g>
        </svg>
      </div>

      <!-- ==================== T4: 斜向色块推挤切屏 (12..16s) ==================== -->
      <div style="position:absolute;inset:0;opacity:${seg4Vis};pointer-events:none;background:#F4F6FA;">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <rect x="350" y="415" width="1220" height="210" rx="105" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="6" />
          <text x="960" y="536" text-anchor="middle" fill="#64748B" font-size="44" font-weight="800">原节奏 · 静态步骤陈列</text>
        </svg>
        <div style="position:absolute;inset:0;background:#ECFDF5;${t4WipeStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="0" y="0" width="44" height="1080" fill="#059669" />
            <text x="960" y="440" text-anchor="middle" fill="#047857" font-size="32" font-weight="800" letter-spacing="6">DIAGONAL COLOR WIPE</text>
            <text x="960" y="585" text-anchor="middle" fill="#064E3B" font-size="126" font-weight="900">斜向切屏 · 破局</text>
            <text x="960" y="675" text-anchor="middle" fill="#059669" font-size="36" font-weight="800">一刀切出高燃章节与情绪拐点</text>
          </svg>
        </div>
      </div>

      <!-- ==================== T5: 景深拉焦接力 (16..20s) ==================== -->
      <div style="position:absolute;inset:0;opacity:${seg5Vis};pointer-events:none;background:#F8FAFC;">
        <!-- 背景层：旧主体保留微弱轮廓失焦退居后景 -->
        <div style="position:absolute;inset:0;transform-origin:50% 50%;${t5Rack.outStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="260" y="210" width="1400" height="620" rx="48" fill="#E2E8F0" />
            <text x="960" y="340" text-anchor="middle" fill="#475569" font-size="72" font-weight="900">前序旧焦点失焦退后</text>
          </svg>
        </div>
        <!-- 前景层：新焦点锐利合焦 -->
        <div style="position:absolute;inset:0;transform-origin:50% 50%;${t5Rack.inStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <rect x="440" y="340" width="1040" height="390" rx="36" fill="#FFFBEB" stroke="#D97706" stroke-width="7" />
            <text x="960" y="455" text-anchor="middle" fill="#B45309" font-size="30" font-weight="800" letter-spacing="5">RACK FOCUS HANDOVER</text>
            <text x="960" y="575" text-anchor="middle" fill="#0F172A" font-size="84" font-weight="900">新焦点锐利合焦</text>
            <text x="960" y="655" text-anchor="middle" fill="#92400E" font-size="30" font-weight="700">适合实景与机制间的电影感柔和交接</text>
          </svg>
        </div>
      </div>

      <!-- ==================== T6: 纵向连续摄影机滑移 (20..24s) ==================== -->
      <div style="position:absolute;inset:0;opacity:${seg6Vis};pointer-events:none;overflow:hidden;">
        ${WM.cameraRig(camKeyframes, t6Local, t6WorldHtml, {
          viewW: 1920,
          viewH: 1080,
          worldW: 1920,
          worldH: 1020,
          clip: true,
        })}
      </div>

      <!-- 顶部居中极简模态胶囊（无左顶栏、完全避让右上角 Logo 安全区） -->
      <div style="position:absolute;left:50%;top:42px;transform:translateX(-50%);display:inline-flex;align-items:center;gap:14px;padding:12px 28px;border-radius:999px;background:rgba(255,255,255,0.95);border:2px solid ${curMode.accent};box-shadow:0 8px 24px rgba(15,23,42,0.08);">
        <span style="width:14px;height:14px;border-radius:999px;background:${curMode.accent};display:inline-block;"></span>
        <span style="font-size:24px;font-weight:900;color:#0F172A;line-height:1.38;">${curMode.name}</span>
        <span style="font-size:20px;font-weight:700;color:#64748B;line-height:1.38;">${curMode.fn}</span>
      </div>
    </div>
  `;
});
