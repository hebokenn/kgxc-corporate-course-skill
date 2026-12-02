"""bump_version.py keeps every version declaration in step with VERSION."""
import importlib.util
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))


def load_module(root):
    """Import bump_version with ROOT pointed at a disposable copy."""
    spec = importlib.util.spec_from_file_location('bump_version_under_test', root / 'scripts/bump_version.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.ROOT = root
    module.SKILL = root / 'skills' / 'corporate-training-motion'
    return module


class BumpVersionTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        for name in ['VERSION', 'release.json', 'install.sh', 'README.md']:
            shutil.copy2(ROOT / name, self.root / name)
        shutil.copytree(ROOT / 'scripts', self.root / 'scripts',
                        ignore=shutil.ignore_patterns('__pycache__'))
        shutil.copytree(ROOT / 'docs', self.root / 'docs',
                        ignore=shutil.ignore_patterns('media'))
        shutil.copytree(ROOT / 'skills', self.root / 'skills')
        shutil.copytree(ROOT / 'tests', self.root / 'tests',
                        ignore=shutil.ignore_patterns('fixtures', '__pycache__'))
        self.old = (self.root / 'VERSION').read_text(encoding='utf-8').strip()
        self.old_tuple = tuple(int(p) for p in self.old.split('.'))
        self.patch_target = f'{self.old_tuple[0]}.{self.old_tuple[1]}.{self.old_tuple[2] + 9}'
        self.minor_target = f'{self.old_tuple[0]}.{self.old_tuple[1] + 1}.0'
        self.bump = load_module(self.root)

    def test_semver_validation_rejects_loose_versions(self):
        for text in ['9.1', 'v9.1.0', '9.1.0-rc1', '', '9..0']:
            with self.subTest(text=text):
                with self.assertRaises(self.bump.BumpError):
                    self.bump.parse_version(text)

    def test_kind_classification(self):
        self.assertEqual(self.bump.kind_of((9, 0, 1), (9, 0, 2)), 'patch')
        self.assertEqual(self.bump.kind_of((9, 0, 1), (9, 1, 0)), 'minor')
        self.assertEqual(self.bump.kind_of((9, 0, 1), (10, 0, 0)), 'major')

    def test_patch_keeps_skill_metadata_on_the_engine_generation(self):
        skill_md = (self.root / 'skills/corporate-training-motion/SKILL.md').read_text(encoding='utf-8')
        changes = self.bump.plan_core(self.old, self.patch_target)
        self.assertNotIn('skills/corporate-training-motion/SKILL.md', changes)
        self.assertNotIn('skills/corporate-training-motion/agents/openai.yaml', changes)
        self.assertEqual(self.bump.plan_generation_label(self.bump.parse_version(self.old),
                                                         self.bump.parse_version(self.patch_target)), {})
        generation = '.'.join(self.old.split('.')[:2])
        self.assertIn(generation, skill_md)
        self.assertNotIn(self.patch_target, skill_md)

    def test_minor_bump_moves_generation_label_in_skill_metadata(self):
        changes = self.bump.plan_generation_label(self.bump.parse_version(self.old),
                                                  self.bump.parse_version(self.minor_target))
        self.assertIn('skills/corporate-training-motion/SKILL.md', changes)
        self.assertIn('skills/corporate-training-motion/agents/openai.yaml', changes)
        self.assertIn(self.minor_target, changes['skills/corporate-training-motion/agents/openai.yaml'][0])

    def test_core_plan_updates_every_declared_version_source(self):
        target = self.patch_target
        changes = self.bump.plan_core(self.old, target)
        expected = {
            'VERSION', 'release.json', 'install.sh', 'README.md', 'docs/index.html',
            'skills/corporate-training-motion/workbench/workflow.py',
            'skills/corporate-training-motion/workbench/motion/director_stage.js',
            'skills/corporate-training-motion/scripts/test_v8_tools.py',
            'tests/test_streamlined_v700.py',
        }
        self.assertEqual(set(changes), expected)
        for rel, (content, _note) in changes.items():
            with self.subTest(rel=rel):
                self.assertNotIn(f'"{self.old}"', content)
                self.assertNotIn(f"'{self.old}'", content)
        release = json.loads(changes['release.json'][0])
        self.assertEqual(release['version'], target)
        self.assertEqual(release['skill_versions']['corporate-training-motion'], target)
        self.assertTrue(release['release_status'].startswith(target))

    def test_readme_history_headings_are_never_rewritten(self):
        changes = self.bump.plan_core(self.old, self.patch_target)
        readme = changes['README.md'][0]
        self.assertIn(f'### {self.old} ·', readme)
        self.assertNotIn(f'### {self.patch_target} ·', readme)

    def test_refreshed_manifest_hashes_match_a_real_build(self):
        target = self.patch_target
        self.bump.plan_core(self.old, target)
        for rel, (content, _note) in self.bump.plan_core(self.old, target).items():
            (self.root / rel).write_text(content, encoding='utf-8')
        manifest_path, manifest_text = self.bump.refreshed_manifest(target)
        manifest_path.write_text(manifest_text, encoding='utf-8')
        data = json.loads(manifest_path.read_text(encoding='utf-8'))
        self.assertEqual(data['version'], target)
        on_disk = {str(p.relative_to(manifest_path.parent)): self.bump.hashlib.sha256(p.read_bytes()).hexdigest()
                   for p in sorted(manifest_path.parent.rglob('*'))
                   if p.is_file() and p != manifest_path and not self.bump.excluded(p)}
        self.assertEqual(data['files'], on_disk)

    def test_missing_anchor_stops_instead_of_writing_partial_state(self):
        (self.root / 'install.sh').write_text('#!/bin/bash\n', encoding='utf-8')
        with self.assertRaisesRegex(self.bump.BumpError, 'install.sh'):
            self.bump.plan_core(self.old, self.patch_target)


if __name__ == '__main__':
    unittest.main()
