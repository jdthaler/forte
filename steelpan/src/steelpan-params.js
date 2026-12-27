// steelpan-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const ms = (v) => `${v < 1 ? v.toFixed(2) : v.toFixed(1)} ms`;
const s = (v) => `${v < 1 ? v.toFixed(2) : v.toFixed(1)} s`;

export const GROUPS = [
  {
    title: 'Note areas',
    params: [
      { id: 'tuning', label: 'Tuning', type: 'select', def: 'twelfth', options: [['twelfth', 'Octave and twelfth (1 : 2 : 3)'], ['double', 'Octave and double octave (1 : 2 : 4)'], ['raw', 'Untuned (as sunk)']],
        shortLabels: ['1 : 2 : 3', '1 : 2 : 4', 'Untuned'],
        hint: 'What the tuner hammers the three lowest modes of every note to. Untuned, they stay where the note’s shape puts them, and the note sounds like a tin can.' },
      { id: 'accuracy', label: 'Tuner’s accuracy', min: 0, max: 30, def: 10, step: 0.5, fmt: (v) => `± ${v.toFixed(1)} ¢`, showIf: (P) => P.tuning !== 'raw',
        hint: 'How far each note’s octave and third partial may miss their targets (on measured pans they miss by 7 to 38 cents). What misses beats against the partials the dome makes itself and against the neighbours’.' },
      { id: 'aspect', label: 'Note shape (length / width)', min: 1, max: 2.5, def: 1.3, step: 0.01, fmt: (v) => `${v.toFixed(2)} : 1`,
        hint: 'The note area’s length over its width. It places the upper, untuned modes (and, untuned, the octave and twelfth too: at √2 = 1.41 they fall on 1 : 2 : 3 by themselves).' },
      { id: 'rise', label: 'Dome rise (curvature)', min: 0, max: 10, def: 3, step: 0.1, fmt: (v) => `${v.toFixed(1)} × thickness`,
        hint: 'How far each note’s dome stands above its rim. The curvature couples its modes: struck hard, the fundamental pumps the octave, the octave the double octave, and so on up the note’s harmonics, so the tone blooms, brightens and wobbles. Flat: the note is linear, and every stroke has the same colour.' },
      { id: 't60', label: 'Ring time at C4', min: 0.2, max: 8, def: 1.3, log: true, fmt: s,
        hint: 'How long C4’s fundamental takes to fall 60 dB (steel, the rim and the air). Lower notes ring longer, higher ones less (as 1/√f).' },
      { id: 'damping', label: 'Damping slope (how it grows with frequency)', min: 0, max: 2, def: 0.5, step: 0.01, fmt: (v) => `σ ∝ f^${v.toFixed(2)}`,
        hint: 'How much faster the upper modes die than the fundamental. On the two notes measured, the modes at the octave and the double octave die between a little slower and three times faster, which 0.5 runs through the middle of (0: all alike). Raise it for a duller, shorter tail.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond the steel band’s A1–F♯6, six bass to high tenor: notes carried on down to A0 and up to C8 with the same shape and tuning.' },
    ],
  },
  {
    title: 'Pan',
    params: [
      { id: 'layout', label: 'Note layout', type: 'select', def: 'fifths', options: [['fifths', 'Fourths and fifths'], ['chromatic', 'Chromatic']],
        hint: 'Which notes sit side by side. In fourths and fifths, neighbours share partials (C4’s twelfth is G4’s octave and G5’s fundamental), so they ring along in tune. Chromatic, as on early pans, neighbours share nothing.' },
      { id: 'coupling', label: 'Note coupling', min: 0, max: 0.02, def: 0.005, step: 0.0001, fmt: (v) => `${(v * 100).toFixed(2)} %`,
        hint: 'How strongly the steel between neighbouring notes ties their modes together. A mode of one note drives a neighbour’s mode at nearly the same frequency: the neighbour sings along, and the sound beats as it passes between them. On one pan measured, a G3 and the G4 beside it are tied by up to 2 %.' },
      { id: 'skirt', label: 'Skirt length', min: 0.25, max: 3, def: 1, step: 0.01, log: true, fmt: (v) => `${v.toFixed(2)} × the band’s`,
        hint: 'The drum’s side wall, cut short on tenors (about 14 cm) and left whole on basses (86 cm). Shorter than a wavelength, the sound from the back of a note cancels the front’s: low partials are lost.' },
      { id: 'wall', label: 'Skirt coupling', min: 0, max: 0.01, def: 0.003, step: 0.0001, fmt: (v) => (v === 0 ? 'off' : `${(v * 100).toFixed(2)} %`),
        hint: 'How strongly the notes push on the drum’s rim and side wall, a steel ring with modes of its own (one at 830 Hz, as measured). A note’s partial close to one of them beats with it and loses its energy to it, and the wall hands it on to the other ringing notes it shares that mode with.' },
    ],
  },
  {
    title: 'Sticks',
    params: [
      { id: 'contact', label: 'Stick contact (at C4)', min: 0.2, max: 3, def: 1.2, log: true, fmt: ms,
        hint: 'How long the rubber tip stays on the note at C4: 1 to 2 ms on a tenor pan (shorter on higher, stiffer notes, and on harder strokes, as a Hertz contact). Short: a bright, clicky stroke; long: a round one that reaches only the fundamental.' },
      { id: 'along', label: 'Strike point (centre → edge)', perform: true, min: 0, max: 0.95, def: 0.35, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the half-length`,
        hint: 'Where the stick lands along the note. At the centre the octave mode has its node and is silent, so only the dome can make it; towards the edge it speaks at once.' },
      { id: 'across', label: 'Off the long axis', min: 0, max: 0.95, def: 0.2, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the half-width`,
        hint: 'On the long axis the stick can’t reach the third partial, whose node runs along it, so only the dome makes it. Near the side the whole note is weaker.' },
      { id: 'roll', label: 'Roll', perform: true, min: 0, max: 1, def: 0, step: 0.01, fmt: (v) => (v === 0 ? 'off' : `${(v * 100).toFixed(0)} % of the stroke`),
        hint: 'Held notes are rolled: the two sticks strike again and again, at this fraction of the first stroke. The mod wheel sets it.' },
      { id: 'rollRate', label: 'Roll speed', min: 4, max: 24, def: 12, step: 0.5, fmt: (v) => `${v.toFixed(1)} strokes/s`,
        hint: 'Strokes per second, both sticks together. Slow, you hear each stroke; fast, they run into one long note.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys strike (a MIDI keyboard’s velocity does the same): the stick’s speed. A faster stick leaves sooner (its contact goes as v^(−1/5), Hertz), and the dome’s bigger swing passes the fundamental’s energy up its ladder of harmonics: a loud stroke is brighter, not just louder.' },
    ],
  },
  {
    title: 'Hands',
    params: [
      { id: 'letRing', label: 'Let notes ring', perform: true, strip: true, type: 'checkbox', def: false,
        hint: 'As a pannist plays: nothing stops a note but its own decay. Off, letting go of a key lays a hand on the note (Space or the pedal lifts it).' },
      { id: 'mute', label: 'Hand mute', min: 0.05, max: 2, def: 0.3, log: true, fmt: (v) => `T₆₀ ${s(v)}`, showIf: (P) => !P.letRing,
        hint: 'How fast a hand on the note stops it.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.25, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Tenor pan', p: {} },
    { name: 'Lullaby pan: soft tips on the note’s centre', p: { along: 0, across: 0, contact: 2.6, rise: 1, t60: 4, letRing: true } },
    { name: 'Singing pan: a soft roll that swells', p: { roll: 0.7, rollRate: 22, contact: 2.5, letRing: true, rise: 4, t60: 3, coupling: 0.008 } },
    { name: 'Rolled', p: { roll: 0.6, letRing: true } },
    { name: 'Pulse: hold a chord, hear sixteenths at 120', p: { roll: 1, rollRate: 8, contact: 1.2, t60: 0.9, mute: 0.08 } },
    { name: 'Strumming pan: short off-beat chops', p: { tuning: 'double', mute: 0.06, t60: 0.6, contact: 1, along: 0.55, rise: 3.5, skirt: 0.6 } },
    { name: 'Cutting lead: short skirt, hard sticks', p: { skirt: 0.25, contact: 0.5, rise: 1, along: 0.6, across: 0.7, t60: 1.2 } },
    { name: 'Towards a handpan: struck by hand, long ring', p: { contact: 2.2, rise: 0.8, t60: 5, letRing: true, coupling: 0.01, skirt: 3, along: 0.6, across: 0.4, damping: 0.7, wall: 0 } },
    { name: 'Let it ring', p: { letRing: true, coupling: 0.01 } },
  ]),
  ...under('Pans of the band', [
    { name: 'Double tenor (1 : 2 : 4)', p: { tuning: 'double', aspect: 1.2 } },
    { name: 'Double seconds, strumming the chords', p: { skirt: 1.4, contact: 1.8, t60: 2, roll: 0.35, rollRate: 16 } },
    { name: 'Cello pans: long skirts, warm and long', p: { skirt: 2.2, t60: 2.4, contact: 2, rise: 2.5 } },
    { name: 'Six bass', p: { t60: 3, contact: 2.6, rise: 2.5, along: 0.3 } },
    { name: 'Bass pans, sponge-rubber ball for a stick', p: { contact: 3, skirt: 3, t60: 3.5, along: 0.2, rise: 2 } },
    { name: 'Bass pans: a walking line, quick hands', p: { fullRange: true, skirt: 3, contact: 2.8, rise: 5, t60: 2.2, along: 0.15, mute: 0.1, across: 0 } },
  ]),
  ...under('The pan’s history', [
    { name: 'Before the pan: bins, buckets, brake drums', p: { tuning: 'raw', rise: 0, skirt: 0.3, t60: 0.25, contact: 0.4, damping: 1, layout: 'chromatic' } },
    { name: 'Ping pong, 1940s: before tuned harmonics', p: { tuning: 'raw', layout: 'chromatic', contact: 0.8, rise: 1.5, t60: 0.9 } },
    { name: 'Untuned: the notes as sunk, before tuning', p: { tuning: 'raw' } },
  ]),
  ...under('Played another way', [
    { name: 'Hard sticks, high domes', p: { contact: 0.7, rise: 8 } },
    { name: 'Struck at the centre: the octave from the dome alone', p: { along: 0 } },
    { name: 'Rolled so fast it hums: 24 strokes a second', p: { roll: 0.4, rollRate: 24, letRing: true, contact: 2.6, t60: 3 } },
    { name: 'Notes stopped dead: 0.2 s of steel', p: { t60: 0.2, contact: 0.6 } },
  ]),
  ...under('Built another way', [
    { name: 'Chromatic layout', p: { layout: 'chromatic', letRing: true, coupling: 0.01 } },
    { name: 'Highest domes: each stroke turns to brass', p: { rise: 10, contact: 1.8, t60: 3.5, along: 0.7, across: 0.5, skirt: 1.8 } },
    { name: 'Thumb-piano pan: flat notes, dull steel', p: { damping: 1.8, contact: 0.6, rise: 0, along: 0.8, across: 0.6, t60: 2.5 } },
    { name: 'Overtones that die first: nearly a marimba', p: { damping: 2, contact: 2, t60: 1.4 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Flat note, struck dead centre: nearly pure', p: { rise: 0, along: 0, across: 0, contact: 2.6, t60: 4, letRing: true } },
    { name: 'High dome, the same stroke: harmonics climb', p: { along: 0, across: 0, contact: 2.6, rise: 10, t60: 4, letRing: true } },
    { name: 'A rough tuning (30 ¢): the partials beat', p: { accuracy: 30 } },
    { name: 'Square notes, untuned: a major third inside', p: { tuning: 'raw', aspect: 1, along: 0.5, across: 0.5 } },
    { name: 'Untuned at √2 : 1: 1 : 2 : 3 by shape alone', p: { tuning: 'raw', aspect: 1.41, along: 0.5, across: 0.4 } },
    { name: 'Untuned at √5 : 1: a fifth inside every note', p: { tuning: 'raw', aspect: 2.24, along: 0.5, across: 0.5 } },
    { name: 'The neighbours answer: tightly coupled notes', p: { coupling: 0.02, wall: 0, letRing: true, t60: 4 } },
    { name: 'The skirt drinks the partials', p: { wall: 0.01, coupling: 0, letRing: true, t60: 4 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'Ten-thickness domes that ring for eight seconds', p: { rise: 10, t60: 8, letRing: true, contact: 2 } },
    { name: 'Haunted yard: untuned notes that wake each other', p: { layout: 'chromatic', tuning: 'raw', letRing: true, coupling: 0.02, wall: 0.01, t60: 5, contact: 2.6 } },
  ]),
];
