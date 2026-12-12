// Render 2d CFTs demos, each isolating one physical effect, to examples/2dcft/*.wav
// Usage: node tools/render-2dcft.mjs        (then node tools/encode-examples.mjs 2dcft)
//
// Named NN-what-you-hear; the landing page plays the first one.

import { INSTRUMENT, DEFAULTS, PRESETS } from '../2dcft/src/2dcft-instrument.js';
import { loadEngine } from './engine.mjs';
import { Player } from './headless.mjs';
import { withRoom, saveExample } from './audio-util.mjs';

const Engine = await loadEngine(INSTRUMENT);

const FS = 48000, SLUG = '2dcft';
const preset = (name, o = {}) => ({ ...DEFAULTS, ...PRESETS.find((p) => p.name.startsWith(name)).p, ...o });
const play = (P, seconds, events) => new Player(INSTRUMENT, Engine, FS, P).render(seconds, events);
const notes = (t0, dt, keys, vel, len = dt) => keys.flatMap((k, i) => [[t0 + i * dt, 'on', k, vel], [t0 + i * dt + len, 'off', k]]);
const cat = (...parts) => [0, 1].map((c) => Float64Array.from(parts.flatMap((p) => [...p[c]])));
// a knob turned smoothly from a to b over [t0, t1] (log when both are positive), every 20 ms
const sweep = (id, a, b, t0, t1, log = a > 0 && b > 0) => {
  const n = Math.round((t1 - t0) / 0.02);
  return Array.from({ length: n + 1 }, (_, i) => [t0 + (i / n) * (t1 - t0), 'param', id, log ? a * (b / a) ** (i / n) : a + ((b - a) * i) / n]);
};

const demos = [
  // the golden radius, a bell: a phrase, struck at the computer keys' default
  ['01-the-golden-radius-a-bell', () => play(preset('Golden'), 7, notes(0.1, 0.45, [60, 64, 67, 72, 67, 64, 60], 0.7, 0.4).concat([[3.4, 'on', 48, 0.8], [3.4, 'on', 55, 0.7], [3.4, 'on', 60, 0.7], [6.5, 'off', 48], [6.5, 'off', 55], [6.5, 'off', 60]]))],
  // one key, harder each time: a plain note, then heavier states join and it brightens and melts
  ['02-harder-strikes-heat-the-ring', () => play(preset('Golden', { cooling: 2 }), 10, [0.15, 0.3, 0.5, 0.7, 1].flatMap((v, i) => [[0.1 + 2 * i, 'on', 57, v], [1.9 + 2 * i, 'off', 57]]))],
  // one hard strike held as the ring cools: the overtones die first and the note ends on its lightest line
  ['03-cooling-the-overtones-die-first', () => play(preset('Golden', { energy: 12, cooling: 2.5 }), 9, [[0.1, 'on', 52, 1], [8.5, 'off', 52]])],
  // a held, heated note as the radius moves from the self-dual point out to R = 6 and back: the
  // rotor ladder stays, the oscillation and winding lines climb away
  ['04-moving-the-radius', () => play(preset('Golden', { radius: 1, press: 3, cooling: 4 }), 12, [[0.1, 'on', 45, 0.8], [0.15, 'pressure', 1, 45], ...sweep('radius', 1, 6, 1, 6), ...sweep('radius', 6, 1, 6.5, 11), [11.6, 'off', 45]])],
  // the same chord on the circle's special points and the orbifold's, then the three solids
  ['05-the-catalog-chord-by-chord', () => cat(...['Golden', 'Self-dual', 'Dirac', 'Ising²', 'Four-state', 'Tetrahedral', 'Octahedral', 'Icosahedral'].map((name) =>
    play(preset(name), 2.6, [[0.05, 'on', 48, 0.6], [0.05, 'on', 55, 0.6], [0.05, 'on', 64, 0.6], [1.9, 'off', 48], [1.9, 'off', 55], [1.9, 'off', 64]])))],
  // the pickups apart and the ring turning one way, then the other: the spinning lines move
  // between the ears, the spinless ones stay in the middle
  ['06-pickups-apart-the-ring-turning', () => play(preset('Golden', { pickups: 90, press: 4, cooling: 4 }), 12, [[0.1, 'on', 45, 0.9], [0.15, 'pressure', 1, 45], ...sweep('rotation', 0, 0.7, 1, 4, false), ...sweep('rotation', 0.7, -0.7, 5, 9, false), ...sweep('rotation', -0.7, 0, 9.5, 11, false), [11.6, 'off', 45]])],
  // the same phrase struck with T + T̄ (a missing fundamental), the lightest operator at R = 1 (odd
  // harmonics) and the twist field of two Ising models (its note, 9 and 17 × above)
  ['07-striking-with-an-operator', () => cat(...['Energy density on the vacuum', 'Lightest operator at R = 1', 'Twist field'].map((name) =>
    play(preset(name), 3.4, notes(0.05, 0.4, [57, 60, 64], 0.7, 0.35).concat([[1.25, 'on', 45, 0.75], [3, 'off', 45]]))))],
  // the lightest operator struck into a circle at R = 3, warmer each time: the rotor's odd harmonics fill in
  ['08-a-warm-rotor-probed', () => play(preset('A hot rotor', { ringTemp: 0 }), 9, [0, 1, 2, 3.5].flatMap((kT, i) => [[2 * i, 'param', 'ringTemp', kT], [0.1 + 2 * i, 'on', 50, 0.75], [1.9 + 2 * i, 'off', 50]]))],
  // T + T̄ on the icosahedral theory's ring, warmer each time: the note itself comes in
  ['09-energy-density-in-a-warm-ring', () => play(preset('Energy density on a warm ring', { theory: 'isolated', isolated: 'icosahedral', ringTemp: 0 }), 9, [0, 0.4, 1, 2].flatMap((kT, i) => [[2 * i, 'param', 'ringTemp', kT], [0.1 + 2 * i, 'on', 48, 0.75], [1.9 + 2 * i, 'off', 48]]))],
  // a phrase on a heated circle at R = 2, then quenched from a brane on it, then quenched on the orbifold at R = 3
  ['10-a-quench', () => cat(...[['Kosterlitz', { energy: 4 }], ['Quench: a brane'], ['Quench of the orbifold']].map(([name, o]) =>
    play(preset(name, o), 3.4, notes(0.05, 0.4, [57, 60, 64], 0.75, 0.35).concat([[1.25, 'on', 45, 0.8], [3, 'off', 45]]))))],
  // the same chord past c = 1: the ℤ₅ parafermions, the N = 1 model m = 5, W₃(5, 6), Ising × tricritical
  // Ising, the coset SU(2)₃ × SU(2)₃ / SU(2)₆, and the tricritical Ising model squared
  ['11-past-c-1-chord-by-chord', () => cat(...[['ℤ₅'], ['N = 1 minimal'], ['W₃ minimal'], ['Ising × tricritical'], ['ℤ₅', { theory: 'other', other: 'C33' }], ['ℤ₅', { theory: 'other', other: 'TT' }]].map(([name, o]) =>
    play(preset(name, o), 2.6, [[0.05, 'on', 48, 0.6], [0.05, 'on', 55, 0.6], [0.05, 'on', 64, 0.6], [1.9, 'off', 48], [1.9, 'off', 55], [1.9, 'off', 64]])))],
];

// node tools/render-2dcft.mjs [prefix …] renders only the demos whose names start with one of them
const only = process.argv.slice(2);
for (const [name, fn] of demos) if (!only.length || only.some((o) => name.startsWith(o))) saveExample(SLUG, name, await withRoom(fn(), 0.25, FS), FS);
