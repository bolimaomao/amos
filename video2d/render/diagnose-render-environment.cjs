#!/usr/bin/env node
'use strict';

// Adds environment-level diagnostics to the existing report. It does not render an MP4.
const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const campaignPath = path.resolve(process.argv[2] || '');
const reportPath = path.resolve(process.argv[3] || path.join(root, 'video2d-performance-report.json'));
if (!campaignPath || !fs.existsSync(campaignPath) || !fs.existsSync(reportPath)) {
  console.error('Usage: node video2d/render/diagnose-render-environment.cjs campaign.json report.json');
  process.exit(2);
}
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.json':'application/json' };
const round = n => Math.round(Number(n || 0) * 100) / 100;
const percentile = (values, p) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a,b)=>a-b);
  return sorted[Math.min(sorted.length-1, Math.floor((sorted.length-1)*p))];
};

async function runBrowserMode(baseUrl, mode) {
  let browser;
  try {
    browser = await chromium.launch({
      headless: mode === 'headless',
      args: ['--autoplay-policy=no-user-gesture-required']
    });
  } catch (error) {
    return { available: false, launchError: String(error.message || error) };
  }

  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
    const browserErrors = [];
    page.on('pageerror', error => browserErrors.push(error.message));
    await page.goto(baseUrl + '/video2d/index.html?render=1', { waitUntil: 'load' });
    await page.locator('#fileInput').setInputFiles(campaignPath);
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('已载入'));
    await page.waitForFunction(() => window.__terrainImage?.complete && window.__terrainImage.naturalWidth === 1200);

    const pageInfo = await page.evaluate(() => {
      const canvas = document.querySelector('#canvas');
      const ctx = canvas?.getContext('2d');
      let webgl = { available: false };
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (gl) {
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          webgl = {
            available: true,
            vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
            renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
          };
        }
      } catch (error) { webgl = { available: false, error: error.message }; }
      return {
        render: window.__amosRenderInfo(),
        userAgent: navigator.userAgent,
        devicePixelRatio: window.devicePixelRatio,
        canvas2d: {
          available: !!ctx,
          contextAttributes: ctx?.getContextAttributes ? ctx.getContextAttributes() : null,
          canvasWidth: canvas?.width,
          canvasHeight: canvas?.height
        },
        webgl
      };
    });

    let chromiumGpu = null;
    let gpuInfoError = null;
    try {
      const cdp = await browser.newBrowserCDPSession();
      const result = await cdp.send('SystemInfo.getInfo');
      chromiumGpu = {
        devices: result.gpu?.devices || [],
        featureStatus: result.gpu?.featureStatus || null,
        driverBugWorkarounds: result.gpu?.driverBugWorkarounds || [],
        auxAttributes: result.gpu?.auxAttributes || {},
        videoAccelerationInformation: result.gpu?.videoAccelerationInformation || []
      };
      await cdp.detach();
    } catch (error) {
      gpuInfoError = String(error.message || error);
    }

    const timing = await page.evaluate(async () => {
      const setTimeSamples = [];
      const setTimeStart = performance.now();
      for (let i = 0; i < 120; i++) {
        const t0 = performance.now();
        window.__amosSetTime(1 + 209 * i / 119);
        setTimeSamples.push(performance.now() - t0);
      }
      const setTimeElapsedMs = performance.now() - setTimeStart;

      async function scheduledLoop(seconds, updateCanvas) {
        const interval = 1000 / 30;
        const start = performance.now();
        let frames = 0, lateFrames = 0;
        const lateness = [];
        const updateTimes = [];
        while (performance.now() - start < seconds * 1000) {
          const deadline = start + frames * interval;
          const now = performance.now();
          const delay = deadline - now;
          if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
          const actual = performance.now();
          const late = Math.max(0, actual - deadline);
          lateness.push(late);
          if (late > 2) lateFrames++;
          if (updateCanvas) {
            const t0 = performance.now();
            window.__amosSetTime(1 + 209 * Math.min(1, frames / Math.max(1, seconds * 30 - 1)));
            updateTimes.push(performance.now() - t0);
          }
          frames++;
        }
        const elapsedMs = performance.now() - start;
        return {
          requestedSeconds: seconds, elapsedMs, frames, effectiveFps: frames / (elapsedMs / 1000),
          lateFrames, lateFramePercent: lateFrames / Math.max(1, frames) * 100,
          averageLatenessMs: lateness.reduce((a,b)=>a+b,0) / Math.max(1,lateness.length),
          p95LatenessMs: [...lateness].sort((a,b)=>a-b)[Math.floor(Math.max(0,lateness.length-1)*.95)] || 0,
          averageUpdateMs: updateTimes.length ? updateTimes.reduce((a,b)=>a+b,0) / updateTimes.length : null,
          p95UpdateMs: updateTimes.length ? [...updateTimes].sort((a,b)=>a-b)[Math.floor((updateTimes.length-1)*.95)] : null
        };
      }

      const timerOnly = await scheduledLoop(3, false);
      const canvasUpdate = await scheduledLoop(3, true);
      const raf = await new Promise(resolve => {
        const start = performance.now();
        let frames = 0;
        function tick() {
          frames++;
          if (performance.now() - start >= 2000) {
            const elapsedMs = performance.now() - start;
            resolve({ elapsedMs, frames, effectiveFps: frames / (elapsedMs / 1000) });
          } else requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
      return {
        setTime: {
          calls: setTimeSamples.length, totalMs: setTimeElapsedMs,
          averageMs: setTimeElapsedMs / setTimeSamples.length,
          p95Ms: [...setTimeSamples].sort((a,b)=>a-b)[Math.floor((setTimeSamples.length-1)*.95)],
          maxMs: Math.max(...setTimeSamples)
        },
        timerOnly, canvasUpdate, requestAnimationFrame: raf
      };
    });

    return {
      available: true,
      mode,
      page: pageInfo,
      chromiumGpu,
      gpuInfoError,
      timing,
      browserErrors
    };
  } catch (error) {
    return { available: false, mode, diagnosticError: String(error.stack || error) };
  } finally {
    await browser.close();
  }
}

function testAmfEncoder() {
  const listing = spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8', timeout: 15000 });
  const text = (listing.stdout || '') + (listing.stderr || '');
  const available = /\bh264_amf\b/.test(text);
  if (listing.status !== 0) return { available: false, tested: false, reason: 'FFmpeg encoder listing failed.' };
  if (!available) return { available: false, tested: false, reason: 'h264_amf is not listed by this FFmpeg build.' };
  const sink = process.platform === 'win32' ? 'NUL' : '/dev/null';
  const args = [
    '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i',
    'testsrc2=size=1280x720:rate=30', '-frames:v', '60', '-an',
    '-c:v', 'h264_amf', '-quality', 'speed', '-f', 'null', sink
  ];
  const result = spawnSync('ffmpeg', args, { encoding: 'utf8', timeout: 45000 });
  return {
    available: true,
    tested: true,
    success: result.status === 0 && !result.error,
    exitCode: result.status,
    timedOut: !!result.error && result.error.code === 'ETIMEDOUT',
    output: ((result.stderr || '') + (result.stdout || '')).slice(-5000)
  };
}

(async () => {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
    fs.readFile(file, (error, bytes) => {
      if (error) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
      res.end(bytes);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const baseUrl = 'http://127.0.0.1:' + server.address().port;
    console.log('\n=== AMOS renderer environment diagnostics ===');
    console.log('[A] Chromium headless environment...');
    const headless = await runBrowserMode(baseUrl, 'headless');
    console.log('[B] Chromium headed desktop environment...');
    const headed = await runBrowserMode(baseUrl, 'headed');
    console.log('[C] Testing an actual short AMD AMF encode...');
    const amf = testAmfEncoder();

    const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    report.environmentDiagnostics = {
      generatedAt: new Date().toISOString(),
      note: 'No GPU-forcing flags are applied. WebGL probe is independent from the main Canvas 2D context; Chromium GPU feature status and device IDs are reported separately.',
      browserLaunch: {
        executablePath: chromium.executablePath(),
        launchArguments: ['--autoplay-policy=no-user-gesture-required'],
        gpuForcingFlagsApplied: false
      },
      headless,
      headed,
      amfH264: amf
    };
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');

    console.log('Headless:', headless.available ? 'available' : (headless.launchError || headless.diagnosticError || 'unavailable'));
    if (headless.available) {
      console.log('  Chromium GPU devices:', JSON.stringify(headless.chromiumGpu?.devices || []));
      console.log('  GPU feature status:', JSON.stringify(headless.chromiumGpu?.featureStatus || {}));
      console.log('  Timer-only FPS:', round(headless.timing.timerOnly.effectiveFps));
      console.log('  Canvas-update FPS:', round(headless.timing.canvasUpdate.effectiveFps));
      console.log('  requestAnimationFrame FPS:', round(headless.timing.requestAnimationFrame.effectiveFps));
      console.log('  __amosSetTime average:', round(headless.timing.setTime.averageMs), 'ms');
    }
    console.log('Headed:', headed.available ? 'available' : (headed.launchError || headed.diagnosticError || 'unavailable'));
    if (headed.available) {
      console.log('  Chromium GPU devices:', JSON.stringify(headed.chromiumGpu?.devices || []));
      console.log('  GPU feature status:', JSON.stringify(headed.chromiumGpu?.featureStatus || {}));
      console.log('  Timer-only FPS:', round(headed.timing.timerOnly.effectiveFps));
      console.log('  Canvas-update FPS:', round(headed.timing.canvasUpdate.effectiveFps));
      console.log('  requestAnimationFrame FPS:', round(headed.timing.requestAnimationFrame.effectiveFps));
      console.log('  __amosSetTime average:', round(headed.timing.setTime.averageMs), 'ms');
    }
    console.log('AMF H.264:', amf.success ? 'short encode succeeded' : (amf.tested ? 'short encode failed' : 'not tested'), amf.output ? amf.output.trim().slice(-1200) : '');
    console.log('Updated report:', reportPath);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => {
  console.error('Environment diagnostics failed:', error.stack || error);
  process.exit(1);
});
