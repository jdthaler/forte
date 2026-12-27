// trautonium-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;
const time = (v) => (v < 1 ? `${(v * 1000).toFixed(v < 0.01 ? 1 : 0)} ms` : `${v.toFixed(2)} s`);
const hz = (v) => (v < 1000 ? `${v.toFixed(0)} Hz` : `${(v / 1000).toFixed(2)} kHz`);

// The four dividers of Sala's Mixtur-Trautonium: each a lamp of its own, fired by every n-th pulse
// of the master (1–24, as his rotary switches), mixed in at its own level.
const divided = (P) => P.sub1 > 0 || P.sub2 > 0 || P.sub3 > 0 || P.sub4 > 0;
const DIVIDERS = [2, 3, 4, 5].map((def, i) => [
  { id: `sub${i + 1}`, label: `Divider ${i + 1} level`, min: 0, max: 1, def: 0, step: 0.01, fmt: pct, hint: `How much of divider ${i + 1}’s sawtooth goes into the mixture. At zero it is switched out.` },
  { id: `div${i + 1}`, label: `Divider ${i + 1} (÷n)`, min: 1, max: 24, def, step: 1, fmt: (v) => `÷${v.toFixed(0)}`, showIf: (P) => P[`sub${i + 1}`] > 0, hint: `The whole number that divider ${i + 1}’s lamp divides the master’s pulses by: it fires on every n-th of them and sounds the note’s n-th subharmonic, f/n. Sala set his on 24-position switches.` },
]);

// Trautwein's resonant circuits: a coil and a rotary capacitor each, rung by every discharge of the lamps.
const FORMANT_DEF = [[500, 8, 1], [1400, 8, 0.6], [2600, 10, 0], [3600, 12, 0]];
const FORMANTS = FORMANT_DEF.map(([f, q, g], i) => [
  { id: `g${i + 1}`, label: `Circuit ${i + 1} level`, min: 0, max: 1, def: g, step: 0.01, fmt: pct, hint: 'How much of this circuit goes to the amplifier. Trautwein’s first instrument had one resonant circuit, Telefunken’s version of 1933 room for a second, and Sala’s Mixtur-Trautonium four to a manual.' },
  { id: `f${i + 1}`, label: `Circuit ${i + 1} tuning`, perform: i < 2, min: 80, max: 6000, def: f, log: true, fmt: hz, showIf: (P) => P[`g${i + 1}`] > 0, hint: i === 0
    ? 'The resonant frequency 1/2π√LC of the first circuit, turned with its rotary capacitor: fixed, whatever note is played, so it lifts whichever harmonics fall near it, as a vowel’s formant does. The mod wheel sweeps it up from here.'
    : `The resonant frequency 1/2π√LC of circuit ${i + 1}, turned with its rotary capacitor: fixed, whatever note is played.` },
  { id: `q${i + 1}`, label: `Circuit ${i + 1} ring (its Q)`, min: 1, max: 40, def: q, log: true, fmt: (v) => `Q ${v.toFixed(1)}`, showIf: (P) => P[`g${i + 1}`] > 0, hint: 'How long the circuit rings after each discharge: a long ring sounds shrill, a short one round. It is the quality factor, √(L/C)/R: a high one also picks out the harmonics near its tuning more sharply. Each discharge rings it equally hard, so a sharper circuit rings longer and louder. Low notes ring it once a period, so a high Q sounds as a pitched click under them.' },
]);

export const GROUPS = [
  {
    title: 'Wire and pedal',
    params: [
      { id: 'mode', label: 'Playing', type: 'select', def: 'keys', perform: true, options: [['keys', 'Keys: a wire for every key'], ['wire', 'One wire: the tone slides from key to key']], hint: 'The Trautonium is played on a resistance wire over a metal rail: wherever the finger presses the wire onto the rail sets the pitch, and a finger sliding along it glides. Keys gives every key a manual of its own, so chords play; One wire is the instrument as built, a single tone that slides to each key pressed while another is held, and back when it lets go.' },
      { id: 'glide', label: 'Finger slide (key to key)', perform: true, min: 0.005, max: 1.5, def: 0.15, log: true, fmt: time, showIf: (P) => P.mode === 'wire', hint: 'How long the finger takes to slide along the wire to the next key while the first is held, whether the two are a semitone or four octaves apart. It moves at a steady speed and the notes lie evenly along the wire, so every semitone on the way takes as long, high or low.' },
      { id: 'press', label: 'Finger’s press (attack)', min: 0.001, max: 0.3, def: 0.012, log: true, fmt: time, hint: 'How long a note takes to swell to about two thirds of its loudness, as the finger presses the wire onto the rail: longer is a softer, bowed start. The rail’s pressure sensor (Sala’s manuals) sets the loudness; velocity and aftertouch press harder. A hard key takes half as long, a soft one half as long again.' },
      { id: 'lift', label: 'Finger’s lift (release)', min: 0.002, max: 1, def: 0.03, log: true, fmt: time, hint: 'How long a released note takes to fall to about a third of its loudness, as the finger lets go: then the wire leaves the rail and the lamps stop.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.75, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How hard the computer keys press the wire. Aftertouch presses harder still.' },
      { id: 'swell', label: 'Volume pedal', perform: true, min: 0, max: 1, def: 1, step: 0.01, fmt: pct, hint: 'The foot pedal that set the 1930 Trautonium’s loudness (MIDI CC11, expression).' },
    ],
  },
  {
    title: 'Mixture',
    params: [
      { id: 'supply', label: 'Supply voltage', min: 95, max: 400, def: 150, log: true, fmt: (v) => `${v.toFixed(0)} V`, hint: 'The voltage the capacitor charges toward through the wire. The neon lamp strikes at 90 V and goes out at 60 V, as a small modern one does (Trautwein’s struck near 130 V). Near 90 V the charging curve bends over before the lamp fires; far above, the ramp is straight. The Lamps view shows the bend, but the ear hardly can: the jump back, which makes the harmonics, is the same. Every key is retuned for it, so the pitch stays.' },
      { id: 'master', label: 'Master level', min: 0, max: 1, def: 1, step: 0.01, fmt: pct, hint: 'How much of the master lamp, the one the wire tunes, goes into the mixture. At zero it still runs and fires the dividers, silently.' },
      ...DIVIDERS[0], ...DIVIDERS[1],
    ],
  },
  {
    title: 'Dividers 3 and 4',
    params: [
      ...DIVIDERS[2], ...DIVIDERS[3],
      { id: 'sync', label: 'Sync pulse', perform: true, min: 0, max: 0.25, def: 0.03, step: 0.001, fmt: (v) => `${(v * 100).toFixed(1)} % of the swing`, showIf: divided, hint: 'How far each of the master’s discharges lifts the dividers’ lamps toward striking, as a fraction of the lamp’s 30 V swing. A divider close enough to striking fires with the master. Too weak and the dividers slip out of step and drift flat; too strong and the high dividers fire a pulse early, ÷(n−1) instead of ÷n.' },
      { id: 'slack', label: 'Dividers’ slack', min: 0, max: 0.15, def: 0.02, step: 0.001, fmt: (v) => `${(v * 100).toFixed(1)} % slow`, showIf: divided, hint: 'How much slower than f/n each divider’s lamp would run on its own: its timing resistor is ganged to the wire, so it tracks the master. It must run a little slow for the master’s pulse to catch it; the sync pulse has to cover the slack.' },
    ],
  },
  {
    title: 'Formant circuits 1 and 2',
    params: [
      { id: 'dry', label: 'Direct sawtooth', min: 0, max: 1, def: 0.25, step: 0.01, fmt: pct, hint: 'How much of the mixture’s sawtooth goes to the amplifier around the resonant circuits.' },
      ...FORMANTS[0], ...FORMANTS[1],
    ],
  },
  {
    title: 'Formant circuits 3 and 4',
    params: [
      ...FORMANTS[2], ...FORMANTS[3],
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: pct },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Trautonium (Trautwein, 1930)', p: {} },
    { name: 'Cello on one wire', p: { mode: 'wire', glide: 0.08, press: 0.09, lift: 0.12, f1: 230, q1: 4, f2: 480, q2: 5, g2: 0.8, f3: 1300, q3: 5, g3: 0.4, f4: 2800, q4: 4, g4: 0.25, dry: 0.12, supply: 120 } },
    { name: 'Fat lead: one wire over its sub-octave', p: { mode: 'wire', glide: 0.05, sub1: 0.7, master: 0.7, dry: 0.6, f1: 900, f2: 2200, q1: 3, q2: 3, supply: 400, press: 0.004 } },
    { name: 'Squelch bass: one sharp circuit on the wheel', p: { mode: 'wire', glide: 0.06, f1: 350, q1: 22, g2: 0, sub1: 0.6, press: 0.003, master: 0.8 } },
    { name: 'Muted brass: two high circuits', p: { f1: 1500, q1: 4, f2: 2500, q2: 6, g2: 0.9, dry: 0.03, press: 0.025, lift: 0.06 } },
    { name: 'A choir of “ah”', p: { press: 0.25, lift: 0.6, f1: 650, q1: 7, f2: 1080, q2: 9, g2: 0.7, f3: 2650, q3: 14, g3: 0.35, f4: 2900, q4: 16, g4: 0.3, dry: 0.05, supply: 130 } },
    { name: 'Dark pad: a soft lamp and two undertones', p: { press: 0.3, lift: 1, sub1: 0.8, sub3: 0.5, master: 0.6, f1: 220, q1: 2, f2: 500, q2: 2, g2: 0.4, dry: 0.1 } },
    { name: 'Power fifth: ÷2 and ÷3, the master silent', p: { master: 0, sub1: 0.8, sub2: 0.9, dry: 0.6, f1: 300, f2: 1200, press: 0.003 } },
  ]),
  ...under('Undertones', [
    { name: 'Mixtur: the undertones ÷2 ÷3 ÷4 ÷5', p: { master: 0.8, sub1: 0.7, sub2: 0.55, sub3: 0.45, sub4: 0.35 } },
    { name: 'Mixtur solo: one wire over its own undertones', p: { mode: 'wire', glide: 0.2, sub1: 0.5, sub2: 0.35, press: 0.04, lift: 0.12, f1: 600, q1: 5, master: 0.8 } },
    { name: 'Subharmonic bass (÷2 and ÷4)', p: { master: 0.6, div1: 2, div2: 4, sub1: 0.8, sub2: 0.6 } },
    { name: 'Undertones ÷4 ÷5 ÷6: every key a minor chord', p: { master: 0, div1: 4, sub1: 0.9, div2: 5, sub2: 0.8, div3: 6, sub3: 0.9, dry: 0.4 } },
    { name: 'Undertones ÷4 to ÷7: the seventh, upside down', p: { master: 0, div1: 4, sub1: 0.8, div2: 5, sub2: 0.8, div3: 6, sub3: 0.8, div4: 7, sub4: 0.8, dry: 0.3 } },
    { name: 'Major seventh from one key: ÷8, ÷10, ÷12 and ÷15', p: { master: 0, div1: 8, div2: 10, div3: 12, div4: 15, sub1: 0.7, sub2: 0.7, sub3: 0.7, sub4: 0.8, q1: 4, q2: 4, press: 0.06, lift: 0.25 } },
    { name: 'Organum: octaves and fifths below every note', p: { master: 0.5, div4: 6, sub1: 0.35, sub2: 0.4, sub3: 0.3, sub4: 0.35, dry: 0.35, press: 0.06, lift: 0.2 } },
    { name: 'Octaves below: ÷2 ÷4 ÷8 ÷16', p: { master: 0.5, sub1: 0.5, div2: 4, sub2: 0.5, div3: 8, sub3: 0.5, div4: 16, sub4: 0.5, dry: 0.2 } },
    { name: 'Three on two: ÷16 against ÷24 on a low key', p: { master: 0, div1: 24, div2: 16, sub1: 1, sub2: 0.8, dry: 0, f1: 120, q1: 12, f2: 250, q2: 12, press: 0.002 } },
    { name: 'Growl: ÷8 rattling through a vowel', p: { master: 0, div1: 8, sub1: 1, f1: 450, q1: 10, f2: 1700, q2: 12, g2: 0.9, f3: 2500, g3: 0.5, dry: 0.15 } },
  ]),
  ...under('Vowels and instruments', [
    { name: 'Vowel “ah” (700 Hz and 1.1 kHz)', p: { f1: 700, f2: 1100, q1: 10, q2: 10, g2: 0.8, dry: 0.15 } },
    { name: 'Vowel “ee” (300 Hz and 2.3 kHz)', p: { f1: 300, f2: 2300, q1: 10, q2: 12, g2: 0.8, dry: 0.15 } },
    { name: 'Vowel “oo” (300 and 800 Hz)', p: { f1: 300, f2: 800, q1: 10, q2: 10, g2: 0.7, dry: 0.1 } },
    { name: 'A sung “ah”: four formants, two near 3 kHz', p: { f1: 650, q1: 9, f2: 1080, q2: 12, g2: 0.8, f3: 2650, q3: 18, g3: 0.6, f4: 2900, q4: 20, g4: 0.6, dry: 0 } },
    { name: 'Bassoon: 480 and 1250 Hz, an octave down', p: { f1: 480, q1: 6, f2: 1250, q2: 6, dry: 0.1, master: 0.6, sub1: 0.8 } },
    { name: 'Oboe: 1400 and 3000 Hz', p: { f1: 1400, q1: 6, f2: 3000, g2: 0.7, dry: 0.05 } },
    { name: 'Cor anglais: 930 and 2300 Hz, a slow press', p: { f1: 930, q1: 7, f2: 2300, g2: 0.5, dry: 0.05, press: 0.03 } },
    { name: 'Tuba: 300 Hz, an octave down', p: { f1: 300, q1: 3, g2: 0, dry: 0.03, press: 0.04, master: 0.4, sub1: 1 } },
    { name: 'Bowed: slow fingers on three broad circuits', p: { press: 0.12, lift: 0.25, f1: 300, q1: 5, f2: 1000, q2: 5, g2: 0.7, f3: 2300, q3: 6, g3: 0.4, dry: 0.1 } },
  ]),
  ...under('The wire', [
    { name: 'One wire, sliding between keys', p: { mode: 'wire' } },
    { name: 'Siren: a finger that takes a second and a half', p: { mode: 'wire', glide: 1.5, press: 0.2, lift: 0.4, f1: 800, q1: 25, f2: 1600, q2: 25, g2: 0.8, dry: 0.05, sub1: 0.5 } },
    { name: 'A slow slide: every octave as long as the last', p: { mode: 'wire', glide: 1.5, master: 0.6, sub1: 0.5, dry: 0.15, q1: 14, q2: 14 } },
  ]),
  ...under('Sounds for film', [
    { name: 'Bird screams, after Sala’s for The Birds (1963)', p: { mode: 'wire', glide: 0.03, master: 0.2, div1: 3, div2: 5, div3: 7, div4: 11, sub1: 0.6, sub2: 0.8, sub3: 0.8, sub4: 0.8, sync: 0.012, f1: 2600, q1: 14, f2: 3800, q2: 18, g2: 1, f3: 5200, q3: 20, g3: 0.8, dry: 0, press: 0.004 } },
    { name: 'Hammering: a beak on wood', p: { master: 0, div1: 24, div2: 23, sub1: 1, sub2: 0.9, dry: 0, q1: 12, q2: 12, f1: 300, f2: 900, press: 0.001 } },
    { name: 'Wing beats: slow pulses ring the circuits', p: { master: 0, div1: 24, sub1: 1, dry: 0, q1: 25, q2: 25, g3: 0.5 } },
    { name: 'Glass whistling over a drone', p: { f1: 3000, q1: 40, f2: 4200, q2: 40, g2: 0.8, dry: 0.12, sub1: 0.7, master: 0.5, press: 0.25, lift: 0.7 } },
    { name: 'Drum machine: 2 against 3 on the lowest keys', p: { master: 0, div1: 24, sub1: 1, div2: 16, sub2: 0.8, dry: 0, f1: 80, q1: 25, f2: 190, q2: 20, g2: 0.7, f3: 900, g3: 0.4, f4: 4000, q4: 2, g4: 0.3 } },
  ]),
  ...under('The lamp and its circuits', [
    { name: 'The bare lamp (no resonant circuits)', p: { dry: 1, g1: 0, g2: 0 } },
    { name: 'Ringing circuits (Q 40)', p: { q1: 40, q2: 40, dry: 0.1 } },
    { name: 'All four circuits, ringing', p: { g1: 0.8, g2: 0.8, g3: 0.8, g4: 0.8, q1: 14, q2: 14, q3: 16, q4: 18, dry: 0 } },
    { name: 'One sharp circuit picks out single harmonics', p: { f1: 1200, q1: 40, g2: 1, f2: 300, q2: 6, dry: 0 } },
    { name: 'Whistling circuits: the note is only a rhythm', p: { mode: 'wire', glide: 0.08, f1: 3000, q1: 40, f2: 3600, q2: 40, g2: 1, dry: 0, sub1: 0.6 } },
    { name: 'Weak sync: the dividers slip', p: { sync: 0.004, master: 0.8, sub1: 0.7, sub2: 0.55, sub3: 0.45, sub4: 0.35 } },
    { name: 'Strong sync: ÷10 and ÷16 fire a pulse early', p: { sync: 0.1, div1: 2, div2: 5, div3: 10, div4: 16, master: 0.6, sub1: 0.7, sub2: 0.7, sub3: 0.6, sub4: 0.5 } },
    { name: 'Dividers cut loose: a slow beat with the master', p: { sync: 0, slack: 0.004, master: 0.7, div1: 1, sub1: 0.7, div2: 2, sub2: 0.5 } },
  ]),
];
