// cavity-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (cavity-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './cavity-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'cavity',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'TESLA nine-cell at 2 K',
    'Paired bells: two cells that beat',
    'Open strings: nothing is damped on release',
    'Dry mallet: an overcoupled pillbox',
    'A single pillbox cell',
    'Out of step: the passband beats',
    'Soft walls: each strike sags and climbs back',
    'On the edge of a quench: a stutter',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'sustain',                     // Space and CC64: keeps the couplers' antennas back, so released cavities ring on
  modWheel: 'offset',                   // CC1: the beam's offset, from its default out
  mpe: { bend: 48, slide: true },       // MPE: a key's own bend squeezes its own cavity (its train keeps step); its slide, its beam's offset
  aftertouch: 'more beam current', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ current: P.current + (1 - P.current) * x }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast the RF is ramped down: a slow lift lets the cavity ring on, a fast one stops it', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['current', 'qext', 'beta', 'cells', 'temp'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['bunch', 'offset', 'betag', 'qhom', 'release', 'quench'], // those Basic adds
  faders: ['bunch', 'spacing', 'lorentz', 'current', 'offset'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/cavity), built as WebAssembly
  wasm: { name: 'CavityBellsWasmEngine', module: new URL('./cavity-wasm.js', import.meta.url).href, binary: new URL('../wasm/cavity.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
