// gongs-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (gongs-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './gongs-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'gongs',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Bronze gong: bell when soft, crash when hard',
    'Tam-tam: thin, a big soft beater, off centre',
    'Small opera gong: the pitch slides up',
    'Large opera gong: the pitch slides down',
    'Gangsa with a stick: bright, then stopped',
    'Soft gong vibraphone: pure and in tune',
    'Thunder sheet: thin steel, a big soft beater',
    'A gong with nothing to lose: it hardly fades',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: A0–C8
  space: 'sustain',                     // Space and CC64: a damper pedal, sent to the engine
  modWheel: 'strike',                   // CC1: strike point, from its default (near the centre) out to 95 % of the radius
  mpe: { bend: 0.1, way: 'up', slide: true }, // a note's own bend, a hand pressing its rim (up only, ten cents at most); its slide, where its mallet lands, at the strike
  glide: 'a hand pressing the rim, stiffening the plate: a few cents sharp', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press: a bow on the gong holds its note as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'the hand damping the plate on release: a slow lift lands gently (a longer tail), a fast one firmly', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['material', 'thick', 'rise', 'hardness', 'strike'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['bc', 'eta', 'thermal', 'mass', 'release', 'listen'], // those Basic adds
  faders: ['mass', 'release', 'listen', 'hardness', 'strike'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/gongs), built as WebAssembly (it builds its
  // own coupling tables)
  wasm: { name: 'GongWasmEngine', module: new URL('./gongs-wasm.js', import.meta.url).href, binary: new URL('../wasm/gongs.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
  // The engine against its reference (tools/render-reference.mjs), saved from the JavaScript it was
  // ported from. A crash is chaotic: in the scripts that strike hard enough (velocity 1, the chord,
  // the thin tam-tam, the steel sheet) a difference in the last bit (V8's and the C++'s exp, sin,
  // eigenvectors) grows into another crash within ~50 ms, as nudging the velocities by 1e-12 does.
  // Those are compared within that spread (the JavaScript against itself with velocities ×
  // (1 ± 1e-12…1e-6): levels up to 7.6 dB apart on a 0.1 s frame, the centroid 14 %, the decay
  // 6 dB/s, the strongest partial another mode); every other script to the default tolerance (they
  // agreed to float rounding).
  reference: (script) => (/^(soft then loud|chord)$|Tam-tam|Steel sheet/.test(script.name) ? { level: 8, cents: Infinity, centroid: 0.15, decay: 7 } : {}),
};
