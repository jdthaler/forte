// Clavichord checks. Run: node test/clavichord-tests.mjs
//
// First the strings' physics against independent results (Mersenne–Taylor with stiffness, the
// stretch of a string held up at a point, the tangent's force balance, a damper's share of a
// partial, the projection integrals), then the engine against the model and against what the
// clavichord is known for: the tangent holding the note, pressure tuning and Bebung, fretted
// pairs, the listing's silence. Both are the C++ (native/instruments/clavichord), built as
// WebAssembly: the model's functions through clavichord-wasm.js.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, PRESETS } from '../clavichord/src/clavichord-instrument.js';
import { tangentSpeed } from '../clavichord/src/clavichord-params.js';
import { wasmModel } from '../clavichord/src/clavichord-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq } from '../shared/dsp.js';

const ClavichordEngine = await loadEngine(INSTRUMENT);
const M = await wasmModel();
const [KEY_LO, KEY_HI] = INSTRUMENT.compass.keys;

const FS = 48000, PI = Math.PI;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const cents = (a, b) => 1200 * Math.log2(a / b);

// Run the engine through events ([t, 'on', key, vel] | [t, 'off', key, rel] | [t, 'pressure',
// value, key] | [t, 'slide', value, key]), in 128-sample blocks; hook(e, sample) after each block.
function run(params, events, sec, { hook, quality } = {}) {
  const e = new ClavichordEngine(FS);
  if (quality) e.setQuality(quality);
  e.setParams(params);
  const n = Math.round(sec * FS), L = new Float32Array(n), R = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = events.map(([t, type, a, b]) => ({ s: Math.round(t * FS), type, a, b })).sort((x, y) => x.s - y.s);
  let j = 0;
  for (let s = 0; s < n; s += bl) {
    while (j < ev.length && ev[j].s <= s) {
      const { type, a, b } = ev[j++];
      if (type === 'on') e.noteOn(a, b); else if (type === 'off') e.noteOff(a, b ?? -1); else e.handle({ type, value: a, key: b });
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
// Frequency of the strongest line within ±40 ¢ (span half-cents) of f0 in [a, b): Goertzel scan, parabolic peak.
function peakFreq(x, a, b, f0, span = 80) {
  const c = []; for (let k = -span; k <= span; k++) c.push(Math.log(tone(x, f0 * 2 ** (k / 2400), a, b) + 1e-30));
  let i = 1; for (let k = 1; k < c.length - 1; k++) if (c[k] > c[i]) i = k;
  const d = (0.5 * (c[i - 1] - c[i + 1])) / (c[i - 1] - 2 * c[i] + c[i + 1]);
  return f0 * 2 ** ((i - span + d) / 2400);
}
// Where the model puts key k's partial n as it sounds at the nominal touch (Hz): the stiff string's
// own, moved by the tangent's give.
const partialAt = (k, n, p = P({ detune: 0 }), choir = 0) => M.partials(k, choir, p)[n - 1].f * 2 ** (M.give(k, p, n, choir) / 1200);
const rms = (x, a, b) => { let s = 0; a = Math.round(a); b = Math.round(b); for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
const peakOf = (x, a = 0, b = x.length) => { let p = 0; for (let i = Math.round(a); i < Math.round(b); i++) p = Math.max(p, Math.abs(x[i])); return p; };
const dB = (r) => 20 * Math.log10(r);
// Simpson's rule, for the integrals checked against their closed forms.
function quad(f, a, b, n = 4000) { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return (s * h) / 3; }

console.log('physics');
test('fretting: C–C♯, E♭–E, F–F♯, G–G♯ and B♭–B share strings, D and A have their own; unfretted, every key its own', () => {
  const pairs = [[0, 1], [3, 4], [5, 6], [7, 8], [10, 11]], free = [2, 9];
  for (const o of [48, 60, 72]) {
    for (const [a, b] of pairs) { assert.equal(M.courseOf(o + a, true), o + a); assert.equal(M.courseOf(o + b, true), o + a); }
    for (const a of free) { assert.equal(M.courseOf(o + a, true), o + a); assert.notEqual(M.courseOf(o + a + 1, true), o + a); }
    for (let k = 0; k < 12; k++) assert.equal(M.courseOf(o + k, false), o + k);
  }
  const c = M.course(61, P({ fretting: 'fretted' }));
  assert.equal(c.course, 60); assert.equal(c.keys, 2);
  // the upper tangent a tempered semitone nearer the bridge along the same string
  assert.ok(Math.abs(c.L / M.course(60, P({ fretting: 'fretted' })).L - 2 ** (-1 / 12)) < 1e-9);
});
test('the scale: Pythagorean (L ∝ 1/f) in the treble, folded in the bass to at most 1.3 m; every string well under its breaking stress', () => {
  near(M.scaleLength(84) / M.scaleLength(72), 0.5, 0.01, 'c³/c² length');
  near(M.scaleLength(72), 0.26, 1e-9, 'c²');
  for (let k = KEY_LO; k <= KEY_HI; k++) {
    assert.ok(M.scaleLength(k) <= 1.3, `${k}: ${M.scaleLength(k)}`);
    for (const s of M.course(k, P({ octave: true })).strings) {
      const limit = s.brass ? 500e6 : 750e6; // hard brass breaks near 600 MPa, the period's iron near 1 GPa
      assert.ok(s.stress < limit, `${k}: ${(s.stress / 1e6).toFixed(0)} MPa ${s.brass ? 'brass' : 'iron'}`);
    }
  }
});
test('Wire: brass throughout has the same lengths and gauges, pulled 8 % tighter (as hard as the Hubert copy\'s, 594 MPa at c¹), and a press bends it less than half as far as iron, in the model and in the sound; the bass is brass either way', () => {
  const B = P({ wire: 'brass', octave: true }), F = P({ octave: true });
  for (let k = KEY_LO; k <= KEY_HI; k++) M.course(k, B).strings.forEach((s, i) => {
    const t = M.course(k, F).strings[i];
    assert.ok(s.brass && s.stress < 660e6 && s.d === t.d, `${k}: ${(s.stress / 1e6).toFixed(0)} MPa`);
    if (k >= 48) near(s.Tnom / t.Tnom, 8500 / 7850, 0.01, `${k}: its pull`); else assert.equal(s.Tnom, t.Tnom, `${k}: the same string`);
  });
  near(M.course(60, B).strings[0].stress / 1e6, 594, 25, 'c¹, MPa');
  for (const k of [60, 72]) {
    const bent = (wire) => { const f = (press) => peakFreq(hold(k, 0.6, 1.2, P({ detune: 0, press, wire })).L, 0.4 * FS, 1.2 * FS, keyFreq(k)); return cents(f(4), f(2)); };
    const iron = bent('iron'), brass = bent('brass');
    assert.ok(brass < 0.5 * iron && brass > 0.33 * iron, `${k}: ${brass.toFixed(1)} ¢ against ${iron.toFixed(1)}`);
  }
});
function near(x, y, tol, what) { assert.ok(Math.abs(x - y) <= tol, `${what}: ${x} vs ${y}`); }
test('each partial: Mersenne–Taylor with the wire\'s stiffness, f_n = (n/2L)√(T/μ)·√(1 + Bn²), B = π²EI/TL²', () => {
  for (const k of [29, 48, 60, 72, 89]) {
    const c = M.course(k, P()), s = c.strings[0], T = s.Tnom + 0; // nominal touch: T = Tnom
    const EI = (s.EA * s.d * s.d) / 16, B = (PI * PI * EI) / (T * c.L * c.L);
    near(B / s.B, 1, 1e-9, `${k}: B`);
    const parts = M.partials(k, 0, P());
    for (const n of [1, 2, 5, 9]) {
      if (n > parts.length) continue;
      const f = (n / (2 * c.L)) * Math.sqrt(T / s.mu) * Math.sqrt(1 + B * n * n);
      assert.ok(Math.abs(cents(parts[n - 1].f, f)) < 0.01, `${k} partial ${n}: ${parts[n - 1].f} vs ${f}`);
    }
  }
});
// The key's leverage: the tangent moves 1.3 times as far as the finger, with that much less force
// (Jiolat et al. 2021's key, 10.7 cm from the balance pin to the finger and 13.7 to the tangent: 1.28;
// d'Alessandro's four clavichords (2009): about 1.5).
const LEVER = 1.3;
test('pressing: the tangent rests where the strings\' pull balances the finger, F/lever = ΣT·z(1/L + 1/a), the wire of each stretched by z²(1/L + 1/a)/2', () => {
  for (const k of [36, 60, 84]) for (const F of [0.8, 2, 5]) {
    const c = M.course(k, P()), z = M.restHeight(k, P(), F), g = 1 / c.L + 1 / c.a;
    let pull = 0;
    for (const s of c.strings) pull += (s.T0 + (s.EA / c.wire) * 0.5 * z * z * g) * z * g;
    near((LEVER * pull) / F, 1, 1e-6, `${k} at ${F} N`);
  }
  // tuned at the nominal touch: there, the strings are at the tension that gives the note
  for (const k of [36, 60, 84]) {
    const c = M.course(k, P()), s = c.strings[0], z = c.z, T = s.T0 + (s.EA / c.wire) * 0.5 * z * z * (1 / c.L + 1 / c.a);
    near(T / s.Tnom, 1, 1e-6, `${k}: tension at the default touch`);
  }
});
test('pressure tuning: harder is sharper, by ½·ΔT/T, most in the slack bass and the short treble', () => {
  for (const k of [36, 60, 84]) {
    const c = M.course(k, P()), s = c.strings[0], g = 1 / c.L + 1 / c.a;
    const T = (F) => { const z = M.restHeight(k, P(), F); return s.T0 + (s.EA / c.wire) * 0.5 * z * z * g; };
    for (const F of [1, 4]) {
      const expect = 600 * Math.log2(T(F) / T(2)); // f ∝ √T (but for the wire's own stiffness, a few hundredths of a cent)
      near(M.cents(k, P(), F), expect, 0.05, `${k} at ${F} N`);
    }
    assert.ok(M.cents(k, P(), 4) > 4 && M.cents(k, P(), 1) < -1, `${k}: ${M.cents(k, P(), 4)} ¢`);
  }
  assert.ok(M.cents(KEY_LO, P(), 4) > 3 * M.cents(43, P(), 4) && M.cents(84, P(), 4) > 3 * M.cents(43, P(), 4), 'the bass around F least');
});
test('as much as measured clavichords for the same force and height: 4.2 N on G♯4\'s key (Jiolat et al. 2021: up 3 mm, 0.8 N more tension, 17 ¢), and 1 mm at A4 (d\'Alessandro 2010: 1.3 Hz)', () => {
  const rise = (k, F) => M.cents(k, P(), F) - M.cents(k, P(), 0); // from the string with no key down
  const z = 1e3 * M.restHeight(68, P(), 4.2), c = rise(68, 4.2);
  assert.ok(z > 2 && z < 4, `G♯4: ${z.toFixed(2)} mm up`);
  assert.ok(c > 17 / 1.5 && c < 17 * 1.5, `G♯4: ${c.toFixed(1)} ¢`);
  let F = 0.5;
  while (M.restHeight(69, P(), F) < 1e-3) F += 0.01;
  near(rise(69, F), cents(441.31, 440), 2, `A4 lifted 1 mm (${F.toFixed(2)} N)`);
});
test('ordinary playing stays in tune: a touch a quarter harder or lighter moves C3 to C5 by under 4 ¢ (a repeated note of the clavichord recorded by Välimäki et al. 2000 wanders by about 3)', () => {
  for (let k = 48; k <= 72; k++) for (const F of [1.5, 2.5]) assert.ok(Math.abs(M.cents(k, P(), F)) < 4, `${k} at ${F} N: ${M.cents(k, P(), F).toFixed(1)} ¢`);
});
test('the wire: a brass string\'s Q is 5000 to 6000 from 2 to 8 kHz, the air\'s drag included (Jiolat et al. 2021, fig. 3, on 0.33 mm)', () => {
  // (Forte's thinnest brass, 0.38 mm, at B; the bridge's share left out)
  for (const m of M.partials(47, 0, P())) if (m.f > 2000 && m.f < 8000) { const Q = (PI * m.f) / (m.sigma - m.sigB); assert.ok(Q > 4500 && Q < 7000, `${m.f.toFixed(0)} Hz: ${Q.toFixed(0)}`); }
});
test('the listing holds the string: still where a string on a bed of springs is (T y″ = K y, integrated here from the hitchpin), a few centimetres behind the tangent', () => {
  for (const [after, T, listing] of [[0.2, 40, 1], [0.2, 40, 0.03], [0.12, 30, 0.3], [0.28, 36, 4]]) {
    // y(0) = 0 at the hitchpin, y′ = 1, by Runge–Kutta over the cloth's 70 %; −y/y′ at its edge is how far in the string seems to end
    const k = (2e5 * listing) / T, h = (0.7 * after) / 2000;
    let y = 0, v = 1;
    for (let i = 0; i < 2000; i++) {
      const k1 = [v, k * y], k2 = [v + (h / 2) * k1[1], k * (y + (h / 2) * k1[0])], k3 = [v + (h / 2) * k2[1], k * (y + (h / 2) * k2[0])], k4 = [v + h * k3[1], k * (y + h * k3[0])];
      y += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); v += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    }
    near(M.heldLength(after, T, listing), 0.3 * after + y / v, 1e-6, `${after} m, ${T} N, × ${listing}`);
  }
  // Jiolat et al.'s G♯4: 20 cm behind the tangent, the cloth from 6.3 cm on
  const a = M.heldLength(0.2, 40, 1);
  assert.ok(a > 0.06 && a < 0.08, `${a}`);
});
test('the listing stops a string: at rest in it, its Q is about 30 (Thwaites and Fletcher\'s strings "woven with felt"), and the afterlength loses the same share of a wave each time the wave meets the cloth', () => {
  for (const k of [29, 36, 48, 60, 72, 84]) for (const m of M.partials(k, 0, P(), 'open')) {
    if (m.f > 1000) break;
    const Q = (PI * m.f) / (m.sigma - m.sigB);
    assert.ok(Q > 25 && Q <= 30, `${k} at ${m.f.toFixed(0)} Hz: ${Q.toFixed(1)}`);
  }
  // a wave on a stretch s long meets the cloth every 2s/c: e^(−2σs/c) of it is left each time
  const share = (s) => 1 - Math.exp((-2 * M.listingSigma(700, s, 0.6, 1) * s) / 260);
  near(share(0.08), share(0.6), 1e-9, 'the same share');
  near(M.listingSigma(700, 0.6, 0.6, 2) / M.listingSigma(700, 0.6, 0.6, 1), 2, 1e-9, 'scales with the cloth');
});
test('projections: ∫ sin·sin and ∫ line·sin in closed form agree with quadrature (incl. a = b)', () => {
  for (const [a, ph, b, ps, x0, x1] of [[3, 0, 5, 0.3, 0.1, 0.7], [7, -1, 7, 0, 0, 0.45], [2, 0.4, 11, -0.6, 0.2, 0.9]]) {
    near(M.sinSin(a, ph, b, ps, x0, x1), quad((X) => Math.sin(a * X + ph) * Math.sin(b * X + ps), x0, x1), 1e-9, `${a},${b}`);
    near(M.linSin(0.7, -0.2, b, ps, x0, x1), quad((X) => (0.7 * X - 0.2) * Math.sin(b * X + ps), x0, x1), 1e-9, `line on ${b}`);
  }
});
test('the soundboard: plate modes from a few hundred hertz, its admittance positive (it only takes energy)', () => {
  const b = M.boardModes();
  assert.ok(b[0].f > 150 && b[0].f < 400, `first mode ${b[0].f}`);
  for (const f of [50, 200, 500, 1000, 3000, 8000]) for (const k of [36, 60, 84]) assert.ok(M.admittance(k, f).re > 0, `${k} at ${f}`);
});
test('the soundboard loses to the sound it makes: each mode\'s rate is the wood\'s η ω/2 (η = 3 %) plus half its Rayleigh resistance in a baffle, ρc k²/2π ∫∫∫∫ φ φ′ sin(kr)/kr, less the short circuit round the case', () => {
  const a = 0.5, b = 0.26, aniso = 12, G0 = 0.012, sq = 1 / (64 * G0 * G0), Dy = sq / Math.sqrt(aniso), Dx = aniso * Dy;
  const freq = (m, n) => (PI / 2) * Math.sqrt(Dx * (m / a) ** 4 + sq * (m / a) ** 2 * (n / b) ** 2 + Dy * (n / b) ** 4), modes = M.boardModes();
  for (const [m, n] of [[1, 1], [2, 1], [1, 2]]) {
    const f = freq(m, n), got = modes.find((x) => Math.abs(x.f / f - 1) < 1e-6);
    assert.ok(got, `a mode at ${f.toFixed(1)} Hz`);
    const k = (2 * PI * f) / 343, nx = 20, ny = 12, pts = [], dA = (a * b) / (nx * ny);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = ((i + 0.5) * a) / nx, y = ((j + 0.5) * b) / ny;
      pts.push([x, y, (2 / Math.sqrt(a * b)) * Math.sin((m * PI * x) / a) * Math.sin((n * PI * y) / b) * dA]);
    }
    let sum = 0;
    for (const p of pts) for (const q of pts) { const r = k * Math.hypot(p[0] - q[0], p[1] - q[1]); sum += p[2] * q[2] * (r > 1e-9 ? Math.sin(r) / r : 1); }
    const R = ((1.2 * 343 * k * k) / (2 * PI)) * sum, hp = f / 100 / Math.hypot(1, f / 100), want = 0.03 * PI * f + 0.5 * R * hp * hp;
    near(got.sigma / want, 1, 0.03, `(${m},${n}) at ${f.toFixed(0)} Hz: ${got.sigma.toFixed(1)} vs ${want.toFixed(1)} 1/s`);
  }
});
test('no note leaps out: each key from A2 to C6 is under 7 dB over the mean of the six either side (A3, on the board\'s lowest resonance, was 14; Thwaites and Fletcher measured up to 5 on theirs)', () => {
  const lev = new Map();
  for (let k = 39; k <= 90; k++) { const { L } = hold(k, 0.6, 0.4); lev.set(k, 10 * Math.log10(L.reduce((s, x) => s + x * x, 0) / L.length)); }
  for (let k = 45; k <= 84; k++) {
    let mean = 0;
    for (let d = 1; d <= 6; d++) mean += (lev.get(k - d) + lev.get(k + d)) / 12;
    assert.ok(lev.get(k) - mean < 7, `${k}: ${(lev.get(k) - mean).toFixed(1)} dB over its neighbours`);
  }
});
test('the board as heard: under its lowest resonance the pressure falls as f² (this as f⁴), and no resonance stands out of the two-octave mean', () => {
  for (const k of [KEY_LO, 60, KEY_HI]) {
    // a board moving against its stiffness: pressure ∝ acceleration ∝ f² for a given force, and each
    // mode's own 1/(1 − (f/f_k)²) on top, small this far under the lowest (218 Hz): 16 to 18 an octave
    const r = M.boardResponse(k, 40) / M.boardResponse(k, 20);
    assert.ok(r > 16 && r < 18, `${k}: × ${r.toFixed(2)} from 20 to 40 Hz`);
    for (let f = 20; f < 16000; f *= 2 ** (1 / 12)) {
      const step = 10 * Math.log10(M.boardResponse(k, f * 2 ** (1 / 12)) / M.boardResponse(k, f));
      assert.ok(Math.abs(step) < 2.5, `${k}: ${step.toFixed(2)} dB in a semitone at ${f.toFixed(0)} Hz`);
    }
  }
});
test('the tangent\'s give: above its bounce the key and finger are a mass on the strings\' end, and partial n sounds sharp by G/(2Mωₙ²), G = Σ 2T/L; twice the mass, half of it', () => {
  for (const [k, n] of [[KEY_LO, 8], [36, 8], [48, 6], [60, 4], [72, 3]]) {
    const p = P({ detune: 0 }), c = M.course(k, p), w = 2 * PI * M.partials(k, 0, p)[n - 1].f;
    const G = c.strings.reduce((sum, x) => sum + (2 * x.Tnom) / c.L, 0), mass = (1200 / Math.LN2) * (G / (2 * 0.012 * w * w));
    near(M.give(k, p, n) / mass, 1, 0.03, `${k} partial ${n}: ${M.give(k, p, n).toFixed(3)} ¢ vs ${mass.toFixed(3)}`);
    near(M.give(k, { ...p, mass: 24 }, n) / M.give(k, p, n), 0.5, 0.02, `${k}: a 24 g key`);
    // and the lower the partial the more
    assert.ok(M.give(k, p, 2) > 3 * M.give(k, p, 4) && M.give(k, p, 4) > 0, `${k}: ${[2, 4].map((i) => M.give(k, p, i).toFixed(1))}`);
  }
  assert.ok(M.give(36, P(), 1) > 50 && M.give(60, P(), 1) < 12, 'tens of cents at C, a few at c¹');
  // the fundamental most of all: sharp where the note is above the tangent's own bounce on the strings
  // (a mass M on the springs ΣT(1/L + 1/a)), flat in the deep bass where it is below
  for (let k = 21; k <= 89; k++) {
    const p = P({ detune: 0 }), c = M.course(k, p), bounce = Math.sqrt((c.strings[0].Tnom + c.strings[1].Tnom) * (1 / c.L + 1 / c.a) / 0.012) / (2 * PI), f = M.partials(k, 0, p)[0].f;
    if (Math.abs(f / bounce - 1) < 0.15) continue; // (it is neither, on the bounce itself)
    const g = [1, 2].map((n) => M.give(k, p, n)), what = `${k}: ${g[0].toFixed(1)} ¢ at ${f.toFixed(0)} Hz, the bounce ${bounce.toFixed(0)}`;
    assert.equal(Math.sign(g[0]), Math.sign(f - bounce), what);
    assert.ok(Math.abs(g[0]) > (f > bounce ? 3 : 1.5) * g[1], what);
  }
});
test('tuned by ear: the partials\' shifts, each weighed by its share of the sound (1/n² from the stroke, times the board\'s response), average to nothing', () => {
  // (each of the first 32 partials' shifts solved for here; the model solves six and lets the rest fall as 1/n²)
  const mean = (k, p) => {
    const parts = M.partials(k, 0, p);
    let sum = 0, weight = 0;
    for (let n = 1; n <= Math.min(32, parts.length); n++) { const w = M.boardResponse(k, parts[n - 1].f) / (n * n); sum += w * M.give(k, p, n); weight += w; }
    return sum / weight;
  };
  for (let k = 21; k <= 108; k += 3) {
    const p = P({ detune: 0 }), rigid = M.course(k, p).centsNominal;
    near(rigid + mean(k, p), 0, 0.1, `${k}: the weighted mean`);
    near(rigid + M.heard(k, p), 0, 1e-3, `${k}: as the model has it`);
    // where the fundamental carries the note it is on pitch; in the bass the partials above it are,
    // and the fundamental, which the board hardly answers there, is left where the tangent puts it
    const at = (n) => rigid + M.give(k, p, n);
    if (k >= 60) assert.ok(Math.abs(at(1)) < 2, `${k}: fundamental ${at(1).toFixed(2)} ¢`);
    if (k >= KEY_LO && k < 48) {
      assert.ok(Math.abs(at(1)) > 15, `${k}: fundamental ${at(1).toFixed(1)} ¢`);
      for (const n of [3, 4, 5, 6]) assert.ok(Math.abs(at(n)) < 10, `${k} partial ${n}: ${at(n).toFixed(2)} ¢`);
    }
  }
  // the 4′s on: the pair still tuned so
  for (const k of [KEY_LO, 36, 48]) { const p = P({ detune: 0, octave: true }); near(M.course(k, p).centsNominal + mean(k, p), 0, 0.15, `${k} with its 4′`); }
});
test('a 4′ string is tuned to its pair, a beatless octave: its fundamental on their second partial (on a rigid nut), and the tangent moves the two as one', () => {
  for (const k of [KEY_LO, 36, 43, 52]) {
    const p = P({ detune: 0, octave: true });
    near(cents(M.partials(k, 2, p)[0].f, M.partials(k, 0, p)[1].f), 0, 1e-6, `${k}: rigid`);
    near(M.give(k, p, 1, 2), M.give(k, p, 2, 0), 0.02, `${k}: the same shift`);
    // more strings on the tangent at that partial, more give than the pair alone has
    assert.ok(M.give(k, p, 2) > 1.2 * M.give(k, P({ detune: 0 }), 2), `${k}: ${M.give(k, p, 2).toFixed(1)} ¢ with the 4′`);
  }
});

console.log('engine');
test('in tune by ear across the compass at the default touch: each partial that sounds is where the model puts it (within 0.5 ¢), and the loudest within 6 ¢ of the note (the wire\'s own stiffness aside)', () => {
  for (const k of [KEY_LO, 36, 43, 48, 55, 60, 67, 72, 79, 84, KEY_HI]) {
    const p = P({ detune: 0 }), { L } = hold(k, 0.6, 1.3, p), parts = M.partials(k, 0, p), f = keyFreq(k);
    const heard = [];
    for (let n = 1; n <= Math.min(6, parts.length); n++) {
      const want = partialAt(k, n, p), got = peakFreq(L, 0.3 * FS, 1.3 * FS, want, 20);
      // (from n × the note, were the string limp: its stiffness sharpens partial n by fₙ/(n f₁))
      heard.push({ n, level: tone(L, got, 0.3 * FS, 1.3 * FS), off: cents(got, want), note: cents(got, (f * parts[n - 1].f) / parts[0].f) });
    }
    const top = heard.reduce((a, b) => (b.level > a.level ? b : a));
    for (const h of heard) if (h.level > 0.01 * top.level) assert.ok(Math.abs(h.off) < 0.5, `${k} partial ${h.n}: ${h.off.toFixed(2)} ¢ from the model`);
    assert.ok(Math.abs(top.note) < 6, `${k}: its loudest partial (${top.n}) ${top.note.toFixed(2)} ¢ from the note`);
  }
});
test('the keyboard\'s tuning: A = 415 Hz and ¼-comma meantone move the notes by their cents', () => {
  const sounds = (k, p) => peakFreq(hold(k, 0.6, 1.2, p).L, 0.4 * FS, 1.2 * FS, partialAt(k, 1, p));
  for (const [k, o, c] of [[69, { pitch: 415 }, cents(415, 440)], [64, { temperament: 'meantone' }, -3.42], [60, { temperament: 'meantone' }, 10.26]]) {
    const moved = cents(sounds(k, P({ detune: 0, ...o })), sounds(k, P({ detune: 0 })));
    assert.ok(Math.abs(moved - c) < 1, `${k}: ${moved.toFixed(2)} ¢ for ${c.toFixed(2)}`);
  }
});
test('the tangent settles where the model says, and stays on the strings while the key is down', () => {
  for (const k of [36, 60, 84]) {
    const { e } = hold(k, 0.6, 0.6), v = e.voices[0];
    assert.equal(v.phase, 'held');
    near(v.z / M.restHeight(k, P(), DEFAULTS.press), 1, 0.01, `${k}: tangent height`);
    near(v.T / M.course(k, P()).strings[0].Tnom, 1, 1e-4, `${k}: tension`);
  }
});
test('pressing harder sounds sharper, as the model says (within 1.5 ¢), and lighter flatter', () => {
  for (const [k, press] of [[48, 5], [60, 0.9], [72, 5], [84, 0.9]]) {
    // (from the note as the default touch sounds it)
    const f = partialAt(k, 1), at = (o) => peakFreq(hold(k, 0.6, 1.2, P({ detune: 0, ...o })).L, 0.4 * FS, 1.2 * FS, f);
    const got = cents(at({ press }), at({}));
    near(got, M.cents(k, P(), press), 1.5, `${k} at ${press} N`);
    assert.ok(press > 2 ? got > 2 : got < -1, `${k}: ${got.toFixed(2)} ¢`);
  }
});
test('aftertouch presses the key harder: sharper, up to the key bed', () => {
  const pitch = (pr) => cents(peakFreq(run(P({ detune: 0 }), [[0, 'on', 72, 0.6], [0.05, 'pressure', pr, 72]], 1.2).L, 0.4 * FS, 1.2 * FS, keyFreq(72)), keyFreq(72));
  const a = pitch(0), b = pitch(0.3), c = pitch(1);
  assert.ok(b > a + 2 && c > b, `${a.toFixed(2)}, ${b.toFixed(2)}, ${c.toFixed(2)} ¢`);
  const { e } = run(P(), [[0, 'on', 72, 0.6], [0.05, 'pressure', 1, -1]], 0.6); // channel pressure too
  assert.ok(e.voices[0].z > M.restHeight(72, P(), DEFAULTS.press) * 1.3, 'channel pressure lifts the tangent');
});
test('Bebung: the pitch wavers at its rate, with the depth the wheel gives', () => {
  const rate = 5, track = (beb) => {
    const ts = [];
    run(P({ bebung: beb, rate }), [[0, 'on', 72, 0.6]], 2, { hook: (e, s) => { if (s > 0.6 * FS) ts.push(e.voices[0].T); } });
    return ts;
  };
  const still = track(0), shaky = track(0.6);
  const spread = (ts) => 600 * Math.log2(Math.max(...ts) / Math.min(...ts));
  assert.ok(spread(still) < 0.05, `no Bebung: ${spread(still)} ¢`);
  assert.ok(spread(shaky) > 3, `Bebung: ${spread(shaky).toFixed(2)} ¢ peak to peak`);
  // its period, from the tension's upward crossings of its mean
  const m = shaky.reduce((a, b) => a + b, 0) / shaky.length, ups = [];
  for (let i = 1; i < shaky.length; i++) if (shaky[i - 1] < m && shaky[i] >= m) ups.push(i);
  const period = ((ups.at(-1) - ups[0]) / (ups.length - 1)) * (128 / FS);
  near(period, 1 / rate, 0.01, 'period (s)');
  // MPE's slide gives one note its own
  const own = [];
  run(P(), [[0, 'slide', 0.6, 72], [0, 'on', 72, 0.6]], 1.5, { hook: (e, s) => { if (s > 0.6 * FS) own.push(e.voices[0].T); } });
  assert.ok(spread(own) > 3, `slide: ${spread(own)}`);
});
test('a heavier key and finger push the strings further: the note starts sharper and settles', () => {
  const over = (mass) => { let mx = 0; const { e } = run(P({ mass }), [[0, 'on', 60, 0.9]], 0.4, { hook: (e) => { mx = Math.max(mx, e.voices[0].T); } }); return [mx / e.voices[0].T, e.voices[0].T]; };
  const [light, Tl] = over(6), [heavy, Th] = over(36);
  assert.ok(heavy > light && heavy > 1.002, `peak tension ×${light.toFixed(4)} (6 g), ×${heavy.toFixed(4)} (36 g)`);
  near(Th / Tl, 1, 1e-3, 'both settle at the same tension');
});
test('the stroke: about 0.5 m/s for an ordinary note (Thwaites and Fletcher\'s C4), 1.2 to 1.4 at the loudest (d\'Alessandro 2009, four clavichords), and at 1.14 m/s A4 starts some 30 ¢ sharp (d\'Alessandro 2010)', () => {
  near(tangentSpeed(DEFAULTS.velocity), 0.5, 0.05, 'ordinary');
  near(tangentSpeed(1), 1.3, 0.11, 'loudest');
  // the engine's: the tangent's first rise, before the strings have slowed it (its mean speed over the first third of a millisecond)
  for (const v of [0.6, 1]) {
    const e = new ClavichordEngine(FS), x = new Float32Array(16);
    e.setParams(P()); e.noteOn(60, v); e.process(x, x, 16);
    near(e.voices[0].z / (16 / FS) / tangentSpeed(v), 0.96, 0.05, `velocity ${v}`);
  }
  const p = P({ detune: 0 }), v = Math.log10(1.14 / 0.12);
  let peak = 0;
  const { e } = run(p, [[0, 'on', 69, v]], 0.5, { hook: (e) => { peak = Math.max(peak, e.voices[0].T); } }), over = 600 * Math.log2(peak / e.voices[0].T);
  assert.ok(over > 20 && over < 45, `${over.toFixed(1)} ¢ over`);
  // and an ordinary note has settled within 1 ¢ in a tenth of a second
  const T = [];
  run(p, [[0, 'on', 69, 0.6]], 0.6, { hook: (e, s) => { if (s > 0.1 * FS) T.push(e.voices[0].T); } });
  assert.ok(600 * Math.log2(Math.max(...T) / Math.min(...T)) < 1, 'settled');
});
test('the pair drains into the bridge together: in phase it loses twice each string\'s share, and once the two have slipped apart the note dies more slowly (Weinreich 1977; Thwaites and Fletcher)', () => {
  // A3, on the board's lowest resonance, where the bridge takes most: its fundamental's fall, in 1/s
  const k = 57, at = (o, t) => { const p = P(o), { L } = at.x === o ? at.y : (at.x = o, at.y = hold(k, 0.6, 2.2, p)), f = partialAt(k, 1, p); return tone(L, f, (t - 0.04) * FS, (t + 0.04) * FS); };
  const rate = (o, a, b) => Math.log(at(o, a) / at(o, b)) / (b - a);
  const one = { detune: 0, listing: 1 }, m = M.partials(k, 0, P(one))[0];
  // what is left, the tangent's: the pair on a mass M with the finger's damping R, σ = 2(T/L) Re 1/(R + iωM)
  const c = M.course(k, P(one)), w = 2 * PI * m.f, tangent = ((2 * c.strings[0].Tnom) / c.L) * (2.5 / (2.5 ** 2 + (w * 0.012) ** 2));
  const got = rate(one, 0.06, 0.16), want = m.sigma + m.sigB + tangent;
  near(got / want, 1, 0.12, `in phase: ${got.toFixed(1)}/s, of ${want.toFixed(1)} (${m.sigB.toFixed(1)} each to the bridge)`);
  const two = { detune: 1.5, listing: 1 }, late = rate(two, 1, 2);
  assert.ok(late < 0.4 * rate(two, 0.06, 0.16), `then ${late.toFixed(1)}/s`);
});
test('velocity: the brass tangent starts every partial at once; faster is louder, and the tone hardly changes (d\'Alessandro 2010, Jiolat et al. 2021: the spectrum\'s slope stays)', () => {
  // measured at the strings' own partials (stiffness stretches them above n·f)
  const k = 48, fp = M.partials(k, 0, P()).map((m) => m.f), at = (v) => hold(k, v, 0.5).L;
  const soft = at(0.2), hard = at(0.9);
  const lo = (x) => tone(x, fp[0], 0.02 * FS, 0.3 * FS), hi = (x) => tone(x, fp[7], 0.02 * FS, 0.3 * FS) + tone(x, fp[8], 0.02 * FS, 0.3 * FS);
  assert.ok(dB(rms(hard, 0, 0.3 * FS) / rms(soft, 0, 0.3 * FS)) > 8, 'louder');
  assert.ok(Math.abs(dB(hi(hard) / lo(hard) / (hi(soft) / lo(soft)))) < 3, `the 8th and 9th partials against the 1st: ${dB(hi(hard) / lo(hard) / (hi(soft) / lo(soft))).toFixed(1)} dB more`);
  assert.ok(hi(soft) > 0.01 * lo(soft), 'even a soft stroke has its upper partials');
});
test('the note holds while the key does, and the listing stops the string within a fraction of a second of the release', () => {
  const k = 60, { L, e } = run(P(), [[0, 'on', k, 0.6], [1.5, 'off', k]], 2.4);
  const held = rms(L, 1.3 * FS, 1.5 * FS), after = rms(L, 1.9 * FS, 2.1 * FS);
  assert.ok(held > 1e-3 * rms(L, 0, 0.2 * FS), 'still sounding after 1.3 s');
  assert.ok(dB(after / held) < -40, `0.4 s after the release: ${dB(after / held).toFixed(1)} dB`);
  assert.equal(e.voiceCount(), 0, 'and the voice is gone');
  // the release itself is a soft knock, well under the stroke
  assert.ok(peakOf(L, 1.5 * FS, 1.6 * FS) < 0.5 * peakOf(L, 0, 0.1 * FS), 'release under the stroke');
});
test('the release flicks the strings as fast as the key comes up: with the note dead under the tangent, a slow lift\'s sound is less than a middling one\'s and a fast one\'s more', () => {
  for (const k of [KEY_LO, 60, 84]) {
    const [slow, mid, fast] = [0.05, 0.5, 0.95].map((v) => { const { L } = run(P(), [[0, 'on', k, 0.6], [8, 'off', k, v]], 9); return rms(L, 8 * FS, 9 * FS); });
    assert.ok(slow < 0.5 * mid && fast > 1.5 * mid, `${k}: × ${(slow / mid).toFixed(2)} and × ${(fast / mid).toFixed(2)}`);
  }
});
test('without the listing the afterlength rings, and the release takes far longer', () => {
  const k = 60, ev = [[0, 'on', k, 0.6], [1, 'off', k]];
  const wet = run(P(), ev, 1.6).L, bare = run(P({ listing: 0.03 }), ev, 1.6).L;
  assert.ok(dB(rms(bare, 1.3 * FS, 1.5 * FS) / rms(wet, 1.3 * FS, 1.5 * FS)) > 20, 'release');
  // the afterlength's own pitch, c/2a, sounds along with the note while it is held
  const c = M.course(k, P({ listing: 0.03 })), fa = M.partials(k, 0, P({ listing: 0.03 }), 'after')[0].f;
  assert.ok(Math.abs(fa - Math.sqrt(c.strings[0].Tnom / c.strings[0].mu) / (2 * c.a)) / fa < 0.01, 'afterlength pitch');
  const near0 = (x) => tone(x, fa, 0.05 * FS, 0.5 * FS) / tone(x, fa * 1.07, 0.05 * FS, 0.5 * FS);
  assert.ok(near0(bare) > 3 * near0(wet), `afterlength line: ${near0(bare).toFixed(1)} vs ${near0(wet).toFixed(1)}`);
});
test('fretted: the upper key of a pair stops the lower note and sounds its own; let it go and the lower speaks again', () => {
  const fr = P({ fretting: 'fretted', detune: 0 }), f0 = keyFreq(60), f1 = keyFreq(61);
  const { L } = run(fr, [[0, 'on', 60, 0.6], [0.6, 'on', 61, 0.6], [1.6, 'off', 61]], 2.6);
  assert.ok(tone(L, f0, 0.1 * FS, 0.6 * FS) > 30 * tone(L, f1, 0.1 * FS, 0.6 * FS), 'C4 first');
  assert.ok(tone(L, f1, 0.8 * FS, 1.6 * FS) > 100 * tone(L, f0, 0.8 * FS, 1.6 * FS), 'C♯4 alone once its tangent is down');
  assert.ok(Math.abs(cents(peakFreq(L, 0.8 * FS, 1.6 * FS, f1), f1)) < 3, 'C♯4 in tune on the shared string');
  assert.ok(tone(L, f0, 1.7 * FS, 2.6 * FS) > 30 * tone(L, f1, 1.7 * FS, 2.6 * FS), 'C4 again');
  // unfretted, both sound together
  const both = run(P({ detune: 0 }), [[0, 'on', 60, 0.6], [0.3, 'on', 61, 0.6]], 1.3).L;
  assert.ok(tone(both, f0, 0.5 * FS, 1.3 * FS) > 0.2 * tone(both, f1, 0.5 * FS, 1.3 * FS), 'unfretted: C4 rings on');
  // D and A are free: D–E♭ sound together even fretted
  const de = run(fr, [[0, 'on', 62, 0.6], [0.3, 'on', 63, 0.6]], 1).L;
  assert.ok(tone(de, keyFreq(62), 0.4 * FS, FS) > 0.2 * tone(de, keyFreq(63), 0.4 * FS, FS), 'D4 with E♭4');
});
test('4′ strings in the bass: one line with the pair\'s at each even partial, the 4th and 8th stronger, the 2nd weaker (a half wave and a whole one reach the bridge opposed); none above e', () => {
  // levels against the 3rd partial, which a 4′ has no part in
  const k = 36, levels = (octave) => {
    const p = P({ octave, detune: 0 }), { L } = hold(k, 0.6, 1.3, p);
    const at = (n) => { const want = partialAt(k, n, p), got = peakFreq(L, 0.3 * FS, 1.3 * FS, want, 20); return { n, level: tone(L, got, 0.3 * FS, 1.3 * FS), off: cents(got, want) }; };
    const third = at(3).level;
    return [2, 4, 8].map((n) => { const h = at(n); return { ...h, level: h.level / third }; });
  };
  const [w2, w4, w8] = levels(true), [o2, o4, o8] = levels(false);
  for (const h of [w2, w4]) assert.ok(Math.abs(h.off) < 0.5, `partial ${h.n} with the 4′: ${h.off.toFixed(2)} ¢ from the model`);
  assert.ok(w4.level > 1.15 * o4.level && w8.level > 1.15 * o8.level, `4th × ${(w4.level / o4.level).toFixed(2)}, 8th × ${(w8.level / o8.level).toFixed(2)}`);
  assert.ok(w2.level < 0.6 * o2.level, `2nd × ${(w2.level / o2.level).toFixed(2)}`);
  assert.equal(M.course(36, P({ octave: true })).strings.length, 3);
  assert.equal(M.course(M.OCTAVE_TOP + 1, P({ octave: true })).strings.length, 2);
  near(M.course(36, P({ octave: true })).strings[2].f0 / M.course(36, P({ octave: true })).strings[0].f0, 2, 0.01, 'an octave up');
});
test('the pair: two strings, the detune apart', () => {
  const c = M.course(60, P({ detune: 4 }));
  assert.equal(c.strings.length, 2);
  const d = cents(c.strings[0].f0, c.strings[1].f0);
  assert.ok(d > 2 && d < 6.5, `${d}`);
  near(cents(M.course(60, P({ detune: 0 })).strings[0].f0, M.course(60, P({ detune: 0 })).strings[1].f0), 0, 1e-9, 'none');
});
test('without the soundboard: the bridge force, still the note, its board resonances gone', () => {
  const k = 60, f = keyFreq(k), on = hold(k, 0.6, 0.8).L, off = hold(k, 0.6, 0.8, P({ soundboard: false })).L;
  assert.ok(rms(off, 0, 0.8 * FS) > 0.1 * rms(on, 0, 0.8 * FS), 'audible');
  assert.ok(Math.abs(cents(peakFreq(off, 0.3 * FS, 0.8 * FS, f), peakFreq(on, 0.3 * FS, 0.8 * FS, f))) < 0.5, 'at the same pitch');
});
test('without the soundboard a chord is its notes\' sum on either side (each side\'s high-pass its own)', () => {
  // (the two sides once shared one, scaled by the chord\'s left-right ratio, which runs away wherever the notes cancel)
  const p = P({ soundboard: false }), keys = [36, 53, 72, 89], play = (ks) => run(p, ks.map((k) => [0, 'on', k, 0.8]), 0.5);
  const all = play(keys), one = keys.map((k) => play([k]));
  for (const s of ['L', 'R']) { const n = all[s].length, d = rms(all[s].map((v, i) => v - one.reduce((t, o) => t + o[s][i], 0)), 0, n) / rms(all[s], 0, n); assert.ok(d < 1e-3, `${s}: off by ${d}`); }
});
test('every key from A0 to C8 plays, with no NaN; its fundamental where the tangent\'s give leaves it (within 3 ¢) from F up, its 2nd partial from FF', () => {
  for (let k = 21; k <= 108; k += 3) {
    // the deep bass over a longer window, to resolve its fundamental from the 2nd partial's leakage
    const f = partialAt(k, 1), sec = k < 36 ? 2 : 0.7, { L } = hold(k, 0.6, sec, P({ detune: 0 }));
    assert.ok(L.every(Number.isFinite), `${k}: NaN`);
    assert.ok(rms(L, 0.1 * FS, sec * FS) > 1e-4, `${k}: sounds (${rms(L, 0.1 * FS, sec * FS).toExponential(1)})`);
    // (below F the tangent bounces on the strings near the fundamental and takes it: there, the 2nd partial)
    if (k < KEY_LO) continue;
    const g = k < 41 ? partialAt(k, 2) : f, c = cents(peakFreq(L, 0.2 * FS, sec * FS, g), g);
    assert.ok(Math.abs(c) < 3, `${k}: ${c.toFixed(2)} ¢`);
  }
});
test('output level is sane: a note peaks 0.02–0.6, a ten-note chord under 1', () => {
  let pk = 0;
  for (const k of [29, 41, 53, 60, 72, 84, 89]) pk = Math.max(pk, peakOf(hold(k, 1, 0.3).L));
  assert.ok(pk > 0.02 && pk < 0.6, `peak ${pk}`);
  const chord = run(P(), [36, 43, 48, 52, 55, 60, 64, 67, 72, 76].map((k) => [0, 'on', k, 1]), 0.5);
  assert.ok(peakOf(chord.L) < 1 && peakOf(chord.R) < 1, `chord ${peakOf(chord.L)}`);
});
test('every preset plays', () => {
  for (const pr of PRESETS) {
    const { L } = hold(60, 0.7, 0.4, P(pr.p));
    assert.ok(L.every(Number.isFinite) && rms(L, 0, L.length) > 1e-4, pr.name);
  }
});
test('CPU: ten held bass notes render faster than 3× real time', () => {
  const t0 = performance.now();
  run(P(), [29, 31, 33, 34, 36, 38, 40, 41, 43, 45].map((k) => [0, 'on', k, 0.7]), 2);
  const ms = performance.now() - t0;
  assert.ok(ms < 2000 / 3, `${ms.toFixed(0)} ms for 2 s`);
});

// What the Quality setting trims (README): fewer courses at once, fewer partials, counted.
test('Quality: Medium and Low sound fewer courses at once and fewer partials; a note keeps its pitch and level', () => {
  for (const [quality, cap] of [['high', 20], ['medium', 14], ['low', 9]]) {
    const { e } = run(P(), Array.from({ length: 24 }, (_, i) => [0.02 * i, 'on', 36 + 2 * i, 0.6]), 1, { quality });
    assert.equal(e.voices.filter((v) => v.fade === 1).length, cap, `${quality}: courses`);
  }
  const N = (quality) => hold(36, 0.6, 0.05, P(), { quality }).e.voices[0].N;
  assert.ok(N('high') === 96 && N('medium') <= 48 && N('low') <= 28, `${N('high')}, ${N('medium')}, ${N('low')}`);
  for (const k of [36, 60, 84]) {
    const f = k < 41 ? partialAt(k, 3) : keyFreq(k), hi = hold(k, 0.6, 0.8).L; // (C2's 3rd partial is its loudest)
    for (const quality of ['medium', 'low']) {
      const x = hold(k, 0.6, 0.8, P(), { quality }).L, c = cents(peakFreq(x, 0.2 * FS, 0.8 * FS, f), peakFreq(hi, 0.2 * FS, 0.8 * FS, f)), d = dB(rms(x, 0, x.length) / rms(hi, 0, hi.length));
      assert.ok(Math.abs(c) < 0.2 && Math.abs(d) < 1.5, `key ${k} at ${quality}: ${c.toFixed(3)} ¢, ${d.toFixed(2)} dB`);
    }
  }
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
