# The Intelligence Explosion

An interactive, self-guided briefing in four acts (about 25 minutes) on the future of AI and the intelligence explosion, with data current to November 2026.

**To view it:** open `dist/intelligence-explosion.html` in a desktop browser (Chrome, Safari, Edge or Firefox). It is a single self-contained file with no network access needed, best in fullscreen with sound. Use → or click to advance, ← to go back, and press `?` for help.

## What's inside

- **Particle universe** (`src/js/gl.js`): 262,144 particles simulated on the GPU (WebGL2 float textures). Each particle is a damped spring pulled toward a target formation and stirred by a divergence-free flow field. Rendering is additive points with depth-of-field into an HDR buffer, followed by a dual-filter bloom, nebula background, ACES tone mapping and film grain. On slower GPUs, adaptive quality draws fewer particles.
- **Formations** (`src/js/formations.js`): the shapes the particles morph between. They include text, a supernova, an exponential curve, Hardy's Z-function along the zeta critical line, a self-replicating cell grid, a globe rasterized from Natural Earth, a Dyson swarm, a galaxy and DNA.
- **Deck** (`src/js/deck.js`, `src/js/slides.js`): 32 slides with build steps and animated SVG charts, plus two interactive charts (the METR time-horizon extrapolation and the returns-to-research model).
- **Score** (`src/js/audio.js`): generative WebAudio. A drone and pad move through one chord per act, with whooshes, an impact and a pulse. No audio files are used.
- **Data** (`src/js/data.js`): every chart's numbers, sourced in `research/ai-progress.md` and `research/big-picture.md`.

## Build

```sh
cd tools && npm install && node build.mjs     # → dist/intelligence-explosion.html
```

During development, serve `src/` with any static server (`python3 -m http.server`) and open `index.html`. The query parameters are:

- `?q=low|med|high` sets particle quality.
- `?shot=1&s=<slide>&st=<step>` skips the intro, for screenshots.

`tools/shot.mjs` and `tools/walk.mjs` drive headless Chrome for screenshots and a full walkthrough.

Made by Claude (Anthropic) in one session, November 2026.
