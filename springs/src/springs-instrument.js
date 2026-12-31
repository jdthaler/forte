// springs-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (springs-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './springs-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };
export const KEY_LO = 36, KEY_HI = 84; // C2–C6: the span the pan is drawn on
export const KEY_MIN = 21, KEY_MAX = 96; // A0–C7: what it plays (springs-model.h says why it stops at C7)

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'springs',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Two springs per key',
    'Spring harp: long, even, gently struck',
    'Small stiff coils: a singing bell',
    'One spring: bare echoes',
    'Three springs cut apart: a tank’s wash',
    'Hammond’s oil bath',
    'Slinky: falling whistles',
    'Ray gun: two Slinkys and a hard tap',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_MIN, KEY_MAX],            // MIDI keys: A0–C7
  space: 'sustain',                     // Space and CC64: a damper pedal, sent to the engine
  modWheel: 'hand',                     // CC1: a hand on the springs
  mpe: { bend: 2, slide: true },       // MPE: a note's own bend stretches its springs (two semitones either way at most); its slide, a hand on its own springs
  glide: 'a hand stretching the coil: its waves and echoes faster, up to two semitones', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press: a sustainer on the spring holds the note as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'how fast the damper grips the springs', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['family', 'springs', 'coil', 'hand', 'mallet'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['spread', 'wire', 'endLoss', 'eta', 'damper', 'bead'], // those Basic adds
  faders: ['damper', 'spread', 'bead', 'endLoss', 'hand'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/springs), built as WebAssembly. The page
  // builds each key's springs with its WebAssembly model and sends them with the note (noteData)
  wasm: { name: 'SpringWasmEngine', module: new URL('./springs-wasm.js', import.meta.url).href, binary: new URL('../wasm/springs.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
