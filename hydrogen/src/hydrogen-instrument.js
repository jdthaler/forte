// hydrogen-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (hydrogen-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './hydrogen-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'hydrogen',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'A hydrogen lamp: the Balmer series',
    'The Lyman series: two octaves and a fourth up',
    'Laser to 12p: a long cascade',
    'A nebula: Case B recombination',
    'A dense plasma (3 × 10¹⁶ cm⁻³): high lines smear',
    'Helium: the yellow D₃ line on the note',
    'Molecular hydrogen: a starlit cloud’s infrared glow',
    'Fine structure, 12 × the real α',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'sustain',                     // Space and CC64: the lamps stay lit after the keys come up
  modWheel: 'density',                  // CC1: the ions' density, which Stark-broadens the lines
  mpe: { bend: 48, slide: true },       // MPE: each lamp's own redshift, and with CC74 its own density
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'its discharge current, up to four times: brighter, broader lines', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'the afterglow when the discharge stops: a slow lift draws it out, a fast one cuts it short', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['gas', 'excitation', 'slowmo', 'temperature', 'window'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['alphaScale', 'laserLevel', 'atoms', 'density', 'caseB', 'glow', 'shutter'], // those Basic adds
  faders: ['shutter', 'glow', 'laserLevel', 'temperature', 'density'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/hydrogen), built as WebAssembly
  wasm: { name: 'HydrogenWasmEngine', module: new URL('./hydrogen-wasm.js', import.meta.url).href, binary: new URL('../wasm/hydrogen.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
