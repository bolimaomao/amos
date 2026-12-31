'use strict';

const fs = require('node:fs');
const path = require('node:path');

const MARKER = '.amos-lab-job.json';
const TEMP_DIRS = Object.freeze(['frames', 'segments', 'audio-temp', 'tmp']);

function safeJobId(jobId) {
  if (typeof jobId !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(jobId) || jobId === '.' || jobId === '..') {
    throw new TypeError('jobId must be a simple 1–80 character identifier');
  }
  return jobId;
}

function isInside(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return relative !== '' && !relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative);
}

function createJobWorkspace(workspaceRoot, jobId) {
  const id = safeJobId(jobId);
  const root = path.resolve(workspaceRoot);
  const jobDir = path.resolve(root, 'jobs', id);
  if (!isInside(root, jobDir)) throw new Error('Resolved job directory escaped the workspace root');

  fs.mkdirSync(path.join(root, 'jobs'), { recursive: true });
  fs.mkdirSync(jobDir, { recursive: false });
  const manifest = {
    product: 'AMOS Lab',
    schema: 'amos.lab.job.v1',
    jobId: id,
    createdAt: new Date().toISOString(),
    status: 'running',
    temporaryDirectories: [...TEMP_DIRS]
  };
  fs.writeFileSync(path.join(jobDir, MARKER), JSON.stringify(manifest, null, 2), { flag: 'wx' });
  for (const name of [...TEMP_DIRS, 'logs', 'project']) {
    fs.mkdirSync(path.join(jobDir, name), { recursive: false });
  }
  return { root, jobDir, manifestPath: path.join(jobDir, MARKER), manifest };
}

function cleanupSuccessfulJob(jobDir) {
  const resolvedJob = path.resolve(jobDir);
  const jobsRoot = path.resolve(path.dirname(resolvedJob));
  if (path.basename(jobsRoot) !== 'jobs') {
    throw new Error('Refusing cleanup: target is not a direct child of a jobs directory');
  }
  const markerPath = path.join(resolvedJob, MARKER);
  if (!fs.existsSync(markerPath)) throw new Error('Refusing cleanup: AMOS Lab job marker is missing');

  const manifest = JSON.parse(fs.readFileSync(markerPath, 'utf8'));
  if (manifest.product !== 'AMOS Lab' || manifest.schema !== 'amos.lab.job.v1' || manifest.status !== 'running') {
    throw new Error('Refusing cleanup: job marker is invalid or job is not in a cleanable state');
  }

  const removed = [];
  for (const name of TEMP_DIRS) {
    const target = path.resolve(resolvedJob, name);
    if (!isInside(resolvedJob, target)) throw new Error('Refusing cleanup: temporary path escaped job directory');
    if (fs.existsSync(target)) {
      fs.rmSync(target, { recursive: true, force: false });
      removed.push(name);
    }
  }

  manifest.status = 'completed-cleaned';
  manifest.cleanedAt = new Date().toISOString();
  fs.writeFileSync(markerPath, JSON.stringify(manifest, null, 2));
  return { removed, preserved: ['logs', 'project', MARKER] };
}

module.exports = { createJobWorkspace, cleanupSuccessfulJob, safeJobId };
