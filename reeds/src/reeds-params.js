// reeds-params.js — the knobs. Every parameter has a physical meaning and a
// unit; the hint says what it does to the sound.

import { HAMMER_VMAX } from './reeds-data.js';
import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const mm = (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2)} mm`;
const pct = (v) => `${(v * 100).toFixed(0)} %`;

export const GROUPS = [
  {
    title: 'Reed and hammer',
    params: [
      { id: 'solder', label: 'Solder mass', min: 0.05, max: 5, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`, hint: 'The tuning blob at the tip. The reed is re-cut to stay in pitch: a heavier blob makes a shorter, stiffer reed that the hammer swings less (quieter, less bark), pushes the overtones up and hides them from the pickup, and shortens the sustain. Applies to new notes.' },
      { id: 'strike', label: 'Strike point', min: 0.1, max: 0.9, def: 0.4, step: 0.005, fmt: (v) => `${(v * 100).toFixed(1)} % of length`, hint: 'Measured from the clamp. Nearer the tip: a bigger swing, more bark. Near the clamp: a small swing with relatively more overtone. On an overtone’s node: that overtone is left out. Applies to new notes.' },
      { id: 'hardness', label: 'Hammer felt hardness', min: 0.1, max: 10, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`, hint: 'Harder felt: shorter contact, brighter attack, more overtone. Applies to new notes.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond the 200A’s A1–C7: the same reeds, the solder graded on past them (heavier below, almost none at C8) and each cut to pitch, struck by A1’s or C7’s hammer.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.6, step: 0.01, fmt: (v) => `${v.toFixed(2)} · hammer ${(HAMMER_VMAX * v).toFixed(1)} m/s`,
        hint: 'How hard the computer keys strike (a MIDI keyboard’s velocity does the same): the hammer’s speed, up to 2 m/s. The reed swings further across its pickup, which makes nearly all the overtones, so a harder stroke is louder and brighter.' },
    ],
  },
  {
    title: 'Electrostatic pickup',
    params: [
      { id: 'offset', label: 'Reed height in the slot', min: -2, max: 2, def: 0.3, step: 0.01, fmt: mm, hint: 'Rest height of the reed above the comb’s mid-plane. Off-centre the swing is lopsided on C(y): even harmonics, the bark. Centred, C(y) is symmetric: the fundamental cancels and the octave remains.' },
      { id: 'gap', label: 'Gap to the comb', min: 0.1, max: 1.5, def: 0.3, log: true, fmt: (v) => `${v.toFixed(2)} mm`, hint: 'Side clearance between reed and slot. Narrower is much louder (C level with the comb grows ×6 from 1.5 to 0.1 mm) and drives the preamp harder; the shape of C(y), and so the bark, changes little.' },
      { id: 'bias', label: 'Comb voltage', min: 10, max: 600, def: 150, log: true, fmt: (v) => `${v.toFixed(0)} V`, hint: 'Signal ∝ V. The field also pulls on the reed, a spring −½V²C″, but it is weak: 0.02 ¢ at 150 V, under half a cent at 600 V. Near 1.5 kV a 0.3 mm air gap would arc.' },
      { id: 'rbias', label: 'Feed resistor', min: 0.2, max: 200, def: 22, log: true, fmt: (v) => `${v < 1 ? v.toFixed(2) : v.toFixed(0)} MΩ`, hint: 'With C₀ = 200 pF it sets the node’s corner 1/2πRC₀. Large R: constant charge, output follows C(y). Small R: constant voltage, output follows dC/dt (thin bass, edgy top).' },
    ],
  },
  {
    title: 'Preamp, tremolo and speakers',
    params: [
      { id: 'drive', face: 'knob', label: 'Preamp drive', min: 0, max: 1, def: 0.35, step: 0.01, fmt: pct, hint: 'How hard the pickup signal pushes the preamp transistor. It clips softly and asymmetrically: grit on hard chords.' },
      { id: 'tremDepth', face: 'knob', label: 'Tremolo depth', perform: true, min: 0, max: 1, def: 0, step: 0.01, fmt: pct, hint: 'An oscillator lights an LED; a photocell beside it shunts the preamp signal. Fast to light, slow to go dark: a lopsided throb.' },
      { id: 'tremRate', face: 'knob', label: 'Tremolo rate', perform: true, min: 2, max: 10, def: 5.6, step: 0.05, fmt: (v) => `${v.toFixed(2)} Hz`,
        hint: 'How fast the tremolo’s oscillator flashes the LED: throbs per second. Tremolo depth sets how deep.' },
      { id: 'output', label: 'Output', type: 'select', def: 'speaker', options: [['speaker', 'Built-in speakers (two 4"×8")'], ['direct', 'Direct out (preamp)']], hint: 'The small open-backed speakers drop the lowest fundamentals and add a cone break-up peak near 2.6 kHz.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.2, step: 0.01, fmt: pct },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: '200A as voiced', p: {} },
    { name: 'Slow ballad: soft hammers, lazy tremolo', p: { hardness: 0.3, tremDepth: 0.45, tremRate: 3.2, drive: 0.2, offset: 0.45, solder: 0.6 } },
    { name: 'Pop eighths: bright, punchy, driven', p: { hardness: 4, gap: 0.25, offset: 0.8, strike: 0.5, drive: 0.6 } },
    { name: 'Quiet verse: soft reeds, slow tremolo', p: { hardness: 0.2, output: 'direct', tremDepth: 0.45, tremRate: 3.2, drive: 0.05, strike: 0.3, offset: 0.6 } },
    { name: 'Reed bass: long reeds, straight out', p: { fullRange: true, output: 'direct', solder: 0.2, strike: 0.65, hardness: 0.4, drive: 0.4, offset: 0.5, gap: 0.45 } },
    { name: 'Tremolo through the speakers', p: { tremDepth: 0.65 } },
    { name: 'Breaking up: small speakers, a loud night', p: { drive: 1, gap: 0.14, strike: 0.55, offset: 0.45, hardness: 3 } },
    { name: 'Direct out, clean', p: { output: 'direct', drive: 0.1 } },
    { name: 'Octave organ: centred reeds, fast tremolo', p: { offset: 0, hardness: 0.2, tremDepth: 0.8, tremRate: 7, strike: 0.55, output: 'direct', gap: 0.2 } },
    { name: 'Lullaby: heavy solder, soft felt, slow throb', p: { solder: 3.5, hardness: 0.2, offset: 0.9, tremDepth: 0.35, tremRate: 3, output: 'direct', drive: 0.05 } },
  ]),
  ...under('Years and models', [
    { name: 'Late 1950s: valve amplifier, no tremolo', p: { drive: 1, gap: 0.2, offset: 0.4, hardness: 0.6, solder: 0.7 } },
    { name: 'Mid-1960s: valve amplifier with tremolo', p: { drive: 0.85, gap: 0.22, tremDepth: 0.45 } },
    { name: 'No speakers, 1978: direct, with tremolo', p: { output: 'direct', drive: 0.45, tremDepth: 0.5 } },
    { name: 'Gospel bark: tight comb, long reeds', p: { drive: 0.75, solder: 0.4, strike: 0.55, hardness: 1.5, gap: 0.22 } },
  ]),
  ...under('Built another way', [
    { name: 'Heavy solder (short reeds, sweet, short sustain)', p: { solder: 3 } },
    { name: 'Light solder (long reeds, more bark)', p: { solder: 0.15 } },
    { name: 'Hardly any solder: long, thin reeds', p: { solder: 0.05, strike: 0.3, output: 'direct', drive: 0.2 } },
    { name: 'Reed riding high (thin, clean)', p: { offset: 1.2 } },
    { name: 'Reeds high in a tight comb: round and loud', p: { offset: 0.7, gap: 0.2, drive: 0.6 } },
    { name: 'Barking: tight gap, pushed preamp', p: { gap: 0.18, offset: 0.25, drive: 0.8, hardness: 2 } },
    { name: 'Constant-voltage pickup (1 MΩ feed)', p: { rbias: 1 } },
    { name: 'Very soft felt, sweet reeds: round and clean', p: { hardness: 0.1, solder: 2, drive: 0.1, offset: 0.5 } },
    { name: 'Toy reeds: thin, bright, all edge', p: { strike: 0.12, hardness: 10, rbias: 0.2, bias: 600, gap: 0.1 } },
    { name: 'Transistor radio: small, pinched, overdriven', p: { rbias: 0.5, solder: 2, drive: 1, gap: 0.15, bias: 400 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Reed centred in the slot: the octave alone', p: { offset: 0 } },
    { name: 'Reed at the steepest slope: hardly any octave', p: { offset: 0.59, drive: 0 } },
    { name: 'Centred reeds swung hard: octave and beyond', p: { solder: 0.05, strike: 0.9, offset: 0, output: 'direct', drive: 0.1 } },
    { name: 'Reeds almost centred: octave and growl mixed', p: { offset: 0.05, drive: 0.5 } },
    { name: 'Struck near the clamp: a small, clean swing', p: { strike: 0.15, gap: 0.15, bias: 300 } },
    { name: 'Struck at the clamp: a chime 6.3 times up', p: { solder: 0.05, strike: 0.1, hardness: 10, output: 'direct', bias: 500, drive: 0.1 } },
    { name: 'Struck near the tip: a big swing', p: { strike: 0.75 } },
    { name: 'Reeds riding high and wild: the bass clacks', p: { solder: 0.05, offset: 2, strike: 0.9, hardness: 3 } },
    { name: 'Slow throb: full depth, twice a second', p: { tremDepth: 1, tremRate: 2, offset: 0.5 } },
    { name: 'Fast tremolo (9 Hz)', p: { tremDepth: 0.6, tremRate: 9 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'Square-wave reeds: hollow, hardly dying', p: { offset: 0.59, solder: 0.05, strike: 0.8, output: 'direct', drive: 1, bias: 600 } },
    { name: '600 V and a hair’s gap: fuzz that sustains', p: { drive: 1, bias: 600, gap: 0.1, output: 'direct' } },
    { name: 'Octave fuzz: centred reeds, preamp flat out', p: { bias: 600, gap: 0.1, drive: 1, offset: 0, output: 'direct' } },
  ]),
];
