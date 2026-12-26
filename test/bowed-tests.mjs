// Viola organista checks. Run: node test/bowed-tests.mjs
//
// First the physics against independent results (Mersenne, the infinite
// plate, Wallace's radiation, the friction curve, passive loop filters), then
// the string alone against Helmholtz and Raman's ideal motion, Schelleng's
// bounds, its free decay and the torsional echo, then the engine against the
// model (pitch at 48 and 44.1 kHz, decay, the regimes of the Schelleng
// diagram, attacks, dampers, sympathy, the flywheel, the registers' voicing),
// then level, sub-audio content, stability and speed. The model, the string
// alone and the engine are the C++, built as WebAssembly.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { INSTRUMENT } from '../bowed/src/bowed-instrument.js';
import { wasmModel } from '../bowed/src/bowed-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { DEFAULTS, GROUPS, RANGE, KEY_LO, KEY_HI } from '../bowed/src/bowed-params.js';
import { TUNE } from '../bowed/src/bowed-tuning.js';
import { renderEngine } from '../tools/audio-util.mjs';
import { keyFreq } from '../shared/dsp.js';
import { bowedFreq, tuneHeader } from '../tools/bowed-tuning.mjs';

const OrganistaEngine = await loadEngine(INSTRUMENT);
const {
  loopDesign, schelleng, keyForce, riseTime, helmholtz, wheelOf, oversample, attackLoop, settleTime, torsionEcho, bowedString,
  friction, frictionForce, lossFilter, BOARD, plateYinf, plateDensity, plateFreq, plateShape, stringLoad, wallace, boardModes,
} = await wasmModel();
const UTS = 2.4e9; // music wire's tensile strength (Pa)

const FS = 48000;
let failures = 0;
const T0 = performance.now();
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  const t = performance.now();
  try { fn(); console.log('  ok  ', name, `(${((performance.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const cents = (f, g) => 1200 * Math.log2(f / g);

function play(events, sec, params = P(), fs = FS) {
  const e = new OrganistaEngine(fs);
  e.setParams(params);
  return { e, out: renderEngine(e, sec, events, fs) };
}
// Frequency of a periodic signal in x[a, b): autocorrelation peak near m periods.
function pitchOf(x, a, b, f0, fs = FS) {
  a = Math.round(a); b = Math.round(b);
  const N0 = fs / f0, m = Math.max(1, Math.round(1500 / N0)), lag0 = Math.round(m * N0);
  const ac = (lag) => { let s = 0; for (let i = a; i < b - lag; i++) s += x[i] * x[i + lag]; return s; };
  let best = -Infinity, bl = lag0;
  for (let lag = Math.round(lag0 - 0.4 * N0); lag <= lag0 + 0.4 * N0; lag++) { const s = ac(lag); if (s > best) { best = s; bl = lag; } }
  const y0 = ac(bl - 1), y1 = ac(bl), y2 = ac(bl + 1);
  return (m * fs) / (bl + (0.5 * (y0 - y2)) / (y0 - 2 * y1 + y2));
}
// Two one-pole low-passes at 20 Hz: what is left below the audio band.
function subAudio(x) { const a = 1 - Math.exp((-2 * Math.PI * 20) / FS); let y1 = 0, y2 = 0; return Float64Array.from(x, (v) => { y1 += a * (v - y1); y2 += a * (y1 - y2); return y2; }); }
// Steady level (dB) of a key held at the voiced touch, started in Helmholtz
// motion (so that a stray attack cannot spoil it): RMS above 30 Hz, 0.5–1 s.
function steadyLevel(key) {
  const e = new OrganistaEngine(FS); e.setParams(P()); e.noteOn(key, 0.7);
  const s = e.S[key]; s.FN = s.FT; s.initHelmholtz(s.L.vB);
  const [x] = renderEngine(e, 1.0, [], FS), a = 1 - Math.exp((-2 * Math.PI * 30) / FS);
  let lp = 0, sum = 0;
  for (let i = 0; i < x.length; i++) { lp += a * (x[i] - lp); if (i >= FS / 2) sum += (x[i] - lp) ** 2; }
  return 10 * Math.log10(sum / (FS / 2));
}
// Amplitude of frequency f in x[a, b) (Hann-windowed).
function tone(x, f, a, b) {
  const w = (2 * Math.PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
const mu = (u, F) => F.mud + ((F.mus - F.mud) * F.v0) / (F.v0 + Math.abs(u)); // the friction curve
// A string alone, started in ideal Helmholtz motion, then bowed with force(t).
function bowed(key, params, force, sec, vB = loopDesign(key, params, FS).vB) {
  const s = bowedString(key, params).initHelmholtz(vB), r = s.bow(sec, force, vB);
  s.free();
  return r;
}
// Schelleng's bounds measured the way Schoonderwaldt, Guettler & Askenfelt
// (2008) did: establish Helmholtz motion, then sweep the force slowly down
// (or up) and note where it is lost for good (≥ 15 periods).
function measuredBound(key, params, dir) {
  const s = bowedString(key, params), L = s.L, S = schelleng(L, params);
  s.initHelmholtz(L.vB);
  const run = () => {
    // establish Helmholtz motion (a faster wheel needs a firmer start)
    let F1 = 0;
    for (const x of [0.4, 0.55, 0.7]) {
      s.bow(0.3, x * S.Fmax, L.vB, { keep: false });
      if (s.motion(12).kind === 'helmholtz') { F1 = x * S.Fmax; break; }
    }
    if (!F1) return { S, F: null };
    const Tsw = 3, ratio = dir < 0 ? S.Fmin / F1 / 6 : (6 * S.Fmax) / F1, force = (t) => F1 * ratio ** Math.min(1, t / Tsw);
    const step = 480, need = Math.ceil((15 * FS) / L.f0 / step) + 2;
    let bad = 0, lost = null;
    for (let i = 0; i < Tsw * FS; i += i ? step : 1) { // look after sample 0, then every step
      const n = i ? step : 1, t0 = i ? i - step + 1 : 0;
      s.bow(n / FS, (t, j) => force((t0 + j) / FS), L.vB, { keep: false });
      const m = s.motion(12);
      bad = m.kind === 'helmholtz' ? 0 : bad + 1;
      if (bad === 1) lost = force((i - (12 * FS) / L.f0) / FS);
      if (bad >= need) return { S, F: lost };
    }
    return { S, F: null };
  };
  const r = run();
  s.free();
  return r;
}

console.log('physics');
test('scale: Mersenne pitch, wire stress < 65 % of music wire, inharmonicity small enough to neglect (C2–C6; past them, see below)', () => {
  for (let k = RANGE[0]; k <= RANGE[1]; k++) {
    const s = loopDesign(k, P(), FS);
    assert.ok(Math.abs(s.c / (2 * s.L) - s.f0) < 1e-9 * s.f0);
    assert.ok(s.stress < 0.65 * UTS, `key ${k}: ${(s.stress / 1e9).toFixed(2)} GPa`);
    if (k <= KEY_HI) assert.ok(Math.sqrt(1 + s.B * 100) - 1 < 0.008, `key ${k}: 10th partial ${(1200 * Math.log2(Math.sqrt(1 + s.B * 100))).toFixed(1)} ¢ sharp`);
  }
});
test('past C2–C6: the bass strings stop at 2 m and are wound on C2\'s core; the treble halves each octave at C6\'s stress, so B grows 4× an octave', () => {
  const c2 = loopDesign(KEY_LO, P(), FS), c6 = loopDesign(KEY_HI, P(), FS);
  for (let k = RANGE[0]; k < KEY_LO; k++) {
    const s = loopDesign(k, P(), FS);
    assert.ok(s.L <= 2 && s.L >= c2.L && s.T === c2.T, `key ${k}: ${(100 * s.L).toFixed(1)} cm, ${s.T.toFixed(0)} N`);
    assert.ok(Math.abs(s.B * s.L ** 2 - c2.B * c2.L ** 2) < 1e-9 * c2.B * c2.L ** 2, `key ${k}: B ${s.B.toExponential(2)} (C2's core)`);
  }
  for (let k = KEY_HI + 1; k <= RANGE[1]; k++) {
    const s = loopDesign(k, P(), FS), r = 2 ** ((k - KEY_HI) / 12);
    assert.ok(Math.abs(s.L * r - c6.L) < 1e-9 && Math.abs(s.stress / c6.stress - 1) < 0.01, `key ${k}: ${(100 * s.L).toFixed(1)} cm, ${(s.stress / 1e9).toFixed(2)} GPa`);
    assert.ok(Math.abs(s.B / (c6.B * r * r) - 1) < 0.03, `key ${k}: B ${s.B.toExponential(2)}`); // (its few cents of tuning apart)
  }
  const top = loopDesign(RANGE[1], P(), FS);
  console.log(`        A0 ${(100 * loopDesign(RANGE[0], P(), FS).L).toFixed(0)} cm; D7 ${(100 * top.L).toFixed(1)} cm, its 10th partial would be ${(1200 * Math.log2(Math.sqrt(1 + top.B * 100))).toFixed(0)} ¢ sharp (the bow locks the partials; the loop neglects it)`);
});
test('soundboard: Weyl mode count and mean point conductance = infinite-plate admittance (Cremer & Heckl)', () => {
  const fM = 3000, n = boardModes(fM, 0.03).length, weyl = plateDensity() * fM;
  assert.ok(Math.abs(n / weyl - 1) < 0.12, `${n} modes below ${fM} Hz vs Weyl ${weyl.toFixed(0)}`);
  // ⟨Re Y⟩ = Σ φ²/M · πδ(ω − ω_m)/2 averaged over 500–2500 Hz and over drive points
  const modes = boardModes(6000, 0.03);
  let sum = 0, cnt = 0;
  for (let p = 0; p < 40; p++) {
    const x = BOARD.a * (0.1 + 0.8 * ((p * 0.618) % 1)), y = BOARD.b * (0.1 + 0.8 * ((p * 0.382) % 1));
    for (const m of modes) if (m.f > 500 && m.f < 2500) sum += plateShape(m.m, m.n, x, y) ** 2 / m.M / 4; // ∫Re Y dω/(2π·Δf)
    cnt++;
  }
  const Ymean = sum / cnt / 2000;
  assert.ok(Math.abs(Ymean / plateYinf() - 1) < 0.15, `⟨Re Y⟩ = ${Ymean.toExponential(3)} vs Y∞ = ${plateYinf().toExponential(3)} s/kg`);
  assert.ok(Math.abs(plateFreq(1, 1) - 47.5) < 1, `f11 = ${plateFreq(1, 1).toFixed(1)}`);
});
test('Wallace radiation: monopole of the volume velocity at low frequency, silence for even modes', () => {
  const f = 2; // k a ≪ 1: the far field of a small source depends only on its volume velocity Q
  for (const [m, n] of [[1, 1], [3, 1], [1, 3], [2, 1], [2, 2]]) {
    const [re, im] = wallace(m, n, f, 0.6, 0.4), k = (2 * Math.PI * f) / 343;
    const Q = m % 2 && n % 2 ? (4 * BOARD.a * BOARD.b) / (Math.PI ** 2 * m * n) : 0; // ∫ sin sin dA
    const odd = m % 2 && n % 2;
    if (odd) assert.ok(Math.abs(Math.hypot(re, im) / (k * Q) - 1) < 0.01, `(${m},${n}): |p| ${Math.hypot(re, im)} vs k·Q = ${k * Q}`);
    else assert.ok(Math.hypot(re, im) < 0.05 * k * BOARD.a * BOARD.b / (m * n), `(${m},${n}) should be a weak multipole`);
  }
});
test('friction junction: the implicit solution lies on the friction curve, sticking only within μs·F_N', () => {
  const Fr = friction(P()), Y = 1.2, FN = 2;
  let r = 12345;
  const rnd = () => ((r = (r * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let i = 0; i < 2000; i++) {
    const vh = 3 * (rnd() - 0.5), state = { s: rnd() < 0.5 ? 0 : rnd() < 0.5 ? 1 : -1 };
    const F = frictionForce(vh, 0.25, FN, Y, Fr, state), dv = vh + Y * F - 0.25;
    if (state.s === 0) { assert.ok(Math.abs(dv) < 1e-12 && Math.abs(F) <= Fr.mus * FN + 1e-9); continue; }
    assert.ok(Math.sign(dv) === state.s, 'slips the way it moves');
    assert.ok(Math.abs(F + state.s * FN * mu(dv, Fr)) < 1e-9, `F = ${F} vs curve ${-state.s * FN * mu(dv, Fr)}`);
  }
});

test('loop filters: finite and passive on every key at the sliders\' extremes and their combinations (44.1, 48, 96 kHz)', () => {
  const ext = (id) => { const p = GROUPS.flatMap((g) => g.params).find((q) => q.id === id); return [p.min, p.def, p.max]; };
  for (const fs of [44100, 48000, 96000]) for (const beta of ext('beta')) for (const losses of ext('losses')) for (const mobility of ext('mobility')) for (const torsionQ of [5, 300]) {
    const pp = P({ beta, losses, mobility, torsionQ });
    for (let k = RANGE[0]; k <= RANGE[1]; k++) {
      const L = loopDesign(k, pp, fs * oversample(k, fs)), at = `key ${k} at ${fs} Hz, β ${beta}, losses ${losses}, mobility ${mobility}`;
      for (const [g, p, D] of [[L.gb, L.pb, L.Db], [L.gn, L.pn, L.Dn]]) {
        assert.ok(Number.isFinite(g + p + D + L.rtb + L.rtn), `${at}: g ${g}, p ${p}, D ${D}`);
        assert.ok(g > 0 && g <= 1 && p >= 0 && p < 1 && D >= 1, `${at}: g ${g}, p ${p}, D ${D}`); // DC gain ≤ 1; a delay of ≥ 1 sample
      }
    }
  }
  // a trip so short that its own loss is below the passivity margin: a flat gain G₀ < 1, no low-pass
  const short = lossFilter(554, 1, 4000, 30, 192000, 1e-5);
  assert.ok(short.p === 0 && short.g === Math.exp(-1e-5), `p ${short.p}, g ${short.g}`);
});
test('the strings load the board: each plate mode loses Σ Z₀φ²/2M to the 49 of C2–C6 (the board is drawn on them), 2–6 × the wood\'s own loss for (1,1)', () => {
  const modes = boardModes(2400, 0.03), M = (BOARD.rhoH * BOARD.a * BOARD.b) / 4, u = (k) => (k - KEY_LO) / (KEY_HI - KEY_LO);
  for (const m of modes.slice(0, 6)) {
    let s = 0;
    for (let k = KEY_LO; k <= KEY_HI; k++) s += loopDesign(k, P(), FS).Z0 * plateShape(m.m, m.n, BOARD.a * (0.18 + 0.6 * u(k)), BOARD.b * (0.78 - 0.5 * u(k))) ** 2;
    assert.ok(Math.abs(m.sigma - Math.PI * m.f * 0.03 - s / (2 * M)) < 1e-9 * m.sigma, `(${m.m},${m.n})`);
  }
  const wood = Math.PI * modes[0].f * 0.03, ratio = stringLoad(1, 1) / wood;
  assert.ok(ratio > 2 && ratio < 6, `(1,1): strings ${stringLoad(1, 1).toFixed(1)} s⁻¹, wood ${wood.toFixed(1)} s⁻¹`);
});
test('the C++ port tunes from the same table (native/instruments/bowed/bowed-tuning.h is fresh: node tools/bowed-tuning.mjs --native)', () => {
  assert.equal(readFileSync(new URL('../native/instruments/bowed/bowed-tuning.h', import.meta.url), 'utf8'), tuneHeader(TUNE));
});

console.log('the bowed string');
test('Helmholtz motion (Raman): sticks for 1 − β of the period at v_B, slips back at −v_B(1 − β)/β', () => {
  for (const [key, beta] of [[48, 0.12], [60, 0.2]]) { // Raman's string has no torsion
    const pp = P({ beta, torsionQ: 0 }), L = loopDesign(key, pp, FS), { v } = bowed(key, pp, () => 0.4 * schelleng(L, pp).Fmax, 0.8);
    const h = helmholtz(L.beta, L.vB);
    let stick = 0, slip = 0, vs = 0;
    for (let i = 0.4 * FS; i < 0.8 * FS; i++) { if (Math.abs(v[i] - L.vB) < 0.02 * L.vB) stick++; else if (v[i] < 0.5 * h.vSlip) { slip++; vs += v[i]; } }
    const n = 0.4 * FS;
    assert.ok(Math.abs(stick / n - h.stick) < 0.04, `key ${key}: stuck ${(stick / n).toFixed(3)} of the time, ideal ${h.stick.toFixed(3)}`);
    assert.ok(Math.abs(vs / slip / h.vSlip - 1) < 0.15, `slip velocity ${(vs / slip).toFixed(2)} vs ${h.vSlip.toFixed(2)} m/s`);
  }
});
test('Helmholtz bridge force: a sawtooth (harmonics ∝ 1/n), amplitude ∝ v_B/β', () => {
  const key = 60, FN = (pp) => 0.4 * schelleng(loopDesign(key, pp, FS), pp).Fmax;
  const amp = (pp) => { const { fbr } = bowed(key, pp, () => FN(pp), 1.0), f0 = pitchOf(fbr, 0.4 * FS, FS, keyFreq(key)); return [1, 2, 3, 4, 5, 6].map((n) => tone(fbr, n * f0, 0.4 * FS, FS)); };
  const a = amp(P()), best = (arr) => Math.max(...arr.slice(0, 1)); // fundamental
  for (let n = 2; n <= 6; n++) {
    const db = 20 * Math.log10((a[n - 1] * n) / a[0]);
    assert.ok(Math.abs(db) < 2.5, `harmonic ${n}: ${db.toFixed(1)} dB off 1/n`);
  }
  const fast = amp(P({ speed: 0.5 })), far = amp(P({ beta: 0.24 }));
  assert.ok(Math.abs(best(fast) / best(a) - 2) < 0.2, `2 × v_B: × ${(best(fast) / best(a)).toFixed(2)}`);
  assert.ok(Math.abs(best(far) / best(a) - 0.5) < 0.08, `2 × β: × ${(best(far) / best(a)).toFixed(2)}`);
});
test('Schelleng\'s maximum force (modified for the friction curve): within 30 %, slope −1 in β, ∝ v_B', () => {
  const F = (key, o) => measuredBound(key, P(o), 1);
  const a = F(60, {}), b = F(60, { beta: 0.06 }), c = F(60, { speed: 0.5 }), d = F(48, {});
  for (const [r, name] of [[a, 'C4'], [b, 'C4 β/2'], [c, 'C4 2v_B'], [d, 'C3']]) assert.ok(r.F && Math.abs(r.F / r.S.Fmax - 1) < 0.3, `${name}: ${r.F?.toFixed(3)} N vs ${r.S.Fmax.toFixed(3)} N`);
  const slope = Math.log(b.F / a.F) / Math.log(0.5);
  assert.ok(slope < -0.7 && slope > -1.3, `F_max ∝ β^${slope.toFixed(2)}`);
});
test('Schelleng\'s minimum force: slope ≈ −2 in β; corner rounding raises it to 1–3 × his lossless value', () => {
  const a = measuredBound(60, P(), -1), b = measuredBound(60, P({ beta: 0.06 }), -1), c = measuredBound(48, P(), -1);
  for (const [r, name] of [[a, 'C4'], [b, 'C4 β/2'], [c, 'C3']]) assert.ok(r.F && r.F / r.S.Fmin > 0.9 && r.F / r.S.Fmin < 3, `${name}: ${r.F?.toFixed(4)} N vs ${r.S.Fmin.toFixed(4)} N`);
  const slope = Math.log(b.F / a.F) / Math.log(0.5);
  assert.ok(slope < -1.4 && slope > -2.6, `F_min ∝ β^${slope.toFixed(2)}`);
});
test('the string\'s free decay matches its loop losses (bridge dashpot + string)', () => {
  const pp = P({ mobility: 4 });
  for (const key of [48, 66]) {
    const s = bowedString(key, pp), L = s.L;
    const { fbr } = s.initHelmholtz(L.vB).bow(1.2, 0, L.vB);
    s.free();
    const W = 8192, a = tone(fbr, L.f0, 0.1 * FS, 0.1 * FS + W), b = tone(fbr, L.f0, 1.0 * FS, 1.0 * FS + W);
    const sigma = Math.log(a / b) / 0.9;
    assert.ok(Math.abs(sigma / L.sigma1 - 1) < 0.1, `key ${key}: σ = ${sigma.toFixed(2)} vs ${L.sigma1.toFixed(2)} s⁻¹`);
    const sigB = -L.f0 * Math.log(1 - (2 * L.G * L.Z0) / (1 + L.G * L.Zall));
    assert.ok(sigB > 0.5 * L.sigma1, 'the bridge dominates with a mobile board');
  }
});

test('the torsional echo: near β* = c/(c + c_t), where the twist a slip launches returns from the nut with the corner, the note runs flat', () => {
  const key = 65, be = torsionEcho(key);
  const flat = (o) => { const pp = P(o), L = loopDesign(key, pp, FS); return cents(bowedFreq(key, pp, 0.5 * schelleng(L, pp).Fmax).f, L.f0); };
  const scan = []; for (let b = 0.08; b < 0.1301; b += 0.004) scan.push([b, flat({ beta: b })]);
  const worst = scan.reduce((m, x) => (x[1] < m[1] ? x : m)), away = Math.min(scan[0][1], scan.at(-1)[1]);
  assert.ok(Math.abs(worst[0] - be) < 0.012, `flattest at β = ${worst[0].toFixed(3)}; β* = ${be.toFixed(3)}`);
  assert.ok(worst[1] < away - 8, `${worst[1].toFixed(1)} ¢ there, ${away.toFixed(1)} ¢ well away from it`);
  const plain = [0.088, 0.096, 0.104, 0.12].map((b) => flat({ beta: b, torsionQ: 0 })); // a string that cannot roll
  assert.ok(Math.max(...plain) - Math.min(...plain) < 3, `without torsion: ${plain.map((c) => c.toFixed(1)).join(', ')} ¢`);
  console.log(`        F4: ${worst[1].toFixed(1)} ¢ at β = ${worst[0].toFixed(3)} (β* = ${be.toFixed(3)}), ${away.toFixed(1)} ¢ well away from it`);
});

console.log('engine');
test('tuning: every key within ±1 ¢ of 12-TET at the voiced touch, at 48 and at 44.1 kHz (measured from the output)', () => {
  for (const fs of [48000, 44100]) {
    let worst = 0, wk = 0;
    const stray = [];
    for (let k = RANGE[0]; k <= RANGE[1]; k++) {
      let { e, out } = play([[0, 'on', k, 0.7]], 1.3, P(), fs);
      if (e.S[k].motion(16).kind !== 'helmholtz') { // a stray two-slip start (≈ 1 % of notes): tune it in Helmholtz motion
        stray.push(k);
        e = new OrganistaEngine(fs); e.setParams(P()); e.noteOn(k, 0.7);
        const s = e.S[k]; s.FN = s.FT; s.initHelmholtz(s.L.vB);
        out = renderEngine(e, 1.3, [], fs);
      }
      const c = cents(pitchOf(out[0], 0.75 * fs, 1.3 * fs, keyFreq(k), fs), keyFreq(k));
      if (Math.abs(c) > Math.abs(worst)) { worst = c; wk = k; }
    }
    assert.ok(Math.abs(worst) < 1, `${fs} Hz: worst ${worst.toFixed(2)} ¢ at key ${wk}`);
    assert.ok(stray.length <= 2, `${fs} Hz: keys ${stray.join(', ')} did not settle`);
    console.log(`        ${fs} Hz: worst ${worst.toFixed(2)} ¢ (key ${wk}); not yet in Helmholtz motion at 1.3 s: ${stray.join(', ') || 'none'}`);
  }
});
test('the keyboard\'s tuning (measured from the output, ±1 ¢): at A = 415 Hz E4 is 101.27 ¢ low; in ¼-comma meantone E4 −3.42 ¢, C4 +10.26 ¢, A4 at 440 Hz', () => {
  for (const [o, k, want] of [[{ pitch: 415 }, 64, keyFreq(64) * 415 / 440], [{ temperament: 'meantone' }, 64, keyFreq(64) * 2 ** (-3.42 / 1200)],
    [{ temperament: 'meantone' }, 60, keyFreq(60) * 2 ** (10.26 / 1200)], [{ temperament: 'meantone' }, 69, 440]]) {
    const e = new OrganistaEngine(FS); e.setParams(P(o)); e.noteOn(k, 0.7);
    const s = e.S[k]; s.FN = s.FT; s.initHelmholtz(s.L.vB); // in Helmholtz motion from the start
    const out = renderEngine(e, 1.3, [], FS), c = cents(pitchOf(out[0], 0.75 * FS, 1.3 * FS, want), want);
    assert.ok(Math.abs(c) < 1, `${JSON.stringify(o)}, key ${k}: ${c.toFixed(2)} ¢ off`);
    assert.ok(Math.abs(cents(loopDesign(k, P(o), FS).fKey, want)) < 0.01, `${JSON.stringify(o)}, key ${k}: the design's target`);
  }
});
test('flattening: the bowed pitch falls with force; the free string rings at the tuner\'s offset', () => {
  for (const key of [48, 72]) {
    const pp = P(), L = loopDesign(key, pp, FS), Fm = schelleng(L, pp).Fmax;
    const f = [0.15, 0.35, 0.6].map((x) => { const { fbr } = bowed(key, pp, () => x * Fm, 1.0); return pitchOf(fbr, 0.4 * FS, FS, L.f0); });
    assert.ok(f[0] > f[1] && f[1] > f[2], `key ${key}: ${f.map((x) => cents(x, L.fKey).toFixed(1)).join(', ')} ¢`);
  }
  const key = 72, { out } = play([[0, 'on', key, 0.7], [0.9, 'off', key]], 1.6, P({ lifted: true }));
  const fFree = pitchOf(out[0], 1.0 * FS, 1.6 * FS, keyFreq(key));
  assert.ok(Math.abs(cents(fFree, keyFreq(key)) - TUNE[key - RANGE[0]]) < 1, `released: ${cents(fFree, keyFreq(key)).toFixed(2)} ¢ vs tuning +${TUNE[key - RANGE[0]].toFixed(2)} ¢`);
});
test('the regimes: too little force → multiple slips, voiced → Helmholtz, too much → aperiodic', () => {
  const state = (key, force) => {
    const e = new OrganistaEngine(FS); e.setParams(P({ force }));
    renderEngine(e, 1.5, [[0, 'on', key, 0.7]], FS);
    return e.S[key].motion(16);
  };
  for (const key of [48, 60]) {
    assert.equal(state(key, 1).kind, 'helmholtz', `key ${key} voiced`);
    const lo = state(key, 0.08);
    assert.ok(lo.kind === 'multiple' && lo.spp > 1.8, `key ${key} light: ${lo.kind} ${lo.spp.toFixed(2)}`);
    const hi = state(key, 4);
    assert.ok(hi.kind !== 'helmholtz', `key ${key} heavy: ${hi.kind}`);
  }
});
test('attacks (Guettler): a quick key settles within 30 periods; a lazy one takes longer; too much force never does', () => {
  const quick = [], lazy = [];
  for (const key of [44, 52, 60, 68, 76]) {
    const pp = P(), L = attackLoop(key, pp); // the key's string bowed alone, at its oversampled rate
    const FN = keyForce(key, 0.7, pp);
    quick.push(settleTime(key, pp, L.vB, FN, riseTime(0.7, 8), 1) * L.f0);
    lazy.push(settleTime(key, pp, L.vB, FN, 0.15, 1) * L.f0);
    assert.equal(settleTime(key, pp, L.vB, 1.5 * schelleng(L, pp).Fmax, 0.005, 0.6), Infinity, `key ${key} raucous`);
  }
  const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  assert.ok(med(quick) < 30, `quick keys: ${quick.map((x) => x.toFixed(0)).join(', ')} periods`);
  assert.ok(med(lazy) > med(quick), `lazy: ${lazy.map((x) => x.toFixed(0)).join(', ')} periods`);
});
test('aftertouch raises the bow force of its key (poly) or of all held keys (channel); a key\'s own (MPE) takes its force over from the strike, as a strike as hard, pressed as hard, would make it', () => {
  const e = new OrganistaEngine(FS); e.setParams(P());
  renderEngine(e, 0.3, [[0, 'on', 48, 0.7], [0, 'on', 55, 0.7]], FS);
  const f0 = e.S[48].FN, g0 = e.S[55].FN;
  e.handle({ type: 'pressure', value: 1, key: 48 });
  renderEngine(e, 0.2, [], FS);
  assert.ok(Math.abs(e.S[48].FN / f0 - 1.4) < 0.01 && e.S[55].FN === g0, 'poly');
  e.handle({ type: 'pressure', value: 0.5, key: null });
  renderEngine(e, 0.2, [], FS);
  assert.ok(Math.abs(e.S[48].FN / f0 - 1.2) < 0.01 && Math.abs(e.S[55].FN / g0 - 1.2) < 0.01, 'channel');
  // a note's own: as if struck as hard as it is pressed (touch(v) = 0.75 + 0.36 v, bowed-model.h)
  const touch = (v) => 0.75 + 0.36 * v, x = new OrganistaEngine(FS); x.setParams(P());
  renderEngine(x, 0.3, [[0, 'on', 48, 0.7]], FS);
  x.handle({ type: 'pressure', value: 0.5, key: 48, own: true });
  renderEngine(x, 1, [], FS);
  const own = (touch(0.5) / touch(0.7)) * 1.2;
  assert.ok(Math.abs(x.S[48].FN / f0 / own - 1) < 0.01, `its own: ${(x.S[48].FN / f0).toFixed(3)}× (${own.toFixed(3)}×)`);
});
// Every third key of the 78, started or moved with other settings: how many are in Helmholtz motion
// (one slip a period), and what the change did to the level (dB, RMS over the last 0.4 s of each part).
const THIRDS = Array.from({ length: 26 }, (_, i) => RANGE[0] + 3 * i);
function keysAt(o, then = null, act = null, vel = 0.7) {
  const stray = [], dB = [];
  const rms = (x) => { let s = 0; for (let i = x.length - 0.4 * FS; i < x.length; i++) s += x[i] * x[i]; return s; };
  for (const k of THIRDS) {
    const e = new OrganistaEngine(FS); e.setParams(P(o));
    const [a] = renderEngine(e, 1.3, [[0, 'on', k, vel]], FS);
    if (then) e.setParams(P({ ...o, ...then }));
    if (act) act(e, k);
    const [b] = then || act ? renderEngine(e, 3.5, [], FS) : [a]; // (3 s: six time constants of the flywheel)
    if (e.S[k].motion(16).kind !== 'helmholtz') stray.push(k); else dB.push(10 * Math.log10(rms(b) / rms(a)));
    e.destroy();
  }
  return { stray, dB: dB.sort((x, y) => x - y)[dB.length >> 1] };
}
test('the hand follows the wheel: a note started at any wheel speed, or with the wheel anywhere from β 0.06 to a third along, settles into Helmholtz motion', () => {
  for (const o of [{ speed: 0.05 }, { speed: 0.1 }, { speed: 0.5 }, { speed: 1 }, { beta: 0.06 }, { beta: 0.26 }, { beta: 0.3333 }]) {
    const { stray } = keysAt(o);
    assert.ok(stray.length <= 2, `${JSON.stringify(o)}: keys ${stray.join(', ')} did not, of ${THIRDS.length}`);
    console.log(`        ${JSON.stringify(o)}: ${THIRDS.length - stray.length} of ${THIRDS.length} keys`);
  }
});
test('the swell: held while the wheels go from slow to fast, every key stays in Helmholtz motion and grows as v_B (Helmholtz: amplitude ∝ v_B), 20 log₁₀ of the change', () => {
  for (const [from, to] of [[0.25, 1], [0.08, 0.6]]) {
    const { stray, dB } = keysAt({ speed: from }, { speed: to }), want = 20 * Math.log10(to / from);
    assert.ok(stray.length <= 1, `${from} → ${to} m/s: keys ${stray.join(', ')} fell out of it`);
    assert.ok(Math.abs(dB - want) < 1, `${from} → ${to} m/s: ${dB.toFixed(1)} dB (${want.toFixed(1)})`);
    console.log(`        ${from} → ${to} m/s: ${THIRDS.length - stray.length} of ${THIRDS.length} keys, ${dB.toFixed(1)} dB (${want.toFixed(1)})`);
  }
});
test('a full aftertouch presses hard and the string still sings; pressed three times too hard it does not', () => {
  const { stray, dB } = keysAt({}, null, (e, k) => e.handle({ type: 'pressure', value: 1, key: k }));
  assert.ok(stray.length <= 3, `keys ${stray.join(', ')} broke up`);
  assert.ok(Math.abs(dB) < 1, `${dB.toFixed(1)} dB: the wheel sets the level, not the key (Helmholtz)`);
  assert.ok(keysAt({ force: 3 }).stray.length > 20, 'raucous');
});
test('the wheel a third along: the third harmonic, with a node under it, is gone from the force on the bridge (Helmholtz, Raman), its neighbours are not', () => {
  const key = 60, pp = P({ beta: 1 / 3 }), F = keyForce(key, 0.7, pp), s = bowedString(key, pp);
  const { fbr } = s.bow(2, (t) => F * Math.min(1, t / 0.011), s.L.vB), f = pitchOf(fbr, FS, 2 * FS, keyFreq(key));
  assert.equal(s.motion(16).kind, 'helmholtz');
  s.free();
  const a = [1, 2, 3, 4].map((n) => n * tone(fbr, n * f, FS, 2 * FS)), dB = a.map((x) => 20 * Math.log10(x / a[0])); // against the sawtooth's 1/n
  assert.ok(Math.abs(dB[1]) < 1 && dB[2] < -20 && Math.abs(dB[3]) < 1.5, `harmonics 2, 3, 4: ${dB.slice(1).map((x) => x.toFixed(1)).join(', ')} dB off 1/n`);
});
test('bridge mobility: the same bowed string on a board m times as mobile is 20 log₁₀ m louder while the wood, not the strings, damps the board; past that the strings\' load takes some back', () => {
  const lv = (mobility, boardEta) => {
    const all = [];
    for (const k of [40, 48, 55, 60, 67, 74, 81]) {
      const e = new OrganistaEngine(FS); e.setParams(P({ mobility, boardEta })); e.noteOn(k, 0.7);
      const s = e.S[k]; s.FN = s.FT; s.initHelmholtz(s.L.vB);
      const [x] = renderEngine(e, 1.2, [], FS); let sum = 0; for (let i = 0.6 * FS; i < x.length; i++) sum += x[i] * x[i];
      all.push(10 * Math.log10(sum)); e.destroy();
    }
    return all.reduce((a, b) => a + b) / all.length;
  };
  const soft = lv(0.4, 0.1) - lv(0.2, 0.1), hard = lv(5, 0.005) - lv(2.5, 0.005);
  assert.ok(Math.abs(soft - 6.02) < 0.7, `0.2 → 0.4 on lossy wood: ${soft.toFixed(2)} dB`);
  assert.ok(hard > 2 && hard < 6.02 - 0.5, `2.5 → 5 on resonant wood: ${hard.toFixed(2)} dB`);
  console.log(`        twice the mobility: +${soft.toFixed(1)} dB on lossy wood, +${hard.toFixed(1)} dB on resonant wood`);
});
test('sympathy: with the dampers lifted, C3 sets its octave ringing, not its neighbour', () => {
  // The attack's transient rings every string a little, so compare one string
  // (C4) when its sub-octave C3 is bowed and when C♯3 is.
  const energy = (bow, k) => {
    const e = new OrganistaEngine(FS); e.setParams(P({ lifted: true }));
    renderEngine(e, 2.5, [[0, 'on', bow, 0.8]], FS);
    let x = 0; for (const v of e.S[k].nl) x += v * v; return x;
  };
  const res = energy(48, 60), off = energy(49, 60), fifth = energy(48, 55), offf = energy(49, 55);
  // (only ~10 dB: the free strings are tuned a few cents sharp so that their
  // bowed notes are in tune, which puts C4's resonance ≈ 1 Hz off C3's 2nd harmonic)
  assert.ok(res > 5 * off, `C4: ${res.toExponential(1)} with C3 bowed, ${off.toExponential(1)} with C♯3`);
  assert.ok(fifth > 3 * offf, `G3: ${fifth.toExponential(1)} with C3 bowed, ${offf.toExponential(1)} with C♯3`);
});
test('dampers: a released string falls at its damper rate and leaves the loop; the board rings out after it', () => {
  const { e, out } = play([[0, 'on', 48, 0.8], [1, 'off', 48]], 2.2);
  const rms = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += out[0][i] ** 2; return Math.sqrt(s / (b - a)); };
  const drop = 20 * Math.log10(rms(1.7 * FS, 1.8 * FS) / rms(0.8 * FS, 0.9 * FS));
  assert.ok(drop < -45, `${drop.toFixed(1)} dB after 0.8 s`);
  assert.equal(e.nAct, 0);
  const s = bowedString(48, P()).initHelmholtz(0.25).setDamper(true, 6.91 / 0.25), { fbr } = s.bow(0.5, 0, 0.25);
  s.free();
  const db = 20 * Math.log10(tone(fbr, keyFreq(48), 0.3 * FS, 0.3 * FS + 4096) / tone(fbr, keyFreq(48), 0.05 * FS, 0.05 * FS + 4096));
  assert.ok(Math.abs(db - -60 * 0.25 / 0.25) < 6, `string: ${db.toFixed(1)} dB in 0.25 s with T60 = 0.25 s`);
});
test('no clicks: key-down and release are smooth; the attack scratch stays within 2.5 × the steady slope', () => {
  for (const key of [36, 48, 60, 72, 84]) {
    const { out } = play([[0.1, 'on', key, 1], [0.8, 'off', key]], 1.2);
    const x = out[0], jump = (a, b) => { let j = 0; for (let i = Math.round(a) + 1; i < b; i++) j = Math.max(j, Math.abs(x[i] - x[i - 1])); return j; };
    const steady = jump(0.5 * FS, 0.8 * FS);
    assert.ok(jump(0.1 * FS - 10, 0.105 * FS) < 0.25 * steady, `key ${key}: first 5 ms ${jump(0.1 * FS - 10, 0.105 * FS).toFixed(4)} vs ${steady.toFixed(4)}`);
    assert.ok(jump(0.1 * FS, 0.4 * FS) < 2.5 * steady, `key ${key}: attack ${jump(0.1 * FS, 0.4 * FS).toFixed(4)} vs ${steady.toFixed(4)}`);
    assert.ok(jump(0.8 * FS, 1.2 * FS) < 1.2 * steady, `key ${key}: release ${jump(0.8 * FS, 1.2 * FS).toFixed(4)} vs ${steady.toFixed(4)}`);
  }
});

test('the flywheel: the wheels follow a change of treadle speed with a 0.5 s time constant (no step for the mod wheel)', () => {
  const e = new OrganistaEngine(FS); e.setParams(P());
  renderEngine(e, 0.1, [[0, 'on', 60, 0.7]], FS);
  e.setParams(P({ speed: 0.5 }));
  renderEngine(e, 0.5, [], FS);
  const frac = (e.vB - 0.25) / 0.25;
  assert.ok(Math.abs(frac - (1 - Math.exp(-1))) < 0.01, `after 0.5 s: ${(frac * 100).toFixed(1)} % of the way`);
});
test('voicing: the four wheels even out the registers (medians within 3 dB); C2–C6 within 13 dB (one wheel: 7 and 19 dB), every key within 15', () => {
  const lv = []; for (let k = RANGE[0]; k <= RANGE[1]; k++) lv.push(steadyLevel(k));
  const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  const reg = [0, 1, 2, 3].map((w) => med(lv.filter((_, i) => wheelOf(RANGE[0] + i) === w)));
  const old = lv.slice(KEY_LO - RANGE[0], KEY_HI - RANGE[0] + 1);
  const spread = Math.max(...reg) - Math.min(...reg), span = Math.max(...old) - Math.min(...old), all = Math.max(...lv) - Math.min(...lv);
  assert.ok(spread < 3, `register medians ${reg.map((x) => x.toFixed(1)).join(', ')} dB`);
  assert.ok(span < 13, `C2–C6 ${Math.min(...old).toFixed(1)} … ${Math.max(...old).toFixed(1)} dB`);
  assert.ok(all < 15, `keys ${Math.min(...lv).toFixed(1)} … ${Math.max(...lv).toFixed(1)} dB`); // past C6 the bridge's end drives the board for all of them
  console.log(`        register medians ${reg.map((x) => x.toFixed(1)).join(', ')} dB; C2–C6 within ${span.toFixed(1)} dB, every key within ${all.toFixed(1)} dB`);
});
test('a string that goes non-finite is stopped alone: the bridge stays clean and the other note plays on', () => {
  const e = new OrganistaEngine(FS), msgs = []; e.setParams(P()); e.post = (m) => msgs.push(m.type);
  const [a] = renderEngine(e, 0.8, [[0, 'on', 48, 0.7], [0, 'on', 60, 0.7], [0.4, 'off', 60]], FS);
  const [b] = renderEngine(e, 0.8, [[0, 'on', 60, 0.7]], FS);
  e.S[60].fb.fill(NaN); // e.g. a loop filter gone bad
  const [c] = renderEngine(e, 0.8, [], FS);
  assert.ok(c.every(Number.isFinite), 'output stays finite');
  assert.ok(!e.S[60].down && e.S[48].down && e.S[48].motion(16).kind === 'helmholtz', 'C4 stopped, C3 still bowed');
  assert.ok(msgs.includes('error'), 'the page is told');
  const rms = (x, i0) => { let s = 0; for (let i = i0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / (x.length - i0)); };
  assert.ok(Math.abs(20 * Math.log10(rms(c, 0.3 * FS) / rms(a, 0.6 * FS))) < 1.5, 'C3 at its level');
  void b;
});

console.log('level, stability, speed');
test('no DC, no sub-audio thump: below 20 Hz the output stays within 12 % of the note\'s peak at key-down and key-up', () => {
  for (const key of [36, 60]) {
    const { out } = play([[0.5, 'on', key, 0.7], [2.0, 'off', key]], 3), x = out[0], lf = subAudio(x);
    let pk = 0, mean = 0, lfp = 0;
    for (let i = 1.5 * FS; i < 2 * FS; i++) { pk = Math.max(pk, Math.abs(x[i])); mean += x[i] / (0.5 * FS); }
    for (const v of lf) lfp = Math.max(lfp, Math.abs(v));
    assert.ok(lfp < 0.12 * pk, `key ${key}: < 20 Hz ${lfp.toFixed(4)} vs peak ${pk.toFixed(3)}`);
    assert.ok(Math.abs(mean) < 0.01 * pk, `key ${key}: mean ${mean.toExponential(1)} vs peak ${pk.toFixed(3)}`);
  }
});
test('level: single forte notes peak 0.03–0.5 (0.07–0.19 from C2 to C6); a 10-note chord stays under 1', () => {
  for (const k of [RANGE[0], 36, 48, 60, 72, 84, RANGE[1]]) {
    const { out } = play([[0, 'on', k, 1]], 1);
    let pk = 0; for (const v of out[0]) pk = Math.max(pk, Math.abs(v));
    assert.ok(pk > 0.03 && pk < 0.5, `key ${k}: peak ${pk.toFixed(3)}`);
  }
  const chord = [36, 43, 48, 52, 55, 60, 64, 67, 72, 76];
  const { out } = play(chord.map((k) => [0, 'on', k, 1]), 1.5);
  let pk = 0; for (const ch of out) for (const v of ch) pk = Math.max(pk, Math.abs(v));
  assert.ok(pk < 1, `chord peak ${pk.toFixed(2)}`);
});
test(`MPE: a key's own bend reaches the WebAssembly as far as the descriptor's ±${INSTRUMENT.mpe.bend} semitones: C3 bent so far sounds there (within 10 ¢), a bend past it lands at it, a bend of 1 changes nothing; its own slide moves where the wheel bows it (β), and a slide of none changes nothing`, () => {
  const max = INSTRUMENT.mpe.bend, p = P({ treadle: 0 });
  const bent = (st) => play([[0, 'msg', { type: 'noteBend', key: 48, value: 2 ** (st / 12) }], [0, 'on', 48, 0.7]], 1, p).out;
  const slid = (v) => play([[0, 'msg', { type: 'slide', key: 48, value: v }], [0, 'on', 48, 0.7], [0.3, 'msg', { type: 'slide', key: 48, value: v }]], 1, p).out;
  const plain = play([[0, 'on', 48, 0.7]], 1, p).out;
  assert.equal(INSTRUMENT.mpe.slide.param, 'beta');
  assert.deepEqual(bent(0)[0], plain[0]);
  assert.deepEqual(slid(NaN)[0], plain[0], 'a slide of none');
  assert.notDeepEqual(slid(INSTRUMENT.mpe.slide.max)[0], plain[0], 'slid towards the bridge');
  for (const s of [1, -1]) {
    const r = bent(s * max), want = keyFreq(48) * 2 ** ((s * max) / 12), f = pitchOf(r[0], 0.5 * FS, FS, want);
    assert.ok(Math.abs(cents(f, want)) < 10, `${s * max}: ${cents(f, want).toFixed(1)} ¢`);
    assert.deepEqual(bent(2 * s * max)[0], r[0]);
  }
});
test('every parameter at its min and max: finite output, no blow-up (five fortissimo notes at once; the wheels\' speed and the board\'s mobility scale the sound, 4 and 5 times the default)', () => {
  const ev = [[0, 'on', RANGE[0], 1], [0, 'on', 36, 1], [0, 'on', 60, 1], [0, 'on', 84, 1], [0, 'on', RANGE[1], 1], [0.35, 'off', 60]];
  const peak = (o) => { const { e, out } = play(ev, 0.5, P(o)); e.destroy(); return Math.max(...out.map((ch) => ch.reduce((m, x) => Math.max(m, Math.abs(x)), 0))); };
  const usual = peak({}), scales = (p) => (p.id === 'speed' || p.id === 'mobility' ? 1.25 * usual * p.max / p.def : 0);
  for (const p of GROUPS.flatMap((g) => g.params)) {
    for (const v of p.type === 'checkbox' ? [false, true] : [p.min, p.max]) {
      const { e, out } = play(ev, 0.5, P({ [p.id]: v }));
      e.destroy(); // its WebAssembly memory: the suite's engines (each string's rings) would exhaust it
      let pk = 0; for (const ch of out) for (const x of ch) { assert.ok(Number.isFinite(x), `${p.id} = ${v}: NaN`); pk = Math.max(pk, Math.abs(x)); }
      assert.ok(pk < (p.id === 'volume' ? 2 : Math.max(1.5, scales(p))), `${p.id} = ${v}: peak ${pk.toFixed(2)}`);
    }
  }
});
test('Quality: Medium and Low keep the sympathy of C2–B3 or none, run the board at half rate and let released strings go sooner; a note keeps its motion, level (1.5 dB) and pitch (1 ¢)', () => {
  const at = (quality, params = P()) => { const e = new OrganistaEngine(FS); e.setQuality(quality); e.setParams(params); return e; };
  // dampers lifted, C3–E3–G3 held: High rings the 49 strings of C2–C6 along, Medium the 24 of C2–B3, Low none
  const lifted = [48, 52, 55].map((k) => [0, 'on', k, 0.7]);
  for (const [quality, n] of [['high', 49], ['medium', 24], ['low', 3]]) { // (the three are among C2–B3)
    const e = at(quality, P({ lifted: true }));
    renderEngine(e, 0.3, lifted, FS);
    assert.equal(e.nAct, n, `${quality}: ${e.nAct} strings in the loop`);
    e.destroy(); // its WebAssembly memory (each string's rings), as the suite's other engines
  }
  // a released string leaves the loop sooner (at about −70 dB rather than −130)
  const gone = {};
  for (const quality of ['high', 'low']) {
    const e = at(quality, P({ damper: 1 }));
    renderEngine(e, 0.5, [[0, 'on', 60, 0.7], [0.2, 'off', 60]], FS);
    let t = 0.5;
    while (e.nAct && t < 6) { renderEngine(e, 0.05, [], FS); t += 0.05; }
    gone[quality] = t;
    e.destroy();
  }
  assert.ok(gone.low < 0.7 * gone.high, `released C4 leaves the loop at ${gone.low.toFixed(2)} s (Low), ${gone.high.toFixed(2)} s (High)`);
  // a note's level (above 30 Hz, 0.5–1 s) and pitch at each Quality, against High
  const res = [];
  const note = (k, quality) => {
    const e = at(quality); e.noteOn(k, 0.7);
    const [x] = renderEngine(e, 1, [], FS), a = 1 - Math.exp((-2 * Math.PI * 30) / FS);
    let lp = 0, sum = 0;
    for (let i = 0; i < x.length; i++) { assert.ok(Number.isFinite(x[i]), `${quality}, key ${k}: not finite`); lp += a * (x[i] - lp); if (i >= FS / 2) sum += (x[i] - lp) ** 2; }
    const r = { dB: 10 * Math.log10(sum / (FS / 2)), f: pitchOf(x, 0.5 * FS, FS, keyFreq(k)), kind: e.S[k].motion(16).kind };
    e.destroy();
    return r;
  };
  for (const k of [36, 60, 72, 84, 96]) {
    const hi = note(k, 'high');
    for (const quality of ['medium', 'low']) {
      const q = note(k, quality), d = q.dB - hi.dB, c = cents(q.f, hi.f);
      assert.equal(q.kind, hi.kind, `${quality}, key ${k}: ${q.kind} (High ${hi.kind})`);
      assert.ok(Math.abs(d) < 1.5, `${quality}, key ${k}: ${d.toFixed(2)} dB from High`);
      assert.ok(Math.abs(c) < 1, `${quality}, key ${k}: ${c.toFixed(2)} ¢ from High`);
      res.push(`${quality} ${k}: ${d.toFixed(2)} dB`);
    }
  }
  console.log(`        released C4 gone at ${gone.high.toFixed(2)} s (High), ${gone.low.toFixed(2)} s (Low); ${res.join(', ')}`);
});
test('CPU: 10 voices render in under 30 % of real time', () => {
  const chord = [36, 43, 48, 55, 60, 64, 67, 72, 79, 84];
  play(chord.map((k) => [0, 'on', k, 0.8]), 0.5); // warm up the JIT
  const t = performance.now();
  play(chord.map((k) => [0, 'on', k, 0.8]), 3);
  const load = (performance.now() - t) / 3000;
  console.log(`        10 voices: ${(load * 100).toFixed(1)} % of real time`);
  assert.ok(load < 0.3, `${(load * 100).toFixed(1)} %`);
});

console.log(failures ? `\n${failures} FAILED` : `\nall passed (${((performance.now() - T0) / 1000).toFixed(1)} s)`);
process.exit(failures ? 1 : 0);
