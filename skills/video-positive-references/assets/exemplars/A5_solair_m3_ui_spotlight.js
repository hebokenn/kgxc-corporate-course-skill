// A5_solair_m3_ui_spotlight.js — A5 正向高分复刻样板 v2（Solair Workly M3 · 零左顶栏 + T2 Z轴穿镜 + T5 景深拉焦）
// 视觉升级：彻底去掉重复左上顶栏与水平横移，还原苹果/Solair 立体空间纵深感
//   Shot 1 (0..7.2s)   : 居中标头 + 3D 斜透视浅色工作台 + 磨砂玻璃文件夹拖拽落位
//   Trans 1->2 (T2)    : MC.transitionMatchZoom — 沿 Z 轴直接穿入工作台内部展开全景看板
//   Shot 2 (7.2..14.6s): 底层数据看板平滑虚化 + 核心转化柱图沿 Z 轴悬浮抽离聚焦
//   Trans 2->3 (T5)    : MC.transitionRackHandover — 景深拉焦无缝交接至右侧 3D 转正手机 + 左侧错峰铃铛通知
registerScene('A5_SOLAIR', function (st, t, steps, env) {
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
  const t2 = atStep(steps, 2, 7.2);
  const t3 = atStep(steps, 3, 14.6);

  const tDrop     = phraseAt(0, '拖进',     t1 + 2.15, 0.05);
  const tPopOut   = phraseAt(1, '核心转化', t2 + 2.75, -0.10);
  const tPhoneMsg = phraseAt(2, '实时核验', t3 + 1.35, 0.05);
  const tNotify   = phraseAt(2, '闭环提醒', t3 + 2.85, 0.05);

  const dropP = easeIO(clamp01((sT - tDrop) / 1.15));
  const tiltX = (26 - 10 * dropP).toFixed(1);
  const folderY = (-68 + 68 * dropP).toFixed(1);
  const folderScale = (1.18 - 0.18 * dropP).toFixed(3);
  const cursorX = (66 - 16 * dropP).toFixed(1);
  const cursorY = (54 - 14 * dropP).toFixed(1);
  const uploadDone = dropP >= 0.82;

  const s2ZoomP = clamp01((sT - (t2 - 0.55)) / 1.05);
  const s2Zoom = MC.transitionMatchZoom(s2ZoomP, { outMaxScale: 2.35, inStartScale: 0.56 });

  const popP = easeIO(clamp01((sT - tPopOut) / 1.05));
  const bgBlur = (popP * 4.5).toFixed(2);
  const bgOp = (1 - popP * 0.42).toFixed(3);
  const cardScale = (1 + 0.14 * popP).toFixed(3);
  const cardY = (-22 * popP).toFixed(1);
  const cardRot = (-1.4 * popP).toFixed(2);
  const revNum = MC.countUpValue(48, 86, clamp01((sT - tPopOut) / 1.25), 0);
  const convNum = (24.5 + 14.3 * easeOut(clamp01((sT - tPopOut) / 1.25))).toFixed(1);
  const barGrow = easeOut(clamp01((sT - (t2 + 0.45)) / 1.15));

  const s3RackP = clamp01((sT - (t3 - 0.55)) / 1.00);
  const s3Rack = MC.transitionRackHandover(s3RackP, 14);

  const phoneTurnP = easeOut(clamp01((sT - t3) / 1.05));
  const phoneRotY = (-22 * (1 - phoneTurnP)).toFixed(1);
  const phoneRotZ = (-4.5 * (1 - phoneTurnP)).toFixed(2);
  const msgFlipP = easeIO(clamp01((sT - tPhoneMsg) / 0.75));
  const n1P = MC.followThroughLag(sT, tNotify,        0.00, 0.45);
  const n2P = MC.followThroughLag(sT, tNotify + 0.55, 0.00, 0.45);
  const n3P = MC.followThroughLag(sT, tNotify + 1.10, 0.00, 0.45);
  const outroP = clamp01((sT - (dur - 0.68)) / 0.58);
  const outroStyle = MC.outroClearStyle(outroP, -18);

  const globalState = s3RackP > 0.5
    ? (msgFlipP >= 0.5 ? 'shot3_replied' : 'shot3_pending')
    : (s2ZoomP > 0.5 ? (popP >= 0.5 ? 'shot2_focused' : 'shot2_flat') : (uploadDone ? 'shot1_imported' : 'shot1_dragging'));

  return `
    <div class="vla-mechanism-stage" data-mechanism-node="solair-m3-suite" data-state="${globalState}" style="position:fixed;inset:0;width:1920px;height:1080px;background:#F4F6FA;overflow:hidden;${outroStyle}">

      <!-- ==================== 前两幕复合盒（在 T5 景深拉焦时柔和失焦退后） ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;transform-origin:50% 50%;${s3Rack.outStyle}">

        <!-- SHOT 1 (T2 Z轴穿镜退场): 3D 斜透视浅色工作台 + 磨砂玻璃文件夹 -->
        <div style="position:absolute;inset:0;width:1920px;height:1080px;background:radial-gradient(circle at 50% 25%, #FFFFFF 0%, #EFF4FC 65%, #E6EEF9 100%);transform-origin:50% 54%;${s2Zoom.outStyle}">
          <div style="position:absolute;left:280px;width:1360px;top:54px;text-align:center;">
            <div style="font-size:22px;font-weight:800;color:#1A56FF;letter-spacing:0.16em;line-height:1.38;">工作台拖拽导入</div>
            <div style="margin-top:4px;font-size:48px;font-weight:900;color:#111827;line-height:1.38;">一步把门店客户工单拖进智能工作台</div>
          </div>

          <div style="position:absolute;left:160px;top:200px;width:1600px;height:690px;perspective:1500px;display:flex;align-items:center;justify-content:center;">
            <div style="width:1460px;height:620px;background:#FFFFFF;border-radius:26px;border:2px solid #E2E8F0;box-shadow:0 36px 80px rgba(26,86,255,0.12), 0 10px 24px rgba(15,23,42,0.06);transform:rotateX(${tiltX}deg);transform-origin:50% 60%;position:relative;overflow:hidden;">
              <svg class="vla-mechanism-svg" width="1460" height="620" viewBox="0 0 1460 620" style="width:1460px;height:620px;display:block;">
                <rect x="0" y="0" width="270" height="620" fill="#F8FAFC" />
                <line x1="270" y1="0" x2="270" y2="620" stroke="#E2E8F0" stroke-width="2" />
                <circle cx="48" cy="52" r="14" fill="#1A56FF" />
                <text x="74" y="60" fill="#111827" font-size="24" font-weight="900">门店智能后台</text>
                <rect x="24" y="102" width="222" height="48" rx="10" fill="#EFF6FF" />
                <text x="46" y="133" fill="#1A56FF" font-size="20" font-weight="800">● 客资工单导入</text>
                <text x="46" y="192" fill="#64748B" font-size="20" font-weight="600">○ 今日成交看板</text>
                <text x="46" y="246" fill="#64748B" font-size="20" font-weight="600">○ 评价跟进记录</text>
                <text x="46" y="300" fill="#64748B" font-size="20" font-weight="600">○ 会员回访提醒</text>

                <rect x="340" y="88" width="1040" height="456" rx="22"
                      fill="${uploadDone ? '#ECFDF5' : '#F8FAFF'}"
                      stroke="${uploadDone ? '#10B981' : '#93C5FD'}"
                      stroke-width="3.5" stroke-dasharray="12 10" />
                <text x="860" y="486" text-anchor="middle" fill="${uploadDone ? '#059669' : '#64748B'}" font-size="26" font-weight="800">
                  ${uploadDone ? '✓ 已识别 28 条门店客户跟进单 · 自动分配顾问' : '将门店客资表 / 差评工单拖入此处自动建档'}
                </text>
              </svg>

              <div style="position:absolute;left:735px;top:170px;width:270px;height:290px;transform:translate3d(0,${folderY}px,0) scale(${folderScale});">
                <div style="position:absolute;left:10px;right:10px;top:24px;height:206px;border-radius:20px;background:linear-gradient(135deg,#1A56FF 0%,#3B82F6 100%);box-shadow:0 24px 48px rgba(26,86,255,0.34);"></div>
                <div style="position:absolute;left:36px;right:36px;top:4px;height:140px;border-radius:14px;background:#FFFFFF;border:2px solid #DBEAFE;padding:18px;box-sizing:border-box;box-shadow:0 8px 20px rgba(15,23,42,0.10);">
                  <div style="font-size:18px;font-weight:900;color:#1E3A8A;">门店工单汇总.xlsx</div>
                  <div style="margin-top:10px;height:8px;width:85%;background:#BFDBFE;border-radius:4px;"></div>
                  <div style="margin-top:8px;height:8px;width:62%;background:#DBEAFE;border-radius:4px;"></div>
                </div>
                <div style="position:absolute;left:10px;right:10px;top:104px;height:126px;border-radius:16px 16px 20px 20px;background:linear-gradient(180deg,rgba(255,255,255,0.52) 0%,rgba(59,130,246,0.72) 100%);backdrop-filter:blur(10px);border-top:2.5px solid rgba(255,255,255,0.85);padding:18px 20px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;">
                  <div style="font-size:22px;font-weight:900;color:#FFFFFF;line-height:1.3;">${uploadDone ? '✓ 导入完成' : '待导入客资包'}</div>
                  <div style="font-size:16px;font-weight:700;color:#EFF6FF;">28 条高意向顾客</div>
                </div>
                <svg class="vla-mechanism-svg" width="54" height="54" viewBox="0 0 48 48" style="width:54px;height:54px;position:absolute;right:${cursorX}px;top:${(212 + (54 - Number(cursorY)) * 0.25).toFixed(1)}px;filter:drop-shadow(0 6px 12px rgba(15,23,42,0.28));">
                  <path d="M12 6 L12 36 L20 29 L26 42 L31 39 L25 26 L36 26 Z" fill="#FFFFFF" stroke="#111827" stroke-width="2.6" stroke-linejoin="round" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- SHOT 2 (T2 Z轴穿镜进入): 底层看板虚化 + 核心转化柱图 Z 轴悬浮抽离 -->
        <div style="position:absolute;inset:0;width:1920px;height:1080px;background:#F4F6FA;transform-origin:50% 54%;${s2Zoom.inStyle}">
          <div class="vla-surface-dotgrid" style="position:absolute;inset:0;opacity:0.45;"></div>

          <div style="position:absolute;left:280px;width:1360px;top:54px;text-align:center;z-index:12;">
            <div style="font-size:22px;font-weight:800;color:#1A56FF;letter-spacing:0.16em;line-height:1.38;">核心指标聚焦</div>
            <div style="margin-top:4px;font-size:48px;font-weight:900;color:#111827;line-height:1.38;">报表字段再多也不画红框：把关键指标直接浮到眼前</div>
          </div>

          <div style="position:absolute;left:120px;top:200px;width:1680px;height:665px;background:#FFFFFF;border-radius:24px;border:2px solid #E2E8F0;box-shadow:0 18px 48px rgba(15,23,42,0.06);overflow:hidden;opacity:${bgOp};filter:blur(${bgBlur}px);">
            <svg class="vla-mechanism-svg" width="1680" height="665" viewBox="0 0 1680 665" style="width:1680px;height:665px;display:block;">
              <rect x="0" y="0" width="260" height="665" fill="#F8FAFC" />
              <line x1="260" y1="0" x2="260" y2="665" stroke="#E2E8F0" stroke-width="2" />
              <text x="38" y="64" fill="#1A56FF" font-size="26" font-weight="900">StoreDash</text>
              <text x="38" y="135" fill="#111827" font-size="20" font-weight="800">● 门店经营总览</text>
              <text x="38" y="188" fill="#64748B" font-size="20" font-weight="600">○ 进店客流热力</text>
              <text x="38" y="240" fill="#64748B" font-size="20" font-weight="600">○ 顾问转化排名</text>
              <text x="38" y="292" fill="#64748B" font-size="20" font-weight="600">○ 售后复购提醒</text>

              <defs>
                <linearGradient id="dashBlue" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#1A56FF" />
                  <stop offset="100%" stop-color="#4F46E5" />
                </linearGradient>
              </defs>
              <rect x="304" y="42" width="420" height="170" rx="18" fill="url(#dashBlue)" />
              <text x="336" y="92" fill="#DBEAFE" font-size="20" font-weight="700">本月门店净营收</text>
              <text x="336" y="156" fill="#FFFFFF" font-size="48" font-weight="900">¥ 486,200</text>

              <rect x="752" y="42" width="420" height="170" rx="18" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2" />
              <text x="784" y="92" fill="#64748B" font-size="20" font-weight="700">本周进店有效体验</text>
              <text x="784" y="156" fill="#0F172A" font-size="48" font-weight="900">312 人次</text>

              <rect x="1200" y="42" width="436" height="170" rx="18" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2" />
              <text x="1232" y="92" fill="#64748B" font-size="20" font-weight="700">差评 24h 闭环率</text>
              <text x="1232" y="156" fill="#059669" font-size="48" font-weight="900">98.4%</text>

              <rect x="304" y="242" width="520" height="380" rx="18" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2" />
              <text x="336" y="290" fill="#475569" font-size="22" font-weight="800">全月客流趋势</text>
              <polyline points="340,540 420,490 500,510 580,430 660,445 760,360" fill="none" stroke="#94A3B8" stroke-width="5" stroke-linecap="round" />
            </svg>
          </div>

          <div style="position:absolute;left:940px;top:375px;width:780px;height:445px;background:#FFFFFF;border-radius:24px;border:2.5px solid #1A56FF;box-shadow:0 38px 88px rgba(26,86,255,0.22), 0 12px 28px rgba(15,23,42,0.10);padding:28px 34px;box-sizing:border-box;transform:translate3d(0,${cardY}px,0) scale(${cardScale}) rotate(${cardRot}deg);z-index:10;">
            <div style="display:flex;justify-content:space-between;align-items:baseline;">
              <div>
                <div style="font-size:20px;font-weight:800;color:#1A56FF;line-height:1.38;">核心焦点 · 体验转成交日报</div>
                <div style="font-size:32px;font-weight:900;color:#0F172A;line-height:1.42;">上手体验后成交率跃升</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:48px;font-weight:900;color:#1A56FF;line-height:1.2;">${convNum}%</div>
                <div style="font-size:18px;font-weight:800;color:#059669;">▲ +${revNum - 48} 单/周</div>
              </div>
            </div>
            <svg class="vla-mechanism-svg" width="710" height="250" viewBox="0 0 710 250" style="width:710px;height:250px;margin-top:16px;display:block;">
              <line x1="20" y1="212" x2="690" y2="212" stroke="#E2E8F0" stroke-width="2" />
              ${[
                { day: '周一', a: 74,  b: 118, x: 52 },
                { day: '周二', a: 86,  b: 132, x: 158 },
                { day: '周三', a: 68,  b: 146, x: 264 },
                { day: '周四', a: 94,  b: 162, x: 370 },
                { day: '周五', a: 108, b: 184, x: 476 },
                { day: '周末', a: 122, b: 196, x: 582 },
              ].map((d) => {
                const ha = (d.a * barGrow).toFixed(1);
                const hb = (d.b * barGrow).toFixed(1);
                return `
                  <rect x="${d.x}" y="${(212 - Number(ha)).toFixed(1)}" width="28" height="${ha}" rx="8" fill="#CBD5E1" />
                  <rect x="${d.x + 36}" y="${(212 - Number(hb)).toFixed(1)}" width="28" height="${hb}" rx="8" fill="#1A56FF" />
                  <text x="${d.x + 32}" y="240" text-anchor="middle" fill="#64748B" font-size="18" font-weight="700">${d.day}</text>`;
              }).join('')}
            </svg>
          </div>
        </div>
      </div>

      <!-- ==================== SHOT 3 (T5 景深拉焦合焦进入): 3D 转正手机 + 前景铃铛通知 ==================== -->
      <div style="position:absolute;inset:0;width:1920px;height:1080px;background:radial-gradient(circle at 22% 78%, #DBEAFE 0%, #F4F6FA 55%, #FFFFFF 100%);transform-origin:50% 50%;${s3Rack.inStyle}">
        <div style="position:absolute;left:280px;width:1360px;top:54px;text-align:center;">
          <div style="font-size:22px;font-weight:800;color:#1A56FF;letter-spacing:0.16em;line-height:1.38;">移动端闭环提醒</div>
          <div style="margin-top:4px;font-size:48px;font-weight:900;color:#111827;line-height:1.38;">掌上实时核验 + 多端闭环提醒，彻底告别漏跟单</div>
        </div>

        <div style="position:absolute;right:150px;top:185px;width:420px;height:705px;perspective:1200px;">
          <div style="width:390px;height:690px;background:#FFFFFF;border-radius:46px;border:12px solid #0F172A;box-shadow:0 36px 76px rgba(26,86,255,0.22);padding:26px 22px;box-sizing:border-box;transform:rotateY(${phoneRotY}deg) rotateZ(${phoneRotZ}deg);display:flex;flex-direction:column;gap:18px;">
            <div style="width:110px;height:22px;border-radius:999px;background:#0F172A;margin:0 auto;"></div>
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #F1F5F9;padding-bottom:12px;">
              <span style="font-size:22px;font-weight:900;color:#0F172A;">门店企微工单</span>
              <span style="font-size:16px;font-weight:800;color:#10B981;">● 在线</span>
            </div>
            <div style="align-self:flex-start;max-width:85%;background:#F1F5F9;color:#1E293B;padding:16px 20px;border-radius:18px 18px 18px 4px;font-size:20px;font-weight:600;line-height:1.45;">
              刚买的机器还没导完照片，回家不会操作怎么办？
            </div>
            <div style="align-self:flex-end;max-width:88%;background:${msgFlipP >= 0.5 ? '#1A56FF' : '#E2E8F0'};color:${msgFlipP >= 0.5 ? '#FFFFFF' : '#64748B'};padding:16px 20px;border-radius:18px 18px 4px 18px;font-size:20px;font-weight:700;line-height:1.45;transform:scale(${(0.92 + 0.08 * msgFlipP).toFixed(3)});">
              ${msgFlipP >= 0.5 ? '已为您生成 1 对 1 迁移清单，点击即可跟着点两步完成！' : '顾问正在核验您的购机记录...'}
            </div>
            <div style="align-self:flex-start;max-width:82%;background:#ECFDF5;color:#065F46;padding:14px 18px;border-radius:18px 18px 18px 4px;font-size:20px;font-weight:800;line-height:1.45;opacity:${easeOut(clamp01((sT - (tPhoneMsg + 0.85)) / 0.55)).toFixed(3)};">
              太贴心了，已经全部同步好！👍
            </div>
          </div>
        </div>

        <div style="position:absolute;left:96px;top:245px;width:1040px;padding-bottom:48px;display:flex;flex-direction:column;gap:32px;">
          ${[
            { p: n1P, x: 0,  tag: '步骤 01 · 自动预警', title: '检测到新购机顾客待迁移资料，已派单给接待顾问', badge: '#1A56FF' },
            { p: n2P, x: 56, tag: '步骤 02 · 实时核验', title: '顾问 8 分钟内发送图文指引，店长端同步留痕',   badge: '#0EA5E9' },
            { p: n3P, x: 24, tag: '步骤 03 · 闭环完成', title: '顾客确认迁移成功并给出 5★ 满意评价，工单自动归档', badge: '#10B981' },
          ].map((item) => {
            const dy = ((1 - item.p) * 34).toFixed(1);
            return `
              <div style="margin-left:${item.x}px;max-width:940px;background:#FFFFFF;border-radius:20px;border:1.5px solid #E2E8F0;box-shadow:0 20px 44px rgba(15,23,42,0.08);padding:24px 30px;display:flex;align-items:center;gap:22px;opacity:${item.p.toFixed(3)};transform:translate3d(0,${dy}px,0);">
                <svg class="vla-mechanism-svg" width="52" height="52" viewBox="0 0 52 52" style="width:52px;height:52px;flex-shrink:0;">
                  <circle cx="26" cy="26" r="24" fill="${item.badge}" opacity="0.14" />
                  <path d="M26 14 C21 14 18 18 18 23 L18 29 L15 32 L37 32 L34 29 L34 23 C34 18 31 14 26 14 Z" fill="none" stroke="${item.badge}" stroke-width="2.8" stroke-linejoin="round" />
                  <circle cx="26" cy="36" r="2.6" fill="${item.badge}" />
                </svg>
                <div>
                  <div style="font-size:20px;font-weight:800;color:${item.badge};line-height:1.38;">${item.tag}</div>
                  <div style="margin-top:4px;font-size:28px;font-weight:800;color:#0F172A;line-height:1.42;">${item.title}</div>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>
    </div>
  `;
});
