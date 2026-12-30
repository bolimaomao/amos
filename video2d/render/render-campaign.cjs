#!/usr/bin/env node
'use strict';

// Usage: node video2d/render/render-campaign.cjs campaign.json output.mp4 [duration-seconds]
// Requires: npm install playwright, and FFmpeg available on PATH.
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const campaignPath = path.resolve(process.argv[2] || '');
const outputPath = path.resolve(process.argv[3] || 'amos-documentary.mp4');
const duration = Math.max(5, Number(process.argv[4] || 300));
if (!process.argv[2] || !fs.existsSync(campaignPath)) {
  console.error('Usage: node video2d/render/render-campaign.cjs campaign.json output.mp4 [duration-seconds]');
  process.exit(2);
}
const root = path.resolve(__dirname, '../..');
const tempWebm = outputPath.replace(/\\.mp4$/i, '') + '.source.webm';
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.json':'application/json' };

(async () => {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
    fs.readFile(file, (err, bytes) => {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
      res.end(bytes);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
    page.on('pageerror', error => console.error('Browser error:', error.message));
    await page.exposeFunction('writeVideoChunk', base64 => {
      fs.appendFileSync(tempWebm, Buffer.from(base64, 'base64'));
    });
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(tempWebm, '');
    await page.goto('http://127.0.0.1:' + server.address().port + '/video2d/index.html?render=1', { waitUntil: 'load' });
    await page.locator('#fileInput').setInputFiles(campaignPath);
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('已载入'));
    await page.waitForFunction(() => window.__terrainImage?.complete && window.__terrainImage.naturalWidth === 1200);
    const info = await page.evaluate(() => window.__amosRenderInfo());
    if (info.width !== 3840 || info.height !== 2160) throw new Error('Expected 4K canvas, got ' + info.width + 'x' + info.height);
    await page.evaluate(({ durationSeconds }) => new Promise((resolve, reject) => {
      const canvas = document.querySelector('#canvas');
      if (!canvas.captureStream || !window.MediaRecorder) return reject(new Error('Canvas recording is not supported by this Chromium build'));
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 24000000 });
      recorder.onerror = event => reject(event.error || new Error('MediaRecorder failed'));
      let writeChain = Promise.resolve();
      recorder.ondataavailable = event => {
        if (!event.data || !event.data.size) return;
        writeChain = writeChain.then(() => new Promise((done, fail) => {
          const reader = new FileReader();
          reader.onload = () => window.writeVideoChunk(String(reader.result).split(',')[1]).then(done, fail);
          reader.onerror = () => fail(reader.error || new Error('Could not read encoded video chunk'));
          reader.readAsDataURL(event.data);
        }));
      };
      recorder.onstop = async () => {
        try { await writeChain; stream.getTracks().forEach(track => track.stop()); resolve(); }
        catch (error) { reject(error); }
      };
      window.__amosSetAutoCamera(true);
      recorder.start(1000);
      const started = performance.now();
      const frame = now => {
        const p = Math.min(1, (now - started) / (durationSeconds * 1000));
        window.__amosSetTime(1 + 209 * p);
        if (p < 1) requestAnimationFrame(frame);
        else setTimeout(() => recorder.stop(), 700);
      };
      requestAnimationFrame(frame);
    }), { durationSeconds: duration });
    await page.close();
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }

  await new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', ['-y','-i',tempWebm,'-an','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',outputPath], { stdio:'inherit' });
    ff.on('error', reject);
    ff.on('close', code => code === 0 ? resolve() : reject(new Error('FFmpeg exited with code ' + code)));
  });
  fs.unlinkSync(tempWebm);
  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size < 1024) throw new Error('MP4 output is missing or unexpectedly small');
  console.log('Rendered 4K campaign documentary:', outputPath);
})().catch(error => {
  console.error(error);
  process.exit(1);
});
