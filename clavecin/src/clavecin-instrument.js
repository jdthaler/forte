// clavecin-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (clavecin-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './clavecin-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

export const KEY_LO = 72, KEY_HI = 96;   // c²–c⁴: two octaves of bell pairs
export const KEY_MIN = 21, KEY_MAX = 108; // A0–C8, with the full range open

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['press'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'clavecin',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF),  // its presets, with Press off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Delaborde’s clavecin, the globe kept turning',
    'Shimmer: strokes that melt into one chord',
    'Electric carillon: big clappers, bells below c²',
    'Franklin’s house bells (1752): a thundercloud',
    'The Oxford Electric Bell (1840): slow taps',
    'Charged once, then played: it runs down',
    'Three strokes a second: count them',
    'Past 18.5 kV: sparks jump, the bells fall silent',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_MIN, KEY_MAX],               // MIDI keys: all 88, A0–C8
  compass: { keys: [KEY_LO, KEY_HI], param: 'fullRange' }, // c²–c⁴ until Full range opens the rest
  space: 'hold',                           // Space and CC64 latch the keys down (the levers stay on earth); the host sends the noteOffs on release
  modWheel: 'globe',                       // CC1: how fast the globe is turned
  mpe: { bend: 0.1, slide: { param: 'leverGap', max: 0.0035 } }, // MPE: a key's own bend, its pair swinging on their wires (a Doppler shift, ten cents at most); its slide holds its lever short of earth
  glide: 'the pair swinging on their wires toward you or away: a Doppler shift of a few cents', // what a note's own bend does
  strike: 'how fast the key brings its lever to earth: a soft key starts the tremolo up to a sixth of a second later', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'the globe turned harder: a low charge revived, a full one pushed a little up', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: { of: 'newest', at: (x, P) => ({ globe: P.globe + 2e-6 * x }) } }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast the lever falls back as the key comes up: a slow lift lets the tremolo run on a moment longer', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['globe', 'jar', 'limit', 'gap', 'strike'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['ball', 'leak', 'unison', 'eta', 'bounce', 'leverGap'], // those Basic adds
  faders: ['globe', 'limit', 'gap', 'leverGap', 'unison'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/clavecin), built as WebAssembly
  wasm: { name: 'ClavecinWasmEngine', module: new URL('./clavecin-wasm.js', import.meta.url).href, binary: new URL('../wasm/clavecin.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
