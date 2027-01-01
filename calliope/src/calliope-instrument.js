// calliope-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (calliope-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './calliope-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

export const KEY_LO = 60, KEY_HI = 91;   // c¹–g³: 32 whistles, as the Delta Queen's
export const KEY_MIN = 21, KEY_MAX = 108; // A0–C8, with the full range open

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'calliope',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Riverboat calliope: 40 psi, warm whistles',
    'Across the river, a mile off',
    'A flute choir of steam: 17 psi, centred lips',
    'Locomotive whistles, quilled',
    'Straight from a small boiler: chords sag',
    'Quilled: valves part open',
    'Just steamed up: cold whistles',
    'Bells too high for the jet: steam and no note',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_MIN, KEY_MAX],               // MIDI keys: all 88, A0–C8
  compass: { keys: [KEY_LO, KEY_HI], param: 'fullRange' }, // c¹–g³ until Full range opens the rest
  space: 'hold',                           // Space and CC64 latch the keys down (the valves stay open); the host sends the noteOffs on release
  modWheel: 'raise',                       // CC1: the pressure pedal
  mpe: { bend: 12, slide: { param: 'travel', max: 0.5 } }, // MPE: a key's own bend slides its whistle shorter or longer; its slide holds its valve part open
  glide: 'its whistle slides shorter or longer, bell and cup together, so it stays in voice', // what a note's own bend does
  aftertouch: 'opens the reducing valve to the boiler: louder and a little sharper', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: { of: 'hardest', at: (x, P) => ({ raise: Math.max(P.raise, x) }) } }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how the valve shuts: a slow lift lets it close gently, the note drooping as it dies; a fast one snaps it shut', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['pressure', 'raise', 'cutup', 'start', 'listen'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['boiler', 'travel', 'close', 'gain', 'offset', 'noise'], // those Basic adds
  faders: ['pressure', 'line', 'held', 'travel', 'raise'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/calliope), built as WebAssembly
  wasm: { name: 'CalliopeWasmEngine', module: new URL('./calliope-wasm.js', import.meta.url).href, binary: new URL('../wasm/calliope.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
