// Render Steam Calliope demos, each isolating one physical effect, to examples/calliope/*.wav
// Usage: node tools/render-calliope.mjs        (then node tools/encode-examples.mjs calliope)
//
// Name demos NN-what-you-hear; the landing page plays the first one.

import { INSTRUMENT, DEFAULTS } from '../calliope/src/calliope-instrument.js';
import { loadEngine } from './engine.mjs';
import { renderEngine, withRoom, saveExample } from './audio-util.mjs';

const FS = 48000, SLUG = 'calliope';
const CalliopeEngine = await loadEngine(INSTRUMENT);
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const play = (p, seconds, events) => { const e = new CalliopeEngine(FS); e.setParams(p); const out = renderEngine(e, seconds, events, FS); e.destroy(); return out; };
const note = (t, k, vel, len) => [[t, 'on', k, vel], [t + len, 'off', k]];
const chord = (t, keys, len, vel = 0.7) => keys.flatMap((k) => note(t, k, vel, len));
const cat = (...parts) => [0, 1].map((c) => Float64Array.from(parts.flatMap((p) => [...p[c]])));
// a melody: [[start, key, length]…]
const line = (notes, vel = 0.7, t0 = 0) => notes.flatMap(([t, k, l]) => note(t0 + t, k, vel, l));
// a knob moved from a to b between t0 and t1 (params events every 20 ms)
const sweep = (base, id, t0, t1, a, b) => {
  const ev = [];
  for (let t = t0; t <= t1 + 1e-9; t += 0.02) ev.push([t, 'params', { ...base, [id]: a + (b - a) * ((t - t0) / (t1 - t0)) }]);
  return ev;
};

// A waltz of our own in C: a tune over oom-pah-pah chords, as a riverboat's calliope plays.
function waltz(p = P()) {
  const b = 0.36; // a beat
  const tune = [
    [0, 79, 2], [2, 76, 1], [3, 77, 2], [5, 74, 1], [6, 76, 3], [9, 72, 3],
    [12, 74, 2], [14, 77, 1], [15, 76, 2], [17, 74, 1], [18, 72, 5],
  ].map(([t, k, l]) => [0.2 + t * b, k, l * b - 0.05]);
  const bars = [[60, [64, 67]], [65, [69, 72]], [60, [64, 67]], [60, [64, 67]], [67, [71, 74]], [67, [71, 77]], [60, [64, 67]], [60, [64, 67]]];
  const pah = bars.flatMap(([root, up], i) => [[0.2 + 3 * i * b, root, b - 0.05], ...[1, 2].flatMap((j) => up.map((k) => [0.2 + (3 * i + j) * b, k, b - 0.08]))]);
  return play(p, 0.2 + 24 * b + 1, [...line(tune), ...line(pah, 0.6)]);
}

const demos = [
  ['01-a-riverboat-waltz-on-warm-whistles', () => waltz()],
  // just steamed up: every bell cold, so each long note starts three semitones flat and climbs as the
  // steam warms its copper; the second time round the same notes start nearer pitch
  ['02-cold-whistles-climb-to-pitch-as-they-warm', () => {
    const notes = [[0.1, 72, 2.6], [2.9, 76, 2.6], [5.7, 79, 2.6], [8.5, 72, 1.2], [9.9, 76, 1.2], [11.3, 79, 1.6]];
    return play(P({ start: 'cold' }), 13.6, line(notes));
  }],
  // a small boiler taken straight: a held bass chord draws more steam than the fire makes, so the
  // pressure runs down and every whistle softens and flattens; then the fire builds it back
  ['03-a-small-boiler-sags-under-a-held-chord', () => play(P({ boiler: 275790, water: 40, steaming: 0.15 }), 9, [...note(0.1, 72, 0.7, 1.4), ...chord(1.6, [60, 64, 67, 72], 4.4), ...note(6.6, 72, 0.7, 2)])],
  // a held chord with the pressure pedal pushed down and let up: the reducing valve opens towards the
  // boiler's 100 psi, louder and a little sharper
  ['04-the-pressure-pedal-down-and-up', () => {
    const base = P();
    return play(base, 7, [...chord(0.1, [67, 72, 76], 6.4), ...sweep(base, 'raise', 1.5, 2.5, 0, 1), ...sweep(base, 'raise', 4, 5, 1, 0)]);
  }],
  // the same phrase with slow valves (each note swells in from flat and droops as it shuts), then
  // quick ones, then quick ones open only a quarter of the way (quilled: softer and flatter)
  ['05-slow-valves-quick-ones-then-quilled', () => {
    const notes = line([[0.05, 67, 0.6], [0.75, 72, 0.6], [1.45, 76, 0.6], [2.15, 79, 0.9]], 0.7);
    return cat(play(P({ open: 150, close: 120 }), 3.4, notes), play(P(), 3.4, notes), play(P({ travel: 0.25 }), 3.4, notes));
  }],
  // the waltz on the deck, then across the river a mile off: the air has taken the top off
  ['06-on-the-deck-then-a-mile-off-across-the-river', () => cat(waltz(), waltz(P({ listen: 'river' })))],
];

for (const [name, fn] of demos) saveExample(SLUG, name, await withRoom(fn(), 0.5, FS), FS);
