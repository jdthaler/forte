// 2dcft-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (2dcft-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS, PAGE_ONLY, slideShows } from './2dcft-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

export const INSTRUMENT = {
  id: '2dcft',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Golden radius: a bell',
    'Self-dual point: SU(2) × SU(2)',
    'Ising model: c = ½',
    'Energy density on the vacuum: a missing fundamental',
    'Quench: a brane on the circle',
    'Generic c = 1000 just under Hawking–Page: thermal AdS, no note',
    'Generic c = 1000 just over Hawking–Page: a black hole, the note comes in',
    'Primaries: the Ising model’s three keys, 𝟙, σ and ε',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  pageOnly: PAGE_ONLY,                 // the page's alone: the computer keys' velocity, and the Named theory list
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'sustain',                     // Space and CC64: the pedal keeps the dampers off, sent to the engine
  modWheel: { param: 'radius', max: 8 }, // CC1: the radius, from the preset's out to R = 8 (a quantum rotor)
  mpe: { bend: 24, slide: { param: 'rotation', max: 0.6, choice: 'slideTo' } }, // MPE: a note's own bend is its ring's size; its slide turns its own ring, up to 0.6 v on top of Rotation sliding up the key and 0.6 v the other way sliding down, or (A slide moves: Flux) threads up to ½ a flux quantum more or less through it, the engine taking the slide's −0.6 … 0.6 for that (the radius stays on the knob, the wheel and the pad)
  glide: 'the ring’s size: a smaller ring is higher, every line together', // what a note's own bend does
  aftertouch: 'a firm press turns on a heater that holds the ring as hot as the press', // pressing into a held key (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { slide: slideShows },           // where that slide has its control now, for its mark (shared/moves.js)
  lift: 'a slow lift lets the damper down gently, twice as slow; a fast one cools the ring twice as fast', // a slow or a fast release (release velocity: a Seaboard's Lift)
  main: ['named', 'radius', 'rotation', 'energy', 'cooling'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['mode', 'ringNote', 'theory', 'isolated', 'fermion', 'criticality', 'series', 'm', 'k', 'p', 'ck', 'cl', 'charge',
    'mass', 'flux', 'probe', 'namedPrimary', 'twist', 'momentum', 'winding', 'primary', 'brane', 'place', 'braneAt',
    'cardyR', 'cardyS', 'pulse', 'pickup', 'damper'], // those Basic adds
  faders: ['energy', 'cooling', 'pickup', 'rotation', 'radius'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/2dcft), built as WebAssembly
  wasm: { name: 'CftWasmEngine', module: new URL('./2dcft-wasm.js', import.meta.url).href, binary: new URL('../wasm/2dcft.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
