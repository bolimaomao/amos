# AMOS Project Guide

This document is a long-term orientation guide for the repository owner and future contributors. It is written to answer: “What was this repository, what were we building, and where should I resume?”

## 1. Project identity

AMOS is the campaign simulation and documentary-visualization project for the fictional Antarctic operation **Operation Frozen Bastion**. The project combines an operational campaign/map artifact with a documentary production system.

The repository is intended to preserve both:
- the campaign's underlying authoritative state and visual presentation; and
- tools that turn that state into a readable, cinematic documentary.

It is not intended to fabricate a more dramatic battle than the simulation actually produced. Accuracy and narrative clarity take priority over decorative effects.

## 2. How the project developed

The repository contains work organized in phases and step branches. Their names indicate an incremental development history:

- Phase 2: battle-state engine work.
- Phase 3: campaign narrative and map zoom.
- Phase 4: presentation and performance.
- Phase 5: long-campaign support and audit, including timeline, long-term combat, movement, map-frame cleanup, visual hierarchy, logistics coordination, dynamic campaign events, and final acceptance.

Some phase branches may be historical snapshots, experiments, or intermediate steps. Their names alone do not prove whether they were merged, superseded, or remain useful. Check commit ancestry and pull-request history before reusing or deleting them.

## 3. Main artifacts

### Campaign HTML files

- `AMOS_Frozen_Bastion.html`: current main-branch campaign artifact and the primary entry point.
- `AMOS_Operation_Frozen_Bastion_V5_Defensive_Works.html`: earlier campaign/defensive-works artifact retained in the repository.

Do not assume these two files are interchangeable. Compare their history before replacing either.

### Documentary Studio

The documentary studio is maintained on `feature/2d-documentary-studio`, with its workbench under `video2d/`. It uses the campaign's state and presentation timeline to produce a 2D map-led documentary.

Known production principles:
- campaign time and presentation time may differ when a facility-event sequence is shown;
- event sequences must respect authoritative evidence, such as a real perimeter breach, before showing an interior facility view;
- multiple simultaneous facility events are presented in a deliberate sequence while the underlying simulation time remains frozen for that sequence;
- the documentary must not invent missing local tactical data;
- rendering and encoding are a separate concern from the campaign simulation.

The active documentary branch has previously been validated with short local renders, but a successful short render or CI smoke test is not proof that every full-length documentary export has passed local playback review.

### AMOS Lab

The AMOS Lab is maintained separately on `feature/amos-lab-master-template`. It is intended to become a reusable production-template system, not a replacement for the current documentary renderer.

Initial target profiles:
- STANDARD: 4K UHD, 60 FPS, H.264, AAC 320 kbps.
- MASTER: 4K UHD, 120 FPS true temporal sampling, HEVC Main 10, 48 kHz / 24-bit PCM.
- Final exported video hard cap: 58 GB.

The 58 GB limit applies to the final video file only. Temporary files and project assets are separate. Temporary cleanup must be restricted to the current job's own generated workspace and must only occur after successful output validation. Failed jobs must preserve useful diagnostics and recovery metadata.

These profiles are design targets until real hardware benchmarks and full validation prove them.

## 4. Source-of-truth and authority

For documentary work, distinguish:
- authoritative simulation state;
- presentation-only labels or UI hints;
- derived visual interpolation;
- illustrative effects.

Only authoritative campaign data can establish factual battle outcomes. Interpolation may make motion continuous between known positions, but must not create new strategic events. Presentation effects may communicate atmosphere, but cannot be presented as simulation facts.

## 5. Branch workflow

- `main` is the stable baseline.
- Work on the dedicated feature branch for the task.
- Use pull requests to review and record changes.
- Draft PR means unfinished.
- Do not merge or delete branches without explicit owner approval.
- Keep the documentary renderer and AMOS Lab isolated unless a deliberate integration task is approved.
- Before resuming old work, inspect the branch head, latest commits, PR state, and CI result. Do not rely on a branch name alone.

## 6. Quick resume checklist

When returning after months or years:

1. Open the repository README.
2. Read the branch catalog.
3. Check open PRs and their draft/merged state.
4. Check the latest successful CI run for the branch you intend to use.
5. Identify the latest commit that was actually tested on the target computer.
6. Confirm whether the target is campaign simulation, documentary rendering, or AMOS Lab.
7. Never merge a feature branch just to “clean up” the repository.

## 7. Known repository boundaries

- The root campaign HTML files are part of the campaign project.
- `docs/` stores project plans, audits, and historical orientation.
- `video2d/` belongs to the documentary-studio feature branch.
- `lab/` belongs to the AMOS Lab feature branch.
- A branch existing in GitHub does not mean its work is production-ready.
