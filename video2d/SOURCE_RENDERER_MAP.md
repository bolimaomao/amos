# AMOS Source-to-Renderer System Map

**Status:** Phase 12 implementation baseline  
**Authority:** `AMOS_Frozen_Bastion.html` on this branch is the source-page implementation used by the renderer.  
**Renderer:** `video2d/index.html`, `video2d/render/render-campaign.cjs`, and `video2d/campaign.schema.json`.

This map separates source-page systems from documentary presentation. A source function existing in HTML does not mean its complete behavior is exported or rendered.

## System mapping

| System domain | Source-page data / functions | Export contract | Documentary consumer | Current implementation state |
|---|---|---|---|---|
| Campaign clock | `campaignTimeAnchors`, `campaignDayFromLegacy`, `legacyFromCampaignDay` | `campaign`, `timeline`, canonical D+001..D+210 times | Timeline, interpolation, `setPresentationTime` | Largely connected; event timing still needs end-to-end validation |
| Chapters and operations | `chapters[].cam`, `chapters`, `campaignOperations`, `campaignPhases` | Chapter descriptions, source operation cause/action/result/effect and optional exact chapter camera cues `{x,y,zoom}` | Documentary story overlay, chapter-based shot plan, smooth camera focus and operation narration beats | Phase 9 connected for original chapter framing cues; documentary typography, map treatment, pacing and visual effects remain independent from the HTML |
| Strategic unit movement | `units`, `unitMovementTiming`, `unitState` | `units[].movement`, `units[].states[]`, `routes` | Strategic unit interpolation and movement traces | Largely connected for exported coordinates and keyframes |
| Unit combat | `unitState`, `unitCombatPower`, `unitSuppressionWindow`, retreat/encirclement outcome logic | Expanded `units[].states[]` plus exact `unit_milestones[]` for movement/combat/suppression/retreat/isolation/terminal outcomes | Unit status, exact milestone pulses and per-frame milestone audit | Phase 4 connected for deterministic state milestones; shot-by-shot weapon telemetry remains outside the exported model |
| Casualties / surrender / escape / suppression | `unitPersonnelLoss`, `unitState`, source loss/status drawing | Personnel-loss keyframes, state flags and exact destroyed/surrendered/escaped/suppression milestones | Unit status and exact outcome pulses | Phase 4 connected for deterministic state outcomes and source positions; individual projectile hit attribution is not claimed |
| Strategic defensive works | `defenses`, `defenseSites`, `defenseSiteTier`, `defenseSiteControl`, `regionOwnership`, `drawFrontControl`, `drawDefenses`, `drawObstacles`, `trenches` | `defenses[]`, `defense_sites[]`, `front_regions[]`, `obstacles[]`, `trenches[]` | Defense lines, tiered site glyphs, regional ownership rings, obstacle belts and zoomed trench geometry | Phase 2C connected for all source defensive sites and their sampled ownership, region control counts, obstacle windows and trench windows; the original source geometry/time windows remain authoritative |
| Facility state / ownership | `facilities`, `facilityCampaign`, `facilityState`, `facilityControl` | `facility_milestones[]`, piecewise `facility_state_windows[]`, plus sampled `facilities[].states[]` | Exact facility owner/status windows, phase milestone pulses and cutaway scheduler | Phase 5 connected for all 18 source facility plans, exact contact/assault/finish and control transitions |
| Chapter-to-event narrative coverage index | `chapters[]` and `simulation_event_timeline[]` | `chapter_event_links[]`, `chapter_event_coverage[]`, `chapter_event_unassigned_ids[]` | Temporal coverage audit; nearest source chapter timestamp within a seven-day threshold, with explicit unassigned events | Phase 12: source-time-only association; authority and source refs are preserved; no semantic causality or narration is inferred |\n| Unified authoritative simulation event chronology | `unitState`, `unit_milestones`, `facilityCampaign`, `facilityControl` | `simulation_event_timeline[]` combines unit transitions and facility contact/assault/finish/control milestones while retaining distinct `amos_simulation_state` and `amos_facility_state` authority | Per-event source-time probe and frame audit with expected/covered/unseen counts | Phase 11 extension: authoritative state chronology only; presentation-only fire/support cues are excluded and no new combat outcomes are invented |
| Local facility battles | Scene-specific tactical state, `enterScene`, `drawSceneFortifications`, `drawTacticalUnit`, scene draw functions, `__amosRenderLocalTacticalScene` | Facility campaign windows plus `amos.local-tactical-presentation.v1` model (units, routes, defensive markers, facility-specific building footprints, timed local effects, source time and refs) | Native Canvas tactical cutaway using documentary-owned symbols and route styling | Phase 10 initial slice: structured local presentation data is sampled at source time and redrawn independently; all tactical squad/route records remain `amos_source_presentation`, not authoritative combat telemetry |
| Firefights / bombardment / local impacts | `drawCombat`, `drawCombinedSupport`, scene-local fire-effect schedules | `strategic_combat_timeline[]` unifies 51 support activities, 7 combat zones, 6 encirclement segments and 5 phase labels; source-time local scene rendering remains separate | Animated source support routes/markers, active combat zones, staged Wolf Fang encirclement and phase labels; per-event frame coverage is recorded | Phase 3 now has a 69-window ordered presentation index and per-frame event coverage; these remain source-page presentation schedules, not authoritative weapon-launch/impact telemetry or a complete simulated firefight log |
| Landing fleet / fleet return | `drawLandingFleet`, `drawFleetReturn` | 3 transport-vessel routes, 9 individual landing-craft routes and 3 returning-vessel routes within `support_activities[]`, with separate movement-end and visibility-end times | Animated naval/landing craft glyphs and per-frame activity audit | Phase 8 connected for all source-page transport, landing-craft and return-voyage paths; presentation trajectories, not independent vessel telemetry |
| Combined fire support | `drawCombinedSupport` | `support_activities[]` with 51 source-backed routes/markers, source windows, cyclic phase timing and source refs | Animated aircraft/artillery/naval/landing routes and impact markers | Phase 3 connected for the source-page displayed support activity timeline; not an independent fire-control/weapon telemetry model |
| Aircraft / vessels / rail artillery | `drawOperationalAssets` and source asset state | 25 `operational_assets[]` source trajectories with paths, time windows, type/faction and source refs | Animated aircraft, vessels, rail-artillery and returning-vessel glyphs plus per-frame audit | Phase 2A connected for the source-page displayed asset animation; not independent platform telemetry |
| Damage / aftermath | `drawDamage`, `drawEnvironmentalAftermath`, `burningSite`, `smolderingSite` | Four persistent `damage_events[]` plus 13 timed `aftermath_states[]` | Persistent damage markers, deterministic fire/smoke effects and per-frame coverage | Phase 2B connected for the original source-page damage/aftermath schedule; no new damage simulation is invented |
| Terrain / strategic map layers | `drawBase`, `drawTerrain`, `drawFrontControl`, `drawObstacles`, `safeMapLayer`, `mapLOD` | Five exact `strategic_map_layers[]` SVG paths, 12 `strategic_terrain_labels[]`, front regions, obstacles and trenches | Path2D landmass/territory overlays, source terrain labels, regional control and defensive geometry | Phase 6 connected for original landmass/territory shapes and labels; the separate terrain relief sample is still not a complete source topography transfer |
| Weather | No authoritative weather simulation found in the audited source systems | No source weather contract | Documentary `drawWeather` | Renderer-added only; never present as an AMOS simulation fact |
| Audio | `playBattleCue`, `updateBattleAudio`, `scenePlaybackRate` | 16 source-backed presentation cue timestamps plus four `audio_profiles[]` preserving frequency sweep, duration, gain, waveform, filter and noise parameters | Profile-driven deterministic WAV synthesis and generated ambience | Phase 7 connected for original WebAudio cue profiles; source HTML contains no recorded field-audio/music asset library |
| Documentary camera / narration | Source map focus and chapter/operation records | Chapter and event text | Documentary shot plan, story cards, titles and camera | Documentary-specific; presentation layer, not simulation parity |

## Phase 1 implementation completed in code

1. `buildEventSequencePlan()` now prefers each facility's exported `campaign.contact / assault / finish` interval. It no longer waits for a facility status/control event to happen before planning a local scene.
2. Single-facility engagements are retained. A second facility changing state within the 0.15-day grouping window is no longer a prerequisite. Facility status/control events outside a planned interval are also retained; events inside an interval do not replace the source campaign plan.
3. Each local sequence maps the approach phase from contact to assault, then maps the active engagement phases from assault to finish. The original HTML local scene is therefore sampled at changing source campaign times, rather than repeatedly rendering one frozen anchor time.
4. The source-page authority and `source_ref` are exposed through `__amosGetActiveFacilityScene()`.
5. The renderer writes a sidecar `<output>.frame-audit.json` with one record for every captured frame (presentation time, campaign time, scene, facility, phase, source time, original-SVG usage and fallback marker), plus per-facility frame counts and source provenance.

## Phase 2A implementation completed in code

1. The original HTML exporter now emits 25 `operational_assets[]` trajectories from `drawLandingFleet`, `drawOperationalAssets` and `drawFleetReturn`.
2. The export covers the source-page landing transport groups and landing craft, aircraft, surface vessels, rail-artillery trains and the three returning vessels.
3. Every record carries a canonical D+ start/end window, source path points, asset kind/faction, `amos_source_presentation` authority and a precise `source_ref`.
4. The campaign schema validates the new optional collection without invalidating older campaign JSON files.
5. The Canvas renderer draws source-path trails and moving asset glyphs at the matching campaign time. The frame audit records active asset IDs and per-asset frame counts only on strategic frames, not while a local SVG cutaway obscures the strategic map.
6. The browser smoke test exercises the real HTML export, schema validation, asset category coverage and a time-window probe for the AMOS interceptor.

**Authority boundary:** these trajectories reproduce the original HTML's displayed asset animation. They are not upgraded into authoritative combat outcomes, actual platform telemetry, weapon launches or damage records.

## Phase 2B implementation completed in code

1. The source exporter now emits four persistent damage markers from `drawDamage`: ammunition-depot explosion, factory production-line destruction, coastal-artillery loss and harbor wreckage.
2. The exporter emits 13 time-window aftermath states from `drawEnvironmentalAftermath`: fuel-reserve fire/smoldering, factory fire/smoldering, shipyard drydock fire/smoldering and shipyard engineering-area fire/smoldering.
3. `damage_events[]` and `aftermath_states[]` are schema-validated optional collections; they retain exact canonical time windows, coordinates, source authority and `source_ref`.
4. The Canvas renderer draws persistent damage markers and deterministic fire/smoke/smoldering effects. The frame audit records active aftermath and damage IDs on strategic frames, excluding local SVG cutaways.
5. Playwright smoke coverage verifies the exported event/state counts and probes a burning interval plus the persistent ammunition-depot explosion at their source times.

**Authority boundary:** these are faithful exports of the source HTML's damage/aftermath presentation schedules. They do not create new damage calculations, casualties, fire spread or facility-control changes.

## Phase 2C implementation completed in code

1. The exporter now includes every source `defenseSites[]` record with its original name, kind, tier (`defenseSiteTier`), region assignment and sampled owner/control timeline (`defenseSiteControl`).
2. It exports every map region with source center, site count and per-sample ownership counts/dominant/mixed state from `regionOwnership`.
3. It exports all source obstacle belts/minefields and trench rectangles with the original visibility windows (the first six obstacle items disappear after legacy D+070; the first four trench items disappear after legacy D+022).
4. The Canvas renderer displays regional control rings, tiered site markers, obstacle belts and zoomed trench geometry. The frame audit records defensive-site/region counts and active obstacle/trench IDs on strategic frames.
5. Playwright smoke tests validate source record counts, ownership values, region coverage and a source-time obstacle probe.

**Authority boundary:** site ownership is sampled from the original `defenseSiteControl` function. Obstacles/trenches are source geometry and visibility windows. No new defensive line, capture event or tactical outcome is invented.

## Phase 3 implementation completed in code

1. The exporter now emits 51 `support_activities[]` records from `drawCombinedSupport`: aircraft routes, repeated artillery streams, naval routes, landing-group routes and source-page impact markers.
2. Repeated support animations retain their original period and phase offsets instead of being flattened into a single static cue.
3. Seven source combat zones, six staged Wolf Fang encirclement line segments and five source combat-phase labels are exported with canonical time windows.
4. The Canvas renderer animates support paths/markers, displays active combat zones and progressively draws encirclement lines; the per-frame audit records active IDs.
5. Playwright smoke coverage checks source authority, path/time fields, support activity windows, combat-zone windows and encirclement activation.

**Authority boundary:** all new records are tagged `amos_source_presentation`. They reproduce the original HTML's combined-support and combat visualization schedule. They are not upgraded into authoritative weapon launches, hit confirmations, damage, or new casualty outcomes.

## Phase 4 implementation completed in code

1. Unit keyframes now preserve hidden/landing state, movement phase, formation ID and planned arrival in addition to status, combat/moving/suppressed/dead/surrendered/escaped, strength and personnel loss.
2. The exporter emits exact `unit_milestones[]` for movement start/end, combat start/end, suppression start/end, retreat start, isolation and terminal destroyed/surrendered/escaped outcomes.
3. Terminal outcomes are derived from the original deterministic unit-state logic, including ammunition-depot and shipyard terminal states and Wolf Fang surrender/escape/encirclement branches; they are not inferred from generic visual cues.
4. The Canvas renderer shows a short source-position pulse at the exact milestone time. The frame audit records active milestone IDs on strategic frames.
5. Playwright smoke coverage checks milestone density/types, state-field completeness, source authority and an exact suppression-time probe.

**Authority boundary:** these milestones use `amos_simulation_state` and source unit references. They represent the deterministic state machine, not independent shot-by-shot hit telemetry.

## Phase 5 implementation completed in code

1. All 18 source facility plans now emit exact contact, assault (when non-zero), finish and campaign-end milestones.
2. Each milestone records the exact source time, facility position, state text, owner before/after and whether control changed.
3. Each facility also emits piecewise-constant state/control windows from campaign start through the final state, including explicit no-direct-assault support facilities.
4. The Canvas renderer uses exact facility state windows for marker ownership/status instead of relying only on half-day keyframes; it displays exact facility milestone pulses and records them in the frame audit.
5. Playwright smoke coverage validates all facility windows and checks the ammunition depot's contact/assault/finish times against its source plan.

## Phase 6 implementation completed in code

1. The exporter now carries the five original `drawBase` landmass/territory SVG paths with their exact source geometry, fill, stroke, opacity and source-time windows.
2. It carries all 12 original base/terrain labels from `drawBase` and `drawTerrain`, preserving coordinates, source time windows, font size and color.
3. The Canvas renderer draws the source SVG paths with `Path2D` over the terrain background and uses the source label styling at strategic zoom.
4. The frame audit records active source map-layer and terrain-label IDs.
5. Playwright smoke coverage verifies all five map paths, all 12 labels, source provenance and the time activation of the military and AMOS counterattack areas.

**Authority boundary:** the original territory/landmass geometry and labels are now transferred. The independent terrain relief sample is still a separate visual asset; this phase does not claim the source HTML has a complete heightmap/topographic mesh.

## Phase 7 implementation completed in code

1. The exporter now includes all 16 source battle-audio cue timestamps and four exact `playBattleCue` profiles (`air`, `naval`, `impact`, `artillery`).
2. Profiles preserve start/end frequency, duration, peak gain, oscillator waveform, low-pass filter frequency and whether the source uses a noise oscillator.
3. The WAV renderer now synthesizes cues from those source profiles, including exponential frequency sweeps, source-style gain envelopes and deterministic noise in place of `Math.random()`.
4. The existing generated wind/ambience bed remains separate from the source cue layer; the source HTML does not contain recorded music or field-audio assets.
5. Playwright smoke coverage checks all 16 cue timestamps, all four profiles and the profile-driven synthesis path.

## Phase 8 implementation completed in code

1. The original `drawLandingFleet` now exports all three transport groups and all nine individual landing-craft routes.
2. The original `drawFleetReturn` now exports the three surviving AMOS vessels returning toward the northern sea area.
3. Each activity preserves separate movement-end and visibility-end times, so vessels stop at the source destination but remain visible for the original display window.
4. The shared support renderer draws the fleet/landing routes with naval and landing-craft glyphs; the source activity count is now 51 and the frame audit records their active IDs.
5. Playwright smoke coverage checks the main transport group, a landing craft and the returning flagship at their source time windows.

## Phase 9 implementation completed in code

1. The original chapter `cam` triplets are now exported as structured `{x,y,zoom}` camera cues with the original chapter source reference.
2. The schema validates the optional camera object while remaining compatible with older campaign JSON files.
3. The documentary shot planner consumes the chapter framing cues and passes them to the existing smoothed camera director.
4. Chapter camera cues guide only framing. They do not import the original HTML's colors, typography, icons, UI, map treatment or visual style; the documentary presentation remains independently art-directed.
5. Playwright smoke coverage checks the chapter camera count, coordinate validity, source provenance and camera-director wiring.

## Important interpretation rules

- `facility.campaign` is an explicit source-page campaign plan. It is not a newly simulated result and must not be re-labelled as a casualty or weapon-impact event.
- Facilities with `assault: 0` or invalid/non-positive engagement windows are not scheduled as direct local assaults. Their support, remote-fire or aftermath behavior must be represented by their actual source events in later phases. The current source page defines 18 facility campaign plans: 16 have valid non-zero assault windows; medical and rescue are explicitly marked `assault: 0` and therefore rely on their actual state/control events rather than an invented direct assault.
- A source SVG being accepted is not enough. The frame audit must show non-zero source-SVG frames for the intended facility, and visual acceptance must confirm defenders, attackers, movement and local effects in the captured frames.
- `amos_presentation_only` cues remain presentation cues. They must never be upgraded to authoritative combat damage.
- Missing source telemetry must remain an explicit gap. Do not invent a fleet route, support mission, damage level, weather condition or combat result.

## Remaining Phase 1 acceptance gates

- [x] Run the renderer smoke workflow after the scheduler changes (latest Phase 1 run passed; Phase 2A run pending).
- [ ] Confirm real exported campaign data produces single-facility and multi-facility schedule entries.
- [x] Confirm the synthetic contract maps D+053 to D+063 continuously and preserves source provenance.
- [ ] **Deferred to final integrated release:** render the ammunition-depot sample and inspect its frame-audit sidecar; per-phase PC rendering is not required.
- [ ] **Deferred to final integrated release:** inspect a second facility's actual captured frames.
- [x] No intermediate full 15-minute render is required; use CI as the development gate.

The automated source/export/schema/browser/diagnostics checks are the development gate for Phase 1. Manual MP4 visual acceptance is intentionally deferred until the consolidated final release, after the remaining systems are implemented. The remaining missing systems in the table are subsequent implementation work, not completed functionality.


## Phase 10 — native documentary local tactical presentation

1. The source-page bridge exports structured tactical unit positions/states, tagged route points, selected fire/smoke cues, defensive markers and source-scene geometry primitives/labels with campaign time, legacy source time, `authority: amos_source_presentation` and per-record `source_ref`.
2. Geometry primitives are extracted from the active source scene group (paths, rectangles, polylines, lines, circles, ellipses and text labels). The documentary renderer rebuilds those records using its own Canvas palette and line language; it does not embed the original SVG artwork or reuse its source styling.
3. Dedicated source geometry is now covered for the ammunition depot, factory, power station, shipyard, airbase and enemy headquarters, alongside 13 distinct support-facility layouts. The model records source group scale where present and presentation roles for runways, docks, building footprints, trenches, defensive rings, linear features, filled areas and point features.
4. The local tactical schema validates the geometry contract. The frame audit records geometry-bearing frames, primitive totals, and per-facility primitive totals/maxima. Playwright coverage now checks 20 local-scene variants and asserts that runway, dock, building-footprint, trench, defensive-ring and label roles are present.
5. Authority boundary: this is source-page presentation geometry and scripted tactical display data. It is not surveyed geography, an independent combat simulation, confirmed casualties, or authoritative weapon-impact telemetry.
6. Remaining work: improve architectural classification/label fidelity, ensure every scheduled local battle has source-backed timed content, and visually inspect short captured MP4 samples. CI acceptance is not visual acceptance.


## Phase 12 implementation update

1. Every authoritative unit/facility event is compared against all source chapter timestamps.
2. The nearest chapter is linked only when the source-time gap is at most seven campaign days; otherwise the event is listed as unassigned.
3. Each chapter receives a coverage row with event IDs and separate unit/facility authority counts, including empty rows for chapters without nearby authoritative events.
4. The association records `nearest_chapter_by_source_time` and preserves the event authority/source reference. It does not assert semantic causality or generate narration.
5. Export-time validation and Playwright smoke checks enforce complete one-to-one accounting and consistent per-chapter totals.


## Phase 2 implementation update — event-driven camera director

- Chapter establishing/framing shots continue to use source chapter camera hints only as camera geometry; the documentary visual language remains independently authored.
- Event inserts now originate from `simulation_event_timeline[]`, preserving the exact source event ID, authority, source reference, actor coordinates and actor focus.
- When Phase 1 provides a temporal chapter link, the shot retains the chapter ID and mapping method as context; no semantic or causal relationship is inferred.
- A camera-plan audit lists selected and unselected authoritative events and reconciles per-chapter source links against selected event shots.
- The renderer captures active shot metadata per frame and audits whether each selected event shot was actually present in the rendered frame sequence.
## Phase 3 — cinematic defensive-depth rendering foundation

- The documentary Canvas now styles each exported defensive line by its explicit source-page class: warning line, main defensive line, depth line, support line, facility perimeter and final defensive line.
- Each line retains the original exported vertices and activation window. The renderer adds only restrained layered stroke treatment (shadow, structural core and edge highlight); it does not add or relocate defensive geometry.
- Source trench rectangles are rendered as recessed, layered cutaways inside their exact exported bounds. Their source visibility windows are unchanged.
- The defensive-work probe now reports active line IDs/classes, trench and obstacle coverage, site/region totals and source-reference validity. The MP4 frame audit records which defensive lines and classes actually appear in strategic frames.
- Authority boundary: these line/trench/site layouts are source-page presentation geometry (amos_source_presentation), not surveyed terrain or new simulation telemetry. No connections, extra bunkers, firing arcs, defensive outcomes or tactical events are inferred.
- This is the first visual foundation slice of Phase 3, not final 4K visual acceptance. The next slice can build on this without changing the authoritative source data.
