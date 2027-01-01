// telharmonium-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (telharmonium-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './telharmonium-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'telharmonium',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Telharmonic Hall, 1906: flute and oboe',
    'Clarinet: the odd harmonics',
    'The first machine, 1901: play in F or B♭',
    'Tempered thirds on the same stops: they beat',
    'Pierce’s just thirds and sevenths: no beats',
    'At the Café Martin: 2 km of cable down Broadway',
    'Robbing: soft stops, many notes',
    'No ground tone: the ear supplies it (Hope-Jones)',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', 'swell', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: all 88, A0–C8
  space: 'hold',                        // Space and CC64 hold the keys down (the relays stay closed): the Telharmonium had no damper
  modWheel: 'swell',                    // CC1 opens the swell pedal from where it rests
  controllers: { 11: 'swell' },         // MIDI CC11, the expression pedal: the electrical swell
  // MPE: every alternator on a shaft turns with the motor, so no note bends alone (the newest held
  // key's bend turns the motor's field rheostat: the whole machine); a note's slide sets how many
  // harmonics its relay draws; its pressure presses its own key further in
  mpe: { bend: 2, slide: { param: 'draws', max: 1 } },
  glide: 'the shafts’ speed: the newest note’s bend, through the flywheel', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'presses the key further in: louder', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'how fast the relay opens: a slow lift parts its contacts gently, a softer click; a fast one sharply', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['swell', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['intonation', 'receiver', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'], // those Basic adds
  faders: ['m1', 'm3', 'm5', 'distance', 'swell'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/telharmonium), built as WebAssembly
  wasm: { name: 'TelharmoniumWasmEngine', module: new URL('./telharmonium-wasm.js', import.meta.url).href, binary: new URL('../wasm/telharmonium.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
