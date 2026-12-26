// Free-Reed Organ checks. Run: node test/harmonium-tests.mjs
//
// The reed against the clamped–free beam with a tip mass (its frequency equation, Rayleigh's
// approximation, orthogonality), the slot's area in its limits, the linear analysis in its limits
// (no wind: the bare reed; low flow: extra damping; no air mass: no oscillation; a cell tuned below
// the reed: no blown-closed oscillation); then the engine against the model (threshold, growth
// rate and frequency at onset); the sound against four measured reeds, the cell and its throat
// against circuit theory, the swing against its usual size; tuning, the advertised effects (pitch and onset against pressure,
// musette beats, sag, pumping, cassotto, percussion), voices, levels, stability and CPU.
// The model and the engine are the C++ (native/instruments/harmonium), built as WebAssembly: the
// model's functions through harmonium-wasm.js, the engine through loadEngine.

import assert from 'node:assert/strict';
import { KEY_LO, KEY_HI, KEY_MIN, KEY_MAX, RANKS, areaAt } from '../harmonium/src/harmonium-data.js';
import { INSTRUMENT } from '../harmonium/src/harmonium-instrument.js';
import { wasmModel } from '../harmonium/src/harmonium-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { DEFAULTS, GROUPS, PRESETS } from '../harmonium/src/harmonium-params.js';
import { fft } from '../tools/audio-util.mjs';
import { keyFreq } from '../shared/dsp.js';
import { TUNING_PARAMS, TUNING_KEEP } from '../shared/tuning.js';

const HarmoniumEngine = await loadEngine(INSTRUMENT);
const { reedModel, threshold, equilibrium, linearRoot, cassotto, gapWidth, rankFreq, modeShape } = await wasmModel();
// the C++'s numbers (harmonium-model.h): brass; the wind (the feeders' conductance, the reservoir's
// and the wind chest's time constants)
const BRASS = { E: 1.0e11, rho: 8500 }, WIND = { G: 1.0e-4, tauRes: 0.6, tauExpr: 0.015 };
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const noteName = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);

// The clamped–free beam with a point mass at its tip (μ = M/ρAL), from the moment-free tip and
// the tip weight's inertia in the shear:
//   1 + cos λ cosh λ + μλ (cos λ sinh λ − sin λ cosh λ) = 0,   ω = λ² √(EI/ρA) / L²
// Its first n roots λ, by bisection on a scan: the textbook equation, to check the C++'s reeds.
function tipMassRoots(mu, n = 2) {
  const F = (x) => (1 + Math.cos(x) * Math.cosh(x) + mu * x * (Math.cos(x) * Math.sinh(x) - Math.sin(x) * Math.cosh(x))) / Math.cosh(x);
  const roots = [];
  for (let x = 0.05; roots.length < n && x < 40; x += 0.01) {
    if (F(x) * F(x + 0.01) <= 0) {
      let a = x, c = x + 0.01;
      for (let i = 0; i < 60; i++) { const m = 0.5 * (a + c); if (F(a) * F(m) <= 0) c = m; else a = m; }
      roots.push(0.5 * (a + c));
    }
  }
  return roots;
}

// The reference the engine's time stepping is checked against: the small-signal analysis of a
// reed (harmonium-model.cpp's equilibrium and linearRoot) in the frequency domain. The steady
// state at wind Pw, then small oscillations about it ∝ e^{st}. Linearised: the gap's flow
// δU_g = δΔp/R_j + G_A δy, the reed's own swept volume s S_n η_n, the cell (compliance C) emptied
// through the throat and the pallet (s M_a + R_in). Eliminating the pressures leaves
//   F(s) = 1 + Z_eff(s) Σₙ Sₙ (s Sₙ + G_A) / (mₙ (s² + 2ζₙωₙ s + ωₙ²)) = 0,
// whose root near the reed's own is returned as { re, im }. The engine never runs it: it
// integrates the nonlinear equations in time.
const cx = (re, im) => ({ re, im });

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const cents = (a, b) => 1200 * Math.log2(a / b);
const rel = (a, b) => Math.abs(a / b - 1);
const TAU = 2 * Math.PI;

// Run the engine through events ([t, 'on', key, vel] | [t, 'off', key] | [t, 'params', P] | [t, 'press', value] | [t, 'msg', message]),
// in 128-sample blocks like the AudioWorklet; tap(engine, t) after every block.
function run(params, events, sec, { fs = FS, seed = 1, tap, opts = { track: true } } = {}) {
  const e = new HarmoniumEngine(fs, seed, opts);
  e.setParams(params);
  const n = Math.round(sec * fs), L = new Float64Array(n), R = new Float64Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = events.map(([t, ...r]) => [Math.round(t * fs), ...r]).sort((a, b) => a[0] - b[0]);
  let j = 0;
  for (let s = 0; s < n; s += bl) {
    while (j < ev.length && ev[j][0] <= s) {
      const [, type, a, b] = ev[j++];
      if (type === 'on') e.noteOn(a, b); else if (type === 'off') e.noteOff(a, b); else if (type === 'params') e.setParams(a);
      else if (type === 'press') e.handle({ type: 'pressure', key: null, value: a });
      else if (type === 'msg') e.handle(a);
    }
    e.process(bL, bR, bl);
    for (let i = 0; i < bl && s + i < n; i++) { L[s + i] = bL[i]; R[s + i] = bR[i]; }
    tap?.(e, s / fs);
  }
  return { L, R, e };
}
const hold = (key, p, sec = 1, o) => run(p, [[0, 'on', key, 0.7]], sec, o);
const peakAbs = (r) => { let p = 0; for (const x of [r.L, r.R]) for (const v of x) p = Math.max(p, Math.abs(v)); return p; };
const rms = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
// the time (s) at which the rms over 10 ms windows first reaches half its final value
function onset(x, fs = FS) {
  const W = Math.round(0.01 * fs), env = [];
  for (let a = 0; a + W <= x.length; a += W) env.push(rms(x, a, a + W));
  const fin = env.slice(-10).reduce((s, v) => s + v, 0) / 10, i = env.findIndex((v) => v > 0.5 * fin);
  return i < 0 ? Infinity : (i * W) / fs;
}
// sounding frequency of the output near f over [a, b): phase advance of the demodulated signal
function freqAt(x, f, a, b, fs = FS) {
  const m = 4096, ph = (s, fr) => { const w = (TAU * fr) / fs; let re = 0, im = 0; for (let i = s; i < s + m; i++) { const h = 0.5 - 0.5 * Math.cos((TAU * (i - s)) / m); re += h * x[i] * Math.cos(w * i); im -= h * x[i] * Math.sin(w * i); } return Math.atan2(im, re); };
  const wrap = (d) => d - TAU * Math.round(d / TAU);
  const f1 = f + (wrap(ph(a + 512, f) - ph(a, f)) * fs) / (TAU * 512);
  return f1 + (wrap(ph(b - m, f1) - ph(a, f1)) * fs) / (TAU * (b - m - a));
}
function level(x, f, a, b, fs = FS) { // Hann-windowed amplitude at f
  const w = (TAU * f) / fs; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((TAU * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
// Start a reed at its steady state at wind p.pressure, with a tiny kick, and follow the envelope of
// its tip (half its swing over each period): returns the exponential rate fitted over 0.05–0.6 s (or until
// the swing reaches 300× the kick), and the frequency there (the tip's own zero crossings).
function growth(key, p, kick = 1e-7) {
  const e = new HarmoniumEngine(FS, 1, { track: true });
  e.setParams({ ...p, principal: true, musette: 'off', bourdon: false, piccolo: false });
  e.noteOn(key, 1);
  const v = e.voices[0], rd = v.reeds[1];
  v.a = 1; v.aTarget = 1;
  rd.setSteady(equilibrium(rd.R, p.pressure));
  rd.v1 = kick * rd.R.modes[0].om;
  for (let i = 0; i < e.noise.length; i++) e.noise[i] = 0; // no turbulence: the kick alone
  const bL = new Float32Array(16), bR = new Float32Array(16), pts = [];
  const T = 1 / rd.R.fSound, W = Math.max(2, Math.ceil((T * FS) / 16)); // at least one whole period
  let mx = -Infinity, mn = Infinity, k = 0, f = 0;
  for (let i = 0; i < 1800; i++) {
    e.process(bL, bR, 16);
    mx = Math.max(mx, rd.y); mn = Math.min(mn, rd.y);
    if (++k >= W) { // half the swing over about one period (a slow drift of the mean does not count)
      const t = ((i + 1) * 16) / FS, a = 0.5 * (mx - mn);
      if (t > 0.05) pts.push([t, a]);
      if (a < 300 * kick) f = rd.freq();
      mx = -Infinity; mn = Infinity; k = 0;
      if (a > 300 * kick) break;
    }
  }
  const n = pts.length, mt = pts.reduce((s, p2) => s + p2[0], 0) / n, ml = pts.reduce((s, p2) => s + Math.log(p2[1]), 0) / n;
  let num = 0, den = 0;
  for (const [t, a] of pts) { num += (t - mt) * (Math.log(a) - ml); den += (t - mt) ** 2; }
  return { rate: num / den, n, f };
}

console.log('the reed');
test('clamped–free beam with a tip mass: 1 + cos λ cosh λ + μλ(cos λ sinh λ − sin λ cosh λ) = 0 gives the bare cantilever’s 1.8751 and 4.6941, and λ₁ = 1.2479 when the weight equals the tongue', () => {
  const [a, b] = tipMassRoots(0);
  assert.ok(Math.abs(a - 1.87510) < 1e-4 && Math.abs(b - 4.69409) < 1e-4, `${a} ${b}`);
  assert.ok(Math.abs(tipMassRoots(1)[0] - 1.24792) < 1e-4, `${tipMassRoots(1)[0]}`);
  // the bare ratio f₂/f₁ = 6.267
  assert.ok(Math.abs((b / a) ** 2 - 6.2669) < 1e-3);
});
test('the mode shapes: tip normalised to 1, moment-free at the tip, and orthogonal with the tip weight included (∫ρAψ₁ψ₂ + Mψ₁ψ₂|tip = 0)', () => {
  for (const mu of [0, 0.4, 1]) {
    const [l1, l2] = tipMassRoots(mu, 2), N = 4000;
    assert.ok(Math.abs(modeShape(l1, 1) - 1) < 1e-12 && Math.abs(modeShape(l2, 1) - 1) < 1e-12);
    const d2 = (l, u) => { const e = 1e-4; return (modeShape(l, u + e) - 2 * modeShape(l, u) + modeShape(l, u - e)) / (e * e); };
    assert.ok(Math.abs(d2(l1, 1 - 1e-4)) < 2e-3 * Math.abs(d2(l1, 0.0001)), `μ ${mu}: curvature at the tip`);
    let s = 0;
    for (let i = 0; i < N; i++) { const u = (i + 0.5) / N; s += modeShape(l1, u) * modeShape(l2, u); }
    s = s / N + mu * 1 * 1; // ρAL·∫ψ₁ψ₂ du + M·1·1, in units of ρAL
    assert.ok(Math.abs(s) < 2e-4, `μ ${mu}: ${s}`);
  }
});
test('every reed’s natural frequency: within 1.5 % of Rayleigh’s one-term estimate f = (1/2π)√(3EI/L³ / (M + 0.2357 m)), which knows nothing of the mode shapes', () => {
  for (let m = 24; m <= 108; m += 6) {
    const f = keyFreq(m), d = reedModel(f, P(), false), { L, b, h } = d.geo, EI = (BRASS.E * b * h ** 3) / 12; // (untuned: cut to f)
    const fr = Math.sqrt((3 * EI) / L ** 3 / (d.M + 0.2357 * d.m0)) / TAU;
    assert.ok(rel(fr, d.modes[0].f) < 0.015, `${m}: ${fr.toFixed(2)} vs ${d.modes[0].f.toFixed(2)} Hz`);
    assert.ok(rel(d.modes[0].f, f) < 1e-9, `${m}: cut to ${d.modes[0].f}`);
  }
});
test('the slot: clear of it the gap opens as the perimeter (2∫ψ + b)·|y|; inside it, only the clearance δ(2L + b + 2δ) is left; the overlap is the plate plus the tongue (e + h)', () => {
  const R = reedModel(keyFreq(60), P()), g = R.geo, I1 = (() => { let s = 0; for (let i = 0; i < 4000; i++) s += modeShape(g.lam[0], (i + 0.5) / 4000); return s / 4000; })();
  const slotArea = (y) => areaAt(R.table, y, {}).A; // the reed's area table, as the engine reads it
  const perim = 2 * g.L * I1 + g.b + 2 * g.delta;
  for (const y of [-2e-3, -4e-3]) assert.ok(rel(slotArea(y), perim * Math.abs(y)) < 0.03, `y ${y}: ${slotArea(y)} vs ${perim * Math.abs(y)}`);
  const clear = g.delta * (2 * g.L + g.b + 2 * g.delta);
  for (const y of [0.3 * g.e, g.e, 0.9 * (g.e + g.h)]) assert.ok(rel(slotArea(y), clear) < 0.01 + 1e-9 * y, `y ${y}: ${slotArea(y)} vs ${clear}`);
  assert.ok(slotArea(g.e + g.h + 1e-3) > 5 * clear, 'open again beyond the slot');
  assert.equal(gapWidth(0.5 * g.e, g.e, g.h, g.delta), g.delta);
});

console.log('the linear analysis');
test('no wind: the analysis returns the reed’s own frequency, damped a little more by the air it pumps; at low flow the air adds damping, at higher flow it drives (Cottingham, Reed & Busha 1999)', () => {
  const R = reedModel(keyFreq(60), P()), md = R.modes[0];
  const s0 = linearRoot(R, 1e-6);
  assert.ok(rel(s0.im, md.om * Math.sqrt(1 - md.zeta ** 2)) < 2e-3 && -s0.re >= md.zeta * md.om, `${s0.re} ${s0.im}`);
  const sLow = linearRoot(R, 10), sHigh = linearRoot(R, 800);
  assert.ok(sLow.re < -md.zeta * md.om, `10 Pa: ${sLow.re} vs ${-md.zeta * md.om}`);
  assert.ok(sHigh.re > 0, `800 Pa: ${sHigh.re}`);
});
test('the drive is the air’s mass: with almost none in the throat, or a cell so big its resonance falls below the reed (a compliant load), a blown-closed reed does not start (Fletcher 1993)', () => {
  const thr0 = threshold(reedModel(keyFreq(60), P()), 2e4).P;
  const noMass = threshold(reedModel(keyFreq(60), P({ throat: 0.01 })), 2e4);
  assert.ok(!noMass || noMass.P > 10 * thr0, `throat × 0.01: ${noMass && noMass.P}`);
  // cell × 100: Helmholtz resonance 7/√100 = 0.70 of the reed
  const Rbig = reedModel(keyFreq(60), P({ cell: 100 }));
  assert.ok(Rbig.fCell < Rbig.fNat);
  const big = threshold(Rbig, 2e4);
  assert.ok(!big || big.P > 10 * thr0, `cell × 100: ${big && big.P}`);
  console.log(`        threshold at C4 ${thr0.toFixed(0)} Pa; throat × 0.01 ${noMass ? noMass.P.toFixed(0) : 'never'}; cell below the reed ${big ? big.P.toFixed(0) : 'never'}`);
});

test('the threshold is where the linear analysis’s root crosses the imaginary axis, at the frequency the reed starts at, at C2, C4 and C7', () => {
  for (const key of [36, 60, 96]) {
    const R = reedModel(keyFreq(key), P()), thr = threshold(R, 2e4);
    // the onset: the root crosses the imaginary axis there
    const s = linearRoot(R, thr.P, cx(0, TAU * thr.f)), below = linearRoot(R, 0.999 * thr.P, s), above = linearRoot(R, 1.001 * thr.P, s);
    assert.ok(below.re < 0 && above.re > 0, `${key} at ${thr.P.toFixed(1)} Pa: ${below.re} → ${above.re}`);
    assert.ok(Math.abs(cents(s.im / TAU, thr.f)) < 0.01, `${key}: ${(s.im / TAU).toFixed(3)} vs ${thr.f.toFixed(3)} Hz`);
  }
});

console.log('the engine against the model');
test('threshold: above the predicted pressure (× 1.25) a kicked reed grows, below it (× 0.8) it dies away, at the model’s rate (within 5 % of the full-wind rate), at C3, C4 and C6', () => {
  const out = [];
  for (const key of [48, 60, 84]) {
    const R = reedModel(keyFreq(key), P()), thr = threshold(R, 2e4).P;
    const full = linearRoot(R, P().pressure).re; // the scale: the growth rate at the default wind
    for (const [m, sign] of [[1.25, 1], [0.8, -1]]) {
      const p = P({ pressure: m * thr }), g = growth(key, p), s = linearRoot(R, p.pressure);
      assert.ok(Math.sign(g.rate) === sign && Math.abs(g.rate - s.re) < 0.05 * full, `${key} at ${p.pressure.toFixed(0)} Pa: engine ${g.rate.toFixed(2)}/s, model ${s.re.toFixed(2)}/s (full wind ${full.toFixed(1)}/s)`);
    }
    out.push(`${noteName(key)} ${thr.toFixed(0)} Pa`);
  }
  console.log(`        thresholds: ${out.join(', ')}`);
});
test('onset: the reed grows at the linear rate Re s (within 10 %) and starts at the frequency Im s/2π (within 2 ¢), at C3, C4, C5 and C7', () => {
  for (const key of [48, 60, 72, 96]) {
    const p = P(), R = reedModel(keyFreq(key), p), s = linearRoot(R, p.pressure), g = growth(key, p);
    assert.ok(g.n >= 4 && rel(g.rate, s.re) < 0.1, `${key}: engine ${g.rate.toFixed(1)}/s, model ${s.re.toFixed(1)}/s (${g.n} points)`);
    assert.ok(Math.abs(cents(g.f, s.im / TAU)) < 2, `${key}: ${g.f.toFixed(2)} vs ${(s.im / TAU).toFixed(2)} Hz`);
  }
});

console.log('the sound');
// Reeds as measured, dB, harmonics 1, 2, 3 … (each table's own level is free):
//  - an accordion's 8′ reeds outside the cassotto, the mean of A♯2–A3, mezzo forte, two bellows
//    directions: Elejalde-García, Macho-Stadler & Llanos-Vázquez, Acoustics in Practice (2021), fig. 4;
//  - accordion reed plates on their reed block, 26 cm away, the median of 7 blocks: Pomberger, Frank,
//    Trabesinger & Höldrich, DAGA 2021, 852–855, fig. 5 (reeds of 164, 390 and 1310 Hz).
// Read off the plots (about ±1 dB). Two such instruments differ from each other by 3 to 8 dB rms.
const MEASURED = [
  { what: 'accordion, A♯2–A3', keys: [46, 48, 50, 52, 54, 57], dB: [71.9, 68.7, 67.9, 61.8, 69.3, 67.5, 68.8, 64.2, 64.9, 62.1, 61.8, 59.1, 58.9, 56.3, 59.1, 55.1, 60.6, 57.1, 59.4, 59.2] },
  { what: 'reed block, 164 Hz', keys: [52], dB: [63, 60, 57.5, 38.5, 44, 31, 37.5, 45, 41.5, 35, 39, 34, 37, 32.5, 36] },
  { what: 'reed block, 390 Hz', keys: [67], dB: [57.5, 42.5, 34, 31, 40, 32, 43, 33.5, 29.5, 31, 36, 31, 33, 31, 31] },
  { what: 'reed block, 1310 Hz', keys: [88], dB: [49.5, 27, 36.5, 22, 24.5, 19, 19.5, 20.5, 22, 17.5, 12.5, 10] },
];
const spectra = {};
const spectrum = (key) => (spectra[key] ??= (() => { // the first 20 harmonics of a held note, dB
  const r = hold(key, P(), 1.4), out = [];
  for (let n = 1; n <= 20; n++) out.push(20 * Math.log10(level(r.L, n * keyFreq(key), Math.round(0.8 * FS), r.L.length) + 1e-9));
  return out;
})());
test('the spectrum: within 9 dB rms of each of four measured reeds and 7 dB of them on average, harmonics 1 to 12–20, only the level free', () => {
  const got = MEASURED.map(({ what, keys, dB }) => {
    const d = dB.map((v, i) => keys.reduce((s, k) => s + spectrum(k)[i], 0) / keys.length - v), off = d.reduce((s, v) => s + v, 0) / d.length;
    return [what, Math.sqrt(d.reduce((s, v) => s + (v - off) ** 2, 0) / d.length)];
  });
  for (const [what, e] of got) assert.ok(e < 9, `${what}: ${e.toFixed(1)} dB rms`);
  const mean = got.reduce((s, [, e]) => s + e, 0) / got.length;
  assert.ok(mean < 7, `on average ${mean.toFixed(1)} dB rms`);
  console.log(`        ${got.map(([w, e]) => `${w} ${e.toFixed(1)} dB`).join('; ')}`);
});
test('the fundamental leads, as in every measured reed: from C3 to C7 no harmonic is more than 3 dB above it, and the 12th and higher lie at least 8 dB under it on average', () => {
  for (let key = 48; key <= 96; key += 4) {
    const s = spectrum(key), n = Math.min(20, Math.floor(20000 / keyFreq(key)));
    assert.ok(Math.max(...s.slice(1, n)) < s[0] + 3, `${noteName(key)}: harmonic ${s.indexOf(Math.max(...s)) + 1} at ${(Math.max(...s) - s[0]).toFixed(1)} dB`);
    if (n > 12) { const hi = s.slice(11, n), m = hi.reduce((q, v) => q + v, 0) / hi.length - s[0]; assert.ok(m < -8, `${noteName(key)}: harmonics 12–${n} ${m.toFixed(1)} dB`); }
  }
});
test('the cell and its throat: the flow out of the pallet over the flow the reed lets into the cell is 1/(1 − ω²M_aC + iωCR), R = 2K·Ū the pallet’s resistance (circuit theory), within 1 dB up to the 16th harmonic at G2 and C3 (the two beside the resonance apart)', () => {
  const n = 24000, one = new Float32Array(1), other = new Float32Array(1), bL = new Float32Array(128), bR = new Float32Array(128);
  for (const key of [43, 48]) {
    const e = new HarmoniumEngine(FS, 1, { track: true });
    e.setParams(P()); e.noteOn(key, 0.7);
    for (let i = 0; i < FS; i += 128) e.process(bL, bR, 128);
    const rd = e.voices[0].reeds[1], { C, Ma, K, fCell } = rd.R, into = new Float64Array(n), out = new Float64Array(n);
    let mean = 0;
    for (let i = 0; i < n; i++) { e.process(one, other, 1); into[i] = rd.W; out[i] = rd.Uout; mean += rd.Uout / n; }
    const f0 = rd.freq();
    for (let k = 1; k <= 16; k++) {
      if (Math.abs((k * f0) / fCell - 1) < 0.15) continue;
      const w = TAU * k * f0, got = 20 * Math.log10(level(out, k * f0, 0, n) / level(into, k * f0, 0, n)), want = -10 * Math.log10((1 - w * w * Ma * C) ** 2 + (w * C * 2 * K * mean) ** 2);
      assert.ok(Math.abs(got - want) < 1, `${noteName(key)} harmonic ${k}: ${got.toFixed(1)} dB, circuit ${want.toFixed(1)} dB`);
    }
  }
});

test('the swing: from C2 to C4 the tip swings with an amplitude of 10–18 % of the reed’s length about its mean (15 % is common: Cottingham, Physics Today, 2011)', () => {
  const out = [], one = new Float32Array(1), other = new Float32Array(1);
  for (const key of [36, 48, 60]) {
    const { e } = hold(key, P(), 1.4), rd = e.voices[0].reeds[1];
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 2000; i++) { e.process(one, other, 1); lo = Math.min(lo, rd.y); hi = Math.max(hi, rd.y); }
    const a = (hi - lo) / 2 / rd.R.geo.L;
    assert.ok(a > 0.1 && a < 0.18, `${noteName(key)}: ${(100 * a).toFixed(1)} %`);
    out.push(`${noteName(key)} ${(100 * a).toFixed(1)} %`);
  }
  console.log(`        ${out.join(', ')}`);
});

console.log('tuning and speech');
test('tuning: every key C2–C7 sounds within ±3 ¢ of equal temperament at the default wind (48 kHz; every fourth key at 44.1 kHz), and so do the 16′ and 4′ ranks', () => {
  let worst = 0;
  const check = (key, p, rank, fs) => {
    const long = rank === 0, r = hold(key, p, long ? 1.4 : 1.0, { fs, opts: { track: true } }), f0 = rankFreq(key, rank, p);
    const f = freqAt(r.L, f0, Math.round((long ? 0.7 : 0.5) * fs), r.L.length, fs), c = cents(f, f0);
    worst = Math.max(worst, Math.abs(c));
    assert.ok(Math.abs(c) < 3, `${key} rank ${RANKS[rank].name} at ${fs}: ${c.toFixed(2)} ¢`);
  };
  for (let k = KEY_LO; k <= KEY_HI; k++) check(k, P(), 1, 48000);
  for (let k = KEY_LO; k <= KEY_HI; k += 4) check(k, P(), 1, 44100);
  for (const k of [36, 42, 47]) check(k, P({ principal: false, bourdon: true }), 0, 48000);
  for (const k of [85, 90, 96]) check(k, P({ principal: false, piccolo: true }), 4, 48000);
  console.log(`        worst ${worst.toFixed(2)} ¢`);
});
test('the keyboard\'s tuning: at A = 415 Hz in ¼-comma meantone (root C), C4, E4 and A4 (8′) sound within ±3 ¢ of 440·2^((m−69)/12)·415/440, C4 +10.26 ¢ and E4 −3.42 ¢ from equal temperament, A4 on the standard (the reeds cut for it)', () => {
  const p = P({ pitch: 415, temperament: 'meantone', tuningRoot: 0 });
  for (const [key, off] of [[60, 10.26], [64, -3.42], [69, 0]]) {
    const f0 = keyFreq(key) * (415 / 440) * 2 ** (off / 1200), r = hold(key, p, 1.0, { opts: { track: true } }), c = cents(freqAt(r.L, f0, Math.round(0.5 * 48000), r.L.length, 48000), f0);
    assert.ok(Math.abs(cents(rankFreq(key, 1, p), f0)) < 0.01, `key ${key}: the reed's design frequency`);
    assert.ok(Math.abs(c) < 3, `key ${key}: ${c.toFixed(2)} ¢ from its target`);
  }
});
test('past C2–C7 (Full range): the 8′ from A0 to C8 in tune within ±3 ¢ and speaking within 0.5 s, the 4′ up to G♯7 in tune, the 16′ down to A0 (13.75 Hz) within 5 ¢', () => {
  const check = (key, p, rank) => {
    const long = key < 30, r = hold(key, p, long ? 2.4 : 1.0, { opts: { track: true } }), f0 = rankFreq(key, rank, p);
    // a deep reed through its strongest harmonic above 80 Hz: the analysis window spans too few of its own periods
    let h = 1;
    if (f0 < 80) for (let n = h = Math.ceil(80 / f0), top = 0; n <= 160 / f0; n++) { const a = level(r.L, n * f0, FS, r.L.length); if (a > top) { top = a; h = n; } }
    const f = freqAt(r.L, h * f0, Math.round((long ? 1.0 : 0.5) * FS), r.L.length, FS) / h, c = cents(f, f0);
    assert.ok(Math.abs(c) < 3 && r.L.every(Number.isFinite), `${key} rank ${RANKS[rank].name}: ${c.toFixed(2)} ¢`);
    return r;
  };
  for (const k of [KEY_MIN, 26, 31, 100, 104, KEY_MAX]) {
    const o = onset(check(k, P(), 1).L);
    assert.ok(o < 0.5, `${k}: speaks after ${o} s`);
  }
  for (const k of [100, 104]) check(k, P({ principal: false, piccolo: true }), 4);
  // the 16′ an octave below A0 (13.75 Hz), counted at its own tip (the output's window spans too few periods):
  // it is tuned 0.6–1.0 s after the key goes down, while still growing, and settles 3.6 ¢ sharp at full swing
  for (const [k, tol] of [[KEY_MIN, 5], [28, 3]]) {
    let n0 = 0, t0 = 0, rd = null;
    run(P({ principal: false, bourdon: true }), [[0, 'on', k, 0.7]], 3, { tap: (e, t) => { rd = e.voices[0].reeds[0]; if (!n0 && t >= 1.5) { n0 = rd.nx; t0 = rd.lastX; } } });
    const c = cents((rd.nx - n0) / ((rd.lastX - t0) * rd.h), rankFreq(k, 0, P()));
    assert.ok(Math.abs(c) < tol, `${k} rank 16′: ${c.toFixed(2)} ¢`);
  }
});
test('every key speaks at the default wind: half its full level within 300 ms of the key going down (C2–C7)', () => {
  const t = [];
  for (let k = KEY_LO; k <= KEY_HI; k++) {
    const r = hold(k, P(), 0.9), o = onset(r.L);
    assert.ok(o < 0.3, `${k}: ${o}`);
    t.push(o);
  }
  console.log(`        onsets ${(Math.min(...t) * 1000).toFixed(0)}–${(Math.max(...t) * 1000).toFixed(0)} ms (C2 ${(t[0] * 1000).toFixed(0)}, C4 ${(t[24] * 1000).toFixed(0)}, C7 ${(t[60] * 1000).toFixed(0)} ms)`);
});
test('more wind: quicker to speak and louder, and the pitch falls slightly and steadily (C4: 250 → 2500 Pa)', () => {
  const ps = [250, 500, 1000, 2000, 2500], on = [], lv = [], fr = [];
  for (const p of ps) {
    const r = hold(60, P({ pressure: p }), 1.4);
    on.push(onset(r.L)); lv.push(rms(r.L, 48000, r.L.length)); fr.push(freqAt(r.L, keyFreq(60), 48000, r.L.length));
  }
  for (let i = 1; i < ps.length; i++) {
    assert.ok(on[i] < on[i - 1], `onset ${on.map((v) => v.toFixed(3))}`);
    assert.ok(lv[i] > lv[i - 1], `level ${lv.map((v) => v.toFixed(3))}`);
    assert.ok(fr[i] < fr[i - 1], `frequency ${fr.map((v) => v.toFixed(2))}`);
  }
  const fall = cents(fr[ps.length - 1], fr[0]);
  // two organ reeds near C3 fell 27 ¢ a kilopascal (Cottingham, Reed & Busha 1999, fig. 3): the same way, the model less
  assert.ok(fall < -10 && fall > -60, `${fall.toFixed(1)} ¢`);
  console.log(`        ${ps.map((p, i) => `${p} Pa: ${(on[i] * 1000).toFixed(0)} ms, ${cents(fr[i], keyFreq(60)).toFixed(1)} ¢`).join('; ')}`);
});
test('velocity opens the pallet faster, and a faster pallet starts the reed sooner; percussion sooner still', () => {
  const soft = onset(run(P(), [[0, 'on', 48, 0.1]], 0.8).L), hard = onset(run(P(), [[0, 'on', 48, 1]], 0.8).L);
  const perc = onset(run(P({ percussion: true }), [[0, 'on', 48, 1]], 0.8).L);
  assert.ok(hard < soft && perc < hard, `${soft} ${hard} ${perc}`);
});

console.log('effects');
test('musette: the reeds sound at their design frequencies (within 0.5 ¢), and two reeds 12 ¢ apart beat at their frequency difference (within 2 %)', () => {
  const key = 69, p3 = P({ musette: 'three', detune: 12 });
  const r3 = run(p3, [[0, 'on', key, 0.7]], 1.5), v3 = r3.e.voices[0];
  for (const rank of [1, 2, 3]) assert.ok(Math.abs(cents(v3.reeds[rank].freq(), rankFreq(key, rank, p3))) < 0.5, `${RANKS[rank].name}: ${v3.reeds[rank].freq()}`);
  // two reeds: the envelope of the output from 1 to 7 s, then its strongest slow component
  const p = P({ musette: 'two', detune: 12 }), r = run(p, [[0, 'on', key, 0.7]], 7), v = r.e.voices[0];
  const W = Math.round(0.01 * FS), env = [];
  for (let a = FS; a + W <= r.L.length; a += W) env.push(rms(r.L, a, a + W) ** 2);
  const mean = env.reduce((s2, x) => s2 + x, 0) / env.length, ev = env.map((x) => x - mean);
  let best = 0, fb = 0;
  for (let f = 1; f <= 8; f += 0.002) { const w = TAU * f * 0.01; let re = 0, im = 0; for (let i = 0; i < ev.length; i++) { const hh = 0.5 - 0.5 * Math.cos((TAU * i) / ev.length); re += hh * ev[i] * Math.cos(w * i); im += hh * ev[i] * Math.sin(w * i); } const a = Math.hypot(re, im); if (a > best) { best = a; fb = f; } }
  const df = v.reeds[2].freq() - v.reeds[1].freq();
  assert.ok(rel(fb, df) < 0.02, `beats ${fb.toFixed(3)} /s vs Δf ${df.toFixed(3)} Hz`);
  console.log(`        A4 three reeds: ${v3.reeds[3].freq().toFixed(2)}, ${v3.reeds[1].freq().toFixed(2)}, ${v3.reeds[2].freq().toFixed(2)} Hz; two reeds beat ${fb.toFixed(3)}/s, Δf ${df.toFixed(3)} Hz`);
});
test('the reservoir: a big chord sags the pressure by its draw over the feeders’ conductance, ΔP = U/G (within 5 %); the expression stop settles 40× faster', () => {
  const keys = [48, 52, 55, 60, 64, 67, 71, 72, 76, 79];
  let U = 0, n = 0;
  const r = run(P(), keys.map((k) => [0, 'on', k, 0.7]), 4, { tap: (e, t) => { if (t > 3) { U += e.Utot; n++; } } });
  const sag = P().pressure - r.e.Pres, pred = U / n / WIND.G;
  assert.ok(rel(sag, pred) < 0.05, `sag ${sag.toFixed(1)} Pa, U/G ${pred.toFixed(1)} Pa`);
  assert.ok(sag / P().pressure > 0.01 && sag / P().pressure < 0.08, `${((100 * sag) / P().pressure).toFixed(1)} %`);
  // time to within 1/e of the final sag: reservoir vs expression stop
  const tTo = (p) => { let t1 = null, fin = 0; const Pt = []; run(p, keys.map((k) => [0, 'on', k, 0.7]), 3, { tap: (e, t) => Pt.push([t, e.Pres]) }); fin = Pt[Pt.length - 1][1]; const d0 = P().pressure - fin; for (const [t, pp] of Pt) if (t > 0.15 && t1 === null && Math.abs(pp - fin) < Math.abs(d0) / Math.E) t1 = t; return t1; };
  const tRes = tTo(P()), tExpr = tTo(P({ expression: true }));
  assert.ok(tRes > 20 * (tExpr - 0.15) && tRes > 0.5, `reservoir ${tRes}, expression ${tExpr}`);
  console.log(`        10 keys draw ${((U / n) * 1000).toFixed(2)} L/s: the pressure sags ${sag.toFixed(1)} Pa (${((100 * sag) / P().pressure).toFixed(1)} %)`);
});
test('pumping: through the expression stop the pressure swells at twice the stroke rate; the reservoir smooths it as a first-order low-pass of time constant τ = C/G (ratio within 20 %)', () => {
  const rate = 1.2, fr = 2 * rate;
  const swell = (p) => { const Pt = []; run(p, [[0, 'on', 60, 0.7]], 6, { tap: (e, t) => { if (t > 2) Pt.push(e.Pres); } }); return level(Float64Array.from(Pt), fr, 0, Pt.length, FS / 128); };
  const expr = swell(P({ expression: true, pump: rate })), res = swell(P({ pump: rate }));
  const w = TAU * fr, pred = Math.sqrt(1 + (w * WIND.tauRes) ** 2) / Math.sqrt(1 + (w * WIND.tauExpr) ** 2);
  assert.ok(rel(expr / res, pred) < 0.2, `ratio ${(expr / res).toFixed(2)}, first-order ${pred.toFixed(2)}`);
  const Pt = [];
  run(P({ expression: true, pump: rate }), [[0, 'on', 60, 0.7]], 4, { tap: (e, t) => Pt.push([t, e.Pres]) });
  const mean = Pt.reduce((s2, x) => s2 + x[1], 0) / Pt.length, ups = [];
  for (let i = 1; i < Pt.length; i++) if (Pt[i - 1][1] < mean && Pt[i][1] >= mean && Pt[i][0] > 0.5) ups.push(Pt[i][0]);
  const T = (ups[ups.length - 1] - ups[0]) / (ups.length - 1);
  assert.ok(rel(1 / T, fr) < 0.05, `${(1 / T).toFixed(2)} swells/s`);
});
test('cassotto: the chamber softens the upper harmonics (the 12th to 24th fall ≥ 10 dB against the fundamental) and lowers the pitch slightly', () => {
  const a = hold(60, P(), 1.2), b = hold(60, P({ cassotto: true }), 1.2), f0 = keyFreq(60);
  const rat = (r, n) => level(r.L, n * f0, 24000, r.L.length) / level(r.L, f0, 24000, r.L.length);
  let hi = 0, hiC = 0;
  for (let n = 12; n <= 24; n++) { hi += rat(a, n) ** 2; hiC += rat(b, n) ** 2; }
  const dB = 10 * Math.log10(hiC / hi);
  assert.ok(dB < -10, `${dB.toFixed(1)} dB`);
  const fa = freqAt(a.L, f0, 24000, a.L.length), fb = freqAt(b.L, f0, 24000, b.L.length), c = cents(fb, fa);
  assert.ok(c < 0 && c > -5, `${c.toFixed(2)} ¢`);
  console.log(`        C4: harmonics 12–24 ${dB.toFixed(1)} dB, pitch ${c.toFixed(2)} ¢`);
  const cs = cassotto(P().cassF);
  assert.ok(rel(1 / (TAU * Math.sqrt(cs.M * cs.C)), P().cassF) < 1e-9);
});
test('the cassotto stays quiet in the bass whatever the sample rate: C2 on two ranks into a chamber tuned to 3 kHz peaks the same at 48 and 96 kHz (within 5 %), and under full scale', () => {
  const pk = [48000, 96000].map((fs) => hold(36, P({ cassotto: true, bourdon: true, pressure: 1000, cassF: 3000 }), 1, { fs }).L.reduce((m, x) => Math.max(m, Math.abs(x)), 0));
  assert.ok(pk[0] < 0.5 && rel(pk[0], pk[1]) < 0.05, pk.map((x) => x.toFixed(3)).join(' and '));
});

console.log('voices');
test('re-pressing a sounding key reopens the same pallet on the same reeds (no second voice); a quick tap still sounds; key up silences it (−40 dB) within 0.25 s', () => {
  const r = run(P(), [[0, 'on', 60, 0.7], [0.5, 'off', 60], [0.52, 'on', 60, 0.7], [1.0, 'off', 60]], 1.6);
  assert.equal(r.e.voices.length <= 1, true);
  const r2 = run(P(), [[0, 'on', 60, 0.7], [0.5, 'on', 60, 0.7]], 0.8);
  assert.equal(r2.e.voices.length, 1);
  const tap = run(P(), [[0, 'on', 60, 1], [0.06, 'off', 60]], 0.4);
  assert.ok(peakAbs(tap) > 0.005, `tap ${peakAbs(tap)}`);
  const full = rms(r.L, Math.round(0.85 * FS), Math.round(0.95 * FS)), after = rms(r.L, Math.round(1.25 * FS), Math.round(1.3 * FS));
  assert.ok(after < 0.01 * full, `${after} vs ${full}`);
  // the sound leaves by the pallet: 60 ms after the key comes up the note is gone, and its closing makes no thump
  const top = (a, b) => { let m = 0; for (let i = Math.round(a * FS); i < Math.round(b * FS); i++) m = Math.max(m, Math.abs(r.L[i])); return m; };
  assert.ok(rms(r.L, Math.round(1.06 * FS), Math.round(1.1 * FS)) < 0.01 * full, 'gone 60 ms after the key');
  assert.ok(top(1.0, 1.1) < 1.1 * top(0.9, 1.0), `closing: ${top(1.0, 1.1)}, the note ${top(0.9, 1.0)}`);
  const r3 = run(P(), [[0, 'on', 60, 0.7], [0.5, 'off', 60]], 3.5);
  assert.equal(r3.e.voices.length, 0, 'the voice retires');
});
test('voice stealing: past 16 keys the quietest released key fades out over 30 ms (no click), never one under 50 ms old', () => {
  const ev = [];
  for (let i = 0; i < 16; i++) ev.push([0.02 * i, 'on', 40 + 2 * i, 0.7], [0.4, 'off', 40 + 2 * i]);
  ev.push([0.45, 'on', 90, 0.7], [0.452, 'on', 91, 0.7]);
  let live = 0, youngStolen = false;
  const r = run(P(), ev, 0.8, { tap: (e, t) => { if (t > 0.46) { live = Math.max(live, e.voices.filter((v) => !v.fading).length); for (const v of e.voices) if (v.fading && (v.key === 90 || v.key === 91)) youngStolen = true; } } });
  assert.ok(live <= 16 && !youngStolen, `${live} live`);
  let jump = 0;
  for (let i = Math.round(0.45 * FS); i < Math.round(0.6 * FS); i++) jump = Math.max(jump, Math.abs(r.L[i] - r.L[i - 1]));
  assert.ok(jump < 0.2, `largest step ${jump}`);
});
test('a stop pushed in under a held key goes without a click: while it closes, the peak stays within 25 % of what the ranks made together', () => {
  for (const off of ['bourdon', 'piccolo', 'principal']) {
    const all = P({ bourdon: true, piccolo: true }), r = run(all, [[0, 'on', 60, 0.7], [0.8, 'params', { ...all, [off]: false }]], 1.2);
    const top = (a, b) => { let m = 0; for (let i = Math.round(a * FS); i < Math.round(b * FS); i++) m = Math.max(m, Math.abs(r.L[i])); return m; };
    assert.ok(top(0.8, 0.9) < 1.25 * top(0.6, 0.8), `${off}: ${top(0.8, 0.9).toFixed(3)} after ${top(0.6, 0.8).toFixed(3)}`);
  }
});
test('Quality: Medium and Low let fewer keys sound (8, 5), the quietest fading; a note keeps its pitch and level', () => {
  const play = (q, events, sec, tap) => {
    const e = new HarmoniumEngine(FS, 1, { track: true }); e.setQuality(q); e.setParams(P());
    const n = Math.round(sec * FS), L = new Float64Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
    for (let s = 0, j = 0; s < n; s += bl) {
      while (j < events.length && events[j][0] * FS <= s) { const [, k, v] = events[j++]; e.noteOn(k, v); }
      e.process(bL, bR, bl); L.set(bL.subarray(0, Math.min(bl, n - s)), s); tap?.(e);
    }
    return { L, e };
  };
  const level = {};
  for (const [q, cap] of [['high', 16], ['medium', 8], ['low', 5]]) {
    // twelve keys held down, one every 60 ms
    let live = 0;
    play(q, Array.from({ length: 12 }, (_, i) => [0.06 * i, 40 + 3 * i, 0.7]), 1, (e) => { live = Math.max(live, e.voices.filter((v) => !v.fading).length); });
    assert.ok(live === Math.min(cap, 12), `${q}: ${live} keys sounding`);
    for (const key of [57, 81]) { // a 1× reed and a 2× one
      const { L, e } = play(q, [[0, key, 0.7]], 0.8), f0 = keyFreq(key), f = freqAt(L, f0, Math.round(0.5 * FS), L.length);
      assert.ok(L.every(Number.isFinite) && Math.abs(cents(f, f0)) < 3 && Math.abs(cents(e.voices[0].reeds[1].freq(), f0)) < 3, `${q} ${key}: ${cents(f, f0).toFixed(2)} ¢`);
      level[q + key] = rms(L, Math.round(0.4 * FS), L.length);
      const d = 20 * Math.log10(level[q + key] / level['high' + key]);
      assert.ok(Math.abs(d) < 1.5, `${q} ${key}: ${d.toFixed(2)} dB from High`);
    }
  }
});

console.log('levels and stability');
test('level: at the default wind a single note peaks at 0.065–0.5 from C2 to C6 and above 0.04 up to C7, at 44.1 and 48 kHz; a ten-key chord stays under 1.5', () => {
  for (const fs of [44100, 48000]) for (let k = KEY_LO; k <= KEY_HI; k += 6) {
    const pk = peakAbs(hold(k, P(), 0.8, { fs }));
    if (k <= 84) assert.ok(pk > 0.065 && pk < 0.5, `${k} at ${fs}: ${pk.toFixed(3)}`);
    else assert.ok(pk > 0.04 && pk < 0.5, `${k} at ${fs}: ${pk.toFixed(3)}`);
  }
  const chord = run(P(), [48, 52, 55, 60, 64, 67, 71, 72, 76, 79].map((k) => [0, 'on', k, 0.7]), 1.5);
  assert.ok(peakAbs(chord) < 1.5, `chord ${peakAbs(chord)}`);
});
test('aliasing: a 2×-integrated C7 and a 1×-integrated G4 keep every inharmonic line 40 dB under the strongest harmonic', () => {
  for (const key of [67, 96]) {
    const r = hold(key, P(), 1.9), N = 65536, re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = r.L[24000 + i] * (0.5 - 0.5 * Math.cos((TAU * i) / N));
    fft(re, im, false);
    const f0 = r.e.voices[0].reeds[1].freq();
    let top = 0, worst = 0;
    for (let k = 1; k < N / 2; k++) top = Math.max(top, re[k] ** 2 + im[k] ** 2);
    for (let k = 1; k < N / 2; k++) {
      const f = (k * FS) / N; if (f > 20000 || f < 40) continue;
      const hn = f / f0, d = Math.abs(hn - Math.round(hn)) * f0;
      if (d > (8 * FS) / N) worst = Math.max(worst, re[k] ** 2 + im[k] ** 2);
    }
    assert.ok(10 * Math.log10(worst / top) < -40, `${key}: ${(10 * Math.log10(worst / top)).toFixed(1)} dB`);
  }
});
test('stability: seeded random combinations of extreme settings at 44.1 and 48 kHz, changed mid-note, with full aftertouch: no NaN, bounded, dying away after release', () => {
  const sliders = GROUPS.flatMap((g) => g.params).filter((q) => !['volume', 'room', 'venue', 'fullRange', 'pallet', ...TUNING_KEEP].includes(q.id));
  let seed = 4242, worst = { pk: 0 };
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  // the keyboard's tuning drawn apart, from its own sequence, so that the other parameters' combinations stay the ones they were
  let tseed = 777;
  const trnd = () => ((tseed = (tseed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  // the pallet's opening (a key held part way) drawn apart too, from a third sequence
  let aseed = 999;
  const arnd = () => ((aseed = (aseed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const PALLET = GROUPS.flatMap((g) => g.params).find((q) => q.id === 'pallet');
  const tune = (p) => { if (arnd() < 0.5) p.pallet = arnd() < 0.5 ? PALLET.min : PALLET.max; for (const q of TUNING_PARAMS) { if (trnd() < 0.5) continue; p[q.id] = q.options ? q.options[Math.floor(trnd() * q.options.length)][0] : trnd() < 0.5 ? q.min : q.max; } return p; };
  const pick = () => {
    const p = P();
    for (const q of sliders) {
      if (rnd() < 0.5) continue;
      p[q.id] = q.type === 'checkbox' ? rnd() < 0.5 : q.type === 'select' ? q.options[Math.floor(rnd() * q.options.length)][0] : rnd() < 0.5 ? q.min : q.max;
    }
    return tune(p);
  };
  for (const fs of [44100, 48000]) for (let c = 0; c < 6; c++) {
    const p1 = pick(), p2 = pick(), ev = [];
    [36, 50, 61, 79, 96].forEach((k, i) => ev.push([0.02 * i, 'on', k, rnd()], [1.0, 'off', k]));
    ev.push([0.4, 'params', p2], [0.6, 'press', 1]);
    const r = run(p1, ev, 2.6, { fs });
    let pk = 0;
    for (let i = 0; i < r.L.length; i++) { assert.ok(Number.isFinite(r.L[i] + r.R[i]), `${fs}: NaN with ${JSON.stringify(p1)} → ${JSON.stringify(p2)}`); pk = Math.max(pk, Math.abs(r.L[i]), Math.abs(r.R[i])); }
    if (pk > worst.pk) worst = { pk, p1, p2, fs };
    // after release every reed rings down at its own losses: a slow, high-Q bass reed may still be heard,
    // but the tail is falling and well below the note
    const note = rms(r.L, Math.round(0.8 * fs), fs), t1 = rms(r.L, Math.round(1.5 * fs), Math.round(1.6 * fs)), t2 = rms(r.L, r.L.length - Math.round(0.1 * fs), r.L.length);
    assert.ok(t2 < 1e-3 || (t2 < 0.1 * note && t2 < 0.8 * t1), `${fs}: still sounding (${t2.toFixed(4)} after ${t1.toFixed(4)}, note ${note.toFixed(4)}) with ${JSON.stringify(p2)}`);
  }
  assert.ok(worst.pk < 4, `${worst.fs}: peak ${worst.pk.toFixed(2)} with ${JSON.stringify(worst.p1)} → ${JSON.stringify(worst.p2)}`);
  console.log(`        loudest of 12: ${worst.pk.toFixed(2)}`);
});
test(`MPE: a key's own bend reaches the WebAssembly as far as the descriptor's ±${INSTRUMENT.mpe.bend} semitones: C4 bent so far sounds there (within 12 ¢: the throat and cell keep their tuning), a bend past it lands at it, a bend of 1 changes nothing`, () => {
  const max = INSTRUMENT.mpe.bend, bent = (st) => run(P(), [[0, 'msg', { type: 'noteBend', key: 60, value: 2 ** (st / 12) }], [0, 'on', 60, 0.7]], 1);
  const plain = hold(60, P(), 1);
    assert.deepEqual(bent(0).L, plain.L);
  for (const s of [1, -1]) {
    const r = bent(s * max), want = keyFreq(60) * 2 ** ((s * max) / 12), f = freqAt(r.L, want, 0.5 * FS, FS);
    assert.ok(Math.abs(cents(f, want)) < 12, `${s * max}: ${cents(f, want).toFixed(1)} ¢`);
    assert.deepEqual(bent(2 * s * max).L, r.L);
  }
});
test(`Slide: a key held part way opens its pallet only so far (the Pallet knob for every key, or a key's own slide down to ${INSTRUMENT.mpe.slide.max}): C4 held so is quieter and a little flat, a slide of 1 is the plain note, and a held key follows its slide`, () => {
  const lo = INSTRUMENT.mpe.slide.max;
  assert.equal(INSTRUMENT.mpe.slide.param, 'pallet');
  const slid = (v) => run(P(), [[0, 'msg', { type: 'slide', key: 60, value: v }], [0, 'on', 60, 0.7]], 1);
  const plain = hold(60, P(), 1), part = slid(lo), knob = hold(60, P({ pallet: lo }), 1);
  assert.deepEqual(slid(1).L, plain.L);
  assert.deepEqual(knob.L, part.L, 'the knob and the slide are the same opening');
  const a = rms(plain.L, 0.5 * FS, FS), b = rms(part.L, 0.5 * FS, FS), dB = 20 * Math.log10(b / a);
  assert.ok(dB < -4 && dB > -30, `${dB.toFixed(1)} dB`);
  const want = keyFreq(60), f = freqAt(part.L, want, 0.5 * FS, FS);
  assert.ok(cents(f, want) < 0 && cents(f, want) > -30, `${cents(f, want).toFixed(1)} ¢: starved, the reed sags a little flat`);
  const moved = run(P(), [[0, 'on', 60, 0.7], [0.3, 'msg', { type: 'slide', key: 60, value: lo }]], 1);
  assert.ok(rms(moved.L, 0.7 * FS, FS) < 0.8 * a, 'held, then slid');
});
test('presets use their own parameters, and each speaks without NaN', () => {
  for (const pr of PRESETS) {
    const r = run(P(pr.p), [[0, 'on', 55, 0.8], [0, 'on', 64, 0.8]], 1.2);
    let pk = 0;
    for (const v of r.L) { assert.ok(Number.isFinite(v), pr.name); pk = Math.max(pk, Math.abs(v)); }
    assert.ok(pk > 0.01, `${pr.name}: ${pk}`);
  }
});
test('CPU: ten held keys with the three-reed musette (30 reeds) at 48 kHz in under 30 % of real time', () => {
  const e = new HarmoniumEngine(FS);
  e.setParams(P({ musette: 'three' }));
  for (const k of [48, 52, 55, 60, 64, 67, 71, 72, 76, 79]) e.noteOn(k, 0.8);
  const L = new Float32Array(128), R = new Float32Array(128);
  for (let s = 0; s < 0.5 * FS; s += 128) e.process(L, R, 128);
  const sec = 4, t0 = performance.now();
  for (let s = 0; s < sec * FS; s += 128) e.process(L, R, 128);
  const load = (performance.now() - t0) / (sec * 1000);
  assert.ok(load < 0.3, `${(100 * load).toFixed(1)} % of real time`);
  console.log(`        (${(100 * load).toFixed(1)} % of real time for 30 reeds)`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
