// Design the Carillon's bells as a founder does: start from a rib (the bell's cross-section), solve
// its modes by axisymmetric finite elements, and adjust the rib's thickness, radius and height at
// its ten stations until hum, prime, tierce, quint and nominal sit at 0.5 : 1 : 1.2 : 1.5 : 2 (minor
// third) or 0.5 : 1 : 1.25 : 1.5 : 2 (major third), moving the rib no further than it must. Each of
// three registers has its own rib, heavier towards the treble. Then tabulate every mode below
// 8–12 × the prime, with how well it radiates (boundary elements: tools/carillon-radiation.mjs), and
// write carillon/src/bell-table.js, and its C++ for the native port
// (native/instruments/carillon/bell-table.h, by tools/carillon-native-table.mjs).
// Usage: FRESH=1 node tools/carillon-profile.mjs [minor|major …]     (about 13 minutes for both from the
// start ribs, as the table was made; without FRESH, from the last table's)

import { writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import {
  MINOR_START, MAJOR_START, tuneRib, ribStations, ribModes, solveRib, named, cents, foldMargin, geomOf,
  STRIKE_GRID, MESH, CLAMP_R, BRONZE,
} from '../carillon/src/bell-profile.js';
import { bellRadiation } from './carillon-radiation.mjs';

// The registers' ribs, heavier towards the treble; each keeps its modes up to rMax × the prime
// (bass C3: 1.6 kHz, E5: 7.9 kHz; middle D♯6: 12.4 kHz; treble E6: 10.5 kHz, C7: 16.7 kHz). The bass and
// treble ribs also hang the bells past the C3–C7 compass, F2–B2 and C♯7–C8 (the engine leaves out
// what lies above 0.45 × the sample rate).
//
// How heavy: so that the bells come out as large as real ones. A bell's diameter × its nominal is
// about 800 m/s from the bourdon up to E5 (the median of 503 bells of the diocese of Cologne is
// 790, nine tenths of them 750–920; Riverside Church's C bourdon 810), and then grows: 834–951 at
// F♯5–D♯6 and 975–1172 at E6–C7 on Lehr's carillon bells (1986, Table III).
export const REGISTERS = [
  { id: 'bass', lo: 41, hi: 76, heavy: { minor: 0.8, major: 0.5 }, rMax: 12 },
  { id: 'middle', lo: 77, hi: 87, heavy: { minor: 1.05, major: 0.72 }, rMax: 10 },
  { id: 'treble', lo: 88, hi: 108, heavy: { minor: 1.25, major: 1 }, rMax: 8 },
];
// Soft targets, then the five exact. Where the partials above the nominal lie follows from the shape, and
// no founder tunes them; the bass and middle minor-third ribs aim gently (weight ½ against the five
// tuned partials' 10) at where 500 bells of the diocese of Cologne have them: the superquint at 3/2 of
// the nominal, the octave nominal 44 ¢ above twice it, the deciem 33 ¢ above 5/4. The treble rib comes
// near them unasked. The major-third bell aims its superquint, octave nominal and deciem (4,1#) at
// 3, 4 and 2.5 × the prime (weights 3 and 2).
const COLOGNE = { superquint: 1.5, octnom: 2 * 2 ** (44 / 1200), deciem: 1.25 * 2 ** (33 / 1200) };
export const PROFILES = {
  minor: { start: MINOR_START, tierce: 1.2, aim: COLOGNE, deciemW: { bass: 0.5, middle: 0.5, treble: 0 }, upperW: { bass: 0.5, middle: 0.5, treble: 0 } },
  major: { start: MAJOR_START, tierce: 1.25, aim: {}, deciemW: { bass: 2, middle: 2, treble: 2 }, upperW: { bass: 3, middle: 3, treble: 3 } },
};
const SENS_GROUPS = [[0, 1, 2], [3, 4], [5, 6], [7], [8, 9]]; // crown, shoulder, waist, lower waist, soundbow & lip
const SENS_STEP = 0.01;     // log-thickness step for the historic-bell sensitivities
const C_BRONZE = Math.sqrt(BRONZE.E / BRONZE.rho), C_AIR = 343; // m/s
// The air inside the bell resonates sharply, at pitches that shift with the weather and with every
// bell's own shape: each mode's radiation is the (geometric) mean over ±7 % of its frequency.
const SPREAD = [0.93, 0.965, 1, 1.035, 1.07];

const only = process.argv.slice(2);
let prev = null;
const tablePath = new URL('../carillon/src/bell-table.js', import.meta.url);
if (existsSync(tablePath) && !process.env.FRESH) prev = (await import(tablePath)).BELL_TABLE; // FRESH=1: tune from the start ribs

const round = (x, d = 5) => (x === 0 ? 0 : +x.toPrecision(d));
const ribs = [];
const t0 = performance.now();
for (const [pid, P] of Object.entries(PROFILES)) {
  for (const [ri, reg] of REGISTERS.entries()) {
    const old = prev?.ribs.find((r) => r.profile === pid && r.register === reg.id);
    if (only.length && !only.includes(pid) && old) { ribs.push(old); continue; }
    const t1 = performance.now(), heavy = reg.heavy[pid];
    // tune: start from the previous answer if there is one, else from the register below's
    const below = ribs.find((r) => r.profile === pid && r.register === REGISTERS[ri - 1]?.id);
    const tuned = tuneRib(P.start, { tierce: P.tierce, heavy, deciemW: P.deciemW[reg.id], upperW: P.upperW[reg.id], aim: P.aim, h0: old?.h ?? below?.h ?? {} });
    const stations = ribStations(P.start, tuned.h, heavy).map((s) => s.map((v) => round(v, 7)));
    const data = ribModes(stations, { rMax: reg.rMax, viewMax: { m: 6, k: 2 } });
    const t1r = performance.now();
    // how well each mode radiates, both faces of the open bell, against its outer face's ∫w² dS
    for (const md of data.modes) {
      const k = Math.sqrt(md.lam) * C_BRONZE / C_AIR; // the wavenumber, × D
      md.e = (2 / md.rad.I) * Math.exp(SPREAD.reduce((s, q) => s + Math.log(bellRadiation(data.sol, data.sol.modes[md.m][md.k], k * q).W), 0) / SPREAD.length);
    }
    const t2 = performance.now();
    // the historic bell: how each mode moves (d ln f) when a group of stations is cast 1 % thicker or
    // thinner (the mean of the two), its crown held by the same rows of nodes
    const ms = [...new Set(data.modes.map((m) => m.m))], perM = {};
    for (const m of ms) perM[m] = Math.max(...data.modes.filter((x) => x.m === m).map((x) => x.k)) + 1;
    const base = solveRib(stations, { ms, perM });
    const sens = data.modes.map(() => []);
    for (const grp of SENS_GROUPS) {
      const f = [1, -1].map((sg) => solveRib(stations.map(([r, z, t], i) => [r, z, grp.includes(i) ? t * Math.exp(sg * SENS_STEP) : t]), { ms, perM, clampRows: base.clampRows }));
      data.modes.forEach((md, j) => sens[j].push(round(Math.log(f[0].modes[md.m][md.k].lambda / f[1].modes[md.m][md.k].lambda) / (4 * SENS_STEP), 3)));
    }
    const nm = named(data.sol), fp = nm.find((x) => x.id === 'prime').f;
    const partials = Object.fromEntries(nm.map((x) => [x.id, round(x.f / fp, 7)]));
    const rib = {
      profile: pid, register: reg.id, lo: reg.lo, hi: reg.hi, heavy, tierce: P.tierce,
      h: Object.fromEntries(Object.entries(tuned.h).map(([k, v]) => [k, round(v, 6)])),
      stations, H: round(data.H, 6), volume: round(data.volume, 6), lamPrime: round(fp * fp, 9), partials,
      modes: data.modes.map((m, j) => {
        const o = { m: m.m, k: m.k, r: round(m.ratio, 7), kap: round(m.kappa, 3), c: m.circles.map((x) => round(x, 2)), w: m.win.map((x) => round(x, 3)), I: round(m.rad.I, 3), e: round(m.e, 3), s: sens[j] };
        if (m.view) o.v = m.view.map((x) => round(x, 3));
        if (m.name) o.n = m.name;
        return o;
      }),
    };
    ribs.push(rib);
    const fold = foldMargin(geomOf(stations));
    console.log(`${pid} ${reg.id} (×${heavy}): ${tuned.iterations} iterations, ${tuned.evaluations} FEM solves, ${((performance.now() - t1) / 1000).toFixed(1)} s; fold margin κt/2 = ${fold.toFixed(2)}; ${rib.modes.length} modes; radiation ${((t2 - t1r) / 1000).toFixed(0)} s`);
    console.log('   ' + nm.map((x) => `${x.id} ${(x.f / fp).toFixed(4)} (${cents(x.f / fp, x.id === 'tierce' ? P.tierce : x.ideal).toFixed(2)} ¢)`).join('  '));
    console.log('   handles ' + Object.entries(tuned.h).map(([k, v]) => `${k} ${v.toFixed(3)}`).join(' '));
  }
}

const src = `// bell-table.js — generated by tools/carillon-profile.mjs; do not edit.
// The tuned ribs (bell cross-sections) and their modes, from the axisymmetric FEM in bell-fem.js
// (${MESH.ns} × ${MESH.nt} eight-node elements, crown clamped out to r = ${CLAMP_R} D, ν = ${BRONZE.nu}).
// Lengths in units of the lip's diameter D; modes non-dimensional (E = ρ = 1, D = 1, unit modal mass).
// Per rib: profile ('minor' | 'major'), register and its keys [lo, hi], thickness factor heavy, the
// tuning handles h, stations [r, z, t] (crown → lip), height H, volume (D³), λ of the prime, the named
// partials' ratios to the prime, and modes up to rMax × the prime, each:
//   m (family: 2m nodal meridians), k (order within m), r (ratio to the prime), kap (doublet factor:
//   kinetic energy in u_r, u_z minus u_θ, over the total), c (nodal circles, heights / H), w (normal
//   motion of the inner surface at the heights STRIKE_GRID × H), I (∫ w² dS over the outer surface)
//   and e (its radiation efficiency against I, both faces of the open bell radiating: the power is
//   ½ ρc e I v² at a modal velocity v), s (d ln f / d ln t for the station groups ${JSON.stringify(SENS_GROUPS)}),
//   v (normal motion along the mid-surface, crown → lip, for drawing; m ≤ 6, k ≤ 2), n (name).
export const STRIKE_GRID = ${JSON.stringify(STRIKE_GRID.map((x) => round(x, 6)))};
export const SENS_GROUPS = ${JSON.stringify(SENS_GROUPS)};
export const BELL_TABLE = { ribs: [
${ribs.map((r) => `  ${JSON.stringify(r)},`).join('\n')}
] };
`;
writeFileSync(tablePath, src);
console.log(`carillon/src/bell-table.js: ${ribs.length} ribs, ${(src.length / 1024).toFixed(0)} KB, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
// the native port's copy (in a fresh process: this one holds the old table)
execFileSync(process.execPath, [new URL('./carillon-native-table.mjs', import.meta.url).pathname], { stdio: 'inherit' });
