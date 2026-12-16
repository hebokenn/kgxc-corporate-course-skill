/**
 * ArtKit v1.0 — 非僵化几何防错、16 流派色板 Token 与真实门店 AR 叠加工具层
 * 唯一真相源（SSOT）：.agents/skills/_shared/runtime/styles/artkit.js
 *
 * 【防套壳僵化声明】
 * 本模块只兜底高频数学防错（pathLength="1000"、字幕安全区 y<=890、曲线避让、防拼接怪配色校验、标准 AR 叠加层），
 * 严禁把业务画面锁死在少数固定组件里。有合适工具就调用，没有就按 16 套样帧风格自由创作！
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.ArtKit = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  const SAFE_ZONE = Object.freeze({
    WIDTH: 1920,
    HEIGHT: 1080,
    SUBTITLE_SAFE_Y_MAX: 890,
    SUBTITLE_BAND_Y: 912,
    LOGO_CORNER: Object.freeze({ xMin: 1672, yMax: 86 }),
    MIN_LABEL_CLEARANCE: 24,
  });

  const PAIRING_POLICY = Object.freeze({
    PRIMARY_SHARE_MIN: 0.60,
    PRIMARY_SHARE_MAX: 0.70,
    MAX_VARIANTS: 3,
  });

  const PALETTES = Object.freeze({
    S01: { id: 'S01', name: '暗夜电光发布会', role: 'accent_opener', luminance: 'dark', bg: '#050516', ink: '#FFFFFF', muted: '#A5B4FC', accent: '#7C3AED', accent2: '#60A5FA', requiresRealPhoto: false, usesOfficialActors: false },
    S02: { id: 'S02', name: '满幅砖红数据警示', role: 'accent_alert', luminance: 'vivid', bg: '#A61D1C', ink: '#F5F3EE', muted: '#FDE68A', accent: '#EAC344', accent2: '#35A3B5', requiresRealPhoto: false, usesOfficialActors: false },
    S03: { id: 'S03', name: '瑞士撞色金句暴击', role: 'accent_chapter', luminance: 'vivid', bg: '#46B8F4', ink: '#111111', muted: '#181818', accent: '#FFE600', accent2: '#FFFFFF', requiresRealPhoto: false, usesOfficialActors: false },
    S04: { id: 'S04', name: '纪实实拍衬线引文', role: 'primary_or_case', luminance: 'dark', bg: '#181A1E', ink: '#FFFFFF', muted: '#CBD5E1', accent: '#FFE600', accent2: '#090A0D', requiresRealPhoto: true, usesOfficialActors: false },
    S05: { id: 'S05', name: '暗黑玻璃神经流光', role: 'primary_system', luminance: 'dark', bg: '#030305', ink: '#F4F4F5', muted: '#A1A1AA', accent: '#22C55E', accent2: '#E4E4E7', requiresRealPhoto: false, usesOfficialActors: false },
    S06: { id: 'S06', name: '经济学人权威数据', role: 'primary_data', luminance: 'light', bg: '#F8F6F1', ink: '#111111', muted: '#525252', accent: '#E3120B', accent2: '#E0DDD5', requiresRealPhoto: false, usesOfficialActors: false },
    S07: { id: 'S07', name: '深紫星云无描边隐喻', role: 'primary_concept', luminance: 'dark', bg: '#280B52', ink: '#FFFFFF', muted: '#C4B5FD', accent: '#FFD60A', accent2: '#7C2AE8', requiresRealPhoto: false, usesOfficialActors: false },
    S08: { id: 'S08', name: '电光紫潮酷实操UI', role: 'variant_practice', luminance: 'vivid', bg: '#8B5CF6', ink: '#FFFFFF', muted: '#A1A1AA', accent: '#C8FF00', accent2: '#FF4D8D', requiresRealPhoto: false, usesOfficialActors: false },
    S09: { id: 'S09', name: '鼠尾草灰电影留白', role: 'accent_outro', luminance: 'light', bg: '#A6B1A6', ink: '#172A27', muted: '#2A403C', accent: '#172A27', accent2: '#D1DAD1', requiresRealPhoto: false, usesOfficialActors: false },
    S10: { id: 'S10', name: '暖沙纸艺官方群像', role: 'primary_story', luminance: 'light', bg: '#F5ECE4', ink: '#3B312B', muted: '#8C7B70', accent: '#E07254', accent2: '#B6CDC3', requiresRealPhoto: false, usesOfficialActors: true },
    S11: { id: 'S11', name: '极黑双波纹几何干涉', role: 'variant_mechanism', luminance: 'dark', bg: '#08090C', ink: '#FFFFFF', muted: '#94A3B8', accent: '#3B82F6', accent2: '#22C55E', requiresRealPhoto: false, usesOfficialActors: false },
    S12: { id: 'S12', name: '深炭灰五阶热力分布', role: 'variant_dark_data', luminance: 'dark', bg: '#181A1D', ink: '#FFFFFF', muted: '#9CA3AF', accent: '#4B9AC8', accent2: '#D8EEF9', requiresRealPhoto: false, usesOfficialActors: false },
    S13: { id: 'S13', name: '暖陶粉双行心理译码', role: 'primary_empathy', luminance: 'light', bg: '#ECE2DE', ink: '#232B2B', muted: '#8F7D75', accent: '#D1543E', accent2: '#78968D', requiresRealPhoto: false, usesOfficialActors: false },
    S14: { id: 'S14', name: '极致纯白骤停爆破字', role: 'accent_reset', luminance: 'light', bg: '#FFFFFF', ink: '#111115', muted: '#71717A', accent: '#2563EB', accent2: '#111115', requiresRealPhoto: false, usesOfficialActors: false },
    S15: { id: 'S15', name: '真实门店AR空间标注', role: 'variant_spatial_ar', luminance: 'dark', bg: '#09131F', ink: '#FFFFFF', muted: '#E0F2FE', accent: '#0EA5E9', accent2: '#38BDF8', requiresRealPhoto: true, usesOfficialActors: false },
    S16: { id: 'S16', name: '深海青双核镜像对照', role: 'variant_contrast', luminance: 'dark', bg: '#022B3A', ink: '#FFFFFF', muted: '#94A3B8', accent: '#2DD4BF', accent2: '#FACC15', requiresRealPhoto: false, usesOfficialActors: false },
  });

  function clamp(v, min = 0, max = 1) {
    return Math.max(min, Math.min(max, Number(v) || 0));
  }

  function getPalette(styleId) {
    const key = String(styleId || '').toUpperCase();
    return PALETTES[key] || null;
  }

  /**
   * 强制收束至手机端字幕安全区（y <= 890）
   */
  function clampSafeY(y, boxHeight = 0, margin = 0) {
    const maxY = SAFE_ZONE.SUBTITLE_SAFE_Y_MAX - Math.max(0, boxHeight) - Math.max(0, margin);
    return Math.min(y, maxY);
  }

  /**
   * 检查是否侵入右上角官方品牌 Logo 安全区（x > 1672 && y < 86）
   */
  function hitsBrandCorner(rect) {
    if (!rect) return false;
    const right = (rect.x || 0) + (rect.width || 0);
    const top = rect.y || 0;
    return right > SAFE_ZONE.LOGO_CORNER.xMin && top < SAFE_ZONE.LOGO_CORNER.yMax;
  }

  /**
   * 「防拼接怪」单课风格配对校验器：
   * 规则：1 套主基调（占全片 60%-70%）+ 最多 3 套情绪功能变体（严禁大杂烩乱切）
   */
  function validateStylePairing(primaryId, variantIds = []) {
    const errors = [];
    const warnings = [];
    const primary = getPalette(primaryId);
    if (!primary) {
      errors.push(`未知主基调流派: ${primaryId}（合法范围 S01–S16）`);
    }
    const uniqVariants = Array.from(new Set((variantIds || []).map((v) => String(v).toUpperCase()))).filter((v) => v !== String(primaryId || '').toUpperCase());
    if (uniqVariants.length > PAIRING_POLICY.MAX_VARIANTS) {
      errors.push(`情绪变体数量超限（${uniqVariants.length} > ${PAIRING_POLICY.MAX_VARIANTS}）：单节课程严禁大杂烩，必须锁死「1 主基调 + 最多 2–3 情绪变体」`);
    }
    for (const vid of uniqVariants) {
      if (!getPalette(vid)) errors.push(`未知变体流派: ${vid}`);
    }
    if (primary && primary.role.startsWith('accent_')) {
      warnings.push(`主基调 ${primary.id}（${primary.name}）属于强刺激/点缀型流派，建议仅作开场/转场/收尾变体，主基调优先选 S04/S05/S06/S07/S10/S13 等耐看型`);
    }
    return {
      ok: errors.length === 0,
      primary: primary ? primary.id : null,
      variants: uniqVariants,
      maxVariants: PAIRING_POLICY.MAX_VARIANTS,
      errors,
      warnings,
    };
  }

  /**
   * 归一化 SVG 画线样式（强制 pathLength="1000"，彻底杜绝手猜弧长截断与浅底脏发光）
   */
  function drawProgressStyle(progress) {
    const p = clamp(progress, 0, 1);
    const offset = ((1 - p) * 1000).toFixed(2);
    return `stroke-dasharray:1000;stroke-dashoffset:${offset};`;
  }

  function svgSafePathAttrs(progress = 1) {
    return `pathLength="1000" style="${drawProgressStyle(progress)}"`;
  }

  function endpointDotOpacity(progress, revealAt = 0.94) {
    const p = clamp(progress, 0, 1);
    if (p < revealAt) return 0;
    return Number(clamp((p - revealAt) / Math.max(0.01, 1 - revealAt), 0, 1).toFixed(3));
  }

  /**
   * 生成数学严格轴对称的水平折线凹槽/尖峰路径（杜绝手写歪坑）
   */
  function symmetricNotchPath(yBase, xStart, xEnd, notchCenters = [], halfW = 36, depth = 58) {
    const sorted = [...notchCenters].sort((a, b) => a - b);
    const pts = [`M ${xStart} ${yBase}`];
    for (const cx of sorted) {
      pts.push(`L ${(cx - halfW).toFixed(1)} ${yBase}`);
      pts.push(`L ${cx.toFixed(1)} ${(yBase + depth).toFixed(1)}`);
      pts.push(`L ${(cx + halfW).toFixed(1)} ${yBase}`);
    }
    pts.push(`L ${xEnd} ${yBase}`);
    return pts.join(' ');
  }

  /**
   * 确定性文字/标签防穿插碰撞避让（自动远离曲线/节点包围盒且绝不越过 y <= 890 安全区）
   */
  function rectsOverlap(a, b, pad = 0) {
    return !(
      a.x + a.width + pad <= b.x ||
      b.x + b.width + pad <= a.x ||
      a.y + a.height + pad <= b.y ||
      b.y + b.height + pad <= a.y
    );
  }

  function avoidTextCollision(labelRect, obstacles = [], opts = {}) {
    const pad = opts.clearance ?? SAFE_ZONE.MIN_LABEL_CLEARANCE;
    const minY = opts.minY ?? 96;
    const maxY = SAFE_ZONE.SUBTITLE_SAFE_Y_MAX - labelRect.height;
    const minX = opts.minX ?? 48;
    const maxX = SAFE_ZONE.WIDTH - 48 - labelRect.width;

    const base = {
      x: clamp(labelRect.x, minX, maxX),
      y: clamp(labelRect.y, minY, maxY),
      width: labelRect.width,
      height: labelRect.height,
    };

    const hitsAny = (cand) =>
      hitsBrandCorner(cand) || obstacles.some((obs) => rectsOverlap(cand, obs, pad));

    if (!hitsAny(base)) return { ...base, shifted: false };

    const steps = [28, -28, 56, -56, 88, -88, 128, -128];
    for (const dy of steps) {
      const cand = { ...base, y: clamp(base.y + dy, minY, maxY) };
      if (!hitsAny(cand)) return { ...cand, shifted: true };
    }
    for (const dx of [64, -64, 128, -128, 200, -200]) {
      const cand = { ...base, x: clamp(base.x + dx, minX, maxX) };
      if (!hitsAny(cand)) return { ...cand, shifted: true };
    }
    return { ...base, shifted: false };
  }

  /**
   * 标准实景 AR 空间叠加片段（适用于 S15 真实门店高清实拍）
   * 组成：锚点同心光环 + 精密折线引导 + 悬浮磨砂青蓝信息牌（自动安全区限位）
   */
  function buildArCalloutSvg({
    index = '01',
    title = '',
    subtitle = '',
    anchorX = 400,
    anchorY = 660,
    cardX = 120,
    cardY = 180,
    cardW = 438,
    cardH = 114,
    accent = '#0EA5E9',
    progress = 1,
  }) {
    const safeCardY = clampSafeY(cardY, cardH);
    const safeCardX = hitsBrandCorner({ x: cardX, y: safeCardY, width: cardW, height: cardH })
      ? Math.min(cardX, SAFE_ZONE.LOGO_CORNER.xMin - cardW - 24)
      : cardX;
    const midY = Math.round(safeCardY + cardH + 34);
    const joinX = clamp(anchorX, safeCardX + 40, safeCardX + cardW - 40);
    const op = clamp(progress, 0, 1).toFixed(3);
    const ringGlowId = `akRingGlow_${String(index).replace(/\W/g, '')}`;
    return `
      <g opacity="${op}">
        <defs>
          <radialGradient id="${ringGlowId}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.72" />
            <stop offset="60%" stop-color="${accent}" stop-opacity="0.22" />
            <stop offset="100%" stop-color="${accent}" stop-opacity="0" />
          </radialGradient>
        </defs>
        <circle cx="${anchorX}" cy="${anchorY}" r="44" fill="url(#${ringGlowId})" />
        <circle cx="${anchorX}" cy="${anchorY}" r="23" fill="none" stroke="#38BDF8" stroke-width="2" stroke-dasharray="6,5" opacity="0.92" />
        <polyline points="${anchorX},${anchorY} ${anchorX},${midY} ${joinX},${safeCardY + cardH}" fill="none" stroke="#FFFFFF" stroke-width="2.5" pathLength="1000" style="${drawProgressStyle(progress)}" />
        <circle cx="${anchorX}" cy="${anchorY}" r="8" fill="#FFFFFF" stroke="#0284C7" stroke-width="3.5" />
        <g transform="translate(${safeCardX}, ${safeCardY})">
          <rect x="0" y="0" width="${cardW}" height="${cardH}" rx="16" fill="rgba(9,24,42,0.88)" stroke="rgba(56,189,248,0.72)" stroke-width="2" />
          <rect x="0" y="0" width="${cardW}" height="44" rx="16" fill="rgba(14,138,224,0.92)" />
          <rect x="0" y="28" width="${cardW}" height="16" fill="rgba(14,138,224,0.92)" />
          <circle cx="32" cy="22" r="13" fill="#FFFFFF" />
          <text x="32" y="28" text-anchor="middle" fill="#0284C7" font-size="16" font-weight="900">${index}</text>
          <text x="58" y="29" fill="#FFFFFF" font-size="22" font-weight="800" letter-spacing="0.5">${title}</text>
          <text x="24" y="84" fill="#E0F2FE" font-size="21" font-weight="500">${subtitle}</text>
        </g>
      </g>
    `;
  }

  /**
   * S04 纪实引文真实门店照黑白浅景深底图辅助片段
   */
  function buildDocumentaryPhotoBackdropSvg(photoHref, blurPx = 5.5) {
    return `
      <defs>
        <filter id="akDocMonoBlur" x="-10%" y="-10%" width="120%" height="120%">
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="linear" slope="0.82" intercept="0.02" />
            <feFuncG type="linear" slope="0.82" intercept="0.02" />
            <feFuncB type="linear" slope="0.82" intercept="0.02" />
          </feComponentTransfer>
          <feGaussianBlur stdDeviation="${blurPx}" />
        </filter>
        <linearGradient id="akDocScrim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0E1014" stop-opacity="0.52" />
          <stop offset="55%" stop-color="#14171D" stop-opacity="0.46" />
          <stop offset="100%" stop-color="#0A0C10" stop-opacity="0.62" />
        </linearGradient>
      </defs>
      <rect width="1920" height="1080" fill="#181A1E" />
      <image href="${photoHref}" x="-36" y="-24" width="1992" height="1128" preserveAspectRatio="xMidYMid slice" filter="url(#akDocMonoBlur)" />
      <rect width="1920" height="1080" fill="url(#akDocScrim)" />
    `;
  }

  return Object.freeze({
    version: '1.0.0',
    SAFE_ZONE,
    PAIRING_POLICY,
    PALETTES,
    getPalette,
    clampSafeY,
    hitsBrandCorner,
    validateStylePairing,
    drawProgressStyle,
    svgSafePathAttrs,
    endpointDotOpacity,
    symmetricNotchPath,
    avoidTextCollision,
    buildArCalloutSvg,
    buildDocumentaryPhotoBackdropSvg,
  });
});
