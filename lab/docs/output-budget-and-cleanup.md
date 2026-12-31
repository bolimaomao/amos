# Output Budget, Workspace, and Cleanup

## Final-file budget

The 58 GB (58,000,000,000 bytes) cap applies only to the final exported video file. It does not cap source assets, project files, logs, audio stems, or temporary workspace data.

For a 900-second export:
- 300 Mbps video averages about 33.75 GB.
- 48 kHz / 24-bit stereo PCM is 2.304 Mbps, about 0.259 GB for 15 minutes (decimal units).
- Container overhead and metadata require additional headroom.

The exporter must calculate a safe video bitrate from the requested duration and the hard file-size ceiling. Use a safety reserve for container overhead and bitrate variability. Never assume a nominal bitrate guarantees a maximum file size. After export, inspect the actual file size; if it exceeds the cap, mark the job failed and retain diagnostics rather than silently delivering it.

## Temporary workspace

Each job receives a unique directory under a user-selected workspace, for example:

```
<workspace>/
  jobs/
    <job-id>/
      frames/
      audio/
      segments/
      logs/
      job-manifest.json
      resume-state.json
```

Do not use a global wildcard cleanup. Do not clean the whole output folder. The cleanup routine may only remove known generated intermediates inside the current job directory.

## Success cleanup

Cleanup is allowed only after all checks pass:
1. Final file exists and is non-empty.
2. Container can be probed.
3. Duration is within configured tolerance.
4. Width, height, and rational frame rate match the selected profile.
5. Expected video and audio streams are present.
6. A full decode or equivalent integrity check succeeds.
7. Final file size is at or below the configured cap.

After successful validation, delete frame pipes, intermediate segment files, and temporary mixdowns if the user has enabled automatic cleanup. Preserve the final export, project, source assets, final audio stems (if requested), and a compact job report.

## Failure and cancellation

On failure, preserve the manifest, logs, and the smallest set of intermediates needed for resume or diagnosis. Mark each intermediate as safe-to-delete, required-for-resume, or diagnostic. Never claim cleanup succeeded unless deletion was confirmed.

## Disk-space guard

Before rendering, estimate peak workspace requirements and check free space on the selected workspace volume. Warn before starting if the estimate exceeds available space. The system drive must not be used implicitly when a custom workspace has been selected.
