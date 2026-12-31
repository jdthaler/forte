// trautonium-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (trautonium-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './trautonium-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'trautonium',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Trautonium (Trautwein, 1930)',
    'Cello on one wire',
    'Mixtur: the undertones ÷2 ÷3 ÷4 ÷5',
    'Undertones ÷4 ÷5 ÷6: every key a minor chord',
    'Vowel “ah” (700 Hz and 1.1 kHz)',
    'Bird screams, after Sala’s for The Birds (1963)',
    'Wing beats: slow pulses ring the circuits',
    'Weak sync: the dividers slip',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', 'swell', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'hold',                        // Space and CC64 latch the keys down: a finger kept on the wire
  // CC1: the first resonant circuit's tuning, from its default (wheel at rest) up: a vowel sweep
  modWheel: 'f1',
  // MPE: a finger rolls and slides along the wire, so a note bends as far as a ribbon (four octaves);
  // CC74 tunes its own first circuit; its pressure presses its wire harder
  mpe: { bend: 48, slide: true },
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'presses the wire harder onto the rail: louder', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'how fast the finger leaves the wire: a slow lift eases off as the contact resistance rises, so the pitch slides down; a fast one lets go at once', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  controllers: { 11: 'swell' },          // MIDI CC11, the expression pedal: the 1930 instrument's volume pedal
  main: ['swell', 'mode', 'glide', 'div1', 'sub1', 'f1', 'f2'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['div2', 'sub2', 'sync', 'q1', 'q2', 'dry', 'master', 'press'], // those Basic adds
  faders: ['sync', 'q1', 'q2', 'f2', 'f1'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/trautonium), built as WebAssembly
  wasm: { name: 'TrautoniumWasmEngine', module: new URL('./trautonium-wasm.js', import.meta.url).href, binary: new URL('../wasm/trautonium.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
