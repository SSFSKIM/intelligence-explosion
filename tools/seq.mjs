// Capture a real-time sequence of frames after entering a slide (no sim sub-stepping).
import { chromium } from 'playwright-core';
const [slide, ...times] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-gl=angle'] });
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
await p.goto(`http://localhost:8765/index.html?shot=1&q=low&dpr=1&sub=${process.env.SUB || 1}&s=${slide - 1}&st=0`); await p.waitForTimeout(4000);
await p.evaluate(s => Deck.go(s - 1), +slide); const t0 = Date.now();
for (const t of times) { await p.waitForTimeout(Math.max(0, +t - (Date.now() - t0))); await p.screenshot({ path: `../shots/seq/s${slide}_${t}.png` }); console.log('t', t, 'fps', await p.evaluate(() => Universe.fps.toFixed(0))); }
await b.close();
