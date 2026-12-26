// CUORE checks. Run: node test/cuore-tests.mjs
//
// The physics against what is known independently (Debye's law against the collaboration's heat
// capacity, the thermistor's resistance as measured, the rest's power balance, energy conservation
// through a pulse, the tail's decay against the linearised network's slowest mode, the measured
// pulse shape and resistances), then the engine against the model. Both are the C++ (native/instruments/cuore),
// built as WebAssembly: the model's functions through cuore-wasm.js.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, PRESETS } from '../cuore/src/cuore-instrument.js';
import { wasmModel } from '../cuore/src/cuore-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { tunedFreq } from '../shared/tuning.js';
import { keyPan } from '../shared/dsp.js';

const CuoreEngine = await loadEngine(INSTRUMENT);
const model = await wasmModel();

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  const t0 = performance.now(); try { fn(); console.log("  ok  ", name, process.env.TIMES ? `${(performance.now() - t0).toFixed(0)} ms` : ""); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const MEV = 1.602176634e-13, KB = 1.380649e-23, NA = 6.02214076e23;
const C = model.constants;

// Render keys through the engine, 128-sample blocks like the AudioWorklet, at a Quality.
function render(keys, params, vel, sec, { quality, off = Infinity, events = [] } = {}) {
  const e = new CuoreEngine(FS);
  if (quality) e.setQuality(quality);
  e.setParams(params);
  for (const k of [keys].flat()) e.noteOn(k, vel);
  const n = Math.round(sec * FS), L = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  for (let s = 0; s < n; s += bl) {
    if (s <= off * FS && s + bl > off * FS) for (const k of [keys].flat()) e.noteOff(k);
    for (const [t, fn] of events) if (s <= t * FS && s + bl > t * FS) fn(e);
    e.process(bL, bR, bl); L.set(bL.subarray(0, Math.min(bl, n - s)), s);
  }
  return Object.assign(L, { engine: e });
}
// Amplitude of frequency f in x[a, b) (Hann-windowed Goertzel).
function tone(x, f, a, b) {
  const w = (2 * Math.PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
// The strongest frequency within ±20 ¢ of f0 in x[a, b) (golden-section search on tone).
function peak(x, f0, a, b) {
  let lo = f0 * 2 ** (-20 / 1200), hi = f0 * 2 ** (20 / 1200);
  for (let i = 0; i < 50; i++) { const m1 = hi - 0.618 * (hi - lo), m2 = lo + 0.618 * (hi - lo); if (tone(x, m1, a, b) > tone(x, m2, a, b)) hi = m2; else lo = m1; }
  return (lo + hi) / 2;
}
const cents = (a, b) => 1200 * Math.log2(a / b);
const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };

// One pulse of E MeV from rest, the thermistor's voltage below its rest (V) every dt s, and its
// peak and CUORE's two times: 10 → 90 % on the rise, 90 → 30 % on the fall.
function pulse(params, E, dt = 0.002, n = 2000) {
  const rest = model.rest(params), tr = model.train(params, E, 0, dt / 2, n, { sub: 1, stride: 2 });
  const x = Array.from(tr.V, (v) => rest.V - v);
  let pk = 0, at = 0;
  x.forEach((v, i) => { if (v > pk) { pk = v; at = i; } });
  let r10 = -1, r90 = -1, d90 = -1, d30 = -1;
  for (let i = 0; i <= at; i++) { if (r10 < 0 && x[i] >= 0.1 * pk) r10 = i; if (r90 < 0 && x[i] >= 0.9 * pk) r90 = i; }
  for (let i = at; i < x.length; i++) { if (d90 < 0 && x[i] < 0.9 * pk) d90 = i; if (d30 < 0 && x[i] < 0.3 * pk) d30 = i; }
  return { x, tr, rest, peak: pk, rise: (r90 - r10) * dt, fall: (d30 - d90) * dt };
}

console.log('physics');
test('Debye\'s T³ law for a 5 cm cube of TeO₂ (752 g, Θ = 232 K) gives CUORE\'s 2.2 nJ/K at 10 mK', () => {
  const mass = C.RHO * 125, atoms = (3 * mass * NA) / C.MOLAR;
  const debye = (T) => ((12 * Math.PI ** 4) / 5) * atoms * KB * (T / C.THETA_D) ** 3;
  assert.ok(Math.abs(model.mass(5) - 752.5) < 0.1, `${model.mass(5)} g`);
  assert.ok(Math.abs(model.capacity(5, 0.01) / 2.2e-9 - 1) < 0.05, `${model.capacity(5, 0.01)} J/K`); // the 2022 model's Table 1
  for (const [side, T] of [[3, 0.008], [5, 0.012], [8, 0.02]]) {
    assert.ok(Math.abs(model.capacity(side, T) / (debye(T) * (side / 5) ** 3) - 1) < 1e-9, `${side} cm at ${T} K`);
  }
});
// Pozzi et al. (arXiv:2205.04549), eq. 15 with batch 39C's fits, and the two resistances they
// measured on channel 487 (Table VI): 60 GΩ loads, 4.71 V at 15.3 mK and 1.79 V at 11.9 mK.
test('the thermistor: R₀ exp(√(T₀/T) − eλ₀V/(k_B W T^1.5)), and the resistances CUORE measured at two working points within 20 %', () => {
  const law = (V, T) => 0.474 * Math.exp(Math.sqrt(7.04 / T) - (1.602176634e-19 * V * 12.4e-9) / (KB * T ** 1.5 * 1e-3));
  for (const [V, T] of [[0, 0.01], [0.033, 0.0121], [0.01, 0.018]]) assert.ok(Math.abs(model.resistance(7.04, V, T) / law(V, T) - 1) < 1e-9, `${V} V, ${T} K`);
  for (const [tbase, bias, measured] of [[15.3, 4.71, 250.3e6], [11.9, 1.79, 906.2e6]]) {
    const r = model.rest(P({ tbase, bias }));
    assert.ok(Math.abs(r.R / measured - 1) < 0.2, `${tbase} mK, ${bias} V: ${(r.R / 1e6).toFixed(0)} MΩ against ${measured / 1e6}`);
  }
});
test('at rest the Joule heat flows through every link to the sink, and the bias divides across R_L and R', () => {
  for (const o of [{}, { tbase: 8 }, { tbase: 14 }, { bias: 25 }, { clamp: 2 }, { t0: 5 }, { t0: 9, bias: 0.2 }]) {
    const p = P(o), r = model.rest(p), G = p.clamp * 1e-9, Ts = p.tbase * 1e-3;
    const joule = r.V ** 2 / r.R, ep = C.G_EP * (r.Te ** 5 - r.Tc ** 5);
    for (const [name, flow] of [['electrons → crystal', ep], ['crystal → Teflon', G * (r.Tc - r.Tt)], ['Teflon → copper', G * (r.Tt - Ts)]]) {
      assert.ok(Math.abs(flow / joule - 1) < 1e-6, `${JSON.stringify(o)}: ${name} ${flow} W against ${joule} W`);
    }
    assert.ok(Math.abs(r.V / ((p.bias * r.R) / (r.R + C.RL)) - 1) < 1e-9, `${JSON.stringify(o)}: the divider`);
  }
});
test('energy is conserved through a pulse: the extra heat into the copper is the pulse plus the change in Joule heating', () => {
  for (const [o, E] of [[{}, 2.528], [{}, 40], [{ tbase: 8 }, 5], [{ bias: 20, side: 3 }, 1]]) {
    const p = P(o), r = model.rest(p), G = p.clamp * 1e-9, Ts = p.tbase * 1e-3, dt = 0.03, n = 2000; // a minute
    const tr = model.train(p, E, 0, dt, n, { sub: 30 }), J0 = r.V ** 2 / r.R;
    let sink = 0, joule = 0;
    for (let i = 0; i < n; i++) {
      sink += (G * (tr.Tt[i] - Ts) - G * (r.Tt - Ts)) * dt;
      joule += (tr.V[i] ** 2 / model.resistance(p.t0, tr.V[i], tr.Te[i]) - J0) * dt;
    }
    const want = E * MEV + joule;
    assert.ok(Math.abs(sink / want - 1) < 0.01, `${JSON.stringify(o)}, ${E} MeV: ${sink} J out against ${want} J (Joule ${(joule / (E * MEV) * 100).toFixed(1)} %)`);
  }
});
test('the pulse\'s tail decays at the network\'s slowest rate, linearised about the rest (within 1 %)', () => {
  for (const o of [{}, { tbase: 12 }, { wire: 3000 }]) {
    const p = P(o), r = model.rest(p), G = p.clamp * 1e-9, Cp = p.wire * 1e-12;
    // the Jacobian, from the network's equations (README), at the rest
    const u = (C.B_FIELD * r.V) / r.Te ** 1.5; // the field's share of −ln R
    const dlnR = (1.5 * u - 0.5 * Math.sqrt(p.t0 / r.Te)) / r.Te, Ce = C.GAMMA_E * r.Te, Cc = model.capacity(p.side, r.Tc), Ct = C.C_PTFE * r.Tt;
    const Ge = 5 * C.G_EP * r.Te ** 4, Gc = 5 * C.G_EP * r.Tc ** 4, J = r.V ** 2 / r.R;
    const A = [
      [(-1 / C.RL - (1 + u) / r.R) / Cp, (r.V / r.R) * dlnR / Cp, 0, 0],
      [((2 + u) * r.V / r.R) / Ce, (-J * dlnR - Ge) / Ce, Gc / Ce, 0],
      [0, Ge / Cc, (-Gc - G) / Cc, G / Cc],
      [0, 0, G / Ct, (-2 * G) / Ct],
    ];
    // its eigenvalues: the characteristic polynomial (Faddeev–LeVerrier), then its roots (Durand–Kerner)
    const mul = (X, Y) => X.map((row, i) => row.map((_, j) => row.reduce((t, _v, k) => t + X[i][k] * Y[k][j], 0)));
    const I = A.map((row, i) => row.map((_, j) => +(i === j)));
    let M = I.map((r_) => r_.slice()), c = [1];
    for (let k = 1; k <= 4; k++) {
      const AM = mul(A, M), ck = -AM.reduce((t, row, i) => t + row[i], 0) / k;
      c.push(ck); M = AM.map((row, i) => row.map((v, j) => v + ck * I[i][j]));
    }
    // roots of the monic polynomial in λ/scale
    const scale = Math.abs(A[0][0]);
    const cs = c.map((ci, k) => ci / scale ** k);
    const evalP = (z) => cs.reduce((acc, ci) => ({ re: acc.re * z.re - acc.im * z.im + ci, im: acc.re * z.im + acc.im * z.re }), { re: 0, im: 0 });
    let roots = [0, 1, 2, 3].map((k) => ({ re: 0.4 * Math.cos(k + 0.3), im: 0.9 * Math.sin(k + 0.3) }));
    for (let it = 0; it < 2000; it++) {
      roots = roots.map((z, i) => {
        let d = { re: 1, im: 0 };
        roots.forEach((w, j) => { if (j !== i) { const a = z.re - w.re, b = z.im - w.im; d = { re: d.re * a - d.im * b, im: d.re * b + d.im * a }; } });
        const pz = evalP(z), den = d.re ** 2 + d.im ** 2;
        return { re: z.re - (pz.re * d.re + pz.im * d.im) / den, im: z.im - (pz.im * d.re - pz.re * d.im) / den };
      });
    }
    const slowest = Math.max(...roots.map((z) => z.re * scale)); // the least negative
    // the tail, 20 to 40 s after a small pulse
    const tr = model.train(p, 0.01, 0, 0.02, 2000, { sub: 8 }), x = Array.from(tr.V, (v) => r.V - v);
    const got = Math.log(x[1999] / x[999]) / (1000 * 0.02);
    assert.ok(Math.abs(got / slowest - 1) < 0.01, `${JSON.stringify(o)}: ${got.toFixed(4)}/s against ${slowest.toFixed(4)}/s`);
  }
});
// CUORE's own (arXiv:2510.25720, §4.3): 50–200 ms from 10 to 90 %, 500 ms–1 s from 90 to 30 %, at 11 to 15 mK
test('the pulse is CUORE\'s: at 12 mK its rise and fall are in the ranges CUORE gives, its voltage about a quarter of its 400 µV per MeV', () => {
  const p = pulse(P({ tbase: 12 }), 2.615); // the ²⁰⁸Tl line
  assert.ok(p.rise > 0.05 && p.rise < 0.2, `rise ${(p.rise * 1e3).toFixed(0)} ms`);
  assert.ok(p.fall > 0.5 && p.fall < 1, `fall ${(p.fall * 1e3).toFixed(0)} ms`);
  const perMeV = p.peak / 2.615;
  assert.ok(perMeV > 80e-6 && perMeV < 130e-6, `${(perMeV * 1e6).toFixed(0)} µV/MeV`);
});
test('saturation: none to speak of in CUORE\'s crystal at 10 mK; in 1.5 cm at 20 mK a 50 MeV pulse has under half the voltage per MeV, and falls slower', () => {
  const small = pulse(P(), 1), big = pulse(P(), 50);
  assert.ok(Math.abs(big.peak / 50 / small.peak - 1) < 0.02, `${(big.peak / 50 * 1e6).toFixed(0)} against ${(small.peak * 1e6).toFixed(0)} µV/MeV`);
  const hot = P(PRESETS.find((p) => p.name.startsWith('50 MeV')).p), a = pulse(hot, 1), b = pulse(hot, 50);
  assert.ok(b.peak / 50 < 0.5 * a.peak && b.fall > 1.5 * a.fall, `${(b.peak / 50 * 1e6).toFixed(0)} against ${(a.peak * 1e6).toFixed(0)} µV/MeV, fall ${b.fall} against ${a.fall} s`);
  const centroid = (vel) => { let n = 0, d = 0; const x = render(57, hot, vel, 0.6); for (let h = 1; h <= 80; h++) { const f = h * tunedFreq(hot, 57), t = tone(x, f, 9600, 28800); n += f * t; d += t; } return n / d; };
  const soft = centroid(0.1), hard = centroid(1);
  assert.ok(hard < 0.92 * soft, `a hard key is mellower: its harmonics' mean ${hard.toFixed(0)} Hz against ${soft.toFixed(0)}`);
  const tiny = pulse(P(), 0.001), smaller = pulse(P(), 0.0001);
  assert.ok(Math.abs(tiny.peak / smaller.peak / 10 - 1) < 1e-3, 'small pulses are in proportion');
});
test('the heat sink: at 14 mK a pulse falls three times slower than at 10, at 20 it is a seventh as big; at 8 mK it falls fast', () => {
  const p10 = pulse(P(), 2.528), p14 = pulse(P({ tbase: 14 }), 2.528), p20 = pulse(P({ tbase: 20 }), 2.528), p8 = pulse(P({ tbase: 8 }), 2.528), r8 = model.rest(P({ tbase: 8 }));
  assert.ok(p14.fall > 2.8 * p10.fall, `14 mK falls in ${(p14.fall * 1e3).toFixed(0)} ms`);
  assert.ok(p20.peak < p10.peak / 6, `20 mK: ${(p20.peak * 1e6).toFixed(1)} µV against ${(p10.peak * 1e6).toFixed(1)}`);
  assert.ok(r8.Te - r8.Tc > 2.5e-3, `8 mK: electrons ${((r8.Te - r8.Tc) * 1e3).toFixed(2)} mK above the crystal`);
  assert.ok(p8.fall < p10.fall / 2, `8 mK: ${(p8.fall * 1e3).toFixed(0)} ms`);
});
test('the hints: longer wires slow the rise, a smaller crystal gives more signal, firmer clips a quicker fall', () => {
  const p0 = pulse(P(), 2.528);
  assert.ok(pulse(P({ wire: 3000 }), 2.528).rise > 1.5 * p0.rise, 'wires');
  const small = pulse(P({ side: 3 }), 2.528);
  assert.ok(small.peak > 2 * p0.peak && small.fall < p0.fall, 'a 3 cm crystal');
  assert.ok(pulse(P({ clamp: 30 }), 2.528).fall < 0.6 * p0.fall, 'clips');
  // the bias: the gain grows, then falls
  const g = [0.5, 5, 30].map((bias) => pulse(P({ bias }), 0.1).peak);
  assert.ok(g[1] > g[0] && g[1] > g[2], `bias ${g.map((v) => (v * 1e6).toFixed(1)).join(', ')} µV`);
});

console.log('engine');
test('every key sounds its heater\'s rate: the fundamental on the note (within 0.5 ¢), in the keyboard\'s tuning too', () => {
  for (const [o, keys] of [[{}, [33, 45, 57, 69, 81, 93]], [{ pitch: 1, temperament: 2 }, [40, 64, 76]]]) {
    for (const k of keys) {
      const f = tunedFreq(P(o), k), x = render(k, P(o), 0.7, 1.2);
      const got = peak(x, f, 9600, 9600 + 32768);
      assert.ok(Math.abs(cents(got, f)) < 0.5, `key ${k}: ${got.toFixed(3)} Hz against ${f.toFixed(3)}`);
    }
  }
});
// The engine averages the voltage about each sample under a cubic B-spline: four averages over a
// sample's length, one after another, which is how it is worked out here, at eight points a sample,
// on the model stepped as the engine steps it (twice a sample) and straight lines between. Then the offset and the output's DC block, two 5 Hz high-passes at A0.
test('the engine plays the model: A0\'s first pulse is the model\'s, sped up 1,320 times, through the averaging and the gain', () => {
  const p = P(), S = p.periodA4 * 440, m = 8, N = 200, x = render(21, p, 1, 0.03).map((v) => v / keyPan(21)[0]); // the left channel, its pan undone
  const r = model.rest(p), tr = model.train(p, p.energy, 0, S / FS / 2, 2 * N, { sub: 1 });
  const half = [0, ...Array.from(tr.V, (v) => (p.gain * (r.V - v)) / C.ADC_FULL)];
  let u = [...new Array(4 * m - 1).fill(0), ...Array.from({ length: m * N }, (_, i) => { const t = (2 * i) / m, j = Math.floor(t); return half[j] + (half[j + 1] - half[j]) * (t - j); })]; // from 4m − 1 points before the pulse
  for (let k = 0; k < 4; k++) u = u.slice(0, u.length - m).map((_, j) => { let t = (u[j] + u[j + m]) / 2; for (let i = 1; i < m; i++) t += u[j + i]; return t / m; });
  const R = Math.exp((-2 * Math.PI * 5) / FS), want = [];
  let off = 0, x1 = 0, y1 = 0;
  for (let i = 0; i < N - 4; i++) { // sample i is centred on the start of the one before: point 8(i − 1), and u's j is centred on j − (4m − 1) + 2m
    const v = u[m * (i - 1) + 2 * m - 1] ?? 0;
    off += (1 - R) * (v - off);
    y1 = v - off - x1 + R * y1; x1 = v - off; want.push(y1);
  }
  const top = Math.max(...want);
  let worst = 0;
  for (let i = 0; i < want.length; i++) worst = Math.max(worst, Math.abs(x[i] - want[i]));
  assert.ok(worst < 0.02 * top, `worst ${worst.toExponential(2)} against a peak of ${top.toFixed(4)}`);
});
// A train of equal pulses at a steady rate has nothing but the rate's harmonics in it. A pulse read
// at one instant a sample comes out as high as where it landed, which is noise between them.
test('pulses shorter than a sample don\'t alias: what is off the harmonics is 20 dB under them, on every preset', () => {
  for (const { name, p } of PRESETS) for (const k of [57, 81]) {
    const f = tunedFreq(P(p), k), x = render(k, P(p), 0.7, 1.1), a = 24000, n = 24000;
    let all = 0, on = 0, w2 = 0;
    for (let i = 0; i < n; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); all += (h * x[a + i]) ** 2; w2 += h * h; }
    for (let h = 1; h * f < FS / 2; h++) on += (tone(x, h * f, a, a + n) / (n / 2)) ** 2 * 2;
    const off = 10 * Math.log10(Math.max(1e-9, all / w2 / on - 1));
    assert.ok(off < -20, `${name}, key ${k}: ${off.toFixed(1)} dB`);
  }
});
test('the high keys\' pulses pile up, and the offset keeps them on the digitiser\'s scale: C7 and C8 sound at 50 MeV, from their start', () => {
  for (const k of [96, 108]) {
    const x = render(k, P({ energy: 50 }), 1, 0.5), soft = render(k, P({ energy: 5 }), 1, 0.5);
    for (const [a, b] of [[960, 4800], [12000, 24000]]) assert.ok(rms(x, a, b) > 4 * rms(soft, a, b), `key ${k}, ${a / 48}–${b / 48} ms: ${rms(x, a, b).toFixed(4)} against ${rms(soft, a, b).toFixed(4)} at 5 MeV`);
  }
  // and the average itself comes and goes without a thump: the start is as loud as the note
  for (const k of [96, 108]) {
    const x = render(k, P(), 0.8, 0.6), d = 20 * Math.log10(rms(x, 0, 240) / rms(x, 19200, 28800));
    assert.ok(d < 5, `key ${k}: the first 5 ms ${d.toFixed(1)} dB over the note`);
  }
});
test('at the defaults the harmonics only fall, 6 dB by about 500 Hz; the “ah” rings in one band on every key', () => {
  const amp = (p, k, f) => { const f0 = tunedFreq(p, k), h = Math.max(1, Math.round(f / f0)); return 20 * Math.log10(tone(render(k, p, 0.7, 1), h * f0, 9600, 48000)); };
  const d = [55, 523, 1900, 4000].map((f) => amp(P(), 33, f));
  assert.ok(d[0] > d[1] && d[1] > d[2] && d[2] > d[3] && Math.abs(d[0] - d[1] - 6) < 1, d.map((v) => v.toFixed(1)).join(', '));
  const ah = P(PRESETS.find((p) => p.name.includes('“ah”')).p);
  for (const k of [33, 40, 45]) assert.ok(amp(ah, k, 850) > amp(ah, k, 200) + 9 && amp(ah, k, 850) > amp(ah, k, 1700) + 9, `key ${k}`);
});
test('velocity is the pulse\'s energy: half the velocity, about half the note', () => {
  const a = rms(render(57, P(), 1, 0.5), 4800), b = rms(render(57, P(), 0.5, 0.5), 4800);
  assert.ok(Math.abs(b / a - 0.5) < 0.06, `${(b / a).toFixed(3)}`);
});
test('the mod wheel warms the sink to 20 mK: the note fades', () => {
  const a = rms(render(57, P(), 0.7, 0.5), 4800), b = rms(render(57, P({ tbase: INSTRUMENT.modWheel.max }), 0.7, 0.5), 4800);
  assert.ok(b < a / 4, `${(b / a).toFixed(3)}`);
});
test('the pitch wheel bends the heater: +1 is two semitones up', () => {
  const f = tunedFreq(P(), 57) * 2 ** (2 / 12), x = render(57, P(), 0.7, 1.2, { events: [[0, (e) => e.handle?.({ type: 'bend', value: 1 })]] });
  const got = peak(x, f, 14400, 14400 + 32768);
  assert.ok(Math.abs(cents(got, f)) < 1, `${got.toFixed(2)} Hz against ${f.toFixed(2)}`);
});
test('a let-go key\'s heater stops and its last pulse drains away: silent and freed', () => {
  for (const k of [21, 57, 96]) {
    const x = render(k, P(), 1, 1, { off: 0.4 });
    // (a high key's pulses pile up and warm the crystal: the output's DC block lets that go as
    // a slow subsonic swell)
    const tail = Math.max(...Array.from(x.subarray(Math.round(0.7 * FS)), Math.abs));
    assert.ok(tail < 1e-3, `key ${k}: ${tail} 0.3 s after`);
    assert.equal(x.engine.voiceCount(), 0, `key ${k}: still sounding`);
  }
});
test('Space keeps the heaters firing until the pedal comes up', () => {
  const x = render(57, P(), 0.7, 1.2, { off: 0.1, events: [[0, (e) => e.setSustain(true)], [0.8, (e) => e.setSustain(false)]] });
  assert.ok(rms(x, Math.round(0.5 * FS), Math.round(0.75 * FS)) > 0.3 * rms(x, 2400, Math.round(0.1 * FS)), 'it plays on');
  assert.ok(rms(x, Math.round(1 * FS)) < 1e-4 && x.engine.voiceCount() === 0, 'and stops');
});
test('every preset, and the extremes, on every octave: finite, and a chord stays under 1', () => {
  const sets = [...PRESETS.map((p) => P(p.p)), P({ tbase: 7, bias: 30, t0: 9, wire: 50, energy: 50 }), P({ tbase: 20, bias: 0.2, t0: 5, side: 10, clamp: 1 }), P({ tbase: 7, bias: 30, t0: 5, wire: 10000, energy: 50, side: 1 }), P({ periodA4: 0.05 }), P({ periodA4: 570, side: 1, clamp: 100 })];
  for (const p of sets) {
    const e = new CuoreEngine(FS), bL = new Float32Array(128), bR = new Float32Array(128);
    e.setParams(p);
    for (const k of [21, 45, 69, 93, 108]) e.noteOn(k, 1);
    for (let b = 0; b < 150; b++) { e.process(bL, bR, 128); assert.ok(bL.every(Number.isFinite) && bR.every(Number.isFinite), `NaN with ${JSON.stringify(p).slice(0, 80)}`); }
  }
  let pk = 0;
  const x = render([48, 52, 55, 60], P(), 1, 1);
  for (const v of x) pk = Math.max(pk, Math.abs(v));
  assert.ok(pk > 0.05 && pk < 1, `peak ${pk}`);
});
// Moved with a key held, Doping changes the thermistor under a crystal at the old rest: hundreds of
// times the resistance at 9 K, so C_p charges, the Joule heat can outgrow the coupling to the
// crystal, and the electrons run away until the capacitor drains. A step that took that growth as
// stiff decay cooled them instead, and the note went to NaN (found by fuzzing).
test('a held key rides Doping moved a long way, 5 to 9 K and back: finite, then as a key struck there', () => {
  for (const [from, to] of [[7.04, 9], [9, 7.04], [5, 9], [9, 5]]) {
    const x = render(93, P({ t0: from }), 0.9, 1.2, { events: [[0.05, (e) => e.setParams(P({ t0: to }))]] });
    assert.ok(x.every(Number.isFinite), `${from} → ${to} K: NaN`);
    const fresh = render(93, P({ t0: to }), 0.9, 1.2), a = Math.round(0.7 * FS), d = 20 * Math.log10(rms(x, a) / rms(fresh, a));
    assert.ok(Math.abs(d) < 1, `${from} → ${to} K: ${d.toFixed(2)} dB from a key struck at ${to} K`);
  }
});
// A big pulse in a 1 cm crystal, at a long heater period (a sample is seconds of the crystal's
// time): the shortest step the halving reaches still overshoots, and is kept in the physical range.
test('a 1 cm crystal, 55 MeV pulses and long periods: finite on every key', () => {
  const e = new CuoreEngine(44100), bL = new Float32Array(128), bR = new Float32Array(128);
  e.setParams(P({ side: 1.06, energy: 36.8, periodA4: 300 }));
  e.handle({ type: 'pressure', key: -1, value: 0.67 }); // 36.8 MeV × 0.9 × 1.67: 55 MeV
  for (const k of [21, 60, 92, 97, 104, 108]) e.noteOn(k, 0.9);
  for (let b = 0; b < 1500; b++) { e.process(bL, bR, 128); assert.ok(bL.every(Number.isFinite) && bR.every(Number.isFinite), `NaN at block ${b}`); }
});
test('Slide: a note\'s slide before its strike is its own thermistor\'s bias, sample for sample as the knob there; a key beside it keeps the knob\'s', () => {
  const run = (o, slides = []) => {
    const e = new CuoreEngine(FS); e.setParams(P(o));
    for (const [key, value] of slides) e.handle({ type: 'slide', key, value });
    e.noteOn(60, 0.8); e.noteOn(67, 0.8);
    const n = Math.round(1.5 * FS), L = new Float32Array(n), R = new Float32Array(n), b = new Float32Array(128), c = new Float32Array(128);
    for (let s = 0; s < n; s += 128) { e.process(b, c, 128); L.set(b.subarray(0, Math.min(128, n - s)), s); R.set(c.subarray(0, Math.min(128, n - s)), s); }
    return { L, R };
  };
  const solo = (o, slides = []) => {
    const e = new CuoreEngine(FS); e.setParams(P(o));
    for (const [key, value] of slides) e.handle({ type: 'slide', key, value });
    e.noteOn(60, 0.8);
    const n = Math.round(1.5 * FS), L = new Float32Array(n), b = new Float32Array(128), c = new Float32Array(128);
    for (let s = 0; s < n; s += 128) { e.process(b, c, 128); L.set(b.subarray(0, Math.min(128, n - s)), s); }
    return L;
  };
  assert.deepEqual(solo({}, [[60, 12]]), solo({ bias: 12 }), 'slid to 12 V as the knob at 12 V');
  assert.notDeepEqual(solo({}, [[60, 12]]), solo({}), 'and not as at 5 V');
  assert.deepEqual(run({}, [[61, 12]]), run({}), 'another key\'s slide');
  assert.deepEqual(solo({}, [[60, DEFAULTS.bias]]), solo({}), 'slid to the knob\'s own bias');
});
test('CPU: ten crystals render 5 times faster than real time', () => {
  const e = new CuoreEngine(FS), bL = new Float32Array(128), bR = new Float32Array(128);
  e.setParams(P());
  for (let i = 0; i < 10; i++) e.noteOn(36 + 5 * i, 0.7);
  for (let b = 0; b < 400; b++) e.process(bL, bR, 128); // V8's optimising tier
  const t0 = performance.now();
  for (let b = 0; b < 375 * 2; b++) e.process(bL, bR, 128);
  const ms = performance.now() - t0;
  assert.ok(ms < 400, `${ms.toFixed(0)} ms for 2 s`);
});

// What the Quality setting trims (the README says it): fewer crystals at once, and fewer steps a
// sample (8 at most at High, 2 at Medium, 1 at Low).
test('Quality: past 24 crystals at Medium and 12 at Low the oldest\'s heater stops; Medium plays the defaults as High, Low within a few per cent', () => {
  const bL = new Float32Array(128), bR = new Float32Array(128);
  for (const [quality, cap] of [['high', 36], ['medium', 24], ['low', 12]]) {
    const e = new CuoreEngine(FS);
    e.setQuality(quality); e.setParams(P());
    for (let i = 0; i < 36; i++) { e.noteOn(36 + i, 0.7); for (let b = 0; b < 4; b++) e.process(bL, bR, 128); }
    for (let b = 0; b < 100; b++) e.process(bL, bR, 128);
    assert.equal(e.voiceCount(), cap, `${quality}: crystals sounding`);
  }
  const hi = render(57, P(), 0.7, 0.5), med = render(57, P(), 0.7, 0.5, { quality: 'medium' }), lo = render(57, P(), 0.7, 0.5, { quality: 'low' });
  assert.ok(hi.every((v, i) => v === med[i]), 'Medium is High at the defaults');
  const d = 20 * Math.log10(rms(lo, 4800) / rms(hi, 4800)), f = tunedFreq(P(), 57);
  assert.ok(Math.abs(d) < 1 && Math.abs(cents(peak(lo, f, 4800, 20000), f)) < 0.5, `Low: ${d.toFixed(2)} dB`);
  const slow = render(57, P({ periodA4: 10 }), 0.7, 0.3), slowMed = render(57, P({ periodA4: 10 }), 0.7, 0.3, { quality: 'medium' });
  assert.ok(!slow.every((v, i) => v === slowMed[i]), 'at a larger speed-up Medium takes fewer steps');
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
