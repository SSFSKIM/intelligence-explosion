import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-gl=angle'] });
const p = await b.newPage();
await p.setContent('<canvas id=c></canvas>');
const r = await p.evaluate(() => { const gl = document.getElementById('c').getContext('webgl2'); if(!gl) return 'no webgl2'; return { cbf: !!gl.getExtension('EXT_color_buffer_float'), fb: !!gl.getExtension('EXT_float_blend'), renderer: gl.getParameter(gl.RENDERER), maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE) }; });
console.log(r); await b.close();
