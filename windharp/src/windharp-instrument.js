// windharp-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (windharp-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './windharp-params.js';
import { KEY_MIN, KEY_MAX, U_MAX } from './windharp-model.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'windharp',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Aeolian harp: a steady wind',
    'Kircher’s harp: one note’s harmonics',
    'A gusty evening: the notes swell and fade',
    'Wind rising: the treble leaps an octave',
    'Cloister: low harmonics under stone vaults',
    'A storm in the strings',
    'Heavy wound strings: slow to wake',
    'On the 7th harmonic: a third no piano has',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_MIN, KEY_MAX],            // MIDI keys
  space: 'sustain',                     // Space and CC64: a pedal that keeps the shutters open, sent to the engine
  modWheel: { param: 'wind', max: U_MAX }, // CC1: the wind, up to its top speed
  // MPE: each key's own bend tightens or slackens its strings alone, as the wheel does them all
  // (an octave either way: further up the tension would make it far louder, and snap the strings;
  // bent out of its band a string moves to the harmonic the wake picks). One wind blows through
  // every shutter, but a note's slide is how gusty it is at that key's strings: the same gusts,
  // felt more or less, as the Gustiness knob would there.
  mpe: { bend: 12, slide: { param: 'gust', max: 0.3 } },
  aftertouch: 'the wind blows harder', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ wind: P.wind * (1 + 0.5 * x) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast the shutter closes on the wind', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['tuning', 'n0', 'wind', 'gust', 'q'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['gustTime', 'unison', 'mass'], // those Basic adds
  faders: ['gustTime', 'q', 'mass', 'gust', 'wind'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/windharp), built as WebAssembly
  wasm: { name: 'WindHarpWasmEngine', module: new URL('./windharp-wasm.js', import.meta.url).href, binary: new URL('../wasm/windharp.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
