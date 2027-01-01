#!/usr/bin/env node
'use strict';

// Usage: node video2d/render/render-campaign.cjs campaign.json output.mp4 [duration-seconds]
// Optional: AMOS_RENDER_FACILITY_SAMPLE=ammo schedules only that facility's source-backed interval.
// Requires: npm install playwright, and FFmpeg available on PATH.
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn, spawnSync } = require('child_process');
const { chromium } = require('playwright');

const campaignPath = path.resolve(process.argv[2] || '');
const outputPath = path.resolve(process.argv[3] || 'amos-documentary.mp4');
const duration = Math.max(5, Number(process.argv[4] || 900));
if (!process.argv[2] || !fs.existsSync(campaignPath)) {
  console.error('Usage: node video2d/render/render-campaign.cjs campaign.json output.mp4 [duration-seconds]');
  process.exit(2);
}
const campaignData = JSON.parse(fs.readFileSync(campaignPath, 'utf8'));
const root = path.resolve(__dirname, '../..');
const tempFrames = outputPath.replace(/\.mp4$/i, '') + '.source.mjpeg';
const tempWav = outputPath.replace(/\.mp4$/i, '') + '.soundtrack.wav';
function writeSoundtrackWav(campaign, seconds, filePath, presentationSchedule = null) {
  // Stream PCM in one-second chunks. A 15-minute stereo 48 kHz WAV is ~173 MB;
  // never allocate the entire soundtrack or its Float32 working buffers at once.
  const sampleRate = 48000, channels = 2, chunkFrames = sampleRate;
  const totalFrames = Math.ceil(seconds * sampleRate);
  const pcmBytes = totalFrames * channels * 2;
  if (pcmBytes + 36 > 0xffffffff) throw new Error('Soundtrack exceeds the WAV RIFF size limit.');
  const header = Buffer.alloc(44);
  header.write('RIFF', 0); header.writeUInt32LE(36 + pcmBytes, 4); header.write('WAVE', 8);
  header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22); header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * channels * 2, 28); header.writeUInt16LE(channels * 2, 32);
  header.writeUInt16LE(16, 34); header.write('data', 36); header.writeUInt32LE(pcmBytes, 40);

  const start = Number(campaign.campaign.start_time || 1), end = Number(campaign.campaign.end_time || 210);
  const audioCues = Array.isArray(campaign.audio_cues) && campaign.audio_cues.length
    ? campaign.audio_cues
    : (campaign.visual_cues || []).map((cue, index) => ({ id: cue.id, time: cue.start, cue: 'impact', authority: cue.authority, index }));
  const fallbackAudioProfiles = {
    air: { start_frequency: 240, end_frequency: 95, duration: .28, peak_gain: .018, waveform: 'triangle', filter_frequency: 850, noise: false },
    naval: { start_frequency: 150, end_frequency: 65, duration: .34, peak_gain: .025, waveform: 'sawtooth', filter_frequency: 420, noise: true },
    impact: { start_frequency: 105, end_frequency: 42, duration: .42, peak_gain: .055, waveform: 'sine', filter_frequency: 420, noise: true },
    artillery: { start_frequency: 78, end_frequency: 31, duration: .62, peak_gain: .07, waveform: 'sawtooth', filter_frequency: 420, noise: true }
  };
  const audioProfiles = new Map((campaign.audio_profiles || []).map(profile => [profile.cue, profile]));
  const cues = audioCues.map((cue, cueIndex) => {
    const cueTime = Number(cue.time ?? cue.start);
    const activeStoryDuration = Math.max(.001, Number(presentationSchedule?.activeStoryDuration) || seconds);
    const extraBeforeCue = (presentationSchedule?.groups || []).filter(group => Number(group.time) < cueTime)
      .reduce((sum, group) => sum + Number(group.duration || 0), 0);
    const cueStart = Math.max(0, (cueTime - start) / Math.max(1, end - start) * activeStoryDuration + extraBeforeCue);
    const type = cue.cue || 'impact';
    const profile = audioProfiles.get(type) || fallbackAudioProfiles[type] || fallbackAudioProfiles.impact;
    return {
      offset: Math.floor(cueStart * sampleRate),
      duration: Number(profile.duration),
      type, cueIndex, profile,
      filterState: 0,
      filterAlpha: 1 - Math.exp(-2 * Math.PI * Number(profile.filter_frequency) / sampleRate),
      pan: 0
    };
  }).filter(cue => cue.offset < totalFrames);

  let windState = 0, seed = 0x6d2b79f5;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
  const alpha = 1 - Math.exp(-2 * Math.PI * 260 / sampleRate);
  const fd = fs.openSync(filePath, 'w');
  try {
    fs.writeSync(fd, header);
    for (let base = 0; base < totalFrames; base += chunkFrames) {
      const count = Math.min(chunkFrames, totalFrames - base);
      const left = new Float32Array(count), right = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const absolute = base + i, t = absolute / sampleRate, white = random();
        windState += alpha * (white - windState);
        const gust = .72 + .18 * Math.sin(2 * Math.PI * .055 * t) + .1 * Math.sin(2 * Math.PI * .021 * t + 1.7);
        const wind = windState * .12 * gust;
        left[i] = wind; right[i] = wind * .94 + random() * .002;
      }
      const chunkEnd = base + count;
      for (const cue of cues) {
        const cueEnd = cue.offset + Math.floor(cue.duration * sampleRate);
        const overlapStart = Math.max(base, cue.offset), overlapEnd = Math.min(chunkEnd, cueEnd);
        if (overlapStart >= overlapEnd) continue;
        for (let absolute = overlapStart; absolute < overlapEnd; absolute++) {
          const i = absolute - base, t = (absolute - cue.offset) / sampleRate;
          // Deterministic noise mirrors the source WebAudio noise oscillator without Math.random().
          let hash = (Math.imul(absolute + 1, 0x45d9f3b) ^ Math.imul(cue.cueIndex + 17, 0x27d4eb2d)) >>> 0;
          hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b) >>> 0;
          const noise = ((hash ^ (hash >>> 16)) >>> 0) / 2147483648 - 1;
          const profile = cue.profile, progress = Math.min(1, t / cue.duration);
          const ratio = Number(profile.end_frequency) / Number(profile.start_frequency);
          const cycles = Math.abs(Math.log(ratio)) > 1e-8
            ? Number(profile.start_frequency) * cue.duration * (Math.pow(ratio, progress) - 1) / Math.log(ratio)
            : Number(profile.start_frequency) * t;
          const phase = 2 * Math.PI * cycles, sine = Math.sin(phase);
          let oscillator = sine;
          if (profile.waveform === 'triangle') oscillator = 2 / Math.PI * Math.asin(sine);
          else if (profile.waveform === 'sawtooth') oscillator = 2 * (cycles - Math.floor(cycles + .5));
          const sourceSignal = oscillator + (profile.noise ? noise : 0);
          cue.filterState += cue.filterAlpha * (sourceSignal - cue.filterState);
          const peak = Number(profile.peak_gain), floor = .0001, attack = .035;
          const envelope = t < attack
            ? floor * Math.pow(peak / floor, Math.max(0, t / attack))
            : peak * Math.pow(floor / peak, Math.max(0, (t - attack) / Math.max(.001, cue.duration - attack)));
          const sound = cue.filterState * envelope;
          left[i] += sound * (1 - cue.pan);
          right[i] += sound * (1 + cue.pan);
        }
      }
      const pcm = Buffer.allocUnsafe(count * 4);
      for (let i = 0, p = 0; i < count; i++, p += 4) {
        const l = Math.max(-1, Math.min(1, left[i])), r = Math.max(-1, Math.min(1, right[i]));
        pcm.writeInt16LE(Math.round(l * 32767), p); pcm.writeInt16LE(Math.round(r * 32767), p + 2);
      }
      fs.writeSync(fd, pcm);
    }
  } finally {
    fs.closeSync(fd);
  }
}
function srtTimestamp(seconds) {
  const totalMs = Math.max(0, Math.round(Number(seconds || 0) * 1000));
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const millis = totalMs % 1000;
  return [hours, minutes, secs].map(v => String(v).padStart(2, '0')).join(':') + ',' + String(millis).padStart(3, '0');
}
function wrapSubtitleText(value, limit = 28) {
  const chars = Array.from(String(value || '').replace(/\s+/g, ' ').trim());
  const lines = [];
  for (let i = 0; i < chars.length; i += limit) lines.push(chars.slice(i, i + limit).join(''));
  return lines.join('\n');
}
function loadOptionalMusicTrack(filePath, runtimeSeconds) {
  if (!filePath) return null;
  const absolute = path.resolve(filePath);
  if (!fs.existsSync(absolute)) throw new Error('AMOS_MUSIC_TRACK file does not exist: ' + absolute);
  const probe = spawnSync('ffprobe', ['-v','error','-select_streams','a:0','-show_entries','stream=codec_type,sample_rate,channels','-of','json',absolute], { encoding:'utf8' });
  if (probe.status !== 0 || !JSON.parse(probe.stdout || '{"streams":[]}').streams?.length)
    throw new Error('AMOS_MUSIC_TRACK has no readable audio stream: ' + absolute);
  const gainDb = Number(process.env.AMOS_MUSIC_GAIN_DB ?? -24);
  const fadeIn = Number(process.env.AMOS_MUSIC_FADE_IN_SECONDS ?? 3);
  const fadeOut = Number(process.env.AMOS_MUSIC_FADE_OUT_SECONDS ?? 5);
  if (!Number.isFinite(gainDb) || gainDb < -48 || gainDb > 0)
    throw new Error('AMOS_MUSIC_GAIN_DB must be between -48 and 0 dB.');
  if (![fadeIn, fadeOut].every(value => Number.isFinite(value) && value >= 0 && value <= 30))
    throw new Error('AMOS_MUSIC fade durations must be between 0 and 30 seconds.');
  return { file:absolute, file_name:path.basename(absolute), gain_db:gainDb,
    fade_in_seconds:Math.min(fadeIn,runtimeSeconds), fade_out_seconds:Math.min(fadeOut,runtimeSeconds),
    runtime_seconds:runtimeSeconds, looped_to_runtime:true };
}
function loadNarrationAudioTracks(manifestPath, segments) {
  if (!manifestPath) return { tracks: [], manifest: null };
  const absoluteManifest = path.resolve(manifestPath);
  if (!fs.existsSync(absoluteManifest)) throw new Error('Narration audio manifest does not exist: ' + absoluteManifest);
  const manifest = JSON.parse(fs.readFileSync(absoluteManifest, 'utf8'));
  if (manifest.schema_version !== 'amos.narration-audio.v1' || !Array.isArray(manifest.tracks))
    throw new Error('Narration audio manifest must use schema amos.narration-audio.v1 and contain a tracks array.');
  const seen = new Set();
  const tracks = manifest.tracks.map((entry, index) => {
    const segment = segments.find(item => item.id === entry.segment_id);
    if (!segment) throw new Error('Narration audio track ' + index + ' references an unknown segment_id: ' + entry.segment_id);
    if (seen.has(segment.id)) throw new Error('Only one narration audio file may be assigned to segment: ' + segment.id);
    seen.add(segment.id);
    if (typeof entry.file !== 'string' || !entry.file.trim()) throw new Error('Narration audio track ' + index + ' is missing file.');
    const file = path.resolve(path.dirname(absoluteManifest), entry.file);
    if (!fs.existsSync(file)) throw new Error('Narration audio file is missing for segment ' + segment.id + ': ' + file);
    const probe = spawnSync('ffprobe', ['-v','error','-select_streams','a:0','-show_entries','stream=codec_type,sample_rate,channels','-of','json',file], { encoding:'utf8' });
    if (probe.status !== 0 || !JSON.parse(probe.stdout || '{"streams":[]}').streams?.length)
      throw new Error('Narration audio file has no readable audio stream: ' + file);
    const gainDb = Number(entry.gain_db ?? 0);
    const fadeInMs = Number(entry.fade_in_ms ?? 80);
    const fadeOutMs = Number(entry.fade_out_ms ?? 120);
    if (!Number.isFinite(gainDb) || gainDb < -36 || gainDb > 12) throw new Error('Narration gain_db must be between -36 and +12 dB: ' + segment.id);
    if (![fadeInMs, fadeOutMs].every(value => Number.isFinite(value) && value >= 0 && value <= 5000))
      throw new Error('Narration fade values must be between 0 and 5000 ms: ' + segment.id);
    const segmentDuration = Number((segment.presentation_end - segment.presentation_start).toFixed(6));
    return { segment_id: segment.id, file, file_name: path.basename(file),
      presentation_start: segment.presentation_start, duration: segmentDuration,
      gain_db: gainDb, fade_in_ms: Math.min(fadeInMs, segmentDuration * 500),
      fade_out_ms: Math.min(fadeOutMs, segmentDuration * 500),
      sample_rate: Number(probe.stdout.match(/"sample_rate"\s*:\s*"?(\d+)/)?.[1] || 0) || null };
  });
  return { tracks, manifest: { schema_version: manifest.schema_version, track_count: tracks.length } };
}
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.json':'application/json' };
let presentationDuration=duration,activeStoryDuration=duration,sequenceGroups=[];
let narrationAudio={ tracks:[], manifest:null },musicTrack=null,subtitlePath='',narrationAudioAuditPath='',narrationAudioAudit=null;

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
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    await page.goto('http://127.0.0.1:' + server.address().port + '/video2d/index.html?render=1', { waitUntil: 'load' });
    await page.locator('#fileInput').setInputFiles(campaignPath);
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('已载入'));
    await page.waitForFunction(() => window.__terrainImage?.complete && window.__terrainImage.naturalWidth === 1200);
    const sampleFacility = String(process.env.AMOS_RENDER_FACILITY_SAMPLE || '').trim();
    const strategicOnlySample = process.env.AMOS_RENDER_STRATEGIC_ONLY === '1';
    if (strategicOnlySample) {
      if (sampleFacility) throw new Error('Strategic-only sample mode cannot be combined with a targeted facility cutaway.');
      const modeResult = await page.evaluate(() => window.__amosSetRenderSampleMode('strategic_only'));
      if (!modeResult?.ok) throw new Error('Could not enable strategic-only short sample mode: ' + JSON.stringify(modeResult));
      console.log('Short sample mode: strategic campaign timeline only; facility cutaway inserts disabled.');
    }
    if (sampleFacility) {
      const sampleResult = await page.evaluate(id => window.__amosSetFacilitySample(id), sampleFacility);
      if (!sampleResult?.ok) throw new Error('No source-backed facility engagement is available for sample: ' + sampleFacility + ' (' + sampleResult?.reason + ')');
      console.log('Targeted facility sample:', sampleFacility, '| scheduled groups:', sampleResult.groups);
    }
    const tacticalPage = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
    tacticalPage.on('pageerror', error => console.error('AMOS tactical-scene browser error:', error.message));
    await tacticalPage.goto('http://127.0.0.1:' + server.address().port + '/AMOS_Frozen_Bastion.html', { waitUntil: 'load' });
    await tacticalPage.waitForFunction(() => typeof window.__amosRenderLocalTacticalScene === 'function');
    const info = await page.evaluate(() => window.__amosRenderInfo());
    if (info.width !== 3840 || info.height !== 2160) throw new Error('Expected 4K canvas, got ' + info.width + 'x' + info.height);

    // Capture each completed 4K canvas image as an explicit JPEG frame.
    // FFmpeg assigns exact CFR timestamps; MediaRecorder/WebM timing is bypassed.
    const outroHoldSeconds = Math.min(15, duration * 0.03);
    // The requested duration is the final MP4 duration, including facility cutaways
    // and the closing hold. Reserve the cutaway time inside the 15-minute budget.
    const initialStoryDuration = Math.max(1, duration - outroHoldSeconds);
    const initialGroups = await page.evaluate(active => window.__amosGetPresentationSchedule(active), initialStoryDuration);
    const reservedEventSeconds = initialGroups.reduce((sum, group) => sum + Number(group.duration || 0), 0);
    activeStoryDuration = Math.max(1, duration - outroHoldSeconds - reservedEventSeconds);
    sequenceGroups = await page.evaluate(active => window.__amosGetPresentationSchedule(active), activeStoryDuration);
    const sourceStart = Number(campaignData.campaign.start_time || 1);
    const sourceEnd = Number(campaignData.campaign.end_time || 210);
    const narrationSource = await page.evaluate(() => window.__amosGetNarrationTimeline());
    const sourceToPresentation = sourceTime => {
      const sourceProgress = (Number(sourceTime) - sourceStart) / Math.max(1, sourceEnd - sourceStart);
      const base = sourceProgress * activeStoryDuration;
      const inserted = sequenceGroups.filter(group => Number(group.time) < Number(sourceTime))
        .reduce((sum, group) => sum + Number(group.duration || 0), 0);
      return Math.max(0, Math.min(duration, base + inserted));
    };
    const narrationSegments = narrationSource.map(segment => ({
      ...segment,
      presentation_start: Number(sourceToPresentation(segment.source_start).toFixed(6)),
      presentation_end: Number(sourceToPresentation(segment.source_end).toFixed(6))
    })).filter(segment => segment.presentation_end > segment.presentation_start);
    const closingStory = await page.evaluate(time => window.__amosNarrationAt(time), sourceEnd);
    const closingStart = sourceToPresentation(sourceEnd);
    if (closingStory?.text && closingStory?.source_ref && duration > closingStart) {
      narrationSegments.push({
        id: String(closingStory.id || 'campaign-epilogue'),
        kind: 'final',
        title: String(closingStory.title || campaignData.campaign.title),
        label: String(closingStory.label || '战役总结'),
        text: String(closingStory.text),
        source_start: sourceEnd,
        source_end: sourceEnd,
        presentation_start: Number(closingStart.toFixed(6)),
        presentation_end: Number(duration.toFixed(6)),
        chapter_id: closingStory.chapterId || null,
        operation_id: closingStory.operationId || null,
        field: closingStory.field || null,
        authority: closingStory.authority || 'amos_chapter_record',
        source_ref: closingStory.source_ref,
        source_refs: [closingStory.source_ref]
      });
    }
    const narrationAudioInput = process.env.AMOS_NARRATION_AUDIO_MANIFEST || '';
    narrationAudio = loadNarrationAudioTracks(narrationAudioInput, narrationSegments);
    musicTrack = loadOptionalMusicTrack(process.env.AMOS_MUSIC_TRACK || '', duration);
    narrationAudioAuditPath = outputPath.replace(/\.mp4$/i, '') + '.audio-mix.json';
    narrationAudioAudit = {
      schema_version: 'amos.audio-mix-audit.v1',
      status: narrationAudio.tracks.length
        ? (musicTrack ? 'voice_and_music_attached' : 'voice_tracks_attached')
        : (musicTrack ? 'music_and_ambience_only' : 'ambience_and_effects_only'),
      voice_tracks: narrationAudio.tracks.map(track => ({ ...track, file: undefined })),
      voice_track_count: narrationAudio.tracks.length,
      music_track: musicTrack ? {
        file_name: musicTrack.file_name, gain_db: musicTrack.gain_db,
        fade_in_seconds: musicTrack.fade_in_seconds, fade_out_seconds: musicTrack.fade_out_seconds,
        looped_to_runtime: musicTrack.looped_to_runtime, runtime_seconds: musicTrack.runtime_seconds
      } : { status: 'not_attached' },
      mix_inputs: ['generated_ambience_and_battle_effects',
        ...(narrationAudio.tracks.length ? ['source_aligned_voice_recordings'] : []),
        ...(musicTrack ? ['optional_background_music'] : [])],
      soundtrack: 'generated_48khz_stereo_pcm',
      mix_sample_rate: 48000,
      peak_limiter: '0.95'
    };
    fs.writeFileSync(narrationAudioAuditPath, JSON.stringify(narrationAudioAudit, null, 2), 'utf8');
    const narrationManifestPath = outputPath.replace(/\.mp4$/i, '') + '.narration.json';
    subtitlePath = outputPath.replace(/\.mp4$/i, '') + '.srt';
    const narrationManifest = {
      schema_version: 'amos.narration-timeline.v1',
      campaign_id: campaignData.campaign.id,
      campaign_title: campaignData.campaign.title,
      source_time_unit: 'campaign_day',
      runtime_seconds: duration,
      active_story_seconds: activeStoryDuration,
      inserted_facility_seconds: sequenceGroups.reduce((sum, group) => sum + Number(group.duration || 0), 0),
      narration_status: narrationAudio.tracks.length ? 'voice_recording_attached' : 'text_timeline_ready_voice_recording_not_yet_attached',
      voice_track_count: narrationAudio.tracks.length,
      subtitle_status: 'sidecar_generated_from_same_source_timeline',
      segments: narrationSegments
    };
    fs.writeFileSync(narrationManifestPath, JSON.stringify(narrationManifest, null, 2), 'utf8');
    const subtitleText = narrationSegments.map((segment, index) =>
      String(index + 1) + '\n' + srtTimestamp(segment.presentation_start) + ' --> ' +
      srtTimestamp(segment.presentation_end) + '\n' + wrapSubtitleText(segment.text) + '\\n'
    ).join('\n');
    fs.writeFileSync(subtitlePath, subtitleText, 'utf8');
    console.log('Prepared source-backed narration/subtitle timeline:', narrationSegments.length,
      'segments | chapter:', narrationSegments.filter(s => s.kind === 'chapter').length,
      '| operation:', narrationSegments.filter(s => s.kind === 'operation').length,
      '| SRT:', subtitlePath);
    const scheduledEventSeconds = sequenceGroups.reduce((sum, group) => sum + Number(group.duration || 0), 0);
    presentationDuration = activeStoryDuration + scheduledEventSeconds + outroHoldSeconds;
    if (Math.abs(presentationDuration - duration) > 0.05)
      throw new Error('Facility event inserts do not fit the requested final runtime: requested ' +
        duration.toFixed(2) + 's, scheduled ' + presentationDuration.toFixed(2) + 's.');
    const frameCount = Math.max(2, Math.round(presentationDuration * 30));
    console.log('Synchronized facility event groups:', sequenceGroups.length,
      '| added event presentation time:', (presentationDuration - activeStoryDuration).toFixed(2), 'seconds');
    const frameStream = fs.createWriteStream(tempFrames, { flags: 'w' });
    const waitForDrain = () => new Promise((resolve, reject) => {
      frameStream.once('drain', resolve);
      frameStream.once('error', reject);
    });
    const waitForPaint = () => page.evaluate(() => new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))));
    let localSceneActive = false;
    const frameAudit = { schema_version: 'amos.frame-audit.v1', fps: 30, frames_total: frameCount,
      sample_facility: sampleFacility || null,
      frames_captured: 0, local_scene_frames: 0, native_local_scene_frames: 0,
      local_tactical_unit_frames: 0, local_tactical_units: 0,
      local_tactical_effect_frames: 0, local_tactical_effects: 0,
      local_tactical_route_frames: 0, local_tactical_routes: 0,
      local_facility_structure_frames: 0, local_facility_structures: 0,
      local_tactical_geometry_frames: 0, local_tactical_primitives: 0,
      operational_asset_frames: 0, operational_assets: {},
      aftermath_frames: 0, aftermath_states: {}, damage_events: {},
      defense_site_count: 0, front_region_count: 0, defense_line_count: (campaignData.defenses || []).length,
      defense_line_frames: 0, active_defense_lines: {}, defense_line_kinds: {},
      obstacle_frames: 0, trench_frames: 0, active_obstacles: {}, active_trenches: {},
      support_frames: 0, combat_zone_frames: 0, encirclement_frames: 0, strategic_combat_timeline_frames: 0, strategic_combat_timeline_expected: (campaignData.strategic_combat_timeline || []).length, strategic_combat_timeline_unseen: [],
      support_activities: {}, combat_zones: {}, encirclement_lines: {}, combat_phases: {}, strategic_combat_timeline: {},
      unit_milestone_frames: 0, unit_milestones: {},
      facility_milestone_frames: 0, facility_milestones: {},
      simulation_event_frames: 0,
      simulation_event_expected: (campaignData.simulation_event_timeline || []).length,
      simulation_event_unseen: [], simulation_events: {},
      camera_director_frames: 0, camera_director_event_shots: {}, camera_director_chapter_shots: {},
      camera_director_selected_event_expected: 0, camera_director_selected_event_seen: 0,
      camera_director_selected_event_unseen: [],
      narration_segments_expected: narrationSegments.length, narration_segments_seen: {}, narration_segments_unseen: [],
      source_map_layer_frames: 0, source_map_layers: {}, terrain_labels: {},
      facilities: {}, samples: [] };
    for (let frame = 0; frame < frameCount; frame++) {
      const filmProgress = frame / (frameCount - 1);
      const presentationTime = filmProgress * presentationDuration;
      await page.evaluate(({ time, activeDuration }) =>
        window.__amosSetPresentationTime(time, activeDuration),
        { time: presentationTime, activeDuration: activeStoryDuration });
      const frameState = await page.evaluate(() => ({
        activeScene: window.__amosGetActiveFacilityScene(),
        campaignTime: window.__amosCurrentTime(),
        operationalAssets: window.__amosOperationalAssetProbe(window.__amosCurrentTime()),
        aftermath: window.__amosAftermathProbe(window.__amosCurrentTime()),
        defensiveWorks: window.__amosDefensiveWorksProbe(window.__amosCurrentTime()),
        combatSupport: window.__amosCombatSupportProbe(window.__amosCurrentTime()),
        unitMilestones: window.__amosUnitMilestoneProbe(window.__amosCurrentTime()),
        facilityMilestones: window.__amosFacilityMilestoneProbe(window.__amosCurrentTime()),
        simulationEvents: window.__amosSimulationEventProbe(window.__amosCurrentTime()),
        cameraShot: window.__amosShotAtProbe(window.__amosCurrentTime()),
        narration: window.__amosNarrationAt(window.__amosCurrentTime()),
        sourceMapLayers: window.__amosSourceMapLayerProbe(window.__amosCurrentTime())
      }));
      const activeScene = frameState.activeScene;
      let originalSvgUsed = false;
      let nativeLocalSceneUsed = false;
      let localTacticalUnitCount = 0;
      let localTacticalStructureCount = 0;
      let localTacticalEffectCount = 0;
      let localTacticalRouteCount = 0;
      let localFacilityStructureCount = 0;
      let localTacticalPrimitiveCount = 0;
      if (activeScene) {
        const localPhase = activeScene.scene === 'generic' ? 'exterior' : activeScene.phase === 'interior' || (activeScene.phase === 'status' && activeScene.breach) ? 'interior' : 'exterior';
        const sourceScene = await tacticalPage.evaluate(args =>
          window.__amosRenderLocalTacticalScene({ ...args, phase: args.localPhase }),
          { scene: activeScene.scene, facilityId: activeScene.facilityId, localPhase,
            time: activeScene.time, breach: activeScene.breach });
        if (!sourceScene?.model) throw new Error('AMOS local tactical data model could not be exported: ' + activeScene.scene);
        localTacticalUnitCount = Array.isArray(sourceScene.model.units) ? sourceScene.model.units.length : 0;
        localTacticalStructureCount = Array.isArray(sourceScene.model.structures) ? sourceScene.model.structures.length : 0;
        localTacticalEffectCount = Array.isArray(sourceScene.model.effects) ? sourceScene.model.effects.length : 0;
        localTacticalRouteCount = Array.isArray(sourceScene.model.routes) ? sourceScene.model.routes.length : 0;
        localFacilityStructureCount = Array.isArray(sourceScene.model.facility_structures) ? sourceScene.model.facility_structures.length : 0;
        localTacticalPrimitiveCount = Array.isArray(sourceScene.model.primitives) ? sourceScene.model.primitives.length : 0;
        const accepted = await page.evaluate(model => window.__amosSetLocalTacticalModel(model), sourceScene.model);
        if (!accepted) throw new Error('Documentary workbench rejected the structured AMOS tactical model: ' + activeScene.scene);
        const facilityKey = String(activeScene.facilityId || activeScene.scene);
        const facilityAudit = frameAudit.facilities[facilityKey] || (frameAudit.facilities[facilityKey] = {
          scene: activeScene.scene, facility_id: activeScene.facilityId || null, frames: 0, phases: {},
          first_source_time: Number(activeScene.time), last_source_time: Number(activeScene.time),
          source_authority: activeScene.sourceAuthority || null, source_ref: activeScene.sourceRef || null
        });
        facilityAudit.frames++;
        facilityAudit.tactical_units_total = (facilityAudit.tactical_units_total || 0) + localTacticalUnitCount;
        facilityAudit.tactical_units_max = Math.max(facilityAudit.tactical_units_max || 0, localTacticalUnitCount);
        facilityAudit.tactical_structures_total = (facilityAudit.tactical_structures_total || 0) + localTacticalStructureCount;
        facilityAudit.tactical_structures_max = Math.max(facilityAudit.tactical_structures_max || 0, localTacticalStructureCount);
        facilityAudit.tactical_effects_total = (facilityAudit.tactical_effects_total || 0) + localTacticalEffectCount;
        facilityAudit.tactical_routes_total = (facilityAudit.tactical_routes_total || 0) + localTacticalRouteCount;
        facilityAudit.facility_structures_total = (facilityAudit.facility_structures_total || 0) + localFacilityStructureCount;
        facilityAudit.geometry_primitives_total = (facilityAudit.geometry_primitives_total || 0) + localTacticalPrimitiveCount;
        facilityAudit.geometry_primitives_max = Math.max(facilityAudit.geometry_primitives_max || 0, localTacticalPrimitiveCount);
        facilityAudit.phases[String(activeScene.phase || localPhase)] =
          (facilityAudit.phases[String(activeScene.phase || localPhase)] || 0) + 1;
        facilityAudit.first_source_time = Math.min(facilityAudit.first_source_time, Number(activeScene.time));
        facilityAudit.last_source_time = Math.max(facilityAudit.last_source_time, Number(activeScene.time));
        frameAudit.local_scene_frames++;
        frameAudit.native_local_scene_frames++;
        if (localTacticalUnitCount > 0) frameAudit.local_tactical_unit_frames++;
        frameAudit.local_tactical_units += localTacticalUnitCount;
        if (localTacticalEffectCount > 0) frameAudit.local_tactical_effect_frames++;
        frameAudit.local_tactical_effects += localTacticalEffectCount;
        if (localTacticalRouteCount > 0) frameAudit.local_tactical_route_frames++;
        frameAudit.local_tactical_routes += localTacticalRouteCount;
        if (localFacilityStructureCount > 0) frameAudit.local_facility_structure_frames++;
        frameAudit.local_facility_structures += localFacilityStructureCount;
        if (localTacticalPrimitiveCount > 0) frameAudit.local_tactical_geometry_frames++;
        frameAudit.local_tactical_primitives += localTacticalPrimitiveCount;
        nativeLocalSceneUsed = true;
        localSceneActive = true;
      } else if (localSceneActive) {
        await page.evaluate(() => window.__amosClearLocalTacticalModel());
        localSceneActive = false;
      }
      await waitForPaint();
      const jpeg = await page.locator('#canvas').screenshot({ type: 'jpeg', quality: 95, animations: 'disabled' });
      if (!frameStream.write(jpeg)) await waitForDrain();
      const activeAssets = activeScene ? [] : (Array.isArray(frameState.operationalAssets) ? frameState.operationalAssets : []);
      const activeAftermath = activeScene ? { states: [], damage: [] } : (frameState.aftermath || { states: [], damage: [] });
      const defensiveWorks = frameState.defensiveWorks || { sites: 0, regions: [], activeObstacles: [], activeTrenches: [] };
      frameAudit.defense_site_count = Number(defensiveWorks.sites || frameAudit.defense_site_count);
      frameAudit.front_region_count = defensiveWorks.regions?.length || frameAudit.front_region_count;
      const activeDefenseLines = activeScene ? [] : (defensiveWorks.activeDefenseLines || []);
      if (activeDefenseLines.length) frameAudit.defense_line_frames++;
      activeDefenseLines.forEach(id => { frameAudit.active_defense_lines[id] = (frameAudit.active_defense_lines[id] || 0) + 1; });
      (activeScene ? [] : (defensiveWorks.activeDefenseLineKinds || [])).forEach(kind => {
        frameAudit.defense_line_kinds[kind] = (frameAudit.defense_line_kinds[kind] || 0) + 1;
      });
      const activeObstacles = activeScene ? [] : (defensiveWorks.activeObstacles || []);
      const activeTrenches = activeScene ? [] : (defensiveWorks.activeTrenches || []);
      const combatSupport = activeScene ? { support: [], zones: [], encirclement: [], phases: [], timeline: [] } : (frameState.combatSupport || { support: [], zones: [], encirclement: [], phases: [], timeline: [] });
      if (combatSupport.support.length) frameAudit.support_frames++;
      if (combatSupport.zones.length) frameAudit.combat_zone_frames++;
      if (combatSupport.encirclement.length) frameAudit.encirclement_frames++;
      combatSupport.support.forEach(id => { frameAudit.support_activities[id] = (frameAudit.support_activities[id] || 0) + 1; });
      combatSupport.zones.forEach(id => { frameAudit.combat_zones[id] = (frameAudit.combat_zones[id] || 0) + 1; });
      combatSupport.encirclement.forEach(id => { frameAudit.encirclement_lines[id] = (frameAudit.encirclement_lines[id] || 0) + 1; });
      combatSupport.phases.forEach(id => { frameAudit.combat_phases[id] = (frameAudit.combat_phases[id] || 0) + 1; });
      if (combatSupport.timeline.length) frameAudit.strategic_combat_timeline_frames++;
      combatSupport.timeline.forEach(id => {
        frameAudit.strategic_combat_timeline[id] = (frameAudit.strategic_combat_timeline[id] || 0) + 1;
      });
      const activeUnitMilestones = activeScene ? [] : (frameState.unitMilestones?.active || []);
      if (activeUnitMilestones.length) frameAudit.unit_milestone_frames++;
      activeUnitMilestones.forEach(m => { frameAudit.unit_milestones[m.id] = (frameAudit.unit_milestones[m.id] || 0) + 1; });
      const activeFacilityMilestones = activeScene ? [] : (frameState.facilityMilestones?.active || []);
      if (activeFacilityMilestones.length) frameAudit.facility_milestone_frames++;
      activeFacilityMilestones.forEach(m => { frameAudit.facility_milestones[m.id] = (frameAudit.facility_milestones[m.id] || 0) + 1; });
      const visibleSimulationEvents = (frameState.simulationEvents?.active || []).filter(e =>
        !activeScene || (e.kind === 'facility_state_transition' && activeScene.facilityId === e.actor_id));
      if (visibleSimulationEvents.length) frameAudit.simulation_event_frames++;
      visibleSimulationEvents.forEach(e => { frameAudit.simulation_events[e.id] = (frameAudit.simulation_events[e.id] || 0) + 1; });
      const sourceMapLayers = frameState.sourceMapLayers || { layers: [], labels: [] };
      if (!activeScene && sourceMapLayers.layers.length) frameAudit.source_map_layer_frames++;
      sourceMapLayers.layers.forEach(id => { frameAudit.source_map_layers[id] = (frameAudit.source_map_layers[id] || 0) + 1; });
      sourceMapLayers.labels.forEach(id => { frameAudit.terrain_labels[id] = (frameAudit.terrain_labels[id] || 0) + 1; });
      if (activeObstacles.length) frameAudit.obstacle_frames++;
      if (activeTrenches.length) frameAudit.trench_frames++;
      activeObstacles.forEach(id => { frameAudit.active_obstacles[id] = (frameAudit.active_obstacles[id] || 0) + 1; });
      activeTrenches.forEach(id => { frameAudit.active_trenches[id] = (frameAudit.active_trenches[id] || 0) + 1; });
      if (activeAssets.length) frameAudit.operational_asset_frames++;
      if (activeAftermath.states.length || activeAftermath.damage.length) frameAudit.aftermath_frames++;
      activeAftermath.states.forEach(id => { frameAudit.aftermath_states[id] = (frameAudit.aftermath_states[id] || 0) + 1; });
      activeAftermath.damage.forEach(id => { frameAudit.damage_events[id] = (frameAudit.damage_events[id] || 0) + 1; });
      activeAssets.forEach(asset => {
        const entry = frameAudit.operational_assets[asset.id] || (frameAudit.operational_assets[asset.id] = {
          kind: asset.kind, faction: asset.faction, frames: 0, source_ref: asset.source_ref
        });
        entry.frames++;
      });
      const cameraShot = frameState.cameraShot || {};
      frameAudit.camera_director_frames++;
      if (cameraShot.sourceEventId) {
        const key = String(cameraShot.sourceEventId);
        frameAudit.camera_director_event_shots[key] = (frameAudit.camera_director_event_shots[key] || 0) + 1;
      }
      if (cameraShot.source === 'amos_chapter') {
        const key = String(cameraShot.title || cameraShot.sourceChapterId || 'unknown');
        frameAudit.camera_director_chapter_shots[key] = (frameAudit.camera_director_chapter_shots[key] || 0) + 1;
      }
      if (frameState.narration?.id) frameAudit.narration_segments_seen[frameState.narration.id] = (frameAudit.narration_segments_seen[frameState.narration.id] || 0) + 1;
      frameAudit.samples.push({
        frame: frame + 1, presentation_time: Number(presentationTime.toFixed(6)),
        campaign_time: Number(frameState.campaignTime),
        scene: activeScene?.scene || null, facility_id: activeScene?.facilityId || null,
        phase: activeScene?.phase || 'strategic', sequence_stage: activeScene?.sequenceStage || null,
        camera_shot_source: cameraShot.source || null,
        camera_shot_title: cameraShot.title || null,
        camera_shot_event_id: cameraShot.sourceEventId || null,
        camera_shot_chapter_id: cameraShot.sourceChapterId || null,
        camera_shot_authority: cameraShot.eventAuthority || null,
        camera_shot_source_ref: cameraShot.sourceRef || null,
        narration_id: frameState.narration?.id || null,
        narration_kind: frameState.narration?.kind || null,
        narration_source_ref: frameState.narration?.source_ref || null,
        source_time: Number(activeScene?.time ?? frameState.campaignTime),
        source_authority: activeScene?.sourceAuthority || null, source_ref: activeScene?.sourceRef || null,
        active_operational_assets: activeAssets.map(asset => asset.id),
        active_aftermath_states: activeAftermath.states, active_damage_events: activeAftermath.damage,
        active_obstacles: activeObstacles, active_trenches: activeTrenches,
        active_support_activities: combatSupport.support, active_combat_zones: combatSupport.zones,
        active_encirclement_lines: combatSupport.encirclement, active_combat_phases: combatSupport.phases,
        active_unit_milestones: activeUnitMilestones.map(m => m.id),
        active_facility_milestones: activeFacilityMilestones.map(m => m.id),
        active_source_map_layers: activeScene ? [] : sourceMapLayers.layers,
        active_terrain_labels: activeScene ? [] : sourceMapLayers.labels,
        original_svg: originalSvgUsed, native_local_scene: nativeLocalSceneUsed,
        local_tactical_unit_count: localTacticalUnitCount,
        local_tactical_structure_count: localTacticalStructureCount,
        local_tactical_effect_count: localTacticalEffectCount,
        local_tactical_route_count: localTacticalRouteCount,
        local_facility_structure_count: localFacilityStructureCount,
        fallback: !!activeScene && !nativeLocalSceneUsed
      });
      frameAudit.frames_captured = frame + 1;
      if ((frame + 1) % 60 === 0 || frame === frameCount - 1)
        console.log('Captured image frames:', frame + 1, '/', frameCount);
    }
    frameAudit.strategic_frames = frameAudit.frames_captured - frameAudit.local_scene_frames;
     frameAudit.narration_segments_unseen = narrationSegments.filter(segment => !frameAudit.narration_segments_seen[segment.id]).map(segment => segment.id);
     frameAudit.narration_segments_covered = narrationSegments.length - frameAudit.narration_segments_unseen.length;
     frameAudit.narration_coverage_ratio = narrationSegments.length ? Number((frameAudit.narration_segments_covered / narrationSegments.length).toFixed(4)) : 1;
     frameAudit.narration_manifest = path.basename(narrationManifestPath);
     frameAudit.subtitle_file = path.basename(subtitlePath);
    frameAudit.strategic_combat_timeline_unseen = (campaignData.strategic_combat_timeline || [])
      .filter(event => !frameAudit.strategic_combat_timeline[event.id])
      .map(event => ({ id: event.id, kind: event.kind, start: event.start, end: event.end, source_ref: event.source_ref }));
    frameAudit.strategic_combat_timeline_covered = frameAudit.strategic_combat_timeline_expected - frameAudit.strategic_combat_timeline_unseen.length;
    frameAudit.strategic_combat_timeline_coverage_ratio = frameAudit.strategic_combat_timeline_expected
      ? Number((frameAudit.strategic_combat_timeline_covered / frameAudit.strategic_combat_timeline_expected).toFixed(4)) : 1;
    frameAudit.simulation_event_unseen = (campaignData.simulation_event_timeline || [])
      .filter(event => !frameAudit.simulation_events[event.id])
      .map(event => ({ id:event.id, kind:event.kind, time:event.time, actor_id:event.actor_id,
        event_type:event.event_type, authority:event.authority, source_ref:event.source_ref }));
    frameAudit.simulation_event_covered = frameAudit.simulation_event_expected - frameAudit.simulation_event_unseen.length;
    frameAudit.simulation_event_coverage_ratio = frameAudit.simulation_event_expected
      ? Number((frameAudit.simulation_event_covered / frameAudit.simulation_event_expected).toFixed(4)) : 1;
    const cameraPlanAudit = await page.evaluate(() => window.__amosShotPlanAudit());
    frameAudit.camera_director_selected_event_expected = cameraPlanAudit.selectedEventIds.length;
    frameAudit.camera_director_selected_event_unseen = cameraPlanAudit.selectedEventIds
      .filter(id => !frameAudit.camera_director_event_shots[id]);
    frameAudit.camera_director_selected_event_seen =
      frameAudit.camera_director_selected_event_expected - frameAudit.camera_director_selected_event_unseen.length;
    frameAudit.camera_director_selected_event_coverage_ratio =
      frameAudit.camera_director_selected_event_expected
        ? Number((frameAudit.camera_director_selected_event_seen /
          frameAudit.camera_director_selected_event_expected).toFixed(4)) : 1;
    frameAudit.camera_director_plan = cameraPlanAudit;
    frameAudit.local_scene_facility_count = Object.keys(frameAudit.facilities).length;
    const frameAuditPath = outputPath + '.frame-audit.json';
    fs.writeFileSync(frameAuditPath, JSON.stringify(frameAudit, null, 2));
    console.log('Narration timeline frame coverage:', frameAudit.narration_segments_covered, '/', frameAudit.narration_segments_expected,
       '| ratio:', frameAudit.narration_coverage_ratio, '| subtitles:', subtitlePath);
     console.log('Frame audit written:', frameAuditPath, '| native documentary local-scene frames:',
      frameAudit.native_local_scene_frames, '| tactical unit frames:', frameAudit.local_tactical_unit_frames,
      '| facilities:', frameAudit.local_scene_facility_count);
    await new Promise((resolve, reject) => {
      frameStream.once('error', reject);
      frameStream.end(resolve);
    });
    if (!fs.existsSync(tempFrames) || fs.statSync(tempFrames).size < frameCount * 1024)
      throw new Error('Deterministic image-frame capture produced an unexpectedly small file');
    console.log('Captured deterministic image frames:', frameCount, 'at 30 fps; MJPEG bytes:', fs.statSync(tempFrames).size);
    await page.close();
    await tacticalPage.close();
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }

  writeSoundtrackWav(campaignData, Math.ceil(presentationDuration * 30) / 30, tempWav, { activeStoryDuration, groups: sequenceGroups });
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
  const commonArgs = ['-y','-framerate','30','-f','image2pipe','-vcodec','mjpeg','-i',tempFrames,'-i',tempWav];
  for (const track of narrationAudio.tracks) commonArgs.push('-i', track.file);
  const musicInputIndex = musicTrack ? narrationAudio.tracks.length + 2 : -1;
  if (musicTrack) commonArgs.push('-stream_loop','-1','-i',musicTrack.file);
  const mixLabels = ['[bed]'];
  const filterParts = ['[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[bed]'];
  narrationAudio.tracks.forEach((track, index) => {
    const inputIndex = index + 2, label = 'voice' + index;
    const delayMs = Math.max(0, Math.round(track.presentation_start * 1000));
    const durationSeconds = track.duration.toFixed(6);
    const fadeIn = track.fade_in_ms / 1000, fadeOut = track.fade_out_ms / 1000;
    const fadeOutStart = Math.max(0, track.duration - fadeOut);
    const filters = [
      'aresample=48000',
      'aformat=sample_fmts=fltp:channel_layouts=stereo',
      'atrim=duration=' + durationSeconds,
      'asetpts=PTS-STARTPTS',
      'volume=' + Math.pow(10, track.gain_db / 20).toFixed(6)
    ];
    if (fadeIn > 0) filters.push('afade=t=in:st=0:d=' + fadeIn.toFixed(3));
    if (fadeOut > 0) filters.push('afade=t=out:st=' + fadeOutStart.toFixed(6) + ':d=' + fadeOut.toFixed(3));
    filters.push('adelay=' + delayMs + '|' + delayMs);
    filterParts.push('[' + inputIndex + ':a]' + filters.join(',') + '[' + label + ']');
    mixLabels.push('[' + label + ']');
  });
  if (musicTrack) {
    const musicFadeOutStart = Math.max(0, duration - musicTrack.fade_out_seconds);
    const musicFilters = ['aresample=48000','aformat=sample_fmts=fltp:channel_layouts=stereo',
      'atrim=duration=' + duration.toFixed(6),'asetpts=PTS-STARTPTS',
      'volume=' + Math.pow(10,musicTrack.gain_db/20).toFixed(6)];
    if (musicTrack.fade_in_seconds > 0) musicFilters.push('afade=t=in:st=0:d=' + musicTrack.fade_in_seconds.toFixed(3));
    if (musicTrack.fade_out_seconds > 0) musicFilters.push('afade=t=out:st=' + musicFadeOutStart.toFixed(6) + ':d=' + musicTrack.fade_out_seconds.toFixed(3));
    filterParts.push('[' + musicInputIndex + ':a]' + musicFilters.join(',') + '[music]');
    mixLabels.push('[music]');
  }
  filterParts.push(mixLabels.join('') + 'amix=inputs=' + mixLabels.length +
    ':duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[mixed]');
  const mixArgs = ['-filter_complex', filterParts.join(';'), '-map','0:v:0','-map','[mixed]'];
  const finishArgs = ['-c:a','aac','-b:a','256k','-ar','48000','-r','30','-fps_mode','cfr','-shortest','-movflags','+faststart',outputPath];
  try {
    await encode([...commonArgs,...mixArgs,...videoEncoderArgs,...finishArgs]);
  } catch (error) {
    if (!useAmf) throw error;
    console.error('AMD AMF final encode failed; retrying with libx264:', error.message);
    await encode([...commonArgs,...mixArgs,'-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p',...finishArgs]);
    console.log('Fallback encoder: libx264 software');
  }
  fs.unlinkSync(tempFrames);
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
  const expectedFrames = Math.round(presentationDuration * 30);
  const actualFrames = Number(video.nb_read_frames || 0);
  if (actualFrames !== expectedFrames) throw new Error('MP4 frame count mismatch: expected exactly ' + expectedFrames + ', got ' + actualFrames);
  const audioStream = streams.find(stream => stream.codec_type === 'audio');
  if (!audioStream) throw new Error('MP4 does not contain the generated ambience/effects audio stream');
  const audioProbe = spawnSync('ffprobe', ['-v','error','-show_entries','stream=sample_rate,channels,duration','-select_streams','a:0','-of','json',outputPath], { encoding:'utf8' });
  if (audioProbe.status !== 0) throw new Error('Could not inspect final audio stream: ' + audioProbe.stderr);
  const finalAudio = JSON.parse(audioProbe.stdout).streams?.[0];
  if (!finalAudio || Number(finalAudio.sample_rate) !== 48000 || Number(finalAudio.channels) !== 2)
    throw new Error('Final audio must be 48 kHz stereo: ' + JSON.stringify(finalAudio));
  if (Number.isFinite(Number(finalAudio.duration)) && Math.abs(Number(finalAudio.duration) - presentationDuration) > 0.15)
    throw new Error('Final audio/video duration drift exceeds 150 ms: ' + JSON.stringify({audio:Number(finalAudio.duration),video:presentationDuration}));
  fs.writeFileSync(narrationAudioAuditPath, JSON.stringify({ ...narrationAudioAudit,
    final_audio: { sample_rate: Number(finalAudio.sample_rate), channels: Number(finalAudio.channels), duration: Number(finalAudio.duration || 0) }
  }, null, 2), 'utf8');
  console.log('Rendered 4K campaign documentary with audio:', outputPath);
})().catch(error => {
  console.error(error);
  process.exit(1);
});
