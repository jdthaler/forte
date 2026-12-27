// sync-params.js — knobs for the Huygens keyboard.
//
// kind: 'engine' → audio thread; 'tune' → recompute each key's design
// frequency; 'mix' → Web Audio graph.

import { PC } from './tuning.js';
import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const cents = (v) => `${v.toFixed(1)} ¢`;

export const GROUPS = [
  {
    id: 'coupling', title: 'Coupling',
    params: [
      { id: 'kick', label: 'Pulse coupling', perform: true, kind: 'engine', min: 0, max: 0.15, step: 0.001, def: 0.055,
        fmt: (v) => (v === 0 ? 'off' : `${(v * 100).toFixed(1)} % of swing`),
        hint: 'How far a flash lifts the voltage across the other lamps: one that close to striking goes off with it. Fifths lock from 0.3 %, major thirds from 2.6 %, minor sixths from 5.2 %; but above 4.6 % a bare semitone merges into one pitch, and above 9 % a whole tone. ↑/↓ or MIDI mod wheel.' },
      { id: 'rSrc', label: 'Rail-sag coupling', kind: 'engine', min: 0, max: 200e3, step: 1000, def: 0,
        fmt: (v) => (v === 0 ? 'off' : `${(v / 1000).toFixed(0)} kΩ`),
        hint: 'Slow coupling through the shared supply’s source resistance. Weak — compare it with the pulses.' },
      { id: 'pitchHold', label: 'Pitch hold (supply servo)', kind: 'engine', type: 'checkbox', def: true,
        hint: 'Pulses only advance lamps, so locked chords run sharp. The servo trims the supply voltage, which scales every period equally: a chord starts sharp and settles within about a second. Off, it stays sharp.' },
    ],
  },
  {
    id: 'tuning', title: 'Design tuning',
    params: [
      { id: 'tuning', label: 'Tuned to', kind: 'tune', type: 'select', def: 'et',
        shortLabels: ['Equal', '5-limit just'],
        options: [['et', 'Equal temperament'], ['just', '5-limit just (fixed tonic)']],
        hint: 'What each key’s resistor is cut for before the coupling acts: equal temperament, or a 5-limit just scale above a fixed tonic (1, 16/15, 9/8, 6/5, 5/4, 4/3, 45/32, 3/2, 8/5, 5/3, 9/5, 15/8). Coupled, chords pull onto just ratios either way.' },
      { id: 'tonic', label: 'Just tonic', kind: 'tune', type: 'select', def: 0, options: PC.map((n, i) => [i, n]), showIf: (P) => P.tuning === 'just',
        hint: 'The key the just scale is built on, its 1/1. Chords far from it meet the scale’s off intervals (on C, D–A is 40/27, a comma narrower than 3/2), which the coupling then has to pull in.' },
      { id: 'mistune', label: 'Random mistuning', kind: 'tune', min: 0, max: 40, step: 0.5, def: 0, fmt: cents,
        hint: 'Each key off by a fixed random amount, up to this. Coupling can mend it: at 8 % nearly all major and minor triads lock pure at up to 15 ¢, and at the default 5.5 % most do at 10 ¢.' },
      { id: 'drift', label: 'Resistor drift', kind: 'engine', min: 0, max: 20, step: 0.5, def: 0, fmt: cents,
        hint: 'How far each lamp wanders, slowly and at random. At 8 % coupling a chord stays locked through about 6 ¢ nearly all the time; at the default 5.5 % it slips out of lock and back.' },
      { id: 'driftRate', label: 'Drift rate', kind: 'engine', min: 0.05, max: 2, def: 0.25, log: true, fmt: (v) => `${v.toFixed(2)} Hz`,
        hint: 'How fast each oscillator’s resistor wanders when Resistor drift is on: the wander keeps its course for about 1/this seconds. Faster is a wobble; slower, a gradual detuning.' },
    ],
  },
  {
    id: 'circuit', title: 'Oscillator circuit',
    params: [
      { id: 'vNom', label: 'Supply voltage', kind: 'engine', min: 100, max: 400, step: 1, def: 150, fmt: (v) => `${v.toFixed(0)} V`,
        hint: 'Higher supply → straighter ramp (more sawtooth-like). A low one also locks chords more strongly: at 100 V a whole tone merges into one pitch.' },
      { id: 'vStrike', label: 'Striking voltage (of the lamps)', kind: 'engine', min: 70, max: 110, step: 0.5, def: 90, fmt: (v) => `${v.toFixed(1)} V`,
        hint: 'The voltage at which a neon lamp fires and dumps its capacitor. Nearer the supply, the charging curve bends further before it fires: a rounder, less sawtooth-like wave. Each resistor is recut to keep its pitch, and the pulses’ capture window moves with the voltages, so how readily chords lock changes too. Higher is louder.' },
      { id: 'vExt', label: 'Extinction voltage (of the lamps)', kind: 'engine', min: 40, max: 85, step: 0.5, def: 60, fmt: (v) => `${v.toFixed(1)} V`,
        hint: 'The voltage at which a lamp’s glow goes out and its capacitor starts charging again. With the striking voltage it sets the sawtooth’s swing, which the pulse coupling is a share of, and how much of the charging curve each cycle uses. Each resistor is recut to keep its pitch. Lower is louder.' },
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
        hint: 'The corner of a low-pass on the output: the sawtooths’ harmonics above it fall away, so lower is darker and less buzzy.' },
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
      { id: 'volume', label: 'Volume', perform: true, kind: 'mix', min: 0, max: 2, step: 0.01, def: 0.7, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const ALL_PARAMS = GROUPS.flatMap((g) => g.params);
export const DEFAULTS = Object.fromEntries(ALL_PARAMS.map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('How strongly the lamps pull', [
    { name: 'Coupled neon lamps (5.5 %): triads lock pure', p: {} },
    { name: '0 %: uncoupled, plain equal temperament', p: { kick: 0 } },
    { name: '1 %: fifths and fourths lock, thirds still beat', p: { kick: 0.01 } },
    { name: '4.5 %: semitones stay apart, minor sixths miss 8:5', p: { kick: 0.045 } },
    { name: '7 %: C–E–G–B♭ locks as 4 : 5 : 6 : 7', p: { kick: 0.07 } },
    { name: '11 %: minor sixths collapse into fifths', p: { kick: 0.11 } },
    { name: '15 %: seconds and minor thirds fuse into one', p: { kick: 0.15 } },
  ]),
  ...under('Voices to play', [
    { name: 'String ensemble: wandering lamps, pulled together', p: { pitchHold: false, kick: 0.045, attack: 0.03, release: 0.45, tone: 4200, body: 0.85, width: 1, drift: 6, driftRate: 0.5 } },
    { name: 'A dark pad: sevenths lock to 4 : 5 : 6 : 7', p: { kick: 0.07, attack: 0.006, release: 0.9, tone: 900, body: 0.8, width: 0.9 } },
    { name: 'Round and warm: lamps that strike late', p: { vNom: 112, vStrike: 110, vExt: 40, kick: 0.008, tone: 1400, attack: 0.006, release: 0.12, body: 0.3 } },
    { name: 'Bare sawtooth lead', p: { vNom: 400, kick: 0, tone: 14000, body: 0, width: 0.1, attack: 0.002, release: 0.02 } },
    { name: 'Brass section: a scoop into chords that lock', p: { pitchHold: false, vNom: 300, tone: 5500, attack: 0.045, release: 0.07, body: 0.6, width: 0.6, kick: 0.07 } },
    { name: 'A bass from one lamp', p: { tone: 420, body: 0.15, width: 0, attack: 0.002, release: 0.06, vNom: 300, kick: 0.05 } },
    { name: 'Honky-tonk organ: every key off, nothing pulls', p: { kick: 0, mistune: 28, tone: 5000, body: 1, width: 1, release: 0.05 } },
    { name: 'Choir of lamps: slow, soft and wide', p: { attack: 0.15, release: 0.6, tone: 900, body: 1, width: 1, drift: 4, driftRate: 0.2 } },
    { name: 'Street organ: bright, boxy, a shade out of tune', p: { tone: 6000, body: 1, attack: 0.01, release: 0.05, mistune: 8, drift: 3, driftRate: 1, width: 1, kick: 0.01 } },
    { name: 'Slow lamps: an organ that breathes', p: { attack: 0.3, release: 1, tone: 900 } },
    { name: 'Lamps warming up: every note climbs to its pitch', p: { pitchHold: false, attack: 0.15, release: 0.35, tone: 3200, kick: 0.05, width: 0.8 } },
    { name: 'A nervous swarm: fast drift, no coupling', p: { kick: 0, drift: 20, driftRate: 2, tone: 7000, body: 0.2, width: 1, release: 0.4 } },
  ]),
  ...under('Out of tune, then pulled in', [
    { name: 'Badly tuned, uncoupled: before the rescue', p: { mistune: 15, kick: 0 } },
    { name: 'Badly tuned, rescued by coupling', p: { mistune: 15, kick: 0.08 } },
    { name: 'Drifting resistors, uncoupled: they come apart', p: { drift: 6, driftRate: 0.4, kick: 0 } },
    { name: 'Drifting resistors, held together', p: { drift: 6, driftRate: 0.4, kick: 0.08 } },
    { name: 'Just in C, uncoupled: play D–A, a comma narrow', p: { tuning: 'just', tonic: 0, kick: 0 } },
    { name: 'Just in C, coupled: D–A heals to a pure fifth', p: { tuning: 'just' } },
    { name: 'The wolf itself: meantone, uncoupled', p: { temperament: 'meantone', kick: 0 } },
    { name: 'The wolf tamed: meantone, coupled 5.5%', p: { temperament: 'meantone' } },
  ]),
  ...under('The circuit on the bench', [
    { name: 'Lamps on the brink: the bass follows the tune', p: { vNom: 112, vStrike: 110, vExt: 40, pitchHold: false } },
    { name: 'A 100 V bench supply: rounded, dark ramps', p: { vNom: 100, tone: 1200 } },
    { name: 'Raw sawtooths: no box, no filter', p: { tone: 14000, body: 0, attack: 0.001, release: 0.015 } },
    { name: 'Glow-lamp solo, near the Trautonium', p: { vNom: 350, tone: 5000, body: 0.8, attack: 0.02, release: 0.15, kick: 0 } },
    { name: '4 : 5 : 6 : 7, no pitch hold: it runs sharp', p: { kick: 0.07, pitchHold: false } },
  ]),
];
