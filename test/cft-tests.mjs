// c = 1 Keyboard checks.
// Run: node test/cft-tests.mjs
//
// The physics against what is known independently, written here: the Ising model's, the Dirac
// fermion's and SU(2)₁'s partition functions in Jacobi theta functions, modular invariance,
// T-duality, the Kosterlitz–Thouless junction, Cardy's formula for a hot ring, the rotation axes
// of the regular solids, and every count of states summed by hand. Then the engine against the
// model: the lines it plays read back from its sound by Fourier sums, which know nothing of how it
// makes them, and its loudness against the energy the strike leaves. Both are the C++
// (native/instruments/cft), built as WebAssembly: the model's functions through cft-wasm.js.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, PRESETS } from '../cft/src/cft-instrument.js';
import { wasmModel } from '../cft/src/cft-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { Player } from '../tools/headless.mjs';
import { keyFreq } from '../shared/dsp.js';
import { tunedFreq } from '../shared/tuning.js';
import { wheelValue } from '../shared/midi.js';

const Engine = await loadEngine(INSTRUMENT);
const M = await wasmModel();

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
const play = (params, events, sec, { quality } = {}) => new Player(INSTRUMENT, Engine, FS, params, { quality }).render(sec, events);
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
test('Cardy: every c = 1 ring heats alike, ⟨Δ⟩ = (π²/6β²)(1/(1 − Ω)² + 1/(1 + Ω)²) + 1/12 when hot (to 1e-7)', () => {
  for (const t of M.THEORIES) for (const R of ON_LINE.includes(t) ? [1, 1.618034, 3.3] : [1]) for (const beta of [0.02, 0.05]) for (const omega of [0, 0.5, -0.8]) {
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
test('the lines a ring plays: each as loud as the energy its states hold, 2·Σ count·e^(−β(Δ − Ωs))·Δ/(Δ_gap Z), the second pickup turned by ψ, cos ψ = Σ P_s cos sθ / Σ P_s, the turn\'s way (states summed here); all of them hold the strike\'s energy', () => {
  for (const [t, R] of [['circle', 1.618034], ['circle', 0.6], ['orbifold', 1.3], ['tetrahedral', 1], ['icosahedral', 1]]) for (const [eps, omega] of [[1.5, 0], [2, 0.4], [1, -0.6]]) {
    const f = 110, theta = 50 * DEG, ring = M.ring({ theory: t, R, omega, f, eps, theta }), gap = M.gapOf(t, R), beta = ring.beta;
    // by hand: each Δ's power and cross-spectrum
    const by = new Map();
    let Z = 0;
    for (const s of M.states(t, R, 40, 200000)) {
      const d = s.h + s.hb, w = s.count * Math.exp(-beta * (d - omega * (s.h - s.hb))), k = d.toFixed(8), sp = s.h - s.hb;
      Z += w;
      const b = by.get(k) ?? { P: 0, re: 0, im: 0, d };
      b.P += w; b.re += w * Math.cos(sp * theta); b.im += w * Math.sin(sp * theta); by.set(k, b);
    }
    // the ring's lines by Δ (lines with one Δ add)
    const lines = new Map();
    for (const l of ring.lines) { const d = (l.f / f) * gap, k = d.toFixed(8), a = lines.get(k) ?? { pw: 0, n: 0, l }; a.pw += l.amp ** 2; a.n++; lines.set(k, a); }
    let held = 0;
    for (const [k, { pw, n, l }] of lines) {
      const b = by.get(k);
      assert.ok(b, `${t} ${R}: a line at Δ = ${k} with no states`);
      const want = (2 * b.P * b.d) / (gap * Z);
      near(pw, want, 1e-5, `${t} ${R} ε = ${eps} Ω = ${omega}: line Δ = ${k}`);
      held += pw / 2;
      if (n === 1 && b.P > 0) {
        near(l.cpsi, b.re / b.P, 1e-6, `${t} ${R}: cos ψ at Δ = ${k}`);
        if (Math.abs(b.im) > 1e-9 * b.P) assert.equal(Math.sign(l.spsi), Math.sign(b.im), `${t} ${R}: ψ's sign at Δ = ${k}`);
      }
    }
    near(held, eps, 1e-5, `${t} ${R} Ω = ${omega}: the lines hold ε`);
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

console.log('engine');
test('a soft strike sounds the key\'s note, its lightest state\'s line, in every theory (within 0.3 ¢)', () => {
  for (const t of M.THEORIES) for (const k of [45, 69]) {
    const x = mono(P({ theory: t }), [[0, 'on', k, 0.25]], 0.8), f = keyFreq(k);
    assert.ok(Math.abs(cents(peak(x, f, 0.1, 0.8), f)) < 0.3, `${t} ${k}: ${cents(peak(x, f, 0.1, 0.8), f).toFixed(2)} ¢`);
  }
});
test('the keyboard\'s tuning: at A = 415 Hz, and in ¼-comma meantone (E4 −3.42 ¢, C4 +10.26 ¢), the ring is sized to the note and sounds there (within 0.3 ¢)', () => {
  for (const [k, o, c] of [[69, { pitch: 415 }, cents(415, 440)], [64, { temperament: 'meantone' }, -3.42], [60, { temperament: 'meantone' }, 10.26]]) {
    const f = keyFreq(k) * 2 ** (c / 1200);
    assert.ok(Math.abs(cents(tunedFreq(P(o), k), f)) < 0.01, `${k}: shared/tuning.js agrees`);
    const x = mono(P(o), [[0, 'on', k, 0.25]], 0.8);
    assert.ok(Math.abs(cents(peak(x, f, 0.1, 0.8), f)) < 0.3, `${k}: sounds ${cents(peak(x, f, 0.1, 0.8), f).toFixed(2)} ¢ from its note`);
  }
});
test('the engine plays the model\'s lines: each at its Δ/Δ_gap × the note and as loud (within 0.5 dB), turning or not', () => {
  for (const [o, eps] of [[{}, 3], [{ radius: 1, energy: 8 }, 8], [{ theory: 'orbifold', radius: 1.3 }, 4], [{ theory: 'icosahedral' }, 6], [{ rotation: 0.5 }, 4]]) {
    const params = P({ cooling: 20, pickups: 0, energy: eps, ...o }), f = keyFreq(45);
    const x = mono(params, [[0, 'on', 45, 1]], 0.7);
    const ring = M.ring({ theory: params.theory, R: params.radius, omega: params.rotation, f, eps: eps * Math.exp(-0.4 / 20) });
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
    const x = mono(P({ cooling, energy, pickups: 0 }), [[0, 'on', 57, vel]], 2.1), eps0 = energy * vel * vel;
    for (const [a, b] of [[0.1, 0.6], [1.5, 2]]) {
      const want = (OUT * OUT * eps0 * cooling * (Math.exp(-a / cooling) - Math.exp(-b / cooling))) / (b - a);
      assert.ok(Math.abs(dB(power(x, a, b) / want)) < 0.3, `velocity ${vel}, τ = ${cooling}: ${a}–${b} s: ${dB(power(x, a, b) / want).toFixed(2)} dB`);
    }
  }
});
test('a strike on a ringing key adds its energy to what is left', () => {
  const t = at(0.3), x = mono(P({ cooling: 20, pickups: 0 }), [[0, 'on', 57, 0.5], [t, 'on', 57, 0.5]], 1), eps = 6 * 0.25;
  const want = OUT * OUT * (eps * Math.exp(-t / 20) + eps) * Math.exp(-0.6 / 20);
  assert.ok(Math.abs(dB(power(x, 0.5, 0.7) / want)) < 0.3, `${dB(power(x, 0.5, 0.7) / want).toFixed(2)} dB`);
});
test('the damper: key up, the energy falls at 1/τ_cool + 1/τ_damper, a slow lift half as fast, a fast one twice; the pedal keeps it off', () => {
  const rate = (events, cooling, damper) => {
    const x = mono(P({ cooling, damper, pickups: 0 }), [[0, 'on', 57, 1], ...events], 1.2);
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
  const t = at(0.3), params = P({ cooling: 1, press: 6, pickups: 0 });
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
  const plain = mono(P({ cooling: 1, press: 1, pickups: 0 }), [[0, 'on', 57, 1]], 2.5), hot = mono(P({ cooling: 1, press: 1, pickups: 0 }), [[0, 'on', 57, 1], [t, 'pressure', 1, 57]], 2.5);
  const crossing = Math.log(6); // ε = 6 e^(−t) reaches 1 quantum
  for (let i = 0; i < Math.round((crossing - 0.05) * FS); i++) assert.equal(hot[i], plain[i], `pressed but hotter: sample ${i}`);
  assert.ok(Math.abs(dB(power(hot, 2.1, 2.5) / (OUT * OUT))) < 0.3, `then held at 1 quantum: ${dB(power(hot, 2.1, 2.5) / (OUT * OUT)).toFixed(2)} dB`);
  const light = mono(params, [[0, 'on', 57, 0.3], [t, 'pressure', 0.45, 57]], 1), none = mono(params, [[0, 'on', 57, 0.3]], 1);
  assert.ok(light.every((v, i) => v === none[i]), 'under half a press');
});
test('Slide and the mod wheel move the radius, as the knob does; a slide moves its own note only', () => {
  const p = INSTRUMENT.groups.flatMap((g) => g.params).find((q) => q.id === 'radius'), R = wheelValue(p, 0.6 * 127, 8);
  const slid = mono(P(), [[0, 'slide', 57, 0.6], [0, 'on', 57, 0.7]], 0.5), knob = mono(P({ radius: R }), [[0, 'on', 57, 0.7]], 0.5);
  assert.ok(slid.every((v, i) => v === knob[i]), 'a slide of 0.6 is the knob at R = ' + R);
  const wheel = mono(P(), [[0, 'wheel', 127], [0, 'on', 57, 0.7]], 0.5), eight = mono(P({ radius: 8 }), [[0, 'on', 57, 0.7]], 0.5);
  assert.ok(wheel.every((v, i) => v === eight[i]), 'the wheel full up is R = 8');
  // a note slid to R = 8 while it rings: its oscillation line (Δ = 1, 2R² × the note) leaves
  const f = keyFreq(57), osc = f * 2 * 1.618034 ** 2, t = at(0.4);
  const y = mono(P({ cooling: 20 }), [[0, 'on', 57, 0.7], [t, 'slide', 57, 1]], 1.2);
  assert.ok(phasor(y, osc, 0.7, 1.2).amp < 0.01 * phasor(y, osc, 0, 0.4).amp, 'the slid note\'s oscillation line');
  // and another key's ring goes on as it was: what the slide changes is the same with it and without
  const both = (slide) => mono(P({ cooling: 20 }), [[0, 'on', 57, 0.7], [0, 'on', 64, 0.7], ...(slide ? [[t, 'slide', 57, 1]] : [])], 1.2);
  const alone = (slide) => mono(P({ cooling: 20 }), [[0, 'on', 57, 0.7], ...(slide ? [[t, 'slide', 57, 1]] : [])], 1.2);
  const a = both(true), b = both(false), c = alone(true), d = alone(false);
  let worst = 0;
  for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - b[i] - (c[i] - d[i])));
  assert.ok(worst < 1e-6, `the other note changed by ${worst}`);
});
test('pitch bend: the wheel full up takes every line up 2 semitones; a note\'s own bend of an octave takes its own up 2×', () => {
  const f = keyFreq(57);
  const x = mono(P(), [[0, 'bend', 1], [0, 'on', 57, 0.25]], 0.8);
  assert.ok(Math.abs(cents(peak(x, f * 2 ** (2 / 12), 0.2, 0.8), f * 2 ** (2 / 12))) < 0.3, 'the wheel');
  const y = mono(P(), [[0, 'noteBend', 57, 12], [0, 'on', 57, 0.25]], 0.8);
  assert.ok(Math.abs(cents(peak(y, 2 * f, 0.2, 0.8), 2 * f)) < 0.3, 'an octave');
});
test('the pickups: at 0° both hear the same; apart by θ, a spinless line reaches both at once and a line of spin ±s with a phase of s·θ between them, its sign the turn\'s', () => {
  const [L0, R0] = play(P({ pickups: 0, rotation: 0.4 }), [[0, 'on', 45, 1]], 0.3);
  assert.ok(L0.every((v, i) => v === R0[i]), 'mono at 0°');
  const R = 1.618034, g = 1 / (2 * R * R), f = keyFreq(45);
  const lines = [[1, 0], [(1 / (R * R) + R * R) / 2 / g, 1], [(4 / (R * R) + R * R) / 2 / g, 2], [(R * R) / 2 / g, 0]];
  for (const omega of [0.5, -0.5]) {
    const [L, Rt] = play(P({ pickups: 40, rotation: omega, cooling: 20 }), [[0, 'on', 45, 1]], 0.7);
    for (const [ratio, s] of lines) {
      const psi = wrap(phasor(Rt, f * ratio, 0.1, 0.7).phase - phasor(L, f * ratio, 0.1, 0.7).phase);
      assert.ok(Math.abs(psi - Math.sign(omega) * s * 40 * DEG) < 0.5 * DEG, `Ω = ${omega}, spin ±${s}: ψ = ${(psi / DEG).toFixed(2)}°`);
    }
  }
});
test('output level is sane (peak 0.02 – 1 at full velocity, every preset)', () => {
  PRESETS.forEach((pr, i) => {
    let pk = 0;
    for (const k of [21, 45, 69, 96, 108]) for (const v of mono(P(pr.p), [[0, 'on', k, 1]], 0.3)) pk = Math.max(pk, Math.abs(v));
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
  for (const [o, k] of [[{}, 48], [{ radius: 1, energy: 16 }, 69], [{ theory: 'icosahedral' }, 84]]) {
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

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
