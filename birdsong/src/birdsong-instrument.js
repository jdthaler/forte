// birdsong-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (birdsong-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './birdsong-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'birdsong',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Canary whistle (Hopf onset)',
    'Canary trill: a mini-breath a syllable',
    'Zebra finch: born at zero frequency (SNILC)',
    'Hermit thrush: flute tones, just intonation',
    'A crow’s caw',
    'Whistling lead: a slow breath and a vibrato',
    'Dawn chorus: hold a high chord',
    'Warble at 40 a second: a wobble becomes a colour',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'hold',                        // Space and CC64 hold the keys down: the bird keeps singing
  // CC1: the syllable rate, from its default (wheel at rest) up
  modWheel: 'rate',
  // MPE: a note bends as the labial muscles retune it (two octaves); CC74 sets its own syllable rate;
  // its pressure is a harder breath
  mpe: { bend: 24, slide: true },
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a harder breath, which sharpens the note', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ drive: P.drive * (1 + 0.5 * x) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast the air sacs empty: a slow lift lets the song fall away, a fast one clips it', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['syllable', 'tension', 'drive', 'rate', 'sweep'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['track', 'inhale', 'exhale', 'duty', 'noise', 'trachea', 'oec', 'q'], // those Basic adds
  faders: ['drive', 'sweep', 'trachea', 'tension', 'rate'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/birdsong), built as WebAssembly
  wasm: { name: 'BirdsongWasmEngine', module: new URL('./birdsong-wasm.js', import.meta.url).href, binary: new URL('../wasm/birdsong.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
