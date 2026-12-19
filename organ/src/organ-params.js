// organ-params.js — knobs for the physics, plus console state and presets.
//
// kind: 'gen'    → rebuilds the generator tables (tuning, wheel shapes, crosstalk)
//       'engine' → sent to the audio thread as-is
//       'mix'    → Web Audio graph (room, volume)

import { DRAWBARS } from './tonewheels.js';
import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';

const f1 = (u) => (v) => `${v.toFixed(1)} ${u}`;
const f2 = (u) => (v) => `${v.toFixed(2)} ${u}`;
const db = (v, off = -80) => (v <= off + 1 ? 'off' : `${v.toFixed(0)} dB`);

export const GROUPS = [
  {
    id: 'gen', title: 'Tone generator',
    params: [
      { id: 'tuning', label: 'Tuning', kind: 'gen', type: 'select', def: 'gears',
        options: [['gears', 'Hammond gear ratios (real)'], ['et', 'Exact equal temperament'], ['harmonic', 'Ideal harmonics, one set per key']],
        hint: 'Real: 12 gear pairs, shared wheels, tempered drawbar “harmonics”. Ideal: what drawbars pretend to be.' },
      { id: 'mains', label: 'Mains frequency', kind: 'gen', min: 45, max: 65, step: 0.1, def: 60, fmt: f1('Hz'),
        hint: 'The synchronous motor locks to the line: 50 Hz on a 60 Hz organ plays a minor third flat.' },
      { id: 'inertia', label: 'Coast-down time', kind: 'engine', min: 1, max: 20, def: 6, log: true, fmt: f1('s'),
        hint: 'Flywheel inertia ÷ bearing drag. Switch the motor off to hear it.' },
      { id: 'spinUp', label: 'Spin-up time', kind: 'engine', min: 0.2, max: 5, def: 1.2, log: true, fmt: f1('s'),
        hint: 'How long the motor takes to pull the wheels up to speed when it is switched on (its time constant): every pitch rises with them. Switch the motor off and on to hear it.' },
      { id: 'levels', label: 'Generator and wiring', kind: 'gen', type: 'select', def: 'b3',
        options: [['b3', 'B-3: measured levels, filters, tapering'], ['flat', 'Flat: every wheel and key alike']],
        hint: 'Measured: each wheel’s level, the filters on wheels 44–91, and each key’s nine resistance wires. Flat: what the drawbars pretend.' },
      { id: 'relief', label: 'Tooth relief', kind: 'gen', min: 0, max: 0.6, step: 0.005, def: 0.06, fmt: (v) => `${(v * 100).toFixed(1)} % of the gap`,
        hint: 'How far the rim rises and falls per tooth, against the pickup gap. The flux goes as 1/gap: a 2nd harmonic, then a 3rd, strongest on the low wheels.' },
      { id: 'drift', label: 'Filter capacitor drift', kind: 'gen', min: 0, max: 60, step: 1, def: 0, fmt: (v) => `+${v.toFixed(0)} %`,
        hint: 'Old wax capacitors creep up in value: the filters on wheels 49–91 tune flat, and the treble loses level and purity.' },
      { id: 'crosstalk', label: 'Compartment crosstalk', kind: 'gen', min: -80, max: -20, step: 1, def: -48, fmt: (v) => db(v),
        hint: 'Magnetic pickup of the wheel four octaves away in the same compartment.' },
      { id: 'leakage', label: 'Background leakage', kind: 'gen', min: -90, max: -40, step: 1, def: -70, fmt: (v) => db(v, -90),
        hint: 'All 91 wheels bleed faintly into the wiring — the “breath” of an old B-3.' },
      { id: 'loading', label: 'Busbar loading', kind: 'engine', min: 0, max: 2, step: 0.01, def: 0.25, fmt: (v) => v.toFixed(2),
        hint: 'Load/source resistance R_L/R_s. Higher: keys on the same busbar average instead of adding, so chords compress.' },
    ],
  },
  {
    id: 'keys', title: 'Key contacts',
    params: [
      { id: 'spread', label: 'Contact timing spread', kind: 'engine', min: 0, max: 6, step: 0.05, def: 1.2, fmt: f2('ms'),
        hint: 'The nine contacts close at different points of the key travel.' },
      { id: 'bounce', label: 'Contact bounce', kind: 'engine', min: 0, max: 2, step: 0.01, def: 0.5, fmt: (v) => v.toFixed(2),
        hint: 'How often each of a key\'s nine contacts bounces as it makes or breaks: up to four times this many, each a break of a fraction of a millisecond. More bounce, a rougher key click.' },
      { id: 'contactTime', label: 'Contact softness', kind: 'engine', min: 0, max: 3000, step: 1, def: 20, fmt: (v) => `${v.toFixed(0)} µs`,
        hint: 'How gradually a contact makes. 0 = hardest click; ~1 ms = click filter.' },
      { id: 'travel', label: 'Key travel: how far it goes down', kind: 'engine', min: 0.1, max: 1, step: 0.01, def: 1, fmt: (v) => `${Math.round(v * 9)} of 9 contacts`,
        hint: 'How far a key goes down. Its nine contacts touch their busbars at different points of the travel, so a key held part way closes only the first few: some of the drawbars\' pitches sound and the rest stay silent, a different few on each key. Organists half-press keys for this. A note\'s own slide does it to one key. Applies to the keys as they go down, and to the held ones.' },
    ],
  },
  {
    id: 'perc', title: 'Percussion',
    params: [
      { id: 'percFastTau', label: 'Fast decay τ', kind: 'engine', min: 0.03, max: 0.6, def: 0.15, log: true, fmt: f2('s'),
        hint: 'How fast the percussion dies away with Percussion fast on: the time it takes to fall to 1/e (37 %).' },
      { id: 'percSlowTau', label: 'Slow decay τ', kind: 'engine', min: 0.2, max: 3, def: 0.6, log: true, fmt: f2('s'),
        hint: 'How fast the percussion dies away with Percussion fast off: the time it takes to fall to 1/e (37 %).' },
      { id: 'percLevel', label: 'Percussion level', kind: 'engine', min: 0, max: 2.5, step: 0.01, def: 1, fmt: (v) => v.toFixed(2),
        hint: 'How loud the percussion\'s harmonic starts, before it dies away. Percussion soft halves it.' },
    ],
  },
  {
    id: 'vib', title: 'Scanner vibrato',
    params: [
      { id: 'sections', label: 'Delay-line sections', kind: 'engine', min: 4, max: 40, step: 1, def: 18, fmt: (v) => v.toFixed(0),
        hint: 'How many LC sections the scanner\'s delay line has. The scanner sweeps the same share of them, so more sections are a longer line and a wider vibrato and chorus: the swing goes as sections × delay per section.' },
      { id: 'sectionDelay', label: 'Delay per LC section', kind: 'engine', min: 15, max: 150, step: 1, def: 50, fmt: (v) => `${v.toFixed(0)} µs`,
        hint: '√(LC). Total delay sets the pitch swing; the ladder cutoff 1/(π√LC) darkens the tone.' },
      { id: 'scanRate', label: 'Scanner rate', kind: 'engine', min: 3, max: 12, step: 0.01, def: 6.87, fmt: f2('Hz'),
        hint: 'Gear-driven from the same motor (412 rpm on a real B-3).' },
    ],
  },
  {
    id: 'leslie', title: 'Leslie speaker',
    params: [
      { id: 'hornSlow', label: 'Horn slow', kind: 'engine', min: 0.2, max: 2, step: 0.01, def: 0.8, fmt: (v) => `${(v * 60).toFixed(0)} rpm`,
        hint: 'How fast the horn turns on Slow (chorale). Its mouth swings the pitch by ±v/c, v its speed, and sweeps past each mic once a turn.' },
      { id: 'hornFast', label: 'Horn fast', kind: 'engine', min: 3, max: 9, step: 0.01, def: 6.75, fmt: (v) => `${(v * 60).toFixed(0)} rpm`,
        hint: 'How fast the horn turns on Fast (tremolo). At 405 rpm its mouth, 18 cm out, moves at 7.6 m/s: ±38 ¢ of Doppler.' },
      { id: 'drumSlow', label: 'Drum slow', kind: 'engine', min: 0.2, max: 2, step: 0.01, def: 0.67, fmt: (v) => `${(v * 60).toFixed(0)} rpm`,
        hint: 'How fast the bass drum turns on Slow. It is a rotating baffle that sweeps the sound below the crossover past the mics: a slow swell of the low end.' },
      { id: 'drumFast', label: 'Drum fast', kind: 'engine', min: 3, max: 8, step: 0.01, def: 5.9, fmt: (v) => `${(v * 60).toFixed(0)} rpm`,
        hint: 'How fast the bass drum turns on Fast. Below the crossover the sound throbs at this rate.' },
      { id: 'hornAccel', label: 'Horn spin-up τ', kind: 'engine', min: 0.1, max: 4, def: 0.7, log: true, fmt: f2('s'),
        hint: 'How fast the light horn speeds up to a faster setting (Slow to Fast): the time constant of its approach.' },
      { id: 'hornDecel', label: 'Horn slow-down τ', kind: 'engine', min: 0.1, max: 4, def: 0.9, log: true, fmt: f2('s'),
        hint: 'How fast the horn slows down to Slow, or to a stop: the time constant of its approach.' },
      { id: 'drumAccel', label: 'Drum spin-up τ', kind: 'engine', min: 0.5, max: 12, def: 4.5, log: true, fmt: f2('s'),
        hint: 'The heavy bass rotor lags the light horn — the classic ramp.' },
      { id: 'drumDecel', label: 'Drum slow-down τ', kind: 'engine', min: 0.5, max: 12, def: 5.5, log: true, fmt: f2('s'),
        hint: 'How fast the heavy drum slows down to Slow, or to a stop: it coasts on long after the horn has settled.' },
      { id: 'hornRadius', label: 'Horn radius', kind: 'engine', min: 0.05, max: 0.35, step: 0.005, def: 0.18, fmt: (v) => `${(v * 100).toFixed(1)} cm`,
        hint: 'Doppler swing ∝ radius × speed: ±v/c in frequency. Past 28 cm the cabinet grows to fit the horn.' },
      { id: 'micDist', label: 'Mic distance', kind: 'engine', min: 0.5, max: 3, def: 0.8, log: true, fmt: f2('m'),
        hint: 'From the rotor axis. The mics stay outside the cabinet (≥ 8 cm past its wall).' },
      { id: 'micSpread', label: 'Mic spread', kind: 'engine', min: 0, max: 180, step: 1, def: 120, fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'The angle between the two microphones around the cabinet. 0°: both in one place, so mono; wider, the rotors\' sweeps and Doppler reach them at different moments, and the stereo moves.' },
      { id: 'crossover', label: 'Crossover', kind: 'engine', min: 300, max: 2000, def: 800, log: true, fmt: (v) => `${v.toFixed(0)} Hz`,
        hint: 'Where the crossover splits the sound (two second-order filters each way): below it goes to the drum, above it to the horn. Higher: more of the sound turns with the slow drum.' },
      { id: 'balance', label: 'Drum ↔ horn', kind: 'engine', min: -1, max: 1, step: 0.01, def: 0, fmt: (v) => (Math.abs(v) < 0.01 ? 'even' : v > 0 ? `horn +${(v * 100).toFixed(0)}%` : `drum +${(-v * 100).toFixed(0)}%`),
        hint: 'Turns down the drum (towards horn) or the horn (towards drum); the other stays at full level. At either end only one rotor sounds.' },
      { id: 'reflections', label: 'Cabinet reflection', kind: 'engine', min: 0, max: 0.9, step: 0.01, def: 0.35, fmt: (v) => v.toFixed(2),
        hint: 'How strongly the cabinet\'s rear wall reflects. Each rotor\'s image behind it moves the other way, so its Doppler shift is opposite to the direct sound\'s: the pitch shimmers and the sound thickens.' },
    ],
  },
  {
    id: 'amp', title: 'Amp',
    params: [
      { id: 'drive', label: 'Tube drive', perform: true, kind: 'engine', min: 0, max: 1, step: 0.01, def: 0.15, fmt: (v) => v.toFixed(2),
        hint: 'Gain into an off-centre-biased tube: even harmonics, then compression. A full chord keeps its level.' },
      { id: 'expression', label: 'Expression pedal', kind: 'engine', min: 0, max: 1, step: 0.01, def: 0.85, fmt: (v) => `${((v - 1) * 40).toFixed(0)} dB`,
        hint: 'The treble’s level. The bass falls less as the pedal closes (+15 dB shut), as on the B-3. Before the drive, so it changes the grit too. MIDI CC 11.' },
    ],
  },
  {
    id: 'output', title: 'Output',
    params: [
      { id: 'room', label: 'Room', kind: 'mix', min: 0, max: 1, step: 0.01, def: 0.2, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, kind: 'mix', min: 0, max: 2, step: 0.01, def: 0.8, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const CONSOLE_DEFAULTS = {
  drawbars: [8, 8, 8, 0, 0, 0, 0, 0, 0],
  percOn: false, percSoft: false, percFast: true, percThird: true,
  vib: 'C3', leslieOn: true, leslie: 'slow', motor: true,
};

// The console as plugin parameters (the descriptor's console; tools/gen-native-params.mjs,
// shared/wasm.js): the page keeps it in P as CONSOLE_DEFAULTS has it, and get(P) gives these
// parameters' values from such a P. The Leslie's one switch has the bypass, the two speeds, and
// the rotors stopped (the engine's brake: any speed but slow or fast).
export const CONSOLE_GROUPS = [
  {
    id: 'drawbars', title: 'Drawbars',
    params: DRAWBARS.map((b, d) => ({ id: `drawbar${d + 1}`, label: `${b.label} drawbar`, min: 0, max: 8, step: 1, def: CONSOLE_DEFAULTS.drawbars[d], fmt: (v) => v.toFixed(0) })),
  },
  {
    id: 'switches', title: 'Console',
    params: [
      { id: 'percOn', label: 'Percussion', type: 'checkbox', def: CONSOLE_DEFAULTS.percOn },
      { id: 'percSoft', label: 'Percussion soft', type: 'checkbox', def: CONSOLE_DEFAULTS.percSoft },
      { id: 'percFast', label: 'Percussion fast', type: 'checkbox', def: CONSOLE_DEFAULTS.percFast },
      { id: 'percThird', label: 'Percussion third', type: 'checkbox', def: CONSOLE_DEFAULTS.percThird },
      { id: 'vib', label: 'Vibrato / chorus', perform: true, type: 'select', def: CONSOLE_DEFAULTS.vib,
        options: [['off', 'Off'], ['V1', 'V1'], ['V2', 'V2'], ['V3', 'V3'], ['C1', 'C1'], ['C2', 'C2'], ['C3', 'C3']] },
      { id: 'leslie', label: 'Leslie', perform: true, type: 'select', def: CONSOLE_DEFAULTS.leslieOn ? CONSOLE_DEFAULTS.leslie : 'bypass',
        options: [['bypass', 'Bypass'], ['slow', 'Slow'], ['fast', 'Fast'], ['stop', 'Stopped']] },
      { id: 'motor', label: 'Motor', type: 'checkbox', def: CONSOLE_DEFAULTS.motor },
    ],
  },
];
export const CONSOLE = {
  groups: CONSOLE_GROUPS,
  defaults: CONSOLE_DEFAULTS,
  get: (P) => ({
    ...Object.fromEntries(P.drawbars.map((v, d) => [`drawbar${d + 1}`, v])),
    percOn: P.percOn, percSoft: P.percSoft, percFast: P.percFast, percThird: P.percThird,
    vib: P.vib, leslie: P.leslieOn ? P.leslie : 'bypass', motor: P.motor,
  }),
  // and back: the console's state in P from those values (bypass keeps P's Leslie speed)
  put: (v, P = CONSOLE_DEFAULTS) => ({
    drawbars: P.drawbars.map((x, d) => v[`drawbar${d + 1}`] ?? x),
    percOn: v.percOn, percSoft: v.percSoft, percFast: v.percFast, percThird: v.percThird,
    vib: v.vib, leslieOn: v.leslie !== 'bypass', leslie: v.leslie === 'bypass' ? P.leslie : v.leslie, motor: v.motor,
  }),
};

export const ALL_PARAMS = GROUPS.flatMap((g) => g.params);
export const DEFAULTS = {
  ...Object.fromEntries(ALL_PARAMS.map((p) => [p.id, p.def])),
  ...CONSOLE_DEFAULTS,
};

const reg = (s) => s.replace(/\s/g, '').split('').map(Number);

export const PRESETS = [
  { name: 'Jazz trio — 88 8000 000, 3rd perc fast', p: { drawbars: reg('888000000'), percOn: true, percThird: true, percFast: true, vib: 'C3', leslie: 'slow' } },
  { name: 'Full organ — 88 8888 888, Leslie fast', p: { drawbars: reg('888888888'), vib: 'C3', leslie: 'fast', drive: 0.35 } },
  { name: 'Gospel — 88 8800 000', p: { drawbars: reg('888800000'), vib: 'C3', leslie: 'fast', drive: 0.3 } },
  { name: 'Ballad — 80 8000 000', p: { drawbars: reg('808000000'), vib: 'C3', leslie: 'slow' } },
  { name: 'Rock grind — 88 8800 000, overdriven', p: { drawbars: reg('888800000'), vib: 'C3', leslie: 'fast', drive: 0.75 } },
  { name: 'Bright whistle — 80 0000 888', p: { drawbars: reg('800000888'), vib: 'V2', leslie: 'slow' } },
  { name: 'Single wheel — 00 8000 000, dry', p: { drawbars: reg('008000000'), vib: 'off', leslieOn: false, drive: 0 } },
  { name: '2nd perc only — 00 8000 000, slow decay', p: { drawbars: reg('008000000'), percOn: true, percThird: false, percFast: false, vib: 'off', leslie: 'slow' } },
  { name: 'Full drawbars, dry — compare tunings', p: { drawbars: reg('888888888'), vib: 'off', leslieOn: false, drive: 0, room: 0.1 } },
  { name: '50 Hz mains — 88 8000 000, a minor third flat', p: { drawbars: reg('888000000'), mains: 50, vib: 'C3', leslie: 'slow' } },
  { name: 'Old B-3 — 88 8000 000, drifted capacitors, leaky wheels', p: { drawbars: reg('888000000'), drift: 40, leakage: -50, crosstalk: -35, vib: 'C3', leslie: 'slow' } },
  { name: 'Key click — 88 8000 000, worn contacts', p: { drawbars: reg('888000000'), contactTime: 0, bounce: 1.5, spread: 3, vib: 'off', leslie: 'slow' } },
];
