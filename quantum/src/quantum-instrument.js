// quantum-instrument.js — the instrument without its page: everything a host needs
// to play it. The page (quantum-main.js), the Node tools and tests, and the native
// plugins (tools/gen-native-params.mjs) all start here. No DOM, no Web Audio.

import { GROUPS, DEFAULTS, PRESETS } from './quantum-params.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { EXPRESSION } from '../../shared/expression.js';

export { GROUPS, DEFAULTS, PRESETS };

// The highest Bohr line a packet keeps: 20 kHz, or 0.45 fs at a low sample rate.
export const fMax = (fs) => Math.min(20000, 0.45 * fs);

/** @type {import('../../shared/types.js').Instrument} */
export const INSTRUMENT = {
  id: 'quantum',
  groups: [...GROUPS, EXPRESSION], // then the Expression switches: Strike, Glide, Slide, Press, Lift (shared/expression.js)
  presets: PRESETS,
  picks: [ // the eight its menu opens on, and its README's Where to start
    'Square well, revivals on the beat',
    'Morse molecule: octave echoes at T_rev/4',
    'Rydberg atom: revivals and a super-revival (C3)',
    'Bouncing atom on a mirror',
    'Harmonic oscillator: never dephases',
    'Dotted-eighth echoes at 120 BPM',
    'Fixed n̄: chords revive in polyrhythm',
    'Dephasing: no way back',
  ],
  keep: ['volume', 'room', 'venue', 'velocity', ...TUNING_KEEP], // kept when a preset is chosen
  range: [21, 108],                     // MIDI keys: A0–C8
  space: 'sustain',                     // Space and CC64: a damper pedal, sent to the engine
  modWheel: 'dephase',                  // CC1: dephasing, from its default up to its maximum
  mpe: { bend: 12, way: 'up', slide: true }, // MPE: a note's slide is the noise on its own well; its bend squeezes the well
  glide: 'squeezing the well: its levels, and the pitch, rise', // what a note's own bend does
  strike: 'how loud the note starts; a press then sets the level it holds at', // what velocity does, where it isn't how loud (shared/rise.js)
  aftertouch: 'a firm press holds the pump on: the packet holds at the press’s level', // what pressing into a held key does (aftertouch, MPE pressure: a Seaboard's Press)
  lift: 'how fast the atom is ionised: a fast lift ends the note in up to a quarter of the Release time, a slow one lets it ring up to four times as long', // what a slow or a fast release does (release velocity: a Seaboard's Lift)
  main: ['detector', 'dephase', 'potential', 'nbar', 'sigma', 'beats'], // Minimal's controls, which its page opens on (shared/layout.js)
  basic: ['eta', 'T1', 'release', 'lock', 'bpm', 'ramsey', 'ramseyDetune', 'ramseyPhase'], // those Basic adds
  faders: ['nbar', 'sigma', 'T1', 'ramseyDetune', 'dephase'], // a Seaboard RISE's faders 1–3, then its XY pad's X and Y (shared/midi.js)
  // the engine: the physics in C++ (native/instruments/quantum), built as WebAssembly. Each note's
  // packet (~1 ms) is computed off the audio thread, by the page's WebAssembly model, and sent with
  // the noteOn (the page's noteData)
  wasm: { name: 'QuantumWasmEngine', module: new URL('./quantum-wasm.js', import.meta.url).href, binary: new URL('../wasm/quantum.wasm', import.meta.url).href },
  chain: { volume: 'volume', room: 'room', venue: 'venue' },
};
