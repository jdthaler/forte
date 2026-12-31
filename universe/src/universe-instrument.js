// universe-instrument.js — the instrument without its page: everything a host needs to play it.
// The page (universe-main.js), the Node tools and tests, and the native plugins
// (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './universe-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'universe',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Our universe (Planck 2018)',
    'Our universe’s finished sky, at once',
    'Hardly any baryons: the harmonics fall away',
    'Heavy with baryons: the odd harmonics stand out',
    'Hardly any matter: light rings by itself',
    'Inside the plasma: the light streams away',
    'A pad that blooms: six seconds, a long goodbye',
    'Twenty seconds of sweeping harmonics',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  lift: 'how fast the freed light streams away: a fast lift up to four times sooner, a slow one up to four times later', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  space: 'sustain',                     // Space and CC64: the notes keep sounding after the keys are up
  modWheel: 'tilt',                     // CC1: the primordial spectrum's tilt
  mpe: { bend: 2, slide: 'baryons' },   // MPE: a note's own bend is its plasma's sound speed, its slide its baryons (up the key to the knob's top, down as far below)
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'its primordial amplitude, up to twice: every wave larger', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  glide: 'the plasma’s sound speed: every acoustic wave faster or slower', // what a note's own bend does
  main: ['baryons', 'darkMatter', 'listener', 'tilt', 'recombination'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['neutrinos', 'helium', 'release', 'doppler'], // those Basic adds
  faders: ['darkMatter', 'recombination', 'neutrinos', 'baryons', 'tilt'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/universe), built as WebAssembly
  wasm: { name: 'EarlyUniverseWasmEngine', module: new URL('./universe-wasm.js', import.meta.url).href, binary: new URL('../wasm/universe.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
