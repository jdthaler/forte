// whistlers-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (whistlers-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './whistlers-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['lift'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'whistlers',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Whistlers at night (Kp 2)',
    'Slow, crossing glides, like whales',
    'Echo train: hold the key',
    'Multi-path: five ducts',
    'Real travel time: the crack, then the whistler',
    'Distant storms: long tweeks',
    'Dawn chorus',
    'Frogs and crickets: short, crowded chorus',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'sustain',                     // Space and CC64: keeps the receivers open
  modWheel: { param: 'chorus', max: 20 }, // CC1: chorus on the held keys' field lines
  // MPE: a note's own bend moves it to a field line farther in or out; its slide, before the
  // stroke, is its own line's plasma density (up to ten times the knob's default)
  mpe: { bend: 2, slide: { param: 'density', max: 10 } },
  glide: 'the field line’s L-shell: the nose higher or lower', // what a note's own bend does
  aftertouch: 'more chorus', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ chorus: P.chorus + 30 * x }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'a slow lift lets the whistler fade slowly; a fast one sends an echo hopping back from the other hemisphere', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['sferic', 'density', 'ducts', 'echo', 'chorus'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['plasmapause', 'spread', 'receiver', 'travel', 'element', 'distance', 'release'], // those Basic adds
  faders: ['ducts', 'echo', 'density', 'sferic', 'chorus'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/whistlers), built as WebAssembly
  wasm: { name: 'WhistlersWasmEngine', module: new URL('./whistlers-wasm.js', import.meta.url).href, binary: new URL('../wasm/whistlers.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
