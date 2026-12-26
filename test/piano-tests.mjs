// Physics + engine checks. Run: node test/piano-tests.mjs
// Both are the C++ (native/instruments/piano), built as WebAssembly: the model through piano-wasm.js.
import assert from 'node:assert/strict';
import { genEig } from '../shared/linalg.js';
import { keyFreq } from '../shared/dsp.js';
import { MATERIALS } from '../piano/src/materials.js';
import { DEFAULTS } from '../piano/src/params.js';
import { INSTRUMENT } from '../piano/src/piano-instrument.js';
import { wasmModel } from '../piano/src/piano-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { fft } from '../tools/audio-util.mjs';

const PianoEngine = await loadEngine(INSTRUMENT);
const { keyModel, sectionProps } = await wasmModel();
// A key's string model and voice data (keyModel caches only the latest version of a key, so
// these return what was asked for when it was asked).
const computeKeyModel = (key, P, fs) => keyModel(key, P, fs).model;
const voiceData = (key, P, fs = FS) => keyModel(key, P, fs).data;
// The bridge's admittance at the default setting (piano-model.h), for the closed-form decay.
const BRIDGE_G = 6e-4;

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real[- ]time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); }
  catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const rel = (a, b) => Math.abs(a - b) / Math.abs(b);

console.log('linear algebra');
test('generalized eigenproblem residual', () => {
  const n = 60;
  let seed = 1;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
  const A = new Float64Array(n * n), Bm = new Float64Array(n * n);
  const G1 = Array.from({ length: n * n }, rnd), G2 = Array.from({ length: n * n }, rnd);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    let a = 0, b = 0;
    for (let k = 0; k < n; k++) { a += G1[i * n + k] * G1[j * n + k]; b += G2[i * n + k] * G2[j * n + k]; }
    A[i * n + j] = a; Bm[i * n + j] = b + (i === j ? n : 0);
  }
  const { lambda, X } = genEig(A, Bm, n);
  let worst = 0;
  for (let c = 0; c < n; c++) for (let i = 0; i < n; i++) {
    let kx = 0, mx = 0;
    for (let j = 0; j < n; j++) { kx += A[i * n + j] * X[j * n + c]; mx += Bm[i * n + j] * X[j * n + c]; }
    worst = Math.max(worst, Math.abs(kx - lambda[c] * mx));
  }
  for (let c = 1; c < n; c++) assert.ok(lambda[c] >= lambda[c - 1]);
  assert.ok(worst < 1e-9, `residual ${worst}`);
});

console.log('string physics');
test('C4 steel wire: tuned, B ≈ 4e-4, tension ≈ 700 N', () => {
  const m = computeKeyModel(60, P(), FS);
  assert.ok(rel(m.info.f1, keyFreq(60)) < 1e-9);
  assert.ok(m.info.B1 > 3e-4 && m.info.B1 < 6e-4, `B=${m.info.B1}`);
  assert.ok(m.T > 600 && m.T < 800, `T=${m.T}`);
  assert.ok(m.info.strengthRatio < 0.6);
});

test('square / triangle are isotropic; ribbon is not', () => {
  for (const shape of ['round', 'square', 'triangle']) {
    const s = sectionProps(shape, 1e-6, 1);
    assert.ok(rel(s.I1, s.I2) < 1e-12, shape);
  }
  const r = sectionProps('ribbon', 1e-6, 12);
  assert.ok(r.I2 / r.I1 > 140 && r.I2 / r.I1 < 150);
  // equal-area bending stiffness relative to round: square 4π/12, triangle 2π/(3√3)
  const c = sectionProps('round', 1e-6).I1;
  assert.ok(rel(sectionProps('square', 1e-6).I1 / c, (4 * Math.PI) / 12) < 1e-9);
  assert.ok(rel(sectionProps('triangle', 1e-6).I1 / c, (2 * Math.PI) / (3 * Math.sqrt(3))) < 1e-9);
});

test('torsion: c_θ² = GJ/(ρIp) + c_T²', () => {
  const m = computeKeyModel(60, P({ shape: 'ribbon', aspect: 20 }), FS);
  const s = m.sec, mat = MATERIALS.steel;
  const cT2 = m.T / (mat.rho * s.A);
  const expect = Math.sqrt(1 + (mat.G * s.J) / (mat.rho * s.Ip) / cT2);
  // fam1 includes a tiny stiffness term, so compare against its string-only value
  const ratio = m.info.cTheta / Math.sqrt(cT2);
  assert.ok(rel(ratio, expect) < 1e-9);
  assert.ok(m.info.torsionRatio > 1 && m.info.torsionRatio < 2.5, `ratio ${m.info.torsionRatio}`);
});

for (const shape of ['round', 'ribbon']) {
  test(`Ritz (taper→0) matches closed form: ${shape}`, () => {
    const base = P({ shape, aspect: 10, offset: 0.5, roll: 30 });
    const a = computeKeyModel(48, base, FS);
    const b = computeKeyModel(48, { ...base, taper: 2e-4 }, FS);
    for (let f = 0; f < 3; f++) {
      const fa = a.families[f], fb = b.families[f];
      const nn = Math.min(30, fa.n, fb.n);
      for (let n = 0; n < nn; n++) {
        assert.ok(rel(fb.omega[n], fa.omega[n]) < 2e-4, `fam${f} ω[${n}] ${fb.omega[n]} vs ${fa.omega[n]}`);
        const scale = Math.max(...fa.phiH.slice(0, nn).map(Math.abs));
        assert.ok(Math.abs(Math.abs(fb.phiH[n]) - Math.abs(fa.phiH[n])) < 2e-3 * scale, `fam${f} φh[${n}]`);
        if (n < 15) assert.ok(rel(Math.abs(fb.bridge[n]), Math.abs(fa.bridge[n])) < 2e-2, `fam${f} bridge[${n}] ${fb.bridge[n]} vs ${fa.bridge[n]}`);
      }
    }
  });
}

test('tapered ("triangular") ribbon stays in tune, partials go inharmonic', () => {
  for (const key of [33, 60, 90]) {
    const m = computeKeyModel(key, P({ shape: 'ribbon', aspect: 12, taper: 0.9 }), FS);
    assert.ok(m.info.tuned);
    assert.ok(rel(m.info.f1, keyFreq(key)) < 1e-6, `key ${key}: f1=${m.info.f1}`);
  }
  const m = computeKeyModel(48, P({ shape: 'ribbon', aspect: 12, taper: 0.9 }), FS);
  const r2 = m.families[0].omega[1] / m.families[0].omega[0];
  assert.ok(Math.abs(r2 - 2) > 0.01, `f2/f1 = ${r2}`);
});

test('tapered ribbon: the hammer’s lever is the half-width where it strikes', () => {
  for (const taper of [-0.9, 0.9]) {
    const p = P({ shape: 'ribbon', aspect: 12, taper, offset: 1, unisons: 1 });
    const m = computeKeyModel(60, p, FS), vd = voiceData(60, p);
    const local = m.secAt(m.xh).lever, famT = m.families[2];
    assert.ok(Math.abs(local / m.sec.lever - 1) > 0.3, 'taper should change the width under the hammer');
    const i = vd.famId.indexOf(2);
    assert.ok(rel(vd.w[i], local * famT.phiH[0]) < 1e-12, `w ${vd.w[i]} vs ${local * famT.phiH[0]}`);
  }
});

test('edge-on ribbon: no oscillators for the family the hammer cannot reach', () => {
  const p = P({ shape: 'ribbon', aspect: 12, roll: 90 });
  const vd = voiceData(60, p);
  assert.ok(!vd.famId.includes(0), 'easy-axis family should be dropped');
  let wmax = 0;
  for (let i = 0; i < vd.n; i++) wmax = Math.max(wmax, Math.abs(vd.w[i]));
  for (let i = 0; i < vd.n; i++) if (vd.idx[i] === 0) assert.ok(Math.abs(vd.w[i]) > 1e-3 * wmax, `mode ${i} has weight ${vd.w[i]}`);
});

console.log('engine');
function render(key, params, seconds, vel = 2.5) {
  const { model: m, data: vd, packed } = keyModel(key, params, FS);
  const eng = new PianoEngine(FS);
  eng.setParams(params);
  const n = Math.round(seconds * FS), L = new Float32Array(n), R = new Float32Array(n);
  const bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const v = eng.noteOn(key, vel, packed);
  let contactMs = null;
  for (let s = 0; s < n; s += bl) {
    eng.process(bL, bR, bl);
    L.set(bL.subarray(0, Math.min(bl, n - s)), s);
    R.set(bR.subarray(0, Math.min(bl, n - s)), s);
    if (contactMs === null && !v.hammerOn) contactMs = (v.contactSamples / FS) * 1000;
  }
  return { L, R, v, m, vd, contactMs, eng };
}

// Hann-windowed Goertzel magnitude² of x at frequency f
function goertzel(x, f, a = 0, b = x.length) {
  const w = (2 * Math.PI * f) / FS, N = b - a;
  let re = 0, im = 0;
  for (let i = 0; i < N; i++) {
    const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
    re += h * x[a + i] * Math.cos(w * i);
    im -= h * x[a + i] * Math.sin(w * i);
  }
  return re * re + im * im;
}
// spectral peak near f: coarse scan ±3 %, then golden-section refinement
function peakFreqNear(x, f) {
  let best = 0, bestF = f;
  const step = f * 0.0005;
  for (let ff = f * 0.97; ff <= f * 1.03; ff += step) {
    const g = goertzel(x, ff);
    if (g > best) { best = g; bestF = ff; }
  }
  let lo = bestF - step, hi = bestF + step;
  const gr = (Math.sqrt(5) - 1) / 2;
  while (hi - lo > f * 1e-7) {
    const a = hi - gr * (hi - lo), b = lo + gr * (hi - lo);
    if (goertzel(x, a) > goertzel(x, b)) hi = b; else lo = a;
  }
  return 0.5 * (lo + hi);
}
const cents = (a, b) => 1200 * Math.log2(a / b);

test('C4 strike: finite, plausible contact time, in tune', () => {
  // tuning is checked on the linear string (tension modulation starts a hard note sharp: below)
  const r = render(60, P({ kc: false }), 1.5);
  let pk = 0;
  for (const s of r.L) { assert.ok(Number.isFinite(s)); pk = Math.max(pk, Math.abs(s)); }
  assert.ok(pk > 1e-3 && pk < 5, `peak ${pk}`);
  assert.ok(r.contactMs > 0.5 && r.contactMs < 6, `contact ${r.contactMs} ms`);
  // two unison strings tuned ±0.4 ¢: the heard pitch lies between them
  const c2 = cents(peakFreqNear(r.L.subarray(4800, 4800 + 32768), keyFreq(60)), keyFreq(60));
  assert.ok(Math.abs(c2) < 0.4, `${c2} ¢`);
  // one string, its sideways swing tuned with the other (a cent apart, it leans on the peak by a
  // tenth of a cent): the engine reproduces the model's tuning to a few hundredths of a cent
  const one = render(60, P({ unisons: 1, kc: false, polDetune: 0 }), 1.5);
  const c1 = cents(peakFreqNear(one.L.subarray(4800, 4800 + 32768), keyFreq(60)), keyFreq(60));
  assert.ok(Math.abs(c1) < 0.05, `${c1} ¢`);
  console.log(`        peak ${pk.toFixed(3)}, contact ${r.contactMs.toFixed(2)} ms, Fmax ${r.v.Fmax.toFixed(1)} N, modes ${r.vd.n}; pitch ${c2.toFixed(3)} ¢ (one string ${c1.toFixed(3)} ¢)`);
});

test('the keyboard’s tuning: at A = 415 Hz C4 sounds 415/440 of its pitch; in ¼-comma meantone E4 lies −3.42 ¢ and C4 +10.26 ¢ from equal temperament', () => {
  // one string, no tension modulation: the engine's pitch is the model's to a few hundredths of a cent
  const one = { unisons: 1, kc: false, polDetune: 0 };
  const at = (key, o, f) => peakFreqNear(render(key, P({ ...one, ...o }), 1.5).L.subarray(4800, 4800 + 32768), f);
  const c415 = cents(at(60, { pitch: 415 }, keyFreq(60) * 415 / 440), keyFreq(60) * 415 / 440);
  assert.ok(Math.abs(c415) < 0.05, `A = 415 Hz: C4 ${c415} ¢ from 415/440 of its pitch`);
  // ¼-comma meantone on C, A kept at 440: E is a fifth's narrowing above E.T. (q − 700), C 2100 − 3q
  const q = 1200 * Math.log2(3 / 2) - 300 * Math.log2(81 / 80);
  for (const [key, want] of [[64, q - 700], [60, 2100 - 3 * q]]) {
    const c = cents(at(key, { temperament: 'meantone' }, keyFreq(key)), keyFreq(key)) - want;
    assert.ok(Math.abs(c) < 0.05, `meantone: key ${key} ${c} ¢ from ${want.toFixed(2)} ¢`);
  }
  assert.ok(Math.abs(computeKeyModel(64, P({ temperament: 'meantone' }), FS).info.f0 / keyFreq(64) - 2 ** ((q - 700) / 1200)) < 1e-12, 'the model’s f0');
});

test('bridge losses: measured decay of partials n = 1…30 is G(T + EIk²)/L', () => {
  // one string, its own losses off, linear, struck on a flat face (which swings one way only: a round
  // string's sideways swing decays more slowly): every partial decays only into the bridge
  const p = P({ shape: 'ribbon', aspect: 2, unisons: 1, lossLow: 1e-6, lossHigh: 1e-6, bridge: 2, kc: false });
  const r = render(60, p, 2.6);
  const E = MATERIALS.steel.E, I = r.m.sec.I1, W = Math.round(0.2 * FS), t1 = Math.round(0.3 * FS), t2 = Math.round(2.3 * FS);
  const rows = [];
  for (const n of [1, 5, 20, 30]) {
    const f = r.vd.freq[n - 1], kk = (n * Math.PI) / r.m.L;
    const expect = (BRIDGE_G * 2 * (r.m.T + E * I * kk * kk)) / r.m.L;
    const sigma = Math.log(goertzel(r.L, f, t1, t1 + W) / goertzel(r.L, f, t2, t2 + W)) / (2 * 2.0);
    assert.ok(rel(sigma, expect) < 0.01, `n=${n} (${f.toFixed(0)} Hz): σ ${sigma.toFixed(4)} vs ${expect.toFixed(4)}`);
    rows.push(`n=${n} ${(100 * (sigma / expect - 1)).toFixed(2)} %`);
  }
  console.log(`        σ measured vs closed form: ${rows.join(', ')}`);
});

// The fundamental's level (dB re its first) after `at` seconds, through a Hann window of w s
const envelope = (x, f, at, w = 0.25) => { const l = at.map((t) => 10 * Math.log10(goertzel(x, f, Math.round((t + 0.02) * FS), Math.round((t + 0.02 + w) * FS)))); return l.map((v) => v - l[0]); };

test('one string falls in two stages, as Weinreich’s single E♭4 string did (Five Lectures on the Acoustics of the Piano, 1990, Figs. 1 and 2)', () => {
  // read off his Fig. 1, the fundamental's sound level from the strike on: 7.6 dB/s, then 1.9
  const at = [0, 1, 2, 3, 4, 5, 6, 8, 10], fig1 = [0, -7.5, -15, -21.7, -25.9, -28.7, -30.3, -34.4, -37.7];
  const one = (o = {}) => envelope(render(63, P({ unisons: 1, ...o }), 10.4).L, keyFreq(63), at);
  const got = one();
  got.forEach((v, i) => assert.ok(Math.abs(v - fig1[i]) < 3.5, `after ${at[i]} s: ${v.toFixed(1)} dB, measured ${fig1[i]}`));
  const prompt = -got[1], tail = (got[6] - got[8]) / 4;
  assert.ok(prompt > 7 && prompt < 9 && tail < prompt / 3, `prompt ${prompt.toFixed(1)} dB/s, tail ${tail.toFixed(1)}`);
  // the tail, run back to the strike, starts 19 dB (Fig. 1) or 22 (Fig. 2) under the attack
  const start = got[6] + 6 * tail;
  assert.ok(start > -24 && start < -16, `the tail from ${start.toFixed(1)} dB`);
  // what makes it is the sideways swing: let the bridge take that as fast, and the string falls straight
  const same = one({ bridgeH: 1 });
  assert.ok(same[6] < got[6] - 10, `with the bridge giving sideways as well: ${same[6].toFixed(1)} dB after 6 s`);
  // a flat ribbon's other way of swinging is far off in pitch: its string falls in one straight line
  const flat = one({ shape: 'ribbon', aspect: 12 });
  assert.ok(Math.abs((flat[5] - flat[3]) / 2 - (flat[3] - flat[1]) / 2) < 0.3 && flat[5] < got[5] - 10, `ribbon: ${flat.map((v) => v.toFixed(1)).join(' ')}`);
  console.log(`        E♭4: ${got.map((v) => v.toFixed(1)).join(' ')} dB after ${at.join(' ')} s; measured ${fig1.join(' ')}; ribbon ${flat[5].toFixed(1)} after 5 s`);
});

test('one string’s two ways of swinging, coupled at the bridge: the engine follows the amplitude equations', () => {
  // Weinreich's: a = (up and down, sideways), ȧ = (iΩ − σ)a − g[(e·a)e + h(s·a)s], e = (1, tan λ), s = (0, 1), the
  // blow along (cos λ, −sin λ), λ = 0.27 (piano-model.h LEAN); the vertical channel hears e·a
  const lean = 0.27, tan = Math.tan(lean);
  for (const [key, n, o] of [[60, 1, {}], [60, 3, { bridge: 3, bridgeH: 0.3, polDetune: 2 }], [40, 2, { polDetune: -1.5 }]]) {
    const p = P({ unisons: 1, kc: false, longi: 0, sympathy: 0, gainH: 0, ...o }), r = render(key, p, 4.4), m = r.m, B = (m.info.B1 * n * n);
    const g = (BRIDGE_G * p.bridge * m.T * (1 + B)) / m.L, w = 2 * Math.PI * r.vd.freq[n - 1], dw = w * (2 ** (p.polDetune / 1200) - 1), s = r.vd.sigma[n - 1];
    let a = [Math.cos(lean), 0, -Math.sin(lean), 0]; // Re, Im of each
    const rate = ([x, xi, y, yi]) => { const e = x + tan * y, ei = xi + tan * yi, h = g * p.bridgeH; return [-s * x - g * e, -s * xi - g * ei, -s * y - g * tan * e - h * y - dw * yi, -s * yi - g * tan * ei - h * yi + dw * y]; };
    const at = [0, 0.5, 1, 1.5, 2, 3, 4], dt = 1e-3, W = 0.25, theory = [];
    // the same Hann window over the envelope as over the sound (its middle at W/2)
    const env = [];
    for (let i = 0; i < 4.4 / dt; i++) {
      env.push([a[0] + tan * a[2], a[1] + tan * a[3]]);
      const k1 = rate(a), k2 = rate(a.map((v, j) => v + dt / 2 * k1[j]));
      a = a.map((v, j) => v + dt * k2[j]);
    }
    for (const t of at) { let re = 0, im = 0; const i0 = Math.round((t + 0.02) / dt), N = Math.round(W / dt); for (let i = 0; i < N; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N); re += h * env[i0 + i][0]; im += h * env[i0 + i][1]; } theory.push(10 * Math.log10(re * re + im * im)); }
    const got = envelope(r.L, w / (2 * Math.PI), at, W), want = theory.map((v) => v - theory[0]);
    // within 0.3 % of the attack (half a decibel at −25 dB; more in the dips where the two cancel)
    got.forEach((v, i) => assert.ok(Math.abs(10 ** (v / 20) - 10 ** (want[i] / 20)) < 0.003, `key ${key} partial ${n} after ${at[i]} s: ${v.toFixed(2)} dB, theory ${want[i].toFixed(2)}`));
  }
});

test('a string’s own losses: air (Stokes), and its material’s in tension and in bending; nylon’s and steel’s as measured (Woodhouse et al. 2012, Table I)', () => {
  // a bridge that gives a hundredth as much, one string: each partial's measured decay against the textbook's.
  // Stokes's drag on a cylinder (Fletcher & Rossing, The Physics of Musical Instruments, §2.13):
  // F = 2π²ρ f r² v (√2/M + 1/2M²), M = (r/2)√(2πf/ν), and σ = F/v ÷ 2μ; the loss factor of a stiff
  // string is Woodhouse's eq. (4), [Tη_F + EIη_B k²]/(T + EIk²), and σ = ωη/2
  const rho = 1.2, nu = 1.5e-5, rows = [];
  const own = (m, mat, n, f, etaF, etaB) => {
    const k = (n * Math.PI) / m.L, EI = mat.E * m.sec.I1, rad = m.sec.w / 2, M = (rad / 2) * Math.sqrt((2 * Math.PI * f) / nu);
    const air = (2 * Math.PI ** 2 * rho * f * rad * rad * (Math.SQRT2 / M + 1 / (2 * M * M))) / (2 * m.info.mu);
    return air + (Math.PI * f * (m.T * etaF + EI * etaB * k * k)) / (m.T + EI * k * k);
  };
  for (const [name, o, mat, etaF, etaB] of [['steel', {}, MATERIALS.steel, 8e-5, 4.5e-4], ['nylon', { material: 'nylon', gauge: 2.4 }, MATERIALS.nylon, 31e-5, 2.1e-2]]) {
    const r = render(60, P({ unisons: 1, bridge: 0.01, kc: false, longi: 0, polDetune: 0, ...o }), 0.9);
    for (const n of [1, 5, 12]) {
      const f = r.vd.freq[n - 1], W = Math.round(0.2 * FS), t1 = Math.round(0.05 * FS), t2 = Math.round((n === 12 && name === 'nylon' ? 0.25 : 0.65) * FS);
      const sigma = Math.log(goertzel(r.L, f, t1, t1 + W) / goertzel(r.L, f, t2, t2 + W)) / (2 * (t2 - t1) / FS), kk = (n * Math.PI) / r.m.L;
      const want = own(r.m, mat, n, f, etaF, etaB) + (0.01 * BRIDGE_G * (r.m.T + mat.E * r.m.sec.I1 * kk * kk)) / r.m.L; // and the bridge's hundredth
      assert.ok(rel(sigma, want) < 0.03, `${name} partial ${n}: σ ${sigma.toFixed(3)}, textbook ${want.toFixed(3)}`);
      rows.push(`${name} ${n}: ${sigma.toFixed(2)}`);
    }
  }
  // two E♭4 strings swinging against each other hardly move the bridge: Weinreich's fell at 1.6 dB/s
  // at first and 1.2 later (his Fig. 4), what the string loses by itself
  const eb = voiceData(63, P()).sigma[0] * 20 * Math.log10(Math.E);
  assert.ok(eb > 1.1 && eb < 1.7, `E♭4 by itself: ${eb.toFixed(2)} dB/s`);
  // a wound string: what C2 loses by itself must leave room for the soundboard's share in what Bensa
  // et al. (2003) measured on a grand, b₁ + b₃ω²: 0.25 s⁻¹ at its fundamental and 0.45 at its 20th partial
  const c2 = voiceData(36, P()).sigma;
  assert.ok(c2[0] > 0.05 && c2[0] < 0.5 * 0.25 && c2[19] < 1.2 * 0.45, `C2 by itself: ${c2[0].toFixed(3)}, 20th partial ${c2[19].toFixed(3)} s⁻¹`);
  // a flat ribbon, broad across the air, dies faster than wire; on edge it slips through it
  const s0 = (o) => voiceData(60, P(o)).sigma[0], flat = s0({ shape: 'ribbon', aspect: 12, lossHigh: 0.1 }), edge = s0({ shape: 'ribbon', aspect: 12, roll: 90, lossHigh: 0.1 });
  assert.ok(flat > 2 * s0({ lossHigh: 0.1 }) && edge < 0.6 * flat, `ribbon ${flat.toFixed(3)}, on edge ${edge.toFixed(3)} s⁻¹`);
  console.log(`        σ (s⁻¹) by partial: ${rows.join(', ')}; E♭4 by itself ${eb.toFixed(2)} dB/s`);
});

test('tension modulation: a hard blow starts sharp and glides down; a soft one barely moves', () => {
  // the stretch weights are ∂ω²/∂T: k²/μ for a uniform string's sine modes; ΔT = (EA/2L)∫u_x²
  const vd = voiceData(48, P()), m = computeKeyModel(48, P(), FS);
  const mu = m.info.mu;
  for (const n of [1, 7, 30]) { const kk = (n * Math.PI) / m.L; assert.ok(rel(vd.g[n - 1], (kk * kk) / mu) < 1e-9, `g${n}`); }
  assert.ok(rel(vd.kc, (MATERIALS.steel.E * m.sec.A) / (2 * m.L)) < 1e-9, `kc ${vd.kc}`);
  // C3, one string: the second partial's pitch with the stretch, re without
  const shift = (vel, t) => {
    const at = (kc) => { const r = render(48, P({ unisons: 1, kc }), 2.2, vel); return peakFreqNear(r.L.subarray(Math.round(t * FS), Math.round(t * FS) + 8192), 2 * keyFreq(48)); };
    return cents(at(true), at(false));
  };
  const hard = shift(5, 0.02), late = shift(5, 1.8), soft = shift(0.5, 0.02);
  console.log(`        C3 partial 2 at 5 m/s: +${hard.toFixed(2)} ¢ at the start, +${late.toFixed(2)} ¢ after 1.8 s; at 0.5 m/s +${soft.toFixed(2)} ¢`);
  assert.ok(hard > 2 && hard < 15, `hard ${hard}`);
  assert.ok(late < hard / 4, `late ${late}`);
  assert.ok(Math.abs(soft) < 0.3, `soft ${soft}`);
});

test('bridge coupling gives double decay with detuned unisons', () => {
  // two in-tune unisons: symmetric mode decays at 2× bridge rate; with no
  // detune the antisymmetric mode is never excited → single fast decay.
  const db = (x, a, b) => { let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return 10 * Math.log10(e / (b - a)); };
  const base = P({ unisons: 2, lossLow: 0.01, lossHigh: 0.01, maxFreq: 600, bridge: 3 });
  const tight = render(48, { ...base, unisonDetune: 0 }, 6);
  const loose = render(48, { ...base, unisonDetune: 2 }, 6);
  const late = (r) => db(r.L, 5 * FS, 6 * FS) - db(r.L, 0.2 * FS, 1.2 * FS);
  assert.ok(late(loose) > late(tight) + 3, `tight ${late(tight).toFixed(1)} dB, detuned ${late(loose).toFixed(1)} dB`);
  console.log(`        level after 5 s: in tune ${late(tight).toFixed(1)} dB, detuned ${late(loose).toFixed(1)} dB`);
});

test('off-centre strike on a ribbon excites torsion; centred does not', () => {
  const centred = voiceData(60, P({ shape: 'ribbon' }));
  const off = P({ shape: 'ribbon', offset: 0.7 });
  const offd = voiceData(60, off);
  assert.ok(!centred.famId.includes(2));
  assert.ok(offd.famId.includes(2));
  const r = render(60, off, 0.3);
  for (const s of r.L) assert.ok(Number.isFinite(s));
});

test('voice stealing never takes a chord that has just been struck', () => {
  const eng = new PianoEngine(FS);
  eng.setParams({ maxModes: 1500 });
  eng.setSustain(true);
  const vd = (k) => keyModel(k, P(), FS).packed;
  const bl = 128, L = new Float32Array(bl), R = new Float32Array(bl);
  for (let k = 60; k <= 100 && eng.modeCount() + 60 < 1500; k++) { eng.noteOn(k, 2.5, vd(k)); for (let i = 0; i < 10; i++) eng.process(L, R, bl); }
  const chord = [48, 52, 55, 59].map((k) => eng.noteOn(k, 2.5, vd(k))); // one block, unheard yet
  assert.ok(chord.every((v) => !v.killing), `killed: ${chord.filter((v) => v.killing).map((v) => v.key)}`);
  let live = 0;
  for (const v of eng.voices) if (!v.killing) live += v.N;
  assert.ok(live <= 1500, `${live} oscillators over the budget`);
});

test('live gains and stereo spread glide: no zipper click', () => {
  // ratio of the strongest 3rd-difference spike near the change to its RMS before it
  const click = (change) => {
    const p = P(), eng = new PianoEngine(FS), vdat = keyModel(48, p, FS).packed;
    eng.noteOn(48, 2.5, vdat);
    const n = FS, x = new Float64Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
    for (let s = 0; s < n; s += bl) { if (s === 24064) change(eng); eng.process(bL, bR, bl); for (let i = 0; i < bl; i++) x[s + i] = bL[i]; }
    const d3 = (i) => x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3];
    let pk = 0, e = 0, c = 0;
    for (let i = 24064 - 192; i < 24064 + 192; i++) pk = Math.max(pk, Math.abs(d3(i)));
    for (let i = 24064 - 2300; i < 24064 - 400; i++) { e += d3(i) ** 2; c++; }
    return pk / Math.sqrt(e / c);
  };
  for (const [name, ch] of [['gainV 1 → 0.2', { gainV: 0.2 }], ['spread 0.6 → 0', { width: 0 }], ['gainH 0.35 → 1.5', { gainH: 1.5 }]]) {
    const r = click((e) => e.setParams(ch));
    assert.ok(r < 8, `${name}: spike ${r.toFixed(1)}× the background`);
  }
});

test('treble balance: C6–C8 within 8 dB of C4 at a medium blow, contact under 1 ms at the top', () => {
  const vel = 0.25 * 24 ** (64 / 127); // MIDI velocity 64 → 1.24 m/s
  const level = (key) => {
    const r = render(key, P(), 0.2, vel);
    let e = 0;
    for (let i = 0; i < r.L.length; i++) e += r.L[i] ** 2 + r.R[i] ** 2; // both channels: pan-independent
    return { db: 10 * Math.log10(e), ms: r.contactMs };
  };
  const ref = level(60).db;
  let worst = 0, wk = 0;
  for (let k = 84; k <= 108; k++) { const d = level(k).db - ref; if (d < worst) { worst = d; wk = k; } }
  assert.ok(worst > -8, `key ${wk}: ${worst.toFixed(1)} dB`);
  const c7 = level(96).ms, c8 = level(108).ms;
  assert.ok(c7 < 1 && c8 < 0.6 && c8 < c7, `contact C7 ${c7.toFixed(2)} ms, C8 ${c8.toFixed(2)} ms`);
  const hd = computeKeyModel(108, P(), FS).info.hammer, h7 = computeKeyModel(96, P(), FS).info.hammer;
  assert.ok(hd.p === h7.p && hd.mass <= h7.mass, 'no extrapolation of the felt beyond C7');
  console.log(`        quietest key above C6: ${worst.toFixed(1)} dB re C4 (key ${wk}); contact C7 ${c7.toFixed(2)} ms, C8 ${c8.toFixed(2)} ms`);
});

test('una corda: the missed string is driven through the bridge, and the aftersound grows', () => {
  const db = (x, a, b) => { let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return 10 * Math.log10(e / (b - a)); };
  const run = (una) => {
    const p = P({ unisons: 3, unisonDetune: 1, maxFreq: 1500 });
    const { data: vdat, packed } = keyModel(48, p, FS);
    const eng = new PianoEngine(FS);
    eng.setParams({ ...p, unaCorda: una });
    const v = eng.noteOn(48, 2.5, packed);
    const n = 4 * FS, x = new Float64Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
    let missed = 0, hit = 0;
    for (let s = 0; s < n; s += bl) {
      eng.process(bL, bR, bl);
      for (let i = 0; i < bl; i++) x[s + i] = bL[i] + bR[i];
      if (s === 128 * 20) { // 53 ms: largest modal amplitude on the missed string vs a struck one
        for (let i = 0; i < v.N; i++) {
          const u = vdat.uni[v.perm[i]], a = Math.abs(v.q[i]);
          if (u === 2) missed = Math.max(missed, a); else if (u === 0) hit = Math.max(hit, a);
        }
      }
    }
    return { early: db(x, 0.05 * FS, 0.3 * FS), late: db(x, 3 * FS, 4 * FS), missed, hit };
  };
  const normal = run(false), soft = run(true);
  assert.ok(soft.missed > 0 && soft.missed < 0.2 * soft.hit, `missed string ${soft.missed} vs struck ${soft.hit}`);
  assert.ok(normal.missed > 0.5 * normal.hit, 'without the pedal all three strings are struck');
  assert.ok(soft.early < normal.early, 'una corda is softer');
  assert.ok(soft.late - soft.early > normal.late - normal.early + 2, `aftersound: normal ${(normal.late - normal.early).toFixed(1)} dB, una corda ${(soft.late - soft.early).toFixed(1)} dB`);
  console.log(`        level 3–4 s after the strike re the attack: ${(normal.late - normal.early).toFixed(1)} dB → ${(soft.late - soft.early).toFixed(1)} dB with una corda`);
});

test('sympathetic strings: an undamped key rings along where its partials meet the sounding ones, never with its own voice; a damped one, or after Panic, stays still', () => {
  // keys held (struck softly) and staccato notes struck hard, the pedal up or down; each key's
  // group's energy after `sec` s, the partials that ran then, and the peak output
  const run = ({ held = [], strike = [], pedal = false, sympathy = 0.25, sec = 1, panic = false } = {}) => {
    const p = P({ sympathy }), e = new PianoEngine(FS);
    e.setParams(p);
    for (let k = 21; k <= 108; k++) e.offer(keyModel(k, p, FS).packed);
    e.setSustain(pedal);
    const bl = 128, L = new Float32Array(bl), R = new Float32Array(bl);
    e.process(L, R, bl);
    for (const k of held) e.noteOn(k, 0.3);
    for (const k of strike) e.noteOn(k, 2.5);
    let peak = 0;
    for (let b = 0; b < Math.round((sec * FS) / bl); b++) {
      if (b === Math.round((0.3 * FS) / bl)) for (const k of strike) e.noteOff(k);
      if (panic && b === Math.round((0.6 * FS) / bl)) e.allNotesOff();
      e.process(L, R, bl);
      for (let i = 0; i < bl; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
    }
    return { E: (k) => e.sympathetic(k).energy, damped: (k) => e.sympathetic(k).damped, running: e.sympatheticRunning(), peak };
  };
  const c4 = run({ held: [60], strike: [48] }), cs4 = run({ held: [61], strike: [48] });
  assert.ok(c4.E(60) > 30 * cs4.E(61), `C4 held, C3 struck: C4's group ${c4.E(60).toExponential(2)}; C♯4 held: ${cs4.E(61).toExponential(2)}`);
  assert.ok(c4.E(61) < 1e-3 * c4.E(60) && c4.damped(61), `C♯4, not held: ${c4.E(61).toExponential(2)}`);
  // C3 held alone: its group feels every voice but its own (here only the undamped treble's groups
  // feed it back); with C4 held too, C4's group rings with C3
  const own = run({ held: [48] }), pair = run({ held: [48, 60] });
  assert.ok(own.E(48) < 1e-2 * pair.E(60), `C3 held: its own group ${own.E(48).toExponential(2)}; C4's, held with it, ${pair.E(60).toExponential(2)}`);
  const ped = run({ strike: [48], pedal: true });
  assert.ok(ped.E(60) > 30 * c4.E(61) && !ped.damped(30) && c4.damped(30), `the pedal lifts every damper: C4's group ${ped.E(60).toExponential(2)}`);
  const off = run({ held: [60], strike: [48], sympathy: 0 });
  assert.ok(off.running === 0 && off.E(60) === 0, 'off: no group runs');
  const hush = run({ strike: [36, 40, 43], pedal: true, panic: true });
  for (const k of [48, 60, 72]) assert.ok(hush.E(k) === 0, `after Panic: key ${k}'s group ${hush.E(k)}`);
  const loud = run({ strike: [36, 40, 43, 48, 52, 55, 60], pedal: true, sympathy: 1, sec: 2 });
  assert.ok(Number.isFinite(loud.peak) && loud.peak < 2, `a pedalled chord at 100 %: peak ${loud.peak}`);
  console.log(`        (C3 struck: held C4's group ${(c4.E(60) / cs4.E(61)).toFixed(0)} × held C♯4's; C3 held: its own group ${(own.E(48) / pair.E(60)).toExponential(1)} × C4's; ${ped.running} partials ring with the pedal down)`);
});

test('Quality: Medium and Low strike voices with fewer modes (none above 7 and 5 kHz but a family\'s first 8, none past the 80th and 56th, their sideways swing 8 and 4 partials), hold a smaller budget, give the sympathetic strings 3 partials and none; a note keeps its pitch and level', () => {
  const p = P(), fTop = { high: Infinity, medium: 7000, low: 5000 }, nTop = { high: Infinity, medium: 80, low: 56 };
  const sideTop = { high: 16, medium: 8, low: 4 }; // a round string's sideways swing: its lowest partials
  const data = new Map();
  for (let k = 21; k <= 108; k++) data.set(k, keyModel(k, p, FS));
  const bl = 128, L = new Float32Array(bl), R = new Float32Array(bl);
  const engine = (quality) => {
    const e = new PianoEngine(FS);
    e.setQuality(quality); e.setParams(p);
    for (let k = 21; k <= 108; k++) e.offer(data.get(k).packed);
    e.process(L, R, bl);
    return e;
  };
  // a pedalled chord, struck hard across the bass and middle
  const chord = [24, 28, 31, 36, 40, 43, 48, 52, 55, 60, 64, 67, 72, 76, 79, 84];
  const res = {};
  for (const q of ['high', 'medium', 'low']) {
    const e = engine(q);
    e.setSustain(true);
    for (const k of chord) e.noteOn(k, 3);
    let modes = 0;
    for (let b = 0; b < Math.round((0.5 * FS) / bl); b++) {
      e.process(L, R, bl);
      for (let i = 0; i < bl; i++) assert.ok(Number.isFinite(L[i]) && Number.isFinite(R[i]), `${q}: not finite`);
    }
    for (const v of e.voices) {
      const d = data.get(v.key).data;
      let want = 0;
      for (let j = 0; j < d.n; j++) if (d.idx[j] < nTop[q] && (d.freq[j] < fTop[q] || d.idx[j] < 8) && (d.famId[j] !== 1 || d.idx[j] < sideTop[q])) want++;
      assert.equal(v.N, want, `${q}: key ${v.key} runs ${v.N} modes`);
      if (!v.killing) modes += v.N;
    }
    res[q] = { modes, sym: e.sympatheticRunning() };
    e.destroy();
  }
  assert.ok(res.medium.modes < 0.8 * res.high.modes && res.low.modes < 0.6 * res.high.modes, `modes ${res.high.modes}, ${res.medium.modes}, ${res.low.modes}`);
  assert.ok(res.high.sym > 600 && res.medium.sym <= 3 * 88 && res.medium.sym > 100 && res.low.sym === 0, `sympathetic partials ${res.high.sym}, ${res.medium.sym}, ${res.low.sym}`);
  // the budget: at Low a third of it (4500 by default)
  {
    const e = engine('low');
    e.setSustain(true);
    for (let k = 21; k <= 92; k += 3) { e.noteOn(k, 3); e.process(L, R, bl); }
    for (let b = 0; b < 40; b++) e.process(L, R, bl);
    const live = e.voices.filter((v) => !v.killing).reduce((s, v) => s + v.N, 0);
    assert.ok(live <= 0.35 * 4500, `Low: ${live} modes sounding`);
    e.destroy();
  }
  // single notes: the same pitch (a fraction of a cent) and level (within 1 dB)
  const dB = [], dc = [];
  for (const key of [33, 60, 84]) {
    const x = {};
    for (const q of ['high', 'medium', 'low']) {
      const e = engine(q), n = FS, out = new Float32Array(n);
      e.noteOn(key, 2.5);
      for (let s = 0; s < n; s += bl) { e.process(L, R, bl); out.set(L.subarray(0, Math.min(bl, n - s)), s); }
      e.destroy();
      let s2 = 0;
      for (const v of out) s2 += v * v;
      x[q] = { rms: Math.sqrt(s2 / n), f: peakFreqNear(out.subarray(4800, 4800 + 32768), keyFreq(key)) };
    }
    for (const q of ['medium', 'low']) {
      dB.push(20 * Math.log10(x[q].rms / x.high.rms)); dc.push(cents(x[q].f, x.high.f));
      assert.ok(Math.abs(dB.at(-1)) < 1, `key ${key}, ${q}: ${dB.at(-1).toFixed(2)} dB`);
      assert.ok(Math.abs(dc.at(-1)) < 0.05, `key ${key}, ${q}: ${dc.at(-1).toFixed(3)} ¢`);
    }
  }
  console.log(`        pedalled chord: ${res.high.modes} → ${res.medium.modes} → ${res.low.modes} modes, ${res.high.sym} → ${res.medium.sym} → ${res.low.sym} sympathetic partials; notes within ${Math.max(...dB.map(Math.abs)).toFixed(2)} dB, ${Math.max(...dc.map(Math.abs)).toFixed(3)} ¢`);
});

// magnitude spectrum of x[a … a + N) (Hann), N a power of two
function spectrum(x, a, N) {
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = x[a + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
  fft(re, im, false);
  return Float64Array.from({ length: N / 2 }, (_, i) => Math.hypot(re[i], im[i]));
}
test('longitudinal modes: at √(EA/T) ≈ 14–18 × the pitch; on, phantom partials between a forte G1\'s partials, near its own in 1–2 kHz (Bank & Sujbert), growing as the blow²; none above 8 kHz', () => {
  for (const key of [21, 31, 45, 57, 69]) {
    const { model: m, data: d } = keyModel(key, P(), FS);
    const ratio = d.fL / d.freq[0];
    assert.ok(ratio > 13 && ratio < 18, `key ${key}: fL ${d.fL.toFixed(0)} Hz, ${ratio.toFixed(1)} × f1`);
    assert.ok(rel(d.fL, Math.sqrt((2 * m.L * d.kc) / m.info.mu) / (2 * m.L)) < 1e-9, `key ${key}: fL ≠ √(EA/μ)/2L`); // EA = 2L·kc
  }
  const N = 16384, st = Math.round(0.01 * FS), df = FS / N;
  const phantom = (key, vel) => {
    const off = render(key, P({ longi: 0 }), 0.5, vel), on = render(key, P(), 0.5, vel);
    const diff = on.L.map((v, i) => v - off.L[i]);
    return { off, on, diff, S: spectrum(off.L, st, N), D: spectrum(diff, st, N) };
  };
  const rms = (x) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
  const f = phantom(31, 5), soft = phantom(31, 2.5);
  assert.ok(f.on.v.longModes >= 3 && f.on.v.longPairs > 40, `G1: ${f.on.v.longModes} longitudinal modes, ${f.on.v.longPairs} pairs`);
  // the strongest longitudinal component between 1 and 2 kHz, against the strongest partial within 150 Hz of it
  let iD = Math.round(1000 / df);
  for (let i = iD; i < Math.round(2000 / df); i++) if (f.D[i] > f.D[iD]) iD = i;
  let near = 0;
  for (let i = iD - Math.round(150 / df); i <= iD + Math.round(150 / df); i++) near = Math.max(near, f.S[i]);
  const rDb = 20 * Math.log10(f.D[iD] / near);
  assert.ok(Math.abs(rDb) < 8, `G1 at 5 m/s: ${(iD * df).toFixed(0)} Hz at ${rDb.toFixed(1)} dB re its neighbours`);
  // not on a partial: between two
  const d31 = keyModel(31, P(), FS).data;
  const gap = Math.min(...Array.from(d31.freq).map((x) => Math.abs(x - iD * df)));
  assert.ok(gap > 2 * df, `${(iD * df).toFixed(0)} Hz is ${gap.toFixed(1)} Hz from a partial`);
  // quadratic: twice the blow, about twice the share
  const grow = 20 * Math.log10((rms(f.diff) / rms(f.off.L)) / (rms(soft.diff) / rms(soft.off.L)));
  assert.ok(grow > 3 && grow < 10, `5 m/s against 2.5 m/s: the longitudinal share rises ${grow.toFixed(1)} dB`);
  const top = render(84, P(), 0.05, 4);
  assert.equal(top.v.longModes, 0, 'C7 has no longitudinal mode below 8 kHz');
  console.log(`        G1 forte: phantom at ${(iD * df).toFixed(0)} Hz, ${rDb.toFixed(1)} dB re its neighbours; ${f.on.v.longModes} modes, ${f.on.v.longPairs} pairs; +${grow.toFixed(1)} dB for twice the blow`);
});

test('Quality: the longitudinal modes from 24 partials and up to 8 modes (High), 12 and 2 (Medium), none (Low)', () => {
  const vd = keyModel(31, P(), FS).packed;
  const got = {};
  for (const q of ['high', 'medium', 'low']) {
    const e = new PianoEngine(FS);
    e.setQuality(q); e.setParams(P());
    const v = e.noteOn(31, 4, vd);
    got[q] = [v.longModes, v.longPairs];
    e.destroy();
  }
  assert.ok(got.high[0] > 2 && got.medium[0] === 2 && got.low[0] === 0, `modes ${got.high[0]}, ${got.medium[0]}, ${got.low[0]}`);
  assert.ok(got.medium[1] < 0.5 * got.high[1] && got.low[1] === 0, `pairs ${got.high[1]}, ${got.medium[1]}, ${got.low[1]}`);
});

test('every preset-ish extreme stays stable', () => {
  const cases = [
    P({ shape: 'ribbon', aspect: 60, roll: 45, offset: 1, taper: 0.95, unisons: 3 }),
    P({ shape: 'triangle', hardness: 10, feltExp: 1, hammerMass: 4 }),
    P({ material: 'nylon', gauge: 2.5 }),
    P({ material: 'carbon', shape: 'ribbon', aspect: 30, offset: -1 }),
    P({ hysteresis: 4e-4, hardness: 0.1, hammerWidth: 3 }),
    P({ bridge: 10, bridgeH: 1, roll: 20, unisons: 3 }),
  ];
  for (const c of cases) for (const key of [21, 60, 108]) {
    const r = render(key, c, 0.25, 6);
    for (const s of r.L) assert.ok(Number.isFinite(s) && Math.abs(s) < 50, `key ${key} ${JSON.stringify(c).slice(0, 80)}`);
  }
});

console.log('performance');
test('real-time budget', () => {
  const eng = new PianoEngine(FS);
  const params = P({ unisons: 2 });
  let modes = 0;
  for (const key of [36, 43, 48, 52, 55, 60, 64, 67, 72, 76]) {
    const vd = keyModel(key, params, FS);
    eng.noteOn(key, 2.5, vd.packed);
    modes += vd.data.n;
  }
  const bl = 128, L = new Float32Array(bl), R = new Float32Array(bl);
  for (let i = 0; i < 200; i++) eng.process(L, R, bl); // warm up + hammers done
  const blocks = 2000, t0 = performance.now();
  for (let i = 0; i < blocks; i++) eng.process(L, R, bl);
  const ms = performance.now() - t0, audioMs = (blocks * bl * 1000) / FS;
  const nsPerMode = (ms * 1e6) / (blocks * bl * modes);
  console.log(`        10 notes, ${modes} oscillators: ${(100 * ms / audioMs).toFixed(1)} % of one core, ${nsPerMode.toFixed(2)} ns per mode-sample`);
  assert.ok(ms < audioMs * 0.6);
});

test('model computation time (taper uses Ritz)', () => {
  const t0 = performance.now();
  for (let key = 21; key <= 108; key++) computeKeyModel(key, P(), FS);
  const t1 = performance.now();
  for (const key of [21, 33, 45, 60, 84]) computeKeyModel(key, P({ shape: 'ribbon', taper: 0.8, offset: 0.5 }), FS);
  const t2 = performance.now();
  console.log(`        uniform: all 88 keys ${(t1 - t0).toFixed(1)} ms; tapered: 5 keys ${(t2 - t1).toFixed(1)} ms`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
