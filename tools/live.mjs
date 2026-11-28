import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-gl=angle'] });
const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto('https://ssfskim.github.io/intelligence-explosion/?shot=1&q=low&sub=10&s=11&st=2'); await p.waitForTimeout(10000);
await p.screenshot({ path: '../shots/live.png' }); console.log(errs.join('\n') || 'live: no console errors'); await b.close();
