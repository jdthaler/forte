// Render fortepiano demos, each isolating one physical effect, to examples/fortepiano/*.wav
// Usage: node tools/render-fortepiano.mjs        (then node tools/encode-examples.mjs fortepiano)
//
// Name demos NN-what-you-hear; the landing page plays the first one.

import { INSTRUMENT, DEFAULTS } from '../fortepiano/src/fortepiano-instrument.js';
import { loadEngine } from './engine.mjs';
import { renderEngine, withRoom, saveExample } from './audio-util.mjs';

const FortepianoEngine = await loadEngine(INSTRUMENT);

const FS = 48000, SLUG = 'fortepiano';
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const play = (p, seconds, events) => { const e = new FortepianoEngine(FS); e.setParams(p); return renderEngine(e, seconds, events, FS); };
const chord = (t, keys, vel, len, roll = 0.012) => keys.flatMap((k, i) => [[t + i * roll, 'on', k, vel], [t + len, 'off', k]]);
const line = (t0, dt, keys, vel, len = dt * 0.9) => keys.flatMap((k, i) => (k ? [[t0 + i * dt, 'on', k, vel], [t0 + i * dt + len, 'off', k]] : []));
// Join A/B parts; a 30 ms fade at each part's end hides the cut through the damped tail.
const fade = (x) => { const n = Math.round(0.03 * FS); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / n); return x; };
const cat = (...parts) => [0, 1].map((c) => Float64Array.from(parts.flatMap((p) => [...fade(p[c])])));

// An original phrase in the Classical style: an Alberti bass under a singing line, a cadence.
function phrase(o = {}) {
  const q = 0.32, e = q / 2, ev = [];
  const alberti = [[48, 55, 52, 55], [48, 55, 52, 55], [47, 55, 50, 55], [48, 55, 52, 55], [45, 53, 48, 53], [43, 50, 47, 50], [43, 50, 47, 50], [48, 55, 52, 55]];
  alberti.forEach((b, i) => ev.push(...line(0.1 + i * 4 * e, e, b, 0.45, e * 0.95)));
  const mel = [[0, 76, 2], [2, 74, 1], [3, 72, 1], [4, 72, 2], [6, 71, 1], [7, 74, 1], [8, 76, 1.5], [9.5, 77, 0.5], [10, 79, 1], [11, 76, 1],
    [12, 77, 1], [13, 74, 1], [14, 74, 0.5], [14.5, 76, 0.5], [15, 72, 2]];
  for (const [t, k, d] of mel) ev.push([0.1 + t * q, 'on', k, 0.62], [0.1 + (t + d) * q - 0.02, 'off', k]);
  ev.push(...chord(0.1 + 16 * q, [36, 48, 64, 67, 72], 0.6, 1.4, 0.015));
  return play(P(o), 0.1 + 16 * q + 2.2, ev);
}

const D = [50, 57, 62, 65]; // D minor: notes whose fall shows the board’s thickness well
const demos = [
  ['01-viennese-phrase', () => phrase()],
  ['02-bare-then-through-the-moderator', () => cat(phrase(), phrase({ moderator: true }))],
  ['03-brass-bass-then-iron-bass', () => {
    const bass = [...chord(0.05, [29, 41], 0.7, 1.4, 0.02), ...chord(1.6, [36, 43], 0.7, 1.4, 0.02)];
    return cat(play(P(), 3.4, bass), play(P({ wire: 'iron' }), 3.4, bass));
  }],
  ['04-thin-soundboard-then-thick', () => cat(
    play(P(), 3.5, chord(0.05, D, 0.65, 3.2)),
    play(P({ boardH: 7 }), 3.5, chord(0.05, D, 0.65, 3.2)))],
  ['05-one-string-then-two', () => cat(
    play(P({ stringing: 'one' }), 4, [[0.05, 'on', 67, 0.7], [3.8, 'off', 67]]),
    play(P(), 4, [[0.05, 'on', 67, 0.7], [3.8, 'off', 67]]))],
  ['06-dampers-down-then-knee-lever-up', () => {
    const run = (sus) => play(P({ sympathy: 0.5 }), 3.5, [[0, 'sus', sus], ...chord(0.05, [48, 60, 64, 67], 0.7, 0.35, 0.01), [3.3, 'sus', false]]);
    return cat(run(false), run(true));
  }],
];

const only = process.argv[2];
for (const [name, fn] of demos) if (!only || name.startsWith(only)) saveExample(SLUG, name, await withRoom(fn(), 0.15, FS), FS);
