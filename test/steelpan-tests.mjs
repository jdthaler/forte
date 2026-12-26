// Steel Pan checks. Run: node test/steelpan-tests.mjs
//
// The physics against independent results (a simply supported plate's modes, Hertz contact,
// the secular growth of a 1 : 2 internal resonance, conservation of energy, the layout's shared
// partials), then the engine against the model. Both are the C++ (native/instruments/steelpan),
// built as WebAssembly: the model's functions through steelpan-wasm.js.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, PRESETS, GROUPS, KEY_LO, KEY_HI } from '../steelpan/src/steelpan-instrument.js';
import { wasmModel } from '../steelpan/src/steelpan-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq } from '../shared/dsp.js';

const SteelPanEngine = await loadEngine(INSTRUMENT);
const M = await wasmModel();

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const cents = (a, b) => 1200 * Math.log2(a / b);
const dB = (x) => 20 * Math.log10(Math.max(x, 1e-12));

// Play events [[t, 'on'|'off'|'pressure'|'slide'|'sustain'|'params', key, value]] through an engine in 128-sample
// blocks, at a Quality (High unless given); `watch(e, t)` is called after each block.
function play(params, sec, events, { fs = FS, watch, quality } = {}) {
  const e = new SteelPanEngine(fs);
  if (quality) e.setQuality(quality);
  e.setParams(params);
  const n = Math.round(sec * fs), L = new Float32Array(n), R = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = [...events].sort((a, b) => a[0] - b[0]);
  let k = 0;
  for (let s = 0; s < n; s += bl) {
    for (; k < ev.length && ev[k][0] * fs <= s; k++) {
      const [, what, key, v] = ev[k];
      if (what === 'on') e.noteOn(key, v); else if (what === 'off') e.noteOff(key);
      else if (what === 'sustain') e.setSustain(v); else if (what === 'pressure') e.handle({ type: 'pressure', key, value: v });
      else if (what === 'slide') e.handle({ type: 'slide', key, value: v }); else if (what === 'params') e.setParams(v);
    }
    e.process(bL, bR, bl);
    L.set(bL.subarray(0, Math.min(bl, n - s)), s); R.set(bR.subarray(0, Math.min(bl, n - s)), s);
    watch?.(e, (s + bl) / fs);
  }
  return { L, R, e };
}
const render = (key, params, vel, sec) => play(params, sec, [[0, 'on', key, vel]]).L;
// Amplitude of frequency f in x[a, b) (Hann-windowed Goertzel).
function tone(x, f, a, b, fs = FS) {
  const w = (2 * Math.PI * f) / fs; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
const rms = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };

// A clean note for the physics: linear unless asked, no neighbours or skirt, no tuner's errors.
const LIN = { rise: 0, coupling: 0, wall: 0, accuracy: 0, letRing: true };

console.log('physics');
test('simply supported plate: ω ∝ (i/a)² + (j/b)², so at a/b = √2 modes (1,1), (2,1), (1,2) are 1 : 2 : 3', () => {
  for (const r of [1, 1.3, 2]) for (const [i, j] of [[2, 1], [1, 2], [3, 1], [2, 2], [3, 3]]) {
    const a = r, b = 1, w = (m, n) => (m / a) ** 2 + (n / b) ** 2; // Leissa, Vibration of Plates, eq. 4.21
    assert.ok(Math.abs(M.plateRatio(i, j, r) - w(i, j) / w(1, 1)) < 1e-12, `(${i},${j}) at r = ${r}`);
  }
  const r = Math.SQRT2;
  assert.ok(Math.abs(M.plateRatio(2, 1, r) - 2) < 1e-12 && Math.abs(M.plateRatio(1, 2, r) - 3) < 1e-12);
  assert.ok(Math.abs(M.plateRatio(2, 2, 1.7) - 4) < 1e-12, '(2,2) is always the double octave');
});
test('mode shapes: orthonormal half-sines; a centre strike leaves every mode with an even index silent', () => {
  const N = 120;
  for (const [a, b] of [[[1, 1], [1, 1]], [[1, 1], [2, 1]], [[2, 1], [1, 2]], [[2, 1], [2, 1]], [[3, 1], [1, 3]]]) {
    let s = 0;
    for (let u = 0; u < N; u++) for (let v = 0; v < N; v++) { const x = -1 + (2 * u + 1) / N, y = -1 + (2 * v + 1) / N; s += M.shape(...a, x, y) * M.shape(...b, x, y); }
    s *= 4 / (N * N); // ∫∫ over [−1, 1]², which is 1 for a product of two half-sines squared
    assert.ok(Math.abs(s - (a.join() === b.join() ? 1 : 0)) < 1e-6, `<${a}|${b}> = ${s}`);
  }
  for (const [i, j] of [[2, 1], [1, 2], [2, 2], [4, 1]]) assert.ok(Math.abs(M.shape(i, j, 0, 0)) < 1e-12);
  assert.ok(Math.abs(M.shape(1, 1, 0, 0) - 1) < 1e-12);
});
test('tuning: the tuner puts the octave and twelfth (or double octave) on target; untuned, the plate decides', () => {
  for (const key of [33, 60, 90]) {
    const f1 = keyFreq(key);
    let m = M.noteModes(key, P({ accuracy: 0 }));
    assert.ok(Math.abs(cents(m[0].f, f1)) < 1e-9 && Math.abs(cents(m[1].f, 2 * f1)) < 1e-9 && Math.abs(cents(m[2].f, 3 * f1)) < 1e-9, `${key}: 1 : 2 : 3`);
    m = M.noteModes(key, P({ accuracy: 0, tuning: 'double' }));
    assert.ok(Math.abs(cents(m[2].f, 4 * f1)) < 1e-9, `${key}: 1 : 2 : 4`);
    m = M.noteModes(key, P({ tuning: 'raw', aspect: 1.3 }));
    assert.ok(Math.abs(m[1].f / f1 - (4 + 1.69) / 2.69) < 1e-9 && Math.abs(m[2].f / f1 - (1 + 4 * 1.69) / 2.69) < 1e-9, `${key}: as sunk`);
    m = M.noteModes(key, P({ accuracy: 5 }));
    assert.ok(Math.abs(cents(m[1].f, 2 * f1)) <= 5 + 1e-9 && Math.abs(cents(m[2].f, 3 * f1)) <= 5 + 1e-9, `${key}: within ±5 ¢`);
  }
});
test('every key\'s fundamental is on equal-tempered pitch (A0–C8), and its modes are listed tuned three first', () => {
  for (let key = 21; key <= 108; key++) {
    const m = M.noteModes(key, P());
    assert.ok(Math.abs(cents(m[0].f, keyFreq(key))) < 1e-9, `${key}`);
    assert.deepEqual(m.slice(0, 3).map((x) => [x.i, x.j]), [[1, 1], [2, 1], [1, 2]]);
    for (let i = 4; i < m.length; i++) assert.ok(m[i].f >= m[i - 1].f && m[i].f < 18000);
  }
});
test('the keyboard\'s tuning moves each note, and the pan\'s own tuning stays over it: at A = 415 Hz, and in ¼-comma meantone (E4 −3.42 ¢, C4 +10.26 ¢), 1 : 2 : 3 (or 1 : 2 : 4) on the tuned note, which sounds there (within 0.5 ¢)', () => {
  for (const [key, o, c] of [[69, { pitch: 415 }, cents(415, 440)], [64, { temperament: 'meantone' }, -3.42], [60, { temperament: 'meantone' }, 10.26]]) {
    const f1 = keyFreq(key) * 2 ** (c / 1200);
    let m = M.noteModes(key, P({ accuracy: 0, ...o }));
    assert.ok(Math.abs(cents(m[0].f, f1)) < 0.01 && Math.abs(m[1].f / m[0].f - 2) < 1e-12 && Math.abs(m[2].f / m[0].f - 3) < 1e-12, `${key}: 1 : 2 : 3`);
    m = M.noteModes(key, P({ accuracy: 0, tuning: 'double', ...o }));
    assert.ok(Math.abs(m[2].f / m[0].f - 4) < 1e-12, `${key}: 1 : 2 : 4`);
    // a soft stroke: the plate's stretching makes a hard one a few cents sharp
    const x = render(key, P({ ...LIN, ...o }), 0.3, 0.6), a = 4800, b = 4800 + 16384;
    let lo = f1 * 2 ** (-10 / 1200), hi = f1 * 2 ** (10 / 1200); // the strongest frequency within ±10 ¢ (golden section)
    for (let it = 0; it < 40; it++) { const m1 = hi - 0.618 * (hi - lo), m2 = lo + 0.618 * (hi - lo); if (tone(x, m1, a, b) > tone(x, m2, a, b)) hi = m2; else lo = m1; }
    assert.ok(Math.abs(cents((lo + hi) / 2, f1)) < 0.5, `${key}: sounds ${cents((lo + hi) / 2, f1).toFixed(2)} ¢ from its tuned note`);
  }
});
test('Hertz contact: the stick\'s contact time goes as v^(−1/5); a half-sine pulse has its first zero at 1.5/τ', () => {
  const f1 = keyFreq(60), t1 = M.contact(0.7, f1, 1), t2 = M.contact(0.7, f1, 1 / 32);
  assert.ok(Math.abs(t1 - 0.7e-3) < 1e-12 && Math.abs(t2 / t1 - 2) < 1e-9, `${t1}, ${t2}`);
  assert.ok(Math.abs(M.contact(0.7, 4 * f1, 1) / t1 - 0.5) < 1e-9, 'a note two octaves up is stiffer: half the contact');
  // 1–2 ms on a tenor pan (Rossing, Hampton & Hansen, Physics Today, March 1996): so on its lowest octave, struck at medium strength
  for (const key of [60, 66, 72]) { const t = 1000 * M.contact(DEFAULTS.contact, keyFreq(key), 0.4); assert.ok(t > 0.98 && t < 2, `${key}: ${t.toFixed(2)} ms`); }
  const tau = 1e-3;
  assert.ok(M.pulse(1.5 / tau, tau) < 1e-9 && Math.abs(M.pulse(1, tau) - 1) < 1e-5 && Math.abs(M.pulse(0.5 / tau, tau) - Math.PI / 4) < 1e-9);
});
test('the skirt: a short one loses the low partials (front and back cancel), a long one passes them', () => {
  assert.ok(Math.abs(M.skirt(33, 1) - 0.86) < 1e-12 && Math.abs(M.skirt(90, 1) - 0.14) < 1e-12, 'bass 86 cm, tenor 14 cm');
  // the back's path is the skirt and the drum's radius (28 cm) longer: |1 − e^(−ikd)| / 2 ≈ kd / 2
  const L = 0.14, d = L + 0.28, k = (f) => (2 * Math.PI * f * d) / 343;
  assert.ok(Math.abs(M.radiation(20, L) / (k(20) / 2) - 1) < 0.01, 'small kd: a dipole, ∝ f');
  assert.ok(M.radiation(20000, L) > 0.99, 'large kd: everything');
  for (let f = 50; f < 5000; f *= 1.3) assert.ok(M.radiation(f * 1.3, L) > M.radiation(f, L));
});
test('the skirt: a ring of 18-gauge steel 57 cm across, whose n-th inextensional mode is (h/2πR²)√(E/12ρ(1 − ν²))·n(n² − 1)/√(n² + 1), and whose 15th is the 830 Hz Hansen & Rossing measured', () => {
  const f0 = (1.2e-3 / (2 * Math.PI * 0.28 ** 2)) * Math.sqrt(200e9 / (12 * 7850 * (1 - 0.09)));
  for (const n of [2, 3, 10, 41]) assert.ok(Math.abs(M.ringFreq(n) / (f0 * n * (n * n - 1) / Math.sqrt(n * n + 1)) - 1) < 1e-12, `n = ${n}`);
  assert.ok(Math.abs(M.ringFreq(15) / 830 - 1) < 0.01, `n = 15: ${M.ringFreq(15).toFixed(1)} Hz`);
  // round the drum: by fifths C, G, D, … 30° apart; chromatic C, C♯, D, …
  assert.ok(Math.abs(M.azimuth(67, 'fifths') - Math.PI / 6) < 1e-12 && Math.abs(M.azimuth(62, 'fifths') - Math.PI / 3) < 1e-12);
  assert.ok(Math.abs(M.azimuth(61, 'chromatic') - Math.PI / 6) < 1e-12 && M.azimuth(72, 'fifths') === 0);
});
test('fourths and fifths: C4\'s neighbours share its partials; chromatic neighbours share none', () => {
  const nb = M.neighbours(60, 'fifths').map((n) => n.key).sort((a, b) => a - b);
  assert.deepEqual(nb, [53, 55, 65, 67, 72, 48, 77, 79].sort((a, b) => a - b));
  const shared = (layout) => {
    let best = 0;
    const own = M.noteModes(60, P({ accuracy: 0 })).slice(0, 3).map((m) => m.f);
    for (const { key } of M.neighbours(60, layout)) for (const m of M.noteModes(key, P({ accuracy: 0 })).slice(0, 3))
      for (const f of own) if (Math.abs(cents(m.f, f)) < 5) best++;
    return best;
  };
  // G4's octave and G5 on C4's twelfth (−2 ¢: the equal-tempered fifth), C5 on its octave, C3's
  // octave on its fundamental, F3's twelfth on its octave
  assert.ok(shared('fifths') === 5, `fifths: ${shared('fifths')} shared partials`);
  const g4 = M.noteModes(67, P({ accuracy: 0 }))[1].f, c4 = M.noteModes(60, P({ accuracy: 0 }))[2].f;
  assert.ok(Math.abs(cents(g4, c4) + 1.955) < 0.01, `G4's octave vs C4's twelfth: ${cents(g4, c4).toFixed(3)} ¢`);
  assert.equal(shared('chromatic'), 2, 'chromatic: only the octave rings (C3, C5)');
});

console.log('the dome (nonlinear)');
// A note's modes, sample by sample (displacements in thicknesses), for a note struck at the
// centre unless asked: the octave and the third partial get nothing from the stick there.
function trace(params, key, vel, sec, modes = 3) {
  const e = new SteelPanEngine(FS);
  e.setParams(params);
  e.noteOn(key, vel);
  const n = Math.round(sec * FS), x = Array.from({ length: modes }, () => []), a = new Float32Array(1), b = new Float32Array(1);
  for (let s = 0; s < n; s++) { for (let p = 0; p < modes; p++) x[p].push(e.displacement(key, p)); e.process(a, b, 1); }
  return { x, e };
}
const CENTRE = { ...LIN, along: 0, across: 0, t60: 8, damping: 0 };
test('flat notes stay linear: struck at the centre, no octave appears', () => {
  const { x } = trace(P(CENTRE), 60, 1, 0.1);
  const a0 = Math.max(...x[0].map(Math.abs)), a1 = Math.max(...x[1].map(Math.abs));
  assert.ok(a1 < 1e-12 * a0, `octave ${a1} vs fundamental ${a0}`);
});
test('a 1 : 2 internal resonance: the octave grows as g a² t / 4ω₂ (the secular term), so ∝ a²', () => {
  const rise = 3, g = M.kRise * rise, w0 = 2 * Math.PI * keyFreq(60), w1 = 2 * w0, t = 0.008;
  for (const vel of [0.05, 0.1]) {
    const { x, e } = trace(P({ ...CENTRE, rise }), 60, vel, t);
    void e;
    const a = Math.max(...x[0].slice(0, 200).map(Math.abs));
    // x₂'' + ω₂² x₂ = −g ω₁² x₁² with x₁ = a cos ω₁t: resonant forcing g ω₁² a²/2 at ω₂ = 2ω₁
    const want = (g * w0 * w0 * a * a * t) / (4 * w1);
    const got = Math.max(...x[1].slice(-Math.round(FS / keyFreq(60))).map(Math.abs));
    assert.ok(Math.abs(got / want - 1) < 0.05, `vel ${vel}: octave ${got.toExponential(3)}, theory ${want.toExponential(3)}`);
  }
});
test('the dome\'s ladder: every pair of a note\'s modes whose sum tone lands on a third is coupled to it (1 + 1 → 2, 1 + 2 → 3, 2 + 2 → 4, 3 + 3 → 6, ...), and only those', () => {
  const key = 55, Q = P({ accuracy: 0 }), m = M.noteModes(key, Q), t = M.triples(key, Q), f1 = m[0].f;
  const has = (i, j, k) => t.some((u) => u.i === Math.min(i, j) && u.j === Math.max(i, j) && u.k === k);
  for (const u of t) assert.ok(Math.abs(m[u.i].f + m[u.j].f - m[u.k].f) < M.kWindow * m[u.k].f, `${u.i} + ${u.j} → ${u.k}`);
  let n = 0;
  for (let i = 0; i < m.length; i++) for (let j = i; j < m.length; j++) for (let k = 0; k < m.length; k++) if (k !== i && k !== j && Math.abs(m[i].f + m[j].f - m[k].f) < M.kWindow * m[k].f) n++;
  assert.equal(t.length, n, 'every resonant triple, once');
  const near = (r) => m.findIndex((q) => Math.abs(q.f / f1 - r) < 0.01);
  assert.ok(has(0, 0, 1) && has(0, 1, 2) && has(1, 1, near(4)) && has(0, 2, near(4)) && has(2, 2, near(6.03)), 'the ladder 1, 2, 3, 4, 6');
  assert.ok(!t.some((u) => u.i === 1 && u.j === 1 && u.k === 2), 'twelfth-tuned: 2 + 2 is not 3');
  const d = M.triples(key, P({ accuracy: 0, tuning: 'double' }));
  assert.ok(d.some((u) => u.i === 1 && u.j === 1 && u.k === 2), 'double-octave-tuned: 2 + 2 → 4 on the third partial');
  // the stretching grows with the slopes: 1 for 1 + 1 → 2, (2 + 2√2·√2)/(1 + 2√2) = 2 for 2 + 2 → 4
  assert.ok(Math.abs(t.find((u) => u.i === 0 && u.j === 0 && u.k === 1).c - 1) < 1e-12);
  assert.ok(Math.abs(t.find((u) => u.i === 1 && u.j === 1 && u.k === near(4) && Math.abs(m[u.k].f / f1 - 4) < 1e-9).c - 2) < 1e-12);
  for (let q = 1; q < t.length; q++) assert.ok(Math.max(t[q].j, t[q].k) >= Math.max(t[q - 1].j, t[q - 1].k), 'sorted by their highest mode');
});
test('the dome exchanges energy, it does not make it: Σ ½(ẋ² + ω²x²) + V over all twelve modes conserved (times e^(2σt))', () => {
  const params = P({ ...CENTRE, rise: 6, along: 0.3, across: 0.2 }), key = 60;
  const m = M.noteModes(key, params), n = m.length, t = M.triples(key, params);
  const { x } = trace(params, key, 1, 0.07, n);
  const w = m.map((q) => 2 * Math.PI * q.f), sigma = m[0].sigma, s = w.map((v) => Math.sin(v / FS) / v);
  const g = M.kRise * params.rise * w[0] * w[0], gam = M.kHarden;
  const energy = (k) => {
    // a mode's velocity from its neighbouring samples, exact for a sinusoid
    const X = x.map((y) => y[k]), V = x.map((y, p) => (y[k + 1] - y[k - 1]) / (2 * s[p]));
    let Q = 0;
    for (let p = 0; p < n; p++) Q += (w[p] / w[0]) ** 2 * X[p] ** 2;
    let E = 0.25 * gam * w[0] ** 2 * Q * Q;
    for (const u of t) E += g * u.c * X[u.i] * X[u.j] * X[u.k];
    for (let p = 0; p < n; p++) E += 0.5 * (V[p] ** 2 + w[p] ** 2 * X[p] ** 2);
    return E * Math.exp((2 * sigma * k) / FS);
  };
  // averaged over a period of the fundamental (the damping's ripple)
  const per = Math.round(FS / keyFreq(key)), avg = (k) => { let a = 0; for (let i = 0; i < per; i++) a += energy(k + i); return a / per; };
  const E0 = avg(10), share = (k, p) => 0.5 * w[p] ** 2 * Math.max(...x[p].slice(k, k + per).map((v) => v * v));
  for (const k of [600, 1200, 2000, 2800]) assert.ok(Math.abs(avg(k) / E0 - 1) < 0.002, `t = ${(k / FS * 1000).toFixed(1)} ms: E/E0 = ${(avg(k) / E0).toFixed(5)}`);
  assert.ok(share(2000, 0) < 0.5 * share(10, 0), 'and the modes above really took energy from the fundamental');
});
test('the harder the stroke, the brighter, and the dome is what does it: the upper harmonics\' share of the sound, over a flat note\'s, grows with velocity', () => {
  const key = 60, f = keyFreq(key), a = Math.round(0.03 * FS), b = Math.round(0.15 * FS);
  const share = (o, vel) => {
    const x = render(key, P({ ...CENTRE, ...o }), vel, 0.16);
    let up = 0;
    for (let h = 2; h <= 8; h++) up += tone(x, h * f, a, b) ** 2;
    return dB(Math.sqrt(up) / tone(x, f, a, b));
  };
  // (flat, the stick alone: its shorter contact on a harder stroke brightens it a little too)
  const dome = [0.1, 0.3, 0.5].map((vel) => share({ rise: 3 }, vel) - share({ rise: 0 }, vel));
  assert.ok(dome[0] < dome[1] && dome[1] < dome[2] && dome[2] > 15, `the dome's harmonics over a flat note's: ${dome.map((d) => d.toFixed(1)).join(', ')} dB`);
});
// Monteil, Thomas & Touzé (Applied Acoustics 89, 2015) struck a G3 note at its centre and followed the
// accelerations of its harmonics (their Fig. 22), and fitted a 1 : 2 : 4 model to it (eq. 4 and
// table 4: three oscillators, coefficients in ω₀² per mm), which they start with the fundamental alone
// displaced by 0.15 mm (mezzo-piano) or 0.65 mm (forte), on a note half a millimetre thick. Here it is
// integrated on its own (leapfrog): each harmonic's peak acceleration over the fundamental's, and when.
function monteil(w10) {
  const w0 = 2 * Math.PI * 197, W = [197.1, 389.2, 788.6].map((f) => 2 * Math.PI * f), Z = [0.0045, 0.001, 0.001], dt = 1 / 400000;
  const x = [w10, 0, 0], v = [0, 0, 0], peak = [0, 0, 0], at = [0, 0, 0];
  for (let n = 0; n < 0.3 / dt; n++) {
    const F = [0.24 * x[0] * x[1], 0.34 * x[0] ** 2 + 0.88 * x[1] * x[2], 0.53 * x[1] ** 2];
    for (let k = 0; k < 3; k++) v[k] -= dt * (w0 * w0 * F[k] + W[k] ** 2 * x[k] + 2 * Z[k] * W[k] * v[k]);
    for (let k = 0; k < 3; k++) { x[k] += dt * v[k]; const a = Math.hypot(x[k], v[k] / W[k]) * W[k] ** 2; if (a > peak[k]) { peak[k] = a; at[k] = n * dt; } }
  }
  return { ratio: peak.map((a) => a / peak[0]), at };
}
test('a struck G3 note\'s harmonics against the measured one (Monteil, Thomas & Touzé 2015), in accelerations: mezzo-piano, the fundamental and the octave hold most of it and the octave lags; forte, the octave reaches 4 × the fundamental; and each harmonic peaks as high (within 7 dB) and as late (within 45 %) as in the model they fitted', () => {
  const key = 55, strike = (o, vel) => {
    const params = P({ along: 0, across: 0, letRing: true, ...o }), m = M.noteModes(key, params), four = m.map((q, p) => [q.f / m[0].f, p]).filter(([r]) => Math.abs(r - 4) < 0.1).map(([, p]) => p), out = [];
    assert.equal(four.length, 2, 'the plate\'s pair at the double octave');
    play(params, 0.3, [[0, 'on', key, vel]], { watch: (e, t) => { const a = (p) => (m[p].f / m[0].f) ** 2 * e.amplitude(key, p); out.push({ t, a: [a(0), a(1), Math.hypot(...four.map(a))] }); } });
    return out;
  };
  const top = (s, k) => s.reduce((b, q) => (q.a[k] > b.a[k] ? q : b));
  // as measured, on the whole pan (each harmonic's highest, and at one moment)
  const mp = strike({}, 0.25), f = strike({}, 1), early = f.filter((q) => q.t < 0.1);
  assert.ok(Math.abs(mp[0].a[0] - 0.3) < 0.05 && Math.abs(f[0].a[0] - 1.25) < 0.15, `0.3 and 1.3 thicknesses: ${mp[0].a[0].toFixed(2)}, ${f[0].a[0].toFixed(2)}`);
  assert.ok(top(mp, 2).a[2] < 0.5 * top(mp, 1).a[1] && top(mp, 1).t > 0.03, `mezzo-piano: the double octave ${dB(top(mp, 2).a[2] / top(mp, 1).a[1]).toFixed(1)} dB from the octave, which peaks at ${(1000 * top(mp, 1).t).toFixed(0)} ms`);
  const lead = Math.max(...early.map((q) => q.a[1] / q.a[0]));
  assert.ok(lead > 2.8 && lead < 5.7, `forte: the octave reaches ${lead.toFixed(1)} × the fundamental`);
  assert.ok(early.some((q) => q.a[2] > q.a[0]), 'and the double octave matches the fundamental');
  // the note alone against their model
  for (const [vel, w10] of [[0.25, 0.15], [1, 0.65]]) {
    const s = strike({ coupling: 0, wall: 0, accuracy: 0 }, vel), want = monteil(w10);
    for (const k of [1, 2]) {
      const q = top(s, k), d = dB(q.a[k] / top(s, 0).a[0] / want.ratio[k]), late = q.t / want.at[k];
      assert.ok(Math.abs(d) < 7 && late > 0.55 && late < 1.45, `velocity ${vel}, harmonic ${2 * k}: ${d.toFixed(1)} dB from the model's, at ${(1000 * q.t).toFixed(0)} ms (${(1000 * want.at[k]).toFixed(0)})`);
    }
  }
});
test('the upper modes die faster, as measured on a G3 and an F3 note (Monteil, Thomas & Touzé 2015, Figs. 6 and 7): σ ∝ f^0.42 through the modes at their octave and double octave, f^0.67 with those above; and the two notes\' ring times', () => {
  // [Hz, damping ratio], the fundamental first
  const G3 = [[197.5, 0.0049], [389.7, 0.0021], [397.5, 0.0053], [788.8, 0.0009], [799.1, 0.0012]], F3 = [[172.2, 0.0045], [341.2, 0.0031], [357.5, 0.0058], [686.2, 0.0032], [705, 0.0038]];
  const above = [[[1155, 0.0013], [1523, 0.0024], [1530, 0.0017]], [[868.8, 0.006], [878.8, 0.0024], [1115, 0.01], [1581, 0.003]]];
  const slope = (notes) => { let xy = 0, xx = 0; for (const [[f1, z1], ...rest] of notes) for (const [f, z] of rest) { const x = Math.log(f / f1); xy += x * Math.log((f * z) / (f1 * z1)); xx += x * x; } return xy / xx; };
  const low = slope([G3, F3]), all = slope([[...G3, ...above[0]], [...F3, ...above[1]]]);
  assert.ok(DEFAULTS.damping > low && DEFAULTS.damping < all, `measured ${low.toFixed(2)} and ${all.toFixed(2)}, default ${DEFAULTS.damping}`);
  const m = M.noteModes(55, P());
  for (const q of m) assert.ok(Math.abs(q.sigma / m[0].sigma - (q.f / m[0].f) ** DEFAULTS.damping) < 1e-9);
  // at low level (their Fig. 6) the two ring for 1.14 and 1.42 s; in the fits to louder motion (tables 4 and 5: ζ 0.0045 and 0.003), 1.24 and 2.13
  const t60 = (f, z) => Math.log(1000) / (2 * Math.PI * f * z);
  assert.ok(M.ringTime(55, DEFAULTS.t60) < 1.35 * t60(197.1, 0.0045) && M.ringTime(53, DEFAULTS.t60) > t60(172.2, 0.0045) && M.ringTime(53, DEFAULTS.t60) < t60(171.7, 0.003), `G3 ${M.ringTime(55, DEFAULTS.t60).toFixed(2)} s, F3 ${M.ringTime(53, DEFAULTS.t60).toFixed(2)} s`);
});

console.log('engine');
test('the sound is on the model\'s modes: fundamental, octave, twelfth', () => {
  for (const key of [45, 69]) {
    const x = render(key, P({ ...LIN }), 0.7, 1), f1 = keyFreq(key), a = 4800, b = 4800 + 16384;
    assert.ok(tone(x, f1, a, b) > 30 * tone(x, f1 * 1.06, a, b), `${key}: fundamental stands out`);
    for (const r of [2, 3]) assert.ok(tone(x, r * f1, a, b) > 10 * tone(x, r * f1 * 1.03, a, b), `${key}: partial ${r}`);
  }
});
test('decay: the fundamental falls 60 dB in the ring time, which goes as 1/√f', () => {
  for (const key of [48, 72]) {
    const t60 = M.ringTime(key, 2), x = render(key, P({ ...LIN, t60: 2, along: 0, across: 0 }), 0.5, 1.4), f = keyFreq(key), W = 8192;
    const db = dB(tone(x, f, 4800 + FS, 4800 + FS + W) / tone(x, f, 4800, 4800 + W));
    assert.ok(Math.abs(db - -60 / t60) < 0.7, `${key}: ${db.toFixed(2)} dB in 1 s; T60 ${t60.toFixed(2)} s means ${(-60 / t60).toFixed(2)}`);
  }
  assert.ok(Math.abs(M.ringTime(72, 2) / M.ringTime(48, 2) - 0.5) < 1e-9);
});
test('neighbours sing along in fourths and fifths, not when laid out chromatically', () => {
  const along = (layout) => {
    let best = 0, who = 0;
    play(P({ letRing: true, layout, coupling: 0.004 }), 0.5, [[0, 'on', 60, 0.8]], { watch: (e) => {
      for (const { key } of M.neighbours(60, layout)) for (let p = 0; p < 3; p++) { const a = e.amplitude(key, p); if (a > best) { best = a; who = key; } }
    } });
    return { best, who };
  };
  const f = along('fifths'), c = along('chromatic');
  assert.ok(f.best > 0.01, `fifths: neighbour ${f.who} reaches ${f.best.toExponential(2)} h`);
  // chromatic: C5 and C3 (radial) still share the octave; the ring's own neighbours share nothing
  const ring = (layout) => { let best = 0; play(P({ letRing: true, layout, coupling: 0.004 }), 0.5, [[0, 'on', 60, 0.8]], { watch: (e) => { for (const k of layout === 'fifths' ? [55, 67] : [59, 61]) for (let p = 0; p < 3; p++) best = Math.max(best, e.amplitude(k, p)); } }); return best; };
  assert.ok(dB(ring('fifths') / Math.max(ring('chromatic'), 1e-12)) > 30, `ring neighbours: fifths ${ring('fifths').toExponential(2)}, chromatic ${ring('chromatic').toExponential(2)}`);
});
// Two notes in tune, tied by one spring: V = ½K(xₐ − x_b)², K = κωₐω_b√(mₐm_b). Moving together (a share
// mₐ / (mₐ + m_b) of what a was given) they don't stretch it and keep their pitch; moving apart they are
// higher by ½κ(r + 1/r), r = √(mₐ/m_b). So the motion passes to b and back at the difference.
test('an octave pair in tune beats as two pendulums on a spring do: C1\'s octave and the C2 beside it (κ = 2 %) trade their motion 1.44 times a second; C2, 2.5 times lighter (L ∝ f^(−2/3), Rossing et al. 1996), swings 1.43 × as far as C1\'s octave did', () => {
  const kappa = 0.02, key = 24, params = P({ ...LIN, coupling: kappa, damping: 0, t60: 8, fullRange: true, contact: 1 }), f = keyFreq(36), sigma = Math.log(1000) / M.ringTime(key, 8), sb = Math.log(1000) / M.ringTime(36, 8);
  const mass = 2 ** (4 / 3), r = Math.sqrt(mass), beat = f * (Math.sqrt(1 + kappa * (r + 1 / r)) - 1);
  assert.ok(Math.abs(M.noteMass(key) / M.noteMass(36) - mass) < 1e-9 && Math.abs(beat - 1.44) < 0.01);
  let a0 = 0, off = 0, n = 0;
  play(params, 0.69, [[0, 'on', key, 0.1]], { watch: (e, t) => { // over one whole beat
    const up = Math.exp(((sigma + sb) / 2) * t), s2 = Math.sin(Math.PI * beat * t) ** 2;
    a0 ||= up * e.amplitude(key, 1);
    const a = (up * e.amplitude(key, 1)) / a0, b = (up * e.amplitude(36, 0)) / a0; // the two pendulums' envelopes, a's from 1
    off += (a - Math.sqrt(1 - (4 * mass * s2) / (mass + 1) ** 2)) ** 2 + (b - (2 * mass * Math.sqrt(s2)) / (mass + 1)) ** 2; n += 2;
  } });
  assert.ok(Math.sqrt(off / n) < 0.03, `${Math.sqrt(off / n).toFixed(4)} (rms, of C1's octave as struck) from the pendulums' envelopes`);
  // a G3 note's octave and the G4 beside it, measured at 390 and 397.8 Hz (Monteil, Touzé & Thomas 2012): within what the knob reaches
  assert.ok((2 * (397.8 - 390)) / 393.9 / (r + 1 / r) < GROUPS.flatMap((g) => g.params).find((p) => p.id === 'coupling').max);
});
test('and stays in tune however strongly the notes are tied (as a spring that only their moving apart stretches): the strongest line of each, soft, within 2 ¢ of the key', () => {
  for (const key of [57, 60, 67, 76]) for (const coupling of [0.005, 0.02]) {
    const x = render(key, P({ ...LIN, coupling }), 0.3, 1.2), f1 = keyFreq(key);
    let best = 0, at = 0;
    for (let c = -30; c <= 30; c += 0.25) { const a = tone(x, f1 * 2 ** (c / 1200), 0, x.length); if (a > best) { best = a; at = c; } }
    assert.ok(Math.abs(at) < 2, `${key} at ${coupling}: ${at} ¢`);
  }
});
test('neighbours sing along with the upper modes too: C4\'s double octave sets C5\'s octave ringing (no dome, so no tuned mode of C4 is near it and C5 cannot make it)', () => {
  let best = 0;
  play(P({ ...LIN, coupling: 0.004, contact: 0.7 }), 0.3, [[0, 'on', 60, 0.8]], { watch: (e) => { best = Math.max(best, e.amplitude(72, 1)); } });
  assert.ok(best > 1e-3, `C5's octave: ${best.toExponential(2)} thickness`);
});
test('the skirt takes a partial in tune with one of its modes and leaves the others: G♯4\'s octave (831 Hz, the 15th ring mode at 832) dies sooner, its fundamental (415 Hz, between the 10th and 11th at 367 and 445) does not', () => {
  const key = 68, m = M.noteModes(key, P(LIN)), near = (f) => [...Array(40)].some((_, i) => Math.abs(M.ringFreq(i + 2) - f) < M.kWindow * M.ringFreq(i + 2));
  assert.ok(near(m[1].f) && !near(m[0].f), 'the octave is near a ring mode, the fundamental is not');
  const at = (wall, p) => { let a = 0; play(P({ ...LIN, wall, damping: 0 }), 0.4, [[0, 'on', key, 0.8]], { watch: (e, t) => { if (t <= 0.4) a = e.amplitude(key, p); } }); return a; };
  const oct = dB(at(0.005, 1) / at(0, 1)), fund = dB(at(0.005, 0) / at(0, 0));
  assert.ok(oct < -6, `the octave after 0.4 s: ${oct.toFixed(1)} dB with the skirt`);
  assert.ok(Math.abs(fund) < 0.1, `the fundamental: ${fund.toFixed(2)} dB`);
  const { e } = play(P({ letRing: true }), 0.3, [[0, 'on', key, 0.8]]);
  assert.ok(e.wallEnergy() > 0, 'the skirt rings');
  e.allNotesOff();
  assert.equal(e.wallEnergy(), 0, 'and Panic stills it');
});
// (with the skirt still: no hand is laid on that, and what it took of the note it gives back, some 45 dB down)
test('a hand on the note: key-up mutes it; Let notes ring and the sustain pedal keep it', () => {
  const key = 60, ev = [[0, 'on', key, 0.7], [0.2, 'off', key]], a = Math.round(0.21 * FS), b = Math.round(0.6 * FS), c = Math.round(0.7 * FS);
  const drop = (o, extra = []) => { const x = play(P({ wall: 0, ...o }), 0.7, [...ev, ...extra]).L; return dB(rms(x, b, c) / rms(x, a, a + 2400)); };
  assert.ok(drop({}) < -45, `muted: ${drop({}).toFixed(1)} dB`);
  assert.ok(drop({ letRing: true }) > -25, `let ring: ${drop({ letRing: true }).toFixed(1)} dB`);
  assert.ok(drop({}, [[0, 'sustain', 0, true]]) > -25, 'sustain pedal');
});
const same = (x, y, what) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) assert.fail(`${what}: sample ${i} differs`); };
test('a roll: while the key is down the sticks keep striking; a firm press holds the note with its sustainer instead, as hard as it is pressed; a Seaboard\'s finger at rest (up to half) changes nothing, bit for bit', () => {
  const key = 64, ev = [[0, 'on', key, 0.7]], early = (x) => rms(x, 0, 4800), late = (x) => rms(x, Math.round(1.4 * FS), Math.round(1.5 * FS));
  const still = play(P({ letRing: true }), 1.5, ev).L, rolled = play(P({ letRing: true, roll: 0.6 }), 1.5, ev).L;
  const pressed = play(P({ letRing: true }), 1.5, [...ev, [0.05, 'pressure', key, 0.3], [0.2, 'pressure', key, 0.5]]).L;
  assert.ok(dB(late(still) / early(still)) < -30, `no roll: ${dB(late(still) / early(still)).toFixed(1)} dB after 1.4 s`);
  assert.ok(dB(late(rolled) / early(rolled)) > -12, `roll: ${dB(late(rolled) / early(rolled)).toFixed(1)} dB`);
  same(pressed, still, 'pressure on the key');
  same(play(P({ letRing: true }), 1.5, [...ev, [0.05, 'pressure', -1, 0.5]]).L, still, 'pressure on the channel');
  // a firm press holds the note (a driver coil under it): it keeps sounding, as hard as it is
  // pressed past half way, and rings away when the press does
  for (const k of [key, -1]) {
    const firm = play(P({ letRing: true }), 1.5, [...ev, [0.1, 'pressure', k, 1]]).L;
    assert.ok(dB(late(firm) / early(firm)) > -12, `a firm press ${k < 0 ? 'on the channel' : 'on the key'}: ${dB(late(firm) / early(firm)).toFixed(1)} dB after 1.4 s`);
  }
  // half as hard past rest: about 6 dB softer on a note alone; on the pan, whose notes share it, softer on every key
  const held = (o, k, v) => late(play(P({ letRing: true, ...o }), 1.5, [[0, 'on', k, 0.7], [0.1, 'pressure', k, v]]).L);
  const gain = dB(held({ coupling: 0, wall: 0 }, key, 1) / held({ coupling: 0, wall: 0 }, key, 0.75));
  assert.ok(gain > 3 && gain < 9, `pressed half as hard past rest: ${gain.toFixed(1)} dB softer`);
  for (const k of [48, 56, 64, 72, 80, 88]) { const g = dB(held({}, k, 1) / held({}, k, 0.75)); assert.ok(g > 3, `key ${k}: ${g.toFixed(1)} dB`); }
  const eased = play(P({ letRing: true }), 1.5, [...ev, [0.1, 'pressure', key, 1], [0.5, 'pressure', key, 0]]).L;
  assert.ok(dB(late(eased) / early(eased)) < -30, 'the press let go: it rings away');
  const released = play(P({ letRing: true, roll: 0.6 }), 1.5, [...ev, [0.5, 'off', key]]).L;
  assert.ok(dB(late(released) / early(released)) < -20, 'and a roll stops with the key');
});
// A note's own slide (MPE) is where its sticks land.
test('a note\'s own slide moves its sticks, at the stroke: a lone note slid to x is the note struck at x, bit for bit; slid while it sounds, it rings on as it was; back to none, as never slid', () => {
  const key = 64, ev = [[0, 'on', key, 0.7]];
  for (const x of [0.1, 0.8]) {
    same(play(P({ letRing: true }), 1, [[0, 'slide', key, x], ...ev]).L, play(P({ letRing: true, along: x }), 1, ev).L, `struck at ${x}`);
    same(play(P({ letRing: true }), 1, [...ev, [0.3, 'slide', key, x]]).L, play(P({ letRing: true }), 1, ev).L, `slid to ${x} while it sounds`);
  }
  same(play(P(), 0.6, [[0, 'slide', key, 1], [0, 'slide', key, NaN], ...ev, [0.2, 'slide', 67, 0.4], [0.2, 'slide', 67, NaN], [0.3, 'on', 67, 0.5]]).L,
    play(P(), 0.6, [...ev, [0.3, 'on', 67, 0.5]]).L, 'slid and back');
});
test('stability: each note\'s own press swept every block (its sustainer), with the roll up, on chords at the corners, at 44.1, 48 and 96 kHz', () => {
  for (const fs of [44100, 48000, 96000]) for (const o of [{ roll: 0.5 }, { rise: 10, coupling: 0.01, contact: 0.2, rollRate: 24, roll: 1, letRing: true }]) {
    const keys = [21, 60, 64, 67, 108], ev = keys.map((k) => [0, 'on', k, 1]);
    const { L } = play(P(o), 0.5, ev, { fs, watch: (e, t) => keys.forEach((k, i) => e.handle({ type: 'pressure', key: k, value: 0.5 + 0.5 * Math.sin(t * fs / 128 / (2 + i)) })) });
    let pk = 0;
    for (const v of L) { assert.ok(Number.isFinite(v), `${fs} Hz ${JSON.stringify(o)}: NaN`); pk = Math.max(pk, Math.abs(v)); }
    assert.ok(pk < 4, `${fs} Hz ${JSON.stringify(o)}: peak ${pk.toFixed(2)}`);
  }
});
test('the compass is the steel band\'s, six bass to high tenor (A1–F♯6), with Full range opening A0–C8', () => {
  assert.deepEqual(INSTRUMENT.compass.keys, [33, 90]);
  assert.equal(KEY_LO, 33); assert.equal(KEY_HI, 90);
  assert.deepEqual(INSTRUMENT.range, [21, 108]);
  assert.ok(GROUPS.flatMap((g) => g.params).find((p) => p.id === 'fullRange').def === false);
});
test('output level is sane on every key (peak 0.02 – 1 at full velocity), and no NaN', () => {
  let pk = 0, lo = 1;
  for (let key = 21; key <= 108; key += 3) {
    let p = 0;
    for (const v of render(key, P(), 1, 0.25)) { assert.ok(Number.isFinite(v)); p = Math.max(p, Math.abs(v)); }
    pk = Math.max(pk, p); lo = Math.min(lo, p);
  }
  assert.ok(pk < 1 && lo > 0.01, `peaks ${lo.toFixed(3)} – ${pk.toFixed(3)}`);
});
test('the hardest sticks rolling as fast and as hard as they can on the highest domes, for 2 s: the steel yields (the stretching stops at kYield), and the numbers hold', () => {
  for (const [fs, key, o] of [[44100, 108, {}], [44100, 108, { rise: 8 }], [44100, 84, { wall: 0 }], [44100, 108, { coupling: 0 }], [48000, 96, {}]]) {
    const { L } = play(P({ rise: 10, coupling: 0.01, contact: 0.2, rollRate: 24, roll: 1, letRing: true, ...o }), 2, [[0, 'on', key, 1]], { fs });
    assert.ok(L.every(Number.isFinite), `${fs} Hz, key ${key}, ${JSON.stringify(o)}: NaN`);
  }
});
test('extreme settings at 44.1 and 48 kHz: every preset and corners, chords and rolls, stay finite and bounded', () => {
  let s = 7;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const ps = GROUPS.flatMap((g) => g.params).filter((p) => p.min !== undefined && p.id !== 'volume');
  const combos = [...PRESETS.map((p) => p.p), ...Array.from({ length: 10 }, () => Object.fromEntries(ps.map((p) => [p.id, rnd() < 0.5 ? p.min : p.max])))];
  for (const fs of [44100, 48000]) for (const o of combos) {
    const tuning = ['twelfth', 'double', 'raw'][Math.floor(rnd() * 3)], layout = rnd() < 0.5 ? 'fifths' : 'chromatic';
    const { L, e } = play(P({ tuning, layout, ...o }), 0.5, [[0, 'on', 21, 1], [0, 'on', 60, 1], [0, 'on', 67, 1], [0, 'on', 108, 1], [0.1, 'on', 60, 1], [0.15, 'off', 60]], { fs });
    let pk = 0;
    for (const v of L) { assert.ok(Number.isFinite(v), JSON.stringify(o)); pk = Math.max(pk, Math.abs(v)); }
    assert.ok(pk < 4, `peak ${pk} for ${JSON.stringify(o)}`);
    void e;
  }
});
test('silence after Panic, and the notes go to sleep once rung out', () => {
  const { L, e } = play(P({ letRing: true }), 0.3, [[0, 'on', 60, 1], [0, 'on', 64, 1]]);
  e.allNotesOff();
  const a = new Float32Array(128), b = new Float32Array(128);
  e.process(a, b, 128);
  assert.ok(a.every((v) => v === 0) && e.voiceCount() === 0 && L.length);
  const short = play(P({ t60: 0.2 }), 3, [[0, 'on', 72, 0.5], [0.05, 'off', 72]]).e;
  assert.ok(!short.active(72) && !short.active(79), 'asleep');
});
test('Quality: a stroke rings at most 8 modes at Medium and 6 at Low (all 12 at High), and notes go to sleep sooner; a note keeps its pitch and level', () => {
  const keys = Array.from({ length: 24 }, (_, i) => KEY_LO + ((i * 7) % (KEY_HI - KEY_LO))), work = {};
  for (const [quality, most] of [['high', 12], ['medium', 8], ['low', 6]]) {
    let w = 0, top = 0;
    const { L } = play(P(), 4, keys.map((k, i) => [0.1 * i, 'on', k, 0.8]), { quality, watch: (e) => { for (let k = 21; k <= 108; k++) { const m = e.modes(k); w += m; top = Math.max(top, m); } } });
    assert.ok(L.every(Number.isFinite), `${quality}: NaN`);
    assert.ok(top <= most && (quality !== 'high' || top === 12), `${quality}: ${top} modes`);
    work[quality] = w;
  }
  console.log(`         modes × time at Medium ${((100 * work.medium) / work.high).toFixed(0)} %, Low ${((100 * work.low) / work.high).toFixed(0)} % of High's`);
  assert.ok(work.medium < 0.8 * work.high && work.low < 0.6 * work.high, JSON.stringify(work));
  const line = (x, f, a, b) => { // the strongest line within 1 % of f (golden section)
    let lo = f * 0.99, hi = f * 1.01;
    for (let i = 0; i < 50; i++) { const m1 = hi - 0.618 * (hi - lo), m2 = lo + 0.618 * (hi - lo); if (tone(x, m1, a, b) > tone(x, m2, a, b)) hi = m2; else lo = m1; }
    return (lo + hi) / 2;
  };
  for (const key of [48, 62, 79]) {
    const f = keyFreq(key), at = (quality) => play(P(LIN), 1, [[0, 'on', key, 0.8]], { quality }).L, hi = at('high'), a = 0.1 * FS, b = FS;
    for (const quality of ['medium', 'low']) {
      const x = at(quality), d = dB(rms(x, 0, x.length) / rms(hi, 0, hi.length)), c = cents(line(x, f, a, b), line(hi, f, a, b));
      assert.ok(Math.abs(d) < 1.5 && Math.abs(c) < 0.1, `key ${key} at ${quality}: ${d.toFixed(2)} dB, ${c.toFixed(3)} ¢`);
    }
  }
  const awake = (quality) => { let t = 0; play(P({ letRing: true }), 8, [[0, 'on', 60, 0.8]], { quality, watch: (e, s) => { if (e.active(60)) t = s; } }); return t; };
  assert.ok(awake('low') < awake('high'), 'a note goes to sleep sooner at Low');
});
test('CPU: 10 notes and their neighbours render faster than 5× real time', () => {
  const keys = [48, 52, 55, 60, 64, 67, 71, 72, 76, 79], sec = 2;
  const t0 = performance.now();
  play(P({ letRing: true }), sec, keys.map((k, i) => [i * 0.01, 'on', k, 0.8]));
  const ms = performance.now() - t0;
  assert.ok(ms < (1000 * sec) / 5, `${ms.toFixed(0)} ms for ${sec} s`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
