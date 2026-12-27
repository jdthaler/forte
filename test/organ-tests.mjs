// Tonewheel organ checks. Run: node test/organ-tests.mjs
// The tone generator's numbers (the C++ model, through the WebAssembly), then the engine.
import assert from 'node:assert/strict';
import { NUM_WHEELS } from '../organ/src/tonewheels.js';
import { INSTRUMENT } from '../organ/src/organ-instrument.js';
import { loadEngine } from '../tools/engine.mjs';
import { wasmModel } from '../organ/src/organ-wasm.js';
import { DEFAULTS } from '../organ/src/organ-params.js';

const OrganEngine = await loadEngine(INSTRUMENT);
const DRUM = { slow: 40.2 / 48, fast: 354 / 405 }; // the drum's rpm to the horn's (a 122's, organ/README.md)
const M = await wasmModel();
const { gearFreq, centsOff, keyWheel, keyAnalysis, wheelSpec } = M;

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real[- ]time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const P = (o = {}) => ({ ...DEFAULTS, ...o });

function engine(params) {
  const e = new OrganEngine(FS);
  e.setParams(params); // builds the generator too
  return e;
}
function run(e, seconds, onBlock) {
  const n = Math.round(seconds * FS), L = new Float32Array(n), R = new Float32Array(n);
  const bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  for (let s = 0; s < n; s += bl) {
    if (onBlock) onBlock(s / FS);
    e.process(bL, bR, bl);
    L.set(bL.subarray(0, Math.min(bl, n - s)), s);
    R.set(bR.subarray(0, Math.min(bl, n - s)), s);
  }
  return { L, R };
}
// frequency from rising zero crossings (linear interpolation), over a window
function zcFreq(x, a, b) {
  const t = [];
  for (let i = a + 1; i < b; i++) if (x[i - 1] < 0 && x[i] >= 0) t.push(i - 1 + x[i - 1] / (x[i - 1] - x[i]));
  return ((t.length - 1) * FS) / (t[t.length - 1] - t[0]);
}
function zcTimes(x) {
  const t = [];
  for (let i = 1; i < x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) t.push(i - 1 + x[i - 1] / (x[i - 1] - x[i]));
  return t;
}
const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
const DRY = { vib: 'off', leslieOn: false, drive: 0, leakage: -90, crosstalk: -80, relief: 0, spread: 0, bounce: 0 };

console.log('tone generator');
test('gear ratios: A4 = 440 Hz exactly, every wheel within 0.71 ¢ of ET (2.1 ¢ for the 192-tooth wheels)', () => {
  assert.equal(gearFreq(46), 440);
  assert.ok(Math.abs(gearFreq(1) - 32.692) < 0.01, `wheel 1 ${gearFreq(1)}`);
  for (let w = 1; w <= 84; w++) assert.ok(Math.abs(centsOff(w)) < 0.71, `wheel ${w}: ${centsOff(w)}`);
  for (let w = 85; w <= NUM_WHEELS; w++) {
    assert.equal(wheelSpec(w).teeth, 192);
    assert.ok(Math.abs(centsOff(w)) < 2.1, `wheel ${w}: ${centsOff(w)}`);
  }
});
test('keys tap wheels 1–91 with foldback at the top', () => {
  assert.equal(keyWheel(36, 2), 13);   // C2 at 8′
  assert.equal(keyWheel(36, 0), 13);   // the 16′ folds back in the bottom octave, as on a B-3
  assert.equal(keyWheel(96, 8), 85);   // C7 at 1′ folds back two octaves
  for (let k = 36; k <= 96; k++) for (let d = 0; d < 9; d++) { const w = keyWheel(k, d); assert.ok(w >= 1 && w <= 91); }
});
test('every key A0–C8 plays: below the manual the drawbars fold back up where they run off wheel 1 (the 16′ off wheel 13, leaving 1–12 to the pedals), above it down from wheel 91, and the analysis says which', () => {
  assert.deepEqual(INSTRUMENT.range, [21, 108]);
  assert.equal(keyWheel(24, 2), 1);    // C1 at 8′: the bottom wheel
  assert.equal(keyWheel(24, 0), 13);   // its 16′ folds up past the pedals' wheels
  assert.equal(keyWheel(36, 0), 13);   // as C2's does on the B-3
  assert.equal(keyWheel(21, 2), 10);   // A0 at 8′: there is no wheel below C1, so A1
  assert.equal(keyWheel(108, 2), 85);  // C8 at 8′: the first 192-tooth wheel
  for (let k = 21; k <= 108; k++) for (let d = 0; d < 9; d++) {
    const w = keyWheel(k, d), at = k - 23 + [-12, 7, 0, 12, 19, 24, 28, 31, 36][d];
    assert.ok(w >= (d === 0 ? 13 : 1) && w <= 91 && (w - at) % 12 === 0, `key ${k}, drawbar ${d}: wheel ${w}`);
    assert.equal(keyAnalysis(k, P())[d].folded, w !== at, `key ${k}, drawbar ${d}: folded`);
  }
  for (const k of [21, 24, 30, 100, 108]) { // and the engine sounds them, 8′ alone on its wheel
    const e = engine(P({ ...DRY, drawbars: [0, 0, 8, 0, 0, 0, 0, 0, 0] }));
    e.noteOn(k, 0.8);
    const { L, R } = run(e, 0.6), want = gearFreq(keyWheel(k, 2)), f = zcFreq(L, 9600, 28800);
    assert.ok(L.every(Number.isFinite) && R.every(Number.isFinite), `key ${k}: NaN`);
    assert.ok(Math.abs(f / want - 1) < 2e-4 && rms(L, 9600, 28800) > 0.01, `key ${k}: ${f.toFixed(2)} Hz, wheel ${want.toFixed(2)} Hz`);
  }
});
test('drawbar "harmonics" are tempered: 1⅗′ ≈ +13.7 ¢, 2⅔′ ≈ −2 ¢', () => {
  const a = keyAnalysis(60, P());
  assert.ok(Math.abs(a[6].cents - 13.7) < 1, `1 3/5: ${a[6].cents}`);
  assert.ok(Math.abs(a[4].cents + 1.96) < 1, `2 2/3: ${a[4].cents}`);
  const h = keyAnalysis(60, P({ tuning: 'harmonic' }));
  for (const r of h) assert.ok(Math.abs(r.cents) < 1e-9);
});

test('B-3 levels: the 8′ stays even across the keys, the upper drawbars taper off in the treble', () => {
  const db = (k, d, levels = 'b3') => keyAnalysis(k, P({ levels }))[d].db;
  const eight = [];
  for (let k = 36; k <= 96; k++) eight.push(db(k, 2));
  assert.ok(Math.max(...eight) - Math.min(...eight) < 6, `8′ spans ${Math.min(...eight).toFixed(1)} to ${Math.max(...eight).toFixed(1)} dB`);
  // in the bass the 2⅔′ and 2′ are wired louder than the 8′; at C6 the 1′ is far below it
  assert.ok(db(36, 4) > db(36, 2) + 6 && db(36, 5) > db(36, 2) + 6, `C2: 8′ ${db(36, 2).toFixed(1)}, 2⅔′ ${db(36, 4).toFixed(1)}, 2′ ${db(36, 5).toFixed(1)} dB`);
  assert.ok(db(84, 8) < db(84, 2) - 12, `C6: 8′ ${db(84, 2).toFixed(1)}, 1′ ${db(84, 8).toFixed(1)} dB`);
  // through its wire a wheel's level goes as 1/R: C2's 16′ (folded back) and 8′ are the same wheel
  assert.ok(Math.abs(db(36, 0) - db(36, 2) - 20 * Math.log10(M.wireOhms(36, 2) / M.wireOhms(36, 0))) < 1e-9);
  for (let k = 36; k <= 96; k += 5) for (let d = 0; d < 9; d++) assert.equal(db(k, d, 'flat'), 0);
});
test('generator filters: wheels 44–48 lose their harmonics gently, 49 up are tuned (Q 3)', () => {
  const { filterGain, pickupHarmonics, wireOhms } = M;
  assert.equal(filterGain(43, 2), 1);
  assert.ok(Math.abs(filterGain(46, 1) - 1) < 1e-12 && filterGain(46, 2) < 0.8 && filterGain(46, 2) > 0.6);
  assert.ok(Math.abs(filterGain(60, 2) - 1 / Math.hypot(1, 3 * 1.5)) < 1e-12);
  assert.ok(Math.abs(20 * Math.log10(filterGain(60, 16))) > 30, 'the partner four octaves up is filtered off');
  assert.ok(filterGain(60, 1, 0.6) < 0.6, 'drifted capacitors detune the filter, so the wheel is quieter');
  // the pickup: flux ∝ 1/(1 − ε cos φ), so h2 = 2β, h3 = 3β², β = (1 − √(1 − ε²))/ε
  const { h2, h3 } = pickupHarmonics(13, 0.06);
  const lam = (Math.PI * 0.0508) / wheelSpec(13).teeth, eps = 0.06 * Math.exp((-2 * Math.PI * 0.25e-3) / lam), beta = (1 - Math.sqrt(1 - eps * eps)) / eps;
  assert.ok(Math.abs(h2 - 2 * beta) < 1e-12 && Math.abs(h3 - 3 * beta * beta) < 1e-12, `h2 ${h2}, h3 ${h3}`);
  assert.ok(pickupHarmonics(91, 0.06).h2 < h2 / 4, 'fine teeth sit further off the pickup, so their tone is purer');
  assert.equal(pickupHarmonics(13, 0).h2, 0);
  assert.equal(wireOhms(36, 4), 10.5);
});

console.log('engine');
test('one key, 8′ only: plays its wheel’s frequency', () => {
  const e = engine(P({ ...DRY, drawbars: [0, 0, 8, 0, 0, 0, 0, 0, 0] }));
  e.noteOn(69);
  const { L } = run(e, 0.5);
  const f = zcFreq(L, 4800, 24000);
  assert.ok(Math.abs(f - 440) < 0.05, `f=${f}`);
  assert.ok(rms(L, 4800, 24000) > 0.01);
});
test('the keyboard\'s tuning retunes the wheels: at A = 415 Hz every key a semitone\'s 101.27 ¢ lower; in ¼-comma meantone E4 −3.42 ¢ and C4 +10.26 ¢ from equal temperament, A4 at 440 Hz; and the analysis follows', () => {
  const et = (m) => 440 * 2 ** ((m - 69) / 12);
  const cases = [[{ pitch: 415 }, 64, et(64) * 415 / 440], [{ pitch: 415 }, 69, 415],
    [{ temperament: 'meantone' }, 64, et(64) * 2 ** (-3.42 / 1200)], [{ temperament: 'meantone' }, 60, et(60) * 2 ** (10.26 / 1200)], [{ temperament: 'meantone' }, 69, 440]];
  for (const [o, k, want] of cases) {
    const e = engine(P({ ...DRY, tuning: 'et', drawbars: [0, 0, 8, 0, 0, 0, 0, 0, 0], ...o }));
    e.noteOn(k);
    const f = zcFreq(run(e, 0.5).L, 4800, 24000);
    assert.ok(Math.abs(1200 * Math.log2(f / want)) < 0.05, `${JSON.stringify(o)}, key ${k}: ${f.toFixed(3)} Hz, want ${want.toFixed(3)}`);
    assert.ok(Math.abs(1200 * Math.log2(keyAnalysis(k, P({ tuning: 'et', ...o }))[2].actual / want)) < 0.01, `${JSON.stringify(o)}, key ${k}: the analysis`);
  }
  // composed with the gears: a wheel keeps its gear error on top of the temperament
  const g = keyAnalysis(64, P({ temperament: 'meantone' }))[2].actual;
  assert.ok(Math.abs(1200 * Math.log2(g / gearFreq(keyWheel(64, 2))) + 3.42) < 0.01, `gears in meantone: ${g}`);
});
// The preamp's own tone, from its circuit's corners (high-pass 108 Hz, pole 133, zero 542, pole 1487), 1 at C4.
const preampRaw = (f) => (f / 108 / Math.hypot(1, f / 108)) * Math.hypot(1, f / 542) / Math.hypot(1, f / 133) / Math.hypot(1, f / 1487);
const preamp = (f) => preampRaw(f) / preampRaw(261.6);
test('motor off: pitch and level fall together as the generator coasts (the level with the preamp\'s tone at the pitch it has come to)', () => {
  const params = P({ ...DRY, drawbars: [0, 0, 8, 0, 0, 0, 0, 0, 0], inertia: 4 });
  const e = engine(params);
  e.noteOn(69);
  const { L } = run(e, 3.5, (t) => { if (t >= 0.5 && e.p.motor) e.setParams({ motor: false }); });
  const f0 = zcFreq(L, 4800, 19200), f1 = zcFreq(L, 3.0 * FS, 3.3 * FS);
  const a0 = rms(L, 4800, 19200), a1 = rms(L, 3.0 * FS, 3.3 * FS);
  const ratio = f1 / f0;
  assert.ok(ratio < 0.65 && ratio > 0.4, `speed ratio ${ratio}`);
  const want = ratio * (preamp(f1) / preamp(f0));
  assert.ok(Math.abs(a1 / a0 - want) < 0.06, `level ${a1 / a0} vs pitch ${ratio}, through the preamp ${want}`);
  console.log(`        after 2.6 s coasting: pitch ×${ratio.toFixed(3)} (${(1200 * Math.log2(ratio)).toFixed(0)} ¢), level ×${(a1 / a0).toFixed(3)}`);
});
// The vibrato's line as the service manual's figure 9 draws it (Hammond, section 7), worked out by
// complex impedances: 18 coils, 4 nF at each tap and 1 nF at the last, into 15 kΩ; the first six taps
// through dividers; in the chorus settings 22 kΩ between the line's foot and earth. Its coils take 45 µs
// a section with 4 nF: the manual's 1½ % of pitch, at the three sections a plate of V3's middle and
// sixteen plates a turn at 412 rpm, asks 45.5 µs.
const MANUAL = {
  taps: { 1: [0, 1, 2, 3, 4, 5, 6, 7, 8], 2: [0, 1, 2, 4, 6, 8, 10, 11, 12], 3: [0, 1, 3, 6, 9, 12, 15, 17, 18] },
  dividers: [[27e3, 68e3], [56e3, 150e3], [39e3, 150e3], [33e3, 180e3], [18e3, 180e3], [12e3, 180e3]],
  C: 4e-9, last: 1e-9, end: 15e3, foot: 22e3, rps: 412 / 60,
};
const TAU_LINE = 45e-6, COIL = 400; // s a section; Ω a coil
function lineTaps(f, chorus) { // the voltage at each tap, and the line's impedance, for 1 V in
  const cx = (re, im = 0) => ({ re, im }), add = (a, b) => cx(a.re + b.re, a.im + b.im), mul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const inv = (a) => { const d = a.re ** 2 + a.im ** 2; return cx(a.re / d, -a.im / d); };
  const w = 2 * Math.PI * f, coil = cx(COIL, w * TAU_LINE ** 2 / MANUAL.C), foot = chorus ? MANUAL.foot : 0;
  const Y = (k) => cx(k === 18 ? 1 / MANUAL.end : k < 6 ? 1 / (MANUAL.dividers[k][0] + MANUAL.dividers[k][1]) : 0, k === 18 ? w * MANUAL.last : k ? w * MANUAL.C : 0);
  const V = []; V[18] = cx(1);
  let i = Y(18);
  for (let k = 18; k > 0; k--) { V[k - 1] = add(V[k], mul(i, coil)); i = add(i, mul(V[k - 1], Y(k - 1))); }
  const g = inv(add(V[0], mul(i, cx(foot)))), under = mul(mul(i, cx(foot)), g), Z = mul(V[0], inv(i));
  return { under, Z: Math.hypot(Z.re, Z.im), taps: V.map((v, k) => add(under, mul(mul(v, g), cx(k < 6 ? MANUAL.dividers[k][1] / (MANUAL.dividers[k][0] + MANUAL.dividers[k][1]) : 1)))) };
}
// the scanner's turn on them, slow beside the tone: its level's swing (dB) and its pitch's (cents, 95 % of the time)
function lineSwing(f, set, chorus) {
  const { taps } = lineTaps(f, chorus), T = MANUAL.taps[set], M = 100;
  const amp = [], ph = [];
  for (let n = 0; n <= 8 * M; n++) {
    const p = n / M, j = Math.min(7, Math.floor(p)), a = taps[T[j]], b = taps[T[j + 1]], re = a.re + (b.re - a.re) * (p - j), im = a.im + (b.im - a.im) * (p - j);
    amp.push(Math.hypot(re, im)); ph.push(Math.atan2(im, re));
  }
  const c = [];
  for (let n = 1; n < ph.length; n++) { let d = ph[n] - ph[n - 1]; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); c.push(Math.abs(d) * M * 16 * MANUAL.rps / (2 * Math.PI) / f); }
  c.sort((a, b) => a - b);
  return { dB: 20 * Math.log10(Math.max(...amp) / Math.min(...amp)), cents: 1200 * Math.log2(1 + c[Math.floor(0.95 * c.length)]) };
}
// a steady tone's level and frequency (relative) as they swing, from its phase in windows of 1/bw s
function track(x, f, bw = 60, hop = 24) {
  const m = Math.round(FS / bw), w = Float64Array.from({ length: m }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / m));
  const amp = [], bend = [], cs = Float64Array.from(x, (_, i) => Math.cos((2 * Math.PI * f * i) / FS)), sn = Float64Array.from(x, (_, i) => Math.sin((2 * Math.PI * f * i) / FS));
  let last = null;
  for (let s = 0; s + m <= x.length; s += hop) {
    let re = 0, im = 0;
    for (let i = 0; i < m; i++) { const v = w[i] * x[s + i]; re += v * cs[s + i]; im -= v * sn[s + i]; }
    const p = Math.atan2(im, re);
    if (last !== null) { let d = p - last; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); bend.push((d * FS) / (2 * Math.PI * hop * f)); }
    last = p; amp.push((4 * Math.hypot(re, im)) / m);
  }
  return { amp, bend, dB: 20 * Math.log10(Math.max(...amp) / Math.min(...amp)) };
}
const EIGHT = { ...DRY, tuning: 'et', levels: 'flat', drawbars: [0, 0, 8, 0, 0, 0, 0, 0, 0] };
test('scanner: the taps are the service manual’s (figure 9), unevenly spaced on V2 and V3, and V3 bends the pitch by its “about 1½ %” through the middle of each sweep', () => {
  for (const s of [1, 2, 3]) assert.deepEqual(Array.from({ length: 9 }, (_, j) => M.scannerTap(s, j, 18)), MANUAL.taps[s], `V${s}`);
  assert.equal(M.scannerTap(3, 3.5, 18), 7.5, 'between two plates');
  assert.equal(M.scannerTap(3, 4, 36), 18, 'a longer line');
  assert.ok(Math.abs(DEFAULTS.scanRate - MANUAL.rps) < 0.01);
  // the line's ripple makes a note's swing a little more or less, so over two octaves of them
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const swings = [60, 64, 68, 72, 76, 80, 84].map((key) => {
    const e = engine(P({ ...EIGHT, vib: 'V3' })), f = 440 * 2 ** ((key - 69) / 12);
    e.noteOn(key);
    const s = track(run(e, 0.8).L.subarray(9600), f, Math.min(110, f / 2)).bend.map(Math.abs).sort((a, b) => a - b);
    return [mean(s.slice(s.length >> 1)), mean(s)];
  });
  const middle = mean(swings.map((x) => x[0])), all = mean(swings.map((x) => x[1]));
  console.log(`        V3 from C4 to C6: ${(100 * middle).toFixed(2)} % (±${(1200 * Math.log2(1 + middle)).toFixed(0)} ¢) through the middle of each sweep, ${(100 * all).toFixed(2)} % on average`);
  assert.ok(Math.abs(middle - 0.015) < 0.001, `${(100 * middle).toFixed(2)} %`);
  // on average it crosses the whole line, 18 sections, twice a turn
  assert.ok(Math.abs(all / (2 * 18 * TAU_LINE * MANUAL.rps) - 1) < 0.08, `mean ${(100 * all).toFixed(2)} %`);
});
test('vibrato and chorus against the circuit: level and pitch swing as the manual’s line does by complex impedances, 22 kΩ under it mixing in about three times as much dry sound as scanned', () => {
  const { under, taps } = lineTaps(262, true), dry = Math.hypot(under.re, under.im);
  assert.ok(dry > 0.6 && dry < 0.8, `the foot carries ${dry.toFixed(2)} of the input`);
  assert.ok(taps.length === 19);
  for (const [set, key] of [['V3', 60], ['V3', 72], ['V3', 84], ['V1', 72], ['C1', 84], ['C2', 84], ['C3', 72], ['C3', 84], ['C3', 96]]) {
    const f = 440 * 2 ** ((key - 69) / 12), e = engine(P({ ...EIGHT, vib: set }));
    e.noteOn(key);
    const r = track(run(e, 0.8).L.subarray(9600), f, Math.min(200, f / 4)), want = lineSwing(f, +set[1], set[0] === 'C');
    const b = r.bend.map(Math.abs).sort((x, y) => x - y), cents = 1200 * Math.log2(1 + b[Math.floor(0.95 * b.length)]);
    console.log(`        ${set} at ${f.toFixed(0)} Hz: level ${r.dB.toFixed(1)} dB (circuit ${want.dB.toFixed(1)}), pitch ±${cents.toFixed(1)} ¢ (${want.cents.toFixed(1)})`);
    assert.ok(Math.abs(r.dB - want.dB) < 0.6, `${set} at ${f.toFixed(0)} Hz: ${r.dB.toFixed(1)} dB, circuit ${want.dB.toFixed(1)}`);
    assert.ok(Math.abs(cents - want.cents) < 0.12 * want.cents + 0.6, `${set} at ${f.toFixed(0)} Hz: ±${cents.toFixed(1)} ¢, circuit ±${want.cents.toFixed(1)}`);
  }
});
test('percussion joins after the vibrato (service manual, page 8), so the scanner doesn’t move it; Fast starts half as loud again as Slow', () => {
  const ping = (o) => { const e = engine(P({ ...DRY, drawbars: Array(9).fill(0), percOn: true, ...o })); e.noteOn(60); return run(e, 0.4).L; };
  const plain = ping({ vib: 'off' });
  assert.ok(rms(plain, 0, 9600) > 1e-3);
  for (const vib of ['V3', 'C3']) assert.deepEqual(ping({ vib }), plain, vib);
  const same = { vib: 'off', percFastTau: 0.4, percSlowTau: 0.4 }, r = rms(ping({ ...same, percFast: true })) / rms(ping({ ...same, percFast: false }));
  assert.ok(Math.abs(r - 1.5) < 1e-3, `Fast ×${r.toFixed(3)}`);
});
test('Leslie horn: Doppler swing ≈ ±v/c', () => {
  const params = P({ ...DRY, drawbars: [0, 0, 0, 0, 0, 0, 0, 0, 8], leslieOn: true, leslie: 'fast', reflections: 0, crossover: 300, micDist: 3 });
  const e = engine(params);
  e.hornHz = params.rotorFast; e.drumHz = params.rotorFast * DRUM.fast;
  e.noteOn(60); // 1′ of C4 → 2093 Hz into the horn
  const { L } = run(e, 1.0);
  const t = zcTimes(L.subarray(4800));
  let lo = Infinity, hi = 0;
  for (let i = 8; i < t.length; i++) { const f = (8 * FS) / (t[i] - t[i - 8]); lo = Math.min(lo, f); hi = Math.max(hi, f); }
  const swing = (hi - lo) / (hi + lo);
  const vc = (2 * Math.PI * params.hornRadius * params.rotorFast) / 343;
  assert.ok(swing > 0.7 * vc && swing < 1.15 * vc, `swing ${swing} vs v/c ${vc}`);
  console.log(`        horn tip ${(vc * 343).toFixed(1)} m/s → ±${(1200 * Math.log2(1 + swing)).toFixed(1)} ¢ (v/c: ±${(1200 * Math.log2(1 + vc)).toFixed(1)} ¢)`);
});
test('Leslie horn: its loudness round the turn follows the pattern measured on one (Smith, Serafin, Abel & Berners 2002, figure 13)', () => {
  // read off the figure, dB from straight ahead at every 30° (both sides, the mean of 0.9 to 4.3 kHz)
  const FIG = [0, -2.9, -5.3, -5.2, -5.3, -5.2, -4.3];
  const e = engine(P({ ...EIGHT, drawbars: [0, 0, 0, 0, 0, 0, 0, 0, 8], leslieOn: true, leslie: 'slow', rotorSlow: 1, reflections: 0, crossover: 300, balance: 1, micDist: 3, micSpread: 0 }));
  e.noteOn(60);
  run(e, 0.3);
  const at = FIG.map(() => []), L = new Float32Array(128), R = new Float32Array(128);
  for (let i = 0; i < 400; i++) { // a turn, 128 samples (1°) at a time: 2093 Hz goes round 5½ times in each
    let s2 = 0;
    for (let q = 0; q < 2; q++) { e.process(L, R, 128); s2 += rms(L) ** 2; }
    const a = e.state()[7], deg = Math.abs(((a * 180) / Math.PI + 180) % 360 - 180), j = Math.round(deg / 30);
    if (Math.abs(deg - 30 * j) < 4) at[j].push(s2 * (1 + (0.18 / 3) ** 2 - 2 * (0.18 / 3) * Math.cos(a))); // the mouth nearer and farther: 1/r taken out
  }
  const dB = at.map((x) => 10 * Math.log10(x.reduce((a, b) => a + b, 0) / x.length)).map((x, _, a) => x - a[0]);
  console.log(`        at 0°, 30° … 180°: ${dB.map((x) => x.toFixed(1)).join(', ')} dB (measured ${FIG.map((x) => x.toFixed(1)).join(', ')})`);
  dB.forEach((x, j) => assert.ok(Math.abs(x - FIG[j]) < 1.5, `${30 * j}°: ${x.toFixed(1)} dB, measured ${FIG[j]}`));
});
test('Leslie drum: it throbs between about 200 Hz and the crossover and leaves the deep bass steady (Henricksen 1981)', () => {
  const swing = (key) => {
    const f = 440 * 2 ** ((key - 69) / 12), e = engine(P({ ...EIGHT, leslieOn: true, leslie: 'fast' }));
    e.drumHz = e.p.rotorFast * DRUM.fast; e.hornHz = e.p.rotorFast;
    e.noteOn(key);
    const { dB, bend } = track(run(e, 1).L.subarray(9600), f, 25, 480);
    const c = bend.map(Math.abs).sort((a, b) => a - b);
    return { dB, cents: 1200 * Math.log2(1 + c[Math.floor(0.95 * c.length)]) };
  };
  const deep = swing(36), low = swing(48), mid = swing(64);
  console.log(`        fast: C2 (65 Hz) ${deep.dB.toFixed(1)} dB ±${deep.cents.toFixed(0)} ¢, C3 (131 Hz) ${low.dB.toFixed(1)} dB, E4 (330 Hz) ${mid.dB.toFixed(1)} dB ±${mid.cents.toFixed(0)} ¢`);
  assert.ok(deep.dB < 1.5 && deep.cents < 6 && low.dB < 4, `C2 ${deep.dB.toFixed(1)} dB ±${deep.cents.toFixed(1)} ¢, C3 ${low.dB.toFixed(1)} dB`);
  assert.ok(mid.dB > 6, `E4 ${mid.dB.toFixed(1)} dB`);
});
test('Leslie rotors: up to speed and back in the times measured on a 122XB (Adam Sampson, 2021: horn 0.9 s up and 1.0 down, drum 5.5 and 4.8)', () => {
  // there: 95 % of the way
  const time = (from, to) => {
    const e = engine(P({ leslie: from })), h = { slow: e.p.rotorSlow, fast: e.p.rotorFast }, d = { slow: h.slow * DRUM.slow, fast: h.fast * DRUM.fast };
    e.hornHz = h[from]; e.drumHz = d[from];
    e.setParams({ leslie: to });
    let horn = 0, drum = 0;
    run(e, 9, (t) => {
      if (!horn && Math.abs(e.hornHz - h[to]) < 0.05 * Math.abs(h[to] - h[from])) horn = t;
      if (!drum && Math.abs(e.drumHz - d[to]) < 0.05 * Math.abs(d[to] - d[from])) drum = t;
    });
    return [horn, drum];
  };
  const up = time('slow', 'fast'), down = time('fast', 'slow');
  console.log(`        horn ${up[0].toFixed(2)} s up, ${down[0].toFixed(2)} s down; drum ${up[1].toFixed(1)} s up, ${down[1].toFixed(1)} s down`);
  for (const [got, want] of [[up[0], 0.9], [down[0], 1.0], [up[1], 5.5], [down[1], 4.8]]) assert.ok(Math.abs(got / want - 1) < 0.05, `${got.toFixed(2)} s, measured ${want} s`);
});
test('contacts: on every key the 1′ closes first and the 16′ last, over 1.5 mm of the travel (Moro, McPherson & Sandler 2017, a C-3’s upper manual), and they open the other way round', () => {
  const flat = { ...DRY, levels: 'flat', loading: 0, contactTime: 0, expression: 1, spread: DEFAULTS.spread };
  const change = (d, key, vel, up) => { // when drawbar d's contact closes, or opens
    const e = engine(P({ ...flat, drawbars: Array.from({ length: 9 }, (_, i) => (i === d ? 8 : 0)) }));
    e.noteOn(key, vel);
    if (up) { run(e, 0.05); e.noteOff(key); }
    const { L } = run(e, 0.05);
    // (after it opens only the coupling capacitor's slow tail is left, which hardly curves)
    const pk = Math.max(...L.map(Math.abs));
    return (up ? L.findLastIndex((v, i) => i > 1 && Math.abs(v - 2 * L[i - 1] + L[i - 2]) > 1e-5 * pk) + 1 : L.findIndex((v) => v !== 0)) / FS;
  };
  for (const [vel, speed] of [[0, 0.2], [0.5, 0.53], [1, 1.4]]) {
    const ms = 1000 * (change(0, 60, vel) - change(8, 60, vel));
    assert.ok(Math.abs(ms / (1.5 / speed) - 1) < 0.1, `at ${speed} m/s the nine close over ${ms.toFixed(2)} ms, 1.5 mm takes ${(1.5 / speed).toFixed(2)}`);
  }
  for (const key of [36, 53, 60, 77, 96]) {
    const t = Array.from({ length: 9 }, (_, d) => change(d, key, 0.2));
    assert.ok(t.every((x, d) => (d === 8 || x > t[8]) && (d === 0 || x < t[0])), `key ${key}: ${t.map((x) => (1000 * x).toFixed(2))} ms`);
    const u = Array.from({ length: 9 }, (_, d) => change(d, key, 0.2, true));
    assert.ok(u.every((x, d) => (d === 8 || x < u[8]) && (d === 0 || x > u[0])), `key ${key} coming up: ${u.map((x) => (1000 * x).toFixed(2))} ms`);
    // held part way down, the highest pitches
    const e = (d, travel) => { const o = engine(P({ ...flat, travel, drawbars: Array.from({ length: 9 }, (_, i) => (i === d ? 8 : 0)) })); o.noteOn(key, 1); return rms(run(o, 0.05).L) > 0; };
    assert.ok(e(8, 1 / 9) && !e(0, 1 / 9) && !e(0, 8 / 9) && e(1, 8 / 9), `key ${key} part way`);
  }
});
test('busbar loading compresses chords', () => {
  const level = (loading, keys) => {
    const e = engine(P({ ...DRY, drawbars: [0, 0, 8, 0, 0, 0, 0, 0, 0], loading }));
    for (const k of keys) e.noteOn(k);
    const { L } = run(e, 0.4);
    return rms(L, 4800);
  };
  const keys = [48, 52, 55, 60];
  const free = level(0, keys) / level(0, [48]), loaded = level(1, keys) / level(1, [48]);
  assert.ok(free > 1.8 && loaded < free * 0.7, `free ×${free.toFixed(2)}, loaded ×${loaded.toFixed(2)}`);
});
test('percussion is single-trigger (legato does not re-strike)', () => {
  const e = engine(P({ ...DRY, percOn: true }));
  e.noteOn(60);
  run(e, 0.3);
  const envBefore = e.percEnv;
  e.noteOn(64);
  assert.equal(e.percEnv, envBefore);
  e.noteOff(60); e.noteOff(64);
  run(e, 0.05);
  e.noteOn(67);
  assert.equal(e.percEnv, 1);
});
test('key click: contact bounce makes a broadband transient, soft contacts remove it', () => {
  const hf = (contactTime) => {
    const e = engine(P({ ...DRY, drawbars: [0, 0, 8, 0, 0, 0, 0, 0, 0], spread: 1.5, bounce: 1, contactTime }));
    e.noteOn(48);
    const { L } = run(e, 0.05);
    let d2 = 0;
    for (let i = 2; i < 960; i++) { const d = L[i] - 2 * L[i - 1] + L[i - 2]; d2 += d * d; }
    return Math.sqrt(d2 / 958) / rms(L, 1200, 2400);
  };
  const hard = hf(0), soft = hf(1500);
  assert.ok(hard > 4 * soft, `hard ${hard.toFixed(4)}, soft ${soft.toFixed(4)}`);
});
test('the preamp\'s tone: a held key keeps the level measured after it, wheel by wheel (to 0.6 dB, a wheel\'s own scatter), and the click goes through it: C4\'s, against the same contacts with Levels flat, loses at 1 to 6 kHz what the preamp\'s response says (to 1.5 dB), about 8 to 18 dB', () => {
  const E8 = { ...DRY, drawbars: [0, 0, 8, 0, 0, 0, 0, 0, 0], expression: 1, loading: 0 };
  const held = (key) => { const e = engine(P(E8)); e.noteOn(key); return 20 * Math.log10(rms(run(e, 0.6).L, 9600, 28800)); };
  const c4 = held(60);
  for (const key of [36, 48, 72, 84, 96]) {
    const at = (k) => keyAnalysis(k, P({ levels: 'b3' }))[2].db;
    assert.ok(Math.abs(held(key) - c4 - (at(key) - at(60))) < 0.6, `key ${key}: ${(held(key) - c4).toFixed(2)} dB against C4, measured ${(at(key) - at(60)).toFixed(2)}`);
  }
  const click = (levels) => { const e = engine(P({ ...E8, levels })); e.noteOn(60); const { L } = run(e, 0.1); return L; };
  const [real, flat] = [click('b3'), click('flat')];
  const band = (x, lo, hi) => { let s = 0; for (let f = lo; f <= hi; f += 25) { let re = 0, im = 0; for (let i = 0; i < 1200; i++) { const w = 0.5 + 0.5 * Math.cos((Math.PI * i) / 1200); re += w * x[i] * Math.cos((2 * Math.PI * f * i) / FS); im += w * x[i] * Math.sin((2 * Math.PI * f * i) / FS); } s += re * re + im * im; } return 10 * Math.log10(s); };
  for (const [lo, hi] of [[1000, 1500], [2000, 3000], [4000, 6000]]) {
    const got = band(real, lo, hi) - band(flat, lo, hi), want = 20 * Math.log10(preamp(Math.sqrt(lo * hi)));
    assert.ok(Math.abs(got - want) < 1.5, `${lo} to ${hi} Hz: ${got.toFixed(1)} dB, the preamp ${want.toFixed(1)}`);
  }
});
test('tube drive: even harmonics grow with drive, a full chord stays bounded', () => {
  const peak = (x, a = 0) => { let m = 0; for (let i = a; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); return m; };
  const h2 = (drive) => {
    const e = engine(P({ ...DRY, drawbars: [0, 0, 8, 0, 0, 0, 0, 0, 0], drive }));
    e.noteOn(57);
    const { L } = run(e, 0.6);
    const g = (f) => { let re = 0, im = 0; for (let i = 9600; i < 28800; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - 9600)) / 19199); re += w * L[i] * Math.cos((2 * Math.PI * f * i) / FS); im += w * L[i] * Math.sin((2 * Math.PI * f * i) / FS); } return Math.hypot(re, im); };
    return { db: 20 * Math.log10(g(440) / g(220)), level: rms(L, 9600) };
  };
  const d0 = h2(0), d15 = h2(0.15), d50 = h2(0.5), d100 = h2(1);
  assert.ok(d15.db < d50.db && d50.db < d100.db && d100.db > -30, `H2: ${d15.db.toFixed(1)}, ${d50.db.toFixed(1)}, ${d100.db.toFixed(1)} dB`);
  assert.ok(Math.abs(20 * Math.log10(d15.level / d0.level)) < 0.5, 'a little drive leaves the level alone');
  // ten keys, every drawbar out, pedal down, drive full: was a rectifier peaking at 13
  const e = engine(P({ ...DRY, drawbars: [8, 8, 8, 8, 8, 8, 8, 8, 8], expression: 1, drive: 1, loading: 0 }));
  for (const k of [36, 43, 48, 52, 55, 60, 64, 67, 72, 76]) e.noteOn(k, 1);
  const { L } = run(e, 0.5);
  assert.ok(peak(L, 4800) < 1, `peak ${peak(L, 4800).toFixed(2)}`);
  console.log(`        H2 re fundamental: drive 0.15 ${d15.db.toFixed(0)} dB, 0.5 ${d50.db.toFixed(0)} dB, 1 ${d100.db.toFixed(0)} dB; 10-key chord at full drive peaks ${peak(L, 4800).toFixed(2)}`);
});
test('Leslie: the horn cannot sweep through the mics', () => {
  const e = engine(P({ hornRadius: 0.3, micDist: 0.3, leslie: 'fast', vib: 'off', drive: 0 }));
  e.hornHz = e.p.rotorFast; e.drumHz = e.p.rotorFast * DRUM.fast;
  for (const k of [60, 64, 67]) e.noteOn(k);
  const { L, R } = run(e, 1.5);
  let pk = 0, s2 = 0;
  for (let i = 9600; i < L.length; i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); s2 += L[i] * L[i]; }
  const crest = 20 * Math.log10(pk / Math.sqrt(s2 / (L.length - 9600)));
  assert.ok(pk < 1 && crest < 20, `peak ${pk.toFixed(2)}, crest ${crest.toFixed(1)} dB`);
});
test('expression pedal glides: a 2 dB step makes no click', () => {
  // a treble chord: the pedal's 2 dB is the open plate's, and the shut plate's low-passed share
  // (the bass the swell keeps) is too small up here to change it
  const e = engine(P({ ...DRY, drawbars: [0, 0, 8, 8, 0, 0, 0, 0, 0] }));
  for (const k of [79, 84, 88]) e.noteOn(k);
  const { L } = run(e, 0.6, (t) => { if (t >= 0.3 && e.p.expression !== 0.8) e.setParams({ expression: 0.8 }); });
  const d3 = (i) => L[i] - 3 * L[i - 1] + 3 * L[i - 2] - L[i - 3];
  const S = (t) => Math.round(t * FS);
  let ref = 0, c = 0, pk = 0, pk0 = 0;
  for (let i = S(0.1); i < S(0.28); i++) { ref += d3(i) ** 2; c++; pk0 = Math.max(pk0, Math.abs(d3(i))); }
  for (let i = S(0.29); i < S(0.33); i++) pk = Math.max(pk, Math.abs(d3(i)));
  assert.ok(pk < 2 * pk0, `spike ${(pk / Math.sqrt(ref / c)).toFixed(1)}× RMS, background peaks ${(pk0 / Math.sqrt(ref / c)).toFixed(1)}×`);
  const lv = (a, b) => 20 * Math.log10(rms(L, S(a), S(b)));
  assert.ok(Math.abs(lv(0.5, 0.6) - lv(0.15, 0.25) + 2) < 0.2, 'the level still drops 2 dB');
});
test('swell pedal: shut, the bass stays about 14 dB louder than the treble (the AO-28’s shut plate)', () => {
  const level = (key, expression) => {
    const e = engine(P({ ...DRY, drawbars: [0, 0, 8, 0, 0, 0, 0, 0, 0], expression }));
    e.noteOn(key);
    const { L } = run(e, 0.4);
    return 20 * Math.log10(rms(L, 9600));
  };
  const bass = level(36, 0) - level(36, 1), treble = level(96, 0) - level(96, 1);
  console.log(`        shut re open: C2 ${bass.toFixed(1)} dB, C7 ${treble.toFixed(1)} dB`);
  assert.ok(bass - treble > 11 && bass - treble < 17 && treble < -35, `C2 ${bass.toFixed(1)}, C7 ${treble.toFixed(1)} dB`);
});
test('the pickup’s waveform: the second harmonic is 2β of the fundamental, through the preamp', () => {
  const h2 = (relief) => {
    const e = engine(P({ ...DRY, drawbars: [0, 0, 8, 0, 0, 0, 0, 0, 0], relief, expression: 1 }));
    e.noteOn(48); // C3 at 8′: wheel 25, a shunt-fed wheel with no filter
    const { L } = run(e, 0.6);
    const f = keyAnalysis(48, e.p)[2].actual;
    const g = (fr) => { let re = 0, im = 0; for (let i = 9600; i < 28800; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - 9600)) / 19199); re += w * L[i] * Math.cos((2 * Math.PI * fr * i) / FS); im += w * L[i] * Math.sin((2 * Math.PI * fr * i) / FS); } return Math.hypot(re, im); };
    return g(2 * f) / g(f);
  };
  const want = (M.pickupHarmonics(25, 0.2).h2 * preamp(261.6)) / preamp(130.8), got = h2(0.2);
  assert.ok(Math.abs(20 * Math.log10(got / want)) < 1, `H2 ${(20 * Math.log10(got)).toFixed(1)} dB, 2β ${(20 * Math.log10(want)).toFixed(1)} dB`);
  assert.ok(h2(0) < want / 30, 'no relief, a sine');
});
test('process() builds no per-block key lists', () => {
  const e = engine(P());
  for (const k of [48, 55, 60, 64]) e.noteOn(k);
  run(e, 0.05);
  const values = Map.prototype.values, keys = Map.prototype[Symbol.iterator];
  let calls = 0;
  Map.prototype.values = function (...a) { calls++; return values.apply(this, a); };
  Map.prototype[Symbol.iterator] = function (...a) { calls++; return keys.apply(this, a); };
  try { run(e, 0.1); } finally { Map.prototype.values = values; Map.prototype[Symbol.iterator] = keys; }
  assert.equal(calls, 0);
  for (const k of [48, 55, 60, 64]) e.noteOff(k);
  run(e, 0.1);
  assert.equal(e.keyArr.length, 0); assert.equal(e.keys.size, 0);
});
test('stable and finite across extreme settings', () => {
  const cases = [
    P({ drawbars: [8, 8, 8, 8, 8, 8, 8, 8, 8], vib: 'C3', leslie: 'fast', drive: 1, sections: 40, sectionDelay: 15 }),
    P({ drawbars: [8, 8, 8, 8, 8, 8, 8, 8, 8], tuning: 'harmonic', vib: 'V1', loading: 2, percOn: true, crosstalk: -20, leakage: -40, relief: 0.6, drift: 60 }),
    P({ mains: 45, sections: 4, sectionDelay: 150, hornRadius: 0.35, micDist: 0.3, reflections: 0.9, balance: 1 }),
  ];
  for (const c of cases) {
    const e = engine(c);
    for (const k of [36, 48, 55, 60, 64, 67, 72, 84, 96]) e.noteOn(k, 1);
    const { L, R } = run(e, 0.6, (t) => { if (t > 0.3) e.setParams({ motor: false, leslie: 'stop' }); });
    for (let i = 0; i < L.length; i++) assert.ok(Number.isFinite(L[i]) && Math.abs(L[i]) < 20 && Number.isFinite(R[i]));
  }
});
test('Quality: Medium and Low trim nothing (the generator and the Leslie cost the same whatever is played): a full chord plays the same samples', () => {
  const out = ['high', 'medium', 'low'].map((q) => {
    const e = new OrganEngine(FS); e.setQuality(q);
    e.setParams(P({ drawbars: [8, 8, 8, 8, 8, 8, 8, 8, 8], vib: 'C3', leslie: 'fast', drive: 0.5, percOn: true }));
    for (const k of [36, 43, 48, 52, 55, 60, 64, 67, 72, 76, 79, 84]) e.noteOn(k);
    return run(e, 0.5);
  });
  for (const r of out.slice(1)) for (const ch of ['L', 'R']) assert.ok(r[ch].every((v, i) => v === out[0][ch][i] && Number.isFinite(v)), ch);
});

console.log('performance');
test('real-time budget: 10 keys, full drawbars, chorus, drive, Leslie', () => {
  const e = engine(P({ drawbars: [8, 8, 8, 8, 8, 8, 8, 8, 8], vib: 'C3', leslie: 'fast', drive: 0.5, percOn: true }));
  for (const k of [36, 43, 48, 52, 55, 60, 64, 67, 72, 76]) e.noteOn(k);
  const bl = 128, L = new Float32Array(bl), R = new Float32Array(bl);
  for (let i = 0; i < 100; i++) e.process(L, R, bl);
  const blocks = 3000, t0 = performance.now();
  let pk = 0;
  for (let i = 0; i < blocks; i++) { e.process(L, R, bl); pk = Math.max(pk, e.peak); }
  const ms = performance.now() - t0, audio = (blocks * bl * 1000) / FS;
  console.log(`        ${(100 * ms / audio).toFixed(1)} % of one core; peak level ${pk.toFixed(2)}`);
  assert.ok(ms < 0.5 * audio);
});

test(`Slide: a key held part way closes only the contacts its travel reaches, the first so many of its nine (the Key travel knob for every key, a key's own slide down to ${INSTRUMENT.mpe.slide.max}): each drawbar alone sounds on just that many, a slide matches the knob, a held key follows it, and all the way down is the plain key`, () => {
  assert.equal(INSTRUMENT.mpe.slide.param, 'travel');
  const one = (d, o = {}, msgs = []) => {
    const e = engine(P({ ...DRY, drawbars: Array.from({ length: 9 }, (_, i) => (i === d ? 8 : 0)), ...o }));
    for (const m of msgs) e.handle(m);
    e.noteOn(60, 0.8);
    return run(e, 0.3).L;
  };
  const sounds = (x) => rms(x, 0.15 * FS, 0.3 * FS) > 1e-3;
  for (const n of [1, 3, 5, 9]) {
    const on = [];
    for (let d = 0; d < 9; d++) on.push(sounds(one(d, { travel: n / 9 })));
    assert.equal(on.filter(Boolean).length, n, `travel ${n}/9: ${on.map(Number).join('')}`);
  }
  for (let d = 0; d < 9; d++) {
    assert.deepEqual(one(d, {}, [{ type: 'slide', key: 60, value: 1 }]), one(d), 'slid all the way down: the plain key');
    assert.deepEqual(one(d, {}, [{ type: 'slide', key: 60, value: 0.5 }]), one(d, { travel: 0.5 }), 'the slide and the knob');
  }
  // held, then let up part way: a drawbar it no longer reaches goes quiet
  const d = [...Array(9).keys()].find((i) => !sounds(one(i, { travel: 1 / 9 })));
  const e = engine(P({ ...DRY, drawbars: Array.from({ length: 9 }, (_, i) => (i === d ? 8 : 0)) }));
  e.noteOn(60, 0.8);
  const x = run(e, 0.6, (t) => { if (t >= 0.3 && t < 0.3 + 128 / FS) e.handle({ type: 'slide', key: 60, value: 1 / 9 }); }).L;
  assert.ok(rms(x, 0.1 * FS, 0.3 * FS) > 1e-3 && rms(x, 0.45 * FS, 0.6 * FS) < 1e-4, 'held, then let up');
});

test('Press: the newest held key\'s press opens the swell pedal the rest of the way (channel pressure, every key\'s); an older key\'s does not, and none leaves the organ as it was', () => {
  const play = (msgs, o = {}) => {
    const e = engine(P({ ...DRY, expression: 0.5, ...o }));
    e.noteOn(55, 0.8); e.noteOn(60, 0.8);
    for (const m of msgs) e.handle(m);
    return run(e, 0.8).L;
  };
  const level = (x) => rms(x, 0.5 * FS, 0.8 * FS);
  const plain = play([]), open = play([], { expression: 1 });
  assert.deepEqual(play([{ type: 'pressure', key: 60, value: 0 }]), plain);
  assert.ok(level(open) > 3 * level(plain));
  for (const m of [{ type: 'pressure', key: 60, value: 1 }, { type: 'pressure', key: -1, value: 1 }]) {
    const r = level(play([m])) / level(open);
    assert.ok(Math.abs(r - 1) < 0.02, `${JSON.stringify(m)}: ${r.toFixed(3)} of the pedal full open`);
  }
  assert.deepEqual(play([{ type: 'pressure', key: 55, value: 1 }]), plain, 'an older key');
  const half = level(play([{ type: 'pressure', key: 60, value: 0.5 }]));
  assert.ok(half > 1.3 * level(plain) && half < 0.8 * level(open), 'part way');
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
