// tonewheel-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (tonewheel-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.
//
// Two things differ from the other instruments:
// - The console (drawbars, percussion, vibrato and Leslie switches, motor) is state beside
//   the parameter groups: P carries it, presets set it (CONSOLE_DEFAULTS in tonewheel-params.js),
//   and the engine keeps its defaults for whatever a host's P leaves out. `console` makes it
//   plugin parameters (CONSOLE in tonewheel-params.js), after the groups'.
// - The tone generator's tables depend on the sample rate; the engine builds them itself from
//   its parameters (tonewheel-model.h, buildGenerator), so setParams is all it needs.

import { GROUPS, DEFAULTS, PRESETS, CONSOLE_DEFAULTS, CONSOLE } from './tonewheel-params.js';
import { KEY_MIN, KEY_MAX } from './tonewheels.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { expression, offInPresets } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS, CONSOLE_DEFAULTS, CONSOLE };

// what makes little sense on it: off by default and in its presets (shared/expression.js)
const OFF = ['glide', 'press'];

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'tonewheel',
  groups: [...GROUPS, expression(OFF)], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: offInPresets(PRESETS, OFF), // its presets, with them off too
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Jazz trio: 88 8000 000, third percussion, fast',
    'Gospel shout: 88 8800 000, Leslie fast',
    'Rock grind: 88 8800 000, overdriven',
    'Theatre organ: tibia with a sob, 00 8240 000',
    'In church: full great with mixture, 23 5767 264',
    'Percussion alone: an electric mallet',
    'Half-pressed keys: a few drawbars on each',
    '5⅓′ and 8′: the ear adds the 16′',
  ],
  keep: ['volume', 'room', 'venue', 'expression', ...TUNING_KEEP], // kept when a preset is chosen; the console, motor on, comes from DEFAULTS
  range: [KEY_MIN, KEY_MAX],              // A0–C8: past the 61-key manual (36–96) the wheels fold back an octave where a drawbar runs out
  lift: 'the key’s speed coming up: a slow lift opens its nine contacts one by one, each with its click; a fast one nearly together', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  space: null,                            // Space and CC64 switch the Leslie fast/slow (the page), not a pedal
  controllers: {
    1: { param: 'leslie', values: ['slow', 'fast'] },  // the mod wheel: Leslie fast from halfway up
    11: 'expression',                                  // MIDI CC11, the expression pedal, across its range
    64: { param: 'leslie', toggle: ['slow', 'fast'] }, // each press of a sustain pedal flips the Leslie
  },
  mpe: { bend: 2, slide: { param: 'travel', max: 0.5 } }, // MPE: the newest held key's own bend turns the motor (one motor: the whole organ); a key's slide holds it part way down
  glide: 'the motor’s speed: the newest note’s bend, the whole organ with it', // what a note's own bend does
  aftertouch: 'the swell pedal: the newest note’s press opens it the rest of the way', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  shows: { press: { of: 'newest', at: (x, P) => ({ expression: P.expression + (1 - P.expression) * x }) } }, // what those come to on a control, for its mark (shared/moves.js)
  console: CONSOLE,                       // the drawbars and switches as plugin parameters
  main: ['drive'], // Minimal's controls, which its page opens on (shared/layout.js), after its console
  basic: ['percLevel', 'balance', 'micSpread', 'leakage'], // those Basic adds
  faders: ['drawbar1', 'drawbar3', 'drawbar4', 'drive', 'expression'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/tonewheel), built as WebAssembly; it takes all
  // of P, the console included
  wasm: { name: 'OrganWasmEngine', module: new URL('./tonewheel-wasm.js', import.meta.url).href, binary: new URL('../wasm/tonewheel.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue', roomSeconds: 1.8 }, // room gain 0.6 × room; the shared limiter
};
