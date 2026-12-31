// fortepiano-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (fortepiano-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './fortepiano-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide', 'slide', 'press'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'fortepiano',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Viennese fortepiano, after Walter',
    'Moderator: through the cloth',
    'After Cristofori, 1726: brass, tiny hammers',
    'After Graf, 1830s: three strings, big hammers',
    'Tangent piano: bare wood on the strings',
    'Pantalon: bare hammers, no dampers',
    'Halo: hold the knee lever and strings answer',
    'Struck at the middle (odd partials)',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', 'fullRange', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                                // MIDI keys: A0–C8, the Viennese scale carried on past its compass
  compass: { keys: [29, 91], param: 'fullRange' }, // Walter's five octaves and two notes, FF–g³, until Full range opens the rest
  lift: 'how fast the damper settles: a slow lift leaves a longer tail, a fast one stops the strings sooner', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  mpe: { bend: 1, way: 'up', slide: { param: 'strike', max: 0.04 } }, // MPE: a note's own bend tightens its strings (up only, a semitone at most); its slide moves its hammer towards the end, at the strike
  glide: 'a finger pressing the strings behind the bridge: up to a semitone sharp', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press: a sustainer on the strings holds the note as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  space: 'sustain',                                // Space and CC64: the right knee lever, lifting the dampers, sent to the engine
  partPedal: true,                                 // a continuous pedal rests its felts part way (forte/damper.h)
  controllers: { 67: 'moderator' },               // MIDI CC67, the soft pedal: the left knee lever, the moderator, on at 64 and above
  main: ['wire', 'stringing', 'hardness', 'strike', 'boardH'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['cloth', 'damper', 'sympathy', 'hammerMass', 'detune', 'loss'], // those Basic adds
  faders: ['hardness', 'cloth', 'sympathy', 'damper', 'strike'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/fortepiano), built as WebAssembly
  wasm: { name: 'FortepianoWasmEngine', module: new URL('./fortepiano-wasm.js', import.meta.url).href, binary: new URL('../wasm/fortepiano.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
