// organista-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (organista-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS, RANGE } from './organista-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'organista',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Viola organista',
    'Cathedral strings: every note lingers',
    'Sul ponticello: wheel near the bridge',
    'Sul tasto: far from the bridge, soft and flutey',
    'Pulsing chords: three treadle strokes a second',
    'Dampers lifted: sympathetic strings',
    'Surface sound: too little force',
    'Raucous: too much force',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: RANGE,                         // MIDI keys: A0–D7, 21–98
  space: 'hold',                        // Space and CC64 latch the keys down; the host sends the noteOffs on release
  modWheel: 'speed',                    // CC1: the treadle, the instrument's swell (Helmholtz amplitude ∝ v_B)
  mpe: { bend: 12, slide: { param: 'beta', max: 0.06 } }, // MPE: a key's own bend slides its bridge alone, an octave either way; its slide moves where the wheel bows it, towards the bridge
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'presses the string harder onto the wheel', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ force: P.force * (1 + 0.4 * x) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast the key lifts the string off the wheel: 60 ms for a slow lift, the tone thinning as it goes, 4 ms for a fast one', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['speed', 'treadle', 'force', 'beta', 'mus'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['mud', 'memory', 'losses', 'mobility', 'boardEta', 'damper'], // those Basic adds
  faders: ['force', 'treadle', 'grain', 'beta', 'speed'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/organista), built as WebAssembly
  wasm: {
    name: 'OrganistaWasmEngine',
    module: new URL('./organista-wasm.js', import.meta.url).href, binary: new URL('../wasm/organista.wasm', import.meta.url).href,
  },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
