// pyrophone-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (pyrophone-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './pyrophone-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'pyrophone',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Kastner’s pyrophone (flames at ⅓)',
    'Flame pad: slow swells in a cathedral',
    'Rijke’s glass tube, 1859: it outlives the key',
    'Flame high (65 %): the octave sings',
    'Flame just past the middle: octave plus subharmonic (period doubling)',
    'Cold glass: big warm-up drift',
    'Tubes that remember (key-up in the bistable band)',
    'Hot-wire Rijke tube (short lag, wide bore, at ¼)',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: A0–C8
  space: 'hold',                        // Space and CC64 latch the keys down; the host sends the noteOffs on release
  modWheel: 'flame',                    // CC1: the flame power, from its default up to its maximum
  mpe: { bend: 48, slide: true },       // MPE: a key's own bend heats its tube's gas alone; its slide is its own flames' power
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'parts the flames further', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'how fast the parted flames close up: a slow lift lets the tone fade as they rejoin, a fast one stops it', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['flame', 'xf', 'lag', 'bore', 'noise'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['keyup', 'damp', 'warm', 'drift', 'autotune', 'listen'], // those Basic adds
  faders: ['lag', 'noise', 'listen', 'xf', 'flame'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/pyrophone), built as WebAssembly. It builds
  // each tube's tuning table itself, or takes the one the page offers ({ type: 'tune' }, pyrophone-wasm.js)
  wasm: { name: 'PyrophoneWasmEngine', module: new URL('./pyrophone-wasm.js', import.meta.url).href, binary: new URL('../wasm/pyrophone.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
