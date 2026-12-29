# Phase 5 Step 7 — Campaign events and dynamic narrative

## Scope

Implement the user's Step 7 requirements as local, causally grounded incidents. The existing V5 chapter and operation sequence remains authoritative: local incidents enrich its progression but do not replace or reorder the established main campaign.

## Implemented incidents

Eleven deterministic incident definitions are layered over the 210-day campaign:

1. North-coast forward reconnaissance encounter.
2. Western-depth night raid.
3. Central limited counterattack.
4. Central ammunition-area artillery-position contest.
5. East-road supply convoy ambush.
6. Repeated airfield strike wave.
7. Southern sea transport and naval escort.
8. Emergency reserve commitment toward Wolf Ridge.
9. Heavy factory key-position loss.
10. Wolf Ridge counter-encirclement and staged withdrawal.
11. Resistance by remnants using industrial and port ruins.

Each incident contains a bounded campaign-day window, theater, participating forces, cause, process, result, and downstream impact. Conditions also consult current unit, facility-control, route, convoy, or combined-arms state where relevant. Events are derived from campaign time and state; no mutable event flags are introduced, so backward/forward timeline scrubbing cannot duplicate or permanently consume an incident.

## Narrative integration

The current local incident(s) are appended to the existing event line. The event-line tooltip exposes theater, forces, cause, detailed process, result, and downstream consequence. The main operation title and established chapter narrative remain intact.

## Automated acceptance

The browser workflow now checks:
- At least ten incident definitions, unique IDs, valid windows, and complete narrative fields.
- A broad set of incidents actually activates under the existing campaign state.
- Every active incident includes theater, forces, cause, process, result, and impact.
- Forward/reverse sampling returns identical incident states.
- The East-road convoy ambush is visible in the event line and its full narrative is available in the tooltip.
- Existing Phase 1–6 regressions continue to run on mobile landscape (905×411) and desktop (1440×900).

## Deliberate boundaries

- Do not rewrite the V5 main campaign, facility fate records, or the canonical D+1–D+210 clock.
- Local incidents may influence the narrative and explain state changes, but must not invent unearned facility captures or restore lost forces.
- The campaign ending continues to derive from actual casualties, facility losses, and control changes established by prior phases.
