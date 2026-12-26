// make-textures.mjs — the materials the themes (shared/themes/) are made of, drawn once as small
// pictures: walnut, verdigris, cast iron, crinkle paint, enamel and paper, each from fractal
// noise lit from above (SVG's feTurbulence and feDiffuseLighting), each tiling without a seam.
// Drawn live by the browser they cost a phone too much, so the pages load these instead.
// The starfield is an SVG of circles, light enough to be drawn as it is.
//
// Usage: node tools/make-textures.mjs            write shared/themes/textures/
// Needs Playwright and its Chromium (tools/check-pages.mjs says how).

import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

async function playwright() {
  try { return await import('playwright'); } catch { /* not local: try the global install */ }
  const g = execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim();
  return import(join(g, 'playwright', 'index.mjs'));
}
const { chromium } = await playwright();

const OUT = new URL('../shared/themes/textures/', import.meta.url);
const svg = (w, h, filter) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><filter id="f" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">${filter}</filter><rect width="${w}" height="${h}" filter="url(#f)"/></svg>`;
// noise whose grey is stretched about its middle, then given a colour ramp (r, g, b: tables of 0…1)
const ramp = ({ freq, octaves, seed, gain, lift, r, g, b }) =>
  `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="${seed}" stitchTiles="stitch"/>
   <feColorMatrix values="${`${gain} 0 0 0 ${lift} `.repeat(3)}0 0 0 0 1"/>
   <feComponentTransfer><feFuncR type="table" tableValues="${r}"/><feFuncG type="table" tableValues="${g}"/><feFuncB type="table" tableValues="${b}"/></feComponentTransfer>`;
// a rough surface lit from the upper left
const relief = ({ type = 'fractalNoise', freq, octaves, seed, depth, light, azimuth, elevation }) =>
  `<feTurbulence type="${type}" baseFrequency="${freq}" numOctaves="${octaves}" seed="${seed}" stitchTiles="stitch" result="n"/>
   <feDiffuseLighting in="n" surfaceScale="${depth}" lighting-color="#fff" diffuseConstant="${light}"><feDistantLight azimuth="${azimuth}" elevation="${elevation}"/></feDiffuseLighting>`;

const cast = { w: 260, h: 260, filter: relief({ freq: '.32', octaves: 3, seed: 4, depth: 1.5, light: 1.05, azimuth: 235, elevation: 58 }) };
// each picture's layers, drawn one over another: an SVG (tiled over the picture) or a plain colour,
// `blend` a canvas composite operation. scale: its pixels to a CSS pixel; q: the WebP's quality
const TEXTURES = {
  walnut: { w: 1440, h: 420, scale: 1.5, q: 0.72, layers: [{ w: 1440, h: 420, filter: ramp({ freq: '.0022 .075', octaves: 6, seed: 23, gain: 1.35, lift: -0.18, r: '.21 .28 .345 .40 .46', g: '.115 .16 .20 .235 .275', b: '.06 .085 .108 .13 .155' }) }] },
  verdigris: { w: 1040, h: 520, scale: 1.25, q: 0.66, layers: [
    { w: 1040, h: 520, filter: ramp({ freq: '.011 .02', octaves: 8, seed: 31, gain: 1.5, lift: -0.25, r: '.33 .27 .21 .20 .25 .34', g: '.24 .27 .29 .33 .40 .48', b: '.17 .23 .26 .30 .37 .44' }) },
    { ...cast, blend: 'soft-light' }, { colour: 'rgb(12 20 18 / 0.42)' }] },
  iron: { w: 260, h: 260, scale: 1.5, q: 0.7, layers: [cast, { colour: 'rgb(44 42 40 / 0.82)' }] },
  crinkle: { w: 260, h: 260, scale: 1.5, q: 0.7, layers: [{ colour: '#141416' }, { w: 260, h: 260, alpha: 0.5, filter: relief({ type: 'turbulence', freq: '.22', octaves: 3, seed: 4, depth: 1.1, light: 0.95, azimuth: 250, elevation: 52 }) }, { colour: 'rgb(17 17 19 / 0.82)' }] },
  enamel: { w: 220, h: 220, scale: 1.5, q: 0.7, layers: [{ w: 220, h: 220, filter: relief({ freq: '.55', octaves: 2, seed: 7, depth: 0.7, light: 1.05, azimuth: 235, elevation: 60 }) }, { colour: 'rgb(160 173 175 / 0.86)' }] },
  paper: { w: 600, h: 600, scale: 1, q: 0.7, layers: [{ colour: '#efe5cd' },
    { w: 600, h: 600, filter: `<feTurbulence type="fractalNoise" baseFrequency=".02 .034" numOctaves="7" seed="11" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .42 0 0 0 0 .29 0 0 0 0 .12 .09 .05 0 0 -.045"/>` }] },
};

function stars() {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let out = '';
  for (let i = 0; i < 340; i++) {
    const m = r(), size = (m > 0.985 ? 1.5 : m > 0.9 ? 0.95 : 0.55) * (0.8 + r() * 0.4);
    out += `<circle cx="${(r() * 1440).toFixed(0)}" cy="${(r() * 900).toFixed(0)}" r="${size.toFixed(2)}" fill="#${['fff', 'dfe6ff', 'fed', 'cfd8ff'][i % 4]}" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="900">${out}</svg>\n`;
}

mkdirSync(OUT, { recursive: true });
writeFileSync(new URL('stars.svg', OUT), stars());
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, t] of Object.entries(TEXTURES)) {
  const layers = t.layers.map((l) => (l.filter ? { ...l, src: `data:image/svg+xml,${encodeURIComponent(svg(l.w, l.h, l.filter))}` } : l));
  const url = await page.evaluate(async ({ w, h, scale, q, layers }) => {
    const c = Object.assign(document.createElement('canvas'), { width: w * scale, height: h * scale }), g = c.getContext('2d');
    g.scale(scale, scale);
    for (const l of layers) {
      g.globalCompositeOperation = l.blend ?? 'source-over'; g.globalAlpha = l.alpha ?? 1;
      if (l.colour) { g.fillStyle = l.colour; g.fillRect(0, 0, w, h); continue; }
      const img = new Image(); img.src = l.src; await img.decode();
      for (let y = 0; y < h; y += l.h) for (let x = 0; x < w; x += l.w) g.drawImage(img, x, y, l.w, l.h);
    }
    return c.toDataURL('image/webp', q);
  }, { ...t, layers });
  const bytes = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
  writeFileSync(new URL(`${name}.webp`, OUT), bytes);
  console.log(`  ${name}.webp  ${(bytes.length / 1024).toFixed(0)} kB`);
}
await browser.close();
