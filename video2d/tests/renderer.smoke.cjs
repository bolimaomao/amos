const { chromium } = require('playwright');
const Ajv2020 = require('ajv/dist/2020');
const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');

(async () => {
  // Serve assets and pages from one origin. file:// assigns local SVG images
  // an opaque origin and taints Canvas, blocking later video-frame capture.
  const root = path.resolve('.');
  const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json' };
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403); return res.end('Forbidden'); }
    fs.readFile(file, (err, bytes) => {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
      res.end(bytes);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ headless: true });
  const failures = [];
  const workbenchHtml = fs.readFileSync(path.resolve('video2d/index.html'), 'utf8');
  const inlineScript = workbenchHtml.match(/<script>([\s\S]*?)<\/script>/);
  if (!inlineScript) throw new Error('Workbench inline renderer script was not found');
  new Function(inlineScript[1]);
  const effectsSource = fs.readFileSync(path.resolve('video2d/documentary-effects.js'), 'utf8');
  new Function(effectsSource);
  const cameraSource = workbenchHtml;
  if (!workbenchHtml.includes('function drawDefenseLine') ||
      !workbenchHtml.includes('function drawTrench') ||
      !workbenchHtml.includes('activeDefenseLineKinds') ||
      !workbenchHtml.includes('__amosSetRenderSampleMode') ||
      !workbenchHtml.includes('strategicOnlyRenderSample') ||
      !workbenchHtml.includes('"警戒线"') ||
      !workbenchHtml.includes('"主防线"') ||
      !workbenchHtml.includes('"纵深防线"') ||
      !workbenchHtml.includes('"支撑线"') ||
      !workbenchHtml.includes('"设施防线"') ||
      !workbenchHtml.includes('"最终防线"'))
    throw new Error('Layered defensive depth rendering is missing source-kind-specific line styles or recessed trench treatment');
  if (!cameraSource.includes('chapter.camera') ||
      !cameraSource.includes("cameraSource:sourceCamera?'amos_chapter_cam':'documentary_fallback'") ||
      !cameraSource.includes('focusX:sourceCamera?Number(sourceCamera.x):null') ||
      !cameraSource.includes('focusY:sourceCamera?Number(sourceCamera.y):null') ||
      !cameraSource.includes('Chapter camera cues guide framing only'))
    throw new Error('Documentary camera director is not consuming source chapter framing independently from visual styling');
  const renderSource = fs.readFileSync(path.resolve('video2d/render/render-campaign.cjs'), 'utf8');
  new Function(renderSource.split('\n').slice(1).join('\n'));
  if (!renderSource.includes('__amosSetPresentationTime') ||
      !renderSource.includes('__amosGetPresentationSchedule') ||
      !renderSource.includes('presentationDuration * 30') ||
      !renderSource.includes('amos.frame-audit.v1') ||
      !renderSource.includes('native_local_scene_frames') ||
      !renderSource.includes('local_tactical_geometry_frames') ||
      !renderSource.includes('local_tactical_primitives') ||
      !renderSource.includes('geometry_primitives_total') ||
      !renderSource.includes('frameAudit.samples.push') ||
      !renderSource.includes('source_time:') ||
      !renderSource.includes('source_authority:') ||
      !renderSource.includes('source_ref:') ||
      !renderSource.includes('audioProfiles = new Map') ||
      !renderSource.includes('loadNarrationAudioTracks') ||
      !renderSource.includes('amos.narration-audio.v1') ||
      !renderSource.includes('AMOS_NARRATION_AUDIO_MANIFEST') ||
      !renderSource.includes('voice_track_count') ||
      !renderSource.includes('amix=inputs=') ||
      !renderSource.includes('alimiter=limit=0.95') ||
      !renderSource.includes('sample_rate) !== 48000') ||
      !renderSource.includes('Final audio/video duration drift exceeds 150 ms') ||
      !renderSource.includes('profile.waveform') ||
      !renderSource.includes('profile.filter_frequency') ||
      !workbenchHtml.includes('activity.motion_end') ||
      !renderSource.includes('fallback: !!activeScene') ||
       !renderSource.includes('local_tactical_unit_count:') ||
       !renderSource.includes('local_tactical_effect_count:') ||
       !renderSource.includes('local_tactical_route_count:') ||
       !renderSource.includes('local_facility_structure_count:') ||
       renderSource.includes('__amosSetLocalTacticalSvg') ||
       workbenchHtml.includes('localSceneImage') ||
       renderSource.includes('sourceScene.svg') ||
      !renderSource.includes('AMOS_RENDER_FACILITY_SAMPLE') ||
      !renderSource.includes('__amosSetFacilitySample') ||
      !renderSource.includes('operationalAssets: window.__amosOperationalAssetProbe') ||
      !renderSource.includes('active_operational_assets:') ||
      !renderSource.includes('aftermath: window.__amosAftermathProbe') ||
      !renderSource.includes('active_aftermath_states:') ||
      !renderSource.includes('active_damage_events:') ||
      !renderSource.includes('defensiveWorks: window.__amosDefensiveWorksProbe') ||
      !renderSource.includes('active_defense_lines:') ||
      !renderSource.includes('defense_line_kinds:') ||
      !renderSource.includes('defense_line_frames') ||
      !renderSource.includes("AMOS_RENDER_STRATEGIC_ONLY === '1'") ||
      !renderSource.includes('__amosSetRenderSampleMode') ||
      !renderSource.includes('active_obstacles:') ||
      !renderSource.includes('active_trenches:') ||
      !renderSource.includes('combatSupport: window.__amosCombatSupportProbe') ||
      !renderSource.includes('active_support_activities:') ||
      !renderSource.includes('active_combat_zones:') ||
      !renderSource.includes('active_encirclement_lines:') ||
      !renderSource.includes('strategic_combat_timeline: {}') ||
      !renderSource.includes('combatSupport.timeline.forEach') ||
      !renderSource.includes('strategic_combat_timeline_frames') ||
      !renderSource.includes('strategic_combat_timeline_expected') ||
      !renderSource.includes('strategic_combat_timeline_unseen') ||
      !renderSource.includes('strategic_combat_timeline_coverage_ratio') ||
      !renderSource.includes('simulationEvents: window.__amosSimulationEventProbe') ||
      !renderSource.includes('simulation_event_expected') ||
      !renderSource.includes('simulation_event_unseen') ||
      !renderSource.includes('simulation_event_coverage_ratio') ||
      !renderSource.includes('cameraShot: window.__amosShotAtProbe') ||
      !renderSource.includes('camera_director_selected_event_expected') ||
      !renderSource.includes('camera_director_selected_event_unseen') ||
      !renderSource.includes('camera_shot_event_id:') ||
      !renderSource.includes('unitMilestones: window.__amosUnitMilestoneProbe') ||
      !renderSource.includes('active_unit_milestones:') ||
      !renderSource.includes('facilityMilestones: window.__amosFacilityMilestoneProbe') ||
      !renderSource.includes('active_facility_milestones:') ||
      !renderSource.includes('sourceMapLayers: window.__amosSourceMapLayerProbe') ||
      !renderSource.includes('active_source_map_layers:'))
    throw new Error('Final documentary renderer is not connected to synchronized source-time sequences and frame-level source audit');
  if (!renderSource.includes('process.argv[4] || 900') ||
      !renderSource.includes('chunkFrames = sampleRate') ||
      !renderSource.includes("fs.openSync(filePath, 'w')") ||
      renderSource.includes('Buffer.alloc(44 + pcmBytes)') ||
      !renderSource.includes('Facility event inserts do not fit the requested final runtime')) {
    throw new Error('15-minute production defaults, bounded-memory soundtrack streaming, or exact final runtime guard are missing');
  }
  const audioFunctionStart = renderSource.indexOf('function writeSoundtrackWav(');
  const audioFunctionEnd = renderSource.indexOf('\nconst mime =', audioFunctionStart);
  if (audioFunctionStart < 0 || audioFunctionEnd < 0) throw new Error('Streamed soundtrack writer could not be isolated for its unit check');
  const writeSoundtrackWav = new Function('fs', renderSource.slice(audioFunctionStart, audioFunctionEnd) + '\nreturn writeSoundtrackWav;')(fs);
  const audioSmokePath = path.join(os.tmpdir(), 'amos-audio-smoke-' + process.pid + '.wav');
  try {
    writeSoundtrackWav({ campaign: { start_time: 1, end_time: 210 },
      audio_cues: [{ id: 'smoke-artillery', time: 1.1, cue: 'artillery' }] },
      1.25, audioSmokePath, { activeStoryDuration: 1.1, groups: [] });
    const audioStats = fs.statSync(audioSmokePath);
    const audioHeader = Buffer.alloc(44);
    const audioFd = fs.openSync(audioSmokePath, 'r');
    try { fs.readSync(audioFd, audioHeader, 0, 44, 0); } finally { fs.closeSync(audioFd); }
    if (audioHeader.toString('ascii', 0, 4) !== 'RIFF' ||
        audioHeader.toString('ascii', 8, 12) !== 'WAVE' ||
        audioStats.size !== 44 + Math.ceil(1.25 * 48000) * 4) {
      throw new Error('Streamed soundtrack WAV header or byte count is invalid');
    }
    const narrationLoaderStart = renderSource.indexOf('function loadNarrationAudioTracks(');
    const narrationLoaderEnd = renderSource.indexOf('\nconst mime =', narrationLoaderStart);
    if (narrationLoaderStart < 0 || narrationLoaderEnd < 0)
      throw new Error('Narration audio manifest loader could not be isolated for unit checks');
    const loadNarrationAudioTracks = new Function('fs','path','spawnSync',
      renderSource.slice(narrationLoaderStart, narrationLoaderEnd) + '\nreturn loadNarrationAudioTracks;')(
        fs, path, require('child_process').spawnSync);
    const narrationManifestPath = path.join(os.tmpdir(), 'amos-narration-audio-smoke-' + process.pid + '.json');
    const narrationManifest = { schema_version: 'amos.narration-audio.v1', tracks: [{
      segment_id: 'smoke-segment', file: path.basename(audioSmokePath), gain_db: -3,
      fade_in_ms: 80, fade_out_ms: 120
    }] };
    fs.writeFileSync(narrationManifestPath, JSON.stringify(narrationManifest), 'utf8');
    const loadedNarration = loadNarrationAudioTracks(narrationManifestPath, [{
      id: 'smoke-segment', presentation_start: 2.5, presentation_end: 3.75
    }]);
    if (loadedNarration.tracks.length !== 1 ||
        loadedNarration.tracks[0].segment_id !== 'smoke-segment' ||
        loadedNarration.tracks[0].presentation_start !== 2.5 ||
        loadedNarration.tracks[0].duration !== 1.25 ||
        loadedNarration.tracks[0].gain_db !== -3)
      throw new Error('Narration voice track did not preserve segment identity, presentation timing, duration or gain');
    const duplicateManifestPath = narrationManifestPath.replace('.json','-duplicate.json');
    fs.writeFileSync(duplicateManifestPath, JSON.stringify({ schema_version:'amos.narration-audio.v1',
      tracks:[
        { segment_id:'smoke-segment', file:path.basename(audioSmokePath) },
        { segment_id:'smoke-segment', file:path.basename(audioSmokePath) }
      ] }), 'utf8');
    let duplicateRejected = false;
    try { loadNarrationAudioTracks(duplicateManifestPath, [{ id:'smoke-segment', presentation_start:0, presentation_end:1 }]); }
    catch (error) { duplicateRejected = /Only one narration audio file/.test(error.message); }
    if (!duplicateRejected) throw new Error('Narration audio loader did not reject duplicate segment assignments');
    const musicLoaderStart = renderSource.indexOf('function loadOptionalMusicTrack(');
    const musicLoaderEnd = renderSource.indexOf('\nfunction loadNarrationAudioTracks', musicLoaderStart);
    if (musicLoaderStart < 0 || musicLoaderEnd < 0)
      throw new Error('Optional music track validator could not be isolated for unit checks');
    const loadOptionalMusicTrack = new Function('fs','path','spawnSync',
      renderSource.slice(musicLoaderStart, musicLoaderEnd) + '\nreturn loadOptionalMusicTrack;')(
        fs, path, require('child_process').spawnSync);
    const musicTrack = loadOptionalMusicTrack(audioSmokePath, 10);
    if (!musicTrack || musicTrack.runtime_seconds !== 10 || musicTrack.looped_to_runtime !== true ||
        musicTrack.gain_db !== -24 || musicTrack.fade_in_seconds !== 3 || musicTrack.fade_out_seconds !== 5)
      throw new Error('Optional music track defaults, loop-to-runtime or fades are invalid');
    process.env.AMOS_MUSIC_GAIN_DB = '4';
    let invalidMusicGainRejected = false;
    try { loadOptionalMusicTrack(audioSmokePath, 10); }
    catch (error) { invalidMusicGainRejected = /AMOS_MUSIC_GAIN_DB must be between/.test(error.message); }
    delete process.env.AMOS_MUSIC_GAIN_DB;
    if (!invalidMusicGainRejected) throw new Error('Optional music track validator accepted positive gain');
    if (!renderSource.includes("music_track: musicTrack ?") ||
        !renderSource.includes("mix_inputs: ['generated_ambience_and_battle_effects'") ||
        !renderSource.includes("stream_loop','-1'") ||
        !renderSource.includes("atrim=duration=' + duration.toFixed(6)") ||
        !renderSource.includes("alimiter=limit=0.95[mixed]") ||
        !renderSource.includes("Final audio/video duration drift exceeds 150 ms"))
      throw new Error('Final soundtrack mix, music provenance audit, runtime trim or A/V sync guard is incomplete');
    const invalidManifestPath = narrationManifestPath.replace('.json','-invalid.json');
    fs.writeFileSync(invalidManifestPath, JSON.stringify({ schema_version:'amos.narration-audio.v1',
      tracks:[{ segment_id:'smoke-segment', file:path.basename(audioSmokePath), gain_db:99 }] }), 'utf8');
    let invalidGainRejected = false;
    try { loadNarrationAudioTracks(invalidManifestPath, [{ id:'smoke-segment', presentation_start:0, presentation_end:1 }]); }
    catch (error) { invalidGainRejected = /gain_db must be between/.test(error.message); }
    if (!invalidGainRejected) throw new Error('Narration audio loader did not reject out-of-range gain');
    for (const file of [narrationManifestPath, invalidManifestPath, duplicateManifestPath])
      if (fs.existsSync(file)) fs.unlinkSync(file);
  } finally {
    if (fs.existsSync(audioSmokePath)) fs.unlinkSync(audioSmokePath);
  }
  const productionSource = fs.readFileSync(path.resolve('video2d/render/produce-documentary.cjs'), 'utf8');
  const windowsLauncher = fs.readFileSync(path.resolve('video2d/produce-documentary-windows.bat'), 'utf8');
  const storyOutline = fs.readFileSync(path.resolve('video2d/story-outline.md'), 'utf8');
  if (!productionSource.includes('process.argv[3] || 900') ||
      !windowsLauncher.includes('DURATION=900') ||
      !storyOutline.includes('Target runtime: 900 seconds (15 minutes)')) {
    throw new Error('The one-command Windows production entry or editorial outline does not use the 15-minute target');
  }
  if (!workbenchHtml.includes('<script src="documentary-effects.js"></script>') ||
      !effectsSource.includes('AMOSDocumentaryEffects') ||
      !effectsSource.includes('decorativeParticles: 26'))
    throw new Error('Isolated documentary presentation module is missing or not wired into the workbench');
  const frameStart = workbenchHtml.indexOf('function drawFrame(){');
  const frameEnd = workbenchHtml.indexOf('const __amosDrawPerf=', frameStart);
  const frameSource = workbenchHtml.slice(frameStart, frameEnd);
  const atmosphereLayer = frameSource.indexOf('drawCombatAtmosphere(tr,time)');
  const visualCueLayer = frameSource.indexOf('drawSourceVisualCues(tr,time)');
  const battleEventLayer = frameSource.indexOf('drawBattleEventMarkers(tr,time)');
  const worldEventLayer = frameSource.indexOf('drawWorldEventMarkers(tr,time)');
  if (!frameSource.includes('drawOperationalAssets(tr,time)') ||
      !frameSource.includes('drawAftermathStates(tr,time)') ||
      !frameSource.includes('drawDamageEvents(tr,time)') ||
      !workbenchHtml.includes('window.__amosOperationalAssetProbe=') ||
      !workbenchHtml.includes('window.__amosAftermathProbe=') ||
      !frameSource.includes('drawDefensiveWorks(tr,time)') ||
      !workbenchHtml.includes('window.__amosDefensiveWorksProbe=') ||
      !frameSource.includes('drawSupportActivities(tr,time)') ||
      !frameSource.includes('drawCombatChronology(tr,time)') ||
      !frameSource.includes('drawUnitMilestones(tr,time)') ||
      !frameSource.includes('drawFacilityMilestones(tr,time)') ||
      !workbenchHtml.includes('window.__amosCombatSupportProbe=') ||
      !workbenchHtml.includes('window.__amosUnitMilestoneProbe=') ||
      !workbenchHtml.includes('window.__amosFacilityMilestoneProbe=') ||
      !workbenchHtml.includes('window.__amosFacilityStateWindowProbe=') ||
      !frameSource.includes('drawSourceMapLayers(tr,time)') ||
      !workbenchHtml.includes('window.__amosSourceMapLayerProbe='))
    failures.push('source-backed operational asset renderer/probe is missing');
  if (frameStart < 0 || frameEnd < 0 || !(atmosphereLayer >= 0 && atmosphereLayer < visualCueLayer &&
      visualCueLayer < battleEventLayer && battleEventLayer < worldEventLayer))
    failures.push('authoritative event markers must render above atmospheric and visual-cue effects');
  try {
    // Exercise the real AMOS exporter first; the workbench must consume its output unchanged.
    const source = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    let exportConsoleError = null;
    source.on('pageerror', e => { exportConsoleError = e.message; failures.push('AMOS PAGE: ' + e.message); });
    source.on('console', msg => {
      if (msg.type() === 'error') {
        exportConsoleError = msg.text();
        failures.push('AMOS CONSOLE: ' + msg.text());
      }
    });
    await source.goto(baseUrl + '/AMOS_Frozen_Bastion.html', { waitUntil: 'load' });
    const downloadPromise = source.waitForEvent('download', { timeout: 120000 }).catch(error => {
      throw new Error('AMOS export did not produce a download. Export console: ' +
        (exportConsoleError || 'no browser error captured') + '. Wait error: ' + error.message);
    });
    await source.locator('#exportCampaignBtn').click();
    const download = await downloadPromise;
    const exportPath = path.resolve('video2d/tests/.campaign-smoke.json');
    await download.saveAs(exportPath);
    const campaign = JSON.parse(fs.readFileSync(exportPath, 'utf8'));
    const schema = JSON.parse(fs.readFileSync(path.resolve('video2d/campaign.schema.json'), 'utf8'));
    const validateSchema = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
    if (!validateSchema(campaign)) failures.push('campaign schema validation failed: ' + JSON.stringify(validateSchema.errors));
    if (campaign.schema_version !== 'amos.campaign.v1') failures.push('AMOS export schema version mismatch');
    const terrainSvg = fs.readFileSync(path.resolve('video2d/assets/antarctic-terrain-sample.svg'), 'utf8');
    for (const feature of ['Multi-scale topographic relief','Crevasse mouths','Glacier moraine bands','Wind-scoured snow ribs']) {
      if (!terrainSvg.includes(feature)) failures.push('terrain relief feature missing: ' + feature);
    }
    const outlineMatch = terrainSvg.match(/<clipPath id="continent"><path d="([^"]+)"/);
    if (!outlineMatch) throw new Error('Antarctic terrain land outline was not found');
    const outlineNums = outlineMatch[1].match(/-?[0-9]+(?:[.][0-9]+)?/g).map(Number);
    const landPolygon = [];
    for (let i = 0; i + 1 < outlineNums.length; i += 2) landPolygon.push({ x: outlineNums[i], y: outlineNums[i + 1] });
    const isOnLand = (x, y) => {
      let inside = false;
      for (let i = 0, j = landPolygon.length - 1; i < landPolygon.length; j = i++) {
        const a = landPolygon[i], b = landPolygon[j];
        if (((a.y > y) !== (b.y > y)) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
      }
      return inside;
    };
    const offLandFacilities = (campaign.facilities || []).filter(f => !isOnLand(f.x, f.y));
    if (offLandFacilities.length) failures.push('terrain outline misses strategic facilities: ' + offLandFacilities.map(f => f.id).join(', '));
    if (!Array.isArray(campaign.battle_events) || campaign.battle_events.length < 10 ||
        campaign.battle_events.some(e => e.authority !== 'amos_simulation_state' || !Number.isFinite(e.time) || !Number.isFinite(e.x) || !Number.isFinite(e.y)))
      failures.push('authoritative battle-state events missing or malformed');
    if (!Array.isArray(campaign.world_events) || campaign.world_events.length < 10 ||
        campaign.world_events.some(e => e.authority !== 'amos_facility_state' || !Number.isFinite(e.time) || !Number.isFinite(e.x) || !Number.isFinite(e.y)))
      failures.push('authoritative facility state/control events missing or malformed');
    if (!Array.isArray(campaign.audio_cues) || campaign.audio_cues.length < 10 ||
        campaign.audio_cues.some(c => c.authority !== 'amos_presentation_only' || !['air','impact','artillery','naval'].includes(c.cue) || !Number.isFinite(c.time)))
      failures.push('source-backed presentation audio cues missing or malformed');
    if (!Array.isArray(campaign.visual_cues) || campaign.visual_cues.length < 5 ||
        campaign.visual_cues.some(c => c.authority !== 'amos_presentation_only' || !Number.isFinite(c.x) || !Number.isFinite(c.y)))
      failures.push('source-backed visual cue export missing or malformed');
    const evidencePoint = s => Number.isFinite(s.x) && Number.isFinite(s.y) && !!s.source_ref;
    const assets = campaign.operational_assets || [];
    const assetKinds = new Set(assets.map(a => a.kind));
    if (assets.length < 20 ||
        !['landing_craft','fighter','bomber','destroyer','rail_artillery','returning_vessel'].every(k => assetKinds.has(k)) ||
        assets.some(a => a.authority !== 'amos_source_presentation' || !a.source_ref ||
          !Number.isFinite(a.start) || !Number.isFinite(a.end) || a.end <= a.start ||
          !Array.isArray(a.path) || a.path.length < 2 || a.path.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))))
      failures.push('source-backed operational asset timelines missing or malformed');
    if (!Array.isArray(campaign.damage_events) || campaign.damage_events.length < 4 ||
        campaign.damage_events.some(e => e.authority !== 'amos_source_presentation' ||
          !Number.isFinite(e.time) || !Number.isFinite(e.x) || !Number.isFinite(e.y) || !e.source_ref) ||
        !Array.isArray(campaign.aftermath_states) || campaign.aftermath_states.length < 13 ||
        campaign.aftermath_states.some(s => s.authority !== 'amos_source_presentation' ||
          !Number.isFinite(s.start) || !Number.isFinite(s.end) || s.end <= s.start ||
          !['burning','smoldering'].includes(s.state) || !evidencePoint(s)))
      failures.push('source-backed damage/aftermath timelines missing or malformed');
    if (!Array.isArray(campaign.defense_sites) || campaign.defense_sites.length < 40 ||
        campaign.defense_sites.some(s => !s.name || !s.kind || !s.tier || !s.region ||
          !Array.isArray(s.states) || s.states.length < 419 ||
          s.states.some(v => !['amos','contested','mil'].includes(v.owner))) ||
        !Array.isArray(campaign.front_regions) || campaign.front_regions.length < 5 ||
        !Array.isArray(campaign.obstacles) || campaign.obstacles.length < 15 ||
        !Array.isArray(campaign.trenches) || campaign.trenches.length < 10)
      failures.push('complete defensive-site/front-control/obstacle export missing or malformed');
    if (!Array.isArray(campaign.support_activities) || campaign.support_activities.length < 51 ||
        campaign.support_activities.some(s => s.authority !== 'amos_source_presentation' || !s.source_ref ||
          !Number.isFinite(s.start) || !Number.isFinite(s.end) || s.end <= s.start ||
          !Array.isArray(s.path) || s.path.length < 2 ||
          s.path.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y)) ||
          (s.period_days !== null && !(s.period_days > 0)) ||
          (s.motion_end !== null && (s.motion_end < s.start || s.motion_end > s.end)) ||
          !Number.isFinite(s.phase_offset) ||
          (s.trigger_threshold !== null && (s.trigger_threshold < 0 || s.trigger_threshold > 1))) ||
        !Array.isArray(campaign.combat_zones) || campaign.combat_zones.length < 7 ||
        !Array.isArray(campaign.encirclement_lines) || campaign.encirclement_lines.length < 6 ||
        !Array.isArray(campaign.combat_phase_labels) || campaign.combat_phase_labels.length < 5)
      failures.push('combined fire-support and strategic combat chronology export missing or malformed');
    const strategicCombatTimeline = campaign.strategic_combat_timeline || [];
    const strategicCombatIds = new Set(strategicCombatTimeline.map(e => e.id));
    const expectedStrategicCombatCount = campaign.support_activities.length + campaign.combat_zones.length +
      campaign.encirclement_lines.length + campaign.combat_phase_labels.length;
    const strategicKinds = new Set(strategicCombatTimeline.map(e => e.kind));
    if (strategicCombatTimeline.length !== expectedStrategicCombatCount ||
        strategicCombatIds.size !== strategicCombatTimeline.length ||
        !['support_activity','combat_zone','encirclement_segment','combat_phase'].every(k => strategicKinds.has(k)) ||
        strategicCombatTimeline.some((e,i) => !e.id || !e.label || !(e.end > e.start) ||
          e.authority !== 'amos_source_presentation' || !e.source_ref ||
          (i > 0 && e.start < strategicCombatTimeline[i-1].start)))
      failures.push('unified strategic combat timeline is incomplete, unordered or has invalid source provenance');
    const milestoneTypes = new Set((campaign.unit_milestones || []).map(m => m.type));
    if (!Array.isArray(campaign.unit_milestones) || campaign.unit_milestones.length < campaign.units.length * 4 ||
        !['combat-started','combat-ended','suppressed','suppression-ended','unit_destroyed'].every(t => milestoneTypes.has(t)) ||
        campaign.unit_milestones.some(m => m.authority !== 'amos_simulation_state' || !m.source_ref ||
          !Number.isFinite(m.time) || !Number.isFinite(m.x) || !Number.isFinite(m.y)) ||
        campaign.units.some(u => typeof u.formation_id !== 'string' || !Number.isFinite(u.movement.end) ||
          u.states.some(s => typeof s.visible !== 'boolean' ||
            typeof s.landing !== 'boolean' || typeof s.movement_phase === 'undefined')))
      failures.push('exact unit combat/suppression/outcome milestones or expanded state fields missing');
    if (!Array.isArray(campaign.facility_milestones) || campaign.facility_milestones.length < 50 ||
        !Array.isArray(campaign.facility_state_windows) || campaign.facility_state_windows.length < 50 ||
        campaign.facility_milestones.some(m => m.authority !== 'amos_facility_state' || !m.source_ref ||
          !Number.isFinite(m.time) || !['amos','contested','mil','destroyed'].includes(m.owner_after)) ||
        campaign.facility_state_windows.some(w => w.authority !== 'amos_facility_state' ||
          !w.source_ref || !(w.end > w.start) || !['amos','contested','mil','destroyed'].includes(w.owner)) ||
        Math.max(...campaign.facility_state_windows.map(w => w.end)) !== 210)
      failures.push('exact facility state/control milestone windows missing or malformed');
    const simulationEvents = campaign.simulation_event_timeline || [];
    const simulationEventIds = new Set(simulationEvents.map(e => e.id));
    if (simulationEvents.length !== campaign.unit_milestones.length + campaign.facility_milestones.length ||
        simulationEventIds.size !== simulationEvents.length ||
        !simulationEvents.some(e => e.kind === 'unit_state_transition' && e.authority === 'amos_simulation_state') ||
        !simulationEvents.some(e => e.kind === 'facility_state_transition' && e.authority === 'amos_facility_state') ||
        simulationEvents.some((e,i) => !e.source_ref || !e.label || !(e.window > 0) ||
          !['amos_simulation_state','amos_facility_state'].includes(e.authority) ||
          (i > 0 && e.time < simulationEvents[i-1].time)))
      failures.push('unified simulation event chronology is incomplete, unordered or mixes invalid source authority');
    const chapterLinks = campaign.chapter_event_links || [];
    const chapterCoverage = campaign.chapter_event_coverage || [];
    const unassignedChapterEvents = campaign.chapter_event_unassigned_ids || [];
    const chapterIds = new Set((campaign.chapters || []).map(chapter => chapter.id));
    const chapterEventIds = new Set(chapterLinks.map(link => link.event_id));
    const simulationEventById = new Map(simulationEvents.map(event => [event.id, event]));
    const chapterCoverageById = new Map(chapterCoverage.map(row => [row.chapter_id, row]));
    const linkedCoverageIds = chapterCoverage.flatMap(row => row.event_ids || []);
    const badChapterLink = chapterLinks.find(link => {
      const event = simulationEventById.get(link.event_id);
      const chapter = (campaign.chapters || []).find(item => item.id === link.chapter_id);
      return !event || !chapter || link.mapping_method !== 'nearest_chapter_by_source_time' ||
        link.authority !== event.authority || link.source_ref !== event.source_ref ||
        !Number.isFinite(link.time_delta_days) || link.time_delta_days < 0 || link.time_delta_days > 7 ||
        Math.abs(link.time_delta_days - Math.abs(event.time - chapter.time)) > .001;
    });
    const invalidCoverage = chapterCoverage.length !== (campaign.chapters || []).length ||
      chapterCoverage.some(row => !chapterIds.has(row.chapter_id) ||
        row.event_count !== row.event_ids.length ||
        row.unit_event_count + row.facility_event_count !== row.event_count ||
        row.unit_event_count !== row.event_ids.filter(id => simulationEventById.get(id)?.authority === 'amos_simulation_state').length ||
        row.facility_event_count !== row.event_ids.filter(id => simulationEventById.get(id)?.authority === 'amos_facility_state').length);
    const unassignedTooClose = unassignedChapterEvents.some(id => {
      const event = simulationEventById.get(id);
      return !event || (campaign.chapters || []).some(chapter => Math.abs(event.time - chapter.time) <= 7);
    });
    if (chapterCoverage.length !== (campaign.chapters || []).length ||
        new Set(chapterCoverage.map(row => row.chapter_id)).size !== chapterCoverage.length ||
        chapterEventIds.size !== chapterLinks.length ||
        chapterLinks.length + unassignedChapterEvents.length !== simulationEvents.length ||
        chapterLinks.some(link => !simulationEventById.has(link.event_id)) ||
        new Set(unassignedChapterEvents).size !== unassignedChapterEvents.length ||
        linkedCoverageIds.length !== chapterLinks.length ||
        new Set(linkedCoverageIds).size !== linkedCoverageIds.length ||
        linkedCoverageIds.some(id => !chapterEventIds.has(id)) ||
        badChapterLink || invalidCoverage || unassignedTooClose)
      failures.push('chapter-to-authoritative-event coverage index is incomplete, duplicated, misattributed or not purely time-derived');
    if (!Array.isArray(campaign.strategic_map_layers) || campaign.strategic_map_layers.length !== 5 ||
        campaign.strategic_map_layers.some(l => !l.path || !l.source_ref || !(l.end > l.start)) ||
        !Array.isArray(campaign.strategic_terrain_labels) || campaign.strategic_terrain_labels.length !== 12 ||
        campaign.strategic_terrain_labels.some(l => !l.label || !Number.isFinite(l.x) || !Number.isFinite(l.y) || !Number.isFinite(l.font_size) || !l.color))
      failures.push('original strategic landmass/territory/terrain label layers missing or malformed');
    const audioProfileKinds = new Set((campaign.audio_profiles || []).map(p => p.cue));
    if (!Array.isArray(campaign.audio_profiles) || campaign.audio_profiles.length !== 4 ||
        !['air','naval','impact','artillery'].every(k => audioProfileKinds.has(k)) ||
        campaign.audio_profiles.some(p => p.authority !== 'amos_presentation_only' || !p.source_ref ||
          !(p.start_frequency > 0) || !(p.end_frequency > 0) || !(p.duration > 0) ||
          !(p.peak_gain > 0) || !(p.filter_frequency > 0)) ||
        !Array.isArray(campaign.audio_cues) || campaign.audio_cues.length !== 16 ||
        campaign.audio_cues.some(c => !audioProfileKinds.has(c.cue)))
      failures.push('original AMOS battle-audio profiles/cue timeline missing or malformed');
    const ammoPlan = campaign.facilities.find(f => f.id === 'ammo')?.campaign;
    const ammoMilestones = campaign.facility_milestones.filter(m => m.facility_id === 'ammo');
    if (!ammoPlan || !ammoMilestones.some(m => m.type === 'contact' && Math.abs(m.time - ammoPlan.contact) < .001) ||
        !ammoMilestones.some(m => m.type === 'assault' && Math.abs(m.time - ammoPlan.assault) < .001) ||
        !ammoMilestones.some(m => m.type === 'finish' && Math.abs(m.time - ammoPlan.finish) < .001))
      failures.push('ammunition depot contact/assault/finish facility milestones do not match the source plan');
    if (campaign.timeline.length < 419 || campaign.units.length < 150 || !campaign.events.length)
      failures.push('AMOS export is missing expected full-campaign data');
    const operations = campaign.events.filter(e => e.type === 'operation').sort((a, b) => a.time - b.time);
    const operationCount = operations.length;
    const firstOperationTime = Number(operations[0]?.time);
    if (operationCount < 15 || !campaign.events.some(e => e.type === 'chapter'))
      failures.push('campaign narrative source material is incomplete');
    const cameraChapters = (campaign.chapters || []).filter(ch => ch.camera &&
      Number.isFinite(ch.camera.x) && Number.isFinite(ch.camera.y) && ch.camera.zoom > 0);
    if (cameraChapters.length < 20 || cameraChapters.some(ch => ch.source_ref?.indexOf('AMOS.chapters[') !== 0))
      failures.push('original chapter camera framing cues or source provenance are missing');
     if ((campaign.events || []).some(event => Object.prototype.hasOwnProperty.call(event, 'camera')))
       failures.push('chapter camera cues must remain in chapters[] and must not leak into events[]');

    fs.writeFileSync(path.resolve('video2d/tests/.campaign-smoke.json'), JSON.stringify(campaign));
    const owners = new Set((campaign.facilities || []).flatMap(f => (f.states || []).map(s => s.control?.owner).filter(Boolean)));
    if (!['amos', 'mil', 'contested', 'destroyed'].some(x => owners.has(x)))
      failures.push('facility control ownership timeline missing');
    const localSceneData = await source.evaluate(() => {
      const samples = [
        { scene: 'depot', phase: 'interior', time: 62, breach: true, marker: '北侧入口突击群' },
        { scene: 'factory', phase: 'exterior', time: 50, breach: false, marker: '工厂' },
        { scene: 'power', phase: 'exterior', time: 47, breach: false, marker: '核电站' },
        { scene: 'shipyard', phase: 'exterior', time: 92, breach: false, marker: '造船厂' },
        { scene: 'airbase', phase: 'interior', time: 30, breach: true, marker: '机场内部防御' },
        { scene: 'airbase', phase: 'exterior', time: 24, breach: false, marker: '机场跑道与机库' },
        { scene: 'enemy-hq', phase: 'exterior', time: 118, breach: false, marker: '敌军远征指挥部' },
        ...['fuel','logistics','radar','medical','water','maintenance','research','residential','food','heating','rescue','icebreaker','materials']
          .map(facilityId => ({ scene: 'generic', facilityId, phase: 'exterior', time: 50, breach: false }))
      ];
      const scenes = samples.map(sample => {
        const rendered = window.__amosRenderLocalTacticalScene(sample);
        const model = rendered?.model;
        return { scene: sample.scene, facilityId: sample.facilityId || '', sourceRef: model?.source_ref, model, ok: !!model && model.schema_version === 'amos.local-tactical-presentation.v1',
          authority: model?.authority, hasFortification: Array.isArray(model?.structures),
          hasSceneContent: !!model && (model.units.length + model.routes.length + model.structures.length > 0),
          unitCount: model?.units?.length || 0, routeCount: model?.routes?.length || 0,
          structureCount: model?.structures?.length || 0, effectCount: model?.effects?.length || 0, facilityStructureCount: model?.facility_structures?.length || 0,
          primitiveCount: model?.primitives?.length || 0, geometryScale: model?.geometry_scale || 0,
          sourcedPrimitives: model?.primitives?.every(p => p.authority === 'amos_source_presentation' && p.source_ref?.startsWith((model.source_ref || '') + '.primitives[')) ?? false,
          sourcedUnits: model?.units?.every(u => u.authority === 'amos_source_presentation' && !!u.source_ref) ?? false,
          sourcedStructures: model?.facility_structures?.every(v => v.authority === 'amos_source_presentation' && v.source_ref?.startsWith((model.source_ref || '') + '.facility_structures[')) ?? false };
      });
      const fixture = window.__amosRenderLocalTacticalScene({ scene: 'depot', facilityId: 'ammo', phase: 'exterior', time: 61, breach: false })?.model || null;
      return { scenes, fixture };
    });
    const localSceneProbe = localSceneData.scenes;
    const localSceneModelFixture = localSceneData.fixture;
    const genericLayoutSignatures = localSceneProbe.filter(item => item.scene === 'generic')
      .map(item => item.model.facility_structures.filter(site => site.layer === 'outer').map(site => site.name).join('|'));
    if (genericLayoutSignatures.length !== 13 || new Set(genericLayoutSignatures).size !== 13)
      failures.push('support facilities are reusing a local layout instead of exporting 13 distinct source layouts: ' + JSON.stringify(genericLayoutSignatures));
    const localTacticalSchema = JSON.parse(fs.readFileSync(path.resolve('video2d/local-tactical-presentation.schema.json'), 'utf8'));
    const validateLocalTactical = new Ajv2020({ allErrors: true, strict: false }).compile(localTacticalSchema);
    const geometryRoles = new Set(localSceneProbe.flatMap(item => (item.model.primitives || []).map(p => p.role)));
    const requiredGeometryRoles = ['label','runway','dock','building_footprint','trench','defensive_ring'];
    if (requiredGeometryRoles.some(role => !geometryRoles.has(role)))
      failures.push('source geometry semantic coverage is missing roles: ' + requiredGeometryRoles.filter(role => !geometryRoles.has(role)).join(', ') + '; actual=' + [...geometryRoles].join(','));
    const invalidLocalModels = localSceneProbe.filter(item => !validateLocalTactical(item.model));
    if (invalidLocalModels.length || !validateLocalTactical(localSceneModelFixture))
      failures.push('local tactical presentation model failed its schema contract: ' + JSON.stringify({
        invalid: invalidLocalModels.map(item => ({ scene: item.scene, errors: validateLocalTactical.errors }))
      }));
    if (localSceneProbe.length !== 20 || localSceneProbe.some(item =>
        !item.ok || item.authority !== 'amos_source_presentation' || !item.hasFortification ||
        !item.hasSceneContent || !item.sourcedUnits || !item.sourcedStructures || !item.sourcedPrimitives || item.primitiveCount < 8 || !(item.geometryScale > 0) || (item.scene === 'generic' && (item.facilityStructureCount < 2 || item.sourceRef !== 'AMOS.local_tactical_scene.facilities.' + item.facilityId))) ||
        !localSceneModelFixture || !localSceneModelFixture.units.length || !localSceneModelFixture.routes.length || !localSceneModelFixture.effects.length)
      failures.push('structured local tactical presentation export is incomplete (including source-derived geometry primitives): ' + JSON.stringify(localSceneProbe.map(({model,...item})=>item)));
    await source.close();

    for (const vp of [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'mobile-landscape', width: 905, height: 411 }
    ]) {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      page.on('pageerror', e => { failures.push(vp.name + ' PAGE: ' + e.message); process.stderr.write(vp.name + ' PAGE ERROR: ' + e.stack + '\n'); });
      page.on('console', m => { if (m.type() === 'error') failures.push(vp.name + ' CONSOLE: ' + m.text()); });
      await page.goto(baseUrl + '/video2d/index.html', { waitUntil: 'load' });
      // Upload the exported file by path. The full campaign JSON can exceed
      // Playwright's 50 MiB in-memory buffer limit as more source systems are added.
      await page.locator('#fileInput').setInputFiles(exportPath);
      try { await page.waitForFunction(() => document.querySelector('#status').textContent.includes('已载入'), null, { timeout: 10000 }); }
      catch (error) { throw new Error(vp.name + ' import failed; status=' + await page.locator('#status').textContent() + '; pageErrors=' + failures.join(' | ')); }
      const defensiveDepth = await page.evaluate(() => ({
        early: window.__amosDefensiveWorksProbe(20),
        facility: window.__amosDefensiveWorksProbe(60),
        final: window.__amosDefensiveWorksProbe(90)
      }));
      const earlyKinds = defensiveDepth.early.activeDefenseLineKinds || [];
      if (defensiveDepth.early.authorityBoundary !== 'amos_source_presentation' ||
          !['警戒线','主防线','纵深防线','支撑线'].every(kind => earlyKinds.includes(kind)) ||
          !(defensiveDepth.facility.activeDefenseLineKinds || []).includes('设施防线') ||
          !(defensiveDepth.final.activeDefenseLineKinds || []).includes('最终防线') ||
          defensiveDepth.early.activeTrenches.length < 20 ||
          defensiveDepth.early.activeObstacles.length < 15 ||
          defensiveDepth.early.sites < 45 ||
          defensiveDepth.early.regions.length < 8 ||
          !defensiveDepth.early.defenseLineSourceRefsValid ||
          !defensiveDepth.early.trenchSourceRefsValid)
        failures.push(vp.name + ' layered defensive depth does not preserve source line classes, time windows, geometry coverage and provenance: ' + JSON.stringify(defensiveDepth));
      const localSceneBridge = await page.evaluate(() => ({
        set: typeof window.__amosSetLocalTacticalModel === 'function',
        clear: typeof window.__amosClearLocalTacticalModel === 'function',
        active: typeof window.__amosGetActiveFacilityScene === 'function'
      }));
      const assetProbeTarget = campaign.operational_assets.find(a => a.id === 'amos-interceptor');
      const assetProbe = await page.evaluate(time => ({
        available: typeof window.__amosOperationalAssetProbe === 'function',
        activeAtCampaignStart: window.__amosOperationalAssetProbe(1e9).length,
        activeAtSourceTime: window.__amosOperationalAssetProbe(time).map(a => a.id)
      }), assetProbeTarget ? assetProbeTarget.start + .1 : 1e9);
      if (!assetProbe.available || assetProbe.activeAtCampaignStart !== 0 ||
          !assetProbeTarget || !assetProbe.activeAtSourceTime.includes('amos-interceptor'))
        failures.push(vp.name + ' operational asset probe is missing or does not respect source-backed activity windows');
      const aftermathTarget = campaign.aftermath_states.find(s => s.site_id === 'fuel-reserve' && s.state === 'burning');
      const damageTarget = campaign.damage_events.find(e => e.id === 'damage-ammo-explosion');
      const aftermathProbe = await page.evaluate(({ stateTime, damageTime }) => ({
        available: typeof window.__amosAftermathProbe === 'function',
        activeBurn: window.__amosAftermathProbe(stateTime).states,
        persistentDamage: window.__amosAftermathProbe(damageTime).damage
      }), { stateTime: aftermathTarget ? aftermathTarget.start + .1 : 1e9,
           damageTime: damageTarget ? damageTarget.time + .1 : 1e9 });
      const obstacleTarget = campaign.obstacles[0];
      const defensiveProbe = await page.evaluate(time => window.__amosDefensiveWorksProbe(time),
        obstacleTarget ? obstacleTarget.start + .1 : 1e9);
      if (!defensiveProbe || defensiveProbe.sites < 40 || defensiveProbe.regions.length < 5 ||
          !obstacleTarget || !defensiveProbe.activeObstacles.includes(obstacleTarget.id))
        failures.push(vp.name + ' defensive-site/front-control/obstacle probe failed source-time coverage');
      const supportTarget = campaign.support_activities.find(s => s.id === 'enemy-carrier-radar-suppression');
      const landingFleetTarget = campaign.support_activities.find(s => s.id === 'landing-fleet-military-main');
      const landingCraftTarget = campaign.support_activities.find(s => s.id === 'landing-craft-01');
      const fleetReturnTarget = campaign.support_activities.find(s => s.id === 'fleet-return-flagship');
      const combatZoneTarget = campaign.combat_zones.find(z => z.id === 'combat-zone-ammo-depot');
      const encirclementTarget = campaign.encirclement_lines.find(e => e.id === 'wolf-encirclement-1');
      const combatPhaseTarget = campaign.combat_phase_labels.find(e => e.id === 'wolf-pursuit-phase');
      const unitMilestoneTarget = campaign.unit_milestones.find(m => m.type === 'suppressed');
      const facilityMilestoneTarget = campaign.facility_milestones.find(m => m.facility_id === 'ammo' && m.type === 'assault');
      const militaryMapLayer = campaign.strategic_map_layers.find(l => l.id === 'mil-expedition-area');
      const counterattackMapLayer = campaign.strategic_map_layers.find(l => l.id === 'amos-counterattack-area');
      const fleetProbe = await page.evaluate(({ landingTime, craftTime, returnTime }) => ({
        landingFleet: window.__amosCombatSupportProbe(landingTime).support,
        landingCraft: window.__amosCombatSupportProbe(craftTime).support,
        fleetReturn: window.__amosCombatSupportProbe(returnTime).support
      }), {
        landingTime: landingFleetTarget ? landingFleetTarget.start + .1 : 1e9,
        craftTime: landingCraftTarget ? landingCraftTarget.start + .1 : 1e9,
        returnTime: fleetReturnTarget ? fleetReturnTarget.start + .1 : 1e9
      });
      if (!landingFleetTarget || !landingCraftTarget || !fleetReturnTarget ||
          !fleetProbe.landingFleet.includes('landing-fleet-military-main') ||
          !fleetProbe.landingCraft.includes('landing-craft-01') ||
          !fleetProbe.fleetReturn.includes('fleet-return-flagship'))
        failures.push(vp.name + ' landing fleet/landing craft/return voyage timeline is missing');
      const combatProbe = await page.evaluate(({ supportTime, zoneTime, encirclementTime, phaseTime, milestoneTime, facilityTime }) => ({
        available: typeof window.__amosCombatSupportProbe === 'function',
        simulationEventProbeAvailable: typeof window.__amosSimulationEventProbe === 'function',
        simulationUnitEvents: window.__amosSimulationEventProbe(milestoneTime).active,
        simulationFacilityEvents: window.__amosSimulationEventProbe(facilityTime).active,
        support: window.__amosCombatSupportProbe(supportTime).support,
        zones: window.__amosCombatSupportProbe(zoneTime).zones,
        encirclement: window.__amosCombatSupportProbe(encirclementTime).encirclement,
        timelineSupport: window.__amosCombatSupportProbe(supportTime).timeline,
        timelineZone: window.__amosCombatSupportProbe(zoneTime).timeline,
        timelineEncirclement: window.__amosCombatSupportProbe(encirclementTime).timeline,
        timelinePhase: window.__amosCombatSupportProbe(phaseTime).timeline,
        unitMilestonesAvailable: typeof window.__amosUnitMilestoneProbe === 'function',
        unitMilestones: window.__amosUnitMilestoneProbe(milestoneTime).active.map(m => m.type),
        facilityMilestonesAvailable: typeof window.__amosFacilityMilestoneProbe === 'function',
        facilityMilestones: window.__amosFacilityMilestoneProbe(facilityTime).active.map(m => m.id)
      }), {
        supportTime: supportTarget ? supportTarget.start + .1 : 1e9,
        zoneTime: combatZoneTarget ? combatZoneTarget.start + .1 : 1e9,
        encirclementTime: encirclementTarget ? encirclementTarget.start + .1 : 1e9,
        phaseTime: combatPhaseTarget ? combatPhaseTarget.start + .1 : 1e9,
        milestoneTime: unitMilestoneTarget ? unitMilestoneTarget.time : 1e9,
        facilityTime: facilityMilestoneTarget ? facilityMilestoneTarget.time : 1e9
      });
      if (!combatProbe.available || !supportTarget || !combatZoneTarget || !encirclementTarget || !combatPhaseTarget ||
          !combatProbe.support.includes(supportTarget.id) || !combatProbe.zones.includes(combatZoneTarget.id) ||
          !combatProbe.encirclement.includes(encirclementTarget.id) ||
          !combatProbe.timelineSupport.includes('support:' + supportTarget.id) ||
          !combatProbe.timelineZone.includes('zone:' + combatZoneTarget.id) ||
          !combatProbe.timelineEncirclement.includes('encirclement:' + encirclementTarget.id) ||
          !combatProbe.timelinePhase.includes('phase:' + combatPhaseTarget.id) ||
          !combatProbe.unitMilestonesAvailable || !combatProbe.unitMilestones.includes('suppressed') ||
          !combatProbe.facilityMilestonesAvailable ||
          !combatProbe.facilityMilestones.includes(facilityMilestoneTarget?.id) ||
          !combatProbe.simulationEventProbeAvailable ||
          !combatProbe.simulationUnitEvents.some(e => e.id === 'unit:' + unitMilestoneTarget.id && e.authority === 'amos_simulation_state') ||
          !combatProbe.simulationFacilityEvents.some(e => e.id === 'facility:' + facilityMilestoneTarget.id && e.authority === 'amos_facility_state'))
        failures.push(vp.name + ' combined support/combat chronology probe failed source-time coverage');
      const facilityStateBoundaries = await page.evaluate(plan => ({
        available: typeof window.__amosFacilityStateWindowProbe === 'function',
        contact: window.__amosFacilityStateWindowProbe('ammo', plan.contact)?.owner,
        assault: window.__amosFacilityStateWindowProbe('ammo', plan.assault)?.owner,
        finish: window.__amosFacilityStateWindowProbe('ammo', plan.finish)?.owner
      }), ammoPlan);
      const mapLayerProbe = await page.evaluate(({ militaryTime, counterattackTime }) => ({
        available: typeof window.__amosSourceMapLayerProbe === 'function',
        military: window.__amosSourceMapLayerProbe(militaryTime).layers,
        counterattack: window.__amosSourceMapLayerProbe(counterattackTime).layers,
        labelsAtMilitaryPhase: window.__amosSourceMapLayerProbe(militaryTime).labels.length,
        labelsAtCounterattackPhase: window.__amosSourceMapLayerProbe(counterattackTime).labels.length
      }), {
        militaryTime: militaryMapLayer ? militaryMapLayer.start + .1 : 1e9,
        counterattackTime: counterattackMapLayer ? counterattackMapLayer.start + .1 : 1e9
      });
      if (!facilityStateBoundaries.available || facilityStateBoundaries.contact !== 'amos' ||
          facilityStateBoundaries.assault !== 'contested' || facilityStateBoundaries.finish !== 'destroyed')
        failures.push(vp.name + ' exact facility control windows do not switch owner at source boundary times: ' + JSON.stringify(facilityStateBoundaries));
      if (!mapLayerProbe.available || !militaryMapLayer || !counterattackMapLayer ||
          !mapLayerProbe.military.includes('mil-expedition-area') ||
          !mapLayerProbe.counterattack.includes('amos-counterattack-area') ||
          mapLayerProbe.labelsAtMilitaryPhase !== 11 || mapLayerProbe.labelsAtCounterattackPhase !== 12)
        failures.push(vp.name + ' original strategic map layer time windows/labels are missing: ' + JSON.stringify(mapLayerProbe));
      if (!aftermathProbe.available || !aftermathTarget || !damageTarget ||
          !aftermathProbe.activeBurn.includes(aftermathTarget.id) ||
          !aftermathProbe.persistentDamage.includes('damage-ammo-explosion'))
        failures.push(vp.name + ' damage/aftermath probe does not preserve source time windows and persistent markers');
      if (!localSceneBridge.set || !localSceneBridge.clear || !localSceneBridge.active)
        failures.push(vp.name + ' original AMOS local tactical scene bridge is not connected: ' + JSON.stringify(localSceneBridge));
      const localSceneAccepted = await page.evaluate(model => window.__amosSetLocalTacticalModel(model), localSceneModelFixture);
      if (!localSceneAccepted)
        failures.push(vp.name + ' documentary Canvas rejected the structured AMOS tactical presentation fixture');
      await page.evaluate(() => window.__amosClearLocalTacticalModel());
      const effectsProbe = await page.evaluate(() => {
        const api = window.AMOSDocumentaryEffects;
        if (!api) return { missing: true };
        const canvas = document.createElement('canvas');
        canvas.width = 640; canvas.height = 360;
        const ctx = canvas.getContext('2d');
        const before = api.probe();
        const result = api.render(ctx, canvas, 42.5, { schema_version: 'amos.campaign.v1' }, { kind: 'combat' });
        const after = api.probe();
        api.setEnabled(false);
        const disabled = api.render(ctx, canvas, 43, null, null);
        api.setEnabled(true);
        return { version: after.version, enabled: api.isEnabled(), beforeFrames: before.frames,
          afterFrames: after.frames, result, disabled };
      });
      if (effectsProbe.missing || effectsProbe.version !== '1.0.0' ||
          !effectsProbe.enabled || effectsProbe.afterFrames <= effectsProbe.beforeFrames ||
          !effectsProbe.result.rendered || effectsProbe.disabled.rendered !== false)
        failures.push(vp.name + ' isolated documentary effects module failed its enable/render/disable contract: ' + JSON.stringify(effectsProbe));
      await page.locator('#filmEffects').click();
      const effectsOff = await page.evaluate(() => ({
        enabled: window.AMOSDocumentaryEffects.isEnabled(),
        pressed: document.querySelector('#filmEffects').getAttribute('aria-pressed'),
        label: document.querySelector('#filmEffects').textContent
      }));
      if (effectsOff.enabled || effectsOff.pressed !== 'false' || !effectsOff.label.includes('关'))
        failures.push(vp.name + ' documentary effects UI toggle did not disable the optional layer: ' + JSON.stringify(effectsOff));
      await page.locator('#filmEffects').click();
      if (!(await page.evaluate(() => window.AMOSDocumentaryEffects.isEnabled())))
        failures.push(vp.name + ' documentary effects UI toggle did not re-enable the optional layer');
      const cutawayMapping = await page.evaluate(() => ({
        depot: window.__amosResolveFacilityScene({ id: 'ammo', name: '中央弹药库' }, {}),
        factory: window.__amosResolveFacilityScene({ id: 'factory', name: '重型制造工厂' }, {}),
        power: window.__amosResolveFacilityScene({ id: 'power', name: '中央核电站' }, {}),
        shipyard: window.__amosResolveFacilityScene({ id: 'shipyard', name: '南部造船厂' }, {}),
        airbase: window.__amosResolveFacilityScene({ id: 'airbase', name: '北部机场' }, {}),
        generic: window.__amosResolveFacilityScene({ id: 'fuel', name: '燃料设施' }, {}, true)
      }));
      if (cutawayMapping.depot !== 'depot' || cutawayMapping.factory !== 'factory' ||
          cutawayMapping.power !== 'power' || cutawayMapping.shipyard !== 'shipyard' ||
          cutawayMapping.airbase !== 'airbase' || cutawayMapping.generic !== 'generic')
        failures.push(vp.name + ' facility cutaway identity mapping failed: ' + JSON.stringify(cutawayMapping));
      const cutawayCoverage = await page.evaluate(() => window.__amosCutawayCoverageProbe());
      for (const scene of ['depot', 'factory', 'airbase']) {
        const sceneEvent = cutawayCoverage.find(item => item.scene === scene);
        if (!sceneEvent) {
          failures.push(vp.name + ' no authoritative AMOS ' + scene + ' event is connected to a local cutaway');
          continue;
        }
        const phases = await page.evaluate(time => [
          window.__amosCutawayProbe(time + 0.10)?.phase,
          window.__amosCutawayProbe(time + 0.60)?.phase,
          window.__amosCutawayProbe(time + 1.05)?.phase
        ], sceneEvent.time);
        const expectedPhases = sceneEvent.breach ? 'exterior,interior,status' : 'exterior,status,status';
        if (phases.join(',') !== expectedPhases)
          failures.push(vp.name + ' ' + scene + ' cutaway phase sequence did not respect authoritative breach evidence: ' + JSON.stringify({ phases, breach: sceneEvent.breach, expectedPhases }));
      }
      const terminalCutaway = await page.evaluate(() => window.__amosCutawayProbe(210));
      if (terminalCutaway)
        failures.push(vp.name + ' D+210 closing hold is obscured by a facility cutaway: ' + JSON.stringify(terminalCutaway));
      const eventSequence = await page.evaluate(() => window.__amosEventSequenceContractProbe());
      const standaloneCutaway = await page.evaluate(() => window.__amosStandaloneCutawayBreachProbe());
      if (standaloneCutaway.explosionOnly === 'interior' ||
          standaloneCutaway.confirmedBreach !== 'interior' ||
          standaloneCutaway.realWorldingEvidence !== true) {
        failures.push(vp.name + ' standalone facility cutaway bypassed the explicit perimeter-breach gate: ' + JSON.stringify(standaloneCutaway));
      }
      if (eventSequence.groups !== 1 || eventSequence.count !== 2 ||
          eventSequence.facilities.join(',') !== 'ammo,airbase' ||
          eventSequence.stages.join(',') !== 'approach,exterior,status,done,done' ||
          eventSequence.breachGate !== true || eventSequence.interiorDuration !== 0 ||
          Math.abs(eventSequence.presentationDuration - 21.4) > 0.001 ||
          !Number.isFinite(eventSequence.presentationStart) ||
          Math.abs(eventSequence.freezeProbe?.time - 60.1) > 0.001 ||
          eventSequence.freezeProbe?.stage !== 'exterior' ||
          eventSequence.firstCamera?.facilityId !== 'ammo' ||
          eventSequence.secondCamera?.facilityId !== 'airbase' ||
          !(eventSequence.resumeProbe?.time > 60.1) || !eventSequence.resumeProbe?.cleared)
        failures.push(vp.name + ' synchronized multi-facility event sequence contract failed: ' + JSON.stringify(eventSequence));
      const presentationApi = await page.evaluate(() => ({
        duration: window.__amosGetPresentationDuration(10),
        schedule: window.__amosGetPresentationSchedule(10)
      }));
      if (!Number.isFinite(presentationApi.duration) || presentationApi.duration < 10 ||
          !Array.isArray(presentationApi.schedule) ||
          presentationApi.schedule.some((group, index, all) => index && group.presentationStart < all[index - 1].presentationStart))
        failures.push(vp.name + ' documentary presentation-time API returned an invalid event schedule: ' + JSON.stringify(presentationApi));
      const realEventGroups = await page.evaluate(() => window.__amosEventSequencePlanProbe());
      if (!Array.isArray(realEventGroups) || !realEventGroups.length || realEventGroups.some(group => group.count < 1 ||
          new Set(group.facilities.map(f => f.id)).size !== group.count ||
          group.facilities.some(f => !Number.isFinite(f.sourceStart) || !Number.isFinite(f.sourceEnd) ||
            (f.source === 'facility_campaign' && f.sourceEnd <= f.sourceStart) ||
          (f.source === 'facility_state_event' && f.sourceEnd !== f.sourceStart) || !f.sourceRef)))
        failures.push(vp.name + ' source campaign facility intervals contain invalid timing, identity or provenance: ' + JSON.stringify(realEventGroups));
      const facilityEventMerge = await page.evaluate(() => window.__amosFacilityEventMergeProbe());
      if (!facilityEventMerge.some(e => e.facilityId === 'ammo' && e.source === 'facility_campaign') ||
          !facilityEventMerge.some(e => e.facilityId === 'medical' && e.source === 'facility_state_event'))
        failures.push(vp.name + ' facility campaign intervals and out-of-window state events were not both retained: ' + JSON.stringify(facilityEventMerge));
      const facilitySampleProbe = await page.evaluate(() => window.__amosFacilitySampleProbe('ammo'));
      if (!facilitySampleProbe.ok || facilitySampleProbe.groups.length !== 1 ||
          facilitySampleProbe.groups.some(group => group.facilities.length !== 1 || group.facilities[0] !== 'ammo'))
        failures.push(vp.name + ' targeted ammunition-depot sample did not isolate its own source timeline: ' + JSON.stringify(facilitySampleProbe));
      const facilityPlanContract = await page.evaluate(() => window.__amosFacilityPlanContractProbe());
      if (facilityPlanContract.groups !== 1 || facilityPlanContract.count !== 1 ||
          facilityPlanContract.source !== 'facility_campaign' || facilityPlanContract.start !== 53 ||
          facilityPlanContract.assault !== 56 || Math.abs(facilityPlanContract.middle - 59.5) > 0.001 ||
          facilityPlanContract.end !== 63 || !facilityPlanContract.breach ||
          facilityPlanContract.approachPhase !== 'exterior' ||
          facilityPlanContract.exteriorPhase !== 'exterior' ||
          facilityPlanContract.interiorPhase !== 'interior' ||
          facilityPlanContract.approachAdapterStage !== 'approach' ||
          facilityPlanContract.interiorAdapterStage !== 'interior' ||
          facilityPlanContract.sourceRef !== 'AMOS.facilities.ammo.campaign')
        failures.push(vp.name + ' single-facility source campaign interval was not continuously sampled: ' + JSON.stringify(facilityPlanContract));
      const perfProbe = await page.evaluate(() => {
        window.__amosPerfReset();
        window.__amosSetTime(42.5);
        return window.__amosPerfRead();
      });
      if (!perfProbe || perfProbe.count < 1 || !Number.isFinite(perfProbe.averageMs) ||
          !Array.isArray(perfProbe.samples) || perfProbe.samples.length < 1)
        failures.push(vp.name + ' renderer frame timing probe did not record a draw sample: ' + JSON.stringify(perfProbe));
      const filmCards = await page.evaluate(() => {
        const start = Number(window.__amosCurrentTime());
        window.__amosSetTime(1);
        const opening = window.__amosFilmCardProbe();
        window.__amosSetTime(210);
        const closing = window.__amosFilmCardProbe();
        window.__amosSetTime(start);
        return { opening, closing };
      });
      if (!filmCards.opening.opening || !filmCards.opening.title)
        failures.push(vp.name + ' opening title card is not available from the campaign source');
      if (!filmCards.closing.closing || !filmCards.closing.finalChapter)
        failures.push(vp.name + ' final campaign closing card is not available from the final chapter source');
      const storyCheck = await page.evaluate(time => {
        window.__amosSetTime(time + 0.0001);
        return window.__amosStoryProbe();
      }, firstOperationTime);
      if (storyCheck.operations < operationCount || storyCheck.beats < operationCount * 4)
        failures.push(vp.name + ' structured story beats do not cover all AMOS operations: ' + JSON.stringify(storyCheck));
      if (storyCheck.maxOperationWindow > 2.6001)
        failures.push(vp.name + ' operation narration stretches too far across the gap to the next recorded operation: ' + storyCheck.maxOperationWindow);
      if (storyCheck.missingFields.some(item => item.missing.length > 0))
        process.stdout.write('INFO: operation records with unavailable narrative fields are left unfilled: ' + JSON.stringify(storyCheck.missingFields) + '\\n');
      const narrationCheck = await page.evaluate(() => {
        const segments = window.__amosGetNarrationTimeline();
        const invalid = segments.filter((segment, index) => !segment.id || !segment.text ||
          !segment.source_ref || !(segment.source_end > segment.source_start) ||
          (index > 0 && segment.source_start < segments[index - 1].source_end - 0.0001));
        return {
          count: segments.length,
          chapterSegments: segments.filter(segment => segment.kind === 'chapter').length,
          operationSegments: segments.filter(segment => segment.kind === 'operation').length,
          first: segments[0]?.source_start ?? null,
          last: segments[segments.length - 1]?.source_end ?? null,
          invalid: invalid.map(segment => segment.id)
        };
      });
      // Zero-duration operation beats at the campaign endpoint are excluded;
      // every positive-duration source beat must have exactly one timed segment.
      if (narrationCheck.chapterSegments < 1 ||
          narrationCheck.operationSegments < storyCheck.positiveDurationBeats ||
          narrationCheck.invalid.length)
        failures.push(vp.name + ' source-backed narration timeline is incomplete or invalid: ' + JSON.stringify(narrationCheck));
      const captionLayout = await page.evaluate(() => {
        const longStory = {
          kind: 'operation', phase: '战役阶段', title: '字幕布局压力测试',
          label: '行动经过', chapterTitle: '南极纵深战区', area: '北部作战区',
          forces: 'AMOS 联合部队',
          text: '这是一段专门用于检查长篇战役叙事字幕是否被截断的测试文字。'.repeat(30),
          secondary: '战役影响与后续态势说明'
        };
        return {
          desktop: window.__amosStoryLayoutProbe(longStory, 1920, 1080),
          mobile: window.__amosStoryLayoutProbe(longStory, 390, 844)
        };
      });
      if (!captionLayout.desktop.truncated || captionLayout.desktop.bodyLines !== 6 ||
          !captionLayout.desktop.body[5].endsWith('…') ||
          captionLayout.desktop.y + captionLayout.desktop.height > 1056)
        failures.push(vp.name + ' desktop documentary caption layout clips or overflows: ' + JSON.stringify(captionLayout.desktop));
      if (!captionLayout.mobile.truncated || captionLayout.mobile.bodyLines > 4 ||
          !captionLayout.mobile.body[captionLayout.mobile.bodyLines - 1].endsWith('…') ||
          captionLayout.mobile.y + captionLayout.mobile.height > 814)
        failures.push(vp.name + ' mobile documentary caption layout clips or overflows: ' + JSON.stringify(captionLayout.mobile));
      if (!storyCheck.current || storyCheck.current.kind !== 'operation' || !storyCheck.current.text || storyCheck.current.label !== '背景与起因')
        failures.push(vp.name + ' operation narrative does not explain cause before action: ' + JSON.stringify(storyCheck.current));
      const playbackStart = await page.evaluate(() => window.__amosCurrentTime());
      await page.locator('#play').click();
      await page.waitForTimeout(350);
      const playbackAfter = await page.evaluate(() => window.__amosCurrentTime());
      await page.locator('#play').click();
      const playbackDelta = playbackAfter - playbackStart;
      if (playbackDelta <= 0.01 || playbackDelta >= 0.5)
        failures.push(vp.name + ' preview playback is not advancing smoothly between timeline samples: delta=' + playbackDelta.toFixed(4));
      const motionProbe = await page.evaluate(() => window.__amosMotionProbe());
      if (!motionProbe || motionProbe.distance <= 0.5)
        failures.push(vp.name + ' has no measurable moving unit for interpolation validation');
      else {
        const da = Math.hypot(motionProbe.mid.x - motionProbe.a.x, motionProbe.mid.y - motionProbe.a.y);
        const db = Math.hypot(motionProbe.mid.x - motionProbe.b.x, motionProbe.mid.y - motionProbe.b.y);
        if (da < 0.01 || db < 0.01 || Math.abs(da - db) > 0.05)
          failures.push(vp.name + ' unit positions are not continuously interpolated at half-step: ' + JSON.stringify(motionProbe));
      }
      const shotPlan = await page.evaluate(() => window.__amosGetShotPlan());
      if (!shotPlan.some(shot => shot.focusUnitId || shot.focusFacilityId))
        failures.push(vp.name + ' event-driven shot plan has no source-backed focus targets');
      if (shotPlan.length < 5 || !shotPlan.some(shot => shot.kind === 'combat') || !shotPlan.some(shot => shot.kind === 'aftermath'))
        failures.push(vp.name + ' chapter-driven cinematic shot plan is incomplete');
      const shotExpiry = await page.evaluate(() => {
        const source = window.__amosGetShotPlan().find(shot =>
          (shot.focusUnitId || shot.focusFacilityId) && Number.isFinite(Number(shot.end)));
        return source ? { source, after: window.__amosShotAtProbe(Number(source.end) + 0.01) } : null;
      });
      if (!shotExpiry || shotExpiry.after.source !== 'amos_chapter' || shotExpiry.after.sourceEventId ||
          shotExpiry.after.focusUnitId || shotExpiry.after.focusFacilityId)
        failures.push(vp.name + ' expired event shot did not release the camera back to chapter framing: ' + JSON.stringify(shotExpiry));
      const shotAudit = await page.evaluate(() => window.__amosShotPlanAudit());
      if (shotAudit.eventCount < 20)
        failures.push(vp.name + ' event camera insert count is unexpectedly low: ' + JSON.stringify(shotAudit));
      if (shotAudit.expectedEventCount < shotAudit.eventCount ||
          shotAudit.selectedEventIds.length !== shotAudit.eventCount ||
          shotAudit.invalidShotEventIds.length ||
          shotAudit.unseenEventIds.some(id => shotAudit.selectedEventIds.includes(id)))
        failures.push(vp.name + ' event camera inserts do not preserve authoritative source records: ' + JSON.stringify(shotAudit));
      const shotSourceAudit = await page.evaluate(() => {
        const data = window.__amosShotPlanAudit();
        const shots = window.__amosGetShotPlan().filter(shot => shot.sourceEventId);
        return shots.map(shot => ({ id: shot.sourceEventId, authority: shot.eventAuthority,
          sourceRef: shot.sourceRef, chapterId: shot.sourceChapterId, linkMethod: shot.chapterLinkMethod }));
      });
      if (shotSourceAudit.some(shot => !shot.id || !shot.authority || !shot.sourceRef ||
          (shot.chapterId && shot.linkMethod !== 'nearest_chapter_by_source_time')))
        failures.push(vp.name + ' camera inserts lost source authority/reference or chapter-link metadata: ' + JSON.stringify(shotSourceAudit));
      if (shotAudit.chapterCoverage.length !== shotAudit.sourceChapterCount ||
          shotAudit.chapterCoverage.some(row => row.sourceEventCount < row.selectedShotCount))
        failures.push(vp.name + ' chapter camera coverage does not reconcile to source chapter links: ' + JSON.stringify(shotAudit.chapterCoverage));
      if (shotAudit.eventGaps.some(gap => gap < 2.59))
        failures.push(vp.name + ' event camera inserts overlap or cut too rapidly: ' + JSON.stringify(shotAudit.eventGaps));
      const expectedChapterKinds = {
        '敌方舰队出现': 'overview',
        '北部空袭': 'combat',
        '战后重组': 'aftermath',
        '纵深行军': 'maneuver',
        '敌军指挥部攻坚': 'combat',
        '包围圈闭合': 'maneuver',
        '敌军指挥部覆灭': 'aftermath'
      };
      for (const [title, expected] of Object.entries(expectedChapterKinds)) {
        if (shotAudit.chapterKinds[title] !== expected)
          failures.push(vp.name + ' chapter camera classification is incorrect for ' + title + ': ' + JSON.stringify(shotAudit.chapterKinds[title]));
      }
      for (const facilityId of ['ammo', 'factory', 'airbase']) {
        if (!shotAudit.facilityFocuses.includes(facilityId))
          failures.push(vp.name + ' curated camera plan is missing facility focus ' + facilityId + ': ' + JSON.stringify(shotAudit.facilityFocuses));
      }
      const finalShot = await page.evaluate(() => window.__amosShotAtProbe(210));
      if (finalShot.title !== '敌军指挥部覆灭' || finalShot.source !== 'amos_chapter')
        failures.push(vp.name + ' D+210 camera does not hold the final campaign chapter: ' + JSON.stringify(finalShot));
      await page.waitForFunction(() => {
        const img = window.__terrainImage;
        return img && img.complete && img.naturalWidth === 1200;
      });
      const terrainCanvas = await page.locator('#canvas').evaluate(c => {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        return d.length > 0;
      });
      if (!terrainCanvas) failures.push(vp.name + ' terrain canvas is not readable');
      if (await page.locator('#autoCamera').getAttribute('aria-pressed') !== 'true')
        failures.push(vp.name + ' auto-camera is not enabled by default');
      await page.locator('#autoCamera').click();
      if (await page.locator('#autoCamera').getAttribute('aria-pressed') !== 'false')
        failures.push(vp.name + ' auto-camera toggle did not disable');
      await page.locator('#autoCamera').click();
      if (await page.locator('#autoCamera').getAttribute('aria-pressed') !== 'true')
        failures.push(vp.name + ' auto-camera toggle did not re-enable');
      if (!(await page.locator('#events').textContent()).trim())
        failures.push(vp.name + ' event panel is empty');
      const timelineMax = Number(await page.locator('#range').getAttribute('max'));
      if (timelineMax < 418) failures.push(vp.name + ' full campaign timeline did not load');
      const firstFrame = await page.locator('#canvas').evaluate(c => {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let count = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i+1] + d[i+2] > 70) count++;
        return count;
      });
      const globalLabelCount = await page.evaluate(() => window.__amosLabelCount || 0);
      if (globalLabelCount > 20) failures.push(vp.name + ' global strategic view is cluttered with ' + globalLabelCount + ' labels');
      if (firstFrame < 100) failures.push(vp.name + ' canvas appears blank');
      if (vp.name === 'desktop') {
        await page.screenshot({ path: '/tmp/amos-2d-desktop.png', fullPage: false });
      } else {
        await page.screenshot({ path: '/tmp/amos-2d-mobile.png', fullPage: false });
      }
      for (let i = 0; i < 4; i++) await page.locator('#zoomIn').click();
      const localLabelCount = await page.evaluate(() => window.__amosLabelCount || 0);
      if (vp.name === 'desktop') {
        await page.screenshot({ path: '/tmp/amos-2d-local.png', fullPage: false });
      }
      if (localLabelCount < 1 || localLabelCount > 35)
        failures.push(vp.name + ' local view label density is outside the expected range: ' + localLabelCount);
      await page.locator('#reset').click();
      await page.locator('#range').evaluate(el => {
        el.value = el.max;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.waitForTimeout(100);
      const endLabel = await page.locator('#timeLabel').textContent();
      if (!endLabel.includes('210')) failures.push(vp.name + ' timeline did not scrub to D+210: ' + endLabel);
      if (vp.name.startsWith('mobile')) {
        await page.locator('#mobileLayers').click();
        if (!(await page.locator('#leftPanel').getAttribute('class')).includes('mobile-open'))
          failures.push('mobile layer panel did not open');
      }
      await page.close();
    }
    if (failures.length) throw new Error(failures.join('\n'));
    process.stdout.write('PASS: real AMOS export -> JSON -> 2D workbench import, facility control timeline, continuous preview playback clock, fractional-time unit motion interpolation, full D+210 scrub, canvas drawing, desktop and mobile layouts.\n');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(e => { console.error(e); process.exit(1); });
