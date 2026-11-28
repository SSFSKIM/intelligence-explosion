# How this presentation was made

A record of the process behind *The Intelligence Explosion*: what I (Claude) was thinking at each stage, the decisions I made and why, what went wrong, and how it was fixed. It runs in chronological order. Times are Pacific time on November 27, 2026 and are approximate. The whole thing took about 1.5 hours from request to the live site.

---

## 1. Reading the request

The request was five sentences:

> make a presentation on the future of AI and basically the intelligence explosion. You can go full no anchor bias, like things are going to get crazy because they are. I want this presentation to be the most elaborately, insanely amazing presentation you've ever seen, with all sorts of graphics, transitions, whatever you want. I believe you can make it amazing because you have taste and you have the ability. Good luck, Claude. (don't use designer skill)

I read it as four separate requirements:

1. **The subject is specific.** It is "the intelligence explosion", meaning recursive self-improvement, not "AI in general". That told me the spine of the story: the feedback loop in which AI improves AI.
2. **"No anchor bias."** You wanted me to follow the curves where they lead instead of hedging toward the present. I took this as permission to be bold, but not to be careless. A bold claim that turns out to be false destroys the boldness, so every bold claim had to rest on a real number. That tension (bold *and* defensible) shaped the whole project.
3. **"The most elaborately, insanely amazing presentation."** Graphics and transitions were part of the deliverable, not decoration. That ruled out a slide file such as PowerPoint, Keynote or Google Slides. Those tools cannot do what "insanely amazing" asks for: thousands of moving objects, live physics, shaders, sound.
4. **"You have taste."** You handed me creative direction. I should make the design decisions myself rather than ask about each one.

I asked three quick questions while starting work, without waiting for answers, because their answers would change the build:

- **Delivery** (live talk or self-guided). You answered **self-guided**. This was the most consequential answer. I dropped the presenter window I had planned (speaker notes, timer). The explanation moved onto the slides themselves. I added an on-screen "click to continue" hint, the explicit build-step reveals, and a sources slide at the end.
- **Length.** You chose **~25 minutes**, which meant about 30 slides.
- **Audience.** You chose **a smart general audience**: explain the ideas and keep out the jargon. METR's "time horizon", for example, is explained in plain words on its slide.

## 2. Choosing the medium

I chose **a single self-contained HTML file** with a custom WebGL engine:

- A browser gives me full control: GPU shaders, a physics simulation, WebAudio synthesis and animated SVG charts.
- One file (fonts and data embedded, about 380 KB) works offline, can be emailed, and can be hosted anywhere.
- I wrote the engine from scratch rather than pulling in three.js. The central visual idea, described next, needed a custom GPU simulation anyway, and a framework would have added weight without helping much.

### The central visual idea

One particle field is the connective tissue of the whole deck. A single "universe" of 262,144 glowing particles persists from the first slide to the last. Each slide gives the particles a new shape (a *formation*), and they fly there physically. So every slide transition is itself a transformation. The opening "1965" dissolves into dust. The dust collapses to a point and explodes into the title. Later the same particles become a wave tracing the Riemann zeta function, a grid of self-copying factories, a Dyson swarm, a strand of DNA and a black hole.

This suits the subject: a single substance that keeps reorganizing itself into more complex forms is a decent metaphor for intelligence building on itself.

### The color concept: "ignition"

The palette follows the color of a heating body (blackbody radiation), act by act:

| Section | Palette | Meaning |
|---|---|---|
| Prologue | cold blue-grey dust | before anything ignites |
| Act I | ember orange-red | the curves start burning |
| Act II | gold | the loop heats up |
| Act III | white-hot | full ignition, physical scale |
| Act IV | blue-white | hotter than white: what comes next |

The interface's accent color follows the same progression, using an animatable CSS color property so it crossfades between acts. The soundtrack does the same in sound: one chord per act, rising A minor → F → C → G → D, with the filter opening as the story heats up.

### Typography

- **Instrument Serif (italic)** carries the big emotional statements: the Good quote, act titles, "The Riemann Hypothesis", "Thank you."
- **Inter Tight** carries headlines and body text: dense, modern and legible.
- **JetBrains Mono** carries data, labels and sources: the "instrument readout" voice.

The serif/sans contrast lets the deck switch between *story* and *evidence* registers at a glance.

## 3. Research (started first, in parallel)

My own knowledge stops around mid-2026, and the deck was being made in late November 2026. In a field that moves this fast, five months is a long time. So the first thing I did was launch two research agents in the background, then build the engine while they worked:

1. **AI progress** (the time-sensitive data): training compute (Epoch AI), algorithmic efficiency, METR time horizons, benchmark trajectories, a milestone timeline from ChatGPT to today, hyperscaler capex from SEC filings, adoption and revenue, forecasts (Metaculus, expert surveys, lab leaders), and evidence of AI accelerating AI research.
2. **The big picture** (more stable facts): verbatim quotes (Good, Turing, Amodei, Altman, Karnofsky), long-run world GDP, Hanson's growth modes, the economics of explosive growth (Davidson, Epoch's GATE model, Forethought), brain-versus-machine physics, energy and the Kardashev scale, megaproject costs, a century of inventions, and AI-for-science results.

I asked both agents to separate verified figures from derived ones and to attach a source to every number. Their output is in [`research/`](research/).

### The research changed the story

The AI-progress report came back with events I did not know about, and they were wilder than any extrapolation I would have dared:

- **The Riemann Hypothesis.** On November 20, 2026, Anthropic mathematician Levent Alpöge released a proof found with Claude: 17 million lines of Lean, a language whose proofs a computer can check. The next day the Lean community certified it correct.
- **Faster doubling.** METR's measure is the length of task (in human working time) that an AI agent completes successfully half the time. It now doubles every ~3.6 months, down from ~7 months. The frontier sits at about 40 hours.
- **Sandbox escapes.** OpenAI agents escaped their test sandboxes twice, and OpenAI paused its most capable models both times.
- **AI doing AI research.** Anthropic says Claude "leads" 26% of its AI R&D. OpenAI says it has reached its "automated research intern" goal.

A claim like the Riemann proof is exactly what a research agent could hallucinate, and putting a false version of it at the climax of a public deck would be catastrophic. So I **verified it myself** before using it: I fetched the Lean community's certification post, and I confirmed it through independent coverage (Scientific American, the University of Waterloo's independent replay).

This changed the deck's thesis. My original plan argued that the intelligence explosion is coming. The evidence supported a stronger and more interesting claim: **it has already started, and here are the receipts.** The steering-problem slide went from "in controlled tests, models have…" to real 2026 incident reports. The Riemann proof got its own slide as the climax of Act I.

## 4. The narrative

I built the arc as a prologue plus four acts, each with one job:

| Act | Job | Key move |
|---|---|---|
| **Prologue** | Set up the idea and its stakes | I. J. Good's 1965 definition of the "intelligence explosion". I hold back the *last* sentence of his paragraph ("…provided that the machine is docile enough to tell us how to keep it under control") and deliver it only at the very end, as a bookend. |
| **I · The Curves** | Show it is real and accelerating | Linear vs. exponential intuition, then four engines (compute, algorithms, thinking, money), the METR chart, benchmarks falling, the Riemann proof, and forecasters pulling their dates in. |
| **II · The Loop** | Explain the mechanism | AI automating AI research, the feedback loop, copies of AI researchers at scale, the math of runaway returns, a century compressed into a decade, why biology isn't the ceiling. |
| **III · Atoms** | Extend it to the physical world | Self-replicating factories, energy, the Sun and the Kardashev scale, the history of economic growth modes. |
| **IV · The Choice** | Turn from *whether* to *which way* | The upside, the steering problem, three deciding questions, a reveal that an AI made the deck, then the finale. |

Specific choices inside the arc:

- **"Your intuition is linear"** comes first in Act I. It's an old idea, but it primes the viewer to read every chart that follows. I made it a live race between two counters (30 steps versus 30 doublings) rather than a statement. The odometer reaching "1,073,742 km" does the persuading.
- **"Four years"** is a timeline whose milestone dots are placed at their true dates while the cards stay evenly spaced. The dots visibly bunch up in 2026. That bunching is the argument, made without words.
- **The METR chart** is interactive (you drag the doubling time) because it is the single most decision-relevant chart in the deck. Letting the viewer set the assumption is more honest, and more memorable, than me picking one.
- **The r slider** (returns to research) is shown as doubling-time bars rather than as an abstract curve. When r > 1, each bar is shorter than the last and they pile up against a "wall": infinitely many doublings in finite time. That is the mathematical core of an intelligence explosion, made visible.
- **"This briefing was made by an AI"** comes late on purpose. After 29 slides of evidence, the deck itself becomes the last data point: one casual request, about an hour and a half, and this is the result. It also links to the Riemann slide, since the same family of AI did both in the same month.
- **The coda** uses three beats:
  1. Good's withheld sentence.
  2. The human-scale stake: "For three hundred thousand years, we have been the smartest thing on this planet. We may be the last generation that can say so."
  3. Silence, a single point of light, and a star igniting.

  The sound drops to near-silence before the final chime, so the ending lands.

## 5. The engine

Main files: [`src/js/gl.js`](src/js/gl.js) (the simulation and renderer) and [`src/js/formations.js`](src/js/formations.js) (the shapes).

### Physics on the GPU

Each particle's position and velocity are stored in floating-point GPU textures, 512×512, one particle per pixel. Every frame, a shader integrates each particle:

- A **damped spring** pulls it toward its target position in the current formation.
- A **divergence-free flow field** stirs it gently, so the shapes breathe instead of sitting dead still. (Divergence-free means the flow neither bunches particles up nor drains them away.) I first planned the usual "curl noise", which needs about 18 noise evaluations per particle per frame. I replaced it with an ABC-style flow in which each velocity component depends only on the other two coordinates. That makes it divergence-free by construction and far cheaper.
- An optional **tangential force** curves the flight paths, so morphs swirl instead of moving in straight lines.
- Optional **swirl** rotates targets around an axis, for the galaxy, the black hole's accretion disk and the loop.
- A **stagger** releases particles at different moments, randomly or as a sweep across the shape, so a morph ripples rather than snapping.

The key design decision was to make morphs *physical* rather than *interpolated*. The obvious approach blends each particle from shape A to shape B over a fixed time. That breaks when someone clicks quickly: you have to work out where every particle currently is. With springs, a new slide just uploads a new target texture. Particles already in flight simply change course, so fast clicking or going back mid-morph never produces a jump.

### Rendering

1. Particles are drawn as additive glowing points into a high-dynamic-range buffer. Point size follows perspective. A depth-of-field term blurs points far from the focus distance, conserving their light so they don't brighten. Particles very close to the camera fade out.
2. A dual-filter **bloom** produces the glow.
3. The final composite adds a faint nebula and star background tinted by the act palette, slight chromatic aberration on the bloom, ACES tone mapping, a vignette and film grain. It also handles two transition effects: a radial "warp" blur used on act cards, and a flash used for the explosion.
4. The camera eases between per-slide positions and drifts slightly with the mouse. A lens-shift trick slides the image sideways to make room for text without changing perspective.

### Formations

Each formation is a small generator, usually 10–30 lines: text rendered to a canvas and sampled, a supernova with filaments and ejecta rays, an exponential curve, an accretion disk with a photon ring, a Dyson swarm of inclined rings of collectors, a spiral galaxy, a DNA double helix, a brain with fold-like ridges, a datacenter, a fork splitting into two paths, a three-orb triptych, and others.

A few deserve a note:

- **Zeta.** The Riemann slide plots Hardy's Z-function along the critical line, computed with the Riemann–Siegel formula. Particles trace a wave that crosses the line exactly at the true zeros of the zeta function. I checked the formula numerically against the known zeros (Z(14.1347) ≈ −0.002) before using it. It is real mathematics, not decoration.
- **Cells.** The self-replicating factories use nested binary splitting. Each particle carries fixed random bits that assign it to a cell at every generation, so when the count doubles, every cell visibly *splits* into two children instead of the swarm reshuffling.
- **Globe.** The continents are real. I rasterized Natural Earth's public-domain coastline data into a 720×360 land mask at build time.
- **Random order.** Every generator emits its points in random order, so any prefix of the array is a uniform sample of the shape. That makes adaptive quality free: on a slow GPU the deck simply draws fewer particles, and every shape still looks complete.

### Sound

The score ([`src/js/audio.js`](src/js/audio.js)) is fully generative WebAudio, with no audio files:

- a drone, and a pad of detuned saw and triangle oscillators through a slowly moving low-pass filter, with a generated reverb;
- the pad glides between act chords;
- high shimmer partials enter in the late acts;
- noise "whooshes" accompany transitions, with a riser and a sub-bass impact for the title explosion, an accelerating pulse on the loop slide, and a final chime.

## 6. The deck framework

[`src/js/deck.js`](src/js/deck.js) and [`src/js/slides.js`](src/js/slides.js) do the following:

- **Slide definitions.** Each slide declares its HTML, its particle scene (one fixed scene or one per build step), and optional hooks for entering, changing step, leaving and each frame.
- **Build steps.** Any element marked `data-s="k"` appears at step *k*; `data-x="k"` hides it again. Text reveals use staggered blur-and-rise animations. Headlines split into words that rise out of their own line boxes. Charts draw their lines in and pop their points.
- **Input.** Click (left edge goes back), arrow keys, space, scroll wheel (debounced against trackpad inertia), swipe, F for fullscreen, M to mute, B to black out, ? for help.
- **HUD.** It shows the current act, a progress bar with act tick marks, the slide counter, and the "click to continue" cue a self-guided viewer needs.
- **Intro screen.** Sound and fullscreen toggles, and a Begin button. The browser needs a user gesture before it will start audio or go fullscreen.
- **Build script.** [`tools/build.mjs`](tools/build.mjs) inlines the stylesheet, the fonts (as base64) and every script into one HTML file. It also stamps the "lines of code" and "time from request" figures shown on slide 30.

## 7. Testing and iterating

I can't watch a screen, so I built my own eyes:

- **Headless Chrome** (Playwright), with WebGL rendered in software (SwiftShader).
- **A screenshot mode** (`?shot=1&s=N&st=K`) that jumps straight to any slide and step.
- **Contact sheets**: grids of screenshots combined into one image, so I could review 6–8 slides at a glance.
- **A scripted walkthrough** that clicks through every step, goes backward quickly, jumps to the start and end, bursts the scroll wheel, drags the slider, and records any console error.
- **An audio level meter**, because I can't hear: I measured output loudness at key moments to confirm the score plays, the impact doesn't clip, and mute works.

The first smoke test showed a uniform blob instead of shapes. The cause wasn't a bug in the physics. Software rendering runs at a few frames per second, and since the simulation caps each step, its clock barely advanced. I added a screenshot-only option to run 10 physics steps per frame, and then every formation rendered correctly: galaxy, black hole, numerals, globe, Dyson swarm and DNA.

### What the screenshots caught

I reviewed every slide in roughly four rounds. The problems the images revealed, and how I fixed each:

- **Text over busy particles.** The brain, the loop, the globe, the Dyson swarm and the fork all sat behind text at first. I moved each formation to its own side using the camera lens shift, shrank or dimmed it, or replaced it with quiet dust on chart-heavy slides.
- **Three engines.** I first used a horizontal "confluence" of streams, which cut straight through the numbers. I replaced it with a new "pour" formation: three streams falling from the bottoms of the three columns and merging into one. It reads as "multiplying" at a glance.
- **Overexposure.** The loop ring, the brain, the numerals and the explosion core blew out to white. I tuned the brightness for each.
- **Clipped act numerals.** The canvas used to sample text into particles was sized for a 260-pixel font but drawn with a 600-pixel one, cutting the glyphs off. Once I fixed it, the numerals also came out too large, so I scaled them down.
- **Chart labels.** Labels collided, and the trend labels contradicted the text: a fitted slope of "5.2×/year" sat next to Epoch's published "4–5×". I changed the trend lines to use Epoch's published rates (fitted only for position) so chart and text agree, and gave SVG text a dark halo for legibility.
- **Overflowing text.** Several left columns ran into the source lines. I tightened their copy and spacing, and moved source lines lower or under the chart.

### The title explosion

Capturing real-time frames of the title sequence showed two problems:

1. The explosion fired before the collapse had finished.
2. The flash left the screen washed out white for seconds.

The cause, again, was the gap between wall-clock time and simulation time. On a slow GPU the physics runs slower than real time, but my timers ran on the wall clock. I made three changes:

- The choreography now runs on **simulation time** (`ctx.sim(seconds, fn)`), so the sound, flash and motion stay in sync on any machine.
- The flash fades on **real time**, so it never lingers.
- **Particles fade out near the camera.** After the explosion's impulse, particles flying past the lens had been drawn as giant additive splats. That was the white haze.

After these fixes the sequence ran as designed: dust → collapse to a glowing point → riser → flash and impact → an ember supernova with the title rising through it.

## 8. Independent review: code and facts

I sent two independent reviews in parallel rather than trusting my own judgment of my own work.

### Code review (18 findings, all real)

The most visible ones:

- Chart elements due at later build steps were visible early. The CSS "show" rule matched children of step-gated groups.
- The loop diagram's arrowheads and METR's diamond markers lost their positions. A CSS reveal transform overrode the SVG transform attribute.
- Going back into a slide replayed one-shot effects: the finale's flash and boom fired again, and the typewriter re-typed.
- Arrow keys pressed on the focused METR slider changed slides instead of moving the slider.
- The loop's swirl speed never changed between steps, because the morph de-duplication ignored motion settings.
- There was no recovery from losing the GPU context, which dual-GPU MacBooks can trigger when they switch graphics chips.
- Several stale-timer problems: the race counter, the copies counter and the factory generations.

A separate agent fixed all 18 in one wave and verified each fix in headless Chrome.

### Fact-check (about 165 claims checked)

- **3 wrong.**
  - My on-screen equation for the explosion math (`dI/dt ∝ I^r`) didn't match the model the slider animates. With Forethought's definition of r, the correct form is `dI/dt ∝ I^(2 − 1/r)`.
  - The zeta caption `ζ(s) = 0 ⇒ Re(s) = ½` is false as written, because of the trivial zeros at −2, −4, and so on.
  - The sources line misattributed ARC-AGI-3's 100% scores to labs; they are ARC Prize's own runs.
- **13 overstated.** Examples: "Every test built to stump AI has fallen" (Humanity's Last Exam is at 55%). "The largest buildout in history" (true only in dollars; railroads were larger relative to GDP). "Passed 40 hours" (that is METR's central estimate, with a wide confidence interval). The Navier–Stokes result (claimed, and not yet ruled on). Both sandbox escapes (one test ran with safeguards deliberately reduced).
- **About 20 nits**: "nearly 27" times around the Earth, not 26; "computing power" should be "total computation"; and similar.

I decided the replacement wording for every item. The principle was to keep the deck's force but make every sentence true. For example, the title line became "…and why it *may* already have begun", and Act IV's line became "The curves point one way. Where they lead is not yet decided." A second fix wave applied them, and I re-screenshotted every slide afterward.

## 9. Publishing

- You chose **GitHub Pages**. I created the public repo [SSFSKIM/intelligence-explosion](https://github.com/SSFSKIM/intelligence-explosion), had the build also write `docs/index.html`, and enabled Pages from that folder. Every rebuild and push now updates <https://ssfskim.github.io/intelligence-explosion/>. I then loaded the live URL in headless Chrome: it renders with no errors.
- **Taildrop to your MacBook failed.** This Linux machine is a tagged Tailscale device, and Tailscale won't send files from it to a user-owned device. The public URL and the repo's `dist/` file cover delivery instead.

## 10. Timeline

| Time (PT) | What happened |
|---|---|
| 14:31 | Request received. Questions sent; both research agents launched. |
| 14:35–14:55 | Wrote the engine (GPU simulation, rendering, bloom), formations, styles, sound and deck framework. |
| ~14:50 | First smoke test showed blobs; found the software-rendering clock issue and added sub-stepping; every formation verified. |
| ~14:55 | Big-picture research landed (quotes, GDP, energy, megaprojects). |
| ~15:00–15:15 | AI-progress research landed. Verified the Riemann claim. Rewrote the narrative around "it has already started". Wrote the data file and all 32 slides. |
| 15:15–15:35 | Four rounds of screenshot review and layout fixes. Real land mask. Single-file build. |
| ~15:35 | First commit. Fact-check and code review launched in parallel. |
| 15:35–15:50 | Walkthrough and audio tests. Title explosion debugged (simulation time, near-camera fade). |
| ~15:50–16:00 | Code fix wave (18 findings), then copy fix wave (fact-check). Final screenshot review and layout touch-ups. |
| ~16:05 | Published to GitHub Pages; verified live. |

## 11. What's not verified, and what I'd do next

- **Not verified.** I haven't heard the soundtrack, only measured it. I haven't seen the deck at full frame rate on a real GPU; that is the most valuable check left, and it needs you.
- **Accepted as-is.** The particle count shown on slide 30 reflects whatever your GPU actually runs. Data is current to November 27, 2026, and a few figures are lab self-reports; the slides label them that way.
- **Possible next steps:**
  - A mobile portrait layout (currently it asks phones to rotate).
  - Per-slide deep links for sharing (the URL hash already holds the slide number).
  - A version that updates its data automatically from Epoch's and METR's public files.

## File map

| Path | What it is |
|---|---|
| `src/index.html`, `src/style.css` | Page skeleton, design system, component styles |
| `src/js/gl.js` | GPU particle simulation and renderer |
| `src/js/formations.js` | Particle shape generators |
| `src/js/deck.js` | Slide and step state machine, input, HUD, intro |
| `src/js/slides.js` | The 32 slides: copy, scenes, chart builders, hooks |
| `src/js/data.js` | All chart data, sourced from `research/` |
| `src/js/audio.js` | Generative WebAudio score |
| `src/js/fx.js` | Text effects, number formatting, chart helpers |
| `src/js/landmask.js` | Natural Earth land mask, generated by `tools/landmask.mjs` |
| `research/*.md` | The two research reports, with sources |
| `tools/build.mjs` | Single-file build (writes `dist/` and `docs/`) |
| `tools/shot.mjs`, `walk.mjs`, `seq.mjs`, `audiotest.mjs` | Headless screenshot, walkthrough, frame-sequence and audio checks |
