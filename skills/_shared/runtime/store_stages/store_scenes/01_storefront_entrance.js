(function (global) {
  'use strict';
  var reg = global.__STORE_SCENES_REGISTRY__ = global.__STORE_SCENES_REGISTRY__ || {};

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /**
   * 01 门前 / storefront_entrance
   * 参考真实 APR 授权专营店门头：宽幅哑光黑门头 + 白色品牌字 + 两侧 Apple Premium Reseller 标识 +
   * 商场浅米色水磨石外廊 + 左侧白色嵌入式展示墙与黑框立牌 + 敞开式深灰地砖前厅纵深。
   */
  reg.storefront_entrance = function buildStorefrontEntrance(opts) {
    opts = opts || {};
    var brand = esc(opts.brandName || 'KG 酷果');
    var sub = esc(opts.brandSub || 'Apple Premium Reseller');
    var bannerText = esc(opts.bannerText || '全新体验 · 欢迎进店');
    var rawLogo = opts.logoUri || (typeof window !== 'undefined' && window.__BRAND_LOGO_URI__) || '';
    var hasLogoImg = Boolean(rawLogo && rawLogo.indexOf('data:image/') === 0);
    var fasciaBrandSvg = hasLogoImg
      ? [
          '  <rect x="756" y="26" width="264" height="68" rx="14" fill="#F7F7F5"/>',
          '  <image href="' + esc(rawLogo) + '" x="778" y="33" width="220" height="54" preserveAspectRatio="xMidYMid meet"/>',
          '  <text x="888" y="124" text-anchor="middle" fill="#B5B8C0" font-family="-apple-system,SF Pro Text,sans-serif" font-size="15" font-weight="500" letter-spacing="1.6">' + sub + '</text>'
        ].join('\n')
      : [
          '  <text x="862" y="88" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system,SF Pro Display,PingFang SC,sans-serif" font-size="44" font-weight="700" letter-spacing="3">' + brand + '</text>',
          '  <rect x="970" y="54" width="28" height="36" rx="4" fill="#D9362B"/>',
          '  <text x="984" y="79" text-anchor="middle" fill="#FFFFFF" font-family="PingFang SC,sans-serif" font-size="16" font-weight="700">星</text>',
          '  <text x="888" y="122" text-anchor="middle" fill="#B5B8C0" font-family="-apple-system,SF Pro Text,sans-serif" font-size="15" font-weight="500" letter-spacing="1.6">' + sub + '</text>'
        ].join('\n');

    var bgSvg = [
      '<svg class="wm-store-bg-svg" viewBox="0 0 1776 840" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">',
      '  <defs>',
      '    <linearGradient id="sf-fascia" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#191B1F"/><stop offset="100%" stop-color="#111215"/>',
      '    </linearGradient>',
      '    <linearGradient id="sf-mall-floor" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#DED9CE"/><stop offset="100%" stop-color="#CBC5B8"/>',
      '    </linearGradient>',
      '    <linearGradient id="sf-inner-floor" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#53565C"/><stop offset="100%" stop-color="#3C3F44"/>',
      '    </linearGradient>',
      '    <linearGradient id="sf-wall" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#F6F5F0"/><stop offset="100%" stop-color="#E8E6DE"/>',
      '    </linearGradient>',
      '    <linearGradient id="sf-light-glow" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.9"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>',
      '    </linearGradient>',
      '  </defs>',

      // Interior back wall visible through wide open entrance
      '  <rect x="0" y="0" width="1776" height="632" fill="url(#sf-wall)"/>',
      // Interior ceiling soffit & perspective linear LED bars
      '  <polygon points="240,148 1536,148 1440,290 336,290" fill="#ECEAE3"/>',
      '  <polygon points="460,156 492,156 540,282 518,282" fill="#FFFFFF" opacity="0.92"/>',
      '  <polygon points="730,156 756,156 774,282 756,282" fill="#FFFFFF" opacity="0.92"/>',
      '  <polygon points="1020,156 1046,156 1020,282 1002,282" fill="#FFFFFF" opacity="0.92"/>',
      '  <polygon points="1284,156 1316,156 1258,282 1236,282" fill="#FFFFFF" opacity="0.92"/>',

      // Distant interior wall & subtle hero lightbox
      '  <rect x="336" y="290" width="1104" height="292" fill="#F2F1EC"/>',
      '  <rect x="664" y="330" width="448" height="196" rx="4" fill="#17191D"/>',
      '  <rect x="676" y="342" width="424" height="172" rx="2" fill="#23262C"/>',
      '  <circle cx="842" cy="428" r="46" fill="#3B4252" opacity="0.55"/>',
      '  <circle cx="934" cy="428" r="46" fill="#C97E4B" opacity="0.45"/>',
      '  <text x="888" y="438" text-anchor="middle" fill="#F5F5F7" font-family="-apple-system,SF Pro Display,PingFang SC,sans-serif" font-size="22" font-weight="600" letter-spacing="1.5">iPhone</text>',

      // Distant interior gray accessory shelves populated with miniature hanging phone cases & boxes
      '  <rect x="356" y="328" width="248" height="248" rx="3" fill="#B9BAB7"/>',
      '  <rect x="372" y="344" width="216" height="58" rx="2" fill="#DCDDD9"/>',
      '  <rect x="388" y="354" width="26" height="40" rx="4" fill="#353942"/><rect x="424" y="354" width="26" height="40" rx="4" fill="#6B8074"/>',
      '  <rect x="460" y="354" width="26" height="40" rx="4" fill="#C07A54"/><rect x="496" y="354" width="26" height="40" rx="4" fill="#4A6282"/>',
      '  <rect x="532" y="354" width="26" height="40" rx="4" fill="#C8BCA6"/>',
      '  <rect x="372" y="414" width="216" height="58" rx="2" fill="#DCDDD9"/>',
      '  <rect x="388" y="424" width="26" height="40" rx="4" fill="#6E5668"/><rect x="424" y="424" width="26" height="40" rx="4" fill="#5F6672"/>',
      '  <rect x="460" y="424" width="26" height="40" rx="4" fill="#475E54"/><rect x="496" y="424" width="26" height="40" rx="4" fill="#E2E4E8"/>',
      '  <rect x="532" y="424" width="26" height="40" rx="4" fill="#353942"/>',
      '  <rect x="372" y="484" width="216" height="72" rx="2" fill="#2B2D31"/>',
      '  <rect x="414" y="508" width="28" height="36" rx="8" fill="#4A4E57"/><rect x="458" y="508" width="28" height="36" rx="8" fill="#E8E8E4"/>',
      '  <rect x="508" y="516" width="54" height="28" rx="2" fill="#F2F2EE"/>',
      '  <rect x="1172" y="328" width="248" height="248" rx="3" fill="#B9BAB7"/>',
      '  <rect x="1188" y="344" width="216" height="58" rx="2" fill="#DCDDD9"/>',
      '  <rect x="1204" y="354" width="26" height="40" rx="4" fill="#4A6282"/><rect x="1240" y="354" width="26" height="40" rx="4" fill="#C07A54"/>',
      '  <rect x="1276" y="354" width="26" height="40" rx="4" fill="#6B8074"/><rect x="1312" y="354" width="26" height="40" rx="4" fill="#353942"/>',
      '  <rect x="1348" y="354" width="26" height="40" rx="4" fill="#C8BCA6"/>',
      '  <rect x="1188" y="414" width="216" height="58" rx="2" fill="#DCDDD9"/>',
      '  <rect x="1204" y="424" width="26" height="40" rx="4" fill="#E2E4E8"/><rect x="1240" y="424" width="26" height="40" rx="4" fill="#6E5668"/>',
      '  <rect x="1276" y="424" width="26" height="40" rx="4" fill="#5F6672"/><rect x="1312" y="424" width="26" height="40" rx="4" fill="#475E54"/>',
      '  <rect x="1348" y="424" width="26" height="40" rx="4" fill="#C07A54"/>',
      '  <rect x="1188" y="484" width="216" height="72" rx="2" fill="#DCDDD9"/>',
      '  <rect x="1204" y="508" width="54" height="36" rx="3" fill="#F5F5F3" stroke="#C5C6C2" stroke-width="1"/>',
      '  <rect x="1268" y="508" width="54" height="36" rx="3" fill="#F5F5F3" stroke="#C5C6C2" stroke-width="1"/>',
      '  <rect x="1332" y="508" width="54" height="36" rx="3" fill="#F5F5F3" stroke="#C5C6C2" stroke-width="1"/>',

      // Distant white interior display tables
      '  <rect x="520" y="538" width="240" height="44" rx="4" fill="#F8F8F6" stroke="#DCDCD7" stroke-width="1.5"/>',
      '  <rect x="1016" y="538" width="240" height="44" rx="4" fill="#F8F8F6" stroke="#DCDCD7" stroke-width="1.5"/>',

      // Interior dark charcoal tile floor leading up to entrance threshold
      '  <polygon points="336,582 1440,582 1560,656 216,656" fill="url(#sf-inner-floor)"/>',
      '  <line x1="216" y1="656" x2="1560" y2="656" stroke="#26282C" stroke-width="3"/>',

      // Mall warm-beige terrazzo corridor floor (foreground)
      '  <rect x="0" y="656" width="1776" height="184" fill="url(#sf-mall-floor)"/>',
      '  <g stroke="rgba(120,112,98,0.16)" stroke-width="1.2">',
      '    <line x1="0" y1="712" x2="1776" y2="712"/>',
      '    <line x1="0" y1="776" x2="1776" y2="776"/>',
      '    <line x1="260" y1="656" x2="180" y2="840"/>',
      '    <line x1="580" y1="656" x2="520" y2="840"/>',
      '    <line x1="888" y1="656" x2="888" y2="840"/>',
      '    <line x1="1196" y1="656" x2="1256" y2="840"/>',
      '    <line x1="1516" y1="656" x2="1596" y2="840"/>',
      '  </g>',

      // Left architectural column + recessed white iMac/Watch window niche
      '  <rect x="0" y="148" width="270" height="516" fill="#F4F3EE"/>',
      '  <rect x="24" y="188" width="212" height="436" rx="4" fill="#FFFFFF" stroke="#DDDCD5" stroke-width="2"/>',
      '  <rect x="46" y="216" width="168" height="220" rx="3" fill="#F5F5F7"/>',
      '  <rect x="86" y="274" width="88" height="62" rx="4" fill="#D5D9E0" stroke="#A6ACB8" stroke-width="1.5"/>',
      '  <rect x="122" y="336" width="16" height="22" fill="#B6BBC4"/>',
      '  <rect x="104" y="358" width="52" height="5" rx="2" fill="#AEB3BC"/>',
      '  <text x="130" y="406" text-anchor="middle" fill="#6E727A" font-family="-apple-system,PingFang SC,sans-serif" font-size="14" font-weight="500">' + bannerText + '</text>',
      '  <rect x="270" y="148" width="36" height="516" fill="#E3E1D9"/>',

      // Right architectural column + sleek black glass framing
      '  <rect x="1506" y="148" width="270" height="516" fill="#F4F3EE"/>',
      '  <rect x="1470" y="148" width="36" height="516" fill="#E3E1D9"/>',
      '  <rect x="1540" y="214" width="196" height="392" rx="4" fill="#1B1D22"/>',
      '  <rect x="1552" y="226" width="172" height="368" rx="2" fill="#272A31"/>',
      '  <rect x="1592" y="318" width="92" height="162" rx="14" fill="#111216" stroke="#6E7480" stroke-width="2"/>',
      '  <circle cx="1618" cy="346" r="10" fill="#2A2F39" stroke="#858C9A" stroke-width="1.5"/>',
      '  <circle cx="1644" cy="364" r="10" fill="#2A2F39" stroke="#858C9A" stroke-width="1.5"/>',

      // Wide matte-black APR storefront fascia header
      '  <rect x="0" y="0" width="1776" height="152" fill="url(#sf-fascia)"/>',
      '  <rect x="0" y="148" width="1776" height="4" fill="#2C2F36"/>',
      // Center brand lockup (uses authentic KGXC logo when available)
      fasciaBrandSvg,
      // Flanking APR badges on fascia
      '  <g fill="#E5E7EB" font-family="-apple-system,SF Pro Text,sans-serif" font-size="15" font-weight="500">',
      '    <text x="154" y="84" text-anchor="middle" opacity="0.9">Apple</text>',
      '    <text x="154" y="106" text-anchor="middle" font-size="12" fill="#9CA3AF">Premium Reseller</text>',
      '    <text x="1622" y="84" text-anchor="middle" opacity="0.9">Apple</text>',
      '    <text x="1622" y="106" text-anchor="middle" font-size="12" fill="#9CA3AF">Premium Reseller</text>',
      '  </g>',
      '</svg>'
    ].join('\n');

    // Foreground: subtle black-framed floor welcome standee on far left (never blocks center actors)
    var fgSvg = [
      '<svg class="wm-store-fg-svg" viewBox="0 0 1776 840" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">',
      '  <g opacity="0.96">',
      '    <rect x="296" y="458" width="112" height="232" rx="4" fill="#17191D"/>',
      '    <rect x="304" y="466" width="96" height="194" rx="2" fill="#F8F8F6"/>',
      '    <text x="352" y="514" text-anchor="middle" fill="#1D1D1F" font-family="-apple-system,PingFang SC,sans-serif" font-size="15" font-weight="700">欢迎光临</text>',
      '    <rect x="326" y="534" width="52" height="72" rx="8" fill="#E8ECEF" stroke="#C5CBD3" stroke-width="1.5"/>',
      '    <rect x="322" y="684" width="60" height="8" rx="3" fill="#2A2D33"/>',
      '  </g>',
      '</svg>'
    ].join('\n');

    return {
      id: 'storefront_entrance',
      label: '门前',
      floorY: 742,
      bgSvg: bgSvg,
      fgSvg: fgSvg,
      defaultActors: [
        { id: 'staff_01', x: 660, y: 740, scale: 1.02, facing: 'right', depth: 'front' },
        { id: 'cust_01', x: 1120, y: 746, scale: 1.02, facing: 'left', depth: 'front' }
      ],
      cameraPresets: {
        wide: { scale: 1.0, tx: 0, ty: 0 },
        pushCenter: { scale: 1.12, tx: 0, ty: -14 }
      }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
