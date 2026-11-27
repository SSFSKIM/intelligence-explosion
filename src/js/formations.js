/* Formations — target shapes for the particle field. Each generator fills N points (x, y, z, heat),
   where heat in [0,1] indexes the active palette. Points are emitted in random order so that any
   prefix of the array is a uniform subsample (the renderer may draw only a prefix on slow GPUs). */
(() => {
'use strict';
const TAU = Math.PI*2;
function rng(seed){ let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; }
function mkGauss(R){ let spare = null; return () => { if (spare !== null){ const s = spare; spare = null; return s; }
  let u = 0, v = 0; while (u < 1e-9) u = R(); v = R(); const m = Math.sqrt(-2*Math.log(u)); spare = m*Math.sin(TAU*v); return m*Math.cos(TAU*v); }; }
function ihash(i){ i = Math.imul(i ^ 61 ^ (i >>> 16), 9); i ^= i >>> 4; i = Math.imul(i, 0x27d4eb2d); i ^= i >>> 15; return i >>> 0; }
const h01 = i => ihash(i)/4294967296;
// cheap 3D value noise + fbm (CPU side, used for shaping)
function vn3(x, y, z){ const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let xf = x - xi, yf = y - yi, zf = z - zi;
  xf = xf*xf*(3 - 2*xf); yf = yf*yf*(3 - 2*yf); zf = zf*zf*(3 - 2*zf);
  const H = (a, b, c) => h01((a*73856093) ^ (b*19349663) ^ (c*83492791));
  const l = (a, b, t) => a + (b - a)*t;
  return l(l(l(H(xi,yi,zi), H(xi+1,yi,zi), xf), l(H(xi,yi+1,zi), H(xi+1,yi+1,zi), xf), yf),
           l(l(H(xi,yi,zi+1), H(xi+1,yi,zi+1), xf), l(H(xi,yi+1,zi+1), H(xi+1,yi+1,zi+1), xf), yf), zf); }
function fbm3(x, y, z, oct = 4){ let a = .5, s = 0, n = 0; for (let i = 0; i < oct; i++){ s += a*vn3(x, y, z); n += a; x = x*2.03 + 11.7; y = y*2.03 + 3.1; z = z*2.03 + 7.3; a *= .5; } return s/n; }
function dir(R){ const z = R()*2 - 1, t = R()*TAU, r = Math.sqrt(1 - z*z); return [r*Math.cos(t), r*Math.sin(t), z]; }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = t => t*t*(3 - 2*t);

const F = {};

F.dust = (N, o, R, G, out) => {
  const w = o.w ?? 50, h = o.h ?? 30, z0 = o.z0 ?? -34, z1 = o.z1 ?? 9;
  for (let i = 0; i < N; i++){
    const star = R() < .015;
    out.set([(R() - .5)*w, (R() - .5)*h, z0 + R()*(z1 - z0), star ? .55 + .3*R() : (o.heat ?? .08) + .28*R()**3], i*4);
  }
};

F.point = (N, o, R, G, out) => {
  const r = o.r ?? .06, c = o.c || [0, 0, 0];
  for (let i = 0; i < N; i++) out.set([c[0] + G()*r, c[1] + G()*r, c[2] + G()*r, o.heat ?? 1], i*4);
};

F.nova = (N, o, R, G, out) => {
  const rays = []; const RR = rng(99); for (let k = 0; k < 160; k++) rays.push(dir(RR));
  const S = o.r ?? 6.5;
  for (let i = 0; i < N; i++){
    const u = R(); let p, h;
    if (u < .5){ const d = dir(R); const n = fbm3(d[0]*2.4 + 5, d[1]*2.4, d[2]*2.4); const fil = Math.pow(1 - Math.abs(fbm3(d[0]*5, d[1]*5 + 2, d[2]*5) - .5)*2, 6);
      const r = S*(.72 + .55*n) + G()*.18*(1 + 2*(1 - fil)); p = d.map(v => v*r); h = .35 + .55*fil*n + .1*R(); }
    else if (u < .72){ const d = dir(R); const r = Math.abs(G())*S*.42; p = d.map(v => v*r); h = .95 - r/(S*1.4); }
    else if (u < .92){ const d = rays[(R()*rays.length) | 0]; const r = S*(.8 + R()**1.7*1.7); const j = .06*r*.15;
      p = [d[0]*r + G()*j, d[1]*r + G()*j, d[2]*r + G()*j]; h = .25 + .45*(1 - r/(S*2.5)); }
    else { const d = dir(R); const r = S*(1.6 + R()*2.4); p = d.map(v => v*r); h = .07; }
    out.set([p[0], p[1], p[2], clamp(h)], i*4);
  }
};

let textCanvas;
F.text = (N, o, R, G, out) => {
  const lines = String(o.text).split('\n');
  const size = o.px ?? 260, font = o.font ?? `600 ${size}px "Inter Tight"`;
  textCanvas = textCanvas || document.createElement('canvas');
  const cx = textCanvas.getContext('2d', { willReadFrequently: true });
  cx.font = font;
  const lh = size*(o.lh ?? 1.05);
  const tw = Math.max(...lines.map(l => cx.measureText(l).width));
  const cw = Math.ceil(tw + size*.6), ch = Math.ceil(lh*lines.length + size*.5);
  textCanvas.width = cw; textCanvas.height = ch;
  cx.font = font; cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  if (o.letterSpacing) cx.letterSpacing = o.letterSpacing;
  lines.forEach((l, k) => cx.fillText(l, cw/2, ch/2 + (k - (lines.length - 1)/2)*lh));
  const img = cx.getImageData(0, 0, cw, ch).data;
  const idx = []; for (let p = 0, n = cw*ch; p < n; p++) if (img[p*4 + 3] > 110) idx.push(p);
  const scale = o.height ? o.height/ch : (o.width ?? 18)/cw, depth = o.depth ?? .25, halo = o.halo ?? .06;
  const ox = o.x ?? 0, oy = o.y ?? 0, oz = o.z ?? 0;
  for (let i = 0; i < N; i++){
    if (R() < halo){ out.set([ox + (R() - .5)*cw*scale*1.3, oy + (R() - .5)*ch*scale*1.3, oz + G()*2, .06], i*4); continue; }
    const p = idx[(R()*idx.length) | 0] ?? 0; const px = p % cw + R(), py = Math.floor(p/cw) + R();
    out.set([ox + (px - cw/2)*scale, oy - (py - ch/2)*scale, oz + G()*depth, o.heat != null ? o.heat + (R() - .5)*(o.heatJitter ?? .3) : .5 + .5*R()], i*4);
  }
};

F.curve = (N, o, R, G, out) => {
  const k = o.k ?? 4.4, x0 = o.x0 ?? -10, x1 = o.x1 ?? 10, y0 = o.y0 ?? -4.6, y1 = o.y1 ?? 5.4;
  const f = t => (Math.exp(k*t) - 1)/(Math.exp(k) - 1);
  const M = 2000, cum = new Float32Array(M + 1); let L = 0;
  for (let j = 1; j <= M; j++){ const ta = (j - 1)/M, tb = j/M; L += Math.hypot((x1 - x0)/M, (y1 - y0)*(f(tb) - f(ta))); cum[j] = L; }
  const tAt = s => { let lo = 0, hi = M; const v = s*L; while (lo < hi){ const m = (lo + hi) >> 1; if (cum[m] < v) lo = m + 1; else hi = m; } return lo/M; };
  for (let i = 0; i < N; i++){
    const u = R();
    if (u < (o.grid === false ? 0 : .14)){ // faint graph-paper grid behind the curve
      let x, y; if (R() < .5){ y = y0 + Math.round(R()*10)*(y1 - y0)/10; x = x0 + R()*(x1 - x0); } else { x = x0 + Math.round(R()*10)*(x1 - x0)/10; y = y0 + R()*(y1 - y0); }
      out.set([x, y, -1.2 + G()*.02, .06], i*4); continue; }
    const t = tAt(R()); const x = x0 + (x1 - x0)*t, y = y0 + (y1 - y0)*f(t);
    const core = u < .74; const sp = core ? .045 : .32;
    out.set([x + G()*sp, y + G()*sp, G()*sp, clamp((core ? .3 : .15) + .7*t)], i*4);
  }
};

F.river = (N, o, R, G, out) => {
  const w = o.w ?? 28;
  for (let i = 0; i < N; i++){
    const x = (R() - .5)*w, core = R() < .55, sp = R() < .03;
    const t = x/w + .5;
    out.set([x, (o.y ?? 0) + G()*(core ? .07 : .45), G()*(core ? .25 : 1.3), sp ? 1 : clamp(.2 + .55*t + .1*R())], i*4);
  }
};

F.confluence = (N, o, R, G, out) => {
  const S = [[-14, 4.6, -2], [-14, 0, 3], [-14, -4.6, -1]];
  for (let i = 0; i < N; i++){
    let x, y, z, sp, h;
    if (R() < .56){ const j = (R()*3) | 0, s = R(), e = smooth(s); x = -14 + 14*s; y = S[j][1]*(1 - e); z = S[j][2]*(1 - e); sp = .1 + .12*(1 - s); h = .3 + .25*s + (j === 1 ? .05 : 0); }
    else { const s = R(); x = 14*s; y = 0; z = 0; sp = .1 + .55*s*s; h = .6 + .4*s; }
    out.set([x + G()*sp, y + G()*sp, z + G()*sp, clamp(h + .08*(R() - .5))], i*4);
  }
};

// three streams pouring down from the three columns and merging into one
F.pour = (N, o, R, G, out) => {
  const xs = o.xs ?? [-6.2, 0, 6.2], y0 = o.y0 ?? -.75, ym = o.ym ?? -3.1, y1 = o.y1 ?? -9.5, merged = o.merged !== false;
  for (let i = 0; i < N; i++){
    let x, y, sp, h;
    if (!merged || R() < .58){ const j = (R()*3) | 0, s = merged ? R() : R()*.55, e = smooth(s); x = xs[j]*(1 - e); y = y0 + (ym - y0)*s; sp = .06 + .06*(1 - s); h = .32 + .3*s; }
    else { const s = R(); x = 0; y = ym + (y1 - ym)*s; sp = .1 + .3*s; h = .65 + .35*(1 - s*.5); }
    out.set([x + G()*sp, y + G()*sp*.6, G()*sp, clamp(h + .06*(R() - .5))], i*4);
  }
};

F.datacenter =(N, o, R, G, out) => {
  const rows = o.rows ?? 10, cols = o.cols ?? 26, rw = .6, gap = .08, rh = 2.2, rd = .9, pitch = 2.7, y0 = o.y0 ?? -2.4;
  const x0 = -cols*(rw + gap)/2;
  for (let i = 0; i < N; i++){
    const u = R();
    if (u < .1){ // floor grid
      const x = (R() - .5)*cols*(rw + gap)*1.15, z = 3 - R()*rows*pitch;
      const onLine = R() < .5; const gx = onLine ? Math.round(x/1.4)*1.4 : x, gz = onLine ? z : Math.round(z/1.35)*1.35;
      out.set([gx, y0, gz, .05], i*4); continue; }
    const r = (R()*rows) | 0, c = (R()*cols) | 0;
    const cx = x0 + c*(rw + gap) + rw/2, cz = 1.5 - r*pitch;
    let x, y, z, h = .14 + .06*R();
    const f = R();
    if (f < .62){ x = cx + (R() - .5)*rw; y = y0 + R()*rh; z = cz + rd/2; // front face with status LEDs
      const slot = Math.floor((y - y0)/rh*18); if (R() < .16 && ((slot + c + r) % 3 === 0)) h = .75 + .25*R(); }
    else if (f < .85){ x = cx + (R() < .5 ? -rw/2 : rw/2); y = y0 + R()*rh; z = cz + (R() - .5)*rd; }
    else { x = cx + (R() - .5)*rw; y = y0 + rh; z = cz + (R() - .5)*rd; h = .2; }
    out.set([x, y, z, h], i*4);
  }
};

F.torus = (N, o, R, G, out) => {
  const R0 = o.R ?? 5, pk = o.packets ?? 7, tube = o.tube ?? .3;
  for (let i = 0; i < N; i++){
    let th, d; do { th = R()*TAU; d = .2 + .8*Math.pow(.5 + .5*Math.sin(pk*th), 5); } while (R() > d);
    const u = R(); let dr, dy, h;
    if (u < .7){ dr = G()*tube; dy = G()*tube; h = .3 + .65*d; }
    else if (u < .88){ dr = G()*.03; dy = G()*.03; h = .9 + .1*d; }
    else { dr = G()*1.2; dy = G()*.7; h = .1; }
    const r = R0 + dr; out.set([r*Math.cos(th), dy, r*Math.sin(th), clamp(h)], i*4);
  }
};

F.minds = (N, o, R, G, out) => {
  const cols = o.cols ?? 1, rows = o.rows ?? 1, sp = o.sp ?? 1, blob = o.blob ?? 1, n = cols*rows;
  for (let i = 0; i < N; i++){
    const c = (R()*n) | 0, ix = c % cols, iy = (c/cols) | 0;
    const cx = (ix - (cols - 1)/2)*sp, cy = (iy - (rows - 1)/2)*sp;
    let x, y, z;
    if (R() < .55){ const d = dir(R); const r = blob*(.8 + .2*R()); x = d[0]*r; y = d[1]*r; z = d[2]*r; } else { x = G()*blob*.45; y = G()*blob*.45; z = G()*blob*.45; }
    out.set([cx + x, cy + y, (o.z ?? 0) + z, clamp(.35 + .6*h01(c*7 + 3) + .05*R())], i*4);
  }
};

// nested binary splitting: cluster at level L+1 is always a child of the one at level L
F.cells = (N, o, R, G, out) => {
  const L = o.level ?? 0, W = o.w ?? 11, H = o.h ?? 11;
  const xs = Math.ceil(L/2), ys = Math.floor(L/2);
  const cellW = W/(1 << xs), cellH = H/(1 << ys);
  const rc = Math.min(o.maxR ?? 2.2, Math.min(cellW, cellH)*.36);
  for (let i = 0; i < N; i++){
    const code = ihash(i*2654435761 + 12345) >>> 16; // 16 random bits fixed per particle
    let x = 0, y = 0, xl = 0, yl = 0;
    for (let l = 1; l <= L; l++){
      const bit = (code >> (16 - l)) & 1, s = bit ? 1 : -1;
      if (l % 2 === 1){ xl++; x += s*W/(1 << (xl + 1)); } else { yl++; y += s*H/(1 << (yl + 1)); }
    }
    const j = L ? code >> (16 - L) : 0;
    const surf = R() < .7; const d = dir(R); const r = surf ? rc*(.92 + .08*R()) : Math.abs(G())*rc*.45;
    out.set([x + d[0]*r, y + d[1]*r, d[2]*r, clamp(.45 + .45*h01(j + L*977) + (surf ? 0 : .1))], i*4);
  }
};

F.accretion = (N, o, R, G, out) => {
  const rin = o.rin ?? 1.7, rout = o.rout ?? 11;
  for (let i = 0; i < N; i++){
    const u = R(); let p, h;
    if (u < .7){ const r = rin*Math.exp(Math.pow(R(), 1.3)*Math.log(rout/rin)); const t = R()*TAU;
      const band = .55 + .45*Math.sin(r*3.1 + fbm3(Math.cos(t)*2, Math.sin(t)*2, r*.4)*6);
      p = [r*Math.cos(t), G()*.02*r*(.6 + band), r*Math.sin(t)]; h = clamp(Math.pow(rin/r, .8)*(.6 + .4*band) + .05*R()); }
    else if (u < .8){ const t = R()*TAU, r = rin*.93 + G()*.035; p = [r*Math.cos(t), r*Math.sin(t), 0]; h = 1; }
    else if (u < .93){ const t = R()*TAU, r = rin*(1.05 + Math.abs(G())*.55); const sq = .78; p = [r*Math.cos(t), r*Math.sin(t)*sq + .1, -.2]; h = clamp(.95*Math.pow(rin/r, 1.3)); }
    else { const d = dir(R); const r = rout*(.8 + R()*1.8); p = [d[0]*r, d[1]*r*.5, d[2]*r]; h = .06; }
    out.set([p[0], p[1], p[2], h], i*4);
  }
};

F.dyson = (N, o, R, G, out) => {
  const RR = rng(7), rings = o.rings ?? 9, axes = [], panels = [];
  for (let k = 0; k < rings; k++){ axes.push(dir(RR)); panels.push(40 + ((RR()*50) | 0)); }
  const basis = n => { const a = Math.abs(n[0]) < .9 ? [1, 0, 0] : [0, 1, 0];
    let u = [n[1]*a[2] - n[2]*a[1], n[2]*a[0] - n[0]*a[2], n[0]*a[1] - n[1]*a[0]]; const l = Math.hypot(...u); u = u.map(v => v/l);
    const v = [n[1]*u[2] - n[2]*u[1], n[2]*u[0] - n[0]*u[2], n[0]*u[1] - n[1]*u[0]]; return [u, v]; };
  const B = axes.map(basis);
  const core = o.core ?? 1;
  for (let i = 0; i < N; i++){
    const u = R(); let p, h;
    if (u < .26*core){ const d = dir(R); const r = Math.abs(G())*.5; p = d.map(v => v*r); h = 1; }
    else if (u < .38*core){ const d = dir(R); const r = .55 + Math.abs(G())*.9; p = d.map(v => v*r); h = clamp(.95 - r*.22); }
    else if (u < .95){ const k = (R()*rings) | 0, m = (R()*panels[k]) | 0, rr = (o.r ?? 2.9) + k*.24;
      const a = m/panels[k]*TAU + G()*.01; const [e1, e2] = B[k]; const c = Math.cos(a)*rr, s = Math.sin(a)*rr;
      p = [e1[0]*c + e2[0]*s + G()*.025, e1[1]*c + e2[1]*s + G()*.025, e1[2]*c + e2[2]*s + G()*.025]; h = .42 + .25*h01(k*131 + m); }
    else { const d = dir(R); const r = 4 + R()*1.2; p = d.map(v => v*r); h = .12; }
    out.set([p[0], p[1], p[2], h], i*4);
  }
};

F.galaxy = (N, o, R, G, out) => {
  const arms = o.arms ?? 4, scale = o.scale ?? 1;
  for (let i = 0; i < N; i++){
    const u = R(); let p, h;
    if (u < .16){ p = [G()*1.1, G()*.5, G()*1.1]; h = clamp(.92 - Math.hypot(p[0], p[2])*.1 + .05*R()); }
    else if (u < .9){ let r = .5 - Math.log(1 - R()*.985)*3; r = Math.min(r, 14); const a = (R()*arms) | 0;
      const th = a*TAU/arms + Math.log(r/.5)*(o.wind ?? 1.7);
      const spread = .25 + r*.06; const px = r*Math.cos(th) + G()*spread, pz = r*Math.sin(th) + G()*spread;
      p = [px, G()*(.1 + .02*r), pz]; h = clamp(.3 + .45*Math.exp(-r/5) + (R() < .05 ? .45 : 0) + .1*R()); }
    else { p = [G()*7, G()*2, G()*7]; h = .07; }
    out.set([p[0]*scale, p[1]*scale, p[2]*scale, h], i*4);
  }
};

F.helix = (N, o, R, G, out) => {
  const len = o.len ?? 18, R0 = o.r ?? 1.7, w = o.w ?? .55, step = .42;
  for (let i = 0; i < N; i++){
    const u = R(); let p, h;
    if (u < .6){ const s = R() < .5 ? 0 : 1; const y = (R() - .5)*len; const ph = y*w + s*Math.PI;
      p = [R0*Math.cos(ph) + G()*.06, y + G()*.06, R0*Math.sin(ph) + G()*.06]; h = .6 + .35*R(); }
    else if (u < .92){ const n = Math.floor(len/step); const k = (R()*n) | 0; const y = -len/2 + (k + .5)*step; const ph = y*w; const t = R()*2 - 1;
      p = [R0*Math.cos(ph)*t + G()*.03, y + G()*.025, R0*Math.sin(ph)*t + G()*.03]; h = .25 + .25*h01(k); }
    else { p = [G()*3, (R() - .5)*len*1.1, G()*3]; h = .07; }
    out.set([p[0], p[1], p[2], h], i*4);
  }
};

F.fork = (N, o, R, G, out) => {
  const split = o.split ?? .42;
  for (let i = 0; i < N; i++){
    const s = R(); const x = -14 + 28*s; let y, sp, h, z;
    if (s < split){ y = 0; sp = .16; h = .55; z = 0; }
    else { const up = R() < .5, k = (s - split)/(1 - split); y = (up ? 1 : -1)*Math.pow(k, 1.45)*6.5; sp = .16 + .5*k; h = up ? .62 + .38*k : .32 - .3*k; z = 0; }
    out.set([x + G()*sp*.6, y + G()*sp, z + G()*sp, clamp(h + .06*(R() - .5))], i*4);
  }
};

F.globe = (N, o, R, G, out) => {
  const R0 = o.r ?? 4.6, land = window.LANDMASK;
  const isLand = (d) => {
    if (land){ const lat = Math.asin(d[1]), lon = Math.atan2(-d[2], d[0]);
      const u = Math.floor((lon/TAU + .5)*land.w) % land.w, v = Math.floor((.5 - lat/Math.PI)*land.h);
      const k = v*land.w + u; return (land.bits[k >> 3] >> (k & 7)) & 1; }
    return fbm3(d[0]*1.7 + 3, d[1]*1.7, d[2]*1.7 + 1) > .53;
  };
  for (let i = 0; i < N; i++){
    const u = R(); let p, h;
    if (u < .8){
      let d, L, tries = 0; do { d = dir(R); L = isLand(d); } while (!L && R() < .72 && ++tries < 20);
      if (L){ const city = fbm3(d[0]*14, d[1]*14 + 4, d[2]*14) > .62 && R() < (o.lights ?? .55); h = city ? .85 + .15*R() : .26 + .06*R(); }
      else h = .09;
      const r = R0*(1 + (L ? .004 : 0)); p = d.map(v => v*r);
    } else if (u < .93){ const d = dir(R); const r = R0*(1.015 + Math.abs(G())*.035); p = d.map(v => v*r); h = .4; }
    else { const k = (R()*12) | 0; const RR = rng(k*31 + 5); const n = dir(RR); const a = R()*TAU; const rr = R0*(1.25 + RR()*.5);
      const t = Math.abs(n[0]) < .9 ? [1, 0, 0] : [0, 1, 0];
      let e1 = [n[1]*t[2] - n[2]*t[1], n[2]*t[0] - n[0]*t[2], n[0]*t[1] - n[1]*t[0]]; const l = Math.hypot(...e1); e1 = e1.map(v => v/l);
      const e2 = [n[1]*e1[2] - n[2]*e1[1], n[2]*e1[0] - n[0]*e1[2], n[0]*e1[1] - n[1]*e1[0]];
      p = [0, 1, 2].map(c => (e1[c]*Math.cos(a) + e2[c]*Math.sin(a))*rr); h = R() < .04 ? .9 : .2; }
    out.set([p[0], p[1], p[2], h], i*4);
  }
};

F.brain = (N, o, R, G, out) => {
  const s = o.s ?? 1;
  for (let i = 0; i < N; i++){
    let d, x, y, z, ok = false, tries = 0;
    while (!ok && tries++ < 30){ d = dir(R); const hemi = d[0] < 0 ? -1 : 1;
      x = d[0]*1.05 + hemi*.08; y = d[1]*.82; z = d[2]*1.3; if (y < -.45 && Math.abs(z) < .5) continue;
      const n = fbm3(x*3.2, y*3.2, z*3.2); ok = Math.abs(Math.sin(n*28)) < .32 || R() < .12; }
    const fold = 1 + .05*Math.sin(fbm3(x*3, y*3, z*3)*30);
    out.set([x*s*fold + G()*.012, y*s*fold + G()*.012, z*s*fold + G()*.012, clamp(.45 + .5*R())], i*4);
  }
};

F.orbs = (N, o, R, G, out) => {
  const C = o.centers || [[-6, 0, 0], [0, 0, 0], [6, 0, 0]], r0 = o.r ?? 1.3;
  for (let i = 0; i < N; i++){
    const k = (R()*C.length) | 0, c = C[k]; const d = dir(R);
    const surf = R() < .6; const r = surf ? r0*(.96 + .04*R()) : Math.abs(G())*r0*.5;
    const halo = R() < .1; const rr = halo ? r0*(1.2 + Math.abs(G())*1.2) : r;
    out.set([c[0] + d[0]*rr, c[1] + d[1]*rr, c[2] + d[2]*rr, halo ? .15 : (surf ? .55 : .9) + .1*R()], i*4);
  }
};

F.star = (N, o, R, G, out) => {
  const RR = rng(3), rays = []; for (let k = 0; k < 28; k++) rays.push(dir(RR));
  for (let i = 0; i < N; i++){
    const u = R(); let p, h;
    if (u < .35){ const d = dir(R); const r = Math.abs(G())*.35; p = d.map(v => v*r); h = 1; }
    else if (u < .6){ const d = rays[(R()*rays.length) | 0]; const r = Math.abs(G())*5.5; const j = .03 + .02*r; p = [d[0]*r + G()*j, d[1]*r + G()*j, d[2]*r + G()*j]; h = clamp(1 - r*.12); }
    else { const d = dir(R); const r = .4/(.03 + R()*.97); p = d.map(v => v*Math.min(r, 14)); h = clamp(.9/(1 + r*.6)); }
    out.set([p[0], p[1], p[2], h], i*4);
  }
};

F.ring = (N, o, R, G, out) => { // flat glowing ring in the xy plane
  const r0 = o.r ?? 4, w = o.w ?? .05;
  for (let i = 0; i < N; i++){ const t = R()*TAU, core = R() < .8; const r = r0 + G()*(core ? w : w*8);
    out.set([r*Math.cos(t), r*Math.sin(t), G()*(core ? w : .4), core ? .7 + .3*R() : .15], i*4); }
};

F.lattice = (N, o, R, G, out) => { // a big flat field of tiny points (thousands of copies)
  const cols = o.cols ?? 320, rows = o.rows ?? 180, w = o.w ?? 26, h = o.h ?? 14.6;
  for (let i = 0; i < N; i++){ const c = (R()*cols*rows) | 0, x = c % cols, y = (c/cols) | 0;
    out.set([(x/(cols - 1) - .5)*w + G()*.012, (y/(rows - 1) - .5)*h + G()*.012, (o.z ?? 0) + G()*.02, clamp(.3 + .65*h01(c))], i*4); }
};


const ZEROS = [14.134725, 21.022040, 25.010858, 30.424876, 32.935062, 37.586178, 40.918719, 43.327073, 48.005151, 49.773832, 52.970321, 56.446248, 59.347044, 60.831779, 65.112544, 67.079811, 69.546402, 72.067158, 75.704691, 77.144840, 79.337375, 82.910381, 84.735493, 87.425275, 88.809111, 92.491899, 94.651344, 95.870634, 98.831194];
function hardyZ(t){ // Riemann–Siegel formula with its first correction term
  const th = t/2*Math.log(t/TAU) - t/2 - Math.PI/8 + 1/(48*t) + 7/(5760*t*t*t);
  const a = Math.sqrt(t/TAU), N = Math.floor(a), p = a - N;
  let z = 0; for (let n = 1; n <= N; n++) z += Math.cos(th - t*Math.log(n))/Math.sqrt(n);
  z *= 2;
  const psi = Math.cos(TAU*(p*p - p - 1/16))/Math.cos(TAU*p);
  return z + ((N - 1) % 2 ? -1 : 1)*Math.pow(t/TAU, -.25)*psi;
}
F.zeta = (N, o, R, G, out) => {
  const t0 = o.t0 ?? 8, t1 = o.t1 ?? 100, H = o.h ?? 12.5, amp = o.amp ?? .55, sx = o.strip ?? 1.15;
  const Y = t => (t - (t0 + t1)/2)/(t1 - t0)*H;
  for (let i = 0; i < N; i++){
    const u = R(); let p, h;
    if (u < .46){ const t = t0 + R()*(t1 - t0); const z = hardyZ(t); p = [z*amp + G()*.025, Y(t) + G()*.02, G()*.04]; h = clamp(.45 + .12*Math.abs(z)); }
    else if (u < .6){ const k = (R()*ZEROS.length) | 0; p = [G()*.07, Y(ZEROS[k]) + G()*.07, G()*.07]; h = 1; }
    else if (u < .74){ const t = t0 + R()*(t1 - t0); p = [G()*.012, Y(t), 0]; h = .55; }
    else if (u < .9){ const t = t0 + R()*(t1 - t0); p = [(R() - .5)*2*sx, Y(t), G()*.05]; h = .12; }
    else { p = [(R() - .5)*16, (R() - .5)*16, -2 - R()*10]; h = .06; }
    out.set([p[0], p[1], p[2], h], i*4);
  }
};

// ------------------------------------------------------------------------------------------ api
function transform(a, o){
  const { rotX = 0, rotY = 0, rotZ = 0, scale = 1, offset } = o;
  if (!rotX && !rotY && !rotZ && scale === 1 && !offset) return;
  const cx = Math.cos(rotX), sx = Math.sin(rotX), cy = Math.cos(rotY), sy = Math.sin(rotY), cz = Math.cos(rotZ), sz = Math.sin(rotZ);
  const [ox, oy, oz] = offset || [0, 0, 0];
  for (let i = 0; i < a.length; i += 4){
    let x = a[i]*scale, y = a[i + 1]*scale, z = a[i + 2]*scale, t;
    t = y*cx - z*sx; z = y*sx + z*cx; y = t;
    t = x*cy + z*sy; z = -x*sy + z*cy; x = t;
    t = x*cz - y*sz; y = x*sz + y*cz; x = t;
    a[i] = x + ox; a[i + 1] = y + oy; a[i + 2] = z + oz;
  }
}
const cache = new Map();
function make(name, N, o = {}){
  const key = name + '|' + N + '|' + JSON.stringify(o);
  if (cache.has(key)){ const v = cache.get(key); cache.delete(key); cache.set(key, v); return v; }
  let out;
  if (name === 'combine'){
    out = new Float32Array(N*4); const parts = o.parts; const tw = parts.reduce((s, p) => s + (p.w ?? 1), 0);
    let off = 0;
    parts.forEach((p, k) => { const n = k === parts.length - 1 ? N - off : Math.round(N*(p.w ?? 1)/tw);
      const sub = make(p.f, n, p.o || {}); out.set(sub.subarray(0, n*4), off*4); off += n; });
    const R = rng(4242); // shuffle so every prefix stays a uniform sample of all parts
    for (let i = N - 1; i > 0; i--){ const j = (R()*(i + 1)) | 0; for (let c = 0; c < 4; c++){ const t = out[i*4 + c]; out[i*4 + c] = out[j*4 + c]; out[j*4 + c] = t; } }
  } else {
    out = new Float32Array(N*4); const R = rng(o.seed ?? 1337); const G = mkGauss(R);
    if (!F[name]) throw new Error('unknown formation ' + name);
    F[name](N, o, R, G, out);
  }
  transform(out, o);
  cache.set(key, out); if (cache.size > 14) cache.delete(cache.keys().next().value);
  return out;
}
window.Formations = { make, F };
})();
