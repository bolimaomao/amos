#!/usr/bin/env node
'use strict';

// One-command production: export the authoritative AMOS campaign, then render the 4K film.
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const outputPath = path.resolve(process.argv[2] || path.join(root, 'video2d/output/AMOS_Frozen_Bastion_4K.mp4'));
const duration = Math.max(30, Number(process.argv[3] || 900));
const campaignPath = outputPath.replace(/\.mp4$/i, '') + '.campaign.json';
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json' };

(async () => {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.mkdirSync(path.dirname(campaignPath), { recursive: true });
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403); return res.end('Forbidden'); }
    fs.readFile(file, (error, bytes) => {
      if (error) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
      res.end(bytes);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ acceptDownloads: true });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto('http://127.0.0.1:' + server.address().port + '/AMOS_Frozen_Bastion.html', { waitUntil: 'load' });
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#exportCampaignBtn').click();
    const download = await downloadPromise;
    await download.saveAs(campaignPath);
    if (pageErrors.length) throw new Error('AMOS exporter page error: ' + pageErrors.join(' | '));
    const campaign = JSON.parse(fs.readFileSync(campaignPath, 'utf8'));
    if (campaign.schema_version !== 'amos.campaign.v1' || !campaign.timeline?.length || !campaign.units?.length || !campaign.events?.length)
      throw new Error('AMOS export is incomplete or has an unsupported schema.');
    console.log('Exported authoritative AMOS campaign:', campaignPath);
    console.log('Timeline:', campaign.timeline.length, '| formations:', campaign.units.length, '| events:', campaign.events.length);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
  console.log('Rendering 4K documentary for', duration, 'seconds. This is a real-time capture and may take at least that long.');
  const renderScript = path.join(__dirname, 'render-campaign.cjs');
  const result = spawnSync(process.execPath, [renderScript, campaignPath, outputPath, String(duration)], { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('4K render failed with exit code ' + result.status);
  console.log('Finished 4K documentary:', outputPath);
})().catch(error => {
  console.error(error);
  process.exit(1);
});
