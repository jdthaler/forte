// project8-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (project8-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './project8-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['lift'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'project8',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Krypton-83m in a Phase II trap',
    'Tritium: each electron sharp by its neutrino’s energy',
    'Tritium events: blips, each at its own pitch',
    'Antenna ring: the harmonics',
    'Breathy flute: a slow electron in the hiss',
    'A deep trap: wide bounces, deep vibrato',
    'Riser: a chord that climbs for six seconds',
    'Relativistic: 300 keV electrons',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'sustain',                     // Space and CC64: keep the traps closed after the keys come up
  modWheel: { param: 'gas', max: 3e-6 }, // CC1: gas into the traps, up to Phase II's pressure
  mpe: { bend: 24, slide: true },       // MPE: each key's own magnet bends its field; CC74 its own gas
  aftertouch: 'its trap deepened, up to four times: the electron stays in it longer', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ depth: P.depth * (1 + 3 * x) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how the trap opens: a slow lift lets the electron drift out, its signal fading; a fast one loses it at once', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['field', 'receiver', 'source', 'depth', 'gas'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['energy', 'length', 'noise'], // those Basic adds
  faders: ['field', 'energy', 'noise', 'depth', 'gas'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/project8), built as WebAssembly
  wasm: { name: 'Project8WasmEngine', module: new URL('./project8-wasm.js', import.meta.url).href, binary: new URL('../wasm/project8.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
