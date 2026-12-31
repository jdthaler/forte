// saw-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (saw-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './saw-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'saw',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Bowed saw',
    'Saws in a cathedral: a wordless choir',
    'One saw, sliding slowly from note to note',
    'Struck with a felt mallet',
    'Struck once, then bent: one ring, many notes',
    'Flying saucer: long swoops, a wide fast shake',
    'Bent into a J: no inflection, no note',
    'Whistling blade: every note jumps up a tenth',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8 (past a real saw's two octaves, a bigger or smaller blade)
  space: 'sustain',                     // Space and CC64: the hand stays off the blade, so a note rings on after its key
  modWheel: 'vibrato',                  // CC1: the knee shaking the handle, from still (wheel at rest) up
  // MPE: a note bends as the player bends the blade, four octaves; CC74 shakes its own vibrato;
  // its pressure presses the bow harder
  mpe: { bend: 48, slide: true },
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'the bow presses harder', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ force: P.force * (1 + x) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how the bow leaves the blade: a fast lift springs it clear and the trapped note rings on, a slow one drags it off, damping the blade', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['excite', 'shape', 'bend', 'vibrato', 'force'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['place', 'mode', 'glide', 'vibRate', 'speed', 'contact', 'ring'], // those Basic adds
  faders: ['bend', 'force', 'place', 'speed', 'vibrato'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/saw), built as WebAssembly
  wasm: { name: 'SawWasmEngine', module: new URL('./saw-wasm.js', import.meta.url).href, binary: new URL('../wasm/saw.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
