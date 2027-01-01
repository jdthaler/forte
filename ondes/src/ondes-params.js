// ondes-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE, roomParam, volumeParam } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;
const time = (v) => (v < 1 ? `${(v * 1000).toFixed(v < 0.01 ? 1 : 0)} ms` : `${v.toFixed(2)} s`);
const hz = (v) => `${v.toFixed(v < 10 ? 2 : 1)} Hz`;
const secs = (v) => `${v.toFixed(v < 10 ? 1 : 0)} s`;

// The timbre switches of the drawer, as Loriod's method names them: each a circuit that shapes
// the beat note, any of them on at once.
/** @type {[id: string, label: string, def: boolean, faceLabel: string, hint: string][]} */
const TIMBRES = [ // id, label, default, its tab's legend, hint
  ['tO', 'O (onde)', true, 'O onde', 'The beat note as the detector gives it: nearly a sine, with as much of its own harmonics as the detector balance lets through.'],
  ['tC', 'C (creux)', false, 'C creux', 'Hollow: the beat note through a rectifier that passes one half of each cycle, so the fundamental comes with its even harmonics (2, 4, 6, … falling as 1/n²).'],
  ['tg', 'g (petit gambe)', false, 'g petit gambe', 'The little gamba: odd harmonics falling as the square of their number, a triangle wave. Soft and reedy.'],
  ['tG', 'G (gambe)', false, 'G gambe', 'The gamba: odd harmonics falling as their number, a square wave, as an amplifier driven into clipping makes of a sine. Bowed and woody.'],
  ['tN', 'N (nasillard)', false, 'N nasillard', 'Nasal: a narrow pulse each cycle through a filter that takes most of the fundamental, so its harmonics carry the note, the more the lower it is.'],
];

/** @type {import('../../shared/types.js').Group[]} */
export const GROUPS = [
  {
    title: 'Playing',
    params: [
      { id: 'mode', label: 'Playing', type: 'select', def: 'keys', perform: true, options: [['keys', 'Keys: an ondes for every key'], ['ribbon', 'Ribbon: one tone that slides from key to key']], hint: 'The ondes Martenot is played from its keyboard or from the ribbon in front of it, a wire pulled by a ring on the finger, which turns the variable oscillator’s capacitor. Keys gives every key an instrument of its own, so chords play; Ribbon is the instrument as built, one tone that slides to each key pressed while another is held, swelling or fading to how hard that key is struck, and back when it lets go.' },
      { id: 'glide', label: 'Ring’s slide (key to key)', perform: true, min: 0.005, max: 1.5, def: 0.12, log: true, fmt: time, showIf: (P) => P.mode === 'ribbon', hint: 'How long the ring on the finger takes to slide along the ribbon to the next key while the first is held. The keyboard printed over the ribbon has keys of equal width, so the pitch slides evenly in semitones.' },
      { id: 'vibrato', label: 'Keyboard vibrato (side to side)', perform: true, min: 0, max: 60, def: 0, step: 0.5, fmt: (v) => `±${v.toFixed(v < 10 ? 1 : 0)} ¢`, hint: 'The keyboard’s keys rock from side to side, and a finger rocking a key moves the variable capacitor with it: a vibrato that goes as deep as the finger rocks. The mod wheel rocks it from here.' },
      { id: 'vibRate', label: 'Vibrato rate', min: 3, max: 9, def: 5.5, step: 0.1, fmt: hz, hint: 'How many times a second the finger rocks the key.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How hard the computer keys press the intensity key. Aftertouch presses harder still.' },
    ],
  },
  {
    title: 'Intensity key',
    params: [
      { id: 'press', label: 'Pressing the key (attack)', min: 0.002, max: 3, def: 0.03, log: true, fmt: time, hint: 'How long the left hand takes to press the intensity key down: a bag of graphite and mica powder that conducts better the harder it is squeezed, so the note swells in as it is pressed. In one study the same note was pressed from nothing to full in as little as 0.13 s and as much as 4.5. Velocity sets how hard (0.3 to 3 N), aftertouch presses harder (to 10 N).' },
      { id: 'lift', label: 'Letting go (release)', min: 0.002, max: 1, def: 0.012, log: true, fmt: time, hint: 'How long the note takes to die away when the key comes up. The powder lets go faster than it squeezes, so a note ends more abruptly than it begins, and the key’s contact opens at the top: silence.' },
    ],
  },
  {
    title: 'Oscillators',
    params: [
      { id: 'balance', label: 'Detector balance (A₂/A₁)', min: 0.02, max: 1, def: 0.3, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How strong the variable oscillator is against the fixed one where the detector meets them. The detector follows the envelope of their sum, |A₁ + A₂e^{iφ}|: weak, it is a pure sine at the beat; equal, a full-wave rectified sine, every harmonic falling as 1/(4n² − 1).' },
      { id: 'pull', label: 'Pulling (lock range)', min: 0, max: 40, def: 1.5, step: 0.1, fmt: hz, hint: 'How strongly the two radio-frequency oscillators pull on each other (Adler, 1946): within this many hertz of each other they lock and the beat stops. Above, the beat still slows where the pull is strongest, so the low notes sound buzzier, their harmonics falling only as rⁿ, r = (Δ − √(Δ² − K²))/K. Every key is retuned for it, so the pitch stays.' },
      { id: 'drift', label: 'Thermal drift', min: 0, max: 3, def: 0, step: 0.01, fmt: hz, hint: 'How far the oscillators wander as their valves warm (rms). The audible note is the difference of two frequencies near 80 kHz, so a few parts per million moves it by hertz, the same hertz on every note: the low notes drift the most in cents.' },
    ],
  },
  {
    title: 'Timbres',
    params: [
      ...TIMBRES.map(([id, label, def, faceLabel, hint]) => ({ id, label, type: /** @type {const} */ ('checkbox'), def, face: 'tab', faceLabel, hint })),
      { id: 'width', label: 'Nasillard width (of its pulse)', min: 0.05, max: 0.5, def: 0.15, step: 0.01, fmt: pct, showIf: (P) => P.tN, hint: 'The share of each cycle the nasillard’s pulse is on. Narrower is thinner and more nasal; at half, only the odd harmonics are left.' },
      { id: 'octave', label: '8 (octaviant)', perform: true, min: 0, max: 1, def: 0, step: 0.01, fmt: pct, hint: 'The octave above, from a full-wave rectifier: |cos φ| repeats twice a cycle. Its slider mixes it in.' },
      { id: 'souffle', label: 'S (souffle)', perform: true, min: 0, max: 1, def: 0, step: 0.01, fmt: pct, hint: 'Breath: pink noise of no pitch, mixed with the note under the intensity key.' },
    ],
  },
  {
    title: 'Diffuseurs',
    params: [
      { id: 'dP', label: 'Principal (D1)', min: 0, max: 1, def: 1, step: 0.01, fmt: pct, hint: 'The principal loudspeaker: a large cone. Below its 55 Hz resonance the fundamental fades, and the harmonics carry the note.' },
      { id: 'dPalme', label: 'Palme (D4, strings)', perform: true, min: 0, max: 1, def: 0.3, step: 0.01, fmt: pct, hint: 'A palm-leaf sound box with twelve strings on each face, tuned alike to the twelve semitones from A3 to G♯4 and driven through their bridge. A note rings the strings that share a harmonic with it, higher ones in halves, thirds or quarters.' },
      { id: 'palmeT60', label: 'Palme strings’ ring (T60)', min: 0.5, max: 15, def: 3, log: true, fmt: secs, showIf: (P) => P.dPalme > 0, hint: 'How long each of the palme’s strings rings on at its own note; its overtones die sooner.' },
      { id: 'dR', label: 'Résonance (D2, springs)', perform: true, min: 0, max: 1, def: 0, step: 0.01, fmt: pct, hint: 'A loudspeaker with seven brass springs stretched in front of its cone and joined to it: they ring on after the note, a reverberation of chirps.' },
      { id: 'springT60', label: 'Springs’ ring (T60)', min: 0.3, max: 8, def: 2.5, log: true, fmt: secs, showIf: (P) => P.dR > 0, hint: 'How long the springs ring on, at 500 Hz.' },
      { id: 'dM', label: 'Métallique (D3, tam-tam)', perform: true, min: 0, max: 1, def: 0, step: 0.01, fmt: pct, hint: 'A tam-tam in place of the cone: the voice coil, at its centre, drives the bronze plate, whose dozens of modes ring around every note, a metallic halo.' },
      { id: 'gongD', label: 'Tam-tam diameter', min: 40, max: 75, def: 55, step: 1, fmt: (v) => `${v.toFixed(0)} cm`, showIf: (P) => P.dM > 0, hint: 'The tam-tam’s size, 40 to 75 cm across on the instruments that survive. A bigger plate has lower and denser modes.' },
      { id: 'gongT60', label: 'Tam-tam’s ring (T60 at 1 kHz)', min: 0.5, max: 15, def: 4, log: true, fmt: secs, showIf: (P) => P.dM > 0, hint: 'How long the tam-tam rings on at 1 kHz; lower modes ring longer, higher ones shorter (a constant loss factor).' },
    ],
  },
  {
    title: 'Output',
    params: [
      roomParam(0.3),
      VENUE,
      volumeParam(0.8),
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

/** @type {import('../../shared/types.js').Preset[]} */
export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Ondes Martenot (principal and palme)', p: {} },
    { name: 'Creux on the ribbon, singing into the palme', p: { tO: false, tC: true, mode: 'ribbon', glide: 0.1, vibrato: 20, vibRate: 5, dPalme: 1, dP: 0.6, press: 0.06 } },
    { name: 'A slow song over the palme’s strings', p: { mode: 'ribbon', glide: 0.25, vibrato: 14, vibRate: 5, press: 0.25, lift: 0.2, dP: 0.6, dPalme: 0.6, palmeT60: 10 } },
    { name: 'Like a theremin: long slides, a wide vibrato', p: { mode: 'ribbon', glide: 0.25, vibrato: 35, vibRate: 6, dPalme: 0, balance: 0.5, press: 0.08, lift: 0.1 } },
    { name: 'Square lead: gambe and nasillard, a quick ring', p: { mode: 'ribbon', glide: 0.05, tO: false, tG: true, tN: true, width: 0.3, dPalme: 0, press: 0.004 } },
    { name: 'Bass: creux and gambe, straight from the cone', p: { tC: true, tG: true, balance: 1, dPalme: 0, press: 0.004, lift: 0.02 } },
    { name: 'Breathy flute: onde, octaviant and souffle', p: { octave: 0.4, dPalme: 0.4, souffle: 0.4, press: 0.06, balance: 0.05, lift: 0.08, vibrato: 8, vibRate: 5 } },
    { name: 'Slow swell into the palme: notes that bloom', p: { press: 0.45, lift: 0.6, dPalme: 0.8, palmeT60: 8 } },
    { name: 'Six ondes together: organ-like chords', p: { octave: 0.5, tg: true, vibrato: 6, vibRate: 6, press: 0.05 } },
    { name: 'Ghost choir: soft voices over ringing strings', p: { tg: true, souffle: 0.35, press: 0.35, lift: 0.6, dP: 0.5, dPalme: 1, palmeT60: 9, vibrato: 9, vibRate: 5 } },
    { name: 'Nasillard twang: a thin pulse in the springs', p: { tO: false, tN: true, width: 0.06, dP: 0.2, dR: 0.8, dPalme: 0, springT60: 5 } },
  ]),
  ...under('Timbres from the drawer', [
    { name: 'Pure onde (no diffuseur colour)', p: { dPalme: 0, balance: 0.1 } },
    { name: 'Creux and octaviant', p: { tO: false, tC: true, octave: 0.5 } },
    { name: 'Nasillard (narrow pulse)', p: { tO: false, tN: true, width: 0.1 } },
    { name: 'Petit gambe with souffle', p: { tO: false, tg: true, souffle: 0.25 } },
    { name: 'Every switch down: the whole drawer at once', p: { tC: true, tg: true, tG: true, tN: true, octave: 0.6, dP: 0.7, dPalme: 0.1 } },
    { name: 'Octaviant alone: a rectifier plays the octave', p: { tO: false, octave: 1, dPalme: 0.5 } },
    { name: 'Nasillard a third wide: no 3rd harmonic', p: { tO: false, tN: true, width: 0.33 } },
    { name: 'Creux on the palme: hollow, with a long tail', p: { tO: false, tC: true, dPalme: 1, dP: 0.3, palmeT60: 6 } },
  ]),
  ...under('Martenot’s loudspeakers', [
    { name: 'Palme: the strings ringing', p: { dP: 0.5, dPalme: 1, palmeT60: 8 } },
    { name: 'Résonance: chirping springs behind the note', p: { dP: 0.6, dPalme: 0, dR: 0.3 } },
    { name: 'Métallique: a bronze halo round every note', p: { dP: 0.3, dPalme: 0, dM: 0.3 } },
    { name: 'Gambe on the ribbon, through the tam-tam', p: { mode: 'ribbon', glide: 0.25, tO: false, tG: true, dP: 0.4, dM: 0.4, dPalme: 0, vibrato: 18 } },
    { name: 'Great tam-tam: gambe on 75 cm of bronze', p: { tG: true, tO: false, dP: 0.1, dPalme: 0, dM: 0.4, gongD: 75, gongT60: 15, press: 0.2, lift: 0.3 } },
    { name: 'Gambe and octave over a small, bright tam-tam', p: { tO: false, tG: true, octave: 0.4, dP: 0.6, dM: 0.35, dPalme: 0, gongD: 45, gongT60: 7 } },
    { name: 'Gambe into the palme: a string section’s wake', p: { tO: false, tG: true, dPalme: 1, dP: 0.2, palmeT60: 15 } },
    { name: 'Nasillard into long springs', p: { tO: false, tN: true, width: 0.2, dP: 0.7, dPalme: 0, dR: 0.35, springT60: 5 } },
    { name: 'Struck palme: a pulse, then only its strings', p: { press: 0.002, lift: 0.3, dP: 0, dPalme: 1, palmeT60: 15, tO: false, tN: true, width: 0.1 } },
    { name: 'Breath through the palme: twelve strings answer', p: { tO: false, souffle: 1, dP: 0, dPalme: 1, palmeT60: 12 } },
    { name: 'Breath through the tam-tam: a bronze wind', p: { tO: false, souffle: 0.8, dP: 0, dPalme: 0, dM: 0.65 } },
    { name: 'Struck harp: short notes, strings that ring on', p: { press: 0.002, lift: 0.002, dP: 0.1, dPalme: 1, palmeT60: 15, tg: true } },
  ]),
  ...under('On the ribbon', [
    { name: 'Ribbon: one voice, sliding', p: { mode: 'ribbon', vibrato: 12 } },
    { name: 'Paris, 1928: a ring on a wire, one loudspeaker', p: { mode: 'ribbon', glide: 0.35, dPalme: 0, pitch: 435, balance: 0.6, vibrato: 10, vibRate: 5, press: 0.06 } },
    { name: 'A slow slide: even in semitones all the way', p: { mode: 'ribbon', glide: 1.5, balance: 0.6, dPalme: 0.6 } },
    { name: 'Whale song: creux sliding into the springs', p: { mode: 'ribbon', glide: 1.5, tC: true, tO: false, dPalme: 0, dR: 0.3, springT60: 4, press: 0.4, lift: 0.8, dP: 0.4, vibrato: 15, vibRate: 3 } },
  ]),
  ...under('Valves near 80 kHz', [
    { name: 'Strong pulling: the low notes buzz', p: { pull: 40, balance: 0.1, dPalme: 0 } },
    { name: 'Two equal oscillators: their beat has corners', p: { balance: 1, dPalme: 0 } },
    { name: 'Warming up (thermal drift)', p: { drift: 1.2 } },
    { name: 'Out of order: drifting, buzzing, locking', p: { drift: 3, pull: 40, dR: 0.4, tN: true, width: 0.05, dPalme: 0, dP: 0.6 } },
  ]),
];
