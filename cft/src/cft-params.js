// cft-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound. Every key is a ring of one unitary c = 1 conformal field theory,
// sized so that its lightest state's energy is the key's note; a strike heats it, and what is
// heard is its thermal spectrum, each line at its state's energy, as loud as the energy it holds.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';

// (written so that the plugins can write the same: tools/gen-native-params.mjs)
const seconds = (v) => `${v < 0.995 ? v.toFixed(2) : v.toFixed(1)} s`;
const quanta = (v) => `${v < 9.95 ? v.toFixed(1) : v.toFixed(0)} quanta`;
const onLine = (P) => P.theory === 'circle' || P.theory === 'orbifold';

export const GROUPS = [
  {
    title: 'The theory',
    params: [
      { id: 'theory', label: 'Theory', type: 'select', face: 'selector', perform: true, def: 'circle',
        options: [['circle', 'Circle (a compact boson)'], ['orbifold', 'Orbifold (the boson on a line segment)'], ['tetrahedral', 'Tetrahedral (SU(2)₁ / T)'], ['octahedral', 'Octahedral (SU(2)₁ / O)'], ['icosahedral', 'Icosahedral (SU(2)₁ / I)']],
        shortLabels: ['Circle', 'Orbifold', 'T', 'O', 'I'],
        hint: 'Which of the c = 1 theories the ring is made of: every unitary one there is. Circle: a free boson living on a circle of radius R, its states a lattice of momenta and windings, every one with its tower of oscillations. Orbifold: the same boson with X and −X made one point, so the circle folds into a segment: half its states stay, and new twisted states, pinned at the segment\'s two ends, join them. Tetrahedral, octahedral and icosahedral: the self-dual circle\'s SU(2) symmetry divided by the rotations of a regular solid, three theories with no radius to move, whose lightest states are rotor ladders of that solid\'s rotation axes. Applies to new notes.' },
      { id: 'radius', label: 'Radius', face: 'dial', perform: true, min: 0.125, max: 8, def: 1.618034, log: true, fmt: (v) => `${v.toFixed(3)} √α′`, showIf: onLine,
        hint: 'The circle\'s radius, in units of the self-dual radius √α′ (R = 1, where the boson has an SU(2) × SU(2) symmetry). The ring is sized so that its lightest state stays on the key\'s note. On the circle above R = 1 that state is a unit of momentum: the momentum states stay put at 1, 4, 9, 16 … × the note (a quantum rotor\'s ladder), the oscillations rise as 2R² × the note and the windings as R⁴ ×. Below 1 momentum and winding change places: R and 1/R are one theory (T-duality) and sound the same. A rational R² puts every line on a whole multiple of one pitch, a chord; an irrational one makes a bell. On the orbifold the twisted states (Δ = ⅛) are the lightest up to R = 2, and everything else moves against them; R = 1 there is the circle at R = 2 (where the two lines meet), √2 two Ising models, √3 the ℤ₄ parafermions, 2 the four-state Potts model. The mod wheel and a note\'s own slide move it.' },
    ],
  },
  {
    title: 'Heat',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys strike (a MIDI keyboard\'s velocity does the same): the strike leaves the energy of the hardest one times its square, as a mallet\'s kinetic energy goes.' },
      { id: 'energy', label: 'Strike energy (hardest)', perform: true, min: 0.5, max: 16, def: 6, log: true, fmt: quanta,
        hint: 'The energy the hardest strike leaves in the ring, in quanta of its lightest state (h × the key\'s note). The ring shares it out as heat: its temperature is the one whose mean energy that is. A quarter of a quantum: the lightest states hold most of it, and the key\'s own line is most of the sound, a plain note. More: heavier states join, each line as loud as the energy its states hold, and the note brightens; past about 8 quanta the key\'s own line is under 5 % of the sound and the note melts into the crowd of lines.' },
      { id: 'press', label: 'Heater (full press)', min: 0.5, max: 16, def: 6, log: true, fmt: quanta,
        hint: 'Pressing into a held key turns on a heater under its ring: it holds the energy a strike as hard as the press would leave, a full press this much, reached in 0.1 s. It never cools a ring that is hotter.' },
      { id: 'cooling', label: 'Cooling time', perform: true, min: 0.2, max: 20, def: 1.5, log: true, fmt: seconds,
        hint: 'How long the ring takes to give its heat away while its key is held: its energy falls as e^(−t/τ), and the ring stays in equilibrium as it cools. A heavy state\'s share falls faster than a light one\'s: as the ring gets cold a line\'s power goes as the energy to the power Δ/Δ_gap, so the overtones die first and the note ends on its lightest line alone.' },
      { id: 'damper', label: 'Damper (key up)', min: 0.02, max: 2, def: 0.15, log: true, fmt: seconds,
        hint: 'How fast the ring cools once its key comes up: the energy falls as e^(−t/τ) with this τ. The pedal keeps the dampers off.' },
      { id: 'rotation', label: 'Rotation (rim speed)', perform: true, min: -0.9, max: 0.9, def: 0, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of v`,
        hint: 'The ring turning, its rim at this fraction of the speed v of the waves on it (the theory\'s speed of light). Its heat then goes preferentially into states that spin with it, e^(−β(E − ΩJ)): the left movers are at temperature T/(1 − Ω) and the right movers at T/(1 + Ω), the imaginary part of the torus\'s τ₁. At the same energy the ring is colder, and lines whose states spin fast grow against the spinless ones near them; with the pickups apart, every spinning line reaches one pickup ahead of the other, which one set by the way it turns, the sign.' },
    ],
  },
  {
    title: 'Pickups',
    params: [
      { id: 'pickups', label: 'Pickups apart', min: 0, max: 180, def: 30, step: 1, fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'Two pickups listen to the ring, one for each ear, this far apart round it. A state of spin s (momentum s round the ring) reaches the second pickup turned by s·θ, a twisted torus (the real part of τ₁): spinless states sound in the middle, and spinning ones spread across the stereo field, more as they spin faster. 0°: both at one place, mono.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', perform: true, min: 0, max: 1, def: 0.25, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

// The special points of the catalog (Ginsparg, Applied conformal field theory, fig. 14), in
// radii where the self-dual point is R = 1 (his r × √2). The isolated theories have no radius:
// there the radius, the mod wheel and a slide change nothing.
export const PRESETS = [
  { name: 'Golden radius: a bell', p: {} },
  { name: 'Self-dual point: SU(2) × SU(2)', p: { radius: 1 } },
  { name: 'N = 2 superconformal point', p: { radius: 1.224745 } },
  { name: 'Dirac fermion', p: { radius: 1.414214 } },
  { name: 'Kosterlitz–Thouless point', p: { radius: 2 } },
  { name: 'Large radius: a quantum rotor', p: { radius: 6 } },
  { name: 'Ising²: two Ising models', p: { theory: 'orbifold', radius: 1.414214 } },
  { name: 'ℤ₄ parafermions', p: { theory: 'orbifold', radius: 1.732051 } },
  { name: 'Four-state Potts model', p: { theory: 'orbifold', radius: 2 } },
  { name: 'Tetrahedral: SU(2)₁ / T', p: { theory: 'tetrahedral' } },
  { name: 'Octahedral: SU(2)₁ / O', p: { theory: 'octahedral' } },
  { name: 'Icosahedral: SU(2)₁ / I', p: { theory: 'icosahedral' } },
  { name: 'White hot: the note melts', p: { radius: 1, energy: 16, cooling: 3 } },
];
