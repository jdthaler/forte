// Render thirteen strings and strikes playing the same short phrase to examples/ribbon/*.wav, so
// they can be compared by ear without touching the controls.
// Usage: node tools/render-ribbon.mjs [number ...]

import { mkdirSync } from 'node:fs';
import { INSTRUMENT, DEFAULTS } from '../ribbon/src/ribbon-instrument.js';
import { loadEngine } from './engine.mjs';
import { soundboardIR, roomIR } from '../shared/impulses.js';
import { convolve, writeWav, FS_SHIM, webAudioIR } from './audio-util.mjs';

const PianoEngine = await loadEngine(INSTRUMENT);

const FS = 48000;
const SECONDS = 8;

// [time s, key, hammer m/s, duration s]
const PHRASE = [
  [0.0, 48, 2.2, 0.3], [0.32, 55, 2.2, 0.3], [0.64, 60, 2.4, 0.3], [0.96, 64, 2.4, 0.3],
  [1.28, 67, 2.6, 0.3], [1.6, 72, 2.8, 0.3], [1.92, 76, 2.8, 0.3], [2.24, 84, 3.0, 0.5],
  [3.0, 36, 3.2, 3.2], [3.0, 48, 2.6, 3.2], [3.0, 55, 2.4, 3.2], [3.0, 64, 2.4, 3.2], [3.0, 72, 2.2, 3.2],
];

// [what is changed from the concert grand's steel wire, the settings]
const DEMOS = [
  ['Concert grand (steel wire)', {}],
  ['Square bar', { shape: 'square' }],
  ['Triangular bar', { shape: 'triangle' }],
  ['Ribbon, face-on', { shape: 'ribbon', aspect: 12 }],
  ['Ribbon, twisted by an off-centre strike', { shape: 'ribbon', aspect: 12, offset: 0.8 }],
  ['Ribbon, rolled 30° (both bending axes)', { shape: 'ribbon', aspect: 12, roll: 30 }],
  ['Ribbon, edge-on (hard axis)', { shape: 'ribbon', aspect: 12, roll: 90 }],
  ['Thin ribbon 40:1 (torsion ≈ transverse)', { shape: 'ribbon', aspect: 40, offset: 0.6 }],
  ['Triangular (tapered) ribbon', { shape: 'ribbon', aspect: 12, taper: 0.9, offset: 0.4 }],
  ['Carbon-fibre ribbon (soft in shear)', { material: 'carbon', shape: 'ribbon', aspect: 12, offset: 0.6, gauge: 2.2 }],
  ['Nylon strings', { material: 'nylon', gauge: 2.4 }],
  ['Hammer at the middle (odd partials only)', { strikePos: 0.5 }],
  ['Thick, stiff wire (very inharmonic)', { gauge: 2.2 }],
];

function renderDry(P) {
  const eng = new PianoEngine(FS);
  eng.setParams({ ...P }); // the engine builds each key's model from P itself
  const n = SECONDS * FS, L = new Float32Array(n), R = new Float32Array(n);
  const events = [];
  for (const [t, key, v, d] of PHRASE) {
    events.push({ s: Math.round(t * FS), on: true, key, v });
    events.push({ s: Math.round((t + d) * FS), on: false, key });
  }
  events.sort((a, b) => a.s - b.s || a.on - b.on);
  const bl = 64, bL = new Float32Array(bl), bR = new Float32Array(bl);
  let e = 0;
  for (let s = 0; s < n; s += bl) {
    while (e < events.length && events[e].s <= s) {
      const ev = events[e++];
      if (ev.on) eng.noteOn(ev.key, ev.v); else eng.noteOff(ev.key);
    }
    eng.process(bL, bR, bl);
    L.set(bL.subarray(0, Math.min(bl, n - s)), s);
    R.set(bR.subarray(0, Math.min(bl, n - s)), s);
  }
  eng.destroy();
  return [L, R];
}

const shim = FS_SHIM(FS);
const SBN = webAudioIR(soundboardIR(shim), FS), ROOMN = webAudioIR(roomIR(shim), FS); // as the page's ConvolverNodes scale them

function mix([L, R], P) {
  return [L, R].map((x, ch) => {
    const sb = convolve(x, SBN[ch]);
    const bus = new Float64Array(x.length);
    for (let i = 0; i < x.length; i++) bus[i] = (1 - 0.75 * P.soundboard) * x[i] + 1.1 * P.soundboard * sb[i];
    const room = convolve(bus, ROOMN[ch]);
    for (let i = 0; i < x.length; i++) bus[i] = P.volume * (bus[i] + 0.55 * P.room * room[i]);
    return bus;
  });
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
mkdirSync(new URL('../examples/ribbon/', import.meta.url), { recursive: true });
const which = process.argv.slice(2).map(Number);
let gain = null;
DEMOS.forEach(([name, o], i) => {
  if (which.length && !which.includes(i)) return;
  const P = { ...DEFAULTS, ...o };
  const t0 = performance.now();
  const out = mix(renderDry(P), P);
  if (gain === null) { // one gain for every file, set by the first demo, so loudness compares honestly
    let pk = 0;
    for (const ch of out) for (const v of ch) pk = Math.max(pk, Math.abs(v));
    gain = 0.6 / pk;
  }
  const file = `examples/ribbon/${String(i).padStart(2, '0')}-${slug(name)}.wav`;
  writeWav(new URL(`../${file}`, import.meta.url), out, gain, FS);
  console.log(`${file}  (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
});
