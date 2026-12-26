// ringdown-params.js — knobs for the black-hole keyboard.
// kind: 'model' → recompute every key's modes; 'engine' → audio thread; 'mix' → Web Audio.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

// spin slider: u = −log10(1 − a), from 0 (Schwarzschild) to 6 (a = 1 − 10⁻⁶)
export const spinFromU = (u) => 1 - 10 ** -u;
export const uFromSpin = (a) => -Math.log10(1 - a);

const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const noteName = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
export const KEY_LO = 21, KEY_HI = 108; // A0–C8: every key of an 88-key keyboard

export function fmtSpin(u) {
  const a = spinFromU(u);
  if (u < 2) return `a = ${a.toFixed(u < 1 ? 3 : 4)}`;
  return `a = 1 − ${(1 - a).toExponential(1).replace('e-', '×10⁻').replace(/⁻(\d)/, (_, d) => '⁻' + '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`;
}

export const GROUPS = [
  {
    id: 'hole', title: 'Black hole',
    params: [
      { id: 'spinU', label: 'Spin', perform: true, kind: 'model', min: 0, max: 6, step: 0.005, def: uFromSpin(0.69), fmt: fmtSpin,
        hint: 'Kerr parameter a = J/M², on a log scale toward extremality. Slow holes go “thud”; near-extremal ones ring like bells. ↑ / ↓ keys, MIDI mod wheel.' },
    ],
  },
  {
    id: 'merger', title: 'How it was struck (a binary merger)',
    params: [
      { id: 'massRatio', label: 'Mass ratio q', kind: 'model', min: 1, max: 20, def: 1.2, log: true, fmt: (v) => `${v.toFixed(2)} : 1`,
        hint: 'Equal masses excite only even-m modes. Lopsided mergers switch on (3,3), about a fifth above the note, and (2,1), below it, and are weaker: 20 : 1 is some 12 dB quieter.' },
      { id: 'inclination', label: 'Viewing inclination ι', kind: 'model', min: 0, max: 180, step: 1, def: 30, fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'Angle between the spin axis and your line of sight. From over a pole (0° or 180°) you hear the (2,2) modes alone, as loud in both ears. From the side (90°) the note is some 10 dB quieter, the other modes stand out more, and the right ear loses the note.' },
      { id: 't0', label: 'Ringdown start', kind: 'model', min: 0, max: 30, step: 0.5, def: 5, fmt: (v) => `${v.toFixed(1)} M after peak`,
        hint: 'Start closer to the merger and the fast-dying overtones (2,2,1), (2,2,2) are still loud, and reshape the first cycle or two; start late and only the plain ring is left. In units of the hole’s mass M: 10 M is 3 ms at middle C.' },
      { id: 'overtones', label: 'Overtone strength', kind: 'model', min: 0, max: 2, step: 0.01, def: 1, fmt: (v) => v.toFixed(2),
        hint: 'How loud the two overtones of the (2,2) mode, (2,2,1) and (2,2,2), start against it. They die three and five times as fast, so they shape only the start: at most spins they partly cancel the note there, a softer onset; close to the limit (a = 0.999 and up) they add to it, a harder one. 0 leaves them out.' },
      { id: 'retrograde', label: 'Counter-rotating modes', kind: 'model', min: 0, max: 1, step: 0.01, def: 0, fmt: (v) => v.toFixed(2),
        hint: 'Modes travelling against the spin (m < 0), weakly excited in aligned mergers.' },
      { id: 'inspiral', label: 'Play the inspiral first (chirp)', perform: true, kind: 'model', type: 'checkbox', def: false,
        hint: 'Plays the binary’s inspiral before the ringdown: the quadrupole chirp, f(t) = f₀(1 − t/τ_c)^(−3/8), rising to the innermost stable orbit, then faster and faster through the plunge and merger into the ring, the LIGO “whoop”. It lasts at most 2 s.' },
      { id: 'inspiralOct', label: 'Inspiral starts', kind: 'model', min: 0.25, max: 3, step: 0.05, def: 1.5,
        fmt: (v) => `${v.toFixed(2)} octaves below ISCO`, showIf: (P) => P.inspiral,
        hint: 'Measured down from the wave frequency at the innermost stable circular orbit, f_ISCO = c³/(6√6 πGM) for the binary’s total mass M. The chirp lasts τ_c ∝ f^(−8/3), capped at 2 s. For the lowest keys the whole inspiral is under 20 Hz: you hear the merger.' },
    ],
  },
  {
    id: 'sound', title: 'Listening',
    params: [
      { id: 'stereo', label: 'Left = h₊, right = h× (polarisations)', kind: 'engine', type: 'checkbox', def: true,
        hint: 'On: the left channel is the wave’s + polarisation and the right its × one, so the viewing inclination is heard in stereo (face-on the two are a quarter cycle apart; edge-on the (2,2) mode has no ×). Off: h₊ in both.' },
      { id: 'releaseMute', label: 'Key release mutes', kind: 'engine', type: 'checkbox', def: false, hint: 'Unphysical, but handy for long near-extremal rings.' },
      { id: 'tone', label: 'Tone (low-pass)', perform: true, kind: 'mix', min: 500, max: 20000, def: 14000, log: true, fmt: (v) => `${(v / 1000).toFixed(1)} kHz`,
        hint: 'The corner of a low-pass on the output: the ring’s upper modes above it fall away. Lower is darker.' },
    ],
  },
  {
    id: 'output', title: 'Output',
    params: [
      { id: 'room', label: 'Room', kind: 'mix', min: 0, max: 1, step: 0.01, def: 0.25, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, kind: 'mix', min: 0, max: 2, step: 0.01, def: 0.8, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const ALL_PARAMS = GROUPS.flatMap((g) => g.params);
export const DEFAULTS = Object.fromEntries(ALL_PARAMS.map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Real black holes', [
    { name: 'GW150914-like remnant (a = 0.69, q = 1.2)', p: {} },
    { name: 'GW150914 whole: inspiral, merger, ringdown', p: { inspiral: true } },
    { name: 'GW190521: 85 + 66 Suns, hardly an inspiral', p: { spinU: 0.5528, massRatio: 1.29, inspiral: true, inspiralOct: 0.25 } },
    { name: 'GW190412: 30 + 8 Suns, two octaves of chirp', p: { spinU: 0.4815, massRatio: 3.6, inclination: 41, inspiral: true, inspiralOct: 2 } },
    { name: 'GW151226 (Boxing Day 2015): a long chirp', p: { spinU: 0.585, massRatio: 1.9, inspiral: true, inspiralOct: 2.4 } },
    { name: 'GW190814: 23 + 2.6 Suns, two seconds of chirp', p: { spinU: 0.1427, massRatio: 9, inspiral: true, inspiralOct: 3 } },
    { name: 'GW231123: 137 + 101 Suns, seen from the side', p: { spinU: 0.7959, massRatio: 1.36, inclination: 74 } },
    { name: 'As fast as a merger leaves it (a = 0.95)', p: { spinU: 1.301, massRatio: 1 } },
    { name: 'If Cygnus X-1 were struck (a = 0.9985)', p: { spinU: 2.8239, inclination: 27.5, massRatio: 20, t0: 10, overtones: 0.4 } },
  ]),
  ...under('Bells to play', [
    { name: 'A long bell with a fifth inside (2 : 3 : 4)', p: { spinU: 5.8, massRatio: 16, inclination: 65, t0: 12, overtones: 0.3 } },
    { name: 'Soft mallets (a = 0.999): dark and round', p: { spinU: 3.2, massRatio: 2, inclination: 50, t0: 16, overtones: 0, tone: 900 } },
    { name: 'A plucked bass, in the middle', p: { spinU: 4.4, massRatio: 4, inclination: 60, t0: 3, overtones: 1.2, tone: 500, stereo: false, releaseMute: true } },
    { name: 'Woodblocks (a = 0.95)', p: { spinU: 1.3, massRatio: 1, inclination: 15, t0: 2, overtones: 1.2 } },
    { name: 'Log drums (a = 0.996): a rough fifth on top', p: { spinU: 2.4, massRatio: 20, inclination: 65, t0: 4, overtones: 0.6, tone: 5000 } },
    { name: 'A hammered bell: every mode at the peak', p: { spinU: 5, t0: 0, overtones: 2, retrograde: 1, massRatio: 6, inclination: 65 } },
    { name: 'Press and it sings: a thud, held by falling matter', p: { spinU: 1.8, massRatio: 5, inclination: 65, t0: 14, overtones: 0, tone: 3000 } },
    { name: 'Whooping lead: each note slides up from the dark', p: { inspiral: true, inspiralOct: 0.25, spinU: 5.7, massRatio: 8, inclination: 65, t0: 10, overtones: 0.3, releaseMute: true, tone: 7000 } },
    { name: 'Zap drum: a snap of chirp into a dead stop', p: { spinU: 0, inspiral: true, inspiralOct: 0.5, massRatio: 7, inclination: 50, t0: 0, overtones: 1.6 } },
    { name: 'A riser into a bell: hold a high key', p: { inspiral: true, inspiralOct: 2.6, spinU: 5.2, massRatio: 6, inclination: 65, t0: 8, overtones: 0.5 } },
  ]),
  ...under('Where you stand', [
    { name: 'Seen edge-on (ι = 90°): the right channel falls silent', p: { inclination: 90, spinU: 2.5, t0: 10, overtones: 0.4 } },
    { name: 'Seen face-on (ι = 0°): left and right ¼ cycle apart', p: { inclination: 0, spinU: 2.5, t0: 10, overtones: 0.4 } },
    { name: 'Side view (q = 20, a = 0.99): a fifth joins below', p: { spinU: 2, massRatio: 20, inclination: 75, overtones: 0, t0: 0 } },
    { name: 'Lopsided (q = 8), seen from the side: odd modes', p: { massRatio: 8, inclination: 70, spinU: 1.312 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Schwarzschild (a = 0): two cycles and gone', p: { spinU: 0 } },
    { name: 'Rapid spin (a = 0.99)', p: { spinU: 2 } },
    { name: 'From the peak (t₀ = 0): overtones up, a knock before the ring', p: { spinU: 1.312, t0: 0, overtones: 2 } },
    { name: 'Counter-rotating modes: a thud below the ring', p: { spinU: 2, retrograde: 1, overtones: 0, t0: 0 } },
    { name: 'Chirp at q = 20: five times the cycles', p: { inspiral: true, massRatio: 20, spinU: 0.0706 } },
  ]),
  ...under('Beyond any merger', [
    { name: 'Near-extremal (a = 1 − 10⁻⁴): a harmonic bell', p: { spinU: 4, t0: 10, overtones: 0.4 } },
    { name: 'Extremal edge (a = 1 − 10⁻⁶): rings for a second', p: { spinU: 6, t0: 10, overtones: 0.4, releaseMute: true } },
    { name: 'Struck bell (a = 1 − 10⁻⁵): overtones in step', p: { spinU: 5, overtones: 2, t0: 0 } },
    { name: 'Horizon chord: the note, its fifth, its octave', p: { spinU: 5, massRatio: 10, inclination: 70, overtones: 0 } },
    { name: 'Chirp into a bell (a = 1 − 10⁻⁴)', p: { inspiral: true, inspiralOct: 1, spinU: 4, overtones: 0.4, t0: 10 } },
  ]),
];
