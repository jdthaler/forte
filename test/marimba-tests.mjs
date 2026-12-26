// Marimba and Xylophone checks: the bars against beam theory and their tuning, the tubes against
// the stopped pipe, then the engine against the model (pitch, partials, decay, the tubes, the
// mallet, the roll, a press's bow), level, Quality and CPU.
// Run: node test/marimba-tests.mjs
//
// Both are the C++ (native/instruments/marimba), built as WebAssembly: the model's functions
// through marimba-wasm.js.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, COMPASS, KEY_MIN, KEY_MAX } from '../marimba/src/marimba-instrument.js';
import { wasmModel } from '../marimba/src/marimba-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq } from '../shared/dsp.js';
import { push } from './tube-gap.mjs';

const MarimbaEngine = await loadEngine(INSTRUMENT);
const M = await wasmModel();

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const cents = (a, b) => 1200 * Math.log2(a / b);
const C_AIR = 343.2, RHO_AIR = 1.204;
// a bar mode's shape at x from the bar's end
const between = (B, w, x) => { const n = B.xs.length - 1, u = Math.min(1, Math.max(0, x / B.geom.L)) * n, j = Math.min(n - 1, Math.floor(u)); return w[j] + (u - j) * (w[j + 1] - w[j]); };

// Render through the engine, 128-sample blocks like the AudioWorklet. events: [t, fn(e)].
function run(params, sec, events = [], quality, data) {
  const e = new MarimbaEngine(FS);
  if (quality) e.setQuality(quality);
  e.setParams(params);
  const n = Math.round(sec * FS), L = new Float64Array(n), ch = [new Float64Array(n), new Float64Array(n)], bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = events.map(([t, f]) => [Math.round(t * FS), f]).sort((a, b) => a[0] - b[0]);
  let j = 0;
  for (let s = 0; s < n; s += bl) {
    while (j < ev.length && ev[j][0] <= s) ev[j++][1](e);
    e.process(bL, bR, bl);
    for (let i = 0; i < bl && s + i < n; i++) { L[s + i] = bL[i] + bR[i]; ch[0][s + i] = bL[i]; ch[1][s + i] = bR[i]; }
  }
  // L: both channels summed, for the analyses; peak: the louder channel's
  let peak = 0;
  for (const c of ch) for (const v of c) peak = Math.max(peak, Math.abs(v));
  return { L, e, peak };
}
const note = (key, params, vel = 0.7, sec = 2, quality) => run(params, sec, [[0, (e) => e.noteOn(key, vel)]], quality).L;
// Amplitude of frequency f in x[a, b) (Hann-windowed Goertzel).
function tone(x, f, a, b) {
  const w = (2 * Math.PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
// The strongest frequency within ±40 ¢ of f0 in x[a, b) (golden-section search on tone).
function peak(x, f0, a, b) {
  let lo = f0 * 2 ** (-40 / 1200), hi = f0 * 2 ** (40 / 1200);
  for (let i = 0; i < 40; i++) { const m1 = hi - 0.618 * (hi - lo), m2 = lo + 0.618 * (hi - lo); if (tone(x, m1, a, b) > tone(x, m2, a, b)) hi = m2; else lo = m1; }
  return (lo + hi) / 2;
}
const rms = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
const dB = (r) => 20 * Math.log10(r);

console.log('the bars');
test('a slender plain bar rings where Euler–Bernoulli says: f₁ = (β₁L)² h √(E/12ρ) / 2πL², and its overtones at 2.756 and 5.404 × f₁', () => {
  // the A0 marimba bar, plain: 2 m long and 24 mm thick, slender enough that shear hardly counts
  const B = M.barModel('marimba', KEY_MIN, 0), g = B.geom, E = 22e9, rho = 1025;
  const f1 = (4.730040745 ** 2 * g.h0 * Math.sqrt(E / (12 * rho))) / (2 * Math.PI * g.L ** 2);
  assert.ok(Math.abs(cents(B.modes[0].f, f1)) < 3, `f₁ ${B.modes[0].f.toFixed(3)} Hz against ${f1.toFixed(3)} Hz`);
  assert.ok(Math.abs(B.modes[1].ratio / 2.7565 - 1) < 0.01 && Math.abs(B.modes[2].ratio / 5.4039 - 1) < 0.02, `${B.modes[1].ratio}, ${B.modes[2].ratio}`);
});
test('wood is soft in shear: a short, thick plain bar falls further below the slender ratios than an aluminium one would', () => {
  // the C7 bar plain: h/L about 0.1; Timoshenko's correction to mode n grows as (n h/L)² (1 + E/κG), and E/κG is 15.6 for this rosewood, 3.2 for aluminium
  const B = M.barModel('marimba', 96, 0), hl = B.geom.h0 / B.geom.L;
  assert.ok(hl > 0.05, `h/L ${hl}`);
  assert.ok(B.modes[1].ratio < 2.6 && B.modes[2].ratio < 4.8, `${B.modes[1].ratio.toFixed(3)}, ${B.modes[2].ratio.toFixed(3)}`);
});
test('every bar of both kinds is tuned, each on its key and its overtones where its maker wants them, to 0.01 ¢: 1 : 4 : 10 on the marimba up to C♯4, 1 : 4 up to C♯5; 1 : 3 on the xylophone up to A♯5', () => {
  for (const kind of ['marimba', 'xylophone']) for (let k = KEY_MIN; k <= KEY_MAX; k += 1) {
    const B = M.barModel(kind, k), { targets } = M.blank(kind, k);
    assert.ok(Math.abs(cents(B.modes[0].f, keyFreq(k))) < 0.01, `${kind} ${k}: f₁ ${cents(B.modes[0].f, keyFreq(k))} ¢`);
    targets.forEach((r, i) => { assert.ok(Math.abs(cents(B.modes[i].ratio, r)) < 0.01, `${kind} ${k}: mode ${i + 1} ${B.modes[i].ratio}`); });
    const want = kind === 'xylophone' ? (k <= 82 ? [1, 3] : null) : k <= 61 ? [1, 4, 10] : k <= 73 ? [1, 4] : null;
    if (want) assert.deepEqual(targets, want, `${kind} ${k}`);
  }
});
test('the overtones up the keyboard are where recorded instruments have them (University of Iowa): the second to 3 %, the third, which nothing tunes above C♯4 on the marimba or at all on the xylophone, to 10 %', () => {
  // f₂/f₁ and f₃/f₁ measured from the notes of Iowa's anechoic recordings (a Hann-windowed search for each partial's peak)
  const REC = {
    marimba: { 48: [4.0, 10], 60: [4.0, 10], 64: [4.0, 9.49], 67: [4.0, 9.05], 72: [4.0, 8.6], 76: [3.93, 7.4], 79: [3.75, 7.2], 84: [3.26, 6.09], 91: [2.96, 5.06], 96: [2.5, null] },
    xylophone: { 65: [3.0, 6.7], 72: [3.0, 6.4], 77: [3.0, 5.7], 84: [2.87, 5.14], 88: [2.61, 4.43], 96: [2.55, 4.35], 107: [2.25, 4.05] },
  };
  for (const [kind, notes] of Object.entries(REC)) for (const [k, [r2, r3]] of Object.entries(notes)) {
    const [, m2, m3] = M.barModel(kind, +k).modes;
    assert.ok(Math.abs(m2.ratio / r2 - 1) < 0.03, `${kind} ${k}: mode 2 at ${m2.ratio.toFixed(2)}, recorded ${r2}`);
    if (r3) assert.ok(Math.abs(m3.ratio / r3 - 1) < 0.1, `${kind} ${k}: mode 3 at ${m3.ratio.toFixed(2)}, recorded ${r3}`);
  }
});
test('the bars are as long as real ones: a commercial rosewood marimba’s (La Favre’s measurements) to 9 % from G2 to C7, and 21 % over at C2', () => {
  const REAL = { 36: 0.552, 43: 0.498, 48: 0.462, 55: 0.416, 60: 0.381, 67: 0.34, 72: 0.311, 79: 0.271, 84: 0.244, 91: 0.208, 96: 0.183 };
  for (const [k, L] of Object.entries(REAL)) {
    const r = M.barModel('marimba', +k).geom.L / L;
    assert.ok(r > 0.91 && r < (+k === 36 ? 1.21 : 1.09), `${k}: ${r.toFixed(3)} of the real bar’s length`);
  }
});
test('the cut makes the marimba bar shorter than a plain bar on the same pitch, and the xylophone’s much less so', () => {
  for (const [kind, k, lo, hi] of [['marimba', 48, 0.45, 0.8], ['xylophone', 65, 0.72, 0.95], ['xylophone', 84, 0.72, 0.95]]) {
    const r = M.barModel(kind, k).geom.L / M.barModel(kind, k, 0).geom.L;
    assert.ok(r > lo && r < hi, `${kind} ${k}: ${r.toFixed(3)}`);
  }
});
test('Undercut depth at its most (120 %) leaves every bar a bar: the cut never passes the last twentieth of the wood, and each key still comes back on pitch', () => {
  // (a cut through the bar once left the model no bar to solve: it never returned, freezing the page)
  const max = INSTRUMENT.groups.flatMap((g) => g.params).find((p) => p.id === 'depth').max;
  let deepest = 0;
  for (const kind of ['marimba', 'xylophone']) {
    for (let k = KEY_MIN; k <= KEY_MAX; k++) {
      const B = M.barModel(kind, k, max), g = B.geom;
      deepest = Math.max(deepest, g.cut.d / g.h0);
      assert.ok(g.D <= 0.95 + 1e-12 && g.cut.d <= 0.95 * g.h0 * (1 + 1e-12), `${kind} ${k}: the cut is ${g.D} of the bar`);
      assert.ok(Math.abs(g.D / M.barModel(kind, k).geom.D - max) < 1e-9, `${kind} ${k}: ${g.D}, not the whole of what was asked`);
      assert.ok(Number.isFinite(g.L) && g.L > 0, `${kind} ${k}: length ${g.L}`);
      assert.ok(Math.abs(cents(B.modes[0].f, keyFreq(k))) < 0.5, `${kind} ${k}: mode 1 ${cents(B.modes[0].f, keyFreq(k)).toFixed(2)} c`);
      for (const m of B.modes) assert.ok(Number.isFinite(m.f) && m.f > 0 && m.w.every(Number.isFinite), `${kind} ${k}: a mode is not finite`);
    }
  }
  assert.ok(deepest > 0.8 && deepest < 0.9, `the deepest cut: ${deepest}`);
});
test('CPU: every key’s bar solves in well under a tenth of a second, at every depth, on a stretched or a flattened scale', () => {
  let worst = [0], n = 0;
  const t0 = performance.now();
  for (const kind of ['marimba', 'xylophone']) for (let k = KEY_MIN; k <= KEY_MAX; k += 3) for (const depth of [0, 0.02, 0.3, 0.7, 1, 1.1, 1.2]) for (const ratio of [0.944, 1, 1.06]) {
    const t = performance.now(), B = M.barModel(kind, k, depth, ratio), ms = performance.now() - t;
    n++;
    if (ms > worst[0]) worst = [ms, kind, k, depth, ratio];
    assert.ok(Math.abs(cents(B.modes[0].f, keyFreq(k) * ratio)) < 0.5, `${kind} ${k} at ${depth}, × ${ratio}: ${B.modes[0].f}`);
  }
  console.log(`         ${((performance.now() - t0) / n).toFixed(1)} ms a bar over ${n} bars; the slowest ${worst[0].toFixed(0)} ms (${worst.slice(1).join(', ')})`);
  assert.ok(worst[0] < 100, `${worst}`);
});
test('the cords hang at mode 1’s nodes, 18 to 23 % from each end', () => {
  for (const k of [36, 60, 96]) {
    const B = M.barModel('marimba', k);
    assert.equal(B.nodes.length, 2);
    for (const x of B.nodes) { const u = Math.min(x, B.geom.L - x) / B.geom.L; assert.ok(u > 0.17 && u < 0.25, `${k}: ${u}`); }
  }
});
test('a twisting bar rubs its cords: torsion’s loss is the cord’s dashpot under the velocity y ψ̇ across the width, ½ r ψ² b²/12 at each node', () => {
  // The cord lies across the bar at mode 1's node x, the bar's width b on it. Twisting at ψ̇ about the bar's axis, a point y
  // from it moves at y ψ̇. The dashpot r, spread along b, takes P = (r/b) ∫ y² ψ̇² dy, summed here strip by strip; a mode of
  // unit modal mass loses energy at 2σ E = P with E = ½ψ̇², averaged over a cycle.
  for (const [kind, k] of [['marimba', 41], ['marimba', 60], ['xylophone', 77]]) {
    const B = M.barModel(kind, k), b = B.geom.b;
    // the dashpot itself, from a bending mode that moves the cord bodily: σ = ½ r Σ w²
    const m2 = B.modes[1], r = (2 * m2.sigSup) / B.nodes.reduce((t, x) => t + between(B, m2.w, x) ** 2, 0);
    for (const m of B.modes.filter((m) => m.kind === 'tors')) {
      let P = 0; const N = 2000;
      for (const x of B.nodes) for (let i = 0; i < N; i++) P += (r / b) * (((i + 0.5) / N - 0.5) * b * between(B, m.w, x)) ** 2 * (b / N);
      assert.ok(Math.abs(m.sigSup / (P / 2) - 1) < 0.03, `${kind} ${k} torsion ${m.n}: σ ${m.sigSup.toFixed(4)} against ${(P / 2).toFixed(4)}`);
      assert.ok(m.sigSup > 0);
    }
  }
});
test('the air a bar pushes: the volume it displaces plus the flow’s added mass round a rectangle, by a panel solution of the potential flow (and its square’s, 1.51 × πb²/4)', () => {
  // The dipole of a body moving at U is its own volume plus its added mass over ρ₀ (a sphere: 4/3 πa³ + 2/3 πa³ = 2πa³).
  // Added mass here: constant sources on flat panels round the section, their strengths set so that the air follows the wall,
  // then ρ₀ ∮ φ n_y ds. No fit and nothing of the model's in it.
  function added(a, c, n = 90) {
    const S = [], side = (x0, y0, x1, y1, m, nx, ny) => { for (let i = 0; i < m; i++) { const t = (j) => 0.5 * (1 - Math.cos((Math.PI * j) / m)), at = (u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]; const [p, q] = [at(t(i)), at(t(i + 1))], l = Math.hypot(q[0] - p[0], q[1] - p[1]); S.push({ p, l, tx: (q[0] - p[0]) / l, ty: (q[1] - p[1]) / l, xm: (p[0] + q[0]) / 2, ym: (p[1] + q[1]) / 2, nx, ny }); } };
    const m2 = Math.max(20, Math.round((n * c) / a));
    side(-a, c, a, c, n, 0, 1); side(a, c, a, -c, m2, 1, 0); side(a, -c, -a, -c, n, 0, -1); side(-a, -c, -a, c, m2, -1, 0);
    const from = (i, q) => { // the potential and velocity a unit panel q makes at panel i's middle
      const dx = i.xm - q.p[0], dy = i.ym - q.p[1], s = dx * q.tx + dy * q.ty, h = dy * q.tx - dx * q.ty, r1 = s * s + h * h, r2 = (s - q.l) ** 2 + h * h;
      const u = 0.5 * Math.log(r1 / r2), v = Math.atan2(q.l * h, h * h + s * (s - q.l));
      return { x: u * q.tx - v * q.ty, y: u * q.ty + v * q.tx, phi: 0.5 * (s * Math.log(r1) - (s - q.l) * Math.log(r2)) - q.l + h * v };
    };
    const N = S.length, A = S.map((i, a_) => { const row = S.map((q, b_) => { if (a_ === b_) return Math.PI; const g = from(i, q); return g.x * i.nx + g.y * i.ny; }); row.push(i.ny); return row; });
    for (let c_ = 0; c_ < N; c_++) { let p = c_; for (let i = c_ + 1; i < N; i++) if (Math.abs(A[i][c_]) > Math.abs(A[p][c_])) p = i; [A[c_], A[p]] = [A[p], A[c_]]; for (let i = c_ + 1; i < N; i++) { const f = A[i][c_] / A[c_][c_]; for (let k = c_; k <= N; k++) A[i][k] -= f * A[c_][k]; } }
    const x = new Float64Array(N);
    for (let i = N - 1; i >= 0; i--) { let t = A[i][N]; for (let k = i + 1; k < N; k++) t -= A[i][k] * x[k]; x[i] = t / A[i][i]; }
    return -S.reduce((t, i) => t + S.reduce((u, q, j) => u + x[j] * from(i, q).phi, 0) * i.ny * i.l, 0);
  }
  const square = added(0.5, 0.5) / (Math.PI / 4);
  assert.ok(Math.abs(square / 1.51 - 1) < 0.01, `the panels themselves: a square’s ${square.toFixed(3)}, 1.51 in the tables`);
  for (const [b, h] of [[0.071, 0.007], [0.057, 0.0228], [0.041, 0.021], [0.04, 0.023]]) {
    const got = M.dipoleArea(b, h), want = b * h + added(b / 2, h / 2);
    assert.ok(Math.abs(got / want - 1) < 0.01, `${1000 * b} × ${1000 * h} mm: ${(1e6 * got).toFixed(0)} mm² against ${(1e6 * want).toFixed(0)}`);
  }
});

console.log('the tubes');
test('a stopped tube: with the bar held, its first resonance is the bar’s pitch and its second exactly three times it (odd harmonics only)', () => {
  for (const [kind, k] of [['marimba', 48], ['xylophone', 77]]) {
    const B = M.barModel(kind, k), T = M.tube(B, { gap: 0.025 });
    assert.ok(Math.abs(cents(T.modes[0].ft, B.modes[0].f)) < 1e-3, `${T.modes[0].ft} vs ${B.modes[0].f}`);
    assert.ok(Math.abs(T.modes[1].ft / T.modes[0].ft - 3) < 1e-9);
  }
});
test('its length is a quarter wavelength less the open end’s correction (0.61 a) and the gap’s: within 5 % of λ/4 − 0.61a', () => {
  for (const k of [36, 60, 84]) {
    const B = M.barModel('marimba', k), T = M.tube(B, { gap: 0.025 }), q = C_AIR / (4 * B.modes[0].f) - 0.61 * T.a;
    assert.ok(T.length < q && T.length > 0.95 * q - 0.01, `${k}: ${T.length} vs ${q}`);
  }
});
test('mode 2 rocks the bar about its centre: it pushes no air into a centred mouth, and more the further off centre the mouth sits', () => {
  const B = M.barModel('xylophone', 77);
  const k = [0, 0.1, 0.2].map((offset) => M.tube(B, { gap: 0.025, offset }).modes[1].kappa);
  assert.ok(k[0] < 1e-9, `centred: κ₂ ${k[0]}`);
  assert.ok(k[1] > 1e-4 && k[2] > k[1], `${k}`);
  // mode 1's coupling hardly moves: it is broad over the mouth
  const k1 = [0, 0.1].map((offset) => M.tube(B, { gap: 0.025, offset }).modes[0].kappa);
  assert.ok(k1[1] / k1[0] > 0.8, `${k1}`);
});
test('the air in the gap: the push of the tube’s breath on its bar is the potential flow’s, solved round the two (test/tube-gap.mjs), within 15 % from 6 to 70 mm', () => {
  for (const [kind, k] of [['marimba', 36], ['marimba', 60], ['marimba', 96], ['xylophone', 77]]) {
    const B = M.barModel(kind, k), { L, b, h0: h } = B.geom, w = (x) => between(B, B.modes[0].w, x + L / 2);
    const got = [6, 20, 70].map((mm) => { const g = mm / 1000, T = M.tube(B, { gap: g }); return -T.modes[0].M12 / RHO_AIR / push({ L, b, h, a: T.a, g, w }); });
    console.log(`         (${kind} ${k}: ${got.map((r) => r.toFixed(2)).join(', ')} × the solution at 6, 20 and 70 mm)`);
    got.forEach((r, i) => assert.ok(Math.abs(r - 1) < 0.15, `${kind} ${k}, ${[6, 20, 70][i]} mm: ${r.toFixed(2)} × the solved flow`));
  }
});
test('the gap: closer, more of the bar’s air goes into the tube (κ grows)', () => {
  const B = M.barModel('marimba', 60), k = [6, 12, 25, 50].map((g) => M.tube(B, { gap: g / 1000 }).modes[0].kappa);
  for (let i = 1; i < k.length; i++) assert.ok(k[i] < k[i - 1], `${k}`);
});

console.log('the engine');
test('pitch: the engine’s fundamental within 3 ¢ of the key, marimba and xylophone, tubes on and off', () => {
  for (const [kind, keys] of [['marimba', [36, 55, 72, 90]], ['xylophone', [65, 79, 96]]]) for (const k of keys) for (const tubes of [true, false]) {
    const x = note(k, P({ kind, tubes }), 0.6, 1.0), f = peak(x, keyFreq(k), 0.2 * FS, 1.0 * FS);
    assert.ok(Math.abs(cents(f, keyFreq(k))) < 3, `${kind} ${k} tubes ${tubes}: ${cents(f, keyFreq(k)).toFixed(2)} ¢`);
  }
});
test('the partials the cut tunes are there: the marimba’s at 4 f₁ (and 10 f₁), the xylophone’s at 3 f₁', () => {
  const xm = note(48, P({ strike: 0.15, hardness: 3000 }), 0.8, 0.5), f0 = keyFreq(48);
  for (const r of [4, 10]) assert.ok(Math.abs(cents(peak(xm, r * f0, 0.01 * FS, 0.25 * FS), r * f0)) < 5, `marimba ${r}`);
  const xx = note(72, P({ kind: 'xylophone', strike: 0.15, hardness: 3000 }), 0.8, 0.5), g0 = keyFreq(72);
  assert.ok(Math.abs(cents(peak(xx, 3 * g0, 0.01 * FS, 0.2 * FS), 3 * g0)) < 5);
});
test('the tube makes the fundamental louder (> 10 dB at C3 and C4) and the note shorter', () => {
  for (const k of [48, 60]) {
    const on = note(k, P(), 0.6, 2), off = note(k, P({ tubes: false }), 0.6, 2), f = keyFreq(k);
    const gain = dB(tone(on, f, 0.05 * FS, 0.3 * FS) / tone(off, f, 0.05 * FS, 0.3 * FS));
    assert.ok(gain > 10, `${k}: +${gain.toFixed(1)} dB`);
    const fall = (x) => dB(tone(x, f, 0.05 * FS, 0.3 * FS) / tone(x, f, 1.2 * FS, 1.45 * FS));
    assert.ok(fall(on) > fall(off), `${k}: falls ${fall(on).toFixed(1)} dB with the tube, ${fall(off).toFixed(1)} without`);
  }
});
test('the bar alone decays as the model says: mode 1 at σ = πfη + the cords + radiation (to 10 %)', () => {
  for (const k of [48, 72]) {
    const B = M.barModel('marimba', k), m = B.modes[0], sigma = Math.PI * m.f * DEFAULTS.eta + m.sigSup + m.sigRad;
    const x = note(k, P({ tubes: false }), 0.6, 1.2), f = keyFreq(k), t1 = 0.2, t2 = 0.8, w = 0.15;
    const a1 = tone(x, f, t1 * FS, (t1 + w) * FS), a2 = tone(x, f, t2 * FS, (t2 + w) * FS), got = Math.log(a1 / a2) / (t2 - t1);
    assert.ok(Math.abs(got / sigma - 1) < 0.1, `${k}: σ ${got.toFixed(2)} against ${sigma.toFixed(2)} s⁻¹`);
  }
});
test('with its tube a bar swells and dies as measured ones do: E3 rings 3.2 s alone and 1.5 s over its tube (Rossing 1982; 2.15 s, loudest after 115 ms, in Iowa’s recording)', () => {
  // the tube’s losses are three times what smooth-wall theory gives (TUBE_LOSS), a fit to these: with theory’s own the note
  // is gone in 1.0 s and takes 215 ms to swell, outside both measurements
  const f = keyFreq(52), W = Math.round(0.04 * FS);
  const fall = (x) => { // the fundamental’s level every 5 ms: when it is loudest, and T₆₀ from its fall from −5 to −25 dB
    const e = []; for (let i = 0; i + W < x.length; i += 240) e.push(dB(tone(x, f, i, i + W)));
    const p = e.indexOf(Math.max(...e)), at = (d) => e.findIndex((v, i) => i > p && v < e[p] - d);
    return { peak: (p * 240 + W / 2) / FS, T60: (3 * (at(25) - at(5)) * 240) / FS };
  };
  const alone = fall(note(52, P({ tubes: false }), 0.6, 2)), over = fall(note(52, P(), 0.6, 2));
  assert.ok(Math.abs(alone.T60 / 3.2 - 1) < 0.1, `alone ${alone.T60.toFixed(2)} s`);
  assert.ok(over.T60 > 1.5 && over.T60 < 2.15, `over its tube ${over.T60.toFixed(2)} s`);
  assert.ok(over.peak > 0.08 && over.peak < 0.18, `loudest after ${(1000 * over.peak).toFixed(0)} ms`);
});
test('struck on mode 1’s node, about 20 % from the end, a bar loses its fundamental; so does a xylophone whose tube’s mouth has gone off centre', () => {
  for (const k of [55, 60, 67]) {
    const at = (strike) => tone(note(k, P({ strike, hardness: 1500 }), 0.6, 0.5), keyFreq(k), 0.02 * FS, 0.4 * FS);
    assert.ok(dB(at(0.2) / at(0.5)) < -18, `${k}: ${dB(at(0.2) / at(0.5)).toFixed(1)} dB`);
  }
  const f = keyFreq(72), [mid, out] = [0, 0.3].map((offset) => { const x = note(72, P({ kind: 'xylophone', offset, hardness: 12000 }), 0.6, 0.3); return [f, 3 * f].map((g) => tone(x, g, 0.005 * FS, 0.085 * FS)); });
  assert.ok(dB(out[0] / mid[0]) < -10, `f₁ ${dB(out[0] / mid[0]).toFixed(1)} dB`);
  assert.ok(Math.abs(dB(out[1] / mid[1])) < 6 && out[1] > out[0], `3 f₁ ${dB(out[1] / mid[1]).toFixed(1)} dB, and ${dB(out[1] / out[0]).toFixed(1)} dB over f₁`);
});
test('wood: ten times the internal friction, a much shorter note', () => {
  const f = keyFreq(60), fall = (eta) => { const x = note(60, P({ eta }), 0.6, 1); return dB(tone(x, f, 0.05 * FS, 0.2 * FS) / tone(x, f, 0.6 * FS, 0.75 * FS)); };
  assert.ok(fall(0.02) > fall(0.002) + 10, `${fall(0.02)} vs ${fall(0.002)}`);
});
test('a harder mallet leaves sooner and wakes the upper partials: 10 f₁ against f₁ rises by > 10 dB', () => {
  const f = keyFreq(48), ratio = (h) => { const x = note(48, P({ hardness: h, strike: 0.15 }), 0.7, 0.3); return dB(tone(x, 10 * f, 0, 0.1 * FS) / tone(x, f, 0, 0.1 * FS)); };
  assert.ok(ratio(10000) > ratio(100) + 10, `${ratio(10000)} vs ${ratio(100)}`);
});
test('the xylophone’s tube mouth moved off centre takes up the twelfth: its 3 f₁ partial dies faster', () => {
  const k = 77, f = 3 * keyFreq(k), fall = (offset) => { const x = note(k, P({ kind: 'xylophone', offset, strike: 0.15, gap: 10 }), 0.8, 0.6); return dB(tone(x, f, 0.01 * FS, 0.1 * FS) / tone(x, f, 0.3 * FS, 0.4 * FS)); };
  assert.ok(fall(0.2) > fall(0) + 2, `off centre ${fall(0.2).toFixed(1)} dB, centred ${fall(0).toFixed(1)} dB`);
});
test('no dampers: letting go of a key changes nothing', () => {
  const held = run(P(), 1.5, [[0, (e) => e.noteOn(60, 0.6)]]).L;
  const let_ = run(P(), 1.5, [[0, (e) => e.noteOn(60, 0.6)], [0.1, (e) => e.noteOff(60)]]).L;
  for (let i = 0; i < held.length; i += 97) assert.equal(let_[i], held[i]);
});
test('the roll: a held key is struck again at the roll speed and keeps sounding; let go, it dies away', () => {
  const r = run(P({ roll: 0.6, rollRate: 12 }), 3, [[0, (e) => e.noteOn(60, 0.6)], [2, (e) => e.noteOff(60)]]).L;
  const plain = note(60, P(), 0.6, 3);
  assert.ok(dB(rms(r, 1.5 * FS, 1.9 * FS) / rms(r, 0, 0.3 * FS)) > -15, 'rolled, it lasts');
  assert.ok(dB(rms(plain, 1.5 * FS, 1.9 * FS) / rms(plain, 0, 0.3 * FS)) < -35, 'unrolled, it has died');
  assert.ok(rms(r, 2.8 * FS, 2.95 * FS) < 0.05 * rms(r, 1.5 * FS, 1.9 * FS), 'let go, it dies away');
  // the strokes: 12 a second, a little uneven, for 2 s
  const { e } = run(P({ roll: 0.6, rollRate: 12 }), 1.0, [[0, (e) => e.noteOn(60, 0.6)]]);
  const n = e.voices[0].strokes;
  assert.ok(n >= 12 && n <= 13, `${n} strokes in a second`);
});
test('a key\'s own MPE slide moves its mallets, at the stroke: a lone note slid to x is the note struck at x, bit for bit; a firm press bows it, striking it no more, and holds it as hard as it is pressed; a Seaboard\'s finger at rest (up to half, per key or on the channel) changes nothing, bit for bit', () => {
  const same = (x, y, what) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) assert.fail(`${what}: sample ${i} differs`); };
  for (const x of [0.1, 0.3]) {
    same(run(P(), 0.5, [[0, (e) => { e.handle({ type: 'slide', value: x, key: 60 }); e.noteOn(60, 0.6); }]]).L, run(P({ strike: x }), 0.5, [[0, (e) => e.noteOn(60, 0.6)]]).L, `slid to ${x}`);
  }
  const f = keyFreq(60);
  const on = [0, (e) => { e.noteOn(60, 0.6); e.noteOn(67, 0.6); }], plain = run(P(), 1.5, [on]).L;
  for (const key of [60, -1]) {
    const x = run(P(), 1.5, [on, [0.05, (e) => e.handle({ type: 'pressure', value: 0.3, key })], [0.3, (e) => e.handle({ type: 'pressure', value: 0.5, key })]]).L;
    same(x, plain, `pressure on ${key < 0 ? 'the channel' : 'the key'}`);
  }
  // a firm press bows the note (at the bar's end): no stroke after the first, and it keeps sounding,
  // held as hard as the key is pressed past half way
  const pressed = (value, key) => run(P(), 1.5, [on, [0.2, (e) => e.handle({ type: 'pressure', value, key })]]);
  for (const key of [60, -1]) {
    const { e, L } = pressed(1, key);
    assert.equal(e.voices.find((v) => v.key === 60).strokes, 1, `a firm press ${key < 0 ? 'on the channel' : 'on the key'}: struck once`);
    assert.ok(dB(tone(L, f, 1.2 * FS, 1.5 * FS) / tone(plain, f, 1.2 * FS, 1.5 * FS)) > 30, `a firm press ${key < 0 ? 'on the channel' : 'on the key'}: it keeps sounding`);
  }
  const half = pressed(0.75, 60).L, full = pressed(1, 60).L, gain = dB(tone(full, f, 1.0 * FS, 1.5 * FS) / tone(half, f, 1.0 * FS, 1.5 * FS));
  assert.ok(gain > 4 && gain < 8, `pressed half as hard past rest: ${gain.toFixed(1)} dB softer (the bow holds it at half the swing)`);
});
test('the page’s bar data (noteData) plays exactly as the bar the engine builds itself', () => {
  for (const kind of ['marimba', 'xylophone']) {
    const p = P({ kind }), d = M.voiceData(70, p);
    const a = run(p, 0.3, [[0, (e) => e.noteOn(70, 0.6)]]).L, b = run(p, 0.3, [[0, (e) => e.noteOn(70, 0.6, d)]]).L;
    for (let i = 0; i < a.length; i += 31) assert.equal(b[i], a[i]);
  }
});
test('level: a forte note peaks at 0.1–0.5 across both compasses (the xylophone’s under its own mallets, its first preset); a 4-note forte chord and a 6-note mf chord stay under 1; no NaN; silence after', () => {
  const xylophone = INSTRUMENT.presets.find((p) => p.name === 'Xylophone: hard plastic mallets').p;
  for (const [kind, set, keys] of [['marimba', {}, [36, 48, 60, 72, 84]], ['xylophone', xylophone, [65, 77, 89, 101]]]) for (const k of keys) {
    const { L, peak: pk } = run(P(set), 0.5, [[0, (e) => e.noteOn(k, 1)]]);
    for (const v of L) assert.ok(Number.isFinite(v));
    assert.ok(pk > 0.1 && pk < 0.5, `${kind} ${k}: ${pk.toFixed(3)}`);
  }
  const c4 = run(P(), 1.5, [[0, (e) => [60, 64, 67, 72].forEach((k) => e.noteOn(k, 1))]]).peak;
  const { e, peak: c6 } = run(P(), 8, [[0, (e) => [48, 55, 60, 64, 67, 72].forEach((k) => e.noteOn(k, 0.8))]]);
  assert.ok(c4 < 1 && c6 < 1, `chords ${c4.toFixed(3)}, ${c6.toFixed(3)}`);
  assert.equal(e.voices.length, 0, 'every bar let go');
});
test('Quality: Medium and Low let 12 and 8 bars ring at once; a bar keeps its pitch and level', () => {
  for (const [q, cap] of [['high', 16], ['medium', 12], ['low', 8]]) {
    const { e } = run(P({ eta: 0.0012 }), 1.25, [...Array(20)].map((_, i) => [0.06 * i, (e) => e.noteOn(48 + i, 0.6)]), q);
    const live = e.voices.filter((v) => !v.fading).length;
    assert.ok(live <= cap && live >= cap - 1, `${q}: ${live}`);
  }
  const hi = note(60, P(), 0.6, 0.5, 'high'), lo = note(60, P(), 0.6, 0.5, 'low'), f = keyFreq(60);
  assert.ok(Math.abs(dB(rms(lo, 0, 0.5 * FS) / rms(hi, 0, 0.5 * FS))) < 0.5);
  assert.ok(Math.abs(cents(peak(lo, f, 0.1 * FS, 0.5 * FS), f)) < 2);
});
test('CPU: 10 sounding bars at 48 kHz in well under 30 % of real time', () => {
  const e = new MarimbaEngine(FS);
  e.setParams(P({ eta: 0.0012 }));
  const bl = 128, L = new Float32Array(bl), R = new Float32Array(bl);
  for (let i = 0; i < 10; i++) { e.noteOn(48 + 2 * i, 0.6); e.process(L, R, bl); }
  const t0 = performance.now(), n = Math.round((2 * FS) / bl);
  for (let i = 0; i < n; i++) e.process(L, R, bl);
  const share = (performance.now() - t0) / 1000 / 2;
  console.log(`         ${(100 * share).toFixed(1)} % of real time for 10 voices`);
  assert.ok(share < 0.3);
});

if (failures) { console.log(`\n${failures} FAILED`); process.exit(1); }
console.log('\nall passed');
