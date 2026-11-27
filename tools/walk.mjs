// Drive the deck like a viewer: intro → Begin (sound on) → every step forward → some back → jumps. Report errors.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'fs';
const url = process.argv[2] || 'http://localhost:8766/intelligence-explosion.html';
mkdirSync('../shots/walk', { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle', '--autoplay-policy=no-user-gesture-required'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errs = [];
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.goto(url + '?q=low');
await p.waitForTimeout(2500);
await p.screenshot({ path: '../shots/walk/intro.png' });
await p.click('#begin');
await p.waitForTimeout(1200);
const state = () => p.evaluate(() => [Deck.cur, Deck.step, Deck.slides.length, window.Sound && Sound.on, window.Universe && Universe.N]);
console.log('after begin', await state());
let guard = 0, last = '';
while (guard++ < 200) {
  const [c, s, n] = await state();
  if (c === 2 && s === 0) { await p.waitForTimeout(400); await p.screenshot({ path: '../shots/walk/title-early.png' }); }
  if (c === n - 1 && s >= (await p.evaluate(() => Deck.slides[Deck.cur].steps))) break;
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(450);
  if (guard === 40) await p.screenshot({ path: '../shots/walk/mid-transition.png' });
}
console.log('reached end', await state(), 'presses', guard);
for (let i = 0; i < 12; i++) { await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(120); }
console.log('after rapid back x12', await state());
await p.keyboard.press('Home'); await p.waitForTimeout(500); console.log('home', await state());
await p.keyboard.press('End'); await p.waitForTimeout(500); console.log('end', await state());
for (let i = 0; i < 25; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(80); }
console.log('after wheel burst (should move few)', await state());
await p.evaluate(() => Deck.go(8, 3)); await p.waitForTimeout(800);
await p.evaluate(() => { const r = document.querySelector('#dm'); r.value = 7; r.dispatchEvent(new Event('input')); });
console.log('metr readouts at 7mo', await p.evaluate(() => [document.querySelector('#ro-m').textContent, document.querySelector('#ro-y').textContent]));
await p.mouse.click(700, 500); await p.waitForTimeout(300); console.log('click advances', await state());
console.log(errs.length ? errs.join('\n') : 'no console errors');
await b.close();
