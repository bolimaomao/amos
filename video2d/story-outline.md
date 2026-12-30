# AMOS Frozen Bastion — Documentary Story Outline

Status: editorial structure for the 2D documentary renderer  
Authority: AMOS campaign export only  
Time range: D+001–D+210  
Target runtime: 660 seconds (11 minutes), with a 15-second final-state hold

## Editorial rules

- This outline organizes existing campaign records; it does not add simulated actions, casualties, unit movements, motives, or outcomes.
- The six campaign phases are taken from the exported AMOS phase definitions.
- Operational beats use the exported operation records and their `source_ref`.
- Chapter descriptions provide context during intervals without a dated operation record.
- The campaign export begins with dated operational detail at D+004, while the original AMOS chapter track also supplies an opening deployment state and the approaching fleet. Any broader geopolitical prehistory, exact opposing political objectives, or declaration-of-war rationale must only be narrated if an authoritative AMOS source field supplies it. Otherwise the film should state that the available simulation record begins with the approaching expeditionary force and the initial warning situation, rather than inventing a backstory.
- The original chapter track uses a legacy 0–120 clock. Its timestamps are converted through the explicit AMOS anchors (legacy 0→D+001, 22→D+030, 63→D+065, 82→D+105, 88→D+145, 104→D+180, 120→D+210). Chapter beats and dated operations are separate source records; when their descriptions overlap, preserve both source references and do not silently treat them as one identical timestamp.
- AMOS presentation-only sound/impact cues must never be narrated as confirmed weapon launches, hits, or damage.

## Film structure

### Prologue — The Antarctic theater (D+001 onward)
Establish the Antarctic environment, the strategic map, the two opposing factions as represented in the simulation, and the campaign's starting situation. Use the first chapter description and actual opening unit/facility state. Do not invent a political cause or objectives that are absent from the source data.

### Part I — Landing and collapse of the outer defense (D+001–D+030)
Source phase: `登陆与外围防线崩溃`.

Narrative progression:
1. D+004: coastal radar and patrols detect the approaching expeditionary force and multiple possible landing directions.
2. D+012: multiple landing waves create simultaneous contact points.
3. D+020: the airfield and communications nodes come under pressure; the airfield remains AMOS-controlled but its operational capacity is reduced.
4. D+028: outer positions become difficult to mutually support; rear guards cover the withdrawal and the defense shifts inward.

Dramatic purpose: make the withdrawal understandable as a response to multiple threatened sectors and broken support links, not as unexplained retreat.

### Part II — Defense in depth and strategic-facility struggle (D+031–D+065)
Source phase: `纵深防御与战略设施争夺`.

Narrative progression:
1. D+036: reserve forces take over in the central depth and rebuild communications and fire-support relationships.
2. D+044: the nuclear power facility's core safety chain is preserved while the facility enters degraded operation.
3. D+053: equipment is evacuated or denied; the heavy factory is ultimately lost, reducing AMOS's future heavy-equipment replacement capacity.
4. D+061: the ammunition depot's outer defense contracts while the main storage area prepares for final disposition.

Dramatic purpose: show that the defense is a layered system of positions, support nodes, engineering work, and strategic assets—not a single continuous front line.

### Part III — Shock, reorganization, and attrition (D+066–D+105)
Source phase: `战线稳定与长期消耗`.

Narrative progression:
1. Around D+065: the chapter track records the central ammunition-depot explosion. D+070 is the separate dated operation describing the aftermath: rescue, debris clearance, communications repair, and sector reorganization. Do not label the explosion itself as occurring on D+070.
2. Around D+075–D+105: the chapter track records the shift of the enemy's main effort toward the southern shipyard, the combined sea-and-land battle, and the shipyard's eventual loss. This is a parallel southern theater, not a replacement for the central-front attrition story.
3. D+079: artillery positions and observation points are repeatedly contested along the central corridor and western high ground.
4. D+089: reconnaissance and small raids continue without a decisive front-wide breakthrough.
5. D+099: medical evacuation, rotation, and repair sustain the defensive line.

Dramatic purpose: show two simultaneous pressures—the central front rebuilding after the depot disaster and the southern port/shipyard campaign consuming the remaining naval and coastal-defense capacity. Keep the shipyard's multi-stage loss distinct from the later ground counteroffensive.

### Part IV — Preparing the counteroffensive (D+106–D+145)
Source phase: `AMOS 战略反攻准备`.

Narrative progression:
1. D+110: armored, infantry, and artillery reserves begin assembling; forward supply points are established.
2. D+119: equipment repair and ammunition prioritization restore only limited capability; shortages remain.
3. D+128: reconnaissance surveys multiple routes and observation positions.
4. Around D+132: the chapter track records the surviving fleet withdrawing from the southern port area and returning in separated groups to a staging sea area, retaining only limited support capacity.
5. D+138: feints, fire calibration, and alternate command links prepare a multi-direction operation.

Dramatic purpose: make the counteroffensive feel earned through logistics, repairs, reconnaissance, and coordination. Do not portray preparation as instantaneous reinforcement.

### Part V — Multi-axis counteroffensive and encirclement (D+146–D+180)
Source phase: `全面反攻与多战线变化`.

Narrative progression:
1. D+145–D+150: the chapter track shows the mobile columns beginning their march toward Wolf Fang Peak; the dated operation at D+150 records the multi-axis counteroffensive opening.
2. D+159: armored spearheads gain local depth, while exposed flanks still threaten the supply route.
3. D+168: artillery suppression and infantry clearing reduce flank threats and allow follow-on echelons to move.
4. D+162–D+180: the chapter track records the outer western/southeastern blocking lines, their closure, and the mixed outcomes of surrender, attempted breakout, and continued resistance. D+176's operation record separately describes the advancing southeastern encirclement pressure. Keep the staged progression visible; do not make the encirclement instantaneous.

Dramatic purpose: distinguish the initial breakthrough from the later work required to secure its flanks and turn it into an operational encirclement.

### Part VI — Final battle, clearing, and command-center assault (D+181–D+210)
Source phase: `最终决战与战役收尾`.

Narrative progression:
1. Around D+187.5: the chapter track records the final defensive belt and the beginning of the separate command-area operation; the dated D+184 operation records reconnaissance, engineer breaching, artillery planning, and a deliberate pause until support arrives.
2. Around D+191–D+195: the chapter track records the Wolf Fang battlefield being cleared while the command-area assault begins; the D+192 operation records the struggle for the enemy command communications node. Show these as linked but distinct efforts, not as one event.
3. Around D+202.5: the chapter track records the command-area assault progressing through its outer defenses. D+200's dated operation separately records an enemy relief attempt against the Wolf Fang encirclement.
4. D+207: the dated operation records the final assault and the collapse of organized resistance, while still noting scattered resistance and escape requiring clearance.
5. D+210: the dated operation records battlefield takeover, casualty evacuation, unexploded-ordnance clearance, and restoration of key communications and supply nodes; the chapter track marks the command-center destruction and campaign end.

Dramatic purpose: do not collapse the encirclement, battlefield clearance, and command-center assault into one instant. The command center remains a separate final objective in the source chapter descriptions.

### Epilogue — The result and its cost (D+210)
Hold on the actual final exported state for 15 seconds. Summarize only outcomes present in the final chapter, final operation, unit states, facility control, and campaign records. Do not add casualty totals unless they are calculated from authoritative exported fields and clearly defined.

## Renderer pacing policy

- Each operation's four available narrative fields are shown in the order cause → action → result → campaign effect.
- The operation narration window is sized from its text length and capped at 2.6 campaign days. It no longer stretches to the next operation's date.
- The remaining interval returns to chapter/phase context. This prevents one short event from appearing to occupy the whole gap between records.
- Missing fields are omitted; they are never filled with guessed prose.
- The final-state hold remains separate from the campaign timeline and does not advance the simulation.
- The chapter and operation tracks have different source clocks and different levels of detail. Their converted times must remain individually visible in the editor/audit; never shift an operation date merely to make it line up with a chapter title.
