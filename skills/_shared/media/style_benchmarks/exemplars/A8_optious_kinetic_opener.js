// A8_optious_kinetic_opener.js — A8 正向高分复刻样板（M1 高燃动态大字排印开场钩子与章节转场 · 对标 Optious《Kinetic Typography》）
// 核心视觉 DNA（填补正向参考库 M1 开场钩子与章节转场空白）：
//   1. 零卡片、零左上小顶栏、零水平横移 —— 纯粹大字重反差 + 80% 极简留白 + 彩色套娃几何框
//   2. Act 1 (0..6s)  : 三行反向视差痛点跑马灯 + 中心焦点锁焦 -> 骤停跌入纯白极简留白砸入 176px 特粗大字“还在硬扛？”
//   3. Trans 1->2 (T4): MC.transitionColorWipe(p, 'diagonal', 18) — 18° 斜向电光蓝编辑部色块干脆切屏
//   4. Act 2 (6..12s) : “开口时机”横向暴力拉伸回弹 + 三层蓝/黄/红嵌套几何矩形框脉冲扩张 + 三拍关键词点亮
//   5. Trans 2->3 (T5): MC.transitionRackHandover(p, 16) — 景深虚实拉焦接力，由动入静锐利合焦至 M1 章节主标题页
registerScene('A8_OPTIOUS', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
  const DS = window.DirectorStage;
  const sT = st.sceneT;
  const dur = Math.max(1, st.sceneDur || 18.0);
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
  const t2 = atStep(steps, 2, 6.0);
  const t3 = atStep(steps, 3, 12.0);

  const tSlamHard  = phraseAt(0, '硬扛',     t1 + 3.25, -0.05);
  const tSignal    = phraseAt(1, '听懂信号', t2 + 2.35, -0.05);
  const tOpener    = phraseAt(2, '门店开场白', t3 + 1.85, 0.04);

  // ---------------- Act 1 (0..6.0s): 三行双向视差跑马灯 -> 骤停纯白极简大字砸屏 ----------------
  const mqShift1 = -((sT * 190) % 720);
  const mqShift2 =  ((sT * 165) % 720) - 360;
  const mqShift3 = -((sT * 215) % 720);
  const centerAnt = MC.anticipationScale(clamp01((sT - 0.25) / 0.85), 0.86, 1.38);
  const slamP = clamp01((sT - tSlamHard) / 0.48);
  const slamEase = MC.springOut(slamP, 1.38);
  const slamScale = (0.78 + 0.22 * slamEase).toFixed(4);
  const slamModeOp = easeOut(clamp01((sT - (tSlamHard - 0.12)) / 0.24));

  // ---------------- T4 转场 (1 -> 2): 18° 斜向编辑部色块推挤 ----------------
  const s2WipeP = clamp01((sT - (t2 - 0.55)) / 0.90);
  const s2WipeStyle = MC.transitionColorWipe(s2WipeP, 'diagonal', 18);

  // ---------------- Act 2 (6.0..12.0s): 横向拉伸砸屏 + 三层彩色嵌套几何框 + 三拍关键词 ----------------
  const s2Local = Math.max(0, sT - t2);
  const stretchP = clamp01((s2Local - 0.18) / 0.65);
  const stretchX = stretchP < 0.45
    ? (1.0 + 0.28 * easeOut(stretchP / 0.45))
    : (1.28 - 0.28 * MC.springOut((stretchP - 0.45) / 0.55, 1.35));
  const stretchY = stretchP < 0.45
    ? (1.0 - 0.10 * easeOut(stretchP / 0.45))
    : (0.90 + 0.10 * MC.springOut((stretchP - 0.45) / 0.55, 1.35));
  const s2WordOp = easeOut(clamp01((s2Local - 0.10) / 0.30));

  const nestedFrames = [
    { w: 1260, h: 520, stroke: '#0066FF', sw: 7, delay: 0.22, rx: 32 },
    { w: 1410, h: 610, stroke: '#F5B82E', sw: 6, delay: 0.38, rx: 38 },
    { w: 1560, h: 700, stroke: '#D63A2F', sw: 5, delay: 0.54, rx: 44 },
  ];
  const threeBeats = [
    { num: '01', text: '听懂信号', color: '#0066FF', x: 540,  delay: 0.00 },
    { num: '02', text: '顺势演示', color: '#D97706', x: 960,  delay: 0.42 },
    { num: '03', text: '自然成交', color: '#D63A2F', x: 1380, delay: 0.84 },
  ];

  // ---------------- T5 转场 (2 -> 3): 景深拉焦接力（由动入静） ----------------
  const s3RackP = clamp01((sT - (t3 - 0.60)) / 1.10);
  const s3Rack = MC.transitionRackHandover(s3RackP, 16);

  // ---------------- Act 3 (12.0..18.0s): 纯白编辑部 M1 章节主标题锁焦页 ----------------
  const barP = easeOut(clamp01((sT - (t3 + 0.15)) / 0.70));
  const title1P = MC.followThroughLag(sT, t3 + 0.25, 0.00, 0.55);
  const title2P = MC.followThroughLag(sT, t3 + 0.25, 0.18, 0.55);
  const subP    = MC.followThroughLag(sT, tOpener,   0.00, 0.60);
  const outroP  = clamp01((sT - (dur - 0.62)) / 0.52);
  const outroStyle = MC.outroClearStyle(outroP, -18);

  const activeState = s3RackP > 0.5
    ? 'act3_chapter_lockup'
    : (s2WipeP > 0.5 ? (sT >= tSignal ? 'act2_three_beats' : 'act2_stretch_frames') : (slamModeOp > 0.5 ? 'act1_whitespace_slam' : 'act1_marquee'));

  return `
    <div class="vla-mechanism-stage" data-mechanism-node="kinetic-opener" data-state="${activeState}" style="position:fixed;inset:0;width:1920px;height:1080px;background:#FFFFFF;overflow:hidden;${outroStyle}">

      <!-- ==================== ACT 1 + ACT 2 复合前层（在 T5 景深拉焦时柔和失焦退后） ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;transform-origin:50% 50%;${s3Rack.outStyle}">

        <!-- ACT 1 (底层): 三行双向视差跑马灯 -> 骤停纯白极简留白砸字 -->
        <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#FFFFFF;">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <!-- 跑马灯层（在“硬扛”骤停瞬间清零，制造极动到极静的强烈反差） -->
            <g opacity="${(1 - slamModeOp).toFixed(3)}">
              <text x="${mqShift1.toFixed(1)}" y="285" fill="#E2E8F0" font-size="136" font-weight="900" letter-spacing="8">进店就问买什么   进店就问买什么   进店就问买什么</text>
              <text x="${mqShift2.toFixed(1)}" y="555" fill="#CBD5E1" font-size="146" font-weight="900" letter-spacing="8">顾客说随便看看   顾客说随便看看   顾客说随便看看</text>
              <text x="${mqShift3.toFixed(1)}" y="815" fill="#E2E8F0" font-size="136" font-weight="900" letter-spacing="8">聊两句转身走人   聊两句转身走人   聊两句转身走人</text>

              <!-- 正中电光蓝焦点视窗（锁焦视线防眩晕） -->
              <g transform="translate(960, 505) translate(0, ${centerAnt.ty.toFixed(1)}) scale(${centerAnt.scale.toFixed(4)})" opacity="${centerAnt.opacity.toFixed(3)}">
                <rect x="-320" y="-128" width="640" height="256" rx="28" fill="#0B0F19" stroke="#0066FF" stroke-width="8" />
                <text x="0" y="-26" text-anchor="middle" fill="#60A5FA" font-size="26" font-weight="800" letter-spacing="6">门店现状</text>
                <text x="0" y="56" text-anchor="middle" fill="#FFFFFF" font-size="78" font-weight="900">开场就冷场</text>
              </g>
            </g>

            <!-- 骤停纯白 85% 极简留白砸字层（Optious Move 2 经典动态反差） -->
            <g opacity="${slamModeOp.toFixed(3)}">
              <rect x="0" y="0" width="1920" height="1080" fill="#FFFFFF" />
              <g transform="translate(960, 515) scale(${slamScale})">
                <rect x="-340" y="-152" width="124" height="14" rx="7" fill="#D63A2F" />
                <text x="0" y="42" text-anchor="middle" fill="#0B0F19" font-size="178" font-weight="900" letter-spacing="6">还在硬扛？</text>
                <text x="0" y="132" text-anchor="middle" fill="#64748B" font-size="34" font-weight="700" letter-spacing="4">死背话术，永远换不来顾客开口</text>
              </g>
            </g>
          </svg>
        </div>

        <!-- ACT 2 (T4 18° 斜向色块推挤切入): 横向拉伸巨字 + 三层彩色套娃脉冲框 + 三拍关键词 -->
        <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#EEF4FF;${s2WipeStyle}">
          <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
            <!-- 左侧双色高燃编辑部边条 -->
            <rect x="0" y="0" width="28" height="1080" fill="#0066FF" />
            <rect x="28" y="0" width="12" height="1080" fill="#F5B82E" />

            <!-- 三层同心彩色套娃几何矩形框（随节拍由内向外错峰脉冲扩张） -->
            ${nestedFrames.map((fr) => {
              const fp = MC.followThroughLag(sT, t2 + fr.delay, 0, 0.65);
              const sc = (0.72 + 0.28 * fp + 0.03 * Math.sin(s2Local * 2.4)).toFixed(4);
              return `
                <g transform="translate(960, 505) scale(${sc})" opacity="${(fp * 0.88).toFixed(3)}">
                  <rect x="${(-fr.w / 2).toFixed(1)}" y="${(-fr.h / 2).toFixed(1)}" width="${fr.w}" height="${fr.h}" rx="${fr.rx}" fill="none" stroke="${fr.stroke}" stroke-width="${fr.sw}" />
                </g>`;
            }).join('')}

            <!-- 中央横向拉伸回弹巨型粗黑体“开口时机” -->
            <g transform="translate(960, 448) scale(${stretchX.toFixed(4)}, ${stretchY.toFixed(4)})" opacity="${s2WordOp.toFixed(3)}">
              <text x="0" y="-128" text-anchor="middle" fill="#0066FF" font-size="30" font-weight="900" letter-spacing="8">真正拉开差距的关键</text>
              <text x="0" y="28" text-anchor="middle" fill="#0B0F19" font-size="168" font-weight="900" letter-spacing="8">开口时机</text>
            </g>

            <!-- 下方三拍关键词按口播错峰点亮（零卡片，纯色胶囊+利落大字） -->
            ${threeBeats.map((bt) => {
              const bp = MC.followThroughLag(sT, tSignal, bt.delay, 0.45);
              const ty = (26 * (1 - bp)).toFixed(1);
              return `
                <g transform="translate(${bt.x}, ${(655 + Number(ty)).toFixed(1)})" opacity="${bp.toFixed(3)}">
                  <rect x="-152" y="-44" width="304" height="88" rx="44" fill="#FFFFFF" stroke="${bt.color}" stroke-width="5" />
                  <text x="-82" y="12" text-anchor="middle" fill="${bt.color}" font-size="32" font-weight="900">${bt.num}</text>
                  <text x="34" y="12" text-anchor="middle" fill="#0B0F19" font-size="34" font-weight="900">${bt.text}</text>
                </g>`;
            }).join('')}
          </svg>
        </div>
      </div>

      <!-- ==================== ACT 3 (T5 景深拉焦锐利合焦): 纯白高留白 M1 章节主标题锁焦页 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#FFFFFF;transform-origin:50% 50%;${s3Rack.inStyle}">
        <svg class="vla-mechanism-svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;">
          <!-- 左侧黄金分割位品牌红竖轴标尺 -->
          <rect x="260" y="290" width="14" height="${(420 * barP).toFixed(1)}" rx="7" fill="#D63A2F" />

          <!-- 章节编号胶囊 -->
          <g transform="translate(328, ${(330 + 22 * (1 - title1P)).toFixed(1)})" opacity="${title1P.toFixed(3)}">
            <rect x="0" y="-36" width="192" height="58" rx="29" fill="#FEF2F2" stroke="#D63A2F" stroke-width="3" />
            <text x="96" y="3" text-anchor="middle" fill="#D63A2F" font-size="28" font-weight="900" letter-spacing="3">第 01 课</text>
            <text x="224" y="3" fill="#64748B" font-size="26" font-weight="800" letter-spacing="4">酷果星创实战微课</text>
          </g>

          <!-- 108px 粗黑主标题错位滑入 -->
          <g transform="translate(328, ${(485 + 28 * (1 - title2P)).toFixed(1)})" opacity="${title2P.toFixed(3)}">
            <text x="0" y="0" fill="#0B0F19" font-size="108" font-weight="900">三步重构门店开场白</text>
            <text x="0" y="102" fill="#334155" font-size="44" font-weight="700">告别尴尬推销，让每一次主动搭话自然又专业</text>
          </g>

          <!-- 极简三步锚点底栏（严格避让底部字幕 y > 900） -->
          <g transform="translate(328, 690)" opacity="${subP.toFixed(3)}">
            <line x1="0" y1="-26" x2="${(1240 * subP).toFixed(1)}" y2="-26" stroke="#E2E8F0" stroke-width="3" />
            <text x="0"   y="26" fill="#D63A2F" font-size="30" font-weight="900">01 观信号</text>
            <text x="320" y="26" fill="#0066FF" font-size="30" font-weight="900">02 轻破冰</text>
            <text x="640" y="26" fill="#059669" font-size="30" font-weight="900">03 顺势带体验</text>
          </g>
        </svg>
      </div>
    </div>
  `;
});
