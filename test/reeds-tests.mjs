// Reed piano checks. Run: node test/reeds-tests.mjs
//
// The physics against independent results (beam theory, the exact
// tip-mass frequency equation, Laplace's equation, circuit theory, energy
// conservation), then the
// engine against the model, then each advertised effect, then level,
// stability, clicks and CPU. The model and the engine are the C++
// (native/instruments/reeds), built as WebAssembly: the model's functions
// through reeds-wasm.js, the engine through loadEngine.

import assert from 'node:assert/strict';
import { capAt, STEEL, REED, PICKUP, STOP, KEY_LO, KEY_HI, KEY_MIN, KEY_MAX, SLOT_GEOM } from '../reeds/src/reeds-data.js';
import { makeSlot, placeReed, solve, reedCharge, slotProfile, EPS0 } from '../reeds/src/slot-field.js';
import { SLOT_GAPS, SLOT_Y } from '../reeds/src/slot-table.js';
import { INSTRUMENT } from '../reeds/src/reeds-instrument.js';
import { wasmModel } from '../reeds/src/reeds-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq } from '../shared/dsp.js';
import { DEFAULTS, GROUPS, PRESETS } from '../reeds/src/reeds-params.js';
import { renderEngine } from '../tools/audio-util.mjs';
import { readFileSync } from 'node:fs';
import { nativeTable, headerFile } from '../tools/reeds-native-table.mjs';

const ReedEngine = await loadEngine(INSTRUMENT);
const { keyModel: modelAt, capCurve, pickupNode, electrostaticShift, traceStrike, losslessStrike, reedFEM } = await wasmModel();
const keyModel = (m, P, fs = FS) => modelAt(m, P, fs);

// The exact frequency equation of a uniform cantilever with a tip mass M and rotary inertia J
// (Euler–Bernoulli; μ = M/(ρAL), j = J/(ρAL³)):
//   1 + cos λ cosh λ + μλ (cos λ sinh λ − sin λ cosh λ) − jλ³ (cosh λ sin λ + sinh λ cos λ)
//     + μjλ⁴ (1 − cos λ cosh λ) = 0,
// ω = λ² √(EI/ρA) / L². Its first n roots λ, by bisection on a scan: an independent check on the
// C++'s finite elements.
function tipMassRoots(mu, j, n = 4) {
  const F = (x) => (1 + Math.cos(x) * Math.cosh(x) + mu * x * (Math.cos(x) * Math.sinh(x) - Math.sin(x) * Math.cosh(x))
    - j * x ** 3 * (Math.cosh(x) * Math.sin(x) + Math.sinh(x) * Math.cos(x)) + mu * j * x ** 4 * (1 - Math.cos(x) * Math.cosh(x))) / Math.cosh(x); // ÷ cosh keeps the scan well scaled
  const roots = [];
  for (let x = 0.05; roots.length < n && x < 60; x += 0.001) {
    if (F(x) * F(x + 0.001) <= 0) {
      let a = x, c = x + 0.001;
      for (let i = 0; i < 60; i++) { const m = 0.5 * (a + c); if (F(a) * F(m) <= 0) c = m; else a = m; }
      roots.push(0.5 * (a + c));
    }
  }
  return roots;
}

const FS = 48000, TAU = 2 * Math.PI;
let failures = 0;
const t00 = performance.now();
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const note = (s) => console.log(`        ${s}`);
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const DRY = { output: 'direct', drive: 0, tremDepth: 0 };
const cents = (a, b) => 1200 * Math.log2(a / b);
const dB = (a, b) => 20 * Math.log10(a / b);

// Render one note through the engine, 128-sample blocks like the AudioWorklet.
function render(key, params, vel, sec, { off = Infinity, sustain = false, fs = FS } = {}) {
  const e = new ReedEngine(fs);
  e.setParams(params); e.setSustain(sustain);
  e.noteOn(key, vel);
  const n = Math.round(sec * fs), L = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  for (let s = 0; s < n; s += bl) {
    if (s <= off * fs && s + bl > off * fs) e.noteOff(key);
    e.process(bL, bR, bl); L.set(bL.subarray(0, Math.min(bl, n - s)), s);
  }
  return { L, e };
}
// Complex amplitude of frequency f in x[a, a + W) (Hann window).
function dft(x, f, a, W) {
  const w = (TAU * f) / FS; let re = 0, im = 0;
  for (let i = 0; i < W; i++) { const h = 0.5 - 0.5 * Math.cos((TAU * i) / W), v = h * x[a + i]; re += v * Math.cos(w * (a + i)); im -= v * Math.sin(w * (a + i)); }
  return { re, im, abs: Math.hypot(re, im), arg: Math.atan2(im, re) };
}
const amp = (x, f, a, W) => dft(x, f, a, W).abs;
// Frequency near f from the phase advance between two windows D samples apart.
function freqNear(x, f, a, W, D) {
  const p = dft(x, f, a, W), q = dft(x, f, a + D, W);
  let d = q.arg - p.arg; d -= TAU * Math.round(d / TAU);
  return f + (d * FS) / (TAU * D);
}
const peakOf = (x) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return p; };

console.log('reed mechanics');
test('FEM reed, no solder: f₁ = (1.8751²/2π)·√(EI/ρA)/L² and overtones at 6.267, 17.55, 34.39 × f₁', () => {
  // a rectangular tongue h × b: √(EI/ρA) = h √(E/12ρ), whatever its width
  const r = keyModel(60, P({ solder: 0 })).reed, L = r.L, c = REED.h * Math.sqrt(STEEL.E / (12 * STEEL.rho));
  const f1 = ((1.875104 ** 2) / TAU) * c / L ** 2;
  assert.ok(r.M === 0 && Math.abs(r.omega[0] / TAU / f1 - 1) < 1e-5, `f₁ ${r.omega[0] / TAU} vs ${f1}`);
  [6.2669, 17.5475, 34.3861].forEach((x, i) => assert.ok(Math.abs(r.omega[i + 1] / r.omega[0] / x - 1) < 1e-3, `mode ${i + 2}`));
  // f₁ depends on the thickness h, not on the width: the C++'s finite elements for a tongue twice as wide
  const narrow = reedFEM({ L, h: REED.h, b: REED.b, nModes: 1 }), wide = reedFEM({ L, h: REED.h, b: 2 * REED.b, nModes: 1 });
  assert.ok(Math.abs(narrow.omega[0] / r.omega[0] - 1) < 1e-9 && Math.abs(wide.omega[0] / narrow.omega[0] - 1) < 1e-9, `${wide.omega[0]} vs ${narrow.omega[0]}`);
  // mode 1 carries 61.3 % of the tongue's mass (modal effective mass, Γ₁²/m)
  assert.ok(Math.abs(r.Gamma[0] ** 2 / r.m - 0.6131) < 2e-3, `${r.Gamma[0] ** 2 / r.m}`);
});
test('FEM reed with a solder blob solves the exact frequency equation of a cantilever with a tip mass and rotary inertia', () => {
  for (const [m, solder] of [[33, 1], [45, 0.05], [45, 5], [57, 1], [96, 1]]) {
    const r = keyModel(m, P({ solder })).reed, mu = r.M / r.m, j = r.J / (r.m * r.L ** 2), c = Math.sqrt(r.EI / r.mu);
    tipMassRoots(mu, j, 3).forEach((l, i) => {
      const x = r.omega[i] / ((l * l * c) / (r.L * r.L));
      assert.ok(Math.abs(x - 1) < 2e-4, `key ${m}, μ=${mu.toFixed(3)} mode ${i + 1}: ${x}`);
    });
  }
  const r2 = tipMassRoots(2, 0, 2);
  note(`solder 2× the tongue's mass: λ₁ = ${r2[0].toFixed(4)}, mode 2 at ${((r2[1] / r2[0]) ** 2).toFixed(2)} × f₁ (bare reed: 6.27)`);
});
test('every key is cut to length so that its first mode is the note (model, < 0.01 ¢)', () => {
  let worst = 0, Lmin = 1, Lmax = 0;
  for (let m = KEY_LO; m <= KEY_HI; m++) {
    const r = keyModel(m, P({ solder: 1 })).reed;
    worst = Math.max(worst, Math.abs(cents(r.omega[0] / TAU, keyFreq(m))));
    Lmin = Math.min(Lmin, r.L); Lmax = Math.max(Lmax, r.L);
  }
  assert.ok(worst < 0.01, `${worst} ¢`);
  note(`free lengths ${(Lmax * 1000).toFixed(1)} mm (A1) … ${(Lmin * 1000).toFixed(1)} mm (C7)`);
});
test('solder knob: the reed is re-cut, so the pitch stays; overtones move up and sustain shortens with a heavier blob', () => {
  const m = 57, light = keyModel(m, P({ solder: 0.2 })), def = keyModel(m, P()), heavy = keyModel(m, P({ solder: 3 }));
  for (const k of [light, def, heavy]) assert.ok(Math.abs(cents(k.modes[0].f, keyFreq(m))) < 0.01);
  assert.ok(light.modes[1].ratio < def.modes[1].ratio && def.modes[1].ratio < heavy.modes[1].ratio);
  const t60 = (k) => 6.91 / k.modes[0].sigma;
  assert.ok(t60(light) > t60(def) && t60(def) > t60(heavy));
  assert.ok(light.info.L > def.info.L && def.info.L > heavy.info.L);
  note(`A3 mode 2: ${light.modes[1].ratio.toFixed(2)} → ${def.modes[1].ratio.toFixed(2)} → ${heavy.modes[1].ratio.toFixed(2)} × f₁; T60 ${t60(light).toFixed(1)} → ${t60(def).toFixed(1)} → ${t60(heavy).toFixed(1)} s`);
});
test('hammer: a lossless strike conserves energy (reed + rebounding hammer = hammer before)', () => {
  // the C++ voice with no damping, a felt with no hysteresis and the field's pull off: no other forces
  const t = losslessStrike(57, P({ hardness: 1 }), 0.7, FS, 0.02), k = 1 / t.fs2;
  let Er = 0;
  for (let i = 0; i < t.N; i++) { // energy of each mode from two successive samples (unit modal mass)
    const c = Math.cos(t.om[i] * k), a = t.q[i], b = t.q1[i], A2 = (a * a - 2 * c * a * b + b * b) / Math.sin(t.om[i] * k) ** 2;
    Er += 0.5 * t.om[i] ** 2 * A2;
  }
  const E0 = 0.5 * t.mass * t.v0 * t.v0, Eh = 0.5 * t.mass * t.vh * t.vh;
  assert.ok(t.contactSamples > 0 && t.vh < 0, `contact ${t.contactSamples} samples, hammer leaves at ${t.vh} m/s`);
  assert.ok(Math.abs((Er + Eh) / E0 - 1) < 1e-3, `reed ${Er.toExponential(3)} + hammer ${Eh.toExponential(3)} vs ${E0.toExponential(3)} J`);
  note(`A3 at ${t.v0.toFixed(1)} m/s: ${(100 * Er / E0).toFixed(0)} % of the hammer's energy goes into the reed, contact ${(t.contactSamples / t.fs2 * 1000).toFixed(2)} ms`);
});

console.log('pickup electrostatics');
test('slot solver: exact for the uniform field between full-height plates (C′ = 2ε₀·2H/g)', () => {
  const mm = 1e-3, S = makeSlot({ h: 2 * mm, b: 2.4 * mm, t: 2 * mm, g: 0.3 * mm, tooth: 2 * mm, H: 1 * mm, frame: 'neumann' }, 0.05 * mm);
  placeReed(S, 0); solve(S, 1e-12);
  assert.ok(Math.abs(reedCharge(S) / EPS0 / (2 * 2 / 0.3) - 1) < 1e-6);
});
test('Laplace table: matches a fresh solve between tabulated gaps; C(y) even, largest level with the comb', () => {
  const g = 0.25, ys = [0, 0.5e-3, 1e-3, 2e-3];
  const fresh = slotProfile({ ...SLOT_GEOM, g: g * 1e-3 }, ys, 0.05e-3, 1e-7).map((c) => c * PICKUP.ell);
  const T = capCurve(g);
  ys.forEach((y, i) => assert.ok(Math.abs(capAt(T, y).C / fresh[i] - 1) < 0.03, `y=${y * 1e3} mm: ${capAt(T, y).C} vs ${fresh[i]}`));
  for (const y of [0.3e-3, 1.1e-3, 2.5e-3]) assert.ok(Math.abs(capAt(T, y).C / capAt(T, -y).C - 1) < 1e-6);
  for (let y = 0.05e-3; y < 4e-3; y += 0.05e-3) assert.ok(capAt(T, y).dC < 0, `C falls as the reed leaves the comb (y=${y})`);
  note(`gap ${g} mm: C(0) = ${(capAt(T, 0).C * 1e12).toFixed(3)} pF, C(1 mm) = ${(capAt(T, 1e-3).C * 1e12).toFixed(3)} pF (ℓ = ${PICKUP.ell * 1e3} mm)`);
});
test('the table covers the reed\'s whole travel: out to the frame, where the tip stops', () => {
  const top = SLOT_Y.min + (SLOT_Y.n - 1) * SLOT_Y.step; // the cubic needs one row beyond the last point it uses
  assert.ok(Math.abs(SLOT_Y.min + top) < 1e-12 && top - SLOT_Y.step >= STOP.y - 1e-9, `table ±${(top * 1e3).toFixed(2)} mm, stop at ±${(STOP.y * 1e3).toFixed(2)} mm`);
  assert.ok(Math.abs(STOP.y - (SLOT_GEOM.H - SLOT_GEOM.h / 2)) < 1e-12);
  // the most extreme reeds and strikes meet the frame and bounce off it
  let worst = 0, hits = 0;
  for (const o of [{ solder: 0.05, strike: 0.9 }, { solder: 0.05, strike: 0.9, offset: 2 }, { solder: 0.05, strike: 0.9, offset: -2, hardness: 10 }]) {
    for (const m of [KEY_LO, 45]) {
      const p = P(o), t = traceStrike(m, p, 1, FS, 0.15);
      for (const y of t.y) worst = Math.max(worst, Math.abs(p.offset * 1e-3 + y));
    }
    const { e } = render(KEY_LO, P(o), 1, 0.15); hits += e.voices[0].hits;
  }
  assert.ok(worst < STOP.y + 0.05e-3 && hits > 0, `tip reaches ${(worst * 1e3).toFixed(3)} mm (frame contact at ${(STOP.y * 1e3).toFixed(2)} mm), ${hits} samples in contact`);
  // as voiced, even a forte A1 stays well clear of it
  const t = traceStrike(KEY_LO, P(), 1, FS, 0.15);
  let far = 0; for (const y of t.y) far = Math.max(far, Math.abs(DEFAULTS.offset * 1e-3 + y));
  assert.ok(far < 0.7 * STOP.y, `A1 ff swings to ${(far * 1e3).toFixed(2)} mm`);
  note(`frame contact at ±${(STOP.y * 1e3).toFixed(2)} mm; extreme reeds reach ${(worst * 1e3).toFixed(2)} mm; A1 ff as voiced ${(far * 1e3).toFixed(2)} mm`);
});
test('the C++ port plays from the same table (native/instruments/reeds/slot-table.h is fresh: node tools/reeds-native-table.mjs)', () => {
  assert.equal(readFileSync(headerFile, 'utf8'), nativeTable());
});
test('narrow gaps approach the parallel-plate value 2ε₀ h/g; wide gaps are all fringe', () => {
  const r = SLOT_GAPS.map((g) => capAt(capCurve(g), 0).C / (EPS0 * PICKUP.ell) / ((2 * REED.h) / (g * 1e-3))); // C′/(2ε₀h/g)
  for (let i = 1; i < r.length; i++) assert.ok(r[i] > r[i - 1], 'fringe share grows with the gap');
  assert.ok(r[0] < 1.8 && r[0] > 1, `${r[0]}`);
  note(`C′(0) / (2ε₀h/g): ${SLOT_GAPS.map((g, i) => `${g} mm ${r[i].toFixed(2)}`).join(', ')}`);
  // in the engine: a narrower gap is louder, but the shape of C(y), so the bark, barely changes
  const m = 57, f = keyFreq(m), a = Math.round(0.1 * FS), W = Math.round(0.3 * FS);
  const at = (gap) => { const { L } = render(m, P({ ...DRY, gap }), 0.7, 0.45); return { pk: peakOf(L), h2: dB(amp(L, 2 * f, a, W), amp(L, f, a, W)) }; };
  const narrow = at(0.15), wide = at(0.6);
  assert.ok(narrow.pk > 2 * wide.pk && Math.abs(narrow.h2 - wide.h2) < 3, `peaks ${narrow.pk} vs ${wide.pk}, H2 ${narrow.h2} vs ${wide.h2}`);
});
test('comb node: v = −V δC/C₀ above the corner (constant charge), −V R dC/dt below it (constant voltage)', () => {
  // drive the engine's node update with a sinusoidal δC and compare with the exact high-pass
  for (const [rb, f] of [[22, 440], [22, 20], [0.5, 220], [5, 55]]) {
    const e = new ReedEngine(FS); e.setParams(P({ rbias: rb }));
    const k = 1 / e.fs2, n = Math.round(0.5 * e.fs2), dC0 = 1e-14;
    let u = 0, xp = 0, a = 0;
    for (let s = 0; s < n; s++) {
      const x = dC0 * Math.sin(TAU * f * s * k);
      u = e.nodeA * u + e.nodeB * (x - xp); xp = x;
      if (s > n / 2) a = Math.max(a, Math.abs(u));
    }
    const { tau } = pickupNode(P({ rbias: rb })), wt = TAU * f * tau, H = wt / Math.hypot(1, wt);
    const want = (DEFAULTS.bias * dC0 / PICKUP.C0) * H;
    assert.ok(Math.abs(a / want - 1) < 0.01, `R ${rb} MΩ, ${f} Hz: ${a} vs ${want}`);
  }
});
test('comb node: its corner is the 200A schematic\'s, 1/2πRC with 1 MΩ ∥ 470 kΩ and 220 + 100 pF, plus some 240 pF of comb', () => {
  const R = 1 / (1 / 1e6 + 1 / 470e3), corner = (comb) => 1 / (TAU * R * (220e-12 + 100e-12 + comb)), { fc } = pickupNode(P());
  assert.ok(Math.abs(fc / corner(240e-12) - 1) < 0.02, `${fc} Hz vs ${corner(240e-12)} Hz`);
  note(`corner ${fc.toFixed(0)} Hz; a comb of 100 to 400 pF would make it ${corner(400e-12).toFixed(0)} to ${corner(100e-12).toFixed(0)} Hz`);
});

console.log('engine');
test('every key is within ±3 ¢ of 12-TET A440 in the engine output', () => {
  let worst = 0, wk = 0;
  for (let m = KEY_LO; m <= KEY_HI; m++) {
    const f = keyFreq(m), { L } = render(m, P(DRY), 0.5, 0.75);
    const fm = freqNear(L, f, Math.round(0.08 * FS), Math.round(0.3 * FS), Math.round(0.3 * FS));
    const c = Math.abs(cents(fm, f));
    if (c > worst) { worst = c; wk = m; }
  }
  assert.ok(worst < 3, `key ${wk}: ${worst.toFixed(3)} ¢`);
  note(`worst key ${wk}: ${worst.toFixed(3)} ¢`);
});
test('the keyboard’s tuning: at A = 415 Hz a reed is cut to 415/440 of its 12-TET pitch; in ¼-comma meantone E4 −3.42 ¢, C4 +10.26 ¢ (model and output)', () => {
  // ¼-comma meantone on C, A kept: E a fifth's narrowing (q − 700) from 12-TET, C 2100 − 3q
  const q = 1200 * Math.log2(3 / 2) - 300 * Math.log2(81 / 80);
  for (const [o, m, want] of [[{ pitch: 415 }, 64, cents(415, 440)], [{ pitch: 415 }, 60, cents(415, 440)], [{ temperament: 'meantone' }, 64, q - 700], [{ temperament: 'meantone' }, 60, 2100 - 3 * q]]) {
    const f = keyFreq(m) * 2 ** (want / 1200), k = keyModel(m, P(o), 2 * FS);
    assert.ok(Math.abs(cents(k.reed.omega[0] / TAU, f)) < 0.01, `${JSON.stringify(o)} ${m}: cut to ${k.reed.omega[0] / TAU} Hz`);
    assert.ok(k.packed[0] !== keyModel(m, P(), 2 * FS).packed[0], 'a new version of the reed');
    const { L } = render(m, P({ ...DRY, ...o }), 0.5, 0.75);
    const c = cents(freqNear(L, f, Math.round(0.08 * FS), Math.round(0.3 * FS), Math.round(0.3 * FS)), f);
    assert.ok(Math.abs(c) < 3, `${JSON.stringify(o)} ${m}: ${c.toFixed(3)} ¢`);
  }
});
test('past A1–C7 (Full range): the solder graded on (halving about every octave), every reed cut to its pitch, A0 and C8 on pitch in the output and finite at the solder knob\'s ends', () => {
  for (let m = KEY_MIN; m <= KEY_MAX; m++) {
    if (m >= KEY_LO && m <= KEY_HI) continue;
    const r = keyModel(m, P()).reed, want = 1.6 * 0.025 ** ((m - KEY_LO) / (KEY_HI - KEY_LO));
    assert.ok(Math.abs(cents(r.omega[0] / TAU, keyFreq(m))) < 0.01 && Math.abs(r.ratio / want - 1) < 1e-9, `${m}: ${cents(r.omega[0] / TAU, keyFreq(m))} ¢, solder ${r.ratio}`);
  }
  for (const m of [KEY_MIN, KEY_MAX]) {
    const f = keyFreq(m), { L } = render(m, P(DRY), 0.5, 0.75);
    const c = cents(freqNear(L, f, Math.round(0.08 * FS), Math.round(0.3 * FS), Math.round(0.3 * FS)), f);
    assert.ok(Math.abs(c) < 3, `key ${m}: ${c.toFixed(2)} ¢`);
    for (const solder of [0.05, 5]) {
      const { L: x } = render(m, P({ solder }), 1, 0.25), pk = peakOf(x);
      assert.ok(x.every(Number.isFinite) && pk > 0.01 && pk < 1, `key ${m}, solder × ${solder}: peak ${pk}`);
    }
  }
  const a0 = keyModel(KEY_MIN, P()).reed, c8 = keyModel(KEY_MAX, P()).reed;
  note(`A0 ${(a0.L * 1000).toFixed(1)} mm, solder ${a0.ratio.toFixed(2)}× the tongue · C8 ${(c8.L * 1000).toFixed(1)} mm, ${c8.ratio.toFixed(3)}×`);
});
test('overtones sit at the FEM modes (A2: mode 2 and 3 present at their frequencies, not at harmonics)', () => {
  const m = 45, k = keyModel(m, P()), { L } = render(m, P(DRY), 0.25, 0.4);
  for (const md of k.modes.slice(1, 3)) {
    const a = Math.round(0.004 * FS), W = Math.round(0.08 * FS);
    const on = amp(L, md.f, a, W), off = amp(L, md.f * 1.025, a, W);
    assert.ok(on > 8 * off, `mode ${md.n + 1} at ${md.f.toFixed(0)} Hz: ${on} vs ${off}`);
  }
});
test('the fundamental decays at the model\'s rate (soft note, linear pickup)', () => {
  for (const m of [45, 69]) {
    const k = keyModel(m, P()), f = keyFreq(m), sig = k.modes[0].sigma, { L } = render(m, P(DRY), 0.1, 1.6);
    const W = Math.round(0.2 * FS), a = Math.round(0.3 * FS), b = Math.round(1.3 * FS);
    const meas = dB(amp(L, f, b, W), amp(L, f, a, W)), want = (-20 * sig * (b - a)) / FS / Math.LN10;
    assert.ok(Math.abs(meas - want) < 0.6, `${m}: ${meas.toFixed(2)} dB vs ${want.toFixed(2)} dB over 1 s`);
  }
});
test('the field pulls the reed: the pitch shift between 10 V and 600 V matches ½k_E/k with k_E = −½V²C″', () => {
  const m = 33, o = { ...DRY, offset: 0.15 }, f = keyFreq(m); // near the top of C(y), where C″ is largest
  const fq = (bias) => { const { L } = render(m, P({ ...o, bias }), 0.05, 1.4); return freqNear(L, f, Math.round(0.2 * FS), Math.round(0.4 * FS), Math.round(0.7 * FS)); };
  const meas = cents(fq(600), fq(10)), k = keyModel(m, P(o));
  const want = electrostaticShift(k, P({ ...o, bias: 600 })).cents - electrostaticShift(k, P({ ...o, bias: 10 })).cents;
  assert.ok(Math.abs(meas - want) < 0.15 * Math.abs(want) + 0.002, `${meas.toFixed(4)} ¢ vs ${want.toFixed(4)} ¢`);
  note(`A1, reed 0.15 mm above the comb's mid-plane: ${meas.toFixed(3)} ¢ measured, ${want.toFixed(3)} ¢ predicted; at 150 V: ${electrostaticShift(k, P(o)).cents.toFixed(4)} ¢`);
});

console.log('effects');
test('bark: harder strikes swing further over C(y), raising the 2nd harmonic', () => {
  const m = 57, f = keyFreq(m);
  const h2 = (vel) => { const { L } = render(m, P(DRY), vel, 0.6); const a = Math.round(0.1 * FS), W = Math.round(0.4 * FS); return dB(amp(L, 2 * f, a, W), amp(L, f, a, W)); };
  const soft = h2(0.1), hard = h2(1);
  assert.ok(hard > soft + 15, `soft ${soft.toFixed(1)} dB, hard ${hard.toFixed(1)} dB`);
  note(`A3 2nd harmonic re fundamental: pp ${soft.toFixed(1)} dB → ff ${hard.toFixed(1)} dB`);
});
test('a loud D2 against a recorded 200A (Wooley 2013, fig. 8): its fundamental rises while harmonics 2–5, louder at first, fall past it', () => {
  // the figure's curves read at 0, 1, 2, 3 and 4 s: h2–h5 in dB re the fundamental, and the fundamental re its start
  const rec = [[8, 9, 5, 7], [3, 4, -8, 1], [-4, 0, -28, -9], [-14, -6, -37, -22], [-18, -13, -25, -30]], rise = [0, 3.8, 5.4, 5.6, 3.8];
  const m = 38, f = keyFreq(m), W = Math.round(0.15 * FS), { L } = render(m, P(DRY), 0.85, 4.3); // 3.4 m/s
  const h = rec.map((_, t) => [1, 2, 3, 4, 5].map((k) => amp(L, k * f, Math.round(Math.max(0.02, t - 0.05) * FS), W)));
  let s = 0, r = 0;
  rec.forEach((row, t) => {
    row.forEach((want, i) => { s += (Math.max(-30, dB(h[t][i + 1], h[t][0])) - Math.max(-30, want)) ** 2; });
    r = Math.max(r, Math.abs(dB(h[t][0], h[0][0]) - rise[t]));
  });
  const rms = Math.sqrt(s / 20);
  assert.ok(rms < 10, `harmonics ${rms.toFixed(1)} dB rms from the recording's`);
  assert.ok(r < 5 && dB(h[2][0], h[0][0]) > 3, `the fundamental within ${r.toFixed(1)} dB of the recording's`);
  note(`h2–h5 ${rms.toFixed(1)} dB rms from the recording's over 4 s; fundamental ${h.map((v) => dB(v[0], h[0][0]).toFixed(1)).join(', ')} dB at 0–4 s (recorded ${rise.join(', ')})`);
});
test('a reed centred in the slot: C(y) is even, so the fundamental cancels and the octave remains', () => {
  const m = 57, f = keyFreq(m), { L } = render(m, P({ ...DRY, offset: 0 }), 0.6, 0.6), a = Math.round(0.1 * FS), W = Math.round(0.4 * FS);
  const r = dB(amp(L, 2 * f, a, W), amp(L, f, a, W));
  assert.ok(r > 25, `octave/fundamental ${r.toFixed(1)} dB`);
});
test('constant voltage (small feed resistor) differentiates: bass fundamental falls by the predicted |H|', () => {
  const m = 33, f = keyFreq(m), a = Math.round(0.1 * FS), W = Math.round(0.3 * FS);
  const lev = (rb) => amp(render(m, P({ ...DRY, rbias: rb }), 0.1, 0.45).L, f, a, W);
  const H = (rb) => { const wt = TAU * f * pickupNode(P({ rbias: rb })).tau; return wt / Math.hypot(1, wt); };
  const meas = dB(lev(0.5), lev(22)), want = dB(H(0.5), H(22));
  assert.ok(Math.abs(meas - want) < 0.5, `${meas.toFixed(2)} vs ${want.toFixed(2)} dB`);
  note(`A1 fundamental, 0.5 MΩ vs 22 MΩ feed: ${meas.toFixed(1)} dB (theory ${want.toFixed(1)} dB)`);
});
test('striking on mode 2\'s node leaves mode 2 out', () => {
  const m = 45, k = keyModel(m, P()), L = k.info.L;
  let xn = 0; // node of mode 2: where its shape crosses zero
  for (let x = 0.2 * L; x < L; x += L / 2000) if (k.reed.shape(1, x) * k.reed.shape(1, x + L / 2000) <= 0) { xn = x; break; }
  const a2 = (strike) => { const t = traceStrike(m, P({ strike }), 0.5, FS, 0.05); return t.amps[1] / t.amps[0]; };
  const on = a2(xn / L), off = a2(DEFAULTS.strike);
  assert.ok(on < 0.03 * off, `${on} vs ${off}`);
  note(`A2 mode 2 node at ${(100 * xn / L).toFixed(1)} % of the length; mode 2 at the slot ${dB(on, off).toFixed(0)} dB re default strike`);
});
// A steady tone on the comb node, in a reed's place: δC = a·sin(2πft), and the output's peak in each block.
function tone(params, f, a, sec) {
  const e = new ReedEngine(FS); e.setParams(params);
  let ph = 0;
  e.voices.push({ key: -1, dead: false, render(buf, n) { for (let s = 0; s < n; s++) { buf[s] += a * Math.sin(ph); ph += (TAU * f) / e.fs2; } } });
  const bl = 128, n = Math.round((sec * FS) / bl), x = new Float32Array(n * bl), L = new Float32Array(bl), R = new Float32Array(bl), env = [];
  for (let i = 0; i < n; i++) { e.process(L, R, bl); x.set(L, i * bl); env.push(peakOf(L)); }
  return { x, env, bl };
}
test('tremolo: light on the photocell shunts the preamp\'s feedback, so the level goes up, fast, and sinks back slowly', () => {
  // the 200A's gain is a feedback amplifier's, 1 + R10/R_node (R10 = 56 kΩ; the photocell across the node): any shunt raises it
  const flat = tone(P(DRY), 1500, 2e-14, 0.3), still = flat.env[flat.env.length - 1];
  // at 2 a second the LED is lit in the first half of each cycle: louder there than without tremolo, softer in the dark
  const slow = tone(P({ ...DRY, tremDepth: 1, tremRate: 2 }), 1500, 2e-14, 2), at = (t) => slow.env[Math.round((t * FS) / slow.bl)] / still;
  assert.ok(at(1.125) > 1.3 && at(1.48) < 0.6, `lit ${at(1.125).toFixed(2)}, dark ${at(1.48).toFixed(2)} times the level without tremolo`);
  const read = [];
  for (const depth of [0.5, 1]) {
    const { env } = tone(P({ ...DRY, tremDepth: depth, tremRate: 5.6 }), 1500, 2e-14, 2.04), tail = env.slice(Math.round(env.length / 2));
    const hi = Math.max(...tail), lo = Math.min(...tail), rms = Math.sqrt(tail.reduce((q, v) => q + v * v, 0) / tail.length);
    let fall = 0, rise = 0; // durations of the falling and the rising part of a cycle
    for (let i = 1; i < tail.length; i++) { if (tail[i] < tail[i - 1]) fall++; else rise++; }
    assert.ok(rise < 0.6 * fall, `depth ${depth}: rising ${rise} blocks, falling ${fall}`);
    assert.ok(dB(hi, lo) > (depth === 1 ? 9 : 6) && Math.abs(dB(rms, still)) < 0.8, `depth ${depth}: swing ${dB(hi, lo)} dB, mean level ${dB(rms, still)} dB`);
    read.push(`depth ${depth}: ${dB(hi, lo).toFixed(1)} dB, up in ${((100 * rise) / (fall + rise)).toFixed(0)} % of each cycle, mean level ${dB(rms, still).toFixed(1)} dB`);
  }
  note(read.join('; '));
});
test('amplifier: far past its rails a sine comes out a square wave, clipped alike on both sides (h3 a third of h1, h5 a fifth, no h2)', () => {
  const f = 400, { x } = tone(P({ ...DRY, drive: 1, bias: 600, gap: 0.1 }), f, 4e-12, 0.6), a = Math.round(0.2 * FS), W = Math.round(0.3 * FS);
  const h = [1, 2, 3, 5].map((k) => amp(x, k * f, a, W));
  assert.ok(Math.abs(dB(h[2], h[0]) - dB(1, 3)) < 0.5 && Math.abs(dB(h[3], h[0]) - dB(1, 5)) < 0.7 && dB(h[1], h[0]) < -50, h.map((v) => dB(v, h[0]).toFixed(1)).join(', '));
});
test('speakers: the A1 fundamental drops out, the cone break-up near 2.6 kHz is boosted', () => {
  const m = 33, f = keyFreq(m), a = Math.round(0.1 * FS), W = Math.round(0.4 * FS);
  const d = render(m, P({ output: 'direct', drive: 0 }), 0.7, 0.6).L, s = render(m, P({ output: 'speaker', drive: 0 }), 0.7, 0.6).L;
  const g = (fx) => dB(amp(s, fx, a, W), amp(d, fx, a, W));
  const h48 = 48 * f; // 2.64 kHz harmonic
  assert.ok(g(f) - g(18 * f) < -15, `fundamental ${g(f).toFixed(1)} dB vs 990 Hz ${g(18 * f).toFixed(1)} dB`);
  assert.ok(g(h48) - g(18 * f) > 3, `2.6 kHz ${g(h48).toFixed(1)} dB vs 990 Hz ${g(18 * f).toFixed(1)} dB`);
});
test('a key struck again after a reed knob moved does not double: the old reed fades out', () => {
  // the page sends a new model (a new version) after solder, strike or hardness change
  const d0 = keyModel(57, P(), 2 * FS).packed, d1 = keyModel(57, P({ hardness: 1.02 }), 2 * FS).packed; // version first
  for (const sus of [true, false]) {
    const e = new ReedEngine(FS); e.setParams(P());
    const ev = [[0, 'sus', sus], [0, 'on', 57, 0.7, d0], [0.5, 'params', P({ hardness: 1.02 })], [0.5, 'on', 57, 0.7, d1]];
    renderEngine(e, 0.8, ev, FS);
    const left = e.voices.filter((v) => v.key === 57);
    assert.equal(left.length, 1, `${sus ? 'pedal' : 'no pedal'}: ${left.length} voices for the key`);
    assert.ok(d0[0] !== d1[0] && left[0].version === d1[0], 'the new reed plays');
  }
});
test('dampers stop the note on release; the pedal keeps it; released notes free their voice', () => {
  const lvl = (sus) => { const { L, e } = render(60, P(), 0.8, 1.2, { off: 0.3, sustain: sus }); return { r: peakOf(L.subarray(Math.round(1.0 * FS))), e }; };
  const held = lvl(true), damped = lvl(false);
  assert.ok(held.r > 30 * damped.r, `${held.r} vs ${damped.r}`);
  const { e } = render(60, P(), 0.8, 3.0, { off: 0.3 });
  assert.equal(e.voiceCount(), 0);
});

console.log('level, stability, clicks, CPU');
test('a forte note peaks at 0.1–0.5 anywhere on the keyboard (direct out: 0.05–0.5), at 44.1 and 48 kHz; a 6-note forte chord stays under 1', () => {
  const read = [];
  for (const output of ['speaker', 'direct']) {
    let lo = 1, hi = 0, pk = 0;
    for (const fs of [44100, 48000]) {
      for (const m of [33, 40, 48, 57, 64, 72, 81, 88, 96]) { const p = peakOf(render(m, P({ output }), 1, 0.4, { fs }).L); lo = Math.min(lo, p); hi = Math.max(hi, p); }
      const e = new ReedEngine(fs); e.setParams(P({ output }));
      for (const m of [36, 48, 55, 60, 64, 67]) e.noteOn(m, 1);
      const bl = 128, L = new Float32Array(bl), R = new Float32Array(bl);
      for (let i = 0; i < 0.5 * fs / bl; i++) { e.process(L, R, bl); pk = Math.max(pk, peakOf(L)); }
    }
    // without the speakers' 2.6 kHz peak the top octave is quieter (see Simplifications)
    assert.ok(lo > (output === 'speaker' ? 0.1 : 0.05) && hi < 0.5, `${output}: peaks ${lo.toFixed(3)} … ${hi.toFixed(3)}`);
    assert.ok(pk < 1, `${output}: chord ${pk}`);
    read.push(`${output}: single forte notes ${lo.toFixed(2)} … ${hi.toFixed(2)}, chord ${pk.toFixed(2)}`);
  }
  note(read.join('; '));
});
test('presets: none is far louder than the default (mf phrase, rms); chords stay under 1', () => {
  const ph = (o) => {
    const ev = [], keys = [40, 52, 60, 67, 76, 88];
    keys.forEach((k, i) => ev.push([i * 0.4, 'on', k, 0.6], [i * 0.4 + 0.35, 'off', k]));
    [48, 55, 64, 67].forEach((k) => ev.push([2.4, 'on', k, 0.9], [3.4, 'off', k]));
    const e = new ReedEngine(FS); e.setParams(P(o));
    const [x] = renderEngine(e, 3.7, ev, FS);
    let s = 0; for (const v of x) s += v * v;
    return [Math.sqrt(s / x.length), peakOf(x)];
  };
  const [ref] = ph({});
  for (const pr of PRESETS) {
    const [r, pk] = ph(pr.p);
    assert.ok(dB(r, ref) < 4.5 && pk < 1, `${pr.name}: ${dB(r, ref).toFixed(1)} dB, chord peak ${pk.toFixed(2)}`);
  }
});
test('stable at every parameter\'s min and max (alone and all together): finite, peak < 2', () => {
  const sliders = GROUPS.flatMap((g) => g.params).filter((p) => p.type !== 'select' && p.type !== 'checkbox');
  const cases = [];
  for (const p of sliders) for (const v of [p.min, p.max]) cases.push({ [p.id]: v });
  cases.push(Object.fromEntries(sliders.map((p) => [p.id, p.max])), Object.fromEntries(sliders.map((p) => [p.id, p.min])), { output: 'direct' });
  let worst = 0, worstCase = '';
  for (const c of cases) for (const m of [KEY_LO, 64, KEY_HI]) {
    const { L } = render(m, P(c), 1, 0.25);
    for (const v of L) assert.ok(Number.isFinite(v), `NaN with ${JSON.stringify(c)} key ${m}`);
    const p = peakOf(L);
    if (p > worst) { worst = p; worstCase = `${JSON.stringify(c)} key ${m}`; }
  }
  assert.ok(worst < 2, `peak ${worst} with ${worstCase}`);
  note(`${cases.length} cases × 3 keys; loudest ${worst.toFixed(2)} (${worstCase})`);
});
test('no clicks at onset or release: no sample jump far above the signal\'s own slope', () => {
  for (const m of [33, 57, 81]) for (const vel of [0.2, 1]) {
    const { L } = render(m, P(), vel, 1.0, { off: 0.5 });
    let typ = 0, n = 0;
    for (let i = Math.round(0.05 * FS); i < Math.round(0.45 * FS); i++) { typ += Math.abs(L[i] - L[i - 1]); n++; }
    typ /= n;
    const jump = (a, b) => { let j = 0; for (let i = a; i < b; i++) j = Math.max(j, Math.abs(L[i] - L[i - 1])); return j; };
    const on = jump(1, Math.round(0.02 * FS)), off = jump(Math.round(0.5 * FS), Math.round(0.6 * FS));
    assert.ok(on < 12 * typ && off < 6 * typ, `key ${m} vel ${vel}: onset ${(on / typ).toFixed(1)}×, release ${(off / typ).toFixed(1)}× typical slope`);
  }
});
test('knobs glide: gap, reed height and output switches mid-note do not click', () => {
  for (const [base, change] of [[DRY, { gap: 0.15 }], [DRY, { gap: 0.6 }], [DRY, { offset: 0 }], [DRY, { offset: 1.2 }], [DRY, { tremDepth: 0.5 }], [DRY, { output: 'speaker' }], [{}, { output: 'direct' }]]) {
    const p0 = P(base), c = Math.round(0.3 * FS / 128) * 128, e = new ReedEngine(FS); e.setParams(p0);
    const [L] = renderEngine(e, 0.55, [[0, 'on', 57, 0.7], [0.3, 'params', { ...p0, ...change }]], FS);
    // the note's own largest step, before the change and once the glide has settled
    let typ = 0, jump = 0;
    for (let i = c - 4800; i < c; i++) typ = Math.max(typ, Math.abs(L[i] - L[i - 1]));
    for (let i = c + 7200; i < c + 9600; i++) typ = Math.max(typ, Math.abs(L[i] - L[i - 1]));
    for (let i = c; i < c + 2400; i++) jump = Math.max(jump, Math.abs(L[i] - L[i - 1]));
    assert.ok(jump < 1.5 * typ, `${JSON.stringify(change)}: jump ${(jump / typ).toFixed(2)}× the note's largest step`);
  }
});
test('Quality: Medium and Low sound fewer reeds and stay stable; a note keeps its pitch and level', () => {
  const at = (q, params, events, sec) => {
    const e = new ReedEngine(FS); e.setQuality(q); e.setParams(params);
    const [L] = renderEngine(e, sec, events, FS);
    return { L, e };
  };
  // a pedalled run of 30 keys: the voice limit holds
  const run = [[0, 'sus', true]];
  for (let i = 0; i < 30; i++) run.push([i * 0.05, 'on', 40 + i, 0.8], [i * 0.05 + 0.04, 'off', 40 + i]);
  const level = {};
  for (const [q, cap] of [['high', 32], ['medium', 20], ['low', 10]]) {
    const { e } = at(q, P(), run, 1.6);
    assert.ok(e.voiceCount() <= cap && (q !== 'high' || e.voiceCount() === 30), `${q}: ${e.voiceCount()} voices`);
    for (const m of [45, 81]) {
      const { L } = at(q, P(DRY), [[0, 'on', m, 0.6]], 0.75), f = keyFreq(m);
      assert.ok(L.every(Number.isFinite), q);
      const fm = freqNear(L, f, Math.round(0.08 * FS), Math.round(0.3 * FS), Math.round(0.3 * FS));
      assert.ok(Math.abs(cents(fm, f)) < 3, `${q} ${m}: ${cents(fm, f).toFixed(2)} ¢`);
      level[q + m] = Math.sqrt(L.reduce((a, v) => a + v * v, 0));
      assert.ok(Math.abs(dB(level[q + m], level['high' + m])) < 1.5, `${q} ${m}: ${dB(level[q + m], level['high' + m]).toFixed(2)} dB from High`);
    }
    // every slider at its max, then its min: finite and bounded
    const sliders = GROUPS.flatMap((g) => g.params).filter((p) => p.type !== 'select' && p.type !== 'checkbox');
    for (const end of ['max', 'min']) for (const m of [KEY_LO, KEY_HI]) {
      const { L } = at(q, P(Object.fromEntries(sliders.map((p) => [p.id, p[end]]))), [[0, 'on', m, 1]], 0.25);
      assert.ok(L.every((v) => Number.isFinite(v) && Math.abs(v) < 2), `${q}: every slider at its ${end}, key ${m}`);
    }
  }
});
test('CPU: 10 sounding voices at ≤ 30 % of real time', () => {
  const e = new ReedEngine(FS); e.setParams(P());
  const keys = Array.from({ length: 10 }, (_, i) => 36 + 5 * i), bl = 128, L = new Float32Array(bl), R = new Float32Array(bl);
  keys.forEach((k) => e.noteOn(k, 0.8));
  for (let i = 0; i < 50; i++) e.process(L, R, bl);
  const blocks = 1500;
  let ms = 0, minVoices = 99;
  for (let i = 0; i < blocks; i++) {
    if (i % 300 === 0) keys.forEach((k) => e.noteOn(k, 0.8)); // re-strike so all ten keep sounding
    const t0 = performance.now(); e.process(L, R, bl); ms += performance.now() - t0;
    minVoices = Math.min(minVoices, e.voiceCount());
  }
  const audio = (blocks * bl * 1000) / FS;
  assert.equal(minVoices, 10);
  note(`${(100 * ms / audio).toFixed(1)} % of one core for 10 voices`);
  assert.ok(ms < 0.3 * audio);
});

console.log(`\n${((performance.now() - t00) / 1000).toFixed(1)} s`);
console.log(failures ? `${failures} FAILED` : 'all passed');
process.exit(failures ? 1 : 0);
