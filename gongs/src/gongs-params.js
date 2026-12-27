// gongs-params.js — the knobs. Every parameter has a physical meaning and a
// unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const sci = (v) => { const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return `${m.toFixed(1)}×10${String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`; };
const mpa = (v) => (v < 1 ? `${(v * 1000).toFixed(0)} kPa` : v < 1000 ? `${v.toPrecision(2)} MPa` : `${(v / 1000).toFixed(1)} GPa`);

export const GROUPS = [
  {
    title: 'Gong',
    params: [
      { id: 'material', label: 'Material', type: 'select', def: 'bronze', options: [['bronze', 'Bell bronze'], ['steel', 'Steel'], ['aluminium', 'Aluminium']],
        shortLabels: ['Bronze', 'Steel', 'Aluminium'],
        hint: 'Sets the wave speed (so the size for each pitch), the mass, and the thermoelastic loss. Steel is stiffer, so the same strike is less nonlinear.' },
      { id: 'thick', label: 'Thickness / radius h/a', min: 0.003, max: 0.03, def: 0.01, log: true, fmt: (v) => `${(v * 1000).toFixed(1)} ‰`,
        hint: 'Thinner gongs bend further, in thicknesses, for the same strike: the nonlinearity grows as (a/h)². Tam-tams are ~4 ‰. At the same key a thinner gong is also smaller, and thinner than about 10 ‰ its overtones die much sooner.' },
      { id: 'rise', label: 'Dome rise (curvature)', min: 0, max: 4, def: 0.4, step: 0.05, fmt: (v) => (v ? `${v.toFixed(2)} h` : 'flat'),
        hint: 'A shallow spherical cap, rising this many thicknesses at the rim. Flat plates stiffen when struck hard (pitch glides down); domes above ~0.7 h soften (pitch glides up).' },
      { id: 'bc', label: 'Rim', type: 'select', def: 'free', options: [['free', 'Free (hanging gong)'], ['clamped', 'Clamped (held, free to slide in its plane)']],
        hint: 'Free: the gong hangs on cords. Clamped: the rim cannot move or tilt, but, as in the free gong, it may slide in its own plane; so it is less nonlinear than a plate held fast in a frame, which would stretch about three times as much.' },
      { id: 'eta', label: 'Internal friction η', min: 1e-5, max: 1e-2, def: 1.5e-4, log: true, fmt: sci,
        hint: 'Material loss factor, the same at every frequency. Thermoelastic and radiation losses are added on top (the ⓘ beside the gong’s title lists each mode’s ring time).' },
      { id: 'thermal', label: 'Thermoelastic loss', min: 0, max: 2, def: 1, step: 0.05, fmt: (v) => `${v.toFixed(2)} ×`,
        hint: 'Heat flows from the compressed to the stretched face of the bending plate. It peaks near π²D/h² and so is strongest for thin plates: it is why the small, high gongs ring short.' },
      { id: 'radiation', label: 'Radiation loss', min: 0, max: 3, def: 1, step: 0.05, fmt: (v) => `${v.toFixed(2)} ×`,
        hint: 'Sound radiated by the plate is energy lost, more of it at high frequencies, so the shimmer dies before the hum. Air slips round a free rim, so a thin hanging gong loses little this way, and far less than one with its rim clamped.' },
      { id: 'asym', label: 'Asymmetry ε', min: 0, max: 3, def: 0.5, step: 0.01, fmt: (v) => `${v.toFixed(2)} %`,
        hint: 'No hammered gong is quite round. A little extra mass on one axis (ε of the mass) splits each asymmetric mode into a twin pair, ε/2 apart in pitch: struck off the axis, both ring and beat, the nodal lines wander, and the sound shimmers. 0 is a perfectly round gong.' },
    ],
  },
  {
    title: 'Mallet and hand',
    params: [
      { id: 'hardness', label: 'Head stiffness', min: 0.1, max: 3000, def: 4, log: true, fmt: mpa,
        hint: 'Young’s modulus of the mallet head: soft yarn ~0.3 MPa, felt ~2 MPa, rubber ~10 MPa, plastic or wood ~2 GPa. Harder heads touch for less time and reach higher modes directly.' },
      { id: 'mass', label: 'Mallet mass', min: 0.01, max: 0.3, def: 0.06, log: true, fmt: (v) => `${(v * 100).toFixed(1)} % of the gong`,
        hint: 'A heavier mallet is louder, up to about a tenth of the gong’s mass. Beyond that it gains nothing, and a soft one stays on so long that it muffles its own blow.' },
      { id: 'strike', label: 'Strike point', perform: true, min: 0, max: 0.95, def: 0.1, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the radius`,
        hint: 'At the centre only the axisymmetric modes ring (one clear tone); towards the rim the asymmetric modes, the lower (2,0) among them, join in.' },
      { id: 'strikeAngle', label: 'Strike angle', min: 0, max: 90, def: 20, step: 0.5, fmt: (v) => `${v.toFixed(1)}°`,
        showIf: (P) => P.strike > 0, hint: 'Where round the gong the mallet lands, from the asymmetry’s heavy axis. On the axis only one twin of each pair rings; between the axes both do, and beat.' },
      { id: 'speed', label: 'Strike speed at full velocity', min: 0.5, max: 12, def: 9, log: true, fmt: (v) => `${v.toFixed(1)} m/s`,
        hint: 'Impact speed for velocity 1 (it goes as velocity²). The deflection in thicknesses, and so the nonlinearity, scales with it.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.6, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys strike (a MIDI keyboard’s velocity does the same): the mallet’s speed goes as its square, up to Strike speed at full velocity. Struck harder, the plate bends by more of its thickness and has to stretch: energy cascades into higher modes and the pitch slides, so a hard strike is brighter as well as louder.' },
      { id: 'release', label: 'Hand damping on release', min: 0.1, max: 30, def: 2.5, log: true, fmt: (v) => `T₆₀ ${v.toFixed(1)} s`,
        hint: 'A hand on the gong when the key is let go (Space or the pedal holds it off).' },
    ],
  },
  {
    title: 'Listening',
    params: [
      { id: 'listen', label: 'Microphone distance', min: 0, max: 1, def: 0.6, step: 0.01, fmt: (v) => (v < 0.1 ? 'touching (plate motion)' : v > 0.9 ? 'room (radiated power)' : `${(100 * v).toFixed(0)} % of the way out`),
        hint: 'Close up you hear the plate’s motion, ruled by its strike tone. Out in the room you hear what it radiates, and a gong smaller than the wavelength radiates its low modes poorly: the high modes, and the crash, come forward.' },
    ],
  },
  {
    title: 'Accuracy',
    params: [
      { id: 'nlvoices', label: 'Nonlinear voices', min: 1, max: 16, def: 4, step: 1, fmt: (v) => `${v.toFixed(0)} at once`,
        hint: 'How many gongs may run their (costly) nonlinear coupling at once; beyond that the least nonlinear one rings on linearly. Lower it if a tablet crackles, raise it on a fast computer.' },
      { id: 'terms', label: 'Coupling terms', min: 200, max: 2000, def: 300, step: 50, log: true, fmt: (v) => `${v.toFixed(0)}`,
        hint: 'How many of the round gong’s strongest von Kármán coupling terms are kept (each brings its twins’ terms). More is more accurate turbulence, and more CPU.' },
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

// The keyboard's tam-tams are toys (20 cm across and 0.4 mm thick at C2), and metal so thin loses its
// motion as heat, as 1/h²; Thermoelastic loss takes them to what a real one, about 1 mm thick, loses.
export const PRESETS = [
  ...under('Gongs and tam-tams', [
    { name: 'Bronze gong: bell when soft, crash when hard', p: {} },
    { name: 'Tam-tam: thin, a big soft beater, off centre', p: { thick: 0.004, mass: 0.15, hardness: 1, strike: 0.3, speed: 4, thermal: 0.1 } },
    { name: 'A very thin tam-tam, struck on its centre', p: { thick: 0.003, rise: 0.2, strike: 0.03, mass: 0.25, hardness: 0.4, speed: 3, thermal: 0.05 } },
    { name: 'A 60 cm gong, dished 5 mm: a deep hum', p: { thick: 0.0067, rise: 2.5, strike: 0.05, mass: 0.2, hardness: 0.4, speed: 7 } },
    { name: 'Wind gong: thin and flat, struck near the rim', p: { thick: 0.004, rise: 0, strike: 0.8, hardness: 2, speed: 4 } },
    { name: 'Dinner gong: a round, mellow note', p: { thick: 0.015, hardness: 2, mass: 0.3, strike: 0.2, speed: 12, asym: 1.2 } },
    { name: 'A low gong that sways: two tones, one slow beat', p: { asym: 0.4, strike: 0.6, strikeAngle: 22, hardness: 0.5, mass: 0.3, speed: 8, eta: 3e-5, thick: 0.02, listen: 0.2, release: 15 } },
    { name: 'Ear close to a tam-tam: the hum under the crash', p: { thick: 0.003, rise: 0.2, listen: 0, strike: 0.6, hardness: 30, mass: 0.02, speed: 6, thermal: 0.05 } },
  ]),
  ...under('Opera gongs', [
    { name: 'Small opera gong: the pitch slides up', p: { thick: 0.014, rise: 1.4, strike: 0, speed: 10, mass: 0.1, hardness: 3, asym: 0.2 } },
    { name: 'Large opera gong: the pitch slides down', p: { thick: 0.013, rise: 0, strike: 0.03, speed: 10, mass: 0.15 } },
    { name: 'Dome of 0.95 h: struck hard, the pitch stays', p: { rise: 0.95, strike: 0, speed: 5.5 } },
  ]),
  ...under('Small gongs and plates', [
    { name: 'Steel gong from Sarawak: a hard, clear ring', p: { thick: 0.0145, rise: 2, material: 'steel', hardness: 20, strike: 0.05, mass: 0.25, speed: 12, asym: 1 } },
    { name: 'Kkwaenggwari: a wooden beater, a quick hand', p: { thick: 0.011, rise: 0.3, hardness: 2000, strike: 0.25, mass: 0.08, speed: 8, release: 0.1 } },
    { name: 'Gangsa with a stick: bright, then stopped', p: { thick: 0.02, rise: 0, hardness: 1000, strike: 0.5, mass: 0.04, speed: 7, release: 0.3, asym: 1.5 } },
    { name: 'Gangsa with the palms: a soft drum', p: { thick: 0.02, rise: 0, hardness: 0.1, strike: 0.4, mass: 0.3, speed: 12, release: 0.15, asym: 1.5 } },
    { name: 'Gold pan: a flat steel bottom, held at its rim', p: { thick: 0.0046, rise: 0, material: 'steel', bc: 'clamped', strike: 0.3, hardness: 5, mass: 0.08, speed: 5 } },
    { name: 'Anvil: thick steel held in a frame', p: { material: 'steel', thick: 0.03, bc: 'clamped', hardness: 3000, mass: 0.04, strike: 0.4, release: 0.3, listen: 0.2, speed: 12 } },
    { name: 'Thick plate, hard tip: a ringing chime', p: { thick: 0.03, hardness: 3000, mass: 0.02, strike: 0.9, speed: 5, thermal: 0, rise: 0, asym: 0.2 } },
  ]),
  ...under('Voices to play', [
    { name: 'Soft gong vibraphone: pure and in tune', p: { material: 'aluminium', thick: 0.025, hardness: 3, mass: 0.05, strike: 0, speed: 12, asym: 0, release: 0.5 } },
    { name: 'Talking gong: a slow climb of an octave', p: { rise: 4, strike: 0, speed: 12, thick: 0.008, mass: 0.15, release: 0.3 } },
    { name: 'Falling tom: a thin plate that dives an octave', p: { rise: 0, eta: 0.006, hardness: 3, strike: 0, speed: 12, thick: 0.006, listen: 0, release: 0.5, mass: 0.1 } },
    { name: 'Choked stabs: hit, crash, silence', p: { release: 0.1, hardness: 30, speed: 10, thick: 0.007, strike: 0.4 } },
    { name: 'Thunder sheet: thin steel, a big soft beater', p: { material: 'steel', thick: 0.0055, rise: 0, hardness: 0.6, mass: 0.3, strike: 0.85, speed: 4, release: 10 } },
    { name: 'Ice: domed aluminium and a plastic mallet', p: { material: 'aluminium', thick: 0.012, rise: 3.5, hardness: 1500, mass: 0.02, strike: 0.3, listen: 1, speed: 6 } },
  ]),
  ...under('Built another way', [
    { name: 'Thick bronze: stays linear, like a bell plate', p: { thick: 0.03, hardness: 20 } },
    { name: 'Steel sheet struck near the rim', p: { material: 'steel', thick: 0.005, strike: 0.75, hardness: 300 } },
    { name: 'Clamped rim: a bronze plate held all round', p: { bc: 'clamped', strike: 0.2 } },
    { name: 'Aluminium gong: light, and quick to die', p: { material: 'aluminium' } },
    { name: 'A bronze drumhead, its rim clamped', p: { bc: 'clamped', thick: 0.004, rise: 0, speed: 5, hardness: 3, mass: 0.15, strike: 0.4 } },
  ]),
  ...under('Played another way', [
    { name: 'A hand on the gong: choked on release', p: { release: 0.12 } },
    { name: 'A knitting needle on the edge of a tam-tam', p: { thick: 0.004, hardness: 3000, mass: 0.01, strike: 0.95, listen: 0.3, speed: 7, thermal: 0.1 } },
    { name: 'Only the hum: a soft beater on the rim', p: { strike: 0.95, hardness: 0.3, speed: 6, listen: 0, rise: 2 } },
    { name: 'A deep dome: rings clear, then shatters', p: { rise: 3, thick: 0.006, speed: 8, strike: 0.05 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Struck dead centre: one clear tone', p: { strike: 0 } },
    { name: 'Perfectly round: no shimmer', p: { asym: 0 } },
    { name: 'Lopsided by 3 %: every note beats', p: { asym: 3, strikeAngle: 45, strike: 0.5, speed: 5, listen: 0.4 } },
    { name: 'A lopsided gong: the note flutters', p: { asym: 3, strike: 0.65, strikeAngle: 22, hardness: 1, speed: 7, mass: 0.15, thick: 0.015, listen: 0.3, eta: 5e-5 } },
    { name: 'Struck on its own node: the strike tone vanishes', p: { strike: 0.68, speed: 3, rise: 0, asym: 0.2, listen: 0.3 } },
    { name: 'Dome of 0.8 h: the note wakes an octave below', p: { rise: 0.8, strike: 0.05, listen: 0, asym: 0, hardness: 2, mass: 0.1 } },
    { name: 'As lossy as wood: a thud with a pitch', p: { eta: 0.01, thick: 0.02, hardness: 30, speed: 12 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'A gong with nothing to lose: it hardly fades', p: { eta: 1e-5, thermal: 0, radiation: 0, thick: 0.02, hardness: 8, speed: 6, release: 30, asym: 0.3 } },
    { name: 'A gong that loses nothing: the energy wanders', p: { radiation: 0, thermal: 0, eta: 1e-5, listen: 0, speed: 7 } },
  ]),
];
