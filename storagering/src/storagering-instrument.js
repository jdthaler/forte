// storagering-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (storagering-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './storagering-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'storagering',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Kicked beam, recohering',
    'Clean injection: the bare bunch train',
    'Octupoles on: filaments for good',
    'Difference signal: only the oscillation',
    'The LHC: the kick comes back every 2 s',
    'Near the half-integer: a throbbing octave down',
    'Tune ⅖: every key plays a fifth',
    'Eighth notes at 120: recoherence as a gate',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: A0–C8
  space: 'sustain',                     // Space and CC64: keeps released beams stored (the scrapers stay open)
  modWheel: 'chroma',                   // CC1: the chromaticity, from its default up
  mpe: { bend: 12, slide: true },       // MPE: a note's slide is its own ring's chromaticity; its bend its tune (its pitch, f_rev, can't bend)
  glide: 'the beam’s energy ramped: its tune, and the sidebands, move', // what a note's own bend does
  aftertouch: 'more RF voltage', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { glide: (s, P) => ({ tune: P.tune * 2 ** (s / 12) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how the beam is dumped: a slow lift scrapes it away gently, a fast one fires the abort kicker', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['tune', 'synch', 'pickup', 'kick', 'chroma'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['bunch', 'spread', 'lifetime', 'scrape', 'cutoff'], // those Basic adds
  faders: ['tune', 'octupole', 'spread', 'kick', 'chroma'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/storagering), built as WebAssembly
  wasm: {
    name: 'StorageRingWasmEngine',
    module: new URL('./storagering-wasm.js', import.meta.url).href, binary: new URL('../wasm/storagering.wasm', import.meta.url).href,
  },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
