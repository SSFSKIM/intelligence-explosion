/* Sound — a generative score, synthesized live with WebAudio (no audio files).
   A drone and a slow pad glide through a rising chord progression, one chord per act
   (Am → F → C → G → D), with the filter opening as the story heats up. Transitions get a
   filtered-noise whoosh; the title gets an impact; the loop slide gets an accelerating pulse. */
(() => {
'use strict';
const S = (window.Sound = { on: false, ready: false, act: 0, lvl: 1 });
let ctx, master, score, bus, verb, verbIn, padF, padG, droneG, droneF, shimmerG, noise, pulseTimer = null;
const voices = [], drones = [];
const CHORDS = [
  [110.00, 164.81, 220.00, 261.63, 329.63],   // A minor
  [87.31, 130.81, 174.61, 220.00, 329.63],    // F maj7-ish
  [130.81, 196.00, 261.63, 329.63, 392.00],   // C
  [98.00, 146.83, 196.00, 246.94, 293.66],    // G
  [146.83, 220.00, 293.66, 369.99, 440.00],   // D (brightest)
];
const ROOTS = [55.00, 43.65, 65.41, 49.00, 73.42];
const BRIGHT = [520, 760, 1100, 1600, 2300];

function impulse(sec = 4.8, decay = 3.2){ const len = Math.floor(ctx.sampleRate*sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random()*2 - 1)*Math.pow(1 - i/len, decay); } return b; }

S.init = function(){
  if (S.ready) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.attack.value = .02; comp.release.value = .4;
  master.connect(comp); comp.connect(ctx.destination);
  // score level (Sound.level) sits after the dry bus and the reverb return, so a fade takes both
  score = ctx.createGain(); score.gain.value = S.lvl; score.connect(master);
  bus = ctx.createGain(); bus.gain.value = 1; bus.connect(score);
  verb = ctx.createConvolver(); verb.buffer = impulse(); verbIn = ctx.createGain(); verbIn.gain.value = .9; verbIn.connect(verb);
  const verbOut = ctx.createGain(); verbOut.gain.value = .55; verb.connect(verbOut); verbOut.connect(score);
  // pad
  padF = ctx.createBiquadFilter(); padF.type = 'lowpass'; padF.frequency.value = BRIGHT[0]; padF.Q.value = .7;
  padG = ctx.createGain(); padG.gain.value = .065; padF.connect(padG); padG.connect(bus); padG.connect(verbIn);
  const lfo = ctx.createOscillator(); lfo.frequency.value = .07; const lfoG = ctx.createGain(); lfoG.gain.value = 180; lfo.connect(lfoG); lfoG.connect(padF.frequency); lfo.start();
  CHORDS[0].forEach((f, k) => { const g = ctx.createGain(); g.gain.value = k === 0 ? .5 : .32; g.connect(padF);
    const pair = [-6, 6].map(det => { const o = ctx.createOscillator(); o.type = k < 2 ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.detune.value = det + (Math.random() - .5)*4; o.connect(g); o.start(); return o; });
    voices.push({ g, osc: pair }); });
  // drone
  droneF = ctx.createBiquadFilter(); droneF.type = 'lowpass'; droneF.frequency.value = 240;
  droneG = ctx.createGain(); droneG.gain.value = .18; droneF.connect(droneG); droneG.connect(bus);
  [[1, 'sine', 0], [1.0025, 'sine', 0], [2, 'triangle', 0]].forEach(([m, type]) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = ROOTS[0]*m; const g = ctx.createGain(); g.gain.value = m === 2 ? .18 : .5; o.connect(g); g.connect(droneF); o.start(); drones.push({ o, m }); });
  // shimmer: high partials that only appear in the late acts
  shimmerG = ctx.createGain(); shimmerG.gain.value = 0; shimmerG.connect(verbIn);
  [880, 1318.5, 1760, 2637].forEach((f, k) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = .0;
    const l = ctx.createOscillator(); l.frequency.value = .05 + k*.031; const lg = ctx.createGain(); lg.gain.value = .012; l.connect(lg); lg.connect(g.gain); l.start(); o.connect(g); g.connect(shimmerG); o.start(); });
  // white noise buffer for whooshes
  noise = ctx.createBuffer(1, ctx.sampleRate*2, ctx.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random()*2 - 1;
  S.ready = true;
};
S.start = function(){ S.init(); if (!ctx) return; ctx.resume(); S.on = true; master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(.85, ctx.currentTime, 1.2); };
S.stop = function(){ if (!ctx) return; S.on = false; master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(0, ctx.currentTime, .25); };
S.toggle = () => (S.on ? S.stop() : S.start(), S.on);
/** level meter for automated checks: returns { rms, peak } of the master output over one analyser frame */
S.meter = () => { if (!S._an) { S._an = ctx.createAnalyser(); S._an.fftSize = 8192; master.connect(S._an); } const d = new Float32Array(S._an.fftSize); S._an.getFloatTimeDomainData(d); let r = 0, pk = 0; for (const v of d) { r += v*v; pk = Math.max(pk, Math.abs(v)); } return { rms: Math.sqrt(r/d.length), peak: pk }; };

S.setAct = function(a){
  if (!S.ready) { S.act = a; return; }
  const t = ctx.currentTime; a = Math.max(0, Math.min(4, a)); S.act = a;
  CHORDS[a].forEach((f, k) => voices[k].osc.forEach(o => o.frequency.setTargetAtTime(f, t, 1.4)));
  drones.forEach(d => d.o.frequency.setTargetAtTime(ROOTS[a]*d.m, t, 1.8));
  padF.frequency.setTargetAtTime(BRIGHT[a], t, 2);
  padG.gain.setTargetAtTime(.06 + a*.01, t, 2);
  droneF.frequency.setTargetAtTime(220 + a*70, t, 2);
  shimmerG.gain.setTargetAtTime(a >= 3 ? 1 : a === 2 ? .45 : 0, t, 3);
};
/** fade the whole score (0..1) — e.g. near-silence for the finale; remembered until the audio graph exists */
S.level = (v, tc = 1.5) => { S.lvl = v; if (!S.ready) return; score.gain.setTargetAtTime(v, ctx.currentTime, tc); };

S.whoosh = function(amt = 1, dur = 1.1){
  if (!S.on) return; const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noise;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.3; f.frequency.setValueAtTime(240, t); f.frequency.exponentialRampToValueAtTime(2600*amt + 400, t + dur*.6); f.frequency.exponentialRampToValueAtTime(500, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09*amt, t + dur*.45); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  src.connect(f); f.connect(g); g.connect(bus); g.connect(verbIn); src.start(t); src.stop(t + dur + .1);
};
S.boom = function(){
  if (!S.on) return; const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(26, t + 1.8);
  const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.6, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 3.2);
  o.connect(g); g.connect(bus); g.connect(verbIn); o.start(t); o.stop(t + 3.3);
  const src = ctx.createBufferSource(); src.buffer = noise; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(120, t + 2);
  const ng = ctx.createGain(); ng.gain.setValueAtTime(.24, t); ng.gain.exponentialRampToValueAtTime(.0001, t + 2.2);
  src.connect(f); f.connect(ng); ng.connect(bus); ng.connect(verbIn); src.start(t); src.stop(t + 2.3);
};
/** rising noise + pitch: the inhale before an impact */
S.riser = function(dur = 1.4){
  if (!S.on) return; const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(5000, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + dur*.95); g.gain.linearRampToValueAtTime(0, t + dur + .05);
  src.connect(f); f.connect(g); g.connect(bus); src.start(t); src.stop(t + dur + .1);
};
S.tick = function(freq = 1900, vol = .025){
  if (!S.on) return; const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq; const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .08);
  o.connect(g); g.connect(bus); g.connect(verbIn); o.start(t); o.stop(t + .1);
};
S.chime = function(freq = 880, vol = .05){
  if (!S.on) return; const t = ctx.currentTime;
  [1, 2.01, 3.02].forEach((m, k) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq*m; const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol/(k + 1), t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + 2.5/(k + 1));
    o.connect(g); g.connect(verbIn); g.connect(bus); o.start(t); o.stop(t + 2.6); });
};
/** a soft kick at `bpm`; call with 0 to stop */
S.pulse = function(bpm){
  clearTimeout(pulseTimer); pulseTimer = null; if (!bpm) return;
  const beat = () => { if (S.on){ const t = ctx.currentTime; const o = ctx.createOscillator(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(40, t + .18);
      const g = ctx.createGain(); g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.0001, t + .3); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .32); }
    pulseTimer = setTimeout(beat, 60000/S._bpm); };
  S._bpm = bpm; beat();
};
S.setBpm = bpm => { S._bpm = bpm; };
})();
