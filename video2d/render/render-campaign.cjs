#!/usr/bin/env node
'use strict';

// Usage: node video2d/render/render-campaign.cjs campaign.json output.mp4 [duration-seconds]
// Requires: npm install playwright, and FFmpeg available on PATH.
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn, spawnSync } = require('child_process');
const { chromium } = require('playwright');

const campaignPath = path.resolve(process.argv[2] || '');
const outputPath = path.resolve(process.argv[3] || 'amos-documentary.mp4');
const duration = Math.max(5, Number(process.argv[4] || 300));
if (!process.argv[2] || !fs.existsSync(campaignPath)) {
  console.error('Usage: node video2d/render/render-campaign.cjs campaign.json output.mp4 [duration-seconds]');
  process.exit(2);
}
const root = path.resolve(__dirname, '../..');
const tempWebm = outputPath.replace(/\.mp4$/i, '') + '.source.webm';
const tempWav = outputPath.replace(/\.mp4$/i, '') + '.soundtrack.wav';
function writeSoundtrackWav(campaign, seconds, filePath) {
  const sampleRate = 48000, channels = 2, frames = Math.ceil(seconds * sampleRate);
  const pcmBytes = frames * channels * 2, wav = Buffer.alloc(44 + pcmBytes);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + pcmBytes, 4); wav.write('WAVE', 8);
  wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(channels, 22); wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * channels * 2, 28); wav.writeUInt16LE(channels * 2, 32);
  wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(pcmBytes, 40);
  const left = new Float32Array(frames), right = new Float32Array(frames);
  let windState = 0, seed = 0x6d2b79f5;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
  const alpha = 1 - Math.exp(-2 * Math.PI * 260 / sampleRate);
  for (let i = 0; i < frames; i++) {
    const t = i / sampleRate, white = random();
    windState += alpha * (white - windState);
    const gust = .72 + .18 * Math.sin(2 * Math.PI * .055 * t) + .1 * Math.sin(2 * Math.PI * .021 * t + 1.7);
    const wind = windState * .12 * gust;
    left[i] = wind;
    right[i] = wind * .94 + random() * .002;
  }
  const start = Number(campaign.campaign.start_time || 1), end = Number(campaign.campaign.end_time || 210);
  (campaign.visual_cues || []).forEach((cue, cueIndex) => {
    const cueStart = Math.max(0, (Number(cue.start) - start) / Math.max(1, end - start) * seconds);
    const offset = Math.floor(cueStart * sampleRate), duration = 1.35, count = Math.min(Math.floor(duration * sampleRate), frames - offset);
    if (count <= 0) return;
    let filtered = 0;
    const intensity = String(cue.id).includes('radar') ? .42 : String(cue.id).includes('airfield') ? .9 : .72;
    const filterAlpha = 1 - Math.exp(-2 * Math.PI * 1450 / sampleRate);
    const pan = (cueIndex % 3 - 1) * .16;
    for (let j = 0; j < count; j++) {
      const t = j / sampleRate, env = Math.exp(-t * 3.25);
      filtered += filterAlpha * (random() - filtered);
      const phase = 2 * Math.PI * (78 * t - 17 * t * t);
      const blast = intensity * (.19 * Math.sin(phase) * Math.exp(-t * 2.6) + .12 * filtered * env);
      const at = offset + j;
      left[at] += blast * (1 - pan);
      right[at] += blast * (1 + pan);
    }
  });
  for (let i = 0, p = 44; i < frames; i++, p += 4) {
    const l = Math.max(-1, Math.min(1, left[i])), r = Math.max(-1, Math.min(1, right[i]));
    wav.writeInt16LE(Math.round(l * 32767), p); wav.writeInt16LE(Math.round(r * 32767), p + 2);
  }
  fs.writeFileSync(filePath, wav);
}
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
  const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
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
    const chunksWritten = await page.evaluate(async ({ durationSeconds }) => {
      const canvas = document.querySelector('#canvas');
      if (!canvas.captureStream || !window.MediaRecorder) throw new Error('Canvas recording is not supported by this Chromium build');
      const stream = canvas.captureStream(0);
      const videoTrack = stream.getVideoTracks()[0];
      return await new Promise((resolve, reject) => {
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8') ? 'video/webm;codecs=vp8' : 'video/webm';
        const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 24000000 });
        recorder.onerror = event => reject(event.error || new Error('MediaRecorder failed'));
        let writeChain = Promise.resolve(), chunks = 0;
        recorder.ondataavailable = event => {
          if (!event.data || !event.data.size) return;
          chunks++;
          writeChain = writeChain.then(() => new Promise((done, fail) => {
            const reader = new FileReader();
            reader.onload = () => window.writeVideoChunk(String(reader.result).slice(String(reader.result).lastIndexOf(',') + 1)).then(done, fail);
            reader.onerror = () => fail(reader.error || new Error('Could not read encoded video chunk'));
            reader.readAsDataURL(event.data);
          }));
        };
        recorder.onstop = async () => {
          try { await writeChain; stream.getTracks().forEach(track => track.stop()); resolve(chunks); }
          catch (error) { reject(error); }
        };
        window.__amosSetAutoCamera(true);
        window.__amosSetTime(1);
        if (videoTrack && videoTrack.requestFrame) videoTrack.requestFrame();
        recorder.start(1000);
        const started = performance.now();
        const frame = now => {
          const p = Math.min(1, (now - started) / (durationSeconds * 1000));
          window.__amosSetTime(1 + 209 * p);
          if (videoTrack && videoTrack.requestFrame) videoTrack.requestFrame();
          if (p < 1) requestAnimationFrame(frame);
          else setTimeout(() => recorder.stop(), 700);
        };
        requestAnimationFrame(frame);
      });
    }, { durationSeconds: duration });
    console.log('Recorded WebM chunks:', chunksWritten, 'bytes:', fs.statSync(tempWebm).size);
    if (chunksWritten < 1 || fs.statSync(tempWebm).size < 4096) throw new Error('Canvas MediaRecorder produced no usable WebM data');
    await page.close();
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }

  writeSoundtrackWav(JSON.parse(fs.readFileSync(campaignPath, 'utf8')), duration, tempWav);
  await new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', ['-y','-i',tempWebm,'-i',tempWav,'-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-r','30','-shortest','-movflags','+faststart',outputPath], { stdio:'inherit' });
    ff.on('error', reject);
    ff.on('close', code => code === 0 ? resolve() : reject(new Error('FFmpeg exited with code ' + code)));
  });
  fs.unlinkSync(tempWebm);
  fs.unlinkSync(tempWav);
  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size < 1024) throw new Error('MP4 output is missing or unexpectedly small');
  const probe = spawnSync('ffprobe', ['-v','error','-show_entries','stream=codec_type,width,height','-of','json',outputPath], { encoding:'utf8' });
  if (probe.status !== 0) throw new Error('ffprobe could not inspect the MP4 output: ' + probe.stderr);
  const streams = JSON.parse(probe.stdout).streams || [];
  if (!streams.some(stream => stream.codec_type === 'video' && stream.width === 3840 && stream.height === 2160))
    throw new Error('MP4 does not contain a 3840×2160 video stream');
  if (!streams.some(stream => stream.codec_type === 'audio'))
    throw new Error('MP4 does not contain the generated ambience/effects audio stream');
  console.log('Rendered 4K campaign documentary with audio:', outputPath);
})().catch(error => {
  console.error(error);
  process.exit(1);
});
