// dunes-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (dunes-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './dunes-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'dunes',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Desert sand, very well sorted: in step',
    'Dune bass: a pure hum that stops at once',
    'Al-Askharah, Oman: mixed sand, a smear of pitches',
    'Just under the threshold: it only mutters',
    'Poorly sorted: it only hisses',
    'Damp after rain: the song dies',
    'Short collisions: a buzzing boom',
    'Dumont Dunes’ layer: the waveguide sings',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'hold',                        // Space and CC64 hold the keys down: the avalanche keeps running
  modWheel: 'push',                     // CC1 pushes more sand down the face
  // MPE: a grain's shear rate is set by its size and gravity, so no note bends; each key's avalanche is
  // pushed on its own (CC74 is that key's push) and pressed (its pressure)
  mpe: { bend: 0.5, slide: true },
  glide: 'the avalanche’s shear: its boom a few per cent higher or lower', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'pushes more sand down the face', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ push: Math.max(P.push, x) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast the flow drains when the push stops: a slow lift lets the boom run on, a fast one stops it', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['push', 'theory', 'sorting', 'damp', 'speed'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['hiss', 'layerQ', 'contact', 'stop'], // those Basic adds
  faders: ['sorting', 'damp', 'speed', 'contact', 'push'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/dunes), built as WebAssembly
  wasm: { name: 'DunesWasmEngine', module: new URL('./dunes-wasm.js', import.meta.url).href, binary: new URL('../wasm/dunes.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
