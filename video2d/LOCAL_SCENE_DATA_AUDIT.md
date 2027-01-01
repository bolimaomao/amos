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

## Documentary local-scene integration

The documentary renderer now reuses the original AMOS page's own SVG tactical-scene renderer during facility inserts. It does not rebuild a simplified substitute map for the supported major facilities.

- Ammunition depot: exterior perimeter rings, trenches, bunkers, obstacles, defenders, staged attack groups and the original interior scene.
- Heavy factory: layered outer/inner defense, support positions, command groups and facility interior.
- Power station: exterior defense and interior facility scene.
- Shipyard: exterior coastal/yard defense and interior facility scene.
- Airbase: perimeter defenses, runway/hangar tactical layout, defending groups and the original interior scene.
- All remaining support facilities: the original facility-specific local maps for fuel, logistics, radar, medical, water, maintenance, research, residential, food, heating, rescue, icebreaker and materials sites. These appear as local-defense context when their own exported facility-state event triggers a cutaway; they do not receive invented interior maps.

The renderer drives the source page with the same canonical D+001..D+210 campaign clock. The source page converts that clock back through the existing AMOS campaign-time anchors before rendering; documentary and legacy times are never compared directly.

The local scene artwork and local squad/attack-group scripts are reproduced as **AMOS original-page presentation content**. They are not silently promoted to deterministic simulation facts. The documentary cutaway carries a visible presentation-only label, and the strategic locator continues to show only authoritative exported unit positions.

Interior scenes are shown only when the facility event passes the existing explicit perimeter-breach evidence gate. An explosion, damage state or ownership change alone does not unlock an interior scene. Where there is no breach evidence, the cutaway remains exterior.

## Authority and regression safeguards

1. Local tactical geometry, squad paths, casualty timings and local fire effects are reproduced only as the original AMOS page's presentation layer. They must remain visibly labeled as such.
2. These local presentation arrays must never be copied into `battle_events`, `world_events`, authoritative unit states, facility damage records or casualty totals.
3. Strategic unit positions, movement, combat-state transitions, facility status and ownership continue to come only from the deterministic AMOS export.
4. The strategic locator must continue to use exported strategic coordinates; local scene coordinates must never be projected onto the strategic map.
5. Interior cutaways remain gated by explicit perimeter-breach evidence. A generic explosion, damage status or ownership change is insufficient.
6. Every local insert returns to the strategic campaign view and resumes the original campaign clock. The facility-event group order must remain deterministic.
7. The source-page bridge must render the same local scene at the requested canonical campaign time, using the existing legacy-to-canonical clock conversion.

This restores the original HTML's local defensive/battle presentation without claiming that its hand-authored tactical overlays are additional deterministic simulation records.
