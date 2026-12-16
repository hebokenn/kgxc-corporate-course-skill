(function (global) {
  'use strict';
  var reg = global.__STORE_SCENES_REGISTRY__ = global.__STORE_SCENES_REGISTRY__ || {};

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /**
   * 05 后场 / back_office
   * 门店后场工作区/晨会区/维修备件区：暖灰工业风墙面 + 清晰晨会白板（无杂乱小字）+
   * 整齐的备品/维修工具架与磨砂玻璃隔断 + 干净浅灰地面；适合班前会、复盘、主管辅导、维修交接场景。
   */
  reg.back_office = function buildBackOffice(opts) {
    opts = opts || {};
    var boardTitle = esc(opts.boardTitle || '门店服务复盘 · 班前会');

    var bgSvg = [
      '<svg class="wm-store-bg-svg" viewBox="0 0 1776 840" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">',
      '  <defs>',
      '    <linearGradient id="bo-wall" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#EFF0EC"/><stop offset="100%" stop-color="#E3E4DF"/>',
      '    </linearGradient>',
      '    <linearGradient id="bo-floor" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="#6A6D73"/><stop offset="100%" stop-color="#51545A"/>',
      '    </linearGradient>',
      '  </defs>',

      // Ceiling & recessed panel lights
      '  <rect x="0" y="0" width="1776" height="128" fill="#E4E5E0"/>',
      '  <rect x="240" y="42" width="320" height="16" rx="4" fill="#FFFFFF"/>',
      '  <rect x="728" y="42" width="320" height="16" rx="4" fill="#FFFFFF"/>',
      '  <rect x="1216" y="42" width="320" height="16" rx="4" fill="#FFFFFF"/>',

      // Back wall
      '  <rect x="0" y="128" width="1776" height="472" fill="url(#bo-wall)"/>',
      '  <line x1="0" y1="128" x2="1776" y2="128" stroke="#D2D3CE" stroke-width="2"/>',

      // Left frosted-glass door leading to front hall
      '  <rect x="64" y="176" width="276" height="424" rx="4" fill="#2A2D33"/>',
      '  <rect x="78" y="190" width="248" height="396" rx="2" fill="#DCE2E8" opacity="0.88"/>',
      '  <rect x="78" y="340" width="248" height="106" fill="#FFFFFF" opacity="0.35"/>',
      '  <rect x="292" y="374" width="10" height="72" rx="5" fill="#464A52"/>',

      // Center clean briefing whiteboard (zero clutter)
      '  <rect x="432" y="182" width="760" height="328" rx="6" fill="#FFFFFF" stroke="#C5C8CE" stroke-width="3"/>',
      '  <rect x="454" y="204" width="716" height="46" rx="4" fill="#F4F6F9"/>',
      '  <text x="478" y="234" fill="#1E293B" font-family="-apple-system,PingFang SC,sans-serif" font-size="22" font-weight="600">' + boardTitle + '</text>',
      // 3 clean visual KPI blocks on whiteboard
      '  <rect x="462" y="272" width="212" height="196" rx="6" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>',
      '  <rect x="482" y="294" width="96" height="10" rx="5" fill="#94A3B8" opacity="0.5"/>',
      '  <rect x="482" y="324" width="168" height="10" rx="5" fill="#CBD5E1"/>',
      '  <rect x="482" y="352" width="144" height="10" rx="5" fill="#CBD5E1"/>',
      '  <rect x="482" y="394" width="64" height="46" rx="6" fill="#DBEAFE"/>',

      '  <rect x="706" y="272" width="212" height="196" rx="6" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>',
      '  <rect x="726" y="294" width="108" height="10" rx="5" fill="#94A3B8" opacity="0.5"/>',
      '  <rect x="726" y="324" width="168" height="10" rx="5" fill="#CBD5E1"/>',
      '  <rect x="726" y="352" width="132" height="10" rx="5" fill="#CBD5E1"/>',
      '  <rect x="726" y="394" width="64" height="46" rx="6" fill="#DCFCE7"/>',

      '  <rect x="950" y="272" width="212" height="196" rx="6" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>',
      '  <rect x="970" y="294" width="88" height="10" rx="5" fill="#94A3B8" opacity="0.5"/>',
      '  <rect x="970" y="324" width="164" height="10" rx="5" fill="#CBD5E1"/>',
      '  <rect x="970" y="352" width="124" height="10" rx="5" fill="#CBD5E1"/>',
      '  <rect x="970" y="394" width="64" height="46" rx="6" fill="#FEF3C7"/>',
      // Marker tray
      '  <rect x="432" y="510" width="760" height="10" rx="3" fill="#B8BCC4"/>',

      // Right orderly spare-parts / diagnostic shelving
      '  <rect x="1280" y="182" width="430" height="418" rx="4" fill="#B7BAC0"/>',
      '  <rect x="1296" y="200" width="398" height="88" rx="3" fill="#D5D7DC"/>',
      '  <rect x="1296" y="302" width="398" height="88" rx="3" fill="#D5D7DC"/>',
      '  <rect x="1296" y="404" width="398" height="88" rx="3" fill="#D5D7DC"/>',
      '  <rect x="1296" y="506" width="398" height="78" rx="3" fill="#C4C7CD"/>',
      // Orderly white Apple-style stock boxes on shelves
      '  <g fill="#F8F8F7" stroke="#C5C7CC" stroke-width="1.2">',
      '    <rect x="1316" y="220" width="76" height="58" rx="3"/><rect x="1406" y="220" width="76" height="58" rx="3"/>',
      '    <rect x="1496" y="220" width="76" height="58" rx="3"/><rect x="1586" y="220" width="86" height="58" rx="3"/>',
      '    <rect x="1316" y="322" width="112" height="58" rx="3"/><rect x="1442" y="322" width="112" height="58" rx="3"/>',
      '    <rect x="1568" y="322" width="104" height="58" rx="3"/>',
      '    <rect x="1316" y="424" width="84" height="58" rx="3"/><rect x="1414" y="424" width="84" height="58" rx="3"/>',
      '    <rect x="1512" y="424" width="74" height="58" rx="3"/><rect x="1600" y="424" width="72" height="58" rx="3"/>',
      '  </g>',
      // Orderly gray spare-parts storage bins on bottom shelf
      '  <g fill="#8E949E" stroke="#737982" stroke-width="1.2">',
      '    <rect x="1316" y="522" width="110" height="50" rx="4"/>',
      '    <rect x="1440" y="522" width="110" height="50" rx="4"/>',
      '    <rect x="1564" y="522" width="108" height="50" rx="4"/>',
      '  </g>',
      '  <g fill="#E5E7EB">',
      '    <rect x="1348" y="536" width="46" height="12" rx="2"/>',
      '    <rect x="1472" y="536" width="46" height="12" rx="2"/>',
      '    <rect x="1595" y="536" width="46" height="12" rx="2"/>',
      '  </g>',

      // Floor
      '  <rect x="0" y="600" width="1776" height="240" fill="url(#bo-floor)"/>',
      '  <line x1="0" y1="600" x2="1776" y2="600" stroke="#3F4248" stroke-width="2.5"/>',
      '  <g stroke="rgba(255,255,255,0.06)" stroke-width="1.2">',
      '    <line x1="0" y1="674" x2="1776" y2="674"/>',
      '    <line x1="0" y1="756" x2="1776" y2="756"/>',
      '    <line x1="444" y1="600" x2="364" y2="840"/>',
      '    <line x1="888" y1="600" x2="888" y2="840"/>',
      '    <line x1="1332" y1="600" x2="1412" y2="840"/>',
      '  </g>',
      '</svg>'
    ].join('\n');

    // Open back office for coaching/briefing conversations
    var fgSvg = '<svg class="wm-store-fg-svg" viewBox="0 0 1776 840" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg"></svg>';

    return {
      id: 'back_office',
      label: '后场',
      floorY: 744,
      bgSvg: bgSvg,
      fgSvg: fgSvg,
      defaultActors: [
        { id: 'staff_01', x: 640, y: 744, scale: 1.04, facing: 'right', depth: 'front' },
        { id: 'staff_02', x: 1120, y: 744, scale: 1.04, facing: 'left', depth: 'front' }
      ],
      cameraPresets: {
        wide: { scale: 1.0, tx: 0, ty: 0 },
        pushCenter: { scale: 1.12, tx: 0, ty: -14 }
      }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
