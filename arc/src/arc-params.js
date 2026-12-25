// arc-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint
// says what it does to the sound. Velocity has no meaning on Duddell's keyboard (a key only
// closes a contact), so there is none.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2);

export const GROUPS = [
  {
    title: 'The arc',
    params: [
      { id: 'current', label: 'Arc current', face: 'dial', perform: true, min: 1.5, max: 20, def: 3, log: true, fmt: (v) => `${f2(v)} A`,
        hint: 'The direct current the rheostat lets through. Less current, steeper falling curve and a stronger negative resistance; more and the arc stops singing, then hisses (mod wheel).' },
      { id: 'gap', label: 'Electrode gap', perform: true, min: 0.5, max: 8, def: 3, step: 0.05, fmt: (v) => `${f2(v)} mm`,
        hint: 'A longer arc burns at a higher voltage, falls more steeply (Ayrton’s c + d·l) and starts to hiss only at a larger current.' },
      { id: 'tau', label: 'Column time constant τ', min: 5, max: 300, def: 26, log: true, fmt: (v) => `${v < 10 ? f1(v) : v.toFixed(0)} µs`,
        hint: 'How fast the column heats and cools. Slow (thick carbons): a fat hysteresis loop, flatter notes and a low ceiling, above which keys stay silent. Fast (Poulsen’s hydrogen-cooled arc): the arc follows its static curve to high notes.' },
      { id: 'restrike', label: 'Re-strike voltage', min: 1.1, max: 2.5, def: 1.25, step: 0.01, fmt: (v) => `${f2(v)} × burning`,
        hint: 'How far the column can cool before the white-hot carbons re-strike it. Low: the current never stops (Duddell’s first kind, a clear note). High: the arc goes out and re-strikes every cycle (the second kind, buzzing).' },
      { id: 'hiss', label: 'Hissing', min: 0, max: 2, def: 1, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %`,
        hint: 'Strength of the conductance noise above Ayrton’s hissing current, when air reaches the crater. 0 keeps the arc silent at any current.' },
    ],
  },
  {
    title: 'The circuit',
    params: [
      { id: 'mode', label: 'Arcs', type: 'select', def: 'mono',
        options: [['mono', 'One arc (Duddell)'], ['poly', 'Several arcs'], ['talk', 'Talking arc (Simon)']],
        hint: 'One arc: keys held together put their capacitors in parallel and the pitch drops. Several arcs: each key gets an arc lamp of its own. Talking arc: the keys play a singer into a microphone coupled to the arc.' },
      { id: 'arcs', label: 'Number of arcs', min: 2, max: 6, def: 4, step: 1, fmt: (v) => `${v} lamps`, showIf: (P) => P.mode === 'poly',
        hint: 'Arc lamps on the bench, each with its own coil and capacitors; a key takes a free one, or the longest-sounding.' },
      { id: 'coil', label: 'Coil L', min: 3, max: 100, def: 20, log: true, fmt: (v) => `${v < 10 ? f1(v) : v.toFixed(0)} mH`,
        hint: 'The fixed coil; each key’s capacitor is cut for it. A small coil with big capacitors (low L/C) speaks fast, bright and pulled flat; a big coil with small capacitors speaks slowly and purely.', showIf: (P) => P.mode !== 'talk' },
      { id: 'coilR', label: 'Coil resistance', min: 0.02, max: 4, def: 0.3, log: true, fmt: (v) => `${v.toFixed(v < 1 ? 2 : 1)} Ω`,
        hint: 'The musical circuit’s loss. The arc sings only while its negative resistance outweighs it; near that edge the notes grow slowly and quietly.', showIf: (P) => P.mode !== 'talk' },
      { id: 'tune', label: 'Capacitors cut by', type: 'select', def: 'arc',
        options: [['arc', 'the sounding note'], ['kelvin', 'Kelvin’s formula']],
        hint: 'Kelvin’s formula 1/(2π√LC) ignores the arc: its thermal lag acts as a small inductance, and the notes sound about 1 % flat.', showIf: (P) => P.mode !== 'talk' },
    ],
  },
  {
    title: 'Talking arc',
    empty: 'Set Arcs (in The circuit) to Talking arc to speak into the arc through a microphone.',
    params: [
      { id: 'voice', label: 'Microphone level', face: 'knob', min: 0, max: 6, def: 2, step: 0.05, fmt: (v) => `${f2(v)} V`, showIf: (P) => P.mode === 'talk',
        hint: 'The EMF the microphone transformer puts into the arc circuit. The arc turns the current it drives into sound; too little arc current and the arc howls on its own.' },
    ],
  },
  {
    title: 'Listening',
    params: [
      { id: 'dist', label: 'Listening distance', min: 0.3, max: 5, def: 1, log: true, fmt: (v) => `${f2(v)} m`,
        hint: 'The arc is a small source: its pressure falls as 1/r.' },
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
    { name: 'Duddell’s singing arc', p: {} },
    { name: 'Fat bass: a heavy arc, out and back every cycle', p: { restrike: 2.5, coil: 6, current: 6, gap: 6, tau: 30, dist: 2.3 } },
    { name: 'Arc strings: four lamps that swell in', p: { mode: 'poly', coil: 70, coilR: 1.6 } },
    { name: 'Arc cellos: a rasp that speaks late', p: { mode: 'poly', restrike: 2.5, coil: 60, current: 6, gap: 6, tau: 6, dist: 1.5 } },
    { name: 'Buzzing organ in a gale: four lamps hissing', p: { mode: 'poly', current: 7.5, hiss: 2, coil: 10, restrike: 2.2, dist: 2 } },
    { name: 'Six lamps: play chords, one arc a key', p: { mode: 'poly', arcs: 6 } },
    { name: 'Six slow lamps: chords', p: { mode: 'poly', arcs: 6, coil: 100, coilR: 2, tau: 15 } },
    { name: 'Two lamps for a tune and a drone', p: { mode: 'poly', arcs: 2, gap: 6, coil: 60 } },
  ]),
  ...under('Lamps of the past', [
    { name: 'Enclosed arc lamp: a long, slow arc', p: { gap: 8, current: 6.6, coil: 40, dist: 2.5 } },
    { name: 'A street of open arc lamps, hissing', p: { mode: 'poly', current: 9.6, hiss: 0.6, dist: 5 } },
    { name: 'Thick carbons: fat and reedy, silent at the top', p: { tau: 60, restrike: 1.9, coil: 8 } },
    { name: 'Poulsen’s radio arc, slowed to sound: it snarls', p: { tau: 5, restrike: 2.5, coil: 6, dist: 2 } },
  ]),
  ...under('The arc itself', [
    { name: 'Nine amperes: singing and hissing at once', p: { current: 9 } },
    { name: 'Nine amperes, no hiss: a second to wake', p: { current: 9, hiss: 0 } },
    { name: 'Buzzing: the arc goes out and re-strikes', p: { restrike: 2.2 } },
    { name: 'Torn arc: a snarl that breaks up below C4', p: { restrike: 2.5, coil: 3, gap: 6, tau: 6, dist: 2.4 } },
    { name: 'A short arc (1 mm): low voltage, a gentle curve', p: { gap: 1 } },
    { name: 'A long arc (6 mm)', p: { gap: 6 } },
    { name: 'The longest arc: eight millimetres of flame', p: { gap: 8, coil: 30, restrike: 1.15, dist: 2 } },
    { name: 'Slow column (τ 150 µs): the top keys fall silent', p: { tau: 150 } },
  ]),
  ...under('The circuit', [
    { name: 'Small coil, big capacitors (4 mH)', p: { coil: 4 } },
    { name: 'Big coil, small capacitors (80 mH)', p: { coil: 80 } },
    { name: 'Capacitors cut by Kelvin’s formula: 1 % flat', p: { tune: 'kelvin' } },
    { name: 'Kelvin’s formula on a small coil: the bass sinks', p: { coil: 4, tune: 'kelvin' } },
    { name: 'A lossy coil: the notes grow slowly and quietly', p: { coilR: 1.5 } },
    { name: 'Coil almost as lossy as the arc is generous', p: { coilR: 4 } },
  ]),
  ...under('The talking arc', [
    { name: 'Simon’s talking arc', p: { mode: 'talk' } },
    { name: 'Talking arc, spoken to softly', p: { mode: 'talk', current: 4.5, voice: 0.6, gap: 2 } },
    { name: 'The talking arc shouts: microphone turned up', p: { mode: 'talk', voice: 6, current: 9, dist: 4 } },
    { name: 'Talking arc at 8 A: a voice through static', p: { mode: 'talk', current: 8, voice: 4, dist: 3 } },
    { name: 'The talking arc howls: too little current', p: { mode: 'talk', voice: 3, current: 1.8, gap: 6, dist: 2.5 } },
  ]),
];
