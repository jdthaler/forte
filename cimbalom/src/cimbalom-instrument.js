// cimbalom-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (cimbalom-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './cimbalom-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'cimbalom',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Concert cimbalom, cotton hammers',
    'Cimbalom tremolo',
    'Hammered dulcimer, bare wood',
    'Dulcimer drone cloud',
    'Out-of-tune tavern cimbalom',
    'Persian santur in Shur: light wooden sticks',
    'Yangqin: springy bamboo beaters',
    'Struck at the middle: hollow',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8 (the scale carried on past each instrument's compass)
  space: 'sustain',                     // Space and CC64: the damper pedal, which lifts the cimbalom's damper bar
  partPedal: true,                      // a continuous pedal rests its felts part way (forte/damper.h)
  modWheel: 'strike',                   // CC1: where the hammers land
  // MPE: a note's own bend tightens its course (up only, a semitone at most); the slide moves the
  // note's own strike point.
  mpe: { bend: 1, way: 'up', slide: true },
  glide: 'a finger pressing the course behind the bridge: up to a semitone sharp', // what a note's own bend does
  aftertouch: 'how hard the tremolo strikes (with the tremolo on)', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'with the dampers on the keys, how fast the felt falls back on the course: a slow lift leaves a longer tail, a fast one stops it sooner', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['build', 'head', 'roll', 'dampers', 'strike'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['sympathy', 'detune', 'bridge', 'loss', 'mass', 'stick'], // those Basic adds
  faders: ['mass', 'sympathy', 'detune', 'roll', 'strike'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/cimbalom), built as WebAssembly
  wasm: { name: 'CimbalomWasmEngine', module: new URL('./cimbalom-wasm.js', import.meta.url).href, binary: new URL('../wasm/cimbalom.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
