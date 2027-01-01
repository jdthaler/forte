// glass-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (glass-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './glass-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'glass',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Franklin’s armonica',
    'Glass choir in a cathedral',
    'Musical glasses tuned with water, pre-Franklin',
    'Lazy treadle: a slow warble',
    'Bowls half full of water',
    'Dry fingers: no grip',
    'Finger lifted: the note circles round you',
    'Pressing hard: the bass bowls squeal',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: A0–C8
  compass: { keys: [53, 93], param: 'fullRange' }, // F3–A6 (Franklin: 37 bowls, G3–G6), until Full range opens the rest
  space: 'hold',                        // Space and CC64 latch the keys down; the host sends the noteOffs on release
  // CC1: treadle speed, from the default (wheel at rest) to 0.8 rev/s: louder (the rim moves
  // faster) and a faster warble. Not the slider's full 3 rev/s: at the default pressure the big
  // bowls no longer speak to a gentle touch from about 0.9 rev/s, nor to a firm one from 1.
  modWheel: { param: 'speed', max: 0.8 },
  // MPE: each note's own bend retunes its bowl alone, as the wheel retunes them all (±4 octaves);
  // its slide moves its finger down the bowl's wall from the rim, as it sings.
  mpe: { bend: 48, slide: { param: 'rub', max: 5 } },
  strike: 'how soon the note speaks; a press makes it swell faster, hardly louder', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'the finger presses harder on the glass', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ press: P.press * (1 + x) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how fast the finger leaves the glass: a slow lift drags off it, damping the bowl; a fast one leaves it ringing', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['press', 'speed', 'wet', 'rub', 'water'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['v0', 'rough', 'treadle', 'split', 'loss'], // those Basic adds
  faders: ['wet', 'treadle', 'water', 'press', 'speed'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/glass), built as WebAssembly
  wasm: { name: 'ArmonicaWasmEngine', module: new URL('./glass-wasm.js', import.meta.url).href, binary: new URL('../wasm/glass.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
