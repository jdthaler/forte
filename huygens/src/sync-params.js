// sync-params.js — knobs for the Huygens keyboard.
//
// kind: 'engine' → audio thread; 'tune' → recompute each key's design
// frequency; 'mix' → Web Audio graph.

import { PC } from './tuning.js';
import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';

const cents = (v) => `${v.toFixed(1)} ¢`;

export const GROUPS = [
  {
    id: 'coupling', title: 'Coupling',
    params: [
      { id: 'kick', label: 'Pulse coupling', perform: true, kind: 'engine', min: 0, max: 0.15, step: 0.001, def: 0.055,
        fmt: (v) => (v === 0 ? 'off' : `${(v * 100).toFixed(1)} % of swing`),
        hint: 'How far a lamp’s discharge lifts the voltage across the others (shared cathode resistor). Minor sixths need 5.2 %, but above 4.6 % a bare semitone merges into one pitch. ↑/↓ or MIDI mod wheel.' },
      { id: 'rSrc', label: 'Rail-sag coupling', kind: 'engine', min: 0, max: 200e3, step: 1000, def: 0,
        fmt: (v) => (v === 0 ? 'off' : `${(v / 1000).toFixed(0)} kΩ`),
        hint: 'Slow coupling through the shared supply’s source resistance. Weak — compare it with the pulses.' },
      { id: 'pitchHold', label: 'Pitch-hold supply servo', face: 'toggle', faceLabel: 'Pitch hold', kind: 'engine', type: 'checkbox', def: true,
        hint: 'Pulses only advance lamps, so locked chords run sharp. The servo trims the supply voltage, which scales every period equally.' },
    ],
  },
  {
    id: 'tuning', title: 'Design tuning',
    params: [
      { id: 'tuning', label: 'Tuned to', kind: 'tune', type: 'select', def: 'et',
        options: [['et', 'Equal temperament'], ['just', '5-limit just (fixed tonic)']],
        hint: 'What each key\'s resistor is cut for before the coupling acts: equal temperament, or a 5-limit just scale above a fixed tonic (1, 16/15, 9/8, 6/5, 5/4, 4/3, 45/32, 3/2, 8/5, 5/3, 9/5, 15/8). Coupled, chords pull onto just ratios either way.' },
      { id: 'tonic', label: 'Just tonic', kind: 'tune', type: 'select', def: 0, options: PC.map((n, i) => [i, n]), showIf: (P) => P.tuning === 'just',
        hint: 'The key the just scale is built on, its 1/1. Chords far from it meet the scale\'s off intervals (on C, D–A is 40/27, a comma narrower than 3/2), which the coupling then has to pull in.' },
      { id: 'mistune', label: 'Random mistuning', kind: 'tune', min: 0, max: 40, step: 0.5, def: 0, fmt: cents,
        hint: 'Each key off by a fixed random amount. Coupling captures them anyway.' },
      { id: 'drift', label: 'Resistor drift', kind: 'engine', min: 0, max: 20, step: 0.5, def: 0, fmt: cents,
        hint: 'Slow random wander of each oscillator. Locked chords ride it out together.' },
      { id: 'driftRate', label: 'Drift rate', kind: 'engine', min: 0.05, max: 2, def: 0.25, log: true, fmt: (v) => `${v.toFixed(2)} Hz`,
        hint: 'How fast each oscillator\'s resistor wanders when Resistor drift is on: the wander keeps its course for about 1/this seconds. Faster is a wobble; slower, a gradual detuning.' },
    ],
  },
  {
    id: 'circuit', title: 'Oscillator circuit',
    params: [
      { id: 'vNom', label: 'Supply voltage', face: 'dial', kind: 'engine', min: 100, max: 400, step: 1, def: 150, fmt: (v) => `${v.toFixed(0)} V`,
        hint: 'Higher supply → straighter ramp (more sawtooth-like).' },
      { id: 'vStrike', label: 'Lamp striking voltage', kind: 'engine', min: 70, max: 110, step: 0.5, def: 90, fmt: (v) => `${v.toFixed(1)} V`,
        hint: 'The voltage at which a neon lamp fires and dumps its capacitor. Nearer the supply, the charging curve bends further before it fires: a rounder, less sawtooth-like wave. Each resistor is recut to keep its pitch, and the pulses\' capture window moves with the voltages, so how readily chords lock changes too.' },
      { id: 'vExt', label: 'Lamp extinction voltage', kind: 'engine', min: 40, max: 85, step: 0.5, def: 60, fmt: (v) => `${v.toFixed(1)} V`,
        hint: 'The voltage at which a lamp\'s glow goes out and its capacitor starts charging again. With the striking voltage it sets the sawtooth\'s swing, which the pulse coupling is a share of, and how much of the charging curve each cycle uses. Each resistor is recut to keep its pitch.' },
      { id: 'attack', label: 'Key attack', kind: 'engine', min: 0.001, max: 0.3, def: 0.004, log: true, fmt: (v) => `${(v * 1000).toFixed(0)} ms`,
        hint: 'How long a key takes to power its lamp up and key its output, as an organ keyer does. Velocity scales it: the softest key takes eight times as long, the hardest an eighth.' },
      { id: 'release', label: 'Key release', kind: 'engine', min: 0.005, max: 1, def: 0.03, log: true, fmt: (v) => `${(v * 1000).toFixed(0)} ms`,
        hint: 'How long the output takes to fade when a key is let go; the lamp runs on until it is silent. A slow lift takes up to four times as long.' },
    ],
  },
  {
    id: 'sound', title: 'Sound', open: false,
    params: [
      { id: 'tone', label: 'Tone (low-pass)', perform: true, kind: 'mix', min: 300, max: 16000, def: 2500, log: true, fmt: (v) => `${(v / 1000).toFixed(1)} kHz`,
        hint: 'The corner of a low-pass on the output: the sawtooths\' harmonics above it fall away, so lower is darker and less buzzy.' },
      { id: 'body', label: 'Resonant body', kind: 'mix', min: 0, max: 1, step: 0.01, def: 0.5, fmt: (v) => v.toFixed(2),
        hint: 'How much of the sound passes through a small resonant body (a synthetic response of 700 damped modes) rather than straight out: it colours and warms the bare sawtooths.' },
      { id: 'width', label: 'Stereo spread', kind: 'engine', min: 0, max: 1, step: 0.01, def: 0.5, fmt: (v) => v.toFixed(2),
        hint: 'How far the keys spread across the stereo field, C2 at the left to C7 at the right at 1. 0: every key in the middle.' },
    ],
  },
  {
    id: 'output', title: 'Output',
    params: [
      { id: 'room', label: 'Room', kind: 'mix', min: 0, max: 1, step: 0.01, def: 0.3, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, kind: 'mix', min: 0, max: 2, step: 0.01, def: 0.7, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const ALL_PARAMS = GROUPS.flatMap((g) => g.params);
export const DEFAULTS = Object.fromEntries(ALL_PARAMS.map((p) => [p.id, p.def]));

export const PRESETS = [
  { name: 'Default (5.5%): triads lock just in every voicing; bare semitones merge', p: {} },
  { name: 'Uncoupled: plain equal temperament', p: { kick: 0 } },
  { name: 'Barely coupled (1%): octaves, fifths, fourths lock; thirds beat', p: { kick: 0.01 } },
  { name: 'Weaker (4.5%): semitones stay apart, minor sixths miss 8:5', p: { kick: 0.045 } },
  { name: 'Strong (7%): minor 7th → 7:4, semitones merge', p: { kick: 0.07 } },
  { name: 'Very strong (11%): minor 6ths collapse into fifths', p: { kick: 0.11 } },
  { name: 'Badly tuned, rescued by coupling', p: { mistune: 25, kick: 0.06 } },
  { name: 'Drifting resistors, held together', p: { drift: 12, driftRate: 0.4, kick: 0.05 } },
  { name: 'Just-tuned in C, no coupling (compare)', p: { tuning: 'just', tonic: 0, kick: 0 } },
  { name: 'Rail sag only (slow, weak coupling)', p: { kick: 0, rSrc: 150e3 } },
  { name: 'High supply (380 V): straighter, brighter ramps', p: { vNom: 380 } },
];
