// Brass checks: the air's nonlinear steepening against Fubini's solution, the bore's lattice against
// the transmission line, its wall losses, the horns' partials and the player's plan, then the
// engine: every key in tune, soft to loud and after a change of dynamics, the shock's treble (brassiness) and what turns it off, the plunger,
// the cone against the cylinder, the ear's learning, bends, stability, Quality and CPU.
// Run: node test/brass-tests.mjs
//
// The model and the engine are the C++ (native/instruments/brass), built as WebAssembly: the model's
// functions through brass-wasm.js.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, PRESETS, HORNS } from '../brass/src/brass-instrument.js';
import { wasmModel } from '../brass/src/brass-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { fft } from '../tools/audio-util.mjs';
import { keyFreq } from '../shared/dsp.js';

const BrassEngine = await loadEngine(INSTRUMENT);
const M = await wasmModel();

const FS = 48000, C = 343, RHO = 1.2, TAU = 2 * Math.PI, LOSS = 3e-5;
const [LO, HI] = INSTRUMENT.range;
const COMPASS = { trombone: [40, 72], trumpet: [54, 84], flugelhorn: [52, 79] }; // E2–C5, F♯3–C6, E3–G5
const compass = (horn) => { const [a, b] = COMPASS[horn]; return Array.from({ length: b - a + 1 }, (_, i) => a + i); };
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const cents = (a, b) => 1200 * Math.log2(a / b);

// Run the engine through events ([t, 'on', key, vel] | [t, 'off', key] | [t, 'params', P] | [t, 'msg',
// message]) in 128-sample blocks, as the AudioWorklet does; tap(e, t) after each block.
// (an engine it makes lives until the next run: each holds its delay memory)
let made = null;
function run(params, events, sec, { fs = FS, tap, quality, engine } = {}) {
  made?.destroy(); made = null;
  const e = engine ?? (made = new BrassEngine(fs));
  if (quality) e.setQuality(quality);
  e.setParams(params);
  const ev = [...events].sort((a, b) => a[0] - b[0]);
  const n = Math.round(sec * fs), L = new Float64Array(n), R = new Float64Array(n), bL = new Float32Array(128), bR = new Float32Array(128);
  for (let s = 0, j = 0; s < n; s += 128) {
    while (j < ev.length && ev[j][0] * fs <= s) {
      const [, type, a, b] = ev[j++];
      if (type === 'on') e.noteOn(a, b); else if (type === 'off') e.noteOff(a, b); else if (type === 'params') e.setParams(a); else if (type === 'msg') e.handle(a);
    }
    e.process(bL, bR, 128);
    for (let i = 0; i < 128 && s + i < n; i++) { L[s + i] = bL[i]; R[s + i] = bR[i]; }
    tap?.(e, (s + 128) / fs);
  }
  return { L, R, e };
}
const rms = (x, a = 0, b = x.length) => { let s = 0; a = Math.round(a); b = Math.round(b); for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
// The frequency near f in x[a, b): the phase of f advancing over growing lags (Hann-windowed).
function freqAt(x, f, a, b, fs = FS) {
  a = Math.round(a); b = Math.round(b);
  const m = Math.max(2048, Math.ceil((4 * fs) / f)), ph = (s, fr) => { const w = (TAU * fr) / fs; let re = 0, im = 0; for (let i = s; i < s + m; i++) { const h = 0.5 - 0.5 * Math.cos((TAU * (i - s)) / m); re += h * x[i] * Math.cos(w * i); im -= h * x[i] * Math.sin(w * i); } return Math.atan2(im, re); };
  const wrap = (d) => d - TAU * Math.round(d / TAU);
  let fr = f;
  for (const lag of [64, 512, b - m - a]) fr += (wrap(ph(a + lag, fr) - ph(a, fr)) * fs) / (TAU * lag);
  return fr;
}
// The amplitudes of a note's first nh harmonics in x[a, b) (Hann-windowed), at its measured pitch.
function harmonics(x, f, a, b, nh = 40) {
  a = Math.round(a); b = Math.round(b);
  const out = [];
  for (let h = 1; h <= nh && h * f < 0.45 * FS; h++) {
    const w = (TAU * h * f) / FS; let re = 0, im = 0;
    for (let i = a; i < b; i++) { const g = 0.5 - 0.5 * Math.cos((TAU * (i - a)) / (b - a)); re += g * x[i] * Math.cos(w * i); im += g * x[i] * Math.sin(w * i); }
    out.push(Math.hypot(re, im));
  }
  return out;
}
// The share of a note's power that lies in its harmonics, x[a, b) (Hann-windowed): 1 for one steady
// note, less for one that splits into two pitches or rattles.
function purity(x, f, a, b) {
  a = Math.round(a); b = Math.round(b);
  const n = b - a;
  let N = 1;
  while (N < 2 * n) N *= 2;
  const re = new Float64Array(N), im = new Float64Array(N), at = new Uint8Array(N / 2);
  for (let i = 0; i < n; i++) re[i] = (0.5 - 0.5 * Math.cos((TAU * i) / n)) * x[a + i];
  fft(re, im);
  const wide = Math.ceil((2 * N) / n) + 1; // (the window's main lobe)
  for (let h = 1; h * f < 0.45 * FS; h++) { const c = Math.round((h * f * N) / FS); for (let i = c - wide; i <= c + wide; i++) at[i] = 1; }
  let on = 0, all = 0;
  for (let i = 0; i < N / 2; i++) { const p = re[i] * re[i] + im[i] * im[i]; all += p; if (at[i]) on += p; }
  return on / (all + 1e-300);
}
// The spectral centroid in harmonics: Σ n A_n / Σ A_n (amplitudes, as the brassiness literature does).
const centroid = (A) => A.reduce((s, a, i) => s + (i + 1) * a, 0) / A.reduce((s, a) => s + a, 0);
// A held note's pitch (Hz), harmonics and centroid from t0 to t1 s.
function hold(key, p, vel, t0 = 1.2, t1 = 1.8) {
  const { L, R, e } = run(p, [[0, 'on', key, vel]], t1);
  const f0 = keyFreq(key), f = freqAt(L, f0, t0 * FS, t1 * FS), A = harmonics(L, f, t0 * FS, t1 * FS);
  return { f, c: cents(f, f0), A, centroid: centroid(A), level: Math.hypot(rms(L, t0 * FS, t1 * FS), rms(R, t0 * FS, t1 * FS)) / Math.SQRT2, e, L };
}
// Bessel J_n(x), by its series.
function besselJ(n, x) {
  let t = (x / 2) ** n, s = 0;
  for (let k = 1; k <= n; k++) t /= k;
  for (let m = 0; m < 60; m++) { s += t; t *= -(x * x) / 4 / ((m + 1) * (m + 1 + n)); }
  return s;
}

// ---- the air and the bore ----------------------------------------------------------------------

console.log('the air and the bore');
test('steepening: a loud sine run down a tube through the engine\'s nonlinear delays matches Fubini\'s solution, B_n = 2 J_n(nσ)/(nσ), within 1.5 % of the fundamental up to σ = 0.9 of the shock distance ρc³/(βωp)', () => {
  const f = 500, p = 2000, xs = M.shockDistance(p, f);
  assert.ok(Math.abs(xs / ((RHO * C ** 3) / (1.2 * TAU * f * p)) - 1) < 1e-9, 'the shock distance');
  for (const sigma of [0.3, 0.6, 0.9]) for (const pieces of [1, 4]) {
    const B = M.propagate(sigma * xs, pieces, p, f, FS, 2, 4);
    for (let n = 1; n <= 4; n++) {
      const want = (2 * besselJ(n, n * sigma)) / (n * sigma);
      assert.ok(Math.abs(B[n - 1] / p - want) < 0.015, `σ ${sigma}, ${pieces} pieces, harmonic ${n}: ${(B[n - 1] / p).toFixed(4)} against ${want.toFixed(4)}`);
    }
  }
});

test('early on the second harmonic grows in proportion to the distance, B₂ = σ/2 (within 3 %), and the higher ones are far weaker; a quiet wave stays a sine', () => {
  const f = 500, p = 2000, xs = M.shockDistance(p, f);
  for (const sigma of [0.02, 0.05]) {
    const B = M.propagate(sigma * xs, 2, p, f, FS, 2, 4);
    assert.ok(Math.abs(B[1] / p / (sigma / 2) - 1) < 0.03, `σ ${sigma}: B₂ ${(B[1] / p).toFixed(5)}`);
    assert.ok(B[2] / p < 0.5 * sigma * sigma, `σ ${sigma}: B₃ ${B[2] / p}`); // (Fubini: 3σ²/8)
  }
  const q = 2, B = M.propagate(0.1 * xs, 2, q, f, FS, 2, 3); // a thousandth of the pressure over the same tube
  assert.ok(Math.abs(B[0] / q - 1) < 0.002 && B[1] / q < 1e-4, `${B[0] / q}, ${B[1] / q}`);
});

// A straight tube closed at x = 0, radiating at x = L as a flanged-ish open end R = −1/(1 + jωτ),
// τ = 1.22 a/c, with the walls' losses α = LOSS √f / a: the transmission line's |Z_in|.
function lineZ(L, a, f, lossless) {
  const w = TAU * f, S = Math.PI * a * a, Zc = (RHO * C) / S, tau = (1.22 * a) / C;
  const d = 1 + (w * tau) ** 2, Rr = -1 / d, Ri = (w * tau) / d;
  const alpha = lossless ? 0 : (LOSS * Math.sqrt(f)) / a, g = Math.exp(-2 * alpha * L), ph = (-2 * w * L) / C;
  const Gr = g * (Rr * Math.cos(ph) - Ri * Math.sin(ph)), Gi = g * (Rr * Math.sin(ph) + Ri * Math.cos(ph));
  return (Zc * Math.hypot(1 + Gr, Gi)) / Math.hypot(1 - Gr, -Gi);
}
function peaksOf(fn, lo, hi) {
  const out = [];
  let a = fn(lo - 0.5), b = fn(lo);
  for (let f = lo + 0.5; f < hi; f += 0.5) {
    const c = fn(f);
    if (b > a && b > c) {
      let x0 = f - 1, x1 = f;
      for (let i = 0; i < 40; i++) { const m1 = x1 - 0.618 * (x1 - x0), m2 = x0 + 0.618 * (x1 - x0); if (fn(m1) > fn(m2)) x1 = m2; else x0 = m1; }
      out.push({ f: (x0 + x1) / 2, z: fn((x0 + x1) / 2) });
    }
    a = b; b = c;
  }
  return out;
}

test('the bore\'s lattice: a 1 m tube of 7 mm radius, run as the engine runs it (its walls\' losses off), has the transmission line\'s resonances (within 0.1 ¢ to 2 kHz) and peak heights (within 3 %)', () => {
  for (const lossless of [true]) {
    const want = peaksOf((f) => lineZ(1, 0.007, f, lossless), 40, 2000), got = peaksOf((f) => M.tube(1, 0.007, 3, f, FS, lossless), 40, 2000);
    assert.equal(got.length, want.length, 'as many peaks');
    want.forEach((w, i) => {
      assert.ok(Math.abs(cents(got[i].f, w.f)) < (lossless ? 0.1 : 1), `${lossless ? 'lossless' : 'lossy'} peak ${i + 1}: ${got[i].f.toFixed(2)} Hz against ${w.f.toFixed(2)}`);
      assert.ok(Math.abs(got[i].z / w.z - 1) < (lossless ? 0.03 : 0.1), `${lossless ? 'lossless' : 'lossy'} peak ${i + 1}: |Z| ${(got[i].z / w.z).toFixed(3)} of the line's`);
    });
  }
});

test('wall losses: each segment\'s one-pole filter loses e^(−LOSS √f Λ) at the two frequencies it is fitted at (100 Hz and 4 kHz), between 0.4 and 0.75 of it between them, and up to 2.2 times it at 8 kHz', () => {
  for (const lambda of [30, 150, 400]) {
    const { g, p } = M.lossFilter(lambda, FS, 1);
    const H = (f) => { const w = (TAU * f) / FS; return (g * (1 - p)) / Math.hypot(1 - p * Math.cos(w), p * Math.sin(w)); };
    const ratio = (f) => Math.log(H(f)) / (-LOSS * Math.sqrt(f) * lambda);
    for (const f of [100, 4000]) assert.ok(Math.abs(ratio(f) - 1) < 0.01, `Λ ${lambda}, ${f} Hz: ${ratio(f)}`);
    for (const f of [300, 1000, 2000]) assert.ok(ratio(f) > 0.4 && ratio(f) < 0.75, `Λ ${lambda}, ${f} Hz: ${ratio(f)}`);
    assert.ok(ratio(8000) > 1 && ratio(8000) < 2.2, `Λ ${lambda}, 8 kHz: ${ratio(8000)}`);
  }
});

// ---- the horns and the player's plan ----------------------------------------------------------

console.log('the horns');
test('the trombone\'s partials, slide in: within 60 ¢ of a harmonic series on B♭1 (58.27 Hz) from the 2nd to the 9th, and within 15 ¢ from the 4th up (the bell and mouthpiece pull them into line)', () => {
  const B = 58.27;
  for (let n = 2; n <= 9; n++) {
    const fp = M.peak(58, P(), FS, n * B, 0.08), c = cents(fp, n * B);
    assert.ok(Math.abs(c) < (n >= 4 ? 15 : 60), `partial ${n}: ${fp.toFixed(1)} Hz, ${c.toFixed(0)} ¢`);
  }
});

// The input impedance's peaks, open horn, against ones measured on real instruments (the 2nd on; Hz
// and MPa·s/m³, read off the papers' plots): a B♭ trumpet's bore (Chen, Smith & Wolfe 2012, Fig. 2)
// and a bass trombone's (Mattéoli et al. 2021, Fig. 2), whose bore is wider than a tenor's.
const TRUMPET_Z = [[225, 57], [338, 67], [458, 104], [568, 123], [684, 146], [789, 121], [897, 91], [1006, 49], [1133, 33], [1243, 26], [1374, 18.5], [1487, 16], [1613, 12.4]];
const TROMBONE_Z = [[115, 34.6], [173, 30.2], [233, 29.2], [294, 34.6], [346, 33.1], [407, 19.1], [465, 18.7], [521, 14.7], [587, 7.2], [645, 7.1], [703, 6.1], [768, 4.2], [829, 3.8]];
test('the input impedance\'s peaks fall away up the horn as measured ones do: each within a factor of 2.4 of a trumpet\'s, and of 3.2 of a bass trombone\'s (a cup too small leaves the high ones 4 to 13 times too tall)', () => {
  for (const [horn, key, want, factor] of [['trumpet', 70, TRUMPET_Z, 2.4], ['trombone', 58, TROMBONE_Z, 3.2]]) {
    let worst = 1;
    for (const [f, z] of want) {
      const fg = M.peak(key, P({ horn }), FS, f, 0.05);
      assert.ok(fg > 0 && Math.abs(cents(fg, f)) < 80, `${horn}: no peak near ${f} Hz (${fg.toFixed(0)})`);
      const zg = M.impedance(key, P({ horn }), FS, fg, 1.0001 * fg, 2).mag[0] / 1e6, r = zg / z;
      if (Math.abs(Math.log(r)) > Math.abs(Math.log(worst))) worst = r;
      assert.ok(r < factor && r > 1 / factor, `${horn}, ${f} Hz: ${zg.toFixed(1)} against ${z} MPa·s/m³`);
    }
    console.log(`        (${horn}: the furthest is ${worst.toFixed(2)} of the measured)`);
  }
});

test('the flugelhorn\'s bore is the one measured: a Besson\'s radius along its length (Myers 1998, Fig. 8.13, by pulse reflectometry), within 6 %, and a 6″ bell', () => {
  const besson = [[0.1, 5.08], [0.18, 5.17], [0.24, 5.71], [0.3, 5.99], [0.4, 6.55], [0.5, 7.21], [0.55, 7.55], [0.64, 8.2], [0.7, 8.75], [0.75, 9.25], [0.8, 9.89], [0.85, 10.63], [0.9, 11.44], [0.95, 12.51], [1.0, 13.71], [1.03, 14.51], [1.06, 15.45]]; // m from the mouthpiece's end, mm
  const horn = HORNS.findIndex(([id]) => id === 'flugelhorn'), cup = 0.065; // the mouthpiece's throat and backbore come before it
  for (const [x, r] of besson) {
    const got = 1e3 * M.profile(horn, 1, cup + x);
    assert.ok(Math.abs(got / r - 1) < 0.06, `${x} m: radius ${got.toFixed(2)} mm against ${r}`);
  }
  assert.ok(Math.abs(M.profile(horn, 1, M.hornLength(horn)) / (3 * 0.0254) - 1) < 0.01, 'the bell');
});

test('the breath: in proportion to the note\'s frequency from C4 to C6, as the least pressure that sounds a trumpet is; mezzo-forte in the 4 to 8 Pa per Hz trumpeters need, and never over the 25 kPa they reach (Fletcher & Tarnopolsky 1999)', () => {
  const p = (key, v) => M.mouthPressure(v, keyFreq(key), 1);
  for (const v of [0.1, 0.6, 1]) for (const k of [67, 72, 84]) assert.ok(Math.abs(p(k, v) / p(60, v) / (keyFreq(k) / keyFreq(60)) - 1) < 1e-6, `${k} at ${v}`);
  for (const k of [60, 72, 84]) { const s = p(k, 0.6) / keyFreq(k); assert.ok(s > 4 && s < 8, `${k}: ${s.toFixed(1)} Pa/Hz`); }
  assert.ok(p(84, 1) < 25e3 && p(HI, 1) < 25e3, `${p(84, 1)}`);
  assert.ok(Math.abs(p(60, 0.05) - 500) < 60 && Math.abs(p(60, 1) - 5400) < 100, 'the hint\'s 0.5 and 5.5 kPa at C4');
});

test('the player\'s plan: trombone positions and trumpet valves as players use them (concert pitch)', () => {
  const tb = { 40: [2, 7], 45: [2, 2], 46: [2, 1], 48: [3, 6], 52: [3, 2], 53: [3, 1], 55: [4, 4], 58: [4, 1], 60: [5, 3], 62: [5, 1], 65: [6, 1], 70: [8, 1], 72: [9, 1] };
  for (const [k, [n, pos]] of Object.entries(tb)) {
    const pl = M.plan(+k, P());
    assert.equal(pl.partial, n, `trombone ${k}: partial`);
    assert.equal(Math.round(pl.position), pos, `trombone ${k}: position ${pl.position}`);
  }
  // concert A3 = written B3 (2), C4 = written D4 (1+3), D4 = written E4 (1+2), F4 open, C5 = written D5 (1)
  const tp = { 57: [2, 2], 58: [2, 0], 60: [3, 5], 62: [3, 3], 65: [3, 0], 70: [4, 0], 72: [5, 1] };
  for (const [k, [n, v]] of Object.entries(tp)) {
    const pl = M.plan(+k, P({ horn: 'trumpet' }));
    assert.equal(pl.partial, n, `trumpet ${k}: partial`);
    assert.equal(pl.valves, v, `trumpet ${k}: valves`);
  }
});

test('every key of every horn: the slide (or valves\' tubing) is set so the bore\'s peak is on the note (within 10 ¢, on the flugelhorn\'s broad second partial; the ear does the rest)', () => {
  for (const [horn] of HORNS) for (let k = LO; k <= HI; k++) {
    const pl = M.plan(k, P({ horn }));
    assert.ok(pl.fPeak > 0 && Math.abs(cents(pl.fPeak, pl.f)) < 10, `${horn} ${k}: ${pl.fPeak} against ${pl.f}`);
  }
});

test('past a horn\'s compass the same horn is built bigger or smaller by octaves, each part in proportion', () => {
  const at = (k) => M.plan(k, P());
  assert.equal(at(58).octave, 0);
  assert.ok(at(LO).octave >= 1 && at(HI).octave <= -2, `${at(LO).octave}, ${at(HI).octave}`);
  for (const k of [LO, 36, 84, HI]) {
    const pl = at(k), s = M.bore(k, P()), s0 = M.bore(58, P());
    assert.equal(pl.scale, 2 ** pl.octave);
    // the mouthpiece's throat and the cylinder scale with the horn
    const rMin = (b) => Math.min(...b.map((t) => t.r));
    assert.ok(Math.abs(rMin(s) / rMin(s0) / pl.scale - 1) < 1e-6 && Math.abs(s[s.cyl0].r / s0[s0.cyl0].r / pl.scale - 1) < 1e-6, `${k}`);
  }
});

// ---- the engine --------------------------------------------------------------------------------

console.log('the engine');
// What is wrong with a held note over x[t0, t1) s, if anything: silent, out of tune, or split.
function fault(L, key, t0, t1, loud) {
  const f0 = keyFreq(key), a = t0 * FS, b = t1 * FS, dB = 20 * Math.log10(rms(L, a, b) + 1e-30);
  if (dB < loud) return `silent (${dB.toFixed(0)} dB)`;
  const f = freqAt(L, f0, a, b), c = cents(f, f0);
  if (!(Math.abs(c) < 15)) return `${c.toFixed(0)} ¢`;
  const p = purity(L, f, a, b);
  return p < 0.9 ? `split (${(100 * p).toFixed(0)} % of its power in its harmonics)` : null;
}

test('every key of every horn\'s compass speaks, in tune (within 15 ¢) and as one note, from pianissimo to fortissimo (velocities 0.05, 0.15, 0.5 and 1)', () => {
  const bad = [];
  for (const [horn] of HORNS) for (const k of compass(horn)) for (const v of [0.05, 0.15, 0.5, 1]) {
    const { L } = run(P({ horn }), [[0, 'on', k, v]], 1.3), say = fault(L, k, 0.8, 1.3, -52);
    if (say) bad.push(`${horn} ${k} at ${v}: ${say}`);
  }
  assert.equal(bad.length, 0, bad.join('; '));
});

test('and before and after a change of dynamics: struck again soft, loud and soft on a held key, and loud, soft and loud with the key let go between; the soft note after the loud one is as loud as the soft one before it (within 4 dB)', () => {
  const bad = [], G = 1.1;
  for (const [horn] of HORNS) for (const k of compass(horn)) {
    const held = run(P({ horn }), [[0, 'on', k, 0.15], [G, 'on', k, 1], [2 * G, 'on', k, 0.15]], 3 * G).L;
    const again = run(P({ horn }), [[0, 'on', k, 0.95], [G - 0.25, 'off', k], [G, 'on', k, 0.15], [2 * G - 0.25, 'off', k], [2 * G, 'on', k, 0.95]], 3 * G - 0.25).L;
    for (const [L, what, t0, t1] of [[held, 'held', 0.7, 1.05], [again, 'let go', 0.55, 0.84]]) for (let i = 0; i < 3; i++) {
      const say = fault(L, k, i * G + t0, i * G + t1, -52);
      if (say) bad.push(`${horn} ${k}, ${what}, note ${i + 1}: ${say}`);
    }
    const d = 20 * Math.log10(rms(held, (2 * G + 0.7) * FS, (2 * G + 1.05) * FS) / rms(held, 0.7 * FS, 1.05 * FS));
    if (Math.abs(d) > 4) bad.push(`${horn} ${k}: soft again after loud, ${d.toFixed(1)} dB from before`);
  }
  assert.equal(bad.length, 0, bad.join('; '));
});

test('a held note is clean: at mezzo-forte what lies between its partials is over 55 dB below it (the lips\' touch, timed to the sample, once hissed there at −35 dB)', () => {
  for (const [horn, k] of [['trombone', 46], ['trombone', 58], ['trumpet', 70], ['flugelhorn', 65]]) {
    const { L } = run(P({ horn }), [[0, 'on', k, 0.6]], 2.4), a = Math.round(1.4 * FS), n = 0.9 * FS, f = freqAt(L, keyFreq(k), a, a + n), N = 2 ** 17;
    const re = new Float64Array(N), im = new Float64Array(N);
    // (a Nuttall window: its sidelobes lie under −90 dB)
    for (let i = 0; i < n; i++) { const u = (TAU * i) / n; re[i] = (0.355768 - 0.487396 * Math.cos(u) + 0.144232 * Math.cos(2 * u) - 0.012604 * Math.cos(3 * u)) * L[a + i]; }
    fft(re, im);
    let all = 0, between = 0;
    for (let i = 1; i < N / 2; i++) { const p = re[i] ** 2 + im[i] ** 2, h = (i * FS) / N / f; all += p; if (Math.abs(h - Math.max(1, Math.round(h))) > 0.12) between += p; }
    const dB = 10 * Math.log10(between / all);
    assert.ok(dB < -55, `${horn} ${k}: ${dB.toFixed(0)} dB`);
  }
});

test('past the compasses, down to A0 and up to C8 (every third key), the bigger and smaller horns speak in tune too: within 12 ¢ from 1.2 to 1.8 s', () => {
  const bad = [];
  for (const [horn] of HORNS) for (let k = LO; k <= HI; k += 3) {
    const h = hold(k, P({ horn }), 0.6);
    if (!(h.level > 1e-3) || !(Math.abs(h.c) < 12)) bad.push(`${horn} ${k}: ${h.c.toFixed(1)} ¢, rms ${h.level.toExponential(1)}`);
  }
  assert.equal(bad.length, 0, bad.join('; '));
});

test('the lips find their own partial: with the player\'s ear off, blown softly, every note of the compass sounds nearer its own partial than either neighbour, and above it, as an outward-striking valve plays', () => {
  const bad = [];
  for (const [horn] of HORNS) for (const k of compass(horn)) for (const v of [0.05, 0.15, 0.3]) {
    const e = new BrassEngine(FS), n = M.plan(k, P({ horn })).partial;
    e.setEar(false);
    const { L } = run(P({ horn }), [[0, 'on', k, v]], 1.3, { engine: e }), c = cents(freqAt(L, keyFreq(k), 0.9 * FS, 1.3 * FS), keyFreq(k));
    e.destroy();
    if (!(c > 0 && c < 600 * Math.log2((n + 1) / n))) bad.push(`${horn} ${k} at ${v}, partial ${n}: ${c.toFixed(0)} ¢`);
  }
  assert.equal(bad.length, 0, bad.join('; '));
});

test('soft and loud: the mouthpiece\'s pressure grows with velocity, and so does the level', () => {
  let last = 0, lastP = 0;
  for (const v of [0.15, 0.4, 0.7, 1]) {
    const h = hold(53, P(), v), voice = h.e.voices()[0];
    assert.ok(h.level > last * 1.15, `${v}: ${h.level} after ${last}`);
    assert.ok(voice.pm > lastP, `${v}: p_m ${voice.pm}`);
    last = h.level; lastP = voice.pm;
  }
});

test('a loud low attack leaves no hole: E2 and A2 fortissimo peak under 2.7 (they leapt to 6.8, and the limiter ducked the note for most of a second)', () => {
  for (const [k, p] of [[40, {}], [45, {}], [45, { tongue: 80, breath: 2 }]]) {
    const { L } = run(P(p), [[0, 'on', k, 1]], 1.2), pk = L.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    const early = rms(L, 0.3 * FS, 0.5 * FS), late = rms(L, 0.9 * FS, 1.2 * FS), dB = 20 * Math.log10(early / late);
    assert.ok(pk < 2.7 && Math.abs(dB) < 4, `key ${k}: peak ${pk.toFixed(2)}; at 0.4 s ${dB.toFixed(1)} dB from its steady level`);
  }
});

test('brassiness: a fortissimo trombone\'s spectral centroid is over twice its pianissimo\'s; with the air made linear it rises far less (Hirschberg et al. 1996; Myers et al. 2012)', () => {
  const pp = hold(53, P(), 0.15), ff = hold(53, P(), 1), lin = hold(53, P({ shock: 0 }), 1), linpp = hold(53, P({ shock: 0 }), 0.15);
  console.log(`        (F3 centroid, harmonics: pp ${pp.centroid.toFixed(2)}, ff ${ff.centroid.toFixed(2)}; linear air pp ${linpp.centroid.toFixed(2)}, ff ${lin.centroid.toFixed(2)})`);
  assert.ok(ff.centroid > 2 * pp.centroid, 'ff over twice pp');
  assert.ok(ff.centroid > 1.6 * lin.centroid, 'the shock\'s treble');
  assert.ok(Math.abs(cents(ff.f, lin.f)) < 15, 'the same note');
});

test('as bright as a real trombone: B♭3 in a crescendo, amplitude centroid against the sound pressure 2 m away, within a quarter of the 4 partials (pianissimo) and 7.2 (at 1 Pa) measured on a narrow-bore one (Myers & Campbell 2023)', () => {
  // the sound at 1 m (the trace, before the compressor; its regulation taken off), rms, halved for 2 m
  const g = M.plan(58, P()).gain, at = (v) => {
    const e = new BrassEngine(FS);
    let sum = 0, n = 0, now = 0;
    e.post = (m) => { if (m.type !== 'trace' || now < 1) return; const x = Array.from(m.rad), mean = x.reduce((a, b) => a + b) / x.length; sum += x.reduce((a, b) => a + (b - mean) ** 2, 0) / x.length; n++; };
    const { L } = run(P(), [[0, 'on', 58, v]], 1.8, { engine: e, tap: (_, t) => { now = t; } });
    e.destroy();
    return [Math.sqrt(sum / n) / g / 2, centroid(harmonics(L, keyFreq(58), 1.2 * FS, 1.8 * FS))];
  };
  const c = [0.05, 0.6, 0.8, 0.9, 0.95, 1].map(at), i = c.findIndex(([p]) => p > 1);
  assert.ok(i > 0, `never 1 Pa: ${c.at(-1)[0]}`);
  const [[p0, s0], [p1, s1]] = [c[i - 1], c[i]], one = s0 + ((s1 - s0) * Math.log(1 / p0)) / Math.log(p1 / p0);
  console.log(`        (${c.map(([p, sc]) => `${p.toFixed(2)} Pa: ${sc.toFixed(1)}`).join(', ')}; at 1 Pa ${one.toFixed(1)})`);
  assert.ok(Math.abs(c[0][1] / 4 - 1) < 0.25, `pianissimo ${c[0][1]}`);
  assert.ok(Math.abs(one / 7.2 - 1) < 0.25, `at 1 Pa ${one}`);
});

test('the shock is in the bore: at fortissimo the wave arriving at the bell has fronts far steeper than with the air made linear, and than at pianissimo', () => {
  // the steepest rise in a period of the wave into the flare, against its swing (a sine sampled 32
  // times a period: 0.1; a jump: up to 1)
  const steep = (vel, shock = 1) => {
    let tr = null;
    const e = new BrassEngine(FS);
    e.post = (m) => { if (m.type === 'trace' && m.key === 53) tr = Float64Array.from(m.pin); };
    run(P({ shock }), [[0, 'on', 53, vel]], 1.5, { engine: e });
    e.destroy();
    let d = 0, lo = Infinity, hi = -Infinity;
    for (let i = 1; i < tr.length; i++) { d = Math.max(d, tr[i] - tr[i - 1]); lo = Math.min(lo, tr[i]); hi = Math.max(hi, tr[i]); }
    return d / (hi - lo);
  };
  const ff = steep(1), pp = steep(0.15), lin = steep(1, 0);
  console.log(`        (F3, the steepest front into the bell over its swing: pp ${pp.toFixed(2)}, ff ${ff.toFixed(2)}, ff in linear air ${lin.toFixed(2)})`);
  assert.ok(ff > 1.5 * pp && ff > 1.5 * lin);
});

test('the flugelhorn\'s cone stays mellower than the trumpet\'s cylinder at the same fortissimo', () => {
  const tp = hold(70, P({ horn: 'trumpet' }), 1), fl = hold(70, P({ horn: 'flugelhorn' }), 1);
  console.log(`        (B♭4 ff centroid: trumpet ${tp.centroid.toFixed(2)}, flugelhorn ${fl.centroid.toFixed(2)})`);
  assert.ok(fl.centroid < 0.8 * tp.centroid);
});

test('the lips\' knobs do what their hints say: tighter lips speak sooner, softer and duller, looser ones later, and far below the usual the lowest notes stay silent when soft; damp lips (low Q) speak later than firm ones, which sound brighter', () => {
  const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], KEYS = [43, 46, 50, 53, 55, 58, 60, 62, 65, 67, 70];
  const notes = (o, v) => {
    const m = KEYS.map((k) => {
      const { L } = run(P(o), [[0, 'on', k, v]], 1.3), ref = 0.7 * rms(L, 0.9 * FS, 1.3 * FS);
      let t = 0;
      while (rms(L, t * FS, (t + 0.01) * FS) < ref) t += 0.005;
      return { t, dB: 20 * Math.log10(ref), sc: centroid(harmonics(L, keyFreq(k), 0.9 * FS, 1.3 * FS)) };
    });
    return { t: med(m.map((x) => x.t)), dB: med(m.map((x) => x.dB)), sc: med(m.map((x) => x.sc)) };
  };
  const show = (n, x) => `${n} ${(1000 * x.t).toFixed(0)} ms, ${x.dB.toFixed(1)} dB, ${x.sc.toFixed(2)}`;
  const usual = notes({}, 0.3), tight = notes({ lipTension: 120 }, 0.3), loose = notes({ lipTension: -100 }, 0.3);
  const usual6 = notes({}, 0.6), tight6 = notes({ lipTension: 120 }, 0.6), loose6 = notes({ lipTension: -100 }, 0.6);
  console.log(`        (speaking, level, centroid at 0.3: ${show('usual', usual)}; ${show('+120 ¢', tight)}; ${show('−100 ¢', loose)}; at 0.6: ${show('usual', usual6)}; ${show('+120 ¢', tight6)}; ${show('−100 ¢', loose6)})`);
  assert.ok(tight.t < usual.t && usual.t < loose.t, 'speaking');
  assert.ok(tight.dB < usual.dB, 'softer');
  assert.ok(tight6.sc < usual6.sc && usual6.sc < loose6.sc, 'duller, brighter');
  assert.ok(rms(run(P({ lipTension: -250 }), [[0, 'on', 40, 0.15]], 2).L, FS, 2 * FS) < 1e-3, 'E2 with very loose lips');
  const damp = notes({ lipQ: 5 }, 0.3), firm = notes({ lipQ: 20 }, 0.3), damp6 = notes({ lipQ: 5 }, 0.6), firm6 = notes({ lipQ: 20 }, 0.6);
  console.log(`        (Q 5 ${show('at 0.3', damp)}; Q 20 ${show('at 0.3', firm)}; at 0.6 centroids ${damp6.sc.toFixed(2)}, ${firm6.sc.toFixed(2)})`);
  assert.ok(firm.t < usual.t && usual.t < damp.t, 'Q: speaking');
  assert.ok(firm.sc > damp.sc && firm6.sc > damp6.sc, 'Q: brightness');
});

test('the plunger closed darkens the note (centroid down by a quarter) and keeps it near pitch', () => {
  const open = hold(60, P(), 0.8), shut = hold(60, P({ plunger: 0.9 }), 0.8);
  console.log(`        (C4 centroid: open ${open.centroid.toFixed(2)}, plunger 90 % ${shut.centroid.toFixed(2)}; ${shut.c.toFixed(1)} ¢)`);
  assert.ok(shut.centroid < 0.75 * open.centroid);
  assert.ok(Math.abs(shut.c) < 25);
});

test('the ear remembers: a key played again is in tune sooner than the first time', () => {
  const e = new BrassEngine(FS), key = 41;
  const first = run(P(), [[0, 'on', key, 0.6], [0.5, 'off', key]], 1.2, { engine: e }).L;
  const again = run(P(), [[0, 'on', key, 0.6]], 0.5, { engine: e }).L;
  const f0 = keyFreq(key), c1 = cents(freqAt(first, f0, 0.3 * FS, 0.5 * FS), f0), c2 = cents(freqAt(again, f0, 0.3 * FS, 0.5 * FS), f0);
  console.log(`        (F1 at 0.3–0.5 s: ${c1.toFixed(1)} ¢ the first time, ${c2.toFixed(1)} ¢ again)`);
  assert.ok(Math.abs(c2) < Math.max(5, 0.5 * Math.abs(c1)));
});

test('the regulation: every key of every horn\'s compass, mezzo-forte at the defaults, within 1 dB of the trombone\'s B♭3, and every fifth of the rest within 4 dB', () => {
  const ref = hold(58, P(), DEFAULTS.velocity, 0.7, 1.2).level, off = [];
  for (const [horn] of HORNS) for (let k = LO; k <= HI; k++) {
    const own = k >= COMPASS[horn][0] && k <= COMPASS[horn][1];
    if (!own && (k - LO) % 5) continue;
    const slow = Math.max(1, 2 ** ((40 - k) / 12)), a = 0.7 * slow * FS, b = 1.2 * slow * FS; // (the bigger horns below E2 take longer to speak)
    const { L, R } = run(P({ horn }), [[0, 'on', k, DEFAULTS.velocity]], 1.2 * slow);
    const d = 20 * Math.log10(Math.hypot(rms(L, a, b), rms(R, a, b)) / Math.SQRT2 / ref);
    if (Math.abs(d) > (own ? 1 : 4)) off.push(`${horn} ${k}: ${d.toFixed(1)} dB`);
  }
  assert.equal(off.length, 0, off.join('; '));
});

test('released, every note dies away: silent within two and a half seconds (the biggest horns ring longest), no voices left', () => {
  const keys = [LO, 45, 58, 65, 77, 89, HI];
  const { L, e } = run(P(), [...keys.map((k) => [0, 'on', k, 0.8]), ...keys.map((k) => [0.8, 'off', k])], 3.3);
  assert.equal(e.voiceCount(), 0);
  assert.ok(rms(L, 3.1 * FS, 3.3 * FS) < 1e-5, `${rms(L, 3.1 * FS, 3.3 * FS)}`);
});

test('stability: seeded random combinations of extreme settings at 44.1 and 48 kHz, changed mid-note, with bends and pressure: no NaN, bounded, silent after release', () => {
  let seed = 11;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const ext = () => P({
    horn: pick(HORNS)[0], shock: pick([0, 2]), plunger: pick([0, 1]), bellSize: pick([0.6, 1.5]),
    breath: pick([0.3, 2]), lipTension: pick([-300, 300]), lipQ: pick([5, 20]), tongue: pick([2, 80]),
  });
  for (let i = 0; i < 8; i++) {
    const fs = i % 2 ? 44100 : 48000, p1 = ext(), p2 = ext(), keys = [pick([LO, 33, 40]), pick([53, 58, 64]), pick([84, 96, HI])];
    const ev = [...keys.map((k) => [0, 'on', k, 0.2 + 0.8 * rnd()]), [0.3, 'params', p2], [0.4, 'msg', { type: 'bend', value: pick([-1, 1]) }], [0.5, 'msg', { type: 'pressure', value: 1 }], ...keys.map((k) => [0.9, 'off', k])];
    const { L, R, e } = run(p1, ev, 3.6, { fs }); // (released at 0.9 s: a closed plunger on a big horn rings for two)
    let pk = 0;
    for (let j = 0; j < L.length; j++) { assert.ok(Number.isFinite(L[j] + R[j]), `${fs}: NaN with ${JSON.stringify(p1)}`); pk = Math.max(pk, Math.abs(L[j])); }
    assert.ok(pk < 10, `${fs}: peak ${pk.toFixed(2)}`);
    assert.equal(e.voiceCount(), 0, `${fs}: voices still sounding after release with ${JSON.stringify(p2)}`);
  }
});

test('presets use their own parameters, and each speaks without NaN', () => {
  const ids = new Set(Object.keys(DEFAULTS));
  for (const pr of PRESETS) {
    for (const k of Object.keys(pr.p)) assert.ok(ids.has(k), `${pr.name}: ${k}`);
    const { L } = run(P(pr.p), [[0, 'on', 55, 0.8], [0, 'on', 62, 0.8]], 1);
    let pk = 0;
    for (const v of L) { assert.ok(Number.isFinite(v), pr.name); pk = Math.max(pk, Math.abs(v)); }
    assert.ok(pk > 0.005, `${pr.name}: ${pk}`);
  }
});

test(`bends: the wheel (±2 semitones) and a key's own MPE bend (±${INSTRUMENT.mpe.bend}, as far as the slide reaches) move the slide and the lips, and the note follows (within 15 ¢)`, () => {
  const bentTo = (ev, st, key = 58) => {
    const { L } = run(P(), [...ev, [0, 'on', key, 0.6]], 2), want = keyFreq(key) * 2 ** (st / 12);
    return cents(freqAt(L, want, 1.4 * FS, 2 * FS), want);
  };
  assert.ok(Math.abs(bentTo([[0, 'msg', { type: 'bend', value: 1 }]], 2)) < 15, 'the wheel up');
  assert.ok(Math.abs(bentTo([[0, 'msg', { type: 'bend', value: -1 }]], -2)) < 15, 'the wheel down');
  assert.ok(Math.abs(bentTo([[0, 'msg', { type: 'noteBend', key: 58, value: 2 ** (-5 / 12) }]], -5)) < 15, 'a key\'s own bend down a fourth');
});

test('Quality: Medium and Low let fewer keys sound (12, 8, 5) and steepen with fewer steps; a held note keeps its pitch and level', () => {
  const ref = {};
  for (const [q, cap, it] of [['high', 12, 2], ['medium', 8, 1], ['low', 5, 1]]) {
    let live = 0;
    const { e } = run(P(), Array.from({ length: 16 }, (_, i) => [0.05 * i, 'on', 45 + 2 * i, 0.6]), 1.6, { quality: q, tap: (en, t) => { if (t > 1.2) live = Math.max(live, en.voices().filter((v) => v.down).length); } });
    assert.equal(live, cap, `${q}: keys sounding`);
    assert.equal(e.iterations(), it, `${q}: steps`);
    const { L } = run(P(), [[0, 'on', 58, 0.7]], 1.8, { quality: q });
    const f = freqAt(L, keyFreq(58), 1.2 * FS, 1.8 * FS), lvl = rms(L, 1.2 * FS, 1.8 * FS);
    if (q === 'high') Object.assign(ref, { f, lvl });
    assert.ok(Math.abs(cents(f, ref.f)) < 3 && Math.abs(lvl / ref.lvl - 1) < 0.1, `${q}: ${cents(f, ref.f).toFixed(2)} ¢, ${lvl} against ${ref.lvl}`);
  }
});

test('CPU: eight held notes (trombone, mezzo-forte, B♭1 to F4) at 48 kHz in under 40 % of real time', () => {
  const e = new BrassEngine(FS);
  e.setParams(P());
  for (const k of [34, 41, 46, 50, 53, 58, 62, 65]) e.noteOn(k, 0.6);
  const L = new Float32Array(128), R = new Float32Array(128);
  for (let s = 0; s < 0.5 * FS; s += 128) e.process(L, R, 128);
  const sec = 3, t0 = performance.now();
  for (let s = 0; s < sec * FS; s += 128) e.process(L, R, 128);
  const load = (performance.now() - t0) / (sec * 1000);
  assert.ok(load < 0.4, `${(100 * load).toFixed(1)} % of real time`);
  console.log(`        (${(100 * load).toFixed(1)} % of real time)`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
