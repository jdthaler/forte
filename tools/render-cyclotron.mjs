// Render Vortex Cyclotron demos, each isolating one physical effect, to examples/cyclotron/*.wav
// Usage: node tools/render-cyclotron.mjs        (then node tools/encode-examples.mjs cyclotron)
//
// Name demos NN-what-you-hear; the landing page plays the first one.

import { INSTRUMENT, DEFAULTS, PRESETS } from '../cyclotron/src/cyclotron-instrument.js';
import { loadEngine } from './engine.mjs';
import { renderEngine, withRoom, saveExample } from './audio-util.mjs';

const CyclotronEngine = await loadEngine(INSTRUMENT);

const FS = 48000, SLUG = 'cyclotron';
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const preset = (name, o = {}) => P({ ...PRESETS.find((p) => p.name.startsWith(name)).p, ...o });
const play = (P, seconds, events) => { const e = new CyclotronEngine(FS); e.setParams(P); return renderEngine(e, seconds, events, FS); };
const notes = (t0, dt, keys, vel, len = dt) => keys.flatMap((k, i) => [[t0 + i * dt, 'on', k, vel], [t0 + i * dt + len, 'off', k]]);
const chords = (t0, dt, list, vel, len = dt) => list.flatMap((keys, i) => keys.flatMap((k) => [[t0 + i * dt, 'on', k, vel], [t0 + i * dt + len, 'off', k]]));
const cat = (...parts) => [0, 1].map((c) => Float64Array.from(parts.flatMap((p) => [...p[c]])));
const press = (t, key, value) => [t, 'handle', { type: 'pressure', key, value }];

const demos = [
  // slow chords: every one starts mellow and opens as its bunches wind up and climb
  ['01-chords-that-open-as-they-wind-up', () => play(preset('Slow strings', { climb: 1.5 }), 13,
    chords(0.1, 3, [[45, 52, 60, 64], [41, 53, 57, 64], [48, 55, 60, 67], [43, 50, 59, 62, 67]], 0.6, 2.9))],
  // the same note without its charge, then with it
  ['02-without-its-charge-then-with-it', () => cat(play(preset('No charge'), 3, notes(0.1, 2.6, [57], 0.7)), play(P(), 3, notes(0.1, 2.6, [57], 0.7)))],
  // soft to hard: the harder, the sooner it opens
  ['03-soft-to-hard-the-sooner-it-opens', () => play(P(), 7.4, [0.25, 0.5, 1].flatMap((v, i) => notes(0.1 + 2.4 * i, 2.2, [52], v)))],
  // a sharp-edged oval turns for as long as the key is down
  ['04-a-sharp-oval-keeps-turning', () => play(preset('A sharp oval'), 7, chords(0.1, 6.4, [[41, 48, 57]], 0.8))],
  // a long thin bunch breaks into beads, which merge
  ['05-a-thin-bunch-breaks-into-beads', () => play(preset('Beads'), 8, notes(0.1, 2.6, [45, 52, 48], 0.6, 2.4))],
  // a quick climb: a horn's attack
  ['06-opening-brass', () => play(preset('Opening brass'), 6, [...notes(0.1, 0.45, [55, 60, 64], 0.75, 0.4),
    ...chords(1.45, 1.5, [[48, 55, 64, 67], [41, 57, 60, 65]], 0.8, 1.4), ...chords(4.45, 1.3, [[43, 55, 59, 62, 67]], 0.9)])],
  // leaning on held keys adds beam
  ['07-leaning-on-a-chord-adds-beam', () => play(P({ current: 0.1, length: 0.06 }), 6, [[0.1, 'on', 48, 0.4], [0.1, 'on', 55, 0.4], [0.1, 'on', 64, 0.4],
    ...[48, 55, 64].flatMap((k) => Array.from({ length: 20 }, (_, i) => press(1.5 + i * 0.1, k, (i + 1) / 20))),
      [5.3, 'off', 48], [5.3, 'off', 55], [5.3, 'off', 64]])],
];

for (const [name, fn] of demos) saveExample(SLUG, name, await withRoom(fn(), 0.2, FS), FS);
