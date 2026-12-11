"""Unit tests for v8.0.0 cinematic director engine, strict actor contracts, anti-cheat gates, and telemetry audit."""
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import test_v7_tools
import tts_sync
import verify_delivery

SKILL_ROOT = Path(__file__).resolve().parents[1]
MOTION_DIR = SKILL_ROOT / 'workbench/motion'


class V8SkillTests(unittest.TestCase):
    def test_js_actor_contracts_collision_avoidance_and_director_stage(self):
        script = f"""
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const noop = () => {{}};
const mockCtx = new Proxy({{
  measureText: (t) => ({{ width: String(t || '').length * 22 }}),
  createLinearGradient: () => ({{ addColorStop: noop }}),
  createRadialGradient: () => ({{ addColorStop: noop }}),
}}, {{ get: (obj, prop) => (prop in obj ? obj[prop] : noop) }});

const sandbox = {{ console, Math, Object, Array, Number, String, Boolean, Error, Map, Set, Proxy }};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);

for (const name of ['actors_v3_cute.js', 'visual_metaphors.js', 'director_stage.js']) {{
  const code = fs.readFileSync({json.dumps(str(MOTION_DIR))} + '/' + name, 'utf8');
  vm.runInContext(code, ctx, {{ filename: name }});
}}

const CA = sandbox.CourseActorsCute;
const VM = sandbox.VisualMetaphors;
const DS = sandbox.DirectorStage;

// 1. Floating walk params (walkPhase/strideAmp) MUST throw
assert.throws(() => {{
  CA.paintExpressive(mockCtx, CA.PRESETS.staff_bun, {{
    x: 600, footY: 850, scale: 1.72, facing: 1, walkPhase: 1.2, strideAmp: 1, t: 1,
  }});
}}, /walkPhase|walkState/);

// 2. Unknown mood or gesture MUST throw
assert.throws(() => {{
  CA.paint(mockCtx, CA.PRESETS.staff_bun, {{ x: 600, footY: 850, scale: 1.72, mood: 'alien_rage' }});
}}, /unsupported mood/);
assert.throws(() => {{
  CA.paint(mockCtx, CA.PRESETS.staff_bun, {{ x: 600, footY: 850, scale: 1.72, gesture: 'backflip' }});
}}, /unsupported gesture/);

// 3. Valid grounded walk + expanded moods/gestures + bounds return succeed
const ws = CA.computeMoodWalk(420, 720, 0.5, 0, 'brisk', 1.72);
const bStaff = CA.paintExpressive(mockCtx, CA.PRESETS.staff_bun, {{
  x: ws.x, footY: 850, scale: 1.72, facing: 1, walkState: ws, mood: 'happy', gesture: 'explain', t: 0.5,
}});
assert.ok(bStaff && bStaff.headRect.w > 100 && bStaff.exclusionRect.h > 300);

const bCust = CA.paintExpressive(mockCtx, CA.PRESETS.cust_male_glasses, {{
  x: 1230, footY: 850, scale: 1.72, facing: -1, mood: 'anxious', gesture: 'worry', t: 0.5,
}});
assert.ok(bCust.rootX === 1230);

// 4. drawSpeedLines MUST reject pixel coordinates passed as progress
assert.throws(() => {{
  VM.drawSpeedLines(mockCtx, 1300, 540, 1, 0.45);
}}, /progress must be/);
VM.drawSpeedLines(mockCtx, 0.4, -1, '#B32B3A', 7);

// 5. placeAvoidingActors shifts danmaku pill OFF customer face
const collidingPill = {{ x: 1145, y: 460, w: 180, h: 48 }};
const safePill = VM.placeAvoidingActors(collidingPill, [bCust.exclusionRect]);
assert.equal(VM.rectOverlapArea(safePill, bCust.headRect), 0);

// 6. DirectorStage dual-layer timeline keeps sceneT continuous across multi-beat scenes
const lines = [
  {{ id: 'b1', scene_id: 's1', scene: 'store', layout_kind: 'cinematic_store', start: 0.0, end: 3.0 }},
  {{ id: 'b2', scene_id: 's1', scene: 'store', layout_kind: 'cinematic_store', start: 3.2, end: 6.0 }},
];
const r1 = DS.resolveTimeline(lines, 1.5);
const r2 = DS.resolveTimeline(lines, 4.0);
assert.equal(r1.sceneId, 's1');
assert.equal(r2.sceneId, 's1');
assert.equal(r1.isSceneEntry, true);
assert.equal(r2.isSceneEntry, false);
assert.ok(Math.abs(r2.sceneT - 4.0) < 0.01 && Math.abs(r2.beatT - 0.8) < 0.01);

// 7. DirectorStage camera keyframe interpolation
const cam = DS.evalCamera([
  {{ at: 0, x: -40, y: 0, zoom: 1.0 }},
  {{ at: 2, x: 40, y: -20, zoom: 1.18, ease: 'linear' }},
], 1.0);
assert.ok(Math.abs(cam.x - 0) < 0.1 && Math.abs(cam.zoom - 1.09) < 0.01);

// 8. Frame auditor detects floating walk & text-actor overlap
const aud = DS.createFrameAuditor();
aud.beginFrame(0, 0.0, r1, 'cinematic_store', {{ x: 0, y: 0, zoom: 1.0 }});
aud.recordActor('staff', CA.getActorBounds({{ x: 500, footY: 850, scale: 1.72 }}), null);
aud.recordText('danmaku1', {{ x: 460, y: 460, w: 180, h: 48 }}, 'danmaku');
aud.beginFrame(1, 0.04, r1, 'cinematic_store', {{ x: 0, y: 0, zoom: 1.0 }});
aud.recordActor('staff', CA.getActorBounds({{ x: 530, footY: 850, scale: 1.72 }}), null);
const report = aud.finalize();
assert.equal(report.floating_walk_violations.length, 1);
assert.equal(report.text_actor_overlap_violations.length, 1);
console.log('JS_V8_OK');
"""
        proc = subprocess.run(['node', '-e', script], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr + proc.stdout)
        self.assertIn('JS_V8_OK', proc.stdout)

    def test_tts_sync_blocks_cloned_scene_subbeats_and_bubble_mismatch(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)

            def fake_run(cmd, **kwargs):
                out_idx = cmd.index('--out') + 1
                test_v7_tools.make_wav(Path(cmd[out_idx]), duration=0.4)

            real_run = subprocess.run
            cloned_lines = [
                {'id': 'b1', 'voice': 'didi', 'role': '旁白', 'text': '第一句解说内容。', 'scene_id': 's1', 'params': {'stage': 1}},
                {'id': 'b2', 'voice': 'didi', 'role': '旁白', 'text': '第二句拆出来的子句。', 'scene_id': 's1', 'params': {'stage': 1}},
            ]
            with patch('tts_sync.subprocess.run', side_effect=lambda cmd, **kwargs: fake_run(cmd, **kwargs) if 'qwen3_tts.py' in str(cmd) else real_run(cmd, **kwargs)):
                with self.assertRaisesRegex(ValueError, '雷同'):
                    tts_sync.synthesize_beats(cloned_lines, p / 'audio1', strict_beats=True)

                # Distinct visual_cue allows sharing scene_id cleanly
                cloned_lines[0]['visual_cue'] = '展示左半区'
                cloned_lines[1]['visual_cue'] = '点亮右半区对比'
                ok = tts_sync.synthesize_beats(cloned_lines, p / 'audio2', strict_beats=True)
                self.assertEqual(len(ok['lines']), 2)

                # Mismatched dialogue bubble must fail
                bad_bubble = [
                    {'id': 'b3', 'voice': 'pipi', 'role': '店员', 'text': '顺手递样机让他点两下。', 'speaker_bubble': '欢迎光临请问看哪款手机'},
                ]
                with self.assertRaisesRegex(ValueError, '气泡'):
                    tts_sync.synthesize_beats(bad_bubble, p / 'audio3', strict_beats=True)

    def test_tts_sync_spoken_pronunciation_normalization_and_override(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            captured = {}

            def fake_run(cmd, **kwargs):
                out_idx = cmd.index('--out') + 1
                txt_idx = cmd.index('--text-file') + 1
                out_wav = Path(cmd[out_idx])
                captured[out_wav.stem] = Path(cmd[txt_idx]).read_text(encoding='utf-8').strip()
                test_v7_tools.make_wav(out_wav, duration=0.4)

            real_run = subprocess.run
            lines = [
                {'id': 'w1', 'voice': 'didi', 'role': '旁白', 'text': '稳定创造让顾客记住的 WOW 时刻。', 'scene_id': 's1', 'visual_cue': 'a'},
                {'id': 'w2', 'voice': 'didi', 'role': '旁白', 'text': '第 01 节结束，进入第 02 节。', 'scene_id': 's2', 'visual_cue': 'b'},
                {'id': 'w3', 'voice': 'didi', 'role': '旁白', 'text': '理解 NPS 指标。', 'tts_text': '理解净推荐值指标。', 'scene_id': 's3', 'visual_cue': 'c'},
            ]
            srt_out = p / 'sub.srt'
            with patch('tts_sync.subprocess.run', side_effect=lambda cmd, **kwargs: fake_run(cmd, **kwargs) if 'qwen3_tts.py' in str(cmd) else real_run(cmd, **kwargs)):
                res = tts_sync.synthesize_beats(lines, p / 'audio', srt_out=srt_out, strict_beats=True)

            self.assertEqual(captured['w1'], '稳定创造让顾客记住的哇哦时刻。')
            self.assertEqual(captured['w2'], '第一节结束，进入第二节。')
            self.assertEqual(captured['w3'], '理解净推荐值指标。')
            srt_txt = srt_out.read_text(encoding='utf-8')
            self.assertIn('WOW 时刻', srt_txt)
            self.assertIn('第 02 节', srt_txt)
            self.assertIn('NPS 指标', srt_txt)
            self.assertEqual(res['lines'][0]['tts_text'], '稳定创造让顾客记住的哇哦时刻。')

    def test_verify_delivery_catches_animation_replay_and_render_audit_failures(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            # Synthesize a 6s video where beat 2 (3..6s) replays beat 1's (0..3s) color ramp from scratch!
            # Frame color transitions black -> bright red across 0..3s, then snaps back to black -> bright red across 3..6s
            replay_vid = p / 'replay.mp4'
            subprocess.run([
                'ffmpeg', '-v', 'error', '-y',
                '-f', 'lavfi', '-i', "color=c=black:s=1920x1080:r=24:d=6.0,geq=r='min(255,mod(T,3.0)*85)':g='20':b='40'",
                '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=6.0',
                '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '48000', str(replay_vid),
            ], check=True)
            tl = p / 'timeline.json'
            tl.write_text(json.dumps({
                'timeline': [
                    {'id': 'b1', 'start': 0.0, 'end': 3.0},
                    {'id': 'b2', 'start': 3.0, 'end': 6.0},
                ]
            }), encoding='utf-8')
            res = verify_delivery.verify_video(replay_vid, check_first_frame_cover=False, timeline=tl, strict_ppt_guard=True)
            self.assertFalse(res['ok'], res)
            self.assertTrue(any('重播' in e for e in res['errors']), res['errors'])

            # Test render_audit hard gate blocking floating walk, text overlap, PPT >25%, gratuitous camera drift & low liveness
            bad_audit = p / 'bad_audit.json'
            bad_audit.write_text(json.dumps({
                'schema': 'kgxc-director-audit/1',
                'total_frames': 144,
                'total_beats': 10,
                'card_box_ratio': 0.6,
                'max_consecutive_card_box': 4,
                'floating_walk_violations': [{'beat_id': 'b1', 'actor': 'staff', 'dx': 18.2}],
                'text_actor_overlap_violations': [{'beat_id': 'b2', 'text_id': 'danmaku', 'actor': 'cust'}],
                'scene_replay_violations': [{'scene_id': 's1', 'beat_id': 'b3'}],
                'gratuitous_camera_motion_violations': [{'scene_id': 's1', 'layout_kind': 'cinematic_store', 'continuous_drift_frames': 90, 'zoom_span': 0.045, 'pan_span_px': 36}],
                'camera_summary': [{'scene_id': 's1', 'layout_kind': 'cinematic_store', 'frames': 96, 'zoom_span': 0.045, 'pan_span_px': 36, 'continuous_drift_frames': 90}],
            }), encoding='utf-8')
            bad_res = verify_delivery.verify_video(replay_vid, check_first_frame_cover=False, render_audit=bad_audit, expected_fps=24.0, skip_loudness=True, skip_black_check=True)
            self.assertFalse(bad_res['ok'])
            self.assertEqual(len(bad_res['errors']), 6, bad_res['errors'])

            # Clean render_audit with locked camera + discrete shot cuts must pass
            good_audit = p / 'good_audit.json'
            good_audit.write_text(json.dumps({
                'schema': 'kgxc-director-audit/1',
                'total_frames': 144,
                'total_beats': 10,
                'card_box_ratio': 0.2,
                'max_consecutive_card_box': 1,
                'floating_walk_violations': [],
                'text_actor_overlap_violations': [],
                'scene_replay_violations': [],
                'gratuitous_camera_motion_violations': [],
                'scene_liveness_violations': [],
                'camera_summary': [{'scene_id': 's1', 'layout_kind': 'cinematic_store', 'frames': 96, 'zoom_span': 0.45, 'pan_span_px': 120, 'continuous_drift_frames': 0, 'shot_cut_count': 2}],
            }), encoding='utf-8')
            good_res = verify_delivery.verify_video(replay_vid, check_first_frame_cover=False, render_audit=good_audit, expected_fps=24.0, skip_loudness=True, skip_black_check=True)
            self.assertTrue(good_res['ok'], good_res)

    def test_v8_1_speech_onset_anchors_hold_camera_and_sway_reveal_gates(self):
        # 1. JS tests for phraseTime, holdUntil camera locking, steady_board sway block, and premature reveal block
        script = f"""
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const sandbox = {{ console, Math, Object, Array, Number, String, Boolean, Error, Map, Set, RegExp, Infinity }};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);
vm.runInContext(fs.readFileSync({json.dumps(str(MOTION_DIR / 'director_stage.js'))}, 'utf8'), ctx);
const DS = sandbox.DirectorStage;

const lines = [
  {{ id: 'b1', scene_id: 's_sum', layout_kind: 'summary_board', start: 0.0, end: 4.0, speech_start: 0.45, speech_end: 3.8, text: '先看第一点，再说谢谢大家！' }},
  {{ id: 'b2', scene_id: 's_kin', layout_kind: 'kinetic_metaphor', start: 4.0, end: 11.0, speech_start: 4.2, speech_end: 10.8, text: '核心公式是体验等于实际感知减去心理预期。' }},
];
const rEarly = DS.resolveTimeline(lines, 0.15);
assert.equal(rEarly.speechT, 0);
const ty = DS.phraseTime(lines[0], '谢谢大家', 0);
assert.ok(ty > 2.0 && ty < 3.6, 'phraseTime should place 谢谢大家 near end: ' + ty);

// evalCamera with holdUntil stays rock steady during dwell window
const kf = [
  {{ at: 0.0, x: -30, y: 0, zoom: 0.98 }},
  {{ at: 1.0, x: 0, y: 0, zoom: 1.04, ease: 'easeOut', holdUntil: 5.0 }},
  {{ at: 6.0, x: 20, y: 0, zoom: 1.06, ease: 'easeInOut' }},
];
const cA = DS.evalCamera(kf, 2.0);
const cB = DS.evalCamera(kf, 4.5);
assert.equal(cA.x, 0);
assert.equal(cB.x, 0);
assert.equal(cA.zoom, 1.04);
assert.equal(cB.zoom, 1.04);

// Frame auditor blocks: (a) swaying summary_board, (b) bubble before speech_start, (c) premature reveal, (d) endless oscillating kinetic_metaphor
const aud = DS.createFrameAuditor();
for (let f = 0; f < 96; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  const badCam = {{ x: Math.sin(t * 2) * 50, y: 0, zoom: 1.05 }};
  aud.beginFrame(f, t, st, 'summary_board', badCam);
  if (f === 2) {{
    aud.recordText('b1_bub', {{ x: 200, y: 200, w: 200, h: 60 }}, 'bubble');
    aud.recordReveal('thanks_badge', ty, true);
  }}
}}
for (let f = 96; f < 264; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  // Continuous back-and-forth swaying on kinetic_metaphor (>=6s, never holds)
  const oscCam = {{ x: Math.sin((t - 4) * 1.8) * 60, y: 0, zoom: 1.04 }};
  aud.beginFrame(f, t, st, 'kinetic_metaphor', oscCam);
}}
const rep = aud.finalize();
assert.equal(rep.camera_sway_violations.length, 2, JSON.stringify(rep.camera_sway_violations));
assert.equal(rep.premature_reveal_violations.length, 2, JSON.stringify(rep.premature_reveal_violations));

// Steady summary_board + hold-settled kinetic_metaphor passes cleanly
const cleanAud = DS.createFrameAuditor();
for (let f = 0; f < 96; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  cleanAud.beginFrame(f, t, st, 'summary_board', DS.steadyCamera());
  if (t >= ty) cleanAud.recordReveal('thanks_badge', ty, true);
}}
for (let f = 96; f < 264; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  const holdCam = DS.evalCamera([
    {{ at: 0.0, x: -30, y: 0, zoom: 0.98 }},
    {{ at: 1.2, x: 0, y: 0, zoom: 1.04, ease: 'easeOut', holdUntil: 6.5 }},
  ], st.sceneT, t);
  cleanAud.beginFrame(f, t, st, 'kinetic_metaphor', holdCam);
}}
const cleanRep = cleanAud.finalize();
assert.equal(cleanRep.camera_sway_violations.length, 0, JSON.stringify(cleanRep.camera_sway_violations));
assert.equal(cleanRep.premature_reveal_violations.length, 0, JSON.stringify(cleanRep.premature_reveal_violations));
console.log('JS_V8_1_OK');
"""
        proc = subprocess.run(['node', '-e', script], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr + proc.stdout)
        self.assertIn('JS_V8_1_OK', proc.stdout)

        # 2. tts_sync vocal onset + cue_words anchor + verify_delivery new hard gates
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            # Build a wav with 0.40s leading silence + 1.20s tone
            def make_delayed_wav(out_wav: Path):
                subprocess.run([
                    'ffmpeg', '-v', 'error', '-y',
                    '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono:d=0.40',
                    '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=24000:duration=1.20',
                    '-filter_complex', '[0:a][1:a]concat=n=2:v=0:a=1[a]',
                    '-map', '[a]', '-c:a', 'pcm_s16le', str(out_wav),
                ], check=True)

            real_run = subprocess.run
            lines = [{
                'id': 'on1', 'voice': 'didi', 'role': '旁白',
                'text': '在服务学里有一个公式：体验等于实际感知减去心理预期。',
                'cue_words': ['体验等于实际感知'],
                'scene_id': 's1', 'visual_cue': '公式逐段显现',
            }]
            srt_out = p / 'on.srt'
            with patch('tts_sync.subprocess.run', side_effect=lambda cmd, **kwargs: make_delayed_wav(Path(cmd[cmd.index('--out') + 1])) if 'qwen3_tts.py' in str(cmd) else real_run(cmd, **kwargs)):
                res = tts_sync.synthesize_beats(lines, p / 'audio', srt_out=srt_out, strict_beats=True)
            entry = res['lines'][0]
            self.assertGreaterEqual(entry['speech_onset_sec'], 0.35)
            self.assertIn('体验等于实际感知', entry['anchors'])
            self.assertGreater(entry['anchors']['体验等于实际感知'], entry['speech_start'] + 0.3)

            # verify_delivery must block camera_sway_violations & premature_reveal_violations
            vid = p / 'ok.mp4'
            subprocess.run([
                'ffmpeg', '-v', 'error', '-y',
                '-f', 'lavfi', '-i', 'color=c=white:s=1920x1080:r=24:d=2.0',
                '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=2.0',
                '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '48000', str(vid),
            ], check=True)
            bad_v81 = p / 'bad_v81.json'
            bad_v81.write_text(json.dumps({
                'schema': 'kgxc-director-audit/1',
                'total_frames': 48, 'total_beats': 4,
                'card_box_ratio': 0.0, 'summary_board_ratio': 0.2, 'max_consecutive_card_box': 0,
                'floating_walk_violations': [], 'text_actor_overlap_violations': [], 'scene_replay_violations': [],
                'camera_sway_violations': [{'scene_id': 'sc14', 'layout_kind': 'summary_board', 'reason': 'sway'}],
                'premature_reveal_violations': [{'scene_id': 'sc14', 'beat_id': 'b1', 'item_id': 'col2', 'lead_sec': 3.5}],
                'camera_summary': [{'scene_id': 'sc14', 'layout_kind': 'summary_board', 'frames': 48, 'zoom_span': 0.0, 'pan_span_px': 0.0}],
            }), encoding='utf-8')
            bad_out = verify_delivery.verify_video(vid, check_first_frame_cover=False, render_audit=bad_v81)
            self.assertFalse(bad_out['ok'])
            self.assertTrue(any('晃动' in e for e in bad_out['errors']), bad_out['errors'])
            self.assertTrue(any('抢先旁白' in e for e in bad_out['errors']), bad_out['errors'])

            # Coarse stats distinguish fake ±12px wiggle (blocked) from genuine steady-camera localized reveal (allowed)
            import numpy as np
            base = np.full((180, 320, 3), 250, dtype=np.uint8)
            base[25:125, 40:280] = 255
            base[25:27, 40:280] = 40; base[123:125, 40:280] = 40; base[25:125, 40:42] = 40; base[25:125, 278:280] = 40
            base[40:46, 60:200] = 35; base[60:64, 60:240] = 60
            wiggle = np.roll(base, shift=2, axis=1)
            w_mae = verify_delivery._main_canvas_mae(base.tobytes(), wiggle.tobytes())
            w_coarse, w_top3 = verify_delivery._coarse_structure_stats(base.tobytes(), wiggle.tobytes())
            self.assertFalse((w_top3 >= 11.5) and (w_coarse >= 0.38 * max(w_mae, 0.01)))
            revealed = base.copy()
            revealed[32:64, 210:274] = [37, 76, 153]  # Solid localized new badge on rock-steady canvas
            r_mae = verify_delivery._main_canvas_mae(base.tobytes(), revealed.tobytes())
            r_coarse, r_top3 = verify_delivery._coarse_structure_stats(base.tobytes(), revealed.tobytes())
            self.assertTrue((r_top3 >= 11.5) and (r_coarse >= 0.38 * max(r_mae, 0.01)))

    def test_v8_1_segmented_progress_bar_and_gate_a(self):
        # 1. JS check: DS.buildNavSegments + VM.drawSegmentedProgressBar + auditor.recordProgressBar
        script = f"""
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const sandbox = {{ console, Math, Object, Array, Number, String, Boolean, Error, Map, Set, RegExp, Infinity }};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);
vm.runInContext(fs.readFileSync({json.dumps(str(MOTION_DIR / 'visual_metaphors.js'))}, 'utf8'), ctx);
vm.runInContext(fs.readFileSync({json.dumps(str(MOTION_DIR / 'director_stage.js'))}, 'utf8'), ctx);
const VM = sandbox.VisualMetaphors;
const DS = sandbox.DirectorStage;

const lines = [];
for (let i = 0; i < 12; i++) {{
  const sid = i < 4 ? 'sc01' : (i < 8 ? 'sc02' : 'sc03');
  lines.push({{ id: 'b' + i, scene_id: sid, layout_kind: 'kinetic_metaphor', start: i * 2.0, end: (i + 1) * 2.0, speech_start: i * 2.0 + 0.1, speech_end: (i + 1) * 2.0 - 0.1, text: '测试短句' }});
}}
const navSegs = DS.buildNavSegments(lines, [
  {{ id: 'c1', label: '开场引入', scenes: ['sc01'] }},
  {{ id: 'c2', label: '核心方法', scenes: ['sc02'] }},
  {{ id: 'c3', label: '总结练习', scenes: ['sc03'] }},
], 24.0);
assert.equal(navSegs.length, 3);
assert.equal(navSegs[0].start, 0);
assert.equal(navSegs[2].end, 24.0);

const noop = () => {{}};
const grad = {{ addColorStop: noop }};
const mockCtx = {{
  save: noop, restore: noop, fillRect: noop, beginPath: noop, moveTo: noop, lineTo: noop,
  stroke: noop, fill: noop, roundRect: noop, clip: noop, fillText: noop,
  createLinearGradient: () => grad, measureText: s => ({{ width: String(s).length * 16 }}),
}};

const aud = DS.createFrameAuditor();
for (let i = 0; i < 12; i++) {{
  const t = i * 2.0 + 1.0;
  const st = DS.resolveTimeline(lines, t);
  aud.beginFrame(i, t, st, 'kinetic_metaphor', {{ x: i * 5, y: 0, zoom: 1 + i * 0.01 }});
  const nav = VM.drawSegmentedProgressBar(mockCtx, navSegs, t, {{ accent: '#254C99', gold: '#D98A2B' }});
  assert.equal(nav.mode, 'segmented');
  assert.equal(nav.segment_count, 3);
  aud.recordProgressBar(nav);
}}
const rep = aud.finalize();
assert.equal(rep.progress_bar_summary.mode, 'segmented');
assert.equal(rep.progress_bar_summary.segment_count, 3);
assert.equal(rep.progress_bar_summary.visited_segments, 3);
console.log('SEG_BAR_JS_OK');
"""
        proc = subprocess.run(['node', '-e', script], capture_output=True, text=True, check=True)
        self.assertIn('SEG_BAR_JS_OK', proc.stdout)

        # 2. Gate A check: blocks missing/single progress_bar_summary when total_beats >= 12, passes segmented
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            vid = p / 'seg.mp4'
            subprocess.run([
                'ffmpeg', '-v', 'error', '-y',
                '-f', 'lavfi', '-i', 'color=c=white:s=1920x1080:r=24:d=2.0',
                '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=2.0',
                '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '48000', str(vid),
            ], check=True)
            base_audit = {
                'schema': 'kgxc-director-audit/1',
                'total_frames': 48, 'total_beats': 14,
                'card_box_ratio': 0.0, 'summary_board_ratio': 0.14, 'max_consecutive_card_box': 0,
                'floating_walk_violations': [], 'text_actor_overlap_violations': [],
                'scene_replay_violations': [], 'camera_sway_violations': [], 'premature_reveal_violations': [],
                'camera_summary': [{'scene_id': 's1', 'layout_kind': 'kinetic_metaphor', 'frames': 48, 'zoom_span': 0.06, 'pan_span_px': 40.0}],
            }
            bad_p = p / 'missing_seg.json'
            bad_p.write_text(json.dumps(base_audit), encoding='utf-8')
            bad_res = verify_delivery.verify_video(vid, check_first_frame_cover=False, render_audit=bad_p, expected_fps=24.0, skip_loudness=True, skip_black_check=True)
            self.assertFalse(bad_res['ok'])
            self.assertTrue(any('分段章节进度条' in e for e in bad_res['errors']), bad_res['errors'])

            good_p = p / 'good_seg.json'
            good_audit = dict(base_audit, progress_bar_summary={
                'mode': 'segmented', 'style': 'inline_pill', 'segment_count': 6,
                'labels': ['A', 'B', 'C', 'D', 'E', 'F'], 'bar_top_y': 1032, 'visited_segments': 6,
            })
            good_p.write_text(json.dumps(good_audit), encoding='utf-8')
            good_res = verify_delivery.verify_video(vid, check_first_frame_cover=False, render_audit=good_p, expected_fps=24.0, skip_loudness=True, skip_black_check=True)
            self.assertTrue(good_res['ok'], good_res)

    def test_v812_tts_punctuation_and_zero_token_tail_guard(self):
        """v8.1.2: clean sentence-final punctuation, 30ms/80ms tail guard, and codebook-0 zero-token decode fix."""
        self.assertEqual(tts_sync.prepare_tts_text('更不是冲上去抢单的超级销售，'), '更不是冲上去抢单的超级销售。')
        self.assertEqual(tts_sync.prepare_tts_text('直接在记录表上打勾——'), '直接在记录表上打勾。')
        self.assertEqual(tts_sync.prepare_tts_text('现场诊断、聚焦计划、'), '现场诊断、聚焦计划。')
        self.assertEqual(tts_sync.prepare_tts_text('店长要摆正自己的站位：'), '店长要摆正自己的站位。')
        self.assertEqual(tts_sync.prepare_tts_text('“这周转化掉了一个点，下周大家加把劲！”'), '“这周转化掉了一个点，下周大家加把劲！”')
        self.assertEqual(tts_sync.prepare_tts_text('第一步，现场诊断，找真根因。'), '第一步，现场诊断，找真根因。')

        # Verify 30ms abrupt cutoff detection vs clean tapered tail
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            abrupt_wav = p / 'abrupt.wav'
            clean_wav = p / 'clean.wav'
            subprocess.run([
                'ffmpeg', '-v', 'error', '-y',
                '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=24000:duration=1.0',
                '-af', 'volume=2.0', '-c:a', 'pcm_s16le', str(abrupt_wav),
            ], check=True)
            subprocess.run([
                'ffmpeg', '-v', 'error', '-y',
                '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=24000:duration=1.0',
                '-af', 'volume=2.0,afade=t=out:st=0.75:d=0.25', '-c:a', 'pcm_s16le', str(clean_wav),
            ], check=True)
            ab = tts_sync.check_tail_energy(abrupt_wav)
            cl = tts_sync.check_tail_energy(clean_wav)
            self.assertIn('tail_30ms_db', ab)
            self.assertTrue(ab['abrupt_cutoff_warning'], ab)
            self.assertFalse(cl['abrupt_cutoff_warning'], cl)

        # Verify qwen3_tts._patch_zero_token_decode helper exists and preserves valid token 0
        import qwen3_tts
        self.assertTrue(hasattr(qwen3_tts, '_patch_zero_token_decode'))
        self.assertFalse(qwen3_tts._patch_zero_token_decode(object()))

    def test_v8_2_cumulative_kpi_hand_props_and_anti_ppt_flip_gates(self):
        """v8.2.0: heldProp hand sockets, cumulative KPI/event stack, handover/screen-inset, open-canvas & Gate A guards."""
        script = f"""
const fs = require('node:fs');
const assert = require('node:assert/strict');
global.window = global;
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'actors_v3_cute.js'))}, 'utf8'));
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'visual_metaphors.js'))}, 'utf8'));
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'director_stage.js'))}, 'utf8'));
const CA = window.CourseActorsCute;
const VM = window.VisualMetaphors;
const DS = window.DirectorStage;

assert.equal(DS.VERSION, '3.1.0');
assert.ok(CA.VALID_HELD_PROPS.includes('phone'));
assert.ok(CA.VALID_HELD_PROPS.includes('qr_card'));

// 1. CourseActorsCute heldProp validation + live hand socket coordinates
assert.throws(() => CA.validatePaintState({{ x: 500, footY: 850, heldProp: 'invalid_prop' }}), /unsupported heldProp/);
const noop = () => {{}};
const mockCtx = new Proxy({{
  measureText: t => ({{ width: String(t).length * 20 }}),
  createLinearGradient: () => ({{ addColorStop: noop }}),
  createRadialGradient: () => ({{ addColorStop: noop }}),
}}, {{
  get(target, prop) {{ return prop in target ? target[prop] : noop; }},
  set() {{ return true; }},
}});
const bStaff = CA.paintExpressive(mockCtx, CA.getPreset('staff_bun'), {{
  x: 600, footY: 850, scale: 1.6, facing: 1, t: 1.0,
  mood: 'happy', gesture: 'present', heldProp: 'phone',
}}, {{}});
assert.ok(bStaff.frontHand && bStaff.frontHand.x > 600, JSON.stringify(bStaff.frontHand));
assert.ok(bStaff.backHand && Number.isFinite(bStaff.backHand.y), JSON.stringify(bStaff.backHand));

// 2. VisualMetaphors v8.2.0 primitives (KPI rail, cumulative stack, handover, screen inset, open-canvas)
const pal = {{ accent: '#254C99', secondary: '#8C4E12', gold: '#D48A1D', ok: '#18794E', error: '#C4313D', ink: '#222630', muted: '#5F6678' }};
const rail = VM.drawKpiRail(mockCtx, [
  {{ id: 'k1', label: '状态待客得分率', value: '< 30%', tone: 'error', progress: 1 }},
  {{ id: 'k2', label: '建立联系得分率', value: '< 10%', tone: 'error', progress: 1 }},
], pal);
assert.equal(rail.rects.length, 2);
assert.ok(rail.rects[1].rect.y > rail.rects[0].rect.y);

const stack = VM.drawCumulativeStack(mockCtx, [
  {{ id: 'e1', text: '掏自己手机现查', tone: 'bad', progress: 1 }},
  {{ id: 'e2', text: '干报官方授权店', tone: 'bad', progress: 1 }},
], pal);
assert.equal(stack.rects.length, 2);
assert.ok(stack.rects[1].rect.y > stack.rects[0].rect.y);

const ho = VM.drawHandoverProp(mockCtx, {{ x: 700, y: 650 }}, {{ x: 1100, y: 650 }}, 0.5, {{ type: 'phone' }});
assert.ok(ho && ho.cx === 900 && ho.cy < 650);
const inset = VM.drawScreenInset(mockCtx, bStaff.frontHand, {{ x: 800, y: 260, w: 360, h: 220 }}, {{ mode: 'camera_live', title: '实况选帧', progress: 1 }});
assert.ok(inset && inset.w === 360);
VM.drawOpenChapterDots(mockCtx, [{{ label: '01 差距' }}, {{ label: '02 动作' }}], 1, pal);
const barRect = VM.drawSculptureBar(mockCtx, 1310, 816, 400, 1.0, {{ valText: '96.5', subText: '高分', progress: 1 }});
// Safe max height cap <= 210 keeps bar top >= 816 - 210 - 46 = 560
assert.ok(barRect.y >= 555, JSON.stringify(barRect));
const tagRect = VM.drawFloatingTag(mockCtx, 960, 440, '开放画布关键词', 'gold', 1, {{ pal }});
assert.ok(tagRect && tagRect.h === 56);
VM.draw3DPhoneProp(mockCtx, 960, 560, 0.5, 0.2, 0.1, 1, pal, {{ showOrbit: false, showShadow: false }});

// 3. DirectorStage auditor catches all 3 v8.2.0 violations
const lines = [
  {{ id: 'b1', scene_id: 'sc_store', layout_kind: 'cinematic_store', start: 0, end: 3.0 }},
  {{ id: 'b2', scene_id: 'sc_store', layout_kind: 'cinematic_store', start: 3.0, end: 6.0 }},
  {{ id: 'b3', scene_id: 'sc_ppt', layout_kind: 'kinetic_metaphor', start: 6.0, end: 8.5 }},
  {{ id: 'b4', scene_id: 'sc_ppt', layout_kind: 'kinetic_metaphor', start: 8.5, end: 11.0 }},
  {{ id: 'b5', scene_id: 'sc_ppt', layout_kind: 'kinetic_metaphor', start: 11.0, end: 13.5 }},
];
const badAud = DS.createFrameAuditor();
for (let f = 0; f < 324; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  badAud.beginFrame(f, t, st, st.layoutKind, {{ x: f * 0.15, y: 0, zoom: 1.02 }});
  if (st.sceneId === 'sc_store') {{
    badAud.recordMetricSlot('top_kpi', t < 3.0 ? '状态待客得分率' : '建立联系得分率', '< 10%', {{ x: 1550, y: 164, w: 244, h: 92 }});
    badAud.recordProp('midair_phone', {{ x: 900, y: 500, w: 120, h: 200 }}, {{ attachment: 'floating', interactive: false }});
  }} else {{
    // Giant panel (>28% screen) flipping every 2.5s (3 swaps < 5s)
    badAud.recordPanel('ppt_board', {{ x: 140, y: 240, w: 1640, h: 620 }}, {{ contentKey: st.beatId }});
  }}
}}
const badRep = badAud.finalize();
assert.ok(badRep.info_overwrite_violations.length >= 1, JSON.stringify(badRep.info_overwrite_violations));
assert.ok(badRep.floating_prop_violations.length >= 1, JSON.stringify(badRep.floating_prop_violations));
assert.ok(badRep.rapid_card_flip_violations.length >= 1, JSON.stringify(badRep.rapid_card_flip_violations));

// Clean v8.2.0 usage passes with 0 violations
const cleanAud = DS.createFrameAuditor();
for (let f = 0; f < 324; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  cleanAud.beginFrame(f, t, st, st.layoutKind, {{ x: f * 0.15, y: 0, zoom: 1.02 }});
  if (st.sceneId === 'sc_store') {{
    cleanAud.recordMetricSlot('kpi_1', '状态待客得分率', '< 30%', {{ x: 1550, y: 164, w: 244, h: 92 }});
    if (t >= 3.0) cleanAud.recordMetricSlot('kpi_2', '建立联系得分率', '< 10%', {{ x: 1550, y: 268, w: 244, h: 92 }});
    cleanAud.recordProp('demo_phone', {{ x: 700, y: 600, w: 40, h: 70 }}, {{ attachment: 'hand', interactive: true }});
  }} else {{
    // Same thematic open-canvas stage stays calmly across 7.5s
    cleanAud.recordPanel('open_stage', {{ x: 140, y: 240, w: 1640, h: 620 }}, {{ contentKey: 'gap_01' }});
  }}
}}
const cleanRep = cleanAud.finalize();
assert.equal(cleanRep.info_overwrite_violations.length, 0);
assert.equal(cleanRep.floating_prop_violations.length, 0);
assert.equal(cleanRep.rapid_card_flip_violations.length, 0);
console.log('JS_V8_2_OK');
"""
        proc = subprocess.run(['node', '-e', script], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr + proc.stdout)
        self.assertIn('JS_V8_2_OK', proc.stdout)

        # 4. verify_delivery.py Gate A blocks all 3 new violation types
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            vid = p / 'ok.mp4'
            subprocess.run([
                'ffmpeg', '-v', 'error', '-y',
                '-f', 'lavfi', '-i', 'color=c=white:s=1920x1080:r=24:d=2.0',
                '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=2.0',
                '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '48000', str(vid),
            ], check=True)
            bad_v82 = p / 'bad_v82.json'
            bad_v82.write_text(json.dumps({
                'schema': 'kgxc-director-audit/1',
                'total_frames': 48, 'total_beats': 4,
                'card_box_ratio': 0.0, 'summary_board_ratio': 0.0, 'max_consecutive_card_box': 0,
                'floating_walk_violations': [], 'text_actor_overlap_violations': [], 'scene_replay_violations': [],
                'camera_sway_violations': [], 'premature_reveal_violations': [],
                'info_overwrite_violations': [{'scene_id': 'sc05', 'beat_id': 'b4', 'prev_label': '状态', 'next_label': '建联'}],
                'floating_prop_violations': [{'scene_id': 'sc02', 'beat_id': 'b1', 'prop_id': 'hover_phone'}],
                'rapid_card_flip_violations': [{'scene_id': 'sc04', 'panel_id': 'board', 'swaps': 4, 'avg_sec': 2.6}],
                'camera_summary': [{'scene_id': 'sc02', 'layout_kind': 'cinematic_store', 'frames': 48, 'zoom_span': 0.06, 'pan_span_px': 40.0}],
            }), encoding='utf-8')
            bad_out = verify_delivery.verify_video(vid, check_first_frame_cover=False, render_audit=bad_v82)
            self.assertFalse(bad_out['ok'])
            self.assertTrue(any('原地覆盖' in e for e in bad_out['errors']), bad_out['errors'])
            self.assertTrue(any('悬空道具' in e for e in bad_out['errors']), bad_out['errors'])
            self.assertTrue(any('高频翻页快闪 PPT' in e for e in bad_out['errors']), bad_out['errors'])

    def test_v8_3_incremental_scene_partition_audit_merge_and_cache_invalidation(self):
        """v8.3.0: integer-frame scene partitioning, mergeFrameAudits parity, source isolation & incremental Chrome render."""
        render_script = SKILL_ROOT / 'scripts/render_director_incremental.mjs'
        self.assertTrue(render_script.exists(), f'Missing {render_script}')

        # 1. JS unit checks: partitionSceneFrames + mergeFrameAudits 100% parity with single-pass auditor
        js_check = f"""
const fs = require('node:fs');
const assert = require('node:assert/strict');
global.window = global;
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'visual_metaphors.js'))}, 'utf8'));
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'director_stage.js'))}, 'utf8'));
const DS = window.DirectorStage;

const lines = [
  {{ id: 'b1', scene_id: 'sc01', layout_kind: 'cinematic_store', start: 0.0, end: 2.0, speech_start: 0.1, speech_end: 1.9, text: '第一句' }},
  {{ id: 'b2', scene_id: 'sc01', layout_kind: 'cinematic_store', start: 2.0, end: 4.0, speech_start: 2.1, speech_end: 3.9, text: '第二句' }},
  {{ id: 'b3', scene_id: 'sc02', layout_kind: 'card_box', start: 4.0, end: 6.0, speech_start: 4.1, speech_end: 5.9, text: '第三句' }},
  {{ id: 'b4', scene_id: 'sc03', layout_kind: 'card_box', start: 6.0, end: 8.0, speech_start: 6.1, speech_end: 7.9, text: '第四句' }},
  {{ id: 'b5', scene_id: 'sc04', layout_kind: 'card_box', start: 8.0, end: 10.0, speech_start: 8.1, speech_end: 9.9, text: '第五句' }},
];
const part = DS.partitionSceneFrames(lines, 10.0, 24);
assert.equal(part.totalFrames, 240);
assert.equal(part.segments.length, 4);
assert.equal(part.segments[0].startFrame, 0);
assert.equal(part.segments[3].endFrame, 240);
let covered = 0;
for (let i = 0; i < part.segments.length; i++) {{
  const s = part.segments[i];
  if (i > 0) assert.equal(s.startFrame, part.segments[i - 1].endFrame);
  for (let f = s.startFrame; f < s.endFrame; f++) {{
    const st = DS.resolveTimeline(lines, f / 24);
    assert.equal(st.sceneId, s.scene_id, `frame ${{f}} expected ${{s.scene_id}} got ${{st.sceneId}}`);
    covered++;
  }}
}}
assert.equal(covered, 240);

// Compare single-pass audit vs per-scene merged audit (including cross-scene max_consecutive_card_box = 3)
const single = DS.createFrameAuditor();
for (let f = 0; f < 240; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  const cam = st.layoutKind === 'card_box' ? DS.steadyCamera() : {{ x: st.sceneT * 10, y: 0, zoom: 1 + st.sceneT * 0.02 }};
  single.beginFrame(f, t, st, st.layoutKind, cam);
  single.recordProgressBar({{ mode: 'segmented', style: 'inline_pill', segment_count: 4, labels: ['A','B','C','D'], barTopY: 1032, activeIdx: Math.min(3, Math.floor(t / 2.5)) }});
}}
const singleRep = single.finalize();

const segAudits = part.segments.map(seg => {{
  const aud = DS.createFrameAuditor();
  for (let f = seg.startFrame; f < seg.endFrame; f++) {{
    const t = f / 24;
    const st = DS.resolveTimeline(lines, t);
    const cam = st.layoutKind === 'card_box' ? DS.steadyCamera() : {{ x: st.sceneT * 10, y: 0, zoom: 1 + st.sceneT * 0.02 }};
    aud.beginFrame(f, t, st, st.layoutKind, cam);
    aud.recordProgressBar({{ mode: 'segmented', style: 'inline_pill', segment_count: 4, labels: ['A','B','C','D'], barTopY: 1032, activeIdx: Math.min(3, Math.floor(t / 2.5)) }});
  }}
  return aud.finalize();
}});
const mergedRep = DS.mergeFrameAudits(segAudits);
assert.equal(mergedRep.total_frames, singleRep.total_frames);
assert.equal(mergedRep.total_beats, singleRep.total_beats);
assert.equal(mergedRep.max_consecutive_card_box, 3);
assert.equal(mergedRep.max_consecutive_card_box, singleRep.max_consecutive_card_box);
assert.equal(mergedRep.card_box_ratio, singleRep.card_box_ratio);
assert.deepEqual(mergedRep.layout_kind_counts, singleRep.layout_kind_counts);
assert.equal(mergedRep.progress_bar_summary.visited_segments, singleRep.progress_bar_summary.visited_segments);
assert.deepEqual(mergedRep.camera_summary, singleRep.camera_summary);
console.log('JS_V8_3_PARITY_OK');
"""
        proc = subprocess.run(['node', '-e', js_check], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr + proc.stdout)
        self.assertIn('JS_V8_3_PARITY_OK', proc.stdout)

        # 2. Source block + helper transitive closure + cover isolation check (ESM import)
        iso_check = f"""
import assert from 'node:assert/strict';
import {{ extractSceneSourceBlocks, computeSceneCodeHash }} from {json.dumps(render_script.as_uri())};
const htmlA = `
<script>
const SHARED = 1;
window.renderCover = () => {{ ctx.fillStyle = '#001122'; }};
function drawDeskPhone(ctx) {{ ctx.fillStyle = '#34D399'; }}
function drawStoreDesk(ctx) {{ drawDeskPhone(ctx); }}
function renderSc01(ctx, st) {{ ctx.fillStyle = '#111'; }}
function renderSc02(ctx, st) {{ drawStoreDesk(ctx); ctx.fillStyle = '#222'; }}
function renderSc03(ctx, st) {{ ctx.fillStyle = '#444'; }}
const SCENE_RENDERERS = {{ sc01: renderSc01, sc02: renderSc02, sc03: renderSc03 }};
</script>`;
const htmlB = htmlA.replace('#222', '#333');
const htmlCoverEdit = htmlA.replace('#001122', '#990000');
const htmlHelperEdit = htmlA.replace('#34D399', '#F97316');
const htmlSharedEdit = htmlA.replace('SHARED = 1', 'SHARED = 2');

const a = extractSceneSourceBlocks(htmlA);
const b = extractSceneSourceBlocks(htmlB);
const cov = extractSceneSourceBlocks(htmlCoverEdit);
const hlp = extractSceneSourceBlocks(htmlHelperEdit);
const shd = extractSceneSourceBlocks(htmlSharedEdit);

assert.equal(a.sharedBase, b.sharedBase);
assert.equal(a.sceneBlocks.renderSc01, b.sceneBlocks.renderSc01);
assert.notEqual(a.sceneBlocks.renderSc02, b.sceneBlocks.renderSc02);

// Cover edit invalidates 0 body scenes
for (const fn of ['renderSc01', 'renderSc02', 'renderSc03']) {{
  assert.equal(computeSceneCodeHash(a, fn).codeHash, computeSceneCodeHash(cov, fn).codeHash);
}}

// Helper edit only invalidates renderSc02 (via transitive drawStoreDesk -> drawDeskPhone closure)
assert.deepEqual(computeSceneCodeHash(a, 'renderSc01').helperDeps, []);
assert.deepEqual(computeSceneCodeHash(a, 'renderSc02').helperDeps, ['drawDeskPhone', 'drawStoreDesk']);
assert.equal(computeSceneCodeHash(a, 'renderSc01').codeHash, computeSceneCodeHash(hlp, 'renderSc01').codeHash);
assert.notEqual(computeSceneCodeHash(a, 'renderSc02').codeHash, computeSceneCodeHash(hlp, 'renderSc02').codeHash);
assert.equal(computeSceneCodeHash(a, 'renderSc03').codeHash, computeSceneCodeHash(hlp, 'renderSc03').codeHash);

// Shared constant edit invalidates all scenes
assert.notEqual(a.sharedBase, shd.sharedBase);
for (const fn of ['renderSc01', 'renderSc02', 'renderSc03']) {{
  assert.notEqual(computeSceneCodeHash(a, fn).codeHash, computeSceneCodeHash(shd, fn).codeHash);
}}
console.log('JS_V8_3_ISOLATION_OK');
"""
        proc2 = subprocess.run(['node', '--input-type=module', '-e', iso_check], capture_output=True, text=True)
        self.assertEqual(proc2.returncode, 0, proc2.stderr + proc2.stdout)
        self.assertIn('JS_V8_3_ISOLATION_OK', proc2.stdout)

        # 3. End-to-end incremental headless Chrome render (3 scenes, 2 workers): cold -> 1-scene edit -> shared edit
        chrome_candidates = [
            Path('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
            Path('/Applications/Chromium.app/Contents/MacOS/Chromium'),
            Path('/usr/bin/google-chrome'),
            Path('/usr/bin/chromium'),
        ]
        if not any(p.exists() for p in chrome_candidates):
            return

        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            audio_dir = p / 'audio'
            out_dir = p / 'out'
            tmp_dir = p / 'tmp'
            audio_dir.mkdir()

            mix_wav = audio_dir / 'mix.wav'
            subprocess.run([
                'ffmpeg', '-v', 'error', '-y',
                '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=6.0',
                '-af', 'afade=t=out:st=5.6:d=0.4',
                '-c:a', 'pcm_s16le', str(mix_wav),
            ], check=True)
            manifest = {
                'total_duration': 6.0,
                'mix_wav': str(mix_wav),
                'lines': [
                    {'id': 'b1', 'scene_id': 'sc01_open', 'layout_kind': 'kinetic_metaphor', 'start': 0.0, 'end': 2.0, 'speech_start': 0.05, 'speech_end': 1.9, 'text': '第一场开场介绍'},
                    {'id': 'b2', 'scene_id': 'sc02_mid', 'layout_kind': 'data_sculpture', 'start': 2.0, 'end': 4.0, 'speech_start': 2.05, 'speech_end': 3.9, 'text': '第二场数据拆解'},
                    {'id': 'b3', 'scene_id': 'sc03_end', 'layout_kind': 'cinematic_store', 'start': 4.0, 'end': 6.0, 'speech_start': 4.05, 'speech_end': 5.9, 'text': '第三场门店收尾'},
                ],
            }
            (audio_dir / 'audio_manifest.json').write_text(json.dumps(manifest, ensure_ascii=False), encoding='utf-8')
            (audio_dir / 'body.srt').write_text(
                '1\n00:00:00,050 --> 00:00:01,900\n第一场开场介绍\n\n'
                '2\n00:00:02,050 --> 00:00:03,900\n第二场数据拆解\n\n'
                '3\n00:00:04,050 --> 00:00:05,900\n第三场要点总结\n',
                encoding='utf-8',
            )
            meta_json = p / 'meta.json'
            meta_json.write_text(json.dumps({'ep_id': 'inc_test', 'stem': 'inc_test'}), encoding='utf-8')

            director_html = p / 'director.html'
            base_html = """<!doctype html><html><body style="margin:0;overflow:hidden;background:#F7F8FC">
<canvas id="c" width="1920" height="1080"></canvas>
<script>__ACTORS_CUTE_JS__</script>
<script>__VISUAL_METAPHORS_JS__</script>
<script>__DIRECTOR_STAGE_JS__</script>
<script>
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const DS = window.DirectorStage;
let SHARED_BG = '#F7F8FC';
let AUDITOR = null;
window.initAudit = () => { AUDITOR = DS.createFrameAuditor(); };
window.finalizeAudit = () => AUDITOR ? AUDITOR.finalize() : null;
window.renderCover = () => { ctx.fillStyle = '#254C99'; ctx.fillRect(0, 0, 1920, 1080); };
function renderSc01(ctx, st) {
  const cam = DS.steadyCamera();
  ctx.fillStyle = '#254C99';
  ctx.fillRect(200 + st.sceneT * 180, 260, 420, 240);
  return cam;
}
function renderSc02(ctx, st) {
  const cam = DS.steadyCamera();
  ctx.fillStyle = '#C4313D';
  ctx.fillRect(300 + st.sceneT * 200, 320, 480, 220);
  return cam;
}
function renderSc03(ctx, st) {
  const cam = DS.evalShotCuts([
    { at: 0.0, id: 'wide', x: 0, y: 0, zoom: 1.0 },
    { at: 1.0, id: 'prop_cu', focusX: 600, focusY: 400, zoom: 1.35 },
  ], st.sceneT);
  ctx.fillStyle = '#18794E';
  ctx.fillRect(360, 260, 180 + Math.round(st.sceneT * 260), 260);
  return cam;
}
const SCENE_RENDERERS = { sc01_open: renderSc01, sc02_mid: renderSc02, sc03_end: renderSc03 };
window.renderFrame = (f, t, data) => {
  ctx.fillStyle = SHARED_BG;
  ctx.fillRect(0, 0, 1920, 1080);
  const st = DS.resolveTimeline(data.lines, t);
  const cam = SCENE_RENDERERS[st.sceneId](ctx, st);
  if (AUDITOR) AUDITOR.beginFrame(f, t, st, st.layoutKind, cam);
};
</script></body></html>"""
            director_html.write_text(base_html, encoding='utf-8')

            def run_inc(port):
                r = subprocess.run([
                    'node', str(render_script),
                    '--html', str(director_html),
                    '--audio-dir', str(audio_dir),
                    '--out-dir', str(out_dir),
                    '--tmp-dir', str(tmp_dir),
                    '--meta-json', str(meta_json),
                    '--workers', '2',
                    '--port', str(port),
                    '--skip-cover',
                ], capture_output=True, text=True, timeout=180)
                self.assertEqual(r.returncode, 0, r.stderr + r.stdout)
                return json.loads((tmp_dir / 'inc_test_render_cache_report.json').read_text(encoding='utf-8'))

            # Pass 1: cold cache renders all 3 scenes (v11 default 30fps: 6.0s -> 180 frames)
            rep1 = run_inc(9481)
            self.assertEqual(rep1['cache_hits'], 0)
            self.assertEqual(rep1['cache_misses'], 3)
            self.assertEqual(rep1['total_frames'], 180)

            # Pass 2: edit ONLY renderSc02 -> 2 hits (sc01, sc03), 1 miss (sc02)
            director_html.write_text(base_html.replace('#C4313D', '#D98A2B'), encoding='utf-8')
            rep2 = run_inc(9482)
            self.assertEqual(rep2['cache_hits'], 2, rep2)
            self.assertEqual(rep2['cache_misses'], 1, rep2)
            statuses = {s['scene_id']: s['status'] for s in rep2['scenes']}
            self.assertEqual(statuses, {'sc01_open': 'hit', 'sc02_mid': 'miss', 'sc03_end': 'hit'})

            # Verify merged output passes Gate A (verify_delivery.py)
            vres = verify_delivery.verify_video(
                out_dir / 'inc_test.mp4',
                srt=out_dir / 'inc_test.srt',
                timeline=tmp_dir / 'inc_test_timeline.json',
                render_audit=tmp_dir / 'inc_test_render_audit.json',
                check_first_frame_cover=False,
                strict_ppt_guard=True,
            )
            self.assertTrue(vres['ok'], vres)

            # Pass 3: edit shared helper -> all 3 scenes automatically invalidate
            director_html.write_text(base_html.replace('#F7F8FC', '#F2F5FA'), encoding='utf-8')
            rep3 = run_inc(9483)
            self.assertEqual(rep3['cache_hits'], 0, rep3)
            self.assertEqual(rep3['cache_misses'], 3, rep3)

    def test_v9_0_editorial_primitives_diversity_blueprint_and_redundancy_gates(self):
        """v9.0.0: 12-col editorial primitives, anti-redundancy & double-headline telemetry, blueprint validator & Gate A."""
        import check_visual_blueprint

        # 1. JS unit checks for v9.0.0 VisualMetaphors primitives + DirectorStage telemetry + mergeFrameAudits parity
        js_check = f"""
const fs = require('node:fs');
const assert = require('node:assert/strict');
global.window = global;
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'visual_metaphors.js'))}, 'utf8'));
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'director_stage.js'))}, 'utf8'));
const VM = window.VisualMetaphors;
const DS = window.DirectorStage;

assert.equal(DS.VERSION, '3.1.0');
assert.equal(VM.GRID_12.cols, 12);
const left7 = VM.gridCols(1, 7);
const right5 = VM.gridCols(8, 5);
assert.equal(left7.x, 120);
assert.equal(right5.right, 1800);
assert.ok(right5.x > left7.right);

const noop = () => {{}};
const mockCtx = new Proxy({{
  measureText: t => ({{ width: String(t).length * 20 }}),
  createLinearGradient: () => ({{ addColorStop: noop }}),
  createRadialGradient: () => ({{ addColorStop: noop }}),
}}, {{
  get(target, prop) {{ return prop in target ? target[prop] : noop; }},
  set() {{ return true; }},
}});
const pal = {{ ink: '#1E2430', muted: '#667085', accent: '#234B9A', error: '#C02B3A', ok: '#1A7454', stroke: '#D0C9BC' }};

const topBar = VM.drawQuietTopBar(mockCtx, null, '第 06 节', '诊断+', pal, {{ rightMeta: '开场' }});
assert.equal(topBar.x, 120);
const h1 = VM.drawEditorialHeadline(mockCtx, 120, 122, '专项暗访实证', '真正流失信任的，往往不是技术', pal, {{ highlightPhrase: '往往不是技术' }});
assert.ok(h1 && h1.rect.w > 100 && h1.bottomY > 180);

const bars = VM.drawSpotlightHorizontalBars(mockCtx, left7.x, 316, left7.w, [
  {{ label: '未讲清维修', ratio: 0.66, value: '近 2/3' }},
  {{ label: '等待零沟通', ratio: 0.62, value: '> 60%' }},
  {{ label: '检测失败率', ratio: 0.21, value: '21%', muted: true }},
], pal, {{ focusIdx: 0, groupSplitAfter: 1, topGroupLabel: '沟通黑盒', bottomGroupLabel: '技术层面' }});
assert.equal(bars.rowAnchors.length, 3);
assert.ok(bars.rowAnchors[2].y > bars.rowAnchors[1].y);

const picto = VM.drawPictogramGrid(mockCtx, right5.x, 340, right5.w, 260, pal, {{ total: 9, active: 6, cols: 3, shape: 'person' }});
assert.equal(picto.active, 6);
const leader = VM.drawLeaderLine(mockCtx, bars.rowAnchors[0].rightX, bars.rowAnchors[0].y, right5.x, 380);
assert.ok(leader && leader.x2 === right5.x);
const bracket = VM.drawGroupingBracket(mockCtx, 1080, 320, 560, 1184);
assert.equal(bracket.tipX, 1184);

const journey = VM.drawJourneyFunnel(mockCtx, 120, 320, 1680, [
  {{ label: '迎宾', metric: '100%', tone: 'ok' }},
  {{ label: '等待', metric: '>60% 零沟通', tone: 'error' }},
  {{ label: '讲解', metric: '近2/3 未讲清', tone: 'error' }},
], pal, {{ activeIdx: 1 }});
assert.equal(journey.anchors.length, 3);

const checklist = VM.drawEditorialChecklist(mockCtx, 864, 260, 560, [
  {{ id: 's1', title: '真实盘点', sub: '近两周接待', revealed: true, active: true }},
  {{ id: 's2', title: '手写弱项', revealed: false }},
], pal, {{ eyebrow: 'STEP 02', title: '门店闭环动作' }});
assert.equal(checklist.itemRects.length, 2);
assert.equal(checklist.itemRects[0].revealed, true);
assert.equal(checklist.itemRects[1].revealed, false);

let rotateCalls = 0;
const phoneCtx = new Proxy({{
  measureText: t => ({{ width: String(t).length * 20 }}),
  rotate: () => {{ rotateCalls += 1; }},
}}, {{
  get(target, prop) {{ return prop in target ? target[prop] : noop; }},
  set() {{ return true; }},
}});
const deskPhone = VM.drawTabletopPhone(phoneCtx, 960, 696, {{ screenColor: '#34D399', badge: '检测完成' }});
assert.equal(rotateCalls, 0, 'drawTabletopPhone must stay strictly upright (0 deg)');
assert.deepEqual(deskPhone.anchorPt, {{ x: 960, y: 660 }});
assert.deepEqual(deskPhone.rect, {{ x: 924, y: 642, w: 72, h: 64 }});

// 2. DirectorStage v9.0.0 catches redundant data, double headline, and cross-scene chart repetition (incl. mergeFrameAudits)
const lines = [
  {{ id: 'b1', scene_id: 'sc05', layout_kind: 'data_sculpture', start: 0, end: 2.0 }},
  {{ id: 'b2', scene_id: 'sc11', layout_kind: 'data_sculpture', start: 2.0, end: 4.0 }},
];
const aud1 = DS.createFrameAuditor();
for (let f = 0; f < 48; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  aud1.beginFrame(f, t, st, st.layoutKind, {{ x: f * 0.6, y: 0, zoom: 1.0 + f * 0.001 }});
  aud1.recordHeadline('h_top', {{ x: 120, y: 112, w: 600, h: 48 }});
  aud1.recordHeadline('h_mid', {{ x: 600, y: 200, w: 600, h: 48 }});
  aud1.recordDataCarrier('left_bars', ['>60%', '>50%', '21%'], {{ x: 120, y: 400, w: 800, h: 300 }}, 'sculpture_bar');
  aud1.recordDataCarrier('right_kpi', ['21%', '>50%', '>60%'], {{ x: 1400, y: 200, w: 320, h: 500 }}, 'kpi_rail');
  aud1.recordVisualPattern('sculpture_bar', {{ skeleton: 'grid_7_5' }});
}}
const aud2 = DS.createFrameAuditor();
for (let f = 48; f < 96; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  aud2.beginFrame(f, t, st, st.layoutKind, {{ x: (f - 48) * 0.6, y: 0, zoom: 1.0 + (f - 48) * 0.001 }});
  aud2.recordHeadline('h_sc11', {{ x: 120, y: 112, w: 600, h: 48 }});
  aud2.recordVisualPattern('sculpture_bar', {{ skeleton: 'grid_7_5' }});
}}
const merged = DS.mergeFrameAudits([aud1.finalize(), aud2.finalize()]);
assert.ok(merged.redundant_data_violations.length >= 1, JSON.stringify(merged.redundant_data_violations));
assert.ok(merged.double_headline_violations.length >= 1, JSON.stringify(merged.double_headline_violations));
assert.ok(merged.visual_pattern_violations.some(v => v.kind === 'chart_repeat_limit'), JSON.stringify(merged.visual_pattern_violations));
assert.ok(merged.visual_pattern_violations.some(v => v.kind === 'adjacent_template_clone'), JSON.stringify(merged.visual_pattern_violations));
console.log('JS_V9_0_OK');
"""
        proc = subprocess.run(['node', '-e', js_check], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr + proc.stdout)
        self.assertIn('JS_V9_0_OK', proc.stdout)

        # 2. Blueprint validator catches redundant secondary zone, repeated built-in chart, adjacent clone & missing custom visual
        bad_bp = {
            'episode': 'ep06_bad',
            'scenes': [
                {'scene_id': 'sc05', 'layout_kind': 'data_sculpture', 'layout_skeleton': 'grid_7_5',
                 'l1_headline': '五大黑盒痛点', 'primary_visual': 'sculpture_bar',
                 'secondary_role': 'duplicate_kpi_rail', 'callout_style': 'floating_pill_wall'},
                {'scene_id': 'sc06', 'layout_kind': 'data_sculpture', 'layout_skeleton': 'grid_7_5',
                 'l1_headline': '维修流程四要素', 'primary_visual': 'sculpture_bar',
                 'secondary_role': 'none', 'callout_style': 'leader_line'},
                {'scene_id': 'sc07', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'center_focus',
                 'l1_headline': '例外场景', 'primary_visual': 'journey_funnel', 'secondary_role': 'none'},
                {'scene_id': 'sc08', 'layout_kind': 'summary_board', 'layout_skeleton': 'grid_5_7',
                 'l1_headline': '课后行动', 'primary_visual': 'editorial_checklist', 'secondary_role': 'none'},
            ],
        }
        bad_res = check_visual_blueprint.validate_blueprint(bad_bp)
        self.assertFalse(bad_res['ok'])
        joined = '\n'.join(bad_res['errors'])
        self.assertIn('重复展示同一组数据', joined)
        self.assertIn('漂浮圆角胶囊过多', joined)
        self.assertIn('复用了相同的版式骨架', joined)
        self.assertIn('上限 1 次', joined)
        self.assertIn('custom:*', joined)

        good_bp = {
            'episode': 'ep06_good',
            'scenes': [
                {'scene_id': 'sc05', 'layout_kind': 'data_sculpture', 'layout_skeleton': 'grid_7_5',
                 'l1_headline': '真正流失信任的，往往不是技术', 'primary_visual': 'horizontal_spotlight_bars',
                 'secondary_role': 'insight_pictogram', 'callout_style': 'leader_line'},
                {'scene_id': 'sc06', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'full_journey',
                 'l1_headline': '五步透明诊断服务动线', 'primary_visual': 'journey_funnel',
                 'secondary_role': 'none', 'callout_style': 'spotlight'},
                {'scene_id': 'sc11', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'grid_4_8',
                 'l1_headline': '维修沟通必须一次讲清四要素', 'primary_visual': 'custom:repair_quote_sheet',
                 'secondary_role': 'none', 'callout_style': 'leader_line'},
                {'scene_id': 'sc18', 'layout_kind': 'summary_board', 'layout_skeleton': 'grid_5_7',
                 'l1_headline': '真正带来门店改变的，是最后一步闭环动作', 'primary_visual': 'editorial_checklist',
                 'secondary_role': 'custom:workbook_artifact', 'callout_style': 'none'},
            ],
        }
        good_res = check_visual_blueprint.validate_blueprint(good_bp)
        self.assertTrue(good_res['ok'], good_res)
        md = check_visual_blueprint.render_markdown_table(good_bp)
        self.assertIn('custom:repair_quote_sheet', md)

        # 3. verify_delivery.py Gate A blocks v9.0.0 telemetry violations + invalid blueprint
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            vid = p / 'ok.mp4'
            subprocess.run([
                'ffmpeg', '-v', 'error', '-y',
                '-f', 'lavfi', '-i', 'color=c=white:s=1920x1080:r=24:d=2.0',
                '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=2.0',
                '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '48000', str(vid),
            ], check=True)
            bad_v9 = p / 'bad_v9.json'
            bad_v9.write_text(json.dumps({
                'schema': 'kgxc-director-audit/1',
                'total_frames': 48, 'total_beats': 4,
                'card_box_ratio': 0.0, 'summary_board_ratio': 0.0, 'max_consecutive_card_box': 0,
                'floating_walk_violations': [], 'text_actor_overlap_violations': [], 'scene_replay_violations': [],
                'camera_sway_violations': [], 'premature_reveal_violations': [],
                'info_overwrite_violations': [], 'floating_prop_violations': [], 'rapid_card_flip_violations': [],
                'redundant_data_violations': [{'scene_id': 'sc05', 'beat_id': 'b2', 'carriers': ['left_bars', 'right_kpi']}],
                'double_headline_violations': [{'scene_id': 'sc05', 'beat_id': 'b1', 'headline_ids': ['h_top', 'h_mid']}],
                'visual_pattern_violations': [{'kind': 'chart_repeat_limit', 'pattern': 'sculpture_bar', 'reason': '内置图表 sculpture_bar 重复 2 次'}],
                'camera_summary': [{'scene_id': 'sc05', 'layout_kind': 'data_sculpture', 'frames': 48, 'zoom_span': 0.05, 'pan_span_px': 32.0}],
            }), encoding='utf-8')
            bp_file = p / 'bad_bp.json'
            bp_file.write_text(json.dumps(bad_bp, ensure_ascii=False), encoding='utf-8')

            out = verify_delivery.verify_video(
                vid, check_first_frame_cover=False, render_audit=bad_v9, visual_blueprint=bp_file
            )
            self.assertFalse(out['ok'])
            self.assertTrue(any('双载体重复' in e for e in out['errors']), out['errors'])
            self.assertTrue(any('多套 L1 主标题' in e for e in out['errors']), out['errors'])
            self.assertTrue(any('重复超限' in e for e in out['errors']), out['errors'])
            self.assertTrue(any('visual_blueprint' in out['checks'] for _ in [1]))

    def test_v9_readability_skeleton_rhythm_and_no_decorative_english(self):
        """Enforce anti-rigidity skeleton rhythm, pure-Chinese UI copy, 1080p min font, and opaque store overlays."""
        import check_visual_blueprint

        js_check = f"""
const fs = require('node:fs');
const assert = require('node:assert/strict');
global.window = global;
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'visual_metaphors.js'))}, 'utf8'));
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'director_stage.js'))}, 'utf8'));
const VM = window.VisualMetaphors;
const DS = window.DirectorStage;

assert.equal(VM.READABILITY.minBodyPx, 22);
assert.equal(VM.READABILITY.minSubPx, 18);
assert.equal(VM.READABILITY.opaqueOverlayRequired, true);

// Solid-color settled checklist must NOT fade whole canvas alpha
const alphas = [];
const ctx = new Proxy({{
  globalAlpha: 1,
  measureText: t => ({{ width: String(t).length * 20 }}),
}}, {{
  get(target, prop) {{ return prop in target ? target[prop] : () => {{}}; }},
  set(target, prop, val) {{
    if (prop === 'globalAlpha') alphas.push(val);
    target[prop] = val;
    return true;
  }},
}});
VM.drawEditorialChecklist(ctx, 120, 200, 600, [
  {{ id: 'a1', title: '核对主诉', sub: '先复述再检测', revealed: true, active: true }},
], {{}}, {{ eyebrow: '课后闭环', title: '门店三步动作', settled: true }});
assert.ok(alphas.every(a => a >= 1), 'settled checklist must not dim card via globalAlpha: ' + JSON.stringify(alphas));

// Decorative English detection vs legitimate product/feature names & technical acronyms
assert.ok(DS.detectDecorativeEnglish('TRANSPARENCY KEYS · 破解黑盒的四把钥匙').length >= 1);
assert.ok(DS.detectDecorativeEnglish('核心归因结论 · ROOT CAUSE').length >= 1);
assert.ok(DS.detectDecorativeEnglish('DRILL 01 · 等待冷场演练').length >= 1);
assert.ok(DS.detectDecorativeEnglish('STEP 02 · 门店闭环动作').length >= 1);
assert.ok(DS.detectDecorativeEnglish('HIGH-SCORE SCRIPT · 正确三步示范话术').length >= 1);
assert.ok(DS.detectDecorativeEnglish('20-MINUTE ROLEPLAY DECK').length >= 1);
assert.ok(DS.detectDecorativeEnglish('A4 PRINTABLE WORKBOOK · 最后一步').length >= 1);
assert.deepEqual(DS.detectDecorativeEnglish('使用 iPhone 与 AppleCare+ 提升门店 NPS 和 WOW 体验'), []);
assert.deepEqual(DS.detectDecorativeEnglish('MyCoach 实战陪练与 A4 作业手册'), []);
assert.deepEqual(DS.detectDecorativeEnglish('开启 True Tone 原彩显示与 Find My 查找，预约 Genius Bar'), []);
assert.deepEqual(DS.detectDecorativeEnglish('Spatial Audio 空间音频、OLED 屏幕、HDMI 与 eSIM 说明'), []);

// Runtime telemetry catches decorative English, small 1080p font, translucent store card, and 3 consecutive same skeletons
const lines = [
  {{ id: 'b1', scene_id: 'sc01', layout_kind: 'cinematic_store', start: 0, end: 1 }},
  {{ id: 'b2', scene_id: 'sc02', layout_kind: 'kinetic_metaphor', start: 1, end: 2 }},
  {{ id: 'b3', scene_id: 'sc03', layout_kind: 'data_sculpture', start: 2, end: 3 }},
  {{ id: 'b4', scene_id: 'sc04', layout_kind: 'summary_board', start: 3, end: 4 }},
];
const audStore = DS.createFrameAuditor();
audStore.beginFrame(0, 0.2, DS.resolveTimeline(lines, 0.2), 'cinematic_store', {{ x: 0, y: 0, zoom: 1 }});
audStore.recordText('store_card', {{ x: 112, y: 194, w: 344, h: 180 }}, 'label', {{
  text: 'TRANSPARENCY KEYS · 破冰三要点',
  fontSize: 17,
  bgAlpha: 0.92,
  cardAlpha: 0.68,
}});
// Necessary miniature text kinds must be exempted from small_font_violations
audStore.recordText('src_note', {{ x: 120, y: 900, w: 200, h: 20 }}, 'footnote', {{ text: '示意数据', fontSize: 14 }});
audStore.recordText('chart_tick', {{ x: 120, y: 800, w: 40, h: 16 }}, 'axis', {{ text: '50%', fontSize: 14 }});
audStore.recordText('phone_clock', {{ x: 940, y: 650, w: 30, h: 12 }}, 'prop_ui', {{ text: '9:41', fontSize: 11 }});

const makeInfoAudit = (f, t, pat, sk) => {{
  const a = DS.createFrameAuditor();
  const st = DS.resolveTimeline(lines, t);
  a.beginFrame(f, t, st, st.layoutKind, {{ x: 0, y: 0, zoom: 1 }});
  a.recordVisualPattern(pat, {{ skeleton: sk }});
  return a.finalize();
}};
const merged = DS.mergeFrameAudits([
  audStore.finalize(),
  makeInfoAudit(24, 1.2, 'horizontal_spotlight_bars', 'grid_7_5'),
  makeInfoAudit(48, 2.2, 'pictogram_grid', 'grid_7_5'),
  makeInfoAudit(72, 3.2, 'custom:quote_sheet', 'grid_7_5'),
]);
assert.equal(merged.decorative_english_violations.length, 1);
assert.equal(merged.small_font_violations.length, 1);
assert.equal(merged.translucent_overlay_violations.length, 1);
assert.ok(merged.visual_pattern_violations.some(v => v.kind === 'consecutive_skeleton_limit'), JSON.stringify(merged.visual_pattern_violations));
console.log('JS_V9_READABILITY_OK');
"""
        proc = subprocess.run(['node', '-e', js_check], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr + proc.stdout)
        self.assertIn('JS_V9_READABILITY_OK', proc.stdout)

        # Blueprint validator blocks 3 consecutive identical skeletons, >50% dominance, and decorative English
        self.assertEqual(check_visual_blueprint.detect_decorative_english('True Tone 与 Find My 预约 Genius Bar'), [])
        self.assertEqual(check_visual_blueprint.detect_decorative_english('OLED 屏幕与 HDMI、eSIM、NPS 说明'), [])
        self.assertTrue(check_visual_blueprint.detect_decorative_english('HIGH-SCORE SCRIPT · 示范话术'))
        rigid_bp = {
            'episode': 'ep_rigid',
            'scenes': [
                {'scene_id': 'sc01', 'layout_kind': 'data_sculpture', 'layout_skeleton': 'grid_7_5',
                 'l1_headline': '透明沟通消除黑盒', 'eyebrow': 'TRANSPARENCY KEYS · 关键动作',
                 'primary_visual': 'horizontal_spotlight_bars', 'secondary_role': 'insight_pictogram'},
                {'scene_id': 'sc02', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'grid_7_5',
                 'l1_headline': '四步拆解客户担忧', 'primary_visual': 'journey_funnel', 'secondary_role': 'none'},
                {'scene_id': 'sc03', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'grid_7_5',
                 'l1_headline': '报价单一次讲清', 'primary_visual': 'custom:repair_quote', 'secondary_role': 'none'},
                {'scene_id': 'sc04', 'layout_kind': 'summary_board', 'layout_skeleton': 'center_focus',
                 'l1_headline': '课后三步闭环', 'primary_visual': 'editorial_checklist', 'secondary_role': 'none'},
            ],
        }
        res = check_visual_blueprint.validate_blueprint(rigid_bp)
        self.assertFalse(res['ok'])
        joined = '\n'.join(res['errors'])
        self.assertIn('英文装饰词', joined)
        self.assertIn('连续 3 场复用同一版式骨架', joined)
        self.assertIn('占比过高', joined)

        # Gate A verify_delivery blocks decorative_english, small_font, and translucent_overlay telemetry
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            audit = p / 'readability_bad.json'
            audit.write_text(json.dumps({
                'schema': 'kgxc-director-audit/1',
                'total_frames': 48, 'total_beats': 4,
                'card_box_ratio': 0.0, 'summary_board_ratio': 0.0, 'max_consecutive_card_box': 0,
                'decorative_english_violations': [{'scene_id': 'sc02', 'text_id': 'eyebrow', 'tokens': ['TRANSPARENCY KEYS']}],
                'small_font_violations': [{'scene_id': 'sc07', 'text_id': 'rules', 'font_size': 17, 'min_font_size': 22}],
                'translucent_overlay_violations': [{'scene_id': 'sc09', 'text_id': 'card1', 'card_alpha': 0.68}],
                'camera_summary': [],
            }), encoding='utf-8')
            ra = verify_delivery.check_render_audit(audit)
            self.assertEqual(ra['decorative_english_count'], 1)
            self.assertEqual(ra['small_font_count'], 1)
            self.assertEqual(ra['translucent_overlay_count'], 1)
            ra_err = '\n'.join(ra['errors'])
            self.assertIn('英文装饰词', ra_err)
            self.assertIn('过小字号', ra_err)
            self.assertIn('半透明底板', ra_err)

    def test_v9_editorial_transitions_bridge_partition_and_editorial_sfx(self):
        """v9.0.1+: Editorial transitions, front-loaded bridge partitioning, audit dedup, blueprint checks & editorial SFX pack."""
        import check_visual_blueprint
        metaphors_js = MOTION_DIR / 'visual_metaphors.js'
        director_js = MOTION_DIR / 'director_stage.js'
        # 1. JS unit checks for drawSceneTransition + planSceneTransitions + mergeFrameAudits camera dedup
        js_check = f"""
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const sandbox = {{ console, Math, Object, Array, Number, String, Boolean, Error, Map, Set, RegExp, Infinity, JSON }};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync({json.dumps(str(metaphors_js))}, 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync({json.dumps(str(director_js))}, 'utf8'), sandbox);
const VM = sandbox.VisualMetaphors;
const DS = sandbox.DirectorStage;

// Mock minimal Canvas 2D context & offscreen canvases
const makeCtx = () => {{
  const calls = [];
  const grad = {{ addColorStop() {{}} }};
  return {{
    calls,
    canvas: {{ width: 1920, height: 1080 }},
    save() {{}}, restore() {{}}, clip() {{}}, beginPath() {{}}, closePath() {{}},
    moveTo() {{}}, lineTo() {{}}, arc() {{}}, rect() {{}}, fill() {{}}, stroke() {{}},
    fillRect() {{ calls.push('fillRect'); }},
    translate() {{}}, scale() {{}}, rotate() {{}},
    createLinearGradient() {{ return grad; }},
    drawImage(img) {{ calls.push('drawImage:' + (img && img.id)); }},
  }};
}};
const bufA = {{ id: 'A', width: 1920, height: 1080 }};
const bufB = {{ id: 'B', width: 1920, height: 1080 }};
for (const type of ['cut', 'slide', 'paper_slide', 'card_flip', 'wipe', 'iris', 'zoom_through']) {{
  const c0 = makeCtx();
  VM.drawSceneTransition(c0, bufA, bufB, 0, {{ type }});
  assert.deepEqual(c0.calls, ['drawImage:A'], type + ' p=0');
  const c1 = makeCtx();
  VM.drawSceneTransition(c1, bufA, bufB, 1, {{ type }});
  assert.deepEqual(c1.calls, ['drawImage:B'], type + ' p=1');
  const cm = makeCtx();
  VM.drawSceneTransition(cm, bufA, bufB, 0.5, {{ type }}, {{ accent: '#254C99', gold: '#D98A2B' }});
  assert.ok(cm.calls.some(x => x.startsWith('drawImage:')), type + ' p=0.5');
}}

// Partition & bridge planning
const lines = [
  {{ id: 'b1', scene_id: 'sc01', layout_kind: 'kinetic_metaphor', start: 0.0, end: 4.0 }},
  {{ id: 'b2', scene_id: 'sc02', layout_kind: 'cinematic_store',  start: 4.2, end: 8.5 }},
  {{ id: 'b3', scene_id: 'sc03', layout_kind: 'summary_board',    start: 8.7, end: 12.0 }},
];
const part = DS.partitionSceneFrames(lines, 12.0, 24);
// Default disabled => 0 bridges
const offPlan = DS.planSceneTransitions(part.segments, {{}});
assert.equal(offPlan.enabled, false);
assert.equal(offPlan.bridges.length, 0);
assert.equal(offPlan.timelinePieces.length, 3);

// Auto transitions => 2 front-loaded bridges (7 pre + 2 post = 9f)
const onPlan = DS.planSceneTransitions(part.segments, {{ auto: true }});
assert.equal(onPlan.enabled, true);
assert.equal(onPlan.bridges.length, 2);
assert.equal(onPlan.bridges[0].spec.type, 'wipe');
assert.equal(onPlan.bridges[0].preFrames, 7);
assert.equal(onPlan.bridges[0].postFrames, 2);
assert.equal(onPlan.bridges[0].freezeBFrame, onPlan.bridges[0].endFrame);
// Exact contiguous [0, totalFrames) coverage with zero gaps/overlaps
let cursor = 0;
for (const piece of onPlan.timelinePieces) {{
  assert.equal(piece.startFrame, cursor, 'gap/overlap at ' + JSON.stringify(piece));
  assert.ok(piece.endFrame > piece.startFrame);
  cursor = piece.endFrame;
}}
assert.equal(cursor, part.totalFrames);
// Progress strictly inside (0, 1)
const pFirst = DS.bridgeProgress(onPlan.bridges[0].startFrame, onPlan.bridges[0]);
const pLast = DS.bridgeProgress(onPlan.bridges[0].endFrame - 1, onPlan.bridges[0]);
assert.ok(pFirst > 0 && pFirst < 0.2, 'pFirst=' + pFirst);
assert.ok(pLast > 0.8 && pLast < 1, 'pLast=' + pLast);

// mergeFrameAudits aggregates split camera_summary entries for the same scene_id and preserves exact cross-segment min/max camera span
const merged = DS.mergeFrameAudits([
  {{ total_frames: 90, beat_order: [{{ beat_id: 'b1', scene_id: 'sc01', layout_kind: 'kinetic_metaphor' }}], camera_summary: [{{ scene_id: 'sc01', layout_kind: 'kinetic_metaphor', frames: 90, pan_span_px: 24, zoom_span: 0.033, min_x: -24, max_x: 0, min_y: 0, max_y: 0, min_zoom: 0.987, max_zoom: 1.02, moving_ratio: 0.4, direction_reversals: 0 }}] }},
  {{ total_frames: 9,  beat_order: [{{ beat_id: 'b1', scene_id: 'sc01', layout_kind: 'kinetic_metaphor' }}, {{ beat_id: 'b2', scene_id: 'sc02', layout_kind: 'cinematic_store' }}], camera_summary: [{{ scene_id: 'sc01', layout_kind: 'kinetic_metaphor', frames: 7, pan_span_px: 2, zoom_span: 0.002, min_x: -26, max_x: -24, min_y: 0, max_y: 0, min_zoom: 0.985, max_zoom: 0.987, moving_ratio: 0.0, direction_reversals: 0 }}, {{ scene_id: 'sc02', layout_kind: 'cinematic_store', frames: 2, pan_span_px: 2, zoom_span: 0.003, min_x: -26, max_x: -24, min_y: 0, max_y: 0, min_zoom: 0.984, max_zoom: 0.987, moving_ratio: 0.0, direction_reversals: 0 }}] }},
  {{ total_frames: 98, beat_order: [{{ beat_id: 'b2', scene_id: 'sc02', layout_kind: 'cinematic_store' }}], camera_summary: [{{ scene_id: 'sc02', layout_kind: 'cinematic_store', frames: 98, pan_span_px: 24, zoom_span: 0.033, min_x: -24, max_x: 0, min_y: 0, max_y: 0, min_zoom: 0.987, max_zoom: 1.02, moving_ratio: 0.5, direction_reversals: 0 }}] }},
]);
assert.equal(merged.total_frames, 197);
assert.equal(merged.camera_summary.length, 2);
assert.equal(merged.camera_summary[0].frames, 97);
assert.equal(merged.camera_summary[0].pan_span_px, 26);
assert.equal(merged.camera_summary[0].zoom_span, 0.035);
assert.equal(merged.camera_summary[1].frames, 100);
assert.equal(merged.camera_summary[1].zoom_span, 0.036);
console.log('JS_V9_TRANSITIONS_OK');
"""
        proc = subprocess.run(['node', '-e', js_check], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr + proc.stdout)
        self.assertIn('JS_V9_TRANSITIONS_OK', proc.stdout)

        # 2. Blueprint validator catches banned/repeated transitions and accepts curated editorial ones
        bad_tr_bp = {
            'episode': 'ep_tr_bad',
            'scenes': [
                {'scene_id': 'sc01', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'center_focus',
                 'l1_headline': '开篇总览', 'primary_visual': 'custom:orbit', 'secondary_role': 'none'},
                {'scene_id': 'sc02', 'layout_kind': 'data_sculpture', 'layout_skeleton': 'grid_6_6',
                 'l1_headline': '误区翻转', 'primary_visual': 'horizontal_spotlight_bars', 'secondary_role': 'none',
                 'transition_in': {'type': 'card_flip', 'sfx': 'page_turn'}},
                {'scene_id': 'sc03', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'grid_5_7',
                 'l1_headline': '连续翻卡超限', 'primary_visual': 'custom:scale', 'secondary_role': 'none',
                 'transition_in': {'type': 'card_flip', 'sfx': 'page_turn'}},
                {'scene_id': 'sc04', 'layout_kind': 'summary_board', 'layout_skeleton': 'center_focus',
                 'l1_headline': '禁用故障风', 'primary_visual': 'editorial_checklist', 'secondary_role': 'none',
                 'transition_in': {'type': 'glitch'}},
            ],
        }
        bad_res = check_visual_blueprint.validate_blueprint(bad_tr_bp)
        self.assertFalse(bad_res['ok'])
        joined = '\n'.join(bad_res['errors'])
        self.assertIn('连续使用同一种高强调转场', joined)
        self.assertIn('不在低认知负荷白名单内', joined)

        # 3. Verify course-editorial-v1 curated SFX pack integrity
        editorial_dir = SKILL_ROOT / 'assets' / 'sfx' / 'course-editorial-v1'
        pal = json.loads((editorial_dir / 'palette.json').read_text(encoding='utf-8'))
        self.assertEqual(pal['id'], 'course-editorial-v1')
        self.assertEqual(len(pal['assets']), 9)
        import hashlib, wave
        for a in pal['assets']:
            wav_p = editorial_dir / a['path']
            self.assertTrue(wav_p.is_file(), f'missing {wav_p}')
            self.assertEqual(hashlib.sha256(wav_p.read_bytes()).hexdigest(), a['sha256'])
            with wave.open(str(wav_p), 'rb') as w:
                self.assertEqual((w.getframerate(), w.getnchannels(), w.getsampwidth()), (48000, 2, 2))

    def test_v9_1_spatial_choreography_and_anti_static_ppt_guard(self):
        """v9.1.0: FLIP reflow, hero-to-header, full-to-split, focus camera, masked text, choreo cards & Gate A static-PPT guard."""
        js_check = f"""
const fs = require('node:fs');
const assert = require('node:assert/strict');
global.window = global;
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'visual_metaphors.js'))}, 'utf8'));
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'director_stage.js'))}, 'utf8'));
const VM = window.VisualMetaphors;
const DS = window.DirectorStage;

assert.equal(DS.VERSION, '3.1.0');
assert.ok(DS.CHOREOGRAPHY_MODES.includes('hero_to_dock'));
assert.ok(DS.CHOREOGRAPHY_MODES.includes('center_grow_row'));
assert.ok(DS.CHOREOGRAPHY_MODES.includes('full_to_split'));
assert.ok(DS.CHOREOGRAPHY_MODES.includes('accordion_stack'));

// 1. evalHeroToHeader moves & scales from center hero to docked top header
const h0 = DS.evalHeroToHeader(0.6, 3.0, {{ x: 960, y: 470, scale: 1.28 }}, {{ x: 960, y: 210, scale: 0.78 }});
const h1 = DS.evalHeroToHeader(4.0, 3.0, {{ x: 960, y: 470, scale: 1.28 }}, {{ x: 960, y: 210, scale: 0.78 }});
assert.ok(h0.y > 450 && h0.scale > 1.2 && !h0.docked);
assert.ok(Math.abs(h1.y - 210) < 1 && Math.abs(h1.scale - 0.78) < 0.01 && h1.docked);

// 2. evalStageSplit glides metaphor from centered full stage to left docked split
const sp0 = DS.evalStageSplit(1.0, 3.0, {{ x: 360, y: 230, w: 1200, h: 600 }}, {{ x: 120, y: 260, w: 680, h: 570 }});
const sp1 = DS.evalStageSplit(4.0, 3.0, {{ x: 360, y: 230, w: 1200, h: 600 }}, {{ x: 120, y: 260, w: 680, h: 570 }});
assert.ok(sp0.w > 1150 && !sp0.isSplit);
assert.ok(Math.abs(sp1.x - 120) < 1 && Math.abs(sp1.w - 680) < 1 && sp1.isSplit);

// 3. evalReflowCards works across all 3 modes with zero hidden placeholders & real spatial reflow
const items = [
  {{ id: 's1', at: 1.0 }},
  {{ id: 's2', at: 3.0 }},
  {{ id: 's3', at: 5.0 }},
  {{ id: 's4', at: 7.0 }},
];
const stage = {{ x: 120, y: 250, w: 1680, h: 580 }};
const htd1 = DS.evalReflowCards(items, 1.5, stage, {{ mode: 'hero_to_dock', settleAt: 9.0 }});
assert.equal(htd1[0].visible, true);
assert.equal(htd1[1].visible, false);
assert.equal(htd1[0].role, 'hero');
const htd2 = DS.evalReflowCards(items, 3.8, stage, {{ mode: 'hero_to_dock', settleAt: 9.0 }});
assert.equal(htd2[0].role, 'dock');
assert.equal(htd2[1].role, 'hero');
assert.ok(htd2[0].w < htd1[0].w - 100, 'card 0 must shrink when docking');
assert.ok(htd2[0].x < htd1[0].x - 100, 'card 0 must glide left into dock');
const htdSet = DS.evalReflowCards(items, 10.0, stage, {{ mode: 'hero_to_dock', settleAt: 9.0 }});
assert.equal(htdSet[0].role, 'settled');
assert.equal(htdSet[3].role, 'settled');
assert.ok(Math.abs(htdSet[0].w - htdSet[3].w) < 2);

const cgr1 = DS.evalReflowCards(items, 1.6, stage, {{ mode: 'center_grow_row' }});
const cgr4 = DS.evalReflowCards(items, 8.0, stage, {{ mode: 'center_grow_row' }});
assert.ok(cgr1[0].cx === 960 && cgr4[0].x < cgr1[0].x - 150, 'center_grow_row shifts card 0 left as siblings arrive');

const acc1 = DS.evalReflowCards(items.slice(0, 3), 1.6, {{ x: 840, y: 250, w: 960, h: 580 }}, {{ mode: 'accordion_stack' }});
const acc3 = DS.evalReflowCards(items.slice(0, 3), 6.0, {{ x: 840, y: 250, w: 960, h: 580 }}, {{ mode: 'accordion_stack' }});
assert.ok(acc1[0].y > acc3[0].y + 40 && acc1[0].h > acc3[0].h + 30, 'accordion_stack centers first card then compacts upward');

// 4. buildFocusCamera produces real non-trivial zoom/pan keyframes
const kfs = DS.buildFocusCamera([
  {{ at: 0.0, focusX: 960, focusY: 540, zoom: 1.0 }},
  {{ at: 2.0, focusX: 1400, focusY: 420, zoom: 1.18, hold: 1.5 }},
  {{ at: 4.5, focusX: 960, focusY: 540, zoom: 1.0 }},
]);
const cMid = DS.evalCamera(kfs, 2.2, 2.2);
assert.ok(cMid.zoom > 1.15 && cMid.x > 60, JSON.stringify(cMid));

// 5. VisualMetaphors v9.1 drawing helpers execute cleanly
const noop = () => {{}};
const mockCtx = new Proxy({{
  measureText: t => ({{ width: String(t).length * 22 }}),
  createLinearGradient: () => ({{ addColorStop: noop }}),
  createRadialGradient: () => ({{ addColorStop: noop }}),
}}, {{
  get(target, prop) {{ return prop in target ? target[prop] : noop; }},
  set() {{ return true; }},
}});
const pal = {{ accent: '#254C99', ink: '#1E2430', muted: '#5A6270', lineStrong: '#CFC8BA', soft: '#EAEFF7' }};
const mTxt = VM.drawMaskedTextReveal(mockCtx, '店长服务督导四步法', 960, 440, 0.8, {{ fontSize: 72, underlineColor: '#D98A2B' }});
assert.ok(mTxt && mTxt.w > 100);
const cRes = VM.drawChoreoCard(mockCtx, htd2[1], {{ badge: '第 02 步', title: '点出一漏', sub: '聚焦漏掉的一个关键动作', detail: '一次只纠一点' }}, pal);
assert.ok(cRes && cRes.rect.w > 400 && cRes.fontSize >= 22);
VM.drawConnectorFlow(mockCtx, 200, 400, 500, 400, 1.0, {{ t: 1.2, color: '#254C99' }});

// 5b. v9.1.1 evalPhaseSwap (strict zero-overlap Exit-then-Enter) & 3 distinct stage archetypes
const swBefore = DS.evalPhaseSwap(2.5, 3.0);
const swGap = DS.evalPhaseSwap(2.98, 3.0);
const swAfter = DS.evalPhaseSwap(3.15, 3.0);
assert.equal(swBefore.inA, true);
assert.equal(swBefore.inB, false);
assert.equal(swGap.inA, false);
assert.equal(swGap.inB, false); // strict gap -> zero text collision!
assert.equal(swAfter.inA, false);
assert.equal(swAfter.inB, true);
const rCycle = VM.drawRadialCycleStage(mockCtx, 960, 560, 165, [
  {{ id: 'r1', at: 0, num: '01', title: '现场诊断', sub: '三处找实据', col: '#254C99' }},
  {{ id: 'r2', at: 1, num: '02', title: '聚焦计划', sub: '月盯一重点', col: '#944A18' }},
], 1.5, pal);
assert.equal(rCycle.length, 2);
const eStrip = VM.drawEditorialStrip(mockCtx, acc1[0], {{ badge: '洞察', title: '抓准过程行为', sub: '动作稳了结果才稳', col: '#1C7858' }}, pal);
assert.ok(eStrip && eStrip.fontSize >= 22);
const tSpot = VM.drawTimelineSpotlightStage(mockCtx, [
  {{ id: 's1', at: 0, num: '01', title: '具体肯定', sub: '先赞具体亮点', col: '#254C99' }},
  {{ id: 's2', at: 1, num: '02', title: '点出一漏', sub: '只聚焦一个动作', col: '#944A18' }},
], 1.6, stage, pal, {{ settleAt: 4.0 }});
assert.ok(tSpot.length >= 1);

// 6. Gate A auditor catches static PPT grid & skeleton placeholders, and passes dynamic FLIP choreography (including merged parity)
const lines = [
  {{ id: 'b1', scene_id: 'sc_static', layout_kind: 'kinetic_metaphor', start: 0, end: 4.0 }},
  {{ id: 'b2', scene_id: 'sc_choreo', layout_kind: 'kinetic_metaphor', start: 4.0, end: 8.0 }},
];
const audA = DS.createFrameAuditor();
const audB = DS.createFrameAuditor();
for (let f = 0; f < 96; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  audA.beginFrame(f, t, st, st.layoutKind, {{ x: -20 + f * 0.2, y: 0, zoom: 0.99 + f * 0.0003 }});
  audA.recordMotionElement('c1', {{ x: 120, y: 300, w: 400, h: 240 }}, {{ scale: 1 }});
  audA.recordMotionElement('c2', {{ x: 540, y: 300, w: 400, h: 240 }}, {{ scale: 1 }});
  audA.recordMotionElement('c3', {{ x: 960, y: 300, w: 400, h: 240 }}, {{ scale: 1 }});
  audA.recordSkeletonPlaceholder('c4_skel', {{ x: 1380, y: 300, w: 400, h: 240 }});
}}
for (let f = 96; f < 192; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  const sT = st.sceneT;
  audB.beginFrame(f, t, st, st.layoutKind, {{ x: 0, y: 0, zoom: 1.0 + sT * 0.01 }});
  audB.recordChoreography('hero_to_dock');
  const lay = DS.evalReflowCards([{{ id: 'd1', at: 0 }}, {{ id: 'd2', at: 1.0 }}, {{ id: 'd3', at: 2.0 }}], sT, stage, {{ mode: 'hero_to_dock', settleAt: 3.2 }});
  for (const cd of lay) {{
    if (cd.visible) audB.recordMotionElement(cd.id, cd, {{ scale: cd.scale }});
  }}
}}
const merged = DS.mergeFrameAudits([audA.finalize(), audB.finalize()]);
assert.equal(merged.static_ppt_grid_violations.length, 1, JSON.stringify(merged.static_ppt_grid_violations));
assert.equal(merged.static_ppt_grid_violations[0].scene_id, 'sc_static');
assert.equal(merged.skeleton_placeholder_violations.length, 1);
assert.equal(merged.motion_summary.find(m => m.scene_id === 'sc_choreo').has_spatial_motion, true);
console.log('JS_V9_1_CHOREO_OK');
"""
        proc = subprocess.run(['node', '-e', js_check], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr + proc.stdout)
        self.assertIn('JS_V9_1_CHOREO_OK', proc.stdout)

        # Blueprint validator checks motion_choreography & rejects skeleton placeholder walls
        import check_visual_blueprint
        bad_ch_bp = {
            'episode': 'ep_choreo_bad',
            'scenes': [
                {'scene_id': 'sc01', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'center_focus',
                 'l1_headline': '开篇总览', 'primary_visual': 'custom:hero', 'secondary_role': 'none',
                 'motion_choreography': 'hero_to_dock', 'use_skeleton_placeholders': True},
                {'scene_id': 'sc02', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'full_journey',
                 'l1_headline': '第二步拆解', 'primary_visual': 'custom:steps', 'secondary_role': 'none',
                 'motion_choreography': 'hero_to_dock'},
                {'scene_id': 'sc03', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'grid_5_7',
                 'l1_headline': '第三步拆解', 'primary_visual': 'custom:scale', 'secondary_role': 'none',
                 'motion_choreography': 'hero_to_dock'},
            ],
        }
        res_bad = check_visual_blueprint.validate_blueprint(bad_ch_bp)
        self.assertFalse(res_bad['ok'])
        joined = '\n'.join(res_bad['errors'])
        self.assertIn('虚线灰条骨架占位槽', joined)
        self.assertIn('连续 3 场复用同一种空间编舞', joined)

        # v9.1.2 anti-template guard: caps any built-in stage <= 1, requires concrete motion_beat_plan & >= 50% custom:*
        bad_v91_bp = {
            'version': '9.1.0',
            'episode': 'ep_v91_lazy',
            'scenes': [
                {'scene_id': 'sc01', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'center_focus',
                 'l1_headline': '环形四步闭环', 'primary_visual': 'custom:orbit', 'secondary_role': 'none',
                 'motion_choreography': 'radial_cycle', 'motion_beat_plan': ['先居中开场', '原地淡入四个框']},
                {'scene_id': 'sc02', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'full_journey',
                 'l1_headline': '又套一遍环形', 'primary_visual': 'journey_funnel', 'secondary_role': 'none',
                 'motion_choreography': 'radial_cycle'},
                {'scene_id': 'sc03', 'layout_kind': 'data_sculpture', 'layout_skeleton': 'grid_5_7',
                 'l1_headline': '指标对比', 'primary_visual': 'horizontal_spotlight_bars', 'secondary_role': 'none',
                 'motion_choreography': 'full_to_split', 'motion_beat_plan': ['全幅柱图登场', '缩移左侧展开洞察']},
                {'scene_id': 'sc04', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'grid_7_5',
                 'l1_headline': '人像占比', 'primary_visual': 'pictogram_grid', 'secondary_role': 'none',
                 'motion_choreography': 'bespoke_metaphor', 'motion_beat_plan': ['点阵放大聚焦', '收拢左侧出结论']},
            ],
        }
        res_v91_bad = check_visual_blueprint.validate_blueprint(bad_v91_bp)
        self.assertFalse(res_v91_bad['ok'])
        j91 = '\n'.join(res_v91_bad['errors'])
        self.assertIn('预置动效原语 "radial_cycle" 重复出现', j91)
        self.assertIn('必填 motion_beat_plan', j91)
        self.assertIn('惰性静态/套模板描述', j91)
        self.assertIn('占比 ≥ 50%', j91)

        # verify_delivery.check_render_audit fails on static_ppt_grid & skeleton_placeholder
        with tempfile.TemporaryDirectory() as tmp:
            audit_p = Path(tmp) / 'audit.json'
            audit_p.write_text(json.dumps({
                'total_frames': 120,
                'total_beats': 4,
                'card_box_ratio': 0.0,
                'summary_board_ratio': 0.0,
                'max_consecutive_card_box': 0,
                'static_ppt_grid_violations': [{'scene_id': 'sc_static', 'tracked_elements': 3}],
                'skeleton_placeholder_violations': [{'scene_id': 'sc_static', 'placeholder_id': 'slot_2'}],
                'camera_summary': [],
            }, ensure_ascii=False), encoding='utf-8')
            chk = verify_delivery.check_render_audit(audit_p)
            self.assertEqual(chk['static_ppt_grid_count'], 1)
            self.assertEqual(chk['skeleton_placeholder_count'], 1)
            self.assertTrue(any('静态网格 PPT' in e for e in chk['errors']), chk['errors'])
            self.assertTrue(any('虚线灰条骨架占位槽' in e for e in chk['errors']))

    def test_v931_anti_flash_media_reuse_transition_and_glyph_gates(self):
        """v9.3.1: enforce transition coverage, media asset anti-recycling, missing-glyph check, and scene dwell guard."""
        import check_visual_blueprint
        # 1. Blueprint v9.3.1 catches low transition coverage, adjacent/excess media reuse, and raw screenshot without zoom/callout
        bad_bp = {
            'version': '9.3.0',
            'episode': 'v931-bad',
            'scenes': [
                {
                    'scene_id': 's1', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'center_focus',
                    'l1_headline': '评价价值', 'primary_visual': 'custom:store_radar', 'secondary_role': 'none',
                    'motion_choreography': 'bespoke_metaphor',
                    'motion_beat_plan': ['雷达居中展开三维度', '讲到信任时高亮口碑节点'],
                    'media_assets': ['store_wide.jpg'],
                },
                {
                    'scene_id': 's2', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'full_journey',
                    'l1_headline': '后台截图', 'primary_visual': 'custom:backend_screenshot', 'secondary_role': 'none',
                    'motion_choreography': 'custom_choreo',
                    'motion_beat_plan': ['直接把页面放出来', '旁白讲完切下一句'],
                    'transition_in': 'cut',
                    'media_assets': ['store_wide.jpg'],
                },
                {
                    'scene_id': 's3', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'split_compare',
                    'l1_headline': '对比分析', 'primary_visual': 'custom:compare_board', 'secondary_role': 'none',
                    'motion_choreography': 'bespoke_metaphor',
                    'motion_beat_plan': ['左栏展开自然到店流程', '右栏滑入团购履约对比'],
                    'transition_in': 'cut',
                    'media_assets': ['other.jpg'],
                },
                {
                    'scene_id': 's4', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'top_hero_bottom_takeaway',
                    'l1_headline': '门店检查', 'primary_visual': 'custom:inspect_map', 'secondary_role': 'none',
                    'motion_choreography': 'bespoke_metaphor',
                    'motion_beat_plan': ['顶部平面图依次点亮区域', '底部弹出三项检查结论'],
                    'transition_in': 'cut',
                    'media_assets': ['store_wide.jpg'],
                },
                {
                    'scene_id': 's5', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'grid_7_5',
                    'l1_headline': '案例复盘', 'primary_visual': 'custom:case_replay', 'secondary_role': 'none',
                    'motion_choreography': 'custom_choreo',
                    'motion_beat_plan': ['左侧时间轴逐条推进', '右侧同步拉出归因箭头'],
                    'transition_in': 'slide',
                    'media_assets': ['store_wide.jpg'],
                },
                {
                    'scene_id': 's6', 'layout_kind': 'summary_board', 'layout_skeleton': 'center_focus',
                    'l1_headline': '要点总结', 'primary_visual': 'custom:six_points', 'secondary_role': 'none',
                    'motion_choreography': 'steady_board',
                    'transition_in': 'cut',
                    'media_assets': ['store_wide.jpg'],
                },
            ],
        }
        res_bad = check_visual_blueprint.validate_blueprint(bad_bp)
        self.assertFalse(res_bad['ok'])
        joined = '\n'.join(res_bad['errors'])
        self.assertIn('连续复用同一实拍/截图素材', joined)
        self.assertIn('重复出现', joined)
        self.assertIn('局部放大特写', joined)
        self.assertIn('转场覆盖率过低', joined)

        # 2. JS DirectorStage auditor + mergeFrameAudits catch media reuse, blurry upscale, and Chinese missing-glyph holes
        ds_path = Path(__file__).resolve().parent.parent / 'workbench' / 'motion' / 'director_stage.js'
        js_code = f"""
const fs = require('fs');
const vm = require('vm');
const sandbox = {{ window: {{}}, console }};
vm.runInNewContext(fs.readFileSync({json.dumps(str(ds_path))}, 'utf8'), sandbox);
const DS = sandbox.window.DirectorStage;
function runOne(sceneId, text, assetId, natW, drawW) {{
  const a = DS.createFrameAuditor();
  a.beginFrame(0, 0.0, {{ sceneId, beatId: sceneId + '_b1', sceneT: 0, layoutKind: 'kinetic_metaphor' }}, 'kinetic_metaphor', DS.steadyCamera());
  a.recordText('t1', {{ x: 120, y: 120, w: 600, h: 48 }}, 'headline', {{ text, fontSize: 36 }});
  a.recordMediaAsset(assetId, {{ x: 120, y: 240, w: drawW, h: 400 }}, {{ naturalWidth: natW }});
  return a.finalize();
}}
const a1 = runOne('s1', '有新的对应证据再考  重提', 'store_bg.jpg', 300, 900);
const a2 = runOne('s2', '正常清晰的中文标题', 'store_bg.jpg', 1200, 800);
const merged = DS.mergeFrameAudits([a1, a2]);
console.log(JSON.stringify({{
  glyphs: merged.missing_glyph_violations.length,
  media: merged.media_reuse_violations.length,
  reasons: merged.media_reuse_violations.map(x => x.reason),
}}));
"""
        out = subprocess.check_output(['node', '-e', js_code], text=True).strip()
        parsed = json.loads(out)
        self.assertEqual(parsed['glyphs'], 1)
        self.assertGreaterEqual(parsed['media'], 2)
        self.assertTrue(any(('糊图' in r or '发糊' in r) for r in parsed['reasons']))
        self.assertTrue(any('连续复用' in r for r in parsed['reasons']))

        # 3. verify_delivery.check_render_audit fails on missing_glyph_violations & media_reuse_violations
        with tempfile.TemporaryDirectory() as tmp:
            audit_p = Path(tmp) / 'audit931.json'
            audit_p.write_text(json.dumps({
                'total_frames': 120,
                'total_beats': 4,
                'card_box_ratio': 0.0,
                'summary_board_ratio': 0.0,
                'max_consecutive_card_box': 0,
                'missing_glyph_violations': [{'scene_id': 's1', 'text_id': 't1', 'text': '有新的证据再考  重提'}],
                'media_reuse_violations': [{'asset_id': 'store_bg.jpg', 'reason': '连续复用同一实拍素材'}],
                'camera_summary': [],
            }, ensure_ascii=False), encoding='utf-8')
            chk = verify_delivery.check_render_audit(audit_p)
            self.assertEqual(chk['missing_glyph_count'], 1)
            self.assertEqual(chk['media_reuse_count'], 1)
            self.assertTrue(any('缺字白洞' in e for e in chk['errors']))
            self.assertTrue(any('实拍/截图素材高频重复' in e for e in chk['errors']))

    def test_v940_locked_camera_shot_cuts_element_liveness_and_continuity(self):
        """v9.4.0: ban slow push/sway camera cheats, allow locked+shot_cuts, enforce element liveness & cross-scene continuity."""
        import check_visual_blueprint
        js_code = f"""
const fs = require('node:fs');
const assert = require('node:assert/strict');
global.window = global;
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'visual_metaphors.js'))}, 'utf8'));
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'director_stage.js'))}, 'utf8'));
const VM = window.VisualMetaphors;
const DS = window.DirectorStage;

// 1. evalShotCuts switches cleanly with zero interpolation
const shots = [
  {{ at: 0.0, id: 'wide', x: 0, y: 0, zoom: 1.0 }},
  {{ at: 2.0, id: 'prop_cu', focusX: 1260, focusY: 500, zoom: 1.45 }},
  {{ at: 4.0, id: 'medium', x: 0, y: 0, zoom: 1.0 }},
];
assert.equal(DS.evalShotCuts(shots, 1.99).shotId, 'wide');
assert.equal(DS.evalShotCuts(shots, 1.99).zoom, 1.0);
const cu = DS.evalShotCuts(shots, 2.0);
assert.equal(cu.shotId, 'prop_cu');
assert.equal(cu.zoom, 1.45);
assert.ok(cu.x > 0, 'close-up focuses right toward prop');

// 2. evalTransformChain, evalSceneExit, evalSharedAnchor, drawMorphShape, drawContinuousConnector
const tc0 = DS.evalTransformChain([
  {{ at: 0, x: 960, y: 480, w: 600, h: 200, scale: 1.1, holdUntil: 2.0 }},
  {{ at: 2.6, x: 160, y: 200, w: 360, h: 110, scale: 0.9 }},
], 1.5);
const tc1 = DS.evalTransformChain([
  {{ at: 0, x: 960, y: 480, w: 600, h: 200, scale: 1.1, holdUntil: 2.0 }},
  {{ at: 2.6, x: 160, y: 200, w: 360, h: 110, scale: 0.9 }},
], 2.8);
assert.equal(tc0.x, 960);
assert.equal(tc1.x, 160);
assert.equal(DS.evalSceneExit(9.0, 10.0).exiting, false);
assert.equal(DS.evalSceneExit(9.8, 10.0).exiting, true);
const midAnc = DS.evalSharedAnchor({{ x: 100, y: 200, w: 400, h: 160 }}, {{ x: 900, y: 400, w: 200, h: 80 }}, 0.5);
assert.ok(midAnc.x > 400 && midAnc.x < 600);

const noop = () => {{}};
const mockCtx = new Proxy({{
  canvas: {{ width: 1920, height: 1080 }},
  measureText: s => ({{ width: String(s).length * 20 }}),
  createLinearGradient: () => ({{ addColorStop: noop }}),
}}, {{ get: (t, p) => (p in t ? t[p] : noop), set: () => true }});
const ms = VM.drawMorphShape(mockCtx, {{ x: 100, y: 100, w: 400, h: 200 }}, {{ x: 300, y: 200, w: 200, h: 80 }}, 0.5, {{ fill: '#fff' }});
assert.ok(ms.w > 250 && ms.w < 350);
const cc = VM.drawContinuousConnector(mockCtx, [{{ x: 100, y: 200 }}, {{ x: 500, y: 200 }}, {{ x: 500, y: 500 }}], 0.6, {{ color: '#254C99' }});
assert.ok(cc && cc.tip && cc.tip.x >= 490);

// 3. Continuous transitions & bridge planning
const segLines = [
  {{ id: 'b1', scene_id: 's1', layout_kind: 'kinetic_metaphor', start: 0, end: 5 }},
  {{ id: 'b2', scene_id: 's2', layout_kind: 'data_sculpture', start: 5, end: 10 }},
  {{ id: 'b3', scene_id: 's3', layout_kind: 'cinematic_store', start: 10, end: 15 }},
  {{ id: 'b4', scene_id: 's4', layout_kind: 'cinematic_store', start: 15, end: 20 }},
];
const part = DS.partitionSceneFrames(segLines, 20, 24);
const plan = DS.planSceneTransitions(part.segments, {{
  transitions: {{ s2: 'shared_anchor', s3: 'shared_canvas_morph', s4: 'shot_cut' }},
}});
assert.equal(plan.bridges.length, 2, 'shot_cut stays crisp 0-frame cut while shared_anchor & shared_canvas_morph build bridges');
assert.equal(plan.bridges[0].frameCount, 16);
assert.equal(plan.bridges[1].frameCount, 14);
const autoPlan = DS.planSceneTransitions(part.segments, {{ auto: true }});
assert.equal(autoPlan.bridges[0].spec.type, 'shared_canvas_morph');
assert.equal(autoPlan.bridges[2].spec.type, 'actor_carry');

// 4. Auditor catches slow Ken Burns push-in, lateral sway, camera-excused static PPT, and frozen-after-beat-1 liveness;
//    passes locked camera + element animation AND discrete shot_cuts!
const lines = [
  {{ id: 'b1', scene_id: 'sc_slow_push', layout_kind: 'kinetic_metaphor', start: 0, end: 4 }},
  {{ id: 'b2', scene_id: 'sc_sway_static', layout_kind: 'kinetic_metaphor', start: 4, end: 8 }},
  {{ id: 'b3', scene_id: 'sc_dead_tail', layout_kind: 'kinetic_metaphor', start: 8, end: 10 }},
  {{ id: 'b4', scene_id: 'sc_dead_tail', layout_kind: 'kinetic_metaphor', start: 10, end: 12 }},
  {{ id: 'b5', scene_id: 'sc_dead_tail', layout_kind: 'kinetic_metaphor', start: 12, end: 14 }},
  {{ id: 'b6', scene_id: 'sc_good_locked', layout_kind: 'kinetic_metaphor', start: 14, end: 16 }},
  {{ id: 'b7', scene_id: 'sc_good_locked', layout_kind: 'kinetic_metaphor', start: 16, end: 18 }},
  {{ id: 'b8', scene_id: 'sc_good_locked', layout_kind: 'kinetic_metaphor', start: 18, end: 20 }},
  {{ id: 'b9', scene_id: 'sc_good_cuts', layout_kind: 'cinematic_store', start: 20, end: 25 }},
];
const aud = DS.createFrameAuditor();
for (let f = 0; f < 600; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  const sT = st.sceneT;
  if (st.sceneId === 'sc_slow_push') {{
    // Exact DeepSeek v2 cheat: tiny linear push 1.0 -> 1.045 over 4s
    aud.beginFrame(f, t, st, st.layoutKind, {{ x: 0, y: 0, zoom: 1.0 + (sT / 4) * 0.045 }});
    aud.recordMotionBeat('anim');
  }} else if (st.sceneId === 'sc_sway_static') {{
    // Exact DeepSeek v1 cheat: alternating left/right sway + big zoom on 3 static cards
    aud.beginFrame(f, t, st, st.layoutKind, {{ x: Math.sin(sT * 3) * 55, y: 0, zoom: 1.0 + (sT / 4) * 0.12 }});
    aud.recordMotionElement('k1', {{ x: 120, y: 300, w: 400, h: 200 }});
    aud.recordMotionElement('k2', {{ x: 560, y: 300, w: 400, h: 200 }});
    aud.recordMotionElement('k3', {{ x: 1000, y: 300, w: 400, h: 200 }});
  }} else if (st.sceneId === 'sc_dead_tail') {{
    // Moves briefly on beat 1 (b3), then completely frozen on b4 & b5
    aud.beginFrame(f, t, st, st.layoutKind, DS.steadyCamera());
    const x = sT < 0.5 ? (100 + sT * 120) : 160;
    aud.recordMotionElement('d1', {{ x, y: 300, w: 400, h: 200 }});
  }} else if (st.sceneId === 'sc_good_locked') {{
    // Locked camera + real element animation across beats
    aud.beginFrame(f, t, st, st.layoutKind, DS.steadyCamera());
    const pos = DS.evalTransformChain([
      {{ at: 0.0, x: 600, y: 360, w: 720, h: 260 }},
      {{ at: 2.2, x: 120, y: 240, w: 480, h: 220 }},
      {{ at: 4.4, x: 120, y: 180, w: 1200, h: 160 }},
    ], sT);
    aud.recordMotionElement('hero', pos, {{ scale: pos.scale }});
    aud.recordAnchor('smb_hero', pos, {{ side: 'out' }});
  }} else {{
    // Discrete shot cuts on cinematic_store: wide -> close-up on held prop -> medium
    const cam = DS.evalShotCuts([
      {{ at: 0.0, id: 'wide', x: 0, y: 0, zoom: 1.0 }},
      {{ at: 1.5, id: 'prop_cu', focusX: 1200, focusY: 480, zoom: 1.45 }},
      {{ at: 3.5, id: 'medium', x: 0, y: 0, zoom: 1.0 }},
    ], sT);
    aud.beginFrame(f, t, st, st.layoutKind, cam);
  }}
}}
const rep = aud.finalize();
const gIds = rep.gratuitous_camera_motion_violations.map(v => v.scene_id).sort();
assert.deepEqual(gIds, ['sc_slow_push', 'sc_sway_static'], 'must block slow push & sway, allow locked & shot_cuts: ' + JSON.stringify(gIds));
assert.ok(rep.camera_sway_violations.some(v => v.scene_id === 'sc_sway_static'), 'must catch lateral sway');
assert.ok(rep.static_ppt_grid_violations.some(v => v.scene_id === 'sc_sway_static'), 'camera motion must NOT excuse static cards');
assert.ok(rep.scene_liveness_violations.some(v => v.scene_id === 'sc_dead_tail'), 'must catch frozen tail beats');
assert.ok(!rep.scene_liveness_violations.some(v => v.scene_id === 'sc_good_locked' || v.scene_id === 'sc_good_cuts'));
const cutsCam = rep.camera_summary.find(c => c.scene_id === 'sc_good_cuts');
assert.equal(cutsCam.continuous_drift_frames, 0);
assert.equal(cutsCam.shot_cut_count, 2);
console.log('JS_V940_OK');
"""
        proc = subprocess.run(['node', '-e', js_code], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr + proc.stdout)
        self.assertIn('JS_V940_OK', proc.stdout)

        # Blueprint v9.4.0 validator blocks bad camera_policy, missing continuity_link, lazy slow-push plan & >25% PPT flips
        bad_v94_bp = {
            'version': '9.4',
            'episode': 'ep_v94_bad',
            'scenes': [
                {
                    'scene_id': 's1', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'center_focus',
                    'l1_headline': '开场主题', 'primary_visual': 'custom:smb_intro', 'secondary_role': 'none',
                    'camera_policy': 'slow_push', 'motion_choreography': 'camera_tour',
                    'motion_beat_plan': ['镜头缓慢推进展示标题', '再左右晃动切到下一步'],
                },
                {
                    'scene_id': 's2', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'full_journey',
                    'l1_headline': '第二步拆解', 'primary_visual': 'custom:smb_flow', 'secondary_role': 'none',
                    'transition_in': 'slide',
                    'motion_choreography': 'bespoke_metaphor',
                    'motion_beat_plan': ['顶部流程节点依次伸长', '主箭头延伸并留作下场起点'],
                },
                {
                    'scene_id': 's3', 'layout_kind': 'data_sculpture', 'layout_skeleton': 'grid_7_5',
                    'l1_headline': '优惠对比', 'primary_visual': 'custom:smb_calc', 'secondary_role': 'none',
                    'transition_in': 'paper_slide',
                    'continuity_link': {'mode': 'shared_anchor', 'carry_element': ''},
                    'motion_choreography': 'custom_choreo',
                    'motion_beat_plan': ['四类优惠条逐项生长展开', '总价徽章右移落位'],
                },
                {
                    'scene_id': 's4', 'layout_kind': 'summary_board', 'layout_skeleton': 'top_hero_bottom_takeaway',
                    'l1_headline': '行动收尾', 'primary_visual': 'custom:smb_summary', 'secondary_role': 'none',
                    'transition_in': 'wipe',
                    'continuity_link': {'mode': 'chapter_break', 'carry_element': '章末总结'},
                    'motion_choreography': 'steady_board',
                },
            ],
        }
        bad_res = check_visual_blueprint.validate_blueprint(bad_v94_bp)
        self.assertFalse(bad_res['ok'])
        joined = '\n'.join(bad_res['errors'])
        self.assertIn('camera_policy', joined)
        self.assertIn('camera_tour', joined)
        self.assertIn('惰性静态/套模板描述', joined)
        self.assertIn('必填 continuity_link', joined)
        self.assertIn('carry_element', joined)
        self.assertIn('连续 3 场使用整页翻页式转场', joined)

        # Clean v9.4.0 blueprint passes with 100% continuity & locked/shot_cuts camera
        good_v94_bp = {
            'version': '9.4',
            'episode': 'ep_v94_good',
            'scenes': [
                {
                    'scene_id': 's1', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'center_focus',
                    'l1_headline': '看懂企业购核心价值', 'primary_visual': 'custom:smb_prism', 'secondary_role': 'none',
                    'camera_policy': 'locked', 'motion_choreography': 'bespoke_metaphor',
                    'motion_beat_plan': ['主棱镜居中展开三大权益', '右上企业徽章缩移留作下场承接锚点'],
                },
                {
                    'scene_id': 's2', 'layout_kind': 'data_sculpture', 'layout_skeleton': 'full_journey',
                    'l1_headline': '四类优惠怎么算最省', 'primary_visual': 'custom:smb_ledger', 'secondary_role': 'none',
                    'camera_policy': 'locked', 'transition_in': 'shared_anchor',
                    'continuity_link': {'mode': 'shared_anchor', 'carry_element': '企业徽章落位成账本抬标'},
                    'motion_choreography': 'custom_choreo',
                    'motion_beat_plan': ['承接企业徽章展开四列算账条', '合计省额徽章变形为引导箭头'],
                },
                {
                    'scene_id': 's3', 'layout_kind': 'cinematic_store', 'layout_skeleton': 'store_wide',
                    'primary_visual': 'custom:store_demo_prop', 'secondary_role': 'none',
                    'camera_policy': 'shot_cuts', 'transition_in': 'shared_canvas_morph',
                    'continuity_link': {'mode': 'actor_carry', 'carry_element': '店员手持企微卡走入全景后切特写'},
                    'motion_choreography': 'actor_staging',
                },
                {
                    'scene_id': 's4', 'layout_kind': 'summary_board', 'layout_skeleton': 'top_hero_bottom_takeaway',
                    'l1_headline': '回店三步立刻上手', 'primary_visual': 'custom:smb_action_board', 'secondary_role': 'none',
                    'camera_policy': 'locked', 'transition_in': 'shared_canvas_morph',
                    'continuity_link': {'mode': 'shared_canvas_morph', 'carry_element': '同底幕收束门店前景并展开三步清单'},
                    'motion_choreography': 'steady_board',
                },
            ],
        }
        good_res = check_visual_blueprint.validate_blueprint(good_v94_bp)
        self.assertTrue(good_res['ok'], good_res['errors'])
        self.assertEqual(good_res['continuity_coverage'], 1.0)
        self.assertEqual(good_res['ppt_flip_ratio'], 0.0)

    def test_v950_anti_cheat_parity_auto_card_tracking_and_spoiler_dump(self):
        """v9.5.0: block zero-telemetry bypass, auto-track static cards, catch Beat-0 spoiler dump & blueprint-render fakery."""
        import check_visual_blueprint
        js_code = f"""
const fs = require('node:fs');
const assert = require('node:assert/strict');
global.window = global;
eval(fs.readFileSync({json.dumps(str(MOTION_DIR / 'director_stage.js'))}, 'utf8'));
const DS = window.DirectorStage;

const lines = [
  // Scene 1: zero-telemetry multi-beat dynamic scene (cheat: omit recordMotionElement / recordMotionBeat)
  {{ id: 'z1', scene_id: 'sc_no_tel', layout_kind: 'kinetic_metaphor', start: 0, end: 2 }},
  {{ id: 'z2', scene_id: 'sc_no_tel', layout_kind: 'kinetic_metaphor', start: 2, end: 4 }},
  // Scene 2: Beat-0 full-screen static white-box spoiler dump via recordText(..., 'card') without trackMotion
  {{ id: 'd1', scene_id: 'sc_dump', layout_kind: 'kinetic_metaphor', start: 4, end: 6 }},
  {{ id: 'd2', scene_id: 'sc_dump', layout_kind: 'kinetic_metaphor', start: 6, end: 8 }},
  {{ id: 'd3', scene_id: 'sc_dump', layout_kind: 'kinetic_metaphor', start: 8, end: 10 }},
  {{ id: 'd4', scene_id: 'sc_dump', layout_kind: 'kinetic_metaphor', start: 10, end: 12 }},
  // Scene 3: Honest v9.5.0 scene with progressive reflow + paired shared anchor
  {{ id: 'g1', scene_id: 'sc_honest_a', layout_kind: 'kinetic_metaphor', start: 12, end: 14 }},
  {{ id: 'g2', scene_id: 'sc_honest_a', layout_kind: 'kinetic_metaphor', start: 14, end: 16 }},
  {{ id: 'g3', scene_id: 'sc_honest_a', layout_kind: 'kinetic_metaphor', start: 16, end: 18 }},
  {{ id: 'g4', scene_id: 'sc_honest_a', layout_kind: 'kinetic_metaphor', start: 18, end: 20 }},
  // Scene 4: Honest shot_cuts store scene with paired shared anchor
  {{ id: 'c1', scene_id: 'sc_honest_b', layout_kind: 'cinematic_store', start: 20, end: 24 }},
];

const aud = DS.createFrameAuditor();
for (let f = 0; f < 576; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  const sT = st.sceneT;
  if (st.sceneId === 'sc_no_tel') {{
    aud.beginFrame(f, t, st, st.layoutKind, DS.steadyCamera());
  }} else if (st.sceneId === 'sc_dump') {{
    aud.beginFrame(f, t, st, st.layoutKind, DS.steadyCamera());
    // All 4 cards dumped right at Beat 0 with 0 movement, no trackMotion flag!
    aud.recordText('c_ledger', {{ x: 120, y: 240, w: 560, h: 400 }}, 'card', {{ text: '台账', fontSize: 22 }});
    aud.recordText('c_p1', {{ x: 720, y: 240, w: 960, h: 190 }}, 'card', {{ text: '路径一', fontSize: 22 }});
    aud.recordText('c_p2', {{ x: 720, y: 450, w: 960, h: 190 }}, 'card', {{ text: '路径二', fontSize: 22 }});
    aud.recordText('c_foot', {{ x: 120, y: 660, w: 1560, h: 70 }}, 'card', {{ text: '总结通知', fontSize: 22 }});
  }} else if (st.sceneId === 'sc_honest_a') {{
    aud.beginFrame(f, t, st, st.layoutKind, DS.steadyCamera());
    const cards = DS.evalReflowCards([
      {{ id: 'h1', at: 0.0 }}, {{ id: 'h2', at: 2.0 }}, {{ id: 'h3', at: 4.0 }}, {{ id: 'h4', at: 6.0 }},
    ], sT, {{ x: 120, y: 260, w: 1680, h: 520 }}, {{ mode: 'hero_to_dock', settleAt: 7.0 }});
    for (const cd of cards) {{
      if (cd.visible) aud.recordText(cd.id, cd, 'card', {{ text: '动态卡片', fontSize: 22, scale: cd.scale }});
    }}
    aud.recordAnchor('smb_badge', {{ x: 120, y: 260, w: 240, h: 80 }}, {{ side: 'out' }});
  }} else {{
    const cam = DS.evalShotCuts([
      {{ at: 0.0, id: 'wide', x: 0, y: 0, zoom: 1.0 }},
      {{ at: 1.8, id: 'prop_cu', focusX: 1200, focusY: 460, zoom: 1.45 }},
    ], sT);
    aud.beginFrame(f, t, st, st.layoutKind, cam);
    aud.recordAnchor('smb_badge', {{ x: 140, y: 180, w: 200, h: 64 }}, {{ side: 'in' }});
  }}
}}
const rep = aud.finalize();
// Verify mergeFrameAudits parity too
const merged = DS.mergeFrameAudits([rep]);
assert.ok(merged.scene_liveness_violations.some(v => v.scene_id === 'sc_no_tel'), 'must block zero-telemetry multi-beat dynamic scene');
assert.ok(merged.static_ppt_grid_violations.some(v => v.scene_id === 'sc_dump'), 'recordText card must auto-track and block static PPT');
assert.ok(merged.opening_spoiler_dump_violations.some(v => v.scene_id === 'sc_dump'), 'must catch Beat-0 full-screen spoiler dump');
assert.ok(!merged.scene_liveness_violations.some(v => v.scene_id === 'sc_honest_a' || v.scene_id === 'sc_honest_b'));
assert.ok(!merged.opening_spoiler_dump_violations.some(v => v.scene_id === 'sc_honest_a'));
console.log(JSON.stringify(merged));
"""
        proc = subprocess.run(['node', '-e', js_code], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr + proc.stdout)
        audit_data = json.loads(proc.stdout.strip())

        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            audit_p = p / 'audit95.json'
            audit_p.write_text(json.dumps(audit_data, ensure_ascii=False), encoding='utf-8')
            ra = verify_delivery.check_render_audit(audit_p)
            self.assertEqual(ra['opening_spoiler_dump_count'], 1)
            self.assertTrue(any('开场全屏剧透' in e for e in ra['errors']), ra['errors'])

            # Blueprint-render parity catches faked shot_cuts, faked shared_anchor, and faked dynamic scene
            fake_bp = p / 'fake_bp.json'
            fake_bp.write_text(json.dumps({
                'version': '9.5',
                'episode': 'ep_fake_parity',
                'scenes': [
                    {
                        'scene_id': 'sc_no_tel', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'center_focus',
                        'l1_headline': '虚报切景', 'primary_visual': 'custom:fake_a', 'secondary_role': 'none',
                        'camera_policy': 'shot_cuts', 'motion_choreography': 'bespoke_metaphor',
                        'motion_beat_plan': ['标题居中入场', '下方展示图表'],
                    },
                    {
                        'scene_id': 'sc_dump', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'grid_7_5',
                        'l1_headline': '虚报锚点', 'primary_visual': 'custom:fake_b', 'secondary_role': 'none',
                        'camera_policy': 'locked', 'transition_in': 'shared_anchor',
                        'continuity_link': {'mode': 'shared_anchor', 'carry_element': '不存在的伪造锚点'},
                        'motion_choreography': 'custom_choreo',
                        'motion_beat_plan': ['卡片平铺展开', '高亮第一条结论'],
                    },
                ],
            }, ensure_ascii=False), encoding='utf-8')
            parity_bad = verify_delivery.check_blueprint_render_parity(fake_bp, audit_p)
            joined_p = '\n'.join(parity_bad['errors'])
            self.assertIn('shot_cut_count=0', joined_p)
            self.assertIn('auditor.recordAnchor', joined_p)

            # Honest blueprint passes parity cleanly
            good_bp = p / 'good_bp.json'
            good_bp.write_text(json.dumps({
                'version': '9.5',
                'episode': 'ep_good_parity',
                'scenes': [
                    {
                        'scene_id': 'sc_honest_a', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'center_focus',
                        'l1_headline': '真实重排演示', 'primary_visual': 'custom:honest_a', 'secondary_role': 'none',
                        'camera_policy': 'locked', 'motion_choreography': 'hero_to_dock',
                        'motion_beat_plan': ['首卡居中放大', '后续卡依次重排并留出徽章锚点'],
                    },
                    {
                        'scene_id': 'sc_honest_b', 'layout_kind': 'cinematic_store', 'layout_skeleton': 'store_wide',
                        'primary_visual': 'custom:honest_b', 'secondary_role': 'none',
                        'camera_policy': 'shot_cuts', 'transition_in': 'shared_anchor',
                        'continuity_link': {'mode': 'shared_anchor', 'carry_element': '企业徽章锚点承接至门店'},
                        'motion_choreography': 'actor_staging',
                    },
                ],
            }, ensure_ascii=False), encoding='utf-8')
            parity_good = verify_delivery.check_blueprint_render_parity(good_bp, audit_p)
            self.assertEqual(parity_good['errors'], [], parity_good['errors'])

        # Blueprint validator also catches pixel-density / Beat-0 full-fill wording in motion_beat_plan
        bad_density_bp = {
            'version': '9.5',
            'episode': 'ep_density_cheat',
            'scenes': [
                {
                    'scene_id': 's1', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'center_focus',
                    'l1_headline': '开场填满测试', 'primary_visual': 'custom:board', 'secondary_role': 'none',
                    'camera_policy': 'locked', 'motion_choreography': 'bespoke_metaphor',
                    'motion_beat_plan': ['开场画满整屏提高像素密度', '讲到后面再逐步点亮'],
                },
            ],
        }
        bp_res = check_visual_blueprint.validate_blueprint(bad_density_bp)
        self.assertFalse(bp_res['ok'])
        self.assertTrue(any('惰性静态/套模板描述' in e for e in bp_res['errors']), bp_res['errors'])

    def test_v11_0_webmotion_dom_bridges_and_live_preview(self):
        """v11.0.0: WebMotion 30 primitives & springs, DOM bridge transitions, DOM overflow gate, and live HTML preview."""
        import check_visual_blueprint
        skill_dir = Path(__file__).resolve().parents[1]
        wm_js = skill_dir / 'workbench' / 'motion' / 'web_motion_v10.js'
        ds_js = skill_dir / 'workbench' / 'motion' / 'director_stage.js'
        base_v11 = skill_dir / 'workbench' / 'motion' / 'director_v11_dom_base.html'
        preview_mjs = skill_dir / 'scripts' / 'build_live_preview.mjs'
        self.assertTrue(wm_js.exists() and base_v11.exists() and preview_mjs.exists())

        # 1. Verify WebMotion v11 spring physics + all 9 new primitives + DirectorStage v11 transitions in Node
        js_check = f"""
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const sandbox = {{ window: {{}}, Math, Number, String, Array, Object, Set, Map, JSON, Date, console }};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync({json.dumps(str(ds_js))}, 'utf8'), sandbox);
vm.runInContext(fs.readFileSync({json.dumps(str(wm_js))}, 'utf8'), sandbox);
const DS = sandbox.window.DirectorStage;
const WM = sandbox.window.WebMotion;

assert.equal(DS.VERSION, '3.1.0');
assert.equal(WM.spring(0, 0.5), 0);
assert.ok(WM.spring(0.8, 0, {{ preset: 'snappy' }}) > 0.9);
assert.ok(WM.spring(0.25, 0, {{ preset: 'bouncy' }}) > 0.5);
assert.equal(WM.stagger(3, 0.2, 0.1).toFixed(2), '0.50');

const wf = WM.waterfallChart([
  {{ label: '售价', value: 8799, type: 'start' }},
  {{ label: '补贴', value: -1500, type: 'sub' }},
  {{ label: '实付', value: 7299, type: 'total' }},
], 2.0, 0);
assert.ok(wf.includes('wm-waterfall') && wf.includes('8799'));

const tc = WM.trendChart([{{ label: '1月', value: 20 }}, {{ label: '2月', value: 55 }}, {{ label: '3月', value: 68 }}], 1.5, 0, {{ unit: '%' }});
assert.ok(tc.includes('wm-trend-chart') && tc.includes('<path'));

const fn = WM.funnelFlow([{{ label: '进店', value: 100 }}, {{ label: '成交', value: 68, note: '瀑布图' }}], 1.5, 0);
assert.ok(fn.includes('wm-funnel') && fn.includes('68%'));

const dv = WM.deviceShowcase('<div>screen</div>', 1.2, {{ device: 'iphone' }});
assert.ok(dv.includes('wm-device-stage') && dv.includes('perspective:1800px'));

const ui = WM.uiWalkthrough('<div>app</div>', [{{ at: 0.2, x: 760, y: 180, type: 'click', loupe: true, label: '重点', toast: '成功' }}], 1.4, {{ width: 860, height: 480 }});
assert.ok(ui.includes('wm-ui-walkthrough') && ui.includes('成功') && ui.includes('right:'));

const ng = WM.nodeGraph([{{ id: 'a', x: 100, y: 120, title: '接待' }}, {{ id: 'b', x: 400, y: 200, title: '成交' }}], [{{ from: 'a', to: 'b', label: '接力' }}], 1.5);
assert.ok(ng.includes('wm-node-graph') && ng.includes('接力'));

const mx = WM.comparisonMatrix([{{ label: '旧' }}, {{ label: '新', highlight: true }}], [{{ metric: '报价', cells: [{{ text: '口头', status: 'bad' }}, {{ text: '瀑布图', status: 'ok' }}] }}], 0);
assert.ok(mx.includes('wm-matrix') && mx.includes('✓'));

const st = WM.impactStamp('关键红线', '严禁代签', 1.0, 0, {{ magic: 'hero' }});
assert.ok(st.includes('data-magic="hero"'));

const ms = WM.mediaStage({{ type: 'video', src: 'file:///tmp/demo.mp4' }}, 1.25, {{ pins: [{{ x: 40, y: 50, label: '细节' }}] }});
assert.ok(ms.includes('data-wm-video-time="1.2500"') && ms.includes('细节'));

const segs = [
  {{ index: 0, scene_id: 's1', layout_kind: 'kinetic_metaphor', startFrame: 0, endFrame: 120, frameCount: 120 }},
  {{ index: 1, scene_id: 's2', layout_kind: 'kinetic_metaphor', startFrame: 120, endFrame: 240, frameCount: 120 }},
];
const plan = DS.planSceneTransitions(segs, {{ transitions: {{ s2: 'magic_move' }} }});
assert.equal(plan.bridges.length, 1);
assert.equal(plan.bridges[0].spec.type, 'magic_move');
console.log('V11_JS_OK');
"""
        r = subprocess.run(['node', '-e', js_check], capture_output=True, text=True, check=True)
        self.assertIn('V11_JS_OK', r.stdout)

        # 2. Verify check_visual_blueprint accepts v11 transition types & verify_delivery blocks dom_overflow_violations
        for tr in ('magic_move', 'diagonal_wipe', 'push_slide', 'depth_zoom', 'glass_sweep'):
            self.assertIn(tr, check_visual_blueprint.ALLOWED_TRANSITION_TYPES)
        self.assertIn('magic_move', check_visual_blueprint.CONTINUOUS_CONTINUITY_MODES)

        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            aud = p / 'dom_ov.json'
            aud.write_text(json.dumps({
                'total_frames': 90,
                'total_beats': 2,
                'dom_overflow_violations': [{'scene_id': 's1', 'item_id': 'card_1', 'reason': 'caption_zone_collision'}],
                'camera_summary': [],
            }, ensure_ascii=False), encoding='utf-8')
            chk = verify_delivery.check_render_audit(aud)
            self.assertTrue(any('DOM 容器文字溢出或撞入底部字幕区' in e for e in chk['errors']), chk['errors'])

            # 3. Verify build_live_preview.mjs builds a valid self-contained silent HTML preview & auto-loads palette-plan.json
            (p / 'palette-plan.json').write_text(json.dumps({
                'schema': 'course-palette-plan/1',
                'palette': {
                    'id': 'violet-sand', 'name': '紫罗兰与沙金', 'canvas': '#F7F3FC', 'ink': '#30203F',
                    'accent': '#7034A9', 'secondary': '#8A5715', 'stroke': '#D7CDE3', 'muted': '#695875',
                    'surface': '#FFFFFF', 'error': '#A52C45', 'soft': '#E6DAF1',
                },
            }, ensure_ascii=False), encoding='utf-8')
            demo_html = p / 'pilot.html'
            demo_html.write_text(
                base_v11.read_text(encoding='utf-8')
                .replace('__EP_TITLE__', 'Pilot Test')
                .replace('__SCENES_JS__', 'const SCENE_RENDERERS = { s1: (st, t, steps, env) => env.WM.impactStamp("测试", "副标", st.sceneT, 0) };')
                .replace('__NAV_SPECS__', '[{"label":"开篇","scenes":["s1"]}]'),
                encoding='utf-8',
            )
            out_preview = p / 'pilot_preview.html'
            pr = subprocess.run(
                ['node', str(preview_mjs), '--html', str(demo_html), '--out', str(out_preview)],
                capture_output=True, text=True, check=True,
            )
            summary = json.loads(pr.stdout)
            self.assertEqual(summary['scenes'], 1)
            self.assertEqual(summary['fps'], 30)
            html_out = out_preview.read_text(encoding='utf-8')
            self.assertIn('kgxc-preview-hud', html_out)
            self.assertIn('window.renderDomBridge', html_out)
            self.assertIn('window.applyCoursePalette', html_out)
            self.assertIn('#7034A9', html_out)

    def test_v21_0_physical_rigs_dom_anti_ppt_chrome_audit_and_cover_fix(self):
        """v2.1.0: 8 physical rigs + storeStage, vDim opacity-lightup detection, renderCover reset, and real Chrome preview audit."""
        import check_visual_blueprint
        skill_dir = Path(__file__).resolve().parents[1]
        wm_js = skill_dir / 'workbench' / 'motion' / 'web_motion_v10.js'
        ds_js = skill_dir / 'workbench' / 'motion' / 'director_stage.js'
        base_v11 = skill_dir / 'workbench' / 'motion' / 'director_v11_dom_base.html'
        preview_mjs = skill_dir / 'scripts' / 'build_live_preview.mjs'
        audit_mjs = skill_dir / 'scripts' / 'audit_live_preview.mjs'

        # 1. Verify all 8 new v2.1 physical/storefront primitives + opacity-lightup detector parity in Node
        js_check = f"""
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const sandbox = {{ window: {{}}, Math, Number, String, Array, Object, Set, Map, JSON, Date, console }};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync({json.dumps(str(ds_js))}, 'utf8'), sandbox);
vm.runInContext(fs.readFileSync({json.dumps(str(wm_js))}, 'utf8'), sandbox);
const DS = sandbox.window.DirectorStage;
const WM = sandbox.window.WebMotion;

assert.equal(DS.VERSION, '3.1.0');

const cg = WM.conveyorGate([
  {{ id: 'o1', title: '正常订单', status: 'pass', at: 0.2 }},
  {{ id: 'o2', title: '刷单拆分', status: 'block', at: 1.5, reason: '红线拦阻' }},
], 2.5);
assert.ok(cg.includes('data-wm-rig="conveyorGate"') && cg.includes('智能风控闸'));

const bl = WM.balanceLedger({{
  leftLabel: '成本', rightLabel: '净收益',
  items: [{{ side: 'left', label: '投入', amount: 30, at: 0.2 }}, {{ side: 'right', label: '返利', amount: 80, at: 1.2 }}],
}}, 2.0);
assert.ok(bl.includes('data-wm-rig="balanceLedger"') && bl.includes('80'));

const mp = WM.moneyPipe({{
  nodes: [{{ id: 'a', x: 240, y: 240, title: '门店' }}, {{ id: 'b', x: 960, y: 240, title: '返利池' }}],
  flows: [{{ from: 'a', to: 'b', label: '264 闭环', amount: '+¥264', at: 0.3, mode: 'loop' }}],
}}, 1.0);
assert.ok(mp.includes('data-wm-rig="moneyPipe"') && mp.includes('+¥264'));

const rt = WM.relayTrack({{
  lanes: [{{ id: 'store', label: '门店' }}, {{ id: 'smb', label: 'SMB' }}],
  stations: [{{ id: 's1', lane: 'store', xFrac: 0.2, label: '建档', at: 0.2 }}, {{ id: 's2', lane: 'smb', xFrac: 0.7, label: '核验', at: 1.4, status: 'jam', jamNote: '缺资质', resolveAt: 2.2, resolveNote: '已补齐' }}],
}}, 2.5);
assert.ok(rt.includes('data-wm-rig="relayTrack"') && rt.includes('已补齐'));

const sv = WM.stampVerdict([
  {{ id: 'c1', title: '能否口头改低价？', verdict: 'bad', verdictLabel: '严禁', at: 0.1, stampAt: 1.0, fixNote: '走公开返利政策' }},
  {{ id: 'c2', title: '下次再查', verdict: 'ok', verdictLabel: '合规', at: 4.0, stampAt: 5.0 }},
], 1.8);
assert.ok(sv.includes('data-wm-rig="stampVerdict"') && sv.includes('严禁') && !sv.includes('下次再查'));

const rz = WM.radarZones({{
  centerLabel: 'SMB',
  zones: [{{ rFrac: 0.5, label: '核心区', at: 0.2 }}, {{ rFrac: 0.9, label: '外围', at: 0.8 }}],
  signals: [{{ angleDeg: 25, rFrac: 0.7, label: '复购信号', at: 0.9, status: 'ok' }}],
}}, 1.6);
assert.ok(rz.includes('data-wm-rig="radarZones"') && rz.includes('复购信号'));

const s3d = WM.stage3D({{
  cameraStops: [{{ at: 0, rx: 14, ry: -12 }}, {{ at: 2, rx: 4, ry: 8 }}],
  layers: [{{ html: '<div>深度层级</div>', x: 50, y: 50, z: 80, enterAt: 0.2 }}],
}}, 2.4);
assert.ok(s3d.includes('data-wm-rig="stage3D"') && s3d.includes('perspective:1600px'));

const ss = WM.storeStage({{
  signTitle: 'Apple 企业专区',
  actors: [
    {{ id: 'st', preset: 'staff_bun', fromX: 360, toX: 560, dialog: [{{ at: 0.8, end: 3.0, text: '您好，欢迎了解企业购！' }}] }},
  ],
}}, 1.5);
assert.ok(ss.includes('data-wm-store-stage="1"') && ss.includes('data-wm-store-actors') && ss.includes('欢迎了解企业购'));

// 2. DirectorStage detects dim-opacity light-up PPT while passing active WM rigs (with mergeFrameAudits parity)
const aud = DS.createFrameAuditor();
const lines = [
  {{ id: 'b1', scene_id: 'sc_ppt_dim', layout_kind: 'kinetic_metaphor', start: 0, end: 3 }},
  {{ id: 'b2', scene_id: 'sc_ppt_dim', layout_kind: 'kinetic_metaphor', start: 3, end: 6 }},
  {{ id: 'b3', scene_id: 'sc_ppt_dim', layout_kind: 'kinetic_metaphor', start: 6, end: 9 }},
  {{ id: 'b4', scene_id: 'sc_good_rig', layout_kind: 'kinetic_metaphor', start: 9, end: 12 }},
  {{ id: 'b5', scene_id: 'sc_good_rig', layout_kind: 'kinetic_metaphor', start: 12, end: 15 }},
];
for (let f = 0; f < 360; f++) {{
  const t = f / 24;
  const st = DS.resolveTimeline(lines, t);
  aud.beginFrame(f, t, st, st.layoutKind, DS.steadyCamera());
  if (st.sceneId === 'sc_ppt_dim') {{
    aud.recordDomSceneState({{
      rigs: [],
      cards: [
        {{ id: 'k1', x: 100, y: 200, w: 300, h: 200, opacity: t < 3 ? 0.28 : 1.0, hasRigParent: false }},
        {{ id: 'k2', x: 450, y: 200, w: 300, h: 200, opacity: t < 3 ? 0.28 : 1.0, hasRigParent: false }},
        {{ id: 'k3', x: 800, y: 200, w: 300, h: 200, opacity: t < 6 ? 0.28 : 1.0, hasRigParent: false }},
      ],
    }});
  }} else {{
    aud.recordDomSceneState({{
      rigs: [{{ id: 'cg_1', kind: 'conveyorGate', state: 'step_' + Math.floor(t - 9), progress: (t - 9) / 6, progressive: true }}],
      cards: [{{ id: 'c_focus', x: 100, y: 200, w: 800, h: 90, opacity: 1.0, hasRigParent: true }}],
    }});
  }}
}}
const rep = aud.finalize();
const merged = DS.mergeFrameAudits([rep]);
assert.ok(merged.opacity_lightup_violations.some(v => v.scene_id === 'sc_ppt_dim'), 'must block vDim opacity light-up PPT');
assert.ok(!merged.opacity_lightup_violations.some(v => v.scene_id === 'sc_good_rig'));
assert.ok(!merged.static_ppt_grid_violations.some(v => v.scene_id === 'sc_good_rig'));
console.log('V21_JS_OK');
"""
        r = subprocess.run(['node', '-e', js_check], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr + r.stdout)
        self.assertIn('V21_JS_OK', r.stdout)

        # 2. Verify check_visual_blueprint 2.1 engine catches vDim & >36s monoliths and accepts physical rigs
        bad_bp = {
            'version': '2.1',
            'episode': 'ep_v21_bad',
            'scenes': [{
                'scene_id': 's1', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'grid_12',
                'l1_headline': '四列点亮', 'primary_visual': 'grid', 'secondary_role': 'none',
                'camera_policy': 'locked', 'motion_choreography': 'bespoke_metaphor',
                'estimated_sec': 45.0,
                'motion_beat_plan': ['用 vDim 先铺四列卡片再逐步点亮'],
            }],
        }
        bp_res = check_visual_blueprint.validate_blueprint(bad_bp)
        self.assertFalse(bp_res['ok'])
        joined_err = '\n'.join(bp_res['errors'])
        self.assertIn('estimated_sec=45.0s > 36s', joined_err)
        self.assertIn('惰性静态', joined_err)

        # 3. End-to-end headless Chrome preview audit:
        #    (a) Verify fixed director base clears renderCover transparent bg + hidden chrome cleanly;
        #    (b) Catch a dim-opacity PPT cheat scene cleanly while passing a true v2.1 action scene.
        chrome = Path('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
        if not chrome.is_file():
            return
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            # Negative test: dim-opacity PPT + renderCover leak probe
            bad_scenes_js = """
window.renderCover = function() {
  const dom = document.getElementById('dom-stage');
  const ch = document.getElementById('chrome-canvas');
  if (dom) { dom.innerHTML = ''; dom.style.background = 'transparent'; }
  if (ch) { ch.style.display = 'none'; }
  return true;
};
const SCENE_RENDERERS = {
  s_bad: (st, t, steps, env) => {
    const dim = (a, step) => st.sceneT >= step ? 1.0 : 0.28;
    return `<div style="background:transparent;">` +
      `<div class="l1-head"><div class="l1-title" data-kind="headline">点亮PPT测试</div></div>` +
      `<div class="grid-12">` +
      `<div class="span-4" data-wm-card="c1" style="opacity:${dim(1,1.2)};padding:24px;height:180px;">卡片一</div>` +
      `<div class="span-4" data-wm-card="c2" style="opacity:${dim(2,2.5)};padding:24px;height:180px;">卡片二</div>` +
      `<div class="span-4" data-wm-card="c3" style="opacity:${dim(3,3.8)};padding:24px;height:180px;">卡片三</div>` +
      `</div></div>`;
  },
  s_bad2: (st, t, steps, env) => env.WM.impactStamp('次页收束', '副标', st.sceneT, 0),
};
"""
            bad_html = p / 'bad_ppt.html'
            bad_html.write_text(
                base_v11.read_text(encoding='utf-8')
                .replace('__EP_TITLE__', 'Bad PPT')
                .replace('__SCENES_JS__', bad_scenes_js)
                .replace('__NAV_SPECS__', '[{"label":"一","scenes":["s_bad"]},{"label":"二","scenes":["s_bad2"]}]'),
                encoding='utf-8',
            )
            bad_preview = p / 'bad_preview.html'
            subprocess.run(['node', str(preview_mjs), '--html', str(bad_html), '--out', str(bad_preview)], check=True, capture_output=True)
            bad_audit_dir = p / 'bad_audit'
            ar_bad = subprocess.run(
                ['node', str(audit_mjs), '--preview', str(bad_preview), '--out-dir', str(bad_audit_dir), '--port', '19394'],
                capture_output=True, text=True,
            )
            self.assertNotEqual(ar_bad.returncode, 0, 'Chrome audit must fail dim-opacity PPT cheat')
            self.assertTrue((bad_audit_dir / 'preview_audit.json').exists(), ar_bad.stdout + '\nSTDERR:\n' + ar_bad.stderr)
            rep_bad = json.loads((bad_audit_dir / 'preview_audit.json').read_text(encoding='utf-8'))
            types_bad = {v.get('type') or v.get('reason') for v in rep_bad['violations']}
            self.assertNotIn('cover_leak_stage_transparent_or_chrome_hidden', types_bad)
            self.assertTrue('opacity_lightup_violations' in types_bad or 'static_ppt_grid_violations' in types_bad, rep_bad)

            # Positive test: real v2.1 conveyorGate + storeStage scene with renderCover + apple-liquid-glass style
            good_scenes_js = """
window.renderCover = function() {
  const dom = document.getElementById('dom-stage');
  const ch = document.getElementById('chrome-canvas');
  if (dom) { dom.innerHTML = ''; dom.style.background = 'transparent'; }
  if (ch) { ch.style.display = 'none'; }
  return true;
};
const SCENE_RENDERERS = {
  s_gate: (st, t, steps, env) => {
    return `<div style="background:transparent;">` +
      `<div class="l1-head"><div class="l1-title" data-kind="headline">风控闸机流水线演示</div></div>` +
      env.WM.conveyorGate([
        { id: 'o1', title: '企业直购单', status: 'pass', at: 0.2, reason: '资质合规自动放行' },
        { id: 'o2', title: '拆单黄牛票', status: 'block', at: 2.0, reason: '触发红线拦截终止' },
      ], st.sceneT) + `</div>`;
  },
  s_store: {
    layoutKind: 'cinematic_store',
    theater: true,
    update(el, st, t, steps, env) {
      el.innerHTML = env.WM.storeStage({
        signTitle: 'Apple 授权企业专区',
        tableProp: 'ipad',
        actors: [
          { id: 'staff', preset: 'staff_bun', roleLabel: 'SMB顾问', fromX: 360, toX: 560, walkStart: 0.1, mood: 'happy', gesture: 'present', prop: 'ipad', dialog: [{ at: 1.0, end: 4.5, text: '您好，企业满 5 台可直接进企业专区洽谈！' }] },
          { id: 'cust', preset: 'cust_biz_shirt', roleLabel: '企业采购', fromX: 1400, toX: 1180, walkStart: 0.1, mood: 'curious', facing: -1 },
        ],
      }, st.sceneT);
    }
  }
};
"""
            good_html = p / 'good_v21.html'
            good_html.write_text(
                base_v11.read_text(encoding='utf-8')
                .replace('__EP_TITLE__', 'Good v2.1')
                .replace('__SCENES_JS__', good_scenes_js)
                .replace('__NAV_SPECS__', '[{"label":"流程","scenes":["s_gate"]},{"label":"实景","scenes":["s_store"]}]'),
                encoding='utf-8',
            )
            good_preview = p / 'good_preview.html'
            subprocess.run(['node', str(preview_mjs), '--html', str(good_html), '--out', str(good_preview), '--style', 'apple-liquid-glass'], check=True, capture_output=True)
            good_audit_dir = p / 'good_audit'
            ar_good = subprocess.run(
                ['node', str(audit_mjs), '--preview', str(good_preview), '--out-dir', str(good_audit_dir), '--port', '19395'],
                capture_output=True, text=True,
            )
            self.assertEqual(ar_good.returncode, 0, ar_good.stdout + ar_good.stderr)
            rep_good = json.loads((good_audit_dir / 'preview_audit.json').read_text(encoding='utf-8'))
            self.assertEqual(rep_good['violation_count'], 0, rep_good)
            tags = {s.get('tag') for s in rep_good['snapshots']}
            self.assertTrue({'COVER', 'S', 'B', 'C'}.issubset(tags), tags)

    def test_v23_1_six_anti_laziness_and_quality_gates(self):
        """v2.3.1: Verify all 6 bug-fix gates (focusDock cap, magic move substance, subtitle role prefix,
        storeStage steps single-source speech sync, blank/stagnation/step-OOB, leaf text overlap & blueprint v2.3)."""
        import check_visual_blueprint
        # 1. Subtitle role-prefix detector: catch real role prefixes without false-positiving normal colons
        self.assertTrue(bool(tts_sync.detect_role_prefix('蓝衣店员：一台起就能开专票。')))
        self.assertTrue(bool(tts_sync.detect_role_prefix('陈工（IT 采购）：先带两台测试。')))
        self.assertEqual(tts_sync.strip_role_prefix('林主管（企业行政）：能走对公吗？'), '能走对公吗？')
        self.assertEqual(tts_sync.detect_role_prefix('记住时机：别在刚进门时推。'), '')
        self.assertEqual(tts_sync.detect_role_prefix('卡点一：客户说钱打了订单仍待支付。'), '')
        self.assertEqual(tts_sync.detect_role_prefix('两条铁律记死：一单只用一张。'), '')

        # 2. Blueprint v2.3.1 validation: block cloned custom:* names, tiny badge carry_element, blank beat_visual_map[0]
        bad_bp = {
            'version': '2.3.0',
            'episode': 'v231_neg',
            'scenes': [
                {
                    'scene_id': 's1', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'center_focus',
                    'l1_headline': '第一幕', 'primary_visual': 'custom:v23_keynote_rig', 'motion_choreography': 'custom_choreo',
                    'motion_beat_plan': ['首句居中展开真实票据模型', '第二句聚焦拆分关键金额项'],
                    'beat_visual_map': ['第1句留空屏等第2句出场', '第2句弹出卡片'],
                },
                {
                    'scene_id': 's2', 'layout_kind': 'kinetic_metaphor', 'layout_skeleton': 'grid_7_5',
                    'l1_headline': '第二幕', 'primary_visual': 'custom:v23_keynote_rig', 'motion_choreography': 'custom_choreo',
                    'motion_beat_plan': ['首句承接上一场票据放大核对', '第二句高亮关键条款并总结'],
                    'transition_in': {'type': 'magic_move', 'sfx': 'none'},
                    'continuity_link': {'mode': 'magic_move', 'carry_element': '角落小胶囊：第一幕 → 第二幕'},
                },
            ],
        }
        bp_res = check_visual_blueprint.validate_blueprint(bad_bp)
        self.assertFalse(bp_res['ok'])
        bp_err_str = '\n'.join(bp_res['errors'])
        self.assertIn('复用同一泛化定制形态', bp_err_str)
        self.assertIn('过渡小胶囊', bp_err_str)
        self.assertIn('beat_visual_map[0]', bp_err_str)

        # 3. End-to-end Chrome audit on negative modular scenes (catching all 6 classes) vs clean positive scenes
        scripts_dir = Path(__file__).resolve().parent
        scene_preview_mjs = scripts_dir / 'build_scene_preview.mjs'
        audit_mjs = scripts_dir / 'audit_live_preview.mjs'
        with tempfile.TemporaryDirectory() as td:
            p = Path(td)
            # Negative case: consecutive focusDockStage, tiny badge magic_move, role prefix in text,
            # blank beat1 + stagnant beats + step OOB, unmarked overlapping leaf text, narrator mouth misuse
            neg_scenes = p / 'neg_scenes'
            neg_scenes.mkdir()
            (neg_scenes / 's1.js').write_text("""
registerScene('s1', function S1(st, t, steps, env) {
  const sT = st.sceneT; const WM = env.WM;
  const t2 = atStep(steps, 2, 2.0);
  const tOob = atStep(steps, 6, 9.0);
  const items = [{ id: 'i1', at: t2, dockAt: t2 + 1.2, heroRect: {x:420,y:240,w:960,h:320}, dockRect: {x:80,y:260,w:420,h:200}, heroHtml: '<div style="padding:24px;font-size:32px;font-weight:900;">卡片一详细内容</div>', dockHtml: '<div style="padding:20px;font-size:26px;font-weight:900;">卡片一</div>' }];
  const head = '<div style="position:absolute;left:56px;top:16px;font-size:44px;font-weight:900;">测试一</div>';
  const overlapA = sT >= t2 ? '<div style="position:absolute;left:600px;top:520px;font-size:30px;font-weight:900;">重叠文案甲</div>' : '';
  const overlapB = sT >= t2 ? '<div style="position:absolute;left:610px;top:522px;font-size:30px;font-weight:900;">重叠文案乙</div>' : '';
  const badge = '<div data-magic="tiny_link" style="position:absolute;right:56px;bottom:24px;padding:8px 16px;font-size:23px;font-weight:900;">场景一 → 场景二</div>';
  return WM.customRig('s1_neg', sT >= t2 ? 0.8 : 0.1, sT >= t2 ? 'p2' : 'p1', WM.focusDockStage(items, sT, { width: 1816, height: 850, underlayHtml: head + overlapA + overlapB + badge }));
});
""", encoding='utf-8')
            (neg_scenes / 's2.js').write_text("""
registerScene('s2', function S2(st, t, steps, env) {
  const sT = st.sceneT; const WM = env.WM;
  const items = [{ id: 'i2', at: 0, dockAt: 1.5, heroRect: {x:420,y:240,w:960,h:320}, dockRect: {x:80,y:260,w:420,h:200}, heroHtml: '<div style="padding:24px;font-size:32px;font-weight:900;">连用聚焦归位</div>', dockHtml: '<div style="padding:20px;font-size:26px;font-weight:900;">连用归位</div>' }];
  const inBadge = '<div data-magic="tiny_link" style="position:absolute;right:56px;top:24px;padding:8px 16px;font-size:23px;font-weight:900;">场景一 → 场景二</div>';
  return WM.customRig('s2_neg', 0.5, 'static', WM.focusDockStage(items, sT, { width: 1816, height: 850, underlayHtml: inBadge }));
});
""", encoding='utf-8')
            (neg_scenes / 's3_store.js').write_text("""
registerScene('s3_store', function S3Store(st, t, steps, env) {
  const sT = st.sceneT; const WM = env.WM;
  return WM.storeStage({
    backdrop: 'apple_zone', signTitle: '测试门店专区',
    actors: [{
      id: 'staff', preset: 'staff_bun', roleLabel: '蓝衣店员', fromX: 1100, toX: 1100, facing: -1, at: 0,
      dialog: [{ at: 0, end: 2.5, text: '这是一句旁白被错塞进角色嘴里' }],
    }],
  }, sT, { style: 'height:820px;' });
});
""", encoding='utf-8')
            neg_lines = [
                {'id': 'n1', 'scene_id': 's1', 'role': 'narrator', 'text': '第一句开场画面空着。'},
                {'id': 'n2', 'scene_id': 's1', 'role': 'narrator', 'text': '第二句展示卡片和重叠字。'},
                {'id': 'n3', 'scene_id': 's2', 'role': 'narrator', 'text': '第一句停滞测试。'},
                {'id': 'n4', 'scene_id': 's2', 'role': 'narrator', 'text': '第二句停滞测试。'},
                {'id': 'n5', 'scene_id': 's2', 'role': 'narrator', 'text': '第三句停滞测试。'},
                {'id': 'n6', 'scene_id': 's2', 'role': 'narrator', 'text': '第四句停滞测试。'},
                {'id': 'n7', 'scene_id': 's3_store', 'role': 'narrator', 'text': '旁白说明本场景背景。'},
                {'id': 'n8', 'scene_id': 's3_store', 'role': 'staff', 'speaker_id': 'staff', 'text': '蓝衣店员：一台起就能开专票走对公。'},
            ]
            (p / 'neg_lines.json').write_text(json.dumps(neg_lines, ensure_ascii=False), encoding='utf-8')
            (p / 'neg_meta.json').write_text(json.dumps({'ep_id': 'neg', 'ep_label': '负例', 'short_title': '负例', 'style_preset': 'apple-liquid-glass'}, ensure_ascii=False), encoding='utf-8')
            (p / 'neg_bp.json').write_text(json.dumps({'version': '2.3.0', 'scenes': [
                {'scene_id': 's1', 'l1_headline': '测试一'},
                {'scene_id': 's2', 'l1_headline': '测试二', 'transition_in': {'type': 'magic_move'}},
                {'scene_id': 's3_store', 'l1_headline': '测试三', 'transition_in': {'type': 'push_slide'}},
            ]}, ensure_ascii=False), encoding='utf-8')
            subprocess.run([
                'node', str(scene_preview_mjs),
                '--scenes-dir', str(neg_scenes), '--lines-json', str(p / 'neg_lines.json'),
                '--meta-json', str(p / 'neg_meta.json'), '--blueprint', str(p / 'neg_bp.json'),
                '--out-dir', str(p / 'neg_out'),
            ], check=True, capture_output=True, text=True)
            ar_neg = subprocess.run([
                'node', str(audit_mjs), '--preview', str(p / 'neg_out' / 'preview_all.html'),
                '--out-dir', str(p / 'neg_audit'), '--port', '19397',
            ], capture_output=True, text=True)
            self.assertNotEqual(ar_neg.returncode, 0, ar_neg.stdout)
            rep_neg = json.loads((p / 'neg_audit' / 'preview_audit.json').read_text(encoding='utf-8'))
            neg_types = {v.get('type') for v in rep_neg['violations']}
            for expected_type in (
                'template_overuse_violations',
                'magic_move_quality_violations',
                'subtitle_role_prefix_violations',
                'actor_speech_sync_violations',
                'blank_stage_violations',
                'beat_visual_stagnation_violations',
                'step_index_out_of_bounds_violations',
                'dom_overflow_violations',
            ):
                self.assertIn(expected_type, neg_types, f'Missing {expected_type}; got {neg_types}')
            self.assertTrue(any(v.get('reason') == 'text_text_overlap' for v in rep_neg['violations']), rep_neg['violations'])

            # Positive case: clean bespoke scene + substantial magic_move + steps-driven storeStage + flipCard backface safe
            pos_scenes = p / 'pos_scenes'
            pos_scenes.mkdir()
            (pos_scenes / 'p1.js').write_text("""
registerScene('p1', function P1(st, t, steps, env) {
  const sT = st.sceneT; const WM = env.WM;
  const t2 = atStep(steps, 2, 2.2);
  const flipP = sT >= t2 ? WM.clamp((sT - t2) / 0.6) : 0;
  const head = '<div style="position:absolute;left:56px;top:18px;font-size:46px;font-weight:900;color:var(--ink);">核心价差对比</div>';
  const hero = '<div data-magic="price_panel" style="position:absolute;left:120px;top:170px;width:720px;height:420px;border-radius:24px;background:var(--surface);border:2.5px solid var(--accent);padding:34px;">' +
    '<div style="font-size:28px;font-weight:800;color:var(--muted);">单台立省</div>' +
    '<div style="font-size:92px;font-weight:900;color:var(--accent);margin-top:20px;">464 元</div>' +
    '</div>';
  const flip = '<div style="position:absolute;left:920px;top:170px;width:760px;height:420px;">' +
    WM.flipCard(
      '<div style="height:100%;padding:34px;border-radius:24px;background:var(--surface);border:2px solid var(--line-strong);font-size:32px;font-weight:900;">误区：只能买大批量</div>',
      '<div style="height:100%;padding:34px;border-radius:24px;background:var(--ok-soft);border:2px solid var(--ok);font-size:32px;font-weight:900;">真相：一台即可开专票</div>',
      flipP, { height: 420 }
    ) + '</div>';
  return WM.customRig('p1_price_flip', sT >= t2 ? 0.9 : 0.25, sT >= t2 ? 'flipped' : 'front',
    '<div style="position:relative;width:1816px;height:850px;">' + head + hero + flip + '</div>');
});
""", encoding='utf-8')
            (pos_scenes / 'p2_store.js').write_text("""
registerScene('p2_store', function P2Store(st, t, steps, env) {
  const sT = st.sceneT; const WM = env.WM;
  const t2 = atStep(steps, 2, 2.2);
  const carry = '<div data-magic="price_panel" style="position:absolute;left:56px;top:18px;width:360px;height:110px;border-radius:18px;background:var(--surface);border:2px solid var(--accent);padding:14px 22px;z-index:20;">' +
    '<div style="font-size:22px;font-weight:800;color:var(--muted);">实景应用</div>' +
    '<div style="font-size:32px;font-weight:900;color:var(--accent);">464 元价差</div>' +
    '</div>';
  const stage = WM.storeStage({
    backdrop: 'apple_zone', signTitle: '企业专区实战演示', steps,
    actors: [
      { id: 'cust', preset: 'cust_male_glasses', roleLabel: '陈工', fromX: 560, toX: 560, facing: 1, at: 0 },
      { id: 'staff', preset: 'staff_bun', roleLabel: '蓝衣店员', fromX: 1240, toX: 1240, facing: -1, at: 0, gesture: sT >= t2 ? 'welcome' : 'idle' },
    ],
  }, sT, { style: 'height:820px;' });
  return WM.customRig('p2_store_steps_sync', sT >= t2 ? 0.9 : 0.3, sT >= t2 ? 'reply' : 'intro',
    '<div style="position:relative;width:100%;height:850px;">' + stage + carry + '</div>');
});
""", encoding='utf-8')
            pos_lines = [
                {'id': 'g1', 'scene_id': 'p1', 'role': 'narrator', 'text': '单台立省四百六十四元。'},
                {'id': 'g2', 'scene_id': 'p1', 'role': 'narrator', 'text': '并且一台起就能开专票。'},
                {'id': 'g3', 'scene_id': 'p2_store', 'role': 'narrator', 'text': '现在把这张价差表带到柜台看真实对话。'},
                {'id': 'g4', 'scene_id': 'p2_store', 'role': 'customer', 'speaker_id': 'cust', 'text': '我们只买两台测试也能开专票吗？'},
                {'id': 'g5', 'scene_id': 'p2_store', 'role': 'staff', 'speaker_id': 'staff', 'text': '完全可以，一台起就享企业价和专票。'},
            ]
            (p / 'pos_lines.json').write_text(json.dumps(pos_lines, ensure_ascii=False), encoding='utf-8')
            (p / 'pos_meta.json').write_text(json.dumps({'ep_id': 'pos', 'ep_label': '正例', 'short_title': '正例', 'style_preset': 'apple-liquid-glass'}, ensure_ascii=False), encoding='utf-8')
            (p / 'pos_bp.json').write_text(json.dumps({'version': '2.3.0', 'scenes': [
                {'scene_id': 'p1', 'l1_headline': '核心价差对比'},
                {'scene_id': 'p2_store', 'l1_headline': '门店实景对话', 'transition_in': {'type': 'magic_move'}},
            ]}, ensure_ascii=False), encoding='utf-8')
            subprocess.run([
                'node', str(scene_preview_mjs),
                '--scenes-dir', str(pos_scenes), '--lines-json', str(p / 'pos_lines.json'),
                '--meta-json', str(p / 'pos_meta.json'), '--blueprint', str(p / 'pos_bp.json'),
                '--out-dir', str(p / 'pos_out'),
            ], check=True, capture_output=True, text=True)
            ar_pos = subprocess.run([
                'node', str(audit_mjs), '--preview', str(p / 'pos_out' / 'preview_all.html'),
                '--out-dir', str(p / 'pos_audit'), '--port', '19398',
            ], capture_output=True, text=True)
            self.assertEqual(ar_pos.returncode, 0, ar_pos.stdout + ar_pos.stderr)
            rep_pos = json.loads((p / 'pos_audit' / 'preview_audit.json').read_text(encoding='utf-8'))
            self.assertEqual(rep_pos['violation_count'], 0, rep_pos)


if __name__ == '__main__':
    unittest.main()
