#!/usr/bin/env node
/**
 * audit_live_preview.mjs — v11.1.0 Fast HTML-Preview-First Audit & Frame Snapshotter
 *
 * Inspects a live_preview.html directly in headless Chrome (~5s total, ZERO MP4 encoding!)
 * to verify DOM overflow, caption collision, and cross-element overlap (e.g. node vs edge label),
 * and snapshots every scene's peak frame so the agent & user can approve aesthetics BEFORE
 * spending minutes rendering full 30/60fps video.
 *
 * Usage:
 *   node audit_live_preview.mjs --preview <live_preview.html> --out-dir <dir> [--port 9394] [--style <preset>]
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { ensureMacosPath } from './gate_guard.mjs';

ensureMacosPath();

function findChrome() {
  const cands = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const p of cands) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Chrome binary not found; set CHROME_PATH');
}

function parseArgs(argv) {
  const out = { port: 9394, showProgressBar: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--preview') out.preview = argv[++i];
    else if (a === '--out-dir') out.outDir = argv[++i];
    else if (a === '--port') out.port = parseInt(argv[++i], 10);
    else if (a === '--style') out.style = argv[++i];
    else if (a === '--no-progress-bar') out.showProgressBar = false;
    else if (a === '--progress-bar') out.showProgressBar = true;
  }
  return out;
}

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, res => {
      let body = '';
      res.on('data', d => { body += d; });
      res.on('end', () => {
        try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

async function waitForCdp(port, timeoutMs = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const list = await getJson(`http://127.0.0.1:${port}/json`);
      const page = list.find(x => x.type === 'page' && x.webSocketDebuggerUrl);
      if (page) return page;
    } catch {}
    await new Promise(r => setTimeout(r, 120));
  }
  throw new Error(`Timed out waiting for Chrome CDP on port ${port}`);
}

function connectCdp(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    ws.addEventListener('open', () => {
      resolve({
        send(method, params = {}) {
          const id = nextId++;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() { try { ws.close(); } catch {} },
      });
    });
    ws.addEventListener('message', ev => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else res(msg.result);
      }
    });
    ws.addEventListener('error', reject);
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.preview || !args.outDir) {
    console.error('Usage: node audit_live_preview.mjs --preview <live_preview.html> --out-dir <dir> [--port 9394] [--style <preset>]');
    process.exit(2);
  }
  const absPreview = path.resolve(args.preview);
  const absOut = path.resolve(args.outDir);
  fs.mkdirSync(absOut, { recursive: true });
  const profileDir = path.join(absOut, `_chrome_audit_${args.port}`);
  fs.mkdirSync(profileDir, { recursive: true });

  const chrome = findChrome();
  const proc = spawn(chrome, [
    '--headless=new',
    `--remote-debugging-port=${args.port}`,
    `--user-data-dir=${profileDir}`,
    '--window-size=1920,1080',
    '--force-device-scale-factor=1',
    '--disable-background-timer-throttling',
    '--allow-file-access-from-files',
    '--no-first-run',
    '--no-default-browser-check',
    `file://${absPreview}`,
  ], { stdio: 'ignore' });

  let cdp = null;
  try {
    const page = await waitForCdp(args.port);
    cdp = await connectCdp(page.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false,
    });

    // Wait for __PREVIEW_API__ ready
    for (let i = 0; i < 60; i++) {
      const ev = await cdp.send('Runtime.evaluate', {
        expression: 'Boolean(window.__PREVIEW_API__ && window.WebMotion)',
        returnByValue: true,
      });
      if (ev.result?.value) break;
      await new Promise(r => setTimeout(r, 100));
    }

    // Hide HUD + optionally apply style override + read segments + init preview process auditor
    const initEv = await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        window.__PREVIEW_API__.setHudVisible(false);
        ${args.style ? `window.__PREVIEW_API__.setStyle(${JSON.stringify(args.style)});` : ''}
        ${args.showProgressBar !== null ? `window.__SHOW_PROGRESS_BAR__ = ${JSON.stringify(args.showProgressBar)};` : ''}
        const pbOn = window.__SHOW_PROGRESS_BAR__ !== false && window.__DATA__?.epMeta?.show_progress_bar !== false && window.__DATA__?.epMeta?.bottom_progress_bar !== false;
        if (typeof window.initAudit === 'function') window.initAudit({ previewMode: true, captionTopY: pbOn ? 894 : 942 });
        return {
          fps: window.__PREVIEW_API__.fps,
          totalDur: window.__PREVIEW_API__.totalDur,
          segments: window.__PREVIEW_API__.segments,
          bridges: window.__PREVIEW_API__.bridges,
          sourceAudit: window.__PREVIEW_API__.sourceAudit || null,
          lines: (window.__DATA__ && window.__DATA__.lines) || [],
          subs: (window.__DATA__ && window.__DATA__.subs) || [],
          hasCover: typeof window.renderCover === 'function',
        };
      })()`,
      returnByValue: true,
    });
    const info = initEv.result.value;
    const fps = info.fps || 60;
    const violations = [];
    const snapshots = [];
    const contactSheets = [];
    const contactSheetDir = path.join(absOut, 'contact_sheets');
    const ROLE_PREFIX_RE = /^(?:(?:旁白|讲师|主播|主持人|老师|店长|黑衣店长|店员|蓝衣店员|导购|销售|顾问|客服|顾客|客户|老板|采购|行政|财务|经理|主管|员工|新人|学员|路人|[甲乙丙丁AB]|小[\u4e00-\u9fff]|[\u4e00-\u9fff]{1,2}(?:工|总|姐|哥|叔|姨|经理|主管|店长|店员|老师|先生|女士|同学))(?:[（(][^）)]{1,14}[）)])?|[\u4e00-\u9fffA-Za-z0-9]{1,6}[（(][^）)]{1,14}[）)])\s*[：:]\s*/;
    const ROLE_SPACE_PREFIX_RE = /^(?:旁白|讲师|主播|主持人|黑衣店长|蓝衣店员|陈工|林主管)\s+/;

    // 1. Collect source-level template overuse, subtitle role prefixes & static step-OOB violations
    const srcAudit = info.sourceAudit || {};
    for (const v of (srcAudit.template_overuse_violations || [])) {
      violations.push({ type: 'template_overuse_violations', ...v });
    }
    const seenRoleKeys = new Set();
    for (const v of (srcAudit.subtitle_role_prefix_violations || [])) {
      const k = `${v.scene_id}|${v.beat_id}`;
      if (!seenRoleKeys.has(k)) { seenRoleKeys.add(k); violations.push({ type: 'subtitle_role_prefix_violations', ...v }); }
    }
    for (const ln of (info.lines || [])) {
      const raw = String(ln.raw_text || ln.text || '').trim();
      const m = raw.match(ROLE_PREFIX_RE);
      if (m) {
        const k = `${ln.scene_id}|${ln.id}`;
        if (!seenRoleKeys.has(k)) {
          seenRoleKeys.add(k);
          violations.push({
            type: 'subtitle_role_prefix_violations',
            scene_id: ln.scene_id,
            beat_id: ln.id,
            prefix: m[0].trim(),
            text: raw.slice(0, 48),
            reason: `台词包含角色名前缀 "${m[0].trim()}"，禁止将角色名写入字幕或口播正文`,
          });
        }
      }
    }
    for (const sb of (info.subs || [])) {
      const txt = String(sb.text || '').trim();
      if (ROLE_PREFIX_RE.test(txt) || ROLE_SPACE_PREFIX_RE.test(txt)) {
        violations.push({
          type: 'subtitle_role_prefix_violations',
          scene_id: 'subtitle',
          t: Number(Number(sb.start || 0).toFixed(2)),
          text: txt.slice(0, 48),
          reason: `字幕条包含角色名 "${txt.slice(0, 20)}"，请移除角色名前缀`,
        });
      }
    }
    const seenOobKeys = new Set();
    for (const v of (srcAudit.step_index_out_of_bounds_violations || [])) {
      const k = `${v.scene_id}|${v.requested_step}`;
      if (!seenOobKeys.has(k)) { seenOobKeys.add(k); violations.push({ type: 'step_index_out_of_bounds_violations', ...v }); }
    }

    // Optional Cover snapshot (must NEVER leak transparent bg or hidden chrome into subsequent scenes!)
    if (info.hasCover) {
      await cdp.send('Runtime.evaluate', {
        expression: `(() => {
          const out = window.renderCover(window.__DATA__.epMeta || {});
          const ds = document.getElementById('dom-stage');
          const pb = document.getElementById('dom-progress-bar');
          if (pb) pb.style.display = 'none';
          if (typeof out === 'string' && ds) {
            ds.innerHTML = out;
            const cc = document.getElementById('chrome-canvas');
            if (cc) cc.style.display = 'none';
          }
          return true;
        })()`,
        returnByValue: true,
      });
      await new Promise(r => setTimeout(r, 60));
      const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
      const coverPath = path.join(absOut, '00_cover.jpg');
      fs.writeFileSync(coverPath, Buffer.from(shot.data, 'base64'));
      snapshots.push({ scene_id: 'cover', tag: 'COVER', t: 0, file: coverPath });
    }

    // Check every beat midpoint + S/B/C checkpoints with full DOM & anti-PPT process telemetry,
    // and capture S (start 0.45s), B (mid 54%), and C (end 86%) keyframes for visual progression review.
    for (let idx = 0; idx < info.segments.length; idx++) {
      const seg = info.segments[idx];
      const tStart = seg.startFrame / fps;
      const tEnd = seg.endFrame / fps;
      const dur = Math.max(0.2, tEnd - tStart);
      const sceneBeats = (info.lines || []).filter(ln => ln.scene_id === seg.scene_id);
      const checkpoints = [
        { tag: 'S', t: Math.min(tEnd - 0.08, tStart + Math.min(0.45, dur * 0.12)), saveShot: true, line: sceneBeats[0] || null },
        ...sceneBeats.map((ln, bi) => ({
          tag: `beat_${ln.id || bi}`,
          isBeat: true,
          beatIndex: bi + 1,
          line: ln,
          t: clampTime((Number(ln.speech_start ?? ln.start ?? tStart) + Number(ln.speech_end ?? ln.end ?? tEnd)) * 0.5, tStart + 0.05, tEnd - 0.05),
          saveShot: false,
        })),
        { tag: 'B', t: tStart + dur * 0.54, saveShot: true, line: null },
        { tag: 'C', t: tStart + dur * 0.86, saveShot: true, line: null },
      ].sort((a, b) => a.t - b.t);

      function clampTime(v, lo, hi) {
        return Math.max(lo, Math.min(hi, v));
      }

      const blankCheckpoints = [];
      const beatProbes = [];
      const sceneShots = [];
      let reportedNarratorMisuse = false;

      for (const cp of checkpoints) {
        const res = await cdp.send('Runtime.evaluate', {
          expression: `(async () => {
            window.__LAST_STAGE_PROBE__ = null;
            const fIdx = Math.max(0, Math.round(${cp.t.toFixed(4)} * ${fps}));
            window.renderFrame(fIdx, ${cp.t.toFixed(4)}, window.__DATA__, { skipAudit: false });
            if (typeof window.__WAIT_FRAME_READY__ === 'function') await window.__WAIT_FRAME_READY__();
            const domStage = document.getElementById('dom-stage');
            const chromeCanvas = document.getElementById('chrome-canvas');
            const bgInline = domStage ? domStage.style.background : '';
            const isStoreMode = domStage ? domStage.classList.contains('store-mode') : false;
            const chromeHidden = chromeCanvas ? getComputedStyle(chromeCanvas).display === 'none' : false;
            const coverLeaked = (bgInline === 'transparent' && !isStoreMode) || chromeHidden;
            return { coverLeaked, bgInline, chromeHidden, probe: window.__LAST_STAGE_PROBE__ || null };
          })()`,
          awaitPromise: true,
          returnByValue: true,
        });
        if (res.exceptionDetails) {
          throw new Error(`Scene ${seg.scene_id}@${cp.tag} threw: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`);
        }
        const stRes = res.result?.value || {};
        if (stRes.coverLeaked) {
          violations.push({
            scene_id: seg.scene_id,
            checkpoint: cp.tag,
            t: Number(cp.t.toFixed(2)),
            reason: 'cover_leak_stage_transparent_or_chrome_hidden',
            bgInline: stRes.bgInline,
            chromeHidden: stRes.chromeHidden,
          });
        }
        const probe = stRes.probe;
        if (probe && (cp.tag === 'S' || cp.isBeat)) {
          if (!probe.has_store && probe.coverage < 0.05 && probe.element_count < 2) {
            blankCheckpoints.push({ checkpoint: cp.tag, t: Number(cp.t.toFixed(2)), coverage: probe.coverage });
          }
          if (cp.isBeat) {
            const ln = cp.line || {};
            beatProbes.push({
              beat_id: ln.id || cp.tag,
              beat_idx: cp.beatIndex,
              t: cp.t,
              dur: Math.max(0.4, Number(ln.end || cp.t) - Number(ln.start || cp.t)),
              sig: probe.sig || '',
            });
            // Actor speech / narrator sync gate for storeStage scenes
            if (probe.has_store && probe.store_telemetry) {
              const stTel = probe.store_telemetry;
              if (!reportedNarratorMisuse && Array.isArray(stTel.narratorDialogMisuses) && stTel.narratorDialogMisuses.length > 0) {
                reportedNarratorMisuse = true;
                violations.push({
                  type: 'actor_speech_sync_violations',
                  scene_id: seg.scene_id,
                  actors: stTel.narratorDialogMisuses,
                  reason: `实景角色 dialog 中混入了 narrator:true 旁白（${stTel.narratorDialogMisuses.join(', ')}），请改用 WM.storeStage({ steps, actors }) 单一真源驱动`,
                });
              }
              const roleLow = String(ln.role || '').trim().toLowerCase();
              const hasExplicitRoleMeta = Boolean(ln.role != null || ln.speaker_id || ln.actor_id || ln.speaker || ln.speaker_label);
              const isSyntheticFallback = /^P\d+_\d+$/.test(String(ln.id || '')) && !hasExplicitRoleMeta;
              const speakerId = String(ln.speaker_id || ln.actor_id || '').trim();
              const speakerName = String(ln.speaker || ln.speaker_label || '').trim();
              const isDialogue = Boolean(speakerId || speakerName || (roleLow && roleLow !== 'narrator' && roleLow !== '旁白'));
              const speaking = Array.isArray(stTel.speakingActors) ? stTel.speakingActors : [];
              const bubs = Number(stTel.bubbleCount || 0);
              if (!isSyntheticFallback && !isDialogue && (speaking.length > 0 || bubs > 0)) {
                violations.push({
                  type: 'actor_speech_sync_violations',
                  scene_id: seg.scene_id,
                  beat_id: ln.id || cp.tag,
                  t: Number(cp.t.toFixed(2)),
                  speaking_actors: speaking,
                  reason: `旁白句（${ln.id || cp.tag}）期间严禁角色张嘴或弹对白气泡（当前开口：${speaking.join(', ') || '气泡'}）`,
                });
              } else if (isDialogue && speaking.length === 0) {
                violations.push({
                  type: 'actor_speech_sync_violations',
                  scene_id: seg.scene_id,
                  beat_id: ln.id || cp.tag,
                  t: Number(cp.t.toFixed(2)),
                  expected_speaker: speakerId || speakerName || ln.role,
                  reason: `角色对白句（${ln.id || cp.tag}，应由 ${speakerId || speakerName || ln.role} 开口）期间全场无角色张嘴，请检查 steps/speaker_id 绑定`,
                });
              } else if (isDialogue && speakerId && !speaking.includes(speakerId)) {
                violations.push({
                  type: 'actor_speech_sync_violations',
                  scene_id: seg.scene_id,
                  beat_id: ln.id || cp.tag,
                  t: Number(cp.t.toFixed(2)),
                  expected_speaker: speakerId,
                  actual_speakers: speaking,
                  reason: `角色对白句（${ln.id || cp.tag}）开口角色错位：期望 ${speakerId}，实际为 ${speaking.join(', ')}`,
                });
              }
            }
          }
        }
        if (cp.saveShot) {
          const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
          const fname = `${String(idx + 1).padStart(2, '0')}_${seg.scene_id}_${cp.tag}.jpg`;
          const fpath = path.join(absOut, fname);
          fs.writeFileSync(fpath, Buffer.from(shot.data, 'base64'));
          snapshots.push({ scene_id: seg.scene_id, tag: cp.tag, t: Number(cp.t.toFixed(2)), file: fpath });
          if (shot?.data) sceneShots.push({ tag: cp.tag, t: Number(cp.t.toFixed(2)), data: shot.data });
        }
      }

      if (sceneShots.length > 0) {
        const stitchRes = await cdp.send('Runtime.evaluate', {
          awaitPromise: true,
          returnByValue: true,
          expression: `(async () => {
            const shots = ${JSON.stringify(sceneShots)};
            const cols = shots.length;
            const pad = 12;
            const tileW = Math.floor((1280 - pad * (cols + 1)) / cols);
            const tileH = Math.round(tileW * 9 / 16);
            const headerH = 26;
            const c = document.createElement('canvas');
            c.width = 1280;
            c.height = tileH + headerH + pad * 2;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, c.width, c.height);
            for (let i = 0; i < shots.length; i++) {
              const img = new Image();
              await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = 'data:image/jpeg;base64,' + shots[i].data; });
              const x = pad + i * (tileW + pad);
              ctx.drawImage(img, x, pad + headerH, tileW, tileH);
              ctx.fillStyle = '#e2e8f0';
              ctx.font = 'bold 14px sans-serif';
              ctx.fillText(shots[i].tag + ' @ ' + shots[i].t + 's', x + 4, pad + 18);
            }
            return c.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
          })()`,
        });
        const sheetB64 = stitchRes?.result?.value;
        if (sheetB64) {
          fs.mkdirSync(contactSheetDir, { recursive: true });
          const safeSid = String(seg.scene_id).replace(/[^a-zA-Z0-9_-]/g, '_');
          const sheetPath = path.join(contactSheetDir, `contact_sheet_${safeSid}.png`);
          fs.writeFileSync(sheetPath, Buffer.from(sheetB64, 'base64'));
          contactSheets.push({ scene_id: seg.scene_id, path: sheetPath, frames: sceneShots.length });
        }
      }

      if (blankCheckpoints.length > 0) {
        violations.push({
          type: 'blank_stage_violations',
          scene_id: seg.scene_id,
          blank_count: blankCheckpoints.length,
          checkpoints: blankCheckpoints.slice(0, 6),
          reason: `场景 ${seg.scene_id} 存在 ${blankCheckpoints.length} 处主画布空白（如 ${blankCheckpoints[0].checkpoint} 覆盖率 ${(blankCheckpoints[0].coverage * 100).toFixed(1)}%），第 1 句起即须有明确视觉主体承接讲解`,
        });
      }

      // Check consecutive multi-beat visual stagnation (continuous unchanged main stage across >= 3 beats or >= 2 beats spanning >= 6.5s)
      if (beatProbes.length >= 2) {
        let runStart = 0;
        for (let bIdx = 1; bIdx <= beatProbes.length; bIdx++) {
          const same = bIdx < beatProbes.length && beatProbes[bIdx].sig && beatProbes[bIdx].sig === beatProbes[runStart].sig;
          if (!same) {
            const run = beatProbes.slice(runStart, bIdx);
            const runDur = run.reduce((acc, x) => acc + x.dur, 0);
            if (run.length >= 3 || (run.length >= 2 && runDur >= 6.5)) {
              violations.push({
                type: 'beat_visual_stagnation_violations',
                scene_id: seg.scene_id,
                stagnant_beats: run.map(x => x.beat_id),
                stagnant_count: run.length,
                stagnant_sec: Number(runDur.toFixed(2)),
                reason: `场景 ${seg.scene_id} 连续 ${run.length} 句（${run.map(x => x.beat_id).join(' → ')}，共 ${runDur.toFixed(1)}s）主舞台无实质画面变化，请为每句设计明确视觉承接`,
              });
            }
            runStart = bIdx;
          }
        }
      }
    }

    const finEv = await cdp.send('Runtime.evaluate', {
      expression: '({ audit: typeof window.finalizeAudit === "function" ? window.finalizeAudit() : null, stepOob: window.__STEP_OOB_LOG__ || [] })',
      returnByValue: true,
    });
    const processAudit = finEv.result?.value?.audit || null;
    for (const v of (finEv.result?.value?.stepOob || [])) {
      const k = `${v.scene_id}|${v.requested_step}`;
      if (!seenOobKeys.has(k)) {
        seenOobKeys.add(k);
        violations.push({ type: 'step_index_out_of_bounds_violations', ...v });
      }
    }
    if (processAudit) {
      const hardGroups = [
        'dom_overflow_violations',
        'mobile_font_size_violations',
        'double_headline_violations',
        'decorative_english_violations',
        'opacity_lightup_violations',
        'static_ppt_grid_violations',
        'opening_spoiler_dump_violations',
        'scene_liveness_violations',
        'text_actor_overlap_violations',
        'floating_walk_violations',
      ];
      for (const grp of hardGroups) {
        for (const item of (processAudit[grp] || [])) {
          violations.push({ type: grp, ...item });
        }
      }
    }

    // Snapshot midpoint of any magic_move bridge + audit Magic Move 2.0 anchor substance & trajectory variety
    const magicTrajectories = [];
    for (const br of (info.bridges || [])) {
      if ((br.spec?.type || '').includes('magic')) {
        const midT = ((br.startFrame + br.endFrame) / 2) / fps;
        const brEv = await cdp.send('Runtime.evaluate', {
          expression: `(() => {
            window.__LAST_BRIDGE_TELEMETRY__ = null;
            window.__PREVIEW_API__.seekTo(${midT.toFixed(4)});
            return window.__LAST_BRIDGE_TELEMETRY__ || null;
          })()`,
          returnByValue: true,
        });
        await new Promise(r => setTimeout(r, 40));
        const brTel = brEv.result?.value || null;
        if (brTel) {
          const pairs = Array.isArray(brTel.pairs) ? brTel.pairs : [];
          if (pairs.length === 0) {
            violations.push({
              type: 'magic_move_quality_violations',
              scene_id: `${br.from_scene_id}->${br.to_scene_id}`,
              reason: `声明了 magic_move（${br.from_scene_id} → ${br.to_scene_id}），但前后场未配对到任何可见 [data-magic] 共享元素`,
            });
          } else {
            const hasSubstantive = pairs.some(p => Math.max(p.areaA || 0, p.areaB || 0) >= 36000 && !/(?:→|->)/.test(`${p.textA || ''} ${p.textB || ''}`));
            if (!hasSubstantive) {
              const p0 = pairs[0];
              violations.push({
                type: 'magic_move_quality_violations',
                scene_id: `${br.from_scene_id}->${br.to_scene_id}`,
                magic_key: p0.key,
                area_a: p0.areaA,
                area_b: p0.areaB,
                text_a: p0.textA,
                text_b: p0.textB,
                reason: `Magic Move（${br.from_scene_id} → ${br.to_scene_id}）仅传递角落小字胶囊（key=${p0.key}, ${p0.wA}x${p0.hA} -> ${p0.wB}x${p0.hB}, "${p0.textA}"），禁止用小标签敷衍神奇移动，请共享真实主体图形或改用其他转场`,
              });
            }
            const p0 = pairs[0];
            magicTrajectories.push({
              bridge: `${br.from_scene_id}->${br.to_scene_id}`,
              traj: `${p0.quadA}->${p0.quadB}`,
            });
          }
        }
        const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
        const fpath = path.join(absOut, `bridge_${br.from_scene_id}_to_${br.to_scene_id}.jpg`);
        fs.writeFileSync(fpath, Buffer.from(shot.data, 'base64'));
        snapshots.push({ scene_id: `bridge:${br.from_scene_id}->${br.to_scene_id}`, t: Number(midT.toFixed(2)), file: fpath });
      }
    }
    if (magicTrajectories.length >= 3) {
      let run = 1;
      for (let i = 1; i < magicTrajectories.length; i++) {
        if (magicTrajectories[i].traj === magicTrajectories[i - 1].traj) {
          run++;
          if (run === 3) {
            violations.push({
              type: 'magic_move_quality_violations',
              scene_id: magicTrajectories.slice(i - 2, i + 1).map(x => x.bridge).join(', '),
              trajectory: magicTrajectories[i].traj,
              reason: `连续 3 组 Magic Move 复用完全相同的飞行轨迹（${magicTrajectories[i].traj}），请改用差异化主体承接或切换转场类型`,
            });
          }
        } else {
          run = 1;
        }
      }
    }

    const report = {
      ok: violations.length === 0,
      preview: absPreview,
      scenes_checked: info.segments.length,
      violation_count: violations.length,
      violations,
      snapshots,
      contact_sheets: contactSheets,
    };
    const repPath = path.join(absOut, 'preview_audit.json');
    fs.writeFileSync(repPath, JSON.stringify(report, null, 2), 'utf8');
    console.log(JSON.stringify(report, null, 2));
    try { await cdp.send('Browser.close'); } catch {}
    process.exitCode = report.ok ? 0 : 1;
  } finally {
    if (cdp) cdp.close();
    try { proc.kill('SIGKILL'); } catch {}
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
