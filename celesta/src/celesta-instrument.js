// celesta-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (celesta-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './celesta-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// celesta-model.h: KEY_LO–KEY_HI, the compass; KEY_MIN–KEY_MAX, every key with Full range
export const KEY_LO = 60, KEY_HI = 108, KEY_MIN = 21, KEY_MAX = 108;

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide', 'slide', 'press'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'celesta',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Celesta: felt hammers, steel bars, wooden boxes',
    'Lullaby: slow soft hammers, notes that linger',
    'Magic Flute glockenspiel: hard hammers, A = 430',
    'Toy piano: little metal bars, wooden hammers',
    'No resonators: the bars alone',
    'Boxes pressed close: louder, and sooner gone',
    'Struck on the node: the fundamental drops out',
    'The twist alone: play an octave, hear a minor sixth',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_MIN, KEY_MAX],            // MIDI keys: A0–C8, 21–108
  compass: { keys: [KEY_LO, KEY_HI], param: 'fullRange' }, // C4–C8, 60–108, until Full range opens the rest
  space: 'sustain',                     // Space and CC64: the damper pedal, sent to the engine
  partPedal: true,                      // a continuous pedal rests its felts part way (forte/damper.h)
  modWheel: 'hardness',                 // CC1: the hammers' felt, from its default up to wood or brass
  mpe: { bend: 0.1, way: 'down', slide: true }, // a note's own bend, a finger resting on its bar (down only, ten cents at most); its slide, its hammer's felt, at the strike
  glide: 'a finger resting on the bar: a few cents flat, and duller', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press: a sustainer on the bar holds the note as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'how fast its felt damper falls: a slow lift leaves a longer tail, a fast one stops the bar sooner', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['gap', 'boxes', 'hardness', 'strike', 'damp'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['thick', 'eta', 'detune', 'mass', 'across'], // those Basic adds
  faders: ['across', 'damp', 'detune', 'strike', 'hardness'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/celesta), built as WebAssembly
  wasm: { name: 'CelestaWasmEngine', module: new URL('./celesta-wasm.js', import.meta.url).href, binary: new URL('../wasm/celesta.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
