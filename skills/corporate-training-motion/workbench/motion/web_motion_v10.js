/**
 * WebMotion v11.0.0 — Deterministic Web-Grade Motion Primitives for HTML/CSS + SVG + 3D Video Stage
 *
 * Every helper is a pure function of scene-local time `sT` or normalized progress `p` (0..1).
 * Never relies on CSS transitions, CSS @keyframes, or requestAnimationFrame — 100% frame-accurate
 * under headless Chrome CDP frame stepping.
 */
(function (root) {
  'use strict';

  function clamp(v, lo = 0, hi = 1) {
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function easeOutQuint(t) {
    t = clamp(t);
    return 1 - Math.pow(1 - t, 5);
  }
  function easeOutExpo(t) {
    t = clamp(t);
    return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }
  function easeInOutCubic(t) {
    t = clamp(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function prog(sT, at, dur = 0.5, ease = easeOutQuint) {
    if (sT < at) return 0;
    return ease(clamp((sT - at) / Math.max(0.05, dur)));
  }

  // Analytical deterministic damped spring physics (0 -> ~1 with optional physical overshoot)
  const SPRING_PRESETS = {
    snappy: { stiffness: 260, damping: 22, mass: 1.0 },
    bouncy: { stiffness: 220, damping: 14, mass: 1.0 },
    smooth: { stiffness: 170, damping: 24, mass: 1.0 },
    heavy: { stiffness: 145, damping: 18, mass: 1.35 },
  };
  function spring(sT, at = 0, opts = {}) {
    const dt = sT - at;
    if (dt <= 0) return 0;
    const preset = typeof opts === 'string'
      ? (SPRING_PRESETS[opts] || SPRING_PRESETS.snappy)
      : (SPRING_PRESETS[opts.preset] || SPRING_PRESETS.snappy);
    const k = opts.stiffness ?? preset.stiffness;
    const c = opts.damping ?? preset.damping;
    const m = opts.mass ?? preset.mass;
    const w0 = Math.sqrt(k / m);
    const zeta = c / (2 * Math.sqrt(k * m));
    let val;
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      const decay = Math.exp(-zeta * w0 * dt);
      val = 1 - decay * (Math.cos(wd * dt) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * dt));
    } else if (Math.abs(zeta - 1) < 1e-4) {
      val = 1 - Math.exp(-w0 * dt) * (1 + w0 * dt);
    } else {
      const s = Math.sqrt(zeta * zeta - 1);
      const r1 = -w0 * (zeta - s);
      const r2 = -w0 * (zeta + s);
      const c2 = r1 / (r1 - r2);
      const c1 = 1 - c2;
      val = 1 - (c1 * Math.exp(r1 * dt) + c2 * Math.exp(r2 * dt));
    }
    if (dt > 2.2 && Math.abs(1 - val) < 0.002) return 1;
    return opts.clamp ? clamp(val, 0, 1) : val;
  }
  function springVal(from, to, sT, at = 0, opts = {}) {
    return from + (to - from) * spring(sT, at, opts);
  }
  function stagger(index, baseAt = 0, step = 0.08) {
    return baseAt + Math.max(0, index) * step;
  }

  function escHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================================
  // 1. KINETIC TYPOGRAPHY (Text & Core Ideas)
  // =========================================================================

  /** Baseline mask line reveal (overflow:hidden + translateY). */
  function maskLine(html, sT, at, opts = {}) {
    const dur = opts.dur || 0.48;
    const p = prog(sT, at, dur, easeOutQuint);
    const dir = opts.dir === 'down' ? -110 : 110;
    const ty = ((1 - p) * dir).toFixed(2);
    const cls = opts.className ? ` ${opts.className}` : '';
    const style = opts.style || '';
    const rec = opts.rec ? ` data-rec="${escHtml(opts.rec)}" data-kind="${escHtml(opts.kind || 'label')}" data-fs="${opts.fs || 24}"` : '';
    return `<span class="wm-mask-clip${cls}" style="display:inline-block;overflow:hidden;vertical-align:bottom;${style}"><span${rec} style="display:inline-block;transform:translateY(${ty}%);opacity:${p > 0.01 ? 1 : 0};">${html}</span></span>`;
  }

  /** Split-text staggered word reveal. */
  function splitWords(words, sT, at, opts = {}) {
    const list = Array.isArray(words) ? words : String(words).split(/\s+/);
    const stagger = opts.stagger ?? 0.08;
    const dur = opts.dur || 0.44;
    const gap = opts.gap || '0.28em';
    return `<span class="wm-split-words" style="display:inline-flex;flex-wrap:wrap;gap:${gap};${opts.style || ''}">` +
      list.map((w, i) => maskLine(w, sT, at + i * stagger, { dur, className: opts.wordClass })).join('') +
      '</span>';
  }

  /** Apple-style progressive light-up typography (dim gray -> rich ink as narration sweeps). */
  function lightUpText(text, sT, at, dur = 2.0, opts = {}) {
    const p = prog(sT, at, dur, t => t); // linear sweep tracks voice
    const pct = (p * 100).toFixed(1);
    const ink = opts.ink || 'var(--ink, #182238)';
    const dim = opts.dim || 'rgba(24, 34, 56, 0.18)';
    const size = opts.size || 48;
    const weight = opts.weight || 900;
    const rec = opts.rec ? ` data-rec="${escHtml(opts.rec)}" data-kind="${escHtml(opts.kind || 'headline')}" data-fs="${size}"` : '';
    return `<div${rec} class="wm-lightup ${opts.className || ''}" style="font-size:${size}px;font-weight:${weight};line-height:1.3;background:linear-gradient(90deg, ${ink} 0%, ${ink} ${pct}%, ${dim} ${Math.min(100, Number(pct) + 6).toFixed(1)}%, ${dim} 100%);-webkit-background-clip:text;background-clip:text;color:transparent;${opts.style || ''}">${text}</div>`;
  }

  /** Highlighter brush sweep from left to right. */
  function highlighter(text, sT, at, dur = 0.55, opts = {}) {
    const p = prog(sT, at, dur, easeOutExpo);
    const color = opts.color || 'rgba(255, 214, 92, 0.55)';
    const ink = opts.ink || 'inherit';
    const pct = (p * 100).toFixed(1);
    return `<span class="wm-hl" style="color:${ink};padding:0 6px;border-radius:6px;background-image:linear-gradient(${color}, ${color});background-repeat:no-repeat;background-position:0 82%;background-size:${pct}% 42%;${opts.style || ''}">${text}</span>`;
  }

  /** Vertical slot / odometer word swap (fixed prefix + rolling keyword). */
  function slotWord(words, activeFloat, opts = {}) {
    const h = opts.height || 56;
    const color = opts.color || 'var(--accent, #1F49A3)';
    const bg = opts.bg || 'var(--accent-soft, #E5EDFA)';
    const idx = clamp(activeFloat, 0, Math.max(0, words.length - 1));
    const ty = (-idx * h).toFixed(2);
    return `<span class="wm-slot" style="display:inline-block;height:${h}px;line-height:${h}px;overflow:hidden;vertical-align:bottom;padding:0 14px;border-radius:12px;background:${bg};color:${color};${opts.style || ''}">` +
      `<span style="display:flex;flex-direction:column;transform:translateY(${ty}px);">` +
      words.map(w => `<span style="height:${h}px;line-height:${h}px;display:block;white-space:nowrap;">${w}</span>`).join('') +
      '</span></span>';
  }

  /** SVG hand-drawn underline / circle / red strikethrough (deterministic stroke-dashoffset). */
  function svgRoughUnderline(width, progress, opts = {}) {
    const p = clamp(progress);
    const color = opts.color || 'var(--accent, #1F49A3)';
    const strokeW = opts.strokeWidth || 4;
    const d = `M 2 9 Q ${(width * 0.28).toFixed(1)} 2, ${(width * 0.55).toFixed(1)} 7 T ${(width - 2).toFixed(1)} 5`;
    return `<svg width="${width}" height="14" viewBox="0 0 ${width} 14" style="display:block;overflow:visible;${opts.style || ''}"><path d="${d}" fill="none" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 * (1 - p)).toFixed(2)}" opacity="${p > 0.01 ? 1 : 0}"/></svg>`;
  }

  function svgRedStrike(width, height, progress, opts = {}) {
    const p = clamp(progress);
    const color = opts.color || 'var(--error, #B32642)';
    const sw = opts.strokeWidth || 4.5;
    const p1 = clamp(p * 2);
    const p2 = clamp((p - 0.45) * 2);
    if (opts.singleLine) {
      return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="position:absolute;inset:0;pointer-events:none;overflow:visible;"><line x1="6" y1="${height * 0.52}" x2="${width - 6}" y2="${height * 0.48}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 * (1 - p)).toFixed(2)}" opacity="${p > 0.01 ? 1 : 0}"/></svg>`;
    }
    return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="position:absolute;inset:0;pointer-events:none;overflow:visible;">` +
      `<line x1="8" y1="8" x2="${width - 8}" y2="${height - 8}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 * (1 - p1)).toFixed(2)}" opacity="${p1 > 0.01 ? 1 : 0}"/>` +
      `<line x1="${width - 8}" y1="8" x2="8" y2="${height - 8}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 * (1 - p2)).toFixed(2)}" opacity="${p2 > 0.01 ? 1 : 0}"/>` +
      '</svg>';
  }

  // =========================================================================
  // 2. MULTI-POINT & LONG LISTS (Anti-PPT-Grid Primitives)
  // =========================================================================

  /**
   * Sticky Split Storytelling: fixed left index rail + single focused right hero stage.
   * items: [{ num, label, kicker, title, body, visualHtml, accent }]
   */
  function stickyFocus(items, activeIdx, transP = 1, opts = {}) {
    const idx = clamp(Math.floor(activeIdx), 0, Math.max(0, items.length - 1));
    const cur = items[idx] || {};
    const p = easeOutQuint(clamp(transP));
    const leftW = opts.leftWidth || 440;
    const accent = cur.accent || 'var(--accent, #1F49A3)';
    const railHtml = items.map((it, i) => {
      const isAct = i === idx;
      const isDone = i < idx;
      const c = it.accent || accent;
      return `<div class="wm-sticky-item ${isAct ? 'is-active' : ''}" style="display:flex;align-items:center;gap:16px;padding:14px 18px;border-radius:14px;background:${isAct ? 'var(--surface, #FFFFFF)' : 'transparent'};border:1.5px solid ${isAct ? c : 'transparent'};box-shadow:${isAct ? '0 10px 26px rgba(24,34,56,0.08)' : 'none'};opacity:${isAct ? 1 : (isDone ? 0.58 : 0.34)};transform:translateX(${isAct ? 8 : 0}px);">` +
        `<span style="width:34px;height:34px;border-radius:10px;background:${isAct ? c : 'var(--line, #DAE3F0)'};color:${isAct ? '#FFFFFF' : 'var(--muted, #4D5B76)'};font-size:18px;font-weight:900;display:grid;place-items:center;flex:0 0 auto;">${escHtml(it.num ?? (i + 1))}</span>` +
        `<span style="font-size:22px;font-weight:${isAct ? 900 : 700};color:${isAct ? 'var(--ink, #182238)' : 'var(--muted, #4D5B76)'};line-height:1.3;">${it.label}</span>` +
        '</div>';
    }).join('');

    const stageHtml = `<div class="wm-sticky-hero" data-wm-check="1" style="flex:1;min-width:0;padding:38px 44px;border-radius:24px;background:var(--surface, #FFFFFF);border:1.5px solid var(--line, #DAE3F0);box-shadow:0 18px 44px rgba(24,34,56,0.08);opacity:${p.toFixed(3)};transform:translateY(${((1 - p) * 24).toFixed(1)}px);">` +
      (cur.kicker ? `<div style="font-size:20px;font-weight:800;color:${accent};letter-spacing:0.04em;margin-bottom:10px;">${cur.kicker}</div>` : '') +
      `<div style="font-size:38px;font-weight:900;color:var(--ink, #182238);line-height:1.25;margin-bottom:18px;">${cur.title || cur.label || ''}</div>` +
      (cur.body ? `<div style="font-size:24px;font-weight:600;color:var(--muted, #4D5B76);line-height:1.6;">${cur.body}</div>` : '') +
      (cur.visualHtml ? `<div style="margin-top:24px;">${cur.visualHtml}</div>` : '') +
      '</div>';

    return `<div class="wm-sticky-split" style="display:flex;gap:36px;align-items:flex-start;width:100%;${opts.style || ''}">` +
      `<div style="width:${leftW}px;flex:0 0 ${leftW}px;display:flex;flex-direction:column;gap:8px;">${railHtml}</div>` +
      stageHtml + '</div>';
  }

  /**
   * Apple / GSAP Pinned Card Stack: earlier items scale down & tuck behind the active hero card.
   * activeFloat: continuous index (e.g. 0 -> 1 -> 2 -> 3)
   */
  function cardStack(items, activeFloat, opts = {}) {
    const h = opts.height || 440;
    const peek = opts.peek || 24;
    const cur = clamp(activeFloat, 0, Math.max(0, items.length - 1));
    const cardsHtml = items.map((it, i) => {
      const delta = i - cur; // < 0 means behind (already shown), 0 = active, > 0 = upcoming
      if (delta > 1.05 || delta < -3.2) return '';
      let ty, sc, op, blur;
      if (delta <= 0) {
        const depth = -delta;
        ty = -depth * peek;
        sc = Math.max(0.84, 1 - depth * 0.045);
        op = Math.max(0.28, 1 - depth * 0.24);
        blur = 0;
      } else {
        const enter = 1 - easeOutQuint(1 - delta);
        ty = enter * 130;
        sc = 1;
        op = clamp(1 - enter * 1.15);
        blur = 0;
      }
      const accent = it.accent || 'var(--accent, #1F49A3)';
      return `<div class="wm-stack-card" data-wm-check="1" style="position:absolute;left:0;right:0;top:${peek * 2}px;min-height:${h - peek * 2}px;padding:34px 40px;border-radius:24px;background:var(--surface, #FFFFFF);border:1.5px solid var(--line, #DAE3F0);border-top:6px solid ${accent};box-shadow:0 20px 46px rgba(24,34,56,0.09);transform:translateY(${ty.toFixed(1)}px) scale(${sc.toFixed(3)});opacity:${op.toFixed(3)};z-index:${10 + i};transform-origin:center top;">` +
        (it.kicker ? `<div style="font-size:20px;font-weight:800;color:${accent};margin-bottom:8px;">${it.kicker}</div>` : '') +
        `<div style="font-size:34px;font-weight:900;color:var(--ink, #182238);line-height:1.25;margin-bottom:14px;">${it.title || ''}</div>` +
        (it.body ? `<div style="font-size:24px;font-weight:600;color:var(--muted, #4D5B76);line-height:1.55;">${it.body}</div>` : '') +
        (it.visualHtml || '') +
        '</div>';
    }).join('');
    return `<div class="wm-card-stack" style="position:relative;width:100%;height:${h + 40}px;${opts.style || ''}">${cardsHtml}</div>`;
  }

  /**
   * CSS Grid Accordion (0fr -> 1fr): expands only the currently narrated item.
   */
  function accordion(items, activeIdx, openP = 1, opts = {}) {
    const p = easeOutQuint(clamp(openP));
    return `<div class="wm-accordion" style="display:flex;flex-direction:column;gap:14px;width:100%;${opts.style || ''}">` +
      items.map((it, i) => {
        const isAct = i === activeIdx;
        const accent = it.accent || 'var(--accent, #1F49A3)';
        const fr = isAct ? p.toFixed(3) : '0';
        return `<div class="wm-acc-item" style="border-radius:18px;background:${isAct ? 'var(--surface, #FFFFFF)' : 'var(--surface-soft, rgba(255,255,255,0.62))'};border:1.5px solid ${isAct ? accent : 'var(--line, #DAE3F0)'};padding:20px 28px;box-shadow:${isAct ? '0 14px 32px rgba(24,34,56,0.08)' : 'none'};">` +
          `<div style="display:flex;align-items:center;gap:16px;">` +
          `<span style="width:36px;height:36px;border-radius:10px;background:${isAct ? accent : 'var(--line, #DAE3F0)'};color:${isAct ? '#FFFFFF' : 'var(--muted, #4D5B76)'};font-size:19px;font-weight:900;display:grid;place-items:center;">${escHtml(it.num ?? (i + 1))}</span>` +
          `<span style="font-size:26px;font-weight:900;color:${isAct ? 'var(--ink, #182238)' : 'var(--muted, #4D5B76)'};">${it.title}</span>` +
          (it.badge ? `<span style="margin-left:auto;font-size:20px;font-weight:800;color:${accent};background:${it.badgeBg || 'var(--accent-soft, #E5EDFA)'};padding:4px 14px;border-radius:999px;">${it.badge}</span>` : '') +
          '</div>' +
          `<div style="display:grid;grid-template-rows:${fr}fr;overflow:hidden;">` +
          `<div style="min-height:0;overflow:hidden;"><div style="padding-top:16px;padding-left:52px;font-size:23px;font-weight:600;color:var(--muted, #4D5B76);line-height:1.55;opacity:${isAct ? p.toFixed(3) : 0};">${it.body || ''}</div></div>` +
          '</div></div>';
      }).join('') + '</div>';
  }

  /**
   * Linear / Vercel Focus Pill Selector: animated highlight capsule slides smoothly to active item.
   */
  function focusPill(items, activeFloat, opts = {}) {
    const itemH = opts.itemHeight || 72;
    const gap = opts.gap || 12;
    const idx = clamp(activeFloat, 0, Math.max(0, items.length - 1));
    const pillY = (idx * (itemH + gap)).toFixed(1);
    const accent = opts.accent || 'var(--accent, #1F49A3)';
    return `<div class="wm-focus-pill-wrap" style="position:relative;width:100%;${opts.style || ''}">` +
      `<div style="position:absolute;left:0;right:0;top:${pillY}px;height:${itemH}px;border-radius:16px;background:var(--surface, #FFFFFF);border:2px solid ${accent};box-shadow:0 12px 30px rgba(31,73,163,0.14);z-index:1;"></div>` +
      `<div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:${gap}px;">` +
      items.map((it, i) => {
        const dist = Math.abs(i - idx);
        const focus = clamp(1 - dist);
        return `<div style="height:${itemH}px;padding:0 24px;display:flex;align-items:center;gap:16px;opacity:${lerp(0.45, 1, focus).toFixed(3)};">` +
          `<span style="width:10px;height:10px;border-radius:50%;background:${focus > 0.5 ? accent : 'var(--line-strong, #BCC9DE)'};"></span>` +
          `<span style="font-size:24px;font-weight:${focus > 0.5 ? 900 : 700};color:var(--ink, #182238);">${it.title || it}</span>` +
          (it.meta ? `<span style="margin-left:auto;font-size:21px;font-weight:700;color:${focus > 0.5 ? accent : 'var(--muted, #4D5B76)'};">${it.meta}</span>` : '') +
          '</div>';
      }).join('') + '</div></div>';
  }

  // =========================================================================
  // 3. HORIZONTAL FILMSTRIP & PARALLAX (Cases, Timelines, Journeys)
  // =========================================================================

  /**
   * Horizontal Filmstrip Track: active case sits center & enlarged; prev/next peek on sides.
   */
  function filmstrip(items, activeFloat, opts = {}) {
    const cardW = opts.cardWidth || 880;
    const gap = opts.gap || 56;
    const stageW = opts.stageWidth || 1680;
    const cur = clamp(activeFloat, 0, Math.max(0, items.length - 1));
    const centerOffset = (stageW - cardW) / 2;
    const trackX = centerOffset - cur * (cardW + gap);
    return `<div class="wm-filmstrip" style="position:relative;width:${stageW}px;overflow:hidden;padding:24px 0;${opts.style || ''}">` +
      `<div style="display:flex;gap:${gap}px;transform:translateX(${trackX.toFixed(1)}px);">` +
      items.map((it, i) => {
        const dist = Math.abs(i - cur);
        const focus = clamp(1 - dist);
        const sc = lerp(0.9, 1.0, focus).toFixed(3);
        const op = lerp(0.36, 1.0, focus).toFixed(3);
        return `<div data-wm-check="1" style="flex:0 0 ${cardW}px;width:${cardW}px;transform:scale(${sc});opacity:${op};transform-origin:center center;">${it}</div>`;
      }).join('') + '</div></div>';
  }

  /** Multi-layer Parallax transform CSS string. */
  function parallaxStyle(sT, speed = 28, axis = 'x', base = 0) {
    const delta = (base - sT * speed).toFixed(1);
    return axis === 'y' ? `transform:translateY(${delta}px);` : `transform:translateX(${delta}px);`;
  }

  // =========================================================================
  // 4. COMPARISON, CURTAIN WIPE & 3D FLIP (Myth-busting & Before/After)
  // =========================================================================

  /** Before / After Comparison Slider driven by `progress` (0 = all before, 1 = all after). */
  function curtainCompare(beforeHtml, afterHtml, progress, opts = {}) {
    const p = easeInOutCubic(clamp(progress));
    const pct = (p * 100).toFixed(2);
    const h = opts.height || 460;
    const handleColor = opts.handleColor || 'var(--accent, #1F49A3)';
    return `<div class="wm-compare" style="position:relative;width:100%;height:${h}px;border-radius:24px;overflow:hidden;box-shadow:0 16px 40px rgba(24,34,56,0.08);${opts.style || ''}">` +
      `<div style="position:absolute;inset:0;">${beforeHtml}</div>` +
      `<div style="position:absolute;inset:0;clip-path:inset(0 ${(100 - Number(pct)).toFixed(2)}% 0 0);">${afterHtml}</div>` +
      `<div style="position:absolute;top:0;bottom:0;left:${pct}%;width:4px;margin-left:-2px;background:${handleColor};z-index:5;">` +
      `<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:44px;height:44px;border-radius:50%;background:${handleColor};color:#FFFFFF;font-size:20px;font-weight:900;display:grid;place-items:center;box-shadow:0 6px 18px rgba(24,34,56,0.22);">⇄</div>` +
      '</div></div>';
  }

  /** Curtain / Diagonal clip-path reveal. */
  function curtainWipe(html, progress, opts = {}) {
    const p = easeOutExpo(clamp(progress));
    const pct = (p * 100).toFixed(2);
    let clip;
    if (opts.mode === 'diagonal') {
      const lead = Math.min(120, p * 125).toFixed(1);
      const trail = Math.max(0, p * 125 - 25).toFixed(1);
      clip = `polygon(0 0, ${lead}% 0, ${trail}% 100%, 0 100%)`;
    } else if (opts.mode === 'up') {
      clip = `inset(${(100 - Number(pct)).toFixed(2)}% 0 0 0)`;
    } else {
      clip = `inset(0 ${(100 - Number(pct)).toFixed(2)}% 0 0)`;
    }
    return `<div style="clip-path:${clip};${opts.style || ''}">${html}</div>`;
  }

  /** 3D Flip Card (rotateY 0 -> 180deg) for Myth -> Truth or Objection -> Answer. */
  function flipCard(frontHtml, backHtml, progress, opts = {}) {
    const p = easeInOutCubic(clamp(progress));
    const deg = (p * 180).toFixed(2);
    const h = opts.height || 360;
    return `<div style="perspective:1400px;width:100%;height:${h}px;${opts.style || ''}">` +
      `<div style="position:relative;width:100%;height:100%;transform-style:preserve-3d;transform:rotateY(${deg}deg);">` +
      `<div style="position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;">${frontHtml}</div>` +
      `<div style="position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:rotateY(180deg);">${backHtml}</div>` +
      '</div></div>';
  }

  // =========================================================================
  // 5. DATA, ODOMETER & SVG FLOW (Numbers & Mechanisms)
  // =========================================================================

  /** Odometer rolling digits for crisp monetary/metric counters. */
  function odometer(targetStr, progress, opts = {}) {
    const p = easeOutExpo(clamp(progress));
    const size = opts.size || 68;
    const lineH = Math.round(size * 1.12);
    const color = opts.color || 'var(--accent, #1F49A3)';
    const chars = String(targetStr).split('');
    return `<span class="wm-odometer" style="display:inline-flex;align-items:baseline;font-family:var(--font-num, sans-serif);font-size:${size}px;font-weight:900;line-height:${lineH}px;color:${color};font-variant-numeric:tabular-nums;${opts.style || ''}">` +
      chars.map((ch, idx) => {
        if (!/[0-9]/.test(ch)) {
          return `<span style="display:inline-block;">${escHtml(ch)}</span>`;
        }
        const digit = Number(ch);
        const charP = easeOutExpo(clamp((p * 1.25) - idx * 0.05));
        const val = digit * charP;
        const ty = (-val * lineH).toFixed(2);
        const strip = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<span style="display:block;height:${lineH}px;line-height:${lineH}px;">${d}</span>`).join('');
        return `<span style="display:inline-block;height:${lineH}px;overflow:hidden;"><span style="display:flex;flex-direction:column;transform:translateY(${ty}px);">${strip}</span></span>`;
      }).join('') + '</span>';
  }

  /** SVG Radial Gauge Arc. */
  function radialGauge(percent, progress, opts = {}) {
    const size = opts.size || 240;
    const stroke = opts.stroke || 18;
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    const p = easeOutExpo(clamp(progress));
    const val = clamp(percent, 0, 100) * p;
    const dashOff = circ * (1 - val / 100);
    const color = opts.color || 'var(--accent, #1F49A3)';
    const track = opts.track || 'var(--line, #DAE3F0)';
    return `<div style="position:relative;width:${size}px;height:${size}px;display:grid;place-items:center;${opts.style || ''}">` +
      `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);">` +
      `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>` +
      `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${dashOff.toFixed(2)}"/>` +
      '</svg>' +
      `<div style="position:absolute;text-align:center;">` +
      `<div style="font-family:var(--font-num, sans-serif);font-size:${Math.round(size * 0.24)}px;font-weight:900;color:${color};line-height:1;">${Math.round(val)}%</div>` +
      (opts.label ? `<div style="margin-top:6px;font-size:20px;font-weight:700;color:var(--muted, #4D5B76);">${opts.label}</div>` : '') +
      '</div></div>';
  }

  /** SVG Path Draw + Traveling Signal Pulse Dot along a polyline of [x,y] points. */
  function svgFlowLine(points, progress, opts = {}) {
    if (!Array.isArray(points) || points.length < 2) return '';
    const p = easeOutExpo(clamp(progress));
    const color = opts.color || 'var(--accent, #1F49A3)';
    const sw = opts.strokeWidth || 4;
    const d = points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0]} ${pt[1]}`).join(' ');
    // Compute pulse position along segments
    let totalLen = 0;
    const segs = [];
    for (let i = 1; i < points.length; i++) {
      const dx = points[i][0] - points[i - 1][0];
      const dy = points[i][1] - points[i - 1][1];
      const len = Math.hypot(dx, dy);
      segs.push({ a: points[i - 1], b: points[i], len });
      totalLen += len;
    }
    const pulseT = opts.pulseProgress != null ? clamp(opts.pulseProgress) : p;
    let rem = totalLen * pulseT;
    let px = points[0][0], py = points[0][1];
    for (const sg of segs) {
      if (rem <= sg.len || sg === segs[segs.length - 1]) {
        const f = sg.len > 0 ? clamp(rem / sg.len) : 0;
        px = lerp(sg.a[0], sg.b[0], f);
        py = lerp(sg.a[1], sg.b[1], f);
        break;
      }
      rem -= sg.len;
    }
    const showPulse = p > 0.12 && pulseT > 0.02 && pulseT < Math.min(0.99, p);
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 * (1 - p)).toFixed(2)}" opacity="${p > 0.01 ? 1 : 0}"/>` +
      (showPulse ? `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${sw * 2.1}" fill="${color}" opacity="0.22"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${sw * 1.15}" fill="${color}"/>` : '');
  }

  // =========================================================================
  // 6. BENTO SPOTLIGHT, MARQUEE, CHAPTER OPENER & LIVE UI MOCKUP
  // =========================================================================

  /** Bento Grid cell with restrained hairline surface (or borderless editorial mode). */
  function bentoCell(html, isActive, opts = {}) {
    const span = opts.span || 6;
    const accent = opts.accent || 'var(--accent, #1F49A3)';
    const op = isActive ? 1 : (opts.inactiveOpacity ?? 0.42);
    const radius = opts.borderless ? '0px' : 'var(--wm-radius, 14px)';
    const bg = opts.borderless ? 'transparent' : 'var(--surface, #FFFFFF)';
    const border = opts.borderless
      ? `border-top:${isActive ? '2px solid ' + accent : '1px solid var(--line, #DAE3F0)'};`
      : `border:1px solid ${isActive ? accent : 'var(--line, #DAE3F0)'};`;
    const shadow = opts.borderless ? 'none' : (isActive ? 'var(--wm-shadow, 0 8px 24px rgba(15,23,42,0.06))' : 'none');
    return `<div data-wm-check="1" style="grid-column:span ${span};border-radius:${radius};padding:${opts.borderless ? '20px 8px' : '24px 28px'};background:${bg};${border}box-shadow:${shadow};opacity:${op};transform:scale(${isActive ? '1' : '0.99'});${opts.style || ''}">${html}</div>`;
  }

  /** Subtle dual-row deterministic marquee ribbon for atmosphere/keyword walls. */
  function marquee(words, sT, opts = {}) {
    const speed = opts.speed || 55;
    const dir = opts.reverse ? 1 : -1;
    const offset = ((sT * speed) % 1200) * dir;
    const repeated = [...words, ...words, ...words];
    return `<div style="width:100%;overflow:hidden;mask-image:linear-gradient(90deg,transparent,black 10%,black 90%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,black 10%,black 90%,transparent);${opts.style || ''}">` +
      `<div style="display:inline-flex;gap:18px;white-space:nowrap;transform:translateX(${offset.toFixed(1)}px);">` +
      repeated.map(w => `<span style="padding:10px 22px;border-radius:999px;background:${opts.chipBg || 'rgba(31,73,163,0.07)'};color:${opts.color || 'var(--muted, #4D5B76)'};font-size:${opts.size || 22}px;font-weight:800;">${escHtml(w)}</span>`).join('') +
      '</div></div>';
  }

  /** Kinetic Chapter Opener with oversized number + mask title + sweeping rule. */
  function chapterOpener(numStr, title, subtitle, sT, at = 0, opts = {}) {
    const accent = opts.accent || 'var(--accent, #1F49A3)';
    const ruleP = prog(sT, at + 0.15, 0.65, easeOutExpo);
    const numP = prog(sT, at, 0.5, easeOutQuint);
    return `<div style="position:relative;padding:24px 0;${opts.style || ''}">` +
      `<div style="font-family:var(--font-num, sans-serif);font-size:132px;font-weight:900;line-height:0.95;color:${accent};opacity:${(numP * 0.16).toFixed(3)};transform:translateY(${((1 - numP) * 32).toFixed(1)}px);margin-bottom:-28px;">${escHtml(numStr)}</div>` +
      `<div style="font-size:58px;font-weight:900;color:var(--ink, #182238);line-height:1.18;">${maskLine(title, sT, at + 0.08, { dur: 0.55 })}</div>` +
      `<div style="margin:22px 0;height:4px;width:${(ruleP * 320).toFixed(1)}px;border-radius:2px;background:${accent};"></div>` +
      (subtitle ? `<div style="font-size:26px;font-weight:600;color:var(--muted, #4D5B76);line-height:1.5;">${maskLine(subtitle, sT, at + 0.28, { dur: 0.5 })}</div>` : '') +
      '</div>';
  }

  /** Minimal Live UI Phone/Chat Mockup for WeChat/Mini-Program scripts. */
  function chatMockup(messages, sT, opts = {}) {
    const w = opts.width || 560;
    const title = opts.title || '门店沟通示范';
    const bubbles = messages.map(m => {
      const p = prog(sT, m.at ?? 0, 0.42, easeOutQuint);
      if (p <= 0.01) return '';
      const isRight = m.side === 'right';
      return `<div style="display:flex;justify-content:${isRight ? 'flex-end' : 'flex-start'};opacity:${p.toFixed(3)};transform:translateY(${((1 - p) * 16).toFixed(1)}px);">` +
        `<div style="max-width:82%;padding:14px 20px;border-radius:18px;font-size:22px;font-weight:700;line-height:1.45;background:${isRight ? 'var(--accent, #1F49A3)' : '#F1F5FA'};color:${isRight ? '#FFFFFF' : 'var(--ink, #182238)'};">${m.text}</div>` +
        '</div>';
    }).join('');
    return `<div data-wm-check="1" style="width:${w}px;border-radius:28px;background:var(--surface, #FFFFFF);border:2px solid var(--line, #DAE3F0);box-shadow:0 22px 48px rgba(24,34,56,0.10);overflow:hidden;${opts.style || ''}">` +
      `<div style="padding:16px 24px;background:var(--surface-soft, #F7F9FD);border-bottom:1.5px solid var(--line, #DAE3F0);font-size:20px;font-weight:900;color:var(--ink, #182238);display:flex;align-items:center;justify-content:space-between;"><span>${escHtml(title)}</span><span style="width:10px;height:10px;border-radius:50%;background:var(--ok, #1D7A58);"></span></div>` +
      `<div style="padding:24px;display:flex;flex-direction:column;gap:14px;min-height:${opts.minHeight || 320}px;">${bubbles}</div>` +
      '</div>';
  }

  // =========================================================================
  // 7. v11.0.0 HIGH-CEILING PRIMITIVES (Charts, 3D Device, UI Walkthrough, Graphs, Media)
  // =========================================================================

  /**
   * Waterfall / Bridge Chart for pricing, subsidy, cost & profit breakdowns.
   * items: [{ label, value, type?: 'start'|'add'|'sub'|'total', display?, note?, color? }]
   */
  function waterfallChart(items, sT, at = 0, opts = {}) {
    if (!Array.isArray(items) || !items.length) return '';
    const w = opts.width || 1120;
    const h = opts.height || 430;
    const padL = 56, padR = 36, padT = 66, padB = 78;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const stepDelay = opts.stagger ?? 0.24;

    let running = 0;
    const bars = items.map((it, idx) => {
      const type = it.type || (idx === 0 ? 'start' : (idx === items.length - 1 ? 'total' : (Number(it.value) >= 0 ? 'add' : 'sub')));
      const val = Number(it.value) || 0;
      let y0, y1;
      if (type === 'start' || type === 'total') {
        y0 = 0;
        y1 = val;
        running = val;
      } else {
        y0 = running;
        y1 = running + val;
        running = y1;
      }
      return { ...it, type, val, y0, y1 };
    });

    let maxV = Math.max(1, ...bars.flatMap(b => [b.y0, b.y1]));
    let minV = Math.min(0, ...bars.flatMap(b => [b.y0, b.y1]));
    const span = Math.max(1, maxV - minV);
    maxV += span * 0.08;
    const toY = v => padT + plotH * (1 - (v - minV) / (maxV - minV));
    const zeroY = toY(0);

    const colW = plotW / bars.length;
    const barW = Math.min(116, Math.max(46, colW * 0.52));

    let svg = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;width:100%;height:auto;overflow:visible;">`;
    // Subtle horizontal gridlines
    for (let g = 0; g <= 3; g++) {
      const gy = padT + (plotH * g) / 3;
      svg += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${w - padR}" y2="${gy.toFixed(1)}" stroke="var(--line, #DAE3F0)" stroke-width="1.2" stroke-dasharray="6 6" opacity="0.72"/>`;
    }
    svg += `<line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${w - padR}" y2="${zeroY.toFixed(1)}" stroke="var(--line-strong, #BCC9DE)" stroke-width="2"/>`;

    // Connector lines & bars
    bars.forEach((b, i) => {
      const cx = padL + colW * (i + 0.5);
      const bx = cx - barW / 2;
      const pRaw = spring(sT, b.at != null ? b.at : at + i * stepDelay, { preset: 'snappy', clamp: false });
      const p = clamp(pRaw, 0, 1.06);
      const vis = p > 0.01 ? 1 : 0;
      const topTarget = toY(Math.max(b.y0, b.y1));
      const botTarget = toY(Math.min(b.y0, b.y1));
      const barH = Math.max(6, botTarget - topTarget);
      const isNeg = b.type === 'sub' || (b.type !== 'start' && b.type !== 'total' && b.val < 0);
      const curH = Math.max(0, barH * Math.max(0, p));
      const curY = isNeg ? topTarget : (botTarget - curH);

      const defaultCol = b.type === 'total'
        ? 'var(--ok, #1D7A58)'
        : (b.type === 'start'
          ? 'var(--accent, #1F49A3)'
          : (isNeg ? 'var(--error, #B32642)' : 'var(--gold, #C97D20)'));
      const fill = b.color || defaultCol;

      // Dashed bridge connector from previous bar's ending level
      if (i > 0) {
        const prevCx = padL + colW * (i - 0.5);
        const connY = toY(bars[i - 1].y1);
        const prevAt = bars[i - 1].at != null ? bars[i - 1].at : at + (i - 1) * stepDelay;
        const curAt = b.at != null ? b.at : at + i * stepDelay;
        const connP = prog(sT, prevAt + (curAt - prevAt) * 0.55, 0.28, easeOutExpo);
        if (connP > 0.01) {
          const xStart = prevCx + barW / 2 + 4;
          const xEnd = lerp(xStart, bx - 4, connP);
          svg += `<line x1="${xStart.toFixed(1)}" y1="${connY.toFixed(1)}" x2="${xEnd.toFixed(1)}" y2="${connY.toFixed(1)}" stroke="var(--faint, #8491A8)" stroke-width="2" stroke-dasharray="5 5" opacity="0.85"/>`;
        }
      }

      if (vis) {
        const op = clamp(pRaw * 2.2);
        svg += `<rect x="${bx.toFixed(1)}" y="${curY.toFixed(1)}" width="${barW.toFixed(1)}" height="${curH.toFixed(1)}" rx="12" fill="${fill}" opacity="${op.toFixed(3)}"/>`;
        // Subtle top highlight sheen on bar
        svg += `<rect x="${(bx + 3).toFixed(1)}" y="${(curY + 3).toFixed(1)}" width="${Math.max(0, barW - 6).toFixed(1)}" height="${Math.min(10, curH * 0.35).toFixed(1)}" rx="6" fill="#FFFFFF" opacity="${(op * 0.22).toFixed(3)}"/>`;
        const valText = b.display ?? (b.type === 'start' || b.type === 'total' ? String(b.val) : (b.val > 0 ? `+${b.val}` : String(b.val)));
        const labelY = Math.max(28, topTarget - 16);
        svg += `<text x="${cx.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" fill="${fill}" font-family="var(--font-num, sans-serif)" font-size="26" font-weight="900" opacity="${op.toFixed(3)}">${escHtml(valText)}</text>`;
      }
      // X-axis label
      const lblOp = prog(sT, b.at != null ? b.at - 0.18 : at + i * stepDelay * 0.6, 0.3, easeOutQuint);
      svg += `<text x="${cx.toFixed(1)}" y="${(h - 38).toFixed(1)}" text-anchor="middle" fill="var(--ink, #182238)" font-family="var(--font-sans, sans-serif)" font-size="21" font-weight="800" opacity="${(0.3 + 0.7 * lblOp).toFixed(3)}">${escHtml(b.label)}</text>`;
      if (b.note) {
        svg += `<text x="${cx.toFixed(1)}" y="${(h - 12).toFixed(1)}" text-anchor="middle" fill="var(--muted, #4D5B76)" font-family="var(--font-sans, sans-serif)" font-size="17" font-weight="700" opacity="${(0.25 + 0.75 * lblOp).toFixed(3)}">${escHtml(b.note)}</text>`;
      }
    });
    svg += '</svg>';
    return `<div class="wm-waterfall" data-wm-check="1" style="width:100%;${opts.style || ''}">${svg}</div>`;
  }

  /**
   * Smooth SVG Trend / Area Chart with traveling glow cursor & live floating value pill.
   * series: [{ label, value, display?, note? }]
   */
  function trendChart(series, sT, at = 0, opts = {}) {
    const pts = Array.isArray(series) ? series : (series?.points || []);
    if (pts.length < 2) return '';
    const w = opts.width || 1040;
    const h = opts.height || 390;
    const dur = opts.dur || 1.6;
    const padL = 62, padR = 54, padT = 74, padB = 64;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const accent = opts.color || 'var(--accent, #1F49A3)';
    const uid = opts.id || `tc_${pts.length}_${Math.round(w)}`;
    const p = prog(sT, at, dur, easeInOutCubic);

    const vals = pts.map(pt => Number(pt.value) || 0);
    const minV = opts.min != null ? opts.min : Math.min(...vals) * 0.85;
    const maxV = opts.max != null ? opts.max : Math.max(...vals) * 1.12;
    const span = Math.max(1e-3, maxV - minV);

    const coords = pts.map((pt, i) => ({
      ...pt,
      x: padL + (plotW * i) / (pts.length - 1),
      y: padT + plotH * (1 - ((Number(pt.value) || 0) - minV) / span),
    }));

    // Build smooth Catmull-Rom cubic Bezier segments
    const segs = [];
    let lineD = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[Math.max(0, i - 1)];
      const p1 = coords[i];
      const p2 = coords[i + 1];
      const p3 = coords[Math.min(coords.length - 1, i + 2)];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      segs.push({ p1, cp1: { x: cp1x, y: cp1y }, cp2: { x: cp2x, y: cp2y }, p2 });
      lineD += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    const baseY = padT + plotH;
    const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`;

    // Evaluate exact point along active segment at progress p
    const fIdx = clamp(p, 0, 1) * segs.length;
    const segI = Math.min(segs.length - 1, Math.floor(fIdx));
    const u = fIdx >= segs.length ? 1 : (fIdx - segI);
    const sg = segs[segI];
    const omt = 1 - u;
    const curX = omt * omt * omt * sg.p1.x + 3 * omt * omt * u * sg.cp1.x + 3 * omt * u * u * sg.cp2.x + u * u * u * sg.p2.x;
    const curY = omt * omt * omt * sg.p1.y + 3 * omt * omt * u * sg.cp1.y + 3 * omt * u * u * sg.cp2.y + u * u * u * sg.p2.y;
    const curVal = lerp(Number(sg.p1.value) || 0, Number(sg.p2.value) || 0, u);
    const nearestIdx = Math.min(coords.length - 1, Math.round(clamp(p, 0, 1) * (coords.length - 1)));
    const curDisplay = opts.formatValue
      ? opts.formatValue(curVal, coords[nearestIdx])
      : `${Math.round(curVal)}${opts.unit || ''}`;

    const clipW = Math.max(0, curX - padL + 4);
    let svg = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;width:100%;height:auto;overflow:visible;">` +
      `<defs>` +
      `<linearGradient id="${uid}_grad" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>` +
      `<stop offset="100%" stop-color="${accent}" stop-opacity="0.02"/>` +
      `</linearGradient>` +
      `<clipPath id="${uid}_clip"><rect x="${padL - 4}" y="0" width="${clipW.toFixed(1)}" height="${h}"/></clipPath>` +
      `</defs>`;

    for (let g = 0; g <= 3; g++) {
      const gy = padT + (plotH * g) / 3;
      svg += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${w - padR}" y2="${gy.toFixed(1)}" stroke="var(--line, #DAE3F0)" stroke-width="1.2" stroke-dasharray="6 6" opacity="0.7"/>`;
    }

    if (p > 0.01) {
      svg += `<path d="${areaD}" fill="url(#${uid}_grad)" clip-path="url(#${uid}_clip)"/>`;
      svg += `<path d="${lineD}" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round" clip-path="url(#${uid}_clip)"/>`;
      // Milestone dots already passed
      coords.forEach((c, i) => {
        const thresh = i / (coords.length - 1);
        if (p + 0.01 >= thresh) {
          svg += `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="6" fill="var(--surface, #FFFFFF)" stroke="${accent}" stroke-width="3.5"/>`;
        }
      });
      // Active traveling cursor + vertical hairline + floating callout pill
      svg += `<line x1="${curX.toFixed(1)}" y1="${curY.toFixed(1)}" x2="${curX.toFixed(1)}" y2="${baseY.toFixed(1)}" stroke="${accent}" stroke-width="2" stroke-dasharray="4 4" opacity="0.55"/>`;
      svg += `<circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="17" fill="${accent}" opacity="0.22"/>`;
      svg += `<circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="8" fill="${accent}" stroke="var(--surface, #FFFFFF)" stroke-width="3"/>`;
      const pillW = Math.max(96, String(curDisplay).length * 16 + 34);
      const pillX = clamp(curX - pillW / 2, padL, w - padR - pillW);
      const pillY = Math.max(8, curY - 58);
      svg += `<rect x="${pillX.toFixed(1)}" y="${pillY.toFixed(1)}" width="${pillW}" height="40" rx="12" fill="${accent}"/>`;
      svg += `<text x="${(pillX + pillW / 2).toFixed(1)}" y="${(pillY + 26).toFixed(1)}" text-anchor="middle" fill="#FFFFFF" font-family="var(--font-num, sans-serif)" font-size="22" font-weight="900">${escHtml(curDisplay)}</text>`;
    }

    coords.forEach((c, i) => {
      const isReached = p + 0.02 >= i / (coords.length - 1);
      svg += `<text x="${c.x.toFixed(1)}" y="${(h - 18).toFixed(1)}" text-anchor="middle" fill="${isReached ? 'var(--ink, #182238)' : 'var(--muted, #4D5B76)'}" font-family="var(--font-sans, sans-serif)" font-size="20" font-weight="${isReached ? 800 : 600}">${escHtml(c.label)}</text>`;
    });
    svg += '</svg>';
    return `<div class="wm-trend-chart" data-wm-check="1" style="width:100%;${opts.style || ''}">${svg}</div>`;
  }

  /**
   * Conversion / Process Funnel Flow with tapered stages & drop-off rate badges.
   * stages: [{ label, value, display?, rate?, note?, accent? }]
   */
  function funnelFlow(stages, sT, at = 0, opts = {}) {
    if (!Array.isArray(stages) || !stages.length) return '';
    const maxVal = Math.max(1, ...stages.map(s => Number(s.value) || 0));
    const stepDelay = opts.stagger ?? 0.22;
    const rows = stages.map((st, i) => {
      const sp = clamp(spring(sT, st.at != null ? st.at : at + i * stepDelay, { preset: 'snappy' }), 0, 1.05);
      const pct = Math.max(18, Math.round(((Number(st.value) || 0) / maxVal) * 100));
      const wPct = (pct * clamp(sp, 0, 1)).toFixed(1);
      const col = st.accent || (i === stages.length - 1 ? 'var(--ok, #1D7A58)' : 'var(--accent, #1F49A3)');
      const alpha = (1 - i * 0.11).toFixed(2);
      const op = clamp(sp * 2.5);
      const noteInside = st.note && pct >= 66;
      const noteOutside = st.note && pct < 66;
      return `<div style="display:grid;grid-template-columns:200px 1fr 110px;align-items:center;gap:20px;opacity:${op.toFixed(3)};">` +
        `<div style="font-size:22px;font-weight:800;color:var(--ink, #182238);text-align:right;">${escHtml(st.label)}</div>` +
        `<div style="position:relative;height:52px;background:var(--line, #DAE3F0);border-radius:14px;overflow:hidden;display:flex;align-items:center;">` +
        `<div style="height:100%;width:${wPct}%;background:${col};opacity:${alpha};border-radius:14px;display:flex;align-items:center;justify-content:space-between;padding:0 18px;color:#FFFFFF;font-size:21px;font-weight:900;white-space:nowrap;">` +
        `<span>${escHtml(st.display ?? st.value)}</span>` +
        (noteInside ? `<span style="font-size:17px;font-weight:700;color:rgba(255,255,255,0.88);margin-left:12px;">${escHtml(st.note)}</span>` : '') +
        `</div>` +
        (noteOutside ? `<span style="margin-left:14px;font-size:18px;font-weight:700;color:var(--muted, #4D5B76);white-space:nowrap;">${escHtml(st.note)}</span>` : '') +
        `</div>` +
        `<div style="font-family:var(--font-num, sans-serif);font-size:23px;font-weight:900;color:${col};">${escHtml(st.rate || `${pct}%`)}</div>` +
        `</div>`;
    }).join('');
    return `<div class="wm-funnel" data-wm-check="1" style="display:flex;flex-direction:column;gap:16px;width:100%;${opts.style || ''}">${rows}</div>`;
  }

  /**
   * CSS 3D Floating Device Showcase (iPhone / iPad / MacBook) with specular light sweep.
   */
  function deviceShowcase(screenHtml, sT, opts = {}) {
    const dev = opts.device || 'iphone';
    const at = opts.at ?? 0;
    const enter = spring(sT, at, { preset: 'smooth' });
    const baseTiltY = opts.tiltY ?? (dev === 'macbook' ? -10 : -14);
    const baseTiltX = opts.tiltX ?? (dev === 'macbook' ? 5 : 4);
    const rotY = lerp(baseTiltY - 14, baseTiltY, clamp(enter, 0, 1.05)) + Math.sin(sT * 1.1) * (opts.sway ?? 2.2);
    const rotX = lerp(baseTiltX + 6, baseTiltX, clamp(enter, 0, 1.05)) + Math.cos(sT * 0.9) * 1.1;
    const ty = lerp(42, 0, clamp(enter, 0, 1.05)) + Math.sin(sT * 1.4) * (opts.floatAmp ?? 5);
    const sheenPos = (((sT * (opts.sheenSpeed ?? 0.42)) % 1.8) - 0.4) * 140;
    const isPhone = dev === 'iphone';
    const isMac = dev === 'macbook';
    const w = opts.width || (isPhone ? 360 : (isMac ? 760 : 620));
    const h = opts.height || (isPhone ? 680 : (isMac ? 470 : 460));
    const radius = isPhone ? 52 : (isMac ? 22 : 34);
    const bezel = isPhone ? 12 : (isMac ? 14 : 16);
    const frameBg = opts.bezelTheme === 'silver'
      ? 'linear-gradient(145deg, #E2E8F0, #94A3B8)'
      : 'linear-gradient(145deg, #2B3448, #0F172A)';

    const island = isPhone
      ? `<div style="position:absolute;top:14px;left:50%;transform:translateX(-50%);width:104px;height:26px;border-radius:999px;background:#090D16;z-index:8;"></div>`
      : (isMac ? `<div style="position:absolute;top:0;left:50%;transform:translateX(-50%);width:96px;height:18px;border-radius:0 0 10px 10px;background:#090D16;z-index:8;"></div>` : '');

    const macBase = isMac
      ? `<div style="width:${Math.round(w * 1.12)}px;height:18px;margin:-2px auto 0;border-radius:2px 2px 14px 14px;background:linear-gradient(180deg, #CBD5E1, #64748B);box-shadow:0 24px 48px rgba(0,0,0,0.32);"></div>`
      : '';

    return `<div class="wm-device-stage" style="perspective:1800px;display:inline-flex;flex-direction:column;align-items:center;opacity:${clamp(enter * 2).toFixed(3)};${opts.style || ''}">` +
      `<div style="transform-style:preserve-3d;transform:translateY(${ty.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg);">` +
      `<div style="position:relative;width:${w}px;height:${h}px;padding:${bezel}px;border-radius:${radius}px;background:${frameBg};box-shadow:0 36px 76px rgba(10,18,36,0.34), inset 0 1px 2px rgba(255,255,255,0.38);">` +
      `<div style="position:relative;width:100%;height:100%;border-radius:${radius - bezel + 2}px;overflow:hidden;background:var(--surface, #FFFFFF);">` +
      island +
      `<div style="position:relative;z-index:2;width:100%;height:100%;">${screenHtml}</div>` +
      `<div style="position:absolute;inset:-20%;z-index:7;pointer-events:none;background:linear-gradient(115deg, transparent 36%, rgba(255,255,255,0.22) 48%, rgba(255,255,255,0.05) 54%, transparent 64%);transform:translateX(${sheenPos.toFixed(1)}%);"></div>` +
      `</div></div>${macBase}</div></div>`;
  }

  /**
   * Interactive UI Walkthrough with animated cursor path, click ripples, magnifying loupe & Toast.
   * actions: [{ at, x, y, type?: 'move'|'click'|'focus', dur?, loupe?: boolean, toast?, label? }]
   */
  function uiWalkthrough(screenHtml, actions, sT, opts = {}) {
    const w = opts.width || 860;
    const h = opts.height || 520;
    const list = Array.isArray(actions) ? actions : [];
    let cx = list[0]?.x ?? w * 0.5;
    let cy = list[0]?.y ?? h * 0.5;
    let activeClick = null;
    let activeLoupe = null;
    let activeToast = null;

    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      const tStart = a.at ?? 0;
      const dur = a.dur ?? 0.45;
      if (sT < tStart) break;
      const prev = i > 0 ? list[i - 1] : { x: cx, y: cy };
      const u = easeInOutCubic(clamp((sT - tStart) / Math.max(0.08, dur)));
      cx = lerp(prev.x ?? cx, a.x, u);
      cy = lerp(prev.y ?? cy, a.y, u);
      if (a.type === 'click' && sT >= tStart + dur * 0.7) {
        const dtClick = sT - (tStart + dur * 0.7);
        if (dtClick >= 0 && dtClick < 0.75) {
          activeClick = { x: a.x, y: a.y, p: dtClick / 0.75 };
        }
      }
      if (a.loupe && sT >= tStart + dur * 0.6) {
        const lp = spring(sT, tStart + dur * 0.6, { preset: 'snappy' });
        activeLoupe = { x: a.x, y: a.y, scale: a.loupeScale || 1.32, r: a.loupeRadius || 96, label: a.label || '', p: clamp(lp, 0, 1.05) };
      } else if (!a.loupe && sT >= tStart + dur) {
        activeLoupe = null;
      }
      if (a.toast && sT >= tStart + dur * 0.75) {
        const tp = spring(sT, tStart + dur * 0.75, { preset: 'bouncy' });
        activeToast = { text: a.toast, color: a.toastColor || 'var(--ok, #1D7A58)', p: clamp(tp, 0, 1.08) };
      }
    }

    const rippleHtml = activeClick
      ? `<div style="position:absolute;left:${activeClick.x}px;top:${activeClick.y}px;width:${(28 + activeClick.p * 74).toFixed(1)}px;height:${(28 + activeClick.p * 74).toFixed(1)}px;border-radius:50%;border:3.5px solid var(--accent, #1F49A3);transform:translate(-50%,-50%);opacity:${(1 - activeClick.p).toFixed(3)};pointer-events:none;z-index:12;"></div>`
      : '';

    const loupeHtml = activeLoupe
      ? (() => {
        const d = activeLoupe.r * 2;
        const sc = activeLoupe.scale;
        const innerX = activeLoupe.r - activeLoupe.x * sc;
        const innerY = activeLoupe.r - activeLoupe.y * sc;
        const flipLeft = (activeLoupe.x + activeLoupe.r + 220) > w;
        const lblStyle = flipLeft
          ? `right:${(w - (activeLoupe.x - activeLoupe.r) + 14).toFixed(1)}px;top:${(activeLoupe.y - 22).toFixed(1)}px;`
          : `left:${(activeLoupe.x + activeLoupe.r + 14).toFixed(1)}px;top:${(activeLoupe.y - 22).toFixed(1)}px;`;
        return `<div style="position:absolute;left:${(activeLoupe.x - activeLoupe.r).toFixed(1)}px;top:${(activeLoupe.y - activeLoupe.r).toFixed(1)}px;width:${d}px;height:${d}px;border-radius:50%;overflow:hidden;border:4px solid var(--accent, #1F49A3);box-shadow:0 18px 42px rgba(15,23,42,0.28);transform:scale(${activeLoupe.p.toFixed(3)});z-index:14;background:var(--surface, #FFFFFF);pointer-events:none;">` +
          `<div style="position:absolute;left:${innerX.toFixed(1)}px;top:${innerY.toFixed(1)}px;width:${w}px;height:${h}px;transform:scale(${sc});transform-origin:0 0;">${screenHtml}</div>` +
          `</div>` +
          (activeLoupe.label ? `<div style="position:absolute;${lblStyle}padding:8px 16px;border-radius:12px;background:var(--accent, #1F49A3);color:#FFFFFF;font-size:19px;font-weight:800;white-space:nowrap;box-shadow:0 10px 24px rgba(15,23,42,0.22);z-index:15;opacity:${clamp(activeLoupe.p).toFixed(3)};">${escHtml(activeLoupe.label)}</div>` : '');
      })()
      : '';

    const toastHtml = activeToast
      ? `<div style="position:absolute;right:24px;top:24px;padding:12px 22px;border-radius:14px;background:${activeToast.color};color:#FFFFFF;font-size:20px;font-weight:800;box-shadow:0 14px 32px rgba(15,23,42,0.24);transform:translateY(${((1 - activeToast.p) * -20).toFixed(1)}px) scale(${(0.92 + 0.08 * activeToast.p).toFixed(3)});opacity:${clamp(activeToast.p * 2).toFixed(3)};z-index:16;">✓ ${escHtml(activeToast.text)}</div>`
      : '';

    const cursorSvg = `<svg width="34" height="34" viewBox="0 0 34 34" style="position:absolute;left:${cx.toFixed(1)}px;top:${cy.toFixed(1)}px;z-index:18;pointer-events:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.3));">` +
      `<path d="M4 3 L4 27 L11 20 L16 30 L20 28 L15 18 L25 18 Z" fill="#111827" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round"/></svg>`;

    return `<div class="wm-ui-walkthrough" data-wm-check="1" style="position:relative;width:${w}px;height:${h}px;border-radius:22px;overflow:hidden;background:var(--surface, #FFFFFF);border:2px solid var(--line, #DAE3F0);box-shadow:0 24px 56px rgba(15,23,42,0.14);${opts.style || ''}">` +
      `<div style="position:relative;width:100%;height:100%;">${screenHtml}</div>` +
      rippleHtml + loupeHtml + toastHtml + cursorSvg +
      `</div>`;
  }

  /**
   * Curved Bezier Collaboration / Architecture Node Graph with automatic node-avoiding edge labels
   * and glowing traveling signal packets (v11.1.0 collision-safe routing).
   * nodes: [{ id, x, y, title, sub?, at?, accent?, width?, height?, active? }]
   * edges: [{ from, to, at?, dur?, label?, color?, curve?: number, pulse?: boolean, labelT?: number }]
   */
  function nodeGraph(nodes, edges, sT, opts = {}) {
    const w = opts.width || 1560;
    const h = opts.height || 520;
    const nodeList = Array.isArray(nodes) ? nodes : [];
    const byId = new Map(nodeList.map(n => [n.id, n]));
    const uid = opts.id || `ng_${nodeList.length}`;

    // Estimate each node's screen bounding box for collision-safe edge label placement
    const nodeBoxes = nodeList.map(n => {
      const nw = n.width || 248;
      const nh = n.height || (n.sub ? 112 : 76);
      return {
        id: n.id,
        left: n.x - nw / 2 - 12,
        right: n.x + nw / 2 + 12,
        top: n.y - nh / 2 - 12,
        bottom: n.y + nh / 2 + 12,
      };
    });
    const rectOverlapsAny = (rect, boxes) => boxes.some(b =>
      rect.left < b.right && rect.right > b.left && rect.top < b.bottom && rect.bottom > b.top
    );
    const placedLabels = [];

    let svg = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:1;">` +
      `<defs><marker id="${uid}_arr" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M 1 1 L 11 6 L 1 11 z" fill="var(--accent, #1F49A3)"/></marker></defs>`;

    const labelHtmlList = [];

    // Clip a ray from node center toward target (tx, ty) to the node's outer perimeter + margin
    // so edges NEVER pass behind translucent Liquid Glass / Hand-Drawn node cards!
    const clipToBoxEdge = (node, tx, ty, margin = 6) => {
      const hw = (node.width || 248) / 2 + margin;
      const hh = (node.height || (node.sub ? 112 : 76)) / 2 + margin;
      const dx = tx - node.x;
      const dy = ty - node.y;
      if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) return { x: node.x, y: node.y };
      const sx = Math.abs(dx) > 1e-3 ? hw / Math.abs(dx) : Infinity;
      const sy = Math.abs(dy) > 1e-3 ? hh / Math.abs(dy) : Infinity;
      const k = Math.min(sx, sy, 1);
      return { x: node.x + dx * k, y: node.y + dy * k };
    };

    (edges || []).forEach((e, eIdx) => {
      const a = byId.get(e.from);
      const b = byId.get(e.to);
      if (!a || !b) return;
      const p = prog(sT, e.at ?? 0, e.dur ?? 0.65, easeOutExpo);
      if (p <= 0.01) return;
      const col = e.color || 'var(--accent, #1F49A3)';
      const curve = e.curve ?? -64;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 + curve;
      const pA = clipToBoxEdge(a, mx, my, 6);
      const pB = clipToBoxEdge(b, mx, my, 8);
      const d = `M ${pA.x.toFixed(1)} ${pA.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${pB.x.toFixed(1)} ${pB.y.toFixed(1)}`;
      svg += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${e.strokeWidth || 3.5}" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 * (1 - p)).toFixed(2)}" marker-end="url(#${uid}_arr)" opacity="0.88"/>`;
      if (e.pulse !== false && p > 0.25) {
        const pt = ((sT - (e.at ?? 0)) * (e.pulseSpeed || 0.72)) % 1;
        if (pt < p) {
          const omt = 1 - pt;
          const px = omt * omt * pA.x + 2 * omt * pt * mx + pt * pt * pB.x;
          const py = omt * omt * pA.y + 2 * omt * pt * my + pt * pt * pB.y;
          svg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="10" fill="${col}" opacity="0.22"/>`;
          svg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.8" fill="${col}"/>`;
        }
      }
      if (e.label && p > 0.5) {
        const lop = clamp((p - 0.5) * 2).toFixed(3);
        const bw = Math.max(88, String(e.label).length * 19 + 30);
        const bh = 34;
        const evalQ = u => {
          const om = 1 - u;
          return {
            x: om * om * pA.x + 2 * om * u * mx + u * u * pB.x,
            y: om * om * pA.y + 2 * om * u * my + u * u * pB.y,
          };
        };
        const tCands = e.labelT != null ? [e.labelT, 0.5, 0.35, 0.65] : [0.5, 0.38, 0.62, 0.28, 0.72];
        const dyCands = [0, -28, 28, -56, 56, -84, 84];
        let best = null;
        const obstacles = [...nodeBoxes, ...placedLabels];
        outer: for (const dy of dyCands) {
          for (const tc of tCands) {
            const pt = evalQ(tc);
            const cx = clamp(pt.x, bw / 2 + 8, w - bw / 2 - 8);
            const cy = clamp(pt.y + dy, bh / 2 + 6, h - bh / 2 - 6);
            const cand = { left: cx - bw / 2, right: cx + bw / 2, top: cy - bh / 2, bottom: cy + bh / 2, cx, cy };
            if (!rectOverlapsAny(cand, obstacles)) {
              best = cand;
              break outer;
            }
            if (!best) best = cand;
          }
        }
        placedLabels.push({ left: best.left - 6, right: best.right + 6, top: best.top - 6, bottom: best.bottom + 6 });
        labelHtmlList.push(
          `<div class="wm-edge-label" data-wm-box="1" data-rec="${uid}_el_${eIdx}" style="position:absolute;left:${best.cx.toFixed(1)}px;top:${best.cy.toFixed(1)}px;transform:translate(-50%,-50%);padding:4px 14px;border-radius:var(--wm-pill-radius, 999px);background:var(--surface, #FFFFFF);border:1.5px solid ${col};color:${col};font-size:17px;font-weight:800;white-space:nowrap;opacity:${lop};z-index:6;pointer-events:none;">${escHtml(e.label)}</div>`
        );
      }
    });
    svg += '</svg>';

    const nodesHtml = nodeList.map((n, nIdx) => {
      const sp = spring(sT, n.at ?? 0, { preset: 'snappy' });
      if (sp <= 0.01) return '';
      const nw = n.width || 248;
      const col = n.accent || 'var(--accent, #1F49A3)';
      const isAct = n.active !== false;
      const sc = lerp(0.88, 1, clamp(sp, 0, 1.05));
      return `<div class="wm-node-card" data-wm-box="1" data-rec="${uid}_nd_${nIdx}" style="position:absolute;left:${n.x}px;top:${n.y}px;width:${nw}px;transform:translate(-50%,-50%) scale(${sc.toFixed(3)});padding:18px 22px;border-radius:var(--wm-radius, 12px);background:var(--surface, #FFFFFF);border:1.5px solid ${isAct ? col : 'var(--line, #DAE3F0)'};box-shadow:${isAct ? 'var(--wm-shadow, 0 8px 22px rgba(15,23,42,0.08))' : 'none'};opacity:${clamp(sp * 2).toFixed(3)};z-index:4;">` +
        `<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">` +
        `<span style="width:10px;height:10px;border-radius:50%;background:${col};flex:0 0 auto;"></span>` +
        `<span style="font-size:21px;font-weight:900;color:var(--ink, #182238);line-height:1.2;">${n.title}</span>` +
        `</div>` +
        (n.sub ? `<div style="font-size:17px;font-weight:600;color:var(--muted, #4D5B76);line-height:1.45;">${n.sub}</div>` : '') +
        `</div>`;
    }).join('');

    return `<div class="wm-node-graph" data-wm-check="1" style="position:relative;width:${w}px;max-width:100%;height:${h}px;margin:0 auto;${opts.style || ''}">${svg}${nodesHtml}${labelHtmlList.join('')}</div>`;
  }

  /**
   * Animated Row-Spotlight Comparison Matrix with SVG check / cross badges.
   * cols: [{ label, sub?, highlight?, accent? }]
   * rows: [{ metric, cells: [text | { text, status?: 'ok'|'bad'|'warn'|'neutral' }] }]
   */
  function comparisonMatrix(cols, rows, activeRowFloat = 0, opts = {}) {
    const colList = Array.isArray(cols) ? cols : [];
    const rowList = Array.isArray(rows) ? rows : [];
    const gridCols = `220px repeat(${Math.max(1, colList.length)}, 1fr)`;

    const headerHtml = `<div style="display:grid;grid-template-columns:${gridCols};gap:16px;padding:14px 22px;border-bottom:2px solid var(--line, #DAE3F0);">` +
      `<div style="font-size:20px;font-weight:800;color:var(--muted, #4D5B76);">${escHtml(opts.metricHeader || '核心维度')}</div>` +
      colList.map(c => `<div style="font-size:22px;font-weight:900;color:${c.highlight ? (c.accent || 'var(--accent, #1F49A3)') : 'var(--ink, #182238)'};">${escHtml(c.label)}${c.sub ? `<div style="font-size:16px;font-weight:600;color:var(--muted, #4D5B76);margin-top:2px;">${escHtml(c.sub)}</div>` : ''}</div>`).join('') +
      `</div>`;

    const badgeFor = status => {
      if (status === 'ok') return `<span style="display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--ok-soft, #E5F5EE);color:var(--ok, #1D7A58);font-size:16px;font-weight:900;flex:0 0 auto;">✓</span>`;
      if (status === 'bad') return `<span style="display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--error-soft, #FCEBEF);color:var(--error, #B32642);font-size:16px;font-weight:900;flex:0 0 auto;">✕</span>`;
      if (status === 'warn') return `<span style="display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--gold-soft, #FCF3E6);color:var(--gold, #C97D20);font-size:16px;font-weight:900;flex:0 0 auto;">!</span>`;
      return '';
    };

    const bodyHtml = rowList.map((r, i) => {
      const dist = Math.abs(i - activeRowFloat);
      const focus = clamp(1 - dist);
      const isAct = focus > 0.55;
      const op = lerp(0.46, 1.0, focus).toFixed(3);
      return `<div style="display:grid;grid-template-columns:${gridCols};gap:16px;align-items:center;padding:18px 22px;border-radius:16px;background:${isAct ? 'var(--surface, #FFFFFF)' : 'transparent'};border:1.5px solid ${isAct ? 'var(--accent, #1F49A3)' : 'transparent'};box-shadow:${isAct ? '0 14px 32px rgba(15,23,42,0.10)' : 'none'};opacity:${op};transform:scale(${lerp(0.985, 1.0, focus).toFixed(3)});">` +
        `<div style="font-size:22px;font-weight:900;color:var(--ink, #182238);">${escHtml(r.metric)}</div>` +
        (r.cells || []).map(cell => {
          const obj = typeof cell === 'string' ? { text: cell } : (cell || { text: '' });
          const col = obj.status === 'ok' ? 'var(--ok, #1D7A58)' : (obj.status === 'bad' ? 'var(--error, #B32642)' : 'var(--ink, #182238)');
          return `<div style="display:flex;align-items:center;gap:10px;font-size:21px;font-weight:${obj.status === 'ok' ? 800 : 600};color:${col};line-height:1.4;">${badgeFor(obj.status)}<span>${obj.text}</span></div>`;
        }).join('') +
        `</div>`;
    }).join('');

    return `<div class="wm-matrix" data-wm-check="1" style="display:flex;flex-direction:column;gap:8px;width:100%;${opts.style || ''}">${headerHtml}${bodyHtml}</div>`;
  }

  /**
   * High-impact Keynote Stamp / Red-Line Climax Hero with spring slam & expanding halo ring.
   */
  function impactStamp(text, subtext, sT, at = 0, opts = {}) {
    const sp = spring(sT, at, { preset: opts.preset || 'heavy' });
    const haloP = prog(sT, at + 0.04, 0.72, easeOutExpo);
    const subP = prog(sT, at + 0.24, 0.48, easeOutQuint);
    const accent = opts.accent || 'var(--accent, #1F49A3)';
    const sc = lerp(1.34, 1.0, clamp(sp, 0, 1.08));
    const op = clamp(sp * 3.0);
    const ringSize = (180 + haloP * 420).toFixed(1);
    const ringOp = (0.38 * (1 - haloP)).toFixed(3);
    const magicAttr = opts.magic ? ` data-magic="${escHtml(opts.magic)}"` : '';

    return `<div class="wm-impact-stamp" data-wm-check="1" style="position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:36px 24px;${opts.style || ''}">` +
      `<div style="position:absolute;width:${ringSize}px;height:${ringSize}px;border-radius:50%;border:3px solid ${accent};opacity:${ringOp};pointer-events:none;"></div>` +
      (opts.kicker ? `<div style="padding:7px 20px;border-radius:999px;background:${opts.kickerBg || 'var(--accent-soft, #E5EDFA)'};color:${accent};font-size:20px;font-weight:900;letter-spacing:0.06em;margin-bottom:22px;opacity:${op.toFixed(3)};">${escHtml(opts.kicker)}</div>` : '') +
      `<div${magicAttr} style="font-size:${opts.size || 74}px;font-weight:900;line-height:1.12;letter-spacing:-0.02em;color:var(--ink, #182238);transform:scale(${sc.toFixed(3)});opacity:${op.toFixed(3)};">${text}</div>` +
      `<div style="margin:24px 0 18px;height:5px;width:${(prog(sT, at + 0.14, 0.5, easeOutExpo) * 260).toFixed(1)}px;border-radius:3px;background:${accent};"></div>` +
      (subtext ? `<div style="max-width:1100px;font-size:28px;font-weight:700;color:var(--muted, #4D5B76);line-height:1.5;opacity:${subP.toFixed(3)};transform:translateY(${((1 - subP) * 16).toFixed(1)}px);">${subtext}</div>` : '') +
      `</div>`;
  }

  /**
   * Hybrid Media Stage for photos, screen recordings, or AI-generated video B-roll + animated pins.
   * mediaSpec: { type?: 'image'|'video', src, startAt?, rate?, fit?: 'cover'|'contain' }
   * opts.pins: [{ x, y, label, detail?, at?, side?: 'left'|'right', accent? }]
   */
  function mediaStage(mediaSpec, sT, opts = {}) {
    const spec = typeof mediaSpec === 'string' ? { type: 'image', src: mediaSpec } : (mediaSpec || {});
    const w = opts.width || '100%';
    const h = opts.height || 560;
    const radius = opts.radius ?? 26;
    const fit = spec.fit || 'cover';
    const isVideo = spec.type === 'video';
    const videoTime = Math.max(0, (spec.startAt || 0) + sT * (spec.rate || 1));

    const mediaEl = isVideo
      ? `<video muted playsinline preload="auto" src="${escHtml(spec.src)}" data-wm-video-time="${videoTime.toFixed(4)}" style="width:100%;height:100%;object-fit:${fit};display:block;"></video>`
      : (spec.src
        ? `<img src="${escHtml(spec.src)}" style="width:100%;height:100%;object-fit:${fit};display:block;" />`
        : `<div style="width:100%;height:100%;background:${opts.fallbackBg || 'linear-gradient(135deg, #0F172A, #1E3A8A)'};"></div>`);

    const scrim = opts.scrim !== false
      ? `<div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(10,16,30,0.08) 0%, rgba(10,16,30,0.58) 100%);pointer-events:none;"></div>`
      : '';

    const pinsHtml = (opts.pins || []).map(pin => {
      const sp = spring(sT, pin.at ?? 0.2, { preset: 'bouncy' });
      if (sp <= 0.01) return '';
      const col = pin.accent || 'var(--accent, #3B82F6)';
      const isLeft = pin.side === 'left';
      return `<div style="position:absolute;left:${pin.x}%;top:${pin.y}%;transform:translate(-50%,-50%);z-index:6;">` +
        `<div style="width:22px;height:22px;border-radius:50%;background:${col};border:3px solid #FFFFFF;box-shadow:0 0 0 8px rgba(59,130,246,0.28);transform:scale(${clamp(sp, 0, 1.12).toFixed(3)});"></div>` +
        `<div style="position:absolute;top:50%;${isLeft ? 'right:30px;' : 'left:30px;'}transform:translateY(-50%) scale(${clamp(sp, 0, 1.05).toFixed(3)});padding:10px 18px;border-radius:14px;background:rgba(15,23,42,0.88);color:#FFFFFF;border:1px solid rgba(255,255,255,0.2);white-space:nowrap;box-shadow:0 12px 28px rgba(0,0,0,0.32);">` +
        `<div style="font-size:20px;font-weight:900;">${escHtml(pin.label)}</div>` +
        (pin.detail ? `<div style="font-size:16px;font-weight:600;color:rgba(255,255,255,0.78);margin-top:2px;">${escHtml(pin.detail)}</div>` : '') +
        `</div></div>`;
    }).join('');

    const overlayHtml = opts.overlayHtml
      ? `<div style="position:absolute;left:32px;right:32px;bottom:28px;z-index:7;">${opts.overlayHtml}</div>`
      : '';

    return `<div class="wm-media-stage" data-wm-check="1" style="position:relative;width:${typeof w === 'number' ? `${w}px` : w};height:${h}px;border-radius:${radius}px;overflow:hidden;border:1.5px solid var(--line, #DAE3F0);box-shadow:0 24px 56px rgba(15,23,42,0.18);${opts.style || ''}">` +
      mediaEl + scrim + pinsHtml + overlayHtml +
      `</div>`;
  }

  /**
   * Async deterministic frame-ready sync for embedded <video data-wm-video-time> & <img> decode.
   * Returns immediately when no pending media exists.
   */
  async function syncMediaElements(rootEl) {
    if (!rootEl || typeof rootEl.querySelectorAll !== 'function') return true;
    const tasks = [];
    const videos = rootEl.querySelectorAll('video[data-wm-video-time]');
    for (let i = 0; i < videos.length; i++) {
      const v = videos[i];
      const target = Number(v.getAttribute('data-wm-video-time'));
      if (!Number.isFinite(target)) continue;
      tasks.push(new Promise(resolve => {
        const done = () => resolve(true);
        const seekNow = () => {
          const clamped = Number.isFinite(v.duration) && v.duration > 0
            ? Math.min(Math.max(0, target), Math.max(0, v.duration - 0.02))
            : Math.max(0, target);
          if (Math.abs((v.currentTime || 0) - clamped) < 0.008 && v.readyState >= 2) {
            return done();
          }
          const timer = setTimeout(done, 1200);
          v.addEventListener('seeked', () => { clearTimeout(timer); done(); }, { once: true });
          try { v.currentTime = clamped; } catch { clearTimeout(timer); done(); }
        };
        if (v.readyState >= 1) seekNow();
        else {
          const t2 = setTimeout(done, 1500);
          v.addEventListener('loadedmetadata', () => { clearTimeout(t2); seekNow(); }, { once: true });
          v.addEventListener('error', () => { clearTimeout(t2); done(); }, { once: true });
        }
      }));
    }
    const imgs = rootEl.querySelectorAll('img');
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      if (!img.complete) {
        tasks.push(new Promise(resolve => {
          const t = setTimeout(resolve, 1200);
          img.addEventListener('load', () => { clearTimeout(t); resolve(true); }, { once: true });
          img.addEventListener('error', () => { clearTimeout(t); resolve(true); }, { once: true });
        }));
      }
    }
    if (tasks.length) await Promise.all(tasks);
    return true;
  }

  // =========================================================================
  // 8. v11.1.0 BORDERLESS EDITORIAL & KINETIC LAUNCH FILM PRIMITIVES
  // =========================================================================

  /**
   * Apple Keynote Oversized Borderless Kinetic Typography (zero card boxes).
   * lines: [string | { text, accent?: boolean, muted?: boolean, size?: number }]
   */
  function kineticHero(lines, sT, at = 0, opts = {}) {
    const list = Array.isArray(lines) ? lines : [{ text: String(lines || '') }];
    const baseSize = opts.size || 88;
    const align = opts.align || 'left';
    const staggerSec = opts.stagger ?? 0.14;
    const accent = opts.accent || 'var(--accent, #B42334)';
    const ruleP = prog(sT, at + 0.08, 0.72, easeOutExpo);
    const itemsHtml = list.map((item, i) => {
      const obj = typeof item === 'string' ? { text: item } : (item || { text: '' });
      const sp = spring(sT, at + i * staggerSec, { preset: opts.preset || 'smooth' });
      const p = clamp(sp, 0, 1.04);
      const op = clamp(sp * 2.6);
      const ty = lerp(74, 0, clamp(p, 0, 1));
      const ls = lerp(0.06, -0.025, clamp(p, 0, 1));
      const col = obj.accent ? accent : (obj.muted ? 'var(--muted, #6E6E73)' : 'var(--ink, #1D1D1F)');
      const sz = obj.size || baseSize;
      return `<div style="overflow:hidden;padding:4px 0;">` +
        `<div style="font-size:${sz}px;font-weight:${obj.weight || 900};line-height:1.12;letter-spacing:${ls.toFixed(4)}em;color:${col};transform:translateY(${ty.toFixed(1)}px);opacity:${op.toFixed(3)};">${obj.text}</div>` +
        `</div>`;
    }).join('');
    const ruleHtml = opts.hairline !== false
      ? `<div style="margin-top:28px;height:1px;width:${(ruleP * 100).toFixed(1)}%;background:var(--line-strong, rgba(255,255,255,0.22));"></div>`
      : '';
    return `<div class="wm-kinetic-hero" data-wm-check="1" style="text-align:${align};width:100%;${opts.style || ''}">${itemsHtml}${ruleHtml}</div>`;
  }

  /**
   * Swiss Magazine Borderless Asymmetric Split (1px vertical architectural hairline, zero card boxes).
   */
  function editorialSplit(leftHtml, rightHtml, sT, at = 0, opts = {}) {
    const ratio = opts.ratio || '1fr 1.15fr';
    const gap = opts.gap ?? 56;
    const lp = prog(sT, at, 0.55, easeOutQuint);
    const rp = prog(sT, at + 0.12, 0.58, easeOutQuint);
    const lineP = prog(sT, at + 0.05, 0.65, easeOutExpo);
    return `<div class="wm-editorial-split" data-wm-check="1" style="display:grid;grid-template-columns:${ratio};gap:${gap}px;align-items:${opts.align || 'stretch'};width:100%;position:relative;${opts.style || ''}">` +
      `<div style="min-width:0;opacity:${lp.toFixed(3)};transform:translateY(${((1 - lp) * 20).toFixed(1)}px);">${leftHtml}</div>` +
      `<div style="min-width:0;padding-left:${Math.round(gap * 0.65)}px;border-left:1px solid var(--line, rgba(20,20,19,0.14));opacity:${rp.toFixed(3)};transform:translateY(${((1 - rp) * 20).toFixed(1)}px);clip-path:inset(0 0 ${((1 - lineP) * 100).toFixed(1)}% 0);">${rightHtml}</div>` +
      `</div>`;
  }

  /**
   * Borderless Horizontal Architectural KPI Ruler (1px vertical dividers, giant numbers, zero rounded boxes).
   * metrics: [{ value, label, note?, accent?, odometer?: boolean }]
   */
  function metricRuler(metrics, sT, at = 0, opts = {}) {
    const list = Array.isArray(metrics) ? metrics : [];
    if (!list.length) return '';
    const lineP = prog(sT, at, 0.65, easeOutExpo);
    const cols = list.map((m, i) => {
      const sp = spring(sT, at + 0.1 + i * 0.14, { preset: 'smooth' });
      const op = clamp(sp * 2.5);
      const ty = ((1 - clamp(sp, 0, 1)) * 24).toFixed(1);
      const numHtml = m.odometer
        ? odometer(m.value, clamp((sT - (at + 0.1 + i * 0.14)) / 1.15), { size: opts.numSize || 76, color: m.accent || 'var(--ink, #141413)' })
        : `<span style="font-family:var(--font-num, sans-serif);font-size:${opts.numSize || 76}px;font-weight:900;line-height:1.04;letter-spacing:-0.03em;color:${m.accent || 'var(--ink, #141413)'};font-variant-numeric:tabular-nums;">${escHtml(m.value)}</span>`;
      const borderL = i > 0 ? 'border-left:1px solid var(--line, rgba(20,20,19,0.14));padding-left:34px;' : '';
      return `<div style="min-width:0;${borderL}opacity:${op.toFixed(3)};transform:translateY(${ty}px);">` +
        `<div style="font-size:18px;font-weight:700;color:var(--muted, #57554E);letter-spacing:0.04em;margin-bottom:10px;">${escHtml(m.label || '')}</div>` +
        `<div>${numHtml}</div>` +
        (m.note ? `<div style="margin-top:12px;font-size:19px;font-weight:600;color:var(--faint, #8C8980);line-height:1.45;">${escHtml(m.note)}</div>` : '') +
        `</div>`;
    }).join('');
    return `<div class="wm-metric-ruler" data-wm-check="1" style="width:100%;${opts.style || ''}">` +
      `<div style="height:1px;width:${(lineP * 100).toFixed(1)}%;background:var(--line-strong, rgba(20,20,19,0.28));margin-bottom:28px;"></div>` +
      `<div style="display:grid;grid-template-columns:repeat(${list.length}, 1fr);gap:34px;">${cols}</div>` +
      `</div>`;
  }

  /**
   * High-Speed Simultaneous Motion Primitives Showcase Strip (real 60fps deterministic micro-motions
   * laid out on a clean Swiss hairline grid — proves motion craft visually, zero AI card clutter).
   * tiles: [{ label, kind: 'spring'|'wave'|'curve'|'dial'|'bars'|'orbit'|'split'|'type', accent? }]
   */
  function motionStrip(tiles, sT, opts = {}) {
    const list = Array.isArray(tiles) ? tiles : [];
    const cols = opts.cols || Math.min(4, Math.max(1, list.length));
    const accentDef = opts.accent || 'var(--accent, #B42334)';
    const renderGraphic = (kind, col, idx) => {
      const ph = (sT * 1.15 + idx * 0.45) % 2.4;
      if (kind === 'spring') {
        const u = ph < 1.6 ? spring(ph, 0, { preset: 'bouncy' }) : 1;
        const cx = 24 + clamp(u, 0, 1.15) * 140;
        return `<svg viewBox="0 0 200 72" style="width:100%;max-width:150px;height:60px;display:block;"><line x1="20" y1="36" x2="180" y2="36" stroke="var(--line-strong)" stroke-width="2"/><circle cx="${cx.toFixed(1)}" cy="36" r="14" fill="${col}"/></svg>`;
      }
      if (kind === 'wave') {
        let d = 'M 10 36';
        for (let x = 10; x <= 190; x += 6) {
          const y = 36 + Math.sin(x * 0.065 + sT * 5.2 + idx) * 20 * Math.sin(((x - 10) / 180) * Math.PI);
          d += ` L ${x} ${y.toFixed(1)}`;
        }
        return `<svg viewBox="0 0 200 72" style="width:100%;max-width:150px;height:60px;display:block;"><path d="${d}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/></svg>`;
      }
      if (kind === 'dial') {
        const pct = 0.2 + 0.72 * (0.5 + 0.5 * Math.sin(sT * 2.1 + idx));
        const circ = 2 * Math.PI * 24;
        return `<svg viewBox="0 0 200 72" style="width:100%;max-width:150px;height:60px;display:block;"><circle cx="100" cy="36" r="24" fill="none" stroke="var(--line)" stroke-width="5"/><circle cx="100" cy="36" r="24" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${(circ * (1 - pct)).toFixed(1)}" transform="rotate(-90 100 36)"/></svg>`;
      }
      if (kind === 'bars') {
        let bars = '';
        for (let b = 0; b < 7; b++) {
          const bh = 12 + 44 * Math.abs(Math.sin(sT * 3.4 + b * 0.55 + idx));
          bars += `<rect x="${28 + b * 22}" y="${(62 - bh).toFixed(1)}" width="12" height="${bh.toFixed(1)}" rx="2" fill="${b === 4 ? col : 'var(--ink)'}" opacity="${b === 4 ? 1 : 0.35}"/>`;
        }
        return `<svg viewBox="0 0 200 72" style="width:100%;max-width:150px;height:60px;display:block;">${bars}</svg>`;
      }
      if (kind === 'orbit') {
        const ang = sT * 2.6 + idx;
        const px = 100 + Math.cos(ang) * 58;
        const py = 36 + Math.sin(ang) * 22;
        return `<svg viewBox="0 0 200 72" style="width:100%;max-width:150px;height:60px;display:block;"><ellipse cx="100" cy="36" rx="58" ry="22" fill="none" stroke="var(--line-strong)" stroke-width="2"/><circle cx="100" cy="36" r="7" fill="var(--ink)" opacity="0.4"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="8" fill="${col}"/></svg>`;
      }
      if (kind === 'split') {
        const w = 40 + 110 * (0.5 + 0.5 * Math.sin(sT * 2.2 + idx));
        return `<svg viewBox="0 0 200 72" style="width:100%;max-width:150px;height:60px;display:block;"><rect x="20" y="16" width="160" height="40" rx="4" fill="var(--line)" opacity="0.45"/><rect x="20" y="16" width="${w.toFixed(1)}" height="40" rx="4" fill="${col}"/><line x1="${(20 + w).toFixed(1)}" y1="10" x2="${(20 + w).toFixed(1)}" y2="62" stroke="var(--ink)" stroke-width="2.5"/></svg>`;
      }
      if (kind === 'curve') {
        const u = (sT * 0.75 + idx * 0.2) % 1;
        const cx = 20 + u * 160;
        const cy = 58 - Math.pow(u, 1.5) * 44;
        return `<svg viewBox="0 0 200 72" style="width:100%;max-width:150px;height:60px;display:block;"><path d="M 20 58 Q 105 56 180 14" fill="none" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="7" fill="${col}"/></svg>`;
      }
      // type / kinetic letter spacing
      const ls = (0.02 + 0.16 * (0.5 + 0.5 * Math.sin(sT * 2.4 + idx))).toFixed(3);
      return `<div style="height:60px;display:flex;align-items:center;justify-content:center;font-family:var(--font-num);font-size:32px;font-weight:900;letter-spacing:${ls}em;color:${col};">Aa</div>`;
    };
    const cells = list.map((it, i) => {
      const col = it.accent || accentDef;
      return `<div style="padding:18px 14px;min-width:0;border-top:1px solid var(--line);border-right:${(i + 1) % cols === 0 ? 'none' : '1px solid var(--line)'};display:flex;flex-direction:column;align-items:center;gap:10px;">` +
        renderGraphic(it.kind || 'spring', col, i) +
        `<div style="font-size:18px;font-weight:800;color:var(--ink);white-space:nowrap;">${escHtml(it.label || '')}</div>` +
        (it.sub ? `<div style="font-size:15px;font-weight:600;color:var(--muted);">${escHtml(it.sub)}</div>` : '') +
        `</div>`;
    }).join('');
    return `<div class="wm-motion-strip" data-wm-check="1" style="display:grid;grid-template-columns:repeat(${cols}, 1fr);border-bottom:1px solid var(--line);width:100%;${opts.style || ''}">${cells}</div>`;
  }

  // =========================================================================
  // 9. v11.2.0 AWWWARDS / APPLE.COM HIGH-CRAFT WEB MOTION SUITE (9 Primitives)
  //    1) preloaderIntro (开场动画)     2) clipMaskExpand (遮罩展开)
  //    3) parallaxLayers (视差滚动)     4) stickyNavFrame (吸顶导航)
  //    5) scrollReveal (滚动渐显)       6) hoverMenuShowcase (悬停菜单)
  //    7) kineticMarquee (巨字跑马灯)    8) horizontalScrollGallery (横向滚动)
  //    9) scrollytelling (滚动叙事)
  // =========================================================================

  /** 1) Cinematic Preloader & Split Curtain Intro (开场动画). */
  function preloaderIntro(opts, sT) {
    const o = opts || {};
    const countDur = o.countDur ?? 0.95;
    const splitAt = o.splitAt ?? 1.02;
    const splitDur = o.splitDur ?? 0.65;
    const countP = easeOutExpo(clamp(sT / Math.max(0.1, countDur)));
    const splitP = easeInOutCubic(clamp((sT - splitAt) / Math.max(0.1, splitDur)));
    if (splitP >= 0.998) return '';
    const pct = Math.round(countP * 100);
    const bg = o.bg || '#08080A';
    const fg = o.fg || '#FAFAFA';
    const accent = o.accent || 'var(--accent, #E11D48)';
    const topY = (-splitP * 104).toFixed(2);
    const botY = (splitP * 104).toFixed(2);
    const textOp = clamp(1 - splitP * 2.2).toFixed(3);
    return `<div class="wm-preloader" style="position:absolute;inset:0;z-index:20;pointer-events:none;overflow:hidden;">` +
      `<div style="position:absolute;left:0;right:0;top:0;height:50.5%;background:${bg};transform:translateY(${topY}%);border-bottom:1px solid rgba(255,255,255,0.12);"></div>` +
      `<div style="position:absolute;left:0;right:0;bottom:0;height:50.5%;background:${bg};transform:translateY(${botY}%);border-top:1px solid rgba(255,255,255,0.12);"></div>` +
      `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:${textOp};">` +
      (o.kicker ? `<div style="font-size:18px;font-weight:700;letter-spacing:0.22em;color:${accent};margin-bottom:16px;">${escHtml(o.kicker)}</div>` : '') +
      `<div style="font-family:var(--font-num, sans-serif);font-size:148px;font-weight:900;line-height:1;letter-spacing:-0.04em;color:${fg};font-variant-numeric:tabular-nums;">${String(pct).padStart(2, '0')}<span style="font-size:48px;color:${accent};">%</span></div>` +
      `<div style="margin-top:26px;width:360px;height:2px;background:rgba(255,255,255,0.16);overflow:hidden;"><div style="width:${pct}%;height:100%;background:${accent};"></div></div>` +
      `</div></div>`;
  }

  /** 2) Apple-style Clip-Path Aperture Mask Expand (遮罩展开: rounded card/circle -> full bleed). */
  function clipMaskExpand(innerHtml, progress, opts = {}) {
    const p = easeInOutCubic(clamp(progress));
    const mode = opts.mode || 'inset';
    let clipStr;
    if (mode === 'circle') {
      const r = lerp(opts.startRadiusPct ?? 12, 115, p).toFixed(2);
      clipStr = `circle(${r}% at ${opts.cx ?? 50}% ${opts.cy ?? 50}%)`;
    } else {
      const top = lerp(opts.startTop ?? 20, opts.endTop ?? 0, p).toFixed(2);
      const right = lerp(opts.startRight ?? 24, opts.endRight ?? 0, p).toFixed(2);
      const bottom = lerp(opts.startBottom ?? 20, opts.endBottom ?? 0, p).toFixed(2);
      const left = lerp(opts.startLeft ?? 24, opts.endLeft ?? 0, p).toFixed(2);
      const rad = lerp(opts.startRadius ?? 36, opts.endRadius ?? 0, p).toFixed(1);
      clipStr = `inset(${top}% ${right}% ${bottom}% ${left}% round ${rad}px)`;
    }
    const innerScale = lerp(opts.innerScaleFrom ?? 1.12, 1.0, p).toFixed(4);
    return `<div class="wm-clip-expand" style="position:absolute;inset:0;clip-path:${clipStr};overflow:hidden;${opts.style || ''}">` +
      `<div style="position:absolute;inset:0;transform:scale(${innerScale});transform-origin:center center;">${innerHtml}</div>` +
      `</div>`;
  }

  /** 3) Multi-Depth Parallax Scrolling Stage (视差滚动). */
  function parallaxLayers(layers, scrollP, opts = {}) {
    const p = clamp(scrollP);
    const axis = opts.axis || 'y';
    const dist = opts.distance ?? 240;
    const html = (layers || []).map((ly, i) => {
      const spd = ly.speed ?? (0.3 + i * 0.45);
      const shift = ((0.5 - p) * dist * spd).toFixed(1);
      const tf = axis === 'x' ? `translateX(${shift}px)` : `translateY(${shift}px)`;
      return `<div style="position:absolute;inset:0;transform:${tf};z-index:${ly.z ?? (i + 1)};pointer-events:none;${ly.style || ''}">${ly.html || ''}</div>`;
    }).join('');
    return `<div class="wm-parallax-stage" style="position:relative;width:100%;height:${opts.height || '100%'};overflow:hidden;${opts.style || ''}">${html}</div>`;
  }

  /** 4) Sticky Navigation Frame with Live Scrolling Content Underneath (吸顶导航). */
  function stickyNavFrame(navItems, activeIdx, bodyHtml, scrollY, opts = {}) {
    const w = opts.width || 1688;
    const h = opts.height || 740;
    const navH = opts.navHeight || 66;
    const isDark = opts.theme === 'dark';
    const navBg = isDark ? 'rgba(18, 18, 22, 0.88)' : 'rgba(252, 251, 247, 0.90)';
    const borderCol = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(20,20,19,0.14)';
    const accent = opts.accent || 'var(--accent, #E11D48)';
    const navHtml = (navItems || []).map((item, i) => {
      const act = i === activeIdx;
      return `<div style="position:relative;padding:8px 18px;font-size:18px;font-weight:${act ? 900 : 600};color:${act ? (isDark ? '#FAFAFA' : '#141413') : (isDark ? '#71717A' : '#8C8980')};white-space:nowrap;">` +
        `${escHtml(item)}` +
        (act ? `<div style="position:absolute;left:18px;right:18px;bottom:-12px;height:2.5px;background:${accent};"></div>` : '') +
        `</div>`;
    }).join('');
    const docked = scrollY > 12;
    return `<div class="wm-sticky-nav-frame" style="position:relative;width:${w}px;height:${h}px;overflow:hidden;${opts.style || ''}">` +
      `<div style="position:absolute;left:0;right:0;top:0;height:${navH}px;z-index:10;background:${navBg};backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid ${borderCol};display:flex;align-items:center;justify-content:space-between;padding:0 28px;box-shadow:${docked ? '0 10px 30px rgba(0,0,0,0.14)' : 'none'};">` +
      `<div style="font-size:18px;font-weight:900;letter-spacing:0.04em;color:${accent};">${escHtml(opts.brand || '吸顶导航')}</div>` +
      `<div style="display:flex;align-items:center;gap:10px;">${navHtml}</div>` +
      `<div style="font-family:var(--font-num);font-size:15px;font-weight:700;color:${isDark ? '#71717A' : '#8C8980'};">${escHtml(opts.meta || 'PINNED')}</div>` +
      `</div>` +
      `<div style="position:absolute;left:0;right:0;top:${navH}px;bottom:0;overflow:hidden;">` +
      `<div style="transform:translateY(${(-Math.max(0, scrollY)).toFixed(1)}px);">${bodyHtml}</div>` +
      `</div></div>`;
  }

  /** 5) Scroll Reveal Staggered Viewport Unveil with Unblur + Glide (滚动渐显). */
  function scrollReveal(items, scrollProgress, opts = {}) {
    const list = Array.isArray(items) ? items : [];
    const span = opts.windowSpan ?? 0.34;
    const gap = opts.gap ?? 20;
    return `<div class="wm-scroll-reveal" style="display:flex;flex-direction:column;gap:${gap}px;width:100%;${opts.style || ''}">` +
      list.map((html, i) => {
        const start = (i / Math.max(1, list.length)) * (1 - span);
        const p = easeOutQuint(clamp((scrollProgress - start) / span));
        const ty = ((1 - p) * (opts.dy ?? 38)).toFixed(1);
        const blur = ((1 - p) * (opts.blurPx ?? 6)).toFixed(1);
        return `<div style="opacity:${p.toFixed(3)};transform:translateY(${ty}px);filter:blur(${blur}px);">${html}</div>`;
      }).join('') + `</div>`;
  }

  /**
   * 6) Magnetic Hover Menu & Floating Glass Mega-Popover (悬停菜单).
   * items: [{ label, title, desc, metrics?: [string], accent? }]
   * activeFloat: continuous hovered index (0..items.length-1), openP: 0..1 popover reveal
   */
  function hoverMenuShowcase(items, activeFloat, openP, opts = {}) {
    const list = Array.isArray(items) ? items : [];
    if (!list.length) return '';
    const idxFloat = clamp(activeFloat, 0, list.length - 1);
    const activeIdx = Math.round(idxFloat);
    const cur = list[activeIdx] || list[0];
    const itemW = opts.itemWidth || 184;
    const pad = 6;
    const pillX = (pad + idxFloat * itemW).toFixed(1);
    const popP = clamp(spring(openP, 0, { preset: 'snappy' }), 0, 1.04);
    const isDark = opts.theme !== 'light';
    const accent = cur.accent || 'var(--accent, #E11D48)';
    const barW = list.length * itemW + pad * 2;
    const cursorX = pad + idxFloat * itemW + itemW * 0.56;
    const cursorY = 38;

    const barHtml = `<div style="position:relative;width:${barW}px;height:58px;margin:0 auto;border-radius:999px;background:${isDark ? 'rgba(24,24,28,0.92)' : '#FFFFFF'};border:1px solid ${isDark ? 'rgba(255,255,255,0.16)' : 'rgba(20,20,19,0.14)'};padding:${pad}px;display:flex;align-items:center;box-shadow:0 16px 40px rgba(0,0,0,${isDark ? '0.45' : '0.08'});">` +
      `<div style="position:absolute;left:${pillX}px;top:${pad}px;width:${itemW}px;height:${58 - pad * 2}px;border-radius:999px;background:${isDark ? '#FAFAFA' : '#141413'};z-index:1;"></div>` +
      list.map((it, i) => {
        const isAct = i === activeIdx;
        return `<div style="position:relative;z-index:2;width:${itemW}px;text-align:center;font-size:18px;font-weight:${isAct ? 900 : 700};color:${isAct ? (isDark ? '#09090B' : '#FFFFFF') : (isDark ? '#A1A1AA' : '#57554E')};white-space:nowrap;">${escHtml(it.label)}</div>`;
      }).join('') +
      `<svg width="28" height="28" viewBox="0 0 34 34" style="position:absolute;left:${cursorX.toFixed(1)}px;top:${cursorY}px;z-index:12;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.4));"><path d="M4 3 L4 27 L11 20 L16 30 L20 28 L15 18 L25 18 Z" fill="#FFFFFF" stroke="#09090B" stroke-width="2.5" stroke-linejoin="round"/></svg>` +
      `</div>`;

    const popW = opts.popoverWidth || Math.max(barW + 60, 680);
    const popoverHtml = popP > 0.02
      ? `<div style="width:${popW}px;margin:18px auto 0;padding:24px 30px;border-radius:var(--wm-radius, 18px);background:${isDark ? 'rgba(20,20,24,0.95)' : '#FFFFFF'};border:1px solid ${isDark ? 'rgba(255,255,255,0.16)' : 'rgba(20,20,19,0.14)'};box-shadow:0 24px 56px rgba(0,0,0,${isDark ? '0.52' : '0.10'});transform:translateY(${((1 - clamp(popP)) * -14).toFixed(1)}px) scale(${(0.95 + 0.05 * popP).toFixed(3)});opacity:${clamp(popP * 2).toFixed(3)};">` +
        `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:20px;">` +
        `<div style="font-size:24px;font-weight:900;color:${isDark ? '#FAFAFA' : '#141413'};">${escHtml(cur.title || cur.label)}</div>` +
        `<span style="font-family:var(--font-num);font-size:15px;font-weight:800;color:${accent};">悬停展开 · 0${activeIdx + 1}</span>` +
        `</div>` +
        (cur.desc ? `<div style="margin-top:8px;font-size:18px;font-weight:500;color:${isDark ? '#A1A1AA' : '#57554E'};line-height:1.5;">${escHtml(cur.desc)}</div>` : '') +
        (cur.metrics ? `<div style="margin-top:16px;padding-top:14px;border-top:1px solid ${isDark ? 'rgba(255,255,255,0.10)' : 'rgba(20,20,19,0.10)'};display:flex;gap:24px;font-size:16px;font-weight:700;color:${accent};">${cur.metrics.map(m => `<span>${escHtml(m)}</span>`).join('')}</div>` : '') +
        `</div>`
      : '';

    return `<div class="wm-hover-menu" style="width:100%;${opts.style || ''}">${barHtml}${popoverHtml}</div>`;
  }

  /**
   * 7) Oversized Dual-Direction Kinetic Typography Marquee (巨字跑马灯: solid + hollow stroke).
   * rows: [{ words: [string], speed?: number, reverse?: boolean, outline?: boolean, size?: number, color?: string }]
   */
  function kineticMarquee(rows, sT, opts = {}) {
    const list = Array.isArray(rows) ? rows : [{ words: rows || [] }];
    return `<div class="wm-kinetic-marquee" style="width:100%;overflow:hidden;display:flex;flex-direction:column;gap:${opts.gap ?? 6}px;${opts.style || ''}">` +
      list.map((row, rIdx) => {
        const words = Array.isArray(row.words) ? row.words : [String(row.words || '')];
        const speed = row.speed ?? (110 + rIdx * 24);
        const dir = row.reverse ? 1 : -1;
        const cycle = row.cyclePx || 1800;
        const baseOff = row.reverse ? -cycle : 0;
        const offset = baseOff + ((sT * speed) % cycle) * dir;
        const sz = row.size || 92;
        const col = row.color || 'var(--ink, #FAFAFA)';
        const strokeStyle = row.outline
          ? `color:transparent;-webkit-text-stroke:1.8px ${col};`
          : `color:${col};`;
        const repeated = [...words, ...words, ...words, ...words];
        return `<div style="width:100%;overflow:hidden;mask-image:linear-gradient(90deg,transparent,black 7%,black 93%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,black 7%,black 93%,transparent);">` +
          `<div style="display:inline-flex;align-items:baseline;gap:42px;white-space:nowrap;transform:translateX(${offset.toFixed(1)}px);">` +
          repeated.map(w => `<span style="font-family:var(--font-display, var(--font-sans));font-size:${sz}px;font-weight:900;line-height:1.08;letter-spacing:-0.02em;${strokeStyle}">${escHtml(w)}</span><span style="font-size:${Math.round(sz * 0.42)}px;color:var(--accent, #E11D48);">✦</span>`).join('') +
          `</div></div>`;
      }).join('') + `</div>`;
  }

  /**
   * 8) Full-Bleed Horizontal Scroll Gallery Track with Per-Panel Internal Parallax (横向滚动).
   * panels: [{ kicker?, title, html, bg?, accent? }]
   */
  function horizontalScrollGallery(panels, scrollP, opts = {}) {
    const list = Array.isArray(panels) ? panels : [];
    if (!list.length) return '';
    const p = clamp(scrollP);
    const panelW = opts.panelWidth || 980;
    const panelH = opts.panelHeight || 480;
    const gap = opts.gap || 44;
    const leadPad = opts.leadPad ?? 116;
    const totalTrack = Math.max(0, (list.length - 1) * (panelW + gap) - (1920 - leadPad * 2 - panelW));
    const tx = leadPad - p * Math.max(panelW * 0.7, totalTrack);

    const cards = list.map((pn, i) => {
      const centerFrac = i / Math.max(1, list.length - 1);
      const rel = clamp(p - centerFrac, -1, 1);
      const innerShift = (rel * -46).toFixed(1);
      const acc = pn.accent || 'var(--accent, #E11D48)';
      const titleCol = pn.titleColor || 'var(--ink)';
      return `<div style="flex:0 0 ${panelW}px;width:${panelW}px;height:${panelH}px;border-radius:var(--wm-radius, 12px);background:${pn.bg || 'var(--surface, #FFFFFF)'};border:1px solid var(--line, rgba(20,20,19,0.14));padding:34px 40px;overflow:hidden;position:relative;display:flex;flex-direction:column;">` +
        `<div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:18px;">` +
        `<span style="font-family:var(--font-num);font-size:17px;font-weight:800;color:${acc};">0${i + 1} ${pn.kicker ? '· ' + escHtml(pn.kicker) : ''}</span>` +
        `<span style="font-size:26px;font-weight:900;color:${titleCol};">${escHtml(pn.title || '')}</span>` +
        `</div>` +
        `<div style="flex:1;min-height:0;transform:translateX(${innerShift}px);">${pn.html || ''}</div>` +
        `</div>`;
    }).join('');

    return `<div class="wm-hscroll" style="position:relative;width:1920px;overflow:hidden;${opts.style || ''}">` +
      `<div style="display:flex;gap:${gap}px;transform:translateX(${tx.toFixed(1)}px);">${cards}</div>` +
      `<div style="margin:18px ${leadPad}px 0;height:2px;background:var(--line);position:relative;">` +
      `<div style="width:${(10 + p * 90).toFixed(1)}%;height:100%;background:var(--accent, #E11D48);"></div>` +
      `</div></div>`;
  }

  /**
   * 9) NYT / Apple Scrollytelling: Pinned Morphing Visual + Vertically Scrolling Narrative Beats (滚动叙事).
   * pinnedHtml: string (already rendered for current progress/activeIdx)
   * beats: [{ num, title, body, accent? }]
   */
  function scrollytelling(pinnedHtml, beats, progress, opts = {}) {
    const list = Array.isArray(beats) ? beats : [];
    const p = clamp(progress);
    const h = opts.height || 660;
    const itemH = opts.itemHeight || 195;
    const activeFloat = p * Math.max(0, list.length - 1);
    const scrollOffset = activeFloat * itemH;
    const centerY = Math.round((h - itemH) * 0.42);
    const ratio = opts.ratio || '1.08fr 0.92fr';

    const beatsHtml = list.map((b, i) => {
      const dist = Math.abs(i - activeFloat);
      const focus = clamp(1 - dist * 0.85);
      const acc = b.accent || 'var(--accent, #E11D48)';
      return `<div style="height:${itemH}px;padding:24px 0;border-top:${focus > 0.55 ? '2px solid ' + acc : '1px solid var(--line)'};opacity:${lerp(0.24, 1, focus).toFixed(3)};transform:translateX(${lerp(18, 0, focus).toFixed(1)}px);display:flex;flex-direction:column;justify-content:center;">` +
        `<div style="display:flex;align-items:baseline;gap:14px;">` +
        `<span style="font-family:var(--font-num);font-size:18px;font-weight:800;color:${focus > 0.55 ? acc : 'var(--faint)'};">${escHtml(b.num || ('0' + (i + 1)))}</span>` +
        `<span style="font-size:28px;font-weight:900;color:var(--ink);line-height:1.2;">${escHtml(b.title || '')}</span>` +
        `</div>` +
        (b.body ? `<div style="margin-top:10px;padding-left:36px;font-size:20px;font-weight:500;color:var(--muted);line-height:1.55;">${b.body}</div>` : '') +
        `</div>`;
    }).join('');

    return `<div class="wm-scrollytelling" style="display:grid;grid-template-columns:${ratio};gap:${opts.gap ?? 64}px;width:100%;height:${h}px;${opts.style || ''}">` +
      `<div style="position:relative;height:100%;display:flex;flex-direction:column;justify-content:center;">${pinnedHtml}</div>` +
      `<div style="position:relative;height:100%;overflow:hidden;border-left:1px solid var(--line);padding-left:48px;mask-image:linear-gradient(180deg,transparent,black 14%,black 86%,transparent);-webkit-mask-image:linear-gradient(180deg,transparent,black 14%,black 86%,transparent);">` +
      `<div style="transform:translateY(${(centerY - scrollOffset).toFixed(1)}px);">${beatsHtml}</div>` +
      `</div></div>`;
  }

  // =========================================================================
  // 9.5 v11.3.0 TRUE VISUAL MEDIUM PRIMITIVES (Hand-Drawn Sketch & Apple Liquid Glass)
  // =========================================================================

  /** Hand-drawn watercolor/marker brush sweep highlight (手绘荧光/彩铅手涂高亮). */
  function sketchHighlight(text, sT, at = 0, opts = {}) {
    const p = prog(sT, at, opts.dur || 0.55, easeOutExpo);
    const col = opts.color || 'rgba(250, 204, 21, 0.44)';
    return `<span class="wm-sketch-hl" style="position:relative;display:inline-block;padding:0 8px;${opts.style || ''}">` +
      `<svg viewBox="0 0 120 36" preserveAspectRatio="none" style="position:absolute;left:-4px;right:-4px;bottom:0;width:calc(100% + 8px);height:62%;z-index:0;pointer-events:none;filter:url(#kg-sketch-soft);clip-path:inset(0 ${((1 - p) * 100).toFixed(1)}% 0 0);"><path d="M 2 22 Q 32 10, 62 18 T 118 14 L 116 32 Q 72 34, 38 29 T 4 33 Z" fill="${col}"/></svg>` +
      `<span style="position:relative;z-index:1;">${text}</span></span>`;
  }

  /** Hand-drawn double-loop red pencil circle drawn progressively (红铅笔手绘双圈). */
  function sketchCircle(width, height, progress, opts = {}) {
    const p = clamp(progress);
    const col = opts.color || '#B42334';
    const sw = opts.strokeWidth || 3.2;
    const rx = width * 0.46, ry = height * 0.42, cx = width / 2, cy = height / 2;
    const d1 = `M ${(cx - rx).toFixed(1)} ${(cy + 4).toFixed(1)} C ${(cx - rx).toFixed(1)} ${(cy - ry * 1.15).toFixed(1)}, ${(cx + rx * 1.05).toFixed(1)} ${(cy - ry * 1.05).toFixed(1)}, ${(cx + rx).toFixed(1)} ${(cy + 2).toFixed(1)} C ${(cx + rx * 0.96).toFixed(1)} ${(cy + ry * 1.12).toFixed(1)}, ${(cx - rx * 1.02).toFixed(1)} ${(cy + ry * 1.04).toFixed(1)}, ${(cx - rx * 0.88).toFixed(1)} ${(cy - 8).toFixed(1)}`;
    return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="position:absolute;inset:0;pointer-events:none;overflow:visible;filter:url(#kg-sketch-ink);${opts.style || ''}">` +
      `<path d="${d1}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 * (1 - p)).toFixed(2)}" opacity="${p > 0.01 ? 0.92 : 0}"/>` +
      `</svg>`;
  }

  /** Hand-drawn curved fountain-pen arrow (钢笔手绘弯箭头). */
  function sketchArrow(x1, y1, x2, y2, progress, opts = {}) {
    const p = clamp(progress);
    if (p <= 0.01) return '';
    const col = opts.color || '#221E1A';
    const bend = opts.bend ?? -36;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 + bend;
    const ang = Math.atan2(y2 - my, x2 - mx);
    const hl = 14;
    const ax1 = x2 - hl * Math.cos(ang - 0.5);
    const ay1 = y2 - hl * Math.sin(ang - 0.5);
    const ax2 = x2 - hl * Math.cos(ang + 0.5);
    const ay2 = y2 - hl * Math.sin(ang + 0.5);
    const headOp = clamp((p - 0.72) * 3.8).toFixed(3);
    return `<g filter="url(#kg-sketch-ink)">` +
      `<path d="M ${x1} ${y1} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="${opts.strokeWidth || 2.8}" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 * (1 - p)).toFixed(2)}"/>` +
      `<path d="M ${ax1.toFixed(1)} ${ay1.toFixed(1)} L ${x2} ${y2} L ${ax2.toFixed(1)} ${ay2.toFixed(1)}" fill="none" stroke="${col}" stroke-width="${opts.strokeWidth || 2.8}" stroke-linecap="round" stroke-linejoin="round" opacity="${headOp}"/>` +
      `</g>`;
  }

  /** Apple Liquid Glass optical refractive lens container with live specular caustic sweep. */
  function liquidGlassPanel(innerHtml, sT, opts = {}) {
    const isLight = opts.mode === 'light';
    const cls = isLight ? 'kg-liquid-glass-light' : 'kg-liquid-glass';
    const sweep = (((sT * (opts.glintSpeed ?? 0.28)) % 2.2) - 0.5) * 140;
    const rad = opts.radius ?? 30;
    return `<div class="${cls}" style="overflow:hidden;border-radius:${rad}px;padding:${opts.padding || '32px 38px'};${opts.style || ''}">` +
      `<div style="position:absolute;inset:-25%;pointer-events:none;z-index:1;background:linear-gradient(118deg, transparent 38%, rgba(255,255,255,${isLight ? '0.52' : '0.20'}) 48%, rgba(255,255,255,0.04) 54%, transparent 64%);transform:translateX(${sweep.toFixed(1)}%);"></div>` +
      `<div style="position:relative;z-index:2;height:100%;">${innerHtml}</div>` +
      `</div>`;
  }

  // =========================================================================
  // 10. OBJECTIVE DOM LAYOUT OVERFLOW & CROSS-ELEMENT COLLISION GUARD (Gate A)
  // =========================================================================

  /**
   * Checks visible DOM boxes for:
   *  1) vertical_overflow (content spilling out of fixed container)
   *  2) caption_zone_collision (overlapping bottom subtitle/progress zone)
   *  3) element_overlap (v11.1.0: pairwise collision between independent [data-wm-box]/[data-rec] boxes,
   *     catching node-vs-edge-label overlaps or colliding text blocks!)
   */
  function auditDomOverflow(domStage, AUDITOR, opts = {}) {
    if (!domStage || !AUDITOR || typeof AUDITOR.recordDomOverflow !== 'function') return;
    const captionTopY = opts.captionTopY ?? 938;
    const tol = opts.tolerancePx ?? 6;
    const nodes = domStage.querySelectorAll('[data-wm-check], [data-rec], [data-wm-box]');
    const boxItems = [];
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      const cs = window.getComputedStyle(el);
      if (!cs || parseFloat(cs.opacity || '1') < 0.08 || cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (!r || r.width < 8 || r.height < 8) continue;
      const id = el.getAttribute('data-rec') || el.className || `dom_${i}`;
      // 1. Content spilling vertically out of a fixed container (skip SVG-host wrappers)
      if (el.clientHeight > 0 && el.scrollHeight > el.clientHeight + tol && cs.overflowY !== 'visible') {
        AUDITOR.recordDomOverflow(id, {
          reason: 'vertical_overflow',
          scroll_h: Math.round(el.scrollHeight),
          client_h: Math.round(el.clientHeight),
          text: (el.textContent || '').trim().slice(0, 40),
        });
      }
      // 2. Visible content box colliding into the fixed subtitle/progress bar band
      if (r.bottom > captionTopY + tol && r.top < 1080) {
        AUDITOR.recordDomOverflow(id, {
          reason: 'caption_zone_collision',
          bottom: Math.round(r.bottom),
          limit: captionTopY,
          text: (el.textContent || '').trim().slice(0, 40),
        });
      }
      if (el.hasAttribute('data-wm-box') || el.hasAttribute('data-rec')) {
        boxItems.push({ el, id, r });
      }
    }
    // 3. Pairwise collision check across independent sibling/unrelated boxes (e.g. node card vs edge label)
    const minArea = opts.overlapAreaPx2 ?? 160;
    for (let i = 0; i < boxItems.length; i++) {
      for (let j = i + 1; j < boxItems.length; j++) {
        const a = boxItems[i], b = boxItems[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        // Skip stacked cards intentionally overlapping inside wm-card-stack
        if (a.el.closest('.wm-card-stack') && b.el.closest('.wm-card-stack')) continue;
        const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (ox > 4 && oy > 4 && (ox * oy) >= minArea) {
          AUDITOR.recordDomOverflow(`${a.id}__x__${b.id}`, {
            reason: 'element_overlap',
            overlap_px2: Math.round(ox * oy),
            a_text: (a.el.textContent || '').trim().slice(0, 24),
            b_text: (b.el.textContent || '').trim().slice(0, 24),
          });
        }
      }
    }
  }

  root.WebMotion = {
    clamp, lerp, easeOutQuint, easeOutExpo, easeInOutCubic, prog,
    spring, springVal, stagger,
    maskLine, splitWords, lightUpText, highlighter, slotWord,
    svgRoughUnderline, svgRedStrike,
    stickyFocus, cardStack, accordion, focusPill,
    filmstrip, parallaxStyle,
    curtainCompare, curtainWipe, flipCard,
    odometer, radialGauge, svgFlowLine,
    bentoCell, marquee, chapterOpener, chatMockup,
    waterfallChart, trendChart, funnelFlow,
    deviceShowcase, uiWalkthrough, nodeGraph,
    comparisonMatrix, impactStamp, mediaStage,
    kineticHero, editorialSplit, metricRuler, motionStrip,
    preloaderIntro, clipMaskExpand, parallaxLayers, stickyNavFrame,
    scrollReveal, hoverMenuShowcase, kineticMarquee,
    horizontalScrollGallery, scrollytelling,
    sketchHighlight, sketchCircle, sketchArrow, liquidGlassPanel,
    syncMediaElements, auditDomOverflow,
  };
})(typeof window !== 'undefined' ? window : globalThis);
