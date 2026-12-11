/**
 * Benchmark Example: M4 机制示意场（浅色建筑毛玻璃舱体 + 明确逐拍状态机 + 零文字碰撞）
 *
 * 要点：
 * 1. 容器采用浅色建筑感玻璃舱体（与全课浅底视觉语言统一，避免大块生硬黑框）。
 * 2. 所有机械运动由显式状态机按拍驱动（如“三栓联锁 → 演示抽栓告警 → 复位放行并点亮底部节点”），
 *    确保尾拍不会残留前一拍的错误告警态。
 * 3. 状态文字与机械部件分区排布，使用清晰留白与语义色（翠绿通行 / 警示红闭锁）。
 */
function renderBenchmarkM4InterlockMechanism(st, t, steps, env) {
  const { WM } = env;
  const sT = st.sceneT;
  const s1 = steps[1] || { start: 0, end: 3.0 };
  const s2 = steps[2] || { start: 3.0, end: 6.5 };
  const s3 = steps[3] || { start: 6.5, end: 11.0 };
  const s4 = steps[4] || { start: 11.0, end: 15.0 };

  const clamp = WM.clamp;
  const ease = WM.easeOutExpo;

  const boltA = ease(clamp((sT - s2.start) / 0.55));
  const boltB = ease(clamp((sT - (s2.start + 0.45)) / 0.55));
  const cInsert1 = ease(clamp((sT - s3.start) / 0.5));
  const cPullBack = ease(clamp((sT - (s3.start + 2.1)) / 0.45));
  const cReinsert = ease(clamp((sT - s4.start) / 0.5));
  const boltC = clamp(cInsert1 - cPullBack + cReinsert, 0, 1);

  const isLockedWarn = sT >= s3.start + 2.25 && sT < s4.start;
  const isOpen = boltA > 0.9 && boltB > 0.9 && boltC > 0.9 && !isLockedWarn;
  const statusCol = isOpen ? '#1D7A58' : (isLockedWarn ? '#C5283D' : '#64748B');
  const statusText = isOpen ? '三栓到位 · 可自然开口' : (isLockedWarn ? '缺一闭锁 · 暂不开口' : '联锁待检');

  const boltRow = (label, p, y) => {
    const x = 180 + p * 170;
    const col = p > 0.85 ? '#1D7A58' : '#94A3B8';
    return `<g>` +
      `<rect x="120" y="${y - 22}" width="240" height="44" rx="22" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>` +
      `<text x="150" y="${y + 7}" fill="#1E293B" font-size="22" font-weight="800">${label}</text>` +
      `<rect x="${x.toFixed(1)}" y="${y - 12}" width="170" height="24" rx="12" fill="${col}"/>` +
      `</g>`;
  };

  return `<div class="vla-stage" style="display:flex;flex-direction:column;justify-content:center;gap:24px;height:100%;">` +
    `<div style="background:rgba(255,255,255,0.88);border:1.5px solid #D8E0EA;border-radius:28px;padding:34px 44px;box-shadow:0 20px 50px rgba(15,23,42,0.08);">` +
    `<svg class="vla-mechanism-svg" viewBox="0 0 1200 420" style="width:100%;height:auto;display:block;">` +
      `<rect x="520" y="56" width="540" height="308" rx="24" fill="#F8FAFC" stroke="${statusCol}" stroke-width="3.5"/>` +
      boltRow('01 服务完成', boltA, 128) +
      boltRow('02 问题解决', boltB, 210) +
      boltRow('03 体验良好', boltC, 292) +
      `<text x="790" y="218" text-anchor="middle" fill="${statusCol}" font-size="36" font-weight="900">${statusText}</text>` +
    `</svg></div></div>`;
}
