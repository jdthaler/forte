// ionchain-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;
const time = (v) => (v < 1 ? `${(v * 1000).toFixed(v < 0.01 ? 1 : 0)} ms` : `${v.toFixed(v < 10 ? 2 : 1)} s`);
const deg = (v) => `${v.toFixed(0)}°`;

export const GROUPS = [
  {
    title: 'Crystal',
    params: [
      { id: 'ions', label: 'Ions in the trap', perform: true, min: 1, max: 20, def: 5, step: 1, fmt: (v) => (v === 1 ? '1 ion' : `${v.toFixed(0)} ions`), hint: 'How many ions the trap holds. They push apart until the trap’s pull balances their repulsion, and ring as a whole: one ion is a pure tone, two add the breathing mode at √3, three a mode at √(29/5), and every ion added one more mode above the rest. The key is the trap’s axial frequency, so the chain’s centre of mass is always the note.' },
      { id: 'aniso', label: 'Radial pull (ω_x / ω_z)', perform: true, min: 0.6, max: 20, def: 8, log: true, fmt: (v) => `ω_x = ${v.toFixed(v < 10 ? 2 : 1)} ω_z`, hint: 'How much harder the trap’s radio-frequency field holds the ions toward the axis than the end electrodes hold them along it. Strong, and the ions sit in a line; weaker than the line’s own push (2.5 ω_z for five ions, 3.8 for eight, 8.4 for twenty) and it buckles into a zigzag, whose modes mix the two directions: new tones appear and the old ones bend. The mod wheel weakens it from here, down to 0.6 ω_z.' },
    ],
  },
  {
    title: 'Laser kick',
    params: [
      { id: 'beam', label: 'Beam on the chain (centre to end)', perform: true, min: -1, max: 1, def: 1, step: 0.01, fmt: (v) => (Math.abs(v) < 0.005 ? 'the centre' : `${(Math.abs(v) * 100).toFixed(0)} % to the ${v > 0 ? 'right' : 'left'} end`), hint: 'Where the laser pulse crosses the chain, from its centre (0) to an end ion (±1). A pulse on one ion rings every mode that moves it: an end ion moves in all of them, the centre ion only in the symmetric ones (the centre of mass, the third mode, the fifth …), so the even ones fall silent. With an even number of ions the centre falls between two, and a narrow beam lights both only weakly. When the chain buckles, the beam follows it off the axis; a chain bent into a ring has no ion at its centre.' },
      { id: 'waist', label: 'Beam waist (ion spacings)', min: 0.05, max: 20, def: 0.25, log: true, fmt: (v) => `${v.toFixed(v < 1 ? 2 : 1)} spacings`, hint: 'The beam’s radius, in the ions’ mean spacing. Narrow, it pushes one ion; wide, it pushes them all alike, which rings only the centre of mass, since a push that is the same on every ion moves the chain as a whole (the trap is harmonic, so its centre of mass is a mode of its own, Kohn’s theorem). The pulse gives the chain the same push however many ions it lights.' },
      { id: 'angle', label: 'Beam angle (to the axis)', perform: true, min: 0, max: 90, def: 30, step: 1, fmt: deg, hint: 'The direction of the push. Along the axis (0°) the beam runs down the whole line and pushes every ion alike: only the centre of mass rings. Across it (90°) the push is radial, and the radial modes, near ω_x, ring instead, heard only by an electrode off the axis or once the chain is a zigzag.' },
      { id: 'pulse', label: 'Pulse length (in the trap)', min: 0.01, max: 20, def: 0.05, log: true, fmt: (v) => `${v.toFixed(v < 1 ? 2 : 1)} µs`, hint: 'How long the pulse pushes, in the trap’s own time (heard 1000 times longer). A pulse short against a mode’s period kicks it fully, and one half a period long still nearly so. One a whole period long pushes it out and back and leaves it a third of the kick, and at one and a half periods nothing. Longer pulses keep the low modes and drop the high ones, as a soft mallet does.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How hard the computer keys kick. The chain is linear for small kicks, so this is how loud, not what you hear.' },
    ],
  },
  {
    title: 'Electrodes',
    params: [
      { id: 'distance', label: 'Electrode distance (× the chain)', min: 1.15, max: 100, def: 2, log: true, fmt: (v) => `${v.toFixed(v < 10 ? 2 : 0)} × the chain`, hint: 'How far the two pickup electrodes are from the trap’s centre, in the farthest ion’s distance from it. The current an ion’s motion drives in an electrode follows the field the electrode would make at the ion (Shockley–Ramo): far away that field is the same on every ion and only the centre of mass is heard, a pure tone, as in real traps whose endcaps are hundreds of µm away. Close, the field grows toward the nearer end and the other modes come in, and as they share the resistor’s pull the note rings longer.' },
      { id: 'side', label: 'Electrode angle (off the axis)', min: 0, max: 90, def: 0, step: 1, fmt: deg, hint: 'Where the electrodes sit: on the axis beyond the ends (0°, the endcaps) or beside the chain’s middle (90°). On the axis they hear the motion along it; beside it, the radial modes, and of the axial ones only those that stretch the chain, such as the breathing mode, not its centre of mass. The two electrodes are the two channels, left and right.' },
      { id: 'resist', label: 'Resistive cooling (one ion)', min: 0.5, max: 120, def: 20, log: true, fmt: time, hint: 'The image current flows through the amplifier’s resistor, which takes energy from the motion it hears (Wineland and Dehmelt): this is the time it would take one ion’s motion to fall by e. Modes the electrodes hear well die fastest, and N ions moving together N times faster; modes they cannot hear ring on while the key is held.' },
    ],
  },
  {
    title: 'Cooling',
    params: [
      { id: 'cool', label: 'Laser cooling (key up)', min: 0.01, max: 5, def: 0.3, log: true, fmt: time, hint: 'When the key comes up the cooling laser comes on and Doppler cooling slows every ion it lights: the time for its motion to fall by e. While a key is held, or Space or the pedal holds it, the cooling stays off.' },
      { id: 'coolOn', label: 'Cooling beam on', type: 'select', def: 'all', options: [['all', 'Every ion'], ['end', 'The end ion only (sympathetic cooling)']],
        shortLabels: ['Every ion', 'End ion'],
        hint: 'Cool every ion, or only the end one, as when one ion of another species cools the rest. Then each mode cools as much as it moves that ion, so modes in which the end ion barely moves ring on long after the others.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.25, step: 0.01, fmt: pct },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Chains of ions', [
    { name: 'Five calcium ions, the end one kicked', p: {} },
    { name: 'One ion: a pure tone', p: { ions: 1 } },
    { name: 'Two ions: 1 and √3', p: { ions: 2, distance: 1.2 } },
    { name: 'Three ions: 1, √3 and √(29/5)', p: { ions: 3 } },
    { name: 'The centre ion kicked: the even modes fall silent', p: { ions: 7, beam: 0 } },
    { name: 'Twelve ions, a long pulse', p: { ions: 12, pulse: 1 } },
    { name: 'Ten ions, a long pulse: a soft mallet', p: { ions: 10, pulse: 0.6, distance: 1.3, cool: 1.2 } },
    { name: 'Twenty ions pushed alike: one pure tone', p: { ions: 20, aniso: 12, distance: 1.4, angle: 0 } },
  ]),
  ...under('Real traps', [
    { name: 'The quantum byte: eight calcium ions, 2005', p: { ions: 8, beam: 0.4, distance: 1.2 } },
    { name: 'NIST’s aluminium clock: two ions, one cooled', p: { ions: 2, aniso: 2.18, angle: 45, side: 45, distance: 1.5, coolOn: 'end' } },
    { name: 'Three ytterbium ions, kicked sideways', p: { ions: 3, aniso: 2.909, angle: 90, side: 90, distance: 1.5 } },
    { name: 'Innsbruck’s twenty qubits, 2018', p: { ions: 20, aniso: 12.33, distance: 1.15, beam: 0.05, waist: 0.4 } },
    { name: 'Los Alamos’s zigzag of ten ions, 2000', p: { ions: 10, aniso: 4, angle: 50, distance: 1.5 } },
    { name: 'Seven in a flat crystal: six round one', p: { ions: 7, aniso: 1.2, angle: 45, distance: 1.5, side: 20 } },
    { name: 'Fifteen mercury ions: five inside ten', p: { ions: 15, aniso: 1.4, angle: 45, distance: 1.3, side: 20, waist: 0.8 } },
    { name: 'Cooled by its own current: ten ions, a pluck', p: { ions: 10, distance: 50, waist: 20, resist: 6 } },
  ]),
  ...under('Voices to play', [
    { name: 'Ballad keys: a soft push from far away', p: { ions: 3, distance: 3.5, resist: 8, pulse: 0.25, cool: 0.35 } },
    { name: 'Thumb piano: three ions, a damped circuit', p: { ions: 3, beam: 0, waist: 0.4, distance: 1.6, resist: 1.2, pulse: 0.2, cool: 0.12 } },
    { name: 'Log drum: ten ions stopped at once', p: { ions: 10, distance: 1.6, resist: 0.7, pulse: 0.4, cool: 0.05 } },
    { name: 'Music box: two ions, a light damper', p: { ions: 2, distance: 1.25, resist: 2, cool: 0.6 } },
    { name: 'Glass bowl: rings on long after the key', p: { ions: 4, beam: 0.32, distance: 2.5, resist: 120, pulse: 0.4, cool: 5 } },
    { name: 'Shimmer: bells three octaves up', p: { ions: 2, angle: 90, side: 45, distance: 1.3, resist: 40, cool: 0.6 } },
    { name: 'Three ions, cooled slowly: chimes', p: { ions: 3, distance: 1.2, cool: 3.5, resist: 40 } },
  ]),
  ...under('Tuned crystals: bells and chords', [
    { name: 'Two ions, ω_x = 5⁄4 ω_z: a major chord, with 7th', p: { ions: 2, aniso: 1.25, angle: 35, side: 38, distance: 1.2 } },
    { name: 'Two ions, ω_x = 6⁄5 ω_z: a fifth with a minor third on top', p: { ions: 2, aniso: 1.2019, angle: 35, side: 38, distance: 1.2 } },
    { name: 'A fifth in every key: a warm, beating bell', p: { ions: 4, aniso: 0.718, angle: 45, distance: 1.6, resist: 60, cool: 0.6 } },
    { name: 'A minor third in every key: a tolling bell', p: { aniso: 2.144, distance: 1.6, resist: 40, cool: 0.8 } },
    { name: 'A sixth chord in every key: four ions', p: { ions: 4, aniso: 2, angle: 35, side: 40, distance: 1.6, resist: 30, cool: 0.4 } },
    { name: 'Stacked fifths: a fifth below and above', p: { ions: 3, aniso: 0.663, angle: 55, side: 45, distance: 1.6, resist: 30 } },
    { name: 'Fourth and octave: a bright open bell', p: { ions: 6, aniso: 1.365, angle: 40, distance: 1.6, resist: 30, cool: 0.4 } },
    { name: 'Four ions rung sideways: glass, a twelfth up', p: { ions: 4, aniso: 3, angle: 85, side: 80, distance: 1.2, resist: 2 } },
  ]),
  ...under('Laser and electrodes', [
    { name: 'Far electrodes, as in a real trap: one mode heard', p: { distance: 60 } },
    { name: 'Electrodes beside the chain: the radial modes', p: { side: 90, angle: 75, aniso: 3 } },
    { name: 'Sympathetic cooling: only the end ion cooled', p: { ions: 8, coolOn: 'end', cool: 0.05, aniso: 4.5, angle: 45, side: 30, distance: 1.3 } },
    { name: 'A hungry amplifier: the note is eaten first', p: { resist: 0.6 } },
  ]),
  ...under('Off the line', [
    { name: 'Eight ions in a line, just short of a zigzag', p: { ions: 8, aniso: 4, angle: 35, side: 25, distance: 1.4 } },
    { name: 'Eight ions buckled into a zigzag', p: { ions: 8, aniso: 3.2, angle: 35, side: 25, distance: 1.4 } },
    { name: 'Twenty ions in a round trap: a gong', p: { ions: 20, aniso: 1, angle: 40, side: 30, distance: 1.2, cool: 1.5 } },
    { name: 'Zigzag gong: twenty ions, squeezed', p: { ions: 20, aniso: 0.8, angle: 60, distance: 1.6, waist: 1, side: 20, resist: 60, cool: 2.5 } },
    { name: 'About to turn: a mode two octaves below', p: { ions: 2, aniso: 1.0308, angle: 40, side: 40, distance: 1.2 } },
    { name: 'One ion in a nearly round trap: its path turns', p: { ions: 1, aniso: 1.008, angle: 45, side: 45 } },
  ]),
];
