# Local tactical scene data audit

## Scope

This audit compares the main AMOS tactical-map scenes with the documentary export contract. It is intended to prevent presentation-only tactical overlays from being mistaken for deterministic simulation output.

## Existing local-map artwork

The main AMOS page contains independent SVG scene renderers for:

- Ammunition depot exterior: `drawDepotExterior()`
- Ammunition depot interior: `drawDepotInterior()`
- Heavy factory exterior/interior: `drawFactoryExterior()` / `drawFactoryInterior()`
- Airbase interior: `drawAirbaseInterior()`, backed by `drawAirbaseCommand()`
- Power station and shipyard exterior/interior scenes.

These scene renderers use a local 1200 × 800 coordinate space (the shipyard exterior uses a wider viewBox). The static geometry includes defensive rings, trenches, bunkers, building outlines, rooms, storage racks, machine halls, service corridors and access points. The geometry is useful as visual reference and can be extracted as static scene artwork.

## Data-authority boundary

The local-scene functions also contain independent presentation arrays and time rules. Examples include:

- `drawDepotCommandForces()`: hand-authored exterior/interior attack-group routes, movement times, unit counts and casualty moments.
- `drawFactoryCommand()` and `drawAirbaseCommand()`: hand-authored local squads and movement/defender placements.
- `drawLocalFireEffects()`: hand-authored local impact times, coordinates and captions.

Those local arrays are not the AMOS deterministic unit-state export. They must not be copied into the documentary as factual unit movement, casualty, impact or damage records.

The documentary export currently provides:
- `units[].states[]`: deterministic unit positions and state, in the strategic campaign coordinate system.
- `battle_events[]`: authoritative unit-state transitions with strategic coordinates.
- `facilities[]` and `world_events[]`: facility coordinates, state and control transitions in the strategic coordinate system.
- `visual_cues[]` and `audio_cues[]`: source-backed presentation cues, explicitly marked `amos_presentation_only`.

The export does not currently provide a transformation from strategic coordinates into any local facility coordinate system, nor authoritative indoor positions for individual units.

## Time alignment

The local-scene presentation code uses the legacy 0–120 campaign clock. The AMOS documentary timeline uses D+001–D+210. The existing anchor conversion must be used when scheduling local-scene inserts; raw legacy scene times must never be compared directly with documentary days.

Approximate windows implied by the existing scene code:

| Scene | Legacy clock | Documentary clock (approx.) |
|---|---:|---:|
| Northern airbase | 16–27 | D+022–D+036 |
| Heavy factory | 42–55 | D+047–D+058 |
| Ammunition depot | 56–63 | D+059–D+065 |
| Power station | 40–51 | D+045–D+055 |
| Southern shipyard | 72–83 | D+082–D+106 |

These are presentation-scene windows, not proof that every listed local action is an authoritative simulation event.

## Documentary cutaway implementation (first pass)

The 2D renderer now recognizes authoritative `world_events` with `authority=amos_facility_state` and resolves facility identity against the exported `facilities` collection. The first cutaway set covers the ammunition depot, heavy factory and airbase. A matching event opens a short, time-anchored insert: exterior structure, interior structural plan, then a facility-status hold before returning to the strategic map. The inset locator continues to use only the original strategic coordinates and current AMOS unit states.

Important limits: these are documentary structural schematics, not a byte-for-byte extraction of the main page's SVG artwork. They deliberately contain no indoor unit markers, hand-authored routes, impact points, casualty moments or local battle animation. The local floor plans are labeled as structure-only. The cutaway is a camera/presentation insert and does not advance or alter the AMOS simulation.

## Safe integration sequence

1. Replace the first-pass structural schematics with extracted static facility artwork where that can be done without importing presentation-only layers.
2. Keep facility cutaways tied to authoritative AMOS facility events and their source times.
3. Keep the strategic locator as the authoritative source for unit positions and movement.
4. Do not draw unit markers inside a local floor plan until AMOS supplies a verified local-coordinate mapping or deterministic facility-local state export.
5. Keep local hard-coded attack routes, casualty moments and local impact arrays out of the documentary event stream.
6. After each cutaway, return to the strategic map and continue showing actual facility status/control state from AMOS.

This permits local facility context and cinematic scene changes without inventing indoor troop positions or battle outcomes.
