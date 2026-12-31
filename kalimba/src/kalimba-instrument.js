// kalimba-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (kalimba-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './kalimba-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide', 'lift'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'kalimba',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Box kalimba',
    'Mbira in its gourd: bottle caps buzzing',
    'The mbira played softly: the caps lie still',
    'Wah: a small box with a big hole',
    'Marimbula (bass box)',
    'Music box: a steel comb, plucked at the tips',
    'Clamped at the bridge: overtone at 6.27',
    'Overtone two octaves and a third up (1 : 5)',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  lift: 'a fast lift brushes the thumb back over the tine; with the tines damped on release, a slow lift lets the fingertip settle gently', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  mpe: { bend: 1, way: 'up', slide: { param: 'pluck', max: 0.5 } }, // MPE: a note's own bend presses its tine on the bridge (up only, a semitone at most); its slide moves the thumb from the tip towards the bridge, at the pluck
  glide: 'a fingernail pressing the tine on the bridge: up to a semitone sharp', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press: a sustainer on the tine holds the note as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  compass: { keys: [60, 88], param: 'fullRange' }, // C4–E6, a 17-tine kalimba's span, until Full range opens the rest
  space: 'sustain',                     // Space and CC64: holds fingers off released tines (when they don't ring anyway)
  modWheel: 'cover',                    // CC1: a finger over the sound hole, from open to shut (the wah)
  main: ['back', 'pluck', 'box', 'cover', 'buzz'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['thick', 't60', 'damping', 'thumb', 'hole'], // those Basic adds
  faders: ['buzz', 'hole', 'thumb', 'pluck', 'cover'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/kalimba), built as WebAssembly
  wasm: { name: 'KalimbaWasmEngine', module: new URL('./kalimba-wasm.js', import.meta.url).href, binary: new URL('../wasm/kalimba.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
