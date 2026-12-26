// tubular-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const sci = (v) => { const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return `${m.toFixed(1)}×10${String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`; };
const face = (v) => (v < 600 ? 'leather-wrapped' : v < 6000 ? 'rawhide' : v < 15000 ? 'plastic' : 'brass');

export const GROUPS = [
  {
    title: 'Tubes',
    params: [
      { id: 'material', label: 'Tube metal', type: 'select', def: 'brass',
        options: [['brass', 'Brass (cartridge brass, 70/30)'], ['aluminium', 'Aluminium (6061 alloy)'], ['steel', 'Steel']],
        hint: 'What the tubes are drawn from. Each tube is cut to the length that puts its strike note on pitch, so a lighter, stiffer metal (aluminium) gives longer tubes; the overtones keep nearly the same ratios. Applies to the next strike.' },
      { id: 'diameter', label: 'Tube diameter', min: 20, max: 76, def: 38.1, step: 0.1, fmt: (v) => `${v.toFixed(1)} mm (${(v / 25.4).toFixed(2)} in)`,
        hint: 'The outside diameter, the same for every tube (1½ inches on most orchestral sets). A fatter tube is stiffer, so it is cut longer; it pushes more air, and its high modes reach the air better: a fuller, louder, shorter-lived shimmer. Applies to the next strike.' },
      { id: 'wall', label: 'Wall thickness', min: 0.5, max: 5, def: 1.6, step: 0.05, fmt: (v) => `${v.toFixed(2)} mm`,
        hint: 'A thicker wall makes a heavier tube: quieter for the same blow (5 mm: about 5 dB), with a longer clang, for the air drains its high modes more slowly; shear lowers them a little more. Applies to the next strike.' },
      { id: 'cap', label: 'Top cap', min: 0, max: 400, def: 120, step: 1, fmt: (v) => (v < 0.5 ? 'none: an open tube' : `${v.toFixed(0)} g`),
        hint: 'The brass plug and striking ring at the top of each tube, where the mallet lands. A mass at one end lowers every mode, the low ones most, so modes 5 and 6 rise against mode 4: towards 3 and 4 times the strike note at the top of the set, a little past them at the bottom. A heavy one swings less at the cord, so the low tubes ring longer, and more softly. Applies to the next strike.' },
      { id: 'eta', label: 'Internal friction η', min: 1e-5, max: 3e-3, def: 1e-4, log: true, fmt: sci,
        hint: 'The metal’s loss factor. Brass loses little: what stops the upper modes is mostly the sound they radiate, and the lower ones the cord the tube hangs by. Higher: the long hum dies sooner.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond the orchestral C4–F5 set of 18 tubes: the same tube cut longer and longer (5 m at A0) or shorter (29 cm at C8).' },
    ],
  },
  {
    title: 'Mallet',
    params: [
      { id: 'hardness', label: 'Mallet face', perform: true, min: 50, max: 50000, def: 3000, log: true, fmt: (v) => `${v.toFixed(0)} N at 1 mm (${face(v)})`,
        hint: 'The face’s force when squashed by 1 mm (F = Kδ^1.5). A rawhide mallet is the orchestra’s; a harder face leaves the cap sooner and reaches more of the high, inharmonic modes: a brighter clang. A softer one leaves mostly the low modes, under the strike note: a dark boom.' },
      { id: 'mass', label: 'Mallet mass', min: 50, max: 600, def: 150, step: 1, fmt: (v) => `${v.toFixed(0)} g`,
        hint: 'A heavier mallet stays on the tube longer: a darker, rounder note. For the same speed it is louder too, up to about 200 g; past that, only darker.' },
      { id: 'strike', label: 'Strike point', perform: true, min: 0, max: 0.5, def: 0, step: 0.005, fmt: (v) => (v < 0.0025 ? 'the cap' : `${(v * 100).toFixed(1)} % down the tube`),
        hint: 'Where the mallet lands, from the top. Players strike the cap, where every mode moves; lower down, each mode sounds as much as it moves there, and the ones with a node at the mallet drop out.' },
      { id: 'speedMax', label: 'Mallet speed at full velocity', min: 0.5, max: 6, def: 3, step: 0.1, fmt: (v) => `${v.toFixed(1)} m/s`,
        hint: 'The mallet’s speed for velocity 1. Faster strikes squash the face further and stiffen it: louder and brighter, not just louder.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.6, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys strike (a MIDI keyboard’s velocity does the same): the mallet’s speed, Mallet speed at full velocity × this. Its face is a Hertzian spring (F = Kδ^3/2), so a faster mallet leaves sooner: louder and brighter.' },
    ],
  },
  {
    title: 'Damper',
    params: [
      { id: 'damp', label: 'Damper felt', min: 0.05, max: 3, def: 0.4, log: true, fmt: (v) => `T₆₀ ${v < 1 ? v.toFixed(2) : v.toFixed(1)} s`,
        hint: 'The felt-lined bar on the frame that presses on every tube near its top, unless the pedal is down: how fast it stops the strike note. Space or the pedal lifts it; a held key also keeps it off its own tube.' },
    ],
  },
  {
    title: 'Listening',
    params: [
      { id: 'distance', label: 'Listening distance', min: 0.5, max: 15, def: 3, log: true, fmt: (v) => `${v.toFixed(1)} m`,
        hint: 'How far in front of the frame the two microphones stand (70 cm apart, a little below the caps). Close to it, you hear each tube from its own place, left to right; past about 3 m, mostly the hall, which gives back all that the tubes send out in every direction, and little more changes. The level is kept about the same. Applies to the next strike.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Orchestral chimes: brass tubes, rawhide mallet', p: {} },
    { name: 'Pedal down: every tube rings', pedal: true, p: {} },
    { name: 'Fog: a soft mallet and tubes that go on', pedal: true, p: { hardness: 400, mass: 600, speedMax: 6, distance: 6, eta: 3e-5 } },
    { name: 'Low tolling: three-inch tubes down to A0', pedal: true, p: { fullRange: true, diameter: 76, wall: 4, hardness: 1200, mass: 600, distance: 8, eta: 5e-5, speedMax: 5 } },
    { name: 'Bass pipes: a big soft mallet, close up', p: { fullRange: true, diameter: 76, wall: 1.5, hardness: 300, mass: 600, speedMax: 5, distance: 0.5, damp: 0.12 } },
    { name: 'Clipped chimes: a dry part for a groove', p: { damp: 0.05, eta: 0.003, hardness: 4000, speedMax: 5, diameter: 30, distance: 1.5 } },
    { name: 'Fairy pipes: thin tubes, a tiny hard mallet', p: { material: 'aluminium', diameter: 20, wall: 0.7, hardness: 20000, mass: 50, cap: 20, distance: 0.6, fullRange: true, speedMax: 1.3 } },
    { name: 'One-inch tubes: a slender set', p: { diameter: 25.4, wall: 1.2, cap: 50 } },
  ]),
  ...under('Bells and chimes of the past', [
    { name: 'Tower tubes, 1880s: thick walls, wooden hammers', pedal: true, p: { diameter: 76, wall: 5, cap: 0, hardness: 12000, mass: 600, speedMax: 1.5, fullRange: true, distance: 15 } },
    { name: 'Far-off bells for a witches’ sabbath', pedal: true, p: { fullRange: true, diameter: 63.5, wall: 2, mass: 450, hardness: 1000, distance: 15, venue: 'hall', room: 0.6 } },
    { name: 'Church organ’s chimes: 1¼-inch brass tubes', p: { diameter: 31.8, wall: 1.2, hardness: 600, mass: 100, speedMax: 5, damp: 0.8 } },
    { name: 'Hall clock: thin tubes, soft hammers', pedal: true, p: { diameter: 45, wall: 1, cap: 60, hardness: 250, mass: 60, speedMax: 3 } },
    { name: 'Long door chime, 1938: two notes and a click', pedal: true, p: { diameter: 31.8, wall: 0.8, cap: 0, hardness: 3000, mass: 50, distance: 2 } },
    { name: 'Struck with a claw hammer', pedal: true, p: { hardness: 50000, mass: 450, speedMax: 0.8 } },
  ]),
  ...under('Mallets and touch', [
    { name: 'Plastic mallet: a brighter clang', p: { hardness: 9000, mass: 160 } },
    { name: 'Leather-wrapped mallet: a dark boom under the note', p: { hardness: 300, mass: 250, speedMax: 5 } },
    { name: 'Struck a third of the way down: mode 6 silent', p: { strike: 0.33 } },
    { name: 'Struck a quarter of the way down: no octave', p: { strike: 0.253 } },
    { name: 'Struck midway: the strike note vanishes', p: { strike: 0.5, cap: 0 } },
  ]),
  ...under('Tubes built another way', [
    { name: 'Aluminium tubes', p: { material: 'aluminium' } },
    { name: 'Thin walls, 0.8 mm', p: { wall: 0.8 } },
    { name: 'No cap: an open tube', p: { cap: 0 } },
    { name: 'Heavy cap: the overtones lifted', p: { cap: 400 } },
    { name: 'Garden wind chimes: thin aluminium', pedal: true, p: { material: 'aluminium', diameter: 22, wall: 1.2, cap: 0, hardness: 8000, mass: 50, strike: 0.5, distance: 1.5, fullRange: true, speedMax: 1.6 } },
    { name: 'Scaffold tubes hit with a hammer', pedal: true, p: { material: 'steel', diameter: 48.3, wall: 4, cap: 0, hardness: 20000, mass: 100, speedMax: 1 } },
    { name: 'Slender tubes, 20 mm: small, clear and long', p: { diameter: 20, wall: 1, cap: 40, mass: 120 } },
    { name: 'Three-inch tubes: too fat for their note', p: { diameter: 76, wall: 5, mass: 600, cap: 0 } },
  ]),
  ...under('Where you listen', [
    { name: 'Close up: the player’s ears', p: { distance: 0.8 } },
    { name: 'Far off: twelve metres away', p: { distance: 12 } },
    { name: 'The real fundamental, two octaves down', p: { distance: 0.5, hardness: 70, mass: 600, speedMax: 6 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'Endless bell: thick steel, almost no loss', pedal: true, p: { material: 'steel', diameter: 25, wall: 3, hardness: 2000, mass: 300, distance: 15, eta: 1e-5, cap: 400, speedMax: 6 } },
  ]),
];
