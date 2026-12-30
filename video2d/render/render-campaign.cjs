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
const duration = Math.max(5, Number(process.argv[4] || 660));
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
  const audioCues = Array.isArray(campaign.audio_cues) && campaign.audio_cues.length
    ? campaign.audio_cues
    : (campaign.visual_cues || []).map((cue, index) => ({ id: cue.id, time: cue.start, cue: 'impact', authority: cue.authority, index }));
  audioCues.forEach((cue, cueIndex) => {
    const cueTime = Number(cue.time ?? cue.start);
    const cueStart = Math.max(0, (cueTime - start) / Math.max(1, end - start) * seconds);
    const offset = Math.floor(cueStart * sampleRate);
    const type = cue.cue || 'impact';
    const duration = type === 'air' ? 2.1 : type === 'naval' ? 2.6 : type === 'artillery' ? 2.4 : 1.45;
    const count = Math.min(Math.floor(duration * sampleRate), frames - offset);
    if (count <= 0) return;
    let low = 0, high = 0;
    const lowAlpha = 1 - Math.exp(-2 * Math.PI * (type === 'naval' ? 190 : 115) / sampleRate);
    const highAlpha = 1 - Math.exp(-2 * Math.PI * (type === 'air' ? 2400 : 1250) / sampleRate);
    const pan = (cueIndex % 5 - 2) * .11;
    for (let j = 0; j < count; j++) {
      const t = j / sampleRate;
      const noise = random();
      low += lowAlpha * (noise - low);
      high += highAlpha * (noise - high);
      let sound = 0;
      if (type === 'air') {
        const swell = Math.sin(Math.PI * Math.min(1, t / duration));
        sound = .075 * high * swell + .018 * Math.sin(2 * Math.PI * (520 + 210 * t) * t) * Math.exp(-t * 1.4);
      } else if (type === 'artillery') {
        const env = Math.exp(-t * 1.8);
        const thump = .22 * Math.sin(2 * Math.PI * (54 * t - 3.2 * t * t)) * env;
        const crack = .09 * high * Math.exp(-t * 5.5);
        const tail = .055 * Math.sin(2 * Math.PI * 39 * Math.max(0, t - .42)) * Math.exp(-Math.max(0, t - .42) * 1.7);
        sound = thump + crack + tail;
      } else if (type === 'naval') {
        const env = Math.exp(-t * 1.35);
        sound = .17 * Math.sin(2 * Math.PI * 43 * t) * env + .065 * Math.sin(2 * Math.PI * 137 * t) * Math.exp(-t * 2.2) + .035 * low * env;
      } else {
        const env = Math.exp(-t * 3.1);
        const phase = 2 * Math.PI * (78 * t - 17 * t * t);
        sound = .19 * Math.sin(phase) * Math.exp(-t * 2.6) + .12 * high * env;
      }
      const at = offset + j;
      left[at] += sound * (1 - pan);
      right[at] += sound * (1 + pan);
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
  // On Windows, use the real desktop Chromium by default so GPU acceleration is available.
  // CI/Linux remains headless. AMOS_RENDER_HEADLESS=1/0 explicitly overrides this choice.
  const headless = process.env.AMOS_RENDER_HEADLESS === '1' ? true
    : process.env.AMOS_RENDER_HEADLESS === '0' ? false
    : process.platform !== 'win32';
  console.log('Chromium mode:', headless ? 'headless (software GPU may be used)' : 'headed desktop (hardware acceleration available when enabled by the driver)');
  const browser = await chromium.launch({ headless, args: ['--autoplay-policy=no-user-gesture-required'] });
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

    const capture = await page.evaluate(async ({ durationSeconds, fps }) => {
      const canvas = document.querySelector('#canvas');
      if (!canvas.captureStream || !window.MediaRecorder) throw new Error('Canvas recording is not supported by this Chromium build');
      // Let Chromium's capture clock produce a native 30 fps track. Manual
      // requestFrame() plus setTimeout() caused irregular WebM timestamps and
      // thousands of CFR duplicates during the 60-second hardware test.
      const stream = canvas.captureStream(fps);
      const frameCount = Math.max(2, Math.round(durationSeconds * fps));
      const frameIntervalMs = 1000 / fps;
      const recordingDone = new Promise((resolve, reject) => {
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8') ? 'video/webm;codecs=vp8' : 'video/webm';
        const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 32000000 });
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
        window.__amosStopRecording = () => { if (recorder.state !== 'inactive') recorder.stop(); };
        recorder.start(1000);
      });
      let nextFrameAt = performance.now();
      for (let frame = 0; frame < frameCount; frame++) {
        const filmProgress = frame / (frameCount - 1);
        const outroHoldSeconds = Math.min(15, durationSeconds * 0.03);
        const storyProgress = Math.min(1, filmProgress * durationSeconds / Math.max(1, durationSeconds - outroHoldSeconds));
        const frameStartedAt = performance.now();
        window.__amosSetTime(1 + 209 * storyProgress);
        // Give Chromium a paint opportunity before the next deterministic state.
        await new Promise(resolve => requestAnimationFrame(() => resolve()));
        nextFrameAt += frameIntervalMs;
        const waitMs = nextFrameAt - performance.now();
        if (waitMs > 0) await new Promise(resolve => setTimeout(resolve, waitMs));
        else nextFrameAt = performance.now();
        if (frame === 0 && performance.now() - frameStartedAt > frameIntervalMs * 2)
          console.warn('Initial canvas render exceeded two frame intervals.');
      }
      await new Promise(resolve => setTimeout(resolve, 250));
      window.__amosStopRecording();
      const chunks = await recordingDone;
      return { chunks, frameCount, fps };
    }, { durationSeconds: duration, fps: 30 });
    console.log('Captured deterministic frames:', capture.frameCount, 'at', capture.fps, 'fps; WebM chunks:', capture.chunks, 'bytes:', fs.statSync(tempWebm).size);
    const sourceProbe = spawnSync('ffprobe', ['-v','error','-count_frames','-show_entries','stream=codec_type,avg_frame_rate,r_frame_rate,nb_read_frames,duration','-of','json',tempWebm], { encoding:'utf8' });
    if (sourceProbe.status !== 0) throw new Error('ffprobe could not inspect captured WebM: ' + sourceProbe.stderr);
    const sourceStreams = JSON.parse(sourceProbe.stdout).streams || [];
    const sourceVideo = sourceStreams.find(stream => stream.codec_type === 'video');
    if (!sourceVideo) throw new Error('Captured WebM has no video stream');
    console.log('Captured WebM timing:', JSON.stringify({ avgFrameRate: sourceVideo.avg_frame_rate, nominalFrameRate: sourceVideo.r_frame_rate, frames: sourceVideo.nb_read_frames, duration: sourceVideo.duration }));
    if (capture.frameCount !== Math.round(duration * 30) || capture.chunks < 1 || fs.statSync(tempWebm).size < 4096)
      throw new Error('Canvas recording did not produce the expected fixed-rate frame sequence');
    await page.close();
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }

  writeSoundtrackWav(JSON.parse(fs.readFileSync(campaignPath, 'utf8')), duration, tempWav);
  // Prefer AMD AMF on Windows only after a real short encode succeeds; otherwise fall back safely.
  const amfArgs = ['-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=1280x720:rate=30','-frames:v','30','-an','-c:v','h264_amf','-quality','quality','-rc','cqp','-qp_i','18','-qp_p','20','-f','null', process.platform === 'win32' ? 'NUL' : '/dev/null'];
  const amfProbe = process.platform === 'win32'
    ? spawnSync('ffmpeg', amfArgs, { encoding:'utf8', windowsHide:true, timeout:45000 })
    : { status: 1, error: null, stderr: 'AMF is only selected automatically on Windows.' };
  const useAmf = process.platform === 'win32' && amfProbe.status === 0 && !amfProbe.error;
  const videoEncoderArgs = useAmf
    ? ['-c:v','h264_amf','-quality','quality','-rc','cqp','-qp_i','18','-qp_p','20','-pix_fmt','yuv420p']
    : ['-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p'];
  console.log('Final video encoder:', useAmf ? 'AMD AMF H.264 (validated)' : 'libx264 software fallback');
  if (process.platform === 'win32' && !useAmf) console.log('AMF probe did not pass; using libx264 fallback:', (amfProbe.stderr || amfProbe.error?.message || 'unknown AMF error').slice(-1200));
  const encode = args => new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', args, { stdio:'inherit' });
    ff.on('error', reject);
    ff.on('close', code => code === 0 ? resolve() : reject(new Error('FFmpeg exited with code ' + code)));
  });
  const commonArgs = ['-y','-i',tempWebm,'-i',tempWav,'-map','0:v:0','-map','1:a:0'];
  const finishArgs = ['-c:a','aac','-b:a','192k','-r','30','-fps_mode','cfr','-shortest','-movflags','+faststart',outputPath];
  try {
    await encode([...commonArgs,...videoEncoderArgs,...finishArgs]);
  } catch (error) {
    if (!useAmf) throw error;
    console.error('AMD AMF final encode failed; retrying with libx264:', error.message);
    await encode([...commonArgs,'-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p',...finishArgs]);
    console.log('Fallback encoder: libx264 software');
  }
  fs.unlinkSync(tempWebm);
  fs.unlinkSync(tempWav);
  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size < 1024) throw new Error('MP4 output is missing or unexpectedly small');
  const probe = spawnSync('ffprobe', ['-v','error','-count_frames','-show_entries','stream=codec_type,width,height,avg_frame_rate,nb_read_frames,duration','-of','json',outputPath], { encoding:'utf8' });
  if (probe.status !== 0) throw new Error('ffprobe could not inspect the MP4 output: ' + probe.stderr);
  const streams = JSON.parse(probe.stdout).streams || [];
  const video = streams.find(stream => stream.codec_type === 'video' && stream.width === 3840 && stream.height === 2160);
  if (!video) throw new Error('MP4 does not contain a 3840×2160 video stream');
  const [rateNumerator, rateDenominator] = String(video.avg_frame_rate || '0/1').split('/').map(Number);
  const actualFps = rateDenominator ? rateNumerator / rateDenominator : 0;
  if (Math.abs(actualFps - 30) > 0.1) throw new Error('MP4 is not constant 30 fps: ' + video.avg_frame_rate);
  const expectedFrames = Math.round(duration * 30);
  const actualFrames = Number(video.nb_read_frames || 0);
  if (actualFrames < expectedFrames - 1) throw new Error('MP4 is missing captured frames: expected ' + expectedFrames + ', got ' + actualFrames);
  if (!streams.some(stream => stream.codec_type === 'audio'))
    throw new Error('MP4 does not contain the generated ambience/effects audio stream');
  console.log('Rendered 4K campaign documentary with audio:', outputPath);
})().catch(error => {
  console.error(error);
  process.exit(1);
});
