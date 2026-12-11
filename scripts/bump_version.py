#!/usr/bin/env python3
"""Bump the suite version from the single source of truth: VERSION.

Usage:
    python3 scripts/bump_version.py 9.0.2            # apply
    python3 scripts/bump_version.py 9.0.2 --dry-run  # preview only
    python3 scripts/bump_version.py 9.1.0            # minor: also bumps SKILL.md / openai.yaml
    python3 scripts/bump_version.py 10.0.0           # major: also bumps SKILL.md / openai.yaml

Rules (hard-coded on purpose, so nobody has to guess from git history):
  * patch (X.Y.Z)        -> core release files only; SKILL.md and agents/openai.yaml untouched,
                            because those describe the engine generation, not the shipped patch.
  * minor / major        -> core release files plus SKILL.md and agents/openai.yaml, whose
                            "X.Y" generation label is moved to the new X.Y.
The script also refreshes skills/corporate-training-motion/package-manifest.json hashes using the
same exclusion rules as scripts/build_release.py, so package integrity checks stay green.
"""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills' / 'corporate-training-motion'
SEMVER = re.compile(r'^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$')

# Same exclusion rules as scripts/build_release.py, kept local so this script never
# depends on another module's ROOT (and stays importable from a disposable checkout).
PUBLIC_EXCLUDED_PARTS = {'__pycache__', 'node_modules', 'inputs', 'courses', 'work', 'logs', 'reviews', 'private'}
EXCLUDED_SUFFIXES = {'.pyc', '.pem', '.key', '.log', '.pdf', '.docx'}


class BumpError(RuntimeError):
    pass


def excluded(path):
    """True for files build_release.py also refuses to ship."""
    rel = path.relative_to(SKILL)
    return (any(part.startswith('.') or part in PUBLIC_EXCLUDED_PARTS for part in rel.parts)
            or path.suffix in EXCLUDED_SUFFIXES)


def parse_version(text):
    match = SEMVER.match(text.strip())
    if not match:
        raise BumpError(f'版本号必须是 X.Y.Z（例如 9.0.2），收到：{text!r}')
    return tuple(int(part) for part in match.groups())


def kind_of(old, new):
    if new[0] != old[0]:
        return 'major'
    if new[1] != old[1]:
        return 'minor'
    return 'patch'


def replace_in(pattern, replacement, text, expected=None, label=''):
    new_text, count = re.subn(pattern, replacement, text, flags=re.MULTILINE)
    if expected is not None and count != expected:
        raise BumpError(f'{label}: 期望匹配 {expected} 处，实际 {count} 处；请检查文件是否被手工改动')
    if count == 0:
        raise BumpError(f'{label}: 未找到需要替换的版本号，请检查文件结构')
    return new_text


def plan_core(old, new):
    """Return {relative path: (new content, note)} for every core release file."""
    changes = {}

    changes['VERSION'] = (f'{new}\n', 'single source of truth')

    release_json = ROOT / 'release.json'
    data = json.loads(release_json.read_text(encoding='utf-8'))
    data['version'] = new
    versions = data.setdefault('skill_versions', {})
    for skill_name, skill_ver in list(versions.items()):
        if skill_name == 'corporate-training-motion' or skill_ver == old:
            versions[skill_name] = new
    status = data.get('release_status', '')
    if status.startswith(old):
        data['release_status'] = new + status[len(old):]
    changes['release.json'] = (json.dumps(data, ensure_ascii=False, indent=2) + '\n', 'version + skill_versions')

    install_sh = ROOT / 'install.sh'
    text = install_sh.read_text(encoding='utf-8')
    text = replace_in(rf'^VERSION="{re.escape(old)}"$', f'VERSION="{new}"', text, 1, 'install.sh')
    changes['install.sh'] = (text, 'installer bootstrap tag')

    index_html = ROOT / 'docs' / 'index.html'
    text = index_html.read_text(encoding='utf-8')
    text = replace_in(re.escape(old), new, text, None, 'docs/index.html')
    changes['docs/index.html'] = (text, 'Pages download links and labels')

    readme = ROOT / 'README.md'
    lines = readme.read_text(encoding='utf-8').splitlines(keepends=True)
    bumped = 0
    out = []
    for line in lines:
        # Never rewrite dated version-history headings; they are historical records.
        if line.lstrip().startswith('###') or line.lstrip().startswith('## '):
            out.append(line)
            continue
        if old in line:
            bumped += line.count(old)
            line = line.replace(old, new)
        out.append(line)
    if bumped < 4:
        raise BumpError(f'README.md: 只找到 {bumped} 处现用版本号，至少应有 4 处（徽章、导航下载、安装说明、校验清单）')
    changes['README.md'] = (''.join(out), f'{bumped} live references (history headings kept)')

    director = SKILL / 'workbench' / 'motion' / 'director_stage.js'
    text = director.read_text(encoding='utf-8')
    text = replace_in(rf"VERSION: '{re.escape(old)}'", f"VERSION: '{new}'", text, 1, 'director_stage.js')
    changes[str(director.relative_to(ROOT))] = (text, 'DirectorStage engine version')

    workflow = SKILL / 'workbench' / 'workflow.py'
    text = workflow.read_text(encoding='utf-8')
    text = replace_in(rf"^VERSION = '{re.escape(old)}'$", f"VERSION = '{new}'", text, 1, 'workflow.py')
    changes[str(workflow.relative_to(ROOT))] = (text, 'course workflow schema version')

    streamlined = ROOT / 'tests' / 'test_streamlined_v700.py'
    text = streamlined.read_text(encoding='utf-8')
    text = replace_in(rf"assertEqual\(expected, '{re.escape(old)}'\)",
                      f"assertEqual(expected, '{new}')", text, 1, 'test_streamlined_v700.py')
    changes[str(streamlined.relative_to(ROOT))] = (text, 'version consistency assertion')

    v8_tools = SKILL / 'scripts' / 'test_v8_tools.py'
    text = v8_tools.read_text(encoding='utf-8')
    # Update every DS.VERSION assertion across v8.3 / v9.0 / v9.1+ test blocks.
    text = replace_in(rf"assert\.equal\(DS\.VERSION, '{re.escape(old)}'\)",
                      f"assert.equal(DS.VERSION, '{new}')", text, None, 'test_v8_tools.py')
    changes[str(v8_tools.relative_to(ROOT))] = (text, 'engine version assertion')

    return changes


def plan_generation_label(old, new):
    """minor/major only: move the generation label in the skill metadata.

    SKILL.md and agents/openai.yaml describe the engine generation (e.g. 9.0.0) rather than
    the shipped patch, so they are intentionally frozen for patch releases and only move when
    the major.minor line changes. Any full X.Y.Z token on the old line is retargeted.
    """
    new_tuple = new if isinstance(new, tuple) else parse_version(new)
    new_text = '.'.join(str(part) for part in new_tuple)
    if (old[0], old[1]) == (new_tuple[0], new_tuple[1]):
        return {}
    changes = {}
    token = re.compile(rf'\b{old[0]}\.{old[1]}\.\d+\b')
    for rel in ['skills/corporate-training-motion/SKILL.md',
                'skills/corporate-training-motion/agents/openai.yaml']:
        path = ROOT / rel
        text = path.read_text(encoding='utf-8')
        text, count = token.subn(new_text, text)
        if count == 0:
            raise BumpError(f'{rel}: 未找到 {old[0]}.{old[1]}.x 世代标签')
        changes[rel] = (text, f'generation label -> {new_text} ({count} places)')
    return changes


def refreshed_manifest(version):
    """Rebuild package-manifest.json hashes exactly like scripts/build_release.py."""
    manifest_path = SKILL / 'package-manifest.json'
    data = json.loads(manifest_path.read_text(encoding='utf-8'))
    files = {}
    for path in sorted(SKILL.rglob('*')):
        if not path.is_file() or path == manifest_path or excluded(path):
            continue
        files[str(path.relative_to(SKILL))] = hashlib.sha256(path.read_bytes()).hexdigest()
    manifest = dict(name=data.get('name', 'corporate-training-motion'),
                    version=version,
                    usage=data.get('usage', 'KGXC course production suite'),
                    files=files)
    return manifest_path, json.dumps(manifest, ensure_ascii=False, indent=2) + '\n'


def main():
    parser = argparse.ArgumentParser(description='Bump the suite version from VERSION.')
    parser.add_argument('version', help='target version, e.g. 9.0.2')
    parser.add_argument('--dry-run', action='store_true', help='preview every edit without writing')
    parser.add_argument('--allow-same', action='store_true', help='no-op instead of failing on the current version')
    args = parser.parse_args()

    try:
        old_text = (ROOT / 'VERSION').read_text(encoding='utf-8').strip()
        old = parse_version(old_text)
        new = parse_version(args.version)
        if old == new and not args.allow_same:
            raise BumpError(f'VERSION 已经是 {old_text}，无需改动')
        kind = kind_of(old, new)

        changes = plan_core(old_text, args.version)
        if kind in {'minor', 'major'}:
            changes.update(plan_generation_label(old, args.version))

        mode = '预览（未写入）' if args.dry_run else '已写入'
        print(f'{mode}：{old_text} -> {args.version}（{kind} 升版，共 {len(changes)} 个文件，另含 package-manifest.json）')
        for rel in sorted(changes):
            print(f'  - {rel}: {changes[rel][1]}')
        if kind == 'patch':
            print('  = SKILL.md / agents/openai.yaml 按规则保持不变（patch 不动世代标签）')

        if args.dry_run:
            print('  - skills/corporate-training-motion/package-manifest.json: 将按新文件内容重算哈希')
            print('\n--dry-run 完成：未修改任何文件。')
            return 0

        # Write every source edit first, then hash the files as they now stand on disk.
        for rel, (content, _note) in changes.items():
            (ROOT / rel).write_text(content, encoding='utf-8')
        manifest_path, manifest_text = refreshed_manifest(args.version)
        manifest_path.write_text(manifest_text, encoding='utf-8')
        print(f'  - {manifest_path.relative_to(ROOT)}: package manifest hashes 已重算')

        if kind in {'minor', 'major'}:
            print('\n提醒：minor/major 升版后，请检查 README 版本更新与 docs/CHANGELOG.md 是否需要人工补写说明。')
        print('\n下一步：python3 scripts/check_readme.py && python3 scripts/build_release.py')
        return 0
    except BumpError as error:
        print(f'升版已阻止：{error}', file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
