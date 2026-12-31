// resonator-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (resonator-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './resonator-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'resonator',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Grown from silence',
    'Struck, then sustained',
    'A lead that never dies',
    'Eisenmann’s electric piano (1893)',
    'Octave harmonic',
    'Struck, then only its twelfth swells',
    'Noise drive: a breath on the strings',
    'Too close: the string slaps the coil',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'sustain',                     // Space and CC64: the damper pedal, sent to the engine
  partPedal: true,                      // a continuous pedal rests its felts part way (forte/damper.h)
  // CC1: the drive's brightness (McPherson played the MRP's timbre on a wheel)
  modWheel: 'bright',
  // MPE: a piano string rings at its own pitch, so a note's own bend moves its loop up (or back down)
  // the string's harmonics, to the one nearest, as the MRP's own pitch bend did; each note's own
  // brightness on CC74 and its own pressure, which presses the key harder: more current.
  mpe: { bend: 36, slide: true },
  glide: 'the drive moves up the string’s harmonics: the nearest one sings', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'more current in the electromagnet', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ drive: P.drive * (1 + x) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast the drive ramps down and the damper falls: a slow lift lets the string sing on, a fast one stops it sooner', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['drive', 'harmonic', 'attack', 'bright', 'hammer'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['phase', 'wave', 'loop', 'coil', 'unison', 'losses'], // those Basic adds
  faders: ['drive', 'attack', 'hammer', 'phase', 'bright'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/resonator), built as WebAssembly
  wasm: { name: 'ResonatorWasmEngine', module: new URL('./resonator-wasm.js', import.meta.url).href, binary: new URL('../wasm/resonator.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue', body: { param: 'soundboard', seconds: 0.4, dry: 0.75, wet: 1.1 } }, // the soundboard
};
