// showers-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (showers-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './showers-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['lift'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'showers',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'CMS crystal, 50 GeV electrons',
    'Photons of 62.5 GeV: two keys for a Higgs boson',
    'Pions: no two showers alike',
    'Low energy: shallow and bright',
    'TeV electrons: deep and hollow',
    'Off the axis: the crystal bends',
    'Accelerometer: the harmonics alone',
    'A pad from pile-up: photons bow the crystal',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'sustain',                     // Space and CC64: keeps the dampers off the crystals
  modWheel: 'offset',                   // CC1: the impact point, from its default out to the crack
  mpe: { bend: 0.5, slide: true },      // MPE: a note's own bend warms or cools its crystal (its speed of sound); its slide, before the strike, where its particle lands
  glide: 'the crystal’s temperature: its speed of sound, a few per cent', // what a note's own bend does
  aftertouch: 'more pile-up', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ pileup: P.pileup + 300 * x }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'a fast lift is a pile-up: a second, smaller shower lands in the crystal', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['particle', 'energy', 'sensor', 'offset', 'depth'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['width', 'q', 'damper', 'pileup', 'piezo'], // those Basic adds
  faders: ['pileup', 'piezo', 'q', 'energy', 'offset'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/showers), built as WebAssembly
  wasm: { name: 'ColliderShowersWasmEngine', module: new URL('./showers-wasm.js', import.meta.url).href, binary: new URL('../wasm/showers.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
