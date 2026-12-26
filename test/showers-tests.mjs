// Collider Showers checks. Run: node test/showers-tests.mjs
//
// The model (the C++, through showers-wasm.js) is checked against independent physics: the PDG's
// shower profile and its containment numbers, the gamma distribution integrated here, GEANT's spreads
// from shower to shower as published, the Bethe–Heitler conversion length, the thermo-acoustic amplitude measured on a bar by the RAP
// experiment's formula, a finite-difference solution of the bar's wave equation, a crystal's bending
// modes in full 3-D elasticity and by the published correction for a bar's thickness, and Love's rod. Then the engine against
// the model: pitch, overtones, ring times, the damper, energy and impact point, the neighbours'
// shares, pile-up, the sensors, level.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, PRESETS } from '../showers/src/showers-instrument.js';
import { wasmModel } from '../showers/src/showers-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq, keyPan } from '../shared/dsp.js';

const Engine = await loadEngine(INSTRUMENT);
const M = await wasmModel();
const K = M.constants;

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });

// Render through the engine in 128-sample blocks like the AudioWorklet; events [t, fn(engine)].
function render(params, sec, events = [], onMessage) {
  const e = new Engine(FS);
  if (onMessage) e.post = onMessage;
  e.setParams(params);
  const n = Math.round(sec * FS), L = new Float32Array(n), R = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = [...events].sort((a, b) => a[0] - b[0]);
  for (let s = 0; s < n; s += bl) {
    while (ev.length && ev[0][0] * FS <= s) ev.shift()[1](e);
    e.process(bL, bR, bl);
    const m = Math.min(bl, n - s);
    L.set(bL.subarray(0, m), s); R.set(bR.subarray(0, m), s);
  }
  return [L, R, e];
}
const note = (key, params, sec, vel = 0.8, more = [], onMessage) => render(params, sec, [[0, (e) => e.noteOn(key, vel)], ...more], onMessage);
// Amplitude of frequency f in x[a, b) (Hann-windowed Goertzel, scaled to a sine's amplitude).
function tone(x, f, a, b) {
  a = Math.round(a); b = Math.round(b);
  const w = (2 * Math.PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return (4 * Math.hypot(re, im)) / (b - a);
}
// The frequency of the strongest line near f in x[a, b): a golden-section search on the Goertzel.
function peak(x, f, a, b, span = 0.01) {
  let lo = f * (1 - span), hi = f * (1 + span);
  for (let i = 0; i < 60; i++) {
    const m1 = hi - 0.618 * (hi - lo), m2 = lo + 0.618 * (hi - lo);
    if (tone(x, m1, a, b) > tone(x, m2, a, b)) hi = m2; else lo = m1;
  }
  return (lo + hi) / 2;
}
const cents = (f, g) => 1200 * Math.log2(f / g);
const db = (r) => 20 * Math.log10(r);
const rms = (x, a = 0, b = x.length) => { a = Math.round(a); b = Math.round(b); let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
const simpson = (f, a, b, n = 2000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3; };
// the regularised incomplete gamma, here by its series alone (independent of the C++'s continued fraction)
function lgamma(z) { // Lanczos (g = 7)
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z);
  z -= 1; let x = c[0]; for (let i = 1; i < 9; i++) x += c[i] / (z + i);
  const t = z + 7.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}
const gammaP = (a, x) => { let term = 1 / a, sum = term; for (let n = 1; n < 2000; n++) { term *= x / (a + n); sum += term; if (term < sum * 1e-16) break; } return sum * Math.exp(-x + a * Math.log(x) - lgamma(a)); };

const SL = M.slenderness(DEFAULTS.depth, DEFAULTS.width);

console.log('physics');
test('PDG\'s profile: the gamma density integrates to 1 and peaks at t_max = ln(E/Ec) + C, a photon\'s 1 X0 deeper', () => {
  for (const E of [1, 50, 2000]) for (const photonLike of [false, true]) {
    const tm = M.emTmax(E, photonLike), want = Math.log((E * 1000) / 9.64) + (photonLike ? 0.5 : -0.5);
    assert.ok(Math.abs(tm - want) < 1e-12, `${E} GeV: t_max ${tm} vs ${want}`);
    const I = simpson((t) => M.emProfile(t, tm), 1e-9, 200, 20000);
    assert.ok(Math.abs(I - 1) < 1e-4, `∫ = ${I}`);
    let best = 0, at = 0;
    for (let t = 0.01; t < 60; t += 0.01) { const v = M.emProfile(t, tm); if (v > best) { best = v; at = t; } }
    assert.ok(Math.abs(at - tm) < 0.02, `peak at ${at} vs ${tm}`);
  }
  assert.equal(K.EC_MEV, 9.64); // PDG, lead tungstate: Ec = 9.64 MeV
});
test('containment: a crystal holds the gamma profile\'s share up to its depth (the incomplete gamma, by its series)', () => {
  for (const [E, T] of [[50, 25.8], [3000, 25.8], [500, 9]]) {
    const r = M.meanShower(E, T), a = 1 + 0.5 * M.emTmax(E);
    const want = gammaP(a, 0.5 * T);
    assert.ok(Math.abs(r.total - want) < 1e-9, `${E} GeV in ${T} X0: ${r.total} vs ${want}`);
    assert.ok(Math.abs(M.gammaShare(a, 0.5, T) - want) < 1e-12);
  }
  // and each slice holds the profile's integral over it
  const r = M.meanShower(50, 25.8), tm = M.emTmax(50), i = 40, T = 25.8;
  const slice = simpson((t) => M.emProfile(t, tm), (i * T) / M.NZ, ((i + 1) * T) / M.NZ, 200);
  assert.ok(Math.abs(r.q[i] / M.NZ - slice) < 1e-10, `slice ${i}: ${r.q[i] / M.NZ} vs ${slice}`);
});
test('transverse profile: 90 % within one Molière radius and 99 % within 3.5 (PDG); the row\'s shares from a 2D integral', () => {
  assert.ok(Math.abs(M.containment(1) - 0.9) < 1e-12, `R_M: ${M.containment(1)}`);
  assert.ok(Math.abs(M.containment(3.5) - 0.99) < 0.002, `3.5 R_M: ${M.containment(3.5)}`);
  // the density R²/(π (r² + R²)²), integrated over each square on a grid here
  const R = 1 / 3, rho = (x, y) => (R * R) / (Math.PI * (x * x + y * y + R * R) ** 2);
  for (const [x0, w] of [[0, 1.12], [0.25, 1.12], [0.5, 0.5], [0.1, 2.5]]) {
    for (const j of [-1, 0, 1, 2]) {
      const lo = (j - x0) * w - w / 2, n = 600, hx = w / n; let e = 0, ex = 0;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const x = lo + (a + 0.5) * hx, y = -w / 2 + (b + 0.5) * hx, v = rho(x, y) * hx * hx; e += v; ex += v * x; }
      const s = M.share(x0, w, j), xbar = ex / e / w - (j - x0);
      assert.ok(Math.abs(s.e - e) < 2e-4 + 2e-3 * e, `x0 ${x0}, w ${w}, crystal ${j}: ${s.e} vs ${e}`);
      assert.ok(Math.abs(s.xbar - xbar) < 3e-3, `x0 ${x0}, w ${w}, crystal ${j}: centroid ${s.xbar} vs ${xbar}`);
    }
  }
  const c = M.share(0.5, 1.12, 0), d = M.share(0.5, 1.12, 1);
  assert.ok(Math.abs(c.e - d.e) < 1e-12 && Math.abs(c.xbar + d.xbar) < 1e-12, 'on the crack the two crystals share alike');
  assert.ok(M.share(0, 1.12, 0).e > 0.7 && M.share(0, 1.12, 0).e < 0.85, `CMS: ${M.share(0, 1.12, 0).e} in the struck crystal`);
});
test('electrons vary from shower to shower as GEANT\'s do (Grindhammer & Peters 2000, fig. 3 and A.1.2), about PDG\'s mean profile', () => {
  // each deposit is a gamma function: its shape and maximum from its mean depth c = a/b and variance a/b²
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  const D = 90; // X0: deep enough to hold every shower whole
  // the spreads of ln T, ln a and their correlation: the points GEANT gives for heavy absorbers (W, Pb,
  // U), read off the figure at y = E/Ec of about 500 and 5000
  for (const [y, sT, sA, rho] of [[500, 0.155, 0.215, 0.58], [5000, 0.1, 0.135, 0.53]]) {
    const E = (y * 9.64) / 1000, lt = [], la = [], c1 = [];
    for (let i = 0; i < 4000; i++) {
      const r = M.shower('electron', E, D, { seed: i === 0 ? 21 : -1 });
      let m0 = 0, m1 = 0, m2 = 0; r.q.forEach((v, k) => { const t = ((k + 0.5) / M.NZ) * D; m0 += v; m1 += v * t; m2 += v * t * t; });
      const c = m1 / m0, v = m2 / m0 - c * c - (D / M.NZ) ** 2 / 12, a = (c * c) / v, b = c / v;
      lt.push(Math.log((a - 1) / b)); la.push(Math.log(a)); c1.push(c);
    }
    const mt = mean(lt), ma = mean(la), st = Math.sqrt(mean(lt.map((x) => (x - mt) ** 2))), sa = Math.sqrt(mean(la.map((x) => (x - ma) ** 2)));
    const cor = mean(lt.map((x, i) => (x - mt) * (la[i] - ma))) / (st * sa), l = Math.log(y);
    assert.ok(Math.abs(st - sT) < 0.02 && Math.abs(sa - sA) < 0.025 && Math.abs(cor - rho) < 0.08, `y ${y}: spreads ${st.toFixed(3)}, ${sa.toFixed(3)}, correlation ${cor.toFixed(2)}, GEANT's ${sT}, ${sA}, ${rho}`);
    assert.ok(Math.abs(st * (1.26 * l - 1.4) - 1) < 0.05 && Math.abs(sa * (0.86 * l - 0.58) - 1) < 0.05 && Math.abs(cor - (0.705 - 0.023 * l)) < 0.05, `y ${y}: the published fit`);
    // about the mean profile: PDG's t_max = ln y − 0.5, a centroid of t_max + 2
    assert.ok(Math.abs(Math.exp(mt) - (l - 0.5)) < 0.1 && Math.abs(mean(c1) - (l + 1.5)) < 0.25, `y ${y}: t_max ${Math.exp(mt).toFixed(2)} vs ${(l - 0.5).toFixed(2)}, centroid ${mean(c1).toFixed(2)} vs ${(l + 1.5).toFixed(2)}`);
  }
  // every energy a key can send, and the softest pile-up photons: shares between nothing and all of it
  for (const E of [0.0001, 0.02, 0.5, 10000]) for (const kind of ['electron', 'photon']) for (let i = 0; i < 200; i++) {
    const r = M.shower(kind, E, 25.8);
    assert.ok(r.total >= 0 && r.total <= 1 + 1e-9 && r.q.every((v) => v >= 0 && Number.isFinite(v)), `${kind}, ${E} GeV: ${r.total}`);
  }
});
test('photons convert after a Bethe–Heitler mean free path, 9/7 X0, and on average shower where PDG\'s photon profile does', () => {
  const N = 4000; let s = 0, cen = 0;
  for (let i = 0; i < N; i++) {
    const r = M.shower('photon', 50, 200, { seed: i === 0 ? 11 : -1 });
    s += r.start;
    let m0 = 0, m1 = 0; r.q.forEach((v, k) => { m0 += v; m1 += v * ((k + 0.5) / M.NZ) * 200; }); cen += m1 / m0;
  }
  s /= N; cen /= N;
  assert.ok(Math.abs(s / (9 / 7) - 1) < 0.05, `mean conversion depth ${s.toFixed(3)} X0`);
  // the gamma profile's centroid is a/b = t_max + 1/b
  const want = M.emTmax(50, true) + 2;
  assert.ok(Math.abs(cen - want) < 0.1, `centroid ${cen.toFixed(2)} vs PDG's photon profile's ${want.toFixed(2)}`);
});
test('pions: showers that vary, leak and lose energy; the trigger keeps those that leave a fifth', () => {
  const tot = [], starts = [];
  for (let i = 0; i < 300; i++) { const r = M.shower('pion', 100, 25.8, { seed: i === 0 ? 3 : -1 }); tot.push(r.total); starts.push(r.start); }
  const mean = tot.reduce((a, b) => a + b) / tot.length, sd = Math.sqrt(tot.reduce((a, b) => a + (b - mean) ** 2, 0) / tot.length);
  assert.ok(Math.min(...tot) >= 0.2, `the trigger let ${Math.min(...tot)} through`);
  assert.ok(mean < 0.75 && sd / mean > 0.15, `mean ${mean.toFixed(3)}, spread ${(sd / mean).toFixed(3)}`);
  assert.ok(Math.max(...starts) < 25.8 && starts.some((t) => t > 10), 'first interactions anywhere in the crystal');
  // Groom's ⟨f_em⟩ = 1 − (E/E0)^(m−1) rises with energy
  assert.ok(M.meanFem(10) < M.meanFem(100) && M.meanFem(100) < M.meanFem(1000) && Math.abs(M.meanFem(100) - (1 - 100 ** -0.17)) < 1e-12);
});
test('thermo-acoustics: a deposit across the middle rings the fundamental by RAP\'s B0 = 2αLW/(π c M), and only the odd modes', () => {
  // one slice at the middle holding the share W; the thermal strain's mean is αW/(cM), which is the
  // deposit's mean here, so B0/L = (2/π)·mean
  const q = new Float64Array(M.NZ), i = M.NZ / 2, W = 0.7;
  q[i] = W * M.NZ; q[i - 1] = 0; // ζ = (i + ½)/NZ, just past the middle
  const k = M.kicksOf(q, SL), z = (i + 0.5) / M.NZ;
  for (let n = 1; n <= 6; n++) {
    const want = ((2 * W) / (n * Math.PI)) * Math.sin(n * Math.PI * z);
    assert.ok(Math.abs(k.a[n - 1] - want) < 1e-12, `mode ${n}: ${k.a[n - 1]} vs ${want}`);
  }
  assert.ok(Math.abs(k.a[0] / ((2 * W) / Math.PI) - 1) < 1e-4, 'B0');
  assert.ok(Math.abs(k.a[1]) < 0.02 * k.a[0], 'the second mode hardly rung');
});
test('the bar\'s wave equation, solved by finite differences: the end moves as the model\'s modes say', () => {
  // u_tt = (u_z − ε)_z on [0, 1], free ends (u_z = ε there), from rest: c = L = 1, a period of 2
  const r = M.meanShower(50, 25.8), N = 512, dx = 1 / N, dt = 0.5 * dx;
  const eps = Float64Array.from({ length: N }, (_, j) => r.q[Math.floor(((j + 0.5) / N) * M.NZ)]);
  let u = new Float64Array(N + 1), v = new Float64Array(N + 1);
  const steps = Math.round(2 / dt), end = [];
  const acc = new Float64Array(N + 1);
  const accel = () => { // stress σ = u_z − ε on the cell faces, zero at the free ends
    for (let j = 0; j <= N; j++) {
      const sl = j > 0 ? (u[j] - u[j - 1]) / dx - eps[j - 1] : 0, sr = j < N ? (u[j + 1] - u[j]) / dx - eps[j] : 0;
      acc[j] = (sr - sl) / (j === 0 || j === N ? dx / 2 : dx);
    }
  };
  accel();
  for (let s = 0; s < steps; s++) { // leapfrog
    for (let j = 0; j <= N; j++) v[j] += 0.5 * dt * acc[j];
    for (let j = 0; j <= N; j++) u[j] += dt * v[j];
    accel();
    for (let j = 0; j <= N; j++) v[j] += 0.5 * dt * acc[j];
    end.push(u[N] - u[0]); // the crystal's length change: the odd modes
  }
  const k = M.kicksOf(r.q, SL);
  for (const n of [1, 3, 5]) {
    let c = 0; end.forEach((y, s) => { c += y * Math.cos(n * Math.PI * (s + 1) * dt) * dt; }); // over one period of 2
    const want = -2 * k.a[n - 1]; // u(1) − u(0) = Σ a_n ((−1)^n − 1) cos(nπt) + static
    assert.ok(Math.abs(c - want) < 0.01 * Math.abs(k.a[0]) + 0.01 * Math.abs(want), `mode ${n}: ${c.toExponential(4)} vs ${want.toExponential(4)}`);
  }
});
test('bending: free ends, and modes orthonormal with their sections\' turning, ∫(y² + θ²/12 s²) = 1', () => {
  for (const s of [2.05, 4, SL, 40]) {
    const count = M.flexCount(s), th = [], ys = [], N = 4000;
    for (let m = 0; m < count; m++) {
      const y = (z) => M.flexShape(m, s, z), c = (z) => M.flexCurvature(m, s, z), h = 1e-4;
      // θ from its derivative, θ', starting where a free end has it: θ = y' (no shear there)
      const slope = (z, d) => (-3 * y(z) + 4 * y(z + d) - y(z + 2 * d)) / (2 * d);
      const t = new Float64Array(N + 1); t[0] = slope(0, h);
      for (let i = 0; i < N; i++) t[i + 1] = t[i] + (c(i / N) + 4 * c((i + 0.5) / N) + c((i + 1) / N)) / (6 * N);
      const big = Math.max(...t.map(Math.abs)), kbig = Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(c(i / 200))));
      assert.ok(Math.abs(c(0)) < 1e-6 * kbig && Math.abs(c(1)) < 1e-6 * kbig, `L/w ${s}, bending ${m + 1}: a moment at an end`);
      assert.ok(Math.abs(t[N] - slope(1, -h)) < 1e-3 * big, `L/w ${s}, bending ${m + 1}: shear at the back`);
      assert.ok(y(0) > 0, 'positive at the front');
      th.push(t); ys.push(Float64Array.from({ length: N + 1 }, (_, i) => y(i / N)));
      for (let n = 0; n <= m; n++) {
        let I = 0; for (let i = 0; i <= N; i++) I += ((i === 0 || i === N ? 0.5 : 1) / N) * (ys[m][i] * ys[n][i] + (th[m][i] * th[n][i]) / (12 * s * s));
        assert.ok(Math.abs(I - (m === n ? 1 : 0)) < 3e-3, `L/w ${s}: bending ${m + 1} on ${n + 1}: ${I}`);
      }
    }
  }
});
test('bending: the heat\'s standing bend, integrated twice here, projects onto the modes as the model kicks them', () => {
  for (const s of [SL, 2.05]) {
    const r = M.meanShower(20, 25.8), k = M.kicksOf(r.q, s), N = M.NZ;
    // the crystal at rest has θ' = y'' = −12 x̄ (L/w) q per unit x̄ and no shear: integrate twice
    const c = Array.from({ length: N }, (_, i) => -12 * s * r.q[i]), t = new Float64Array(N), y = new Float64Array(N);
    let s1 = 0; for (let i = 0; i < N; i++) { s1 += c[i] / N; t[i] = s1 - c[i] / (2 * N); }
    let s0 = 0; for (let i = 0; i < N; i++) { s0 += t[i] / N; y[i] = s0 - t[i] / (2 * N); }
    for (let m = 0; m < Math.min(5, M.flexCount(s)); m++) {
      // on each mode with its inertia; the modes are blind to the rigid motions left in y and θ
      const h = 1e-4; let th = (-3 * M.flexShape(m, s, 0) + 4 * M.flexShape(m, s, h) - M.flexShape(m, s, 2 * h)) / (2 * h), b = 0;
      for (let i = 0; i < N; i++) {
        const cm = M.flexCurvature(m, s, (i + 0.5) / N) / N;
        b -= (y[i] * M.flexShape(m, s, (i + 0.5) / N) + (t[i] * (th + cm / 2)) / (12 * s * s)) / N; th += cm;
      }
      assert.ok(Math.abs(b - k.b[m]) < 3e-3 * Math.abs(k.b[0]) + 0.01 * Math.abs(b), `L/w ${s.toFixed(2)}, bending ${m + 1}: ${b.toExponential(4)} vs ${k.b[m].toExponential(4)}`);
    }
  }
});
test('bending frequencies: a crystal solved in full 3-D elasticity, the published correction for a bar\'s thickness, and a thin beam\'s limit', () => {
  // over the first stretching mode's: a square bar L/w long, ν = 0.3, by Rayleigh–Ritz on products of
  // Legendre polynomials in x, y and z (no beam theory in it; the bases converged to a cent)
  const solid = { 10.474: [0.190, 0.498, 0.915, 1.404, 1.942], 4.127: [0.424, 0.952, 1.540], 3.224: [0.5043, 1.0578, 1.6403], 2.5: [0.589, 1.123], 2.091: [0.648, 1.117], 1.93: [0.6736, 1.0964], 1.591: [0.733] };
  for (const [s, f] of Object.entries(solid)) f.forEach((want, m) => {
    const got = M.flexRatio(m, +s);
    assert.ok(Math.abs(cents(got, want)) < 17, `L/w ${s}, bending ${m + 1}: ${got.toFixed(4)} vs ${want} in 3-D (${cents(got, want).toFixed(0)} ¢)`);
  });
  // Pickett's correction to the first mode, as NPL Report MAT 77 and ASTM E1876 print it: f = f_thin/√T
  const nu = 0.3, thin = 4.730040744862704 ** 2 / (Math.PI * Math.sqrt(12));
  for (const s of [SL, 6, 3, 2, 1.6]) {
    const t2 = 1 / (s * s), T = 1 + 6.585 * (1 + 0.0752 * nu + 0.8109 * nu * nu) * t2 - 0.868 * t2 * t2
      - (8.34 * (1 + 0.2023 * nu + 2.173 * nu * nu) * t2 * t2) / (1 + 6.338 * (1 + 0.1408 * nu + 1.536 * nu * nu) * t2);
    const love = Math.sqrt(1 + (nu * Math.PI) ** 2 / (6 * s * s)), want = ((thin / s) * love) / Math.sqrt(T);
    assert.ok(Math.abs(cents(M.flexRatio(0, s), want)) < 8, `L/w ${s}: ${M.flexRatio(0, s).toFixed(4)} vs ${want.toFixed(4)}`);
  }
  // a thin one is Euler and Bernoulli's: cos βL cosh βL = 1
  for (let m = 0; m < M.MAX_FLEX; m++) {
    let a = (m + 1) * Math.PI, b = (m + 2) * Math.PI; const f = (x) => Math.cos(x) - 1 / Math.cosh(x);
    a = (m + 1.25) * Math.PI; b = (m + 1.75) * Math.PI;
    for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (f(a) * f(c) > 0) a = c; else b = c; }
    assert.ok(Math.abs(cents(M.flexRatio(m, 5000), (a * a) / (Math.PI * Math.sqrt(12) * 5000))) < 0.2, `thin, bending ${m + 1}`);
  }
  // and the modes stop where the theory does
  assert.equal(M.flexCount(SL), 8); assert.equal(M.flexCount(1.5), 1); assert.equal(M.flexCount(1.2), 0);
  // the presets' names: a fifth and an octave below the note
  const bends = (name) => { const p = P(PRESETS.find((x) => x.name.startsWith(name)).p); return cents(M.flexRatio(0, M.slenderness(p.depth, p.width)), 1); };
  assert.ok(Math.abs(bends('Stubby bar') + 702) < 10 && Math.abs(bends('Woody knock') + 702) < 10 && Math.abs(bends('Sub-octave') + 1200) < 10);
});
test('Love\'s rod: lateral inertia flattens the n-th stretching mode to n√((1+g)/(1+g n²)), g = (νπ r_p/L)²', () => {
  for (const s of [SL, 4, 40]) {
    const g = (0.3 * Math.PI) ** 2 / (6 * s * s);
    for (const n of [1, 2, 5, 8]) assert.ok(Math.abs(M.longRatio(n, s) - n * Math.sqrt((1 + g) / (1 + g * n * n))) < 1e-12);
  }
  assert.ok(Math.abs(M.longRatio(10, 1000) / 10 - 1) < 1e-5, 'a slender rod is harmonic');
  // CMS's crystal: 23 cm of PbWO4 (25.8 X0 of 0.89 cm) by 2.2 cm (1.12 R_M of 1.96 cm)
  assert.ok(Math.abs(SL - (25.8 * 0.8904) / (1.12 * 1.959)) < 0.01, `L/w ${SL}`);
});

console.log('engine');
test('tuning: every key\'s first stretching mode is its note (accelerometer)', () => {
  let worst = 0, wk = 0;
  for (let key = 21; key <= 108; key += 1) {
    const sec = Math.max(0.45, 40 / keyFreq(key)); // forty periods at least, to tell it from its neighbours
    const [L, R] = note(key, P({ sensor: 'accel' }), sec, 0.8);
    const a = 0.05 * FS, b = sec * FS, x = L.map((v, i) => v + R[i]);
    const f = peak(x, keyFreq(key), a, b, 0.004);
    if (Math.abs(cents(f, keyFreq(key))) > Math.abs(worst)) worst = cents(f, keyFreq(key)), wk = key;
  }
  assert.ok(Math.abs(worst) < 1, `worst ${worst.toFixed(2)} ¢ at key ${wk}`);
});
test('overtones: the second and third stretching modes where Love\'s rod puts them', () => {
  const [L] = note(48, P({ sensor: 'accel', energy: 2 }), 1.5);
  for (const n of [2, 3]) {
    const want = keyFreq(48) * M.longRatio(n, SL), f = peak(L, want, 0.1 * FS, 1.5 * FS, 0.004);
    assert.ok(Math.abs(cents(f, want)) < 1, `mode ${n}: ${f.toFixed(2)} vs ${want.toFixed(2)}`);
  }
});
test('ring time: a held key rings for its Q, T60 = Q ln 1000/(π f); let go, the damper\'s Q', () => {
  const key = 57, f = keyFreq(key), Q = 800, Qd = 30;
  const [L] = note(key, P({ sensor: 'accel', q: Q, damper: Qd }), 4, 0.8);
  const a1 = tone(L, f, 0.2 * FS, 0.7 * FS), a2 = tone(L, f, 2.2 * FS, 2.7 * FS);
  const T60 = (2 * Math.log(1000)) / Math.log(a1 / a2), want = (Q * Math.log(1000)) / (Math.PI * f);
  assert.ok(Math.abs(T60 / want - 1) < 0.03, `held: ${T60.toFixed(2)} s vs ${want.toFixed(2)} s`);
  const [L2] = note(key, P({ sensor: 'accel', q: Q, damper: Qd }), 1.2, 0.8, [[0.3, (e) => e.noteOff(key)]]);
  const b1 = tone(L2, f, 0.35 * FS, 0.45 * FS), b2 = tone(L2, f, 0.45 * FS, 0.55 * FS);
  const sig = Math.log(b1 / b2) / 0.1, wantSig = (Math.PI * f) / Q + (Math.PI * f) / Qd;
  assert.ok(Math.abs(sig / wantSig - 1) < 0.05, `released: σ ${sig.toFixed(2)} vs ${wantSig.toFixed(2)}`);
  const [L3] = note(key, P({ sensor: 'accel', q: Q, damper: Qd }), 1.2, 0.8, [[0.05, (e) => e.setSustain(true)], [0.3, (e) => e.noteOff(key)]]);
  assert.ok(tone(L3, f, 0.8 * FS, 1.2 * FS) > 50 * tone(L2, f, 0.8 * FS, 1.0 * FS + 1), 'the pedal keeps the dampers off');
});
test('engine against model: the harmonics\' levels are the model\'s kicks times the sensor', () => {
  const SEED = 0x5eed1e55; // the engine's own (showers-engine.cpp): its first shower
  for (const [energy, sensor] of [[2, 'piezo'], [50, 'piezo'], [3000, 'accel']]) {
    const p = P({ energy, sensor }), vel = 0.8;
    const [L, R] = note(60, p, 1.2, vel);
    const x = L.map((v, i) => v + R[i]), modes = M.modes(60, p), k = M.shower('electron', vel * energy, p.depth, { seed: SEED, slender: SL }).kicks;
    const lv = (n) => Math.abs(modes[n - 1].hear * k.a[n - 1]);
    for (const n of [2, 3, 4]) {
      if (lv(n) < 0.01 * lv(1)) continue;
      const f1 = modes[0].f, fn = modes[n - 1].f, s1 = modes[0].sigma, sn = modes[n - 1].sigma;
      // over the window [0.2, 0.6] s each has decayed by its own rate: compare at the window's start
      const m1 = tone(x, f1, 0.2 * FS, 0.6 * FS) / Math.exp(-s1 * 0.2) / avgDecay(s1), mn = tone(x, fn, 0.2 * FS, 0.6 * FS) / Math.exp(-sn * 0.2) / avgDecay(sn);
      const got = db(mn / m1), want = db(lv(n) / lv(1));
      assert.ok(Math.abs(got - want) < 1, `${energy} GeV, ${sensor}, mode ${n}: ${got.toFixed(2)} dB vs ${want.toFixed(2)} dB`);
    }
  }
  function avgDecay(s) { // a Hann window's weighted mean of e^(−s t) over 0.4 s
    return simpson((t) => (0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 0.4)) * Math.exp(-s * t), 0, 0.4, 400) / 0.2;
  }
});
test('energy: higher energies shower deeper, so the even harmonics fall and the note darkens', () => {
  const cen = (E) => { const r = M.meanShower(E, 25.8); let a = 0, b = 0; r.q.forEach((v, i) => { a += v; b += v * (i + 0.5); }); return b / a / M.NZ; };
  assert.ok(cen(1) < cen(50) && cen(50) < cen(3000), `centroids ${cen(1).toFixed(3)}, ${cen(50).toFixed(3)}, ${cen(3000).toFixed(3)}`);
  const ratio = (energy) => {
    const [L] = note(60, P({ energy, sensor: 'accel' }), 0.8, 1);
    return tone(L, M.modes(60, P())[1].f, 0.05 * FS, 0.8 * FS) / tone(L, keyFreq(60), 0.05 * FS, 0.8 * FS);
  };
  assert.ok(ratio(3000) < 0.5 * ratio(2), `second harmonic over the first: ${ratio(2).toFixed(3)} at 2 GeV, ${ratio(3000).toFixed(3)} at 3 TeV`);
});
test('the same note, struck again: the default keeps its level within 1.5 dB and its second harmonic within 3 dB, two strikes in three', () => {
  const lv = [], h2 = [], e = new Engine(FS); e.setParams(P());
  for (let i = 0; i < 60; i++) {
    e.allNotesOff(); e.noteOn(60, 0.7);
    const n = 0.25 * FS, x = new Float32Array(n), l = new Float32Array(128), r = new Float32Array(128);
    for (let s = 0; s + 128 <= n; s += 128) { e.process(l, r, 128); x.set(l, s); }
    lv.push(db(rms(x))); h2.push(db(tone(x, M.modes(60, P())[1].f, 0, n) / tone(x, keyFreq(60), 0, n)));
  }
  const band = (v) => { const s = [...v].sort((a, b) => a - b); return [s[9], s[30], s[50]]; };
  const [a, m, b] = band(lv), [c, k, d] = band(h2);
  assert.ok(b - a < 1.5 && b - a > 0.05, `level ${a.toFixed(2)} … ${b.toFixed(2)} dB`);
  assert.ok(k - c < 3.5 && d - k < 3.5 && d - c > 1, `second harmonic ${c.toFixed(1)}, ${k.toFixed(1)}, ${d.toFixed(1)} dB`);
  void m;
});
test('TeV electrons: hollow. Of 40 strikes, the third harmonic stands at least 5 dB over the second in most', () => {
  const p = P(PRESETS.find((x) => x.name.startsWith('TeV electrons')).p), modes = M.modes(60, p);
  const over = Array.from({ length: 40 }, (_, i) => { const k = M.shower('electron', 0.7 * p.energy, p.depth, { seed: i ? -1 : 9, slender: SL }).kicks; return db(Math.abs((k.a[2] * modes[2].hear) / (k.a[1] * modes[1].hear))); }).sort((a, b) => a - b);
  assert.ok(over[10] > 5, `quartile ${over[10].toFixed(1)} dB, median ${over[20].toFixed(1)} dB`);
  const [L] = note(60, p, 0.6, 0.7), h = (n) => db(tone(L, modes[n - 1].f, 0, 0.3 * FS) / tone(L, modes[0].f, 0, 0.3 * FS));
  assert.ok(h(3) > h(2) && h(3) > -16, `rendered: h2 ${h(2).toFixed(1)}, h3 ${h(3).toFixed(1)} dB`);
});
test('impact point: on the axis the crystal does not bend; off it the bending modes ring, by the heat\'s centroid', () => {
  const key = 72, W = 3, fb = keyFreq(key) * M.flexRatio(0, M.slenderness(DEFAULTS.depth, W));
  const lvl = (offset) => { const [L] = note(key, P({ offset, width: W }), 0.6, 0.8); return tone(L, fb, 0.05 * FS, 0.6 * FS); };
  const z = lvl(0), a = lvl(0.1), b = lvl(0.2);
  assert.ok(z < 0.01 * a, `on the axis ${z.toExponential(2)}, off it ${a.toExponential(2)}`);
  const sa = M.share(0.1, W, 0), sb = M.share(0.2, W, 0), want = (sb.e * sb.xbar) / (sa.e * sa.xbar);
  assert.ok(Math.abs(b / a / want - 1) < 0.05, `bending ×${(b / a).toFixed(3)} vs ×${want.toFixed(3)}`);
});
test('neighbours: a shower wider than its crystal rings the keys either side by their shares', () => {
  const p = P({ width: 0.5, sensor: 'accel', offset: 0.2 }), key = 60;
  const [L, R] = render(p, 0.6, [[0, (e) => e.setSustain(true)], [0, (e) => e.noteOn(key, 0.8)]]);
  // each key's pan is equal-power, so l·L + r·R holds its crystal's whole amplitude
  const amp = (k) => { const [l, r] = keyPan(k); return tone(L.map((v, i) => v * l + R[i] * r), keyFreq(k), 0.03 * FS, 0.5 * FS); };
  for (const j of [-1, 1]) {
    const got = amp(key + j) / amp(key), want = M.share(0.2, 0.5, j).e / M.share(0.2, 0.5, 0).e;
    assert.ok(Math.abs(db(got / want)) < 0.5, `key ${j > 0 ? '+' : ''}${j}: ${db(got).toFixed(2)} dB vs ${db(want).toFixed(2)} dB`);
  }
  assert.ok(amp(key + 1) > amp(key - 1), 'the shower leans toward the key it lands nearer');
});
test('pile-up: a held key keeps ringing while particles land, pressure adds more, letting go stops it', () => {
  const key = 64, f = keyFreq(key), p = P({ pileup: 150, q: 300 });
  const [L] = note(key, p, 3, 0.8, [[2, (e) => e.noteOff(key)]]);
  const [Lq] = note(key, P({ q: 300 }), 3, 0.8, [[2, (e) => e.noteOff(key)]]);
  const late = tone(L, f, 1.5 * FS, 2 * FS), quiet = tone(Lq, f, 1.5 * FS, 2 * FS);
  assert.ok(late > 10 * quiet, `held with pile-up ${late.toExponential(2)} vs without ${quiet.toExponential(2)}`);
  assert.ok(rms(L, 2.6 * FS, 3 * FS) < 0.05 * rms(L, 1.5 * FS, 2 * FS), 'it stops when the key comes up');
  const [Lp] = note(key, P({ q: 300 }), 6.5, 0.8, [[0.1, (e) => e.handle({ type: 'pressure', value: 1, key })]]);
  // (the photons land at random: their level over ten half seconds, not one)
  const pressed = Math.sqrt(Array.from({ length: 10 }, (_, i) => tone(Lp, f, (1.5 + i / 2) * FS, (2 + i / 2) * FS) ** 2).reduce((a, b) => a + b) / 10);
  assert.ok(pressed > 10 * quiet, `key pressure adds pile-up: ${(pressed / quiet).toFixed(1)} times`);
});
test('pions: no two notes alike, and quieter than electrons, whose notes keep their level', () => {
  const lv = [];
  const [L] = render(P({ particle: 'pion', energy: 100 }), 6, Array.from({ length: 6 }, (_, i) => [i, (e) => e.noteOn(60, 0.8)]).flatMap((x, i) => [x, [i + 0.9, (e) => e.noteOff(60)]]));
  for (let i = 0; i < 6; i++) lv.push(rms(L, i * FS, (i + 0.3) * FS));
  const [Le] = render(P({ energy: 100 }), 2, [[0, (e) => e.noteOn(60, 0.8)], [0.9, (e) => e.noteOff(60)], [1, (e) => e.noteOn(60, 0.8)]]);
  const e1 = rms(Le, 0, 0.3 * FS), e2 = rms(Le, FS, 1.3 * FS);
  assert.ok(Math.abs(db(e2 / e1)) < 1.5 && e1 !== e2, `electrons: ${db(e2 / e1).toFixed(2)} dB apart`);
  assert.ok(db(Math.max(...lv) / Math.min(...lv)) > 2, `pions: ${lv.map((v) => db(v / e1).toFixed(1)).join(', ')} dB`);
  assert.ok(lv.reduce((a, b) => a + b) / lv.length < e1, 'quieter on average');
});
test('sensors: a piezo in the middle misses the even harmonics; the accelerometer misses the bending', () => {
  const key = 55, f2 = M.modes(key, P())[1].f;
  const [L] = note(key, P({ piezo: 0.5, energy: 2 }), 0.6), [Lb] = note(key, P({ piezo: 0.3, energy: 2 }), 0.6);
  assert.ok(tone(L, f2, 0.05 * FS, 0.6 * FS) < 1e-3 * tone(Lb, f2, 0.05 * FS, 0.6 * FS), 'second harmonic at the middle');
  const fb = keyFreq(key) * M.flexRatio(1, SL);
  const [La] = note(key, P({ sensor: 'accel', offset: 0.3 }), 0.6), [Lp] = note(key, P({ offset: 0.3 }), 0.6);
  assert.ok(tone(La, fb, 0.05 * FS, 0.6 * FS) < 1e-3 * tone(Lp, fb, 0.05 * FS, 0.6 * FS), 'no bending on the accelerometer');
});
test('level: a forte note peaks between 0.05 and 0.6; chords and every preset stay finite; silence after release, or dying at the damper\'s Q', () => {
  const [L] = note(60, P(), 1, 1);
  const pk = Math.max(...L.map(Math.abs));
  assert.ok(pk > 0.05 && pk < 0.6, `peak ${pk.toFixed(3)}`);
  for (const [i, pr] of PRESETS.entries()) {
    const p = { ...DEFAULTS, ...pr.p };
    const [A, B, e] = render(p, 2.5, [36, 48, 60, 67, 76, 88, 100].flatMap((k) => [[0, (x) => x.noteOn(k, 1)], [1, (x) => x.noteOff(k)]]));
    for (const v of A) assert.ok(Number.isFinite(v) && Math.abs(v) < 4, `preset ${i} (${pr.name}): ${v}`);
    // the lowest key's note rings longest, and the damper takes it down as e^(−πft/Q)
    const left = rms(A, 0.7 * FS, FS) * Math.exp((-Math.PI * keyFreq(36) * 1.2) / p.damper);
    assert.ok(rms(A, 2.2 * FS, 2.5 * FS) < Math.max(3e-3, left), `preset ${i} (${pr.name}) after release: ${rms(A, 2.2 * FS, 2.5 * FS)}, where the damper leaves ${left}`);
    assert.ok(e.voiceCount() <= 32, `voices ${e.voiceCount()}`);
    void B;
  }
});
test('voices: finished crystals are dropped, and fast playing never runs past the voice limit', () => {
  const [, , e] = note(60, P(), 3, 0.8, [[0.2, (x) => x.noteOff(60)]]);
  assert.equal(e.voiceCount(), 0);
  const ev = [];
  for (let i = 0; i < 80; i++) ev.push([i * 0.01, (x) => x.noteOn(21 + i, 1)]);
  const [A, , e2] = render(P({ width: 0.5 }), 1.2, ev);
  assert.ok(e2.voiceCount() <= 64 && A.every(Number.isFinite));
});
test('Slide: a note\'s slide before its strike is where its particle lands off the axis, sample for sample as the Impact point knob there; its neighbours share it as they would', () => {
  const run = (o, slides = []) => {
    const e = new Engine(FS); e.setParams(P(o));
    for (const [key, value] of slides) e.handle({ type: 'slide', key, value });
    e.noteOn(60, 0.8);
    const n = FS, L = new Float32Array(n), R = new Float32Array(n), b = new Float32Array(128), c = new Float32Array(128);
    for (let s = 0; s < n; s += 128) { e.process(b, c, 128); L.set(b.subarray(0, Math.min(128, n - s)), s); R.set(c.subarray(0, Math.min(128, n - s)), s); }
    return { L, R };
  };
  assert.deepEqual(run({}, [[60, 0.4]]), run({ offset: 0.4 }), 'slid to 0.4 as the knob at 0.4');
  assert.notDeepEqual(run({}, [[60, 0.4]]), run({}), 'and not as on the axis');
  assert.deepEqual(run({}, [[61, 0.4]]), run({}), 'another key\'s slide');
});
test('Quality: Medium and Low let 20 and 12 crystals ring at once (High 32); a single note sounds the same at every quality', () => {
  const ev = Array.from({ length: 40 }, (_, i) => [0.02 * i, (x) => { x.noteOn(30 + 2 * i, 0.8); x.noteOff(30 + 2 * i); }]); // the pedal holds them
  const one = (q) => render(P(), 0.5, [[0, (x) => { x.setQuality(q); x.noteOn(60, 0.8); }]])[0];
  const high = one('high');
  for (const [q, cap] of [['high', 32], ['medium', 20], ['low', 12]]) {
    const [A, , e] = render(P(), 1.2, [[0, (x) => { x.setQuality(q); x.setSustain(true); }], ...ev]);
    assert.ok(e.voiceCount() <= cap && e.voiceCount() >= cap - 2, `${q}: ${e.voiceCount()} voices`);
    assert.ok(A.every(Number.isFinite), `${q}: not finite`);
    assert.ok(one(q).every((v, i) => v === high[i]), `${q}: a single note differs from High's`);
  }
});
test('CPU: ten held voices with pile-up render well faster than real time', () => {
  const t0 = performance.now();
  render(P({ pileup: 200 }), 5, Array.from({ length: 10 }, (_, i) => [0, (e) => e.noteOn(40 + 4 * i, 0.8)]));
  const dt = (performance.now() - t0) / 1000;
  assert.ok(dt < 1.5, `${dt.toFixed(2)} s for 5 s of audio`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall ok');
process.exit(failures ? 1 : 0);
