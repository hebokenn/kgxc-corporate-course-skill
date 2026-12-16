// A2_flearning_store_eval_loop.js — A2 正向高分复刻样板 v2（F.Learning 企培 M2 · 无左顶栏 + T8 表盘扇扫 + T7 对开拉帘）
// 视觉升级：彻底去掉重复左上顶栏与水平横移
//   Shot 1 (0..7.8s)   : 顶部行为评分通栏直接联动下方 WM.storeStage 真实双人对话
//   Trans 1->2 (T8)    : MC.transitionClockWipe — 360° 表盘扇形顺时针扫出四节点闭环
//   Shot 2 (7.8..14.8s): 无左顶栏居中青蓝枢纽圆 + 四角对称轨道节点 + 翠绿对勾闭环
//   Trans 2->3 (T7)    : MC.transitionSplitCurtain — 中心对开拉帘敞开，揭晓全出血 50/50 培训分屏与 5 级满意度标尺
registerScene('A2_FLEARN', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
  const WM = window.WebMotion;
  const DS = window.DirectorStage;
  const sT = st.sceneT;
  const dur = Math.max(1, st.sceneDur || 21.5);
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
  const t2 = atStep(steps, 2, 3.6);
  const t3 = atStep(steps, 3, 7.8);
  const t4 = atStep(steps, 4, 14.8);

  const tScoreRise = phraseAt(1, '日常办公', t2 + 0.75, 0.05);
  const tNode2     = phraseAt(2, '问场景',   t3 + 1.45, 0.05);
  const tNode3     = phraseAt(2, '体验演示', t3 + 2.55, 0.05);
  const tNode4     = phraseAt(2, '留联跟进', t3 + 3.65, 0.05);
  const tLoopClose = phraseAt(2, '闭环',     t3 + 4.45, -0.10);
  const tCompare   = phraseAt(3, '九成',     t4 + 1.40, 0.05);

  // ---------------- Shot 1 (0..7.8s): 顶部正误对照评分条联动 WM.storeStage ----------------
  const scoreP = easeIO(clamp01((sT - tScoreRise) / 1.45));
  const scoreVal = (3.2 + 1.7 * scoreP).toFixed(1);
  const barPct = (28 + 64 * scoreP).toFixed(1);
  const isGood = scoreP >= 0.5;
  const barColor = isGood ? '#10B981' : '#E64833';

  const stageHtml = (WM && typeof WM.storeStage === 'function')
    ? WM.storeStage({
        scene: '展桌前',
        steps,
        actors: [
          {
            id: 'customer',
            preset: 'cust_male_glasses',
            roleLabel: '进店顾客',
            fromX: 430,
            toX: 560,
            walkStart: 0.15,
            facing: 'right',
            mood: isGood ? 'happy' : 'confused',
            gesture: isGood ? 'nod' : 'ask',
            scale: 1.48,
          },
          {
            id: 'staff',
            preset: 'staff_bun',
            roleLabel: '门店顾问',
            fromX: 1290,
            toX: 1140,
            walkStart: 0.15,
            facing: 'left',
            mood: isGood ? 'happy' : 'neutral',
            gesture: isGood ? 'present' : 'talk',
            scale: 1.48,
          },
        ],
      }, sT, { height: 590 })
    : '';

  // ---------------- T8 转场 (1 -> 2): 360° 表盘扇形顺时针扫出四步闭环 ----------------
  const s2ClockP = clamp01((sT - (t3 - 0.55)) / 0.90);
  const s2ClockStyle = MC.transitionClockWipe(s2ClockP);

  // ---------------- Shot 2 (7.8..14.8s): 青蓝中心枢纽圆 + 四角对称轨道节点 ----------------
  const hubP = easeOut(clamp01((sT - (t3 - 0.50)) / 0.55));
  const n1P = MC.followThroughLag(sT, t3 - 0.10, 0.0, 0.45);
  const n2P = MC.followThroughLag(sT, tNode2,    0.0, 0.45);
  const n3P = MC.followThroughLag(sT, tNode3,    0.0, 0.45);
  const n4P = MC.followThroughLag(sT, tNode4,    0.0, 0.45);
  const closeP = easeIO(clamp01((sT - tLoopClose) / 0.90));
  const arcFlowStyle = MC.pathFlowStyle(clamp01((sT - (t3 + 0.45)) / 2.2), 920, '#1D3557');
  const ringSpin = ((sT - t3) * 26).toFixed(1);
  const loopState = closeP >= 0.45 ? 'closed' : 'building';

  const nodes = [
    { id: '01', title: '30秒迎宾', sub: '微笑致意不打扰', x: -360, y: -158, p: n1P, color: '#49B6C6' },
    { id: '02', title: '问清场景', sub: '听懂真实需求',   x:  360, y: -158, p: n2P, color: '#3B82F6' },
    { id: '03', title: '体验演示', sub: '上手感受差异',   x:  360, y:  158, p: n3P, color: '#F59E0B' },
    { id: '04', title: '留联跟进', sub: '24h 闭环回访',   x: -360, y:  158, p: n4P, color: '#10B981' },
  ];

  // ---------------- T7 转场 (2 -> 3): 中心对开拉帘敞开揭晓 50/50 对比 ----------------
  const s3CurtainP = clamp01((sT - (t4 - 0.55)) / 0.90);
  const s3CurtainStyle = MC.transitionSplitCurtain(s3CurtainP, 'horizontal');

  // ---------------- Shot 3 (14.8..21.5s): 50/50 全幅培训对比 + 5 级满意度标尺 ----------------
  const cmpP = easeIO(clamp01((sT - tCompare) / 1.35));
  const leftPct  = MC.countUpValue(20, 92, cmpP, 0);
  const rightPct = MC.countUpValue(15, 35, cmpP, 0);
  const leftMoodIdx  = Math.min(4, Math.floor(1 + cmpP * 3.9));
  const rightMoodIdx = 1;
  const outroP = clamp01((sT - (dur - 0.68)) / 0.58);
  const outroStyle = MC.outroClearStyle(outroP, -18);

  const renderMoodRow = (activeIdx, isPositive) => {
    const faces = ['😣', '😐', '🙂', '😊', '🤩'];
    return faces.map((f, i) => {
      const active = i <= activeIdx;
      const isPeak = i === activeIdx;
      const bg = active
        ? (isPositive ? (isPeak ? '#10B981' : '#D1FAE5') : (isPeak ? '#F59E0B' : '#FEF3C7'))
        : '#E2E8F0';
      const scale = isPeak ? 'scale(1.18)' : 'scale(1)';
      return `<div style="width:52px;height:52px;border-radius:50%;background:${bg};display:flex;align-items:center;justify-content:center;font-size:28px;transform:${scale};box-shadow:${isPeak ? '0 6px 16px rgba(15,23,42,0.14)' : 'none'};">${f}</div>`;
    }).join('');
  };

  const globalState = s3CurtainP > 0.5
    ? (cmpP >= 0.5 ? 'shot3_verified' : 'shot3_comparing')
    : (s2ClockP > 0.5 ? `shot2_${loopState}` : (isGood ? 'shot1_empathy' : 'shot1_passive'));

  return `
    <div class="vla-mechanism-stage" data-mechanism-node="flearning-loop" data-state="${globalState}" style="position:fixed;inset:0;width:1920px;height:1080px;background:#F4F6FA;overflow:hidden;${outroStyle}">

      <!-- ==================== SHOT 1: 顶部行为评分通栏联动 WM.storeStage ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#F4F6FA;">
        <div class="vla-surface-dotgrid" style="position:absolute;inset:0;opacity:0.45;"></div>
        <div style="position:absolute;left:72px;top:36px;width:1570px;height:158px;background:#FFFFFF;border-top:5px solid ${barColor};box-shadow:0 12px 32px rgba(15,23,42,0.06);display:grid;grid-template-columns:1fr 440px 1fr;align-items:center;gap:28px;padding:18px 34px;box-sizing:border-box;">
          <div style="opacity:${(isGood ? 0.42 : 1).toFixed(2)};">
            <div style="font-size:20px;font-weight:800;color:#E64833;line-height:1.38;">× 被动敷衍接待</div>
            <div style="margin-top:4px;font-size:24px;font-weight:700;color:#334155;line-height:1.42;">「机器都在桌上，您自己先看」</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:baseline;">
              <span style="font-size:20px;font-weight:800;color:#475569;letter-spacing:0.06em;line-height:1.38;">顾客体验分</span>
              <span style="font-size:40px;font-weight:900;color:${barColor};line-height:1.25;">${scoreVal} ★</span>
            </div>
            <div style="width:100%;height:22px;border-radius:999px;background:#E8ECEF;overflow:hidden;">
              <div style="width:${barPct}%;height:100%;border-radius:999px;background:${barColor};"></div>
            </div>
          </div>
          <div style="text-align:right;opacity:${(isGood ? 1 : 0.42).toFixed(2)};">
            <div style="font-size:20px;font-weight:800;color:#059669;line-height:1.38;">✓ 主动场景共情</div>
            <div style="margin-top:4px;font-size:24px;font-weight:700;color:#0F172A;line-height:1.42;">「先问日常办公还是剪辑，再带体验」</div>
          </div>
        </div>
        <div style="position:absolute;left:72px;right:72px;top:222px;display:flex;justify-content:center;">
          <div style="width:1776px;border-radius:20px;overflow:hidden;box-shadow:0 20px 48px rgba(15,23,42,0.08);">
            ${stageHtml}
          </div>
        </div>
      </div>

      <!-- ==================== SHOT 2 (T8 表盘 360° 扇形扫入): 居中四节点枢纽闭环 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#F8FAFC;${s2ClockStyle}">
        <div class="vla-surface-dotgrid" style="position:absolute;inset:0;opacity:0.45;"></div>
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <!-- 居中极简眉标 + 主标题（无左上模板条） -->
          <text x="960" y="106" text-anchor="middle" fill="#0E7490" font-size="24" font-weight="800" letter-spacing="5">门店接待四步闭环</text>
          <text x="960" y="168" text-anchor="middle" fill="#0F172A" font-size="50" font-weight="900">四个接待节点扣成闭环，新人上岗不漏步</text>

          <g transform="translate(960, 535)">
            <circle cx="0" cy="0" r="232" fill="#D8EFF2" opacity="${(0.55 * hubP).toFixed(3)}" />
            <circle cx="0" cy="0" r="198" fill="none" stroke="#49B6C6" stroke-width="5" stroke-dasharray="16 12" transform="rotate(${ringSpin})" opacity="${hubP.toFixed(3)}" />
            <path d="M -185 -115 L -275 -158 M 185 -115 L 275 -158 M 185 115 L 275 158 M -185 115 L -275 158"
                  fill="none" stroke="#94A3B8" stroke-width="4" stroke-dasharray="8 8" style="${arcFlowStyle}" />

            <g transform="scale(${hubP.toFixed(3)})">
              <circle cx="0" cy="0" r="144" fill="#49B6C6" />
              <circle cx="0" cy="0" r="128" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="3" />
              <text x="0" y="-12" text-anchor="middle" fill="#FFFFFF" font-size="38" font-weight="900">门店接待</text>
              <text x="0" y="36" text-anchor="middle" fill="#0F172A" font-size="32" font-weight="900">标准闭环</text>
            </g>

            <g transform="translate(0, 202) scale(${(0.5 + 0.5 * closeP).toFixed(3)})" opacity="${closeP.toFixed(3)}">
              <circle cx="0" cy="0" r="44" fill="#FFFFFF" stroke="#10B981" stroke-width="6" />
              <path d="M -16 2 L -4 14 L 18 -12" fill="none" stroke="#10B981" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />
            </g>

            ${nodes.map((nd) => `
              <g transform="translate(${nd.x}, ${nd.y}) scale(${nd.p.toFixed(3)})" opacity="${nd.p.toFixed(3)}">
                <circle cx="0" cy="0" r="56" fill="#FFFFFF" stroke="${nd.color}" stroke-width="6" />
                <circle cx="0" cy="0" r="36" fill="${nd.color}" />
                <text x="0" y="10" text-anchor="middle" fill="#FFFFFF" font-size="28" font-weight="900">${nd.id}</text>
                <text x="${nd.x < 0 ? -78 : 78}" y="-6" text-anchor="${nd.x < 0 ? 'end' : 'start'}" fill="#0F172A" font-size="34" font-weight="900">${nd.title}</text>
                <text x="${nd.x < 0 ? -78 : 78}" y="34" text-anchor="${nd.x < 0 ? 'end' : 'start'}" fill="#475569" font-size="24" font-weight="600">${nd.sub}</text>
              </g>`).join('')}
          </g>
        </svg>
      </div>

      <!-- ==================== SHOT 3 (T7 中心对开拉帘敞开): 全幅 50/50 培训分屏 + 5 级满意度标尺 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#FFFFFF;${s3CurtainStyle}">
        <!-- 全出血 50/50 对比双区（左浅青绿清爽底 vs 右中性浅灰底，彻底摆脱千篇一律顶栏） -->
        <div style="position:absolute;inset:0;display:grid;grid-template-columns:1fr 4px 1fr;">
          <!-- 左半幅：情景演练微课（主焦点） -->
          <div style="background:#F0FDFA;padding:96px 76px 140px;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;">
            <div>
              <div style="font-size:22px;font-weight:800;color:#0F766E;letter-spacing:0.12em;line-height:1.38;">情景互动微课</div>
              <div style="margin-top:6px;font-size:44px;font-weight:900;color:#0F172A;line-height:1.38;">情景演练微课 · 3 分钟上手</div>
            </div>
            <div style="background:#1A759F;border-radius:24px;padding:28px;display:flex;align-items:center;justify-content:center;">
              <div style="width:100%;max-width:540px;background:#FFFFFF;border-radius:20px;border:10px solid #F8FAFC;box-shadow:0 20px 44px rgba(15,23,42,0.22);padding:22px;box-sizing:border-box;display:flex;flex-direction:column;gap:18px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:22px;font-weight:900;color:#0E7490;line-height:1.38;">门店情境互动微课</span>
                  <span style="padding:4px 14px;border-radius:999px;background:#D1FAE5;color:#047857;font-size:18px;font-weight:800;">高效吸收</span>
                </div>
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">
                  <div style="height:88px;border-radius:12px;background:#ECFDF5;border:2px solid #10B981;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:900;color:#047857;">真实情景</div>
                  <div style="height:88px;border-radius:12px;background:#EFF6FF;border:2px solid #3B82F6;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:900;color:#1D4ED8;">正反演练</div>
                  <div style="height:88px;border-radius:12px;background:#FEF9C3;border:2px solid #EAB308;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:900;color:#A16207;">即时反馈</div>
                </div>
                <div style="height:10px;border-radius:999px;background:#E2E8F0;overflow:hidden;">
                  <div style="width:${leftPct}%;height:100%;background:#10B981;"></div>
                </div>
              </div>
            </div>
            <div style="background:#FFFFFF;padding:22px 28px;border-top:5px solid #10B981;box-shadow:0 10px 26px rgba(15,23,42,0.06);">
              <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px;">
                <span style="font-size:24px;font-weight:800;color:#0F172A;line-height:1.38;">动作掌握与留存率</span>
                <span style="font-size:44px;font-weight:900;color:#059669;line-height:1.22;">${leftPct}%</span>
              </div>
              <div style="width:100%;height:16px;border-radius:999px;background:#E8ECEF;overflow:hidden;margin-bottom:18px;">
                <div style="width:${leftPct}%;height:100%;border-radius:999px;background:#10B981;"></div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                ${renderMoodRow(leftMoodIdx, true)}
              </div>
            </div>
          </div>

          <!-- 中缝分界线 -->
          <div style="background:#0F172A;"></div>

          <!-- 右半幅：传统厚手册死背（对比降权，顶右避让 Logo） -->
          <div style="background:#F1F5F9;padding:96px 76px 140px;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;opacity:0.90;">
            <div>
              <div style="font-size:22px;font-weight:800;color:#64748B;letter-spacing:0.12em;line-height:1.38;">传统文字手册</div>
              <div style="margin-top:6px;font-size:44px;font-weight:900;color:#334155;line-height:1.38;">传统厚手册 · 现场忘一半</div>
            </div>
            <div style="background:#64748B;border-radius:24px;padding:28px;display:flex;align-items:center;justify-content:center;">
              <div style="width:360px;height:256px;background:#FFFFFF;border-radius:10px 18px 18px 10px;border-left:22px solid #F97316;box-shadow:0 18px 36px rgba(15,23,42,0.22);padding:24px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;">
                <div style="font-size:24px;font-weight:900;color:#334155;line-height:1.38;">120 页制度文字手册</div>
                <div style="height:11px;width:92%;background:#CBD5E1;border-radius:4px;"></div>
                <div style="height:11px;width:84%;background:#CBD5E1;border-radius:4px;"></div>
                <div style="height:11px;width:95%;background:#CBD5E1;border-radius:4px;"></div>
                <div style="height:11px;width:72%;background:#CBD5E1;border-radius:4px;"></div>
                <div style="margin-top:auto;font-size:20px;font-weight:700;color:#DC2626;line-height:1.38;">纯文字死背 · 现场想不起来</div>
              </div>
            </div>
            <div style="background:#FFFFFF;padding:22px 28px;border-top:5px solid #E64833;box-shadow:0 10px 26px rgba(15,23,42,0.06);">
              <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px;">
                <span style="font-size:24px;font-weight:800;color:#475569;line-height:1.38;">动作掌握与留存率</span>
                <span style="font-size:44px;font-weight:900;color:#E64833;line-height:1.22;">${rightPct}%</span>
              </div>
              <div style="width:100%;height:16px;border-radius:999px;background:#E8ECEF;overflow:hidden;margin-bottom:18px;">
                <div style="width:${rightPct}%;height:100%;border-radius:999px;background:#E64833;"></div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                ${renderMoodRow(rightMoodIdx, false)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
});
