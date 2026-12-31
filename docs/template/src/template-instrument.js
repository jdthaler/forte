// template-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (template-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './template-params.js';
import { TUNING_KEEP } from '../../../shared/tuning.js';
import { EXPRESSION } from '../../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'template',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  // picks: [ … ], // an instrument names the eight presets its menu opens on, with a line on each in its README's Where to start
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'sustain',                     // Space and CC64: a damper pedal, sent to the engine
  main: ['mallet', 'strike', 't60', 'damping', 'stretch'], // the controls its page opens on: the real instrument's own, then what most changes its physics: Minimal, about one row, after the volume (shared/layout.js)
  basic: ['room', 'venue'], // what Basic adds to them: the next few a player would reach for; Advanced shows every control
  faders: ['t60', 'damping', 'stretch', 'mallet', 'strike'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/template), built as WebAssembly
  wasm: { name: 'TemplateWasmEngine', module: new URL('./template-wasm.js', import.meta.url).href, binary: new URL('../wasm/template.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
