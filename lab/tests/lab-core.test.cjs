'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  calculateVideoBitrateBudget,
  estimateExportBytes,
  assertFinalFileWithinBudget
} = require('../lib/output-budget.cjs');
const {
  createJobWorkspace,
  cleanupSuccessfulJob,
  safeJobId
} = require('../lib/job-workspace.cjs');

test('15-minute 300 Mbps master is comfortably below the 58 GB ceiling', () => {
  const estimated = estimateExportBytes({
    durationSeconds: 900,
    videoBitrateBps: 300_000_000,
    audioBitrateBps: 2_304_000
  });
  assert.ok(estimated < 35_000_000_000);
  assert.equal(assertFinalFileWithinBudget(estimated, 58_000_000_000), true);
});

test('bitrate budget reserves headroom under the final file-size cap', () => {
  const budget = calculateVideoBitrateBudget({ durationSeconds: 900 });
  assert.ok(budget.videoBitrateBps > 400_000_000);
  assert.ok(budget.estimatedFinalBytes <= 58_000_000_000);
});

test('final file size guard rejects an oversized export', () => {
  assert.throws(
    () => assertFinalFileWithinBudget(58_000_000_001, 58_000_000_000),
    error => error.code === 'AMOS_FINAL_SIZE_LIMIT_EXCEEDED'
  );
});

test('job identifiers reject traversal', () => {
  assert.throws(() => safeJobId('../outside'));
  assert.throws(() => safeJobId('..'));
  assert.equal(safeJobId('render-2026-12-31'), 'render-2026-12-31');
});

test('successful cleanup removes only job temporary directories and preserves project/logs', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'amos-lab-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const job = createJobWorkspace(root, 'test-job');
  fs.writeFileSync(path.join(job.jobDir, 'frames', 'frame-0001.jpg'), 'frame');
  fs.writeFileSync(path.join(job.jobDir, 'logs', 'render.log'), 'log');
  fs.writeFileSync(path.join(job.jobDir, 'project', 'timeline.json'), '{}');

  const result = cleanupSuccessfulJob(job.jobDir);
  assert.deepEqual(result.removed.sort(), ['audio-temp', 'frames', 'segments', 'tmp'].sort());
  assert.equal(fs.existsSync(path.join(job.jobDir, 'frames')), false);
  assert.equal(fs.existsSync(path.join(job.jobDir, 'logs', 'render.log')), true);
  assert.equal(fs.existsSync(path.join(job.jobDir, 'project', 'timeline.json')), true);
  const manifest = JSON.parse(fs.readFileSync(job.manifestPath, 'utf8'));
  assert.equal(manifest.status, 'completed-cleaned');
});

test('cleanup refuses a directory without an AMOS job marker', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'amos-lab-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const jobDir = path.join(root, 'jobs', 'not-a-job');
  fs.mkdirSync(jobDir, { recursive: true });
  fs.mkdirSync(path.join(jobDir, 'frames'));
  assert.throws(() => cleanupSuccessfulJob(jobDir), /marker is missing/);
});
