// arc-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (arc-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './arc-params.js';
import { KEY_LO, KEY_HI } from './arc-model.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// The capacitor bank the engine plays from: each key's capacitor, cut for its sounding note or by
// Kelvin's formula. The talking arc plays none (its transformer replaces the coil), so the bank is
// always cut for the arcs' circuit (bankParams).
export const bankParams = (P) => (P.mode === 'talk' ? { ...P, mode: 'mono' } : P);

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'arc',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Duddell’s singing arc',
    'Arc strings: four lamps that swell in',
    'Six lamps: play chords, one arc a key',
    'Poulsen’s radio arc, slowed to sound: it snarls',
    'Eight amperes: a louder arc, a second to wake',
    'Buzzing: the arc goes out and re-strikes',
    'Slow column (τ 150 µs): the top keys fall silent',
    'Simon’s talking arc',
  ],
  keep: ['volume', 'room', 'venue', 'dist', ...TUNING_KEEP],  // kept when a preset is chosen
  range: [KEY_LO, KEY_HI],           // MIDI keys: A0–C8, 21–108
  space: 'hold',                     // Space and CC64 latch the keys down; the host sends the noteOffs on release
  modWheel: { param: 'current', max: 8 }, // CC1: the arc current, up to where a new note still speaks within about a second
  mpe: { bend: 12, slide: { param: 'gap', max: 6 } }, // MPE: a key's own bend slides its arc's core (one arc: the newest key's); the newest key's slide sets the electrode gap, its press the current (one supply)
  aftertouch: 'the arc current, from the newest note: up to twice the knob’s, a louder arc', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: { of: 'newest', at: (x, P) => ({ current: Math.min(20, P.current * (1 + x)) }) }, slide: { of: 'newest' } }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast the key’s contacts part: a slow lift lets the spark die away in a long hiss, a fast one snaps them open', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  strike: 'how hard the key closes its contact: a soft key eases it shut and the note swells in later, a hard one jolts the circuit and it sounds at once', // what velocity does, where it isn't how loud (shared/rise.js)
  main: ['current', 'voice', 'mode', 'arcs', 'gap', 'restrike'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['tau', 'hiss', 'coil', 'coilR', 'tune', 'dist'], // those Basic adds
  faders: ['hiss', 'tau', 'dist', 'gap', 'current'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/arc), built as WebAssembly. It cuts its own
  // bank (each key's on its first note), or plays the one the page offers with a note (arc-wasm.js)
  wasm: { name: 'ArcWasmEngine', module: new URL('./arc-wasm.js', import.meta.url).href, binary: new URL('../wasm/arc.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
