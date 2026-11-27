/* Universe — a GPU particle field (WebGL2).
   Every particle's position and velocity live in float textures and are integrated each frame
   toward a target "formation" with damped springs plus a divergence-free flow field, so a new
   formation is just a new target texture: particles fly there physically, and interrupting a
   morph mid-flight never jumps. Rendering is additive points into an HDR buffer, followed by a
   dual-filter bloom, background nebula, tone mapping, and film treatment. */
(() => {
'use strict';
const qs = new URLSearchParams(location.search);
const SIDES = { low: 256, med: 384, high: 512 };

const U = (window.Universe = { ok: false, N: 0, time: 0, fps: 60, get active(){ return SIDE*drawRows || 0; } });

let gl, cv, SIDE, N, drawRows, lost = false, lastTarget = null;
let P = {}; // programs
let posTex = [], velTex = [], simFbo = [], ping = 0;
let tgtTex, prevTex, palTex;
let sceneTex, sceneFbo, levels = [];
let vao;
let W = 0, H = 0, DPR = 1;

// ---------------------------------------------------------------------------------- shaders
const HDR = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
const HASH = `
float hash11(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
vec3 hash31(float p){ vec3 p3 = fract(vec3(p)*vec3(.1031,.1030,.0973)); p3 += dot(p3,p3.yzx+33.33); return fract((p3.xxy+p3.yzz)*p3.zyx); }
float hash21(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
`;
const VS_QUAD = HDR + `
out vec2 vUv;
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUv = p; gl_Position = vec4(p*2.-1.,0.,1.); }`;

const FS_SIM = HDR + HASH + `
uniform sampler2D uPos, uVel, uTgt, uPrev;
uniform float uTime, uDt, uStart, uStagger, uSweep, uK, uDamp, uNoise, uNoiseScale, uFlow, uTang, uImpulse, uBreath, uVmax;
uniform vec3 uSweepDir; uniform vec3 uImpCenter;
uniform vec4 uSwirl; // x: phase prev, y: diff prev, z: phase cur, w: diff cur
uniform float uSide;
layout(location=0) out vec4 oPos; layout(location=1) out vec4 oVel;

vec3 rotY(vec3 p, float phase, float diff){
  if (phase == 0.) return p;
  float r = length(p.xz);
  float a = phase * mix(1., 1.6/(0.35 + r*0.55), diff);
  float c = cos(a), s = sin(a);
  return vec3(c*p.x - s*p.z, p.y, s*p.x + c*p.z);
}
// ABC-style divergence-free flow: each component ignores its own axis.
vec3 flow(vec3 p, float t){
  vec3 q = p*uNoiseScale;
  vec3 v = vec3(sin(q.y*1.7 + t) + cos(q.z*1.3 - t*.7),
                sin(q.z*1.5 + t*.8) + cos(q.x*1.1 + t*.5),
                sin(q.x*1.3 - t*.6) + cos(q.y*1.9 + t*.9));
  q *= 2.7;
  v += .5*vec3(sin(q.y + t*1.3) + cos(q.z*1.1 + t), sin(q.z*.9 - t*1.1) + cos(q.x + t*.7), sin(q.x*1.2 + t*.9) + cos(q.y*.8 - t*1.2));
  return v;
}
void main(){
  ivec2 ij = ivec2(gl_FragCoord.xy);
  vec4 p = texelFetch(uPos, ij, 0);
  vec4 v = texelFetch(uVel, ij, 0);
  vec4 t1 = texelFetch(uTgt, ij, 0);
  vec4 t0 = texelFetch(uPrev, ij, 0);
  float id = float(ij.y)*uSide + float(ij.x);
  vec3 rnd = hash31(id + 7.13);
  float sweepv = clamp(dot(t1.xyz, uSweepDir)*.5 + .5, 0., 1.);
  float delay = uStagger * mix(rnd.x, sweepv*.85 + rnd.x*.15, uSweep);
  bool released = uTime >= uStart + delay;
  vec4 tg = released ? t1 : t0;
  vec3 tp = released ? rotY(tg.xyz, uSwirl.z, uSwirl.w) : rotY(tg.xyz, uSwirl.x, uSwirl.y);
  tp *= 1. + uBreath * sin(uTime*2.2 + rnd.y*.6);
  vec3 d = tp - p.xyz;
  float kk = uK * (.75 + .5*rnd.y);
  vec3 f = d*kk - v.xyz*uDamp;
  f += flow(p.xyz, uTime*uFlow + rnd.z*.3) * uNoise;
  // tangential force while in flight: curved, swirling trajectories instead of straight lines
  float dl = length(d);
  if (uTang != 0. && dl > .05) { vec3 ax = normalize(vec3(rnd.x-.5, 1., rnd.z-.5)); f += cross(d, ax) * uTang * min(dl, 4.) / (dl + .5); }
  v.xyz += f * uDt;
  if (uImpulse != 0.) { vec3 dir = p.xyz - uImpCenter; float dd = length(dir); dir = dd > 1e-4 ? dir/dd : normalize(rnd - .5); v.xyz += dir * uImpulse * (.25 + 1.5*rnd.z*rnd.z); }
  float sp = length(v.xyz); if (sp > uVmax) v.xyz *= uVmax/sp;
  p.xyz += v.xyz * uDt;
  p.w = mix(p.w, tg.w, 1. - exp(-uDt*2.5));
  v.w = sp;
  oPos = p; oVel = v;
}`;

const VS_PTS = HDR + HASH + `
uniform sampler2D uPos, uVel, uPal;
uniform mat4 uProj, uView;
uniform float uSize, uPx, uBright, uTime, uFlicker, uDof, uFocus, uSpeedGlow, uSide, uMinPx;
out vec3 vCol;
void main(){
  int id = gl_VertexID; int side = int(uSide);
  ivec2 ij = ivec2(id % side, id / side);
  vec4 p = texelFetch(uPos, ij, 0);
  vec4 v = texelFetch(uVel, ij, 0);
  vec4 mv = uView * vec4(p.xyz, 1.);
  gl_Position = uProj * mv;
  float fid = float(id);
  float h = hash11(fid*1.37 + .5);
  float depth = max(-mv.z, .05);
  float base = uSize * (.35 + 1.3*h*h*h) * uPx / depth;          // in-focus diameter (px)
  float coc = uDof * abs(depth - uFocus) / depth * uPx * .02;        // circle of confusion (px)
  float sz = sqrt(base*base + coc*coc);
  float energy = base*base / max(sz*sz, 1e-4);                        // defocus spreads, doesn't add, light
  float drawn = max(sz, uMinPx);
  energy *= min(1., (sz*sz)/(drawn*drawn));                           // sub-pixel points: dim instead of alias
  gl_PointSize = min(drawn, 72.);
  vec3 col = texture(uPal, vec2(clamp(p.w, .003, .997), .5)).rgb;
  col += uSpeedGlow * min(v.w*.05, 1.) * vec3(1., .85, .7);
  float fl = 1. + uFlicker * sin(uTime*(1.5 + h*5.) + h*80.);
  // particles that fly past the camera fade out instead of filling the screen with giant splats
  float nearFade = smoothstep(.8, 4., depth);
  vCol = col * uBright * energy * max(fl, 0.) * nearFade * (mv.z < -.05 ? 1. : 0.);
  if (nearFade <= 0.) gl_PointSize = 0.;
}`;
const FS_PTS = HDR + `
in vec3 vCol; out vec4 o;
void main(){ vec2 d = gl_PointCoord*2. - 1.; float r2 = dot(d,d); if (r2 > 1.) discard; float a = exp(-r2*3.2) - .04; o = vec4(vCol*max(a,0.), 1.); }`;

const FS_DOWN = HDR + `
uniform sampler2D uSrc; uniform vec2 uTexel; uniform float uThresh; in vec2 vUv; out vec4 o;
void main(){
  vec2 t = uTexel;
  vec3 c = texture(uSrc, vUv).rgb*4.;
  c += texture(uSrc, vUv + vec2(-t.x,-t.y)).rgb + texture(uSrc, vUv + vec2(t.x,-t.y)).rgb
     + texture(uSrc, vUv + vec2(-t.x, t.y)).rgb + texture(uSrc, vUv + vec2(t.x, t.y)).rgb;
  c /= 8.;
  if (uThresh > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uThresh*.5, uThresh*1.5, l); }
  o = vec4(c, 1.);
}`;
const FS_UP = HDR + `
uniform sampler2D uSrc; uniform vec2 uTexel; uniform float uMix; in vec2 vUv; out vec4 o;
void main(){
  vec2 t = uTexel;
  vec3 c = texture(uSrc, vUv + vec2(-2.*t.x, 0.)).rgb + texture(uSrc, vUv + vec2(2.*t.x, 0.)).rgb
         + texture(uSrc, vUv + vec2(0., -2.*t.y)).rgb + texture(uSrc, vUv + vec2(0., 2.*t.y)).rgb;
  c += (texture(uSrc, vUv + vec2(-t.x, t.y)).rgb + texture(uSrc, vUv + vec2(t.x, t.y)).rgb
      + texture(uSrc, vUv + vec2(-t.x,-t.y)).rgb + texture(uSrc, vUv + vec2(t.x,-t.y)).rgb)*2.;
  o = vec4(c/12.*uMix, 1.);
}`;
const FS_COMP = HDR + HASH + `
uniform sampler2D uScene, uBloom, uPal;
uniform float uBloomStr, uExposure, uTime, uWarp, uFlash, uFade, uVignette, uGrain, uAberr, uNebula, uStars, uAspect;
uniform vec3 uFlashCol;
in vec2 vUv; out vec4 o;
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash21(i), hash21(i+vec2(1,0)), f.x), mix(hash21(i+vec2(0,1)), hash21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a*vnoise(p); p = p*2.03 + 17.1; a *= .5; } return s; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x + .03))/(x*(2.43*x + .59) + .14), 0., 1.); }
void main(){
  vec2 uv = vUv; vec2 c = uv - .5;
  vec3 col;
  if (uWarp > .002) {
    col = vec3(0.); float tot = 0.;
    for (int i = 0; i < 20; i++){ float f = float(i)/19.; float s = 1. - uWarp*.35*f; float w = 1. - f*.6;
      col += (texture(uScene, .5 + c*s).rgb + texture(uBloom, .5 + c*s).rgb*uBloomStr)*w; tot += w; }
    col /= tot;
  } else {
    col = texture(uScene, uv).rgb;
    vec2 ab = c*uAberr;
    col += vec3(texture(uBloom, uv + ab).r, texture(uBloom, uv).g, texture(uBloom, uv - ab).b) * uBloomStr;
  }
  // background: palette-tinted nebula + faint stars, kept well below the particles
  vec2 q = vec2(c.x*uAspect, c.y);
  float n = fbm(q*2.2 + vec2(uTime*.006, -uTime*.004) + fbm(q*1.3 - uTime*.003)*1.4);
  float rr = length(q);
  vec3 neb = mix(texture(uPal, vec2(.12,.5)).rgb, texture(uPal, vec2(.42,.5)).rgb, smoothstep(.35,.95,n));
  col += neb * uNebula * smoothstep(.25,1.,n) * (1.1 - rr) * .35;
  vec2 sc = floor(gl_FragCoord.xy/1.5);
  float st = hash21(sc);
  if (st > .9975) col += vec3(.75,.8,1.) * uStars * (.4 + .6*sin(uTime*(1. + 3.*fract(st*913.)) + st*400.)) * (st - .9975)*400.;
  col *= uExposure;
  col = aces(col);
  col = mix(col, uFlashCol, clamp(uFlash, 0., 1.));
  col *= mix(1., smoothstep(1.05, .2, rr), uVignette);
  col = pow(col, vec3(1./2.2));
  col += (hash21(gl_FragCoord.xy + fract(uTime*7.3)*100.) - .5) * uGrain;
  o = vec4(col * uFade, 1.);
}`;

// ---------------------------------------------------------------------------------- gl helpers
function sh(type, src){ const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); console.error(log, src.split('\n').map((l,i)=>(i+1)+': '+l).join('\n')); throw new Error(log); } return s; }
function prog(vs, fs){ const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++){ const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
  return { p, u }; }
function tex(w, h, ifmt, fmt, type, filter, data){ const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data || null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
function fbo(...texs){ const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  texs.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
  if (texs.length > 1) gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (st !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fbo incomplete ' + st);
  return f; }
function bindTex(unit, t, loc){ gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); }

// ---------------------------------------------------------------------------------- math
const M4 = {
  persp(fovy, asp, n, f){ const t = 1/Math.tan(fovy/2), nf = 1/(n - f); return new Float32Array([t/asp,0,0,0, 0,t,0,0, 0,0,(f+n)*nf,-1, 0,0,2*f*n*nf,0]); },
  look(e, c, up){ let zx = e[0]-c[0], zy = e[1]-c[1], zz = e[2]-c[2]; let l = Math.hypot(zx,zy,zz)||1; zx/=l; zy/=l; zz/=l;
    let xx = up[1]*zz - up[2]*zy, xy = up[2]*zx - up[0]*zz, xz = up[0]*zy - up[1]*zx; l = Math.hypot(xx,xy,xz)||1; xx/=l; xy/=l; xz/=l;
    const yx = zy*xz - zz*xy, yy = zz*xx - zx*xz, yz = zx*xy - zy*xx;
    return new Float32Array([xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0, -(xx*e[0]+xy*e[1]+xz*e[2]), -(yx*e[0]+yy*e[1]+yz*e[2]), -(zx*e[0]+zy*e[1]+zz*e[2]), 1]); }
};
function hexLin(h){ const n = parseInt(h.slice(1), 16); return [(n>>16)&255, (n>>8)&255, n&255].map(v => Math.pow(v/255, 2.2)); }

// ---------------------------------------------------------------------------------- palettes
const PALETTES = {
  cold:   ['#020308', '#0c1626', '#24406a', '#6f93c6', '#dfeaff'],
  ember:  ['#060100', '#3a0a03', '#a82a0a', '#f8761c', '#ffe1b0'],
  gold:   ['#080401', '#4a2105', '#c86a06', '#fbbd2a', '#fff7dc'],
  white:  ['#080605', '#5a3216', '#e49a52', '#fff0d2', '#ffffff'],
  blue:   ['#020310', '#141a55', '#4656d0', '#a4b6ff', '#f3f6ff'],
  violet: ['#040209', '#251050', '#7440e0', '#c4b4ff', '#ffffff'],
  fork:   ['#0a0101', '#6e1410', '#4a3c52', '#9fb4ff', '#ffffff'],
  mono:   ['#030303', '#1d1d22', '#5c5c66', '#b9b9c4', '#ffffff'],
};
U.PALETTES = PALETTES;
let palFrom = PALETTES.cold.map(hexLin), palTo = palFrom, palT = 1;
const palData = new Uint8Array(256*4);
function writePalette(){
  for (let i = 0; i < 256; i++){
    const x = i/255*4, k = Math.min(3, Math.floor(x)), f = x - k;
    for (let c = 0; c < 3; c++){
      const a = palFrom[k][c] + (palFrom[k+1][c] - palFrom[k][c])*f;
      const b = palTo[k][c] + (palTo[k+1][c] - palTo[k][c])*f;
      const v = a + (b - a)*palT;
      palData[i*4+c] = Math.round(Math.pow(Math.max(0, Math.min(1, v)), 1/2.2)*255); // stored sRGB, decoded by SRGB8_ALPHA8
    }
    palData[i*4+3] = 255;
  }
  gl.bindTexture(gl.TEXTURE_2D, palTex);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, palData);
}

// ---------------------------------------------------------------------------------- state
const DEF = {
  k: 3.2, damp: 2.6, noise: .5, noiseScale: .35, flow: .25, tang: 0, breath: 0, vmax: 40,
  size: .034, bright: 1, dof: 0, focus: 16, flicker: 0, speedGlow: .35, minPx: 1,
  bloom: .9, exposure: 1, nebula: .25, vignette: .85, aberr: .006, grain: .03, stars: .5,
  warp: 0, fade: 1, fov: 42, orbit: 0, shiftX: 0, shiftY: 0, parallax: .6, roll: 0,
};
const cur = { ...DEF }, tgt = { ...DEF };
const rate = { warp: 3, fade: 2.2, fov: 1.4, shiftX: 1.6, shiftY: 1.6, bright: 1.6, size: 1.6, exposure: 1.8, bloom: 1.6, nebula: 1, dof: 1.4, focus: 1.4 };
const cam = { eye: [0, 0, 16], at: [0, 0, 0], eyeT: [0, 0, 16], atT: [0, 0, 0], orbitPhase: 0, camRate: 1.2 };
let mouse = [0, 0], mouseS = [0, 0];
let flash = 0, flashDecay = 2, flashCol = [1, 1, 1];
let impulse = 0, impCenter = [0, 0, 0];
const sw = { ph0: 0, d0: 0, sp0: 0, ph1: 0, d1: 0, sp1: 0 };
let morphStart = -100, stagger = 0, sweep = 0, sweepDir = [1, 0, 0];

// ---------------------------------------------------------------------------------- init
U.init = function(canvas){
  cv = canvas;
  gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: qs.has('shot') });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) { console.warn('WebGL2 float targets unavailable'); return false; }
  const q = qs.get('q') || (matchMedia('(max-width: 900px)').matches ? 'low' : 'high');
  SIDE = SIDES[q] || 512; N = SIDE*SIDE; drawRows = SIDE;
  U.N = N; U.SIDE = SIDE;
  lastTarget = (window.Formations && Formations.make('dust', N)) || new Float32Array(N*4);
  try { build(); } catch (e) { console.warn('WebGL setup failed:', e); gl = null; return false; }
  addEventListener('resize', resize);
  addEventListener('pointermove', e => { mouse[0] = e.clientX/innerWidth*2 - 1; mouse[1] = e.clientY/innerHeight*2 - 1; }, { passive: true });
  // a lost context (GPU switch, driver reset) pauses rendering behind the text-only backdrop; on restore every
  // GPU resource is rebuilt and the current formation, palette and parameters (all kept on the CPU) carry on
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; document.body.classList.add('nogl'); });
  cv.addEventListener('webglcontextrestored', () => {
    lost = false;
    try { build(); document.body.classList.remove('nogl'); } catch (e) { lost = true; console.warn('WebGL restore failed:', e); }
  });
  U.ok = true;
  requestAnimationFrame(frame);
  return true;
};

/** create every GPU resource; particles start at the latest target formation */
function build(){
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('EXT_color_buffer_float unavailable');
  P.sim = prog(VS_QUAD, FS_SIM); P.pts = prog(VS_PTS, FS_PTS); P.down = prog(VS_QUAD, FS_DOWN); P.up = prog(VS_QUAD, FS_UP); P.comp = prog(VS_QUAD, FS_COMP);
  vao = gl.createVertexArray();
  const init = lastTarget; ping = 0;
  for (let i = 0; i < 2; i++){
    posTex[i] = tex(SIDE, SIDE, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST, init);
    velTex[i] = tex(SIDE, SIDE, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST, null);
    simFbo[i] = fbo(posTex[i], velTex[i]);
  }
  tgtTex = tex(SIDE, SIDE, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST, init);
  prevTex = tex(SIDE, SIDE, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST, init);
  palTex = tex(256, 1, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, null);
  writePalette();
  sceneTex = null; W = H = 0; resize();
}

function resize(){
  if (lost) return;
  const maxDpr = parseFloat(qs.get('dpr') || '1.5');
  DPR = Math.min(devicePixelRatio || 1, maxDpr) * (U.resScale || 1);
  const w = Math.max(2, Math.round(innerWidth*DPR)), h = Math.max(2, Math.round(innerHeight*DPR));
  if (w === W && h === H) return;
  W = w; H = h; cv.width = W; cv.height = H;
  if (sceneTex) { gl.deleteTexture(sceneTex); gl.deleteFramebuffer(sceneFbo); levels.forEach(l => { gl.deleteTexture(l.t); gl.deleteFramebuffer(l.f); }); }
  sceneTex = tex(W, H, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR); sceneFbo = fbo(sceneTex);
  levels = [];
  let lw = W, lh = H;
  for (let i = 0; i < 6; i++){ lw = Math.max(1, lw >> 1); lh = Math.max(1, lh >> 1); const t = tex(lw, lh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR); levels.push({ t, f: fbo(t), w: lw, h: lh }); }
}

// ---------------------------------------------------------------------------------- public API
/** Morph to a new formation. data: Float32Array(N*4) of x,y,z,heat. */
U.setTarget = function(data, o = {}){
  if (!U.ok) return;
  lastTarget = data;
  if (!lost) {
    const t = prevTex; prevTex = tgtTex; tgtTex = t;
    gl.bindTexture(gl.TEXTURE_2D, tgtTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RGBA, gl.FLOAT, data);
  }
  morphStart = U.time; stagger = o.stagger ?? .9; sweep = o.sweep ?? 0; sweepDir = o.sweepDir || [1/12, 0, 0];
  // the outgoing formation keeps its swirl; the incoming one starts at its canonical orientation
  sw.ph0 = sw.ph1; sw.d0 = sw.d1; sw.sp0 = sw.sp1;
  sw.ph1 = 0; sw.sp1 = o.swirl || 0; sw.d1 = o.swirlDiff ?? .5;
};
U.setSwirl = (sp, diff) => { sw.sp1 = sp; if (diff != null) sw.d1 = diff; };
/** Ease render/sim parameters toward new values. */
U.set = function(p = {}, instant){
  for (const k in p) if (k in tgt) { tgt[k] = p[k]; if (instant) cur[k] = p[k]; }
  if (p.eye) { cam.eyeT = p.eye.slice(); if (instant) cam.eye = p.eye.slice(); }
  if (p.at) { cam.atT = p.at.slice(); if (instant) cam.at = p.at.slice(); }
  if (p.camRate) cam.camRate = p.camRate;
  if (p.orbitReset) cam.orbitPhase = 0;
  if (p.pal) U.palette(p.pal, instant ? 0 : (p.palDur ?? 1.6));
};
U.defaults = () => ({ ...DEF });
let palAnim = null;
U.palette = function(name, dur = 1.6){
  const to = (Array.isArray(name) ? name : PALETTES[name] || PALETTES.cold).map(hexLin);
  // freeze the currently-blended palette as the new start
  const mid = palFrom.map((s, k) => s.map((v, c) => v + (palTo[k][c] - v)*palT));
  palFrom = mid; palTo = to; palT = dur ? 0 : 1; palAnim = dur ? { t0: U.time, dur } : null;
  if (gl && !lost) writePalette();
};
U.flash = (amt = 1, decay = 2, col = [1, 1, 1]) => { flash = Math.max(flash, amt); flashDecay = decay; flashCol = col; };
U.impulse = (amt, center = [0, 0, 0]) => { impulse = amt; impCenter = center; };
U.warp = (amt) => { cur.warp = amt; tgt.warp = 0; };
U.cur = cur; U.tgt = tgt; U.cam = cam;
/** debug: median distance of particles from a point (reads the position texture back) */
U.probe = (c = [0, 0, 0]) => { if (lost) return null; gl.bindFramebuffer(gl.FRAMEBUFFER, simFbo[ping]); gl.readBuffer(gl.COLOR_ATTACHMENT0);
  const n = SIDE*16, buf = new Float32Array(n*4); gl.readPixels(0, 0, SIDE, 16, gl.RGBA, gl.FLOAT, buf);
  const d = []; for (let i = 0; i < n; i++) d.push(Math.hypot(buf[i*4] - c[0], buf[i*4 + 1] - c[1], buf[i*4 + 2] - c[2]));
  d.sort((a, b) => a - b); return { median: d[n >> 1], p90: d[Math.floor(n*.9)], time: U.time, k: cur.k }; };

// ---------------------------------------------------------------------------------- frame loop
let last = 0, fpsAcc = 0, fpsN = 0, slowStreak = 0;
function frame(ms){
  requestAnimationFrame(frame);
  const now = ms/1000; let dt = last ? now - last : 1/60; last = now;
  const rdt = Math.min(.25, dt); // wall-clock delta: flashes fade on real time even when the sim is throttled
  if (document.hidden) return;
  dt = Math.min(dt, 1/24);
  U.time += dt;
  // adaptive quality: if frames are slow for a sustained stretch, render fewer particles / pixels
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 1.5) { U.fps = fpsN/fpsAcc; fpsAcc = 0; fpsN = 0;
    if (!qs.has('shot') && U.fps < 40) { if (++slowStreak >= 2) { slowStreak = 0;
      if (drawRows > SIDE*.45) drawRows = Math.floor(drawRows*.75);
      else if ((U.resScale || 1) > .6) { U.resScale = (U.resScale || 1)*.8; W = 0; resize(); } } }
    else slowStreak = 0; }
  const edt = dt*SUBSTEPS; // easing time (screenshot sub-stepping advances everything together)
  if (palAnim) { palT = Math.min(1, (U.time - palAnim.t0)/palAnim.dur); palT = palT*palT*(3 - 2*palT); if (!lost) writePalette(); if (palT >= 1) palAnim = null; }
  for (const k in tgt) { const r = rate[k] || 2.2; cur[k] += (tgt[k] - cur[k])*(1 - Math.exp(-r*edt)); }
  const cr = 1 - Math.exp(-cam.camRate*edt);
  for (let i = 0; i < 3; i++){ cam.eye[i] += (cam.eyeT[i] - cam.eye[i])*cr; cam.at[i] += (cam.atT[i] - cam.at[i])*cr; }
  cam.orbitPhase += cur.orbit*edt;
  // a scene that doesn't orbit is framed head-on: ease back to the nearest full turn
  if (tgt.orbit === 0) { const home = Math.round(cam.orbitPhase/(2*Math.PI))*2*Math.PI; cam.orbitPhase += (home - cam.orbitPhase)*cr; }
  const mr = 1 - Math.exp(-2*dt); mouseS[0] += (mouse[0] - mouseS[0])*mr; mouseS[1] += (mouse[1] - mouseS[1])*mr;
  sw.ph0 += sw.sp0*dt; sw.ph1 += sw.sp1*dt;
  flash *= Math.exp(-flashDecay*rdt);
  if (U.onFrame) U.onFrame(dt, U.time);

  if (lost) return; // simulation time and easing keep running on the CPU, so slide choreography carries on
  // ---- simulate (screenshot mode may sub-step so slow software GL still reaches steady state)
  for (let sub = 0; sub < SUBSTEPS; sub++) simulate(dt);
  renderFrame();
}
// screenshot-only: sub-steps per frame, a bounded positive integer
const SUBSTEPS = qs.has('shot') ? Math.min(30, Math.max(1, parseInt(qs.get('sub'), 10) || 1)) : 1;
function simulate(dt){
  if (SUBSTEPS > 1) { U.time += dt; sw.ph0 += sw.sp0*dt; sw.ph1 += sw.sp1*dt; }
  const src = ping, dst = 1 - ping;
  gl.bindFramebuffer(gl.FRAMEBUFFER, simFbo[dst]);
  gl.viewport(0, 0, SIDE, drawRows);
  gl.disable(gl.BLEND);
  gl.useProgram(P.sim.p); const su = P.sim.u;
  bindTex(0, posTex[src], su.uPos); bindTex(1, velTex[src], su.uVel); bindTex(2, tgtTex, su.uTgt); bindTex(3, prevTex, su.uPrev);
  gl.uniform1f(su.uTime, U.time); gl.uniform1f(su.uDt, dt); gl.uniform1f(su.uStart, morphStart); gl.uniform1f(su.uStagger, stagger);
  gl.uniform1f(su.uSweep, sweep); gl.uniform3fv(su.uSweepDir, sweepDir);
  gl.uniform1f(su.uK, cur.k); gl.uniform1f(su.uDamp, cur.damp); gl.uniform1f(su.uNoise, cur.noise); gl.uniform1f(su.uNoiseScale, cur.noiseScale);
  gl.uniform1f(su.uFlow, cur.flow); gl.uniform1f(su.uTang, cur.tang); gl.uniform1f(su.uBreath, cur.breath); gl.uniform1f(su.uVmax, cur.vmax);
  gl.uniform1f(su.uImpulse, impulse); gl.uniform3fv(su.uImpCenter, impCenter); impulse = 0;
  gl.uniform4f(su.uSwirl, sw.ph0, sw.d0, sw.ph1, sw.d1); gl.uniform1f(su.uSide, SIDE);
  gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
  ping = dst;
}
function renderFrame(){
  // ---- camera
  const asp = W/H;
  const fov = cur.fov*Math.PI/180;
  const proj = M4.persp(fov, asp, .05, 400);
  proj[8] = -cur.shiftX; proj[9] = -cur.shiftY; // lens shift: slide the image without changing perspective
  const ex = cam.eye[0] - cam.at[0], ez = cam.eye[2] - cam.at[2];
  const c = Math.cos(cam.orbitPhase), s = Math.sin(cam.orbitPhase);
  const par = cur.parallax;
  const eye = [cam.at[0] + ex*c - ez*s + mouseS[0]*par, cam.eye[1] - mouseS[1]*par*.6, cam.at[2] + ex*s + ez*c];
  const up = [Math.sin(cur.roll), Math.cos(cur.roll), 0];
  const view = M4.look(eye, cam.at, up);
  const pxScale = H/(2*Math.tan(fov/2));

  // ---- render particles
  gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo); gl.viewport(0, 0, W, H);
  gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  gl.useProgram(P.pts.p); const pu = P.pts.u;
  bindTex(0, posTex[ping], pu.uPos); bindTex(1, velTex[ping], pu.uVel); bindTex(2, palTex, pu.uPal);
  gl.uniformMatrix4fv(pu.uProj, false, proj); gl.uniformMatrix4fv(pu.uView, false, view);
  gl.uniform1f(pu.uSize, cur.size); gl.uniform1f(pu.uPx, pxScale); gl.uniform1f(pu.uBright, cur.bright*.75*Math.pow(262144/(SIDE*drawRows), .75));
  gl.uniform1f(pu.uTime, U.time); gl.uniform1f(pu.uFlicker, cur.flicker); gl.uniform1f(pu.uDof, cur.dof); gl.uniform1f(pu.uFocus, cur.focus);
  gl.uniform1f(pu.uSpeedGlow, cur.speedGlow); gl.uniform1f(pu.uSide, SIDE); gl.uniform1f(pu.uMinPx, cur.minPx*DPR);
  gl.drawArrays(gl.POINTS, 0, SIDE*drawRows);

  // ---- bloom (dual filter)
  gl.disable(gl.BLEND);
  gl.useProgram(P.down.p);
  let srcT = sceneTex, sw_ = W, sh_ = H;
  for (let i = 0; i < levels.length; i++){
    const L = levels[i];
    gl.bindFramebuffer(gl.FRAMEBUFFER, L.f); gl.viewport(0, 0, L.w, L.h);
    bindTex(0, srcT, P.down.u.uSrc); gl.uniform2f(P.down.u.uTexel, 1/sw_, 1/sh_); gl.uniform1f(P.down.u.uThresh, i === 0 ? .04 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    srcT = L.t; sw_ = L.w; sh_ = L.h;
  }
  gl.useProgram(P.up.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  for (let i = levels.length - 1; i > 0; i--){
    const S = levels[i], D = levels[i - 1];
    gl.bindFramebuffer(gl.FRAMEBUFFER, D.f); gl.viewport(0, 0, D.w, D.h);
    bindTex(0, S.t, P.up.u.uSrc); gl.uniform2f(P.up.u.uTexel, .5/S.w, .5/S.h); gl.uniform1f(P.up.u.uMix, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.disable(gl.BLEND);

  // ---- composite
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
  gl.useProgram(P.comp.p); const cu = P.comp.u;
  bindTex(0, sceneTex, cu.uScene); bindTex(1, levels[0].t, cu.uBloom); bindTex(2, palTex, cu.uPal);
  gl.uniform1f(cu.uBloomStr, cur.bloom*.55); gl.uniform1f(cu.uExposure, cur.exposure); gl.uniform1f(cu.uTime, U.time);
  gl.uniform1f(cu.uWarp, cur.warp); gl.uniform1f(cu.uFlash, flash); gl.uniform3fv(cu.uFlashCol, flashCol); gl.uniform1f(cu.uFade, cur.fade);
  gl.uniform1f(cu.uVignette, cur.vignette); gl.uniform1f(cu.uGrain, cur.grain); gl.uniform1f(cu.uAberr, cur.aberr);
  gl.uniform1f(cu.uNebula, cur.nebula); gl.uniform1f(cu.uStars, cur.stars); gl.uniform1f(cu.uAspect, asp);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
})();
