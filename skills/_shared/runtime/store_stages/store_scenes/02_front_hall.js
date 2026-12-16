(function (global) {
  'use strict';
  var reg = global.__STORE_SCENES_REGISTRY__ = global.__STORE_SCENES_REGISTRY__ || {};

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /**
   * 02 前场 / front_hall
   * 参考真实 APR 前场全景：大尺寸哑光深灰地砖透视网格 + 暖白石膏墙 + 顶部极简线型 LED 灯带 +
   * 左侧浅灰模块化配件柜（整齐耳机/保护壳/HomePod 暗龛）+ 远景纯白圆形展台与矩形体验桌 + 背光品牌灯箱。
   */
  reg.front_hall = function buildFrontHall(opts) {
    opts = opts || {};
    var heroTitle = esc(opts.heroTitle || 'iPhone Air');
    var brand = esc(opts.brandName || 'KG 酷果');
    var rawLogo = opts.logoUri || (typeof window !== 'undefined' && window.__BRAND_LOGO_URI__) || '';
    var hasLogoImg = Boolean(rawLogo && rawLogo.indexOf('data:image/') === 0);
    var bannerBrandSvg = hasLogoImg
      ? '  <image href="' + esc(rawLogo) + '" x="1032" y="252" width="144" height="41.4" preserveAspectRatio="xMaxYMid meet"/>'
      : '  <text x="1166" y="274" text-anchor="end" fill="#86868B" font-family="-apple-system,PingFang SC,sans-serif" font-size="14" font-weight="500">' + brand + ' · Apple Premium Reseller</text>';

    var bgSvg = [
      '<svg class="wm-store-bg-svg" viewBox="0 0 1776 840" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">',
      '  <defs>',
      '    <linearGradient id="fh-wall" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#F6F5F0"/><stop offset="100%" stop-color="#EAE8E0"/>',
      '    </linearGradient>',
      '    <linearGradient id="fh-ceil" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#E7E5DD"/><stop offset="100%" stop-color="#F3F2EC"/>',
      '    </linearGradient>',
      '    <linearGradient id="fh-floor" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#52555B"/><stop offset="55%" stop-color="#43464C"/><stop offset="100%" stop-color="#35383D"/>',
      '    </linearGradient>',
      '    <linearGradient id="fh-floor-sheen" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.14"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>',
      '    </linearGradient>',
      '  </defs>',

      // Ceiling & Back Wall
      '  <rect x="0" y="0" width="1776" height="196" fill="url(#fh-ceil)"/>',
      '  <rect x="0" y="196" width="1776" height="392" fill="url(#fh-wall)"/>',
      '  <line x1="0" y1="196" x2="1776" y2="196" stroke="#DCDAD1" stroke-width="2"/>',

      // Perspective linear LED ceiling light bars
      '  <polygon points="180,14 236,14 390,186 356,186" fill="#FFFFFF" opacity="0.94"/>',
      '  <polygon points="560,14 606,14 676,186 648,186" fill="#FFFFFF" opacity="0.94"/>',
      '  <polygon points="870,14 906,14 900,186 876,186" fill="#FFFFFF" opacity="0.94"/>',
      '  <polygon points="1170,14 1216,14 1128,186 1100,186" fill="#FFFFFF" opacity="0.94"/>',
      '  <polygon points="1540,14 1596,14 1420,186 1386,186" fill="#FFFFFF" opacity="0.94"/>',

      // Left modular light-gray accessory cabinetry (real APR look, never hollow blue boxes)
      '  <rect x="44" y="218" width="446" height="364" rx="4" fill="#B9BAB7"/>',
      '  <rect x="60" y="234" width="198" height="332" rx="3" fill="#D5D6D2"/>',
      '  <rect x="272" y="234" width="202" height="332" rx="3" fill="#D5D6D2"/>',
      // Orderly accessory pegs & cases on left bay
      '  <g fill="#ECECE9" stroke="#B6B7B3" stroke-width="1">',
      '    <rect x="76" y="252" width="38" height="62" rx="4"/><rect x="122" y="252" width="38" height="62" rx="4"/>',
      '    <rect x="168" y="252" width="38" height="62" rx="4"/><rect x="214" y="252" width="32" height="62" rx="4"/>',
      '    <rect x="76" y="330" width="38" height="62" rx="4"/><rect x="122" y="330" width="38" height="62" rx="4"/>',
      '    <rect x="168" y="330" width="38" height="62" rx="4"/><rect x="214" y="330" width="32" height="62" rx="4"/>',
      '  </g>',
      // Subtle color accents on cases (muted graphite, sage, terracotta, ivory)
      '  <rect x="84" y="264" width="22" height="38" rx="4" fill="#3B3E45"/>',
      '  <rect x="130" y="264" width="22" height="38" rx="4" fill="#6F8278"/>',
      '  <rect x="176" y="264" width="22" height="38" rx="4" fill="#B87654"/>',
      '  <rect x="84" y="342" width="22" height="38" rx="4" fill="#4E5D73"/>',
      '  <rect x="130" y="342" width="22" height="38" rx="4" fill="#8C8B84"/>',
      '  <rect x="176" y="342" width="22" height="38" rx="4" fill="#D4C7B2"/>',
      // Dark illuminated HomePod niche in second bay
      '  <rect x="288" y="254" width="170" height="128" rx="3" fill="#232529"/>',
      '  <rect x="318" y="294" width="38" height="58" rx="12" fill="#41444B"/>',
      '  <rect x="390" y="294" width="38" height="58" rx="12" fill="#E8E8E4"/>',
      '  <rect x="288" y="396" width="170" height="154" rx="3" fill="#C7C8C4"/>',
      '  <line x1="288" y1="448" x2="458" y2="448" stroke="#B0B1AD" stroke-width="2"/>',
      '  <line x1="288" y1="500" x2="458" y2="500" stroke="#B0B1AD" stroke-width="2"/>',

      // Center backlit wide white wall banner (iPhone Air aesthetic)
      '  <rect x="546" y="236" width="684" height="230" rx="5" fill="#FFFFFF" stroke="#DDDCD4" stroke-width="2"/>',
      '  <text x="646" y="314" fill="#1D1D1F" font-family="-apple-system,SF Pro Display,sans-serif" font-size="34" font-weight="600" letter-spacing="-0.5">' + heroTitle + '</text>',
      '  <rect x="646" y="334" width="128" height="3" rx="1.5" fill="#1D1D1F" opacity="0.22"/>',
      // Ultra-slim phone silhouette in horizontal profile
      '  <rect x="876" y="338" width="290" height="14" rx="7" fill="#C7CCD4" stroke="#8E95A0" stroke-width="1.2"/>',
      '  <rect x="898" y="341" width="64" height="8" rx="4" fill="#F2F4F7"/>',
      bannerBrandSvg,

      // Right architectural service wall & subtle glass partition
      '  <rect x="1286" y="218" width="446" height="364" rx="4" fill="#ECEAE3" stroke="#DBD9D0" stroke-width="2"/>',
      '  <rect x="1316" y="246" width="178" height="310" rx="3" fill="#1A1C20"/>',
      '  <rect x="1328" y="258" width="154" height="286" rx="2" fill="#252830"/>',
      '  <circle cx="1405" cy="396" r="44" fill="#5A667A" opacity="0.45"/>',
      '  <rect x="1520" y="246" width="184" height="310" rx="3" fill="#C5C6C2"/>',
      '  <rect x="1536" y="266" width="152" height="72" rx="2" fill="#DCDDD9"/>',
      '  <line x1="1542" y1="276" x2="1682" y2="276" stroke="#B5B6B2" stroke-width="1.5"/>',
      '  <rect x="1546" y="280" width="28" height="50" rx="5" fill="#32363F"/><rect x="1580" y="280" width="28" height="50" rx="5" fill="#6B8074"/>',
      '  <rect x="1614" y="280" width="28" height="50" rx="5" fill="#C07A54"/><rect x="1648" y="280" width="28" height="50" rx="5" fill="#4A6282"/>',
      '  <rect x="1536" y="352" width="152" height="72" rx="2" fill="#DCDDD9"/>',
      '  <line x1="1542" y1="362" x2="1682" y2="362" stroke="#B5B6B2" stroke-width="1.5"/>',
      '  <rect x="1546" y="366" width="28" height="50" rx="5" fill="#6E5668"/><rect x="1580" y="366" width="28" height="50" rx="5" fill="#C8BCA6"/>',
      '  <rect x="1614" y="366" width="28" height="50" rx="5" fill="#5F6672"/><rect x="1648" y="366" width="28" height="50" rx="5" fill="#E5E6E8" stroke="#C4C6CA" stroke-width="1"/>',
      '  <rect x="1536" y="438" width="152" height="96" rx="2" fill="#DCDDD9"/>',
      '  <rect x="1546" y="476" width="40" height="46" rx="3" fill="#F5F5F3" stroke="#C5C6C2" stroke-width="1"/>',
      '  <rect x="1592" y="476" width="40" height="46" rx="3" fill="#F5F5F3" stroke="#C5C6C2" stroke-width="1"/>',
      '  <rect x="1638" y="476" width="40" height="46" rx="3" fill="#F5F5F3" stroke="#C5C6C2" stroke-width="1"/>',

      // Large-format matte charcoal floor tiles with perspective seams
      '  <rect x="0" y="582" width="1776" height="258" fill="url(#fh-floor)"/>',
      '  <line x1="0" y1="582" x2="1776" y2="582" stroke="#2D3035" stroke-width="2.5"/>',
      '  <g stroke="rgba(255,255,255,0.065)" stroke-width="1.3">',
      '    <line x1="0" y1="636" x2="1776" y2="636"/>',
      '    <line x1="0" y1="704" x2="1776" y2="704"/>',
      '    <line x1="0" y1="784" x2="1776" y2="784"/>',
      '    <line x1="280" y1="582" x2="80" y2="840"/>',
      '    <line x1="580" y1="582" x2="460" y2="840"/>',
      '    <line x1="888" y1="582" x2="888" y2="840"/>',
      '    <line x1="1196" y1="582" x2="1316" y2="840"/>',
      '    <line x1="1496" y1="582" x2="1696" y2="840"/>',
      '  </g>',
      // Soft floor sheen reflections under ceiling light strips
      '  <polygon points="590,586 650,586 580,836 490,836" fill="url(#fh-floor-sheen)"/>',
      '  <polygon points="1126,586 1186,586 1286,836 1196,836" fill="url(#fh-floor-sheen)"/>',

      // Midground pure-white cylindrical display island (far right/left so center stays open for actors)
      '  <g>',
      '    <ellipse cx="268" cy="636" rx="122" ry="22" fill="#2A2C30" opacity="0.4"/>',
      '    <path d="M156,554 L156,626 A112,20 0 0,0 380,626 L380,554 Z" fill="#EAEAE6"/>',
      '    <ellipse cx="268" cy="554" rx="112" ry="20" fill="#FAFAFA" stroke="#DADBDA" stroke-width="1.5"/>',
      '    <rect x="218" y="534" width="22" height="16" rx="2" fill="#2B2E35" transform="skewX(-8)"/>',
      '    <rect x="278" y="532" width="28" height="18" rx="2" fill="#3B4250" transform="skewX(6)"/>',
      '  </g>',
      '  <g>',
      '    <ellipse cx="1510" cy="636" rx="122" ry="22" fill="#2A2C30" opacity="0.4"/>',
      '    <path d="M1398,554 L1398,626 A112,20 0 0,0 1622,626 L1622,554 Z" fill="#EAEAE6"/>',
      '    <ellipse cx="1510" cy="554" rx="112" ry="20" fill="#FAFAFA" stroke="#DADBDA" stroke-width="1.5"/>',
      '    <rect x="1474" y="532" width="32" height="18" rx="2" fill="#2B2E35"/>',
      '    <rect x="1528" y="536" width="20" height="14" rx="2" fill="#464E5C"/>',
      '  </g>',
      '</svg>'
    ].join('\n');

    // Open front hall: no blocking foreground counter so both actors stand cleanly in full body
    var fgSvg = '<svg class="wm-store-fg-svg" viewBox="0 0 1776 840" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg"></svg>';

    return {
      id: 'front_hall',
      label: '前场',
      floorY: 736,
      bgSvg: bgSvg,
      fgSvg: fgSvg,
      defaultActors: [
        { id: 'staff_01', x: 640, y: 736, scale: 1.04, facing: 'right', depth: 'front' },
        { id: 'cust_01', x: 1136, y: 738, scale: 1.04, facing: 'left', depth: 'front' }
      ],
      cameraPresets: {
        wide: { scale: 1.0, tx: 0, ty: 0 },
        closeUp: { scale: 1.14, tx: 0, ty: -18 }
      }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
