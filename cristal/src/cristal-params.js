// cristal-params.js — the knobs. Every parameter has a physical meaning and a
// unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;

export const GROUPS = [
  {
    title: 'Finger',
    params: [
      { id: 'press', label: 'Finger pressure', perform: true, min: 0.3, max: 300, def: 10, log: true, fmt: (v) => `${v.toFixed(v < 10 ? 1 : 0)} × threshold`,
        hint: 'How hard the wet finger presses on the rod, as a multiple of each rod’s threshold, the force at which sliding turns into stick–slip. Below 1 the finger just slides; just above, the note takes its time to come. Harder, it comes sooner, then goes flat: 40 cents at 30×, nearly a semitone at 50×. At about 120× (for a stroke of 10 cm/s) the finger holds the rod for nearly half of each cycle and the note has sunk three semitones; past that it sinks further, until the rod gives up its note for the resonator’s slow sway. MIDI aftertouch presses harder.' },
      { id: 'stroke', label: 'Stroke speed', perform: true, min: 0.02, max: 0.4, def: 0.1, log: true, fmt: (v) => `${(v * 100).toFixed(1)} cm/s`,
        hint: 'How fast the finger slides along the rod (velocity scales it: half as fast at 0.3, twice as fast at 0.9). Like a bow’s speed, it sets how loud the rod sings: the rod moves back and forth at about the finger’s speed. A faster stroke needs more pressure, so the pressure follows it. The mod wheel strokes up to twice as fast.' },
      { id: 'strokes', label: 'Strokes', type: 'select', def: 'back', perform: true,
        options: [['back', 'Back and forth along the rod'], ['down', 'Toward you, lifting between strokes'], ['endless', 'One endless stroke']],
        shortLabels: ['Both ways', 'One way', 'Endless'],
        hint: 'A rod is 24 cm long, so a held note is a series of strokes, 20 cm each. Back and forth, the finger turns at each end and the tone dips for a moment as the rod reverses. Toward you, the finger lifts at the end and comes down again at the far end, as many players do: a small new start every stroke. One endless stroke is what no finger can do: an unbroken tone.' },
      { id: 'letgo', label: 'Letting go', type: 'select', def: 'lift',
        options: [['lift', 'Lift the finger: the rod rings on'], ['stop', 'Stop it on the glass: the note ends']], shortLabels: ['Ring on', 'Stop'],
        hint: 'What the finger does when its key comes up. Lifted, it leaves the rod ringing, for a second or more in the middle and longer in the bass, so the notes of a tune run into each other. Stopped on the glass, it holds the rod still, and the note ends in a fifth of a second or so: how players keep a tune clear.' },
      { id: 'wet', label: 'Finger wetness', min: 0, max: 1, def: 0.85, step: 0.01, fmt: (v) => `${v < 0.25 ? 'dry' : v < 0.6 ? 'damp' : 'wet'} · ${pct(v)}`,
        hint: 'Players dip their fingers in water. A wet fingertip on clean glass grips hard when still and lets go when it slides (static friction about 2, sliding 0.3), and that fall is what feeds the rod. Dry skin grips about as much sliding as still, so the rods stay silent, and the fingerprint’s ridges catch: a dry rub.' },
      { id: 'velocity', label: 'Velocity (computer keys)', min: 0.05, max: 1, def: 0.6, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How fast the computer keys’ finger strokes.' },
    ],
  },
  {
    title: 'Rods and stems',
    params: [
      { id: 'height', label: 'Rod position (on the stem)', min: 0.1, max: 0.5, def: 0.47, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the way up`,
        hint: 'Where the glass rod is clamped on its steel stem, between the collector below and the steel block that joins its top to a second shaft’s. A little below the middle keeps the bass even. Lower, the stem’s foot pulls harder on the collector, and the notes are louder, by about 5 dB at 30 %; there the lowest notes speak more slowly, and below 20 % most of the lower half do. The stems are cut again, longer, to keep every note in tune; where another of its modes would take the finger from the note, a rod gets another weight, or sits a little higher than you ask.' },
      { id: 'loss', label: 'Stem losses', min: 2e-4, max: 0.01, def: 9e-4, log: true, fmt: (v) => `ζ = ${(v * 100).toFixed(2)} % (Q ${(1 / (2 * v)).toFixed(0)})`,
        hint: 'How much of its motion the stem loses each cycle, in the steel and the bolted joints (0.09 % in Couineaux’s measured resonator). This is the note’s own loss; the resonator’s other modes lose at least five times as much. It sets the threshold (less loss, a lighter touch speaks) and how long a rod rings after the finger leaves it.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond the cristal’s four octaves, C2–C6: the same glass rods on stems cut ever longer, with heavier weights, down to A0, and ever shorter, to a 3 cm stem at C8.' },
    ],
  },
  {
    title: 'Radiators',
    params: [
      { id: 'radiator', label: 'Radiators', type: 'select', def: 'both',
        options: [['both', 'Cones and the flame'], ['cones', 'The fibreglass cones'], ['flame', 'The metal flame'], ['bare', 'None: the bare collector']],
        shortLabels: ['Both', 'Cones', 'Flame', 'None'],
        hint: 'The rods barely move the air: the collector, the heavy bar their stems are bolted to, carries their vibration to radiators that do. The fibreglass cones are pistons: they bring out the bass (the big one at the low end, the small one at the high end). The flame is a tall cut steel sheet with hundreds of its own modes: a shimmering metal halo. Without them the bar alone is faint and thin.' },
      { id: 'whiskers', label: 'Whiskers', min: 0, max: 24, def: 24, step: 1, fmt: (v) => `${v.toFixed(0)} wires`,
        hint: 'Long steel wires, 0.6–1.5 m, fixed to the collector in three groups of eight. Where one of their stretching modes meets a harmonic of the note, the wire rings in sympathy and that harmonic blooms and lingers. The longest wire’s lowest is 880 Hz, so they are heard mostly from A5 up.' },
      { id: 'sway', label: 'Whisker sway', perform: true, min: 0, max: 1, def: 0.3, step: 0.01, fmt: pct,
        hint: 'The whiskers sway slowly on their own first bending mode, about once a second. A bent wire’s stretching modes shift with its curvature, so as they sway they sweep across the harmonics: a slow sparkle in the highs, from A5 up.' },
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
    { name: 'The Baschets’ cristal', p: {} },
    { name: 'Glass choir in a cathedral: no finger lifts', p: { strokes: 'endless', stroke: 0.14, press: 11, sway: 1, loss: 0.0003, radiator: 'cones', venue: 'cathedral', room: 0.6 } },
    { name: 'Glass pad: one endless stroke, swaying wires', p: { strokes: 'endless', press: 5, loss: 0.0002, sway: 0.8, stroke: 0.07, room: 0.55, venue: 'cathedral' } },
    { name: 'Glass bass: down to A0 on the cones', p: { fullRange: true, radiator: 'cones', stroke: 0.18, press: 9, whiskers: 0, loss: 0.002 } },
    { name: 'Quick strokes, stopped short: for fast tunes', p: { strokes: 'down', stroke: 0.27, press: 5, loss: 0.004 } },
    { name: 'Quick notes: rods that stop with the finger', p: { letgo: 'stop', press: 16, stroke: 0.12, whiskers: 0 } },
    { name: 'Rasp: firm fingers, the cones, no wires', p: { press: 25, stroke: 0.16, radiator: 'cones', whiskers: 0 } },
    { name: 'Spectres: the flame alone, all halo', p: { radiator: 'flame', sway: 1, press: 4, loss: 0.0002, stroke: 0.16 } },
    { name: 'Whole keyboard, down to A0', p: { fullRange: true, press: 12, stroke: 0.16 } },
  ]),
  ...under('Played another way', [
    { name: 'A light touch: the note takes its time', p: { press: 2.5 } },
    { name: 'Slow strokes: soft and pure', p: { stroke: 0.04 } },
    { name: 'Fast strokes: loud', p: { stroke: 0.25 } },
    { name: 'Two centimetres a second: a whisper', p: { stroke: 0.02, strokes: 'endless', radiator: 'cones', whiskers: 0, press: 5 } },
    { name: 'Strokes toward you: each one a new start', p: { strokes: 'down', stroke: 0.2, loss: 0.004 } },
    { name: 'Damp finger: half a second to catch', p: { wet: 0.45, press: 14, stroke: 0.08 } },
    { name: 'Half-dry fingers pressed hard: a breathy rub', p: { wet: 0.35, press: 60, stroke: 0.15 } },
    { name: 'A squeaky window: damp fingers, bare flame', p: { wet: 0.45, press: 60, stroke: 0.2, radiator: 'flame', loss: 0.004 } },
  ]),
  ...under('Built another way', [
    { name: 'Low-loss stems: rods that ring for a minute', p: { loss: 0.0002, press: 6 } },
    { name: 'Lossy stems, firm fingers: quick enough to dance', p: { loss: 0.01, press: 15, stroke: 0.15 } },
    { name: 'The bare collector: no radiators, no whiskers', p: { radiator: 'bare', whiskers: 0 } },
    { name: 'The flame alone', p: { radiator: 'flame' } },
    { name: 'Flame and wires, fast strokes: metallic', p: { radiator: 'flame', stroke: 0.22, sway: 1, loss: 0.002 } },
    { name: 'Flame and swaying whiskers: metal shimmer', p: { sway: 1, radiator: 'flame', stroke: 0.16, press: 25 } },
    { name: 'Steel whiskers alone, swaying', p: { radiator: 'bare', sway: 1, stroke: 0.35, press: 20 } },
    { name: 'A bright thread: no radiators, all the wires', p: { radiator: 'bare', sway: 1, stroke: 0.35, press: 14, loss: 0.0003 } },
    { name: 'The bar and its wires: no cones, no flame', p: { radiator: 'bare', sway: 1, stroke: 0.25, press: 12 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Dry fingers: no grip', p: { wet: 0.2 } },
    { name: 'Pressing too hard: the note sinks three semitones', p: { press: 120 } },
    { name: 'At half the limit: rich, and a semitone flat', p: { press: 54, strokes: 'endless' } },
    { name: 'Far past the limit: a growl a fourth flat', p: { press: 240, stroke: 0.06, loss: 0.004 } },
    { name: 'Twice the limit: every note from C4 up drops a fifth', p: { press: 290, stroke: 0.04, loss: 0.01, wet: 1 } },
    { name: 'Rods low on their stems: slower to speak', p: { height: 0.2 } },
    { name: 'Split voices: rods clamped low, pressed hard', p: { height: 0.1, press: 160, stroke: 0.04 } },
  ]),
];
