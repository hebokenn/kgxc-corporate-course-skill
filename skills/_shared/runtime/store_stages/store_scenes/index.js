(function (global) {
  'use strict';
  var reg = global.__STORE_SCENES_REGISTRY__ = global.__STORE_SCENES_REGISTRY__ || {};

  var ALIASES = {
    // 01 门前
    '门前': 'storefront_entrance',
    '门头': 'storefront_entrance',
    '门口': 'storefront_entrance',
    '入口': 'storefront_entrance',
    'storefront': 'storefront_entrance',
    'entrance': 'storefront_entrance',
    'storefront_entrance': 'storefront_entrance',
    // 02 前场
    '前场': 'front_hall',
    '前厅': 'front_hall',
    '大厅': 'front_hall',
    '门店前场': 'front_hall',
    'front': 'front_hall',
    'hall': 'front_hall',
    'front_hall': 'front_hall',
    // 03 展桌前
    '展桌前': 'display_table',
    '展桌': 'display_table',
    '体验桌': 'display_table',
    '展台': 'display_table',
    'display': 'display_table',
    'table': 'display_table',
    'display_table': 'display_table',
    // 04 收银台前
    '收银台前': 'cashier_counter',
    '收银台': 'cashier_counter',
    '服务台': 'cashier_counter',
    '柜台': 'cashier_counter',
    '前台': 'cashier_counter',
    'counter': 'cashier_counter',
    'cashier': 'cashier_counter',
    'cashier_counter': 'cashier_counter',
    // 05 后场
    '后场': 'back_office',
    '后台': 'back_office',
    '办公室': 'back_office',
    '班前会': 'back_office',
    '维修区': 'back_office',
    'back': 'back_office',
    'office': 'back_office',
    'back_office': 'back_office'
  };

  function resolveKey(name) {
    if (!name) return 'cashier_counter';
    var key = String(name).trim();
    if (reg[key]) return key;
    if (ALIASES[key]) return ALIASES[key];
    var lower = key.toLowerCase();
    if (reg[lower]) return lower;
    if (ALIASES[lower]) return ALIASES[lower];
    return 'cashier_counter';
  }

  function get(name, opts) {
    var key = resolveKey(name);
    var builder = reg[key] || reg.cashier_counter || reg.front_hall;
    if (typeof builder !== 'function') return null;
    return builder(opts || {});
  }

  function list() {
    return Object.keys(reg).map(function (k) {
      var sample = reg[k]({});
      return { id: k, label: sample.label || k, floorY: sample.floorY };
    });
  }

  global.StoreScenes = {
    resolveKey: resolveKey,
    get: get,
    list: list,
    aliases: ALIASES,
    registry: reg
  };
})(typeof window !== 'undefined' ? window : globalThis);
