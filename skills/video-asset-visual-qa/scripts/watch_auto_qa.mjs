#!/usr/bin/env node
/**
 * watch_auto_qa.mjs — 全自动后台三联图与几何质检监听守护进程
 *
 * 在本机终端启动一次即可常驻后台：每当任意课程 04_director 目录下的 preview_*.html
 * 新增或更新时，自动静默执行 audit_asset_and_geometry.mjs 生成 qa_<scene>.json 与
 * 1280px contact_sheets/contact_sheet_<scene>.png，无需人工再手动复制粘贴命令。
 *
 * 用法：
 *   node watch_auto_qa.mjs --dir "./courses"
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AUDIT_SCRIPT = path.join(__dirname, 'audit_asset_and_geometry.mjs');

const args = process.argv.slice(2);
const dirIdx = args.indexOf('--dir');
const watchRoot = path.resolve(dirIdx >= 0 && args[dirIdx + 1] ? args[dirIdx + 1] : path.resolve(__dirname, '../../../../courses'));

if (!fs.existsSync(watchRoot)) {
  console.error(`[Auto-QA] 监听目录不存在: ${watchRoot}`);
  process.exit(1);
}

const lastRunMtime = new Map();
const queue = [];
let running = false;

function scanPreviewFiles(rootDir, out = []) {
  let entries = [];
  try { entries = fs.readdirSync(rootDir, { withFileTypes: true }); } catch { return out; }
  for (const ent of entries) {
    if (ent.name.startsWith('.') || ent.name === 'node_modules') continue;
    const full = path.join(rootDir, ent.name);
    if (ent.isDirectory()) {
      scanPreviewFiles(full, out);
    } else if (ent.isFile() && /^preview_.+\.html$/i.test(ent.name) && ent.name !== 'preview_all.html') {
      out.push(full);
    }
  }
  return out;
}

function enqueueIfChanged(filePath) {
  let st;
  try { st = fs.statSync(filePath); } catch { return; }
  const mtime = Math.floor(st.mtimeMs);
  if (lastRunMtime.get(filePath) === mtime) return;
  lastRunMtime.set(filePath, mtime);
  if (!queue.includes(filePath)) {
    queue.push(filePath);
    processQueue();
  }
}

function processQueue() {
  if (running || queue.length === 0) return;
  const htmlPath = queue.shift();
  running = true;

  const dir = path.dirname(htmlPath);
  const base = path.basename(htmlPath, '.html').replace(/^preview_/, '');
  const outJson = path.join(dir, `qa_${base}.json`);
  const ts = new Date().toLocaleTimeString();
  console.log(`[Auto-QA ${ts}] 检测到更新 -> ${path.relative(watchRoot, htmlPath)}，开始自动质检与抽帧...`);

  execFile(process.execPath, [AUDIT_SCRIPT, '--html', htmlPath, '--out', outJson], { maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
    const doneTs = new Date().toLocaleTimeString();
    try {
      const report = JSON.parse(fs.readFileSync(outJson, 'utf8'));
      const sheets = (report.contact_sheets || []).map((s) => path.basename(s.path)).join(', ') || '无';
      console.log(`[Auto-QA ${doneTs}] 完成 ${base}: ok=${report.ok}, errors=${report.error_count}, warnings=${report.warning_count}, 三联图=[${sheets}]`);
    } catch {
      console.log(`[Auto-QA ${doneTs}] 结束 ${base} (exit=${err ? err.code : 0}) ${stderr ? stderr.trim().slice(0, 200) : ''}`);
    }
    running = false;
    processQueue();
  });
}

// 启动时记录现有文件时间戳，避免重复跑历史旧文件；随后每 1.5 秒轻量轮询新变动的 preview_*.html
for (const f of scanPreviewFiles(watchRoot)) {
  try { lastRunMtime.set(f, Math.floor(fs.statSync(f).mtimeMs)); } catch {}
}

console.log(`[Auto-QA] 已启动自动监听：${watchRoot}`);
console.log('[Auto-QA] 只要预览页 preview_<scene>.html 生成或更新，将自动产出 qa_*.json 与 1280px 三联图（Ctrl+C 退出）');

setInterval(() => {
  for (const f of scanPreviewFiles(watchRoot)) {
    enqueueIfChanged(f);
  }
}, 1500);
