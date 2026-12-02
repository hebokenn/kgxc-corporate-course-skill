/**
 * DirectorStage v9.0.0 — Shared Cinematic Director Engine for Pilots & Full Episodes.
 *
 * Solves structural failure modes:
 * 1. Dual-Layer Timeline (Scene vs Beat): continuous `sceneT` never resets across sub-beats,
 *    eliminating animation replay/reset loops when a sentence spans multiple beats.
 * 2. Multi-Keyframe Cinematic Camera: real push/pull/pan/shake choreography across a scene
 *    instead of static slides or fake ±12px camera wiggle.
 * 3. Runtime Grounding & Collision Telemetry: records every actor & text/bubble/danmaku rect
 *    per frame so verify_delivery.py --render-audit blocks floating walk, text-over-actor overlap,
 *    PPT box overload (>25%), and dead cameras before delivery.
 * 4. Integer-Frame Scene Partitioning & Audit Merging (v8.3.0): enables per-scene incremental
 *    re-rendering and multi-tab parallel rendering with 100% Gate A telemetry parity.
 * 5. Anti-Redundancy & Visual Diversity Telemetry (v9.0.0): blocks duplicate same-screen data
 *    carriers (chart + repeating KPI rail), double L1 headlines, and repetitive built-in chart
 *    recycling across an episode.
 */
(function (global) {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * clamp(t);
  const EASERS = {
    linear: t => clamp(t),
    easeOut: t => 1 - Math.pow(1 - clamp(t), 3),
    easeInOut: t => { const u = clamp(t); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; },
    easeOutExpo: t => { const u = clamp(t); return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u); },
  };

  function overlapArea(a, b) {
    if (!a || !b) return 0;
    const x1 = Math.max(a.x, b.x);
    const y1 = Math.max(a.y, b.y);
    const x2 = Math.min(a.x + a.w, b.x + b.w);
    const y2 = Math.min(a.y + a.h, b.y + b.h);
    return (x2 > x1 && y2 > y1) ? (x2 - x1) * (y2 - y1) : 0;
  }

  /**
   * Group consecutive beats that share the same `scene_id` into continuous scene spans.
   * Each beat retains its own `beatT`, while `sceneT` advances monotonically across the whole scene.
   */
  function buildSceneIndex(lines = []) {
    const scenes = [];
    const beatToScene = new Array(lines.length);
    let cur = null;
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const sid = ln.scene_id || `${ln.scene || 'scene'}_${i}`;
      if (!cur || cur.scene_id !== sid) {
        cur = {
          scene_id: sid,
          scene: ln.scene || '',
          layout_kind: ln.layout_kind || 'kinetic_metaphor',
          start: Number(ln.start || 0),
          end: Number(ln.end || 0),
          firstBeatIdx: i,
          lastBeatIdx: i,
          beatIndices: [i],
        };
        scenes.push(cur);
      } else {
        cur.end = Math.max(cur.end, Number(ln.end || 0));
        cur.lastBeatIdx = i;
        cur.beatIndices.push(i);
      }
      beatToScene[i] = scenes.length - 1;
    }
    return { scenes, beatToScene };
  }

  /**
   * Resolve current timestamp `t` into both Beat-level and continuous Scene-level timing.
   */
  function resolveTimeline(lines = [], t = 0) {
    if (!lines.length) {
      throw new Error('DirectorStage.resolveTimeline: lines array is empty.');
    }
    const { scenes, beatToScene } = buildSceneIndex(lines);
    let beatIdx = 0;
    for (let i = 0; i < lines.length; i++) {
      const inSpan = i === lines.length - 1 ? (t >= lines[i].start && t <= lines[i].end) : (t >= lines[i].start && t < lines[i].end);
      if (inSpan) { beatIdx = i; break; }
      if (t >= lines[i].start) beatIdx = i;
    }
    const beat = lines[beatIdx];
    const scene = scenes[beatToScene[beatIdx]];
    const beatStart = Number(beat.start || 0);
    const beatEnd = Number(beat.end || beatStart + 0.1);
    const beatDur = Math.max(0.1, beatEnd - beatStart);
    const beatT = Math.max(0, t - beatStart);
    const speechStart = Number(beat.speech_start ?? beatStart);
    const speechEnd = Math.max(speechStart + 0.08, Number(beat.speech_end ?? beatEnd));
    const speechT = Math.max(0, t - speechStart);
    const speechDur = Math.max(0.08, speechEnd - speechStart);
    const sceneDur = Math.max(0.1, scene.end - scene.start);
    const sceneT = Math.max(0, t - scene.start);
    const sceneBeatIndex = beatIdx - scene.firstBeatIdx;
    return {
      t,
      beatIdx,
      beat,
      beatId: beat.id || `beat_${beatIdx}`,
      beatT,
      beatDur,
      beatU: clamp(beatT / beatDur),
      speechStart,
      speechEnd,
      speechT,
      speechDur,
      speechU: clamp(speechT / speechDur),
      sceneId: scene.scene_id,
      sceneName: scene.scene,
      layoutKind: beat.layout_kind || scene.layout_kind || 'kinetic_metaphor',
      sceneStart: scene.start,
      sceneEnd: scene.end,
      sceneT,
      sceneDur,
      sceneU: clamp(sceneT / sceneDur),
      isSceneEntry: sceneBeatIndex === 0,
      sceneBeatIndex,
      sceneBeatCount: scene.beatIndices.length,
    };
  }

  /**
   * Locate the speaking timestamp of `phrase` inside `beat` (in sceneT coordinates when sceneStart > 0).
   * Guarantees the returned trigger is never earlier than the beat's actual vocal onset (`speech_start`).
   */
  function phraseTime(beat, phrase = '', sceneStart = 0, leadPad = 0) {
    if (!beat) return 0;
    const sStart = Number(beat.speech_start ?? beat.start ?? 0);
    const sEnd = Math.max(sStart + 0.08, Number(beat.speech_end ?? beat.end ?? sStart + 0.5));
    const floorT = Math.max(0, sStart - sceneStart);
    const ph = String(phrase || '').trim();
    if (!ph) return Math.max(floorT, sStart - sceneStart + leadPad);
    if (beat.anchors && beat.anchors[ph] != null) {
      return Math.max(floorT, Number(beat.anchors[ph]) - sceneStart + leadPad);
    }
    const raw = String(beat.text || '');
    const weights = [];
    const cleanChars = [];
    const cleanToRaw = [];
    const majorPunct = new Set(['，', '。', '！', '？', '；', '：', '—', ',', '.', '!', '?', ';', ':']);
    const punctRe = /[\p{P}\p{S}]/u;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (/\s/.test(ch)) {
        weights.push(0.15);
      } else if (punctRe.test(ch)) {
        weights.push(majorPunct.has(ch) ? 0.75 : 0.25);
      } else {
        weights.push(1.0);
        cleanChars.push(ch.toLowerCase());
        cleanToRaw.push(i);
      }
    }
    const totalW = weights.reduce((a, b) => a + b, 0) || 1;
    const cum = [];
    let acc = 0;
    for (const w of weights) {
      cum.push(acc / totalW);
      acc += w;
    }
    const cleanPh = ph.replace(/[\s\p{P}\p{S}]/gu, '').toLowerCase();
    const pos = cleanPh ? cleanChars.join('').indexOf(cleanPh) : -1;
    if (pos < 0) return Math.max(floorT, sStart - sceneStart + leadPad);
    const rawIdx = cleanToRaw[pos];
    const absT = sStart + (sEnd - sStart) * cum[rawIdx] + leadPad;
    return Math.max(floorT, absT - sceneStart);
  }

  /**
   * Explicit rock-steady camera for summary_board / reading boards (zero sway, zero drift).
   */
  function steadyCamera() {
    return { x: 0, y: 0, zoom: 1, rot: 0, steady: true };
  }

  /**
   * Evaluate a multi-keyframe cinematic camera track at `sceneT`.
   * Keyframe shape: { at: seconds, x, y, zoom, rot?, ease?, hold?, holdUntil?, shakeAmp?, shakeFreq? }
   * Use `hold` or `holdUntil` so the camera glides purposefully into place and then locks steady during reading.
   */
  function evalCamera(keyframes = [], sceneT = 0, globalT = sceneT) {
    if (!Array.isArray(keyframes) || keyframes.length === 0) {
      return { x: 0, y: 0, zoom: 1, rot: 0 };
    }
    const rawSorted = keyframes.slice().sort((a, b) => (a.at || 0) - (b.at || 0));
    const sorted = [];
    for (let i = 0; i < rawSorted.length; i++) {
      const k = rawSorted[i];
      const at = Number(k.at || 0);
      sorted.push(k);
      let holdEnd = null;
      if (k.holdUntil != null && Number(k.holdUntil) > at + 0.001) {
        holdEnd = Number(k.holdUntil);
      } else if (k.hold != null && Number(k.hold) > 0.001) {
        holdEnd = at + Number(k.hold);
      }
      if (holdEnd != null) {
        const nextAt = i + 1 < rawSorted.length ? Number(rawSorted[i + 1].at || 0) : Infinity;
        const clampedEnd = Math.min(holdEnd, nextAt - 0.001);
        if (clampedEnd > at + 0.001) {
          sorted.push({
            at: clampedEnd,
            x: k.x || 0,
            y: k.y || 0,
            zoom: k.zoom ?? 1,
            rot: k.rot || 0,
            ease: 'linear',
            shakeAmp: 0,
          });
        }
      }
    }
    if (sceneT <= (sorted[0].at || 0)) {
      const k = sorted[0];
      return { x: k.x || 0, y: k.y || 0, zoom: k.zoom ?? 1, rot: k.rot || 0 };
    }
    const last = sorted[sorted.length - 1];
    if (sceneT >= (last.at || 0)) {
      return { x: last.x || 0, y: last.y || 0, zoom: last.zoom ?? 1, rot: last.rot || 0 };
    }
    let a = sorted[0], b = sorted[1];
    for (let i = 0; i < sorted.length - 1; i++) {
      if (sceneT >= (sorted[i].at || 0) && sceneT <= (sorted[i + 1].at || 0)) {
        a = sorted[i];
        b = sorted[i + 1];
        break;
      }
    }
    const span = Math.max(0.001, (b.at || 0) - (a.at || 0));
    const easeFn = EASERS[b.ease || 'easeInOut'] || EASERS.easeInOut;
    const u = easeFn((sceneT - (a.at || 0)) / span);
    const shakeAmp = b.shakeAmp || 0;
    const shake = shakeAmp > 0 ? Math.sin(globalT * (b.shakeFreq || 26)) * shakeAmp * Math.sin(u * Math.PI) : 0;
    return {
      x: lerp(a.x || 0, b.x || 0, u) + shake,
      y: lerp(a.y || 0, b.y || 0, u),
      zoom: lerp(a.zoom ?? 1, b.zoom ?? 1, u),
      rot: lerp(a.rot || 0, b.rot || 0, u),
    };
  }

  /**
   * Build continuous chapter navigation segments directly from `lines` audio timeline.
   * Each spec: { id?, label, scenes: ['sc01_...', ...] } (or explicit start/end).
   * Eliminates hardcoded percentages or mismatched segment boundaries.
   */
  function buildNavSegments(lines = [], chapterSpecs = [], totalDuration = null) {
    if (!Array.isArray(chapterSpecs) || chapterSpecs.length < 2) {
      throw new Error('DirectorStage.buildNavSegments: chapterSpecs must contain at least 2 chapter segments.');
    }
    const { scenes } = buildSceneIndex(lines);
    const byScene = new Map(scenes.map(sc => [sc.scene_id, sc]));
    const lastLineEnd = lines.length ? Number(lines[lines.length - 1].end || 0) : 0;
    const total = Number(totalDuration ?? lastLineEnd) || lastLineEnd || 1;
    const raw = chapterSpecs.map((spec, idx) => {
      let start = spec.start != null ? Number(spec.start) : Infinity;
      let end = spec.end != null ? Number(spec.end) : -Infinity;
      if (Array.isArray(spec.scenes) && spec.scenes.length) {
        for (const sid of spec.scenes) {
          const sc = byScene.get(sid);
          if (sc) {
            start = Math.min(start, sc.start);
            end = Math.max(end, sc.end);
          }
        }
      }
      if (!Number.isFinite(start) || !Number.isFinite(end)) {
        throw new Error(`DirectorStage.buildNavSegments: segment "${spec.label || idx}" matched no scenes in lines.`);
      }
      return {
        id: spec.id || `seg_${idx + 1}`,
        label: String(spec.label || `第${idx + 1}段`),
        start: Number(start.toFixed(3)),
        end: Number(end.toFixed(3)),
      };
    });
    // Stitch small inter-scene gaps cleanly so `t` always belongs unambiguously to one segment
    raw[0].start = 0;
    for (let i = 1; i < raw.length; i++) {
      raw[i - 1].end = raw[i].start;
    }
    raw[raw.length - 1].end = Math.max(raw[raw.length - 1].end, total);
    return raw;
  }

  const ALLOWED_BUSINESS_ENGLISH = new Set([
    'iphone', 'ipad', 'mac', 'macbook', 'imac', 'apple', 'applecare', 'airpods', 'watch',
    'mycoach', 'nps', 'wow', 'sop', 'kpi', 'vip', 'smb', 'a4', 'kg', 'kgxc', 'qr',
    'app', 'apps', 'ai', 'crm', 'pos', 'sku', 'o2o', 'b2b', 'b2c', 'ios', 'macos', 'ipados',
    'usb', 'usb-c', 'srt', 'mp4', 'pdf', 'ppt', 'pptx', 'docx', 'html', 'wcag', 'tts',
    'ceo', 'hr', 'it', 'ok', 'vs', 'pro', 'max', 'mini', 'plus', 'air', 'ultra', 'studio',
    'icloud', 'facetime', 'imessage', 'airdrop', 'siri', 'id', 'appleid', 'live', 'photo',
    'livephoto', 'qwen', 'qwen3', 'r5', 'r8', 'oled', 'hdmi', 'wifi', 'wi-fi', 'esim',
  ]);

  const DECORATIVE_ENGLISH_TEMPLATE_WORDS = new Set([
    'step', 'layer', 'pillar', 'drill', 'handout', 'workbook', 'checklist', 'summary',
    'insight', 'insights', 'takeaway', 'takeaways', 'roadmap', 'playbook', 'framework',
    'overview', 'module', 'section', 'chapter', 'agenda', 'cadence', 'fulcrum',
    'roleplay', 'transparency', 'highlight', 'highlights', 'principle', 'principles',
  ]);

  const SMALL_FONT_EXEMPT_KINDS = new Set([
    'progress_bar', 'badge', 'micro', 'footnote', 'axis', 'prop_ui',
  ]);

  /**
   * Detect decorative ALL-CAPS English headers/labels in Chinese training visuals
   * (e.g. "TRANSPARENCY KEYS", "ROOT CAUSE", "DRILL 01", "PILLAR 01", "STEP 02"),
   * while allowing legitimate product/feature names ("True Tone", "Find My", "Genius Bar")
   * and technical/business acronyms ("OLED", "HDMI", "NPS", "WOW", "AppleCare+").
   */
  function detectDecorativeEnglish(text, allowTerms = []) {
    const raw = String(text || '').trim();
    if (!raw) return [];
    const allowed = new Set(ALLOWED_BUSINESS_ENGLISH);
    for (const term of Array.isArray(allowTerms) ? allowTerms : []) {
      const k = String(term || '').trim().toLowerCase();
      if (k) allowed.add(k);
    }
    const found = [];
    // 1. Multi-word ALL-CAPS phrases (e.g. "TRANSPARENCY KEYS", "ROOT CAUSE", "HIGH-SCORE SCRIPT", "20-MINUTE ROLEPLAY DECK")
    const capsSpans = raw.match(/[A-Z0-9][A-Z0-9+'-]*(?:\s+[A-Z0-9][A-Z0-9+'-]*)+/g) || [];
    for (const sp of capsSpans) {
      const words = sp.split(/\s+/).filter(w => /[A-Z]{2,}/.test(w));
      const nonAllowed = words.filter(w => !allowed.has(w.toLowerCase().replace(/\+$/, '')));
      if (nonAllowed.length >= 2) found.push(sp.trim());
    }
    // 2. Single ALL-CAPS layout-template boilerplate labels (e.g. "STEP 02", "DRILL 01", "PILLAR 01", "HANDOUT")
    const caps = raw.match(/\b[A-Z]{4,}\b/g) || [];
    for (const tok of caps) {
      const low = tok.toLowerCase();
      if (DECORATIVE_ENGLISH_TEMPLATE_WORDS.has(low) && !allowed.has(low) && !found.some(f => f.includes(tok))) {
        found.push(tok);
      }
    }
    return Array.from(new Set(found));
  }

  /**
   * Shared episode-wide visual diversity & anti-rigidity evaluator (used by both finalize & mergeFrameAudits).
   */
  function evaluateVisualPatternViolations(patternEntries = []) {
    const BUILTIN_SINGLE_USE_CHARTS = new Set([
      'sculpture_bar', 'vertical_bar', 'horizontal_bars', 'horizontal_spotlight_bars',
      'pictogram_grid', 'journey_funnel', 'kpi_rail', 'pie_chart', 'donut_chart',
    ]);
    const violations = [];
    const counts = new Map();
    const skeletonCounts = new Map();
    let nonStoreWithSkeleton = 0;
    let prevNonStore = null;
    let consecSkeleton = '';
    let consecSkeletonScenes = [];

    for (const entry of patternEntries) {
      if (!entry || !entry.pattern) continue;
      const p = String(entry.pattern).toLowerCase();
      const sk = String(entry.skeleton || '').toLowerCase();
      const isCustom = p.startsWith('custom:') || p.startsWith('custom_');
      if (!isCustom && BUILTIN_SINGLE_USE_CHARTS.has(p)) {
        const seen = counts.get(p) || [];
        seen.push(entry.scene_id);
        counts.set(p, seen);
      }
      if (entry.layout_kind !== 'cinematic_store') {
        if (
          prevNonStore
          && prevNonStore.scene_id !== entry.scene_id
          && prevNonStore.pattern === p
          && sk
          && prevNonStore.skeleton === sk
        ) {
          violations.push({
            kind: 'adjacent_template_clone',
            scene_id: entry.scene_id,
            prev_scene_id: prevNonStore.scene_id,
            pattern: p,
            skeleton: sk,
            reason: `相邻非实景场景 ${prevNonStore.scene_id} 与 ${entry.scene_id} 复用了完全相同的构图骨架(${sk})与主视觉形态(${p})`,
          });
        }
        if (sk) {
          nonStoreWithSkeleton++;
          const skList = skeletonCounts.get(sk) || [];
          skList.push(entry.scene_id);
          skeletonCounts.set(sk, skList);
          if (sk === consecSkeleton) {
            consecSkeletonScenes.push(entry.scene_id);
            if (consecSkeletonScenes.length === 3) {
              violations.push({
                kind: 'consecutive_skeleton_limit',
                skeleton: sk,
                scene_ids: consecSkeletonScenes.slice(),
                reason: `非实景场景连续 3 场复用同一版式骨架 "${sk}"（${consecSkeletonScenes.join(', ')}），请切换居中留白/全宽流程/上下分层/镜像分工等构图避免画面死板`,
              });
            }
          } else {
            consecSkeleton = sk;
            consecSkeletonScenes = [entry.scene_id];
          }
        } else {
          consecSkeleton = '';
          consecSkeletonScenes = [];
        }
        prevNonStore = entry;
      }
    }
    for (const [pattern, sceneIds] of counts.entries()) {
      if (sceneIds.length > 1) {
        violations.push({
          kind: 'chart_repeat_limit',
          pattern,
          scene_ids: sceneIds,
          count: sceneIds.length,
          reason: `同一集内内置图表原语 "${pattern}" 重复出现 ${sceneIds.length} 次（上限 1 次）：${sceneIds.join(', ')}，请改用其他数据图形或按业务定制原生图形`,
        });
      }
    }
    if (nonStoreWithSkeleton >= 4) {
      for (const [sk, sceneIds] of skeletonCounts.entries()) {
        if (sceneIds.length / nonStoreWithSkeleton > 0.5) {
          violations.push({
            kind: 'skeleton_dominance_limit',
            skeleton: sk,
            scene_ids: sceneIds,
            ratio: Number((sceneIds.length / nonStoreWithSkeleton).toFixed(3)),
            reason: `版式骨架 "${sk}" 在非实景场景中占比过高（${sceneIds.length}/${nonStoreWithSkeleton} > 50%），请在居中留白、全宽流程、上下分层与左右交替间切换构图`,
          });
        }
      }
    }
    return violations;
  }

  /**
   * Runtime frame auditor: collects actor motion, text-actor collisions, layout mix,
   * segmented progress bar telemetry, and camera trajectory for verify_delivery.py --render-audit.
   */
  function createFrameAuditor(opts = {}) {
    const overlapTolerancePx2 = opts.overlapTolerancePx2 ?? 64;
    const floatingMovePx = opts.floatingMovePx ?? 10;
    const captionTopY = opts.captionTopY ?? 942;
    const revealLeadToleranceSec = opts.revealLeadToleranceSec ?? 0.08;
    let cur = null;
    const prevActorsByScene = new Map();
    const floatingViolations = [];
    const overlapViolations = [];
    const replayViolations = [];
    const prematureRevealViolations = [];
    const infoOverwriteViolations = [];
    const floatingPropViolations = [];
    const rapidCardFlipViolations = [];
    const redundantDataViolations = [];
    const doubleHeadlineViolations = [];
    const decorativeEnglishViolations = [];
    const smallFontViolations = [];
    const translucentOverlayViolations = [];
    const seenPrematureKeys = new Set();
    const seenOverwriteKeys = new Set();
    const seenFloatingPropKeys = new Set();
    const seenRedundantDataKeys = new Set();
    const seenDoubleHeadlineKeys = new Set();
    const seenDecorativeEnglishKeys = new Set();
    const seenSmallFontKeys = new Set();
    const seenTranslucentOverlayKeys = new Set();
    const seenMetricSlotsByScene = new Map();
    const seenPersistentTextsByScene = new Map();
    const panelTimelineByScene = new Map();
    const visualPatternsByScene = new Map();
    const beatLayouts = new Map();
    const beatOrder = [];
    const sceneCameras = new Map();
    const lastSceneTByScene = new Map();
    let totalFrames = 0;
    let progressBarInfo = null;
    const visitedNavSegments = new Set();

    function flushFrame() {
      if (!cur) return;
      // 1. Check floating walk (horizontal displacement within same scene without grounded walkState)
      const prevMap = prevActorsByScene.get(cur.sceneId) || new Map();
      const nextMap = new Map();
      for (const act of cur.actors) {
        const prev = prevMap.get(act.id);
        if (prev) {
          const dx = Math.abs(act.x - prev.x);
          if (dx > floatingMovePx && !act.groundedWalk && !prev.groundedWalk) {
            floatingViolations.push({
              frame: cur.frame,
              t: Number(cur.t.toFixed(3)),
              scene_id: cur.sceneId,
              beat_id: cur.beatId,
              actor: act.id,
              dx: Number(dx.toFixed(1)),
              reason: 'Actor moved horizontally without grounded walkState (floating walk)',
            });
          }
        }
        nextMap.set(act.id, act);
      }
      prevActorsByScene.set(cur.sceneId, nextMap);

      // 2. Check text-actor overlap, caption-zone intrusion & bubble vocal-onset sync
      for (const txt of cur.texts) {
        if (txt.kind === 'bubble' && cur.speechStart != null && cur.t < cur.speechStart - revealLeadToleranceSec) {
          const key = `${cur.sceneId}|${cur.beatId}|bubble|${txt.id}`;
          if (!seenPrematureKeys.has(key)) {
            seenPrematureKeys.add(key);
            prematureRevealViolations.push({
              frame: cur.frame,
              t: Number(cur.t.toFixed(3)),
              target_t: Number(cur.speechStart.toFixed(3)),
              lead_sec: Number((cur.speechStart - cur.t).toFixed(3)),
              scene_id: cur.sceneId,
              beat_id: cur.beatId,
              item_id: txt.id,
              reason: 'Speaker bubble appeared before actual vocal onset (speech_start)',
            });
          }
        }
        for (const act of cur.actors) {
          const hitHead = overlapArea(txt.rect, act.headRect);
          const hitBody = overlapArea(txt.rect, act.bodyRect);
          if (hitHead > overlapTolerancePx2 || hitBody > overlapTolerancePx2) {
            overlapViolations.push({
              frame: cur.frame,
              t: Number(cur.t.toFixed(3)),
              scene_id: cur.sceneId,
              beat_id: cur.beatId,
              text_id: txt.id,
              text_kind: txt.kind,
              actor: act.id,
              overlap_px2: Math.round(Math.max(hitHead, hitBody)),
            });
          }
        }
        if (txt.kind !== 'caption' && txt.kind !== 'progress' && (txt.rect.y + txt.rect.h) > captionTopY) {
          overlapViolations.push({
            frame: cur.frame,
            t: Number(cur.t.toFixed(3)),
            scene_id: cur.sceneId,
            beat_id: cur.beatId,
            text_id: txt.id,
            text_kind: txt.kind,
            actor: 'caption_safe_zone',
            overlap_px2: Math.round((txt.rect.y + txt.rect.h - captionTopY) * txt.rect.w),
          });
        }
      }
      // 3. v9.0.0: Check same-frame duplicate data carriers (chart + repeating KPI cards) & double L1 headlines
      const byFingerprint = new Map();
      for (const dc of cur.dataCarriers) {
        if (!dc.fp) continue;
        const prev = byFingerprint.get(dc.fp);
        if (prev && prev.carrierId !== dc.carrierId) {
          const key = `${cur.sceneId}|redundant|${dc.fp}|${[prev.carrierId, dc.carrierId].sort().join('+')}`;
          if (!seenRedundantDataKeys.has(key)) {
            seenRedundantDataKeys.add(key);
            redundantDataViolations.push({
              frame: cur.frame,
              t: Number(cur.t.toFixed(3)),
              scene_id: cur.sceneId,
              beat_id: cur.beatId,
              carriers: [prev.carrierId, dc.carrierId],
              kinds: [prev.kind, dc.kind],
              fingerprint: dc.fp,
              reason: '同屏出现两套载体复述同一组数据（如主图与辅助卡片重复），请删除重复载体并改用主图居中留白或“证据 + 高一维洞察”分工（不限左右方位）',
            });
          }
        } else if (!prev) {
          byFingerprint.set(dc.fp, dc);
        }
      }
      if (cur.headlines.size >= 2) {
        const ids = Array.from(cur.headlines).sort();
        const key = `${cur.sceneId}|double_headline|${ids.join('+')}`;
        if (!seenDoubleHeadlineKeys.has(key)) {
          seenDoubleHeadlineKeys.add(key);
          doubleHeadlineViolations.push({
            frame: cur.frame,
            t: Number(cur.t.toFixed(3)),
            scene_id: cur.sceneId,
            beat_id: cur.beatId,
            headline_ids: ids,
            reason: '同屏叠加出现多套 L1 主标题，请保留唯一观点大标题 + 极简眉标',
          });
        }
      }
      cur = null;
    }

    function beginFrame(frameIndex, t, resolved, layoutKind, cam = null) {
      flushFrame();
      totalFrames++;
      const sceneId = resolved.sceneId;
      const beatId = resolved.beatId;
      const lk = layoutKind || resolved.layoutKind || 'kinetic_metaphor';

      // Detect sceneT resetting backward inside the same scene_id
      if (lastSceneTByScene.has(sceneId) && resolved.sceneT + 0.05 < lastSceneTByScene.get(sceneId)) {
        replayViolations.push({
          frame: frameIndex,
          t: Number(t.toFixed(3)),
          scene_id: sceneId,
          beat_id: beatId,
          reason: 'sceneT reset backward inside same scene_id (animation replay)',
        });
      }
      lastSceneTByScene.set(sceneId, resolved.sceneT);

      if (!beatLayouts.has(beatId)) {
        beatLayouts.set(beatId, lk);
        beatOrder.push({ beat_id: beatId, scene_id: sceneId, layout_kind: lk });
      }

      if (cam) {
        const cx = cam.x || 0;
        const cy = cam.y || 0;
        const cz = cam.zoom ?? 1;
        const sc = sceneCameras.get(sceneId) || {
          scene_id: sceneId,
          layout_kind: lk,
          minX: cx, maxX: cx,
          minY: cy, maxY: cy,
          minZoom: cz, maxZoom: cz,
          frames: 0,
          movingFrames: 0,
          prevX: cx, prevY: cy, prevZ: cz,
          anchorX: cx, dirX: 0, xReversals: 0,
          anchorY: cy, dirY: 0, yReversals: 0,
        };
        sc.minX = Math.min(sc.minX, cx);
        sc.maxX = Math.max(sc.maxX, cx);
        sc.minY = Math.min(sc.minY, cy);
        sc.maxY = Math.max(sc.maxY, cy);
        sc.minZoom = Math.min(sc.minZoom, cz);
        sc.maxZoom = Math.max(sc.maxZoom, cz);
        if (sc.frames > 0) {
          const dx = cx - sc.prevX;
          const dy = cy - sc.prevY;
          const dz = cz - sc.prevZ;
          if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25 || Math.abs(dz) > 0.0004) {
            sc.movingFrames++;
          }
          // Count meaningful direction reversals (>= 8px travel before reversing) to catch aimless swaying
          if (sc.dirX === 0) {
            if (Math.abs(cx - sc.anchorX) >= 8) { sc.dirX = cx > sc.anchorX ? 1 : -1; sc.anchorX = cx; }
          } else if (sc.dirX > 0) {
            if (cx > sc.anchorX) sc.anchorX = cx;
            else if (sc.anchorX - cx >= 8) { sc.xReversals++; sc.dirX = -1; sc.anchorX = cx; }
          } else {
            if (cx < sc.anchorX) sc.anchorX = cx;
            else if (cx - sc.anchorX >= 8) { sc.xReversals++; sc.dirX = 1; sc.anchorX = cx; }
          }
          if (sc.dirY === 0) {
            if (Math.abs(cy - sc.anchorY) >= 8) { sc.dirY = cy > sc.anchorY ? 1 : -1; sc.anchorY = cy; }
          } else if (sc.dirY > 0) {
            if (cy > sc.anchorY) sc.anchorY = cy;
            else if (sc.anchorY - cy >= 8) { sc.yReversals++; sc.dirY = -1; sc.anchorY = cy; }
          } else {
            if (cy < sc.anchorY) sc.anchorY = cy;
            else if (cy - sc.anchorY >= 8) { sc.yReversals++; sc.dirY = 1; sc.anchorY = cy; }
          }
        }
        sc.prevX = cx; sc.prevY = cy; sc.prevZ = cz;
        sc.frames++;
        sceneCameras.set(sceneId, sc);
      }

      cur = {
        frame: frameIndex,
        t,
        speechStart: resolved.speechStart ?? null,
        sceneId,
        beatId,
        layoutKind: lk,
        actors: [],
        texts: [],
        dataCarriers: [],
        headlines: new Set(),
      };
    }

    function recordActor(id, bounds, walkState = null) {
      if (!cur || !bounds) return;
      cur.actors.push({
        id: String(id),
        x: bounds.rootX,
        footY: bounds.footY,
        headRect: bounds.headRect,
        bodyRect: bounds.bodyRect,
        groundedWalk: Boolean(walkState && (walkState.walking || walkState.walkWeight > 0)),
      });
    }

    function recordText(id, rect, kind = 'label', meta = null) {
      if (!cur || !rect) return;
      cur.texts.push({ id: String(id), rect, kind });
      if (meta && typeof meta === 'object') {
        if (meta.text) {
          const badEn = detectDecorativeEnglish(meta.text, meta.allowEnglishTerms);
          if (badEn.length) {
            const key = `${cur.sceneId}|en|${id}|${badEn.join(',')}`;
            if (!seenDecorativeEnglishKeys.has(key)) {
              seenDecorativeEnglishKeys.add(key);
              decorativeEnglishViolations.push({
                frame: cur.frame,
                t: Number(cur.t.toFixed(3)),
                scene_id: cur.sceneId,
                beat_id: cur.beatId,
                text_id: String(id),
                tokens: badEn,
                text: String(meta.text).slice(0, 80),
                reason: `中文课程画面出现无业务意义的英文装饰词（${badEn.join(' / ')}），请改为清晰中文`,
              });
            }
          }
        }
        if (meta.fontSize != null && !SMALL_FONT_EXEMPT_KINDS.has(kind)) {
          const fs = Number(meta.fontSize);
          const minPx = (kind === 'sub' || kind === 'eyebrow' || kind === 'meta' || kind === 'caption') ? 18 : 22;
          if (Number.isFinite(fs) && fs < minPx) {
            const key = `${cur.sceneId}|font|${id}|${fs}`;
            if (!seenSmallFontKeys.has(key)) {
              seenSmallFontKeys.add(key);
              smallFontViolations.push({
                frame: cur.frame,
                t: Number(cur.t.toFixed(3)),
                scene_id: cur.sceneId,
                beat_id: cur.beatId,
                text_id: String(id),
                kind,
                font_size: fs,
                min_font_size: minPx,
                reason: `1080p 画布文字过小（${id}: ${fs}px < ${minPx}px 底线），请放大字号或精简单卡条目`,
              });
            }
          }
        }
        if (cur.layoutKind === 'cinematic_store') {
          const bgA = meta.bgAlpha != null ? Number(meta.bgAlpha) : null;
          const cardA = meta.cardAlpha != null ? Number(meta.cardAlpha) : null;
          if ((Number.isFinite(bgA) && bgA < 0.98) || (Number.isFinite(cardA) && cardA < 0.98)) {
            const key = `${cur.sceneId}|alpha|${id}`;
            if (!seenTranslucentOverlayKeys.has(key)) {
              seenTranslucentOverlayKeys.add(key);
              translucentOverlayViolations.push({
                frame: cur.frame,
                t: Number(cur.t.toFixed(3)),
                scene_id: cur.sceneId,
                beat_id: cur.beatId,
                text_id: String(id),
                bg_alpha: bgA,
                card_alpha: cardA,
                reason: '实景门店叠放信息卡禁止半透明底板或整卡降 globalAlpha（易透出背后货架糊住文字），请改用 100% 实底并用实色灰字退阶',
              });
            }
          }
        }
      }
      // v8.2.0: detect distinct kpi/evidence items overwriting the exact same screen slot inside one scene
      if (kind === 'kpi' || kind === 'evidence') {
        const sMap = seenPersistentTextsByScene.get(cur.sceneId) || new Map();
        const curArea = Math.max(1, (rect.w || 0) * (rect.h || 0));
        for (const [prevId, prev] of sMap.entries()) {
          if (prevId === String(id)) continue;
          const ov = overlapArea(rect, prev.rect);
          const minA = Math.max(1, Math.min(curArea, (prev.rect.w || 0) * (prev.rect.h || 0)));
          if (ov / minA >= 0.72 && cur.frame > prev.lastFrame) {
            const key = `${cur.sceneId}|overwrite_text|${prevId}->${id}`;
            if (!seenOverwriteKeys.has(key)) {
              seenOverwriteKeys.add(key);
              infoOverwriteViolations.push({
                frame: cur.frame,
                t: Number(cur.t.toFixed(3)),
                scene_id: cur.sceneId,
                beat_id: cur.beatId,
                slot_id: `${prevId}->${id}`,
                prev_label: prevId,
                next_label: String(id),
                reason: '同类并列指标/事件卡片在同一坐标原地覆盖前一条，请改用 VM.drawKpiRail / VM.drawCumulativeStack 累进保留',
              });
            }
          }
        }
        sMap.set(String(id), { rect, lastFrame: cur.frame });
        seenPersistentTextsByScene.set(cur.sceneId, sMap);
      }
    }

    /**
     * v8.2.0: Record a named metric slot so in-place semantic label overwrites inside the same scene are blocked.
     */
    function recordMetricSlot(slotId, label, value = '', rect = null) {
      if (!cur || !slotId) return;
      const sid = cur.sceneId;
      const sMap = seenMetricSlotsByScene.get(sid) || new Map();
      const k = String(slotId);
      const lbl = String(label || '').trim();
      const prev = sMap.get(k);
      if (prev && prev.label && lbl && prev.label !== lbl) {
        const key = `${sid}|metric_slot|${k}|${prev.label}->${lbl}`;
        if (!seenOverwriteKeys.has(key)) {
          seenOverwriteKeys.add(key);
          infoOverwriteViolations.push({
            frame: cur.frame,
            t: Number(cur.t.toFixed(3)),
            scene_id: sid,
            beat_id: cur.beatId,
            slot_id: k,
            prev_label: prev.label,
            next_label: lbl,
            reason: '同一指标槽位在同场内原地改写不同指标项，请改用 VM.drawKpiRail 累进并列展示',
          });
        }
      }
      sMap.set(k, { label: lbl, value: String(value || ''), rect });
      seenMetricSlotsByScene.set(sid, sMap);
      if (rect) recordText(`${k}:${lbl}`, rect, 'kpi');
    }

    /**
     * v8.2.0: Record a scene prop so unattached/non-interactive floating props in cinematic_store are blocked.
     * opts: { attachment: 'hand' | 'table' | 'handover' | 'inset' | 'floating', interactive?: boolean }
     */
    function recordProp(id, rect = null, opts = {}) {
      if (!cur) return;
      const att = String(opts.attachment || 'floating');
      const interactive = Boolean(opts.interactive);
      const grounded = att === 'hand' || att === 'table' || att === 'handover' || att === 'inset';
      if (cur.layoutKind === 'cinematic_store' && (!grounded || (att === 'floating' && !interactive))) {
        const key = `${cur.sceneId}|prop|${id}`;
        if (!seenFloatingPropKeys.has(key)) {
          seenFloatingPropKeys.add(key);
          floatingPropViolations.push({
            frame: cur.frame,
            t: Number(cur.t.toFixed(3)),
            scene_id: cur.sceneId,
            beat_id: cur.beatId,
            prop_id: String(id),
            attachment: att,
            interactive,
            reason: 'cinematic_store 实景门店禁止摆放无接地、无手部绑定、无互动的悬空道具，请使用桌面展机、heldProp / drawHandoverProp 或 drawScreenInset',
          });
        }
      }
    }

    /**
     * v8.2.0: Record major container panels in kinetic_metaphor/data_sculpture scenes to block rapid PPT card flipping.
     * opts: { contentKey: string }
     */
    function recordPanel(id, rect, opts = {}) {
      if (!cur || !rect) return;
      if (cur.layoutKind !== 'kinetic_metaphor' && cur.layoutKind !== 'data_sculpture') return;
      const areaRatio = ((rect.w || 0) * (rect.h || 0)) / (1920 * 1080);
      if (areaRatio < 0.28) return;
      const pKey = `${cur.sceneId}|${id}`;
      const contentKey = String(opts.contentKey ?? cur.beatId);
      const list = panelTimelineByScene.get(pKey) || [];
      const last = list[list.length - 1];
      if (!last || last.contentKey !== contentKey) {
        list.push({
          scene_id: cur.sceneId,
          panel_id: String(id),
          contentKey,
          startT: cur.t,
          endT: cur.t,
          areaRatio: Number(areaRatio.toFixed(3)),
        });
      } else {
        last.endT = cur.t;
      }
      panelTimelineByScene.set(pKey, list);
    }

    /**
     * Record a spoken-reveal item so the auditor blocks visual elements appearing ahead of narration.
     * Pass `targetAbsTime` (or `resolved.sceneStart + targetSceneT`) when the item becomes visible.
     */
    function recordReveal(id, targetAbsTime, isVisible = true) {
      if (!cur || !isVisible || targetAbsTime == null) return;
      const target = Number(targetAbsTime);
      if (Number.isFinite(target) && cur.t < target - revealLeadToleranceSec) {
        const key = `${cur.sceneId}|reveal|${id}`;
        if (!seenPrematureKeys.has(key)) {
          seenPrematureKeys.add(key);
          prematureRevealViolations.push({
            frame: cur.frame,
            t: Number(cur.t.toFixed(3)),
            target_t: Number(target.toFixed(3)),
            lead_sec: Number((target - cur.t).toFixed(3)),
            scene_id: cur.sceneId,
            beat_id: cur.beatId,
            item_id: String(id),
            reason: 'Visual element revealed ahead of narration anchor',
          });
        }
      }
    }

    function recordProgressBar(navInfo) {
      if (!navInfo) return;
      if (!progressBarInfo) {
        progressBarInfo = {
          mode: navInfo.mode || 'segmented',
          style: navInfo.style || 'inline_pill',
          segment_count: Number(navInfo.segment_count || 0),
          labels: Array.isArray(navInfo.labels) ? navInfo.labels.slice() : [],
          bar_top_y: navInfo.barTopY ?? null,
        };
      }
      if (navInfo.activeIdx != null) {
        visitedNavSegments.add(Number(navInfo.activeIdx));
      }
    }

    /**
     * v9.0.0: Record a data carrier with a semantic fingerprint (e.g. sorted metric keys/values)
     * so same-frame duplicate carriers (chart + repeating KPI rail) are blocked automatically.
     */
    function recordDataCarrier(carrierId, dataFingerprint, rect = null, kind = 'chart') {
      if (!cur || !carrierId) return;
      const fp = Array.isArray(dataFingerprint)
        ? dataFingerprint.map(x => String(x || '').trim().toLowerCase()).filter(Boolean).sort().join('|')
        : String(dataFingerprint || '').trim().toLowerCase();
      cur.dataCarriers.push({ carrierId: String(carrierId), fp, rect, kind: String(kind || 'chart') });
    }

    /**
     * v9.0.0: Record an L1 headline block so stacked double titles in the same frame are blocked.
     */
    function recordHeadline(headlineId, rect = null, meta = null) {
      if (!cur || !headlineId) return;
      cur.headlines.add(String(headlineId));
      if (rect) recordText(`headline:${headlineId}`, rect, 'headline', meta);
      else if (meta && meta.text) recordText(`headline:${headlineId}`, { x: 0, y: 0, w: 0, h: 0 }, 'headline', meta);
    }

    /**
     * v9.0.0: Record the primary visual pattern & layout skeleton for the current scene so Gate A
     * enforces single-episode chart variety and prevents adjacent template cloning.
     */
    function recordVisualPattern(patternKind, opts = {}) {
      if (!cur || !patternKind) return;
      const sid = cur.sceneId;
      if (!visualPatternsByScene.has(sid)) {
        visualPatternsByScene.set(sid, {
          scene_id: sid,
          layout_kind: cur.layoutKind,
          pattern: String(patternKind).trim().toLowerCase(),
          skeleton: String(opts.skeleton || '').trim().toLowerCase(),
        });
      }
    }

    function finalize() {
      flushFrame();
      const layoutCounts = {};
      let maxConsecCard = 0, curConsecCard = 0;
      for (const b of beatOrder) {
        layoutCounts[b.layout_kind] = (layoutCounts[b.layout_kind] || 0) + 1;
        if (b.layout_kind === 'card_box') {
          curConsecCard++;
          if (curConsecCard > maxConsecCard) maxConsecCard = curConsecCard;
        } else {
          curConsecCard = 0;
        }
      }
      const totalBeats = Math.max(1, beatOrder.length);
      const cardBoxRatio = Number(((layoutCounts.card_box || 0) / totalBeats).toFixed(3));
      const summaryBoardRatio = Number(((layoutCounts.summary_board || 0) / totalBeats).toFixed(3));
      const cameraSwayViolations = [];
      const cameraSummary = Array.from(sceneCameras.values()).map(sc => {
        const panSpan = Number(Math.hypot(sc.maxX - sc.minX, sc.maxY - sc.minY).toFixed(1));
        const zoomSpan = Number((sc.maxZoom - sc.minZoom).toFixed(4));
        const movingRatio = Number((sc.movingFrames / Math.max(1, sc.frames - 1)).toFixed(3));
        const reversals = sc.xReversals + sc.yReversals;
        if (sc.layout_kind === 'summary_board' || sc.layout_kind === 'card_box') {
          if (panSpan > 12 || zoomSpan > 0.025) {
            cameraSwayViolations.push({
              scene_id: sc.scene_id,
              layout_kind: sc.layout_kind,
              pan_span_px: panSpan,
              zoom_span: zoomSpan,
              reason: 'summary_board/card_box 信息总结板书禁止缩放平移晃动，请保持定机位并靠逐条揭示推进',
            });
          }
        } else if (
          (sc.layout_kind === 'kinetic_metaphor' || sc.layout_kind === 'data_sculpture')
          && sc.frames >= 144
          && movingRatio > 0.85
          && reversals >= 2
        ) {
          cameraSwayViolations.push({
            scene_id: sc.scene_id,
            layout_kind: sc.layout_kind,
            moving_ratio: movingRatio,
            direction_reversals: reversals,
            pan_span_px: panSpan,
            zoom_span: zoomSpan,
            reason: '知识场景镜头全程漂移且反复折返摇摆，请为关键帧添加 hold/holdUntil 停稳区间',
          });
        }
        return {
          scene_id: sc.scene_id,
          layout_kind: sc.layout_kind,
          pan_span_px: panSpan,
          zoom_span: zoomSpan,
          moving_ratio: movingRatio,
          direction_reversals: reversals,
          frames: sc.frames,
        };
      });
      // v8.2.0: finalize rapid PPT card-flip detection (>= 3 consecutive large panel swaps each < 5.0s)
      for (const [, spans] of panelTimelineByScene.entries()) {
        let fastRun = [];
        for (const sp of spans) {
          const dur = Math.max(0, sp.endT - sp.startT);
          if (dur < 5.0) {
            fastRun.push(sp);
          } else {
            if (fastRun.length >= 3) {
              rapidCardFlipViolations.push({
                scene_id: fastRun[0].scene_id,
                panel_id: fastRun[0].panel_id,
                swaps: fastRun.length,
                avg_sec: Number((fastRun.reduce((s, x) => s + (x.endT - x.startT), 0) / fastRun.length).toFixed(2)),
                area_ratio: fastRun[0].areaRatio,
                reason: 'kinetic_metaphor/data_sculpture 中出现大面积卡片高频翻页（每屏 <5s 连续 >=3 次），属伪装 PPT 快闪，请改用开放画布累进舞台（10-24s/主题）',
              });
            }
            fastRun = [];
          }
        }
        if (fastRun.length >= 3) {
          rapidCardFlipViolations.push({
            scene_id: fastRun[0].scene_id,
            panel_id: fastRun[0].panel_id,
            swaps: fastRun.length,
            avg_sec: Number((fastRun.reduce((s, x) => s + (x.endT - x.startT), 0) / fastRun.length).toFixed(2)),
            area_ratio: fastRun[0].areaRatio,
            reason: 'kinetic_metaphor/data_sculpture 中出现大面积卡片高频翻页（每屏 <5s 连续 >=3 次），属伪装 PPT 快闪，请改用开放画布累进舞台（10-24s/主题）',
          });
        }
      }

      const visualPatternSummary = Array.from(visualPatternsByScene.values());
      const visualPatternViolations = evaluateVisualPatternViolations(visualPatternSummary);

      return {
        schema: 'kgxc-director-audit/1',
        total_frames: totalFrames,
        total_beats: beatOrder.length,
        beat_order: beatOrder.slice(),
        layout_kind_counts: layoutCounts,
        card_box_ratio: cardBoxRatio,
        summary_board_ratio: summaryBoardRatio,
        max_consecutive_card_box: maxConsecCard,
        floating_walk_violations: floatingViolations,
        text_actor_overlap_violations: overlapViolations,
        scene_replay_violations: replayViolations,
        camera_sway_violations: cameraSwayViolations,
        premature_reveal_violations: prematureRevealViolations,
        info_overwrite_violations: infoOverwriteViolations,
        floating_prop_violations: floatingPropViolations,
        rapid_card_flip_violations: rapidCardFlipViolations,
        redundant_data_violations: redundantDataViolations,
        double_headline_violations: doubleHeadlineViolations,
        decorative_english_violations: decorativeEnglishViolations,
        small_font_violations: smallFontViolations,
        translucent_overlay_violations: translucentOverlayViolations,
        visual_pattern_violations: visualPatternViolations,
        visual_pattern_summary: visualPatternSummary,
        progress_bar_summary: progressBarInfo ? {
          ...progressBarInfo,
          visited_segments: visitedNavSegments.size,
          visited_segment_indices: Array.from(visitedNavSegments).sort((a, b) => a - b),
        } : null,
        camera_summary: cameraSummary,
      };
    }

    return {
      beginFrame, recordActor, recordText, recordReveal, recordProgressBar,
      recordMetricSlot, recordProp, recordPanel,
      recordDataCarrier, recordHeadline, recordVisualPattern,
      finalize,
    };
  }

  /**
   * v8.3.0: Partition `[0, totalFrames)` into contiguous, non-overlapping integer-frame
   * scene segments aligned with `resolveTimeline()` boundaries for incremental & parallel rendering.
   */
  function partitionSceneFrames(lines = [], totalDuration = null, fps = 24) {
    if (!Array.isArray(lines) || lines.length === 0) {
      throw new Error('DirectorStage.partitionSceneFrames: lines array is empty.');
    }
    const safeFps = Math.max(1, Number(fps) || 24);
    const { scenes } = buildSceneIndex(lines);
    const lastLineEnd = Number(lines[lines.length - 1].end || 0);
    const totalDur = Math.max(1 / safeFps, Number(totalDuration ?? lastLineEnd) || lastLineEnd || 1);
    const totalFrames = Math.max(1, Math.ceil(totalDur * safeFps));
    const segments = [];
    let cursor = 0;
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      const startFrame = cursor;
      let endFrame;
      if (i === scenes.length - 1) {
        endFrame = totalFrames;
      } else {
        const nextStart = Number(scenes[i + 1].start || 0);
        endFrame = Math.min(totalFrames, Math.max(startFrame, Math.ceil(nextStart * safeFps - 1e-9)));
      }
      cursor = endFrame;
      if (endFrame > startFrame) {
        segments.push({
          index: segments.length,
          scene_id: sc.scene_id,
          scene: sc.scene,
          layout_kind: sc.layout_kind,
          startFrame,
          endFrame,
          frameCount: endFrame - startFrame,
          startTime: Number((startFrame / safeFps).toFixed(4)),
          endTime: Number((endFrame / safeFps).toFixed(4)),
          firstBeatIdx: sc.firstBeatIdx,
          lastBeatIdx: sc.lastBeatIdx,
          beatIndices: sc.beatIndices.slice(),
        });
      }
    }
    return {
      fps: safeFps,
      totalDuration: Number(totalDur.toFixed(4)),
      totalFrames,
      segments,
    };
  }

  /**
   * v8.3.0: Merge ordered per-scene `createFrameAuditor().finalize()` reports into a single
   * canonical `kgxc-director-audit/1` report with 100% Gate A parity against single-pass rendering.
   */
  function mergeFrameAudits(audits = []) {
    const list = (Array.isArray(audits) ? audits : []).filter(Boolean);
    let totalFrames = 0;
    const seenBeats = new Set();
    const mergedBeatOrder = [];
    const floatingViolations = [];
    const overlapViolations = [];
    const replayViolations = [];
    const cameraSwayViolations = [];
    const prematureRevealViolations = [];
    const infoOverwriteViolations = [];
    const floatingPropViolations = [];
    const rapidCardFlipViolations = [];
    const redundantDataViolations = [];
    const doubleHeadlineViolations = [];
    const decorativeEnglishViolations = [];
    const smallFontViolations = [];
    const translucentOverlayViolations = [];
    const seenPatternScenes = new Set();
    const mergedPatternSummary = [];
    const cameraSummary = [];
    let progressBarMeta = null;
    const visitedIndices = new Set();
    let fallbackVisitedMax = 0;

    for (const a of list) {
      totalFrames += Number(a.total_frames || 0);
      if (Array.isArray(a.beat_order) && a.beat_order.length) {
        for (const b of a.beat_order) {
          if (!seenBeats.has(b.beat_id)) {
            seenBeats.add(b.beat_id);
            mergedBeatOrder.push({
              beat_id: b.beat_id,
              scene_id: b.scene_id,
              layout_kind: b.layout_kind,
            });
          }
        }
      }
      if (Array.isArray(a.floating_walk_violations)) floatingViolations.push(...a.floating_walk_violations);
      if (Array.isArray(a.text_actor_overlap_violations)) overlapViolations.push(...a.text_actor_overlap_violations);
      if (Array.isArray(a.scene_replay_violations)) replayViolations.push(...a.scene_replay_violations);
      if (Array.isArray(a.camera_sway_violations)) cameraSwayViolations.push(...a.camera_sway_violations);
      if (Array.isArray(a.premature_reveal_violations)) prematureRevealViolations.push(...a.premature_reveal_violations);
      if (Array.isArray(a.info_overwrite_violations)) infoOverwriteViolations.push(...a.info_overwrite_violations);
      if (Array.isArray(a.floating_prop_violations)) floatingPropViolations.push(...a.floating_prop_violations);
      if (Array.isArray(a.rapid_card_flip_violations)) rapidCardFlipViolations.push(...a.rapid_card_flip_violations);
      if (Array.isArray(a.redundant_data_violations)) redundantDataViolations.push(...a.redundant_data_violations);
      if (Array.isArray(a.double_headline_violations)) doubleHeadlineViolations.push(...a.double_headline_violations);
      if (Array.isArray(a.decorative_english_violations)) decorativeEnglishViolations.push(...a.decorative_english_violations);
      if (Array.isArray(a.small_font_violations)) smallFontViolations.push(...a.small_font_violations);
      if (Array.isArray(a.translucent_overlay_violations)) translucentOverlayViolations.push(...a.translucent_overlay_violations);
      if (Array.isArray(a.visual_pattern_summary)) {
        for (const vp of a.visual_pattern_summary) {
          if (vp && vp.scene_id && !seenPatternScenes.has(vp.scene_id)) {
            seenPatternScenes.add(vp.scene_id);
            mergedPatternSummary.push(vp);
          }
        }
      }
      if (Array.isArray(a.camera_summary)) cameraSummary.push(...a.camera_summary);
      if (a.progress_bar_summary) {
        const pb = a.progress_bar_summary;
        if (!progressBarMeta) {
          progressBarMeta = {
            mode: pb.mode || 'segmented',
            style: pb.style || 'inline_pill',
            segment_count: Number(pb.segment_count || 0),
            labels: Array.isArray(pb.labels) ? pb.labels.slice() : [],
            bar_top_y: pb.bar_top_y ?? null,
          };
        }
        if (Array.isArray(pb.visited_segment_indices)) {
          for (const idx of pb.visited_segment_indices) visitedIndices.add(Number(idx));
        } else if (pb.visited_segments != null) {
          fallbackVisitedMax = Math.max(fallbackVisitedMax, Number(pb.visited_segments));
        }
      }
    }

    const layoutCounts = {};
    let maxConsecCard = 0, curConsecCard = 0;
    for (const b of mergedBeatOrder) {
      layoutCounts[b.layout_kind] = (layoutCounts[b.layout_kind] || 0) + 1;
      if (b.layout_kind === 'card_box') {
        curConsecCard++;
        if (curConsecCard > maxConsecCard) maxConsecCard = curConsecCard;
      } else {
        curConsecCard = 0;
      }
    }
    const totalBeats = Math.max(1, mergedBeatOrder.length);
    const cardBoxRatio = Number(((layoutCounts.card_box || 0) / totalBeats).toFixed(3));
    const summaryBoardRatio = Number(((layoutCounts.summary_board || 0) / totalBeats).toFixed(3));
    const visitedSorted = Array.from(visitedIndices).sort((a, b) => a - b);

    // Recompute episode-wide visual pattern limits across all merged scenes (100% single-pass parity)
    const visualPatternViolations = evaluateVisualPatternViolations(mergedPatternSummary);

    return {
      schema: 'kgxc-director-audit/1',
      total_frames: totalFrames,
      total_beats: mergedBeatOrder.length,
      beat_order: mergedBeatOrder,
      layout_kind_counts: layoutCounts,
      card_box_ratio: cardBoxRatio,
      summary_board_ratio: summaryBoardRatio,
      max_consecutive_card_box: maxConsecCard,
      floating_walk_violations: floatingViolations,
      text_actor_overlap_violations: overlapViolations,
      scene_replay_violations: replayViolations,
      camera_sway_violations: cameraSwayViolations,
      premature_reveal_violations: prematureRevealViolations,
      info_overwrite_violations: infoOverwriteViolations,
      floating_prop_violations: floatingPropViolations,
      rapid_card_flip_violations: rapidCardFlipViolations,
      redundant_data_violations: redundantDataViolations,
      double_headline_violations: doubleHeadlineViolations,
      decorative_english_violations: decorativeEnglishViolations,
      small_font_violations: smallFontViolations,
      translucent_overlay_violations: translucentOverlayViolations,
      visual_pattern_violations: visualPatternViolations,
      visual_pattern_summary: mergedPatternSummary,
      progress_bar_summary: progressBarMeta ? {
        ...progressBarMeta,
        visited_segments: visitedSorted.length || fallbackVisitedMax,
        visited_segment_indices: visitedSorted,
      } : null,
      camera_summary: cameraSummary,
    };
  }

  global.DirectorStage = {
    VERSION: '9.0.1',
    buildSceneIndex,
    buildNavSegments,
    resolveTimeline,
    phraseTime,
    steadyCamera,
    evalCamera,
    detectDecorativeEnglish,
    createFrameAuditor,
    partitionSceneFrames,
    mergeFrameAudits,
    overlapArea,
  };
})(window);
