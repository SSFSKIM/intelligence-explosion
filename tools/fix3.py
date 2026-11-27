import sys
p = sys.argv[1]
s = open(p).read()

def rep(a, b):
    global s
    assert a in s, 'MISSING: ' + a[:100]
    s = s.replace(a, b, 1)

rep("const src = (t, d = 1.2, left = 140) => `<div class=\"src abs r fade\" style=\"left:${left}px;bottom:92px;width:${1780 - left}px\" data-d=\"${d}\">${t}</div>`;",
    "const src = (t, d = 1.2, left = 140, width = 1780 - left) => `<div class=\"src abs r fade\" style=\"left:${left}px;bottom:62px;width:${width}px\" data-d=\"${d}\">${t}</div>`;")
rep("text: t, font: 'italic 400 600px \"Instrument Serif\"', height: h,", "text: t, font: 'italic 400 600px \"Instrument Serif\"', px: 600, height: h,")
rep("o: { text: '1965', font: 'italic 400 420px \"Instrument Serif\"', width: 15,", "o: { text: '1965', font: 'italic 400 420px \"Instrument Serif\"', px: 420, width: 15,")
rep("scene: { f: 'curve', o: { grid: false }, set: { bright: .3, eye: [0, -1, 18], shiftX: .08, shiftY: -.12, nebula: .3 } },",
    "scene: { f: 'curve', o: { grid: false }, set: { bright: .34, eye: [0, -1, 24], shiftX: .42, shiftY: -.5, nebula: .3 } },")
rep("<div class=\"abs r\" data-s=\"2\" style=\"left:140px;top:880px;width:1500px\"><p class=\"lede\" style=\"color:var(--ink)\">Every instinct",
    "<div class=\"abs r\" data-s=\"2\" style=\"left:140px;top:860px;width:1180px\"><p class=\"lede\" style=\"color:var(--ink)\">Every instinct")
rep("<div class=\"abs r\" data-s=\"1\" style=\"left:140px;top:790px;width:700px\"><div class=\"h3\">Multiplied:",
    "<div class=\"abs r\" data-s=\"1\" style=\"left:140px;top:745px;width:700px\"><div class=\"h3\">Multiplied:")
rep("The wave crosses the line exactly at the zeros.', 1.6, 1120)}", "The wave crosses the line exactly at the zeros.', 1.6, 140, 900)}")
rep("scene: { f: 'brain', o: { s: 2.6 }, m: { stagger: 1.4 }, set: { eye: [0, .6, 15], shiftX: .02, bright: .2, orbit: .08, bloom: 1.0, flicker: .25, noise: .12 } },",
    "scene: { f: 'brain', o: { s: 1.45, offset: [-6.1, -3.1, 0] }, m: { stagger: 1.4 }, set: { eye: [0, 0, 16], bright: .45, bloom: 1.05, flicker: .3, noise: .1 } },")
for a, b in [("shiftX: .36, bright: .42, bloom: 1.0,", "shiftX: .36, bright: .26, bloom: .95,"),
             ("shiftX: .36, bright: .5, bloom: 1.1,", "shiftX: .36, bright: .3, bloom: 1.0,"),
             ("shiftX: .36, bright: .6, bloom: 1.25,", "shiftX: .36, bright: .36, bloom: 1.15,")]:
    rep(a, b)
rep("<div class=\"abs r\" data-s=\"1\" style=\"left:140px;top:880px;width:1100px\"><div class=\"h3\">An intelligence explosion compresses",
    "<div class=\"abs r\" data-s=\"1\" style=\"left:140px;top:868px;width:1100px\"><div class=\"h3\">An intelligence explosion compresses")
rep("<div class=\"r\" data-s=\"1\"><b class=\"mono hl\">262,144</b><span class=\"label\">particles, simulated on your GPU</span></div>",
    "<div class=\"r\" data-s=\"1\"><b class=\"mono hl\" id=\"meta-n\">262,144</b><span class=\"label\">particles, simulated live on your GPU</span></div>")
rep("init(el){ const M = window.META || {};", "enter(el){ if (window.Universe && Universe.N) el.querySelector('#meta-n').textContent = fx.commas(Universe.N); },\n  init(el){ const M = window.META || {};")
open(p, 'w').write(s)
print('ok')
