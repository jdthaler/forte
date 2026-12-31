// brass-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (brass-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './brass-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };
export { HORNS } from './brass-params.js';

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'brass',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Tenor trombone',
    'Trumpet',
    'Flugelhorn ballad: soft breath, no edge',
    'Plunger half closed: wah',
    'Trombone chorale in a cathedral',
    'Trombone fortissimo: shock waves',
    'The same fortissimo, linear air: never brassy',
    'As brassy as it gets: wide bell, double shocks',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8 (past each horn's compass, the same horn built bigger or smaller by octaves)
  space: 'hold',                        // Space and CC64 latch the keys down (a horn has no damper: the note lasts as long as the breath)
  modWheel: 'plunger',                  // CC1: the plunger mute over the bell (wah)
  mpe: { bend: 12, slide: true },       // MPE: a note's own bend moves its slide (and the lips with it); CC74 its own plunger
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'blows harder, up to half as hard again', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: (x, P) => ({ breath: P.breath * (1 + 0.5 * x) }) }, // what those come to on a control, for its mark (shared/moves.js)
  lift: 'how the breath stops: a slow lift tapers the note, a fast one is a tongue stop', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['horn', 'breath', 'lipTension', 'plunger', 'shock'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['bellSize', 'lipQ', 'tongue'], // those Basic adds
  faders: ['shock', 'lipTension', 'tongue', 'breath', 'plunger'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/brass), built as WebAssembly
  wasm: { name: 'BrassWasmEngine', module: new URL('./brass-wasm.js', import.meta.url).href, binary: new URL('../wasm/brass.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
