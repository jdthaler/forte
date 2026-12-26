// bowed-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

export const RANGE = [21, 98]; // the keys: A0–D7
export const KEY_LO = 36, KEY_HI = 84; // C2–C6: the 49 strings the bridge and board are drawn on

const pct = (v) => `${(v * 100).toFixed(0)} %`;
const ms = (v) => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} ms`;

export const GROUPS = [
  {
    title: 'Wheel',
    params: [
      { id: 'speed', label: 'Wheel speed (bow speed)', perform: true, min: 0.05, max: 1, def: 0.25, log: true, fmt: (v) => `${(v * 100).toFixed(0)} cm/s`, hint: 'Surface speed of the rosined bass wheels, set by the treadle (the larger upper wheels run 1.1× from C4 and 1.6× from E♭5; a flywheel smooths changes over ½ s). Helmholtz amplitude ∝ v_B/β: faster is louder. The hand follows, pressing harder on a faster wheel, so a held chord swells without breaking up. MIDI mod wheel: rest = 25 cm/s, up to 1 m/s.' },
      { id: 'beta', label: 'Bow position β', perform: true, min: 0.04, max: 0.4, def: 0.12, step: 0.005, fmt: (v) => `${(v * 100).toFixed(1)} % from bridge`, hint: 'Where the wheels meet the strings (the treble wheel, E♭5 up, at 0.75 β). Near the bridge (sul ponticello) is louder and brighter; far (sul tasto) is soft and flutey. The hand follows, pressing harder near the bridge and lighter far from it.' },
      { id: 'treadle', label: 'Treadle unevenness', min: 0, max: 0.2, def: 0.02, step: 0.005, fmt: pct, hint: 'The foot pumps the crank in strokes; the flywheel smooths them. Wheel speed swings this much, once per stroke.' },
      { id: 'treadleRate', label: 'Treadle rate', min: 0.3, max: 3, def: 1.1, step: 0.05, fmt: (v) => `${v.toFixed(2)} strokes/s`,
        hint: 'How many strokes a second the foot pumps the treadle. The wheels’ speed swings by Treadle unevenness once a stroke, so the notes swell and ease at this rate.' },
    ],
  },
  {
    title: 'Keys',
    params: [
      { id: 'force', label: 'Key pressure', perform: true, min: 0.05, max: 6, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`, hint: 'Bow force relative to the voiced touch, which follows the wheels’ speed and place (at the defaults, half of Schelleng’s maximum). Low: whistly surface sound (double slips). High: raucous crunch. A full MIDI aftertouch adds 40 %.' },
      { id: 'attack', label: 'Key travel time', min: 1, max: 150, def: 8, log: true, fmt: ms, hint: 'How long a full-speed key takes to bring the string onto the wheel at full force (slower keys take longer). The attack’s quality comes out of the stick–slip physics.' },
      { id: 'velocity', label: 'Velocity (computer keys)', min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'Faster keys bring the force up sooner and press a little harder.' },
    ],
  },
  {
    title: 'Rosin and string',
    open: false,
    params: [
      { id: 'mus', label: 'Static friction μs', min: 0.4, max: 1.2, def: 0.8, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'Grip while stuck. A bigger μs − μd narrows the playable force range from above.' },
      { id: 'mud', label: 'Sliding friction μd', min: 0.1, max: 0.7, def: 0.3, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'Friction at fast sliding (the asymptote of the curve).' },
      { id: 'v0', label: 'Friction curve width v₀', min: 0.01, max: 1, def: 0.1, log: true, fmt: (v) => `${(v * 100).toFixed(1)} cm/s`, hint: 'How fast μ falls from μs to μd with sliding speed.' },
      { id: 'memory', label: 'Rosin lag τ', min: 0, max: 0.05, def: 0.02, step: 0.005, fmt: (v) => `${(v * 1000).toFixed(0)} µs`, hint: 'Rosin’s grip follows the sliding speed with this delay (it is set by the contact temperature; this is the delay at 25 cm/s, and a faster wheel shortens it). Zero is the classic friction curve, whose attacks often stay in surface sound; 10 µs or more steadies them, and more flattens the pitch.' },
      { id: 'grain', label: 'Rosin grain', min: 0, max: 0.05, def: 0.005, step: 0.001, fmt: (v) => `${(v * 100).toFixed(1)} %`, hint: 'The grip of rosin and horsehair is not uniform: random fluctuation of μ (band-limited to ≈ 2 kHz). Audible as bow noise.' },
      { id: 'torsionQ', label: 'Torsional Q', min: 5, max: 300, def: 40, log: true, fmt: (v) => v.toFixed(0), hint: 'The string also rolls under the wheel. Lossy torsional waves damp irregular slipping.' },
      { id: 'losses', label: 'String losses', min: 0.2, max: 5, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`, hint: 'Air and internal friction of the strings (the wound bass strings are lossier). Rounds the Helmholtz corner; raises the minimum force.' },
    ],
  },
  {
    title: 'Soundboard and dampers',
    open: false,
    params: [
      { id: 'mobility', label: 'Bridge mobility', min: 0.2, max: 5, def: 1, log: true, fmt: (v) => `${(v * 8.5).toFixed(1)} mm/(N·s)`, hint: 'The soundboard’s point admittance at the bridge (×1 = the plate’s 8.5 mm/s per N). More: louder, shorter ring, higher minimum force, stronger sympathetic coupling.' },
      { id: 'boardEta', label: 'Soundboard loss factor', min: 0.005, max: 0.1, def: 0.03, log: true, fmt: (v) => `η = ${v.toFixed(3)}`, hint: 'Damping of the spruce board’s modes (Q ≈ 1/η).' },
      { id: 'damper', label: 'Damper time', min: 0.03, max: 3, def: 0.25, log: true, fmt: (v) => `T60 ${v.toFixed(2)} s`, hint: 'How quickly the felt stops a released string.' },
      { id: 'lifted', label: 'Dampers lifted (all strings ring in sympathy)', pedal: true, perform: true, strip: true, type: 'checkbox', def: false, hint: 'Every string is free: released notes ring on, and the bridge makes the others resonate with what you play.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: pct },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Viola organista', p: {} },
    { name: 'Still consort in meantone: pure held thirds', p: { losses: 2.5, beta: 0.13, attack: 18, force: 0.9, treadle: 0.005, mobility: 0.8, grain: 0.01, temperament: 'meantone' } },
    { name: 'Cathedral strings: every note lingers', p: { damper: 3, losses: 0.5, beta: 0.13, attack: 35, force: 0.85, speed: 0.18, room: 0.6, venue: 'cathedral' } },
    { name: 'Flautando: a fast, light wheel far up', p: { beta: 0.33, force: 0.8, speed: 0.6, losses: 0.3, attack: 10 } },
    { name: 'Muted: a heavy bridge, a dead board', p: { mobility: 0.6, losses: 3, boardEta: 0.1, force: 0.7, attack: 20, speed: 0.3, v0: 0.3 } },
    { name: 'Short dry bows for an ostinato', p: { attack: 1.5, damper: 0.04, force: 0.8, speed: 0.4, mobility: 1.3, boardEta: 0.09, beta: 0.1, grain: 0.012 } },
    { name: 'Dawn: notes that take their time to arrive', p: { attack: 150, beta: 0.13, speed: 0.13, losses: 0.7, treadle: 0.15, treadleRate: 0.3, damper: 2 } },
    { name: 'Growling bass: near the bridge, pressed hard', p: { beta: 0.06, force: 1.2, speed: 0.35, attack: 2, damper: 0.08, losses: 0.5 } },
  ]),
  ...under('From the instrument’s history', [
    { name: 'Geigenwerk, after Praetorius (1619): gut', p: { losses: 2.5, torsionQ: 15, grain: 0.02, v0: 0.2, mobility: 1.2, damper: 0.8, treadle: 0.05 } },
    { name: 'Parchment wheels, after Obuchi: a viol consort', p: { v0: 0.25, grain: 0.012, beta: 0.15, mobility: 1.3, damper: 0.12, attack: 20 } },
    { name: 'Celestina stop (1772): a resined silk thread', p: { force: 1.2, beta: 0.17, speed: 0.17, mus: 0.6, attack: 30, treadle: 0, mobility: 0.9 } },
    { name: 'Clogged with resin, as Kirkman complained', p: { grain: 0.05, mus: 0.95, v0: 0.07, damper: 0.6 } },
  ]),
  ...under('Played another way', [
    { name: 'Sul ponticello: wheel near the bridge', p: { beta: 0.06 } },
    { name: 'Sul tasto: far from the bridge, soft and flutey', p: { beta: 0.26 } },
    { name: 'Icy ponticello: the harmonics without the note', p: { beta: 0.04, grain: 0.04, force: 0.12, attack: 60 } },
    { name: 'Full treadle, firm keys: the loudest clean tone', p: { speed: 0.7, force: 1.1 } },
    { name: 'Wheels creeping at 5 cm/s: a whisper', p: { speed: 0.05, grain: 0.02 } },
    { name: 'Lazy keys: slow attacks', p: { attack: 80 } },
    { name: 'A slow wheel, a heavy foot: swells every stroke', p: { speed: 0.12, treadle: 0.2, treadleRate: 0.7 } },
    { name: 'Pulsing chords: three treadle strokes a second', p: { treadle: 0.2, treadleRate: 3, beta: 0.09, force: 1.2, speed: 0.2, attack: 3 } },
  ]),
  ...under('Built another way', [
    { name: 'Dampers lifted: sympathetic strings', p: { lifted: true } },
    { name: 'All strings free: chords hang in the air', p: { lifted: true, losses: 0.2, mobility: 0.4, boardEta: 0.01 } },
    { name: 'A stiff bridge, lazy felts: notes with a tail', p: { mobility: 0.4, damper: 3, losses: 0.3, speed: 0.4 } },
    { name: 'Lively soundboard: louder, shorter notes', p: { mobility: 2, boardEta: 0.015 } },
    { name: 'A booming board: some notes leap out', p: { mobility: 2.5, boardEta: 0.005, speed: 0.12 } },
    { name: 'Coarse rosin: a grainy tone', p: { grain: 0.03 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Surface sound: too little force', p: { force: 0.15 } },
    { name: 'Raucous: too much force', p: { force: 3 } },
    { name: 'Creaking door: wheel almost still, keys pressed', p: { speed: 0.05, force: 6, beta: 0.06, mus: 1.2, mud: 0.2 } },
    { name: 'Notes that bloom out of a hiss', p: { attack: 150, force: 0.4, grain: 0.03 } },
    { name: 'Wheels a third along: no third harmonic', p: { beta: 0.3333, speed: 0.4 } },
    { name: 'Wheels at two fifths: overtones break out', p: { beta: 0.4, force: 2.2 } },
    { name: 'Rosin with no lag: the textbook friction curve', p: { memory: 0 } },
  ]),
];
