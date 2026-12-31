// cristal-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (cristal-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './cristal-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'cristal',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'The Baschets’ cristal',
    'Glass choir in a cathedral: no finger lifts',
    'Glass bass: down to A0 on the cones',
    'Slow strokes: soft and pure',
    'Fast strokes: loud',
    'The bare collector: no radiators, no whiskers',
    'The flame alone',
    'Pressing too hard: the note sinks three semitones',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: A0–C8
  compass: { keys: [36, 84], param: 'fullRange' }, // C2–C6, the cristal's four octaves, until Full range opens the rest
  space: 'hold',                        // Space and CC64 latch the keys down: the fingers keep stroking
  // CC1: the stroke's speed, from the default (wheel at rest) to twice it: louder, as a faster bow
  modWheel: { param: 'stroke', max: 2 * DEFAULTS.stroke },
  // MPE: a stem rings at its own bending mode, which a finger loading the rod's tip lowers a few
  // cents (its own bend); each finger strokes at its own speed (CC74, the wheel's parameter) and
  // presses on its own (pressure)
  mpe: { bend: 0.1, way: 'down', slide: true },
  glide: 'a finger loading the rod’s tip: a few cents flat', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'the wet fingers press harder on the rods, up to twice', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ press: P.press * (1 + x) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast the wet fingers leave the rods: a slow lift drags them off, the rods singing on a moment; a fast one leaves them ringing free', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['strokes', 'radiator', 'press', 'stroke', 'wet'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['height', 'loss', 'whiskers', 'sway'], // those Basic adds
  faders: ['wet', 'height', 'sway', 'press', 'stroke'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/cristal), built as WebAssembly
  wasm: { name: 'CristalWasmEngine', module: new URL('./cristal-wasm.js', import.meta.url).href, binary: new URL('../wasm/cristal.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
