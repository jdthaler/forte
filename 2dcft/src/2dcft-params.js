// 2dcft-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound. Every key is a ring of one unitary c = 1 conformal field theory,
// sized so that its lightest state's energy is the key's note; a strike heats it, and what is
// heard is its thermal spectrum, each line at its state's energy, as loud as the energy it holds.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';

// (written so that the plugins can write the same: tools/gen-native-params.mjs)
const seconds = (v) => `${v < 0.995 ? v.toFixed(2) : v.toFixed(1)} s`;
const quanta = (v) => `${v < 9.95 ? v.toFixed(1) : v.toFixed(0)} quanta`;
const periods = (v) => `${v.toFixed(3)} periods`;
// ---- The tree of the settings ----
// A setting means something only on some theories, so the settings form a tree: the menus choose, each among what the
// menus before it leave, and the sliders move within what they chose. Whether a control shows, and what a menu offers,
// goes by the menus alone, never by where a slider stands; what is not shown does nothing (the engine keeps the same
// tree: 2dcft-tree.h); so no slider, wherever it goes, can make another setting stop applying, and moving
// one moves the sound without a jump (test/2dcft-tests.mjs walks every branch). The menus, in order: the Mode; the
// Family, and the menu under it; Criticality; Shape; the Probe and its operator, or its boundary state; Channel; an
// end's kind and place.
// branchOf(P): which theory it is as far as that goes. The circle and the orbifold (each on its own Radius), the minimal
// models, T, O and I (isolated), the circle gauged part of the way (gauged), the two free fermions (ising, dirac), the
// generic theory, and series: every family that runs across c = 1 or past it, whose members have only what all have
// (none of what the orbifold or a minimal model it meets on the way has of its own).
export const branchOf = (P) => {
  switch (P.theory) {
    case 'minimal': case 'allBelow': return 'minimal';
    case 'allOne': return P.one === 'circle' || P.one === 'orbifold' ? P.one : 'isolated';
    case 'fermions': return P.fermion === 'dirac' ? 'dirac' : 'ising';
    case 'circle': case 'orbifold': case 'isolated': case 'gauged': case 'generic': return P.theory;
    default: return 'series';
  }
};
const isOne = (P, ...branches) => branches.includes(branchOf(P));
// whether it has a Radius to move
const onLine = (P) => isOne(P, 'circle', 'orbifold', 'gauged');
// The Rational lock, as the engine's (2dcft-model.h RationalLock): the R² = p/q the Radius slider K holds the ring on
// with the lock at N, or null when it is off. The rationals with 2pq ≤ N in reach, in increasing order; each holds
// the slider's travel out to where it meets the next, the gap between them shared in proportion to 1/pq.
const R_LO = 0.125, R_HI = 8;
let lockList = { N: -1, list: [] };
const rationalsHeld = (N) => {
  if (lockList.N === N) return lockList.list;
  const list = [], uLo = 2 * Math.log(R_LO), uHi = 2 * Math.log(R_HI);
  for (let a = 1; 2 * a <= N; a++) for (let b = 1; 2 * a * b <= N; b++) {
    const u = Math.log(a / b);
    if (gcd(a, b) === 1 && u >= uLo - 1e-12 && u <= uHi + 1e-12) list.push({ p: a, q: b, u });
  }
  list.sort((x, y) => x.u - y.u);
  return (lockList = { N, list }).list;
};
export const lockedRational = (K, N) => {
  const list = N > 0 ? rationalsHeld(Math.min(128, Math.round(N))) : [];
  if (!list.length) return null;
  const u = Math.min(2 * Math.log(R_HI), Math.max(2 * Math.log(R_LO), 2 * Math.log(K)));
  for (let i = 0; i + 1 < list.length; i++) {
    const a = list[i].p * list[i].q, b = list[i + 1].p * list[i + 1].q;
    if (u < list[i].u + ((list[i + 1].u - list[i].u) * b) / (a + b)) return list[i];
  }
  return list[list.length - 1];
};
// Rational lock's choices: the most primaries of the theories it holds the Radius to (0: off, any radius)
const LOCKS = [['off', 'Off: any radius'], ...[4, 8, 12, 16, 24, 32, 48, 64, 96, 128].map((n) => [`n${n}`, `Rational, up to ${n} primaries`])];
export const lockOf = (P) => (P.lock && P.lock !== 'off' ? +P.lock.slice(1) : 0);
const fraction = ({ p, q }) => (q === 1 ? `${p}` : `${p}/${q}`);
// The unitary minimal models, the c < 1 theories, in the engine's order (2dcft-model.h): m = 3 … 30, at each
// its A series, then D (m ≥ 5), then E (E₆ at m = 11, 12; E₇ at 17, 18; E₈ at 29, 30). c = 1 − 6/m(m + 1).
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const cOf = (m) => { const n = m * (m + 1) - 6, d = m * (m + 1), g = gcd(n, d); return `${n / g}/${d / g}`; };
const E = { 11: 'E₆', 12: 'E₆', 17: 'E₇', 18: 'E₇', 29: 'E₈', 30: 'E₈' };
const NAMED = { A3: 'Ising', A4: 'Tricritical Ising', A5: 'Tetracritical Ising', D5: 'Three-state Potts', A6: 'Pentacritical Ising', D6: 'Tricritical three-state Potts' };
export const MINIMALS = [];
// and the Ising model times each (IA3 …), c = ½ + c_m, for the views' names
export const ISINGS = [];
for (let m = 3; m <= 30; m++) {
  for (const series of ['A', 'D', 'E']) {
    if ((series === 'D' && m < 5) || (series === 'E' && !E[m])) continue;
    const id = `${series}${m}`, kind = series === 'E' ? E[m] : series, what = NAMED[id] ? `${NAMED[id]} (m = ${m}, ${kind})` : `m = ${m}, ${kind}`;
    MINIMALS.push([id, `${what}: c = ${cOf(m)}`]);
    const n = 3 * m * (m + 1) - 12, d = 2 * m * (m + 1), g = gcd(n, d);
    ISINGS.push([`I${id}`, `Ising × ${NAMED[id] ? `${NAMED[id]} (m = ${m}, ${kind})` : `the minimal model m = ${m}, ${kind}`}: c = ${d / g === 1 ? n / g : `${n / g}/${d / g}`}`]);
  }
}
// The known theories with 1 < c < 3/2 besides Ising × a minimal model, in the engine's order (2dcft-rational.h):
// the ℤ_k parafermions, the N = 1 minimal models, W₃(5, 6) and W₃(6, 7), two cosets of SU(2)s, the
// tricritical Ising model squared. c as a fraction in lowest terms.
const frac = (n, d) => { const g = gcd(n, d); return d / g === 1 ? `${n / g}` : `${n / g}/${d / g}`; };
const SUB = (n) => String(n).replace(/\d/g, (x) => '₀₁₂₃₄₅₆₇₈₉'[x]);
export const BEYONDS = [];
for (let k = 5; k <= 9; k++) BEYONDS.push([`Z${k}`, `ℤ${SUB(k)} parafermions: c = ${frac(2 * (k - 1), k + 2)}`]);
for (let m = 5; m <= 30; m++) BEYONDS.push([`N${m}`, `N = 1 minimal model, m = ${m}: c = ${frac(3 * m * (m + 2) - 24, 2 * m * (m + 2))}`]);
BEYONDS.push(['W5', 'W₃ minimal model W₃(5, 6): c = 6/5'], ['W6', 'W₃ minimal model W₃(6, 7): c = 10/7']);
BEYONDS.push(['C33', 'SU(2)₃ × SU(2)₃ / SU(2)₆: c = 27/20'], ['C43', 'SU(2)₄ × SU(2)₃ / SU(2)₇: c = 22/15']);
BEYONDS.push(['TT', 'Tricritical Ising²: c = 7/5']);
// The Family list picks a family of theories, and the sliders (or a short list) under it one in it. Some families
// run from below c = 1 to above it, so a theory met elsewhere is one of them too: where one is at c = 1 it is a point
// of the c = 1 lines (the ℤ₄ parafermions are the orbifold at R = √3), and below 1 a minimal model. member(P) gives
// the theory the controls name, as the engine does (2dcft-tree.cpp memberOf): the model's id (2dcft-wasm.js
// THEORIES), and the radius where the family pins a point of the lines. controlsOf is its inverse, to the first
// family a theory is in.
export const ISOLATED = [['tetrahedral', 'Tetrahedral (SU(2)₁ / T)'], ['octahedral', 'Octahedral (SU(2)₁ / O)'], ['icosahedral', 'Icosahedral (SU(2)₁ / I)']];
export const C1 = [['circle', 'Circle (a compact boson)'], ['orbifold', 'Orbifold (the boson on a segment)'], ...ISOLATED];
export const FAMILIES = [
  ['allBelow', 'All 0 < c < 1, in order of c'],
  ['allOne', 'All c = 1'],
  ['allAbove', 'All 1 < c < 3/2 known, in order of c'],
  ['minimal', 'Minimal models: 0 < c < 1'],
  ['circle', 'Circle (a compact boson): c = 1'],
  ['orbifold', 'Orbifold (the boson on a segment): c = 1'],
  ['gauged', 'Circle, gauged toward its orbifold: c = 1'],
  ['isolated', 'Isolated theories T, O, I: c = 1'],
  ['fermions', 'Free fermions, with a mass or none: Ising, Dirac'],
  ['parafermions', 'ℤ_k parafermions: ½ ≤ c < 3/2'],
  ['superconformal', 'N = 1 minimal models: 7/10 ≤ c < 3/2'],
  ['w3', 'W₃ minimal models: 4/5 ≤ c < 3/2'],
  ['coset', 'SU(2) cosets: ½ ≤ c < 3/2'],
  ['ising', 'Ising × a minimal model: 1 ≤ c < 3/2'],
  ['tt', 'Tricritical Ising²: c = 7/5'],
  ['generic', 'Generic: any c ≥ 1, struck by T + T̄ or Λ'],
];
export const C1_IDS = C1.map(([id]) => id);
// The known theories with 1 < c < 3/2 in order of c, those of one c in the order ℤ_k, N = 1, Ising × a minimal
// model, W₃, the cosets, tricritical Ising² (All 1 < c < 3/2): [id, name, c as [numerator, denominator]]. Ising ×
// Ising has c = 1: it is the orbifold at R = √2, and plays there.
const SHORT = { A4: 'tricritical Ising', A5: 'tetracritical Ising', D5: 'three-state Potts', A6: 'pentacritical Ising', D6: 'tricritical Potts' };
const cFrac = (id) => {
  const n = +id.replace(/^\D+/, '');
  if (id[0] === 'Z') return [2 * (n - 1), n + 2];
  if (id[0] === 'N') return [3 * n * (n + 2) - 24, 2 * n * (n + 2)];
  if (id[0] === 'I') return [3 * n * (n + 1) - 12, 2 * n * (n + 1)];
  return { W5: [6, 5], W6: [10, 7], C33: [27, 20], C43: [22, 15], TT: [7, 5] }[id];
};
const shortName = (id) => {
  const n = +id.replace(/^\D+/, '');
  if (id[0] === 'Z') return `ℤ${SUB(n)} parafermions`;
  if (id[0] === 'N') return `N = 1, m = ${n}`;
  if (id[0] === 'I') return `Ising × ${SHORT[id.slice(1)] ?? `${id[1] === 'E' ? E[n] : id[1]}, m = ${n}`}`;
  return { W5: 'W₃(5, 6)', W6: 'W₃(6, 7)', C33: 'SU(2)₃ × SU(2)₃ / SU(2)₆', C43: 'SU(2)₄ × SU(2)₃ / SU(2)₇', TT: 'tricritical Ising²' }[id];
};
const byFamily = [...BEYONDS.filter(([id]) => /^[ZN]/.test(id)), ...ISINGS.filter(([id]) => id !== 'IA3'), ...BEYONDS.filter(([id]) => !/^[ZN]/.test(id))].map(([id]) => id);
export const KNOWN = byFamily.map((id, i) => ({ id, i, c: cFrac(id) }))
  .sort((a, b) => a.c[0] * b.c[1] - b.c[0] * a.c[1] || a.i - b.i)
  .map(({ id, c }) => [id, `${shortName(id)} · c = ${frac(c[0], c[1])}`, c]);
const SQRT3 = Math.sqrt(3), SQRT6 = Math.sqrt(6);
const E_AT = [11, 12, 17, 18, 29, 30];
const whole = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(v)));
const withSeries = (P) => P.theory === 'minimal' || P.theory === 'ising';
const withM = (P) => withSeries(P) || P.theory === 'superconformal';
// the m a theory with an m plays: the slider's, or with a series the nearest it has (D from m = 5, E only at 11, 12,
// 17, 18, 29 and 30)
export const mOf = (P) => {
  const m = whole(P.m, 3, 30);
  if (!withSeries(P)) return m;
  if (P.series === 'D') return Math.max(5, m);
  if (P.series === 'E') return E_AT.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a));
  return m;
};
// the coset's l: the slider's, or the largest under c = 3/2 at its k (from k = 3, l ≤ 7 − k)
export const lOf = (P) => Math.min(whole(P.cl, 1, 28), whole(P.ck, 1, 4) <= 2 ? 28 : 7 - whole(P.ck, 1, 4));
// the values a slider of a few can take with the settings as they are (shared/shell.js stops(P)): m by its series, l by
// k, a Cardy state's indices by the table or the graph, a primary's number by the theory's list
const upTo = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const mStops = (P) => (!withSeries(P) || P.series === 'A' ? upTo(3, 30) : P.series === 'D' ? upTo(5, 30) : E_AT);
const lStops = (P) => upTo(1, whole(P.ck, 1, 4) <= 2 ? 28 : 7 - whole(P.ck, 1, 4));
export const member = (P) => {
  switch (P.theory) {
    case 'minimal': return { id: `${P.series}${mOf(P)}` };
    case 'isolated': return { id: P.isolated };
    case 'gauged': return { id: 'circle' };
    case 'fermions': return P.fermion === 'dirac' ? { id: 'circle', R: Math.SQRT2 } : { id: 'A3' };
    case 'parafermions': { const k = whole(P.k, 2, 9); return k === 2 ? { id: 'A3' } : k === 3 ? { id: 'D5' } : k === 4 ? { id: 'orbifold', R: SQRT3 } : { id: `Z${k}` }; }
    case 'superconformal': { const m = mOf(P); return m === 3 ? { id: 'A4' } : m === 4 ? { id: 'orbifold', R: SQRT6 } : { id: `N${m}` }; }
    case 'w3': { const p = whole(P.p, 4, 6); return { id: p === 4 ? 'D5' : `W${p}` }; }
    case 'coset': { // k and l one theory either way round: a level 1 makes a minimal model, a level 2 an N = 1 one
      const k = whole(P.ck, 1, 4), l = lOf(P), a = Math.min(k, l), b = Math.max(k, l);
      if (a === 1) return { id: `A${b + 2}` };
      if (a === 2) return b === 2 ? { id: 'orbifold', R: SQRT6 } : { id: `N${b + 2}` };
      return { id: b === 3 ? 'C33' : 'C43' };
    }
    case 'ising': return { id: `I${P.series}${mOf(P)}` };
    case 'tt': return { id: 'TT' };
    case 'allBelow': return { id: P.below };
    case 'allOne': return { id: P.one };
    case 'allAbove': return { id: P.above };
    default: return { id: P.theory }; // the circle, the orbifold, the generic theory
  }
};
export const theoryId = (P) => member(P).id;
// The generic theory (2dcft-generic.h): the vacuum's family and its modular image at any central charge c ≥ 1, which only
// T + T̄ strikes (it has no other operator of its own)
export const generic = (P) => P.theory === 'generic';
// The mode: Ring sizes (each key a ring of its own, struck by the Probe); Primaries (2dcft-keys.h: one ring, each key
// one of the theory's primaries); Arpeggio (each held key a ring of its own, struck by the theory's primaries one after
// another: 2dcft-engine.h); Fusion (the Primaries keyboard, and the ring answers with what the strike's primary and the
// one it holds fuse into: 2dcft-fusion.h); Canon (Ring sizes', and the ring gives the phrase back moved by a conformal map:
// 2dcft-canon.h); Mirror (Ring sizes', and each strike is answered by the torus its ring sweeps, turned: 2dcft-mirror.h). In
// the Primaries, Arpeggio and Fusion modes the mode picks the operator (byPrimary), and the ring is closed and
// conformal: no strip, mass, gauge or flux
export const fusing = (P) => P.mode === 'fusion';
export const keyed = (P) => P.mode === 'primaries' || fusing(P);
export const arpeggio = (P) => P.mode === 'arpeggio';
export const canon = (P) => P.mode === 'canon';
// a canon's answer that need not know the phrase's end, and so can come while you play
const canonAlong = (P) => canon(P) && (P.canonMap === 'dilate' || P.canonMap === 'invert');
const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
const keyLabel = (v) => `${NOTE_NAMES[Math.round(v) % 12]}${Math.floor(Math.round(v) / 12) - 1}`;
const semitones = (v) => `${v < -0.5 ? '−' : '+'}${Math.abs(Math.round(v))} st, × ${(2 ** (Math.round(v) / 12)).toFixed(2)}`;
export const byPrimary = (P) => keyed(P) || arpeggio(P);
export const mirroring = (P) => P.mode === 'mirror';
const closed = (P) => byPrimary(P) || mirroring(P); // (a closed conformal ring: no strip, mass, gauge or flux)
// the Duality as the theory has it: T on the two lines alone, elsewhere S
export const turnOf = (P) => (P.duality === 't' && !onLines(P) ? 's' : P.duality);
export const upright = (P) => mirroring(P) && (turnOf(P) === 'st' || turnOf(P) === 'sti'); // (no Rotation: its loop would lie partly in real time)
const C_MIN = 1, C_MAX = 1000;
export const chargeOf = (P) => Math.min(C_MAX, Math.max(C_MIN, P.charge));
const charge = (v) => `c = ${v < 9.995 ? v.toFixed(2) : v < 99.95 ? v.toFixed(1) : v.toFixed(0)}`;
export const controlsOf = (id) => {
  if (/^[ADE]\d+$/.test(id)) return { theory: 'minimal', series: id[0], m: +id.slice(1) };
  if (/^I[ADE]\d+$/.test(id)) return { theory: 'ising', series: id[1], m: +id.slice(2) };
  if (/^Z\d$/.test(id)) return { theory: 'parafermions', k: +id.slice(1) };
  if (/^N\d+$/.test(id)) return { theory: 'superconformal', m: +id.slice(1) };
  if (/^W\d$/.test(id)) return { theory: 'w3', p: +id.slice(1) };
  if (id === 'C33' || id === 'C43') return { theory: 'coset', ck: +id[1], cl: +id[2] };
  if (id === 'TT') return { theory: 'tt' };
  if (ISOLATED.some(([x]) => x === id)) return { theory: 'isolated', isolated: id };
  return { theory: id };
};
// the radius the ring is at: the family's point of the lines, or the Radius (held by the Rational lock, if on)
export const radiusOf = (P) => {
  const fixed = member(P).R;
  if (fixed) return fixed;
  const r = onLine(P) ? lockedRational(P.radius, lockOf(P)) : null;
  return r ? Math.sqrt(r.p / r.q) : P.radius;
};
// The theories with names of their own, for the Named theory list (a page's alone): [key, name, its controls in each
// family it is in]. Choosing one sets the controls for it in the family on show, where it is one of it, else in the
// first; the list shows the name of the theory the controls name (namedOf), or none.
export const NAMED_THEORIES = [
  ['ising', 'Ising model: c = ½', { theory: 'minimal', series: 'A', m: 3 }, { theory: 'parafermions', k: 2 }, { theory: 'coset', ck: 1, cl: 1 }, { theory: 'fermions', fermion: 'ising' }],
  ['tricritical', 'Tricritical Ising model: c = 7/10', { theory: 'minimal', series: 'A', m: 4 }, { theory: 'superconformal', m: 3 }, { theory: 'coset', ck: 1, cl: 2 }],
  ['potts', 'Three-state Potts model: c = 4/5', { theory: 'minimal', series: 'D', m: 5 }, { theory: 'parafermions', k: 3 }, { theory: 'w3', p: 4 }],
  ['tetracritical', 'Tetracritical Ising model: c = 4/5', { theory: 'minimal', series: 'A', m: 5 }, { theory: 'coset', ck: 1, cl: 3 }],
  ['tricriticalPotts', 'Tricritical three-state Potts model: c = 6/7', { theory: 'minimal', series: 'D', m: 6 }],
  ['su2', 'SU(2)₁, the self-dual circle: c = 1', { theory: 'circle', radius: 1 }],
  ['n2', 'N = 2 superconformal point: c = 1', { theory: 'circle', radius: Math.sqrt(1.5) }],
  ['dirac', 'Dirac fermion: c = 1', { theory: 'circle', radius: Math.SQRT2 }, { theory: 'fermions', fermion: 'dirac' }],
  ['kt', 'Kosterlitz–Thouless point: c = 1', { theory: 'circle', radius: 2 }, { theory: 'orbifold', radius: 1 }],
  ['ising2', 'Ising², two Ising models: c = 1', { theory: 'orbifold', radius: Math.SQRT2 }, { theory: 'ising', series: 'A', m: 3 }],
  ['z4', 'ℤ₄ parafermions: c = 1', { theory: 'orbifold', radius: SQRT3 }, { theory: 'parafermions', k: 4 }],
  ['potts4', 'Four-state Potts model: c = 1', { theory: 'orbifold', radius: 2 }],
  ...ISOLATED.map(([id, name]) => [id, `${name}: c = 1`, { theory: 'isolated', isolated: id }]),
  ['z5', 'ℤ₅ parafermions: c = 8/7, the lowest known above 1', { theory: 'parafermions', k: 5 }],
  ['tt', 'Tricritical Ising²: c = 7/5', { theory: 'tt' }],
];
// The families that run across c = 1, member by member, for the Theory space view: the controls that name each,
// and its c as [numerator, denominator]. The cosets once each way round (k ≤ l), under c = 3/2.
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const cOfCoset = (k, l) => [3 * k * l * (k + l + 4), (k + 2) * (l + 2) * (k + l + 2)];
export const SERIES = {
  parafermions: span(2, 9).map((k) => ({ controls: { k }, c: [2 * (k - 1), k + 2] })),
  superconformal: span(3, 30).map((m) => ({ controls: { m }, c: [3 * m * (m + 2) - 24, 2 * m * (m + 2)] })),
  w3: span(4, 6).map((p) => ({ controls: { p }, c: [2 * p * (p + 1) - 24, p * (p + 1)] })),
  coset: [...span(1, 28).map((l) => [1, l]), ...span(2, 28).map((l) => [2, l]), [3, 3], [3, 4]].map(([ck, cl]) => ({ controls: { ck, cl }, c: cOfCoset(ck, cl) })),
  ising: MINIMALS.map(([id]) => ({ controls: { series: id[0], m: +id.slice(1) }, c: [3 * +id.slice(1) * (+id.slice(1) + 1) - 12, 2 * +id.slice(1) * (+id.slice(1) + 1)] })),
  tt: [{ controls: {}, c: [7, 5] }],
};
// The RG flows between theories here that are established, for the Theory space view: what each theory's least
// relevant field (with the sign of its coupling that leaves the theory gapless) flows it to. A minimal model's φ₁,₃
// (h = (m − 1)/(m + 1)) takes it one step down the ladder, arriving along the next one's φ₃,₁ (h = (m + 1)/(m − 1)):
// A. B. Zamolodchikov (1987) at large m, Al. B. Zamolodchikov (1991) for every m; the D series stays in the D series
// (Klassen and Melzer), but for the three-state Potts model, D₅, which goes to the tricritical Ising model, A₄; the
// E models whose spectrum has φ₁,₃, at m = 12, 18 and 30, go to the E models at 11, 17 and 29, which have none
// (Ravanini). The Ising model's φ₁,₃ is ε, its mass: a gapped theory, c = 0 (null). { to: id | null }, or undefined
// where no flow from it is drawn.
const E_FLOW = { E12: 'E11', E18: 'E17', E30: 'E29' };
export function minimalFlow(id) {
  const series = id[0], m = +id.slice(1);
  if (series === 'A') return { to: m > 3 ? `A${m - 1}` : null };
  if (series === 'D') return { to: m > 5 ? `D${m - 1}` : 'A4' };
  return E_FLOW[id] ? { to: E_FLOW[id] } : undefined;
}
// Past c = 1, within the families drawn there: the coset SU(2)_k × SU(2)_l / SU(2)_(k+l), k ≥ l, under its
// φ(1, 1, adjoint) flows to SU(2)_(k−l) × SU(2)_l / SU(2)_k (Crnković, Sotkov and Stanishkov, at large k; l = 1 is
// Zamolodchikov's flow, l = 2 the N = 1 models' m → m − 2), a gapped theory where k = l; Ising × a minimal model
// flows as the minimal model does (to the Ising model alone, c = ½, from Ising × Ising); the tricritical Ising
// model squared, by one copy's flow, to Ising × tricritical Ising. { family, controls, c } (family null: off the
// view's rows), null (gapped) or undefined (none drawn: the parafermions, W₃).
export function seriesFlow(family, controls) {
  const coset = (k, l) => (k === l ? null : { family: 'coset', controls: { ck: Math.min(k - l, l), cl: Math.max(k - l, l) }, c: cOfCoset(k - l, l) });
  if (family === 'coset') return coset(controls.cl, controls.ck);
  if (family === 'superconformal') return controls.m > 4 ? { family, controls: { m: controls.m - 2 }, c: SERIES.superconformal.find((s) => s.controls.m === controls.m - 2).c } : null;
  if (family === 'ising') {
    const f = minimalFlow(`${controls.series}${controls.m}`);
    if (!f) return undefined;
    if (!f.to) return { family: null, controls: {}, c: [1, 2] };
    const to = { series: f.to[0], m: +f.to.slice(1) };
    return { family, controls: to, c: SERIES.ising.find((s) => s.controls.series === to.series && s.controls.m === to.m).c };
  }
  if (family === 'tt') return { family: 'ising', controls: { series: 'A', m: 4 }, c: SERIES.ising.find((s) => s.controls.series === 'A' && s.controls.m === 4).c };
  return undefined;
}
// the theory the controls name, as a model's id and the radius where it has one
const playing = (P) => ({ id: theoryId(P), R: onLine(P) || member(P).R ? radiusOf(P) : null });
const same = (a, b) => (a.id === 'orbifold' && b.id === 'IA3') || (a.id === 'IA3' && b.id === 'orbifold')
  ? [a, b].some((x) => x.id === 'orbifold' && Math.abs(x.R - Math.SQRT2) < 1e-5) // Ising² is the orbifold at √2
  : a.id === b.id && (a.R == null || b.R == null || Math.abs(a.R - b.R) < 1e-5);
export const namedOf = (P) => {
  const now = playing(P);
  for (const [key, , ...at] of NAMED_THEORIES) if (at.some((c) => same(now, playing({ ...P, lock: 'off', ...c })))) return key;
  return 'none';
};
const isNamed = (key) => NAMED_THEORIES.some(([k]) => k === key);
// a radius as written: R = 1, √2, √(3/2) where R² is a simple fraction
const surd = (R) => {
  for (let q = 1; q <= 6; q++) {
    const p = Math.round(R * R * q);
    if (Math.abs(p / q - R * R) > 1e-9) continue;
    const g = gcd(p, q), a = p / g, b = q / g, r = Math.round(Math.sqrt(a));
    return b === 1 ? (r * r === a ? `${r}` : `√${a}`) : `√(${a}/${b})`;
  }
  return R.toFixed(3);
};
// where a named theory is in the family on show, as its controls there say it (k = 2; R = √2; m = 5, D)
const settingOf = (c) => {
  switch (c.theory) {
    case 'minimal': case 'ising': return `m = ${c.m}, ${c.series}`;
    case 'allBelow': return `m = ${c.below.slice(1)}, ${c.below[0]}`;
    case 'circle': case 'orbifold': return `R = ${surd(c.radius)}`;
    case 'allOne': return c.one === 'circle' || c.one === 'orbifold' ? `${c.one}, R = ${surd(c.radius)}` : '';
    case 'parafermions': return `k = ${c.k}`;
    case 'superconformal': return `m = ${c.m}`;
    case 'w3': return `p = ${c.p}`;
    case 'coset': return `k = ${c.ck}, l = ${c.cl}`;
    case 'fermions': return '';
    default: return '';
  }
};
// a named theory's name in the list, with where it is in the family on show: "Ising model (k = 2): c = ½"
const namedName = (key, P) => {
  const [, name] = NAMED_THEORIES.find(([k]) => k === key), at = settingOf(namedControls(key, P)), i = name.indexOf(': ');
  return at ? `${name.slice(0, i)} (${at})${name.slice(i)}` : name;
};
// the controls that name a named theory: in the family on show where it is one of it, else in its first; a radius off
// the rationals the lock holds turns the lock off
export const namedControls = (key, P) => {
  const [, , ...at] = NAMED_THEORIES.find(([k]) => k === key);
  let c = { ...(at.find((x) => x.theory === P.theory) ?? at[0]) };
  // with an All entry on show, there where the theory is in its range
  const { id, R } = playing({ ...P, lock: 'off', ...c });
  if (P.theory === 'allBelow' && MINIMALS.some(([x]) => x === id)) c = { theory: 'allBelow', below: id };
  if (P.theory === 'allOne' && C1_IDS.includes(id)) c = { theory: 'allOne', one: id, ...(R ? { radius: R } : {}) };
  if (P.theory === 'allAbove' && KNOWN.some(([x]) => x === id)) c = { theory: 'allAbove', above: id };
  if (c.radius && lockOf(P) > 0 && Math.abs(radiusOf({ ...P, ...c }) - c.radius) > 1e-9) c.lock = 'off';
  return c;
};
// Gauge: a family of its own, the circle's ring gauged part of the way to its orbifold (2dcft-gauge.h), heated, with no
// flux and no mass
export const gaugeOn = (P) => !closed(P) && branchOf(P) === 'gauged';
export const gauged = (P) => gaugeOn(P) && P.gauge > 0;
// Criticality: the free fermions, the Ising model and the Dirac point, taken off criticality by a mass (2dcft-massive.h),
// heated; the Dirac point's two masses one each side of 0, or (massFlux) with a flux through the ring, the one of them
// that keeps the symmetry the flux twists, on both (its sign only shifts X by πR/2). massNow is the mass as the ring
// has it, below 0 where the Dirac point has two vacua.
export const massOn = (P) => !closed(P) && isOne(P, 'ising', 'dirac') && P.criticality !== 'critical';
const massFlux = (P) => massOn(P) && P.criticality === 'massFlux' && branchOf(P) === 'dirac';
export const massNow = (P, mass = P.mass) => (!massOn(P) ? 0 : massFlux(P) ? -Math.abs(mass) : mass);
export const massive = (P) => massOn(P) && P.mass !== 0;
// The open strip (2dcft-strip.h): the theory cut open with a boundary at each end, on the branches whose boundary states
// are built with a choice of two (the two c = 1 lines and the minimal models), at criticality
export const stripable = (P) => isOne(P, 'circle', 'orbifold', 'minimal', 'ising', 'dirac');
const shapeOn = (P) => stripable(P) && !closed(P) && !massOn(P);
export const opened = (P) => shapeOn(P) && P.shape === 'strip';
// What the menus have a strike do: the probe, or heat where the branch lacks it (no modulus but on the c = 1 catalog; a
// quench everywhere but T, O and I, whose boundary states are not built; nothing but heat off criticality, gauged or cut
// open)
const asked = (P) => {
  if (byPrimary(P)) return 'keys'; // (each key, or each step, strikes its own operator: a local operator, T + T̄ or a primary)
  if (generic(P)) return P.probe === 'lambda' && !mirroring(P) ? 'lambda' : 'energy';
  if (mirroring(P)) return turnOf(P) === 't' ? 'primary' : 'heat'; // (its ring's torus; by T-duality a primary)
  if (massOn(P) || gaugeOn(P) || opened(P)) return 'heat';
  if (P.probe === 'modulus' && !isOne(P, 'circle', 'orbifold', 'isolated', 'dirac')) return 'heat';
  if (P.probe === 'quench' && isOne(P, 'isolated')) return 'heat';
  return P.probe;
};
// and what it does: the same, but for a vertex operator with m = n = 0, the identity, whose family's first operator
// with a sound is T + T̄ (as its key on the Primaries keyboard strikes it)
export const struck = (P) => (vertexOn(P) && !whole(P.momentum, -6, 6) && !whole(P.winding, -6, 6) ? 'energy' : asked(P));
const probing = (P) => asked(P) !== 'heat' && asked(P) !== 'quench'; // a local operator
// a quench's boundary state (The key: the state the strike lets the ring go from): a brane on the two lines (and its
// place on the orbifold), a Kac label on an A-series model, a node of the graph and a Kac index on a D or E one
const quenching = (P) => asked(P) === 'quench';
const onLines = (P) => isOne(P, 'circle', 'orbifold', 'dirac');
const kacOn = (P) => isOne(P, 'minimal', 'ising');
const braneOn = (P) => quenching(P) && onLines(P);
const cardyOn = (P) => quenching(P) && kacOn(P);
// a strip's two ends (The ring: part of what the strip is), each a boundary condition of the same kinds; in its S-dual
// channel, which only a strip with one boundary at both ends has, end b is end a's
const endsOn = (P) => opened(P) && onLines(P);
const cardyEndsOn = (P) => opened(P) && kacOn(P);
// On the orbifold a brane is free to stand anywhere on the segment, with its mirror image, or stuck at a fixed point, a
// fractional brane, half of one, with the twisted states (place: free, zero, pi); a free one that comes up to a fixed
// point is still whole there, so its position never makes it a fractional one. A brane's place shows where it is free.
const placed = (P, place) => branchOf(P) !== 'orbifold' || placeOf(P, place) === 'free';
// (In the S-dual channel it is stuck, both ways round. A quench is heard there as the strip with its brane at both ends,
// cold where the strike was hard, and the string from a free brane to its image is as light as the two are near: all the
// energy goes to it, and its line down out of hearing as they come together. And a strip as the quench of its brane, a cold
// one from a brane halfway along, which lacks the odd momenta, two octaves above one from a hair to its side.)
const placeOffered = (v, P) => v !== 'free' || !dualOn(P);
const placeOf = (P, place) => (placeOffered(P[place], P) ? P[place] : 'zero');
// Where a strike has an S-dual channel (2dcft-engine.h Ring): a heated ring, a quench where the theory has strips, a strip;
// none off criticality. In it a ring holds no flux (its dual has none).
export const channelOn = (P) => !closed(P) && !massOn(P) && (asked(P) === 'heat' || (quenching(P) && stripable(P)));
export const dualOn = (P) => channelOn(P) && P.channel === 'dual';
// A flux threads the circle’s ring (2dcft-model.h fluxOf), and the Dirac point’s, with a mass where Criticality gives it
// one that keeps the symmetry it twists (massFlux)
export const fluxOn = (P) => !closed(P) && isOne(P, 'circle', 'dirac') && !opened(P) && !dualOn(P) && (!massOn(P) || massFlux(P));
// What a note’s own slide can move on the theory the menus name (A slide moves): the ring’s rotation on every one,
// a flux through the circle’s ring (where it threads one: fluxOn), and the mass off criticality; and
// what it moves: the choice, where the theory has it, else the rotation (as the engine does: 2dcft-tree.h
// slides)
export const slideTargets = (P) => ['spin', ...(fluxOn(P) ? ['flux'] : []), ...(massOn(P) ? ['mass'] : [])];
export const slideTarget = (P) => (slideTargets(P).includes(P.slideTo) ? P.slideTo : 'spin');
// … and where a slide that arrives as v, −0.6 … 0.6 of the Rotation (2dcft-instrument.js), has taken it: added to what the
// control sets, up to 0.6 of v, half a flux quantum or 2 of the mass’s mL/2π (2dcft-engine.cpp spinOf, fluxOn, massOn)
export const slideShows = (v, P) => ({ spin: { rotation: P.rotation + v }, flux: { flux: P.flux + (0.5 * v) / 0.6 }, mass: { mass: P.mass + (2 * v) / 0.6 } })[slideTarget(P)];
// A minimal model's boundary state as a strip's end keeps it (2dcft-strip.h kept): on the A series the one of (r, s) and
// its partner with the smaller r; on D and E each index held to its range
const keptEnd = (P, end) => {
  const m = +theoryId(P).slice(1), g = graphOf(P);
  if (g) return { r: whole(end.r, 1, g.side === 'r' ? g.nodes : m - 1), s: whole(end.s, 1, g.side === 's' ? g.nodes : m) };
  let r = whole(end.r, 1, m - 1), s = whole(end.s, 1, m);
  if (2 * r > m) { r = m - r; s = m + 1 - s; }
  if (2 * r === m) s = Math.min(s, m + 1 - s);
  return { r, s };
};
// A quench heard as struck, whose front spreads between the pickups (Light cone: 2dcft-engine.cpp quenchCorrelation)
const spreading = (P) => quenching(P) && !dualOn(P);
// a primary probe's operator: a vertex operator (m, n) on the lines, a twist field on the orbifold, the index-th
// lightest primary elsewhere (2dcft-model.h Primary; where a family's member is a point of the orbifold line, the
// index-th after the identity's on its Primaries keyboard, 2dcft-keys.h, so that the number means there what it does
// along the rest of the family)
const primaryAsked = (P) => asked(P) === 'primary';
const vertexOn = (P) => primaryAsked(P) && (isOne(P, 'circle', 'dirac') || (branchOf(P) === 'orbifold' && P.twist === 'untwisted'));
const twistOn = (P) => primaryAsked(P) && branchOf(P) === 'orbifold';
const listedOn = (P) => primaryAsked(P) && !onLines(P);
// the (h, h̄) of a vertex operator at the ring's radius, and a fraction for a number that is one (denominator ≤ 2000)
export const vertexField = (P) => { const R = radiusOf(P), m = whole(P.momentum, -6, 6), n = whole(P.winding, -6, 6); return { h: (m / R + n * R) ** 2 / 4, hb: (m / R - n * R) ** 2 / 4 }; };
export const asFraction = (x, most = 2000) => {
  for (let d = 1; d <= most; d++) { const n = Math.round(x * d); if (Math.abs(x * d - n) < 1e-7 * d) return d === 1 ? `${n}` : `${n}/${d}`; }
  return x.toFixed(4);
};
// a primary's weights for a readout, short enough for one line: h = h̄ = x for a scalar, else both, in a pair when
// either is a decimal (a fraction's denominator over 99)
const weights = ({ h, hb }) => {
  const a = asFraction(h, 99), b = asFraction(hb, 99);
  if (Math.abs(h - hb) < 1e-9) return `h = h̄ = ${a}`;
  return a.includes('.') || b.includes('.') ? `(${a}, ${b})` : `h = ${a}, h̄ = ${b}`;
};
// the page's list of each theory's primaries, from the engine (2dcft-main.js sets it once the model loads); the
// plugins' window has none, and shows the number alone
// (of(theory, R): R where a family pins a point of the orbifold line)
export const primaryList = { of: null };
// and how many primaries the arpeggio has to climb with the settings (the same: 2dcft-main.js)
export const primaryCount = { of: null };

// The Named primary list (a shortcut, as Named theory is): the primaries a Primary strike can put into the ring, by
// name where they have one. On the two lines: the lightest (cos(X/R) on the circle; on the orbifold the twist field σ,
// the lightest up to R = 2, and the one it strikes past it too, so that the Radius never changes the operator), a unit of momentum, of winding, of both (at R = 1
// the SU(2) current J⁺), and on the orbifold the twist fields σ and τ. Elsewhere the theory's primaries in order of
// Δ, the first the lightest, each by its symbol where it has a standard one (the Ising model's σ and ε; the
// tricritical Ising model's σ, ε, σ′, ε′ and ε″, Friedan, Qiu and Shenker; the three-state Potts model's σ, ε, Z, X
// and Y, Cardy, with its W₃ current), its Kac label on the A series, and its weights.
const PRIMARY_NAMES = {
  A3: [[1 / 16, 1 / 16, 'σ', 'the spin field'], [1 / 2, 1 / 2, 'ε', 'the energy field']],
  A4: [[3 / 80, 3 / 80, 'σ', 'the spin field'], [1 / 10, 1 / 10, 'ε', 'the energy field'], [7 / 16, 7 / 16, 'σ′', 'the subleading spin field'], [3 / 5, 3 / 5, 'ε′', 'the subleading energy field'], [3 / 2, 3 / 2, 'ε″', 'irrelevant']],
  D5: [[1 / 15, 1 / 15, 'σ', 'the spin field'], [2 / 5, 2 / 5, 'ε', 'the energy field'], [2 / 3, 2 / 3, 'Z', ''], [7 / 5, 7 / 5, 'X', ''], [3, 3, 'Y', ''], [3, 0, 'W', 'the W₃ current'], [0, 3, 'W̄', 'the W₃ current']],
};
const close = (a, b) => Math.abs(a - b) < 1e-7;
// A key's name on the Primaries keyboard (Mode: Primaries; 2dcft-main.js keyNames, from the model's keys, 2dcft-keys.h):
// 𝟙 for the identity's, a primary's symbol where it has one (σ, ε …; the orbifold's twist fields σ and τ and its ∂X∂̄X),
// else its Δ, a fraction where it is one with a denominator up to 99. A primary with spin shares its key with its mirror
// image, which the key adds to it: W+W̄, or Δ with ± for the two signs of its spin
export const keyName = (t, k) => {
  if (k.probe === 'energy') return '𝟙';
  if (k.probe === 'modulus') return '∂X∂̄X';
  if (t === 'orbifold' && k.probe === 'primary' && k.primary.sector) return k.primary.sector === 1 ? 'σ' : 'τ';
  const symbol = (a, b) => PRIMARY_NAMES[t]?.find(([h, hb]) => close(h, a) && close(hb, b))?.[2], own = symbol(k.h, k.hb);
  if (own) return k.primary.pair ? `${own}+${symbol(k.hb, k.h)}` : own;
  const d = k.h + k.hb, f = asFraction(d, 99);
  return (f.includes('.') ? d.toPrecision(2) : f) + (k.primary.pair ? '±' : '');
};
// an A-series primary's Kac label (r, s), the lowest r of the two it has, as φᵣ,ₛ
const kacLabel = (t, h) => {
  if (!/^A\d+$/.test(t)) return null;
  const m = +t.slice(1);
  for (let r = 1; r < m; r++) for (let s = 1; s <= m; s++) if (close((((m + 1) * r - m * s) ** 2 - 1) / (4 * m * (m + 1)), h)) return `φ${SUB(r)},${SUB(s)}`;
  return null;
};
const NAMED_PRIMARIES = [['lightest', 'The lightest operator'], ['sigma', 'The twist field σ'], ['tau', 'The excited twist field τ'],
  ['v10', 'A unit of momentum'], ['v01', 'A unit of winding'], ['v11', 'A unit of momentum and of winding'], ['vertex', 'A vertex operator'],
  ...Array.from({ length: 48 }, (_, i) => [`n${i + 1}`, `Primary № ${i + 1}`])];
const listOf = (P) => (primaryList.of ? primaryList.of(theoryId(P), branchOf(P) === 'series' ? member(P).R : undefined) : null);
const VERTEX = { v10: [1, 0], v01: [0, 1], v11: [1, 1] };
// what the Probe and primary controls name now, as one of the list's keys
const namedPrimaryOf = (P) => {
  const orb = branchOf(P) === 'orbifold';
  if (!onLines(P)) {
    const n = listOf(P)?.length || 48;
    return P.probe === 'primary' ? `n${Math.min(whole(P.primary, 1, 48), n)}` : 'n1';
  }
  if (P.probe !== 'primary') return orb ? 'sigma' : 'lightest';
  if (orb && P.twist !== 'untwisted') return P.twist;
  const m = whole(P.momentum, -6, 6), n = whole(P.winding, -6, 6), same = (a, b) => (m === a && n === b) || (orb && m === -a && n === -b);
  return Object.keys(VERTEX).find((k) => same(...VERTEX[k])) ?? 'vertex';
};
const offersPrimary = (key, P) => {
  if (branchOf(P) === 'orbifold') return key === 'sigma' || key === 'tau' || key === 'v10' || key === 'v01';
  if (onLines(P)) return key === 'lightest' || key in VERTEX;
  if (!/^n\d+$/.test(key)) return false;
  const list = listOf(P);
  return list ? +key.slice(1) <= list.length : key === 'n1';
};
const setsPrimary = (key, P) => {
  if (key === 'lightest') return { probe: 'lightest' };
  if (key === 'sigma' || key === 'tau') return { probe: 'primary', twist: key };
  if (key in VERTEX) return { probe: 'primary', twist: 'untwisted', momentum: VERTEX[key][0], winding: VERTEX[key][1] };
  if (key === 'vertex') return { probe: 'primary', twist: 'untwisted' };
  return { probe: 'primary', primary: +key.slice(1) };
};
const namePrimary = (key, P) => {
  const t = theoryId(P), R = radiusOf(P), orb = t === 'orbifold';
  const vertexName = (m, n) => {
    const h = (m / R + n * R) ** 2 / 4, hb = (m / R - n * R) ** 2 / 4, w = weights({ h, hb });
    const op = orb ? `cos(${m === 1 && !n ? 'X/R' : !m && n === 1 ? 'RX̃' : `${m}X/R + ${n}RX̃`})` : `e^(i(${m === 1 && !n ? 'X/R' : !m && n === 1 ? 'RX̃' : `${m}X/R + ${n}RX̃`}))`;
    return `${op}: ${w}`;
  };
  if (onLines(P)) {
    if (key === 'lightest') return `The lightest: cos(X/R), ${weights({ h: 1 / (4 * Math.max(R, 1 / R) ** 2), hb: 1 / (4 * Math.max(R, 1 / R) ** 2) })}`;
    if (key === 'sigma') return 'σ, the twist field: h = h̄ = 1/16';
    if (key === 'tau') return 'τ, the excited twist field: h = h̄ = 9/16';
    if (key === 'v10') return `A unit of momentum, ${vertexName(1, 0)}`;
    if (key === 'v01') return `A unit of winding, ${vertexName(0, 1)}`;
    if (key === 'v11') return Math.abs(R - 1) < 1e-9 ? 'J⁺, the SU(2) current: h = 1, h̄ = 0' : `Momentum and winding, spin 1: ${vertexName(1, 1).replace(/^.*: /, '')}`;
    if (key === 'vertex') return struck(P) === 'energy' ? 'm = n = 0, the identity: its T + T̄' : `m = ${whole(P.momentum, -6, 6)}, n = ${whole(P.winding, -6, 6)}, ${vertexName(whole(P.momentum, -6, 6), whole(P.winding, -6, 6))}`;
    return null;
  }
  const k = +key.slice(1), list = listOf(P), f = list?.[k - 1];
  if (!f) return `№ ${k}`;
  const named = PRIMARY_NAMES[t]?.find(([h, hb]) => close(h, f.h) && close(hb, f.hb)), kac = close(f.h, f.hb) ? kacLabel(t, f.h) : null;
  const sym = f.name ? f.name : named ? `${named[2]}${kac ? ` = ${kac}` : ''}${named[3] ? `, ${named[3]}` : ''}` : kac ?? `№ ${k}`;
  return `${sym}: ${weights(f)}${k === 1 ? ' (the lightest)' : ''}`;
};
// What a tap in the views strikes with (2dcft-main.js), as a probe's controls. primaryAt: theory t's primary of weights
// (h, h̄), or with hb left out the lightest with h on either side, a scalar first (a Kac cell: on a D or E model it may
// pair only with another); none past the 48 the engine keeps. familyHead: the primary whose family holds the state
// (h, h̄), the nearest below it by whole numbers on both sides: on the lines a vertex operator (m, n), each up to 6, at
// radius R (the lowest |m| + |n| where two are as near), and the orbifold's twist fields σ and τ; elsewhere, and at a
// point of the orbifold line that a family pins (pinned), the theory's list. None for the identity's own family.
const closeTo = (a, b) => Math.abs(a - b) < 1e-6, wholeStep = (x) => x > -1e-6 && Math.abs(x - Math.round(x)) < 1e-6;
export const primaryAt = (t, h, hb = null) => {
  const list = (primaryList.of?.(t) ?? []).slice(0, 48);
  let i = list.findIndex((f) => closeTo(f.h, h) && closeTo(f.hb, hb ?? h));
  if (i < 0 && hb === null) i = list.findIndex((f) => closeTo(f.h, h) || closeTo(f.hb, h));
  return i < 0 ? null : { probe: 'primary', primary: i + 1 };
};
export const familyHead = (t, R, h, hb, pinned = false) => {
  let best = null;
  const take = (a, b, c, size = 0) => {
    if (wholeStep(a) && wholeStep(b) && (!best || a + b < best.d - 1e-9 || (closeTo(a + b, best.d) && size < best.size))) best = { d: a + b, size, c };
  };
  if (!pinned && (t === 'circle' || t === 'orbifold')) {
    for (let m = -6; m <= 6; m++) for (let n = -6; n <= 6; n++) {
      // ((m, n) and (−m, −n) have one family: the first with a positive m, or n)
      if (m || n) take(h - (m / R + n * R) ** 2 / 4, hb - (m / R - n * R) ** 2 / 4, { probe: 'primary', momentum: m, winding: n, ...(t === 'orbifold' && { twist: 'untwisted' }) }, Math.abs(m) + Math.abs(n) + (m < 0 || (!m && n < 0) ? 0.5 : 0));
    }
    if (t === 'orbifold') for (const [twist, h0] of [['sigma', 1 / 16], ['tau', 9 / 16]]) take(h - h0, hb - h0, { probe: 'primary', twist });
  } else (primaryList.of?.(t, t === 'orbifold' ? R : null) ?? []).slice(0, 48).forEach((f, i) => take(h - f.h, hb - f.hb, { probe: 'primary', primary: i + 1 }));
  return best?.c ?? null;
};
// A strike as the engine makes it (2dcft-engine.h Strike, struckBy; in the modes that pick the operator it is the key's or
// the step's own: 2dcft-main.js modeKey): the probe, and a primary's operator. On the orbifold the lightest operator is σ
// whatever the radius; where a family is at a point of the orbifold line, its primary is one of that point's list.
export const strikeOf = (P) => {
  const s = struck(P), one = (m, n, sector = 'untwisted', index = 1) => ({ m, n, sector, index });
  if (s === 'lightest' && branchOf(P) === 'orbifold') return { probe: 'primary', primary: one(0, 0, 'sigma') };
  if (s !== 'primary') return { probe: s, primary: one(1, 0) };
  if (vertexOn(P)) return { probe: s, primary: one(whole(P.momentum, -6, 6), whole(P.winding, -6, 6)) };
  if (twistOn(P)) return { probe: s, primary: one(0, 0, P.twist) };
  const list = branchOf(P) === 'series' && member(P).R ? listOf(P) : null, f = list?.[Math.min(whole(P.primary, 1, 48), list.length) - 1];
  return f ? { probe: f.probe, primary: f.primary } : { probe: s, primary: one(0, 0, 'untwisted', whole(P.primary, 1, 48)) };
};
// The Probe list as a page shows it: what the theory has, the lightest operator and any primary as one entry
// (Primary, then the Named primary list under it), and Heat where a strike heats whatever the Probe says (a modulus off
// the c = 1 theories; a quench of T, O or I)
const probeOffered = (key, P) => {
  if (generic(P)) return key === 'energy' || key === 'lambda';
  if (key === 'modulus') return isOne(P, 'circle', 'orbifold', 'isolated', 'dirac');
  if (key === 'quench') return !isOne(P, 'isolated');
  return key !== 'primary';
};
const probeShown = (P) => (asked(P) === 'primary' ? 'lightest' : asked(P));
const probeNamed = (key, P) => {
  if (key === 'lightest') return 'A primary: the lightest, or one named below';
  if (key === 'modulus') return isOne(P, 'isolated') ? 'The marginal operator Σ JᵃJ̄ᵃ' : 'The modulus ∂X∂̄X: it moves the radius';
  return null;
};
// a D or E model's graph, whose nodes name its boundary states with the other side's Kac index (Behrend, Pearce,
// Petkova and Zuber; 2dcft-minimal.h): the side it is on, r (Coxeter number m) or s (m + 1), the one whose Coxeter
// number allows it (D: even; E: 12, 18 or 30), its nodes and its name; null on the A series
export const graphOf = (P) => {
  const t = theoryId(P);
  if (!/^[DE]\d+$/.test(t)) return null;
  const m = +t.slice(1), onS = t[0] === 'D' ? (m + 1) % 2 === 0 : [12, 18, 30].includes(m + 1), h = onS ? m + 1 : m;
  const nodes = t[0] === 'D' ? h / 2 + 1 : { 12: 6, 18: 7, 30: 8 }[h];
  return { side: onS ? 's' : 'r', nodes, name: `${t[0]}${SUB(nodes)}` };
};
// the boundary state the sliders name on M(m + 1, m): on the A series a Kac label (r, s), each held to the table
// (1 ≤ r ≤ m − 1, 1 ≤ s ≤ m), and its h; on D and E one index a node of the graph (held to its nodes), the other
// held to its side of the table
export const cardyOf = (P) => {
  const m = +theoryId(P).slice(1), g = graphOf(P);
  const r = whole(P.cardyR, 1, g?.side === 'r' ? g.nodes : m - 1), s = whole(P.cardyS, 1, g?.side === 's' ? g.nodes : m);
  return { m, r, s, graph: g, h: g ? null : frac(((m + 1) * r - m * s) ** 2 - 1, 4 * m * (m + 1)) };
};
// A strip's two ends as the controls name them (End a and End b, The ring), and a quench's boundary state (The key), a
// brane's place as the engine takes it, at = φ/180° (X = at·πR: a brane position is the angle φ = X/R round the target).
// On the orbifold, 0 and 1 are the fixed points, where only a brane stuck there (place) stands: a free one stops a hair
// short (AT_FREE, as 2dcft-tree.h has it), whole.
const AT_FREE = 1e-6;
const endOf = (P, kind, at, r, s, place) => ({ neumann: P[kind] === 'neumann', r: P[r], s: P[s],
  at: placed(P, place) ? (branchOf(P) === 'orbifold' ? Math.min(1 - AT_FREE, Math.max(AT_FREE, P[at] / 180)) : P[at] / 180) : placeOf(P, place) === 'pi' ? 1 : 0 });
export const stripEnds = (P) => {
  const a = endOf(P, 'braneA', 'braneAtA', 'cardyRA', 'cardySA', 'placeA'), b = endOf(P, 'braneB', 'braneAtB', 'cardyRB', 'cardySB', 'placeB');
  return { a, b: dualOn(P) ? a : branchOf(P) === 'orbifold' ? { ...b, neumann: a.neumann } : b };
};
export const quenchEnd = (P) => endOf(P, 'brane', 'braneAt', 'cardyR', 'cardyS', 'place');
// A quench's boundary state as the engine keeps it (2dcft-engine.cpp keptBoundary): on the lines a brane's kind, and on
// the orbifold its place (the circle's is any point alike); on a minimal model its label as a strip's end keeps it (keptEnd),
// on D and E with the A side's index the smaller of x and hA − x (they weigh the states alike)
const quenchKept = (P, k) => {
  const g = graphOf(P);
  if (!g) return k;
  const m = +theoryId(P).slice(1), onS = g.side === 's', hA = onS ? m : m + 1, x = onS ? k.r : k.s, y = Math.min(x, hA - x);
  return onS ? { r: y, s: k.s } : { r: k.r, s: y };
};
export const keptQuench = (P) => {
  const a = quenchEnd(P);
  if (isOne(P, 'circle', 'dirac')) return { neumann: a.neumann, at: 0 };
  if (branchOf(P) === 'orbifold') return { neumann: a.neumann, at: a.at };
  return kacOn(P) ? quenchKept(P, keptEnd(P, a)) : { r: 1, s: 1 };
};
// The boundary states of a minimal model, in the order a tag in the Ring view steps through them (2dcft-main.js), as
// the controls name them: each Kac label once as a strip's end keeps it (keptEnd: r then s, as the sliders run), and
// for a quench (quench) once more as it keeps them (on D and E, x and hA − x alike). None off the minimal models.
export const boundaryStates = (P, quench = false) => {
  const t = theoryId(P);
  if (!kacOn(P)) return [];
  const m = +t.slice(1), g = graphOf(P), seen = new Set(), out = [];
  for (let r = 1; r <= (g?.side === 'r' ? g.nodes : m - 1); r++) {
    for (let s = 1; s <= (g?.side === 's' ? g.nodes : m); s++) {
      const k = quench ? quenchKept(P, keptEnd(P, { r, s })) : keptEnd(P, { r, s });
      if (!seen.has(`${k.r} ${k.s}`)) { seen.add(`${k.r} ${k.s}`); out.push(k); }
    }
  }
  return out;
};
// An end by name, as the strip keeps it (2dcft-strip.h kept: an A-series label with the smaller r): a brane on the two
// lines and where it stands; on the Ising model and the three-state Potts model the boundary condition it is (Cardy
// 1989; Affleck, Oshikawa and Saleur 1998: the spins fixed, kept out of one state, free, or their new one); elsewhere
// its labels, the Kac label (r, s) on the A series, a node of the graph and a Kac index on the D and E.
const ISING_ENDS = { '1 1': 'up', '1 3': 'down', '1 2': 'free' };
const POTTS_ENDS = { '1 1': 'A', '1 3': 'B', '1 4': 'C', '1 2': 'free', '2 1': 'mixed BC', '2 3': 'mixed AC', '2 4': 'mixed AB', '2 2': 'new' };
// (short: a few characters, for a label on a drawing). A brane's place is its angle round the target, φ = X/R (a Wilson
// line's θ), in degrees, as Brane position gives it.
export const endName = (t, b, short = false) => {
  if (t === 'circle' || t === 'orbifold') {
    const deg = `${Math.round(Math.max(0, Math.min(1, b.at)) * 180)}°`;
    if (b.neumann) return short ? `N ${deg}` : `Neumann, θ = ${deg}`;
    if (t === 'orbifold' && (b.at <= 0 || b.at >= 1)) return short ? `frac ${deg}` : `fractional at ${deg} (X = ${b.at <= 0 ? '0' : 'πR'})`;
    return short ? `D ${deg}` : `Dirichlet at ${deg}`;
  }
  const key = `${b.r} ${b.s}`;
  if (t === 'A3' && ISING_ENDS[key]) return ISING_ENDS[key];
  if (t === 'D5' && POTTS_ENDS[key]) return POTTS_ENDS[key];
  const g = /^[DE]\d+$/.test(t) ? graphOf({ ...controlsOf(t) }) : null;
  if (!g) return `(${b.r}, ${b.s})`;
  if (short) return g.side === 'r' ? `(${b.r}, ${b.s})` : `(${b.r}, ${b.s})`;
  return g.side === 'r' ? `node ${b.r} of ${g.name}, s = ${b.s}` : `node ${b.s} of ${g.name}, r = ${b.r}`;
};
// a hot ring under a probe, on the branches where its warm sound is computed (2dcft-model.h probeHot): T + T̄ in every
// theory; on the circle and the Dirac point every probe; on the orbifold the modulus, σ, τ and the cosines; on the Ising
// model of the free fermions σ and ε (elsewhere, a primary of the minimal models strikes a cold ring, the Ising model's
// too, so that m never takes the warmth away)
const warmPrimaries = (P) => isOne(P, 'circle', 'gauged', 'dirac', 'orbifold', 'ising');
const heatable = (P) => {
  const s = asked(P);
  if (s === 'keys' || s === 'energy') return true; // (the identity's key, T + T̄, is warm on every theory; a primary's key where a primary is)
  if (s === 'lambda') return generic(P); // (Λ: warm on the generic theory alone, 2dcft-lambda.h)
  return probing(P) && warmPrimaries(P) && !(s === 'modulus' && isOne(P, 'ising'));
};
// The orbifold's cosines are computed warm up to h, h̄ = 3/2 (the model's WARM_H); so that none goes cold all at once
// where its h passes it, as the Radius moves, the ring it strikes is held colder from COOLER on, down to cold there: the
// share of the Ring temperature it has (2dcft-tree.h warmShare)
const WARM_H = 1.5, COOLER = 1.1;
export const warmShare = (h, hb) => Math.min(1, Math.max(0, (WARM_H - Math.max(h, hb)) / (WARM_H - COOLER)));
// the share of the Ring temperature a strike finds ({ probe, primary }, strikeOf's or a key's), its operator of weights
// field, on the branch the menus name (2dcft-tree.h Tree::warmth): all of it, none (a cold ring), or a cosine's between
export const warmth = (P, { probe, primary }, field) => {
  if (probe === 'energy' || probe === 'lambda') return 1;
  if (!warmPrimaries(P)) return 0;
  return branchOf(P) === 'orbifold' && probe === 'primary' && !['sigma', 'tau', 1, 2].includes(primary.sector) ? warmShare(field.h, field.hb) : 1;
};
// What a pickup reads of an operator that struck the ring (2dcft-engine.h Read), in the engine's order: O, or one of
// its first descendants, the same correlator differentiated where it is read
const READS = [['o', 'O, the operator that struck'], ['dt', '∂ₜO, its rate of change'], ['dth', '∂_θO, its slope round the ring'], ['d', '∂O, its left movers'], ['db', '∂̄O, its right movers']];
const READ_HINT = (side) => `What the ${side} pickup reads, when an operator strikes the ring: the operator itself, or one of its first descendants, the same correlator differentiated where it is read (⟨∂O(t, θ) O(0, 0)⟩ = ∂⟨O(t, θ) O(0, 0)⟩). ∂ₜO weighs each line by its frequency, brighter. ∂_θO weighs it by its states’ spin, so a spinless operator read at the strike point is silent. ∂O hears only the change in h, the left movers, and ∂̄O only the change in h̄, the right movers: a spinning operator is louder in one than the other (the vertex operator with Momentum and Winding 1 at R = 1.618 has h = 1.25 and h̄ = 0.25, so ∂O hears its note 5 times louder). What it reads never changes the strike. A heated or quenched ring has no operator to read.`;
// and with T + T̄ at the strike, an operator of its own (EarOp, in the engine's order): Virasoro's on every theory, the
// boson's on the circle, ε on the Ising model
const EARS = [['same', 'T + T̄, the energy density'], ['tmt', 'T − T̄, the momentum density'], ['t', 'T, the left movers'], ['tb', 'T̄, the right movers'],
  ['mod', '∂X∂̄X, the modulus'], ['j', '∂X, the left current'], ['jb', '∂̄X, the right current'], ['eps', 'ε, the energy operator']];
const earOffered = (v, P) => ['same', 'tmt', 't', 'tb'].includes(v) || (['mod', 'j', 'jb'].includes(v) && isOne(P, 'circle', 'dirac')) || (v === 'eps' && isOne(P, 'ising'));
const earOn = (P) => asked(P) === 'energy';
const earShown = (id) => (P) => (earOffered(P[id], P) ? P[id] : 'same');
// A brane's place on the orbifold (placeOf)
const PLACES = [['zero', 'Stuck at X = 0, a fractional brane'], ['pi', 'Stuck at X = πR, a fractional brane'], ['free', 'Free, a brane and its mirror image']];
const PLACE_HINT = 'On the orbifold a brane is one of two kinds. Free: a brane at any place on the segment, with its mirror image, which its Brane position moves; brought up to an end of the segment it is still a whole brane and its image there, one on the other. Stuck: a fractional brane, half of one, held at a fixed point of the reflection, X = 0 or X = πR, with half the untwisted states and the twisted ones, which a free brane has not. Two fractional branes meeting at a fixed point can leave it together as a free one, but no position turns one kind into the other. (Neumann, the same in the T-dual: a brane wrapped round the circle with any Wilson line θ and its image, or one of the two that the reflection leaves alone, θ = 0 or 180°.) Heard S-dual, only the stuck ones are offered.';
// Pickups: Independent, each pickup by its own controls; Duplicate, the right does what the left does (the left's
// angle, the other way round, its read and its operator); Mirrored, the right is the left's mirror image across the
// strike, reading the mirror of what it reads: a mirror (parity, θ → −θ) exchanges the left movers and the right movers,
// so ∂O ↔ ∂̄O, T ↔ T̄ and ∂X ↔ ∂̄X, and ∂_θO and T − T̄ change sign (flipR). pickupsOf(P, probe) is the two as a ring
// struck by probe plays them (an operator of its own only where the Probe is T + T̄, the boson's on the circle, ε on the
// Ising model of the free fermions: earOffered; the engine's chunk takes them the same way)
const LINKS = [['duplicate', 'Duplicate'], ['mirrored', 'Mirrored'], ['independent', 'Independent']];
const READ_MIRROR = { d: 'db', db: 'd' }, EAR_MIRROR = { t: 'tb', tb: 't', j: 'jb', jb: 'j' };
const independent = (P) => (P.pickupLink ?? 'independent') === 'independent';
export const pickupsOf = (P, probe = struck(P)) => {
  const own = (id) => (probe === 'energy' && earOn(P) ? earShown(id)(P) : 'same'), earL = own('earL');
  if (independent(P)) return { atL: P.pickupL, atR: P.pickupR, readL: P.readL, readR: P.readR, earL, earR: own('earR'), flipR: false };
  const mirrored = P.pickupLink === 'mirrored';
  return { atL: P.pickupL, atR: P.pickupL, readL: P.readL, readR: mirrored ? READ_MIRROR[P.readL] ?? P.readL : P.readL, earL, earR: mirrored ? EAR_MIRROR[earL] ?? earL : earL,
    flipR: mirrored && (P.readL === 'dth') !== (earL === 'tmt') };
};
const LINK_HINT = 'How the two pickups are set. Independent: each by its own controls. Duplicate: the right pickup does what the left does, at the same angle from the strike point (the other way round), reading the same. Mirrored: the right pickup is the left’s mirror image across the strike point, at the same angle the other way round and reading the mirror of what the left reads. A mirror (parity, θ → −θ) exchanges the left movers and the right movers, so ∂O and ∂̄O, T and T̄, and ∂X and ∂̄X change places, and ∂_θO and T − T̄ change sign. Where the strike and the ring are their own mirror images (T + T̄ at the strike, on a ring that does not turn) mirrored pickups hear exactly the same, mono; what then tells them apart is what breaks the mirror, Rotation or a spinning operator at the strike (a vertex operator with h ≠ h̄). Duplicated pickups hear such a ring alike only where what they read is its own mirror image (O, ∂ₜO, T + T̄, the modulus, ε); reading ∂O, T or ∂X they hear each line turned opposite ways, by ±kθ, and reading ∂_θO or T − T̄ with opposite signs. In both, the left pickup’s controls set the two and the right’s are hidden. A heated or quenched ring hears only how far apart they are: Duplicate and Mirrored are alike there.';
const LINKED_NOTE = ' With Pickups on Duplicate or Mirrored, it sets the right pickup’s too (Mirrored: its mirror image).';
// An operator that hears nothing of the strike with the settings says so in the list, and why ("ε: silent on a cold
// ring"). How loud each is at its pickup is the engine's own: earLines.of is the model's probeLines (2dcft-main.js;
// with none, as in a plugin's parameters, nothing is named), and an operator is silent at less than a ten-thousandth
// of the sound T + T̄ makes at the strike point (80 dB under). T + T̄, T and T̄ always carry the Virasoro algebra's
// c(k³ − k)/12.
export const earLines = { of: null };
const EAR_SILENT_DB = -80, DEG = Math.PI / 180;
// the pickup's level in dB under T + T̄'s at the strike point, reading operator ear (side 'L' or 'R'), as the engine
// makes its lines (2dcft-engine.cpp pickupWeights)
export const earLevel = (P, side, ear) => {
  const left = side === 'L', got = earLines.of({ probe: 'energy', theory: theoryId(P), R: radiusOf(P), kT: P.ringTemp, omega: P.rotation, f: 100, eps: 1, pulse: P.pulse,
    flux: fluxOn(P) ? P.flux : 0, theta: left ? 0 : P.pickupR * DEG, thetaL: left ? P.pickupL * DEG : 0, earL: left ? ear : 'same', earR: left ? 'same' : ear, c: chargeOf(P) });
  let heard = 0, all = 0;
  for (const l of got.lines) { heard += (Math.hypot(...(left ? l.gl : l.gr)) * l.amp) ** 2; all += l.amp * l.amp; }
  return all > 0 ? 10 * Math.log10(heard / all) : -Infinity;
};
// why one is silent: the selection rules the hint gives (the flux as the model folds it, 2dcft-model.h fluxOf)
const earWhy = (key, side, P) => {
  const cold = !(P.ringTemp > 0), a = Math.abs(P.flux - Math.round(P.flux)), flux = fluxOn(P) && a > 1e-9, at = side === 'L' ? P.pickupL : P.pickupR;
  if (key === 'eps') return cold ? 'on a cold ring' : 'on a ring this hot';
  if (key === 'mod' && cold && !flux) return 'on a cold ring without a Flux';
  if (key === 'mod' && Math.abs(radiusOf(P) - 1) < 1e-9) return 'at R = 1';
  if ((key === 'j' || key === 'jb') && !flux) return 'without a Flux';
  if ((key === 'j' || key === 'jb') && Math.abs(a - 0.5) < 1e-9) return 'at half a flux quantum';
  if (key === 'tmt' && (at === 0 || at === 180)) return at ? 'opposite the strike point' : 'at the strike point';
  return 'with these settings';
};
const earName = (side) => (key, P) => {
  if (!earLines.of || !earOn(P) || ['same', 't', 'tb'].includes(key) || !earOffered(key, P)) return null;
  // (by its symbol alone, so that it fits a phone's dropdown)
  return earLevel(P, side, key) < EAR_SILENT_DB ? `${EARS.find(([k]) => k === key)[1].split(', ')[0]}: silent ${earWhy(key, side, P)}` : null;
};
const EAR_HINT = (side) => `The operator the ${side} pickup reads, when T + T̄ strikes the ring; the list offers what the theory has. It hears what the two operators share, Σ (p_a + p_b) ⟨a|O′|b⟩⟨b|T + T̄|a⟩, so an operator that moves the ring between other states than T + T̄ does is silent. A line of T at level k carries ⟨[L_k, L₋ₖ]⟩ = 2k⟨h⟩ + c(k³ − k)/12, and of T̄ the same with ⟨h̄⟩. T hears the left movers’ lines alone, T̄ the right movers’, and T − T̄, the momentum density, the left’s less the right’s: on a ring that does not turn the two are alike, so at the strike point T − T̄ is silent, and Rotation brings it in. On the circle, ∂X∂̄X (the modulus) hears a line by k⟨p_L p_R⟩: silent at R = 1, where momentum and winding weigh alike, and on a cold ring without a Flux; ∂X and ∂̄X hear k⟨p_L⟩ and k⟨p_R⟩, silent without a Flux. On the Ising model of the free fermions (Family), ε hears a line by k⟨ε⟩/2, the ring’s one-point function of ε, from its σ states: silent on a cold ring, sounding as it warms (Ring temperature). Both the modulus and ε are loudest at a Ring temperature near 0.2 quanta, about 15 dB under T + T̄, and fade again as it rises: by modular invariance a hot ring is a cold one seen the other way round, and holds them as little. Each is normalised as T + T̄ is, and levelled with it. Where one is silent with the settings (under a ten-thousandth of T + T̄’s sound at the strike point), the list says so, and why.`;

export const GROUPS = [
  {
    title: 'The mode',
    params: [
      { id: 'mode', label: 'Mode', type: 'select', perform: true, def: 'rings', options: [['rings', 'Ring sizes: each key a ring'], ['primaries', 'Primaries: one ring, a key each'], ['arpeggio', 'Arpeggio: up the primaries'], ['fusion', 'Fusion: the ring answers'], ['canon', 'Canon: your phrase comes back'], ['mirror', 'Mirror: the same torus, turned']],
        hint: 'How the keyboard plays the theory. Ring sizes: each key is a ring of its own, sized so that what the Probe strikes sounds on the key’s note, and every key plays the same operator. Primaries: there is one ring, whose size the Ring note sets, and each key strikes one of the theory’s primaries into it, so that the keyboard’s scale is the theory’s spectrum: a key sounds at its primary’s Δ times the Ring note, its pitches in the theory’s own ratios. Middle C is the identity, 𝟙, whose key strikes T + T̄ (lines at 2, 3, 4 … × the Ring note); the primaries follow it up the keyboard, lightest first (by Δ, then spin), each pair of weights (h, h̄) once. A primary with spin and its mirror image, of weights (h̄, h), share a key, which strikes their sum, as T + T̄ is one: one wave each way round the ring. Each key shows its primary’s symbol, or its Δ (with ± where it is such a pair, for the two signs of its spin). A rational theory has a finite keyboard: the Ising model three keys (𝟙, σ at ⅛ and ε at 1, three octaves apart), the tricritical Ising model six, the three-state Potts model eight, the circle at R² = p/q (p + 1)(q + 1)/2 (its extended algebra’s 2pq primaries, each with its conjugate and their mirror images on one key) and the orbifold there three more; the keys past the last are dimmed and play nothing. At any other radius the circle’s and the orbifold’s keyboards run on (every vertex operator, or cosine, is a primary: the lightest take the 48 keys after 𝟙), and so do T, O and I’s here (their Virasoro primaries, the 48 lightest, as their extended algebras are not built). The generic theory’s primaries are a continuum, so only 𝟙 plays. On a cold ring a key sounds its primary’s family, lines at Δ, Δ + 1, Δ + 2 … × the Ring note; on a warm one also what its operator does between the ring’s other states, so that the fusion rules can be heard (warm, the Ising model’s σ gains a line at ⅞, from σ × σ = 𝟙 + ε). A held key on the circle or the orbifold keeps its primary as the radius moves, its pitch gliding with its Δ; struck again, it plays what the key is then. The ring is closed and conformal, with no strip, mass, gauge or flux, and the Probe is each key’s own. Arpeggio: each held key is a ring of its own again, and while keys are held the theory’s primaries strike them one after another, lightest first: every held key at the lightest, on its own note, then every one at the next, that primary’s Δ over the lightest’s as many times higher, and so on for as many as Primaries says. One key climbs the theory’s spectrum; a chord with Primaries at 1 is a plain arpeggio. The pedal keeps the steps going once the keys are up. It has no strip, mass, gauge or flux either, and the Probe is each step’s own. Fusion: a dialogue. The keyboard is Primaries’, but the ring remembers: it holds a primary (𝟙, the empty ring, to begin with), your strike fuses with it, and a moment later the ring answers with one of the primaries the two make, which it then holds for your next note. The theory’s fusion rules say which can come, σ × σ = 𝟙 + ε on the Ising model, and their quantum dimensions how often, as a sharp strike leaves the ring: evenly there, and never anything else, while ε × σ is always σ. So the same phrase is answered differently each time, but only ever in ways the theory allows. The Ring view shows what can come and what did, and middle C, 𝟙, asks the ring what it holds. T, O, I and the generic theory give no answer (their rules are not built here). Canon: the other dialogue. The keyboard is Ring sizes’, with every Probe, and the ring listens: when you pause it gives your phrase back moved by one of the theory’s own symmetries, a conformal map. A conformal theory has no size of its own, so an octave up is the same as twice as fast, and what comes back is the same instrument all the same. Mirror: the third. A ring at a temperature is a torus, its circumference one way and its inverse temperature the other, and the theory can’t tell which is which: each strike is answered by the same torus turned, so that how hard you play sets the pitch of the answer, and your pitch how hot it is.' },
      { id: 'duality', label: 'Duality', type: 'select', def: 's', showIf: (P) => mirroring(P) && !generic(P), options: [['s', 'S: space and time exchanged'], ['st', 'ST: round the diagonal'], ['sti', 'ST⁻¹: the other diagonal'], ['t', 'T-dual: momentum for winding']], offers: (key, P) => key !== 't' || onLines(P),
        hint: 'Which way the torus is turned to answer you. With y the ring’s inverse temperature over its circumference: S answers at 1/y times your note’s pitch: a hard strike is hot, y small, and the answer high and cool; a soft one is answered low and hot, and at y = 1, the self-dual temperature, the two are one ring. ST takes the loop once round and once up, so its answer is 1/√(1 + y²) times as high, never above your note, bright however softly you play, and its ring turns by a part of itself on the way, which moves the right pickup round. ST⁻¹ is the same twisted the other way: with the pickups together the two sound alike. T-dual, on the circle, the Dirac fermion and the orbifold: the strike is by the operator below, and the same ring answers with its momentum and winding exchanged, R⁴ times as high for a pure momentum: the Radius sets the interval, an octave at R = 1.19, and moves the answer while your note stays put.' },
      { id: 'canonMap', label: 'Answer', type: 'select', def: 'dilate', showIf: canon, options: [['dilate', 'Dilated: higher is faster'], ['reverse', 'Reversed: backwards in time'], ['climb', 'Climbing: faster and higher as it goes'], ['invert', 'Inverted: high for low']],
        hint: 'The conformal map your phrase comes back through. Dilated: rings a fraction 1/s the size, at 1/s the times, so that every line is s times as high and the phrase s times as fast: the one Interval sets both. Reversed: t → −t, the last note first, each note’s end its beginning, at the Interval too (each still starts with a strike and cools after it: its losses are what know which way time goes). Climbing: the special conformal map, t → t/(1 + κt), which starts as you played it and speeds up on the way, its pitch rising with it, within each note too. Inverted: each ring in the mirror of the plane’s inversion, a ring of radius r as one of r₀²/r, so that each note comes back as far over the Mirror as it was under it, in your own time.' },
      { id: 'canonWhen', label: 'When', type: 'select', def: 'pause', showIf: canonAlong, options: [['pause', 'When you pause'], ['along', 'While you play']],
        hint: 'When the answer comes. When you pause: the whole phrase, once every key has been up for Answer after. While you play: each note Answer after behind you, as a canon’s second voice. A dilated voice that is slower than you falls further and further behind, until you pause; one that is faster gains on you, and when it has caught up it starts again Answer after behind. A phrase reversed, or climbing to its end, has to be over first.' },
      { id: 'canonInterval', label: 'Interval and tempo', min: -24, max: 24, def: 12, step: 1, fmt: semitones, showIf: (P) => canon(P) && (P.canonMap === 'dilate' || P.canonMap === 'reverse'),
        hint: 'How far the answer is moved, in semitones, and with it how fast it comes: they are one dilation, as a tape run faster is higher. +12 st: an octave up and twice as fast. +7: a fifth up, three notes in the time of two. −12: an octave down at half the speed. 0: as you played it. Its rings cool, and their dampers come down, as many times faster.' },
      { id: 'canonClimb', label: 'Climb', min: -24, max: 24, def: 12, step: 1, fmt: semitones, showIf: (P) => canon(P) && P.canonMap === 'climb',
        hint: 'How far over your phrase its answer has climbed by the last note’s end, in semitones, and how many times as fast it is by then. Its first note starts as you played it. Below 0 it slows and sinks.' },
      { id: 'canonMirror', label: 'Mirror', min: 36, max: 84, def: 62, step: 1, fmt: keyLabel, showIf: (P) => canon(P) && P.canonMap === 'invert',
        hint: 'The note that comes back as itself: every other comes back as far on its other side, a note at f as one at f₀²/f. In D4’s the keyboard’s black and white keys are their own mirror image.' },
      { id: 'ringNote', label: 'Ring note (Δ = 1)', min: 55, max: 1760, def: 440, log: true, fmt: (v) => `${v.toFixed(v < 99.95 ? 1 : 0)} Hz`, showIf: (P) => keyed(P),
        hint: 'The ring’s size, as the pitch of a state of Δ = 1: f₁ = v/L for a ring of circumference L whose waves travel at v. Every line on the Primaries keyboard sounds at its Δ times this, a key at its primary’s: at 440 Hz the Ising model’s σ (Δ = ⅛) is 55 Hz and ε (Δ = 1) 440 Hz. A smaller ring is higher, every key together. Each key’s overtones are this far apart, the ring’s own L₋₁.' },
      { id: 'answerAfter', label: 'Answer after', perform: true, strip: true, min: 0.05, max: 4, def: 0.5, log: true, showIf: (P) => fusing(P) || canon(P) || (mirroring(P) && !generic(P)), fmt: (v) => `${v.toFixed(2)} s`,
        hint: 'How long the ring waits. In Fusion and Mirror every strike has its answer this much later, so a phrase comes back in its own rhythm: set it to a beat or a bar and the answers fall between your notes, or to longer than the phrase and the ring waits until you have finished. In Canon it is how long every key has to be up for your phrase to be over, and its answer to begin; or, while you play, how far behind you the answer follows.' },
      { id: 'answerLength', label: 'Answer length', min: 0.1, max: 8, def: 1.5, log: true, showIf: (P) => fusing(P) || (mirroring(P) && !generic(P)), fmt: (v) => `${v.toFixed(2)} s`,
        hint: 'How long an answer rings before its damper comes down (it cools meanwhile, as every ring does). In Fusion the ring goes on holding the primary it answered with after the sound has gone, until the next strike. The pedal holds the answers’ dampers off with the keys’.' },
      { id: 'arpRate', label: 'Steps', min: 0.5, max: 24, def: 6, log: true, fmt: (v) => `${v.toFixed(1)} a second`, showIf: arpeggio,
        hint: 'How many steps the arpeggio takes a second (6: sixteenths at ♩ = 90). The first key starts it at once, and keys added while it runs join in when their turn comes.' },
      { id: 'arpOrder', label: 'Order', type: 'select', def: 'up', showIf: arpeggio,
        options: [['up', 'Up: the lightest primary first'], ['down', 'Down: the heaviest first'], ['updown', 'Up and down'], ['random', 'Random'], ['heat', 'By heat: as a warm ring holds them']],
        hint: 'The order the steps go in. Up: every held key, low to high, at the lightest primary, then every one at the next, by Δ. Down: the same from the top. Up and down: there and back, the two ends once each. Random: any held key at any of the primaries, never one step twice running. By heat: each primary as often as a ring at the Ring temperature holds it against the others, its Boltzmann factor e^(−(Δ − Δ₁)/kT): a cold ring plays the lightest alone, and the warmer it is the more often a heavy one strikes.' },
      { id: 'arpPrimaries', label: 'Primaries', min: 1, max: 12, def: 5, step: 1, showIf: arpeggio, stops: (P) => upTo(1, Math.min(12, Math.max(1, primaryCount.of?.(P) ?? 12))),
        fmt: (v) => (v < 1.5 ? 'the lightest alone' : `the lightest ${v.toFixed(0)}`),
        hint: 'How many of the theory’s primaries the arpeggio climbs, from the lightest up, in the order the Primaries keyboard has them (the identity left out). A rational theory has only so many: the Ising model two, σ and ε, and past the last it starts again. 1: every step the lightest, on the held keys’ own notes.' },
      { id: 'arpOctaves', label: 'Within', min: 1, max: 7, def: 7, step: 1, showIf: (P) => arpeggio(P) || fusing(P), fmt: (v, P) => (v > 6.5 ? 'as the ring has them' : `${v.toFixed(0)} oct of the ${P && fusing(P) ? 'lightest' : 'key'}`),
        hint: 'How far above its key a primary may sound. As the ring has them: each at its Δ over the lightest’s times the key’s note, one ring’s own pitches, which can be far apart (the Ising model’s ε is three octaves over σ). Within a few octaves: a primary that would sound higher strikes a ring twice as large, or four times, so that it comes down by whole octaves until it is within reach, and the steps stay close together. In Fusion it is the answers that come down, to so many octaves over the lightest primary (and one that would sound above 4 kHz comes down in any case).' },
      { id: 'arpLength', label: 'Step length', min: 0.1, max: 8, def: 1, log: true, showIf: arpeggio, fmt: (v) => `${v.toFixed(2)} steps`,
        hint: 'How long each step rings before its damper comes down, in steps. Under 1: apart from one another. Over 1: each rings on under the ones after it, so that the primaries sound together. The pedal holds every damper off.' },
    ],
  },
  {
    title: 'The theory',
    params: [
      { id: 'theory', label: 'Family', type: 'select', perform: true, def: 'circle', options: FAMILIES,
        hint: 'Which family of theories the ring is made of; the sliders or the list under it pick one in it, and the Theory space view draws the family. Minimal models: every unitary theory with c < 1, by series and m (Friedan, Qiu and Shenker). Circle: a free boson living on a circle of radius R, its states a lattice of momenta and windings, every one with its tower of oscillations. Orbifold: the same boson with X and −X made one point, so the circle folds into a segment: half its states stay, and new twisted states, pinned at the segment’s two ends, join them. T, O, I: three isolated theories. With the circle and the orbifold they are every unitary theory with c = 1 (Eberhardt and Levine). Circle, gauged toward its orbifold: the circle’s ring with its reflection gauged part of the way, by the Gauge slider. Free fermions: the Ising model and the Dirac fermion, the two theories here that a mass takes off criticality and leaves free (Criticality). The rest run from below c = 1 to above it, so a theory met elsewhere is one of them too: the ℤ_k parafermions, by k; the N = 1 superconformal minimal models, by m; the W₃ minimal models, by p; the cosets SU(2)_k × SU(2)_l / SU(2)_(k+l) (Goddard, Kent and Olive), by k and l, of which l = 1 are the minimal models and l = 2 the N = 1 ones; the Ising model times a minimal model; and two tricritical Ising models side by side. Above c = 1 nothing is classified, and it is conjectured that no theory at all has c just above 1 (the lowest known is 8/7), so these are the known ones, not all. Generic: any theory of central charge c from 1 to 1000 (Central charge c), as far as what every theory has fixes it, the stress tensor’s family and its modular image; T + T̄ and Λ, both of that family, strike it. The family decides which settings there are: a setting of one kind of theory (a radius, a mass, a boundary) shows where it has something to do, whatever the sliders are at. A ringing key follows it: its ring becomes one of the new theory, holding the energy it holds (no new strike).' },
      { id: 'named', label: 'Named theory', type: 'select', def: 'none', options: [['none', '—'], ...NAMED_THEORIES.map(([key, name]) => [key, name])], showIf: (P) => !generic(P) && P.theory !== 'gauged',
        // (a shortcut, shared/shell.js: it lists the names in the family on show)
        sets: (key, P) => (isNamed(key) ? namedControls(key, P) : {}), shows: namedOf, offers: (key, P) => !isNamed(key) || namedControls(key, P).theory === P.theory,
        optionName: (key, P) => (isNamed(key) ? namedName(key, P) : null),
        hint: 'A shortcut to the theories with names of their own in the family on show, each with where it is in it: choosing one sets the controls below to it (in the ℤ_k parafermions the Ising model is k = 2, among the cosets k = l = 1; All c = 1 lists every named theory with c = 1). It sets nothing else (not the probe, as a preset does). It shows the name of the theory the controls name, or — where it has none here. In the plugins it is in the window only: no parameter of the plugin’s, so a host neither saves nor automates it, only the controls it sets.' },
      { id: 'below', label: 'c < 1 theory', type: 'select', slider: true, def: 'A3', options: MINIMALS, showIf: (P) => P.theory === 'allBelow',
        hint: 'Every unitary theory with 0 < c < 1, in order of c: the minimal models (Friedan, Qiu and Shenker), from the Ising model at c = ½ up, crowding under c = 1; at each m its A series, then D, then E where they are (Cappelli, Itzykson and Zuber), which share its c. The slider steps through all sixty, and the readout names each with its m, series and c. The Theory space view draws them, m across and series down, with the Kac table of the one chosen. No radius: the Radius and the mod wheel do nothing here.' },
      { id: 'one', label: 'c = 1 theory', type: 'select', def: 'circle', options: C1, showIf: (P) => P.theory === 'allOne',
        hint: 'Every unitary theory with c = 1 (Eberhardt and Levine): the free boson on a circle or on its orbifold, each at the radius the Radius slider sets, and the three isolated theories T, O and I. The Theory space view draws their moduli space.' },
      { id: 'above', label: 'c > 1 theory', type: 'select', slider: true, def: 'Z5', options: KNOWN.map(([id, name]) => [id, name]), showIf: (P) => P.theory === 'allAbove',
        hint: 'Every theory known with 1 < c < 3/2, in order of c: the slider walks up from the ℤ₅ parafermions at 8/7, the lowest known, to the Ising model times the m = 30 minimal models just under 3/2, and the readout names each with its c (those of one c in the order ℤ_k, N = 1, Ising ×, W₃, the cosets, tricritical Ising²). They are the members past c = 1 of the families below: the ℤ_k parafermions, the N = 1 minimal models, the Ising model times a minimal model, W₃(5, 6) and W₃(6, 7), the cosets SU(2)₃ × SU(2)₃ / SU(2)₆ and SU(2)₄ × SU(2)₃ / SU(2)₇, and tricritical Ising². Nothing there is classified, and it is conjectured that no theory at all has c just above 1, so these are the known ones, not all. The Theory space view draws them on an axis of c. No radius: the Radius and the mod wheel do nothing here.' },
      { id: 'isolated', label: 'Isolated theory', type: 'select', def: 'tetrahedral', options: ISOLATED, showIf: (P) => P.theory === 'isolated',
        hint: 'Which of the three isolated c = 1 theories: the self-dual circle’s SU(2) symmetry divided by the rotations of a regular solid, the tetrahedron, the octahedron or the icosahedron. They have no radius to move, and their lightest states are rotor ladders of that solid’s rotation axes.' },
      { id: 'fermion', label: 'Which fermion', type: 'select', def: 'ising', options: [['ising', 'The Ising model, a Majorana fermion: c = ½'], ['dirac', 'The Dirac fermion, the circle at R = √2: c = 1']], showIf: (P) => P.theory === 'fermions',
        hint: 'The two theories here that are free fermions, and stay free when a mass takes them off criticality (Criticality). The Ising model is one Majorana fermion: it is the first minimal model (m = 3) too, and has more here than along that family, the mass, its spin field σ and energy field ε struck into a warm ring, and ε at a pickup. The Dirac fermion is two of them: it is the circle at R = √2 too, held there, so it has everything the circle has, and the mass.' },
      { id: 'criticality', label: 'Criticality', type: 'select', def: 'critical', showIf: (P) => P.theory === 'fermions' && !closed(P),
        options: [['critical', 'Critical: no mass'], ['mass', 'With a mass'], ['massFlux', 'With a mass, and a flux through the ring']],
        offers: (v, P) => v !== 'massFlux' || P.fermion === 'dirac', shows: (P) => (P.criticality === 'massFlux' && P.fermion !== 'dirac' ? 'mass' : P.criticality),
        hint: 'Whether a mass takes the free fermion off its critical point. Critical: a conformal theory, which every Probe strikes, and which can be cut open or heard in its S-dual channel. With a mass: the Mass slider sets it, from 0, where the sound is the critical ring’s, out to either side; a strike heats the ring, a closed one, since a massive theory has no operators or boundary states built here. The Dirac fermion’s two masses are one each side of 0. With a mass, and a flux: the Dirac fermion with a flux through its ring. Of its two masses only ψ̄ψ keeps the charge that a flux twists, so it is the one on both sides (its sign makes no difference, a shift of X by a quarter turn of the circle).' },
      { id: 'series', label: 'Series', type: 'select', def: 'A', showIf: withSeries,
        options: [['A', 'A: each representation with itself'], ['D', 'D: from m = 5'], ['E', 'E: E₆, E₇, E₈ at m = 11, 12, 17, 18, 29, 30']],
        hint: 'How the minimal model’s representations pair into a theory, one of the ways Cappelli, Itzykson and Zuber found: A, every one with itself, at every m; D at every m ≥ 5 (at m = 5 the three-state Potts model); E₆, E₇ and E₈ only at m = 11 and 12, 17 and 18, 29 and 30. Where the series has no model at the m set, the nearest m it has plays, and the m readout shows which. For Ising × a minimal model, the minimal model’s series: the product pairs as it does.' },
      { id: 'm', label: 'm', perform: true, min: 3, max: 30, def: 3, step: 1, stops: mStops, showIf: withM,
        fmt: (v, P) => `m = ${P && withM(P) ? mOf({ ...P, m: v }) : Math.round(v)}`,
        hint: 'Which minimal model, N = 1 minimal model, or minimal model beside the Ising model. Minimal models: M(m + 1, m), with c = 1 − 6/m(m + 1), from the Ising model (m = 3, c = ½), the tricritical Ising model (4) and on, crowding up under c = 1 (Friedan, Qiu and Shenker). Each is made of finitely many Virasoro representations, the Kac table’s, h = ((m + 1)r − ms)² − 1 over 4m(m + 1), so every line is a whole multiple of one pitch: a chord. In every A model the states (r, r) stand at (r² − 1)/3 × the note, 1, 8/3, 5, 8, 35/3 … (as far as r ≤ m − 1 goes), the lightest, (2, 2), with Δ = 3/2m(m + 1) on the note; the rest stand far above them, the further the larger m. N = 1: theirs, the coset SU(2)_(m−2) × SU(2)₂ / SU(2)_m (Goddard, Kent and Olive), c = 3/2 − 12/m(m + 2): at m = 3 the tricritical Ising model (c = 7/10), at 4 the orbifold at R = √6 (c = 1), then from 81/70 at m = 5 crowding up under 3/2, with more light states the larger m (at 30, 676 representations, the lightest at Δ = 1/320); at even m the Ramond ground state is split in two. Ising ×: the minimal model beside the Ising model, c = ½ + c_m, from Ising² at m = 3 (c = 1, the orbifold at R = √2) up to under 3/2; each state is a pair, one from each, its Δ the sum. No radius: the Radius and the mod wheel do nothing here.' },
      { id: 'k', label: 'k', min: 2, max: 9, def: 5, step: 1, stops: true, fmt: (v) => `k = ${Math.round(v)}`, showIf: (P) => P.theory === 'parafermions',
        hint: 'Which ℤ_k parafermions (Fateev and Zamolodchikov): SU(2) at level k divided by its U(1), c = 2(k − 1)/(k + 2). k = 2 is the Ising model (c = ½), 3 the three-state Potts model (4/5), 4 the orbifold at R = √3 (c = 1); from 5, c = 8/7, the lowest known above 1, to 16/11 at 9 (at 10 it would reach 3/2). Their fields (l, m) have SU(2)_k’s string functions for characters (Gepner and Qiu), h = l(l + 2)/4(k + 2) − m²/4k up to whole numbers, so every line is a whole multiple of one pitch, and the lightest, the spin field, has Δ = (k − 1)/k(k + 2). No radius: the Radius and the mod wheel do nothing here.' },
      { id: 'p', label: 'p', min: 4, max: 6, def: 5, step: 1, stops: true, fmt: (v) => `p = ${Math.round(v)}`, showIf: (P) => P.theory === 'w3',
        hint: 'Which minimal model W₃(p, p + 1) of Zamolodchikov’s W₃ algebra, c = 2(1 − 12/p(p + 1)): p = 4 is the three-state Potts model (c = 4/5); 5 and 6 are W₃(5, 6) and W₃(6, 7), c = 6/5 and 10/7 (Fateev and Lukyanov’s characters), each with every representation paired with itself. Every Δ is a whole number over a common denominator, so every line is a whole multiple of one pitch. No radius: the Radius and the mod wheel do nothing here.' },
      { id: 'ck', label: 'Coset level k', min: 1, max: 4, def: 3, step: 1, stops: true, fmt: (v) => `k = ${Math.round(v)}`, showIf: (P) => P.theory === 'coset',
        hint: 'The cosets SU(2)_k × SU(2)_l / SU(2)_(k+l) (Goddard, Kent and Olive), c = 3kl(k + l + 4)/(k + 2)(l + 2)(k + l + 2), each with every representation paired with itself; k and l make one theory either way round. A level 1 makes the minimal model m = (the other level) + 2, from the Ising model at k = l = 1; a level 2 the N = 1 minimal model m = (the other) + 2, and at k = l = 2 the orbifold at R = √6 (c = 1); 3 and 3, c = 27/20, and 3 and 4, c = 22/15, are the others under c = 3/2. Every Δ is a whole number over a common denominator, so every line is a whole multiple of one pitch. No radius: the Radius and the mod wheel do nothing here.' },
      { id: 'cl', label: 'Coset level l', min: 1, max: 28, def: 3, step: 1, stops: lStops, fmt: (v, P) => `l = ${P && P.theory === 'coset' ? lOf({ ...P, cl: v }) : Math.round(v)}`, showIf: (P) => P.theory === 'coset',
        hint: 'The coset’s other level (see Coset level k): at k = 1 the minimal models m = l + 2, at k = 2 the N = 1 minimal models m = l + 2, at 3 and 4 the two cosets past them. At k = 3 l goes up to 4 and at k = 4 up to 3, where c reaches 3/2: past that the largest l under it plays, and the readout shows the l that plays.' },
      { id: 'charge', label: 'Central charge c', min: 1, max: 1000, def: 100, log: true, fmt: charge, showIf: generic,
        hint: 'The generic theory’s central charge. Every conformal field theory has its vacuum and the stress tensor’s family over it, the Virasoro descendants of the identity, and to be modular invariant it must have that family’s image under S too: a continuum of heavier primaries from Δ = (c − 1)/12 up, which hold almost all of its states when it is hot (Cardy). The generic theory has those two and nothing else, the part every theory of central charge c shares: at large c, Hartman, Keller and Stoica showed that any theory whose light states are no denser than this has its free energy, a theory with a gravity dual (its vacuum thermal AdS₃, its image the BTZ black hole). T + T̄ hears c only through ⟨h⟩/c. Cold, its lines c(k³ − k)/12 are all in proportion to c, so a cold ring sounds alike at every c (the strike sets the loudness); hot, ⟨h⟩ is Cardy’s, in proportion to c too. Between, at the self-dual temperature kT = 1/2π, 0.16 quanta, the vacuum and the black hole weigh alike at every c, and the crossover narrows as 1/c: the black hole’s share goes from 10 % to 90 % between 0.03 and 0.76 quanta at c = 1, between 0.13 and 0.20 at c = 10, and within 0.0004 quanta of 1/2π at c = 1000, Hawking and Page’s transition. Cold, the note itself, L₋₁’s line, is missing (L₋₁ kills the vacuum) and the lowest line is 2 × the note; it comes in with the black hole: at c = 1000 none at kT = 0.15 and about 17 dB under the sum at 0.17 (at the default Probe time), at c = 1 already 23 dB under at 0.1. Λ (Probe), the vacuum’s next operator, hears c in its shape: bright at small c, darker the larger c is. The Ring temperature sets the temperature, and the Theory space view draws the transition against c. Applies to ringing notes, gliding.' },
      { id: 'radius', label: 'Radius = 1/Radius', perform: true, min: 1, max: 8, def: 1.618034, log: true, fmt: (v, P) => { const r = P && onLine(P) ? lockedRational(v, lockOf(P)) : null; return r ? `R² = ${fraction(r)}` : `${v.toFixed(3)} √α′`; }, showIf: onLine,
        hint: 'The circle’s radius, in units of the self-dual radius √α′ (R = 1, where the boson has an SU(2) × SU(2) symmetry). The ring is sized so that its lightest state stays on the key’s note. Above R = 1 that state is a unit of momentum: the momentum states stay put at 1, 4, 9, 16 … × the note (a quantum rotor’s ladder), the oscillations rise as 2R² × the note and the windings as R⁴ ×. The slider goes from 1 up because R and 1/R are one theory (T-duality): below 1 momentum and winding change places, and the ring sounds as at 1/R. A rational R² puts every line on a whole multiple of one pitch, a chord; an irrational one makes a bell. On the orbifold the twisted states (Δ = ⅛) are the lightest up to R = 2, and everything else moves against them; R = 1 there is the circle at R = 2 (where the two lines meet), √2 two Ising models, √3 the ℤ₄ parafermions, 2 the four-state Potts model. The mod wheel moves it too, every ring together, and a Seaboard RISE’s XY pad. With Rational lock on, the ring sits on a rational theory, the one the slider is nearest (see there), and this readout shows its R² = p/q.' },
      { id: 'lock', label: 'Rational lock', type: 'select', def: 'off', options: LOCKS, showIf: onLine,
        hint: 'Locks the Radius onto the rational theories. On both lines the theory is rational exactly when R² is a fraction p/q (in lowest terms): then states with h̄ = 0 and h = pq extend its chiral algebra, and the circle has 2pq primaries. R = 1 (SU(2)₁) has 2, R² = 2 (the Dirac point) 4, R = 2 (the Kosterlitz–Thouless point) 8. With the lock at up to N primaries, the ring is always on one R² = p/q with 2pq ≤ N, and the Radius readout shows which: each holds a stretch of the slider’s travel, out to where it meets the next, the simpler ones longer, so the slider, the mod wheel and the XY pad step from one rational theory to the next and never stop between. A larger N holds more of them, closer together. R and 1/R are held alike. The Theory space view marks the rationals held and shows where the ring sits. Off: the radius is the slider’s, rational or not.' },
      { id: 'mass', label: 'Mass: off criticality', min: -4, max: 4, def: 0, step: 0.01, showIf: massOn,
        fmt: (v, P) => (Math.abs(v) < 0.005 ? 'critical' : `mL = ${(2 * Math.PI * Math.abs(v)).toFixed(2)}${P && branchOf(P) === 'ising' ? (v > 0 ? ', T > T_c' : ', T < T_c') : ''}`),
        hint: 'Takes the free fermion off its critical point: the Ising model, a free Majorana fermion, or the circle at R = √2, a free Dirac fermion (two of them). Each has a mass term, a relevant operator: the Ising model’s energy operator ε, the temperature’s distance from T_c, and on the Dirac point two, one each side (below). With it a fermion of momentum k round the ring has energy √(m² + k²) (k in units of 2π/L, whole or half), and nothing is scale invariant any more: the sound depends on how many correlation lengths ξ = 1/m go round the ring, mL, which the readout shows (the slider is mL/2π). Small, it is the critical theory with its lines a little bent; large, a gas of particles of mass m. The note stays on the lightest state. Ising above T_c (right): the note is one fermion at rest, and over it the fermion moving round the ring, √(m² + k²)/m × the note, crowding down toward the note as the ring grows, then pairs from 2 ×. Below T_c (left): the two ordered states of the spins, which tunnelling through each other splits by about e^(−mL), and the note is that splitting: everything else flies up out of hearing as the ring grows, and the note turns into a plain sine. The Dirac point’s two masses are the circle’s two scalars of Δ = 1 that open a gap and keep it free. Right: its winding operator cos(R X̃), one vacuum, and the note a fermion at rest, as Ising above T_c, with its antiparticle. Left: its momentum operator cos(2X/R), the mass ψ̄ψ that keeps the fermion’s charge, and two vacua, the note their tunnelling, as Ising below T_c. The right one breaks the symmetry a flux threads; the left one keeps it, so with a flux through the ring (Criticality) it is the mass on both sides, and the flux bends the tunnelling, the note going down as cos(πΦ/Φ₀) on a large ring and to silence at half a quantum, where the two vacua are one energy. The ring’s ground-state energy gives its effective central charge c_eff (with no flux), which falls from c to 0 as mL grows, and the Theory space view marks it. A strike heats the ring. The Spectral flow view draws the lines against the mass. A note’s own slide can move it too (A slide moves). Applies to ringing notes, gliding.' },
      { id: 'gauge', label: 'Gauge: the circle to its orbifold', min: 0, max: 1, def: 0, step: 0.01, showIf: gaugeOn,
        fmt: (v) => (v < 0.005 ? 'the circle' : v > 0.995 ? 'the orbifold' : `g = ${v.toFixed(2)}`),
        hint: 'Gauges the circle’s reflection X → −X part of the way, live: from the circle (0) to its orbifold at the same radius (1). The orbifold sums the circle over the ways a ℤ₂ gauge field can wind round the torus the ring sweeps out in time; Gauge weighs the three twisted ways by g, so the partition function is (1 − g) Z_circle + g Z_orbifold, modular invariant all the way (Ginsparg). As it rises, the states the reflection turns over fade, each counting 1 − g (the currents ∂X and ∂̄X at Δ = 1, and one of each pair of momentum and winding states), and the twisted sectors come in, each counting g: strings closed only up to the reflection, pinned at its two fixed points, at Δ = ⅛, 1⅛, 2⅛ …. The note stays the circle’s lightest state, so the twisted ground state at ⅛ comes in two octaves under it at R = 1 (where the note is Δ = ½), on it at R = 2 and over it past 2; and at R = 1 the orbifold is the circle at R = 2. A strike heats the ring, which holds no flux (the reflection takes Φ to −Φ). Rotation and the S-dual channel work as on the circle.' },
    ],
  },
  {
    title: 'The ring',
    params: [
      { id: 'shape', label: 'Shape', type: 'select', def: 'ring', showIf: shapeOn,
        options: [['ring', 'Ring: the theory on a circle'], ['strip', 'Open strip: a boundary at each end']],
        hint: 'Ring: the theory on a circle, as everywhere else here. Open strip: the ring cut open, a boundary condition at each end, a and b, and its states the open strings stretched between them (Cardy). One chiral algebra acts on a strip, its states have no spin, and they are those of the representations the two ends fuse to, n^i_ab copies of each, so a and b retune it: on the Ising model a strip with both ends up holds the identity’s states alone (2, 3, 4 … over the vacuum, its note the first of them), up and down ε’s (½ + N, a harmonic series), free at both ends the identity’s and ε’s, a harmonic series on ε’s line without its second. Its two ends are the End a and End b controls under it, each a boundary condition: a brane and its place, or a Cardy state. Each key’s strip is sized so its lightest state above its ground state is the key’s note, as a ring’s; where a brane’s position moves its strings, with its two branes together, so moving a brane moves the lines and not the key’s pitch. A strike warms it, and it cools as a ring does. It has no rotation and no flux, and both pickups hear it alike. It is there on the circle, the orbifold, the minimal models and the critical free fermions. On the circle and the orbifold its ends are D-branes, on the minimal models Cardy’s and Behrend, Pearce, Petkova and Zuber’s boundary states, the same a quench lets a ring go from. A ringing key follows it, holding its energy.' },
      { id: 'channel', label: 'Channel', type: 'select', def: 'direct', showIf: channelOn,
        options: [['direct', 'Direct: as struck, Z(τ)'], ['dual', 'S-dual: space and time swapped, Z(−1/τ)']],
        hint: 'Which of two channels of one partition function you hear. A ring at temperature T sweeps out a torus in imaginary time, its circumference one way and ħ/kT the other, and its partition function Z(τ) is modular invariant: turned on its side, τ → −1/τ, the torus is a ring at another temperature, with the same Z. S-dual plays that ring: the one at kT′ with kT × kT′ = 1/(2πΔ)², both in quanta of the note, Δ the note’s dimension. Hotter than the self-dual 1/(2πΔ) (0.32 quanta on the circle at R = 1, 1.27 on the Ising model, 2.9 on T), a ring is heard as a cold one, and colder as a hot one: a hard strike sounds plain and a soft one bright, and a held note brightens as it cools. Its lines are the ring’s own, at the strike’s loudness; only their shares change. Turning, each of its two halves goes to its own dual temperature, and the dual ring turns the other way. A quench is the ring between two copies of its boundary state, a cylinder, whose other channel is the open strip between them (Cardy’s condition): S-dual, you hear the strip with that boundary at both ends, at β̃ = 2π²/β, and a strip with one boundary at both ends as the quench of it; each sized as a ring or strip of its own is. In it a ring holds no flux (the dual of a flux is a twist in time, weights of both signs), so Flux through the ring is not there; and a strip has one boundary at both its ends, end a’s (with two different ones its closed channel’s weights can be negative), so end b’s controls are not. It shows where there is a dual to hear: a heated ring, a strip, and a quench where the theory has strips, at criticality (a mass breaks the symmetry). Applies to ringing notes.' },
      { id: 'braneA', label: 'End a: boundary condition', type: 'select', def: 'dirichlet', showIf: endsOn,
        options: [['dirichlet', 'Dirichlet: a brane at a point'], ['neumann', 'Neumann: a brane wrapped round the circle']],
        hint: 'The brane at a strip’s end a, on the circle and the orbifold (End b: boundary condition is the other’s). Dirichlet: a brane at a point of the target, the field X held there; Neumann: a brane wrapped round it, X left free and its dual held. Which two the ends are sets the strip’s states: two Dirichlet ends hold the strings stretched from one to the other, winding round the circle, two Neumann ends the same in the T-dual, and one of each half-integer modes, a harmonic series on half a level whatever the radius (see End b: boundary condition). On the orbifold both ends take this one’s kind. In the Ring view a tap on end a’s tag turns it to the other kind. A ringing strip follows it, holding its energy.' },
      { id: 'placeA', label: 'End a: place', type: 'select', def: 'zero', options: PLACES, showIf: (P) => opened(P) && branchOf(P) === 'orbifold',
        offers: placeOffered, shows: (P) => placeOf(P, 'placeA'),
        hint: `Where the brane at a strip’s end a stands. ${PLACE_HINT} A ringing strip follows it, holding its energy.` },
      { id: 'braneAtA', label: 'End a: brane position', min: 0, max: 180, def: 0, step: 1, showIf: (P) => endsOn(P) && placed(P, 'placeA'), fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'Where the brane at a strip’s end a stands, as the angle φ = X/R round the target (Neumann: its Wilson line θ round the dual circle), as the pickups’ places are angles round the ring: on the circle from 0° half way round it to 180°, on the orbifold along its segment, X = 0 to πR, where a free brane stands with its mirror image (End a: place). On the circle only the two ends’ angle apart counts (see End b: brane position). The Ring view draws it on a small dial of the target at the strip’s end a: drag the dial to move it. A ringing strip follows it, the brane gliding there and its lines with it.' },
      { id: 'cardyRA', label: 'End a: Cardy state r', min: 1, max: 29, def: 1, step: 1, showIf: cardyEndsOn,
        stops: (P) => { if (!cardyEndsOn(P)) return upTo(1, 29); const m = +theoryId(P).slice(1), g = graphOf(P); return upTo(1, g?.side === 'r' ? g.nodes : m - 1); },
        fmt: (v, P) => { if (!P || !cardyEndsOn(P)) return `r = ${Math.round(v)}`; const c = cardyOf({ ...P, cardyR: v, cardyS: P.cardySA }); return c.graph?.side === 'r' ? `node ${c.r} of ${c.graph.name}` : `r = ${c.r}`; },
        hint: 'With End a: Cardy state s, the boundary state at a strip’s end a on a minimal model: on the A series Cardy’s state of the Kac label (r, s), held to the Kac table; on the D and E series a node of the series’ graph and a Kac index on the other side of the table (Behrend, Pearce, Petkova and Zuber), which the readouts name. On Ising (m = 3), (1, 1) and (1, 3) are the spins held up or down and (1, 2) the free boundary; on the three-state Potts model (D, m = 5), with r = 1 the nodes 1, 3 and 4 of D₄ are the spins held in one state and node 2 the free boundary, and with r = 2 the outer nodes are the mixed boundaries and the middle the new one. Unlike a quench’s, on D and E (x, a) and (h_A − x, a) are different ends here: their strips with a third end differ. The strip holds every representation its two ends fuse to (see End b: Cardy state r). In the Ring view a tap on end a’s tag, or its ‹ ›, steps through them. A ringing strip follows it, holding its energy.' },
      { id: 'cardySA', label: 'End a: Cardy state s', min: 1, max: 30, def: 1, step: 1, showIf: cardyEndsOn,
        stops: (P) => { if (!cardyEndsOn(P)) return upTo(1, 30); const m = +theoryId(P).slice(1), g = graphOf(P); return upTo(1, g?.side === 's' ? g.nodes : m); },
        fmt: (v, P) => {
          if (!P || !cardyEndsOn(P)) return `s = ${Math.round(v)}`;
          const c = cardyOf({ ...P, cardyR: P.cardyRA, cardyS: v });
          return c.graph?.side === 's' ? `node ${c.s} of ${c.graph.name}` : c.graph ? `s = ${c.s}` : `s = ${c.s}: h = ${c.h}`;
        },
        hint: 'With End a: Cardy state r, the boundary state at a strip’s end a (see there). On the A series the readout gives its h_(r,s); (r, s) and (m − r, m + 1 − s) are one label and one end. A ringing strip follows it, holding its energy.' },
      { id: 'braneB', label: 'End b: boundary condition', type: 'select', def: 'dirichlet', showIf: (P) => endsOn(P) && !dualOn(P) && branchOf(P) !== 'orbifold',
        options: [['dirichlet', 'Dirichlet: a brane at a point'], ['neumann', 'Neumann: a brane wrapped round the circle']],
        hint: 'The brane at a strip’s other end, b, on the circle (End a: boundary condition is its end a’s). Both Dirichlet: the strings stretched from one point of the circle to the other, winding w times round it, h = R²(w + δ)² + N, δ = (φ_a − φ_b)/360° the two points’ angle apart as a fraction of a turn, each with its oscillations; both Neumann the same in the T-dual, (w + δ)²/R² + N, δ their Wilson lines’ difference over 360°. One of each: the field is held at one end and free at the other, its modes half-integers, h = 1/16 + K/2, a harmonic series on half a level whatever the radius. On the orbifold both ends take end a’s kind. A ringing strip follows it, holding its energy.' },
      { id: 'placeB', label: 'End b: place', type: 'select', def: 'zero', options: PLACES, showIf: (P) => opened(P) && branchOf(P) === 'orbifold' && !dualOn(P),
        hint: `Where the brane at a strip’s end b stands (see End a: place); both ends are of end a’s kind, Dirichlet or Neumann. A ringing strip follows it, holding its energy.` },
      { id: 'braneAtB', label: 'End b: brane position', min: 0, max: 180, def: 0, step: 1, showIf: (P) => endsOn(P) && !dualOn(P) && placed(P, 'placeB'), fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'Where the brane at a strip’s end b stands, as the angle φ = X/R round the target (Neumann: its Wilson line θ), as End a: brane position does for end a: on the circle from 0° half way round it to 180°, on the orbifold along its segment, where a free brane stands with its mirror image (End b: place). Only the two ends’ angle apart counts on the circle: moving one stretches the strings that wind one way round and shortens those that wind the other, so each pair of winding lines splits, one coming down and one going up, while the oscillations’ lines stay where they are; at 180° apart, half way round, the two shortest strings are equal and the ground state is two. The Ring view draws it on a small dial of the target at the ring’s end b: drag the dial to move it. A ringing strip follows it, the brane gliding there and its lines with it.' },
      { id: 'cardyRB', label: 'End b: Cardy state r', min: 1, max: 29, def: 1, step: 1, showIf: (P) => cardyEndsOn(P) && !dualOn(P),
        stops: (P) => { if (!cardyEndsOn(P)) return upTo(1, 29); const m = +theoryId(P).slice(1), g = graphOf(P); return upTo(1, g?.side === 'r' ? g.nodes : m - 1); },
        fmt: (v, P) => { if (!P || !cardyEndsOn(P)) return `r = ${Math.round(v)}`; const c = cardyOf({ ...P, cardyR: v, cardyS: P.cardySB }); return c.graph?.side === 'r' ? `node ${c.r} of ${c.graph.name}` : `r = ${c.r}`; },
        hint: 'With End b: Cardy state s, the boundary state at a strip’s end b on a minimal model, as End a: Cardy state r and s are its end a’s. The strip holds every representation the two fuse to, as many copies as their fusion number: (1, 1) at one end holds only the other end’s own representation. A ringing strip follows it, holding its energy.' },
      { id: 'cardySB', label: 'End b: Cardy state s', min: 1, max: 30, def: 1, step: 1, showIf: (P) => cardyEndsOn(P) && !dualOn(P),
        stops: (P) => { if (!cardyEndsOn(P)) return upTo(1, 30); const m = +theoryId(P).slice(1), g = graphOf(P); return upTo(1, g?.side === 's' ? g.nodes : m); },
        fmt: (v, P) => {
          if (!P || !cardyEndsOn(P)) return `s = ${Math.round(v)}`;
          const c = cardyOf({ ...P, cardyR: P.cardyRB, cardyS: v });
          return c.graph?.side === 's' ? `node ${c.s} of ${c.graph.name}` : c.graph ? `s = ${c.s}` : `s = ${c.s}: h = ${c.h}`;
        },
        hint: 'With End b: Cardy state r, the boundary state at a strip’s end b (see there). A ringing strip follows it, holding its energy.' },
      { id: 'flux', label: 'Flux through the ring', min: 0, max: 1, def: 0, step: 0.01, fmt: (v) => `Φ = ${v.toFixed(2)} Φ₀`, showIf: fluxOn,
        hint: 'A magnetic flux through the ring, in flux quanta Φ₀, for the boson’s winding symmetry: every state’s momentum m becomes m + Φ/Φ₀, as an electron’s on a ring threaded by a flux it never touches (Aharonov and Bohm; Byers and Yang). The momentum lines slide smoothly: each of 1, 4, 9, 16 … × the note splits in two, the states turning one way and the other, m² ± 2m·Φ/Φ₀ × the note above the ring’s new ground state, and the winding and oscillation lines stay put. At half a quantum the fields of odd winding are antiperiodic round the ring and the ladder is m(m + 1) × the note, 2, 6, 12, 20 …, each twice, the key’s own note gone into a second ground state; a whole quantum is the ring with no flux again (its states have each moved up one: m → m + 1). Spinning states spin by (m + Φ/Φ₀)n, not a whole number, so with the pickups apart the flux turns them too. The circle only, and the Dirac fermion, which is a circle: the orbifold’s reflection undoes the symmetry, and T, O, I and the theories with c ≠ 1 have no continuous symmetry to thread. On the Dirac fermion with a mass (Criticality: With a mass, and a flux) it bends the tunnelling between the two vacua (see Mass). Under a quench a Dirichlet brane holds the shifted momenta; a Neumann one has no boundary state with a flux through the ring, so it keeps the lines it has without one (the flux would not move them). A note’s own slide can move it too (A slide moves).' },
      { id: 'rotation', label: 'Rotation (rim speed)', perform: true, min: -1, max: 1, def: 0, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of v`, showIf: (P) => !opened(P) && !upright(P),
        hint: 'The ring turning, its rim at this fraction of the speed v of the waves on it (the theory’s speed of light). Its heat then goes preferentially into states that spin with it, e^(−β(E − ΩJ)): the left movers are at temperature T/(1 − Ω) and the right movers at T/(1 + Ω), the imaginary part of the torus’s τ₁. At the same energy the ring is colder, and lines whose states spin fast grow against the spinless ones near them; with the pickups apart, every spinning line reaches one pickup ahead of the other, which one set by the way it turns, the sign. A note’s own slide (MPE) turns its ring alone (with A slide moves on Rotation), adding up to 60 % of v to this sliding up the key and taking as much away sliding down (to 100 % either way in all): its lines keep their pitches, and its spinning ones swell and move across the stereo field, one way or the other as the ring turns. Toward 100 % (the ring stops a hair short of v, where β would be infinite) the movers turning against it freeze: only states with no part moving their way (h̄ = 0, or h = 0 turning the other way) keep any heat, chiral states of whole-number Δ, so the note itself fades unless its own state is one of them. A quenched ring’s states have no spin, so it does nothing to them.' },
      { id: 'ringTemp', label: 'Ring temperature', min: 0, max: 4, def: 0, step: 0.01, showIf: heatable,
        fmt: (v, P) => { if (!P || !vertexOn(P) || branchOf(P) !== 'orbifold') return quanta(v); const { h, hb } = vertexField(P), x = v * warmShare(h, hb); return x < v ? `${quanta(v)}, held at ${x.toFixed(1)}` : quanta(v); },
        hint: 'How hot the ring is before the probe strikes it, kT in quanta of the note; under a Primary strike, of the theory’s lightest state (the default primary’s note), so that every primary strikes the same ring, however heavy. 0: its vacuum. Warm, T + T̄ also reaches the note itself (2k⟨h⟩ joins c(k³ − k)/12, the theory’s own heat in ⟨h⟩), and every line grows on its low side, where the ring gives back as well as takes; on the circle the modulus and the primaries hear the lattice of momenta in their lines, the lightest operator’s at odd multiples of its own dimension. On the orbifold an operator also reaches the twisted states the heat fills: the twist field σ takes each state of the circle’s lattice to a twisted one and back, its lines at ⅛ + K less that state’s momentum and winding energy (the double cover’s torus correlator: Dixon, Friedan, Martinec and Shenker), τ, σ excited by half a quantum each way, at the same lines with other shares, and the cosines and the modulus move the twisted states by whole dimensions. On the Ising model σ and ε hear its fermion’s states in each spin structure (Di Francesco, Saleur and Zuber): σ at ⅛, ⅞, 1⅛, 1⅞ …, ε at whole dimensions. It shows where the warm sound is computed: under T + T̄ in every theory, and under Λ on the generic theory; every probe on the circle; on the orbifold the modulus, the lightest operator, σ and τ (τ’s ring held at 1.5 quanta of its own note at most, which only the Primaries keyboard reaches), and the cosines with h and h̄ up to 3/2 (from 1.1 up to there the ring is held colder and colder, as the readout says, so that a Radius that takes one past 3/2, to a cold ring, cools it on the way); on the Ising model of the free fermions (Family) σ and ε. Elsewhere, a minimal model’s primaries among them, an operator strikes a cold ring, since a warm one needs its matrix elements between every pair of states the heat fills (the theory’s structure constants and torus conformal blocks: the other minimal models next); Heat and a Quench set their own temperature. A pickup away from the strike hears a warm ring’s lines less than one at it, and the less the heavier the operator: heat screens an operator’s correlations round the ring, by about e^(−4πh̄Tx) a distance x along its light cone, so on a hot ring a heavy primary heard far from the strike can fall silent where a light one still sounds (T + T̄ and a chiral current, h̄ = 0, are not screened). On a turning ring this is the kT of its hotter movers, those turning with it, so the ring’s heat stays finite all the way to 100 %. On the generic theory it crosses the Hawking–Page point at 1/2π, 0.16 quanta (on a ring at rest), where the black hole forms and the note itself comes in, the more sharply the larger c (Central charge c). On the Primaries keyboard (Mode) it is in quanta of the Ring note (Δ = 1), one temperature for the one ring, whichever key strikes it.' },
      { id: 'cooling', label: 'Cooling time', perform: true, min: 0.2, max: 20, def: 1.5, log: true, fmt: seconds,
        hint: 'How long the ring takes to give its heat away while its key is held: its energy falls as e^(−t/τ), and the ring stays in equilibrium as it cools. A heavy state’s share falls faster than a light one’s: as the ring gets cold a line’s power goes as the energy to the power Δ/Δ_gap, so the overtones die first and the note ends on its lightest line alone. A quenched ring cools the same way, staying the boundary state’s as its energy falls. Under an operator probe each line’s power falls as e^(−(f/f_note)·t/τ), at a rate in proportion to its frequency (a constant Q), so there too the overtones go first. On the Primaries keyboard (Mode) τ is a line at the Ring note’s, e^(−(f/f₁)·t/τ), so that every line of the one ring falls at the rate its frequency gives, whichever key struck it.' },
    ],
  },
  {
    title: 'The key',
    params: [
      { id: 'probe', label: 'Probe', type: 'select', perform: true, def: 'heat', showIf: (P) => !opened(P) && !closed(P) && !massOn(P) && !gaugeOn(P),
        options: [['heat', 'Heat: the strike warms the ring'], ['energy', 'Energy density T + T̄'], ['modulus', 'The modulus ∂X∂̄X (Σ JᵃJ̄ᵃ on T, O, I)'], ['lightest', 'The lightest operator'], ['quench', 'Quench: let go from a boundary state'], ['primary', 'Any primary: the operator you choose'], ['lambda', 'Λ = (TT) − 3∂²T/10, the vacuum’s next']],
        // (a page lists what the theory has, the lightest operator and any primary as one entry: shared/shell.js offers)
        offers: probeOffered, shows: probeShown, optionName: probeNamed,
        hint: 'What a strike does to the ring; the list offers what the theory has. Heat: it leaves energy, which the ring shares out in equilibrium, and you hear every state as loud as the heat it holds. The others are a local operator, struck into the ring at one point: you hear the states it makes, each line at an energy the ring takes from it (or, hot, gives to it), as loud as the energy that carries. T + T̄, the energy density, is in every theory: from a cold ring the Virasoro modes, lines at 2, 3, 4 … × the note (the note itself a missing fundamental). Its modes L_k move every state up by exactly k quanta, so in every theory its lines are this harmonic series, each as strong as ⟨[L_k, L₋ₖ]⟩ = 2k⟨h⟩ + c(k³ − k)/12, which only c and the ring’s mean ⟨h⟩ set: warm or cold it sounds nearly the same in every theory, as conformal symmetry says it must, and c only scales every line together. Λ = (TT) − (3/10)∂²T, last in the list, is in every theory too: the vacuum’s next operator after T, at level 4. Its strength is not c times a number but c(5c + 22)/10, and on the ring it carries some of T with it, (5c + 22)/60 of it, so c shapes its sound: on a cold ring line k is c(5c + 22)/10 · C(k + 3, 7) + c(5c + 22)²/7200 · C(k + 1, 3), its own lines growing as k⁷ and T’s as k³ (the note missing as T + T̄’s), so that it sounds bright at small c and darker the larger c is, close to T + T̄ by c = 1000. Warm on the generic theory, in both its saddles (the vacuum’s and the black hole’s, How it works); elsewhere it strikes a cold ring (under a Flux, the circle’s ground state). The modulus, on the c = 1 theories only: on the circle and the orbifold ∂X∂̄X, the exactly marginal operator that moves the radius; on T, O and I, which nothing moves, their one marginal operator Σ JᵃJ̄ᵃ, marginal but not exactly. Cold, its lines are T + T̄’s with their spins spread. The minimal models and the theories past c = 1 have no marginal operator, so the list has no modulus for them. A primary: by default the lightest, which follows the radius (cos(X/R) on the circle; on the orbifold the twist field σ, the lightest up to R = 2; on T, O and I fields of Δ = 1/18, 1/32, 1/50, whose next line is 19, 33 or 51 × the note, out of reach of all but the shortest probe, so the note is a plain sine), or any other the Named primary list and the controls under it pick: its own family over the vacuum, its Δ on the note and lines 1/Δ notes apart (the lightest at R = 1: odd harmonics). Quench: the ring is held in a boundary state, the same boundary condition all round it, and let go (Calabrese and Cardy’s global quench): you hear the states that boundary state holds, only spinless ones (so the pickups hear it in the middle), each as loud as the energy it holds, the strike’s energy setting how smoothed the state is as it sets heat’s temperature. On the circle it is a brane at a point, which holds the momentum ladder, 1, 4, 9, 16 … × the note, each with paired oscillations 4R² × the note apart (above R = 1), or one wrapped round it (Boundary condition); on the orbifold a brane stuck at one of its ends, which adds the twisted states at Δ = ⅛, ⅛ + 1, ⅛ + 2 …, or free to stand anywhere along it (Place). On a minimal model it is a Cardy state (Cardy state r and s: on the D and E series a node of their graph and a Kac index, Behrend, Pearce, Petkova and Zuber’s), the identity’s by default, which holds spinless primaries j at Δ = 2(h_j + N) (on the A series every one, weighed by S₀ⱼ); on every theory past c = 1, the identity’s (on Ising × a minimal model the two models’ together). T, O and I have no boundary state here, so the list has no Quench for them. A ringing key follows it: its ring becomes the new probe’s, holding the energy its lines hold (no new strike). A mass, a gauged circle and an open strip are heated, so there is no list there. The generic theory has no operator beyond its vacuum’s family, and its primaries are a continuum, not states Heat could sound one by one, so the list offers T + T̄ and Λ alone.' },
      { id: 'namedPrimary', label: 'Named primary', type: 'select', def: 'lightest', options: NAMED_PRIMARIES,
        // (a shortcut, shared/shell.js, as Named theory is: it lists the theory’s primaries, and sets the controls under it)
        sets: setsPrimary, shows: namedPrimaryOf, offers: offersPrimary, optionName: namePrimary,
        showIf: (P) => !mirroring(P) && (asked(P) === 'lightest' || asked(P) === 'primary'),
        hint: 'Which primary a Primary strike puts into the ring, by name where it has one, each with its weights h and h̄. The lightest is the default: cos(X/R) on the circle, whatever its radius; on the orbifold the twist field σ, which is the lightest up to R = 2 and stays the one that strikes past it. On the circle also a unit of momentum, e^(iX/R), of winding, e^(iRX̃), or of both, of spin 1 (at R = 1 the SU(2) current J⁺), and any vertex operator through Momentum m and Winding n; on the orbifold the cosines of the first two, and the twist fields σ and τ. Elsewhere the theory’s primaries in order of Δ, the first the lightest, with their symbols where they have them (the Ising model’s σ and ε; the tricritical Ising model’s σ, ε, σ′, ε′ and ε″; the three-state Potts model’s σ, ε, Z, X and Y, and its W₃ current), and on the A series their Kac labels φᵣ,ₛ. A click on a cell of the Kac table in Theory space, or on a state in States, chooses that primary too. It sets the controls under it and nothing else. In the plugins it is in the window only: no parameter of the plugin’s, so a host saves the controls it sets.' },
      { id: 'twist', label: 'Operator', type: 'select', def: 'untwisted', showIf: twistOn,
        options: [['untwisted', 'A vertex operator: momentum m, winding n'], ['sigma', 'The twist field σ: h = h̄ = 1/16'], ['tau', 'The excited twist field τ: h = h̄ = 9/16']],
        hint: 'Which primary a Primary strike puts into the orbifold. A vertex operator, the cosine of the circle’s with momentum m and winding n (the two below), which the orbifold keeps; or a twist field, which takes the boson to the other side of one of the segment’s ends and back: σ, the lightest (h = h̄ = 1/16, Δ = ⅛ on the note), or τ, σ excited by half a quantum each way (h = h̄ = 9/16). A ringing key follows it, holding the energy its lines hold.' },
      { id: 'momentum', label: 'Momentum m', min: -6, max: 6, def: 1, step: 1, stops: true, showIf: vertexOn,
        fmt: (v, P) => { const m = Math.round(v); if (!P || !vertexOn(P)) return `m = ${m}`; return `m = ${m}: h = ${vertexField({ ...P, momentum: v }).h.toFixed(3)}`; },
        hint: 'With Winding n, the vertex operator a Primary strike puts into the ring, e^(i(mX/R + nRX̃)): it gives the ring m units of momentum round the circle and winds it n more times. Its weights are h = (m/R + nR)²/4 and h̄ = (m/R − nR)²/4, Δ = m²/2R² + n²R²/2 on the note, and its spin mn: an operator with both turns the pickups’ image to one side, the more so the larger mn. Its lines, cold, are its family, Δ + N over the note, 1/Δ notes apart, each of spins from mn − N to mn + N. Hot (the Ring temperature), on the circle, the ring’s own momenta and windings join, from the lattice’s ensemble. m = n = 0 is the identity, whose family’s first operator with a sound is T + T̄, and that strikes. The readout gives its h at the ring’s radius, and Winding n’s its h̄. A ringing key follows it, holding the energy its lines hold.' },
      { id: 'winding', label: 'Winding n', min: -6, max: 6, def: 0, step: 1, stops: true, showIf: vertexOn,
        fmt: (v, P) => { const n = Math.round(v); if (!P || !vertexOn(P)) return `n = ${n}`; return `n = ${n}: h̄ = ${vertexField({ ...P, winding: v }).hb.toFixed(3)}`; },
        hint: 'With Momentum m, the vertex operator a Primary strike puts into the ring (see Momentum m). The two readouts give its weights at the ring’s radius, h with Momentum m and h̄ with Winding n, each set by both. A ringing key follows it, holding the energy its lines hold.' },
      { id: 'primary', label: 'Primary', min: 1, max: 48, def: 1, step: 1, showIf: listedOn,
        stops: (P) => upTo(1, listedOn(P) && primaryList.of ? Math.max(1, Math.min(48, listOf(P).length)) : 48),
        fmt: (v, P) => {
          const k = Math.round(v), list = P && primaryList.of ? listOf(P) : null;
          if (!list || !list.length) return `№ ${k}`;
          const f = list[Math.min(k, list.length) - 1];
          return `№ ${Math.min(k, list.length)}: ${weights(f)}`;
        },
        hint: 'Which primary a Primary strike puts into the ring, counted from the lightest: 1 is the lightest, and up from there in order of Δ (then of spin), as far as 48 or the theory’s last: the slider has a stop for each, and goes no further. Named primary names them, and a click on a cell of the Kac table (Theory space) or on a state (States) chooses one. On a minimal model they are its Virasoro primaries, the pairs of its modular invariant (the D and E series have some with spin, h ≠ h̄); on T, O and I their Virasoro primaries, found from their states; past c = 1 the primaries of each theory’s chiral algebra; where a family crosses c = 1 on a point of the orbifold, that point’s twist fields, its modulus and its cosines, each once. Its lines, cold, are its family, Δ + N over the note, of spins h − h̄ + a − b: a primary with spin turns the pickups’ image to one side. A ringing key follows it, holding the energy its lines hold.' },
      { id: 'brane', label: 'Boundary condition', type: 'select', def: 'dirichlet', showIf: braneOn,
        options: [['dirichlet', 'Dirichlet: a brane at a point'], ['neumann', 'Neumann: a brane wrapped round the circle']],
        hint: 'Which brane a quench lets the ring go from, on the circle and the orbifold. Dirichlet: the field X held at one point all round the ring, which holds every momentum m and none of the windings: the ladder 1, 4, 9, 16 … × the note (Δ = m²/2R²), each with paired oscillations 4R² × the note apart above it. Neumann: X left free and its dual held instead, which holds every winding n and none of the momenta: Δ = n²R²/2, its lowest line R⁴ × the note up to R = 2 (past it the first oscillation’s, 4R²), so the note itself is gone and the sound is high, 2 octaves up by R = 1.41 and 4 by R = 2. R and 1/R are one theory, and Neumann at R is Dirichlet at 1/R: at R = 1 the two sound alike. On an open strip its ends are End a and End b, in The ring. A ringing key follows it, holding its energy.' },
      { id: 'place', label: 'Place', type: 'select', def: 'zero', options: PLACES, showIf: (P) => braneOn(P) && branchOf(P) === 'orbifold', offers: placeOffered, shows: (P) => placeOf(P, 'place'),
        hint: `Where the brane a quench lets the orbifold’s ring go from stands. ${PLACE_HINT} A ringing key follows it, holding its energy.` },
      { id: 'braneAt', label: 'Brane position', min: 0, max: 180, def: 0, step: 1, showIf: (P) => braneOn(P) && branchOf(P) === 'orbifold' && placed(P, 'place'), fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'Where the brane stands on the target, as the angle φ = X/R round it from X = 0 (Neumann: the Wilson line it carries, θ, round the dual circle), from 0° to 180°: as the pickups’ places are angles round the ring, a brane’s is an angle round the circle the field X lives on, whatever its radius. The orbifold’s segment runs from 0° to 180°, X = 0 to πR, its two fixed points at the ends. A free brane stands on it with its mirror image: it holds no twisted state, and momentum m (Neumann: winding) by cos²(mφ): at 90°, halfway, only the even ones, the ladder 4, 16, 36 … × the note, two octaves up; at 60°, a third of the way, every third at full strength and the others at a quarter; at either end all of them, the brane and its image one on the other. A brane stuck there, half of one, with the twisted states, is Place’s to choose. The Ring view draws it on a small dial of the target in the ring’s middle: drag the dial to move it. A ringing key follows it, the brane gliding there.' },
      { id: 'cardyR', label: 'Cardy state r', min: 1, max: 29, def: 1, step: 1, showIf: cardyOn,
        stops: (P) => { if (!cardyOn(P)) return upTo(1, 29); const m = +theoryId(P).slice(1), g = graphOf(P); return upTo(1, g?.side === 'r' ? g.nodes : m - 1); },
        fmt: (v, P) => { if (!P || !cardyOn(P)) return `r = ${Math.round(v)}`; const c = cardyOf({ ...P, cardyR: v }); return c.graph?.side === 'r' ? `node ${c.r} of ${c.graph.name}` : `r = ${c.r}`; },
        hint: 'With Cardy state s, the boundary state a quench lets a minimal model go from. On the A series it is Cardy’s state of the Kac label (r, s), Σ_j S_(r,s)j/√S₀ⱼ |j⟩⟩ (held to the Kac table, 1 ≤ r ≤ m − 1). It holds representation j’s states weighed by S_(r,s)j²/S₀ⱼ: (1, 1), the identity’s, holds every one, and its lowest line is the note; another can hold some more strongly, some less and some not at all. On Ising (m = 3), (1, 1) and (1, 3) are the spins held all up or all down, and (1, 2) is the free boundary, which holds no σ: its lowest line is ε’s, 8 × the note, three octaves up. On the D and E series one of the two is a node of the series’ graph, its Dynkin diagram, and the other a Kac index on the other side of the table (Behrend, Pearce, Petkova and Zuber); which is which depends on m, and the readouts say. Node 1, at the end of the longest leg, with 1 for the other, is the identity’s. On the three-state Potts model (D, m = 5) s is a node of D₄: with r = 1, nodes 1, 3 and 4 are the spins held in one of the three states (they sound alike), and node 2, the middle, is the free boundary, which holds no spin field: its lowest line is ε’s, 6 × the note; with r = 2 the outer nodes are the mixed boundaries, the spins kept out of one state, and the middle the new boundary condition Affleck, Oshikawa and Saleur found. A ringing key follows it, holding its energy.' },
      { id: 'cardyS', label: 'Cardy state s', min: 1, max: 30, def: 1, step: 1, showIf: cardyOn,
        stops: (P) => { if (!cardyOn(P)) return upTo(1, 30); const m = +theoryId(P).slice(1), g = graphOf(P); return upTo(1, g?.side === 's' ? g.nodes : m); },
        fmt: (v, P) => {
          if (!P || !cardyOn(P)) return `s = ${Math.round(v)}`;
          const c = cardyOf({ ...P, cardyS: v });
          return c.graph?.side === 's' ? `node ${c.s} of ${c.graph.name}` : c.graph ? `s = ${c.s}` : `s = ${c.s}: h = ${c.h}`;
        },
        hint: 'With Cardy state r, the boundary state a quench lets a minimal model go from (see Cardy state r). On the A series (r, s) is a Kac label, held to the table (1 ≤ s ≤ m), and the readout gives its h_(r,s); (r, s) and (m − r, m + 1 − s) are one label and one boundary state. On the D and E series one of the two is a node of the series’ graph, which the readout names, and the other a Kac index. A ringing key follows it, holding its energy.' },
      { id: 'pulse', label: 'Probe time', min: 0.01, max: 0.2, def: 0.06, log: true, fmt: periods, showIf: probing,
        hint: 'How long the operator acts at a strike, a Gaussian pulse this wide, in periods of the key’s note (each key’s ring is sized to its note, so every key hears the same pulse): it reaches lines up to about 1/(2πτ) × the note, each weighed by e^(−(2πfτ)²) in power. Short: bright, many lines. Long: only the lowest. On the Primaries keyboard (Mode) it is in periods of the Ring note instead, one pulse for the one ring: it reaches lines up to about 1/(2πτ) × the Ring note whichever key struck, Δ times as many of a key’s own periods. A ringing key follows it, gliding, its lines holding the energy they hold.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys strike (a MIDI keyboard’s velocity does the same): the strike leaves the energy of the hardest one times its square, as a mallet’s kinetic energy goes.' },
      { id: 'energy', label: 'Strike energy (hardest)', min: 0.5, max: 16, def: 6, log: true, fmt: quanta,
        hint: 'The energy the hardest strike leaves in the ring, in quanta of its lightest state (h × the key’s note). The ring shares it out as heat: its temperature is the one whose mean energy that is. A quarter of a quantum: the lightest states hold most of it, and the key’s own line is most of the sound, a plain note. More: heavier states join, each line as loud as the energy its states hold, and the note brightens; past about 8 quanta the key’s own line is under 5 % of the sound and the note melts into the crowd of lines. Under an operator probe it is the energy the probe leaves, shared among its lines as their spectrum gives, so it sets the loudness and not the colour. Under a quench it sets the colour as heat does: the more energy, the less smoothed the boundary state and the higher its states reach.' },
      { id: 'press', label: 'Heater (full press)', min: 0.5, max: 16, def: 6, log: true, fmt: quanta,
        hint: 'Pressing into a held key turns on a heater under its ring: it holds the energy a strike as hard as the press would leave, a full press this much, reached in 0.1 s. It never cools a ring that is hotter. Under an operator probe it keeps striking: the lines hold at that energy, partly fresh, and so brighter than a strike left to cool. A quenched ring it holds as it holds a heated one.' },
      { id: 'damper', label: 'Damper (key up)', min: 0.02, max: 2, def: 0.15, log: true, fmt: seconds,
        hint: 'How fast the ring cools once its key comes up: the energy falls as e^(−t/τ) with this τ. The pedal keeps the dampers off.' },
    ],
  },
  {
    title: 'The pickups',
    params: [
      { id: 'pickupLink', label: 'Pickups', type: 'select', def: 'independent', options: LINKS, hint: LINK_HINT },
      { id: 'pickupL', label: 'Left pickup', min: 0, max: 180, def: 0, step: 1, fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'Where the left pickup sits round the ring from the strike point, the other way round from the right. A struck ring rings as a drum does: a line whose states spin by ±s reaches a pickup θ away as cos sθ, so a pickup on a line’s node hears none of it, and spinning lines arrive turned. Each pickup is levelled, so moving it changes what it hears, not how loud. A heated or quenched ring holds its states each at a phase of its own, so there only how far apart the two pickups are matters, Left and Right together. With both at 0° they are one pickup at the strike: mono.' + LINKED_NOTE },
      { id: 'pickupR', label: 'Right pickup', min: 0, max: 180, def: 30, step: 1, fmt: (v) => `${v.toFixed(0)}°`, showIf: independent,
        hint: 'Where the right pickup sits round the ring from the strike point. A state of spin s (momentum s round the ring) reaches it turned by s·θ, a twisted torus (the real part of τ₁): spinless lines sound in the middle and spinning ones spread across the stereo field, more as they spin faster; a line whose states come in pairs of spin ±s stands round a struck ring as cos sθ, silent on its nodes (at 90° the energy density’s odd lines). Each pickup is levelled, so it is as loud wherever it sits. A quench holds only spinless states, so it is mono wherever the pickups are.' },
      { id: 'readL', label: 'Left reads', type: 'select', def: 'o', options: READS, showIf: probing, hint: READ_HINT('left') + LINKED_NOTE },
      { id: 'readR', label: 'Right reads', type: 'select', def: 'o', options: READS, showIf: (P) => probing(P) && independent(P), hint: READ_HINT('right') },
      { id: 'earL', label: 'Left operator', type: 'select', def: 'same', options: EARS, showIf: earOn, offers: earOffered, shows: earShown('earL'), optionName: earName('L'), hint: EAR_HINT('left') + LINKED_NOTE },
      { id: 'earR', label: 'Right operator', type: 'select', def: 'same', options: EARS, showIf: (P) => earOn(P) && independent(P), offers: earOffered, shows: earShown('earR'), optionName: earName('R'), hint: EAR_HINT('right') },
      { id: 'lightCone', label: 'Light cone (slowed)', min: 0, max: 4, def: 0.6, step: 0.05, showIf: spreading,
        fmt: (v) => (v < 0.025 ? 'at v: too fast to hear' : `${v.toFixed(2)} s to opposite pickups`),
        hint: 'How a quench spreads between the pickups, slowed so that it can be heard. Let go from a boundary state, the ring holds pairs of quasiparticles leaving every point at once, one each way at the speed of light v, so two points r apart are uncorrelated until the pair from halfway between them reaches both, at t = r/2v, and correlated after, over a front as wide as τ₀ (Calabrese and Cardy). At the ring’s own v that takes at most a quarter of its light time, a fraction of the note’s period, too fast to hear: this is the time the front takes to reach pickups opposite each other, slowed, and 0 plays it at v, at once. With the pickups apart a quench starts wide, each line at a phase of its own between the ears, and draws into the middle as the front reaches them: sooner the closer they are, and over a longer while the softer the quench (its τ₀ the longer). With the pickups together it is in the middle throughout. A quench heard as struck only: in its S-dual channel it is a strip, which has no light cone.' },
    ],
  },
  {
    title: 'MPE', // (the page has it as Slide’s own choices in MPE and faders: shared/moves.js; the plugin as a group)
    empty: 'On this theory a note’s own slide (MPE) turns its ring alone: sliding up the key one way, sliding down it the other, up to 60 % of v on top of the Rotation. On the circle, and on the free fermions with a mass, A slide moves here chooses what else it can move: a flux through the ring, or the mass.',
    params: [
      { id: 'slideTo', label: 'A slide moves', type: 'select', def: 'spin', options: [['spin', 'Rotation: the ring turns'], ['flux', 'Flux: through the ring'], ['mass', 'Mass: off criticality']],
        showIf: (P) => slideTargets(P).length > 1, offers: (v, P) => slideTargets(P).includes(v), shows: slideTarget,
        hint: 'What a note’s own slide does to its ring alone (MPE: a Seaboard’s or a host’s per-note slide), from where the finger lands: sliding up the key one way, sliding down it the other. It offers what the theory has, and shows only where that is more than the rotation. Rotation: it turns the ring, adding up to 60 % of v to the Rotation at the key’s top end and taking as much away at its bottom, so that from rest the ring turns one way or the other, its spinning lines swelling and moving across the stereo field, toward one side or the other. Flux, on the circle (and on the Dirac fermion, with a mass where Criticality gives it a flux too): it threads up to half a flux quantum more through the ring than Flux through the ring does sliding up, and as much less sliding down, the momentum lines sliding apart (under the mass, the note bending down to silence); a flux and its opposite give one spectrum (Φ → −Φ is the charge conjugate), so with no Flux set the two ways sound alike. Mass, on the free fermions with a mass: it adds up to 2 to the Mass’s mL/2π at the key’s top end and takes as much away at its bottom, on the Ising model toward T > T_c and toward T < T_c, so that a ring below T_c slides up through it (heated) and one above it slides down through it. Chosen on one theory and kept on another that lacks it, the slide turns the ring.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.25, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

// the page's alone, not the engine's nor the plugins': the computer keys' velocity, and the Named theory and Named
// primary lists (they set the theory's and the probe's controls)
export const PAGE_ONLY = ['velocity', 'named', 'namedPrimary'];
export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

// The special points of the catalog (Ginsparg, Applied conformal field theory, fig. 14), in
// radii where the self-dual point is R = 1 (his r × √2). The isolated theories have no radius:
// there the radius and the mod wheel change nothing.
// The presets, under a heading each in the Presets menu (group).
const under = (group, list) => list.map((pr) => ({ ...pr, group }));
export const PRESETS = [
  ...under('Central charge 1: the catalog', [
    { name: 'Golden radius: a bell', p: {} },
    { name: 'Self-dual point: SU(2) × SU(2)', p: { radius: 1 } },
    { name: 'N = 2 superconformal point', p: { radius: 1.224745 } },
    { name: 'Dirac fermion', p: { radius: 1.414214 } },
    { name: 'Kosterlitz–Thouless point', p: { radius: 2 } },
    { name: 'Large radius: a quantum rotor', p: { radius: 6 } },
    { name: 'Ising²: two Ising models', p: { theory: 'orbifold', radius: 1.414214 } },
    { name: 'ℤ₄ parafermions', p: { theory: 'orbifold', radius: 1.732051 } },
    { name: 'Four-state Potts model', p: { theory: 'orbifold', radius: 2 } },
    { name: 'Tetrahedral: SU(2)₁ / T', p: { theory: 'isolated', isolated: 'tetrahedral' } },
    { name: 'Octahedral: SU(2)₁ / O', p: { theory: 'isolated', isolated: 'octahedral' } },
    { name: 'Icosahedral: SU(2)₁ / I', p: { theory: 'isolated', isolated: 'icosahedral' } },
  ]),
  ...under('Below c = 1, and past it', [
    // c < 1: the minimal models; past c = 1: the known theories there
    { name: 'Ising model: c = ½', p: { theory: 'minimal', series: 'A', m: 3 } },
    { name: 'Tricritical Ising model: c = 7/10', p: { theory: 'minimal', series: 'A', m: 4 } },
    { name: 'Three-state Potts model: c = 4/5', p: { theory: 'minimal', series: 'D', m: 5 } },
    { name: 'E₈ minimal model, m = 29: c = 144/145', p: { theory: 'minimal', series: 'E', m: 29 } },
    { name: 'ℤ₅ parafermions: c = 8/7', p: { theory: 'parafermions', k: 5 } },
    { name: 'N = 1 minimal model, m = 5: c = 81/70', p: { theory: 'superconformal', m: 5 } },
    { name: 'W₃ minimal model W₃(5, 6): c = 6/5', p: { theory: 'w3', p: 5 } },
    { name: 'Ising × tricritical Ising: c = 6/5', p: { theory: 'ising', series: 'A', m: 4 } },
  ]),
  ...under('Heat, and the wheel', [
    { name: 'White hot: the note melts', p: { radius: 1, energy: 16, cooling: 3 } },
    { name: 'Rational radii: the wheel walks the rational theories', p: { lock: 'n24', cooling: 6 } },
  ]),
  ...under('Primaries as keys', [
    // Mode: Primaries (2dcft-keys.h): one ring, the theory's primaries on the keys from middle C up
    { name: 'Primaries: the Ising model’s three keys, 𝟙, σ and ε', p: { mode: 'primaries', theory: 'minimal', series: 'A', m: 3 } },
    { name: 'Primaries: the tricritical Ising model’s six keys', p: { mode: 'primaries', theory: 'minimal', series: 'A', m: 4 } },
    { name: 'Primaries: the three-state Potts model’s eight keys', p: { mode: 'primaries', theory: 'minimal', series: 'D', m: 5 } },
    { name: 'Primaries: the circle at R² = 3/2, six keys', p: { mode: 'primaries', radius: 1.224745 } },
    { name: 'Primaries: Ising², six keys', p: { mode: 'primaries', theory: 'orbifold', radius: 1.414214 } },
    { name: 'Primaries on a warm ring: Ising’s σ hears σ × σ = 𝟙 + ε', p: { mode: 'primaries', theory: 'fermions', fermion: 'ising', ringTemp: 0.3 } },
    { name: 'Primaries at the golden radius: a keyboard without end', p: { mode: 'primaries' } },
  ]),
  ...under('Arpeggios', [
    // Mode: Arpeggio (2dcft-engine.h): the theory's primaries, step by step, on each held key's ring
    { name: 'Arpeggio: up the golden circle’s spectrum', p: { mode: 'arpeggio' } },
    { name: 'Arpeggio: the Ising model’s σ and ε, brought within two octaves', p: { mode: 'arpeggio', theory: 'minimal', series: 'A', m: 3, arpOctaves: 2 } },
    { name: 'Arpeggio: the three-state Potts model, up and down within two octaves', p: { mode: 'arpeggio', theory: 'minimal', series: 'D', m: 5, arpOctaves: 2, arpPrimaries: 7, arpOrder: 'updown', arpRate: 8 } },
    { name: 'Arpeggio: the minimal model m = 12, its primaries ringing on together', p: { mode: 'arpeggio', theory: 'minimal', series: 'A', m: 12, arpPrimaries: 6, arpLength: 4, arpRate: 5, cooling: 4 } },
    { name: 'Arpeggio by heat: a warm rotor’s momenta, as often as it holds them', p: { mode: 'arpeggio', radius: 3, ringTemp: 3, arpOrder: 'heat', arpPrimaries: 8, arpRate: 10 } },
    { name: 'Arpeggio of the held keys alone, each its lightest primary', p: { mode: 'arpeggio', arpPrimaries: 1, arpRate: 8 } },
  ]),
  ...under('The ring answers: fusion', [
    // Mode: Fusion (2dcft-fusion.h): each strike fuses with the primary the ring holds, and it answers with an outcome
    { name: 'Fusion: the Ising model, σ × σ = 𝟙 + ε', p: { mode: 'fusion', theory: 'minimal', series: 'A', m: 3, arpOctaves: 4, cooling: 3 } },
    { name: 'Fusion: the tricritical Ising model’s six primaries', p: { mode: 'fusion', theory: 'minimal', series: 'A', m: 4, arpOctaves: 3, cooling: 3 } },
    { name: 'Fusion: the three-state Potts model in canon, a beat behind', p: { mode: 'fusion', theory: 'minimal', series: 'D', m: 5, arpOctaves: 3, answerAfter: 0.66, answerLength: 0.66, cooling: 3 } },
    { name: 'Fusion on the circle at R² = 3/2: momenta add', p: { mode: 'fusion', radius: 1.224745, arpOctaves: 3, cooling: 3 } },
    { name: 'Fusion of the orbifold’s twist fields: σ × σ is anyone’s guess', p: { mode: 'fusion', theory: 'orbifold', radius: 1.3, pulse: 0.02, arpOctaves: 3, cooling: 3 } },
    { name: 'Fusion of the ℤ₅ parafermions, their charges adding', p: { mode: 'fusion', theory: 'parafermions', k: 5, arpOctaves: 3, cooling: 3 } },
  ]),
  ...under('The ring answers: a canon', [
    // Mode: Canon (2dcft-canon.h): the phrase given back through a conformal map
    { name: 'Canon: your phrase, an octave up and twice as fast', p: { mode: 'canon', cooling: 4 } },
    { name: 'Canon at the fifth, three against two, catching you up', p: { mode: 'canon', canonWhen: 'along', canonInterval: 7, answerAfter: 1.5, theory: 'minimal', series: 'A', m: 5, cooling: 3 } },
    { name: 'Canon an octave down at half speed, while you play', p: { mode: 'canon', canonWhen: 'along', canonInterval: -12, answerAfter: 0.6, theory: 'orbifold', radius: 1.3, cooling: 5 } },
    { name: 'Canon backwards: the self-dual ring, last note first', p: { mode: 'canon', canonMap: 'reverse', canonInterval: 0, radius: 1, cooling: 3 } },
    { name: 'Canon climbing two octaves, faster all the way', p: { mode: 'canon', canonMap: 'climb', canonClimb: 24, theory: 'isolated', isolated: 'icosahedral', cooling: 4 } },
    { name: 'Canon in the mirror of D4, high for low', p: { mode: 'canon', canonMap: 'invert', canonWhen: 'along', answerAfter: 0.5, probe: 'lightest', cooling: 4 } },
  ]),
  ...under('The ring answers: the torus turned', [
    // Mode: Mirror (2dcft-mirror.h): the ring's torus answered by its S, ST or T-dual
    { name: 'Mirror: S, how hard you play is how high it answers', p: { mode: 'mirror', cooling: 4 } },
    { name: 'Mirror: S on the icosahedral theory, answered from below', p: { mode: 'mirror', theory: 'isolated', isolated: 'icosahedral', energy: 4, answerAfter: 0.35, cooling: 4 } },
    { name: 'Mirror: ST, the diagonal, bright however soft', p: { mode: 'mirror', duality: 'st', theory: 'minimal', series: 'A', m: 4, answerAfter: 0.3, cooling: 4 } },
    { name: 'Mirror: T-dual at R = 2^¼, momentum answered by winding, an octave up', p: { mode: 'mirror', duality: 't', radius: 2 ** 0.25, answerAfter: 0.4, answerLength: 1, cooling: 4 } },
    { name: 'Mirror: T-dual on the orbifold at R² = 3/2, a ninth up', p: { mode: 'mirror', duality: 't', theory: 'orbifold', radius: Math.sqrt(1.5), answerAfter: 0.25, answerLength: 0.6, cooling: 3 } },
  ]),
  ...under('Struck by an operator', [
    // Probe: a local operator struck into the ring; warm past the circle too (2dcft-warm.h), the
    // orbifold's twisted sectors and the Ising model's fermion
    { name: 'Energy density on the vacuum: a missing fundamental', p: { probe: 'energy', cooling: 2.5 } },
    { name: 'Energy density on a warm ring', p: { probe: 'energy', ringTemp: 1.5, cooling: 2.5 } },
    { name: 'The modulus on a warm circle: spins apart', p: { probe: 'modulus', ringTemp: 1.5, pickupR: 90, cooling: 2.5 } },
    { name: 'Lightest operator at R = 1: odd harmonics', p: { probe: 'lightest', radius: 1, cooling: 2.5 } },
    { name: 'Twist field of Ising²', p: { probe: 'lightest', theory: 'orbifold', radius: 1.414214, pulse: 0.015, cooling: 2.5 } },
    { name: 'A hot rotor, probed by its lightest operator', p: { probe: 'lightest', radius: 3, ringTemp: 2, cooling: 2.5 } },
    { name: 'The SU(2) current J⁺ on a warm ring at R = 1', p: { probe: 'primary', radius: 1, momentum: 1, winding: 1, ringTemp: 2, pickupR: 90, cooling: 2.5 } },
    { name: 'Three-state Potts model: its W current (3, 0)', p: { probe: 'primary', theory: 'minimal', series: 'D', m: 5, primary: 7, cooling: 2.5 } },
    { name: 'The excited twist field τ of the four-state Potts model', p: { probe: 'primary', theory: 'orbifold', radius: 2, twist: 'tau', cooling: 2.5 } },
    { name: 'The twist field σ in a warm orbifold: the lattice’s momenta round its note', p: { theory: 'orbifold', radius: 1.618034, probe: 'primary', twist: 'sigma', ringTemp: 1, cooling: 3 } },
    { name: 'The Ising spin field in a warm ring: 7 × its note joins 1 and 9', p: { theory: 'fermions', fermion: 'ising', probe: 'lightest', ringTemp: 1.5, pulse: 0.03, cooling: 3 } },
    { name: 'A cosine in a warm orbifold: its twisted sectors at whole Δ', p: { theory: 'orbifold', radius: 1.3, probe: 'primary', twist: 'untwisted', momentum: 1, winding: 1, ringTemp: 4, cooling: 3 } },
    { name: 'The excited twist field τ, warm: a harmonic series a whole tone under its note', p: { theory: 'orbifold', radius: 2, probe: 'primary', twist: 'tau', ringTemp: 4, cooling: 3 } },
  ]),
  ...under('What each pickup reads', [
    // the pickups' operators and what they read of them, and Pickups duplicated and mirrored (pickupsOf)
    { name: 'A struck drum: the energy density’s odd lines on a node', p: { probe: 'energy', pickupR: 90, cooling: 2.5 } },
    { name: 'T − T̄ on a turning ring: the momentum density', p: { probe: 'energy', rotation: 0.5, ringTemp: 1, pickupR: 0, earR: 'tmt', cooling: 2.5 } },
    { name: 'ε on the Ising model: silent cold, heard warm', p: { probe: 'energy', theory: 'fermions', fermion: 'ising', ringTemp: 0.2, pickupR: 0, earR: 'eps', cooling: 2.5 } },
    { name: 'The modulus at a pickup: momentum against winding', p: { probe: 'energy', radius: 1.618, ringTemp: 0.2, pickupR: 0, earR: 'mod', cooling: 2.5 } },
    { name: 'A spinning vertex operator: ∂O left, ∂̄O right', p: { probe: 'primary', radius: 1.618, momentum: 1, winding: 1, pickupR: 0, readL: 'd', readR: 'db', cooling: 2.5 } },
    { name: 'Mirrored pickups reading ∂O and ∂̄O on a turning ring: the turn tells them apart', p: { probe: 'energy', pickupLink: 'mirrored', pickupL: 45, readL: 'd', ringTemp: 0.6, rotation: 0.4, cooling: 2.5 } },
    { name: 'Duplicated pickups reading ∂O: each line turned opposite ways', p: { probe: 'energy', pickupLink: 'duplicate', pickupL: 30, readL: 'd', ringTemp: 0.6, cooling: 2.5 } },
  ]),
  ...under('Quenches', [
    // let go from a boundary state; the last three slowed to hear the light cone (2dcft-engine.cpp
    // quenchCorrelation) between pickups apart
    { name: 'Quench: a brane on the circle', p: { probe: 'quench', radius: 2, energy: 4 } },
    { name: 'Quench of the orbifold: twisted states join', p: { probe: 'quench', theory: 'orbifold', radius: 3, energy: 4 } },
    { name: 'Quench of the tricritical Ising model', p: { probe: 'quench', theory: 'minimal', series: 'A', m: 4, energy: 4 } },
    { name: 'Quench of the ℤ₅ parafermions', p: { probe: 'quench', theory: 'parafermions', k: 5, energy: 4 } },
    { name: 'Quench of Ising from its free boundary: no σ', p: { probe: 'quench', theory: 'minimal', series: 'A', m: 3, cardyS: 2, energy: 4 } },
    { name: 'Quench of the Potts model from its free boundary', p: { probe: 'quench', theory: 'minimal', series: 'D', m: 5, cardyS: 2, energy: 4 } },
    { name: 'Quench of the orbifold from its middle: even momenta', p: { probe: 'quench', theory: 'orbifold', radius: 2, place: 'free', braneAt: 90, energy: 4 } },
    { name: 'Quench from a wrapped brane (Neumann)', p: { probe: 'quench', brane: 'neumann', radius: 1.2, energy: 4 } },
    { name: 'Light cone: a brane let go, heard from opposite sides', p: { probe: 'quench', radius: 2, energy: 4, pickupL: 90, pickupR: 90, lightCone: 1.5 } },
    { name: 'Light cone: a soft Ising quench, its front slow and wide', p: { probe: 'quench', theory: 'minimal', series: 'A', m: 3, energy: 1, pickupL: 90, pickupR: 90, lightCone: 2.5 } },
    { name: 'Light cone: a hard Potts quench, its front sharp', p: { probe: 'quench', theory: 'minimal', series: 'D', m: 5, energy: 16, pickupL: 60, pickupR: 60, lightCone: 2 } },
  ]),
  ...under('Flux and gauge', [
    // a flux through the ring, and the circle gauged part of the way to its orbifold (2dcft-gauge.h)
    { name: 'Half a flux quantum: the antiperiodic ring', p: { flux: 0.5, radius: 3 } },
    { name: 'A quarter flux quantum: each momentum split', p: { flux: 0.25, radius: 3 } },
    { name: 'Slide threads a flux through each key’s ring', p: { slideTo: 'flux', radius: 3 } },
    { name: 'Gauge halfway at R = 1: the twisted strings come in two octaves down', p: { theory: 'gauged', radius: 1, gauge: 0.5 } },
    { name: 'The golden circle gauged all the way: its orbifold, on the circle’s note', p: { theory: 'gauged', radius: 1.618034, gauge: 1 } },
    { name: 'Gauge at the Kosterlitz–Thouless point: the twisted strings on the note', p: { theory: 'gauged', radius: 2, gauge: 0.5 } },
  ]),
  ...under('Off criticality: a mass', [
    // the free fermions with a mass
    { name: 'Ising above T_c: one particle, moving round the ring', p: { theory: 'fermions', fermion: 'ising', criticality: 'mass', mass: 1 } },
    { name: 'Ising below T_c: its two ordered states tunnelling', p: { theory: 'fermions', fermion: 'ising', criticality: 'mass', mass: -0.25 } },
    { name: 'A massive Dirac fermion', p: { theory: 'fermions', fermion: 'dirac', criticality: 'mass', mass: 1.5 } },
    { name: 'Slide takes the Ising model through T_c', p: { theory: 'fermions', fermion: 'ising', criticality: 'mass', mass: -1, slideTo: 'mass', cooling: 4 } },
    { name: 'The Dirac fermion’s other mass: two vacua tunnelling', p: { theory: 'fermions', fermion: 'dirac', criticality: 'mass', mass: -0.3 } },
    { name: 'Slide threads a flux between the Dirac fermion’s two vacua', p: { theory: 'fermions', fermion: 'dirac', criticality: 'massFlux', mass: -0.5, slideTo: 'flux', cooling: 4 } },
  ]),
  ...under('Open strips', [
    // a boundary state at each end (2dcft-strip.h)
    { name: 'Ising strip, spins up at one end and down at the other', p: { theory: 'minimal', series: 'A', m: 3, shape: 'strip', cardySB: 3 } },
    { name: 'Ising strip, free at both ends', p: { theory: 'minimal', series: 'A', m: 3, shape: 'strip', cardySA: 2, cardySB: 2 } },
    { name: 'Potts strip between two fixed states', p: { theory: 'minimal', series: 'D', m: 5, shape: 'strip', cardySB: 3 } },
    { name: 'Tricritical Ising strip, (1, 2) to (2, 2)', p: { theory: 'minimal', series: 'A', m: 4, shape: 'strip', cardySA: 2, cardyRB: 2, cardySB: 2 } },
    { name: 'A string stretched between two branes', p: { shape: 'strip', braneAtB: 72 } },
    { name: 'A string held at one end, free at the other', p: { radius: 2.2, shape: 'strip', braneB: 'neumann' } },
  ]),
  ...under('The S-dual channel', [
    // Channel (2dcft-engine.h Ring), the torus turned on its side
    { name: 'S-dual Ising: a hard strike heard cold, brightening as it cools', p: { theory: 'minimal', series: 'A', m: 3, channel: 'dual', cooling: 4 } },
    { name: 'S-dual icosahedral: a cold ring heard hot', p: { theory: 'isolated', isolated: 'icosahedral', channel: 'dual', energy: 16 } },
    { name: 'S-dual quench: the strip with the brane at both ends', p: { radius: 1.618034, probe: 'quench', channel: 'dual' } },
    { name: 'S-dual Potts strip, free at both ends: its quench', p: { theory: 'minimal', series: 'D', m: 5, shape: 'strip', cardySA: 2, cardySB: 2, channel: 'dual' } },
  ]),
  ...under('Any c: black holes', [
    // the generic theory (2dcft-generic.h) either side of the Hawking–Page point, kT = 1/2π ≈ 0.159,
    // and Λ, the vacuum's next operator (2dcft-lambda.h), whose sound c shapes
    { name: 'Generic c = 1000 just under Hawking–Page: thermal AdS, no note', p: { theory: 'generic', charge: 1000, ringTemp: 0.15, cooling: 3 } },
    { name: 'Generic c = 1000 just over Hawking–Page: a black hole, the note comes in', p: { theory: 'generic', charge: 1000, ringTemp: 0.17, cooling: 3 } },
    { name: 'Generic c = 1 at Hawking–Page: vacuum and black hole even', p: { theory: 'generic', charge: 1, ringTemp: 0.16, cooling: 3 } },
    { name: 'Λ at c = 1: bright, its 6th harmonic loudest', p: { theory: 'generic', charge: 1, probe: 'lambda', cooling: 3 } },
    { name: 'Λ at c = 1000: darker, nearly T + T̄’s', p: { theory: 'generic', charge: 1000, probe: 'lambda', cooling: 3 } },
    { name: 'Λ at c = 1000 just over Hawking–Page: the black hole brings the note in', p: { theory: 'generic', charge: 1000, probe: 'lambda', ringTemp: 0.17, cooling: 3 } },
  ]),
];
