// cyclotron-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (cyclotron-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './cyclotron-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'cyclotron',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'A bunch winds up',
    'No charge: it never turns',
    'A sharp oval that keeps turning',
    'Beads that swirl and merge',
    'IsoDAR: a tiny, tight bunch',
    'Out in the spiral arms',
    'Slow strings',
    'Opening brass',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'sustain',                     // Space and CC64: keeps released beams circling (the septum stays out)
  modWheel: 'probe',                    // CC1: the probe, from where it stands outward
  // MPE: a note's bend is its own magnet's field; its slide its own probe, outward up the key and inward down it
  // (not quite so far: a slide as far either way would be added to the control, shared/midi.js)
  mpe: { bend: 48, slide: { param: 'probe', max: 40, min: -30 } },
  aftertouch: 'more beam: a louder note that winds up sooner', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'how fast the septum moves in: a slow lift peels the beam off gently, a fast one kicks it out', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['current', 'length', 'climb', 'grow', 'probe'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['edge', 'width', 'extract', 'slit', 'spacing'], // those Basic adds
  faders: ['current', 'edge', 'length', 'probe', 'grow'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/cyclotron), built as WebAssembly
  wasm: { name: 'CyclotronWasmEngine', module: new URL('./cyclotron-wasm.js', import.meta.url).href,
    binary: new URL('../wasm/cyclotron.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
