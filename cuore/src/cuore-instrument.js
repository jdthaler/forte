// cuore-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (cuore-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './cuore-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['lift'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'cuore',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'A CUORE crystal at 10 mK',
    'As cold as it goes, 7 mK: thin and sharp',
    'CUORE’s first data, at 15 mK: dark and round',
    '50 MeV in a small, warm crystal: hard keys saturate',
    'A choir’s “ah”: cold, on long wires',
    'Overtone singing: a whistle over any drone',
    'Vowel bass: big pulses close together',
    'The real heater: a pulse every 570 s on A4',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'sustain',                     // Space and CC64: the heaters keep firing after the keys come up
  modWheel: { param: 'tbase', max: 20 }, // CC1: the heat sink warms, up to 20 mK
  // MPE: each crystal's heater pulser fires at any rate; a note's slide, as its crystal starts, is
  // its own thermistor's bias (the sink is shared)
  mpe: { bend: 48, slide: { param: 'bias', max: 15 } },
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'more heat in each pulse', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ energy: P.energy * (1 + x) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'a slow lift fades the pulses out, the heater firing ever weaker; a fast one cuts the crystal’s cooling tail short', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['tbase', 'periodA4', 'energy', 'side', 'bias'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['clamp', 't0', 'wire', 'gain'], // those Basic adds
  faders: ['energy', 'periodA4', 'bias', 'clamp', 'tbase'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/cuore), built as WebAssembly
  wasm: { name: 'CuoreWasmEngine', module: new URL('./cuore-wasm.js', import.meta.url).href, binary: new URL('../wasm/cuore.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
