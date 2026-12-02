/* Lightweight reusable HTML5 Canvas visual-metaphor primitives for 1-Beat-1-Visual rendering.
 * Keeps screen text minimal and renders concrete action metaphors instead of PPT card walls.
 */
(function (global) {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
  const easeInOut = t => { const u = clamp(t); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  const easeOutExpo = t => { const u = clamp(t); return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u); };
  const easeOutQuint = t => 1 - Math.pow(1 - clamp(t), 5);
  const easeInOutQuart = t => { const u = clamp(t); return u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2; };
  const easeOutBack = (t, s = 1.65) => { const u = clamp(t) - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
  const spring = (sec, dur = 0.36, bounce = 0.22) => {
    const u = clamp(sec / Math.max(0.05, dur));
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    const freq = Math.PI * (1.25 + bounce * 2.2);
    return 1 - Math.exp(-7.2 * u) * Math.cos(freq * u);
  };
  const win = (sec, startSec, durSec) => clamp((sec - startSec) / Math.max(0.01, durSec));
  const lerp = (a, b, t) => a + (b - a) * t;

  function roundRect(ctx, x, y, w, h, r, fill, stroke, lw = 2, shadow = false) {
    ctx.save();
    if (shadow) {
      ctx.shadowColor = 'rgba(20, 30, 52, 0.10)';
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 10;
    }
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.restore();
    if (stroke) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawDocumentSheet(ctx, cx, cy, w, h, progress, pal, opts = {}) {
    const u = easeOut(progress);
    const fold = opts.foldSize ?? 34;
    ctx.save();
    ctx.translate(cx, cy + (1 - u) * 50);
    ctx.scale(0.92 + 0.08 * u, 0.92 + 0.08 * u);
    ctx.globalAlpha = u;
    ctx.shadowColor = 'rgba(20, 30, 52, 0.12)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    const x = -w / 2, y = -h / 2;
    ctx.beginPath();
    ctx.moveTo(x + 14, y);
    ctx.lineTo(x + w - fold, y);
    ctx.lineTo(x + w, y + fold);
    ctx.lineTo(x + w, y + h - 14);
    ctx.quadraticCurveTo(x + w, y + h, x + w - 14, y + h);
    ctx.lineTo(x + 14, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - 14);
    ctx.lineTo(x, y + 14);
    ctx.quadraticCurveTo(x, y, x + 14, y);
    ctx.closePath();
    ctx.fillStyle = opts.fill || '#FFFFFF';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = opts.stroke || pal.stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Fold corner
    ctx.beginPath();
    ctx.moveTo(x + w - fold, y);
    ctx.lineTo(x + w - fold, y + fold);
    ctx.lineTo(x + w, y + fold);
    ctx.closePath();
    ctx.fillStyle = pal.soft;
    ctx.fill();
    ctx.stroke();

    // Abstract content bars + optional highlight sweep
    const rows = opts.rows ?? 5;
    const hlRow = opts.highlightRow ?? -1;
    const hlProg = clamp(opts.highlightProgress ?? 0);
    for (let i = 0; i < rows; i++) {
      const ry = y + 48 + i * ((h - 84) / rows);
      const rw = (w - 64) * (i === rows - 1 ? 0.62 : 0.85 - (i % 2) * 0.14);
      if (i === hlRow && hlProg > 0) {
        ctx.fillStyle = opts.highlightColor || '#FFE58F';
        ctx.fillRect(x + 28, ry - 6, rw * easeOut(hlProg), 26);
      }
      ctx.fillStyle = i === 0 ? pal.accent : (i === hlRow ? pal.ink : '#D6DCE8');
      ctx.beginPath();
      ctx.roundRect(x + 32, ry, rw, i === 0 ? 16 : 12, 6);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStrikeThrough(ctx, x1, y1, x2, y2, progress, color = '#D9303E', lw = 7) {
    const u = easeOut(progress);
    if (u <= 0) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(lerp(x1, x2, u), lerp(y1, y2, u));
    ctx.stroke();
    ctx.restore();
  }

  function draw3DWireCube(ctx, cx, cy, size, yaw, pitch, pal) {
    const s = size * 0.5;
    const verts = [
      [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
      [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s],
    ];
    const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    const cpit = Math.cos(pitch), spit = Math.sin(pitch);
    const proj = verts.map(([vx, vy, vz]) => {
      const x1 = vx * cyaw - vz * syaw;
      const z1 = vx * syaw + vz * cyaw;
      const y2 = vy * cpit - z1 * spit;
      const z2 = vy * spit + z1 * cpit;
      const k = 620 / (620 - z2);
      return [cx + x1 * k, cy + y2 * k, z2];
    });
    const faces = [
      { idx: [0, 1, 2, 3], col: pal.soft },
      { idx: [4, 5, 6, 7], col: '#FFFFFF' },
      { idx: [0, 1, 5, 4], col: pal.surface },
      { idx: [2, 3, 7, 6], col: pal.canvas },
      { idx: [1, 2, 6, 5], col: '#E8EEF8' },
      { idx: [0, 3, 7, 4], col: '#F6ECE9' },
    ];
    faces.sort((a, b) => {
      const za = a.idx.reduce((acc, i) => acc + proj[i][2], 0);
      const zb = b.idx.reduce((acc, i) => acc + proj[i][2], 0);
      return za - zb;
    });
    ctx.save();
    faces.forEach(f => {
      ctx.beginPath();
      f.idx.forEach((vi, k) => (k === 0 ? ctx.moveTo(proj[vi][0], proj[vi][1]) : ctx.lineTo(proj[vi][0], proj[vi][1])));
      ctx.closePath();
      ctx.fillStyle = f.col;
      ctx.globalAlpha = 0.86;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawAudioEnvelopeBars(ctx, cx, cy, count, width, maxH, color, phase, energy) {
    const gap = width / count;
    const bw = Math.max(8, gap * 0.58);
    const x0 = cx - width / 2;
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const norm = Math.abs(Math.sin(phase * 1.4 + i * 0.85) * 0.55 + Math.cos(phase * 2.3 - i * 0.45) * 0.45);
      const h = 10 + norm * maxH * clamp(energy, 0.1, 1);
      ctx.beginPath();
      ctx.roundRect(x0 + i * gap, cy - h / 2, bw, h, bw / 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCleanCaption(ctx, text, y = 996) {
    const cleanTxt = String(text || '')
      .replace(/[，。！？；：、“”""''(),.!?;:\-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanTxt) return;
    ctx.save();
    ctx.font = '900 36px CourseHeavy, CourseHan, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(18, 24, 38, 0.92)';
    ctx.lineWidth = 9;
    ctx.strokeText(cleanTxt, 960, y);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(cleanTxt, 960, y);
    ctx.restore();
  }

  function withCamera(ctx, cam, drawFn) {
    const cx = cam?.x || 0;
    const cy = cam?.y || 0;
    const zoom = cam?.zoom || 1;
    const rot = cam?.rot || 0;
    ctx.save();
    ctx.translate(960, 540);
    if (rot) ctx.rotate(rot);
    if (zoom !== 1) ctx.scale(zoom, zoom);
    ctx.translate(-960 - cx, -540 - cy);
    drawFn();
    ctx.restore();
  }

  function drawStudioBackdrop(ctx, pal, cam = {}, opts = {}) {
    ctx.fillStyle = pal.canvas;
    ctx.fillRect(0, 0, 1920, 1080);

    const px = -(cam.x || 0) * 0.25;
    const py = -(cam.y || 0) * 0.25;

    // Soft ambient radial glow (gives depth without dark clutter)
    ctx.save();
    const g1 = ctx.createRadialGradient(1560 + px * 0.6, 220 + py * 0.6, 40, 1560 + px * 0.6, 220 + py * 0.6, 680);
    g1.addColorStop(0, pal.soft);
    g1.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, 1920, 1080);

    const g2 = ctx.createRadialGradient(320 + px * 0.4, 880 + py * 0.4, 30, 320 + px * 0.4, 880 + py * 0.4, 560);
    g2.addColorStop(0, pal.soft);
    g2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.48;
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.restore();

    // Subtle parallax architectural dot grid
    if (opts.grid !== false) {
      const step = opts.gridStep || 64;
      const ox = ((px % step) + step) % step;
      const oy = ((py % step) + step) % step;
      ctx.save();
      ctx.fillStyle = pal.stroke;
      ctx.globalAlpha = opts.gridAlpha ?? 0.42;
      for (let gx = ox; gx < 1920; gx += step) {
        for (let gy = oy; gy < 1080; gy += step) {
          ctx.fillRect(gx - 1.5, gy - 1.5, 3, 3);
        }
      }
      ctx.restore();
    }
  }

  function drawFocusBrackets(ctx, x, y, w, h, color, size = 26, lw = 4, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    // TL
    ctx.moveTo(x, y + size); ctx.lineTo(x, y); ctx.lineTo(x + size, y);
    // TR
    ctx.moveTo(x + w - size, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + size);
    // BL
    ctx.moveTo(x, y + h - size); ctx.lineTo(x, y + h); ctx.lineTo(x + size, y + h);
    // BR
    ctx.moveTo(x + w - size, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - size);
    ctx.stroke();
    ctx.restore();
  }

  function drawSpeedLines(ctx, progress, dir = -1, color = '#D9303E', count = 9) {
    if (typeof progress !== 'number' || !Number.isFinite(progress) || progress > 2 || progress < -1) {
      throw new Error(
        `VisualMetaphors.drawSpeedLines: progress must be a normalized number in [0, 1] (got ${progress}). Signature: drawSpeedLines(ctx, progress, dir, color, count)`
      );
    }
    const p = clamp(progress);
    if (p <= 0 || p >= 1) return;
    const alpha = Math.sin(p * Math.PI) * 0.55;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.globalAlpha = alpha;
    for (let i = 0; i < count; i++) {
      const y = 170 + i * 86 + ((i * 37) % 30);
      const len = 180 + (i % 3) * 140;
      const base = lerp(dir < 0 ? 1850 : 70, dir < 0 ? 80 : 1850, easeOutExpo(p));
      const x1 = base + ((i * 173) % 240 - 120);
      ctx.lineWidth = 3 + (i % 3) * 2;
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x1 - dir * len, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRipple(ctx, cx, cy, r0, r1, progress, color, lw = 6) {
    const p = clamp(progress);
    if (p <= 0 || p >= 1) return;
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.85;
    ctx.beginPath();
    ctx.arc(cx, cy, lerp(r0, r1, easeOutExpo(p)), 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, lw * (1 - p * 0.7));
    ctx.stroke();
    ctx.restore();
  }

  function drawStampBadge(ctx, cx, cy, text, bg, fg, progress, angle = -0.07, fontSize = 24) {
    const p = clamp(progress);
    if (p <= 0) return;
    const s = lerp(1.55, 1.0, easeOutBack(p, 1.8));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(s, s);
    ctx.globalAlpha = clamp(p * 3.5);
    ctx.font = `900 ${fontSize}px CourseHeavy, CourseHan, sans-serif`;
    const tw = ctx.measureText(text).width;
    const w = tw + 44, h = fontSize + 24;
    roundRect(ctx, -w / 2, -h / 2, w, h, 14, bg, fg, 3.5, true);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 1);
    ctx.restore();
  }

  function drawRetailStoreBackdrop(ctx, x, y, w, h, pal, opts = {}) {
    const floorY = opts.floorY ?? (y + h - 102);
    const parallax = opts.parallax || 0;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 30);
    ctx.clip();

    // Warm architectural wall gradient
    const wg = ctx.createLinearGradient(x, y, x, floorY);
    wg.addColorStop(0, '#FBF9F4');
    wg.addColorStop(1, '#F2ECE1');
    ctx.fillStyle = wg;
    ctx.fillRect(x, y, w, floorY - y);

    // Ceiling recessed LED light strip
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 120 + parallax * 0.2, y + 26, w - 240, 10);
    const lg = ctx.createLinearGradient(x, y + 36, x, y + 210);
    lg.addColorStop(0, 'rgba(255,255,255,0.65)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(x + 90 + parallax * 0.2, y + 36, w - 180, 174);

    // Back wall oak vertical paneling + subtle brand wall lightboxes
    ctx.strokeStyle = 'rgba(180, 162, 134, 0.26)';
    ctx.lineWidth = 2;
    for (let px = x + 80 + (parallax * 0.35); px < x + w; px += 110) {
      ctx.beginPath(); ctx.moveTo(px, y + 48); ctx.lineTo(px, floorY); ctx.stroke();
    }

    // Two clean Apple-retail-style illuminated poster frames on back wall
    const frames = [
      { fx: x + 110 + parallax * 0.4, fw: 250, fh: 185, accent: pal.soft, stripe: pal.secondary },
      { fx: x + w - 360 + parallax * 0.4, fw: 250, fh: 185, accent: '#FCEAE8', stripe: pal.accent },
    ];
    frames.forEach(fr => {
      roundRect(ctx, fr.fx, y + 84, fr.fw, fr.fh, 14, '#FFFFFF', '#DFD6C5', 2, false);
      ctx.fillStyle = fr.accent;
      ctx.fillRect(fr.fx + 14, y + 98, fr.fw - 28, fr.fh - 28);
      // Minimal abstract device silhouette inside poster
      roundRect(ctx, fr.fx + fr.fw / 2 - 28, y + 126, 56, 98, 10, '#FFFFFF', fr.stripe, 2, false);
      ctx.fillStyle = fr.stripe;
      ctx.fillRect(fr.fx + fr.fw / 2 - 14, y + 138, 28, 14);
    });

    // Midground oak display table with minimalist device stands (behind characters)
    const tableX = x + w / 2 - 250 + parallax * 0.55;
    const tableY = floorY - 142;
    // Table shadow
    ctx.fillStyle = 'rgba(120, 102, 78, 0.10)';
    ctx.beginPath(); ctx.ellipse(tableX + 250, floorY - 2, 260, 16, 0, 0, Math.PI * 2); ctx.fill();
    // Table legs
    ctx.fillStyle = '#C9B292';
    ctx.fillRect(tableX + 22, tableY + 26, 16, 116);
    ctx.fillRect(tableX + 462, tableY + 26, 16, 116);
    // Table top
    roundRect(ctx, tableX, tableY, 500, 30, 8, '#E4CFAF', '#C6AC85', 2, false);
    // Tiny angled display phones on table
    for (let i = 0; i < 4; i++) {
      const dx = tableX + 74 + i * 110;
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.roundRect(dx, tableY - 26, 22, 26, 4); ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(dx + 4, tableY - 22, 14, 16);
    }

    // Grounded floor band
    const fg = ctx.createLinearGradient(x, floorY, x, y + h);
    fg.addColorStop(0, '#E8E0D2');
    fg.addColorStop(1, '#DDD3C2');
    ctx.fillStyle = fg;
    ctx.fillRect(x, floorY, w, y + h - floorY);
    ctx.fillStyle = '#CFC3AE';
    ctx.fillRect(x, floorY, w, 4);

    ctx.restore();
    // Crisp outer stage border
    roundRect(ctx, x, y, w, h, 30, null, pal.stroke, 2.5, false);
  }

  function drawFScanOverlay(ctx, x, y, w, h, progress, pal) {
    const p = clamp(progress);
    ctx.save();
    roundRect(ctx, x, y, w, h, 24, '#FFFFFF', pal.secondary, 2.5, true);

    const pad = 34;
    const innerW = w - pad * 2;
    const topY = y + 72;
    const midY = y + 206;
    const row3Y = y + 306;
    const row4Y = y + 382;

    // 3 phase progress values for the F-shape scan
    const pTop = clamp(p / 0.36);           // Top horizontal bar of F
    const pMid = clamp((p - 0.36) / 0.34);  // Middle horizontal bar of F
    const pVert = clamp((p - 0.70) / 0.30); // Left vertical stem of F

    // Page wireframe content blocks (structured for F-pattern reading)
    // 1. Top Conclusion Bar (lights up as pTop sweeps)
    const topLit = easeOutExpo(pTop);
    roundRect(ctx, x + pad, topY, innerW, 74, 14, topLit > 0.08 ? pal.soft : '#F1F5F9', topLit > 0.08 ? pal.secondary : '#CBD5E1', 2.5, false);
    ctx.fillStyle = pal.secondary;
    ctx.font = '900 22px CourseHeavy, CourseHan, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('结论前置 · 一眼看懂核心动作', x + pad + 20, topY + 37);

    // 2. Middle Action + Red Exception Row (lights up as pMid sweeps)
    const midLit = easeOutExpo(pMid);
    roundRect(ctx, x + pad, midY, innerW * 0.56, 62, 12, midLit > 0.08 ? '#EEF6FF' : '#F8FAFC', midLit > 0.08 ? pal.secondary : '#E2E8F0', 2, false);
    ctx.fillStyle = pal.ink;
    ctx.font = '900 20px CourseHeavy, CourseHan, sans-serif';
    ctx.fillText('动作词放行首', x + pad + 18, midY + 31);

    roundRect(ctx, x + pad + innerW * 0.60, midY, innerW * 0.40, 62, 12, midLit > 0.5 ? '#FFF1F2' : '#F8FAFC', midLit > 0.5 ? pal.accent : '#E2E8F0', 2.5, false);
    ctx.fillStyle = midLit > 0.5 ? pal.accent : '#94A3B8';
    ctx.fillText('⚠ 例外标红', x + pad + innerW * 0.60 + 16, midY + 31);

    // 3. Lower left-anchored scan items (light up as pVert sweeps down)
    const lowerRows = [
      { ry: row3Y, label: '01 先核对凭证', rw: innerW * 0.46, thr: 0.25 },
      { ry: row4Y, label: '02 再操作登记', rw: innerW * 0.40, thr: 0.72 },
    ];
    lowerRows.forEach(row => {
      const active = pVert >= row.thr;
      roundRect(ctx, x + pad, row.ry, row.rw, 52, 10, active ? pal.soft : '#F8FAFC', active ? pal.accent : '#E2E8F0', 2, false);
      ctx.fillStyle = active ? pal.ink : '#94A3B8';
      ctx.font = '900 18px CourseHeavy, CourseHan, sans-serif';
      ctx.fillText(row.label, x + pad + 16, row.ry + 26);
      // Muted right filler bars showing peripheral zone
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath(); ctx.roundRect(x + pad + row.rw + 18, row.ry + 16, innerW - row.rw - 24, 18, 6); ctx.fill();
    });

    // F-Scan Eye-Tracking Trajectory & Glowing Heatmap Beam (runs cleanly along gutter & underline tracks — zero text crossing!)
    const xL = x + pad - 10;
    const xR1 = x + pad + innerW - 14;
    const xR2 = x + pad + innerW * 0.90;
    const y1 = topY + 64;
    const y2 = midY + 54;
    const y3 = row4Y + 42;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Draw accumulated translucent F-letter heat silhouette
    ctx.strokeStyle = 'rgba(217, 48, 62, 0.24)';
    ctx.lineWidth = 22;
    if (pTop > 0) {
      ctx.beginPath();
      ctx.moveTo(xL, y1);
      ctx.lineTo(lerp(xL, xR1, easeOutExpo(pTop)), y1);
      ctx.stroke();
    }
    if (pMid > 0) {
      ctx.beginPath();
      ctx.moveTo(xL, y2);
      ctx.lineTo(lerp(xL, xR2, easeOutExpo(pMid)), y2);
      ctx.stroke();
    }
    if (pVert > 0) {
      ctx.beginPath();
      ctx.moveTo(xL, y1);
      ctx.lineTo(xL, lerp(y1, y3, easeOutExpo(pVert)));
      ctx.stroke();
    }

    // Crisp core F-vector path
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 5;
    if (pTop > 0) {
      ctx.beginPath();
      ctx.moveTo(xL, y1);
      ctx.lineTo(lerp(xL, xR1, easeOutExpo(pTop)), y1);
      ctx.stroke();
    }
    if (pMid > 0) {
      ctx.beginPath();
      ctx.moveTo(xL, y2);
      ctx.lineTo(lerp(xL, xR2, easeOutExpo(pMid)), y2);
      ctx.stroke();
    }
    if (pVert > 0) {
      ctx.beginPath();
      ctx.moveTo(xL, y1);
      ctx.lineTo(xL, lerp(y1, y3, easeOutExpo(pVert)));
      ctx.stroke();
    }

    // Active eye-tracking fixation dot + radial heatmap halo
    let bx = xL, by = y1;
    if (p < 0.36) {
      bx = lerp(xL, xR1, easeOutExpo(pTop)); by = y1;
    } else if (p < 0.70) {
      bx = lerp(xL, xR2, easeOutExpo(pMid)); by = y2;
    } else {
      bx = xL; by = lerp(y1, y3, easeOutExpo(pVert));
    }

    const halo = ctx.createRadialGradient(bx, by, 4, bx, by, 38);
    halo.addColorStop(0, 'rgba(217, 48, 62, 0.72)');
    halo.addColorStop(0.5, 'rgba(251, 191, 36, 0.38)');
    halo.addColorStop(1, 'rgba(217, 48, 62, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(bx, by, 38, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Fixation anchor dots at key F-nodes
    const nodes = [
      [xL, y1, pTop > 0.02],
      [xR1, y1, pTop > 0.92],
      [xL, y2, pMid > 0.02],
      [xR2, y2, pMid > 0.92],
      [xL, y3, pVert > 0.92],
    ];
    nodes.forEach(([nx, ny, show]) => {
      if (!show) return;
      ctx.fillStyle = pal.accent;
      ctx.beginPath(); ctx.arc(nx, ny, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    });

    ctx.restore();
  }

  function draw3DPhoneProp(ctx, cx, cy, scale, yaw, pitch, t, pal, opts = {}) {
    // True 3D perspective-projected iPhone 18 Pro (Glacier Blue — 71.9 x 150.0 x 8.75 mm)
    // Uses true 3D projected rounded rectangles & 3D projected lens circles so foreshortening is 100% physically accurate at every angle!
    const W = 136 * scale;
    const H = W * (150.0 / 71.9);
    const D = W * (8.75 / 71.9);
    const hw = W / 2, hh = H / 2, hd = D / 2;
    const R = 20 * scale;

    // Glacier-Blue official palette from workbench/device_models.py
    const finish = { edge: '#b3c4dd', plate: '#9faec4', glass: '#afbed4', dark: '#6d7f99' };

    const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    const cpit = Math.cos(pitch), spit = Math.sin(pitch);

    const project = (vx, vy, vz) => {
      const x1 = vx * cyaw - vz * syaw;
      const z1 = vx * syaw + vz * cyaw;
      const y2 = vy * cpit - z1 * spit;
      const z2 = vy * spit + z1 * cpit;
      const k = 980 / (980 - z2);
      return [cx + x1 * k, cy + y2 * k, z2, k];
    };

    // Generate 2D rounded-rect perimeter points (in phone local plane)
    const roundedRectPts = (x0, y0, rw, rh, rad, segs = 5) => {
      const pts = [];
      const r = Math.min(rad, rw / 2, rh / 2);
      const corners = [
        [x0 + rw - r, y0 + r, -Math.PI / 2, 0],
        [x0 + rw - r, y0 + rh - r, 0, Math.PI / 2],
        [x0 + r, y0 + rh - r, Math.PI / 2, Math.PI],
        [x0 + r, y0 + r, Math.PI, Math.PI * 1.5],
      ];
      corners.forEach(([ccx, ccy, a0, a1]) => {
        for (let i = 0; i <= segs; i++) {
          const a = lerp(a0, a1, i / segs);
          pts.push([ccx + Math.cos(a) * r, ccy + Math.sin(a) * r]);
        }
      });
      return pts;
    };

    const drawPoly3 = (pts3, fill, stroke, lw = 2) => {
      const pts2 = pts3.map(([x, y, z]) => project(x, y, z));
      ctx.beginPath();
      pts2.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
      return pts2;
    };

    const drawCircle3 = (lx, ly, lz, rad, fill, stroke, lw = 2, segs = 22) => {
      const pts3 = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts3.push([lx + Math.cos(a) * rad, ly + Math.sin(a) * rad, lz]);
      }
      return drawPoly3(pts3, fill, stroke, lw);
    };

    // Determine which main face is visible (front normal = +Z, back normal = -Z)
    const frontNormalZ = cyaw * cpit;
    const showFront = frontNormalZ >= 0;

    ctx.save();
    // Soft grounded shadow (toggleable via opts.showShadow)
    if (opts.showShadow !== false) {
      ctx.fillStyle = 'rgba(20, 32, 58, 0.13)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + hh + 38 * scale, W * 0.92, 20 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Technical CAD orbit ring (only for hero covers / abstract metaphor stages; pass showOrbit: false for grounded use)
    if (opts.showOrbit !== false) {
      ctx.strokeStyle = pal.secondary;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.ellipse(cx, cy + 16 * scale, W * 1.48, 48 * scale, -0.10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // 1. Extruded rounded titanium side band (sorted back-to-front by quad Z)
    const perim = roundedRectPts(-hw, -hh, W, H, R, 4);
    const quads = [];
    for (let i = 0; i < perim.length; i++) {
      const [x1, y1] = perim[i];
      const [x2, y2] = perim[(i + 1) % perim.length];
      const q3 = [[x1, y1, -hd], [x2, y2, -hd], [x2, y2, hd], [x1, y1, hd]];
      const zAvg = q3.reduce((s, p) => s + project(...p)[2], 0) / 4;
      // Subtle directional metallic shading along perimeter
      const nx = (y2 - y1), ny = -(x2 - x1);
      const len = Math.hypot(nx, ny) || 1;
      const shade = 0.5 + 0.5 * ((nx / len) * 0.65 - (ny / len) * 0.35);
      quads.push({ q3, zAvg, shade });
    }
    quads.sort((a, b) => a.zAvg - b.zAvg);
    quads.forEach(q => {
      const col = q.shade > 0.65 ? '#c6d4e8' : (q.shade > 0.35 ? finish.edge : finish.dark);
      drawPoly3(q.q3, col, finish.dark, 0.9);
    });

    // Side tactile buttons (Power & Camera Control on +X edge)
    if (syaw < 0.85) {
      drawPoly3([[hw + 1, -hh * 0.44, -hd * 0.45], [hw + 1, -hh * 0.22, -hd * 0.45], [hw + 1, -hh * 0.22, hd * 0.45], [hw + 1, -hh * 0.44, hd * 0.45]], finish.dark, null, 0);
      drawPoly3([[hw + 1, hh * 0.28, -hd * 0.45], [hw + 1, hh * 0.48, -hd * 0.45], [hw + 1, hh * 0.48, hd * 0.45], [hw + 1, hh * 0.28, hd * 0.45]], '#4b5a70', null, 0);
    }

    // 2. Render visible main face (Back = iPhone 18 Pro full-width plateau + 3 lenses + Flash + LiDAR; Front = OLED + Dynamic Island)
    if (!showFront) {
      // Back outer titanium rim & frosted glacier-blue glass
      const backRim = perim.map(([x, y]) => [x, y, -hd]);
      drawPoly3(backRim, finish.plate, finish.dark, 2.2);

      const glassInset = roundedRectPts(-hw + 7 * scale, -hh + 7 * scale, W - 14 * scale, H - 14 * scale, R - 4 * scale, 4).map(([x, y]) => [x, y, -hd - 0.5]);
      drawPoly3(glassInset, finish.glass, finish.edge, 1.4);

      // Subtle Apple-style lower back matte panel
      const lowerGlass = roundedRectPts(-hw + 10 * scale, -hh + H * 0.34, W - 20 * scale, H * 0.62, 14 * scale, 3).map(([x, y]) => [x, y, -hd - 0.8]);
      drawPoly3(lowerGlass, '#b7c6db', 'rgba(255,255,255,0.45)', 1.2);

      // Iconic iPhone 18 Pro Full-Width Horizontal Camera Plateau (extruded along -Z!)
      const pX = -hw + 5 * scale, pY = -hh + 5 * scale, pW = W - 10 * scale, pH = H * 0.295;
      const pDepth = 6.5 * scale;
      const pBase = roundedRectPts(pX, pY, pW, pH, 16 * scale, 3);
      // Plateau extruded rim
      for (let i = 0; i < pBase.length; i++) {
        const [x1, y1] = pBase[i], [x2, y2] = pBase[(i + 1) % pBase.length];
        drawPoly3([[x1, y1, -hd], [x2, y2, -hd], [x2, y2, -hd - pDepth], [x1, y1, -hd - pDepth]], finish.dark, null, 0);
      }
      // Plateau top face
      const pTop = pBase.map(([x, y]) => [x, y, -hd - pDepth]);
      drawPoly3(pTop, finish.edge, finish.dark, 1.8);

      // 3 Pro Lenses (exact device_models.py triangle on left of wide plateau, truly 3D perspective-projected!)
      const sx = W / 274, sy = H / 571.6;
      const lenses = [
        [-hw + 57 * sx, -hh + 55 * sy],
        [-hw + 57 * sx, -hh + 127 * sy],
        [-hw + 132 * sx, -hh + 91 * sy],
      ];
      const lensZ = -hd - pDepth - 4.2 * scale;
      lenses.forEach(([lx, ly]) => {
        // Metallic lens cylinder wall (short extrusion)
        drawCircle3(lx, ly, -hd - pDepth - 1.5 * scale, 29 * sx, finish.dark, null, 0, 20);
        // Outer metallic ring
        drawCircle3(lx, ly, lensZ, 28 * sx, finish.edge, finish.dark, 1.5, 20);
        // Dark sapphire glass
        drawCircle3(lx, ly, lensZ - 0.5, 23 * sx, '#0a101d', '#334155', 1.2, 20);
        // Deep blue optical coating
        drawCircle3(lx, ly, lensZ - 1.0, 12.5 * sx, '#172554', null, 0, 16);
        // Specular lens glint
        drawCircle3(lx - 4 * sx, ly - 4 * sy, lensZ - 1.3, 4.2 * sx, 'rgba(191, 219, 254, 0.72)', null, 0, 10);
      });

      // Right vertical column inside wide plateau: Flash + Mic + LiDAR (truly 3D projected!)
      const colX = hw - 44 * sx;
      drawCircle3(colX, -hh + 48 * sy, -hd - pDepth - 0.8, 11 * sx, '#f3f2e8', finish.dark, 1.2, 16);
      drawCircle3(colX, -hh + 92 * sy, -hd - pDepth - 0.8, 3.2 * sx, '#1e293b', null, 0, 10);
      drawCircle3(colX, -hh + 133 * sy, -hd - pDepth - 0.8, 11 * sx, '#090d16', '#475569', 1.2, 16);
    } else {
      // Front Face: Black OLED bezel + vibrant screen + diagonal specular sweep + Dynamic Island
      const frontRim = perim.map(([x, y]) => [x, y, hd]);
      drawPoly3(frontRim, '#0d1118', finish.edge, 2.2);

      const scrPts = roundedRectPts(-hw + 6 * scale, -hh + 6 * scale, W - 12 * scale, H - 12 * scale, R - 4 * scale, 4).map(([x, y]) => [x, y, hd + 0.5]);
      const scr2 = drawPoly3(scrPts, '#0f172a', '#334155', 1.2);

      ctx.save();
      ctx.beginPath();
      scr2.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.closePath();
      ctx.clip();

      // Clean iOS 27 glacier-blue aurora gradient
      const sg = ctx.createLinearGradient(cx - W, cy - H, cx + W, cy + H);
      sg.addColorStop(0, '#1e3a8a');
      sg.addColorStop(0.5, '#3b82f6');
      sg.addColorStop(1, '#93c5fd');
      ctx.fillStyle = sg;
      ctx.fillRect(cx - W * 1.5, cy - H * 1.5, W * 3, H * 3);

      // Animated glass specular sweep
      const sweep = ((t * 0.8) % 1.8) - 0.4;
      const sx = cx + (sweep - 0.5) * W * 2.4;
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(sx, cy - H); ctx.lineTo(sx + 44 * scale, cy - H);
      ctx.lineTo(sx - 64 * scale, cy + H); ctx.lineTo(sx - 108 * scale, cy + H);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // Dynamic Island (truly 3D projected pill)
      const diPts = roundedRectPts(-22 * scale, -hh + 14 * scale, 44 * scale, 12 * scale, 6 * scale, 3).map(([x, y]) => [x, y, hd + 1.2]);
      drawPoly3(diPts, '#020617', null, 0);
    }
    ctx.restore();
  }

  function drawAmbientBackdrop(ctx, pal, cam = {}, tint = 'warm') {
    const g = ctx.createLinearGradient(0, 0, 1920, 1080);
    if (tint === 'warm') {
      g.addColorStop(0, '#FDFBF7'); g.addColorStop(0.5, '#F6F3EC'); g.addColorStop(1, '#EEF2F9');
    } else if (tint === 'contrast') {
      g.addColorStop(0, '#F3F5FA'); g.addColorStop(0.5, '#FBF8F4'); g.addColorStop(1, '#FDF2F2');
    } else {
      g.addColorStop(0, '#FBF9F5'); g.addColorStop(1, '#EBF0FA');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1920, 1080);
    const px = -(cam?.x || 0) * 0.3;
    ctx.save();
    [[340, 260, 320, 'rgba(37,76,153,0.06)'], [1560, 760, 380, 'rgba(217,138,43,0.08)'], [1420, 220, 240, 'rgba(74,127,224,0.06)']].forEach(([ox, oy, r, col]) => {
      const rg = ctx.createRadialGradient(ox + px, oy, 20, ox + px, oy, r);
      rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(ox + px, oy, r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  function drawCinematicAppleStore(ctx, pal, cam = {}, opts = {}) {
    const px = -(cam?.x || 0);
    const floorY = opts.floorY ?? 850;
    const coolMood = opts.coolMood || 0;
    const logoImg = opts.logoImg || null;

    const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY + 10);
    wallGrad.addColorStop(0, '#FBF9F4');
    wallGrad.addColorStop(0.65, '#F4EEE4');
    wallGrad.addColorStop(1, '#EBE2D4');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(-240, -120, 2400, floorY + 180);

    // Far Layer (0.22x parallax): Mall Glass Curtain Wall + Accessory Wall + Lightbox + Planter
    ctx.save();
    ctx.translate(px * 0.22, 0);
    const glassX = 1480, glassW = 540, glassY = 70, glassH = floorY - 70;
    const skyG = ctx.createLinearGradient(glassX, glassY, glassX + glassW, glassY + glassH);
    skyG.addColorStop(0, '#EAF2FB'); skyG.addColorStop(0.55, '#F5F8FC'); skyG.addColorStop(1, '#E5ECF5');
    ctx.fillStyle = skyG; ctx.fillRect(glassX, glassY, glassW, glassH);
    ctx.fillStyle = 'rgba(170, 186, 208, 0.22)';
    ctx.fillRect(glassX + 70, glassY + 40, 56, glassH - 40);
    ctx.fillRect(glassX + 270, glassY + 20, 72, glassH - 20);
    ctx.strokeStyle = '#C9D3DF'; ctx.lineWidth = 4;
    ctx.strokeRect(glassX, glassY, glassW, glassH);
    ctx.beginPath();
    ctx.moveTo(glassX + 210, glassY); ctx.lineTo(glassX + 210, glassY + glassH);
    ctx.moveTo(glassX + 420, glassY); ctx.lineTo(glassX + 420, glassY + glassH);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(glassX + 20, glassY); ctx.lineTo(glassX + 140, glassY);
    ctx.lineTo(glassX - 180, glassY + glassH); ctx.lineTo(glassX - 300, glassY + glassH);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = 'rgba(176, 156, 128, 0.22)'; ctx.lineWidth = 2;
    for (let x = -120; x < 1470; x += 92) {
      ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, floorY); ctx.stroke();
    }

    // Left MagSafe / AirPods Accessory Wall
    roundRect(ctx, 70, 175, 360, 490, 16, '#F7F3EC', '#DED5C6', 2, false);
    for (let row = 0; row < 3; row++) {
      const sy = 285 + row * 124;
      ctx.fillStyle = '#D5BC99'; ctx.fillRect(96, sy, 308, 12);
      const colors = [['#3B6FD4', '#944A18', '#526074', '#C45B4D'], ['#E5E9F0', '#2E62BC', '#D9A76A', '#3B4252'], ['#FFFFFF', '#FFFFFF', '#E9EEF6', '#F4ECE1']][row];
      colors.forEach((col, i) => {
        const ix = 114 + i * 72;
        if (row < 2) {
          roundRect(ctx, ix, sy - 64, 44, 62, 10, col, 'rgba(34,38,48,0.18)', 1.5);
          ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(ix + 22, sy - 33, 10, 0, Math.PI * 2); ctx.stroke();
        } else {
          roundRect(ctx, ix - 4, sy - 54, 52, 52, 8, col, '#CFD6E0', 1.5);
        }
      });
    }

    // Center Flagship Illuminated Lightbox
    roundRect(ctx, 520, 155, 860, 310, 18, '#FFFFFF', '#DFD6C7', 2, true);
    const lbGrad = ctx.createLinearGradient(536, 171, 1364, 449);
    lbGrad.addColorStop(0, '#EEF4FC'); lbGrad.addColorStop(0.5, '#FBF9F5'); lbGrad.addColorStop(1, '#F5EFE6');
    ctx.fillStyle = lbGrad; ctx.fillRect(536, 171, 828, 278);
    ctx.strokeStyle = 'rgba(37, 76, 153, 0.14)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(950, 310, 180, -0.4, 2.8); ctx.stroke();
    ctx.beginPath(); ctx.arc(950, 310, 120, 0.6, 3.8); ctx.stroke();
    if (logoImg && logoImg.complete && logoImg.naturalWidth) {
      const h = 54, w = h * (logoImg.naturalWidth / logoImg.naturalHeight);
      ctx.drawImage(logoImg, 950 - w / 2, 310 - h / 2, w, h);
    }

    // Ceramic Planter
    const potX = 1410, potY = floorY - 8;
    ctx.fillStyle = '#E6DFD3'; ctx.strokeStyle = '#C7BDAE'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(potX - 38, potY - 96); ctx.lineTo(potX + 38, potY - 96);
    ctx.lineTo(potX + 28, potY); ctx.lineTo(potX - 28, potY); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#736555'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(potX, potY - 96); ctx.lineTo(potX - 6, potY - 210); ctx.stroke();
    [[-26, -155, -0.5], [22, -165, 0.45], [-18, -205, -0.35], [16, -218, 0.3], [0, -238, 0]].forEach(([dx, dy, r]) => {
      ctx.save(); ctx.translate(potX + dx, potY + dy); ctx.rotate(r);
      ctx.fillStyle = '#7E8E85';
      ctx.beginPath(); ctx.ellipse(0, 0, 26, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    ctx.restore();

    // Ceiling Linear LED Cones (0.4x parallax)
    ctx.save();
    ctx.translate(px * 0.4, 0);
    [260, 860, 1460].forEach(lx => {
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(lx, 86, 360, 10);
      const cone = ctx.createLinearGradient(lx, 96, lx, 440);
      cone.addColorStop(0, 'rgba(255,255,255,0.48)'); cone.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx, 96); ctx.lineTo(lx + 360, 96); ctx.lineTo(lx + 460, 440); ctx.lineTo(lx - 100, 440);
      ctx.closePath(); ctx.fill();
    });
    ctx.restore();

    // Terrazzo Floor
    const fg = ctx.createLinearGradient(0, floorY, 0, 1080);
    fg.addColorStop(0, '#E7DFD2'); fg.addColorStop(0.5, '#DED4C4'); fg.addColorStop(1, '#D3C7B4');
    ctx.fillStyle = fg; ctx.fillRect(-240, floorY, 2400, 300);
    ctx.fillStyle = '#C9BDA9'; ctx.fillRect(-240, floorY, 2400, 4);

    // Mid Layer (0.62x parallax): Perspective Oak Experience Table
    if (opts.showTable !== false) {
      ctx.save();
      ctx.translate(px * 0.62, 0);
      const tx = opts.tableX ?? 650, tw = opts.tableW ?? 620, ty = floorY - 154;
      ctx.fillStyle = 'rgba(84, 70, 52, 0.13)';
      ctx.beginPath(); ctx.ellipse(tx + tw / 2, floorY + 2, tw * 0.54, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C7AE8B';
      ctx.fillRect(tx + 28, ty + 30, 18, floorY - (ty + 30));
      ctx.fillRect(tx + tw - 46, ty + 30, 18, floorY - (ty + 30));
      ctx.fillStyle = '#EEDCC0';
      ctx.beginPath();
      ctx.moveTo(tx + 22, ty - 16); ctx.lineTo(tx + tw - 22, ty - 16);
      ctx.lineTo(tx + tw, ty + 4); ctx.lineTo(tx, ty + 4); ctx.closePath(); ctx.fill();
      roundRect(ctx, tx, ty, tw, 32, 6, '#DFC6A1', '#BFA37B', 2, false);
      const count = Math.max(2, Math.floor((tw - 100) / 140));
      for (let i = 0; i < count; i++) {
        const dx = tx + 80 + i * ((tw - 180) / Math.max(1, count - 1));
        ctx.fillStyle = '#CBD5E1'; ctx.fillRect(dx - 8, ty - 6, 36, 6);
        ctx.fillStyle = '#1E293B'; ctx.beginPath(); ctx.roundRect(dx, ty - 42, 24, 36, 4); ctx.fill();
        const scr = ctx.createLinearGradient(dx, ty - 40, dx + 20, ty - 10);
        scr.addColorStop(0, '#3B82F6'); scr.addColorStop(1, '#93C5FD');
        ctx.fillStyle = scr; ctx.fillRect(dx + 3, ty - 38, 18, 28);
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(dx + 30, ty - 14, 18, 10);
      }
      ctx.restore();
    }

    if (coolMood > 0.01) {
      ctx.fillStyle = `rgba(186, 206, 236, ${0.22 * coolMood})`;
      ctx.fillRect(-240, -120, 2400, 1320);
    }
  }

  function rectOverlapArea(a, b) {
    if (!a || !b) return 0;
    const x1 = Math.max(a.x, b.x);
    const y1 = Math.max(a.y, b.y);
    const x2 = Math.min(a.x + a.w, b.x + b.w);
    const y2 = Math.min(a.y + a.h, b.y + b.h);
    return (x2 > x1 && y2 > y1) ? (x2 - x1) * (y2 - y1) : 0;
  }

  /**
   * Shift a candidate box (bubble, danmaku pill, badge) out of all exclusion rects
   * (e.g., actor headRect/bodyRect, lightbox logo) while staying within safeBounds.
   */
  function placeAvoidingActors(rect, exclusionRects = [], safeBounds = null) {
    const safe = safeBounds || { minX: 56, maxX: 1864, minY: 102, maxY: 928 };
    const pad = 12;
    const clampRect = r => ({
      x: clamp(r.x, safe.minX, Math.max(safe.minX, safe.maxX - r.w)),
      y: clamp(r.y, safe.minY, Math.max(safe.minY, safe.maxY - r.h)),
      w: r.w,
      h: r.h,
    });
    const base = clampRect(rect);
    const obs = (exclusionRects || []).filter(Boolean);
    const totalOverlap = r => obs.reduce((acc, o) => acc + rectOverlapArea(r, o), 0);
    if (totalOverlap(base) <= 0) return base;

    const candidates = [base];
    for (const o of obs) {
      candidates.push(
        clampRect({ ...base, y: o.y - base.h - pad }),
        clampRect({ ...base, x: o.x - base.w - pad }),
        clampRect({ ...base, x: o.x + o.w + pad }),
        clampRect({ ...base, y: o.y + o.h + pad }),
      );
    }
    let best = base;
    let bestScore = Infinity;
    for (const c of candidates) {
      const ov = totalOverlap(c);
      const dist = Math.hypot(c.x - base.x, c.y - base.y);
      const score = ov * 1000 + dist;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  }

  function _wrapBubbleLines(ctx, text, maxW, fontSize, fontFamily) {
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    const tokens = String(text || '').match(/[A-Za-z0-9.+%×−]+|[\u4e00-\u9fa5][，。！？；：、]?|./g) || [''];
    const lines = [];
    let cur = '';
    for (const tok of tokens) {
      if (ctx.measureText(cur + tok).width > maxW && cur) { lines.push(cur.trim()); cur = tok; }
      else cur += tok;
    }
    if (cur) lines.push(cur.trim());
    return lines;
  }

  /**
   * Collision-safe speaker bubble anchored to CourseActorsCute.getActorBounds() output.
   * Returns final rendered rect { x, y, w, h } for DirectorStage frame auditing.
   */
  function drawSmartSpeakerBubble(ctx, actorBounds, text, opts = {}) {
    if (!text || !actorBounds) return null;
    const p = clamp(opts.progress ?? 1);
    if (p <= 0.01) return null;
    const fontFamily = opts.font || '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
    const fontSize = opts.fontSize || 25;
    const maxW = opts.maxW || 500;
    const bg = opts.bg || '#FFFFFF';
    const border = opts.border || '#254C99';
    const fg = opts.fg || '#1E232E';
    const s = lerp(0.86, 1, easeOutBack(p, 1.4));

    ctx.save();
    const lines = _wrapBubbleLines(ctx, text, maxW - 48, fontSize, fontFamily);
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    const textW = Math.max(...lines.map(l => ctx.measureText(l).width));
    const bw = Math.max(180, textW + 48);
    const lh = fontSize * 1.38;
    const bh = lines.length * lh + 26;
    const speakerX = actorBounds.headX ?? actorBounds.rootX ?? 960;
    const headY = actorBounds.headY ?? (actorBounds.footY - 400);
    const safe = opts.safeBounds || { minX: opts.minX ?? 56, maxX: opts.maxX ?? 1864, minY: 102, maxY: 928 };
    const ideal = { x: speakerX - bw / 2, y: headY - bh - 26, w: bw, h: bh };
    const exclusions = (opts.exclusionRects || []).slice();
    if (actorBounds.headRect) exclusions.push(actorBounds.headRect);
    const placed = placeAvoidingActors(ideal, exclusions, safe);
    const tailX = clamp(speakerX, placed.x + 26, placed.x + placed.w - 26);

    ctx.translate(tailX, placed.y + placed.h + 12);
    ctx.scale(s, s);
    ctx.translate(-tailX, -(placed.y + placed.h + 12));
    ctx.globalAlpha = clamp(p * 3);
    roundRect(ctx, placed.x, placed.y, placed.w, placed.h, 20, bg, border, 3, true);
    ctx.beginPath();
    ctx.moveTo(tailX - 12, placed.y + placed.h - 2);
    ctx.lineTo(tailX, placed.y + placed.h + 14);
    ctx.lineTo(tailX + 12, placed.y + placed.h - 2);
    ctx.closePath();
    ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = border; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tailX - 12, placed.y + placed.h);
    ctx.lineTo(tailX, placed.y + placed.h + 14);
    ctx.lineTo(tailX + 12, placed.y + placed.h);
    ctx.stroke();
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((ln, i) => ctx.fillText(ln, placed.x + placed.w / 2, placed.y + 13 + lh * (i + 0.5)));
    ctx.restore();
    return placed;
  }

  /**
   * Segmented chapter progress bar (v8.2 standard — default style: 'inline_pill' / 方案 A 融合进度胶囊, 48px high).
   * Distinguishes completed / active (live fill by audio time `t`) / upcoming chapters cleanly without clashing with text.
   * Returns telemetry object for DirectorStage auditor.recordProgressBar().
   */
  function drawSegmentedProgressBar(ctx, segments = [], t = 0, pal = {}, opts = {}) {
    if (!Array.isArray(segments) || segments.length === 0) return null;
    const style = opts.style || 'inline_pill';
    const fontFamily = opts.font || '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
    const accent = pal.accent || '#254C99';
    const accentLight = pal.accentLight || '#4A7FE0';
    const gold = pal.gold || '#D98A2B';
    const canvasBg = pal.canvas || '#FBF9F5';
    const barH = style === 'inline_pill' ? (opts.height || 48) : (style === 'rail' ? 58 : 62);
    const barY = 1080 - barH;
    const marginX = opts.marginX ?? 48;
    const totalW = 1920 - marginX * 2;
    const gap = opts.gap ?? (segments.length >= 8 ? 10 : 12);

    // Compute proportional widths with a readable minimum width floor so short chapters never wrap/clip
    const durations = segments.map(s => Math.max(0.5, Number(s.end || 0) - Number(s.start || 0)));
    const totalDur = durations.reduce((a, b) => a + b, 0) || 1;
    const availW = totalW - gap * (segments.length - 1);
    const minW = Math.min(opts.minSegWidth ?? 136, availW / segments.length);
    let widths = durations.map(d => Math.max(minW, availW * (d / totalDur)));
    const wSum = widths.reduce((a, b) => a + b, 0) || 1;
    widths = widths.map(w => w * (availW / wSum));

    // Resolve active segment index & fractional progress from actual audio clock `t`
    let activeIdx = 0;
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      if (i === segments.length - 1) {
        if (t >= s.start) activeIdx = i;
      } else if (t >= s.start && t < s.end) {
        activeIdx = i;
        break;
      } else if (t >= s.start) {
        activeIdx = i;
      }
    }
    const actSeg = segments[activeIdx];
    const actSpan = Math.max(0.1, Number(actSeg.end || 0) - Number(actSeg.start || 0));
    const activeFrac = clamp((t - Number(actSeg.start || 0)) / actSpan);

    // Helper: hex -> rgba for harmonious tinting across any course palette
    const hexRgba = (hex, a) => {
      const h = String(hex || '#254C99').replace('#', '');
      if (h.length !== 6) return `rgba(37, 76, 153, ${a})`;
      const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    };

    ctx.save();
    ctx.fillStyle = canvasBg === '#FBF9F5' ? 'rgba(251, 249, 245, 0.96)' : canvasBg;
    ctx.fillRect(0, barY, 1920, barH);
    ctx.strokeStyle = 'rgba(200, 192, 178, 0.70)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, barY); ctx.lineTo(1920, barY); ctx.stroke();

    let cx = marginX;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const sw = widths[i];
      const label = String(seg.label || `第${i + 1}段`);
      const fontSize = sw < 145 ? 16 : 17;

      if (style === 'inline_pill') {
        const py = barY + 8, ph = barH - 16, r = ph / 2;
        if (i < activeIdx) {
          roundRect(ctx, cx, py, sw, ph, r, hexRgba(accent, 0.13), hexRgba(accent, 0.24), 1.2);
          ctx.font = `700 ${fontSize}px ${fontFamily}`;
          ctx.fillStyle = '#2E4674';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(label, cx + sw / 2, py + ph / 2 + 1);
        } else if (i === activeIdx) {
          roundRect(ctx, cx, py, sw, ph, r, '#FFFFFF', accent, 2.2);
          ctx.save();
          ctx.beginPath(); ctx.roundRect(cx + 1.5, py + 1.5, sw - 3, ph - 3, r - 1); ctx.clip();
          const fg = ctx.createLinearGradient(cx, 0, cx + sw, 0);
          fg.addColorStop(0, hexRgba(accent, 0.17));
          fg.addColorStop(1, hexRgba(accentLight, 0.30));
          ctx.fillStyle = fg;
          ctx.fillRect(cx, py, sw * activeFrac, ph);
          // Crisp bottom gradient accent edge inside capsule (never cuts through text!)
          const bg = ctx.createLinearGradient(cx, 0, cx + sw, 0);
          bg.addColorStop(0, accent); bg.addColorStop(1, gold);
          ctx.fillStyle = bg;
          ctx.fillRect(cx, py + ph - 4.5, Math.max(6, sw * activeFrac), 4.5);
          ctx.restore();
          ctx.font = `900 ${fontSize + 1}px ${fontFamily}`;
          ctx.fillStyle = accent;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(label, cx + sw / 2, py + ph / 2);
        } else {
          roundRect(ctx, cx, py, sw, ph, r, 'rgba(34, 38, 48, 0.045)', 'rgba(34, 38, 48, 0.12)', 1.2);
          ctx.font = `600 ${fontSize}px ${fontFamily}`;
          ctx.fillStyle = '#7C8394';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(label, cx + sw / 2, py + ph / 2 + 1);
        }
      } else {
        // Fallback 'rail' style (top track + bottom label)
        const ty = barY + 10, th = 7;
        if (i < activeIdx) {
          roundRect(ctx, cx, ty, sw, th, 3.5, hexRgba(accent, 0.48), null);
          ctx.font = `700 ${fontSize}px ${fontFamily}`; ctx.fillStyle = '#41506B';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(label, cx + sw / 2, barY + 39);
        } else if (i === activeIdx) {
          roundRect(ctx, cx, ty, sw, th, 3.5, hexRgba(accent, 0.12), null);
          const fw = Math.max(10, sw * activeFrac);
          const bg = ctx.createLinearGradient(cx, 0, cx + sw, 0);
          bg.addColorStop(0, accent); bg.addColorStop(1, gold);
          roundRect(ctx, cx, ty, fw, th, 3.5, bg, null);
          ctx.font = `900 ${fontSize + 1}px ${fontFamily}`; ctx.fillStyle = accent;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(label, cx + sw / 2, barY + 39);
        } else {
          roundRect(ctx, cx, ty, sw, th, 3.5, 'rgba(34, 38, 48, 0.12)', null);
          ctx.font = `600 ${fontSize}px ${fontFamily}`; ctx.fillStyle = '#8A90A0';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(label, cx + sw / 2, barY + 39);
        }
      }
      cx += sw + gap;
    }
    ctx.restore();

    return {
      mode: 'segmented',
      style,
      segment_count: segments.length,
      labels: segments.map(s => String(s.label || '')),
      activeIdx,
      activeLabel: String(actSeg.label || ''),
      activeFrac: Number(activeFrac.toFixed(4)),
      barTopY: barY,
    };
  }

  /**
   * v8.2.0 Cumulative KPI Rail: renders 1-4 parallel diagnostic scores without overwriting earlier metrics.
   * Each item: { id, label, value, tone?: 'error'|'warn'|'ok'|'accent', progress?: 0..1 }
   * Older metrics remain visible at settled contrast while the newest active metric highlights.
   */
  function drawKpiRail(ctx, items = [], pal = {}, opts = {}) {
    const visible = items.filter(it => it && (it.progress == null ? true : it.progress > 0.02));
    if (!visible.length) return { rects: [], unionRect: null, activeIdx: -1 };
    const dir = opts.dir || 'column'; // 'column' | 'row'
    const cardW = opts.cardW ?? (dir === 'row' ? 216 : 244);
    const cardH = opts.cardH ?? 92;
    const gap = opts.gap ?? 12;
    const anchorRight = opts.rightX ?? 1806;
    const startY = opts.topY ?? 164;
    const fontFamily = opts.fontFamily || 'CourseHeavy, CourseHan, sans-serif';
    const tones = {
      error:  { bg: '#FFFFFF', activeBg: '#FFF1F2', bd: pal.error || '#C4313D', val: pal.error || '#C4313D', lbl: pal.error || '#C4313D' },
      warn:   { bg: '#FFFFFF', activeBg: '#FFF7E6', bd: pal.gold || '#D48A1D', val: pal.secondary || '#8C4E12', lbl: pal.secondary || '#8C4E12' },
      ok:     { bg: '#FFFFFF', activeBg: '#EAF7F1', bd: pal.ok || '#18794E', val: pal.ok || '#18794E', lbl: pal.ok || '#18794E' },
      accent: { bg: '#FFFFFF', activeBg: pal.accent || '#254C99', bd: pal.gold || '#D48A1D', val: '#FFFFFF', lbl: '#FFE4A8', settledVal: pal.accent || '#254C99', settledLbl: pal.muted || '#5F6678' },
    };
    const activeIdx = visible.length - 1;
    const rects = [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    visible.forEach((it, idx) => {
      const p = clamp(it.progress == null ? 1 : it.progress);
      const isNewest = idx === activeIdx;
      const st = tones[it.tone || 'error'] || tones.error;
      const rx = dir === 'row'
        ? anchorRight - (visible.length - idx) * cardW - (visible.length - 1 - idx) * gap
        : anchorRight - cardW;
      const ry = dir === 'row' ? startY : startY + idx * (cardH + gap);
      const s = lerp(0.84, 1, easeOutBack(p, 1.4));
      ctx.save();
      ctx.translate(rx + cardW / 2, ry + cardH / 2);
      ctx.scale(s, s);
      ctx.globalAlpha = clamp(p * 2.5) * (isNewest ? 1 : 0.86);
      const bg = isNewest ? st.activeBg : st.bg;
      roundRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 20, bg, st.bd, isNewest ? 3.2 : 2.0, isNewest);
      ctx.font = `900 17px ${fontFamily}`;
      ctx.fillStyle = (!isNewest && st.settledLbl) ? st.settledLbl : st.lbl;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(it.label || ''), 0, -20);
      ctx.font = `900 34px ${fontFamily}`;
      ctx.fillStyle = (!isNewest && st.settledVal) ? st.settledVal : st.val;
      ctx.fillText(String(it.value || ''), 0, 18);
      ctx.restore();
      const rect = { x: rx, y: ry, w: cardW, h: cardH };
      rects.push({ id: it.id || `kpi_${idx}`, rect, label: String(it.label || ''), value: String(it.value || '') });
      minX = Math.min(minX, rx); minY = Math.min(minY, ry);
      maxX = Math.max(maxX, rx + cardW); maxY = Math.max(maxY, ry + cardH);
    });
    const unionRect = { x: minX - 8, y: minY - 8, w: maxX - minX + 16, h: maxY - minY + 16 };
    return { rects, unionRect, activeIdx };
  }

  /**
   * v8.2.0 Cumulative Event / Evidence Stack: appends sequential story beats or diagnostic points
   * top-to-bottom instead of overwriting the same coordinate slot in place.
   * Each item: { id, text, tone?: 'bad'|'good'|'warn'|'neutral', progress?: 0..1 }
   */
  function drawCumulativeStack(ctx, items = [], pal = {}, opts = {}) {
    const visible = items.filter(it => it && (it.progress == null ? true : it.progress > 0.02));
    if (!visible.length) return { rects: [], unionRect: null };
    const maxVisible = opts.maxVisible ?? 4;
    const shown = visible.slice(-maxVisible);
    const x = opts.x ?? 124;
    const startY = opts.y ?? 184;
    const maxW = opts.maxW ?? 580;
    const itemH = opts.itemH ?? 52;
    const gap = opts.gap ?? 10;
    const fontSize = opts.fontSize ?? 20;
    const fontFamily = opts.fontFamily || 'CourseHeavy, CourseHan, sans-serif';
    const styles = {
      bad:     { bg: pal.errSoft || '#FFF0F2', bd: pal.error || '#C4313D', fg: pal.error || '#C4313D', badge: '✕' },
      good:    { bg: pal.okSoft || '#EAF7F1',  bd: pal.ok || '#18794E',    fg: pal.ok || '#18794E',    badge: '✓' },
      warn:    { bg: '#FFF7E6',                bd: pal.gold || '#D48A1D',  fg: pal.secondary || '#8C4E12', badge: '!' },
      neutral: { bg: '#FFFFFF',                bd: pal.accent || '#254C99', fg: pal.ink || '#222630',  badge: '•' },
    };
    const rects = [];
    let maxRight = x;
    shown.forEach((it, idx) => {
      const p = clamp(it.progress == null ? 1 : it.progress);
      const isNewest = idx === shown.length - 1;
      const st = styles[it.tone || 'neutral'] || styles.neutral;
      const y = startY + idx * (itemH + gap);
      ctx.save();
      ctx.font = `900 ${fontSize}px ${fontFamily}`;
      const label = `${st.badge} ${String(it.text || '')}`;
      const w = Math.min(maxW, Math.max(220, ctx.measureText(label).width + 44));
      const slideX = (1 - easeOut(p)) * -22;
      ctx.globalAlpha = clamp(p * 2.5) * (isNewest ? 1.0 : 0.78);
      roundRect(ctx, x + slideX, y, w, itemH, 16, isNewest ? st.bg : '#FFFFFF', st.bd, isNewest ? 2.8 : 1.8, isNewest);
      ctx.fillStyle = st.fg;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(label, x + slideX + 20, y + itemH / 2 + 1);
      ctx.restore();
      rects.push({ id: it.id || `ev_${idx}`, rect: { x, y, w, h: itemH } });
      maxRight = Math.max(maxRight, x + w);
    });
    const totalH = shown.length * itemH + Math.max(0, shown.length - 1) * gap;
    return { rects, unionRect: { x: x - 6, y: startY - 6, w: maxRight - x + 12, h: totalH + 12 } };
  }

  /**
   * v8.2.0 Physical Handover Prop: transfers a phone or QR card along a parabolic arc between
   * two actors' live hand sockets (`fromHand` -> `toHand`), replacing unattached floating props.
   */
  function drawHandoverProp(ctx, fromHand, toHand, progress, opts = {}) {
    if (!fromHand || !toHand) return null;
    const p = clamp(progress);
    if (p <= 0.01 || p >= 0.995) return null;
    const u = easeInOut(p);
    const arcLift = opts.arcLift ?? 54;
    const cx = lerp(fromHand.x, toHand.x, u);
    const cy = lerp(fromHand.y, toHand.y, u) - Math.sin(u * Math.PI) * arcLift;
    const tilt = lerp(-0.22, 0.18, u);
    const propType = opts.type || 'phone';
    const sc = opts.scale ?? 1.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.scale(sc, sc);
    if (propType === 'phone') {
      roundRect(ctx, -10, -19, 20, 38, 5, '#334155', '#1E293B', 1.8, true);
      roundRect(ctx, -7.8, -16.8, 15.6, 33.6, 3.2, opts.screenColor || '#6AA6FF', null);
      roundRect(ctx, -3, -15, 6, 2.2, 1.1, '#1E293B', null);
    } else {
      roundRect(ctx, -14, -10, 28, 20, 4, '#FFFFFF', '#18794E', 1.8, true);
      ctx.fillStyle = '#18794E';
      ctx.fillRect(-10, -6, 8, 8);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(1, -5, 9, 2.5);
      ctx.fillRect(1, 0, 7, 2.2);
    }
    ctx.restore();
    return { x: cx - 20 * sc, y: cy - 22 * sc, w: 40 * sc, h: 44 * sc, cx, cy };
  }

  /**
   * v9.0.0 Upright Grounded Tabletop Phone: renders a strictly vertical (0 deg, never tilted)
   * phone resting squarely on a retail counter pad, returning `{ anchorPt, rect }` for
   * `VM.drawScreenInset` and `auditor.recordProp(..., { attachment: 'table', interactive: true })`.
   */
  function drawTabletopPhone(ctx, x, tableY, opts = {}) {
    const screenColor = opts.screenColor || '#4A7FE0';
    const badge = opts.badge || '';
    const accent = opts.accent || '#254C99';
    const border = opts.border || '#CFC8BA';
    const fontFamily = opts.fontFamily || 'CourseHeavy, CourseHan, sans-serif';
    const sc = opts.scale ?? 1;

    ctx.save();
    ctx.translate(x, tableY);
    ctx.scale(sc, sc);
    // Grounded aluminum counter pad
    roundRect(ctx, -36, -8, 72, 10, 5, '#CBD5E1', '#94A3B8', 1.5);
    // Strictly upright (0 deg) device resting flush on pad
    roundRect(ctx, -15, -52, 30, 48, 6, '#1E293B', '#0F172A', 2, true);
    roundRect(ctx, -12, -49, 24, 42, 4, screenColor, null);
    roundRect(ctx, -4.5, -47, 9, 2.8, 1.4, '#0F172A', null);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-9, -40, 6, 26);
    if (badge) {
      ctx.font = `700 14px ${fontFamily}`;
      const bw = Math.max(84, ctx.measureText(String(badge)).width + 20);
      roundRect(ctx, -bw / 2, 8, bw, 22, 6, '#FFFFFF', border, 1.4);
      ctx.fillStyle = accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(badge), 0, 19);
    }
    ctx.restore();

    const rect = {
      x: x - 36 * sc,
      y: tableY - 54 * sc,
      w: 72 * sc,
      h: 64 * sc,
    };
    return { anchorPt: { x, y: tableY - 36 * sc }, rect };
  }

  /**
   * v8.2.0 Anchored Screen Inset (PiP Callout): pops out from a handheld or tabletop phone
   * with a crisp leader line to display actual feature UI (camera/cinema/search/QR) only when mentioned.
   */
  function drawScreenInset(ctx, anchorPt, boxRect, opts = {}) {
    const p = clamp(opts.progress ?? 1);
    if (p <= 0.02 || !boxRect) return null;
    const u = easeOutBack(p, 1.35);
    const cx = boxRect.x + boxRect.w / 2;
    const cy = boxRect.y + boxRect.h / 2;
    const border = opts.border || '#254C99';
    const mode = opts.mode || 'camera_live';
    const fontFamily = opts.fontFamily || 'CourseHeavy, CourseHan, sans-serif';

    ctx.save();
    ctx.globalAlpha = clamp(p * 2.5);
    // Leader line from anchored phone/hand to screen inset edge
    if (anchorPt && Number.isFinite(anchorPt.x) && Number.isFinite(anchorPt.y)) {
      const targetX = clamp(anchorPt.x, boxRect.x + 24, boxRect.x + boxRect.w - 24);
      const targetY = anchorPt.y > cy ? boxRect.y + boxRect.h : boxRect.y;
      ctx.strokeStyle = border;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(anchorPt.x, anchorPt.y); ctx.lineTo(targetX, targetY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = border;
      ctx.beginPath(); ctx.arc(anchorPt.x, anchorPt.y, 5.5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.translate(cx, cy);
    ctx.scale(u, u);
    const hw = boxRect.w / 2, hh = boxRect.h / 2;
    roundRect(ctx, -hw, -hh, boxRect.w, boxRect.h, 20, '#FFFFFF', border, 3.2, true);
    // Top bar
    roundRect(ctx, -hw + 12, -hh + 12, boxRect.w - 24, 34, 12, '#F4F7FC', null);
    ctx.font = `900 18px ${fontFamily}`;
    ctx.fillStyle = border; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(String(opts.title || '真机功能演示'), -hw + 24, -hh + 29);

    // Feature UI inner canvas
    const ix = -hw + 16, iy = -hh + 56, iw = boxRect.w - 32, ih = boxRect.h - (opts.subtitle ? 96 : 72);
    if (mode === 'camera_live') {
      roundRect(ctx, ix, iy, iw, ih, 12, '#EAF4FF', '#93C5FD', 1.5);
      // 5-frame Live Photo filmstrip with golden best-frame star
      const fw = Math.min(44, (iw - 36) / 5);
      const startFx = -((fw + 6) * 5 - 6) / 2;
      for (let k = 0; k < 5; k++) {
        const isBest = k === (opts.bestFrame ?? 2);
        roundRect(ctx, startFx + k * (fw + 6), iy + ih * 0.22, fw, ih * 0.56, 8, isBest ? '#FFF7E6' : '#FFFFFF', isBest ? '#D48A1D' : '#94A3B8', isBest ? 2.6 : 1.4);
        ctx.font = `900 18px ${fontFamily}`; ctx.fillStyle = isBest ? '#D48A1D' : '#64748B'; ctx.textAlign = 'center';
        ctx.fillText(isBest ? '★' : `${k + 1}`, startFx + k * (fw + 6) + fw / 2, iy + ih * 0.52);
      }
    } else if (mode === 'video_cinema') {
      roundRect(ctx, ix, iy, iw, ih, 12, '#1E293B', '#334155', 1.5);
      ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2.2;
      ctx.strokeRect(-42, iy + ih * 0.22, 84, ih * 0.52);
      ctx.font = `900 16px ${fontFamily}`; ctx.fillStyle = '#FCD34D'; ctx.textAlign = 'center';
      ctx.fillText('电影效果 · f/2.0', 0, iy + ih * 0.86);
    } else if (mode === 'search_loading') {
      roundRect(ctx, ix, iy, iw, ih, 12, '#FFF1F2', '#FCA5A5', 1.5);
      roundRect(ctx, ix + 14, iy + 14, iw - 28, 28, 14, '#FFFFFF', '#E11D48', 1.5);
      ctx.font = `700 15px ${fontFamily}`; ctx.fillStyle = '#BE123C'; ctx.textAlign = 'left';
      ctx.fillText('🔍 现场搜索兼容参数…', ix + 26, iy + 29);
    } else if (mode === 'qr_wechat') {
      roundRect(ctx, ix, iy, iw, ih, 12, '#ECFDF5', '#34D399', 1.5);
      const qx = ix + 18, qy = iy + Math.max(8, (ih - 56) / 2), cell = 8;
      const pat = ['1110110', '1010011', '1110101', '0001010', '1011101', '0100110', '1110101'];
      ctx.fillStyle = '#065F46';
      for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (pat[r][c] === '1') ctx.fillRect(qx + c * cell, qy + r * cell, cell - 1.5, cell - 1.5);
      ctx.font = `900 18px ${fontFamily}`; ctx.fillStyle = '#047857'; ctx.textAlign = 'left';
      ctx.fillText('企业微信扫码', qx + 70, iy + ih * 0.42);
      ctx.font = `700 15px ${fontFamily}`; ctx.fillStyle = '#475569';
      ctx.fillText('随时线上答疑', qx + 70, iy + ih * 0.68);
    }
    if (opts.subtitle) {
      ctx.font = `700 17px ${fontFamily}`; ctx.fillStyle = '#475569'; ctx.textAlign = 'center';
      ctx.fillText(String(opts.subtitle), 0, hh - 20);
    }
    ctx.restore();
    return boxRect;
  }

  /**
   * v8.2.0 Open-Canvas Analytical Primitives (replaces rapid-flipping PPT card walls):
   * - drawOpenChapterDots: lightweight horizontal timeline nodes
   * - drawSculptureBar: 3D vertical contrast pillar with built-in safe height cap (<= 210px)
   * - drawFloatingTag: compact cumulative keyword badge (4-14 chars) that stays visible across a topic
   */
  function drawOpenChapterDots(ctx, tabs = [], activeIdx = 0, pal = {}, opts = {}) {
    if (!tabs.length) return;
    const y = opts.y ?? 198;
    const x1 = opts.x1 ?? 310;
    const x2 = opts.x2 ?? 1610;
    const fontFamily = opts.fontFamily || 'CourseHeavy, CourseHan, sans-serif';
    const step = tabs.length > 1 ? (x2 - x1) / (tabs.length - 1) : 0;
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 38, 48, 0.14)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
    if (activeIdx > 0) {
      ctx.strokeStyle = pal.accent || '#254C99'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x1 + activeIdx * step, y); ctx.stroke();
    }
    tabs.forEach((tb, i) => {
      const cx = x1 + i * step;
      const isAct = i === activeIdx;
      const isDone = i < activeIdx;
      ctx.beginPath();
      ctx.arc(cx, y, isAct ? 11 : (isDone ? 7 : 5.5), 0, Math.PI * 2);
      ctx.fillStyle = isAct ? (tb.col || pal.accent || '#254C99') : (isDone ? (pal.ok || '#18794E') : '#CBD5E1');
      ctx.fill();
      if (isAct) {
        ctx.strokeStyle = pal.gold || '#D48A1D'; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.font = `${isAct ? 900 : 700} ${isAct ? 21 : 18}px ${fontFamily}`;
      ctx.fillStyle = isAct ? (tb.col || pal.accent || '#254C99') : (isDone ? (pal.ok || '#18794E') : (pal.muted || '#5F6678'));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(tb.label || ''), cx, y + 30);
    });
    ctx.restore();
  }

  function drawSculptureBar(ctx, cx, baseY, maxH, ratio, opts = {}) {
    const p = clamp(opts.progress ?? 1);
    if (p <= 0.02) return null;
    // Cap height at 210px so bar value labels stay well clear of floating tags above
    const safeMaxH = Math.min(maxH || 210, opts.maxSafeH ?? 210);
    const h = Math.max(40, safeMaxH * clamp(ratio) * easeOutExpo(p));
    const w = opts.width ?? 136;
    const fillTop = opts.fillTop || '#3EB588';
    const fillBot = opts.fillBot || '#18794E';
    const fontFamily = opts.fontFamily || 'CourseHeavy, CourseHan, sans-serif';
    ctx.save();
    ctx.fillStyle = 'rgba(34,38,48,0.08)';
    ctx.beginPath(); ctx.ellipse(cx, baseY + 6, w * 0.62, 11, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(0, baseY - h, 0, baseY);
    g.addColorStop(0, fillTop); g.addColorStop(1, fillBot);
    roundRect(ctx, cx - w / 2, baseY - h, w, h, 20, g, null, 0, true);
    roundRect(ctx, cx - w / 2 + 12, baseY - h + 12, 18, Math.max(12, h - 24), 9, 'rgba(255,255,255,0.22)', null);
    if (opts.valText) {
      ctx.font = `900 30px ${fontFamily}`; ctx.fillStyle = fillBot; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(opts.valText), cx, baseY - h - 26);
    }
    if (opts.subText) {
      ctx.font = `900 21px ${fontFamily}`; ctx.fillStyle = opts.ink || '#222630'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(opts.subText), cx, baseY + 32);
    }
    ctx.restore();
    return { x: cx - w / 2, y: baseY - h - 46, w, h: h + 88 };
  }

  function drawFloatingTag(ctx, cx, cy, text, tone = 'good', progress = 1, opts = {}) {
    const p = clamp(progress);
    if (p <= 0.02) return null;
    const pal = opts.pal || {};
    const maxW = opts.maxW ?? 450;
    const fontFamily = opts.fontFamily || 'CourseHeavy, CourseHan, sans-serif';
    const s = lerp(0.84, 1, easeOutBack(p, 1.4));
    const styles = {
      bad:     { bg: pal.errSoft || '#FFF0F2', bd: pal.error || '#C4313D', fg: pal.error || '#C4313D', icon: '✕ ' },
      darkRed: { bg: pal.error || '#C4313D',   bd: '#FFFFFF',              fg: '#FFFFFF',              icon: '⚠ ' },
      good:    { bg: pal.okSoft || '#EAF7F1',  bd: pal.ok || '#18794E',    fg: pal.ok || '#18794E',    icon: '✓ ' },
      gold:    { bg: '#FFF7E6',                bd: pal.gold || '#D48A1D',  fg: pal.secondary || '#8C4E12', icon: '★ ' },
      navy:    { bg: pal.accent || '#254C99',  bd: pal.gold || '#D48A1D',  fg: '#FFFFFF',              icon: '' },
    };
    const st = styles[tone] || styles.good;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.globalAlpha = clamp(p * 2.5);
    ctx.font = `900 23px ${fontFamily}`;
    const fullTxt = st.icon + String(text || '');
    const w = Math.min(maxW, Math.max(200, ctx.measureText(fullTxt).width + 50));
    const h = 56;
    roundRect(ctx, -w / 2, -h / 2, w, h, 28, st.bg, st.bd, 2.8, true);
    ctx.fillStyle = st.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(fullTxt, 0, 1);
    ctx.restore();
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }

  // =========================================================================
  // v9.0.0 Editorial Grid, Visual Hierarchy & Low-Template Infographic Primitives
  // Optional high-craft building blocks (Plan C: Editorial Minimalism + Custom Infographics).
  // Designed to work alongside business-specific custom Canvas/SVG visuals, NOT as rigid templates.
  // =========================================================================

  const GRID_12 = Object.freeze({
    width: 1920,
    height: 1080,
    marginX: 120,
    gutter: 24,
    cols: 12,
    contentW: 1680,
    colW: (1680 - 24 * 11) / 12, // 118px per column
    topBarBottomY: 88,
    safeBottomY: 924,
  });

  /** Compute pixel `{ x, w, right }` aligned to the 12-column editorial grid (1-indexed startCol: 1..12). */
  function gridCols(startCol = 1, spanCols = 12, opts = {}) {
    const marginX = opts.marginX ?? GRID_12.marginX;
    const gutter = opts.gutter ?? GRID_12.gutter;
    const cols = opts.cols ?? GRID_12.cols;
    const contentW = (opts.width ?? GRID_12.width) - marginX * 2;
    const colW = (contentW - gutter * (cols - 1)) / cols;
    const c0 = clamp(Math.round(startCol), 1, cols) - 1;
    const span = clamp(Math.round(spanCols), 1, cols - c0);
    const x = Math.round(marginX + c0 * (colW + gutter));
    const w = Math.round(span * colW + (span - 1) * gutter);
    return { x, w, right: x + w };
  }

  /** 1080p 清晰可读底线与实景实底叠卡常量 */
  const READABILITY = Object.freeze({
    minBodyPx: 22,
    minSubPx: 18,
    minStoreCardBodyPx: 22,
    opaqueOverlayRequired: true,
  });

  /** Quiet single-line editorial brand bar aligned to 12-col grid (never competes with L1 headline). */
  function drawQuietTopBar(ctx, logoImg, epLabel = '', epTitle = '', pal = {}, opts = {}) {
    const fontFamily = opts.fontFamily || 'CourseHeavy, CourseHan, sans-serif';
    const marginX = opts.marginX ?? GRID_12.marginX;
    const rightX = (opts.width ?? GRID_12.width) - marginX;
    const lineColor = pal.line || pal.stroke || '#E4E0D8';
    const strongLine = pal.lineStrong || pal.stroke || '#D0C9BC';
    const muted = pal.muted || '#667085';
    const faint = pal.faint || '#98A2B3';
    const rightMeta = opts.rightMeta || '';

    ctx.save();
    let textX = marginX;
    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      const h = opts.logoH ?? 32;
      const w = h * (logoImg.naturalWidth / logoImg.naturalHeight);
      ctx.drawImage(logoImg, marginX, 38, w, h);
      ctx.strokeStyle = strongLine;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(marginX + w + 18, 42);
      ctx.lineTo(marginX + w + 18, 66);
      ctx.stroke();
      textX = marginX + w + 34;
    }
    const labelStr = [epLabel, epTitle].filter(Boolean).join('  ·  ');
    if (labelStr) {
      ctx.font = `600 20px ${fontFamily}`;
      ctx.fillStyle = muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelStr, textX, 54);
    }
    if (rightMeta) {
      ctx.font = `600 19px ${fontFamily}`;
      ctx.fillStyle = faint;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(rightMeta), rightX, 54);
    }
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(marginX, 88);
    ctx.lineTo(rightX, 88);
    ctx.stroke();
    ctx.restore();
    return { x: marginX, y: 28, w: rightX - marginX, h: 60 };
  }

  /**
   * L1 Editorial Headline (single authoritative title per screen — zero double titles, zero heavy pills).
   * Supports keyword highlighter wash and smooth vertical settle animation via `opts.progress`.
   */
  function drawEditorialHeadline(ctx, x, y, kicker, headline, pal = {}, opts = {}) {
    const p = clamp(opts.progress ?? 1);
    if (p <= 0.02) return null;
    const u = easeOut(p);
    const fontFamily = opts.fontFamily || 'CourseHeavy, CourseHan, sans-serif';
    const accent = opts.accent || pal.accent || '#234B9A';
    const ink = pal.ink || '#1E2430';
    const muted = pal.muted || '#667085';
    const fontSize = opts.fontSize ?? 48;
    const highlightPhrase = opts.highlightPhrase || '';
    const highlightColor = opts.highlightColor || accent;
    const highlightWash = opts.highlightWash || 'rgba(192, 43, 58, 0.14)';
    const subline = opts.subline || '';
    const dy = (1 - u) * 14;

    ctx.save();
    ctx.globalAlpha = clamp(p * 2.2);
    const ty = y + dy;
    let totalW = 0;

    if (kicker) {
      roundRect(ctx, x, ty + 3, 5, 24, 2.5, accent, null);
      ctx.font = `700 22px ${fontFamily}`;
      ctx.fillStyle = accent;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(kicker), x + 16, ty + 2);
      totalW = Math.max(totalW, 16 + ctx.measureText(String(kicker)).width);
    }

    const hy = kicker ? ty + 40 : ty;
    const text = String(headline || '');
    ctx.font = `900 ${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const fullW = ctx.measureText(text).width;
    totalW = Math.max(totalW, fullW);

    if (highlightPhrase && text.includes(highlightPhrase)) {
      const idx = text.indexOf(highlightPhrase);
      const pre = text.slice(0, idx);
      const mid = highlightPhrase;
      const post = text.slice(idx + mid.length);
      let curX = x;
      if (pre) {
        ctx.fillStyle = ink;
        ctx.fillText(pre, curX, hy);
        curX += ctx.measureText(pre).width;
      }
      const midW = ctx.measureText(mid).width;
      roundRect(ctx, curX - 6, hy + Math.round(fontSize * 0.7), midW + 12, Math.round(fontSize * 0.36), 4, highlightWash, null);
      ctx.fillStyle = highlightColor;
      ctx.fillText(mid, curX, hy);
      curX += midW;
      if (post) {
        ctx.fillStyle = ink;
        ctx.fillText(post, curX, hy);
      }
    } else {
      ctx.fillStyle = ink;
      ctx.fillText(text, x, hy);
    }

    let bottomY = hy + Math.round(fontSize * 1.18);
    if (subline) {
      ctx.font = `500 24px ${fontFamily}`;
      ctx.fillStyle = muted;
      ctx.fillText(String(subline), x, bottomY + 6);
      totalW = Math.max(totalW, ctx.measureText(String(subline)).width);
      bottomY += 38;
    }
    ctx.restore();
    return { rect: { x, y, w: Math.ceil(totalW), h: Math.ceil(bottomY - y) }, bottomY };
  }

  /** Crisp editorial callout leader line with animated draw-on progress. */
  function drawLeaderLine(ctx, x1, y1, x2, y2, opts = {}) {
    const p = clamp(opts.progress ?? 1);
    if (p <= 0.02) return null;
    const color = opts.color || '#C02B3A';
    const lw = opts.lineWidth ?? 2.2;
    const elbow = opts.elbow !== false;
    const midX = opts.midX ?? (x1 + x2) / 2;

    ctx.save();
    ctx.globalAlpha = clamp(p * 2.2);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (opts.dashed) ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    if (elbow) {
      const u = easeOut(p);
      const pts = [[x1, y1], [midX, y1], [midX, y2], [x2, y2]];
      const lens = [Math.abs(midX - x1), Math.abs(y2 - y1), Math.abs(x2 - midX)];
      const total = Math.max(1, lens[0] + lens[1] + lens[2]);
      let rem = total * u;
      for (let i = 0; i < 3 && rem > 0; i++) {
        const segLen = lens[i];
        if (segLen <= 0.01) continue;
        const frac = clamp(rem / segLen);
        ctx.lineTo(lerp(pts[i][0], pts[i + 1][0], frac), lerp(pts[i][1], pts[i + 1][1], frac));
        rem -= segLen;
      }
    } else {
      const u = easeOut(p);
      ctx.lineTo(lerp(x1, x2, u), lerp(y1, y2, u));
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x1, y1, 4.5, 0, Math.PI * 2); ctx.fill();
    if (p >= 0.92) {
      ctx.beginPath(); ctx.arc(x2, y2, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return { x1, y1, x2, y2 };
  }

  /** Editorial grouping bracket connecting multiple rows to a single synthesized insight target. */
  function drawGroupingBracket(ctx, x, yTop, yBot, targetX, opts = {}) {
    const p = clamp(opts.progress ?? 1);
    if (p <= 0.02) return null;
    const color = opts.color || '#C02B3A';
    const armW = opts.armW ?? 18;
    const midY = (yTop + yBot) / 2;
    const u = easeOut(p);

    ctx.save();
    ctx.globalAlpha = clamp(p * 2.2);
    ctx.strokeStyle = color;
    ctx.lineWidth = opts.lineWidth ?? 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, yTop);
    ctx.lineTo(x + armW, yTop);
    ctx.lineTo(x + armW, lerp(yTop, yBot, u));
    if (u > 0.95) ctx.lineTo(x, yBot);
    ctx.stroke();

    const stemEnd = lerp(x + armW, targetX, clamp((p - 0.25) / 0.75));
    if (p > 0.25) {
      ctx.beginPath();
      ctx.moveTo(x + armW, midY);
      ctx.lineTo(stemEnd, midY);
      ctx.stroke();
      if (p > 0.92) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(targetX, midY, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return { tipX: targetX, tipY: midY };
  }

  /**
   * Low-Template Infographic Primitive A: Grouped Horizontal Ranked Bars with Vox Spotlight Dimming.
   * Ideal for Chinese labels + clear visual contrast (non-focused rows automatically recede to 24% alpha).
   */
  function drawSpotlightHorizontalBars(ctx, x, y, w, items = [], pal = {}, opts = {}) {
    const fontFamily = opts.fontFamily || 'CourseHeavy, CourseHan, sans-serif';
    const numFont = opts.numFont || `"SF Pro Display", "Helvetica Neue", ${fontFamily}`;
    const rowH = opts.rowH ?? 90;
    const labelW = opts.labelW ?? 350;
    const valW = opts.valW ?? 125;
    const trackW = Math.max(120, w - labelW - valW - 24);
    const focusIdx = opts.focusIdx ?? -1;
    const groupSplitAfter = opts.groupSplitAfter ?? -1;
    const ink = pal.ink || '#1E2430';
    const muted = pal.muted || '#667085';
    const faint = pal.faint || '#98A2B3';
    const lineStrong = pal.lineStrong || pal.stroke || '#D0C9BC';

    const rowAnchors = [];
    let curY = y;

    items.forEach((it, idx) => {
      const rp = clamp(it.progress == null ? 1 : it.progress);
      if (idx === 0 && opts.topGroupLabel) {
        ctx.save();
        ctx.font = `700 20px ${fontFamily}`;
        ctx.fillStyle = opts.topGroupColor || pal.error || '#C02B3A';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(opts.topGroupLabel), x, curY - 30);
        ctx.restore();
      }
      if (groupSplitAfter >= 0 && idx === groupSplitAfter + 1) {
        curY += 26;
        ctx.save();
        ctx.strokeStyle = lineStrong;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(x, curY - 22);
        ctx.lineTo(x + w, curY - 22);
        ctx.stroke();
        ctx.setLineDash([]);
        if (opts.bottomGroupLabel) {
          ctx.font = `700 20px ${fontFamily}`;
          ctx.fillStyle = muted;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(opts.bottomGroupLabel), x, curY + 2);
        }
        ctx.restore();
        curY += 32;
      }

      if (rp <= 0.02) {
        rowAnchors.push({ idx, y: curY + 24, rightX: x + w, visible: false });
        curY += rowH;
        return;
      }

      const isFocused = focusIdx === -1 || focusIdx === idx;
      const isSpotlighted = focusIdx === idx;
      const alpha = clamp(rp * 2.4) * (focusIdx === -1 ? (it.muted ? 0.65 : 1) : (isFocused ? 1 : 0.24));
      const barY = curY + 24;
      const barH = isSpotlighted ? 30 : 24;
      const barTop = barY - barH / 2;
      const barColor = it.color || pal.error || '#C02B3A';

      ctx.save();
      ctx.globalAlpha = alpha;
      if (isSpotlighted) {
        roundRect(ctx, x - 20, curY - 12, w + 40, 72, 14, '#FFFFFF', barColor, 2, true);
      }

      ctx.font = `700 18px ${numFont}`;
      ctx.fillStyle = isSpotlighted ? barColor : faint;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1).padStart(2, '0'), x, barY);

      ctx.font = `${isSpotlighted ? 800 : 700} 24px ${fontFamily}`;
      ctx.fillStyle = ink;
      ctx.fillText(String(it.label || ''), x + 38, barY);

      const trackX = x + labelW;
      roundRect(ctx, trackX, barTop, trackW, barH, barH / 2, '#ECE8E0', null);
      const fillW = Math.max(barH, trackW * clamp(it.ratio ?? 0) * easeOutExpo(rp));
      roundRect(ctx, trackX, barTop, fillW, barH, barH / 2, barColor, null);

      ctx.font = `900 ${isSpotlighted ? 31 : 26}px ${numFont}`;
      ctx.fillStyle = barColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(it.value || ''), trackX + trackW + 20, barY + 1);
      ctx.restore();

      rowAnchors.push({
        idx,
        y: barY,
        rightX: x + w + (isSpotlighted ? 20 : 0),
        visible: true,
      });
      curY += rowH;
    });

    return { rowAnchors, rect: { x, y, w, h: Math.max(0, curY - y) }, bottomY: curY };
  }

  function _drawPictogramUnit(ctx, cx, cy, scale, color, shape = 'person') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    if (shape === 'dot') {
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
    } else if (shape === 'device') {
      roundRect(ctx, -14, -24, 28, 48, 6, color, null);
      roundRect(ctx, -10, -18, 20, 34, 3, 'rgba(255,255,255,0.28)', null);
    } else {
      ctx.beginPath(); ctx.arc(0, -24, 11.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-17, 16);
      ctx.quadraticCurveTo(-17, -7, 0, -7);
      ctx.quadraticCurveTo(17, -7, 17, 16);
      ctx.lineTo(17, 24);
      ctx.quadraticCurveTo(17, 29, 12, 29);
      ctx.lineTo(-12, 29);
      ctx.quadraticCurveTo(-17, 29, -17, 24);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Low-Template Infographic Primitive B: Kurzgesagt-style Pictogram Grid (humanizes abstract ratios).
   */
  function drawPictogramGrid(ctx, x, y, w, h, pal = {}, opts = {}) {
    const p = clamp(opts.progress ?? 1);
    if (p <= 0.02) return null;
    const total = Math.max(1, Math.round(opts.total ?? 9));
    const active = clamp(Math.round(opts.active ?? 6), 0, total);
    const cols = Math.max(1, Math.round(opts.cols ?? (total === 10 ? 5 : 3)));
    const rows = Math.ceil(total / cols);
    const shape = opts.shape || 'person';
    const activeColor = opts.activeColor || pal.error || '#C02B3A';
    const inactiveColor = opts.inactiveColor || '#DDD8CE';
    const unitScale = opts.scale ?? 1.1;

    const cellW = w / cols;
    const cellH = h / rows;
    const activeLit = Math.round(active * easeOut(p));

    ctx.save();
    ctx.globalAlpha = clamp(p * 2.4);
    for (let i = 0; i < total; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const cx = x + c * cellW + cellW / 2;
      const cy = y + r * cellH + cellH / 2;
      const isLit = i < activeLit;
      _drawPictogramUnit(ctx, cx, cy, unitScale, isLit ? activeColor : inactiveColor, shape);
    }
    ctx.restore();
    return { x, y, w, h, total, active: activeLit };
  }

  /**
   * Low-Template Infographic Primitive C: Horizontal Service Journey / Drop-off Funnel.
   * Connects ordered customer touchpoints horizontally and highlights pain/conversion nodes.
   */
  function drawJourneyFunnel(ctx, x, y, w, steps = [], pal = {}, opts = {}) {
    if (!steps.length) return null;
    const fontFamily = opts.fontFamily || 'CourseHeavy, CourseHan, sans-serif';
    const numFont = opts.numFont || `"SF Pro Display", "Helvetica Neue", ${fontFamily}`;
    const accent = pal.accent || '#234B9A';
    const error = pal.error || '#C02B3A';
    const ok = pal.ok || '#1A7454';
    const ink = pal.ink || '#1E2430';
    const muted = pal.muted || '#667085';
    const lineColor = pal.lineStrong || pal.stroke || '#D0C9BC';
    const activeIdx = opts.activeIdx ?? -1;
    const nodeY = y + 72;
    const count = steps.length;
    const segStep = count > 1 ? (w - 140) / (count - 1) : 0;
    const startX = x + 70;
    const anchors = [];

    ctx.save();
    // Base horizontal journey rail
    if (count > 1) {
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(startX, nodeY);
      ctx.lineTo(startX + segStep * (count - 1), nodeY);
      ctx.stroke();

      const progressEnd = activeIdx >= 0 ? Math.min(count - 1, activeIdx) : count - 1;
      if (progressEnd > 0) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(startX, nodeY);
        ctx.lineTo(startX + segStep * progressEnd, nodeY);
        ctx.stroke();
      }
    }

    steps.forEach((st, i) => {
      const p = clamp(st.progress == null ? 1 : st.progress);
      const cx = startX + i * segStep;
      const isFocus = activeIdx === -1 || activeIdx === i;
      const isActive = activeIdx === i;
      const toneColor = st.tone === 'error' ? error : (st.tone === 'ok' ? ok : accent);
      const alpha = p <= 0.02 ? 0.18 : clamp(p * 2.4) * (isFocus ? 1 : 0.34);

      ctx.save();
      ctx.globalAlpha = alpha;

      // Node circle
      const rad = isActive ? 26 : 21;
      ctx.beginPath();
      ctx.arc(cx, nodeY, rad, 0, Math.PI * 2);
      ctx.fillStyle = p <= 0.02 ? '#F4F1EA' : (isActive ? toneColor : '#FFFFFF');
      ctx.fill();
      ctx.strokeStyle = p <= 0.02 ? lineColor : toneColor;
      ctx.lineWidth = isActive ? 3.5 : 2.6;
      ctx.stroke();

      ctx.font = `800 18px ${numFont}`;
      ctx.fillStyle = isActive ? '#FFFFFF' : (p <= 0.02 ? muted : toneColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1).padStart(2, '0'), cx, nodeY + 1);

      // Metric callout above node (if present)
      if (p > 0.02 && st.metric) {
        ctx.font = `900 25px ${numFont}`;
        ctx.fillStyle = toneColor;
        ctx.fillText(String(st.metric), cx, nodeY - 46);
      }

      // Label & subline below node
      if (p > 0.02) {
        ctx.font = `800 24px ${fontFamily}`;
        ctx.fillStyle = ink;
        ctx.fillText(String(st.label || ''), cx, nodeY + 52);
        if (st.sub) {
          ctx.font = `500 20px ${fontFamily}`;
          ctx.fillStyle = muted;
          ctx.fillText(String(st.sub), cx, nodeY + 86);
        }
      }
      ctx.restore();
      anchors.push({ idx: i, cx, cy: nodeY, visible: p > 0.02 });
    });

    ctx.restore();
    return { anchors, rect: { x, y, w, h: 176 } };
  }

  /**
   * Low-Template Infographic Primitive D: Borderless Editorial Action Checklist with Zero-Spoiler Skeleton Slots.
   * When an item has `revealed: false`, renders a calm dashed index + subtle skeleton bars to keep composition
   * balanced without leaking upcoming copy before its audio beat arrives.
   */
  function drawEditorialChecklist(ctx, x, y, w, items = [], pal = {}, opts = {}) {
    const fontFamily = opts.fontFamily || 'CourseHeavy, CourseHan, sans-serif';
    const numFont = opts.numFont || `"SF Pro Display", "Helvetica Neue", ${fontFamily}`;
    const accent = opts.accent || pal.accent || '#234B9A';
    const accentSoft = opts.accentSoft || pal.soft || '#EDF2FB';
    const ok = pal.ok || '#1A7454';
    const okSoft = pal.okSoft || '#EAF7F1';
    const ink = pal.ink || '#1E2430';
    const muted = pal.muted || '#667085';
    const faint = pal.faint || '#98A2B3';
    const line = pal.line || pal.stroke || '#E4E0D8';
    const lineStrong = pal.lineStrong || pal.stroke || '#D0C9BC';
    const rowH = opts.rowH ?? 98;
    const settled = opts.settled ?? false;
    const bodyInk = settled ? '#4B5565' : ink;
    const subInk = settled ? '#768193' : muted;

    ctx.save();

    let curY = y;
    if (opts.eyebrow) {
      ctx.font = `800 20px ${fontFamily}`;
      ctx.fillStyle = settled ? muted : accent;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(opts.eyebrow), x, curY);
      curY += 32;
    }
    if (opts.title) {
      ctx.font = `900 34px ${fontFamily}`;
      ctx.fillStyle = bodyInk;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(opts.title), x, curY);
      roundRect(ctx, x, curY + 50, 48, 4, 2, settled ? lineStrong : accent, null);
      curY += 84;
    }

    const itemRects = [];
    items.forEach((it, idx) => {
      const revealed = it.revealed !== false && (it.progress == null ? true : it.progress > 0.02);
      const rp = clamp(it.progress == null ? 1 : it.progress);
      const isActive = it.active === true && revealed;

      ctx.save();
      if (isActive) {
        roundRect(ctx, x - 18, curY - 12, w + 36, rowH - 8, 14, '#FFFFFF', accent, 2, true);
      }

      const mx = x + 18;
      const my = curY + 28;
      if (revealed) {
        ctx.globalAlpha *= clamp(rp * 2.4);
        ctx.beginPath();
        ctx.arc(mx, my, 18, 0, Math.PI * 2);
        ctx.fillStyle = it.done ? okSoft : (isActive ? accent : accentSoft);
        ctx.fill();

        ctx.font = `800 18px ${numFont}`;
        ctx.fillStyle = it.done ? ok : (isActive ? '#FFFFFF' : accent);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.done ? '✓' : String(idx + 1).padStart(2, '0'), mx, my + 1);

        ctx.font = `800 26px ${fontFamily}`;
        ctx.fillStyle = isActive ? ink : bodyInk;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(String(it.title || ''), x + 54, curY + 6);

        if (it.sub) {
          ctx.font = `500 21px ${fontFamily}`;
          ctx.fillStyle = isActive ? muted : subInk;
          ctx.fillText(String(it.sub), x + 54, curY + 42);
        }
      } else {
        ctx.strokeStyle = lineStrong;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(mx, my, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = `700 17px ${numFont}`;
        ctx.fillStyle = faint;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1).padStart(2, '0'), mx, my + 1);

        roundRect(ctx, x + 54, curY + 14, Math.round(w * (0.58 - (idx % 2) * 0.1)), 10, 5, '#EAE5DC', null);
        roundRect(ctx, x + 54, curY + 38, Math.round(w * 0.34), 8, 4, '#F0ECE4', null);
      }

      if (idx < items.length - 1 && !isActive) {
        ctx.strokeStyle = line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 52, curY + rowH - 12);
        ctx.lineTo(x + w, curY + rowH - 12);
        ctx.stroke();
      }
      ctx.restore();

      itemRects.push({ id: it.id || `item_${idx}`, rect: { x, y: curY, w, h: rowH }, revealed });
      curY += rowH;
    });

    ctx.restore();
    return { itemRects, rect: { x, y, w, h: Math.max(0, curY - y) }, bottomY: curY };
  }

  global.VisualMetaphors = {
    clamp, easeOut, easeInOut, easeOutExpo, easeOutQuint, easeInOutQuart, easeOutBack, spring, win, lerp,
    roundRect, drawDocumentSheet, drawStrikeThrough,
    draw3DWireCube, draw3DPhoneProp, drawAudioEnvelopeBars, drawCleanCaption,
    withCamera, drawStudioBackdrop, drawAmbientBackdrop, drawFocusBrackets, drawSpeedLines, drawRipple, drawStampBadge,
    drawRetailStoreBackdrop, drawCinematicAppleStore, drawFScanOverlay,
    rectOverlapArea, placeAvoidingActors, drawSmartSpeakerBubble, drawSegmentedProgressBar,
    drawKpiRail, drawCumulativeStack, drawHandoverProp, drawTabletopPhone, drawScreenInset,
    drawOpenChapterDots, drawSculptureBar, drawFloatingTag,
    // v9.0.0 Editorial Grid, Visual Hierarchy & Low-Template Infographic Primitives
    GRID_12, gridCols, READABILITY, drawQuietTopBar, drawEditorialHeadline,
    drawLeaderLine, drawGroupingBracket,
    drawSpotlightHorizontalBars, drawPictogramGrid, drawJourneyFunnel, drawEditorialChecklist,
  };
})(window);
