// Timpani and Tabla checks. Run: node test/drums-tests.mjs
//
// The physics against the literature (Bessel zeros, Ramakrishna and Sondhi's composite head as
// Sathej and Adhikari computed it, Raman's measured dayan, Rayleigh's fifth and octave on the
// timpani, the plane-wave limit of air loading), then the engine against the model. Both are the
// C++ (native/instruments/drums), built as WebAssembly.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS } from '../drums/src/drums-instrument.js';
import { wasmModel } from '../drums/src/drums-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq } from '../shared/dsp.js';

const DrumEngine = await loadEngine(INSTRUMENT);
const M = await wasmModel();

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const cents = (a, b) => 1200 * Math.log2(a / b);
const find = (k, m, n) => k.modes.find((x) => x.m === m && x.n === n);

// Render through the engine in 128-sample blocks, as the AudioWorklet does. events: [{ at, fn(e) }].
function render(params, sec, events, { quality, fs = FS } = {}) {
  const e = new DrumEngine(fs);
  if (quality) e.setQuality(quality);
  e.setParams(params);
  const n = Math.round(sec * fs), L = new Float32Array(n), R = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = [...events].sort((a, b) => a.at - b.at);
  let next = 0;
  for (let s = 0; s < n; s += bl) {
    while (next < ev.length && ev[next].at * fs <= s) ev[next++].fn(e);
    e.process(bL, bR, bl);
    L.set(bL.subarray(0, Math.min(bl, n - s)), s); R.set(bR.subarray(0, Math.min(bl, n - s)), s);
  }
  return { L, R, e };
}
const hit = (key, vel = 0.7, at = 0) => ({ at, fn: (e) => e.noteOn(key, vel) });
// Amplitude of frequency f in x[a, b) (Hann-windowed Goertzel).
function tone(x, f, a, b) {
  const w = (2 * Math.PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
// The strongest frequency within ±c ¢ of f0 in x[a, b) (golden-section search on tone).
function peak(x, f0, a, b, c = 30) {
  let lo = f0 * 2 ** (-c / 1200), hi = f0 * 2 ** (c / 1200);
  for (let i = 0; i < 50; i++) { const m1 = hi - 0.618 * (hi - lo), m2 = lo + 0.618 * (hi - lo); if (tone(x, m1, a, b) > tone(x, m2, a, b)) hi = m2; else lo = m1; }
  return (lo + hi) / 2;
}
const rms = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };

console.log('physics');
test('Bessel zeros: j01, j11, j21, j02, j94 to 1e-7', () => {
  for (const [m, i, j] of [[0, 1, 2.404825558], [1, 1, 3.831705970], [2, 1, 5.135622302], [0, 2, 5.520078110], [9, 4, 24.23388526]]) assert.ok(Math.abs(M.besselZero(m, i) - j) < 1e-7, `j${m}${i} = ${M.besselZero(m, i)}`);
});
test('in a vacuum a bare head plays the Bessel ratios exactly', () => {
  const k = M.keyDrum(50, P({ air: 0 }));
  for (const md of k.modes) {
    const want = M.besselZero(md.m, md.n) / M.besselZero(1, 1);
    assert.ok(Math.abs(md.f / k.f0 / want - 1) < 1e-6, `(${md.m},${md.n}) ${md.f / k.f0} vs ${want}`);
    assert.ok(Math.abs(md.sigmaAir) < 1e-12, 'no air, no radiation');
  }
});
test('a composite head matches Sathej and Adhikari’s modes for it (density 3.125², radius 0.4)', () => {
  // their Table I, composite column, over half the (1,1): within 0.2 % below and 0.6 % above (their
  // values are numerical too, and the Ritz solve here is an upper bound on the exact head's)
  const want = [[0, 1, 1.0309], [2, 1, 3.0412], [0, 2, 3.1546], [3, 1, 4.0928], [1, 2, 4.2268], [0, 3, 4.9794], [4, 1, 5.1134], [2, 2, 5.3093]];
  const k = M.composite(3.125 ** 2, 0.4, 0.07, 2000, P({ air: 0 })), f11 = find(k, 1, 1).f;
  for (const [m, n, r] of want) {
    const got = (2 * find(k, m, n).f) / f11;
    assert.ok(got / r - 1 > -2e-3 && got / r - 1 < 6e-3, `(${m},${n}) ${got.toFixed(4)} vs ${r}`);
  }
});
test('the dayan’s syahi puts nine modes within 45 ¢ of Raman’s measured harmonics (20 ¢ rms)', () => {
  // Raman's measurements over half the (1,1), as Sathej and Adhikari tabulate them
  const want = [[0, 1, 1.03], [2, 1, 3], [0, 2, 3], [3, 1, 4], [1, 2, 4], [0, 3, 5.04], [4, 1, 5.03], [2, 2, 5.08]];
  const k = M.keyDrum(61, P({ drum: 1 })), f11 = find(k, 1, 1).f;
  let ss = 0;
  for (const [m, n, r] of want) {
    const c = cents((2 * find(k, m, n).f) / f11, r);
    ss += c * c;
    assert.ok(Math.abs(c) < 45, `(${m},${n}) ${c.toFixed(0)} ¢`);
  }
  assert.ok(Math.sqrt(ss / 9) < 20, `rms ${Math.sqrt(ss / 9).toFixed(1)} ¢`);
});
test('without its syahi the dayan is inharmonic (its (0,1) over 600 ¢ off half the (1,1))', () => {
  const k = M.keyDrum(61, P({ drum: 1, syahi: 0 }));
  assert.ok(Math.abs(cents((2 * find(k, 0, 1).f) / find(k, 1, 1).f, 1)) > 600);
});
test('timpani: the air puts the overtones near a fifth and an octave (Rayleigh), from 1.34 and 1.67', () => {
  for (const head of [1, 2]) {
    const k = M.keyDrum(50, P({ head })), r = (m) => find(k, m, 1).f / k.f0;
    assert.ok(r(2) > 1.47 && r(2) < 1.57, `(2,1) ${r(2)}`);
    assert.ok(r(3) > 1.94 && r(3) < 2.08, `(3,1) ${r(3)}`);
    assert.ok(r(4) > 2.38 && r(4) < 2.58, `(4,1) ${r(4)}`);
  }
});
test('the kettle’s air is a spring for the (0,1) mode: it rises above the open head’s', () => {
  const kettle = find(M.keyDrum(50, P()), 0, 1).f, open = find(M.keyDrum(50, P({ under: 1 })), 0, 1).f;
  assert.ok(kettle > 1.8 * open, `${kettle} vs ${open}`);
});
test('air loading in its plane-wave limit: a fine mode, open both sides, is lowered by √(1 + 2ρ/σk)', () => {
  // the (9,1) mode is far subsonic (k a = 13.4, k₀a < 1): the air on each side rides along to a depth 1/k
  const T = 3000, a = 0.33, vac = find(M.drumAt(0, a, T, P({ air: 0 })), 9, 1).f, air = find(M.drumAt(0, a, T, P({ under: 1 })), 9, 1).f;
  const k = M.besselZero(9, 1) / a, want = 1 / Math.sqrt(1 + (2 * 1.2) / (0.262 * k));
  assert.ok(Math.abs(air / vac / want - 1) < 0.03, `${air / vac} vs ${want}`);
});
test('radiation: the round (0,1) mode loses its energy to sound tenfold faster than the (1,1)', () => {
  const k = M.keyDrum(50, P());
  assert.ok(find(k, 0, 1).sigmaAir > 10 * find(k, 1, 1).sigmaAir);
  assert.ok(find(k, 0, 1).sigmaAir > 0.9 * find(k, 0, 1).sigma, 'the (0,1) mode is the air’s');
});

console.log('tuning');
test('every key’s principal sounds its note, on every drum', () => {
  for (const drum of [0, 1, 2]) for (let key = 21; key <= 108; key += 7) {
    const k = M.keyDrum(key, P({ drum }));
    assert.ok(Math.abs(cents(k.f0, keyFreq(key))) < 0.01, `drum ${drum} key ${key}: ${k.f0}`);
  }
});
test('the engine sounds the timpani’s (1,1) and (2,1) where the model has them', () => {
  const k = M.keyDrum(45, P()), { L } = render(P(), 1.5, [hit(45)]);
  for (const md of [find(k, 1, 1), find(k, 2, 1)]) {
    const f = peak(L, md.f, 4800, 4800 + 32768);
    assert.ok(Math.abs(cents(f, md.f)) < 3, `(${md.m},${md.n}) ${f} vs ${md.f}`);
  }
});

console.log('strokes');
test('struck at the centre, the timpani’s (1,1) is gone (a node), the (0,1) remains', () => {
  const k = M.keyDrum(50, P()), f11 = find(k, 1, 1).f, f01 = find(k, 0, 1).f;
  const edge = render(P(), 0.6, [hit(50)]).L, centre = render(P({ strike: 0 }), 0.6, [hit(50)]).L;
  assert.ok(tone(centre, f11, 0, 24000) < 0.02 * tone(edge, f11, 0, 24000), 'the principal vanishes');
  assert.ok(tone(centre, f01, 0, 4800) > 0.5 * tone(edge, f01, 0, 4800), 'the thud stays');
});
test('Na: a finger on the syahi’s edge kills the fundamental and spares the second harmonic', () => {
  const k = M.keyDrum(61, P({ drum: 1 })), f1 = find(k, 0, 1).f, f2 = find(k, 1, 1).f;
  const open = render(P({ drum: 1, strike: 0.92 }), 0.8, [hit(61)]).L, na = render(P({ drum: 1, strike: 0.92, rest: true, restAt: 0.5 }), 0.8, [hit(61)]).L;
  const a = 0.15 * FS, b = 0.65 * FS;
  assert.ok(tone(na, f1, a, b) < 0.1 * tone(open, f1, a, b), `fundamental ${tone(na, f1, a, b) / tone(open, f1, a, b)}`);
  assert.ok(tone(na, f2, a, b) > 0.3 * tone(open, f2, a, b), `harmonic ${tone(na, f2, a, b) / tone(open, f2, a, b)}`);
});
test('a closed stroke (the hand stays) is a dry slap: 30 dB down after 0.2 s', () => {
  const open = render(P({ drum: 1 }), 0.4, [hit(61)]).L, te = render(P({ drum: 1, stays: true }), 0.4, [hit(61)]).L;
  assert.ok(rms(te, 0.25 * FS, 0.4 * FS) < 0.03 * rms(open, 0.25 * FS, 0.4 * FS));
});
test('a soft felt mallet is darker than wood: less above 1.5 kHz for the same note', () => {
  const hi = (x) => { let s = 0; for (let f = 1500; f < 6000; f += 50) s += tone(x, f, 0, 4800) ** 2; return s; };
  const lo = (x) => tone(x, M.keyDrum(50, P()).f0, 0, 4800) ** 2;
  const soft = render(P({ beater: 1 }), 0.2, [hit(50)]).L, wood = render(P({ beater: 3 }), 0.2, [hit(50)]).L;
  assert.ok(hi(soft) / lo(soft) < 0.1 * (hi(wood) / lo(wood)));
});

console.log('tension');
test('the pedal: full pitch bend moves the principal by the pedal’s range', () => {
  const k = M.keyDrum(45, P()), f = find(k, 1, 1).f;
  const { L } = render(P({ pedal: 2 }), 1.2, [{ at: 0, fn: (e) => e.handle({ type: 'bend', value: 1 }) }, hit(45, 0.5, 0.05)]);
  const got = peak(L, f * 2 ** (2 / 12), 0.2 * FS, 0.2 * FS + 32768);
  assert.ok(Math.abs(cents(got, f) - 200) < 3, `${cents(got, f)} ¢`);
});
test('one note’s own bend: struck bent +35 ¢, −2 and +2 semitones, the principal sounds there, on every drum', () => {
  for (const [key, o] of [[64, {}], [45, {}], [61, { drum: 1 }], [48, { drum: 2 }]]) for (const c of [35, -200, 200]) {
    const p = P(o), k = M.keyDrum(key, p), f = k.modes[k.principal].f, b = 2 ** (c / 1200);
    const { L } = render(p, 0.8, [{ at: 0, fn: (e) => e.handle({ type: 'noteBend', key, value: b }) }, hit(key, 0.3)]);
    const got = cents(peak(L, f * b, 4800, 4800 + 32768, 25), f);
    assert.ok(Math.abs(got - c) < 2, `drum ${o.drum ?? 0} key ${key} bent ${c} ¢: ${got.toFixed(1)} ¢`);
  }
});
// Hooke's law in the plane of the head: what a slope w′(r) round the centre does to its tension. The
// skin shifts by u(r) to balance itself, u″ + u′/r − u/r² = −g with g = (½w′²)′ + (1 − ν)w′²/2r and the
// rim held, u(1) = 0; then N_r and N_θ from the strains u′ + ½w′² and u/r. Returned: the mean of
// ½(N_r + N_θ), and the mean of ½w′² (radius 1; E, h, ν the skin's).
function inPlane(slope, E, h, nu) {
  const N = 4000, dr = 1 / N, s2 = (r) => slope(r) ** 2, C = (E * h) / (1 - nu * nu);
  const g = (r) => (s2(r + 1e-5) - s2(r - 1e-5)) / 4e-5 + ((1 - nu) * s2(r)) / (2 * r);
  const f = (r, u, v) => [v, -g(r) - v / r + u / (r * r)];
  let r = dr, u = 0, v = 0; const U = [[r, u, v]];
  for (let i = 1; i < N; i++) { // RK4 from the centre
    const [a1, b1] = f(r, u, v), [a2, b2] = f(r + dr / 2, u + (dr / 2) * a1, v + (dr / 2) * b1);
    const [a3, b3] = f(r + dr / 2, u + (dr / 2) * a2, v + (dr / 2) * b2), [a4, b4] = f(r + dr, u + dr * a3, v + dr * b3);
    u += (dr / 6) * (a1 + 2 * a2 + 2 * a3 + a4); v += (dr / 6) * (b1 + 2 * b2 + 2 * b3 + b4); r += dr;
    U.push([r, u, v]);
  }
  const c = -u; // plus the free solution c·r that brings u to 0 at the rim
  let mean = 0, strain = 0;
  for (const [x, p, q] of U) {
    const er = q + c + s2(x) / 2, et = (p + c * x) / x;
    mean += 0.5 * C * (er + nu * et + et + nu * er) * 2 * x * dr; strain += (s2(x) / 2) * 2 * x * dr;
  }
  return { mean, strain };
}
// A bare head pressed in to a mean depth of 1 by a pad of radius β at ρ from the centre (radius 1),
// summed over its modes: under a uniform pad each mode is its value at the pad's centre × 2J₁(jβ)/jβ,
// w = (F/T) Σ p_n Φ_n / j_n², so the mean ½|∇w|² = (1/2π) Σp²/j² over (Σp²/j²)².
function padDent(rho, beta) {
  const J = (m, x) => { let s = 0; for (let i = 0; i < 200; i++) { const t = (2 * Math.PI * i) / 200; s += Math.cos(m * t - x * Math.sin(t)); } return s / 200; };
  let S = 0;
  for (let m = 0; m <= 64; m++) for (let x = Math.max(m, 0.1), a = J(m, x); x < 64; x += 0.1) { // (J_m has no zero below m)
    const b = J(m, x + 0.1);
    if ((a < 0) !== (b < 0)) {
      let lo = x, hi = x + 0.1;
      for (let i = 0; i < 25; i++) { const mid = (lo + hi) / 2; if ((J(m, mid) < 0) === (a < 0)) lo = mid; else hi = mid; }
      const p = (J(m, lo * rho) * 2 * J(1, lo * beta)) / (lo * beta), norm = (m ? 0.5 : 1) * Math.PI * J(m + 1, lo) ** 2;
      S += (p * p) / (norm * lo * lo);
    }
    a = b;
  }
  return 1 / (2 * Math.PI * S);
}
const GOAT = [1e9, 0.25e-3, 0.3], MYLAR = [4.5e9, 0.19e-3, 0.3]; // E (Pa), h (m), ν
// The drum solved again with its principal moved by a ratio b (its tension by bisection).
function retuned(k, b, p) {
  const pr = k.modes[k.principal];
  let lo = 0.3 * k.T, hi = 3 * k.T, d;
  for (let i = 0; i < 40; i++) { const T = Math.sqrt(lo * hi); d = M.drumAt(k.drum, k.a, T, p); if (find(d, pr.m, pr.n).f < b * pr.f) lo = T; else hi = T; }
  return d;
}
// A drum's state a quarter of a second after a soft stroke (which stretches it by next to nothing):
// its tension over its own and its modes' frequencies.
function held(key, p, msg) {
  const { e } = render(p, 0.35, [{ at: 0, fn: (x) => x.handle(msg) }, hit(key, 0, 0.1)]);
  return e.voices[0];
}
test('Hooke: a stretched head’s tension rises by E·h/2(1 − ν) of its mean ½|∇w|², whatever its shape', () => {
  // the engine's law against the skin's own balance in its plane, solved for a cap, a mode and a ripple
  for (const slope of [(r) => -2 * r, (r) => Math.sin(3 * r), (r) => r * r * Math.cos(9 * r)]) for (const [E, h, nu] of [GOAT, MYLAR]) {
    const { mean, strain } = inPlane(slope, E, h, nu);
    assert.ok(Math.abs(mean / (((E * h) / (2 * (1 - nu))) * strain) - 1) < 2e-3, `${mean / strain}`);
  }
});
test('the heel: its dent stretches the head as a pad pressing on a bare membrane does, summed over its modes', () => {
  const dent = padDent(0.7, 0.2), [E, h, nu] = GOAT;
  for (const mm of [5, 10]) {
    const p = P({ drum: 2, push: mm }), k = M.keyDrum(48, p), v = held(48, p, { type: 'pressure', value: 1 });
    const want = (((E * h) / (2 * (1 - nu))) * dent * (mm / 1000 / k.a) ** 2) / k.T;
    assert.ok(Math.abs((v.tension - 1) / want - 1) < 0.015, `${mm} mm: +${v.tension - 1} vs +${want}`);
  }
});
test('the heel: the bayan pressed in 10 mm sounds where the drum solved at that tension has its fundamental', () => {
  const p = P({ drum: 2, push: 10 }), k = M.keyDrum(48, p), f = find(k, 0, 1).f, [E, h, nu] = GOAT;
  const T = k.T + ((E * h) / (2 * (1 - nu))) * padDent(0.7, 0.2) * (0.01 / k.a) ** 2, want = find(M.drumAt(2, k.a, T, p), 0, 1).f;
  const { L } = render(p, 1.2, [{ at: 0, fn: (e) => e.handle({ type: 'pressure', value: 1 }) }, hit(48, 0.3, 0.1)]);
  const got = peak(L, want, 0.3 * FS, 0.3 * FS + 32768, 60);
  assert.ok(Math.abs(cents(got, want)) < 8, `${cents(got, f)} ¢ vs ${cents(want, f)} ¢`);
  assert.ok(cents(want, f) > 400, 'a loose bayan bends by more than a third');
  assert.ok(cents(Math.sqrt(T / k.T), want / f) > 150, 'and √T, which leaves out the air under the head, would be far off');
});
test('every mode follows the tension by its share of the stiffness: the first six within 10 ¢ of the drum solved again, ±2 semitones and pressed 10 mm', () => {
  let root = 0;
  for (const [key, o, modes] of [[45, {}, [[1, 1], [0, 1], [2, 1], [0, 2], [3, 1], [4, 1]]], [50, {}, [[1, 1], [0, 1], [2, 1], [0, 2], [3, 1], [4, 1]]], [48, { drum: 2 }, [[0, 1], [1, 1], [0, 2], [1, 2], [2, 1], [2, 2]]]]) {
    const p = P({ ...o, pedal: 2, push: 10 }), k = M.keyDrum(key, p);
    const at = (m, n) => k.modes.findIndex((x) => x.m === m && x.n === n);
    for (const [msg, solved] of [[{ type: 'bend', value: 1 }, () => retuned(k, 2 ** (2 / 12), p)], [{ type: 'bend', value: -1 }, () => retuned(k, 2 ** (-2 / 12), p)], [{ type: 'pressure', value: 1 }, (v) => M.drumAt(k.drum, k.a, k.T * v.tension, p)]]) {
      const v = held(key, p, msg), d = solved(v), pr = k.modes[k.principal];
      if (msg.type === 'bend') assert.ok(Math.abs(cents(v.hz[k.principal], pr.f) - 200 * msg.value) < 0.1, 'the principal by the bend asked for');
      for (const [m, n] of modes) {
        const off = cents(v.hz[at(m, n)], find(d, m, n).f);
        // (the bayan's (0,2), the other mode its closed shell holds up, more than doubles its tension at 10 mm: 55 ¢)
        assert.ok(Math.abs(off) < (o.drum === 2 && m === 0 && n === 2 && msg.type === 'pressure' ? 60 : 10), `key ${key} (${m},${n}) ${JSON.stringify(msg)}: ${off.toFixed(1)} ¢`);
        const all = msg.type === 'bend' ? find(d, pr.m, pr.n).f / pr.f : Math.sqrt(v.tension); // every mode moved alike
        root = Math.max(root, Math.abs(cents(k.modes[at(m, n)].f * all, find(d, m, n).f)));
      }
    }
  }
  assert.ok(root > 100, `moving every mode alike is up to ${root.toFixed(0)} ¢ off`);
});
test('in a vacuum the tension is all of every mode’s stiffness: each goes as √T, exactly', () => {
  const p = P({ air: 0, push: 12 }), k = M.keyDrum(50, p), v = held(50, p, { type: 'pressure', value: 1 });
  assert.ok(v.tension > 1.05);
  v.hz.forEach((f, n) => assert.ok(Math.abs(cents(f, k.modes[n].f * Math.sqrt(v.tension))) < 1e-3, `mode ${n}`));
});
test('a bend far down never runs out of tension: the bayan an octave flat, every mode below where it was', () => {
  const p = P({ drum: 2, pedal: 7 }), k = M.keyDrum(48, p);
  const { e } = render(p, 0.6, [{ at: 0, fn: (x) => { x.handle({ type: 'bend', value: -1 }); x.handle({ type: 'noteBend', value: 2 ** (-5 / 12), key: 48 }); } }, hit(48, 0, 0.1)]);
  const v = e.voices[0];
  assert.ok(Math.abs(cents(v.hz[k.principal], k.modes[k.principal].f) + 1200) < 0.5);
  v.hz.forEach((f, n) => assert.ok(f > 0.3 * k.modes[n].f && f < k.modes[n].f, `mode ${n}: ${f / k.modes[n].f}`));
});
test('the head’s own swing: its stretch is the one its energy pays for (in a vacuum, half of it, by equipartition)', () => {
  // the mean potential energy T·∫½|∇w|² is half the energy E, so the mean ½|∇w|² = E/(2πa²T); by Hooke the rise is E·h/2(1 − ν) of that
  for (const [key, o, [E, h, nu]] of [[43, { drum: 2 }, GOAT], [40, {}, MYLAR]]) {
    const p = P({ ...o, air: 0, beater: 3 }), k = M.keyDrum(key, p), { e } = render(p, 0.1, [hit(key, 1)]), v = e.voices[0];
    const T = k.T * v.tension, want = (((E * h) / (2 * (1 - nu))) * v.energy) / (2 * Math.PI * k.a ** 2 * T) / k.T;
    assert.ok(v.tension - 1 > 5e-4 && Math.abs((v.tension - 1) / want - 1) < 0.015, `+${v.tension - 1} vs +${want}`);
  }
});
test('the heel comes only with a firm press: pressure up to half (a Seaboard\'s finger at rest) leaves the drum bit for bit as it was; a firm one puts the heel in', () => {
  const press = (value, key) => ({ at: 0.02, fn: (e) => e.handle({ type: 'pressure', value, key }) });
  const plain = render(P(), 0.8, [hit(48, 0.6)]).L;
  for (const [v, key] of [[0.2, 48], [0.5, 48], [0.4, undefined]]) {
    const x = render(P(), 0.8, [hit(48, 0.6), press(v, key)]).L;
    for (let i = 0; i < x.length; i++) if (x[i] !== plain[i]) assert.fail(`pressure ${v}${key === undefined ? ' on the channel' : ''}: sample ${i} differs`);
  }
  const firm = render(P(), 0.8, [hit(48, 0.6), press(0.75, 48)]).L;
  assert.ok(firm.some((x, i) => x !== plain[i]), 'a firm press (¾) puts the heel in');
});
test('a hard stroke starts sharp and glides down as the head’s stretch relaxes', () => {
  const k = M.keyDrum(43, P({ drum: 2 })), f = find(k, 0, 1).f;
  const { L } = render(P({ drum: 2, beater: 3, push: 0 }), 1.2, [hit(43, 1)]);
  const early = peak(L, f, 0, 8192, 60), late = peak(L, f, 0.6 * FS, 0.6 * FS + 16384, 60);
  assert.ok(cents(early, late) > 0.5, `${cents(early, late).toFixed(2)} ¢`);
  assert.ok(Math.abs(cents(late, f)) < 3, `settles on the model's pitch: ${cents(late, f)} ¢`);
});

console.log('engine');
test('a forte note peaks between 0.05 and 1, with no NaN, and the drum stops once it has died', () => {
  for (const [drum, key] of [[0, 21], [0, 50], [0, 108], [1, 61], [2, 48]]) {
    const { L, e } = render(P({ drum }), 8, [hit(key, 1)]);
    let pk = 0;
    for (const v of L) { assert.ok(Number.isFinite(v)); pk = Math.max(pk, Math.abs(v)); }
    assert.ok(pk > 0.05 && pk < 1, `drum ${drum} key ${key}: ${pk}`);
    if (key > 30) assert.equal(e.voices.length, 0, `drum ${drum} key ${key} still sounds`);
  }
});
test('extreme settings at 44.1 kHz stay finite', () => {
  for (const o of [{ air: 3, depth: 0.25, size: 0.6, beater: 3 }, { air: 0, loss: 0.1, size: 1.6, head: 1 }, { drum: 1, syahi: 2, size: 0.6, beater: 3, push: 20 }, { drum: 2, under: 1, mic: 0, loss: 10 }]) {
    const { L } = render(P(o), 0.5, [hit(21, 1), hit(64, 1), hit(108, 1), { at: 0.1, fn: (e) => e.handle({ type: 'pressure', value: 1 }) }, { at: 0.2, fn: (e) => e.handle({ type: 'bend', value: -1 }) }], { fs: 44100 });
    for (const v of L) assert.ok(Number.isFinite(v) && Math.abs(v) < 4, JSON.stringify(o));
  }
});
test('striking a ringing drum again strikes the same head (one voice)', () => {
  const { e } = render(P(), 0.5, [hit(50), hit(50, 0.7, 0.2)]);
  assert.equal(e.voices.length, 1);
});
test('Let it ring off: releasing the key lays a hand on the head', () => {
  const ring = render(P(), 1, [hit(50), { at: 0.2, fn: (e) => e.noteOff(50) }]).L;
  const damp = render(P({ ring: false, hand: 0.1 }), 1, [hit(50), { at: 0.2, fn: (e) => e.noteOff(50) }]).L;
  assert.ok(rms(damp, 0.6 * FS, FS) < 0.01 * rms(ring, 0.6 * FS, FS));
});
test('a drum the page offers sounds the same as one the engine builds', () => {
  const a = render(P({ drum: 1 }), 0.3, [hit(61)]).L;
  const b = render(P({ drum: 1 }), 0.3, [{ at: 0, fn: (e) => e.noteOn(61, 0.7, M.noteData(61, P({ drum: 1 }))) }]).L;
  for (let i = 0; i < a.length; i++) assert.ok(Math.abs(a[i] - b[i]) < 1e-6, `sample ${i}`);
});
test('Quality: Medium and Low play fewer modes and fewer drums, at the same pitch', () => {
  for (const [q, modes, max] of [['high', 40, 32], ['medium', 26, 16], ['low', 14, 8]]) {
    const ev = Array.from({ length: 40 }, (_, i) => hit(40 + i, 0.5, i * 0.005));
    const { e } = render(P(), 0.4, ev, { quality: q });
    assert.ok(e.voices.length <= max + 1, `${q}: ${e.voices.length}`);
    assert.equal(e.voices[0].modes, modes);
  }
  const f = M.keyDrum(45, P()).f0, x = render(P(), 1, [hit(45)], { quality: 'low' }).L;
  assert.ok(Math.abs(cents(peak(x, f, 4800, 4800 + 32768), f)) < 3);
});
test('CPU: ten drums render at least 8× faster than real time', () => {
  const e = new DrumEngine(FS);
  e.setParams(P());
  for (let i = 0; i < 10; i++) e.noteOn(40 + 2 * i, 0.8, M.noteData(40 + 2 * i, P()));
  const bL = new Float32Array(128), bR = new Float32Array(128), t0 = performance.now(), sec = 2;
  for (let s = 0; s < sec * FS; s += 128) e.process(bL, bR, 128);
  const t = (performance.now() - t0) / 1000;
  assert.ok(t < sec / 8, `${(sec / t).toFixed(1)}× real time`);
});

if (failures) { console.log(`\n${failures} failed`); process.exit(1); }
console.log('\nall passed');
