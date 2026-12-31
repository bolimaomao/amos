# Branch Catalog

This catalog records the branches visible in GitHub when this document was prepared (2026-12-31). It is a navigation aid, not permission to merge or delete anything.

## Main and active workstreams

| Branch | Purpose / interpretation | Status guidance |
|---|---|---|
| `main` | Stable baseline for the AMOS campaign project. | Default branch; use as the reference baseline. |
| `feature/2d-documentary-studio` | 2D cinematic documentary workbench and renderer under `video2d/`. | Active documentary development branch; PR #10 is Draft and not merged. |
| `feature/amos-lab-master-template` | Separate production-lab template: export profiles, output-size cap, workspace cleanup, true high-FPS design. | New isolated lab branch; PR #11 is Draft and not merged. |
| `feature/landing-airbase-facilities` | Feature work related to landing/airbase facilities. | Historical/feature branch; inspect PR and commit history before reuse. |

## Phase 2–4 development history

| Branch | Purpose indicated by branch name |
|---|---|
| `phase-2-battle-state-engine` | Battle-state engine foundation. |
| `phase-3-campaign-narrative-and-map-zoom` | Campaign narrative presentation and map zoom. |
| `phase-4-presentation-and-performance` | Presentation layer and performance improvements. |

## Phase 5 development steps

These names indicate the phase/step or focused subject. They may represent sequential snapshots, parallel experiments, or intermediate work. Their exact merge/supersession status must be checked from Git history and PRs.

| Branch | Purpose indicated by branch name |
|---|---|
| `phase-5-long-campaign-audit` | Long-campaign audit and verification. |
| `phase-5-long-campaign-timeline` | Long-campaign timeline. |
| `phase-5-long-term-combat` | Long-term combat behavior. |
| `phase-5-map-frame-cleanup` | Map frame/layout cleanup. |
| `phase-5-map-visual-hierarchy` | Map visual hierarchy and readability. |
| `phase-5-step5-long-term-combat` | Phase 5, step 5: long-term combat. |
| `phase-5-step6-logistics-coordination` | Phase 5, step 6: logistics and coordination. |
| `phase-5-step7-dynamic-campaign-events` | Phase 5, step 7: dynamic campaign events. |
| `phase-5-step8-final-acceptance` | Phase 5, step 8: final acceptance. |
| `phase-5-unit-movement` | Unit movement behavior and presentation. |

## How to choose a branch

- **Open the campaign / stable baseline:** `main`.
- **Continue documentary renderer work:** `feature/2d-documentary-studio`.
- **Continue high-quality production-template work:** `feature/amos-lab-master-template`.
- **Study earlier simulation phases:** inspect the `phase-2`, `phase-3`, `phase-4`, and `phase-5` branches.
- **Investigate airbase/landing facility work:** inspect `feature/landing-airbase-facilities`.

## Safety rules for old branches

1. Do not delete branches solely because they are old or their names look redundant.
2. Do not assume a branch is merged just because similar work appears in `main`.
3. Before reuse, compare its head commit against `main` and inspect associated PRs.
4. If a branch has no PR, inspect commit history before deciding what it contains.
5. Keep the documentary renderer and lab branch separate unless an explicit integration task is approved.

## Live links

- [All branches](https://github.com/bolimaomao/amos/branches/all)
- [All pull requests](https://github.com/bolimaomao/amos/pulls)
- [Commit history](https://github.com/bolimaomao/amos/commits/main)
- [Repository root](https://github.com/bolimaomao/amos)
