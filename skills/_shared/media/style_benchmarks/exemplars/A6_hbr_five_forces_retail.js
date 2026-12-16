// A6_hbr_five_forces_retail.js — A6 正向高分复刻样板 v2（M4 商业竞争五力与利润挤压机制 · 去重复顶栏 + T4/T1 独立转场版）
// 核心升级（彻底打破“左上标题栏 + 水平横移”审美疲劳）：
//   Shot 1 (0..7.4s)   : 全出血 HBR 左右双色块（果岭绿消费端 vs 赤焰橙成本端）不对称粗细箭头剪刀差，无左顶栏
//   Trans 1->2 (T4)    : MC.transitionColorWipe(p, 'up') — 冰川青 2/8 地平线幕布由底向上整幅推挤切屏
//   Shot 2 (7.4..14.8s): 全出血冰川青 2/8 地平线 7 枚彩色体验席位被左右炭黑粗箭头物理压缩 + 增值破局揭示
//   Trans 2->3 (T1)    : MC.transitionIrisExpand(p, 50, 50) — 从挤压核心圆形光圈径向绽放进入五维护城河星图
//   Shot 3 (14.8..22s) : 极简全幅双区联动（左柠檬金黄五力分子星图 + 右五色平行向上增长曲线）+ 尾拍柔和清场
registerScene('A6_HBR_5FORCES', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
  const DS = window.DirectorStage;
  const sT = st.sceneT;
  const dur = Math.max(1, st.sceneDur || 22.0);
  const clamp01 = MC.clamp01;
  const easeOut = MC.easeOutCubic;
  const easeIO = MC.easeInOutCubic;

  const lines = st.sceneLines || [];
  const phraseAt = (lineIdx, phrase, fallback, pad = 0.06) => {
    const ln = lines[lineIdx];
    if (ln && DS && typeof DS.phraseTime === 'function') {
      const v = DS.phraseTime(ln, phrase, st.sceneStart || 0, pad);
      if (Number.isFinite(v)) return v;
    }
    return fallback;
  };

  const t1 = atStep(steps, 1, 0.0);
  const t2 = atStep(steps, 2, 7.4);
  const t3 = atStep(steps, 3, 14.8);

  const tCostSide = phraseAt(0, '成本端',   t1 + 2.35, 0.05);
  const tSqueeze  = phraseAt(1, '双向挤压', t2 + 3.15, -0.10);
  const tBreakout = phraseAt(1, '增值服务', t2 + 4.95, 0.05);
  const tLinesUp  = phraseAt(2, '增长曲线', t3 + 2.45, 0.05);

  // ---------------- Shot 1 (0..7.4s): 全出血双色块不对称粗细箭头 ----------------
  const buyerP = easeOut(clamp01((sT - (t1 + 0.30)) / 1.05));
  const costP  = easeOut(clamp01((sT - tCostSide) / 1.05));
  const arrowState = costP >= 0.45 ? 'both_clamping' : 'buyer_only';

  // ---------------- T4 转场 (1 -> 2): 垂向色块推挤切屏 ----------------
  const s2WipeP = clamp01((sT - (t2 - 0.55)) / 0.85);
  const s2WipeStyle = MC.transitionColorWipe(s2WipeP, 'up');

  // ---------------- Shot 2 (7.4..14.8s): 冰川青 2/8 全幅物理挤压 7 席位 ----------------
  const sqP = easeIO(clamp01((sT - tSqueeze) / 1.45));
  const brkP = easeOut(clamp01((sT - tBreakout) / 0.85));
  const marginPct = (18.0 - 11.8 * sqP).toFixed(1);
  const seatGap = 172 - 64 * sqP; // 7 枚彩色席位由 172px 压到 108px
  const leftArrowX = 110 + 285 * sqP;
  const rightArrowX = 1810 - 285 * sqP;
  const seatColors = ['#6AB300', '#E52420', '#DF5E14', '#F2BE00', '#0082B8', '#E52420', '#1F2937'];
  const squeezeState = brkP >= 0.4 ? 'value_add' : (sqP >= 0.45 ? 'squeezed' : 'open');

  // ---------------- T1 转场 (2 -> 3): 圆形光圈由挤压圆心绽放 ----------------
  const s3IrisP = clamp01((sT - (t3 - 0.55)) / 0.90);
  const s3IrisStyle = MC.transitionIrisExpand(s3IrisP, 50, 52, 130);

  // ---------------- Shot 3 (14.8..22.0s): 五力分子围合星图 + 五色向上增长折线 ----------------
  const forces = [
    { id: '01', name: '顾客黏性', color: '#6AB300', ang: -90,  delay: 0.00 },
    { id: '02', name: '货盘优势', color: '#DF5E14', ang: -18,  delay: 0.22 },
    { id: '03', name: '体验壁垒', color: '#0082B8', ang:  54,  delay: 0.44 },
    { id: '04', name: '服务标准', color: '#E52420', ang: 126,  delay: 0.66 },
    { id: '05', name: '品牌口碑', color: '#2AA6C2', ang: 198,  delay: 0.88 },
  ];
  const lineGrowP = easeIO(clamp01((sT - tLinesUp) / 1.40));
  const outroP = clamp01((sT - (dur - 0.68)) / 0.58);
  const outroStyle = MC.outroClearStyle(outroP, -18);

  const activeStageState = s3IrisP > 0.5
    ? (lineGrowP >= 0.45 ? 'shot3_growing' : 'shot3_orbiting')
    : (s2WipeP > 0.5 ? `shot2_${squeezeState}` : `shot1_${arrowState}`);

  return `
    <div class="vla-mechanism-stage" data-mechanism-node="hbr-five-forces" data-state="${activeStageState}" style="position:fixed;inset:0;width:1920px;height:1080px;background:#F3F4F6;overflow:hidden;${outroStyle}">

      <!-- ==================== SHOT 1 (底层全出血): HBR 双色块不对称粗细力量箭头 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#FFFFFF;">
        <svg class="vla-mechanism-svg" data-mechanism-node="asymmetric-arrows" data-state="${arrowState}" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <!-- 左半全出血：果岭绿消费端 -->
          <g opacity="${buyerP.toFixed(3)}">
            <rect x="0" y="0" width="960" height="755" fill="#6AB300" />
            <rect x="0" y="755" width="960" height="325" fill="#FFFFFF" />
            <text x="96" y="128" fill="#ECFCCB" font-size="26" font-weight="800" letter-spacing="3">01 买方议价</text>
            <text x="96" y="186" fill="#FFFFFF" font-size="48" font-weight="900">消费端 · 买方议价</text>
            <!-- 极细向下箭头 -->
            <g transform="translate(275, ${(315 + 32 * buyerP).toFixed(1)})">
              <line x1="0" y1="0" x2="0" y2="${(220 * buyerP).toFixed(1)}" stroke="#FFFFFF" stroke-width="7" />
              <polygon points="-16,${(214 * buyerP).toFixed(1)} 16,${(214 * buyerP).toFixed(1)} 0,${(246 * buyerP).toFixed(1)}" fill="#FFFFFF" />
              <text x="0" y="-22" text-anchor="middle" fill="#ECFCCB" font-size="30" font-weight="800">希望少花钱</text>
            </g>
            <!-- 巨粗向上箭头（加宽箭杆至 168px 确保五字文案居中留白） -->
            <g transform="translate(645, ${(685 - 385 * buyerP).toFixed(1)})">
              <polygon points="0,0 -138,124 -84,124 -84,${(365 * buyerP).toFixed(1)} 84,${(365 * buyerP).toFixed(1)} 84,124 138,124" fill="#FFFFFF" />
              <text x="0" y="210" text-anchor="middle" fill="#3F6212" font-size="38" font-weight="900">要更多</text>
              <text x="0" y="256" text-anchor="middle" fill="#3F6212" font-size="26" font-weight="800">体验与服务</text>
            </g>
            <text x="480" y="836" text-anchor="middle" fill="#1C1C1C" font-size="34" font-weight="900">比价透明 · 顾客预期持续拉高</text>
          </g>

          <!-- 右半全出血：赤焰橙成本端（右上角避让 Logo 安全区） -->
          <g opacity="${costP.toFixed(3)}">
            <rect x="960" y="0" width="960" height="755" fill="#DF5E14" />
            <rect x="960" y="755" width="960" height="325" fill="#FFFFFF" />
            <text x="1056" y="128" fill="#FFEDD5" font-size="26" font-weight="800" letter-spacing="3">02 供方与成本</text>
            <text x="1056" y="186" fill="#FFFFFF" font-size="48" font-weight="900">成本端 · 刚性上涨</text>
            <!-- 巨粗向上箭头（加宽箭杆至 168px 确保五字文案居中留白） -->
            <g transform="translate(1275, ${(685 - 385 * costP).toFixed(1)})">
              <polygon points="0,0 -138,124 -84,124 -84,${(365 * costP).toFixed(1)} 84,${(365 * costP).toFixed(1)} 84,124 138,124" fill="#FFFFFF" />
              <text x="0" y="210" text-anchor="middle" fill="#9A3412" font-size="38" font-weight="900">刚性涨</text>
              <text x="0" y="256" text-anchor="middle" fill="#9A3412" font-size="26" font-weight="800">房租与人力</text>
            </g>
            <!-- 极细向下箭头 -->
            <g transform="translate(1645, ${(315 + 32 * costP).toFixed(1)})">
              <line x1="0" y1="0" x2="0" y2="${(220 * costP).toFixed(1)}" stroke="#FFFFFF" stroke-width="7" />
              <polygon points="-16,${(214 * costP).toFixed(1)} 16,${(214 * costP).toFixed(1)} 0,${(246 * costP).toFixed(1)}" fill="#FFFFFF" />
              <text x="0" y="-22" text-anchor="middle" fill="#FFEDD5" font-size="30" font-weight="800">裸机差价薄</text>
            </g>
            <text x="1440" y="836" text-anchor="middle" fill="#1C1C1C" font-size="34" font-weight="900">固定摊销难降 · 双向剪刀差成型</text>
          </g>

          <!-- 贯通全幅 2/8 极细黑地平线与中缝 -->
          <line x1="0" y1="755" x2="1920" y2="755" stroke="#1C1C1C" stroke-width="4" />
          <line x1="960" y1="0" x2="960" y2="900" stroke="#FFFFFF" stroke-width="4" opacity="0.65" />
        </svg>
      </div>

      <!-- ==================== SHOT 2 (T4 垂向幕布切屏进入): 全出血冰川青 2/8 地平线物理挤压 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#FFFFFF;${s2WipeStyle}">
        <svg class="vla-mechanism-svg" data-mechanism-node="profit-squeeze" data-state="${squeezeState}" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <!-- 全幅冰川青天空 + 底部洁白地面（平均明度 > 210，完全符合浅色视觉圣经） -->
          <rect x="0" y="0" width="1920" height="715" fill="#9AD8E6" />
          <rect x="0" y="715" width="1920" height="365" fill="#FFFFFF" />
          <line x1="0" y1="715" x2="1920" y2="715" stroke="#1C1C1C" stroke-width="4" />

          <!-- 中央超大毛利空间读数（彻底摒弃左上顶栏，视觉冲击力翻倍） -->
          <text x="960" y="138" text-anchor="middle" fill="#0F172A" font-size="30" font-weight="800" letter-spacing="4">单店裸机利润缓冲空间</text>
          <text x="960" y="256" text-anchor="middle" fill="${sqP > 0.5 ? '#DC2626' : '#0F172A'}" font-size="112" font-weight="900">${marginPct}%</text>

          <!-- 7 枚彩色门店体验席位（随双黑箭头合拢间距由 172px 压到 108px） -->
          ${seatColors.map((col, idx) => {
            const offsetIndex = idx - 3;
            const cx = 960 + offsetIndex * seatGap;
            return `
              <g transform="translate(${cx.toFixed(1)}, 715)">
                <rect x="-28" y="-176" width="20" height="132" rx="8" fill="${col}" />
                <rect x="-24" y="-62" width="64" height="24" rx="8" fill="${col}" />
                <line x1="-16" y1="-38" x2="-16" y2="0" stroke="#1C1C1C" stroke-width="8" stroke-linecap="round" />
                <line x1="24" y1="-38" x2="24" y2="0" stroke="#1C1C1C" stroke-width="8" stroke-linecap="round" />
              </g>`;
          }).join('')}

          <!-- 左侧粗重炭黑挤压箭头 -->
          <g transform="translate(${leftArrowX.toFixed(1)}, 598)">
            <rect x="-320" y="-26" width="265" height="52" fill="#1C1C1C" />
            <polygon points="-55,-56 18,0 -55,56" fill="#1C1C1C" />
            <text x="-188" y="9" text-anchor="middle" fill="#FFFFFF" font-size="26" font-weight="900">新对手低价</text>
          </g>

          <!-- 右侧粗重炭黑挤压箭头 -->
          <g transform="translate(${rightArrowX.toFixed(1)}, 598)">
            <rect x="55" y="-26" width="265" height="52" fill="#1C1C1C" />
            <polygon points="55,-56 -18,0 55,56" fill="#1C1C1C" />
            <text x="188" y="9" text-anchor="middle" fill="#FFFFFF" font-size="26" font-weight="900">老竞品跟卷</text>
          </g>

          <!-- 底部洁白地面：增值破局解法（留出底部字幕安全区 y > 900） -->
          <g opacity="${brkP.toFixed(3)}">
            <text x="960" y="792" text-anchor="middle" fill="#0F172A" font-size="36" font-weight="900">破局关键：跳出裸机低价，用 3 大增值服务撑开毛利带</text>
            <text x="960" y="848" text-anchor="middle" fill="#0369A1" font-size="26" font-weight="800">① AppleCare+ 保障服务   ·   ② 配件场景套购   ·   ③ 会员复购与以旧换新</text>
          </g>
        </svg>
      </div>

      <!-- ==================== SHOT 3 (T1 圆形光圈由挤压圆心绽放): 五力围合星图 -> 五色增长曲线 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#F7F8FA;${s3IrisStyle}">
        <svg class="vla-mechanism-svg" data-mechanism-node="five-forces-growth" data-state="${lineGrowP >= 0.45 ? 'growing' : 'orbiting'}" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <!-- 居中极简杂志标头（无左红条+两行模板感，严格避让右上 Logo） -->
          <text x="960" y="114" text-anchor="middle" fill="#A16207" font-size="24" font-weight="800" letter-spacing="5">五维协同增长</text>
          <text x="960" y="176" text-anchor="middle" fill="#111827" font-size="52" font-weight="900">五维护城河同步发力，把压力变成增长曲线</text>

          <!-- 左区（x=500, y=545）：柠檬金黄核心 + 五力分子星图 -->
          <g transform="translate(500, 545)">
            <circle cx="0" cy="0" r="245" fill="none" stroke="#CBD5E1" stroke-width="3" stroke-dasharray="10 10" />
            ${forces.map((fc) => {
              const fp = MC.followThroughLag(sT, t3 + 0.15, fc.delay, 0.50);
              const rad = (fc.ang * Math.PI) / 180;
              const fx = Math.cos(rad) * 240;
              const fy = Math.sin(rad) * 240;
              return `
                <line x1="0" y1="0" x2="${(fx * fp).toFixed(1)}" y2="${(fy * fp).toFixed(1)}" stroke="#94A3B8" stroke-width="4.5" opacity="${fp.toFixed(3)}" />
                <g transform="translate(${fx.toFixed(1)}, ${fy.toFixed(1)}) scale(${fp.toFixed(3)})" opacity="${fp.toFixed(3)}">
                  <circle cx="0" cy="0" r="60" fill="${fc.color}" />
                  <text x="0" y="-4" text-anchor="middle" fill="#FFFFFF" font-size="24" font-weight="900">${fc.id}</text>
                  <text x="0" y="24" text-anchor="middle" fill="#FFFFFF" font-size="22" font-weight="800">${fc.name}</text>
                </g>`;
            }).join('')}
            <circle cx="0" cy="0" r="96" fill="#F2BE00" stroke="#FFFFFF" stroke-width="8" />
            <text x="0" y="-6" text-anchor="middle" fill="#1C1C1C" font-size="34" font-weight="900">单店</text>
            <text x="0" y="36" text-anchor="middle" fill="#1C1C1C" font-size="30" font-weight="900">护城河</text>
          </g>

          <!-- 中间转化箭头 -->
          <g transform="translate(918, 545)" opacity="${lineGrowP.toFixed(3)}">
            <polygon points="-24,-20 16,-20 16,-38 52,0 16,38 16,20 -24,20" fill="#1C1C1C" />
          </g>

          <!-- 右区（x=1025..1795）：HBR 同款五色平行向上增长折线图（无卡片浮影，去壳洁净坐标） -->
          <g transform="translate(1025, 275)">
            <rect x="0" y="0" width="770" height="535" rx="28" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2.5" />
            <line x1="68" y1="445" x2="706" y2="445" stroke="#64748B" stroke-width="3" />
            <line x1="68" y1="335" x2="706" y2="335" stroke="#E2E8F0" stroke-width="1.5" stroke-dasharray="6 6" />
            <line x1="68" y1="225" x2="706" y2="225" stroke="#E2E8F0" stroke-width="1.5" stroke-dasharray="6 6" />
            <line x1="68" y1="115" x2="706" y2="115" stroke="#E2E8F0" stroke-width="1.5" stroke-dasharray="6 6" />
            <text x="68" y="62" fill="#111827" font-size="28" font-weight="900">五力协同 · 毛利与复购同步跃升</text>

            ${forces.map((fc, idx) => {
              const baseY = 418 - idx * 26;
              const pStyle = MC.pathFlowStyle(clamp01((lineGrowP - idx * 0.08) / 0.62), 820, fc.color);
              return `
                <polyline points="92,${baseY} 245,${baseY - 46} 398,${baseY - 86} 548,${baseY - 148} 688,${baseY - 216}"
                          fill="none" stroke="${fc.color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" style="${pStyle}" />
                <circle cx="688" cy="${baseY - 216}" r="8" fill="${fc.color}" opacity="${clamp01((lineGrowP - 0.55) / 0.35).toFixed(3)}" />`;
            }).join('')}
            <text x="92"  y="492" fill="#64748B" font-size="22" font-weight="700">Q1 破局</text>
            <text x="282" y="492" fill="#64748B" font-size="22" font-weight="700">Q2 建标</text>
            <text x="472" y="492" fill="#64748B" font-size="22" font-weight="700">Q3 增值</text>
            <text x="632" y="492" fill="#111827" font-size="22" font-weight="900">Q4 领先</text>
          </g>
        </svg>
      </div>
    </div>
  `;
});
