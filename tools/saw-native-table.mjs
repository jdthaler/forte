// saw-native-table.mjs — the musical saw's trapped modes, solved once and written as a C++ table
// for its native port: native/instruments/saw/saw-table.h.
//
// The blade is a shallow shell bent along its length, with the curvature b(x) = b′x changing sign
// at the S's inflection. Donnell's shallow-shell equations (Shankar, Bryde & Mahadevan 2022, eqs. 1–2)
//   ρh ∂²f/∂t² = −κ ∇⁴f + b ∂²χ/∂y²,   ∇⁴χ / (Yh) = −b ∂²f/∂y²
// are reduced to one line along the blade by giving the deflection a free–free beam's shape across
// it, φ(y) (wavenumber q = β/W), and the stress function χ the shape φ″/q²: a clamped beam's, since
// a free edge carries no stress, so χ and ∂χ/∂y are zero there. The energies' averages across the
// blade then leave, with X = q x, Ω = ω / (a q²), a² = κ/ρh and c² = Y/ρ,
//   Ω² f = f⁗ − γ f″ + f + ε² X P⁻¹ (X f),   P = ∂⁴ − 2δ ∂² + 1,   ε = c b′ / (a q³),
//   γ = [2(1 − ν)⟨φ′²⟩ − 2ν⟨φφ″⟩]/β²,   δ = −⟨φφ″⟩/β²   (φ on a unit width)
// (a wave cos(qy) across an endless sheet would have γ = 2, δ = 1; a strip's free edges let it bend
// more easily across and less easily along). One number, ε, sets every trapped mode of a shape. This
// tool solves that eigenproblem by finite differences on a line long enough for the mode to have died
// away (zero at its ends), for ε from 10⁻³ to 30 and the two lowest shapes, and keeps the lowest three
// modes' Ω and their RMS widths (in X). For small ε the modes are wide and it is a harmonic well:
// Ω² ≈ 1 + (2n + 1)√γ ε, widths √((n + ½)√γ/ε). test/saw-tests.mjs checks that limit, the published
// finite-element frequencies of a whole shell, and the table recomputed.
//
// Usage: node tools/saw-native-table.mjs           writes the header
//        node tools/saw-native-table.mjs --check   exit 1 if it is stale

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { symEig } from '../shared/linalg.js';

export const headerFile = new URL('../native/instruments/saw/saw-table.h', import.meta.url);
export const GRID = { lo: -3, step: 0.0625, n: 73 }; // log10 ε: 10⁻³ … 10^1.5
export const MODES = 3;
export const NU = 0.29; // steel's (saw-model.h)

// The free–free beam's shapes across a unit width: β, and the averages ⟨φ′²⟩ = σβ(σβ + 6) and
// ⟨φφ″⟩ = σβ(2 − σβ), σ = (cosh β − cos β)/(sinh β − sin β) (φ of mean square 1).
const BETA = [4.730040744862704, 7.853204624095838, 10.995607838001671];
export function across(m, nu = NU) {
  const b = BETA[m], sb = (b * (Math.cosh(b) - Math.cos(b))) / (Math.sinh(b) - Math.sin(b));
  const slope2 = sb * (sb + 6), bend = sb * (2 - sb);
  return { gamma: (2 * (1 - nu) * slope2 - 2 * nu * bend) / (b * b), delta: -bend / (b * b) };
}

// The trapped modes of the shape m for one ε: [{ W2: Ω², rms }] for the lowest `count`, rms in X = q x.
export function solveTrapped(eps, m = 0, { span = 10, res = 12, maxN = 420, count = MODES, nu = NU } = {}) {
  const { gamma, delta } = across(m, nu);
  const l = Math.sqrt(Math.sqrt(gamma) / eps);   // the harmonic well's width
  const Xm = Math.max(span * l, 8);
  const dX = Math.max(Math.min(l / res, 0.25), (2 * Xm) / maxN);
  const n = Math.round((2 * Xm) / dX) - 1, X = Float64Array.from({ length: n }, (_, i) => -Xm + (i + 1) * dX);
  const o = 1 / (dX * dX);
  // ∂⁴ − g ∂² + 1 as its three diagonals (∂⁴ = (∂²)², zero past the ends)
  const bands = (g) => [Float64Array.from({ length: n }, (_, i) => o * o * (4 + (i > 0) + (i < n - 1)) + 2 * g * o + 1), -4 * o * o - g * o, o * o];
  // P = L D Lᵀ, banded, and P⁻¹ column by column
  const [p0, p1, p2] = bands(2 * delta), D = new Float64Array(n), l1 = new Float64Array(n), l2 = new Float64Array(n); // l1[i]: L[i][i−1]; l2[i]: L[i][i−2]
  for (let i = 0; i < n; i++) {
    if (i > 1) l2[i] = p2 / D[i - 2];
    if (i > 0) l1[i] = (p1 - (i > 1 ? l2[i] * l1[i - 1] * D[i - 2] : 0)) / D[i - 1];
    D[i] = p0[i] - (i > 0 ? l1[i] * l1[i] * D[i - 1] : 0) - (i > 1 ? l2[i] * l2[i] * D[i - 2] : 0);
  }
  const H = Array.from({ length: n }, () => new Array(n).fill(0)), x = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) x[i] = (i === j ? 1 : 0) - (i > 0 ? l1[i] * x[i - 1] : 0) - (i > 1 ? l2[i] * x[i - 2] : 0);
    for (let i = 0; i < n; i++) x[i] /= D[i];
    for (let i = n - 1; i >= 0; i--) x[i] -= (i < n - 1 ? l1[i + 1] * x[i + 1] : 0) + (i < n - 2 ? l2[i + 2] * x[i + 2] : 0);
    for (let i = 0; i <= j; i++) H[i][j] = H[j][i] = eps * eps * X[i] * X[j] * x[i];
  }
  const [k0, k1, k2] = bands(gamma);
  for (let i = 0; i < n; i++) {
    H[i][i] += k0[i];
    if (i + 1 < n) { H[i][i + 1] += k1; H[i + 1][i] += k1; }
    if (i + 2 < n) { H[i][i + 2] += k2; H[i + 2][i] += k2; }
  }
  const ev = symEig(H, n);
  const idx = Array.from(ev.keys()).sort((a, b) => ev[a] - ev[b]);
  return idx.slice(0, count).map((k) => {
    let s0 = 0, s2 = 0;
    for (let i = 0; i < n; i++) { const v = H[i][k]; s0 += v * v; s2 += v * v * X[i] * X[i]; }
    return { W2: ev[k], rms: Math.sqrt(s2 / s0) };
  });
}

const SHAPES = 2;
export function table() {
  const empty = () => Array.from({ length: SHAPES }, () => Array.from({ length: MODES }, () => []));
  const omega = empty(), rms = empty();
  for (let m = 0; m < SHAPES; m++) for (let i = 0; i < GRID.n; i++) {
    const t = solveTrapped(10 ** (GRID.lo + i * GRID.step), m);
    for (let k = 0; k < MODES; k++) { omega[m][k].push(Number(Math.sqrt(t[k].W2).toPrecision(9))); rms[m][k].push(Number(t[k].rms.toPrecision(7))); }
  }
  return { omega, rms, shapes: Array.from({ length: SHAPES }, (_, m) => across(m)) };
}

const num = (x) => { if (!Number.isFinite(x)) throw new Error(`not a number: ${x}`); const s = String(x); return /[.e]/.test(s) ? s : `${s}.0`; };
const list = (a) => a.map(num).join(', ');
const shape = (rows) => `  {\n${rows.map((r) => `    {${list(r)}},`).join('\n')}\n  },`;

export function nativeTable(T = table()) {
  return `// saw-table.h — generated by tools/saw-native-table.mjs (the shallow-shell eigenproblem it
// solves is in its header). Do not edit; to change it, run
//   node tools/saw-native-table.mjs
//
// The musical saw's trapped modes for ε = c b′ / (a q³) at log10 ε = EPS_LO + i·EPS_STEP, for each
// shape m across the blade (two still lines along it, then three): OMEGA[m][n][i], the nth mode's
// ω / (a q²), and RMS[m][n][i], its RMS width along the blade, in units of 1/q. GAMMA[m] and
// DELTA[m]: the equation's γ and δ.
#pragma once

namespace forte::saw::table {

inline constexpr double EPS_LO = ${num(GRID.lo)}, EPS_STEP = ${num(GRID.step)};
inline constexpr int NEPS = ${GRID.n}, NMODES = ${MODES}, NSHAPES = ${SHAPES};
inline constexpr double GAMMA[NSHAPES] = {${list(T.shapes.map((s) => s.gamma))}}, DELTA[NSHAPES] = {${list(T.shapes.map((s) => s.delta))}};
inline constexpr double OMEGA[NSHAPES][NMODES][NEPS] = {
${T.omega.map(shape).join('\n')}
};
inline constexpr double RMS[NSHAPES][NMODES][NEPS] = {
${T.rms.map(shape).join('\n')}
};

} // namespace forte::saw::table
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const text = nativeTable();
  if (process.argv.includes('--check')) {
    if (!existsSync(headerFile) || readFileSync(headerFile, 'utf8') !== text) { console.error('native/instruments/saw/saw-table.h is stale: run node tools/saw-native-table.mjs'); process.exit(1); }
    console.log('native/instruments/saw/saw-table.h is fresh');
  } else {
    writeFileSync(headerFile, text);
    console.log('native/instruments/saw/saw-table.h');
  }
}
