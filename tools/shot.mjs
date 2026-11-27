// usage: node shot.mjs <outdir> <slide[:step]>... [--wait ms] [--q low|med|high] [--w 1920 --h 1080]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'fs';
const args = process.argv.slice(2);
const opt = { wait: 6000, q: 'low', w: 1920, h: 1080, url: 'http://localhost:8765/index.html' };
const shots = [];
for (let i = 0; i < args.length; i++) { const a = args[i]; if (a.startsWith('--')) { opt[a.slice(2)] = args[++i]; } else shots.push(a); }
const out = shots.shift(); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: +opt.w, height: +opt.h }, deviceScaleFactor: 1 });
const logs = [];
for (const s of shots) {
  const [sl, st = 0] = s.split(':');
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${s}] ${m.type()}: ${m.text()}`); });
  p.on('pageerror', e => logs.push(`[${s}] pageerror: ${e.message}`));
  await p.goto(`${opt.url}?shot=1&q=${opt.q}&dpr=1&sub=${opt.sub || 10}&s=${sl}&st=${st}`);
  await p.waitForTimeout(+opt.wait);
  const fps = await p.evaluate(() => window.Universe && Universe.fps);
  await p.screenshot({ path: `${out}/s${String(sl).padStart(2, '0')}_${st}.png` });
  console.log(`shot ${s} fps=${fps && fps.toFixed(1)}`);
  await p.close();
}
console.log(logs.join('\n') || 'no console errors');
await b.close();
