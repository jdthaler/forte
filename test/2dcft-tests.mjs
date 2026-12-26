// 2d CFTs checks.
// Run: node test/2dcft-tests.mjs
//
// The physics against what is known independently, written here: the Ising model's, the Dirac
// fermion's and SU(2)₁'s partition functions in Jacobi theta functions, modular invariance,
// T-duality, the Kosterlitz–Thouless junction, Cardy's formula for a hot ring, the rotation axes
// of the regular solids, and every count of states summed by hand; off criticality, the massive free
// fermions' ground states as Bessel sums and their ensembles from their modes. Then the engine against the
// model: the lines it plays read back from its sound by Fourier sums, which know nothing of how it
// makes them, and its loudness against the energy the strike leaves. Both are the C++
// (native/instruments/2dcft), built as WebAssembly: the model's functions through 2dcft-wasm.js.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, PRESETS } from '../2dcft/src/2dcft-instrument.js';
import { wasmModel } from '../2dcft/src/2dcft-wasm.js';
import { GROUPS, lockedRational, theoryId, controlsOf, member, radiusOf, SERIES, NAMED_THEORIES, namedOf, namedControls, ISOLATED, MINIMALS, C1 as C1_LIST, KNOWN, vertexField, primaryList, minimalFlow, seriesFlow, cOfCoset, slideTargets, slideTarget, primaryAt, familyHead, mOf, lOf, cardyOf, earLines, pickupsOf, boundaryStates, keptQuench, endName, stripEnds, keyName, strikeOf, warmth } from '../2dcft/src/2dcft-params.js';
import { loadEngine } from '../tools/engine.mjs';
import { Player } from '../tools/headless.mjs';
import { keyFreq } from '../shared/dsp.js';
import { tunedFreq } from '../shared/tuning.js';
import { slideValue } from '../shared/midi.js';
import { slideOf } from '../shared/expression.js';
import { wardTable, familyDensity, probeDensity, outcomes, fieldState, fieldGrid, fieldEnergy, seed } from '../2dcft/src/2dcft-sheet.js';

const Engine = await loadEngine(INSTRUMENT);
const M = await wasmModel();
const C1 = M.THEORIES.slice(0, 5); // the c = 1 catalog; the minimal models follow it, then the theories past c = 1
const MINIMAL_IDS = M.THEORIES.slice(5, 65), ISINGS = M.THEORIES.slice(65, 125), BEYOND = M.THEORIES.slice(125);

const FS = 48000, TAU = 2 * Math.PI, OUT = 0.04, BL = 128, DEG = Math.PI / 180;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const near = (a, b, rel, what) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${what}: ${a} vs ${b} (± ${(100 * rel).toPrecision(2)} %)`);
const cents = (a, b) => 1200 * Math.log2(a / b);
const dB = (x) => 10 * Math.log10(x);
const at = (t) => (Math.round((t * FS) / BL) * BL) / FS; // a time on a block's edge, where events land
const ON_LINE = ['circle', 'orbifold'], SOLIDS = ['tetrahedral', 'octahedral', 'icosahedral'];

// Play events ([t, 'on', key, vel], …: tools/headless.mjs) through the engine, as the page does:
// both channels.
const play = (params, events, sec, { quality } = {}) => {
  const p = new Player(INSTRUMENT, Engine, FS, params, { quality });
  try { return p.render(sec, events); } finally { p.engine.destroy?.(); } // (the many engines here would fill the WebAssembly's memory)
};
// the controls that name a theory of the catalog: the Theory control's own, or a minimal model's
const theoryP = (t) => controlsOf(t); // the controls that name a theory
const mono = (params, events, sec, o) => play(params, events, sec, o)[0];

// x's phasor at f over [a, b) s, Hann-windowed: the amplitude of a sine there, and its phase
// (sin(2πft + φ) gives φ).
function phasor(x, f, a, b) {
  const i0 = Math.round(a * FS), i1 = Math.round(b * FS), w = (TAU * f) / FS;
  let c = 0, s = 0;
  for (let i = i0; i < i1; i++) { const h = 0.5 - 0.5 * Math.cos((TAU * (i - i0)) / (i1 - i0)); c += h * x[i] * Math.cos(w * i); s += h * x[i] * Math.sin(w * i); }
  return { amp: (4 * Math.hypot(c, s)) / (i1 - i0), phase: Math.atan2(c, s) };
}
// The strongest frequency within ±20 ¢ of f0 in x over [a, b) s (golden-section search).
function peak(x, f0, a, b) {
  let lo = f0 * 2 ** (-20 / 1200), hi = f0 * 2 ** (20 / 1200);
  for (let i = 0; i < 40; i++) { const m1 = hi - 0.618 * (hi - lo), m2 = lo + 0.618 * (hi - lo); if (phasor(x, m1, a, b).amp > phasor(x, m2, a, b).amp) hi = m2; else lo = m1; }
  return (lo + hi) / 2;
}
// x's mean power over [a, b) s
function power(x, a, b) {
  const i0 = Math.round(a * FS), i1 = Math.round(b * FS);
  let p = 0;
  for (let i = i0; i < i1; i++) p += x[i] * x[i];
  return p / (i1 - i0);
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---- Jacobi's theta functions and Dedekind's eta, as q-series (q = e^(2πiτ)), complex ----
const cx = (re, im = 0) => ({ re, im });
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cabs = (a) => Math.hypot(a.re, a.im);
const qpow = (t1, t2, x) => { const m = Math.exp(-TAU * t2 * x), p = TAU * t1 * x; return cx(m * Math.cos(p), m * Math.sin(p)); };
function theta(k, t1, t2) { // θ2 = Σ q^((n+½)²/2), θ3 = Σ q^(n²/2), θ4 = Σ (−1)ⁿ q^(n²/2)
  let re = 0, im = 0;
  for (let n = -60; n <= 60; n++) {
    const q = qpow(t1, t2, k === 2 ? (n + 0.5) ** 2 / 2 : (n * n) / 2), sg = k === 4 && n % 2 ? -1 : 1;
    re += sg * q.re; im += sg * q.im;
  }
  return cx(re, im);
}
function eta(t1, t2) { // q^(1/24) Π (1 − qⁿ)
  let e = qpow(t1, t2, 1 / 24);
  for (let n = 1; n < 400; n++) { const q = qpow(t1, t2, n); e = cmul(e, cx(1 - q.re, -q.im)); }
  return e;
}
// The critical Ising model: ½(|θ2/η| + |θ3/η| + |θ4/η|). A Dirac fermion: ½(|θ2|² + |θ3|² + |θ4|²)/|η|².
// SU(2) at level 1: |χ0|² + |χ½|², χ0 = θ3(2τ)/η, χ½ = θ2(2τ)/η (Di Francesco et al., ch. 10 and 15).
const ising = (t1, t2) => { const e = cabs(eta(t1, t2)); return (cabs(theta(2, t1, t2)) + cabs(theta(3, t1, t2)) + cabs(theta(4, t1, t2))) / (2 * e); };
const dirac = (t1, t2) => (cabs(theta(2, t1, t2)) ** 2 + cabs(theta(3, t1, t2)) ** 2 + cabs(theta(4, t1, t2)) ** 2) / (2 * cabs(eta(t1, t2)) ** 2);
const su2 = (t1, t2) => (cabs(theta(3, 2 * t1, 2 * t2)) ** 2 + cabs(theta(2, 2 * t1, 2 * t2)) ** 2) / cabs(eta(t1, t2)) ** 2;
const TAUS = [[0, 1], [0.3, 0.8], [-0.21, 1.7], [0.5, 0.6], [0.1, 0.35]];

console.log('physics');
test('the partition functions are the known ones: the orbifold at √2 is two Ising models, the circle at √2 a Dirac fermion, at 1 SU(2)₁ (theta functions; to 1e-12)', () => {
  for (const [t1, t2] of TAUS) {
    near(M.partition('orbifold', Math.SQRT2, t1, t2), ising(t1, t2) ** 2, 1e-12, `Ising² at τ = ${t1} + ${t2}i`);
    near(M.partition('circle', Math.SQRT2, t1, t2), dirac(t1, t2), 1e-12, `Dirac at τ = ${t1} + ${t2}i`);
    near(M.partition('circle', 1, t1, t2), su2(t1, t2), 1e-12, `SU(2)₁ at τ = ${t1} + ${t2}i`);
  }
});
test('every theory is modular invariant: Z(τ) = Z(τ + 1) = Z(−1/τ) (to 1e-12)', () => {
  for (const t of M.THEORIES) for (const R of ON_LINE.includes(t) ? [0.7, 1.3, 2.9] : [1]) for (const [t1, t2] of TAUS) {
    const z = M.partition(t, R, t1, t2), d = t1 * t1 + t2 * t2;
    near(M.partition(t, R, t1 + 1, t2), z, 1e-12, `${t} ${R}: T`);
    near(M.partition(t, R, -t1 / d, t2 / d), z, 1e-12, `${t} ${R}: S`);
  }
});
const sameSpectrum = (a, b, what) => {
  assert.equal(a.length, b.length, `${what}: lines`);
  a.forEach((l, i) => { near(l.delta, b[i].delta, 1e-9, `${what}: Δ`); assert.equal(l.count, b[i].count, `${what}: count at Δ = ${l.delta}`); });
};
test('T-duality: R and 1/R are one theory; the orbifold at R = 1 is the circle at R = 2 (Kosterlitz–Thouless); every count a whole number, one vacuum', () => {
  for (const t of ON_LINE) for (const R of [1.618034, 2.5, 4]) sameSpectrum(M.spectrum(t, 1 / R, 12), M.spectrum(t, R, 12), `${t} at ${R} and 1/${R}`);
  sameSpectrum(M.spectrum('orbifold', 1, 12), M.spectrum('circle', 2, 12), 'orbifold 1, circle 2');
  for (const t of M.THEORIES) for (const R of ON_LINE.includes(t) ? [0.6, 1, 1.618034, 3.7] : [1]) {
    const s = M.spectrum(t, R, 10);
    assert.ok(s.every((l) => l.count >= 1 && Number.isInteger(l.count)), `${t} ${R}: counts`);
    assert.deepEqual([s[0].delta, s[0].count], [0, 1], `${t} ${R}: the vacuum`);
    near(s[1].delta, M.gapOf(t, R), 1e-12, `${t} ${R}: the lightest state (the closed form the engine uses)`);
  }
});
test('the circle\'s states, counted by hand: momentum m and winding n, h = (m/R + nR)²/4 + a, h̄ = (m/R − nR)²/4 + b, p(a)·p(b) oscillations', () => {
  const p = [1]; // partitions, by Euler's recurrence
  for (let n = 1; n <= 16; n++) { let s = 0; for (let k = 1; ; k++) { const g1 = (k * (3 * k - 1)) / 2, g2 = (k * (3 * k + 1)) / 2, sg = k % 2 ? 1 : -1; if (g1 > n) break; s += sg * p[n - g1]; if (g2 <= n) s += sg * p[n - g2]; } p.push(s); }
  for (const R of [1.618034, 0.8, 2.6]) {
    const D = 6, mine = new Map(), key = (h, hb) => `${h.toFixed(9)},${hb.toFixed(9)}`;
    for (let m = -20; m <= 20; m++) for (let n = -20; n <= 20; n++) for (let a = 0; a <= D; a++) for (let b = 0; b <= D; b++) {
      const h = (m / R + n * R) ** 2 / 4 + a, hb = (m / R - n * R) ** 2 / 4 + b;
      if (h + hb <= D + 1e-9) mine.set(key(h, hb), (mine.get(key(h, hb)) ?? 0) + p[a] * p[b]);
    }
    const model = M.states('circle', R, D);
    assert.equal(model.length, mine.size, `R = ${R}: distinct (h, h̄)`);
    for (const s of model) assert.equal(s.count, mine.get(key(s.h, s.hb)), `R = ${R}: (${s.h}, ${s.hb})`);
  }
});
test('the isolated theories: no currents (1, 0) or (0, 1), one marginal (1, 1) state (Ginsparg 1988); their lightest states are quantum rotors\' about the solid\'s n-fold axes, Δ = m²/2n² (T: 2, 3; O: 2, 3, 4; I: 2, 3, 5)', () => {
  const AXES = { tetrahedral: [2, 3], octahedral: [2, 3, 4], icosahedral: [2, 3, 5] };
  for (const t of SOLIDS) {
    const st = M.states(t, 1, 2.01), is = (h, hb) => st.filter((s) => Math.abs(s.h - h) < 1e-9 && Math.abs(s.hb - hb) < 1e-9).reduce((a, s) => a + s.count, 0);
    assert.deepEqual([is(1, 0), is(0, 1), is(1, 1)], [0, 0, 1], `${t}: (1,0), (0,1), (1,1)`);
    const rotors = [...new Set(AXES[t].flatMap((n) => Array.from({ length: n - 1 }, (_, i) => ((i + 1) ** 2 / (2 * n * n)).toFixed(9))))].sort();
    const light = M.spectrum(t, 1, 0.4999).slice(1).map((l) => l.delta.toFixed(9)).sort();
    assert.deepEqual(light, rotors, `${t}: the states under Δ = ½`);
  }
});
test('the radius: on the circle above R = 1 the momentum states stay at 1, 4, 9 × the note, the oscillations (Δ = 1) are at 2R² × and the windings at R⁴ ×', () => {
  for (const R of [1.3, 1.618034, 2.7]) {
    const g = M.gapOf('circle', R), ratios = M.spectrum('circle', R, 4).map((l) => l.delta / g);
    for (const x of [1, 4, 9, 2 * R * R, R ** 4]) assert.ok(ratios.some((r) => Math.abs(r / x - 1) < 1e-12), `R = ${R}: a line at ${x} × the note`);
  }
});
// Σ over the states up to D of count·e^(−β((1 − Ω)h + (1 + Ω)h̄)), and its mean Δ
function stateSum(t, R, beta, omega, D = 40) {
  let Z = 0, E = 0;
  for (const s of M.states(t, R, D, 200000)) { const w = s.count * Math.exp(-beta * ((1 - omega) * s.h + (1 + omega) * s.hb)); Z += w; E += w * (s.h + s.hb); }
  return { Z, mean: E / Z };
}
test('the ring in equilibrium, turning or not: Z and ⟨Δ⟩ in closed form agree with the sums over its states (to 1e-9)', () => {
  for (const t of M.THEORIES) for (const R of ON_LINE.includes(t) ? [1.618034, 0.6] : [1]) for (const [beta, omega] of [[3, 0], [6, 0.4], [4, -0.7]]) {
    const e = M.ensemble(t, R, beta, omega), s = stateSum(t, R, beta, omega);
    near(e.Z, s.Z, 1e-9, `${t} ${R} β = ${beta} Ω = ${omega}: Z`);
    near(e.mean, s.mean, 1e-9, `${t} ${R} β = ${beta} Ω = ${omega}: ⟨Δ⟩`);
  }
});
test('Cardy: every c = 1 ring heats alike, ⟨Δ⟩ = (π²/6β²)(1/(1 − Ω)² + 1/(1 + Ω)²) + 1/12 when hot (to 1e-7), and a minimal model c times that, once hot enough that its lightest state is far below the dual temperature', () => {
  for (const t of ['A3', 'A4', 'D5']) for (const omega of [0, 0.5]) {
    const beta = 0.01, c = M.centralCharge(t), cardy = c * ((Math.PI ** 2 / (6 * beta * beta)) * (1 / (1 - omega) ** 2 + 1 / (1 + omega) ** 2) + 1 / 12);
    near(M.ensemble(t, 1, beta, omega).mean, cardy, 1e-7, `${t} β = ${beta} Ω = ${omega}`);
  }
  for (const t of C1) for (const R of ON_LINE.includes(t) ? [1, 1.618034, 3.3] : [1]) for (const beta of [0.02, 0.05]) for (const omega of [0, 0.5, -0.8]) {
    const cardy = (Math.PI ** 2 / (6 * beta * beta)) * (1 / (1 - omega) ** 2 + 1 / (1 + omega) ** 2) + 1 / 12;
    near(M.ensemble(t, R, beta, omega).mean, cardy, 1e-7, `${t} ${R} β = ${beta} Ω = ${omega}`);
  }
});
test('the temperature a strike leaves: β whose ⟨Δ⟩ is the energy given, from a cold ring to a white-hot one', () => {
  for (const t of M.THEORIES) for (const R of ON_LINE.includes(t) ? [1, 1.618034, 5] : [1]) for (const q of [0.05, 1, 16, 200]) for (const omega of [0, 0.6]) {
    const mean = q * M.gapOf(t, R), beta = M.solveBeta(t, R, mean, omega);
    near(M.ensemble(t, R, beta, omega).mean, mean, 1e-9, `${t} ${R} ${q} quanta Ω = ${omega}`);
  }
});
// A ring's lines against its states summed by hand: each Δ's power 2·Σ count·e^(−β(Δ − Ωs))·Δ/(Δ_gap Z)
// and cross-spectrum; the lines together hold ε, less what lies above the ear (20 kHz). Lines fainter than faint·ε are only checked to have
// states: one of them can lose a faint family of its states to the ring's 96-line limit.
function linesAgainstStates(t, R, eps, omega, faint = 0) {
  const f = 110, theta = 50 * DEG, ring = M.ring({ theory: t, R, omega, f, eps, theta }), gap = M.gapOf(t, R), beta = ring.beta;
  const by = new Map();
  let Z = 0, heard = 0;
  for (const s of M.states(t, R, 40, 200000)) {
    const d = s.h + s.hb, w = s.count * Math.exp(-beta * (d - omega * (s.h - s.hb))), k = d.toFixed(8), sp = s.h - s.hb;
    Z += w;
    if ((f * d) / gap < 20000) heard += w * d;
    const b = by.get(k) ?? { P: 0, re: 0, im: 0, d };
    b.P += w; b.re += w * Math.cos(sp * theta); b.im += w * Math.sin(sp * theta); by.set(k, b);
  }
  // the ring's lines by Δ (lines with one Δ add)
  const lines = new Map();
  for (const l of ring.lines) {
    assert.ok(Number.isFinite(l.amp) && Number.isFinite(l.cpsi) && Number.isFinite(l.spsi), `${t} ${R} Ω = ${omega}: a line at ${l.f} Hz is finite`);
    const d = (l.f / f) * gap, k = d.toFixed(8), a = lines.get(k) ?? { pw: 0, n: 0, l }; a.pw += l.amp ** 2; a.n++; lines.set(k, a);
  }
  let held = 0;
  for (const [k, { pw, n, l }] of lines) {
    const b = by.get(k);
    assert.ok(b, `${t} ${R}: a line at Δ = ${k} with no states`);
    held += pw / 2;
    if (pw < faint * eps) continue;
    const want = (2 * b.P * b.d) / (gap * Z);
    near(pw, want, 1e-5, `${t} ${R} ε = ${eps} Ω = ${omega}: line Δ = ${k}`);
    if (n === 1 && b.P > 0) {
      assert.ok(Math.abs(l.cpsi - b.re / b.P) <= 1e-6, `${t} ${R} Ω = ${omega}: cos ψ at Δ = ${k}: ${l.cpsi} vs ${b.re / b.P}`);
      if (Math.abs(b.im) > 1e-9 * b.P) assert.equal(Math.sign(l.spsi), Math.sign(b.im), `${t} ${R} Ω = ${omega}: ψ's sign at Δ = ${k}`);
    }
  }
  near(held, heard / (gap * Z), 1e-5, `${t} ${R} Ω = ${omega}: the lines hold ε, less what is above the ear`);
  return ring;
}
test('the lines a ring plays: each as loud as the energy its states hold, 2·Σ count·e^(−β(Δ − Ωs))·Δ/(Δ_gap Z), the second pickup turned by ψ, cos ψ = Σ P_s cos sθ / Σ P_s, the turn\'s way (states summed here); all of them hold the strike\'s energy', () => {
  for (const [t, R] of [['circle', 1.618034], ['circle', 0.6], ['orbifold', 1.3], ['tetrahedral', 1], ['icosahedral', 1]]) for (const [eps, omega] of [[1.5, 0], [2, 0.4], [1, -0.6]]) linesAgainstStates(t, R, eps, omega);
});
test('rotation to v: up to 100 % (0.9999 v) the strike\'s temperature is found and the lines still match the states summed (those holding over 1e-5 of the strike\'s energy), the movers turning against the ring frozen (their share of ⟨Δ⟩ under 1e-6 by 0.9999), in every kind of theory', () => {
  const cases = [['circle', 1.618034], ['circle', 1], ['orbifold', 1.3], ['tetrahedral', 1], ['icosahedral', 1], ['A3', 1], ['A26', 1], ['D5', 1], ['E11', 1]];
  for (const [t, R] of cases) for (const eps of [0.25, 3, 16]) for (const omega of [0.99, 0.999, 0.9999, -0.9999]) {
    const mean = eps * M.gapOf(t, R), beta = M.solveBeta(t, R, mean, omega), e = M.ensemble(t, R, beta, omega);
    assert.ok(Number.isFinite(beta) && beta > 0, `${t} ${R} ${eps} quanta Ω = ${omega}: β = ${beta}`);
    near(e.mean, mean, 1e-9, `${t} ${R} ${eps} quanta Ω = ${omega}`);
    if (Math.abs(omega) === 0.9999) assert.ok((omega > 0 ? e.hb : e.h) / e.mean < 1e-6, `${t} ${R} ${eps} quanta Ω = ${omega}: the frozen movers hold ${(omega > 0 ? e.hb : e.h) / e.mean}`);
  }
  for (const [t, R] of cases.filter(([t]) => t !== 'A26')) for (const omega of [0.99, 0.9999, -0.9999]) linesAgainstStates(t, R, 3, omega, 1e-5);
});
test('Rotation at ±100 %, and a slide past it: every probe, on a cold ring and a warm one, in a theory of each kind, plays finite sound that holds its level, and a warm probe\'s lines are finite', () => {
  for (const theory of ['circle', 'tetrahedral', 'A4']) for (const probe of ['heat', 'energy', 'modulus', 'lightest', 'quench']) for (const [rotation, ringTemp] of [[1, 0], [-1, 1], [0.7, 1]]) {
    const o = { ...theoryP(theory), probe, rotation, ringTemp, cooling: 20 }, what = JSON.stringify(o);
    const [L, Rt] = play(P(o), [[0, 'on', 45, 1], [at(0.05), 'slide', 45, 1]], 0.3);
    let peak = 0;
    for (const x of [L, Rt]) for (const v of x) { assert.ok(Number.isFinite(v), `${what}: finite`); peak = Math.max(peak, Math.abs(v)); }
    assert.ok(peak > 1e-3 && peak < 1, `${what}: peak ${peak}`);
    if (probe !== 'heat' && probe !== 'quench') for (const l of M.probeLines({ probe, theory, R: 1.618034, kT: ringTemp, omega: rotation, f: keyFreq(45), eps: 4, theta: 30 * DEG }).lines) assert.ok([l.amp, ...l.gl, ...l.gr].every(Number.isFinite), `${what}: a line at ${l.f} Hz`);
  }
});
test('the strike energy: a quarter of a quantum leaves mostly the key\'s own line (over 60 % of the sound), more brings heavier lines in, and past 8 quanta the key\'s line is under 5 % of it', () => {
  for (const [t, R] of [['circle', 1.618034], ['circle', 1], ['circle', 6], ['orbifold', 1.414214], ['orbifold', 3], ...SOLIDS.map((t) => [t, 1])]) {
    const share = (eps) => { const r = M.ring({ theory: t, R, f: 110, eps }); return r.lines.filter((l) => Math.abs(l.f - 110) < 1e-6).reduce((a, l) => a + l.amp ** 2, 0) / r.lines.reduce((a, l) => a + l.amp ** 2, 0); };
    const s = [0.25, 0.5, 1, 2, 4, 8].map(share);
    assert.ok(s[0] > 0.6 && s[5] < 0.05, `${t} ${R}: ${s.map((v) => v.toFixed(3))}`);
    for (let i = 1; i < s.length; i++) assert.ok(s[i] < s[i - 1], `${t} ${R}: falls with energy`);
  }
});
test('cooling: as a ring gets cold each line\'s power goes as its energy to the power Δ/Δ_gap, so the overtones die first (within 3 %)', () => {
  for (const [t, R, ratios] of [['circle', 1.618034, [1, 4]], ['orbifold', 3, [1, 4]], ['tetrahedral', 1, [1, 2.25, 4]], ['icosahedral', 1, [1, 2.7778]]]) {
    const amp = (eps, x) => M.ring({ theory: t, R, f: 50, eps }).lines.find((l) => Math.abs(l.f / 50 - x) < 1e-3).amp;
    for (const x of ratios) near(Math.log((amp(0.02, x) / amp(0.01, x)) ** 2) / Math.log(2), x, 0.03, `${t} ${R}: the line at ${x} × the note`);
  }
});
test('rotation: at the same energy the ring is colder, and the spinning lines grow against the spinless ones near them (the (2, 1) line, spin ±2, against the winding, spin 0), the same either way round', () => {
  const R = 1.618034, g = 1 / (2 * R * R), f = 110;
  const ratio = (omega) => {
    const r = M.ring({ R, f, eps: 3, omega }), line = (d) => r.lines.find((l) => Math.abs(l.f - (f * d) / g) < 1e-6).amp;
    return line((4 / (R * R) + R * R) / 2) / line((R * R) / 2);
  };
  const r = [0, 0.3, 0.6].map(ratio);
  for (let i = 1; i < r.length; i++) assert.ok(r[i] > r[i - 1], `${r}`);
  near(ratio(-0.6), r[2], 1e-9, 'Ω and −Ω');
  const beta = [0, 0.3, 0.6, 0.9].map((omega) => M.ring({ R, f, eps: 3, omega }).beta);
  for (let i = 1; i < beta.length; i++) assert.ok(beta[i] > beta[i - 1], `β: ${beta}`);
});

// ---- c < 1: the minimal models ----
// Euler's partitions, and Rocha-Caridi's count of a Kac label's states N levels up, written here apart from the model's
const PT = [1];
for (let n = 1; n <= 400; n++) { let v = 0; for (let k = 1; ; k++) { const g1 = (k * (3 * k - 1)) / 2, g2 = (k * (3 * k + 1)) / 2, sg = k % 2 ? 1 : -1; if (g1 > n) break; v += sg * PT[n - g1]; if (g2 <= n) v += sg * PT[n - g2]; } PT.push(v); }
const pAt = (n) => (n < 0 ? 0 : PT[n]);
const rocha = (m, r, s, N) => {
  const p = m + 1, q = m;
  let d = 0;
  for (let n = -40; n <= 40; n++) d += pAt(N - p * q * n * n - n * (p * r - q * s)) - pAt(N - p * q * n * n - n * (p * r + q * s) - r * s);
  return d;
};
test('c < 1: the minimal models are every unitary one, M(m + 1, m) with c = 1 − 6/m(m + 1): the A series at m = 3 … 30, D at m ≥ 5, E₆ at 11 and 12, E₇ at 17 and 18, E₈ at 29 and 30 (Cappelli, Itzykson and Zuber); each modular invariant (above), with whole degeneracies, one vacuum, whole spins, its lightest state a scalar', () => {
  const ids = M.THEORIES.slice(5, 65), want = [];
  for (let m = 3; m <= 30; m++) for (const x of ['A', 'D', 'E']) if (x === 'A' || (x === 'D' && m >= 5) || (x === 'E' && [11, 12, 17, 18, 29, 30].includes(m))) want.push(`${x}${m}`);
  assert.deepEqual(ids, want, 'the catalog');
  for (const t of ids) {
    const mm = M.minimal(t), m = +t.slice(1);
    assert.equal(mm.m, m); assert.equal(mm.series, t[0]);
    near(M.centralCharge(t), 1 - 6 / (m * (m + 1)), 1e-15, `${t}: c`);
    assert.equal(mm.labels, ((m - 1) * m) / 2, `${t}: the Kac table's labels`);
    const st = M.states(t, 1, 3);
    for (const x of st) {
      assert.ok(Math.abs(x.count - Math.round(x.count)) < 1e-9 && x.count >= 1, `${t} (${x.h}, ${x.hb}): ${x.count} states`);
      assert.ok(Math.abs(x.h - x.hb - Math.round(x.h - x.hb)) < 1e-9, `${t} (${x.h}, ${x.hb}): a whole spin`);
    }
    assert.deepEqual([st[0].h, st[0].hb, st[0].count], [0, 0, 1], `${t}: one vacuum`);
    assert.ok(Math.abs(st[1].h - st[1].hb) < 1e-12, `${t}: the lightest state is a scalar`);
    near(st[1].h + st[1].hb, M.gapOf(t, 1), 1e-12, `${t}: and the gap the engine uses`);
  }
  // the A series' lightest is (2, 2), 3/2m(m + 1), from m = 4 (at m = 3 it is σ, (1, 2) = (2, 2), ⅛)
  for (let m = 3; m <= 30; m++) near(M.gapOf(`A${m}`, 1), 3 / (2 * m * (m + 1)), 1e-12, `A${m}: Δ(2, 2)`);
});
test('c < 1: the Ising model is the free Majorana fermion, (|θ₂| + |θ₃| + |θ₄|)/2|η| (to 1e-12); the three-state Potts model has Cardy\'s operator content, two σ at 2/15, ε at 4/5, σ\'s first descendants at 17/15 (spins ±1), two Z at 4/3', () => {
  for (const [t1, t2] of TAUS) near(M.partition('A3', 1, t1, t2), ising(t1, t2), 1e-12, `Ising at τ = ${t1} + ${t2}i`);
  const st = M.states('D5', 1, 1.5).map((x) => [Math.round(x.h * 120), Math.round(x.hb * 120), x.count]);
  assert.deepEqual(st, [[0, 0, 1], [8, 8, 2], [48, 48, 1], [8, 128, 2], [128, 8, 2], [80, 80, 2]], 'Potts up to Δ = 3/2 (h × 120)');
});
test('c < 1: each Kac label\'s states by level are Rocha-Caridi\'s (counted here apart), and a hot ring\'s Z and ⟨Δ⟩ (from the S-transform below β = 2) are the level-by-level sums\' (to 1e-9)', () => {
  for (const t of ['A3', 'A4', 'D5', 'A7', 'E11', 'D16', 'E18', 'A30', 'E30']) {
    const c = M.centralCharge(t), m = +t.slice(1);
    for (const beta of [0.3, 0.8, 1.6, 2.5, 7]) {
      const e = M.ensemble(t, 1, beta, 0), z = M.partition(t, 1, 0, beta / TAU) * Math.exp((-beta * c) / 12);
      near(e.Z, z, 1e-9, `${t} β = ${beta}: Z`);
      const d = 1e-4, lz = (b) => Math.log(M.partition(t, 1, 0, b / TAU)) - (b * c) / 12;
      near(e.mean, -(lz(beta + d) - lz(beta - d)) / (2 * d), 1e-6, `${t} β = ${beta}: ⟨Δ⟩`);
    }
    // the A series pairs each label with itself, so its states with h̄ = 0 are the vacuum's chiral descendants alone, d₁,₁(N)
    if (t[0] === 'A') {
      const chiral = M.states(t, 1, 12).filter((x) => x.hb === 0 && x.h > 0);
      for (let N = 1; N <= 12; N++) assert.equal(chiral.find((x) => Math.abs(x.h - N) < 1e-12)?.count ?? 0, rocha(m, 1, 1, N), `${t}: h = ${N}, h̄ = 0`);
      assert.ok(chiral.every((x) => Number.isInteger(Math.round(x.h)) && Math.abs(x.h - Math.round(x.h)) < 1e-12), `${t}: only whole h`);
    }
  }
});
test('c < 1: each label\'s character as the engine has it, hot or cool, is its own sum level by level: through the S-transform below β = 2 to 1e-9 where its terms do not cancel, and to 1e-12 for the heavy labels whose terms cancel to rounding (taken instead from Rocha-Caridi\'s numerator against the vacuum\'s); every label to 1e-12 of what its transform adds up', () => {
  for (const t of ['A3', 'A12', 'D16', 'E18', 'A30', 'E29']) {
    const mm = M.minimal(t), m = mm.m, c = mm.c;
    // Σ_N d(N) e^(−β(h + N)) and ⟨h + N⟩, ⟨(h + N)²⟩ over the label's states
    const sum = (a, beta) => {
      const { r, s } = mm.kac(a), h = mm.h(a);
      let v = 0, x = 0, x2 = 0;
      for (let N = 0; N <= 400; N++) {
        const d = rocha(m, r, s, N);
        if (!d) continue;
        const e = h + N, w = d * Math.exp(-beta * e);
        v += w; x += w * e; x2 += w * e * e;
        if (N > 10 && w < 1e-18 * v) break;
      }
      return { v, x: x / v, x2: x2 / v };
    };
    let heavy = 0;
    for (const beta of [0.3, 1, 1.99]) {
      // the transform χ_a(β) = e^((β̃ − β)c/24) Σ_b S_ab χ_b(β̃), β̃ = 4π²/β: its terms, and what they add up to
      const got = mm.chars(beta), bt = (4 * Math.PI ** 2) / beta, k = Math.exp(((bt - beta) * c) / 24);
      const dual = Array.from({ length: mm.labels }, (_, b) => sum(b, bt).v);
      for (let a = 0; a < mm.labels; a++) {
        let y = 0, A = 0;
        for (let b = 0; b < mm.labels; b++) { const w = mm.S(a, b) * dual[b]; y += w; A += Math.abs(w); }
        const want = sum(a, beta), what = `${t} (${mm.kac(a).r}, ${mm.kac(a).s}) at β = ${beta}`;
        assert.ok(Math.abs(got[a].v - want.v) <= 1e-12 * k * A, `${what}: ${got[a].v} vs ${want.v}`);
        const cancels = !(y > 1e-11 * A), rel = cancels ? 1e-12 : y > 1e-4 * A ? 1e-9 : 0;
        heavy += cancels;
        if (!rel) continue;
        near(got[a].v, want.v, rel, `${what}: χ`); near(got[a].x, want.x, rel, `${what}: ⟨h⟩`); near(got[a].x2, want.x2, rel, `${what}: ⟨h²⟩`);
      }
    }
    if (m >= 12) assert.ok(heavy > 0, `${t}: some labels heavy`);
  }
});
test('c < 1: a quench of an A-series model is Cardy\'s state of the identity, Σ_j S₀ⱼ χ_j(2β): its open channel is the vacuum\'s character alone, e^(βc/12) Z = e^(π²c/12β) χ₀(2π²/β) (to 1e-10); its lines sum to it; the S-matrix is orthogonal and S₀ⱼ > 0', () => {
  for (const t of ['A3', 'A4', 'A5', 'A8', 'A12', 'A30']) {
    const mm = M.minimal(t), m = mm.m, c = mm.c;
    // S orthogonal and symmetric
    for (let a = 0; a < Math.min(mm.labels, 12); a++) for (let b = 0; b < Math.min(mm.labels, 12); b++) {
      let dot = 0;
      for (let k = 0; k < mm.labels; k++) dot += mm.S(a, k) * mm.S(k, b);
      near(dot + 1, (a === b ? 1 : 0) + 1, 1e-12, `${t}: S² = 1 at ${a}, ${b}`);
      near(mm.S(a, b) + 2, mm.S(b, a) + 2, 1e-14, `${t}: S symmetric`);
    }
    for (let j = 0; j < mm.labels; j++) assert.ok(mm.S(mm.vacuum, j) > 0, `${t}: S₀${j} > 0`);
    const vac = (x) => { let s = 0; for (let N = 0; N <= 400; N++) { const tN = rocha(m, 1, 1, N) * Math.exp(-x * N); s += tN; if (N > 10 && tN < 1e-18 * s) break; } return s; };
    for (const beta of [0.4, 1, 2.5, 5]) {
      const q = M.quenchEnsemble(t, 1, beta);
      near(Math.exp((beta * c) / 12) * q.Z, Math.exp((Math.PI ** 2 * c) / (12 * beta)) * vac((2 * Math.PI ** 2) / beta), 1e-10, `${t} β = ${beta}: Cardy`);
    }
    const beta = 1.5, q = M.quenchEnsemble(t, 1, beta), lines = M.quenchLines(t, 1, 40, 200000);
    let z = mm.S(mm.vacuum, mm.vacuum), md = 0;
    for (const l of lines) { z += l.w * Math.exp(-beta * l.d); md += l.w * l.d * Math.exp(-beta * l.d); }
    near(z, q.Z, 1e-10, `${t}: its lines sum to Z`);
    near(md / z, q.mean, 1e-9, `${t}: and to ⟨Δ⟩`);
  }
  for (const t of MINIMAL_IDS) assert.ok(M.quenchable(t), `${t}: a boundary state built`);
});
// ---- 1 < c < 3/2: Ising × each minimal model, and the other known theories past c = 1 ----
console.log('past c = 1');
test('the RG flows Theory space draws: each lowers c (Zamolodchikov\'s c-theorem); a minimal model\'s starts from its φ₁,₃, a relevant scalar of its spectrum (h = (m − 1)/(m + 1)), and ends on the model below it, which has φ₃,₁ (h = (m + 1)/(m − 1), irrelevant), the field Zamolodchikov\'s flow arrives along (but at the Ising model, which has none); every model with a φ₁,₃ flows, the E models at 11, 17 and 29 having none; past c = 1 each flow ends in its family\'s list, the cosets with l = 1 and 2 as the minimal and N = 1 models\' own', () => {
  const kacH = (m, r, s) => (((m + 1) * r - m * s) ** 2 - 1) / (4 * m * (m + 1)), cOf = (m) => 1 - 6 / (m * (m + 1));
  const scalar = (t, hh) => { const mm = M.minimal(t); return mm.pairs().some(({ a, b }) => a === b && Math.abs(mm.h(a) - hh) < 1e-12); };
  for (const t of MINIMAL_IDS) {
    const m = +t.slice(1), f = minimalFlow(t), h13 = kacH(m, 1, 3);
    near(h13, (m - 1) / (m + 1), 1e-12, `${t}: h₁,₃`);
    assert.equal(f !== undefined, scalar(t, h13), `${t}: a flow exactly where its spectrum has φ₁,₃`);
    if (!f) continue;
    if (f.to === null) { assert.equal(t, 'A3', 'only the Ising model\'s φ₁,₃ (its mass) opens a gap'); continue; }
    const mt = +f.to.slice(1);
    assert.equal(mt, m - 1, `${t} → ${f.to}: one step down`);
    assert.ok(cOf(mt) < cOf(m), `${t} → ${f.to}: c falls`);
    assert.ok(MINIMAL_IDS.includes(f.to), `${t} → ${f.to}: a minimal model`);
    if (mt > 3) { assert.ok(scalar(f.to, kacH(mt, 3, 1)), `${t} → ${f.to}: φ₃,₁ there`); near(kacH(mt, 3, 1), (m + 1) / (m - 1), 1e-12, `${f.to}: h₃,₁`); }
    assert.equal(f.to[0], t === 'D5' ? 'A' : t[0], `${t} → ${f.to}: its series (Potts: to A)`);
  }
  for (const t of ['E11', 'E17', 'E29']) assert.equal(minimalFlow(t), undefined, `${t}: no flow`);
  const val = ([n, d]) => n / d;
  for (const [family, list] of Object.entries(SERIES)) for (const s of list) {
    const f = seriesFlow(family, s.controls);
    if (!f) continue;
    assert.ok(val(f.c) < val(s.c), `${family} ${JSON.stringify(s.controls)}: c falls, ${val(s.c)} → ${val(f.c)}`);
    if (f.family) {
      const to = SERIES[f.family].find((x) => Object.entries(f.controls).every(([k, v]) => x.controls[k] === v));
      assert.ok(to && val(to.c) === val(f.c), `${family} ${JSON.stringify(s.controls)} → ${f.family} ${JSON.stringify(f.controls)}: in the list, at its c`);
    }
  }
  for (let l = 2; l <= 28; l++) {
    const f = seriesFlow('coset', { ck: 1, cl: l });
    assert.deepEqual(f.controls, { ck: 1, cl: l - 1 }, `SU(2)_${l} × SU(2)₁: to l − 1`);
    assert.equal(minimalFlow(`A${l + 2}`).to, `A${l + 1}`, `as the minimal model m = ${l + 2}`);
    near(val(cOfCoset(1, l - 1)), cOf(l + 1), 1e-12, `the coset is the minimal model m = ${l + 1}`);
  }
  for (let l = 3; l <= 28; l++) {
    const f = seriesFlow('coset', { ck: 2, cl: l }), g = seriesFlow('superconformal', { m: l + 2 });
    const toM = f.controls.ck === 2 ? f.controls.cl + 2 : null;
    if (toM) assert.equal(g.controls.m, toM, `N = 1 at m = ${l + 2}: the coset\'s flow and its own agree`);
  }
});
const gcdOf = (a, b) => (b ? gcdOf(b, a % b) : a);
// a family's members' c in closed form, and their lightest Δ (a scalar's, h = h̄): the ℤ_k parafermions' spin field
// (1, 1), (k − 1)/2k(k + 2); the N = 1 models' NS field (2, 2), 3/2m(m + 2); W₃(p, p + 1)'s (ω₁, ω₁), 4/3p(p + 1)
const PAST = {
  Z: (k) => ({ c: (2 * (k - 1)) / (k + 2), h: (k - 1) / (2 * k * (k + 2)) }),
  N: (m) => ({ c: 1.5 - 12 / (m * (m + 2)), h: 3 / (2 * m * (m + 2)) }),
  W: (p) => ({ c: 2 * (1 - 12 / (p * (p + 1))), h: 4 / (3 * p * (p + 1)) }),
};
const su2c = (k) => (3 * k) / (k + 2), su2h = (k, r) => (r * (r + 2)) / (4 * (k + 2));
test('past c = 1: Ising × each minimal model (c = ½ + c_m, from Ising² at 1 to under 3/2), the ℤ_k parafermions k = 5 … 9, the N = 1 minimal models m = 5 … 30, W₃(5, 6) and W₃(6, 7), SU(2)₃ × SU(2)₃ / SU(2)₆ and SU(2)₄ × SU(2)₃ / SU(2)₇, and the tricritical Ising model squared: c and the lightest state in closed form, every one between 1 and 3/2', () => {
  assert.deepEqual(ISINGS, MINIMAL_IDS.map((t) => `I${t}`), 'Ising × each minimal model');
  const want = [];
  for (let k = 5; k <= 9; k++) want.push(`Z${k}`);
  for (let m = 5; m <= 30; m++) want.push(`N${m}`);
  want.push('W5', 'W6', 'C33', 'C43', 'TT');
  assert.deepEqual(BEYOND, want, 'the others');
  for (const t of ISINGS) {
    const m = +t.slice(2);
    near(M.centralCharge(t), 0.5 + 1 - 6 / (m * (m + 1)), 1e-15, `${t}: c`);
    near(M.gapOf(t, 1), Math.min(0.125, M.gapOf(t.slice(1), 1)), 1e-12, `${t}: its lightest, σ's or the minimal model's`);
  }
  for (const t of BEYOND) {
    const kind = t[0], n = +t.slice(1);
    let c, h;
    if (PAST[kind]) ({ c, h } = PAST[kind](n));
    else if (kind === 'C') { const k = +t[1], l = +t[2]; c = su2c(k) + su2c(l) - su2c(k + l); h = { C33: su2h(3, 1) + su2h(3, 1) - su2h(6, 2), C43: su2h(4, 1) - su2h(7, 1) }[t]; }
    else { c = 1.4; h = 3 / 80; } // two tricritical Ising models: the lightest, σ, h = 3/80
    near(M.centralCharge(t), c, 1e-14, `${t}: c`);
    assert.ok(c > 1 && c < 1.5, `${t}: 1 < c = ${c} < 3/2`);
    near(M.gapOf(t, 1), 2 * h, 1e-12, `${t}: the lightest state, Δ = 2h`);
  }
});
test('past c = 1: each theory modular invariant (above), with whole degeneracies, one vacuum, whole spins, its lightest state a scalar; the families\' members that are known otherwise come out as them: ℤ₂, ℤ₃ and ℤ₄ parafermions the Ising model, the three-state Potts model and the orbifold at √3; W₃(4, 5) the Potts model; the coset SU(2)_k × SU(2)₁ / SU(2)_{k+1} the A-series minimal model m = k + 2; SU(2)₂ × SU(2)₂ / SU(2)₄ (N = 1 at m = 4) the orbifold at √6; Ising × Ising the orbifold at √2 (to 1e-12)', () => {
  for (const t of [...ISINGS.filter((_, i) => i % 7 === 0), ...BEYOND]) {
    const st = M.states(t, 1, 2);
    for (const x of st) {
      assert.ok(Math.abs(x.count - Math.round(x.count)) < 1e-9 && x.count >= 1, `${t} (${x.h}, ${x.hb}): ${x.count} states`);
      assert.ok(Math.abs(x.h - x.hb - Math.round(x.h - x.hb)) < 1e-9, `${t} (${x.h}, ${x.hb}): a whole spin`);
    }
    assert.deepEqual([st[0].h, st[0].hb, st[0].count], [0, 0, 1], `${t}: one vacuum`);
    assert.ok(Math.abs(st[1].h - st[1].hb) < 1e-12, `${t}: the lightest state is a scalar`);
  }
  const same = (z, w, what) => { for (const [t1, t2] of TAUS) near(z(t1, t2), w(t1, t2), 1e-12, `${what} at τ = ${t1} + ${t2}i`); };
  const fam = (kind, a, b = 0) => M.family(kind, a, b).partition;
  same(fam('Z', 2), (t1, t2) => M.partition('A3', 1, t1, t2), 'ℤ₂ parafermions, Ising');
  same(fam('Z', 3), (t1, t2) => M.partition('D5', 1, t1, t2), 'ℤ₃ parafermions, Potts');
  same(fam('Z', 4), (t1, t2) => M.partition('orbifold', Math.sqrt(3), t1, t2), 'ℤ₄ parafermions, the orbifold at √3');
  same(fam('W', 4), (t1, t2) => M.partition('D5', 1, t1, t2), 'W₃(4, 5), Potts');
  for (let k = 1; k <= 6; k++) same(fam('C', k, 1), (t1, t2) => M.partition(`A${k + 2}`, 1, t1, t2), `SU(2)_${k} × SU(2)₁ / SU(2)_${k + 1}, the minimal model m = ${k + 2}`);
  same(fam('C', 2, 2), (t1, t2) => M.partition('orbifold', Math.sqrt(6), t1, t2), 'N = 1 at m = 4, the orbifold at √6');
  same((t1, t2) => M.partition('IA3', 1, t1, t2), (t1, t2) => M.partition('orbifold', Math.SQRT2, t1, t2), 'Ising², the orbifold at √2');
  // and the catalog's members are their families' (the N = 1 model m the coset (m − 2, 2))
  for (const [t, kind, a, b] of [['N10', 'C', 8, 2], ['Z7', 'Z', 7, 0], ['C33', 'C', 3, 3], ['W6', 'W', 6, 0]]) same((t1, t2) => M.partition(t, 1, t1, t2), fam(kind, a, b), `${t}, its family's member`);
});
test('past c = 1: every representation\'s character from its modular transform, Σ_j S_aj χ_j(4π²/β) (SU(2)\'s S for the parafermions and the cosets, a fixed point\'s halves (χ_f ± 1)/2; SU(3)\'s for W₃), is its sum over its levels (to 1e-13 of the largest)', () => {
  const fams = [...[5, 6, 7, 8, 9].map((k) => ['Z', k, 0]), ...[5, 6, 10, 17, 30].map((m) => ['C', m - 2, 2]), ['C', 3, 3], ['C', 4, 3], ['W', 5, 0], ['W', 6, 0]];
  for (const [kind, a, b] of fams) {
    const F = M.family(kind, a, b);
    for (const beta of [2, 3.3, 5]) {
      let top = 0;
      const direct = [];
      for (let j = 0; j < F.labels; j++) { direct.push(F.character(j, beta)); top = Math.max(top, direct[j]); }
      for (let j = 0; j < F.labels; j++) assert.ok(Math.abs(F.character(j, beta, true) - direct[j]) < 1e-13 * top, `${kind} ${a} ${b}, label ${j}, β = ${beta}: ${F.character(j, beta, true)} vs ${direct[j]}`);
    }
  }
});
test('past c = 1: a hot ring\'s ⟨Δ⟩ is Cardy\'s, c times the c = 1 ring\'s, turning or not, from the modular transforms (to 1e-8); a quench is Cardy\'s state of the identity: its lines, Σ S₀ⱼ d_j(N) e^(−2β(h_j + N)), sum to its Z on both sides of β = 1, where the model takes it from the open channel below (to 1e-9), and a hot one has the torus\'s energy at 2β, c(π²/12β² + 1/12) (Calabrese and Cardy; to 1e-6)', () => {
  for (const t of [...ISINGS.filter((_, i) => i % 9 === 0), 'ID5', 'IE11', 'IE30', ...BEYOND]) {
    const c = M.centralCharge(t);
    for (const omega of [0, 0.5, -0.9]) {
      const beta = 0.004, cardy = c * ((Math.PI ** 2 / (6 * beta * beta)) * (1 / (1 - omega) ** 2 + 1 / (1 + omega) ** 2) + 1 / 12);
      near(M.ensemble(t, 1, beta, omega).mean, cardy, 1e-8, `${t} Ω = ${omega}`);
    }
    assert.ok(M.quenchable(t), `${t}: a boundary state built`);
    const lines = M.quenchLines(t, 1, 64, 400000);
    // Z less its lines is the vacuum's own weight, S₀₀: the same at β = 0.8 (open channel) and 1.6 (closed)
    const rest = (beta) => M.quenchEnsemble(t, 1, beta).Z - lines.reduce((a, l) => a + l.w * Math.exp(-beta * l.d), 0);
    const s00 = rest(1.6);
    assert.ok(s00 > 0 && s00 < 1, `${t}: S₀₀ = ${s00}`);
    near(rest(0.8) + 1, s00 + 1, 1e-9, `${t}: the open channel is the closed one`);
    const beta = 0.05;
    near(M.quenchEnsemble(t, 1, beta).mean, c * (Math.PI ** 2 / (12 * beta * beta) + 1 / 12), 1e-6, `${t}: a hot quench`);
  }
  // Ising times a minimal model is let go from the two identities' states together: its Z the product of theirs
  for (const t of ['IA4', 'ID5', 'IE11', 'IE30']) for (const beta of [0.3, 1.2, 4]) near(M.quenchEnsemble(t, 1, beta).Z, M.quenchEnsemble('A3', 1, beta).Z * M.quenchEnsemble(t.slice(1), 1, beta).Z, 1e-12, `${t} β = ${beta}: Ising's and ${t.slice(1)}'s`);
});
console.log('engine');
test('a soft strike sounds the key\'s note, its lightest state\'s line, in every theory (within 0.3 ¢)', () => {
  for (const t of M.THEORIES) for (const k of [45, 69]) {
    const x = mono(P(theoryP(t)), [[0, 'on', k, 0.25]], 0.8), f = keyFreq(k);
    assert.ok(Math.abs(cents(peak(x, f, 0.1, 0.8), f)) < 0.3, `${t} ${k}: ${cents(peak(x, f, 0.1, 0.8), f).toFixed(2)} ¢`);
  }
});
test('c < 1 in the engine: a minimal model rings at its own lines (Ising: 8 and 9 × the note, ε and σ\'s descendant); the modulus, which it lacks, strikes it with heat; an A-series quench plays Cardy\'s state\'s lines', () => {
  const f = keyFreq(45), ising = mono(P({ ...controlsOf('A3'), energy: 8, cooling: 20 }), [[0, 'on', 45, 1]], 0.8);
  for (const r of [1, 8, 9]) assert.ok(Math.abs(cents(peak(ising, r * f, 0.1, 0.8), r * f)) < 0.5, `Ising: ${r} × the note`);
  for (const [minimal, probe] of [['A4', 'modulus'], ['E11', 'modulus']]) {
    const a = mono(P({ ...controlsOf(minimal), probe }), [[0, 'on', 57, 0.8]], 0.4), b = mono(P({ ...controlsOf(minimal) }), [[0, 'on', 57, 0.8]], 0.4);
    assert.ok(a.every((v, i) => v === b[i]), `${minimal} ${probe}: heat`);
  }
  // the tricritical Ising model let go from its identity brane: lines at 2(h_j + N)/Δ_gap, the lowest σ (3/80) on the note, then ε (1/10) at 8/3
  const g = M.gapOf('A4', 1), q = mono(P({ ...controlsOf('A4'), probe: 'quench', energy: 4, cooling: 20 }), [[0, 'on', 45, 1]], 0.8);
  for (const d of [2 * (3 / 80), 2 * (1 / 10)]) { const fr = (f * d) / g; assert.ok(Math.abs(cents(peak(q, fr, 0.1, 0.8), fr)) < 0.5, `quench line at Δ = ${d}`); }
});
test('the keyboard\'s tuning: at A = 415 Hz, and in ¼-comma meantone (E4 −3.42 ¢, C4 +10.26 ¢), the ring is sized to the note and sounds there (within 0.3 ¢)', () => {
  for (const [k, o, c] of [[69, { pitch: 415 }, cents(415, 440)], [64, { temperament: 'meantone' }, -3.42], [60, { temperament: 'meantone' }, 10.26]]) {
    const f = keyFreq(k) * 2 ** (c / 1200);
    assert.ok(Math.abs(cents(tunedFreq(P(o), k), f)) < 0.01, `${k}: shared/tuning.js agrees`);
    const x = mono(P(o), [[0, 'on', k, 0.25]], 0.8);
    assert.ok(Math.abs(cents(peak(x, f, 0.1, 0.8), f)) < 0.3, `${k}: sounds ${cents(peak(x, f, 0.1, 0.8), f).toFixed(2)} ¢ from its note`);
  }
});
test('the engine plays the model\'s lines: each at its Δ/Δ_gap × the note and as loud (within 0.5 dB), turning or not, under a flux or not', () => {
  for (const [o, eps] of [[{}, 3], [{ radius: 1, energy: 8 }, 8], [{ theory: 'orbifold', radius: 1.3 }, 4], [{ ...controlsOf('icosahedral') }, 6], [{ rotation: 0.5 }, 4], [{ flux: 0.3 }, 4], [{ flux: 0.5, radius: 1.3, rotation: -0.3 }, 3]]) {
    const params = P({ cooling: 20, pickupR: 0, energy: eps, ...o }), f = keyFreq(45);
    const x = mono(params, [[0, 'on', 45, 1]], 0.7);
    const ring = M.ring({ theory: theoryId(params), R: params.radius, omega: params.rotation, f, eps: eps * Math.exp(-0.4 / 20), flux: params.flux });
    // the loudest lines that stand 20 Hz clear of every other
    const clear = ring.lines.filter((l) => ring.lines.every((m) => m === l || Math.abs(m.f - l.f) > 20)).sort((a, b) => b.amp - a.amp).slice(0, 6);
    assert.ok(clear.length >= 4, `${JSON.stringify(o)}: ${clear.length} lines`);
    for (const l of clear) {
      const got = phasor(x, l.f, 0.1, 0.7).amp / OUT;
      assert.ok(Math.abs(20 * Math.log10(got / l.amp)) < 0.5, `${JSON.stringify(o)}: the line at ${(l.f / f).toFixed(3)} × the note: ${got.toFixed(4)} vs ${l.amp.toFixed(4)}`);
    }
  }
});
test('loudness follows the strike: the ring holds energy × velocity² quanta, and its sound\'s power is OUT² × that, cooling as e^(−t/τ) while the key is held (within 0.3 dB)', () => {
  for (const [vel, cooling, energy] of [[0.35, 1.5, 6], [0.7, 1.5, 6], [1, 0.5, 6], [1, 4, 2]]) {
    const x = mono(P({ cooling, energy, pickupR: 0 }), [[0, 'on', 57, vel]], 2.1), eps0 = energy * vel * vel;
    for (const [a, b] of [[0.1, 0.6], [1.5, 2]]) {
      const want = (OUT * OUT * eps0 * cooling * (Math.exp(-a / cooling) - Math.exp(-b / cooling))) / (b - a);
      assert.ok(Math.abs(dB(power(x, a, b) / want)) < 0.3, `velocity ${vel}, τ = ${cooling}: ${a}–${b} s: ${dB(power(x, a, b) / want).toFixed(2)} dB`);
    }
  }
});
test('a strike on a ringing key adds its energy to what is left', () => {
  const t = at(0.3), x = mono(P({ cooling: 20, pickupR: 0 }), [[0, 'on', 57, 0.5], [t, 'on', 57, 0.5]], 1), eps = 6 * 0.25;
  const want = OUT * OUT * (eps * Math.exp(-t / 20) + eps) * Math.exp(-0.6 / 20);
  assert.ok(Math.abs(dB(power(x, 0.5, 0.7) / want)) < 0.3, `${dB(power(x, 0.5, 0.7) / want).toFixed(2)} dB`);
});
test('the damper: key up, the energy falls at 1/τ_cool + 1/τ_damper, a slow lift half as fast, a fast one twice; the pedal keeps it off', () => {
  const rate = (events, cooling, damper) => {
    const x = mono(P({ cooling, damper, pickupR: 0 }), [[0, 'on', 57, 1], ...events], 1.2);
    return Math.log(power(x, 0.45, 0.6) / power(x, 0.75, 0.9)) / 0.3;
  };
  const t = at(0.4);
  for (const [lift, scale] of [[undefined, 1], [0, 2], [1, 0.5]]) {
    const r = rate([[t, 'off', 57, lift]], 2, 0.5);
    near(r, 1 / 2 + 1 / (0.5 * scale), 0.02, `lift ${lift}`);
  }
  near(rate([[0.1, 'pedal', true], [t, 'off', 57]], 2, 0.5), 1 / 2, 0.02, 'pedal down');
});
test('Press: a heater holds a held key\'s ring at the heater\'s energy × p², reached in 0.1 s, with no new strike; it never cools a hotter ring; under half a press it does nothing', () => {
  const t = at(0.3), params = P({ cooling: 1, press: 6, pickupR: 0 });
  const x = mono(params, [[0, 'on', 57, 0.3], [t, 'pressure', 1, 57]], 2);
  assert.ok(Math.abs(dB(power(x, 1.2, 2) / (OUT * OUT * 6))) < 0.3, `held: ${dB(power(x, 1.2, 2) / (OUT * OUT * 6)).toFixed(2)} dB from 6 quanta`);
  // the servo: from what was left to the heater's, e^(−t/0.1 s), after the press's own 10 ms glide
  const e0 = 6 * 0.09 * Math.exp(-t), servo = (s) => 6 + (e0 - 6) * Math.exp(-Math.max(0, s - t - 0.01) / 0.1);
  for (const s of [t + 0.05, t + 0.1, t + 0.2]) {
    const want = OUT * OUT * servo(s);
    assert.ok(Math.abs(dB(power(x, s - 0.02, s + 0.02) / want)) < 0.6, `at ${(s - t).toFixed(2)} s: ${dB(power(x, s - 0.02, s + 0.02) / want).toFixed(2)} dB`);
  }
  // half a press: a quarter of the heat (p = ½ past the threshold)
  const half = mono(params, [[0, 'on', 57, 0.3], [t, 'pressure', 0.75, 57]], 2);
  assert.ok(Math.abs(dB(power(half, 1.2, 2) / (OUT * OUT * 1.5))) < 0.3, `a ¾ pressure: ${dB(power(half, 1.2, 2) / (OUT * OUT * 1.5)).toFixed(2)} dB from 1.5 quanta`);
  // hotter than the heater: it cools as it would, then holds
  const plain = mono(P({ cooling: 1, press: 1, pickupR: 0 }), [[0, 'on', 57, 1]], 2.5), hot = mono(P({ cooling: 1, press: 1, pickupR: 0 }), [[0, 'on', 57, 1], [t, 'pressure', 1, 57]], 2.5);
  const crossing = Math.log(6); // ε = 6 e^(−t) reaches 1 quantum
  for (let i = 0; i < Math.round((crossing - 0.05) * FS); i++) assert.equal(hot[i], plain[i], `pressed but hotter: sample ${i}`);
  assert.ok(Math.abs(dB(power(hot, 2.1, 2.5) / (OUT * OUT))) < 0.3, `then held at 1 quantum: ${dB(power(hot, 2.1, 2.5) / (OUT * OUT)).toFixed(2)} dB`);
  const light = mono(params, [[0, 'on', 57, 0.3], [t, 'pressure', 0.45, 57]], 1), none = mono(params, [[0, 'on', 57, 0.3]], 1);
  assert.ok(light.every((v, i) => v === none[i]), 'under half a press');
});
test('the mod wheel moves the radius, as the knob does; a note\'s own slide turns its own ring, as Rotation does, one way sliding up the key and the other sliding down, and leaves the radius', () => {
  const p = INSTRUMENT.groups.flatMap((g) => g.params).find((q) => q.id === 'rotation'), sl = slideOf(INSTRUMENT), W = slideValue(p, 0.6, sl);
  near(W, 0.36, 1e-12, 'up 0.6 of the way to the key\'s top end: 0.6 × 0.6 v');
  near(slideValue(p, -0.6, sl), -W, 1e-12, 'and as far down, as much the other way');
  const slid = mono(P(), [[0, 'slide', 57, 0.6], [0, 'on', 57, 0.7]], 0.5), knob = mono(P({ rotation: W }), [[0, 'on', 57, 0.7]], 0.5);
  assert.ok(slid.every((v, i) => v === knob[i]), 'a slide of 0.6 is Rotation at ' + W);
  const down = mono(P(), [[0, 'slide', 57, -0.6], [0, 'on', 57, 0.7]], 0.5), back = mono(P({ rotation: -W }), [[0, 'on', 57, 0.7]], 0.5);
  assert.ok(down.every((v, i) => v === back[i]), 'a slide of −0.6 is Rotation at ' + -W);
  // (the left pickup sits on the strike point, where the two ways round are one: the right one, 30° round, hears which way it turns)
  const right = (u) => play(P(), [[0, 'slide', 57, u], [0, 'on', 57, 0.7]], 0.5)[1];
  const rUp = right(0.6), rDown = right(-0.6);
  assert.ok(rDown.some((v, i) => v !== rUp[i]), 'and the right pickup hears it otherwise than up');
  const wheel = mono(P(), [[0, 'wheel', 127], [0, 'on', 57, 0.7]], 0.5), eight = mono(P({ radius: 8 }), [[0, 'on', 57, 0.7]], 0.5);
  assert.ok(wheel.every((v, i) => v === eight[i]), 'the wheel full up is R = 8');
  // a note slid to the end of its key while it rings: its lines stay where they were (the oscillation
  // line, Δ = 1, at 2R² × the note), and the spinning (±1, ±1) lines' share changes
  const f = keyFreq(57), osc = f * 2 * 1.618034 ** 2, t = at(0.4);
  const y = mono(P({ cooling: 20 }), [[0, 'on', 57, 0.7], [t, 'slide', 57, 1]], 1.2), z = mono(P({ cooling: 20 }), [[0, 'on', 57, 0.7]], 1.2);
  assert.ok(Math.abs(cents(peak(y, osc, 0.7, 1.2), osc)) < 0.5, 'the slid note\'s oscillation line has not moved');
  const ratio = phasor(y, osc, 0.7, 1.2).amp / phasor(z, osc, 0.7, 1.2).amp;
  assert.ok(ratio > 0.3 && ratio < 3 && Math.abs(Math.log(ratio)) > 0.02, `and is reweighed, not gone: ${ratio.toFixed(3)}×`);
  // and another key's ring goes on as it was: what the slide changes is the same with it and without
  const both = (slide) => mono(P({ cooling: 20 }), [[0, 'on', 57, 0.7], [0, 'on', 64, 0.7], ...(slide ? [[t, 'slide', 57, 1]] : [])], 1.2);
  const alone = (slide) => mono(P({ cooling: 20 }), [[0, 'on', 57, 0.7], ...(slide ? [[t, 'slide', 57, 1]] : [])], 1.2);
  const a = both(true), b = both(false), c = alone(true), d = alone(false);
  let worst = 0;
  for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - b[i] - (c[i] - d[i])));
  assert.ok(worst < 1e-6, `the other note changed by ${worst}`);
});
test('A slide moves the flux: a note\'s own slide threads up to half a quantum through its own ring at the key\'s end, as Flux does, and leaves Rotation; the note slid as it rings glides its lines, the momentum ladder splitting and closing up again at half, where they land and merge', () => {
  // a slide reaches the engine as Rotation would take it, −0.6 … 0.6 from the key's bottom end to its top (mpe.slide), and threads 0.5 × that/0.6
  const p = INSTRUMENT.groups.flatMap((g) => g.params).find((q) => q.id === 'rotation'), fluxAt = (u) => (0.5 * slideValue(p, u, slideOf(INSTRUMENT))) / 0.6;
  near(fluxAt(1), 0.5, 1e-12, 'the key\'s top end, half a quantum');
  near(fluxAt(-1), -0.5, 1e-12, 'its bottom end, half a quantum the other way');
  const slid = mono(P({ slideTo: 'flux' }), [[0, 'slide', 57, 1], [0, 'on', 57, 0.7]], 0.5), knob = mono(P({ flux: fluxAt(1) }), [[0, 'on', 57, 0.7]], 0.5);
  assert.ok(slid.every((v, i) => v === knob[i]), 'a slide to the key\'s end is Flux at ½');
  const turned = mono(P({ slideTo: 'flux', rotation: 0.3 }), [[0, 'slide', 57, 0.5], [0, 'on', 57, 0.7]], 0.5), both = mono(P({ flux: fluxAt(0.5), rotation: 0.3 }), [[0, 'on', 57, 0.7]], 0.5);
  assert.ok(turned.every((v, i) => v === both[i]), 'half way along is a quarter, and Rotation stays the knob\'s');
  // signed: from Flux ¼, half way up the key threads ½ and half way down none; from no flux, up and down alike (Φ and −Φ
  // are one spectrum, the charge conjugate's)
  const fromQuarter = (u) => mono(P({ slideTo: 'flux', flux: 0.25 }), [[0, 'slide', 57, u], [0, 'on', 57, 0.7]], 0.5), knobAt = (phi) => mono(P({ flux: phi }), [[0, 'on', 57, 0.7]], 0.5);
  const upQ = fromQuarter(0.5), downQ = fromQuarter(-0.5);
  const kUp = knobAt(0.25 + fluxAt(0.5)), kDown = knobAt(0.25 + fluxAt(-0.5)), none = knobAt(0);
  assert.ok(upQ.every((v, i) => v === kUp[i]), 'from ¼, half way up: Flux at ½');
  assert.ok(downQ.every((v, i) => v === kDown[i]), 'from ¼, half way down: Flux at none');
  assert.ok(upQ.some((v, i) => v !== downQ[i]), 'the two ways apart');
  const fromNone = (u) => mono(P({ slideTo: 'flux' }), [[0, 'slide', 57, u], [0, 'on', 57, 0.7]], 0.5), up = fromNone(0.6), down = fromNone(-0.6);
  let apart = 0, loud = 0;
  for (let i = 0; i < up.length; i++) { apart = Math.max(apart, Math.abs(up[i] - down[i])); loud = Math.max(loud, Math.abs(up[i])); }
  assert.ok(up.some((v, i) => v !== none[i]), 'from none, a slide threads a flux');
  // (to rounding: −Φ is brought into [0, ½] as 1 − (Φ − ⌊Φ⌋), a last bit away from Φ's own)
  assert.ok(apart < 1e-9 * loud, `and up and down, opposite fluxes, sound alike: ${apart} apart at ${loud}`);
  // a ring slid as it rings: under half a quantum its lines (the momentum's, m(m + 1) × the note's Δ) at 2 and 6 × the note
  const f = keyFreq(57), t = at(0.3), x = mono(P({ slideTo: 'flux', cooling: 20, radius: 2.5 }), [[0, 'on', 57, 0.7], [t, 'slide', 57, 1]], 1.4);
  assert.ok(Math.abs(cents(peak(x, f, 0, t), f)) < 0.5, 'before the slide, the note');
  assert.ok(phasor(x, 2 * f, 0.8, 1.4).amp > 10 * phasor(x, 2 * f, 0.05, t).amp, 'and nothing at 2 × the note before it');
  // landed on half a quantum (FLUX_LAND), its lines that meet there merged: as loud as the Flux knob's at ½
  const half = mono(P({ flux: 0.5, cooling: 20, radius: 2.5 }), [[0, 'on', 57, 0.7]], 1.4);
  for (const k of [2, 6, 12]) {
    assert.ok(Math.abs(cents(peak(x, k * f, 0.8, 1.4), k * f)) < 0.5, `after it, ${k} × the note`);
    assert.ok(Math.abs(20 * Math.log10(phasor(x, k * f, 0.8, 1.4).amp / phasor(half, k * f, 0.8, 1.4).amp)) < 0.5, `${k} × the note as loud as at Flux ½`);
  }
});
// ---- Off criticality: the Ising model and the Dirac point as massive free fermions -------------------------------------
// K₁(x) = ∫₀^∞ e^(−x cosh t) cosh t dt, by the trapezoid rule (which converges geometrically on it)
function besselK1(x) {
  let s = 0;
  for (let t = 0, h = 0.01; ; t += h) {
    const v = Math.exp(-x * Math.cosh(t)) * Math.cosh(t);
    s += t ? v : v / 2;
    if (t > 1 && v < 1e-17 * s) return s * h;
  }
}
// A Majorana fermion's ground states on a ring of mass μ = mL/2π, in units of 2π/L, by Poisson's resummation of
// −½Σ√(m² + k²): E_R = (μ/π) Σ_n K₁(2πμn)/n, E_NS = (μ/π) Σ_n (−1)ⁿ K₁(2πμn)/n; at μ = 0
// 1/12 and −1/24 (−c/12, c = ½). Under a flux af (the fermion's quanta: its modes at ℤ + x, x = af in R and ½ + af
// in NS), the same sum with cos(2πnx) for 1 and (−1)ⁿ; at μ = 0, ζ's (x² − x + 1/6)/2.
function casimirBessel(mu, af = 0) {
  const m = Math.abs(mu);
  if (af) {
    if (m === 0) { const e = (x) => (x * x - x + 1 / 6) / 2; return { ns: e(0.5 + af), r: e(af) }; }
    let ns = 0, r = 0;
    for (let n = 1; 2 * Math.PI * m * n < 60; n++) { const k = besselK1(2 * Math.PI * m * n) / n; r += Math.cos(2 * Math.PI * n * af) * k; ns += Math.cos(2 * Math.PI * n * (0.5 + af)) * k; }
    return { ns: (m / Math.PI) * ns, r: (m / Math.PI) * r };
  }
  if (m === 0) return { ns: -1 / 24, r: 1 / 12 };
  let ns = 0, r = 0;
  for (let n = 1; 2 * Math.PI * m * n < 60; n++) { const k = besselK1(2 * Math.PI * m * n) / n; r += k; ns += n % 2 ? -k : k; }
  return { ns: (m / Math.PI) * ns, r: (m / Math.PI) * r };
}
// The free fermions' ensemble from their modes alone: each mode of momentum k (2π/L), energy √(μ² + k²), empty or
// filled, k ∈ ℤ + ½ in the NS sector and k ∈ ℤ in the R sector, whose ground state is E_R − E_NS (per Majorana) over
// the NS vacuum; each sector projected on a fermion parity: the Ising model keeps NS even, R odd above T_c (μ > 0)
// and R even below; the Dirac fermion (two Majoranas) NS even, R odd above 0 (its mass cos(R X̃), one vacuum) and R
// even below (cos(2X/R), two). Under a flux af (the Dirac fermion's below 0, in its own quanta), its particles'
// momenta are k + af and its antiparticles' k − af, the two Majoranas' modes at k parted. Z = Σ e^(−aE + bP) at
// a = β, b = βΩ, with ⟨E⟩ = −∂ln Z/∂a and ⟨P⟩ = ∂ln Z/∂b by differences.
function freeFermions(kind, mu, beta, omega = 0, af = 0) {
  const n = kind === 'dirac' ? 2 : 1, m = Math.abs(mu), cs = casimirBessel(mu, af), off = n * (cs.r - cs.ns), rOdd = mu > 0;
  const shifts = af ? [af, -af] : [0], each = n / shifts.length; // (each mode's momentum shifts, and its Majoranas there)
  let Z = 0, E = 0, Pm = 0;
  for (const half of [true, false]) {
    // Π(1 ± x)ⁿ over the sector's modes, x = e^(−β(ε − Ωk)), and Σ e^(−β(E − ΩP))·E and ·P over each product's terms
    let plus = 1, minus = 1, ep = 0, em = 0, pp = 0, pm = 0;
    for (let j = -600; j <= 600; j++) for (const sh of shifts) {
      const k = (half ? j + 0.5 : j) + sh, e = Math.hypot(m, k), x = Math.exp(-beta * (e - omega * k));
      plus *= (1 + x) ** each; minus *= (1 - x) ** each;
      ep += (each * e * x) / (1 + x); em -= (each * e * x) / (1 - x); pp += (each * k * x) / (1 + x); pm -= (each * k * x) / (1 - x);
    }
    const s = half || !rOdd ? 1 : -1, g = half ? 1 : Math.exp(-beta * off), d = half ? 0 : off;
    Z += (g * (plus + s * minus)) / 2;
    E += (g * (plus * (ep + d) + s * minus * (em + d))) / 2;
    Pm += (g * (plus * pp + s * minus * pm)) / 2;
  }
  return { Z, mean: E / Z, P: Pm / Z };
}
// (the two free fermions, off criticality with a mass; the Dirac fermion's below 0 with a flux, which only that side takes;
// and at it)
const ISING = { theory: 'fermions', fermion: 'ising', criticality: 'mass' }, DIRAC = { theory: 'fermions', fermion: 'dirac', criticality: 'mass' }, DIRAC_FLUX = { ...DIRAC, criticality: 'massFlux' };
const ISING_AT = { ...ISING, criticality: 'critical' }, DIRAC_AT = { ...DIRAC, criticality: 'critical' };
test('off criticality: a Majorana fermion\'s ground states on the ring, E_NS and E_R, are Poisson\'s sums of Bessel functions, (μ/π) Σ (±1)ⁿ K₁(2πμn)/n (to 1e-12), −1/24 and 1/12 at T_c; the effective central charge −12 E_NS per Majorana falls from c to 0 as mL grows, never rising', () => {
  for (const mu of [0, 0.02, 0.1, 0.3, 1, 2.5, 4]) {
    const a = M.massive.casimir(mu), b = casimirBessel(mu);
    assert.ok(Math.abs(a.ns - b.ns) < 1e-12 && Math.abs(a.r - b.r) < 1e-12, `μ = ${mu}: E_NS ${a.ns} vs ${b.ns}, E_R ${a.r} vs ${b.r}`);
    const ma = M.massive.casimir(-mu);
    assert.ok(ma.ns === a.ns && ma.r === a.r, `μ = ${mu}: the same at −μ`);
  }
  for (const [kind, c] of [['ising', 0.5], ['dirac', 1]]) {
    assert.ok(Math.abs(M.massive.cEff(kind, 0) - c) < 1e-12, `${kind}: c_eff = ${c} at criticality`);
    let last = c;
    for (let mu = 0.01; mu <= 4; mu += 0.01) {
      const ce = M.massive.cEff(kind, mu);
      assert.ok(ce <= last + 1e-15 && ce > 0, `${kind}: c_eff ${ce} at μ = ${mu.toFixed(2)} after ${last}`);
      last = ce;
    }
    assert.ok(last < 1e-9, `${kind}: c_eff → 0 (${last} at μ = 4)`);
  }
});
test('off criticality: the ring\'s ensemble, turning or not, is the free fermions\' from their modes, each filled or empty, the sectors projected on fermion parity (Ising: NS even, R odd above T_c and even below; Dirac: NS even, R odd above 0 and even below), to 1e-9; at the critical point it is the Ising model\'s and the Dirac point\'s own (to 1e-12)', () => {
  for (const kind of ['ising', 'dirac']) for (const mu of kind === 'ising' ? [1e-3, 0.2, 1, 3, -1e-3, -0.2, -1, -3] : [1e-3, 0.4, 1.5, -1.5]) for (const [beta, omega] of [[0.4, 0], [2, 0], [8, 0], [1, 0.5], [3, -0.3]]) {
    const a = M.massive.ensemble(kind, mu, beta, omega), b = freeFermions(kind, mu, beta, omega);
    near(a.Z, b.Z, 1e-9, `${kind} μ = ${mu} β = ${beta} Ω = ${omega}: Z`);
    near(a.mean, b.mean, 1e-7, `${kind} μ = ${mu} β = ${beta} Ω = ${omega}: ⟨E⟩`);
    assert.ok(Math.abs(a.h - a.hb - b.P) < 1e-7 * (1 + Math.abs(b.P)), `${kind} μ = ${mu} β = ${beta} Ω = ${omega}: ⟨P⟩ ${a.h - a.hb} vs ${b.P}`);
  }
  for (const [kind, t, R] of [['ising', 'A3', 1], ['dirac', 'circle', Math.SQRT2]]) for (const [beta, omega] of [[0.4, 0], [2, 0], [1, 0.5]]) {
    const a = M.massive.ensemble(kind, 0, beta, omega), b = M.ensemble(t, R, beta, omega);
    near(a.Z, b.Z, 1e-12, `${kind} at criticality β = ${beta} Ω = ${omega}: Z`); near(a.mean, b.mean, 1e-12, `${kind} at criticality: ⟨E⟩`);
  }
});
test('off criticality: the states the engine lists, a few particles each, sum to the ensemble: Σ count e^(−β(E − ΩP)) is Z, and ⟨E⟩ theirs (to 1e-9), on each side of T_c and for the Dirac fermion; each state\'s energy a sum of particles\', E_R − E_NS + Σ√(μ² + k²) in the R sector', () => {
  for (const [kind, mu] of [['ising', 0.3], ['ising', 1.5], ['ising', -0.6], ['dirac', 0.8], ['dirac', -2]]) for (const [beta, omega] of [[3, 0], [5, 0.4]]) {
    const states = M.massive.states(kind, mu, 12);
    assert.ok(states.length < 40000, `${kind} μ = ${mu}: every state to E = 12 (${states.length})`);
    let z = 1, e = 0; // (the NS vacuum, at E = 0, is not among them)
    for (const s of states) { const w = s.count * Math.exp(-beta * (s.E - omega * s.P)); z += w; e += w * s.E; }
    const b = freeFermions(kind, mu, beta, omega);
    near(z, b.Z, 1e-9, `${kind} μ = ${mu} β = ${beta} Ω = ${omega}: Z`); near(e / z, b.mean, 1e-8, `${kind} μ = ${mu} β = ${beta} Ω = ${omega}: ⟨E⟩`);
  }
});
test('off criticality in the engine: above T_c the key\'s note is the lightest particle at rest, E_R − E_NS + m, and a hard strike sounds it moving, at E_R − E_NS + √(m² + 1), and a pair at ±½, 2√(m² + ¼) (Bessel\'s E_R − E_NS; within 0.5 ¢); below T_c the note is the two ordered states\' splitting and the pair sits 2√(m² + ¼)/(E_R − E_NS) above it; the Dirac fermion as two Majoranas', () => {
  const f = keyFreq(45), D = (mu) => { const c = casimirBessel(mu); return c.r - c.ns; };
  const cases = [
    [{ ...ISING, mass: 1.2 }, D(1.2) + 1.2, [D(1.2) + Math.hypot(1.2, 1), 2 * Math.hypot(1.2, 0.5)]],
    [{ ...ISING, mass: 0.4 }, D(0.4) + 0.4, [D(0.4) + Math.hypot(0.4, 1), 2 * Math.hypot(0.4, 0.5)]],
    [{ ...ISING, mass: -0.25 }, D(0.25), [2 * Math.hypot(0.25, 0.5)]],
    [{ ...DIRAC, mass: 1.5 }, 2 * D(1.5) + 1.5, [2 * D(1.5) + Math.hypot(1.5, 1), 2 * Math.hypot(1.5, 0.5)]],
  ];
  for (const [o, gap, lines] of cases) {
    near(M.massive.gap(M.massive.kind(theoryId(P(o)), radiusOf(P(o))), o.mass), gap, 1e-10, `${JSON.stringify(o)}: the gap`);
    const soft = mono(P({ ...o, cooling: 20 }), [[0, 'on', 45, 0.25]], 0.8);
    assert.ok(Math.abs(cents(peak(soft, f, 0.1, 0.8), f)) < 0.5, `${JSON.stringify(o)}: the note`);
    const x = mono(P({ ...o, energy: 8, cooling: 20 }), [[0, 'on', 45, 1]], 0.8);
    for (const E of lines) { const fr = (f * E) / gap; assert.ok(Math.abs(cents(peak(x, fr, 0.1, 0.8), fr)) < 0.5, `${JSON.stringify(o)}: the line at ${(E / gap).toFixed(4)} × the note (${cents(peak(x, fr, 0.1, 0.8), fr).toFixed(2)} ¢)`); }
  }
});
test('off criticality, the engine plays the model\'s lines: each at its E/E_gap × the note and as loud (within 0.5 dB), on either side of T_c, turning or not, and the Dirac fermion\'s', () => {
  for (const [o, eps] of [[{ ...ISING, mass: 1 }, 8], [{ ...ISING, mass: 0.3 }, 4], [{ ...ISING, mass: -0.3 }, 8], [{ ...ISING, mass: 0.6, rotation: 0.4 }, 6], [{ ...DIRAC, mass: 1.5 }, 6], [{ ...DIRAC, mass: -0.5, rotation: -0.3 }, 4]]) {
    const params = P({ cooling: 20, pickupR: 0, energy: eps, ...o }), f = keyFreq(45);
    const x = mono(params, [[0, 'on', 45, 1]], 0.7);
    const ring = M.ring({ theory: theoryId(params), R: radiusOf(params), omega: params.rotation, f, eps: eps * Math.exp(-0.4 / 20), mass: o.mass });
    const clear = ring.lines.filter((l) => ring.lines.every((m) => m === l || Math.abs(m.f - l.f) > 20)).sort((a, b) => b.amp - a.amp).slice(0, 6);
    assert.ok(clear.length >= 3, `${JSON.stringify(o)}: ${clear.length} lines`);
    for (const l of clear) {
      const got = phasor(x, l.f, 0.1, 0.7).amp / OUT;
      assert.ok(Math.abs(20 * Math.log10(got / l.amp)) < 0.5, `${JSON.stringify(o)}: the line at ${(l.f / f).toFixed(3)} × the note: ${got.toFixed(4)} vs ${l.amp.toFixed(4)}`);
    }
  }
});
test('off criticality: a mass turned back to 0 as the ring rings glides it to the critical ring, whose lines it then plays (within 0.5 dB); the mass does nothing on every other family, nor on the free fermions at criticality (bit-identical), and off criticality every probe and a quench strike with heat, at a mass of 0 too, and with Criticality on a mass alone a Flux does nothing (its control hides)', () => {
  const f = keyFreq(45), t = at(0.1), x = mono(P({ ...ISING, mass: 1, energy: 6, cooling: 20, pickupR: 0 }), [[0, 'on', 45, 1], [t, 'param', 'mass', 0]], 1.6);
  const ring = M.ring({ theory: 'A3', f, eps: 6 * Math.exp(-1.3 / 20) });
  for (const l of ring.lines.filter((l) => ring.lines.every((m) => m === l || Math.abs(m.f - l.f) > 20)).sort((a, b) => b.amp - a.amp).slice(0, 5)) {
    const got = phasor(x, l.f, 1, 1.6).amp / OUT;
    assert.ok(Math.abs(20 * Math.log10(got / l.amp)) < 0.5, `critical again: the line at ${(l.f / f).toFixed(3)} × the note: ${got.toFixed(4)} vs ${l.amp.toFixed(4)}`);
  }
  for (const o of [{ theory: 'circle', radius: 1.5 }, { theory: 'circle', radius: 1.414214 }, { theory: 'orbifold', radius: 1.414214 }, controlsOf('A3'), controlsOf('A4'), controlsOf('D5'), controlsOf('E11'), controlsOf('IA4')].flatMap((o) => [o, { ...o, criticality: 'mass' }]).concat([ISING_AT, DIRAC_AT])) {
    const a = mono(P({ ...o, mass: 1.2 }), [[0, 'on', 57, 0.8]], 0.3), b = mono(P(o), [[0, 'on', 57, 0.8]], 0.3);
    assert.ok(a.every((v, i) => v === b[i]), `${JSON.stringify(o)}: inert`);
  }
  for (const o of [{ ...ISING, mass: 0.7 }, { ...DIRAC, mass: -1 }, { ...DIRAC_FLUX, mass: 1, flux: 0.3 }, ISING, DIRAC]) {
    const heat = mono(P({ ...o, probe: 'heat' }), [[0, 'on', 57, 0.8]], 0.3);
    for (const probe of ['lightest', 'energy', 'modulus', 'quench', 'primary']) {
      const a = mono(P({ ...o, probe }), [[0, 'on', 57, 0.8]], 0.3);
      assert.ok(a.every((v, i) => v === heat[i]), `${JSON.stringify(o)} ${probe}: heat`);
    }
  }
  for (const mass of [1, -1]) {
    const fluxed = mono(P({ ...DIRAC, mass, flux: 0.3 }), [[0, 'on', 57, 0.8]], 0.3), unfluxed = mono(P({ ...DIRAC, mass }), [[0, 'on', 57, 0.8]], 0.3);
    assert.ok(fluxed.every((v, i) => v === unfluxed[i]), `the Dirac fermion under a mass of ${mass} alone: no flux`);
  }
  // (and with a flux, the mass's size alone counts, below 0 as the engine has it)
  const [up, down] = [1, -1].map((mass) => mono(P({ ...DIRAC_FLUX, mass, flux: 0.3 }), [[0, 'on', 57, 0.8]], 0.3));
  assert.ok(up.every((v, i) => v === down[i]) && up.some((v) => v !== 0), 'the Dirac fermion under a mass and a flux: either sign alike');
});
// The Dirac point's left side (its mass cos(2X/R), the charge kept): a flux Φ shifts its fermions by a_f = fluxOf(Φ)/2
const fermionFlux = (flux) => M.fluxOf(flux) / 2;
test('the Dirac point\'s two vacua under a flux: each sector\'s ground state is the Casimir energy of modes at ℤ + x, (μ/π) Σ cos(2πnx) K₁(2πμn)/n, x = a_f (R) and ½ + a_f (NS), ζ\'s (x² − x + 1/6)/2 at μ = 0 (to 1e-12); the ensemble is the fermions\' from their modes, particles at k + a_f and antiparticles at k − a_f, NS and R even (to 1e-9), the circle at √2 under the flux as μ → 0 (to 1e-9), and the engine\'s states sum to it; on a large ring the tunnelling goes as cos(πΦ/Φ₀), gone at half a quantum', () => {
  for (const mu of [0, 0.02, 0.1, 0.3, 1, 2.5]) for (const af of [0.01, 0.1, 0.2, 0.25]) {
    const a = M.massive.casimir(mu, af), b = casimirBessel(mu, af);
    assert.ok(Math.abs(a.ns - b.ns) < 1e-12 && Math.abs(a.r - b.r) < 1e-12, `μ = ${mu}, a_f = ${af}: E_NS ${a.ns} vs ${b.ns}, E_R ${a.r} vs ${b.r}`);
  }
  for (const mu of [-1e-3, -0.4, -1.5]) for (const flux of [0.2, 0.5, 0.8]) for (const [beta, omega] of [[0.4, 0], [2, 0], [8, 0], [1, 0.5], [3, -0.3]]) {
    const a = M.massive.ensemble('dirac', mu, beta, omega, flux), b = freeFermions('dirac', mu, beta, omega, fermionFlux(flux)), what = `μ = ${mu} Φ = ${flux} β = ${beta} Ω = ${omega}`;
    near(a.Z, b.Z, 1e-9, `${what}: Z`); near(a.mean, b.mean, 1e-7, `${what}: ⟨E⟩`);
    assert.ok(Math.abs(a.h - a.hb - b.P) < 1e-7 * (1 + Math.abs(b.P)), `${what}: ⟨P⟩ ${a.h - a.hb} vs ${b.P}`);
  }
  for (const flux of [0, 0.1, 0.3, 0.5, 0.77]) for (const [beta, omega] of [[0.4, 0], [2, 0], [1, 0.5], [3, -0.3]]) {
    const a = M.massive.ensemble('dirac', -1e-12, beta, omega, flux), b = M.ensemble('circle', Math.SQRT2, beta, omega, flux);
    near(a.Z, b.Z, 1e-9, `μ → 0 Φ = ${flux} β = ${beta} Ω = ${omega}: Z`); near(a.mean, b.mean, 1e-9, `μ → 0 Φ = ${flux}: ⟨E⟩`);
  }
  for (const [mu, flux] of [[-0.3, 0], [-0.3, 0.4], [-1, 0.5], [-0.05, 0.2]]) for (const [beta, omega] of [[4, 0], [6, 0.4]]) {
    const states = M.massive.states('dirac', mu, 12, 400000, flux);
    let z = 1, e = 0;
    for (const st of states) { const w = st.count * Math.exp(-beta * (st.E - omega * st.P)); z += w; e += w * st.E; }
    const b = freeFermions('dirac', mu, beta, omega, fermionFlux(flux));
    near(z, b.Z, 1e-9, `states, μ = ${mu} Φ = ${flux} β = ${beta} Ω = ${omega}: Z`); near(e / z, b.mean, 1e-7, `states, μ = ${mu} Φ = ${flux} β = ${beta} Ω = ${omega}: ⟨E⟩`);
  }
  const split = (mu, flux) => { const c = casimirBessel(mu, fermionFlux(flux)); return 2 * (c.r - c.ns); };
  for (const flux of [0.1, 0.25, 0.4, 0.6]) near(split(-1.5, flux) / split(-1.5, 0), Math.cos(Math.PI * M.fluxOf(flux)), 1e-7, `μ = −1.5, Φ = ${flux}: the tunnelling as cos(πΦ/Φ₀)`);
  assert.ok(Math.abs(split(-0.3, 0.5)) < 1e-15 && Math.abs(split(-1, 0.5)) < 1e-15, 'at half a quantum the two vacua are one energy');
});
test('the Dirac point\'s two vacua in the engine: the note their tunnelling, 2(E_R − E_NS), the pairs at 2√(μ² + ¼) over it; under a flux its line bends down to Bessel\'s 2(E(a_f) − E(½ + a_f)) and is gone at half a quantum (the key\'s note staying the gap with none); the model\'s lines played under the flux; a flux slide is Flux at the key\'s end; a mass gliding to 0, under the flux or on either side with none, hands its lines to the circle\'s', () => {
  const f = keyFreq(45), split = (mu, flux = 0) => { const c = casimirBessel(mu, fermionFlux(flux)); return 2 * (c.r - c.ns); };
  near(M.massive.gap('dirac', -0.3), split(-0.3), 1e-10, 'the gap');
  const x = mono(P({ ...DIRAC, mass: -0.3, energy: 8, cooling: 20 }), [[0, 'on', 45, 1]], 0.8);
  for (const fr of [f, (f * 2 * Math.hypot(0.3, 0.5)) / split(-0.3)]) assert.ok(Math.abs(cents(peak(x, fr, 0.1, 0.8), fr)) < 0.5, `the line at ${(fr / f).toFixed(3)} × the note`);
  for (const [mu, flux] of [[-0.3, 0.1], [-0.3, 0.25], [-0.8, 0.4]]) {
    const y = mono(P({ ...DIRAC_FLUX, mass: mu, flux, cooling: 20 }), [[0, 'on', 45, 0.25]], 0.8), fr = (f * split(mu, flux)) / split(mu);
    assert.ok(Math.abs(cents(peak(y, fr, 0.1, 0.8), fr)) < 0.5, `μ = ${mu}, Φ = ${flux}: the note bent to ${(fr / f).toFixed(4)} × (${cents(peak(y, fr, 0.1, 0.8), fr).toFixed(2)} ¢)`);
  }
  const loud = (y) => Math.sqrt(y.reduce((a, v) => a + v * v, 0) / y.length);
  const none = mono(P({ ...DIRAC, mass: -0.8, cooling: 20 }), [[0, 'on', 45, 0.5]], 0.5), half = mono(P({ ...DIRAC_FLUX, mass: -0.8, flux: 0.5, cooling: 20 }), [[0, 'on', 45, 0.5]], 0.5);
  assert.ok(dB(loud(half) ** 2 / loud(none) ** 2) < -60, `half a quantum: silent (${dB(loud(half) ** 2 / loud(none) ** 2).toFixed(1)} dB)`);
  for (const [o, eps] of [[{ ...DIRAC_FLUX, mass: -0.4, flux: 0.3 }, 6], [{ ...DIRAC_FLUX, mass: -0.2, flux: 0.15, rotation: 0.4 }, 4], [{ ...DIRAC_FLUX, mass: -0.6, flux: 0.45 }, 12]]) {
    const params = P({ cooling: 20, pickupR: 0, energy: eps, ...o });
    const y = mono(params, [[0, 'on', 45, 1]], 0.7);
    const ring = M.ring({ theory: 'circle', R: radiusOf(params), omega: params.rotation, f, eps: eps * Math.exp(-0.4 / 20), mass: o.mass, flux: o.flux });
    const clear = ring.lines.filter((l) => ring.lines.every((m) => m === l || Math.abs(m.f - l.f) > 20)).sort((a, b) => b.amp - a.amp).slice(0, 6);
    assert.ok(clear.length >= 2, `${JSON.stringify(o)}: ${clear.length} lines`);
    for (const l of clear) {
      const got = phasor(y, l.f, 0.1, 0.7).amp / OUT;
      assert.ok(Math.abs(20 * Math.log10(got / l.amp)) < 0.5, `${JSON.stringify(o)}: the line at ${(l.f / f).toFixed(3)} × the note: ${got.toFixed(4)} vs ${l.amp.toFixed(4)}`);
    }
  }
  const p = INSTRUMENT.groups.flatMap((g) => g.params).find((q) => q.id === 'rotation'), fluxAt = (u) => (0.5 * slideValue(p, u, slideOf(INSTRUMENT))) / 0.6;
  const slid = mono(P({ ...DIRAC_FLUX, mass: -0.5, slideTo: 'flux' }), [[0, 'slide', 57, 1], [0, 'on', 57, 0.7]], 0.4), knob = mono(P({ ...DIRAC_FLUX, mass: -0.5, flux: fluxAt(1) }), [[0, 'on', 57, 0.7]], 0.4);
  assert.ok(slid.every((v, i) => v === knob[i]), 'a flux slide to the key\'s end is Flux at ½');
  // (and the right side's, with no flux: the ring at R = 1.414214 is played at √2, where the circle's lines that meet are one)
  for (const [mu, flux] of [[-0.3, 0.3], [-0.3, 0], [1, 0]]) {
    const t = at(0.1), z = mono(P({ ...(flux ? DIRAC_FLUX : DIRAC), mass: mu, flux, energy: 6, cooling: 20, pickupR: 0 }), [[0, 'on', 45, 1], [t, 'param', 'mass', 0]], 1.6);
    const ring = M.ring({ theory: 'circle', R: Math.SQRT2, f, eps: 6 * Math.exp(-1.3 / 20), flux });
    for (const l of ring.lines.filter((l) => ring.lines.every((m) => m === l || Math.abs(m.f - l.f) > 20)).sort((a, b) => b.amp - a.amp).slice(0, 5)) {
      const got = phasor(z, l.f, 1, 1.6).amp / OUT;
      assert.ok(Math.abs(20 * Math.log10(got / l.amp)) < 0.5, `μ = ${mu} to 0 under Φ = ${flux}: the line at ${(l.f / f).toFixed(3)} × the note: ${got.toFixed(4)} vs ${l.amp.toFixed(4)}`);
    }
  }
});
test('A slide moves the mass: a note\'s own slide adds up to 2 (mL = 4π) to Mass at the key\'s top end and takes 2 away at its bottom, and leaves Rotation; slid as it rings, the ring leaves T_c and its lines move to the massive ring\'s', () => {
  const p = INSTRUMENT.groups.flatMap((g) => g.params).find((q) => q.id === 'rotation'), massAt = (u) => (2 * slideValue(p, u, slideOf(INSTRUMENT))) / 0.6;
  near(massAt(1), 2, 1e-12, 'the key\'s top end, 2');
  near(massAt(-1), -2, 1e-12, 'its bottom end, −2');
  const slid = mono(P({ ...ISING, slideTo: 'mass' }), [[0, 'slide', 57, 1], [0, 'on', 57, 0.7]], 0.5), knob = mono(P({ ...ISING, mass: massAt(1) }), [[0, 'on', 57, 0.7]], 0.5);
  assert.ok(slid.every((v, i) => v === knob[i]), 'a slide to the key\'s top end is Mass at 2 (T > T_c)');
  const low = mono(P({ ...ISING, slideTo: 'mass' }), [[0, 'slide', 57, -1], [0, 'on', 57, 0.7]], 0.5), below = mono(P({ ...ISING, mass: massAt(-1) }), [[0, 'on', 57, 0.7]], 0.5);
  assert.ok(low.every((v, i) => v === below[i]), 'and one to its bottom end Mass at −2 (T < T_c)');
  assert.ok(low.some((v, i) => v !== slid[i]), 'which sounds otherwise');
  const turned = mono(P({ ...DIRAC, slideTo: 'mass', mass: -0.4, rotation: 0.3 }), [[0, 'slide', 57, 0.5], [0, 'on', 57, 0.7]], 0.5), both = mono(P({ ...DIRAC, mass: massAt(0.5) - 0.4, rotation: 0.3 }), [[0, 'on', 57, 0.7]], 0.5);
  assert.ok(turned.every((v, i) => v === both[i]), 'half way along adds 1 to the knob\'s, and Rotation stays the knob\'s');
  // slid to the end as it rings: once the mass has glided there, the lines of a ring struck at Mass 2
  const f = keyFreq(57), t = at(0.2), o = { ...ISING, energy: 3, cooling: 20, pickupR: 0 };
  const x = mono(P({ ...o, slideTo: 'mass' }), [[0, 'on', 57, 1], [t, 'slide', 57, 1]], 1.2), y = mono(P({ ...o, mass: 2 }), [[0, 'on', 57, 1]], 1.2);
  const ring = M.ring({ theory: 'A3', f, eps: 3 * Math.exp(-0.95 / 20), mass: 2 });
  const clear = ring.lines.filter((l) => ring.lines.every((m) => m === l || Math.abs(m.f - l.f) > 20)).sort((a, b) => b.amp - a.amp).slice(0, 6);
  assert.ok(clear.length >= 3, `${clear.length} lines`);
  for (const l of clear) {
    const got = phasor(x, l.f, 0.7, 1.2).amp, want = phasor(y, l.f, 0.7, 1.2).amp;
    assert.ok(Math.abs(20 * Math.log10(got / want)) < 0.5, `slid: the line at ${(l.f / f).toFixed(3)} × the note: ${got / OUT} vs ${want / OUT}`);
  }
});
test('A slide moves offers what the theory has: the rotation everywhere, Flux on the circle and the Dirac fermion (not off criticality by a mass alone, where the Flux control hides too), Mass on the free fermions off criticality, whatever it is set to, the control shown only where that is more than one; a choice the theory lacks shows Rotation and a slide then turns the ring, bit for bit, as in the engine', () => {
  const params = INSTRUMENT.groups.flatMap((g) => g.params), slideTo = params.find((q) => q.id === 'slideTo'), flux = params.find((q) => q.id === 'flux');
  const cases = [
    [{ theory: 'circle', radius: 1.5 }, ['spin', 'flux']],
    [{ theory: 'circle', radius: 1.414214 }, ['spin', 'flux']],
    [DIRAC_AT, ['spin', 'flux']],
    ...[0, 1, -1].flatMap((mass) => [[{ ...DIRAC, mass }, ['spin', 'mass']], [{ ...DIRAC_FLUX, mass }, ['spin', 'flux', 'mass']], [{ ...ISING, mass }, ['spin', 'mass']]]),
    [ISING_AT, ['spin']],
    [controlsOf('A3'), ['spin']],
    [{ theory: 'gauged' }, ['spin']],
    [{ theory: 'orbifold', radius: 1.414214 }, ['spin']],
    [controlsOf('D5'), ['spin']],
    [controlsOf('A4'), ['spin']],
    [controlsOf('IA4'), ['spin']],
    [controlsOf('tetrahedral'), ['spin']],
  ];
  for (const [o, want] of cases) {
    const q = P(o), what = JSON.stringify(o);
    assert.deepEqual(slideTargets(q), want, what);
    assert.equal(slideTo.showIf(q), want.length > 1, `${what}: shown`);
    assert.deepEqual(slideTo.options.map(([k]) => k).filter((k) => slideTo.offers(k, q)), want, `${what}: offered`);
    assert.equal(flux.showIf(q), want.includes('flux'), `${what}: Flux shown`);
    for (const k of ['spin', 'flux', 'mass']) assert.equal(slideTo.shows({ ...q, slideTo: k }), want.includes(k) ? k : 'spin', `${what}: ${k} shows`);
  }
  // in the engine: a slide set to a target the ring lacks turns it, as a slide set to Rotation does
  for (const [o, to] of [[controlsOf('D5'), 'mass'], [{ theory: 'circle', radius: 1.5 }, 'mass'], [{ theory: 'orbifold', radius: 2 }, 'flux'], [controlsOf('A4'), 'flux'], [{ ...DIRAC, mass: 1 }, 'flux'], [ISING, 'flux']]) {
    const ev = [[0, 'slide', 57, 0.8], [0, 'on', 57, 0.7], [at(0.2), 'slide', 57, 0.3]];
    const a = mono(P({ ...o, slideTo: to }), ev, 0.4), b = mono(P({ ...o, slideTo: 'spin' }), ev, 0.4), still = mono(P(o), [[0, 'on', 57, 0.7]], 0.4);
    assert.ok(a.every((v, i) => v === b[i]), `${JSON.stringify(o)} ${to}: turns the ring`);
    assert.ok(a.some((v, i) => v !== still[i]), `${JSON.stringify(o)} ${to}: the slide changes the sound`);
  }
});
test('pitch bend: the wheel full up takes every line up 2 semitones; a note\'s own bend of an octave takes its own up 2×', () => {
  const f = keyFreq(57);
  const x = mono(P(), [[0, 'bend', 1], [0, 'on', 57, 0.25]], 0.8);
  assert.ok(Math.abs(cents(peak(x, f * 2 ** (2 / 12), 0.2, 0.8), f * 2 ** (2 / 12))) < 0.3, 'the wheel');
  const y = mono(P(), [[0, 'noteBend', 57, 12], [0, 'on', 57, 0.25]], 0.8);
  assert.ok(Math.abs(cents(peak(y, 2 * f, 0.2, 0.8), 2 * f)) < 0.3, 'an octave');
});
test('the pickups: at 0° both hear the same; apart by θ, a spinless line reaches both at once and a line of spin ±s with a phase of s·θ between them, its sign the turn\'s', () => {
  const [L0, R0] = play(P({ pickupR: 0, rotation: 0.4 }), [[0, 'on', 45, 1]], 0.3);
  assert.ok(L0.every((v, i) => v === R0[i]), 'mono at 0°');
  const R = 1.618034, g = 1 / (2 * R * R), f = keyFreq(45);
  const lines = [[1, 0], [(1 / (R * R) + R * R) / 2 / g, 1], [(4 / (R * R) + R * R) / 2 / g, 2], [(R * R) / 2 / g, 0]];
  for (const omega of [0.5, -0.5]) {
    const [L, Rt] = play(P({ pickupR: 40, rotation: omega, cooling: 20 }), [[0, 'on', 45, 1]], 0.7);
    for (const [ratio, s] of lines) {
      const psi = wrap(phasor(Rt, f * ratio, 0.1, 0.7).phase - phasor(L, f * ratio, 0.1, 0.7).phase);
      assert.ok(Math.abs(psi - Math.sign(omega) * s * 40 * DEG) < 0.5 * DEG, `Ω = ${omega}, spin ±${s}: ψ = ${(psi / DEG).toFixed(2)}°`);
    }
  }
});
// ---- Probes: a local operator struck into the ring (2dcft-model.h, Probe) -----------------------------
console.log('probes');
const cexp = (a) => { const m = Math.exp(a.re); return cx(m * Math.cos(a.im), m * Math.sin(a.im)); };
const clog = (a) => cx(Math.log(cabs(a)), Math.atan2(a.im, a.re));
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im), csc = (a, k) => cx(a.re * k, a.im * k);
const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im; return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
const conj = (a) => cx(a.re, -a.im);
// the circle's lattice in its ensemble at β turning at Ω, summed by hand: ⟨h⟩, ⟨h̄⟩, ⟨h h̄⟩ and Σ over it of f(m, n)·weight
function lattice(R, beta, omega, f = () => cx(0)) {
  let s = 0, h = 0, hb = 0, hh = 0, F = cx(0);
  for (let m = -80; m <= 80; m++) for (let n = -80; n <= 80; n++) {
    const pl = m / R + n * R, pr = m / R - n * R, a = (pl * pl) / 4, b = (pr * pr) / 4, w = Math.exp(-beta * (a + b - omega * (a - b)));
    if (!(w > 0)) continue;
    s += w; h += w * a; hb += w * b; hh += w * a * b; F = cadd(F, csc(f(m, n), w));
  }
  return { h: h / s, hb: hb / s, hh: hh / s, F: csc(F, 1 / s) };
}
const bose = (b, k) => 1 / Math.expm1(b * k);
// Pochhammer over factorial, (x)_N/N!
const poch = (x, N) => { let c = 1; for (let a = 0; a < N; a++) c *= (x + a) / (a + 1); return c; };
// what the lines sum to at imaginary time u (and the second pickup θ round): Σ xa e^(−wu) + conj(xe) e^(wu), and the mean
const atU = (S, u) => S.lines.reduce((z, l) => cadd(z, cadd(csc(cx(...l.xa), Math.exp(-l.w * u)), csc(conj(cx(...l.xe)), Math.exp(l.w * u)))), cx(...S.dc));

test('cold, every operator is its own conformal family over the vacuum, in every theory: lines at Δ + N, Σ_{a+b=N} (Δ)_a (Δ)_b/(a! b!) = (2Δ)_N/N!, spins a − b; T + T̄\'s are the Virasoro modes, c(k³ − k)/12 each way (a minimal model has no modulus)', () => {
  const th = 0.7;
  for (const t of M.THEORIES) for (const R of ON_LINE.includes(t) ? [0.6, 1, 1.618034] : [1]) {
    for (const [probe, D] of [['modulus', 2], ['lightest', M.gapOf(t, R)]]) {
      const S = M.probeSpectrum({ probe, theory: t, R, theta: th, D: 20 });
      S.lines.forEach((l, N) => {
        near(l.w, D + N, 1e-12, `${t} ${R} ${probe}: line ${N}`);
        let x = 0;
        for (let a = 0; a <= N; a++) x += poch(D, a) * poch(D, N - a) * Math.cos((2 * a - N) * th);
        near(l.pa, poch(2 * D, N), 1e-12, `${t} ${R} ${probe}: weight ${N}`);
        near(l.xa[0], x, 1e-10, `${t} ${R} ${probe}: spins ${N}`);
        assert.equal(l.pe, 0, 'nothing given back by a cold ring');
      });
    }
    const E = M.probeSpectrum({ probe: 'energy', theory: t, R, theta: th, D: 20 }), c = M.centralCharge(t);
    E.lines.forEach((l, i) => {
      const k = i + 2, v = (c * (k ** 3 - k)) / 12;
      assert.equal(l.w, k);
      near(l.pa, 2 * v, 1e-12, `${t} T + T̄ at ${k}`);
      near(l.xa[0], 2 * v * Math.cos(k * th), 1e-12, `${t} T + T̄'s spins ±${k}`);
      if (c === 1) near(l.pa, poch(4, k - 2), 1e-12, `${t}: T + T̄ and the modulus alike, Δ = 2 both`);
    });
    if (c < 1) assert.equal(M.probeSpectrum({ probe: 'modulus', theory: t, R, theta: th, D: 20 }).lines.length, 0, `${t}: no modulus`);
  }
});
test('T + T̄ on a hot ring, from the Virasoro algebra and KMS, (2k⟨h⟩ + (k³ − k)/12)/(1 − e^(−β_L k)), is the free boson\'s own by Wick\'s theorem on the circle, turning or not (to 1e-10)', () => {
  for (const [R, beta, omega] of [[1.618034, 1.3, 0], [1.37, 0.8, 0.3], [2.2, 2, -0.5]]) {
    const bL = beta * (1 - omega), bR = beta * (1 + omega), lat = lattice(R, beta, omega);
    // ⟨α_j α_−j⟩: j(1 + n_j) for j > 0, |j| n_|j| for j < 0
    const G = (j, b) => (j > 0 ? j * (1 + bose(b, j)) : -j * bose(b, -j));
    // L_k = α_0 α_k + ½ Σ_{n ≠ 0, k} α_(k−n) α_n, so ⟨L_k L_−k⟩ = 2⟨h⟩_lattice G(k) + ½ Σ G(k − n) G(n)
    const wick = (k, b, h0) => { let s = 2 * h0 * G(k, b); for (let n = -600; n <= 600; n++) if (n !== 0 && n !== k) s += 0.5 * G(k - n, b) * G(n, b); return s; };
    const S = M.probeSpectrum({ probe: 'energy', R, beta, omega, D: 12 });
    for (const l of S.lines) {
      const k = l.w, L = wick(k, bL, lat.h), Rr = wick(k, bR, lat.hb);
      near(l.pa, L + Rr, 1e-10, `R ${R}, β ${beta}, Ω ${omega}: taking ${k}`);
      near(l.pe, L * Math.exp(-bL * k) + Rr * Math.exp(-bR * k), 1e-10, `giving ${k}`);
    }
  }
});
test('every theory\'s ⟨h⟩ and ⟨h̄⟩ (what T + T̄ hears of it): their sum ⟨Δ⟩, their difference ⟨spin⟩ = ∂ ln Z/∂(βΩ) (to 1e-6)', () => {
  for (const t of M.THEORIES) for (const [beta, omega] of [[0.5, 0], [0.7, 0.4], [1.2, -0.6]]) {
    const R = 1.3, e = M.ensemble(t, R, beta, omega), d = 1e-5;
    near(e.h + e.hb, e.mean, 1e-12, `${t}: ⟨h⟩ + ⟨h̄⟩`);
    const ds = (Math.log(M.ensemble(t, R, beta, omega + d / beta).Z) - Math.log(M.ensemble(t, R, beta, omega - d / beta).Z)) / (2 * d);
    assert.ok(Math.abs(e.h - e.hb - ds) < 1e-6 * (1 + Math.abs(ds)), `${t} β ${beta} Ω ${omega}: ⟨s⟩ ${e.h - e.hb} vs ${ds}`);
  }
});
test('on the circle at rest, T + T̄ and the modulus ∂X∂̄X ring alike at every temperature (one free-field identity, two derivations: the Virasoro algebra, Wick\'s theorem); their spins tell them apart', () => {
  for (const [R, beta] of [[1.618034, 1], [1.2, 0.4], [3, 2.5]]) {
    const E = M.probeSpectrum({ probe: 'energy', R, beta, D: 30 }), Mo = M.probeSpectrum({ probe: 'modulus', R, beta, D: 30 });
    assert.equal(E.lines.length, Mo.lines.length);
    E.lines.forEach((l, i) => { near(Mo.lines[i].pa, l.pa, 1e-10, `R ${R} β ${beta}: taking ${l.w}`); near(Mo.lines[i].pe, l.pe, 1e-10, `giving ${l.w}`); });
    const a = M.probeSpectrum({ probe: 'energy', R, beta, theta: 0.6, D: 30 }).lines[2], b = M.probeSpectrum({ probe: 'modulus', R, beta, theta: 0.6, D: 30 }).lines[2];
    assert.ok(Math.abs(a.xa[0] - b.xa[0]) > 0.01 * a.pa, 'apart, the pickups hear them differ');
  }
});
test('detailed balance (KMS): what a hot ring gives back at w is e^(−βw) of what it takes, line by line, for every probe (to 1e-9)', () => {
  for (const [probe, t, primary] of [['energy', 'icosahedral'], ['energy', 'orbifold'], ['modulus', 'circle'], ['lightest', 'circle'], ['primary', 'circle', { m: 2, n: 1 }], ['primary', 'circle', { m: 0, n: 2 }], ['primary', 'circle', { m: -1, n: 1 }]]) {
    const beta = 1.4, S = M.probeSpectrum({ probe, theory: t, R: 1.37, beta, theta: 0.4, D: 40, primary });
    const total = S.lines.reduce((s, l) => s + l.pa + l.pe, 0);
    for (const l of S.lines) {
      const s = l.pa + l.pe, q = Math.exp(-beta * l.w);
      if (s < 1e-9 * total) continue;
      for (const [g, a] of [[l.pe, l.pa], [l.xe[0], l.xa[0]], [l.xe[1], l.xa[1]]]) assert.ok(Math.abs(g - q * a) < 1e-9 * s, `${probe} on ${t} at ${l.w}: ${g} vs ${q * a}`);
    }
  }
});
// ---- Warm probes past the circle (2dcft-model.h probeHot, 2dcft-warm.h) ----
const WARM = [['modulus', 'orbifold', {}, 1.37], ['lightest', 'orbifold', {}, 1.37], ['lightest', 'orbifold', {}, 2.5], ['primary', 'orbifold', { sector: 1 }, 1.9], ['primary', 'orbifold', { m: 1, n: 0 }, 1.37],
  ['primary', 'orbifold', { m: 1, n: 1 }, 1.37], ['primary', 'orbifold', { m: 0, n: 1 }, 0.8], ['primary', 'orbifold', { sector: 2 }, 1.5], ['primary', 'orbifold', { sector: 2 }, 0.7], ['lightest', 'A3', {}, 1], ['primary', 'A3', { index: 2 }, 1]];
test('warm probes past the circle: the orbifold\'s modulus, lightest operator, twist fields σ and τ and cosines, and the Ising model\'s σ and ε, hold detailed balance line by line (to 1e-9; σ\'s weakest partners are kept down to 1e-11 of all its lines) and go over to their cold families as the ring cools (β = 800)', () => {
  for (const [probe, t, primary, R] of WARM) {
    for (const beta of [0.5, 1.4, 3]) {
      const S = M.probeSpectrum({ probe, theory: t, R, beta, theta: 0.4, D: 40, primary }), total = S.lines.reduce((a, l) => a + l.pa + l.pe, 0);
      assert.ok(S.lines.length > 0 && S.lines.every((l) => l.pa >= 0 && l.pe >= 0), `${probe} on ${t}: weights ≥ 0`);
      for (const l of S.lines) {
        const s = l.pa + l.pe, q = Math.exp(-beta * l.w);
        for (const [g, a] of [[l.pe, l.pa], [l.xe[0], l.xa[0]], [l.xe[1], l.xa[1]]]) assert.ok(Math.abs(g - q * a) < 1e-9 * s + 1e-11 * total, `${probe} ${JSON.stringify(primary)} on ${t} at β ${beta}, ${l.w}: ${g} vs ${q * a}`);
      }
    }
    const cold = M.probeSpectrum({ probe, theory: t, R, theta: 0.3, D: 12, primary }), hot = M.probeSpectrum({ probe, theory: t, R, beta: 800, theta: 0.3, D: 12, primary });
    assert.notDeepEqual(hot.lines, cold.lines, `${probe} on ${t}: computed warm`);
    for (const l of cold.lines.filter((x) => x.w <= 12)) {
      const h = hot.lines.find((x) => Math.abs(x.w - l.w) < 1e-9);
      near(h.pa, l.pa, 1e-9, `${probe} ${JSON.stringify(primary)} on ${t} at ${l.w}`);
      for (const c of [0, 1]) assert.ok(Math.abs(h.xa[c] - l.xa[c]) < 1e-9 * l.pa, `${probe} on ${t}: spins at ${l.w}`);
    }
  }
  // the other minimal models' operators and a cosine past h = 3/2 still strike a cold ring
  for (const [probe, t, primary, R] of [['lightest', 'A4', {}, 1], ['primary', 'D5', { index: 2 }, 1], ['primary', 'orbifold', { m: 3, n: 0 }, 1]]) {
    assert.deepEqual(M.probeSpectrum({ probe, theory: t, R, beta: 1, primary }).lines, M.probeSpectrum({ probe, theory: t, R, primary }).lines, `${probe} ${JSON.stringify(primary)} on ${t}`);
    assert.equal(M.probeHot(probe, t, R, primary), false, `${probe} ${JSON.stringify(primary)} on ${t}: cold`);
  }
});
test('the orbifold\'s excited twist field τ hears its ring at most 1.5 quanta of its own note warm (TAU_KT), 13.5 of σ\'s, the lightest state\'s, that Ring temperature counts: up to there, as warm as Ring temperature says', () => {
  const o = { probe: 'primary', theory: 'orbifold', R: 1.3, primary: { sector: 2 }, K: 400, f: 100, theta: 0.5 }, at = (kT) => M.probeLines({ ...o, kT }).lines;
  near(M.kTUnit('primary', 'orbifold', 1.3, o.primary), 1 / 8, 1e-15, 'τ: quanta of σ\'s Δ');
  assert.deepEqual(at(20), at(13.5));
  assert.deepEqual(at(15), at(13.5));
  assert.notDeepEqual(at(12), at(13.5));
  assert.notDeepEqual(at(4), at(3));
});
test('a Primary strike\'s Ring temperature counts quanta of the theory\'s lightest state whichever primary strikes (kTUnit: its gap), the other probes\' quanta of their note, so every primary strikes one ring; and a warm ring screens a pickup away from the strike by its light cone\'s tail, e^(−4πh̄Tx): e^(2iX/R) at R = 1 four quanta warm loses 4πh̄T·π/6 every 30° (within 3 dB), one quantum warm it reaches 60° within 60 dB of its strike point, where e^(iX/R) loses less, and the chiral J⁺ reaches every pickup whole, warm or cold', () => {
  for (const [t, R, qs] of [['circle', 1, [{ m: 1, n: 0 }, { m: 2, n: 0 }, { m: 1, n: 1 }]], ['circle', 1.618034, [{ m: 2, n: 0 }, { m: 0, n: 1 }, { m: 3, n: 2 }]], ['circle', 0.7, [{ m: 2, n: 0 }]],
    ['orbifold', 1.3, [{ sector: 1 }, { sector: 2 }, { m: 1, n: 1, sector: 0 }]], ['orbifold', 2.6, [{ m: 2, n: 0, sector: 0 }]], ['A3', 1, [{ index: 1 }, { index: 2 }]]]) {
    for (const q of qs) near(M.kTUnit('primary', t, R, q), M.gapOf(t, R), 1e-15, `${t} ${R} ${JSON.stringify(q)}: quanta of the gap`);
    for (const p of ['energy', 'modulus', 'lightest']) if (M.probeExists(p, t)) near(M.kTUnit(p, t, R), M.probeNote(p, t, R), 1e-15, `${t} ${R} ${p}: quanta of its note`);
  }
  // a pickup θ round against the strike point: the power each hears, the pulse's lines as the engine plays them
  const heard = (q, kT, deg) => {
    const { lines } = M.probeLines({ probe: 'primary', R: 1, kT, theta: deg * DEG, primary: q, f: 220 });
    let at = 0, there = 0, worst = 0;
    for (const l of lines) { const gl = Math.hypot(...l.gl), gr = Math.hypot(...l.gr); at += (l.amp * gl) ** 2; there += (l.amp * gr) ** 2; worst = Math.max(worst, Math.abs(gr - gl)); }
    return { dB: 10 * Math.log10(there / at), worst };
  };
  const two = { m: 2, n: 0 }, T = 4 * M.gapOf('circle', 1), step = 20 * Math.log10(Math.E) * 4 * Math.PI * 1 * T * (Math.PI / 6); // h̄ = 1
  const hot = [30, 60, 90].map((d) => heard(two, 4, d).dB);
  for (let i = 1; i < hot.length; i++) near(hot[i - 1] - hot[i], step, 3 / step, `(2, 0) four quanta warm, ${30 * i}° to ${30 * (i + 1)}°: ${(hot[i - 1] - hot[i]).toFixed(1)} dB, the tail ${step.toFixed(1)}`);
  const warm = heard(two, 1, 60).dB, light = heard({ m: 1, n: 0 }, 1, 60).dB;
  assert.ok(warm > -60 && light > warm + 20, `one quantum warm, 60° round: (2, 0) ${warm.toFixed(1)} dB, (1, 0) ${light.toFixed(1)} dB`);
  for (const kT of [0, 1, 4]) for (const d of [30, 60, 90]) assert.ok(heard({ m: 1, n: 1 }, kT, d).worst < 1e-12, `J⁺ at kT ${kT}, ${d}°: every line whole`);
});
test('the orbifold at R = 1 is the circle at R = 2 (Ginsparg): its twist fields, warm, turning or not, ring as the circle\'s operators of the same weights there, σ as the lightest, cos(X/2), both h = h̄ = 1/16, and τ as e^(3iX/2), both 9/16, line by line (to 1e-9 of all)', () => {
  for (const [beta, omega, th, sector, cq] of [[2, 0, 0.4, 1], [3, 0.3, 1.1, 1], [4, -0.4, 0.2, 1], [2, 0, 0.4, 2, { m: 3, n: 0 }], [3, 0.3, 1.1, 2, { m: 3, n: 0 }], [0.6, -0.2, 0.7, 2, { m: 3, n: 0 }]]) {
    const a = M.probeSpectrum({ probe: 'primary', theory: 'orbifold', R: 1, beta, omega, theta: th, D: 30, primary: { sector } });
    const b = cq ? M.probeSpectrum({ probe: 'primary', R: 2, beta, omega, theta: th, D: 30, primary: cq }) : M.probeSpectrum({ probe: 'lightest', R: 2, beta, omega, theta: th, D: 30 });
    const total = b.lines.reduce((s, l) => s + l.pa + l.pe, 0);
    for (const l of b.lines) {
      const x = a.lines.find((y) => Math.abs(y.w - l.w) < 1e-9);
      if (!x) { assert.ok(l.pa + l.pe < 1e-12 * total, `β ${beta} Ω ${omega}: the circle's line at ${l.w}`); continue; }
      for (const [u, v] of [[x.pa, l.pa], [x.pe, l.pe], [x.xa[0], l.xa[0]], [x.xa[1], l.xa[1]], [x.xe[0], l.xe[0]], [x.xe[1], l.xe[1]]]) assert.ok(Math.abs(u - v) < 1e-9 * total, `β ${beta} Ω ${omega} at ${l.w}: ${u} vs ${v}`);
    }
  }
});
test('Ring temperature shows where a probe\'s warm sound is computed, as the engine has it (probeHot): T + T̄ everywhere, every probe on the circle, the Dirac fermion, the orbifold and the free Ising model, whatever the radius and the operator; a cosine on the orbifold finds all of it up to h, h̄ ≤ 1.1, less and less of it to 3/2, where the engine\'s warm sound ends, and none past; and a ring whose radius moves between the engine\'s computings of its weights plays its lines where a ring struck there would (σ\'s and τ\'s jumps to the twisted sector too)', () => {
  const show = GROUPS.flatMap((g) => g.params).find((q) => q.id === 'ringTemp').showIf;
  let warm = 0;
  for (const theory of [...['circle', 'orbifold', 'A3', 'A4', 'D5', 'E11', 'tetrahedral', 'Z5', 'N5'].map(theoryP), ISING_AT, DIRAC_AT]) for (const probe of ['heat', 'energy', 'modulus', 'lightest', 'quench', 'primary']) {
    const has = [];
    for (const radius of [1, 1.2, 1.7, 2.45, 2.5, 4]) for (const [momentum, winding, twist, primary] of [[1, 0, 'untwisted', 1], [2, 0, 'untwisted', 2], [0, 1, 'untwisted', 3], [1, 1, 'untwisted', 1], [3, 0, 'untwisted', 1], [0, 0, 'untwisted', 1], [1, 0, 'sigma', 1], [1, 0, 'tau', 2]]) {
      const p = P({ ...theory, probe, radius, momentum, winding, twist, primary }), id = theoryId(p), R = radiusOf(p), s = strikeOf(p), what = `${probe} ${JSON.stringify(s.primary)} on ${id} at R = ${radius}`;
      has.push(show(p));
      if (s.probe === 'heat' || s.probe === 'quench') { assert.equal(show(p), false, what); continue; }
      // what the ring is warmed by, and that the engine computes it so
      const f = s.probe === 'primary' ? M.primary(id, R, s.primary) : null, share = warmth(p, s, f), hot = M.probeHot(s.probe, id, R, s.primary);
      if (share > 0) assert.ok(hot, `${what}: warm`);
      const cosine = id === 'orbifold' && s.probe === 'primary' && s.primary.sector === 'untwisted', top = f ? Math.max(f.h, f.hb) : 0;
      if (show(p) && p.theory !== 'generic') near(1 + share, 1 + (cosine ? Math.min(1, Math.max(0, (1.5 - top) / 0.4)) : 1), 1e-9, `${what}: its share`);
      else assert.equal(share, s.probe === 'energy' ? 1 : 0, `${what}: cold`);
      warm += share > 0 && id !== 'circle' && s.probe !== 'energy';
    }
    if (probe !== 'primary' || theory.theory !== 'minimal') assert.ok(has.every((x) => x === has[0]), `${JSON.stringify(theory)} ${probe}: shown whatever the sliders`);
  }
  assert.ok(warm > 50, `${warm} warm operator probes past the circle`);
  for (const [probe, theory, primary, madeAt, R] of [['lightest', 'orbifold', {}, 1.3, 1.4], ['lightest', 'orbifold', {}, 2.6, 2.8], ['lightest', 'orbifold', {}, 0.7, 0.75], ['primary', 'orbifold', { sector: 1 }, 1.3, 1.45], ['primary', 'orbifold', { sector: 1 }, 0.8, 0.7], ['primary', 'orbifold', { sector: 2 }, 1.3, 1.45],
    ['primary', 'orbifold', { m: 1, n: 0 }, 1.3, 1.4], ['primary', 'orbifold', { m: 1, n: 1 }, 0.9, 0.85], ['modulus', 'orbifold', {}, 1.3, 1.5], ['lightest', 'circle', {}, 1.3, 1.4], ['primary', 'circle', { m: 2, n: 1 }, 1.3, 1.35]]) {
    // (a ring a quantum of its operator's note warm, at most the 4 of the lightest state's that Ring temperature reaches)
    const kT = Math.min(4, M.probeNote(probe, theory, madeAt, primary) / M.kTUnit(probe, theory, madeAt, primary));
    const o = { probe, theory, R, kT, primary, K: 400, f: 100, theta: 0.5 }, fresh = M.probeLines(o).lines, moved = M.probeLines({ ...o, madeAt }).lines;
    let common = 0;
    for (const l of moved) { const x = fresh.find((y) => y.key === l.key); if (x) { common++; near(l.f, x.f, 1e-12, `${probe} ${JSON.stringify(primary)} on ${theory}, made at ${madeAt}, at ${R}: key ${l.key}`); } }
    assert.ok(common >= 0.9 * fresh.length, `${probe} on ${theory}: ${common} of ${fresh.length} lines in both`);
  }
});
test('the modulus on a hot turning circle: its lines sum to the torus\'s own correlator at imaginary time, ⟨(α_0² + J_L)(ᾱ_0² + J_R)⟩, each current\'s by the method of images, Σ_j g(x + jβ) + g(jβ − x), g = e^(−y)/(1 − e^(−y))² (to 1e-8)', () => {
  // (u well inside 0 < u < β_L, β_R, where the lines' sum converges fast)
  for (const [R, beta, omega, th] of [[1.37, 2, 0.3, 0.5], [2.5, 2, -0.4, 1.1]]) {
    const S = M.probeSpectrum({ probe: 'modulus', R, beta, omega, theta: th }), lat = lattice(R, beta, omega);
    const g = (y) => { const e = cexp(csc(y, -1)), d = cadd(cx(1), csc(e, -1)); return cdiv(e, cmul(d, d)); };
    const J = (x, b) => { let s = cx(0); for (let j = 0; j < 3000; j++) { s = cadd(s, g(cadd(x, cx(b * j)))); if (j) s = cadd(s, g(cadd(cx(b * j), csc(x, -1)))); } return s; };
    for (const u of [0.5, 0.6]) {
      const JL = J(cx(u, -th), beta * (1 - omega)), JR = J(cx(u, th), beta * (1 + omega));
      const want = cadd(cadd(cx(4 * lat.hh), cadd(csc(JR, 2 * lat.h), csc(JL, 2 * lat.hb))), cmul(JL, JR)), got = atU(S, u);
      assert.ok(cabs(cadd(got, csc(want, -1))) < 1e-8 * cabs(want), `R ${R} u ${u}: ${got.re} ${got.im} vs ${want.re} ${want.im}`);
    }
  }
});
test('the lightest operator, cos(X/R), on a hot turning circle: its lines sum to its torus two-point function at imaginary time, the zero modes\' jumps times the oscillators\' Π_j (1 − e^(−(x + jβ)))^(−2h) (1 − e^(−(jβ − x)))^(−2h) (1 − e^(−jβ))^(4h) (to 1e-8)', () => {
  for (const [R, beta, omega, th, us] of [[1.37, 1.3, 0.3, 0.5, [0.25, 0.3]], [2.5, 4, -0.4, 1.1, [0.3, 0.5]], [1, 1.5, 0, 0.3, [0.45, 0.5]]]) {
    const S = M.probeSpectrum({ probe: 'lightest', R, beta, omega, theta: th }), A = 1 / (2 * R * R), H = A / 2;
    const F = (x, b) => {
      let lg = cx(0);
      const L = (y) => clog(cadd(cx(1), csc(cexp(csc(y, -1)), -1)));
      for (let j = 0; j < 3000; j++) {
        lg = cadd(lg, csc(L(cadd(x, cx(b * j))), -2 * H));
        if (j) { lg = cadd(lg, csc(L(cadd(cx(b * j), csc(x, -1))), -2 * H)); lg = cadd(lg, csc(L(cx(b * j)), 4 * H)); }
      }
      return cexp(lg);
    };
    // (u well inside 0 < u < β_L, β_R: the lines a hot ring gives back, e^(−βw) of what it takes, are
    // kept down to 1e−13 of the strongest, under which the FFT's rounding is)
    for (const u of us) {
      // the zero modes: m → m + 1 takes (2m + 1)/2R², and the winding n's spin n round
      const Z0 = lattice(R, beta, omega, (m, n) => cexp(cx(-(2 * m + 1) * A * u, n * th))).F;
      const want = cmul(Z0, cmul(F(cx(u, -th), beta * (1 - omega)), F(cx(u, th), beta * (1 + omega)))), got = atU(S, u);
      assert.ok(cabs(cadd(got, csc(want, -1))) < 1e-8 * cabs(want), `R ${R} β ${beta} u ${u}: ${got.re} ${got.im} vs ${want.re} ${want.im}`);
    }
  }
});
test('hot spectra go over to the cold families as the ring cools (β = 200), and on T, O and I the modulus and the lightest operator are taken cold', () => {
  for (const probe of ['energy', 'modulus', 'lightest']) {
    const cold = M.probeSpectrum({ probe, R: 1.3, theta: 0.3, D: 12 }), hot = M.probeSpectrum({ probe, R: 1.3, beta: 200, theta: 0.3, D: 12 });
    for (const l of cold.lines) {
      const h = hot.lines.find((x) => Math.abs(x.w - l.w) < 1e-9);
      near(h.pa, l.pa, 1e-9, `${probe} at ${l.w}`); near(h.xa[0], l.xa[0], 1e-9, `${probe} spins at ${l.w}`);
    }
    // (a primary's family goes on past D, N ≤ D however heavy it is; the hot ring's lines stop at w = D)
    for (const [R, primary] of [[1.3, { m: 2, n: 1 }], [0.8, { m: 1, n: -1 }], [1.6, { m: 0, n: 1 }]]) {
      const c = M.probeSpectrum({ probe: 'primary', R, theta: 0.3, D: 12, primary }), w = M.probeSpectrum({ probe: 'primary', R, beta: 200, theta: 0.3, D: 12, primary });
      for (const l of c.lines.filter((x) => x.w <= 12)) {
        const h = w.lines.find((x) => Math.abs(x.w - l.w) < 1e-9);
        near(h.pa, l.pa, 1e-9, `${JSON.stringify(primary)} at ${l.w}`);
        for (const c of [0, 1]) assert.ok(Math.abs(h.xa[c] - l.xa[c]) < 1e-9 * l.pa, `${JSON.stringify(primary)} spins at ${l.w}: ${h.xa[c]} vs ${l.xa[c]}`);
      }
    }
    for (const t of SOLIDS) {
      if (probe === 'energy') continue;
      const a = M.probeSpectrum({ probe, theory: t, R: 1.3, beta: 1 }), b = M.probeSpectrum({ probe, theory: t, R: 1.3 });
      assert.deepEqual(a.lines, b.lines, `${probe} on ${t}`);
    }
  }
});

// ---- Any primary as the probe (2dcft-model.h Primary) ----
test('any primary, cold, is its own family over the vacuum: lines at h + h̄ + N, Σ_{a+b=N} (2h)_a (2h̄)_b/(a! b!), spins h − h̄ + a − b, its Δ on the note; a vertex operator\'s (h, h̄) = ((m/R ± nR)²/4) on the circle and (its cosine) on the orbifold, the twist fields\' (1/16, 1/16) and (9/16, 9/16); in every other theory each of its primaries', () => {
  const th = 0.6;
  const family = (t, R, q, h, hb) => {
    const what = `${t} ${R} ${JSON.stringify(q)}`, S = M.probeSpectrum({ probe: 'primary', theory: t, R, theta: th, D: 12, primary: q });
    assert.equal(S.lines.length, 13, `${what}: N = 0 … 12`);
    S.lines.forEach((l, N) => {
      let p = 0, x = 0, y = 0;
      for (let a = 0; a <= N; a++) { const w = poch(2 * h, a) * poch(2 * hb, N - a), s = (h - hb + 2 * a - N) * th; p += w; x += w * Math.cos(s); y += w * Math.sin(s); }
      near(l.w, h + hb + N, 1e-12, `${what}: line ${N}`);
      near(l.pa, p, 1e-12, `${what}: weight ${N}`);
      assert.ok(Math.abs(l.xa[0] - x) < 1e-10 * p && Math.abs(l.xa[1] - y) < 1e-10 * p, `${what}: spins ${N}`);
      assert.equal(l.pe, 0, 'nothing given back by a cold ring');
    });
    near(M.probeNote('primary', t, R, q), h + hb, 1e-12, `${what}: Δ on the note`);
  };
  for (const R of [0.7, 1, 1.618034, 2.5]) for (const [m, n] of [[1, 0], [0, 1], [2, 1], [-1, 3], [3, -2]]) {
    const h = (m / R + n * R) ** 2 / 4, hb = (m / R - n * R) ** 2 / 4, f = M.primary('circle', R, { m, n });
    near(f.h, h, 1e-12, `(${m}, ${n}) at ${R}: h`); near(f.hb, hb, 1e-12, `(${m}, ${n}) at ${R}: h̄`);
    family('circle', R, { m, n }, h, hb);
    family('orbifold', R, { m, n }, h, hb);
  }
  for (const [sector, h] of [['sigma', 1 / 16], ['tau', 9 / 16]]) family('orbifold', 1.7, { sector }, h, h);
  for (const t of M.THEORIES.slice(2)) {
    const list = M.primaries(t);
    list.forEach((f, i) => { if (i < 3 || i === list.length - 1) family(t, 1, { index: i + 1 }, f.h, f.hb); });
  }
});
test('the primaries a Primary strike may name are the Virasoro primaries of the spectrum: at R = 1 the circle\'s are SU(2) × SU(2)\'s, (j², j′²) (2j + 1)(2j′ + 1) times, j and j′ both whole or both half; at an irrational R² each momentum and winding once and the vacuum\'s (k², l²); Ising\'s σ and ε; the three-state Potts model\'s from |χ₀ + χ₃|² + |χ_2/5 + χ_7/5|² + 2|χ_1/15|² + 2|χ_2/3|²; an A-series model\'s Kac table; every list lightest first, the identity left out, the first the Lightest probe\'s', () => {
  const key = (h, hb) => `${Math.round(h * 1e8)},${Math.round(hb * 1e8)}`;
  const counts = (list) => { const c = new Map(); for (const { h, hb, count } of list) c.set(key(h, hb), (c.get(key(h, hb)) ?? 0) + count); return c; };
  const su2 = [];
  for (let a = 0; a <= 6; a++) for (let b = a % 2; b <= 6; b += 2) if ((a * a + b * b) / 4 <= 8) su2.push({ h: (a * a) / 4, hb: (b * b) / 4, count: (a + 1) * (b + 1) }); // a = 2j, b = 2j′
  assert.deepEqual(counts(M.virasoroPrimaries('circle', 1, 8)), counts(su2), 'R = 1: SU(2) × SU(2)');
  const R = 1.618034, D = 5, golden = [];
  for (let m = -12; m <= 12; m++) for (let n = -12; n <= 12; n++) {
    const h = (m / R + n * R) ** 2 / 4, hb = (m / R - n * R) ** 2 / 4;
    if ((m || n) && h + hb <= D) golden.push({ h, hb, count: 1 });
  }
  for (let k = 0; k <= 2; k++) for (let l = 0; l <= 2; l++) if (k * k + l * l <= D) golden.push({ h: k * k, hb: l * l, count: 1 });
  assert.deepEqual(counts(M.virasoroPrimaries('circle', R, D)), counts(golden), 'golden radius: the lattice and the vacuum\'s');
  const fields = (t) => M.primaries(t).map(({ h, hb }) => key(h, hb));
  assert.deepEqual(fields('A3'), [[1 / 16, 1 / 16], [1 / 2, 1 / 2]].map(([h, hb]) => key(h, hb)), 'Ising');
  assert.deepEqual(fields('D5'), [[1 / 15, 1 / 15], [2 / 5, 2 / 5], [2 / 3, 2 / 3], [7 / 5, 2 / 5], [2 / 5, 7 / 5], [7 / 5, 7 / 5], [3, 0], [0, 3], [3, 3]].map(([h, hb]) => key(h, hb)), 'three-state Potts');
  for (let m = 3; m <= 30; m++) {
    const hs = new Set();
    for (let r = 1; r < m; r++) for (let s = 1; s <= m; s++) { const h = (((m + 1) * r - m * s) ** 2 - 1) / (4 * m * (m + 1)); if (h > 1e-12) hs.add(key(h, h)); }
    const want = [...hs].sort((a, b) => +a.split(',')[0] - +b.split(',')[0]).slice(0, 48);
    assert.deepEqual(fields(`A${m}`), want, `A${m}: Kac's table`);
  }
  for (const t of M.THEORIES.slice(2)) {
    const list = M.primaries(t);
    assert.ok(list.length >= 1 && list.length <= 48, `${t}: ${list.length}`);
    near(list[0].h + list[0].hb, M.gapOf(t, 1), 1e-9, `${t}: the lightest first`);
    for (let i = 1; i < list.length; i++) assert.ok(list[i].h + list[i].hb >= list[i - 1].h + list[i - 1].hb - 1e-12, `${t}: in order of Δ`);
    assert.equal(new Set(list.map(({ h, hb }) => key(h, hb))).size, list.length, `${t}: each once`);
  }
});
test('a vertex operator e^(i(mX/R + nRX̃)) on a hot turning circle: its lines sum to its torus two-point function at imaginary time, the zero modes\' jumps (m, n) → (m + m′, n + n′) times each mover\'s oscillators at its own h and h̄ (to 1e-8); T-duality: (m′, n′) at R is (n′, m′) at 1/R', () => {
  const F = (x, b, H) => {
    let lg = cx(0);
    const L = (y) => clog(cadd(cx(1), csc(cexp(csc(y, -1)), -1)));
    for (let j = 0; j < 3000; j++) {
      lg = cadd(lg, csc(L(cadd(x, cx(b * j))), -2 * H));
      if (j) { lg = cadd(lg, csc(L(cadd(cx(b * j), csc(x, -1))), -2 * H)); lg = cadd(lg, csc(L(cx(b * j)), 4 * H)); }
    }
    return cexp(lg);
  };
  for (const [R, beta, omega, th, [mq, nq]] of [[1.37, 2, 0.3, 0.5, [2, 1]], [0.8, 2, -0.3, 1.1, [1, 2]], [1.6, 2.5, 0, 0.3, [0, 2]], [1.2, 2, 0.2, 0.4, [-1, 1]]]) {
    const S = M.probeSpectrum({ probe: 'primary', R, beta, omega, theta: th, primary: { m: mq, n: nq } }), A = 1 / (2 * R * R), B = (R * R) / 2;
    const h = (mq / R + nq * R) ** 2 / 4, hb = (mq / R - nq * R) ** 2 / 4;
    for (const u of [0.5, 0.6]) {
      // the zero modes: (m, n) → (m + m′, n + n′) takes A m′(2m + m′) + B n′(2n + n′), and turns its spin mn by m′n + n′m + m′n′
      const Z0 = lattice(R, beta, omega, (m, n) => cexp(cx(-(A * mq * (2 * m + mq) + B * nq * (2 * n + nq)) * u, (mq * n + nq * m + mq * nq) * th))).F;
      const want = cmul(Z0, cmul(F(cx(u, -th), beta * (1 - omega), h), F(cx(u, th), beta * (1 + omega), hb))), got = atU(S, u);
      assert.ok(cabs(cadd(got, csc(want, -1))) < 1e-8 * cabs(want), `R ${R} (${mq}, ${nq}) u ${u}: ${got.re} ${got.im} vs ${want.re} ${want.im}`);
    }
    const dual = M.probeSpectrum({ probe: 'primary', R: 1 / R, beta, omega, theta: th, primary: { m: nq, n: mq } }), w = (S0) => S0.lines.map((l) => l.w).sort((a, b) => a - b);
    assert.equal(dual.lines.length, S.lines.length, `R ${R} (${mq}, ${nq}): T-dual lines`);
    w(dual).forEach((x, i) => near(x, w(S)[i], 1e-9, `R ${R} (${mq}, ${nq}): T-dual line ${i}`));
  }
});

// ---- Flux through the ring: a twist by the boson's U(1) (2dcft-model.h, Flux through the ring) ----
// momenta m → m + a in the frame r = max(R, 1/R) (below R = 1 the windings), a = Φ/Φ₀; energies from the
// twisted ground state's, a²/2r²; written here from the lattice, apart from the model
function twistedZ(R, a, t1, t2) { // Z with e^(2πi a n) in the trace, untwisted: the flux seen the other way round
  let s = 0;
  for (let m = -60; m <= 60; m++) for (let n = -60; n <= 60; n++) {
    const h = (m / R + n * R) ** 2 / 4, hb = (m / R - n * R) ** 2 / 4, e = -TAU * t2 * (h + hb);
    if (e > -80) s += Math.cos(TAU * t1 * (h - hb) + TAU * a * n) * Math.exp(e);
  }
  return s / cabs(eta(t1, t2)) ** 2;
}
test('a flux through the ring is a twist seen the other way round: Z_Φ(τ), the momenta shifted by a = Φ/Φ₀, is Z with e^(2πian) in the trace at −1/τ (to 1e-12); the spectrum repeats each quantum and is even in Φ; Z and ⟨Δ⟩ of a turning ring under a flux are the sums over its states, from the twisted ground state a²/2r² (to 1e-9)', () => {
  for (const [R, a] of [[1.3, 0.3], [2.2, 0.5], [1.618034, 0.17], [0.7, 0.4]]) for (const [t1, t2] of TAUS) {
    const d = t1 * t1 + t2 * t2;
    near(M.partition('circle', R, t1, t2, a), twistedZ(Math.max(R, 1 / R), a, -t1 / d, t2 / d), 1e-12, `R ${R} Φ ${a} at τ = ${t1} + ${t2}i`);
  }
  for (const [x, want] of [[0, 0], [0.2, 0.2], [0.5, 0.5], [0.7, 0.3], [1, 0], [1.3, 0.3], [-0.2, 0.2]]) near(M.fluxOf(x) + 1, want + 1, 1e-15, `fluxOf(${x})`);
  const key = (ss) => ss.map((s) => `${s.h.toFixed(9)} ${s.hb.toFixed(9)} ${s.count}`).sort().join('|');
  for (const R of [1.618034, 0.6]) {
    const base = key(M.states('circle', R, 12, 200000, 0.3));
    for (const phi of [-0.3, 1.3, 0.7]) assert.equal(key(M.states('circle', R, 12, 200000, phi)), base, `R ${R}: Φ = ${phi} and 0.3`);
  }
  for (const [R, a, beta, omega] of [[1.4, 0.3, 2, 0], [1.4, 0.3, 2, 0.4], [2.5, 0.5, 5, 0.2], [0.8, 0.21, 3, -0.5]]) {
    const r = Math.max(R, 1 / R), d0 = (a * a) / (2 * r * r), e = M.ensemble('circle', R, beta, omega, a);
    let Z = 0, E = 0, H = 0;
    for (const s of M.states('circle', R, 50, 400000, a)) { const w = s.count * Math.exp(-beta * (s.h + s.hb - d0 - omega * (s.h - s.hb))); Z += w; E += w * (s.h + s.hb - d0); H += w * s.h; }
    near(e.Z, Z, 1e-9, `R ${R} Φ ${a} β ${beta} Ω ${omega}: Z`); near(e.mean, E / Z, 1e-9, `R ${R} Φ ${a}: ⟨Δ⟩`); near(e.h, H / Z, 1e-9, `R ${R} Φ ${a}: ⟨h⟩`);
  }
});
test('turning near v under a flux, states with spin lie under the twisted ground state ((m + a)/r near nr): ground is the least Δ − Δ₀ − Ωs, and Z (from it), ⟨Δ⟩, ⟨h⟩ and ⟨h̄⟩ are the sums over the lattice and both movers\' oscillators, summed by brute force (to 1e-9), finite however fast it turns', () => {
  const osc = (b) => { let lp = 0, mean = 0; for (let k = 1; k < 100000; k++) { const u = Math.exp(-b * k); if (u < 1e-19) break; lp += Math.log1p(-u); mean += (k * u) / (1 - u); } return { lp, mean }; };
  for (const [R, a, beta, omega] of [[Math.sqrt(1.3), 0.3, 5, 0.99], [1 / Math.sqrt(1.3), 0.3, 5, -0.99], [1.618034, 0.2, 40, 0.999], [1.618034, 0.3, 1.2e4, 0.9999], [1.618034, 0.2, 1e7, 0.9999], [2.2, 0.5, 20, 0.995], [1, 0.01, 1.4e4, 0.9999]]) {
    const r = Math.max(R, 1 / R), A = 1 / (2 * r * r), B = (r * r) / 2, d0 = A * a * a;
    const E = (x, n) => A * (x * x - a * a) + B * n * n - omega * x * n;
    let g = 0;
    for (let m = -200; m <= 200; m++) for (let n = -200; n <= 200; n++) g = Math.min(g, E(m + a, n));
    let S = 0, H = 0, Hb = 0;
    for (let m = -200; m <= 200; m++) for (let n = -200; n <= 200; n++) {
      const x = m + a, w = Math.exp(-beta * (E(x, n) - g));
      if (!(w > 0)) continue;
      S += w; H += (w * (x / r + n * r) ** 2) / 4; Hb += (w * (x / r - n * r) ** 2) / 4;
    }
    const L = osc(beta * (1 - omega)), Rt = osc(beta * (1 + omega)), e = M.ensemble('circle', R, beta, omega, a), what = `R ${R.toFixed(3)} Φ ${a} β ${beta} Ω ${omega}`;
    assert.ok(Math.abs(e.ground - g) <= 1e-12, `${what}: ground ${e.ground} vs ${g}`);
    assert.ok(Number.isFinite(e.Z) && e.Z >= 1, `${what}: Z ${e.Z}`);
    near(e.Z, S / Math.exp(L.lp + Rt.lp), 1e-9, `${what}: Z`);
    near(e.h, L.mean + H / S, 1e-9, `${what}: ⟨h⟩`); near(e.hb, Rt.mean + Hb / S, 1e-9, `${what}: ⟨h̄⟩`);
    near(e.mean, L.mean + Rt.mean + (H + Hb) / S - d0, 1e-9, `${what}: ⟨Δ⟩`);
  }
  // not turning, or with no flux, the ground is the (twisted) ground state's own
  for (const [a, omega] of [[0.3, 0], [0, 0.9999], [0, -0.5]]) assert.equal(M.ensemble('circle', 1.3, 50, omega, a).ground, 0, `Φ ${a} Ω ${omega}`);
});
test('the model holds a rim speed of v or past it to 0.9999 v (Rotation\'s 100 %): the ring, its ensemble and a probe\'s lines at Ω = ±1 are those at ±0.9999 (the page\'s views asked for them at 100 %, and the sums never ended)', () => {
  for (const [omega, held] of [[1, 0.9999], [-1, -0.9999], [1.5, 0.9999]]) {
    for (const flux of [0, 0.3]) {
      const a = M.ensemble('circle', 1.3, 50, omega, flux), b = M.ensemble('circle', 1.3, 50, held, flux);
      assert.deepEqual(a, b, `ensemble Ω ${omega} Φ ${flux}`);
      assert.deepEqual(M.ring({ R: 1.618034, omega, flux, eps: 3 }), M.ring({ R: 1.618034, omega: held, flux, eps: 3 }), `ring Ω ${omega} Φ ${flux}`);
    }
    for (const probe of ['energy', 'lightest']) assert.deepEqual(M.probeLines({ probe, R: 1.618034, kT: 1, omega }), M.probeLines({ probe, R: 1.618034, kT: 1, omega: held }), `${probe} Ω ${omega}`);
  }
});
test('a ring under a flux turning at v (Rotation ±100 %, or a spin slide up to it) sounds and stays finite: hard strikes, every radius, low and high keys', () => {
  for (const flux of [0.01, 0.2, 0.36, 0.5]) for (const [rotation, slide] of [[1, null], [-1, null], [0.5, 1]]) for (const energy of [6, 16]) for (const radius of [1, 1.618, 3]) {
    const e = new Engine(FS);
    try {
      e.post = () => {};
      e.setParams({ ...DEFAULTS, flux, rotation, energy, radius });
      const L = new Float32Array(BL), Rr = new Float32Array(BL), what = `Φ ${flux} Ω ${rotation}${slide ? ' + slide' : ''} ${energy} quanta R ${radius}`;
      for (const key of [24, 60, 100]) e.noteOn(key, 1);
      let heard = 0;
      for (let b = 0; b < Math.round((0.5 * FS) / BL); b++) {
        if (slide && b === 4) for (const key of [24, 60, 100]) e.handle({ type: 'slide', key, value: slide });
        e.process(L, Rr, BL);
        for (let i = 0; i < BL; i++) { assert.ok(Number.isFinite(L[i] + Rr[i]), `${what}: finite (block ${b})`); heard += L[i] * L[i]; }
      }
      assert.equal(e.voiceCount(), 3, `${what}: every ring still sounding (none let go as failed)`);
      assert.ok(heard > 0, `${what}: heard`);
    } finally { e.destroy?.(); }
  }
});
test('half a flux quantum makes the ring antiperiodic: its momentum ladder, m(m + 1)/2r², twice, at 2, 6, 12 × the note, where without it 1, 4, 9; a quarter splits each ±m apart', () => {
  const R = 2.5, A = 1 / (2 * R * R), ladder = (a) => M.states('circle', R, 12.4 * A, 4000, a).flatMap((s) => Array(s.count).fill(Math.round(((s.h + s.hb) / A - a * a) * 1e6) / 1e6)).sort((x, y) => x - y);
  assert.deepEqual(ladder(0.5), [0, 0, 2, 2, 6, 6, 12, 12]);
  assert.deepEqual(ladder(0), [0, 1, 1, 4, 4, 9, 9]);
  assert.deepEqual(ladder(0.25), [0, 0.5, 1.5, 3, 5, 7.5, 10.5]);
});
test('under a flux, a vertex operator and cos(X/R) on a hot turning circle: their lines sum to the torus two-point function at imaginary time, the zero modes\' jumps from the shifted momenta m + a times each mover\'s oscillators (to 1e-8); T-duality takes the flux with it, (m′, n′) at R being (n′, m′) at 1/R', () => {
  const F = (x, b, H) => {
    let lg = cx(0);
    const L = (y) => clog(cadd(cx(1), csc(cexp(csc(y, -1)), -1)));
    for (let j = 0; j < 3000; j++) {
      lg = cadd(lg, csc(L(cadd(x, cx(b * j))), -2 * H));
      if (j) { lg = cadd(lg, csc(L(cadd(cx(b * j), csc(x, -1))), -2 * H)); lg = cadd(lg, csc(L(cx(b * j)), 4 * H)); }
    }
    return cexp(lg);
  };
  // the lattice with its momenta shifted: Σ e^(−β(h + h̄ − Ω(h − h̄))) f(m + a, n) over Σ e^(...)
  const shifted = (R, beta, omega, a, f) => {
    let s = 0, F0 = cx(0);
    for (let m = -80; m <= 80; m++) for (let n = -80; n <= 80; n++) {
      const x = m + a, pl = x / R + n * R, pr = x / R - n * R, h = (pl * pl) / 4, hb = (pr * pr) / 4, w = Math.exp(-beta * (h + hb - omega * (h - hb)));
      if (w > 0) { s += w; F0 = cadd(F0, csc(f(x, n), w)); }
    }
    return csc(F0, 1 / s);
  };
  for (const [R, beta, omega, th, [mq, nq], a] of [[1.37, 2, 0.3, 0.5, [2, 1], 0.3], [1.6, 2.5, 0, 0.3, [0, 2], 0.2], [1.2, 2, 0.2, 0.4, [-1, 1], 0.5], [1.7, 3, 0, 0.7, [1, 0], 0.37]]) {
    const S = M.probeSpectrum({ probe: 'primary', R, beta, omega, theta: th, primary: { m: mq, n: nq }, flux: a, max: 40000 }), A = 1 / (2 * R * R), B = (R * R) / 2;
    const h = (mq / R + nq * R) ** 2 / 4, hb = (mq / R - nq * R) ** 2 / 4;
    for (const u of [0.5, 0.6]) {
      const Z0 = shifted(R, beta, omega, a, (x, n) => cexp(cx(-(A * mq * (2 * x + mq) + B * nq * (2 * n + nq)) * u, (mq * n + nq * x + mq * nq) * th)));
      const want = cmul(Z0, cmul(F(cx(u, -th), beta * (1 - omega), h), F(cx(u, th), beta * (1 + omega), hb))), got = atU(S, u);
      assert.ok(cabs(cadd(got, csc(want, -1))) < 1e-8 * cabs(want), `R ${R} (${mq}, ${nq}) Φ ${a} u ${u}: ${got.re} ${got.im} vs ${want.re} ${want.im}`);
    }
    const dual = M.probeSpectrum({ probe: 'primary', R: 1 / R, beta, omega, theta: th, primary: { m: nq, n: mq }, flux: a, max: 40000 }), w = (S0) => S0.lines.map((l) => l.w).sort((x, y) => x - y);
    assert.equal(dual.lines.length, S.lines.length, `R ${R} (${mq}, ${nq}) Φ ${a}: T-dual lines`);
    w(dual).forEach((x, i) => near(x, w(S)[i], 1e-9, `R ${R} (${mq}, ${nq}) Φ ${a}: T-dual line ${i}`));
  }
  for (const [R, beta, omega, th, a] of [[1.37, 1.3, 0.3, 0.5, 0.3], [2.5, 4, -0.4, 1.1, 0.5], [1.618034, 1.5, 0, 0.3, 0.12]]) {
    const S = M.probeSpectrum({ probe: 'lightest', R, beta, omega, theta: th, flux: a }), A = 1 / (2 * R * R);
    for (const u of [0.3, 0.45]) {
      const Z0 = shifted(R, beta, omega, a, (x, n) => csc(cadd(cexp(cx(-(2 * x + 1) * A * u, n * th)), cexp(cx(-(1 - 2 * x) * A * u, -n * th))), 0.5));
      const want = cmul(Z0, cmul(F(cx(u, -th), beta * (1 - omega), A / 2), F(cx(u, th), beta * (1 + omega), A / 2))), got = atU(S, u);
      assert.ok(cabs(cadd(got, csc(want, -1))) < 1e-8 * cabs(want), `cos(X/R) R ${R} Φ ${a} u ${u}: ${got.re} ${got.im} vs ${want.re} ${want.im}`);
    }
  }
});
test('under a flux, cold: cos(X/R) is two families over the twisted ground state, its momentum taken up and down, at (1 ± 2a)/2r² + N, each ½ (2Δ)_N/N!; a vertex operator\'s family at h + h̄ + m a/r² with spins h − h̄ + n a; T + T̄\'s first mode now carries the ground state\'s 2h₀ each way, h₀ = a²/4r²; every probe the hot ring\'s as it cools (β = 400); detailed balance holds for every Hermitian probe (a vertex operator under a flux has no conjugate of its own spectrum)', () => {
  const R = 1.618034, A = 1 / (2 * R * R), a = 0.27, th = 0.6;
  const L = M.probeSpectrum({ probe: 'lightest', R, theta: th, D: 8, flux: a }).lines;
  for (const [N, w] of [[0, A * (1 - 2 * a)], [0, A * (1 + 2 * a)], [1, A * (1 - 2 * a) + 1], [1, A * (1 + 2 * a) + 1], [2, A * (1 + 2 * a) + 2]]) {
    const l = L.find((x) => Math.abs(x.w - w) < 1e-12);
    assert.ok(l, `cos(X/R): a line at ${w}`);
    near(l.pa, 0.5 * poch(2 * A, N), 1e-12, `cos(X/R): its weight at ${w}`);
  }
  for (const [mq, nq] of [[2, 1], [-1, 2], [1, 0]]) {
    const h = (mq / R + nq * R) ** 2 / 4, hb = (mq / R - nq * R) ** 2 / 4, w0 = h + hb + (mq * a) / (R * R);
    M.probeSpectrum({ probe: 'primary', R, theta: th, D: 12, flux: a, primary: { m: mq, n: nq } }).lines.forEach((l, N) => {
      let p = 0, x = 0, y = 0;
      for (let i = 0; i <= N; i++) { const c = poch(2 * h, i) * poch(2 * hb, N - i), s = (h - hb + nq * a + 2 * i - N) * th; p += c; x += c * Math.cos(s); y += c * Math.sin(s); }
      near(l.w, w0 + N, 1e-12, `(${mq}, ${nq}): line ${N}`); near(l.pa, p, 1e-10, `(${mq}, ${nq}): weight ${N}`);
      assert.ok(Math.abs(l.xa[0] - x) < 1e-10 * p && Math.abs(l.xa[1] - y) < 1e-10 * p, `(${mq}, ${nq}): spins ${N}`);
    });
  }
  const E = M.probeSpectrum({ probe: 'energy', R, theta: th, D: 4, flux: a }).lines, h0 = (a * a) / (4 * R * R);
  near(E.find((l) => l.w === 1).pa, 4 * h0, 1e-12, 'T + T̄ at 1: 2h₀ each way');
  near(E.find((l) => l.w === 2).pa, 2 * (4 * h0 + 0.5), 1e-12, 'T + T̄ at 2: 4h₀ + ½ each way');
  for (const [probe, primary] of [['energy'], ['modulus'], ['lightest'], ['primary', { m: 2, n: 1 }], ['primary', { m: -1, n: 2 }]]) {
    const c = M.probeSpectrum({ probe, R, theta: th, D: 10, flux: a, primary }), hot = M.probeSpectrum({ probe, R, beta: 400, theta: th, D: 10, flux: a, primary });
    const total = c.lines.reduce((s, l) => s + l.pa, 0);
    for (const l of c.lines) {
      const m = hot.lines.find((x) => Math.abs(x.w - l.w) < 1e-9);
      assert.ok(m && Math.abs(m.pa - l.pa) < 1e-9 * total, `${probe} ${JSON.stringify(primary ?? {})} at ${l.w}: ${m?.pa} vs ${l.pa}`);
    }
  }
  for (const [probe, primary] of [['energy'], ['modulus'], ['lightest'], ['primary', { m: 0, n: 2 }]]) {
    const beta = 1.4, S = M.probeSpectrum({ probe, R: 1.37, beta, theta: 0.4, D: 40, primary, flux: 0.31 });
    const total = S.lines.reduce((s, l) => s + l.pa + l.pe, 0);
    for (const l of S.lines) {
      const s = l.pa + l.pe, q = Math.exp(-beta * l.w);
      if (s < 1e-9 * total) continue;
      for (const [g, x] of [[l.pe, l.pa], [l.xe[0], l.xa[0]], [l.xe[1], l.xa[1]]]) assert.ok(Math.abs(g - q * x) < 1e-9 * s, `${probe} under a flux at ${l.w}: ${g} vs ${q * x}`);
    }
  }
});

// the engine with a probe: a ringing key's lines against the model's
// (a primary probe's operator as the controls name it: 2dcft-model.h Primary)
const opOf = (o) => ({ m: Math.round(o.momentum ?? DEFAULTS.momentum), n: Math.round(o.winding ?? DEFAULTS.winding), sector: o.twist ?? DEFAULTS.twist, index: Math.round(o.primary ?? DEFAULTS.primary) });
const probeOf = (o, eps, cooled, f) => M.probeLines({ probe: o.probe, theory: theoryId(P(o)), R: o.radius ?? DEFAULTS.radius, kT: o.ringTemp ?? 0, omega: o.rotation ?? 0, f, eps, cooled, pulse: o.pulse ?? DEFAULTS.pulse, theta: (o.pickupR ?? 0) * DEG, primary: opOf(o), flux: o.flux ?? 0,
  thetaL: (o.pickupL ?? 0) * DEG, readL: o.readL ?? 'o', readR: o.readR ?? 'o', earL: o.earL ?? 'same', earR: o.earR ?? 'same' });
test('a probe\'s ring plays the model\'s lines, each at w/Δ_note × the note and as loud (within 0.5 dB): the energy it carries, w(S(w) + S(−w)), as the pulse e^(−(2πfτ)²) reaches it, going out over the last 8 of Δ under 64, the strike\'s energy shared among them (the strongest 96 played, with the others\' share)', () => {
  for (const o of [{ probe: 'energy' }, { probe: 'energy', ringTemp: 1.5, ...controlsOf('octahedral') }, { probe: 'modulus', ringTemp: 1, rotation: 0.4 }, { probe: 'lightest', radius: 1 }, { probe: 'lightest', ringTemp: 2 }, { probe: 'lightest', theory: 'orbifold', radius: 1.414214, pulse: 0.02 },
    { probe: 'primary', momentum: 1, winding: 1, radius: 1, ringTemp: 1, pulse: 0.03 }, { probe: 'primary', momentum: 2, winding: 1, radius: 1.3, ringTemp: 1, pulse: 0.02, dense: true }, { probe: 'primary', momentum: 1, winding: 1, radius: 2.2 }, { probe: 'primary', ...controlsOf('D5'), primary: 7, pulse: 0.03 }, { probe: 'primary', theory: 'orbifold', twist: 'tau', radius: 1.5 },
    { probe: 'lightest', flux: 0.3, ringTemp: 1 }, { probe: 'lightest', flux: 0.5, radius: 1.3 }, { probe: 'energy', flux: 0.4, radius: 2.2 }, { probe: 'modulus', flux: 0.25, ringTemp: 1.2, rotation: 0.3 }, { probe: 'primary', momentum: 1, winding: 1, radius: 1.3, flux: 0.4, pulse: 0.03 }, { probe: 'primary', momentum: 0, winding: 1, radius: 1.6, flux: 0.3, ringTemp: 1, pulse: 0.03 },
    // warm past the circle (2dcft-warm.h)
    { probe: 'lightest', theory: 'orbifold', radius: 1.3, ringTemp: 1, pulse: 0.02 }, { probe: 'primary', theory: 'orbifold', twist: 'sigma', radius: 1.7, ringTemp: 1.5, pulse: 0.02 }, { probe: 'primary', theory: 'orbifold', twist: 'untwisted', momentum: 1, winding: 0, radius: 2.6, ringTemp: 1, pulse: 0.03 },
    { probe: 'primary', theory: 'orbifold', twist: 'untwisted', momentum: 1, winding: 1, radius: 1.3, ringTemp: 4, pulse: 0.03 }, { probe: 'modulus', theory: 'orbifold', radius: 1.7, ringTemp: 1, rotation: 0.3 }, { probe: 'lightest', ...ISING_AT, ringTemp: 1.5, pulse: 0.02 },
    { probe: 'primary', ...ISING_AT, primary: 2, ringTemp: 4 }, { probe: 'primary', momentum: 2, winding: 0, radius: 1, ringTemp: 1, pulse: 0.03 }]) {
    const params = P({ cooling: 20, pickupR: 0, energy: 6, ...o }), f = keyFreq(45);
    const x = o.dense ? null : mono(params, [[0, 'on', 45, 1]], 0.7), want = probeOf(params, 6 * Math.exp(-0.4 / 20), 0.4 / 20, f);
    // and the model's lines from the spectrum by hand: w(pa + pe) e^(−(2π τ f)²), shared
    // (the engine keeps the strongest 512 of a spectrum's lines: PROBE_LINES)
    // (Ring temperature in quanta of the note, a Primary strike's of the theory's lightest state, its gap)
    const q = opOf(params), note = M.probeNote(o.probe, theoryId(params), params.radius, q), unit = o.probe === 'primary' ? M.gapOf(theoryId(params), params.radius) : note;
    const S = M.probeSpectrum({ probe: o.probe, theory: theoryId(params), R: params.radius, beta: params.ringTemp > 0 ? 1 / (params.ringTemp * unit * (1 - Math.abs(params.rotation))) : 0, omega: params.rotation, max: 512, primary: q, pulse: params.pulse, flux: params.flux });
    const heard = S.lines.filter((l) => (f * l.w) / note >= 20 && (f * l.w) / note < 20000), tau = params.pulse / f, f0 = (f * heard[0].w) / note;
    const share = heard.map((l) => l.w * (l.pa + l.pe) * Math.exp(-((TAU * tau) ** 2) * (((f * l.w) / note) ** 2 - f0 * f0)) * Math.min(1, Math.max(0, (64 - l.w) / 8)) ** 2), W = share.reduce((a, b) => a + b, 0);
    // each line's power cooled, and the strongest K = 96 of those over 1e−8 of them all played, their share theirs and the rest's
    const pow = heard.map((l, i) => (2 * 6 * Math.exp(-0.4 / 20) * share[i] * Math.exp(-(Math.max(l.w / note, 0.5) - 1) * (0.4 / 20))) / W), all = pow.reduce((a, b) => a + b, 0);
    const kept = pow.filter((x) => x > 1e-8 * all).sort((a, b) => b - a).slice(0, 96).reduce((a, b) => a + b, 0);
    for (const l of want.lines.slice(0, 8)) {
      const i = heard.findIndex((h) => Math.abs((f * h.w) / note - l.f) < 1e-6 * l.f);
      const byHand = Math.sqrt(pow[i] * (all / kept));
      near(l.amp, byHand, 1e-6, `${JSON.stringify(o)}: the model's line at ${(l.f / f).toFixed(3)} × by hand`);
    }
    if (o.dense) continue; // (a heavy vertex operator on a hot ring at R² = 169/100: its lines a few Hz apart, none to read alone)
    const clear = want.lines.filter((l) => l.f > 30 && want.lines.every((m) => m === l || Math.abs(m.f - l.f) > 20)).sort((a, b) => b.amp - a.amp).slice(0, 5);
    assert.ok(clear.length >= Math.min(3, want.lines.length), `${JSON.stringify(o)}: ${clear.length} lines`);
    for (const l of clear) {
      const got = phasor(x, l.f, 0.1, 0.7).amp / OUT;
      assert.ok(Math.abs(20 * Math.log10(got / l.amp)) < 0.5, `${JSON.stringify(o)}: the line at ${(l.f / f).toFixed(3)} × the note: ${got.toFixed(4)} vs ${l.amp.toFixed(4)}`);
    }
  }
});
test('a Primary strike plays the operator the controls name (the engine\'s frames): a vertex operator (m, n), on the orbifold its cosine, (−m, −n) the same; a twist field; the index-th of a theory\'s list, the last past its end. The identity (m = n = 0) strikes T + T̄, its family\'s first; on the orbifold the lightest operator is σ at any radius; a ringing key follows the operator the controls name, struck again or not: one ring, of the new operator', () => {
  const bL = new Float32Array(BL), bR = new Float32Array(BL);
  const rings = (o, after = [], again = true) => {
    const e = new Engine(FS);
    let got = null;
    e.post = (msg) => { if (msg.type === 'frame' && msg.rings.length) got = msg.rings; };
    try {
      e.setParams(P({ probe: 'primary', ...o })); e.noteOn(57, 0.7);
      for (let b = 0; b < 4; b++) e.process(bL, bR, BL);
      for (const [id, v] of after) { e.setParams(P({ probe: 'primary', ...o, [id]: v })); }
      if (after.length && again) e.noteOn(57, 0.7);
      got = null;
      for (let b = 0; b < 40 && !got; b++) e.process(bL, bR, BL);
    } finally { e.destroy?.(); }
    return got;
  };
  const op = (o) => { const r = rings(o)[0], { pair, ...q } = r.primary; assert.equal(pair, false, 'a primary alone'); return { probe: r.probe, ...q }; };
  assert.deepEqual(op({ momentum: 2, winding: -1 }), { probe: 'primary', m: 2, n: -1, sector: 0, index: 1 }, 'circle');
  assert.deepEqual(op({ theory: 'orbifold', momentum: -1, winding: 2 }), { probe: 'primary', m: 1, n: -2, sector: 0, index: 1 }, 'orbifold: (−m, −n) is (m, n)');
  assert.deepEqual(op({ theory: 'orbifold', twist: 'tau' }), { probe: 'primary', m: 0, n: 0, sector: 2, index: 1 }, 'orbifold: τ');
  assert.deepEqual(op({ ...controlsOf('D5'), primary: 7 }), { probe: 'primary', m: 0, n: 0, sector: 0, index: 7 }, 'Potts: the seventh');
  assert.deepEqual(op({ ...controlsOf('A3'), primary: 30 }), { probe: 'primary', m: 0, n: 0, sector: 0, index: 2 }, 'Ising: its last');
  assert.equal(op({ momentum: 0, winding: 0 }).probe, 'energy', 'the identity: T + T̄');
  const id = mono(P({ probe: 'primary', momentum: 0 }), [[0, 'on', 57, 0.8]], 0.3), energy = mono(P({ probe: 'energy' }), [[0, 'on', 57, 0.8]], 0.3);
  assert.ok(id.every((v, i) => v === energy[i]), 'the identity: as T + T̄, sample for sample');
  for (const radius of [1.3, 2.6]) assert.deepEqual(op({ probe: 'lightest', theory: 'orbifold', radius }), { probe: 'primary', m: 0, n: 0, sector: 1, index: 1 }, `the orbifold's lightest at ${radius}: σ`);
  const moved = rings({}, [['winding', 1]]), held = rings({}, [['winding', 1]], false), same = rings({}, [['radius', 1.618034]]);
  assert.equal(same.length, 1, 'struck again unchanged: one ring');
  assert.deepEqual(moved.map((r) => [r.primary.m, r.primary.n]), [[1, 1]], 'struck again after the winding changed: one ring, made over into the new operator');
  assert.deepEqual(held.map((r) => [r.primary.m, r.primary.n]), [[1, 1]], 'the winding changed as it rings: one ring, made over into the new operator');
});
test('the Primary controls name the operator the engine plays: the Momentum and Winding readouts give the engine\'s h and h̄ at the ring\'s radius, the Primary readout the engine\'s list, as fractions, held to its last', () => {
  const ctl = (id) => GROUPS.flatMap((g) => g.params).find((x) => x.id === id);
  for (const [R, m, n] of [[1.3, 2, 1], [2.5, -1, 3], [1, 1, 1]]) {
    const p = P({ probe: 'primary', radius: R, momentum: m, winding: n }), f = M.primary('circle', radiusOf(p), { m, n }), v = vertexField(p);
    near(v.h, f.h, 1e-12, `(${m}, ${n}) at ${R}: h`); near(v.hb + 1e-300, f.hb + 1e-300, 1e-12, `(${m}, ${n}) at ${R}: h̄`);
    assert.equal(ctl('momentum').fmt(m, p), `m = ${m}: h = ${f.h.toFixed(3)}`);
    assert.equal(ctl('winding').fmt(n, p), `n = ${n}: h̄ = ${f.hb.toFixed(3)}`);
  }
  primaryList.of = (t) => M.primaries(t);
  try {
    const potts = P({ probe: 'primary', ...controlsOf('D5') }), ising = P({ probe: 'primary', ...controlsOf('A3') });
    assert.equal(ctl('primary').fmt(4, potts), '№ 4: h = 7/5, h̄ = 2/5');
    assert.equal(ctl('primary').fmt(7, potts), '№ 7: h = 3, h̄ = 0');
    assert.equal(ctl('primary').fmt(30, ising), '№ 2: h = h̄ = 1/2');
    assert.equal(ctl('primary').fmt(1, P({ probe: 'primary', ...controlsOf('A30') })), `№ 1: h = h̄ = ${M.primaries('A30')[0].h.toFixed(4)}`);
  } finally { primaryList.of = null; }
});
test('a probe\'s strike: its sound\'s power is OUT² × the energy it leaves; then every line loses its power at a rate in proportion to its frequency, e^(−(f/f_note) t/τ), so the overtones die first (within 0.3 dB, 3 %)', () => {
  const f = keyFreq(45);
  for (const vel of [0.5, 1]) {
    const x = mono(P({ probe: 'energy', cooling: 20, pickupR: 0 }), [[0, 'on', 45, vel]], 0.3), eps = 6 * vel * vel;
    const want = OUT * OUT * probeOf({ probe: 'energy' }, eps * Math.exp(-0.15 / 20), 0.15 / 20, f).total;
    assert.ok(Math.abs(dB(power(x, 0.05, 0.25) / want)) < 0.3, `velocity ${vel}: ${dB(power(x, 0.05, 0.25) / want).toFixed(2)} dB`);
    near(probeOf({ probe: 'energy' }, eps, 0, f).total, eps, 1e-9, 'all the strike\'s energy, at the strike');
  }
  const y = mono(P({ probe: 'energy', cooling: 1, pickupR: 0, pulse: 0.03 }), [[0, 'on', 45, 1]], 1.2);
  for (const k of [2, 3, 4, 5]) {
    const a = phasor(y, k * f, 0.1, 0.4).amp, b = phasor(y, k * f, 0.7, 1).amp, rate = (-2 * Math.log(b / a)) / 0.6;
    near(rate, k, 0.03, `the line at ${k} × the note`);
  }
});
test('a probe\'s Press keeps striking a held key: its sound holds at the heater\'s energy × p²', () => {
  const x = mono(P({ probe: 'modulus', cooling: 1, press: 6, pickupR: 0 }), [[0, 'on', 57, 0.3], [at(0.3), 'pressure', 1, 57]], 2.5);
  const a = power(x, 1.5, 2), b = power(x, 2, 2.5);
  assert.ok(Math.abs(dB(b / a)) < 0.2, `held: ${dB(b / a).toFixed(2)} dB in 0.5 s`);
  assert.ok(Math.abs(dB(a / (OUT * OUT * 6))) < 1.5, `at ${dB(a / (OUT * OUT * 6)).toFixed(2)} dB from 6 quanta`);
});
test('an operator\'s strike on a ringing key adds its energy to what the ring\'s lines still hold: struck softly after a hard strike, held or let go, a key is never quieter than that soft strike alone, and sounds the two together (T + T̄ at the shortest Probe time and at its default, the three-state Potts model\'s W current, a vertex operator on a warm ring; within 1 dB)', () => {
  // (the overtones lose their energy faster than the note: a ring whose overtones have gone holds far less than its
  // note's share would say, and a soft strike weighed against that share took the old ring's age, and was barely heard)
  const cases = [
    [{ probe: 'energy', pulse: 0.01 }, 43], [{ probe: 'energy' }, 43], [{ probe: 'energy', ringTemp: 1.5, pulse: 0.01 }, 57],
    [{ ...PRESETS.find((p) => /W current/.test(p.name)).p, pulse: 0.01 }, 55], [{ probe: 'primary', radius: 1, momentum: 1, winding: 1, ringTemp: 1, pulse: 0.02 }, 50],
  ];
  for (const [o, key] of cases) {
    const p = P({ cooling: 1.5, damper: 0.15, pickupR: 0, ...o });
    for (const [up, again] of [[null, 1], [0.5, 0.8], [null, 3]]) { // held 1 or 3 s, or let go after 0.5 s and struck again 0.3 s later
      const t = at(again), ev = [[0, 'on', key, 1], ...(up ? [[at(up), 'off', key]] : [])];
      const old = mono(p, ev, again + 0.2), both = mono(p, [...ev, [t, 'on', key, 0.3]], again + 0.2), soft = mono(p, [[0, 'on', key, 0.3]], 0.2);
      const a = t + 0.02, b = t + 0.12, alone = power(soft, 0.02, 0.12), sum = power(old, a, b) + alone;
      const what = `${JSON.stringify(o)} on key ${key}, ${up ? `let go at ${up} s and` : 'held,'} struck again softly at ${again} s`;
      assert.ok(power(both, a, b) >= 0.9 * alone, `${what}: ${dB(power(both, a, b) / alone).toFixed(1)} dB from the soft strike alone`);
      assert.ok(Math.abs(dB(power(both, a, b) / sum)) < 1, `${what}: ${dB(power(both, a, b) / sum).toFixed(2)} dB from the two rings' power added`);
    }
  }
});
test('a probe\'s Press goes by what the ring\'s lines hold: pressed after a hard strike\'s overtones have gone, the ring comes up to the heater\'s energy in 0.1 s, as a cold one does, rather than once its note has cooled to it', () => {
  const p = P({ probe: 'energy', pulse: 0.01, cooling: 1.5, press: 6, pickupR: 0 }), t = at(1);
  const x = mono(p, [[0, 'on', 43, 1], [t, 'pressure', 0.75, 43]], 2); // a ¾ press: 1.5 quanta, under what the strike's note still holds
  for (const s of [t + 0.3, t + 0.7]) assert.ok(Math.abs(dB(power(x, s, s + 0.2) / (OUT * OUT * 1.5))) < 0.5, `${(s - t).toFixed(1)} s after the press: ${dB(power(x, s, s + 0.2) / (OUT * OUT * 1.5)).toFixed(2)} dB from 1.5 quanta`);
});
// Whether x's sound stays within 2 dB of the range plain's (the ring left alone) keeps from a to b s, in windows 10 ms
// long every 2.5 ms, each over the mean power before a (a ring's lines beat, and a window holds a period or two of the
// lowest): its lowest and highest, in dB over plain's
const swing = (x, plain, a, b) => {
  const env = (y) => { const ref = power(y, a - 0.1, a), out = []; for (let s = a; s + 0.01 <= b; s += 0.0025) out.push(dB(power(y, s, s + 0.01) / ref)); return out; };
  const e = env(x), q = env(plain);
  return [Math.min(...e) - Math.min(...q), Math.max(...e) - Math.max(...q)];
};
test('a ringing ring follows the controls: the Family, a minimal model\'s m, the Shape or the Probe changed as it rings makes it over into the ring a strike would make now, holding the energy it held, and with no hit: its sound\'s power, OUT² × that energy, never more than 2 dB over or under it through the change (10 ms windows), its old lines gone (60 dB down) within 30 ms; heated, line for line as loud as a ring of the new kind struck alike, within 0.2 dB', () => {
  const f = keyFreq(57), t = at(0.3), osc = f * 1.618034 ** 4; // (the golden ring's unit of winding, R⁴ × the note: no line of the new rings near it)
  for (const [what, base, id, value] of [['the Family', {}, 'theory', 'isolated'], ['m', controlsOf('A3'), 'm', 4], ['the Shape', {}, 'shape', 'strip'], ['the Probe', {}, 'probe', 'energy']]) {
    const p = P({ cooling: 20, ...base }), x = mono(p, [[0, 'on', 57, 0.7], [t, 'param', id, value]], 0.8), plain = mono(p, [[0, 'on', 57, 0.7]], 0.8);
    const [lo, hi] = swing(x, plain, t - 0.02, t + 0.05);
    assert.ok(lo > -2 && hi < 2, `${what}: through the change ${lo.toFixed(2)} to ${hi.toFixed(2)} dB beyond the ring left alone`);
    assert.ok(Math.abs(dB(power(x, t + 0.03, t + 0.13) / power(x, t - 0.1, t))) < 0.3, `${what}: the power after the change ${dB(power(x, t + 0.03, t + 0.13) / power(x, t - 0.1, t)).toFixed(2)} dB from before`);
    if (id === 'theory' || id === 'probe') { // (heard over 0.3 s from 30 ms on, apart from the new ring's lines near it)
      const was = phasor(x, osc, t - 0.3, t).amp, now = phasor(x, osc, t + 0.03, t + 0.33).amp;
      assert.ok(now < 1e-3 * was, `${what}: the old ring's line, ${dB((now / was) ** 2).toFixed(1)} dB`);
    }
    if (id === 'probe') continue;
    // heated, its energy shared out again: as the new ring holding it (a heated ring's lines are its energy's alone)
    const fresh = mono(P({ cooling: 20, ...base, [id]: value }), [[0, 'on', 57, 0.7]], 0.8);
    assert.ok(Math.abs(dB(power(x, 0.5, 0.8) / power(fresh, 0.5, 0.8))) < 0.2, `${what}: ${dB(power(x, 0.5, 0.8) / power(fresh, 0.5, 0.8)).toFixed(2)} dB from the new ring struck alike`);
    for (const k of [1, 2, 3]) {
      const a = phasor(x, k * f, 0.5, 0.8).amp, b = phasor(fresh, k * f, 0.5, 0.8).amp;
      if (b > 0.05 * Math.sqrt(power(fresh, 0.5, 0.8))) assert.ok(Math.abs(dB((a / b) ** 2)) < 0.2, `${what}: the line at ${k} × the note ${dB((a / b) ** 2).toFixed(2)} dB from the new ring's`);
    }
  }
  // the probe: from heat to T + T̄, its lines as T + T̄ struck then would leave them (fresh), holding what the heat held
  // (T + T̄'s lines are the note's harmonics from the second: on a cold ring L₋₁ has no line, ⟨h⟩ being 0)
  const x = mono(P({ cooling: 20 }), [[0, 'on', 57, 0.7], [t, 'param', 'probe', 'energy']], 0.8), fresh = mono(P({ cooling: 20, probe: 'energy' }), [[t, 'on', 57, 0.7]], 0.8);
  for (const k of [3, 4, 5]) near(phasor(x, k * f, t + 0.1, t + 0.4).amp / phasor(x, 2 * f, t + 0.1, t + 0.4).amp, phasor(fresh, k * f, t + 0.1, t + 0.4).amp / phasor(fresh, 2 * f, t + 0.1, t + 0.4).amp, 0.02, `heat to T + T̄: line ${k} over line 2, against T + T̄ struck then`);
});
test('Probe time is followed as an operator\'s ring rings, gliding as the radius does: its lines as the new pulse would have left them, as far cooled (line for line within 2 %, against a ring struck with it), holding what they held (each period\'s power within 1 dB of the last through the change: no hit)', () => {
  const f = keyFreq(45), t = at(0.3);
  for (const [from, to] of [[0.01, 0.2], [0.2, 0.02]]) {
    const x = mono(P({ probe: 'energy', pulse: from, cooling: 3 }), [[0, 'on', 45, 0.8], [t, 'param', 'pulse', to]], 1.5), fresh = mono(P({ probe: 'energy', pulse: to, cooling: 3 }), [[0, 'on', 45, 0.8]], 1.5);
    // (T + T̄'s lines the note's harmonics from the second: a cold ring's L₋₁ has none)
    for (const k of [3, 4, 5]) {
      const want = phasor(fresh, k * f, 1.1, 1.5).amp / phasor(fresh, 2 * f, 1.1, 1.5).amp;
      if (want > 1e-3) near(phasor(x, k * f, 1.1, 1.5).amp / phasor(x, 2 * f, 1.1, 1.5).amp, want, 0.02, `${from} to ${to}: line ${k} over line 2`);
    }
    // (over one of the note's periods, the power is its lines')
    for (let s = t - 2 / f; s < t + 0.3; s += 1 / f) {
      const step = dB(power(x, s, s + 1 / f) / power(x, s - 1 / f, s));
      assert.ok(Math.abs(step) < 1, `${from} to ${to}: ${step.toFixed(2)} dB from one period to the next, ${((s - t) * 1000).toFixed(0)} ms after the change`);
    }
  }
});
test('a key let go (under its damper) as the theory changes is made over at once, and struck again the strike adds to what it holds: as loud as a ring of the new theory all along (within 0.2 dB), the old ring\'s lines gone', () => {
  const f = keyFreq(57), osc = f * 1.618034 ** 4;
  const events = [[0, 'on', 57, 0.7], [at(0.3), 'off', 57], [at(0.35), 'param', 'theory', 'isolated'], [at(0.4), 'on', 57, 0.7]];
  const x = mono(P({ cooling: 20 }), events, 2.5), along = mono(P({ cooling: 20, theory: 'isolated' }), events.filter((e) => e[1] !== 'param'), 2.5);
  assert.ok(phasor(x, osc, 0.4, 0.6).amp < 1e-3 * phasor(x, osc, 0.05, 0.25).amp, `the old ring's line ${dB((phasor(x, osc, 0.4, 0.6).amp / phasor(x, osc, 0.05, 0.25).amp) ** 2).toFixed(1)} dB`);
  assert.ok(Math.abs(dB(power(x, 2, 2.5) / power(along, 2, 2.5))) < 0.2, `${dB(power(x, 2, 2.5) / power(along, 2, 2.5)).toFixed(2)} dB from the new theory all along`);
  // the same theory and probe: the strike adds to the ring still ringing
  const again = mono(P({ cooling: 20 }), [[0, 'on', 57, 0.7], [at(0.3), 'off', 57], [at(0.4), 'on', 57, 0.7]], 2.5);
  assert.ok(phasor(again, osc, 2, 2.5).amp > 0.1 * phasor(again, osc, 0.05, 0.25).amp, 'restruck: the golden ring rings on');
});
test('the pickups and a probe: a struck ring rings as a drum, T + T̄\'s line k reaching a pickup θ round as its two movers\' halves turned opposite ways, A e^(ikθ) + B e^(−ikθ) over A + B (A = W coth(β_L k/2), B = W̄ coth(β_R k/2): the Virasoro algebra and detailed balance), as loud and as turned in the sound', () => {
  const f = keyFreq(45);
  for (const omega of [0.5, -0.5]) {
    const o = { probe: 'energy', ringTemp: 1, rotation: omega, pickupR: 20, cooling: 20 };
    const [L, Rt] = play(P(o), [[0, 'on', 45, 1]], 0.7);
    const beta = 1 / (1 * (1 - Math.abs(omega))), e = M.ensemble('circle', DEFAULTS.radius, beta, omega), th = 20 * DEG;
    for (const k of [1, 2, 3]) {
      const vir = (k ** 3 - k) / 12, W = 2 * k * e.h + vir, Wb = 2 * k * e.hb + vir, A = W / Math.tanh((beta * (1 - omega) * k) / 2), B = Wb / Math.tanh((beta * (1 + omega) * k) / 2);
      const re = (A + B) * Math.cos(k * th) / (A + B), im = (A - B) * Math.sin(k * th) / (A + B);
      const a = phasor(L, k * f, 0.1, 0.7), b = phasor(Rt, k * f, 0.1, 0.7), psi = wrap(b.phase - a.phase);
      near(b.amp / a.amp, Math.hypot(re, im), 0.01, `Ω ${omega}, line ${k}: the right over the left`);
      assert.ok(Math.abs(wrap(psi - Math.atan2(im, re))) < 0.5 * DEG, `Ω ${omega}, line ${k}: turned ${(psi / DEG).toFixed(2)}° vs ${(Math.atan2(im, re) / DEG).toFixed(2)}°`);
    }
  }
  // cold, the two halves alike: a pickup 90° round sits on every odd line's node, and hears the even ones whole (±1)
  const cold = probeOf(P({ probe: 'energy', pickupR: 90 }), 6, 0, f).lines;
  for (const l of cold) {
    const k = Math.round(l.f / f), want = k % 2 ? 0 : k % 4 ? -1 : 1;
    assert.ok(Math.abs(l.gr[0] - want) < 1e-6 && Math.abs(l.gr[1]) < 1e-6 && l.gl[0] === 1 && l.gl[1] === 0, `line ${k}: ${l.gr} at 90°, ${l.gl} at the strike`);
  }
  // and the left pickup the other way round: the right's conjugate at the same angle
  const both = probeOf(P({ probe: 'energy', ringTemp: 1, rotation: 0.5, pickupL: 35, pickupR: 35 }), 6, 0, f).lines;
  for (const l of both) assert.ok(Math.abs(l.gl[0] - l.gr[0]) < 1e-12 && Math.abs(l.gl[1] + l.gr[1]) < 1e-12, `at ${(l.f / f).toFixed(2)}: the left ${l.gl}, the right ${l.gr}`);
});
test('Left operator and Right operator: at the strike T − T̄ and T hear (A − B)/(A + B) and √2 A/(A + B) of each line of T + T̄ (A = W coth(β_L k/2), B = W̄ coth(β_R k/2), W = 2k⟨h⟩ + c(k³ − k)/12 from the partition function), on the circle turning either way and the Ising and tricritical Ising models; T − T̄ is silent on a ring that does not turn', () => {
  const f = keyFreq(45);
  let worst = 0;
  for (const [o, c] of [[{ radius: 1.618034, rotation: 0.4, ringTemp: 0.5 }, 1], [{ radius: 2.5, rotation: -0.6, ringTemp: 1 }, 1], [{ ...controlsOf('A3'), rotation: 0.3, ringTemp: 0.6 }, 0.5], [{ ...controlsOf('A4'), rotation: 0.3, ringTemp: 0.6 }, 0.7]]) {
    const p = P({ probe: 'energy', pickupR: 0, earL: 'tmt', earR: 't', ...o }), t = theoryId(p), beta = 1 / (p.ringTemp * (1 - Math.abs(p.rotation)));
    const e = M.ensemble(t, p.radius, beta, p.rotation);
    for (const l of probeOf(p, 6, 0, f).lines.slice(0, 8)) {
      const k = Math.round(l.f / f), vir = (c * (k ** 3 - k)) / 12;
      const A = (2 * k * e.h + vir) / Math.tanh((beta * (1 - p.rotation) * k) / 2), B = (2 * k * e.hb + vir) / Math.tanh((beta * (1 + p.rotation) * k) / 2);
      worst = Math.max(worst, Math.abs(l.gl[0] - (A - B) / (A + B)), Math.abs(l.gr[0] - (Math.SQRT2 * A) / (A + B)), Math.abs(l.gl[1]), Math.abs(l.gr[1]));
    }
  }
  assert.ok(worst < 1e-5, `worst ${worst.toExponential(1)}`);
  const still = probeOf(P({ probe: 'energy', ...controlsOf('A4'), ringTemp: 0.6, pickupR: 0, earL: 'tmt' }), 6, 0, f).lines;
  assert.ok(still.every((l) => Math.hypot(...l.gl) < 1e-6), 'T − T̄ at the strike of a ring at rest: silent');
});
test('Left operator and Right operator on the circle: the modulus ∂X∂̄X hears a line of T + T̄ at level k by 2k⟨p_L p_R⟩/(W + W̄), ⟨p_L p_R⟩ = (1/2β) ∂ ln Z/∂ ln R from the partition function; silent at R = 1, cold without a Flux, and the currents without one; with a Flux, cold, it hears all of the line at k = 1 and ∂X its lines rising as k', () => {
  const f = keyFreq(45);
  let worst = 0;
  for (const R of [1.3, 2, 3]) for (const kT of [0.3, 1]) {
    const p = P({ probe: 'energy', radius: R, ringTemp: kT, rotation: 0, pickupR: 0, earL: 'mod' }), beta = 1 / kT, e = M.ensemble('circle', R, beta);
    const d = 1e-5, lz = (r) => Math.log(M.ensemble('circle', r, beta).Z), plpr = (lz(R * Math.exp(d)) - lz(R * Math.exp(-d))) / (2 * d) / (2 * beta);
    for (const l of probeOf(p, 6, 0, f).lines.slice(0, 6)) {
      const k = Math.round(l.f / f), vir = (k ** 3 - k) / 12, W = 2 * k * e.h + vir, Wb = 2 * k * e.hb + vir;
      worst = Math.max(worst, Math.abs(l.gl[0] / l.gr[0] - (2 * k * plpr) / (W + Wb)));
    }
  }
  assert.ok(worst < 1e-4, `worst ${worst.toExponential(1)}`);
  const silent = (o, ear) => probeOf(P({ probe: 'energy', pickupR: 0, earL: ear, ...o }), 6, 0, f).lines.every((l) => Math.hypot(...l.gl) < 1e-9);
  assert.ok(silent({ radius: 1, ringTemp: 1 }, 'mod') && silent({ radius: 2 }, 'mod'), 'the modulus: silent at R = 1, and on a cold ring');
  assert.ok(silent({ radius: 2, ringTemp: 1, rotation: 0.5 }, 'j') && silent({ radius: 2, ringTemp: 1 }, 'jb'), 'the currents: silent without a Flux');
  const fl = probeOf(P({ probe: 'energy', radius: 2, flux: 0.3, pickupR: 0, earL: 'mod', earR: 'j' }), 6, 0, f).lines;
  const S = M.probeSpectrum({ probe: 'energy', R: 2, flux: 0.3, D: 8 }).lines, Pk = (l) => { const s = S.find((x) => x.key === l.key); return s.pa + s.pe; };
  assert.ok(Math.abs(fl[0].f / f - 1) < 1e-9 && Math.abs(fl[0].gl[0] - 1) < 1e-6, `with a Flux, cold: the modulus hears all of T's line at k = 1 (p_L p_R = 2h = W): ${fl[0].gl[0]}`);
  fl.slice(0, 4).forEach((l, i) => near((l.gr[0] * Pk(l)) / (fl[0].gr[0] * Pk(fl[0])), i + 1, 1e-6, `∂X with a Flux, cold: k p_L at level ${i + 1}`));
});
test('Left operator and Right operator on the Ising model: ε hears a line of T + T̄ at level k by √c k⟨ε⟩/(W + W̄), ⟨ε⟩ through the σ states, against the Virasoro algebra to level 1 (⟨ε⟩Z = ½(qq̄)^(1/24)(1 − q − q̄ + …), C_σεσ = ½) and, warm to hot, the free fermion\'s ⟨ε⟩ = η(q)η(q̄)/2Z to all orders; silent cold, fading again hot', () => {
  const f = keyFreq(45), I = (o) => P({ probe: 'energy', ...controlsOf('A3'), pickupR: 0, earL: 'eps', ...o });
  const prod = (q, fn) => { let p = 1; for (let n = 1; n < 400; n++) p *= fn(n); return p; };
  const chars = (q) => { const a = prod(q, (n) => 1 + q ** (n - 0.5)), b = prod(q, (n) => 1 - q ** (n - 0.5)), c = prod(q, (n) => 1 + q ** n), u = q ** (-1 / 48);
    return [(u * (a + b)) / 2, (u * (a - b)) / 2, q ** (1 / 16 - 1 / 48) * c]; };
  const epsOf = (o) => { // ⟨ε⟩ from the ear's line at k = 2 over T + T̄'s: k ⟨ε⟩ √c (C_L + C_R)/2 over A + B, C = coth(βk/2) a side
    const p = I(o), beta = 1 / (p.ringTemp * (1 - Math.abs(p.rotation))), e = M.ensemble('A3', 1, beta, p.rotation), k = 2;
    const l = probeOf(p, 6, 0, f).lines.find((x) => Math.abs(x.f / f - k) < 1e-9), vir = (0.5 * (k ** 3 - k)) / 12;
    const cl = 1 / Math.tanh((beta * (1 - p.rotation) * k) / 2), cr = 1 / Math.tanh((beta * (1 + p.rotation) * k) / 2);
    return ((l.gl[0] / l.gr[0]) * ((2 * k * e.h + vir) * cl + (2 * k * e.hb + vir) * cr)) / (Math.sqrt(0.5) * k * 0.5 * (cl + cr));
  };
  for (const [beta, om] of [[10, 0], [10, 0.2]]) {
    const ql = Math.exp(-beta * (1 - om)), qr = Math.exp(-beta * (1 + om)), cl = chars(ql), cr = chars(qr), Z = cl[0] * cr[0] + cl[1] * cr[1] + cl[2] * cr[2];
    near(epsOf({ ringTemp: 1 / (beta * (1 - om)), rotation: om }), (0.5 * (ql * qr) ** (1 / 24) * (1 - ql - qr)) / Z, 1e-5, `⟨ε⟩ at β ${beta}, Ω ${om}`);
  }
  const eta = (q) => q ** (1 / 24) * prod(q, (n) => 1 - q ** n);
  for (const [beta, om] of [[0.6, 0], [1, 0.3], [2, 0], [4, 0.2]]) {
    const ql = Math.exp(-beta * (1 - om)), qr = Math.exp(-beta * (1 + om)), cl = chars(ql), cr = chars(qr), Z = cl[0] * cr[0] + cl[1] * cr[1] + cl[2] * cr[2];
    near(epsOf({ ringTemp: 1 / (beta * (1 - om)), rotation: om }), (0.5 * eta(ql) * eta(qr)) / Z, 1e-6, `⟨ε⟩ at β ${beta}, Ω ${om}`);
  }
  const cold = probeOf(I({}), 6, 0, f).lines, warm = epsOf({ ringTemp: 0.5 }), hot = epsOf({ ringTemp: 1 / 0.3 });
  assert.ok(cold.every((l) => Math.hypot(...l.gl) === 0) && warm > 0.01 && hot < 1e-4 * warm, `cold silent, ⟨ε⟩ ${warm.toFixed(4)} at β = 2, ${hot.toExponential(1)} at β = 0.3`);
});
test('Left operator and Right operator: the list names an operator that hears nothing of the strike with the settings, and why (ε on a cold ring and on a hot one; the modulus on a cold ring without a Flux, and at R = 1; the currents without a Flux, and at half a quantum; T − T̄ at rest at the strike point and opposite it), and the sound agrees: that pickup under a ten-thousandth of the other\'s, T + T̄ at the strike, and above it where none is named', () => {
  earLines.of = (o) => M.probeLines(o);
  try {
    const all = GROUPS.flatMap((g) => g.params), list = { L: all.find((q) => q.id === 'earL'), R: all.find((q) => q.id === 'earR') }, A3 = ISING_AT;
    for (const [o, ear, side, why] of [
      [A3, 'eps', 'R', 'on a cold ring'], [{ ...A3, ringTemp: 2 }, 'eps', 'L', 'on a ring this hot'], [{ ...A3, ringTemp: 0.2 }, 'eps', 'R', null], [{ ...A3, ringTemp: 1, rotation: 0.3 }, 'eps', 'L', null],
      [{ radius: 2 }, 'mod', 'L', 'on a cold ring without a Flux'], [{ radius: 1, ringTemp: 1 }, 'mod', 'R', 'at R = 1'], [{ radius: 2, ringTemp: 1 }, 'mod', 'L', null], [{ radius: 2, flux: 0.3 }, 'mod', 'R', null],
      [{ radius: 2, ringTemp: 1, rotation: 0.5 }, 'j', 'L', 'without a Flux'], [{ radius: 2, flux: 0.5 }, 'jb', 'R', 'at half a flux quantum'], [{ radius: 2, flux: 0.3 }, 'j', 'L', null],
      [{ ringTemp: 1, pickupL: 0 }, 'tmt', 'L', 'at the strike point'], [{ ...controlsOf('A4'), ringTemp: 1, pickupR: 180 }, 'tmt', 'R', 'opposite the strike point'], [{ ringTemp: 1, rotation: 0.4 }, 'tmt', 'L', null], [{ ringTemp: 1, pickupR: 30 }, 'tmt', 'R', null]]) {
      const other = side === 'L' ? 'R' : 'L', p = P({ probe: 'energy', cooling: 20, ...o, [`ear${side}`]: ear, [`ear${other}`]: 'same', [`pickup${other}`]: 0 });
      const what = `${ear} on the ${side} with ${JSON.stringify(o)}`, symbol = list[side].options.find(([k]) => k === ear)[1].split(', ')[0];
      assert.equal(list[side].optionName(ear, p), why && `${symbol}: silent ${why}`, what);
      const [L, R] = play(p, [[0, 'on', 45, 1]], 0.4), [x, ref] = side === 'L' ? [L, R] : [R, L], r = Math.sqrt(power(x, 0, 0.4) / power(ref, 0, 0.4));
      assert.ok(why ? r < 1e-4 : r > 1e-4, `${what}: ${r.toExponential(1)} of T + T̄`);
      for (const k of ['same', 't', 'tb']) assert.equal(list[side].optionName(k, p), null, `${k}: never silent`);
    }
    assert.equal(list.L.optionName('eps', P({ probe: 'primary', ...A3 })), null, 'a primary strikes: no operator of the pickups\' own');
  } finally { earLines.of = null; }
});
test('Left reads and Right reads: each pickup the struck operator differentiated where it reads it, ∂ₜ by iw, ∂_θ by its states\' spins: at the strike a spinless operator\'s ∂_θO is silent, ∂ₜO weighs line k by ik, and the spinning vertex operator m = n = 1 at R = 1.618 is heard on its note by ∂O h/h̄ = 5 times louder than by ∂̄O', () => {
  const f = keyFreq(45);
  const dt = probeOf(P({ probe: 'energy', pickupR: 0, readR: 'dt' }), 6, 0, f).lines;
  for (const l of dt) { const k = l.f / f; near(l.gr[1] / l.gl[0], k, 1e-6, `∂ₜ at ${k.toFixed(2)}`); assert.ok(Math.abs(l.gr[0]) < 1e-9 * Math.abs(l.gr[1])); }
  const sc = probeOf(P({ probe: 'lightest', radius: 1.618034, pickupR: 0, readR: 'dth' }), 6, 0, f).lines;
  assert.ok(sc.length > 0 && sc.every((l) => Math.hypot(...l.gr) < 1e-6 * Math.hypot(...l.gl)), 'a spinless operator\'s ∂_θO at the strike: silent');
  const v = probeOf(P({ probe: 'primary', radius: 1.618034, momentum: 1, winding: 1, pickupR: 0, readL: 'd', readR: 'db' }), 6, 0, f).lines[0];
  near(Math.hypot(...v.gl) / Math.hypot(...v.gr), 5, 1e-4, 'the note\'s line: ∂O over ∂̄O');
});
test('the pickups on a heated ring: its states ring each at a phase of their own, so only how far apart the pickups are matters (Left 15° and Right 25° sound as Right 40°); both at 0°, mono', () => {
  const [L0, R0] = play(P({ pickupR: 0, rotation: 0.4 }), [[0, 'on', 45, 1]], 0.3);
  assert.ok(L0.every((x, i) => x === R0[i]), 'mono at 0° and 0°');
  const [a, b] = play(P({ pickupL: 15, pickupR: 25, rotation: 0.4, cooling: 20 }), [[0, 'on', 45, 1]], 0.4), [c, d] = play(P({ pickupR: 40, rotation: 0.4, cooling: 20 }), [[0, 'on', 45, 1]], 0.4);
  let worst = 0;
  for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - c[i]), Math.abs(b[i] - d[i]));
  assert.ok(worst < 1e-6, `worst ${worst.toExponential(1)}`);
});
test('Pickups on Mirrored: the right pickup is the left\'s mirror image, at its angle the other way round, reading ∂̄O for ∂O, T̄ for T, ∂̄X for ∂X and −∂_θO, −(T − T̄): where the strike and the ring are their own mirror images (T + T̄ at the strike, warm, on a ring that does not turn, under a flux or not) the two hear every line alike (to 1e-9), and on a turning ring the right at Ω hears what the left hears at −Ω (parity turns it the other way)', () => {
  const f = keyFreq(45);
  const linesOf = (o) => {
    const p = P(o), pk = pickupsOf(p, p.probe, theoryId(p));
    return M.probeLines({ probe: p.probe, theory: theoryId(p), R: radiusOf(p), kT: p.ringTemp, omega: p.rotation, f, eps: 6, pulse: p.pulse, flux: p.flux,
      theta: pk.atR * DEG, thetaL: pk.atL * DEG, readL: pk.readL, readR: pk.readR, earL: pk.earL, earR: pk.earR, flipR: pk.flipR }).lines;
  };
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const cases = [];
  for (const readL of ['o', 'dt', 'dth', 'd', 'db']) for (const earL of ['same', 'tmt', 't', 'tb']) cases.push({ readL, earL });
  for (const earL of ['mod', 'j', 'jb']) for (const readL of ['o', 'dth', 'd']) cases.push({ readL, earL, radius: 0.8, flux: 0.3, ringTemp: 0.2 }); // (the currents fade fast as the ring warms)
  for (const readL of ['o', 'd']) cases.push({ readL, earL: 'eps', theory: 'minimal', series: 'A', m: 3, ringTemp: 0.3 });
  let checked = 0;
  for (const c of cases) {
    const o = { probe: 'energy', pickupLink: 'mirrored', pickupL: 40, pickupR: 0, ringTemp: 0.6, ...c };
    const still = linesOf(o);
    let top = 0;
    for (const l of still) top = Math.max(top, Math.hypot(...l.gl));
    assert.ok(still.length > 3, `${JSON.stringify(c)}: lines`);
    if (!(top > 0)) { // (∂ of a right mover, ∂̄ of a left mover: nothing, either side)
      assert.ok(['d:tb', 'db:t', 'd:jb', 'db:j'].includes(`${c.readL}:${c.earL}`) && still.every((l) => Math.hypot(...l.gr) === 0), `${JSON.stringify(c)}: silent on both sides`);
      continue;
    }
    for (const l of still) assert.ok(gap(l.gl, l.gr) <= 1e-9 * top, `${JSON.stringify(c)}, line ${(l.f / f).toFixed(2)}: left [${l.gl}] and right [${l.gr}]`);
    if (c.earL === 'eps') continue; // (ε: the Ising ring's rotation is no different)
    const [ahead, back] = [linesOf({ ...o, rotation: 0.4 }), linesOf({ ...o, rotation: -0.4 })];
    const byKey = new Map(back.map((l) => [l.key, l]));
    let differ = 0;
    for (const l of ahead) {
      const m = byKey.get(l.key);
      if (!m) continue;
      near(l.amp, m.amp, 1e-9, `${JSON.stringify(c)}: line ${l.key} as loud either way`);
      assert.ok(gap(l.gr, m.gl) <= 1e-9 * top, `${JSON.stringify(c)}, line ${l.key}: right at Ω [${l.gr}], left at −Ω [${m.gl}]`);
      differ = Math.max(differ, gap(l.gl, l.gr));
      checked++;
    }
    if (c.readL !== 'o' || c.earL !== 'same') assert.ok(differ > 1e-6 * top, `${JSON.stringify(c)}: a turning ring tells the mirrored pickups apart`);
  }
  assert.ok(checked > 100);
});
test('Pickups: Duplicate gives the right pickup the left\'s angle, read and operator, Mirrored their mirror image (∂ ↔ ∂̄, T ↔ T̄, ∂X ↔ ∂̄X, ∂_θ and T − T̄ with the sign changed, twice none), Independent its own; the right\'s controls show only when Independent; duplicated on a still ring T + T̄ strikes, they hear it alike reading O, ∂ₜO or the modulus, turned by 2kθ from one to the other reading ∂O, T or ∂X, and with opposite signs reading ∂_θO or T − T̄; the engine plays them so: mirrored pickups on a ring T + T̄ strikes, still, sound alike, and duplicated ones as Independent with the right set to the left\'s, sample for sample', () => {
  const base = { probe: 'energy', pickupL: 50, readL: 'd', earL: 't', pickupR: 10, readR: 'dt', earR: 'tmt' };
  assert.deepEqual(pickupsOf(P({ ...base, pickupLink: 'independent' })), { atL: 50, atR: 10, readL: 'd', readR: 'dt', earL: 't', earR: 'tmt', flipR: false });
  assert.deepEqual(pickupsOf(P({ ...base, pickupLink: 'duplicate' })), { atL: 50, atR: 50, readL: 'd', readR: 'd', earL: 't', earR: 't', flipR: false });
  assert.deepEqual(pickupsOf(P({ ...base, pickupLink: 'mirrored' })), { atL: 50, atR: 50, readL: 'd', readR: 'db', earL: 't', earR: 'tb', flipR: false });
  for (const [readL, earL, flip] of [['dth', 'same', true], ['o', 'tmt', true], ['dth', 'tmt', false], ['dt', 'mod', false]]) {
    const pk = pickupsOf(P({ ...base, radius: 1.618034, readL, earL, pickupLink: 'mirrored' }));
    assert.equal(pk.flipR, flip, `${readL} of ${earL}: the sign`);
  }
  assert.equal(pickupsOf(P({ ...base, theory: 'minimal', series: 'A', m: 4, earL: 'j', pickupLink: 'mirrored' })).earR, 'same', '∂X off the circle: T + T̄');
  const params = GROUPS.find((g) => g.title === 'The pickups').params, shown = (id, o) => { const q = params.find((x) => x.id === id); return !q.showIf || q.showIf(P(o)); };
  for (const pickupLink of ['duplicate', 'mirrored', 'independent']) {
    for (const id of ['pickupR', 'readR', 'earR']) assert.equal(shown(id, { ...base, pickupLink }), pickupLink === 'independent', `${id} under ${pickupLink}`);
    for (const id of ['pickupLink', 'pickupL', 'readL', 'earL']) assert.ok(shown(id, { ...base, pickupLink }), `${id} under ${pickupLink}`);
  }
  // duplicated, on a ring T + T̄ strikes, still: alike where what they read is its own mirror image; ∂O, T, ∂X turned
  // opposite ways (±kθ), ∂_θO and T − T̄ with opposite signs
  const f = keyFreq(45), dup = (o) => {
    const p = P({ probe: 'energy', pickupLink: 'duplicate', pickupL: 40, ringTemp: 0.2, radius: 0.8, flux: 0.3, ...o }), pk = pickupsOf(p);
    return M.probeLines({ probe: 'energy', theory: theoryId(p), R: radiusOf(p), kT: p.ringTemp, f, eps: 6, pulse: p.pulse, flux: p.flux, theta: pk.atR * DEG, thetaL: pk.atL * DEG,
      readL: pk.readL, readR: pk.readR, earL: pk.earL, earR: pk.earR, flipR: pk.flipR }).lines;
  };
  for (const [readL, earL, how] of [['o', 'same', 'alike'], ['dt', 'same', 'alike'], ['o', 'mod', 'alike'], ['d', 'same', 'turned'], ['o', 't', 'turned'], ['o', 'j', 'turned'], ['dth', 'same', 'opposite'], ['o', 'tmt', 'opposite']]) {
    for (const l of dup({ readL, earL })) {
      const [a, b] = [l.gl, l.gr], m = Math.hypot(...a), k = Math.round(l.f / f);
      if (!(m > 1e-12)) continue;
      const want = how === 'alike' ? a : [-a[0], -a[1]];
      if (how === 'turned') near(Math.hypot(...b), m, 1e-9, `${readL} of ${earL}, line ${k}: as loud`);
      else assert.ok(Math.hypot(b[0] - want[0], b[1] - want[1]) <= 1e-9 * m, `${readL} of ${earL}, line ${k}: ${how}, [${a}] and [${b}]`);
      if (how === 'turned') { const turn = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]), d = Math.abs(Math.atan2(Math.sin(turn - 2 * k * 40 * DEG), Math.cos(turn - 2 * k * 40 * DEG))); assert.ok(d < 1e-6, `${readL} of ${earL}, line ${k}: turned by 2kθ from left to right (${turn})`); }
    }
  }
  // in the engine
  const ev = [[0, 'on', 45, 1]], still = { probe: 'energy', ringTemp: 0.6, pickupL: 40, cooling: 3 };
  for (const [readL, earL] of [['d', 'same'], ['dth', 'tmt'], ['o', 't']]) {
    const [l, r] = play(P({ ...still, readL, earL, pickupLink: 'mirrored' }), ev, 0.4);
    let worst = 0, peak = 0;
    for (let i = 0; i < l.length; i++) { worst = Math.max(worst, Math.abs(l[i] - r[i])); peak = Math.max(peak, Math.abs(l[i])); }
    assert.ok(peak > 1e-3 && worst <= 1e-5 * peak, `mirrored, ${readL} of ${earL}: left and right differ by ${(worst / peak).toExponential(1)} of the peak`);
    const [a, b] = play(P({ ...still, readL, earL, pickupLink: 'duplicate', rotation: 0.3 }), ev, 0.3), [c, d] = play(P({ ...still, readL, earL, pickupR: 40, readR: readL, earR: earL, rotation: 0.3 }), ev, 0.3);
    assert.ok(a.every((x, i) => x === c[i]) && b.every((x, i) => x === d[i]), `duplicated, ${readL} of ${earL}: as Independent`);
  }
  const [p, q] = play(P({ pickupL: 20, pickupLink: 'mirrored', rotation: 0.4, cooling: 20 }), ev, 0.3), [u, v] = play(P({ pickupL: 20, pickupR: 20, rotation: 0.4, cooling: 20 }), ev, 0.3);
  assert.ok(p.every((x, i) => x === u[i]) && q.every((x, i) => x === v[i]), 'a heated ring: Mirrored as both at the left\'s angle');
});
// ---- Quench: the ring let go from a boundary state (2dcft-model.h, Quench) -----------------------------
console.log('quench');
// η(q) for real q, and the open strings on the strip at q̃ = e^(−2π²/β): Σ_w q̃^(r²w²)/η(q̃) between two
// Dirichlet branes at one point of the circle, and on the orbifold half that plus η(q̃)/η(q̃²)
// (a fractional brane at a fixed point: Oshikawa and Affleck's)
const etaReal = (q) => { let p = q ** (1 / 24); for (let k = 1; k < 400; k++) p *= 1 - q ** k; return p; };
function openStrip(t, R, beta) {
  const r = Math.max(R, 1 / R), q = Math.exp((-2 * Math.PI ** 2) / beta);
  let lat = 0;
  for (let w = -200; w <= 200; w++) lat += q ** (r * r * w * w);
  const D = lat / etaReal(q);
  return t === 'orbifold' ? 0.5 * (D + etaReal(q) / etaReal(q * q)) : D;
}
test('Cardy\'s condition: each boundary state\'s amplitude, e^(β/12) Z(β), seen the other way round is the open strings\' partition function on the strip, whole counts and one vacuum: Σ_w q̃^(r²w²)/η(q̃) (circle), half that plus η(q̃)/η(q̃²) (orbifold) (to 1e-10)', () => {
  for (const [t, R] of [['circle', 1], ['circle', 1.618034], ['circle', 0.37], ['orbifold', 1.414214], ['orbifold', 1.732051], ['orbifold', 3]]) {
    for (const beta of [0.5, 1.3, 4, 9]) near(M.quenchEnsemble(t, R, beta).Z * Math.exp(beta / 12), openStrip(t, R, beta), 1e-10, `${t} R ${R} β ${beta}`);
  }
  // the orbifold's open strings without winding, read off as a q̃-series, ½(p(n) + c_n) with Π 1/(1 + qᵏ) = Σ c_n qⁿ: whole, never negative, one vacuum
  const c = [1, ...Array(30).fill(0)];
  for (let k = 1; k <= 30; k++) for (let i = k; i <= 30; i++) c[i] -= c[i - k];
  for (let n = 0; n <= 30; n++) {
    const N = (M.partitions(n) + c[n]) / 2;
    assert.ok(Number.isInteger(N) && N >= 0, `level ${n}: ${N}`);
    if (n === 0) assert.equal(N, 1, 'one vacuum');
  }
});
test('a quench holds only spinless states the theory has: the momenta m²/2r² with p(N) paired oscillations 2N, g² = 1/(√2 r), on the orbifold half of them and 1/√2 of the twisted ⅛ + K (K\'s partitions into odd parts); its weights sum to Z, ⟨Δ⟩ and its variance', () => {
  for (const [t, R] of [['circle', 1.618034], ['circle', 0.5], ['orbifold', 2.5]]) {
    const r = Math.max(R, 1 / R), lines = M.quenchLines(t, R, 12), spinless = new Set(M.states(t, R, 12).filter((s) => Math.abs(s.h - s.hb) < 1e-9).map((s) => (s.h + s.hb).toFixed(8)));
    const g2 = 1 / (Math.SQRT2 * r), half = t === 'orbifold' ? 0.5 : 1;
    for (const l of lines) {
      assert.ok(spinless.has(l.d.toFixed(8)), `${t} R ${R}: Δ = ${l.d} is a spinless state of the theory`);
      if (l.twisted) {
        let q = 0; // partitions of K into odd parts, by hand
        const count = (n, max) => (n === 0 ? 1 : Array.from({ length: Math.ceil(max / 2) }, (_, i) => 2 * i + 1).filter((o) => o <= Math.min(n, max)).reduce((a, o) => a + count(n - o, o), 0));
        q = count(l.N, l.N);
        near(l.d, 0.125 + l.N, 1e-12, 'twisted Δ'); near(l.w, q / Math.SQRT2, 1e-12, `twisted K = ${l.N}`);
      } else {
        near(l.d, (l.m * l.m) / (2 * r * r) + 2 * l.N, 1e-12, 'Δ'); near(l.w, half * g2 * (l.m ? 2 : 1) * M.partitions(l.N), 1e-12, `m ${l.m}, N ${l.N}`);
      }
    }
    for (const beta of [0.8, 2.5]) {
      const all = M.quenchLines(t, R, 64);
      let Z = half * g2, E = 0, E2 = 0;
      for (const l of all) { const x = l.w * Math.exp(-beta * l.d); Z += x; E += x * l.d; E2 += x * l.d * l.d; }
      const e = M.quenchEnsemble(t, R, beta);
      near(e.Z, Z, 1e-10, 'Z'); near(e.mean, E / Z, 1e-10, '⟨Δ⟩'); near(e.variance, E2 / Z - (E / Z) ** 2, 1e-8, 'variance');
    }
  }
});
test('Calabrese and Cardy: a hot quench has the energy of the torus at β_eff = 2β = 4τ₀, ⟨Δ⟩ → π²/12β² + 1/12 (to 1e-6), on either line', () => {
  for (const [t, R] of [['circle', 1.3], ['orbifold', 2.2]]) {
    for (const beta of [0.02, 0.05, 0.1]) {
      const q = M.quenchEnsemble(t, R, beta).mean;
      near(q, Math.PI ** 2 / (12 * beta * beta) + 1 / 12, 1e-6, `${t} β ${beta}`);
      near(q, M.ensemble(t, R, 2 * beta).mean, 1e-6, `${t} β ${beta}: the torus at 2β`);
    }
  }
});
test('a quenched ring plays the model\'s lines, each at Δ/Δ_gap × the note and as loud (within 0.5 dB), w Δ e^(−βΔ) shared so that they hold the strike\'s energy; its sound\'s power is OUT² × that; it is mono whatever the pickups, its light cone at v (Light cone 0)', () => {
  for (const o of [{ radius: 2 }, { radius: 1 }, { theory: 'orbifold', radius: 3 }, { theory: 'orbifold', radius: 1.3 }]) {
    const params = P({ probe: 'quench', cooling: 20, pickupR: 60, energy: 4, lightCone: 0, ...o }), f = keyFreq(45);
    const [x, y] = play(params, [[0, 'on', 45, 1]], 0.7);
    assert.ok(x.every((v, i) => v === y[i]), `${JSON.stringify(o)}: both pickups hear the same`);
    const eps = 4 * Math.exp(-0.4 / 20), ring = M.quench({ theory: theoryId(params), R: params.radius, f, eps });
    near(ring.lines.reduce((a, l) => a + (l.amp * l.amp) / 2, 0), eps, 1e-6, 'the lines hold the strike\'s energy (all but what is past the cut and the ear)');
    // by hand: w Δ e^(−βΔ) over Δ_gap Z, the lines past the 96th given to the rest
    const g = M.gapOf(theoryId(params), params.radius), e = M.quenchEnsemble(theoryId(params), params.radius, ring.beta);
    near(e.mean, eps * g, 1e-9, 'β: the strike\'s energy');
    const clear = ring.lines.filter((l) => ring.lines.every((m) => m === l || Math.abs(m.f - l.f) > 20)).sort((a, b) => b.amp - a.amp).slice(0, 6);
    assert.ok(clear.length >= 4, `${JSON.stringify(o)}: ${clear.length} lines`);
    for (const l of clear) {
      const got = phasor(x, l.f, 0.1, 0.7).amp / OUT;
      assert.ok(Math.abs(20 * Math.log10(got / l.amp)) < 0.5, `${JSON.stringify(o)}: the line at ${(l.f / f).toFixed(3)} × the note: ${got.toFixed(4)} vs ${l.amp.toFixed(4)}`);
    }
    const want = OUT * OUT * 4 * 20 * (Math.exp(-0.1 / 20) - Math.exp(-0.6 / 20)) / 0.5;
    assert.ok(Math.abs(dB(power(x, 0.1, 0.6) / want)) < 0.3, `${JSON.stringify(o)}: power ${dB(power(x, 0.1, 0.6) / want).toFixed(2)} dB`);
  }
});
test('a quench on the circle sounds the momentum ladder, 1, 4, 9 × the note, and the oscillations 4R² × apart; T-duality: R and 1/R sound the same', () => {
  const f = keyFreq(45), R = 2;
  const ring = M.quench({ R, f, eps: 4 });
  for (const k of [1, 4, 9, 16, 16 + 4 * R * R, 1 + 4 * R * R]) assert.ok(ring.lines.some((l) => Math.abs(l.f - k * f) < 1e-6 * k * f), `a line at ${k} × the note`);
  assert.ok(ring.lines.every((l) => [...Array(40).keys()].some((m) => [...Array(8).keys()].some((N) => Math.abs(l.f / f - (m * m + 4 * R * R * N)) < 1e-6 * l.f / f))), 'every line m² + 4R²N');
  const a = mono(P({ probe: 'quench', radius: R, cooling: 20 }), [[0, 'on', 45, 1]], 0.4), b = mono(P({ probe: 'quench', radius: 1 / R, cooling: 20 }), [[0, 'on', 45, 1]], 0.4);
  assert.ok(a.every((v, i) => Math.abs(v - b[i]) < 1e-6), 'R and 1/R');
});
test('a quench under half a flux quantum sounds the antiperiodic ladder, m(m + 1): 2, 6, 12 × the note and the oscillations 4R² × apart, nothing at 1 or 4; a Neumann state, which has none under a flux, keeps its own', () => {
  const f = keyFreq(45), R = 2, ring = M.quench({ R, f, eps: 4, flux: 0.5 });
  for (const k of [2, 6, 12, 20, 2 + 4 * R * R]) assert.ok(ring.lines.some((l) => Math.abs(l.f - k * f) < 1e-6 * k * f), `a line at ${k} × the note`);
  for (const k of [1, 4, 9]) assert.ok(!ring.lines.some((l) => Math.abs(l.f - k * f) < 1e-6 * k * f), `nothing at ${k} × the note`);
  assert.deepEqual(M.quench({ R: 1.2, f, eps: 4, flux: 0.5, boundary: { neumann: true } }).lines, M.quench({ R: 1.2, f, eps: 4, boundary: { neumann: true } }).lines, 'Neumann');
  // (its light cone at v: as its front comes, the lines' phases glide between the pickups)
  const x = mono(P({ probe: 'quench', radius: R, cooling: 20, flux: 0.5, lightCone: 0 }), [[0, 'on', 45, 1]], 0.7);
  for (const k of [2, 6]) assert.ok(Math.abs(cents(peak(x, k * f, 0.1, 0.7), k * f)) < 0.5, `the engine sounds ${k} × the note`);
  assert.ok(phasor(x, f, 0.1, 0.7).amp < 0.01 * phasor(x, 2 * f, 0.1, 0.7).amp, 'and not the note');
});
// a character of M(m + 1, m) at real x (without q^(−c/24)), from Rocha-Caridi's counts
const kacChi = (m, r, s, x) => {
  const h = (((m + 1) * r - m * s) ** 2 - 1) / (4 * m * (m + 1));
  let v = 0;
  for (let N = 0; N <= 400; N++) { const t = rocha(m, r, s, N) * Math.exp(-x * (h + N)); v += t; if (N > 10 && Math.abs(t) < 1e-18 * v) break; }
  return v;
};
test('Cardy\'s states of a minimal model: (r, s)\'s amplitude, Σ_j S_aj²/S₀ⱼ χ_j(2β), seen the other way round is the open strings\' Σ_i N_aa^i χ_i(2π²/β), N from Verlinde\'s formula whole, never negative, with one vacuum (to 1e-10); its lines sum to it; (r, s) and (m − r, m + 1 − s) are one state; Ising\'s free boundary is a free fermion\'s, Π(1 + q^(n − ½)) both ways, and holds no σ', () => {
  for (const t of ['A3', 'A4', 'A5', 'A8', 'A12']) {
    const mm = M.minimal(t), m = mm.m, c = mm.c, v = mm.vacuum, n = mm.labels;
    for (const a of [...Array(n).keys()].filter((a) => n <= 15 || a % 7 === 0 || a === n - 1)) {
      const { r, s } = mm.kac(a), what = `${t} (${r}, ${s})`;
      const N = [...Array(n).keys()].map((i) => { let x = 0; for (let j = 0; j < n; j++) x += (mm.S(a, j) ** 2 * mm.S(i, j)) / mm.S(v, j); return x; });
      for (let i = 0; i < n; i++) assert.ok(Math.abs(N[i] - Math.round(N[i])) < 1e-9 && N[i] > -1e-9, `${what}: N to label ${i} = ${N[i]}`);
      assert.equal(Math.round(N[v]), 1, `${what}: one vacuum`);
      for (const beta of [0.4, 1, 2.5]) {
        let open = 0;
        for (let i = 0; i < n; i++) if (Math.round(N[i])) { const k = mm.kac(i); open += Math.round(N[i]) * kacChi(m, k.r, k.s, (2 * Math.PI ** 2) / beta); }
        near(Math.exp((beta * c) / 12) * M.quenchEnsemble(t, 1, beta, { r, s }).Z, Math.exp((Math.PI ** 2 * c) / (12 * beta)) * open, 1e-10, `${what} β = ${beta}`);
      }
      near(M.quenchEnsemble(t, 1, 1.3, { r: m - r, s: m + 1 - s }).Z, M.quenchEnsemble(t, 1, 1.3, { r, s }).Z, 1e-14, `${what} and its partner`);
      const beta = 1.5, q = M.quenchEnsemble(t, 1, beta, { r, s });
      let z = mm.S(a, v) ** 2 / mm.S(v, v);
      for (const l of M.quenchLines(t, 1, 40, 200000, { r, s })) z += l.w * Math.exp(-beta * l.d);
      near(z, q.Z, 1e-10, `${what}: its lines sum to Z`);
    }
  }
  const ns = (x) => { let p = 1; for (let k = 1; k < 400; k++) p *= 1 + Math.exp(-x * (k - 0.5)); return p; };
  for (const beta of [0.3, 1, 3]) {
    near(M.quenchEnsemble('A3', 1, beta, { r: 1, s: 2 }).Z, ns(2 * beta), 1e-12, `Ising free, β = ${beta}`);
    near(Math.exp(beta / 24) * M.quenchEnsemble('A3', 1, beta, { r: 1, s: 2 }).Z, Math.exp(Math.PI ** 2 / (24 * beta)) * ns((2 * Math.PI ** 2) / beta), 1e-12, `Ising free, β = ${beta}: the open strings`);
    near(M.quenchEnsemble('A3', 1, beta, { r: 1, s: 3 }).Z, M.quenchEnsemble('A3', 1, beta).Z, 1e-14, 'Ising: fixed up and fixed down alike');
  }
  const free = M.quenchLines('A3', 1, 12, 8000, { r: 1, s: 2 }), fixed = M.quenchLines('A3', 1, 12);
  assert.ok(!free.some((l) => Math.abs(l.d - 0.125) < 1e-9) && fixed.some((l) => Math.abs(l.d - 0.125) < 1e-9), 'σ on the fixed boundary, not the free');
  assert.ok(free.some((l) => Math.abs(l.d - 1) < 1e-9), 'ε on the free boundary');
});
test('the D and E series\' boundary states (Behrend, Pearce, Petkova and Zuber): (x, a), x a Kac index on the A side and a a node of the graph, weighs each spinless primary j = (r′, λ) by √2 S_xr′²/S_1r′ · Σ|ψ_a^λ|²/S_1λ, ψ the graph\'s eigenvectors. Seen the other way round it is the open strings\' Σ_i n_i χ_i(2π²/β), n whole, never negative, with one vacuum (to 1e-10, against characters counted apart); it holds no primary with spin, and the nodes share out each spinless one\'s multiplicity; its lines sum to it. The three-state Potts model\'s are Cardy\'s fixed, mixed and free boundaries and Affleck, Oshikawa and Saleur\'s new one', () => {
  for (const t of ['D5', 'D6', 'D7', 'E11', 'E12', 'E17', 'E18', 'D16', 'E29', 'E30']) {
    const mm = M.minimal(t), m = mm.m, c = mm.c, v = mm.vacuum, n = mm.labels, hA = mm.side === 's' ? m : m + 1;
    assert.equal(mm.side, t[0] === 'D' ? (m % 2 ? 's' : 'r') : (m % 6 === 5 ? 's' : 'r'), `${t}: the graph's side`);
    const diag = new Array(n).fill(0);
    for (const p of mm.pairs()) if (p.a === p.b) diag[p.a] += p.mult;
    for (let j = 0; j < n; j++) {
      const k = mm.kac(j), lam = mm.side === 's' ? k.s : k.r;
      let share = 0;
      for (let a = 1; a <= mm.nodes; a++) share += mm.share(a, lam);
      near(share + 1, diag[j] + 1, 1e-12, `${t}: label ${j}'s Ishibashi states shared out among the nodes`);
    }
    const xs = hA <= 8 ? [...Array(hA - 1).keys()].map((i) => i + 1) : [1, 2, Math.floor(hA / 2)];
    for (const x of xs) for (let a = 1; a <= mm.nodes; a++) {
      const [r, s] = mm.side === 's' ? [x, a] : [a, x], what = `${t} (x = ${x}, node ${a})`;
      const W = [...Array(n).keys()].map((j) => mm.weight(r, s, j));
      for (let j = 0; j < n; j++) if (!diag[j]) assert.equal(W[j], 0, `${what}: no Ishibashi state for label ${j}, which has spin`);
      const N = [...Array(n).keys()].map((i) => W.reduce((y, w, j) => y + w * mm.S(i, j), 0));
      for (let i = 0; i < n; i++) assert.ok(Math.abs(N[i] - Math.round(N[i])) < 1e-9 && N[i] > -1e-9, `${what}: n to label ${i} = ${N[i]}`);
      assert.equal(Math.round(N[v]), 1, `${what}: one vacuum`);
      for (const beta of [0.4, 1, 2.5]) {
        let open = 0;
        for (let i = 0; i < n; i++) if (Math.round(N[i])) { const k = mm.kac(i); open += Math.round(N[i]) * kacChi(m, k.r, k.s, (2 * Math.PI ** 2) / beta); }
        near(Math.exp((beta * c) / 12) * M.quenchEnsemble(t, 1, beta, { r, s }).Z, Math.exp((Math.PI ** 2 * c) / (12 * beta)) * open, 1e-10, `${what} β = ${beta}`);
      }
      const beta = 1.5, q = M.quenchEnsemble(t, 1, beta, { r, s });
      let z = W[v];
      for (const l of M.quenchLines(t, 1, 40, 200000, { r, s })) z += l.w * Math.exp(-beta * l.d);
      near(z, q.Z, 1e-10, `${what}: its lines sum to Z`);
    }
  }
  // Potts, M(6, 5) with D₄ on the s side: its open strings, by h in fifteenths
  const potts = M.minimal('D5'), open = (r, s) => {
    const W = [...Array(potts.labels).keys()].map((j) => potts.weight(r, s, j)), got = {};
    for (let i = 0; i < potts.labels; i++) { const k = Math.round([...W.keys()].reduce((y, j) => y + W[j] * potts.S(i, j), 0)); if (k) got[Math.round(15 * potts.h(i))] = k; }
    return got;
  };
  const fixed = { 0: 1, 45: 1 }, free = { 0: 1, 10: 2, 45: 1 }, mixed = { 0: 1, 6: 1, 21: 1, 45: 1 }, fresh = { 0: 1, 1: 2, 6: 1, 10: 2, 21: 1, 45: 1 };
  for (const a of [1, 3, 4]) { assert.deepEqual(open(1, a), fixed, `node ${a}: fixed, χ₀ + χ₃`); assert.deepEqual(open(2, a), mixed, `r = 2, node ${a}: mixed, χ₀ + χ₃ + χ_⅖ + χ_⁷⁄₅`); }
  assert.deepEqual(open(1, 2), free, 'node 2: free, χ₀ + 2χ_⅔ + χ₃');
  assert.deepEqual(open(2, 2), fresh, 'r = 2, node 2: new, with 2χ_¹⁄₁₅');
  for (const [r, s] of [[1, 1], [1, 2], [2, 1], [2, 2]]) near(M.quenchEnsemble('D5', 1, 1.3, { r: 5 - r, s }).Z, M.quenchEnsemble('D5', 1, 1.3, { r, s }).Z, 1e-14, `Potts (${r}, ${s}) and (${5 - r}, ${s}) alike`);
  const lines = (s) => M.quenchLines('D5', 1, 12, 8000, { r: 1, s }), has = (ls, d) => ls.some((l) => Math.abs(l.d - d) < 1e-9);
  assert.ok(has(lines(1), 2 / 15) && !has(lines(2), 2 / 15) && !has(lines(2), 4 / 3), 'σ and Z on the fixed boundary, neither on the free');
  assert.ok(has(lines(2), 4 / 5), 'ε on the free boundary, 6 × the note');
  // and in the engine: the free boundary sounds ε, 6 × the note, and nothing at the note; the fixed one the note
  const f = keyFreq(45), amp = (x, k) => phasor(x, k * f, 0.1, 0.5).amp;
  const hear = (o) => mono(P({ ...controlsOf('D5'), probe: 'quench', cooling: 20, energy: 4, ...o }), [[0, 'on', 45, 1]], 0.5);
  const freeRing = hear({ cardyS: 2 }), fixedRing = hear({});
  assert.ok(amp(freeRing, 1) < 1e-3 * amp(freeRing, 6), `free: the note ${dB((amp(freeRing, 1) / amp(freeRing, 6)) ** 2).toFixed(1)} dB under ε`);
  assert.ok(amp(fixedRing, 1) > 0.3 * amp(fixedRing, 6), 'fixed: the note');
});
test('a brane inside the orbifold is a brane and its mirror image, (|x⟩ + |−x⟩)/√2: seen the other way round, the open strings on it and stretched to its image, [Σ_w q̃^(r²w²) + Σ_w q̃^(r²(w + x)²)]/η(q̃), x its place in πR (to 1e-10); no twisted state, and momentum m by 2cos²(πmx) (halfway, only even ones). Neumann: the same in the frame 1/r, its windings, at either end too; at R = 1 the two are one', () => {
  const lattice = (r, x, q) => { let a = 0; for (let w = -200; w <= 200; w++) a += q ** (r * r * (w + x) ** 2); return a; };
  for (const [R, x] of [[1.414214, 0.5], [2.5, 0.3], [1.1, 0.9], [3, 0.01]]) for (const neumann of [false, true]) {
    const r = neumann ? 1 / Math.max(R, 1 / R) : Math.max(R, 1 / R), what = `R ${R}, at ${x}${neumann ? ', Neumann' : ''}`;
    for (const beta of [0.5, 1.3, 4]) {
      const q = Math.exp((-2 * Math.PI ** 2) / beta);
      near(M.quenchEnsemble('orbifold', R, beta, { neumann, at: x }).Z * Math.exp(beta / 12), (lattice(r, 0, q) + lattice(r, x, q)) / etaReal(q), 1e-10, `${what}, β ${beta}`);
      const end = 0.5 * (lattice(r, 0, q) / etaReal(q) + etaReal(q) / etaReal(q * q));
      near(M.quenchEnsemble('orbifold', R, beta, { neumann, at: 0 }).Z * Math.exp(beta / 12), end, 1e-10, `${what}, β ${beta}: at an end, the fractional brane`);
    }
    const lines = M.quenchLines('orbifold', R, 30, 8000, { neumann, at: x });
    assert.ok(lines.length > 10 && lines.every((l) => !l.twisted), `${what}: no twisted state`);
    for (const l of lines) {
      near(l.d, (l.m * l.m) / (2 * r * r) + 2 * l.N, 1e-12, `${what}: Δ`);
      near(l.w + 1, (2 * Math.cos(Math.PI * l.m * x) ** 2 * (l.m ? 2 : 1) * M.partitions(l.N)) / (Math.SQRT2 * r) + 1, 1e-12, `${what}: m ${l.m}, N ${l.N}`);
    }
  }
  assert.ok(M.quenchLines('orbifold', 2, 10, 8000, { at: 0.5 }).filter((l) => l.m % 2 === 1).every((l) => l.w < 1e-12), 'halfway: no odd momentum');
  for (const R of [1.3, 2.2]) for (const beta of [0.5, 2]) {
    const q = Math.exp((-2 * Math.PI ** 2) / beta);
    near(M.quenchEnsemble('circle', R, beta, { neumann: true }).Z * Math.exp(beta / 12), lattice(1 / R, 0, q) / etaReal(q), 1e-10, `circle R ${R}, Neumann, β ${beta}`);
  }
  for (const t of ON_LINE) near(M.quenchEnsemble(t, 1, 0.9, { neumann: true }).Z, M.quenchEnsemble(t, 1, 0.9).Z, 1e-14, `${t} at R = 1: Neumann is Dirichlet`);
});
test('a quench lets the ring go from the boundary state the controls name: Ising\'s free boundary sounds ε (8 × the note) and nothing at the note, the fixed one the note; a brane halfway along the orbifold 4 × the note and nothing at 1 or 9; Neumann on the circle its windings, R⁴ × the note, and nothing at 1; a ringing ring follows the boundary state: changed as it rings it is let go from the new one, holding its energy (within 0.2 dB of a ring quenched from it all along), and a brane moved along the orbifold glides there', () => {
  const f = keyFreq(45), amp = (x, k) => phasor(x, k * f, 0.1, 0.5).amp;
  const hear = (o) => mono(P({ probe: 'quench', cooling: 20, energy: 4, ...o }), [[0, 'on', 45, 1]], 0.5);
  const free = hear({ ...controlsOf('A3'), cardyS: 2 }), fixed = hear(controlsOf('A3'));
  assert.ok(amp(free, 1) < 1e-3 * amp(free, 8), `free: the note ${dB((amp(free, 1) / amp(free, 8)) ** 2).toFixed(1)} dB under ε`);
  assert.ok(amp(fixed, 1) > 0.3 * amp(fixed, 8), 'fixed: the note');
  const middle = hear({ theory: 'orbifold', radius: 2, place: 'free', braneAt: 90 }), end = hear({ theory: 'orbifold', radius: 2 });
  for (const k of [1, 9]) assert.ok(amp(middle, k) < 1e-3 * amp(middle, 4), `halfway: nothing at ${k} × the note`);
  assert.ok(amp(end, 1) > 0.3 * amp(end, 4), 'at an end: the note (m = 1 and the twisted state)');
  const R = 1.2, wrapped = hear({ radius: R, brane: 'neumann' });
  assert.ok(amp(wrapped, 1) < 1e-3 * amp(wrapped, R ** 4), 'Neumann: no momentum');
  assert.ok(amp(wrapped, R ** 4) > 0.01 * Math.sqrt(power(wrapped, 0.1, 0.5)), 'Neumann: the first winding');
  // the fixed ring made free as it rings: the note gone, ε's line in its place, as loud as a free ring all along
  const t = at(0.3), q = (o) => P({ ...controlsOf('A3'), probe: 'quench', cooling: 20, energy: 4, ...o });
  const x = mono(q({}), [[0, 'on', 45, 1], [t, 'param', 'cardyS', 2]], 1), along = mono(q({ cardyS: 2 }), [[0, 'on', 45, 1]], 1);
  assert.ok(phasor(x, f, 0.5, 1).amp < 1e-3 * phasor(x, f, 0.05, 0.25).amp, 'made free: the note gone');
  assert.ok(Math.abs(dB(power(x, 0.5, 1) / power(along, 0.5, 1))) < 0.2 && Math.abs(dB((phasor(x, 8 * f, 0.5, 1).amp / phasor(along, 8 * f, 0.5, 1).amp) ** 2)) < 0.2, 'made free: as a free ring');
  // a brane moved from the orbifold's end to its middle as it rings: 4 × the note on, and nothing at 1 or 9, as there all along
  // (the brane glides there as the radius does, over 0.05 s: 0.5 s later it is there)
  const orb = (o) => P({ probe: 'quench', cooling: 20, energy: 4, theory: 'orbifold', radius: 2, place: 'free', ...o });
  const y = mono(orb({}), [[0, 'on', 45, 1], [t, 'param', 'braneAt', 90]], 1.3), there = mono(orb({ braneAt: 90 }), [[0, 'on', 45, 1]], 1.3);
  assert.ok(phasor(y, f, 0.05, 0.25).amp > 0.3 * phasor(y, 4 * f, 0.05, 0.25).amp, 'at the end: the note');
  for (const k of [1, 9]) assert.ok(phasor(y, k * f, 0.8, 1.3).amp < 1e-3 * phasor(y, 4 * f, 0.8, 1.3).amp, `moved halfway: nothing at ${k} × the note`);
  assert.ok(Math.abs(dB(power(y, 0.8, 1.3) / power(there, 0.8, 1.3))) < 0.2, `moved halfway: ${dB(power(y, 0.8, 1.3) / power(there, 0.8, 1.3)).toFixed(2)} dB from a ring quenched there`);
});
test('a Quench strikes T, O and I with heat (no boundary state of theirs is built), and a quenched ring is restruck like a heated one', () => {
  for (const theory of SOLIDS) {
    const q = mono(P({ ...controlsOf(theory), probe: 'quench' }), [[0, 'on', 57, 0.8], [at(0.2), 'on', 57, 0.8]], 0.4), h = mono(P(controlsOf(theory)), [[0, 'on', 57, 0.8], [at(0.2), 'on', 57, 0.8]], 0.4);
    assert.ok(q.every((v, i) => v === h[i]), `${theory}: heat`);
    assert.equal(M.quenchable(theory), false);
  }
  const f = keyFreq(57), once = mono(P({ probe: 'quench', cooling: 20, radius: 2 }), [[0, 'on', 57, 0.7], [at(0.2), 'on', 57, 0.7]], 0.6);
  const p0 = power(once, 0.05, 0.19), p1 = power(once, 0.4, 0.6);
  assert.ok(Math.abs(dB(p1 / p0) - dB(2)) < 0.3, `restruck: the energies add, ${dB(p1 / p0).toFixed(2)} dB`);
  assert.ok(phasor(once, f, 0.4, 0.6).amp > 0, 'the note');
});

// ---- The open strip: a key's ring cut open, with a boundary state at each end ----
// Its states are the open strings between ends a and b (Cardy 1989), one chiral algebra, E = πv h/L; seen the other way
// round, a strip of width L at β̃ is the overlap of a's and b's boundary states across a cylinder: what a quench's lines
// sum to when a = b. These check the strip against that overlap, worked out here from the bulk side: S and the
// characters (Rocha-Caridi's, counted apart) on the minimal models, the momentum and winding sums on c = 1.
const labelOf = (mm, r, s) => [...Array(mm.labels).keys()].find((i) => { const k = mm.kac(i); return (k.r === r && k.s === s) || (k.r === mm.m - r && k.s === mm.m + 1 - s); });
const kacH = (m, r, s) => (((m + 1) * r - m * s) ** 2 - 1) / (4 * m * (m + 1));
test('an open strip between ends a and b of a minimal model: n_ab^i from Verlinde\'s formula, Σ_j S_aj S_bj S_ij/S₀ⱼ, whole and never negative; its partition function Σ_i n_ab^i χ_i(q̃) is the overlap of the two boundary states, Σ_j S_aj S_bj/S₀ⱼ χ_j(q²) (Cardy, to 1e-10); on the D and E series a and b\'s own is the quench\'s, and every n whole', () => {
  for (const t of ['A3', 'A4', 'A5', 'A8', 'A12']) {
    const mm = M.minimal(t), m = mm.m, c = mm.c, v = mm.vacuum, n = mm.labels;
    const picks = [...Array(n).keys()].filter((a) => n <= 15 || a % 9 === 0 || a === n - 1);
    for (const ia of picks) for (const ib of picks) {
      const A = mm.kac(ia), Bb = mm.kac(ib), what = `${t} (${A.r}, ${A.s}) to (${Bb.r}, ${Bb.s})`;
      const st = M.strip(t, 1, A, Bb);
      let h0 = Infinity;
      for (let i = 0; i < n; i++) {
        let x = 0;
        for (let j = 0; j < n; j++) x += (mm.S(ia, j) * mm.S(ib, j) * mm.S(i, j)) / mm.S(v, j);
        assert.ok(Math.abs(x - Math.round(x)) < 1e-9 && x > -1e-9, `${what}: Verlinde to label ${i} = ${x}`);
        assert.equal(st.multiplicity[i], Math.round(x) || 0, `${what}: n to label ${i}`);
        if (Math.round(x)) h0 = Math.min(h0, mm.h(i));
      }
      near(st.ground + 1, h0 + 1, 1e-12, `${what}: its ground state, the lightest h it holds`);
      for (const beta of [0.4, 1, 2.5]) {
        const bt = (2 * Math.PI ** 2) / beta;
        let closed = 0, open = 0, scale = 0; // (scale: the closed channel's terms without their signs, which can cancel)
        for (let j = 0; j < n; j++) { const k = mm.kac(j), x = ((mm.S(ia, j) * mm.S(ib, j)) / mm.S(v, j)) * kacChi(m, k.r, k.s, 2 * beta); closed += x; scale += Math.abs(x); }
        for (let i = 0; i < n; i++) if (st.multiplicity[i]) { const k = mm.kac(i); open += st.multiplicity[i] * kacChi(m, k.r, k.s, bt); }
        const e = Math.exp((beta * c) / 12), d = Math.exp((Math.PI ** 2 * c) / (12 * beta)) * open - e * closed;
        assert.ok(Math.abs(d) <= 1e-10 * e * scale, `${what}: Cardy at β = ${beta}: ${d} off ${e * scale}`);
        near(Math.exp(-bt * st.ground) * M.stripEnsemble(t, 1, bt, A, Bb).Z, open, 1e-10, `${what}: its Z at β̃ = ${bt.toFixed(2)}`);
      }
    }
  }
  // the D and E series (Behrend, Pearce, Petkova and Zuber's (x, a)): a strip from a to itself is the quench's state
  // seen the other way round; between two, n = N_xy^r (V_λ)_ab from the graph's nimrep, whole, never negative, a to b as b to a
  for (const t of ['D5', 'D6', 'D9', 'E11', 'E12', 'E17', 'E30']) {
    const mm = M.minimal(t), c = mm.c, side = mm.side, x = side === 'r' ? 's' : 'r', X = side === 'r' ? mm.m : mm.m - 1;
    const ends = [];
    for (let node = 1; node <= mm.nodes; node++) for (const k of [1, 2, Math.ceil(X / 2)]) if (k <= X - 1 || k === 1) ends.push({ [side]: node, [x]: k });
    for (const a of ends) {
      const what = `${t} (${a.r}, ${a.s})`, st = M.strip(t, 1, a, a);
      for (const beta of [0.5, 1.5]) {
        const bt = (2 * Math.PI ** 2) / beta;
        near(Math.exp((beta * c) / 12) * M.quenchEnsemble(t, 1, beta, a).Z, Math.exp((Math.PI ** 2 * c) / (12 * beta) - bt * st.ground) * M.stripEnsemble(t, 1, bt, a, a).Z, 1e-10, `${what}: Cardy at β = ${beta}`);
      }
      for (const b of ends) {
        const ab = M.strip(t, 1, a, b).multiplicity, ba = M.strip(t, 1, b, a).multiplicity;
        ab.forEach((k, i) => { assert.ok(Number.isInteger(k) && k >= 0, `${what} to (${b.r}, ${b.s}): n to label ${i} = ${k}`); assert.equal(k, ba[i], `${what} to (${b.r}, ${b.s}) as back`); });
      }
    }
  }
});
// The c = 1 strips' open strings from the closed side: a Dirichlet brane's state holds every momentum m with a phase
// e^(imX/r) from where it stands, so two apart by δ (as a share of 2πr) overlap with cos(2πmδ) on each momentum, which
// Poisson's sum turns into open strings stretched w + δ times round; a Neumann brane the same with the windings and its
// Wilson line; one of each overlaps only at m = n = 0, (1/√2)·Π 1/(1 + q²ⁿ), and their open strings are twisted, ½-moded
// (1/16 + K/2, K's partitions into odd parts). On the orbifold a brane away from the ends is a brane and its image, so
// its strings reach b or b's image.
// (and that share without the signs, which can cancel: the scale to hold the difference to)
const momentaShare = (beta, r, delta, abs = false) => { let a = 0, b = 0; for (let m = -60; m <= 60; m++) { const e = Math.exp((-beta * m * m) / (2 * r * r)), c = Math.cos(2 * Math.PI * m * delta); a += (abs ? Math.abs(c) : c) * e; b += e; } return a / b; };
test('the c = 1 strips: two Dirichlet branes δ = (x_a − x_b)/2 apart, two Neumann ones by Wilson lines, overlap as the quench\'s state with cos(2πmδ) on each momentum (winding), and their strings are stretched, h = r²(w + δ)² + N (or (w + δ)²/r² + N); Dirichlet to Neumann, (1/√2)Π 1/(1 + q²ⁿ), the twisted strings 1/16 + K/2 (to 1e-10); on the orbifold a brane in the bulk is it and its image', () => {
  for (const R of [1, 1.618034, 2.3, 0.6]) {
    const r = Math.max(R, 1 / R);
    for (const [aa, bb] of [[0, 0], [0, 0.3], [0.2, 0.9], [1, 0]]) for (const neumann of [false, true]) {
      const a = { neumann, at: aa }, b = { neumann, at: bb }, delta = (aa - bb) / 2, st = M.strip('circle', R, a, b), what = `R ${R} ${neumann ? 'NN' : 'DD'} ${aa}/${bb}`;
      for (const beta of [0.5, 1.3, 4]) {
        const bt = (2 * Math.PI ** 2) / beta, q = M.quenchEnsemble('circle', R, beta, { neumann }).Z;
        // the momenta (Dirichlet) or windings (Neumann), m²/2r² or r²n²/2: their share with the phases
        const share = momentaShare(beta, neumann ? 1 / r : r, delta), scale = momentaShare(beta, neumann ? 1 / r : r, delta, true);
        const d = Math.exp(-bt * (st.ground - 1 / 24)) * M.stripEnsemble('circle', R, bt, a, b).Z - Math.exp(beta / 12) * q * share;
        assert.ok(Math.abs(d) <= 1e-10 * Math.exp(beta / 12) * q * scale, `${what}: Cardy at β = ${beta}: ${d} off ${Math.exp(beta / 12) * q * scale}`);
      }
      const want = (neumann ? 1 / (r * r) : r * r) * Math.min(Math.abs(delta) % 1, 1 - (Math.abs(delta) % 1)) ** 2;
      near(st.ground + 1, want + 1, 1e-12, `${what}: the ground state, the shortest string`);
    }
    const dn = M.strip('circle', R, { at: 0.4 }, { neumann: true, at: 0.7 });
    near(dn.ground, 1 / 16, 1e-12, `R ${R} DN ground`);
    for (const beta of [0.5, 1.3, 4]) {
      const bt = (2 * Math.PI ** 2) / beta;
      let closed = Math.exp(beta / 12) / Math.SQRT2;
      for (let k = 1; k < 400; k++) closed /= 1 + Math.exp(-2 * beta * k);
      near(closed, Math.exp(-bt * (1 / 16 - 1 / 24)) * M.stripEnsemble('circle', R, bt, { at: 0.4 }, { neumann: true, at: 0.7 }).Z, 1e-10, `R ${R} DN: Cardy at β = ${beta}`);
    }
    // the odd-part partitions, counted here: 1/16 + K/2 holds q(K) states
    const odd = [1, ...Array(24).fill(0)];
    for (let k = 1; k <= 24; k += 2) for (let i = k; i <= 24; i++) odd[i] += odd[i - k];
    const ls = M.stripLines('circle', R, 12, { at: 0 }, { neumann: true });
    for (let K = 0; K <= 24; K++) assert.equal(ls.find((l) => Math.abs(l.d - K / 2) < 1e-9)?.count ?? 0, odd[K], `R ${R} DN level ${K}/2`);
  }
  // on the orbifold: away from its ends a brane is the circle's brane and its image, so the strings from a to b are those
  // from x_a to x_b and to −x_b on the circle (each level's h and count); from a brane to itself, Cardy as on the circle
  // (the quench's state)
  const apart = (neumann, delta) => { const d = ((delta % 1) + 1) % 1; return [{ neumann, at: 2 * Math.min(d, 1 - d) }, { neumann, at: 0 }]; };
  const levels = (t, R, D, a, b) => { const g = M.strip(t, R, a, b).ground; return M.stripLines(t, R, D, a, b).map((l) => ({ h: l.d + g, count: l.count })); };
  for (const R of [1.414214, 2, 3]) {
    for (const [aa, bb] of [[0.3, 0.3], [0.2, 0.55], [0.35, 0.8]]) for (const neumann of [false, true]) {
      const a = { neumann, at: aa }, b = { neumann, at: bb }, what = `orbifold R ${R} ${neumann ? 'NN' : 'DD'} ${aa}/${bb}`;
      const o = levels('orbifold', R, 5, a, b), images = [...levels('circle', R, 8, ...apart(neumann, (aa - bb) / 2)), ...levels('circle', R, 8, ...apart(neumann, (aa + bb) / 2))];
      const top = o[0].h + 5, hs = [...new Set(images.filter((l) => l.h <= top - 1e-6).map((l) => Math.round(l.h * 1e9)))];
      assert.ok(o.length > 4, `${what}: ${o.length} levels`);
      assert.equal(o.filter((l) => l.h <= top - 1e-6).length, hs.length, `${what}: as many levels`);
      for (const k of hs) assert.equal(o.find((l) => Math.round(l.h * 1e9) === k)?.count ?? 0, images.filter((l) => Math.round(l.h * 1e9) === k).reduce((s, l) => s + l.count, 0), `${what}: h = ${k / 1e9}`);
    }
    for (const a of [{ at: 0 }, { at: 1 }, { at: 0.4 }, { neumann: true, at: 0 }, { neumann: true, at: 0.6 }]) {
      for (const beta of [0.5, 1.3, 4]) {
        const bt = (2 * Math.PI ** 2) / beta, st = M.strip('orbifold', R, a, a);
        near(Math.exp(beta / 12) * M.quenchEnsemble('orbifold', R, beta, a).Z, Math.exp(-bt * (st.ground - 1 / 24)) * M.stripEnsemble('orbifold', R, bt, a, a).Z, 1e-10, `orbifold R ${R} ${JSON.stringify(a)}: Cardy at β = ${beta}`);
      }
    }
  }
});
test('the strips of the Ising and three-state Potts models are Cardy\'s: up to up holds the identity\'s states alone (χ₀, its gap 2), up to down ε\'s (χ_½), fixed to free σ\'s (χ_1/16), free to free χ₀ + χ_½; Potts A to A χ₀ + χ₃ (W at h = 3), A to B ψ\'s χ_⅔, A to BC (mixed) ε\'s χ_⅖ + χ_7/5, A to AB σ\'s χ_1/15, A to free χ_⅛ + χ_13/8, free to free χ₀ + χ₃ + 2χ_⅔, A to Affleck, Oshikawa and Saleur\'s new boundary χ_1/40 + χ_21/40', () => {
  // [theory, a, b, ground h, gap, [h, states there] …] (each count from the Virasoro characters, Rocha-Caridi's)
  const strips = [
    ['A3', { r: 1, s: 1 }, { r: 1, s: 1 }, 0, 2, [[2, 1], [3, 1], [4, 2], [5, 2]]],
    ['A3', { r: 1, s: 1 }, { r: 1, s: 3 }, 0.5, 1, [[1.5, 1], [2.5, 1], [3.5, 1], [4.5, 2]]],
    ['A3', { r: 1, s: 1 }, { r: 1, s: 2 }, 1 / 16, 1, [[1 + 1 / 16, 1], [2 + 1 / 16, 1], [3 + 1 / 16, 2]]],
    ['A3', { r: 1, s: 2 }, { r: 1, s: 2 }, 0, 0.5, [[0.5, 1], [1, 0], [1.5, 1], [2, 1], [2.5, 1]]],
    ['D5', { r: 1, s: 1 }, { r: 1, s: 1 }, 0, 2, [[2, 1], [3, 2]]],
    ['D5', { r: 1, s: 1 }, { r: 1, s: 3 }, 2 / 3, 1, [[5 / 3, 1], [8 / 3, 2]]],
    ['D5', { r: 1, s: 1 }, { r: 2, s: 1 }, 0.4, 1, [[1.4, 2]]],
    ['D5', { r: 1, s: 1 }, { r: 2, s: 3 }, 1 / 15, 1, [[1 + 1 / 15, 1]]],
    ['D5', { r: 1, s: 1 }, { r: 1, s: 2 }, 1 / 8, 1, [[9 / 8, 1], [13 / 8, 1]]],
    ['D5', { r: 1, s: 2 }, { r: 1, s: 2 }, 0, 2 / 3, [[2 / 3, 2], [5 / 3, 2], [2, 1]]],
    ['D5', { r: 1, s: 1 }, { r: 2, s: 2 }, 1 / 40, 0.5, [[21 / 40, 1], [41 / 40, 1]]],
  ];
  for (const [t, a, b, h0, gap, levels] of strips) {
    const what = `${t} (${a.r}, ${a.s}) to (${b.r}, ${b.s})`, st = M.strip(t, 1, a, b), ls = M.stripLines(t, 1, 6, a, b);
    near(st.ground + 1, h0 + 1, 1e-12, `${what}: ground`);
    near(st.gap, gap, 1e-12, `${what}: gap`);
    assert.equal(ls[0].count, 1, `${what}: one ground state`);
    for (const [h, k] of levels) assert.equal(ls.find((l) => Math.abs(l.d + st.ground - h) < 1e-9)?.count ?? 0, k, `${what}: h = ${h}`);
  }
  // the three fixed boundaries alike, and the other mixed ones: A to B as B to C, A to AB as A to AC
  for (const [a, b, c, d] of [[{ r: 1, s: 1 }, { r: 1, s: 3 }, { r: 1, s: 3 }, { r: 1, s: 4 }], [{ r: 1, s: 1 }, { r: 2, s: 3 }, { r: 1, s: 1 }, { r: 2, s: 4 }], [{ r: 1, s: 3 }, { r: 2, s: 3 }, { r: 1, s: 1 }, { r: 2, s: 1 }]]) {
    assert.deepEqual(M.stripLines('D5', 1, 6, a, b), M.stripLines('D5', 1, 6, c, d), `(${a.r}, ${a.s}) to (${b.r}, ${b.s}) as (${c.r}, ${c.s}) to (${d.r}, ${d.s})`);
  }
});
test('the Ring view\'s tags step through a minimal model\'s boundary states, each once: Ising up, free and down, the three-state Potts model\'s eight for a quench (Cardy; Affleck, Oshikawa and Saleur); every label the sliders reach is one of them, kept as the engine keeps it, which a quench of the label and of its kept one sounds alike; a brane\'s place in degrees is the model\'s at = φ/180°', () => {
  const names = (o, quench) => boundaryStates(P(o), quench).map((k) => endName(theoryId(P(o)), k));
  assert.deepEqual(names(controlsOf('A3'), true), ['up', 'free', 'down']);
  assert.deepEqual(names(controlsOf('A3'), false), ['up', 'free', 'down']);
  assert.deepEqual(names(controlsOf('D5'), true), ['A', 'free', 'B', 'C', 'mixed BC', 'new', 'mixed AC', 'mixed AB']);
  assert.equal(boundaryStates(P(controlsOf('D5')), false).length, 16, 'a Potts strip\'s ends: (x, a) and (5 − x, a) apart');
  assert.equal(boundaryStates(P(controlsOf('A4')), true).length, 6, 'the tricritical Ising model: one for each primary');
  assert.deepEqual(boundaryStates(P()), [], 'none on the lines');
  for (const id of ['A3', 'A4', 'A7', 'D5', 'D8', 'E11', 'E12']) {
    const c = controlsOf(id), list = boundaryStates(P(c), true), m = +id.slice(1);
    assert.equal(new Set(list.map((k) => `${k.r} ${k.s}`)).size, list.length, `${id}: each once`);
    for (let r = 1; r <= 29; r++) for (let sv = 1; sv <= 30; sv++) {
      const k = keptQuench(P({ ...c, cardyR: r, cardyS: sv }));
      assert.ok(list.some((x) => x.r === k.r && x.s === k.s), `${id}: (${r}, ${sv}) kept as (${k.r}, ${k.s}), which the tags offer`);
    }
    // the engine keeps it alike: a quench of a label sounds as one of its kept label does (bit for bit)
    const far = { ...c, probe: 'quench', cooling: 20, energy: 4, cardyR: m - 1, cardyS: 2 }, k = keptQuench(P(far));
    const ev = [[0, 'on', 45, 1]], x = mono(P(far), ev, 0.2), y = mono(P({ ...far, cardyR: k.r, cardyS: k.s }), ev, 0.2);
    assert.ok(x.every((v, i) => v === y[i]), `${id}: (${m - 1}, 2) and its kept (${k.r}, ${k.s}) sound alike`);
  }
  assert.deepEqual(keptQuench(P({ brane: 'neumann', braneAt: 72 })), { neumann: true, at: 0 }, 'the circle: every point alike');
  assert.deepEqual(keptQuench(P({ theory: 'orbifold', place: 'free', braneAt: 72 })), { neumann: false, at: 0.4 });
  for (const [place, at] of [['zero', 0], ['pi', 1]]) assert.deepEqual(keptQuench(P({ theory: 'orbifold', place, braneAt: 72 })), { neumann: false, at }, `stuck: ${place}`);
  assert.deepEqual(stripEnds(P({ braneAtA: 90, braneAtB: 180 })).a.at, 0.5);
  assert.deepEqual(stripEnds(P({ braneAt: 90 })).a.at, 0, 'a quench\'s brane is not a strip\'s end');
  assert.equal(endName('circle', stripEnds(P({ braneAtB: 72 })).b), 'Dirichlet at 72°');
  assert.equal(endName('orbifold', stripEnds(P({ theory: 'orbifold', placeB: 'pi' })).b, true), 'frac 180°');
  assert.equal(endName('orbifold', stripEnds(P({ theory: 'orbifold', placeB: 'free', braneAtB: 180 })).b, true), 'D 180°', 'a free brane at a fixed point is whole there');
});
// The controls of a strip, as the page and the engine read them: End a and End b, in The ring (a quench's are its own)
const stripP = (o = {}) => P({ shape: 'strip', cooling: 20, energy: 4, ...o });
// (a brane's place: Brane position is the angle φ = X/R round the target in degrees, the model's at = φ/180°: X = at·πR)
// (on the orbifold free there, or stuck at one of its fixed points: End a's and End b's place)
const placeOf = (p, end) => (p.theory !== 'orbifold' || p[`place${end}`] === 'free' ? p[`braneAt${end}`] / 180 : p[`place${end}`] === 'pi' ? 1 : 0);
const endsOf = (p) => ({ a: { neumann: p.braneA === 'neumann', at: placeOf(p, 'A'), r: p.cardyRA, s: p.cardySA }, b: { neumann: p.braneB === 'neumann', at: placeOf(p, 'B'), r: p.cardyRB, s: p.cardySB } });
const STRIPS = [
  ['Ising, up to down', { ...controlsOf('A3'), cardySB: 3 }],
  ['Ising, free to free', { ...controlsOf('A3'), cardySA: 2, cardySB: 2 }],
  ['Potts, A to B', { ...controlsOf('D5'), cardySB: 3 }],
  ['tricritical Ising, (1, 2) to (2, 2)', { ...controlsOf('A4'), cardySA: 2, cardyRB: 2, cardySB: 2 }],
  ['circle, Dirichlet 54° apart', { radius: 1.618034, braneAtB: 54 }],
  ['circle, Dirichlet to Neumann', { radius: 2.2, braneB: 'neumann' }],
  ['circle, Neumann, Wilson lines 90° apart', { radius: 1.3, braneA: 'neumann', braneB: 'neumann', braneAtB: 90 }, 0.5], // (over the ground w = 0, h = δ²/R² at δ = ¼, the string w = −1 at ((¾)² − (¼)²)/R², half of the 1/R² its unwound neighbours have at δ = 0)
  ['orbifold, two bulk branes', { theory: 'orbifold', radius: 2, placeA: 'free', placeB: 'free', braneAtA: 36, braneAtB: 99 }, 0.44], // (strings w + δ at δ = (φ_a ± φ_b)/360°, R²δ²: 4 (0.375² − 0.175²) over the ground, the note a quantum)
  ['orbifold, a fractional brane at each end', { theory: 'orbifold', radius: 1.7, placeA: 'zero', placeB: 'pi' }],
];
test('a strip in the engine: each key\'s strip sounds its gap, its two branes brought together, on the key\'s note, and its lowest line there (within 0.3 ¢) or, its branes apart, where the string between them is, and the model\'s lines, each at Δ/Δ_gap × the note and as loud (within 0.5 dB), heat shared out over the open strings\' states between its ends; its sound\'s power is OUT² × the strike\'s energy; both pickups hear it alike', () => {
  for (const [what, o, low = 1] of STRIPS) {
    const params = stripP({ pickupR: 60, ...o }), f = keyFreq(45), t = theoryId(params), R = radiusOf(params), { a, b } = endsOf(params);
    const [x, y] = play(params, [[0, 'on', 45, 1]], 0.7);
    assert.ok(x.every((v, i) => v === y[i]), `${what}: both pickups hear the same`);
    const eps = 4 * Math.exp(-0.4 / 20), ring = M.stripRing({ theory: t, R, f, eps, a, b });
    near(ring.lines.reduce((s, l) => s + (l.amp * l.amp) / 2, 0), eps, 1e-6, `${what}: the lines hold the strike's energy`);
    const lowest = ring.lines.reduce((m, l) => (l.f < m.f ? l : m));
    assert.ok(Math.abs(cents(lowest.f, low * f)) < 1e-6, `${what}: the lowest line is at ${low} × the note (${(lowest.f / f).toFixed(4)} × it)`);
    assert.ok(Math.abs(cents(peak(x, low * f, 0.1, 0.7), low * f)) < 0.3, `${what}: it sounds, ${cents(peak(x, low * f, 0.1, 0.7), low * f).toFixed(2)} ¢`);
    const clear = ring.lines.filter((l) => ring.lines.every((m) => m === l || Math.abs(m.f - l.f) > 20)).sort((p, q) => q.amp - p.amp).slice(0, 6);
    assert.ok(clear.length >= 3, `${what}: ${clear.length} lines`);
    for (const l of clear) {
      const got = phasor(x, l.f, 0.1, 0.7).amp / OUT;
      assert.ok(Math.abs(20 * Math.log10(got / l.amp)) < 0.5, `${what}: the line at ${(l.f / f).toFixed(3)} × the note: ${got.toFixed(4)} vs ${l.amp.toFixed(4)}`);
    }
    const want = OUT * OUT * 4 * 20 * (Math.exp(-0.1 / 20) - Math.exp(-0.6 / 20)) / 0.5;
    assert.ok(Math.abs(dB(power(x, 0.1, 0.6) / want)) < 0.3, `${what}: power ${dB(power(x, 0.1, 0.6) / want).toFixed(2)} dB`);
  }
});
test('a strip is heated, whatever the Probe, and has no rotation, flux, mass or slide (bit for bit); T, O, I and the theories past c = 1 have no strip, and play their ring; a ringing strip follows its ends: End b made up as it rings makes the up-to-down strip an up-to-up one holding its energy, as loud as one all along (within 0.2 dB)', () => {
  const events = [[0, 'on', 57, 0.8], [at(0.15), 'on', 57, 0.6], [at(0.2), 'slide', 57, 0.9]];
  for (const [what, o] of [STRIPS[0], STRIPS[4], STRIPS[7]]) {
    const plain = play(stripP(o), events, 0.4)[0];
    for (const more of [{ probe: 'quench' }, { probe: 'energy' }, { rotation: 0.6 }, { flux: 0.3 }, { slideTo: 'flux' }]) {
      assert.ok(play(stripP({ ...o, ...more }), events, 0.4)[0].every((v, i) => v === plain[i]), `${what}: ${JSON.stringify(more)} changes nothing`);
    }
  }
  const ising = { ...ISING_AT, cardySB: 2 }, plain = play(stripP(ising), events, 0.4)[0];
  assert.ok(play(stripP({ ...ising, mass: 1.5 }), events, 0.4)[0].every((v, i) => v === plain[i]), 'Ising: a mass changes nothing');
  for (const theory of [...SOLIDS, 'Z5', 'N5']) {
    const ring = play(P(controlsOf(theory)), events, 0.4)[0], strip = play(stripP({ ...controlsOf(theory), energy: P().energy, cooling: P().cooling }), events, 0.4)[0];
    assert.ok(strip.every((v, i) => v === ring[i]), `${theory}: its ring`);
    assert.equal(M.stripHas(theory), false);
  }
  // the up-to-down strip made up-to-up as it rings
  const f = keyFreq(45), ev = [[0, 'on', 45, 1], [at(0.3), 'param', 'cardySB', 1]];
  const x = mono(stripP(STRIPS[0][1]), ev, 1), same = mono(stripP(STRIPS[0][1]), ev.slice(0, 1), 1), along = mono(stripP({ ...STRIPS[0][1], cardySB: 1 }), ev.slice(0, 1), 1);
  // (up to down: ½ + N, its note at 1, 2, 3 … × itself; up to up: 2, 3, 4 … over the vacuum, 1, 1.5, 2 … × its note)
  assert.ok(phasor(x, 1.5 * f, 0.5, 1).amp > 0.1 * phasor(x, f, 0.5, 1).amp, 'made up-to-up: its line at 1.5 × the note');
  assert.ok(Math.abs(dB(power(x, 0.5, 1) / power(along, 0.5, 1))) < 0.2, `made up-to-up: ${dB(power(x, 0.5, 1) / power(along, 0.5, 1)).toFixed(2)} dB from one all along`);
  assert.ok(phasor(same, 1.5 * f, 0.5, 1).amp < 1e-3 * phasor(same, f, 0.5, 1).amp, 'unchanged, the up-to-down strip rings on, with nothing at 1.5 × the note');
});
test('a strip\'s brane moved as it rings glides there, its lines with it: on the circle End b moved from End a\'s place to 90° round splits each pair of winding lines, R²(w + δ)² over the ground at δ = ¼ (1.309 and 3.927 × the note at the golden radius, within 1 ¢), leaving nothing at R² = 2.618 × the note, the oscillations\' line on the note, holding its energy, with no hit', () => {
  const f = keyFreq(45), t = at(0.3), r2 = 1.618034 ** 2, d = 0.25;
  const x = mono(stripP({ radius: 1.618034 }), [[0, 'on', 45, 1], [t, 'param', 'braneAtB', 90]], 1);
  assert.ok(phasor(x, r2 * f, 0.05, 0.25).amp > 0.1 * Math.sqrt(power(x, 0.05, 0.25)), 'together: a line at R² × the note');
  for (const w of [1, -1]) {
    const k = r2 * ((w - d) ** 2 - d * d); // (δ = (φ_a − φ_b)/360° = −¼: the ground the string w = 0, h = R²δ²)
    assert.ok(Math.abs(cents(peak(x, k * f, 0.5, 1), k * f)) < 1, `w = ${w}: at ${k.toFixed(3)} × the note, ${cents(peak(x, k * f, 0.5, 1), k * f).toFixed(2)} ¢`);
  }
  assert.ok(Math.abs(cents(peak(x, f, 0.5, 1), f)) < 1, 'the note on the note');
  assert.ok(phasor(x, r2 * f, 0.5, 1).amp < 1e-3 * phasor(x, f, 0.5, 1).amp, 'nothing left at R² × the note');
  const [lo, hi] = swing(x, mono(stripP({ radius: 1.618034 }), [[0, 'on', 45, 1]], 1), t - 0.02, t + 0.2);
  assert.ok(lo > -2 && hi < 2, `through the glide ${lo.toFixed(2)} to ${hi.toFixed(2)} dB beyond the strip left alone`);
  const there = mono(stripP({ radius: 1.618034, braneAtB: 90 }), [[0, 'on', 45, 1]], 1);
  assert.ok(Math.abs(dB(power(x, 0.5, 1) / power(there, 0.5, 1))) < 0.2, `${dB(power(x, 0.5, 1) / power(there, 0.5, 1)).toFixed(2)} dB from a strip struck there`);
});
test('a strip\'s two ends are part of the ring (End a and End b, in The ring, shown on a strip alone), and a quench\'s boundary state is the strike\'s (in The key, shown under a quench alone): each plays only where it is shown (bit for bit)', () => {
  const group = (id) => GROUPS.find((g) => g.params.some((q) => q.id === id)).title, param = (id) => GROUPS.flatMap((g) => g.params).find((q) => q.id === id);
  const STRIP = ['braneA', 'placeA', 'braneAtA', 'cardyRA', 'cardySA', 'braneB', 'placeB', 'braneAtB', 'cardyRB', 'cardySB'], QUENCH = ['brane', 'place', 'braneAt', 'cardyR', 'cardyS'];
  for (const id of STRIP) assert.equal(group(id), 'The ring', id);
  for (const id of QUENCH) assert.equal(group(id), 'The key', id);
  const shown = (ids, o) => ids.filter((id) => param(id).showIf(P(o)));
  for (const t of [{}, { theory: 'orbifold' }, controlsOf('A3'), controlsOf('D5')]) {
    assert.equal(shown(QUENCH, { ...t, shape: 'strip' }).length, 0, `${JSON.stringify(t)}: a strip shows no quench control`);
    assert.ok(shown(STRIP, { ...t, shape: 'strip' }).length >= 3, `${JSON.stringify(t)}: a strip shows its ends`);
    assert.ok(shown(QUENCH, { ...t, probe: 'quench' }).length >= 1, `${JSON.stringify(t)}: a quench shows its boundary state`);
    assert.equal(shown(STRIP, { ...t, probe: 'quench' }).length, 0, `${JSON.stringify(t)}: a quench shows no strip end`);
  }
  // a strip hears its End a, not the quench's controls; a quench the other way round
  const ev = [[0, 'on', 45, 1]], alike = (x, y) => x.every((v, i) => v === y[i]);
  const ising = stripP(controlsOf('A3')), quench = P({ ...controlsOf('A3'), probe: 'quench', cooling: 20, energy: 4 });
  assert.ok(alike(mono({ ...ising, cardyS: 2 }, ev, 0.2), mono(ising, ev, 0.2)), 'a strip: the quench\'s Cardy state changes nothing');
  assert.ok(!alike(mono({ ...ising, cardySA: 2 }, ev, 0.2), mono(ising, ev, 0.2)), 'a strip: End a free sounds otherwise');
  assert.ok(alike(mono({ ...quench, cardySA: 2 }, ev, 0.2), mono(quench, ev, 0.2)), 'a quench: End a changes nothing');
  assert.ok(!alike(mono({ ...quench, cardyS: 2 }, ev, 0.2), mono(quench, ev, 0.2)), 'a quench from free sounds otherwise');
  const orb = stripP({ theory: 'orbifold', radius: 2 });
  assert.ok(alike(mono({ ...orb, place: 'free', braneAt: 90, brane: 'neumann' }, ev, 0.2), mono(orb, ev, 0.2)), 'an orbifold strip: the quench\'s brane changes nothing');
  assert.ok(alike(mono({ ...orb, braneAtA: 90 }, ev, 0.2), mono(orb, ev, 0.2)), 'an orbifold strip: End a stuck at X = 0 has no position');
  assert.ok(!alike(mono({ ...orb, placeA: 'free', braneAtA: 90 }, ev, 0.2), mono(orb, ev, 0.2)), 'an orbifold strip: End a freed and moved sounds otherwise');
});

// ---- Channel: the S-dual channel (2dcft-engine.h Ring), the torus turned on its side ----
test('modular invariance over the S-dual channel\'s whole range: in every theory e^((β_L + β_R)c/24) Z, the partition function with its Casimir energy, is the same at (β_L, β_R) and at (4π²/β_L, 4π²/β_R), from 1/64 to 40 inverse gaps and turning either way, and ⟨Δ⟩ at β′ = 4π²/β is c/12 − (β/β′)(⟨Δ⟩ − c/12), its derivative', () => {
  for (const t of M.THEORIES) {
    const c = M.centralCharge(t);
    for (const R of ON_LINE.includes(t) ? [1, 1.3, 2.2, 5, 8] : [1]) {
      const g = M.gapOf(t, R);
      for (const bg of [1 / 64, 0.05, 0.2, 1, 3, 10, 40]) for (const omega of [0, 0.5, -0.9]) {
        const bp = bg / g, b = (TAU * TAU) / (bp * (1 - omega * omega)), what = `${t} R = ${R} β′Δ = ${bg} Ω = ${omega}`;
        const e = M.ensemble(t, R, b, omega), d = M.ensemble(t, R, bp, -omega);
        const lz = Math.log(e.Z) + 2 * b * c / 24, lzp = Math.log(d.Z) + 2 * bp * c / 24; // (β_L + β_R = 2β)
        assert.ok(Math.abs(lz - lzp) <= 1e-12 * Math.max(1, Math.abs(lz)), `${what}: ln Z ${lz} vs ${lzp}`);
        if (omega === 0) {
          const want = c / 12 - (b / bp) * (e.mean - c / 12);
          assert.ok(Math.abs(d.mean - want) <= 1e-7 * Math.abs(want) + 1e-15 * (1 + b / bp) * c, `${what}: ⟨Δ⟩′ ${d.mean} vs ${want}`); // (the two terms cancel cold)
        }
      }
    }
  }
});
// A ring's lines against levels (Δ, count, in units of the energy per unit Δ) weighed at β: each Δ's power
// 2ε·count·Δ e^(−βΔ)/Σ count·Δ e^(−βΔ), its own gap g on the note f; those fainter than faint·ε only checked to be levels;
// together they hold ε, less what is above the ear (20 kHz)
function againstLevels(ring, levels, beta, f, g, eps, what, faint = 1e-6) {
  const by = new Map();
  let all = 0, heard = 0;
  for (const { d, count } of levels) {
    const w = count * d * Math.exp(-beta * d);
    all += w;
    if ((f * d) / g < 20000) heard += w;
    if (d > 0) by.set(d.toFixed(8), (by.get(d.toFixed(8)) ?? 0) + w);
  }
  let held = 0;
  for (const l of ring.lines) {
    const k = ((l.f / f) * g).toFixed(8), w = by.get(k);
    assert.ok(w !== undefined, `${what}: a line at Δ = ${k} with no states`);
    held += (l.amp * l.amp) / 2;
    if (l.amp * l.amp < faint * eps) continue;
    near(l.amp * l.amp, (2 * eps * w) / all, 1e-5, `${what}: the line at Δ = ${k}`);
  }
  near(held, (eps * heard) / all, 1e-5, `${what}: the lines hold the strike's energy, less what is above the ear`);
}
test('S-dual, a heated ring plays the ring at β′ = 4π²/(β(1 − Ω²)), turning the other way (its states summed there), at the strike\'s energy: kT × kT′ = 1/(2πΔ_gap)², a hard strike cold and a soft one hot; at the self-dual β = 2π the two channels are one', () => {
  const f = 110;
  for (const [t, R] of [['circle', 1.618034], ['circle', 0.6], ['orbifold', 1.3], ['tetrahedral', 1], ['A3', 1], ['D5', 1], ['N3', 1]]) {
    const g = M.gapOf(t, R);
    for (const [eps, omega] of [[0.5, 0], [3, 0], [16, 0], [2, 0.4], [1, -0.6]]) {
      const what = `${t} R = ${R} ε = ${eps} Ω = ${omega}`, ring = M.ring({ theory: t, R, omega, f, eps, dual: true });
      const beta = M.solveBeta(t, R, eps * g, omega), want = (TAU * TAU) / (beta * (1 - omega * omega));
      assert.ok(ring.crossed, `${what}: crossed`);
      near(ring.direct, beta, 1e-9, `${what}: the strike's own β`);
      near(ring.beta, want, 1e-9, `${what}: β′`);
      if (omega === 0) near(M.ring({ theory: t, R, f, eps }).kT * ring.kT, 1 / (TAU * g) ** 2, 1e-9, `${what}: kT × kT′`);
      // its states at β′ and −Ω, each Δ's spins summed with e^(βΩ′s)
      const levels = M.states(t, R, 40, 200000).map((s) => ({ d: s.h + s.hb, count: s.count * Math.exp(-ring.beta * omega * (s.h - s.hb)) }));
      againstLevels(ring, levels, ring.beta, f, g, eps, what);
    }
    // the self-dual temperature: the strike whose β is 2π
    const eps = M.ensemble(t, R, TAU).mean / g, a = M.ring({ theory: t, R, f, eps }), b = M.ring({ theory: t, R, f, eps, dual: true });
    near(b.beta, TAU, 1e-9, `${t}: self-dual β`);
    for (const [i, l] of a.lines.entries()) { assert.equal(b.lines[i].key, l.key); near(b.lines[i].amp, l.amp, 1e-6, `${t} self-dual: a line`); }
  }
  // a hard strike is heard colder than a soft one, as a held note cools its dual heats; on a theory of a small gap held under 64 quanta
  assert.ok(M.ring({ theory: 'A3', eps: 16, dual: true }).kT < M.ring({ theory: 'A3', eps: 0.5, dual: true }).kT, 'hard cold, soft hot');
  for (const t of ['icosahedral', 'A26', 'E30']) { const r = M.ring({ theory: t, eps: 1e-7, dual: true }); assert.ok(r.kT <= 64 * (1 + 1e-12) && r.kT > 10, `${t}: kT′ ${r.kT}`); }
});
// boundary states on each kind of theory that has strips, as the quench controls name them
const DUAL_ENDS = [
  ['circle, Dirichlet', 'circle', 1.618034, {}], ['circle, Neumann', 'circle', 2.2, { neumann: true }],
  ['orbifold, fractional at 0', 'orbifold', 1.7, { at: 0 }], ['orbifold, bulk at 0.3', 'orbifold', 2, { at: 0.3 }],
  ['Ising, up', 'A3', 1, { r: 1, s: 1 }], ['Ising, free', 'A3', 1, { r: 1, s: 2 }], ['tricritical Ising (1, 2)', 'A4', 1, { r: 1, s: 2 }],
  ['Potts, free', 'D5', 1, { r: 1, s: 2 }], ['Potts, new', 'D5', 1, { r: 2, s: 2 }],
];
test('S-dual, a quench of B plays its open channel, the strip (B, B), at β̃ = 2π²/β, and a strip (a, a) its closed channel, the quench of a at 2π²/β̃, each with its own gap on the note and at the strike\'s energy (Cardy\'s condition: the same cylinder, its two directions swapped)', () => {
  const f = 110;
  for (const [what, t, R, B] of DUAL_ENDS) for (const eps of [0.5, 4]) {
    const gq = M.gapOf(t, R), gs = M.strip(t, R, B, B).gap;
    const q = M.quench({ theory: t, R, f, eps, boundary: B, dual: true }), bq = M.quenchBeta(t, R, eps * gq, B);
    assert.ok(q.crossed, `${what}: a quench crossed`);
    near(q.direct, bq, 1e-9, `${what} ε = ${eps}: the quench's β`);
    near(q.beta, Math.min((2 * Math.PI ** 2) / bq, 40 / gs), 1e-9, `${what} ε = ${eps}: β̃`); // (held under 40 inverse gaps)
    againstLevels(q, M.stripLines(t, R, 40, B, B), q.beta, f, gs, eps, `${what} ε = ${eps}, the quench as its strip`);
    const s = M.stripRing({ theory: t, R, f, eps, a: B, b: B, dual: true }), bs = M.stripBeta(t, R, eps * gs, B, B);
    assert.ok(s.crossed, `${what}: a strip crossed`);
    near(s.direct, bs, 1e-9, `${what} ε = ${eps}: the strip's β`);
    near(s.beta, Math.min((2 * Math.PI ** 2) / bs, 40 / gq), 1e-9, `${what} ε = ${eps}: the quench's`);
    againstLevels(s, M.quenchLines(t, R, 40, 200000, B).map((l) => ({ d: l.d, count: l.w })), s.beta, f, gq, eps, `${what} ε = ${eps}, the strip as its quench`);
  }
});
test('S-dual only where there is one: in the model under a flux off whole quanta, a mass, on a strip with two different ends or a quench with no strips (Ising × a minimal model), it plays the direct one, bit for bit; and in the engine the controls offer it only where there is one, where a ring takes no flux and a strip its end a at both ends', () => {
  const same = (a, b, what) => { assert.equal(b.crossed, false, `${what}: not crossed`); assert.deepEqual(b.lines, a.lines, what); };
  same(M.ring({ R: 1.3, eps: 3, flux: 0.3 }), M.ring({ R: 1.3, eps: 3, flux: 0.3, dual: true }), 'a flux');
  assert.ok(M.ring({ R: 1.3, eps: 3, flux: 1, dual: true }).crossed, 'a whole quantum of flux twists nothing');
  same(M.ring({ theory: 'A3', eps: 3, mass: 1 }), M.ring({ theory: 'A3', eps: 3, mass: 1, dual: true }), 'a mass');
  same(M.quench({ R: 1.3, eps: 3, flux: 0.3 }), M.quench({ R: 1.3, eps: 3, flux: 0.3, dual: true }), 'a quench under a flux');
  same(M.stripRing({ theory: 'A3', eps: 3, a: {}, b: { s: 3 } }), M.stripRing({ theory: 'A3', eps: 3, a: {}, b: { s: 3 }, dual: true }), 'up to down');
  same(M.stripRing({ R: 1.3, eps: 3, a: {}, b: { at: 0.2 } }), M.stripRing({ R: 1.3, eps: 3, a: {}, b: { at: 0.2 }, dual: true }), 'two branes apart');
  const ib = M.THEORIES.find((t) => ISINGS.includes(t));
  same(M.quench({ theory: ib, eps: 3 }), M.quench({ theory: ib, eps: 3, dual: true }), `${ib}: a quench`);
  // in the engine: the controls that have no dual play as Direct does
  const ev = [[0, 'on', 45, 1], [at(0.2), 'on', 52, 0.7]];
  const shows = (id, o) => GROUPS.flatMap((g) => g.params).find((q) => q.id === id).showIf(P(o));
  for (const o of [{ ...ISING, mass: 1.2 }, { ...DIRAC_FLUX, mass: 1, flux: 0.3 }, { ...theoryP('A3'), probe: 'energy' }, { ...theoryP(ib), probe: 'quench' }]) {
    const direct = mono(P(o), ev, 0.4);
    assert.ok(!shows('channel', o), `${JSON.stringify(o)}: no Channel`);
    assert.ok(mono(P({ ...o, channel: 'dual' }), ev, 0.4).every((v, i) => v === direct[i]), `${JSON.stringify(o)}: as Direct`);
  }
  // (what S-dual leaves out hides, and does nothing: the sound jumps where Channel is switched, and nowhere on a slider)
  for (const [o, more, hidden] of [[theoryP('circle'), { flux: 0.3 }, 'flux'], [stripP(controlsOf('A3')), { cardySB: 3 }, 'cardySB'], [stripP({ theory: 'orbifold', braneA: 'neumann' }), { placeB: 'pi' }, 'placeB'], [stripP({}), { braneAtB: 60 }, 'braneAtB']]) {
    const dual = P({ ...o, channel: 'dual' }), plain = mono(dual, ev, 0.4), direct = mono(P(o), ev, 0.4);
    assert.ok(shows(hidden, o) && !shows(hidden, dual), `${hidden}: hidden in S-dual`);
    assert.ok(mono({ ...dual, ...more }, ev, 0.4).every((v, i) => v === plain[i]), `${hidden}: does nothing there`);
    assert.ok(plain.some((v, i) => v !== direct[i]), `${hidden}: S-dual plays`);
  }
});
test('S-dual in the engine: a key\'s ring sounds the model\'s dual lines (within 0.5 dB), its lightest the note, at the strike\'s power; a quench sounds its strip and a strip (a, a) its quench, mono; Channel switched while a note rings moves it to the other channel', () => {
  const f = keyFreq(45), eps = 4 * Math.exp(-0.4 / 20);
  const cases = [
    ['circle at the golden ratio', P({ radius: 1.618034, channel: 'dual', cooling: 20, energy: 4 }), () => M.ring({ R: 1.618034, f, eps, dual: true })],
    ['tetrahedral, soft', P({ ...theoryP('tetrahedral'), channel: 'dual', cooling: 20, energy: 0.5 }), () => M.ring({ theory: 'tetrahedral', f, eps: 0.5 * Math.exp(-0.4 / 20), dual: true })],
    ['a quench of the circle', P({ radius: 1.618034, probe: 'quench', channel: 'dual', cooling: 20, energy: 4 }), () => M.quench({ R: 1.618034, f, eps, dual: true })],
    ['an Ising strip free to free', stripP({ ...controlsOf('A3'), cardySA: 2, cardySB: 2, channel: 'dual' }), () => M.stripRing({ theory: 'A3', f, eps, a: { r: 1, s: 2 }, b: { r: 1, s: 2 }, dual: true })],
  ];
  for (const [what, params, model] of cases) {
    const [x, y] = play({ ...params, pickupR: 60 }, [[0, 'on', 45, 1]], 0.7), ring = model();
    assert.ok(ring.crossed, `${what}: crossed`);
    const lowest = ring.lines.reduce((m, l) => (l.f < m.f ? l : m));
    if (what !== 'an Ising strip free to free') assert.ok(Math.abs(cents(lowest.f, f)) < 1e-6, `${what}: the lowest line is the note`);
    if (what !== 'circle at the golden ratio' && what !== 'tetrahedral, soft') assert.ok(x.every((v, i) => v === y[i]), `${what}: both pickups hear the same`);
    const clear = ring.lines.filter((l) => ring.lines.every((m) => m === l || Math.abs(m.f - l.f) > 20)).sort((p, q) => q.amp - p.amp).slice(0, 6);
    for (const l of clear.filter((l) => l.amp > 0.02 * clear[0].amp)) {
      const got = phasor(x, l.f, 0.1, 0.7).amp / OUT;
      assert.ok(Math.abs(20 * Math.log10(got / l.amp)) < 0.5, `${what}: the line at ${(l.f / f).toFixed(3)} × the note: ${got.toFixed(4)} vs ${l.amp.toFixed(4)}`);
    }
    const held = ring.lines.reduce((s, l) => s + (l.amp * l.amp) / 2, 0) / (params.energy * Math.exp(-0.4 / 20));
    const want = OUT * OUT * params.energy * 20 * (Math.exp(-0.1 / 20) - Math.exp(-0.6 / 20)) / 0.5 * held;
    assert.ok(Math.abs(dB(power(x, 0.1, 0.6) / want)) < 0.3, `${what}: power ${dB(power(x, 0.1, 0.6) / want).toFixed(2)} dB`);
  }
  // a hard strike on the circle at R = 1: direct, a crowd of lines; switched to S-dual while it rings, its note alone
  const ev = [[0, 'on', 45, 1], [at(0.5), 'param', 'channel', 'dual']], x = mono(P({ radius: 1, cooling: 20, energy: 8 }), ev, 1.2);
  const share = (a, b) => phasor(x, f, a, b).amp ** 2 / (2 * power(x, a, b));
  assert.ok(share(0.1, 0.45) < 0.5 && share(0.7, 1.2) > 0.99, `direct ${share(0.1, 0.45).toFixed(3)}, then S-dual ${share(0.7, 1.2).toFixed(3)} of the power on the note`);
});

// ---- Gauge: the circle gauged part of the way to its orbifold (2dcft-gauge.h) ----
// the mixture's states, the circle's (1 − g) and the orbifold's g of each, each Δ's spins summed with e^(βΩs)
const mixedLevels = (R, g, beta, omega, D = 40) => [['circle', 1 - g], ['orbifold', g]].flatMap(([t, w]) =>
  M.states(t, R, D, 400000).map((s) => ({ d: s.h + s.hb, s: s.h - s.hb, count: w * s.count * Math.exp(beta * omega * (s.h - s.hb)) })));
test('Gauge: the circle gauged g of the way is the mixture (1 − g) Z_circle + g Z_orbifold, the Z₂ gauge field\'s three twisted bundles weighed by g (Ginsparg): its Z and ⟨Δ⟩ against the two theories\' states (to 1e-8), turning too, its −∂⟨Δ⟩/∂β against a difference (1e-5) and β from ⟨Δ⟩ back (1e-9); modular invariant at every g, e^(β/12) Z the same at β and 4π²/β (1e-12); 0 the circle and 1 the orbifold, bit for bit; and at R = 1 the orbifold is the circle at R = 2', () => {
  for (const R of [1, 1.3, 1.618034, 2.5]) for (const beta of [1, 3, 8]) for (const omega of [0, 0.4]) for (const g of [0.3, 0.7]) {
    const what = `R = ${R} β = ${beta} Ω = ${omega} g = ${g}`, e = M.gauge.ensemble(R, beta, omega, g);
    let Z = 0, mean = 0;
    for (const l of mixedLevels(R, g, beta, omega, 60)) { const w = l.count * Math.exp(-beta * l.d); Z += w; mean += w * l.d; }
    near(e.Z, Z, 1e-8, `${what}: Z`);
    near(e.mean, mean / Z, 1e-8, `${what}: ⟨Δ⟩`);
    const h = 1e-5 * beta, slope = -(M.gauge.ensemble(R, beta + h, omega, g).mean - M.gauge.ensemble(R, beta - h, omega, g).mean) / (2 * h);
    near(e.slope, slope, 1e-5, `${what}: −∂⟨Δ⟩/∂β`);
    near(M.gauge.beta(R, e.mean, omega, g), beta, 1e-9, `${what}: β back`);
  }
  for (const R of [1, 1.7, 3]) for (const b of [0.7, 2, 5]) for (const g of [0, 0.25, 0.6, 1]) {
    const bp = (TAU * TAU) / b, lz = Math.log(M.gauge.ensemble(R, b, 0, g).Z) + b / 12, lzp = Math.log(M.gauge.ensemble(R, bp, 0, g).Z) + bp / 12;
    assert.ok(Math.abs(lz - lzp) <= 1e-12 * Math.max(1, Math.abs(lz)), `R = ${R} β = ${b} g = ${g}: modular, ${lz} vs ${lzp}`);
  }
  for (const [g, t] of [[0, 'circle'], [1, 'orbifold']]) for (const omega of [0, 0.5]) {
    const a = M.gauge.ensemble(1.4, 2, omega, g), b = M.ensemble(t, 1.4, 2, omega);
    for (const k of ['Z', 'mean', 'slope']) assert.equal(a[k], b[k], `g = ${g} is the ${t}: ${k}`);
  }
  for (const beta of [0.5, 2, 6]) near(M.gauge.ensemble(1, beta, 0, 1).Z, M.ensemble('circle', 2, beta).Z, 1e-13, `β = ${beta}: the orbifold at R = 1 is the circle at R = 2`);
});
test('Gauge: its fixed lines are the circle\'s and its orbifold\'s, one line each Δ: the oscillators\' tower at whole Δ in both, the twisted sectors at ⅛ + k on the orbifold alone (two at ⅛, σ at each fixed point); a gauged ring plays the mixture\'s states, each line\'s share (to 1e-5) at the strike\'s energy, turning and S-dual too, the note on the circle\'s lightest; at g = 0 it is the circle bit for bit, and it holds no flux or mass', () => {
  const lines = M.gauge.lines(6), c = M.fixedLines('circle', 6), o = M.fixedLines('orbifold', 6);
  for (const l of lines) {
    const twisted = Math.abs(l.d - Math.round(l.d)) > 1e-9;
    if (twisted) { near(l.d - Math.floor(l.d), 0.125, 1e-12, `Δ = ${l.d}: ⅛ + k`); assert.equal(l.circle, 0, `Δ = ${l.d}: on the orbifold alone`); }
    assert.equal(l.circle, c.find((x) => Math.abs(x.d0 - l.d) < 1e-9)?.count ?? 0, `Δ = ${l.d}: the circle's states`);
    assert.equal(l.orbifold, o.find((x) => Math.abs(x.d0 - l.d) < 1e-9)?.count ?? 0, `Δ = ${l.d}: the orbifold's states`);
  }
  assert.equal(lines.length, new Set([...c, ...o].map((x) => x.d0.toFixed(9))).size, 'one line each Δ');
  assert.deepEqual(lines.slice(1, 4).map((l) => [l.d, l.circle, l.orbifold]), [[0.125, 0, 2], [1, 2, 0], [1.125, 0, 6]], 'σ twice, ∂X and ∂̄X odd, τ and its partners');
  const f = 110;
  for (const [R, eps, omega, g, dual] of [[1.2, 1, 0, 0.3, false], [1.618034, 2, 0.4, 0.6, false], [2.5, 0.6, 0, 1, false], [1.1, 6, 0, 0.5, true], [1.3, 4, -0.3, 0.8, true]]) {
    const what = `R = ${R} ε = ${eps} Ω = ${omega} g = ${g}${dual ? ' S-dual' : ''}`, ring = M.ring({ R, omega, f, eps, gauge: g, dual });
    const gap = M.gapOf('circle', R), beta = M.gauge.beta(R, eps * gap, omega, g);
    near(ring.direct, beta, 1e-9, `${what}: the strike's β`);
    assert.equal(ring.crossed, dual, `${what}: crossed`);
    const om = dual ? -omega : omega;
    if (dual) near(ring.beta, (TAU * TAU) / (beta * (1 - omega * omega)), 1e-9, `${what}: β′`);
    againstLevels(ring, mixedLevels(R, g, ring.beta, om), ring.beta, f, gap, eps, what);
  }
  const base = { R: 1.3, omega: 0.3, f, eps: 3 };
  assert.deepEqual(M.ring({ ...base, gauge: 0 }), M.ring(base), 'g = 0: the circle');
  assert.deepEqual(M.ring({ ...base, gauge: 0.4, flux: 0.3 }), M.ring({ ...base, gauge: 0.4 }), 'no flux');
  assert.deepEqual(M.ring({ ...base, R: Math.SQRT2, gauge: 0.4, mass: -1 }), M.ring({ ...base, R: Math.SQRT2, gauge: 0.4 }), 'no mass');
});
test('Gauge in the engine: a key struck under it sounds the mixture\'s lines (within 0.5 dB) at the strike\'s power, the twisted ground state two octaves under the note at R = 1; every Probe heats it, and it takes no flux, mass or slide of either (bit for bit); moved while the note rings, it glides the twisted lines in; it is a family of its own, whose controls have no Flux, Mass, Shape or Probe, and which plays the circle at Gauge 0 (bit for bit)', () => {
  const f = keyFreq(45), eps = 4 * Math.exp(-0.4 / 20);
  for (const [what, o, model] of [
    ['R = 1, halfway', { theory: 'gauged', radius: 1, gauge: 0.5 }, () => M.ring({ R: 1, f, eps, gauge: 0.5 })],
    ['the golden ratio, the orbifold, turning', { theory: 'gauged', radius: 1.618034, gauge: 1, rotation: 0.3 }, () => M.ring({ R: 1.618034, f, eps, omega: 0.3, gauge: 1 })],
  ]) {
    const params = P({ ...o, cooling: 20, energy: 4 }), x = mono(params, [[0, 'on', 45, 1]], 0.7), ring = model();
    const clear = ring.lines.filter((l) => ring.lines.every((m) => m === l || Math.abs(m.f - l.f) > 20)).sort((p, q) => q.amp - p.amp).slice(0, 6);
    for (const l of clear.filter((l) => l.amp > 0.02 * clear[0].amp)) {
      const got = phasor(x, l.f, 0.1, 0.7).amp / OUT;
      assert.ok(Math.abs(20 * Math.log10(got / l.amp)) < 0.5, `${what}: the line at ${(l.f / f).toFixed(3)} × the note: ${got.toFixed(4)} vs ${l.amp.toFixed(4)}`);
    }
    const held = ring.lines.reduce((s, l) => s + (l.amp * l.amp) / 2, 0) / eps;
    const want = OUT * OUT * 4 * 20 * (Math.exp(-0.1 / 20) - Math.exp(-0.6 / 20)) / 0.5 * held;
    assert.ok(Math.abs(dB(power(x, 0.1, 0.6) / want)) < 0.3, `${what}: power ${dB(power(x, 0.1, 0.6) / want).toFixed(2)} dB`);
  }
  assert.ok(M.ring({ R: 1, f, eps: 1, gauge: 0.5 }).lines.some((l) => Math.abs(cents(l.f, f / 4)) < 1e-6), 'R = 1: σ two octaves under the note');
  const ev = [[0, 'on', 45, 1], [at(0.1), 'on', 52, 0.7]], gauged = mono(P({ theory: 'gauged', radius: 1.3, gauge: 0.4 }), ev, 0.4);
  for (const o of [{ probe: 'energy' }, { probe: 'quench' }, { flux: 0.3 }, { slideTo: 'flux' }, { shape: 'strip' }]) {
    assert.ok(mono(P({ theory: 'gauged', radius: 1.3, gauge: 0.4, ...o }), ev, 0.4).every((v, i) => v === gauged[i]), `${JSON.stringify(o)}: as plain heat`);
  }
  const dirac = mono(P({ theory: 'gauged', radius: Math.SQRT2, gauge: 0.4 }), ev, 0.4);
  assert.ok(mono(P({ theory: 'gauged', radius: Math.SQRT2, gauge: 0.4, criticality: 'mass', mass: -1 }), ev, 0.4).every((v, i) => v === dirac[i]), 'no mass');
  const none = mono(P({ theory: 'gauged', radius: 1.3 }), ev, 0.4), circle = mono(P({ radius: 1.3 }), ev, 0.4), other = mono(P({ radius: 1.3, gauge: 0.4 }), ev, 0.4);
  assert.ok(none.every((v, i) => v === circle[i]), 'Gauge 0: the circle');
  assert.ok(other.every((v, i) => v === circle[i]), 'and the circle has none');
  // Gauge up from 0 while a note rings at R = 1: σ, two octaves under, comes in
  const x = mono(P({ theory: 'gauged', radius: 1, cooling: 20, energy: 2 }), [[0, 'on', 45, 1], [at(0.5), 'param', 'gauge', 1]], 1.2);
  const sigma = (a, b) => phasor(x, f / 4, a, b).amp ** 2 / (2 * power(x, a, b));
  assert.ok(sigma(0.1, 0.45) < 1e-6 && sigma(0.7, 1.2) > 0.01, `σ's share: ${sigma(0.1, 0.45).toExponential(2)}, then ${sigma(0.7, 1.2).toFixed(3)}`);
  const show = (id, o) => GROUPS.flatMap((g) => g.params).find((q) => q.id === id).showIf(P(o));
  for (const gauge of [0, 0.2, 1]) {
    for (const id of ['flux', 'mass', 'shape', 'probe']) assert.ok(!show(id, { theory: 'gauged', gauge }), `Gauge ${gauge}: no ${id}`);
    assert.deepEqual(slideTargets(P({ theory: 'gauged', radius: Math.SQRT2, gauge })), ['spin'], `Gauge ${gauge}: a slide only turns it`);
  }
  assert.ok(show('gauge', { theory: 'gauged' }) && !show('gauge', {}) && !show('gauge', { theory: 'orbifold' }) && !show('gauge', theoryP('A3')), 'Gauge on its family alone');
});
// ---- A quench's light cone (Light cone: 2dcft-engine.cpp quenchCorrelation) ----
// the two pickups' correlation over [a, b) s, ΣLR/√(ΣL² ΣR²)
const correlation = ([L, R], a, b) => {
  let lr = 0, ll = 0, rr = 0;
  for (let i = Math.round(a * FS); i < Math.round(b * FS); i++) { lr += L[i] * R[i]; ll += L[i] * L[i]; rr += R[i] * R[i]; }
  return lr / Math.sqrt(ll * rr);
};
test('a quench\'s light cone: pickups apart start out of step and come into it as the slowed front reaches them, at t* = Tθ/π (θ the shorter way round), halfway there at t* and in step after; sooner the closer they are, over longer the softer the quench; a restrike starts it again; the pickups together, Light cone at 0 and the S-dual channel hear the two alike, bit for bit; the lines keep their power; the control shows under a quench as struck alone', () => {
  const Q = (o) => P({ probe: 'quench', radius: 1.618034, energy: 8, cooling: 20, ...o }), ev = [[0, 'on', 45, 1]];
  // opposite (θ = π, t* = T): out of step before, halfway at t*, in step after
  const far = play(Q({ pickupL: 90, pickupR: 90, lightCone: 1.5 }), ev, 2.4);
  assert.ok(Math.abs(correlation(far, 0.05, 1)) < 0.4 && correlation(far, 1.95, 2.4) > 0.99, `opposite: ${correlation(far, 0.05, 1).toFixed(2)} before, ${correlation(far, 1.95, 2.4).toFixed(3)} after`);
  const mid = correlation(far, 1.4, 1.6);
  assert.ok(mid > 0.25 && mid < 0.8, `at t*: ${mid.toFixed(2)}`);
  // 60° apart: t* = T/3, in step by the time the opposite pair is still out of it
  const close = play(Q({ pickupL: 30, pickupR: 30, lightCone: 1.5 }), ev, 1.2);
  assert.ok(correlation(close, 0.8, 1.2) > 0.99 && Math.abs(correlation(far, 0.8, 1.2)) < 0.4, `60° in step at 0.8 s (${correlation(close, 0.8, 1.2).toFixed(3)}), opposite not (${correlation(far, 0.8, 1.2).toFixed(2)})`);
  // 300° through the strike point is 60° the other way: the same, bit for bit
  const round = play(Q({ pickupL: 150, pickupR: 150, lightCone: 1.5 }), ev, 1.2);
  assert.ok(round.every((x, c) => x.every((v, i) => v === close[c][i])), 'the shorter way round');
  // a soft quench's front is wider (τ₀ longer): further from in step just after t* = 1 s
  const front = (o) => correlation(play(P({ probe: 'quench', theory: 'minimal', series: 'A', m: 3, cooling: 20, pickupL: 90, pickupR: 90, lightCone: 1, ...o }), ev, 1.4), 1.1, 1.3);
  assert.ok(front({ energy: 1 }) < front({ energy: 16 }) - 0.1, `soft ${front({ energy: 1 }).toFixed(2)}, hard ${front({ energy: 16 }).toFixed(2)} just after t*`);
  // a restrike lets it go again: out of step at once
  const again = play(Q({ pickupL: 90, pickupR: 90, lightCone: 1 }), [[0, 'on', 45, 1], [at(1.6), 'on', 45, 1]], 2.4);
  assert.ok(correlation(again, 1.3, 1.55) > 0.99 && Math.abs(correlation(again, at(1.6) + 0.05, 2.3)) < 0.4, `restruck: ${correlation(again, 1.3, 1.55).toFixed(3)}, then ${correlation(again, at(1.6) + 0.05, 2.3).toFixed(2)}`);
  // the lines keep their power: the left pickup's sound as with the pickups together, within 0.5 dB, over its first second
  const together = play(Q({ pickupL: 0, pickupR: 0, lightCone: 1.5 }), ev, 2.4);
  assert.ok(Math.abs(dB(power(far[0], 0.05, 1) / power(together[0], 0.05, 1))) < 0.5, `power: ${dB(power(far[0], 0.05, 1) / power(together[0], 0.05, 1)).toFixed(2)} dB`);
  // in step throughout, and alike: together, at v, S-dual
  const same = (x, y) => x.every((c, k) => c.every((v, i) => v === y[k][i]));
  assert.ok(together[0].every((v, i) => v === together[1][i]), 'together: alike');
  assert.ok(same(play(Q({ pickupL: 90, pickupR: 90, lightCone: 0 }), ev, 2.4), together), 'at v: as together');
  const dual = (o) => play(Q({ channel: 'dual', pickupL: 90, pickupR: 90, ...o }), ev, 1);
  assert.ok(same(dual({ lightCone: 1.5 }), dual({ lightCone: 0 })), 'S-dual: no light cone');
  const show = (o) => GROUPS.flatMap((g) => g.params).find((q) => q.id === 'lightCone').showIf(P(o));
  assert.ok(show({ probe: 'quench' }) && !show({}) && !show({ probe: 'energy' }) && !show({ probe: 'quench', channel: 'dual' }) && !show({ probe: 'quench', shape: 'strip' }) && !show({ probe: 'quench', theory: 'isolated', isolated: 'icosahedral' }), 'Light cone under a quench as struck alone');
});
// ---- The Rational lock: the Radius dwells on the rational radii ----
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
test('the circle and the orbifold are rational at R² = p/q: chiral states (h̄ = 0) beyond the vacuum\'s p(h) descendants first appear at h = pq (two on the circle, their even sum on the orbifold), none at an irrational R² nearby; every h and h̄ is a whole number over 4pq', () => {
  const pt = [1];
  for (let n = 1; n <= 40; n++) { let s = 0; for (let k = 1; ; k++) { const g1 = (k * (3 * k - 1)) / 2, g2 = (k * (3 * k + 1)) / 2, sg = k % 2 ? 1 : -1; if (g1 > n) break; s += sg * pt[n - g1]; if (g2 <= n) s += sg * pt[n - g2]; } pt.push(s); }
  // the vacuum's chiral descendants: p(h) on the circle; on the orbifold the even ones, Σ over partitions with an even number of parts
  const even = [1]; // ∏ 1/(1 − q^k) evened: (p(n) + c_n)/2 with c_n from ∏ 1/(1 + q^k)
  { const c = new Array(41).fill(0); c[0] = 1; for (let k = 1; k <= 40; k++) for (let n = k; n <= 40; n++) c[n] -= c[n - k]; for (let n = 1; n <= 40; n++) even.push((pt[n] + c[n]) / 2); }
  const chiral = (t, R, h) => M.states(t, R, h + 0.5).filter((st) => Math.abs(st.hb) < 1e-9 && Math.abs(st.h - h) < 1e-9).reduce((a, st) => a + st.count, 0);
  for (const [p, q] of [[1, 1], [2, 1], [3, 2], [4, 1], [5, 2], [7, 3]]) {
    const R = Math.sqrt(p / q), pq = p * q;
    for (const [t, vac, extra] of [['circle', pt, 2], ['orbifold', even, 1]]) {
      for (let h = 1; h < pq; h++) assert.equal(chiral(t, R, h), vac[h], `${t} R² = ${p}/${q}: h = ${h}, only the vacuum's`);
      assert.equal(chiral(t, R, pq), vac[pq] + extra, `${t} R² = ${p}/${q}: h = pq = ${pq}, ${extra} more`);
      assert.equal(chiral(t, R * 1.0007, pq), vac[pq], `${t} R² = ${p}/${q} × 1.0014: none more`);
    }
    for (const st of M.states('circle', R, 6)) for (const x of [st.h, st.hb]) assert.ok(Math.abs(4 * pq * x - Math.round(4 * pq * x)) < 1e-7, `R² = ${p}/${q}: ${x} × 4pq is whole`);
  }
});
test('the Rational lock holds every R² = p/q (lowest terms) with 2pq primaries ≤ N in reach and always plays one of them, stepping up the knob\'s travel and never between, keeps T-duality, and is the knob itself when off', () => {
  for (const N of [2, 4, 12, 24, 64, 128]) {
    const want = [];
    for (let p = 1; 2 * p <= N; p++) for (let q = 1; 2 * p * q <= N; q++) if (gcd(p, q) === 1 && p / q <= 64 && q / p <= 64) want.push(`${p}/${q}`);
    const got = M.rationals(N).map(({ p, q }) => `${p}/${q}`);
    assert.deepEqual([...got].sort(), [...want].sort(), `N = ${N}: the rationals held`);
    const vals = M.rationals(N).map(({ p, q }) => p / q);
    assert.ok(vals.every((v, i) => i === 0 || v > vals[i - 1]), `N = ${N}: in increasing order`);
    // each is played at its own radius on the knob, and a little either side of it
    for (const { p, q } of M.rationals(N)) {
      const R = Math.sqrt(p / q);
      for (const K of [R, R * 1.0005, R / 1.0005]) near(M.lockedRadius(K, N) ** 2, p / q, 1e-12, `N = ${N}: knob ${K} onto R² = ${p}/${q}`);
    }
    // over the whole travel (8000 steps of the knob, log): always on a rational held, never back, and the
    // Radius readout names the one the engine plays
    const held = new Set(got);
    let last = 0;
    const du = Math.log(64) / 8000;
    for (let i = 0; i <= 8000; i++) {
      const K = 0.125 * Math.exp(i * du), R2 = M.lockedRadius(K, N) ** 2, r = lockedRational(K, N);
      assert.ok(held.has(`${r.p}/${r.q}`), `N = ${N}: knob ${K}: the readout's ${r.p}/${r.q} is held`);
      near(R2, r.p / r.q, 1e-12, `N = ${N}: knob ${K}: the engine plays the readout's R² = ${r.p}/${r.q}`);
      assert.ok(R2 >= last * (1 - 1e-12), `N = ${N}: never back (knob ${K})`); last = R2;
    }
    for (const K of [0.3, 0.77, 1.1, 1.618034, 2.9, 5.5]) near(M.lockedRadius(1 / K, N), 1 / M.lockedRadius(K, N), 1e-12, `N = ${N}: T-dual at ${K}`);
  }
  // the simpler a rational, the more of the knob it holds: at N = 24, R = 1 (2 primaries) holds out to where it
  // meets 4/3 and 3/4 (24 each), 12/13 of the way to them
  for (const K of [0.88, 1.14]) near(M.lockedRadius(K, 24), 1, 1e-12, `N = 24: knob ${K} still on R = 1`);
  for (const [K, R2] of [[0.87, 3 / 4], [1.15, 4 / 3]]) near(M.lockedRadius(K, 24) ** 2, R2, 1e-12, `N = 24: knob ${K} on R² = ${R2}`);
  for (const K of [0.125, 0.4, 1, 1.618034, 3.3, 8]) near(M.lockedRadius(K, 0), K, 1e-14, `off: ${K}`);
});
test('the theory controls name the same theory on the page as in the engine, at the same radius: every family, every place of its sliders and lists, every theory reached; each family that runs across c = 1 has its c, and meets c = 1 on the orbifold line', () => {
  const combos = [{ theory: 'circle' }, { theory: 'orbifold' }, ...ISOLATED.map(([isolated]) => ({ theory: 'isolated', isolated })), { theory: 'tt' }];
  for (const series of ['A', 'D', 'E']) for (let m = 3; m <= 30; m++) combos.push({ theory: 'minimal', series, m }, { theory: 'ising', series, m });
  for (let m = 3; m <= 30; m++) combos.push({ theory: 'superconformal', m });
  for (let k = 2; k <= 9; k++) combos.push({ theory: 'parafermions', k });
  for (let p = 4; p <= 6; p++) combos.push({ theory: 'w3', p });
  for (let ck = 1; ck <= 4; ck++) for (let cl = 1; cl <= 28; cl++) combos.push({ theory: 'coset', ck, cl });
  for (const [below] of MINIMALS) combos.push({ theory: 'allBelow', below });
  for (const [one] of C1_LIST) combos.push({ theory: 'allOne', one });
  for (const [above] of KNOWN) combos.push({ theory: 'allAbove', above });
  const bL = new Float32Array(BL), bR = new Float32Array(BL), seen = new Set();
  for (const c of combos) {
    const e = new Engine(FS);
    let got = null;
    e.post = (msg) => { if (msg.type === 'frame' && msg.rings.length) got = msg.rings[0]; };
    try {
      e.setParams(P({ ...c, radius: 2.7 })); e.noteOn(57, 0.7);
      for (let b = 0; b < 40 && !got; b++) e.process(bL, bR, BL);
    } finally { e.destroy?.(); }
    const want = member(P(c));
    assert.equal(got.theory, want.id, JSON.stringify(c));
    if (want.id === 'circle' || want.id === 'orbifold') near(got.R, radiusOf(P({ ...c, radius: 2.7 })), 1e-6, `${JSON.stringify(c)}: its radius`); // (a frame's numbers are single precision)
    if (!want.R) assert.deepEqual(theoryId(P(controlsOf(want.id))), want.id, `${want.id}: its controls name it`);
    seen.add(want.id);
  }
  assert.equal(seen.size, M.THEORIES.length, 'every theory is reached');
  // each family's members: their c the engine's; at c = 1, a point of the orbifold line (Ising², the orbifold at √2)
  for (const [family, list] of Object.entries(SERIES)) for (const { controls, c: [n, d] } of list) {
    const { id, R } = member(P({ theory: family, ...controls }));
    near(M.centralCharge(id), n / d, 1e-12, `${family} ${JSON.stringify(controls)}: c = ${n}/${d}`);
    if (n === d) assert.ok((id === 'orbifold' && R > 1) || id === 'IA3', `${family} ${JSON.stringify(controls)} at c = 1: on the orbifold line`);
  }
  near(member(P({ theory: 'parafermions', k: 4 })).R, Math.sqrt(3), 1e-15, 'ℤ₄: √3');
  near(member(P({ theory: 'superconformal', m: 4 })).R, Math.sqrt(6), 1e-15, 'N = 1 at m = 4: √6');
  // a series without a model at the m set plays the nearest it has, and the m readout names it; the coset's l the
  // largest under c = 3/2
  const params = GROUPS.flatMap((g) => g.params), m = params.find((p) => p.id === 'm'), l = params.find((p) => p.id === 'cl');
  for (const [o, want] of [[{ theory: 'minimal', series: 'E', m: 3 }, 'm = 11'], [{ theory: 'minimal', series: 'E', m: 15 }, 'm = 17'], [{ theory: 'minimal', series: 'E', m: 24 }, 'm = 29'], [{ theory: 'minimal', series: 'D', m: 3 }, 'm = 5'], [{ theory: 'minimal', series: 'A', m: 3 }, 'm = 3'],
    [{ theory: 'superconformal', series: 'D', m: 3 }, 'm = 3'], [{ theory: 'ising', series: 'A', m: 3 }, 'm = 3'], [{ theory: 'ising', series: 'D', m: 3 }, 'm = 5'], [{ theory: 'ising', series: 'E', m: 13 }, 'm = 12']]) {
    assert.equal(m.fmt(o.m, P(o)), want, JSON.stringify(o));
  }
  for (const [o, want] of [[{ ck: 4, cl: 10 }, 'l = 3'], [{ ck: 3, cl: 28 }, 'l = 4'], [{ ck: 2, cl: 28 }, 'l = 28'], [{ ck: 1, cl: 1 }, 'l = 1']]) assert.equal(l.fmt(o.cl, P({ theory: 'coset', ...o })), want, JSON.stringify(o));
  assert.equal(m.fmt(7), 'm = 7', 'without the other settings: the knob\'s');
});
test('the All entries list every theory of their range once, in order of c: All 0 < c < 1 the sixty minimal models, All c = 1 the circle, the orbifold, T, O and I, All 1 < c < 3/2 every known one past c = 1, each a member of the families that run across it, with its c the engine\'s', () => {
  const c = (id) => M.centralCharge(id), all = M.THEORIES, gcdOf = (a, b) => (b ? gcdOf(b, a % b) : a);
  const range = (list, lo, hi) => {
    const ids = list.map(([id]) => id);
    assert.equal(new Set(ids).size, ids.length, 'once each');
    assert.deepEqual([...ids].sort(), all.filter((t) => c(t) > lo + 1e-12 && c(t) < hi - 1e-12).sort(), `every theory with ${lo} < c < ${hi}`);
    for (let i = 1; i < ids.length; i++) assert.ok(c(ids[i]) >= c(ids[i - 1]) - 1e-12, `${ids[i - 1]}, then ${ids[i]}: in order of c`);
  };
  range(MINIMALS, 0, 1);
  range(KNOWN, 1, 1.5);
  assert.deepEqual(C1_LIST.map(([id]) => id), all.filter((t) => Math.abs(c(t) - 1) < 1e-12 && t !== 'IA3'), 'c = 1: the two lines and T, O, I (Ising² is the orbifold at √2)');
  const members = new Set(Object.entries(SERIES).flatMap(([family, list]) => list.map(({ controls }) => member(P({ theory: family, ...controls })).id)));
  for (const [id, name, [n, d]] of KNOWN) {
    near(c(id), n / d, 1e-12, `${name}: c`);
    assert.ok(members.has(id), `${name}: a member of a family`);
    const g = gcdOf(n, d);
    assert.ok(name.endsWith(`c = ${d / g === 1 ? n / g : `${n / g}/${d / g}`}`), `${name}: its c in its name`);
  }
  // a named theory chosen with an All entry on show stays in it where its c is in range, else goes to its first family
  for (const [key, shown, want] of [['ising', 'allBelow', { theory: 'allBelow', below: 'A3' }], ['potts', 'allBelow', { theory: 'allBelow', below: 'D5' }],
    ['dirac', 'allOne', { theory: 'allOne', one: 'circle', radius: Math.SQRT2 }], ['potts4', 'allOne', { theory: 'allOne', one: 'orbifold', radius: 2 }], ['icosahedral', 'allOne', { theory: 'allOne', one: 'icosahedral' }],
    ['z4', 'allOne', { theory: 'allOne', one: 'orbifold', radius: Math.sqrt(3) }], ['ising2', 'allOne', { theory: 'allOne', one: 'orbifold', radius: Math.SQRT2 }],
    ['z5', 'allAbove', { theory: 'allAbove', above: 'Z5' }], ['tt', 'allAbove', { theory: 'allAbove', above: 'TT' }], ['ising', 'allAbove', { theory: 'minimal', series: 'A', m: 3 }]]) {
    const got = namedControls(key, P({ theory: shown }));
    assert.deepEqual(got, want, `${key} with ${shown} on show`);
    assert.equal(namedOf(P(got)), key, `${key}: named back`);
  }
});
test('the Named theory list: each name\'s controls, in every family it is in, play one theory in the engine, and the list names it back; choosing one stays in the family on show where it can, and turns the lock off only where it would move the radius', () => {
  const bL = new Float32Array(BL), bR = new Float32Array(BL);
  const played = (o) => {
    const e = new Engine(FS);
    let got = null;
    e.post = (msg) => { if (msg.type === 'frame' && msg.rings.length) got = msg.rings[0]; };
    try { e.setParams(P(o)); e.noteOn(57, 0.7); for (let b = 0; b < 40 && !got; b++) e.process(bL, bR, BL); } finally { e.destroy?.(); }
    // (Ising² is the orbifold at √2, and the orbifold at R = 1 the circle at 2; a frame's numbers are single precision)
    if (got.theory === 'IA3') return { theory: 'orbifold', R: Math.SQRT2.toFixed(5) };
    if (got.theory === 'orbifold' && Math.abs(got.R - 1) < 1e-6) return { theory: 'circle', R: '2.00000' };
    return got.theory === 'orbifold' || got.theory === 'circle' ? { theory: got.theory, R: got.R.toFixed(5) } : { theory: got.theory };
  };
  for (const [key, name, ...at] of NAMED_THEORIES) {
    const first = played(at[0]);
    for (const c of at) {
      assert.equal(namedOf(P(c)), key, `${name}: ${JSON.stringify(c)}`);
      assert.deepEqual(played(c), first, `${name}: ${JSON.stringify(c)} plays what ${JSON.stringify(at[0])} does`);
      assert.deepEqual(namedControls(key, P({ theory: c.theory })), c, `${name}, chosen with ${c.theory} on show`);
    }
    assert.deepEqual(namedControls(key, P({ theory: 'tt' === at[0].theory ? 'circle' : 'tt' })), at[0], `${name}, chosen from a family it is not in`);
  }
  // the list as the page and the plugins' window use it (a shortcut, shared/shell.js): choosing a name, in any family,
  // names it back; — sets nothing
  const list = GROUPS.flatMap((g) => g.params).find((p) => p.id === 'named'), families = GROUPS[0].params[0].options.map(([id]) => id);
  for (const [key] of NAMED_THEORIES) for (const theory of families) assert.equal(list.shows(P({ theory, ...list.sets(key, P({ theory })) })), key, `${key} chosen with ${theory} on show`);
  assert.deepEqual(list.sets('none', P({})), {});
  // it lists the names in the family on show, and choosing one stays there
  const offered = (theory) => NAMED_THEORIES.map(([key]) => key).filter((key) => list.offers(key, P({ theory })));
  for (const [theory, want] of [['circle', 'su2 n2 dirac kt'], ['orbifold', 'kt ising2 z4 potts4'], ['parafermions', 'ising potts z4 z5'], ['coset', 'ising tricritical tetracritical'],
    ['allBelow', 'ising tricritical potts tetracritical tricriticalPotts'], ['allOne', 'su2 n2 dirac kt ising2 z4 potts4 tetrahedral octahedral icosahedral'], ['allAbove', 'z5 tt']]) {
    assert.equal(offered(theory).join(' '), want, `${theory}: the names it lists`);
  }
  // each listed with where it is in the family on show
  for (const [key, theory, want] of [['ising', 'parafermions', 'Ising model (k = 2): c = ½'], ['ising', 'coset', 'Ising model (k = 1, l = 1): c = ½'], ['potts', 'minimal', 'Three-state Potts model (m = 5, D): c = 4/5'],
    ['n2', 'circle', 'N = 2 superconformal point (R = √(3/2)): c = 1'], ['kt', 'orbifold', 'Kosterlitz–Thouless point (R = 1): c = 1'], ['z4', 'allOne', 'ℤ₄ parafermions (orbifold, R = √3): c = 1'], ['tt', 'allAbove', 'Tricritical Ising²: c = 7/5']]) {
    assert.equal(list.optionName(key, P({ theory })), want, `${key} with ${theory} on show`);
  }
  assert.equal(list.optionName('none', P({})), null, '—: as it is');
  for (const theory of families) {
    assert.ok(list.offers('none', P({ theory })), `${theory}: —`);
    for (const key of offered(theory)) assert.equal(list.sets(key, P({ theory })).theory, theory, `${key}, chosen with ${theory} on show, stays there`);
  }
  assert.equal(namedOf(P({ theory: 'circle', radius: 1.3, lock: 'n24' })), 'dirac', 'the lock holding R² = 2: the Dirac fermion');
  assert.equal(namedOf(P({ theory: 'circle', radius: 1.3 })), 'none');
  assert.deepEqual(namedControls('n2', P({ theory: 'circle', lock: 'n4' })), { theory: 'circle', radius: Math.sqrt(1.5), lock: 'off' }, 'R² = 3/2 is past a lock at 4');
  assert.deepEqual(namedControls('dirac', P({ theory: 'circle', lock: 'n24' })), { theory: 'circle', radius: Math.SQRT2 }, 'and held by a lock at 24');
});
const param = (id) => GROUPS.flatMap((g) => g.params).find((p) => p.id === id);
test('the Probe list offers what the theory has: the modulus on the two lines (∂X∂̄X) and on T, O and I (Σ JᵃJ̄ᵃ), a quench everywhere but T, O and I, the lightest operator and any primary as one entry, Λ everywhere, and off criticality, gauged or on a strip no list, only Heat; a probe the theory lacks shows as Heat, which the engine plays', () => {
  const probe = param('probe'), offered = (o) => probe.options.map(([k]) => k).filter((k) => probe.offers(k, P(o))).join(' ');
  for (const [o, want] of [[{ theory: 'circle' }, 'heat energy modulus lightest quench lambda'], [{ theory: 'orbifold' }, 'heat energy modulus lightest quench lambda'],
    [{ theory: 'isolated', isolated: 'octahedral' }, 'heat energy modulus lightest lambda'], [{ theory: 'minimal', series: 'D', m: 5 }, 'heat energy lightest quench lambda'],
    [{ theory: 'parafermions', k: 5 }, 'heat energy lightest quench lambda'], [ISING_AT, 'heat energy lightest quench lambda'], [DIRAC_AT, 'heat energy modulus lightest quench lambda']]) {
    assert.equal(offered(o), want, JSON.stringify(o));
    assert.ok(probe.showIf(P(o)), `${JSON.stringify(o)}: shown`);
  }
  for (const o of [ISING, { ...ISING, mass: 0.5 }, DIRAC, { ...DIRAC_FLUX, mass: 1 }, { theory: 'gauged' }, { shape: 'strip' }]) assert.ok(!probe.showIf(P(o)), `${JSON.stringify(o)}: not shown`);
  for (const [o, want] of [[{ probe: 'primary' }, 'lightest'], [{ probe: 'lightest' }, 'lightest'], [{ probe: 'modulus', theory: 'minimal' }, 'heat'], [{ probe: 'quench', theory: 'isolated' }, 'heat'],
    [{ probe: 'energy', ...ISING, mass: 0.5 }, 'heat'], [{ probe: 'primary', ...ISING, mass: 0.5 }, 'heat']]) {
    assert.equal(probe.shows(P(o)), want, JSON.stringify(o));
    // (what it shows is what the engine plays: a probe the theory lacks heats)
    if (want === 'heat') { const a = mono(P(o), [[0, 'on', 57, 0.7]], 0.2), b = mono(P({ ...o, probe: 'heat' }), [[0, 'on', 57, 0.7]], 0.2); assert.ok(a.every((v, i) => v === b[i]), `${JSON.stringify(o)} plays Heat`); }
  }
  assert.match(probe.optionName('modulus', P({ theory: 'isolated', isolated: 'tetrahedral' })), /Σ JᵃJ̄ᵃ/);
  assert.match(probe.optionName('modulus', P({ theory: 'orbifold' })), /∂X∂̄X/);
});
test('Named primary: each name it offers sets the Probe\'s controls to that primary and names it back, on the circle (J⁺ at R = 1), the orbifold (σ, τ, the cosines), the Ising model (σ = φ₁,₂, ε = φ₁,₃) and the three-state Potts model (its W currents), every theory\'s own list; and the slider of numbers goes to the theory\'s count', () => {
  primaryList.of = (t) => M.primaries(t);
  try {
    const np = param('namedPrimary'), primary = param('primary');
    const keys = (o) => np.options.map(([k]) => k).filter((k) => np.offers(k, P(o)));
    for (const o of [{ theory: 'circle', radius: 1 }, { theory: 'circle', radius: 1.618034 }, { theory: 'orbifold', radius: 1.5 }, { theory: 'minimal', series: 'A', m: 3 }, { theory: 'minimal', series: 'D', m: 5 }, { theory: 'parafermions', k: 5 }, { theory: 'isolated', isolated: 'icosahedral' }, ISING_AT, DIRAC_AT]) {
      const t = theoryId(P(o)), n = t === 'circle' || t === 'orbifold' ? null : Math.min(48, M.primaries(t).length);
      if (n) assert.equal(keys(o).length, n, `${t}: one name for each of its primaries`);
      for (const k of keys(o)) assert.equal(np.shows(P({ ...o, ...np.sets(k, P(o)) })), k, `${t}: ${k}`);
      if (n) assert.deepEqual(primary.stops(P({ ...o, probe: 'primary' })), Array.from({ length: n }, (_, i) => i + 1), `${t}: Primary's stops`);
    }
    assert.equal(keys({ theory: 'minimal', series: 'A', m: 3 }).map((k) => np.optionName(k, P({ theory: 'minimal', series: 'A', m: 3 }))).join(' | '), 'σ = φ₁,₂, the spin field: h = h̄ = 1/16 (the lightest) | ε = φ₁,₃, the energy field: h = h̄ = 1/2');
    assert.equal(np.optionName('v11', P({ theory: 'circle', radius: 1 })), 'J⁺, the SU(2) current: h = 1, h̄ = 0');
    const potts = keys({ theory: 'minimal', series: 'D', m: 5 }).map((k) => np.optionName(k, P({ theory: 'minimal', series: 'D', m: 5 })));
    assert.ok(potts.some((x) => /^W, the W₃ current: h = 3, h̄ = 0/.test(x)) && potts.some((x) => /^W̄/.test(x)), potts.join(' | '));
    assert.deepEqual(keys({ theory: 'orbifold' }), ['sigma', 'tau', 'v10', 'v01'], 'the orbifold: its lightest is σ');
    assert.equal(np.shows(P({ theory: 'orbifold', probe: 'lightest' })), 'sigma');
    assert.deepEqual(np.sets('lightest', P()), { probe: 'lightest' });
  } finally { primaryList.of = null; }
});
test('the sliders of a few values stop where the theory lets them, one stop each, and every stop plays: m on its series (D from 5, E at 11, 12, 17, 18, 29, 30), the coset\'s l under c = 3/2, a Cardy state on its Kac table or graph', () => {
  const stops = (id, o) => { const p = param(id); return typeof p.stops === 'function' ? p.stops(P(o)) : Array.from({ length: Math.round((p.max - p.min) / p.step) + 1 }, (_, i) => p.min + i * p.step); };
  assert.deepEqual(stops('m', { theory: 'minimal', series: 'E' }), [11, 12, 17, 18, 29, 30]);
  assert.deepEqual(stops('m', { theory: 'minimal', series: 'D' }), Array.from({ length: 26 }, (_, i) => i + 5));
  assert.equal(stops('m', { theory: 'superconformal', series: 'E' }).length, 28, 'N = 1: no series');
  for (const [ck, top] of [[1, 28], [2, 28], [3, 4], [4, 3]]) assert.deepEqual(stops('cl', { theory: 'coset', ck }), Array.from({ length: top }, (_, i) => i + 1), `k = ${ck}`);
  for (const t of ['A5', 'D6', 'E12']) {
    const o = { ...controlsOf(t), probe: 'quench' }, g = cardyOf(P(o));
    for (const id of ['cardyR', 'cardyS']) for (const v of stops(id, o)) {
      const c = cardyOf(P({ ...o, [id]: v }));
      assert.equal(id === 'cardyR' ? c.r : c.s, v, `${t} ${id} = ${v} is a state of its own`);
    }
    assert.equal(stops('cardyR', o).length, g.graph?.side === 'r' ? g.graph.nodes : g.m - 1, `${t}: r`);
  }
  for (const m of stops('m', { theory: 'minimal', series: 'E' })) assert.equal(mOf(P({ theory: 'minimal', series: 'E', m })), m);
  for (const l of stops('cl', { theory: 'coset', ck: 3 })) assert.equal(lOf(P({ theory: 'coset', ck: 3, cl: l })), l);
  for (const id of ['k', 'p', 'ck', 'momentum', 'winding']) assert.ok(param(id).stops === true, `${id}: every step a stop`);
});
test('a click in the views strikes with a primary: a Kac cell\'s (its scalar where it has one), and a state\'s family\'s head, the nearest primary below it by whole numbers, a vertex operator on the lines (the positive of ±(m, n)), the twist fields on the orbifold', () => {
  primaryList.of = (t) => M.primaries(t);
  try {
    assert.deepEqual(primaryAt('A3', 1 / 16), { probe: 'primary', primary: 1 });
    assert.deepEqual(primaryAt('A3', 1 / 2), { probe: 'primary', primary: 2 });
    assert.equal(primaryAt('A3', 0), null, 'the identity strikes nothing');
    const potts = M.primaries('D5'), at = (h, hb) => potts.findIndex((f) => Math.abs(f.h - h) < 1e-9 && Math.abs(f.hb - hb) < 1e-9) + 1;
    assert.deepEqual(primaryAt('D5', 3), { probe: 'primary', primary: at(3, 3) }, 'Potts h = 3: its scalar Y');
    assert.deepEqual(primaryAt('D5', 3, 0), { probe: 'primary', primary: at(3, 0) }, 'and W, asked for');
    assert.deepEqual(familyHead('A3', 1, 1 / 16 + 2, 1 / 16 + 1), { probe: 'primary', primary: 1 }, 'L₋₁²L̄₋₁σ');
    assert.deepEqual(familyHead('A3', 1, 1 / 2 + 1, 1 / 2), { probe: 'primary', primary: 2 });
    assert.equal(familyHead('A3', 1, 2, 0), null, 'T: the identity\'s');
    const R = 1.618034, v = (m, n) => [(m / R + n * R) ** 2 / 4, (m / R - n * R) ** 2 / 4];
    const [h, hb] = v(2, 1);
    assert.deepEqual(familyHead('circle', R, h + 1, hb), { probe: 'primary', momentum: 2, winding: 1 });
    assert.deepEqual(familyHead('circle', R, ...v(-1, 0)), { probe: 'primary', momentum: 1, winding: 0 }, '(−1, 0) and (1, 0): one family');
    assert.deepEqual(familyHead('orbifold', R, 1 / 16 + 1, 1 / 16), { probe: 'primary', twist: 'sigma' });
    assert.deepEqual(familyHead('orbifold', R, 9 / 16, 9 / 16), { probe: 'primary', twist: 'tau' });
    assert.deepEqual(familyHead('orbifold', R, ...v(1, 0)), { probe: 'primary', momentum: 1, winding: 0, twist: 'untwisted' });
  } finally { primaryList.of = null; }
});
test('the Radius readout shows the R² the lock holds the ring on, and the knob\'s own radius with the lock off, off the two lines, and wherever the other settings are not given (the plugins\' text, its widest)', () => {
  const radius = GROUPS.flatMap((g) => g.params).find((p) => p.id === 'radius');
  assert.equal(radius.fmt(1.3, { theory: 'circle', lock: 'n24' }), 'R² = 2');
  assert.equal(radius.fmt(0.9, { theory: 'orbifold', lock: 'n24' }), 'R² = 1');
  assert.equal(radius.fmt(1.22, { theory: 'circle', lock: 'n12' }), 'R² = 3/2');
  assert.equal(radius.fmt(1.3, { theory: 'circle', lock: 'off' }), '1.300 √α′');
  assert.equal(radius.fmt(1.3, { theory: 'minimal', lock: 'n24' }), '1.300 √α′');
  assert.equal(radius.fmt(1.3), '1.300 √α′');
});
test('the engine takes the locked radius: a knob near R = 1 with the lock on plays R = 1, the lock elsewhere plays its radius, and the wheel full up still reaches R = 8', () => {
  const ref = mono(P({ radius: 1 }), [[0, 'on', 57, 0.7]], 0.4), held = mono(P({ radius: 1.08, lock: 'n4' }), [[0, 'on', 57, 0.7]], 0.4);
  assert.ok(held.every((v, i) => v === ref[i]), 'R = 1.08 held at 1');
  for (const [K, N] of [[1.45, 4], [1.3, 12], [1.618034, 24]]) {
    const R = M.lockedRadius(K, N), a = mono(P({ radius: K, lock: `n${N}` }), [[0, 'on', 57, 0.7]], 0.4), b = mono(P({ radius: R }), [[0, 'on', 57, 0.7]], 0.4);
    const diff = Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / b.reduce((s, v) => s + v * v, 0));
    assert.ok(diff < 1e-6, `knob ${K} lock ${N} plays R = ${R.toFixed(6)}: ${diff.toExponential(2)}`);
  }
  const wheel = mono(P({ lock: 'n128' }), [[0, 'wheel', 127], [0, 'on', 57, 0.7]], 0.4), eight = mono(P({ radius: 8 }), [[0, 'on', 57, 0.7]], 0.4);
  const diff = Math.sqrt(wheel.reduce((s, v, i) => s + (v - eight[i]) ** 2, 0) / eight.reduce((s, v) => s + v * v, 0));
  assert.ok(diff < 1e-6, `the wheel full up with the lock at 128 is R = 8: ${diff.toExponential(2)}`);
});
console.log('the generic theory (2dcft-generic.h)');
// The vacuum character by its product, χ₀(β) = q^(−c/24) Π_{n≥2} (1 − qⁿ)⁻¹ at q = e^(−β), and Dedekind's η = q^(1/24) Π (1 − qⁿ):
// their logarithms, summed here
const lnChi0 = (c, b) => { let s = (c * b) / 24; for (let n = 2; n * b < 800; n++) s -= Math.log1p(-Math.exp(-n * b)); return s; };
const lnEta = (b) => { let s = -b / 24; for (let n = 1; n * b < 800; n++) s += Math.log1p(-Math.exp(-n * b)); return s; };
// ln Σ eˣ, without overflow
const lnSum = (xs) => { const m = Math.max(...xs); return m + Math.log(xs.reduce((a, x) => a + Math.exp(x - m), 0)); };
// the generic ring at β_L, β_R, by hand: its two saddles, the vacuum's A and its S image B, their ln and ⟨h⟩ each
const saddles = (c, bL, bR) => {
  const lev = (b) => { let s = 0; for (let n = 2; n * b < 800; n++) s += n / Math.expm1(n * b); return s; };
  const lnA = lnChi0(c, bL) + lnChi0(c, bR), lnB = lnChi0(c, (4 * Math.PI ** 2) / bL) + lnChi0(c, (4 * Math.PI ** 2) / bR);
  const hB = (b) => c / 24 + ((4 * Math.PI ** 2) / b ** 2) * (c / 24 - lev((4 * Math.PI ** 2) / b));
  return { lnA, lnB, black: 1 / (1 + Math.exp(lnA - lnB)), hA: lev(bL), hbA: lev(bR), hB: hB(bL), hbB: hB(bR) };
};
test('the generic theory\'s S image is the Liouville continuum of primaries: χ₀(4π²/β) = ∫₀^∞ dP S₀(P) e^(−βP²)/η(β), S₀(P) = 4√2 sinh(2πbP) sinh(2πP/b), c = 1 + 6(b + 1/b)² (b on the unit circle below c = 25), each primary h = (c − 1)/24 + P², at c from 1 to 1000 (Collier, Maloney, Maxfield and Tsiares; the integral by the trapezoid rule, to 1e-10)', () => {
  for (const [c, beta] of [[1, 1], [2, 3], [10, 0.7], [24, 2], [25, 1], [100, 1], [100, 8], [1000, 5]]) {
    const Q = Math.sqrt((c - 1) / 6);
    // ln S₀(P): real b past c = 25; b = e^(iθ), cos θ = Q/2, below it, where sinh(2πbP) sinh(2πP b̄) = sinh²(2πP cos θ) + sin²(2πP sin θ)
    const lnSinh = (x) => x + Math.log(-Math.expm1(-2 * x) / 2);
    const lnS0 = Q >= 2 ? (() => { const b = (Q - Math.sqrt(Q * Q - 4)) / 2; return (p) => Math.log(4 * Math.SQRT2) + lnSinh(2 * Math.PI * b * p) + lnSinh((2 * Math.PI * p) / b); })()
      : (() => { const ct = Q / 2, st = Math.sqrt(1 - ct * ct); return (p) => Math.log(4 * Math.SQRT2 * (Math.sinh(2 * Math.PI * p * ct) ** 2 + Math.sin(2 * Math.PI * p * st) ** 2)); })();
    // (the integrand is even in P and smooth, so the trapezoid rule converges geometrically; it peaks at P ≈ πQ/β)
    const top = (Math.PI * Q) / beta + 40 / Math.sqrt(beta), dp = 2e-3 / Math.max(1, Math.sqrt(beta)), xs = [];
    for (let i = 1; i * dp <= top; i++) { const p = i * dp; xs.push(lnS0(p) - beta * p * p + Math.log(dp)); }
    const got = lnSum(xs) - lnEta(beta), want = lnChi0(c, (4 * Math.PI ** 2) / beta);
    assert.ok(Math.abs(got - want) < 1e-10 * Math.max(1, Math.abs(want)), `c ${c}, β ${beta}: ${got} vs ${want}`);
    // and the model's: its own ln χ₀, both ways round
    near(M.generic.lnVacuum(c, (4 * Math.PI ** 2) / beta), want, 1e-12, `c ${c}, β ${beta}: the model's ln χ₀ at 4π²/β`);
    near(M.generic.lnVacuum(c, beta), lnChi0(c, beta), 1e-12, `c ${c}, β ${beta}: the model's ln χ₀`);
  }
});
test('the generic theory\'s ring is its two saddles, thermal AdS (the vacuum\'s family) and the BTZ black hole (its S image), summed here: Z, the black hole\'s share and ⟨h⟩, ⟨h̄⟩ each, turning or not (to 1e-12); Z is modular invariant, ln Z(β_L, β_R) = ln Z(4π²/β_L, 4π²/β_R), so the two saddles weigh alike exactly where β_L β_R = 4π², at every c, and ⟨h⟩ = c/24 − ∂ ln Z/∂β_L (to 1e-7)', () => {
  for (const c of [1, 2.5, 24, 100, 1000]) for (const [beta, omega] of [[0.4, 0], [2 * Math.PI, 0], [5, 0], [20, 0], [3, 0.5], [9, -0.3], [0.8, 0.9]]) {
    const bL = beta * (1 - omega), bR = beta * (1 + omega), e = M.generic.ensemble(c, bL, bR), s = saddles(c, bL, bR);
    near(e.lnZ, lnSum([s.lnA, s.lnB]), 1e-12, `c ${c} β ${beta} Ω ${omega}: ln Z`);
    assert.ok(Math.abs(e.black - s.black) < 1e-12, `c ${c} β ${beta} Ω ${omega}: the black hole's share ${e.black} vs ${s.black}`);
    near(e.h, (1 - s.black) * s.hA + s.black * s.hB, 1e-12, `c ${c} β ${beta} Ω ${omega}: ⟨h⟩`);
    near(e.hb, (1 - s.black) * s.hbA + s.black * s.hbB, 1e-12, `c ${c} β ${beta} Ω ${omega}: ⟨h̄⟩`);
    near(e.mean, e.h + e.hb, 1e-14, '⟨Δ⟩');
    const S = M.generic.ensemble(c, (4 * Math.PI ** 2) / bL, (4 * Math.PI ** 2) / bR);
    near(S.lnZ, e.lnZ, 1e-12, `c ${c} β ${beta} Ω ${omega}: ln Z, S`);
    assert.ok(Math.abs(S.black - (1 - e.black)) < 1e-12, `c ${c} β ${beta} Ω ${omega}: S swaps the saddles`);
    const d = 1e-5 * bL, dlnZ = (M.generic.ensemble(c, bL + d, bR).lnZ - M.generic.ensemble(c, bL - d, bR).lnZ) / (2 * d);
    assert.ok(Math.abs(e.h - (c / 24 - dlnZ)) < 1e-7 * (1 + e.h), `c ${c} β ${beta} Ω ${omega}: ⟨h⟩ ${e.h} vs c/24 − ∂ ln Z ${c / 24 - dlnZ}`);
  }
  for (const c of [1, 10, 1000]) for (const bL of [1, 2 * Math.PI, 30]) {
    const e = M.generic.ensemble(c, bL, (4 * Math.PI ** 2) / bL);
    assert.ok(Math.abs(e.black - 0.5) < 1e-12, `c ${c}, β_L ${bL}: half at β_L β_R = 4π²: ${e.black}`);
  }
  // cold, the vacuum's family alone, c's no part of it; hot, Cardy's (c/24)(1 + 4π²/β²) (each to 1e-12; at c = 1 the vacuum
  // still holds 8 % of a ring at β = 0.3, so from c = 10)
  for (const c of [100, 1000]) near(M.generic.ensemble(c, 20, 20).h, saddles(c, 20, 20).hA, 1e-12, `c ${c}: cold, the vacuum's`);
  near(M.generic.ensemble(100, 20, 20).h, M.generic.ensemble(1000, 20, 20).h, 1e-12, 'cold, alike at every c');
  for (const c of [10, 1000]) for (const beta of [0.3, 0.6]) near(M.generic.ensemble(c, beta, beta).h, (c / 24) * (1 + (4 * Math.PI ** 2) / beta ** 2), 1e-12, `c ${c}, β ${beta}: Cardy's`);
  // ln φ and its mean level across β = 2π, where the model goes over to the η transform (to 1e-12)
  for (const beta of [2 * Math.PI * (1 - 1e-9), 2 * Math.PI * (1 + 1e-9), 0.3, 2, 9]) {
    let lnPhi = 0, level = 0;
    for (let n = 1; n * beta < 800; n++) { lnPhi += Math.log1p(-Math.exp(-n * beta)); level += n / Math.expm1(n * beta); }
    near(M.generic.lnEuler(beta), lnPhi, 1e-12, `ln φ at β ${beta}`);
    near(M.generic.eulerLevel(beta), level, 1e-12, `its level at β ${beta}`);
  }
});
test('T + T̄ on the generic theory: the Virasoro algebra\'s lines, (2k⟨h⟩ + c(k³ − k)/12)/(1 − e^(−β_L k)) taken a side and e^(−β_L k) of it given (detailed balance), with its ⟨h⟩ (to 1e-10); cold its note is missing (L₋₁ kills the vacuum) and every c sounds alike, hot every c alike again (⟨h⟩/c Cardy\'s); and the Central charge hint\'s numbers: the black hole 10 % to 90 % between 0.03 and 0.76 quanta at c = 1, 0.13 and 0.20 at c = 10, within 0.0004 of 1/2π at c = 1000; the note none at c = 1000 and kT 0.15, about 17 dB under the sum at 0.17, at c = 1 already 23 dB under at 0.1', () => {
  for (const [c, beta, omega] of [[1, 1.3, 0], [30, 7, 0.3], [500, 0.9, -0.5], [1000, 2 * Math.PI, 0]]) {
    const bL = beta * (1 - omega), bR = beta * (1 + omega), e = M.generic.ensemble(c, bL, bR);
    const S = M.probeSpectrum({ probe: 'energy', theory: 'generic', beta, omega, D: 16, c });
    assert.equal(S.lines.length, 16, `c ${c}: its lines at k = 1 … 16`);
    for (const l of S.lines) {
      const k = l.w, W = 2 * k * e.h + (c * (k ** 3 - k)) / 12, Wb = 2 * k * e.hb + (c * (k ** 3 - k)) / 12;
      near(l.pa, W / -Math.expm1(-bL * k) + Wb / -Math.expm1(-bR * k), 1e-10, `c ${c} β ${beta} Ω ${omega}: taking ${k}`);
      near(l.pe, (W * Math.exp(-bL * k)) / -Math.expm1(-bL * k) + (Wb * Math.exp(-bR * k)) / -Math.expm1(-bR * k), 1e-10, `giving ${k}`);
    }
  }
  const f = 261.63, lines = (c, kT) => M.probeLines({ probe: 'energy', theory: 'generic', kT, f, eps: 1, pulse: DEFAULTS.pulse, c }).lines;
  const share = (c, kT) => { const ls = lines(c, kT), all = ls.reduce((a, l) => a + l.amp ** 2, 0); return ls.map((l) => ({ k: Math.round(l.f / f), s: l.amp ** 2 / all })); };
  const noteDB = (c, kT) => { const one = share(c, kT).find((l) => l.k === 1); return one ? dB(one.s) : -Infinity; };
  for (const c of [1, 10, 100, 1000]) assert.equal(noteDB(c, 0), -Infinity, `c ${c}, cold: no note`);
  for (const [kT, tol] of [[0, 1e-12], [2, 0.02]]) {
    const one = share(1, kT);
    for (const c of [10, 1000]) share(c, kT).forEach((l, i) => assert.ok(Math.abs(dB(l.s / one[i].s)) < tol, `kT ${kT}: line ${l.k} at c ${c} vs c 1: ${dB(l.s / one[i].s).toFixed(4)} dB`));
  }
  const black = (c, kT) => M.generic.ensemble(c, 1 / kT, 1 / kT).black;
  const cross = (c, x) => { let lo = 1e-3, hi = 4; for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (black(c, m) < x) lo = m; else hi = m; } return lo; };
  const inside = (v, lo, hi, what) => assert.ok(v >= lo && v <= hi, `${what}: ${v.toFixed(4)}`);
  inside(cross(1, 0.1), 0.025, 0.035, 'c 1, 10 %'); inside(cross(1, 0.9), 0.755, 0.765, 'c 1, 90 %');
  inside(cross(10, 0.1), 0.125, 0.135, 'c 10, 10 %'); inside(cross(10, 0.9), 0.195, 0.205, 'c 10, 90 %');
  for (const x of [0.1, 0.9]) assert.ok(Math.abs(cross(1000, x) - 1 / (2 * Math.PI)) < 4e-4, `c 1000, ${100 * x} %: ${cross(1000, x)}`);
  for (const c of [1, 10, 1000]) assert.ok(Math.abs(black(c, 1 / (2 * Math.PI)) - 0.5) < 1e-12, `c ${c}: half at 1/2π`);
  assert.ok(noteDB(1000, 0.15) < -100, `c 1000, kT 0.15: the note ${noteDB(1000, 0.15)} dB`);
  inside(noteDB(1000, 0.17), -18, -16, 'c 1000, kT 0.17: the note, dB of the sum');
  inside(noteDB(1, 0.1), -24, -22, 'c 1, kT 0.1: the note, dB of the sum');
});

console.log('Λ, the vacuum\'s next operator (2dcft-lambda.h)');
// The Virasoro algebra by hand: a module's states as PBW words L₋ₙ₁ … L₋ₙₖ|h⟩ (n₁ ≥ … ≥ nₖ), each mode's action from
// [L_m, L_n] = (m − n) L_(m+n) + (c/12)(m³ − m) δ_(m+n,0) alone. h = null: the vacuum's module (n ≥ 2: L₋₁|0⟩ = 0);
// a number: the Verma module of that weight (n ≥ 1), as the generic theory's primaries are.
const virasoro = (c, h = null) => {
  const memo = new Map(), low = h === null ? 2 : 1, h0 = h ?? 0;
  const level = (w) => w.reduce((a, n) => a + n, 0), key = (w) => w.join(','), word = (k) => (k === '' ? [] : k.split(',').map(Number));
  const add = (into, from, s) => { if (s !== 0) for (const [k, v] of from) into.set(k, (into.get(k) ?? 0) + s * v); };
  const L = (m, w) => {
    const id = `${m}|${key(w)}`;
    if (memo.has(id)) return memo.get(id);
    const out = new Map(), lv = level(w);
    if (m === 0) out.set(key(w), h0 + lv);
    else if (m > lv) { /* L_m kills every state below level m */ }
    else if (w.length === 0) { if (-m >= low) out.set(String(-m), 1); }
    else if (m < 0 && -m >= w[0]) out.set(key([-m, ...w]), 1);
    else {
      // L_m L₋ₙ R = L₋ₙ L_m R + (m + n) L_(m−n) R + (c/12)(m³ − m) δ_(m,n) R
      const [n, ...rest] = w;
      for (const [k, v] of L(m, rest)) add(out, L(-n, word(k)), v);
      add(out, L(m - n, rest), m + n);
      if (m === n) add(out, new Map([[key(rest), 1]]), (c / 12) * (m ** 3 - m));
    }
    memo.set(id, out);
    return out;
  };
  const Lv = (m, v) => { const out = new Map(); for (const [k, x] of v) add(out, L(m, word(k)), x); return out; };
  const at = (v) => { for (const k of v.keys()) return level(word(k)); return 0; };
  // Λ's plane modes, (TT)_n − (3/10)(n + 2)(n + 3) L_n, (TT)_n = Σ_(m≤−2) L_m L_(n−m) + Σ_(m≥−1) L_(n−m) L_m (only the
  // terms that do not kill a state of v's level); the ring's, A_n = Λ_n − ((5c + 22)/60) L_n
  const A = (n, v) => {
    const lv = at(v), out = new Map();
    for (let m = n - lv; m <= -2; m++) add(out, Lv(m, Lv(n - m, v)), 1);
    for (let m = -1; m <= lv; m++) add(out, Lv(n - m, Lv(m, v)), 1);
    add(out, Lv(n, v), -0.3 * (n + 2) * (n + 3) - (5 * c + 22) / 60);
    return out;
  };
  const words = (n, most = n) => { if (n === 0) return [[]]; const r = []; for (let p = Math.min(n, most); p >= low; p--) for (const w of words(n - p, p)) r.push([p, ...w]); return r; };
  // Tr [A_k, A₋ₖ] q^(L₀) / Tr q^(L₀), over the states to level N (q = e^(−β)): each word's own coefficient
  const commutator = (k, beta, N) => {
    let num = 0, den = 0;
    for (let n = 0; n <= N; n++) {
      let tr = 0;
      const ws = words(n);
      for (const w of ws) { const v = new Map([[key(w), 1]]); tr += (A(k, A(-k, v)).get(key(w)) ?? 0) - (A(-k, A(k, v)).get(key(w)) ?? 0); }
      const q = Math.exp(-beta * n);
      num += q * tr; den += q * ws.length;
    }
    return num / den;
  };
  return { commutator };
};
const binom = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
// the cold vacuum's line k a side, Λ's own family and T's it carries on the ring
const lambdaCold = (c, k) => ((c * (5 * c + 22)) / 10) * binom(k + 3, 7) + ((c * (5 * c + 22) ** 2) / 7200) * binom(k + 1, 3);
// Zhu's recursion, as 2dcft-lambda.h writes it: Λ[m]Λ's one-point functions from a module's moments of L₀ − c/24 and
// the Eisenstein series E₂, E₄, E₆ at its q, and the commutator from them
const zhu = (c, { mu1, mu2, mu3, E2, E4, E6 }) => ({
  z7: (c * (5 * c + 22)) / 10, z5: 0.8 * (5 * c + 22) * mu1, z3: (5 * c + 64) * (0.4 * mu2 - (E2 * mu1) / 15 + (c * E4) / 3600),
  z1: 8 * mu3 - 4 * E2 * mu2 + ((E2 * E2) / 3 + ((c + 7) * E4) / 30) * mu1 - (c * (c + 10) * E6) / 3024 });
const zhuCommutator = (z, k) => (k ** 7 / 5040) * z.z7 + (k ** 5 / 120) * z.z5 + (k ** 3 / 6) * z.z3 + k * z.z1;
// a Verma module of weight h at q = e^(−β): its character is q^(h − c/24)/Π(1 − qⁿ), so L₀ − c/24's cumulants are
// h − c/24 + Σ n qⁿ/(1 − qⁿ), Σ n² qⁿ/(1 − qⁿ)², Σ n³ qⁿ(1 + qⁿ)/(1 − qⁿ)³; and the Eisenstein series
const sumQ = (b, f) => { let s = 0; for (let n = 1; n < 2000; n++) { const q = Math.exp(-n * b); if (q < 1e-20) break; s += f(n, q); } return s; };
const vermaSide = (c, h, b) => {
  const k1 = h - c / 24 + sumQ(b, (n, q) => (n * q) / (1 - q)), k2 = sumQ(b, (n, q) => (n * n * q) / (1 - q) ** 2), k3 = sumQ(b, (n, q) => (n ** 3 * q * (1 + q)) / (1 - q) ** 3);
  return { mu1: k1, mu2: k2 + k1 * k1, mu3: k3 + 3 * k1 * k2 + k1 ** 3,
    E2: 1 - 24 * sumQ(b, (n, q) => (n * q) / (1 - q)), E4: 1 + 240 * sumQ(b, (n, q) => (n ** 3 * q) / (1 - q)), E6: 1 - 504 * sumQ(b, (n, q) => (n ** 5 * q) / (1 - q)) };
};
test('Λ on a cold ring: line k a side is the Virasoro algebra\'s ⟨0|A_k A₋ₖ|0⟩ (its modes summed here from L_n\'s, to 1e-12), W_k = (c(5c + 22)/10) C(k + 3, 7) + (c(5c + 22)²/7200) C(k + 1, 3) (to 1e-12); in a highest-weight state of weight h the algebra\'s ⟨h|[A_k, A₋ₖ]|h⟩ (to 1e-10); and so on every theory, the circle\'s ground state under a flux too', () => {
  for (const c of [0.5, 0.7, 1, 2.5, 10, 1000]) {
    const V = virasoro(c);
    for (let k = 1; k <= 9; k++) {
      const want = lambdaCold(c, k), scale = lambdaCold(c, Math.max(k, 4));
      assert.ok(Math.abs(V.commutator(k, 50, 0) - want) <= 1e-12 * scale, `c ${c}, k ${k}: the algebra's ${V.commutator(k, 50, 0)} vs ${want}`);
      assert.ok(Math.abs(M.lambda.closed(c, k) - want) <= 1e-12 * scale, `c ${c}, k ${k}: the engine's closed form`);
      assert.ok(Math.abs(M.lambda.vacuum(c, 0, k) - want) <= 1e-12 * scale, `c ${c}, k ${k}: the engine's Zhu sums, cold`);
    }
    for (const h of [1 / 16, 0.3, 2]) {
      const H = virasoro(c, h);
      for (const k of [1, 2, 3, 5, 8]) near(M.lambda.highest(c, h, k), H.commutator(k, 50, 0), 1e-10, `c ${c}, h ${h}, k ${k}: a highest-weight state`);
    }
  }
  assert.equal(lambdaCold(1, 1), 0, 'the note missing'); assert.equal(binom(5, 7), 0, 'the octave T\'s alone');
  for (const theory of ['circle', 'orbifold', 'icosahedral', 'A3', BEYOND[0], BEYOND.at(-1)]) {
    const c = M.centralCharge(theory), { lines } = M.probeSpectrum({ probe: 'lambda', theory, R: 1.3, beta: 2, D: 12 });
    assert.equal(lines.length, 11, `${theory}: its lines at k = 2 … 12`);
    for (const l of lines) { near(l.pa, 2 * lambdaCold(c, l.w), 1e-12, `${theory} (c ${c}), cold whatever its Ring temperature, k ${l.w}`); assert.equal(l.pe, 0); }
  }
  for (const flux of [0.25, 0.5]) {
    const g = M.ensemble('circle', 1.618, 400, 0, flux), { lines } = M.probeSpectrum({ probe: 'lambda', theory: 'circle', R: 1.618, beta: 0, D: 8, flux });
    assert.ok(g.h > 0, `flux ${flux}: a ground state of weight ${g.h}`);
    for (const l of lines) near(l.pa, M.lambda.highest(1, g.h, l.w) + M.lambda.highest(1, g.hb, l.w), 1e-9, `flux ${flux}, k ${l.w}`);
  }
});
test('Λ on a warm ring, against the Virasoro algebra: ⟨[A_k, A₋ₖ]⟩ over the vacuum\'s family at β, traced here over its states level by level, is the engine\'s Zhu sums (to 1e-9, cool and hot, through the S-transformed sums below β = 2π); and in a Verma module (a primary of the generic theory\'s continuum) the trace is Zhu\'s recursion from its moments of L₀ − c/24 and E₂, E₄, E₆ (to 1e-9)', () => {
  for (const [c, beta, N] of [[2.5, 2.4, 16], [37, 2.6, 15], [5, 4, 11], [0.7, 9, 5], [300, 7, 6]]) {
    const V = virasoro(c);
    for (const k of [1, 2, 3, 5, 8]) near(M.lambda.vacuum(c, beta, k), V.commutator(k, beta, N), 1e-9, `c ${c}, β ${beta}, k ${k}`);
  }
  for (const [c, h, beta, N] of [[5, 0.4, 4, 9], [30, 1.5, 3.5, 10]]) {
    const V = virasoro(c, h), z = zhu(c, vermaSide(c, h, beta));
    for (const k of [1, 2, 4, 7]) near(zhuCommutator(z, k), V.commutator(k, beta, N), 1e-9, `c ${c}, h ${h}, β ${beta}, k ${k}`);
  }
});
test('the generic theory\'s black hole: Λ\'s commutator in the vacuum\'s S image (the engine\'s, from the vacuum\'s at 4π²/β by modular weight) is the average over its continuum of primaries, Verma modules at h = (c − 1)/24 + P² weighed by S₀(P) e^(−βP²), each by Zhu\'s recursion (above; the integral by the trapezoid rule, to 1e-10)', () => {
  for (const [c, beta] of [[5, 3], [5, 1.2], [30, 3], [30, 1.5], [200, 2]]) {
    const Q = Math.sqrt((c - 1) / 6);
    const S0 = c >= 25 ? ((b) => (P) => 4 * Math.SQRT2 * Math.sinh(TAU * b * P) * Math.sinh((TAU * P) / b))((Q - Math.sqrt(Q * Q - 4)) / 2)
      : ((th) => (P) => 4 * Math.SQRT2 * (Math.sinh(TAU * P * Math.cos(th)) ** 2 + Math.sin(TAU * P * Math.sin(th)) ** 2))(Math.acos(Q / 2));
    const top = (Math.PI * Q) / beta + 12 / Math.sqrt(beta), n = 40000, dP = top / n, lw = (P) => Math.log(S0(P)) - beta * P * P;
    let most = -Infinity; for (let i = 1; i <= n; i++) most = Math.max(most, lw(i * dP));
    let w0 = 0; const z = { z1: 0, z3: 0, z5: 0, z7: 0 };
    for (let i = 1; i <= n; i++) {
      const P = i * dP, w = Math.exp(lw(P) - most) * (i === n ? 0.5 : 1), zi = zhu(c, vermaSide(c, (c - 1) / 24 + P * P, beta));
      w0 += w; for (const key in z) z[key] += w * zi[key];
    }
    for (const key in z) z[key] /= w0;
    for (const k of [1, 2, 3, 5, 8]) near(M.lambda.dual(c, beta, k), zhuCommutator(z, k), 1e-10, `c ${c}, β ${beta}, k ${k}`);
  }
});
test('Λ on the generic theory: its lines are its two saddles\' commutators weighed by the black hole\'s share, over 1 − e^(−β_L k) a side and e^(−β_L k) of it given (to 1e-12); and the Probe hint\'s and How it works\' numbers at the default Probe time: cold, the loudest line the 6th harmonic at c = 1 (30 % of the sound), the 5th at c = 10, the 4th at c = 100 and 1000, within 1.5 points a line of T + T̄\'s at c = 1000 and over 10 from them at c = 1 (bright at small c, darker as c grows); at c = 1000 the note none at kT 0.15 and 1.8 % at 0.17, the octave 8 % then 11 %; hot, every c within a point of T + T̄ at kT 1 and alike at 4', () => {
  for (const [c, beta, omega] of [[1, 1.3, 0], [30, 7, 0.3], [500, 0.9, -0.5], [1000, 2 * Math.PI, 0], [10, 0.25, 0.9]]) {
    const bL = beta * (1 - omega), bR = beta * (1 + omega), black = M.generic.ensemble(c, bL, bR).black;
    const side = (b, k) => (1 - black) * M.lambda.vacuum(c, b, k) + black * M.lambda.dual(c, b, k);
    const { lines } = M.probeSpectrum({ probe: 'lambda', theory: 'generic', beta, omega, D: 16, c });
    assert.equal(lines.length, 16, `c ${c}: its lines at k = 1 … 16`);
    for (const l of lines) {
      const k = l.w, W = side(bL, k), Wb = side(bR, k);
      near(l.pa, W / -Math.expm1(-bL * k) + Wb / -Math.expm1(-bR * k), 1e-12, `c ${c} β ${beta} Ω ${omega}: taking ${k}`);
      near(l.pe, (W * Math.exp(-bL * k)) / -Math.expm1(-bL * k) + (Wb * Math.exp(-bR * k)) / -Math.expm1(-bR * k), 1e-12, `giving ${k}`);
    }
  }
  const f = 261.63, shares = (probe, c, kT) => {
    const ls = M.probeLines({ probe, theory: 'generic', kT, f, eps: 1, pulse: DEFAULTS.pulse, c }).lines, all = ls.reduce((a, l) => a + l.amp ** 2, 0), s = Array(13).fill(0);
    for (const l of ls) { const k = Math.round(l.f / f); if (k < 13) s[k] += l.amp ** 2 / all; }
    return s;
  };
  const loudest = (s) => s.indexOf(Math.max(...s)), apart = (a, b) => Math.max(...a.map((x, k) => Math.abs(x - b[k]))) * 100;
  const cold = (c) => shares('lambda', c, 0);
  assert.equal(loudest(cold(1)), 6, 'c 1: the 6th'); assert.ok(Math.abs(cold(1)[6] - 0.3) < 0.01, `c 1: the 6th ${cold(1)[6]}`);
  assert.equal(loudest(cold(10)), 5, 'c 10: the 5th'); assert.equal(loudest(cold(100)), 4, 'c 100: the 4th'); assert.equal(loudest(cold(1000)), 4, 'c 1000: the 4th');
  assert.ok(apart(cold(1000), shares('energy', 1000, 0)) < 1.5, `c 1000: ${apart(cold(1000), shares('energy', 1000, 0)).toFixed(2)} points from T + T̄`);
  assert.ok(apart(cold(1), shares('energy', 1, 0)) > 10, `c 1: ${apart(cold(1), shares('energy', 1, 0)).toFixed(2)} points from T + T̄`);
  const mean = (s) => s.reduce((a, x, k) => a + k * x, 0);
  assert.ok(mean(cold(1)) > mean(cold(10)) && mean(cold(10)) > mean(cold(100)) && mean(cold(100)) > mean(cold(1000)), 'darker as c grows');
  const at15 = shares('lambda', 1000, 0.15), at17 = shares('lambda', 1000, 0.17);
  assert.ok(at15[1] < 1e-6, `c 1000, kT 0.15: the note ${at15[1]}`); assert.ok(Math.abs(at17[1] - 0.018) < 0.002, `c 1000, kT 0.17: the note ${at17[1]}`);
  assert.ok(Math.abs(at15[2] - 0.082) < 0.005 && Math.abs(at17[2] - 0.112) < 0.005, `c 1000: the octave ${at15[2]}, ${at17[2]}`);
  for (const c of [1, 10, 100, 1000]) {
    assert.ok(apart(shares('lambda', c, 1), shares('energy', c, 1)) < 1, `c ${c}, kT 1: ${apart(shares('lambda', c, 1), shares('energy', c, 1)).toFixed(2)} points`);
    assert.ok(apart(shares('lambda', c, 4), shares('energy', c, 4)) < 0.2, `c ${c}, kT 4`);
  }
});
test('the generic theory in the engine: whatever else the Probe says (but Λ), T + T̄ strikes it (bit for bit), its frames name it, and it plays the model\'s lines at its c (within 0.5 dB); c glides on a ringing key, so a ring at kT 0.15 taken from c = 1 to 1000 loses its note (to under −60 dB of its second line), as one struck there has none', () => {
  const o = { theory: 'generic', charge: 1000, ringTemp: 0.17, cooling: 20, pickupR: 0, energy: 6 }, f = keyFreq(45);
  const x = mono(P(o), [[0, 'on', 45, 1]], 0.7);
  for (const probe of ['heat', 'modulus', 'quench', 'primary']) {
    const y = mono(P({ ...o, probe }), [[0, 'on', 45, 1]], 0.7);
    assert.ok(y.every((v, i) => v === x[i]), `Probe ${probe}: T + T̄`);
  }
  const bL = new Float32Array(BL), bR = new Float32Array(BL), e = new Engine(FS);
  let got = null;
  e.post = (msg) => { if (msg.type === 'frame' && msg.rings.length) got = msg.rings[0]; };
  try { e.setParams(P({ ...o, probe: 'heat' })); e.noteOn(57, 0.7); for (let b = 0; b < 40 && !got; b++) e.process(bL, bR, BL); } finally { e.destroy?.(); }
  assert.equal(got?.theory, 'generic', 'its frames: the generic theory'); assert.equal(got?.probe, 'energy', 'struck by T + T̄');
  for (const c of [1, 1000]) for (const kT of [0, 0.17]) {
    const params = P({ ...o, charge: c, ringTemp: kT }), x = mono(params, [[0, 'on', 45, 1]], 0.7);
    const want = M.probeLines({ probe: 'energy', theory: 'generic', kT, f, eps: 6 * Math.exp(-0.4 / 20), cooled: 0.4 / 20, pulse: params.pulse, c }).lines;
    for (const l of want.filter((l) => l.amp > 1e-3 * want[0].amp).slice(0, 5)) {
      const heard = phasor(x, l.f, 0.1, 0.7).amp / OUT;
      assert.ok(Math.abs(20 * Math.log10(heard / l.amp)) < 0.5, `c ${c}, kT ${kT}: the line at ${(l.f / f).toFixed(3)} × the note: ${heard.toFixed(4)} vs ${l.amp.toFixed(4)}`);
    }
  }
  const glided = mono(P({ ...o, charge: 1, ringTemp: 0.15 }), [[0, 'on', 45, 1], [0.2, 'param', 'charge', 1000]], 1.6);
  const before = phasor(glided, f, 0.05, 0.2).amp / phasor(glided, 2 * f, 0.05, 0.2).amp, after = phasor(glided, f, 1.1, 1.6).amp / phasor(glided, 2 * f, 1.1, 1.6).amp;
  assert.ok(20 * Math.log10(before) > -20, `at c = 1 the note: ${(20 * Math.log10(before)).toFixed(1)} dB of the second line`);
  assert.ok(20 * Math.log10(after) < -60, `glided to c = 1000: ${(20 * Math.log10(after)).toFixed(1)} dB`);
});
test('the generic theory\'s controls: the Probe list offers T + T̄ and Λ alone and shows T + T̄ whatever else the Probe says, Central charge c shows only on it (from 1 to 1000), the Named theory and Named primary hide, Ring temperature shows', () => {
  const probe = param('probe'), offered = (o) => probe.options.map(([k]) => k).filter((k) => probe.offers(k, P(o))).join(' ');
  assert.equal(offered({ theory: 'generic' }), 'energy lambda');
  for (const p of ['heat', 'modulus', 'lightest', 'quench', 'primary']) assert.equal(probe.shows(P({ theory: 'generic', probe: p })), 'energy', p);
  assert.equal(probe.shows(P({ theory: 'generic', probe: 'lambda' })), 'lambda');
  const charge = param('charge');
  assert.ok(charge.showIf(P({ theory: 'generic' })) && !charge.showIf(P({ theory: 'circle' })), 'Central charge c');
  assert.deepEqual([charge.min, charge.max, charge.def], [1, 1000, 100]);
  assert.ok(!param('named').showIf(P({ theory: 'generic' })) && !param('namedPrimary').showIf(P({ theory: 'generic', probe: 'primary' })), 'the Named lists hide');
  assert.ok(param('ringTemp').showIf(P({ theory: 'generic', probe: 'heat' })), 'Ring temperature');
  assert.equal(theoryId(P({ theory: 'generic' })), 'generic');
});
test('Λ in the engine and the controls: the Probe list offers it on every theory and shows it, heat in its place under a mass, on a strip and gauged as the engine heats them (bit for bit); Ring temperature shows with it on the generic theory alone; the engine plays the model\'s lines, cold on the Ising model, the icosahedral theory and the circle under a flux and cold or warm on the generic theory (within 0.5 dB), and its frames name it; a held key follows a switch to it, with no hit', () => {
  const probe = param('probe'), f = keyFreq(45);
  for (const o of [{ theory: 'circle' }, { theory: 'orbifold' }, controlsOf('icosahedral'), ISING_AT, controlsOf(BEYOND[0]), { theory: 'generic' }]) {
    assert.ok(probe.offers('lambda', P(o)), `${JSON.stringify(o)}: offered`);
    assert.equal(probe.shows(P({ ...o, probe: 'lambda' })), 'lambda', `${JSON.stringify(o)}: shown`);
    assert.equal(param('ringTemp').showIf(P({ ...o, probe: 'lambda' })), o.theory === 'generic', `${JSON.stringify(o)}: Ring temperature`);
  }
  for (const o of [{ ...ISING, mass: 0.7 }, { ...DIRAC, mass: -1 }, { shape: 'strip' }, { theory: 'gauged', gauge: 0.5 }]) {
    assert.ok(!probe.showIf(P(o)), `${JSON.stringify(o)}: not offered`);
    const a = mono(P({ ...o, probe: 'lambda' }), [[0, 'on', 57, 0.8]], 0.3), b = mono(P({ ...o, probe: 'heat' }), [[0, 'on', 57, 0.8]], 0.3);
    assert.ok(a.every((v, i) => v === b[i]), `${JSON.stringify(o)}: heated`);
  }
  for (const [o, kT, c] of [[ISING_AT, 0], [controlsOf('icosahedral'), 0], [{ theory: 'circle', radius: 1.618, flux: 0.25 }, 0], [{ theory: 'generic', charge: 1 }, 0, 1], [{ theory: 'generic', charge: 1 }, 0.3, 1], [{ theory: 'generic', charge: 1000 }, 0.17, 1000]]) {
    const params = P({ ...o, probe: 'lambda', ringTemp: kT, cooling: 20, pickupR: 0, energy: 6 }), x = mono(params, [[0, 'on', 45, 1]], 0.7);
    const want = M.probeLines({ probe: 'lambda', theory: theoryId(params), R: radiusOf(params), flux: o.flux ?? 0, kT, f, eps: 6 * Math.exp(-0.4 / 20), cooled: 0.4 / 20, pulse: params.pulse, c }).lines;
    assert.ok(want.length > 3, `${JSON.stringify(o)}: lines`);
    for (const l of want.filter((l) => l.amp > 1e-3 * want[0].amp).slice(0, 5)) {
      const heard = phasor(x, l.f, 0.1, 0.7).amp / OUT;
      assert.ok(Math.abs(20 * Math.log10(heard / l.amp)) < 0.5, `${JSON.stringify(o)}, kT ${kT}: the line at ${(l.f / f).toFixed(3)} × the note: ${heard.toFixed(4)} vs ${l.amp.toFixed(4)}`);
    }
  }
  const bL = new Float32Array(BL), bR = new Float32Array(BL), e = new Engine(FS);
  let got = null;
  e.post = (msg) => { if (msg.type === 'frame' && msg.rings.length) got = msg.rings[0]; };
  try { e.setParams(P({ ...ISING_AT, probe: 'lambda' })); e.noteOn(57, 0.7); for (let b = 0; b < 40 && !got; b++) e.process(bL, bR, BL); } finally { e.destroy?.(); }
  assert.equal(got?.probe, 'lambda', 'its frames: struck by Λ');
  // a held key follows a switch from T + T̄ to Λ: its lines as Λ would have left them, as far cooled (line k over line 5,
  // against Λ struck alike), with no hit
  const t = at(0.3), gen = { theory: 'generic', charge: 1, cooling: 20 }, fk = keyFreq(57);
  const y = mono(P({ ...gen, probe: 'energy' }), [[0, 'on', 57, 0.7], [t, 'param', 'probe', 'lambda']], 0.8), fresh = mono(P({ ...gen, probe: 'lambda' }), [[0, 'on', 57, 0.7]], 0.8);
  for (const k of [3, 4, 6, 7]) near(phasor(y, k * fk, t + 0.1, t + 0.4).amp / phasor(y, 5 * fk, t + 0.1, t + 0.4).amp, phasor(fresh, k * fk, t + 0.1, t + 0.4).amp / phasor(fresh, 5 * fk, t + 0.1, t + 0.4).amp, 0.02, `T + T̄ to Λ, held: line ${k} over line 5`);
  assert.ok(Math.abs(dB(power(y, t + 0.03, t + 0.13) / power(y, t - 0.1, t))) < 0.5, `T + T̄ to Λ, held: ${dB(power(y, t + 0.03, t + 0.13) / power(y, t - 0.1, t)).toFixed(2)} dB from before`);
});

console.log('The String view (2dcft-sheet.js)');
test('the String\'s Ward table is the Virasoro algebra\'s: ⟨h| L₁^N L_(M−N) L₋₁^M |h⟩/(N! M!) from the commutators [L_k, L₋₁] = (k + 1) L_(k−1) alone, for h = 1/16, ½, 2', () => {
  for (const h of [1 / 16, 0.5, 2]) {
    const n = 12, B = wardTable(h, n);
    // L_k L₋₁^M |h⟩ = f(k, M) L₋₁^(M−k) |h⟩: f(k, M) = (k + 1) f(k − 1, M − 1) + f(k, M − 1), f(0, M) = h + M, f(k > M) = 0
    const f = (k, M) => (k > M ? 0 : k === 0 ? h + M : k === -1 ? 1 : (k + 1) * f(k - 1, M - 1) + f(k, M - 1));
    let fact = [1];
    for (let i = 1; i <= n; i++) fact.push(fact[i - 1] * i);
    const poch = (a, k) => { let p = 1; for (let i = 0; i < k; i++) p *= a + i; return p; };
    for (let N = 0; N <= n; N++) {
      for (let M = N; M <= n; M++) {
        const want = (f(M - N, M) * poch(2 * h, N)) / fact[M]; // ⟨h|L₁^N L₋₁^N|h⟩ = N! (2h)_N
        near(B[N * (n + 1) + M], want, 1e-12, `h = ${h}, N = ${N}, M = ${M}`);
        assert.equal(B[M * (n + 1) + N], B[N * (n + 1) + M]);
      }
    }
  }
});
test('the String\'s pulse is the state e^(−εH) O|0⟩\'s energy density, h sinh²ε / 2π(cosh ε − cos x)² each way (to 1e-4), its energy Δ coth ε (to 1e-9), for a scalar, T and a light field', () => {
  for (const [h, hb, eps] of [[0.5, 0.5, 0.3], [2, 0, 0.2], [0.0625, 0.0625, 0.5], [1, 1, 0.15]]) {
    const d = familyDensity(h, hb, (E) => Math.exp(-eps * E), { G: 64 });
    for (let i = 0; i < 64; i++) {
      const x = (TAU * i) / 64, shape = (w) => (w * Math.sinh(eps) ** 2) / (TAU * (Math.cosh(eps) - Math.cos(x)) ** 2);
      near(d.left[i], shape(h), 1e-4, `h = ${h}, ε = ${eps}, x = ${x.toFixed(2)} (left)`);
      if (hb > 0) near(d.right[i], shape(hb), 1e-4, `(right)`); else assert.equal(d.right[i], 0);
    }
    near(d.mean, (h + hb) / Math.tanh(eps), 1e-9, `⟨Δ⟩, h = ${h}`);
  }
});
test('the String\'s probe pulse holds the energy the engine shares out to the probe\'s lines: Σ w (pa + pe) e^(−(2πτw)²) over its weight, cold, for T + T̄, the modulus, the lightest operator and Λ (at c = ½, 1 and 1000)', () => {
  for (const [probe, theory, R, c] of [['energy', 'circle', 1.3], ['modulus', 'circle', 1.618], ['lightest', 'A4', 1], ['lightest', 'orbifold', 1.5], ['lambda', 'A3', 1, 0.5], ['lambda', 'circle', 1.3, 1], ['lambda', 'generic', 1, 1000]]) {
    const note = M.probeNote(probe, theory, R), tau = 0.04;
    const { lines } = M.probeSpectrum({ probe, theory, R, beta: 0, D: 80, c });
    let W = 0, WE = 0;
    for (const l of lines) { const p = (l.pa + l.pe) * Math.exp(-(((TAU * tau * l.w) / note) ** 2)); W += p; WE += p * l.w; }
    const d = probeDensity(probe, probe === 'lightest' ? note : 2, note, tau, 0, { c });
    near(d.mean, WE / W, 1e-6, `${probe} on ${theory}`);
  }
});
test('the String\'s field: its sectors and zero modes weigh as the ring\'s ensemble, ⟨Δ⟩, ⟨h⟩ and ⟨h̄⟩ to 1e-9 against the partition function (the orbifold\'s from its circles, (Z_R + 2Z₂ − Z₁)/2), turning or not', () => {
  for (const theory of ['circle', 'orbifold']) {
    for (const R of [1, 1.618, 3]) {
      for (const [beta, om] of [[2, 0], [0.5, 0], [1, 0.5], [0.3, -0.3]]) {
        const bL = beta * (1 - om), bR = beta * (1 + om);
        let h = 0, hb = 0;
        for (const o of outcomes(theory, R, bL, bR)) {
          // a cat state of the parity projection holds k|α|² tanh Σ|α|²: the reduced Gaussian counts against
          let eh = o.h, ehb = o.hb;
          const sg = o.reduced ? -1 : 1;
          for (let i = 0; i < 4000; i++) {
            const k = o.sector === 'twisted' ? i + 0.5 : i + 1, n = (b) => { const v = 1 / Math.expm1(b * k); return o.reduced ? v / (1 + 2 * v) : v; };
            eh += sg * k * n(bL); ehb += sg * k * n(bR);
            if (Math.exp(-Math.min(bL, bR) * k) < 1e-18) break;
          }
          h += o.p * eh; hb += o.p * ehb;
        }
        const e = M.ensemble(theory, R, beta, om);
        near(h + hb, e.mean, 1e-9, `${theory} R = ${R} β = ${beta} Ω = ${om}: ⟨Δ⟩`);
        near(h, e.h, 1e-9, '⟨h⟩'); near(hb, e.hb, 1e-9, '⟨h̄⟩');
      }
    }
  }
});
test('the String\'s field moves as the boson does: its energy (R²/4π)∫(φ̇² + φ′²)dσ, from the drawn φ(σ, t), is its state\'s, h + h̄ of its zero modes (but a twisted ground state\'s ⅛) and k|α|² for each wave, on the circle and in a twisted sector', () => {
  let rnd = 7;
  const random = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  // (the orbifold's U in the middle of its first twisted outcome's share)
  const twistedU = (R, bL, bR) => {
    let acc = 0;
    for (const o of outcomes('orbifold', R, bL, bR)) { if (o.sector === 'twisted' && !o.reduced) return acc + o.p / 2; acc += o.p; }
    return NaN;
  };
  for (const [theory, R, beta, U] of [['circle', 1.4, 0.3, 0.93], ['circle', 2, 0.15, 0.6], ['orbifold', 1.7, 0.4, twistedU(1.7, 0.4, 0.48)]]) {
    const sd = { ...seed(random), U }, f = fieldState(theory, R, beta, beta * 1.2, sd);
    if (theory === 'orbifold') assert.equal(f.sector, 'twisted');
    const G = 4096, dt = 1e-4, rows = fieldGrid(f, [0.3 - dt, 0.3, 0.3 + dt], G);
    let e = 0;
    for (let c = 0; c < G; c++) {
      // once round, φ comes back wound n times, or (twisted) reflected in its fixed point
      const at = (r, cc) => {
        const v = rows[r * G + ((cc + G) % G)];
        if (cc >= 0 && cc < G) return v;
        return f.sector === 'twisted' ? 2 * f.fixed - v : v + Math.sign(cc) * TAU * f.w;
      };
      const phit = (rows[2 * G + c] - rows[c]) / (2 * dt), phis = (at(1, c + 1) - at(1, c - 1)) / (2 * TAU / G);
      e += ((R * R) / (4 * Math.PI)) * (phit * phit + phis * phis) * (TAU / G);
    }
    // (a twisted state's ⅛ is its half-integer waves' zero-point shift, which no classical wave holds)
    near(e, fieldEnergy(f) - (f.sector === 'twisted' ? 1 / 8 : 0), 2e-3, `${theory} R = ${R}`);
    assert.ok(fieldEnergy(f) > f.h + f.hb, 'its waves hold some of it');
  }
});
test('CPU: ten rings struck by the lightest operator on a hot turning circle, each slid to its own rim speed as the wheel moves the radius, render in under 30 % of real time', () => {
  const e = new Engine(FS), bL = new Float32Array(BL), bR = new Float32Array(BL);
  e.setParams(P({ probe: 'lightest', ringTemp: 3, rotation: 0.5, cooling: 20 }));
  for (let i = 0; i < 10; i++) e.noteOn(40 + 3 * i, 1);
  for (let b = 0; b < 40; b++) e.process(bL, bR, BL);
  const n = Math.round(FS / BL), t0 = performance.now();
  for (let b = 0; b < n; b++) {
    for (let i = 0; i < 10; i++) e.handle({ type: 'slide', key: 40 + 3 * i, value: 0.05 * i + (0.3 * b) / n });
    e.setParams(P({ probe: 'lightest', ringTemp: 3, rotation: 0.5, cooling: 20, radius: 1.2 + (0.5 * b) / n }));
    e.process(bL, bR, BL);
  }
  const share = (performance.now() - t0) / 1000;
  assert.ok(share < 0.3, `${(100 * share).toFixed(1)} % of real time`);
});

test('CPU: ten rings struck by the lightest operator on a hot turning orbifold, its twist field σ, each slid to its own rim speed as the wheel moves the radius, render in under 30 % of real time', () => {
  const e = new Engine(FS), bL = new Float32Array(BL), bR = new Float32Array(BL), o = { theory: 'orbifold', probe: 'lightest', ringTemp: 3, rotation: 0.5, cooling: 20 };
  e.setParams(P(o));
  for (let i = 0; i < 10; i++) e.noteOn(40 + 3 * i, 1);
  for (let b = 0; b < 40; b++) e.process(bL, bR, BL);
  const n = Math.round(FS / BL), t0 = performance.now();
  for (let b = 0; b < n; b++) {
    for (let i = 0; i < 10; i++) e.handle({ type: 'slide', key: 40 + 3 * i, value: 0.05 * i + (0.3 * b) / n });
    e.setParams(P({ ...o, radius: 1.2 + (0.5 * b) / n }));
    e.process(bL, bR, BL);
  }
  const share = (performance.now() - t0) / 1000;
  assert.ok(share < 0.3, `${(100 * share).toFixed(1)} % of real time`);
});
// (a cosine's twisted sectors, summed at the ring's temperature on 1024 or 2048 points, cost the most: 2dcft-warm.h;
// each ring's about three times the circle's vertex operator's)
test('CPU: five rings struck by a cosine on a warm turning orbifold (momentum and winding 1, kT one quantum), each slid to its own rim speed as the wheel moves the radius, render in under 45 % of real time', () => {
  const e = new Engine(FS), bL = new Float32Array(BL), bR = new Float32Array(BL), o = { theory: 'orbifold', probe: 'primary', momentum: 1, winding: 1, ringTemp: 1, rotation: 0.5, cooling: 20 };
  e.setParams(P(o));
  for (let i = 0; i < 5; i++) e.noteOn(40 + 3 * i, 1);
  for (let b = 0; b < 40; b++) e.process(bL, bR, BL);
  const n = Math.round(FS / BL), t0 = performance.now();
  for (let b = 0; b < n; b++) {
    for (let i = 0; i < 5; i++) e.handle({ type: 'slide', key: 40 + 3 * i, value: 0.05 * i + (0.3 * b) / n });
    e.setParams(P({ ...o, radius: 1.2 + (0.5 * b) / n }));
    e.process(bL, bR, BL);
  }
  const share = (performance.now() - t0) / 1000;
  assert.ok(share < 0.45, `${(100 * share).toFixed(1)} % of real time`);
});
// (τ's blocks are σ's dressed; its hottest ring, 1.5 quanta of its own note (TAU_KT), only the Primaries keyboard's reaches)
test('CPU: five rings struck by the excited twist field τ on a hot turning orbifold (Ring temperature 4 quanta of σ\'s, 4/9 of its own; the Primaries keyboard\'s hottest, held at 1.5 of its own, is what this was before a Primary strike counted the gap\'s quanta), each slid to its own rim speed as the wheel moves the radius, render in under 45 % of real time, and a strike holds up no block past 10 ms', () => {
  const e = new Engine(FS), bL = new Float32Array(BL), bR = new Float32Array(BL), o = { theory: 'orbifold', probe: 'primary', twist: 'tau', ringTemp: 4, rotation: 0.5, cooling: 20 };
  e.setParams(P(o));
  let worst = 0;
  for (let i = 0; i < 5; i++) { e.noteOn(40 + 3 * i, 1); const t = performance.now(); e.process(bL, bR, BL); worst = Math.max(worst, performance.now() - t); }
  for (let b = 0; b < 40; b++) e.process(bL, bR, BL);
  const n = Math.round(FS / BL), t0 = performance.now();
  for (let b = 0; b < n; b++) {
    for (let i = 0; i < 5; i++) e.handle({ type: 'slide', key: 40 + 3 * i, value: 0.05 * i + (0.3 * b) / n });
    e.setParams(P({ ...o, radius: 1.2 + (0.5 * b) / n }));
    e.process(bL, bR, BL);
  }
  const share = (performance.now() - t0) / 1000;
  assert.ok(share < 0.45, `${(100 * share).toFixed(1)} % of real time`);
  assert.ok(worst < 10, `a strike: ${worst.toFixed(2)} ms`);
});
test('CPU: ten rings struck by the lightest operator on a hot turning circle under a flux, each slid along its key (A slide moves the flux) as the wheel moves the radius, render in under 30 % of real time', () => {
  const e = new Engine(FS), bL = new Float32Array(BL), bR = new Float32Array(BL), o = { probe: 'lightest', ringTemp: 3, rotation: 0.5, cooling: 20, slideTo: 'flux', flux: 0.1 };
  e.setParams(P(o));
  for (let i = 0; i < 10; i++) e.noteOn(40 + 3 * i, 1);
  for (let b = 0; b < 40; b++) e.process(bL, bR, BL);
  const n = Math.round(FS / BL), t0 = performance.now();
  for (let b = 0; b < n; b++) {
    for (let i = 0; i < 10; i++) e.handle({ type: 'slide', key: 40 + 3 * i, value: 0.05 * i + (0.3 * b) / n });
    e.setParams(P({ ...o, radius: 1.2 + (0.5 * b) / n }));
    e.process(bL, bR, BL);
  }
  const share = (performance.now() - t0) / 1000;
  assert.ok(share < 0.3, `${(100 * share).toFixed(1)} % of real time`);
});

// the minimal models and the theories past c = 1, where every chunk's β costs a sum over the characters
const cpuShare = (o, rings, slide) => {
  const e = new Engine(FS), bL = new Float32Array(BL), bR = new Float32Array(BL);
  e.setParams(P(o));
  for (let i = 0; i < rings; i++) e.noteOn(40 + 3 * i, 1);
  for (let b = 0; b < 40; b++) e.process(bL, bR, BL);
  const n = Math.round(FS / BL), t0 = performance.now();
  for (let b = 0; b < n; b++) {
    if (slide) for (let i = 0; i < rings; i++) e.handle({ type: 'slide', key: 40 + 3 * i, value: 0.05 * i + (0.3 * b) / n });
    e.process(bL, bR, BL);
  }
  const share = (performance.now() - t0) / 1000;
  e.destroy();
  return share;
};
test('CPU: ten rings of the E₈ minimal model at m = 29, turning at 99 % of v, struck hard and held, render in under 80 % of real time', () => {
  const share = cpuShare({ ...controlsOf('E29'), rotation: 0.99, energy: 16, cooling: 20 }, 10, false);
  assert.ok(share < 0.8, `${(100 * share).toFixed(1)} % of real time`);
});
test('CPU: five heated rings of the E₈ minimal model at m = 29, each slid to its own rim speed, render in under 80 % of real time', () => {
  const share = cpuShare({ ...controlsOf('E29'), energy: 16, cooling: 20 }, 5, true);
  assert.ok(share < 0.8, `${(100 * share).toFixed(1)} % of real time`);
});
test('CPU: ten rings of the N = 1 minimal model at m = 30 struck by T + T̄ on a hot ring, each slid to its own rim speed, render in under 80 % of real time', () => {
  const share = cpuShare({ ...controlsOf('N30'), probe: 'energy', ringTemp: 3, cooling: 20 }, 10, true);
  assert.ok(share < 0.8, `${(100 * share).toFixed(1)} % of real time`);
});
test('CPU: ten heated rings of the Ising model off T_c, struck hard and held, render in under 80 % of real time', () => {
  const share = cpuShare({ ...ISING, mass: 1, energy: 16, cooling: 20 }, 10, false);
  assert.ok(share < 0.8, `${(100 * share).toFixed(1)} % of real time`);
});
test('CPU: ten heated rings of the Dirac fermion off criticality, each slid along its key (A slide moves the mass), render in under 90 % of real time', () => {
  const share = cpuShare({ ...DIRAC, mass: 0.3, slideTo: 'mass', energy: 16, cooling: 20 }, 10, true);
  assert.ok(share < 0.9, `${(100 * share).toFixed(1)} % of real time`);
});
test('CPU: ten heated rings of the Ising model, each slid through T_c (A slide moves the mass), render in under 90 % of real time', () => {
  const share = cpuShare({ ...ISING, mass: -0.3, slideTo: 'mass', energy: 16, cooling: 20 }, 10, true);
  assert.ok(share < 0.9, `${(100 * share).toFixed(1)} % of real time`);
});
test('CPU: changing Pickups apart and Ring temperature under ten hot vertex operators, each ring at its own rim speed, holds up no block past 10 ms (the rings take turns computing their spectra again)', () => {
  const o = { probe: 'primary', momentum: 3, winding: 2, ringTemp: 3, cooling: 20 };
  const e = new Engine(FS), bL = new Float32Array(BL), bR = new Float32Array(BL);
  e.setParams(P(o));
  for (let i = 0; i < 10; i++) { e.noteOn(40 + 3 * i, 1); e.handle({ type: 'slide', key: 40 + 3 * i, value: 0.05 * i }); }
  for (let b = 0; b < 100; b++) e.process(bL, bR, BL);
  let worst = 0;
  for (const ch of [{ pickupR: 90, ringTemp: 2.5 }, { pickupR: 10, ringTemp: 3.5 }, { pickupR: 60, ringTemp: 2 }]) {
    e.setParams(P({ ...o, ...ch }));
    for (let b = 0; b < 40; b++) { const t = performance.now(); e.process(bL, bR, BL); worst = Math.max(worst, performance.now() - t); }
  }
  e.destroy();
  assert.ok(worst < 10, `${worst.toFixed(2)} ms`);
});

test('output level is sane (peak 0.02 – 1 at full velocity, every preset)', () => {
  PRESETS.forEach((pr, i) => {
    let pk = 0;
    // (on the Primaries keyboard its first keys: the Ising model has three; in Fusion and Mirror for long enough to hear the answer too, and in Canon a short note and its image)
    for (const k of ['primaries', 'fusion'].includes(pr.p.mode) ? [60, 61, 62] : [21, 45, 69, 96, 108]) for (const v of mono(P(pr.p), [[0, 'on', k, 1], ...(pr.p.mode === 'canon' ? [[0.1, 'off', k]] : [])], ['fusion', 'mirror'].includes(pr.p.mode) ? 0.9 : pr.p.mode === 'canon' ? 0.4 + P(pr.p).answerAfter : 0.3)) pk = Math.max(pk, Math.abs(v));
    assert.ok(pk > 0.02 && pk < 1, `${pr.name}: peak ${pk}`);
  });
});

// What the Quality setting trims (the README's Quality section): fewer rings at once and fewer
// lines in each, checked without timing, and the sound a note keeps.
test('Quality: past 16 rings at Medium and 8 at Low the oldest is damped and cools away; a note keeps its pitch and level', () => {
  const bL = new Float32Array(BL), bR = new Float32Array(BL);
  for (const [quality, cap] of [['high', 32], ['medium', 16], ['low', 8]]) {
    const e = new Engine(FS);
    e.setQuality(quality); e.setParams(P()); e.setSustain(true);
    let ok = true;
    for (let i = 0; i < 36; i++) { e.noteOn(36 + i, 0.7); for (let b = 0; b < 10; b++) { e.process(bL, bR, BL); ok &&= bL.every(Number.isFinite); } }
    for (let b = 0; b < 1500; b++) e.process(bL, bR, BL); // the damped rings cool away
    assert.ok(ok, `${quality}: NaN`);
    assert.equal(e.voiceCount(), cap, `${quality}: rings ringing`);
  }
  for (const [o, k] of [[{}, 48], [{ radius: 1, energy: 16 }, 69], [{ ...controlsOf('icosahedral') }, 84]]) {
    const f = keyFreq(k), hi = mono(P(o), [[0, 'on', k, 1]], 0.5), soft = mono(P(o), [[0, 'on', k, 0.25]], 0.5);
    for (const quality of ['medium', 'low']) {
      const x = mono(P(o), [[0, 'on', k, 1]], 0.5, { quality }), d = dB(power(x, 0.05, 0.5) / power(hi, 0.05, 0.5));
      const y = mono(P(o), [[0, 'on', k, 0.25]], 0.5, { quality }), c = cents(peak(y, f, 0.05, 0.5), peak(soft, f, 0.05, 0.5));
      assert.ok(Math.abs(c) < 0.1 && Math.abs(d) < 0.5, `${JSON.stringify(o)} key ${k} at ${quality}: ${c.toFixed(3)} ¢, ${d.toFixed(2)} dB`);
    }
  }
});
test('CPU: ten rings, struck hard and held, render in under 30 % of real time', () => {
  const e = new Engine(FS), bL = new Float32Array(BL), bR = new Float32Array(BL);
  e.setParams(P({ energy: 16, cooling: 20 }));
  for (let i = 0; i < 10; i++) e.noteOn(40 + 3 * i, 1);
  for (let b = 0; b < 40; b++) e.process(bL, bR, BL);
  const n = Math.round(FS / BL), t0 = performance.now();
  for (let b = 0; b < n; b++) e.process(bL, bR, BL);
  const share = (performance.now() - t0) / 1000;
  assert.ok(share < 0.3, `${(100 * share).toFixed(1)} % of real time`);
});

// ---- Mode: Primaries (2dcft-keys.h): one ring, a primary on each key -------------------------------------
const KEY_FIRST = 60;
const KP = (o = {}) => P({ mode: 'extended', ...o });
const pairsOf = (list) => list.map((k) => [k.h, k.hb]);
const sortPairs = (l) => { const by = (x) => (Math.abs(x) < 1e-9 ? 0 : x); return [...l].sort((a, b) => by(a[0] + a[1] - (b[0] + b[1])) || by(Math.abs(a[0] - a[1]) - Math.abs(b[0] - b[1])) || b[0] - b[1]); };
const samePairs = (a, b, what) => {
  assert.equal(a.length, b.length, `${what}: ${a.length} keys, not ${b.length}`);
  sortPairs(a).forEach(([h, hb], i) => { const [h2, hb2] = sortPairs(b)[i]; assert.ok(Math.abs(h - h2) < 1e-9 && Math.abs(hb - hb2) < 1e-9, `${what}: key ${i + 1} (${h}, ${hb}), not (${h2}, ${hb2})`); });
};
// the circle at R² = p/q, from its lattice alone: every (m, n) of a box far larger than the classes need, its charges
// (j, j̄) = (mq + np, mq − np) reduced mod 2pq into (−pq, pq], each class's weights j²/4pq, j̄²/4pq
function latticeClasses(p, q) {
  const N = 2 * p * q, red = (j) => { j = ((j % N) + N) % N; return j > N / 2 ? j - N : j; }, seen = new Map();
  for (let m = -3 * p; m <= 3 * p; m++) for (let n = -3 * q; n <= 3 * q; n++) {
    const j = red(m * q + n * p), jb = red(m * q - n * p);
    seen.set(`${j} ${jb}`, [(j * j) / (2 * N), (jb * jb) / (2 * N)]);
  }
  return [...seen.values()];
}
const distinct = (pairs) => [...new Map(pairs.map(([h, hb]) => [`${h.toFixed(9)} ${hb.toFixed(9)}`, [h, hb]])).values()];
// a key for each weights and their mirror image (h̄, h), the one of h ≥ h̄; and both of what a keyboard's keys strike
const unmirrored = (pairs) => distinct(pairs).filter(([h, hb]) => h > hb - 1e-9);
const struckBy = (keys) => keys.flatMap((k) => (k.primary.pair ? [[k.h, k.hb], [k.hb, k.h]] : [[k.h, k.hb]]));
const RATIONALS = [[1, 1], [2, 1], [3, 2], [4, 1], [5, 2], [4, 3], [5, 3], [7, 2], [8, 1], [5, 4], [7, 4]];
test('Primaries keyboard, the circle at R² = p/q: the extended algebra\'s 2pq classes (j, j̄) = (mq + np, mq − np) mod 2pq, as its lattice reduces them (h = j²/4pq), and (p + 1)(q + 1)/2 keys (each class with its conjugate and their mirror images one), every one of the classes\' weights struck once, lightest first; its R and 1/R one keyboard', () => {
  for (const [p, q] of RATIONALS) {
    const R = Math.sqrt(p / q), lattice = latticeClasses(p, q);
    assert.equal(lattice.length, 2 * p * q, `R² = ${p}/${q}: the lattice's classes`);
    samePairs(M.circleClasses(p, q).map((c) => [c.h, c.hb]), lattice, `R² = ${p}/${q}: the classes`);
    const keys = M.keys('circle', R);
    assert.equal(keys.length, ((p + 1) * (q + 1)) / 2, `R² = ${p}/${q}: keys`);
    assert.equal(keys[0].probe, 'energy', `R² = ${p}/${q}: 𝟙 first`);
    samePairs(pairsOf(keys), unmirrored(lattice), `R² = ${p}/${q}: the keys' weights`);
    samePairs(struckBy(keys), distinct(lattice), `R² = ${p}/${q}: the weights the keys strike`);
    for (let i = 1; i < keys.length; i++) assert.ok(keys[i].h + keys[i].hb >= keys[i - 1].h + keys[i - 1].hb - 1e-12, `R² = ${p}/${q}: key ${i} lighter than the one before`);
    // and each key's operator has its class's weights at R (the model's own vertex operator)
    for (const k of keys.slice(1)) { const f = M.primary('circle', R, k.primary); assert.ok(Math.abs(f.h - k.h) < 1e-6 && Math.abs(f.hb - k.hb) < 1e-6, `R² = ${p}/${q}: (${k.primary.m}, ${k.primary.n}) is (${f.h}, ${f.hb}), its key (${k.h}, ${k.hb})`); }
    samePairs(pairsOf(M.keys('circle', 1 / R)), pairsOf(keys), `R² = ${p}/${q} and its T-dual`);
    assert.deepEqual(M.rationalSquare(R), { p, q }, `R² = ${p}/${q} found`);
  }
  // the presets' radii, to six places, are the rationals they name
  assert.deepEqual(M.rationalSquare(1.414214), { p: 2, q: 1 }); assert.deepEqual(M.rationalSquare(1.224745), { p: 3, q: 2 });
  assert.equal(M.rationalSquare(1.618034), null, 'the golden radius');
});
test('Primaries keyboard, the orbifold: 3 keys more than the circle\'s at R² = p/q (Dijkgraaf, Verlinde and Verlinde\'s N + 7 primaries at N = pq, the conjugate cosines and their mirror images one key, σ and τ at the two fixed points one key each); at R = 1 the circle at R = 2\'s (Δ = 1/8, 1/2, 9/8, 2), at R = √2 Ising²\'s (the products of 𝟙, σ and ε: Δ = 1/8, 1/4, 1, 9/8, 2)', () => {
  for (const [p, q] of RATIONALS) assert.equal(M.keys('orbifold', Math.sqrt(p / q)).length, ((p + 1) * (q + 1)) / 2 + 3, `R² = ${p}/${q}`);
  samePairs(pairsOf(M.keys('orbifold', 1)), pairsOf(M.keys('circle', 2)), 'the orbifold at R = 1 and the circle at R = 2');
  const ising = [[0, 0], [1 / 16, 1 / 16], [1 / 2, 1 / 2]], squared = [];
  for (const [a, b] of ising) for (const [c, d] of ising) squared.push([a + c, b + d]);
  samePairs(pairsOf(M.keys('orbifold', Math.SQRT2)), distinct(squared), 'the orbifold at R = √2 and Ising²');
  const o = M.keys('orbifold', Math.SQRT2);
  assert.deepEqual(o.map((k) => k.probe), ['energy', 'primary', 'primary', 'primary', 'primary', 'modulus'], 'σ, the cosines, τ and ∂X∂̄X');
});
// Which primaries (2dcft-fields.h): Virasoro's, and those of the theory's whole chiral algebra.
const weightsUpTo = (list, D) => distinct(list).filter(([h, hb]) => h + hb > 1e-9 && h + hb < D - 1e-6);
test('Virasoro\'s primaries at c = 1, on the circle and the orbifold at rational and other radii and on T, O and I: every one the spectrum has when each representation\'s states (p(N), less p(N − k − 1) at h = k²/4) are taken away in turn, on the keys lightest first, its mirror image with it', () => {
  const at = [...[1, Math.SQRT2, Math.sqrt(1.5), 1.5, 1.618, 2, 2.5, 3, 0.6].flatMap((R) => [['circle', R], ['orbifold', R]]), ['tetrahedral', 1], ['octahedral', 1], ['icosahedral', 1]];
  for (const [t, R] of at) {
    const keys = M.keys(t, R, 'virasoro'), last = keys.at(-1), D = Math.min(12, last.h + last.hb);
    assert.equal(keys.length, 49, `${t} at ${R}: a keyboard without end`);
    samePairs(weightsUpTo(pairsOf(keys), D), weightsUpTo(unmirrored(M.virasoroPrimaries(t, R, D).map((x) => [x.h, x.hb])), D), `${t} at ${R}`);
    const twice = keys.length - distinct(pairsOf(keys)).length; // (only a cosine and σ or τ, or ∂X∂̄X, of the same weights)
    assert.ok(t === 'orbifold' ? twice <= 3 : twice === 0, `${t} at ${R}: ${twice} weights on two keys`);
    for (const k of keys.slice(1)) {
      assert.equal(k.primary.pair, k.h > k.hb + 1e-9, `${t} at ${R}: (${k.h}, ${k.hb}) a pair`);
      if (k.probe === 'primary') { const f = M.primary(t, R, k.primary); assert.ok(Math.abs(f.h - k.h) < 1e-9 && Math.abs(f.hb - k.hb) < 1e-9, `${t} at ${R}: the key's operator is (${f.h}, ${f.hb}), not (${k.h}, ${k.hb})`); }
    }
  }
  // the currents' sum and ∂X∂̄X at every radius; the six-place radii of the presets are the rationals they stand for
  for (const R of [1.3, 1.618, 7]) { const w = pairsOf(M.keys('circle', R, 'virasoro')).map(String); assert.ok(w.includes('1,0') && w.includes('1,1'), `R = ${R}`); }
  samePairs(pairsOf(M.keys('circle', 1.224745, 'virasoro')), pairsOf(M.keys('circle', Math.sqrt(1.5), 'virasoro')), 'R² = 3/2 to six places');
});
test('Virasoro\'s primaries past c = 1: the spectrum times Euler\'s Π(1 − qⁿ)(1 − q̄ⁿ), a Verma module\'s one state each, but for the identity\'s (1 − q)(1 − q̄) and a chiral one\'s (1 − q̄): the same weights on the keys', () => {
  // Π(1 − qⁿ) = Σ_k (−1)^k q^(k(3k − 1)/2)
  const euler = new Map([0, 1, -1, 2, -2, 3, -3].map((k) => [(k * (3 * k - 1)) / 2, k % 2 ? -1 : 1]));
  for (const t of ['Z5', 'N5', 'N12', 'W5', 'C33', 'TT', 'IA4', 'ID5', 'IA9']) {
    const keys = M.keys(t, 1, 'virasoro'), last = keys.at(-1), D = last.h + last.hb, name = (h, hb) => `${Math.round(h * 1e6)} ${Math.round(hb * 1e6)}`;
    assert.equal(keys.length, 49, `${t}: a keyboard without end`);
    const states = M.states(t, 1, D + 0.001), count = new Map(states.map((s) => [name(s.h, s.hb), s.count])), found = [];
    const G = (h, hb) => { let g = 0; for (const [a, x] of euler) for (const [b, y] of euler) g += x * y * (count.get(name(h - a, hb - b)) ?? 0); return g; };
    const chiral = (h) => (h < 0.5 ? 0 : G(h, 0) + (h < 1.5 ? 1 : 0)); // (h, 0)'s
    for (const { h, hb } of states) {
      if (h < hb - 1e-9 || h + hb < 1e-9) continue;
      const zero = hb < 1e-6, one = Math.abs(hb - 1) < 1e-6, whole = Math.abs(h - Math.round(h)) < 1e-6;
      const n = zero ? chiral(h) : one && whole ? G(h, 1) + chiral(h) + (Math.abs(h - 1) < 1e-6 ? chiral(1) - 1 : 0) : G(h, hb);
      assert.ok(Math.round(n) > -1e-6 && Math.abs(n - Math.round(n)) < 1e-6, `${t}: ${n} primaries at (${h}, ${hb})`);
      if (Math.round(n) > 0) found.push([h, hb]);
    }
    samePairs(weightsUpTo(pairsOf(keys), D), weightsUpTo(found, D), t);
  }
});
test('the chiral algebra\'s primaries of a minimal model: the A series\' and the D series\' of an odd graph Virasoro\'s own; the other D, E₆, E₇ and E₈ the representations whose characters, sums of Virasoro\'s over the blocks of Kac labels, make the partition function; the Potts model 𝟙, σ, ε and Z, W₃\'s', () => {
  const blocksOf = (series, g) => {
    const diagonal = (blocks) => blocks.map((b) => [b, b]);
    if (series === 'D') return diagonal(Array.from({ length: (g / 2 + 1) / 2 }, (_, i) => 2 * i + 1).flatMap((l) => (2 * l === g ? [[l], [l]] : [[l, g - l]])));
    if (g === 12) return diagonal([[1, 7], [4, 8], [5, 11]]);
    if (g === 30) return diagonal([[1, 11, 19, 29], [7, 13, 17, 23]]);
    return [...diagonal([[1, 17], [5, 13], [7, 11], [9]]), [[9], [3, 15]], [[3, 15], [9]]]; // E₇
  };
  let larger = 0;
  for (const t of M.THEORIES.filter((x) => /^[ADE]\d+$/.test(x))) {
    const I = M.minimal(t), { m, side, series } = I, g = side === 's' ? m + 1 : m, h = (r, s) => (((m + 1) * r - m * s) ** 2 - 1) / (4 * m * (m + 1));
    const keys = pairsOf(M.keys(t, 1, 'extended')), all = distinct(I.pairs().map(({ a, b }) => [I.h(a), I.h(b)]));
    samePairs(pairsOf(M.keys(t, 1, 'virasoro')), sortPairs(unmirrored(all)).slice(0, 49), `${t}: Virasoro's, the invariant's pairs`);
    if (series === 'A' || (series === 'D' && g % 4 === 0)) { samePairs(keys, sortPairs(unmirrored(all)).slice(0, 49), `${t}: one algebra`); continue; }
    larger++;
    // the blocks' characters make the invariant: Σ χ_B χ̄_B′, term by term
    const name = (r, s) => { const a = [r, s], b = [m - r, m + 1 - s]; return String(a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? a : b); }, at = (l, x) => (side === 's' ? [x, l] : [l, x]);
    const mine = new Map(), theirs = new Map(I.pairs().map(({ a, b, mult }) => { const A = I.kac(a), B = I.kac(b); return [`${name(A.r, A.s)} ${name(B.r, B.s)}`, mult]; }));
    const weights = [], other = side === 's' ? m : m + 1;
    for (let x = 1; x < other / 2; x++) for (const [L, R] of blocksOf(series, g)) {
      for (const a of L) for (const b of R) { const k = `${name(...at(a, x))} ${name(...at(b, x))}`; mine.set(k, (mine.get(k) ?? 0) + 1); }
      const low = (B) => Math.min(...B.map((l) => h(...at(l, x))));
      weights.push([low(L), low(R)]);
    }
    assert.deepEqual(new Map([...mine].sort()), new Map([...theirs].sort()), `${t}: the partition function`);
    samePairs(keys, sortPairs(unmirrored(weights)).slice(0, 49), t);
  }
  assert.ok(larger > 15, `${larger} models of a larger algebra`);
  assert.deepEqual(M.keys('D5', 1, 'extended').map((k) => keyName('D5', k)), ['𝟙', 'σ', 'ε', 'Z']);
});
// SU(2)_1's orbifold by a group of rotations, from the group alone: its turns, [angle, how many elements] of its double cover;
// its double cover's representations by their traces on those, from the spins' V(j) (angle θ: sin((2j + 1)θ/2)/sin(θ/2)), each
// [traces, how many it is] (a complex one with its conjugate, two); and its twisted representations, [N, a, M, over] (2dcft-fields.h)
const spinTrace = (d, th) => { const s = Math.sin(th / 2); return Math.abs(s) > 1e-9 ? Math.sin((d * th) / 2) / s : th < 1 ? d : d * (d % 2 ? 1 : -1); }; // (d = 2j + 1)
const less = (a, b) => a.map((x, i) => x - b[i]), times = (a, b) => a.map((x, i) => x * b[i]);
const ROTATIONS = {
  tetrahedral: { order: 24, count: 21, classes: [[0, 1], [TAU, 1], [Math.PI, 6], [TAU / 3, 8], [(2 * TAU) / 3, 8]], turns: [[3, 1, 3, false], [3, 2, 3, false], [2, 1, 2, true]],
    kinds: (V) => [[V(0), 1], [V(1), 1], [less(V(2), V(1)), 2], [V(0.5), 1], [V(1.5), 2]] },
  // (the half turns about the fourfold axes, then the other six)
  octahedral: { order: 48, count: 28, classes: [[0, 1], [TAU, 1], [Math.PI, 6], [Math.PI, 12], [TAU / 3, 8], [(2 * TAU) / 3, 8], [Math.PI / 2, 6], [1.5 * Math.PI, 6]], turns: [[4, 1, 4, false], [2, 1, 4, true], [3, 1, 3, false], [2, 1, 2, true]],
    kinds: (V) => { const odd = [1, 1, 1, -1, 1, 1, -1, -1], T2 = times(odd, V(1)); return [[V(0), 1], [odd, 1], [V(1), 1], [T2, 1], [less(V(2), T2), 1], [V(0.5), 1], [times(odd, V(0.5)), 1], [V(1.5), 1]]; } },
  // (√5 → −√5, each fivefold turn for three of it, exchanges two pairs of them)
  icosahedral: { order: 120, count: 37, classes: [[0, 1], [TAU, 1], [Math.PI, 30], [TAU / 3, 20], [(2 * TAU) / 3, 20], [TAU / 5, 12], [(2 * TAU) / 5, 12], [(3 * TAU) / 5, 12], [(4 * TAU) / 5, 12]], turns: [[5, 1, 5, false], [5, 2, 5, false], [3, 1, 3, false], [2, 1, 2, true]],
    kinds: (V) => { const other = (f) => f.map((x, i) => (i < 5 ? x : f[[7, 8, 5, 6][i - 5]])), three = other(V(1)); return [[V(0), 1], [V(1), 1], [three, 1], [less(V(3), three), 1], [V(2), 1], [V(0.5), 1], [other(V(0.5)), 1], [V(1.5), 1], [V(2.5), 1]]; } },
};
test('the chiral algebra\'s primaries of T, O and I: SU(2)_1\'s orbifolds\', 21, 28 and 37 (Dong and Jiang; Wu and Zhang), an untwisted one at the least spin of each of the double cover\'s representations, their characters\' |χ|² adding up to the partition function', () => {
  for (const [t, { order, count, classes, turns, kinds }] of Object.entries(ROTATIONS)) {
    const V = (j) => classes.map(([th]) => spinTrace(2 * j + 1, th)), inner = (f, g) => classes.reduce((x, [, n], i) => x + n * f[i] * g[i], 0) / order;
    assert.equal(classes.reduce((x, [, n]) => x + n, 0), order, `${t}: the group`);
    const spins = kinds(V).flatMap(([f, n]) => {
      assert.ok(Math.abs(inner(f, f) - n) < 1e-9, `${t}: a representation of trace ${f}`);
      let j = 0;
      while (inner(f, V(j)) < 0.5) j += 0.5;
      return Array(n).fill(2 * j);
    });
    assert.equal(kinds(V).reduce((x, [f, n]) => x + f[0] ** 2 / n, 0), order, `${t}: every representation of the double cover`);
    const twisted = turns.flatMap(([N, a, M_, over]) => Array.from({ length: 2 * M_ }, (_, i) => { const x = a + N * i, P = 2 * N * M_; return { N, P, x: 2 * x > P ? x - P : x }; }).filter(({ x }) => !over || x > 0));
    assert.equal(spins.length + twisted.length, count, `${t}: ${count} primaries`);
    samePairs(pairsOf(M.keys(t, 1, 'extended')), distinct([...spins.map((j) => (j * j) / 4), ...twisted.map(({ N, x }) => (x * x) / (4 * N * N))].map((h) => [h, h])), t);
    // Σ|χ|² = Z: a twisted one's character Σ q^(x²/4N²)/η over its class of x mod P; the untwisted's together the mean over
    // the group of the two modules' traces, |Σ_{d odd or even} tr_d(g) (q^((d−1)²/4) − q^((d+1)²/4))/η|²
    const t1 = 0.13, t2 = 0.31, q = (h) => { const r = Math.exp(-TAU * t2 * h); return [r * Math.cos(TAU * t1 * h), r * Math.sin(TAU * t1 * h)]; }, abs2 = ([x, y]) => x * x + y * y;
    let eta = [1, 0];
    for (let n = 1; n < 60; n++) { const [x, y] = q(n); eta = [eta[0] * (1 - x) + eta[1] * y, eta[1] * (1 - x) - eta[0] * y]; }
    const e2 = abs2(eta) * Math.exp((-TAU * t2) / 12);
    let Z = 0;
    for (const { N, P, x } of twisted) { const s = [0, 0]; for (let k = -12; k <= 12; k++) { const [u, v] = q((x + k * P) ** 2 / (4 * N * N)); s[0] += u; s[1] += v; } Z += abs2(s); }
    for (const [th, n] of classes) for (const parity of [1, 2]) {
      const s = [0, 0];
      for (let d = parity; d < 30; d += 2) { const a = q((d - 1) ** 2 / 4), b = q((d + 1) ** 2 / 4), c = spinTrace(d, th); s[0] += c * (a[0] - b[0]); s[1] += c * (a[1] - b[1]); }
      Z += (n / order) * abs2(s);
    }
    const want = M.partition(t, 1, t1, t2);
    assert.ok(Math.abs(Z / e2 / want - 1) < 1e-9, `${t}: Σ|χ|² = ${Z / e2}, Z = ${want}`);
  }
});
test('the chiral algebra\'s primaries past c = 1: the representations the theory lists; and Ising × a minimal model, the two factors\' together (Ising × Potts, W₃\'s: 3 × 4 keys, where Virasoro\'s never end)', () => {
  for (const t of ['Z5', 'Z9', 'N5', 'N6', 'W5', 'W6', 'C33', 'C43', 'TT']) samePairs(pairsOf(M.keys(t, 1, 'extended')).slice(1), M.primaries(t).map((f) => [f.h, f.hb]), t);
  for (const m of ['A4', 'D5', 'D7', 'A6', 'E11']) {
    const want = [0, 1 / 16, 1 / 2].flatMap((x) => pairsOf(M.keys(m, 1, 'extended')).map(([h, hb]) => [x + h, x + hb]));
    samePairs(pairsOf(M.keys(`I${m}`, 1, 'extended')), sortPairs(distinct(want)).slice(0, 49), `Ising × ${m}`);
  }
  assert.equal(M.keys('ID5', 1, 'extended').length, 12);
});
test('the primaries past the model\'s own: levels above a vertex operator strike as the vertex operator of the same weights does (cold, (4, 0) and (9/4, 1/4) on the circle), and ∂X, warm and turning at R = 1, as J⁺, its SU(2) partner, alone and with its mirror image; the others warm as cold, past c = 1 too', () => {
  const S = (theory, R, primary, o = {}) => M.probeSpectrum({ probe: 'primary', theory, R, beta: 0, omega: 0, theta: 0.7, D: 20, max: 8000, primary, ...o }).lines;
  const same = (a, b, what) => {
    assert.ok(a.length > 5 && a.length === b.length, `${what}: ${a.length} lines and ${b.length}`);
    a.forEach((l, i) => { const o = b[i], x = [l.w, l.pa, l.pe, ...l.xa, ...l.xe], y = [o.w, o.pa, o.pe, ...o.xa, ...o.xe]; assert.ok(x.every((v, k) => Math.abs(v - y[k]) < 1e-10 * (1 + l.pa)), `${what}: ${x}, not ${y}`); });
  };
  const warm = { beta: 1.3, omega: 0.4 };
  same(S('circle', 1, { m: 0, n: 0, up: 1 }), S('circle', 1, { m: 1, n: 1 }), '∂X cold');
  same(S('circle', 1, { m: 0, n: 0, up: 4 }), S('circle', 1, { m: 2, n: 2 }), '(4, 0)');
  same(S('circle', 2, { m: 2, n: 0, up: 2 }), S('circle', 2, { m: 2, n: 1 }), '(9/4, 1/4)');
  same(S('circle', 1, { m: 0, n: 0, up: 1 }, warm), S('circle', 1, { m: 1, n: 1 }, warm), '∂X warm');
  same(S('circle', 1, { m: 0, n: 0, up: 1, pair: true }, warm), S('circle', 1, { m: 1, n: 1, pair: true }, warm), '∂X + ∂̄X warm');
  same(S('circle', 1.3, { m: 0, n: 0, up: 4 }, warm), S('circle', 1.3, { m: 0, n: 0, up: 4 }), '(4, 0) on a warm ring');
  assert.ok(M.probeHot('primary', 'circle', 1.3, { m: 0, n: 0, up: 1 }) && !M.probeHot('primary', 'circle', 1.3, { m: 0, n: 0, up: 4 }));
  // the parafermions' (9/7, 2/7): lines from Δ up, a level apart
  const past = M.keys('Z5', 1, 'virasoro').find((k) => k.primary.pair), lines = S('Z5', 1, past.primary);
  assert.ok(Math.abs(past.h - 9 / 7) < 1e-9 && Math.abs(past.hb - 2 / 7) < 1e-9 && lines.every((l) => Math.abs(l.w - 11 / 7 - Math.round(l.w - 11 / 7)) < 1e-9) && Math.abs(Math.min(...lines.map((l) => l.w)) - 11 / 7) < 1e-9, 'its family');
});
test('Primaries keyboards elsewhere: the A series\' m(m − 1)/2 keys (the Kac table\'s, 𝟙 among them) in both modes, the Potts model\'s eight and four; every minimal model\'s Virasoro primaries as the model lists them, a primary and its mirror image on one key; off the rationals no end of extended ones on the circle either; the generic theory 𝟙 alone; and the keys\' names', () => {
  for (let m = 3; m <= 10; m++) for (const a of ['virasoro', 'extended']) assert.equal(M.keys(`A${m}`, 1, a).length, (m * (m - 1)) / 2, `A${m}, ${a}`);
  assert.deepEqual(['virasoro', 'extended'].map((a) => M.keys('D5', 1, a).length), [8, 4], 'Potts');
  for (const t of M.THEORIES.filter((x) => !ON_LINE.includes(x))) for (const a of ['virasoro', 'extended']) for (const k of M.keys(t, 1, a).slice(1)) assert.equal(k.primary.pair, k.h > k.hb + 1e-9, `${t}: (${k.h}, ${k.hb}) a pair`);
  for (const t of M.THEORIES.filter((x) => /^[ADE]\d+$/.test(x))) {
    // (a list cut at 48 can end between a primary and its image: the key strikes both all the same)
    const list = M.primaries(t).map((f) => [f.h, f.hb]), keys = M.keys(t, 1, 'virasoro').slice(1), key = ([h, hb]) => `${h.toFixed(7)} ${hb.toFixed(7)}`, struck = new Set(struckBy(keys).map(key));
    for (const x of list) assert.ok(struck.has(key(x)), `${t}: (${x}) on no key`);
    assert.ok(list.length === 48 || struck.size === list.length, `${t}: ${struck.size} primaries struck of ${list.length}`);
  }
  assert.equal(M.keys('circle', 1.618034, 'extended').length, 49, 'the golden radius');
  for (const a of ['virasoro', 'extended']) assert.equal(M.keys('generic', 1, a).length, 1, 'the generic theory');
  // and the names the keys show (2dcft-params.js keyName)
  const names = (t, R, a, n) => M.keys(t, R, a).slice(0, n).map((k) => keyName(t, k));
  assert.deepEqual(names('A3', 1, 'extended'), ['𝟙', 'σ', 'ε']);
  assert.deepEqual(names('orbifold', Math.SQRT2, 'extended'), ['𝟙', 'σ', '1/4', '1', 'τ', '∂X∂̄X']);
  assert.deepEqual(names('circle', 1.224745, 'extended'), ['𝟙', '1/3', '3/4', '13/12±', '4/3', '3']);
  assert.deepEqual(names('circle', 1, 'virasoro', 6), ['𝟙', '1/2', '∂X+∂̄X', '∂X∂̄X', '5/2±', '4±']);
  assert.deepEqual(names('orbifold', 1.618034, 'virasoro', 60).filter((x) => /[στ∂]/.test(x)), ['σ', 'τ', '∂X∂̄X'], 'the orbifold\'s twist fields, not what is above them');
  assert.deepEqual(names('D5', 1, 'virasoro'), ['𝟙', 'σ', 'ε', 'Z', '9/5±', 'X', 'W+W̄', 'Y']);
  assert.deepEqual(names('D5', 1, 'extended'), ['𝟙', 'σ', 'ε', 'Z']);
});
// the Ising model's keys, on a ring whose Δ = 1 is 440 Hz
const ISING_KEYS = KP(ISING_AT);
const lineDb = (x, f, a = 0.1, b = 0.9) => 20 * Math.log10(phasor(x, f, a, b).amp + 1e-30);
test('Primaries keyboard, cold: one ring, each key its primary\'s family, lines at (Δ + N) × the Ring note: Ising\'s σ at 55 and 495 Hz (not 440), ε at 440, 880 and 1320 Hz (not 55), 𝟙 T + T̄\'s 880 and 1320 Hz (the note itself missing), every key as loud within 3 dB, keys past ε and below middle C silent; the circle at R² = 3/2 each key\'s lowest line at Δ × 440 Hz', () => {
  const x = [60, 61, 62].map((k) => mono(ISING_KEYS, [[0, 'on', k, 0.7]], 1));
  const [one, sigma, eps] = x;
  assert.ok(lineDb(one, 440) < lineDb(one, 880) - 80 && lineDb(one, 1320) > lineDb(one, 880) - 10, '𝟙: T + T̄');
  assert.ok(lineDb(sigma, 55) > -40 && lineDb(sigma, 495) > lineDb(sigma, 55) - 10 && lineDb(sigma, 440) < lineDb(sigma, 55) - 80, `σ: ${lineDb(sigma, 55).toFixed(1)}, ${lineDb(sigma, 495).toFixed(1)}, ${lineDb(sigma, 440).toFixed(1)} dB`);
  assert.ok(lineDb(eps, 440) > -40 && lineDb(eps, 880) > lineDb(eps, 440) - 10 && lineDb(eps, 55) < lineDb(eps, 440) - 80, 'ε');
  const levels = x.map((y) => dB(power(y, 0.05, 1)));
  assert.ok(Math.max(...levels) - Math.min(...levels) < 3, `levels ${levels.map((l) => l.toFixed(1))}`);
  for (const k of [63, 72, 59, 21]) assert.ok(mono(ISING_KEYS, [[0, 'on', k, 0.7]], 0.3).every((v) => v === 0), `key ${k}`);
  const keys = M.keys('circle', 1.224745);
  keys.slice(1).forEach((k, i) => {
    const y = mono(KP({ radius: 1.224745 }), [[0, 'on', KEY_FIRST + 1 + i, 0.7]], 1), f = 440 * (k.h + k.hb);
    assert.ok(Math.abs(cents(peak(y, f, 0.1, 0.9), f)) < 1, `key ${i + 1}: ${peak(y, f, 0.1, 0.9).toFixed(2)} Hz, not ${f.toFixed(2)}`);
    assert.ok(lineDb(y, 0.5 * f) < lineDb(y, f) - 60, `key ${i + 1}: nothing under its Δ`);
  });
  // a Ring note an octave down moves every key an octave down
  const low = mono({ ...ISING_KEYS, ringNote: 220 }, [[0, 'on', 61, 0.7]], 1);
  assert.ok(Math.abs(cents(peak(low, 27.5, 0.1, 0.9), 27.5)) < 1, 'σ at 27.5 Hz');
});
test('Primaries keyboard, warm (kT = 0.3 quanta of the Ring note): Ising\'s σ gains its line at ⅞ × 440 Hz within 3 dB of its note, σ × σ = 𝟙 + ε heard (σ taking ε\'s states to its own, Δ 1 − ⅛), over 130 dB under it cold; and each key\'s lines as the model\'s, its ring\'s temperature and pulse in the Ring note\'s quanta and periods (kT/Δ and τΔ in the key\'s own note), to 0.5 dB', () => {
  const cold = mono(ISING_KEYS, [[0, 'on', 61, 0.7]], 1), warm = mono({ ...ISING_KEYS, ringTemp: 0.3 }, [[0, 'on', 61, 0.7]], 1);
  assert.ok(Math.abs(lineDb(warm, 385) - lineDb(warm, 55)) < 3 && lineDb(cold, 385) < lineDb(cold, 55) - 130, `⅞: warm ${(lineDb(warm, 385) - lineDb(warm, 55)).toFixed(1)}, cold ${(lineDb(cold, 385) - lineDb(cold, 55)).toFixed(1)} dB`);
  for (const [key, k] of [[61, M.keys('A3')[1]], [62, M.keys('A3')[2]]]) {
    const d = k.h + k.hb, kT = 0.3, pulse = DEFAULTS.pulse;
    const y = mono({ ...ISING_KEYS, ringTemp: kT, cooling: 20 }, [[0, 'on', key, 0.7]], 0.6);
    const { lines } = M.probeLines({ probe: 'primary', theory: 'A3', kT: kT / M.gapOf('A3', 1), f: 440 * d, eps: 1, pulse: pulse * d, primary: k.primary, K: 96 });
    const top = [...lines].sort((a, b) => b.amp - a.amp).slice(0, 4), ref = top[0];
    for (const l of top.slice(1)) {
      const got = lineDb(y, l.f, 0.1, 0.6) - lineDb(y, ref.f, 0.1, 0.6), want = 20 * Math.log10(l.amp / ref.amp);
      assert.ok(Math.abs(got - want) < 0.5, `key ${key}, ${l.f.toFixed(1)} Hz against ${ref.f.toFixed(1)}: ${got.toFixed(2)} dB, the model ${want.toFixed(2)}`);
    }
  }
});
test('Primaries keyboard: a held key on the circle keeps its primary as the radius moves, its pitch gliding with its Δ (winding n = 1, R²/2: 330 Hz at R² = 3/2, 563 Hz at R = 1.6), and struck again plays what the key is there ((2, 0), 2/R², 344 Hz); moving to another theory makes it over into that theory\'s key', () => {
  const x = mono(KP({ radius: 1.224745 }), [[0, 'on', 62, 0.7], [0.3, 'param', 'radius', 1.6], [1.5, 'on', 62, 0.7]], 2.4);
  assert.ok(Math.abs(cents(peak(x, 330, 0.05, 0.28), 330)) < 1, 'winding at R² = 3/2');
  assert.ok(Math.abs(cents(peak(x, 563.2, 0.9, 1.45), 563.2)) < 2 && lineDb(x, 343.75, 0.9, 1.45) < lineDb(x, 563.2, 0.9, 1.45) - 40, 'held: the winding at R = 1.6');
  assert.ok(lineDb(x, 343.75, 1.7, 2.4) > lineDb(x, 343.75, 0.9, 1.45) + 40, 'struck again: (2, 0)');
  const y = mono(KP({ radius: 1.224745 }), [[0, 'on', 61, 0.7], [0.3, 'param', 'theory', 'minimal'], [0.3, 'param', 'm', 3]], 1.2);
  assert.ok(lineDb(y, 55, 0.6, 1.2) > lineDb(y, 440 / 3, 0.6, 1.2) + 40, 'made over into Ising\'s σ');
});
// ---- A pair: a primary with spin and its mirror image struck as one, (O + Ō)/√2 (2dcft-keys.h Operator) -----
// a primary strike's spectral function; both sides of its w as one map, ν → [P, Re X, Im X] (the ring taking ν: pa and xa at w,
// giving it: pe at −w, its spin the other way, xe*)
const struckSpectrum = (theory, R, primary, { beta = 0, omega = 0, theta = 0, D = 12 } = {}) => M.probeSpectrum({ probe: 'primary', theory, R, beta, omega, theta, D, max: 8000, primary });
const bothSides = ({ lines }) => new Map(lines.flatMap((l) => [[l.w, [l.pa, ...l.xa]], [-l.w, [l.pe, l.xe[0], -l.xe[1]]]]));
const strongest = (m) => Math.max(...[...m.values()].map((v) => v[0]));
test('a pair on a ring at rest: its primary\'s own lines, each as strong, heard at an angle by Re X (as T + T̄, a wave each way round): cold in every kind of theory, and warm on the circle', () => {
  const spinning = (t, R) => M.keys(t, R, 'virasoro').filter((k) => k.primary.pair).slice(0, 3);
  for (const [t, R, beta] of [['circle', Math.sqrt(1.5), 0], ['circle', 1.618, 0], ['orbifold', 1.3, 0], ['D5', 1, 0], ['tetrahedral', 1, 0], ['circle', Math.sqrt(1.5), 1.5], ['circle', 1.618, 0.7]]) {
    const ks = spinning(t, R);
    assert.ok(ks.length > 0, `${t}: a pair`);
    for (const { primary } of ks) for (const theta of [0, 0.6, 2]) {
      const both = struckSpectrum(t, R, primary, { beta, theta }).lines, own = struckSpectrum(t, R, { ...primary, pair: false }, { beta, theta }).lines;
      assert.equal(both.length, own.length, `${t}: lines`);
      both.forEach((l, i) => {
        const o = own[i], scale = o.pa + o.pe;
        assert.ok(l.key === o.key && l.w === o.w && Math.abs(l.pa - o.pa) + Math.abs(l.pe - o.pe) < 1e-12 * scale, `${t}, w = ${l.w}: its strength`);
        assert.ok(Math.abs(l.xa[0] - o.xa[0]) + Math.abs(l.xe[0] - o.xe[0]) < 1e-12 * scale && l.xa[1] === 0 && l.xe[1] === 0, `${t}, w = ${l.w}: at ${theta}`);
      });
    }
  }
});
test('a pair on a warm turning circle: half its primary\'s lines and half its mirror image\'s, (m, −n) on the same ring, at the strike and round it (the charges differ, so ⟨O Ō⟩ = 0)', () => {
  for (const [R, m, n, beta, omega, theta] of [[Math.sqrt(1.5), 1, 1, 1.5, 0.4, 0.7], [1.618, 1, 1, 0.8, -0.3, 2], [0.8, 2, 1, 1, 0.5, 1.2]]) {
    const o = { beta, omega, theta }, sum = bothSides(struckSpectrum('circle', R, { m, n, pair: true }, o)), a = bothSides(struckSpectrum('circle', R, { m, n }, o)), b = bothSides(struckSpectrum('circle', R, { m, n: -n }, o)), top = strongest(sum);
    // (the lines at one w: each list's nearest)
    const of = (s, w) => { for (const [x, v] of s) if (Math.abs(x - w) < 1e-7) return v; return [0, 0, 0]; };
    let worst = 0, lopsided = 0;
    for (const [w, v] of sum) {
      const x = of(a, w), y = of(b, w);
      v.forEach((c, i) => { worst = Math.max(worst, Math.abs(c - (x[i] + y[i]) / 2) / top); });
      lopsided = Math.max(lopsided, Math.abs(x[0] - y[0]) / top);
    }
    assert.ok(worst < 1e-9 && lopsided > 0.01, `R = ${R}: off by ${worst}, the two themselves ${lopsided} apart`);
  }
});
test('a pair on the warm orbifold at R = √2, two Ising models: the weights 9/8 and ⅛ are σ̇₁σ₂ − σ₁σ̇₂, so its lines are Σ P_μ P_ν (μ − ν)² at μ + ν, P the warm Ising σ\'s; at rest and turning, at the strike and round the ring, to a part in 10⁶, where without ⟨O Ō⟩ lines would be off by over a quarter', () => {
  for (const [beta, omega, theta] of [[2, 0, 0.7], [1.3, 0.35, 0.6], [0.6, -0.3, 2]]) {
    const o = { beta, omega, theta }, sigma = bothSides(struckSpectrum('A3', 1, { index: 1 }, { ...o, D: 60 })), want = new Map();
    for (const [mu, [p, xr, xi]] of sigma) for (const [nu, [q, yr, yi]] of sigma) {
      const w = Math.round(8 * (mu + nu)) / 8, d = 2 * (mu - nu) ** 2, v = want.get(w) ?? want.set(w, [0, 0, 0]).get(w);
      v[0] += d * p * q; v[1] += d * (xr * yr - xi * yi); v[2] += d * (xr * yi + xi * yr);
    }
    const got = bothSides(struckSpectrum('orbifold', Math.SQRT2, { m: 1, n: 1, pair: true }, o)), own = bothSides(struckSpectrum('orbifold', Math.SQRT2, { m: 1, n: 1 }, o)), top = strongest(got);
    let seen = 0, off = 0;
    for (const [w, x] of want) {
      if (w === 0 || Math.abs(w) > 8 || x[0] < 1e-9 * top) continue;
      const g = [...got].find(([y]) => Math.abs(y - w) < 1e-6)?.[1];
      assert.ok(g && Math.abs(g[0] - x[0]) < 1e-6 * x[0] && Math.hypot(g[1] - x[1], g[2] - x[2]) < 1e-6 * x[0], `β = ${beta}, w = ${w}: ${g}, not ${x}`);
      if (omega === 0) off = Math.max(off, Math.abs(([...own].find(([y]) => Math.abs(y - w) < 1e-6)?.[1][0] ?? 0) / x[0] - 1));
      seen++;
    }
    assert.ok(seen > 30, `${seen} lines`);
    if (omega === 0) assert.ok(off > 0.25, `the most a line is off without it: ${off}`);
  }
});
test('⟨O Ō⟩ on the warm orbifold at every radius: on the square torus, β = 2π, unchanged by a right angle\'s turn, time for space (its sectors exchanged); and the same at R and 1/R', () => {
  // C(t, θ) = Σ_ν P(ν) e^(−νt + isθ), the pair's less its primary's own (at rest: their real part)
  const C = (R, t, theta) => {
    const at = (primary) => { const s = struckSpectrum('orbifold', R, { m: 1, n: 1, ...primary }, { beta: TAU, theta, D: 64 }); return s.lines.reduce((x, l) => x + l.xa[0] * Math.exp(-l.w * t) + l.xe[0] * Math.exp(l.w * t), s.dc[0]); };
    return at({ pair: true }) - at({ pair: false });
  };
  for (const R of [0.7, 1.05, 1.3, 1.6, Math.sqrt(3), 1.9]) for (const [t, theta] of [[1.2, 0.8], [2, 1.1]]) {
    const a = C(R, t, theta), b = C(R, theta, t);
    assert.ok(a > 0.01 && Math.abs(a / b - 1) < 1e-8, `R = ${R}: ${a} and ${b}`);
  }
  const x = struckSpectrum('orbifold', 1.6, { m: 1, n: 1, pair: true }, { beta: 1, omega: 0.3, theta: 0.5 }).lines, y = struckSpectrum('orbifold', 1 / 1.6, { m: 1, n: 1, pair: true }, { beta: 1, omega: 0.3, theta: 0.5 }).lines;
  assert.equal(x.length, y.length);
  x.forEach((l, i) => assert.ok(Math.abs(l.pa - y[i].pa) < 1e-9 && Math.abs(l.xa[1] - y[i].xa[1]) < 1e-9, `w = ${l.w}`));
});
test('Primaries keyboard, a pair\'s key (the circle at R² = 3/2, 13/12±): both ways round alike, so pickups as far each side of the strike hear one sound at rest, and not on a warm turning ring; a pickup a quarter round hears the note\'s cos sφ, a node; its lines as the model\'s, warm, turning', () => {
  const at = M.keys('circle', 1.224745).findIndex((k) => k.primary.pair), note = KEY_FIRST + at, k = M.keys('circle', 1.224745)[at], f = 440 * (k.h + k.hb), C = KP({ radius: 1.224745, pickupL: 40, pickupR: 40 });
  assert.ok(at > 0 && Math.abs(k.h + k.hb - 13 / 12) < 1e-9 && Math.abs(k.h - k.hb - 1) < 1e-9, 'the key');
  const apart = ([l, r]) => dB(l.reduce((x, v, i) => x + (v - r[i]) ** 2, 0) / l.reduce((x, v) => x + v * v, 0));
  assert.ok(apart(play(C, [[0, 'on', note, 0.7]], 0.6)) < -100, 'at rest');
  assert.ok(apart(play({ ...C, ringTemp: 0.5 }, [[0, 'on', note, 0.7]], 0.6)) < -100, 'warm, at rest');
  assert.ok(apart(play({ ...C, ringTemp: 0.5, rotation: 0.5 }, [[0, 'on', note, 0.7]], 0.6)) > -20, 'warm and turning');
  const [l, r] = play({ ...C, pickupL: 0, pickupR: 90 }, [[0, 'on', note, 0.7]], 0.6);
  assert.ok(lineDb(r, f, 0.1, 0.6) < lineDb(l, f, 0.1, 0.6) - 60, `a quarter round: ${(lineDb(r, f, 0.1, 0.6) - lineDb(l, f, 0.1, 0.6)).toFixed(1)} dB`);
  // off the rationals, where each line stands alone: the circle turning, and the orbifold with its ⟨O Ō⟩
  for (const [theory, R, om] of [['circle', 1.618, 0.5], ['orbifold', 1.3, 0]]) {
    const n = M.keys(theory, R).findIndex((q) => q.primary.pair), q = M.keys(theory, R)[n], d = q.h + q.hb, kT = 0.5;
    const x = mono(KP({ ...theoryP(theory), radius: R, pickupR: 0, ringTemp: kT, rotation: om, cooling: 20 }), [[0, 'on', KEY_FIRST + n, 0.7]], 0.8);
    const { lines } = M.probeLines({ probe: 'primary', theory, R, kT: kT / M.gapOf(theory, R), omega: om, f: 440 * d, eps: 1, pulse: DEFAULTS.pulse * d, primary: q.primary, K: 96 });
    const loud = Math.max(...lines.map((z) => z.amp)), top = lines.filter((z) => z.amp > 0.1 * loud && lines.every((y) => y === z || Math.abs(y.f - z.f) > 10 || y.amp < 0.01 * z.amp)).sort((a, b) => b.amp - a.amp).slice(0, 5);
    assert.ok(top.length > 2, `${theory}: ${top.length} lines apart from the rest`);
    for (const z of top.slice(1)) { const got = lineDb(x, z.f, 0.1, 0.8) - lineDb(x, top[0].f, 0.1, 0.8), want = 20 * Math.log10(z.amp / top[0].amp); assert.ok(Math.abs(got - want) < 0.5, `${theory}, ${z.f.toFixed(1)} Hz: ${got.toFixed(2)} dB, the model ${want.toFixed(2)}`); }
  }
});

test('the two keyboards in the engine: the Potts model\'s eight keys and W₃\'s four, T\'s thirteen and no end; on the golden circle Virasoro\'s fourth key is ∂X + ∂̄X, lines at 440, 880 … Hz, equal; a held key goes over to the other mode\'s primary with the mode', () => {
  const heard = (o, k) => mono(KP(o), [[0, 'on', k, 0.7]], 0.4).some((v) => v !== 0), potts = { theory: 'minimal', series: 'D', m: 5 }, tetra = { theory: 'isolated', isolated: 'tetrahedral' };
  for (const [o, last] of [[{ ...potts, mode: 'virasoro' }, 67], [potts, 63], [tetra, 72], [{ ...tetra, mode: 'virasoro' }, 108]]) assert.deepEqual([last, last + 1].map((k) => heard(o, k)), [true, false], `${o.theory}, ${o.mode ?? 'extended'}`);
  const at = M.keys('circle', DEFAULTS.radius, 'virasoro').findIndex((k) => k.primary.up === 1 && k.primary.pair), x = mono(KP({ mode: 'virasoro', cooling: 20 }), [[0, 'on', KEY_FIRST + at, 0.7]], 1);
  assert.equal(at, 3);
  const [f1, f2, f3] = [440, 880, 1320].map((f) => lineDb(x, f)), want = (n) => 10 * Math.log10(M.probeLines({ probe: 'primary', theory: 'circle', R: DEFAULTS.radius, kT: 0, f: 440, eps: 1, pulse: DEFAULTS.pulse, primary: { m: 0, n: 0, up: 1, pair: true }, K: 8 }).lines.find((l) => Math.abs(l.f - 440 * n) < 1).amp ** 2);
  assert.ok(Math.abs(f2 - f1 - (want(2) - want(1))) < 0.5 && Math.abs(f3 - f1 - (want(3) - want(1))) < 0.5, `${f1.toFixed(1)}, ${f2.toFixed(1)}, ${f3.toFixed(1)} dB`);
  assert.ok(lineDb(x, 220) < f1 - 60 && lineDb(x, 660) < f1 - 60, 'nothing between');
  // the fifth key: Potts's 9/5± among Virasoro's, none among W₃'s; the fourth, Z in both; ε's second line, 9/5 × 440 Hz, in both
  const y = mono(KP({ ...potts, mode: 'virasoro', cooling: 20 }), [[0, 'on', 64, 0.7], [0.5, 'param', 'mode', 'extended']], 1.4);
  assert.ok(lineDb(y, 792, 0.05, 0.5) > -60 && lineDb(y, 792, 0.9, 1.4) < lineDb(y, 792, 0.05, 0.5) - 40, 'a key W₃ has not falls silent');
});

// ---- Mode: Arpeggio (2dcft-engine.h): the theory's primaries, step by step, on each held key's ring --------------
const AP = (o = {}) => P({ mode: 'arpeggio', ...o });
// the steps the engine takes, from its frames (a frame every block it is asked for: the newest ring's key and note), as
// [time, key, Hz], a step each time the newest ring's strike count moves (its energy goes up or its ring changes)
function steps(p, events, sec, { every = 1 / 750 } = {}) {
  const pl = new Player(INSTRUMENT, Engine, FS, p), out = [], ev = [...events].sort((a, b) => a[0] - b[0]);
  const L = new Float32Array(BL), R = new Float32Array(BL);
  try {
    let was = null;
    pl.engine.post = (m) => { if (m.type === 'frame') now = m.rings[0] ?? null; };
    let now = null;
    for (let i = 0; i * BL < sec * FS; i++) {
      const t = (i * BL) / FS;
      while (ev.length && ev[0][0] <= t) pl.event(ev.shift().slice(1));
      pl.engine.process(L, R, BL);
      if (now && (!was || now.key !== was.key || Math.abs(now.f - was.f) > 0.01 || now.eps > was.eps * 1.001)) out.push([t, now.key, now.f]);
      was = now;
    }
  } finally { pl.engine.destroy?.(); }
  return out;
}
const hz = (list) => list.map(([, , f]) => f);
const like = (got, want, what) => { assert.equal(got.length, want.length, `${what}: ${got.map((x) => x.toFixed(0))}, not ${want.map((x) => x.toFixed(0))}`); got.forEach((f, i) => assert.ok(Math.abs(cents(f, want[i])) < 1, `${what}: step ${i + 1} ${f.toFixed(2)} Hz, not ${want[i].toFixed(2)}`)); };
// (frames come thirty times a second: the steps' rate here is under that, and each step's time is read from the sound)
test('Arpeggio, one key: the Ising model\'s σ and ε in turn, Δ = ⅛ on the key and 1 three octaves up, five steps a second from the key on, each in its own window of the sound and not in the other\'s; the circle\'s vertex operators at (m²/R² + n²R²)/2 over the lightest\'s; the generic theory\'s T + T̄ alone, on the key', () => {
  const f = keyFreq(45), x = mono(AP({ ...theoryP('A3'), arpLength: 0.3, damper: 0.02, arpRate: 5 }), [[0, 'on', 45, 0.7]], 2);
  for (let i = 0; i < 10; i++) {
    const a = i / 5 + 0.005, b = a + 0.06, lo = lineDb(x, f, a, b), hi = lineDb(x, 8 * f, a, b);
    assert.ok(i % 2 ? hi > lo + 25 : lo > hi + 25, `step ${i + 1}: σ's ${lo.toFixed(1)} dB, ε's ${hi.toFixed(1)}`);
    // (its damper has fallen before the next: the steps apart)
    assert.ok(dB(power(x, a + 0.16, a + 0.19) / power(x, a, b)) < -20, `step ${i + 1} still rings`);
  }
  const R = 1.3, list = [];
  for (let m = 0; m <= 6; m++) for (let n = 0; n <= 6; n++) if (m > 0 || n > 0) list.push((m * m) / (R * R) / 2 + (n * n * R * R) / 2);
  // (each Δ once: (m, n) and (m, −n) are mirror images, one step, as they are one key of the Primaries keyboard)
  list.sort((a, b) => a - b);
  const want = list.slice(0, 6).map((d) => (keyFreq(57) * d) / list[0]);
  like(hz(steps(AP({ radius: R, arpRate: 4, arpPrimaries: 6 }), [[0, 'on', 57, 0.7]], 1.45)), want, 'the circle at R = 1.3');
  const g = steps(AP({ theory: 'generic', arpRate: 4, damper: 0.02, arpLength: 0.3 }), [[0, 'on', 57, 0.7]], 0.9);
  assert.ok(g.length >= 3 && g.every(([, k, f0]) => k === 57 && Math.abs(cents(f0, keyFreq(57))) < 1), 'the generic theory');
});
test('Arpeggio, a chord: every held key low to high at the lightest primary, then at the next (up, down, up and down), whatever order they were pressed in; Primaries 1, a plain arpeggio on the keys\' own notes; a key added joins in its turn and one let go leaves; let go of, it stops, and the instrument is silent', () => {
  const f = (k, d = 1) => keyFreq(k) * d, chord = [[0, 'on', 67, 0.7], [0, 'on', 60, 0.7], [0, 'on', 64, 0.7]], O = { ...theoryP('A3'), arpRate: 8 };
  like(hz(steps(AP({ ...O, arpPrimaries: 1 }), [[0, 'on', 60, 0.7], [0, 'on', 67, 0.7], [0, 'on', 64, 0.7]], 0.85)), [60, 64, 67, 60, 64, 67, 60].map((k) => f(k)), 'Primaries 1');
  // (the first key pressed starts it, here the 67)
  like(hz(steps(AP(O), chord, 0.95)), [f(67), f(60, 8), f(64, 8), f(67, 8), f(60), f(64), f(67), f(60, 8)], 'up');
  like(hz(steps(AP({ ...O, arpOrder: 'down' }), chord, 0.95)), [f(67, 8), f(64, 8), f(60, 8), f(67), f(64), f(60), f(67, 8), f(64, 8)], 'down');
  like(hz(steps(AP({ ...O, arpOrder: 'updown' }), [[0, 'on', 60, 0.7], [0, 'on', 64, 0.7]], 1.1)), [f(60), f(64), f(60, 8), f(64, 8), f(60, 8), f(64), f(60), f(64), f(60, 8)], 'up and down');
  like(hz(steps(AP({ ...O, arpPrimaries: 1 }), [[0, 'on', 60, 0.7], [0.3, 'on', 64, 0.7], [0.55, 'off', 60]], 0.95)).filter((x, i, a) => i === 0 || Math.abs(x - a[i - 1]) > 0.01), [f(60), f(64), f(60), f(64)], 'a key added, a key let go');
  const x = mono(AP(O), [[0, 'on', 60, 0.7], [1, 'off', 60]], 5);
  assert.ok(power(x, 0.5, 1) > 0 && x.slice(Math.round(4.5 * FS)).every((v) => v === 0), 'let go of: silent');
});
test('Arpeggio, Random never strikes one step twice running and reaches every one; By heat, each primary as often as its Boltzmann factor e^(−(Δ − Δ₁)/kT) says (the tricritical Ising model at kT = 2 quanta of σ: 0.075, 0.2, 0.875 …), and on a cold ring the lightest alone', () => {
  const T = theoryP('A4'), D = [3 / 40, 1 / 5, 7 / 8, 6 / 5, 3];
  const which = (list, k = 40) => list.map(([, , f]) => D.findIndex((d) => Math.abs(cents(f, (keyFreq(k) * d) / D[0])) < 2));
  const r = which(steps(AP({ ...T, arpOrder: 'random', arpRate: 12 }), [[0, 'on', 40, 0.7]], 12));
  assert.ok(r.length > 130 && !r.includes(-1) && r.every((x, i) => i === 0 || x !== r[i - 1]) && new Set(r).size === 5, `random: ${r.length} steps, ${new Set(r).size} of five`);
  const warm = which(steps(AP({ ...T, arpOrder: 'heat', ringTemp: 2, arpRate: 14, arpLength: 0.3, damper: 0.02, cooling: 0.2 }), [[0, 'on', 40, 0.7]], 60));
  const w = D.map((d) => Math.exp(-(d / D[0] - 1) / 2)), Z = w.reduce((a, b) => a + b, 0), n = warm.length;
  // (each count within four standard deviations of its binomial)
  D.forEach((_, i) => { const p = w[i] / Z, got = warm.filter((x) => x === i).length; assert.ok(Math.abs(got - n * p) < 4 * Math.sqrt(n * p * (1 - p)) + 1, `by heat, primary ${i + 1}: ${got} of ${n}, not ${(n * p).toFixed(0)}`); });
  assert.ok(which(steps(AP({ ...T, arpOrder: 'heat', arpRate: 12 }), [[0, 'on', 40, 0.7]], 1.5)).every((x) => x === 0), 'cold: the lightest alone');
});
test('Arpeggio, Within: a primary past it comes down by whole octaves (Ising\'s ε, three octaves up, an octave up within two and on the key within one), and nothing within it moves (Potts, Δ = 2/15, 4/5, 4/3: 1, 6 and 10 × the key, within three octaves 1, 6 and 5)', () => {
  const at = (o, n, k = 45) => hz(steps(AP({ arpRate: 6, arpPrimaries: 3, ...o }), [[0, 'on', k, 0.7]], n / 6 - 0.03)), f = keyFreq(45);
  like(at({ ...theoryP('A3'), arpOctaves: 2 }, 4), [f, 2 * f, f, 2 * f], 'Ising within two');
  like(at({ ...theoryP('D5') }, 3), [f, 6 * f, 10 * f], 'Potts');
  like(at({ ...theoryP('D5'), arpOctaves: 3 }, 3), [f, 6 * f, 5 * f], 'Potts within three');
});
test('Arpeggio: a step sounds as the Primary probe strikes that primary in Ring sizes on a ring sized to the step\'s note (its lines within 0.5 dB), cold and warm', () => {
  // Potts' ε, the second step on A2: 6 × 110 Hz, against the model's lines on that note
  const f0 = 6 * keyFreq(45), k = M.keys('D5')[2], pulse = 0.02;
  const y = mono(AP({ ...theoryP('D5'), arpRate: 1, arpLength: 0.9, cooling: 20, pulse, damper: 0.02 }), [[0, 'on', 45, 0.7]], 1.8);
  const { lines } = M.probeLines({ probe: 'primary', theory: 'D5', f: f0, eps: 1, pulse, primary: k.primary, K: 96 });
  const top = [...lines].sort((a, b) => b.amp - a.amp).slice(0, 4);
  for (const l of top.slice(1)) near(lineDb(y, l.f, 1.05, 1.8) - lineDb(y, top[0].f, 1.05, 1.8) + 100, 20 * Math.log10(l.amp / top[0].amp) + 100, 0.005, `${l.f.toFixed(0)} Hz`);
  const warm = mono(AP({ ...ISING_AT, ringTemp: 1.5, arpRate: 1, cooling: 20, pulse: 0.03 }), [[0, 'on', 45, 0.7]], 0.9), same = mono(P({ ...ISING_AT, probe: 'lightest', ringTemp: 1.5, cooling: 20, pulse: 0.03 }), [[0, 'on', 45, 0.7]], 0.9);
  for (const h of [1, 7, 9]) assert.ok(Math.abs(lineDb(warm, h * 110) - lineDb(same, h * 110)) < 0.2, `warm σ, ${h} ×: ${lineDb(warm, h * 110).toFixed(2)} dB, ${lineDb(same, h * 110).toFixed(2)}`);
});
test('Arpeggio: the pedal keeps it going once the keys are up, and its lift stops it; into it, a held key\'s ring gives way to the steps, and out of it the last step\'s ring becomes the key\'s own, on its note, with no strike of its own; a key held through a flux, a mass or a strip still climbs', () => {
  const s = steps(AP({ ...theoryP('A3'), arpRate: 8 }), [[0, 'pedal', true], [0, 'on', 45, 0.7], [0.1, 'off', 45], [0.9, 'pedal', false]], 2.5);
  assert.ok(s.length === 8 && s[7][0] < 0.95, `${s.length} steps, the last at ${s.at(-1)[0].toFixed(2)} s`);
  const f = keyFreq(45), moves = [[0, 'on', 45, 0.7], [0.5, 'param', 'mode', 'arpeggio'], [1.5, 'param', 'mode', 'rings']], x = mono(P(theoryP('A3')), moves, 2.5);
  like(hz(steps(P(theoryP('A3')), moves, 1.4)), [f, f, 8 * f, f, 8 * f, f, 8 * f], 'into it');
  assert.ok(lineDb(x, f, 1.8, 2.4) > -60, 'out of it, the key\'s own note');
  const level = (a) => dB(power(x, a, a + 0.05)); // (no strike: its level goes nowhere but down from the step's)
  assert.ok(level(1.75) < level(1.4) + 1.5, `${level(1.4).toFixed(1)}, then ${level(1.75).toFixed(1)} dB`);
  for (const o of [{ ...ISING, mass: 1 }, { shape: 'strip' }, { ...theoryP('circle'), radius: 2, flux: 0.3 }, { theory: 'gauged', radius: 2, gauge: 0.5 }]) {
    const p = { ...theoryP('A3'), ...o }, want = o.radius ? 4 : 8;
    like(hz(steps(AP({ ...p, arpRate: 8, arpPrimaries: 2 }), [[0, 'on', 45, 0.7]], 0.22)), [f, want * f], JSON.stringify(o));
  }
});
test('CPU: an arpeggio of a four-note chord at 8 steps a second, each ringing for two, on a warm orbifold, renders in under 30 % of real time', () => {
  const e = new Engine(FS), bL = new Float32Array(BL), bR = new Float32Array(BL);
  e.setParams(AP({ theory: 'orbifold', radius: 1.3, ringTemp: 1, arpRate: 8, arpLength: 2, arpPrimaries: 6 }));
  for (const k of [45, 52, 57, 60]) e.noteOn(k, 1);
  for (let b = 0; b < 400; b++) e.process(bL, bR, BL);
  const n = Math.round(FS / BL), t0 = performance.now();
  for (let b = 0; b < n; b++) e.process(bL, bR, BL);
  const share = (performance.now() - t0) / 1000;
  e.destroy();
  assert.ok(share < 0.3, `${(100 * share).toFixed(1)} % of real time`);
});

// ---- Mode: Fusion (2dcft-fusion.h): the ring holds a primary, and answers a strike with what the two make ------------
const FP = (o = {}) => P({ mode: 'fusion', answerAfter: 0.3, ...o });
const PHI = (1 + Math.sqrt(5)) / 2;
// what keys i and j of a theory make, as { key: odds } (and that they are odds: they add up to 1)
const made = (t, i, j, R = 1, tau = 0.06) => {
  const K = M.keys(t, R), list = M.fuse(t, R, K[i], K[j], tau), out = {};
  for (const c of list) out[c.key] = (out[c.key] ?? 0) + c.p;
  near(list.reduce((s, c) => s + c.p, 0), 1, 1e-9, `${t}: ${i} × ${j}'s odds together`);
  return out;
};
const odds = (got, want, what) => {
  for (const k of new Set([...Object.keys(got), ...Object.keys(want)])) assert.ok(Math.abs((got[k] ?? 0) - (want[k] ?? 0)) < 1e-9, `${what}: ${k} ${got[k] ?? 0}, not ${want[k] ?? 0}`);
};
test('Fusion, the rules by hand: Ising\'s σ × σ = 𝟙 + ε, evenly; the tricritical Ising model\'s, Ising\'s times Fibonacci\'s (ε × ε = 𝟙 + ε′, 1 : φ); the Potts model\'s σ, its ℤ₃ and Fibonacci\'s: to 𝟙\'s and Z\'s W₃ families 1/2φ² each, to ε\'s and σ\'s 1/2φ', () => {
  odds(made('A3', 1, 1), { 0: 1 / 2, 2: 1 / 2 }, 'σ × σ'); odds(made('A3', 1, 2), { 1: 1 }, 'σ × ε'); odds(made('A3', 2, 2), { 0: 1 }, 'ε × ε');
  // 𝟙 σ ε σ′ ε′ ε″ (Δ = 0, 3/40, 1/5, 7/8, 6/5, 3): σ = (σ, τ), σ′ = (σ, 1), ε″ = (ε, 1), ε and ε′ = (ε, τ) and (1, τ)
  const one = 1 / PHI ** 2, tau = 1 / PHI;
  odds(made('A4', 2, 2), { 0: one, 4: tau }, 'ε × ε'); odds(made('A4', 2, 4), { 5: one, 2: tau }, 'ε × ε′'); odds(made('A4', 3, 3), { 0: 1 / 2, 5: 1 / 2 }, 'σ′ × σ′');
  odds(made('A4', 1, 1), { 0: one / 2, 5: one / 2, 2: tau / 2, 4: tau / 2 }, 'σ × σ'); odds(made('A4', 5, 1), { 1: 1 }, 'ε″ × σ'); odds(made('A4', 1, 3), { 2: 1 / 2, 4: 1 / 2 }, 'σ × σ′');
  // 𝟙 σ ε Z 9/5± X W+W̄ Y: the W₃ families 𝟙 + W + W̄ + Y, ε + 9/5± + X, two Zs and two σs
  const p = made('D5', 1, 1);
  near(p[0] + p[6] + p[7], one / 2, 1e-9, 'σ × σ to 𝟙\'s family'); near(p[2] + p[4] + p[5], tau / 2, 1e-9, 'to ε\'s'); near(p[3], one / 2, 1e-9, 'to Z'); near(p[1], tau / 2, 1e-9, 'to σ');
  odds(made('D5', 6, 2), { 4: 1 }, 'W × ε = 9/5');
});
test('Fusion of the A series: Verlinde\'s numbers from the characters\' S, each outcome as N d_c/(d_a d_b), for every two primaries (m = 3 … 8)', () => {
  for (let m = 3; m <= 8; m++) {
    const t = `A${m}`, K = M.keys(t), q = M.minimal(t), n = K.length, at = [];
    // each key's label in the S matrix, by its weight
    const labels = q.pairs().filter((p) => p.mult).map((p) => p.a);
    for (let i = 0; i < n; i++) at.push(i ? labels.find((a) => Math.abs(q.h(a) - K[i].h) < 1e-9) : q.vacuum);
    const S = (i, j) => q.S(at[i], at[j]), d = (i) => S(i, 0) / S(0, 0);
    for (let a = 0; a < n; a++) for (let b = a; b < n; b++) {
      const got = made(t, a, b);
      for (let c = 0; c < n; c++) {
        let N = 0;
        for (let s = 0; s < n; s++) N += (S(a, s) * S(b, s) * S(c, s)) / S(0, s);
        assert.ok(Math.abs((got[c] ?? 0) - (N * d(c)) / (d(a) * d(b))) < 1e-9, `${t}: ${a} × ${b} to ${c}: ${got[c] ?? 0}, not ${(N * d(c)) / (d(a) * d(b))}`);
      }
    }
  }
});
test('Fusion in the other rational theories: struck by one key for ever, the ring holds each primary as often as an infinitely hot ring does, d² of the model\'s own S matrices and characters (detailed balance; the D series, the parafermions, W₃, the cosets, Ising times each)', () => {
  const is = (f, h, hb) => Math.abs(f.h - h) < 2e-3 && Math.abs(f.hb - hb) < 2e-3;
  const kac = (id) => { const q = M.minimal(id), d = (a) => q.S(q.vacuum, a) / q.S(q.vacuum, q.vacuum); return q.pairs().filter((p) => p.mult).map((p) => ({ h: q.h(p.a), hb: q.h(p.b), d2: p.mult * d(p.a) * d(p.b) })); };
  // a family's weights and quantum dimensions, from its characters cold and hot
  const chars = (...of) => {
    const f = M.family(...of), all = [];
    for (let l = 0; l < f.labels; l++) all.push({ h: -Math.log(f.character(l, 16) / f.character(l, 14)) / 2, x: f.character(l, 0.02, true) });
    const v = all.find((o) => Math.abs(o.h) < 1e-3).x;
    return all.map(({ h, x }) => ({ h, hb: h, d2: (x / v) ** 2 }));
  };
  const times = (A, B) => A.flatMap((a) => B.map((b) => ({ h: a.h + b.h, hb: a.hb + b.hb, d2: a.d2 * b.d2 })));
  let theories = 0, seen = 0;
  for (const [id, fields] of [...['D5', 'D6', 'D7', 'D8', 'D9', 'D10'].map((x) => [x, () => kac(x)]), ...['A3', 'A5', 'A6', 'D5', 'D6'].map((x) => [`I${x}`, () => times(kac('A3'), kac(x))]),
    ...[5, 6, 7, 8, 9].map((k) => [`Z${k}`, () => chars('Z', k)]), ['N5', () => chars('C', 3, 2)], ['W5', () => chars('W', 5)], ['C33', () => chars('C', 3, 3)], ['TT', () => times(kac('A4'), kac('A4'))]]) {
    const K = M.keys(id), F = fields(), pi = K.map((k, i) => F.filter((f) => (i ? is(f, k.h, k.hb) || (k.primary.pair && is(f, k.hb, k.h)) : is(f, 0, 0))).reduce((s, f) => s + f.d2, 0)), all = F.reduce((s, f) => s + f.d2, 0);
    near(pi.reduce((s, x) => s + x, 0), all, 1e-6, `${id}: every primary on a key`);
    for (let b = 1; b < K.length; b++) {
      const next = K.map(() => 0);
      for (let a = 0; a < K.length; a++) for (const [c, p] of Object.entries(made(id, a, b))) next[c] += pi[a] * p;
      next.forEach((x, c) => { seen++; near(x, pi[c], 1e-6, `${id}, struck by ${b}: ${c}`); });
    }
    theories++;
  }
  assert.ok(theories === 20 && seen > 2000, `${theories} theories, ${seen} checked`);
});
test('Fusion of the E series: wherever every outcome is on the keyboard, E₆\'s and E₈\'s odds (the graph\'s structure constants) add up to 1 by themselves, and come to SU(2)\'s on one label times Ising\'s (E₆) or Fibonacci\'s (E₈) between the invariant\'s blocks', () => {
  const su2 = (h, i, j, k) => (k > Math.abs(i - j) && k < Math.min(i + j, 2 * h - i - j) && (i + j + k) % 2 ? (Math.sin((Math.PI * k) / h) * Math.sin(Math.PI / h)) / (Math.sin((Math.PI * i) / h) * Math.sin((Math.PI * j) / h)) : 0);
  const ISING = (a, b, c) => (a === 1 && b === 1 ? (c === 1 ? 0 : 1 / 2) : a === 1 || b === 1 ? +(c === 1) : +(c === (a === b ? 0 : 2)));
  const FIB = (a, b, c) => (a && b ? (c ? 1 / PHI : 1 / PHI ** 2) : +(c === a + b));
  for (const [t, m, H, blocks, rule] of [['E11', 11, 12, [[1, 7], [4, 8], [5, 11]], ISING], ['E12', 12, 12, [[1, 7], [4, 8], [5, 11]], ISING], ['E29', 29, 30, [[1, 11, 19, 29], [7, 13, 17, 23]], FIB], ['E30', 30, 30, [[1, 11, 19, 29], [7, 13, 17, 23]], FIB]]) {
    // each key's A label (the odd one of a and h′ − a, or at an odd height the one whose partner is not) and its block, by its h
    const other = H === m ? m + 1 : m, K = M.keys(t), at = K.map((k) => {
      for (let a = 1; a < other; a++) if (other % 2 === 0 || a % 2) for (const [b, list] of blocks.entries()) for (const l of list) {
        const u = H === m ? l * (m + 1) - a * m : a * (m + 1) - l * m;
        if (Math.abs((u * u - 1) / (4 * m * (m + 1)) - k.h) < 1e-9) return [a, b];
      }
      return null;
    });
    assert.ok(at.every(Boolean), `${t}: every key's labels`);
    let whole = 0;
    for (let i = 1; i < K.length; i++) for (let j = i; j < K.length; j++) {
      const got = made(t, i, j), all = M.fused();
      assert.ok(all < 1 + 1e-9, `${t}: ${i} × ${j}, ${all}`);
      if (all < 1 - 1e-9) continue;
      whole++;
      const by = {};
      for (const [k, p] of Object.entries(got)) by[at[k]] = (by[at[k]] ?? 0) + p;
      for (const [k, p] of Object.entries(by)) { const [a, b] = k.split(',').map(Number), want = su2(other, at[i][0], at[j][0], a) * rule(at[i][1], at[j][1], b); assert.ok(Math.abs(p - want) < 1e-9, `${t}: ${i} × ${j} to (${k}): ${p}, not ${want}`); }
    }
    assert.ok(whole > 40, `${t}: ${whole} pairs whole`);
  }
});
test('Fusion on the circle: charges add. Every outcome of (m, n) × (m′, n′) is one of (m ± m′, n ± n′) and their mirror images, as often each; at R² = p/q modulo its extended algebra, and at R and 1/R alike', () => {
  for (const [p, q] of [[1, 1], [2, 1], [3, 2], [5, 2]]) {
    const R = Math.sqrt(p / q), K = M.keys('circle', R), N = 2 * p * q;
    // a key's classes: (j, j̄) = (mq + np, mq − np) mod 2pq, their conjugates and mirror images
    const mod = (x) => ((x % N) + N) % N, name = (j, jb) => `${mod(j)} ${mod(jb)}`, all = (k) => { const m = k.probe === 'primary' ? k.primary.m : 0, n = k.probe === 'primary' ? k.primary.n : 0; return [[m, n], [-m, -n], ...(k.primary.pair ? [[m, -n], [-m, n]] : [])]; };
    const keyAt = new Map(K.flatMap((k, i) => all(k).map(([m, n]) => [name(m * q + n * p, m * q - n * p), i])));
    for (let i = 0; i < K.length; i++) for (let j = 0; j < K.length; j++) {
      const want = {}, A = all(K[i]), B = all(K[j]);
      for (const [m, n] of A) for (const [k, l] of B) { const c = keyAt.get(name((m + k) * q + (n + l) * p, (m + k) * q - (n + l) * p)); want[c] = (want[c] ?? 0) + 1 / (A.length * B.length); }
      odds(made('circle', i, j, R), want, `R² = ${p}/${q}: ${i} × ${j}`);
      odds(made('circle', i, j, 1 / R), want, `R² = ${q}/${p}: ${i} × ${j}`);
    }
  }
  // off the rationals: (1, 0) × (1, 0) at the golden radius is 𝟙 or (2, 0), (1, 0) × (0, 1) always (1, 1)
  const K = M.keys('circle', 1.618034), of = (m, n) => K.findIndex((k) => k.probe === 'primary' && Math.abs(k.primary.m) === m && Math.abs(k.primary.n) === n);
  odds(made('circle', of(1, 0), of(1, 0), 1.618034), { 0: 1 / 2, [of(2, 0)]: 1 / 2 }, '(1, 0) twice'); odds(made('circle', of(1, 0), of(0, 1), 1.618034), { [of(1, 1)]: 1 }, '(1, 0) × (0, 1)');
});
test('Fusion on the orbifold, two ways round: at R = √2 it is two Ising models (each by itself), and at R = 1 the circle at R = 2, for every two keys', () => {
  // the products of 𝟙, σ and ε, each with its image under the swap of the two models one key: its weights' alone
  const O = M.keys('orbifold', Math.SQRT2), I = [0, 1, 2], W = [0, 1 / 16, 1 / 2], rule = { 11: { 0: 1 / 2, 2: 1 / 2 }, 12: { 1: 1 }, 21: { 1: 1 }, 22: { 0: 1 } }, one = (a, b) => (a * b ? rule[`${a}${b}`] : { [a + b]: 1 });
  const at = (a, b) => O.findIndex((k, i) => (i ? k.probe !== 'energy' && Math.abs(k.h - W[a] - W[b]) < 1e-9 && Math.abs(k.hb - W[a] - W[b]) < 1e-9 && !(k.probe === 'modulus' && a * b !== 4) : !(a + b)));
  const fields = O.map((k, i) => I.flatMap((a) => I.map((b) => [a, b])).filter(([a, b]) => at(a, b) === i));
  assert.deepEqual(fields.map((f) => f.length), [1, 2, 1, 2, 2, 1], 'the products on their keys');
  for (let i = 0; i < O.length; i++) for (let j = 0; j < O.length; j++) {
    const want = {}, n = fields[i].length * fields[j].length;
    for (const [a, b] of fields[i]) for (const [c, d] of fields[j]) for (const [e, p] of Object.entries(one(a, c))) for (const [f, r] of Object.entries(one(b, d))) { const k = at(+e, +f); want[k] = (want[k] ?? 0) + (p * r) / n; }
    odds(made('orbifold', i, j, Math.SQRT2), want, `Ising²: ${i} × ${j}`);
  }
  const A = M.keys('orbifold', 1), C = M.keys('circle', 2), to = A.map((k, i) => (i ? C.findIndex((c, n) => n && Math.abs(c.h - k.h) < 1e-9 && Math.abs(c.hb - k.hb) < 1e-9) : 0));
  assert.equal(new Set(to).size, A.length);
  for (let i = 0; i < A.length; i++) for (let j = 0; j < A.length; j++) odds(Object.fromEntries(Object.entries(made('orbifold', i, j, 1)).map(([k, p]) => [to[k], p])), made('circle', to[i], to[j], 2), `R = 1: ${i} × ${j}`);
});
test('Fusion of two twist fields off the rationals: q^Δ of every cosine, q the nome of the strikes\' cross ratio x = e^(−4π τ); near R = √2, Ising\'s own: the share of ε\'s half of σ₁ × σ₁ is (1 − √(1 − x))/2, from ⟨σσσσ⟩ in closed form; and a sharper strike reaches higher', () => {
  let was = 0;
  for (const tau of [0.3, 0.12, 0.06, 0.03]) {
    // (at R² a few millionths off 2: a keyboard without end, all but two Ising models. σ₁σ₂'s cosines have m odd; of the rest,
    // Δ = k² + n² at m = 2k, those of k + n odd are ε₁'s and ε₂'s, and the even ones 𝟙's)
    const R = Math.SQRT2 * (1 + 4e-6), K = M.keys('orbifold', R), s = K.findIndex((k) => k.primary.sector === 1), list = M.fuse('orbifold', R, K[s], K[s], tau);
    const sum = (f) => list.filter(f).reduce((x, c) => x + c.p, 0), mn = (c) => (c.probe === 'primary' ? [Math.abs(c.primary.m), Math.abs(c.primary.n)] : [0, 0]);
    near(sum(() => true), 1, 1e-9, 'the odds');
    const even = sum((c) => mn(c)[0] % 2 === 0), eps = sum((c) => mn(c)[0] % 2 === 0 && (mn(c)[0] / 2 + mn(c)[1]) % 2 === 1), x = Math.exp(-4 * Math.PI * tau);
    near(eps / even, (1 - Math.sqrt(1 - x)) / 2, 1e-4, `τ = ${tau}: ε's share`);
    const heavy = list.reduce((y, c) => y + c.p * (c.h + c.hb), 0);
    assert.ok(heavy > was, `τ = ${tau}: ⟨Δ⟩ = ${heavy}`); was = heavy;
  }
  const R = 1.3, K = M.keys('orbifold', R), s = K.findIndex((k) => k.primary.sector === 1), t = K.findIndex((k) => k.primary.sector === 2), mod = K.findIndex((k) => k.probe === 'modulus');
  assert.ok((made('orbifold', s, s, R)[mod] ?? 0) === 0 && (made('orbifold', s, t, R)[0] ?? 0) === 0 && made('orbifold', s, t, R)[mod] > 0.3, 'σ × σ has 𝟙, σ × τ ∂X∂̄X');
  odds(made('orbifold', mod, s, R), { [t]: 1 }, '∂X∂̄X × σ = τ');
});
test('Fusion is silent where its rules are not built: T, O, I and the generic theory; every other theory has them, and a key past the ones listed never comes up in a rational one', () => {
  for (const t of [...M.THEORIES, 'generic']) assert.equal(M.fuses(t), ![...SOLIDS, 'generic'].includes(t), t);
  assert.equal(M.fuse('tetrahedral', 1, M.keys('tetrahedral')[1], M.keys('tetrahedral')[1]).length, 0);
  for (const t of ['A12', 'E17', 'ID11', 'N7', 'C43']) { const K = M.keys(t); for (let i = 1; i < K.length; i += 5) for (let j = i; j < K.length; j += 7) for (const c of M.fuse(t, 1, K[i], K[j])) assert.ok(c.key >= 0 && c.p > 0, `${t}: ${i} × ${j}`); }
});
// The dialogue as the engine holds it: what it says (a strike asked, its answer), each with the time it was said
function talk(p, events, sec, { quality, sound, type = 'said' } = {}) {
  const pl = new Player(INSTRUMENT, Engine, FS, p, { quality }), out = [], ev = [...events].sort((a, b) => a[0] - b[0]), L = new Float32Array(BL), R = new Float32Array(BL);
  let t = 0;
  try {
    pl.engine.post = (m) => { if (m.type === type) out.push({ ...m, t }); };
    for (let i = 0; i * BL < sec * FS; i++) {
      t = (i * BL) / FS;
      while (ev.length && ev[0][0] <= t) { const e = ev.shift().slice(1); if (e[0] === 'panic') pl.panic(); else pl.event(e); }
      L.fill(0); R.fill(0);
      pl.engine.process(L, R, BL);
      sound?.set(L.subarray(0, Math.min(BL, sound.length - i * BL)), i * BL);
    }
    out.voices = pl.engine.voiceCount();
  } finally { pl.engine.destroy?.(); }
  return out;
}
const answers = (l) => l.filter((m) => m.what === 'answered');
const tap = (t, k, v = 0.7) => [[t, 'on', k, v], [t + 0.04, 'off', k]];
test('Mode: Fusion: each strike is answered Answer after later, in the phrase\'s own rhythm, by what it makes of the primary the ring holds; the answer sounds at its Δ × the Ring note, for Answer length; 𝟙 asks what the ring holds; then it is silent, and Panic, or another theory, empties the ring', () => {
  const s = 61, eps = 62, x = new Float32Array(4 * FS);
  // σ on the empty ring is σ; ε makes σ of it; 𝟙 asks, and hears σ again
  const said = talk(FP({ ...theoryP('A3'), answerLength: 0.25, damper: 0.02, ringNote: 880 }), [...tap(0, s), ...tap(0.7, eps), ...tap(1.5, 60)], 4, { sound: x }), a = answers(said);
  assert.deepEqual(said.filter((m) => m.what === 'asked').map((m) => m.b.key), [1, 2, 0], 'asked');
  assert.deepEqual(a.map((m) => [m.a.key, m.b.key, m.c.key]), [[0, 1, 1], [1, 2, 1], [1, 0, 1]], 'answered');
  a.forEach((m, i) => assert.ok(Math.abs(m.t - [0.3, 1, 1.8][i]) < 0.006 && Math.abs(m.p - 1) < 1e-6, `answer ${i + 1} at ${m.t.toFixed(3)} s`));
  // σ at 110 Hz answers ε's 880, and dies away Answer length after
  assert.ok(lineDb(x, 110, 1.02, 1.2) > lineDb(x, 880, 1.02, 1.2) + 20, 'σ answers ε');
  assert.ok(dB(power(x, 1.4, 1.48) / power(x, 1.02, 1.2)) < -40, 'for its length');
  assert.ok(x.slice(Math.round(3.6 * FS)).every((v) => v === 0) && said.voices === 0, 'then silence');
  // emptied: the next σ finds 𝟙, and so is σ, where a ring that held σ would half the time have made ε
  for (const [what, move] of [['Panic', ['panic']], ['another theory', ['param', 'm', 4]]]) for (let i = 0; i < 6; i++) {
    const l = talk(FP({ ...theoryP('A3'), answerAfter: 0.05 }), [...tap(0, s), [0.2 + i / 1000, ...move], ...tap(0.3, s)], 0.4);
    assert.ok(l.some((m) => m.what === 'emptied') && answers(l).at(-1).a.key === 0 && answers(l).at(-1).c.key === 1, what);
  }
});
test('Mode: Fusion: over many strikes the answers come as often as their odds (Potts\' σ, asked 900 times: χ² of what it made of each primary it held), each the next one\'s start', () => {
  const N = 900, dt = 0.055, ev = [];
  for (let i = 0; i < N; i++) ev.push(...tap(i * dt, 61, 0.3));
  const a = answers(talk(FP({ ...theoryP('D5'), answerAfter: 0.05, answerLength: 0.1, damper: 0.02 }), ev, N * dt + 0.2, { quality: 'low' }));
  assert.equal(a.length, N);
  a.forEach((m, i) => { if (i) assert.equal(m.a.key, a[i - 1].c.key, `strike ${i + 1}`); });
  let chi = 0, free = 0;
  for (let k = 0; k < 8; k++) {
    const from = a.filter((m) => m.a.key === k), want = made('D5', k, 1);
    for (const m of from) assert.ok(want[m.c.key] > 0 && Math.abs(want[m.c.key] - m.p) < 1e-6, `${k} × σ to ${m.c.key}`);
    if (from.length < 20) continue;
    for (const [c, p] of Object.entries(want)) if (from.length * p > 4) { const n = from.filter((m) => m.c.key === +c).length; chi += (n - from.length * p) ** 2 / (from.length * p); free++; }
    free--;
  }
  assert.ok(free > 10 && chi < free + 4 * Math.sqrt(2 * free), `χ² = ${chi.toFixed(1)} for ${free}`);
});
test('Mode: Fusion: an answer is brought within Within octaves of the lightest primary and under 4 kHz; a held key is not let go by it nor it by the key; the pedal holds its damper off; T, O and I, a key past the last and a ring in another mode give none', () => {
  const E = { ...theoryP('A3'), answerAfter: 0.2, answerLength: 0.3, damper: 0.02, cooling: 20 }, line = (o, ev, f, a, b, sec = 1.2) => { const x = new Float32Array(Math.round(sec * FS)); talk(FP({ ...E, ...o }), ev, sec, { sound: x }); return lineDb(x, f, a, b); };
  // ε (Δ = 1, three octaves over σ) on a Ring note of 880: at 880, or within one octave of σ's 110 at 110
  assert.ok(line({ ringNote: 880 }, tap(0, 62), 880, 0.24, 0.48) > line({ ringNote: 880 }, tap(0, 62), 110, 0.24, 0.48) + 30, 'as it is');
  assert.ok(line({ ringNote: 880, arpOctaves: 1 }, tap(0, 62), 110, 0.24, 0.48) > line({ ringNote: 880, arpOctaves: 1 }, tap(0, 62), 880, 0.24, 0.48) + 6, 'within one');
  // the tricritical ε″ (Δ = 3) at 1760 × 3 comes down an octave
  assert.ok(line({ ...theoryP('A4'), ringNote: 1760 }, tap(0, 65), 2640, 0.24, 0.48) > line({ ...theoryP('A4'), ringNote: 1760 }, tap(0, 65), 2640, 0, 0.04) + 60, 'under 4 kHz');
  // the key held past its answer's end sounds on; the answer let go by nothing but its length, or by the pedal's lift
  assert.ok(line({ ringNote: 880 }, [[0, 'on', 61, 0.7]], 110, 0.8, 1.1) > line({ ringNote: 880 }, tap(0, 61), 110, 0.8, 1.1) + 40, 'the key rings on');
  assert.ok(line({ ringNote: 880 }, [[0.1, 'pedal', true], ...tap(0, 61)], 110, 0.8, 1.1) > line({ ringNote: 880 }, tap(0, 61), 110, 0.8, 1.1) + 40, 'under the pedal');
  assert.equal(answers(talk(FP({ ...theoryP('tetrahedral') }), tap(0, 61), 0.6)).length, 0, 'T');
  assert.equal(talk(FP(E), tap(0, 70), 0.6).filter((m) => m.what !== 'emptied').length, 0, 'past the last');
  assert.equal(talk(KP(E), tap(0, 61), 0.6).filter((m) => m.what !== 'emptied').length, 0, 'Primaries');
});

// ---- Mode: Canon (2dcft-canon.h): the ring gives the phrase back through a conformal map ------------
const CP = (o = {}) => P({ mode: 'canon', answerAfter: 0.3, damper: 0.03, ...o });
const rollOf = (p, ev, sec, o) => talk(p, ev, sec, { ...o, type: 'note' }), images = (l) => l.filter((m) => m.what === 'answer').sort((a, b) => a.id - b.id);
// a phrase of three notes, on the blocks' edges: [key, on, off]
const PHRASE = [[57, 0, 0.4], [61, 0.4, 0.6], [64, 0.7, 1.2]].map(([k, a, b]) => [k, at(a), at(b)]), PLAYED = PHRASE.flatMap(([k, a, b]) => [[a, 'on', k, 0.7], [b, 'off', k]]);
const T_END = PHRASE[2][2];
// what each note of it became: [start after the answer's start, length, frequency]
const became = (o, ev = PLAYED) => { const l = images(rollOf(CP(o), ev, T_END + 0.4)); return { t: l[0]?.t, notes: l.map((m) => [m.in, m.length, m.f]) }; };
const sameNotes = (got, want, what) => { assert.equal(got.length, want.length, `${what}: ${got.length} notes`); got.forEach((n, i) => { for (const j of [0, 1]) assert.ok(Math.abs(n[j] - want[i][j]) < 1e-4, `${what}, note ${i + 1}: ${n} vs ${want[i]}`); near(n[2], want[i][2], 1e-5, `${what}, note ${i + 1}: Hz`); }); };
test('Mode: Canon: once every key has been up for Answer after the phrase comes back, dilated (s = 2^(Interval/12): times/s, pitches × s), reversed (each note\'s end its beginning), climbing (t → t/(1 + κt), its rate 1 at the start and 2^(Climb/12) at the end) or in the mirror (f₀²/f, in its own time)', () => {
  for (const st of [12, 7, 0, -12]) {
    const s = 2 ** (st / 12), d = became({ canonInterval: st }), r = became({ canonMap: 'reverse', canonInterval: st });
    assert.ok(Math.abs(d.t - T_END - 0.3) < 2 * BL / FS, `begins at ${d.t}`);
    sameNotes(d.notes, PHRASE.map(([k, a, b]) => [a / s, (b - a) / s, keyFreq(k) * s]), `dilated by ${st}`);
    sameNotes(r.notes, PHRASE.map(([k, a, b]) => [(T_END - b) / s, (b - a) / s, keyFreq(k) * s]), `reversed at ${st}`);
  }
  for (const st of [12, 24, -7]) {
    // the map by its three facts alone: a Möbius map with t′(0) = 0, dt/dt′ = 1 there and 2^(st/12) at T, as 1/t′ − 1/t is the same for all t
    const c = became({ canonMap: 'climb', canonClimb: st }).notes, g = 2 ** (st / 24), image = (t) => (t === 0 ? 0 : 1 / (1 / t + (g - 1) / T_END)), rate = (t) => (1 + ((g - 1) * t) / T_END) ** 2;
    near(rate(T_END), 2 ** (st / 12), 1e-12, 'at the end');
    sameNotes(c, PHRASE.map(([k, a, b]) => [image(a), image(b) - image(a), keyFreq(k) * rate(a)]), `climbing ${st}`);
  }
  sameNotes(became({ canonMap: 'invert', canonMirror: 62 }).notes, PHRASE.map(([k, a, b]) => [a, b - a, keyFreq(124 - k)]), 'in the mirror of D4');
});
test('Mode: Canon: the dilated answer is a tape of the phrase at s times the speed: every line s times as high and as loud as it was at the moment s times as late, to 0.01 dB while it is held, and as it is damped to what the damper takes in a block (struck by T + T̄ and by the lightest operator, up an octave and down a fifth)', () => {
  for (const [probe, lines] of [['energy', [2, 3, 4, 5]], ['lightest', [1, 1 + 1 / M.gapOf('circle', DEFAULTS.radius)]]]) for (const st of [12, -7]) {
    const s = 2 ** (st / 12), k = 57, off = at(0.9), x = new Float32Array(4 * FS);
    const l = rollOf(CP({ probe, canonInterval: st, cooling: 1.5, damper: 0.2, answerAfter: 1 }), [[0, 'on', k, 0.7], [off, 'off', k]], 4, { sound: x }), t0 = images(l)[0].t, f = keyFreq(k);
    for (const n of lines) for (const [a, b] of [[0.05, 0.3], [0.5, 0.75], [0.92, 1.02]]) {
      const was = lineDb(x, n * f, a, b), is = lineDb(x, n * f * s, t0 + a / s, t0 + b / s);
      assert.ok(was > -80 && Math.abs(is - was) < (b < 0.9 ? 0.01 : 0.13 * n), `${probe} ${st} st, line ${n}, ${a} s: ${is.toFixed(2)} vs ${was.toFixed(2)} dB`);
    }
  }
});
test('Mode: Canon, climbing: a held note glides as the map has it, its phase t′ after it starts the phrase\'s own at t (counted in periods over the whole of it, within a twentieth of one)', () => {
  const k = 57, f = keyFreq(k), T = at(1), g = Math.SQRT2, x = new Float32Array(3 * FS);
  const l = rollOf(CP({ probe: 'lightest', theory: 'minimal', series: 'A', m: 3, canonMap: 'climb', canonClimb: 12, cooling: 20 }), [[0, 'on', k, 0.7], [T, 'off', k]], 3, { sound: x }), t0 = images(l)[0].t;
  // t′ = t/(1 + κt), so t = t′/(1 − κt′): the line at f in the phrase is here a chirp of phase 2πf t(t′); mixed down by it, what is left stands still
  const kap = (g - 1) / T, against = (a, b) => { let c = 0, s = 0; const i0 = Math.round((t0 + a) * FS), i1 = Math.round((t0 + b) * FS); for (let i = i0; i < i1; i++) { const u = i / FS - t0, w = 0.5 - 0.5 * Math.cos((TAU * (i - i0)) / (i1 - i0)), ph = (TAU * f * u) / (1 - kap * u); c += w * x[i] * Math.cos(ph); s += w * x[i] * Math.sin(ph); } return { amp: (4 * Math.hypot(c, s)) / (i1 - i0), phase: Math.atan2(c, s) }; };
  const end = T / (1 + kap * T), at0 = against(0.05, 0.15), db = lineDb(x, f, 0.05, 0.15);
  for (const a of [0.15, 0.3, 0.45, end - 0.12]) {
    const p = against(a, a + 0.1), turn = (p.phase - at0.phase) / TAU, off = Math.abs(turn - Math.round(turn));
    assert.ok(off < 0.05, `${a} s: ${off.toFixed(3)} of a period out`);
    assert.ok(Math.abs(20 * Math.log10(p.amp) - db) < 1.5, `${a} s: ${(20 * Math.log10(p.amp)).toFixed(1)} vs ${db.toFixed(1)} dB`);
  }
});
test('Mode: Canon, while you play: each note comes Answer after behind, at the canon\'s own speed; a faster voice that has caught up starts again as far behind; a slower one falls behind; a note\'s image ends when its key\'s length is known', () => {
  const run = (o, ev = PLAYED) => rollOf(CP({ canonWhen: 'along', ...o }), ev, 4), starts = (l) => images(l).map((m) => m.t + m.in);
  const slow = run({ canonInterval: -12 }), same = run({ canonMap: 'invert' }), fast = run({ canonInterval: 12 });
  PHRASE.forEach(([, a, b], i) => {
    assert.ok(Math.abs(starts(slow)[i] - (0.3 + 2 * a)) < 2 * BL / FS, `slower: ${starts(slow)}`);
    assert.ok(Math.abs(starts(same)[i] - (0.3 + a)) < 2 * BL / FS, `inverted: ${starts(same)}`);
    near(slow.find((m) => m.what === 'answerEnds' && m.id === images(slow)[i].id).length, 2 * (b - a), 1e-3, 'its length');
  });
  // twice as fast from 0.3 behind, it would be level at 0.6: the note at 0.4 comes at 0.5, and the one at 0.7 starts again, at 1.0
  [0.3, 0.5, 1].forEach((t, i) => assert.ok(Math.abs(starts(fast)[i] - t) < 3 * BL / FS, `faster: ${starts(fast)}`));
  assert.equal(images(slow).length, 3, 'and not again at the rest');
  // a phrase after a rest starts afresh, Answer after behind
  const again = run({ canonInterval: -12 }, [...PLAYED, ...PLAYED.map(([t, ...e]) => [t + at(2), ...e])]);
  assert.ok(Math.abs(starts(again)[3] - at(2) - 0.3) < 2 * BL / FS, `again: ${starts(again)}`);
  // reversed, or climbing, it has to wait for the end whatever When says
  for (const canonMap of ['reverse', 'climb']) assert.ok(images(run({ canonMap }))[0].t > T_END + 0.29, canonMap);
});
test('Mode: Canon: a phrase lasts while any key is down; bends, slides and presses move your notes and not the answer, and a control turned while it sounds leaves its pitch; the pedal holds its dampers off; Panic, an all-notes-off and another Mode end it; it is heard as a voice while it waits', () => {
  const k = 57, held = rollOf(CP(), [[0, 'on', k, 0.7], [at(0.1), 'on', 64, 0.7], [at(0.2), 'off', 64], [at(1), 'off', k]], 1.5);
  assert.ok(Math.abs(images(held)[0].t - at(1) - 0.3) < 2 * BL / FS && images(held).length === 2, 'one phrase');
  const Q = { probe: 'lightest', cooling: 20, canonInterval: 0 }, sound = (ev, o = {}) => { const x = new Float32Array(1.6 * FS); rollOf(CP({ ...Q, ...o }), [[0, 'on', k, 0.7], [at(0.4), 'off', k], ...ev], 1.6, { sound: x }); return x; };
  const plain = sound([]), moved = sound([[at(0.1), 'noteBend', k, 2], [at(0.1), 'notePressure', k, 1], [at(0.1), 'slide', k, 1]]), level = (x, a, b) => lineDb(x, keyFreq(k), a, b);
  assert.ok(Math.abs(level(plain, 0.75, 1.05) - level(moved, 0.75, 1.05)) < 0.1 && level(plain, 0.15, 0.35) - level(moved, 0.15, 0.35) > 10, `${level(moved, 0.75, 1.05)} vs ${level(plain, 0.75, 1.05)}`);
  assert.ok(level(sound([[at(0.5), 'pedal', true]]), 1.3, 1.5) > level(plain, 1.3, 1.5) + 40, 'under the pedal');
  const loud = level(plain, 0.75, 1.05), fifth = sound([[at(0.75), 'param', 'cooling', 19]], { canonInterval: 7 });
  assert.ok(lineDb(fifth, keyFreq(k) * 2 ** (7 / 12), 0.8, 0.96) > level(fifth, 0.8, 0.96) + 40, 'a control turned while it sounds');
  assert.ok(level(sound([[at(0.6), 'panic']]), 0.75, 1.05) < loud - 60, 'Panic');
  assert.ok(level(sound([[at(0.6), 'param', 'mode', 'rings']]), 0.75, 1.05) < loud - 60, 'the Mode changed');
  assert.equal(rollOf(CP(), [[0, 'on', k, 0.7], [at(0.05), 'off', k]], 0.29, {}).voices > 0, true, 'waiting');
  assert.equal(images(rollOf(P(), PLAYED, 2)).length, 0, 'Ring sizes: none');
});
test('Mode: Canon: a setting its Answer hides does nothing (Climb and the Mirror under a dilation, the Interval under a climb and in the mirror, When where the phrase has to be over)', () => {
  const same = (o, hidden) => assert.deepEqual(became({ ...o, ...hidden }), became(o), JSON.stringify({ ...o, ...hidden }));
  same({ canonMap: 'dilate' }, { canonClimb: -5, canonMirror: 70 });
  same({ canonMap: 'reverse' }, { canonClimb: -5, canonMirror: 70, canonWhen: 'along' });
  same({ canonMap: 'climb' }, { canonInterval: -5, canonMirror: 70, canonWhen: 'along' });
  same({ canonMap: 'invert' }, { canonInterval: -5, canonClimb: 5 });
});

// ---- Mode: Mirror (2dcft-mirror.h): each strike answered by its ring's torus turned (S, ST, ST⁻¹), or by T-duality ------------
const MP = (o = {}) => P({ mode: 'mirror', answerAfter: 0.3, answerLength: 0.4, damper: 0.02, cooling: 20, ...o });
// what each strike was told to become, the frames, and the sound of both pickups
function turns(p, ev, sec) {
  const pl = new Player(INSTRUMENT, Engine, FS, p, {}), told = [], frames = [], n = Math.round(sec * FS), x = new Float32Array(n + BL), y = new Float32Array(n + BL), q = [...ev].sort((a, b) => a[0] - b[0]);
  let t = 0;
  pl.engine.post = (m) => { if (m.type === 'turned') told.push({ ...m, t }); else if (m.type === 'frame') frames.push({ t, rings: m.rings }); };
  for (let i = 0; i * BL < n; i++) { t = (i * BL) / FS; while (q.length && q[0][0] <= t) pl.event(q.shift().slice(1)); pl.engine.process(x.subarray(i * BL, (i + 1) * BL), y.subarray(i * BL, (i + 1) * BL), BL); }
  pl.engine.destroy?.();
  return { told, frames, x, y, at: (s) => frames.findLast((f) => f.t <= s)?.rings ?? [] };
}
const hit = (k, v, t = 0) => [[at(t), 'on', k, v], [at(t + 0.1), 'off', k]];
test('Mirror: S, ST and ST⁻¹ are the same torus: with the answer\'s own circumference, temperature and twist its partition function, summed here from the circle\'s momenta and windings over |η|², is the struck ring\'s, at every strength', () => {
  const R = 1.37, k = 57, f = keyFreq(k), gap = 1 / (2 * R * R);
  // Z at β′ with e^(isθ) on spin s, from the lattice and the partitions of integers (N, N̄ ≤ 60)
  const p = [1]; for (let n = 1; n <= 60; n++) { let s = 0; for (let j = 1; j <= n; j++) for (const g of [(j * (3 * j - 1)) / 2, (j * (3 * j + 1)) / 2]) if (g <= n) s += (j % 2 ? 1 : -1) * p[n - g]; p.push(s); }
  const Z = (b, th) => {
    let osc = [0, 0], lat = 0; // Σ_N p(N) e^(−bN + iNθ), and its square modulus; the lattice's spins mn come in pairs
    p.forEach((c, N) => { osc[0] += c * Math.exp(-b * N) * Math.cos(N * th); osc[1] += c * Math.exp(-b * N) * Math.sin(N * th); });
    for (let m = -40; m <= 40; m++) for (let n = -40; n <= 40; n++) lat += Math.exp(-b * ((m / R) ** 2 + (n * R) ** 2) / 2) * Math.cos(m * n * th);
    return Math.exp(b / 12) * lat * (osc[0] ** 2 + osc[1] ** 2);
  };
  for (const [duality, v] of [['s', 0.35], ['s', 0.6], ['st', 0.3], ['st', 0.6], ['sti', 0.6]]) {
    const { told, at: ringsAt } = turns(MP({ duality, radius: R }), hit(k, v), 0.5), [m] = told, ring = ringsAt(0.45)[0];
    assert.equal(told.length, 1); assert.equal(m.turn, duality);
    const y = m.y, own = Z(TAU * y, 0);
    // the ring: ⟨Δ⟩ = 6 v² gaps at its own β, from ln Z's slope
    const h = 1e-4, mean = 1 / 12 - (Math.log(Z(TAU * y + h, 0)) - Math.log(Z(TAU * y - h, 0))) / (2 * h);
    near(mean, DEFAULTS.energy * v * v * gap, 1e-4, `${duality} ${v}: the struck ring's energy`);
    // the answer: L′/L = f/f′, and its y′ from the torus's area, y L² = y′ L′²; kT′ in quanta of its own note
    const long = f / m.to, y2 = y / long ** 2;
    near(Z(TAU * y2, m.twist), own, 2e-5, `${duality} ${v}: Z`);
    near(long, duality === 's' ? y : Math.hypot(1, y), 1e-6, `${duality} ${v}: its loop`);
    near(ring.f, m.to, 1e-5, 'as it sounds');
    near(ring.kT, 1 / (TAU * y2 * gap), 2e-2, `${duality} ${v}: its temperature`);
  }
});
test('Mirror, the twist: the answer by ST or ST⁻¹ is heard with its right pickup turned by it: on the line of the spinning primaries (1, ±1) the two pickups are as far out of phase as their angle, plus the twist one way or the other', () => {
  const R = 1.618034, D = (1 / R ** 2 + R ** 2) / 2, k = 69;
  for (const duality of ['st', 'sti']) for (const pickupR of [0, 40]) {
    const { told: [m], x, y } = turns(MP({ duality, radius: R, pickupR, answerLength: 1 }), hit(k, 0.5), 1.2), f = m.to * D * 2 * R * R;
    const a = phasor(x, f, 0.5, 1.2), b = phasor(y, f, 0.5, 1.2);
    near(Math.cos(a.phase - b.phase), Math.cos(pickupR * DEG + m.twist), 0.03, `${duality}, pickup at ${pickupR}°`);
    near(Math.abs(m.twist), TAU / (1 + m.y ** 2), 1e-5, 'the twist');
  }
});
test('Mirror: the harder a key is struck the higher S answers, one ring at the self-dual strike; the answer is as loud as the strike (within 1 dB), comes Answer after it, for Answer length, and between 27.5 Hz and 4 kHz by octaves; the pedal holds it; Rotation turns it the other way', () => {
  const k = 57, V = [0.15, 0.3, 0.5, 0.75, 1], up = V.map((v) => turns(MP(), hit(k, v), 0.1).told[0].to);
  up.forEach((f, i) => assert.ok(i === 0 || f > up[i - 1], `${up}`));
  assert.ok(up[0] < keyFreq(k) && up[4] > 2 * keyFreq(k), `${up}`);
  // the self-dual energy: ⟨Δ⟩ = c/12 at β = 2π, where Z(β) = Z(4π²/β) has its turning point
  for (const [o, gap, c] of [[{ radius: 1.618034 }, 1 / (2 * 1.618034 ** 2), 1], [theoryP('A3'), 1 / 8, 0.5]]) near(turns(MP({ ...o, energy: c / 12 / gap }), hit(k, 1), 0.1).told[0].to, keyFreq(k), 1e-5, 'self-dual');
  const rms = (x, a, b) => { let s = 0; for (let i = Math.round(a * FS); i < b * FS; i++) s += x[i] ** 2; return dB(s / ((b - a) * FS) + 1e-30); };
  for (const duality of ['s', 'st', 't']) for (const v of [0.3, 1]) {
    const { x } = turns(MP({ duality, answerAfter: 0.4 }), hit(k, v), 1.2);
    assert.ok(Math.abs(rms(x, 0.02, 0.09) - rms(x, 0.45, 0.75)) < 1.5, `${duality} ${v}: ${rms(x, 0.02, 0.09).toFixed(1)}, ${rms(x, 0.45, 0.75).toFixed(1)} dB`);
    assert.ok(rms(x, 0.3, 0.39) < rms(x, 0.45, 0.75) - 40 && rms(x, 1.05, 1.2) < rms(x, 0.45, 0.75) - 40, `${duality} ${v}: before and after`);
  }
  for (const [o, key] of [[{}, 100], [{ theory: 'isolated', isolated: 'icosahedral' }, 24], [{ duality: 't', radius: 5 }, 57], [{ duality: 't', radius: 5, momentum: 0, winding: 1 }, 57]]) {
    const f = turns(MP(o), hit(key, 0.7), 0.1).told[0].to;
    assert.ok(f >= 27.5 && f <= 4000, `${f} Hz`);
  }
  const held = turns(MP(), [[0, 'pedal', true], ...hit(k, 0.7)], 1.2).x, let_ = turns(MP(), hit(k, 0.7), 1.2).x;
  assert.ok(rms(held, 1.05, 1.2) > rms(let_, 1.05, 1.2) + 40, 'under the pedal');
  const spun = turns(MP({ rotation: 0.4 }), [[0, 'on', k, 0.7]], 0.5).at(0.45);
  assert.ok(spun.length === 2 && Math.abs(spun.find((r) => r.key === k).omega - 0.4) < 1e-3 && Math.abs(spun.find((r) => r.key !== k).omega + 0.4) < 1e-3, JSON.stringify(spun.map((r) => [r.key, r.omega])));
});
test('Mirror by T-duality: (m, n) is answered by (n, m), Δ′/Δ times as high (R⁴ for a momentum); the radius moves the answer as it sounds and leaves the note; a twist field and 𝟙 (its T + T̄) are answered as they are; off the two lines T is S', () => {
  const k = 57, f = keyFreq(k), D = (m, n, R) => ((m / R) ** 2 + (n * R) ** 2) / 2, T = (o) => turns(MP({ duality: 't', ...o }), hit(k, 0.7), 0.6);
  for (const [m, n, radius] of [[1, 0, 2 ** 0.25], [1, 0, 1.3], [0, 1, 1.3], [2, 1, 1.4], [1, -1, 1.7]]) for (const theory of ['circle', 'orbifold']) {
    const { told: [a], x } = T({ theory, radius, momentum: m, winding: n }), to = (f * D(n, m, radius)) / D(m, n, radius);
    near(a.to, to, 1e-5, `${theory} (${m}, ${n}) at ${radius}`);
    // heard: each of its first four lines, Δ′ + N, as loud as a key's own struck by (n, m) in Ring sizes
    const own = turns(P({ probe: 'primary', theory, radius, momentum: n, winding: m, damper: 0.02, cooling: 20 }), [[0, 'on', k, 0.7]], 0.4).x, d = D(n, m, radius);
    for (let N = 0; N < 4; N++) { const was = lineDb(own, (f * (d + N)) / d, 0.05, 0.3), is = lineDb(x, (to * (d + N)) / d, 0.35, 0.6); if (was > -60) assert.ok(Math.abs(is - was) < 0.3, `${theory} (${m}, ${n}) at ${radius}, line ${N}: ${is} vs ${was}`); }
  }
  // from an octave to two, the key held
  const swept = turns(MP({ duality: 't', radius: 2 ** 0.25, answerLength: 1.5 }), [[0, 'on', k, 0.7], [at(0.5), 'param', 'radius', Math.SQRT2]], 1.5).at(1.45);
  assert.deepEqual(swept.map((r) => Math.round(1200 * Math.log2(r.f / f))).sort((a, b) => a - b), [0, 2400], 'swept');
  near(T({ theory: 'orbifold', twist: 'sigma' }).told[0].to, f, 1e-6, 'σ');
  near(T({ momentum: 0, winding: 0 }).told[0].to, f, 1e-6, '𝟙');
  for (const id of ['A3', 'icosahedral']) assert.deepEqual(T(theoryP(id)).told.map((m) => [m.turn, m.to]), turns(MP(theoryP(id)), hit(k, 0.7), 0.6).told.map((m) => [m.turn, m.to]), id);
  assert.equal(T(theoryP('generic')).told.length, 0, 'the generic theory: none');
});
test('Mirror: the settings it hides do nothing (Shape, Mass, Gauge, Flux, Channel, the Probe; Rotation under ST), and another Mode ends an answer', () => {
  const sound = (o, ev = hit(57, 0.7)) => turns(MP(o), ev, 0.6).x, same = (o, hidden) => assert.deepEqual(sound({ ...o, ...hidden }), sound(o), JSON.stringify({ ...o, ...hidden }));
  same({}, { flux: 0.3, gauge: 0.5, channel: 'dual', probe: 'energy' });
  same({}, { shape: 'strip', braneAtB: 40 });
  same({ theory: 'fermions', fermion: 'dirac' }, { criticality: 'massFlux', mass: 1, flux: 0.3 });
  same({ theory: 'fermions', fermion: 'ising', duality: 'st' }, { criticality: 'mass', mass: 1 });
  same({ theory: 'gauged' }, { gauge: 0.7 });
  same({ duality: 'st' }, { rotation: 0.5 });
  same({ duality: 't' }, { probe: 'quench', flux: 0.3 });
  const cut = sound({}, [...hit(57, 0.7), [at(0.32), 'param', 'mode', 'rings']]), whole = sound({}), end = (x) => { let s = 0; for (let i = Math.round(0.5 * FS); i < 0.58 * FS; i++) s += x[i] ** 2; return dB(s + 1e-30); };
  assert.ok(end(cut) < end(whole) - 40, `${end(cut)} vs ${end(whole)}`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
