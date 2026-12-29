# Phase 5 Step 5 — Long-Term Combat and Casualty Simulation

Development branch: `phase-5-step5-long-term-combat`

## Objective

Turn battles from isolated chapter-time triggers into continuous, reversible processes. Preserve the existing V5 storyline, all 152 units, the Step 4 movement model, and the D+1–D+210 campaign clock.

## First implementation

### 1. Sustained engagement model

Added ten deterministic engagement areas:
- North coast breakthrough and forward-position contest
- Western depth-defense contest
- Eastern beachhead encounters
- Northern radar suppression
- Eastern fuel-base perimeter clash
- Central power-station layered defense
- Heavy factory and production-area battle
- Central ammunition-depot artillery preparation and assault
- Southern port combined-arms battle
- Wolf Ridge high-ground and artillery-observation contest

Each engagement has a contact window, artillery-preparation phase, assault phase, decision window, end state, aftermath window, severity, and impact records. The phase is derived from the current campaign time; it is not stored as mutable runtime state.

### 2. Artillery preparation and suppression

- Each engagement has fixed impact coordinates and timestamps.
- Shell impacts create persistent craters, fragments, and a short-lived smoke trace.
- Unit-specific suppression windows are deterministic and are included in movement-time calculations. A unit pauses during suppression and resumes from the same route progress; it does not teleport or catch up in one frame.
- Suppression changes operational state; it does not directly delete units.

### 3. Cumulative casualties and combat power

- Engagement exposure is based on unit branch and its original theater position.
- Casualty load accumulates progressively through contact, preparation, assault, and decision phases.
- Existing scripted deaths and V5 campaign losses are preserved.
- The new model adds no direct artillery death trigger. A shell impact can suppress and degrade a unit, but cannot make its unit marker disappear.
- Permanent personnel losses and combat-power reduction are monotonic across the campaign.

### 4. Repeated position contests

Several fronts have explicit control histories rather than a single instant capture:
- North coast: enemy capture → AMOS counterattack → enemy recapture.
- West: enemy capture → AMOS reserve counterattack → enemy recapture.
- East: beachhead expansion → AMOS counterattack → enemy depth position.
- Factory, port, power station, and Wolf Ridge each have staged local control changes.

The map draws the current engagement phase, control owner, and assault progress from the same deterministic state model.

### 5. Post-battle recovery

- Units enter cleanup, casualty evacuation, and position-consolidation states after an engagement.
- A small readiness recovery (maximum five points) is tracked separately from permanent combat power.
- Readiness recovery never restores personnel, reverses casualties, or increases the permanent combat-power value.

## Diagnostics and acceptance

The campaign diagnostics now expose:
- `battlefrontSnapshot(time)`
- `battleAudit()`
- engagement phase ordering and control histories
- persistent impact counts
- monotonic personnel-loss and permanent combat-power checks
- artillery-preparation no-instant-death check
- limited readiness recovery count

The browser workflow adds checks for:
- at least ten ordered engagements;
- at least three fronts with repeated control changes;
- monotonic casualties and permanent combat power;
- persistent crater counts that never decrease;
- the north-front control sequence AMOS → enemy → AMOS → enemy;
- no unexplained unit deaths during the early artillery-preparation sample;
- identical unit and battlefront snapshots when scrubbing the timeline forward and backward;
- existing Step 1–4 regression coverage on mobile landscape (905×411) and desktop (1440×900).

## Automated acceptance

Passed on GitHub Actions run [52610218433](https://github.com/bolimaomao/amos/actions/runs/52610218433).

- Mobile landscape 905×411 and desktop 1440×900 both passed.
- 10 engagements have valid ordered phases; 6 fronts contain repeated control changes.
- 42 artillery impacts persist as battlefield damage marks.
- Artillery impact death transitions: 0; early artillery-preparation death count remained 0.
- Non-monotonic personnel-loss series: 0; non-monotonic permanent combat-power series: 0.
- 47 units show limited readiness recovery without restoring personnel or permanent combat power.
- Step 4 movement regression remains green: 152 units, 39 formations, 142 routed units, no speed violations, maximum sampled displacement 16.5 map units per 0.5 internal time units.
- Forward/reverse battle and unit snapshots match; browser errors: 0.

## Current status

Automated acceptance passed. The user must still review the mobile preview for visual pacing and battlefield readability. Do not merge this branch or change `main` until that review is complete.

## Remaining work within Step 5

- Review the first automated run and correct any regressions.
- Inspect artillery and engagement presentation on the phone.
- Refine local encounters and the transitions from combat to cleanup where the first preview shows gaps.
- Re-run full deterministic and viewport regression after every code adjustment.
