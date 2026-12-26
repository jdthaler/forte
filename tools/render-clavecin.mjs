// Render Clavecin électrique demos, each isolating one physical effect, to examples/clavecin/*.wav
// Usage: node tools/render-clavecin.mjs        (then node tools/encode-examples.mjs clavecin)
//
// Name demos NN-what-you-hear; the landing page plays the first one.

import { INSTRUMENT, DEFAULTS } from '../clavecin/src/clavecin-instrument.js';
import { loadEngine } from './engine.mjs';
import { renderEngine, withRoom, saveExample } from './audio-util.mjs';

const FS = 48000, SLUG = 'clavecin', LIGNE = 0.0022558;
const ClavecinEngine = await loadEngine(INSTRUMENT);
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const play = (p, seconds, events) => { const e = new ClavecinEngine(FS); e.setParams(p); const out = renderEngine(e, seconds, events, FS); e.destroy(); return out; };
const note = (t, k, vel, len) => [[t, 'on', k, vel], [t + len, 'off', k]];
const chord = (t, keys, len, vel = 0.7) => keys.flatMap((k) => note(t, k, vel, len));
const cat = (...parts) => [0, 1].map((c) => Float64Array.from(parts.flatMap((p) => [...p[c]])));
// a melody: [[start, key, length]…]
const line = (notes, vel = 0.7, t0 = 0) => notes.flatMap(([t, k, l]) => note(t0 + t, k, vel, l));

// A slow air of our own in G, each note held long enough for its tremolo to speak, over held fifths.
function air(p = P()) {
  const b = 0.55;
  const tune = [[0, 79, 2], [2, 81, 1], [3, 83, 2], [5, 81, 1], [6, 79, 3], [9, 76, 3], [12, 78, 2], [14, 79, 1], [15, 81, 2], [17, 78, 1], [18, 79, 5]]
    .map(([t, k, l]) => [0.2 + t * b, k, l * b - 0.06]);
  const bass = [[0, 74, 6], [6, 72, 6], [12, 74, 6], [18, 74, 5]].map(([t, k, l]) => [0.2 + t * b, k, l * b - 0.08]);
  return play(p, 0.2 + 23 * b + 1.2, [...line(tune), ...line(bass, 0.6)]);
}

const demos = [
  ['01-an-air-on-electric-bells', () => air()],
  // one pair held: the clapper shuttles about eleven times a second at c³, both bells sounding a few cents
  // apart; then the same with them in perfect unison
  ['02-one-pair-its-tremolo-then-in-unison', () => cat(play(P({ unison: 12 }), 4, note(0.1, 84, 0.7, 3.4)), play(P({ unison: 0 }), 4, note(0.1, 84, 0.7, 3.4)))],
  // the globe stopped: a chord held runs the conductor down, the strokes slowing and softening
  ['03-the-globe-stopped-a-chord-runs-the-charge-down', () => play(P({ globe: 0 }), 14, chord(0.1, [72, 76, 79, 84, 88, 91], 13))],
  // the same note on a low charge, at the default, and charged high: quicker, harder strokes and
  // louder sparks
  ['04-low-charge-default-then-charged-high', () => cat(...[7500, 14000, 17500].map((limit) => play(P({ limit }), 3.2, note(0.1, 84, 0.7, 2.8))))],
  // close-hung clappers on a low charge, then wide gaps: a quick tremolo, then a slow one
  ['05-close-hung-clappers-then-wide-gaps', () => cat(play(P({ gap: 1.5 * LIGNE, limit: 9000 }), 3.6, note(0.1, 84, 0.7, 3.2)), play(P({ gap: 5 * LIGNE }), 3.6, note(0.1, 84, 0.7, 3.2)))],
  // the bells alone, then the sparks loud: the crack at the lever as each key goes down, and the
  // smaller ones at every stroke
  ['06-silent-sparks-then-loud-ones', () => { const n = line([[0.1, 79, 1.2], [1.5, 84, 1.2], [2.9, 88, 1.6]]); return cat(play(P({ crack: 0 }), 4.8, n), play(P({ crack: 0.003 }), 4.8, n)); }],
];

for (const [name, fn] of demos) saveExample(SLUG, name, await withRoom(fn(), 0.3, FS), FS);
