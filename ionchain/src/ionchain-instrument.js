// ionchain-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (ionchain-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './ionchain-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'ionchain',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Five calcium ions, the end one kicked',
    'One ion: a pure tone',
    'Two ions: 1 and √3',
    'Two ions, ω_x = 5⁄4 ω_z: a major chord, with 7th',
    'Glass bowl: rings on long after the key',
    'Sympathetic cooling: only the end ion cooled',
    'Eight ions buckled into a zigzag',
    'Twenty ions in a round trap: a gong',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'sustain',                     // Space and CC64: the cooling laser kept off, so let-go keys ring on
  // CC1: the radial pull weakens from its default toward the zigzag, down to 0.6 ω_z
  modWheel: { param: 'aniso', max: 0.6 },
  // MPE: a note's own bend is its trap's endcap voltage (the axial frequency, every mode with it),
  // its slide its trap's own radial pull, as the wheel's (toward the zigzag)
  mpe: { bend: 12, slide: true },
  aftertouch: 'a laser’s push on its ions: pressed fully, they ring on as long as it is held', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'the cooling laser: a fast lift cools the ions at once, a slow one gently, letting them ring on', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['ions', 'aniso', 'beam', 'angle', 'cool'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['waist', 'pulse', 'distance', 'side', 'resist', 'coolOn'], // those Basic adds
  faders: ['beam', 'angle', 'distance', 'pulse', 'aniso'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/ionchain), built as WebAssembly
  wasm: { name: 'IonChainWasmEngine', module: new URL('./ionchain-wasm.js', import.meta.url).href, binary: new URL('../wasm/ionchain.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
