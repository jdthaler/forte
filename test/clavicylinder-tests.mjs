// Clavicylinder checks. Run: node test/clavicylinder-tests.mjs
//
// First the bars' physics against independent results (the free–free beam's eigenvalues and
// shapes, Euler–Bernoulli's length for a note, the rubbed point's motion, linear stability of
// the friction), then the engine against the model and against what Chladni wrote of his
// instrument. Both are the C++ (native/instruments/clavicylinder), built as WebAssembly: the
// model's functions through clavicylinder-wasm.js.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, GROUPS, PRESETS } from '../clavicylinder/src/clavicylinder-instrument.js';
import { wasmModel } from '../clavicylinder/src/clavicylinder-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq } from '../shared/dsp.js';

const ClavicylinderEngine = await loadEngine(INSTRUMENT);
const M = await wasmModel();
const [KEY_LO, KEY_HI] = INSTRUMENT.compass.keys; // C2–F6, Chladni's compass

const FS = 48000, PI = Math.PI, E_IRON = 200e9, RHO = 7700;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const cents = (a, b) => 1200 * Math.log2(a / b);
const near = (x, y, tol, what) => assert.ok(Math.abs(x - y) <= tol, `${what}: ${x} vs ${y}`);

// Run the engine through events ([t, 'on', key, vel] | [t, 'off', key] | [t, 'params', P] |
// [t, 'pressure', value, key]), in 128-sample blocks; hook(e, sample) after every block.
function run(params, events, sec, { hook, quality } = {}) {
  const e = new ClavicylinderEngine(FS);
  if (quality) e.setQuality(quality);
  e.setParams(params);
  const n = Math.round(sec * FS), L = new Float32Array(n), R = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = events.map(([t, type, a, b]) => ({ s: Math.round(t * FS), type, a, b })).sort((x, y) => x.s - y.s);
  let j = 0;
  for (let s = 0; s < n; s += bl) {
    while (j < ev.length && ev[j].s <= s) {
      const { type, a, b } = ev[j++];
      if (type === 'on') e.noteOn(a, b); else if (type === 'off') e.noteOff(a); else if (type === 'params') e.setParams(a); else e.handle({ type: 'pressure', value: a, key: b });
    }
    e.process(bL, bR, bl);
    L.set(bL.subarray(0, Math.min(bl, n - s)), s); R.set(bR.subarray(0, Math.min(bl, n - s)), s);
    hook?.(e, s);
  }
  return { L, R, e };
}
const hold = (key, vel, sec, params = P(), opts) => run(params, [[0, 'on', key, vel]], sec, opts);
// Amplitude of frequency f in x[a, b) (Hann-windowed Goertzel).
function tone(x, f, a, b) {
  a = Math.round(a); b = Math.round(b); const w = (2 * PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
// Frequency of the strongest line within ±30 ¢ of f0 in [a, b): Goertzel scan, parabolic peak.
function peakFreq(x, a, b, f0) {
  const c = []; for (let k = -60; k <= 60; k++) c.push(Math.log(tone(x, f0 * 2 ** (k / 2400), a, b) + 1e-30));
  let i = 1; for (let k = 1; k < c.length - 1; k++) if (c[k] > c[i]) i = k;
  const d = (0.5 * (c[i - 1] - c[i + 1])) / (c[i - 1] - 2 * c[i] + c[i + 1]);
  return f0 * 2 ** ((i - 60 + d) / 2400);
}
const rms = (x, a, b) => { let s = 0; for (let i = Math.round(a); i < Math.round(b); i++) s += x[i] * x[i]; return Math.sqrt(s / (Math.round(b) - Math.round(a))); };
const peak = (L, R) => { let p = 0; for (let i = 0; i < L.length; i++) p = Math.max(p, Math.abs(L[i]), Math.abs(R[i])); return p; };
const dB = (r) => 20 * Math.log10(r);
// Seconds to come within 6 dB of the held level (peak envelope in 10 ms windows).
function onset(L, R) {
  const W = 480, env = [];
  for (let i = 0; i + W <= L.length; i += W) { let p = 0; for (let j = i; j < i + W; j++) p = Math.max(p, Math.abs(L[j]), Math.abs(R[j])); env.push(p); }
  const full = Math.max(...env.slice(-30));
  return (env.findIndex((p) => p > 0.5 * full) * W) / FS;
}
// The force at which a key starts to speak, from linear stability (as the page's info): the
// friction's fall at the glass's speed, μ′(V), feeds the lowest mode a negative damping
// N|μ′|c₁²/(2m) against its loss σ₁.
function threshold(key, params) {
  const b = M.bar(key, params), f = M.friction(params.wet, params.grip, b.L), V = 2 * PI * M.CYL_R * params.speed, x = V / f.v0, m1 = b.modes[0];
  const slope = (2 * f.dmu * x) / (f.v0 * (1 + x * x) ** 2) - f.beta;
  return { N: (2 * m1.sigma * b.m) / (slope * m1.c * m1.c), b };
}

console.log('physics');
test('free–free beam: βL solves cos βL cosh βL = 1, and the modes run 1 : 2.756 : 5.404 : 8.933 (Rayleigh)', () => {
  for (const b of M.BETA_L) assert.ok(Math.abs(Math.cos(b) * Math.cosh(b) - 1) < 1e-4 * Math.cosh(b), `${b}`);
  [1, 2.7565, 5.4039, 8.9330].forEach((r, n) => near((M.BETA_L[n] / M.BETA_L[0]) ** 2, r, 2e-3, `mode ${n + 1}`));
});
test('mode shapes are orthonormal on [0, 1], with the free end at ±2 and the slope their derivative', () => {
  const N = 4000;
  for (let m = 0; m < 4; m++) {
    for (let n = 0; n < 4; n++) {
      let s = 0;
      for (let i = 0; i < N; i++) { const x = (i + 0.5) / N; s += M.modeShape(m, x) * M.modeShape(n, x); }
      near(s / N, m === n ? 1 : 0, 1e-3, `<${m}|${n}>`);
    }
    near(Math.abs(M.modeShape(m, 1)), 2, 1e-6, `mode ${m + 1} at the end`);
    const h = 1e-5, x = 0.37;
    near(M.modeSlope(m, x), (M.modeShape(m, x + h) - M.modeShape(m, x - h)) / (2 * h), 1e-4 * M.BETA_L[m] ** 2, `mode ${m + 1} slope`);
  }
});
test('the cords sit on the lowest mode\'s nodes, 22.4 % from each end', () => {
  near(M.NODE, 0.22416, 1e-5, 'node');
  assert.ok(Math.abs(M.modeShape(0, M.NODE)) < 1e-5 && Math.abs(M.modeShape(0, 1 - M.NODE)) < 1e-5);
});
test('Euler–Bernoulli: each bar\'s length puts its lowest mode on the note (f = (βL)²/2πL² · h√(E/12ρ)); middle C is about 21 cm of 2.3 mm iron', () => {
  for (const key of [36, 48, 60, 72, 84, 89]) {
    const b = M.bar(key, P()), f = (M.BETA_L[0] ** 2 / (2 * PI * b.L * b.L)) * b.h * Math.sqrt(E_IRON / (12 * RHO));
    near(cents(f, b.fbar), 0, 0.01, `key ${key}: the free bar`);
    near(b.m, RHO * M.WIDTH * b.h * b.L, 1e-9, `key ${key}: mass`);
    assert.ok(Math.abs(cents(b.fbar, keyFreq(key))) < 20, `key ${key}: filed within 20 ¢ of its note (${cents(b.fbar, keyFreq(key)).toFixed(1)} ¢)`);
  }
  const c4 = M.bar(60, P());
  assert.ok(c4.L > 0.19 && c4.L < 0.23, `C4: ${(c4.L * 100).toFixed(1)} cm`);
  const thick = M.bar(60, P({ thick: 4 }));
  near(thick.L / c4.L, Math.sqrt((4 / 2.3) * (c4.fbar / thick.fbar)), 1e-5, 'L ∝ √(h/f)');
});
test('the rubbed point: a post at ⅜ of the length from the back below E4, the bent end above; the friction drives mode 1 along its own motion', () => {
  for (const key of [36, 60, 63]) { const b = M.bar(key, P()); assert.ok(b.post && Math.abs(b.xc - 5 / 8) < 1e-12, `key ${key}`); }
  for (const key of [64, 72, 89]) { const b = M.bar(key, P()); assert.ok(!b.post && b.xc === 1, `key ${key}`); }
  for (const key of [48, 72]) {
    const b = M.bar(key, P()), m1 = b.modes[0];
    near(Math.hypot(b.tx, b.ty), 1, 1e-12, 'unit direction');
    // mode 1's motion at the rubbed point: (−arm/L·φ′, φ), all along the friction (the lever's
    // own resonance, far above, takes off a little)
    const hx = (-b.arm / b.L) * M.modeSlope(0, b.xc), hy = M.modeShape(0, b.xc);
    near(m1.c, Math.hypot(hx, hy), 1e-3 * Math.hypot(hx, hy), `key ${key}: c₁`);
    near(m1.cn, 0, 1e-3, `key ${key}: none across`);
    near(b.meff, b.m / (hx * hx + hy * hy), 1e-9 * b.meff, `key ${key}: the rubbed point's mass`);
  }
  assert.equal(M.bar(72, P({ build: 1 })).post, true, 'posts all the way up');
  assert.equal(M.bar(48, P({ build: 2 })).post, false, 'bent ends all the way down');
});
test('regulation: each key presses as hard as its bar needs, its rubbed mass × note^0.7 over middle C\'s', () => {
  for (const key of [36, 48, 72, 84]) {
    const want = (M.rubbedMass(key, 0, M.H0) / M.rubbedMass(60, 0, M.H0)) * (keyFreq(key) / keyFreq(60)) ** 0.7;
    near(M.bar(key, P()).reg, want, 1e-9 * want, `key ${key}`);
  }
  near(M.bar(60, P()).reg, 1, 1e-12, 'middle C');
});
test('loss: σₙ = π fₙ η from the ring time at middle C, plus the cords\' dashpots where they hold the bar', () => {
  const b = M.bar(60, P()), eta = 6.9078 / DEFAULTS.t60 / (PI * keyFreq(60));
  for (const m of b.modes) assert.ok(m.sigma >= PI * m.f * eta * 0.999, `${m.f.toFixed(0)} Hz`);
  near(b.modes[0].sigma, PI * b.modes[0].f * eta, 1e-4 * b.modes[0].sigma, 'on the nodes the cords do not damp mode 1');
  const off = M.bar(60, P({ cords: -0.05 }));
  assert.ok(off.modes[0].sigma > 1.5 * b.modes[0].sigma, 'off the nodes they do');
  const free2 = M.bar(60, P({ cords: -0.092 }));
  assert.ok(free2.modes[1].sigma < 1.2 * PI * free2.modes[1].f * eta, 'on mode 2\'s nodes, mode 2 rings free');
});
// A finite-element beam (cubic Hermite elements) with the two cords and the strut as real dashpots:
// each mode's complex frequency λ from (λ²M + λC + K)w = 0, by Newton's method on the smallest
// residual (inverse iteration), started from the mode undamped. The strut goes from the bent-up end to
// the back cord, turned off the straight line between them by the small angle at which the lowest mode
// (Rayleigh's shape) neither pulls nor pushes it, as a builder who tries it for the note would set it.
function beamWithStrut(b, { cord, strut, loss }, count) {
  const NE = 32, n = 2 * (NE + 1), le = b.L / NE, EI = (E_IRON * M.WIDTH * b.h ** 3) / 12, rA = RHO * M.WIDTH * b.h;
  const zeros = () => Array.from({ length: n }, () => new Float64Array(n)), K = zeros(), MM = zeros(), C = zeros();
  const ke = [[12, 6 * le, -12, 6 * le], [6 * le, 4 * le * le, -6 * le, 2 * le * le], [-12, -6 * le, 12, -6 * le], [6 * le, 2 * le * le, -6 * le, 4 * le * le]];
  const me = [[156, 22 * le, 54, -13 * le], [22 * le, 4 * le * le, 13 * le, -3 * le * le], [54, 13 * le, 156, -22 * le], [-13 * le, -3 * le * le, -22 * le, 4 * le * le]];
  for (let e = 0; e < NE; e++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { K[2 * e + i][2 * e + j] += (EI / le ** 3) * ke[i][j]; MM[2 * e + i][2 * e + j] += ((rA * le) / 420) * me[i][j]; }
  const at = (x) => { // the beam's height at x (a share of its length), from the nodes'
    const v = new Float64Array(n), e = Math.min(NE - 1, Math.floor(x * NE)), z = x * NE - e;
    v[2 * e] = 1 - 3 * z * z + 2 * z ** 3; v[2 * e + 1] = le * (z - 2 * z * z + z ** 3); v[2 * e + 2] = 3 * z * z - 2 * z ** 3; v[2 * e + 3] = le * (z ** 3 - z * z); return v;
  };
  const dashpot = (v, c) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) C[i][j] += c * v[i] * v[j]; };
  const front = at(b.xs), back = at(1 - b.xs), up = M.ARM * b.L;
  dashpot(front, cord); dashpot(back, cord);
  const B1 = M.BETA_L[0], w1 = (x) => Math.cosh(B1 * x) + Math.cos(B1 * x) - ((Math.cosh(B1) - Math.cos(B1)) / (Math.sinh(B1) - Math.sin(B1))) * (Math.sinh(B1 * x) + Math.sin(B1 * x));
  // the bent-up end moves from the cord by (−lean, rise): up, and back by its height × the slope
  const rise = w1(1) - w1(1 - b.xs), lean = (up / b.L) * ((w1(1) - w1(1 - 1e-6)) / 1e-6), dir = Math.atan2(lean, rise);
  const s = at(1).map((x, i) => (x - back[i]) * Math.sin(dir)); s[n - 1] -= up * Math.cos(dir);
  dashpot(s, strut);
  const out = [];
  for (let m = 0; m < count; m++) {
    let lr = 0, li = 2 * PI * (M.BETA_L[m] ** 2 / (2 * PI * b.L * b.L)) * b.h * Math.sqrt(E_IRON / (12 * RHO));
    let vr = at(0.03).map((x, i) => x + (i % 7 === m % 7 ? 0.1 : 0)), vi = new Float64Array(n);
    for (let it = 0; it < 40; it++) {
      // solve (λ²M + λC + K) w = (2λM + C) v; then λ ← λ − (v·v)/(v·w), v ← w/|w|
      const l2r = lr * lr - li * li, l2i = 2 * lr * li, Ar = zeros(), Ai = zeros(), br = new Float64Array(n), bi = new Float64Array(n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        Ar[i][j] = l2r * MM[i][j] + lr * C[i][j] + K[i][j]; Ai[i][j] = l2i * MM[i][j] + li * C[i][j];
        const dr = 2 * lr * MM[i][j] + C[i][j], di = 2 * li * MM[i][j]; br[i] += dr * vr[j] - di * vi[j]; bi[i] += dr * vi[j] + di * vr[j];
      }
      for (let c = 0; c < n; c++) { // Gaussian elimination, complex, with pivoting
        let p = c; for (let r = c + 1; r < n; r++) if (Math.hypot(Ar[r][c], Ai[r][c]) > Math.hypot(Ar[p][c], Ai[p][c])) p = r;
        [Ar[c], Ar[p]] = [Ar[p], Ar[c]]; [Ai[c], Ai[p]] = [Ai[p], Ai[c]]; [br[c], br[p]] = [br[p], br[c]]; [bi[c], bi[p]] = [bi[p], bi[c]];
        const d = Ar[c][c] ** 2 + Ai[c][c] ** 2;
        for (let r = c + 1; r < n; r++) {
          const fr = (Ar[r][c] * Ar[c][c] + Ai[r][c] * Ai[c][c]) / d, fi = (Ai[r][c] * Ar[c][c] - Ar[r][c] * Ai[c][c]) / d;
          if (fr || fi) { for (let j = c; j < n; j++) { Ar[r][j] -= fr * Ar[c][j] - fi * Ai[c][j]; Ai[r][j] -= fr * Ai[c][j] + fi * Ar[c][j]; } br[r] -= fr * br[c] - fi * bi[c]; bi[r] -= fr * bi[c] + fi * br[c]; }
        }
      }
      const wr = new Float64Array(n), wi = new Float64Array(n);
      for (let i = n - 1; i >= 0; i--) { let r = br[i], q = bi[i]; for (let j = i + 1; j < n; j++) { r -= Ar[i][j] * wr[j] - Ai[i][j] * wi[j]; q -= Ar[i][j] * wi[j] + Ai[i][j] * wr[j]; } const d = Ar[i][i] ** 2 + Ai[i][i] ** 2; wr[i] = (r * Ar[i][i] + q * Ai[i][i]) / d; wi[i] = (q * Ar[i][i] - r * Ai[i][i]) / d; }
      let p = 0; for (let i = 0; i < n; i += 2) if (Math.hypot(wr[i], wi[i]) > Math.hypot(wr[p], wi[p])) p = i;
      const d = wr[p] ** 2 + wi[p] ** 2, dr = (vr[p] * wr[p] + vi[p] * wi[p]) / d, di = (vi[p] * wr[p] - vr[p] * wi[p]) / d; // v/w where w is largest: the step
      const step = Math.hypot(dr, di); if (it > 1) { lr -= dr; li -= di; }
      vr = wr.map((x, i) => (x * wr[p] + wi[i] * wi[p]) / d); vi = wi.map((x, i) => (x * wr[p] - wr[i] * wi[p]) / d);
      if (it > 3 && step < 1e-7 * Math.abs(li)) break;
    }
    out.push({ f: li / (2 * PI), sigma: -lr + loss * li / 2 });
  }
  out.turn = ((dir - Math.atan2(M.ARM, b.xs)) * 180) / PI;
  return out;
}
test('the strut from the bent-up end to the cord (Chladni, §67): “the tone not in the least changed, but the higher tone quite removed”, as a finite-element beam with real dashpots has it', () => {
  const eta = 6.9078 / DEFAULTS.t60 / (PI * keyFreq(60)), res = [];
  for (const key of [48, 64, 76]) {
    const b = M.bar(key, P()), fe = beamWithStrut(b, { cord: 5, strut: 8, loss: eta }, 5), bare = beamWithStrut(b, { cord: 5, strut: 0, loss: eta }, 5);
    assert.ok(Math.abs(fe.turn) < 3, `key ${key}: the strut lies ${fe.turn.toFixed(1)}° off the straight line`);
    near(cents(fe[0].f, bare[0].f), 0, 0.5, `key ${key}: the note, with the strut and without`);
    near(b.modes[0].sigma / fe[0].sigma, 1, 0.1, `key ${key}: the note's loss`);
    for (const n of [1, 2, 3, 4]) {
      near(b.modes[n].sigma / fe[n].sigma, 1, 0.1, `key ${key}, mode ${n + 1}: loss ${b.modes[n].sigma.toFixed(0)}, the beam's ${fe[n].sigma.toFixed(0)} /s`);
      if (n > 2) assert.ok(fe[n].sigma > 2 * bare[n].sigma, `key ${key}, mode ${n + 1}: ${fe[n].sigma.toFixed(0)} /s with the strut, ${bare[n].sigma.toFixed(0)} without`);
    }
    res.push(`${key}: ${fe.map((m, n) => `${m.sigma.toFixed(0)}/${b.modes[n].sigma.toFixed(0)}`).join(' ')}`);
  }
  console.log(`        loss of modes 1–5, the beam/the model (1/s): ${res.join('; ')}`);
});
test('friction: soaked cloth loses its grab, the small treble strips first; soap lowers it and pumice sharpens it', () => {
  const big = M.bar(48, P()).L, small = M.bar(86, P()).L;
  const d = (wet, grip, L) => M.friction(wet, grip, L).dmu;
  assert.ok(d(0.95, 0, small) < 0.15 * d(0.45, 0, small), 'treble, soaked');
  assert.ok(d(0.95, 0, big) > 2 * d(0.95, 0, small), 'the bass keeps more');
  assert.ok(d(0.45, -0.7, big) < d(0.45, 0, big) && d(0.45, 0.8, big) > d(0.45, 0, big), 'soap, pumice');
});

console.log('engine');
test('linear stability predicts where a bar starts: silent at half the threshold, singing at twice it', () => {
  const res = [];
  for (const key of [48, 60, 72, 84]) {
    const { N, b } = threshold(key, P()), at = (fac) => { const { L, R } = hold(key, 0.5, 4, P({ press: (fac * N) / b.reg })); return dB(rms(L, 3.6 * FS, 4 * FS) + rms(R, 3.6 * FS, 4 * FS)); };
    const lo = at(0.5), hi = at(2);
    assert.ok(hi - lo > 20, `key ${key}: ${lo.toFixed(0)} dB at ½×, ${hi.toFixed(0)} dB at 2×`);
    res.push(`${key}: ${(N * 1000 / 9.81).toFixed(0)} g, ${(hi - lo).toFixed(0)} dB`);
  }
  console.log(`        ${res.join('; ')}`);
});
test('tuning: every bar C2–F6 sings within ±5 ¢ of 12-TET at the defaults, from the softest key to the usual one, and within 12 ¢ at the firmest', () => {
  const res = [];
  for (const [vel, tol] of [[0.1, 5], [DEFAULTS.velocity, 5], [1, 12]]) {
    let worst = 0;
    for (let key = KEY_LO; key <= KEY_HI; key += vel === DEFAULTS.velocity ? 3 : 12) {
      const { L } = hold(key, vel, 2), f = keyFreq(key), c = cents(peakFreq(L, 1.4 * FS, 2 * FS, f), f);
      assert.ok(Math.abs(c) < tol, `key ${key}, velocity ${vel}: ${c.toFixed(1)} ¢`);
      worst = Math.max(worst, Math.abs(c));
    }
    res.push(`${worst.toFixed(1)} ¢ at ${vel}`);
  }
  console.log(`        worst ${res.join(', ')}`);
});
test('Full range: A0–B1 and F♯6–C8 speak too, within ±12 ¢', () => {
  for (const key of [21, 28, 33, 92, 100, 108]) {
    const { L, R } = hold(key, 0.5, 1.5, P({ fullRange: true })), f = keyFreq(key);
    assert.ok(peak(L, R) > 0.01, `key ${key} speaks: ${peak(L, R)}`);
    const c = cents(peakFreq(L, 0.9 * FS, 1.5 * FS, f), f);
    assert.ok(Math.abs(c) < 12, `key ${key}: ${c.toFixed(1)} ¢`);
  }
});
test('the keyboard\'s tuning: at A = 415 Hz the bars are cut to it', () => {
  const p = P({ pitch: 415 }), { L } = hold(69, 0.5, 1.2, p), c = cents(peakFreq(L, 0.6 * FS, 1.2 * FS, 415), 415);
  assert.ok(Math.abs(c) < 5, `${c.toFixed(1)} ¢`);
});
test('prompt speech (Institut, 1808): within 0.4 s at the defaults, a tenth of a second in the treble', () => {
  const t = [36, 48, 60, 72, 84, 89].map((k) => { const { L, R } = hold(k, DEFAULTS.velocity, 2); return onset(L, R); });
  t.forEach((x, i) => assert.ok(x < (i < 3 ? 0.4 : 0.1), `${t.map((y) => y.toFixed(2)).join(', ')} s`));
  console.log(`        C2 C3 C4 C5 C6 F6: ${t.map((y) => y.toFixed(2)).join(' / ')} s`);
});
test('a gentle key swells in, a firm one speaks at once', () => {
  for (const key of [48, 72]) {
    const at = (vel) => { const { L, R } = hold(key, vel, 3, P({ press: 0.4 })); return onset(L, R); };
    const soft = at(0.1), firm = at(1);
    assert.ok(soft > 2 * firm && soft > 0.3, `key ${key}: ${soft.toFixed(2)} s vs ${firm.toFixed(2)} s`);
  }
});
// Chladni, §70–71: all the gradations of loudness depend on nothing but the pressure on the key,
// and the finger must feel almost at once whether it must grow stronger or weaker.
test('loudness is in the key: 15–25 dB from the softest to the firmest, each step louder, more of it from medium down (Institut)', () => {
  const res = [];
  for (const key of [36, 48, 60, 72, 84]) {
    const l = [0.1, 0.3, 0.5, 0.7, 1].map((v) => { const { L, R } = hold(key, v, 2.4); return dB(Math.hypot(rms(L, 1.8 * FS, 2.4 * FS), rms(R, 1.8 * FS, 2.4 * FS))); });
    const range = l[4] - l[0];
    assert.ok(range > 15 && range < 25, `key ${key}: ${range.toFixed(1)} dB`);
    for (let i = 1; i < l.length; i++) assert.ok(l[i] > l[i - 1] + 0.3, `key ${key}: ${l.map((x) => x.toFixed(1)).join(', ')} dB`);
    assert.ok(l[2] - l[0] > 2 * (l[4] - l[2]), `key ${key}: medium down ${(l[2] - l[0]).toFixed(1)} dB, medium up ${(l[4] - l[2]).toFixed(1)} dB`);
    res.push(`${key}: ${range.toFixed(0)}`);
  }
  console.log(`        dB from velocity 0.1 to 1: ${res.join(', ')}`);
});
test('the swing under the finger: a soft key’s rubbed point moves well below the glass’s speed, a firm one’s about at it (it cannot be carried faster)', () => {
  for (const key of [48, 72]) for (const [vel, lo, hi] of [[0.1, 0.05, 0.25], [1, 0.9, 1.4]]) {
    const { e } = hold(key, vel, 1.5), v = e.voices[0]; // its lowest mode's velocity at the rubbed point, over the glass's
    let most = 0; const bl = new Float32Array(8);
    for (let i = 0; i < 200; i++) { e.process(bl, bl, 8); most = Math.max(most, Math.abs((v.q[0] - v.q1[0]) * FS * v.b.modes[0].c)); }
    const share = most / (e.cylinder.W * M.CYL_R);
    assert.ok(share > lo && share < hi, `key ${key}, velocity ${vel}: ${share.toFixed(2)} of the glass's speed`);
  }
});
test('notes start on their own tone: no overtone comes within 15 dB of the note in the bass and tenor, soft or firm (§67: with the strut “quite removed”)', () => {
  let worst = -Infinity, at = '';
  for (let key = 36; key <= 64; key += 2) for (const vel of [0.3, 0.8]) {
    const { L } = hold(key, vel, 1.6), f = keyFreq(key), b = M.bar(key, P()), a = tone(L, f, 1.3 * FS, 1.6 * FS) / (0.3 * FS);
    for (let t = 0; t < 0.6; t += 0.05) for (const m of b.modes.slice(1, 5)) for (const c of [-40, -20, 0, 20, 40]) {
      const o = dB(tone(L, m.f * 2 ** (c / 1200), t * FS, (t + 0.06) * FS) / (0.06 * FS) / a);
      if (o > worst) { worst = o; at = `key ${key}, velocity ${vel}: ${(m.f / f).toFixed(1)} × the note at ${t.toFixed(2)} s`; }
    }
  }
  assert.ok(worst < -15, `${worst.toFixed(1)} dB, ${at}`);
  console.log(`        the loudest overtone, against the held note: ${worst.toFixed(1)} dB (${at})`);
});
test('hints: faster glass is louder by its speed and slower to speak; a thicker bar quieter and slower; nearer the node, slower', () => {
  const at = (p) => { const { L, R } = hold(48, 0.7, 3, P(p)); return { l: dB(rms(L, 2.5 * FS, 3 * FS)), t: onset(L, R) }; };
  const one = at({}), fast = at({ speed: 2 }), thick = at({ thick: 4 }), node = at({ contact: 0.1 });
  near(fast.l - one.l, 6, 1.5, 'twice the speed (dB)');
  assert.ok(fast.t > 1.5 * one.t, `twice the speed: ${fast.t.toFixed(2)} s against ${one.t.toFixed(2)}`);
  assert.ok(thick.l < one.l - 1 && thick.t > 1.3 * one.t, `4 mm: ${(thick.l - one.l).toFixed(1)} dB, ${thick.t.toFixed(2)} s`);
  assert.ok(node.t > 1.3 * one.t, `near the node: ${node.t.toFixed(2)} s`);
});
test('stick–slip: once a bar sings under a firm key, the cloth sticks to the glass once a cycle; under a gentle one it slips all the time', () => {
  const key = 60, f = keyFreq(key);
  const { e } = hold(key, 1, 1.5);
  const tr = e.trS, tw = e.tw, n = tr.length, V = e.cylinder.W * M.CYL_R;
  let runs = 0, stuck = 0, prev = false;
  for (let i = 0; i < n; i++) { const s = Math.abs(tr[(tw + i) % n]) < 1e-6 * V; if (s) stuck++; if (s && !prev) runs++; prev = s; }
  const cycles = (n / FS) * f;
  assert.ok(Math.abs(runs - cycles) <= 1.5, `${runs} sticks in ${cycles.toFixed(1)} cycles`);
  assert.ok(stuck / n > 0.2 && stuck / n < 0.95, `stuck ${(100 * stuck / n).toFixed(0)} %`);
  const soft = hold(key, 0.3, 1.5).e; assert.ok(soft.trS.every((x) => Math.abs(x) > 1e-3 * V), 'a gentle key');
});
test('the friction makes harmonics of the note, more the firmer the key; the bar\'s own overtones (2.76×, 5.40×) stay far below them', () => {
  for (const key of [48, 72]) {
    const second = (v) => { const { L } = hold(key, v, 1.5); return tone(L, 2 * keyFreq(key), 0.8 * FS, 1.5 * FS) / tone(L, keyFreq(key), 0.8 * FS, 1.5 * FS); };
    assert.ok(second(1) > 3 * second(0.3), `key ${key}: ${dB(second(1)).toFixed(0)} dB firm, ${dB(second(0.3)).toFixed(0)} dB gentle`);
    const { L } = hold(key, 1, 1.5), b = M.bar(key, P()), f = keyFreq(key), a = 0.8 * FS, z = 1.5 * FS;
    const h1 = tone(L, f, a, z), h2 = tone(L, 2 * f, a, z), m2 = tone(L, b.modes[1].f, a, z);
    assert.ok(h2 > 0.005 * h1, `key ${key}: 2nd harmonic ${dB(h2 / h1).toFixed(0)} dB`);
    assert.ok(m2 < 0.03 * h1 && m2 < h2, `key ${key}: mode 2 ${dB(m2 / h1).toFixed(0)} dB`);
  }
});
test('cords on the second mode\'s nodes free the overtone, which takes over (Chladni\'s “unbearable” fault)', () => {
  const key = 60, b = M.bar(key, P({ cords: -0.092 })), f = keyFreq(key);
  const { L } = hold(key, 0.5, 2, P({ cords: -0.092 })), a = 1.2 * FS, z = 2 * FS;
  assert.ok(tone(L, b.modes[1].f, a, z) > 3 * tone(L, f, a, z), `mode 2 over the note: ${dB(tone(L, b.modes[1].f, a, z) / tone(L, f, a, z)).toFixed(0)} dB`);
});
test('soaked cloth: the high bars do not speak at all, the low ones still do (Chladni)', () => {
  const p = P({ wet: 0.95 });
  for (const key of [84, 89]) { const { L, R } = hold(key, 0.5, 2, p); assert.ok(rms(L, 1.5 * FS, 2 * FS) + rms(R, 1.5 * FS, 2 * FS) < 3e-3, `key ${key}: ${rms(L, 1.5 * FS, 2 * FS)}`); }
  for (const key of [36, 60]) { const { L } = hold(key, 0.5, 2, p); assert.ok(rms(L, 1.5 * FS, 2 * FS) > 0.01, `key ${key}`); }
});
test('letting the key off fades the note away (smorzando): it rings down at the bar\'s σ₁ once off the glass', () => {
  const key = 60, b = M.bar(key, P());
  const { L } = run(P(), [[0, 'on', key, 0.5], [1, 'off', key]], 3);
  const r1 = rms(L, 1.4 * FS, 1.6 * FS), r2 = rms(L, 2.4 * FS, 2.6 * FS), sigma = Math.log(r1 / r2);
  near(sigma, b.modes[0].sigma, 0.15 * b.modes[0].sigma, 'decay rate (1/s)');
});
test('aftertouch presses harder: a key too light to speak sings when pressure arrives', () => {
  const key = 84, { N, b } = threshold(key, P()), p = P({ press: (0.7 * N) / b.reg });
  const { L } = run(p, [[0, 'on', key, 0.5], [0.8, 'pressure', 1, key]], 2.5);
  assert.ok(rms(L, 2 * FS, 2.5 * FS) > 10 * rms(L, 0.4 * FS, 0.8 * FS), `${rms(L, 0.4 * FS, 0.8 * FS)} → ${rms(L, 2 * FS, 2.5 * FS)}`);
});
test('the cylinder: a light flywheel lets a ten-bar chord slow it, a heavy one hardly; the foot brings it back', () => {
  const keys = [48, 52, 55, 60, 64, 67, 72, 76, 79, 84], slow = {};
  for (const fly of [0.4, 10]) {
    let least = Infinity;
    const { e } = run(P({ flywheel: fly }), keys.map((k) => [0, 'on', k, 0.7]), 4, { hook: (e) => { least = Math.min(least, e.cylinder.W); } });
    slow[fly] = { dip: 1 - least / (2 * PI * DEFAULTS.speed), end: e.cylinder.W / (2 * PI * DEFAULTS.speed) };
  }
  assert.ok(slow[0.4].dip > 2 * slow[10].dip && slow[0.4].dip > 0.02, `light ${(100 * slow[0.4].dip).toFixed(2)} %, heavy ${(100 * slow[10].dip).toFixed(2)} %`);
  near(slow[0.4].end, 1, 0.05, 'back to speed');
});

console.log('safety');
test('output level: a held note peaks 0.03–0.6 anywhere on the keyboard, and the softest key is still heard (over 0.004)', () => {
  for (const key of [21, 36, 48, 60, 72, 84, 89, 108]) for (const [vel, least] of [[0.1, 0.004], [DEFAULTS.velocity, 0.03], [1, 0.03]]) {
    const { L, R } = hold(key, vel, 1.5, P({ fullRange: true })), p = peak(L, R);
    assert.ok(p > least && p < 0.6, `key ${key}, velocity ${vel}: ${p.toFixed(3)}`);
  }
});
test('every preset, played at the computer keys\' touch, peaks below 0.6', () => {
  for (const pr of PRESETS) for (const k of [40, 60, 67, 81]) {
    const { L, R } = hold(k, DEFAULTS.velocity, 2, P(pr.p)), p = peak(L, R);
    assert.ok(p < 0.6, `${pr.name}, key ${k}: ${p.toFixed(2)}`);
  }
});
test('every parameter at its min and max: finite, bounded, and silent after a release', () => {
  const ids = GROUPS.flatMap((g) => g.params).filter((p) => p.type !== 'select' && p.type !== 'checkbox' && p.min !== undefined);
  for (const p of ids) for (const val of [p.min, p.max]) {
    const { L, R } = run(P({ [p.id]: val }), [[0, 'on', 40, 1], [0, 'on', 64, 1], [0, 'on', 88, 1], [0.8, 'off', 40], [0.8, 'off', 64], [0.8, 'off', 88]], 1.2);
    for (let i = 0; i < L.length; i++) if (!Number.isFinite(L[i]) || !Number.isFinite(R[i])) throw new Error(`${p.id}=${val}: NaN at ${i}`);
    assert.ok(peak(L, R) < 2, `${p.id}=${val}: peak ${peak(L, R)}`);
  }
  for (const build of [1, 2]) { const { L, R } = hold(72, 1, 1, P({ build })); assert.ok(peak(L, R) < 0.6, `build ${build}`); }
  const { e } = run(P({ t60: 0.5 }), [[0, 'on', 60, 1], [0.5, 'off', 60]], 4);
  assert.equal(e.voiceCount(), 0, 'voice retired after ringing out');
});
test('no clicks: onsets and releases are smooth (largest step < 3 × the held note\'s)', () => {
  const { L } = run(P(), [[0.05, 'on', 69, 1], [1.0, 'off', 69], [1.3, 'on', 76, 1], [1.8, 'off', 76]], 2.4);
  const d = []; for (let i = 1; i < L.length; i++) d.push(Math.abs(L[i] - L[i - 1]));
  const typ = Math.max(...d.slice(0.6 * FS, 0.9 * FS));
  for (const [t0, t1] of [[0.04, 0.2], [0.95, 1.1], [1.29, 1.45], [1.75, 1.9]]) {
    const mx = Math.max(...d.slice(t0 * FS, t1 * FS));
    assert.ok(mx < 3 * typ, `${t0}–${t1} s: step ${mx.toExponential(2)} vs held ${typ.toExponential(2)}`);
  }
});
test('Quality: Medium and Low play 4 and 2 modes and let fewer released bars ring (24, 12), never a held one; a bar keeps its pitch (1 ¢) and level (1.5 dB)', () => {
  const first = Array.from({ length: 14 }, (_, i) => 48 + 2 * i), then = first.map((k) => k + 1);
  const ev = [...first.map((k) => [0, 'on', k, 0.7]), ...first.map((k) => [0.8, 'off', k]), ...then.map((k, i) => [1 + 0.02 * i, 'on', k, 0.7])];
  const res = [];
  for (const [quality, cap, modes] of [['high', 88, 8], ['medium', 24, 4], ['low', 12, 2]]) {
    let most = 0;
    const { L, e } = run(P(), ev, 1.6, { quality, hook: (e) => { most = Math.max(most, e.voiceCount()); } }), v = e.voices;
    for (const x of L) assert.ok(Number.isFinite(x), `${quality}: not finite`);
    assert.ok(most <= Math.max(cap, 14) + 1, `${quality}: ${most} bars at once`);
    assert.equal(v.filter((x) => x.touch).length, 14, `${quality}: every held bar sounds`);
    for (const x of v) assert.ok(x.N <= modes, `${quality}: key ${x.key} plays ${x.N} modes`);
    res.push(`${quality} ${most} bars`);
  }
  for (const key of [40, 60, 72, 86]) {
    const hi = hold(key, 0.6, 1.5).L, f = keyFreq(key), f0 = peakFreq(hi, 0.9 * FS, 1.5 * FS, f), l0 = rms(hi, 0.9 * FS, 1.5 * FS);
    for (const quality of ['medium', 'low']) {
      const x = hold(key, 0.6, 1.5, P(), { quality }).L;
      const c = cents(peakFreq(x, 0.9 * FS, 1.5 * FS, f), f0), d = dB(rms(x, 0.9 * FS, 1.5 * FS) / l0);
      assert.ok(Math.abs(c) < 1, `${quality}, key ${key}: ${c.toFixed(2)} ¢ from High`);
      assert.ok(Math.abs(d) < 1.5, `${quality}, key ${key}: ${d.toFixed(2)} dB from High`);
      if (key === 60) res.push(`${quality} C4 ${c.toFixed(2)} ¢ ${d.toFixed(2)} dB`);
    }
  }
  console.log(`        ${res.join('; ')}`);
});
test('CPU: 10 bars held at once render well under real time', () => {
  const keys = [48, 52, 55, 60, 64, 67, 72, 76, 79, 84], t0 = performance.now();
  run(P(), keys.map((k) => [0, 'on', k, 0.7]), 3);
  const frac = (performance.now() - t0) / 1000 / 3;
  assert.ok(frac < 0.3, `${(frac * 100).toFixed(1)} % of real time`);
  console.log(`        10 voices: ${(frac * 100).toFixed(1)} % of real time`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
