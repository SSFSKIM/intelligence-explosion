import sys
p = sys.argv[1]
s = open(p).read()

def rep(a, b):
    global s
    assert a in s, 'MISSING: ' + a[:100]
    s = s.replace(a, b, 1)

# act numerals smaller and higher
rep("const numeral = (t, h = 7.4) => ({ f: 'text', o: { text: t, font: 'italic 400 600px \"Instrument Serif\"', height: h, y: 1.9,",
    "const numeral = (t, h = 5.4) => ({ f: 'text', o: { text: t, font: 'italic 400 600px \"Instrument Serif\"', height: h, y: 2.35,")
# AI-research slide: brain as a dim backdrop
rep("scene: { f: 'brain', o: { s: 2.3 }, m: { stagger: 1.4 }, set: { eye: [0, .6, 16], shiftX: -.05, bright: .5, orbit: .08, bloom: 1.1, flicker: .25, noise: .12 } },",
    "scene: { f: 'brain', o: { s: 2.6 }, m: { stagger: 1.4 }, set: { eye: [0, .6, 15], shiftX: .02, bright: .2, orbit: .08, bloom: 1.0, flicker: .25, noise: .12 } },")
# loop: farther camera, dimmer ring, labels clear of the text column
for a, b in [("eye: [0, 15.5, 2.5], at: [0, 0, 0], shiftX: .3, bright: .85, bloom: 1.2,", "eye: [0, 18, 2.9], at: [0, 0, 0], shiftX: .36, bright: .42, bloom: 1.0,"),
             ("eye: [0, 15.5, 2.5], shiftX: .3, bright: .95, bloom: 1.3,", "eye: [0, 18, 2.9], shiftX: .36, bright: .5, bloom: 1.1,"),
             ("eye: [0, 15.5, 2.5], shiftX: .3, bright: 1.1, bloom: 1.5,", "eye: [0, 18, 2.9], shiftX: .36, bright: .6, bloom: 1.25,")]:
    rep(a, b)
rep("const cx = 960 + .3*960, cy = 540, Rx = 5/Math.hypot(15.5, 2.5)/Math.tan(21*Math.PI/180)*540, Ry = Rx*Math.cos(Math.atan2(2.5, 15.5));",
    "const cx = 960 + .36*960, cy = 540, Rx = 5/Math.hypot(18, 2.9)/Math.tan(21*Math.PI/180)*540, Ry = Rx*Math.cos(Math.atan2(2.9, 18));")
rep("const tx = cx + Math.cos(r)*(Rx + 34), ty = cy + Math.sin(r)*(Ry + 34);",
    "const side = Math.abs(Math.cos(r)) > .5; const tx = cx + Math.cos(r)*(side ? Rx : Rx + 34), ty = cy + Math.sin(r)*(Ry + 34) + (side ? 46 : 0);")
rep("const anchor = Math.abs(Math.cos(r)) < .2 ? 'middle' : Math.cos(r) > 0 ? 'start' : 'end';", "const anchor = 'middle';")
rep("text-anchor=\"${anchor}\" style=\"font-family:var(--sans);font-size:23px;font-weight:550;fill:var(--ink);letter-spacing:-.01em\">${t}</text></g>`;",
    "text-anchor=\"${anchor}\" class=\"halo\" style=\"font-family:var(--sans);font-size:23px;font-weight:550;fill:var(--ink);letter-spacing:-.01em\">${t}</text></g>`;")
# copies lattice: field only in the lower part of the screen
rep("set: { eye: [0, 3.4, 11], at: [0, -1.2, -3], shiftX: 0, shiftY: -.1, bright: .95, bloom: 1.1, flicker: .45, noise: .02, orbit: 0 } },",
    "set: { eye: [0, 3.4, 11], at: [0, -1.2, -3], shiftX: 0, shiftY: -.62, bright: .6, bloom: 1.05, flicker: .45, noise: .02, orbit: 0 } },")
# century: dimmer squeezed river, visible caption
rep("{ f: 'river', o: { w: 3.2, y: -1.2 }, m: { stagger: .4 }, set: { bright: .9, bloom: 1.3, k: 2.2 } } ],",
    "{ f: 'river', o: { w: 3.2, y: -1.2 }, m: { stagger: .4 }, set: { bright: .55, bloom: 1.15, k: 2.2 } } ],")
rep("<text class=\"lab-b\" x=\"${(x0 + x1)/2}\" y=\"${ay + 40}\" text-anchor=\"middle\" style=\"font-size:15px;fill:var(--accent2)\">ten years</text></g>`;",
    "<text class=\"lab-b halo\" x=\"${(x0 + x1)/2}\" y=\"${ay + 64}\" text-anchor=\"middle\" style=\"font-family:var(--sans);font-size:30px;fill:var(--accent2);letter-spacing:0\">1925 → 2025, in ten years</text></g>`;")
# headroom: brain less blown out
rep("scene: { f: 'brain', o: { s: 2.0 }, m: { stagger: 1 }, set: { eye: [0, .4, 13], shiftX: .52, bright: .8, orbit: .12, bloom: 1.15, flicker: .35, noise: .1 } },",
    "scene: { f: 'brain', o: { s: 2.0 }, m: { stagger: 1 }, set: { eye: [0, .4, 13.5], shiftX: .55, bright: .38, orbit: .12, bloom: 1.05, flicker: .35, noise: .1 } },")
# industrial: smaller grid on the right, counter under the text
rep("""  <div class="abs" style="right:140px;top:130px;text-align:right">
    <div class="label r" data-d=".8">Generation <span id="gen-n" class="mono">0</span></div>
    <div class="copies mono num hl r" data-d=".9" id="gen-v">1</div>
    <div class="label r" data-d="1" style="margin-top:6px">self-replicating factories</div>
  </div>`,""",
"""  <div class="abs" style="left:140px;top:800px">
    <div class="label r" data-d=".8">Generation <span id="gen-n" class="mono">0</span> · self-replicating factories</div>
    <div class="copies mono num hl r" data-d=".9" id="gen-v" style="font-size:110px">1</div>
  </div>`,""")
rep("<div class=\"abs\" style=\"left:140px;top:110px;width:720px\">\n    <div class=\"kicker r\">The industrial explosion</div>",
    "<div class=\"abs\" style=\"left:140px;top:100px;width:760px\">\n    <div class=\"kicker r\">The industrial explosion</div>")
rep("scene: { f: 'cells', o: { level: 0 }, m: { stagger: .3 }, set: { eye: [0, 0, 16], shiftX: .34, shiftY: -.08, bright: .85, bloom: 1.2, k: 4, damp: 3, noise: .06, orbit: 0 } },",
    "scene: { f: 'cells', o: { level: 0, w: 7.6, h: 7.6 }, m: { stagger: .3 }, set: { eye: [0, 0, 16], shiftX: .47, shiftY: 0, bright: .5, bloom: 1.1, k: 4, damp: 3, noise: .06, orbit: 0 } },")
rep("c.morph('cells', { level: L }, { stagger: .25 });", "c.morph('cells', { level: L, w: 7.6, h: 7.6 }, { stagger: .25 });")
# energy: globe further right, smaller
rep("scene: { f: 'globe', m: { stagger: 1.2 }, set: { eye: [0, 1.6, 14], shiftX: .4, bright: .85, orbit: .09, bloom: 1.2, noise: .03, flicker: .15 } },",
    "scene: { f: 'globe', m: { stagger: 1.2 }, set: { eye: [0, 1.8, 17], shiftX: .56, bright: .75, orbit: .09, bloom: 1.15, noise: .03, flicker: .15 } },")
# sun / dyson: smaller, dimmer, right; Kardashev bar narrower with alternating labels
rep("{ f: 'star', m: { stagger: .8 }, set: { eye: [0, 1, 15], shiftX: .38, bright: .95, bloom: 1.5, orbit: .05, noise: .05 } },",
    "{ f: 'star', m: { stagger: .8 }, set: { eye: [0, 1, 18], shiftX: .52, shiftY: .06, bright: .7, bloom: 1.35, orbit: .05, noise: .05 } },")
rep("{ f: 'dyson', m: { stagger: 2.2, swirl: .25, swirlDiff: .2, tang: 1.5 }, set: { eye: [0, 3, 13], shiftX: .38, bright: .95, bloom: 1.35, orbit: .05, tang: 1.5, noise: .05 } },",
    "{ f: 'dyson', m: { stagger: 2.2, swirl: .25, swirlDiff: .2, tang: 1.5 }, set: { eye: [0, 3, 17], shiftX: .52, shiftY: .06, bright: .62, bloom: 1.2, orbit: .05, tang: 1.5, noise: .05 } },")
rep("<div class=\"kard abs r\" data-s=\"2\" style=\"left:140px;top:760px;width:1640px\"></div>", "<div class=\"kard abs r\" data-s=\"2\" style=\"left:140px;top:735px;width:1000px\"></div>")
rep("const x0 = 0, w = 1640; const xs = fx.lin(12, 37, x0, x0 + w);\n    let s = `<svg width=\"1640\" height=\"130\" viewBox=\"0 0 1640 130\"><line x1=\"0\" x2=\"1640\" y1=\"60\" y2=\"60\" style=\"stroke:var(--ink4)\"/>`;",
    "const x0 = 10, w = 980; const xs = fx.lin(12, 37, x0, x0 + w);\n    let s = `<svg width=\"1000\" height=\"150\" viewBox=\"0 0 1000 150\"><line x1=\"0\" x2=\"1000\" y1=\"60\" y2=\"60\" style=\"stroke:var(--ink4)\"/>`;")
rep("s += `<line x1=\"${xs(e)}\" x2=\"${xs(e)}\" y1=\"55\" y2=\"65\" style=\"stroke:var(--ink4)\"/>${e % 5 === 0 ? `<text x=\"${xs(e)}\" y=\"92\" text-anchor=\"middle\" style=\"font-size:13px\">10${fx.sup(e)} W</text>` : ''}`;",
    "s += `<line x1=\"${xs(e)}\" x2=\"${xs(e)}\" y1=\"55\" y2=\"65\" style=\"stroke:var(--ink4)\"/>${e % 5 === 0 ? `<text x=\"${xs(e)}\" y=\"140\" text-anchor=\"middle\" style=\"font-size:12.5px\">10${fx.sup(e)} W</text>` : ''}`;")
rep("<text x=\"${xs(e)}\" y=\"30\" text-anchor=\"${i === 3 ? 'end' : 'middle'}\"",
    "<text x=\"${xs(e)}\" y=\"${i % 2 ? 100 : 32}\" text-anchor=\"${i === 3 ? 'end' : i === 0 ? 'start' : 'middle'}\"")
# economy: dust instead of a second, confusing curve
rep("scene: { f: 'curve', o: { k: 6 }, m: { stagger: 1 }, set: { bright: .4, eye: [0, 0, 18], nebula: .35 } },",
    "scene: { f: 'dust', set: { bright: .4, nebula: .35 } },")
rep("Doubling times: Hanson’s fits; industry = observed recent doubling.', 1.6)}", "Doubling times: Hanson’s fits; industry = observed recent doubling.', 1.6, 800)}")
# steering: smaller fork on the right
rep("scene: { f: 'fork', pal: 'fork', m: { stagger: 1.2, sweep: 1, sweepDir: [1/14, 0, 0] }, set: { eye: [0, 0, 14], shiftX: .5, bright: .85, bloom: 1.2, noise: .12 } },",
    "scene: { f: 'fork', o: { scale: .36 }, pal: 'fork', m: { stagger: 1.2, sweep: 1, sweepDir: [1/5, 0, 0] }, set: { eye: [0, 0, 14], shiftX: .66, bright: .9, bloom: 1.2, noise: .1 } },")
rep("<div class=\"incidents abs\" style=\"left:140px;top:420px;width:1000px\">", "<div class=\"incidents abs\" style=\"left:140px;top:420px;width:930px\">")
# made-by-AI: blob out of the way
rep("scene: { f: 'minds', o: { blob: 2.3 }, m: { stagger: 1.2 }, set: { eye: [0, 0, 16], shiftX: .62, shiftY: .06, bright: .85, bloom: 1.3, breath: .05, orbit: .06, flicker: .2 } },",
    "scene: { f: 'minds', o: { blob: 1.5 }, m: { stagger: 1.2 }, set: { eye: [0, 0, 16], shiftX: .74, shiftY: .02, bright: .6, bloom: 1.2, breath: .05, orbit: .06, flicker: .2 } },")
rep("<p class=\"lede r\" style=\"width:1240px;margin-top:26px\">The research, the script,", "<p class=\"lede r\" style=\"width:1060px;margin-top:26px\">The research, the script,")
# coda: the point and star sit above the text
rep("""  <div class="abs center" style="left:0;right:0;top:330px">
    <p class="fin serif it r soft" data-s="2" data-x="3">""", """  <div class="abs center" style="left:0;right:0;top:560px">
    <p class="fin serif it r soft" data-s="2" data-x="3">""")
rep("""  <div class="abs center" style="left:0;right:0;top:420px">
    <div class="end serif it r soft" data-s="3">Thank you.</div>""", """  <div class="abs center" style="left:0;right:0;top:760px">
    <div class="end serif it r soft" data-s="3" data-d="1.2">Thank you.</div>""")
rep("{ f: 'point', o: { r: .04 }, pal: 'blue', m: { stagger: 2.2 }, set: { k: 1.4, damp: 2.2, bright: .9, bloom: 1.4, eye: [0, 0, 17], noise: .05 } },",
    "{ f: 'point', o: { r: .04, c: [0, 2.6, 0] }, pal: 'blue', m: { stagger: 2.2 }, set: { k: 1.4, damp: 2.2, bright: .55, bloom: 1.3, eye: [0, 0, 17], noise: .05 } },")
rep("{ f: 'star', pal: 'white', m: { stagger: .1 }, set: { bright: 1.05, bloom: 1.6, eye: [0, 0, 22], orbit: .03, k: 2.5, damp: 2.4 } },",
    "{ f: 'star', o: { offset: [0, 3.1, 0] }, pal: 'white', m: { stagger: .1 }, set: { bright: .8, bloom: 1.5, eye: [0, 0, 22], orbit: 0, k: 2.5, damp: 2.4 } },")
rep("if (n === 3 && fwd) { c.U.flash(.9, 1.2, [.85, .9, 1]); c.U.impulse(18);", "if (n === 3 && fwd) { c.U.flash(.9, 1.2, [.85, .9, 1]); c.U.impulse(18, [0, 3.1, 0]);")
# sources: quiet background
rep("scene: { f: 'galaxy', pal: 'blue', m: { stagger: 1.5, swirl: .08 }, set: { eye: [0, 9, 13], shiftX: 0, bright: .45, bloom: 1.1, orbit: .02 } },",
    "scene: { f: 'galaxy', pal: 'blue', m: { stagger: 1.5, swirl: .08 }, set: { eye: [0, 9, 26], at: [0, -4, 0], shiftY: -.5, bright: .25, bloom: 1.0, orbit: .02 } },")
open(p, 'w').write(s)
print('ok')
