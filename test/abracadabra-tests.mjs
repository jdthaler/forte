// ABRACADABRA checks: the axion's flux against the experiment's numbers and Ampère's law, the
// elliptic integrals against their closed forms, the halo's speeds and line against the Standard
// Halo Model, the field's statistics (Gaussian, Rayleigh amplitudes, its coherence), the search
// view's curve against spectra of drawn fields, and the engine against the model: pitch, level, the
// SQUID's noise floor, the magnet's ramp, a field that lives on between notes, the stream, the
// halo's heat, Quality, and CPU.
// Run: node test/abracadabra-tests.mjs
//
// The model and the engine are the C++ (native/instruments/abracadabra), built as WebAssembly.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, PRESETS } from '../abracadabra/src/abracadabra-instrument.js';
import { wasmModel } from '../abracadabra/src/abracadabra-wasm.js';
import { SEG, segment, curve, hum, sigmas } from '../abracadabra/src/abracadabra-search.js';
import { TOUR } from '../abracadabra/src/abracadabra-tour.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq, keyPan } from '../shared/dsp.js';

const Engine = await loadEngine(INSTRUMENT);
const M = await wasmModel(), K = M.constants;

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b} (± ${tol})`);
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const C = 299792.458; // km/s

// Render through the engine in 128-sample blocks like the AudioWorklet; events [t, fn(engine)].
function render(params, sec, events = [], onMessage) {
  const e = new Engine(FS);
  e.post = onMessage ?? (() => {});
  e.setParams(params);
  const n = Math.round(sec * FS), L = new Float32Array(n), R = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = [...events].sort((a, b) => a[0] - b[0]);
  for (let s = 0; s < n; s += bl) {
    while (ev.length && ev[0][0] * FS <= s) ev.shift()[1](e);
    e.process(bL, bR, bl);
    const m = Math.min(bl, n - s);
    L.set(bL.subarray(0, m), s); R.set(bR.subarray(0, m), s);
  }
  return [L, R, e];
}
const note = (key, params, sec, vel = 1, more = [], onMessage) => render(params, sec, [[0, (x) => x.noteOn(key, vel)], ...more], onMessage);
const rms = (x, a, b) => { a = Math.round(a); b = Math.round(b); let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
// Power at frequency f in x[a, b) (Hann-windowed Goertzel).
function power(x, f, a, b) {
  a = Math.round(a); b = Math.round(b);
  const w = (2 * Math.PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return re * re + im * im;
}
// x[a, b) mixed down from f and averaged to about 64 Hz (complex), as the engine's search does;
// then its power at d Hz above f (Hann).
function baseband(x, f, a, b) {
  const D = 750, re = [], im = [], w = (2 * Math.PI * f) / FS;
  for (let s = Math.round(a); s + D <= b; s += D) { let r = 0, q = 0; for (let i = s; i < s + D; i++) { r += x[i] * Math.cos(w * i); q -= x[i] * Math.sin(w * i); } re.push(r / D); im.push(q / D); }
  return { re, im, rate: FS / D };
}
function bpower(bb, d) {
  const n = bb.re.length; let a = 0, b = 0;
  for (let i = 0; i < n; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n), ph = (-2 * Math.PI * d * i) / bb.rate, c = Math.cos(ph), s = Math.sin(ph); a += h * (bb.re[i] * c - bb.im[i] * s); b += h * (bb.re[i] * s + bb.im[i] * c); }
  return a * a + b * b;
}
// ∫ f over [a, b] (Simpson, n even).
function integrate(f, a, b, n = 4000) { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return (s * h) / 3; }

console.log('physics');
test('an axion of 1 neV oscillates at E/h = 241.8 kHz (h and e exact since 2019)', () => {
  const f = (1e-9 * 1.602176634e-19) / 6.62607015e-34;
  near(M.axionFrequency(1e-9), f, 1e-6 * f, 'f');
  near(M.axionMass(f), 1e-9, 1e-15, 'm');
  // the keyboard: A4 = 440 kHz, 1.82 neV; ABRACADABRA-10 cm's 75 kHz–2 MHz is D♯2 to B6
  near(M.axionMass(K.SCALE * 440) * 1e9, 1.8197, 1e-3, 'A4 in neV');
});
test('g √ρ: 0.4 GeV/cm³ of dark matter coupled at 10⁻¹⁰ GeV⁻¹ makes B_a/B = 8.9×10⁻¹⁶ per meter (natural units, ħc = 197.33 MeV fm)', () => {
  // ρ in J/m³, then (ħc)³: GeV⁴; √ρ g in GeV; ÷ ħc in GeV m
  const GeV = 1.602176634e-10, hbarc = 1.054571817e-34 * 2.99792458e8 / GeV; // GeV m
  const rho = 0.4 * 1e6 * GeV;                                                 // J/m³
  const rhoNat = (rho / GeV) * hbarc ** 3;                                     // GeV⁴
  const expect = (1e-10 * Math.sqrt(rhoNat)) / hbarc;
  near(M.couplingPerMeter(1e-10, 0.4), expect, 1e-6 * expect, 'g√ρ');
  near(expect, 8.88e-16, 0.01e-16, 'value');
});
test('the elliptic integrals: K(1/√2) = Γ(¼)²/4√π, E(1/√2) = 1.350644, and Legendre\'s relation E K′ + E′ K − K K′ = π/2', () => {
  const k = Math.SQRT1_2, G14 = 3.6256099082219083;
  near(M.ellipK(k), G14 ** 2 / (4 * Math.sqrt(Math.PI)), 1e-12, 'K');
  near(M.ellipE(k), 1.3506438810476755, 1e-12, 'E');
  for (const k of [0.1, 0.6, 0.95]) {
    const kp = Math.sqrt(1 - k * k), L = M.ellipE(k) * M.ellipK(kp) + M.ellipE(kp) * M.ellipK(k) - M.ellipK(k) * M.ellipK(kp);
    near(L, Math.PI / 2, 1e-12, `k ${k}`);
  }
});
test('the pickup\'s coupling: a tall toroid gives Ampère\'s V_B = π a² R ln(Ro/R); a rectangle of ABRACADABRA-10 cm\'s size comes within 12 % of its COMSOL 𝒢 V = 0.027 × 890 cm³', () => {
  // a long toroid: the effective current is a thick solenoid, its field in the hole ∫ J dr
  const a = K.ABRA_LOOP, R = K.ABRA_R_IN, Ro = K.ABRA_R_OUT, h = 50;
  const VB = M.geometryFactor(a, R, Ro, h) * Math.PI * (Ro ** 2 - R ** 2) * h;
  const amp = Math.PI * a * a * R * Math.log(Ro / R);
  near(VB / amp, 1, 2e-3, 'long limit');
  // ABRACADABRA-10 cm: 3 to 6 cm, 12 cm tall, the loop 2.01 cm; the real one has rounded windings
  // (V = 890 cm³, not a rectangle's 1018) and a superconducting shield, which COMSOL includes: each 𝒢
  // is over its own volume, so what the two give the pickup is 𝒢 V
  const G = M.geometryFactor(a, R, Ro, K.ABRA_H), V = Math.PI * (Ro ** 2 - R ** 2) * K.ABRA_H;
  near(V, 1018e-6, 1e-6, 'the rectangle');
  near((G * V) / (0.027 * 890e-6), 1, 0.12, '𝒢 V');
  // and a loop at the hole's wall couples more than one at its centre would
  assert.ok(M.geometryFactor(0.029, R, Ro, K.ABRA_H) > G && G > M.geometryFactor(0.01, R, Ro, K.ABRA_H), 'grows with the loop');
});
test('ABRACADABRA-10 cm\'s reach: with its numbers (𝒢 V, M_in / L_T, 1 μΦ₀/√Hz, 2.45×10⁶ s) the radiometer equation puts the 95 % reach within 3× of its best limit, 1.4×10⁻¹⁰ GeV⁻¹', () => {
  // SNR = (A / S) √(T / Δf) for an integration far longer than the coherence time
  const fa = 750e3, T = 2.45e6, df = 1e-6 * fa;
  const snr = (g) => (M.squidFlux(g, 0.4, 1, 0.12) ** 2 / K.SQUID_NOISE ** 2) * Math.sqrt(T / df);
  const reach = 1.4e-10 * Math.sqrt(1.645 / snr(1.4e-10));
  assert.ok(reach > 1.4e-10 / 3 && reach < 1.4e-10 * 3, `reach ${reach}`);
  // and the flux itself: g √ρ 𝒢 V B, 1.4×10⁻⁵ Φ₀ at the pickup for 1.4×10⁻¹⁰
  near(M.pickupFlux(1.4e-10, 0.4, 1, 0.12) / K.PHI0, 1.44e-5, 0.02e-5, 'pickup flux');
});
test('the flux grows as g, B and the toroid\'s volume; the noise in a channel as √f', () => {
  const f0 = M.pickupFlux(1e-9, 0.4, 1, 0.12);
  near(M.pickupFlux(3e-9, 0.4, 1, 0.12) / f0, 3, 1e-9, 'g');
  near(M.pickupFlux(1e-9, 0.4, 5, 0.12) / f0, 5, 1e-9, 'B');
  near(M.pickupFlux(1e-9, 0.4, 1, 0.24) / f0, 8, 1e-9, 'size');
  near(M.pickupFlux(1e-9, 1.6, 1, 0.12) / f0, 2, 1e-9, '√ρ');
  near(M.channelNoise(1, 1760) / M.channelNoise(1, 440), 2, 1e-9, '√f');
  near(M.channelNoise(1, 440), Math.sqrt((Math.PI * 440) / (2 * K.CHANNEL_Q)), 1e-9, 'noise bandwidth π f / 2Q');
});
test('the Standard Halo Model in the lab: normalised, ⟨v⟩ = 3/2 ... and ⟨v²⟩ = v_lab² + 3/2 v0²', () => {
  for (const [v0, vl] of [[220, 232], [40, 232], [1200, 232]]) {
    const top = vl + 6 * v0;
    near(integrate((v) => M.speedPdf(v, v0, vl), 0, top), 1, 1e-6, `norm ${v0}`);
    near(integrate((v) => v * v * M.speedPdf(v, v0, vl), 0, top) / (vl * vl + 1.5 * v0 * v0), 1, 1e-6, `⟨v²⟩ ${v0}`);
  }
  // the most likely speed sits near v_lab for a cold halo
  let best = 0, bv = 0;
  for (let v = 1; v < 400; v += 0.5) { const p = M.speedPdf(v, 20, 232); if (p > bv) { bv = p; best = v; } }
  near(best, 232, 3, 'cold halo');
});
test('the line: one-sided, normalised, its mean f ⟨v²⟩/2c², a millionth of the frequency wide', () => {
  const fa = 440e3, mean = M.lineMean(fa, 220, 232);
  near(mean, (fa * (232 ** 2 + 1.5 * 220 ** 2)) / (2 * C * C), 1e-12, 'mean');
  assert.equal(M.linePdf(-0.01, fa, 220, 232), 0);
  near(integrate((d) => M.linePdf(d, fa, 220, 232), 1e-9, 20 * mean, 20000), 1, 2e-3, 'norm');
  near(integrate((d) => d * M.linePdf(d, fa, 220, 232), 1e-9, 20 * mean, 20000) / mean, 1, 2e-3, 'mean');
  const spread = M.lineSpread(fa, 220, 232) / fa;
  assert.ok(spread > 3e-7 && spread < 1e-6, `σ/f ${spread}`);
});
test('the field\'s waves: their speeds are the halo\'s (⟨v²⟩ and its spread), the stream\'s 420 ± 20 km/s', () => {
  let s1 = 0, s2 = 0, n = 0, t1 = 0, tn = 0;
  for (let seed = 1; seed <= 300; seed++) {
    M.seedField(seed);
    const { halo, stream } = M.fieldSpeeds(220, 232, 420);
    for (const v of halo) { s1 += v * v; s2 += v ** 4; n++; }
    for (const v of stream) { t1 += v; tn++; }
  }
  const m2 = s1 / n, var2 = s2 / n - m2 * m2;
  near(m2 / (232 ** 2 + 1.5 * 220 ** 2), 1, 0.02, '⟨v²⟩');
  near(Math.sqrt(var2) / Math.sqrt(2 * 232 ** 2 * 220 ** 2 + 1.5 * 220 ** 4), 1, 0.04, 'σ(v²)');
  near(t1 / tn, 420, 1.5, 'stream');
});
test('the field is Gaussian: |a|² is exponential (mean 1, P(|a|² > 3) = e⁻³), so its amplitude is Rayleigh', () => {
  let s = 0, s2 = 0, over = 0, n = 0;
  for (let seed = 1; seed <= 400; seed++) {
    M.seedField(seed);
    for (let t = 0; t < 40; t += 2) {
      const { re, im } = M.fieldAt(t, 440e3), p = re * re + im * im;
      s += p; s2 += p * p; over += p > 3; n++;
    }
  }
  near(s / n, 1, 0.05, 'mean');
  near(s2 / n / (s / n) ** 2, 2, 0.15, '⟨|a|⁴⟩/⟨|a|²⟩²');
  near(over / n, Math.exp(-3), 0.012, 'tail');
});
test('the field\'s coherence: its autocorrelation is the line\'s characteristic function, and the readout\'s coherence time (1.27 s at A4\'s 440 kHz) where that falls to 1/e, within 1 %', () => {
  const fa = 440e3;
  // the characteristic function, by integrating over the speeds
  const cf = (tau, v0 = 220, f = fa) => {
    const turns = (v) => (2 * Math.PI * f * v * v * tau) / (2 * C * C), top = 232 + 6 * v0;
    return Math.hypot(integrate((v) => M.speedPdf(v, v0, 232) * Math.cos(turns(v)), 0, top, 2000), integrate((v) => M.speedPdf(v, v0, 232) * Math.sin(turns(v)), 0, top, 2000));
  };
  for (const tau of [0.5, 1.5, 3]) {
    let re = 0, im = 0, n = 0;
    for (let seed = 1; seed <= 300; seed++) {
      M.seedField(seed);
      for (let t = 0; t < 20; t += 5) {
        const a = M.fieldAt(t, fa), b = M.fieldAt(t + tau, fa);
        re += a.re * b.re + a.im * b.im; im += a.im * b.re - a.re * b.im; n++;
      }
    }
    near(Math.hypot(re, im) / n, cf(tau), 0.06, `τ ${tau} s`);
  }
  // the readout's coherence time is where it falls to 1/e, for a cold halo, ours and a hot one, low and high
  for (const [v0, f] of [[40, 27.5e3], [220, 27.5e3], [220, fa], [220, 4186e3], [1430, fa], [3000, fa]]) {
    let lo = 0, hi = 3 * M.coherenceTime(f, v0, 232);
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (cf(m, v0, f) > Math.exp(-1)) lo = m; else hi = m; }
    near(M.coherenceTime(f, v0, 232) / lo, 1, 0.01, `${v0} km/s at ${f} Hz: readout over 1/e at ${lo.toFixed(3)} s`);
  }
  near(M.coherenceTime(fa, 220, 232), 1.27, 0.01, 'A4');
});

console.log('the search view');
const RATE = 64, DF = RATE / SEG, bins = Array.from({ length: 20 }, (_, i) => (i - 4) * DF);
const lineOf = (fa, o = {}) => curve((d, v0, vlab) => M.lineBelow(d, fa, v0, vlab), bins, DF, { v0: 220, vlab: 232, share: 0, vs: 420, sigma: 20, ...o });
test('the line\'s power below δ is its density\'s integral', () => {
  for (const [v0, vl] of [[60, 232], [220, 232], [1430, 232], [20 * Math.SQRT2, 420]]) for (const v of [0.5 * vl, vl, vl + v0]) {
    near(M.lineBelow((440e3 * v * v) / (2 * C * C), 440e3, v0, vl), integrate((x) => M.speedPdf(x, v0, vl), 0, v), 1e-9, `${v0}, ${v} km/s`);
  }
  assert.equal(M.lineBelow(-1, 440e3, 220, 232), 0);
});
test('the curve is what the bars average to: spectra of 500 drawn fields, within 1 dB of it from the line\'s top to 30 dB down, below the axion\'s own frequency too', () => {
  for (const [fa, v0, share] of [[440e3, 220, 0], [110e3, 20, 0], [1760e3, 60, 0.4]]) {
    const want = lineOf(fa, { v0, share }), got = bins.map(() => 0), N = 500, top = Math.max(...want);
    for (let seed = 1; seed <= N; seed++) {
      M.seedField(seed);
      // the real signal √2 Re(z e^iωt) of unit mean square, mixed down: √2 z
      const z = Array.from({ length: SEG }, (_, i) => M.fieldAt(i / RATE, fa, { v0, share }));
      segment(z.map((x) => Math.SQRT2 * x.re), z.map((x) => Math.SQRT2 * x.im), RATE, bins).forEach((p, b) => { got[b] += p / N; });
    }
    let below = 0;
    bins.forEach((d, b) => {
      if (want[b] < top / 1000) return;
      near(10 * Math.log10(got[b] / want[b]), 0, 1, `${fa} Hz, ${v0} km/s, bin ${d} Hz, dB`);
      below += d < 0;
    });
    assert.ok(below > 0 || fa > 1e6, `${fa} Hz: nothing below the axion’s frequency`); // (at A6 the line stands clear of 0)
  }
  // none of a line far narrower than a bin is lost: A0 under the coldest halo
  near(lineOf(27.5e3, { v0: 20 }).reduce((s, v) => s + v * DF, 0), 1, 1e-3, 'A0 at 20 km/s');
});
test('the readout\'s σ: noise alone gives a mean of 0 and a spread of 1, however many bins it adds up', () => {
  let seed = 7; const u = () => { let t = (seed += 0x6d2b79f5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const g = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  for (const m of [1, 4, 12]) {
    const n = 5, picked = Array.from({ length: m }, (_, i) => i), at = picked.map((i) => i * DF), all = [];
    for (let run = 0; run < 500; run++) {
      const len = (SEG / 2) * (n + 1), re = Array.from({ length: len }, g), im = Array.from({ length: len }, g), avg = at.map(() => 0);
      for (let k = 0; k < n; k++) segment(re.slice((k * SEG) / 2), im.slice((k * SEG) / 2), RATE, at).forEach((p, b) => { avg[b] += p / n; });
      all.push(sigmas(avg, picked, 1 / RATE, n));
    }
    const mean = all.reduce((a, b) => a + b, 0) / all.length, sd = Math.sqrt(all.reduce((a, b) => a + (b - mean) ** 2, 0) / all.length);
    near(mean, 0, 0.15, `${m} bins: mean`); near(sd, 1, 0.12, `${m} bins: spread`);
  }
});
test('the tour\'s stream shows as a second line: at the key it plays, the curve dips at least 3 dB between two peaks (at A4 it doesn\'t)', () => {
  const step = TOUR.steps.find((x) => /second, sharp line/.test(x.text)), p = P(PRESETS.find((x) => x.name === step.preset).p);
  const dip = (key) => { // how far the lowest bin between them stands under the lower of the two highest peaks, dB
    const y = lineOf(K.SCALE * keyFreq(key), { v0: p.halo, share: p.stream, vs: p.streamSpeed }), peaks = y.flatMap((v, i) => (v > (y[i - 1] ?? 0) && v > (y[i + 1] ?? 0) && v > Math.max(...y) / 10 ? [i] : []));
    return peaks.length < 2 ? 0 : 10 * Math.log10(Math.min(y[peaks[0]], y[peaks[1]]) / Math.min(...y.slice(peaks[0], peaks[1])));
  };
  for (const e of step.play) assert.ok(dip(e.key) > 3, `key ${e.key}: ${dip(e.key).toFixed(1)} dB`);
  assert.equal(dip(69), 0, 'A4');
});

console.log('engine');
test('pitch: each note is its key, sharp by the line\'s mean offset (0.31 Hz at A4), in real Hz', () => {
  for (const key of [57, 69, 81]) {
    const f = keyFreq(key), mean = M.lineMean(K.SCALE * f, 220, 232);
    const [L, R] = note(key, P({ noise: 0, ramp: 0.005 }), 20);
    const x = L.map((v, i) => v + R[i]);
    const bb = baseband(x, f, FS, 20 * FS);
    let sw = 0, sp = 0;
    for (let d = -1; d <= 1 + 8 * mean; d += 0.02) { const p = bpower(bb, d); sw += p * d; sp += p; }
    const centroid = sw / sp;
    assert.ok(Math.abs(centroid - mean) < 0.12 + 0.5 * mean, `${key}: centroid ${centroid.toFixed(3)} Hz, mean ${mean.toFixed(3)}`);
  }
});
test('a hotter halo is sharper, as its hint says: about a quarter tone at 2000 km/s, over a semitone at 3000 (1000 ⟨v²⟩/2c² of the note)', () => {
  for (const [v0, want] of [[2000, 57.3], [3000, 125.9]]) {
    near(1200 * Math.log2(1 + (1000 * (232 ** 2 + 1.5 * v0 ** 2)) / (2 * C * C)), want, 0.1, `${v0} km/s, cents`);
    // the engine's: the middle of the line's power over eight keys, each a universe of its own
    let sum = 0; const keys = [60, 62, 64, 65, 67, 69, 71, 72];
    for (const key of keys) {
      const f = keyFreq(key), [L] = note(key, P({ noise: 0, ramp: 0.005, halo: v0 }), 4);
      const x = L.filter((_, i) => i > 0.1 * FS && i % 8 === 0); let s = 0, s1 = 0; // (6 kHz is enough for a tone under 1)
      for (let c = -60; c <= 600; c += 4) { const g = f * 2 ** (c / 1200), p = power(x, 8 * g, 0, x.length) * g; s += p; s1 += p * g; }
      sum += 1200 * Math.log2(s1 / s / f) / keys.length;
    }
    near(sum, want, 0.2 * want, `${v0} km/s: the engine, cents`);
  }
});
test('level: the louder of the axion and the channel\'s noise plays at 0.1 rms at full charge; a note peaks under 0.5', () => {
  const key = 69, [gl, gr] = keyPan(key);
  // noise only (an axion too faint to hear): rms 0.1 in the channel
  const [L, R] = note(key, P({ coupling: 1e-12 }), 3);
  near(rms(L, FS, 3 * FS) / gl, 0.1, 0.012, 'noise only');
  // the axion only: rms 0.1 × |a|, so a note's mean square is 0.01 × the field's, which wanders
  let peak = 0;
  for (const k of [40, 52, 64, 76, 88, 100]) { const [A] = note(k, P({ noise: 0 }), 2); for (const v of A) peak = Math.max(peak, Math.abs(v)); }
  assert.ok(peak < 0.5 && peak > 0.02, `peak ${peak}`);
  assert.ok(gl > 0 && gr > 0);
});
test('velocity charges the magnet: the axion\'s flux follows the field (half the velocity, half the flux); the noise does not', () => {
  const [A] = note(60, P({ noise: 0 }), 1, 1), [B] = note(60, P({ noise: 0 }), 1, 0.5);
  near(rms(B, 0.5 * FS, FS) / rms(A, 0.5 * FS, FS), 0.5, 1e-3, 'flux');
  const [Cn] = note(60, P({ coupling: 1e-12 }), 1, 1), [Dn] = note(60, P({ coupling: 1e-12 }), 1, 0.5);
  near(rms(Dn, 0.5 * FS, FS) / rms(Cn, 0.5 * FS, FS), 1, 0.1, 'noise');
});
test('the SQUID\'s noise in the search: the mixed-down spectrum\'s floor is noise² μΦ₀²/Hz, and the axion\'s power is its flux²', () => {
  const base = [];
  note(69, P({ coupling: 1e-12, noise: 2 }), 20, 1, [], (m) => { if (m.type === 'base') base.push(m); });
  const re = base.flatMap((m) => m.re), im = base.flatMap((m) => m.im), rate = base[0].rate;
  near(rate, 64, 0.1, 'rate');
  // the power within ±8 Hz of the carrier, over its bandwidth: the floor (one-sided, so ÷ 2)
  const SEG = 256; let sum = 0, n = 0;
  for (let s = 64; s + SEG <= re.length; s += SEG) {
    for (let k = -32; k <= 32; k++) {
      let a = 0, b = 0;
      for (let i = 0; i < SEG; i++) { const ph = (-2 * Math.PI * k * i) / SEG; a += re[s + i] * Math.cos(ph) - im[s + i] * Math.sin(ph); b += re[s + i] * Math.sin(ph) + im[s + i] * Math.cos(ph); }
      sum += (a * a + b * b) / (rate * SEG) / 2; n++;
    }
  }
  near(sum / n / 4, 1, 0.15, 'floor / noise²');
  // with no noise, the mean square of the baseband is 2 × the flux² × the field's mean square
  const b2 = [];
  note(69, P({ noise: 0, ramp: 0.005 }), 4, 1, [], (m) => { if (m.type === 'base') b2.push(m); });
  const flux = M.squidFlux(DEFAULTS.coupling, 0.4, DEFAULTS.field, DEFAULTS.size / 100);
  const ms = b2.slice(2).flatMap((m) => m.re.map((r, i) => r * r + m.im[i] ** 2));
  const mean = ms.reduce((a, b) => a + b, 0) / ms.length / (2 * flux * flux);
  assert.ok(mean > 0.05 && mean < 6, `|a|² ${mean}`); // one realisation of an exponential
});
test('the resonant readout: the circuit hums at 2.7 mΦ₀ whatever its Q (½ L ⟨I²⟩ = ½ k T at 1.2 K); its curve takes in half a Lorentzian line of its own width; at the CAST limit the axion comes from 65 dB under the noise to 2 dB over it', () => {
  near(M.thermalFlux(), 2.52e-9 * Math.sqrt((1.380649e-23 * 1.2) / 3.3e-6) / 2.067833848e-15 * 1e6, 1e-6, 'equipartition');
  // from Johnson's 4 k T R instead, R = ωL/Q, through the resonance's Q and its noise bandwidth πf/2Q
  for (const [Q, f] of [[1e6, 440e3], [3e4, 2e6]]) near((2.52e-9 / 3.3e-6) * Q * Math.sqrt(((4 * 1.380649e-23 * 1.2 * 3.3e-6) / (2 * Math.PI * f * Q)) * ((Math.PI * f) / (2 * Q))) / 2.067833848e-15 * 1e6 / M.thermalFlux(), 1, 1e-9, 'Johnson');
  // the response against the line itself: Σ over offsets of its density under the circuit's curve
  for (const [Q, v0] of [[1e4, 220], [1e6, 220], [1e6, 1430], [3e5, 3000]]) {
    const fa = 440e3, top = (fa * (232 + 6 * v0) ** 2) / (2 * K.C_KMS ** 2);
    const want = Math.sqrt(integrate((u) => { const d = u * u; return 2 * u * M.linePdf(d, fa, v0, 232) / (1 + ((2 * Q * d) / fa) ** 2); }, 1e-9, Math.sqrt(top), 20000));
    near(M.circuitResponse(Q, { v0 }) / want, 1, 1e-3, `Q ${Q}, v0 ${v0}`);
  }
  const sig = M.squidFlux(6.6e-11, 0.4, 1, 0.12), db = (x) => 20 * Math.log10(x);
  near(db(sig / M.channelNoise(1, 440)), -65, 0.5, 'broadband');
  near(db((sig * 1e6 * M.circuitResponse(1e6)) / Math.hypot(M.thermalFlux(), M.channelNoise(1, 440))), 2.3, 0.3, 'resonant');
});
test('the resonant readout rings on after the key: at Q = 10⁶ by e⁻¹ in Q/πf = 0.72 s at A4, at 10⁵ a tenth of it; then silence', () => {
  for (const [q, key] of [[1e6, 69], [1e5, 57]]) {
    const tau = q / (Math.PI * 1000 * keyFreq(key)), t0 = 2.5, [A, , e] = note(key, P({ readout: 'resonant', q, noise: 0, ramp: 0.005 }), t0 + 9 * tau + 0.2, 1, [[t0, (x) => x.noteOff(key)]]);
    const at = (t) => rms(A, (t0 + 0.02 + t) * FS, (t0 + 0.02 + t + 0.1 * tau + 0.02) * FS);
    near(Math.log(at(0) / at(2 * tau)) / 2, 1, 0.03, `Q ${q}: the fall`);
    assert.equal(e.voiceCount(), 0);
    assert.ok(rms(A, (t0 + 8 * tau) * FS, (t0 + 9 * tau) * FS) < 1e-6, 'silent in the end');
  }
});
test('the resonant circuit hums on the key’s note by itself, at 0.1 rms where nothing is louder, and in the search as its curve says; its level holds through any change of coupling, Q and readout', () => {
  const [gl] = keyPan(100), base = [];
  const [L] = note(100, P({ coupling: 1e-12, readout: 'resonant', q: 1e5, noise: 0 }), 40, 1, [], (m) => { if (m.type === 'base') base.push(m); });
  near(rms(L, FS, 40 * FS) / gl, 0.1, 0.012, 'the hum');
  const re = base.flatMap((m) => m.re), im = base.flatMap((m) => m.im), rate = base[0].rate, df = rate / SEG, fa = 1000 * keyFreq(100), bins = Array.from({ length: 161 }, (_, i) => (i - 80) * df);
  const sum = bins.map(() => 0); let n = 0;
  for (let s = 0; s + SEG <= re.length; s += SEG / 2) { segment(re.slice(s, s + SEG), im.slice(s, s + SEG), rate, bins).forEach((p, b) => { sum[b] += p; }); n++; }
  const want = hum(bins, df, { Q: 1e5, fa }).map((v) => v * M.thermalFlux() ** 2);
  near(sum.reduce((a, b) => a + b, 0) / n / want.reduce((a, b) => a + b, 0), 1, 0.15, 'its power');
  const mid = (a, r) => a.filter((_, b) => Math.abs(bins[b]) >= r && Math.abs(bins[b]) < r + 5).reduce((x, y) => x + y, 0);
  near(mid(sum, 15) / mid(sum, 0) / (mid(want, 15) / mid(want, 0)), 0.79, 0.12, 'its shape'); // (the mix-down averages 1/64 s, which costs its edges a fifth)
  // knobs that move the circuit's gain a hundredfold and more, mid-note
  const all = [{ readout: 'resonant' }, { readout: 'resonant', q: 1e4 }, { readout: 'broadband' }, { readout: 'resonant', q: 1e6, coupling: 1e-6 }, { readout: 'resonant', q: 1e4, coupling: 1e-12 }, { readout: 'resonant', q: 1e6 }];
  const [A] = note(76, P(all[0]), 7, 1, all.slice(1).map((o, i) => [i + 1, (x) => x.setParams(P(o))]));
  let peak = 0; for (const v of A) peak = Math.max(peak, Math.abs(v));
  assert.ok(peak < 0.5 && peak > 0.05, `peak ${peak}`);
});
test('the magnet charges linearly over the ramp time, and discharges when the key and pedal let go; then silence', () => {
  // A0: its coherence time is 20 s, so the field holds still while the magnet charges
  const [A] = note(21, P({ noise: 0, ramp: 1 }), 1.2);
  const r1 = rms(A, 0.2 * FS, 0.3 * FS), r2 = rms(A, 0.6 * FS, 0.7 * FS);
  near(r1 / r2, 0.25 / 0.65, 0.03, 'linear charge');
  const [B] = note(60, P({ ramp: 0.2 }), 1.5, 1, [[0.5, (x) => x.noteOff(60)]]);
  assert.ok(rms(B, 0.4 * FS, 0.5 * FS) > 0.01, 'sounding');
  assert.ok(rms(B, 0.62 * FS, 0.68 * FS) < rms(B, 0.4 * FS, 0.5 * FS), 'discharging');
  near(rms(B, 0.8 * FS, 1.5 * FS), 0, 1e-6, 'silent once empty');
  const [Cp, , e] = note(60, P({ ramp: 0.05 }), 1.5, 1, [[0.05, (x) => x.setSustain(true)], [0.3, (x) => x.noteOff(60)], [1, (x) => x.setSustain(false)]]);
  assert.ok(rms(Cp, 0.8 * FS, 0.95 * FS) > 0.01, 'the pedal keeps it charged');
  near(rms(Cp, 1.2 * FS, 1.5 * FS), 0, 1e-6, 'and lets it go');
  assert.equal(e.voiceCount(), 0);
});
test('the axion\'s field lives on while the key is up: a key struck again finds the field where it would be', () => {
  const p = P({ noise: 0, ramp: 0.02 });
  const [A] = note(64, p, 2);
  const [B] = note(64, p, 2, 1, [[0.5, (x) => x.noteOff(64)], [1.2, (x) => x.noteOn(64, 1)]]);
  let d = 0, s = 0;
  for (let i = 1.4 * FS; i < 2 * FS; i++) { d += (A[i] - B[i]) ** 2; s += A[i] ** 2; }
  assert.ok(Math.sqrt(d / s) < 1e-3, `differs by ${Math.sqrt(d / s)}`);
});
test('a stream adds a second, steadier line, sharp of the halo\'s by its speed', () => {
  const f = keyFreq(69), fa = K.SCALE * f, ds = (fa * 800 ** 2) / (2 * C * C);
  const band = (x, d0, d1) => { const bb = baseband(x, f, FS, 16 * FS); let s = 0; for (let d = d0; d <= d1; d += 0.02) s += bpower(bb, d); return s; };
  const [A] = note(69, P({ noise: 0, ramp: 0.005 }), 16), [B] = note(69, P({ noise: 0, ramp: 0.005, stream: 0.5, streamSpeed: 800 }), 16);
  const ratio = (x) => band(x, ds - 0.15, ds + 0.15) / band(x, -0.5, 4);
  assert.ok(ratio(B) > 0.25 && ratio(B) > 5 * ratio(A), `stream share at ${ds.toFixed(2)} Hz: ${ratio(B).toFixed(3)} vs ${ratio(A).toFixed(3)}`);
});
test('a hotter halo widens the line (and so blurs the tone), as the model\'s spread', () => {
  const key = 57, f = keyFreq(key), fa = K.SCALE * f;
  const width = (v0) => {
    const [L] = note(key, P({ noise: 0, ramp: 0.005, halo: v0 }), 12);
    let s = 0, s1 = 0, s2 = 0;
    const top = M.lineMean(fa, v0, 232) + 6 * M.lineSpread(fa, v0, 232), bb = baseband(L, f, 0.5 * FS, 12 * FS);
    for (let d = -1; d <= top; d += top / 400) { const p = bpower(bb, d); s += p; s1 += p * d; s2 += p * d * d; }
    return Math.sqrt(s2 / s - (s1 / s) ** 2);
  };
  const w1 = width(400), w2 = width(1200), want = M.lineSpread(fa, 1200, 232) / M.lineSpread(fa, 400, 232);
  assert.ok(Math.abs(w2 / w1 / want - 1) < 0.4, `${w1.toFixed(3)} → ${w2.toFixed(3)} Hz: ×${(w2 / w1).toFixed(2)}, the model ×${want.toFixed(2)}`);
});
test('no NaNs, all notes off, and every key from A0 to C8 plays', () => {
  const [L, R, e] = render(P({ stream: 0.2 }), 1, [[0, (x) => { for (let k = 21; k <= 108; k += 3) x.noteOn(k, 0.8); }], [0.5, (x) => x.allNotesOff()]]);
  assert.ok(L.every(Number.isFinite) && R.every(Number.isFinite));
  near(rms(L, 0.6 * FS, FS), 0, 1e-9, 'silent');
  assert.equal(e.voiceCount(), 0);
  for (const k of [21, 108]) { const [A] = note(k, P({ noise: 0 }), 0.6); assert.ok(rms(A, 0.2 * FS, 0.6 * FS) > 1e-3, `${k}`); }
});
test('Press: a held key\'s magnet field strengthens with its key\'s press, up to twice: its signal twice as strong, the noise as it was; a key\'s own press (MPE) charges its magnet in place of the strike, as a strike as hard as the press would', () => {
  // the key held, its press from the block at 0.5 s (188 blocks), measured from 0.6 s on (a key's
  // own, which takes over in a tenth of a second, from 1.2 s)
  const run = (press, key = 60, vel = 0.8, own = false) => {
    const e = new Engine(FS); e.setParams(DEFAULTS); e.noteOn(60, vel);
    const n = 3 * FS, L = new Float32Array(n), b = new Float32Array(128), c = new Float32Array(128);
    for (let s = 0; s < n; s += 128) { if (press !== undefined && s === 128 * 188) e.handle({ type: 'pressure', key, value: press, own }); e.process(b, c, 128); L.set(b.subarray(0, Math.min(128, n - s)), s); }
    return L;
  };
  const level = (x, from = 0.6) => { let s = 0; for (let i = from * FS; i < 2.9 * FS; i++) s += x[i] * x[i]; return Math.sqrt(s); };
  const same = (x, y, what) => { const i = x.findIndex((v, j) => !Object.is(v, y[j])); assert.ok(i < 0, `${what}: differs from sample ${i}`); };
  const plain = run(), full = run(1), half = run(0.5);
  same(full.subarray(0, 128 * 188), plain.subarray(0, 128 * 188), 'before the press');
  same(run(0), plain, 'a press of none');
  assert.ok(Math.abs(level(full) / level(plain) / 1.963 - 1) < 0.01, `pressed fully: ${(level(full) / level(plain)).toFixed(3)}×`);
  assert.ok(Math.abs(level(half) / level(plain) / 1.479 - 1) < 0.01, `pressed halfway: ${(level(half) / level(plain)).toFixed(3)}×`);
  same(run(1, -1), full, 'the channel\'s pressure as the key\'s');
  same(run(1, 61), plain, 'another key\'s');
  // its own press (MPE): the level a strike as hard as the press, pressed as hard, holds
  same(run(1, 60, 0.8, true).subarray(0, 128 * 188), plain.subarray(0, 128 * 188), 'before its own press');
  for (const p of [1, 0.5, 0.2]) {
    const own = level(run(p, 60, 0.8, true), 1.2), as = level(run(p, -1, p), 1.2);
    assert.ok(Math.abs(own / as - 1) < 0.01, `its own press of ${p}: ${(own / as).toFixed(4)} of a strike of ${p} pressed as hard`);
    const soft = level(run(p, 60, 0.3, true), 1.2);
    assert.ok(Math.abs(soft / own - 1) < 0.01, `its own press of ${p}: a soft strike's ${(soft / own).toFixed(4)} of a hard one's`);
  }
});
test('Quality: Medium and Low hear 16 and 10 keys at once (High 24); a note keeps its level', () => {
  for (const [q, cap] of [['high', 24], ['medium', 16], ['low', 10]]) {
    const [, , e] = render(P(), 0.3, [[0, (x) => x.setQuality(q)], ...Array.from({ length: 30 }, (_, i) => [0.005 * i, (x) => x.noteOn(30 + 2 * i, 0.8)])]);
    assert.equal(e.voiceCount(), cap, q);
  }
  const lvl = (q) => { const [A] = render(P({ coupling: 1e-12 }), 2, [[0, (x) => { x.setQuality(q); x.noteOn(60, 1); }]]); return rms(A, 0.5 * FS, 2 * FS); };
  near(lvl('low') / lvl('high'), 1, 0.1, 'noise level');
});
test('CPU: ten keys with a stream and the noise render well faster than real time', () => {
  const e = new Engine(FS); e.post = () => {};
  e.setParams(P({ stream: 0.2 }));
  for (let k = 0; k < 10; k++) e.noteOn(40 + 5 * k, 0.8);
  const bL = new Float32Array(128), bR = new Float32Array(128), t0 = performance.now(), sec = 4;
  for (let s = 0; s < sec * FS; s += 128) e.process(bL, bR, 128);
  const load = (performance.now() - t0) / 1000 / sec;
  assert.ok(load < 0.15, `load ${(100 * load).toFixed(1)} %`);
});

if (failures) { console.log(`\n${failures} failed`); process.exit(1); }
console.log('\nall passed');
