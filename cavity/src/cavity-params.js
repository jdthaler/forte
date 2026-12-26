// cavity-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound. The cavities are scaled to sound: a key's accelerating mode is its
// note, and every key's cavity stands for a 1.3 GHz TESLA cavity, so its losses, couplers and the
// niobium's surface resistance are that cavity's.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (d) => (v) => `${(v * 100).toFixed(d)} %`;
const sec = (v) => (v < 1 ? `${(v * 1000).toFixed(0)} ms` : `${v.toFixed(v < 10 ? 2 : 1)} s`);
const sci = (v) => {
  let e = Math.floor(Math.log10(v)), m = (v / 10 ** e).toFixed(1);
  if (m === '10.0') { e++; m = '1.0'; } // 9.97×10⁸ reads 1.0×10⁹
  return `${m}×10${String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`;
};

export const GROUPS = [
  {
    title: 'Beam',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'The bunch charge the computer keys send through the cavity (a MIDI keyboard’s velocity does the same). The field it leaves grows with the charge.' },
      { id: 'bunch', label: 'Bunch length', min: 0.005, max: 0.3, def: 0.06, log: true, fmt: pct(1),
        hint: 'The bunch’s rms length as a share of an RF period. A Gaussian bunch reaches mode f with exp(−(2π f σ)²/2): short bunches ring the higher-order modes, the bell’s upper partials; long ones only the accelerating mode.' },
      { id: 'offset', label: 'Beam offset', perform: true, min: 0, max: 0.39, def: 0.15, step: 0.005, fmt: pct(1),
        hint: 'How far off the axis the bunch passes, as a share of the cell’s radius; it must fit through the irises between the cells, which end at 39 % (TESLA’s 35 mm). On the axis it rings only the monopole modes; off it, the dipole modes (TM110, TM111, TM120) too, which deflect the beam in a real linac. The mod wheel moves it.' },
      { id: 'beta', label: 'Particle speed (β = v/c)', min: 0.3, max: 1, def: 1, step: 0.005, fmt: (v) => `β = ${v.toFixed(3)}`,
        hint: 'The bunch’s speed. Matched to the cells’ design speed, it crosses each cell in half a period of the accelerating mode and rings it alone; slower or faster, it falls out of step and keeps time with other modes of the passband: two or three neighbours ring together and beat.' },
      { id: 'current', label: 'Beam current (held keys)', face: 'dial', perform: true, min: 0, max: 1, def: 0, step: 0.01, fmt: pct(0),
        hint: 'While a key is held, a train of bunches follows the first. One that arrives in step with a mode builds it up (beam loading) until the losses take as much as the beam gives. Key pressure adds to it. 0: one bunch, a struck bell.' },
      { id: 'spacing', label: 'Bunch spacing', min: 0.5, max: 16, def: 4, step: 0.5, fmt: (v) => `${+v.toFixed(1)} RF period${v === 1 ? '' : 's'}`,
        hint: 'The train’s bunches come every this many periods of the accelerating mode. At a whole number each arrives in step and builds the note up, and the train’s harmonics pull the other modes onto them. At a half (0.5, 1.5…) every second bunch takes back what the one before it left, and the note gains nothing.' },
    ],
  },
  {
    title: 'Cavity',
    params: [
      { id: 'cells', label: 'Cells', min: 1, max: 12, def: 9, step: 1, fmt: (v) => `${v.toFixed(0)} cells`,
        hint: 'How many cells are coupled in a row. N cells make N modes in each passband: TESLA’s cavity has nine. One cell is a single pillbox.' },
      { id: 'coupling', label: 'Cell-to-cell coupling', min: 0.002, max: 0.06, def: 0.0187, log: true, fmt: pct(2),
        hint: 'How strongly neighbouring cells couple through their irises: the passband’s width. The modes below the accelerating one spread down by about this share, and beat with it. TESLA’s is 1.87 %.' },
      { id: 'betag', label: 'Cell design speed (β_g)', min: 0.3, max: 1, def: 1, step: 0.005, fmt: (v) => `β_g = ${v.toFixed(3)}`,
        hint: 'The speed the cells are built for: a cell is β_g λ/2 long. Shorter cells (for slow protons) push the modes with a longitudinal node (TM011, TM012) up, away from the others.' },
      { id: 'lorentz', label: 'Lorentz-force detuning', min: 0, max: 60, def: 2, step: 0.1, fmt: (v) => `${v.toFixed(1)} ¢`,
        hint: 'The field’s radiation pressure squeezes the cells in at the equator and out at the irises, lowering every frequency in proportion to the stored energy: by this many cents at the field a full-velocity bunch leaves. A hard strike starts in tune, sags as the walls give way, then climbs back as it rings down.' },
      { id: 'mech', label: 'Mechanical resonance', min: 1, max: 80, def: 12, log: true, fmt: (v) => `${v.toFixed(1)} Hz`,
        hint: 'The cavity walls’ lowest mechanical mode, which the detuning follows: a strike rings it, so the pitch wobbles at this rate as it rises.' },
    ],
  },
  {
    title: 'Couplers',
    params: [
      { id: 'qext', label: 'Input coupler (Q_ext)', face: 'dial', min: 1e7, max: 1e11, def: 1e9, log: true, fmt: (v) => `Q = ${sci(v)}`,
        hint: 'How strongly the power coupler on the first cell draws energy out: the accelerating mode’s external Q. It sets the ring time: about 5 s for C4 at 10⁹, at a constant Q, so low keys ring longer. It couples to each mode by its field in the end cell, so modes with little field there ring on.' },
      { id: 'qhom', label: 'HOM couplers (Q_ext)', min: 1e6, max: 1e11, def: 2e8, log: true, fmt: (v) => `Q = ${sci(v)}`,
        hint: 'The higher-order-mode couplers at both ends, which notch out the accelerating passband and damp the rest: the bell’s upper partials. A mode with little field in the end cells is trapped and rings on.' },
      { id: 'release', label: 'Coupler on release (Q_ext)', min: 1e6, max: 1e9, def: 3e7, log: true, fmt: (v) => `Q = ${sci(v)}`,
        hint: 'Letting go of a key pushes the coupler’s antenna in, so the cavity rings out at this Q (about 0.15 s for C4 at 3×10⁷). The pedal (Space) keeps the antenna back.' },
      { id: 'probe', label: 'Probes', face: 'selector', shortLabels: ['Both', 'Far end'], type: 'select', def: 'ends',
        options: [['ends', 'Both ends'], ['far', 'Far end']],
        hint: 'Both ends: a field probe in each end cell, on the two channels, so modes even and odd about the middle sit apart. Far end: the transmitted-power probe alone, on both.' },
    ],
  },
  {
    title: 'Cryostat',
    params: [
      { id: 'temp', label: 'Helium bath', min: 1.6, max: 12, def: 2, step: 0.05, fmt: (v) => `${v.toFixed(2)} K`,
        hint: 'The niobium’s temperature. Its surface resistance (BCS) grows as exp(−Δ/kT), and faster still as the gap Δ closes: at 2 K the walls hardly lose anything, at 4.2 K they shorten the ring, at 7 K a note is a short knock, and from about 9 K, just under niobium’s critical 9.25 K, the cavity only clicks.' },
      { id: 'quench', label: 'Quench field', min: 0.5, max: 6, def: 3, step: 0.01, fmt: (v) => `${v.toFixed(2)} × a bunch’s`,
        hint: 'The field at which a cell’s surface goes normal (a quench), in units of the field one full-velocity bunch leaves. A beam that builds a mode past it collapses the field, and the cavity stays dead until the helium has cooled it.' },
      { id: 'recovery', label: 'Recovery after a quench', min: 0.05, max: 5, def: 0.8, log: true, fmt: sec,
        hint: 'How long a quenched cavity stays normal-conducting before the helium has it superconducting again.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Real cavities', [
    { name: 'TESLA nine-cell at 2 K', p: {} },
    { name: 'CEBAF’s five cells: every third wave filled', p: { cells: 5, coupling: 0.0309, current: 0.7, spacing: 3, bunch: 0.03, offset: 0.1 } },
    { name: 'Cornell’s eleven cells, 1975: a jangling bell', p: { cells: 11, coupling: 0.047, offset: 0.25, bunch: 0.02, qhom: 3e9 } },
    { name: 'Four cells at 4.5 K, as in LEP: a short bell', p: { cells: 4, temp: 4.5, bunch: 0.012, offset: 0.05, qhom: 1e9 } },
    { name: 'LEP2’s cavity: the walls shake the note', p: { cells: 4, lorentz: 60, mech: 3, current: 0.7, spacing: 1, probe: 'far' } },
    { name: 'KEKB’s one-cell cavity: a tick', p: { cells: 1, qhom: 1000000, qext: 2e7, release: 1e7, bunch: 0.01, offset: 0.3 } },
    { name: 'Protons too slow: Oak Ridge’s first cells', p: { cells: 6, betag: 0.61, beta: 0.55, coupling: 0.0153, bunch: 0.03, probe: 'far' } },
    { name: 'Oak Ridge’s proton cavity, in step (β = 0.61)', p: { cells: 6, betag: 0.61, beta: 0.61, coupling: 0.0153, bunch: 0.03, probe: 'far', current: 0.2, spacing: 2 } },
    { name: 'Dark SRF, Q = 3×10¹⁰: rings on after the key', p: { cells: 1, qext: 1e11, qhom: 1e11, temp: 1.6, release: 3e8, bunch: 0.04, offset: 0 } },
    { name: 'An energy-recovery linac: the train adds nothing', p: { cells: 7, coupling: 0.022, current: 0.3, spacing: 0.5, qhom: 1000000, quench: 6 } },
  ]),
  ...under('Voices to play', [
    { name: 'Paired bells: two cells that beat', p: { cells: 2, coupling: 0.045, beta: 0.72, offset: 0, qext: 3e9, release: 2e8, bunch: 0.05, probe: 'far' } },
    { name: 'Toy celesta: one short cell, a short bunch', p: { cells: 1, beta: 0.4, betag: 0.4, bunch: 0.01, offset: 0.35, qext: 6e8, qhom: 4e8, release: 1e8 } },
    { name: 'Dry mallet: an overcoupled pillbox', p: { cells: 1, qext: 1.2e8, qhom: 2000000, bunch: 0.04, offset: 0.2, lorentz: 0, release: 1e8 } },
    { name: 'Open strings: nothing is damped on release', p: { release: 1e9, bunch: 0.05, qhom: 3e7, cells: 5 } },
    { name: 'A gong of trapped modes', p: { cells: 12, beta: 0.55, qhom: 1e11, qext: 3e9, bunch: 0.015, offset: 0.39, coupling: 0.03, release: 3e8 } },
    { name: 'Damp drum: niobium at 5.8 K', p: { temp: 5.8, cells: 2, bunch: 0.08, offset: 0.1, lorentz: 60, mech: 25 } },
    { name: 'Beam loading in step: a note swells and holds', p: { current: 0.6, spacing: 1, qext: 4e8, quench: 6, lorentz: 0, offset: 0, bunch: 0.12 } },
    { name: 'Stutter: it quenches and climbs back', p: { current: 1, spacing: 2, quench: 1.1, recovery: 0.05, bunch: 0.05, lorentz: 0, release: 1e7 } },
  ]),
  ...under('Built another way', [
    { name: 'A single pillbox cell', p: { cells: 1 } },
    { name: 'Strong coupling, out of step: a semitone cluster', p: { cells: 10, coupling: 0.06, beta: 0.78, offset: 0, qhom: 5000000, qext: 3e9 } },
    { name: 'Twelve cells, wide open and out of step: a cloud', p: { cells: 12, coupling: 0.06, beta: 0.75, qhom: 1e10, offset: 0.39, bunch: 0.02 } },
    { name: 'Two cells: the field swaps from ear to ear', p: { cells: 2, coupling: 0.02, beta: 0.667, offset: 0, bunch: 0.1 } },
    { name: 'No HOM couplers: a bright bell', p: { qhom: 1e11, offset: 0.35, bunch: 0.02 } },
  ]),
  ...under('The beam', [
    { name: 'Out of step: the passband beats', p: { beta: 0.8, offset: 0.05 } },
    { name: 'Long bunches: only the lowest modes', p: { bunch: 0.25 } },
    { name: 'Far off the axis: the dipole band rings', p: { offset: 0.39, qhom: 3e9 } },
    { name: 'At half the speed of light the note vanishes', p: { beta: 0.5, qhom: 1e11, bunch: 0.02, offset: 0.3 } },
    { name: 'At a third of the speed of light it comes back', p: { beta: 0.3333, qhom: 1e11, bunch: 0.02, offset: 0.3 } },
    { name: 'A bunch every third period: undertones', p: { current: 1, spacing: 3, qext: 3e7, qhom: 1e7, quench: 6, lorentz: 0, bunch: 0.02 } },
  ]),
  ...under('The walls: heat, force and quench', [
    { name: 'Warm: liquid helium at 4.2 K', p: { temp: 4.2 } },
    { name: 'Niobium at 6.3 K: a wooden bar', p: { temp: 6.3, offset: 0.35, bunch: 0.02 } },
    { name: 'Soft walls: each strike sags and climbs back', p: { lorentz: 60, mech: 1.5, bunch: 0.1, offset: 0, cells: 3, release: 2e8 } },
    { name: 'Soft walls: a gong whose pitch climbs', p: { cells: 7, lorentz: 60, mech: 2.5, offset: 0.39, bunch: 0.025, qhom: 2e9, coupling: 0.03 } },
    { name: 'Beam loading to a quench', p: { current: 1, quench: 1.2, lorentz: 0.5, recovery: 0.6 } },
    { name: 'On the edge of a quench: a stutter', p: { current: 1, spacing: 1, quench: 0.5, recovery: 0.08, lorentz: 0.5 } },
    { name: 'Beam against walls: the note shakes itself', p: { current: 0.7, spacing: 1, quench: 6, lorentz: 25, mech: 5 } },
  ]),
];
