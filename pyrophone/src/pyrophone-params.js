// pyrophone-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;

export const GROUPS = [
  {
    title: 'Flames',
    params: [
      { id: 'flame', label: 'Flame power K', perform: true, min: 0.5, max: 6, def: 3.4, log: true, fmt: (v) => `${v.toFixed(2)} × threshold at ⅓`, hint: 'How hard the flames drive the tube when fully apart, in units of what just starts it with the flames a third of the way up (so it means the same for every bore, damping and lag, and stays the same as the flames move). More power: faster onsets, louder, more harmonics. The keys are held below the power at which the tube would scream.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How far a key parts the flames. Harder speaks sooner (C4 at half its level after 0.7 s at 0.1, 0.1 s at 1) and 3 dB louder.' },
      { id: 'xf', label: 'Flame position x_f / L', min: 0.02, max: 0.98, def: 1 / 3, step: 0.001, fmt: (v) => `${(v * 100).toFixed(1)} % up the tube`, hint: 'The same flames, moved. Kastner put them a third of the way up. Raise them and the note fades, and stops before the middle; from about 55 to 70 % the octave sings; higher up almost nothing does, but for a twelfth near ¾ when struck hard. From 20 % down the note is louder, with the octave and the twelfth in it.' },
      { id: 'lag', label: 'Flame lag τ', min: 0.02, max: 1.5, def: 0.25, log: true, fmt: (v) => `${v.toFixed(2)} L/c · ${(v * 180).toFixed(0)}° of the fundamental`, hint: 'How long the heat takes to follow the flow; a bigger flame responds later. A quick flame speaks slowly and nearly pure; a slower one sooner, louder and with more octave. Past 1 L/c the heat comes at the wrong moment: a flame a third of the way up gives a high overtone or nothing, and one in the upper half sings the note.' },
      { id: 'keyup', label: 'Key-up flame power', min: 0, max: 0.98, def: 0.2, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of threshold at ⅓`, hint: 'What the rejoined flames still give, in the same units as the flame power. Above the fold (about 87 % with the flames at ⅓, 74 % at ¼) a tube that was singing keeps singing after release: it remembers. Lower it or press Panic to stop them.' },
      { id: 'noise', label: 'Flame turbulence', min: 0.001, max: 0.1, def: 0.02, step: 0.001, fmt: (v) => `${(v * 100).toFixed(1)} % of the draught`, hint: 'Turbulent velocity at the flame (rms). Breath in the tone; it is what starts a tube, and it can kick one in the bistable zone into song.' },
    ],
  },
  {
    title: 'Tubes',
    params: [
      { id: 'bore', label: 'Bore (radius / length)', min: 0.01, max: 0.15, def: 1 / 30, log: true, fmt: (v) => `1 / ${(1 / v).toFixed(0)}`, hint: 'Wide tubes radiate more, their upper modes most: they speak at once, with fewer high harmonics. Narrow ones lose more at the wall and keep an edge of high harmonics.' },
      { id: 'damp', label: 'Damping scale', min: 0.5, max: 4, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`, hint: 'Scales both losses. More damping raises the threshold and shortens the ring after release.' },
      { id: 'warm', label: 'Warm-up time', min: 0.1, max: 10, def: 1, log: true, fmt: (v) => `${v.toFixed(1)} s`, hint: 'Thermal time constant of the gas column: how long a tube takes to heat after its flames part, and to cool after.' },
      { id: 'drift', label: 'Warm-up ΔT', min: 0, max: 60, def: 4, step: 0.5, fmt: (v) => `${v.toFixed(1)} K · ${(600 * Math.log2(400 / (400 - v))).toFixed(0)} ¢`, hint: 'How much hotter a singing tube gets. c ∝ √T, so a fresh note starts this many cents flat and slides up.' },
      { id: 'autotune', label: 'Cut each tube for its velocity', type: 'checkbox', def: true, hint: 'On: every held note settles exactly on pitch. Off: tubes cut for velocity 0.7, so harder notes go sharp, as on a real instrument.' },
    ],
  },
  {
    title: 'Listening',
    params: [
      { id: 'listen', label: 'Listening point', min: 0, max: 1, def: 0.5, step: 0.01, fmt: (v) => (v < 0.02 ? 'at the top mouth' : v > 0.98 ? 'far, side-on' : `bottom mouth × ${v.toFixed(2)}`), hint: 'Side-on, the two open ends cancel the even modes (the octave), leaving a hollow tone; at the top mouth you hear them all.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: pct },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Kastner’s pyrophone (flames at ⅓)', p: {} },
    { name: 'Flame pad: slow swells in a cathedral', p: { flame: 2.1, noise: 0.05, warm: 2, drift: 8, listen: 0.35, venue: 'cathedral', room: 0.7 } },
    { name: 'Flame flute: breathy, wide glass, quick to speak', p: { xf: 0.25, bore: 0.09, noise: 0.08, flame: 2.64, listen: 0 } },
    { name: 'Slender tubes: a bright, reedy lead', p: { bore: 0.014, flame: 2.61, xf: 0.25, lag: 0.4, listen: 0.1 } },
    { name: 'Flames a sixth of the way up: brassy', p: { flame: 2.58, xf: 0.15, lag: 0.12, listen: 0.1, damp: 0.6 } },
    { name: 'Tubes that will not go out: reedy and slender', p: { keyup: 0.83, flame: 2.09, noise: 0.04, xf: 0.25, lag: 0.35, listen: 0.15, bore: 0.02 } },
    { name: 'Scooped notes: cold glass, quick to warm', p: { flame: 2.97, drift: 60, warm: 0.25, xf: 0.25, bore: 0.05, listen: 0.2 } },
    { name: 'Turbulent flames: breathy', p: { noise: 0.08 } },
  ]),
  ...under('Singing flames of the past', [
    { name: 'Hydrogen flame low in a glass tube', p: { bore: 0.03, xf: 0.18, lag: 0.15, flame: 3, noise: 0.005, drift: 15, warm: 1.5, listen: 0.3 } },
    { name: 'Rijke’s glass tube, 1859: it outlives the key', p: { bore: 0.022, xf: 0.25, lag: 0.15, flame: 3.54, drift: 40, warm: 1.5, keyup: 0.8 } },
    { name: 'Rayleigh’s iron pipe: it shook the room', p: { bore: 0.04, xf: 0.25, lag: 0.12, flame: 5.31, listen: 0.2, noise: 0.03 } },
  ]),
  ...under('Where the flame sits', [
    { name: 'Flame high (68 %): the octave sings', p: { xf: 0.68, listen: 0.2 } },
    { name: 'Flame at ⅝: octave plus subharmonic (period doubling)', p: { xf: 0.625, listen: 0.2 } },
    { name: 'Flame low (8 %), quick flame: the octave takes over', p: { xf: 0.08, lag: 0.2, flame: 1.9, listen: 0.2 } },
    { name: 'Slow flame near the bottom: a twelfth in each note', p: { xf: 0.12, lag: 0.5, flame: 3.8 } },
    { name: 'Slow flame at ¾: Rayleigh’s rule turned over', p: { xf: 0.75, lag: 1.3, flame: 2.62 } },
    { name: 'Flame at 77 %: the twelfth sings instead', p: { xf: 0.77, flame: 4.61 } },
    { name: 'Slender tubes, flames at 44 %: the twelfth sings', p: { bore: 0.018, xf: 0.44, flame: 3.17, listen: 0.4 } },
  ]),
  ...under('Built another way', [
    { name: 'Cold glass: big warm-up drift', p: { drift: 30, warm: 3 } },
    { name: 'Lossy tubes: they speak at once and stop at once', p: { damp: 4 } },
    { name: 'Low-loss tubes: slow to wake, long to ring', p: { damp: 0.5, flame: 4 } },
    { name: 'Stubby flues, big flames: quick and breathy', p: { bore: 0.12, flame: 5, noise: 0.06, listen: 0.3 } },
    { name: 'Wide chimneys: round, quick and nearly pure', p: { bore: 0.12, listen: 1, noise: 0.04 } },
    { name: 'Narrow glass (1 : 100): thin and still', p: { bore: 0.01, flame: 2, noise: 0.005 } },
    { name: 'Hot-wire Rijke tube (short lag, wide bore, at ¼)', p: { lag: 0.1, bore: 0.05, xf: 0.25, flame: 2.97 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Tubes that remember (key-up in the bistable band)', p: { keyup: 0.93 } },
    { name: 'Just past threshold: slow sighs', p: { flame: 1.58 } },
    { name: 'At the threshold: turbulence kicks it into song', p: { flame: 1.3, noise: 0.1 } },
    { name: 'Heard side-on: the octave cancels, a hollow tone', p: { listen: 1 } },
    { name: 'At the top mouth: every harmonic, octave and all', p: { listen: 0 } },
    { name: 'Full flame, quiet gas: fast and bright', p: { flame: 6, noise: 0.002 } },
    { name: 'Embers: held chords that flicker by themselves', p: { flame: 1.12, noise: 0.1, listen: 0.3 } },
  ]),
];
