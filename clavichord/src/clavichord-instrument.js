// clavichord-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (clavichord-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './clavichord-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'clavichord',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Unfretted: two strings to every key',
    'Bebung: the finger rocks the key',
    'Singing slow movement: long notes, wide bebung',
    'Heavy touch: pressed sharp',
    'Fretted in ¼-comma meantone, at A = 415 Hz',
    'After Hass, Hamburg 1743: 4′ strings in the bass',
    'No listing: the afterlengths ring',
    'Electric clavichord: a pickup on the bridge',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: A0–C8
  compass: { keys: [29, 89], param: 'fullRange' }, // FF–f³, until Full range opens the rest
  space: 'hold',                        // Space and CC64 hold the keys down (a clavichord has no dampers to lift)
  modWheel: 'bebung',                   // CC1: the Bebung's depth
  // MPE: the only way to bend a clavichord's note is to press it: a note's own bend presses its key
  // (up only, a semitone's bend as hard as full pressure); the slide sets the note's own Bebung, its
  // pressure how hard its key is held.
  mpe: { bend: 1, press: true, slide: true },
  glide: 'the finger rocking onto the key, as Press does: the note goes sharp', // what a note's own bend does
  aftertouch: 'the tangent presses harder: the note goes sharp', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ press: P.press * (1 + 1.5 * x) }), glide: (s, P) => ({ press: P.press * (1 + 1.5 * Math.min(1, Math.max(0, s))) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast the tangent leaves the strings', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['press', 'bebung', 'rate', 'fretting', 'listing'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['mass', 'octave', 'detune', 'loss', 'soundboard'], // those Basic adds
  faders: ['rate', 'listing', 'detune', 'press', 'bebung'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/clavichord), built as WebAssembly
  wasm: { name: 'ClavichordWasmEngine', module: new URL('./clavichord-wasm.js', import.meta.url).href, binary: new URL('../wasm/clavichord.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
