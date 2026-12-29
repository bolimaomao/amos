# Phase 5 Step 6 — Logistics, Supply and Combined-Arms Coordination

Development branch: `phase-5-step6-logistics-coordination`

## Objective

Make long-campaign operations depend on ammunition, fuel, rations, transport routes, damaged facilities, repair capacity and coordinated action by all major branches. Preserve the Step 4 movement and Step 5 sustained-combat systems.

## Logistics implementation

### Stocks and supply pressure

The strategic logistics state is deterministic and reversible. It tracks:
- ammunition stock and the loss of the central ammunition depot;
- fuel availability as the eastern reserve and southern port are damaged;
- ration and general supply availability;
- route integrity for north, west, east, south and Wolf Ridge sectors.

Supply shortfalls add cumulative personnel/equipment attrition to affected AMOS formations. They do not restore themselves when the timeline is scrubbed backwards. A separate operational supply-effectiveness value affects the unit's current ability to sustain action without rewriting permanent combat power.

### Convoys and transport routes

Six scheduled supply movements now travel along distinct multi-point routes:
- North line ammunition convoy.
- Western fuel column.
- Central rations and general supply convoy.
- Eastern mobile ammunition convoy.
- Southern fleet fuel convoy.
- Wolf Ridge counteroffensive resupply column.

Convoys are visible as moving vehicle groups with route traces, progress and delivery windows. If a route is interdicted, the convoy's progress pauses and resumes when the route reopens; it does not continue moving through a blocked corridor or teleport to its destination.

### Facility damage and repair

Six engineering/maintenance operations move to damaged transport or industrial nodes:
- North road clearance and repair.
- Factory power and machine-shop recovery.
- Eastern route clearance.
- Wolf Ridge road repair.
- Eastern fuel-transfer pipeline repair.
- Southern port crane and cargo-loading repair.

Repairs improve route/industrial usability in the deterministic logistics state. They do not reverse destroyed facilities or restore the original strategic capacity of the ammunition depot, factory or port.

## Combined-arms implementation

The operation timeline now includes explicit action windows for:
- Infantry: northern defense/counterattack and eastern beachhead delay/withdrawal.
- Armor: central reserve counterattack and Wolf Ridge flank assault.
- Field artillery and railway artillery: preparation, suppression and sustained fire support.
- Aviation: northern interception/reconnaissance and central close support.
- Navy: port-area naval fire support, escort and coastal operation cover.
- Reconnaissance: eastern target identification and artillery correction.
- Logistics: counteroffensive resupply and casualty evacuation.
- Medical units: battlefield aid and evacuation to the medical hub.
- Command and communications: reserve, fire-support and supply-priority coordination.

Support missions are tied to their front and time window. Their contribution gradually reduces friendly casualty exposure and remains in the deterministic casualty history after the mission withdraws; it is not a purely decorative marker.

## Railway artillery lifecycle

Both heavy railway-artillery operations now expose lifecycle phases:
1. Assembly and train formation.
2. Rail transfer along the campaign route.
3. Deployment into a firing position.
4. Sustained fire support with shell trajectories and impact effects.
5. Withdrawal/transfer after the firing window.

The existing train visuals remain, with phase metadata and labels added for inspection and automated acceptance.

## Diagnostics and acceptance

The campaign diagnostics expose:
- `logisticsSnapshot(time)`
- `unitSupplyState(unit,time)`
- `operationalSupplyEffectiveness(unit,time)`
- `combinedArmsSnapshot(time)`
- `logisticsAudit()`

The browser workflow now checks:
- at least six supply convoys and four repair operations;
- disrupted routes and completed repairs;
- supply pressure affecting AMOS formations;
- participation from all seven unit branches and ten operational arms;
- railway assembly/transfer/deployment/fire/withdrawal lifecycle;
- identical logistics stocks, route states, convoy progress, mission states, unit positions and casualties after forward/reverse timeline scrubbing;
- all previous Step 1–5 regression checks on mobile landscape 905×411 and desktop 1440×900.

## Automated acceptance

Passed on GitHub Actions run [52613676456](https://github.com/bolimaomao/amos/actions/runs/52613676456).

- Mobile landscape 905×411 and desktop 1440×900 both passed; browser errors: 0.
- Six supply convoys and six engineering/maintenance operations are present.
- East ammunition convoy pauses at the interdicted route (progress 0.238 before and during the block) and resumes after reopening (0.333).
- Route disruption and repair completion are both confirmed.
- Current supply effectiveness varies across formations (sampled range 0.711–0.971); 61 AMOS formations receive cumulative logistics-related attrition.
- All seven unit branches and ten operational arms have scheduled participation.
- Railway artillery lifecycle checks cover transfer, deployment, sustained fire and withdrawal for both operations.
- Step 5 regression remains green: personnel and permanent combat-power non-monotonic counts are both 0; artillery impact deaths are 0; time reversal remains deterministic.

## Current status

Automated acceptance passed. The user must still review the mobile preview for readability, convoy movement and the railway-artillery lifecycle. Do not merge this branch or change `main` until that review is complete.
