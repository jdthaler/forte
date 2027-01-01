// tess-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (tess-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './tess-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide', 'lift'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'tess',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'A hot Jupiter round a Sun-like star',
    'π Mensae c: TESS’s first planet (on A4)',
    'HD 110067: play A4 D4 G3 C3 G2 D2, its six planets',
    'WD 1856+534 b: a giant half hides a white dwarf',
    'Total eclipse: a synth’s pulse wave',
    'Flute: a giant skims a red dwarf',
    'Grazing: short V-shaped dips',
    'A faint star (magnitude 13): dips in the hiss',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'sustain',                     // Space and CC64: TESS keeps watching after the keys come up
  modWheel: 'impact',                   // CC1: the planet's path, from the star's centre to missing it
  mpe: { bend: 0.1, slide: { param: 'impact', max: 1 } }, // MPE: a planet's year bends only as a second planet tugs it (transit-timing variations); its slide is its own path across the star
  aftertouch: 'its planet’s size: up to twice as deep a transit', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  glide: 'a second planet’s tug: the transits early or late, a few cents', // what a note's own bend does
  lift: 'a slow lift fades the light curve out through its dips; a fast one cuts it at once', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['periodA4', 'starRadius', 'planetRadius', 'impact', 'noise'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['tmag', 'teff', 'starMass', 'scale'], // those Basic adds
  faders: ['teff', 'starRadius', 'periodA4', 'planetRadius', 'impact'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/tess), built as WebAssembly
  wasm: { name: 'TessWasmEngine', module: new URL('./tess-wasm.js', import.meta.url).href, binary: new URL('../wasm/tess.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
