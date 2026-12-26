// celesta-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const sci = (v) => { const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return `${m.toFixed(1)}×10${String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`; };
const felt = (v) => (v < 60 ? 'very soft felt' : v < 200 ? 'soft felt' : v < 700 ? 'medium felt' : v < 2500 ? 'hard felt' : 'wood or brass');

export const GROUPS = [
  {
    title: 'Bars',
    params: [
      { id: 'thick', label: 'Bar thickness', min: 1, max: 5, def: 2.5, step: 0.05, fmt: (v) => `${(0.8 * v).toFixed(2)} mm at C4 → ${v.toFixed(2)} mm at C8`,
        hint: 'The steel bars are plain rectangles, 2 mm thick at the bottom and 2.5 mm at the top. Each is cut to the length that puts it on pitch, so a thicker bar is longer and heavier: a quieter note that rings longer, its overtones a little lowered by shear. Applies to the next strike.' },
      { id: 'eta', label: 'Internal friction η', min: 1e-6, max: 1e-3, def: 2e-5, log: true, fmt: sci,
        hint: 'The steel’s loss factor. Steel rings a long time on its own: what stops a celesta note is mostly the resonator box, the blocks under the bar and the damper.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys below the four-octave C4–C8 compass: bars cut from the C4 bar’s blank, longer and longer (62 cm at A0), each over its own box.' },
    ],
  },
  {
    title: 'Resonators',
    params: [
      { id: 'boxes', label: 'Resonator boxes', type: 'checkbox', def: true,
        hint: 'A wooden box under each bar, closed at the bottom and tuned to the bar’s fundamental. Off: the bar alone, a thin strip of steel that barely moves the air at its own pitch, and rings longer for it.' },
      { id: 'gap', label: 'Bar–box gap', min: 2, max: 40, def: 14, log: true, fmt: (v) => `${v.toFixed(1)} mm`,
        hint: 'How far above the box’s mouth the bar rests. Closer: the bar pushes more air into the box, for a louder note that dies sooner. Further away: quieter and longer.' },
      { id: 'detune', label: 'Box tuning', min: -300, max: 300, def: 0, step: 1, fmt: (v) => `${v > 0 ? '+' : ''}${v.toFixed(0)} ¢`,
        hint: 'The box’s own pitch relative to its bar. Off tune, it takes less energy from the bar: a quieter, longer note. A wooden box is broadly tuned: a semitone off costs about 5 dB at C4 and 1 dB at C7.' },
    ],
  },
  {
    title: 'Hammers',
    params: [
      { id: 'hardness', label: 'Hammer felt', min: 10, max: 10000, def: 600, log: true, fmt: (v) => `${v.toFixed(0)} N at 1 mm (${felt(v)})`,
        hint: 'The felt’s force when squashed by 1 mm at C4 (F = Kδ^2.5; 40 times harder at C8, where the felt is thin and the hammer a fifth as heavy). Harder felt leaves the bar sooner and reaches its upper modes: a brighter, more bell-like tone, towards a glockenspiel.' },
      { id: 'mass', label: 'Hammer mass', min: 1, max: 20, def: 7, step: 0.1, fmt: (v) => `${v.toFixed(1)} g at C4 → ${(v / 5).toFixed(1)} g at C8`,
        hint: 'A heavier hammer stays on the bar longer: more fundamental, less shimmer, and a louder note for the same speed.' },
      { id: 'strike', label: 'Strike point', perform: true, min: 0.02, max: 0.5, def: 0.46, step: 0.005, fmt: (v) => (v >= 0.5 ? 'the centre' : `${(v * 100).toFixed(1)} % from the end`),
        hint: 'Where along the bar the hammer lands. A celesta’s hammers land near the centre: there the second mode (2.76 × the pitch, an inharmonic shimmer) has a node and stays silent; on mode 1’s node (22.4 %) the fundamental drops out.' },
      { id: 'across', label: 'Off the centre line', min: 0, max: 0.9, def: 0.1, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the half-width`,
        hint: 'Striking towards a long edge twists the bar: its torsional modes join in, high and inharmonic.' },
      { id: 'speedMax', label: 'Hammer speed at full velocity', min: 0.5, max: 5, def: 2.5, step: 0.1, fmt: (v) => `${v.toFixed(1)} m/s`,
        hint: 'The hammer’s speed for velocity 1. Faster strikes squash the felt further and stiffen it: louder and brighter, not just louder.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.6, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys strike (a MIDI keyboard’s velocity does the same): the hammer’s speed, Hammer speed at full velocity × this. The felt stiffens as it squashes, so a faster hammer leaves sooner: louder, with more of the overtones’ glint.' },
    ],
  },
  {
    title: 'Dampers',
    params: [
      { id: 'damp', label: 'Damper felt', min: 0.03, max: 3, def: 0.15, log: true, fmt: (v) => `T₆₀ ${v < 1 ? v.toFixed(2) : v.toFixed(1)} s`,
        hint: 'The felt pad that rests on each bar until its key goes down: how fast it stops the fundamental once the key is let go. The pedal lifts every damper.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.25, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Celesta: felt hammers, steel bars, wooden boxes', p: {} },
    { name: 'Lullaby: slow soft hammers, notes that linger', p: { hardness: 100, strike: 0.5, across: 0, gap: 15, damp: 1.6, mass: 12, speedMax: 1.6 } },
    { name: 'Jazz celeste: struck hard, boxes close', p: { hardness: 1500, speedMax: 4.5, gap: 8, strike: 0.15 } },
    { name: 'Bright lead: hard felt at the bar’s end', p: { hardness: 5000, strike: 0.04, detune: 60, mass: 10, damp: 0.3, speedMax: 3 } },
    { name: 'Bass celesta: long bars over close boxes', p: { fullRange: true, thick: 5, mass: 19, hardness: 150, gap: 4, strike: 0.4, damp: 0.12, speedMax: 1.6 } },
    { name: 'Clockwork: tiny ticking notes', p: { damp: 0.03, eta: 0.001, hardness: 3000, mass: 4, strike: 0.12, gap: 2, thick: 1.2, across: 0.4 } },
    { name: 'Steel marimba: lossy bars over close boxes', p: { eta: 0.001, gap: 2.5, hardness: 200, mass: 14, strike: 0.5, thick: 1.5, speedMax: 1 } },
    { name: 'Music-box manner: thin bars, light hard hammers', p: { thick: 1.2, hardness: 4000, mass: 2, strike: 0.06, gap: 18, damp: 2.5, speedMax: 5 } },
    { name: 'Soft felt, pedal down: a hush that hangs', pedal: true, p: { hardness: 60, mass: 9, speedMax: 1.8, gap: 20 } },
  ]),
  ...under('From the instrument’s history', [
    { name: 'Mustel’s celesta, Paris: 3.3 mm bars, A = 435', p: { thick: 3.3, pitch: 435, fullRange: true } },
    { name: 'Magic Flute glockenspiel: hard hammers, A = 430', p: { hardness: 6000, mass: 5, strike: 0.3, boxes: false, thick: 3.5, pitch: 430 } },
    { name: 'Handel’s “Tubal-cain”: hammers upon anvils', p: { boxes: false, thick: 5, hardness: 10000, mass: 13, strike: 0.1, across: 0.5, pitch: 422.5 } },
    { name: 'Toy piano: little metal bars, wooden hammers', pedal: true, p: { boxes: false, thick: 1.8, hardness: 8000, mass: 9.5, strike: 0.12, eta: 0.0008, speedMax: 5 } },
    { name: 'Bell lyre: a glockenspiel on the march', pedal: true, p: { boxes: false, thick: 5, hardness: 10000, mass: 19, strike: 0.45, speedMax: 2.5 } },
    { name: 'Neglected celesta: hard felts, boxes adrift', p: { hardness: 3000, detune: -70, damp: 0.6 } },
  ]),
  ...under('Built another way', [
    { name: 'No resonators: the bars alone', p: { boxes: false, hardness: 3000, mass: 11, strike: 0.3, speedMax: 5 } },
    { name: 'Thick bars, 5 mm', p: { thick: 5 } },
    { name: 'Thin bars, 1.5 mm', p: { thick: 1.5 } },
    { name: 'Boxes a semitone sharp', p: { detune: 100 } },
    { name: 'Boxes 40 mm down: quieter, a far longer ring', p: { gap: 40 } },
    { name: 'Glockenspiel with a pedal: hard and ringing', pedal: true, p: { hardness: 10000, mass: 3.2, strike: 0.3, boxes: false, thick: 5, speedMax: 3.2 } },
  ]),
  ...under('Played another way', [
    { name: 'Struck near the long edge: the bars twist', p: { across: 0.85, hardness: 1000, strike: 0.3, speedMax: 3.5 } },
    { name: 'Light, hard hammers near the end: a glint', p: { hardness: 10000, mass: 2.5, strike: 0.1, speedMax: 5 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Boxes pressed close: louder, and sooner gone', p: { gap: 2.5 } },
    { name: 'Struck on the node: the fundamental drops out', p: { strike: 0.224, hardness: 2500, mass: 11, speedMax: 5 } },
    { name: 'Bare bars struck at the centre: the 2.76 silent', p: { boxes: false, strike: 0.5, across: 0, hardness: 1200, mass: 12, speedMax: 5 } },
    { name: 'Bare bars struck at 36 %: the 5.4 silent', p: { boxes: false, strike: 0.356, across: 0, hardness: 1200, mass: 12, speedMax: 5 } },
    { name: 'The twist alone: play an octave, hear a minor sixth', p: { boxes: false, strike: 0.05, across: 0.9, hardness: 3000, speedMax: 4 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'Boxes a minor third flat: long and far away', p: { detune: -300, hardness: 1400, mass: 11, damp: 1, strike: 0.15, speedMax: 4 } },
    { name: 'Bars that ring for half a minute', pedal: true, p: { gap: 40, thick: 5, eta: 1e-6, mass: 17, speedMax: 3.5 } },
    { name: 'Frozen lake: bare bars, slow to tire', pedal: true, p: { eta: 1e-6, boxes: false, hardness: 1400, mass: 14, strike: 0.4, thick: 4, speedMax: 5 } },
    { name: 'High chimes: thick bars, no boxes, all ringing', pedal: true, p: { boxes: false, hardness: 700, mass: 17, strike: 0.5, across: 0, speedMax: 5, thick: 5 } },
  ]),
];
