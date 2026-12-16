// M4_mechanism_ab_compare.js — M4 正向高分代码样板（对标 REF-01 回形针单变量递进 + REF-03 硬件茶谈 A/B 对比 + REF-15 财富底牌反常识算账）
// 核心招式：开放点阵机制舞台 + 单变量递进 SVG 增长曲线 + 同屏镜像 A vs B 算式对比 + data-state 真实翻转
registerScene('EXEMPLAR-M4-MECHANISM-AB', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
  const sT = st.sceneT;
  const clamp01 = MC.clamp01;
  const easeOut = MC.easeOutCubic;

  const t1 = atStep(steps, 1, 0);     // 变量 1：旧打法（拼低价满座，客单低）
  const t2 = atStep(steps, 2, 8.0);   // 变量 2：新打法（提体验客单，少位反增收）
  const t3 = atStep(steps, 3, 16.0);  // 结论翻转（单轮营收 +86% 翠绿定格）

  const lineAP = clamp01((sT - (t1 + 0.6)) / 1.4);
  const lineBP = clamp01((sT - (t2 + 0.6)) / 1.4);
  const conclusionP = clamp01((sT - t3) / 0.55);

  const pathAStyle = MC.pathFlowStyle(lineAP, 680, 'rgba(220, 38, 38, 0.72)');
  const pathBStyle = MC.pathFlowStyle(lineBP, 680, 'rgba(16, 185, 129, 0.85)');

  const stateA = sT >= t2 ? 'off' : 'blocked';
  const stateB = sT >= t2 ? 'on' : 'idle';

  return `
    <div class="vla-surface-dotgrid" style="position:absolute;inset:0;width:1920px;height:1080px;background-color:#F4F6FA;font-family:'PingFang SC','SF Pro Display',sans-serif;overflow:hidden;">
      <!-- 顶栏（自动避让右上角 Logo） -->
      <div class="vla-header">
        <div style="display:flex;align-items:center;gap:16px;">
          <span class="vla-pill" style="background:#ECFDF5;color:#047857;">商业机制拆解 · A/B 对照</span>
          <h1 class="vla-header-title" style="color:#0F172A;line-height:1.42;">为什么减少座位，单轮营收反而翻近一倍？</h1>
        </div>
      </div>

      <!-- M4 机制舞台（严禁文字盒墙：用真实 SVG 坐标曲线 + 精简 <=6 字状态节点） -->
      <div class="vla-stage">
        <div class="vla-mechanism-stage" style="gap:24px;">
          <!-- 上半：单变量递进 SVG 收益曲线（先画旧线，t2 再叠加新线拉开反差） -->
          <svg class="vla-mechanism-svg" viewBox="0 0 1560 360" style="height:340px;">
            <!-- 坐标轴与标尺 -->
            <line x1="120" y1="310" x2="1460" y2="310" stroke="#94A3B8" stroke-width="3" />
            <line x1="120" y1="40" x2="120" y2="310" stroke="#94A3B8" stroke-width="3" />
            <text x="120" y="28" fill="#475569" font-size="22" font-weight="800">单轮营收（万元）</text>
            <text x="1460" y="348" text-anchor="end" fill="#475569" font-size="22" font-weight="800">经营节奏推进 →</text>

            <!-- 旧打法曲线（红灰虚线，先出现） -->
            <path d="M 140 270 Q 560 220 980 210 T 1420 205" fill="none" stroke="#DC2626" stroke-width="6" stroke-linecap="round" style="${pathAStyle}" />
            <text x="1420" y="190" text-anchor="end" fill="#DC2626" font-size="26" font-weight="900" opacity="${easeOut(lineAP).toFixed(3)}">薄利满座 · 30万上限</text>

            <!-- 新打法曲线（翠绿主光轨，t2 引入第二变量） -->
            <path d="M 140 270 Q 560 190 980 115 T 1420 68" fill="none" stroke="#10B981" stroke-width="8" stroke-linecap="round" style="${pathBStyle}" />
            <text x="1420" y="54" text-anchor="end" fill="#047857" font-size="30" font-weight="900" opacity="${easeOut(lineBP).toFixed(3)}">体验溢价 · 56万跃升</text>
          </svg>

          <!-- 下半：镜像 A vs B 反常识算式对比（对标 REF-15） -->
          <div style="width:100%;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:32px;">
            <div class="vla-mechanism-node" data-mechanism-node="model-a" data-state="${stateA}" style="flex-direction:column;padding:22px 28px;">
              <div style="font-size:22px;font-weight:800;line-height:1.38;">旧模式 · 拼座位</div>
              <div style="font-size:40px;font-weight:900;line-height:1.42;">300座 × 1000 = 30万</div>
            </div>

            <div style="font-size:36px;font-weight:900;color:#2563EB;opacity:${easeOut(conclusionP).toFixed(3)};">
              +86% →
            </div>

            <div class="vla-mechanism-node" data-mechanism-node="model-b" data-state="${stateB}" style="flex-direction:column;padding:22px 28px;">
              <div style="font-size:22px;font-weight:800;line-height:1.38;">新模式 · 拼体验</div>
              <div style="font-size:40px;font-weight:900;line-height:1.42;">280座 × 2000 = 56万</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
});
