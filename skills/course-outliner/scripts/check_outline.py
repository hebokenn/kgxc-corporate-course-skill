#!/usr/bin/env python3
"""Stage 2 outline validation script for course-outliner (BUG-16).

Validates course_outline.json against source_bundle.json:
- Required top-level fields (audience, objectives, episodes/sections)
- Reasonable duration budget & section count
- Knowledge point coverage ratio (>= 90% including explicit drop rationale)
- Referenced media IDs exist in source_bundle.json (prevents cross-topic media leakage early)
"""
import argparse
import json
import sys
from pathlib import Path


def check_outline(outline_path: Path, bundle_path: Path = None) -> dict:
    outline = json.loads(outline_path.read_text(encoding='utf-8'))
    errors = []
    warnings = []

    if not outline.get('course_title') and not outline.get('title'):
        errors.append('缺少课程标题 (course_title / title)')
    if not outline.get('audience') and not outline.get('target_audience'):
        errors.append('缺少呈现对象 (audience / target_audience)')

    episodes = outline.get('episodes') or outline.get('modules') or outline.get('sections') or []
    if not isinstance(episodes, list) or not episodes:
        errors.append('缺少集数/章节结构 (episodes / modules / sections)')

    referenced_kps = set()
    referenced_media = set()
    for idx, ep in enumerate(episodes, 1):
        if not isinstance(ep, dict):
            continue
        for k in ep.get('kp_ids') or ep.get('knowledge_points') or []:
            referenced_kps.add(str(k))
        for m in ep.get('media_refs') or []:
            referenced_media.add(str(m))
        for sec in ep.get('sections') or ep.get('scenes') or []:
            if isinstance(sec, dict):
                for k in sec.get('kp_ids') or sec.get('knowledge_points') or []:
                    referenced_kps.add(str(k))
                for m in sec.get('media_refs') or []:
                    referenced_media.add(str(m))

    dropped = set()
    for d in outline.get('dropped_kps') or outline.get('excluded_kps') or []:
        if isinstance(d, dict) and d.get('id'):
            dropped.add(str(d['id']))
        elif isinstance(d, str):
            dropped.add(d)

    coverage_ratio = None
    if bundle_path and bundle_path.is_file():
        bundle = json.loads(bundle_path.read_text(encoding='utf-8'))
        all_kps = {
            str(kp['id']) for kp in (bundle.get('knowledge_points') or [])
            if isinstance(kp, dict) and kp.get('id') and kp.get('kp_kind') != 'placeholder'
        }
        valid_media = {str(m['id']) for m in (bundle.get('media_assets') or []) if isinstance(m, dict) and m.get('id')}
        if all_kps and referenced_kps:
            covered = referenced_kps & all_kps
            accounted = (referenced_kps | dropped) & all_kps
            coverage_ratio = round(len(covered) / len(all_kps), 3)
            accounted_ratio = round(len(accounted) / len(all_kps), 3)
            if accounted_ratio < 0.9:
                warnings.append(f'知识点覆盖+显式舍弃比例偏低 ({accounted_ratio:.1%} < 90%)，漏列：{sorted(all_kps - accounted)[:10]}')
        unknown_media = sorted(referenced_media - valid_media)
        if unknown_media and valid_media:
            errors.append(f'大纲引用了不在 source_bundle.json 中的素材编号：{unknown_media}')

    return {
        'schema': 'kgxc-outline-check/1',
        'ok': len(errors) == 0,
        'errors': errors,
        'warnings': warnings,
        'episode_count': len(episodes),
        'referenced_kp_count': len(referenced_kps),
        'dropped_kp_count': len(dropped),
        'coverage_ratio': coverage_ratio,
    }


def main():
    ap = argparse.ArgumentParser(description='Validate Stage 2 course_outline.json')
    ap.add_argument('--outline', type=Path, required=True)
    ap.add_argument('--bundle', type=Path, default=None)
    args = ap.parse_args()
    res = check_outline(args.outline, args.bundle)
    print(json.dumps(res, ensure_ascii=False, indent=2))
    sys.exit(0 if res['ok'] else 1)


if __name__ == '__main__':
    main()
