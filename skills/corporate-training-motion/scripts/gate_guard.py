#!/usr/bin/env python3
"""Executable stage-gate guard for modular course production (BUG-013).

Enforces that prerequisite human-approval gates in versions/vX/state.json are
marked 'approved' before downstream stages (02_outline, 03_script, 04_director,
05_audio, 05_render) can execute.
"""
import argparse
import json
import sys
from pathlib import Path

STAGE_PREREQUISITES = {
    '01_source': [],
    '02_outline': ['01_source'],
    '03_script': ['01_source', '02_outline'],
    '04_director': ['01_source', '02_outline', '03_script'],
    '04_director_style': ['01_source', '02_outline', '03_script'],
    '04_director_scenes': ['01_source', '02_outline', '03_script'],
    '05_audio': ['01_source', '02_outline', '03_script'],
    '05_render': ['01_source', '02_outline', '03_script', '04_director'],
    '05_delivery': ['01_source', '02_outline', '03_script', '04_director'],
}


def load_state(state_path):
    p = Path(state_path)
    if not p.is_file():
        raise FileNotFoundError(f'state.json not found: {p}')
    return json.loads(p.read_text(encoding='utf-8'))


def check_gate(state_path, target_stage, allow_bypass=False):
    """Validate prerequisite gates in state.json. Returns (ok, report_dict)."""
    state = load_state(state_path)
    if target_stage not in STAGE_PREREQUISITES:
        raise ValueError(f'Unknown target stage: {target_stage}. Valid: {sorted(STAGE_PREREQUISITES)}')
    gates = state.get('gates') or {}
    required = list(STAGE_PREREQUISITES[target_stage])
    missing = []
    for gate_key in required:
        entry = gates.get(gate_key)
        status = entry.get('status') if isinstance(entry, dict) else entry
        if status != 'approved':
            missing.append({'gate': gate_key, 'status': status or 'missing'})
    # If targeting 04_director_scenes and 04_director_style exists in gates, also require it
    if target_stage == '04_director_scenes' and '04_director_style' in gates:
        entry = gates['04_director_style']
        status = entry.get('status') if isinstance(entry, dict) else entry
        if status != 'approved':
            missing.append({'gate': '04_director_style', 'status': status or 'missing'})

    ok = (len(missing) == 0) or bool(allow_bypass)
    report = {
        'ok': ok,
        'bypassed': bool(allow_bypass and len(missing) > 0),
        'state_json': str(Path(state_path).resolve()),
        'course_name': state.get('course_name'),
        'version': state.get('version'),
        'target_stage': target_stage,
        'required_gates': required,
        'unapproved_gates': missing,
    }
    return ok, report


def enforce_gate(state_path, target_stage, allow_bypass=False):
    """Raise SystemExit(2) with a clear error message if prerequisite gates are not approved."""
    ok, report = check_gate(state_path, target_stage, allow_bypass=allow_bypass)
    if not ok:
        blocked = ', '.join(f"{m['gate']}={m['status']}" for m in report['unapproved_gates'])
        raise SystemExit(
            f"[GATE BLOCKED] Cannot enter stage '{target_stage}' for {report.get('course_name')} "
            f"({report.get('version')}): prerequisite gate(s) not approved ({blocked}). "
            f"Get user confirmation and update {state_path} first."
        )
    return report


def main():
    ap = argparse.ArgumentParser(description='Enforce stage-gate approvals in versions/vX/state.json')
    ap.add_argument('--state-json', required=True, help='Path to versions/vX/state.json')
    ap.add_argument('--target-stage', required=True, choices=sorted(STAGE_PREREQUISITES.keys()))
    ap.add_argument('--allow-bypass', action='store_true', help='Warn only without failing (for dry-run tests)')
    ap.add_argument('--json', action='store_true', help='Print JSON report')
    args = ap.parse_args()
    try:
        ok, report = check_gate(args.state_json, args.target_stage, allow_bypass=args.allow_bypass)
    except Exception as exc:
        print(json.dumps({'ok': False, 'error': str(exc)}, ensure_ascii=False), file=sys.stderr)
        sys.exit(2)
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    elif ok:
        suffix = ' (BYPASSED)' if report['bypassed'] else ''
        print(f"[GATE OK]{suffix} {report['target_stage']} allowed for {report.get('course_name')} ({report.get('version')})")
    else:
        blocked = ', '.join(f"{m['gate']}={m['status']}" for m in report['unapproved_gates'])
        print(f"[GATE BLOCKED] Stage '{report['target_stage']}' blocked: unapproved gates: {blocked}", file=sys.stderr)
    sys.exit(0 if ok else 2)


if __name__ == '__main__':
    main()
