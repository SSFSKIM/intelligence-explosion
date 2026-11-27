/* fx — text effects, number formatting and tiny chart helpers shared by the slides. */
(() => {
'use strict';
const fx = (window.fx = {});
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', '+': '' };
fx.sup = s => String(s).split('').map(c => SUP[c] ?? c).join('');
fx.commas = (n, d = 0) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
/** 2.1e25 -> "2.1 × 10²⁵" */
fx.sci = (x, d = 1) => { if (!x) return '0'; const e = Math.floor(Math.log10(x)); const m = x/Math.pow(10, e); const ms = m.toFixed(d).replace(/\.0+$/, '');
  return (ms === '1' ? '' : ms + ' × ') + '10' + fx.sup(e); };
fx.pow10 = e => '10' + fx.sup(e);
fx.ease = { out: t => 1 - Math.pow(1 - t, 3), inOut: t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2, expo: t => t === 1 ? 1 : 1 - Math.pow(2, -10*t), lin: t => t };

/** Wrap every word (inside any inline markup) so it can rise from its own line box. */
fx.split = el => {
  let k = 0;
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3){
        const parts = n.textContent.split(/(\s+)/); const frag = document.createDocumentFragment();
        parts.forEach(p => { if (!p) return; if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
          const w = document.createElement('span'); w.className = 'w'; const wi = document.createElement('span'); wi.className = 'wi'; wi.style.setProperty('--wi', k++); wi.textContent = p; w.appendChild(wi); frag.appendChild(w); });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
  };
  walk(el); el.dataset.words = k; return k;
};

/** Wrap characters for a typewriter reveal that never reflows. Returns the char spans. */
fx.prepType = el => {
  if (el._chars) return el._chars;
  const chars = [];
  const walk = node => { [...node.childNodes].forEach(n => {
    if (n.nodeType === 3){ const frag = document.createDocumentFragment();
      // keep words unbreakable so the line layout matches the final text
      n.textContent.split(/(\s+)/).forEach(p => { if (!p) return;
        if (/^\s+$/.test(p)) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = p; frag.appendChild(s); chars.push(s); return; }
        const w = document.createElement('span'); w.style.whiteSpace = 'nowrap';
        for (const c of p){ const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.appendChild(s); chars.push(s); }
        frag.appendChild(w); });
      n.replaceWith(frag);
    } else if (n.nodeType === 1) walk(n); }); };
  walk(el); el._chars = chars; return chars;
};
fx.type = (el, { cps = 38, delay = 0, onChar } = {}) => {
  const chars = fx.prepType(el); let i = 0, raf, t0; let cancelled = false;
  chars.forEach(c => c.classList.remove('on'));
  const caret = el.querySelector('.caret');
  return { promise: new Promise(res => {
    const tick = now => { if (cancelled) return; if (!t0) t0 = now + delay; const n = Math.max(0, Math.floor((now - t0)/1000*cps));
      while (i < Math.min(n, chars.length)){ chars[i].classList.add('on'); if (onChar && chars[i].textContent.trim()) onChar(i); i++; }
      if (caret && chars[i - 1]) chars[i - 1].after(caret);
      if (i < chars.length) raf = requestAnimationFrame(tick); else res(); };
    raf = requestAnimationFrame(tick); }),
    cancel(){ cancelled = true; cancelAnimationFrame(raf); },
    finish(){ cancelled = true; cancelAnimationFrame(raf); chars.forEach(c => c.classList.add('on')); } };
};

/** Animate a number. fmt receives the current value. Returns a cancel function. */
fx.count = (el, to, { from = 0, dur = 1600, delay = 0, fmt = v => fx.commas(v), ease = fx.ease.out } = {}) => {
  let raf, t0 = null; const step = now => { if (t0 === null) t0 = now + delay; const t = Math.min(1, Math.max(0, (now - t0)/dur));
    el.textContent = fmt(from + (to - from)*ease(t)); if (t < 1) raf = requestAnimationFrame(step); };
  el.textContent = fmt(from); raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
};

const GLYPHS = '01#%&*+=<>/\\|ΔΣΩ∞λ';
fx.scramble = (el, text, { dur = 900, delay = 0 } = {}) => {
  let raf, t0 = null; const step = now => { if (t0 === null) t0 = now + delay; const t = Math.min(1, Math.max(0, (now - t0)/dur));
    const n = Math.floor(text.length*t); let s = text.slice(0, n);
    for (let i = n; i < text.length; i++) s += text[i] === ' ' ? ' ' : (t > 0 ? GLYPHS[(Math.random()*GLYPHS.length) | 0] : '');
    el.textContent = s; if (t < 1) raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
};

// ------------------------------------------------------------------ chart helpers
fx.log = (d0, d1, r0, r1) => { const a = Math.log10(d0), b = Math.log10(d1); return v => r0 + (Math.log10(v) - a)/(b - a)*(r1 - r0); };
fx.lin = (d0, d1, r0, r1) => v => r0 + (v - d0)/(d1 - d0)*(r1 - r0);
/** "2023-03-14" -> 2023.2 (decimal year) */
fx.yr = s => { if (typeof s === 'number') return s; const [y, m = 1, d = 1] = s.split('-').map(Number); return y + (m - 1)/12 + (d - 1)/365; };
fx.path = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
fx.smooth = (pts, t = .18) => { if (pts.length < 3) return fx.path(pts); let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++){ const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0])*t, p1[1] + (p2[1] - p0[1])*t], c2 = [p2[0] - (p3[0] - p1[0])*t, p2[1] - (p3[1] - p1[1])*t];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; }
  return d; };
fx.esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
})();
