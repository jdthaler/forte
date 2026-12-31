// ondes-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (ondes-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './ondes-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'ondes',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Ondes Martenot (principal and palme)',
    'Creux on the ribbon, singing into the palme',
    'Like a theremin: long slides, a wide vibrato',
    'Palme: the strings ringing',
    'Résonance: chirping springs behind the note',
    'Métallique: a bronze halo round every note',
    'Struck harp: short notes, strings that ring on',
    'Strong pulling: the low notes buzz',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'hold',                        // Space and CC64 latch the keys down: the intensity key stays pressed
  // CC1: the finger rocking the key from side to side, from none (wheel at rest) up
  modWheel: 'vibrato',
  // MPE: a finger slides as the ring slides along the ribbon, so a note bends four octaves; CC74
  // rocks its own key; its pressure presses the intensity key harder
  mpe: { bend: 48, slide: true },
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'presses the intensity key harder: louder', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'how the intensity key lets go: a slow lift fades the note, a fast one cuts it', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['mode', 'glide', 'vibrato', 'tO', 'tC', 'tg', 'tG', 'tN', 'octave'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['souffle', 'dP', 'dR', 'dM', 'dPalme'], // those Basic adds
  faders: ['pull', 'octave', 'souffle', 'balance', 'vibrato'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/ondes), built as WebAssembly
  wasm: { name: 'OndesWasmEngine', module: new URL('./ondes-wasm.js', import.meta.url).href, binary: new URL('../wasm/ondes.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
