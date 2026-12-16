#!/usr/bin/env node
/**
 * build_asset_registry.mjs
 * 酷果星创 Skill 体系唯一全局总索引生成 & 全仓断链巡检脚本
 *
 * 产出：
 *   - .agents/skills/_shared/ASSET_REGISTRY.json  (唯一机器可读总索引，AI 开工只查此表，严禁盲搜)
 *   - .agents/skills/_shared/CATALOG.md           (唯一人类可读全量能力与资产地图)
 *
 * 用法：
 *   /opt/homebrew/bin/node .agents/skills/_shared/scripts/build_asset_registry.mjs          # 生成/刷新索引
 *   /opt/homebrew/bin/node .agents/skills/_shared/scripts/build_asset_registry.mjs --check  # 刷新并执行全量断链与悬空软链强校验
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SHARED_DIR = path.resolve(__dirname, '..');
const SKILLS_DIR = path.resolve(SHARED_DIR, '..');
const WORKSPACE_ROOT = path.resolve(SKILLS_DIR, '../..');

const CHECK_MODE = process.argv.includes('--check');

function relFromRoot(absPath) {
  return path.relative(WORKSPACE_ROOT, absPath).split(path.sep).join('/');
}

function sha256File(absPath) {
  try {
    const stat = fs.statSync(absPath);
    if (!stat.isFile()) return null;
    const buf = fs.readFileSync(absPath);
    return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
  } catch {
    return null;
  }
}

function countFilesRecursive(dirPath) {
  if (!fs.existsSync(dirPath)) return 0;
  let total = 0;
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === '__pycache__') continue;
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else total++;
    }
  };
  walk(dirPath);
  return total;
}

function findDanglingSymlinks(rootDir) {
  const broken = [];
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '__pycache__') continue;
      const full = path.join(d, entry.name);
      if (entry.isSymbolicLink()) {
        if (!fs.existsSync(full)) {
          broken.push({ symlink: relFromRoot(full), target: fs.readlinkSync(full) });
        }
      } else if (entry.isDirectory()) {
        walk(full);
      }
    }
  };
  walk(rootDir);
  return broken;
}

// 1. Scan all active skills under .agents/skills/
const SKILL_STAGE_MAP = {
  'corporate-training-motion': { stage: '0 · 总路由', role: '版本立项总路由 + 底层 Python 工作台与脚本宿主' },
  'course-source-ingest': { stage: '1 · 拆解精加工', role: 'PDF/PPT/实拍拆解与即用素材精加工' },
  'course-outliner': { stage: '2 · ATD大纲', role: 'ATD 成人学习大纲与零源文件补齐规划' },
  'course-scriptwriter': { stage: '3 · ATD编剧', role: '逐字稿、字幕块与脚本硬校验' },
  'video-director-hub': { stage: '4 · 导演总控', role: '阶段 4 六步串行调度、节流与人工闸门' },
  'video-positive-references': { stage: '4.1.3 · 正向参考', role: '16 大情绪流派 + 36 套跨流派参考库与转场手册' },
  'video-storyboard-animator': { stage: '4.1.6 · 分镜编导', role: '精准分镜施工单、共享锚点与迪士尼节拍编排' },
  'video-layout-aesthetics': { stage: '4.2 · 视觉构图', role: '16 套视觉圣经、真实门店 AR 叠加、字幕安全区 y<=890' },
  'video-store-acting': { stage: '4.2b · 门店表演', role: 'CourseActorsCute 官方人物走位、三拍衔接与真机演示' },
  'video-motion-choreography': { stage: '4.3 · 动效编排', role: 'T1-T13 物理转场、SVG pathLength=1000 与按词卡点' },
  'video-audio-sfx': { stage: '4.1.2/4.4 · 声音拟音', role: 'Qwen3-TTS 真实配音、字幕时间轴、白名单拟音与 -14 LUFS 混音' },
  'video-asset-visual-qa': { stage: '4.5/5 · 独立质检', role: '1080p DOM 几何硬门禁 + 三联图目视终检（一票否决权）' },
  'video-render-delivery': { stage: '5 · 渲染交付', role: '增量压制 MP4、首帧封面、固定片头片尾拼接与桌面归档' },
  'kgxc-template': { stage: '专项 · 锦囊模板', role: '酷果星创锦囊/锦囊卡专用视觉模板（普通视频不自动触发）' },
};

const skillEntries = [];
for (const name of fs.readdirSync(SKILLS_DIR).sort()) {
  if (name.startsWith('_') || name.startsWith('.')) continue;
  const sp = path.join(SKILLS_DIR, name);
  if (!fs.statSync(sp).isDirectory()) continue;
  const skillMd = path.join(sp, 'SKILL.md');
  if (!fs.existsSync(skillMd)) continue;

  const scriptsDir = path.join(sp, 'scripts');
  const scripts = fs.existsSync(scriptsDir)
    ? fs.readdirSync(scriptsDir)
        .filter((f) => !f.startsWith('.') && /\.(mjs|js|py|sh)$/.test(f) && !f.startsWith('test_'))
        .sort()
        .map((f) => relFromRoot(path.join(scriptsDir, f)))
    : [];
  const refsDir = path.join(sp, 'references');
  const references = fs.existsSync(refsDir)
    ? fs.readdirSync(refsDir)
        .filter((f) => !f.startsWith('.') && /\.(md|json)$/.test(f))
        .sort()
        .map((f) => relFromRoot(path.join(refsDir, f)))
    : [];

  const meta = SKILL_STAGE_MAP[name] || { stage: '未分类', role: '' };
  skillEntries.push({
    id: name,
    stage: meta.stage,
    role: meta.role,
    skill_md: relFromRoot(skillMd),
    scripts_count: scripts.length,
    scripts: scripts.slice(0, 15),
    references,
  });
}

// 2. Runtime libraries (SSOT under _shared/runtime/)
const runtimeRegistry = {
  actors: {
    engine: relFromRoot(path.join(SHARED_DIR, 'runtime/actors/actors_v3_cute.js')),
    sha256: sha256File(path.join(SHARED_DIR, 'runtime/actors/actors_v3_cute.js')),
    roles_spec: relFromRoot(path.join(SHARED_DIR, 'runtime/actors/roles.json')),
    kg_chest_logo: relFromRoot(path.join(SHARED_DIR, 'runtime/actors/kg-original.png')),
    legacy_symlink: '.agents/skills/corporate-training-motion/workbench/motion/actors_v3_cute.js',
    presets: {
      managers: ['manager_male', 'manager_female'],
      staff: ['staff_bun', 'staff_pony', 'staff_long', 'staff_male_part', 'staff_male_curl'],
      customers: ['cust_male_glasses', 'cust_female_bob', 'cust_female_wave', 'cust_student_hoodie', 'cust_biz_shirt', 'cust_senior_vest'],
    },
    hard_rule: '凡需要人物出镜的场景一律调用 CourseActorsCute（actors_v3_cute.js），严禁手拼 SVG 圆形/梯形火柴人；员工佩戴原版 KG 标，顾客穿便装禁工标。',
  },
  motion: [
    'motion_primitives.js',
    'director_stage.js',
    'effects.js',
    'retail-effects.js',
    'surface-materials.js',
    'director_v11_dom_base.html',
  ].map((f) => {
    const abs = path.join(SHARED_DIR, 'runtime/motion', f);
    return { id: f.replace(/\.[^.]+$/, ''), path: relFromRoot(abs), exists: fs.existsSync(abs), sha256: sha256File(abs) };
  }),
  styles: [
    {
      id: 'layout-aesthetics',
      path: relFromRoot(path.join(SHARED_DIR, 'runtime/styles/layout-aesthetics.css')),
      legacy_symlink: '.agents/skills/video-layout-aesthetics/assets/layout-aesthetics.css',
      sha256: sha256File(path.join(SHARED_DIR, 'runtime/styles/layout-aesthetics.css')),
    },
    {
      id: 'art_presets_gallery',
      path: relFromRoot(path.join(SHARED_DIR, 'runtime/styles/art_presets_gallery.html')),
      legacy_symlink: '.agents/skills/video-layout-aesthetics/assets/art_presets_gallery.html',
      sha256: sha256File(path.join(SHARED_DIR, 'runtime/styles/art_presets_gallery.html')),
    },
    {
      id: 'artkit',
      path: relFromRoot(path.join(SHARED_DIR, 'runtime/styles/artkit.js')),
      legacy_symlink: '.agents/skills/video-layout-aesthetics/assets/artkit.js',
      sha256: sha256File(path.join(SHARED_DIR, 'runtime/styles/artkit.js')),
      note: '非僵化几何防错与标准 AR 叠加层（仅兜底 pathLength=1000 / y<=890 / 色板 Token / 碰撞避让，不锁死创作）',
    },
  ],
  store_stages: fs.readdirSync(path.join(SHARED_DIR, 'runtime/store_stages/store_scenes'))
    .filter((f) => f.endsWith('.js'))
    .sort()
    .map((f) => relFromRoot(path.join(SHARED_DIR, 'runtime/store_stages/store_scenes', f))),
};

// 3. Store Photos manifest
const storePhotosManifestPath = path.join(SHARED_DIR, 'media/store_photos/manifest.json');
const storePhotosManifest = JSON.parse(fs.readFileSync(storePhotosManifestPath, 'utf8'));
const storePhotos = storePhotosManifest.photos.map((p) => ({
  ...p,
  path: relFromRoot(path.join(SHARED_DIR, 'media/store_photos', p.file)),
  web_1080p_path: relFromRoot(path.join(SHARED_DIR, 'media/store_photos', p.web_1080p)),
}));

// 4. 16 Style Benchmarks + Anti-Frankenstein Pairing Governance
const STYLE_PRESETS = [
  ['S01', '暗夜电光发布会', 'accent_opener', 'Ravie Showreel @ 00:29', 'orig_S01_ravie_keynote.png', false, false],
  ['S02', '满幅砖红数据警示', 'accent_alert', 'PolyMatter @ 01:08', 'orig_S02_polymatter_conflict.png', false, false],
  ['S03', '瑞士撞色金句暴击', 'accent_chapter', 'Vox Typography @ 00:38', 'orig_S03_vox_poster_burst.png', false, false],
  ['S04', '纪实实拍衬线引文', 'primary_or_case', 'Vox Editorial @ 02:40', 'orig_S04_vox_editorial_quote.png', true, false],
  ['S05', '暗黑玻璃神经流光', 'primary_system', 'Linear Releases @ 00:06', 'orig_S05_linear_architecture.png', false, false],
  ['S06', '经济学人权威数据', 'primary_data', 'The Economist @ 04:50', 'orig_S06_economist_data.png', false, false],
  ['S07', '深紫星云无描边隐喻', 'primary_concept', 'Kurzgesagt Immune @ 02:10', 'orig_S07_kurzgesagt_metaphor.png', false, false],
  ['S08', '电光紫潮酷实操UI', 'variant_practice', 'Ravie Showreel @ 00:16', 'orig_S08_ravie_youth_ui.png', false, false],
  ['S09', '鼠尾草灰电影留白', 'accent_outro', 'Cleo Abram @ 01:57', 'orig_S09_cleo_cinema_outro.png', false, false],
  ['S10', '暖沙纸艺官方群像', 'primary_story', 'BUCK Sydney @ 00:05', 'orig_S10_buck_warm_story.png', false, true],
  ['S11', '极黑双波纹几何干涉', 'variant_mechanism', 'Cleo Abram @ 10:08', 'orig_S11_cleo_wave_geometry.png', false, false],
  ['S12', '深炭灰五阶热力分布', 'variant_dark_data', 'Vox Dark Data @ 02:51', 'orig_S12_vox_dark_choropleth.png', false, false],
  ['S13', '暖陶粉双行心理译码', 'primary_empathy', 'School of Life @ 02:05', 'orig_S13_sol_psych_decode.png', false, false],
  ['S14', '极致纯白骤停爆破字', 'accent_reset', 'Optious Showreel @ 00:12', 'orig_S14_optious_white_burst.png', false, false],
  ['S15', '真实门店AR空间标注', 'variant_spatial_ar', 'Vox Spatial AR @ 03:29', 'orig_S15_vox_spatial_ar.png', true, false],
  ['S16', '深海青双核镜像对照', 'variant_contrast', 'Kurzgesagt Teal @ 06:28', 'orig_S16_kurzgesagt_teal_dual.png', false, false],
].map(([id, name, role, source, origFile, requiresRealPhoto, usesOfficialActors]) => ({
  id,
  name,
  role,
  source,
  orig_ref: `.agents/skills/_shared/media/style_benchmarks/youtube_originals/${origFile}`,
  replica_ref: `.agents/skills/_shared/media/style_benchmarks/styleframes/ref_style_${id}.png`,
  compare_ref: `.agents/skills/_shared/media/style_benchmarks/styleframes/compare_${id}.png`,
  requires_real_store_photo: requiresRealPhoto,
  uses_official_actors: usesOfficialActors,
  subtitle_safe_y_max: 890,
}));

// 5. Core cross-stage CLI scripts
const coreScripts = [
  { id: 'build_asset_registry', stage: '全局', path: '.agents/skills/_shared/scripts/build_asset_registry.mjs', desc: '刷新总索引 + 断链巡检（--check）' },
  { id: 'sync_ssot_to_litemotion', stage: '全局', path: '.agents/skills/_shared/scripts/sync_ssot_to_litemotion.mjs', desc: 'SSOT 单向同步到 litemotion/（方案 A 保留品牌中性）' },
  { id: 'ingest_sources', stage: '1', path: '.agents/skills/course-source-ingest/scripts/ingest_sources.py', desc: '输入源拆解与素材精加工' },
  { id: 'check_outline', stage: '2', path: '.agents/skills/course-outliner/scripts/check_outline.py', desc: 'ATD 大纲硬校验' },
  { id: 'validate_script', stage: '3', path: '.agents/skills/course-scriptwriter/scripts/validate_script.py', desc: '逐字稿与字幕块硬校验' },
  { id: 'qwen3_tts', stage: '4.1.2', path: '.agents/skills/corporate-training-motion/scripts/qwen3_tts.py', desc: '本地 Qwen3-TTS 真实配音合成' },
  { id: 'validate_storyboard', stage: '4.1.6', path: '.agents/skills/video-storyboard-animator/scripts/validate_storyboard.py', desc: '分镜施工单硬校验' },
  { id: 'build_live_preview', stage: '4.3', path: '.agents/skills/corporate-training-motion/scripts/build_live_preview.mjs', desc: '构建交互预览页' },
  { id: 'audit_asset_and_geometry', stage: '4.5', path: '.agents/skills/video-asset-visual-qa/scripts/audit_asset_and_geometry.mjs', desc: '1080p DOM 几何 + SVG 弧长 + 浅底发光硬质检' },
  { id: 'render_director_incremental', stage: '5', path: '.agents/skills/corporate-training-motion/scripts/render_director_incremental.mjs', desc: '增量压制 1080p MP4' },
  { id: 'gate_guard', stage: '全局', path: '.agents/skills/corporate-training-motion/scripts/gate_guard.mjs', desc: '各阶段闸门状态守卫' },
];

const registry = {
  schema: 'kgxc-asset-registry/1.0',
  generated_at: new Date().toISOString(),
  ssot_root: '.agents/skills/_shared',
  governance_rules: {
    anti_frankenstein_pairing: '单节课程严禁乱切 16 套大杂烩！必须锁死「1 套主基调（占全片 60%–70%）+ 最多 2–3 套情绪功能变体（如开篇震场 / 痛点警示 / 金句转场 / 实景 AR / 收尾留白）」。',
    subtitle_safe_zone: '所有场景核心文字、注脚、控件底部边界严格控制在 y <= 890（严禁侵入 y > 912 手机端字幕区）。',
    real_store_photo_rule: '实景 AR（S15）与纪实引文（S04）强制调用 _shared/media/store_photos/ 真实高清门店照作底图，严禁用 SVG 多边形硬画假门店。',
    official_actor_rule: '凡人物出镜一律调用 _shared/runtime/actors/actors_v3_cute.js（CourseActorsCute），严禁 AI 手拼 SVG 火柴人。',
  },
  skills: skillEntries,
  runtime: runtimeRegistry,
  media: {
    brand: {
      logo_cropped: '.agents/skills/_shared/media/brand/kgxc/kgxc-logo-cropped.png',
      logo_full: '.agents/skills/_shared/media/brand/kgxc/kgxc-logo.png',
      logo_json: '.agents/skills/_shared/media/brand/kgxc/logo.json',
    },
    bookends: {
      dir: '.agents/skills/_shared/media/bookends/kgxc',
      intro_bg: '.agents/skills/_shared/media/bookends/kgxc/intro-background.mkv',
      outro_bg: '.agents/skills/_shared/media/bookends/kgxc/outro-background.mkv',
      title_font: '.agents/skills/_shared/media/bookends/kgxc/CourseTitle.otf',
    },
    store_photos: {
      manifest: '.agents/skills/_shared/media/store_photos/manifest.json',
      count: storePhotos.length,
      items: storePhotos,
    },
    style_benchmarks: {
      overview_wall: '.agents/skills/_shared/media/style_benchmarks/styleframes/ref_styles_S01_S16_4x4.png',
      gallery_html: '.agents/skills/_shared/runtime/styles/art_presets_gallery.html',
      exemplars_dir: '.agents/skills/_shared/media/style_benchmarks/exemplars',
      count: STYLE_PRESETS.length,
      presets: STYLE_PRESETS,
    },
    props: {
      retail_v1_catalog: '.agents/skills/_shared/media/props_retail_v1/retail-v1/catalog.json',
      retail_v1_files: countFilesRecursive(path.join(SHARED_DIR, 'media/props_retail_v1/retail-v1')),
      material_heroes_dir: '.agents/skills/_shared/media/props_3d_materials/material-heroes-v1',
      kenney_furniture_dir: '.agents/skills/_shared/media/props_3d_materials/open-source/kenney-furniture',
      illustration_lib_files: countFilesRecursive(path.join(SHARED_DIR, 'media/illustration_lib')),
    },
    sfx: {
      whitelist_registry: '.agents/skills/_shared/media/sfx/approved_sfx_registry.json',
      audio_root: '.agents/skills/_shared/media/sfx/audio_files',
      audio_files_count: countFilesRecursive(path.join(SHARED_DIR, 'media/sfx/audio_files')),
    },
    voice: {
      profiles_json: '.agents/skills/_shared/media/voice/qwen3_profiles/profiles.json',
      dir: '.agents/skills/_shared/media/voice/qwen3_profiles',
    },
    templates: {
      course_contracts_dir: '.agents/skills/_shared/templates/course_contracts',
      files_count: countFilesRecursive(path.join(SHARED_DIR, 'templates/course_contracts')),
    },
  },
  core_scripts: coreScripts,
  external_boundaries: {
    independent_courses: 'courses/（5 门课程独立工程，严禁跨课挪动）',
    original_store_photos_backup: '大众点评/门店照片/（原始业务图夹，保留零删除）',
    downstream_oss_mirror: 'litemotion/（由 sync_ssot_to_litemotion.mjs 方案 A 单向同步）',
    archived_or_release_repos: ['course-bookends/', 'training-motion-workflow/', 'docs/training-production/', 'outputs/kgxc-corporate-course-skill/', 'generated_images/'],
  },
};

// Write ASSET_REGISTRY.json
const registryOut = path.join(SHARED_DIR, 'ASSET_REGISTRY.json');
fs.writeFileSync(registryOut, JSON.stringify(registry, null, 2) + '\n', 'utf8');

// Write CATALOG.md
const catalogMd = `# 酷果星创 · 全局 Skill 能力与共享资产总索引（CATALOG）

> **开工铁律**：新开制课或改片任务前，**只查本目录与 \`ASSET_REGISTRY.json\`**，严禁满仓库盲搜！  
> 唯一真相源（SSOT）：\`.agents/skills/_shared/\` ｜ 机器总索引：[\`ASSET_REGISTRY.json\`](ASSET_REGISTRY.json) ｜ 刷新与断链巡检：\`/opt/homebrew/bin/node .agents/skills/_shared/scripts/build_asset_registry.mjs --check\`

---

## 一、全链路 4 条全局红线（所有 Skill 强制共享）

1. **防“拼接怪”风格配对律**：单节课程严禁乱切 16 套大杂烩！必须锁死 **「1 套主基调（占全片 60%–70%）+ 最多 2–3 套情绪功能变体（如开篇震场 / 痛点警示 / 金句转场 / 实景 AR / 收尾留白）」**。
2. **手机端字幕安全区红线（\`y <= 890\`）**：所有场景核心文字、注脚、控件底部边界严格控制在 \`y <= 890\`，绝不侵入 \`y > 912\` 字幕带。
3. **真实门店照硬规（S15 / S04）**：实景 AR 标注与纪实引文强制调用 \`_shared/media/store_photos/\` 真门店高清实拍作底图，严禁用 SVG 多边形硬画假门店。
4. **官方人物硬规**：凡需人物出镜一律调用 \`_shared/runtime/actors/actors_v3_cute.js\`（\`CourseActorsCute\`），严禁 AI 手拼 SVG 圆形/梯形火柴人；员工戴原版 \`KG\` 标，顾客穿便装禁工标。

---

## 二、14 个活跃 Skill 总路由表

| 工序阶段 | Skill ID | 核心职责 | 入口文档 |
| :--- | :--- | :--- | :--- |
${skillEntries.map((s) => `| ${s.stage} | \`${s.id}\` | ${s.role} | \`${s.skill_md}\` |`).join('\n')}

---

## 三、统一前端运行时（\`_shared/runtime/\` · SSOT）

| 资产模块 | 唯一规范路径（SSOT） | 老路径兼容软链 | 说明 |
| :--- | :--- | :--- | :--- |
| **官方可动人物引擎** | \`_shared/runtime/actors/actors_v3_cute.js\` | \`corporate-training-motion/workbench/motion/actors_v3_cute.js\` | 店长(2) / 蓝衣店员(5) / 便装顾客(6+)，配 \`roles.json\` 与 \`kg-original.png\` |
| **动效与 T1–T13 转场原语** | \`_shared/runtime/motion/motion_primitives.js\` | \`video-motion-choreography/lib/motion_primitives.js\` | 含 T13 共享锚点、\`svgPathDrawStyle\`、\`endpointDotOpacity\` |
| **舞台 / 材质 / 特效引擎** | \`_shared/runtime/motion/{director_stage,effects,retail-effects,surface-materials}.js\` | \`corporate-training-motion/workbench/motion/*.js\` | 门店舞台与物理特效底座 |
| **视觉样式表 / 标本页 / ArtKit** | \`_shared/runtime/styles/{layout-aesthetics.css,art_presets_gallery.html,artkit.js}\` | \`video-layout-aesthetics/assets/*\` | 16 套标本页 + CSS 美术类 + 非僵化几何防错/AR 叠加底座（不锁死创作） |
| **门店分层矢量舞台（5套）** | \`_shared/runtime/store_stages/store_scenes/\` | \`corporate-training-motion/assets/store_scenes/\` | 01 门头 / 02 前厅 / 03 体验台 / 04 收银台 / 05 休息区 |

---

## 四、统一即用素材库（\`_shared/media/\` · SSOT）

### 1. 真实高清门店照片库（9 张 8K/4K 酷果星创实拍 · \`_shared/media/store_photos/\`）
| ID | 原图分辨率 | 1080p 极速渲染版 | 画面与景别 | 推荐流派 |
| :--- | :---: | :--- | :--- | :---: |
${storePhotos.map((p) => `| \`${p.id}\` | \`${p.original_resolution}\` | \`${p.web_1080p_path}\` | ${p.description} | ${p.recommended_styles.join(', ')} |`).join('\n')}

### 2. 16 大情绪视觉流派基准库（\`_shared/media/style_benchmarks/\`）
- **4×4 总览墙**：\`.agents/skills/_shared/media/style_benchmarks/styleframes/ref_styles_S01_S16_4x4.png\`
- **交互标本页**：\`.agents/skills/_shared/runtime/styles/art_presets_gallery.html\`

| 编号 | 流派名称 | 角色定位 | 对标 YouTube 正片原帧 | 实拍底图 / 官方人物要求 |
| :---: | :--- | :--- | :--- | :--- |
${STYLE_PRESETS.map((p) => `| **${p.id}** | ${p.name} | \`${p.role}\` | ${p.source} | ${p.requires_real_store_photo ? '强制真门店照片' : p.uses_official_actors ? '强制 CourseActorsCute' : '纯矢量/排版'} |`).join('\n')}

### 3. 品牌、音效、配音与道具库一览
| 资产大类 | 唯一规范路径（SSOT） | 规模 / 关键文件 |
| :--- | :--- | :--- |
| **原版品牌 Logo** | \`_shared/media/brand/kgxc/kgxc-logo-cropped.png\` | 严禁文字拼假 Logo，右上角与门店背景统一复用 |
| **固定片头片尾母版** | \`_shared/media/bookends/kgxc/\` | \`intro-background.mkv\`、\`outro-background.mkv\`、\`CourseTitle.otf\` |
| **拟音白名单 + 音源合一** | \`_shared/media/sfx/approved_sfx_registry.json\` & \`audio_files/\` | 白名单 JSON + ${registry.media.sfx.audio_files_count} 个真实 WAV/MP3 音频 |
| **Qwen3-TTS 配音音色** | \`_shared/media/voice/qwen3_profiles/profiles.json\` | 内置 \`didi\` / \`pipi\` / \`B2\` 推荐参考音频 |
| **Apple & 门店矢量道具** | \`_shared/media/props_retail_v1/retail-v1/catalog.json\` | ${registry.media.props.retail_v1_files} 个 SVG+PNG 道具 |
| **3D 材质球 & 开源家具** | \`_shared/media/props_3d_materials/\` | \`material-heroes-v1/\` + \`open-source/kenney-furniture/\` |
| **插画与网页组件库** | \`_shared/media/illustration_lib/\` | ${registry.media.props.illustration_lib_files} 个文件（含语法参考与素材） |
| **课程契约模板** | \`_shared/templates/course_contracts/\` | ${registry.media.templates.files_count} 份标准 JSON/MD 模板 |

---

## 五、全流程核心命令行速查

| 阶段 | 用途 | 规范命令路径 |
| :---: | :--- | :--- |
${coreScripts.map((c) => `| ${c.stage} | ${c.desc} | \`${c.path}\` |`).join('\n')}

---

## 六、仓外目录边界声明（严禁误删 / 日常制课不盲搜）

- \`courses/\`：5 门业务课程独立工程，老路径软链已保其 100% 兼容，保持零改动。
- \`大众点评/门店照片/\`：真实门店照业务原件夹，仅复制归档到 \`_shared/media/store_photos/\`，原件零删除。
- \`litemotion/\`：开源下游镜像，由 \`sync_ssot_to_litemotion.mjs\`（方案 A）单向同步并保留品牌中性。
- \`course-bookends/\`、\`training-motion-workflow/\`、\`docs/training-production/\`、\`outputs/kgxc-corporate-course-skill/\`、\`generated_images/\`：历史/发布/专项源工程，日常制课不检索。
`;

const catalogOut = path.join(SHARED_DIR, 'CATALOG.md');
fs.writeFileSync(catalogOut, catalogMd, 'utf8');

// 6. Integrity & Broken-Link Verification (--check)
const missingPaths = [];
function assertPathExists(rel, label) {
  const abs = path.join(WORKSPACE_ROOT, rel);
  if (!fs.existsSync(abs)) missingPaths.push({ label, path: rel });
}

for (const s of skillEntries) assertPathExists(s.skill_md, `skill:${s.id}`);
assertPathExists(runtimeRegistry.actors.engine, 'runtime:actors');
assertPathExists(runtimeRegistry.actors.roles_spec, 'runtime:roles');
assertPathExists(runtimeRegistry.actors.kg_chest_logo, 'runtime:kg_logo');
assertPathExists(runtimeRegistry.actors.legacy_symlink, 'symlink:actors');
for (const m of runtimeRegistry.motion) assertPathExists(m.path, `runtime:motion:${m.id}`);
for (const st of runtimeRegistry.styles) {
  assertPathExists(st.path, `runtime:style:${st.id}`);
  assertPathExists(st.legacy_symlink, `symlink:style:${st.id}`);
}
for (const sp of storePhotos) {
  assertPathExists(sp.path, `store_photo:${sp.id}`);
  assertPathExists(sp.web_1080p_path, `store_photo_1080p:${sp.id}`);
}
for (const p of STYLE_PRESETS) {
  assertPathExists(p.orig_ref, `style_orig:${p.id}`);
  assertPathExists(p.replica_ref, `style_replica:${p.id}`);
  assertPathExists(p.compare_ref, `style_compare:${p.id}`);
}
for (const c of coreScripts) assertPathExists(c.path, `script:${c.id}`);
assertPathExists(registry.media.brand.logo_cropped, 'brand:logo');
assertPathExists(registry.media.sfx.whitelist_registry, 'sfx:whitelist');
assertPathExists(registry.media.voice.profiles_json, 'voice:profiles');

const danglingSymlinks = findDanglingSymlinks(SKILLS_DIR);

// Check explicit .agents/skills/... paths referenced inside all 14 SKILL.md files
const brokenSkillMdRefs = [];
const pathRe = /\.agents\/skills\/[A-Za-z0-9_.\-/]+/g;
for (const s of skillEntries) {
  const txt = fs.readFileSync(path.join(WORKSPACE_ROOT, s.skill_md), 'utf8');
  const matches = new Set(txt.match(pathRe) || []);
  for (const m of matches) {
    const clean = m.replace(/[.,;:`'")\]]+$/, '');
    if (clean.includes('*') || clean.includes('<') || clean.endsWith('/')) continue;
    if (!fs.existsSync(path.join(WORKSPACE_ROOT, clean))) {
      brokenSkillMdRefs.push({ skill: s.id, ref: clean });
    }
  }
}

const ok = missingPaths.length === 0 && danglingSymlinks.length === 0 && brokenSkillMdRefs.length === 0;
console.log(JSON.stringify({
  mode: CHECK_MODE ? 'check' : 'build',
  ok,
  skills_indexed: skillEntries.length,
  store_photos_indexed: storePhotos.length,
  style_presets_indexed: STYLE_PRESETS.length,
  dangling_symlinks_count: danglingSymlinks.length,
  missing_registry_paths_count: missingPaths.length,
  broken_skill_md_refs_count: brokenSkillMdRefs.length,
  dangling_symlinks: danglingSymlinks,
  missing_paths: missingPaths,
  broken_skill_md_refs: brokenSkillMdRefs,
  outputs: [relFromRoot(registryOut), relFromRoot(catalogOut)],
}, null, 2));

if (CHECK_MODE && !ok) process.exit(1);
