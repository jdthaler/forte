// Kalimba checks. Run: node test/kalimba-tests.mjs
//
// The tine model against beam theory: the clamped–free limit, Chapman's analytic special case,
// an independent finite-element beam (written here), the cantilever's static deflection and its
// effective masses. The default tine against recordings of real kalimbas: its overtones' ratios,
// how fast they die and how loud they start. The box against the two-oscillator model's closed forms, and the engine's
// box in time against the box's frequency response. Then the engine: pitch, overtones, decay,
// the pluck point, the thumb, the hole, the caps, the fingers, level and CPU. Model and engine
// are the C++ (native/instruments/kalimba), built as WebAssembly.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS } from '../kalimba/src/kalimba-instrument.js';
import { wasmModel } from '../kalimba/src/kalimba-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq } from '../shared/dsp.js';
import { genEig } from '../shared/linalg.js';

const KalimbaEngine = await loadEngine(INSTRUMENT);
const model = await wasmModel();

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const near = (a, b, tol, what = '') => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} vs ${b} (±${tol})`);

// Render through the engine, 128-sample blocks like the AudioWorklet: events [t, 'on'|'off'|'sustain', key, vel];
// at a Quality (High unless given), each(engine) after every block.
function render(params, sec, events, { quality, each } = {}) {
  const e = new KalimbaEngine(FS);
  if (quality) e.setQuality(quality);
  e.setParams(params);
  const n = Math.round(sec * FS), L = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = events.map(([t, ...r]) => [Math.round(t * FS), ...r]).sort((a, b) => a[0] - b[0]);
  let k = 0;
  for (let s = 0; s < n; s += bl) {
    while (k < ev.length && ev[k][0] < s + bl) {
      const [, type, key, vel] = ev[k++];
      if (type === 'on') e.noteOn(key, vel); else if (type === 'off') e.noteOff(key); else if (type === 'sustain') e.setSustain(key);
    }
    e.process(bL, bR, bl); L.set(bL.subarray(0, Math.min(bl, n - s)), s);
    each?.(e);
  }
  return L;
}
const note = (key, params = P(), vel = 0.7, sec = 1) => render(params, sec, [[0, 'on', key, vel]]);
// Amplitude of frequency f in x[a, b) (Hann-windowed Goertzel).
function tone(x, f, a, b) {
  const w = (2 * Math.PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
const db = (x) => 20 * Math.log10(x);

// An independent model: the tine as Hermite-cubic Euler–Bernoulli beam elements over ξ in [−r, 1]
// (EI = μ = 1, front length 1), clamped at −r, pinned at 0, free at 1. Returns its βL (λ = β⁴),
// where the first overtone has its node in front of the bridge, and a static solver for a unit
// point load at a node.
function femBeam(r, nFront = 60) {
  const nBack = r > 0 ? Math.max(4, Math.round(nFront * r)) : 0;
  const xs = [];
  if (nBack) for (let i = 0; i <= nBack; i++) xs.push(-r + (r * i) / nBack);
  else xs.push(0);
  for (let i = 1; i <= nFront; i++) xs.push(i / nFront);
  const N = 2 * xs.length, K = new Float64Array(N * N), M = new Float64Array(N * N);
  for (let e = 0; e + 1 < xs.length; e++) {
    const l = xs[e + 1] - xs[e];
    const k = [[12, 6 * l, -12, 6 * l], [6 * l, 4 * l * l, -6 * l, 2 * l * l], [-12, -6 * l, 12, -6 * l], [6 * l, 2 * l * l, -6 * l, 4 * l * l]].map((r) => r.map((v) => v / l ** 3));
    const m = [[156, 22 * l, 54, -13 * l], [22 * l, 4 * l * l, 13 * l, -3 * l * l], [54, 13 * l, 156, -22 * l], [-13 * l, -3 * l * l, -22 * l, 4 * l * l]].map((r) => r.map((v) => (v * l) / 420));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { K[(2 * e + i) * N + 2 * e + j] += k[i][j]; M[(2 * e + i) * N + 2 * e + j] += m[i][j]; }
  }
  const bridge = xs.indexOf(0), fixed = new Set([0, 1, 2 * bridge]);
  const free = [...Array(N).keys()].filter((d) => !fixed.has(d)), n = free.length;
  const Kr = new Float64Array(n * n), Mr = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { Kr[i * n + j] = K[free[i] * N + free[j]]; Mr[i * n + j] = M[free[i] * N + free[j]]; }
  const beta = () => Array.from(genEig(Kr, Mr, n, 0).lambda.slice(0, 6), (l) => l ** 0.25);
  const node2 = () => { // between elements, by the straight line (they are a sixtieth of the front)
    const { X } = genEig(Kr, Mr, n, 2), w = (i) => (fixed.has(2 * i) ? 0 : X[2 * free.indexOf(2 * i) + 1]);
    for (let i = bridge + 2; i < xs.length; i++) if (w(i - 1) * w(i) < 0) return xs[i - 1] + ((xs[i] - xs[i - 1]) * w(i - 1)) / (w(i - 1) - w(i));
  };
  // K u = f by Gaussian elimination; returns w at every node
  const deflect = (xp) => {
    const node = xs.findIndex((x) => Math.abs(x - xp) < 1e-9), A = Array.from({ length: n }, (_, i) => [...Kr.subarray(i * n, i * n + n), free[i] === 2 * node ? 1 : 0]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
      [A[c], A[p]] = [A[p], A[c]];
      for (let i = c + 1; i < n; i++) { const f = A[i][c] / A[c][c]; for (let j = c; j <= n; j++) A[i][j] -= f * A[c][j]; }
    }
    const u = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let j = i + 1; j < n; j++) s -= A[i][j] * u[j]; u[i] = s / A[i][i]; }
    return xs.map((x, i) => [x, fixed.has(2 * i) ? 0 : u[free.indexOf(2 * i)]]);
  };
  return { beta, node2, deflect };
}

// Two sets of recordings of 17-tine kalimbas in C, measured from their previews: each partial's level in
// a band around it, fitted by a straight line in dB, which gives its T60 and, carried back to the pluck,
// its level there. A: hollandm (freesound 691780–691805, microphone and pickup), by MIDI key: the first
// overtone's ratio, T60 (s) and level at the pluck against the fundamental's (dB), then the second's
// ratio. B: iainmccurdy (freesound 681783–681792, a Stagg), the ratios.
const REC_A = { 60: [6.53, 0.245, 1.5, 18.46], 62: [6.47, 0.655, 5.5, 18.19], 64: [6.51, 0.17, 14, 18.16], 65: [6.46, 0.215, 13.5, 17.85], 67: [6.61, 0.285, 3.5, 18.78], 72: [6.51, 0.13, 6.5], 74: [6.63, 0.21, 10], 76: [6.61, 0.06, 16.5], 84: [6.49, 0.05, -4] };
const REC_B = { 60: [6.37, 17.43], 62: [6.32, 17.47], 65: [6.38, 17.59], 67: [6.31], 69: [6.36], 74: [6.24] };

console.log('the tine');
test('clamped at the bridge (no back length): βL solves cos βL cosh βL = −1', () => {
  const { beta } = model.beam(0);
  for (const b of beta.slice(0, 6)) assert.ok(Math.abs(Math.cos(b) * Math.cosh(b) + 1) < 1e-6 * Math.cosh(b), `${b}`);
  near(beta[0], 1.875104, 1e-5, 'βL₁');
  near((beta[1] / beta[0]) ** 2, 6.267, 1e-3, 'f2/f1');
});
test('back as long as the front: βL = π/2, 3π/2, 5π/2… are modes (Chapman’s analytic case)', () => {
  const { beta } = model.beam(1);
  for (const k of [1, 3, 5, 7]) assert.ok(beta.some((b) => Math.abs(b - (k * Math.PI) / 2) < 1e-7), `${k}π/2 in ${beta.map((b) => b.toFixed(5))}`);
  near((beta[2] / beta[0]) ** 2, 9, 1e-6, 'f3/f1: the 9th harmonic');
});
test('modes agree with an independent finite-element beam (back 0, 0.35, 0.5, 1.12, 1.5)', () => {
  for (const r of [0, 0.35, 0.5, 1.12, 1.5]) {
    const fem = femBeam(r).beta(), { beta } = model.beam(r);
    for (let n = 0; n < 5; n++) near(beta[n] / fem[n], 1, 2e-4, `r = ${r}, mode ${n + 1}`);
  }
});
test('the default tine’s overtones are where recorded kalimbas’ are, and in the 5.9–6.8 Chapman measured on a Hugh Tracey (2008)', () => {
  const m = model.keyModes(60, P()), r2 = m[1].f / m[0].f, r3 = m[2].f / m[0].f;
  const second = [...Object.values(REC_A), ...Object.values(REC_B)].map((x) => x[0]), third = [...Object.values(REC_A).map((x) => x[3]), ...Object.values(REC_B).map((x) => x[1])].filter(Boolean);
  for (const [what, r, rec] of [['f2/f1', r2, second], ['f3/f1', r3, third]]) assert.ok(r > Math.min(...rec) && r < Math.max(...rec), `${what} ${r.toFixed(2)}, recorded ${Math.min(...rec)}–${Math.max(...rec)}`);
  assert.ok(r2 > 5.9 && r2 < 6.8, `${r2}`);
  // the mbira presets' long back: forged keys measured at 4.2–5.8 (McNeil and Mitran 2008)
  const mbira = model.keyModes(60, P({ back: 1.12 })), r = mbira[1].f / mbira[0].f;
  assert.ok(r > 4.2 && r < 5.8, `mbira ${r}`);
});
test('Damping vs frequency: from tine to tine as f^d, at 0 every mode rings as long, and at most critically damped', () => {
  const t60 = (k, o) => model.keyModes(k, P({ fullRange: true, ...o })).map((m) => Math.log(1000) / m.sigma);
  near(t60(84, { damping: 1.3 })[0] / t60(60, { damping: 1.3 })[0], 4 ** -1.3, 1e-9, 'C6 / C4');
  for (const k of [36, 60, 84]) for (const t of t60(k, { damping: 0 })) near(t, P().t60, 1e-9, `key ${k}`);
  for (const m of model.keyModes(21, P({ fullRange: true, damping: 2, t60: 0.5 }))) assert.ok(m.sigma <= 2 * Math.PI * m.f * (1 + 1e-12), `${m.f} Hz: σ ${m.sigma}`);
});
test('mode shapes are orthonormal over the whole tine, clamp to tip', () => {
  for (const r of [0, 1.12]) {
    const b = model.beam(r), N = 4000;
    for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) {
      let s = 0;
      for (let i = 0; i < N; i++) { const x = -r + ((i + 0.5) * (1 + r)) / N; s += b.shape(m, x) * b.shape(n, x); }
      near((s * (1 + r)) / N, m === n ? 1 : 0, 2e-3, `r = ${r}: <${m}|${n}>`);
    }
  }
});
test('cantilever: effective masses 61.3 %, 18.8 %, 6.5 % of the tine; mode 2’s node at 78.3 %', () => {
  const b = model.beam(0);
  [0.6131, 0.1882, 0.0647].forEach((m, n) => near(b.area(n) ** 2, m, 1e-3, `mode ${n + 1}`));
  near(Math.abs(b.shape(1, 0.7834)), 0, 2e-3, 'mode 2 at 0.7834 L');
});
test('pushed down at the pluck point, the tine bends as beam theory says (cantilever, F x²(3p − x)/6EI)', () => {
  const p = 0.9, Q = P({ back: 0, pluck: p, thick: 1 }), t = model.tine(64, Q);
  for (const xi of [0.2, 0.5, 0.8, 0.9, 1]) {
    const x = Math.min(xi, p), y = Math.max(xi, p), exact = (t.force * t.L ** 3 * x * x * (3 * y - x)) / (6 * t.EI);
    near(model.staticDeflection(64, Q, xi) / exact, 1, 2e-3, `ξ = ${xi}`);
  }
});
test('…and as the finite-element beam says with the back segment; the thumb’s point goes down by its push', () => {
  const p = 0.9, Q = P({ back: 1.12, pluck: p }), t = model.tine(64, Q);
  for (const [xi, w] of femBeam(1.12).deflect(p).filter((_, i) => i % 9 === 0)) {
    near(model.staticDeflection(64, Q, xi), (t.force * t.L ** 3 * w) / t.EI, 3e-3 * t.depth, `ξ = ${xi.toFixed(2)}`);
  }
  near(model.staticDeflection(64, Q, p), t.depth, 1e-4 * t.depth, 'w(pluck)');
});
test('the thumb pushes soft tines 3 mm down, and stiff ones as far as 8 N takes them', () => {
  const soft = model.tine(48, P()), stiff = model.tine(84, P());
  near(soft.depth, 0.003, 1e-9, 'C3 depth'); assert.ok(soft.force < 8, `C3 force ${soft.force}`);
  near(stiff.force, 8, 1e-9, 'C6 force'); assert.ok(stiff.depth < 0.003, `C6 depth ${stiff.depth}`);
  assert.ok(model.tine(48, P({ thick: 2 })).force > 2 * soft.force, 'a thicker tine takes more force');
});
test('at release the supports carry the thumb’s force (the modes are complete)', () => {
  const Q = P({ thumb: 0.05, back: 1.12 }), t = model.tine(55, Q), m = model.keyModes(55, Q);
  near(m.reduce((s, x) => s + x.amp, 0) / t.force, 1, 0.05, 'Σ amp / F');
});
test('a raised-cosine release: half-sine pulse spectrum, flat at low f, first zero at 1.5/τ', () => {
  near(model.releaseSpectrum(10, 1e-4), 1, 1e-4, 'low f');
  assert.ok(model.releaseSpectrum(1.5 / 2e-3, 2e-3) < 1e-9, 'zero');
  near(model.releaseSpectrum(1 / 2e-3, 2e-3), Math.abs(Math.cos(Math.PI) / (1 - 4)), 1e-9, 'u = 2');
});

console.log('the box');
const V0 = 0.17 * 0.13 * 0.04;
function helmholtz(Q) {
  const V = Q.box / 1000, h = 0.004 * Math.cbrt(V / V0), r = Q.hole / 2000, A = Math.PI * r * r * (1 - Q.cover), re = Math.sqrt(A / Math.PI);
  return (343 / (2 * Math.PI)) * Math.sqrt(A / (V * (h + 1.7 * re)));
}
test('the hole on rigid walls is a Helmholtz resonator: f = (c/2π) √(A / V L_eff)', () => {
  for (const Q of [P(), P({ box: 4, hole: 40 }), P({ cover: 0.6 })]) near(model.box(Q).fH / helmholtz(Q), 1, 1e-9, `${Q.box} L, ${Q.hole} mm, ${Q.cover}`);
});
test('the top, simply supported: f₁₁ = (π/2) √(D/ρh) (1/a² + 1/b²), and its odd–odd modes in proportion', () => {
  const b = model.box(P()), s = Math.cbrt(P().box / 1000 / V0), h = 0.004 * s, D = (9e9 * h ** 3) / (12 * (1 - 0.09));
  const f = (m, n) => (Math.PI / 2) * Math.sqrt(D / (650 * h)) * ((m / (0.17 * s)) ** 2 + (n / (0.13 * s)) ** 2);
  near(b.fp / f(1, 1), 1, 1e-9, 'f11'); near(b.plate[1] / f(3, 1), 1, 1e-9, 'f31'); near(b.plate[3] / f(3, 3), 1, 1e-9, 'f33');
  near(model.box(P({ box: 0.88 * 8 })).fp / b.fp, 0.5, 1e-6, 'twice the size, an octave down');
});
test('two oscillators: f₋ f₊ = f_top f_hole and f₋² + f₊² = f_top,sealed² + f_hole² (Christensen–Vistisen)', () => {
  for (const Q of [P(), P({ hole: 50 }), P({ box: 3 })]) {
    const b = model.box(Q);
    near((b.fLo * b.fHi) / (b.fp * b.fH), 1, 1e-9, 'product');
    near((b.fLo ** 2 + b.fHi ** 2) / (b.fpSealed ** 2 + b.fH ** 2), 1, 1e-9, 'sum');
    assert.ok(b.fLo < b.fH && b.fHi > b.fpSealed, 'the pair is pushed apart');
  }
});
test('the engine’s box in time rings where the closed forms say, and matches the frequency response', () => {
  const n = 1 << 15, x = model.boxImpulse(P(), 0, 60, FS, n), b = model.box(P());
  // the spectrum of the impulse response (DFT at chosen frequencies)
  const H = (f) => { let re = 0, im = 0; for (let i = 0; i < n; i++) { const w = (2 * Math.PI * f * i) / FS; re += x[i] * Math.cos(w); im -= x[i] * Math.sin(w); } return Math.hypot(re, im) / FS; };
  const pressure = (f) => (1.2 / (4 * Math.PI)) * model.boxResponse(P(), 0, 60, f); // Pa at 1 m per N
  // (the trapezoidal rule is tuned to each mode's frequency; its bandwidths stay warped a little)
  for (const f of [120, b.fLo, 400, b.fHi, 1500, 3000, 7000]) near(db(H(f) / pressure(f)), 0, 0.5, `${f.toFixed(0)} Hz (dB)`);
  // and its peaks: the air's resonance near f₋, the top's near f₊
  const peak = (lo, hi) => { let best = lo, v = 0; for (let f = lo; f < hi; f += 0.5) { const p = pressure(f); if (p > v) { v = p; best = f; } } return best; };
  near(peak(150, 400) / b.fLo, 1, 0.03, 'air peak'); near(peak(500, 1000) / b.fHi, 1, 0.03, 'top peak');
});
test('the hole shut: the air’s resonance is gone, the top sits on the sealed cavity', () => {
  const b = model.box(P({ cover: 1 }));
  assert.ok(!b.open); near(b.fHi, b.fpSealed, 1e-9);
  const open = model.boxResponse(P(), 0, 60, model.box(P()).fLo), shut = model.boxResponse(P(), 1, 60, model.box(P()).fLo);
  assert.ok(db(open / shut) > 20, `${db(open / shut).toFixed(1)} dB more at f₋ with the hole open`);
});

console.log('the engine');
test('each key sounds its note: the fundamental stands out at keyFreq', () => {
  for (const k of [57, 60, 67, 76, 88, 96]) {
    const x = note(k, P({ fullRange: true }), 0.7, 0.8), f = keyFreq(k), a = 9600, b = a + 16384;
    assert.ok(tone(x, f, a, b) > 20 * tone(x, f * 1.04, a, b) && tone(x, f, a, b) > 20 * tone(x, f / 1.04, a, b), `key ${k}`);
  }
});
test('the keyboard’s tuning: at A = 415 Hz, and in ¼-comma meantone (E4 −3.42 ¢, C4 +10.26 ¢), the tine is cut to its tuned note and sounds there (within 0.5 ¢)', () => {
  const cents = (a, b) => 1200 * Math.log2(a / b);
  for (const [k, o, c] of [[69, { pitch: 415 }, cents(415, 440)], [64, { temperament: 'meantone' }, -3.42], [60, { temperament: 'meantone' }, 10.26]]) {
    const Q = P(o), f = keyFreq(k) * 2 ** (c / 1200), x = note(k, Q, 0.7, 1.2), a = 9600, b = a + 32768;
    near(cents(model.keyModes(k, Q)[0].f, f), 0, 0.01, `key ${k}: the model's fundamental (¢)`);
    let lo = f * 2 ** (-10 / 1200), hi = f * 2 ** (10 / 1200); // the strongest frequency within ±10 ¢ (golden section)
    for (let it = 0; it < 40; it++) { const m1 = hi - 0.618 * (hi - lo), m2 = lo + 0.618 * (hi - lo); if (tone(x, m1, a, b) > tone(x, m2, a, b)) hi = m2; else lo = m1; }
    near(cents((lo + hi) / 2, f), 0, 0.5, `key ${k}: its sound (¢)`);
  }
});
test('the first overtone sounds at the model’s ratio, and fades much sooner than the fundamental', () => {
  const x = note(67, P(), 0.8, 1.5), m = model.keyModes(67, P()), W = 8192;
  assert.ok(tone(x, m[1].f, 0, W) > 10 * tone(x, m[1].f * 1.03, 0, W), 'overtone present');
  const d1 = db(tone(x, m[0].f, FS, FS + W) / tone(x, m[0].f, 0, W)), d2 = db(tone(x, m[1].f, FS, FS + W) / tone(x, m[1].f, 0, W));
  assert.ok(d2 < d1 - 15, `fundamental ${d1.toFixed(1)} dB, overtone ${d2.toFixed(1)} dB over 1 s`);
});
test('the first overtone dies as fast as recorded, and starts no louder: a short bright start', () => {
  let e = 0;
  for (const [key, [, T, start]] of Object.entries(REC_A)) {
    const x = note(+key, P(), 0.7, 0.5), m = model.keyModes(+key, P()), W = 1024, a = 96, b = a + 1440; // 21 ms windows 30 ms apart
    const level = (i) => { // T60, and the level at the pluck
      const at = (s) => db(tone(x, m[i].f, s, s + W)), rate = (at(a) - at(b)) / ((b - a) / FS);
      return { T: 60 / rate, start: at(a) + rate * ((a + W / 2) / FS) };
    };
    const f = level(0), o = level(1), re = o.start - f.start;
    e += Math.log2(o.T / T) ** 2;
    assert.ok(o.T < 0.3, `key ${key}: rings ${o.T.toFixed(2)} s`);
    assert.ok(re < start && re > -25, `key ${key}: starts ${re.toFixed(1)} dB from the fundamental, recorded ${start}`);
  }
  const off = 2 ** Math.sqrt(e / Object.keys(REC_A).length);
  assert.ok(off < 2, `T60s off by a factor of ${off.toFixed(2)} (rms)`);
});
test('decay: C4’s fundamental falls as its Ring time says', () => {
  const x = note(60, P({ t60: 2 }), 0.7, 2.2), f = keyFreq(60), W = 8192;
  near(db(tone(x, f, 4800 + FS, 4800 + FS + W) / tone(x, f, 4800, 4800 + W)), -30, 1, 'dB in 1 s (T60 2 s: −30)');
});
test('plucked on the first overtone’s node (the finite-element beam’s), the overtone is silent', () => {
  const m = model.keyModes(64, P());
  const on = note(64, P({ pluck: femBeam(P().back).node2() }), 0.7, 0.4), off = note(64, P({ pluck: 0.9 }), 0.7, 0.4);
  assert.ok(tone(on, m[1].f, 0, 8192) < 0.02 * tone(off, m[1].f, 0, 8192));
});
test('a soft thumb (slow release) takes the overtones away, as its pulse spectrum says', () => {
  const m = model.keyModes(60, P()), nail = note(60, P({ thumb: 0.05 }), 0.7, 0.3), flesh = note(60, P({ thumb: 1.5 / m[1].f * 1000 }), 0.7, 0.3);
  const r = (x) => tone(x, m[1].f, 0, 8192) / tone(x, m[0].f, 0, 8192);
  assert.ok(r(flesh) < 0.01 * r(nail), `${r(flesh)} vs ${r(nail)}`);
});
test('covering the hole takes the air’s boost away from the low tines (the wah)', () => {
  const lost = (k) => db(rms(note(k, P(), 0.7, 0.5)) / rms(note(k, P({ cover: 1 }), 0.7, 0.5)));
  assert.ok(lost(60) > 15, `C4 ${lost(60).toFixed(1)} dB`); // as the hint says: C4 most, F4 still, above C5 hardly
  assert.ok(lost(65) > 4, `F4 ${lost(65).toFixed(1)} dB`);
  for (const k of [73, 79, 84]) assert.ok(lost(k) < 2.5, `key ${k} ${lost(k).toFixed(1)} dB`);
});
test('Tine thickness: under 1.2 mm C4 is quieter; over it only the tines below C4 are louder', () => {
  const than = (k, thick) => { const f = (t) => model.keyModes(k, P({ thick: t, fullRange: true }))[0].amp; return db(f(thick) / f(1.2)); };
  assert.ok(than(60, 0.8) < -3, `C4 at 0.8 mm: ${than(60, 0.8).toFixed(1)} dB`);
  assert.ok(than(48, 2.5) > 6, `C3 at 2.5 mm: ${than(48, 2.5).toFixed(1)} dB`);
  for (const k of [60, 72, 84]) assert.ok(than(k, 2.5) < 1, `key ${k} at 2.5 mm: ${than(k, 2.5).toFixed(1)} dB`);
});
test('the caps sit still under soft notes and rattle under loud ones', () => {
  // (a nail's quick release stirs them sooner than flesh)
  for (const [vel, o] of [[0.03, {}], [0.05, { thumb: 0.6 }]]) {
    const soft = note(60, P({ ...o, buzz: 6 }), vel, 0.5), bare = note(60, P(o), vel, 0.5);
    assert.ok(soft.every((v, i) => v === bare[i]), `soft (${vel}): not a sample different`);
  }
  const loud = note(60, P({ buzz: 6 }), 1, 0.5), bare = note(60, P(), 1, 0.5);
  const high = (x) => tone(x, 4100, 0, 12000) + tone(x, 3700, 0, 12000) + tone(x, 4500, 0, 12000);
  assert.ok(high(loud) > 3 * high(bare), `rattle above 3 kHz: ${high(loud)} vs ${high(bare)}`);
});
test('tines ring on after the key is let go; with Let ring off a finger stops them, unless the pedal is down', () => {
  const ev = [[0, 'on', 60, 0.7], [0.2, 'off', 60]];
  const ring = render(P(), 1.2, ev), finger = render(P({ ring: false }), 1.2, ev), pedal = render(P({ ring: false }), 1.2, [[0, 'sustain', true], ...ev]);
  const late = (x) => rms(x, FS, 1.2 * FS), early = rms(ring, 0, 0.2 * FS);
  assert.ok(db(late(ring) / early) > -20, `rings: ${db(late(ring) / early).toFixed(1)} dB`);
  assert.ok(db(late(finger) / early) < -60, `finger: ${db(late(finger) / early).toFixed(1)} dB`);
  assert.ok(late(pedal) > 0.5 * late(ring), 'pedal holds the finger off');
});
test('output level is sane, finite everywhere, and Panic leaves silence', () => {
  let pk = 0;
  for (let k = 21; k <= 108; k += 3) for (const v of note(k, P({ fullRange: true, buzz: 8 }), 1, 0.25)) { assert.ok(Number.isFinite(v), `key ${k}`); pk = Math.max(pk, Math.abs(v)); }
  assert.ok(pk > 0.1 && pk < 1.5, `peak ${pk}`);
  for (const k of [21, 60, 108]) for (const v of note(k, P({ fullRange: true, damping: 2, t60: 0.5 }), 1, 0.1)) assert.ok(Number.isFinite(v), `key ${k}, damped hardest`);
  const e = new KalimbaEngine(FS); e.setParams(P({ buzz: 4 }));
  for (const k of [60, 64, 67, 72]) e.noteOn(k, 1);
  const L = new Float32Array(128), R = new Float32Array(128);
  for (let i = 0; i < 20; i++) e.process(L, R, 128);
  e.allNotesOff(); e.process(L, R, 128);
  assert.ok(L.every((v) => v === 0), 'silent after Panic');
});
test('Quality: past 32 tines at Medium and 16 at Low the oldest is stilled, and a tine is let go at −80 and −60 dB (−100 at High); a tine keeps its pitch and level', () => {
  const ev = Array.from({ length: 60 }, (_, i) => [0.04 * i, 'on', 60 + ((i * 5) % 29), 0.7]), time = {};
  for (const [quality, cap] of [['high', 48], ['medium', 32], ['low', 16]]) {
    let most = 0, t = 0;
    const x = render(P(), 5, ev, { quality, each: (e) => { most = Math.max(most, e.voiceCount()); t += e.voiceCount(); } });
    assert.ok(x.every(Number.isFinite), `${quality}: NaN`);
    assert.ok(most <= cap + 1, `${quality}: ${most} tines`); // (and the one being stilled)
    time[quality] = t;
  }
  console.log(`         tines × time at Medium ${((100 * time.medium) / time.high).toFixed(0)} %, Low ${((100 * time.low) / time.high).toFixed(0)} % of High's`);
  assert.ok(time.medium < 0.97 * time.high && time.low < 0.6 * time.high, JSON.stringify(time));
  const line = (x, f) => { // the strongest line within 1 % of f (golden section)
    let lo = f * 0.99, hi = f * 1.01;
    for (let i = 0; i < 50; i++) { const m1 = hi - 0.618 * (hi - lo), m2 = lo + 0.618 * (hi - lo); if (tone(x, m1, 0, x.length) > tone(x, m2, 0, x.length)) hi = m2; else lo = m1; }
    return (lo + hi) / 2;
  };
  for (const key of [60, 72, 84]) {
    const hi = render(P(), 1, [[0, 'on', key, 0.7]]), f = line(hi, keyFreq(key));
    for (const quality of ['medium', 'low']) {
      const x = render(P(), 1, [[0, 'on', key, 0.7]], { quality }), c = 1200 * Math.log2(line(x, keyFreq(key)) / f), d = db(rms(x) / rms(hi));
      assert.ok(Math.abs(c) < 0.1 && Math.abs(d) < 1.5, `key ${key} at ${quality}: ${c.toFixed(3)} ¢, ${d.toFixed(2)} dB`);
    }
  }
});
test('CPU: 10 tines with 8 caps render 10× faster than real time', () => {
  const e = new KalimbaEngine(FS); e.setParams(P({ buzz: 8, fullRange: true }));
  for (let k = 0; k < 10; k++) e.noteOn(48 + 4 * k, 0.9);
  const L = new Float32Array(128), R = new Float32Array(128), n = (2 * FS) / 128, t0 = performance.now();
  for (let i = 0; i < n; i++) e.process(L, R, 128);
  const ms = performance.now() - t0;
  assert.ok(ms < 200, `${ms.toFixed(0)} ms for 2 s`);
});
test('CPU: a tine’s overtones cost no more once they have died away (no subnormal numbers)', () => {
  const L = new Float32Array(128), R = new Float32Array(128);
  const halves = (n) => { // the time each half second takes, eight tines ringing
    const e = new KalimbaEngine(FS); e.setParams(P());
    for (let k = 52; k < 60; k++) e.noteOn(k, 0.7);
    const ms = Array.from({ length: n }, () => { const t0 = performance.now(); for (let i = 0; i < FS / 256; i++) e.process(L, R, 128); return performance.now() - t0; });
    assert.equal(e.voiceCount(), 8, 'still ringing');
    return ms;
  };
  halves(2); // warming up
  const ms = halves(11), early = Math.min(...ms.slice(0, 2)), late = Math.min(...ms.slice(8));
  assert.ok(late < 2 * early, `${late.toFixed(1)} ms a half second after 4 s, ${early.toFixed(1)} at the start`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
