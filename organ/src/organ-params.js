// organ-params.js — knobs for the physics, plus console state and presets.
//
// kind: 'gen'    → rebuilds the generator tables (tuning, wheel shapes, crosstalk)
//       'engine' → sent to the audio thread as-is
//       'mix'    → Web Audio graph (room, volume)

import { DRAWBARS } from './tonewheels.js';
import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const f1 = (u) => (v) => `${v.toFixed(1)} ${u}`;
const f2 = (u) => (v) => `${v.toFixed(2)} ${u}`;
const db = (v, off = -80) => (v <= off + 1 ? 'off' : `${v.toFixed(0)} dB`);

export const GROUPS = [
  {
    id: 'gen', title: 'Tone generator',
    params: [
      { id: 'tuning', label: 'Tuning', kind: 'gen', type: 'select', def: 'gears',
        options: [['gears', 'Hammond gear ratios (real)'], ['et', 'Exact equal temperament'], ['harmonic', 'Ideal harmonics, one set per key']],
        shortLabels: ['Gears', 'Equal', 'Harmonic'],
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
      { id: 'spread', label: 'Contact timing spread', kind: 'engine', min: 0, max: 6, step: 0.05, def: 3, fmt: f2('ms'),
        hint: 'How long a key’s nine contacts take to close, one after another, when it goes down at half a metre a second; a faster key brings them closer. Wider: the start of a note smears from one click into a flutter.' },
      { id: 'bounce', label: 'Contact bounce', kind: 'engine', min: 0, max: 2, step: 0.01, def: 0.5, fmt: (v) => v.toFixed(2),
        hint: 'How often each of a key’s nine contacts bounces as it makes or breaks: up to four times this many, each a break of a fraction of a millisecond. More bounce, a rougher key click.' },
      { id: 'contactTime', label: 'Contact softness', kind: 'engine', min: 0, max: 3000, step: 1, def: 20, fmt: (v) => `${v.toFixed(0)} µs`,
        hint: 'How gradually a contact makes. 0 = hardest click; ~1 ms = click filter.' },
      { id: 'travel', label: 'Key travel: how far it goes down', kind: 'engine', min: 0.1, max: 1, step: 0.01, def: 1, fmt: (v) => `${Math.round(v * 9)} of 9 contacts`,
        hint: 'How far a key goes down. Its nine contacts touch their busbars at different points of the travel, the 1′ first and the 16′ last, so a key held part way sounds only the highest of the drawbars’ pitches. Organists half-press keys for this. A note’s own slide does it to one key. Applies to the keys as they go down, and to the held ones.' },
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
        hint: 'How loud the percussion’s harmonic starts, before it dies away. With Percussion fast on it starts half as loud again, as on a B-3, so that the shorter ping sounds as strong; Percussion soft halves it.' },
    ],
  },
  {
    id: 'vib', title: 'Scanner vibrato',
    params: [
      { id: 'sections', label: 'Delay-line sections', kind: 'engine', min: 4, max: 40, step: 1, def: 18, fmt: (v) => v.toFixed(0),
        hint: 'How many LC sections the scanner’s delay line has. The scanner sweeps the same share of them, so more sections are a longer line and a wider vibrato and chorus: the swing goes as sections × delay per section.' },
      { id: 'sectionDelay', label: 'Delay per LC section', kind: 'engine', min: 15, max: 150, step: 1, def: 45, fmt: (v) => `${v.toFixed(0)} µs`,
        hint: '√(LC). Total delay sets the pitch swing; the ladder cutoff 1/(π√LC) darkens the tone.' },
      { id: 'scanRate', label: 'Scanner rate', kind: 'engine', min: 3, max: 12, step: 0.01, def: 6.87, fmt: f2('Hz'),
        hint: 'How many times a second the vibrato swings the pitch; faster, it swings it further too. On a B-3 the generator’s motor turns the scanner at 412 rpm.' },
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
        hint: 'How fast the bass drum turns on Slow. It sweeps the sound between about 200 Hz and the crossover past the mics: a slow swell. Deeper bass stays steady.' },
      { id: 'drumFast', label: 'Drum fast', kind: 'engine', min: 3, max: 8, step: 0.01, def: 5.9, fmt: (v) => `${(v * 60).toFixed(0)} rpm`,
        hint: 'How fast the bass drum turns on Fast. Between about 200 Hz and the crossover the sound throbs at this rate; deeper bass stays steady.' },
      { id: 'hornAccel', label: 'Horn spin-up τ', kind: 'engine', min: 0.1, max: 4, def: 0.3, log: true, fmt: f2('s'),
        hint: 'How fast the light horn speeds up (Slow to Fast): the time constant of its approach. It is up to speed after about three of them.' },
      { id: 'hornDecel', label: 'Horn slow-down τ', kind: 'engine', min: 0.1, max: 4, def: 0.33, log: true, fmt: f2('s'),
        hint: 'How fast the horn slows down to Slow, or to a stop: the time constant of its approach. It is there after about three of them.' },
      { id: 'drumAccel', label: 'Drum spin-up τ', kind: 'engine', min: 0.5, max: 12, def: 1.8, log: true, fmt: f2('s'),
        hint: 'How fast the heavy drum speeds up: the time constant of its approach. It is up to speed after about three of them, seconds behind the horn: the classic ramp.' },
      { id: 'drumDecel', label: 'Drum slow-down τ', kind: 'engine', min: 0.5, max: 12, def: 1.6, log: true, fmt: f2('s'),
        hint: 'How fast the heavy drum slows down to Slow, or to a stop: the time constant of its approach. It coasts on for about three of them, long after the horn has settled.' },
      { id: 'hornRadius', label: 'Horn radius', kind: 'engine', min: 0.05, max: 0.35, step: 0.005, def: 0.18, fmt: (v) => `${(v * 100).toFixed(1)} cm`,
        hint: 'Doppler swing ∝ radius × speed: ±v/c in frequency. Past 28 cm the cabinet grows to fit the horn.' },
      { id: 'micDist', label: 'Mic distance', kind: 'engine', min: 0.5, max: 3, def: 0.8, log: true, fmt: f2('m'),
        hint: 'From the rotor axis. The mics stay outside the cabinet (≥ 8 cm past its wall).' },
      { id: 'micSpread', label: 'Mic spread', kind: 'engine', min: 0, max: 180, step: 1, def: 120, fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'The angle between the two microphones around the cabinet. 0°: both in one place, so mono; wider, the rotors’ sweeps and Doppler reach them at different moments, and the stereo moves.' },
      { id: 'crossover', label: 'Crossover', kind: 'engine', min: 300, max: 2000, def: 800, log: true, fmt: (v) => `${v.toFixed(0)} Hz`,
        hint: 'Where the crossover splits the sound (two second-order filters each way): below it goes to the drum, above it to the horn. Higher: more of the sound turns with the slow drum.' },
      { id: 'balance', label: 'Drum ↔ horn', kind: 'engine', min: -1, max: 1, step: 0.01, def: 0, fmt: (v) => (Math.abs(v) < 0.01 ? 'even' : v > 0 ? `horn +${(v * 100).toFixed(0)}%` : `drum +${(-v * 100).toFixed(0)}%`),
        hint: 'Turns down the drum (towards horn) or the horn (towards drum); the other stays at full level. At either end only one rotor sounds.' },
      { id: 'reflections', label: 'Cabinet reflection', kind: 'engine', min: 0, max: 0.9, step: 0.01, def: 0.35, fmt: (v) => v.toFixed(2),
        hint: 'How strongly the cabinet’s rear wall reflects. Each rotor’s image behind it moves the other way, so its Doppler shift is opposite to the direct sound’s: the pitch shimmers and the sound thickens.' },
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
      { id: 'volume', label: 'Volume', perform: true, kind: 'mix', min: 0, max: 2, step: 0.01, def: 0.8, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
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
    params: DRAWBARS.map((b, d) => ({ id: `drawbar${d + 1}`, label: `${b.label} drawbar`, min: 0, max: 8, step: 1, def: CONSOLE_DEFAULTS.drawbars[d], fmt: (v) => v.toFixed(0), hint: b.hint })),
  },
  {
    id: 'switches', title: 'Console',
    params: [
      { id: 'percOn', label: 'Percussion', type: 'checkbox', def: CONSOLE_DEFAULTS.percOn,
        hint: 'A ping on the first key you press after letting every key up. The 1′ drawbar goes silent while it is on.' },
      { id: 'percSoft', label: 'Percussion soft', type: 'checkbox', def: CONSOLE_DEFAULTS.percSoft,
        hint: 'The ping half as loud, and the drawbars 3 dB louder under it.' },
      { id: 'percFast', label: 'Percussion fast', type: 'checkbox', def: CONSOLE_DEFAULTS.percFast,
        hint: 'A short ping that starts half as loud again; off, a softer one that rings on.' },
      { id: 'percThird', label: 'Percussion third', type: 'checkbox', def: CONSOLE_DEFAULTS.percThird,
        hint: 'The ping a twelfth above the key; off, an octave above it.' },
      { id: 'vib', label: 'Vibrato / chorus', perform: true, type: 'select', def: CONSOLE_DEFAULTS.vib,
        options: [['off', 'Off'], ['V1', 'V1'], ['V2', 'V2'], ['V3', 'V3'], ['C1', 'C1'], ['C2', 'C2'], ['C3', 'C3']],
        hint: 'V swings the pitch up and down seven times a second, further from V1 to V3; C mixes that with the steady sound, which shimmers.' },
      { id: 'leslie', label: 'Leslie', perform: true, type: 'select', def: CONSOLE_DEFAULTS.leslieOn ? CONSOLE_DEFAULTS.leslie : 'bypass',
        options: [['bypass', 'Bypass'], ['slow', 'Slow'], ['fast', 'Fast'], ['stop', 'Stopped']], shortLabels: ['Bypass', 'Slow', 'Fast', 'Stop'],
        hint: 'Slow is a gentle swirl and Fast a throb about seven times a second; the treble gets to its new speed in about a second and the bass in about five.' },
      { id: 'motor', label: 'Motor', type: 'checkbox', def: CONSOLE_DEFAULTS.motor,
        hint: 'Off, the wheels coast to a stop, and pitch and loudness fall together.' },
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
  ...under('Jazz, gospel and rock', [
    { name: 'Jazz trio: 88 8000 000, third percussion, fast', p: { drawbars: reg('888000000'), percOn: true, percThird: true, percFast: true, vib: 'C3', leslie: 'slow' } },
    { name: 'Gospel shout: 88 8800 000, Leslie fast', p: { drawbars: reg('888800000'), vib: 'C3', leslie: 'fast', drive: 0.3 } },
    { name: 'Ballad: 80 8000 000, Leslie slow', p: { drawbars: reg('808000000'), vib: 'C3', leslie: 'slow' } },
    { name: 'Rock grind: 88 8800 000, overdriven', p: { drawbars: reg('888800000'), vib: 'C3', leslie: 'fast', drive: 0.75 } },
    { name: 'Full organ: 88 8888 888, Leslie fast', p: { drawbars: reg('888888888'), vib: 'C3', leslie: 'fast', drive: 0.35 } },
    { name: 'Block chords: 80 0000 008, top and bottom only', p: { drawbars: reg('800000008') } },
    { name: 'Walking bass: 83 8000 000, all through the drum', p: { drawbars: reg('838000000'), vib: 'off', leslie: 'stop', balance: -1, crossover: 2000 } },
    { name: 'Offbeat bubble: 60 6000 000, short percussion', p: { drawbars: reg('606000000'), percOn: true, percLevel: 1.65, percFastTau: 0.07, vib: 'off', contactTime: 0, spread: 5, bounce: 1 } },
    { name: 'Into a guitar amp: 88 8000 000, no Leslie', p: { drawbars: reg('888000000'), percOn: true, percLevel: 1.35, leslieOn: false, drive: 0.9, expression: 0.8 } },
    { name: 'Slow procession: 68 8600 000, soft percussion', p: { drawbars: reg('688600000'), percOn: true, percThird: false, percSoft: true, percFast: false, vib: 'C2' } },
    { name: 'Pad without a click: 40 6746 035', p: { drawbars: reg('406746035'), contactTime: 3000, spread: 6, bounce: 0, sections: 28, scanRate: 4, drive: 0, hornSlow: 0.3, drumSlow: 0.3 } },
  ]),
  ...under('Orchestral and theatre registrations', [
    { name: 'Theatre organ: tibia with a sob, 00 8240 000', p: { drawbars: reg('008240000'), vib: 'V3', leslie: 'fast', drive: 0 } },
    { name: 'Theatre flutes: 00 8030 000, Leslie fast', p: { drawbars: reg('008030000'), vib: 'V3', leslie: 'fast' } },
    { name: 'French horn: 00 7531 000, no vibrato', p: { drawbars: reg('007531000'), vib: 'off', leslieOn: false, drive: 0, venue: 'recital' } },
    { name: 'Theatre clarinet: 00 8382 700', p: { drawbars: reg('008382700'), vib: 'off', leslieOn: false, drive: 0 } },
    { name: 'Oboe: 00 4764 210, thin and plaintive', p: { drawbars: reg('004764210'), vib: 'off', leslieOn: false, drive: 0 } },
    { name: 'Vox humana: 00 3453 542, full vibrato', p: { drawbars: reg('003453542'), vib: 'V3', leslieOn: false, drive: 0 } },
    { name: 'In church: full great with mixture, 23 5767 264', p: { drawbars: reg('235767264'), vib: 'off', leslieOn: false, drive: 0, venue: 'cathedral' } },
    { name: 'Skating rink: 80 8080 808, Leslie fast', p: { drawbars: reg('808080808'), vib: 'V3', leslie: 'fast', drive: 0.05 } },
    { name: 'Bright whistle: 80 0000 888', p: { drawbars: reg('800000888'), vib: 'V2', leslie: 'slow' } },
    { name: 'One wheel, dry: 00 8000 000', p: { drawbars: reg('008000000'), vib: 'off', leslieOn: false, drive: 0 } },
  ]),
  ...under('Percussion alone', [
    { name: 'A bell on a flute: 00 8000 000, slow percussion', p: { drawbars: reg('008000000'), percOn: true, percThird: false, percFast: false, vib: 'off', leslie: 'slow' } },
    { name: 'Percussion alone: an electric mallet', p: { drawbars: reg('000000000'), percOn: true, percThird: false, percFastTau: 0.12, percLevel: 1.65, vib: 'off', leslieOn: false } },
    { name: 'Percussion alone: a slow chime, Leslie fast', p: { drawbars: reg('000000000'), percOn: true, percFast: false, percSlowTau: 3, percLevel: 2.5, vib: 'off', leslie: 'fast' } },
    { name: 'Percussion alone: a slow bell', p: { drawbars: reg('000000000'), percOn: true, percThird: false, percFast: false, percLevel: 2.5, percSlowTau: 1.6, vib: 'C1' } },
  ]),
  ...under('The rotating speaker and the scanner', [
    { name: 'The first Leslies: tremolo or nothing', p: { drawbars: reg('888000008'), vib: 'off', leslie: 'fast', drive: 0.25, hornSlow: 0.2, drumSlow: 0.2 } },
    { name: 'Rotors on the brake: 88 8800 008, chorus only', p: { drawbars: reg('888800008'), leslie: 'stop', drive: 0.4 } },
    { name: 'Horn only: the pitch sweeps', p: { drawbars: reg('888800008'), vib: 'off', leslie: 'fast', crossover: 300, balance: 1 } },
    { name: 'Drum only: the loudness throbs', p: { drawbars: reg('888800008'), vib: 'off', leslie: 'fast', crossover: 2000, balance: -1 } },
    { name: 'Horn 35 cm out at 540 rpm: a semitone each way', p: { drawbars: reg('008806004'), vib: 'off', leslie: 'fast', hornRadius: 0.35, hornFast: 9, crossover: 300, balance: 1 } },
    { name: 'Giant horn: 35 cm at 9 turns a second', p: { drawbars: reg('888800008'), hornRadius: 0.35, hornFast: 9, leslie: 'fast', vib: 'off', reflections: 0.8, micDist: 0.5, micSpread: 180 } },
    { name: 'A vibrato line stretched to a semitone each way', p: { drawbars: reg('008800000'), vib: 'V3', sections: 40, sectionDelay: 81, leslieOn: false, expression: 0.92 } },
  ]),
  ...under('Wheels, wires and keys', [
    { name: 'Real gears, all drawbars, dry: chords lock', p: { drawbars: reg('888888888'), vib: 'off', drive: 0, leslieOn: false, room: 0.1 } },
    { name: 'Ideal harmonics, all drawbars, dry: chords beat', p: { drawbars: reg('888888888'), vib: 'off', drive: 0, leslieOn: false, tuning: 'harmonic', room: 0.1 } },
    { name: 'On 50 Hz mains: a minor third flat', p: { drawbars: reg('888000000'), mains: 50, vib: 'C3', leslie: 'slow' } },
    { name: 'Old B-3: drifted capacitors, leaky wheels', p: { drawbars: reg('888000000'), drift: 40, leakage: -50, crosstalk: -35, vib: 'C3', leslie: 'slow' } },
    { name: 'Haunted generator: 50 3000 000, leaky wheels', p: { drawbars: reg('503000000'), leakage: -40, crosstalk: -20, drift: 60, relief: 0.5, vib: 'V3', scanRate: 3.2, sections: 40, leslie: 'stop' } },
    { name: 'Key click: worn contacts', p: { drawbars: reg('888000000'), contactTime: 0, bounce: 1.5, spread: 6, vib: 'off', leslie: 'slow' } },
    { name: 'Half-pressed keys: a few drawbars on each', p: { drawbars: reg('888888888'), vib: 'off', travel: 0.4, expression: 0.95 } },
    { name: 'Half-pressed keys: slide each one deeper', p: { drawbars: reg('888888888'), travel: 0.5, vib: 'V1', expression: 0.95 } },
    { name: 'Loaded busbars: a big chord softer than one note', p: { drawbars: reg('888800000'), loading: 2, percOn: true } },
    { name: 'Deep-cut teeth: one wheel with its own harmonics', p: { drawbars: reg('008000000'), vib: 'off', drive: 0, leslieOn: false, relief: 0.6, levels: 'flat' } },
  ]),
  ...under('Physics to hear', [
    { name: 'A square wave’s spectrum: 00 8050 300', p: { drawbars: reg('008050300'), vib: 'off', drive: 0, leslieOn: false } },
    { name: 'A sawtooth’s spectrum: 00 8654 332', p: { drawbars: reg('008654332'), vib: 'off', drive: 0, leslieOn: false } },
    { name: '5⅓′ and 8′: the ear adds the 16′', p: { drawbars: reg('088000000'), vib: 'off', drive: 0, leslieOn: false } },
    { name: '5⅓′ and 8′ overdriven: the tubes make the 16′', p: { drawbars: reg('088000000'), vib: 'off', drive: 0.9, leslieOn: false } },
  ]),
];
