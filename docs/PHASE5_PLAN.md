# AMOS Phase 5 — Long Campaign and Battle Simulation Plan

Target release: **AMOS V6**

## Overall objective

Extend the Frozen Bastion campaign into a continuous, readable, multi-front war of roughly **D+180 to D+210**. The target duration is provisional: Step 3 must first resolve the existing V5 time-unit ambiguity and define one canonical campaign-day model. Do not reach the target by merely changing the slider maximum or date-formatting formula.

The goal is not simply a larger map or more markers. The campaign must show understandable cause and effect across movement, combat, casualties, positions, supply, reinforcements, and strategic outcomes.

## Eight-step execution sequence

### Step 1 — Full audit of the existing campaign

- Audit chapters, events, locations, facilities, defense sites, coordinates, unit formations, state transitions, casualties, retreats, suppression, control changes, naval/air assets, railway artillery, timeline, scenes, and device performance.
- Record what must be preserved, what needs adjustment, and what may be expanded.
- Identify visual density, timeline discontinuities, and state-model limitations.

**Status:** Complete. See PHASE5_AUDIT.md.

### Step 2 — Map visual hierarchy and information density

- Preserve all existing locations, coordinates, geographic grouping, and campaign relationships. Do not delete sites to make the map look cleaner.
- Build three display levels:
  - **Strategic:** major fronts, strategic areas, core facilities, large formations, control and operational direction. Aggregate ordinary sites and formations.
  - **Regional:** show individual sites, primary defensive positions, unit deployments, and supply routes; group sites by defensive region.
  - **Local:** show trenches, fortifications, artillery positions, reserves, supply passages, and local engagements.
- Keep core facility names visible. Show ordinary site and unit names on demand or at the appropriate zoom level.
- Use restrained text contrast/strokes, collision avoidance, leader lines where needed, distinct site tiers, and recognizable branch insignia. Avoid persistent rectangular backing plates on dense defense-site labels; retain them only for genuine UI panels where they improve readability.
- Keep important engagement markers visually prominent.
- Use zoom-dependent level of detail with stable thresholds while retaining V5's existing counter-scaling behavior where appropriate.
- Verify region/site selection, all 52 original defense sites, mobile landscape, desktop, and rendering performance.

**Status:** Three-level LOD implementation and automated browser validation passed on phase-5-map-visual-hierarchy. The user reviewed the development version on a phone and reported that LOD switching worked, while flagging visual-frame and playback-icon polish. The unnecessary defense-site label frames were removed in the Step 3 branch as a focused follow-up; playback icon-size fluctuation remains a presentation polish item. See PHASE5_AUDIT.md for the detailed metrics.

### Step 3 — Rebuild the long-campaign timeline

**Status:** Complete in `phase-5-long-campaign-timeline`; final mobile/desktop browser regression passed. Detailed implementation and acceptance record: [PHASE5_STEP3_TIMELINE.md](PHASE5_STEP3_TIMELINE.md).

- First settle the canonical time unit and explicitly map existing V5 events into it.
- Preserve V5's main story and event ordering.
- Provisional campaign periods:
  - D+1–30: landing and outer defensive line
  - D+31–65: defense in depth
  - D+66–105: attrition
  - D+106–145: preparation for counteroffensive
  - D+146–180: general counteroffensive
  - D+181–210: final decisive battles
- Added days must contain actual operations, not empty gaps.
- Separate chapter boundaries from individual events so multiple events can occur at the same time without hiding one another.

### Step 4 — Deepen unit movement and operational phases

**Status:** Movement engine and automated mobile/desktop acceptance passed. The user has now given a positive initial real-device review (no major issues observed). Step 4 remains isolated in its draft PR and is not merged to `main`; formal merge remains a separate approval. Full implementation and metrics: [PHASE5_STEP4_MOVEMENT.md](PHASE5_STEP4_MOVEMENT.md).

- Model movement, assembly, deployment, reinforcement, retreat, depth repositioning, rest, reorganization, and redeployment.
- Movement must be gradual and plausible; units must not teleport.
- Preserve unit identity, accumulated losses, suppression, and combat strength through transitions.

### Step 5 — Deepen long-term combat and casualty simulation

- Model sustained engagements, local clashes, artillery preparation, suppression, combat-power degradation, repeated position contests, casualties, retreat, recovery, and persistent wreckage.
- Make battles unfold over time with visible causes, intermediate states, and outcomes.
- Ensure timeline scrubbing/reversal reconstructs the same state deterministically.

### Step 6 — Logistics, supply, and combined-arms coordination

- Model ammunition, fuel, supplies, transport routes, damaged/repairable facilities, and supply convoys.
- Make infantry, armor, artillery, railway artillery, aviation, naval forces, reconnaissance, and logistics affect one another and the campaign outcome.
- Supply disruption and facility losses must have persistent downstream consequences.

### Step 7 — Campaign events and dynamic narrative

**Status:** Implemented on `phase-5-step7-dynamic-campaign-events`; automated browser acceptance passed on mobile landscape and desktop. Eleven deterministic local incidents are layered over (not substituted for) the V5 main operation chain. Each incident carries a theater, participating forces, cause, process, result, and downstream impact. See [PHASE5_STEP7_EVENTS.md](PHASE5_STEP7_EVENTS.md).

- Add reconnaissance encounters, night raids, counterattacks, artillery-position contests, convoy ambushes, airfield strikes, naval escorts, reserve deployments, position losses, encirclement attempts, withdrawals, and resistance in ruins.
- Every major event needs a cause, a process, and a result.
- New events must not arbitrarily break the established V5 main storyline.
- Event availability is derived from campaign time and current theater/logistics/unit state; timeline reversal must reconstruct identical events.

### Step 8 — Full acceptance, performance optimization, and release

**Status:** Final release audit and repeated-scrub acceptance added on `phase-5-step8-final-acceptance`; mobile/desktop browser validation running. This step adds a cross-system 11-date audit that compares full unit, logistics, mission, battlefront, incident, and facility snapshots in forward and reverse order, plus repeated D+1–D+210 scrubbing and viewport stability checks. See [PHASE5_STEP8_ACCEPTANCE.md](PHASE5_STEP8_ACCEPTANCE.md).

- Validate timeline continuity, reverse scrubbing, unit state, movement, casualties, facility control, logistics, combined arms, multiple fronts, LOD, mobile landscape, desktop, and long playback.
- Add automated regression coverage and obtain real-device mobile verification.
- Develop on feature branches; merge to main only after acceptance.

## Non-negotiable execution rules

1. Do not remove V5's important main-story events.
2. Do not delete existing defense sites or strategic facilities to reduce visual clutter.
3. Prefer display hierarchy, label suppression, aggregation, and selection over deleting content.
4. Keep time, movement, combat, casualties, and facility state continuous and causally consistent.
5. Earlier losses must affect later operations.
6. Do not solve map clutter merely by shrinking every icon; use real strategic/regional/local information levels.
7. Make all timeline states deterministic and reversible.
8. Prioritize phone performance and verify both mobile landscape and desktop.
9. Complete and validate each step before proceeding to the next.
10. Keep development off main until the user approves the tested result.

## Final V6 acceptance target

A continuous 180–210-day Antarctic campaign with multiple fronts, three-level map information hierarchy, plausible movement and combat, long-term supply and attrition, combined-arms operations, meaningful campaign events, persistent consequences, deterministic timeline reconstruction, and stable mobile/desktop performance.
