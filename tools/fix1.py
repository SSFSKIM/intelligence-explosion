import sys
p = sys.argv[1]
s = open(p).read()

def rep(a, b):
    global s
    assert a in s, 'MISSING: ' + a[:90]
    s = s.replace(a, b, 1)

rep("const src = (t, d = 1.2) => `<div class=\"src abs r fade\" style=\"left:140px;bottom:92px;width:1640px\" data-d=\"${d}\">${t}</div>`;",
    "const src = (t, d = 1.2, left = 140) => `<div class=\"src abs r fade\" style=\"left:${left}px;bottom:92px;width:${1780 - left}px\" data-d=\"${d}\">${t}</div>`;")
rep("add({ act: 0, label: 'The Intelligence Explosion', quietIn: true,", "add({ act: 0, label: 'The Intelligence Explosion', quietIn: true, cls: 'ember',")
rep("    } else if (n >= 1 && !fwd) { el.querySelector('#lin-v')", "    } else if (n >= 1 && !this.racing) { el.querySelector('#lin-v')")
rep("      c.after(300, tick);\n    }", "      this.racing = true; c.after(300, tick);\n    }")
rep("        if (k < 30) c.after(Math.max(70, 260 - k*7), tick); };", "        if (k < 30) c.after(Math.max(70, 260 - k*7), tick); else this.racing = false; };")
rep("enter(el){ this.reset(el); },\n  reset(el){", "enter(el){ this.racing = false; this.reset(el); },\n  leave(){ this.racing = false; },\n  reset(el){")
rep("scene: { f: 'curve', o: { grid: false }, set: { bright: .42, eye: [0, -1, 17], shiftY: -.05, nebula: .3 } },",
    "scene: { f: 'curve', o: { grid: false }, set: { bright: .3, eye: [0, -1, 18], shiftX: .08, shiftY: -.12, nebula: .3 } },")
rep("    const [b0, a0] = fit(pre.map(p => [p.x, Math.log10(p.f)])), [b1, a1] = fit(post.map(p => [p.x, Math.log10(p.f)]));",
    "    // slopes fixed at Epoch's published rates (2x / 20 months; 4.5x / year), intercepts fitted to the points\n"
    "    const b0 = Math.log10(2)*12/20, b1 = Math.log10(4.5);\n"
    "    const mean = (pts, b) => pts.reduce((a, p) => a + Math.log10(p.f) - b*p.x, 0)/pts.length;\n"
    "    const a0 = mean(pre, b0), a1 = mean(post, b1);")
rep("      <text x=\"${xs(2011)}\" y=\"${ys(Math.pow(10, a1 + b1*2027)) + 40}\" class=\"pop\" style=\"--d:1.4s;fill:var(--accent);font-size:16px\">≈ ${Math.pow(10, b1).toFixed(1)}× per year (fit, 2010–2026)</text></g>`;",
    "      <text x=\"${xs(2009)}\" y=\"${ys(1e25)}\" text-anchor=\"end\" class=\"pop halo\" style=\"--d:1.4s;fill:var(--accent);font-size:16px\">deep learning: ×4–5 per year</text></g>`;")
rep("    s += `<text x=\"${xs(1953)}\" y=\"${ys(Math.pow(10, a0 + b0*1950)) - 60}\" class=\"pop\" style=\"--d:1.6s;font-size:15px\">≈ 2× every ${Math.round(12*Math.log10(2)/b0)} months (fit, 1950–2010)</text>`;",
    "    s += `<text x=\"${xs(1962)}\" y=\"${ys(Math.pow(10, a0 + b0*1962)) - 40}\" class=\"pop halo\" style=\"--d:1.6s;font-size:15px\">before 2010: ×2 every ~20 months</text>`;")
rep("    const fit = pts => { const n = pts.length; let sx = 0, sy = 0, sxx = 0, sxy = 0; pts.forEach(([x, y]) => { sx += x; sy += y; sxx += x*x; sxy += x*y; }); const b = (n*sxy - sx*sy)/(n*sxx - sx*sx); return [b, (sy - b*sx)/n]; };\n", "")
rep("  <div class=\"engines abs\" style=\"left:140px;top:400px;width:1640px\">", "  <div class=\"engines abs\" style=\"left:140px;top:300px;width:1640px\">")
rep("  <div class=\"abs r\" data-s=\"1\" style=\"left:140px;top:800px;width:1640px\"><div class=\"h3\">Multiplied: <span class=\"hl\">more than 10× more effective compute every year</span> — and more than <span class=\"hl2\">20×</span> more AI “thinking” in the world.</div></div>",
    "  <div class=\"abs r\" data-s=\"1\" style=\"left:140px;top:790px;width:700px\"><div class=\"h3\">Multiplied: <span class=\"hl\">more than 10× more effective compute every year</span>.</div><p class=\"body\" style=\"margin-top:14px\">And more than <b class=\"hl2\">20×</b> more AI “thinking” happening in the world, year over year.</p></div>")
rep("  scene: { f: 'confluence', m: { stagger: 1.2, sweep: 1, sweepDir: [1/14, 0, 0] }, set: { bright: .75, eye: [0, 3.5, 15], at: [0, -.5, 0], bloom: 1.1, flow: .4 } },",
    "  scene: [ { f: 'pour', o: { merged: false }, m: { stagger: 1.2, sweep: 1, sweepDir: [0, -1/6, 0] }, set: { bright: .8, bloom: 1.2, flow: .4, noise: .25 } },\n"
    "           { f: 'pour', o: {}, m: { stagger: 1.4, sweep: 1, sweepDir: [0, -1/8, 0] }, set: { bright: .9, bloom: 1.3, flow: .4, noise: .25 } } ],")
rep("  scene: { f: 'datacenter', set: { bright: .62, eye: [3, 4.2, 12.5], at: [1, -.6, -6], flicker: .55, bloom: 1.1, orbit: 0, noise: .08, shiftX: .2 } },",
    "  scene: { f: 'dust', set: { bright: .4, nebula: .3, flicker: .3 } },")
rep("<text x=\"${x0 + 8}\" y=\"${y - 9}\" style=\"font-size:13.5px;fill:var(--ink)\">${name} (${yrs}), total: $${v}B</text></g>`;",
    "<text class=\"halo\" x=\"${x0 + 8}\" y=\"${y - 9}\" style=\"font-size:13.5px;fill:var(--ink)\">${name} (${yrs}), total: $${v}B</text></g>`;")
rep("    const label = new Set(['GPT-2', 'GPT-3', 'GPT-4', 'o1', 'o3', 'GPT-5', 'Claude Opus 4.5', 'Claude Opus 4.6', 'Claude Fable 5', 'Claude Opus 5', 'GPT-6 Astra']);",
    "    const label = new Set(['GPT-2', 'GPT-3', 'GPT-4', 'o1', 'GPT-5', 'Claude Opus 4.6', 'Claude Opus 5', 'GPT-6 Astra']);")
rep("${label.has(n) ? `<text class=\"pop\" x=\"${x - 12}\" y=\"${y - 12}\" text-anchor=\"end\" style=\"--d:${.5 + i*.12}s;font-size:13px;fill:var(--accent2)\">${n}${big ? ' · 40 h' : ''}</text>` : ''}</g>`; });",
    "${label.has(n) ? `<text class=\"pop halo\" x=\"${x + 14}\" y=\"${y + 5}\" style=\"--d:${.5 + i*.12}s;font-size:13.5px;fill:var(--accent2)\">${n}${big ? ' · 40 hours' : ''}</text>` : ''}</g>`; });")
rep("<text class=\"pop\" x=\"${x - 10}\" y=\"${y - 12}\" text-anchor=\"end\"", "<text class=\"pop halo\" x=\"${x - 10}\" y=\"${y - 12}\" text-anchor=\"end\"")
rep("Extrapolation is illustrative.', 1.0)}", "Extrapolation is illustrative.', 1.0, 800)}")
open(p, 'w').write(s)
print('ok')
