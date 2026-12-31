// blackhole-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (ringdown-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS, KEY_LO, KEY_HI } from './ringdown-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['lift'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'blackhole',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'GW150914-like remnant (a = 0.69, q = 1.2)',
    'GW150914 whole: inspiral, merger, ringdown',
    'GW190412: 30 + 8 Suns, two octaves of chirp',
    'Schwarzschild (a = 0): two cycles and gone',
    'A hammered bell: every mode at the peak',
    'Near-extremal (a = 1 − 10⁻⁴): a harmonic bell',
    'Seen edge-on (ι = 90°): the right channel falls silent',
    'Horizon chord: the note, its fifth, its octave',
  ],
  keep: ['volume', 'room', 'venue', 'tone', 'stereo', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_LO, KEY_HI],                    // MIDI keys: A0–C8, 21–108
  space: null,                                // a ringdown has no damper; nothing to hold
  modWheel: 'spinU',                          // CC1: the spin, from its default up to 1 − 10⁻⁶
  mpe: { bend: 0.3, slide: true },             // MPE: a note's slide is its own hole's spin, at the merger; its bend is the remnant's recoil (a Doppler shift)
  glide: 'the remnant’s recoil toward us or away: a Doppler shift, up to 30 cents', // what a note's own bend does
  aftertouch: 'matter streaming in: a firm press holds the hole ringing, as loud as the press', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'a fast lift sets off a second, smaller merger: a black hole of half the mass rings down an octave up', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  midiVelocity: (v) => v ** 1.5,              // MIDI velocity / 127 → the engine's
  keyVelocity: 1,                             // the velocity the computer keys play (no velocity parameter)
  main: ['spinU', 'massRatio', 'inclination', 'inspiral'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['inspiralOct', 'overtones', 't0', 'retrograde', 'tone', 'stereo'], // those Basic adds
  faders: ['massRatio', 'inclination', 'overtones', 'tone', 'spinU'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine, in C++ (native/instruments/blackhole), built as WebAssembly: it builds each key's
  // voice (its modes, and chirp) from the QNM table and the parameters as the note starts
  wasm: { name: 'BlackholeWasmEngine', module: new URL('./blackhole-wasm.js', import.meta.url).href, binary: new URL('../wasm/blackhole.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue', roomSeconds: 2.2, tone: 'tone' },
};
