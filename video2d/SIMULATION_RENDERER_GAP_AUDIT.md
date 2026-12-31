# AMOS Simulation → Documentary Renderer Gap Audit

**Audit date:** 2026-12-31  
**Compared source:** `main/AMOS_Frozen_Bastion.html` (authoritative source-page implementation)  
**Compared renderer:** `feature/2d-documentary-studio` — `video2d/index.html`, `video2d/render/render-campaign.cjs`, `video2d/campaign.schema.json`, and the source-page export adapter on the feature branch.  
**Purpose:** identify which original AMOS systems and dynamic behaviours reach the exported documentary, which are only partly represented, and which are absent. This is a source/code-path audit, not a claim that a finished MP4 has been visually verified.

## Executive finding

The documentary is **not yet a complete rendering of the original AMOS simulation**. It is a separate Canvas presentation that reconstructs a subset of strategic state from export JSON. Since Phase 10, local cutaways consume a structured source-time tactical presentation model and redraw it in documentary Canvas styling; original HTML SVG artwork is no longer embedded in captured frames.

The biggest gap is not simply missing local map artwork. It is the missing connection between several original simulation/presentation systems and the documentary timeline:

1. The exporter samples unit states and facility states, but does not export the complete event stream of the original strategic combat, damage, support, and aftermath renderers.
2. Local facility battle scenes are available through the source-page SVG bridge, but the documentary only requests them when its facility-cutaway scheduler is activated by qualifying facility state/control events. A local battle can therefore exist in the HTML without becoming a documentary scene at the right point in the battle.
3. The current renderer smoke test proves that source SVG can be produced and accepted by the Canvas bridge. It does **not** prove that every local scene is selected at the correct time, that its battle sequence is visible in final video frames, or that all original strategic systems are represented in the MP4.

Therefore the recent successful CI result must not be interpreted as proof that the original simulation has been fully transferred.

## System-by-system comparison

Status meanings:
- **Largely covered:** the main data and visible behaviour are present, with some presentation differences.
- **Partial:** some state or visual representation is present, but meaningful original behaviour or detail is missing.
- **Missing from documentary data/render path:** the original page has a dedicated system, but the exporter does not carry its state/events and the documentary does not reproduce it as an equivalent system.
- **Renderer-added:** the documentary has its own effect, but it is not driven by an equivalent original AMOS simulation system.

| Original AMOS system | Original HTML implementation | Current documentary path | Audit status |
|---|---|---|---|
| Campaign clock and time conversion | Legacy campaign time, canonical day conversion, playback and scene-rate handling | Canonical D+001..D+210 samples, timeline and interpolation | **Largely covered** |
| Chapters and campaign operations | Chapter records, operation cause/action/result/effect, phase/narrative functions | Exported as `chapters`, `events`; story planner displays operation fields | **Partial** — text is represented, but source-page narrative/UI context and full chapter sequencing are not a one-to-one recording |
| Strategic unit movement | Unit movement timing, routes, position interpolation, retreat/escape and movement stages | Unit keyframes, movement route and Canvas movement traces | **Largely covered** for exported strategic coordinates |
| Unit combat state | Combat start/end, combat power, suppression, unit status and strategic combat drawing | Sampled state booleans and a small set of transition markers | **Partial** — no complete combat exchange/event chronology or original combat-layer reproduction |
| Casualties, surrender, escape and suppression | Personnel-loss functions, dead/surrendered/escaped/suppressed states and damage display | Sampled personnel loss and state flags; transition markers for some changes | **Partial** — summary state is present, but the original loss/damage presentation and event detail are not fully transferred |
| Strategic defensive works | Defense lines, defense-site tiers/types, control state, region/site grouping, front control and obstacles | All source defensive sites with type/tier/region and sampled ownership; eight front regions; 21 obstacle/minefield belts; 35 trench rectangles; Canvas rendering and frame coverage | **Largely covered for exported source fields** — detailed tactical geometry and visual MP4 acceptance remain open |
| Facility status and ownership | Facility campaign plans, facility status/control, damage and dedicated facility scenes | All 18 facility plans export contact/assault/finish milestones and piecewise status/control windows; scheduler uses source intervals | **Largely covered for timing/control fields** — local tactical presentation and final cutaway visibility still require acceptance |
| Local facility tactical battles | Dedicated depot/factory/power/shipyard/HQ/airbase and other facility layouts; local defenders, attack groups, movement phases and local fire effects | 20 tested scene variants; six major scene families plus 13 distinct support layouts; source geometry, labels, routes, units and effects redrawn in documentary Canvas | **Partial / critical gap** — source scripts remain presentation-only; timing/content coverage and captured MP4 visual acceptance remain open |
| Firefights, bombardment and local impacts | Strategic combat drawing plus scene-specific local fire-effect schedules and tactical attack-group scripts | 51 combined-support activities, seven combat zones, six encirclement segments, five combat-phase labels and selected local timed effects | **Partial** — this preserves source presentation chronology, not a complete weapon-launch/hit/damage event stream |
| Landing fleet and fleet return | Dedicated landing-fleet and fleet-return drawing functions | Three transport-group routes, nine landing-craft routes and three returning-vessel routes with separate movement/visibility windows | **Largely covered for source presentation trajectories** — not independent vessel telemetry |
| Combined fire support | Dedicated combined-support rendering and timed support/impact presentation | 51 source-timed combined-support activities are exported, animated and frame-audited | **Partial** — source activity display is transferred; confirmed weapon launches/hits are not claimed |
| Aircraft, vessels and rail artillery | Dedicated operational-asset rendering for aircraft, vessels and rail artillery | 25 source-page operational-asset trajectories, including aircraft, surface vessels, landing craft and rail-artillery assets, are exported and rendered | **Partial** — scripted source trajectories, not independent platform telemetry |
| Damage and environmental aftermath | Damage layer plus persistent burning, smoke and smoldering aftermath | Four persistent source damage markers and 13 timed burning/smoldering states are exported and rendered | **Partial** — limited source presentation markers, not a complete damage simulation/event stream |
| Terrain and strategic map layers | Original base, terrain, region details, front control, obstacles and map LOD | Five original base landmass/territory paths and 12 source labels are exported; separate Antarctic terrain relief is drawn in Canvas | **Partial** — base geometry/labels are transferred, but full source topographic relief and surveyed geography are not present |
| Weather | No equivalent authoritative weather simulation/state export identified in the source-page systems audited | Documentary has its own `drawWeather` presentation routine | **Renderer-added** — must not be described as an original AMOS weather simulation |
| Audio and battle cues | Original playback cue list and browser-generated battle sounds | 16 source cue timestamps and four playback profiles are exported; deterministic WAV synthesis renders them with separate documentary ambience | **Partial** — cue profiles are source-backed, but full scene-specific synchronization and recorded field audio/music are absent |
| Documentary camera, narration and title treatment | Original HTML has interactive map focus/zoom and UI narration; it is not a documentary edit timeline | 35 chapter camera cues feed the shot planner; structured story cards, chapter sequencing and title/end cards are documentary-specific | **Partial / documentary-specific** — camera framing is connected, but full narration and end-to-end narrative/visual acceptance remain open |

## Data-contract audit

The campaign schema declares 16 top-level fields:

- Metadata: `schema_version`, `source`
- Campaign and timeline: `campaign`, `timeline`
- Narrative: `events`, `chapters`, `phases`, `operations`
- Strategic state: `units`, `facilities`, `defenses`, `routes`
- Derived events/cues: `battle_events`, `world_events`, `audio_cues`, `visual_cues`

The current runtime reads the main campaign/timeline, narrative, strategic-state, and event/cue collections. However:
- `operations` is duplicated into `events` and the story planner reads the latter; the separate field is not an independent rendered system.
- `schema_version` and `source` are metadata, not visual systems.
- The presence of a field in the schema does not mean that every source-page behaviour has been exported. In particular, the schema has no full collections for landing fleets, fleet return, combined-support missions, aircraft/vessels/rail-artillery state, damage/aftermath, front-control/site ownership, or scene-local attack-group timelines.

## Local-scene timing and trigger status after Phase 1 / Phase 10

Before Phase 1, local cutaways were primarily triggered by qualifying facility status/control events. That implementation could miss a single-facility battle or sample its tactical scene after the source sequence had already advanced.

Phase 1 changed the scheduler to prefer each facility's exported `campaign.contact / assault / finish` interval, retain single-facility engagements, and map the local source clock continuously from contact → assault → finish. Out-of-window facility state/control events remain eligible as separate inserts. The browser smoke test covers a single-facility interval and a synchronized multi-facility sequence.

Phase 10 changes the visual data path: the source page now returns structured source-time tactical presentation records, and the documentary Canvas redraws them independently. The original source SVG is no longer used as the captured local-scene artwork.

Remaining limitations:
- Only the 16 source facility plans with valid non-zero assault windows are direct-assault cutaways. Medical and rescue remain support facilities; the renderer must not invent direct attacks on them.
- Local tactical squads, routes and timed fire cues are scripted source-page presentation data, not authoritative simulation-unit telemetry, independently confirmed casualties or weapon-impact records.
- The smoke test verifies scene-model export, schema validity, distinct layouts for thirteen support facilities, and the Canvas setter. It does not yet prove that every actual campaign interval produces a continuous native-scene frame sequence in a final MP4.
- The five major facilities still need complete source-backed architectural detail in the native renderer, and final MP4 pixels still require consolidated visual acceptance.

The original trigger/timing defect is therefore closed at the scheduler-contract level, but complete local-battle fidelity and visual acceptance remain open.

## What the recent CI test proves — and what it does not

The current smoke test:
- checks source-page local tactical scene export for five named scenes and thirteen generic facility IDs;
- checks that the returned structured model contains source-time tactical units, routes, defensive markers and timed fire/smoke cues;
- verifies thirteen distinct support-facility building layouts and facility-specific source references;
- validates the model against `local-tactical-presentation.schema.json` and checks that the documentary Canvas setter accepts it;
- checks the renderer package and other smoke-test conditions.

It does **not**:
- assert that every local scene is activated by the actual campaign event schedule;
- compare the cutaway schedule against the source-page local battle phase intervals;
- assert that all local attack-group movements and fire-effect windows appear in the captured frame sequence;
- inspect the pixels of final MP4 frames to confirm that native documentary tactical units/routes and facility-specific structures are visible;
- validate the full strategic fleet, support, damage and aftermath systems.

Thus CI success is a useful integration check, not a complete visual-parity acceptance test.

## Priority gap list

### P0 — must be solved before another full-length render

1. **Completed (audit baseline):** build a source-to-renderer event coverage inventory for every original HTML layer and scene system. See `SOURCE_RENDERER_MAP.md` and this gap audit.
2. **Completed first pass:** drive local facility scenes from their own source-page battle intervals and facility campaign timing, not only from sampled facility status/control changes. The scheduler now uses contact/assault/finish intervals.
3. **Partially completed:** preserve continuous local-scene source-time sampling through attack/defence phases. The time mapping is connected, but scene-specific timed content still needs coverage validation.
4. **Completed:** add a render-frame audit for active source scene, facility ID, phase, source time, source authority/reference and SVG/fallback status.
5. **Not yet visually accepted:** render and inspect short MP4 samples for the ammunition depot and at least one other facility, verifying defenders, attack groups, movement and local effects. CI smoke is not a substitute for this visual gate.

### P1 — restore missing strategic systems

6. **Completed first pass:** export/render landing fleet and fleet-return trajectories (3 transport groups, 9 landing craft, 3 return vessels).
7. **Completed first pass / partial authority:** export/render 51 combined-support activities and 25 operational-asset trajectories; these remain source presentation paths, not independent telemetry.
8. **Partially completed:** export/render persistent damage and aftermath (4 damage markers, 13 timed burning/smoldering states); the source event stream is not exhaustive.
9. **Completed first pass:** export/render all source defensive sites, eight front regions, 21 obstacle/minefield belts and 35 trench rectangles.
10. **In progress / partial:** preserve strategic combat chronology with 51 support activities, seven combat zones, six encirclement segments and five phase labels, indexed as 69 source-presentation windows with per-event frame audit; a complete authoritative exchange/weapon-hit stream is still absent.

### P2 — parity and polish

11. **Partially completed:** compare/rebuild the source strategic map stack; five base paths and 12 labels are transferred, while full relief/topographic parity remains open.
12. **Partially completed:** 16 source audio cue times and four profiles are exported and rendered with deterministic WAV synthesis; full local/strategic synchronization and recorded field audio remain open.
13. **Completed first pass, visual acceptance pending:** all 18 facility plans and their source intervals are covered by the scheduler/diagnostics; 20 local scene variants are covered by Playwright. Final MP4 samples still need visual inspection.

## Audit conclusion

The present renderer is a **partial campaign visualization**, not yet a complete AMOS simulation-to-documentary renderer.

The remaining acceptance-critical gaps are:
- P0 short MP4 visual acceptance for the ammunition depot and at least one other facility; CI smoke alone does not close this gate.
- Full timed local-scene content coverage for every scheduled facility battle; source-page squads/routes/effects remain presentation scripts, not independent simulation telemetry.
- A complete authoritative strategic combat exchange and weapon-hit/damage event stream; current support, combat-zone and encirclement records preserve source presentation chronology only.
- Exhaustive persistent damage/aftermath coverage beyond the four markers and 13 timed burning/smoldering states currently exported.
- Full source terrain relief/topographic parity, complete audio-to-scene synchronization, and finished narration/story acceptance.

The next implementation phases should be based on this audit. During development, GitHub Actions source/export/schema/browser/diagnostics checks are the acceptance gate. The user has explicitly deferred all PC-side MP4 visual review and the next full 15-minute render until the consolidated final release, when the implemented systems can be checked together.

## Phase 8 implementation update — 2026-12-31

- The source landing fleet now exports three transport-group routes and nine landing-craft routes.
- The source fleet-return sequence now exports all three surviving AMOS vessels with the original 86–91 visibility window and 86–90 movement window.
- Support activity count increases from 36 to 51; the schema includes separate movement-end and visibility-end values.
- Playwright checks source-time activation for a transport group, a landing craft and the returning flagship.

## Phase 9 implementation update — 2026-12-31

- Original chapter camera framing triplets are exported as structured x/y/zoom cues with chapter source refs.
- Documentary shot planning consumes those cues through the smoothed camera director.
- Camera framing is the only reused source element here; the documentary visual language remains independent from the HTML UI, colors, typography and map styling.
- Browser smoke coverage validates chapter camera density, source provenance and renderer wiring.

## Phase 8 implementation update — 2026-12-31

- All three source transport groups, nine individual landing-craft routes and three returning-vessel routes are included in the shared support timeline.
- Movement-end and visibility-end times are preserved independently; source-time probes verify launch/return windows.

## Phase 7 implementation update — 2026-12-31

- All 16 original source battle-audio cue timestamps are exported.
- Four source `playBattleCue` profiles are exported with frequency sweep, duration, gain, waveform, filter and noise settings.
- WAV synthesis now follows these source profiles and replaces nondeterministic `Math.random()` noise with reproducible per-sample noise.
- The generated wind/ambience bed remains a separate documentary sound layer; no recorded music or field-audio assets are claimed.
- Playwright smoke checks cue/profile coverage and profile-driven synthesis wiring.

## Phase 6 implementation update — 2026-12-31

- Five exact original `drawBase` SVG paths are now exported with their source styles and activation windows.
- All 12 original `drawBase`/`drawTerrain` labels are exported with source positions, colors and font sizes.
- The Canvas renderer draws the source paths through `Path2D` and records active map layers/labels per frame.
- Playwright smoke coverage verifies map layer count, label count and source-time activation for the military/counterattack regions.
- Complete topographic relief remains a separate known gap; this phase transfers original territory/landmass geometry, not a fabricated heightmap.

## Phase 5 implementation update — 2026-12-31

- All 18 facility plans now export exact contact, assault (where applicable), finish and campaign-end milestones.
- Milestones retain before/after owner, control-changed flag, status text, map position and source provenance.
- Piecewise-constant facility status/control windows cover the full campaign, including facilities explicitly marked as having no direct assault.
- The Canvas facility marker uses these exact windows instead of relying solely on sampled half-day status states; exact milestone pulses are frame-audited.
- Playwright checks the source plan's ammunition-depot contact/assault/finish boundaries.

### Phase 4 extension — unified authoritative simulation event chronology

- Unit state milestones and facility contact/assault/finish/control milestones are compiled into `simulation_event_timeline[]`.
- Each event retains actor ID/name, event type, coordinates, status, source reference and a bounded visibility window.
- Authority remains separated: `amos_simulation_state` for unit state transitions and `amos_facility_state` for facility/control transitions. Presentation-only fire/support cues are intentionally excluded.
- The renderer records per-event frame counts and expected/covered/unseen totals with a coverage ratio. During facility cutaways, a facility event counts as visible only when the matching facility is on screen.
- This is an auditability improvement, not an expansion of the underlying combat simulation or a claim of verified weapon hits.

## Phase 4 implementation update — 2026-12-31

- Unit state keyframes now include hidden/landing flags, movement phase, formation ID and planned arrival in addition to the existing combat/status/strength/personnel-loss fields.
- Exact unit milestones now cover movement/combat boundaries, suppression windows, retreat/isolation and terminal destroyed/surrendered/escaped outcomes.
- Terminal outcome timing is derived from the original deterministic unit state machine, including Wolf Fang branches and facility-specific terminal conditions.
- The Canvas renderer displays milestone pulses at source positions; frame audit records active milestone IDs.
- Playwright smoke coverage validates milestone count/types, complete state fields, source authority and exact suppression-time activation.


The Phase 3 strategic combat chronology is now compiled into a unified, time-sorted 69-window index: 51 support activities, 7 combat zones, 6 encirclement segments and 5 phase labels. The renderer records per-event frame counts plus expected/covered/unseen totals and a coverage ratio. This is a source-presentation coverage audit, not a verified weapons-hit or combat-results record.
## Phase 3 implementation update — 2026-12-31

- The exporter now carries 51 source-page combined-support activities, including aircraft, artillery streams, naval routes, landing-group routes and impact markers.
- Cyclic activity period/phase offsets are preserved for repeated source-page artillery and naval-impact animations.
- Seven combat zones, six staged Wolf Fang encirclement lines and five combat-phase labels are exported and rendered.
- Frame-audit records active support activities, combat zones, encirclement segments and phase labels.
- All records are tagged `amos_source_presentation`; they do not create authoritative weapon launches, hits, damage or casualties.

## Phase 2C implementation update — 2026-12-31

- All source defensive sites are now exported with kind, tier, region, coordinates and sampled control owner.
- All source map regions are exported with defensive-site counts and time-sampled ownership counts/dominant/mixed state.
- All obstacle belts/minefields and trench rectangles are exported with the original time-based visibility rules.
- The Canvas renderer draws regional control rings, individual tiered site markers, obstacles and zoomed trenches. The per-frame audit records source coverage.
- Playwright smoke coverage checks defensive record counts, ownership values, region coverage and obstacle activation at source time.

## Phase 2B implementation update — 2026-12-31

- The source exporter now carries four persistent damage markers and 13 timed burning/smoldering states from the original `drawDamage` and `drawEnvironmentalAftermath` layers.
- The schema and Canvas renderer consume these collections; frame-audit records include active aftermath-state and damage-marker IDs on strategic frames.
- Browser smoke coverage checks source authority, source refs, time windows and the active fuel-reserve fire/ammunition-depot explosion probes.
- These remain `amos_source_presentation` records. They do not invent damage propagation, casualties, new destruction events or authoritative facility-state transitions.

## Phase 2A implementation update — 2026-12-31

- The original exporter now emits 25 source-backed operational asset trajectories covering landing transport groups/craft, aircraft, vessels, rail artillery and returning vessels.
- The schema and Canvas renderer consume `operational_assets[]`; the renderer interpolates along source path geometry and only displays assets inside their exported source time windows.
- Per-frame audit records active operational asset IDs and per-asset frame counts on strategic frames. Local tactical cutaways are excluded from the asset-visible count because they cover the strategic map.
- Browser smoke coverage now checks asset kinds, time windows, source refs and renderer/probe wiring.
- All these records are tagged `amos_source_presentation`: they reproduce source HTML animation, not authoritative independent platform telemetry or additional battle outcomes.

## Phase 1 implementation update — 2026-12-31

The first corrective implementation has now been committed on the feature branch:

- The scheduler prefers the exported source-page `facilities[].campaign.contact / assault / finish` intervals.
- Single-facility engagement windows are scheduled; they no longer depend on a second facility changing state nearby.
- The source local-scene time advances in two source-backed segments: contact → assault during the approach phase, then assault → finish during the active engagement phases. It no longer remains frozen at one group anchor time.
- Facility state/control events outside a planned engagement interval remain eligible as separate inserts; they do not replace the planned engagement window.
- The active-scene bridge exposes source authority and `source_ref`.
- The render loop writes a per-frame coverage sidecar, `<output>.frame-audit.json`, with one record per captured frame (presentation time, campaign time, scene, facility, phase, source time, original-SVG/fallback marker) and per-facility provenance summaries.
- Synthetic contract checks now cover a single facility interval (D+053 to D+063) and preservation of a non-assault facility's later state event.

**Verification boundary:** JavaScript syntax, schema parsing, and isolated source-interval contract checks have passed in the current development session. The full Playwright smoke workflow and actual short MP4 visual acceptance have not yet been confirmed. This update therefore closes part of the scheduler/data-mapping defect, not the complete P0 acceptance gate.


## Phase 10 update — native local tactical presentation

- The source HTML tags local tactical unit markers and selected attack-route geometry. The documentary bridge samples those records at the requested source time and emits `amos.local-tactical-presentation.v1`.
- The model carries unit positions/states, route points, defensive markers, tagged facility footprints, timed local fire/smoke cues and a broader source-geometry primitive collection for the active facility scene, including source labels and presentation-role classification. Every record retains `amos_source_presentation` authority and a source reference.
- The renderer now reconstructs source geometry primitives (paths, rectangles, polylines, lines, circles, ellipses and text labels) using its own documentary Canvas styling. The original source SVG is not embedded or rasterized into the film. Six major scene families (depot, factory, power station, shipyard, airbase and enemy HQ) and 13 distinct support-facility layouts are covered by the bridge tests. Semantic presentation roles distinguish runway, dock, building footprint, trench, defensive ring, linear feature, filled area and point feature.
- The dedicated JSON Schema now validates geometry scale and primitive records. Playwright coverage checks 20 local-scene variants, including separate airbase exterior/interior cases and required geometry-role assertions. The frame audit records geometry-bearing frames and per-facility primitive totals/maxima.
- Remaining: geometry is still an extraction of the source page's designed presentation map, not real-world surveyed terrain. Semantic classification (perimeter vs trench vs dock/runway/building), complete label fidelity and full timed local-fire coverage need further work. Prove every scheduled scene has useful source-backed content and inspect captured MP4 frames. CI acceptance is not visual acceptance.


## Phase 1 implementation update — chapter/event coverage

- Added a temporal chapter association index for the unified authoritative simulation event timeline.
- Each event is linked to its nearest source chapter timestamp only within a seven-day campaign-time threshold; events outside the threshold remain explicitly unassigned.
- Per-chapter coverage rows report event IDs and separate unit-state/facility-state counts, including zero-event chapters.
- The mapping is explicitly temporal and does not invent semantic relationships, causes, narration or outcomes.
- Export validation and Playwright smoke tests check complete event accounting, unique IDs, source authority/reference preservation, exact time deltas and chapter totals.


## Phase 2 implementation update — camera/event synchronization

The shot planner now consumes the unified authoritative simulation timeline for unit and facility event inserts. It no longer builds its primary camera event list from separate battle/world event arrays. Selected inserts retain authority, source reference, event ID and source coordinates; Phase 1 chapter association is carried as temporal context only. Chapter camera hints remain framing cues and are not reused as documentary styling.

The camera director audit separates (1) all authoritative events, (2) curated event inserts selected under the minimum-spacing policy, and (3) selected inserts actually observed in rendered frames. Per-chapter coverage reconciles source-linked event counts with selected camera inserts. Frame audit rows include the active camera shot's source, event ID, chapter ID, authority and source reference. Events not selected by spacing remain visible in the audit rather than being treated as render failures.
