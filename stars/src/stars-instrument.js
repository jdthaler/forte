// stars-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (stars-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './stars-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };
export const KEY_LO = 21, KEY_HI = 108; // A0–C8

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'stars',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'The Sun’s track (1 M☉)',
    'The Sun as it is: side-on, nothing strikes it',
    'Cores spun 30 times too fast: play the low keys',
    'Spinning fast, seen pole-on: no splitting',
    'Spinning fast, seen equator-on: modes split',
    'Echoes in a red giant: one flare, play low',
    'High-amplitude δ Scuti: 1 : 1.29 : 1.61, steady',
    'A glass organ: modes that hardly move',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_LO, KEY_HI],              // MIDI keys: A0–C8
  space: 'sustain',                     // Space and CC64: a damper pedal, sent to the engine
  modWheel: 'spin',                     // CC1: the star's rotation
  mpe: { bend: 0.1, slide: true },      // MPE: a note's slide spins its own star; its bend is its orbit in a binary (a Doppler shift)
  glide: 'its orbit in a binary, toward us or away: a Doppler shift of a few cents', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'drives the star harder, up to twice', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'a slow lift lets the convection’s driving die away rather than stop at once', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['family', 'mass', 'damping', 'driving', 'flare'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['spin', 'incl', 'coreRatio', 'growth', 'letGo', 'slope', 'speedup'], // those Basic adds
  faders: ['flare', 'incl', 'coreRatio', 'driving', 'spin'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/stars), built as WebAssembly. The page
  // builds each key's star with its WebAssembly model and sends it with the note (noteData)
  wasm: { name: 'StarWasmEngine', module: new URL('./stars-wasm.js', import.meta.url).href, binary: new URL('../wasm/stars.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
