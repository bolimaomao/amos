# AMOS Lab — Master Template

This branch is an isolated development track for the AMOS production laboratory. It is intentionally separate from the active documentary distribution renderer branch and does not modify it.

## Purpose

Build a reusable production template that can create:
- **STANDARD distribution export:** 4K UHD, 60 FPS, H.264, AAC.
- **MASTER high-quality export:** 4K UHD, 120 FPS, HEVC Main 10, 48 kHz / 24-bit PCM audio.
- Future experimental profiles (including 8K) only after hardware and workflow validation.

The laboratory template owns its own configuration, render orchestration, validation, temporary-workspace management, and export profiles. It must not import or mutate files from the active `feature/2d-documentary-studio` branch at runtime.

## Initial master profile (provisional)

- Resolution: 3840×2160
- Frame rate: 120 FPS, true temporal sampling (not duplicated 30 FPS frames)
- Video: HEVC Main 10, target 300 Mbps
- Audio: 48 kHz, 24-bit PCM, stereo master mix
- Optional isolated stems: ambience, battle SFX, music, narration/radio
- Maximum final output file size: **58 GB**
- Default planning duration: 900 seconds (15 minutes)

The 300 Mbps target is a quality target, not a hard-coded guarantee. The exporter must calculate the available bitrate from the requested duration, audio payload, container overhead, and the 58 GB hard cap. It must reject or adjust a render before encoding if the configured output could exceed the cap.

## Storage and safety rules

- The 58 GB limit applies to the final exported video file only.
- Working files, project files, source assets, logs, and temporary render data are outside that output-file cap.
- All temporary data must live under a dedicated user-selected workspace, never silently default to the Windows system drive when another workspace is configured.
- Never delete files outside the renderer's own uniquely named temporary job directory.
- On success, validate the final file (duration, dimensions, frame rate, video/audio streams, decodability, and size) before cleaning temporary intermediates.
- On failure or cancellation, preserve a resumable manifest and diagnostic logs; do not delete the only recoverable intermediate data.
- Cleanup must be explicit, logged, idempotent, and constrained to the job directory.
- Do not change the currently running distribution render or its stable JPEG/FFmpeg/AMF pipeline from this branch.

## Development sequence

1. Lock the profile schema and output-size estimator.
2. Implement isolated workspace/job manifests and safe cleanup.
3. Implement time-accurate 60/120 FPS sampling.
4. Add HEVC Main 10 + PCM export profile and bitrate cap enforcement.
5. Add validation and short hardware benchmarks.
6. Only then consider integrating reusable AMOS campaign presentation inputs.

No merge into `main` or the active distribution branch without explicit user approval and local acceptance.
