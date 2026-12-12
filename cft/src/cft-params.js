// cft-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound. Every key is a ring of one unitary c = 1 conformal field theory,
// sized so that its lightest state's energy is the key's note; a strike heats it, and what is
// heard is its thermal spectrum, each line at its state's energy, as loud as the energy it holds.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';

// (written so that the plugins can write the same: tools/gen-native-params.mjs)
const seconds = (v) => `${v < 0.995 ? v.toFixed(2) : v.toFixed(1)} s`;
const quanta = (v) => `${v < 9.95 ? v.toFixed(1) : v.toFixed(0)} quanta`;
const periods = (v) => `${v.toFixed(3)} periods`;
const onLine = (P) => P.theory === 'circle' || P.theory === 'orbifold';
// The unitary minimal models, the c < 1 theories, in the engine's order (cft-model.h): m = 3 … 30, at each
// its A series, then D (m ≥ 5), then E (E₆ at m = 11, 12; E₇ at 17, 18; E₈ at 29, 30). c = 1 − 6/m(m + 1).
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const cOf = (m) => { const n = m * (m + 1) - 6, d = m * (m + 1), g = gcd(n, d); return `${n / g}/${d / g}`; };
const E = { 11: 'E₆', 12: 'E₆', 17: 'E₇', 18: 'E₇', 29: 'E₈', 30: 'E₈' };
const NAMED = { A3: 'Ising', A4: 'Tricritical Ising', A5: 'Tetracritical Ising', D5: 'Three-state Potts', A6: 'Pentacritical Ising', D6: 'Tricritical three-state Potts' };
export const MINIMALS = [];
for (let m = 3; m <= 30; m++) {
  for (const series of ['A', 'D', 'E']) {
    if ((series === 'D' && m < 5) || (series === 'E' && !E[m])) continue;
    const id = `${series}${m}`, kind = series === 'E' ? E[m] : series;
    MINIMALS.push([id, NAMED[id] ? `${NAMED[id]} (m = ${m}, ${kind}): c = ${cOf(m)}` : `m = ${m}, ${kind}: c = ${cOf(m)}`]);
  }
}
const isMinimal = (P) => P.theory === 'minimal';
// what a strike does: the probe, or heat where the theory lacks it (no modulus on the minimal models; a quench
// only where a boundary state is built: the two lines and the minimal models' A series)
const struck = (P) => {
  if (P.probe === 'modulus' && isMinimal(P)) return 'heat';
  if (P.probe === 'quench' && !(onLine(P) || (isMinimal(P) && String(P.minimal).startsWith('A')))) return 'heat';
  return P.probe;
};
const probing = (P) => struck(P) !== 'heat' && struck(P) !== 'quench'; // a local operator
// a hot ring under a probe: T + T̄ in every theory, the modulus and the lightest operator on the circle
const heatable = (P) => struck(P) === 'energy' || (probing(P) && P.theory === 'circle');

export const GROUPS = [
  {
    title: 'The theory',
    params: [
      { id: 'theory', label: 'Theory', type: 'select', face: 'selector', perform: true, def: 'circle',
        options: [['circle', 'Circle (a compact boson)'], ['orbifold', 'Orbifold (the boson on a line segment)'], ['tetrahedral', 'Tetrahedral (SU(2)₁ / T)'], ['octahedral', 'Octahedral (SU(2)₁ / O)'], ['icosahedral', 'Icosahedral (SU(2)₁ / I)'], ['minimal', 'A minimal model (c < 1)']],
        shortLabels: ['Circle', 'Orbifold', 'T', 'O', 'I', 'c < 1'],
        hint: 'Which of the c = 1 theories the ring is made of: every unitary one there is. Circle: a free boson living on a circle of radius R, its states a lattice of momenta and windings, every one with its tower of oscillations. Orbifold: the same boson with X and −X made one point, so the circle folds into a segment: half its states stay, and new twisted states, pinned at the segment\'s two ends, join them. Tetrahedral, octahedral and icosahedral: the self-dual circle\'s SU(2) symmetry divided by the rotations of a regular solid, three theories with no radius to move, whose lightest states are rotor ladders of that solid\'s rotation axes. A minimal model: one of the theories with c < 1, chosen below. Applies to new notes (a ringing key struck again after it changed starts a new ring).' },
      { id: 'minimal', label: 'Minimal model', type: 'select', def: 'A3', options: MINIMALS, showIf: isMinimal,
        hint: 'Which minimal model: every unitary theory with c < 1 is one (Friedan, Qiu and Shenker), M(m + 1, m) with c = 1 − 6/m(m + 1), from the Ising model (m = 3, c = ½) up towards c = 1. Each is made of finitely many Virasoro representations, the Kac table\'s, h = ((m + 1)r − ms)² − 1 over 4m(m + 1), and comes in one of the ways Cappelli, Itzykson and Zuber found to pair them into a theory: A, every one paired with itself, at every m; D at every m ≥ 5 (at m = 5 the three-state Potts model); E₆, E₇ and E₈ at m = 11 and 12, 17 and 18, 29 and 30. Every Δ is a whole number over 4m(m + 1), so every line is a whole multiple of one pitch: a chord. In every A model the states (r, r) stand at (r² − 1)/3 × the note, 1, 8/3, 5, 8, 35/3 … (as far as r ≤ m − 1 goes), the lightest, (2, 2), with Δ = 3/2m(m + 1) on the note; the rest stand far above them, the further the larger m. No radius: the Radius and the mod wheel do nothing here.' },
      { id: 'radius', label: 'Radius', face: 'dial', perform: true, min: 0.125, max: 8, def: 1.618034, log: true, fmt: (v) => `${v.toFixed(3)} √α′`, showIf: onLine,
        hint: 'The circle\'s radius, in units of the self-dual radius √α′ (R = 1, where the boson has an SU(2) × SU(2) symmetry). The ring is sized so that its lightest state stays on the key\'s note. On the circle above R = 1 that state is a unit of momentum: the momentum states stay put at 1, 4, 9, 16 … × the note (a quantum rotor\'s ladder), the oscillations rise as 2R² × the note and the windings as R⁴ ×. Below 1 momentum and winding change places: R and 1/R are one theory (T-duality) and sound the same. A rational R² puts every line on a whole multiple of one pitch, a chord; an irrational one makes a bell. On the orbifold the twisted states (Δ = ⅛) are the lightest up to R = 2, and everything else moves against them; R = 1 there is the circle at R = 2 (where the two lines meet), √2 two Ising models, √3 the ℤ₄ parafermions, 2 the four-state Potts model. The mod wheel moves it too, every ring together, and a Seaboard RISE\'s XY pad. With Rational lock on, the ring\'s radius is the knob\'s drawn onto the rational theories near it (see there); this readout stays the knob\'s own.' },
      { id: 'lock', label: 'Rational lock', face: 'dial', min: 0, max: 128, def: 0, step: 2, fmt: (v) => (v ? `≤ ${v.toFixed(0)} primaries` : 'off'), showIf: onLine,
        hint: 'Makes the Radius dwell on the rational theories. On both lines the theory is rational exactly when R² is a fraction p/q (in lowest terms): then states with h̄ = 0 and h = pq extend its chiral algebra, and the circle has 2pq primaries. R = 1 (SU(2)₁) has 2, R² = 2 (the Dirac point) 4, R = 2 (the Kosterlitz–Thouless point) 8. With the lock at N, each R² = p/q with 2pq ≤ N holds a stretch of the Radius knob\'s travel, wider the fewer primaries, where the ring sits exactly on it; between two of them the radius moves steadily from one to the next, so the knob, the mod wheel and the XY pad never make it jump. Turning the lock up holds more of them, and each holds less of the travel. R and 1/R are held alike. The Moduli space view marks the rationals held and shows where the ring sits. Off: the radius is the knob\'s.' },
    ],
  },
  {
    title: 'Probe',
    params: [
      { id: 'probe', label: 'Probe', type: 'select', face: 'selector', perform: true, def: 'heat',
        options: [['heat', 'Heat: the strike warms the ring'], ['energy', 'Energy density T + T̄'], ['modulus', 'The modulus (the marginal operator)'], ['lightest', 'The lightest operator'], ['quench', 'Quench: let go from a boundary state']],
        shortLabels: ['Heat', 'T + T̄', 'Modulus', 'Lightest', 'Quench'],
        hint: 'What a strike does to the ring. Heat: it leaves energy, which the ring shares out in equilibrium, and you hear every state as loud as the heat it holds. The others are a local operator, struck into the ring at one point: you hear the states it makes, each line at an energy the ring takes from it (or, hot, gives to it), as loud as the energy that carries. Every c = 1 theory has these three; a minimal model has no modulus (nothing moves it), so there a Modulus strike heats the ring. T + T̄, the energy density: from a cold ring the Virasoro modes, lines at 2, 3, 4 … × the note (the note itself a missing fundamental), the same in every theory. The modulus, the operator that moves the radius (∂X∂̄X on the lines, Σ JᵃJ̄ᵃ on T, O, I): cold, the same lines with their spins spread. The lightest operator: its own family over the vacuum, its dimension Δ on the note and lines 1/Δ notes apart: odd harmonics at R = 1; on T, O and I, whose lightest operators are very light (Δ = 1/18, 1/32, 1/50), the next line is 19, 33 or 51 × the note, out of reach of all but the shortest probe, and the note is a plain sine. Quench: the ring is held in a boundary state, the same boundary condition all round it, and let go (Calabrese and Cardy\'s global quench): you hear the states that boundary state holds, only spinless ones (so the pickups hear it in the middle), each as loud as the energy it holds, the strike\'s energy setting how smoothed the state is as it sets heat\'s temperature. On the circle it is a brane at a point, which holds the momentum ladder, 1, 4, 9, 16 … × the note, each with paired oscillations 4R² × the note apart (above R = 1); on the orbifold a brane at one of its ends, which adds the twisted states at Δ = ⅛, ⅛ + 1, ⅛ + 2 …. On a minimal model of the A series it is Cardy\'s boundary state of the identity, which holds every one of its Virasoro representations j, at Δ = 2(h_j + N), weighed by S₀ⱼ. T, O, I and the D and E series have no boundary state here: a Quench strikes them with heat. Applies to new notes (a ringing key struck again after it changed starts a new ring).' },
      { id: 'ringTemp', label: 'Ring temperature', min: 0, max: 4, def: 0, step: 0.01, fmt: quanta, showIf: heatable,
        hint: 'How hot the ring is before the probe strikes it, kT in quanta of the note. 0: its vacuum. Warm, T + T̄ also reaches the note itself (2k⟨h⟩ joins c(k³ − k)/12, the theory\'s own heat in ⟨h⟩), and every line grows on its low side, where the ring gives back as well as takes; on the circle the modulus and the lightest operator hear the lattice of momenta in their lines, the lightest operator\'s at odd multiples of its own dimension. The orbifold\'s and T, O and I\'s modulus and lightest operator are computed on a cold ring. On a turning ring this is the kT of its hotter movers, those turning with it, so the ring\'s heat stays finite all the way to 100 %.' },
      { id: 'pulse', label: 'Probe time', min: 0.01, max: 0.2, def: 0.06, log: true, fmt: periods, showIf: probing,
        hint: 'How long the operator acts at a strike, a Gaussian pulse this wide, in periods of the key\'s note (each key\'s ring is sized to its note, so every key hears the same pulse): it reaches lines up to about 1/(2πτ) × the note, each weighed by e^(−(2πfτ)²) in power. Short: bright, many lines. Long: only the lowest.' },
    ],
  },
  {
    title: 'Strike and cooling',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys strike (a MIDI keyboard\'s velocity does the same): the strike leaves the energy of the hardest one times its square, as a mallet\'s kinetic energy goes.' },
      { id: 'energy', label: 'Strike energy (hardest)', perform: true, min: 0.5, max: 16, def: 6, log: true, fmt: quanta,
        hint: 'The energy the hardest strike leaves in the ring, in quanta of its lightest state (h × the key\'s note). The ring shares it out as heat: its temperature is the one whose mean energy that is. A quarter of a quantum: the lightest states hold most of it, and the key\'s own line is most of the sound, a plain note. More: heavier states join, each line as loud as the energy its states hold, and the note brightens; past about 8 quanta the key\'s own line is under 5 % of the sound and the note melts into the crowd of lines. Under an operator probe it is the energy the probe leaves, shared among its lines as their spectrum gives, so it sets the loudness and not the colour. Under a quench it sets the colour as heat does: the more energy, the less smoothed the boundary state and the higher its states reach.' },
      { id: 'press', label: 'Heater (full press)', min: 0.5, max: 16, def: 6, log: true, fmt: quanta,
        hint: 'Pressing into a held key turns on a heater under its ring: it holds the energy a strike as hard as the press would leave, a full press this much, reached in 0.1 s. It never cools a ring that is hotter. Under an operator probe it keeps striking: the lines hold at that energy, partly fresh, and so brighter than a strike left to cool. A quenched ring it holds as it holds a heated one.' },
      { id: 'cooling', label: 'Cooling time', perform: true, min: 0.2, max: 20, def: 1.5, log: true, fmt: seconds,
        hint: 'How long the ring takes to give its heat away while its key is held: its energy falls as e^(−t/τ), and the ring stays in equilibrium as it cools. A heavy state\'s share falls faster than a light one\'s: as the ring gets cold a line\'s power goes as the energy to the power Δ/Δ_gap, so the overtones die first and the note ends on its lightest line alone. A quenched ring cools the same way, staying the boundary state\'s as its energy falls. Under an operator probe each line\'s power falls as e^(−(f/f_note)·t/τ), at a rate in proportion to its frequency (a constant Q), so there too the overtones go first.' },
      { id: 'damper', label: 'Damper (key up)', min: 0.02, max: 2, def: 0.15, log: true, fmt: seconds,
        hint: 'How fast the ring cools once its key comes up: the energy falls as e^(−t/τ) with this τ. The pedal keeps the dampers off.' },
      { id: 'rotation', label: 'Rotation (rim speed)', perform: true, min: -1, max: 1, def: 0, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of v`,
        hint: 'The ring turning, its rim at this fraction of the speed v of the waves on it (the theory\'s speed of light). Its heat then goes preferentially into states that spin with it, e^(−β(E − ΩJ)): the left movers are at temperature T/(1 − Ω) and the right movers at T/(1 + Ω), the imaginary part of the torus\'s τ₁. At the same energy the ring is colder, and lines whose states spin fast grow against the spinless ones near them; with the pickups apart, every spinning line reaches one pickup ahead of the other, which one set by the way it turns, the sign. A note\'s own slide (MPE) turns its ring alone, adding up to 60 % of v to this at either end of the key (to 100 % in all): its lines keep their pitches, and its spinning ones swell and move across the stereo field. Toward 100 % (the ring stops a hair short of v, where β would be infinite) the movers turning against it freeze: only states with no part moving their way (h̄ = 0, or h = 0 turning the other way) keep any heat, chiral states of whole-number Δ, so the note itself fades unless its own state is one of them. A quenched ring\'s states have no spin, so it does nothing to them.' },
    ],
  },
  {
    title: 'Pickups',
    params: [
      { id: 'pickups', label: 'Pickups apart', min: 0, max: 180, def: 30, step: 1, fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'Two pickups listen to the ring, one for each ear, this far apart round it. A state of spin s (momentum s round the ring) reaches the second pickup turned by s·θ, a twisted torus (the real part of τ₁): spinless states sound in the middle, and spinning ones spread across the stereo field, more as they spin faster. 0°: both at one place, mono. A quench holds only spinless states, so it is mono whatever this is.' },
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
// there the radius and the mod wheel change nothing.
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
  // c < 1: the minimal models
  { name: 'Ising model: c = ½', p: { theory: 'minimal', minimal: 'A3' } },
  { name: 'Tricritical Ising model: c = 7/10', p: { theory: 'minimal', minimal: 'A4' } },
  { name: 'Three-state Potts model: c = 4/5', p: { theory: 'minimal', minimal: 'D5' } },
  { name: 'E₈ minimal model, m = 29: c = 144/145', p: { theory: 'minimal', minimal: 'E29' } },
  { name: 'White hot: the note melts', p: { radius: 1, energy: 16, cooling: 3 } },
  { name: 'Rational radii: the wheel walks the rational theories', p: { lock: 24, cooling: 6 } },
  // a local operator struck into the ring (the Probe group)
  { name: 'Energy density on the vacuum: a missing fundamental', p: { probe: 'energy', cooling: 2.5 } },
  { name: 'Energy density on a warm ring', p: { probe: 'energy', ringTemp: 1.5, cooling: 2.5 } },
  { name: 'The modulus on a warm circle: spins apart', p: { probe: 'modulus', ringTemp: 1.5, pickups: 90, cooling: 2.5 } },
  { name: 'Lightest operator at R = 1: odd harmonics', p: { probe: 'lightest', radius: 1, cooling: 2.5 } },
  { name: 'Twist field of Ising²', p: { probe: 'lightest', theory: 'orbifold', radius: 1.414214, pulse: 0.015, cooling: 2.5 } },
  { name: 'A hot rotor, probed by its lightest operator', p: { probe: 'lightest', radius: 3, ringTemp: 2, cooling: 2.5 } },
  // let go from a boundary state
  { name: 'Quench: a brane on the circle', p: { probe: 'quench', radius: 2, energy: 4 } },
  { name: 'Quench of the orbifold: twisted states join', p: { probe: 'quench', theory: 'orbifold', radius: 3, energy: 4 } },
  { name: 'Quench of the tricritical Ising model', p: { probe: 'quench', theory: 'minimal', minimal: 'A4', energy: 4 } },
];
