# AMOS — Operation Frozen Bastion

**AMOS is a deterministic campaign simulation and documentary-visualization project built around the fictional Antarctic operation “Frozen Bastion.”** It contains the campaign's operational map/simulation work and a separate 2D documentary production pipeline. The long-term goal is to turn authoritative campaign state into clear, cinematic, fact-grounded visual records.

> If you return to this repository months or years later, start here, then read [PROJECT_GUIDE.md](docs/PROJECT_GUIDE.md) and [BRANCH_CATALOG.md](docs/BRANCH_CATALOG.md).

## What is this repository?

This is not a generic video editor and not just a collection of unrelated HTML files. It is the project repository for AMOS / Operation Frozen Bastion:

1. **Campaign simulation and source material** — the authoritative campaign state, units, facilities, defensive positions, routes, events, and timeline.
2. **Campaign map / presentation** — the browser-based strategic map and its visual presentation.
3. **Documentary renderer** — a separate 2D production workflow that reads campaign data and turns it into a timed documentary.
4. **AMOS Lab (in development)** — a separate production-template track for higher-quality exports, true high-frame-rate rendering, output-size control, and safe temporary-file handling.

The documentary must represent the simulation faithfully. Presentation effects may improve clarity, but must not invent authoritative battle events, unit movements, casualties, facility outcomes, or strategic intent.

## Start here

| I want to… | Open |
|---|---|
| Understand the project and its history | [Project guide](docs/PROJECT_GUIDE.md) |
| Identify branches and decide which one to use | [Branch catalog](docs/BRANCH_CATALOG.md) |
| Open the main campaign | [AMOS_Frozen_Bastion.html](AMOS_Frozen_Bastion.html) |
| Inspect the earlier defensive-works campaign file | [AMOS_Operation_Frozen_Bastion_V5_Defensive_Works.html](AMOS_Operation_Frozen_Bastion_V5_Defensive_Works.html) |
| Work on the current 2D documentary studio | [feature/2d-documentary-studio](https://github.com/bolimaomao/amos/tree/feature/2d-documentary-studio/video2d) |
| Work on the separate high-quality production lab | [feature/amos-lab-master-template](https://github.com/bolimaomao/amos/tree/feature/amos-lab-master-template/lab) |
| See current development proposals | [Pull requests](https://github.com/bolimaomao/amos/pulls) |

## Main branch and development policy

- `main` is the stable project baseline. Do not assume an open feature branch is already part of main.
- Active feature work is developed on separate branches and reviewed through pull requests.
- A draft PR is work in progress, not a finished or accepted release.
- Do not merge a feature branch into `main` until its owner has reviewed the result and explicitly approved integration.
- Do not delete old phase branches merely because they look dated. Check the branch catalog and compare history first.
- The documentary distribution renderer and AMOS Lab are deliberately isolated. Do not combine their code or change a running local render while working on the lab.

## Current known workstreams

### 1. Campaign / simulation baseline
The root HTML files are the browser-based campaign artifacts. The main branch is the stable reference point for the current campaign baseline.

### 2. 2D Documentary Studio
Branch: `feature/2d-documentary-studio`  
PR: [#10](https://github.com/bolimaomao/amos/pull/10)

This workstream contains the 2D documentary workbench and renderer under `video2d/`. Its purpose is to render a cinematic, map-led documentary from the campaign's authoritative state. It is kept separate from the production lab.

### 3. AMOS Lab — high-quality master template
Branch: `feature/amos-lab-master-template`  
PR: [#11](https://github.com/bolimaomao/amos/pull/11)

This is an independent lab track, created from `main`, not from the documentary-studio branch. Its initial design explores:
- STANDARD export: 4K UHD / 60 FPS / H.264 / AAC.
- MASTER export: 4K UHD / 120 FPS true temporal sampling / HEVC Main 10 / 48 kHz, 24-bit PCM.
- A hard maximum of 58 GB for the final exported video file (not for temporary working files).
- Dedicated per-job temporary workspaces, validation before cleanup, and failure recovery.

These are development targets, not yet a claim that full-length 4K120 rendering has been benchmarked or production-validated.

## Important accuracy rules

- Treat AMOS simulation state and presentation-only UI text as different authority levels.
- Do not turn a visual cue into a factual event unless the simulation data supports it.
- Do not invent local facility coordinates, routes, impacts, losses, or outcomes where the simulation does not provide them.
- Higher output FPS must sample the presentation timeline more finely; duplicating 30 FPS frames is not true 120 FPS.
- Preserve reproducibility: record the source branch/commit, profile, render settings, and validation report for documentary outputs.

## Repository map

- `AMOS_Frozen_Bastion.html` — main campaign HTML artifact.
- `AMOS_Operation_Frozen_Bastion_V5_Defensive_Works.html` — earlier defensive-works campaign artifact.
- `docs/` — campaign phase plans, audits, and repository guides.
- `video2d/` — exists on the documentary-studio feature branch.
- `lab/` — exists on the AMOS Lab feature branch.

## Returning after a long break

1. Read [docs/PROJECT_GUIDE.md](docs/PROJECT_GUIDE.md).
2. Read [docs/BRANCH_CATALOG.md](docs/BRANCH_CATALOG.md).
3. Open the [open pull requests](https://github.com/bolimaomao/amos/pulls) and check which work is still draft or awaiting review.
4. Confirm the latest tested commit before running or distributing anything.
5. If unsure, do not merge or delete branches. Ask for a branch/status audit first.

---

Project: **AMOS / Operation Frozen Bastion**  
Repository: [github.com/bolimaomao/amos](https://github.com/bolimaomao/amos)
