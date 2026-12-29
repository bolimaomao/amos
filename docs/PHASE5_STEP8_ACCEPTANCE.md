# Phase 5 Step 8 — Full acceptance, performance optimization, and release

## Scope

Final integration and release-readiness pass for the eight-step Phase 5 campaign. No new campaign content is introduced here; the purpose is to prove that the existing systems remain coherent together and stable during long timeline use.

## Release-level diagnostics

The HTML diagnostics API now exposes `releaseAudit()`, which samples D+1, 15, 30, 45, 65, 90, 120, 145, 180, 195, and 210. Each sample captures:
- Main operation identity.
- Unit positions, states, casualties, combat power, and supply effectiveness.
- Logistics stocks, routes, convoys, and repairs.
- Combined-arms mission states.
- Battlefront/control/impact state.
- Dynamic local incidents and facility control counts.

The audit repeats the same dates in reverse order and compares the full serialized state. It separately scans every campaign day to verify how many distinct local incidents actually become available under their own time windows and state conditions. It also reports campaign bounds, unit/formation/facility/operation/phase/incident/engagement coverage, continuous phase coverage, operation ordering, and final-day surviving enemy count.

## Automated browser acceptance

The existing browser workflow retains all Phase 1–7 regressions and adds:
- Cross-system forward/reverse deterministic state audit at eleven campaign dates.
- Minimum coverage checks for the 210-day campaign, 150+ units, 20+ formations, 18 strategic facilities, 25 operations, six phases, 10+ local incidents, and nine sustained engagements.
- Repeated timeline scrubbing across early, middle, counteroffensive, and final campaign periods, including reverse jumps.
- Final D+1 UI state verification after the scrub sequence.
- Mobile landscape (905×411) and desktop (1440×900) viewport overflow and map-render checks.
- Release-endpoint screenshots at D+210.

Performance checks use conservative ceilings for synchronous audit time and repeated scrubbing; measured values are recorded in the workflow report rather than being presented as a benchmark of every physical device.

## Release discipline

- The work remains on `phase-5-step8-final-acceptance`.
- PRs remain drafts and `main` is unchanged.
- Automated success is not a substitute for the user's real-phone landscape review.
- Any regression found here must be corrected before Phase 5 is declared complete or merged.
