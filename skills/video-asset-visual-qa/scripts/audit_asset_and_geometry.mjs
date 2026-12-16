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

  // 3. Anti-PPT static audit on inlined scenes inside htmlPath (works even when watch_auto_qa passes only --html)
  const REAL_MOTION_PRIMITIVE_RE = /\b(?:anticipationScale|squashStretchStyle|arcTransformStyle|followThroughLag|matteRevealStyle|springCardStyle|elevatedSlideStyle|rackFocusStyle|kenBurnsStyle|spotlightLensStyle|splitFocusCompare|multiPointSpotlight|stepRelayTrack|heroRackFocus|pathFlowStyle|svgPathDrawStyle|endpointDotOpacity|flip3DStyle|tiltBalanceStyle|rippleBurstStyle|dominoChainStyle|orbitPositionStyle|highlightWipeStyle|outroClearStyle|activeFocusState|transitionIrisExpand|transitionMatchZoom|transitionShapeMorph|transitionColorWipe|transitionRackHandover|transitionSplitCurtain|transitionClockWipe|transitionFlipPage3D|transitionShutterBlinds|transitionWhipPan|transitionParallaxStack|transitionSharedAnchor|svgViewBoxLerp)\b|\bWM\.(?:focusDockStage|cameraRig|conveyorGate|balanceLedger|moneyPipe|relayTrack|stampVerdict|radarZones|stage3D|scrollytelling|curtainCompare|curtainWipe|flipCard|odometer|radialGauge|waterfallChart|trendChart|funnelFlow|uiWalkthrough|deviceShowcase|kineticHero|kineticMask|clipMaskExpand|horizontalScrollGallery|stickyFocus|cardStack|accordion|storeStage|mediaStage|nodeGraph|comparisonMatrix|impactStamp|metricRuler|editorialSplit|svgFlowLine|svgMorph|actor)\b/g;
  const HARD_CUT_DISPLAY_RE = /display\s*:\s*\$\{[^}]*(?:phase|in\d|step|case|stage|tab|page|idx)[^}]*\?[^}]*['"]none['"]/gi;
  const HARD_CUT_RETURN_RE = /\bif\s*\(\s*(?:phase|stage|step|caseIdx)\s*===?\s*\d+\s*\)\s*\{?\s*return\s+/gi;

  if (htmlPath && fs.existsSync(htmlPath)) {
    const htmlSrc = fs.readFileSync(htmlPath, 'utf8');
    const sceneBlockRe = /\/\* ---- Scene:\s*([^\s(]+)\s*\(([^)]+)\) ---- \*\/([\s\S]*?)(?=\/\* ---- Scene:|<\/script>)/g;
    let sb;
    while ((sb = sceneBlockRe.exec(htmlSrc)) !== null) {
      const sid = sb[1];
      const fname = sb[2];
      const code = sb[3] || '';
      const dispHits = (code.match(HARD_CUT_DISPLAY_RE) || []).length;
      const retHits = (code.match(HARD_CUT_RETURN_RE) || []).length;
      if (dispHits >= 2 || retHits >= 1) {
        errors.push({
          gate: 'anti_ppt_static',
          code: 'HARD_CUT_PPT_SWITCH',
          owner_skill: 'video-motion-choreography',
          scene_id: sid,
          target: fname,
          message: `检测到 ${dispHits} 处 display:none 整屏硬切 / ${retHits} 处 if(phase) 硬切 return，严禁 PPT 翻页写法，请改用 0.35s–0.6s 连续物理转场（位移/推拉/遮罩擦除/focusDockStage）`,
        });
      }
      const usedPrims = new Set(code.match(REAL_MOTION_PRIMITIVE_RE) || []);
      if (usedPrims.size < 1) {
        errors.push({
          gate: 'anti_ppt_static',
          code: 'MISSING_MOTION_PRIMITIVES',
          owner_skill: 'video-motion-choreography',
          scene_id: sid,
          target: fname,
          message: `场景 ${sid} 未调用任何真实动效/舞台原语，必须至少调用 1 个 MotionChoreo 迪士尼原语或 WM 物理动效舞台组件（reportCameraState/clamp01 不计入）`,
        });
      } else if (usedPrims.size === 1) {
        warnings.push({
          gate: 'anti_ppt_static',
          code: 'SINGLE_MOTION_PRIMITIVE',
          owner_skill: 'video-motion-choreography',
          scene_id: sid,
          target: fname,
          message: `场景 ${sid} 仅调用了 1 个动效原语（${Array.from(usedPrims).join(', ')}），复杂场景建议叠加 2 个以上原语增强节奏`,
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

    // Prefer window.__PREVIEW_API__.segments + explicit scene-declared window.__QA_BEATS__
    let effectivePlan = [];
    const sceneSamplingModes = new Map();
    if (Array.isArray(previewMeta.segments) && previewMeta.segments.length) {
      for (const seg of previewMeta.segments) {
        const tStart = seg.startFrame / renderFps;
        const tEnd = seg.endFrame / renderFps;
        const dur = Math.max(0.2, tEnd - tStart);
        const isLogic = Boolean(logicMap.get(seg.scene_id));

        // 1-frame warmup render so registerScene() populates window.__QA_BEATS__[scene_id]
        const warmT = Number(Math.min(tEnd - 0.05, tStart + Math.min(0.25, dur * 0.1)).toFixed(3));
        const warmF = Math.round(warmT * renderFps);
        const beatsRes = await send('Runtime.evaluate', {
          expression: `(async () => {
            if (typeof window.renderFrame === 'function' && window.__DATA__) {
              window.renderFrame(${warmF}, ${warmT}, window.__DATA__);
              if (typeof window.__WAIT_FRAME_READY__ === 'function') await window.__WAIT_FRAME_READY__();
            }
            const qb = window.__QA_BEATS__;
            if (!qb) return null;
            if (Array.isArray(qb)) return ${previewMeta.segments.length === 1 ? 'qb' : 'null'};
            if (typeof qb === 'object' && Array.isArray(qb[${JSON.stringify(seg.scene_id)}])) {
              return qb[${JSON.stringify(seg.scene_id)}];
            }
            return null;
          })()`,
          awaitPromise: true,
          returnByValue: true,
        });
        const rawBeats = beatsRes?.result?.value;
        const parsedBeats = [];
        if (Array.isArray(rawBeats) && rawBeats.length > 0) {
          for (let bi = 0; bi < Math.min(12, rawBeats.length); bi++) {
            const entry = rawBeats[bi];
            let tAbs = NaN;
            let tag = `B${bi + 1}`;
            if (typeof entry === 'number' && Number.isFinite(entry)) {
              tAbs = tStart + entry;
            } else if (entry && typeof entry === 'object') {
              tag = String(entry.tag || entry.label || entry.id || `B${bi + 1}`).trim();
              if (Number.isFinite(Number(entry.t))) tAbs = Number(entry.t);
              else if (Number.isFinite(Number(entry.sT))) tAbs = tStart + Number(entry.sT);
            }
            if (Number.isFinite(tAbs)) {
              const clamped = Number(Math.max(tStart + 0.04, Math.min(tEnd - 0.04, tAbs)).toFixed(2));
              parsedBeats.push({ scene_id: seg.scene_id, tag, t: clamped, explicitBeat: true, is_logic_mechanism: isLogic });
            }
          }
        }

        if (parsedBeats.length > 0) {
          sceneSamplingModes.set(seg.scene_id, 'explicit_qa_beats');
          for (const pb of parsedBeats) {
            effectivePlan.push(pb);
          }
          // Auto-inject 1-2 unannounced mid-progression frames into contact sheet & DOM audit (prevents cherry-picking end-states only)
          const sortedTs = parsedBeats.map((b) => b.t).sort((a, b) => a - b);
          const autoCandidates = [];
          if (dur >= 10) {
            const lastT = sortedTs[sortedTs.length - 1];
            const prevT = sortedTs.length >= 2 ? sortedTs[sortedTs.length - 2] : tStart;
            const lateMid = Number(((prevT + lastT) * 0.52).toFixed(2));
            if (sortedTs.every((bt) => Math.abs(bt - lateMid) >= 1.8)) {
              autoCandidates.push({ tag: 'AUTO-中段进程', t: lateMid });
            }
            const earlyMid = Number((tStart + dur * 0.34).toFixed(2));
            if (sortedTs.every((bt) => Math.abs(bt - earlyMid) >= 2.0) && autoCandidates.every((c) => Math.abs(c.t - earlyMid) >= 2.0)) {
              autoCandidates.push({ tag: 'AUTO-前中进程', t: earlyMid });
            }
          }
          for (const ac of autoCandidates.slice(0, 2)) {
            effectivePlan.push({ scene_id: seg.scene_id, tag: ac.tag, t: ac.t, is_logic_mechanism: isLogic, autoMidCheck: true });
          }
          // Independent mid-scene dynamic probe (decoupled from settled post-draw hold beats so reading pauses don't false-positive)
          if (dur >= 12) {
            const b1T = Number((tStart + dur * 0.50).toFixed(2));
            const b2T = Number(Math.min(tEnd - 1.0, b1T + Math.max(2.6, dur * 0.12)).toFixed(2));
            effectivePlan.push({ scene_id: seg.scene_id, tag: 'M1', t: b1T, is_logic_mechanism: isLogic, motionProbeOnly: true, motionProbeSlot: 'b1' });
            effectivePlan.push({ scene_id: seg.scene_id, tag: 'M2', t: b2T, is_logic_mechanism: isLogic, motionProbeOnly: true, motionProbeSlot: 'b2' });
          }
        } else {
          sceneSamplingModes.set(seg.scene_id, 'fallback_heuristic');
          effectivePlan.push({ scene_id: seg.scene_id, tag: 'S', t: Number(Math.min(tEnd - 0.08, tStart + Math.min(0.45, dur * 0.12)).toFixed(2)), is_logic_mechanism: isLogic });
          effectivePlan.push({ scene_id: seg.scene_id, tag: 'B', t: Number((tStart + dur * 0.50).toFixed(2)), is_logic_mechanism: isLogic, isMidAnchor: true });
          if (dur >= 12) {
            effectivePlan.push({ scene_id: seg.scene_id, tag: 'B2', t: Number(Math.min(tEnd - 1.0, tStart + dur * 0.50 + Math.max(2.6, dur * 0.12)).toFixed(2)), is_logic_mechanism: isLogic, motionProbeOnly: true });
          }
          effectivePlan.push({ scene_id: seg.scene_id, tag: 'C', t: Number((tStart + dur * 0.86).toFixed(2)), is_logic_mechanism: isLogic });
        }
      }
      // Auto-add actor dialogue midpoint probe per scene with non-narrator dialogue beats (catches silent/bubble-less WM.storeStage bugs)
      const dlgRes = await send('Runtime.evaluate', {
        expression: `(() => {
          const lns = (window.__DATA__ && window.__DATA__.lines) || [];
          const bySc = new Map();
          for (const ln of lns) {
            const spk = String(ln.speaker_id || ln.role || 'narrator').toLowerCase();
            if (!spk || spk === 'narrator' || spk === '旁白' || spk === '主讲') continue;
            const sid = ln.scene_id || ln.scene;
            if (!sid || bySc.has(sid)) continue;
            const s0 = Number(ln.speech_start ?? ln.start);
            const s1 = Number(ln.speech_end ?? ln.end);
            if (Number.isFinite(s0) && Number.isFinite(s1) && s1 > s0) {
              bySc.set(sid, { scene_id: sid, tag: 'DLG', t: Number(((s0 + s1) / 2).toFixed(2)), speaker_id: spk, expectDialogue: true, dialogueProbeOnly: true });
            }
          }
          return Array.from(bySc.values());
        })()`,
        returnByValue: true,
      });
      if (Array.isArray(dlgRes?.result?.value)) {
        for (const dp of dlgRes.result.value) {
          effectivePlan.push(dp);
        }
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
      const warnIssues = [];

      // 0. Capture full-DOM motion signature (fixes slice(0,40) truncation on complex SVG scenes)
      for (const el of allEls) {
        const st = getComputedStyle(el);
        if (st.transform && st.transform !== 'none') {
          motionSig.push(st.transform);
        } else if (st.strokeDashoffset && st.strokeDashoffset !== '0px') {
          motionSig.push('dash:' + st.strokeDashoffset);
        } else if (st.clipPath && st.clipPath !== 'none') {
          motionSig.push('clip:' + st.clipPath);
        }
      }
      const camMoving = Boolean(window.__ACTIVE_CAMERA_STATE__ && window.__ACTIVE_CAMERA_STATE__.moving);

      // 1. Text overflow check (hard error only on true clipping or >16px overflow; minor unclipped descent -> warning)
      for (const el of allEls) {
        if (el.closest('.wm-store-stage')) continue;
        if (el.children.length <= 4 && (el.innerText || '').trim().length > 0) {
          const st = getComputedStyle(el);
          const delta = el.scrollHeight - el.clientHeight;
          if (st.overflowY !== 'auto' && st.overflowY !== 'scroll' && delta > 4) {
            const isClipped = st.overflowY === 'hidden' || st.overflowY === 'clip' || st.overflow === 'hidden';
            if (isClipped || delta > 16) {
              issues.push({
                code: 'TEXT_OVERFLOW',
                owner_skill: 'video-layout-aesthetics',
                detail: \`文字超出容器高度 (\${el.scrollHeight}px > \${el.clientHeight}px, overflowY=\${st.overflowY}): "\${el.innerText.trim().slice(0, 24)}"\`,
              });
            } else {
              warnIssues.push({
                code: 'TEXT_OVERFLOW_MINOR',
                owner_skill: 'video-layout-aesthetics',
                detail: \`非裁切轻微行高余量 (+\${delta}px): "\${el.innerText.trim().slice(0, 24)}"\`,
              });
            }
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

      // 3. Persistent top-right Logo safe-zone collision check using actual text Range rects (avoids padding-box false positives)
      const logoZone = { left: 1672, top: 14, right: 1906, bottom: 86 };
      for (const el of allEls) {
        if (el.classList.contains('vla-hero-bleed') || el.tagName === 'IMG') continue;
        const r = el.getBoundingClientRect();
        if (r.width > 1200 && r.height > 600) continue; // ignore full-canvas container
        const txt = (el.innerText || '').trim();
        if (txt.length > 0 && el.children.length <= 2 && intersect(r, logoZone) > 16) {
          const range = document.createRange();
          range.selectNodeContents(el);
          const textRects = Array.from(range.getClientRects());
          if (textRects.some((tr) => intersect(tr, logoZone) > 16)) {
            issues.push({
              code: 'LOGO_ZONE_COLLISION',
              owner_skill: 'video-layout-aesthetics',
              detail: \`文字真实侵入右上角常驻 Logo 避让区 (x>1672, y<86): "\${txt.slice(0, 20)}"\`,
            });
          }
        }
      }

      // 3b. Decorative all-caps English eyebrow ban (e.g. "MORNING BRIEFING DRILL · 3 ACTIONS")
      const ALLOWED_EN_TERMS = /\\b(?:APPLE|APPLECARE|IPHONE|IPAD|MAC|MACBOOK|WATCH|AIRPODS|LIVE PHOTO|HDR|PRO|MAX|ULTRA|MINI|SOP|SKU|KPI|GMV|NPS|SMB|AI|WOW|YES|AND|STAGE|STEP|Q[1-4])\\b/i;
      for (const el of allEls) {
        if (el.closest('.wm-store-stage')) continue;
        if (el.children.length > 0) continue;
        const txt = (el.textContent || '').trim();
        if (txt.length >= 10 && txt.length <= 48 && !/[\\u4e00-\\u9fff]/.test(txt) && /^[A-Z0-9\\s·•\\-\\/&:|+]+$/.test(txt)) {
          if (!ALLOWED_EN_TERMS.test(txt) || txt.split(/\\s+/).length >= 3) {
            issues.push({
              code: 'DECORATIVE_ENGLISH_EYEBROW',
              owner_skill: 'video-layout-aesthetics',
              detail: \`禁止无意义小字英文装饰眉标（低级感），请删除或改用精简中文标签: "\${txt.slice(0, 36)}"\`,
            });
          }
        }
      }

      // 4. Crude hand-drawn SVG cartoon / empty-shelf background ban (whitelist M4 mechanism, storeStage & labeled diagrams)
      const svgs = Array.from(document.querySelectorAll('#dom-stage svg')).filter(vis);
      for (const svg of svgs) {
        const isWhitelistedSvg = svg.classList.contains('vla-mechanism-svg')
          || svg.classList.contains('editorial-svg')
          || svg.classList.contains('vla-diagram-svg')
          || Boolean(svg.closest('.vla-mechanism-stage'))
          || Boolean(svg.closest('.wm-store-stage'))
          || Boolean(svg.querySelector('[data-mechanism-node]'));
        if (isWhitelistedSvg) continue;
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
          } else if (circles >= 6 && !hasText && r.width < 1100) {
            issues.push({
              code: 'CRUDE_CARTOON_SVG',
              owner_skill: 'video-layout-aesthetics',
              detail: '检测到无标注手绘简笔画风格 SVG，请改用 WM.storeStage、实景压暗对话浮层或带标注的信息可视化图',
            });
          }
        }
      }

      // 4b. SVG pathLength truncation & light-canvas neon glow audit (catches truncated curves/polylines & dirty neon shadows)
      for (const svg of svgs) {
        if (svg.closest('.wm-store-stage')) continue;
        const paths = Array.from(svg.querySelectorAll('path, line, polyline')).filter(vis);
        for (const pEl of paths) {
          const st = getComputedStyle(pEl);
          const hasPathLenAttr = pEl.hasAttribute('pathLength');
          const rawDash = (st.strokeDasharray || '').trim();
          if (!hasPathLenAttr && rawDash && rawDash !== 'none') {
            const parts = rawDash.split(/[\\s,]+/).filter(Boolean).map((s) => parseFloat(s)).filter((n) => Number.isFinite(n));
            // Single-value dasharray >= 100 indicates a path-draw animation rather than a dashed pattern (e.g. "10px, 10px")
            if (parts.length === 1 && parts[0] >= 100 && typeof pEl.getTotalLength === 'function') {
              try {
                const realLen = pEl.getTotalLength();
                if (realLen > 120 && parts[0] < realLen * 0.94) {
                  issues.push({
                    code: 'SVG_PATH_LENGTH_TRUNCATION',
                    owner_skill: 'video-layout-aesthetics',
                    detail: \`SVG 路径画线动画 stroke-dasharray(\${Math.round(parts[0])}) 小于真实几何弧长(\${Math.round(realLen)}px)，会导致线条半路截断并与终点圆点脱节，请加 pathLength="1000" 并改用 MC.svgPathDrawStyle(p)\`,
                  });
                }
              } catch {}
            }
          }
          const flt = st.filter || '';
          const dsMatch = flt.match(/drop-shadow\\([^)]*?(-?\\d+(?:\\.\\d+)?)px\\s+(-?\\d+(?:\\.\\d+)?)px\\s+(\\d+(?:\\.\\d+)?)px/i);
          if (dsMatch && parseFloat(dsMatch[3]) >= 6) {
            warnIssues.push({
              code: 'SVG_NEON_GLOW_ON_LIGHT',
              owner_skill: 'video-layout-aesthetics',
              detail: \`检测到 SVG 线条使用大半径模糊外发光（\${dsMatch[3]}px drop-shadow），浅色画布易显脏显塑料感，请改用 MC.svgPathDrawStyle 锐利画线 + 柔和面积渐变\`,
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

      // 6c. Computed-style visual card wall check (blocks inline rounded white-box bypasses!)
      const rawVisualBoxes = allEls.filter((el) => {
        if (el.tagName !== 'DIV') return false;
        if (el.closest('.wm-store-stage') || el.closest('[data-wm-progress-bar]') || el.classList.contains('wm-store-stage')) return false;
        const r = el.getBoundingClientRect();
        if (r.width < 150 || r.height < 64 || r.width > 1560 || r.height > 620) return false;
        const st = getComputedStyle(el);
        const rad = parseFloat(st.borderRadius) || 0;
        if (rad < 12) return false;
        const bg = (st.backgroundColor || '').replace(/\\s+/g, '');
        const isTransparent = !bg || bg === 'transparent' || /^rgba\\([^)]+,0(\\.0+)?\\)$/.test(bg);
        const isCanvasBg = bg === 'rgb(244,246,250)' || bg === 'rgba(244,246,250,1)';
        const hasFill = !isTransparent && !isCanvasBg;
        const hasBorder = (parseFloat(st.borderWidth) || 0) >= 1.5 && st.borderStyle !== 'none';
        const hasShadow = st.boxShadow && st.boxShadow !== 'none';
        return (hasFill || hasBorder || hasShadow) && (el.innerText || '').trim().length >= 4;
      });
      const visualBoxes = [];
      for (const el of rawVisualBoxes) {
        if (!visualBoxes.some((p) => p.contains(el))) {
          visualBoxes.push(el);
        }
      }
      const hasRealRig = Boolean(
        document.querySelector('#dom-stage .wm-store-stage, #dom-stage [data-wm-rig], #dom-stage video, .wm-store-stage, [data-wm-rig]')
        || largePhotos.length > 0
      );
      const hasLargeSvg = svgs.some((s) => {
        const r = s.getBoundingClientRect();
        return r.width >= 380 && r.height >= 240;
      });
      const hasActiveFocus = allEls.some((el) => {
        const st = getComputedStyle(el);
        const tr = st.transform || '';
        return /matrix\\(1\\.(0[6-9]|[1-9])/.test(tr);
      });
      const effectiveCards = Math.max(cards.length, visualBoxes.length);
      if ((effectiveCards >= 5 && !hasRealRig && !hasLargeSvg && !hasActiveFocus) || (effectiveCards >= 7 && !hasActiveFocus)) {
        issues.push({
          code: 'EXCESSIVE_CARD_WALL',
          owner_skill: 'video-layout-aesthetics',
          detail: \`检测到 \${effectiveCards} 个静态无焦点圆角方框堆叠（无物理舞台/大型SVG/动态夺焦），判定为 PPT 卡片墙，请改用无框排版或接入焦点缩放与机理图\`,
        });
      }
      const hasPptHeader = heroHeadings.some((h) => {
        const r = h.getBoundingClientRect();
        return r.top < 155 && r.left < 160 && r.width < 1520;
      });
      const boxesBelowHeader = visualBoxes.filter((el) => el.getBoundingClientRect().top > 160).length;
      if (hasPptHeader && boxesBelowHeader >= 4 && !hasRealRig && !hasLargeSvg && !hasActiveFocus) {
        issues.push({
          code: 'PPT_SLIDE_TEMPLATE',
          owner_skill: 'video-layout-aesthetics',
          detail: \`检测到静态 PPT 母版结构（左上固定标题 + 下方 \${boxesBelowHeader} 个静态圆角白框，缺少实景/人物/大型图形或焦点演进），请重构为动态构图\`,
        });
      }

      // 6c2. Ghost-spoiler multi-column PPT check (catches flex columns sitting at opacity 0.12..0.45 waiting to light up)
      const flexContainers = allEls.filter((el) => {
        if (el.tagName !== 'DIV' || el.closest('.wm-store-stage') || el.closest('[data-wm-progress-bar]')) return false;
        const st = getComputedStyle(el);
        return (st.display === 'flex' || st.display === 'grid') && el.children.length >= 2 && el.children.length <= 6;
      });
      for (const fc of flexContainers) {
        const kids = Array.from(fc.children).filter((k) => {
          const r = k.getBoundingClientRect();
          return r.width >= 200 && r.height >= 120 && (k.innerText || '').trim().length >= 6;
        });
        if (kids.length < 2) continue;
        const kidInfo = kids.map((k) => ({
          el: k,
          r: k.getBoundingClientRect(),
          op: parseFloat(getComputedStyle(k).opacity),
          txt: (k.innerText || '').trim().slice(0, 14),
        }));
        const hasLitLeft = kidInfo.some((a, i) => a.op >= 0.82 && kidInfo.slice(i + 1).some((b) => b.op >= 0.10 && b.op <= 0.45 && Math.abs(a.r.top - b.r.top) < 80));
        if (hasLitLeft) {
          const ghost = kidInfo.find((b, j) => j > 0 && b.op >= 0.10 && b.op <= 0.45);
          issues.push({
            code: 'GHOST_SPOILER_COLUMNS',
            owner_skill: 'video-motion-choreography',
            detail: \`检测到多栏 PPT 半透明幽灵占位（未讲列 "\${ghost?.txt || ''}" opacity=\${ghost?.op?.toFixed(2)} 提前摆在右侧等点亮），请改用 MC.singleFocusRelay 单焦接力或未讲时严格 opacity:0\`,
          });
          break;
        }
      }

      // 6d. M1 Full-bleed hero photo floating card ban (HTML + large SVG rect cards)
      const hasHeroBleed = Array.from(document.querySelectorAll('#dom-stage .vla-hero-bleed')).some(vis);
      if (hasHeroBleed) {
        const floatingHeroCards = allEls.filter((el) => {
          if (el.classList.contains('vla-hero-bleed') || el.tagName === 'IMG' || el.tagName === 'SVG') return false;
          const r = el.getBoundingClientRect();
          if (r.width < 220 || r.height < 95 || r.width > 1550) return false;
          const st = getComputedStyle(el);
          const rad = parseFloat(st.borderRadius) || 0;
          const bg = st.backgroundColor || '';
          const hasFilledBg = bg && bg !== 'transparent' && !/^rgba\\([^)]+,\\s*0(\\.0+)?\\)$/.test(bg);
          const hasBorder = (parseFloat(st.borderWidth) || 0) >= 1 && st.borderStyle !== 'none';
          const hasBlur = (st.backdropFilter || st.webkitBackdropFilter || '').includes('blur');
          return rad >= 12 && (hasFilledBg || hasBlur) && (hasBorder || hasBlur || el.className.toString().match(/card|panel|box/i));
        });
        const svgBigHeroCards = Array.from(document.querySelectorAll('#dom-stage .vla-hero-bleed svg rect')).filter((rect) => {
          if (!vis(rect)) return false;
          const r = rect.getBoundingClientRect();
          if (r.width < 480 || r.height < 220 || r.width > 1450) return false;
          const rx = parseFloat(rect.getAttribute('rx') || '0');
          const fill = (rect.getAttribute('fill') || '').trim();
          const hasFill = fill && fill !== 'none' && fill !== 'transparent';
          return rx >= 12 && hasFill;
        });
        if (floatingHeroCards.length > 0 || svgBigHeroCards.length > 0) {
          const sampleTxt = floatingHeroCards.length > 0
            ? (floatingHeroCards[0].innerText || '').trim().slice(0, 18)
            : \`SVG 大圆角浮卡 \${Math.round(svgBigHeroCards[0].getBoundingClientRect().width)}x\${Math.round(svgBigHeroCards[0].getBoundingClientRect().height)}\`;
          issues.push({
            code: 'FLOATING_CARD_ON_HERO',
            owner_skill: 'video-layout-aesthetics',
            detail: \`M1 实景全出血图上检测到 \${floatingHeroCards.length + svgBigHeroCards.length} 块圆角浮框卡片（如 "\${sampleTxt}"），违反反卡片电影排版规范，请改为无框大字排版 + 景深拉焦\`,
          });
        }
      }

      // 7. Capture M4 mechanism stage, M1/photo presence & state-flip signature
      const hasMechanismStage = Boolean(document.querySelector('#dom-stage .vla-mechanism-stage, .vla-mechanism-stage'));
      const mechNodes = Array.from(document.querySelectorAll('#dom-stage [data-mechanism-node], .vla-mechanism-stage [data-mechanism-node]')).filter(vis);
      const mechStateSig = mechNodes.map((n) => (n.getAttribute('data-mechanism-node') || '') + ':' + (n.getAttribute('data-state') || '')).join('|');
      const elevatedCardsCount = cards.length;
      const hasPhotoMedia = hasHeroBleed || largePhotos.length > 0;
      const storeStages = Array.from(document.querySelectorAll('#dom-stage .wm-store-stage')).filter(vis);
      let storeSpeakingCount = 0;
      let storeBubbleCount = 0;
      const storeActorPositions = {};
      for (const ss of storeStages) {
        try {
          const tel = JSON.parse(ss.getAttribute('data-wm-store-telemetry') || '{}');
          storeSpeakingCount += Array.isArray(tel.speakingActors) ? tel.speakingActors.length : 0;
          storeBubbleCount += Number(tel.bubbleCount || 0);
          if (tel.actorPositions && typeof tel.actorPositions === 'object') {
            for (const [aid, ax] of Object.entries(tel.actorPositions)) {
              storeActorPositions[(tel.scene || 'stage') + ':' + aid] = Number(ax);
            }
          }
        } catch {}
      }

      return { issues, warnIssues, motionSig: motionSig.join('|'), camMoving, hasMechanismStage, mechNodeCount: mechNodes.length, mechStateSig, elevatedCardsCount, hasPhotoMedia, hasStoreStage: storeStages.length > 0, storeSpeakingCount, storeBubbleCount, storeActorPositions };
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
      const val = res?.result?.value || { issues: [], warnIssues: [], motionSig: '', camMoving: false, hasMechanismStage: false, mechNodeCount: 0, mechStateSig: '', elevatedCardsCount: 0, hasPhotoMedia: false };
      if (!sceneMotionMap.has(sid)) {
        sceneMotionMap.set(sid, { sigs: new Set(), camMoving: false, isLogic: Boolean(item.is_logic_mechanism), hasMechanismStage: false, hasPhotoMedia: false, maxMechNodes: 0, mechStates: new Set(), maxCards: 0, shotB64s: [], lastActorSample: null });
      }
      const sm = sceneMotionMap.get(sid);
      if (val.hasStoreStage && val.storeActorPositions && Object.keys(val.storeActorPositions).length > 0) {
        if (sm.lastActorSample) {
          const dt = Math.abs(tSec - sm.lastActorSample.t);
          if (dt > 0.001 && dt <= 0.45) {
            for (const [k, xNow] of Object.entries(val.storeActorPositions)) {
              if (k in sm.lastActorSample.pos) {
                const dx = Math.abs(xNow - sm.lastActorSample.pos[k]);
                if (dx > 180) {
                  const key = `${sid}|ACTOR_TELEPORT_JUMP|${k}`;
                  if (!seenKeys.has(key)) {
                    seenKeys.add(key);
                    errors.push({
                      gate: 'actor_continuity',
                      code: 'ACTOR_TELEPORT_JUMP',
                      owner_skill: 'video-store-acting',
                      scene_id: sid,
                      at_sec: tSec,
                      message: `角色 ${k} 在 ${dt.toFixed(2)}s 内水平瞬移 ${Math.round(dx)}px（严禁动态修改 toX/walkStart 同时固定 fromX，请改用 waypoints 连续走位）`,
                    });
                  }
                }
              }
            }
          }
        }
        sm.lastActorSample = { t: tSec, pos: val.storeActorPositions };
      }
      if (item.is_logic_mechanism) sm.isLogic = true;
      if (val.hasMechanismStage) sm.hasMechanismStage = true;
      if (val.hasPhotoMedia) sm.hasPhotoMedia = true;
      sm.maxMechNodes = Math.max(sm.maxMechNodes, val.mechNodeCount || 0);
      sm.maxCards = Math.max(sm.maxCards, val.elevatedCardsCount || 0);
      if (val.mechStateSig) sm.mechStates.add(val.mechStateSig);
      if (val.motionSig) sm.sigs.add(val.motionSig);
      if (val.camMoving) sm.camMoving = true;
      if (item.expectDialogue && val.hasStoreStage && (val.storeSpeakingCount === 0 || val.storeBubbleCount === 0)) {
        const key = `${sid}|SILENT_ACTOR_DIALOGUE|${item.speaker_id}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          errors.push({
            gate: 'actor_dialogue_sync',
            code: 'SILENT_ACTOR_DIALOGUE',
            owner_skill: 'video-layout-aesthetics',
            scene_id: sid,
            at_sec: tSec,
            message: `角色对白句（speaker_id="${item.speaker_id}"）播放中，但 WM.storeStage 未检测到张嘴角色或可见对白气泡（严禁对 steps 使用 Array.isArray(steps) 切片，请直接传 steps 并用 stepRange:[start,end]）`,
          });
        }
      }
      if (item.dialogueProbeOnly) {
        continue;
      }
      if (item.motionProbeOnly) {
        const shotM = await send('Page.captureScreenshot', { format: 'jpeg', quality: 75 });
        if (shotM?.data) {
          if (item.motionProbeSlot === 'b1') sm.b1Shot = { t: tSec, data: shotM.data };
          else sm.b2Shot = { t: tSec, data: shotM.data };
        }
      } else if (contactSheetDir && ((item.explicitBeat || item.autoMidCheck) ? sm.shotB64s.length < 12 : sm.shotB64s.length < 3)) {
        const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
        if (shot?.data) {
          sm.shotB64s.push({ tag: item.tag || ('F' + (sm.shotB64s.length + 1)), t: tSec, data: shot.data });
          if (item.isMidAnchor || item.tag === 'B') sm.b1Shot = { t: tSec, data: shot.data };
        }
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
      for (const wiss of val.warnIssues || []) {
        const wkey = `W|${sid}|${wiss.code}|${wiss.detail}`;
        if (!seenKeys.has(wkey)) {
          seenKeys.add(wkey);
          warnings.push({
            gate: 'dom_geometry',
            code: wiss.code,
            owner_skill: wiss.owner_skill,
            scene_id: sid,
            at_sec: tSec,
            message: wiss.detail,
          });
        }
      }
    }

    // 7. Intra-scene motion delta, M4 mechanism state-flip checks & 1280px contact sheet stitch
    for (const [sid, sm] of sceneMotionMap.entries()) {
      // Zero backdoor: reportCameraState alone NEVER exempts a scene; real DOM transform delta is mandatory!
      if (sm.sigs.size <= 1) {
        errors.push({
          gate: 'motion_delta',
          code: 'STATIC_PPT_SCENE',
          owner_skill: 'video-motion-choreography',
          scene_id: sid,
          message: `场景 ${sid} 在多个抽检时间点未检测到真实 DOM 位移/缩放 transform 变化（严禁用假 reportCameraState 骗检），直接拦截静态 PPT 场景`,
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
        try {
          sm.shotB64s.sort((a, b) => a.t - b.t);
          fs.mkdirSync(contactSheetDir, { recursive: true });
          const safeSid = String(sid).replace(/[^a-zA-Z0-9_-]/g, '_');
          const outFile = path.join(contactSheetDir, `contact_sheet_${safeSid}.png`);
          const tmpItems = [];
          for (let i = 0; i < sm.shotB64s.length; i++) {
            const tmpJpg = path.join(tmpProfile, `${safeSid}_frame_${i}.jpg`);
            fs.writeFileSync(tmpJpg, Buffer.from(sm.shotB64s[i].data, 'base64'));
            tmpItems.push({ path: tmpJpg, label: `${sm.shotB64s[i].tag || ('F' + (i + 1))} @ ${sm.shotB64s[i].t}s` });
          }
          const pyStitch = `
import os, sys, json, math
from PIL import Image, ImageDraw, ImageFont
items = json.loads(sys.argv[1])
out_png = sys.argv[2]
n = max(1, len(items))
cols = n if n <= 3 else 2
rows = math.ceil(n / cols)
pad, header = 16, 36
canvas_w = 1920
tile_w = (canvas_w - pad * (cols + 1)) // cols
tile_h = int(round(tile_w * 9 / 16))
canvas_h = pad + rows * (tile_h + header + pad)
canvas = Image.new("RGB", (canvas_w, canvas_h), (15, 23, 42))
draw = ImageDraw.Draw(canvas)
font_path = next((p for p in [
    "/System/Library/Fonts/Hiragino Sans GB.ttc",
    "/System/Library/Fonts/STHeiti Medium.ttc",
] if os.path.exists(p)), None)
font = ImageFont.truetype(font_path, 20) if font_path else ImageFont.load_default()
for i, it in enumerate(items):
    im = Image.open(it["path"]).convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
    c, r = i % cols, i // cols
    x = pad + c * (tile_w + pad)
    y = pad + r * (tile_h + header + pad)
    draw.rectangle([x, y, x + tile_w, y + header], fill=(30, 41, 59))
    draw.text((x + 12, y + 7), it["label"], fill=(226, 232, 240), font=font)
    canvas.paste(im, (x, y + header))
canvas.save(out_png, optimize=True)
`;
          const { execFileSync } = await import('node:child_process');
          const pyBin = fs.existsSync('/opt/homebrew/bin/python3') ? '/opt/homebrew/bin/python3' : 'python3';
          execFileSync(pyBin, ['-c', pyStitch, JSON.stringify(tmpItems), outFile], { stdio: 'pipe' });
          contactSheets.push({
            scene_id: sid,
            path: outFile,
            frames: sm.shotB64s.length,
            sampling_mode: sceneSamplingModes.get(sid) || 'fallback_heuristic',
            sampled_beats: sm.shotB64s.map((b) => ({ tag: b.tag, t: b.t })),
            is_logic_mechanism: Boolean(sm.isLogic || sm.hasMechanismStage),
          });
        } catch (stitchErr) {
          errors.push({
            gate: 'contact_sheet',
            code: 'CONTACT_SHEET_FAILED',
            owner_skill: 'video-asset-visual-qa',
            scene_id: sid,
            message: `三联图拼接失败（硬熔断，禁止盲写）: ${stitchErr?.message || String(stitchErr)}`,
          });
        }
      }
    }

    // 7b. Dynamic STATIC_FREEZE & THEME_DRIFT verification via PIL
    const bibleCandidates = [
      path.join(path.dirname(path.resolve(htmlPath)), "..", "visual_bible.json"),
      path.join(path.dirname(path.resolve(htmlPath)), "visual_bible.json"),
    ];
    let visualBible = null;
    for (const bp of bibleCandidates) {
      if (fs.existsSync(bp)) { visualBible = readJsonSafe(bp); break; }
    }
    const { execFileSync: execPy } = await import("node:child_process");
    const pyBin2 = fs.existsSync("/opt/homebrew/bin/python3") ? "/opt/homebrew/bin/python3" : "python3";
    for (const [sid, sm] of sceneMotionMap.entries()) {
      if (sm.b1Shot && sm.b2Shot) {
        try {
          const p1 = path.join(tmpProfile, `${sid}_b1.jpg`);
          const p2 = path.join(tmpProfile, `${sid}_b2.jpg`);
          fs.writeFileSync(p1, Buffer.from(sm.b1Shot.data, "base64"));
          fs.writeFileSync(p2, Buffer.from(sm.b2Shot.data, "base64"));
          const pyCheck = `
import sys, json
from PIL import Image, ImageChops, ImageStat
i1 = Image.open(sys.argv[1]).convert("RGB").resize((320, 180))
i2 = Image.open(sys.argv[2]).convert("RGB").resize((320, 180))
# Crop out bottom subtitle band (y: 0..145) so subtitle changes do not mask frozen visuals
c1 = i1.crop((0, 0, 320, 145))
c2 = i2.crop((0, 0, 320, 145))
diff = ImageChops.difference(c1, c2)
mean_diff = sum(ImageStat.Stat(diff).mean) / 3.0
gray_stat = ImageStat.Stat(c1.convert("L"))
luma = gray_stat.mean[0]
stddev = gray_stat.stddev[0]
print(json.dumps({"mean_diff": round(mean_diff, 3), "luma": round(luma, 1), "stddev": round(stddev, 2)}))
`;
          const out = JSON.parse(execPy(pyBin2, ["-c", pyCheck, p1, p2], { encoding: "utf8" }).trim());
          if (out.stddev < 2.5) {
            errors.push({
              gate: "preview_blank",
              code: "PREVIEW_BLANK_GUARD",
              owner_skill: "video-asset-visual-qa",
              scene_id: sid,
              at_sec: sm.b1Shot.t,
              message: `中段画面为纯色/空白屏（像素标准差 stddev=${out.stddev} < 2.5），疑似场景渲染报错或空舞台，请检查场景 JS 运行时异常`,
            });
          } else if (out.mean_diff < 0.8) {
            errors.push({
              gate: "motion_freeze",
              code: "STATIC_FREEZE",
              owner_skill: "video-motion-choreography",
              scene_id: sid,
              at_sec: sm.b1Shot.t,
              message: `中段 ${sm.b1Shot.t}s -> ${sm.b2Shot.t}s（间隔 ${(sm.b2Shot.t - sm.b1Shot.t).toFixed(1)}s）画面像素变化极微（diff=${out.mean_diff}），判定“开场动一下、中间全静止”死屏（硬熔断），请接入真实跟焦/位移/物理动效`,
            });
          }
          // Exempt M1 / large real-photo scenes from whole-frame luminance polarity check (real storefront photos naturally darken average luma)
          if (!sm.hasPhotoMedia) {
            if (visualBible && visualBible.theme_polarity === "light" && out.luma < 155) {
              errors.push({
                gate: "theme_consistency",
                code: "THEME_DRIFT",
                owner_skill: "video-layout-aesthetics",
                scene_id: sid,
                at_sec: sm.b1Shot.t,
                message: `跨场主题漂移：整集视觉圣经锁定浅色主题（light），且本场无大面积实景照片，但中段平均亮度仅 ${out.luma}（偏暗），请回归 ${visualBible.canvas_bg || "#F4F6FA"} 浅色舞台`,
              });
            } else if (visualBible && visualBible.theme_polarity === "dark" && out.luma > 145) {
              errors.push({
                gate: "theme_consistency",
                code: "THEME_DRIFT",
                owner_skill: "video-layout-aesthetics",
                scene_id: sid,
                at_sec: sm.b1Shot.t,
                message: `跨场主题漂移：整集视觉圣经锁定深色主题（dark），且本场无大面积实景照片，但中段平均亮度达 ${out.luma}（偏亮），请回归深色舞台`,
              });
            }
          }
        } catch {}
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
