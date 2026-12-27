// gamelan-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const s = (v) => `${v < 1 ? v.toFixed(2) : v.toFixed(1)} s`;
const BARS = ['gangsa', 'saron', 'ensemble'], GONGS = ['bonang', 'gong', 'ensemble'];

export const GROUPS = [
  {
    title: 'Gamelan',
    params: [
      { id: 'instrument', label: 'Instrument', type: 'select', def: 'gangsa',
        options: [
          ['gangsa', 'Gangsa: bronze bars over bamboo tubes'],
          ['saron', 'Saron: thick bars on a wooden trough'],
          ['bonang', 'Bonang: kettle gongs on cords'],
          ['gong', 'Gong ageng and kempul: hanging gongs'],
          ['ensemble', 'The whole gamelan, by register'],
        ],
        hint: 'Which instrument the keys play. The whole gamelan gives each octave its own, as the ensemble does: the great gong and the kempul at the bottom, then the slenthem, demung, saron and peking, an octave apart.' },
      { id: 'laras', label: 'Tuning (laras)', type: 'select', def: 'gamelan',
        options: [['gamelan', 'Pélog on the white keys, sléndro on the black'], ['keyboard', 'The keyboard’s twelve notes']],
        shortLabels: ['Pélog, sléndro', 'Twelve notes'],
        hint: 'A gamelan has two sets of instruments in two scales: pélog, seven unequal steps an octave, and sléndro, five nearly equal ones. Here pélog’s seven are the white keys (1 on C) and sléndro’s five the black, the two sharing a tone (pélog 6 = sléndro 6, on A and G♯). Neither fits twelve equal notes.' },
      { id: 'ombak', label: 'Paired tuning (ombak)', perform: true, min: 0, max: 15, def: 7.5, step: 0.1, fmt: (v) => (v === 0 ? 'off: one instrument' : `${v.toFixed(1)} Hz beats`),
        hint: 'In Bali every metallophone and kettle-gong row comes in a pair, one tuned a little low and its partner a little high, so each note beats: the shimmer, ombak (“wave”), at 6 to 10 Hz in the 49 gong kebyar measured in the 1970s. The beat is the same number of hertz all the way up, so low notes’ partners lie many cents apart and high notes’ only a few. Off: one instrument, as in Java. The mod wheel sets it.' },
    ],
  },
  {
    title: 'Bars',
    empty: 'Choose a gangsa, a saron or the whole gamelan to see the bars.',
    params: [
      { id: 'thick', label: 'Bar thickness (× the smith’s)', min: 0.25, max: 3, def: 1, log: true, step: 0.01, fmt: (v) => `${v.toFixed(2)} ×`, showIf: (P) => BARS.includes(P.instrument),
        hint: 'How thick the bronze is: a gangsa’s bars go from 6 mm at C3 to 17 mm at C7, a saron’s are all 12 mm. Each bar is then cut to the length that gives its note. A thick, short bar is no longer a thin beam: shear and the turning of its slices lower its overtones, and the second partial falls from 2.76 times the note towards 2.4, most on the high notes.' },
      { id: 'along', label: 'Strike point (centre → end)', perform: true, min: 0, max: 0.9, def: 0.12, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the half-length`, showIf: (P) => BARS.includes(P.instrument),
        hint: 'Where the mallet lands along the bar. At the centre the second partial (2.75) has a node and stays silent; near 55 %, over the cord, the note itself all but vanishes and only the overtones ring; at the end every mode speaks.' },
      { id: 'across', label: 'Off the long axis', min: 0, max: 0.9, def: 0.15, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the half-width`, showIf: (P) => BARS.includes(P.instrument),
        hint: 'Struck to one side of the bar’s centre line, it twists: its torsional modes, which have nothing to do with the note, ring along (on the centre line they are silent).' },
      { id: 'tubes', label: 'Tube resonators', min: 0, max: 2, def: 1, step: 0.01, fmt: (v) => (v === 0 ? 'off' : `${(v * 100).toFixed(0)} %`), showIf: (P) => P.instrument === 'gangsa' || P.instrument === 'ensemble',
        hint: 'How much air the bamboo tube under each bar moves, closed at the bottom and a quarter-wave long at the bar’s note. A bar alone radiates its fundamental badly (air slips round its edges); the tube takes it up, louder and shorter. Off: the bar alone, as a saron.' },
      { id: 'tubeTune', label: 'Tube tuning', min: -300, max: 300, def: 0, step: 1, fmt: (v) => `${v > 0 ? '+' : ''}${v.toFixed(0)} ¢ off the note`, showIf: (P) => (P.instrument === 'gangsa' || P.instrument === 'ensemble') && P.tubes > 0,
        hint: 'A tube cut too long or too short. Off the note it takes up less of the bar’s energy: the note is quieter but rings longer.' },
    ],
  },
  {
    title: 'Gongs',
    empty: 'Choose a bonang, the gongs or the whole gamelan to see the gongs.',
    params: [
      { id: 'gongStrike', label: 'Strike point (boss → face)', perform: true, min: 0, max: 1, def: 0.1, step: 0.01, fmt: (v) => (v === 0 ? 'on the boss' : `${(v * 100).toFixed(0)} % of the way out`), showIf: (P) => GONGS.includes(P.instrument),
        hint: 'A gong is struck on its boss, the knob at the centre: there only the round (axisymmetric) modes move, the note among them. Out on the face, the modes with nodal diameters come in, in split pairs, and the gong clangs.' },
      { id: 'gongBeat', label: 'The gong’s own ombak (2f₁ − f₂)', min: 0, max: 8, def: 2.25, step: 0.05, fmt: (v) => `${v.toFixed(2)} Hz on a 61.75 Hz gong`, showIf: (P) => P.instrument === 'gong' || P.instrument === 'ensemble',
        hint: 'How far the smith leaves the gong’s second round mode below twice its note (2.25 Hz on the Balinese gong measured by Krueger and colleagues, 61.75 and 121.25 Hz). The face’s curvature makes the note’s second harmonic, which beats against that mode: the great gong’s slow throb. Higher gongs, the same shape, beat faster in proportion.' },
      { id: 'curvature', label: 'Face curvature (nonlinearity)', min: 0, max: 3, def: 1, step: 0.01, fmt: (v) => (v === 0 ? 'flat: linear' : `${v.toFixed(2)} ×`), showIf: (P) => GONGS.includes(P.instrument),
        hint: 'A curved face pushes back harder one way than the other: struck hard, the note makes its own second harmonic (a quadratic nonlinearity), and the gong blooms. Flat: a linear gong, the same colour at every strength, and no beat from the harmonic.' },
    ],
  },
  {
    title: 'Mallets',
    params: [
      { id: 'mallet', label: 'Mallet softness (× the instrument’s)', min: 0.25, max: 4, def: 1, log: true, step: 0.01, fmt: (v) => `${v.toFixed(2)} ×`,
        hint: 'How long the mallet stays on: a gangsa’s and saron’s hard wooden mallets 0.3 ms at C4, a bonang’s cord-wound sticks 1 ms, a gong’s padded beater 2.5 ms (longer on lower notes, a bigger gong’s beater bigger, and on softer strokes). The longer the contact, the fewer overtones it reaches.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys strike (a MIDI keyboard’s velocity does the same). The stroke’s force goes with it, and its contact shortens as v^(−1/5) (Hertz), so a harder stroke is louder and reaches more of the upper modes.' },
    ],
  },
  {
    title: 'Damping',
    params: [
      { id: 'damping', label: 'Damping hand', perform: true, type: 'select', def: 'next',
        options: [['next', 'Each stroke stops the last note'], ['release', 'Letting go of a key stops it'], ['ring', 'Nothing stops a note']],
        shortLabels: ['Next stroke', 'Key up', 'Never'],
        hint: 'A metallophone rings for seconds, so its player stops each bar with the other hand as the next is struck (a chord, struck together, rings on). Space or the pedal lifts the hand. Gongs are left to ring.' },
      { id: 't60', label: 'Ring time at C4', min: 0.5, max: 20, def: 6, log: true, fmt: s,
        hint: 'How long C4’s note takes to fall 60 dB, in bronze. Lower notes ring longer, as 1/√f (the hanging gongs’ as 1/f: 32 s for a great gong at 62 Hz, as measured); a bonang’s kettles ring half as long.' },
      { id: 'rolloff', label: 'Damping vs frequency', min: 0, max: 2, def: 1, step: 0.01, fmt: (v) => `σ ∝ f^${v.toFixed(2)}`,
        hint: 'How much faster the overtones die than the note: at 1, C4’s second partial takes about 2 s to fade and its third 1 s, and the note hums on; at 0 every overtone rings as long as the note. A gong’s overtones take the rates measured on a gong ageng, to this power.' },
      { id: 'hand', label: 'Hand damping', min: 0.03, max: 1, def: 0.12, log: true, fmt: (v) => `T₆₀ ${s(v)}`,
        hint: 'How fast a hand on the bar or a stick on the gong stops it.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Bali', [
    { name: 'Gangsa pair: the shimmer', p: {} },
    { name: 'Gong kebyar of Peliatan: 8 Hz, its own pélog', p: { ombak: 8, temperament: 'custom', cents2: -33.3, cents4: 9, cents7: 20, cents9: 19 } },
    { name: 'Gendèr wayang: wooden mallets, sléndro', p: { ombak: 5, mallet: 0.8, thick: 0.7, along: 0.25, damping: 'release', hand: 0.06, t60: 5 } },
    { name: 'Bali, everyone at once: fast, bright, stopped', p: { instrument: 'ensemble', ombak: 7, mallet: 0.6, damping: 'release' } },
    { name: 'Slow shimmer (2 Hz)', p: { ombak: 2 } },
  ]),
  ...under('Java', [
    { name: 'Javanese saron (no pairs)', p: { instrument: 'saron', ombak: 0 } },
    { name: 'Gendèr barung: padded mallets, tubes, damping', p: { ombak: 0, mallet: 3.5, thick: 0.35, tubes: 1.4, damping: 'release', hand: 0.25, t60: 9 } },
    { name: 'Gamelan Sekaten: big, low, loud sarons', p: { instrument: 'saron', ombak: 0, thick: 2.4, mallet: 0.4, along: 0.35, pitch: 392 } },
    { name: 'The whole gamelan, by register', p: { instrument: 'ensemble', ombak: 0 } },
  ]),
  ...under('Kettle gongs', [
    { name: 'Bonang: kettle gongs on cords', p: { instrument: 'bonang', ombak: 0, damping: 'ring' } },
    { name: 'Paired bonang (reyong)', p: { instrument: 'bonang', damping: 'ring' } },
    { name: 'Kulintang: a melody on a row of gongs', p: { instrument: 'bonang', ombak: 0, mallet: 0.5, damping: 'ring', gongStrike: 0.18, curvature: 2, t60: 8 } },
    { name: 'Kettles struck on the face: a clanging groove', p: { instrument: 'bonang', ombak: 0, gongStrike: 0.7, mallet: 1.6, t60: 3, hand: 0.06 } },
    { name: 'Reyong on the rim: chattering accents', p: { instrument: 'bonang', ombak: 8, mallet: 1.8, gongStrike: 1, damping: 'release', hand: 0.05 } },
    { name: 'Singing kettles: soft sticks, a 1.5 Hz tide', p: { instrument: 'bonang', damping: 'ring', ombak: 1.5, mallet: 2.2, t60: 20, laras: 'keyboard' } },
  ]),
  ...under('The great gongs', [
    { name: 'Gong ageng: its own slow beat', p: { instrument: 'gong', damping: 'ring' } },
    { name: 'Great gong as a drone: soft and very long', p: { instrument: 'gong', damping: 'ring', mallet: 1.3, t60: 20, gongBeat: 1.2, curvature: 3 } },
    { name: 'A flat gong: no curvature, no slow beat', p: { instrument: 'gong', damping: 'ring', curvature: 0 } },
    { name: 'Gong struck out on its face: a clang', p: { instrument: 'gong', damping: 'ring', gongStrike: 0.8 } },
    { name: 'Gong tuned 1 : 2: the octave blooms', p: { instrument: 'gong', damping: 'ring', gongBeat: 0, curvature: 3 } },
  ]),
  ...under('In the keyboard’s twelve notes', [
    { name: 'Twelve notes (the keyboard’s tuning)', p: { laras: 'keyboard' } },
    { name: 'Bronze ballad: twelve notes, soft, slow shimmer', p: { laras: 'keyboard', ombak: 3, mallet: 3, tubes: 1.6, damping: 'release', hand: 0.5, t60: 9, across: 0 } },
    { name: 'Staccato bronze: struck and stopped', p: { laras: 'keyboard', instrument: 'saron', ombak: 0, damping: 'release', hand: 0.03, t60: 1.2, mallet: 0.4, along: 0.45 } },
    { name: 'Night pad: the whole gamelan left ringing', p: { instrument: 'ensemble', laras: 'keyboard', ombak: 4, mallet: 1.7, damping: 'ring', t60: 14 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Struck at the centre: no 2.76', p: { along: 0, across: 0 } },
    { name: 'Struck off the axis: the bar twists', p: { across: 0.8, along: 0.4 } },
    { name: 'One bar, soft and dead centre: a pure tone', p: { ombak: 0, along: 0, across: 0, mallet: 4 } },
    { name: '½ Hz: every note breathes', p: { ombak: 0.5, damping: 'ring', t60: 12, mallet: 3 } },
    { name: 'Three beats at once: 1.5, 4 and 8 Hz', p: { ombak: 1.5, along: 0.7, across: 0, tubes: 0, mallet: 1.1, rolloff: 0, t60: 10, damping: 'ring' } },
    { name: '15 Hz: the shimmer turns rough', p: { ombak: 15 } },
    { name: 'One bar without its tube: quieter, longer', p: { tubes: 0, ombak: 0 } },
    { name: 'Twice the tube: louder, soon gone', p: { tubes: 2, ombak: 0 } },
    { name: 'Thick bars: overtones flatten', p: { thick: 2.5 } },
    { name: 'Thin bars: the overtones speak up', p: { thick: 0.25, along: 0.6, across: 0.05 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'Overtones that never fade: bronze as glass', p: { instrument: 'saron', ombak: 1, rolloff: 0, along: 0.8, across: 0.4, damping: 'ring', t60: 12 } },
    { name: 'Paper-thin bars: a long metallic glitter', p: { instrument: 'saron', thick: 0.25, ombak: 3, along: 0.7, across: 0, damping: 'release', t60: 12, rolloff: 0.4 } },
    { name: 'Dead bronze: gone in half a second', p: { t60: 0.5, rolloff: 0 } },
  ]),
];
