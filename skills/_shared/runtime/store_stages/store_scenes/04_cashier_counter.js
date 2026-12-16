(function (global) {
  'use strict';
  var reg = global.__STORE_SCENES_REGISTRY__ = global.__STORE_SCENES_REGISTRY__ || {};

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /**
   * 04 收银台前 / cashier_counter
   * 参考真实 KG 酷果服务/收银区照片：
   * - 背景（bgSvg）：暖白墙面 + 左侧简洁 KG 酷果 / Apple Premium Reseller 品牌铭牌 +
   *   居中大尺寸深黑框产品灯箱（极简三机视觉）+ 顶部极简线型顶灯 + 大块深灰地砖。
   * - 前景（fgSvg）：纯白整体式收银/服务台（带内凹底座阴影），右侧银色一体机 iMac，左侧小巧深红台牌。
   * - 层次：店员 depth:'behind' 站在收银台后（下半身自然被台面遮挡），顾客 depth:'front' 站在收银台前。
   */
  reg.cashier_counter = function buildCashierCounter(opts) {
    opts = opts || {};
    var brand = esc(opts.brandName || 'KG 酷果');
    var sub = esc(opts.brandSub || 'Apple Premium Reseller');
    var lightboxTitle = esc(opts.lightboxTitle || 'iPhone 17 PRO');
    var rawLogo = opts.logoUri || (typeof window !== 'undefined' && window.__BRAND_LOGO_URI__) || '';
    var hasLogoImg = Boolean(rawLogo && rawLogo.indexOf('data:image/') === 0);
    var brandPlaqueSvg = hasLogoImg
      ? [
          '  <g transform="translate(82,196)">',
          '    <image href="' + esc(rawLogo) + '" x="0" y="0" width="248" height="71.2" preserveAspectRatio="xMinYMid meet"/>',
          '    <text x="4" y="96" fill="#6E6E73" font-family="-apple-system,SF Pro Text,sans-serif" font-size="14" font-weight="500" letter-spacing="0.8">' + sub + '</text>',
          '  </g>'
        ].join('\n')
      : [
          '  <g transform="translate(106,246)">',
          '    <text x="0" y="0" fill="#1D1D1F" font-family="-apple-system,SF Pro Display,PingFang SC,sans-serif" font-size="34" font-weight="700" letter-spacing="1.5">' + brand + '</text>',
          '    <rect x="148" y="-28" width="24" height="30" rx="3.5" fill="#D9362B"/>',
          '    <text x="160" y="-7" text-anchor="middle" fill="#FFFFFF" font-family="PingFang SC,sans-serif" font-size="14" font-weight="700">星</text>',
          '    <text x="0" y="30" fill="#6E6E73" font-family="-apple-system,SF Pro Text,sans-serif" font-size="14" font-weight="500" letter-spacing="0.8">' + sub + '</text>',
          '  </g>'
        ].join('\n');

    var bgSvg = [
      '<svg class="wm-store-bg-svg" viewBox="0 0 1776 840" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">',
      '  <defs>',
      '    <linearGradient id="cc-wall" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#F6F5F0"/><stop offset="100%" stop-color="#EBE9E1"/>',
      '    </linearGradient>',
      '    <linearGradient id="cc-floor" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#4D5056"/><stop offset="100%" stop-color="#36393E"/>',
      '    </linearGradient>',
      '    <linearGradient id="cc-lightbox-bg" x1="0" y1="0" x2="1" y2="1">',
      '      <stop offset="0%" stop-color="#191B20"/><stop offset="100%" stop-color="#0E1014"/>',
      '    </linearGradient>',
      '  </defs>',

      // Ceiling strip & linear LED light bars
      '  <rect x="0" y="0" width="1776" height="126" fill="#EBE9E1"/>',
      '  <rect x="160" y="48" width="420" height="11" rx="5.5" fill="#FFFFFF"/>',
      '  <rect x="678" y="48" width="420" height="11" rx="5.5" fill="#FFFFFF"/>',
      '  <rect x="1196" y="48" width="420" height="11" rx="5.5" fill="#FFFFFF"/>',

      // Warm matte off-white service wall
      '  <rect x="0" y="126" width="1776" height="482" fill="url(#cc-wall)"/>',
      '  <line x1="0" y1="126" x2="1776" y2="126" stroke="#DBD9D0" stroke-width="2"/>',

      // Subtle architectural vertical panel seams on back wall
      '  <g stroke="rgba(160,156,146,0.22)" stroke-width="1.5">',
      '    <line x1="396" y1="126" x2="396" y2="608"/>',
      '    <line x1="1380" y1="126" x2="1380" y2="608"/>',
      '  </g>',

      // Left wall brand plaque (uses authentic top-right KGXC logo when available)
      brandPlaqueSvg,

      // Centered large dark-framed hero product lightbox
      '  <rect x="488" y="176" width="800" height="346" rx="6" fill="#111216"/>',
      '  <rect x="502" y="190" width="772" height="318" rx="3" fill="url(#cc-lightbox-bg)"/>',
      '  <text x="888" y="252" text-anchor="middle" fill="#F5F5F7" font-family="-apple-system,SF Pro Display,sans-serif" font-size="24" font-weight="600" letter-spacing="2.2">' + lightboxTitle + '</text>',
      // Minimalist 3-device metallic silhouettes inside lightbox
      '  <g opacity="0.92">',
      '    <rect x="652" y="284" width="118" height="196" rx="22" fill="#2D313A" stroke="#5A6170" stroke-width="2"/>',
      '    <rect x="668" y="300" width="54" height="54" rx="14" fill="#1E2128" stroke="#6E7687" stroke-width="1.5"/>',
      '    <circle cx="684" cy="316" r="8" fill="#101216"/><circle cx="706" cy="316" r="8" fill="#101216"/><circle cx="695" cy="336" r="8" fill="#101216"/>',

      '    <rect x="829" y="274" width="118" height="206" rx="22" fill="#C27442" stroke="#E0A176" stroke-width="2"/>',
      '    <rect x="845" y="290" width="54" height="54" rx="14" fill="#A85E31" stroke="#E6B28E" stroke-width="1.5"/>',
      '    <circle cx="861" cy="306" r="8" fill="#26170E"/><circle cx="883" cy="306" r="8" fill="#26170E"/><circle cx="872" cy="326" r="8" fill="#26170E"/>',

      '    <rect x="1006" y="284" width="118" height="196" rx="22" fill="#D8D9DD" stroke="#F0F1F5" stroke-width="2"/>',
      '    <rect x="1022" y="300" width="54" height="54" rx="14" fill="#C4C6CC" stroke="#EAECEF" stroke-width="1.5"/>',
      '    <circle cx="1038" cy="316" r="8" fill="#252830"/><circle cx="1060" cy="316" r="8" fill="#252830"/><circle cx="1049" cy="336" r="8" fill="#252830"/>',
      '  </g>',

      // Right clean accessory wall cabinet with hanging MagSafe phone cases & display niche
      '  <rect x="1440" y="186" width="268" height="412" rx="4" fill="#C4C5C1"/>',
      '  <rect x="1458" y="206" width="232" height="106" rx="3" fill="#DDDDD9"/>',
      '  <line x1="1468" y1="220" x2="1680" y2="220" stroke="#B5B6B2" stroke-width="2"/>',
      // Row 1 hanging phone cases (4 colors with camera cutout + MagSafe ring)
      '  <g>',
      '    <rect x="1490" y="217" width="8" height="8" rx="2" fill="#8E9094"/>',
      '    <rect x="1474" y="225" width="40" height="74" rx="8" fill="#32363F" stroke="#4A4F5C" stroke-width="1.2"/>',
      '    <rect x="1480" y="231" width="14" height="14" rx="3.5" fill="#1E2026"/>',
      '    <circle cx="1494" cy="266" r="10" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.8"/>',
      '    <rect x="1544" y="217" width="8" height="8" rx="2" fill="#8E9094"/>',
      '    <rect x="1528" y="225" width="40" height="74" rx="8" fill="#6B8074" stroke="#566A5F" stroke-width="1.2"/>',
      '    <rect x="1534" y="231" width="14" height="14" rx="3.5" fill="#4D6055"/>',
      '    <circle cx="1548" cy="266" r="10" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="1.8"/>',
      '    <rect x="1598" y="217" width="8" height="8" rx="2" fill="#8E9094"/>',
      '    <rect x="1582" y="225" width="40" height="74" rx="8" fill="#C07A54" stroke="#A36341" stroke-width="1.2"/>',
      '    <rect x="1588" y="231" width="14" height="14" rx="3.5" fill="#8F5333"/>',
      '    <circle cx="1602" cy="266" r="10" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="1.8"/>',
      '    <rect x="1652" y="217" width="8" height="8" rx="2" fill="#8E9094"/>',
      '    <rect x="1636" y="225" width="40" height="74" rx="8" fill="#4A6282" stroke="#3A4E69" stroke-width="1.2"/>',
      '    <rect x="1642" y="231" width="14" height="14" rx="3.5" fill="#32445C"/>',
      '    <circle cx="1656" cy="266" r="10" fill="none" stroke="rgba(255,255,255,0.32)" stroke-width="1.8"/>',
      '  </g>',
      '  <rect x="1458" y="328" width="232" height="106" rx="3" fill="#DDDDD9"/>',
      '  <line x1="1468" y1="342" x2="1680" y2="342" stroke="#B5B6B2" stroke-width="2"/>',
      // Row 2 hanging phone cases
      '  <g>',
      '    <rect x="1490" y="339" width="8" height="8" rx="2" fill="#8E9094"/>',
      '    <rect x="1474" y="347" width="40" height="74" rx="8" fill="#6E5668" stroke="#594454" stroke-width="1.2"/>',
      '    <rect x="1480" y="353" width="14" height="14" rx="3.5" fill="#4B3846"/>',
      '    <circle cx="1494" cy="388" r="10" fill="none" stroke="rgba(255,255,255,0.32)" stroke-width="1.8"/>',
      '    <rect x="1544" y="339" width="8" height="8" rx="2" fill="#8E9094"/>',
      '    <rect x="1528" y="347" width="40" height="74" rx="8" fill="#C8BCA6" stroke="#B0A48E" stroke-width="1.2"/>',
      '    <rect x="1534" y="353" width="14" height="14" rx="3.5" fill="#9F937D"/>',
      '    <circle cx="1548" cy="388" r="10" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.8"/>',
      '    <rect x="1598" y="339" width="8" height="8" rx="2" fill="#8E9094"/>',
      '    <rect x="1582" y="347" width="40" height="74" rx="8" fill="#5F6672" stroke="#4A505A" stroke-width="1.2"/>',
      '    <rect x="1588" y="353" width="14" height="14" rx="3.5" fill="#3D424B"/>',
      '    <circle cx="1602" cy="388" r="10" fill="none" stroke="rgba(255,255,255,0.30)" stroke-width="1.8"/>',
      '    <rect x="1652" y="339" width="8" height="8" rx="2" fill="#8E9094"/>',
      '    <rect x="1636" y="347" width="40" height="74" rx="8" fill="#E5E6E8" stroke="#C6C8CC" stroke-width="1.2"/>',
      '    <rect x="1642" y="353" width="14" height="14" rx="3.5" fill="#C4C7CD"/>',
      '    <circle cx="1656" cy="388" r="10" fill="none" stroke="rgba(120,126,136,0.38)" stroke-width="1.8"/>',
      '  </g>',
      // Lower dark illuminated accessory niche (HomePod duo + white Apple accessory boxes)
      '  <rect x="1458" y="450" width="232" height="126" rx="3" fill="#26282D"/>',
      '  <rect x="1482" y="502" width="34" height="52" rx="11" fill="#454952" stroke="#5C616D" stroke-width="1.2"/>',
      '  <rect x="1526" y="502" width="34" height="52" rx="11" fill="#ECECE8" stroke="#D0D0CA" stroke-width="1.2"/>',
      '  <rect x="1578" y="516" width="44" height="38" rx="3" fill="#F5F5F3" stroke="#D2D3CF" stroke-width="1"/>',
      '  <rect x="1630" y="516" width="44" height="38" rx="3" fill="#F5F5F3" stroke="#D2D3CF" stroke-width="1"/>',

      // Charcoal tiled floor
      '  <rect x="0" y="608" width="1776" height="232" fill="url(#cc-floor)"/>',
      '  <line x1="0" y1="608" x2="1776" y2="608" stroke="#2C2F34" stroke-width="2.5"/>',
      '  <g stroke="rgba(255,255,255,0.06)" stroke-width="1.2">',
      '    <line x1="0" y1="670" x2="1776" y2="670"/>',
      '    <line x1="0" y1="748" x2="1776" y2="748"/>',
      '    <line x1="320" y1="608" x2="180" y2="840"/>',
      '    <line x1="720" y1="608" x2="670" y2="840"/>',
      '    <line x1="1056" y1="608" x2="1106" y2="840"/>',
      '    <line x1="1456" y1="608" x2="1596" y2="840"/>',
      '  </g>',
      '</svg>'
    ].join('\n');

    // Foreground pure-white monolithic service/cashier counter
    // Positioned cleanly on left-center (x: 150..1040) so staff behind counter is naturally occluded from waist down,
    // while customer standing in front-right (x: ~1160) is completely unobstructed!
    // Foreground pure-white solid monolithic service/cashier counter (uses solid hex fills — never transparent!)
    var fgSvg = [
      '<svg class="wm-store-fg-svg" viewBox="0 0 1776 840" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">',
      // Soft floor shadow
      '  <rect x="138" y="758" width="914" height="24" rx="12" fill="#181A1E" opacity="0.34"/>',
      // Recessed toe-kick apron
      '  <rect x="172" y="742" width="846" height="22" rx="2" fill="#C9C9C4"/>',
      // Monolithic solid white counter body (no url() gradient dependency that could vanish under display:none)
      '  <rect x="150" y="556" width="890" height="22" rx="4" fill="#FFFFFF" stroke="#DCDCD6" stroke-width="1.5"/>',
      '  <rect x="158" y="578" width="874" height="168" rx="3" fill="#F8F8F6" stroke="#D8D8D2" stroke-width="1.5"/>',
      '  <rect x="160" y="716" width="870" height="28" rx="1" fill="#EEEEEC"/>',
      // Subtle architectural vertical panel lines on counter front
      '  <line x1="450" y1="578" x2="450" y2="746" stroke="#DFDFDA" stroke-width="1.5"/>',
      '  <line x1="742" y1="578" x2="742" y2="746" stroke="#DFDFDA" stroke-width="1.5"/>',

      // Sleek white/silver Apple-style acrylic QR tabletop standee on left side of counter
      '  <g transform="translate(224,496)">',
      '    <rect x="2" y="0" width="46" height="56" rx="5" fill="#FFFFFF" stroke="#CFD3DA" stroke-width="1.4"/>',
      '    <rect x="10" y="8" width="30" height="28" rx="3" fill="#F3F5F8" stroke="#DCE1E8" stroke-width="1"/>',
      '    <rect x="14" y="12" width="8" height="8" rx="1.5" fill="#334155"/>',
      '    <rect x="28" y="12" width="8" height="8" rx="1.5" fill="#334155"/>',
      '    <rect x="14" y="24" width="8" height="8" rx="1.5" fill="#334155"/>',
      '    <rect x="26" y="24" width="4" height="4" rx="0.8" fill="#2563EB"/>',
      '    <rect x="32" y="28" width="4" height="4" rx="0.8" fill="#334155"/>',
      '    <rect x="12" y="42" width="26" height="3.5" rx="1.7" fill="#94A3B8"/>',
      '    <rect x="16" y="48" width="18" height="2.5" rx="1.2" fill="#CBD5E1"/>',
      '    <rect x="-3" y="54" width="56" height="6" rx="2.5" fill="#C4C8CE" stroke="#A9AEB6" stroke-width="1"/>',
      '  </g>',

      // Sleek aluminum iMac POS terminal on right side of counter (angled away from staff face)
      '  <g transform="translate(816,456)">',
      '    <rect x="26" y="76" width="44" height="22" rx="2" fill="#C4C8CE"/>',
      '    <rect x="12" y="96" width="72" height="6" rx="3" fill="#B0B5BC"/>',
      '    <rect x="0" y="0" width="114" height="78" rx="6" fill="#E6E8EC" stroke="#B7BCC4" stroke-width="1.8"/>',
      '    <rect x="5" y="5" width="104" height="60" rx="3" fill="#232832"/>',
      '    <circle cx="57" cy="71" r="2.2" fill="#9AA0AA"/>',
      '  </g>',

      // Compact white POS card reader next to iMac
      '  <rect x="760" y="544" width="38" height="12" rx="3" fill="#F2F2F0" stroke="#CFD0CC" stroke-width="1.2"/>',
      '</svg>'
    ].join('\n');

    return {
      id: 'cashier_counter',
      label: '收银台前',
      floorY: 752,
      bgSvg: bgSvg,
      fgSvg: fgSvg,
      defaultActors: [
        { id: 'staff_01', x: 560, y: 744, scale: 1.05, facing: 'right', depth: 'behind' },
        { id: 'cust_01', x: 1188, y: 758, scale: 1.05, facing: 'left', depth: 'front' }
      ],
      cameraPresets: {
        wide: { scale: 1.0, tx: 0, ty: 0 },
        pushDialogue: { scale: 1.12, tx: -10, ty: -14 }
      }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
