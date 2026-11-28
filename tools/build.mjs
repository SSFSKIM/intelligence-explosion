// Inline the deck into one self-contained HTML file: styles, fonts (as data URIs) and scripts.
// usage: node build.mjs [--start ISO-timestamp]   → dist/intelligence-explosion.html
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'src'), DIST = join(root, 'dist');
const args = process.argv.slice(2); const start = args.includes('--start') ? new Date(args[args.indexOf('--start') + 1]) : null;
const read = p => readFileSync(join(SRC, p), 'utf8');

let html = read('index.html');
let css = read('style.css').replace(/url\((fonts\/[^)]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(join(SRC, f)).toString('base64')})`);

// stats for the "made by an AI" slide: hand-written source only (not the generated land mask)
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const counted = ['index.html', 'style.css', ...scripts.filter(s => !s.includes('landmask'))];
const loc = counted.reduce((n, f) => n + read(f).split('\n').filter(l => l.trim()).length, 0);
let hours = '';
if (start) { const h = (Date.now() - start.getTime())/3.6e6; hours = h < 1.5 ? `${Math.round(h*60)} min` : `${(Math.round(h*2)/2).toString().replace(/\.0$/, '')} hours`; }
const meta = `window.META = ${JSON.stringify({ loc, hours, built: new Date().toISOString() })};`;

html = html.replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}\n</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, f, i) => {
  const js = read(f).replace(/<\/script/gi, '<\\/script');
  return (f.includes('slides') ? `<script>${meta}</script>\n` : '') + `<script>\n${js}\n</script>`;
});
mkdirSync(DIST, { recursive: true });
const out = join(DIST, 'intelligence-explosion.html');
writeFileSync(out, html);
// GitHub Pages serves docs/ as the site root
mkdirSync(join(root, 'docs'), { recursive: true });
writeFileSync(join(root, 'docs', 'index.html'), html);
console.log(`built ${out} — ${(html.length/1024).toFixed(0)} KB, ${loc} lines of hand-written source${hours ? ', ' + hours : ''}`);
