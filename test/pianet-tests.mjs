// Sticky-pad piano checks. Run: node test/pianet-tests.mjs
//
// First the physics against independent results (beam theory, Kendall's
// pull-off, the closed-form limits of the crack law and of the pickups), then the engine against
// the model: pitch, decay, release, the advertised effects, level, stability
// and CPU. The model and the engine are the C++ (native/instruments/pianet),
// built as WebAssembly: the model's functions through pianet-wasm.js, the
// engine through loadEngine.

import assert from 'node:assert/strict';
import { INSTRUMENT } from '../pianet/src/pianet-instrument.js';
import { wasmModel } from '../pianet/src/pianet-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { GROUPS, DEFAULTS, PRESETS } from '../pianet/src/pianet-params.js';
import { keyFreq } from '../shared/dsp.js';

const PianetEngine = await loadEngine(INSTRUMENT);
const { keyReed, releaseCurve, workOfAdhesion, voicingT, PAD, unitReed, pluckStop, emFlux, emH2, esCap, ES, plateRail } = await wasmModel();
const [KEY_LO, KEY_HI] = INSTRUMENT.range;
// the C++'s design numbers (pianet-model.h): steel, the solder blob's length / the reed's, the
// T pickup's equivalent air gap
const STEEL = { E: 2.0e11, rho: 7850 }, BLOB = 0.12, EM_ELL = 1.1e-3;

// The exact frequency equation of a clamped–free strip (L = EI = μ = 1) carrying a mass r at s
// with rotary inertia j, as a two-span beam: each span w = A cos βx + B sin βx + C cosh βx + D sinh βx,
// clamped at 0, free at 1, and at s: w, w' continuous, w'' jumps by −jΛ²w', w''' by rΛ²w (Λ = β²).
// Its first n roots Λ, from the sign changes of the 6 × 6 determinant: an independent check on
// the C++'s finite elements.
function det(A) {
  const n = A.length, a = A.map((r) => r.slice());
  let d = 1;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (a[p][c] === 0) return 0;
    if (p !== c) { [a[p], a[c]] = [a[c], a[p]]; d = -d; }
    d *= a[c][c];
    for (let r = c + 1; r < n; r++) { const f = a[r][c] / a[c][c]; for (let k = c; k < n; k++) a[r][k] -= f * a[c][k]; }
  }
  return d;
}
function massRoots(r, s, j, n) {
  const D = (b) => {
    const L2 = b ** 4, C = Math.cos, S = Math.sin, Ch = Math.cosh, Sh = Math.sinh;
    // span 1, clamped: a (cos − cosh) + c (sin − sinh) and its derivatives at s
    const w1 = [[C(b * s) - Ch(b * s), S(b * s) - Sh(b * s)], [-b * (S(b * s) + Sh(b * s)), b * (C(b * s) - Ch(b * s))],
      [-b * b * (C(b * s) + Ch(b * s)), -b * b * (S(b * s) + Sh(b * s))], [b ** 3 * (S(b * s) - Sh(b * s)), -(b ** 3) * (C(b * s) + Ch(b * s))]];
    // span 2 in ξ = x − s: its four functions' derivatives
    const w2 = (x) => [[C(b * x), S(b * x), Ch(b * x), Sh(b * x)], [-b * S(b * x), b * C(b * x), b * Sh(b * x), b * Ch(b * x)],
      [-b * b * C(b * x), -b * b * S(b * x), b * b * Ch(b * x), b * b * Sh(b * x)], [b ** 3 * S(b * x), -(b ** 3) * C(b * x), b ** 3 * Sh(b * x), b ** 3 * Ch(b * x)]];
    const at = w2(0), end = w2(1 - s);
    return det([
      [...w1[0].map((v) => -v), ...at[0]],
      [...w1[1].map((v) => -v), ...at[1]],
      [...w1[2].map((v, i) => -v + j * L2 * w1[1][i]), ...at[2]],
      [...w1[3].map((v, i) => -v - r * L2 * w1[0][i]), ...at[3]],
      [0, 0, ...end[2]], [0, 0, ...end[3]],
    ]) / Math.cosh(b) ** 2; // (÷ cosh² keeps it well scaled)
  };
  const out = [], h = 0.002;
  for (let b = 0.3; out.length < n && b < 12; b += h) {
    if (D(b) * D(b + h) > 0) continue;
    let lo = b, hi = b + h;
    for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (D(lo) * D(m) <= 0) hi = m; else lo = m; }
    out.push((0.5 * (lo + hi)) ** 2);
  }
  return out;
}

// The pad's crack law, G = G₀ [1 + (v/v₀)ⁿ] with G = F²/(8π a³ E*) (Kendall's flat punch), run
// against a plain load ramp F = R t, with no reed: the pull-off force the engine's release should
// follow, and its closed-form fast-loading limit. (The C++ runs the same law inside the reed's
// mechanism; this is the textbook problem, on the C++'s pad constants.)
const pullOffStatic = (a, F0) => F0 * (a / PAD.a0) ** 1.5;
function crackSpeed(F, a, F0, n) {
  const g = (F / pullOffStatic(a, F0)) ** 2; // G / G₀
  return g > 1 ? PAD.v0 * (g - 1) ** (1 / n) : 0;
}
function pullOff(R, F0, n, dt = 1e-6) {
  let a = PAD.a0, t = 0;
  for (;;) {
    t += dt;
    a -= crackSpeed(R * t, a, F0, n) * dt;
    if (a <= PAD.aMin * PAD.a0) return R * t;
    if (t > 1e4) return Infinity;
  }
}
// from da/dt ≈ −v₀ (G/G₀)^(1/n):  F*/F₀ = [ (2+n)/(3+n) · a₀ R / (v₀ F₀) ]^(n/(2+n))
const pullOffFast = (R, F0, n) => F0 * (((2 + n) / (3 + n)) * PAD.a0 * R / (PAD.v0 * F0)) ** (n / (2 + n));

// A real Pianet T, as measured from four CC0 recordings (Freesound pack 26137, tarane468's "Hohner
// Pianet T", key speed unknown): the seconds the fundamental takes to fall 60 dB; the 2nd harmonic
// against it, dB, 0.05–0.3 s in; the one inharmonic partial, over the fundamental, and its own 60 dB.
const RECORDED = [
  { key: 45, T60: 14, H2: -3, f2: 10.46, T2: 1.4 },
  { key: 57, T60: 10.7, H2: -9, f2: 6.68, T2: 1.7 },
  { key: 69, T60: 4.8, H2: -15 },
  { key: 81, T60: 3.9 },
];

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const cents = (a, b) => 1200 * Math.log2(a / b);
const dB = (a, b) => 20 * Math.log10(a / b);

// Render through the engine in 128-sample blocks.
// events: [[t, 'on', key, vel] | [t, 'off', key] | [t, 'sus', on] | [t, 'params', P] | [t, 'msg', message]]
function render(params, sec, events, msgs = [], fs = FS) {
  const e = new PianetEngine(fs);
  e.setParams(params);
  e.post = (m) => msgs.push(m);
  const n = Math.round(sec * fs), L = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = events.map(([t, ...r]) => [Math.round(t * fs), ...r]).sort((a, b) => a[0] - b[0]);
  let j = 0;
  for (let s = 0; s < n; s += bl) {
    while (j < ev.length && ev[j][0] <= s) {
      const [, type, a, b] = ev[j++];
      if (type === 'on') e.noteOn(a, b); else if (type === 'off') e.noteOff(a); else if (type === 'params') e.setParams(a); else if (type === 'msg') e.handle(a); else e.setSustain(a);
    }
    e.process(bL, bR, bl);
    L.set(bL.subarray(0, Math.min(bl, n - s)), s);
  }
  return { L, e };
}
const note = (key, params, vel, sec, off) => render(params, sec, off === undefined ? [[0, 'on', key, vel]] : [[0, 'on', key, vel], [off, 'off', key]]).L;
function tone(x, f, a, b) { // Hann-windowed Goertzel amplitude
  const w = (2 * Math.PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
const rms = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
const peak = (x) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return p; };
// Fourier amplitudes of one period of a sampled periodic function.
function harmonics(fn, K = 4, N = 4096) {
  const out = [];
  for (let k = 1; k <= K; k++) { let re = 0, im = 0; for (let i = 0; i < N; i++) { const th = (2 * Math.PI * i) / N, v = fn(th); re += v * Math.cos(k * th); im += v * Math.sin(k * th); } out.push((2 * Math.hypot(re, im)) / N); }
  return out;
}

console.log('reed (Euler–Bernoulli strip + solder)');
test('FEM matches the exact cantilever-with-tip-mass frequency equation (Blevins)', () => {
  for (const R of [0, 0.5, 2]) { // the unit strip, a point mass R at the tip
    const ex = massRoots(R, 1, 0, 3), u = unitReed({ r: R, s: 1, j: 0, nModes: 3 });
    ex.forEach((x, n) => assert.ok(Math.abs(u.Lam[n] / x - 1) < 1e-4, `R=${R} mode ${n + 1}: ${u.Lam[n]} vs ${x}`));
  }
});
test('FEM matches the exact frequency equation of a cantilever with a solder mass (two-span beam)', () => {
  // Λ_n = 2π f_n L² / √(EI/μ), √(EI/μ) = h √(E/12ρ)
  const lam = (kr) => kr.modes.map((md) => (2 * Math.PI * md.f * kr.L ** 2) / (kr.h * Math.sqrt(STEEL.E / (12 * STEEL.rho))));
  const bare = lam(keyReed(60, P({ tipMass: 0 }))); // no solder: the textbook cantilever, Λ₁ = 1.8751²
  assert.ok(Math.abs(bare[0] / 1.875104 ** 2 - 1) < 1e-6, `Λ₁ ${bare[0]}`);
  [6.2669, 17.5475, 34.3861].forEach((r, i) => assert.ok(Math.abs(bare[i + 1] / bare[0] / r - 1) < 2e-3, `mode ${i + 2}: ${bare[i + 1] / bare[0]}`));
  // the solder: a mass r at 1 − blob/2 with the rotary inertia of a bar blob long
  for (const [m, tipMass] of [[36, 1], [48, 0.3], [48, 3], [60, 1], [96, 1]]) {
    const kr = keyReed(m, P({ tipMass })), L = lam(kr), ex = massRoots(kr.r, 1 - BLOB / 2, (kr.r * (BLOB * BLOB + (BLOB / 2) ** 2)) / 12, 3);
    // 16 elements: mode 1 exact, the higher ones within their discretisation error
    [1e-6, 5e-4, 5e-3].forEach((tol, n) => assert.ok(n >= L.length || Math.abs(L[n] / ex[n] - 1) < tol, `${m}, r = ${kr.r.toFixed(2)}, mode ${n + 1}: ${L[n]} vs ${ex[n]}`));
  }
});
test('static stiffness at the pad: the kept modes carry the point-loaded cantilever\'s x³/(3EI)', () => {
  const u = unitReed({ nModes: 30 }), x = 0.8; // the unit strip's modal sum, 30 modes
  let c = 0; for (let n = 0; n < u.nModes; n++) c += u.shape(n, x) ** 2 / u.Lam[n] ** 2;
  assert.ok(u.nModes === 30 && Math.abs(c / (x ** 3 / 3) - 1) < 1e-4, `${c} vs ${x ** 3 / 3}`);
  for (const m of [36, 60, 96]) { // the engine's kept modes carry almost all of it
    const kr = keyReed(m, P()), exact = kr.xc ** 3 / (3 * kr.EI);
    assert.ok(1 / kr.kc / exact > 0.99 && 1 / kr.kc / exact <= 1, `${m}: ${(1 / kr.kc / exact).toFixed(4)}`);
  }
});
test('every key: the reed is cut to its pitch; heavier solder → shorter reed, higher overtones', () => {
  for (let m = KEY_LO; m <= KEY_HI; m++) {
    const kr = keyReed(m, P());
    assert.ok(Math.abs(cents(kr.modes[0].f, keyFreq(m))) < 0.01, `${m}`);
  }
  const lo = keyReed(48, P({ tipMass: 0.3 })), hi = keyReed(48, P({ tipMass: 3 }));
  assert.ok(hi.L < lo.L && hi.modes[1].ratio > lo.modes[1].ratio + 2, `L ${(lo.L * 1e3).toFixed(1)}→${(hi.L * 1e3).toFixed(1)} mm, f₂/f₁ ${lo.modes[1].ratio.toFixed(2)}→${hi.modes[1].ratio.toFixed(2)}`);
  const c2 = keyReed(36, P()), c7 = keyReed(96, P());
  console.log(`        reeds: C2 ${(c2.L * 1e3).toFixed(1)} mm, ${(c2.Msolder * 1e3).toFixed(2)} g solder, f₂/f₁ = ${c2.modes[1].ratio.toFixed(2)} · C7 ${(c7.L * 1e3).toFixed(1)} mm, f₂/f₁ = ${c7.modes[1].ratio.toFixed(2)}`);
});

test('the reeds against a recorded Pianet T: the solder puts the second partial where it was measured, and it dies as fast', () => {
  for (const r of RECORDED) {
    if (!r.f2) continue;
    const [m1, m2] = keyReed(r.key, P()).modes;
    assert.ok(Math.abs(m2.f / m1.f / r.f2 - 1) < 0.01, `${r.key}: f₂/f₁ ${(m2.f / m1.f).toFixed(2)}, recorded ${r.f2}`);
    assert.ok(Math.abs(m2.T60 / r.T2 - 1) < 0.35, `${r.key}: the second partial's T60 ${m2.T60.toFixed(2)} s, recorded ${r.T2}`);
  }
});

console.log('adhesion (Kendall flat punch + Gent–Schultz / Maugis–Barquins kinetics)');
test('slow loading pulls off at Kendall\'s F₀ = √(8π a₀³ E* G₀)', () => {
  const F0 = 0.25, n = 0.6;
  assert.ok(Math.abs(Math.sqrt(8 * Math.PI * PAD.a0 ** 3 * PAD.Estar * workOfAdhesion(F0)) / F0 - 1) < 1e-12);
  const r = [1, 0.1, 0.01, 1e-3, 1e-4].map((R) => pullOff(R, F0, n, 1e-4 / R) / F0); // N/s
  for (let i = 1; i < r.length; i++) assert.ok(r[i] < r[i - 1] && r[i] > 1, r.join(', '));
  assert.ok(r[4] < 1.005, `F*/F₀ = ${r.map((x) => x.toFixed(4)).join(' → ')}`);
  console.log(`        G₀ = ${workOfAdhesion(F0).toFixed(2)} J/m² for F₀ = ${F0} N over a ${(PAD.a0 * 1e3).toFixed(2)} mm disc`);
});
test('fast loading: pull-off force → closed form ∝ R^(n/(2+n))', () => {
  for (const n of [0.4, 0.6, 1]) {
    const F0 = 0.25, R1 = 1e4, R2 = 1e5, f1 = pullOff(R1, F0, n, 2e-9), f2 = pullOff(R2, F0, n, 2e-10);
    assert.ok(Math.abs(f1 / pullOffFast(R1, F0, n) - 1) < 0.04, `n=${n}: ${f1} vs ${pullOffFast(R1, F0, n)}`);
    const slope = Math.log(f2 / f1) / Math.log(R2 / R1);
    assert.ok(Math.abs(slope - n / (2 + n)) < 0.01, `n=${n}: slope ${slope.toFixed(4)} vs ${(n / (2 + n)).toFixed(4)}`);
  }
});

console.log('pickups');
test('magnetic: dΦ/dt harmonics fall by the closed-form ratio 2ρ, ρ = (1 − √(1−ε²))/ε', () => {
  for (const [Y, g] of [[0.3e-3, 1e-3], [0.45e-3, 0.5e-3]]) {
    const dPhi = (th) => (emFlux(Y * Math.sin(th + 1e-6), g) - emFlux(Y * Math.sin(th - 1e-6), g)) / 2e-6;
    const h = harmonics(dPhi, 3), e = Y / (EM_ELL + g), exact = (2 * (1 - Math.sqrt(1 - e * e))) / e;
    assert.ok(Math.abs(h[1] / h[0] / exact - 1) < 1e-3, `${h[1] / h[0]} vs ${exact}`);
    assert.ok(Math.abs(emH2(Y, g) / exact - 1) < 1e-12, `the C++'s emH2 ${emH2(Y, g)} vs ${exact}`);
  }
});
test('electrostatic: edge level with the reed gives no even harmonics; a raised edge gives a strong 2nd', () => {
  const g = 0.3e-3, Y = 0.3e-3;
  const lvl = harmonics((th) => esCap(Y * Math.sin(th), g, 0), 4), up = harmonics((th) => esCap(Y * Math.sin(th), g, 0.25e-3), 4);
  assert.ok(lvl[1] < 1e-9 * lvl[0] && lvl[3] < 1e-9 * lvl[0] && lvl[2] > 1e-3 * lvl[0], 'odd only');
  assert.ok(up[1] > 0.15 * up[0], `raised edge: H2/H1 = ${(up[1] / up[0]).toFixed(3)}`);
});
test('electrostatic rail: first-order high-pass at 1/(2πRC) between constant voltage and constant charge', () => {
  const fs = 96000, tau = ES.R * ES.Cbus, c = 1e-15;
  for (const f of [20, 1 / (2 * Math.PI * tau), 2000]) {
    const r = plateRail(fs), N = Math.round(fs * (0.2 + 40 / f)), w = 2 * Math.PI * f;
    let re = 0, im = 0, cnt = 0;
    for (let i = 0; i < N; i++) { const o = r.step(c * Math.sin((w * i) / fs)); if (i > fs * 0.1) { re += o * Math.cos((w * i) / fs); im += o * Math.sin((w * i) / fs); cnt++; } }
    const amp = (2 * Math.hypot(re, im)) / cnt, wt = w * tau, exact = ((ES.Vb * c) / ES.Cbus) * (wt / Math.sqrt(1 + wt * wt));
    assert.ok(Math.abs(amp / exact - 1) < 0.02, `${f.toFixed(0)} Hz: ${amp} vs ${exact}`);
  }
});

console.log('engine');
test('every key on pitch within ±3 ¢ of 12-TET A440 (measured from the output)', () => {
  let worst = 0;
  for (let m = KEY_LO; m <= KEY_HI; m++) {
    const f0 = keyFreq(m), x = note(m, P({ tone: 20000 }), 0.6, 0.65), a = Math.round(0.12 * FS), b = x.length;
    let bf = f0, best = 0;
    for (let c = -8; c <= 8; c += 0.5) { const f = f0 * 2 ** (c / 1200), g = tone(x, f, a, b); if (g > best) { best = g; bf = f; } }
    const gl = tone(x, bf * 2 ** (-0.5 / 1200), a, b), gr = tone(x, bf * 2 ** (0.5 / 1200), a, b); // parabolic refinement
    const c = cents(bf, f0) + (0.5 * 0.5 * (gl - gr)) / (gl - 2 * best + gr);
    worst = Math.max(worst, Math.abs(c));
    assert.ok(Math.abs(c) < 3, `${m}: ${c.toFixed(2)} ¢`);
  }
  console.log(`        worst key ${worst.toFixed(2)} ¢`);
});
test('the keyboard’s tuning: at A = 415 Hz a key sounds 415/440 of its 12-TET pitch; in ¼-comma meantone E4 −3.42 ¢, C4 +10.26 ¢', () => {
  // ¼-comma meantone on C, A kept: E a fifth's narrowing (q − 700) from 12-TET, C 2100 − 3q
  const q = 1200 * Math.log2(3 / 2) - 300 * Math.log2(81 / 80);
  for (const [o, m, want] of [[{ pitch: 415 }, 64, cents(415, 440)], [{ pitch: 415 }, 60, cents(415, 440)], [{ temperament: 'meantone' }, 64, q - 700], [{ temperament: 'meantone' }, 60, 2100 - 3 * q]]) {
    const f0 = keyFreq(m) * 2 ** (want / 1200), kr = keyReed(m, P(o));
    assert.ok(Math.abs(cents(kr.modes[0].f, f0)) < 0.01, `${JSON.stringify(o)} ${m}: the reed is cut to ${kr.modes[0].f} Hz`);
    // measured from the output, as above
    const x = note(m, P({ tone: 20000, ...o }), 0.6, 0.65), a = Math.round(0.12 * FS), b = x.length;
    let bf = f0, best = 0;
    for (let c = -8; c <= 8; c += 0.5) { const f = f0 * 2 ** (c / 1200), g = tone(x, f, a, b); if (g > best) { best = g; bf = f; } }
    const gl = tone(x, bf * 2 ** (-0.5 / 1200), a, b), gr = tone(x, bf * 2 ** (0.5 / 1200), a, b);
    const c = cents(bf, f0) + (0.5 * 0.5 * (gl - gr)) / (gl - 2 * best + gr);
    assert.ok(Math.abs(c) < 3, `${JSON.stringify(o)} ${m}: ${c.toFixed(2)} ¢`);
  }
});
test('held note decays at the model\'s σ₁ (reed loss + thermoelastic + air)', () => {
  for (const m of [60, 76]) {
    const kr = keyReed(m, P()), f = kr.f0, x = note(m, P({ tone: 20000 }), 0.6, 2.4), W = 8192, a = Math.round(0.2 * FS), b = a + FS;
    const got = dB(tone(x, f, b, b + W), tone(x, f, a, a + W)), want = -20 * Math.log10(Math.E) * kr.modes[0].sigma;
    assert.ok(Math.abs(got - want) < 0.5, `${m}: ${got.toFixed(2)} dB/s vs ${want.toFixed(2)}`);
  }
  const t60 = (m) => keyReed(m, P()).modes[0].T60;
  console.log(`        T60 while held: C2 ${t60(36).toFixed(1)} s · C4 ${t60(60).toFixed(1)} s · C6 ${t60(84).toFixed(2)} s · C7 ${t60(96).toFixed(2)} s`);
});
test('against a recorded Pianet T: a held note rings as long (within 40 %), and a hard one has its 2nd harmonic (within 5 dB)', () => {
  const got = RECORDED.map((r) => {
    const f = keyFreq(r.key), x = note(r.key, P({ tone: 20000 }), 1, 2), W = Math.round(0.3 * FS), a = Math.round(0.1 * FS), b = Math.round(1.7 * FS);
    const T60 = (60 * 1.6) / dB(tone(x, f, a, a + W), tone(x, f, b, b + W)), c = Math.round(0.05 * FS), d = Math.round(0.3 * FS);
    return { ...r, t: T60, h: dB(tone(x, 2 * f, c, d), tone(x, f, c, d)) };
  });
  console.log(`        ${got.map((g) => `${g.key}: T60 ${g.t.toFixed(1)} s (${g.T60}), H2 ${g.h.toFixed(0)} dB${g.H2 ? ` (${g.H2})` : ''}`).join(' · ')}`);
  for (const g of got) {
    assert.ok(Math.abs(g.t / g.T60 - 1) < 0.4, `${g.key}: T60 ${g.t.toFixed(1)} s, recorded ${g.T60}`);
    if (g.H2) assert.ok(Math.abs(g.h - g.H2) < 5, `${g.key}: H2 ${g.h.toFixed(1)} dB, recorded ${g.H2}`);
  }
});
test('the T is voiced from each reed\'s own swing: no default note strikes its pole at any velocity, and the keyboard is even', () => {
  const gap = (m) => P().gap * 1e-3 * voicingT(m), widest = {};
  // the swing the reed makes with no pole in its way, against the pole's place
  for (let m = KEY_LO; m <= KEY_HI; m++) {
    let y = 0;
    for (let v = 0; v <= 1.0001; v += 0.05) y = Math.max(y, -pluckStop(m, P(), v, 1, { seconds: 0.12 }).lo);
    widest[m] = y;
    assert.ok(y < 0.96 * gap(m), `${m}: swings ${(y * 1e3).toFixed(2)} mm, pole at ${(gap(m) * 1e3).toFixed(2)}`);
  }
  // the coil's fundamental at that swing, from the flux itself: the same on every key of C2–C7
  const fund = (m) => 2 * Math.PI * keyFreq(m) * harmonics((th) => (emFlux(widest[m] * Math.sin(th + 1e-5), gap(m)) - emFlux(widest[m] * Math.sin(th - 1e-5), gap(m))) / 2e-5, 1)[0];
  for (let m = 36; m <= 96; m++) assert.ok(Math.abs(dB(fund(m), fund(60))) < 0.5, `${m}: ${dB(fund(m), fund(60)).toFixed(2)} dB from C4`);
  // and as heard: hard notes, a quarter of a second of them, from E2 up (the top's shorter ring counts)
  const lv = (m) => rms(note(m, P(), 1, 0.3), Math.round(0.05 * FS), Math.round(0.3 * FS)), c4 = lv(60);
  const off = [40, 45, 48, 52, 57, 64, 69, 76, 84, 90, 96].map((m) => dB(lv(m), c4));
  assert.ok(off.every((d) => Math.abs(d) < 4), `re C4: ${off.map((d) => d.toFixed(1)).join(', ')} dB`);
  console.log(`        ff from E2 to C7: ${Math.min(...off).toFixed(1)} to ${Math.max(...off).toFixed(1)} dB re C4 · C2 swings ${(widest[36] * 1e3).toFixed(2)} mm, its pole at ${(gap(36) * 1e3).toFixed(2)}`);
});
test('a slow key: the reed is dragged quasi-statically and released where force = k·deflection', () => {
  for (const m of [72, 96]) {
    const kr = keyReed(m, P()), [r] = releaseCurve(m, P(), [0]);
    assert.ok(Math.abs(r.y * kr.kc / r.F - 1) < 0.03, `${m}: k·y = ${(r.y * kr.kc).toFixed(3)} N, F = ${r.F.toFixed(3)} N`);
  }
});
test('rate-dependent tack: the reed lets go at the force the crack law predicts for its loading rate', () => {
  const m = 84, kr = keyReed(m, P()), ks = 1 / (1 / kr.kc + 1 / (P().padK * 1e3));
  const rc = releaseCurve(m, P(), [0, 0.5, 1]);
  for (const r of rc) {
    const want = pullOff(ks * r.V, P().tack, P().rate, 2e-6);
    assert.ok(Math.abs(r.F / want - 1) < 0.15, `V = ${(r.V * 100).toFixed(0)} cm/s: ${r.F.toFixed(3)} N vs ramp model ${want.toFixed(3)} N`);
  }
  assert.ok(rc[2].F > 1.3 * rc[0].F);
  console.log(`        C6 release force: pp ${rc[0].F.toFixed(2)} N → ff ${rc[2].F.toFixed(2)} N (static tack ${P().tack} N)`);
});
test('velocity: louder with a faster key on every register, but only by a few dB', () => {
  for (const m of [36, 41, 48, 60, 72, 84, 96]) {
    const lv = [0.1, 0.4, 0.7, 1].map((v) => rms(note(m, P({ tone: 20000 }), v, 0.35), Math.round(0.1 * FS), Math.round(0.35 * FS)));
    for (let i = 1; i < lv.length; i++) assert.ok(lv[i] > lv[i - 1], `${m}: ${lv.map((x) => x.toFixed(3))}`);
    const range = dB(lv[3], lv[0]);
    assert.ok(range > 2 && range < 12, `${m}: pp→ff ${range.toFixed(1)} dB`);
  }
});
test('aged pads: low tack makes notes quiet, and with no tack they barely speak', () => {
  const lvl = (tack) => rms(note(60, P({ tack }), 0.7, 0.4), Math.round(0.1 * FS), Math.round(0.4 * FS));
  const fresh = lvl(0.25), aged = lvl(0.03), dead = lvl(0.005);
  assert.ok(dB(aged, fresh) < -12 && dB(dead, fresh) < -25, `aged ${dB(aged, fresh).toFixed(1)} dB, dead ${dB(dead, fresh).toFixed(1)} dB`);
  console.log(`        C4 re fresh pads: tack 30 mN ${dB(aged, fresh).toFixed(1)} dB · 5 mN ${dB(dead, fresh).toFixed(1)} dB`);
});
test('key up: the pad lands and chokes the reed; sustain holds it off; limp foam chokes slowly', () => {
  const after = (o, sus) => {
    const ev = [[0, 'on', 48, 0.7], [0.3, 'off', 48]];
    if (sus) ev.push([0, 'sus', true]);
    const { L } = render(P(o), 0.6, ev), ref = rms(L, Math.round(0.25 * FS), Math.round(0.3 * FS));
    return dB(rms(L, Math.round(0.5 * FS), Math.round(0.6 * FS)), ref);
  };
  const choke = after({}), held = after({}, true), limp = after({ padC: 0.02 });
  assert.ok(choke < -40, `pad down: ${choke.toFixed(1)} dB`);
  assert.ok(held > -6, `sustain: ${held.toFixed(1)} dB`);
  assert.ok(limp > choke + 15, `limp foam: ${limp.toFixed(1)} dB`);
  console.log(`        C3, 0.2–0.3 s after key up: ${choke.toFixed(0)} dB (pad c_p 0.25), ${limp.toFixed(0)} dB (c_p 0.02), ${held.toFixed(1)} dB (sustain)`);
});
test('re-tacking: a pad that lands on a moving reed must wait for it to stop before it grips again', () => {
  // key up 0.2 s in, the pad lands 20 ms later (5 mm at 0.25 m/s) on the ringing reed; the key goes down again
  const F = (wait) => {
    const msgs = [];
    render(P(), 0.8, [[0, 'on', 36, 0.7], [0.2, 'off', 36], [0.22 + wait, 'on', 36, 0.7]], msgs);
    const rel = msgs.filter((m) => m.type === 'release');
    assert.equal(rel.length, 2);
    return rel[1].F;
  };
  const soon = F(0.005), rested = F(0.2);
  assert.ok(soon < 0.75 * rested, `5 ms after landing ${soon.toFixed(2)} N, rested ${rested.toFixed(2)} N`);
});
test('sustain: re-pressing a latched key drops its pad, which re-tacks and plucks again (≈ the first note\'s level)', () => {
  for (const m of [48, 60, 72]) {
    const T = 2.5; // when it is pressed again: the held reed has rung down by then
    const pk = (x, a, b) => peak(x.subarray(Math.round(a * FS), Math.round(b * FS)));
    const ev = [[0, 'sus', true], [0, 'on', m, 0.7], [0.2, 'off', m]];
    const once = render(P(), T + 0.15, ev).L, twice = render(P(), T + 0.15, [...ev, [T, 'on', m, 0.7], [T + 0.05, 'off', m]]).L;
    const first = pk(twice, 0, 0.1), again = pk(twice, T, T + 0.12), ringing = pk(once, T, T + 0.12);
    assert.ok(dB(again, first) > -2.5 && dB(again, ringing) > 5, `${m}: re-press ${dB(again, first).toFixed(1)} dB re the first note, ${dB(again, ringing).toFixed(1)} dB over the ringing note`);
    // it speaks once the pad has landed and re-tacked: 25–90 ms after the key
    let t = 0; const thr = 0.5 * again; for (let i = Math.round(T * FS); i < twice.length; i++) if (Math.abs(twice[i] - once[i]) > thr) { t = i / FS - T; break; }
    assert.ok(t > 0.025 && t < 0.09, `${m}: re-press speaks after ${(t * 1e3).toFixed(0)} ms`);
  }
});
test('the T\'s pole piece is an end stop: a reed swinging past the gap bounces off it', () => {
  const g = 0.5e-3, { hits, lo } = pluckStop(36, P(), 1, g);
  assert.ok(hits > 0 && lo > -g - 0.1e-3, `lowest tip ${(lo * 1e3).toFixed(3)} mm, pole at ${-g * 1e3} mm, ${hits} samples in contact`);
});
test('magnetic pickup, fixed magnet: at small swings the output goes as 1/(ℓ + g)² with the pole gap', () => {
  const m = 72, f = keyFreq(m), a = Math.round(0.1 * FS), b = Math.round(0.35 * FS);
  const lvl = (gap) => tone(note(m, P({ gap, tone: 20000 }), 0.1, 0.4), f, a, b);
  const g = (gap) => EM_ELL + gap * 1e-3 * voicingT(m);
  for (const gap of [2.5, 4, 6]) {
    const meas = dB(lvl(gap), lvl(1.5)), want = 40 * Math.log10(g(1.5) / g(gap));
    assert.ok(Math.abs(meas - want) < 0.5, `gap ${gap} mm: ${meas.toFixed(2)} dB vs ${want.toFixed(2)} dB`);
  }
});
test('magnetic pickup: a closer pole is louder and barks more', () => {
  const h = (gap) => { const x = note(57, P({ gap, tone: 20000 }), 0.7, 0.5), a = Math.round(0.1 * FS), b = a + 16384; return [tone(x, 220, a, b), dB(tone(x, 440, a, b), tone(x, 220, a, b))]; };
  const [far, h2far] = h(6), [near, h2near] = h(2);
  assert.ok(near > 1.5 * far && h2near > h2far + 4, `far: H2 ${h2far.toFixed(1)} dB · near: H2 ${h2near.toFixed(1)} dB, ${dB(near, far).toFixed(1)} dB louder`);
});
test('electrostatic pickup: edge level → no 2nd harmonic in the output; raised edge → strong 2nd', () => {
  const h2 = (offset) => { const x = note(57, P({ pickup: 'es', offset, tone: 20000 }), 0.7, 0.5), a = Math.round(0.1 * FS), b = a + 16384; return dB(tone(x, 440, a, b), tone(x, 220, a, b)); };
  const level = h2(0), raised = h2(0.25);
  assert.ok(level < -40 && raised > -20, `edge level ${level.toFixed(1)} dB, raised ${raised.toFixed(1)} dB`);
});
test('the reed is heard through both pickups at the model\'s partials', () => {
  for (const pickup of ['em', 'es']) {
    const kr = keyReed(48, P()), x = note(48, P({ pickup, tone: 20000 }), 0.8, 0.4), a = Math.round(0.03 * FS), b = a + 8192;
    const f2 = kr.modes[1].f;
    assert.ok(tone(x, f2, a, b) > 10 * tone(x, f2 * 1.04, a, b), `${pickup}: mode 2 at ${f2.toFixed(0)} Hz`);
  }
});
test('every parameter at its limits: finite, bounded, silent after release', () => {
  const ps = GROUPS.flatMap((g) => g.params).filter((p) => p.type !== 'select' && !['room', 'volume', 'velocity', 'fullRange'].includes(p.id));
  const cases = [];
  for (const p of ps) for (const v of [p.min, p.max]) for (const pickup of ['em', 'es']) cases.push({ [p.id]: v, pickup });
  for (const pr of PRESETS) cases.push(pr.p);
  cases.push(Object.fromEntries(ps.map((p) => [p.id, p.min])), Object.fromEntries(ps.map((p) => [p.id, p.max])), { amp: 'combo', drive: 1 });
  let worst = 0;
  for (const o of cases) {
    const { L, e } = render(P(o), 1.6, [[0, 'on', 36, 1], [0, 'on', 60, 1], [0, 'on', 96, 1], [0.05, 'on', 61, 0.05], [0.6, 'off', 36], [0.6, 'off', 60], [0.6, 'off', 96], [0.6, 'off', 61]]);
    for (const v of L) assert.ok(Number.isFinite(v), JSON.stringify(o));
    const pk = peak(L);
    worst = Math.max(worst, pk);
    assert.ok(pk < 2.5, `${JSON.stringify(o)}: peak ${pk.toFixed(2)}`); // four ff notes; the defaults give ≈ 1
    const tail = peak(L.subarray(L.length - 4800));
    // limp foam is meant to let released notes ring on (its hint), the more so landing near the
    // clamp, where the pad holds the reed's swing less (the grab's hint), and on a reed with almost no
    // loss of its own; everything else falls silent
    assert.ok(tail < (o.padC <= 0.02 ? (o.grab < 0.6 ? 0.3 : 0.1) * pk : 3e-3), `${JSON.stringify(o)}: tail ${tail.toExponential(1)}`);
    assert.ok(e.voiceCount() <= 4);
  }
  console.log(`        ${cases.length} cases, loudest 4-note chord peak ${worst.toFixed(2)}`);
});
test('level: a forte note peaks between 0.1 and 0.5 on every register, both pickups, at 44.1 and 48 kHz', () => {
  for (const fs of [44100, 48000]) for (const pickup of ['em', 'es']) for (const m of [36, 48, 60, 72, 84, 96]) {
    const pk = peak(render(P({ pickup }), 0.4, [[0, 'on', m, 1]], [], fs).L);
    assert.ok(pk > 0.1 && pk < 0.5, `${fs} Hz ${pickup} ${m}: ${pk.toFixed(3)}`);
  }
  // past C2–C7 (Full range): A0's long reed and C8's short one speak too
  for (const fs of [44100, 48000]) for (const pickup of ['em', 'es']) for (const m of [KEY_LO, KEY_HI]) {
    // (A0's reed is slow: a key at full speed lets it go early, so its loudest is a little below)
    const [L, hard] = [0.9, 1].map((v) => render(P({ pickup }), 0.4, [[0, 'on', m, v]], [], fs).L), pk = Math.max(peak(L), peak(hard));
    assert.ok(pk > 0.05 && pk < 0.6 && L.every(Number.isFinite) && hard.every(Number.isFinite), `${fs} Hz ${pickup} ${m}: ${pk.toFixed(3)}`);
  }
});
test('level does not depend on the sample rate (44.1, 48, 96 kHz), either pickup, with or without the combo', () => {
  for (const o of [{}, { pickup: 'es' }, { amp: 'combo' }]) {
    const lv = [44100, 48000, 96000].map((fs) => { const { L } = render(P(o), 0.8, [[0, 'on', 60, 0.8]], [], fs); return rms(L, Math.round(0.1 * fs), Math.round(0.7 * fs)); });
    assert.ok(Math.abs(dB(lv[0], lv[1])) < 0.3 && Math.abs(dB(lv[2], lv[1])) < 0.3, `${JSON.stringify(o)}: ${lv.map((x) => dB(x, lv[1]).toFixed(2)).join(', ')} dB re 48 kHz`);
  }
});
test('knobs glide: moving the pole gap, plate gap or edge, or switching the combo, mid-note does not click', () => {
  const cases = [[{}, { gap: 1.2 }], [{}, { gap: 6 }], [{}, { amp: 'combo', drive: 0.8 }], [{ amp: 'combo' }, { amp: 'off' }], [{}, { pickup: 'es' }],
    [{ pickup: 'es' }, { plateGap: 0.35 }], [{ pickup: 'es' }, { offset: 0 }]];
  for (const [base, change] of cases) {
    const p0 = P(base), c = Math.round(0.3 * FS / 128) * 128;
    const { L } = render(p0, 0.55, [[0, 'on', 48, 0.7], [0.3, 'params', { ...p0, ...change }]]);
    // the note's own largest step, before the change and once the glide has settled
    let typ = 0, jump = 0;
    for (let i = c - 4800; i < c; i++) typ = Math.max(typ, Math.abs(L[i] - L[i - 1]));
    for (let i = c + 7200; i < c + 9600; i++) typ = Math.max(typ, Math.abs(L[i] - L[i - 1]));
    for (let i = c; i < c + 2400; i++) jump = Math.max(jump, Math.abs(L[i] - L[i - 1]));
    assert.ok(jump < 1.5 * typ, `${JSON.stringify(base)} → ${JSON.stringify(change)}: jump ${(jump / typ).toFixed(2)}× the note's largest step`);
  }
});
test('presets: none is far louder than the default (mf phrase, rms), and chords stay under the limiter', () => {
  const ph = (o) => {
    const ev = [], keys = [40, 52, 60, 67, 76, 88];
    keys.forEach((k, i) => ev.push([i * 0.4, 'on', k, 0.6], [i * 0.4 + 0.35, 'off', k]));
    [48, 55, 64, 67].forEach((k) => ev.push([2.4, 'on', k, 0.9], [3.4, 'off', k]));
    const { L } = render(P(o), 3.7, ev);
    return [rms(L, 0, L.length), peak(L)];
  };
  const [ref] = ph({});
  for (const pr of PRESETS) {
    const [r, pk] = ph(pr.p);
    assert.ok(dB(r, ref) < 4.5 && pk < 2, `${pr.name}: ${dB(r, ref).toFixed(1)} dB, chord peak ${pk.toFixed(2)}`);
  }
});
test('hints: a higher rate exponent gives more touch response; stiffer foam is louder in the middle and treble', () => {
  const lv = (m, o, vel) => rms(note(m, P({ tone: 20000, ...o }), vel, 0.4), Math.round(0.1 * FS), Math.round(0.4 * FS));
  const range = (m, rate) => dB(lv(m, { rate }, 1), lv(m, { rate }, 0.05));
  assert.ok(range(60, 1) > range(60, 0.1) + 2 && range(84, 1) > range(84, 0.1) + 2, `C4 ${range(60, 0.1).toFixed(1)} → ${range(60, 1).toFixed(1)} dB`);
  assert.ok(range(36, 0.1) < 0, `rate-blind bass: ff − pp = ${range(36, 0.1).toFixed(1)} dB`);
  for (const m of [60, 84]) assert.ok(lv(m, { padK: 0.1 }, 0.7) < lv(m, {}, 0.7) && lv(m, {}, 0.7) < lv(m, { padK: 5 }, 0.7), `${m}: pad stiffness`);
  assert.ok(lv(36, {}, 0.7) > Math.max(lv(36, { padK: 0.1 }, 0.7), lv(36, { padK: 5 }, 0.7)), 'C2 loudest near the default foam');
});
test('Quality: Medium and Low let fewer notes ring under the pedal; a note keeps its pitch and level', () => {
  const play = (q, events, sec) => {
    const e = new PianetEngine(FS); e.setQuality(q); e.setParams(P());
    const n = Math.round(sec * FS), L = new Float32Array(n), bl = 128, bR = new Float32Array(bl), bL = new Float32Array(bl);
    const ev = events.map(([t, ...r]) => [Math.round(t * FS), ...r]);
    for (let s = 0, j = 0; s < n; s += bl) {
      while (j < ev.length && ev[j][0] <= s) { const [, type, a, b] = ev[j++]; if (type === 'on') e.noteOn(a, b); else if (type === 'off') e.noteOff(a); else e.setSustain(a); }
      e.process(bL, bR, bl); L.set(bL.subarray(0, Math.min(bl, n - s)), s);
    }
    return { L, e };
  };
  // a pedalled run of 30 keys, each let go: the pedal holds them, up to the voice limit
  const run = [[0, 'sus', true]];
  for (let i = 0; i < 30; i++) run.push([i * 0.06, 'on', 40 + i, 0.8], [i * 0.06 + 0.05, 'off', 40 + i]);
  const level = {};
  for (const [q, cap] of [['high', 40], ['medium', 16], ['low', 10]]) {
    const { e } = play(q, run, 2);
    assert.ok(e.voiceCount() <= cap && (q !== 'high' || e.voiceCount() === 30), `${q}: ${e.voiceCount()} voices`);
    for (const key of [36, 60]) {
      const { L } = play(q, [[0, 'on', key, 0.7]], 0.7), f0 = keyFreq(key), a = Math.round(0.12 * FS);
      assert.ok(L.every(Number.isFinite), q);
      let bf = f0, best = 0;
      for (let c = -8; c <= 8; c += 0.25) { const f = f0 * 2 ** (c / 1200), g = tone(L, f, a, L.length); if (g > best) { best = g; bf = f; } }
      assert.ok(Math.abs(cents(bf, f0)) < 3, `${q} ${key}: ${cents(bf, f0).toFixed(2)} ¢`);
      level[q + key] = rms(L, 0, L.length);
      assert.ok(Math.abs(dB(level[q + key], level['high' + key])) < 1.5, `${q} ${key}: ${dB(level[q + key], level['high' + key]).toFixed(2)} dB from High`);
    }
  }
});
test(`Slide: a note's own slide moves where its pad grabs the reed (from the knob's ${DEFAULTS.grab} to ${INSTRUMENT.mpe.slide.max} of the length, toward the clamp), sample for sample as the knob set there; another key's pad stays; toward the clamp the note is quieter and thinner`, () => {
  assert.equal(INSTRUMENT.mpe.slide.param, 'grab');
  const at = INSTRUMENT.mpe.slide.max;
  const play = (o, slides = []) => render(P(o), 0.8, [...slides.map(([key, value]) => [0, 'msg', { type: 'slide', key, value }]), [0.001, 'on', 60, 0.7], [0.001, 'on', 67, 0.7]]).L;
  const knob = play({ grab: at }), plain = play({});
  const slid = play({}, [[60, at]]), both = play({}, [[60, at], [67, at]]);
  assert.deepEqual(both, knob, 'both keys slid: as the knob there');
  assert.notDeepEqual(slid, plain);
  assert.notDeepEqual(slid, knob);
  // one key alone: its slide is the knob's for it, the other key as it was
  const one = (key, o, slides) => render(P(o), 0.8, [...slides.map(([k, value]) => [0, 'msg', { type: 'slide', key: k, value }]), [0.001, 'on', key, 0.7]]).L;
  assert.deepEqual(one(60, {}, [[60, at]]), one(60, { grab: at }, []), 'C4 slid: as the knob there');
  assert.deepEqual(one(67, {}, [[60, at]]), one(67, {}, []), 'G4: C4\'s slide does nothing to it');
  // toward the clamp: quieter, and brighter for its level (the second mode sounds)
  for (const key of [48, 60]) {
    const a = note(key, P(), 0.7, 0.6), b = note(key, P({ grab: 0.5 }), 0.7, 0.6);
    const bright = (x) => { let s = 0, d = 0; for (let i = 2400; i < x.length; i++) { s += x[i] * x[i]; d += (x[i] - x[i - 1]) ** 2; } return Math.sqrt(d / s); };
    assert.ok(dB(rms(b, 2400, b.length), rms(a, 2400, a.length)) < -3, `${key}: ${dB(rms(b, 2400, b.length), rms(a, 2400, a.length)).toFixed(1)} dB`);
    assert.ok(bright(b) > 1.15 * bright(a), `${key}: brightness × ${(bright(b) / bright(a)).toFixed(2)}`);
  }
});
test('CPU: 10 voices render well inside real time', () => {
  const e = new PianetEngine(FS); e.setParams(P());
  for (const k of [48, 52, 55, 59, 60, 64, 67, 71, 72, 76]) e.noteOn(k, 0.8);
  const bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl), sec = 3, t0 = performance.now();
  for (let s = 0; s < sec * FS; s += bl) e.process(bL, bR, bl);
  const load = (performance.now() - t0) / 1000 / sec;
  assert.ok(load < 0.3 && e.voiceCount() === 10, `${(load * 100).toFixed(1)} % of real time`);
  console.log(`        10 voices: ${(load * 100).toFixed(1)} % of real time`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
