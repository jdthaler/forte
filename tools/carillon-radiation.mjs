// How well each of a bell's modes radiates: the air round the open bell, solved by boundary elements.
//
// The bell is a closed body of bronze in open air: its outer face, its lip and its inner face, with the
// mouth open. For a mode of family m the sound pressure on it is P(s) cos mθ along the section, and
// Helmholtz's integral equation (e^(−iωt), the normal n out of the bronze),
//   ½ p(x) = ∫ (p ∂G/∂n − G ∂p/∂n) dS,   G = e^(ikR)/4πR,   ∂p/∂n = ik ρc v_n,
// becomes one over the section alone, once G is integrated round the axis against cos mθ. Here P is
// constant on each of N straight elements along the section, collocated at their middles, with points
// inside the bronze added (CHIEF: Schenck 1968), where the same integral must vanish, so that the
// equation has one answer at every frequency.
//
// Lengths are in units of the lip's diameter D and ρc = 1. The mode's normal velocity comes from the
// finite elements (carillon/src/bell-fem.js), on both faces and the lip.
//
// Used by tools/carillon-profile.mjs; test/carillon-tests.mjs checks it on a sphere, whose radiation
// is known in closed form, and by the power that reaches the far field.

const PI = Math.PI;

// ---- Gauss–Legendre rules ----------------------------------------------------------------------------
const GL = new Map();
export function gauss(n) {
  let g = GL.get(n);
  if (g) return g;
  const x = new Float64Array(n), w = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let t = Math.cos((PI * (i + 0.75)) / (n + 0.5)), d = 1;
    for (let it = 0; it < 100; it++) {
      let a = 1, b = t;
      for (let k = 2; k <= n; k++) [a, b] = [b, ((2 * k - 1) * t * b - (k - 1) * a) / k];
      d = (n * (t * b - a)) / (t * t - 1);
      const s = b / d;
      t -= s;
      if (Math.abs(s) < 1e-15) break;
    }
    x[i] = t; w[i] = 2 / ((1 - t * t) * d * d);
  }
  g = { x, w }; GL.set(n, g);
  return g;
}

// ---- the kernels, integrated round the axis -----------------------------------------------------------
// ∫₀^2π G cos mθ dθ and ∫₀^2π ∂G/∂n_y cos mθ dθ for a field point (r, z) and a source ring (rs, zs) with
// normal (nr, nz): out = [Re G, Im G, Re ∂G, Im ∂G] (without the ring's own rs ds).
const out = new Float64Array(4);
function addPoint(th, w, m, k, r, z, rs, zs, nr, nz) {
  const s2 = Math.sin(0.5 * th);
  const R2 = (r - rs) ** 2 + (z - zs) ** 2 + 4 * r * rs * s2 * s2, R = Math.sqrt(R2), kR = k * R;
  const cs = Math.cos(kR), sn = Math.sin(kR), cm = w * (m === 0 ? 1 : Math.cos(m * th)) / R;
  // (y − x)·n_y / R² × (ikR − 1) e^(ikR)
  const q = ((rs - r) * nr + (zs - z) * nz + 2 * r * nr * s2 * s2) / R2;
  out[0] += cm * cs; out[1] += cm * sn;
  out[2] += cm * q * (-kR * sn - cs); out[3] += cm * q * (kR * cs - sn);
}
function ring(m, k, r, z, rs, zs, nr, nz) {
  out.fill(0);
  const rr = Math.sqrt(r * rs), d = Math.hypot(r - rs, z - zs), eps = d / Math.max(rr, 1e-9);
  const phase = m + 2 * k * Math.min(r, rs); // radians per radian of θ, at most
  if (eps > 0.35) { // far enough: the trapezium rule on a smooth periodic function
    const n = Math.ceil(6 + 0.8 * phase + 7 / Math.min(eps, 2));
    for (let i = 0; i <= n; i++) addPoint((PI * i) / n, ((i === 0 || i === n ? 1 : 2) * PI) / n, m, k, r, z, rs, zs, nr, nz);
  } else { // near: θ = ε sinh u where the kernel peaks, then the rest
    const tc = Math.min(PI, Math.max(4 * eps, 1.5 / (1 + phase))), U = Math.asinh(tc / eps), a = gauss(Math.max(10, Math.ceil(2.2 * U + 6)));
    for (let i = 0; i < a.x.length; i++) { const u = 0.5 * U * (1 + a.x[i]); addPoint(eps * Math.sinh(u), a.w[i] * U * eps * Math.cosh(u), m, k, r, z, rs, zs, nr, nz); }
    if (tc < PI) {
      const b = gauss(Math.ceil(12 + 0.75 * phase)), h = PI - tc;
      for (let i = 0; i < b.x.length; i++) addPoint(tc + 0.5 * h * (1 + b.x[i]), b.w[i] * h, m, k, r, z, rs, zs, nr, nz);
    }
  }
  for (let i = 0; i < 4; i++) out[i] /= 4 * PI;
  return out;
}

// ---- the body's section ------------------------------------------------------------------------------
// A path [{ r, z, v }] walked with the bronze on its right (axis at the top → outer face → lip → inner
// face → axis), in stretches that meet at corners; v is the normal velocity out of the bronze.
// `h` is the longest element. Returns { r, z, nr, nz, L, v } at the elements' middles, and their ends.
export function elements(stretches, h) {
  const E = [];
  for (const p of stretches) {
    const s = [0];
    for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i].r - p[i - 1].r, p[i].z - p[i - 1].z));
    const L = s[s.length - 1];
    if (!(L > 1e-9)) continue;
    const n = Math.max(1, Math.ceil(L / h));
    let i = 0;
    const at = (x) => { while (i < p.length - 2 && s[i + 1] < x) i++; const f = Math.min(1, (x - s[i]) / (s[i + 1] - s[i] || 1)); return [p[i].r + f * (p[i + 1].r - p[i].r), p[i].z + f * (p[i + 1].z - p[i].z), p[i].v + f * (p[i + 1].v - p[i].v)]; };
    let a = at(0);
    for (let e = 0; e < n; e++) {
      const c = at(((e + 0.5) * L) / n), b = at(((e + 1) * L) / n);
      const tr = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tr, tz);
      E.push({ r: 0.5 * (a[0] + b[0]), z: 0.5 * (a[1] + b[1]), nr: -tz / l, nz: tr / l, L: l, v: c[2], a, b });
      a = b;
    }
  }
  return E;
}

// ∫ over element e of both kernels from the field point (r, z), × the ring's circumference element.
const acc = new Float64Array(4);
function overElement(e, m, k, r, z, self) {
  acc.fill(0);
  const [r0, z0] = e.a, dr = e.b[0] - r0, dz = e.b[1] - z0;
  const add = (t, w) => { const rs = r0 + t * dr, o = ring(m, k, r, z, rs, z0 + t * dz, e.nr, e.nz), f = w * e.L * rs; for (let i = 0; i < 4; i++) acc[i] += f * o[i]; };
  if (self) { // a logarithm at the middle: t = ½ ± ½x³ from it
    const g = gauss(10);
    for (let i = 0; i < 10; i++) { const x = 0.5 * (1 + g.x[i]), w = 0.5 * g.w[i] * 1.5 * x * x; add(0.5 - 0.5 * x ** 3, w); add(0.5 + 0.5 * x ** 3, w); }
    return acc;
  }
  const d = Math.hypot(r - e.r, z - e.z) / e.L, g = gauss(d < 1.2 ? 10 : d < 3 ? 5 : 2);
  for (let i = 0; i < g.x.length; i++) add(0.5 * (1 + g.x[i]), 0.5 * g.w[i]);
  return acc;
}

// Least squares for a complex system A x = b (M ≥ N rows, row-major, re and im), by Householder.
function solveLS(Ar, Ai, br, bi, M, N) {
  for (let j = 0; j < N; j++) {
    let s = 0;
    for (let i = j; i < M; i++) s += Ar[i * N + j] ** 2 + Ai[i * N + j] ** 2;
    const nrm = Math.sqrt(s), dr = Ar[j * N + j], di = Ai[j * N + j], da = Math.hypot(dr, di) || 1e-300;
    const ar = (-dr / da) * nrm, ai = (-di / da) * nrm; // the diagonal of R
    Ar[j * N + j] -= ar; Ai[j * N + j] -= ai;         // v, stored in the column
    const vv = 2 * (s + da * nrm);                    // |v|²
    const wr = new Float64Array(N + 1), wi = new Float64Array(N + 1);
    for (let i = j; i < M; i++) {
      const vr = Ar[i * N + j], vi = Ai[i * N + j], o = i * N;
      for (let c = j + 1; c < N; c++) { wr[c] += vr * Ar[o + c] + vi * Ai[o + c]; wi[c] += vr * Ai[o + c] - vi * Ar[o + c]; }
      wr[N] += vr * br[i] + vi * bi[i]; wi[N] += vr * bi[i] - vi * br[i];
    }
    const f = 2 / vv;
    for (let i = j; i < M; i++) {
      const vr = f * Ar[i * N + j], vi = f * Ai[i * N + j], o = i * N;
      for (let c = j + 1; c < N; c++) { Ar[o + c] -= vr * wr[c] - vi * wi[c]; Ai[o + c] -= vr * wi[c] + vi * wr[c]; }
      br[i] -= vr * wr[N] - vi * wi[N]; bi[i] -= vr * wi[N] + vi * wr[N];
    }
    Ar[j * N + j] = ar; Ai[j * N + j] = ai;
  }
  const xr = new Float64Array(N), xi = new Float64Array(N);
  for (let j = N - 1; j >= 0; j--) {
    let sr = br[j], si = bi[j];
    for (let c = j + 1; c < N; c++) { const a = Ar[j * N + c], b = Ai[j * N + c]; sr -= a * xr[c] - b * xi[c]; si -= a * xi[c] + b * xr[c]; }
    const a = Ar[j * N + j], b = Ai[j * N + j], q = a * a + b * b;
    xr[j] = (sr * a + si * b) / q; xi[j] = (si * a - sr * b) / q;
  }
  return [xr, xi];
}

// The sound of a body whose elements E move with normal velocity v cos mθ at wavenumber k. `inside`:
// points [r, z] in the bronze (CHIEF). Returns { W: the radiated power (½ Re ∫ p v* dS), F(Θ): the far
// field's amplitude, p → F e^(ikr)/r, toward the polar angle Θ from the axis's top (at θ = 0) }.
export function radiate(E, m, k, inside = []) {
  const N = E.length, M = N + inside.length;
  const Ar = new Float64Array(M * N), Ai = new Float64Array(M * N), br = new Float64Array(M), bi = new Float64Array(M);
  for (let i = 0; i < M; i++) {
    const [r, z] = i < N ? [E[i].r, E[i].z] : inside[i - N], o = i * N;
    for (let j = 0; j < N; j++) {
      const a = overElement(E[j], m, k, r, z, i === j);
      Ar[o + j] = -a[2]; Ai[o + j] = -a[3];
      br[i] += k * a[1] * E[j].v; bi[i] -= k * a[0] * E[j].v; // −G · ikv
    }
    if (i < N) Ar[o + i] += 0.5;
  }
  const [pr, pi] = solveLS(Ar, Ai, br, bi, M, N), th = m === 0 ? 2 * PI : PI;
  let W = 0;
  for (let j = 0; j < N; j++) W += 0.5 * pr[j] * E[j].v * th * E[j].r * E[j].L;
  const F = (Th) => {
    const sT = Math.sin(Th), cT = Math.cos(Th);
    let re = 0, im = 0;
    for (const [j, e] of E.entries()) {
      const n = Math.ceil(8 + 0.8 * (m + 2 * k * e.r));
      for (let q = 0; q <= n; q++) { // e^(−ik x̂·y), and its normal derivative −ik (x̂·n) e^(…)
        const t = (PI * q) / n, c = Math.cos(t), w = ((q === 0 || q === n ? 1 : 2) * PI * Math.cos(m * t) * e.r * e.L) / n;
        const ph = -k * (e.r * c * sT + e.z * cT), xn = e.nr * c * sT + e.nz * cT, cs = Math.cos(ph), sn = Math.sin(ph);
        // (p · −ik xn − ik v) e^(i ph)
        const ar = k * xn * pi[j], ai = -k * xn * pr[j] - k * e.v;
        re += w * (ar * cs - ai * sn); im += w * (ar * sn + ai * cs);
      }
    }
    return [re / (4 * PI), im / (4 * PI)];
  };
  return { W, F, pr, pi };
}

// ---- a bell ------------------------------------------------------------------------------------------
// The section of a bell's mode (`sol` from solveRib, `mode` one of its modes): the outer face from the
// bolt hole (closed by a still disc) to the lip, across the lip, and up the inner face.
export function bellSection(sol, mode) {
  const { mesh } = sol, nr = mesh.rows.length - 1, top = 2 * mesh.nt, U = mode.U;
  const at = (i, j) => { const p = mesh.rows[i][j]; return { r: mesh.nodes[p][0], z: mesh.nodes[p][1], ur: U[3 * p], uz: U[3 * p + 2] }; };
  const outer = [], lip = [], inner = [];
  for (let i = 0; i <= nr; i++) outer.push(at(i, top));
  for (let j = top; j >= 0; j--) lip.push(at(nr, j));
  for (let i = nr; i >= 0; i--) inner.push(at(i, 0));
  const normal = (p) => p.map((q, i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], tr = b.r - a.r, tz = b.z - a.z, l = Math.hypot(tr, tz);
    return { r: q.r, z: q.z, v: (q.ur * -tz + q.uz * tr) / l };
  });
  const o = normal(outer), i = normal(inner), still = (a, b) => [{ ...a, v: 0 }, { ...b, v: 0 }];
  return [still({ r: 0, z: o[0].z }, o[0]), o, normal(lip), i, still(i[i.length - 1], { r: 0, z: i[i.length - 1].z })];
}
// Points in the middle of the wall where it is thick enough for the air's waves to stand in it.
function wallPoints(sol, k) {
  const { mesh, g } = sol, pts = [];
  for (let i = 2; i < mesh.rows.length - 1; i += 3) {
    const e = i >> 1, u = i % 2 ? 0.5 * (mesh.ue[e] + mesh.ue[e + 1]) : mesh.ue[e];
    if (k * g.t(u) > 0.7 * PI) { const [r, z] = g.mid(u), [tr, tz] = g.tan(u), t = g.t(u) * 0.13; pts.push([r - tz * t, z + tr * t]); }
  }
  return pts;
}
// The mode's radiation at wavenumber k (per unit modal velocity): its power W and its far field F(Θ).
// `per`: elements per wavelength; never fewer than `least` along the section.
export function bellRadiation(sol, mode, k, { per = 7, least = 80 } = {}) {
  const sec = bellSection(sol, mode);
  let len = 0;
  for (const p of sec) for (let i = 1; i < p.length; i++) len += Math.hypot(p[i].r - p[i - 1].r, p[i].z - p[i - 1].z);
  return radiate(elements(sec, Math.min(len / least, (2 * PI) / k / per)), mode.m, k, wallPoints(sol, k));
}
