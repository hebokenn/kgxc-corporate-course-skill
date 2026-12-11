(function (global) {
  'use strict';
  var reg = global.__STORE_SCENES_REGISTRY__ = global.__STORE_SCENES_REGISTRY__ || {};

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /**
   * 03 展桌前 / display_table
   * 参考真实 APR 体验展桌区：纯白矩形体验桌位于中前景（fgSvg 遮挡桌后店员下半身，桌前顾客完整可见），
   * 桌面陈列演示 iPhone / iPad / Apple Watch 支架，下方黑色极简圆凳；背景为暖白墙、线型顶灯与宽幅背光海报。
   */
  reg.display_table = function buildDisplayTable(opts) {
    opts = opts || {};
    var bannerTitle = esc(opts.bannerTitle || 'iPhone · iPad · Mac 体验区');

    var bgSvg = [
      '<svg class="wm-store-bg-svg" viewBox="0 0 1776 840" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">',
      '  <defs>',
      '    <linearGradient id="dt-wall" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#F7F6F1"/><stop offset="100%" stop-color="#EBE9E1"/>',
      '    </linearGradient>',
      '    <linearGradient id="dt-floor" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#505359"/><stop offset="100%" stop-color="#373A3F"/>',
      '    </linearGradient>',
      '  </defs>',

      // Ceiling + linear LED lights
      '  <rect x="0" y="0" width="1776" height="164" fill="#ECEAE2"/>',
      '  <rect x="190" y="64" width="380" height="12" rx="6" fill="#FFFFFF"/>',
      '  <rect x="698" y="64" width="380" height="12" rx="6" fill="#FFFFFF"/>',
      '  <rect x="1206" y="64" width="380" height="12" rx="6" fill="#FFFFFF"/>',

      // Warm plaster back wall
      '  <rect x="0" y="164" width="1776" height="430" fill="url(#dt-wall)"/>',
      '  <line x1="0" y1="164" x2="1776" y2="164" stroke="#DCDAD1" stroke-width="2"/>',

      // Wide backlit gallery wall banner in background
      '  <rect x="164" y="210" width="900" height="260" rx="6" fill="#FFFFFF" stroke="#E0DFD8" stroke-width="2"/>',
      '  <text x="224" y="290" fill="#1D1D1F" font-family="-apple-system,SF Pro Display,PingFang SC,sans-serif" font-size="30" font-weight="600">' + bannerTitle + '</text>',
      '  <text x="224" y="328" fill="#6E6E73" font-family="-apple-system,PingFang SC,sans-serif" font-size="16">现场上手体验 · 数据迁移 · 新机设置</text>',
      // Clean minimalist device trio illustration on wall banner
      '  <g transform="translate(740,248)">',
      '    <rect x="0" y="34" width="76" height="132" rx="14" fill="#1F2228" stroke="#9AA1AD" stroke-width="2"/>',
      '    <rect x="8" y="42" width="60" height="116" rx="10" fill="#3B495E"/>',
      '    <rect x="98" y="16" width="142" height="150" rx="12" fill="#1F2228" stroke="#9AA1AD" stroke-width="2"/>',
      '    <rect x="108" y="26" width="122" height="130" rx="8" fill="#E8E4DC"/>',
      '  </g>',

      // Right modular light-gray accessory wall populated with hanging MagSafe phone cases, HomePods & accessory boxes
      '  <rect x="1140" y="200" width="548" height="390" rx="4" fill="#BDBEB9"/>',
      '  <rect x="1160" y="220" width="244" height="350" rx="3" fill="#D8D9D5"/>',
      '  <rect x="1424" y="220" width="244" height="350" rx="3" fill="#D8D9D5"/>',
      '  <g fill="#ECECE9" stroke="#B7B8B4" stroke-width="1">',
      '    <rect x="1180" y="242" width="46" height="72" rx="4"/><rect x="1236" y="242" width="46" height="72" rx="4"/>',
      '    <rect x="1292" y="242" width="46" height="72" rx="4"/><rect x="1348" y="242" width="38" height="72" rx="4"/>',
      '    <rect x="1180" y="334" width="46" height="72" rx="4"/><rect x="1236" y="334" width="46" height="72" rx="4"/>',
      '    <rect x="1292" y="334" width="46" height="72" rx="4"/><rect x="1348" y="334" width="38" height="72" rx="4"/>',
      '  </g>',
      // Colorful hanging phone cases inside peg cards
      '  <g>',
      '    <rect x="1188" y="252" width="30" height="52" rx="6" fill="#32363F"/><rect x="1244" y="252" width="30" height="52" rx="6" fill="#6B8074"/>',
      '    <rect x="1300" y="252" width="30" height="52" rx="6" fill="#C07A54"/><rect x="1354" y="252" width="26" height="52" rx="6" fill="#4A6282"/>',
      '    <rect x="1188" y="344" width="30" height="52" rx="6" fill="#6E5668"/><rect x="1244" y="344" width="30" height="52" rx="6" fill="#C8BCA6"/>',
      '    <rect x="1300" y="344" width="30" height="52" rx="6" fill="#5F6672"/><rect x="1354" y="344" width="26" height="52" rx="6" fill="#475E54"/>',
      '  </g>',
      // Lower accessory boxes on left bay
      '  <rect x="1180" y="440" width="62" height="52" rx="3" fill="#F6F6F4" stroke="#C4C5C1" stroke-width="1"/>',
      '  <rect x="1252" y="440" width="62" height="52" rx="3" fill="#F6F6F4" stroke="#C4C5C1" stroke-width="1"/>',
      '  <rect x="1324" y="440" width="62" height="52" rx="3" fill="#F6F6F4" stroke="#C4C5C1" stroke-width="1"/>',
      // Right bay dark HomePod niche + stocked white accessory shelves
      '  <rect x="1444" y="242" width="204" height="106" rx="3" fill="#23252A"/>',
      '  <rect x="1486" y="278" width="38" height="54" rx="11" fill="#454952" stroke="#5E636F" stroke-width="1.2"/>',
      '  <rect x="1562" y="278" width="38" height="54" rx="11" fill="#ECECE8" stroke="#D0D0CA" stroke-width="1.2"/>',
      '  <rect x="1444" y="366" width="204" height="84" rx="3" fill="#C9CAC6"/>',
      '  <rect x="1458" y="388" width="52" height="48" rx="3" fill="#F6F6F4" stroke="#BCBEBA" stroke-width="1"/>',
      '  <rect x="1520" y="388" width="52" height="48" rx="3" fill="#F6F6F4" stroke="#BCBEBA" stroke-width="1"/>',
      '  <rect x="1582" y="388" width="52" height="48" rx="3" fill="#F6F6F4" stroke="#BCBEBA" stroke-width="1"/>',
      '  <rect x="1444" y="468" width="204" height="84" rx="3" fill="#C9CAC6"/>',
      '  <rect x="1458" y="490" width="82" height="48" rx="3" fill="#F6F6F4" stroke="#BCBEBA" stroke-width="1"/>',
      '  <rect x="1552" y="490" width="82" height="48" rx="3" fill="#F6F6F4" stroke="#BCBEBA" stroke-width="1"/>',

      // Charcoal tiled floor
      '  <rect x="0" y="594" width="1776" height="246" fill="url(#dt-floor)"/>',
      '  <line x1="0" y1="594" x2="1776" y2="594" stroke="#2D3035" stroke-width="2.5"/>',
      '  <g stroke="rgba(255,255,255,0.06)" stroke-width="1.2">',
      '    <line x1="0" y1="654" x2="1776" y2="654"/>',
      '    <line x1="0" y1="734" x2="1776" y2="734"/>',
      '    <line x1="340" y1="594" x2="210" y2="840"/>',
      '    <line x1="710" y1="594" x2="660" y2="840"/>',
      '    <line x1="1066" y1="594" x2="1116" y2="840"/>',
      '    <line x1="1436" y1="594" x2="1566" y2="840"/>',
      '  </g>',
      '</svg>'
    ].join('\n');

    // Foreground pure-white solid experience display table (solid hex fills — never transparent under display:none!)
    var fgSvg = [
      '<svg class="wm-store-fg-svg" viewBox="0 0 1776 840" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">',
      // Floor shadow under table
      '  <rect x="276" y="760" width="1224" height="28" rx="14" fill="#1A1C20" opacity="0.34"/>',
      // Black minimalist stools tucked slightly under table
      '  <g fill="#222428">',
      '    <rect x="440" y="676" width="76" height="14" rx="7"/>',
      '    <rect x="472" y="690" width="12" height="72" rx="3"/>',
      '    <rect x="448" y="758" width="60" height="8" rx="4"/>',
      '    <rect x="1260" y="676" width="76" height="14" rx="7"/>',
      '    <rect x="1292" y="690" width="12" height="72" rx="3"/>',
      '    <rect x="1268" y="758" width="60" height="8" rx="4"/>',
      '  </g>',
      // Pure matte-white solid experience table body
      '  <rect x="292" y="574" width="1192" height="24" rx="4" fill="#FFFFFF" stroke="#DCDCD7" stroke-width="1.5"/>',
      '  <rect x="308" y="598" width="1160" height="168" rx="3" fill="#F8F8F6" stroke="#D8D8D3" stroke-width="1.5"/>',
      '  <rect x="310" y="736" width="1156" height="28" rx="1" fill="#EEEEEC"/>',
      // Subtle recessed architectural seam
      '  <line x1="308" y1="636" x2="1468" y2="636" stroke="#DCDCD7" stroke-width="1.5"/>',
      // Demo devices on tabletop (iPhone stands + iPad + MacBook silhouette)
      '  <g>',
      '    <polygon points="486,574 504,540 532,540 518,574" fill="#2A2E37"/>',
      '    <rect x="506" y="544" width="20" height="26" rx="2" fill="#6380A6"/>',
      '    <polygon points="846,574 868,526 926,526 908,574" fill="#23262D"/>',
      '    <rect x="872" y="532" width="46" height="36" rx="3" fill="#DDE4EE"/>',
      '    <rect x="822" y="570" width="112" height="5" rx="2" fill="#B5B8BF"/>',
      '    <polygon points="1220,574 1234,542 1260,542 1248,574" fill="#2A2E37"/>',
      '    <rect x="1236" y="546" width="18" height="24" rx="2" fill="#C48B63"/>',
      '  </g>',
      '</svg>'
    ].join('\n');

    return {
      id: 'display_table',
      label: '展桌前',
      floorY: 754,
      bgSvg: bgSvg,
      fgSvg: fgSvg,
      defaultActors: [
        { id: 'staff_01', x: 640, y: 742, scale: 1.04, facing: 'right', depth: 'behind' },
        { id: 'cust_01', x: 1120, y: 760, scale: 1.04, facing: 'left', depth: 'front' }
      ],
      cameraPresets: {
        wide: { scale: 1.0, tx: 0, ty: 0 },
        pushCenter: { scale: 1.12, tx: 0, ty: -16 }
      }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
