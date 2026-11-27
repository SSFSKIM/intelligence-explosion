// Rasterize Natural Earth land (world-atlas 50m) into an equirectangular bitmask for the globe formation.
import { readFileSync, writeFileSync } from 'fs';
import { feature } from 'topojson-client';
const topo = JSON.parse(readFileSync('node_modules/world-atlas/land-50m.json', 'utf8'));
const land = feature(topo, topo.objects.land);
const rings = [];
for (const f of land.features) { const g = f.geometry; const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  for (const poly of polys) for (const ring of poly) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } rings.push({ ring, x0, x1, y0, y1 }); } }
const W = 720, H = 360, bits = new Uint8Array(W*H/8);
for (let v = 0; v < H; v++){ const lat = 90 - (v + .5)/H*180;
  for (let u = 0; u < W; u++){ const lon = -180 + (u + .5)/W*360; let inside = false;
    for (const r of rings){ if (lon < r.x0 || lon > r.x1 || lat < r.y0 || lat > r.y1) continue; const R = r.ring;
      for (let i = 0, j = R.length - 1; i < R.length; j = i++){ const [xi, yi] = R[i], [xj, yj] = R[j];
        if ((yi > lat) !== (yj > lat) && lon < (xj - xi)*(lat - yi)/(yj - yi) + xi) inside = !inside; } }
    if (inside){ const k = v*W + u; bits[k >> 3] |= 1 << (k & 7); } } }
let n = 0; for (let k = 0; k < W*H; k++) n += (bits[k >> 3] >> (k & 7)) & 1;
console.log('land fraction', (n/(W*H)).toFixed(3));
const b64 = Buffer.from(bits).toString('base64');
writeFileSync('../src/js/landmask.js', `/* Natural Earth land, 1:50m (public domain), rasterized ${W}x${H} equirectangular. */\nwindow.LANDMASK = { w: ${W}, h: ${H}, bits: Uint8Array.from(atob('${b64}'), c => c.charCodeAt(0)) };\n`);
