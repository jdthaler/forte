// hydraulis-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (hydraulis-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './hydraulis-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

export const KEY_LO = 55, KEY_HI = 79;   // G3–G5: two octaves (Aquincum's thirteen keys spanned about a twelfth)
export const KEY_MIN = 21, KEY_MAX = 108; // A0–C8, with the full range open

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'hydraulis',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Open rank: bronze pipes, bright and reedy',
    'Stopped rank alone: soft and hollow',
    'All four ranks, as at Aquincum (hard pumping)',
    'Vitruvius’s organ: two pumps, iron springs',
    'Pythagorean tuning: pure fifths over a drone',
    'Tired pumpers: chords sag, single notes hold',
    'Eager pumpers: a full bowl, gurgling',
    'Open pipes overblown: the octave',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_MIN, KEY_MAX],               // MIDI keys: all 88, A0–C8
  compass: { keys: [KEY_LO, KEY_HI], param: 'fullRange' }, // G3–G5 until Full range opens the rest
  space: 'hold',                           // Space and CC64 latch the keys down (the slides stay pushed); the host sends the noteOffs on release
  modWheel: 'effort',                      // CC1: the pumpers' effort
  mpe: { bend: 12, slide: { param: 'travel', max: 0.5 } }, // MPE: a key's own bend warms or cools the air in its pipes alone; its slide holds its slide part way in
  aftertouch: 'the pumpers work harder, and the wind rises', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: { of: 'hardest', at: (x, P) => ({ effort: P.effort + (1 - P.effort) * x }) } }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how the finger lets the slide go back: a slow lift holds it against its spring, closing the pipe gently; a fast one flicks it home', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['open', 'stopped', 'low', 'high', 'effort', 'pumps'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['rim', 'cutup', 'bore', 'gurgle'], // those Basic adds
  faders: ['open', 'stopped', 'high', 'gurgle', 'effort'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/hydraulis), built as WebAssembly
  wasm: { name: 'HydraulisWasmEngine', module: new URL('./hydraulis-wasm.js', import.meta.url).href, binary: new URL('../wasm/hydraulis.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
