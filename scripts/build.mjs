#!/usr/bin/env node
// =========================================================
// PLAY & DISCOVER — Modular Build Pipeline
// Generates:
//   1) css/tailwind.css (100% offline compiled Tailwind CSS)
//   2) www/             (Capacitor Android APK/AAB ready webDir)
//   3) dist/play-and-discover-bundle.html (Single-File Offline Bundle)
// =========================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const WWW_DIR = path.join(ROOT, 'www');
const DIST_DIR = path.join(ROOT, 'dist');

const DATA_FILES = [
  'data/curriculum.js',
  'data/lessons.js',
  'data/scientists.js',
  'data/experiments.js',
  'data/virtual_labs_data.js',
  'data/experiment_videos.js',
  'data/quizzes.js'
];

const JS_FILES = [
  'js/storage.js',
  'js/zip-backup.js',
  'js/audio-video.js',
  'js/media-library.js',
  'js/exp-videos.js',
  'js/labs.js',
  'js/games.js',
  'js/quizzes-ui.js',
  'js/teacher.js',
  'js/journey-features.js',
  'js/app.js'
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyFileRel(relPath, destRoot) {
  const src = path.join(ROOT, relPath);
  if (!fs.existsSync(src)) return;
  const dst = path.join(destRoot, relPath);
  ensureDir(path.dirname(dst));
  fs.copyFileSync(src, dst);
}

function copyDirIfExists(relDir, destRoot) {
  const srcDir = path.join(ROOT, relDir);
  if (!fs.existsSync(srcDir)) return;
  const dstDir = path.join(destRoot, relDir);
  ensureDir(dstDir);
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      copyDirIfExists(path.join(relDir, entry.name), destRoot);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

console.log('1) Syntax checking all JS & data modules...');
for (const rel of [...DATA_FILES, ...JS_FILES, 'sw.js']) {
  execSync(`node --check "${path.join(ROOT, rel)}"`, { stdio: 'inherit' });
}
console.log('   All 19 JS modules passed syntax check.');

console.log('2) Compiling standalone offline Tailwind CSS...');
execSync(
  `npx tailwindcss -i "${path.join(ROOT, 'css/input.css')}" -o "${path.join(ROOT, 'css/tailwind.css')}" --minify`,
  { cwd: ROOT, stdio: 'inherit' }
);

console.log('3) Building Capacitor-ready modular web project in www/ ...');
fs.rmSync(WWW_DIR, { recursive: true, force: true });
ensureDir(WWW_DIR);
copyFileRel('index.html', WWW_DIR);
copyFileRel('manifest.json', WWW_DIR);
copyFileRel('sw.js', WWW_DIR);
copyFileRel('css/tailwind.css', WWW_DIR);
copyFileRel('css/styles.css', WWW_DIR);
copyDirIfExists('icons', WWW_DIR);
copyDirIfExists('videos', WWW_DIR);
for (const rel of [...DATA_FILES, ...JS_FILES]) {
  copyFileRel(rel, WWW_DIR);
}

console.log('4) Building Single-File Offline HTML Bundle in dist/play-and-discover-bundle.html ...');
ensureDir(DIST_DIR);
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const twCss = fs.readFileSync(path.join(ROOT, 'css/tailwind.css'), 'utf8');
const customCss = fs.readFileSync(path.join(ROOT, 'css/styles.css'), 'utf8');
const svgIcon = fs.readFileSync(path.join(ROOT, 'icons/icon.svg'), 'utf8');
const iconDataUri = 'data:image/svg+xml,' + encodeURIComponent(svgIcon.replace(/\s+/g, ' ').trim());

// Replace relative icon & manifest links for standalone single-file mode
html = html.replace('<link rel="manifest" href="./manifest.json" />', '');
html = html.replace('<link rel="icon" type="image/svg+xml" href="./icons/icon.svg" />', `<link rel="icon" type="image/svg+xml" href="${iconDataUri}" />`);
html = html.replace('<link rel="apple-touch-icon" href="./icons/icon-192.png" />', '');

// Inline offline Tailwind CSS + custom styles
html = html.replace(
  '<link rel="stylesheet" href="./css/tailwind.css" />\n  <link rel="stylesheet" href="./css/styles.css" />',
  `<style>\n/* === Compiled Offline Tailwind CSS === */\n${twCss}\n\n/* === css/styles.css === */\n${customCss}\n</style>`
);

// Inline all modular script tags safely
for (const rel of [...DATA_FILES, ...JS_FILES]) {
  const code = fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/<\/script>/gi, '<\\/script>');
  const tag = `<script src="./${rel}"></script>`;
  if (!html.includes(tag)) {
    throw new Error(`Expected script tag not found in index.html: ${tag}`);
  }
  html = html.replace(tag, () => `<script>\n/* === ${rel} === */\n${code}\n</script>`);
}

const bundleOut = path.join(DIST_DIR, 'play-and-discover-bundle.html');
fs.writeFileSync(bundleOut, html, 'utf8');

const wwwSizeKb = Math.round(fs.statSync(path.join(WWW_DIR, 'css/tailwind.css')).size / 1024);
const bundleSizeMb = (fs.statSync(bundleOut).size / (1024 * 1024)).toFixed(2);
console.log(`Build complete!`);
console.log(`  - Offline Tailwind CSS: ${wwwSizeKb} KB`);
console.log(`  - Capacitor webDir:     ${WWW_DIR}`);
console.log(`  - Single-File Bundle:   ${bundleOut} (${bundleSizeMb} MB)`);
