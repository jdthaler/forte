// electricgrand-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (electricgrand-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './electricgrand-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide', 'slide', 'press'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'electricgrand',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'CP-70',
    'Ballad: soft hammers, slow stereo tremolo',
    'Acoustic concert grand, through microphones',
    'Same strings on a soundboard, through the piezo',
    'Tour-worn CP-70: loose unisons, hard hammers',
    'Struck at the middle (odd partials)',
    'One string, two decays: Weinreich’s aftersound',
    'Glass organ: hollow notes without an end',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                                // MIDI keys: A0–C8, the CP-80's 88 (the CP-70 has E1–E7)
  lift: 'how fast the damper falls: a slow lift leaves a longer tail, a fast one stops the strings sooner', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  mpe: { bend: 1, way: 'up', slide: { param: 'strike', max: 0.04 } }, // MPE: a note's own bend tightens its strings (up only, a semitone at most); its slide moves its hammer towards the end, at the strike
  glide: 'a finger pressing the strings behind the bridge: up to a semitone sharp', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press: a sustainer on the strings holds the note as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  space: 'sustain',                                // Space and CC64: a damper pedal, sent to the engine
  partPedal: true,                                 // a continuous pedal rests its felts part way (forte/damper.h)
  modWheel: 'tremDepth',                // MIDI CC1, the mod wheel (an FC-300's EXP 2): the tremolo, off at rest, full depth fully up
  main: ['hardness', 'strike', 'mount', 'tremDepth'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['tremRate', 'bass', 'mid', 'treble', 'damper', 'sympathy', 'stringing', 'boardH', 'listen'], // those Basic adds
  faders: ['bass', 'mid', 'treble', 'tremRate', 'tremDepth'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/electricgrand), built as WebAssembly
  wasm: { name: 'GrandWasmEngine', module: new URL('./electricgrand-wasm.js', import.meta.url).href, binary: new URL('../wasm/electricgrand.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
