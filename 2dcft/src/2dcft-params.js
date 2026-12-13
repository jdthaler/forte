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
const onLine = (P) => P.charge === 'one' && (P.theory === 'circle' || P.theory === 'orbifold');
// The Rational lock, as the engine's (2dcft-model.h RationalLock): the R² = p/q the Radius knob K holds the ring on
// with the lock at N, or null when it is off. The rationals with 2pq ≤ N in reach, in increasing order; each holds
// the knob's travel out to where it meets the next, the gap between them shared in proportion to 1/pq.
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
// The Central charge switch picks where the ring's theory is: 0 < c < 1 (the minimal models, by series and m),
// c = 1 (the Theory selector: the circle, the orbifold or one of the three isolated theories) or 1 < c < 3/2 (the
// Family selector, and in it k, m or a list). theoryId gives the model's id for the controls (2dcft-wasm.js
// THEORIES), as the engine does (2dcft-engine.cpp theoryOf); controlsOf is its inverse.
export const ISOLATED = [['tetrahedral', 'Tetrahedral (SU(2)₁ / T)'], ['octahedral', 'Octahedral (SU(2)₁ / O)'], ['icosahedral', 'Icosahedral (SU(2)₁ / I)']];
export const C1 = [['circle', 'Circle (a compact boson)'], ['orbifold', 'Orbifold (the boson on a line segment)'], ...ISOLATED];
export const FAMILIES = [['parafermions', 'ℤ_k parafermions'], ['superconformal', 'N = 1 minimal models'], ['ising', 'Ising × a minimal model'], ['other', 'Other theories']];
export const OTHERS = BEYONDS.filter(([id]) => !/^[ZN]/.test(id));
// The known theories with 1 < c < 3/2 in order of c, those of one c in the order above (ℤ_k, N = 1, Ising × a
// minimal model, W₃, the cosets, tricritical Ising²), for the Theory space view: [id, name, c as [numerator,
// denominator]]. Ising × Ising has c = 1: it is the orbifold at R = √2, and plays there.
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
const byFamily = [...BEYONDS.filter(([id]) => /^[ZN]/.test(id)), ...ISINGS.filter(([id]) => id !== 'IA3'), ...OTHERS].map(([id]) => id);
export const KNOWN = byFamily.map((id, i) => ({ id, i, c: cFrac(id) }))
  .sort((a, b) => a.c[0] * b.c[1] - b.c[0] * a.c[1] || a.i - b.i)
  .map(({ id, c }) => [id, `${shortName(id)} · c = ${frac(c[0], c[1])}`, c]);
const E_AT = [11, 12, 17, 18, 29, 30];
const above = (P, family) => P.charge === 'above' && P.family === family;
const withSeries = (P) => P.charge === 'below' || above(P, 'ising');
const withM = (P) => withSeries(P) || above(P, 'superconformal');
// the m a theory with an m plays: the knob's, the nearest the family has: the minimal models' D series from m = 5,
// E only at 11, 12, 17, 18, 29 and 30; Ising × the A series from 4 (at 3 it is Ising², c = 1); the N = 1 models
// from 5 (below, they are theories met elsewhere)
export const mOf = (P) => {
  const m = Math.min(30, Math.max(3, Math.round(P.m)));
  if (above(P, 'superconformal')) return Math.max(5, m);
  if (P.series === 'D') return Math.max(5, m);
  if (P.series === 'E') return E_AT.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a));
  return P.charge === 'above' ? Math.max(4, m) : m;
};
export const theoryId = (P) => {
  if (P.charge === 'below') return `${P.series}${mOf(P)}`;
  if (P.charge !== 'above') return P.theory;
  switch (P.family) {
    case 'parafermions': return `Z${Math.min(9, Math.max(5, Math.round(P.k)))}`;
    case 'superconformal': return `N${mOf(P)}`;
    case 'ising': return `I${P.series}${mOf(P)}`;
    default: return P.other;
  }
};
export const controlsOf = (id) => {
  if (/^[ADE]\d+$/.test(id)) return { charge: 'below', series: id[0], m: +id.slice(1) };
  if (id === 'IA3') return { charge: 'one', theory: 'orbifold', radius: Math.SQRT2 }; // Ising² is the orbifold at √2
  if (/^I[ADE]\d+$/.test(id)) return { charge: 'above', family: 'ising', series: id[1], m: +id.slice(2) };
  if (/^Z\d$/.test(id)) return { charge: 'above', family: 'parafermions', k: +id.slice(1) };
  if (/^N\d+$/.test(id)) return { charge: 'above', family: 'superconformal', m: +id.slice(1) };
  if (OTHERS.some(([x]) => x === id)) return { charge: 'above', family: 'other', other: id };
  return { charge: 'one', theory: id };
};
const isRational = (P) => P.charge !== 'one';
// what a strike does: the probe, or heat where the theory lacks it (no modulus past the c = 1 catalog; a quench
// only where a boundary state is built: the two lines, the minimal models' A series, Ising times one, and
// every theory past c = 1 but those)
const struck = (P) => {
  if (P.probe === 'modulus' && isRational(P)) return 'heat';
  if (P.probe === 'quench' && ((P.charge === 'one' && !onLine(P)) || (P.charge === 'below' && P.series !== 'A') || (above(P, 'ising') && P.series !== 'A'))) return 'heat';
  return P.probe;
};
const probing = (P) => struck(P) !== 'heat' && struck(P) !== 'quench'; // a local operator
// a hot ring under a probe: T + T̄ in every theory, the modulus and the lightest operator on the circle
const heatable = (P) => struck(P) === 'energy' || (probing(P) && P.charge === 'one' && P.theory === 'circle');

export const GROUPS = [
  {
    title: 'The theory',
    params: [
      { id: 'charge', label: 'Central charge', type: 'select', face: 'selector', perform: true, def: 'one',
        options: [['below', '0 < c < 1: the minimal models'], ['one', 'c = 1: the boson and its kin'], ['above', '1 < c < 3/2: the known theories']],
        shortLabels: ['0 < c < 1', 'c = 1', '1 < c < 3/2'],
        hint: 'Where the ring\'s theory is, by its central charge c, how many degrees of freedom it has (a free boson has 1, the Ising model ½), and the controls below pick one there; the Theory space view draws that range. 0 < c < 1: the minimal models, every unitary theory there (Friedan, Qiu and Shenker), by series and m. c = 1: the free boson on a circle or on its orbifold, each at any radius, and three isolated theories, which with them are every unitary theory with c = 1. 1 < c < 3/2: the theories known there, by family (the ℤ_k parafermions, the N = 1 minimal models, the Ising model times a minimal model, and a few others), and in it by k, m or name. Nothing there is classified, and it is conjectured that no theory at all has c just above 1 (the lowest known is 8/7), so these are the known ones, not all. Applies to new notes (a ringing key struck again after it changed starts a new ring).' },
      { id: 'theory', label: 'Theory', type: 'select', face: 'selector', perform: true, def: 'circle', options: C1, showIf: (P) => P.charge === 'one',
        shortLabels: ['Circle', 'Orbifold', 'T', 'O', 'I'],
        hint: 'Which c = 1 theory. Circle: a free boson living on a circle of radius R, its states a lattice of momenta and windings, every one with its tower of oscillations. Orbifold: the same boson with X and −X made one point, so the circle folds into a segment: half its states stay, and new twisted states, pinned at the segment\'s two ends, join them. T, O and I: the self-dual circle\'s SU(2) symmetry divided by the rotations of a regular solid, the tetrahedron, the octahedron or the icosahedron. They have no radius to move, and their lightest states are rotor ladders of that solid\'s rotation axes.' },
      { id: 'family', label: 'Family', type: 'select', face: 'selector', perform: true, def: 'parafermions', options: FAMILIES, showIf: (P) => P.charge === 'above',
        shortLabels: ['ℤ_k', 'N = 1', 'Ising ×', 'Other'],
        hint: 'Which family of the theories known with 1 < c < 3/2; the knob or the list under it picks one in it, and the Theory space view marks it on an axis of c. ℤ_k parafermions, by k. N = 1 minimal models, the superconformal ones, by m. Ising × a minimal model: two theories side by side on one ring, the Ising model and a minimal model, by its series and m (c = ½ + c_m, from 6/5 up to under 3/2); each state is a pair, one from each, its Δ the sum. Other: the other theories known there, from a list. Applies to new notes (a ringing key struck again after it changed starts a new ring).' },
      { id: 'series', label: 'Series', type: 'select', face: 'selector', def: 'A', showIf: withSeries,
        options: [['A', 'A: each representation with itself'], ['D', 'D: from m = 5'], ['E', 'E: E₆, E₇, E₈ at m = 11, 12, 17, 18, 29, 30']], shortLabels: ['A', 'D', 'E'],
        hint: 'How the minimal model\'s representations pair into a theory, one of the ways Cappelli, Itzykson and Zuber found: A, every one with itself, at every m; D at every m ≥ 5 (at m = 5 the three-state Potts model); E₆, E₇ and E₈ only at m = 11 and 12, 17 and 18, 29 and 30. Where the series has no model at the m set, the nearest m it has plays, and the m readout shows which. Past c = 1, for Ising × a minimal model, the minimal model\'s series: the product pairs as it does.' },
      { id: 'm', label: 'm', face: 'dial', perform: true, min: 3, max: 30, def: 3, step: 1, showIf: withM,
        fmt: (v, P) => `m = ${P && withM(P) ? mOf({ ...P, m: v }) : Math.round(v)}`,
        hint: 'Which minimal model, or past c = 1 which N = 1 minimal model. Below c = 1, M(m + 1, m), with c = 1 − 6/m(m + 1), from the Ising model (m = 3, c = ½), the tricritical Ising model (4) and on, crowding up under c = 1 (Friedan, Qiu and Shenker). Each is made of finitely many Virasoro representations, the Kac table\'s, h = ((m + 1)r − ms)² − 1 over 4m(m + 1), so every line is a whole multiple of one pitch: a chord. In every A model the states (r, r) stand at (r² − 1)/3 × the note, 1, 8/3, 5, 8, 35/3 … (as far as r ≤ m − 1 goes), the lightest, (2, 2), with Δ = 3/2m(m + 1) on the note; the rest stand far above them, the further the larger m. Ising ×: the minimal model beside the Ising model, c = ½ + c_m, from m = 4 (Ising × tricritical Ising, c = 6/5; at m = 3 the two Ising models have c = 1, and are the orbifold at R = √2). N = 1: theirs, the coset SU(2)_{m−2} × SU(2)₂ / SU(2)_m (Goddard, Kent and Olive), c = 3/2 − 12/m(m + 2), from 81/70 at m = 5 crowding up under 3/2, with more light states the larger m (at 30, 676 representations, the lightest at Δ = 1/320); at even m the Ramond ground state is split in two. Below m = 5 they are theories met elsewhere (m = 3 is the tricritical Ising model, 4 the orbifold at R = √6), so the knob plays them from 5. No radius: the Radius and the mod wheel do nothing here.' },
      { id: 'k', label: 'k', face: 'dial', min: 5, max: 9, def: 5, step: 1, fmt: (v) => `k = ${Math.round(v)}`, showIf: (P) => above(P, 'parafermions'),
        hint: 'Which ℤ_k parafermions (Fateev and Zamolodchikov): SU(2) at level k divided by its U(1), c = 2(k − 1)/(k + 2), from 8/7 at k = 5, the lowest c known above 1, to 16/11 at 9 (at 10 it reaches 3/2; below 5 they are theories met elsewhere: 2 the Ising model, 3 the three-state Potts model, 4 the orbifold at √3). Their fields (l, m) have SU(2)_k\'s string functions for characters (Gepner and Qiu), h = l(l + 2)/4(k + 2) − m²/4k up to whole numbers, so every line is a whole multiple of one pitch, and the lightest, the spin field, has Δ = (k − 1)/k(k + 2). No radius: the Radius and the mod wheel do nothing here.' },
      { id: 'other', label: 'Theory', type: 'select', def: 'W5', options: OTHERS, showIf: (P) => above(P, 'other'),
        hint: 'The other theories known with 1 < c < 3/2: the minimal models of Zamolodchikov\'s W₃ algebra W₃(5, 6) and W₃(6, 7), c = 6/5 and 10/7 (Fateev and Lukyanov\'s characters); two cosets of SU(2)s, SU(2)₃ × SU(2)₃ / SU(2)₆ and SU(2)₄ × SU(2)₃ / SU(2)₇, c = 27/20 and 22/15; and two tricritical Ising models side by side, c = 7/5. Each is taken with every representation paired with itself, and every Δ is a whole number over a common denominator, so every line is a whole multiple of one pitch. No radius: the Radius and the mod wheel do nothing here.' },
      { id: 'radius', label: 'Radius = 1/Radius', face: 'dial', perform: true, min: 1, max: 8, def: 1.618034, log: true, fmt: (v, P) => { const r = P && onLine(P) ? lockedRational(v, P.lock) : null; return r ? `R² = ${fraction(r)}` : `${v.toFixed(3)} √α′`; }, showIf: onLine,
        hint: 'The circle\'s radius, in units of the self-dual radius √α′ (R = 1, where the boson has an SU(2) × SU(2) symmetry). The ring is sized so that its lightest state stays on the key\'s note. Above R = 1 that state is a unit of momentum: the momentum states stay put at 1, 4, 9, 16 … × the note (a quantum rotor\'s ladder), the oscillations rise as 2R² × the note and the windings as R⁴ ×. The knob goes from 1 up because R and 1/R are one theory (T-duality): below 1 momentum and winding change places, and the ring sounds as at 1/R. A rational R² puts every line on a whole multiple of one pitch, a chord; an irrational one makes a bell. On the orbifold the twisted states (Δ = ⅛) are the lightest up to R = 2, and everything else moves against them; R = 1 there is the circle at R = 2 (where the two lines meet), √2 two Ising models, √3 the ℤ₄ parafermions, 2 the four-state Potts model. The mod wheel moves it too, every ring together, and a Seaboard RISE\'s XY pad. With Rational lock on, the ring sits on a rational theory, the one the knob is nearest (see there), and this readout shows its R² = p/q.' },
      { id: 'lock', label: 'Rational lock', face: 'dial', min: 0, max: 128, def: 0, step: 2, fmt: (v) => (v ? `≤ ${v.toFixed(0)} primaries` : 'off'), showIf: onLine,
        hint: 'Locks the Radius onto the rational theories. On both lines the theory is rational exactly when R² is a fraction p/q (in lowest terms): then states with h̄ = 0 and h = pq extend its chiral algebra, and the circle has 2pq primaries. R = 1 (SU(2)₁) has 2, R² = 2 (the Dirac point) 4, R = 2 (the Kosterlitz–Thouless point) 8. With the lock at N, the ring is always on one R² = p/q with 2pq ≤ N, and the Radius readout shows which: each holds a stretch of the knob\'s travel, out to where it meets the next, the simpler ones longer, so the knob, the mod wheel and the XY pad step from one rational theory to the next and never stop between. Turning the lock up holds more of them, closer together. R and 1/R are held alike. The Theory space view marks the rationals held and shows where the ring sits. Off: the radius is the knob\'s, rational or not.' },
    ],
  },
  {
    title: 'Probe',
    params: [
      { id: 'probe', label: 'Probe', type: 'select', face: 'selector', perform: true, def: 'heat',
        options: [['heat', 'Heat: the strike warms the ring'], ['energy', 'Energy density T + T̄'], ['modulus', 'The modulus (the marginal operator)'], ['lightest', 'The lightest operator'], ['quench', 'Quench: let go from a boundary state']],
        shortLabels: ['Heat', 'T + T̄', 'Modulus', 'Lightest', 'Quench'],
        hint: 'What a strike does to the ring. Heat: it leaves energy, which the ring shares out in equilibrium, and you hear every state as loud as the heat it holds. The others are a local operator, struck into the ring at one point: you hear the states it makes, each line at an energy the ring takes from it (or, hot, gives to it), as loud as the energy that carries. Every c = 1 theory has these three; a minimal model, or any theory past c = 1 here, has no modulus (nothing moves it), so there a Modulus strike heats the ring. T + T̄, the energy density: from a cold ring the Virasoro modes, lines at 2, 3, 4 … × the note (the note itself a missing fundamental), the same in every theory. The modulus, the operator that moves the radius (∂X∂̄X on the lines, Σ JᵃJ̄ᵃ on T, O, I): cold, the same lines with their spins spread. The lightest operator: its own family over the vacuum, its dimension Δ on the note and lines 1/Δ notes apart: odd harmonics at R = 1; on T, O and I, whose lightest operators are very light (Δ = 1/18, 1/32, 1/50), the next line is 19, 33 or 51 × the note, out of reach of all but the shortest probe, and the note is a plain sine. Quench: the ring is held in a boundary state, the same boundary condition all round it, and let go (Calabrese and Cardy\'s global quench): you hear the states that boundary state holds, only spinless ones (so the pickups hear it in the middle), each as loud as the energy it holds, the strike\'s energy setting how smoothed the state is as it sets heat\'s temperature. On the circle it is a brane at a point, which holds the momentum ladder, 1, 4, 9, 16 … × the note, each with paired oscillations 4R² × the note apart (above R = 1); on the orbifold a brane at one of its ends, which adds the twisted states at Δ = ⅛, ⅛ + 1, ⅛ + 2 …. On a minimal model of the A series, and on every theory past c = 1 but Ising times a D or E model, it is Cardy\'s boundary state of the identity, which holds every one of its representations j, at Δ = 2(h_j + N), weighed by S₀ⱼ (on Ising × a minimal model the two models\' together). T, O, I, the D and E series and Ising times them have no boundary state here: a Quench strikes them with heat. Applies to new notes (a ringing key struck again after it changed starts a new ring).' },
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
      { id: 'energy', label: 'Strike energy (hardest)', min: 0.5, max: 16, def: 6, log: true, fmt: quanta,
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
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.25, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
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
  { name: 'Ising model: c = ½', p: { charge: 'below', series: 'A', m: 3 } },
  { name: 'Tricritical Ising model: c = 7/10', p: { charge: 'below', series: 'A', m: 4 } },
  { name: 'Three-state Potts model: c = 4/5', p: { charge: 'below', series: 'D', m: 5 } },
  { name: 'E₈ minimal model, m = 29: c = 144/145', p: { charge: 'below', series: 'E', m: 29 } },
  // 1 < c < 3/2: the known theories past the c = 1 catalog
  { name: 'ℤ₅ parafermions: c = 8/7', p: { charge: 'above', family: 'parafermions', k: 5 } },
  { name: 'N = 1 minimal model, m = 5: c = 81/70', p: { charge: 'above', family: 'superconformal', m: 5 } },
  { name: 'W₃ minimal model W₃(5, 6): c = 6/5', p: { charge: 'above', family: 'other', other: 'W5' } },
  { name: 'Ising × tricritical Ising: c = 6/5', p: { charge: 'above', family: 'ising', series: 'A', m: 4 } },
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
  { name: 'Quench of the tricritical Ising model', p: { probe: 'quench', charge: 'below', series: 'A', m: 4, energy: 4 } },
  { name: 'Quench of the ℤ₅ parafermions', p: { probe: 'quench', charge: 'above', family: 'parafermions', k: 5, energy: 4 } },
];
