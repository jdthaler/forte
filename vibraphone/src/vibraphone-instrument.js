// vibraphone-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (vibraphone-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './vibraphone-params.js';
import { KEY_LO, KEY_HI, KEY_MIN, KEY_MAX } from './bar.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide', 'lift'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'vibraphone',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Vibraphone: motor on, medium yarn mallets',
    'Motor off, discs open: no tremolo',
    'Tidal pad: every bar swells in its own time',
    'American gamelan, 1971: plain slabs in just D',
    'No resonators: the bars alone',
    'Tubes pressed close: bar and tube trade energy',
    'Plain bars, 1 : 2.76 : 5.40',
    'Three-phase tremolo: C, E and G take turns',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_MIN, KEY_MAX],            // MIDI keys: A0–C8, 21–108
  lift: 'a fast lift lets the mallet rest on the bar a moment, damping it even with the pedal down', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  mpe: { bend: 1, way: 'down', slide: { param: 'strike', max: 0.05 } }, // MPE: a note's own bend drags a hard mallet along its bar (down only, a semitone at most); its slide moves its mallet from the centre towards the bar's end, at the stroke
  glide: 'a hard mallet pressed and dragged on the bar: up to a semitone flat', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press: a bow on the bar holds the note as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  compass: { keys: [KEY_LO, KEY_HI], param: 'fullRange' }, // F3–F6, 53–89, until Full range opens the rest
  space: 'sustain',                     // Space and CC64: the damper pedal, sent to the engine
  partPedal: true,                      // a continuous pedal rests its felts part way (forte/damper.h)
  modWheel: 'speed',                    // CC1: the motor's speed
  main: ['motor', 'speed', 'tubes', 'hardness', 'strike'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['depth', 'eta', 'gap', 'twist', 'mass', 'damp'], // those Basic adds
  faders: ['hardness', 'gap', 'damp', 'strike', 'speed'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/vibraphone), built as WebAssembly. The page
  // sends each note its bar's data, packed by the WebAssembly model (vibraphone-main.js), so the
  // audio thread needn't solve the bar; without it (in Node) the engine solves the bar itself.
  wasm: { name: 'VibraphoneWasmEngine', module: new URL('./vibraphone-wasm.js', import.meta.url).href, binary: new URL('../wasm/vibraphone.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
