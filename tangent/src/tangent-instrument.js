// tangent-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (tangent-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS, LO, HI, KEY_MIN, KEY_MAX } from './tangent-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'tangent',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'D6: both pickups, medium and treble',
    'Funk: upper pickup, brilliant, muted',
    'Half-muted: a palm barely on the strings',
    'Thin: pickups out of phase',
    'Finger bass: soft tab, a touch of mute',
    'Soft tips: lean on a key and it bends far',
    'No yarn: release rings a minor third down',
    'Pickup at half the string: no even partials at C4',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [KEY_MIN, KEY_MAX],            // MIDI keys: A0–C8, 21–108
  compass: { keys: [LO, HI], param: 'fullRange' }, // the D6's F1–E6, 29–88, until Full range opens the rest
  space: 'sustain',                     // Space and CC64: sent to the engine, which reads it as the mute bar
  mpe: { bend: 2, press: true, slide: { param: 'mute', max: 1, oneWay: true } }, // a note's own bend presses its key as the wheel does: up to 2 semitones, tens of cents; its slide lays the mute bar's felt on its strings alone, up or down the key alike (there is no less felt than none)
  aftertouch: 'the tangent presses harder: the pitch rises', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ press: P.press + 12 * x }), glide: (s, P) => ({ press: P.press + 12 * Math.min(1, Math.max(0, s / 12)) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast the tangent leaves the string: a fast lift pulls it off sharply, with its thwack; a slow one eases it off', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['pickup', 'soft', 'medium', 'treble', 'brilliant', 'gap', 'mute'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['muteX', 'press', 't60', 'gain', 'xUpper'], // those Basic adds
  faders: ['mute', 'press', 'hf', 'xUpper', 'gain'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/tangent), built as WebAssembly
  wasm: { name: 'ClavierWasmEngine', module: new URL('./tangent-wasm.js', import.meta.url).href, binary: new URL('../wasm/tangent.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
