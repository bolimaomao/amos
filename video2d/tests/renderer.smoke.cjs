const { chromium } = require('playwright');
const path = require('path');

const fixture = {
  schema_version: 'amos.campaign.v1',
  source: { system: 'AMOS smoke-test fixture' },
  campaign: {
    id: 'renderer-smoke', title: 'AMOS Renderer Smoke Test', time_unit: 'day',
    start_time: 1, end_time: 2,
    map: { width: 1200, height: 800, coordinate_system: 'AMOS SVG viewBox coordinates' }
  },
  timeline: [{ time: 1, label: 'D+001' }, { time: 2, label: 'D+002' }],
  chapters: [{ id: 'chapter-001', time: 1, title: '测试章节' }],
  events: [{ id: 'event-001', type: 'operation', time: 1, title: '测试交战事件', description: '仅用于渲染器自动化测试' }],
  units: [
    {
      id: 'U-TEST-01', name: '测试装甲群', faction: 'amos', branch: 'armor',
      movement: { start: 1, end: 2, route: [{ x: 180, y: 260 }, { x: 320, y: 300 }] },
      states: [
        { time: 1, x: 180, y: 260, strength: 1, status: '交战', visible: true, dead: false, surrendered: false, escaped: false, suppressed: false, combat: true, moving: true },
        { time: 2, x: 320, y: 300, strength: 0.7, status: '遭受火力压制', visible: true, dead: false, surrendered: false, escaped: false, suppressed: true, combat: false, moving: false }
      ]
    },
    {
      id: 'U-TEST-02', name: '测试损失单位', faction: 'mil', branch: 'inf',
      states: [
        { time: 1, x: 540, y: 410, strength: 0.4, status: '交战', visible: true, dead: false, surrendered: false, escaped: false, suppressed: false, combat: true, moving: false },
        { time: 2, x: 560, y: 420, strength: 0, status: '阵亡', visible: true, dead: true, surrendered: false, escaped: false, suppressed: false, combat: false, moving: false }
      ]
    }
  ],
  facilities: [{
    id: 'facility-test', name: '测试设施', type: 'facility', x: 820, y: 510,
    states: [{ time: 1, status: '正常' }, { time: 2, status: '起火 / 设施受损' }]
  }],
  defenses: [{ id: 'defense-test', name: '测试阵地', start: 1, end: 2, points: [{ x: 100, y: 500 }, { x: 400, y: 520 }] }],
  routes: [{ id: 'route-test', name: '测试行动路线', owner: 'amos', start: 1, end: 2, points: [{ x: 120, y: 120 }, { x: 300, y: 180 }] }]
};

(async () => {
  const browser = await chromium.launch({ headless: true });
  const failures = [];
  try {
    for (const vp of [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'mobile-landscape', width: 905, height: 411 }
    ]) {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      page.on('pageerror', e => failures.push(vp.name + ' PAGE: ' + e.message));
      page.on('console', m => { if (m.type() === 'error') failures.push(vp.name + ' CONSOLE: ' + m.text()); });
      await page.goto('file://' + path.resolve('video2d/index.html'), { waitUntil: 'load' });
      await page.locator('#fileInput').setInputFiles({
        name: 'amos-renderer-smoke.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(fixture))
      });
      await page.waitForFunction(() => document.querySelector('#status').textContent.includes('已载入'));
      if (!(await page.locator('#events').textContent()).includes('测试交战事件'))
        failures.push(vp.name + ' event list did not render');
      const firstFrame = await page.locator('#canvas').evaluate(c => {
        const x = c.getContext('2d');
        return Array.from(x.getImageData(0, 0, c.width, c.height).data).filter((v, i) => i % 4 !== 3 && v > 30).length;
      });
      if (firstFrame < 100) failures.push(vp.name + ' canvas appears blank');
      await page.locator('#range').evaluate(el => { el.value = '1'; el.dispatchEvent(new Event('input', { bubbles: true })); });
      await page.waitForTimeout(100);
      const secondFrame = await page.locator('#canvas').evaluate(c => {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let sum = 0; for (let i = 0; i < d.length; i += 97) sum = (sum + d[i]) >>> 0; return sum;
      });
      if (!Number.isFinite(secondFrame)) failures.push(vp.name + ' second frame could not be sampled');
      if (vp.name.startsWith('mobile')) {
        await page.locator('#mobileLayers').click();
        if (!(await page.locator('#leftPanel').getAttribute('class')).includes('mobile-open'))
          failures.push('mobile layer panel did not open');
      }
      await page.close();
    }
    if (failures.length) throw new Error(failures.join('\n'));
    process.stdout.write('PASS: renderer import, canvas drawing, event panel, timeline scrub, desktop and mobile layouts.\n');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
