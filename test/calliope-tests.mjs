// Steam Calliope checks: the steam against the IAPWS-IF97 saturation line and the steam tables, the
// speed of sound in a bell and its heat, the jet against Bernoulli, the choked nozzle, the steam
// tables' expansion and its own momentum, the voicing, the boiler's store and the line, the air
// against ISO 9613-2's table, the water's reflection, then the engine: pitch and odd harmonics, a
// cold bell's climb to pitch and an idle one's cooling, the boiler running down under a chord as
// its water's store says, the reducing valve and the pressure pedal, the valves, what the hints
// claim, MPE, levels, stability, Quality and CPU.
// Run: node test/calliope-tests.mjs
//
// The model and the engine are the C++ (native/instruments/calliope), built as WebAssembly: the
// model's functions through calliope-wasm.js.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, GROUPS, PRESETS, KEY_LO, KEY_HI } from '../calliope/src/calliope-instrument.js';
import { warmTime as warmTimeJS, coolTime as coolTimeJS } from '../calliope/src/calliope-params.js';
import { wasmModel } from '../calliope/src/calliope-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { freqAt as freqAtRaw } from '../tools/pipes-tuning.mjs';
import { keyFreq } from '../shared/dsp.js';
import { TUNING_KEEP, TUNING_PARAMS } from '../shared/tuning.js';

const CalliopeEngine = await loadEngine(INSTRUMENT);
const M = await wasmModel();

const FS = 48000, PSI = 6894.757, P_A = 101325, T0 = 273.15;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const cents = (a, b) => 1200 * Math.log2(a / b);
const dB = (a, b) => 20 * Math.log10(a / b);
const freqAt = (x, f, a, b) => freqAtRaw(x, f, Math.round(a), Math.round(b));
const near = (a, b, tol, what) => assert.ok(Math.abs(a / b - 1) < tol, `${what}: ${a} against ${b}`);

// Run the engine through events ([t, 'on', key, vel] | [t, 'off', key] | [t, 'params', P] |
// [t, 'msg', message]) in 128-sample blocks, as the AudioWorklet does; tap(e, t) after each block.
function run(params, events, sec, { fs = FS, seed = 1, track = false, still = false, tap, quality, before } = {}) {
  const e = new CalliopeEngine(fs, seed, { track, still });
  if (quality) e.setQuality(quality);
  e.setParams(params);
  before?.(e);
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
function tone(x, f, a, b) { // amplitude of f in x[a, b), Hann-windowed
  a = Math.round(a); b = Math.round(b);
  const w = (2 * Math.PI * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
// one key alone on a still supply (the manifold held at its setting), its level and pitch over its last half second
function alone(key, o = {}, sec = 1.2) {
  const { L } = run(P(o), [[0, 'on', key, 0.7]], sec, { still: true });
  const f = keyFreq(key);
  return { L, f: freqAt(L, f, (sec - 0.5) * FS, sec * FS), lvl: rms(L, (sec - 0.5) * FS, sec * FS), want: f };
}

console.log('physics');
test('steam: the saturation line is IAPWS-IF97\'s (region 4, its own check values: T_s(0.1 MPa) = 372.755919 K, p_s(300 K) = 3.53658941 kPa, p_s(500 K) = 2.63889776 MPa), inverse of each other', () => {
  near(M.satTemp(1e5), 372.755919, 1e-8, 'T_s(0.1 MPa)');
  near(M.satPressure(300), 3536.58941, 1e-8, 'p_s(300 K)');
  near(M.satPressure(500), 2.63889776e6, 1e-8, 'p_s(500 K)');
  for (const T of [290, 373.15, 420, 470]) near(M.satTemp(M.satPressure(T)), T, 1e-9, `T_s(p_s(${T}))`);
});
test('the latent heat (Watson\'s correlation through 2256.4 kJ/kg at 100 °C) follows the steam tables to 2 % up to 180 °C (2202.1, 2113.7, 2014.2 kJ/kg at 120, 150, 180 °C), and with the saturation line\'s slope gives Clausius–Clapeyron with ideal-gas steam near 1 bar (within 2 %)', () => {
  near(M.latentHeat(T0 + 100), 2256.4e3, 1e-9, '100 °C');
  for (const [c, h] of [[120, 2202.1e3], [150, 2113.7e3], [180, 2014.2e3]]) near(M.latentHeat(T0 + c), h, 0.02, `${c} °C`);
  const p = 1e5, T = M.satTemp(p);
  near(M.satSlope(p), (M.R_S * T * T) / (p * M.latentHeat(T)), 0.02, 'dT/dp at 1 bar');
});
test('the speed of sound in a bell: √(γRT/M) of the steam–air mixture (dry air 343 m/s at 20 °C); a hot bell sounds 1.20 × a cold bell full of air (Barry and Ommundsen\'s 18–22 % for elongate whistles), just saturated at its wall, as a colder one is', () => {
  near(M.mixSound(T0 + 20, 0), 343.2, 0.002, 'air');
  near(M.cHot() / M.bellSound(T0 + 20), 1.2, 1e-9, 'hot over cold');
  const x = M.xHot();
  near(x, M.satPressure(M.T_HOT) / P_A, 1e-9, 'a hot bell is saturated');
  for (const c of [20, 60, 80]) near(M.bellSteam(T0 + c), M.satPressure(T0 + c) / P_A, 1e-12, `${c} °C`);
  assert.ok(M.bellSound(T0 + 60) > M.bellSound(T0 + 20) && M.bellSound(T0 + 80) < M.cHot(), 'climbing');
});
test('a hot bell\'s heat: the slit\'s steam (2735 kJ/kg at 40 psi, the steam tables) and 20 °C air, mixed to the hot bell\'s share of steam, settle at its temperature by their enthalpy (within 1 K), saturated: no steam is left to condense on a wall as warm as that', () => {
  const x = M.xHot(), w = (0.622 * x) / (1 - x), H = 1.005 * 20 + w * 2735; // per kg of dry air: the steam, and the enthalpy of the two (kJ, from 0 °C)
  const sat = (t) => { const p = M.satPressure(T0 + t); return (0.622 * p) / (P_A - p); };
  let lo = 0, hi = 99;
  for (let i = 0; i < 60; i++) { const t = (lo + hi) / 2, v = Math.min(w, sat(t)); (1.005 * t + v * (2501 + 1.86 * t) + (w - v) * 4.19 * t < H ? (lo = t) : (hi = t)); }
  assert.ok(Math.abs(lo - (M.T_HOT - T0)) < 1, `${lo.toFixed(1)} °C against ${(M.T_HOT - T0).toFixed(1)}`);
  near(Math.min(w, sat(lo)), w, 0.02, 'nearly all of it still vapour');
});
test('the jet: the steam\'s isentropic speed tends to Bernoulli\'s √(2Δp/ρ) at small pressure (within 0.5 % at 1 kPa); the flux through a slit chokes below the critical ratio (2/(γ+1))^(γ/(γ−1)) and is continuous there, then grows as p₀/√T₀', () => {
  near(M.jetSpeed(P_A + 1000), Math.sqrt((2 * 1000) / M.steamDensity(P_A)), 0.005, 'Bernoulli');
  const g = M.GAMMA_S, pc = P_A / (2 / (g + 1)) ** (g / (g - 1));
  near(M.massFlux(pc * 0.9999), M.massFlux(pc * 1.0001), 1e-3, 'continuous at the critical ratio');
  const a = P_A + 40 * PSI, b = P_A + 80 * PSI;
  near(M.massFlux(b) / M.massFlux(a), (b / a) * Math.sqrt(M.satTemp(a) / M.satTemp(b)), 1e-9, 'choked: p₀/√T₀');
  assert.ok(M.massFlux(pc * 0.9) < M.massFlux(pc), 'below it, less');
});
test('the steam condenses as it expands: from 40 psi to the air at constant entropy the steam tables leave it 92.7 % dry, which sets γ (p v^γ, within 0.5 %) and the jet\'s speed (√(2Δh), within 3 %)', () => {
  // the tables, dry and saturated at 0.3771 MPa: h 2735.3 kJ/kg, s 6.9159 kJ/(kg K), v 0.4889 m³/kg; at 0.101325 MPa: h_f 419.1, h_fg 2256.5, s_f 1.3069, s_fg 6.0480, v_g 1.673
  const dry = (6.9159 - 1.3069) / 6.048, h = 419.1 + dry * 2256.5, p0 = P_A + 40 * PSI;
  near(dry, 0.927, 0.001, 'dryness');
  near(M.GAMMA_S, Math.log(p0 / P_A) / Math.log((dry * 1.673) / 0.4889), 0.005, 'γ');
  near(M.jetSpeed(p0), Math.sqrt(2000 * (2735.3 - h)), 0.03, 'the speed');
});
test('the voicing: every whistle\'s cut-up puts the jet\'s delay at θ = U_e/(f W) = 13 at 40 psi, its speed at the lip spread as a plane jet (U_m = 2.47 U₀ √(h/x), Rajaratnam); the bell 152 mm across at c¹ and the slit 1.6 mm', () => {
  for (const k of [21, 48, 60, 72, 84, 91, 108]) {
    const f = keyFreq(k), w = M.whistle(f);
    near(w.Ue / (f * w.W), 13, 1e-6, `${k}: θ`);
    near(w.Ue / w.Ux, Math.min(1, 2.47 * Math.sqrt(w.h / w.W)), 1e-9, `${k}: spread`);
    near(w.Ux, M.jetSpeed(P_A + M.P_DESIGN), 1e-12, `${k}: the jet`);
  }
  const c1 = M.whistle(keyFreq(60));
  near(c1.D, 0.152, 1e-9, 'c¹ across'); near(c1.h, 1.6e-3, 1e-9, 'c¹ slit');
});
test('the jet keeps its momentum from the slit to the lip, whatever the pressure: its profile there (a Gaussian whose half-width is 0.10 of the way it has come, Rajaratnam\'s plane jet), at the speed the engine gives it, carries what the slit\'s flux at its expanded speed does, into the gas of a hot bell (within 12 %, and the same at every pressure within 0.5 %)', () => {
  const f = keyFreq(72), w = M.whistle(f), x = M.xHot(), rho = (P_A * (x * 0.018015 + (1 - x) * 0.028965)) / (8.314462618 * M.T_HOT);
  const ratio = [5, 15, 40, 100, 180].map((s) => {
    const { e } = run(P({ pressure: s * PSI, boiler: 1.4e6 }), [[0, 'on', 72, 0.7]], 0.2, { still: true }), v = e.voices()[0], p0 = P_A + v.pSlit;
    const b = 0.1 * w.W, lip = rho * v.Ue ** 2 * b * Math.sqrt(Math.PI / (2 * Math.LN2)); // ∫ρU² dy
    return lip / (M.massFlux(p0) * M.jetSpeed(p0) * w.h);
  });
  for (const r of ratio) { near(r, 1, 0.12, 'the momentum'); near(r, ratio[2], 0.005, 'against 40 psi\'s'); }
});
test('the boiler\'s store: the steam its water flashes per pascal, m c (dT_s/dp)/h_fg, as the hint gives it (0.1 to 0.2 g per kilogram per kilopascal from 40 to 120 psi); the fire makes all it can below its setting, less within 10 % of it, and none at it', () => {
  for (const s of [40, 60, 100, 120]) {
    const p = P_A + s * PSI, T = M.satTemp(p), g = M.boilerStore(1, p) * 1e6;
    near(M.boilerStore(80, p), (80 * 4250 * M.satSlope(p)) / M.latentHeat(T), 1e-12, `${s} psi`);
    assert.ok(g > 0.09 && g < 0.2, `${s} psi: ${g.toFixed(3)} g/kg/kPa`);
  }
  const set = 100 * PSI;
  assert.equal(M.fire(0.3, 0.8 * set, set), 0.3);
  near(M.fire(0.3, 0.95 * set, set), 0.15, 1e-9, 'half way into the band');
  assert.equal(M.fire(0.3, set, set), 0);
});
test('the line: it carries A√(2ρΔp/K) (K = 8 velocity heads); the hint\'s costs at 0.3 kg/s (about 2 psi through 65 mm, 14 psi through 40 mm)', () => {
  const pm = P_A + 40 * PSI, drop = (d) => { let lo = 0, hi = 2e6; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; (M.lineFlow(d, pm + m, pm) > 0.3 ? (hi = m) : (lo = m)); } return lo / PSI; };
  const d = 0.065, pb = pm + 5e4;
  near(M.lineFlow(d, pb, pm), ((Math.PI * d * d) / 4) * Math.sqrt((2 * M.steamDensity(pb) * (pb - pm)) / M.K_LINE), 1e-12, 'A√(2ρΔp/K)');
  assert.equal(M.lineFlow(d, pm, pm), 0);
  assert.ok(Math.abs(drop(0.065) - 2) < 0.5, `65 mm: ${drop(0.065).toFixed(2)} psi`);
  assert.ok(Math.abs(drop(0.04) - 14) < 1, `40 mm: ${drop(0.04).toFixed(2)} psi`);
});
test('the air: ISO 9613-1\'s absorption matches ISO 9613-2\'s table (dB/km, 63 Hz–8 kHz, at 10 and 20 °C and 70 %, to its rounding or 2 %); the water\'s reflection travels √(d² + (h₁+h₂)²) − √(d² + (h₁−h₂)²) further (a source 10 m up, the ear 1.7 m)', () => {
  const F = [63, 125, 250, 500, 1000, 2000, 4000, 8000];
  const TABLE = { 10: [0.1, 0.4, 1.0, 1.9, 3.7, 9.7, 32.8, 117], 20: [0.1, 0.3, 1.1, 2.8, 5.0, 9.0, 22.9, 76.6] };
  for (const [c, row] of Object.entries(TABLE)) F.forEach((f, i) => {
    const a = M.airAbsorption(f, T0 + +c, 70) * 1000;
    assert.ok(Math.abs(a - row[i]) < Math.max(0.051, 0.02 * row[i]), `${c} °C, ${f} Hz: ${a.toFixed(2)} against ${row[i]}`);
  });
  for (const d of [M.D_LEVEE, M.D_RIVER, M.D_MILES]) near(M.reflectionPath(d), Math.hypot(d, M.H_SOURCE + M.H_EAR) - Math.hypot(d, M.H_SOURCE - M.H_EAR), 1e-9, `${d} m`);
  const f1 = 343 / (2 * M.reflectionPath(M.D_LEVEE));
  assert.ok(f1 > 900 && f1 < 1100, `the levee's first notch at ${f1.toFixed(0)} Hz (the hint: near 1 kHz)`);
});
test('the walls: copper warms at ρct/H_in and cools at ρct/H_out (the page\'s times the same); the hint\'s 2.3 s at 1 mm', () => {
  for (const t of [0.0003, 0.001, 0.004]) { near(M.warmTime(t), warmTimeJS(t), 1e-12, `${t}: warm`); near(M.coolTime(t), coolTimeJS(t), 1e-12, `${t}: cool`); }
  near(M.warmTime(0.001), 2.3, 0.01, '1 mm');
});

console.log('the engine');
test('every whistle of the compass speaks its note, hot, on a still supply (within 0.5 ¢), with its odd harmonics over its even', () => {
  for (let k = KEY_LO; k <= KEY_HI; k += 5) {
    const a = alone(k, { noise: 0 });
    assert.ok(Math.abs(cents(a.f, a.want)) < 0.5, `${k}: ${cents(a.f, a.want).toFixed(2)} ¢`);
    const n = a.L.length, h2 = tone(a.L, 2 * a.want, n - 0.5 * FS, n), h3 = tone(a.L, 3 * a.want, n - 0.5 * FS, n);
    assert.ok(h3 > 3 * h2, `${k}: h3 ${h3.toExponential(2)} against h2 ${h2.toExponential(2)}`);
  }
});
test('the keyboard\'s tuning: at A = 415 Hz and in ¼-comma meantone (C4 +10.26 ¢) the bells are set for the note and sound it (within 1 ¢)', () => {
  for (const [k, o, c] of [[69, { pitch: 415 }, cents(415, 440)], [60, { temperament: 'meantone' }, 10.26]]) {
    const f = keyFreq(k) * 2 ** (c / 1200), packed = M.keyModels(k, P(o));
    const { L } = run(P({ ...o, noise: 0 }), [[0, 'on', k, 0.7]], 1.2, { still: true, before: (e) => { e.modelsFor = () => packed; } });
    const got = cents(freqAt(L, f, 0.7 * FS, 1.2 * FS), f);
    assert.ok(Math.abs(got) < 1, `${k}: ${got.toFixed(2)} ¢`);
  }
});
test('a cold bell: it starts about three semitones flat (the air in it), its wall warms as T_hot − (T_hot − T_air)e^(−t/τ) (within 0.5 K), and its pitch climbs with the gas the wall lets it hold (within 10 ¢ of the model at 1 and 3 s: the jet, voiced for the hot bell, pulls a cold one a little)', () => {
  const key = 72, f = keyFreq(key), tau = M.warmTime(DEFAULTS.wall), Ta = T0 + DEFAULTS.airTemp;
  const walls = [];
  const { L } = run(P({ start: 'cold', noise: 0 }), [[0, 'on', key, 0.7]], 3.2, { still: true, tap: (e, t) => walls.push([t, e.wall(key)]) });
  for (const [t, T] of walls.filter(([t]) => [0.5, 1, 2, 3].some((s) => Math.abs(t - s) < 0.0014))) {
    const want = M.T_HOT - (M.T_HOT - Ta) * Math.exp(-(t - 0.01) / tau);
    assert.ok(Math.abs(T - want) < 0.5, `${t.toFixed(2)} s: ${(T - T0).toFixed(2)} °C against ${(want - T0).toFixed(2)}`);
  }
  const first = freqAt(L, f * M.bellSound(Ta) / M.cHot(), 0.08 * FS, 0.2 * FS);
  assert.ok(cents(first, f) < -250 && cents(first, f) > -330, `at first ${cents(first, f).toFixed(0)} ¢`);
  for (const t of [1, 3]) {
    const Tw = walls.find(([s]) => s >= t)[1], want = f * (M.bellSound(Tw) / M.cHot()), got = freqAt(L, want, (t - 0.04) * FS, (t + 0.04) * FS);
    assert.ok(Math.abs(cents(got, want)) < 10, `${t} s: ${cents(got, want).toFixed(1)} ¢ from the model (${cents(want, f).toFixed(0)} ¢ flat)`);
  }
});
test('an idle bell cools towards what the manifold keeps it at, as T_rest + (T − T_rest)e^(−t/τ_out): played bells stay hot only while they blow', () => {
  const key = 64, tau = M.coolTime(DEFAULTS.wall), Ta = T0 + DEFAULTS.airTemp, Tr = Ta + 0.5 * (M.T_HOT - Ta);
  const { e } = run(P({ held: 0.5 }), [], 20);
  const want = Tr + (M.T_HOT - Tr) * Math.exp(-20 / tau);
  assert.ok(Math.abs(e.wall(key) - want) < 0.3, `${(e.wall(key) - T0).toFixed(2)} °C against ${(want - T0).toFixed(2)}`);
});
test('the boiler runs down as its water\'s store says: the steam taken beyond the fire\'s, block by block, is what the water flashed, ∫ store dp (within 2 %); the manifold, fed by the line, carries what the whistles draw', () => {
  let taken = 0, flashed = 0, last = null, inMid = 0, drawMid = 0;
  run(P({ boiler: 40 * PSI, water: 40, steaming: 0.15 }), [[0, 'on', 60, 0.7], [0, 'on', 64, 0.7], [0, 'on', 67, 0.7], [0, 'on', 72, 0.7]], 4, { tap: (e, t) => {
    const s = e.steam();
    if (last) { taken += 0.5 * (s.mIn - s.fired + last.mIn - last.fired) * (128 / FS); flashed += 0.5 * (s.store + last.store) * (last.pb - s.pb); }
    last = s;
    if (t > 2 && t < 2.003) { inMid = s.mIn; drawMid = s.draw; }
  } });
  assert.ok(flashed > 0.1, `the boiler fell: ${flashed.toFixed(3)} kg`);
  near(flashed, taken, 0.02, 'the store');
  near(inMid, drawMid, 0.02, 'the manifold\'s balance');
});
test('chords sag: on the defaults a bass chord pulls the manifold down through the reducing valve (by 3–15 psi) and draws the boiler down; on a small boiler taken straight it runs down by more than 10 psi in 3 s, softening and flattening a held c²', () => {
  const chord = (o) => {
    const pm = [], pb = [];
    const r = run(P({ noise: 0, ...o }), [[0, 'on', 72, 0.7], [1.5, 'on', 60, 0.7], [1.5, 'on', 64, 0.7], [1.5, 'on', 67, 0.7]], 4.5, { tap: (e) => { const s = e.steam(); pm.push((s.pm - P_A) / PSI); pb.push((s.pb - P_A) / PSI); } });
    const at = (a, t) => a[Math.round((t * FS) / 128) - 1];
    return { ...r, pm, pb, at };
  };
  const d = chord({});
  const before = d.at(d.pm, 1.4), during = d.at(d.pm, 3);
  assert.ok(before - during > 3 && before - during < 15, `the manifold ${before.toFixed(1)} → ${during.toFixed(1)} psi`);
  assert.ok(d.at(d.pb, 4.4) < d.at(d.pb, 1.4) - 3, `the boiler ${d.at(d.pb, 1.4).toFixed(1)} → ${d.at(d.pb, 4.4).toFixed(1)} psi`);
  const s = chord({ boiler: 40 * PSI, water: 40, steaming: 0.15 });
  assert.ok(s.at(s.pm, 1.4) - s.at(s.pm, 4.4) > 10, `small boiler: ${s.at(s.pm, 1.4).toFixed(1)} → ${s.at(s.pm, 4.4).toFixed(1)} psi`);
  const f = keyFreq(72), c1 = freqAt(s.L, f, 0.8 * FS, 1.4 * FS), c2 = freqAt(s.L, f, 3.8 * FS, 4.4 * FS);
  assert.ok(cents(c2, c1) < -5, `c² ${cents(c2, c1).toFixed(1)} ¢`);
});
test('the reducing valve holds its setting with nothing blowing; the pressure pedal (and a key\'s pressure) opens it towards the boiler\'s: the manifold rises, and a held note grows louder and a little sharper, on the same note (no new attack: its valve stays open)', () => {
  const r0 = run(P(), [], 0.5);
  near(r0.e.steam().pm, P_A + DEFAULTS.pressure, 1e-3, 'at rest');
  const key = 72, f = keyFreq(key);
  for (const ev of [[1, 'params', P({ raise: 1 })], [1, 'msg', { type: 'pressure', key, value: 1 }]]) {
    let lift = Infinity, pm = 0;
    const { L } = run(P({ noise: 0 }), [[0, 'on', key, 0.7], ev], 2.5, { still: true, tap: (e, t) => { if (t > 0.9) { lift = Math.min(lift, e.voices()[0].lift); pm = e.steam().pm; } } });
    assert.ok(pm > P_A + 0.95 * DEFAULTS.boiler, `${ev[1]}: manifold ${((pm - P_A) / PSI).toFixed(1)} psi`);
    assert.equal(lift, 1, `${ev[1]}: the valve stays open`);
    const a = rms(L, 0.5 * FS, 0.95 * FS), b = rms(L, 2 * FS, 2.5 * FS), fa = freqAt(L, f, 0.5 * FS, 0.95 * FS), fb = freqAt(L, f, 2 * FS, 2.5 * FS);
    assert.ok(dB(b, a) > 2 && dB(b, a) < 4, `${ev[1]}: ${dB(b, a).toFixed(2)} dB`);
    assert.ok(cents(fb, fa) > 10 && cents(fb, fa) < 40, `${ev[1]}: ${cents(fb, fa).toFixed(1)} ¢`);
  }
  assert.equal(INSTRUMENT.modWheel, 'raise');
});
test('velocity shapes the attack, not the level: the valve opens in openTime (6 ms at 0.7, twice as long per 0.3 less); soft and hard notes hold within 0.3 dB', () => {
  near(M.openTime(0.7, 6), 0.006, 1e-12, '0.7'); near(M.openTime(0.4, 6), 0.012, 1e-12, '0.4'); near(M.openTime(1, 6), 0.003, 1e-12, '1');
  const lv = (v) => rms(run(P({ noise: 0 }), [[0, 'on', 67, v]], 1, { still: true }).L, 0.5 * FS, FS);
  assert.ok(Math.abs(dB(lv(0.2), lv(1))) < 0.3, `${dB(lv(0.2), lv(1)).toFixed(2)} dB`);
});
test('the hints\' numbers: 40 → 100 psi about 3 dB louder and 20 to 40 ¢ sharp; 15 psi about 8 dB down and half a semitone flat; a valve open a quarter of its lift about 7 dB down and 40 ¢ flat; bells raised × 1.3 about 5 dB down', () => {
  const key = 72, ref = alone(key, { noise: 0 });
  const check = (o, ddB, dc, what) => {
    const a = alone(key, { noise: 0, ...o }), l = dB(a.lvl, ref.lvl), c = cents(a.f, ref.f);
    assert.ok(Math.abs(l - ddB) < 1, `${what}: ${l.toFixed(2)} dB`);
    if (dc !== null) assert.ok(Math.abs(c - dc) < 10, `${what}: ${c.toFixed(1)} ¢`);
  };
  check({ pressure: 100 * PSI }, 3, 30, '100 psi');
  check({ pressure: 15 * PSI }, -8, -50, '15 psi');
  check({ travel: 0.25 }, -7, -40, 'a quarter open');
  check({ cutup: 1.3 }, -5, null, 'raised × 1.3');
});
test('when a whistle speaks, as the hints say: not on 10 psi, nor with its valve under a fifth open, nor raised × 1.5; lowered × 0.6, on 5 psi, and on 100 psi a bell under c¹ jumps to its twelfth', () => {
  // without hiss, what is left is the note
  const lvl = (o, key = 72) => dB(alone(key, { noise: 0, ...o }).lvl, 1);
  for (const [o, what] of [[{ pressure: 10 * PSI }, '10 psi'], [{ travel: 0.15 }, '0.15 open'], [{ cutup: 1.5 }, 'raised × 1.5']]) assert.ok(lvl(o) < -50, `${what}: ${lvl(o).toFixed(0)} dB`);
  for (const [o, what] of [[{ pressure: 15 * PSI }, '15 psi'], [{ pressure: 5 * PSI, cutup: 0.6 }, '5 psi, lowered × 0.6'], [{ travel: 0.25 }, 'a quarter open']]) assert.ok(lvl(o) > -32, `${what}: ${lvl(o).toFixed(0)} dB`);
  const third = (o) => { const a = alone(54, { noise: 0, fullRange: true, ...o }), n = a.L.length, near3 = [2.88, 2.91, 2.94, 2.97, 3, 3.03].map((r) => tone(a.L, r * a.want, n - 2048, n)), near1 = [0.98, 0.99, 1, 1.01, 1.02].map((r) => tone(a.L, r * a.want, n - 4096, n) / 2); return dB(Math.max(...near3), Math.max(...near1)); };
  assert.ok(third({ pressure: 100 * PSI, boiler: 1.4e6, cutup: 0.6 }) > 10, `lowered × 0.6, 100 psi: ${third({ pressure: 100 * PSI, boiler: 1.4e6, cutup: 0.6 }).toFixed(0)} dB`);
  assert.ok(third({ cutup: 0.6 }) < -6 && third({ pressure: 100 * PSI, boiler: 1.4e6 }) < -6, 'otherwise on the fundamental');
});
test('the bells\' hints: with no heat from the manifold a note starts about a semitone flat after a minute\'s rest, on the default under 20 ¢ after ten; a cold bell is within a quarter tone of its note after two or three of its wall\'s times', () => {
  const flat = (T) => cents(M.bellSound(T), M.cHot()), after = (held, t) => { const Ta = T0 + DEFAULTS.airTemp, Tr = Ta + held * (M.T_HOT - Ta); return flat(Tr + (M.T_HOT - Tr) * Math.exp(-t / M.coolTime(DEFAULTS.wall))); };
  assert.ok(Math.abs(after(0, 60) + 100) < 15, `a minute: ${after(0, 60).toFixed(0)} ¢`);
  assert.ok(after(DEFAULTS.held, 600) > -20, `ten: ${after(DEFAULTS.held, 600).toFixed(0)} ¢`);
  const climb = (n) => flat(M.T_HOT - (M.T_HOT - T0 - DEFAULTS.airTemp) * Math.exp(-n));
  assert.ok(climb(2) < -50 && climb(3) > -50, `${climb(2).toFixed(0)} and ${climb(3).toFixed(0)} ¢`);
});
test('slow valves: a valve lifted over 150 ms makes the note start low and slide up (over 15 ¢ flat at first), and one shut over 120 ms makes it droop as it dies', () => {
  const key = 72, f = keyFreq(key);
  const { L } = run(P({ noise: 0, open: 150, close: 120 }), [[0, 'on', key, 0.7], [1, 'off', key]], 1.4, { still: true });
  const early = freqAt(L, f, 0.01 * FS, 0.06 * FS), held = freqAt(L, f, 0.5 * FS, 0.95 * FS), dying = freqAt(L, f, 1.06 * FS, 1.11 * FS);
  assert.ok(cents(early, held) < -15, `starts ${cents(early, held).toFixed(0)} ¢`);
  assert.ok(cents(dying, held) < -5, `dies ${cents(dying, held).toFixed(0)} ¢`);
});
test('heard from far off: the air takes the top first, as ISO 9613-1 over the distance with the water\'s comb (c³\'s third harmonic against its first across the river within 3 dB, and c¹\'s fundamental within 1 dB: the spreading is made up)', () => {
  const key = 84, f = keyFreq(key);
  const near1 = run(P({ noise: 0 }), [[0, 'on', key, 0.7]], 1.2, { still: true }).L, far = run(P({ noise: 0, listen: 'river' }), [[0, 'on', key, 0.7]], 1.2, { still: true }).L;
  const a = 0.6 * FS, b = 1.2 * FS, h = (x, n) => tone(x, n * f, a, b);
  const got = dB(h(far, 3) / h(far, 1), h(near1, 3) / h(near1, 1));
  const d = M.D_RIVER / 1000, T = T0 + DEFAULTS.airTemp, rh = DEFAULTS.humidity, D = M.reflectionPath(M.D_RIVER), comb = (g) => Math.abs(Math.cos((Math.PI * g * D) / 343.2));
  const want = -(M.airAbsorption(3 * f, T, rh) - M.airAbsorption(f, T, rh)) * 1000 * d + dB(comb(3 * f), comb(f));
  assert.ok(Math.abs(got - want) < 3, `${got.toFixed(1)} dB against ${want.toFixed(1)}`);
  const lo = keyFreq(60), n1 = run(P({ noise: 0 }), [[0, 'on', 60, 0.7]], 1.2, { still: true }).L, f1 = run(P({ noise: 0, listen: 'river' }), [[0, 'on', 60, 0.7]], 1.2, { still: true }).L;
  const g1 = dB(tone(f1, lo, a, b), tone(n1, lo, a, b)), w1 = -M.airAbsorption(lo, T, rh) * 1000 * d + dB(comb(lo), 1);
  assert.ok(Math.abs(g1 - w1) < 1, `c¹: ${g1.toFixed(2)} dB against ${w1.toFixed(2)}`);
});
test('silence after release: released notes leave no voices', () => {
  const r = run(P(), [[0, 'on', 60, 0.7], [0, 'on', 67, 0.7], [1, 'off', 60], [1, 'off', 67]], 2.5);
  assert.equal(r.e.voices().length, 0);
  assert.ok(rms(r.L, 2 * FS, 2.5 * FS) < 1e-4, `${rms(r.L, 2 * FS, 2.5 * FS)}`);
});

console.log('levels, stability and the rest');
test('level: a single note peaks at 0.01–0.5 across the compass; a chord of eight stays under 2', () => {
  for (let k = KEY_LO; k <= KEY_HI; k += 6) {
    const { L } = run(P(), [[0, 'on', k, 1]], 0.8);
    const pk = Math.max(...L.map(Math.abs));
    assert.ok(pk > 0.01 && pk < 0.5, `${k}: ${pk.toFixed(3)}`);
  }
  const { L } = run(P({ raise: 1 }), [60, 64, 67, 72, 76, 79, 84, 88].map((k) => [0, 'on', k, 1]), 1.5);
  const pk = Math.max(...L.map(Math.abs));
  assert.ok(pk < 2, `chord ${pk}`);
});
test('stability: seeded random combinations of extreme settings at 44.1 and 48 kHz, changed mid-note: no NaN, bounded, silent after release', () => {
  const sliders = GROUPS.flatMap((g) => g.params).filter((q) => !['volume', 'room', 'venue', ...TUNING_KEEP].includes(q.id));
  let seed = 4242, tseed = 777;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const trnd = () => ((tseed = (tseed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const pick = () => {
    const p = P();
    for (const q of sliders) { if (rnd() < 0.5) continue; p[q.id] = q.type === 'checkbox' ? rnd() < 0.5 : q.options ? q.options[Math.floor(rnd() * q.options.length)][0] : rnd() < 0.5 ? q.min : q.max; }
    for (const q of TUNING_PARAMS) { if (trnd() < 0.5) continue; p[q.id] = q.options ? q.options[Math.floor(trnd() * q.options.length)][0] : trnd() < 0.5 ? q.min : q.max; }
    return p;
  };
  let worst = 0;
  for (const fs of [44100, 48000]) for (let c = 0; c < 4; c++) {
    const p1 = pick(), p2 = pick(), ev = [];
    [36, 55, 61, 79, 96].forEach((k, i) => ev.push([0.02 * i, 'on', k, rnd()], [1.0, 'off', k]));
    ev.push([0.4, 'params', p2]);
    const r = run(p1, ev, 2.5, { fs });
    let pk = 0;
    for (let i = 0; i < r.L.length; i++) { assert.ok(Number.isFinite(r.L[i] + r.R[i]), `${fs}: NaN with ${JSON.stringify(p1)} → ${JSON.stringify(p2)}`); pk = Math.max(pk, Math.abs(r.L[i]), Math.abs(r.R[i])); }
    worst = Math.max(worst, pk);
    assert.ok(pk < 12, `${fs}: peak ${pk.toFixed(2)}`);
    // after release each bell rings down at its losses, its valve shut over its closing time: the tail is falling, and well down
    const tail = rms(r.L, r.L.length - 0.1 * fs, r.L.length), t1 = rms(r.L, 1.8 * fs, 1.9 * fs), note = rms(r.L, 0.6 * fs, fs);
    assert.ok(r.e.voices().every((v) => !v.down), `${fs}: a key still down`);
    assert.ok(tail < 1e-4 || (tail < 0.7 * t1 && tail < 0.5 * note), `${fs}: still sounding (${tail.toFixed(5)} after ${t1.toFixed(5)}, note ${note.toFixed(4)}) with ${JSON.stringify(p2)}`);
  }
  console.log(`        loudest of 8: ${worst.toFixed(2)}`);
});
test('presets use their own parameters, and each speaks without NaN', () => {
  const ids = new Set(Object.keys(DEFAULTS));
  for (const pr of PRESETS) {
    for (const k of Object.keys(pr.p)) assert.ok(ids.has(k), `${pr.name}: ${k}`);
    const r = run(P(pr.p), [[0, 'on', 60, 0.8], [0, 'on', 67, 0.8]], 1.2);
    let pk = 0;
    for (const v of r.L) { assert.ok(Number.isFinite(v), pr.name); pk = Math.max(pk, Math.abs(v)); }
    assert.ok(pk > 0.005, `${pr.name}: ${pk}`);
  }
});
test('every preset has its note under a chord of four, but the two whose names say they have none', () => {
  // without hiss, what is left is the notes
  const none = ['Mostly steam: chuffs with hardly a note', 'Bells too high for the jet: steam and no note'];
  for (const name of none) assert.ok(PRESETS.some((q) => q.name === name), name);
  for (const pr of PRESETS) {
    const { L } = run(P({ ...pr.p, noise: 0, listen: 'deck' }), [60, 64, 67, 72].map((k) => [0, 'on', k, 0.8]), 0.9), l = dB(rms(L, 0.5 * FS, 0.9 * FS), 1);
    assert.ok(none.includes(pr.name) ? l < -45 : l > -30, `${pr.name}: ${l.toFixed(0)} dB`);
  }
});
test(`MPE: a key's own bend reaches the WebAssembly as far as ±${INSTRUMENT.mpe.bend} semitones: c² bent so far sounds there (within 10 ¢: its jet, voiced for the bell at its own length, pulls one slid to half or twice it a little), and a bend of 1 changes nothing`, () => {
  const p = P({ noise: 0 }), max = INSTRUMENT.mpe.bend;
  const bent = (st) => run(p, [[0, 'msg', { type: 'noteBend', key: 72, value: 2 ** (st / 12) }], [0, 'on', 72, 0.7]], 1, { still: true });
  assert.deepEqual(bent(0).L, run(p, [[0, 'on', 72, 0.7]], 1, { still: true }).L);
  for (const s of [1, -1]) {
    const want = keyFreq(72) * 2 ** ((s * max) / 12), f = freqAt(bent(s * max).L, want, 0.5 * FS, FS);
    assert.ok(Math.abs(cents(f, want)) < 10, `${s * max}: ${cents(f, want).toFixed(1)} ¢`);
  }
});
test('Quality: Medium and Low let fewer keys sound (12, 8) and give each bell fewer modes (5, 4); a note keeps its pitch and level', () => {
  const ref = {};
  for (const [q, cap, modes] of [['high', 20, 10], ['medium', 12, 5], ['low', 8, 4]]) {
    let live = 0;
    run(P({ fullRange: true }), Array.from({ length: 22 }, (_, i) => [0.03 * i, 'on', 50 + 2 * i, 0.7]), 1, { quality: q, tap: (e) => { live = Math.max(live, e.voices().filter((v) => !v.fading).length); } });
    assert.equal(live, cap, `${q}: keys sounding`);
    const { L, e } = run(P({ noise: 0 }), [[0, 'on', 60, 0.7]], 1.2, { quality: q, still: true }), v = e.voices()[0];
    const f = freqAt(L, keyFreq(60), 0.6 * FS, 1.2 * FS), lvl = rms(L, 0.6 * FS, 1.2 * FS), n = v.pipe.modes;
    if (q === 'high') Object.assign(ref, { f, lvl, n });
    assert.ok(q === 'high' ? n <= modes : n === Math.min(modes, ref.n), `${q}: the bell plays ${n} modes`);
    assert.ok(Math.abs(cents(f, ref.f)) < 1, `${q}: ${cents(f, ref.f).toFixed(2)} ¢ from High`);
    assert.ok(Math.abs(dB(lvl, ref.lvl)) < 1.5, `${q}: ${dB(lvl, ref.lvl).toFixed(2)} dB from High`);
  }
});
test('CPU: ten held whistles with the boiler, the line and the listener at 48 kHz in under 25 % of real time', () => {
  const e = new CalliopeEngine(FS);
  e.setParams(P({ listen: 'levee' }));
  for (const k of [60, 64, 67, 71, 72, 76, 79, 83, 84, 88]) e.noteOn(k, 0.8);
  const L = new Float32Array(128), R = new Float32Array(128);
  for (let s = 0; s < 0.5 * FS; s += 128) e.process(L, R, 128);
  const sec = 3, t0 = performance.now();
  for (let s = 0; s < sec * FS; s += 128) e.process(L, R, 128);
  const load = (performance.now() - t0) / (sec * 1000);
  assert.ok(load < 0.25, `${(100 * load).toFixed(1)} % of real time`);
  console.log(`        (${(100 * load).toFixed(1)} % of real time)`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
