// reeds-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (reeds-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './reeds-params.js';
import { KEY_LO, KEY_HI, KEY_MIN, KEY_MAX } from './reeds-data.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['slide', 'press'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'reeds',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    '200A as voiced',
    'Slow ballad: soft hammers, lazy tremolo',
    'Breaking up: small speakers, a loud night',
    'Reed bass: long reeds, straight out',
    'Heavy solder (short reeds, sweet, short sustain)',
    'Reed centred in the slot: the octave alone',
    'Struck at the clamp: a chime 6.3 times up',
    'Square-wave reeds: hollow, hardly dying',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_MIN, KEY_MAX],            // MIDI keys: A0–C8, 21–108
  compass: { keys: [KEY_LO, KEY_HI], param: 'fullRange' }, // the 200A's A1–C7, 33–96, until Full range opens the rest
  space: 'sustain',                     // Space and CC64: a damper pedal, sent to the engine
  partPedal: true,                      // a continuous pedal rests its felts part way (forte/damper.h)
  mpe: { bend: 48, slide: { param: 'strike', max: 0.5 } }, // MPE: a note's own bend stiffens or softens its reed, ±48 semitones; its slide moves its hammer towards the tip, at the strike: a bigger swing, more bark
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press: a sustainer on the reed holds the note as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'how fast the damper falls: a slow lift leaves a longer tail, a fast one stops the reed sooner', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  modWheel: 'tremDepth',                // MIDI CC1, the mod wheel (an FC-300's EXP 2): the tremolo, off at rest, full depth fully up
  main: ['drive', 'tremDepth', 'output', 'offset', 'gap'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['tremRate', 'solder', 'strike', 'hardness', 'bias', 'rbias'], // those Basic adds
  faders: ['drive', 'hardness', 'strike', 'tremRate', 'tremDepth'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/reeds), built as WebAssembly
  wasm: { name: 'ReedWasmEngine', module: new URL('./reeds-wasm.js', import.meta.url).href, binary: new URL('../wasm/reeds.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
