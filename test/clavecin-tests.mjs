// Clavecin électrique checks: the bowl's modes against Rayleigh's thin hemisphere, the table against
// the FEM, sparks against Kuffel's breakdown law, the clapper's charge against the sphere on a plane,
// the conductor's leak and corona, then the engine: the shuttle's threshold, rate and bridging, the
// lever's spark at the breakdown distance, the charge run down by the clappers, what the hints claim,
// the five dimensions, MPE, levels, stability, Quality and CPU.
// Run: node test/clavecin-tests.mjs
//
// The model and the engine are the C++ (native/instruments/clavecin), built as WebAssembly: the
// model's functions through clavecin-wasm.js.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, GROUPS, PRESETS, KEY_LO, KEY_HI } from '../clavecin/src/clavecin-instrument.js';
import { wasmModel } from '../clavecin/src/clavecin-wasm.js';
import { TIMBRE } from '../clavecin/src/timbre-table.js';
import { T_D, HOLE, NU, timbreGeom } from '../clavecin/src/timbre.js';
import { meshWall, modesOf, TAU } from '../carillon/src/bell-fem.js';
import { surfaceShape, lerp } from '../carillon/src/bell-profile.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq } from '../shared/dsp.js';
import { TUNING_KEEP, TUNING_PARAMS } from '../shared/tuning.js';

const ClavecinEngine = await loadEngine(INSTRUMENT);
const M = await wasmModel();

const FS = 48000, LIGNE = 0.0022558, EPS0 = 8.8541878128e-12;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const dB = (a, b) => 20 * Math.log10(a / b);
const near = (a, b, tol, what) => assert.ok(Math.abs(a / b - 1) < tol, `${what}: ${a} against ${b}`);

// Run the engine through events ([t, 'on', key, vel] | [t, 'off', key, vel] | [t, 'params', P] |
// [t, 'msg', message]) in 128-sample blocks, as the AudioWorklet does; tap(e, t) after each block.
function run(params, events, sec, { fs = FS, tap, quality } = {}) {
  const e = new ClavecinEngine(fs);
  if (quality) e.setQuality(quality);
  e.setParams(params);
  const ev = [...events].sort((a, b) => a[0] - b[0]);
  const n = Math.round(sec * fs), L = new Float64Array(n), R = new Float64Array(n), bL = new Float32Array(128), bR = new Float32Array(128);
  for (let s = 0, j = 0; s < n; s += 128) {
    while (j < ev.length && ev[j][0] * fs <= s) {
      const [, type, a, b] = ev[j++];
      if (type === 'on') e.noteOn(a, b); else if (type === 'off') e.noteOff(a, b ?? -1); else if (type === 'params') e.setParams(a); else if (type === 'msg') e.handle(a);
    }
    e.process(bL, bR, 128);
    for (let i = 0; i < 128 && s + i < n; i++) { L[s + i] = bL[i]; R[s + i] = bR[i]; }
    tap?.(e, (s + 128) / fs);
  }
  return { L, R, e };
}
const rms = (x, a = 0, b = x.length) => { let s = 0; a = Math.round(a); b = Math.round(b); for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
const peak = (x) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return p; };
function tone(x, f, a, b) { // amplitude of f in x[a, b), Hann-windowed
  a = Math.round(a); b = Math.round(b);
  const w = (2 * Math.PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im) / ((b - a) / 4);
}
// one key held at the defaults (or o): strokes a second over [from, to), and the pair at the end
function held(o = {}, { key = 84, sec = 3.05, from = 1, vel = 0.7 } = {}) {
  let n0 = null;
  const r = run(P(o), [[0.05, 'on', key, vel]], sec, { tap: (e, t) => { if (n0 === null && t >= from) n0 = e.pair(key)?.strokes ?? 0; } });
  const p = r.e.pair(key);
  return { ...r, p, rate: (p.strokes - n0) / (sec - from) };
}

// Rayleigh's inextensional modes of a thin hemispherical shell (The Theory of Sound, §235 h): the
// bending energy of the changes of curvature over the kinetic energy of the motion, for the
// displacements that stretch no line of the middle surface, u_θ = u_φ = sinθ tanⁿ(θ/2),
// w = −(n + cosθ) tanⁿ(θ/2). His printed ratios, p₃/p₂ = 2.8102, p₄/p₂ = 5.4316.
function rayleigh(n, a, h, nu = NU) {
  const D = h ** 3 / (12 * (1 - nu * nu)), N = 4000, th0 = 1e-4, th1 = Math.PI / 2;
  const T = (t) => Math.tan(t / 2) ** n, ut = (t) => Math.sin(t) * T(t), w = (t) => -(n + Math.cos(t)) * T(t);
  const d = (f, t, e = 1e-5) => (f(t + e) - f(t - e)) / (2 * e);
  const bt = (t) => (ut(t) - d(w, t)) / a, bp = (t) => (ut(t) + (n * w(t)) / Math.sin(t)) / a;
  let U = 0, K = 0;
  for (let i = 0; i < N; i++) {
    const t = th0 + ((i + 0.5) * (th1 - th0)) / N, dt = (th1 - th0) / N, s = Math.sin(t), c = Math.cos(t) / s;
    const kt = d(bt, t) / a, kp = ((n * bp(t)) / s + c * bt(t)) / a, k2 = ((-n * bt(t)) / s + d(bp, t) - c * bp(t)) / a / 2;
    const dA = a * a * s * dt * Math.PI;
    U += (D / 2) * ((kt + kp) ** 2 - 2 * (1 - nu) * (kt * kp - k2 * k2)) * dA;
    K += (h / 2) * (2 * ut(t) ** 2 + w(t) ** 2) * dA;
  }
  return Math.sqrt(U / K); // ω, with E = ρ = 1
}

console.log('Clavecin électrique');

// ---- the bells -----------------------------------------------------------------------------------------
test('Rayleigh\'s thin hemisphere, by his energy method here: its modes at 1 : 2.8102 : 5.4316, as he prints them (within 0.1 %)', () => {
  const w = [2, 3, 4].map((n) => rayleigh(n, 0.5, 0.01));
  near(w[1] / w[0], 2.8102, 1e-3, 'p₃/p₂'); near(w[2] / w[0], 5.4316, 1e-3, 'p₄/p₂');
});
test('the FEM bowl tends to Rayleigh\'s as its wall thins (t/D 0.04 → 0.005): (2,0) within 11 % then 3.5 %, its partials\' ratios closing on his (within 7 % together at 0.005), the gap shrinking at every halving', () => {
  let last = Infinity;
  for (const tD of [0.04, 0.02, 0.01, 0.005]) {
    const mesh = meshWall(timbreGeom(tD, HOLE), 60, 2), f = [2, 3, 4].map((m) => Math.sqrt(modesOf(mesh, m, NU, 1)[0].lambda));
    const ray = rayleigh(2, 0.5 - tD / 2, tD), gap = Math.abs(f[1] / f[0] - 2.8102) / 2.8102 + Math.abs(f[2] / f[0] - 5.4316) / 5.4316;
    assert.ok(f[0] < ray && f[0] / ray > (tD > 0.03 ? 0.88 : tD < 0.006 ? 0.965 : 0.9), `t/D ${tD}: (2,0) ${(f[0] / ray).toFixed(3)} of Rayleigh's`);
    assert.ok(gap < last, `t/D ${tD}: the ratios no nearer`);
    last = gap;
  }
  assert.ok(last < 0.07, `at t/D 0.005: ${last.toFixed(3)}`);
});
test('the table is the FEM\'s, as built (tools/clavecin-timbre.mjs): its wall, its fundamental\'s λ and its first partials', () => {
  assert.equal(TIMBRE.tD, T_D);
  const mesh = meshWall(timbreGeom(T_D, HOLE), 60, 2), f = [2, 3, 4].map((m) => Math.sqrt(modesOf(mesh, m, NU, 1)[0].lambda));
  near(TIMBRE.lam2, f[0] ** 2, 1e-6, 'λ₂');
  near(TIMBRE.modes[1].r, f[1] / f[0], 1e-5, '(3,0)'); near(TIMBRE.modes[2].r, f[2] / f[0], 1e-5, '(4,0)');
  assert.deepEqual(TIMBRE.modes.slice(0, 3).map((m) => [m.m, m.k]), [[2, 0], [3, 0], [4, 0]]);
});
test('every bell is the same bowl cast for its note: f₂ = 56.26 Hz·m/D in bronze (10.75 cm at c², 2.69 cm at c⁴), its mass ρ·volume·D³ and capacitance 4πε₀D/2 with its wire\'s 3 pF', () => {
  const c = Math.sqrt(105e9 / 8700), k = (Math.sqrt(TIMBRE.lam2) / TAU) * c;
  near(k, 56.26, 2e-3, 'f₂·D');
  for (const [key, D] of [[72, 0.1075], [96, 0.0269]]) {
    const b = M.bell(keyFreq(key));
    near(b.D, D, 3e-3, `${key}: D`); near(b.D * b.f2, k, 1e-9, `${key}: f₂D`);
    near(b.mass, 8700 * TIMBRE.volume * b.D ** 3, 1e-9, `${key}: mass`);
    near(b.C, 4 * Math.PI * EPS0 * b.D / 2 + 3e-12, 1e-9, `${key}: C`);
  }
});
test('a pair\'s two bells sound unison cents apart: at 3 ¢ they beat about once a second at c² (the hint), as f·(2^(3/1200) − 1)', () => {
  const beat = keyFreq(72) * (2 ** (3 / 1200) - 1);
  assert.ok(beat > 0.8 && beat < 1.0, `${beat.toFixed(2)} Hz`);
  const { L } = held({ unison: 12 }, { key: 72, sec: 4.05 });
  const a = tone(L, keyFreq(72), 1 * FS, 4 * FS), b = tone(L, keyFreq(72) * 2 ** (12 / 1200), 1 * FS, 4 * FS), off = tone(L, keyFreq(72) * 2 ** (40 / 1200), 1 * FS, 4 * FS);
  assert.ok(a > 4 * off && b > 4 * off, `both pitches: ${a.toExponential(2)}, ${b.toExponential(2)} against ${off.toExponential(2)}`);
});

// ---- sparks, the clapper, the conductor -------------------------------------------------------------------
test('sparks: breakdown is Kuffel, Zaengl & Kuffel\'s eq. 5.103, 6.72√(pd) + 24.36 pd kV at 1 bar (31.4 kV across 1 cm, 4.6 kV across 1 mm), and sparkGap its inverse', () => {
  for (const d of [0.0005, 0.001, 0.004, 0.01]) {
    const pd = 1.01325 * d * 100;
    near(M.breakdown(d), 1000 * (6.72 * Math.sqrt(pd) + 24.36 * pd), 1e-9, `${d} m`);
    near(M.sparkGap(M.breakdown(d)), d, 1e-9, `inverse at ${d} m`);
  }
  near(M.breakdown(0.01), 31440, 2e-3, '1 cm'); near(M.breakdown(0.001), 4610, 3e-3, '1 mm');
});
test('the clapper: a sphere touching a plane in a field E takes (π²/6)·4πε₀r²E (Mednis: 1.645 q₀), and holds it at the plane\'s potential with capacitance (π²/6)·4πε₀r; a 3 mm brass ball is 0.96 g', () => {
  const r = 0.003, E = 8.1e5;
  near(M.contactCharge(r, E) / (4 * Math.PI * EPS0 * r * r * E), 1.6449, 1e-4, 'q/q₀');
  near(M.clapperCap(r) / (4 * Math.PI * EPS0 * r), 1.6449, 1e-4, 'C/4πε₀r');
  near(M.contactCharge(r, E) / M.clapperCap(r), r * E, 1e-12, 'its potential above the plane');
  near(M.clapperMass(r), 0.00096133, 1e-4, 'mass');
});
test('the clapper\'s first charge: a ball in a field E among ions of one sign fills until its own field turns them away, 3E at its pole against q/4πε₀r², so q = 12πε₀r²E (Pauthenier), 1.8 times a touch\'s; the clappers halve in radius over three octaves from c²', () => {
  const r = 0.003, E = 8.1e5, q = M.ionCharge(r, E);
  near(q / (4 * Math.PI * EPS0 * r * r), 3 * E, 1e-12, 'its own field against the pole\'s');
  near(q / M.contactCharge(r, E), 18 / Math.PI ** 2, 1e-9, 'against a touch\'s');
  near(M.clapperRadius(r, 72), r, 1e-12, 'at c²'); near(M.clapperRadius(r, 108), r / 2, 1e-12, 'three octaves up');
});
// ---- the blow -------------------------------------------------------------------------------------------
test('a blow on a block too heavy to move (a bell cast for 3 Hz, tonnes of it): the ball keeps the knob\'s share of its speed, and nearly lossless stays on for Hertz\'s 3.2145 (m/K)^0.4 v^−0.2 (41 µs at 15 cm/s), K = (4/3)E*√r', () => {
  const r = 0.003, Es = 1 / ((1 - 0.34 ** 2) / 100e9 + (1 - 0.33 ** 2) / 105e9);
  near(M.hertzK(r), (4 / 3) * Es * Math.sqrt(r), 1e-9, 'K');
  near(M.hertzTime(M.clapperMass(r), M.hertzK(r), 0.15), 41.2e-6, 0.01, 'τ');
  for (const metal of [0.1, 0.5, 0.9]) for (const speed of [0.05, 0.5]) near(M.blow(3, r, { metal, speed }).bounce, metal, 0.01, `bounce ${metal} at ${speed} m/s`);
  for (const speed of [0.05, 0.15, 0.5]) near(M.blow(3, r, { metal: 0.9, speed }).time, 3.2145 * (M.clapperMass(r) / M.hertzK(r)) ** 0.4 * speed ** -0.2, 0.04, `contact at ${speed} m/s`);
});
test('a blow makes no energy: what rings in the bell, moves it off and goes back with the ball is never more than the ball brought, at every key, for small and big clappers, struck low and high, on hard metal and dull', () => {
  let most = 0, least = 1;
  for (let k = 21; k <= 108; k++) for (const ball of [0.0015, 0.003, 0.006]) for (const strike of [0, 0.06, 0.3, 0.5]) for (const metal of [0.2, 0.9]) {
    const r = M.clapperRadius(ball, k), b = M.blow(keyFreq(k), r, { strike, metal }), E = 0.5 * M.clapperMass(r) * 0.15 ** 2, all = (b.heard + b.rest + b.ball) / E;
    assert.ok(all <= 1 + 1e-3, `${k}, ball ${ball}, strike ${strike}, metal ${metal}: ${all.toFixed(4)} of the energy`);
    most = Math.max(most, all); if (metal === 0.9) least = Math.min(least, all);
  }
  assert.ok(least > 0.75, `and hard metal loses little: ${least.toFixed(3)} left`);
  console.log(`        from ${least.toFixed(3)} (hard metal) to ${most.toFixed(3)} of it`);
});
test('in the engine too: after a pair\'s first stroke the energy in its bells and its clapper is no more than the clapper brought, at every key of the compass, and more than half of it rings', () => {
  for (let k = KEY_LO; k <= KEY_HI; k++) {
    let seen = null;
    run(P(), [[0.05, 'on', k, 0.7]], 0.6, { tap: (e) => { const p = e.pair(k); if (!seen && p?.strokes === 1) seen = p; } });
    const { m, stroke, bounce, EA, EB } = seen, E = 0.5 * m * stroke ** 2, rings = (EA + EB) / E;
    assert.ok(rings + bounce ** 2 <= 1, `${k}: ${(rings + bounce ** 2).toFixed(3)} of the clapper's energy`);
    assert.ok(rings > (k < 78 ? 0.35 : 0.5), `${k}: only ${rings.toFixed(3)} rings`);
  }
});
test('the blow against the same contact integrated here another way (Runge–Kutta, the FEM\'s modes solved here, the bell free to move off): its bounce at c², g², c³ and the energy of the first three partials', () => {
  const mesh = meshWall(timbreGeom(T_D, HOLE), 60, 2), H = 0.499081, h = 0.06, modes = [];
  for (let m = 0; m <= 12; m++) for (const x of modesOf(mesh, m, NU, 9)) {
    const r = Math.sqrt(x.lambda / TIMBRE.lam2); if (r > 40 || r < 0.01) continue;
    const lo = surfaceShape({ g: timbreGeom(T_D, HOLE), mesh }, x, 1).filter((p) => p.z < 0.45).sort((a, b) => a.z - b.z);
    modes.push({ m, r, w: lerp(lo.map((p) => p.z / H), lo.map((p) => p.w), h) });
  }
  assert.equal(modes.length, 50, 'modes under 40 × the lowest');
  const metal = 0.9, u = 0.15;
  let a = 0.5; for (let i = 0; i < 200; i++) a = a - (a - Math.log(1 + a) + metal * a + Math.log(1 - metal * a)) / (1 - 1 / (1 + a) + metal - metal / (1 - metal * a)); // λu for this bounce off a block, by Newton
  for (const k of [72, 79, 84]) {
    const b = M.bell(keyFreq(k)), r = M.clapperRadius(0.003, k), m = M.clapperMass(r), K = M.hertzK(r), n = modes.length;
    const sw = 1 / Math.sqrt(8700 * b.D ** 3), R = 0.49 * b.D, arm = R / 2 - h * b.H, give = 1 / b.mass + arm * arm / ((5 / 12) * b.mass * R * R);
    const w = modes.map((x) => 2 * Math.PI * b.f2 * x.r), g = modes.map((x) => x.w * sw);
    // y: ball x, v; bell x, v; then each mode's displacement and velocity
    const f = (y) => {
      const d = new Float64Array(y.length); let lip = y[2], lv = y[3];
      for (let j = 0; j < n; j++) { lip += g[j] * y[4 + 2 * j]; lv += g[j] * y[5 + 2 * j]; }
      const c = y[0] - lip, F = c > 0 ? K * c ** 1.5 * (1 + (a / u) * (y[1] - lv)) : 0;
      d[0] = y[1]; d[1] = -F / m; d[2] = y[3]; d[3] = F * give;
      for (let j = 0; j < n; j++) { d[4 + 2 * j] = y[5 + 2 * j]; d[5 + 2 * j] = F * g[j] - w[j] ** 2 * y[4 + 2 * j]; }
      return { d, c };
    };
    let y = new Float64Array(4 + 2 * n); y[1] = u;
    const dt = 2.5e-7, at = (k1, q) => y.map((v, i) => v + q * k1[i]);
    for (let i = 0; i < 4000; i++) { const k1 = f(y), k2 = f(at(k1.d, dt / 2)), k3 = f(at(k2.d, dt / 2)), k4 = f(at(k3.d, dt)); if (i > 40 && k1.c <= 0) break; y = y.map((v, j) => v + (dt / 6) * (k1.d[j] + 2 * k2.d[j] + 2 * k3.d[j] + k4.d[j])); }
    const o = M.blow(keyFreq(k), r);
    assert.equal(o.hits, 1, `${k}: one contact`);
    assert.ok(Math.abs(o.bounce + y[1] / u) < 0.02, `${k}: bounce ${o.bounce.toFixed(3)} against ${(-y[1] / u).toFixed(3)}`);
    for (const mm of [2, 3, 4]) { const j = modes.findIndex((x) => x.m === mm && x.r < 5), i = TIMBRE.modes.findIndex((x) => x.m === mm && x.k === 0); near(Math.abs(o.amp[i]) * u, Math.hypot(y[5 + 2 * j], w[j] * y[4 + 2 * j]), 0.02, `${k}: (${mm},0)`); }
  }
});
test('the conductor: with no keys and the globe still its charge leaks as V e^(−t/τ) (within 0.5 %); turned, it settles where the corona carries the globe\'s current off, a few hundred volts over the limit', () => {
  const tau = 30, { e } = run(P({ globe: 0, leak: tau }), [], 10);
  near(e.charge().V, P().limit * Math.exp(-10 / tau), 5e-3, 'V after 10 s');
  const turned = run(P(), [], 3).e.charge();
  near(M.corona(turned.V, P().limit) + turned.V * 60e-12 / P().leak, P().globe, 0.02, 'the globe\'s current, carried off');
  assert.ok(turned.V > P().limit + 200 && turned.V < P().limit + 800, `${turned.V.toFixed(0)} V`);
});

// ---- the engine ----------------------------------------------------------------------------------------
test('the shuttle: at the default 2.5 lignes it will not start below about 4 kV (none at 3 kV), then strikes quicker with the charge (5, 10, 12 strokes a second at 4, 10, 14 kV, ±20 %), at about 15 cm/s at c² at 14 kV', () => {
  assert.equal(held({ limit: 3000 }).p.strokes, 0, 'at 3 kV');
  for (const [kv, want] of [[4, 5], [10, 10], [14, 12]]) { const r = held({ limit: kv * 1000 }).rate; assert.ok(Math.abs(r / want - 1) < 0.2, `${kv} kV: ${r.toFixed(1)}/s`); }
  near(held({}, { key: 72 }).p.stroke, 0.15, 0.1, 'stroke speed at c² (m/s)');
});
test('the sparks jump the whole gap past about 19 kV (the limit hint): the clapper hovers in a crackle and no longer strikes, from 19.3 kV at c² to over 20.5 at c⁴; closer gaps bridge sooner (1.5 lignes: silent at 12.5 kV, striking at 11)', () => {
  assert.ok(held({ limit: 18000 }).rate > 9, 'striking at 18 kV');
  const hi = held({ limit: 19500 }, { key: 72 });
  assert.ok(hi.rate === 0 && hi.p.sparks > 50, `c² at 19.5 kV: ${hi.rate}/s, ${hi.p.sparks} sparks`);
  assert.ok(held({ limit: 20000 }, { key: 96 }).rate > 9, 'c⁴ still striking at 20 kV');
  assert.equal(held({ gap: 1.5 * LIGNE, limit: 12500 }).rate, 0, '1.5 lignes at 12.5 kV');
  assert.ok(held({ gap: 1.5 * LIGNE, limit: 11000 }).rate > 9, '1.5 lignes at 11 kV');
});
test('a key pressed again always speaks: at every key from c² to c⁴, 8 to 17.5 kV, 30 ms to 14 s after it was let go, its clapper strikes within the time a first press takes and 0.12 s more, and as loud', () => {
  const again = (key, limit, pause) => {
    let n = 0, t1 = null, t2 = null; const off = 1, on = off + pause;
    const { L } = run(P({ limit }), [[0, 'on', key, 0.7], [off, 'off', key], [on, 'on', key, 0.7]], on + 0.9, { tap: (e, t) => {
      const p = e.pair(key), s = p?.strokes ?? 0;
      if (t1 === null && s > 0) t1 = t;
      if (t <= on) n = s; else if (t2 === null && (s > n || s < n)) t2 = t - on;
    } });
    return { t1, t2, dB: dB(rms(L, (on + 0.4) * FS, (on + 0.9) * FS), rms(L, 0.4 * FS, 0.9 * FS)) };
  };
  let worst = 0, n = 0;
  for (const key of [72, 79, 84, 91, 96]) for (const limit of [8000, 14000, 17500]) for (const pause of [0.03, 0.08, 0.2, 0.45, 0.8, 1.4, 2.5, 4, 7, 14]) {
    const { t1, t2, dB: d } = again(key, limit, pause), what = `${key} at ${limit / 1000} kV after ${pause} s`; n++;
    assert.ok(t2 !== null && t2 < t1 + 0.12, `${what}: ${t2 === null ? 'silent' : `${(1000 * t2).toFixed(0)} ms, against ${(1000 * t1).toFixed(0)}`}`);
    assert.ok(Math.abs(d) < 5, `${what}: ${d.toFixed(1)} dB from the first`);
    worst = Math.max(worst, t2);
  }
  console.log(`        ${n} repeats, the slowest ${(1000 * worst).toFixed(0)} ms after its key`);
});
test('a key held on no charge speaks as the globe brings it up, and a pair pressed again while it rings takes the settings as they are now', () => {
  const e = run(P({ globe: 0 }), [], 0.01).e; e.setCharge(0); e.noteOn(84, 0.7);
  const l = new Float32Array(128), r = new Float32Array(128), go = (s) => { for (let i = 0; i < s * FS; i += 128) e.process(l, r, 128); };
  go(0.5); assert.equal(e.pair(84).strokes, 0, 'silent on no charge');
  e.setParams(P()); go(2); assert.ok(e.pair(84).strokes > 10, `${e.pair(84).strokes} strokes once charged`);
  const m = e.pair(84).m; e.noteOff(84, -1); go(1); e.setParams(P({ ball: 0.0015 })); e.noteOn(84, 0.7);
  near(e.pair(84).m, m / 8, 1e-9, 'the smaller clapper'); assert.ok(e.pair(84).EA > 0, 'the bells ring on');
});
test('the lever: the second bell goes to earth in one spark when the lever is the breakdown distance from the rod, at (1 − sparkGap(V)/throw) of the key\'s travel (within a sample block); its energy ½C_B V²', () => {
  const V = run(P(), [], 1).e.charge().V, C = M.bell(keyFreq(84)).C; // the charge settled before the key goes down
  for (const [vel, ms] of [[0.7, 12], [0.1, 12]]) {
    let at = null, W = 0;
    run(P(), [[1, 'on', 84, vel]], 1.4, { tap: (e, t) => { const p = e.pair(84); if (at === null && p?.leverSparks > 0) { at = t - 1; W = p.lever; } } });
    const want = (1 - M.sparkGap(V) / M.LEVER_GAP) * M.keyTime(ms, vel);
    assert.ok(Math.abs(at - want) < 2 * 128 / FS, `velocity ${vel}: ${at.toFixed(4)} s against ${want.toFixed(4)} s`);
    near(W, 0.5 * C * V * V, 0.02, `velocity ${vel}: the spark's energy`);
  }
});
test('Strike: a soft key starts the tremolo later (by 0.1–0.25 s at velocity 0.05 against 1), not otherwise: its strokes as fast and hard a second in', () => {
  const first = (vel) => { let t0 = null; const r = run(P(), [[0, 'on', 84, vel]], 2.5, { tap: (e, t) => { if (t0 === null && e.pair(84)?.strokes > 0) t0 = t; } }); return { t0, p: r.e.pair(84) }; };
  const soft = first(0.05), hard = first(1);
  const late = soft.t0 - hard.t0;
  assert.ok(late > 0.1 && late < 0.25, `${late.toFixed(3)} s later`);
  near(soft.p.stroke, hard.p.stroke, 0.05, 'stroke speed');
});
test('Lift: a slow lift lets the tremolo run on a stroke more and its tail is longer; none plays as a middling one; once both bells are at one potential the clapper swings on, striking a few more times (Delaborde: "two or three"), over under a second', () => {
  const after = (lv) => { let n0 = 0, n = 0, last = 1; const r = run(P(), [[0, 'on', 84, 0.7], [1, 'off', 84, lv]], 3, { tap: (e, t) => { const p = e.pair(84); if (!p) return; if (t <= 1) n0 = n = p.strokes; else if (p.strokes > n) { n = p.strokes; last = t; } } }); return { n: n - n0, last: last - 1, L: r.L }; };
  const slow = after(0.05), mid = after(0.5), none = after(-1);
  assert.deepEqual(none.L, mid.L);
  assert.ok(slow.n > mid.n || slow.last > mid.last, `slow ${slow.n} over ${slow.last.toFixed(2)} s, middling ${mid.n} over ${mid.last.toFixed(2)} s`);
  assert.ok(mid.n >= 2 && mid.n <= 6 && mid.last < 1, `${mid.n} strokes over ${mid.last.toFixed(2)} s`);
  assert.ok(rms(slow.L, 1.2 * FS, 2.5 * FS) > rms(mid.L, 1.2 * FS, 2.5 * FS), 'a longer tail');
});
test('Slide (the Lever knob, and a note\'s own slide): the bell left short of earth fills stroke by stroke and the tremolo slows and softens over seconds (3 mm: under 7 a second by 8–10 s); too wide a gap for the charge, and the clapper never starts', () => {
  let n8 = 0, n10 = 0;
  run(P({ leverGap: 0.003 }), [[0.05, 'on', 84, 0.7]], 10.05, { tap: (e, t) => { const p = e.pair(84); if (!p) return; if (Math.abs(t - 8) < 1.5e-3) n8 = p.strokes; n10 = p.strokes; } });
  const late = (n10 - n8) / 2, early = held().rate;
  assert.ok(late < 7 && late < 0.7 * early, `${late}/s late against ${early.toFixed(1)}/s`);
  assert.equal(held({ leverGap: 0.0045 }).p.strokes, 0, '4.5 mm short at 14 kV');
  const own = run(P(), [[0, 'msg', { type: 'slide', key: 84, value: 0.0045 }], [0.05, 'on', 84, 0.7]], 2).e.pair(84);
  assert.equal(own.strokes, 0, 'a note\'s own slide holds its lever there');
});
test('Press turns the globe harder: on the defaults, a full charge, it climbs only a little past the limit (0.4–1 kV), the strokes a little louder; on a fading charge it brings the bells back (+6 dB and more)', () => {
  const at = (o, pr) => { const r = run(P({ ...o, pressOn: true }), [[0.05, 'on', 84, 0.7], [0.05, 'msg', { type: 'pressure', value: pr }]], 8.05); return { V: r.e.charge().V, lvl: rms(r.L, 5 * FS, 8 * FS), p: r.e.pair(84) }; };
  const rest = at({}, 0), full = at({}, 1);
  assert.ok(full.V > rest.V + 400 && full.V < rest.V + 1000, `${rest.V.toFixed(0)} → ${full.V.toFixed(0)} V`);
  assert.ok(full.p.strokes >= rest.p.strokes && full.lvl > rest.lvl, 'no slower, and louder');
  const damp = { leak: 4, globe: 1e-7 };
  assert.ok(dB(at(damp, 1).lvl, at(damp, 0).lvl) > 6, 'a fading charge revived');
});
test('quick chords: each key let go takes C_B/(C + C_B) of the charge, a tenth at c³, to fill its bell again; four-note chords twice a second for 8 s leave the default globe as loud as they began, and bring 0.3 µA down by over 6 dB', () => {
  const C = 60e-12, CB = M.bell(keyFreq(84)).C, r0 = run(P({ globe: 0, leak: 3600 }), [[0, 'on', 84, 0.7], [0.03, 'off', 84]], 0.1).e.charge().V; // let go before its clapper has struck
  near(r0 / P().limit, C / (C + CB), 2e-3, 'what is left of the charge'); assert.ok(CB / (C + CB) > 0.08 && CB / (C + CB) < 0.11);
  const fall = (o) => { const { L } = run(P(o), Array.from({ length: 16 }, (_, i) => [72, 76, 79, 84].flatMap((k) => [[i / 2, 'on', k, 0.7], [i / 2 + 0.4, 'off', k]])).flat(), 8); return dB(rms(L, 7.5 * FS, 7.9 * FS), rms(L, 0, 0.4 * FS)); };
  const now = fall({}), slow = fall({ globe: 3e-7 });
  assert.ok(now > -2, `the default globe: ${now.toFixed(1)} dB`); assert.ok(slow < -6, `0.3 µA: ${slow.toFixed(1)} dB`);
});
test('the hints\' numbers: 0.3 µA keeps 12 notes held within 6 % of the limit; with the globe still one note runs the charge to about 10 kV in 20 s and six to under 4.5 kV; the Leyden jar (18 ×) holds six for a minute to within a third, the bare conductor 4 s', () => {
  const keys = [72, 74, 76, 77, 79, 81, 83, 84, 86, 88, 89, 91, 93, 95, 96, 73, 75, 78];
  const V = (o, n, sec) => { let lo = Infinity; const r = run(P(o), keys.slice(0, n).map((k) => [0.05, 'on', k, 0.7]), sec, { tap: (e, t) => { if (t > 1) lo = Math.min(lo, e.charge().V); } }); return { end: r.e.charge().V, lo }; };
  assert.ok(V({ globe: 3e-7 }, 12, 8).lo > 0.94 * P().limit, 'a dozen notes on 0.3 µA');
  const one = V({ globe: 0 }, 1, 20).end; assert.ok(one > 9000 && one < 11500, `one note: ${one.toFixed(0)} V`);
  assert.ok(V({ globe: 0 }, 6, 20).end < 4500, 'six notes');
  near((60e-12 + 1e-9) / 60e-12, 17.7, 0.01, 'the jar\'s store');
  const jar = V({ globe: 0, jar: true }, 6, 60).end, start = run(P(), [], 0.01).e.charge().V;
  assert.ok(jar > 0.6 * start && jar < 0.72 * start, `the jar after 60 s: ${(jar / start).toFixed(2)} of the charge`);
  const bare = V({ globe: 0 }, 6, 4).end; assert.ok(bare < 0.72 * start, `bare after 4 s: ${(bare / start).toFixed(2)}`);
});
test('the hints\' other claims: a small clapper flutters faster and taps lighter, a big one slower and heavier; a 3 cm thread needs 6 to 9 kV to start, a 40 cm one 2 to 3 kV; less bounce, a slower and softer tremolo at c²; a damp day holds only a low charge', () => {
  const s = held({ ball: 0.0015 }), b = held({ ball: 0.006 }), d = held();
  assert.ok(s.rate > 1.4 * d.rate && b.rate < 0.7 * d.rate, `rates ${s.rate}, ${d.rate}, ${b.rate}`);
  assert.ok(s.p.m * s.p.stroke < d.p.m * d.p.stroke && b.p.m * b.p.stroke > d.p.m * d.p.stroke, 'momentum of a stroke');
  for (const [key, lo, hi] of [[72, 8000, 9000], [96, 5700, 6500]]) { assert.equal(held({ thread: 0.03, limit: lo, globe: 0 }, { key }).p.strokes, 0, `${key}: 3 cm at ${lo} V`); assert.ok(held({ thread: 0.03, limit: hi, globe: 0 }, { key }).p.strokes > 3, `${key}: 3 cm at ${hi} V`); }
  assert.ok(held({ thread: 0.4, limit: 3000, globe: 0 }, { key: 72 }).p.strokes > 3, '40 cm at 3 kV');
  const def = held({}, { key: 72 }), lb = held({ bounce: 0.3 }, { key: 72 });
  assert.ok(lb.rate < def.rate && rms(lb.L, FS) < rms(def.L, FS), 'bounce');
  assert.ok(def.p.bounce < 0.5 && Math.abs(held({}, { key: 96 }).p.bounce - 1 / 7) < 0.04, 'what the bells leave of it');
  const damp = run(P({ leak: 4, globe: 1e-7 }), [], 20).e.charge().V;
  near(damp, 1e-7 * 4 / 60e-12, 0.03, 'a damp day: V = I τ / C');
});
test('where the clapper strikes: a third of the way up it bounces back sooner (at c³ about 17 strokes a second against 12), 1–3 dB softer; higher still (the preset at 45 %), c², g² and c³ sound glassier, their spectrum\'s centre of energy up by over 15 %', () => {
  const lo = held({ crack: 0 }), up = held({ crack: 0, strike: 0.33 }), soft = dB(rms(up.L, FS), rms(lo.L, FS));
  assert.ok(lo.rate > 10.5 && lo.rate < 12.5 && up.rate > 16 && up.rate < 18.5, `${lo.rate.toFixed(1)} → ${up.rate.toFixed(1)} a second`);
  assert.ok(soft < -1 && soft > -3.5, `${soft.toFixed(1)} dB`);
  const centre = (x) => { // the frequency below and above which the output's energy balances: ⟨ẋ²⟩/⟨x²⟩, from the slope between samples, (2 sin(ω/2fs))²
    let a = 0, b = 0; for (let i = FS; i < x.length; i++) { a += (x[i] - x[i - 1]) ** 2; b += x[i] ** 2; }
    return (FS / Math.PI) * Math.asin(Math.min(1, Math.sqrt(a / b) / 2)); };
  for (const key of [72, 79, 84]) { const a = centre(held({ crack: 0 }, { key }).L), b = centre(held({ crack: 0, strike: 0.45 }, { key }).L); assert.ok(b > 1.15 * a, `${key}: ${a.toFixed(0)} → ${b.toFixed(0)} Hz`); }
});
test('the cracks: with crack 0 the sparks are silent and nothing else changes in the strokes; louder cracks raise the peaks, not the tremolo', () => {
  const on = held(), off = held({ crack: 0 }), loud = held({ crack: 0.01 });
  assert.equal(on.p.strokes, off.p.strokes);
  assert.notDeepEqual(on.L, off.L, 'the default cracks are heard');
  assert.ok(peak(loud.L) > peak(off.L), `peaks: ${peak(loud.L).toFixed(3)} loud against ${peak(off.L).toFixed(3)} silent`);
  assert.equal(loud.p.strokes, on.p.strokes);
});
test(`MPE: a key's own bend is a Doppler shift of the pair, as far as ±${INSTRUMENT.mpe.bend} semitones: c³'s (2,0) moves there (within 1 ¢), and a bend of 1 changes nothing`, () => {
  const max = INSTRUMENT.mpe.bend, f0 = keyFreq(84);
  const bent = (st) => run(P({ unison: 0, crack: 0 }), [[0, 'msg', { type: 'noteBend', key: 84, value: 2 ** (st / 12) }], [0, 'on', 84, 0.7]], 2.5).L;
  assert.deepEqual(bent(0), run(P({ unison: 0, crack: 0 }), [[0, 'on', 84, 0.7]], 2.5).L);
  const x = bent(max), up = tone(x, f0 * 2 ** (max / 12), FS, 2.5 * FS), at = tone(x, f0 * 2 ** (-max / 12), FS, 2.5 * FS);
  assert.ok(up > 3 * at, `bent up: ${up.toExponential(2)} at the bend, ${at.toExponential(2)} the other way`);
});
test('silence after release: released keys leave no voices once their bells have rung 70 dB down (c², the longest, in about 20 s)', () => {
  const { e } = run(P(), [72, 79, 84, 91].flatMap((k) => [[0, 'on', k, 0.7], [1, 'off', k]]), 25);
  assert.equal(e.voiceCount(), 0);
});
test('level: a single note peaks at 0.01–0.8 across the compass; a chord of twelve at full velocity, struck together, under 3 (their first strokes nearly together, the levers\' sparks a little apart)', () => {
  for (let k = KEY_LO; k <= KEY_HI; k += 6) {
    const pk = peak(held({}, { key: k, sec: 1.5 }).L);
    assert.ok(pk > 0.01 && pk < 0.8, `${k}: ${pk.toFixed(3)}`);
  }
  const { L } = run(P(), [72, 74, 76, 77, 79, 81, 83, 84, 86, 88, 89, 91].map((k) => [0, 'on', k, 1]), 2);
  assert.ok(peak(L) < 3, `chord ${peak(L)}`);
});
test('stability: seeded random combinations of extreme settings at 44.1 and 48 kHz, changed mid-note: no NaN, bounded, dying away after release', () => {
  const sliders = GROUPS.flatMap((g) => g.params).filter((q) => !['volume', 'room', 'venue', ...TUNING_KEEP].includes(q.id));
  let seed = 4242, tseed = 777;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const trnd = () => ((tseed = (tseed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const pick = () => {
    const p = P();
    for (const q of sliders) { if (rnd() < 0.5) continue; p[q.id] = q.type === 'checkbox' ? rnd() < 0.5 : q.options ? q.options[Math.floor(rnd() * q.options.length)][0] : rnd() < 0.5 ? q.min : q.max; }
    for (const q of TUNING_PARAMS) { if (trnd() < 0.5) continue; p[q.id] = q.options ? q.options[Math.floor(trnd() * q.options.length)][0] : trnd() < 0.5 ? q.min : q.max; }
    return p;
  };
  let worst = 0;
  for (const fs of [44100, 48000]) for (let c = 0; c < 4; c++) {
    const p1 = pick(), p2 = pick(), ev = [];
    [36, 72, 79, 84, 96, 108].forEach((k, i) => ev.push([0.02 * i, 'on', k, rnd()], [1.5, 'off', k, rnd()]));
    ev.push([0.6, 'params', p2]);
    const r = run(p1, ev, 6, { fs });
    let pk = 0;
    for (let i = 0; i < r.L.length; i++) { assert.ok(Number.isFinite(r.L[i] + r.R[i]), `${fs}: NaN with ${JSON.stringify(p1)} → ${JSON.stringify(p2)}`); pk = Math.max(pk, Math.abs(r.L[i]), Math.abs(r.R[i])); }
    worst = Math.max(worst, pk);
    assert.ok(pk < 12, `${fs}: peak ${pk.toFixed(2)}`);
    const tail = rms(r.L, r.L.length - 0.2 * fs), atRelease = rms(r.L, 1.6 * fs, 1.8 * fs); // the least lossy bronze rings a minute
    assert.ok(r.e.voiceCount() === 0 || tail < 1e-3 || tail < 0.5 * atRelease, `${fs}: still sounding with ${JSON.stringify(p2)}`);
  }
  console.log(`        loudest of 8: ${worst.toFixed(2)}`);
});
test('presets use their own parameters, and each speaks without NaN', () => {
  const ids = new Set(Object.keys(DEFAULTS));
  for (const pr of PRESETS) {
    for (const k of Object.keys(pr.p)) assert.ok(ids.has(k), `${pr.name}: ${k}`);
    const r = run(P(pr.p), [[0, 'on', 79, 0.8], [0, 'on', 84, 0.8]], 2);
    for (const v of r.L) assert.ok(Number.isFinite(v), pr.name);
    assert.ok(peak(r.L) > 0.003, `${pr.name}: ${peak(r.L)}`);
  }
});
test('Quality: Medium and Low let fewer pairs sound (20, 12) and give each bell fewer modes (12, 8), those that send out the most sound from a blow; the strokes keep their time and the level stays within 1 dB', () => {
  let ref = null;
  for (const [q, cap, modes] of [['high', 36, 21], ['medium', 20, 12], ['low', 12, 8]]) {
    const r = run(P({ fullRange: true }), Array.from({ length: 40 }, (_, i) => [0.02 * i, 'on', 40 + i, 0.7]), 1, { quality: q });
    assert.equal(r.e.voiceCount(), cap, `${q}: pairs sounding`);
    const h = run(P(), [[0.05, 'on', 72, 0.7]], 3, { quality: q }), p = h.e.pair(72), lvl = rms(h.L, FS, 3 * FS);
    assert.equal(p.modes, modes, `${q}: modes`);
    if (!ref) ref = { strokes: p.strokes, lvl };
    assert.equal(p.strokes, ref.strokes, `${q}: strokes`);
    assert.ok(Math.abs(dB(lvl, ref.lvl)) < 1, `${q}: ${dB(lvl, ref.lvl).toFixed(2)} dB from High`);
  }
});
test('CPU: twelve held pairs, each shuttling and sparking, at 48 kHz in under 25 % of real time', () => {
  const e = new ClavecinEngine(FS);
  e.setParams(P());
  for (const k of [72, 74, 76, 77, 79, 81, 83, 84, 86, 88, 89, 91]) e.noteOn(k, 0.8);
  const L = new Float32Array(128), R = new Float32Array(128);
  for (let s = 0; s < 0.5 * FS; s += 128) e.process(L, R, 128);
  const sec = 3, t0 = performance.now();
  for (let s = 0; s < sec * FS; s += 128) e.process(L, R, 128);
  const load = (performance.now() - t0) / (sec * 1000);
  assert.ok(load < 0.25, `${(100 * load).toFixed(1)} % of real time`);
  console.log(`        (${(100 * load).toFixed(1)} % of real time)`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
