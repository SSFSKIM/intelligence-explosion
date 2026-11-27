import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-gl=angle'] });
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(`http://localhost:8765/index.html?shot=1&q=low&dpr=1&s=1&st=0`); await p.waitForTimeout(4000);
await p.evaluate(() => Deck.go(1)); const t0 = Date.now();
for (const t of [200, 600, 1000, 1500, 2000, 2350, 2800, 3500, 5000, 8000]) { await p.waitForTimeout(Math.max(0, t - (Date.now() - t0))); console.log(t, JSON.stringify(await p.evaluate(() => Universe.probe()))); }
await b.close();
