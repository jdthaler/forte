// Storage ring checks. Run: node test/ring-tests.mjs
//
// The decoherence formulas (the C++ model, through ring-wasm.js) are checked against particles tracked turn by turn,
// radiation damping and its quanta included, and against Meller et al.'s for a ring without damping; the form factor
// against a sampled Gaussian; the plates against the charge a beam draws onto a tube. Then the engine against the
// model: pitch, the harmonics' roll-off, the sidebands, recoherence, the RF voltage, the pickups, the beam's end.

import assert from 'node:assert/strict';
import { PICKUP_SIGMA, PRESS_GAIN, REF_KEY } from '../ring/src/ring-model.js';
import { INSTRUMENT, DEFAULTS, PRESETS } from '../ring/src/ring-instrument.js';
import { wasmModel } from '../ring/src/ring-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq } from '../shared/dsp.js';

const StorageRingEngine = await loadEngine(INSTRUMENT);
const Model = await wasmModel();
const { ringOf, detuning, chromatic, formFactor } = Model;

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const QUIET = { octupole: 0.1, damping: 20, lifetime: 600 }; // the effects a test is not about, out of the way
// deterministic Gaussian numbers
function gauss(seed) {
  let s = seed >>> 0;
  const u = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 0.5) / 4294967296; };
  return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
}

// Render through the engine in 128-sample blocks like the AudioWorklet; events [t, fn(engine)].
function render(params, sec, events) {
  const e = new StorageRingEngine(FS);
  e.setParams(params);
  const n = Math.round(sec * FS), L = new Float32Array(n), R = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = [...events].sort((a, b) => a[0] - b[0]);
  for (let s = 0; s < n; s += bl) {
    while (ev.length && ev[0][0] * FS <= s) ev.shift()[1](e);
    e.process(bL, bR, bl);
    const m = Math.min(bl, n - s);
    L.set(bL.subarray(0, m), s); R.set(bR.subarray(0, m), s);
  }
  return [L, R];
}
const note = (key, params, sec, vel = 0.8, more = []) => render(params, sec, [[0, (e) => e.noteOn(key, vel)], ...more]);
// Amplitude of frequency f in x[a, b) (Hann-windowed Goertzel).
function tone(x, f, a, b) {
  const w = (2 * Math.PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
const rms = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
const sum = ([L, R]) => L.map((v, i) => v + R[i]);
const db = (r) => 20 * Math.log10(r);

console.log('physics');
test('amplitude detuning: without damping it is the Meller formula, and what 40 000 tracked particles do', () => {
  const g = gauss(7), M = 40000, Z = 2.5, mu = 4e-4, q = 0.31;
  const parts = Array.from({ length: M }, () => { const x = g() + Z, p = g(); return { x, p, Q: q + mu * (x * x + p * p) }; });
  for (const N of [50, 200, 500, 1200]) {
    let cx = 0;
    for (const s of parts) { const ph = 2 * Math.PI * s.Q * N; cx += s.x * Math.cos(ph) - s.p * Math.sin(ph); } // z·e^{+i2πQN}
    cx /= M;
    const d = detuning(N, mu, 1e-9, Z), a = 2 * Math.PI * q * N, model = Z * (d.re * Math.cos(a) - d.im * Math.sin(a));
    assert.ok(Math.abs(cx - model) < 0.02 * Z, `N = ${N}: tracked ${cx.toFixed(4)}, formula ${model.toFixed(4)}`);
    const th = 4 * Math.PI * mu * N, u = 1 + th * th, amp = Math.exp((-Z * Z * th * th) / (2 * u)) / u, ph = 2 * Math.atan(th) + (Z * Z * th) / (2 * u);
    assert.ok(Math.hypot(d.re - amp * Math.cos(ph), d.im - amp * Math.sin(ph)) < 1e-4, `N = ${N}: Meller et al. ${amp.toFixed(5)}, model ${Math.hypot(d.re, d.im).toFixed(5)}`);
  }
});
// A kicked, late bunch tracked turn by turn: the RF, the radiation's damping of both oscillations and
// its quanta (which come in fours, mirrored, as 10¹⁰ particles' would even out), and each particle's own
// tune. Returns the centroid (x and p, in σ) on every turn.
function trackBeam({ M = 16000, turns, Z, late = 0, q, Qs, D, mu, damping }) { // damping: τx in turns
  const g = gauss(11), keep = Math.exp(-1 / damping), keepE = Math.exp(-4 / damping), nx = Math.sqrt(1 - keep * keep), ne = Math.sqrt(1 - keepE * keepE);
  const x = new Float64Array(M), p = new Float64Array(M), t = new Float64Array(M), e = new Float64Array(M), out = [];
  const fours = (f) => { for (let i = 0; i < M; i += 4) { const a = g(), b = g(), c = g(), d = g(); for (let k = 0; k < 4; k++) f(i + k, k & 1 ? -a : a, k & 1 ? -b : b, k & 2 ? -c : c, k & 2 ? -d : d); } };
  fours((i, a, b, c, d) => { x[i] = Z + a; p[i] = b; t[i] = late + c; e[i] = d; });
  const w = 2 * Math.PI * Qs;
  for (let n = 0; n <= turns; n++) {
    let cx = 0, cp = 0;
    for (let i = 0; i < M; i++) { cx += x[i]; cp += p[i]; }
    out.push([cx / M, cp / M]);
    fours((i, a, b, c) => {
      e[i] = (e[i] - w * t[i]) * keepE + ne * c; t[i] += w * e[i]; // the cavity, then the arc: more energy, later
      const ph = 2 * Math.PI * (q + mu * (x[i] * x[i] + p[i] * p[i])) + D * w * e[i], cs = Math.cos(ph), sn = Math.sin(ph); // D = Q′σδ/Qs: 2π Q′δ a turn
      const X = x[i] * cs - p[i] * sn, Y = x[i] * sn + p[i] * cs;
      x[i] = keep * X + nx * a; p[i] = keep * Y + nx * b;
    });
  }
  return out;
}
test('chromaticity: tracked particles decohere and recohere every synchrotron period, and radiation wears each return down', () => {
  const Qs = 0.01, D = 1.2;
  for (const damping of [1e6, 400]) {
    const beam = trackBeam({ turns: 300, Z: 4, q: 0.31, Qs, D, mu: 0, damping });
    for (const N of [25, 50, 75, 100, 150, 200, 300]) {
      const kept = Math.exp(-N / damping), tracked = Math.hypot(...beam[N]) / 4, model = kept * chromatic(D, kept * kept * Math.cos(2 * Math.PI * Qs * N));
      assert.ok(Math.abs(tracked - model) < 0.03, `τx = ${damping} turns, N = ${N}: tracked ${tracked.toFixed(4)}, formula ${model.toFixed(4)}`);
    }
  }
  const undamped = (phi) => Math.exp(-2 * D * D * Math.sin(phi / 2) ** 2); // Meller et al.
  for (const phi of [0.5, Math.PI, 5, 2 * Math.PI]) assert.ok(Math.abs(chromatic(D, Math.cos(phi)) - undamped(phi)) < 1e-12, 'without damping: a full return at 1/Qs turns, deepest half way');
});
test('the whole kicked beam (chromaticity, octupoles, damping, a late bunch): the model\'s centroid is what tracked particles do, in level and in phase', () => {
  for (const o of [{ damping: 2.5 }, { damping: 1, octupole: 6, chroma: 8 }, { damping: 5, chroma: 28, kick: 3, phase: 2 }]) {
    const Pp = P(o), r = ringOf(60, Pp), beam = trackBeam({ turns: 262, Z: Pp.kick, late: Pp.phase, q: Pp.tune, Qs: r.Qs, D: r.D, mu: r.mu, damping: r.frev * Pp.damping });
    for (const N of [10, 25, 40, 65, 66, 67, 98, 131, 132, 196, 262]) {
      const { env, x } = Model.centroid(N, 60, Pp, Pp.kick);
      assert.ok(Math.abs(env - Math.hypot(...beam[N])) < 0.04 * Pp.kick, `${JSON.stringify(o)} N = ${N}: tracked ${Math.hypot(...beam[N]).toFixed(3)} σ, model ${env.toFixed(3)}`);
      assert.ok(Math.abs(x - beam[N][0]) < 0.06 * Pp.kick, `${JSON.stringify(o)} N = ${N}: tracked x ${beam[N][0].toFixed(3)} σ, model ${x.toFixed(3)}`);
    }
  }
});
test('form factor: a sampled Gaussian bunch has exp(−(2πnσ)²/2) harmonics', () => {
  const T = 4800, sigma = 0.03, s = sigma * T;
  for (const n of [1, 3, 6, 10]) {
    let re = 0, dc = 0;
    for (let i = 0; i < T; i++) { const u = ((i + T / 2) % T) - T / 2, g = Math.exp(-(u * u) / (2 * s * s)); re += g * Math.cos((2 * Math.PI * n * u) / T); dc += g; }
    assert.ok(Math.abs(re / dc - formFactor(n, sigma)) < 1e-9, `n = ${n}`);
  }
});
test('RF voltage: fs ∝ √V, the bunch shortens as V^(−¼), and σt·σδ (the emittance) stays put', () => {
  const a = ringOf(60, P(), 0), b = ringOf(60, P(), 1), V = 1 + PRESS_GAIN;
  assert.ok(Math.abs(b.fsyn / a.fsyn - Math.sqrt(V)) < 1e-12);
  assert.ok(Math.abs(b.sigma / a.sigma - V ** -0.25) < 1e-12);
  assert.ok(Math.abs((b.sigma * b.sigmaDelta) / (a.sigma * a.sigmaDelta) - 1) < 1e-12);
});
test('the lattice scales with the ring: the dephasing D = Q′σδ/Qs is the same on every key', () => {
  const D = ringOf(REF_KEY, P()).D;
  for (const k of [21, 36, 48, 72, 96, 108]) assert.ok(Math.abs(ringOf(k, P()).D / D - 1) < 1e-12, `${k}`);
  assert.ok(Math.abs(ringOf(48, P()).chroma / P().chroma - 2) < 1e-12, 'an octave down, twice the cells and twice the chromaticity');
});

console.log('engine');
test('every key is on pitch: the pulse train repeats at f_rev', () => {
  for (const k of [21, 24, 36, 50, 60, 69, 84, 96, 108]) {
    const f = keyFreq(k), [L] = note(k, P({ kick: 0, phase: 0, pickup: 'single' }), 1.2), a = 4800, b = 4800 + 32768;
    let best = 0, bestC = 0;
    for (let c = -8; c <= 8; c += 0.25) { const v = tone(L, 2 * f * 2 ** (c / 1200), a, b); if (v > best) { best = v; bestC = c; } }
    assert.ok(Math.abs(bestC) <= 0.5, `${k}: ${bestC} cents`);
  }
});
test('the keyboard\'s tuning: f_rev is 440·2^((m−69)/12)·415/440 at A = 415 Hz, and in ¼-comma meantone on C E4 lies 3.42 ¢ flat of equal temperament, C4 10.26 ¢ sharp, A4 on 440 Hz; the pulse train repeats there; the lattice stays the key\'s', () => {
  const cents = (a, b) => 1200 * Math.log2(a / b), mt = P({ temperament: 'meantone' });
  for (const k of [36, 64, 96]) assert.ok(Math.abs(ringOf(k, P({ pitch: 415 })).frev / ((keyFreq(k) * 415) / 440) - 1) < 1e-12, `${k} at 415 Hz`);
  for (const [k, want] of [[64, -3.42], [60, 10.26], [69, 0]]) { const c = cents(ringOf(k, mt).frev, keyFreq(k)); assert.ok(Math.abs(c - want) < 0.01, `${k} in meantone: ${c.toFixed(3)} ¢`); }
  assert.equal(ringOf(48, mt).chroma, ringOf(48, P()).chroma, 'the same cells');
  for (const [k, p] of [[50, P({ pitch: 415 })], [64, mt], [60, mt]]) {
    const f = ringOf(k, p).frev, [L] = note(k, { ...p, kick: 0, phase: 0, pickup: 'single' }, 1.2), a = 4800, b = 4800 + 32768;
    let best = 0, bestC = 0;
    for (let c = -8; c <= 8; c += 0.25) { const v = tone(L, 2 * f * 2 ** (c / 1200), a, b); if (v > best) { best = v; bestC = c; } }
    assert.ok(Math.abs(bestC) <= 0.5, `${k}: ${bestC} cents from the tuned pitch`);
  }
});
test('the harmonics roll off as the bunch\'s form factor through the button\'s high-pass', () => {
  const Pp = P({ kick: 0, phase: 0, pickup: 'single', bunch: 0.05, cutoff: 60 }), k = 57, f = keyFreq(k);
  const [L] = note(k, Pp, 1), a = 4800, b = 4800 + 32768;
  const sig = Math.hypot(Pp.bunch, PICKUP_SIGMA * f), hp = (n) => (n * f) / Math.hypot(n * f, Pp.cutoff);
  const h1 = tone(L, f, a, b);
  for (const n of [2, 3, 5, 7]) {
    const got = tone(L, n * f, a, b) / h1, want = (formFactor(n, sig) * hp(n)) / (formFactor(1, sig) * hp(1));
    assert.ok(Math.abs(db(got / want)) < 0.5, `harmonic ${n}: ${db(got).toFixed(2)} dB, model ${db(want).toFixed(2)} dB`);
  }
});
test('a kick puts betatron sidebands at (n ± Q)·f_rev; a clean injection has none', () => {
  const k = 60, f = keyFreq(k), q = DEFAULTS.tune, a = 480, b = 480 + 4096;
  const kicked = note(k, P({ ...QUIET, pickup: 'single', chroma: 0 }), 0.2)[0], clean = note(k, P({ ...QUIET, pickup: 'single', kick: 0, chroma: 0 }), 0.2)[0];
  for (const s of [q, 1 - q, 1 + q, 2 + q]) { // the lowest beside no harmonic
    assert.ok(tone(kicked, s * f, a, b) > 30 * tone(clean, s * f, a, b), `sideband ${s.toFixed(2)}`);
  }
  const m = (1 + q) * f, line = tone(kicked, m, a, b);
  assert.ok(line > 10 * tone(kicked, m * 1.12, a, b), 'a line, not a smear');
});
test('two pickups a quarter betatron wavelength apart: the harmonics alike, the sidebands as strong in each ear and 90° apart, so mono keeps them 3 dB down', () => {
  const k = 60, f = keyFreq(k), q = DEFAULTS.tune, a = 480, b = 480 + 8192, [L, R] = note(k, P({ ...QUIET, chroma: 0, phase: 0 }), 0.25);
  const at = (x, fr) => { const w = (2 * Math.PI * fr) / FS; let re = 0, im = 0; for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im -= h * x[i] * Math.sin(w * i); } return [Math.hypot(re, im), Math.atan2(im, re)]; };
  const deg = (u, v) => ((((v[1] - u[1]) * 180) / Math.PI + 540) % 360) - 180, M = sum([L, R]).map((v) => v / 2);
  for (const [s, turn] of [[1, 0], [2, 0], [1 + q, 90], [2 + q, 90], [1 - q, -90], [2 - q, -90]]) {
    const l = at(L, s * f), r = at(R, s * f), m = at(M, s * f);
    assert.ok(Math.abs(db(l[0] / r[0])) < 0.3, `${s.toFixed(2)}: left ${db(l[0] / r[0]).toFixed(2)} dB over right`);
    assert.ok(Math.abs(deg(l, r) - turn) < 3, `${s.toFixed(2)}: ${deg(l, r).toFixed(1)}° apart`);
    assert.ok(Math.abs(db(m[0] / l[0]) - (turn ? db(Math.SQRT1_2) : 0)) < 0.3, `${s.toFixed(2)}: ${db(m[0] / l[0]).toFixed(2)} dB in mono`);
  }
});
test('a plate takes the share of the beam\'s image charge a diagonally cut tube gives it; the difference hears only the oscillation', () => {
  // the charge a beam at ξ (of the tube's radius) draws to each angle, weighed by the plate's length there, 1 + cos φ (Shafer 1990, eq. 7.1)
  const plate = (xi) => { let s = 0; for (let i = 0; i < 720; i++) { const ph = (i * Math.PI) / 360; s += ((1 + Math.cos(ph)) * (1 - xi * xi)) / (1 + xi * xi - 2 * xi * Math.cos(ph)); } return s / 720; };
  const k = 60, f = keyFreq(k), q = DEFAULTS.tune, a = 480, b = 480 + 8192, o = { ...QUIET, chroma: 0, phase: 0, cutoff: 10, bunch: 0.01, kick: 2 };
  for (const size of [0.05, 0.2]) {
    const [x] = note(k, P({ ...o, pickup: 'single', size }), 0.25), swing = (plate(2 * size) - plate(-2 * size)) / 2;
    const got = tone(x, (1 + q) * f, a, b) / tone(x, f, a, b), want = ((swing / 2) * formFactor(1 + q, 0.01)) / formFactor(1, 0.01); // two sidebands share it
    assert.ok(Math.abs(db(got / want)) < 0.3, `σ/b = ${size}: sideband ${db(got).toFixed(2)} dB, image charge ${db(want).toFixed(2)} dB`);
  }
  const [d] = note(k, P({ ...o, pickup: 'delta' }), 0.25);
  assert.ok(tone(d, (1 + q) * f, a, b) > 100 * tone(d, f, a, b), 'no harmonic in the difference');
});
test('the engine plays the model\'s centroid: each turn\'s pulse of the difference signal is as big, and of the same sign', () => {
  for (const o of [{}, { damping: 1, phase: 2, chroma: 30 }, { octupole: 12, kick: 4 }]) {
    const k = 48, Pp = P({ pickup: 'delta', bunch: 0.02, cutoff: 10, ...o }), T = FS / ringOf(k, Pp).frev, [x] = note(k, Pp, 1);
    const hp = Math.exp((-2 * Math.PI * Pp.cutoff) / FS); // the plate's high-pass undone: its input again
    for (let i = 0, y = 0, u = 0; i < x.length; i++) { const v = x[i]; u += v / hp - y; y = v; x[i] = u; }
    const area = Array.from({ length: 120 }, (_, N) => { let s = 0; for (let i = Math.round(N * T); i < Math.round((N + 1) * T); i++) s += x[i]; return s; });
    const model = area.map((_, N) => Model.centroid(N, k, Pp, Pp.kick).x), g = area[0] / model[0];
    const err = Math.max(...area.map((v, N) => Math.abs(v / g - model[N]))) / Pp.kick;
    assert.ok(err < 0.02, `${JSON.stringify(o)}: worst turn ${err.toFixed(3)} of the kick`);
  }
});
test('chromaticity: the difference signal fades and recoheres at the synchrotron period, as deep as exp(−2D²)', () => {
  const Pp = P({ ...QUIET, pickup: 'delta', phase: 0, chroma: 14 }), k = 60, r = ringOf(k, Pp), Ts = 1 / r.fsyn;
  const [L] = note(k, Pp, 1.5 * Ts + 0.05), W = Math.round(0.006 * FS), at = (t) => rms(L, Math.round(t * FS) - W, Math.round(t * FS) + W);
  const depth = db(at(0.5 * Ts) / at(Ts)), want = db(chromatic(r.D, -1));
  assert.ok(Math.abs(depth - want) < 3, `${depth.toFixed(1)} dB at half a period; model ${want.toFixed(1)} dB`);
  assert.ok(at(Ts) > 0.8 * at(0.05 * Ts), 'back at full strength one period on');
});
test('pressure raises the RF voltage: the recoherence comes √(1+3) times as often', () => {
  const Pp = P({ ...QUIET, pickup: 'delta', phase: 0, chroma: 30 }), k = 60, T0 = 1 / ringOf(k, Pp).fsyn, T1 = T0 / Math.sqrt(1 + PRESS_GAIN);
  const pressed = note(k, Pp, T0 + 0.05, 0.8, [[0, (e) => e.handle({ type: 'pressure', value: 1, key: k })]])[0];
  const W = Math.round(0.004 * FS), at = (x, t) => rms(x, Math.round(t * FS) - W, Math.round(t * FS) + W);
  assert.ok(at(pressed, T1) > 5 * at(pressed, 0.5 * T1), 'recoheres at the faster period');
  const plain = note(k, Pp, T0 + 0.05)[0];
  assert.ok(at(plain, T1) < 0.2 * at(plain, T0), 'and without pressure, not then');
});
test('amplitude detuning: a bigger kick filaments faster, and it never comes back', () => {
  const Pp = P({ pickup: 'delta', phase: 0, chroma: 0, damping: 20, octupole: 4 }), k = 60, W = 2400;
  const loss = (kick) => { const [L] = note(k, { ...Pp, kick }, 1.2); return rms(L, 2400 + 48000, 2400 + 48000 + W) / rms(L, 2400, 2400 + W); };
  const small = loss(1), big = loss(4);
  assert.ok(big < 0.1 * small, `kept ${small.toFixed(4)} of a 1σ kick, ${big.toFixed(4)} of a 4σ kick after 1 s`);
  const r = ringOf(k, Pp), env = (t) => Model.centroid(r.frev * t, k, Pp, 4).env, model = env(1.075) / env(0.075);
  assert.ok(Math.abs(db(big / model)) < 1, `the 4σ kick keeps ${big.toFixed(4)}; model ${model.toFixed(4)}`);
});
test('the injection phase error is a vibrato at the synchrotron frequency, damped in τx/2', () => {
  const Pp = P({ kick: 0, pickup: 'single', phase: 3, bunch: 0.03, damping: 0.6 }), k = 60, f = keyFreq(k), r = ringOf(k, Pp);
  const [L] = note(k, Pp, 2.2);
  const peakAt = (t0) => { // the pitch of harmonic 3 in a short window: cents off at the swing's ends
    let best = 0, bc = 0; const a = Math.round(t0 * FS), b = a + 1024;
    for (let c = -30; c <= 30; c += 1) { const v = tone(L, 3 * f * 2 ** (c / 1200), a, b); if (v > best) { best = v; bc = c; } }
    return bc;
  };
  const swing = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => peakAt(0.1 + (i * 0.125) / r.fsyn));
  assert.ok(Math.max(...swing) - Math.min(...swing) >= 2, `early swing ${swing.join(' ')} cents`);
  const late = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => peakAt(1.9 + (i * 0.04) / r.fsyn * 3));
  assert.ok(Math.max(...late) - Math.min(...late) < Math.max(...swing) - Math.min(...swing), `damped: late swing ${late.join(' ')} cents`);
});
test('a longer bunch is a softer note: the spectral centroid falls', () => {
  const k = 60, f = keyFreq(k), a = 4800, b = 4800 + 16384;
  const centroidOf = (bunch) => { const [L] = note(k, P({ kick: 0, phase: 0, pickup: 'single', bunch }), 0.5); let s = 0, w = 0; for (let n = 1; n * f < 15000; n++) { const v = tone(L, n * f, a, b); s += n * v; w += v; } return s / w; };
  const short = centroidOf(0.01), long = centroidOf(0.06);
  assert.ok(short > 2.5 * long, `centroid harmonic ${short.toFixed(1)} (1 %) vs ${long.toFixed(1)} (6 %)`);
});
test('letting go closes the scrapers; the pedal keeps the beam stored', () => {
  const Pp = P(), k = 60, off = [[0.3, (e) => e.noteOff(k)]];
  const [L] = note(k, Pp, 1.5, 0.8, off);
  assert.ok(rms(L, 1.2 * FS, 1.5 * FS) < 1e-4 * rms(L, 0.1 * FS, 0.3 * FS), 'gone after release');
  const [S] = note(k, Pp, 1.2, 0.8, [[0, (e) => e.setSustain(true)], ...off]);
  assert.ok(rms(S, 0.9 * FS, 1.2 * FS) > 0.5 * rms(S, 0.1 * FS, 0.3 * FS), 'still stored with the pedal down');
  const e = new StorageRingEngine(FS); e.setParams(Pp); e.noteOn(k, 0.8); e.noteOff(k);
  const bl = new Float32Array(128), br = new Float32Array(128);
  for (let i = 0; i < 375; i++) e.process(bl, br, 128);
  assert.equal(e.voiceCount(), 0, 'and the voice is freed');
});
test('velocity is the bunch charge: twice the charge, twice the signal', () => {
  const Pp = P({ pickup: 'single' }), a = 4800, b = 4800 + 9600;
  const r = rms(note(60, Pp, 0.4, 0.8)[0], a, b) / rms(note(60, Pp, 0.4, 0.4)[0], a, b);
  assert.ok(Math.abs(r - 2) < 0.01, `${r}`);
});
test('output level is sane in every preset (peak 0.02 – 1.2, no NaN)', () => {
  for (const pr of PRESETS) {
    let pk = 0;
    for (const k of [21, 36, 60, 96, 108]) for (const x of note(k, P(pr.p), 0.4, 1)) for (const v of x) { assert.ok(Number.isFinite(v), `${pr.name}: NaN`); pk = Math.max(pk, Math.abs(v)); }
    assert.ok(pk > 0.02 && pk < 1.2, `${pr.name}: peak ${pk}`);
  }
});
test('the difference signal is in units of the kick: as loud whatever the kick and beam size, near the other pickups, and under the limiter', () => {
  const peak = (o) => { let pk = 0; for (const x of note(60, P(o), 0.3, 1)) for (const v of x) pk = Math.max(pk, Math.abs(v)); return pk; };
  const d = peak({ pickup: 'delta' }), pair = peak({});
  for (const o of [{ kick: 1.5 }, { kick: 6 }, { size: 0.02 }, { size: 0.25 }]) assert.ok(Math.abs(db(peak({ pickup: 'delta', ...o }) / d)) < 1, `${JSON.stringify(o)}: ${db(peak({ pickup: 'delta', ...o }) / d).toFixed(1)} dB`);
  assert.ok(db(d / pair) > 0 && db(d / pair) < 8, `difference ${db(d / pair).toFixed(1)} dB against two pickups`);
  assert.ok(d * DEFAULTS.volume < 0.71, `peak ${d}: into the limiter (−3 dB)`);
});
test('Quality: past 24 stored beams at Medium and 12 at Low the oldest is scraped away; a ring alone plays as at High', () => {
  const bl = new Float32Array(128), br = new Float32Array(128);
  for (const [quality, cap] of [['high', 30], ['medium', 24], ['low', 12]]) {
    const e = new StorageRingEngine(FS);
    e.setQuality(quality); e.setParams(P()); e.setSustain(true);
    let ok = true;
    for (let b = 0; b < 3 * FS / 128; b++) { // 30 keys over 1.5 s, the pedal down; then the scraped beams die away
      if (b % 20 === 0 && b / 20 < 30) { e.noteOn(36 + b / 20, 0.8); e.noteOff(36 + b / 20); }
      e.process(bl, br, 128);
      ok &&= bl.every(Number.isFinite);
    }
    assert.ok(ok, `${quality}: NaN`);
    assert.equal(e.voiceCount(), cap, `${quality}: beams stored`);
  }
  const at = (quality) => render(P(), 0.5, [[0, (e) => { e.setQuality(quality); e.noteOn(60, 0.8); }]])[0], hi = at('high');
  for (const quality of ['medium', 'low']) assert.ok(at(quality).every((v, i) => v === hi[i]), `${quality}: one ring sounds as at High`);
});
test('CPU: ten rings render far faster than real time', () => {
  const e = new StorageRingEngine(FS); e.setParams(P({ bunch: 0.15 }));
  for (let k = 40; k < 90; k += 5) e.noteOn(k, 0.8);
  const L = new Float32Array(128), R = new Float32Array(128), t0 = performance.now();
  for (let i = 0; i < 375 * 2; i++) e.process(L, R, 128);
  const ms = performance.now() - t0;
  assert.ok(ms < 400, `${ms.toFixed(0)} ms for 2 s of audio`);
});

console.log('MPE');
// A note's slide is its own ring's chromaticity (the rings don't bend): events [t, fn(engine)] in order
const slide = (key, value) => (e) => e.handle({ type: 'slide', key, value });
const on = (key, vel = 0.8) => (e) => e.noteOn(key, vel);
const same = (a, b) => a.every((v, i) => v === b[i]);
test('a ring with its own chromaticity (a slide before the note) sounds as the knob there, sample for sample; a ring held beside it keeps the knob\'s', () => {
  const Pp = P({ pickup: 'delta', phase: 0 }), x = 34;
  const [L, R] = render(Pp, 1, [[0, slide(60, x)], [0, on(60)]]), [kL, kR] = render({ ...Pp, chroma: x }, 1, [[0, on(60)]]);
  assert.ok(same(L, kL) && same(R, kR), 'as the knob at Q′ = 34');
  assert.ok(!same(L, render(Pp, 1, [[0, on(60)]])[0]), 'and not as the knob\'s own');
  // 67 first, then 60: the chord less 67 alone is 60, whether 67 slides or not
  const d = (ev) => { const [c] = render(Pp, 1, [...ev, [0, on(67)], [0, on(60)]]), [s] = render(Pp, 1, [...ev, [0, on(67)]]); return c.map((v, i) => v - s[i]); };
  const a = d([[0, slide(67, x)]]), b = d([]);
  const err = Math.max(...a.map((v, i) => Math.abs(v - b[i]))), pk = Math.max(...b.map(Math.abs));
  assert.ok(err < 1e-6 * pk + 1e-7 && pk > 0.01, `the other ring moves by ${err.toExponential(2)} (peak ${pk.toFixed(3)})`);
});
test('a slide while the beam circulates glides there: a turn at a time, then the knob\'s sound at that chromaticity (to −60 dB)', () => {
  const Pp = P({ pickup: 'delta', phase: 0, chroma: 6 }), k = 60;
  const [L] = render(Pp, 1.5, [[0, on(k)], [0.3, slide(k, 30)]]), [K] = render(Pp, 1.5, [[0, on(k)], [0.3, (e) => e.setParams({ ...Pp, chroma: 30 })]]);
  const a = Math.round(0.9 * FS), b = Math.round(1.5 * FS), dd = L.map((v, i) => v - K[i]);
  assert.ok(rms(dd, a, b) < 1e-3 * rms(K, a, b), `${db(rms(dd, a, b) / rms(K, a, b)).toFixed(1)} dB from the knob's`);
  assert.ok(rms(L, 0.3 * FS + 2400, 0.3 * FS + 4800) > 0, 'sounding');
  const [U] = render(Pp, 1.5, [[0, on(k)]]);
  assert.ok(rms(L.map((v, i) => v - U[i]), a, b) > 0.1 * rms(U, a, b), 'and not where it was');
});
test('slide(NaN) leaves the sound bit for bit as it was, before the note and while it sounds; a slide taken back glides home', () => {
  const Pp = P({ pickup: 'delta' }), [L] = render(Pp, 0.8, [[0, slide(60, NaN)], [0, on(60)], [0.2, slide(60, NaN)], [0.3, (e) => e.handle({ type: 'noteBend', key: 60, value: 1 })]]);
  assert.ok(same(L, render(Pp, 0.8, [[0, on(60)]])[0]));
  const [B] = render(Pp, 1.6, [[0, on(60)], [0.2, slide(60, 50)], [0.4, slide(60, NaN)]]), [U] = render(Pp, 1.6, [[0, on(60)]]);
  const a = Math.round(1.2 * FS), b = Math.round(1.6 * FS);
  assert.ok(rms(B.map((v, i) => v - U[i]), a, b) < 1e-3 * rms(U, a, b), 'back at the knob\'s');
});
// A note's bend is its own ring's betatron tune, × the ratio (the ring's pitch, f_rev, can't bend)
const bend = (key, value) => (e) => e.handle({ type: 'noteBend', key, value });
test('a ring struck bent has its tune × the ratio: its sidebands at (n ± Q·r)·f_rev, its harmonics where they were; a bend of 1 changes nothing', () => {
  const k = 60, f = keyFreq(k), q = DEFAULTS.tune, a = 480, b = 480 + 4096, Pp = P({ ...QUIET, pickup: 'single', chroma: 0 });
  for (const st of [5, -5]) {
    const r = 2 ** (st / 12), qb = q * r, [x] = render(Pp, 0.2, [[0, bend(k, r)], [0, on(k)]]), [u] = render(Pp, 0.2, [[0, on(k)]]);
    for (const s of [1 - qb, 1 + qb, 2 + qb]) assert.ok(tone(x, s * f, a, b) > 10 * tone(u, s * f, a, b), `bent ${st}: sideband ${s.toFixed(3)}`);
    assert.ok(tone(u, (1 + q) * f, a, b) > 10 * tone(x, (1 + q) * f, a, b), `bent ${st}: not at ${(1 + q).toFixed(3)}`);
    assert.ok(Math.abs(db(tone(x, 2 * f, a, b) / tone(u, 2 * f, a, b))) < 0.5, `bent ${st}: the harmonic stays`);
  }
  assert.ok(same(render(Pp, 0.3, [[0, bend(k, 1)], [0, on(k)], [0.1, bend(k, 1)]])[0], render(Pp, 0.3, [[0, on(k)]])[0]));
});
test('slide sweeps on a chord, sent every block across the whole range, stay finite and bounded at 44.1, 48 and 96 kHz', () => {
  for (const fs of [44100, 48000, 96000]) for (const pickup of ['pair', 'delta']) {
    const e = new StorageRingEngine(fs); e.setParams(P({ pickup }));
    const keys = [21, 48, 60, 64, 67, 108], bL = new Float32Array(128), bR = new Float32Array(128);
    for (const k of keys) e.noteOn(k, 1);
    let pk = 0;
    for (let b = 0; b < Math.round((0.6 * fs) / 128); b++) {
      keys.forEach((k, i) => e.handle({ type: 'slide', key: k, value: 30 + 30 * Math.sin(b / (3 + i)) }));
      e.process(bL, bR, 128);
      for (const v of [...bL, ...bR]) { assert.ok(Number.isFinite(v), `${fs} ${pickup}: NaN`); pk = Math.max(pk, Math.abs(v)); }
    }
    assert.ok(pk < 3, `${fs} ${pickup}: peak ${pk.toFixed(2)}`);
  }
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
