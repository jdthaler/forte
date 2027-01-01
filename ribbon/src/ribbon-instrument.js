// ribbon-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS, hammerSpeed } from './params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide', 'slide', 'press'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'ribbon',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Concert grand (steel wire)',
    'Felt piano: soft hammers, close and quiet',
    'Hammered dulcimer: light, hard hammers, no damping',
    'Ribbon struck face-on: nearly harmonic',
    'Ribbon, twisted by an off-centre strike',
    'Ribbon, edge-on (hard axis)',
    'Hammer at the middle: odd partials only',
    'Ribbons heard only by their twist',
  ],
  keep: ['volume', 'room', 'venue', 'soundboard', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],      // MIDI keys: A0–C8
  lift: 'how fast the damper falls: a slow lift leaves a longer tail, a fast one stops the string sooner', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  mpe: { bend: 1, way: 'up', slide: { param: 'strikePos', max: 0.04 } }, // MPE: a note's own bend tightens its strings (up only, a semitone at most); its slide moves its hammer towards the agraffe, at the strike
  glide: 'a finger pressing the strings behind the bridge: up to a semitone sharp', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press: a sustainer on the strings holds the note as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  space: 'sustain',      // Space and CC64: the damper pedal, sent to the engine
  partPedal: true,       // a continuous pedal rests its felts part way (forte/damper.h)
  controllers: { 67: 'unaCorda' }, // MIDI CC67, the soft pedal: on at 64 and above
  // noteOn's velocity is the hammer's speed in m/s; MIDI velocity / 127 → 0.25 … 6 m/s
  midiVelocity: hammerSpeed,
  main: ['material', 'shape', 'offset', 'roll', 'strikePos', 'hardness'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['sympathy', 'damper', 'bridge', 'soundboard', 'gauge', 'unisonDetune'], // those Basic adds
  faders: ['damper', 'sympathy', 'soundboard', 'hardness', 'strikePos'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/ribbon), built as WebAssembly. A note may
  // offer it its key's voice data, packed by the model on the page's thread (main.js); without
  // it, the engine builds the key itself
  wasm: { name: 'PianoWasmEngine', module: new URL('./ribbon-wasm.js', import.meta.url).href, binary: new URL('../wasm/ribbon.wasm', import.meta.url).href },
  chain: {
    volume: 'volume', room: 'room', venue: 'venue', roomSeconds: 2.2, roomGain: 0.55,
    body: { param: 'soundboard', seconds: 0.4, dry: 0.75, wet: 1.1 }, // the soundboard
    limiter: { threshold: -4, knee: 4, release: 0.2 },
  },
};
