#!/usr/bin/env node
'use strict';

// Package preflight: verify the extracted repository still contains every
// required documentary source file and local visual asset before any render.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const mode = process.argv[2] || 'basic';
const required = [
  'AMOS_Frozen_Bastion.html',
  'video2d/index.html',
  'video2d/documentary-effects.js',
  'video2d/README.md',
  'video2d/SOURCE_RENDERER_MAP.md',
  'video2d/SIMULATION_RENDERER_GAP_AUDIT.md',
  'video2d/story-outline.md',
  'video2d/campaign.schema.json',
  'video2d/local-tactical-presentation.schema.json',
  'video2d/check-package.cjs',
  'video2d/assets/antarctic-terrain-sample.svg',
  'video2d/render/render-campaign.cjs',
  'video2d/render/benchmark-renderer.cjs',
  'video2d/render/diagnose-render-environment.cjs',
  'video2d/render/run-diagnostics.cjs',
  'video2d/render/produce-documentary.cjs',
  'video2d/tests/renderer.smoke.cjs',
  'video2d/setup-windows.bat',
  'video2d/preview-windows.bat',
  'video2d/render-windows.bat',
  'video2d/render-facility-sample-windows.bat',
  'video2d/benchmark-renderer-windows.bat',
  'video2d/run-diagnostics-windows.bat',
  'video2d/produce-documentary-windows.bat'
];
const missing = required.filter(file => !fs.existsSync(path.join(root, file)));
if (missing.length) {
  console.error('PACKAGE INCOMPLETE: required files are missing:');
  for (const file of missing) console.error('  - ' + file);
  console.error('Re-download the complete feature/2d-documentary-studio ZIP and extract it without changing folders.');
  process.exit(1);
}

const html = fs.readFileSync(path.join(root, 'video2d/index.html'), 'utf8');
const localRefs = [...html.matchAll(/(?:src|href)\s*=\s*["']([^"'#]+)["']/g)]
  .map(match => match[1])
  .filter(ref => !/^(?:https?:|data:|javascript:|mailto:)/i.test(ref));
for (const ref of localRefs) {
  const assetPath = path.resolve(root, 'video2d', ref);
  if (!assetPath.startsWith(path.join(root, 'video2d') + path.sep) || !fs.existsSync(assetPath)) {
    console.error('PACKAGE ERROR: a referenced local workbench asset is missing: ' + ref);
    process.exit(1);
  }
}
const effectsRef = html.includes('<script src="documentary-effects.js"></script>');
if (!effectsRef || !fs.readFileSync(path.join(root, 'video2d/documentary-effects.js'), 'utf8').includes('AMOSDocumentaryEffects')) {
  console.error('PACKAGE ERROR: isolated documentary presentation effects module is missing or not wired.');
  process.exit(1);
}
const terrainRef = html.match(/terrainImage\.src\s*=\s*['"]([^'"]+)['"]/);
if (!terrainRef) {
  console.error('PACKAGE ERROR: the workbench terrain image reference was not found.');
  process.exit(1);
}
const terrainPath = path.resolve(root, 'video2d', terrainRef[1]);
if (!terrainPath.startsWith(path.join(root, 'video2d') + path.sep) || !fs.existsSync(terrainPath)) {
  console.error('PACKAGE ERROR: terrain image is missing: ' + terrainRef[1]);
  process.exit(1);
}
const svg = fs.readFileSync(terrainPath, 'utf8');
if (!svg.includes('<svg') || !/width="1200"/.test(svg) || !/height="800"/.test(svg)) {
  console.error('PACKAGE ERROR: terrain SVG is unreadable or has unexpected dimensions.');
  process.exit(1);
}
const amos = fs.readFileSync(path.join(root, 'AMOS_Frozen_Bastion.html'), 'utf8');
if (!amos.includes('id="exportCampaignBtn"')) {
  console.error('PACKAGE ERROR: the AMOS campaign-data export entry is missing.');
  process.exit(1);
}
const schema = JSON.parse(fs.readFileSync(path.join(root, 'video2d/campaign.schema.json'), 'utf8'));
if (schema.properties?.schema_version?.const !== 'amos.campaign.v1') {
  console.error('PACKAGE ERROR: unsupported campaign schema in this package.');
  process.exit(1);
}
const localTacticalSchema = JSON.parse(fs.readFileSync(path.join(root, 'video2d/local-tactical-presentation.schema.json'), 'utf8'));
if (localTacticalSchema.properties?.schema_version?.const !== 'amos.local-tactical-presentation.v1') {
  console.error('PACKAGE ERROR: unsupported local tactical presentation schema in this package.');
  process.exit(1);
}

console.log('PACKAGE CHECK: all ' + required.length + ' required project files are present.');
console.log('TERRAIN CHECK: ' + path.relative(root, terrainPath) + ' exists and is a readable 1200x800 SVG.');
console.log('DATA CHECK: AMOS exporter and amos.campaign.v1 schema are present.');

if (mode === '--runtime' || mode === '--render') {
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 22) {
    console.error('RUNTIME CHECK FAILED: Node.js 22 or later is required. Current: ' + process.version);
    process.exit(1);
  }
  let playwright;
  try { playwright = require('playwright'); }
  catch (_) {
    console.error('RUNTIME CHECK FAILED: Playwright is not installed. Run video2d/setup-windows.bat first.');
    process.exit(1);
  }
  const chromiumPath = playwright.chromium.executablePath();
  if (!fs.existsSync(chromiumPath)) {
    console.error('RUNTIME CHECK FAILED: Playwright Chromium is missing. Run video2d/setup-windows.bat again.');
    process.exit(1);
  }
  console.log('RUNTIME CHECK: Node ' + process.version + ', Playwright and Chromium are ready.');
}
if (mode === '--render') {
  for (const command of ['ffmpeg', 'ffprobe']) {
    const result = spawnSync(command, ['-version'], { encoding: 'utf8', windowsHide: true });
    if (result.error || result.status !== 0) {
      console.error('RENDER CHECK FAILED: ' + command + ' is not available on PATH.');
      process.exit(1);
    }
  }
  console.log('RENDER CHECK: FFmpeg and ffprobe are available.');
}
