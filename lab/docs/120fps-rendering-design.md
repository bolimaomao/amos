# True 120 FPS Rendering Design

The MASTER profile must generate 120 temporally sampled frames per second. It must not obtain 120 FPS by repeating or merely interpolating a finished 30 FPS export.

## Timing contract

- Frame rate is represented as a rational value (120/1).
- Frame n is sampled at presentation time n / 120 seconds.
- Presentation time is mapped through the campaign's existing deterministic presentation schedule.
- Camera interpolation, unit position interpolation, visual effects, and animated overlays must evaluate at that exact presentation time.
- Discrete simulation state transitions remain tied to their authoritative event timestamps; higher output FPS must not invent new simulation events.
- Audio remains continuous and synchronized to the same presentation timeline.

## Performance strategy

- Render in bounded segments or bounded streaming batches.
- Do not hold all frames or PCM samples for the full documentary in RAM.
- Prefer direct frame streaming into the encoder or short-lived segment files over a giant JPEG spool.
- Release per-frame buffers promptly.
- Keep temporary files under the job-specific workspace.
- Support resume from validated segment boundaries.
- Benchmark 4K 60 FPS and 4K 120 FPS on the target machine before committing to a production default.

## Hardware compatibility

Probe encoder availability and supported pixel formats at runtime. Do not assume that an AMD AMF encoder supports every requested HEVC Main 10 configuration on every driver version. If the selected hardware path cannot satisfy the profile, report the limitation and offer a validated software fallback; do not silently downgrade bit depth, frame rate, or codec.

## Acceptance tests

- Verify output reports 120/1 FPS and the expected frame count.
- Use a time-varying motion test scene to detect duplicated frames.
- Verify monotonic timestamps and audio synchronization.
- Measure peak RAM, VRAM if available, workspace peak usage, and render throughput.
- Confirm successful cleanup only removes the current job's generated temporary files.
- Confirm failure preserves resume metadata and diagnostics.
