// A4_notion_minimal_doc_ui.js — A4 正向高分复刻样板 v2（Notion AI M3 · 零左顶栏 + T9 3D翻面 + T4 色块切屏）
// 视觉升级：彻底去掉重复左上顶栏与水平横移，还原 Notion 广告级全幅纯色聚焦美学
//   Shot 1 (0..7.0s)   : 70% 暖纸白极简舞台（#F7F6F3）居中超大字重 + SVG 滚轮胶囊 + 4 源图标汇聚（无左顶栏）
//   Trans 1->2 (T9)    : MC.transitionFlipPage3D — 整张纸面 3D 透视翻面切入全幅浅蓝制度速查舞台
//   Shot 2 (7.0..14.6s): 居中洁白极简检索浮窗 + 3 条出处结论 + 3 sources found
//   Trans 2->3 (T4)    : MC.transitionColorWipe('right') — 活力红橙自左向右切屏进入文档改写
//   Shot 3 (14.6..22s) : 居中文档编辑器 + 浅蓝选区扫亮生硬原话 + @规范原地生成暖心回复
registerScene('A4_NOTION', function (st, t, steps, env) {
  const MC = window.MotionChoreo;
  const DS = window.DirectorStage;
  const sT = st.sceneT;
  const dur = Math.max(1, st.sceneDur || 22.0);
  const clamp01 = MC.clamp01;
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
  const t2 = atStep(steps, 2, 7.0);
  const t3 = atStep(steps, 3, 14.6);

  const tRoll2     = phraseAt(0, '找话术',   t1 + 1.85, 0.05);
  const tRoll3     = phraseAt(0, '核政策',   t1 + 3.40, 0.05);
  const tScanDone  = phraseAt(1, '带出处',   t2 + 3.95, 0.05);
  const tHighlight = phraseAt(2, '框选',     t3 + 0.85, 0.05);
  const tRewrite   = phraseAt(2, '一键改写', t3 + 2.85, -0.05);

  // Shot 1
  const rollStep1 = easeIO(clamp01((sT - tRoll2) / 0.65));
  const rollStep2 = easeIO(clamp01((sT - tRoll3) / 0.65));
  const rollY = -((rollStep1 + rollStep2) * 96);
  const activeSlot = rollStep2 >= 0.5 ? 2 : (rollStep1 >= 0.5 ? 1 : 0);
  const icon1P = MC.followThroughLag(sT, t1 + 0.55, 0.00, 0.45);
  const icon2P = MC.followThroughLag(sT, t1 + 0.55, 0.14, 0.45);
  const icon3P = MC.followThroughLag(sT, t1 + 0.55, 0.28, 0.45);
  const icon4P = MC.followThroughLag(sT, t1 + 0.55, 0.42, 0.45);

  // T9 3D Page Flip
  const s2FlipP = clamp01((sT - (t2 - 0.55)) / 0.90);
  const s2Flip = MC.transitionFlipPage3D(s2FlipP, 'left', 1800);

  // Shot 2
  const qStr = '顾客过保三天屏幕进液，门店怎么规范解释并给出替代方案？';
  const typeP = clamp01((sT - (t2 + 0.25)) / 1.40);
  const typedQ = qStr.slice(0, Math.max(1, Math.round(qStr.length * typeP)));
  const ansP = easeIO(clamp01((sT - tScanDone) / 0.85));
  const isAnswered = ansP >= 0.35;
  const src1P = MC.followThroughLag(sT, tScanDone + 0.20, 0.00, 0.45);
  const src2P = MC.followThroughLag(sT, tScanDone + 0.20, 0.18, 0.45);
  const src3P = MC.followThroughLag(sT, tScanDone + 0.20, 0.36, 0.45);

  // T4 Color Wipe Right
  const s3WipeP = clamp01((sT - (t3 - 0.55)) / 0.85);
  const s3WipeStyle = MC.transitionColorWipe(s3WipeP, 'right');

  // Shot 3
  const hlP = easeIO(clamp01((sT - tHighlight) / 0.85));
  const rwP = easeIO(clamp01((sT - tRewrite) / 0.85));
  const isRewritten = rwP >= 0.35;
  const outroP = clamp01((sT - (dur - 0.68)) / 0.58);
  const outroStyle = MC.outroClearStyle(outroP, -18);

  const globalState = s3WipeP > 0.5
    ? (isRewritten ? 'shot3_rewritten' : 'shot3_selected')
    : (s2FlipP > 0.5 ? (isAnswered ? 'shot2_answered' : 'shot2_scanning') : `shot1_slot_${activeSlot}`);

  return `
    <div class="vla-mechanism-stage" data-mechanism-node="notion-workspace" data-state="${globalState}" style="position:fixed;inset:0;width:1920px;height:1080px;background:#F7F6F3;overflow:hidden;${outroStyle}">

      <!-- SHOT 1 (T9 3D翻面离场): 纯暖纸白大留白 + 滚轮胶囊 -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#F7F6F3;transform-origin:50% 50%;${s2Flip.outStyle}">
        <div style="position:absolute;left:160px;top:300px;width:1600px;display:flex;align-items:center;justify-content:center;gap:34px;">
          <div style="font-size:68px;font-weight:900;color:#111111;letter-spacing:-0.02em;line-height:1.38;white-space:nowrap;">
            一个门店知识库，搞定
          </div>
          <svg class="vla-mechanism-svg" width="490" height="96" viewBox="0 0 490 96" style="width:490px;height:96px;display:block;filter:drop-shadow(0 14px 28px rgba(15,23,42,0.08));">
            <defs>
              <clipPath id="notionSlotClip">
                <rect x="2" y="2" width="486" height="92" rx="46" />
              </clipPath>
            </defs>
            <rect x="2" y="2" width="486" height="92" rx="46" fill="#FFFFFF" stroke="#E5E4E0" stroke-width="2.5" />
            <g clip-path="url(#notionSlotClip)">
              <g transform="translate(0, ${rollY.toFixed(1)})">
                <text x="245" y="63" text-anchor="middle" fill="#0C8CE9" font-size="44" font-weight="900">📘 秒查售后制度</text>
                <text x="245" y="159" text-anchor="middle" fill="#EA4E3D" font-size="44" font-weight="900">💬 秒找标准话术</text>
                <text x="245" y="255" text-anchor="middle" fill="#10B981" font-size="44" font-weight="900">🏷️ 秒核促销政策</text>
              </g>
            </g>
          </svg>
        </div>

        <div style="position:absolute;left:160px;top:545px;width:1600px;display:flex;flex-direction:column;align-items:center;gap:28px;">
          <div style="font-size:24px;font-weight:700;color:#787774;letter-spacing:0.08em;line-height:1.42;">打通门店全源资料 · 一处提问即时命中</div>
          <div style="display:flex;align-items:center;justify-content:center;gap:52px;">
            ${[
              { p: icon1P, bg: '#111111', fg: '#FFFFFF', sym: 'SOP', label: '制度手册' },
              { p: icon2P, bg: '#0C8CE9', fg: '#FFFFFF', sym: '话术', label: '金牌话术库' },
              { p: icon3P, bg: '#EA4E3D', fg: '#FFFFFF', sym: '活动', label: '当月政策表' },
              { p: icon4P, bg: '#10B981', fg: '#FFFFFF', sym: '案例', label: '客诉复盘集' },
            ].map((ic) => {
              const sc = (0.4 + 0.6 * ic.p).toFixed(3);
              return `
                <div style="display:flex;flex-direction:column;align-items:center;gap:12px;opacity:${ic.p.toFixed(3)};transform:scale(${sc});">
                  <div style="width:94px;height:94px;border-radius:22px;background:${ic.bg};color:${ic.fg};display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900;box-shadow:0 14px 30px rgba(15,23,42,0.12);">${ic.sym}</div>
                  <span style="font-size:22px;font-weight:800;color:#37352F;line-height:1.38;">${ic.label}</span>
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- SHOT 2 (T9 3D翻面入场): 全幅浅蓝清透底 + 居中白浮窗制度速查 -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#DBEAFE;transform-origin:50% 50%;${s2Flip.inStyle}">
        <div style="position:absolute;left:280px;width:1360px;top:58px;text-align:center;">
          <div style="font-size:22px;font-weight:800;color:#0369A1;letter-spacing:0.16em;line-height:1.38;">制度速查与溯源</div>
          <div style="margin-top:4px;font-size:46px;font-weight:900;color:#0F172A;line-height:1.38;">查制度不只给答案，每条结论都带官方出处</div>
        </div>

        <div style="position:absolute;left:220px;top:200px;width:1480px;height:665px;border-radius:28px;background:#0C8CE9;padding:26px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;box-shadow:0 28px 68px rgba(12,140,233,0.22);">
          <div style="width:100%;height:100%;background:#FFFFFF;border-radius:20px;padding:34px 48px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;">
            <div style="display:flex;justify-content:flex-end;">
              <div style="max-width:960px;background:#F7F6F3;border:1.5px solid #E5E4E0;border-radius:18px;padding:18px 26px;font-size:28px;font-weight:800;color:#111111;line-height:1.42;">
                ${typedQ}<span style="display:inline-block;width:3px;height:28px;background:#0C8CE9;vertical-align:middle;margin-left:4px;opacity:${typeP < 1 ? 1 : 0};"></span>
              </div>
            </div>

            <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:18px;margin-top:12px;">
              <div style="display:flex;align-items:center;gap:14px;">
                <svg class="vla-mechanism-svg" width="44" height="44" viewBox="0 0 44 44" style="width:44px;height:44px;flex-shrink:0;">
                  <circle cx="22" cy="22" r="20" fill="#FFFFFF" stroke="#111111" stroke-width="2.8" />
                  <circle cx="16" cy="18" r="2.2" fill="#111111" />
                  <circle cx="28" cy="18" r="2.2" fill="#111111" />
                  <path d="M 22 14 L 20 24 L 25 24" fill="none" stroke="#111111" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
                  <path d="M 16 29 Q 22 33 28 29" fill="none" stroke="#111111" stroke-width="2.4" stroke-linecap="round" />
                </svg>
                <span style="font-size:23px;font-weight:800;color:${isAnswered ? '#111111' : '#0C8CE9'};line-height:1.38;">
                  ${isAnswered ? '已为你整理标准处理口径（附 3 份官方出处）：' : 'Scanning 门店售后 SOP · 保修例外条款...'}
                </span>
              </div>

              <div style="display:flex;flex-direction:column;gap:14px;padding-left:58px;opacity:${ansP.toFixed(3)};transform:translate3d(0,${((1 - ansP) * 18).toFixed(1)}px,0);">
                <div style="font-size:26px;font-weight:700;color:#111111;line-height:1.45;">
                  1. 先共情再核验：现场检测进液标记并查验购机凭证，严禁直接生硬拒保 <span style="padding:2px 10px;border-radius:6px;background:#EFF6FF;color:#0C8CE9;font-size:19px;font-weight:800;">售后SOP §3.2</span>
                </div>
                <div style="font-size:26px;font-weight:700;color:#111111;line-height:1.45;">
                  2. 透明告知方案：说明保外换件标准价与以旧换新补贴额度，让顾客做选择 <span style="padding:2px 10px;border-radius:6px;background:#ECFDF5;color:#047857;font-size:19px;font-weight:800;">换新政策表</span>
                </div>
                <div style="font-size:26px;font-weight:700;color:#111111;line-height:1.45;">
                  3. 特殊宽限升级：仅限 3 天内首次反馈可报店长申请一次关怀评估 <span style="padding:2px 10px;border-radius:6px;background:#FEF2F2;color:#D63A2F;font-size:19px;font-weight:800;">店长权限清单</span>
                </div>
              </div>
            </div>

            <div style="border-top:1.5px solid #E5E4E0;padding-top:18px;display:flex;align-items:center;justify-content:space-between;">
              <div style="display:flex;align-items:center;gap:14px;">
                <span style="font-size:20px;font-weight:800;color:#787774;">已溯源 3 份文件：</span>
                <span style="padding:6px 14px;border-radius:8px;background:#F7F6F3;border:1px solid #E5E4E0;font-size:19px;font-weight:700;color:#37352F;opacity:${src1P.toFixed(3)};">📘 门店售后SOP v4</span>
                <span style="padding:6px 14px;border-radius:8px;background:#F7F6F3;border:1px solid #E5E4E0;font-size:19px;font-weight:700;color:#37352F;opacity:${src2P.toFixed(3)};">📗 换新补贴细则</span>
                <span style="padding:6px 14px;border-radius:8px;background:#F7F6F3;border:1px solid #E5E4E0;font-size:19px;font-weight:700;color:#37352F;opacity:${src3P.toFixed(3)};">📕 店长授权边界</span>
              </div>
              <span style="padding:8px 20px;border-radius:999px;background:#0C8CE9;color:#FFFFFF;font-size:20px;font-weight:800;">↑ 一键复制话术</span>
            </div>
          </div>
        </div>
      </div>

      <!-- SHOT 3 (T4 暖珊瑚色块右向推挤切入): 原地改写标准话术 -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#FEE2E2;${s3WipeStyle}">
        <div style="position:absolute;left:280px;width:1360px;top:58px;text-align:center;">
          <div style="font-size:22px;font-weight:800;color:#B91C1C;letter-spacing:0.16em;line-height:1.38;">选区话术原地改写</div>
          <div style="margin-top:4px;font-size:46px;font-weight:900;color:#111111;line-height:1.38;">框选生硬原话 → @召唤话术规范 → 原地生成暖心回复</div>
        </div>

        <div style="position:absolute;left:220px;top:200px;width:1480px;height:665px;border-radius:28px;background:#EA4E3D;padding:24px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;box-shadow:0 28px 68px rgba(234,78,61,0.24);">
          <div style="width:100%;height:100%;background:#FFFFFF;border-radius:20px;padding:24px 48px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <div style="font-size:34px;font-weight:900;color:#111111;line-height:1.35;">📝 售后异议沟通草稿</div>
              <div style="margin-top:8px;font-size:21px;font-weight:800;color:#787774;line-height:1.35;">常见生硬原话（框选待改写）</div>
              <div style="margin-top:10px;display:flex;flex-direction:column;gap:8px;">
                ${[
                  '• 您这台机器已经过保三天了，按规定我们免费修不了。',
                  '• 进液属于人为损坏，公司制度写得很清楚。',
                ].map((txt, idx) => {
                  const sw = (clamp01((hlP - idx * 0.25) / 0.65) * 100).toFixed(1);
                  return `
                    <div style="position:relative;display:inline-block;width:fit-content;padding:5px 14px;border-radius:6px;font-size:25px;font-weight:700;color:#111111;line-height:1.4;background:linear-gradient(90deg, #D3E5EF ${sw}%, transparent ${sw}%);">
                      ${txt}
                    </div>`;
                }).join('')}
              </div>

              <div style="margin-top:16px;padding:16px 24px;border-left:5px solid #0C8CE9;background:#F0F9FF;border-radius:0 12px 12px 0;opacity:${rwP.toFixed(3)};transform:translate3d(0,${((1 - rwP) * 16).toFixed(1)}px,0);">
                <div style="font-size:20px;font-weight:800;color:#0C8CE9;line-height:1.35;">✨ 已按《门店服务话术规范》改写完成</div>
                <div style="margin-top:6px;font-size:26px;font-weight:800;color:#0C4A6E;line-height:1.42;">
                  「刚过保就遇到进液确实很让人着急，我先帮您免费做全面检测，再把保外维修和换新补贴两套最省钱的方案一起列给您挑。」
                </div>
              </div>
            </div>

            <div style="border:2px solid #E5E4E0;border-radius:16px;padding:16px 24px;display:flex;align-items:center;justify-content:space-between;background:#FAFAF9;">
              <div style="display:flex;align-items:center;gap:14px;font-size:24px;font-weight:700;color:#37352F;">
                <span>按规范改写为暖心口语：</span>
                <span style="padding:5px 14px;border-radius:8px;background:#FFF7ED;border:1.5px solid #FDBA74;color:#C2410C;font-weight:800;">@门店服务话术规范 ↗</span>
              </div>
              <div style="width:44px;height:44px;border-radius:50%;background:${isRewritten ? '#10B981' : '#0C8CE9'};color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;">${isRewritten ? '✓' : '↑'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
});
