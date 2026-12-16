#!/usr/bin/env node
/**
 * sync_ssot_to_litemotion.mjs
 * 唯一真相源（SSOT）单向同步与漂移检测脚本（方案 A：自动保留 litemotion 品牌中性字段）
 *
 * 唯一真相源（SSOT）：.agents/skills/_shared/ 与 .agents/skills/video-asset-visual-qa/
 * 只读下游镜像：litemotion/（独立 git 仓库，不使用跨仓库软链以免破坏独立克隆与发布）
 *
 * 用法：
 *   node .agents/skills/_shared/scripts/sync_ssot_to_litemotion.mjs --check
 *   node .agents/skills/_shared/scripts/sync_ssot_to_litemotion.mjs --apply
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '../../../..');

const SSOT_MAPPINGS = [
  {
    name: 'motion_primitives.js',
    ssot: '.agents/skills/_shared/runtime/motion/motion_primitives.js',
    mirror: 'litemotion/runtime/motion_primitives.js',
    headerStyle: 'js',
    transform: (text) => text,
  },
  {
    name: 'layout-aesthetics.css',
    ssot: '.agents/skills/_shared/runtime/styles/layout-aesthetics.css',
    mirror: 'litemotion/runtime/layout-aesthetics.css',
    headerStyle: 'css',
    transform: (text) => text,
  },
  {
    name: 'artkit.js',
    ssot: '.agents/skills/_shared/runtime/styles/artkit.js',
    mirror: 'litemotion/runtime/artkit.js',
    headerStyle: 'js',
    transform: (text) => text,
  },
  {
    name: 'audit_asset_and_geometry.mjs',
    ssot: '.agents/skills/video-asset-visual-qa/scripts/audit_asset_and_geometry.mjs',
    mirror: 'litemotion/cli/audit_asset_and_geometry.mjs',
    headerStyle: 'mjs',
    // 方案 A：写入 litemotion 镜像时自动保留其 2 处品牌中性化定制，避免冲掉通用化改造
    transform: (text) =>
      text
        .replace('/kgxc|logo|avatar|icon|watermark/i', '/logo|avatar|icon|watermark/i')
        .replace("schema: 'kgxc-visual-asset-qa/2'", "schema: 'litemotion-visual-asset-qa/2'"),
  },
];

function stripSyncHeader(text) {
  return text.replace(/^(?:#!\/usr\/bin\/env node\n)?\/\* AUTO-SYNCED FROM SSOT[\s\S]*?\*\/\n+/, (m) =>
    m.startsWith('#!') ? '#!/usr/bin/env node\n' : ''
  );
}

function buildSyncedContent(transformedText, ssotRel) {
  const banner = `/* AUTO-SYNCED FROM SSOT: ${ssotRel} — DO NOT EDIT THIS MIRROR DIRECTLY */\n`;
  if (transformedText.startsWith('#!/usr/bin/env node\n')) {
    return '#!/usr/bin/env node\n' + banner + transformedText.slice('#!/usr/bin/env node\n'.length);
  }
  return banner + transformedText;
}

function sha256(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex').slice(0, 16);
}

const applyMode = process.argv.includes('--apply');
const results = [];
let drifted = 0;

for (const item of SSOT_MAPPINGS) {
  const ssotPath = path.join(WORKSPACE_ROOT, item.ssot);
  const mirrorPath = path.join(WORKSPACE_ROOT, item.mirror);
  if (!fs.existsSync(ssotPath)) {
    results.push({ name: item.name, status: 'MISSING_SSOT', ssot: item.ssot });
    drifted++;
    continue;
  }
  const rawSsot = fs.readFileSync(ssotPath, 'utf8');
  const expectedMirrorBody = item.transform(rawSsot);
  const mirrorExists = fs.existsSync(mirrorPath);
  const mirrorText = mirrorExists ? fs.readFileSync(mirrorPath, 'utf8') : '';
  const expectedHash = sha256(expectedMirrorBody);
  const mirrorBodyHash = mirrorExists ? sha256(stripSyncHeader(mirrorText)) : null;
  const inSync = mirrorExists && expectedHash === mirrorBodyHash;

  if (!inSync && applyMode) {
    const synced = buildSyncedContent(expectedMirrorBody, item.ssot);
    fs.mkdirSync(path.dirname(mirrorPath), { recursive: true });
    fs.writeFileSync(mirrorPath, synced, 'utf8');
    results.push({
      name: item.name,
      status: 'SYNCED',
      ssot: item.ssot,
      mirror: item.mirror,
      expected_hash: expectedHash,
      brand_neutral_preserved: rawSsot !== expectedMirrorBody,
    });
  } else {
    if (!inSync) drifted++;
    results.push({
      name: item.name,
      status: inSync ? 'IN_SYNC' : 'DRIFTED',
      ssot: item.ssot,
      mirror: item.mirror,
      expected_hash: expectedHash,
      mirror_hash: mirrorBodyHash,
      brand_neutral_preserved: rawSsot !== expectedMirrorBody,
    });
  }
}

console.log(JSON.stringify({
  mode: applyMode ? 'apply' : 'check',
  policy: 'option_A_preserve_litemotion_brand_neutral',
  ssot_root: '.agents/skills/_shared/',
  ok: drifted === 0,
  drifted_count: drifted,
  items: results,
}, null, 2));

process.exit(drifted === 0 ? 0 : 1);
