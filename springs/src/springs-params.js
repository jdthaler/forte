// springs-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint
// says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const sci = (v) => { const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return `${m.toFixed(1)}×10${String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`; };
const times = (v) => `× ${v.toFixed(2)}`;

export const GROUPS = [
  {
    title: 'Springs',
    params: [
      { id: 'springs', label: 'Springs per key', min: 1, max: 3, def: 2, step: 1, fmt: (v) => (v === 1 ? 'one spring' : `${v} springs in parallel`),
        hint: 'As in a reverb tank: the springs are cut a little apart, so their echoes drift out of step and blur into a wash.' },
      { id: 'spread', label: 'Length difference', min: 0, max: 6, def: 1.5, step: 0.1, fmt: (v) => `${v.toFixed(1)} %`,
        hint: 'How much neighbouring springs differ in length, centred on the note. Their notes and echoes part by as much.' },
      { id: 'family', label: 'Spring', type: 'select', def: 'tuned', options: [['tuned', 'Tuned: each spring cut to its note'], ['slinky', 'Slinky: a wide, slack coil (pitch approximate)']],
        hint: 'Tuned springs echo at the note, with chirps riding up to F_C. A Slinky’s F_C is at the bottom of hearing (about 40 Hz), so every echo is a falling whistle, tens of ms long at first and longer each time round; the key sets its length.' },
    ],
  },
  {
    title: 'Coil',
    params: [
      { id: 'coil', label: 'Coil radius', min: 0.5, max: 2, def: 1, log: true, fmt: times,
        hint: 'Wider coils (same wire) bring the transition F_C ∝ r/R² down: the chirps top out lower and linger. Each spring is recut to stay on its note.' },
      { id: 'wire', label: 'Wire diameter', min: 0.5, max: 2, def: 1, log: true, fmt: times,
        hint: 'Thicker wire is stiffer in bending: F_C ∝ r rises, and the spring is cut longer for its note. Twice the wire sounds much like a coil 0.7 times as wide: higher chirps, overtones nearer harmonic.' },
      { id: 'helix', label: 'Helix angle', min: 1, max: 20, def: 3, step: 0.1, fmt: (v) => `${v.toFixed(1)}°`,
        hint: 'How steeply the coil climbs. Steeper coils couple the turning and the stretching waves: the chirps split in two and F_C moves.' },
      { id: 'drive', label: 'Beads driven', type: 'select', def: 'rotation', options: [['rotation', 'in rotation (a reverb tank’s)'], ['axial', 'along the axis']],
        hint: 'What the transducers turn or push: the spring’s turning wave or its stretching (slinky) wave. That one is slower, so the spring is cut shorter to stay on its note, and its chirps stop lower (3.7, not 4.3 kHz, on C4).' },
    ],
  },
  {
    title: 'Damping',
    params: [
      { id: 'endLoss', label: 'Mounts: loss per reflection', min: 0.005, max: 1, def: 0.05, log: true, fmt: (v) => `${v < 0.1 ? v.toFixed(3) : v.toFixed(2)} dB`,
        hint: 'What the beads’ mounts absorb each time a wave reaches an end. The low notes ring longest; near F_C the waves crawl and are hardly damped.' },
      { id: 'eta', label: 'Steel’s internal friction', min: 1e-5, max: 3e-3, def: 2e-4, log: true, fmt: sci,
        hint: 'Loss factor η of the metal itself, σ = πfη: the high modes die first. The heat that bending drives across the wire is lost besides, most in the treble’s thin wires.' },
      { id: 'oil', label: 'Oil bath', min: 0, max: 30, def: 0, step: 0.1, fmt: (v) => (v === 0 ? 'none (air)' : `σ = ${v.toFixed(1)} s⁻¹ (T₆₀ ${(6.91 / v).toFixed(2)} s)`),
        hint: 'Hammond hung his springs in oil: viscous drag damps every mode alike.' },
      { id: 'hand', label: 'Hand on the spring', perform: true, min: 0, max: 1, def: 0, step: 0.01, fmt: (v) => (v === 0 ? 'off' : `${(v * 100).toFixed(0)} % (σ = ${(60 * v * v).toFixed(1)} s⁻¹)`),
        hint: 'A palm on the coils: notes die sooner, down to a dry plink (T₆₀ 0.46 s half way). The mod wheel moves it.' },
      { id: 'damper', label: 'Damper', min: 0.05, max: 5, def: 0.3, log: true, fmt: (v) => `T₆₀ ${v.toFixed(2)} s`,
        hint: 'A felt pad that falls on the springs when the key comes up (Space or the pedal holds it off).' },
    ],
  },
  {
    title: 'Mallet and beads',
    params: [
      { id: 'mallet', label: 'Mallet contact', min: 0.05, max: 5, def: 0.35, log: true, fmt: (v) => `${v < 1 ? v.toFixed(2) : v.toFixed(1)} ms`,
        hint: 'How long the mallet stays on the bead (at mf on C4; shorter on smaller springs and for harder strikes). A short tap reaches the chirps up to F_C; a soft one only the low echoes.' },
      { id: 'bead', label: 'Bead inertia', min: 0.3, max: 30, def: 1, log: true, fmt: (v) => `${v < 1 ? v.toFixed(2) : v.toFixed(1)} % of the spring’s`,
        hint: 'A light bead passes the high modes in and out; a heavy one, on a soft mount, keeps only the low ones (corner ≈ f₀/πμ).' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys tap (a MIDI keyboard’s velocity does the same): the mallet’s impulse on the driving bead, its contact shorter the harder it taps (as v^(−1/5)), so a harder tap is louder and a little brighter.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.15, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Two springs per key', p: {} },
    { name: 'Spring harp: long, even, gently struck', p: { spread: 0.3, bead: 0.6, endLoss: 0.005, mallet: 1.2, eta: 1e-5, damper: 1.2 } },
    { name: 'Three springs in chorus: a soft shimmer', p: { springs: 3, spread: 0.5, mallet: 1, endLoss: 0.008, damper: 2 } },
    { name: 'Broken music box: springs a semitone apart', p: { spread: 6, bead: 1.2, mallet: 0.15, endLoss: 0.015, wire: 1.4 } },
    { name: 'Palm-muted springs: a dry pluck for a groove', p: { springs: 1, hand: 0.4, mallet: 0.5, endLoss: 0.1, damper: 0.08 } },
    { name: 'Spring bass: heavy beads, thick wire', p: { spread: 0.4, bead: 3, mallet: 1.4, endLoss: 0.015, wire: 1.6, damper: 0.12 } },
    { name: 'Icicles: tight coils, a pin-sharp tap', p: { springs: 1, wire: 1.7, coil: 0.8, mallet: 0.15, bead: 4, eta: 2e-5, endLoss: 0.025 } },
    { name: 'Felt thumb piano', p: { springs: 1, mallet: 0.9, bead: 3, endLoss: 0.15, coil: 0.7, wire: 1.4 } },
    { name: 'Small stiff coils: a singing bell', p: { springs: 1, coil: 0.6, wire: 1.2, mallet: 1.2, endLoss: 0.005, bead: 0.8, damper: 5, eta: 3e-5 } },
  ]),
  ...under('Springs you know', [
    { name: 'A car’s coil spring, struck', p: { springs: 1, wire: 1.3, helix: 8, bead: 0.7, mallet: 0.25, damper: 4, endLoss: 0.03 } },
    { name: 'An old mattress spring: boing', p: { springs: 1, coil: 1.8, wire: 0.6, helix: 6, mallet: 0.3, damper: 2.5, endLoss: 0.03, eta: 5e-5, bead: 0.8 } },
    { name: 'Screen-door spring, twanged lengthwise', p: { springs: 1, coil: 1.4, wire: 0.8, helix: 2, drive: 'axial', mallet: 0.25, damper: 4, endLoss: 0.03, bead: 0.6 } },
  ]),
  ...under('Reverb tanks', [
    { name: 'Three springs cut apart: a tank’s wash', p: { springs: 3, spread: 3 } },
    { name: 'Kicked reverb tank: three springs crash', p: { springs: 3, spread: 6, mallet: 0.05, endLoss: 0.02, damper: 2.5, coil: 1.4, bead: 1.5 } },
    { name: 'Dub thunder: a kicked tank of slack springs', p: { springs: 3, spread: 6, endLoss: 0.005, eta: 1e-5, damper: 5, coil: 1.6, mallet: 0.6 } },
    { name: 'Hammond’s oil bath', p: { oil: 6, endLoss: 0.1 } },
    { name: 'A telephone engineer’s delay: one dull spring', p: { springs: 1, oil: 1.5, endLoss: 0.3, bead: 4, mallet: 0.8, damper: 1 } },
  ]),
  ...under('Built another way', [
    { name: 'One spring: bare echoes', p: { springs: 1 } },
    { name: 'Light beads, stiff mounts: bright and long', p: { bead: 0.3, endLoss: 0.006, eta: 2e-5 } },
    { name: 'Heavy beads, soft mounts: dark and short', p: { bead: 6, endLoss: 0.3 } },
    { name: 'Wide coils: the chirps come down', p: { coil: 1.7, springs: 1 } },
    { name: 'Steep helix: the chirps split', p: { helix: 15, springs: 1 } },
    { name: 'Thick wire, narrow coil: a plain string', p: { coil: 0.5, wire: 2, springs: 1, bead: 0.5, endLoss: 0.025 } },
    { name: 'Three springs a hair apart: slow beats', p: { springs: 3, spread: 0.4, endLoss: 0.006, eta: 1e-5, mallet: 0.5, bead: 2, damper: 1.5 } },
    { name: 'Heavy beads on hard mounts: nearly a sine', p: { bead: 30, spread: 0.3, mallet: 1, endLoss: 0.006 } },
  ]),
  ...under('Played another way', [
    { name: 'Hand on the coils: dry, bright plinks', p: { hand: 0.45, mallet: 0.15, springs: 1 } },
    { name: 'Soft mallet: only the low echoes', p: { mallet: 1.6 } },
    { name: 'Driven along the axis of a steep coil: high chirps', p: { drive: 'axial', helix: 18, springs: 1, bead: 0.5, mallet: 0.15 } },
    { name: 'Lean on a key and the springs sing', p: { springs: 3, spread: 2, mallet: 1.6, endLoss: 0.02, damper: 1.5 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Thin wire, wide coil: hardly a note, all chirp', p: { coil: 2, wire: 0.5, springs: 1 } },
    { name: 'Lossy mounts, clean steel: only F_C rings on', p: { coil: 1.425, helix: 2, endLoss: 0.7, eta: 1e-5, bead: 0.3, mallet: 0.15, springs: 1, damper: 1 } },
    { name: 'Nearly lossless: one tap, a hundred echoes', p: { springs: 1, endLoss: 0.005, eta: 1e-5, bead: 3, mallet: 0.7, damper: 4 } },
    { name: 'Drooping coils: every echo a falling wah', p: { coil: 1.9, wire: 0.55, springs: 1, mallet: 0.15, endLoss: 0.012, eta: 5e-5 } },
  ]),
  ...under('Slinkys', [
    { name: 'Slinky: falling whistles', p: { family: 'slinky', springs: 1, helix: 6, endLoss: 0.01, eta: 1e-5, mallet: 0.5, damper: 2 } },
    { name: 'Ray gun: two Slinkys and a hard tap', p: { family: 'slinky', spread: 3, helix: 2, coil: 0.6, endLoss: 0.01, eta: 1e-4, mallet: 0.1, damper: 4 } },
    { name: 'Slinky snare: three at once, cut short', p: { family: 'slinky', springs: 3, spread: 6, damper: 0.12, mallet: 0.12 } },
    { name: 'Whale calls: slack Slinkys, softly pushed', p: { family: 'slinky', spread: 5, coil: 1.6, endLoss: 0.005, eta: 5e-5, mallet: 2, damper: 5, bead: 2 } },
    { name: 'Three loose Slinkies: a cavern of whistles', p: { family: 'slinky', helix: 6, springs: 3, spread: 6, mallet: 0.6, endLoss: 0.005, eta: 1e-5, damper: 4 } },
    { name: 'Two Slinkys, never quite together', p: { family: 'slinky', spread: 5, helix: 6, endLoss: 0.01, eta: 1e-5, mallet: 0.8, damper: 4 } },
  ]),
];
