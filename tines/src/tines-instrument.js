// tines-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (rhodes-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS, hammerSpeed } from './rhodes-params.js';
import { KEY_MIN, KEY_MAX } from './tine.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['slide', 'press'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'tines',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Stage piano (default voicing)',
    'Bark: pickups close, voiced off-centre',
    'Eighties glass: hard tips, bright bells',
    'Suitcase stereo vibrato',
    'Centred tine: the octave trick',
    'No tone bar: a bare tine soon dies',
    'Bell in tune: 4 and 16 times the note',
    'Frictionless steel: a chord for a minute',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_MIN, KEY_MAX],            // MIDI keys: 88, A0–C8 (the 73-key models: E1–E7)
  space: 'sustain',                     // Space and CC64: the damper pedal, sent to the engine
  partPedal: true,                      // a continuous pedal rests its felts part way (forte/damper.h)
  midiVelocity: hammerSpeed,            // MIDI velocity / 127 → hammer speed, 0.25 … 5 m/s
  mpe: { bend: 48, slide: { param: 'strike', max: 1.75 } }, // MPE: a note's own bend slides its fork's tuning spring, ±48 semitones; its slide moves its hammer out along the tine, at the strike: a fuller blow
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press: a sustainer on the tine holds the note as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'how fast the damper falls: a slow lift leaves a longer tail, a fast one stops the tine sooner', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  modWheel: 'tremDepth',                // MIDI CC1, the mod wheel (an FC-300's EXP 2): the tremolo, off at rest, full depth fully up
  main: ['hardness', 'gap', 'offset', 'drive', 'tremDepth'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['tremRate', 'tone', 'tineLoss', 'strike', 'tineDiameter', 'voicing'], // those Basic adds
  faders: ['drive', 'tone', 'hardness', 'tremRate', 'tremDepth'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/tines), built as WebAssembly
  wasm: { name: 'TinesWasmEngine', module: new URL('./tines-wasm.js', import.meta.url).href, binary: new URL('../wasm/tines.wasm', import.meta.url).href },
  // 'tone' is the speaker inside the engine, not the chain's low-pass
  chain: { volume: 'volume', room: 'room', venue: 'venue', roomSeconds: 1.8 },
};
