// windharp-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound.

import { U_REF, U_MAX, noteName } from './windharp-model.js';
import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const dB = (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB`;
const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'];

export const GROUPS = [
  {
    title: 'Wind',
    params: [
      { id: 'wind', label: 'Wind speed', perform: true, min: 1, max: U_MAX, def: U_REF, step: 0.02, fmt: (v) => `${v.toFixed(2)} m/s`,
        hint: `Every key sounds its note at ${U_REF} m/s. More wind lifts it to its next harmonics, less brings it down: a key has several strings, thicker and thinner, and where one lets go another takes over. The note falls quiet only where they don’t reach the next harmonic, at 3.3 and 4.6 m/s to begin with. In light air the top keys stop (Re under 47). The mod wheel and aftertouch blow harder.` },
      { id: 'gust', label: 'Gustiness', perform: true, min: 0, max: 0.3, def: 0, step: 0.005, fmt: (v) => (v === 0 ? 'steady' : `${(v * 100).toFixed(1)} % rms`),
        hint: 'Turbulence in the wind (its intensity, σ_u/U). Notes swell and fade as the gusts pass from one string of a key to the next; in strong gusts they also climb and fall between harmonics, the Aeolian harp’s sound.' },
      { id: 'gustTime', label: 'Gust time scale', min: 0.3, max: 6, def: 1.5, log: true, fmt: (v) => `${v.toFixed(2)} s`,
        showIf: (P) => P.gust > 0, hint: 'How long a gust lasts (the turbulence’s integral time scale). Faster eddies are weaker, falling as f^−5/3.' },
    ],
  },
  {
    title: 'Strings',
    params: [
      { id: 'tuning', label: 'Tuning', type: 'select', def: 'keys', options: [['keys', 'Each key’s strings cut for its note'], ['unison', 'Kircher: all strings in unison, gauges differ']],
        shortLabels: ['Per key', 'Unison'],
        hint: `Each key cut for its note: its strings sound the note on harmonic n₀ at ${U_REF} m/s. Kircher’s harp: every string is tuned to the same note and only its thickness differs, so each key sounds the harmonic of the unison nearest its own note. Low keys share one: up to six semitones above the unison they all sound the unison itself.` },
      { id: 'n0', label: 'Sounding harmonic n₀', min: 2, max: 6, def: 3, step: 1, fmt: (v) => `${ORD[v]} harmonic`, showIf: (P) => P.tuning === 'keys',
        hint: 'Which harmonic of each string sounds the key’s note at the reference wind: its fundamental is the note ÷ n₀. Higher n₀ puts the harmonics closer together, so a change of wind moves the note by smaller intervals.' },
      { id: 'unison', label: 'Unison note', min: 43, max: 67, def: 55, step: 1, fmt: (v) => noteName(v), showIf: (P) => P.tuning === 'unison',
        hint: 'The fundamental every string of Kircher’s harp is tuned to. The keys sound its harmonics.' },
      { id: 'q', label: 'String Q', min: 100, max: 3000, def: 500, log: true, fmt: (v) => `${v.toFixed(0)}`,
        hint: 'The string’s own losses (ζ = 1/2Q). Less damping locks harder and louder (the mass–damping, or Skop–Griffin, parameter falls) and rings longer after the shutter closes.' },
      { id: 'mass', label: 'String mass (winding)', min: 1, max: 8, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)} (m* = ${(744 * v).toFixed(0)})`,
        hint: 'A metal winding makes the string heavier without thickening it (tension rises to keep the pitch). The mass ratio m* grows: lock-in narrows, the wake grows the string more slowly and its swing falls.' },
    ],
  },
  {
    title: 'Shutters',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => `${v.toFixed(2)} · opens ${(100 * (0.4 + 0.6 * v)).toFixed(0)} % in ${(300 * (1 / 30) ** v).toFixed(0)} ms`,
        hint: 'How far and how fast a key slides its shutter open along its strings. A soft touch bares 40 % of them to the wind and sounds about 8 dB quieter than a hard one, which bares them all; opened slowly, the note starts later and more gently.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.25, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: dB },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Aeolian harp: a steady wind', p: {} },
    { name: 'Lullaby breeze: high harmonics, barely moving', p: { n0: 4, gust: 0.012, gustTime: 6, velocity: 0.1, q: 900 } },
    { name: 'Haunted choir: slow gusts, close harmonics', p: { q: 2000, gust: 0.05, gustTime: 3, n0: 5, mass: 2, room: 0.6, venue: 'cathedral' } },
    { name: 'Cloister: low harmonics under stone vaults', p: { n0: 2, gust: 0.03, gustTime: 4, venue: 'cathedral', room: 0.6, q: 700 } },
    { name: 'Heavy wires humming on the sixth harmonic', p: { n0: 6, q: 1500, mass: 5, gust: 0.015, gustTime: 5 } },
    { name: 'Each gust a phrase: swells six seconds long', p: { gust: 0.09, gustTime: 6, q: 800 } },
    { name: 'A still night: the strings sink an octave', p: { n0: 2, wind: 2.1, q: 2000, gust: 0.06, gustTime: 3 } },
  ]),
  ...under('Harps of the past', [
    { name: 'Kircher’s harp: one note’s harmonics', p: { tuning: 'unison', unison: 48, q: 600, gust: 0.02, gustTime: 3 } },
    { name: 'Kircher’s harp on G2, in gusts', p: { tuning: 'unison', unison: 43, gust: 0.1, q: 1000 } },
    { name: 'Jones of Nayland’s harp: gut in a low unison', p: { tuning: 'unison', unison: 43, gust: 0.03, gustTime: 3 } },
    { name: 'Unison harp on C4: the keys pick harmonics', p: { tuning: 'unison', unison: 60, q: 700, gust: 0.02 } },
    { name: 'Iron wire, like Thoreau’s telegraph harp', p: { mass: 6.8, q: 1200, n0: 6, gust: 0.01, gustTime: 4 } },
  ]),
  ...under('The wind', [
    { name: 'A gusty evening: the notes swell and fade', p: { gust: 0.06, gustTime: 1.2 } },
    { name: 'Gusts up and down the harmonics: bugle calls', p: { n0: 4, gust: 0.2, gustTime: 5, q: 1200, wind: 4.5 } },
    { name: 'Unison harp in a draught: notes come and go', p: { tuning: 'unison', gust: 0.1, gustTime: 4, q: 500 } },
    { name: 'Wind rising: the treble leaps an octave', p: { n0: 2, wind: 7.6, q: 250, gust: 0.03, gustTime: 4 } },
    { name: 'Wind up to 5.1 m/s: every key hops a fourth', p: { wind: 5.1, q: 300 } },
    { name: 'Wind down to 2.8 m/s: a fifth lower', p: { wind: 2.82, q: 900 } },
    { name: 'Light air: strings fall to lower harmonics', p: { wind: 2.69, gust: 0.03, q: 2000 } },
    { name: 'A storm in the strings', p: { wind: 6.5, gust: 0.15, gustTime: 2, q: 1500, mass: 2, n0: 6 } },
    { name: 'A gale: every string hunting for a harmonic', p: { wind: 6, gust: 0.25, gustTime: 0.8, q: 1500, n0: 6 } },
  ]),
  ...under('The strings', [
    { name: 'Close harmonics: tuned on the 6th', p: { n0: 6 } },
    { name: 'Low harmonics: tuned on the 2nd', p: { n0: 2 } },
    { name: 'Heavy wound strings: slow to wake', p: { mass: 6 } },
    { name: 'Lightly damped strings: loud, sticky lock-in', p: { q: 2000 } },
    { name: 'Dead strings: they sound only while it blows', p: { q: 140 } },
    { name: 'Dry strings: quick to start, quick to stop', p: { q: 120, n0: 2 } },
    { name: 'Heavy and nearly lossless: a slow giant', p: { mass: 4, q: 2000 } },
    { name: 'On the 7th harmonic: a third no piano has', p: { n0: 6, wind: 4.73 } },
  ]),
];
