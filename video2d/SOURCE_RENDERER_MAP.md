# AMOS Source-to-Renderer System Map

**Status:** Phase 1 implementation baseline  
**Authority:** `AMOS_Frozen_Bastion.html` on this branch is the source-page implementation used by the renderer.  
**Renderer:** `video2d/index.html`, `video2d/render/render-campaign.cjs`, and `video2d/campaign.schema.json`.

This map separates source-page systems from documentary presentation. A source function existing in HTML does not mean its complete behavior is exported or rendered.

## System mapping

| System domain | Source-page data / functions | Export contract | Documentary consumer | Current state after Phase 1 work |
|---|---|---|---|---|
| Campaign clock | `campaignTimeAnchors`, `campaignDayFromLegacy`, `legacyFromCampaignDay` | `campaign`, `timeline`, canonical D+001..D+210 times | Timeline, interpolation, `setPresentationTime` | Largely connected; event timing still needs end-to-end validation |
| Chapters and operations | `chapters`, `campaignOperations`, `campaignPhases` | `chapters`, `events`, `operations`, `phases` | Story timeline, chapter cards and shot planner | Partial; data/text present, not a one-to-one copy of every source-page presentation layer |
| Strategic unit movement | `units`, `unitMovementTiming`, `unitState` | `units[].movement`, `units[].states[]`, `routes` | Strategic unit interpolation and movement traces | Largely connected for exported coordinates and keyframes |
| Unit combat | `unitState`, `unitCombatPower`, `unitSuppressionWindow`, `drawCombat` | Sampled combat flags and `battle_events` transition markers | Unit status and battle-event markers | Partial; full source combat exchange/rendering chronology is not exported |
| Casualties / surrender / escape / suppression | `unitPersonnelLoss`, `unitState`, source loss/status drawing | `personnel_loss`, state flags, six transition event types | Unit state display and event markers | Partial; source loss display and full event-level detail remain incomplete |
| Strategic defensive works | `defenses`, `defenseSites`, `defenseSiteTier`, `defenseSiteControl`, `regionOwnership`, `drawFrontControl`, `drawDefenses`, `drawObstacles`, `trenches` | `defenses[]`, `defense_sites[]`, `front_regions[]`, `obstacles[]`, `trenches[]` | Defense lines, tiered site glyphs, regional ownership rings, obstacle belts and zoomed trench geometry | Phase 2C connected for all source defensive sites and their sampled ownership, region control counts, obstacle windows and trench windows; the original source geometry/time windows remain authoritative |
| Facility state / ownership | `facilities`, `facilityCampaign`, `facilityState`, `facilityControl` | `facilities[].campaign`, `facilities[].states[]`, `world_events` | Facility markers, state labels, cutaway scheduler | Partial; campaign contact/assault/finish now drives the local-scene schedule |
| Local facility battles | Scene-specific tactical state, `enterScene`, `drawSceneFortifications`, scene draw functions, `__amosRenderLocalTacticalScene` | Facility campaign windows plus source-page SVG bridge | Per-frame source SVG cutaway | Phase 1 connected: single-facility windows included; source campaign time advances from contact to finish; source SVG provenance is audited |
| Firefights / bombardment / local impacts | `drawCombat`, `drawCombinedSupport`, scene-local fire-effect schedules | `support_activities[]`, `combat_zones[]`, `encirclement_lines[]`, `combat_phase_labels[]`, plus local scene source-time rendering | Animated source support routes/markers, active combat zones, staged Wolf Fang encirclement and phase labels | Phase 3 connected for the source-page combined-support presentation chronology; these are explicitly presentation schedules, not authoritative weapon-launch/impact telemetry or a complete simulated firefight log |
| Landing fleet / fleet return | `drawLandingFleet`, `drawFleetReturn` | `operational_assets[]` source-presentation trajectories with exact activity windows and source refs | Strategic asset renderer and per-frame asset audit | Phase 2A connected for the source-page displayed transport groups, landing craft and three returning vessels; these remain presentation trajectories, not authoritative vessel telemetry |
| Combined fire support | `drawCombinedSupport` | `support_activities[]` with 36 source-backed routes/markers, source windows, cyclic phase timing and source refs | Animated aircraft/artillery/naval/landing routes and impact markers | Phase 3 connected for the source-page displayed support activity timeline; not an independent fire-control/weapon telemetry model |
| Aircraft / vessels / rail artillery | `drawOperationalAssets` and source asset state | No dedicated asset-state export collection | Unit symbols only where represented as strategic units | Missing as a complete operational-asset system |
| Damage / aftermath | `drawDamage`, `burningSite` and facility state functions | No persistent damage/aftermath timeline | Facility state colours and limited transient effects | Missing as a persistent state timeline |
| Terrain / strategic map layers | `drawBase`, `drawTerrain`, `drawFrontControl`, `drawObstacles`, `safeMapLayer`, `mapLOD` | Map dimensions, coordinates, routes and defense polylines | Independent Canvas terrain and strategic overlays | Partial; original layer stack is not fully transferred |
| Weather | No authoritative weather simulation found in the audited source systems | No source weather contract | Documentary `drawWeather` | Renderer-added only; never present as an AMOS simulation fact |
| Audio | `playBattleCue`, `updateBattleAudio`, `scenePlaybackRate` | 16 source-backed presentation cue timestamps | Generated WAV cue synthesis and ambience | Partial; cues are not a complete source soundscape or scene-specific battle audio timeline |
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

1. The exporter now emits 36 `support_activities[]` records from `drawCombinedSupport`: aircraft routes, repeated artillery streams, naval routes, landing-group routes and source-page impact markers.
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
