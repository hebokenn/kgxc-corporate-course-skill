#!/usr/bin/env node
/**
 * build_scene_preview.mjs — v2.2.0 Modular Per-Scene Fullscreen HTML Preview Assembler
 *
 * Lets the director author ONE bespoke scene per file (`scenes/<scene_id>.js`), preview each
 * fragment full-viewport in browser BEFORE audio synthesis or MP4 rendering, iterate on any
 * single scene independently, and seamlessly assemble all approved scenes into the exact same
 * `director.html` used for final TTS + MP4 rendering.
 *
 * Usage:
 *   node build_scene_preview.mjs \
 *     --scenes-dir <dir> --lines-json <lines.json> --meta-json <meta.json> --out-dir <out> \
 *     [--scenes sc01_open,sc02_what] [--audio-dir <dir>] [--blueprint <bp.json>] \
 *     [--style apple-liquid-glass] [--per-scene] [--fps 30]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildLivePreview } from './build_live_preview.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_DIR = path.resolve(__dirname, '..');

const SCENE_HELPERS_PREAMBLE = `
  const SCENE_RENDERERS = {};
  function registerScene(id, renderer) {
    SCENE_RENDERERS[id] = renderer;
  }
  function atStep(steps, num, fallback) {
    const hit = Array.isArray(steps) ? steps[num - 1] : (steps && (steps[num] || steps[String(num)]));
    if (hit && Number.isFinite(hit.speechStart)) return hit.speechStart;
    if (hit && Number.isFinite(hit.start)) return hit.start;
    return Number(fallback ?? 0);
  }
  function endStep(steps, num, fallback) {
    const hit = Array.isArray(steps) ? steps[num - 1] : (steps && (steps[num] || steps[String(num)]));
    if (hit && Number.isFinite(hit.speechEnd)) return hit.speechEnd;
    if (hit && Number.isFinite(hit.end)) return hit.end;
    return Number(fallback ?? 0);
  }
  function renderSceneShell(id, kicker, titleHtml, bodyHtml, rightBadgeHtml) {
    const head =
      '<div class="l1-head" style="display:flex;justify-content:space-between;align-items:flex-end;gap:24px;">' +
      '<div style="min-width:0;flex:1;">' +
      (kicker ? '<div class="l1-kicker">' + kicker + '</div>' : '') +
      '<div class="l1-title" data-rec="' + id + '_h1">' + titleHtml + '</div>' +
      '</div>' +
      (rightBadgeHtml ? '<div style="flex-shrink:0;">' + rightBadgeHtml + '</div>' : '') +
      '</div>';
    return head + '<div class="stage-body">' + (bodyHtml || '') + '</div>';
  }
`;

function parseArgs(argv) {
  const out = { fps: 30, perScene: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--scenes-dir') out.scenesDir = argv[++i];
    else if (a === '--lines-json') out.linesJson = argv[++i];
    else if (a === '--audio-dir') out.audioDir = argv[++i];
    else if (a === '--meta-json') out.metaJson = argv[++i];
    else if (a === '--blueprint') out.blueprintPath = argv[++i];
    else if (a === '--out-dir') out.outDir = argv[++i];
    else if (a === '--scenes') out.scenes = String(argv[++i] || '').split(',').map(s => s.trim()).filter(Boolean);
    else if (a === '--style') out.stylePreset = argv[++i];
    else if (a === '--thumbs-dir') out.thumbsDir = argv[++i];
    else if (a === '--default-view') out.defaultView = argv[++i];
    else if (a === '--fps') out.fps = parseInt(argv[++i], 10) || 30;
    else if (a === '--per-scene') out.perScene = true;
  }
  return out;
}

function buildNavSpecs(meta, sceneIds) {
  if (Array.isArray(meta?.nav_specs) && meta.nav_specs.length) {
    const set = new Set(sceneIds);
    const filtered = meta.nav_specs
      .map(sp => ({ ...sp, scenes: (sp.scenes || []).filter(s => set.has(s)) }))
      .filter(sp => sp.scenes.length > 0);
    if (filtered.length) return filtered;
  }
  return sceneIds.map((sid, idx) => ({
    label: `${String(idx + 1).padStart(2, '0')} ${sid}`,
    scenes: [sid],
  }));
}

export function buildModularScenePreviews(opts) {
  const scenesDir = path.resolve(opts.scenesDir);
  const outDir = path.resolve(opts.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  const meta = opts.metaJson && fs.existsSync(opts.metaJson)
    ? JSON.parse(fs.readFileSync(opts.metaJson, 'utf8'))
    : { ep_id: 'preview', ep_label: '片段预览', short_title: '一屏铺满动态预览' };

  const allFiles = fs.readdirSync(scenesDir).filter(f => f.endsWith('.js')).sort();
  const sharedFile = allFiles.includes('shared.js') ? path.join(scenesDir, 'shared.js') : null;
  let sceneFiles = allFiles.filter(f => f !== 'shared.js');
  if (Array.isArray(opts.scenes) && opts.scenes.length) {
    const wanted = opts.scenes;
    sceneFiles = wanted.map(id => {
      const f = `${id}.js`;
      if (!fs.existsSync(path.join(scenesDir, f))) {
        throw new Error(`Scene file not found: ${path.join(scenesDir, f)}`);
      }
      return f;
    });
  }
  if (!sceneFiles.length) throw new Error(`No scene .js files found in ${scenesDir}`);

  const sceneIds = sceneFiles.map(f => path.basename(f, '.js'));
  const baseHtml = fs.readFileSync(path.join(SKILL_DIR, 'workbench/motion/director_v11_dom_base.html'), 'utf8');
  const sharedCode = sharedFile ? fs.readFileSync(sharedFile, 'utf8') : '';

  const assembleDirector = (ids, outHtmlPath) => {
    const bodyParts = [SCENE_HELPERS_PREAMBLE, sharedCode];
    for (const sid of ids) {
      const src = fs.readFileSync(path.join(scenesDir, `${sid}.js`), 'utf8');
      bodyParts.push(`\n  /* ---- Scene: ${sid} ---- */\n${src}\n`);
    }
    const navSpecs = buildNavSpecs(meta, ids);
    const assembled = baseHtml
      .replace('__SCENES_JS__', () => bodyParts.join('\n'))
      .replace('__NAV_SPECS__', () => JSON.stringify(navSpecs));
    fs.writeFileSync(outHtmlPath, assembled, 'utf8');
    return outHtmlPath;
  };

  // 1. Combined director.html + fullscreen preview_all.html (exact same source for later MP4)
  const directorAllPath = path.join(outDir, 'director.html');
  assembleDirector(sceneIds, directorAllPath);
  const allPreviewPath = path.join(outDir, 'preview_all.html');
  const allSummary = buildLivePreview({
    htmlPath: directorAllPath,
    outPath: allPreviewPath,
    audioDir: opts.audioDir || null,
    linesJson: opts.linesJson || null,
    filterScenes: sceneIds,
    metaJson: opts.metaJson || null,
    blueprintPath: opts.blueprintPath || null,
    stylePreset: opts.stylePreset || meta.style_preset || null,
    thumbsDir: opts.thumbsDir || null,
    defaultView: opts.defaultView || null,
    fps: opts.fps || 30,
  });

  // 2. Optional per-scene standalone fullscreen HTML previews (preview_<scene_id>.html)
  const perSceneResults = [];
  if (opts.perScene) {
    for (const sid of sceneIds) {
      const tmpDirHtml = path.join(outDir, `_director_${sid}.html`);
      assembleDirector([sid], tmpDirHtml);
      const outScenePreview = path.join(outDir, `preview_${sid}.html`);
      const res = buildLivePreview({
        htmlPath: tmpDirHtml,
        outPath: outScenePreview,
        audioDir: null,
        linesJson: opts.linesJson || null,
        filterScenes: [sid],
        metaJson: opts.metaJson || null,
        blueprintPath: opts.blueprintPath || null,
        stylePreset: opts.stylePreset || meta.style_preset || null,
        fps: opts.fps || 30,
      });
      fs.unlinkSync(tmpDirHtml);
      perSceneResults.push({ scene_id: sid, ...res });
    }
  }

  return {
    director_html: directorAllPath,
    combined_preview: allSummary,
    per_scene_previews: perSceneResults,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const cli = parseArgs(process.argv.slice(2));
  if (!cli.scenesDir || !cli.outDir || (!cli.linesJson && !cli.audioDir)) {
    console.error('Usage: node build_scene_preview.mjs --scenes-dir <dir> --lines-json <lines.json> --meta-json <meta.json> --out-dir <out> [--scenes a,b] [--style <id>] [--per-scene]');
    process.exit(2);
  }
  const report = buildModularScenePreviews(cli);
  console.log(JSON.stringify(report, null, 2));
}
