# AMOS Phase 5 — Step 3: Long-campaign timeline rebuild

Status: **Complete in the Phase 5 development branch**  
Development branch: `phase-5-long-campaign-timeline`  
Base: `phase-5-map-visual-hierarchy` (no changes to `main`)

## User-approved campaign structure

| Campaign days | Operational period | Required activity |
|---|---|---|
| D+1–D+30 | Enemy landing and collapse of the outer defensive line | Naval approach, landing waves, air assault, multiple beachheads, communications disruption, withdrawal and rear-guard actions |
| D+31–D+65 | Defense in depth and strategic-facility contests | Fuel, power, factory and ammunition-area battles; staged fallback, engineering demolition, counter-battery and reserve movement |
| D+66–D+105 | Stabilized fronts and long attrition | Reorganization after the depot disaster, repeated local attacks, artillery exchanges, patrols, repair, medical evacuation and limited naval/air operations |
| D+106–D+145 | AMOS counteroffensive preparation | Reserve assembly, route reconnaissance, equipment repair, training, ammunition/fuel accumulation, deception and multi-axis planning |
| D+146–D+180 | General counteroffensive and multi-front changes | Several coordinated axes, screening forces, armor/infantry/artillery cooperation, enemy withdrawals and counterattacks |
| D+181–D+210 | Final decisive battles and campaign conclusion | Final defensive belts, command-and-control contest, encirclement/relief attempts, decisive assault, surrender/escape/resistance and post-battle stabilization |

## Canonical campaign-day migration map

V5 currently has a scenario clock from 0 to 120. Its `fmtDay(v) = floor(v * 38)` display is not a valid campaign calendar. The new timeline uses D+1 through D+210 as the user-facing and event-scheduling calendar.

To preserve V5's deterministic state rules while they are migrated in later steps, the first timeline implementation will use an explicit, reversible compatibility adapter. This is a migration bridge, not permission to leave two undocumented clocks in the finished V6. Each old time point must map to exactly one campaign day and each campaign day must map back to one old scenario position. All new events are authored directly in campaign days. The bridge and its remaining dependencies must be documented and tested; later state-system steps will progressively remove legacy-time dependencies.

| V5 scenario clock | Campaign calendar | Operational period |
|---:|---:|---|
| 0 | D+1 | Opening deployment |
| 22 | D+30 | Landing / outer-line collapse |
| 63 | D+65 | Ammunition-depot explosion; first strategic-facility contest period closes |
| 82 | D+105 | Shipyard loss; long attrition / facility contest period closes |
| 88 | D+145 | Wolf Ridge counteroffensive setup / AMOS preparation phase closes |
| 104 | D+180 | General counteroffensive |
| 120 | D+210 | Final decisive battle / campaign end |

Between anchors, mapping is linear and reversible. The anchors are selected to preserve the key facility chronology: the power-plant and factory battles remain in the D+31–65 facility contest period, the ammunition-depot disaster lands at D+65, and the shipyard loss lands at D+105. The Wolf Ridge operation begins at the D+145 transition into the general counteroffensive. The duplicate V5 event timestamp at t=22 remains a simultaneous pair of separately listed events; it must not be silently overwritten. Existing facility outcome thresholds remain on their original legacy clock but are displayed as correctly converted D+ dates.

## Step 3 engineering sequence

1. Establish a single, explicit D+ campaign-day scale and a reversible compatibility mapping for the V5 0–120 scenario clock. Do not change only the range maximum or the date formatter.
2. Split chapter phases from event records. Events at the same campaign time must remain independently visible and deterministically ordered.
3. Migrate every existing V5 chapter and preserve its narrative, location, causal order, facility outcomes and legacy trigger relationships.
4. Add operational activity throughout the new days: preparation, movement windows, engagements, pauses with actual repair/reorganization, and observable outcomes. No empty padding.
5. Extend playback, manual scrubbing, previous/next, end-of-campaign, progress percentage, event cues and scene synchronization to D+210.
6. Add automated assertions for all six date windows, event uniqueness/order, old-event preservation, start/end bounds, reverse-scrub determinism, and mobile/desktop rendering.

## Preservation rules

- Do not delete or casually rewrite V5's 35 chapters or its established main events.
- Do not move facility outcomes merely to make the calendar fit.
- The ammunition-depot explosion, shipyard loss, Wolf Ridge encirclement and enemy-HQ finale retain their causal relationships.
- Existing 52 sites, 18 facilities, unit identities, routes and scene data remain intact.
- The defense-site label backing-frame issue was handled as a focused visual follow-up in this branch: label text now uses its dark text stroke without the extra rectangular plate, preserving all actual fortification geometry and map markers. Playback-time icon-size fluctuation remains a separate visual polish item for the next presentation pass; it does not alter the campaign-day model or Step 3 timeline acceptance.

## Acceptance gates

- Timeline begins at D+1 and ends at D+210.
- Each of the six campaign windows contains meaningful operational activity.
- Existing V5 story beats remain recognizable and causally ordered.
- Scrubbing backward and forward reconstructs identical map/unit/facility state at the same time.
- No event or chapter is silently hidden by another event at the same time.
- Mobile landscape (905×411) and desktop (1440×900) pass browser diagnostics.
- The user reviews the development preview before merge. `main` remains unchanged until explicit acceptance.

## First implementation milestone

Draft review: https://github.com/bolimaomao/amos/pull/3

- Replaced the incorrect V5 date formula with a piecewise reversible mapping across the six user-approved campaign periods.
- Timeline control now spans D+1 to D+210; manual scrubbing maps through the adapter, and the progress display uses the new calendar.
- Playback advances in campaign-day space, then maps back to the legacy simulation clock, so the displayed campaign-day playback rate does not change abruptly at period boundaries.
- Preserved the original V5 chapter array, including the two independent events at the former shared timestamp. The event line and current-stage field now display both simultaneous events rather than allowing the later array entry to mask the earlier one.
- Added six explicit phase ranges and 25 dated intermediate operation records. Each record has a visible operation title and a result; its cause/action/result context is exposed in the event-line tooltip.
- Added a read-only diagnostics hook for automated tests. It does not control the simulation.
- JavaScript syntax validation passed. GitHub Actions run [52593406140](https://github.com/bolimaomao/amos/actions/runs/52593406140) passed the existing mobile-landscape and desktop browser regression suite against the D+210 timeline milestone. Follow-up browser diagnostics run [52593688847](https://github.com/bolimaomao/amos/actions/runs/52593688847) also passed, including a direct assertion that both D+30 events (airport ground battle and outer-line collapse) remain visible together.
- Updated the browser workflow to use D+ calendar values and test the 0→D+1 / 120→D+210 mapping, all anchor round-trips, six phase ranges, and 25 operations.

**Important limitation:** the reversible adapter still exists because V5's battle-state rules are authored against its original 0–120 scenario clock. Step 3 is not complete until every relevant old/new event relationship has been reconciled and the new operation records produce observable, deterministic campaign state changes. Steps 4–7 will bind movement, combat, logistics and consequences to this campaign schedule. This milestone must not be represented as a finished 210-day simulation.


## Second implementation milestone — operational record depth

- Replaced generated placeholder causes/actions with 25 individually authored records. Each now has a distinct campaign day, operational area, participating formations, causal trigger, concrete action, result and stated battlefield consequence.
- The current timeline strip now surfaces the operation's area and consequence directly, so mobile users are not dependent on desktop hover tooltips to understand what is happening.
- Recalibrated the reversible time anchors around V5's actual facility outcome thresholds: ammunition depot destruction maps to D+65 and shipyard loss maps to D+105. This keeps the six user-defined phases consistent with the existing story rather than allowing major facility battles to spill into the wrong period.
- Corrected facility-detail milestone labels to display converted D+ dates rather than raw legacy-clock values. The full cause / forces / action / result / effect record remains available in the event-line detail tooltip.
- Previous / next navigation now traverses the combined set of V5 headline chapter dates and intermediate operation dates, deduplicating shared dates. It no longer skips all 25 intermediate operations.
- Expanded the read-only test diagnostics with campaign-state snapshots at seven representative dates.

### New acceptance coverage
- All 25 operational records must be strictly ordered and contain complete location, force, cause, action, result and effect fields.
- The six phase windows must be contiguous and cover D+1 through D+210.
- Campaign-state snapshots at D+1, 30, 65, 105, 145, 180 and 210 must be identical when sampled in forward and reverse order.
- Previous / next navigation must move from D+1 to the first intermediate event (D+4), then return to D+1.
- Time-anchor regression must assert the exact strategic milestones, including ammo depot finish at D+65 and shipyard finish at D+105.
- D+150 must visibly show its operation title, multi-axis area and concrete campaign effect.

Browser validation for this milestone passed in GitHub Actions run [52595109975](https://github.com/bolimaomao/amos/actions/runs/52595109975), covering mobile landscape (905×411) and desktop (1440×900), including the existing regression checks plus the new operation completeness, phase coverage, reverse-scrub, D+150 visibility and previous/next navigation assertions. The subsequent anchor-alignment assertions are being added in the next run.


## Regression harness adjustment

The first run after re-anchoring the campaign calendar, [52595534620](https://github.com/bolimaomao/amos/actions/runs/52595534620), exposed a test-harness precision issue: the legacy V5 regression helper rounded fractional campaign dates to whole days, which shifted exact sub-day V5 retreat thresholds. The production timeline is intentionally day-based; the regression suite must still be able to inspect the original fractional V5 state thresholds precisely.

The harness now uses a dedicated diagnostic setter to evaluate exact legacy-clock values without rounding. This does not change user-facing playback or scrubbing. The same run also confirmed that the earlier operational timeline and browser tests had progressed past the new date/operation assertions before reaching the legacy retreat check. A fresh browser run is still required to verify the adjusted harness and exact facility milestone labels.


## Third implementation milestone — regression closure and late-campaign review

- Corrected the browser regression harness so facility milestone checks no longer try to click strategic-map markers after selecting a facility that has switched the scene to its own tactical map.
- Added formatted milestone labels to the read-only diagnostics surface. The diagnostic uses the same `fmtDay()` formatter as the facility detail panel, so the regression asserts the displayed strings rather than only comparing numeric dates.
- Confirmed the full browser suite passes on both mobile landscape (905×411) and desktop (1440×900) in GitHub Actions run [52598107962](https://github.com/bolimaomao/amos/actions/runs/52598107962). This includes the corrected exact legacy-time regression helper, all V5 state regressions, D+210 timeline bounds and anchors, six phase windows, 25 complete and ordered operations, reverse-scrub determinism, D+150 operation visibility, previous/next navigation, facility milestone date formatting, LOD switching, label layout, and no browser console errors.
- Reviewed the final campaign window records: D+184 final defensive belt contact, D+192 command/communications node contest, D+200 enemy relief attempt, D+207 final assault and resistance breakdown, and D+210 campaign conclusion and battlefield handover. These records are in chronological order and occupy the D+181–D+210 final phase. The final D+210 state retains the existing V5 strategic facility outcomes and campaign-ending narrative.
- The 25 operation records now provide continuous, visible operational context across all six windows. They are timeline/narrative records, not a replacement for the underlying V5 deterministic combat engine. Deeper causal changes to movement, casualties, supply and combined-arms behavior remain assigned to Steps 4–7; the legacy clock adapter is also a migration bridge until those later state-system steps progressively remove its dependencies.

### Final acceptance and closure
- The user explicitly directed that the frame cleanup be completed and Step 3 then closed.
- The focused frame-cleanup change removes only defense-site label backing plates; the bunker, command-post, artillery, control-ring, site and facility geometry remains intact.
- Browser diagnostics assert that defense-site labels contain no backing-frame rectangles and remain readable, collision-free and within the viewport.
- The focused visual-cleanup run [52600046464](https://github.com/bolimaomao/amos/actions/runs/52600046464) passed on mobile landscape (905×411) and desktop (1440×900). The complete suite was rerun after the cleanup was merged into the Step 3 branch.
- Step 3 is complete as the long-campaign timeline and narrative scheduling milestone. It does not claim that movement, casualty causality, logistics or combined-arms systems are fully simulated; those remain explicitly assigned to Steps 4–7.
- Playback-time icon-size fluctuation is recorded as a separate presentation polish item and must not be confused with the campaign timeline acceptance.

The separate visual follow-up remains queued after Step 3: remove unnecessary rectangular frames/backing plates from the ammunition-depot and underground-command-bunker local maps (including frames incorrectly visible at strategic and regional zoom when those local maps are open), then fix playback-time icon-size fluctuation. This visual work must preserve the map's clean strategic overview and should be handled as its own focused change rather than mixed into the timeline rebuild.
