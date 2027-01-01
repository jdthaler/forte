// stickypad-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (stickypad-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './stickypad-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['slide', 'press'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'stickypad',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Pianet T: silicone pads, magnetic pickups',
    'Pianet N: leather pads, electrostatic pickup',
    'Through a valve combo',
    'Reed vibes: limp pads, reeds that ring',
    'Thumb piano: pads near the clamp, dead reeds',
    'Aged pads: the tack has gone',
    'Plate edge level with the reed (odd harmonics)',
    'Poles set close: the reeds hit the magnets',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: A0–C8
  compass: { keys: [36, 96], param: 'fullRange' }, // the Pianet's 61, C2–C7, until Full range opens the rest
  space: 'sustain',                     // Space and CC64: a damper pedal, sent to the engine
  // MPE: a note's own bend stiffens or softens its reed, ±12 semitones (the pad's forces don't
  // scale with it); its own slide moves where its pad grabs the reed, toward the clamp, at the touch
  mpe: { bend: 12, slide: { param: 'grab', max: 0.55 } },
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press: a sustainer on the reed holds the note as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'the pad’s return: a slow lift lets the reed ring on, a fast one slaps the pad back onto it', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['loss', 'drive', 'pickup', 'tack', 'grab'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['rate', 'tipMass', 'gap', 'plateGap', 'offset', 'tone', 'amp'], // those Basic adds
  faders: ['tack', 'gap', 'padC', 'tone', 'drive'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/stickypad), built as WebAssembly
  wasm: { name: 'PianetWasmEngine', module: new URL('./stickypad-wasm.js', import.meta.url).href, binary: new URL('../wasm/stickypad.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
