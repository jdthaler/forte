// carillon-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (carillon-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './carillon-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide', 'lift'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'carillon',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Concert carillon: minor-third bells, iron clappers',
    'Major-third bells (Eijsbouts–Eindhoven)',
    'Historic bells, never tuned',
    'Bourdon: great bells to F2, heavy soft clapper',
    'Warbling bells: struck between the nominal’s axes',
    'Across the town square (300 m)',
    'Muffled for mourning: leather on the clappers',
    'Struck high up: hum, prime and quint, 1 : 2 : 3',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  // MIDI keys: F2–C8 at sounding pitch. C3's bell is already as heavy as the largest carillon bourdon
  // ever cast (19 t), and F2's three times that, so the range stops there.
  range: [41, 108],
  lift: 'a fast lift lets go of the wire so sharply that the clapper swings back for a grace stroke', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  mpe: { bend: 0.3, slide: { param: 'strikeHeight', max: 0.3 } }, // MPE: a note's own bend, its bell swinging (a Doppler shift, thirty cents either way at most); its slide raises where its clapper strikes, from the soundbow up the waist
  glide: 'the bell swinging toward you or away: a Doppler shift of a few tens of cents', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press: a bow on the soundbow holds the bell as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  compass: { keys: [48, 96], param: 'fullRange' }, // C3–C7, a four-octave concert carillon, until Full range opens the rest
  space: null,                          // a carillon has no dampers: no pedal to offer
  main: ['profile', 'hardness', 'clapMass', 'strikeHeight', 'distance'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['historic', 'asym', 'eta', 'strikeAngle', 'speedMax', 'around'], // those Basic adds
  faders: ['hardness', 'strikeHeight', 'clapMass', 'around', 'distance'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/carillon), built as WebAssembly
  wasm: { name: 'CarillonWasmEngine', module: new URL('./carillon-wasm.js', import.meta.url).href, binary: new URL('../wasm/carillon.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
