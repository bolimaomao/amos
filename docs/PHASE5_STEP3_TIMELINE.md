# AMOS Phase 5 — Step 3: Long-campaign timeline rebuild

Status: **In progress**  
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
- The Step 2 visual-style concerns (unnecessary label boxes in depot/bunker interiors and playback icon-size fluctuation) are a separate follow-up task after Step 3, as requested by the user.

## Acceptance gates

- Timeline begins at D+1 and ends at D+210.
- Each of the six campaign windows contains meaningful operational activity.
- Existing V5 story beats remain recognizable and causally ordered.
- Scrubbing backward and forward reconstructs identical map/unit/facility state at the same time.
- No event or chapter is silently hidden by another event at the same time.
- Mobile landscape (905×411) and desktop (1440×900) pass browser diagnostics.
- The user reviews the development preview before merge. `main` remains unchanged until explicit acceptance.
