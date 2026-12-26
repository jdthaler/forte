// NMR Spin Echo checks. Run: node test/nmr-tests.mjs
//
// The model (the spins' quantum mechanics, in C++ built as WebAssembly) against results worked out
// by hand: Pascal's-triangle multiplets, the AB quartet's closed form, the first-order J
// modulation of a Hahn echo, the line shapes' Fourier transforms and the diffusion attenuation of
// an echo in a gradient (Hahn 1950, Carr and Purcell 1954), the echoes' sign (Meiboom and Gill
// 1958). Then the engine against the model: pitch, chord, decay, echoes, echo trains, the
// Receiver view, saturation, the receiver, bend, level and Quality.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS } from '../nmr/src/nmr-instrument.js';
import { wasmModel } from '../nmr/src/nmr-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq } from '../shared/dsp.js';
import { tunedFreq } from '../shared/tuning.js';

const NmrEngine = await loadEngine(INSTRUMENT);
const model = await wasmModel();

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const P = (o = {}) => ({ ...DEFAULTS, noise: -100, ...o });
const TAU = 2 * Math.PI;

// Play a script through the engine in 128-sample blocks, as the AudioWorklet does: events
// [{ at (s), on: key, vel } | { at, off: key } | { at, pedal: bool } | { at, bend } | { at, press, key }],
// for sec seconds.
function play(params, events, sec, { quality, engine } = {}) {
  const e = engine ?? new NmrEngine(FS);
  if (quality) e.setQuality(quality);
  e.setParams(params);
  const n = Math.round(sec * FS), L = new Float32Array(n), R = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = [...events].sort((a, b) => a.at - b.at);
  let j = 0;
  for (let s = 0; s < n; s += bl) {
    while (j < ev.length && ev[j].at * FS <= s + 1e-6) {
      const x = ev[j++];
      if (x.on !== undefined) e.noteOn(x.on, x.vel ?? 1);
      if (x.off !== undefined) e.noteOff(x.off);
      if (x.pedal !== undefined) e.setSustain(x.pedal);
      if (x.bend !== undefined) e.handle?.({ type: 'bend', value: x.bend });
      if (x.press !== undefined) e.handle({ type: 'pressure', key: x.key ?? -1, value: x.press });
    }
    e.process(bL, bR, bl);
    const m = Math.min(bl, n - s);
    L.set(bL.subarray(0, m), s); R.set(bR.subarray(0, m), s);
  }
  return { L, R, e };
}
const note = (key, params, sec, vel = 1) => play(params, [{ at: 0, on: key, vel }], sec);
// Amplitude of frequency f in x[a, b) (Hann-windowed Goertzel), as a sine's amplitude.
function tone(x, f, a, b) {
  const w = (TAU * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((TAU * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return (4 * Math.hypot(re, im)) / (b - a);
}
// The strongest frequency within ±20 ¢ of f0 in x[a, b) (golden-section search on tone).
function peak(x, f0, a, b) {
  let lo = f0 * 2 ** (-20 / 1200), hi = f0 * 2 ** (20 / 1200);
  for (let i = 0; i < 50; i++) { const m1 = hi - 0.618 * (hi - lo), m2 = lo + 0.618 * (hi - lo); if (tone(x, m1, a, b) > tone(x, m2, a, b)) hi = m2; else lo = m1; }
  return (lo + hi) / 2;
}
const cents = (a, b) => 1200 * Math.log2(a / b);
// The quadrature envelope |L + iR| at time t (s), averaged over a few ms.
const envAt = ({ L, R }, t, w = 0.003) => {
  const a = Math.max(0, Math.round((t - w / 2) * FS)), b = Math.min(L.length, Math.round((t + w / 2) * FS));
  let s = 0;
  for (let i = a; i < b; i++) s += Math.hypot(L[i], R[i]);
  return s / Math.max(1, b - a);
};
// its largest value within ±w/2 of t: an echo's top
const peakEnv = ({ L, R }, t, w = 0.004) => {
  let m = 0;
  for (let i = Math.max(0, Math.round((t - w / 2) * FS)); i < Math.min(L.length, Math.round((t + w / 2) * FS)); i++) m = Math.max(m, Math.hypot(L[i], R[i]));
  return m;
};
// π pulses are asked for on the engine's 128-sample blocks: these times fall on them (each fires a
// little later, once the receiver has closed: e.pulsedAt)
const onBlock = (t) => (Math.round((t * FS) / 128) * 128) / FS;
// a note's start, as it would be in a perfect field (once the receiver has opened, at 2 ms)
const startOf = (key, o) => envAt(note(key, { ...o, shim: 0.2 }, 0.01), 0.003, 0.001);
const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };

// the lines near f (Hz), within ±w Hz
const near = (lines, f, w) => lines.filter((l) => Math.abs(l.f - f) < w);
const sum = (ls) => ls.reduce((s, l) => s + l.intensity, 0);

console.log('physics');
test('the key\'s magnet puts the sample\'s lowest line on the note: A4 is ethanol\'s CH₃ at 1.06 ppm in a 415 MHz (9.75 T) magnet; B₀ = 2π f₀/γ', () => {
  const k = model.keySystem(69, P());
  assert.ok(Math.abs(k.f0 - 440 / 1.06e-6) < 1e-3, `${k.f0}`);
  assert.ok(Math.abs(k.B0 - k.f0 / 42.577478518e6) < 1e-9);
  assert.ok(Math.abs(k.fAnchor - 440) < 1e-9);
  const top = model.keySystem(108, P());
  assert.ok(top.B0 > model.STRONGEST_T, 'C8 needs a magnet past any built');
  assert.ok(model.keySystem(88, P()).B0 < model.STRONGEST_T && model.keySystem(89, P()).B0 > model.STRONGEST_T, 'E6 is within reach of the strongest (30.5 T), F6 not');
});
test('each group\'s lines carry its share of the protons (ethanol 3 : 2 : 1, ethyl acetate 3 : 3 : 2, 2-propanol 6 : 1), and every line adds to the start of the signal', () => {
  for (const [sample, want] of [['ethanol', [3, 2, 1]], ['ethylAcetate', [3, 3, 2]], ['propanol', [6, 1]], ['water', [1]]]) {
    const k = model.keySystem(100, P({ sample })), s = model.sample(sample), N = want.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum(k.lines) - 1) < 1e-9, `${sample}: total ${sum(k.lines)}`);
    s.groups.forEach((g, i) => {
      const got = sum(near(k.lines, g.ppm * 1e-6 * k.f0, 60));
      assert.ok(Math.abs(got - want[i] / N) < 1e-6, `${sample} group ${i}: ${got} vs ${want[i] / N}`);
    });
  }
});
test('first order (a strong magnet): each multiplet is Pascal\'s triangle at J spacing (ethanol\'s CH₃ 1 : 2 : 1, ethyl acetate\'s CH₂ 1 : 3 : 3 : 1, 2-propanol\'s CH 1 : 6 : 15 : 20 : 15 : 6 : 1)', () => {
  for (const [sample, group, n, J, total] of [['ethanolFast', 0, 2, 7, 6], ['ethylAcetate', 2, 3, 7, 8], ['propanol', 1, 6, 6, 7]]) {
    const s = model.sample(sample), k = model.keySystem(108, P({ sample }));
    const c = s.groups[group].ppm * 1e-6 * k.f0, nH = s.groups[group].n;
    for (let m = 0; m <= n; m++) {
      const got = sum(near(k.lines, c + (m - n / 2) * J, 0.5)), want = (nH / total) * binom(n, m) / 2 ** n;
      assert.ok(Math.abs(got - want) < 2e-3 * want + 1e-5, `${sample} line ${m}: ${got.toFixed(5)} vs ${want.toFixed(5)}`);
    }
  }
});
test('second order: two coupled protons make the AB quartet, ν = ν̄ ± J/2 ± D/2 with D = √(Δν² + J²), inner lines (1 + J/D)/(1 − J/D) times the outer', () => {
  for (const [dppm, J, f0] of [[0.1, 10, 100e6], [0.05, 12, 60e6], [0.02, 7, 100e6]]) {
    const k = model.customSystem([{ n: 1, ppm: 2 }, { n: 1, ppm: 2 + dppm }], [{ a: 0, b: 1, J }], f0);
    const dv = dppm * 1e-6 * f0, D = Math.hypot(dv, J), c = (2 + dppm / 2) * 1e-6 * f0;
    const want = [[c - J / 2 - D / 2, 1 - J / D], [c + J / 2 - D / 2, 1 + J / D], [c - J / 2 + D / 2, 1 + J / D], [c + J / 2 + D / 2, 1 - J / D]];
    assert.equal(k.lines.length, 4);
    want.forEach(([f, a], i) => {
      assert.ok(Math.abs(k.lines[i].f - f) < 1e-6, `line ${i}: ${k.lines[i].f} vs ${f}`);
      assert.ok(Math.abs(k.lines[i].intensity - a / 4) < 1e-9, `line ${i}: ${k.lines[i].intensity} vs ${a / 4}`);
    });
  }
});
test('a π pulse refocuses the chemical shifts: water comes back whole at 2τ, whenever the pulse', () => {
  for (const tau of [0.0013, 0.05, 0.31]) {
    const s = model.keySignal(60, P({ sample: 'water' }), [tau], 2 * tau);
    assert.ok(Math.abs(s.re - 1) < 1e-9 && Math.abs(s.im) < 1e-9, `τ ${tau}: ${s.re}, ${s.im}`);
  }
});
test('the π pulses have Meiboom and Gill\'s phase: every echo of a train has the note\'s sign, where Carr and Purcell\'s would alternate', () => {
  for (let n = 0; n <= 5; n++) {
    const tau = 0.2, s = model.keySignal(60, P({ sample: 'water' }), Array.from({ length: n }, (_, i) => tau * (2 * i + 1)), 2 * tau * n);
    assert.ok(Math.abs(s.re - 1) < 1e-9 && Math.abs(s.im) < 1e-9, `after ${n} pulses: ${s.re}, ${s.im}`);
  }
});
test('but not the J couplings: the echo at 2τ is Σ_g n_g Π_h cos(2πJ_gh τ)^n_h / N (first order; ethanol in DMSO, both couplings)', () => {
  const s = model.sample('ethanol'), N = 6, groups = s.groups, couplings = s.couplings;
  for (const tau of [0.004, 0.017, 0.05, 0.123]) {
    let want = 0;
    groups.forEach((g, i) => {
      let f = g.n;
      for (const c of couplings) {
        const other = c.a === i ? c.b : c.b === i ? c.a : -1;
        if (other >= 0) f *= Math.cos(TAU * c.J * tau) ** groups[other].n;
      }
      want += f / N;
    });
    const got = model.customSignal(groups, couplings, 1e11, [tau], 2 * tau); // a magnet so strong that J ≪ Δν
    assert.ok(Math.abs(got.re - want) < 1e-4 && Math.abs(got.im) < 1e-6, `τ ${tau}: ${got.re.toFixed(5)} vs ${want.toFixed(5)}`);
  }
});
test('the field\'s spread: the fade is the profile\'s Fourier transform (Lorentzian e^(−πΔν t), Gaussian, a gradient\'s sinc), by brute force over the distribution', () => {
  const W = 1; // FWHM, Hz: S = 2π W t
  const dists = {
    lorentz: (x) => (W / 2 / Math.PI) / (x * x + (W / 2) ** 2),
    gauss: (x) => { const sg = W / 2.3548200450309493; return Math.exp(-(x * x) / (2 * sg * sg)) / (sg * Math.sqrt(TAU)); },
    gradient: (x) => (Math.abs(x) <= W / 2 ? 1 / W : 0),
  };
  for (const [name, pdf] of Object.entries(dists)) {
    for (const t of [0.1, 0.4, 0.9, 1.7]) {
      let s = 0, norm = 0;
      const lim = name === 'lorentz' ? 2000 : 6, n = name === 'lorentz' ? 4e6 : 2e4;
      for (let i = 0; i < n; i++) { const x = -lim + ((i + 0.5) / n) * 2 * lim, p = pdf(x); s += p * Math.cos(TAU * x * t); norm += p; }
      const want = s / norm, got = model.dephasing(name, TAU * W * t);
      assert.ok(Math.abs(got - want) < 2e-3, `${name} at ${t} s: ${got.toFixed(4)} vs ${want.toFixed(4)}`);
    }
  }
});
test('one magnet for every key (The key sets the receiver): 60 MHz is 1.41 T whatever the key, its lowest group on the note and the others (δ − δ_lowest) × 60 Hz above it', () => {
  // Tr(F₊[H, F₋]) sees the shifts alone, since the couplings commute with the total spin: however
  // the lines lean, each molecule's average frequency is its protons' mean shift
  const GROUPS = { ethanol: [[3, 1.06], [2, 3.44], [1, 4.63]], water: [[1, 4.79]], ethylAcetate: [[3, 1.26], [3, 2.05], [2, 4.12]], propanol: [[6, 1.22], [1, 4.04]] };
  for (const [sample, g] of Object.entries(GROUPS)) for (const magnet of [20, 60, 400, 1000]) for (const key of [21, 60, 96]) {
    const s = model.keySystem(key, P({ sample, tunes: 'receiver', magnet })), f = keyFreq(key), lo = Math.min(...g.map((x) => x[1]));
    assert.ok(s.ok && Math.abs(s.f0 - magnet * 1e6) < 1 && Math.abs(s.B0 - magnet / 42.577478518) < 1e-6 && Math.abs(s.fAnchor - f) < 1e-9, `${sample} ${magnet} ${key}: ${s.f0} ${s.B0} ${s.fAnchor}`);
    const N = g.reduce((a, [n]) => a + n, 0), mean = f + g.reduce((a, [n, d]) => a + (n / N) * (d - lo) * magnet, 0);
    const got = s.lines.reduce((a, l) => a + l.intensity * l.f, 0);
    assert.ok(Math.abs(got - mean) < 1e-6 * magnet, `${sample} at ${magnet} MHz on ${key}: mean ${got} against ${mean}`);
    if (magnet >= 400) for (const [n, d] of g) { // first order: each group's own lines average to its shift
      const own = near(s.lines, f + (d - lo) * magnet, 25), at = own.reduce((a, l) => a + l.intensity * l.f, 0) / sum(own);
      assert.ok(Math.abs(sum(own) - n / N) < 0.02 && Math.abs(at - (f + (d - lo) * magnet)) < 0.3, `${sample} ${d} ppm: ${at}, ${sum(own)}`);
    }
  }
});
test('the magnet alone shapes the spectrum: at the strength the key would have chosen, the receiver\'s lines are the same ones', () => {
  for (const key of [33, 60, 81]) {
    const a = model.keySystem(key, P()), b = model.keySystem(key, P({ tunes: 'receiver', magnet: a.f0 / 1e6 }));
    assert.equal(a.lines.length, b.lines.length);
    a.lines.forEach((l, i) => assert.ok(Math.abs(l.f - b.lines[i].f) < 1e-6 && Math.abs(l.intensity - b.lines[i].intensity) < 1e-9, `${key}, line ${i}: ${l.f} ${b.lines[i].f}`));
  }
});

console.log('engine');
test('a note sounds on its key (water, within 0.2 ¢), and follows the keyboard\'s tuning: A = 415 Hz, ¼-comma meantone (E4 −3.42 ¢, C4 +10.26 ¢)', () => {
  const sharp = { sample: 'water', shim: 0.2, t2: 20, t1: 30, acquire: 'ring' };
  for (const [k, o, c] of [[69, {}, 0], [45, {}, 0], [69, { pitch: 415 }, cents(415, 440)], [64, { temperament: 'meantone' }, -3.42], [60, { temperament: 'meantone' }, 10.26]]) {
    const f = keyFreq(k) * 2 ** (c / 1200);
    assert.ok(Math.abs(cents(tunedFreq(P(o), k), f)) < 0.01, `${k}: shared/tuning.js agrees`);
    const x = note(k, P({ ...sharp, ...o }), 1.2).L, got = peak(x, f, 2400, 2400 + 49152);
    assert.ok(Math.abs(cents(got, f)) < 0.2, `${k}: ${cents(got, f).toFixed(3)} ¢`);
  }
});
test('a molecule is a chord: ethanol\'s CH₂ and OH sound at 3.44/1.06 and 4.63/1.06 of its CH₃, the note', () => {
  const x = note(57, P({ shim: 0.5, t2: 5, t1: 5 }), 1).L, f = keyFreq(57);
  for (const r of [1, 3.44 / 1.06, 4.63 / 1.06]) {
    const a = tone(x, f * r, 1200, 1200 + 32768), off = tone(x, f * r + 30, 1200, 1200 + 32768); // (30 Hz off: past the multiplets)
    assert.ok(a > 10 * off, `${r.toFixed(3)}: ${a} against ${off}`);
  }
});
test('with one magnet, the chord keeps its hertz and not its ratios (ethanol at 200 MHz: +476 and +714 Hz on A2 and on A5), in tune with the keyboard, and a fade is as long on every key', () => {
  const o = P({ tunes: 'receiver', magnet: 200, shim: 0.5, t2: 5, t1: 5 });
  for (const key of [45, 81]) for (const q of [{}, { pitch: 415 }]) {
    const p = { ...o, ...q }, x = note(key, p, 1).L, f = tunedFreq(p, key);
    for (const d of [0, 2.38, 3.57]) {
      const a = tone(x, f + d * 200, 1200, 1200 + 32768), off = tone(x, f + d * 200 + 30, 1200, 1200 + 32768);
      assert.ok(a > 10 * off, `${key} +${d * 200} Hz: ${a} against ${off}`);
    }
  }
  const e = new NmrEngine(FS), later = { ...o, sample: 'water', pitch: 415, shim: 0.2 }; // the key's spins are kept from strike to strike, but not past a new tuning
  play({ ...later, pitch: 440 }, [{ at: 0, on: 69 }, { at: 0.02, off: 69 }], 0.1, { engine: e });
  const x = play(later, [{ at: 0.02, on: 69 }], 1.2, { engine: e }).L;
  assert.ok(Math.abs(cents(peak(x, 415, 3600, 3600 + 49152), 415)) < 0.2, 'a new pitch is heard on the next strike');
  const w = P({ sample: 'water', tunes: 'receiver', magnet: 400, shim: 20, t2: 5, t1: 10, acquire: 'ring' }), want = Math.exp(-0.1 / 5 - Math.PI * 20e-9 * 400e6 * 0.1);
  for (const key of [33, 69, 105]) { const r = note(key, w, 0.3), got = envAt(r, 0.15) / envAt(r, 0.05); assert.ok(Math.abs(got / want - 1) < 0.03, `${key}: ${got.toFixed(4)} vs ${want.toFixed(4)}`); }
});
test('the fade: water\'s note falls as e^(−t/T₂ − πΔν t), Δν the shim\'s share of the Larmor frequency', () => {
  const shim = 10, t2 = 2, key = 60, o = P({ sample: 'water', shim, t2, t1: 10, acquire: 'ring' });
  const r = note(key, o, 0.6), f0 = model.keySystem(key, o).f0, dv = shim * 1e-9 * f0;
  const want = Math.exp(-0.3 / t2 - Math.PI * dv * 0.3), got = envAt(r, 0.4) / envAt(r, 0.1);
  assert.ok(Math.abs(got / want - 1) < 0.02, `${got.toFixed(4)} vs ${want.toFixed(4)}`);
});
test('Hahn\'s echo: hold a key, press the pedal at τ, and the faded note swells back at 2τ to e^(−2τ/T₂) of its start', () => {
  const t2 = 1.5, o = P({ sample: 'water', shim: 400, t2, t1: 5 }), tau = onBlock(0.24);
  const r = play(o, [{ at: 0, on: 60, vel: 1 }, { at: tau, pedal: true }], 0.8);
  const at = r.e.pulsedAt; // once the receiver has closed
  assert.ok(at > tau && at < tau + 0.002, `the pulse ${((at - tau) * 1000).toFixed(2)} ms after the pedal`);
  const start = startOf(60, o), dead = envAt(r, tau - 0.01), echo = peakEnv(r, 2 * at);
  assert.ok(dead < 0.02 * start, `dephased before the pulse: ${dead / start}`);
  const want = Math.exp(-2 * at / t2);
  assert.ok(Math.abs(echo / start / want - 1) < 0.03, `echo ${(echo / start).toFixed(4)} vs ${want.toFixed(4)}`);
  assert.ok(envAt(r, 2 * at + 0.05) < 0.1 * echo, 'and it fades again');
  assert.equal(r.e.pulses, 1);
});
test('an echo train (CPMG): with the pedal held, π pulses every echo time bring an echo after each, falling by T₂ alone', () => {
  const t2 = 1, sp = onBlock(0.16), o = P({ sample: 'water', shim: 400, t2, t1: 5, train: true, spacing: sp });
  const r = play(o, [{ at: 0, on: 60, vel: 1 }, { at: sp / 2, pedal: true }], 1.2);
  const start = startOf(60, o), first = r.e.pulsedAt - (r.e.pulses - 1) * sp;
  // each pulse puts the next echo as far after it as the last echo was before it
  for (let n = 1, t = 0; n <= 6; n++) {
    t = 2 * (first + (n - 1) * sp) - t;
    const got = peakEnv(r, t) / start, want = Math.exp(-t / t2);
    assert.ok(Math.abs(got / want - 1) < 0.04, `echo ${n} at ${t.toFixed(2)} s: ${got.toFixed(4)} vs ${want.toFixed(4)}`);
    // Meiboom and Gill's phase: at its top each echo stands as the note began, real and positive
    const i = Math.round(t * FS);
    assert.ok(r.L[i] > 0.95 * Math.hypot(r.L[i], r.R[i]), `echo ${n}'s sign: ${r.L[i].toFixed(4)}, ${r.R[i].toFixed(4)}`);
  }
  assert.ok(r.e.pulses >= 5);
});
test('the receiver is blanked for each π pulse, as a spectrometer\'s is: it closes over 1 ms, the pulse fires, and it opens as the probe rings down; heard open, the pulse would click, turning the imaginary channel over at once', () => {
  const tau = onBlock(0.3), r = play(P({ sample: 'water', shim: 1, t2: 3, t1: 3 }), [{ at: 0, on: 69, vel: 1 }, { at: tau, pedal: true }], 0.4);
  const at = Math.round(r.e.pulsedAt * FS), before = envAt(r, tau - 0.005);
  assert.ok(Math.hypot(r.L[at], r.R[at]) < 1e-3 * before, `shut at the pulse: ${Math.hypot(r.L[at], r.R[at]) / before}`);
  assert.ok(envAt(r, r.e.pulsedAt + 0.004) > 0.95 * before, 'and open again 3 ms after');
  // no click: the third difference around the pulse stays under 1 % of the signal (a jump of the
  // imaginary channel to its negative would be up to twice it)
  const d3 = (x, a, b) => { let m = 0; for (let i = a; i < b; i++) m = Math.max(m, Math.abs(x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3])); return m; };
  for (const [ch, x] of [['real', r.L], ['imaginary', r.R]]) {
    const near = d3(x, at - 240, at + 240);
    assert.ok(near < 0.01 * before, `${ch}: ${(near / before).toFixed(4)} of the signal`);
  }
});
test('the Receiver view draws what is heard: a frame\'s signal is the sound\'s tones, measured at that moment, couplings\' beat, fade, echoes and all, at every Quality; past four keys the frames come in parts', () => {
  // the size of the tone at f in L + iR at time t, through a Hann window reaching w either side, as a share of a full note
  const size = ({ L, R }, f, t, w) => {
    let re = 0, im = 0, sum = 0;
    for (let i = Math.ceil((t - w) * FS); i < (t + w) * FS; i++) {
      const h = 0.5 + 0.5 * Math.cos((Math.PI * (i / FS - t)) / w), a = TAU * f * (i / FS - t);
      re += h * (L[i] * Math.cos(a) + R[i] * Math.sin(a)); im += h * (R[i] * Math.cos(a) - L[i] * Math.sin(a)); sum += h;
    }
    return Math.hypot(re, im) / sum / 0.25;
  };
  // [sample, key, π pulse at, window (s: short beside a beat, long enough to part the tones), the tones (ppm), Quality];
  // C2 is so weak a magnet that the CH₃ and OH of ethanol in chloroform (1.25 and 1.32 ppm) are 4 Hz apart: one tone
  for (const [sample, key, pulse, w, tones, quality] of [
    ['ethanol', 60, 0, 0.006, [1.06, 3.44, 4.63]], ['ethanol', 72, 0.2, 0.004, [1.06, 3.44, 4.63]], ['ethanol', 72, 0.2, 0.004, [1.06, 3.44, 4.63], 'low'],
    ['ethylAcetate', 72, 0.15, 0.006, [1.26, 2.05, 4.12]], ['propanol', 72, 0.13, 0.004, [1.22, 4.04]], ['water', 60, 0.2, 0.006, [4.79]],
    ['ethanolFast', 36, 0.2, 0.008, [1.2675, 3.72]],
  ]) {
    const o = P({ sample, shim: 4, t2: 3, t1: 3, acquire: 'ring' }), e = new NmrEngine(FS), frames = [];
    e.post = (m) => { if (m.type === 'frame') frames.push(...m.voices); };
    const tau = onBlock(pulse), r = play(o, [{ at: 0, on: key }, ...(pulse ? [{ at: tau, pedal: true }] : [])], 1, { quality, engine: e });
    const f0 = keyFreq(key) / (Math.min(...model.sample(sample).groups.map((g) => g.ppm)) * 1e-6);
    let n = 0, least = 1;
    for (const v of frames) {
      if (v.age < w + 0.003 || v.age > 0.95 || (pulse && Math.abs(v.age - e.pulsedAt) < w + 0.003)) continue; // (the receiver shut or opening)
      const want = tones.reduce((s, ppm) => s + size(r, ppm * 1e-6 * f0, v.age, w), 0);
      assert.ok(Math.abs(v.heard - want) < 0.01, `${sample} ${key} ${quality ?? ''} at ${v.age.toFixed(3)} s: drawn ${v.heard.toFixed(3)}, heard ${want.toFixed(3)}`);
      n++; least = Math.min(least, want / v.bound);
    }
    assert.ok(n > 20, `${n} frames`);
    if (sample === 'ethanol') assert.ok(least < 0.1, `the test should see the couplings empty the note: ${least}`);
  }
  const e = new NmrEngine(FS), keys = [48, 50, 52, 53, 55, 57], got = [];
  e.post = (m) => { if (m.type === 'frame') got.push(m); };
  play(P(), keys.map((on) => ({ at: 0, on })), 0.02, { engine: e });
  assert.deepEqual(got.slice(-2).map((m) => m.from), [0, 4]);
  assert.deepEqual(got.slice(-2).flatMap((m) => m.voices.map((v) => v.key)).sort((a, b) => a - b), keys);
});
test('Press: the spins held. A firm press drives the shims against a held key\'s spread, unwinding the phase it gave its spins (a gradient echo, with no π pulse) and holding them so: the note comes back and fades by T₂ alone; a lighter press, less; a resting finger, nothing', () => {
  const o = P({ sample: 'water', shim: 400, t2: 1, t1: 5, acquire: 'ring', noise: -120 });
  const run = (press, sec = 1) => play(o, [{ at: 0, on: 60 }, { at: 0, on: 64 }, ...(press === undefined ? [] : [{ at: 0.05, press, key: 60 }])], sec);
  const plain = run(), resting = run(0.45), full = run(1), half = run(0.75);
  assert.deepEqual(resting.L, plain.L, 'a finger at rest');
  assert.equal(full.e.pulses, 0, 'no π pulse');
  assert.equal(full.e.mz(60), plain.e.mz(60), 'its magnetisation along the field untouched');
  assert.equal(full.e.mz(64), plain.e.mz(64), 'nor the other key\'s');
  // key 60 alone, refocused: at its start (in a perfect field) times e^(−t/T₂), within 5 %
  const alone = play(o, [{ at: 0, on: 60 }, { at: 0.05, press: 1, key: 60 }], 1);
  const want = startOf(60, o) * Math.exp(-0.7 / 1), got = envAt(alone, 0.7, 0.01);
  assert.ok(Math.abs(got / want - 1) < 0.05, `refocused: ${(got / want).toFixed(3)} of e^(−t/T₂)`);
  assert.ok(envAt(full, 0.7, 0.01) > 3 * envAt(plain, 0.7, 0.01), `${envAt(full, 0.7, 0.01)} vs ${envAt(plain, 0.7, 0.01)}`);
  assert.ok(envAt(half, 0.7, 0.01) > envAt(plain, 0.7, 0.01) && envAt(half, 0.7, 0.01) < envAt(full, 0.7, 0.01), 'a lighter press, less');
  // it comes back as the phase unwinds, over a tenth of a second and more: no jump
  const e = [0.06, 0.1, 0.15, 0.2, 0.3].map((t) => envAt(alone, t, 0.01));
  assert.ok(e[0] < 0.3 * want * Math.exp(0.6), `10 ms on: ${(e[0] / (want * Math.exp(0.6))).toFixed(2)}`);
  assert.ok(e.every((x, i) => i === 0 || x > e[i - 1]), `rising: ${e.map((x) => x.toFixed(4)).join(' ')}`);
});
test('diffusion in a gradient steals the echo: exp(−⅔ γ²G² D τ³), γG = 2πΔν/L (Hahn 1950; Carr and Purcell 1954)', () => {
  const shim = 2000, t2 = 20, key = 96, tau = onBlock(0.15), o = P({ sample: 'water', profile: 'gradient', shim, t2, t1: 30, acquire: 'ring' });
  const k = model.keySystem(key, o), D = model.sample('water').D, gG = (TAU * shim * 1e-9 * k.f0) / model.COIL_M;
  const r = play(o, [{ at: 0, on: key, vel: 1 }, { at: tau, pedal: true }], 2 * tau + 0.05);
  const at = r.e.pulsedAt, got = peakEnv(r, 2 * at, 0.002) / startOf(key, o);
  const want = Math.exp(-2 * at / t2) * Math.exp((-2 / 3) * gG * gG * D * at ** 3);
  assert.ok(want < 0.8, `the test should see diffusion: ${want}`);
  assert.ok(Math.abs(got / want - 1) < 0.05, `${got.toFixed(4)} vs ${want.toFixed(4)}`);
});
test('saturation: a 90° pulse leaves no magnetisation along the field, which comes back by T₁; a key struck again too soon is quieter by 1 − e^(−t/T₁)', () => {
  const t1 = 0.8, o = P({ sample: 'water', t1, t2: 0.5, acquire: 'ring' });
  const r = play(o, [{ at: 0, on: 60, vel: 1 }], 0.3);
  const want = 1 - Math.exp(-0.3 / t1);
  assert.ok(Math.abs(r.e.mz(60) - want) < 2e-3, `mz ${r.e.mz(60)} vs ${want}`);
  const again = play(o, [{ at: 0, on: 60, vel: 1 }, { at: 0.3, on: 60, vel: 1 }], 0.35);
  const fresh = envAt(again, 0.02), second = envAt(again, 0.32); // (after the first note's fade)
  assert.ok(Math.abs(second / fresh - want) < 0.03, `${(second / fresh).toFixed(3)} vs ${want.toFixed(3)}`);
});
test('a π pulse turns the sounding samples\' magnetisation upside down; a softer pulse (smaller angle) leaves cos θ along the field and sounds as sin θ', () => {
  const o = P({ sample: 'water', t1: 100, t2: 1, acquire: 'ring' });
  const r = play(o, [{ at: 0, on: 60, vel: 0.5 }, { at: 0.1, pedal: true }], 0.15);
  const c = Math.cos(Math.PI / 4);
  assert.ok(Math.abs(r.e.mz(60) + c) < 2e-3, `inverted: ${r.e.mz(60)} vs ${-c}`);
  const a = envAt(note(60, o, 0.02, 0.5), 0.01), b = envAt(note(60, o, 0.02, 1), 0.01);
  assert.ok(Math.abs(a / b - Math.sin(Math.PI / 4)) < 0.01, `${a / b}`);
});
test('quadrature: the right channel is the imaginary one, a quarter of a period behind the left', () => {
  const { L, R } = note(69, P({ sample: 'water', shim: 0.2, t2: 10, t1: 10 }), 0.3);
  let lr = 0, ll = 0, rr = 0, dl = 0;
  const w = (TAU * 440) / FS;
  for (let i = 4800; i < 14400; i++) { lr += L[i] * R[i]; ll += L[i] * L[i]; rr += R[i] * R[i]; dl += R[i] * L[i - 1]; }
  assert.ok(Math.abs(lr) < 0.01 * ll, 'the channels are in quadrature');
  assert.ok(Math.abs(rr / ll - 1) < 0.01, 'and as loud');
  assert.ok(Math.sign(dl) === Math.sign(Math.sin(w)), 'the right channel lags');
  const mono = note(69, P({ sample: 'water', channels: 'real' }), 0.1);
  assert.ok(mono.L.every((v, i) => v === mono.R[i]), 'the real channel alone is mono');
});
test('the receiver: closes when the key comes up (held), or keeps listening until the signal has gone (ring)', () => {
  const o = P({ sample: 'water', shim: 1, t2: 5, t1: 5 });
  const held = play(o, [{ at: 0, on: 60 }, { at: 0.2, off: 60 }], 0.4);
  assert.ok(envAt(held, 0.3) < 1e-5, `${envAt(held, 0.3)}`);
  const ring = play({ ...o, acquire: 'ring' }, [{ at: 0, on: 60 }, { at: 0.2, off: 60 }], 0.4);
  assert.ok(envAt(ring, 0.3) > 0.3 * envAt(ring, 0.19));
  assert.equal(held.e.voiceCount(), 0);
});
test('the pitch wheel, and a note\'s own bend (MPE), move the field: every line by the same number of hertz (ethanol\'s CH₂ moves as far as its CH₃, not by the same ratio)', () => {
  const o = P({ shim: 0.3, t2: 5, t1: 5 }), key = 57, f = keyFreq(key), up = f * (2 ** (2 / 12) - 1);
  const r = play(o, [{ at: 0, bend: 1 }, { at: 0.05, on: key }], 1.2);
  const a = 0.15 * FS, b = a + 32768;
  const fCH3 = peak(r.L, f + up, a, b), fCH2 = peak(r.L, f * 3.44 / 1.06 + up, a, b);
  assert.ok(Math.abs(fCH3 - (f + up)) < 0.3, `CH₃ ${fCH3} vs ${f + up}`);
  assert.ok(Math.abs(fCH2 - (f * 3.44 / 1.06 + up)) < 0.5, `CH₂ ${fCH2} vs ${f * 3.44 / 1.06 + up}`);
  // a note's own bend (MPE) is its own magnet's offset, the same way: −2 semitones of its CH₃
  const e = new NmrEngine(FS), down = f * (2 ** (-2 / 12) - 1);
  e.handle({ type: 'noteBend', key, value: 2 ** (-2 / 12) });
  const m = play(o, [{ at: 0, on: key }], 1.2, { engine: e });
  const gCH3 = peak(m.L, f + down, a, b), gCH2 = peak(m.L, f * 3.44 / 1.06 + down, a, b);
  assert.ok(Math.abs(gCH3 - (f + down)) < 0.3 && Math.abs(gCH2 - (f * 3.44 / 1.06 + down)) < 0.5, `bent note: CH₃ ${gCH3}, CH₂ ${gCH2}`);
});
test('output level is sane (peak 0.05 – 1 at full velocity), finite, and silent after release', () => {
  let pk = 0;
  for (const sample of model.samples) for (const k of [21, 36, 60, 84, 96, 108]) {
    const r = play(P({ sample }), [{ at: 0, on: k }, { at: 0.2, off: k }], 0.3);
    for (let i = 0; i < r.L.length; i++) { assert.ok(Number.isFinite(r.L[i]) && Number.isFinite(r.R[i])); pk = Math.max(pk, Math.abs(r.L[i]), Math.abs(r.R[i])); }
    assert.ok(envAt(r, 0.29) < 1e-6, `${sample} ${k} after release`);
  }
  assert.ok(pk > 0.05 && pk < 1, `peak ${pk}`);
});

// What the Quality setting trims (the README says it): fewer samples at once, and fewer lines a
// sample, counted rather than timed; a note keeps its pitch and level.
test('Quality: 24 samples sound at once at High, 12 at Medium and 6 at Low; ethanol keeps every line at High, at Medium and Low lines closer than 0.05 and 0.5 Hz merge and the 32 and 16 strongest stay; pitch and level kept', () => {
  const bL = new Float32Array(128), bR = new Float32Array(128);
  for (const [quality, cap, lines] of [['high', 24, model.keySystem(69, P()).lines.length], ['medium', 12, 32], ['low', 6, 16]]) {
    const e = new NmrEngine(FS);
    e.setQuality(quality); e.setParams(P({ t2: 10, t1: 10, shim: 0.3 }));
    for (let i = 0; i < 30; i++) { e.noteOn(40 + i, 0.8); for (let b = 0; b < 4; b++) e.process(bL, bR, 128); }
    for (let b = 0; b < 20; b++) e.process(bL, bR, 128);
    assert.equal(e.voiceCount(), cap, `${quality}: samples sounding`);
    const got = e.lines(69);
    assert.ok(quality === 'high' ? got === lines : got <= lines && got >= 9, `${quality}: ${got} lines`);
  }
  const rms = (x) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
  for (const k of [48, 69, 84]) {
    const f = keyFreq(k), hi = note(k, P(), 0.3).L;
    for (const quality of ['medium', 'low']) {
      const x = play(P(), [{ at: 0, on: k }], 0.3, { quality }).L, c = cents(peak(x, f, 0, x.length), peak(hi, f, 0, hi.length)), d = 20 * Math.log10(rms(x) / rms(hi));
      assert.ok(Math.abs(c) < 0.1 && Math.abs(d) < 1.5, `key ${k} at ${quality}: ${c.toFixed(3)} ¢, ${d.toFixed(2)} dB`);
    }
  }
});
test('CPU: 10 ethanol samples, a chord held with an echo train, render at least 4× faster than real time', () => {
  const o = P({ train: true, spacing: 0.1, shim: 1, t2: 5, t1: 5 }), ev = [];
  for (let i = 0; i < 10; i++) ev.push({ at: 0.01 * i, on: 48 + 3 * i });
  ev.push({ at: 0.2, pedal: true });
  const t = performance.now();
  play(o, ev, 3);
  const ms = performance.now() - t;
  assert.ok(ms < 3000 / 4, `${ms.toFixed(0)} ms for 3 s`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
