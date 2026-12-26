// Hydrogen Lamp checks. Run: node test/hydrogen-tests.mjs
//
// The atom against what is known independently (NIST's wavelengths and transition probabilities,
// the oscillator strengths, Storey & Hummer's recombination coefficients and Balmer decrement,
// the Dirac fine structure, Inglis–Teller), the cascade against its exact solutions, then the
// engine against the model. Both are the C++ (native/instruments/hydrogen), built as
// WebAssembly: the model's functions through hydrogen-wasm.js.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, PRESETS } from '../hydrogen/src/hydrogen-instrument.js';
import { wasmModel } from '../hydrogen/src/hydrogen-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq } from '../shared/dsp.js';
import { tunedFreq } from '../shared/tuning.js';
import * as table from '../tools/hydrogen-native-table.mjs';
import { airToVacuum } from '../tools/hydrogen-gas-tables.mjs';

const HydrogenEngine = await loadEngine(INSTRUMENT);
const model = await wasmModel();

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });

// Render one note through the engine, 128-sample blocks like the AudioWorklet, at a Quality
// ('high', 'medium' or 'low'; High unless given), released at `off` seconds if given.
function render(key, params, vel, sec, quality, off) {
  const e = new HydrogenEngine(FS);
  if (quality) e.setQuality(quality);
  e.setParams(params);
  e.noteOn(key, vel);
  const n = Math.round(sec * FS), L = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  for (let s = 0; s < n; s += bl) {
    if (off !== undefined && s === Math.round((off * FS) / bl) * bl) e.noteOff(key);
    e.process(bL, bR, bl); L.set(bL.subarray(0, Math.min(bl, n - s)), s);
  }
  return Object.assign(L, { engine: e });
}
// Amplitude of frequency f in x[a, b) (Hann-windowed Goertzel).
function tone(x, f, a, b) {
  const w = (2 * Math.PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
// The strongest frequency within ±20 ¢ of f0 in x[a, b) (golden-section search on tone).
function peak(x, f0, a, b) {
  let lo = f0 * 2 ** (-20 / 1200), hi = f0 * 2 ** (20 / 1200);
  for (let i = 0; i < 40; i++) { const m1 = hi - 0.618 * (hi - lo), m2 = lo + 0.618 * (hi - lo); if (tone(x, m1, a, b) > tone(x, m2, a, b)) hi = m2; else lo = m1; }
  return (lo + hi) / 2;
}
// A line's centre: the power-weighted mean frequency within ±hw Hz of f0 in x[a, b), however
// wide the line and however its strength wanders.
function centre(x, f0, hw, a, b) {
  const T = (b - a) / FS; let s = 0, sf = 0;
  for (let f = f0 - hw; f <= f0 + hw; f += 0.5 / T) { const p = tone(x, f, a, b) ** 2; s += p; sf += p * f; }
  return sf / s;
}
// A line's power: the spectrum's within ±hw Hz of f, summed over bins 1/T apart (Parseval).
function band(x, f, hw, a, b) {
  const T = (b - a) / FS; let s = 0;
  for (let g = f - hw; g <= f + hw; g += 1 / T) s += tone(x, g, a, b) ** 2;
  return s;
}
const cents = (a, b) => 1200 * Math.log2(a / b);
const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
const near = (got, want, tol, what) => assert.ok(Math.abs(got / want - 1) < tol, `${what}: ${got.toPrecision(6)}, want ${want.toPrecision(6)} (±${100 * tol} %)`);
const nebula = (o = {}) => P({ excitation: 'recombination', temperature: 10000, caseB: true, density: 100, ...o });
const balmer = (L, n) => L[model.lineOf(n, 2)];

console.log('the atom');
test('wavelengths: the Rydberg formula with the reduced mass, against NIST (vacuum, nm)', () => {
  // NIST ASD, the lines' centroids; the fine structure and the Lamb shift move them by < 0.005 nm
  for (const [n, m, nm] of [[2, 1, 121.5668], [3, 1, 102.5722], [3, 2, 656.4614], [4, 2, 486.2721], [5, 2, 434.1692], [4, 3, 1875.613], [5, 4, 4052.27]]) {
    assert.ok(Math.abs(model.wavelength(n, m) - nm) < 4e-5 * nm, `${n}→${m}: ${model.wavelength(n, m).toFixed(4)} nm, NIST ${nm}`);
  }
  assert.ok(Math.abs(model.ratio(4, 2) - 27 / 20) < 1e-15 && Math.abs(model.ratio(2, 1) - 5.4) < 1e-14, 'Hβ is 27/20 of Hα, Lyα 27/5');
});
test('Einstein A coefficients from the exact radial integrals, against NIST (s⁻¹)', () => {
  // NIST ASD (Wiese & Fuhr 2009), nl → n′l′
  for (const [n, l, m, k, A] of [[2, 1, 1, 0, 6.2649e8], [3, 1, 1, 0, 1.6725e8], [3, 0, 2, 1, 6.3143e6], [3, 1, 2, 0, 2.2449e7], [3, 2, 2, 1, 6.4651e7],
    [4, 1, 1, 0, 6.8186e7]]) {
    near(model.einsteinA(n, l, m, k), A, 2e-4, `A(${n}${'spdfg'[l]} → ${m}${'spdfg'[k]})`);
  }
  // the radial integral ⟨1s|r|2p⟩ = 128√6/243 a₀, exactly
  assert.ok(Math.abs(Math.abs(model.radial(2, 1, 1, 0)) - (128 * Math.sqrt(6)) / 243) < 1e-12);
});
test('the radial integrals up to n = 50, against the wavefunctions integrated on a fine grid', () => {
  // R_nl(r) = N (2r/n)^l e^(−r/n) L_(n−l−1)^(2l+1)(2r/n), in logs (n = 50 overflows otherwise)
  const lfact = (n) => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; };
  const R = (n, l, r) => {
    const x = (2 * r) / n, a = 2 * l + 1, d = n - l - 1;
    let L0 = 1, L1 = 1 + a - x; // the generalised Laguerre polynomials' recurrence
    if (d === 0) L1 = 1;
    for (let i = 1; i < d; i++) { const L2 = ((2 * i + 1 + a - x) * L1 - (i + a) * L0) / (i + 1); L0 = L1; L1 = L2; }
    if (L1 === 0) return 0;
    const logN = 0.5 * (3 * Math.log(2 / n) + lfact(d) - Math.log(2 * n) - lfact(n + l));
    return Math.sign(L1) * Math.exp(logN + l * Math.log(x) - x / 2 + Math.log(Math.abs(L1)));
  };
  for (const [n, l, m, k] of [[4, 3, 3, 2], [5, 2, 3, 1], [6, 1, 2, 0], [12, 5, 7, 4], [30, 1, 29, 0], [40, 39, 39, 38], [50, 10, 3, 2]]) {
    const top = 4 * n * n + 60, h = top / 200000;
    let s = 0;
    for (let i = 1; i < 200000; i++) { const r = i * h; s += (i % 2 ? 4 : 2) * R(n, l, r) * R(m, k, r) * r ** 3; }
    s *= h / 3;
    near(Math.abs(model.radial(n, l, m, k)), Math.abs(s), 1e-6, `⟨${m}${k}|r|${n}${l}⟩`);
  }
});
test('lifetimes: 2p 1.596 ns, 3s 158 ns, 3p 5.27 ns, 3d 15.5 ns; 2s lives 0.12 s on two photons', () => {
  for (const [n, l, tau] of [[2, 1, 1.5961e-9], [3, 0, 1.5837e-7], [3, 1, 5.2747e-9], [3, 2, 1.5468e-8], [2, 0, 1 / 8.2291]]) near(1 / model.gamma(n, l), tau, 1e-3, `τ(${n}${'spd'[l]})`);
  assert.ok(model.gamma(2, 1, true) === 0, 'Case B: 2p does not decay (its Lyman line is absorbed again)');
});
test('oscillator strengths from 1s: 0.4162, 0.07910, 0.02899, and the Lyman series sums to below 1 (the rest is the continuum)', () => {
  near(model.oscillator1s(2), 0.41620, 1e-4, 'f(1s → 2p)');
  near(model.oscillator1s(3), 0.079102, 1e-4, 'f(1s → 3p)');
  near(model.oscillator1s(4), 0.028991, 1e-4, 'f(1s → 4p)');
  let s = 0;
  for (let n = 2; n <= model.NMAX; n++) s += model.oscillator1s(n);
  assert.ok(s > 0.55 && s < 0.565, `Σf = ${s.toFixed(4)} (0.5641 to n = ∞; the continuum's 0.4359 makes 1)`);
});

test('the recombination table is tools/hydrogen-native-table.mjs\'s: σ(1s) at threshold 2⁹π²α a₀²/3e⁴, and its n ≤ 3 entries recomputed', () => {
  const s = table.crossSections(3);
  near(table.thresholdCm2(s.get('1,0')), ((2 ** 9 * Math.PI ** 2) / (3 * Math.E ** 4)) * 7.2973525693e-3 * 0.529177210903e-8 ** 2, 1e-3, 'σ(1s) (cm²)');
  for (let i = 0; i < table.TEMPS; i++) {
    const T = table.temperature(i);
    for (let n = 1; n <= 3; n++) for (let l = 0; l < n; l++) near(model.recombination(n, l, T), table.recombination(s.get(`${n},${l}`), n, l, T), 1e-4, `α(${n}${'spd'[l]}, ${T.toFixed(0)} K)`);
  }
});

console.log('the glow');
test('recombination at 10⁴ K: α(1s) 1.58, Case A 4.18, Case B 2.59 × 10⁻¹³ cm³ s⁻¹ (Storey & Hummer)', () => {
  near(model.recombination(1, 0, 1e4), 1.58e-13, 0.02, 'α(1s)');
  let A = 0;
  for (let n = 1; n <= model.NMAX; n++) for (let l = 0; l < n; l++) A += model.recombination(n, l, 1e4);
  near(A, 4.18e-13, 0.03, 'α_A (to n = 50)');
  near(A - model.recombination(1, 0, 1e4), 2.59e-13, 0.03, 'α_B');
  // and their fall with temperature: α_B 4.54 at 5000 K and 1.43 at 20 000 K
  for (const [T, B] of [[5000, 4.54e-13], [20000, 1.43e-13]]) {
    let s = 0;
    for (let n = 2; n <= model.NMAX; n++) for (let l = 0; l < n; l++) s += model.recombination(n, l, T);
    near(s, B, 0.04, `α_B at ${T} K`);
  }
});
test('a nebula\'s Balmer decrement (Case B, 10⁴ K): Hα/Hβ 2.86, Hγ/Hβ 0.468, Hδ/Hβ 0.259 (Storey & Hummer)', () => {
  // a nebula's atoms never leave it (the lamp's time in the glow, endless); the atom is cut at
  // n = 50, which drops the cascade from above it: 1 % low on Hα/Hβ
  const L = model.steadyLines(nebula({ glow: 1e12 })), b = balmer(L, 4);
  near(balmer(L, 3) / b, 2.86, 0.02, 'Hα/Hβ');
  near(balmer(L, 5) / b, 0.468, 0.02, 'Hγ/Hβ');
  near(balmer(L, 6) / b, 0.259, 0.02, 'Hδ/Hβ');
  assert.equal(L[model.lineOf(2, 1)], 0, 'Case B: no Lyman α');
  const A = model.steadyLines(nebula({ glow: 1e12, caseB: false }));
  assert.ok(A[model.lineOf(2, 1)] > balmer(A, 3), 'Case A: Lyman α, the brightest');
});
test('a discharge lights the low levels most: Hα outshines Hβ more than in a nebula; hotter, the decrement flattens', () => {
  const cool = model.steadyLines(P({ temperature: 5000 })), hot = model.steadyLines(P({ temperature: 100000 }));
  const dCool = balmer(cool, 3) / balmer(cool, 4), dHot = balmer(hot, 3) / balmer(hot, 4);
  assert.ok(dCool > 3 && dHot < dCool, `Hα/Hβ ${dCool.toFixed(2)} at 5000 K, ${dHot.toFixed(2)} at 10⁵ K`);
});
test('a discharge lifts the atoms to every l, as electrons do: at 20 000 K 24 % of n = 3 to 3s, 52 % to 3p, 24 % to 3d (Anderson et al. 2000), so most of Hα falls to 2p and is as wide as 2p\'s 1.6 ns make it', () => {
  // their table 2, Υ(1s → 3l) at 1 and 3 eV, read at 20 000 K = 1.7235 eV on a line in log T
  const x = Math.log(1.7235) / Math.log(3), U = [[0.0689, 0.0772], [0.126, 0.186], [0.0656, 0.0781]].map(([a, b]) => a + x * (b - a)), sum = U[0] + U[1] + U[2];
  U.forEach((u, l) => near(model.collisionStrength(3, l, 20000), u, 1e-3, `Υ(1s → 3${'spd'[l]})`));
  [0.24, 0.52, 0.24].forEach((s, l) => assert.ok(Math.abs(U[l] / sum - s) < 0.01, `3${'spd'[l]}: ${(U[l] / sum).toFixed(3)}`));
  // Hα from n = 3's own excitation, by hand, with NIST's rates (s⁻¹) and the lamp's drain: 3s and
  // 3d fall to 2p, 3p to 2s. Its share from 3p is small, and its width is the two levels' rates out,
  // averaged over the three. (The cascade from above, left out here, adds a little of each.)
  const D = P(), d = 1e9 / D.glow, up = [6.3143e6, 1.6725e8 + 2.2449e7, 6.4651e7], down = [6.2649e8, 0, 6.2649e8], A = [6.3143e6, 2.2449e7, 6.4651e7];
  const L = U.map((u, l) => (u * A[l]) / (up[l] + d)), all = L[0] + L[1] + L[2];
  assert.ok(L[1] / all < 0.2, `3p's share of Hα: ${(L[1] / all).toFixed(3)}`);
  const width = L.reduce((s, p, l) => s + p * (up[l] + down[l] + 2 * d), 0) / all / (2 * Math.PI);
  near(model.naturalWidth(D, 3, 2), width, 0.06, 'Hα\'s natural width (Hz)');
  // where a laser to 3p makes only 3p → 2s, whose lower level lasts: 3p\'s own width and the drain\'s
  near(model.naturalWidth(P({ excitation: 'laser', laserLevel: 3 }), 3, 2), (up[1] + 2 * d) / (2 * Math.PI), 1e-3, 'from 3p alone');
});
test('a laser to 3p: the light is Lyβ and Hα, in the ratio of their A × energy; 3s and 3d stay dark', () => {
  const L = model.steadyLines(P({ excitation: 'laser', laserLevel: 3, window: 'all' }));
  const want = (model.einsteinA(3, 1, 1, 0) * model.ratio(3, 1)) / (model.einsteinA(3, 1, 2, 0) * model.ratio(3, 2));
  near(L[model.lineOf(3, 1)] / L[model.lineOf(3, 2)], want, 1e-9, 'Lyβ/Hα');
  const N = model.steadyPopulations(P({ excitation: 'laser', laserLevel: 3 }));
  assert.ok(N[model.stateOf(3, 0)] === 0 && N[model.stateOf(3, 2)] === 0, '3s, 3d');
});
test('the step response: a level fed only by the pump fills as 1 − e^(−Γt); the cascade lights the lower lines later', () => {
  // Γ: the level's decay and its drain from the glow
  const Q = P({ excitation: 'laser', laserLevel: 3, window: 'all' }), G = model.gamma(3, 1) + 1e9 / Q.glow;
  const ts = [0.1, 0.5, 1, 2, 4, 8].map((x) => x / G), { values, steady } = model.step(Q, 3, 1, ts);
  ts.forEach((t, i) => assert.ok(Math.abs(values[i] / steady - (1 - Math.exp(-G * t))) < 2e-3, `t = ${(G * t).toFixed(1)}/Γ: ${(values[i] / steady).toFixed(4)}`));
  // pumped at 5p: Paα (4 → 3) waits for 4 to fill from 5, Brα (5 → 4) does not
  const Q5 = P({ excitation: 'laser', laserLevel: 5, window: 'all' }), t = [0.2 / model.gamma(5, 1)];
  const br = model.step(Q5, 5, 4, t), pa = model.step(Q5, 4, 3, t);
  assert.ok(br.values[0] / br.steady > 3 * (pa.values[0] / pa.steady), `at 0.2/Γ(5p): Brα ${(br.values[0] / br.steady).toFixed(3)}, Paα ${(pa.values[0] / pa.steady).toFixed(3)} of steady`);
  // and every line ends at its steady value
  const end = model.glowEnd(P()), s = model.step(P(), 3, 2, [end]);
  near(s.values[0], s.steady, 1e-3, 'Hα at the end of the grid');
});
test('fine structure: 2p splits by 10.94 GHz (Dirac), as α²; Hα\'s components\' weights sum to 1', () => {
  // diracShift is in hartrees, with the reduced mass in it: Lyα is 3/8 of the reduced-mass hartree
  // (α² R∞ c μ / 16 (1 + 5α²/8) = 10.9435 GHz; the Lamb shifts, left out, make it 10.969)
  const MU = 1 / (1 + 1 / 1836.15267343), ghz = (s) => (model.diracShift(2, 1.5, s) - model.diracShift(2, 0.5, s)) * (model.lineHz(2, 1) / 0.375 / MU) / 1e9;
  assert.ok(Math.abs(ghz(1) - 10.9435) < 0.002, `${ghz(1).toFixed(4)} GHz`);
  near(ghz(12) / ghz(1), 144, 0.01, 'at 12 α');
  const c = model.components(P(), 3, 2);
  // seven fine-structure lines, at five frequencies: Dirac's levels depend on j alone
  assert.ok(c.length === 5, `Hα has 5 components (${c.length})`);
  near(c.reduce((s, x) => s + x.weight, 0), 1, 1e-9, 'Σ weights');
  assert.ok(Math.abs(model.sixj(2, 1, 1, 1, 2, 0) - 1 / Math.sqrt(6)) < 1e-12, '{1 ½ ½; ½ 1 0} = 1/√6');
});
test('Stark broadening: Hβ 4.8 nm wide at 10¹⁷ cm⁻³ and Hα 1.1 (Gigosos et al.), as N^(2/3); the Balmer lines merge where Inglis and Teller say', () => {
  const w = (n, m, N) => model.starkWidth(n, m, N) * model.wavelength(n, m);
  near(w(4, 2, 1e17), 4.8, 0.05, 'Hβ FWHM (nm)');
  near(w(4, 2, 1e16) / w(4, 2, 1e17), 10 ** (-2 / 3), 1e-9, 'N^(2/3)');
  // Hα, with its unshifted centre: 1.098 nm (N/10¹⁷)^0.678 from the same computations
  for (const N of [1e16, 1e17, 1e18]) near(w(3, 2, N), 1.098 * (N / 1e17) ** 0.678, 0.05, `Hα FWHM at ${N} (nm)`);
  // Inglis–Teller (ions and electrons): log N = 23.26 − 7.5 log n_max; there a line's width is
  // about the gap to the next
  for (const N of [1e13, 1e15, 1e17]) {
    const nmax = 10 ** ((23.26 - Math.log10(N)) / 7.5), n = Math.round(nmax);
    const gap = model.wavelength(n, 2) - model.wavelength(n + 1, 2), width = w(n, 2, N);
    assert.ok(width / gap > 0.5 && width / gap < 2, `N ${N}: n_max ${nmax.toFixed(1)}, width ${width.toFixed(3)} nm, gap ${gap.toFixed(3)} nm`);
  }
});
test('Doppler broadening: Δλ/λ = √(8 ln 2 kT / m c²), 7.16 × 10⁻⁵ at 10⁴ K', () => {
  near(model.dopplerWidth(1e4), 7.16e-7 * Math.sqrt(1e4 / 1.00794), 2e-3, 'FWHM');
});

console.log('helium');
// helium's lines by their terms: code (S·100 + n)·100 + L
const he = model.gas('helium'), HE = (o = {}) => P({ gas: 'helium', ...o });
const heState = (n, L, S) => he.states.findIndex((x) => x.code === (S * 100 + n) * 100 + L);
const heLine = (u, l) => { const U = heState(...u), D = heState(...l); return he.lines.findIndex((x) => x.upper === U && x.lower === D); };
const D3 = heLine([3, 2, 1], [2, 1, 1]), RED = heLine([3, 2, 0], [2, 1, 0]), BLUE = heLine([4, 2, 1], [2, 1, 1]), IR = heLine([2, 1, 1], [2, 0, 1]);
test('helium\'s wavelengths are NIST\'s (vacuum): D₃ 587.73, 667.82 … 1083.3 nm; D₃ is the reference', () => {
  // each line at its terms' centroids; NIST's strongest J line beside it
  for (const [i, nm, what] of [[D3, 587.7243, 'D₃'], [RED, 667.9996, '667.8'], [BLUE, 447.2729, '447.1'], [IR, 1083.3306, '1083'],
    [heLine([2, 1, 0], [1, 0, 0]), 58.4334, '58.4'], [heLine([3, 1, 0], [2, 0, 0]), 501.7077, '501.6']]) {
    assert.ok(Math.abs(he.lines[i].nm - nm) < 0.012 * (nm / 500), `${what}: ${he.lines[i].nm.toFixed(4)} nm, NIST ${nm}`);
  }
  assert.equal(he.lines[D3].ratio, 1);
});
test('helium\'s lifetimes from NIST\'s rates: 2¹P 0.555 ns, 2³P 97.9 ns, 3³D 14.1 ns, 2³S 2.2 hours, 2¹S 19.5 ms', () => {
  const tau = (n, L, S) => 1 / he.states[heState(n, L, S)].gamma;
  near(tau(2, 1, 0), 1 / (1.7989e9 + 1.9746e6), 1e-3, 'τ(2¹P)');
  near(tau(2, 1, 1), 1 / 1.0216e7, 1e-3, 'τ(2³P)');
  near(tau(3, 2, 1), 1 / 7.07e7, 0.01, 'τ(3³D)');
  near(tau(2, 0, 1), 1 / 1.272e-4, 1e-3, 'τ(2³S), by its magnetic-dipole line to 1¹S');
  near(tau(2, 0, 0), 1 / (51.3 + 1.97e-3), 1e-3, 'τ(2¹S), by two photons');
});
test('above n = 10 the rates carry on along each series: n*³ f(1¹S → n¹P) and n*³ A(n³D → 2³P) level off', () => {
  // the oscillator strength of a Rydberg series falls as n*⁻³; A as ν² f (the lower level fixed)
  const IP = 198310.66637 / 109737.31568, nstar = (s) => 1 / Math.sqrt(IP - he.states[s].E);
  // the 1¹P series: n*³ times its line's A over ν² is the oscillator strength's n*³ f, up to a constant
  const f = (n) => {
    const u = heState(n, 1, 0), i = heLine([n, 1, 0], [1, 0, 0]);
    return { n, x: nstar(u) ** 3 * model.lineA('helium', i) / (1e7 / he.lines[i].nm) ** 2 };
  };
  const at = [8, 9, 10, 11, 12, 15, 20].map(f);
  for (const { n, x } of at) near(x, at[2].x, 0.04, `n*³ f(1¹S → ${n}¹P), against 10¹P's`);
});
test('a nebula\'s helium (Case B, 10⁴ K): 447.1/587.6 0.37, 667.8/587.6 0.28 (Porter et al. 2012), three quarters of it triplets', () => {
  const L = model.steadyLines(HE({ excitation: 'recombination', temperature: 10000, caseB: true, density: 100, glow: 1e12 }));
  near(L[BLUE] / L[D3], 0.37, 0.15, '447.1/587.6');
  near(L[RED] / L[D3], 0.28, 0.15, '667.8/587.6');
  assert.equal(L[heLine([2, 1, 0], [1, 0, 0])], 0, 'Case B: no 58.4 nm');
});
test('a helium discharge: D₃ the brightest visible line; hotter, the singlets gain on the triplets (exchange falls off above threshold)', () => {
  const vis = (L) => he.lines.map((l, i) => i).filter((i) => he.lines[i].nm > 380 && he.lines[i].nm < 750).sort((a, b) => L[b] - L[a]);
  const L = model.steadyLines(HE()), cool = model.steadyLines(HE({ temperature: 5000 })), hot = model.steadyLines(HE({ temperature: 80000 }));
  assert.equal(vis(L)[0], D3, `the brightest visible: ${he.lines[vis(L)[0]].nm.toFixed(1)} nm`);
  const r = (x) => x[RED] / x[D3];
  assert.ok(r(cool) < r(L) && r(L) < r(hot), `667.8/587.6: ${r(cool).toFixed(3)} at 5000 K, ${r(L).toFixed(3)} at 20 000 K, ${r(hot).toFixed(3)} at 80 000 K`);
});
test('helium\'s fine structure: D₃\'s six J lines at NIST\'s energies (3³D₁ → 2³P₀ 1.07 cm⁻¹ from the rest), apart as α²', () => {
  const c = model.componentsLine(HE(), D3, 1), c12 = model.componentsLine(HE(), D3, 12);
  assert.equal(c.length, 6);
  near(c.reduce((s, x) => s + x.weight, 0), 1, 1e-9, 'Σ weights');
  const sigma = 1e7 / he.lines[D3].nm, at = (cs, tj, tk) => cs.find((x) => x.tj === tj && x.tk === tk).ratio;
  const split = (cs) => (at(cs, 6, 4) - at(cs, 2, 0)) * sigma; // cm⁻¹
  near(split(c), 169087.82825 - 169086.76391 + (186101.54358 - 186101.59278), 0.01, '3³D₃→2³P₂ against 3³D₁→2³P₀ (cm⁻¹)');
  near(split(c12) / split(c), 144, 1e-6, 'at 12 α');
});
test('helium\'s low lines broaden less than hydrogen\'s: their levels\' quadratic Stark effect', () => {
  // Hβ and 447.1 nm, both from n = 4 to n = 2, in a dense plasma: the share of each line's power in
  // the bin at its centre (the narrower the line, the more)
  const k = 81, a = 0.5 * FS, b = 2.5 * FS, sharp = (x, f) => tone(x, f, a, b) ** 2 / band(x, f, 40, a, b);
  const fH = keyFreq(k) * model.ratio(4, 2), fHe = keyFreq(k) * he.lines[BLUE].ratio;
  const h = render(k, P({ density: 3e16 }), 0.8, 2.5), e = render(k, HE({ density: 3e16 }), 0.8, 2.5);
  assert.ok(sharp(e, fHe) > 2 * sharp(h, fH), `helium ${sharp(e, fHe).toFixed(3)}, hydrogen ${sharp(h, fH).toFixed(3)}`);
});
test('D₃ sounds on the key\'s note, 667.8 nm at its ratio below', () => {
  const k = 81, x = render(k, HE({ density: 100 }), 0.8, 2.5), f = keyFreq(k), a = 0.5 * FS, b = 2.5 * FS;
  for (const [i, name] of [[D3, 'D₃'], [RED, '667.8']]) {
    const g = f * he.lines[i].ratio, c = cents(centre(x, g, 10, a, b), g);
    assert.ok(Math.abs(c) < 1.5, `${name} ${c.toFixed(2)} ¢`);
  }
  assert.ok(Math.abs(cents(f * he.lines[RED].ratio, f) - 1200 * Math.log2(587.73 / 668.0)) < 1, 'the red line\'s ratio');
});

console.log('molecular hydrogen');
// H₂'s levels by their codes: MOLECULE + state·10⁴ + v·100 + J (0 X, 1 B, 2 C⁺, 3 C⁻, 4 d⁺, 5 d⁻, 6 a)
const h2 = model.gas('molecular'), H2 = (o = {}) => P({ gas: 'molecular', ...o });
const h2State = (s, v, J) => h2.states.findIndex((x) => x.code === 1e6 + s * 1e4 + v * 100 + J);
const h2Line = (u, l) => { const U = h2State(...u), D = h2State(...l); return h2.lines.findIndex((x) => x.upper === U && x.lower === D); };
const S10 = h2Line([0, 1, 3], [0, 0, 1]), S21 = h2Line([0, 2, 3], [0, 1, 1]), FQ1 = h2Line([5, 0, 1], [6, 0, 1]);
test('H₂\'s wavelengths (vacuum): 1–0 S(1) 2121.8 nm, 1–0 Q(1) 2406.6, 0–0 S(0) 28.22 µm; Lyman 0–0 R(0) 110.81, Werner 0–0 Q(1) 100.98; Fulcher Q1 601.83 and 612.18 (air)', () => {
  for (const [i, nm, tol, what] of [[S10, 2121.834, 0.01, '1–0 S(1)'], [h2Line([0, 1, 1], [0, 0, 1]), 2406.59, 0.02, '1–0 Q(1)'], [h2Line([0, 0, 2], [0, 0, 0]), 28218.8, 0.5, '0–0 S(0)'],
    [h2Line([1, 0, 1], [0, 0, 0]), 110.8127, 0.002, 'Lyman 0–0 R(0)'], [h2Line([3, 0, 1], [0, 0, 1]), 100.9770, 0.002, 'Werner 0–0 Q(1)'],
    [FQ1, airToVacuum(601.83), 0.01, 'Fulcher Q1 0–0'], [h2Line([5, 1, 1], [6, 1, 1]), airToVacuum(612.18), 0.2, 'Fulcher Q1 1–1']]) {
    assert.ok(Math.abs(h2.lines[i].nm - nm) < tol, `${what}: ${h2.lines[i].nm.toFixed(4)} nm, measured ${nm.toFixed(4)}`);
  }
  assert.equal(h2.lines[S10].ratio, 1, '1–0 S(1) is the reference');
});
test('H₂\'s rates: 1–0 S(1) 3.47 × 10⁻⁷ s⁻¹ and 0–0 S(0) 2.94 × 10⁻¹¹ (Wolniewicz et al. 1998), B v′ = 0 lives 0.54 ns, d v′ = 0 40 ns; the ground state on the slow clock', () => {
  near(model.lineA('molecular', S10), 3.47e-7, 0.01, 'A(1–0 S(1))');
  near(model.lineA('molecular', h2Line([0, 0, 2], [0, 0, 0])), 2.94e-11, 0.01, 'A(0–0 S(0))');
  near(1 / h2.states[h2State(1, 0, 1)].gamma, 0.54e-9, 0.05, 'τ(B, v′ = 0, J′ = 1)');
  near(1 / h2.states[h2State(5, 0, 1)].gamma, 40e-9, 1e-3, 'τ(d, v′ = 0)');
  assert.equal(h2.lines[S10].clock, 1, 'the ground state\'s lines run on the slow clock');
  assert.equal(h2.lines[FQ1].clock, 0, 'the electronic bands on the fast one');
});
test('fluorescence and heat tell apart in the infrared: 2–1 S(1)/1–0 S(1) about 0.55 in starlight (Black & van Dishoeck 1987), 0.08 at 2000 K', () => {
  const r = (L) => L[S21] / L[S10];
  const uv = r(model.steadyLines(H2({ excitation: 'recombination', caseB: true, atoms: 0 }))), hot = r(model.steadyLines(H2({ excitation: 'thermal', temperature: 2000, atoms: 0 })));
  assert.ok(uv > 0.4 && uv < 0.8, `starlight: ${uv.toFixed(3)}`);
  assert.ok(hot > 0.06 && hot < 0.11, `2000 K: ${hot.toFixed(3)}`);
});
test('heat holds the molecules in thermal equilibrium: ortho (odd J) three times para at 2000 K, the levels by their Boltzmann factors', () => {
  const N = model.steadyPopulations(H2({ excitation: 'thermal', temperature: 2000, atoms: 0 }));
  let o = 0, p = 0;
  h2.states.forEach((x, i) => { if (x.code >= 1e6 && x.code < 1e6 + 1e4) ((x.code % 100) % 2 ? (o += N[i]) : (p += N[i])); });
  near(o / p, 3, 0.01, 'ortho/para');
  const a = h2State(0, 1, 3), b = h2State(0, 0, 1), kT = 0.6950348 * 2000 / 109737.316;
  near(N[a] / N[b], (h2.states[a].weight / h2.states[b].weight) * Math.exp(-(h2.states[a].E - h2.states[b].E) / kT), 0.02, 'X(1, 3)/X(0, 1)');
});
test('a hydrogen tube: the Fulcher band\'s Q lines the brightest visible lines of the molecule, Q1 0–0 among them; the atoms\' share of the light as asked', () => {
  const L = model.steadyLines(H2({ atoms: 0 }));
  const vis = h2.lines.map((l, i) => i).filter((i) => h2.lines[i].nm > 380 && h2.lines[i].nm < 750).sort((a, b) => L[b] - L[a]).slice(0, 4);
  for (const i of vis) assert.equal(Math.floor((h2.states[h2.lines[i].upper].code - 1e6) / 1e4), 5, `${h2.lines[i].nm.toFixed(1)} nm is not a Fulcher Q line`);
  assert.ok(vis.includes(FQ1), 'Q1 0–0');
  for (const atoms of [20, 50]) {
    const M = model.steadyLines(H2({ atoms }));
    let a = 0, all = 0;
    M.forEach((x, i) => { all += x; if (i >= h2.atomLines) a += x; });
    near(a / all, atoms / 100, 1e-6, `the atoms' share at ${atoms} %`);
  }
});
test('H₂\'s glow keeps at most 400 lines a band, and 1–0 S(1) sounds on the key\'s note', () => {
  assert.ok(model.glowKept(H2({ window: 'all' })) <= 1200, 'kept lines');
  const k = 81, x = render(k, H2({ window: 'infrared', density: 100, excitation: 'thermal', temperature: 2000, atoms: 0 }), 0.8, 2.5), f = keyFreq(k), a = 0.5 * FS, b = 2.5 * FS;
  const c = cents(centre(x, f, 10, a, b), f);
  assert.ok(Math.abs(c) < 1.5, `1–0 S(1) ${c.toFixed(2)} ¢`);
});

console.log('engine');
// The lines are as wide as their levels' lifetimes in slow motion (Hα and Hβ about 2 Hz, from 2p's
// 1.6 ns): their centres are measured on high keys, where a hertz is a small share.
test('Hα sounds on the key\'s note and Hβ at 27/20 of it: every line at its exact ratio', () => {
  for (const k of [69, 81, 93]) {
    const x = render(k, P({ density: 100 }), 0.8, 6.5), f = keyFreq(k), a = 0.5 * FS, b = 6.5 * FS;
    for (const [n, name] of [[3, 'Hα'], [4, 'Hβ']]) {
      const g = f * model.ratio(n, 2), c = cents(centre(x, g, 10, a, b), g);
      assert.ok(Math.abs(c) < 1.5, `key ${k}: ${name} ${c.toFixed(2)} ¢`);
    }
    assert.ok(band(x, f, 10, a, b) > 30 * band(x, f * 1.06, 10, a, b), `key ${k}: Hα stands out`);
  }
});
test('the tuning moves the key\'s note, and the lines with it', () => {
  const Q = P({ density: 100, temperament: 'werckmeister' });
  const k = 84, f = tunedFreq(Q, k), x = render(k, Q, 0.8, 2.5), a = 0.5 * FS, b = 2.5 * FS;
  assert.ok(Math.abs(cents(f, keyFreq(k))) > 10, 'Werckmeister moves C by 12 ¢');
  assert.ok(Math.abs(cents(centre(x, f, 10, a, b), f)) < 1.5, `${cents(centre(x, f, 10, a, b), f).toFixed(2)} ¢`);
});
test('the lines\' strengths follow the model: Hα over Hβ in the sound as in the lamp', () => {
  const Q = P({ density: 100 }), k = 69, f = keyFreq(k), L = model.steadyLines(Q);
  const x = render(k, Q, 0.8, 4.5), a = 0.5 * FS, b = 4.5 * FS;
  const db = 10 * Math.log10(band(x, f, 12, a, b) / band(x, f * model.ratio(4, 2), 12, a, b)), want = 10 * Math.log10(balmer(L, 3) / balmer(L, 4));
  assert.ok(Math.abs(db - want) < 1.5, `Hα/Hβ ${db.toFixed(1)} dB, the lamp ${want.toFixed(1)} dB`);
});
test('the window: Lyman lines only through the ultraviolet one, the visible keeps Balmer\'s', () => {
  const k = 33, f = keyFreq(k), a = 0.5 * FS, b = 1.5 * FS;
  const lyA = f * model.ratio(2, 1);
  const vis = render(k, P({ density: 100 }), 0.8, 1.5), uv = render(k, P({ density: 100, window: 'ultraviolet' }), 0.8, 1.5);
  assert.ok(tone(uv, lyA, a, b) > 100 * tone(vis, lyA, a, b), 'Lyα');
  assert.ok(tone(vis, f, a, b) > 100 * tone(uv, f, a, b), 'Hα');
});
test('the lamp keeps its level through every window and at every temperature, from 1000 K (within 2.5 dB of the defaults, over eight notes)', () => {
  const e = new HydrogenEngine(FS), bL = new Float32Array(128), bR = new Float32Array(128);
  const level = (o) => { // each note's power from 1 s to 3 s
    let s = 0;
    e.setParams(P({ ...o, slowmo: 1e7 }));
    for (const k of [45, 50, 55, 60, 65, 70, 75, 80]) {
      e.allNotesOff(); e.noteOn(k, 0.8);
      for (let b = 0; b < 1125; b++) { e.process(bL, bR, 128); if (b >= 375) for (const v of bL) s += v * v; }
    }
    return 10 * Math.log10(s);
  };
  const lamp = level({});
  for (const temperature of [1000, 2000, 5000, 100000]) for (const window of ['visible', 'infrared']) {
    const d = level({ temperature, window }) - lamp;
    assert.ok(Math.abs(d) < 2.5, `${temperature} K, ${window}: ${d.toFixed(1)} dB`);
  }
});
test('density widens the lines (the Stark effect): Hβ\'s peak spreads out', () => {
  const k = 81, f = keyFreq(k) * model.ratio(4, 2), a = 0.5 * FS, b = 2.5 * FS;
  // the share of the sound in the bin at Hβ's centre: most when the plasma is thin
  const narrow = (x) => tone(x, f, a, b) / rms(x, a, b);
  const thin = render(k, P({ density: 100 }), 0.8, 2.5), dense = render(k, P({ density: 1e18 }), 0.8, 2.5);
  assert.ok(narrow(thin) > 3 * narrow(dense), `${narrow(thin).toFixed(1)} against ${narrow(dense).toFixed(1)}`);
});
test('pitch bend is a redshift: every line moves by the same ratio', () => {
  const e = new HydrogenEngine(FS), k = 81, f = keyFreq(k), bL = new Float32Array(128), bR = new Float32Array(128);
  e.setParams(P({ density: 100 })); e.handle({ type: 'bend', value: -1 }); e.noteOn(k, 0.8);
  const x = new Float32Array(2.5 * FS);
  for (let s = 0; s < x.length; s += 128) { e.process(bL, bR, 128); x.set(bL.subarray(0, Math.min(128, x.length - s)), s); }
  const z = 2 ** (-2 / 12), a = 0.5 * FS, b = x.length;
  for (const [n, name] of [[3, 'Hα'], [4, 'Hβ']]) {
    const g = f * z * model.ratio(n, 2), c = cents(centre(x, g, 10, a, b), g);
    assert.ok(Math.abs(c) < 1.5, `${name} ${c.toFixed(2)} ¢`);
  }
});
test('a lamp goes out after its key: with the shutter open, its lines fade as its levels empty (the slowest in the glow\'s time), then it ends', () => {
  // every level empties at least as fast as the glow drains it, so the light is below e^(−t/τ),
  // τ = 60 ns in slow motion (3 s), and below −60 dB, where the lamp ends, within ln(10⁶) τ
  const Q = P({ shutter: 30 }), tau = Q.glow * 1e-9 * Q.slowmo, end = Math.log(1e6) * tau;
  const x = render(57, Q, 0.8, Math.ceil(2 + end), undefined, 1), e = x.engine;
  const lit = rms(x, 0.5 * FS, FS), after = rms(x, Math.round((1 + 3 * tau) * FS), Math.round((1.5 + 3 * tau) * FS));
  assert.ok(lit > 0.01 && after < Math.exp(-1.5) * lit, `${(20 * Math.log10(after / lit)).toFixed(1)} dB after 3 τ`);
  assert.equal(e.voiceCount(), 0, 'it ends');
  assert.ok(x.subarray(Math.ceil((1 + end) * FS)).every((v) => v === 0), 'silent after');
});
test('the shutter closes on release: 60 dB down in its time, then the lamp ends; open, the atoms fade alone', () => {
  const T = 0.5, x = render(57, P({ shutter: T }), 0.8, 3, undefined, 1), e = x.engine;
  const open = render(57, P({ shutter: 30 }), 0.8, 3, undefined, 1);
  const lit = rms(x, 0.5 * FS, FS), half = rms(x, (1 + T / 2) * FS, (1 + T / 2 + 0.05) * FS), openHalf = rms(open, (1 + T / 2) * FS, (1 + T / 2 + 0.05) * FS);
  const db = 20 * Math.log10(half / lit), dbOpen = 20 * Math.log10(openHalf / lit);
  assert.ok(db < dbOpen - 20, `T/2 after the release: ${db.toFixed(1)} dB with the shutter, ${dbOpen.toFixed(1)} dB open`);
  assert.equal(e.voiceCount(), 0, 'it ends within T');
  assert.ok(Math.max(...x.slice(Math.round((1 + T + 0.05) * FS)).map(Math.abs)) === 0, 'silent after');
  assert.equal(open.engine.voiceCount(), 1, 'open, the lamp still glows 2 s on');
});
test('Space keeps the lamps lit until it comes up', () => {
  const e = new HydrogenEngine(FS), bL = new Float32Array(128), bR = new Float32Array(128);
  e.setParams(P()); e.setSustain(true); e.noteOn(60, 0.7); e.noteOff(60);
  for (let b = 0; b < 400; b++) e.process(bL, bR, 128);
  assert.equal(e.voiceCount(), 1);
  e.setSustain(false);
  for (let b = 0; b < 6000; b++) e.process(bL, bR, 128);
  assert.equal(e.voiceCount(), 0);
});
test('the page\'s reports: the lines heard, strongest Hα, and the levels lit', () => {
  const e = new HydrogenEngine(FS), bL = new Float32Array(128), bR = new Float32Array(128), got = {};
  e.post = (m) => { got[m.type] = m; };
  e.setParams(P()); e.noteOn(57, 0.8);
  for (let b = 0; b < 400; b++) e.process(bL, bR, 128);
  const lines = got.lines.lines.sort((x, y) => y.power - x.power);
  assert.equal(lines[0].line, model.lineOf(3, 2), 'Hα first');
  assert.ok(got.levels.lit && got.levels.pops[model.stateOf(3, 1)] > 0, 'the levels');
});
test('every preset, and the extremes, on every octave: finite, and a chord stays under 1', () => {
  const sets = [...PRESETS.map((p) => P(p.p)), P({ density: 1e18, temperature: 100000, window: 'all' }), P({ slowmo: 1e6, alphaScale: 40, window: 'all' }),
    P({ excitation: 'laser', laserLevel: 30, slowmo: 1e9 }), P({ excitation: 'recombination', temperature: 1000, glow: 5 })];
  for (const p of sets) {
    const e = new HydrogenEngine(FS), bL = new Float32Array(128), bR = new Float32Array(128);
    e.setParams(p);
    for (const k of [21, 45, 69, 93, 108]) e.noteOn(k, 0.7);
    for (let b = 0; b < 200; b++) { e.process(bL, bR, 128); assert.ok(bL.every(Number.isFinite) && bR.every(Number.isFinite), 'NaN'); }
  }
  let pk = 0;
  const e = new HydrogenEngine(FS), bL = new Float32Array(128), bR = new Float32Array(128);
  e.setParams(P());
  for (const k of [48, 52, 55, 60]) e.noteOn(k, 1);
  for (let b = 0; b < 800; b++) { e.process(bL, bR, 128); for (const v of bL) pk = Math.max(pk, Math.abs(v)); }
  assert.ok(pk > 0.05 && pk < 1, `peak ${pk}`);
});
test('a lamp changed while keys sound: the sounding lamps carry on, the next key lights the new one', () => {
  const e = new HydrogenEngine(FS), bL = new Float32Array(128), bR = new Float32Array(128);
  e.setParams(P()); e.noteOn(57, 0.8);
  for (let b = 0; b < 100; b++) e.process(bL, bR, 128);
  for (let i = 0; i < 6; i++) { e.setParams(P({ temperature: 20000 + 5000 * i, excitation: i % 2 ? 'recombination' : 'discharge' })); e.process(bL, bR, 128); }
  e.noteOn(60, 0.8);
  for (let b = 0; b < 100; b++) { e.process(bL, bR, 128); assert.ok(bL.every(Number.isFinite)); }
  assert.equal(e.voiceCount(), 2);
});
test('Press: a held lamp\'s discharge current rises with its key\'s press, up to four times: its lines twice as strong (√ of the current); a key\'s own press (MPE) takes its level over from the strike, as a strike as hard as the press would hold it; before the press, or with none, as it was', () => {
  // the key held, its press from the block at 0.5 s (188 blocks), measured from 0.6 s on (a key's
  // own, which takes over in a tenth of a second, from 1.2 s)
  const run = (press, key = 60, vel = 0.8, own = false) => {
    const e = new HydrogenEngine(FS); e.setParams(DEFAULTS); e.noteOn(60, vel);
    const n = 3 * FS, L = new Float32Array(n), b = new Float32Array(128), c = new Float32Array(128);
    for (let s = 0; s < n; s += 128) { if (press !== undefined && s === 128 * 188) e.handle({ type: 'pressure', key, value: press, own }); e.process(b, c, 128); L.set(b.subarray(0, Math.min(128, n - s)), s); }
    return L;
  };
  const level = (x, from = 0.6) => { let s = 0; for (let i = from * FS; i < 2.9 * FS; i++) s += x[i] * x[i]; return Math.sqrt(s); };
  const same = (x, y, what) => { const i = x.findIndex((v, j) => !Object.is(v, y[j])); assert.ok(i < 0, `${what}: differs from sample ${i}`); };
  const plain = run(), full = run(1), half = run(0.5);
  same(full.subarray(0, 128 * 188), plain.subarray(0, 128 * 188), 'before the press');
  same(run(0), plain, 'a press of none');
  assert.ok(Math.abs(level(full) / level(plain) / 2.0 - 1) < 0.005, `pressed fully: ${(level(full) / level(plain)).toFixed(3)}×`);
  assert.ok(Math.abs(level(half) / level(plain) / 1.581 - 1) < 0.005, `pressed halfway: ${(level(half) / level(plain)).toFixed(3)}×`);
  same(run(1, -1), full, 'the channel\'s pressure as the key\'s');
  same(run(1, 61), plain, 'another key\'s');
  // its own press (MPE): the level a strike as hard as the press, pressed as hard, holds
  same(run(1, 60, 0.8, true).subarray(0, 128 * 188), plain.subarray(0, 128 * 188), 'before its own press');
  for (const p of [1, 0.5, 0.2]) {
    const own = level(run(p, 60, 0.8, true), 1.2), as = level(run(p, -1, p), 1.2);
    assert.ok(Math.abs(own / as - 1) < 0.01, `its own press of ${p}: ${(own / as).toFixed(4)} of a strike of ${p} pressed as hard`);
    const soft = level(run(p, 60, 0.3, true), 1.2);
    assert.ok(Math.abs(soft / own - 1) < 0.01, `its own press of ${p}: a soft strike's ${(soft / own).toFixed(4)} of a hard one's`);
  }
});
test('CPU: ten lamps through the open window (96 lines each) render three times faster than real time', () => {
  const e = new HydrogenEngine(FS), bL = new Float32Array(128), bR = new Float32Array(128);
  e.setParams(P({ window: 'all' }));
  for (let i = 0; i < 10; i++) e.noteOn(36 + 5 * i, 0.7);
  const t0 = performance.now();
  for (let b = 0; b < 375 * 2; b++) e.process(bL, bR, 128);
  const ms = performance.now() - t0;
  assert.ok(ms < 667, `${ms.toFixed(0)} ms for 2 s`);
});

test('CPU: ten lamps of molecular hydrogen through the open window render three times faster than real time', () => {
  const e = new HydrogenEngine(FS), bL = new Float32Array(128), bR = new Float32Array(128);
  e.setParams(H2({ window: 'all' }));
  for (let i = 0; i < 10; i++) e.noteOn(36 + 5 * i, 0.7);
  const t0 = performance.now();
  for (let b = 0; b < 375 * 2; b++) e.process(bL, bR, 128);
  const ms = performance.now() - t0;
  assert.ok(ms < 667, `${ms.toFixed(0)} ms for 2 s`);
});

// What the Quality setting trims (the README says it): fewer lamps at once, and fewer lines each
// (96, 40, 16: the strongest).
test('Quality: past 16 lamps at Medium and 8 at Low the oldest goes out (32 at High); the lamp keeps its pitch and level', () => {
  const bL = new Float32Array(128), bR = new Float32Array(128);
  for (const [quality, cap] of [['high', 32], ['medium', 16], ['low', 8]]) {
    const e = new HydrogenEngine(FS);
    e.setQuality(quality); e.setParams(P()); e.setSustain(true);
    for (let i = 0; i < 36; i++) { e.noteOn(36 + i, 0.7); e.process(bL, bR, 128); }
    assert.equal(e.voiceCount(), cap, quality);
  }
  const k = 81, f = keyFreq(k), Q = P({ window: 'all', density: 100 }), hi = render(k, Q, 0.7, 2.5), a = 0.5 * FS, b = 2.5 * FS;
  for (const quality of ['medium', 'low']) {
    const x = render(k, Q, 0.7, 2.5, quality);
    const c = cents(centre(x, f, 10, a, b), f), d = 20 * Math.log10(rms(x, a) / rms(hi, a));
    assert.ok(Math.abs(c) < 1.5 && Math.abs(d) < 1.5, `${quality}: Hα ${c.toFixed(3)} ¢, ${d.toFixed(2)} dB`);
  }
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
