// params.js — every adjustable knob, grouped for the UI, plus presets.
//
// kind: 'model'  → changes the string physics (modes recomputed)
//       'engine' → sent straight to the audio thread
//       'mix'    → Web Audio graph (soundboard, room, volume)
//       'play'   → how the computer keyboard plays

import { MATERIALS, SHAPES } from './materials.js';
import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const x = (v) => `×${v < 1 ? v.toFixed(2) : v.toFixed(v < 10 ? 2 : 1)}`;
// MIDI velocity (0..1) → the hammer's speed, 0.25 … 6 m/s (the descriptor's midiVelocity), and back
export const hammerSpeed = (v) => 0.25 * 24 ** v;
const touchOf = (speed) => Math.log(speed / 0.25) / Math.log(24);

const ribbon = (P) => P.shape === 'ribbon';

export const GROUPS = [
  {
    id: 'string', title: 'String / ribbon',
    params: [
      { id: 'material', label: 'Material', kind: 'model', type: 'select', def: 'steel',
        options: Object.entries(MATERIALS).map(([k, v]) => [k, v.name]),
        hint: 'What the strings are made of: its density, Young’s and shear moduli and breaking strength. The tension is retuned for the pitch, in proportion to the density, so the overtones run sharper the higher E/ρ (carbon fibre most, nylon least), a light material is quieter, and the shear modulus sets how high torsion rings. Nylon’s own friction also takes its high overtones first.' },
      { id: 'shape', label: 'Cross-section', kind: 'model', type: 'select', def: 'round',
        options: Object.entries(SHAPES),
        hint: 'The shape of the section, at the same area: the same mass, tension and pitch. A square or triangular bar bends a little stiffer than round wire; a flat ribbon has a stiff and a soft bending axis, two sets of partials. A flat face struck off centre (Strike offset) also twists: torsion.' },
      { id: 'aspect', label: 'Ribbon width : thickness', kind: 'model', min: 1, max: 60, def: 12, log: true,
        fmt: (v) => `${v.toFixed(v < 10 ? 1 : 0)} : 1`, showIf: ribbon,
        hint: 'Flatter bends more easily across its face: the overtones fall into line, and the twist comes down towards the note. The area, and so the mass, stays the same.' },
      { id: 'roll', label: 'Roll angle ψ', kind: 'model', min: 0, max: 90, step: 1, def: 0, fmt: (v) => `${v.toFixed(0)}°`, mainIf: ribbon,
        hint: 'Turns the section under the hammer. A ribbon at 0° is struck on its flat face, nearly harmonic; at 90° on its edge, all bell; between, both at once. A round string rolled to 45° swings both ways alike, and beats with itself if Polarization detune sets them apart.' },
      { id: 'taper', label: 'Planform taper', kind: 'model', min: -0.95, max: 0.95, step: 0.01, def: 0,
        fmt: (v) => (Math.abs(v) < 0.005 ? 'uniform' : `${((1 + v) / (1 - v)).toFixed(2)} : 1`),
        hint: 'Width at hammer end : width at bridge end. ±0.95 ≈ a triangular strip.' },
      { id: 'gauge', label: 'Thickness', kind: 'model', min: 0.4, max: 2.5, def: 1, log: true, fmt: x,
        hint: 'Scales the core diameter. Stiffness ∝ gauge⁴, tension ∝ gauge².' },
      { id: 'lengthScale', label: 'Length', kind: 'model', min: 0.5, max: 2, def: 1, log: true, fmt: x,
        hint: 'Scales every string’s length. The tension is retuned to keep the pitch (T ∝ L²), so a longer string is less stiff for its tension and its overtones lie closer to harmonic: the inharmonicity goes as 1/L⁴.' },
      { id: 'winding', label: 'Bass winding (extra mass)', kind: 'model', type: 'checkbox', def: true,
        hint: 'The copper wound round the bass strings, as on a grand: mass without stiffness, so the tension rises for the same pitch and the bass is less inharmonic. Off: bare cores, whose bass partials run far sharp.' },
      { id: 'unisons', label: 'Strings per note', kind: 'model', min: 1, max: 3, step: 1, def: 2, fmt: (v) => v.toFixed(0),
        hint: 'How many strings each note has. Tuned a little apart, they share the bridge: their in-phase motion drains fast and the rest rings on, the double decay and aftersound of a real piano. One string alone falls in two stages too, more faintly: its sideways swing, which hardly moves the bridge, outlives the rest.' },
      { id: 'unisonDetune', label: 'Unison detune', kind: 'model', min: 0, max: 8, step: 0.1, def: 0.8, fmt: (v) => `${v.toFixed(1)} ¢`,
        hint: 'How far apart a note’s strings are tuned: two at ± half of it, three at −, 0 and + it. A fraction of a cent gives the double decay and aftersound; a few cents beat audibly.' },
      { id: 'polDetune', label: 'Polarization detune', kind: 'model', min: -5, max: 5, step: 0.1, def: 1, fmt: (v) => `${v.toFixed(1)} ¢`,
        hint: 'How far a string’s sideways swing is tuned from its up-and-down swing: a bridge is stiffer one way than the other. At 0 one string dies almost in a straight line; about a cent gives it a long tail; more sets the tail wavering, and beats aloud on a string rolled to 45°. (Next note.)' },
      { id: 'kc', label: 'Tension modulation (pitch glide)', kind: 'engine', type: 'checkbox', def: true,
        hint: 'A hard blow stretches the string, so its tension and pitch rise, then glide back as it decays.' },
      { id: 'longi', label: 'Longitudinal modes (phantom partials)', kind: 'engine', min: 0, max: 4, step: 0.05, def: 1,
        fmt: (v) => (v === 0 ? 'off' : `×${v.toFixed(2)}`),
        hint: 'A string stretched by its own swing pulls on the bridge along its length, and that pull rings in the string’s longitudinal modes, about 15 times its pitch. It sounds at the sums of the partials’ frequencies: phantom partials between the overtones, a metallic growl in the bass that grows with the square of the blow.' },
    ],
  },
  {
    id: 'hammer', title: 'Hammer',
    params: [
      { id: 'strikePos', label: 'Strike position', kind: 'model', min: 0.02, max: 0.5, step: 0.001, def: 0.12,
        fmt: (v) => `${v.toFixed(3)} L  (1/${(1 / v).toFixed(1)})`,
        hint: 'Distance from the agraffe end as a fraction of length. Partials with a node here vanish.' },
      { id: 'offset', label: 'Strike offset across width', kind: 'model', min: -1, max: 1, step: 0.01, def: 0,
        fmt: (v) => `${(v * 100).toFixed(0)} %`, showIf: (P) => P.shape !== 'round', mainIf: ribbon,
        hint: 'Off-centre hits twist flat faces → torsional waves.' },
      { id: 'hardness', label: 'Felt hardness', kind: 'model', min: 0.1, max: 10, def: 1, log: true, fmt: x,
        hint: 'Scales the stiffness of every hammer’s felt. Harder felt leaves the string sooner: brighter and a little louder.' },
      { id: 'feltExp', label: 'Felt nonlinearity Δp', kind: 'model', min: -0.8, max: 1, step: 0.05, def: 0,
        fmt: (v) => (v >= 0 ? '+' : '') + v.toFixed(2), hint: 'F = K δ^p. Larger p: brighter when loud, darker when soft.' },
      { id: 'hammerMass', label: 'Hammer mass', kind: 'model', min: 0.25, max: 4, def: 1, log: true, fmt: x,
        hint: 'Scales every hammer’s mass. A heavier hammer at the same speed carries more energy and stays on the string longer: louder and darker.' },
      { id: 'hammerWidth', label: 'Contact width', kind: 'model', min: 0.1, max: 3, def: 1, log: true, fmt: x,
        hint: 'Scales the width of string the felt touches (2 cm in the bass, 1 cm at C4, 3 mm at the top). The blow is spread over it, which weakens the partials whose half-wavelength approaches it: only the top few kilohertz, a slight darkening even at ×3.' },
      { id: 'hysteresis', label: 'Felt hysteresis α', kind: 'model', min: 0, max: 4e-4, step: 1e-6, def: 5e-5,
        fmt: (v) => `${(v * 1e6).toFixed(0)} µs`,
        hint: 'The felt’s hysteresis, F = K[δ^p + α d(δ^p)/dt]: it pushes back harder while it is squeezed than as it lets go. More α stiffens the blow as it lands (brighter) and loses a little energy (slightly quieter).' },
      { id: 'voicing', label: 'Treble voicing', kind: 'model', min: 0, max: 6, step: 0.1, def: 2.5, fmt: (v) => `${v.toFixed(1)} dB/oct`,
        hint: 'Loudness tilt across the keyboard (what a piano technician does to the felt). (Next note.)' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, kind: 'play', min: 0.25, max: 6, step: 0.01, def: 2.5, log: true,
        fmt: (v) => `${touchOf(v).toFixed(2)} · hammer ${v.toFixed(2)} m/s`, hint: 'The computer keys’ hammer speed, and the MIDI velocity that would give it. ↑ / ↓ arrows. MIDI uses key velocity instead.' },
      { id: 'unaCorda', label: 'Una corda (soft pedal)', pedal: true, perform: true, strip: true, kind: 'engine', type: 'checkbox', def: false,
        hint: 'Shifts the action so each hammer misses one string (2 of 3, or 1 of 2). The missed string is driven only through the bridge: softer, with a longer aftersound. MIDI CC 67.' },
    ],
  },
  {
    id: 'damping', title: 'Damping & bridge',
    params: [
      { id: 'bridge', label: 'Bridge coupling', kind: 'model', min: 0.1, max: 10, def: 1, log: true, fmt: x,
        hint: 'Soundboard admittance. More coupling = louder, shorter, stronger unison interaction. (Next note.)' },
      { id: 'bridgeH', label: 'Horizontal / vertical coupling', kind: 'model', min: 0, max: 1, step: 0.01, def: 0.05, fmt: (v) => v.toFixed(2),
        hint: 'How easily the bridge gives sideways, as a share of how it gives up and down. The more it gives, the sooner what swings sideways dies: a round string’s long tail, a rolled ribbon’s stiff partials. (Next note.)' },
      { id: 'lossLow', label: 'Air loss', kind: 'model', min: 0.1, max: 10, def: 1, log: true, fmt: x,
        hint: 'The air’s drag on the string, and the rubbing of a bass string’s winding: more shortens the whole note, and most of all its long tail. A flat ribbon, broad across the air, loses more to it than wire. (Next note.)' },
      { id: 'lossHigh', label: 'High-frequency loss', kind: 'model', min: 0.1, max: 10, def: 1, log: true, fmt: x,
        hint: 'What the string’s own material loses, which grows with frequency: more makes the note darken faster as it rings. Nylon loses far more of it than metal, and any string most where it is stiffest. (Next note.)' },
      { id: 'torsionLoss', label: 'Torsional loss', kind: 'model', min: 0.2, max: 10, def: 3, log: true, fmt: x,
        hint: 'How fast the twist dies: less lets it clang on after an off-centre blow. Round wire never twists, so there it does nothing. (Next note.)' },
      { id: 'damper', label: 'Damper strength', kind: 'engine', min: 2, max: 80, def: 25, log: true, fmt: (v) => `${v.toFixed(0)} s⁻¹`,
        hint: 'How fast a damper stops its string when the key is let go without the pedal: the decay rate it adds to every partial, 25 s⁻¹ falling to 1/e in 40 ms. A slow lift lowers it gently.' },
      { id: 'sympathy', label: 'Sympathetic resonance', kind: 'engine', min: 0, max: 1, step: 0.01, def: 0.25, fmt: (v) => (v === 0 ? 'off' : `${(v * 100).toFixed(0)} %`),
        hint: 'Every string whose damper is up (the pedal, a held key, the undamped treble) rings along through the bridge. The share of the bridge’s motion one string feels from another: 100 % if they all met it at one point.' },
    ],
  },
  {
    id: 'listening', title: 'Listening', open: false,
    params: [
      { id: 'gainV', label: 'Vertical bridge force', kind: 'engine', min: 0, max: 1.5, step: 0.01, def: 1, fmt: (v) => v.toFixed(2),
        hint: 'The level of the bridge’s vertical channel: the strings’ swing towards the soundboard, which drives it, and most of the piano’s sound.' },
      { id: 'gainH', label: 'Horizontal bridge force', kind: 'engine', min: 0, max: 1.5, step: 0.01, def: 0.35, fmt: (v) => v.toFixed(2),
        hint: 'The level of the bridge’s horizontal channel: the strings’ swing parallel to the soundboard, which couples to it more weakly (Horizontal / vertical coupling) and so dies away more slowly.' },
      { id: 'gainT', label: 'Torsion pickup', kind: 'engine', min: 0, max: 2, step: 0.01, def: 0.6, fmt: (v) => v.toFixed(2),
        hint: 'The level of the torsion you hear: the edge force of the string’s twist at the bridge, its torque over the half-width there. Only a flat face struck off centre twists, so on round wire it does nothing.' },
      { id: 'soundboard', label: 'Soundboard body', kind: 'mix', min: 0, max: 1, step: 0.01, def: 0.6, fmt: (v) => v.toFixed(2),
        hint: 'How much of the sound passes through the soundboard (a synthetic board of 700 damped modes, 40 Hz to 12 kHz) rather than straight from the bridge: warmer, with a short bloom after the attack. 0: the bridge alone.' },
      { id: 'width', label: 'Stereo spread', kind: 'engine', min: 0, max: 1, step: 0.01, def: 0.6, fmt: (v) => v.toFixed(2),
        hint: 'How far the keys spread across the stereo field, the bass to the left and the treble to the right, as the pianist hears them. 0: every key in the middle.' },
      { id: 'maxFreq', label: 'Highest partial', kind: 'model', min: 2000, max: 20000, def: 12000, log: true,
        fmt: (v) => `${(v / 1000).toFixed(1)} kHz`, hint: 'The highest partial the strings are given: lower is duller, and lighter on the computer if the CPU meter runs hot.' },
    ],
  },
  {
    id: 'output', title: 'Output', open: false,
    params: [
      { id: 'room', label: 'Room', kind: 'mix', min: 0, max: 1, step: 0.01, def: 0.25, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, kind: 'mix', min: 0, max: 2, step: 0.01, def: 0.8, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const ALL_PARAMS = GROUPS.flatMap((g) => g.params);
export const DEFAULTS = Object.fromEntries(ALL_PARAMS.map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Concert grand (steel wire)', p: {} },
    { name: 'Concert grand, three strings a note', p: { unisons: 3, unisonDetune: 0.6 } },
    { name: 'Felt piano: soft hammers, close and quiet', p: { hardness: 0.1, hammerMass: 0.6, hammerWidth: 3, strikePos: 0.16, lossHigh: 3.5, unaCorda: true, damper: 15 } },
    { name: 'Rock piano: hard hammers that cut through', p: { hardness: 4, hysteresis: 0.0002, hammerMass: 1.4, unisons: 3, unisonDetune: 1.8, strikePos: 0.09 } },
    { name: 'Saloon tack piano: hard points, sour strings', p: { hardness: 10, feltExp: -0.4, hammerWidth: 0.1, hammerMass: 0.5, unisons: 3, unisonDetune: 8, bridge: 2 } },
    { name: 'Attic piano: dull felt, drifting strings', p: { hardness: 0.25, unisons: 3, unisonDetune: 7, damper: 5, lossHigh: 3, sympathy: 0.6, hammerWidth: 2 } },
    { name: 'Hammered dulcimer: light, hard hammers, no damping', p: { hammerMass: 0.25, hardness: 6, strikePos: 0.06, bridge: 2.5, unisons: 3, unisonDetune: 5, damper: 2 } },
    { name: 'Slow pad: strings that keep their sound', p: { hardness: 0.12, hammerMass: 4, bridge: 0.3, lossLow: 0.1, lossHigh: 0.2, unisonDetune: 1.5, damper: 4, sympathy: 0.6, voicing: 4 } },
    { name: 'Dead strings: woody bass and pizzicato', p: { material: 'nylon', gauge: 2.2, lossLow: 10, lossHigh: 1.5, hardness: 0.5, bridge: 4, strikePos: 0.25, unisons: 1 } },
  ]),
  ...under('Built another way', [
    { name: 'Longest grand: a piano 5.7 m long', p: { lengthScale: 2, unisons: 3, unisonDetune: 0.6 } },
    { name: 'Smallest upright: short, stiff strings', p: { lengthScale: 0.55, unisons: 3, unisonDetune: 1.6, bridge: 1.5, soundboard: 0.85, hardness: 0.8 } },
    { name: 'After Cristofori, 1726: brass, light hammers', p: { material: 'brass', lengthScale: 0.92, gauge: 0.6, hammerMass: 0.25, hardness: 1.5, unisonDetune: 1.2, soundboard: 0.85, pitch: 415 } },
    { name: 'Small grand at A = 435, soft felt', p: { unisons: 3, hardness: 0.35, lossHigh: 1.6, pitch: 435, lengthScale: 0.85 } },
    { name: 'Nylon strings', p: { material: 'nylon', gauge: 2.4 } },
    { name: 'Brass strings, shortened until they hold', p: { material: 'brass', lengthScale: 0.6 } },
    { name: 'Titanium strings: lighter wire', p: { material: 'titanium' } },
    { name: 'Banjo-like: a bridge that gives way', p: { bridge: 10, bridgeH: 0.5, strikePos: 0.06, hardness: 5, hammerMass: 0.4, unisons: 1, lossHigh: 0.5 } },
  ]),
  ...under('Bars and ribbons for strings', [
    { name: 'Triangular bar: bends almost like round wire', p: { shape: 'triangle' } },
    { name: 'Ribbon struck face-on: nearly harmonic', p: { shape: 'ribbon', aspect: 12 } },
    { name: 'Ribbon, twisted by an off-centre strike', p: { shape: 'ribbon', aspect: 12, offset: 0.8 } },
    { name: 'Ribbon, rolled 30° (both bending axes)', p: { shape: 'ribbon', aspect: 12, roll: 30 } },
    { name: 'Ribbon, edge-on (hard axis)', p: { shape: 'ribbon', aspect: 12, roll: 90 } },
    { name: 'Thin ribbon, 40 : 1: beats with its own twist', p: { shape: 'ribbon', aspect: 40, offset: 0.6 } },
    { name: 'Tapered ribbon, struck off-centre', p: { shape: 'ribbon', aspect: 12, taper: 0.9, offset: 0.4 } },
    // low-density materials get thicker so the tension (and loudness) is piano-like
    { name: 'Carbon-fibre ribbon (soft in shear)', p: { material: 'carbon', shape: 'ribbon', aspect: 12, offset: 0.6, gauge: 2.2 } },
    { name: 'Nylon harp: ribbons that ring on', p: { material: 'nylon', shape: 'ribbon', aspect: 10, gauge: 2, strikePos: 0.35, hardness: 0.35, hammerMass: 0.6, lossLow: 0.3, lossHigh: 0.3, damper: 4 } },
    { name: 'Chimes: ribbons struck on edge', p: { shape: 'ribbon', aspect: 30, roll: 90, hardness: 3, bridge: 0.4, lossHigh: 0.3, lossLow: 0.4, damper: 3, strikePos: 0.2 } },
    { name: 'Carbon ribbons: bending and twist that clash', p: { material: 'carbon', shape: 'ribbon', aspect: 25, roll: 25, offset: 1, torsionLoss: 0.3, hardness: 0.4, gauge: 1.8, gainT: 1.5, damper: 3, unisons: 1, bridge: 1.5 } },
  ]),
  ...under('Played another way', [
    { name: 'Una corda: two of the three strings struck', p: { unisons: 3, unaCorda: true } },
    { name: 'Dampers raised, una corda: a haze', p: { damper: 2, sympathy: 1, unaCorda: true, unisons: 3 } },
    { name: 'Worn dampers: every note trails away', p: { damper: 2, sympathy: 1, unisons: 3 } },
    { name: 'Hammer at the middle: odd partials only', p: { strikePos: 0.5 } },
    { name: 'Struck close to the end by a light hammer', p: { strikePos: 0.04, hardness: 3, hammerMass: 0.4 } },
  ]),
  ...under('Physics to hear', [
    { name: 'One string alone: still a decay in two stages', p: { unisons: 1, bridge: 3 } },
    { name: 'Two in perfect unison: the attack falls twice as fast', p: { bridge: 3, unisonDetune: 0 } },
    { name: 'Two strings 2 ¢ apart: falls, then hangs on', p: { bridge: 3, unisonDetune: 2 } },
    { name: 'One string beating with itself', p: { unisons: 1, roll: 45, polDetune: 5 } },
    { name: 'Thick, stiff wire (very inharmonic)', p: { gauge: 2.2 } },
    { name: 'Phantom partials: a bass that clangs', p: { longi: 4, hammerMass: 2.5 } },
    { name: 'Slack strings: the pitch falls after the blow', p: { material: 'carbon', lengthScale: 0.5, gauge: 1.2, hammerMass: 4, hardness: 2, strikePos: 0.4 } },
    { name: 'A twist about a fifth above the note', p: { shape: 'ribbon', aspect: 17.5, offset: 1, gainT: 1.5, torsionLoss: 0.5 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'The twist alone: its pitch is not the key’s', p: { shape: 'ribbon', offset: 1, gainV: 0, gainH: 0, gainT: 2, torsionLoss: 0.4 } },
    { name: 'Ribbons heard only by their twist', p: { shape: 'ribbon', aspect: 60, offset: 1, gainV: 0, gainH: 0, gainT: 2, torsionLoss: 0.4 } },
    { name: 'Halfway from a string to a bar', p: { material: 'carbon', lengthScale: 0.6, gauge: 2.5, kc: false } },
  ]),
];
