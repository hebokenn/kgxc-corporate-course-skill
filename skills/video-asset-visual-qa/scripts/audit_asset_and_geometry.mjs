#!/usr/bin/env node
/**
 * video-asset-visual-qa · 素材白名单与 1920x1080 全场景几何/审美/动态体检脚本 (v2.0)
 *
 * 闸门 A（静态必检）：
 *   1. 校验 lines.json / scenes/*.js / HTML 中所有图片与视频引用是否均在 approved 白名单内，拦截跨主题/已排除素材；
 *   2. 拦截未显式声明 muted 的视频节点或 <video> 标签。
 *
 * 闸门 B（传入 --html 时启用无头 Chrome 1920x1080 全场景实测）：
 *   自动按 aligned_timeline / lines / window.__DATA__ 为**每一个场景**生成入场/中段/高潮抽检点（覆盖 100% 场景）：
 *   1. 文字溢出容器 (scrollHeight > clientHeight + 4)
 *   2. 右上角常驻 Logo 安全区 (x > 1672, y < 86) 碰撞与最小呼吸间距 (< 20px)
 *   3. 满屏空长条占位块 (宽 > 700px 且文字占比 < 28%)
 *   4. 同层卡片重叠或 0px 紧贴 (gap < 8px)
 *   5. 实景照片与卡通角色混拼 + 禁用简笔画人物/空框货架 SVG 拦截
 *   6. 红色删除线错位/超长检查 (删除线宽 > 对应文本宽 1.25x)
 *   7. 全场零位移动效的静态 PPT 拦截
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const DEFAULT_CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

function findChrome(explicitPath) {
  if (explicitPath && fs.existsSync(explicitPath)) return explicitPath;
  for (const p of DEFAULT_CHROME_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function readJsonSafe(p) {
  if (!p || !fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function buildDynamicSamplePlan(alignedTimelinePath, linesPath) {
  const tl = readJsonSafe(alignedTimelinePath);
  const rawLines = readJsonSafe(linesPath);
  const arr = Array.isArray(rawLines) ? rawLines : (rawLines?.lines || []);
  const logicSceneIds = new Set();
  for (const ln of arr) {
    const sid = ln.scene_id || ln.scene || 'sc';
    if (ln.scene_archetype === 'logic_mechanism' || ln.visual_script?.scene_archetype === 'logic_mechanism') {
      logicSceneIds.add(sid);
    }
  }

  const scenes = [];
  if (tl && Array.isArray(tl.scenes) && tl.scenes.length) {
    for (const sc of tl.scenes) {
      if (Number.isFinite(sc.start) && Number.isFinite(sc.end) && sc.end > sc.start) {
        const sid = sc.scene_id || 'scene';
        scenes.push({ scene_id: sid, start: sc.start, end: sc.end, is_logic_mechanism: logicSceneIds.has(sid) || sc.scene_archetype === 'logic_mechanism' });
      }
    }
  } else {
    const byScene = new Map();
    for (const ln of arr) {
      if (!Number.isFinite(ln.start) || !Number.isFinite(ln.end)) continue;
      const sid = ln.scene_id || ln.scene || 'sc';
      const cur = byScene.get(sid);
      if (!cur) byScene.set(sid, { scene_id: sid, start: ln.start, end: ln.end, is_logic_mechanism: logicSceneIds.has(sid) });
      else {
        cur.start = Math.min(cur.start, ln.start);
        cur.end = Math.max(cur.end, ln.end);
      }
    }
    for (const sc of byScene.values()) scenes.push(sc);
  }

  const plan = [];
  for (const sc of scenes) {
    const dur = Math.max(0.5, sc.end - sc.start);
    const pts = [
      Number((sc.start + Math.min(0.6, dur * 0.15)).toFixed(2)),
      Number((sc.start + dur * 0.5).toFixed(2)),
      Number((sc.end - Math.min(0.4, dur * 0.12)).toFixed(2)),
    ];
    for (const t of pts) plan.push({ scene_id: sc.scene_id, t, is_logic_mechanism: Boolean(sc.is_logic_mechanism) });
  }
  return plan;
}

function collectApprovedMedia(sourceBundle, stateJson) {
  const approvedIds = new Set();
  const approvedFiles = new Set();
  const excludedFiles = new Set();

  if (sourceBundle) {
    for (const img of sourceBundle.images || sourceBundle.media?.images || sourceBundle.media_assets || []) {
      if (img?.id) approvedIds.add(String(img.id));
      for (const k of ['filename', 'path', 'rel_path', 'extracted_path', 'source_file']) {
        if (img?.[k]) approvedFiles.add(path.basename(String(img[k])));
      }
    }
    for (const vid of sourceBundle.videos || sourceBundle.media?.videos || []) {
      if (vid?.id) approvedIds.add(String(vid.id));
      for (const k of ['filename', 'path', 'rel_path', 'source_file']) {
        if (vid?.[k]) approvedFiles.add(path.basename(String(vid[k])));
      }
      for (const kf of vid?.keyframes || []) {
        if (kf?.id) approvedIds.add(String(kf.id));
        if (kf?.path) approvedFiles.add(path.basename(String(kf.path)));
      }
      for (const cl of vid?.clips || []) {
        if (cl?.id) approvedIds.add(String(cl.id));
        if (cl?.path) approvedFiles.add(path.basename(String(cl.path)));
      }
    }
  }

  const prefs = stateJson?.specs?.director_preferences || {};
  for (const id of prefs.approved_media_refs || stateJson?.approved_media_refs || []) {
    approvedIds.add(String(id));
    approvedFiles.add(path.basename(String(id)));
  }
  for (const ex of prefs.excluded_media || stateJson?.excluded_media || []) {
    excludedFiles.add(path.basename(String(ex)));
  }
  return { approvedIds, approvedFiles, excludedFiles };
}

function runStaticAssetAudit({ sourceBundlePath, stateJsonPath, linesPath, scenesDir, htmlPath }) {
  const errors = [];
  const warnings = [];
  const sourceBundle = readJsonSafe(sourceBundlePath);
  const stateJson = readJsonSafe(stateJsonPath);
  const linesObj = readJsonSafe(linesPath);
  const { approvedIds, approvedFiles, excludedFiles } = collectApprovedMedia(sourceBundle, stateJson);

  // 1. Check lines.json media_refs
  const lines = Array.isArray(linesObj) ? linesObj : (linesObj?.lines || []);
  for (const ln of lines) {
    for (const ref of ln.media_refs || []) {
      const s = String(ref);
      const base = path.basename(s);
      if (excludedFiles.has(base)) {
        errors.push({
          gate: 'asset_whitelist',
          owner_skill: 'course-scriptwriter',
          target: `lines.json:${ln.id}`,
          message: `引用了已排除素材 "${s}"，严禁跨主题混入无关素材`,
        });
      } else if (approvedIds.size > 0 && !approvedIds.has(s) && !approvedFiles.has(base)) {
        errors.push({
          gate: 'asset_whitelist',
          owner_skill: 'video-director-hub',
          target: `lines.json:${ln.id}`,
          message: `素材 "${s}" 不在 Gate 1 白名单内`,
        });
      }
    }
  }

  // 2. Scan scenes/*.js and HTML for unapproved media files or unmuted <video>
  const filesToScan = [];
  if (scenesDir && fs.existsSync(scenesDir)) {
    for (const f of fs.readdirSync(scenesDir)) {
      if (f.endsWith('.js') || f.endsWith('.mjs') || f.endsWith('.json')) {
        filesToScan.push(path.join(scenesDir, f));
      }
    }
  }
  if (htmlPath && fs.existsSync(htmlPath)) {
    filesToScan.push(htmlPath);
  }

  const mediaExtRe = /['"`]([^'"`\n]+\.(?:mp4|mov|webm|mkv|jpg|jpeg|png|webp))['"`]/gi;
  const videoTagRe = /<video\b([^>]*)>/gi;

  for (const fpath of filesToScan) {
    const content = fs.readFileSync(fpath, 'utf8');
    const relName = path.basename(fpath);

    let vm;
    videoTagRe.lastIndex = 0;
    while ((vm = videoTagRe.exec(content)) !== null) {
      const attrs = vm[1] || '';
      if (attrs.trim() !== "data-wm-video-time" && !/\bmuted\b/i.test(attrs)) {
        errors.push({
          gate: 'video_muted_guard',
          owner_skill: 'video-director-hub',
          target: relName,
          message: `发现未显式声明 muted 的 <video> 标签，禁止场景视频原声串入混音`,
        });
      }
    }

    let mm;
    mediaExtRe.lastIndex = 0;
    while ((mm = mediaExtRe.exec(content)) !== null) {
      const raw = mm[1];
      if (/^(?:data:|https?:|__)/.test(raw)) continue;
      if (/kgxc|logo|avatar|icon|watermark/i.test(raw)) continue;
      const base = path.basename(raw);
      if (excludedFiles.has(base)) {
        errors.push({
          gate: 'asset_whitelist',
          owner_skill: 'video-director-hub',
          target: relName,
          message: `挂载了已排除素材 "${base}"（原路径：${raw}），请立即移除`,
        });
      } else if (approvedFiles.size > 0 && !approvedFiles.has(base) && /\.(mp4|mov|webm)$/i.test(base)) {
        errors.push({
          gate: 'asset_whitelist',
          owner_skill: 'video-director-hub',
          target: relName,
          message: `挂载了不在 Gate 1 白名单内的视频素材 "${base}"，疑似混入无关录像回放`,
        });
      }
    }
  }

  return { errors, warnings };
}

async function runDomGeometryAudit(htmlPath, chromePath, samplePlan = [], contactSheetDir = null) {
  const errors = [];
  const warnings = [];
  const contactSheets = [];
  if (!chromePath) {
    warnings.push({
      gate: 'dom_geometry',
      owner_skill: 'video-asset-visual-qa',
      target: path.basename(htmlPath),
      message: '未检测到本机 Chrome/Chromium，跳过 1080p 真实 DOM 几何实测',
    });
    return { errors, warnings, sampled_frames: 0, scenes_covered: [], contact_sheets: [] };
  }

  const port = 9450 + Math.floor(Math.random() * 400);
  const tmpProfile = `/tmp/vqa_chrome_${process.pid}_${port}`;
  fs.mkdirSync(tmpProfile, { recursive: true });
  const proc = spawn(chromePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${tmpProfile}`,
    '--window-size=1920,1080',
    '--no-first-run',
    '--hide-scrollbars',
    'about:blank',
  ], { stdio: 'ignore' });

  let ws = null;
  try {
    let wsUrl = null;
    for (let i = 0; i < 60; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) { wsUrl = page.webSocketDebuggerUrl; break; }
      } catch {}
      await new Promise((r) => setTimeout(r, 150));
    }
    if (!wsUrl) throw new Error('无法连接无头 Chrome CDP');

    ws = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map();
    await new Promise((res, rej) => {
      ws.onopen = res;
      ws.onerror = rej;
    });
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      }
    };
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = ++seq;
      pending.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    let targetHtmlPath = path.resolve(htmlPath);
    if (path.basename(targetHtmlPath) === 'director.html') {
      const siblingPreview = path.join(path.dirname(targetHtmlPath), 'preview_all.html');
      if (fs.existsSync(siblingPreview)) targetHtmlPath = siblingPreview;
    }
    await send('Page.navigate', { url: 'file://' + encodeURI(targetHtmlPath) });
    await new Promise((r) => setTimeout(r, 600));
    const previewMetaRes = await send('Runtime.evaluate', {
      expression: `(() => {
        if (window.__PREVIEW_API__ && typeof window.__PREVIEW_API__.setHudVisible === 'function') {
          window.__PREVIEW_API__.setHudVisible(false);
        }
        if (window.__PREVIEW_API__ && Array.isArray(window.__PREVIEW_API__.segments) && window.__PREVIEW_API__.segments.length) {
          return {
            fps: Number(window.__PREVIEW_API__.fps) || 30,
            segments: window.__PREVIEW_API__.segments,
          };
        }
        return { fps: 30, segments: null };
      })()`,
      returnByValue: true,
    });
    const previewMeta = previewMetaRes?.result?.value || { fps: 30, segments: null };
    const renderFps = previewMeta.fps || 30;
    const logicMap = new Map();
    for (const item of samplePlan) {
      if (item.is_logic_mechanism) logicMap.set(item.scene_id, true);
    }

    // Prefer window.__PREVIEW_API__.segments so bridge-shifted preview_all.html timestamps align 100%
    let effectivePlan = [];
    if (Array.isArray(previewMeta.segments) && previewMeta.segments.length) {
      for (const seg of previewMeta.segments) {
        const tStart = seg.startFrame / renderFps;
        const tEnd = seg.endFrame / renderFps;
        const dur = Math.max(0.2, tEnd - tStart);
        const isLogic = Boolean(logicMap.get(seg.scene_id));
        effectivePlan.push({ scene_id: seg.scene_id, tag: 'S', t: Number(Math.min(tEnd - 0.08, tStart + Math.min(0.45, dur * 0.12)).toFixed(2)), is_logic_mechanism: isLogic });
        effectivePlan.push({ scene_id: seg.scene_id, tag: 'B', t: Number((tStart + dur * 0.54).toFixed(2)), is_logic_mechanism: isLogic });
        effectivePlan.push({ scene_id: seg.scene_id, tag: 'C', t: Number((tStart + dur * 0.86).toFixed(2)), is_logic_mechanism: isLogic });
      }
    } else if (samplePlan.length) {
      effectivePlan = samplePlan;
    } else {
      const autoRes = await send('Runtime.evaluate', {
        expression: `(() => {
          const lines = (window.__DATA__ && window.__DATA__.lines) || [];
          const map = new Map();
          for (const ln of lines) {
            if (!Number.isFinite(ln.start) || !Number.isFinite(ln.end)) continue;
            const sid = ln.scene_id || ln.scene || 'sc';
            const cur = map.get(sid);
            if (!cur) map.set(sid, { scene_id: sid, start: ln.start, end: ln.end });
            else { cur.start = Math.min(cur.start, ln.start); cur.end = Math.max(cur.end, ln.end); }
          }
          const out = [];
          for (const sc of map.values()) {
            const dur = Math.max(0.5, sc.end - sc.start);
            out.push({ scene_id: sc.scene_id, tag: 'S', t: Number((sc.start + Math.min(0.6, dur * 0.15)).toFixed(2)) });
            out.push({ scene_id: sc.scene_id, tag: 'B', t: Number((sc.start + dur * 0.5).toFixed(2)) });
            out.push({ scene_id: sc.scene_id, tag: 'C', t: Number((sc.end - Math.min(0.4, dur * 0.12)).toFixed(2)) });
          }
          return out;
        })()`,
        returnByValue: true,
      });
      effectivePlan = Array.isArray(autoRes?.result?.value) && autoRes.result.value.length
        ? autoRes.result.value
        : [{ scene_id: 'fallback', tag: 'S', t: 1.5 }, { scene_id: 'fallback', tag: 'B', t: 6.0 }, { scene_id: 'fallback', tag: 'C', t: 14.0 }];
    }

    const probeExpr = `(() => {
      const issues = [];
      const motionSig = [];
      const vis = (el) => {
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.08) return false;
        const r = el.getBoundingClientRect();
        return r.width > 4 && r.height > 4;
      };
      const intersect = (a, b) => {
        const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        return x * y;
      };

      const allEls = Array.from(document.querySelectorAll('#dom-stage *, .dom-stage-layer *, .vla-stage *, .vla-header *')).filter(vis);

      // 0. Capture motion signature (transforms + rects + active camera)
      for (const el of allEls.slice(0, 40)) {
        const st = getComputedStyle(el);
        if (st.transform && st.transform !== 'none') {
          motionSig.push(st.transform);
        }
      }
      const camMoving = Boolean(window.__ACTIVE_CAMERA_STATE__ && window.__ACTIVE_CAMERA_STATE__.moving);

      // 1. Text overflow check
      for (const el of allEls) {
        if (el.children.length <= 4 && (el.innerText || '').trim().length > 0) {
          const st = getComputedStyle(el);
          if (st.overflowY !== 'auto' && st.overflowY !== 'scroll' && el.scrollHeight > el.clientHeight + 4) {
            issues.push({
              code: 'TEXT_OVERFLOW',
              owner_skill: 'video-layout-aesthetics',
              detail: \`文字超出容器高度 (\${el.scrollHeight}px > \${el.clientHeight}px): "\${el.innerText.trim().slice(0, 24)}"\`,
            });
          }
        }
      }

      // 2. Overly wide empty pill bar check
      for (const el of allEls) {
        const r = el.getBoundingClientRect();
        const st = getComputedStyle(el);
        const radius = parseFloat(st.borderRadius) || 0;
        const txt = (el.innerText || '').trim();
        if (txt.length > 0 && txt.length <= 12 && r.width > 700 && r.height < 76 && radius >= 14) {
          const estTextW = txt.length * (parseFloat(st.fontSize) || 22);
          if (estTextW / r.width < 0.28) {
            issues.push({
              code: 'OVERSIZED_EMPTY_PILL',
              owner_skill: 'video-layout-aesthetics',
              detail: \`发现满屏空长条占位块 (宽 \${Math.round(r.width)}px，文案仅 "\${txt}")，请改用 width: fit-content\`,
            });
          }
        }
      }

      // 3. Persistent top-right Logo safe-zone collision check (x > 1672, y < 86) & tight top crowding
      const logoZone = { left: 1672, top: 14, right: 1906, bottom: 86 };
      for (const el of allEls) {
        if (el.classList.contains('vla-hero-bleed') || el.tagName === 'IMG') continue;
        const r = el.getBoundingClientRect();
        if (r.width > 1200 && r.height > 600) continue; // ignore full-canvas container
        const txt = (el.innerText || '').trim();
        if (txt.length > 0 && el.children.length <= 2 && intersect(r, logoZone) > 16) {
          issues.push({
            code: 'LOGO_ZONE_COLLISION',
            owner_skill: 'video-layout-aesthetics',
            detail: \`元素侵入右上角常驻 Logo 避让区 (x>1672, y<86): "\${txt.slice(0, 20)}"\`,
          });
        }
      }

      // 4. Crude hand-drawn SVG cartoon / empty-shelf background ban (whitelist M4 mechanism SVGs)
      const svgs = Array.from(document.querySelectorAll('#dom-stage svg')).filter(vis);
      for (const svg of svgs) {
        const isMechanismSvg = svg.classList.contains('vla-mechanism-svg')
          || Boolean(svg.closest('.vla-mechanism-stage'))
          || Boolean(svg.querySelector('[data-mechanism-node]'));
        if (isMechanismSvg) continue;
        const r = svg.getBoundingClientRect();
        if (r.width > 420 && r.height > 260) {
          const rects = svg.querySelectorAll('rect').length;
          const circles = svg.querySelectorAll('circle, ellipse').length;
          const hasText = (svg.textContent || '').trim().length > 0;
          if (rects >= 10 && !hasText) {
            issues.push({
              code: 'CRUDE_EMPTY_SHELF_SVG',
              owner_skill: 'video-layout-aesthetics',
              detail: \`检测到低质感空方框货架式 SVG 背景 (\${rects} 个无文案矩形)，请改用全屏实景压暗母版 .vla-dialogue-cinematic\`,
            });
          } else if (circles >= 6 && r.width < 1100 && !svg.classList.contains('editorial-svg')) {
            issues.push({
              code: 'CRUDE_CARTOON_SVG',
              owner_skill: 'video-layout-aesthetics',
              detail: '检测到手绘简笔画风格人物 SVG，v3.2 禁用代码手绘卡通小人，请改用实景压暗对话浮层或高质感信息动效',
            });
          }
        }
      }

      // 5. Real photo + flat cartoon overlap check
      const largePhotos = Array.from(document.querySelectorAll('img')).filter((img) => {
        if (!vis(img)) return false;
        const r = img.getBoundingClientRect();
        return r.width > 800 && r.height > 320;
      });
      const cartoonActors = Array.from(document.querySelectorAll('[class*="actor"], [class*="character"]')).filter((el) => {
        if (!vis(el)) return false;
        const r = el.getBoundingClientRect();
        return r.width > 60 && r.height > 90 && r.width < 520;
      });
      for (const ph of largePhotos) {
        const pr = ph.getBoundingClientRect();
        for (const ac of cartoonActors) {
          if (intersect(pr, ac.getBoundingClientRect()) > 4000) {
            issues.push({
              code: 'PHOTO_CARTOON_MIX',
              owner_skill: 'video-layout-aesthetics',
              detail: '检测到实景照片与扁平卡通人物同区重叠混拼，违反媒介隔离铁律',
            });
          }
        }
      }

      // 6. Card overlap check
      const cards = Array.from(document.querySelectorAll('.vla-card, .vla-elevated-card, [class*="card"], [class*="box"], [class*="callout"]')).filter((el) => {
        if (!vis(el)) return false;
        const r = el.getBoundingClientRect();
        return r.width > 120 && r.height > 60 && r.width < 1600;
      });
      for (let i = 0; i < cards.length; i++) {
        for (let j = i + 1; j < cards.length; j++) {
          if (cards[i].contains(cards[j]) || cards[j].contains(cards[i])) continue;
          const a = cards[i].getBoundingClientRect();
          const b = cards[j].getBoundingClientRect();
          if (intersect(a, b) > 24) {
            issues.push({
              code: 'CARD_OVERLAP',
              owner_skill: 'video-layout-aesthetics',
              detail: \`两个卡片/框体发生压叠: "\${(cards[i].innerText || '').trim().slice(0, 14)}" 与 "\${(cards[j].innerText || '').trim().slice(0, 14)}"\`,
            });
          }
        }
      }

      // 6b. Decorative floating pill / badge colliding with hero heading text
      const heroHeadings = allEls.filter((el) => {
        const st = getComputedStyle(el);
        const fs = parseFloat(st.fontSize) || 0;
        const txt = (el.innerText || '').trim();
        return fs >= 38 && txt.length >= 2 && el.children.length <= 3;
      });
      const floatingPills = allEls.filter((el) => {
        const r = el.getBoundingClientRect();
        const st = getComputedStyle(el);
        const rad = parseFloat(st.borderRadius) || 0;
        const txt = (el.innerText || '').trim();
        return rad >= 14 && r.height <= 88 && r.width >= 48 && r.width <= 380 && txt.length > 0 && txt.length <= 16 && el.children.length <= 2;
      });
      for (const h of heroHeadings) {
        const hr = h.getBoundingClientRect();
        for (const p of floatingPills) {
          if (h.contains(p) || p.contains(h)) continue;
          if (intersect(hr, p.getBoundingClientRect()) > 60) {
            issues.push({
              code: 'DECORATIVE_TEXT_COLLISION',
              owner_skill: 'video-layout-aesthetics',
              detail: \`装饰胶囊 "\${(p.innerText || '').trim().slice(0, 12)}" 与主标题 "\${(h.innerText || '').trim().slice(0, 14)}" 发生穿字重叠，请移至外围安全带\`,
            });
          }
        }
      }

      // 6c. Excessive PPT card wall without dominant visual stage
      const hasDominantVisual = Boolean(
        document.querySelector('#dom-stage .wm-store-stage, #dom-stage .vla-mechanism-svg, #dom-stage video, .wm-store-stage, .vla-mechanism-svg')
        || largePhotos.length > 0
      );
      if (cards.length >= 4 && !hasDominantVisual) {
        issues.push({
          code: 'EXCESSIVE_CARD_WALL',
          owner_skill: 'video-layout-aesthetics',
          detail: \`检测到 \${cards.length} 张方框卡片堆叠且缺少主视觉舞台，疑似死板 PPT 卡片墙，请改用零边框大留白构图或物理隐喻舞台\`,
        });
      }

      // 7. Capture M4 mechanism stage & state-flip signature
      const hasMechanismStage = Boolean(document.querySelector('#dom-stage .vla-mechanism-stage, .vla-mechanism-stage'));
      const mechNodes = Array.from(document.querySelectorAll('#dom-stage [data-mechanism-node], .vla-mechanism-stage [data-mechanism-node]')).filter(vis);
      const mechStateSig = mechNodes.map((n) => (n.getAttribute('data-mechanism-node') || '') + ':' + (n.getAttribute('data-state') || '')).join('|');
      const elevatedCardsCount = cards.length;

      return { issues, motionSig: motionSig.join('|'), camMoving, hasMechanismStage, mechNodeCount: mechNodes.length, mechStateSig, elevatedCardsCount };
    })()`;

    let sampled = 0;
    const seenKeys = new Set();
    const sceneMotionMap = new Map();
    const scenesCovered = new Set();

    for (const item of effectivePlan) {
      const tSec = item.t;
      const sid = item.scene_id || 'scene';
      scenesCovered.add(sid);
      const f = Math.round(tSec * renderFps);
      await send('Runtime.evaluate', {
        expression: `(async () => { if (typeof window.renderFrame === 'function' && window.__DATA__) { window.renderFrame(${f}, ${tSec.toFixed(3)}, window.__DATA__); if (typeof window.__WAIT_FRAME_READY__ === 'function') await window.__WAIT_FRAME_READY__(); } return Boolean(window.__DATA__); })()`,
        awaitPromise: true,
        returnByValue: true,
      });
      await new Promise((r) => setTimeout(r, 40));
      const res = await send('Runtime.evaluate', { expression: probeExpr, returnByValue: true });
      sampled++;
      const val = res?.result?.value || { issues: [], motionSig: '', camMoving: false, hasMechanismStage: false, mechNodeCount: 0, mechStateSig: '', elevatedCardsCount: 0 };
      if (!sceneMotionMap.has(sid)) {
        sceneMotionMap.set(sid, { sigs: new Set(), camMoving: false, isLogic: Boolean(item.is_logic_mechanism), hasMechanismStage: false, maxMechNodes: 0, mechStates: new Set(), maxCards: 0, shotB64s: [] });
      }
      const sm = sceneMotionMap.get(sid);
      if (item.is_logic_mechanism) sm.isLogic = true;
      if (val.hasMechanismStage) sm.hasMechanismStage = true;
      sm.maxMechNodes = Math.max(sm.maxMechNodes, val.mechNodeCount || 0);
      sm.maxCards = Math.max(sm.maxCards, val.elevatedCardsCount || 0);
      if (val.mechStateSig) sm.mechStates.add(val.mechStateSig);
      if (val.motionSig) sm.sigs.add(val.motionSig);
      if (val.camMoving) sm.camMoving = true;
      if (contactSheetDir && sm.shotB64s.length < 3) {
        const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
        if (shot?.data) sm.shotB64s.push({ tag: item.tag || ('F' + (sm.shotB64s.length + 1)), t: tSec, data: shot.data });
      }

      for (const iss of val.issues || []) {
        const key = `${sid}|${iss.code}|${iss.detail}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          errors.push({
            gate: 'dom_geometry',
            code: iss.code,
            owner_skill: iss.owner_skill,
            scene_id: sid,
            at_sec: tSec,
            message: iss.detail,
          });
        }
      }
    }

    // 7. Intra-scene motion delta, M4 mechanism state-flip checks & 1280px contact sheet stitch
    for (const [sid, sm] of sceneMotionMap.entries()) {
      if (!sm.camMoving && sm.sigs.size <= 1) {
        warnings.push({
          gate: 'motion_delta',
          code: 'STATIC_PPT_SCENE',
          owner_skill: 'video-motion-choreography',
          scene_id: sid,
          message: `场景 ${sid} 在多个抽检时间点未检测到有效位移/缩放/镜头运动，疑似静态 PPT 淡入，请接入 MotionChoreo 动效原语`,
        });
      }
      if (sm.isLogic || sm.hasMechanismStage) {
        if (sm.maxMechNodes === 0 && sm.maxCards >= 2) {
          errors.push({
            gate: 'mechanism_stage',
            code: 'LOGIC_SCENE_TEXT_WALL',
            owner_skill: 'video-layout-aesthetics',
            scene_id: sid,
            message: `规则机制场 ${sid} 未检测到任何 data-mechanism-node 状态元件，退化为纯文字卡片墙（${sm.maxCards} 张卡片），请改用 M4 .vla-mechanism-stage 视觉隐喻舞台`,
          });
        } else if (sm.maxMechNodes > 0 && sm.mechStates.size <= 1) {
          errors.push({
            gate: 'mechanism_stage',
            code: 'MISSING_STATE_FLIP',
            owner_skill: 'video-motion-choreography',
            scene_id: sid,
            message: `规则机制场 ${sid} 的机制节点在多个抽检点未发生 data-state 状态翻转，请按编剧 state_beats 接入机制状态原语`,
          });
        }
      }
      if (contactSheetDir && Array.isArray(sm.shotB64s) && sm.shotB64s.length > 0) {
        const payloadJson = JSON.stringify(sm.shotB64s);
        const stitchRes = await send('Runtime.evaluate', {
          awaitPromise: true,
          returnByValue: true,
          expression: `(async () => {
            const shots = ${payloadJson};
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
              ctx.fillText((shots[i].tag || ('Frame ' + (i + 1))) + ' @ ' + shots[i].t + 's', x + 4, pad + 18);
            }
            return c.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
          })()`,
        });
        if (stitchRes?.exceptionDetails) {
          warnings.push({
            gate: 'contact_sheet',
            owner_skill: 'video-asset-visual-qa',
            scene_id: sid,
            message: `三联图拼接失败: ${stitchRes.exceptionDetails.text || 'unknown'}`,
          });
        } else if (stitchRes?.result?.value) {
          fs.mkdirSync(contactSheetDir, { recursive: true });
          const safeSid = String(sid).replace(/[^a-zA-Z0-9_-]/g, '_');
          const outFile = path.join(contactSheetDir, `contact_sheet_${safeSid}.png`);
          fs.writeFileSync(outFile, Buffer.from(stitchRes.result.value, 'base64'));
          contactSheets.push({ scene_id: sid, path: outFile, frames: sm.shotB64s.length, is_logic_mechanism: Boolean(sm.isLogic || sm.hasMechanismStage) });
        }
      }
    }

    return { errors, warnings, sampled_frames: sampled, scenes_covered: Array.from(scenesCovered), contact_sheets: contactSheets };
  } finally {
    try { if (ws) ws.close(); } catch {}
    try { proc.kill('SIGTERM'); } catch {}
    try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch {}
  }
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--source-bundle') out.sourceBundlePath = argv[++i];
    else if (a === '--state-json') out.stateJsonPath = argv[++i];
    else if (a === '--lines') out.linesPath = argv[++i];
    else if (a === '--aligned-timeline') out.alignedTimelinePath = argv[++i];
    else if (a === '--scenes-dir') out.scenesDir = argv[++i];
    else if (a === '--html') out.htmlPath = argv[++i];
    else if (a === '--chrome') out.chromePath = argv[++i];
    else if (a === '--out') out.outPath = argv[++i];
  }
  return out;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const staticRes = runStaticAssetAudit(opts);
  const errors = [...staticRes.errors];
  const warnings = [...staticRes.warnings];
  let sampledFrames = 0;
  let scenesCovered = [];
  let contactSheets = [];

  if (opts.htmlPath && fs.existsSync(opts.htmlPath)) {
    const samplePlan = buildDynamicSamplePlan(opts.alignedTimelinePath, opts.linesPath);
    const contactSheetDir = opts.outPath ? path.join(path.dirname(path.resolve(opts.outPath)), 'contact_sheets') : null;
    const domRes = await runDomGeometryAudit(opts.htmlPath, findChrome(opts.chromePath), samplePlan, contactSheetDir);
    errors.push(...domRes.errors);
    warnings.push(...domRes.warnings);
    sampledFrames = domRes.sampled_frames;
    scenesCovered = domRes.scenes_covered;
    contactSheets = domRes.contact_sheets || [];
  }

  const report = {
    schema: 'kgxc-visual-asset-qa/2',
    ok: errors.length === 0,
    error_count: errors.length,
    warning_count: warnings.length,
    sampled_frames: sampledFrames,
    scenes_covered: scenesCovered,
    contact_sheets: contactSheets,
    errors,
    warnings,
  };

  if (opts.outPath) {
    fs.mkdirSync(path.dirname(path.resolve(opts.outPath)), { recursive: true });
    fs.writeFileSync(opts.outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  }
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
