// Fortepiano checks. Run: node test/fortepiano-tests.mjs
//
// First the physics against independent results (stiff-string dispersion, a wire's stress
// 4ρ(Lf)², the infinite-plate admittance, Weyl's mode count, the
// Rayleigh integral), and the Walter scale against what is published of it; then the engine
// against the model. Both are the C++ (native/instruments/fortepiano), built as WebAssembly:
// the model through fortepiano-wasm.js.

import assert from 'node:assert/strict';
import { INSTRUMENT } from '../fortepiano/src/fortepiano-instrument.js';
import { wasmModel } from '../fortepiano/src/fortepiano-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { DEFAULTS, GROUPS, PRESETS } from '../fortepiano/src/fortepiano-params.js';
import { renderEngine, fft } from '../tools/audio-util.mjs';
import { keyFreq } from '../shared/dsp.js';

const FortepianoEngine = await loadEngine(INSTRUMENT);
const { keyModel, boardModel, boardMobility, boardResponse, clampedFT, hammerSpeed } = await wasmModel();
const [KEY_MIN, KEY_MAX] = INSTRUMENT.range;   // A0–C8, with Full range
const [KEY_LO, KEY_HI] = INSTRUMENT.compass.keys; // FF–g³, Walter's compass
// What the checks compare against, stated here rather than read from the model: the wires'
// Young's moduli, densities and breaking stresses, the plate's size, the speed of sound and the
// edge's short-circuit length (fortepiano-model.h).
const IRON = { E: 1.9e11, rho: 7800, strength: 0.8e9 }, BRASS = { E: 1.05e11, rho: 8500, strength: 0.6e9 };
const PLATE = { a: 1.45, b: 0.82, c: 343, ell: 0.4 };
const BRASS_TOP = 47; // B, the last brass key; iron from c (48)
// A stiff string's partial 2 sits above twice its fundamental by this many cents.
const octaveStretch = (B) => 1200 * Math.log2(Math.sqrt(1 + 4 * B) / Math.sqrt(1 + B));

const FS = 48000, TAU = 2 * Math.PI;
const t00 = performance.now();
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const cents = (a, b) => 1200 * Math.log2(a / b);

// Run the engine through events ([t, 'on', key, vel] | [t, 'off', key] | [t, 'sus', on] | [t, 'params', P]),
// in 128-sample blocks like the AudioWorklet. Returns the mono sum (L + R) and the engine.
function render(params, events, sec, fs = FS) {
  const e = new FortepianoEngine(fs);
  e.setParams(params);
  const n = Math.round(sec * fs), x = new Float64Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  let j = 0, pk = 0;
  for (let s = 0; s < n; s += bl) {
    while (j < events.length && Math.round(events[j][0] * fs) <= s) {
      const [, type, a, b] = events[j++];
      if (type === 'on') e.noteOn(a, b); else if (type === 'off') e.noteOff(a); else if (type === 'params') e.setParams(a); else e.setSustain(a);
    }
    e.process(bL, bR, bl);
    for (let i = 0; i < bl && s + i < n; i++) { x[s + i] = bL[i] + bR[i]; pk = Math.max(pk, Math.abs(bL[i]), Math.abs(bR[i])); }
  }
  return { x, e, pk };
}
const note = (params, key, vel, sec) => render(params, [[0, 'on', key, vel]], sec).x;
// Amplitude of frequency f in x[a, b) (Hann-windowed DTFT).
function tone(x, f, a, b, fs = FS) {
  const w = (TAU * f) / fs; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((TAU * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return (4 * Math.hypot(re, im)) / (b - a);
}
// Frequency of the strongest component within ±c cents of f (golden-section search).
function peakFreq(x, f, a, b, c = 20) {
  let lo = f * 2 ** (-c / 1200), hi = f * 2 ** (c / 1200);
  // coarse scan first, so the search starts on the right peak
  let best = lo, bv = -1;
  for (let i = 0; i <= 40; i++) { const g = lo * (hi / lo) ** (i / 40), v = tone(x, g, a, b); if (v > bv) { bv = v; best = g; } }
  lo = best * 2 ** (-c / 40 / 1200); hi = best * 2 ** (c / 40 / 1200);
  const r = (Math.sqrt(5) - 1) / 2;
  for (let it = 0; it < 30; it++) {
    const m1 = hi - r * (hi - lo), m2 = lo + r * (hi - lo);
    if (tone(x, m1, a, b) > tone(x, m2, a, b)) hi = m2; else lo = m1;
  }
  return (lo + hi) / 2;
}
// Decay rate σ (s⁻¹) of the component at f between windows starting at t1 and t2.
function decay(x, f, t1, t2, W = 0.25) {
  const w = Math.round(W * FS), a1 = Math.round(t1 * FS), a2 = Math.round(t2 * FS);
  return Math.log(tone(x, f, a1, a1 + w) / tone(x, f, a2, a2 + w)) / (t2 - t1);
}
const peak = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const rmsOf = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };

console.log('physics');
test('stiff string: fₙ = n f₀√(1+Bn²)/√(1+B), B = π³Ed⁴/(64TL²) with the wire\'s own E, f₁ on its target (Fletcher 1964)', () => {
  for (const wire of ['walter', 'iron', 'brass']) for (const stretch of [true, false]) for (const m of [29, 41, 47, 48, 60, 84, 91, 108]) {
    const km = keyModel(m, P({ wire, stretch, maxFreq: 16000, fullRange: true })), S = km.S;
    const W = wire === 'brass' || (wire === 'walter' && m <= BRASS_TOP) ? BRASS : IRON;
    assert.equal(S.brass, W === BRASS, `${wire} key ${m}: brass ${S.brass}`);
    const B = (Math.PI ** 3 * W.E * S.d ** 4) / (64 * S.T * S.L ** 2);
    assert.ok(Math.abs(S.B / B - 1) < 1e-9, `B ${S.B} vs ${B}`);
    assert.ok(Math.abs(cents(km.partials[0].f, S.f0)) < 1e-6, 'f₁ on target');
    if (!stretch) assert.ok(Math.abs(cents(S.f0, keyFreq(m))) < 1e-9, 'target: 12-TET');
    for (const { n, f } of km.partials.slice(1)) {
      const want = (n * S.f0 * Math.sqrt(1 + B * n * n)) / Math.sqrt(1 + B);
      assert.ok(Math.abs(cents(f, want)) < 1e-6, `${m} n=${n}`);
    }
  }
});
test('the scale of an Austrian piano of about 1790–95: c² 27.6 cm, FF 160.6, f³ 10.6 (Metropolitan Museum 505526); Pythagorean above c¹, a wire\'s stress 4ρ(Lf)² there, about four fifths of breaking; brass to B, iron from c', () => {
  const p = P({ stretch: false });
  for (const [m, cm] of [[72, 27.6], [KEY_LO, 160.6], [89, 10.6]]) { // the museum's c², longest and shortest strings
    const L = 100 * keyModel(m, p).S.L;
    assert.ok(Math.abs(L / cm - 1) < 0.03, `key ${m}: ${L.toFixed(1)} cm, measured ${cm}`);
  }
  for (let m = 60; m + 12 <= KEY_HI; m++) assert.ok(Math.abs(keyModel(m, p).S.L / keyModel(m + 12, p).S.L - 2) < 1e-9, `key ${m}: not Pythagorean`);
  for (let m = 60; m <= KEY_HI; m++) {
    const S = keyModel(m, p).S, flexible = 4 * IRON.rho * (S.L * S.f0) ** 2; // the stiff string's tension is a little below
    assert.ok(S.stress < flexible && S.stress > 0.99 * flexible, `key ${m}: ${S.stress} vs ${flexible}`);
    assert.ok(S.stress / IRON.strength > 0.75 && S.stress / IRON.strength < 0.85, `key ${m}: ${(100 * S.stress / IRON.strength).toFixed(0)} % of breaking`);
  }
  const FF = keyModel(KEY_LO, p).S;
  assert.ok(FF.brass, 'FF is brass');
  assert.ok(FF.stress / BRASS.strength > 0.2 && FF.stress / BRASS.strength < 0.35, `FF at ${(100 * FF.stress / BRASS.strength).toFixed(0)} % of breaking`);
  for (let m = KEY_MIN; m <= KEY_MAX; m++) {
    const S = keyModel(m, P({ fullRange: true })).S;
    assert.equal(S.brass, m <= BRASS_TOP, `key ${m}`);
    assert.ok(S.stress < 0.85 * S.strength, `key ${m}: ${(100 * S.stress / S.strength).toFixed(0)} % of breaking`);
  }
});
test('the whole compass pulls about as much as a fortepiano after Stein, 1500 kg (CBH), at 80–140 N a string; hammers of about a gram (Giordano)', () => {
  let total = 0, lo = Infinity, hi = 0;
  for (let m = KEY_LO; m <= KEY_HI; m++) {
    const km = keyModel(m, P()), T = km.S.T;
    total += km.ns * T; lo = Math.min(lo, T); hi = Math.max(hi, T);
    assert.ok(km.hammer.mass > 0.5e-3 && km.hammer.mass < 1.5e-3, `key ${m}: hammer ${(km.hammer.mass * 1e3).toFixed(2)} g`);
  }
  const kgf = total / 9.81;
  assert.ok(Math.abs(kgf / 1500 - 1) < 0.1 && lo > 60 && hi < 150, `${kgf.toFixed(0)} kgf, strings ${lo.toFixed(0)}–${hi.toFixed(0)} N`);
  console.log(`        (FF–g³: ${kgf.toFixed(0)} kgf, ${lo.toFixed(0)}–${hi.toFixed(0)} N a string)`);
});
test('bridge force Σ bₙqₙ = T ∂y/∂x at the bridge, for any shape (flexible string)', () => {
  const km = keyModel(60, P({ stiffness: 0 })), S = km.S, ps = km.partials;
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
  const q = ps.map((p) => rnd() / p.n ** 2);
  const y = (x) => ps.reduce((s, p, j) => s + q[j] * Math.sqrt(2 / (S.mu * S.L)) * Math.sin(p.k * x), 0);
  const h = 1e-6 * S.L, slope = (y(S.L + h) - y(S.L - h)) / (2 * h);
  const F = ps.reduce((s, p, j) => s + p.b * q[j], 0);
  assert.ok(Math.abs(F / (S.T * slope) - 1) < 1e-6, `${F} vs ${S.T * slope}`);
});
test('soundboard: mean bridge conductance → 1/(8√(Dρh)), the infinite plate (Cremer & Heckl); above the modal band it is that plate\'s', () => {
  for (const h of [2.5, 4, 7]) {
    const B = boardModel(P({ boardH: h })), Ginf = 1 / (8 * Math.sqrt(B.D * B.rhoh));
    const bare = (seg, f) => { // without the bridge's mass, which sits in series: 1/Y = 1/Y_tot − iω m_b
      const [re, im] = boardMobility(B, seg, f), yy = re * re + im * im, zr = re / yy, zi = -im / yy - TAU * f * B.mb;
      return zr / (zr * zr + zi * zi);
    };
    for (let seg = 0; seg < 3; seg++) {
      let s = 0, n = 0;
      for (let f = 300; f < 1500; f += 0.5) { s += bare(seg, f); n++; }
      assert.ok(Math.abs(s / n / Ginf - 1) < 0.1, `h=${h} seg ${seg}: ${(s / n).toExponential(2)} vs ${Ginf.toExponential(2)}`);
      const above = bare(seg, 1.2 * B.fRes);
      assert.ok(Math.abs(above / Ginf - 1) < 1e-6, `h=${h} seg ${seg} above ${B.fRes.toFixed(0)} Hz: ${above.toExponential(2)}`);
    }
  }
});
test('soundboard modes, its edges clamped: f₁₁ as Galerkin\'s polynomial x²(a − x)²y²(b − y)² gives it; their count as Weyl\'s law with a clamped plate\'s edge term', () => {
  const B = boardModel(P()), { a, b } = PLATE, c = Math.sqrt(B.D / B.rhoh);
  // ω² = 504 (a⁻⁴ + b⁻⁴ + (4/7) a⁻²b⁻²) D/ρh: 36.0 for a square, where the exact figure is 35.99 (Leissa 1973)
  const f11 = (c * Math.sqrt(504 * (a ** -4 + b ** -4 + (4 / 7) / (a * b) ** 2))) / TAU;
  assert.ok(Math.abs(B.f11 / f11 - 1) < 0.01 && B.f11 > 30 && B.f11 < 45, `${B.f11.toFixed(2)} Hz against ${f11.toFixed(2)}`);
  // N(k) = S k²/4π − β P k/4π: β is 1 for a supported edge; a clamped one also sets a wave running at
  // it back by arctan √((1 − t²)/(1 + t²)), t the cosine of its angle to the edge: β = 1 + (4/π) ∫₀¹ of that dt = 1.763
  let beta = 1;
  for (let i = 0; i < 2000; i++) { const t = (i + 0.5) / 2000; beta += ((4 / Math.PI) * Math.atan(Math.sqrt((1 - t * t) / (1 + t * t)))) / 2000; }
  for (const f of [500, 1000, 2000, 3500]) {
    const k = Math.sqrt((TAU * f) / c), weyl = (a * b * k * k - beta * 2 * (a + b) * k) / (4 * Math.PI), n = Array.from(B.omega).filter((w) => w < TAU * f).length;
    assert.ok(Math.abs(n / weyl - 1) < 0.05, `below ${f} Hz: ${n} modes, Weyl ${weyl.toFixed(1)}`);
  }
});
test('the bridge\'s three points miss every low mode\'s nodal lines (none drives under a twentieth of its mode\'s peak below 300 Hz)', () => {
  const B = boardModel(P()), N = 2.5 / Math.sqrt(B.rhoh * PLATE.a * PLATE.b);
  for (let k = 0; k < B.K && B.omega[k] < TAU * 300; k++) for (let seg = 0; seg < 3; seg++) {
    const r = Math.abs(B.phi[3 * k + seg]) / N; // (a clamped shape's peak is 1.5–1.6 along each side)
    assert.ok(r > 0.05, `mode (${B.m[k]}, ${B.n[k]}) at ${(B.omega[k] / TAU).toFixed(0)} Hz, point ${seg}: ${r.toFixed(3)}`);
  }
});
test('Rayleigh integral: the closed form of ∫X(x)e^{iκx}dx for a clamped beam\'s shape X; even modes radiate weakly at low f', () => {
  // X = cosh zx − cos zx − σ(sinh zx − sin zx), cos z cosh z = 1, summed numerically (z: the textbook roots)
  for (const [m, z] of [[1, 4.7300407], [2, 7.8532046], [3, 10.9956078], [4, 14.1371655]]) for (const kap of [0, 0.3, 1.7, 12]) {
    const sg = (Math.cosh(z) - Math.cos(z)) / (Math.sinh(z) - Math.sin(z)), n = 20000; let re = 0, im = 0;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n, X = Math.cosh(z * x) - Math.cos(z * x) - sg * (Math.sinh(z * x) - Math.sin(z * x));
      re += X * Math.cos(kap * x) / n; im += X * Math.sin(kap * x) / n;
    }
    const [r, j] = clampedFT(m, kap, 1);
    assert.ok(Math.hypot(r - re, j - im) < 1e-5, `m=${m} κ=${kap}: ${r}, ${j} against ${re}, ${im}`);
  }
  const B = boardModel(P());
  let odd = 0, no = 0, even = 0, ne = 0;
  for (let k = 0; k < B.K && B.omega[k] < TAU * 200; k++) {
    const kl = (B.omega[k] / PLATE.c) * PLATE.ell, R = Math.abs(B.RL[k]) / (kl / Math.hypot(1, kl)); // baffled value
    if (B.m[k] % 2 && B.n[k] % 2) { odd += R; no++; } else { even += R; ne++; }
  }
  assert.ok(even / ne < 0.3 * (odd / no), `even ${even / ne} vs odd–odd ${odd / no}`);
});

console.log('engine');
test('stretch off: every key within ±3 ¢ of 12-TET A440 (measured from the output, without tension modulation\'s glide), but where a lone low board mode pulls the line', () => {
  // the board's few modes below 100 Hz are far apart: one within 25 ¢ of a fundamental pulls the
  // radiated line towards it (G♯1 on the 51.2 Hz mode), as a microphone would hear it
  const low = Array.from(boardModel(P()).omega).map((w) => w / TAU).filter((f) => f < 100);
  let worst = 0, wk = 0, skipped = [];
  for (let m = KEY_MIN; m <= KEY_MAX; m++) {
    if (m > KEY_LO && m < KEY_HI && m % 2) continue; // every key at the ends, every other one between
    if (low.some((f) => Math.abs(cents(f, keyFreq(m))) < 25)) { skipped.push(m); continue; }
    // 1.2 s windows: long enough to resolve the unison pair rather than track its beating
    // (one pitch: a mistuned unison's prompt sound and aftersound split its line in two, a few cents apart)
    const x = note(P({ stretch: false, detune: 0, kc: false, fullRange: true }), m, 0.6, 1.3), f = peakFreq(x, keyFreq(m), Math.round(0.1 * FS), x.length);
    const c = Math.abs(cents(f, keyFreq(m)));
    if (c > worst) { worst = c; wk = m; }
  }
  assert.ok(worst < 3 && skipped.length < 3, `worst ${worst.toFixed(2)} ¢ at key ${wk}; keys on a board mode ${skipped}`);
  console.log(`        (worst ${worst.toFixed(2)} ¢ at key ${wk}; on a board mode: ${skipped.join(', ') || 'none'})`);
});
test('the keyboard’s tuning: at A = 430 Hz every key 430/440 of 12-TET A440, in ¼-comma meantone E4 −3.42 ¢ and C4 +10.26 ¢; stretched, its octaves still beatless', () => {
  // ¼-comma meantone on C, A kept: E sits a fifth's narrowing (q − 700) from 12-TET, C 2100 − 3q
  const q = 1200 * Math.log2(3 / 2) - 300 * Math.log2(81 / 80);
  const cases = [[{ pitch: 430 }, 64, cents(430, 440)], [{ pitch: 430 }, 60, cents(430, 440)], [{ temperament: 'meantone' }, 64, q - 700], [{ temperament: 'meantone' }, 60, 2100 - 3 * q]];
  for (const [o, m, want] of cases) {
    const S = keyModel(m, P({ stretch: false, ...o })).S;
    assert.ok(Math.abs(cents(S.f0, keyFreq(m)) - want) < 1e-9, `${JSON.stringify(o)} key ${m}: target ${cents(S.f0, keyFreq(m))} ¢, not ${want} ¢`);
    const f = keyFreq(m) * 2 ** (want / 1200), x = note(P({ stretch: false, detune: 0, kc: false, ...o }), m, 0.6, 1.3); // (one pitch, as above)
    const c = cents(peakFreq(x, f, Math.round(0.1 * FS), x.length), f);
    assert.ok(Math.abs(c) < 3, `${JSON.stringify(o)} key ${m}: sounds ${c.toFixed(2)} ¢ off`);
  }
  for (let m = 40; m + 12 <= 90; m += 7) { // the stretch on top: each octave still that of its lower note's partial 2
    const lo = keyModel(m, P({ temperament: 'meantone' })), hi = keyModel(m + 12, P({ temperament: 'meantone' }));
    assert.ok(Math.abs(lo.partials[1].f - hi.partials[0].f) < 1e-3, `${m}–${m + 12}: beats`);
  }
});
test('stretch tuning: every octave\'s 2:1 partials coincide, so the octaves stop beating', () => {
  let worst = 0, beat12 = 0;
  for (let m = KEY_MIN; m + 12 <= KEY_MAX; m++) {
    const lo = keyModel(m, P()), hi = keyModel(m + 12, P());
    worst = Math.max(worst, Math.abs(lo.partials[1].f - hi.partials[0].f));
    const lo0 = keyModel(m, P({ stretch: false })), hi0 = keyModel(m + 12, P({ stretch: false }));
    beat12 = Math.max(beat12, Math.abs(lo0.partials[1].f - hi0.partials[0].f));
    assert.ok(Math.abs(hi.S.cents - lo.S.cents - octaveStretch(lo.S.B)) < 1e-4); // exactly its lower note's partial 2
  }
  assert.ok(worst < 1e-3 && beat12 > 3, `worst 2:1 beat ${worst.toExponential(1)} Hz (12-TET ${beat12.toFixed(1)} Hz)`);
  assert.ok(Math.abs(keyModel(69, P()).S.cents) < 1e-9); // A4 stays at 440 Hz
  for (const m of [72, 79]) { // in the output: partial 2 of the lower note on the upper note's fundamental
    const lo = keyModel(m, P()), hi = keyModel(m + 12, P());
    const a = note(P({ detune: 0 }), m, 0.7, 1.3), b = note(P({ detune: 0 }), m + 12, 0.7, 1.3), i0 = Math.round(0.1 * FS);
    const beat = Math.abs(peakFreq(a, lo.partials[1].f, i0, a.length, 10) - peakFreq(b, hi.partials[0].f, i0, b.length, 10));
    assert.ok(beat < 0.5, `${m}–${m + 12}: ${beat.toFixed(2)} Hz`);
  }
  const sc = (m) => keyModel(m, P()).S.cents.toFixed(1);
  console.log(`        (stretch: FF ${sc(29)} ¢, C4 ${sc(60)} ¢, g³ ${sc(91)} ¢; 12-TET octaves beat up to ${beat12.toFixed(1)} Hz)`);
});
test('the bridge drains every partial at its model rate, up to 15 kHz, at 44.1 and 48 kHz (implicit solve)', () => {
  let worst = 0, wf = 0;
  for (const fs of [44100, 48000]) for (const key of [84, 91]) {
    // a full blow's pitch glide would move the partials off the frequencies the decay is read at;
    // the undamped strings, ringing along, would add to them
    const p = P({ stringing: 'one', maxFreq: 16000, hardness: 3, kc: false, sympathy: 0, longi: 0 }), km = keyModel(key, p, null, fs);
    const x = render(p, [[0, 'on', key, 1]], 1.2, fs).x;
    for (const pp of km.partials) {
      if (pp.f < 1500) continue;
      const W = Math.round(0.1 * fs), want = pp.sigInt + pp.bridgeV, t2 = Math.min(0.05 + 2.5 / want, 1.0);
      if (t2 < 0.2) continue; // too fast to read between two windows
      const got = Math.log(tone(x, pp.f, Math.round(0.05 * fs), Math.round(0.05 * fs) + W, fs) / tone(x, pp.f, Math.round(t2 * fs), Math.round(t2 * fs) + W, fs)) / (t2 - 0.05);
      if (Math.abs(got / want - 1) > worst) { worst = Math.abs(got / want - 1); wf = pp.f; }
    }
  }
  assert.ok(worst < 0.05, `worst ${(100 * worst).toFixed(1)} % at ${(wf / 1000).toFixed(1)} kHz`);
  console.log(`        (worst partial ${(100 * worst).toFixed(1)} % off at ${(wf / 1000).toFixed(1)} kHz)`);
});
test('Weinreich: two strings in phase drain twice as fast as one; mistuned, they leave an aftersound', () => {
  const base = { detune: 0, sympathy: 0, kc: false }, f = keyModel(55, P(base)).partials[0].f;
  const one = decay(note(P({ ...base, stringing: 'one' }), 55, 0.6, 1.0), f, 0.1, 0.5, 0.15);
  const two = decay(note(P(base), 55, 0.6, 1.0), f, 0.1, 0.5, 0.15);
  const km = keyModel(55, P(base)), sb = km.partials[0].bridgeV, si = km.partials[0].sigInt;
  assert.ok(Math.abs((one - si) / sb - 1) < 0.1, `one string: ${(one - si).toFixed(2)} vs σ_b ${sb.toFixed(2)} s⁻¹`);
  assert.ok(Math.abs((two - si) / (one - si) - 2) < 0.2, `bridge share ${(two - si).toFixed(2)} vs ${(one - si).toFixed(2)} s⁻¹`);
  const x = note(P({ sympathy: 0 }), 55, 0.6, 5);
  const early = decay(x, f, 0.1, 0.5, 0.15), late = decay(x, f, 2.5, 4, 0.5);
  assert.ok(late < 0.5 * early, `early ${early.toFixed(2)}, late ${late.toFixed(2)} s⁻¹`);
});
test('a thin board drains the strings faster than a thick one, as its conductance 1/(8√(Dρh)) ∝ h⁻² says', () => {
  const lvl = (x, t) => rmsOf(x, Math.round(t * FS), Math.round(t * FS) + 4800);
  const keys = [41, 48, 55, 62, 69, 76, 83]; // each partial drains at its own rate on a board, so average
  const drop = (boardH) => keys.reduce((s, m) => { const x = note(P({ boardH, sympathy: 0 }), m, 0.6, 2.2); return s + 20 * Math.log10(lvl(x, 0.05) / lvl(x, 2)) / keys.length; }, 0);
  const thin = drop(3), thick = drop(7);
  const g = (h) => { const B = boardModel(P({ boardH: h })); return 1 / (8 * Math.sqrt(B.D * B.rhoh)); };
  assert.ok(Math.abs(g(3) / g(7) - (7 / 3) ** 2) < 1e-9, 'conductance ∝ h⁻²');
  assert.ok(thin > thick + 5, `3 mm ${thin.toFixed(1)} dB, 7 mm ${thick.toFixed(1)} dB over 2 s`);
  console.log(`        (mean level drop over 2 s: 3 mm ${thin.toFixed(1)} dB, 7 mm ${thick.toFixed(1)} dB)`);
});
test('tension modulation: a hard blow starts sharp and glides down; a soft one barely moves', () => {
  const km = keyModel(41, P()), rel = (a, b) => Math.abs(a / b - 1);
  for (let i = 0; i < km.n; i += 5) {
    const pp = km.partials.find((x) => x.n === km.idx[i]);
    assert.ok(rel(km.g[i], (pp.k * pp.k) / km.S.mu) < 1e-12, `g of mode ${i}`);
  }
  assert.ok(rel(km.kc, (BRASS.E * (Math.PI * km.S.d ** 2) / 4) / (2 * km.S.L)) < 1e-12, `kc ${km.kc}`); // F2: brass, EA/2L
  const f = keyModel(41, P({ stringing: 'one' })).partials[0].f;
  const shift = (vel, t) => {
    const at = (kc) => { const x = note(P({ stringing: 'one', kc, sympathy: 0 }), 41, vel, t + 0.12); return peakFreq(x, f, Math.round(t * FS), Math.round((t + 0.1) * FS), 80); };
    return cents(at(true), at(false));
  };
  const hard = shift(1, 0.02), late = shift(1, 1.8), soft = shift(0.2, 0.02);
  console.log(`        (F2 at full velocity: +${hard.toFixed(1)} ¢ at the start, +${late.toFixed(1)} ¢ after 1.8 s; at 0.2 +${soft.toFixed(2)} ¢)`);
  assert.ok(hard > 2 && hard < 60, `hard ${hard}`);
  assert.ok(late < hard / 4, `late ${late}`);
  assert.ok(Math.abs(soft) < hard / 10, `soft ${soft}`);
});
test('striking at the middle leaves out the even partials', () => {
  const p = P({ strike: 0.5, stringing: 'one', sympathy: 0 }), km = keyModel(55, p), x = note(p, 55, 0.7, 0.6);
  const a = (j) => tone(x, km.partials[j].f, 4800, x.length);
  for (const j of [1, 3]) assert.ok(a(j) < 0.05 * Math.min(a(j - 1), a(j + 1)), `partial ${j + 1}`);
});
test('hammer: contact 0.5–5 ms, shorter when the leather is harder or the blow faster; the moderator\'s cloth lengthens it', () => {
  const contact = (o, vel, key = 60) => { const { e } = render(P(o), [[0, 'on', key, vel]], 0.03); return (e.voices[0].contactSamples / FS) * 1000; };
  const mf = contact({}, 0.6), hard = contact({ hardness: 4 }, 0.6), ff = contact({}, 1), pp = contact({}, 0.2);
  const mod = contact({ moderator: true }, 0.6), mod2 = contact({ moderator: true, cloth: 2 }, 0.6);
  assert.ok(mf > 0.5 && mf < 5, `${mf} ms`);
  assert.ok(hard < mf && ff < mf && pp > mf, `hard ${hard.toFixed(2)}, ff ${ff.toFixed(2)}, mf ${mf.toFixed(2)}, pp ${pp.toFixed(2)} ms`);
  assert.ok(mod > 1.1 * mf && mod2 > mod, `bare ${mf.toFixed(2)}, cloth 1 mm ${mod.toFixed(2)}, 2 mm ${mod2.toFixed(2)} ms`);
  for (const key of [KEY_LO, KEY_HI]) { const c = contact({}, 0.6, key); assert.ok(c > 0.3 && c < 6, `key ${key}: ${c.toFixed(2)} ms`); }
  console.log(`        (C4 mf: ${mf.toFixed(2)} ms bare, ${mod.toFixed(2)} ms through 1 mm of cloth, ${mod2.toFixed(2)} ms through 2)`);
});
test('the moderator: off by default; on, the same blow is quieter and darker (fewer high partials), more so through more cloth', () => {
  assert.equal(DEFAULTS.moderator, false);
  const heard = (o, key) => {
    const x = note(P({ sympathy: 0, ...o }), key, 0.6, 0.5), km = keyModel(key, P()), a = Math.round(0.03 * FS);
    const lv = km.partials.slice(0, 16).map((p) => tone(x, p.f, a, x.length));
    const lo = Math.hypot(...lv.slice(0, 3)), hi = Math.hypot(...lv.slice(7, 16));
    return { rms: rmsOf(x, a), tilt: 20 * Math.log10(hi / lo) };
  };
  for (const key of [48, 60, 72]) {
    const bare = heard({}, key), one = heard({ moderator: true }, key), two = heard({ moderator: true, cloth: 2 }, key);
    const d1 = 20 * Math.log10(one.rms / bare.rms), d2 = 20 * Math.log10(two.rms / bare.rms);
    assert.ok(d1 < -1.5 && d2 < d1, `key ${key}: ${d1.toFixed(1)}, ${d2.toFixed(1)} dB`);
    assert.ok(one.tilt < bare.tilt - 3 && two.tilt < one.tilt, `key ${key}: highs re lows ${bare.tilt.toFixed(1)} → ${one.tilt.toFixed(1)} → ${two.tilt.toFixed(1)} dB`);
  }
  const x0 = note(P({ sympathy: 0 }), 60, 0.6, 0.3), x1 = note(P({ sympathy: 0, cloth: 2.5 }), 60, 0.6, 0.3); // the cloth's thickness does nothing while the lever is off
  assert.ok(x0.every((v, i) => v === x1[i]), 'moderator off: the cloth knob changes nothing');
});
test('dampers: from middle C up every pad takes the same share R/Z₀ of a wave, f₀R/Z₀ a second, so a partial\'s rate is 20 s⁻¹·(f₀/c¹)·2⟨sin² kx⟩ under the pad', () => {
  // one string, no board to speak of, no glide: what the damper adds is all that changes at key-up
  for (const [key, n] of [[48, 1], [60, 1], [60, 2], [72, 1], [72, 2], [84, 1], [91, 1]]) {
    const p = P({ stringing: 'one', sympathy: 0, kc: false, longi: 0, boardH: 9 }), km = keyModel(key, p), pp = km.partials[n - 1], x0 = 0.16 * km.S.L, w = Math.min(0.02, 0.3 * km.S.L);
    let s2 = 0;
    for (let i = 0; i < 400; i++) s2 += Math.sin((n * Math.PI * (x0 + ((i + 0.5) / 400 - 0.5) * w)) / km.S.L) ** 2 / 400;
    const want = 20 * Math.max(1, km.S.f0 / 261.63) * 2 * s2, span = Math.min(0.15, 3 / want), W = Math.max(0.03, 6 / km.S.f0);
    const x = render(p, [[0, 'on', key, 0.6], [0.3, 'off', key]], 0.32 + span + W + 0.02).x;
    const got = decay(x, pp.f, 0.32, 0.32 + span, W) - pp.sigInt - pp.bridgeV;
    assert.ok(Math.abs(got / want - 1) < 0.1, `key ${key}, partial ${n}: ${got.toFixed(1)} s⁻¹, not ${want.toFixed(1)}`);
  }
});
test('dampers: release stops a note ≥ 40 dB in 0.5 s from c up and ≥ 60 from c² up (≥ 20 dB in the bass, where a partial with a node under the damper rings on); the right knee lever holds it', () => {
  const rms = (x, t) => rmsOf(x, Math.round(t * FS), Math.round(t * FS) + 2400) + 1e-12;
  for (const [key, want] of [[KEY_LO, 20], [41, 25], [48, 40], [60, 40], [72, 60], [84, 60], [KEY_HI, 60]]) {
    const rel = render(P(), [[0, 'on', key, 0.7], [0.3, 'off', key]], 0.9).x, d = 20 * Math.log10(rms(rel, 0.25) / rms(rel, 0.8));
    assert.ok(d > want, `key ${key}: ${d.toFixed(1)} dB`);
  }
  const sus = render(P({ sympathy: 0 }), [[0, 'sus', true], [0, 'on', 60, 0.7], [0.3, 'off', 60]], 0.9).x, held = render(P({ sympathy: 0 }), [[0, 'on', 60, 0.7]], 0.9).x;
  const d = 20 * Math.log10(rms(sus, 0.8) / rms(held, 0.8));
  assert.ok(Math.abs(d) < 1, `released under the knee lever: ${d.toFixed(2)} dB re the key held`);
  const { e } = render(P(), [[0, 'on', 60, 0.7], [0.2, 'off', 60]], 2.5);
  assert.equal(e.voiceCount(), 0, 'voice freed after release');
});
test('a key struck again after a physics knob moved does not double: the old voice fades out', () => {
  const { e } = render(P(), [[0, 'sus', true], [0, 'on', 60, 0.7], [0.1, 'off', 60], [1.0, 'params', P({ detune: 1.3 })], [1.0, 'on', 60, 0.7], [1.1, 'off', 60]], 1.5);
  assert.equal(e.voices.filter((v) => v.key === 60).length, 1);
});
test('repetition: the hammer needs ~70 ms to come back, so a blow every 11 ms does not pump the string', () => {
  const p = P({ kc: false }), single = render(p, [[0, 'on', 41, 1]], 0.4).pk;
  const ev = [[0, 'sus', true]];
  for (let i = 0; i < 30; i++) ev.push([i * 0.011, 'on', 41, 1]);
  const fast = render(p, ev, 0.65), struck = fast.e.voices[0].struck;
  assert.ok(fast.pk < 1.6 * single, `peak ${fast.pk.toFixed(3)} vs one blow ${single.toFixed(3)}`);
  assert.ok(struck > 0.25 * FS, 'later blows still land once the hammer is back');
});
test('compass: FF–g³ until Full range opens A0–C8; the keys past it carry the scale on and speak', () => {
  assert.deepEqual(INSTRUMENT.compass, { keys: [29, 91], param: 'fullRange' });
  const blow = (m) => { const { x } = render(P({ fullRange: true }), [[0, 'on', m, 0.8]], 0.3); return 20 * Math.log10(rmsOf(x)); };
  for (const [m, near] of [[KEY_MIN, KEY_LO], [KEY_MAX, KEY_HI]]) {
    const d = blow(m) - blow(near);
    assert.ok(d > -18 && d < 6, `key ${m}: ${d.toFixed(1)} dB re key ${near}`);
  }
  for (const m of [KEY_MIN, KEY_MAX]) for (const fs of [44100, 48000]) {
    const { x } = render(P({ fullRange: true }), [[0, 'on', m, 1]], 0.3, fs);
    assert.ok(x.every(Number.isFinite), `key ${m} at ${fs} Hz: NaN`);
  }
});
test('level: a forte note peaks within 0.05–0.9 (either channel) across the keyboard, at 44.1 and 48 kHz; the preset pages stay near the defaults', () => {
  for (const fs of [44100, 48000]) for (let m = KEY_LO; m <= KEY_HI; m += 5) {
    const { pk } = render(P(), [[0, 'on', m, 1]], 0.25, fs);
    assert.ok(pk > 0.05 && pk < 0.9, `${fs} Hz key ${m}: ${pk.toFixed(3)}`);
  }
  const keys = [41, 53, 60, 65, 72, 79], ev = [];
  keys.forEach((k, i) => ev.push([i * 0.3, 'on', k, 0.6], [i * 0.3 + 0.28, 'off', k]));
  const lv = (o) => { const e = new FortepianoEngine(FS); e.setParams(P(o)); const [L, R] = renderEngine(e, 2, ev, FS); e.destroy?.(); let s = 0; for (let i = 0; i < L.length; i++) s += L[i] ** 2 + R[i] ** 2; return 10 * Math.log10(s); };
  const ref = lv({});
  for (const [name, o] of Object.entries(PRESETS)) {
    const d = lv(o) - ref;
    assert.ok(Math.abs(d) < 9, `${name}: ${d.toFixed(1)} dB re the defaults`);
  }
});
test('the soundboard\'s two microphones: correlated but not the same, and the stereo level even across the compass', () => {
  const ev = [], keys = [];
  for (let m = KEY_LO; m <= KEY_HI; m += 3) keys.push(m);
  keys.forEach((k, i) => ev.push([i * 0.25, 'on', k, 0.6], [i * 0.25 + 0.24, 'off', k]));
  const e = new FortepianoEngine(FS); e.setParams(P());
  const [L, R] = renderEngine(e, keys.length * 0.25 + 0.3, ev, FS); e.destroy?.();
  let lr = 0, ll = 0, rr = 0; for (let i = 0; i < L.length; i++) { lr += L[i] * R[i]; ll += L[i] ** 2; rr += R[i] ** 2; }
  const corr = lr / Math.sqrt(ll * rr);
  assert.ok(corr > 0.2 && corr < 0.98, `L/R correlation ${corr.toFixed(2)}`);
  const lvl = [];
  for (let m = 48; m <= 72; m++) { const x = note(P({ sympathy: 0 }), m, 0.6, 0.4); lvl.push(20 * Math.log10(rmsOf(x, 960))); }
  const mean = lvl.reduce((a, b) => a + b) / lvl.length, sd = Math.sqrt(lvl.reduce((a, b) => a + (b - mean) ** 2, 0) / lvl.length);
  assert.ok(sd < 3.5, `key-to-key level spread c–c² ${sd.toFixed(1)} dB`);
  console.log(`        (L/R correlation ${corr.toFixed(2)}; c–c² note levels within ${sd.toFixed(1)} dB rms)`);
});
test('sympathetic strings: an undamped key rings along where its partials meet the sounding ones; a damped one, or after Panic, stays still', () => {
  const run = ({ held = [], strike = [], pedal = false, sec = 1, panic = false, ...o } = {}) => {
    const e = new FortepianoEngine(FS);
    e.setParams(P({ sympathy: 0.3, ...o }));
    const bl = 128, L = new Float32Array(bl), R = new Float32Array(bl);
    for (let b = 0; b < 100; b++) e.process(L, R, bl);
    e.setSustain(pedal);
    for (const k of held) e.noteOn(k, 0);
    for (const k of strike) e.noteOn(k, 0.9);
    let pk = 0;
    for (let b = 0; b < Math.round((sec * FS) / bl); b++) {
      if (b === Math.round((0.3 * FS) / bl)) for (const k of strike) e.noteOff(k);
      if (panic && b === Math.round((0.6 * FS) / bl)) e.allNotesOff();
      e.process(L, R, bl);
      for (let i = 0; i < bl; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
    }
    return { E: (k) => e.sympathetic(k).energy, damped: (k) => e.sympathetic(k).damped, running: e.sympatheticRunning(), peak: pk };
  };
  const c4 = run({ held: [60], strike: [48] }), cs4 = run({ held: [61], strike: [48] });
  assert.ok(c4.E(60) > 30 * cs4.E(61), `C4 held, C3 struck: C4's group ${c4.E(60).toExponential(2)}; C♯4 held: ${cs4.E(61).toExponential(2)}`);
  assert.ok(c4.E(61) === 0 && c4.damped(61), `C♯4, not held: ${c4.E(61).toExponential(2)}`);
  const ped = run({ strike: [48], pedal: true });
  assert.ok(ped.E(60) > 30 * cs4.E(61) && !ped.damped(30), `the knee lever lifts every damper: C4's group ${ped.E(60).toExponential(2)}`);
  // Walter's piano has no strings past FF–g³: only Full range strings them
  const past = run({ strike: [48], pedal: true, fullRange: true });
  for (const k of [KEY_LO - 5, KEY_HI + 5]) assert.ok(ped.E(k) === 0 && past.E(k) > 0, `key ${k}: ${ped.E(k)} without Full range, ${past.E(k)} with it`);
  const off = run({ held: [60], strike: [48], sympathy: 0 });
  assert.ok(off.running === 0 && off.E(60) === 0, 'off: no group runs');
  const hush = run({ strike: [36, 40, 43], pedal: true, panic: true });
  for (const k of [48, 60, 84]) assert.ok(hush.E(k) === 0, `after Panic: key ${k}'s group ${hush.E(k)}`);
  const loud = run({ strike: [36, 40, 43, 48, 52, 55, 60], pedal: true, sympathy: 1, sec: 2 });
  assert.ok(Number.isFinite(loud.peak) && loud.peak < 2, `a chord with the dampers up at 100 %: peak ${loud.peak}`);
});
test('Quality: Medium and Low strike voices with fewer partials (none above 6 and 4.5 kHz but the first 8, none from the 80th and 56th) and fewer sympathetic partials; a note keeps its pitch and level', () => {
  const fTop = { high: Infinity, medium: 6000, low: 4500 }, nTop = { high: Infinity, medium: 80, low: 56 };
  const bl = 128, L = new Float32Array(bl), R = new Float32Array(bl);
  const engine = (quality) => {
    const e = new FortepianoEngine(FS);
    e.setQuality(quality); e.setParams(P());
    for (let b = 0; b < 100; b++) e.process(L, R, bl); // (every key's group made, one a block)
    return e;
  };
  const want = (d, q) => {
    const top = (i0, i1) => { let i = i0; while (i < i1 && d.idx[i] < nTop[q] && (d.freq[i] < fTop[q] || d.idx[i] <= 8)) i += d.ns; return i - i0; };
    return top(0, d.nV) + top(d.nV, d.n);
  };
  const chord = [29, 31, 36, 41, 43, 48, 52, 55, 60, 64, 67, 72, 76, 79, 84];
  const res = {};
  for (const q of ['high', 'medium', 'low']) {
    const e = engine(q);
    e.setSustain(true);
    let modes = 0;
    for (const k of chord) {
      const v = e.noteOn(k, 0.9);
      assert.equal(v.active, want(v.data, q), `${q}: key ${k} sets ${v.active} of ${v.N} modes going`);
      modes += v.active;
    }
    for (let b = 0; b < Math.round((0.5 * FS) / bl); b++) {
      e.process(L, R, bl);
      for (let i = 0; i < bl; i++) assert.ok(Number.isFinite(L[i]) && Number.isFinite(R[i]), `${q}: not finite`);
    }
    res[q] = { modes, sym: e.sympatheticRunning(), size: Math.max(...chord.map((k) => e.sympathetic(k).size)) };
    e.destroy();
  }
  assert.ok(res.medium.modes < 0.85 * res.high.modes && res.low.modes < 0.7 * res.high.modes, `modes ${res.high.modes}, ${res.medium.modes}, ${res.low.modes}`);
  assert.ok(res.high.size > res.medium.size && res.low.size === 0 && res.low.sym === 0, `sympathetic strings: ${JSON.stringify(res)}`);
  const dB = [], dc = [];
  for (const key of [31, 52, 76]) {
    const x = {};
    for (const q of ['high', 'medium', 'low']) {
      const e = engine(q), n = FS, out = new Float64Array(n);
      e.noteOn(key, 0.9);
      for (let s = 0; s < n; s += bl) { e.process(L, R, bl); for (let i = 0; i < bl && s + i < n; i++) out[s + i] = L[i] + R[i]; }
      e.destroy();
      x[q] = { rms: rmsOf(out), f: peakFreq(out, keyFreq(key), 4800, n) };
    }
    for (const q of ['medium', 'low']) {
      dB.push(20 * Math.log10(x[q].rms / x.high.rms)); dc.push(cents(x[q].f, x.high.f));
      assert.ok(Math.abs(dB.at(-1)) < 1, `key ${key}, ${q}: ${dB.at(-1).toFixed(2)} dB`);
      assert.ok(Math.abs(dc.at(-1)) < 0.1, `key ${key}, ${q}: ${dc.at(-1).toFixed(3)} ¢`);
    }
  }
  console.log(`        (pedalled chord: ${res.high.modes} → ${res.medium.modes} → ${res.low.modes} oscillators, ${res.high.sym} → ${res.medium.sym} → ${res.low.sym} sympathetic partials; notes within ${Math.max(...dB.map(Math.abs)).toFixed(2)} dB, ${Math.max(...dc.map(Math.abs)).toFixed(3)} ¢)`);
});
// magnitude spectrum of x[a … a + N) (Hann), N a power of two
function spectrum(x, a, N) {
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = x[a + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
  fft(re, im, false);
  return Float64Array.from({ length: N / 2 }, (_, i) => Math.hypot(re[i], im[i]));
}
test('longitudinal modes: at √(E/ρ)/2L for the wire, brass\'s lower than iron\'s; quadratic in the blow; Medium 2 modes, Low none', () => {
  for (const [m, W] of [[31, BRASS], [48, IRON]]) { // G1 brass, c iron
    const km = keyModel(m, P()), fL = Math.sqrt(2 * km.S.L * km.kc / km.S.mu) / (2 * km.S.L);
    assert.ok(Math.abs(fL / (Math.sqrt(W.E / W.rho) / (2 * km.S.L)) - 1) < 1e-9, `key ${m}: ${fL.toFixed(0)} Hz`);
  }
  const vel = (ms) => Math.log(ms / 0.2) / Math.log(20); // the hammer's speed (fortepiano-model.h)
  assert.ok(Math.abs(hammerSpeed(vel(3)) - 3) < 1e-9);
  const play = (p, ms, sec = 0.5) => render(P({ sympathy: 0, ...p }), [[0, 'on', 31, vel(ms)]], sec);
  const rms = (x) => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length);
  const share = (ms) => { const a = play({ longi: 0 }, ms), b = play({}, ms); return rms(b.x.map((v, i) => v - a.x[i])) / rms(a.x); };
  const grow = 20 * Math.log10(share(2) / share(1));
  assert.ok(grow > 3 && grow < 12, `2 m/s against 1 m/s: the longitudinal share rises ${grow.toFixed(1)} dB`);
  const off = play({ longi: 0 }, 3), on = play({}, 3), N = 16384, st = Math.round(0.03 * FS);
  const D = spectrum(on.x.map((v, i) => v - off.x[i]), st, N);
  assert.ok(D.some((v) => v > 0), 'G1: no longitudinal sound');
  const got = {};
  for (const q of ['high', 'medium', 'low']) {
    const e = new FortepianoEngine(FS);
    e.setQuality(q); e.setParams(P());
    const g = e.noteOn(31, 0.9);
    got[q] = [g.longModes, g.longPairs];
    e.destroy();
  }
  assert.ok(got.high[0] > 2 && got.medium[0] === 2 && got.low[0] === 0 && got.low[1] === 0, `modes and pairs ${JSON.stringify(got)}`);
  console.log(`        (G1: ${got.high[0]} modes, ${got.high[1]} pairs; +${grow.toFixed(1)} dB for twice the blow)`);
});
test('stability: every parameter at its min and max gives finite, bounded output', () => {
  const ps = GROUPS.flatMap((g) => g.params);
  const cases = [{ moderator: true, cloth: 0.3 }, { moderator: true, cloth: 3 }, { moderator: true, cloth: 3, hardness: 5, hammerMass: 8 }];
  for (const p of ps) {
    if (p.type === 'select') for (const [v] of p.options) cases.push({ [p.id]: v });
    else if (p.type !== 'checkbox') cases.push({ [p.id]: p.min }, { [p.id]: p.max });
  }
  for (const c of cases) {
    const { x, e } = render(P({ fullRange: true, ...c }), [[0, 'on', 21, 1], [0, 'on', 64, 1], [0, 'on', 108, 1], [0.15, 'off', 64]], 0.3);
    e.destroy(); // its WebAssembly memory: the cases (the tuning's among them) would exhaust it
    const pk = peak(x) / 2;
    assert.ok(Number.isFinite(pk) && pk < 1.5, `${JSON.stringify(c)}: peak ${pk}`);
    if (c.volume === undefined) assert.ok(pk > 1e-3, `${JSON.stringify(c)}: silent (${pk})`);
  }
});
test('CPU: 10 voices, and a 25-note arpeggio with the dampers up, render in ≤ 30 % of real time', () => {
  const keys = [29, 33, 40, 43, 48, 52, 55, 60, 64, 67];
  let t0 = performance.now();
  render(P(), keys.map((k) => [0, 'on', k, 0.8]), 4);
  const load = (performance.now() - t0) / 4000;
  const arp = []; for (let k = 36; k <= 84; k += 2) arp.push(k);
  t0 = performance.now();
  render(P(), [[0, 'sus', true], ...arp.map((k, i) => [i * 0.05, 'on', k, 0.7])], 3);
  const load2 = (performance.now() - t0) / 3000;
  console.log(`        (10 bass-heavy voices: ${(100 * load).toFixed(1)} %, 25-note arpeggio, dampers up: ${(100 * load2).toFixed(1)} % of real time)`);
  assert.ok(load < 0.3 && load2 < 0.3, `${(100 * load).toFixed(1)} %, ${(100 * load2).toFixed(1)} %`);
});
test('CPU follows the sound: died-away partials stop being integrated; the page can lower the oscillator budget', () => {
  const e = new FortepianoEngine(FS); e.setParams(P()); e.setSustain(true);
  const v = e.noteOn(60, 0.8), L = new Float32Array(128), R = new Float32Array(128), full = v.active;
  for (let i = 0; i < 3 * FS / 128; i++) e.process(L, R, 128);
  const later = v.active;
  e.noteOn(60, 0.8);
  assert.ok(later < 0.8 * full && v.active === full, `C4 integrates ${full} → ${later} oscillators after 3 s; ${v.active} once struck again`);
  for (let k = 36; k <= 84; k += 3) e.noteOn(k, 0.8);
  e.handle({ type: 'budget', modes: 1000 });
  let total = 0; for (const u of e.voices) if (!u.killing) total += u.active;
  assert.ok(total <= 1000, `${total} oscillators after the budget fell to 1000`);
});

console.log(`\n${((performance.now() - t00) / 1000).toFixed(1)} s`);
console.log(failures ? `${failures} FAILED` : 'all passed');
process.exit(failures ? 1 : 0);
