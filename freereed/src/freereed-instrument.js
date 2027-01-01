// freereed-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (freereed-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './freereed-params.js';
import { KEY_LO, KEY_HI, KEY_MIN, KEY_MAX } from './freereed-data.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'freereed',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Harmonium 8′: one brass reed a key',
    'Voix céleste: two reeds, a slow 4 ¢ shimmer',
    'Full organ: 16′, 8′ and 4′',
    'Musette: three reeds, ±12 ¢',
    'Kolkata harmonium: three banks, hand-pumped',
    '140 Pa: reeds that grow out of nothing',
    'Expression stop pumped under a voix céleste',
    'Just intonation: chords without beats',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_MIN, KEY_MAX],            // MIDI keys: A0–C8, 21–108
  compass: { keys: [KEY_LO, KEY_HI], param: 'fullRange' }, // C2–C7, 36–96, until Full range opens the rest
  space: 'hold',                        // Space and CC64 latch the keys down; the host sends the noteOffs on release
  modWheel: 'pressure',                 // CC1: wind pressure, from its default up to its maximum
  mpe: { bend: 12, slide: { param: 'pallet', max: 0.5 } }, // MPE: a key's own bend stiffens its tongues alone, an octave either way; its slide holds its pallet part open
  aftertouch: 'more wind, up to double', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: { of: 'hardest', at: (x, P) => ({ pressure: P.pressure * (1 + x) }) } }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast its pallet closes, and so how sharply the note ends', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['principal', 'bourdon', 'piccolo', 'percussion', 'expression', 'musette', 'pressure'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['detune', 'pump', 'set', 'clearance', 'throat', 'cassotto', 'cassF'], // those Basic adds
  faders: ['bourdon', 'principal', 'piccolo', 'pump', 'pressure'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/freereed), built as WebAssembly
  wasm: {
    name: 'HarmoniumWasmEngine',
    module: new URL('./freereed-wasm.js', import.meta.url).href, binary: new URL('../wasm/freereed.wasm', import.meta.url).href,
  },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
