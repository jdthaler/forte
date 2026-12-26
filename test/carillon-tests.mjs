// Carillon checks. Run: node test/carillon-tests.mjs
//
// The axisymmetric FEM against Rayleigh's ring and cylinder and against the dense eigensolver,
// its mesh convergence, and the generated table against a fresh run; the boundary elements against a
// sphere's radiation; the tuned bells' partials and their identity, and their sizes, weights and
// ringing against measured bells; doublets against degenerate perturbation theory; the strike-note estimator; then
// the engine against the model: tuning, partials, decay, the clapper, air, levels and stability.
// The model and the engine are the C++ (native/instruments/carillon), built as WebAssembly: the
// model's functions through carillon-wasm.js. The FEM (bell-fem.js, bell-profile.js) is the
// JavaScript that tunes the ribs and writes the table the C++ plays from (tools/carillon-profile.mjs).

import assert from 'node:assert/strict';
import { genEig } from '../shared/linalg.js';
import { meshWall, assemble, modesOf, ringGeom, ringRayleigh, ringBreathing, TAU } from '../carillon/src/bell-fem.js';
import { solveRib, named, geomOf, BRONZE } from '../carillon/src/bell-profile.js';
import { BELL_TABLE } from '../carillon/src/bell-table.js';
import { IDEAL } from '../carillon/src/partials.js';
import { INSTRUMENT } from '../carillon/src/carillon-instrument.js';
import { wasmModel } from '../carillon/src/carillon-wasm.js';
import { keyFreq } from '../shared/dsp.js';
import { loadEngine } from '../tools/engine.mjs';
import { nativeTable, headerFile } from '../tools/carillon-native-table.mjs';
import { elements, radiate, bellRadiation } from '../tools/carillon-radiation.mjs';
import { readFileSync } from 'node:fs';
import { DEFAULTS, GROUPS, PRESETS } from '../carillon/src/carillon-params.js';

const CarillonEngine = await loadEngine(INSTRUMENT);
const { bellOf, bellModes, clapperOf, hertzTime, clapperSpeed, strikeNote, struckPartials, doubletSplit, airAbsorption } = await wasmModel();
const [KEY_LO, KEY_HI] = INSTRUMENT.compass.keys, [KEY_MIN, KEY_MAX] = INSTRUMENT.range; // C3–C7; F2–C8 with Full range
const cents = (a, b) => 1200 * Math.log2(a / b);

const FS = 48000;
let failures = 0;
function test(name, fn) {
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const ribOf = (profile, register) => BELL_TABLE.ribs.find((r) => r.profile === profile && r.register === register);

// Run the engine through events ([t, 'on', key, vel] | [t, 'off', key] | [t, 'sus', on] | [t, 'params', P]) in
// 128-sample blocks like the AudioWorklet, at a Quality (High unless given); tap(engine) after every block.
function run(params, events, sec, { fs = FS, tap, stereo = false, quality } = {}) {
  const e = new CarillonEngine(fs);
  if (quality) e.setQuality(quality);
  e.setParams(params);
  const n = Math.round(sec * fs), L = new Float64Array(n), R = new Float64Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = events.map(([t, ...r]) => [Math.round(t * fs), ...r]).sort((a, b) => a[0] - b[0]);
  let j = 0;
  for (let s = 0; s < n; s += bl) {
    while (j < ev.length && ev[j][0] <= s) {
      const [, type, a, b] = ev[j++];
      if (type === 'on') e.noteOn(a, b); else if (type === 'off') e.noteOff(a); else if (type === 'sus') e.setSustain(a); else if (type === 'params') e.setParams(a);
    }
    e.process(bL, bR, bl);
    for (let i = 0; i < bl && s + i < n; i++) { L[s + i] = bL[i]; R[s + i] = bR[i]; }
    tap?.(e, s);
  }
  return stereo ? [L, R, e] : Object.assign(L, { engine: e });
}
// |DTFT| of x[a, b) at f, Hann-windowed (amplitude of a sinusoid).
function tone(x, f, a, b, fs = FS) {
  const w = (2 * Math.PI * f) / fs; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return Math.hypot(re, im) / ((b - a) / 4);
}
// The strongest peak in [f0, f1]: a scan, then golden-section refinement.
function peak(x, f0, f1, a, b, step, fs = FS) {
  let best = f0, bv = -1;
  for (let f = f0; f <= f1; f += step) { const v = tone(x, f, a, b, fs); if (v > bv) { bv = v; best = f; } }
  let lo = best - step, hi = best + step;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let it = 0; it < 40; it++) { const m1 = hi - g * (hi - lo), m2 = lo + g * (hi - lo); if (tone(x, m1, a, b, fs) > tone(x, m2, a, b, fs)) hi = m2; else lo = m1; }
  return 0.5 * (lo + hi);
}
const peakAbs = (x) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return p; };
const rmsDb = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return 10 * Math.log10(s / (b - a) + 1e-30); };
// Level (dB) of the component at f, every `hop` samples (complex demodulation over W samples, Hann).
function envelope(x, f, a, b, W, hop) {
  const w = (2 * Math.PI * f) / FS, out = [];
  for (let s = a; s + W < b; s += hop) {
    let re = 0, im = 0;
    for (let i = s; i < s + W; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - s)) / W); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
    out.push(20 * Math.log10(Math.hypot(re, im) + 1e-30));
  }
  return out;
}
const modeOf = (b, P0, name) => bellModes(b, P0).find((m) => m.name === name);

console.log('the finite elements');
test('FEM: a thin ring bends in its plane at Rayleigh\'s ω ∝ m(m²−1)/√(m²+1) (to 2×10⁻⁴ at h/R = 0.01) and breathes at √(E/ρ)/R; a thick one (h/R = 0.1) falls 2–9 % below Rayleigh: the thin-shell trap', () => {
  const inPlane = (h, m) => { // the mode with the least axial motion
    const md = modesOf(meshWall(ringGeom(1, h, h), 2, 2), m, 0.3, 3);
    let best = null, bz = Infinity;
    for (const x of md) { let z = 0, a = 0; for (let p = 0; p < x.U.length; p += 3) { z += x.U[p + 2] ** 2; a += x.U[p] ** 2 + x.U[p + 1] ** 2 + x.U[p + 2] ** 2; } if (z / a < bz) { bz = z / a; best = x; } }
    return Math.sqrt(best.lambda) / TAU;
  };
  for (const m of [2, 3, 4, 5, 8]) assert.ok(Math.abs(inPlane(0.01, m) / ringRayleigh(m, 1, 0.01) - 1) < 2e-3 * (m / 8) ** 2 + 1e-4, `m = ${m}: ${(inPlane(0.01, m) / ringRayleigh(m, 1, 0.01)).toFixed(6)}`);
  const m0 = modesOf(meshWall(ringGeom(1, 0.01, 0.01), 2, 2), 0, 0.3, 2).map((x) => Math.sqrt(x.lambda) / TAU / ringBreathing(1));
  assert.ok(m0.some((r) => Math.abs(r - 1) < 1e-3), `m = 0: ${m0.map((r) => r.toFixed(4))}`);
  for (const m of [4, 5, 8]) { const d = 1 - inPlane(0.1, m) / ringRayleigh(m, 1, 0.1); assert.ok(d > 0.02 && d < 0.09, `thick ring, m = ${m}: ${(100 * d).toFixed(2)} % below`); }
});
test('FEM: a thin free cylinder (h/R = 0.003) has Rayleigh\'s two inextensional modes: the ring mode (plate modulus) and the rocking mode, ω₂²/ω₁² = (1 + 24(1−ν)R²/m²L²)/(1 + 12R²/m²(m²+1)L²), within 0.5 %', () => {
  const nu = 0.3, h = 0.003, L = 1, mesh = meshWall(ringGeom(1, h, L), 30, 1);
  for (const m of [2, 3, 4, 6]) {
    const md = modesOf(mesh, m, nu, 2), w1 = Math.sqrt(((h * h) / (12 * (1 - nu * nu))) * ((m * m * (m * m - 1) ** 2) / (m * m + 1))) / TAU;
    const r2 = Math.sqrt((1 + (24 * (1 - nu)) / (m * m * L * L)) / (1 + 12 / (m * m * (m * m + 1) * L * L)));
    const a = Math.sqrt(md[0].lambda) / TAU / w1, b = Math.sqrt(md[1].lambda / md[0].lambda) / r2;
    assert.ok(Math.abs(a - 1) < 5e-3 && Math.abs(b - 1) < 5e-3, `m = ${m}: ring ${a.toFixed(4)}, rocking ${b.toFixed(4)}`);
  }
});
test('the banded subspace eigensolver agrees with the dense generalised eigensolver (shared/linalg.js genEig) on a coarse bell', () => {
  const g = geomOf(ribOf('minor', 'middle').stations), mesh = meshWall(g, 8, 1);
  for (const m of [0, 3]) {
    const a = assemble(mesh, m, BRONZE.nu), n = a.n, W = a.bw + 1, K = new Float64Array(n * n), M = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = i; j <= Math.min(n - 1, i + a.bw); j++) { K[i * n + j] = K[j * n + i] = a.K[i * W + j - i]; M[i * n + j] = M[j * n + i] = a.M[i * W + j - i]; }
    const dense = genEig(K, M, n, 1).lambda, band = modesOf(mesh, m, BRONZE.nu, 4);
    // the free mesh's rigid motions (λ ≈ 0) are dropped by modesOf
    const el = Array.from(dense).filter((l) => l > 1e-8 * dense[n - 1]);
    band.forEach((x, i) => assert.ok(Math.abs(x.lambda / el[i] - 1) < 1e-9, `m = ${m}, mode ${i + 1}: ${x.lambda} vs ${el[i]}`));
  }
});
test('mesh convergence: every tuned rib\'s named partials lie within 2.5 ¢ of 64 × 3 elements on the table\'s 40 × 2, and the change shrinks with refinement (20 × 1 → 40 × 2 → 64 × 3)', () => {
  const rows = [];
  for (const rib of BELL_TABLE.ribs) {
    const ratios = (ns, nt) => { const nm = named(solveRib(rib.stations, { ns, nt, ms: [2, 3, 4, 5, 6], perM: 2 })), p = nm.find((x) => x.id === 'prime').f; return nm.map((x) => x.f / p); };
    const c = ratios(64, 3), off = (x) => Math.max(...x.map((v, i) => Math.abs(cents(v, c[i])))), d1 = off(ratios(20, 1)), d2 = off(ratios(40, 2));
    rows.push(`${rib.profile} ${rib.register} ${d1.toFixed(1)} → ${d2.toFixed(2)} ¢`);
    assert.ok(d2 < 2.5 && d2 < d1 / 2, rows.at(-1));
  }
  console.log(`         worst change against 64 × 3 (20 × 1 → 40 × 2): ${rows.join('; ')}`);
});
test('the native port\'s table (native/instruments/carillon/bell-table.h) is this one, converted number for number (node tools/carillon-native-table.mjs)', () => {
  assert.equal(readFileSync(headerFile, 'utf8'), nativeTable());
});
test('the generated table matches a fresh FEM run: every rib\'s named partials to 10⁻⁶, and sample modes of other families to 10⁻⁵', () => {
  for (const rib of BELL_TABLE.ribs) {
    const sol = solveRib(rib.stations, { ms: [0, 1, 2, 3, 4, 5, 6, 7], perM: 2 }), nm = named(sol), p = nm.find((x) => x.id === 'prime').f;
    for (const x of nm) assert.ok(Math.abs(x.f / p / rib.partials[x.id] - 1) < 1e-6, `${rib.profile} ${rib.register} ${x.id}: ${x.f / p} vs ${rib.partials[x.id]}`);
    for (const md of rib.modes.filter((q) => [0, 1, 7].includes(q.m) && q.k < 2)) {
      const f = Math.sqrt(sol.modes[md.m][md.k].lambda) / p;
      assert.ok(Math.abs(f / md.r - 1) < 1e-5, `${rib.profile} ${rib.register} (${md.m}, ${md.k}): ${f} vs ${md.r}`);
    }
  }
});
test('boundary elements: a sphere moving as Y_ℓm radiates with the efficiency 1/((ka)²|h_ℓ′(ka)|²), within 0.5 %, at frequencies where the plain integral equation has no single answer too, and as much power reaches the far field', () => {
  // |h_ℓ′(x)|², by upward recurrence on sin x/x and −cos x/x
  const hankel2 = (l, x) => { const d = [Math.sin, (y) => -Math.cos(y)].map((g, i) => { const f = [g(x) / x]; f.push(f[0] / x + (i ? -Math.sin(x) : -Math.cos(x)) / x); for (let n = 1; n <= l; n++) f.push(((2 * n + 1) / x) * f[n] - f[n - 1]); return l === 0 ? -f[1] : f[l - 1] - ((l + 1) / x) * f[l]; }); return d[0] ** 2 + d[1] ** 2; };
  const legendre = (l, m, x) => { let a = 1; for (let i = 1; i <= m; i++) a *= (2 * i - 1) * Math.sqrt(1 - x * x); if (l === m) return a; let b = x * (2 * m + 1) * a; for (let n = m + 2; n <= l; n++) [a, b] = [b, ((2 * n - 1) * x * b - (n + m - 1) * a) / (n - m)]; return b; };
  for (const [l, m, ka] of [[0, 0, 1], [2, 2, 1], [3, 2, 2], [2, 2, 5.763459], [4, 4, 6]]) { // j₂(5.763459) = 0
    const arc = Array.from({ length: 401 }, (_, i) => { const t = (Math.PI * i) / 400; return { r: Math.sin(t), z: Math.cos(t), v: legendre(l, m, Math.cos(t)) }; });
    const E = elements([arc], Math.PI / 60), s = radiate(E, m, ka, [[0.3, 0.2], [0.5, -0.3], [0.2, 0.6]]), th = m ? Math.PI : TAU;
    const I = E.reduce((a, e) => a + e.v ** 2 * th * e.r * e.L, 0), eff = (2 * s.W) / I, exact = 1 / (ka * ka * hankel2(l, ka));
    let far = 0; for (let i = 0; i < 40; i++) { const T = (Math.PI * (i + 0.5)) / 40, [a, b] = s.F(T); far += (0.5 * (a * a + b * b) * th * Math.sin(T) * Math.PI) / 40; }
    assert.ok(Math.abs(eff / exact - 1) < 5e-3 && Math.abs(far / s.W - 1) < 5e-3, `ℓ = ${l}, m = ${m}, ka = ${ka}: ${eff} vs ${exact}; far field ${far / s.W}`);
  }
});
test('the table\'s radiation is the boundary elements\' on its ribs (hum, prime, tierce and nominal of the middle minor-third rib, within 1 %), and hardly moves on twice as fine a mesh (3 %)', () => {
  const rib = ribOf('minor', 'middle'), sol = solveRib(rib.stations, { ms: [2, 3, 4], perM: 2 }), c = Math.sqrt(BRONZE.E / BRONZE.rho) / 343;
  for (const n of ['hum', 'prime', 'tierce', 'nominal']) {
    const md = rib.modes.find((q) => q.n === n), k = Math.sqrt(rib.lamPrime) * md.r * c, W = (q, o) => (2 * bellRadiation(sol, sol.modes[md.m][md.k], k * q, o).W) / md.I;
    const e = Math.exp([0.93, 0.965, 1, 1.035, 1.07].reduce((s, q) => s + Math.log(W(q)), 0) / 5);
    assert.ok(Math.abs(e / md.e - 1) < 1e-2, `${n}: ${e} vs ${md.e}`);
    assert.ok(Math.abs(W(1, { per: 14, least: 160 }) / W(1) - 1) < 3e-2, `${n}: ${W(1)} → ${W(1, { per: 14, least: 160 })}`);
  }
});

console.log('the bells');
test('tuned by the profile: minor-third bells at hum : prime : tierce : quint : nominal = 0.5 : 1 : 1.2 : 1.5 : 2 within 0.1 ¢ in every register; major-third bells with the tierce at 1.25 (within 0.5 ¢)', () => {
  for (const rib of BELL_TABLE.ribs) {
    const t = rib.profile === 'major' ? 1.25 : 1.2, tol = rib.profile === 'major' ? 0.5 : 0.1;
    for (const [id, ideal] of [['hum', 0.5], ['prime', 1], ['tierce', t], ['quint', 1.5], ['nominal', 2]]) {
      const c = cents(rib.partials[id] / rib.partials.nominal, ideal / 2);
      assert.ok(Math.abs(c) < tol, `${rib.profile} ${rib.register} ${id}: ${c.toFixed(3)} ¢ against the nominal`);
    }
  }
  const m = ribOf('minor', 'middle').partials;
  console.log(`         minor, middle: ${Object.entries(m).map(([k, v]) => `${k} ${v.toFixed(4)}`).join(', ')}`);
});
test('each named partial is the mode it should be: hum (2,0) and prime (2,1#) are the lowest two of m = 2, the prime with a nodal circle low on the bell; tierce (3,1) moves most at the lip and turns over up the waist, where it moves little (under 0.3 of the lip; 0.02 in the heavy minor-third treble rib), and quint (3,1#) turns over near the rim; nominal, superquint and octave nominal are the rim modes of m = 4, 5, 6, moving most at the lip', () => {
  for (const rib of BELL_TABLE.ribs) {
    const by = (n) => rib.modes.find((q) => q.n === n), tag = `${rib.profile} ${rib.register}`;
    const hum = by('hum'), prime = by('prime'), tierce = by('tierce'), quint = by('quint');
    assert.ok(hum.m === 2 && hum.k === 0 && hum.c.length === 0, `${tag}: hum (${hum.m}, ${hum.k}) circles ${hum.c}`);
    assert.ok(prime.m === 2 && prime.k === 1 && prime.c.length === 1 && prime.c[0] < 0.4, `${tag}: prime circles ${prime.c}`);
    // the quint's nodal circle is near the rim (in the lowest bells at the lip itself: the lip barely moves)
    const lip = (md) => Math.abs(md.v[md.v.length - 1]) / Math.max(...md.v.map(Math.abs));
    const up = Math.min(...tierce.v.map((x) => x / tierce.v.at(-1))); // the waist's motion against the lip's
    assert.ok(tierce.m === 3 && tierce.k === 0 && up < -0.02 && up > -0.3 && quint.m === 3 && quint.k === 1, `${tag}: tierce ${tierce.c}, quint ${quint.c}`);
    assert.ok(lip(quint) < 0.4 && (quint.c.length === 0 || quint.c[0] < 0.3) && lip(tierce) > 0.99, `${tag}: quint's lip ${lip(quint).toFixed(2)}, circles ${quint.c}`);
    assert.ok((tierce.c[0] ?? 1) > 0.25 && (tierce.c[0] ?? 1) > (quint.c[0] ?? 0) + 0.1, `${tag}: tierce's circle at ${tierce.c[0]}, quint's at ${quint.c[0]}`);
    for (const [n, m] of [['nominal', 4], ['superquint', 5], ['octnom', 6]]) {
      const md = by(n), v = md.v.map(Math.abs);
      // (the major-third bell's octave nominal also swells in the waist's bulge)
      assert.ok(md.m === m && v[v.length - 1] >= (n === 'octnom' && rib.profile === 'major' ? 0.75 : 0.99) * Math.max(...v), `${tag}: ${n} (m = ${md.m}) moves most at the lip`);
    }
  }
});
const REGS = [[KEY_MIN, 76], [77, 87], [88, KEY_MAX]]; // each register's keys: F2–E5, F5–D♯6, E6–C8
test('every bell is its rib scaled to its note (f·D constant within a register, past the compass too), with heavier ribs for the trebles', () => {
  for (const profile of ['minor', 'major']) {
    const R = REGS.map(([a, b]) => {
      const A = bellOf(a, profile), B = bellOf(b, profile);
      assert.ok(A.rib === B.rib && Math.abs((A.fNom * A.D) / (B.fNom * B.D) - 1) < 1e-12, `${profile} ${a}–${b}`);
      return A.rib.heavy;
    });
    assert.ok(R[0] < R[1] && R[1] < R[2], `${profile}: ${R}`);
  }
});
// Measured bells. Diameter (m) and strike note's key of Lehr's carillon bells (1986, Table III: twice
// R₀, every nominal tuned to its key). Hibbert's regression over 7165 bronze bells: 0.715 f d⁴ kg, f the
// nominal. Riverside Church's C bourdon, the largest of any carillon: 3.10 m, 19 t.
const LEHR = { 72: 0.770, 78: 0.564, 83: 0.450, 86: 0.400, 91: 0.334, 96: 0.280 };
test('the minor-third bells are as large and as heavy as real ones: within 12 % of the diameters of Lehr\'s carillon bells C5–C7, within 30 % of the weights Hibbert found from 7165 bells, and C3 is Riverside Church\'s bourdon', () => {
  for (const [key, D] of Object.entries(LEHR)) { const b = bellOf(+key, 'minor'); assert.ok(Math.abs(b.D / D - 1) < 0.12, `key ${key}: ${b.D.toFixed(3)} m, Lehr ${D}`); }
  for (let key = KEY_LO; key <= KEY_HI; key++) { const b = bellOf(key, 'minor'), w = 0.715 * b.fNom * b.D ** 4; assert.ok(Math.abs(b.mass / w - 1) < 0.3, `key ${key}: ${b.mass.toFixed(1)} kg, ${w.toFixed(1)} by the regression`); }
  const c3 = bellOf(48, 'minor');
  assert.ok(Math.abs(c3.D / 3.10 - 1) < 0.05 && Math.abs(c3.mass / 19000 - 1) < 0.1, `C3: ${c3.D.toFixed(2)} m, ${(c3.mass / 1000).toFixed(1)} t`);
  console.log(`         ${[41, 48, 60, 72, 84, 96, 108].map((k) => { const b = bellOf(k, 'minor'); return `${k}: ${b.D.toFixed(2)} m, ${b.mass > 1000 ? `${(b.mass / 1000).toFixed(1)} t` : `${b.mass.toFixed(1)} kg`}`; }).join('; ')}`);
});
test('they ring as long as real ones: the hum and tierce of C4–C6 within a factor 1.9 of the times to silence of about 420 bells of the diocese of Cologne (91 s (f/200)^−0.86, 30 s (f/200)^−0.63), the prime, which rings longer in those bells, within 2.5 (59 s (f/200)^−0.65); those bells scatter about it by 1.35–1.6. The nominal 3–9 % as long as the hum (Wernisch: 3–5 %)', () => {
  const rows = [];
  for (const key of [60, 67, 72, 79, 84]) {
    const b = bellOf(key, 'minor'), md = bellModes(b, P()), of = (n) => md.find((m) => m.name === n), T = (n) => 6.91 / of(n).sigma;
    for (const [n, A, q, by] of [['hum', 91, -0.86, 1.9], ['prime', 59, -0.65, 2.5], ['tierce', 30, -0.63, 1.9]]) { const t = A * (of(n).f / 200) ** q; assert.ok(Math.abs(Math.log(T(n) / t)) < Math.log(by), `key ${key} ${n}: ${T(n).toFixed(1)} s, measured ${t.toFixed(1)}`); }
    assert.ok(T('nominal') / T('hum') > 0.03 && T('nominal') / T('hum') < 0.09, `key ${key}: nominal ${T('nominal').toFixed(1)} s, hum ${T('hum').toFixed(1)}`);
    rows.push(`${key}: ${['hum', 'prime', 'tierce'].map((n) => T(n).toFixed(0)).join(', ')} s`);
  }
  console.log(`         ${rows.join('; ')}`);
});
test('the crown\'s clamp plays no note: a free bell has one rigid motion in m = 0 and two in m = 1, and no mode played in those families lies below the free bell\'s first elastic one (holding the crown can only raise it)', () => {
  for (const rib of BELL_TABLE.ribs) {
    const free = [0, 1].map((m) => Math.sqrt(modesOf(meshWall(geomOf(rib.stations), 40, 2), m, BRONZE.nu, 1)[0].lambda / rib.lamPrime));
    const md = bellModes(bellOf(rib.lo, rib.profile), P());
    for (const m of [0, 1]) { const low = Math.min(...md.filter((q) => q.m === m).map((q) => rib.modes[q.j].r)); assert.ok(low >= free[m], `${rib.profile} ${rib.register}, m = ${m}: ${low} × the prime, free ${free[m].toFixed(3)}`); }
    assert.ok(rib.modes.filter((q) => q.m === 1 && q.r < free[1]).length === 2 && rib.modes.filter((q) => q.m === 0 && q.r < free[0]).length === 1, `${rib.profile} ${rib.register}: the table holds the mounting's three`);
  }
});

console.log('doublets');
test('degenerate perturbation theory: the FEM\'s κ for a thin ring is (m²−1)/(m²+1) (to 10⁻³); a split Δf/f = εκ/2 ∝ ε; in the engine the nominal beats at that Δf (ε = 0.5 % and 1 %, within 3 %)', () => {
  for (const m of [2, 3, 4]) {
    const md = modesOf(meshWall(ringGeom(1, 0.01, 0.01), 2, 2), m, 0.3, 2).sort((x, y) => x.T.th / (x.T.rz + x.T.th) - y.T.th / (y.T.rz + y.T.th)).reverse()[0];
    // the in-plane mode carries u_θ = −u_r/m: the larger u_θ share of the two
    const kap = (md.T.rz - md.T.th) / (md.T.rz + md.T.th);
    assert.ok(Math.abs(kap - (m * m - 1) / (m * m + 1)) < 1e-3, `m = ${m}: κ = ${kap.toFixed(5)}`);
  }
  const key = 72, b = bellOf(key, 'minor');
  const beats = [];
  for (const eps of [0.5, 1]) {
    const p = P({ asym: eps, strikeAngle: 45 / 4 }), nom = modeOf(b, p, 'nominal'), [lo, hi] = doubletSplit(nom.kappa, eps / 100), df = nom.f * (hi - lo);
    const x = run(p, [[0, 'on', key, 0.7]], 4.2), env = envelope(x, nom.f, Math.round(0.1 * FS), x.length, 2400, 240);
    // the beat: the strongest periodicity of the envelope (after removing its decay)
    const n = env.length, xm = (n - 1) / 2, ym = env.reduce((s, v) => s + v) / n;
    let sxy = 0, sxx = 0; env.forEach((y, i) => { sxy += (i - xm) * (y - ym); sxx += (i - xm) ** 2; });
    const r = env.map((y, i) => y - ym - (sxy / sxx) * (i - xm)), fr = FS / 240;
    let best = 0, bf = 0;
    for (let fm = 0.5; fm < 12; fm += 0.002) { let re = 0, im = 0; r.forEach((v, i) => { re += v * Math.cos((2 * Math.PI * fm * i) / fr); im += v * Math.sin((2 * Math.PI * fm * i) / fr); }); const mm = Math.hypot(re, im); if (mm > best) { best = mm; bf = fm; } }
    assert.ok(Math.abs(bf / df - 1) < 0.03, `ε = ${eps} %: beats at ${bf.toFixed(3)} Hz, Δf = ${df.toFixed(3)} Hz`);
    beats.push(bf);
  }
  assert.ok(Math.abs(beats[1] / beats[0] - 2) < 0.06, `${beats[1] / beats[0]}`);
});
test('the strike angle shares the strike between a doublet\'s members as cos mα and sin mα: on an axis only the lower member rings; at α = π/4m both equally; at α = 5° the nominal\'s members are in the ratio tan 20°', () => {
  const key = 72, b = bellOf(key, 'minor'), eps = 1.5;
  const members = (alpha) => {
    const p = P({ asym: eps, strikeAngle: alpha, around: 0 }), nom = modeOf(b, p, 'nominal'), [lo, hi] = doubletSplit(nom.kappa, eps / 100);
    const x = run(p, [[0, 'on', key, 0.7]], 1.6), a = Math.round(0.3 * FS), e = x.length;
    return [tone(x, nom.f * lo, a, e), tone(x, nom.f * hi, a, e)];
  };
  const [c0, s0] = members(0), [c1, s1] = members(45 / 4), [c2, s2] = members(5);
  assert.ok(s0 < 0.02 * c0, `on the axis: ${(s0 / c0).toFixed(4)}`);
  assert.ok(Math.abs(s1 / c1 - 1) < 0.05, `between: ${(s1 / c1).toFixed(3)}`);
  // heard on the strike's own azimuth, each member is ∝ (its share)²: tan² 20°
  assert.ok(Math.abs(s2 / c2 / Math.tan((20 * Math.PI) / 180) ** 2 - 1) < 0.08, `α = 5°: ${(s2 / c2).toFixed(4)} vs tan² 20° = ${(Math.tan((20 * Math.PI) / 180) ** 2).toFixed(4)}`);
});

console.log('the strike note');
// Where the estimator gives the strike note on a whole struck bell, at the default touch. (Past these,
// see the test of the smallest bells and the README.)
const STRIKE = { minor: [48, 82], major: [48, 76] };  // C3–B♭5, C3–E5
test('virtual pitch: subharmonic summation on a struck bell\'s partials finds the strike note an octave below the nominal, within 10 ¢, on every minor-third bell C3–B♭5 and major-third bell C3–E5', () => {
  let worst = 0;
  for (const profile of ['minor', 'major']) for (let key = STRIKE[profile][0]; key <= STRIKE[profile][1]; key++) {
    const b = bellOf(key, profile), c = cents(strikeNote(struckPartials(b, P())).f, b.fNom / 2);
    worst = Math.max(worst, Math.abs(c));
    assert.ok(Math.abs(c) < 10, `${profile} key ${key}: ${c.toFixed(1)} ¢ from nominal/2`);
  }
  console.log(`         worst ${worst.toFixed(1)} ¢`);
});
test('the 2 : 3 : 4 group: from the nominal, superquint and octave nominal alone, equally loud (as Fletcher et al. measured them with worn clappers, within 4 dB), the estimator finds nominal/2, within 5 ¢, where none of them lies (minor C3–D♯6); struck by a round ball the upper two are too weak, and it names the nominal itself', () => {
  let worst = 0;
  for (let key = KEY_LO; key <= 87; key++) {
    const b = bellOf(key, 'minor'), md = bellModes(b, P()), parts = struckPartials(b, P()).filter((p, j) => ['nominal', 'superquint', 'octnom'].includes(md[j].name));
    const c = cents(strikeNote(parts.map(({ f }) => ({ f, a: 1 }))).f, b.fNom / 2);
    worst = Math.max(worst, Math.abs(c));
    assert.ok(Math.abs(c) < 5, `key ${key}: ${c.toFixed(1)} ¢ from nominal/2`);
    assert.ok(Math.abs(cents(strikeNote(parts).f, b.fNom)) < 5, `key ${key}, as struck: the nominal`);
  }
  console.log(`         worst ${worst.toFixed(1)} ¢`);
});
test('the strike note is not the prime: on historic bells whose prime lies 20–66 ¢ off (C3–C6), the estimate is within 10 ¢ of an octave below the nominal on two bells in three, and on nearly all the others the nominal itself', () => {
  let n = 0, below = 0, at = 0;
  for (let key = KEY_LO; key <= 84; key++) {
    const p = P({ historic: 1 }), b = bellOf(key, 'minor', 1), off = Math.abs(cents(modeOf(b, p, 'prime').f, b.fNom / 2));
    if (off < 20 || off > 66) continue;
    const c = cents(strikeNote(struckPartials(b, p)).f, b.fNom);
    n++; if (Math.abs(c + 1200) < 10) below++; else if (Math.abs(c) < 10) at++;
  }
  console.log(`         ${n} such bells: ${below} named an octave below the nominal, ${at} at it`);
  assert.ok(n >= 15 && below / n > 0.6 && below + at >= n - 1, `${below} + ${at} of ${n}`);
});
test('in the smallest bells the hum takes over: from B5 (minor) and F5 (major) up the estimate is the hum, an octave below the strike note', () => {
  for (const profile of ['minor', 'major']) for (let key = STRIKE[profile][1] + 1; key <= KEY_HI; key++) {
    const b = bellOf(key, profile), s = strikeNote(struckPartials(b, P())).f, hum = modeOf(b, P(), 'hum').f;
    assert.ok(Math.abs(cents(s, hum)) < 15, `${profile} key ${key}: ${s.toFixed(1)} Hz, hum ${hum.toFixed(1)} Hz`);
  }
});

console.log('the engine');
test('tuning: every bell C3–C7 sounds its nominal within 1 ¢ of an octave above its key (ε = 0) at 48 kHz, and a sample at 44.1 kHz', () => {
  let worst = 0;
  for (const fs of [48000, 44100]) for (let key = KEY_LO; key <= KEY_HI; key += fs === 48000 ? 1 : 7) {
    const x = run(P({ asym: 0 }), [[0, 'on', key, 0.7]], 0.9, { fs }), f = 2 * keyFreq(key), a = Math.round(0.15 * fs), b = x.length;
    const fm = peak(x, f * 0.995, f * 1.005, a, b, f * 0.0005, fs), c = cents(fm, f);
    worst = Math.max(worst, Math.abs(c));
    assert.ok(Math.abs(c) < 1, `key ${key} at ${fs}: ${c.toFixed(2)} ¢`);
    assert.ok(tone(x, f, a, b, fs) > 20 * tone(x, f * 1.012, a, b, fs), `key ${key}: the nominal stands out`);
  }
  console.log(`         worst ${worst.toFixed(3)} ¢`);
});
test('past the compass: F2–B2 and C♯7–C8 sound their nominals within 1 ¢ at 44.1 and 48 kHz, bounded, no NaN', () => {
  for (const fs of [48000, 44100]) for (const key of [KEY_MIN, 44, 47, 97, 100, 104, KEY_MAX]) {
    const [L, R] = run(P({ asym: 0 }), [[0, 'on', key, 0.7]], key < KEY_LO ? 2.5 : 0.9, { fs, stereo: true }), x = L.map((v, i) => v + R[i]); // (longer in the bass, to resolve 1.2 %)
    assert.ok(x.every(Number.isFinite), `key ${key} at ${fs}: NaN`);
    const pk = Math.max(peakAbs(L), peakAbs(R));
    assert.ok(pk > 0.03 && pk < 0.5, `key ${key} at ${fs}: peak ${pk.toFixed(3)}`);
    const f = 2 * keyFreq(key), a = Math.round(0.15 * fs), b = x.length, fm = peak(x, f * 0.995, f * 1.005, a, b, f * 0.0005, fs);
    assert.ok(Math.abs(cents(fm, f)) < 1, `key ${key} at ${fs}: ${cents(fm, f).toFixed(2)} ¢`);
    assert.ok(tone(x, f, a, b, fs) > 20 * tone(x, f * 1.012, a, b, fs), `key ${key}: the nominal stands out`);
  }
});
test('the keyboard\'s tuning: at A = 415 Hz in ¼-comma meantone (root C) the bells of C4, E4 and A4 sound their nominals within 1 ¢ of 2 × 440·2^((m−69)/12)·415/440, C4 +10.26 ¢ and E4 −3.42 ¢ from equal temperament, A4 on the standard; each bell cast for its pitch (D ∝ 1/f)', () => {
  const T = { pitch: 415, temperament: 'meantone', tuningRoot: 0 };
  for (const [key, off] of [[60, 10.26], [64, -3.42], [69, 0]]) {
    const x = run(P({ asym: 0, ...T }), [[0, 'on', key, 0.7]], 0.9), f = 2 * keyFreq(key) * (415 / 440) * 2 ** (off / 1200), a = Math.round(0.15 * FS);
    const fm = peak(x, f * 0.995, f * 1.005, a, x.length, f * 0.0005, FS);
    assert.ok(Math.abs(cents(fm, f)) < 1, `key ${key}: ${cents(fm, f).toFixed(2)} ¢ from its target`);
    const r = f / (2 * keyFreq(key)), b = bellOf(key, 'minor', 0, r), b0 = bellOf(key, 'minor');
    assert.ok(Math.abs(b.D * r / b0.D - 1) < 1e-12 && b.rib === b0.rib, `key ${key}: the same rib, cast larger`);
  }
});
test('the engine plays the model: hum, prime, tierce, quint and superquint where the model puts them (within 1 ¢), the nominal and hum decaying at the model\'s rates (within 5 %); in every register the hum rings longest, then the prime, and every partial above dies sooner', () => {
  const rows = [];
  for (const key of [48, 60, 72, 84, 96]) {
    const b = bellOf(key, 'minor'), t = (n) => 6.91 / modeOf(b, P(), n).sigma;
    rows.push(`C${key / 12 - 1}: hum ${t('hum').toFixed(0)} s, prime ${t('prime').toFixed(1)}, tierce ${t('tierce').toFixed(1)}, nominal ${t('nominal').toFixed(1)}, octave nominal ${t('octnom').toFixed(1)}`);
    assert.ok(t('hum') > 1.9 * t('prime') && ['tierce', 'quint', 'nominal', 'deciem', 'superquint', 'octnom'].every((n) => t(n) < t('prime')), `key ${key}: ${rows.at(-1)}`);
  }
  console.log(`         T₆₀ ${rows.join('; ')}`);

  const key = 60, b = bellOf(key, 'minor'), p = P({ asym: 0 }), md = bellModes(b, p), x = run(p, [[0, 'on', key, 0.8]], 3.2);
  for (const n of ['hum', 'prime', 'tierce', 'quint', 'superquint']) {
    const f = md.find((m) => m.name === n).f, fm = peak(x, f * 0.997, f * 1.003, Math.round(0.2 * FS), x.length, f * 3e-4);
    assert.ok(Math.abs(cents(fm, f)) < 1, `${n}: ${fm.toFixed(3)} vs ${f.toFixed(3)} Hz`);
  }
  for (const n of ['nominal', 'hum']) {
    const m = md.find((q) => q.name === n), W = 9600;
    const a1 = tone(x, m.f, Math.round(0.4 * FS), Math.round(0.4 * FS) + W), a2 = tone(x, m.f, Math.round(2.6 * FS), Math.round(2.6 * FS) + W);
    const sig = Math.log(a1 / a2) / 2.2;
    assert.ok(Math.abs(sig / m.sigma - 1) < 0.05, `${n}: σ ${sig.toFixed(4)} vs model ${m.sigma.toFixed(4)} s⁻¹`);
  }
});
test('the clapper: on C4 (1.5 m) it stays on the bell 1.5–3.5 ms, as Fletcher et al. timed on a bell of 1.2 m; half as long on C5; longer for a heavier clapper (∝ m^0.4 within 5 % for light ones; a heavy one lingers past Hertz\'s time, as they found); never much shorter than Hertz\'s rigid-wall time', () => {
  const contact = (key, o = {}) => { const x = run(P(o), [[0, 'on', key, 0.7]], 0.05); return x.engine.voices[0].cl; };
  const c4 = contact(60), c5 = contact(72), [m1, m2, m12] = [1, 2, 12].map((clapMass) => contact(60, { clapMass }).ms);
  assert.ok(c4.ms > 1.5 && c4.ms < 3.5, `C4: ${c4.ms.toFixed(3)} ms`);
  assert.ok(c5.ms / c4.ms > 0.35 && c5.ms / c4.ms < 0.65, `C5/C4: ${(c5.ms / c4.ms).toFixed(3)}`);
  assert.ok(Math.abs(m2 / m1 / 2 ** 0.4 - 1) < 0.05, `1 → 2 %: ×${(m2 / m1).toFixed(3)} (Hertz ×${(2 ** 0.4).toFixed(3)})`);
  assert.ok(m12 / c4.ms > 1.2 * 2 ** 0.4, `6 → 12 %: ×${(m12 / c4.ms).toFixed(3)}`);
  for (const key of [48, 60, 72, 84, 96]) {
    const b = bellOf(key, 'minor'), c = clapperOf(b, P()), cl = contact(key), th = hertzTime(c.m, c.K, clapperSpeed(b, P(), 0.7));
    assert.ok(cl.ms > 0.85 * th, `key ${key}: ${cl.ms.toFixed(3)} ms vs rigid ${(1000 * th).toFixed(3)} ms`);
  }
  console.log(`         contact C4 ${c4.ms.toFixed(2)} ms (force pulse ${c4.fwhm.toFixed(2)} ms at half height), C5 ${c5.ms.toFixed(2)} ms`);
});
// Fletcher, McGee & Tarnopolsky (2002), Table I: three bells of the National Carillon, Canberra, and their
// iron clappers: the bell's diameter (m), the ball's (m), and the contact (ms) with a worn flat on the
// ball and after it was filed round. Figure 1(b): the 43 cm bell's partials 40 ms after the strike with
// the round ball, in dB against the nominal.
const FLETCHER = [[1.20, 0.200, 1.5, 3.5], [0.43, 0.095, 0.6, 1.2], [0.20, 0.056, 0.6, 0.8]];
const VOICED = { hum: -12, prime: -16, tierce: -1, superquint: -7, octnom: -28 };
const nearest = (D) => { let key = KEY_LO; for (let k = KEY_LO; k <= KEY_MAX; k++) if (Math.abs(bellOf(k, 'minor').D - D) < Math.abs(bellOf(key, 'minor').D - D)) key = k; return key; };
test('the clappers are as large as real ones: within 30 % of the balls Fletcher, McGee & Tarnopolsky measured on bells of 1.20, 0.43 and 0.20 m, and 35 % of the 5 kg on the 59 kg one; they stay on no longer than those did filed round (3.5, 1.2 and 0.8 ms)', () => {
  const rows = [];
  for (const [D, ball, worn, round] of FLETCHER) {
    const key = nearest(D), b = bellOf(key, 'minor'), c = clapperOf(b, P()), cl = run(P(), [[0, 'on', key, 0.7]], 0.05).engine.voices[0].cl;
    rows.push(`${(100 * b.D).toFixed(0)} cm: ball ${(2000 * c.R).toFixed(0)} mm, ${c.m.toFixed(1)} kg, ${cl.ms.toFixed(2)} ms at ${cl.v.toFixed(2)} m/s (measured ${worn}–${round})`);
    assert.ok(Math.abs((2 * c.R * D) / b.D / ball - 1) < 0.3, rows.at(-1));
    assert.ok(cl.ms > worn / 3 && cl.ms < round, rows.at(-1));
    if (D === 0.43) assert.ok(Math.abs(c.m / b.mass / (5 / 59) - 1) < 0.35, rows.at(-1));
  }
  console.log(`         ${rows.join('; ')}`);
});
test('a bell sounds as bright as a real one: the 43 cm bell\'s hum, prime, tierce, superquint and octave nominal, against its nominal, 40 ms after the strike, within 7 dB rms of Fletcher et al.\'s recording with the clapper filed round, and its octave nominal well below the superquint', () => {
  const key = nearest(0.43), p = P({ asym: 0, distance: 10 }), b = bellOf(key, 'minor'), x = run(p, [[0, 'on', key, 0.7]], 0.4), a0 = Math.round(0.04 * FS);
  const at = (n) => 20 * Math.log10(tone(x, modeOf(b, p, n).f, a0, a0 + 9600)), nom = at('nominal'), dB = Object.fromEntries(Object.keys(VOICED).map((n) => [n, at(n) - nom]));
  const off = Object.entries(VOICED).map(([n, v]) => dB[n] - v), rms = Math.hypot(...off) / Math.sqrt(off.length);
  console.log(`         ${Object.entries(VOICED).map(([n, v]) => `${n} ${dB[n].toFixed(0)} (${v})`).join(', ')} dB; rms ${rms.toFixed(1)}`);
  assert.ok(rms < 7 && dB.superquint - dB.octnom > 5, `rms ${rms.toFixed(1)} dB`);
});
test('a soft clapper face stays on longer and the bell sounds darker; striking up on the waist raises the prime against the nominal', () => {
  const key = 72, b = bellOf(key, 'minor');
  const bright = (x) => { let hi = 0, lo = 0; const nm = modeOf(b, P(), 'nominal').f; for (const m of bellModes(b, P())) { const a = tone(x, m.f, 240, 240 + 9600); if (m.f > 2.2 * nm) hi += a * a; else lo += a * a; } return hi / lo; };
  const iron = run(P(), [[0, 'on', key, 0.8]], 0.3), soft = run(P({ hardness: 3 }), [[0, 'on', key, 0.8]], 0.3);
  assert.ok(soft.engine.voices[0].cl.ms > 2 * iron.engine.voices[0].cl.ms, `contact ${iron.engine.voices[0].cl.ms.toFixed(3)} → ${soft.engine.voices[0].cl.ms.toFixed(3)} ms`);
  assert.ok(bright(soft) < 0.3 * bright(iron), `upper partials: ${bright(iron).toExponential(2)} → ${bright(soft).toExponential(2)}`);
  const pn = (h) => { const x = run(P({ strikeHeight: h }), [[0, 'on', key, 0.8]], 0.6), a = Math.round(0.1 * FS), e = x.length; return tone(x, modeOf(b, P(), 'prime').f, a, e) / tone(x, modeOf(b, P(), 'nominal').f, a, e); };
  assert.ok(pn(0.33) > 3 * pn(0.115), `prime/nominal: ${pn(0.115).toFixed(3)} at the soundbow, ${pn(0.33).toFixed(3)} on the waist`);
});
test('air: absorption follows ISO 9613-1 (20 °C, 70 %: 5.0, 9.0, 22.9, 76.6 dB/km at 1, 2, 4, 8 kHz, within 5 %); heard from 300 m the bells are darker', () => {
  for (const [f, ref] of [[1000, 5.0], [2000, 9.0], [4000, 22.9], [8000, 76.6]]) { const a = 1000 * airAbsorption(f, 20, 70); assert.ok(Math.abs(a / ref - 1) < 0.05, `${f} Hz: ${a.toFixed(2)} dB/km`); }
  const key = 72, b = bellOf(key, 'minor'), ratio = (x) => tone(x, modeOf(b, P(), 'octnom').f, 480, 480 + 9600) / tone(x, modeOf(b, P(), 'hum').f, 480, 480 + 9600);
  const near = run(P({ distance: 10 }), [[0, 'on', key, 0.8]], 0.3), far = run(P({ distance: 300 }), [[0, 'on', key, 0.8]], 0.3);
  assert.ok(ratio(far) < 0.85 * ratio(near), `octave nominal against hum: ${ratio(near).toFixed(3)} near, ${ratio(far).toFixed(3)} far`);
});
test('how the wall\'s thickness moves each partial: the five regions\' sensitivities add up to what thickening the whole wall does, never more than bending\'s f ∝ t; for the hum, prime, tierce, quint and nominal to within 0.25 of what Lehr measured on three bells cast 1, 1.5 and 1.97 times as thick (0.71, 0.48, 0.69, 0.85, 0.75: 1986, Table IV)', () => {
  const lehr = { hum: 0.71, prime: 0.48, tierce: 0.69, quint: 0.85, nominal: 0.75 };
  for (const rib of BELL_TABLE.ribs) {
    const perM = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((m) => [m, Math.min(3, rib.modes.filter((q) => q.m === m).length)])), ms = Object.keys(perM).map(Number);
    const base = solveRib(rib.stations, { ms, perM }), thick = solveRib(rib.stations.map(([r, z, t]) => [r, z, t * 1.01]), { ms, perM, clampRows: base.clampRows });
    for (const md of rib.modes) {
      const sum = md.s.reduce((a, x) => a + x, 0), tag = `${rib.profile} ${rib.register} (${md.m}, ${md.k})`;
      assert.ok(sum < 1.02, `${tag}: Σ s = ${sum.toFixed(2)}`);
      if (md.k < (perM[md.m] ?? 0)) { const all = (0.5 * Math.log(thick.modes[md.m][md.k].lambda / base.modes[md.m][md.k].lambda)) / Math.log(1.01); assert.ok(Math.abs(sum - all) < 0.03, `${tag}: Σ s = ${sum.toFixed(3)}, the whole wall ${all.toFixed(3)}`); }
      if (rib.profile === 'minor' && lehr[md.n]) assert.ok(Math.abs(sum - lehr[md.n]) < 0.25, `${tag} ${md.n}: Σ s = ${sum.toFixed(2)}, Lehr ${lehr[md.n]}`);
    }
  }
});
test('historic bells: seeded (the same bell twice), their partials tens of cents from the ideal against the nominal, the nominal still on its note', () => {
  assert.deepEqual(bellOf(64, 'minor', 1).hist.lnf, bellOf(64, 'minor', 1).hist.lnf);
  let s2 = 0, n = 0;
  for (let key = 60; key <= 83; key++) {
    const b = bellOf(key, 'minor', 1), j = (id) => b.rib.modes.findIndex((m) => m.n === id), nom = b.f[j('nominal')];
    assert.ok(Math.abs(cents(nom, 2 * keyFreq(key))) < 1e-6);
    for (const id of ['hum', 'prime', 'tierce', 'quint']) { const c = cents(b.f[j(id)] / nom, IDEAL[id] / 2); s2 += c * c; n++; }
  }
  const rms = Math.sqrt(s2 / n);
  console.log(`         rms ${rms.toFixed(0)} ¢ (hum, prime, tierce, quint against the nominal)`);
  assert.ok(rms > 15 && rms < 150, `${rms}`);
});
test('no dampers: key-up and the pedal change nothing; re-striking a ringing bell reuses its voice and strikes it as it moves', () => {
  const a = run(P(), [[0, 'on', 67, 0.7]], 1.2), b = run(P(), [[0, 'on', 67, 0.7], [0.3, 'off', 67], [0.5, 'sus', true], [0.8, 'sus', false]], 1.2);
  for (let i = 0; i < a.length; i++) assert.equal(a[i], b[i]);
  const re = run(P(), [[0, 'on', 67, 0.6], [0.4, 'on', 67, 0.6], [0.8, 'on', 67, 0.6]], 1.2);
  assert.equal(re.engine.voiceCount(), 1);
  // a strike lands on a moving wall: the second contact differs from the first
  const one = run(P(), [[0, 'on', 67, 0.6]], 0.42).engine.voices[0].cl, two = run(P(), [[0, 'on', 67, 0.6], [0.4, 'on', 67, 0.6]], 0.42).engine.voices[0].cl;
  assert.ok(Math.abs(two.Fmax / one.Fmax - 1) > 1e-3, `peak force ${one.Fmax.toFixed(0)} vs ${two.Fmax.toFixed(0)} N`);
  // a different bell (profile) hanging there: the old one fades
  const e = run(P(), [[0, 'on', 60, 0.6], [0.3, 'params', P({ profile: 'major' })], [0.3, 'on', 60, 0.6]], 0.31).engine;
  assert.equal(e.voices.length, 2); assert.ok(e.voices[0].fading && !e.voices[1].fading);
});
test('voice stealing fades the quietest older bell, never one just struck; no clicks', () => {
  const ev = [];
  for (let i = 0; i <= KEY_HI - KEY_LO; i++) ev.push([0.04 * i, 'on', KEY_LO + i, 0.5]);
  const x = run(P(), ev, 2.4), e = x.engine;
  assert.ok(e.voices.filter((v) => !v.fading).length <= 36, `${e.voices.length} voices`);
  assert.ok(e.byKey.has(KEY_HI) && !e.byKey.get(KEY_HI).fading, 'the newest bell sounds');
  let worst = 0;
  for (let i = 2; i < x.length; i++) worst = Math.max(worst, Math.abs(x[i] - 2 * x[i - 1] + x[i - 2]));
  assert.ok(worst < 0.6 * peakAbs(x), `second difference ${worst.toExponential(2)} vs peak ${peakAbs(x).toFixed(3)}`);
});
test('level: a forte note peaks at 0.1–0.5 across the compass at 44.1 and 48 kHz; a forte 4-note chord and a 6-note chord stay under 1; every preset within 10 dB of the default', () => {
  const stereoPeak = (p, ev, sec, o) => { const [L, R] = run(p, ev, sec, { ...o, stereo: true }); return Math.max(peakAbs(L), peakAbs(R)); };
  const pk = [];
  for (const fs of [44100, 48000]) for (let k = KEY_LO; k <= KEY_HI; k += 4) {
    const v = stereoPeak(P(), [[0, 'on', k, 1]], 0.3, { fs });
    pk.push(v);
    assert.ok(v > 0.1 && v < 0.5, `key ${k} at ${fs}: ${v.toFixed(3)}`);
  }
  console.log(`         forte peaks ${Math.min(...pk).toFixed(2)}–${Math.max(...pk).toFixed(2)}`);
  const c4 = stereoPeak(P(), [48, 55, 60, 64].map((k) => [0, 'on', k, 1]), 1), c6 = stereoPeak(P(), [60, 64, 67, 72, 76, 79].map((k) => [0, 'on', k, 0.8]), 1);
  assert.ok(c4 < 1 && c6 < 1, `chords ${c4.toFixed(3)}, ${c6.toFixed(3)}`);
  const phrase = (p) => { const x = run(p, [60, 64, 67, 72, 76].map((k, i) => [0.15 * i, 'on', k, 0.7]), 1.5); return rmsDb(x, 0, x.length); };
  const ref = phrase(P());
  for (const pr of PRESETS) { const d = phrase(P(pr.p)) - ref; assert.ok(Math.abs(d) < 10 || pr.p.distance, `${pr.name}: ${d.toFixed(1)} dB`); }
});
// The loudest corner is physical: a heavy, hard clapper at full speed into a bass bell heard from 10 m.
test('stability: seeded random combinations of parameter extremes at 44.1 and 48 kHz, knobs moved mid-note: no NaN, bounded', () => {
  const sliders = GROUPS.flatMap((g) => g.params).filter((p) => !p.type);
  let seed = 4242;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let trial = 0; trial < 12; trial++) {
    const fs = trial % 2 ? 44100 : 48000, p = P();
    for (const q of sliders) if (!['volume', 'room', 'venue'].includes(q.id)) { const r = rnd(); p[q.id] = r < 0.4 ? q.min : r < 0.8 ? q.max : q.def; }
    p.profile = trial % 3 ? 'minor' : 'major';
    const q = { ...p, asym: 3 - p.asym, distance: p.distance > 100 ? 10 : 600, around: 90 - p.around, eta: p.eta > 1e-3 ? 5e-5 : 2e-3 };
    const x = run(p, [[0, 'on', KEY_LO, 1], [0, 'on', 70, 1], [0, 'on', KEY_HI, 1], [0.2, 'params', q], [0.25, 'on', 70, 1], [0.3, 'on', KEY_LO, 0.05]], 0.6, { fs });
    for (const v of x) assert.ok(Number.isFinite(v), `trial ${trial}: NaN`);
    assert.ok(peakAbs(x) < 8, `trial ${trial}: peak ${peakAbs(x).toFixed(2)}`);
  }
});
test('knobs glide: distance, listener angle, asymmetry and bronze loss moved mid-note do not click', () => {
  for (const [id, to] of [['distance', 600], ['around', 90], ['asym', 3], ['eta', 2e-3]]) {
    const p = P(), x = run(p, [[0, 'on', 65, 0.7], [0.4, 'params', { ...p, [id]: to }]], 0.7);
    let before = 0, after = 0;
    for (let i = Math.round(0.25 * FS); i < x.length; i++) { const d = Math.abs(x[i] - 2 * x[i - 1] + x[i - 2]); if (i < 0.4 * FS) before = Math.max(before, d); else after = Math.max(after, d); }
    assert.ok(after < 1.5 * before + 1e-6, `${id}: second difference ${after.toExponential(2)} after, ${before.toExponential(2)} before`);
  }
});
test('Quality: Medium and Low ring at most 24 and 12 bells at once, leave out the modes above 16 and 12 kHz and prune the rest sooner (−70, −60 dB); a bell keeps its pitch and level', () => {
  const ev = [];
  for (let i = 0; i <= KEY_HI - KEY_LO; i++) ev.push([0.04 * i, 'on', KEY_LO + i, 0.5]);
  const work = {};
  for (const quality of ['high', 'medium', 'low']) {
    let live = 0, modes = 0;
    const x = run(P(), ev, 3, { quality, tap: (e, s) => { if (s % 1280) return; const vs = e.voices; live = Math.max(live, vs.filter((v) => !v.fading).length); for (const v of vs) modes += v.playing; } });
    assert.ok(x.every(Number.isFinite) && peakAbs(x) < 1, `${quality}: NaN or peak ${peakAbs(x).toFixed(3)}`);
    assert.ok(live <= { high: 36, medium: 24, low: 12 }[quality], `${quality}: ${live} bells`);
    work[quality] = modes;
  }
  console.log(`         modes × time at Medium ${((100 * work.medium) / work.high).toFixed(0)} %, Low ${((100 * work.low) / work.high).toFixed(0)} % of High's`);
  assert.ok(work.medium < 0.65 * work.high && work.low < 0.35 * work.high, JSON.stringify(work));
  for (const key of [KEY_LO, 72, KEY_HI]) {
    const f = 2 * keyFreq(key), at = (quality) => run(P(), [[0, 'on', key, 0.7]], 0.9, { quality }), hi = at('high'), a = Math.round(0.15 * FS);
    for (const quality of ['medium', 'low']) {
      const x = at(quality), d = rmsDb(x, 0, x.length) - rmsDb(hi, 0, hi.length), c = cents(peak(x, f * 0.995, f * 1.005, a, x.length, f * 0.0005), peak(hi, f * 0.995, f * 1.005, a, hi.length, f * 0.0005));
      assert.ok(Math.abs(d) < 1.5 && Math.abs(c) < 0.1, `key ${key} at ${quality}: ${d.toFixed(2)} dB, ${c.toFixed(3)} ¢`);
    }
  }
});
test('CPU: 24 bells ringing (a passage struck over 3 s) at 48 kHz in under 30 % of one core', () => {
  const e = new CarillonEngine(FS); e.setParams(P());
  const bL = new Float32Array(128), bR = new Float32Array(128), keys = [];
  for (let i = 0; i < 24; i++) keys.push(KEY_LO + ((i * 2) % 49));
  for (let i = 0; i < 50; i++) e.process(bL, bR, 128); // warm up
  const n = Math.round((4 * FS) / 128), t0 = performance.now();
  let k = 0;
  for (let i = 0; i < n; i++) { if (k < 24 && i % Math.round((0.125 * FS) / 128) === 0) e.noteOn(keys[k++], 0.7); e.process(bL, bR, 128); }
  const load = (performance.now() - t0) / 1000 / 4;
  console.log(`         ${(100 * load).toFixed(1)} % of real time for ${e.voiceCount()} bells`);
  assert.equal(e.voiceCount(), 24);
  assert.ok(load < 0.3, `${(100 * load).toFixed(1)} %`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
