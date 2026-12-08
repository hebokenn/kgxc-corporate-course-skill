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
  const out = { port: 9394 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--preview') out.preview = argv[++i];
    else if (a === '--out-dir') out.outDir = argv[++i];
    else if (a === '--port') out.port = parseInt(argv[++i], 10);
    else if (a === '--style') out.style = argv[++i];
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
        if (typeof window.initAudit === 'function') window.initAudit({ previewMode: true });
        return {
          fps: window.__PREVIEW_API__.fps,
          totalDur: window.__PREVIEW_API__.totalDur,
          segments: window.__PREVIEW_API__.segments,
          bridges: window.__PREVIEW_API__.bridges,
          lines: (window.__DATA__ && window.__DATA__.lines) || [],
          hasCover: typeof window.renderCover === 'function',
        };
      })()`,
      returnByValue: true,
    });
    const info = initEv.result.value;
    const fps = info.fps || 60;
    const violations = [];
    const snapshots = [];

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
        { tag: 'S', t: Math.min(tEnd - 0.08, tStart + Math.min(0.45, dur * 0.12)), saveShot: true },
        ...sceneBeats.map((ln, bi) => ({
          tag: `beat_${ln.id || bi}`,
          t: clampTime((Number(ln.start || tStart) + Number(ln.end || tEnd)) * 0.5, tStart + 0.05, tEnd - 0.05),
          saveShot: false,
        })),
        { tag: 'B', t: tStart + dur * 0.54, saveShot: true },
        { tag: 'C', t: tStart + dur * 0.86, saveShot: true },
      ].sort((a, b) => a.t - b.t);

      function clampTime(v, lo, hi) {
        return Math.max(lo, Math.min(hi, v));
      }

      for (const cp of checkpoints) {
        const res = await cdp.send('Runtime.evaluate', {
          expression: `(async () => {
            const fIdx = Math.max(0, Math.round(${cp.t.toFixed(4)} * ${fps}));
            window.renderFrame(fIdx, ${cp.t.toFixed(4)}, window.__DATA__, { skipAudit: false });
            if (typeof window.__WAIT_FRAME_READY__ === 'function') await window.__WAIT_FRAME_READY__();
            const domStage = document.getElementById('dom-stage');
            const chromeCanvas = document.getElementById('chrome-canvas');
            const bgInline = domStage ? domStage.style.background : '';
            const isStoreMode = domStage ? domStage.classList.contains('store-mode') : false;
            const chromeHidden = chromeCanvas ? getComputedStyle(chromeCanvas).display === 'none' : false;
            const coverLeaked = (bgInline === 'transparent' && !isStoreMode) || chromeHidden;
            return { coverLeaked, bgInline, chromeHidden };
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
        if (cp.saveShot) {
          const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
          const fname = `${String(idx + 1).padStart(2, '0')}_${seg.scene_id}_${cp.tag}.jpg`;
          const fpath = path.join(absOut, fname);
          fs.writeFileSync(fpath, Buffer.from(shot.data, 'base64'));
          snapshots.push({ scene_id: seg.scene_id, tag: cp.tag, t: Number(cp.t.toFixed(2)), file: fpath });
        }
      }
    }

    const finEv = await cdp.send('Runtime.evaluate', {
      expression: 'typeof window.finalizeAudit === "function" ? window.finalizeAudit() : null',
      returnByValue: true,
    });
    const processAudit = finEv.result?.value || null;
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

    // Snapshot midpoint of any magic_move bridge
    for (const br of (info.bridges || [])) {
      if ((br.spec?.type || '').includes('magic')) {
        const midT = ((br.startFrame + br.endFrame) / 2) / fps;
        await cdp.send('Runtime.evaluate', {
          expression: `window.__PREVIEW_API__.seekTo(${midT.toFixed(4)})`,
          returnByValue: true,
        });
        await new Promise(r => setTimeout(r, 40));
        const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
        const fpath = path.join(absOut, `bridge_${br.from_scene_id}_to_${br.to_scene_id}.jpg`);
        fs.writeFileSync(fpath, Buffer.from(shot.data, 'base64'));
        snapshots.push({ scene_id: `bridge:${br.from_scene_id}->${br.to_scene_id}`, t: Number(midT.toFixed(2)), file: fpath });
      }
    }

    const report = {
      ok: violations.length === 0,
      preview: absPreview,
      scenes_checked: info.segments.length,
      violation_count: violations.length,
      violations,
      snapshots,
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
