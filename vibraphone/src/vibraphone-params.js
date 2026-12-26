// vibraphone-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const sci = (v) => { const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return `${m.toFixed(1)}×10${String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`; };
const yarn = (v) => (v < 120 ? 'soft yarn' : v < 400 ? 'medium-soft yarn' : v < 1500 ? 'medium yarn' : v < 4000 ? 'hard yarn' : 'cord or rubber');

export const GROUPS = [
  {
    title: 'Bars',
    params: [
      { id: 'depth', label: 'Undercut depth', min: 0, max: 1.2, def: 1, step: 0.01, fmt: (v) => (v === 0 ? 'none: a plain bar' : v === 1 ? 'tuned: 1 : 4 : 10' : `${(v * 100).toFixed(0)} % of the tuned cut`),
        hint: 'The arch cut under each bar. Tuned (100 %), modes 1, 2, 3 sit at 1 : 4 : 10; a plain bar rings at 1 : 2.76 : 5.40. Each bar is cut to the length that keeps it on pitch: a plain bar is half as long again. Applies to the next strike.' },
      { id: 'eta', label: 'Internal friction η', min: 1e-5, max: 1e-3, def: 1e-4, log: true, fmt: sci,
        hint: 'The aluminium’s loss factor. It sets how long the bar rings on its own; the cords, radiation and heat flow add their own losses.' },
      { id: 'temp', label: 'Air temperature', min: 0, max: 40, def: 20, step: 0.5, fmt: (v) => `${v.toFixed(1)} °C`,
        hint: 'Tuned at 20 °C. The tubes follow the speed of sound (about +3 ¢ per kelvin), the bars go slightly flat (−0.4 ¢ per kelvin). Colder or warmer, the tubes fall out of tune with their bars: quieter, much longer notes, most of all in the bass.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond the three-octave F3–F6 compass: bars cut from the end bars’ blanks and tuned to 1 : 4 : 10 like the rest, down to A0 (94 cm long) and up to C8 (7.5 cm), each over its own tube.' },
    ],
  },
  {
    title: 'Resonators',
    params: [
      { id: 'tubes', label: 'Resonator tubes', type: 'checkbox', def: true,
        hint: 'A stopped tube under each bar, tuned to its fundamental. Off: the bar alone, a weak radiator of its own fundamental.' },
      { id: 'gap', label: 'Bar–tube gap', min: 5, max: 80, def: 36, log: true, fmt: (v) => `${v.toFixed(1)} mm`,
        showIf: (P) => P.tubes, hint: 'How far below the bar the tube’s mouth sits. Closer: more of the bar’s air is pushed into the tube, a louder, shorter note. Very close, a low note gives its energy to the tube, takes some back and sounds again, fainter.' },
      { id: 'detune', label: 'Tube tuning', min: -200, max: 200, def: 0, step: 1, fmt: (v) => `${v > 0 ? '+' : ''}${v.toFixed(0)} ¢`,
        showIf: (P) => P.tubes, hint: 'The tube’s own pitch relative to its bar (discs open). Off tune, it takes less energy from the bar: a quieter, longer note, beating at the difference as it starts.' },
    ],
  },
  {
    title: 'Motor',
    empty: 'Turn Resonator tubes on (in Resonators) to see the motor and its discs.',
    params: [
      { id: 'motor', label: 'Motor', face: 'selector', shortLabels: ['Run', 'Open', 'Closed'], perform: true, type: 'select', def: 'run', options: [['run', 'Running'], ['open', 'Off, discs open'], ['closed', 'Off, discs closed']],
        showIf: (P) => P.tubes, hint: 'The motor turns a shaft with a butterfly disc in every tube’s mouth. Stopped, the shaft turns to the chosen position and parks there. Open: steady, louder and shorter. Closed: quieter, and ringing two to five times as long.' },
      { id: 'speed', label: 'Shaft speed', face: 'knob', perform: true, min: 0.5, max: 6, def: 2.25, step: 0.05, fmt: (v) => `${v.toFixed(2)} rev/s → ${(2 * v).toFixed(1)} Hz`, showIf: (P) => P.tubes && P.motor === 'run',
        hint: 'Each disc opens its tube twice per turn, so the tremolo runs at twice the shaft speed. The shaft takes a moment to spin up or down.' },
      { id: 'cd', label: 'Disc size', min: 0.3, max: 0.97, def: 0.4, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the bore`,
        showIf: (P) => P.tubes, hint: 'How much of the mouth a disc covers face-on. Bigger discs close the tube further: a deeper tremolo, down to the low notes. At 40 % it swings A4 by about 7 dB, close to what was measured on a real one.' },
      { id: 'twist', label: 'Disc phase step', min: 0, max: 90, def: 0, step: 1, fmt: (v) => `${v.toFixed(0)}° per bar`,
        showIf: (P) => P.tubes, hint: 'Each disc set this much further round its shaft than its neighbour’s: chords shimmer instead of pulsing together.' },
      { id: 'shaft2', label: 'Accidentals’ shaft', min: 0, max: 180, def: 0, step: 1, fmt: (v) => `${v.toFixed(0)}° behind the naturals’`, showIf: (P) => P.tubes,
        hint: 'The naturals and the accidentals each have a shaft, joined by a belt. At 90° one row opens as the other closes.' },
    ],
  },
  {
    title: 'Mallet',
    params: [
      { id: 'hardness', label: 'Mallet hardness', min: 30, max: 10000, def: 800, log: true, fmt: (v) => `${v.toFixed(0)} N at 1 mm (${yarn(v)})`,
        hint: 'The head’s force when squashed by 1 mm (F = Kδ^2.3). Harder heads leave the bar sooner and reach the upper modes; softer ones give a round, dark tone.' },
      { id: 'mass', label: 'Mallet head mass', min: 5, max: 40, def: 12, step: 0.5, fmt: (v) => `${v.toFixed(1)} g`,
        hint: 'A heavier head stays on the bar longer: louder, with more fundamental and less shimmer.' },
      { id: 'strike', label: 'Strike point', min: 0.02, max: 0.5, def: 0.45, step: 0.005, fmt: (v) => (v >= 0.5 ? 'the centre' : `${(v * 100).toFixed(1)} % from the end`),
        hint: 'At the centre, mode 2 (two octaves up) has a node and stays silent. At the end every mode speaks; on mode 1’s node (≈ 20 %) the fundamental drops out.' },
      { id: 'across', label: 'Off the centre line', min: 0, max: 0.9, def: 0.15, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the half-width`,
        hint: 'Striking towards a long edge twists the bar: its torsional modes join in.' },
      { id: 'speedMax', label: 'Mallet speed at full velocity', min: 0.5, max: 5, def: 3, step: 0.1, fmt: (v) => `${v.toFixed(1)} m/s`,
        hint: 'The head’s speed for velocity 1. Faster strikes squash the yarn further and stiffen the contact: louder and brighter, not just louder.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.6, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys strike (a MIDI keyboard’s velocity does the same): the mallet’s speed, Mallet speed at full velocity × this. The head stiffens as it squashes, so a faster mallet leaves sooner: louder and brighter.' },
    ],
  },
  {
    title: 'Damper',
    params: [
      { id: 'damp', label: 'Damper felt', min: 0.05, max: 3, def: 0.3, log: true, fmt: (v) => `T₆₀ ${v < 1 ? v.toFixed(2) : v.toFixed(1)} s`,
        hint: 'The felt bar that presses on every bar unless the pedal is down: how fast it stops the fundamental. Space or the pedal lifts it; a held key also keeps it off its own bar.' },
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
    { name: 'Vibraphone: motor on, medium yarn mallets', p: {} },
    { name: '1950s ballad: slow fans, soft mallets', p: { speed: 1.65, hardness: 450, mass: 14, cd: 0.8 } },
    { name: 'Swing: firm mallets, a fast deep tremolo', p: { speed: 5, cd: 0.9, hardness: 2500, strike: 0.4 } },
    { name: 'Motor off, discs open: no tremolo', p: { motor: 'open' } },
    { name: 'Soft yarn mallets: dark and round', p: { hardness: 150, mass: 16 } },
    { name: 'Tidal pad: every bar swells in its own time', pedal: true, p: { speed: 0.5, cd: 0.97, twist: 35, shaft2: 90, hardness: 150, mass: 20, strike: 0.5, across: 0, eta: 4e-5, speedMax: 2 } },
    { name: 'Bass vibraphone: big soft mallets, low bars', p: { fullRange: true, motor: 'open', hardness: 180, mass: 34, gap: 10, strike: 0.5, damp: 0.12, speedMax: 1.4 } },
    { name: 'Dry and short, for a groove', p: { motor: 'closed', damp: 0.05, eta: 0.001, hardness: 1200, mass: 10, strike: 0.3, speedMax: 5 } },
    { name: 'Metal marimba: short, round and close', p: { eta: 0.001, gap: 5, motor: 'open', hardness: 400, mass: 14, strike: 0.5, speedMax: 1.5 } },
    { name: 'Orchestra bells: plain bars, no tubes', pedal: true, p: { depth: 0, tubes: false, motor: 'open', hardness: 10000, mass: 14, strike: 0.35, fullRange: true } },
    { name: 'Whirlpool: every disc out of step, pedal down', pedal: true, p: { speed: 6, cd: 0.97, twist: 80, shaft2: 90, hardness: 250, mass: 20, speedMax: 2.5 } },
  ]),
  ...under('From the instrument’s history', [
    { name: 'Early 1920s: no damper pedal, sour overtones', pedal: true, p: { depth: 0.75, speed: 3.2, hardness: 2500, strike: 0.3 } },
    { name: 'Theatre organ’s metal harp: large felt hammers', p: { motor: 'open', hardness: 150, mass: 22, strike: 0.3, damp: 0.12 } },
    { name: 'American gamelan, 1971: plain slabs in just D', pedal: true, p: { depth: 0, motor: 'open', temperament: 'just', tuningRoot: 2, hardness: 3000, strike: 0.3 } },
    { name: 'Marching front line: no motor, hard cord', p: { motor: 'open', hardness: 10000, mass: 14, strike: 0.35, speedMax: 4, damp: 0.12 } },
  ]),
  ...under('Built another way', [
    { name: 'No resonators: the bars alone', p: { tubes: false, motor: 'open' } },
    { name: 'Tubes a semitone sharp', p: { detune: 100, motor: 'open' } },
    { name: 'Discs twisted along the shaft: chords shimmer', p: { twist: 40, shaft2: 90 } },
    { name: 'Discs that fill the tubes: the deepest tremolo', p: { cd: 0.97, speed: 1.5 } },
    { name: 'Cut like a xylophone, 1 : 3 : 6', p: { depth: 0.28, motor: 'open', hardness: 5000, strike: 0.1 } },
    { name: 'Cut too deep: 1 : 4.4 : 13', p: { depth: 1.2, motor: 'open', hardness: 5000, strike: 0.06 } },
  ]),
  ...under('Played another way', [
    { name: 'Hard cord mallets, struck near the end', p: { hardness: 6000, strike: 0.06, motor: 'open' } },
    { name: 'Soft and dead centre: almost a sine wave', p: { strike: 0.5, hardness: 120, mass: 18, across: 0, motor: 'open', speedMax: 2.4 } },
    { name: 'Struck near the long edge: the bars twist', p: { across: 0.88, hardness: 5000, mass: 10, strike: 0.35, motor: 'open' } },
    { name: 'Struck on the node: a ghost two octaves up', p: { strike: 0.21, hardness: 700, motor: 'open', across: 0, speedMax: 5 } },
    { name: 'Slow motor: a lazy 1.6 Hz tremolo', p: { speed: 0.8, cd: 0.7 } },
    { name: 'Fans at full tilt: 6 rev/s, a 12 Hz tremolo', p: { speed: 6, cd: 0.7 } },
    { name: 'Motor off, discs closed: quieter, longer notes', p: { motor: 'closed' } },
  ]),
  ...under('Physics to hear', [
    { name: 'Tubes pressed close: bar and tube trade energy', p: { gap: 5, motor: 'open' } },
    { name: 'Plain bars, 1 : 2.76 : 5.40', p: { depth: 0, motor: 'open', hardness: 5000, strike: 0.06 } },
    { name: 'Cold hall (5 °C): tubes fall flat of their bars', p: { temp: 5, motor: 'open' } },
    { name: 'Tubes a little sharp: four pulses a turn', p: { cd: 0.95, detune: 120, speed: 1 } },
    { name: 'Three-phase tremolo: C, E and G take turns', p: { twist: 30, speed: 0.6, cd: 0.7 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'Frozen: bare bars that hardly lose anything', pedal: true, p: { motor: 'open', tubes: false, eta: 1e-5, hardness: 300, mass: 25, speedMax: 5 } },
    { name: 'Engine-room bass: a 12 Hz flutter to A0', p: { fullRange: true, speed: 6, cd: 0.97, gap: 5, hardness: 2000, strike: 0.35, shaft2: 90 } },
  ]),
];
