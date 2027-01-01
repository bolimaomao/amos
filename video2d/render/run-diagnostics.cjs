#!/usr/bin/env node
'use strict';

// One-click local diagnosis: preflight -> export authoritative AMOS data ->
// benchmark the 4K renderer -> write a compact handoff summary. No MP4 render.
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const captureSeconds = Math.max(3, Math.min(60, Number(process.argv[2] || 12)));
const campaignPath = path.join(root, 'video2d', 'output', 'amos-frozen-bastion-campaign-v1.json');
const reportPath = path.join(root, 'video2d-performance-report.json');
const summaryPath = path.join(root, 'AMOS_DIAGNOSTIC_SUMMARY.txt');
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.json':'application/json' };

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(command + ' exited with code ' + result.status);
}

(async () => {
  console.log('\n[1/4] Checking the complete project package...');
  run(process.execPath, ['video2d/check-package.cjs', '--runtime']);
  fs.mkdirSync(path.dirname(campaignPath), { recursive: true });

  console.log('\n[2/4] Opening the bundled AMOS page and exporting its real campaign data...');
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403); return res.end('Forbidden'); }
    fs.readFile(file, (error, bytes) => {
      if (error) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
      res.end(bytes);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ acceptDownloads: true });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    const base = 'http://127.0.0.1:' + server.address().port;
    await page.goto(base + '/AMOS_Frozen_Bastion.html', { waitUntil: 'load' });
    await page.locator('#exportCampaignBtn').waitFor({ state: 'visible', timeout: 15000 });
    const downloadPromise = page.waitForEvent('download', { timeout: 30000 });
    await page.locator('#exportCampaignBtn').click();
    const download = await downloadPromise;
    await download.saveAs(campaignPath);
    if (pageErrors.length) throw new Error('AMOS page errors: ' + pageErrors.join(' | '));
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }

  const campaign = JSON.parse(fs.readFileSync(campaignPath, 'utf8'));
  if (campaign.schema_version !== 'amos.campaign.v1' ||
      !Array.isArray(campaign.timeline) || campaign.timeline.length < 419 ||
      !Array.isArray(campaign.units) || campaign.units.length < 150 ||
      !Array.isArray(campaign.events) || !campaign.events.length) {
    throw new Error('AMOS campaign export failed integrity checks. No benchmark was started.');
  }
  console.log('Export verified:', campaign.timeline.length, 'timeline points,', campaign.units.length, 'formations,', campaign.events.length, 'events.');

  console.log('\n[3/5] Running 4K Canvas/browser capture diagnostics (' + captureSeconds + ' seconds)...');
  run(process.execPath, ['video2d/render/benchmark-renderer.cjs', campaignPath, String(captureSeconds)]);
  if (!fs.existsSync(reportPath)) throw new Error('Benchmark finished without creating the expected JSON report.');

  console.log('\n[4/5] Comparing headless/headed Chromium, GPU feature status, frame scheduling and AMD AMF...');
  run(process.execPath, ['video2d/render/diagnose-render-environment.cjs', campaignPath, reportPath]);

  console.log('\n[5/5] Writing the diagnostic handoff summary...');
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  const lines = [
    'AMOS 2D DOCUMENTARY STUDIO - LOCAL DIAGNOSTIC SUMMARY',
    'Generated: ' + report.generatedAt,
    'Campaign export: ' + path.relative(root, campaignPath),
    'Timeline points: ' + campaign.timeline.length,
    'Formations: ' + campaign.units.length,
    'Campaign events: ' + campaign.events.length,
    'Canvas: ' + report.canvas.width + ' x ' + report.canvas.height,
    'WebGL renderer: ' + (report.browser?.webgl?.renderer || 'not reported'),
    'GPU probe note: independent WebGL probe only; not a direct Canvas 2D hardware-acceleration measurement.',
    'Pure draw effective FPS: ' + report.pureDraw.effectiveFps,
    'Average draw time: ' + report.pureDraw.averageDrawMs + ' ms',
    'P95 draw time: ' + report.pureDraw.p95DrawMs + ' ms',
    'Canvas loop control FPS (without MediaRecorder): ' + (report.captureLoopControl?.effectiveFps ?? 'not measured'),
    'Realtime capture effective FPS: ' + report.realtimeCapture.effectiveFps,
    'Late frames: ' + report.realtimeCapture.lateFramePercent + '%',
    'Browser JS heap used: ' + (report.browserMemory?.usedJSHeapSize ?? 'not exposed'),
    'FFmpeg available: ' + report.ffmpeg.available,
    'FFmpeg encoders: ' + JSON.stringify(report.ffmpeg.encoders),
    'Browser errors: ' + (report.browserErrors.length ? report.browserErrors.join(' | ') : 'none'),
    'Headless Chromium available: ' + !!report.environmentDiagnostics?.headless?.available,
    'Headed Chromium available: ' + !!report.environmentDiagnostics?.headed?.available,
    'Headless GPU devices: ' + JSON.stringify(report.environmentDiagnostics?.headless?.chromiumGpu?.devices || []),
    'Headless GPU feature status: ' + JSON.stringify(report.environmentDiagnostics?.headless?.chromiumGpu?.featureStatus || {}),
    'Headless Canvas2D attributes: ' + JSON.stringify(report.environmentDiagnostics?.headless?.page?.canvas2d || {}),
    'Headless __amosSetTime average/max: ' + (report.environmentDiagnostics?.headless?.timing?.setTime ? report.environmentDiagnostics.headless.timing.setTime.averageMs + '/' + report.environmentDiagnostics.headless.timing.setTime.maxMs + ' ms' : 'not available'),
    'Headed GPU devices: ' + JSON.stringify(report.environmentDiagnostics?.headed?.chromiumGpu?.devices || []),
    'Headed GPU feature status: ' + JSON.stringify(report.environmentDiagnostics?.headed?.chromiumGpu?.featureStatus || {}),
    'Headed Canvas2D attributes: ' + JSON.stringify(report.environmentDiagnostics?.headed?.page?.canvas2d || {}),
    'Headed __amosSetTime average/max: ' + (report.environmentDiagnostics?.headed?.timing?.setTime ? report.environmentDiagnostics.headed.timing.setTime.averageMs + '/' + report.environmentDiagnostics.headed.timing.setTime.maxMs + ' ms' : 'not available'),
    'Headless timer-only FPS: ' + (report.environmentDiagnostics?.headless?.timing?.timerOnly?.effectiveFps ?? 'not available'),
    'Headless Canvas-update FPS: ' + (report.environmentDiagnostics?.headless?.timing?.canvasUpdate?.effectiveFps ?? 'not available'),
    'Headless requestAnimationFrame FPS: ' + (report.environmentDiagnostics?.headless?.timing?.requestAnimationFrame?.effectiveFps ?? 'not available'),
    'Headed timer-only FPS: ' + (report.environmentDiagnostics?.headed?.timing?.timerOnly?.effectiveFps ?? 'not available'),
    'Headed Canvas-update FPS: ' + (report.environmentDiagnostics?.headed?.timing?.canvasUpdate?.effectiveFps ?? 'not available'),
    'Headed requestAnimationFrame FPS: ' + (report.environmentDiagnostics?.headed?.timing?.requestAnimationFrame?.effectiveFps ?? 'not available'),
    'AMD AMF H.264 short encode: ' + (report.environmentDiagnostics?.amfH264?.success ? 'success' : (report.environmentDiagnostics?.amfH264?.tested ? 'failed' : 'not tested')),
    '',
    'Full machine-readable report: video2d-performance-report.json',
    'Campaign source data: ' + path.relative(root, campaignPath),
    '',
    'NOTE: This workflow does not render an MP4 and does not modify AMOS campaign data.'
  ];
  fs.writeFileSync(summaryPath, lines.join('\r\n') + '\r\n');
  console.log(lines.join('\n'));
  console.log('\nDIAGNOSTICS COMPLETE. Send both output files back for analysis:');
  console.log('  ' + reportPath);
  console.log('  ' + summaryPath);
})().catch(error => {
  console.error('\nDIAGNOSTICS FAILED:', error.stack || error.message);
  process.exit(1);
});
