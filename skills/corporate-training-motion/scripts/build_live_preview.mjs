#!/usr/bin/env node
/**
 * build_live_preview.mjs — v11.0.0 Interactive 60fps HTML Motion Preview Builder
 *
 * Packages any director_v11_dom_base.html / director_v10_dom_base.html scene file into a
 * single self-contained HTML page you can double-click in Chrome/Safari to preview real-time
 * animations, spring physics, Dark Keynote theme, and DOM dual-stage Magic Move transitions
 * BEFORE running headless Chrome + FFmpeg video encoding.
 *
 * Usage:
 *   node build_live_preview.mjs \
 *     --html <director.html> \
 *     --out <pilot_preview.html> \
 *     [--audio-dir <dir>] \
 *     [--meta-json <meta.json>] \
 *     [--blueprint <visual-blueprint.json>] \
 *     [--fps 30] [--embed-audio]
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { loadAllStyles } from './manage_styles.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_DIR = path.resolve(__dirname, '..');

function parseSrt(srtPath) {
  if (!srtPath || !fs.existsSync(srtPath)) return [];
  const raw = fs.readFileSync(srtPath, 'utf8').replace(/\r\n/g, '\n');
  const blocks = raw.split(/\n\n+/);
  const subs = [];
  const toSec = ts => {
    const m = String(ts).trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
    if (!m) return 0;
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
  };
  for (const blk of blocks) {
    const ls = blk.split('\n').map(s => s.trim()).filter(Boolean);
    const arrowIdx = ls.findIndex(l => l.includes('-->'));
    if (arrowIdx < 0) continue;
    const [a, b] = ls[arrowIdx].split('-->');
    const text = ls.slice(arrowIdx + 1).join(' ').trim();
    if (text) subs.push({ start: toSec(a), end: toSec(b), text });
  }
  return subs;
}

function loadDirectorStageInNode(directorJs) {
  const sandbox = { window: {}, Math, Number, String, Array, Object, Set, Map, JSON, Date, console };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(directorJs, sandbox);
  return sandbox.window.DirectorStage || sandbox.DirectorStage;
}

function buildPreviewOverlayCode(previewPayloadJson) {
  return `
<style id="kgxc-live-preview-style">
  html, body {
    width: 100vw !important;
    height: 100vh !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: hidden !important;
    background: #070B14 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  }
  #kgxc-preview-viewport {
    position: relative;
    width: 1920px;
    height: 1080px;
    flex: 0 0 auto;
    overflow: hidden;
    border-radius: 14px;
    box-shadow: 0 28px 90px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.10);
    transform-origin: center center;
  }
  #kgxc-preview-hud {
    position: fixed;
    left: 50%;
    bottom: 18px;
    transform: translateX(-50%);
    width: min(1120px, calc(100vw - 32px));
    padding: 12px 18px 14px;
    border-radius: 18px;
    background: rgba(15, 23, 42, 0.86);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border: 1px solid rgba(148, 163, 184, 0.24);
    box-shadow: 0 18px 48px rgba(0, 0, 0, 0.45);
    color: #F8FAFC;
    z-index: 9999;
    user-select: none;
    transition: opacity 0.2s ease, transform 0.2s ease;
  }
  #kgxc-preview-hud.is-hidden {
    opacity: 0;
    pointer-events: none;
    transform: translate(-50%, 16px);
  }
  .kgxc-hud-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .kgxc-hud-row + .kgxc-hud-row { margin-top: 9px; }
  .kgxc-btn {
    border: 1px solid rgba(148, 163, 184, 0.28);
    background: rgba(30, 41, 59, 0.82);
    color: #F8FAFC;
    border-radius: 10px;
    padding: 6px 12px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    line-height: 1.2;
  }
  .kgxc-btn:hover { background: rgba(51, 65, 85, 0.92); }
  .kgxc-btn.is-primary {
    background: #2563EB;
    border-color: #3B82F6;
    min-width: 78px;
  }
  .kgxc-btn.is-active {
    background: rgba(59, 130, 246, 0.28);
    border-color: #60A5FA;
    color: #93C5FD;
  }
  .kgxc-time {
    font-variant-numeric: tabular-nums;
    font-size: 13px;
    font-weight: 700;
    color: #CBD5E1;
    min-width: 118px;
  }
  .kgxc-scrubber-wrap {
    position: relative;
    flex: 1;
    min-width: 220px;
    height: 24px;
    display: flex;
    align-items: center;
  }
  #kgxc-scrubber {
    width: 100%;
    accent-color: #3B82F6;
    cursor: pointer;
    margin: 0;
  }
  .kgxc-chips {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    flex: 1;
    padding-bottom: 2px;
  }
  .kgxc-chip {
    border: 1px solid rgba(148, 163, 184, 0.24);
    background: rgba(30, 41, 59, 0.65);
    color: #CBD5E1;
    border-radius: 999px;
    padding: 4px 11px;
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
  }
  .kgxc-chip.is-active {
    background: #3B82F6;
    border-color: #60A5FA;
    color: #FFFFFF;
  }
  .kgxc-badge {
    font-size: 11px;
    font-weight: 800;
    padding: 3px 8px;
    border-radius: 999px;
    background: rgba(52, 211, 153, 0.16);
    color: #34D399;
    border: 1px solid rgba(52, 211, 153, 0.35);
    white-space: nowrap;
  }
  #kgxc-hud-hint {
    position: fixed;
    top: 12px;
    right: 16px;
    z-index: 9998;
    font-size: 12px;
    font-weight: 700;
    color: rgba(203, 213, 225, 0.72);
    background: rgba(15, 23, 42, 0.68);
    padding: 5px 11px;
    border-radius: 999px;
    border: 1px solid rgba(148, 163, 184, 0.2);
    cursor: pointer;
  }
  .kgxc-style-add-btn {
    border: 1px dashed rgba(96, 165, 250, 0.72) !important;
    color: #93C5FD !important;
    background: rgba(37, 99, 235, 0.14) !important;
  }
  .kgxc-style-add-btn:hover { background: rgba(37, 99, 235, 0.28) !important; color: #FFFFFF !important; }
  #kgxc-style-modal-backdrop {
    position: fixed; inset: 0; z-index: 100020; display: none;
    align-items: center; justify-content: center;
    background: rgba(2, 6, 23, 0.72); backdrop-filter: blur(10px);
    font-family: "PingFang SC", "Helvetica Neue", sans-serif;
  }
  #kgxc-style-modal-backdrop.is-open { display: flex; }
  #kgxc-style-modal {
    width: 560px; max-width: calc(100vw - 32px); max-height: calc(100vh - 48px); overflow-y: auto;
    background: #0F172A; color: #F8FAFC; border: 1px solid rgba(148, 163, 184, 0.26);
    border-radius: 18px; padding: 22px 24px; box-shadow: 0 28px 80px rgba(0, 0, 0, 0.65);
  }
  #kgxc-style-modal h3 { font-size: 18px; font-weight: 800; margin: 0 0 6px; }
  #kgxc-style-modal .kgxc-m-sub { font-size: 12px; color: #94A3B8; line-height: 1.5; margin-bottom: 14px; }
  #kgxc-style-modal .kgxc-m-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 12px; }
  #kgxc-style-modal label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #CBD5E1; font-weight: 600; }
  #kgxc-style-modal input, #kgxc-style-modal select, #kgxc-style-modal textarea {
    background: #1E293B; color: #F8FAFC; border: 1px solid rgba(148, 163, 184, 0.26);
    border-radius: 8px; padding: 7px 10px; font-size: 13px; font-family: inherit;
  }
  #kgxc-style-modal input[type="color"] { padding: 2px 4px; height: 34px; cursor: pointer; }
  #kgxc-style-modal .kgxc-m-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; justify-content: flex-end; }
  #kgxc-style-modal .kgxc-m-cmd {
    margin-top: 12px; padding: 10px 12px; border-radius: 10px;
    background: rgba(15, 23, 42, 0.9); border: 1px solid rgba(56, 189, 248, 0.28);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: #7DD3FC;
    word-break: break-all; display: none;
  }
</style>
<script id="kgxc-live-preview-boot">
(() => {
  const PREVIEW = ${previewPayloadJson};
  window.__LIVE_PREVIEW__ = true;
  window.__DATA__ = PREVIEW.renderData;

  function boot() {
    // Register local custom styles bundled from ~/.local/share/kgxc-course/styles/
    const LS_KEY = 'kgxc_custom_styles_v1';
    let browserCustomStyles = [];
    try {
      const saved = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
      if (Array.isArray(saved)) browserCustomStyles = saved;
    } catch {}
    const initialCustom = []
      .concat(Array.isArray(PREVIEW.renderData?.customStylePresets) ? PREVIEW.renderData.customStylePresets : [])
      .concat(browserCustomStyles);
    const customMap = new Map();
    initialCustom.forEach(cs => {
      if (cs && cs.id) {
        customMap.set(cs.id, cs);
        if (typeof window.registerCustomStylePreset === 'function') window.registerCustomStylePreset(cs);
      }
    });

    // 1. Wrap stage layers into a responsive 1920x1080 viewport box
    const vp = document.createElement('div');
    vp.id = 'kgxc-preview-viewport';
    const layerIds = ['store-canvas', 'dom-stage', 'dom-stage-in', 'dom-magic-layer', 'chrome-canvas'];
    for (const id of layerIds) {
      const node = document.getElementById(id);
      if (node) vp.appendChild(node);
    }
    document.body.prepend(vp);

    function fitViewport() {
      const padW = 36;
      const padH = hud.classList.contains('is-hidden') ? 36 : 168;
      const s = Math.min((window.innerWidth - padW) / 1920, (window.innerHeight - padH) / 1080);
      vp.style.transform = 'scale(' + Math.max(0.18, s).toFixed(4) + ')';
      vp.style.marginBottom = hud.classList.contains('is-hidden') ? '0px' : '108px';
    }

    // 2. Build interactive HUD
    const hint = document.createElement('div');
    hint.id = 'kgxc-hud-hint';
    hint.textContent = '实时动效预览 · 空格播放 · ←/→ 逐帧 · H 隐藏控制条';
    document.body.appendChild(hint);

    const hud = document.createElement('div');
    hud.id = 'kgxc-preview-hud';
    const builtinStyleOptions = Array.isArray(PREVIEW.builtinStyles) && PREVIEW.builtinStyles.length
      ? PREVIEW.builtinStyles
      : [
          { id: 'hand-drawn', label: '手绘素描' },
          { id: 'apple-liquid-glass', label: '液态玻璃' },
          { id: 'editorial-print', label: '纯中文纸刊' },
          { id: 'bold-poster', label: '丝网海报' },
          { id: 'watercolor', label: '水彩插画' },
          { id: 'chalkboard', label: '粉笔黑板' },
          { id: 'ink-wash', label: '宣纸水墨' },
          { id: 'cinema-film', label: '胶片电影' },
        ];
    hud.innerHTML =
      '<div class="kgxc-hud-row">' +
        '<button id="kgxc-play" class="kgxc-btn is-primary">▶ 播放</button>' +
        '<span id="kgxc-time" class="kgxc-time">00:00.0 / 00:00.0</span>' +
        '<div class="kgxc-scrubber-wrap"><input id="kgxc-scrubber" type="range" min="0" max="1000" value="0" step="1" /></div>' +
        '<button id="kgxc-speed" class="kgxc-btn">1.0×</button>' +
        '<button id="kgxc-kA" class="kgxc-btn" title="本场开场">A</button>' +
        '<button id="kgxc-kB" class="kgxc-btn" title="本场中段">B</button>' +
        '<button id="kgxc-kC" class="kgxc-btn" title="本场收尾">C</button>' +
        '<span id="kgxc-state-badge" class="kgxc-badge">LIVE</span>' +
      '</div>' +
      '<div class="kgxc-hud-row">' +
        '<div id="kgxc-chips" class="kgxc-chips"></div>' +
      '</div>' +
      '<div class="kgxc-hud-row" style="gap:6px;">' +
        '<span style="font-size:11px;color:#94A3B8;font-weight:700;flex:0 0 auto;">视觉风格</span>' +
        '<div id="kgxc-style-bar" class="kgxc-chips" style="gap:5px;"></div>' +
        '<button id="kgxc-add-style" class="kgxc-chip kgxc-style-add-btn" title="在本机拓展并保存自定义视觉风格">+ 拓展风格</button>' +
      '</div>';
    document.body.appendChild(hud);

    // Build "+ 拓展风格" Local Style Workshop Modal
    const modalBackdrop = document.createElement('div');
    modalBackdrop.id = 'kgxc-style-modal-backdrop';
    const localDirHint = PREVIEW.localStylesDir || '~/.local/share/kgxc-course/styles';
    modalBackdrop.innerHTML =
      '<div id="kgxc-style-modal">' +
        '<h3>本机自定义风格拓展工坊</h3>' +
        '<div class="kgxc-m-sub">选择一种视觉媒介基底并自定义材质配色，可立即在本页实时预览；导出 JSON 保存到本机目录 <code>' + localDirHint + '</code> 后，后续所有课程预览与 MP4 渲染都会自动识别，升级 Skill 也不会丢失。</div>' +
        '<div class="kgxc-m-grid">' +
          '<label>风格标识 (英文/短横线)<input id="kgcs-id" placeholder="如 oil-painting" value="my-custom-style" /></label>' +
          '<label>风格中文名<input id="kgcs-name" placeholder="如 古典油画风" value="自定义风格" /></label>' +
          '<label>视觉媒介基底（继承滤镜与材质）<select id="kgcs-base">' +
            builtinStyleOptions.map(s => '<option value="' + s.id + '">' + s.label + ' (' + s.id + ')</option>').join('') +
          '</select></label>' +
          '<label>标题字体<select id="kgcs-font">' +
            '<option value="">继承默认现代黑体（PingFang SC）</option>' +
            '<option value="&quot;SF Pro Display&quot;, &quot;PingFang SC&quot;, sans-serif">苹果黑体（SF Pro / PingFang）</option>' +
            '<option value="&quot;Songti SC&quot;, &quot;STSong&quot;, serif">经典宋体（出版/国风可选）</option>' +
          '</select></label>' +
          '<label>画布底色<input id="kgcs-canvas" type="color" value="#F6EFE2" /></label>' +
          '<label>卡片表面色<input id="kgcs-surface" type="color" value="#FFFDF8" /></label>' +
          '<label>主文字墨色<input id="kgcs-ink" type="color" value="#1F1B16" /></label>' +
          '<label>核心强调色<input id="kgcs-accent" type="color" value="#A82A2A" /></label>' +
        '</div>' +
        '<label style="margin-top:10px;">可选：自定义 CSS 扩展（可叠加特殊边框/颗粒/渐变）<textarea id="kgcs-css" rows="3" placeholder="例如：.dom-stage-layer[data-style-preset=&quot;oil-painting&quot;] .wm-node-card { border-width: 2px; }"></textarea></label>' +
        '<div id="kgcs-cmd" class="kgxc-m-cmd"></div>' +
        '<div class="kgxc-m-actions">' +
          '<button id="kgcs-close" class="kgxc-btn">关闭</button>' +
          '<button id="kgcs-apply" class="kgxc-btn is-primary">立即预览并暂存</button>' +
          '<button id="kgcs-export" class="kgxc-btn" style="background:#0F766E;color:#fff;border-color:#14B8A6;">导出保存到本机 (.json)</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modalBackdrop);

    const playBtn = document.getElementById('kgxc-play');
    const timeEl = document.getElementById('kgxc-time');
    const scrubber = document.getElementById('kgxc-scrubber');
    const speedBtn = document.getElementById('kgxc-speed');
    const badgeEl = document.getElementById('kgxc-state-badge');
    const chipsEl = document.getElementById('kgxc-chips');

    const totalDur = Math.max(0.1, Number(PREVIEW.renderData.totalDuration) || 1);
    const fps = PREVIEW.fps || 30;
    const segments = PREVIEW.segments || [];
    const bridges = PREVIEW.bridges || [];
    const totalFrames = Math.max(1, Math.round(totalDur * fps));

    // Optional synced audio
    let audio = null;
    if (PREVIEW.audioSrc) {
      audio = new Audio(PREVIEW.audioSrc);
      audio.preload = 'auto';
    }

    const chipButtons = segments.map((seg, idx) => {
      const btn = document.createElement('button');
      btn.className = 'kgxc-chip';
      btn.textContent = (idx + 1) + '. ' + seg.scene_id;
      btn.addEventListener('click', () => seekTo(seg.startFrame / fps + 0.01));
      chipsEl.appendChild(btn);
      return { seg, btn };
    });

    const speeds = [0.5, 1.0, 1.5];
    let speedIdx = 1;
    let playing = false;
    let curT = 0;
    let lastRaf = 0;
    let lastRenderedKey = '';

    function fmt(sec) {
      const s = Math.max(0, sec);
      const m = Math.floor(s / 60);
      const r = (s % 60).toFixed(1).padStart(4, '0');
      return String(m).padStart(2, '0') + ':' + r;
    }

    function findBridge(frameIdx) {
      for (let i = 0; i < bridges.length; i++) {
        const br = bridges[i];
        if (frameIdx >= br.startFrame && frameIdx < br.endFrame) return br;
      }
      return null;
    }

    function activeSegment(frameIdx) {
      for (let i = 0; i < segments.length; i++) {
        const sg = segments[i];
        if (frameIdx >= sg.startFrame && frameIdx < sg.endFrame) return sg;
      }
      return segments[segments.length - 1] || null;
    }

    function paintAt(t) {
      const clampedT = Math.max(0, Math.min(totalDur - 0.001, t));
      const frameIdx = Math.max(0, Math.min(totalFrames - 1, Math.floor(clampedT * fps)));
      const key = frameIdx + '@' + clampedT.toFixed(3);
      if (key !== lastRenderedKey) {
        lastRenderedKey = key;
        const br = findBridge(frameIdx);
        if (br && typeof window.renderDomBridge === 'function') {
          const DS = window.DirectorStage;
          const p = DS && typeof DS.bridgeProgress === 'function'
            ? DS.bridgeProgress(frameIdx, br)
            : (frameIdx - br.startFrame + 1) / (br.frameCount + 1);
          window.renderDomBridge(frameIdx, clampedT, br, p, fps, window.__DATA__);
          badgeEl.textContent = '转场: ' + (br.spec?.type || 'bridge');
        } else {
          window.renderFrame(frameIdx, clampedT, window.__DATA__, { skipAudit: true });
          const sg = activeSegment(frameIdx);
          badgeEl.textContent = sg ? sg.scene_id : 'LIVE';
        }
        if (window.WebMotion && typeof window.WebMotion.syncMediaElements === 'function') {
          window.WebMotion.syncMediaElements(vp);
        }
      }
      timeEl.textContent = fmt(clampedT) + ' / ' + fmt(totalDur);
      scrubber.value = String(Math.round((clampedT / totalDur) * 1000));
      const sg = activeSegment(frameIdx);
      chipButtons.forEach(item => {
        item.btn.classList.toggle('is-active', Boolean(sg && item.seg.scene_id === sg.scene_id));
      });
    }

    function seekTo(t) {
      curT = Math.max(0, Math.min(totalDur - 0.001, t));
      if (audio) {
        try { audio.currentTime = curT; } catch {}
      }
      paintAt(curT);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? '⏸ 暂停' : '▶ 播放';
      if (audio) {
        audio.playbackRate = speeds[speedIdx];
        if (playing) {
          try { audio.currentTime = curT; audio.play().catch(() => {}); } catch {}
        } else {
          try { audio.pause(); } catch {}
        }
      }
      if (playing) {
        lastRaf = performance.now();
        requestAnimationFrame(tick);
      }
    }

    function tick(now) {
      if (!playing) return;
      const dt = Math.min(0.1, (now - lastRaf) / 1000) * speeds[speedIdx];
      lastRaf = now;
      if (audio && !audio.paused && Number.isFinite(audio.currentTime)) {
        curT = audio.currentTime;
      } else {
        curT += dt;
      }
      if (curT >= totalDur - 0.01) {
        curT = 0;
        if (audio) { try { audio.currentTime = 0; } catch {} }
      }
      paintAt(curT);
      requestAnimationFrame(tick);
    }

    playBtn.addEventListener('click', () => setPlaying(!playing));
    scrubber.addEventListener('input', () => {
      const nextT = (Number(scrubber.value) / 1000) * totalDur;
      seekTo(nextT);
    });
    speedBtn.addEventListener('click', () => {
      speedIdx = (speedIdx + 1) % speeds.length;
      speedBtn.textContent = speeds[speedIdx].toFixed(1) + '×';
      if (audio) audio.playbackRate = speeds[speedIdx];
    });
    const jumpFrac = frac => {
      const sg = activeSegment(Math.floor(curT * fps));
      if (!sg) return;
      const sStart = sg.startFrame / fps;
      const sDur = (sg.endFrame - sg.startFrame) / fps;
      seekTo(sStart + sDur * frac);
    };
    document.getElementById('kgxc-kA').addEventListener('click', () => jumpFrac(0.12));
    document.getElementById('kgxc-kB').addEventListener('click', () => jumpFrac(0.52));
    document.getElementById('kgxc-kC').addEventListener('click', () => jumpFrac(0.88));
    hint.addEventListener('click', () => {
      hud.classList.toggle('is-hidden');
      fitViewport();
    });

    window.addEventListener('keydown', e => {
      if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
      else if (e.code === 'ArrowRight') { e.preventDefault(); setPlaying(false); seekTo(curT + 1 / fps); }
      else if (e.code === 'ArrowLeft') { e.preventDefault(); setPlaying(false); seekTo(curT - 1 / fps); }
      else if (e.key === 'h' || e.key === 'H') { hud.classList.toggle('is-hidden'); fitViewport(); }
    });
    const styleBarEl = document.getElementById('kgxc-style-bar');
    let currentStyleId = (window.__DATA__?.epMeta?.style_preset) || 'editorial-print';

    function renderStyleBar() {
      const allOpts = builtinStyleOptions.concat(
        Array.from(customMap.values()).map(cs => ({ id: cs.id, label: '★ ' + (cs.short_name || cs.name || cs.id) }))
      );
      styleBarEl.innerHTML = allOpts.map(s =>
        '<button class="kgxc-chip kgxc-style-btn' + (s.id === currentStyleId ? ' is-active' : '') + '" data-style-id="' + s.id + '">' + s.label + '</button>'
      ).join('');
      Array.from(styleBarEl.querySelectorAll('.kgxc-style-btn')).forEach(b => {
        b.addEventListener('click', () => setStyle(b.getAttribute('data-style-id')));
      });
    }
    function syncStyleBtns(activeId) {
      currentStyleId = activeId;
      Array.from(styleBarEl.querySelectorAll('.kgxc-style-btn')).forEach(b => {
        b.classList.toggle('is-active', b.getAttribute('data-style-id') === activeId);
      });
    }
    function setStyle(styleId) {
      if (!styleId) return;
      window.__STYLE_PRESET_OVERRIDE__ = styleId;
      if (window.__DATA__ && window.__DATA__.epMeta) {
        window.__DATA__.epMeta.style_preset = styleId;
      }
      if (typeof window.applyStylePreset === 'function') window.applyStylePreset(styleId);
      syncStyleBtns(styleId);
      lastRenderedKey = '';
      paintAt(curT);
    }
    renderStyleBar();

    // "+ 拓展风格" Modal handlers
    const addStyleBtn = document.getElementById('kgxc-add-style');
    const closeModalBtn = document.getElementById('kgcs-close');
    const applyCustomBtn = document.getElementById('kgcs-apply');
    const exportCustomBtn = document.getElementById('kgcs-export');
    const cmdBox = document.getElementById('kgcs-cmd');

    function readModalSpec() {
      const rawId = (document.getElementById('kgcs-id').value || 'custom-style').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'custom-style';
      const name = (document.getElementById('kgcs-name').value || rawId).trim();
      const base = document.getElementById('kgcs-base').value || 'editorial-print';
      const fontDisplay = document.getElementById('kgcs-font').value || undefined;
      const canvas = document.getElementById('kgcs-canvas').value || '#F6EFE2';
      const surface = document.getElementById('kgcs-surface').value || '#FFFDF8';
      const ink = document.getElementById('kgcs-ink').value || '#1F1B16';
      const accent = document.getElementById('kgcs-accent').value || '#A82A2A';
      const css = document.getElementById('kgcs-css').value || '';
      return {
        schema: 'kgxc-custom-style/1',
        id: rawId,
        name,
        short_name: name.slice(0, 6),
        base,
        medium: '用户本机拓展视觉风格（基于 ' + base + '）',
        accent,
        fontDisplay,
        light: { canvas, surface, ink, stage_bg: canvas },
        css,
        created_at: new Date().toISOString(),
      };
    }
    function persistAndApplyCustom(spec) {
      customMap.set(spec.id, spec);
      if (typeof window.registerCustomStylePreset === 'function') window.registerCustomStylePreset(spec);
      try {
        const list = Array.from(customMap.values()).filter(x => !x._source_file);
        localStorage.setItem(LS_KEY, JSON.stringify(list));
      } catch {}
      renderStyleBar();
      setStyle(spec.id);
    }
    addStyleBtn.addEventListener('click', () => {
      setPlaying(false);
      modalBackdrop.classList.add('is-open');
    });
    closeModalBtn.addEventListener('click', () => modalBackdrop.classList.remove('is-open'));
    modalBackdrop.addEventListener('click', e => { if (e.target === modalBackdrop) modalBackdrop.classList.remove('is-open'); });
    applyCustomBtn.addEventListener('click', () => {
      const spec = readModalSpec();
      persistAndApplyCustom(spec);
      modalBackdrop.classList.remove('is-open');
    });
    exportCustomBtn.addEventListener('click', () => {
      const spec = readModalSpec();
      persistAndApplyCustom(spec);
      const blob = new Blob([JSON.stringify(spec, null, 2) + '\\n'], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = spec.id + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      cmdBox.style.display = 'block';
      cmdBox.textContent = '已下载 ' + spec.id + '.json！保存到本机永久风格库（任选其一）：\\n1) 直接拖入目录：' + localDirHint + '\\n2) 终端导入：node "' + (PREVIEW.manageStylesScript || 'scripts/manage_styles.mjs') + '" import ~/Downloads/' + spec.id + '.json';
    });

    window.__PREVIEW_API__ = {
      seekTo,
      setStyle,
      registerCustomStyle(spec) { persistAndApplyCustom(spec); },
      setHudVisible(vis) {
        hud.classList.toggle('is-hidden', !vis);
        hud.style.display = vis ? '' : 'none';
        hint.style.display = vis ? '' : 'none';
        if (!vis) {
          vp.style.transform = 'none';
          vp.style.marginBottom = '0px';
          vp.style.borderRadius = '0px';
          vp.style.boxShadow = 'none';
        } else {
          vp.style.borderRadius = '14px';
          fitViewport();
        }
      },
      segments,
      bridges,
      fps,
      totalDur,
    };

    window.addEventListener('resize', fitViewport);
    fitViewport();
    paintAt(0.2);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
</script>`;
}

function discoverCoursePalette(explicitPath, ...hints) {
  const candidates = [];
  if (explicitPath) candidates.push(path.resolve(explicitPath));
  for (const h of hints) {
    if (!h) continue;
    let cur = path.resolve(h);
    if (fs.existsSync(cur) && fs.statSync(cur).isFile()) cur = path.dirname(cur);
    for (let d = 0; d < 4; d++) {
      candidates.push(path.join(cur, 'palette-plan.json'));
      candidates.push(path.join(cur, 'project', 'palette-plan.json'));
      const parent = path.dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  }
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      try {
        const obj = JSON.parse(fs.readFileSync(p, 'utf8'));
        const pal = obj?.palette || (obj?.canvas && obj?.accent ? obj : null);
        if (pal && pal.canvas && pal.accent) return pal;
      } catch {}
    }
  }
  return null;
}

export function buildLivePreview(options) {
  const {
    htmlPath,
    outPath,
    audioDir = null,
    metaJson = null,
    blueprintPath = null,
    palettePath = null,
    logoPath = null,
    kgOrigPath = null,
    stylePreset = null,
    fps = 30,
    embedAudio = false,
    skillDir = SKILL_DIR,
  } = options;

  const absHtml = path.resolve(htmlPath);
  const absOut = path.resolve(outPath);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });

  const actorsJs = fs.readFileSync(path.join(skillDir, 'workbench/motion/actors_v3_cute.js'), 'utf8');
  const metaphorsJs = fs.readFileSync(path.join(skillDir, 'workbench/motion/visual_metaphors.js'), 'utf8');
  const directorJs = fs.readFileSync(path.join(skillDir, 'workbench/motion/director_stage.js'), 'utf8');
  const webMotionPath = path.join(skillDir, 'workbench/motion/web_motion_v10.js');
  const webMotionJs = fs.existsSync(webMotionPath) ? fs.readFileSync(webMotionPath, 'utf8') : '';
  const DS = loadDirectorStageInNode(directorJs);

  let html = fs.readFileSync(absHtml, 'utf8');
  html = html
    .replace('__ACTORS_CUTE_JS__', () => actorsJs)
    .replace('__VISUAL_METAPHORS_JS__', () => metaphorsJs)
    .replace('__DIRECTOR_STAGE_JS__', () => directorJs)
    .replace('__WEB_MOTION_V10_JS__', () => webMotionJs);

  const resolvedLogoPath = [
    logoPath,
    path.join(skillDir, 'assets/brand/kgxc-logo-cropped.png'),
    path.join(skillDir, 'assets/brand/kgxc/kgxc-logo.png'),
    path.join(skillDir, 'assets/brand/kgxc-logo.png'),
    path.join(skillDir, 'assets/profiles/kgxc/kgxc-logo.png'),
  ].find(p => p && fs.existsSync(p)) || null;
  const resolvedKgOrigPath = [
    kgOrigPath,
    path.join(skillDir, 'assets/profiles/kgxc/kg-original.png'),
  ].find(p => p && fs.existsSync(p)) || null;

  if (html.includes('__LOGO_DATA_URI__') && resolvedLogoPath) {
    html = html.replaceAll('__LOGO_DATA_URI__', `data:image/png;base64,${fs.readFileSync(resolvedLogoPath).toString('base64')}`);
  }
  if (html.includes('__KG_ORIG_DATA_URI__') && resolvedKgOrigPath) {
    html = html.replaceAll('__KG_ORIG_DATA_URI__', `data:image/png;base64,${fs.readFileSync(resolvedKgOrigPath).toString('base64')}`);
  }

  const epMeta = metaJson && fs.existsSync(metaJson)
    ? JSON.parse(fs.readFileSync(metaJson, 'utf8'))
    : { ep_id: 'pilot', ep_label: '样板动效预览', short_title: '实时 HTML 交互预演' };
  if (!epMeta.pal && !epMeta.palette) {
    const autoPal = discoverCoursePalette(palettePath, absHtml, audioDir, absOut);
    if (autoPal) epMeta.pal = autoPal;
  }

  let manifest = null;
  let subs = [];
  let audioSrc = null;
  if (audioDir && fs.existsSync(path.join(audioDir, 'audio_manifest.json'))) {
    manifest = JSON.parse(fs.readFileSync(path.join(audioDir, 'audio_manifest.json'), 'utf8'));
    subs = parseSrt(path.join(audioDir, 'body.srt'));
    const wavPath = manifest.mix_wav && fs.existsSync(manifest.mix_wav)
      ? manifest.mix_wav
      : path.join(audioDir, 'mix.wav');
    if (fs.existsSync(wavPath)) {
      if (embedAudio) {
        audioSrc = `data:audio/wav;base64,${fs.readFileSync(wavPath).toString('base64')}`;
      } else {
        audioSrc = 'file://' + encodeURI(path.resolve(wavPath));
      }
    }
  } else {
    // Silent instant preview fallback: infer scene IDs from SCENE_RENDERERS keys (5s each)
    const blockMatch = html.match(/SCENE_RENDERERS\s*=\s*\{([\s\S]*?)\n\s*\};/);
    const keys = [];
    if (blockMatch) {
      for (const m of blockMatch[1].matchAll(/^\s{2,6}([A-Za-z0-9_]+)\s*:/gm)) {
        if (!keys.includes(m[1])) keys.push(m[1]);
      }
    }
    const sceneIds = keys.length ? keys : ['scene_01'];
    const secPerScene = 5.0;
    const lines = [];
    sceneIds.forEach((sid, idx) => {
      const s0 = idx * secPerScene;
      lines.push({
        id: `P${idx + 1}_1`, scene_id: sid, layout_kind: 'kinetic_metaphor',
        start: s0, speech_start: s0 + 0.15, end: s0 + secPerScene * 0.5,
        text: `实时动效预览 ${sid} 前半段`, params: { step: 1 },
      });
      lines.push({
        id: `P${idx + 1}_2`, scene_id: sid, layout_kind: 'kinetic_metaphor',
        start: s0 + secPerScene * 0.5, speech_start: s0 + secPerScene * 0.5 + 0.1, end: s0 + secPerScene,
        text: `实时动效预览 ${sid} 后半段`, params: { step: 2 },
      });
    });
    manifest = { total_duration: sceneIds.length * secPerScene, lines };
    subs = lines.map(ln => ({ start: ln.speech_start, end: ln.end - 0.05, text: ln.text }));
  }

  const partition = DS.partitionSceneFrames(manifest.lines, manifest.total_duration, fps);
  let resolvedTransitions = epMeta?.transitions || null;
  if (!resolvedTransitions && blueprintPath && fs.existsSync(blueprintPath)) {
    const bp = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));
    if (Array.isArray(bp?.scenes)) resolvedTransitions = bp.scenes;
  }
  const transitionPlan = typeof DS.planSceneTransitions === 'function'
    ? DS.planSceneTransitions(partition.segments, {
      transitions: resolvedTransitions,
      auto: true,
      preserveChrome: true,
    })
    : { bridges: [] };

  const styleCatalog = loadAllStyles(skillDir);
  if (stylePreset) epMeta.style_preset = stylePreset;

  const payload = {
    fps,
    audioSrc,
    segments: partition.segments,
    bridges: transitionPlan.bridges || [],
    localStylesDir: styleCatalog.localDir,
    manageStylesScript: path.join(skillDir, 'scripts', 'manage_styles.mjs'),
    builtinStyles: styleCatalog.builtin.map(s => ({ id: s.id, label: s.short_name || s.name || s.id })),
    renderData: {
      epMeta,
      totalDuration: manifest.total_duration,
      lines: manifest.lines,
      subs,
      customStylePresets: styleCatalog.custom,
    },
  };

  const safeJson = JSON.stringify(payload).replace(/<\/script>/gi, '<\\/script>');
  const overlay = buildPreviewOverlayCode(safeJson);
  const finalHtml = html.includes('</body>')
    ? html.replace('</body>', `${overlay}\n</body>`)
    : `${html}\n${overlay}`;

  fs.writeFileSync(absOut, finalHtml, 'utf8');
  return {
    out: absOut,
    scenes: partition.segments.length,
    bridges: (transitionPlan.bridges || []).length,
    duration: manifest.total_duration,
    fps,
    has_audio: Boolean(audioSrc),
  };
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--html') opts.htmlPath = argv[++i];
    else if (a === '--out') opts.outPath = argv[++i];
    else if (a === '--audio-dir') opts.audioDir = argv[++i];
    else if (a === '--meta-json') opts.metaJson = argv[++i];
    else if (a === '--blueprint') opts.blueprintPath = argv[++i];
    else if (a === '--palette') opts.palettePath = argv[++i];
    else if (a === '--logo') opts.logoPath = argv[++i];
    else if (a === '--kg-orig') opts.kgOrigPath = argv[++i];
    else if (a === '--fps') opts.fps = parseInt(argv[++i], 10);
    else if (a === '--style') opts.stylePreset = argv[++i];
    else if (a === '--embed-audio') opts.embedAudio = true;
  }
  return opts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const cli = parseArgs(process.argv.slice(2));
  if (!cli.htmlPath || !cli.outPath) {
    console.error('Usage: node build_live_preview.mjs --html <director.html> --out <pilot_preview.html> [--audio-dir <dir>] [--meta-json <meta.json>] [--blueprint <bp.json>] [--fps 30] [--embed-audio]');
    process.exit(2);
  }
  const summary = buildLivePreview(cli);
  console.log(JSON.stringify(summary, null, 2));
}
