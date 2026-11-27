/* Deck — slide sequencing, build steps, scene changes, input, HUD and intro.
   A slide is { act, html, scene, steps?, init?, enter?, onStep?, leave?, frame? } (see slides.js).
   Elements with data-s="k" appear at build step k; data-x="k" hides them again at step k. */
(() => {
'use strict';
const qs = new URLSearchParams(location.search);
const SL = window.SLIDES;
const $ = s => document.querySelector(s);
const body = document.body, stage = $('#stage');
const SHOT = qs.has('shot');
const ACTS = ['Prologue', 'Act I · The Curves', 'Act II · The Loop', 'Act III · Atoms', 'Act IV · The Choice'];
const PAL = ['cold', 'ember', 'gold', 'white', 'blue'];
let cur = -1, step = 0, started = false, navCount = 0, lastNav = 0, lastInput = performance.now();

// ------------------------------------------------------------------ layout
function fit(){
  const s = Math.min(innerWidth/1920, innerHeight/1080);
  stage.style.transform = `translate(${(innerWidth - 1920*s)/2}px, ${(innerHeight - 1080*s)/2}px) scale(${s})`;
  document.documentElement.style.setProperty('--ui-scale', Math.max(.55, Math.min(1.15, Math.min(innerWidth/1440, innerHeight/900))));
}
addEventListener('resize', fit); fit();

// ------------------------------------------------------------------ build
function ctxFor(s){
  if (s._ctx) return s._ctx;
  const c = s._ctx = { slide: s, el: s.el, U: window.Universe, F: window.Formations, S: window.Sound, fx: window.fx, timers: [], cancels: [], simq: [],
    after(ms, fn){ const t = setTimeout(() => { if (SL[cur] === s) fn(); }, ms); this.timers.push(t); return t; },
    own(cancel){ if (cancel) this.cancels.push(cancel); return cancel; },
    /** run fn once the particle simulation has advanced `sec` seconds (stays in step with the visuals on slow GPUs) */
    sim(sec, fn){ const U = window.Universe; this.simq.push({ t: (U ? U.time : 0) + sec, fn }); },
    clear(){ this.simq = []; this.timers.forEach(clearTimeout); this.timers = []; this.cancels.forEach(f => { try { f.cancel ? f.cancel() : f(); } catch (e) {} }); this.cancels = []; },
    morph(f, o = {}, m = {}){ morphTo(f, o, m); },
    set(p, instant){ window.Universe.set(p, instant); },
    get step(){ return step; } };
  return c;
}
SL.forEach((s, i) => {
  const el = document.createElement('section');
  el.className = 'slide' + (s.cls ? ' ' + s.cls : '');
  el.dataset.i = i; el.innerHTML = s.html || '';
  stage.appendChild(el); s.el = el; s.i = i;
  el.querySelectorAll('.split').forEach(n => fx.split(n));
  const groups = {};
  el.querySelectorAll('.r, .split').forEach(n => {
    if (n.style.getPropertyValue('--d')) return;
    const host = n.closest('[data-s]'); const g = host ? host.dataset.s : '0';
    const k = groups[g] = (groups[g] ?? -1) + 1;
    n.style.setProperty('--d', (n.dataset.d != null ? +n.dataset.d : (g === '0' ? .35 : .05) + k*.11).toFixed(2) + 's');
  });
  if (s.steps == null) s.steps = Math.max(0, ...[...el.querySelectorAll('[data-s]')].map(n => +n.dataset.s));
  if (s.init) s.init(el, ctxFor(s));
});

// ------------------------------------------------------------------ scenes
let formKey = '', formSwirl = 0, palName = '';
function morphTo(f, o = {}, m = {}){
  const key = f + JSON.stringify(o), swirl = m.swirl || 0;
  if (key === formKey && !m.force) {
    if (swirl !== formSwirl && Universe.ok) { formSwirl = swirl; Universe.setSwirl(swirl, m.swirlDiff); }
    return;
  }
  formKey = key; formSwirl = swirl;
  if (Universe.ok) Universe.setTarget(Formations.make(f, Universe.N, o), m);
}
function sceneFor(s, n){
  let sc = typeof s.scene === 'function' ? s.scene(n) : s.scene;
  if (Array.isArray(sc)) sc = sc[Math.min(n, sc.length - 1)];
  return sc || {};
}
function applyScene(s, n, instant){
  if (!Universe.ok) return;
  const sc = sceneFor(s, n);
  const set = { ...Universe.defaults(), eye: [0, 0, 16], at: [0, 0, 0], camRate: 1.1, ...(sc.set || {}) };
  const pal = sc.pal || PAL[s.act];
  if (pal !== palName) { palName = pal; set.pal = pal; set.palDur = sc.palDur; }
  Universe.set(set, instant);
  if (sc.f) morphTo(sc.f, sc.o || {}, sc.m || {});
}

// ------------------------------------------------------------------ navigation
function applySteps(s, n){
  s.el.querySelectorAll('[data-s]').forEach(e => e.classList.toggle('on', +e.dataset.s <= n));
  s.el.querySelectorAll('[data-x]').forEach(e => e.classList.toggle('x', +e.dataset.x <= n));
  s.el.querySelectorAll('[data-ui]').forEach(e => { e.inert = !!e.closest('[data-s]:not(.on), [data-x].x'); });
}
function go(i, toStep = 0){
  i = Math.max(0, Math.min(SL.length - 1, i));
  if (i === cur) { setStep(toStep); return; }
  const prev = SL[cur], dir = i > cur ? 1 : -1;
  if (prev) {
    const pe = prev.el; pe.classList.remove('active'); pe.classList.add('out'); pe.inert = true;
    ctxFor(prev).clear(); if (prev.leave) prev.leave(pe, ctxFor(prev));
    clearTimeout(pe._t); pe._t = setTimeout(() => pe.classList.remove('out', 'live'), 750);
  }
  cur = i; step = Math.max(0, Math.min(toStep, SL[i].steps));
  const s = SL[i], el = s.el;
  clearTimeout(el._t); el.classList.remove('out'); el.inert = false;
  applySteps(s, step);
  el.classList.add('live'); void el.offsetWidth; el.classList.add('active');
  body.dataset.act = s.act;
  applyScene(s, step);
  if (window.Sound) { Sound.setAct(s.act); if (!s.quietIn) Sound.whoosh(.7 + .3*Math.random(), 1.2); }
  const c = ctxFor(s);
  if (s.enter) s.enter(el, c, dir);
  if (step && s.onStep) s.onStep(step, el, c, dir > 0);
  hud();
  if (!SHOT) history.replaceState(null, '', '#' + (i + 1));
}
function setStep(n){
  const s = SL[cur]; n = Math.max(0, Math.min(n, s.steps));
  if (n === step) return;
  const fwd = n > step; step = n;
  applySteps(s, n); applyScene(s, n);
  if (s.onStep) s.onStep(n, s.el, ctxFor(s), fwd);
  if (fwd && window.Sound && !s.quietSteps) Sound.whoosh(.35, .8);
  hud();
}
function next(){ mark(); const s = SL[cur]; if (step < s.steps) setStep(step + 1); else if (cur < SL.length - 1) go(cur + 1); }
function prev(){ mark(); if (step > 0) setStep(step - 1); else if (cur > 0) go(cur - 1, SL[cur - 1].steps); }
function mark(){ navCount++; lastNav = performance.now(); cue(false); }
window.Deck = { go, next, prev, get cur(){ return cur; }, get step(){ return step; }, slides: SL };

// ------------------------------------------------------------------ HUD
const ticks = $('#hud-ticks');
SL.forEach((s, i) => { if (i && SL[i - 1].act !== s.act) { const t = document.createElement('i'); t.style.left = (i/(SL.length - 1)*100) + '%'; ticks.appendChild(t); } });
function hud(){
  const s = SL[cur];
  $('#hud-act').textContent = s.label || ACTS[s.act];
  $('#hud-count').textContent = String(cur + 1).padStart(2, '0') + ' / ' + String(SL.length).padStart(2, '0');
  const frac = (cur + (s.steps ? step/(s.steps + 1) : 0))/(SL.length - 1);
  $('#hud-bar').style.width = Math.min(100, frac*100) + '%';
}
let cueTimer;
function cue(show){
  const c = $('#hud-cue');
  if (show === false) { c.classList.remove('show'); clearTimeout(cueTimer); cueTimer = setTimeout(() => cue(true), navCount < 4 ? 3500 : 14000); return; }
  if (cur >= SL.length - 1 && step >= SL[cur].steps) return;
  c.querySelector('.txt').textContent = step < SL[cur].steps ? 'Click or press → to continue' : 'Click or press → for the next slide';
  c.classList.add('show');
}

// ------------------------------------------------------------------ input
function interactive(t){ return t.closest && t.closest('[data-ui], button, a, input, #hud-nav, #hud-tools, #intro, #help'); }
/** a focused native control that handles this key itself (sliders take arrows/Home/End; buttons take Space/Enter) */
function ownsKey(t, k){
  if (!t || !t.matches) return false;
  if (t.matches('input, select, textarea, [contenteditable]')) return true;
  return t.matches('button, a[href]') && (k === ' ' || k === 'Enter');
}
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  lastInput = performance.now();
  if (ownsKey(e.target, e.key)) return;
  if (!started) { if (['Enter', ' ', 'ArrowRight'].includes(e.key)) { e.preventDefault(); begin(); } return; }
  const k = e.key;
  if ($('#help').classList.contains('show') && k !== '?' && k !== 'h') { $('#help').classList.remove('show'); if (k === 'Escape') return; }
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
  else if (k === 'Home') go(0); else if (k === 'End') go(SL.length - 1);
  else if (k === 'f' || k === 'F') toggleFs();
  else if (k === 'm' || k === 'M') toggleSound();
  else if (k === 'b' || k === 'B' || k === '.') $('#blackout').classList.toggle('on');
  else if (k === '?' || k === 'h' || k === 'H') $('#help').classList.toggle('show');
});
// a control clicked or dragged with the pointer gives focus back, so → / Space keep driving the deck
// (keyboard users who Tab to a control keep its native keys)
addEventListener('pointerup', () => setTimeout(() => { const a = document.activeElement; if (a && a !== body && a.matches('button, input')) a.blur(); }), true);
addEventListener('click', e => {
  if ($('#help').classList.contains('show') && e.target.closest && e.target.closest('#help')) { $('#help').classList.remove('show'); return; }
  if (!started || interactive(e.target)) return;
  if ($('#help').classList.contains('show')) { $('#help').classList.remove('show'); return; }
  if (e.clientX < innerWidth*.12) prev(); else next();
});
let wheelAcc = 0, wheelLock = 0;
addEventListener('wheel', e => {
  if (!started || interactive(e.target)) return;
  const now = performance.now();
  if (now < wheelLock) { wheelLock = now + 250; return; } // swallow trackpad inertia
  wheelAcc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  if (Math.abs(wheelAcc) > 60) { wheelAcc > 0 ? next() : prev(); wheelAcc = 0; wheelLock = now + 700; }
}, { passive: true });
let touch0 = null;
addEventListener('touchstart', e => { touch0 = [e.touches[0].clientX, e.touches[0].clientY, performance.now()]; }, { passive: true });
addEventListener('touchend', e => {
  if (!touch0 || !started) return; const t = e.changedTouches[0]; const dx = t.clientX - touch0[0], dy = t.clientY - touch0[1];
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); e.preventDefault(); } touch0 = null;
});
let idleT;
addEventListener('pointermove', () => { body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => body.classList.add('idle'), 2600); lastInput = performance.now(); }, { passive: true });

function toggleFs(){ if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
function toggleSound(){ if (!window.Sound) return; const on = Sound.toggle(); if (on) Sound.setAct(SL[cur]?.act || 0); $('#btn-sound').textContent = on ? 'Sound on' : 'Sound off'; }
$('#hud-prev').addEventListener('click', prev); $('#hud-next').addEventListener('click', next);
$('#btn-sound').addEventListener('click', toggleSound); $('#btn-fs').addEventListener('click', toggleFs);
$('#btn-help').addEventListener('click', () => $('#help').classList.toggle('show'));

// ------------------------------------------------------------------ intro / start
const opt = { sound: true, fs: true };
document.querySelectorAll('.opt').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const k = b.dataset.k; opt[k] = !opt[k]; b.classList.toggle('on', opt[k]); }));
$('#begin').addEventListener('click', e => { e.stopPropagation(); begin(); });
function begin(){
  if (started) return; started = true;
  body.classList.add('started'); $('#intro').classList.add('gone');
  if (opt.fs && !SHOT) toggleFs();
  if (opt.sound && window.Sound && !SHOT) { Sound.start(); $('#btn-sound').textContent = 'Sound on'; } else $('#btn-sound').textContent = 'Sound off';
  const h = parseInt(location.hash.slice(1), 10);
  const start = SHOT ? (+qs.get('s') || 1) - 1 : (h > 0 ? h - 1 : 0);
  go(start, SHOT ? +(qs.get('st') || 0) : 0);
  if (!SHOT) cue(false);
}

let glOk = false;
try { glOk = !!(window.Universe && Universe.init($('#gl'))); } catch (e) { console.warn('WebGL unavailable:', e); }
if (!glOk) body.classList.add('nogl');
else {
  // the intro sits over the dust field
  Universe.set({ ...Universe.defaults(), pal: 'cold', bright: .9, nebula: .3, orbit: .015, eye: [0, 0, 16] }, true);
  Universe.setTarget(Formations.make('dust', Universe.N, {}), { stagger: 0 });
}
const ready = document.fonts ? document.fonts.ready : Promise.resolve();
ready.then(() => { body.classList.add('fonts'); if (SHOT) setTimeout(begin, 50); });

// keep active slide hooks ticking
let lt = performance.now();
(function loop(now){ requestAnimationFrame(loop); const dt = Math.min(.05, (now - lt)/1000); lt = now; const s = SL[cur]; if (!s) return; const c = ctxFor(s);
  if (c.simq.length && window.Universe){ const t = Universe.time; const due = c.simq.filter(q => q.t <= t); if (due.length){ c.simq = c.simq.filter(q => q.t > t); due.forEach(q => q.fn()); } }
  if (s.frame) s.frame(dt, now/1000, c); })(lt);
})();
