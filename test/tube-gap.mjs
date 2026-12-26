// tube-gap.mjs — the air between a bar and the tube under it, solved from scratch for the tests of
// the Vibraphone and the Marimba (test/vibraphone-tests.mjs, test/marimba-tests.mjs), which hold the
// engines' law for it (native/instruments/vibraphone/bar.h, gapInertance) to this.
//
// The gap is small against the wave, so the air is incompressible: Laplace's equation for the velocity
// potential, the walls rigid, at rest far away. The walls (the tube, thin and stopped below, and the
// bar's six faces) are covered with flat panels, each a vortex ring round its edge (a constant sheet
// of dipoles), whose strengths make the air follow every wall. Nothing in it is fitted, and nothing
// is the model's. Lengths in m; x along the bar, y across it, z up from the tube's mouth. A quarter of
// it is solved: the rest mirrors it.

const PI = Math.PI, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => Math.sqrt(dot(a, a));
const MIRRORS = [[1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1]], mirror = (p, m) => [p[0] * m[0], p[1] * m[1], p[2]];
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// n panels from a to b, small at b: their edges, and where between them each is made to follow the
// wall. If the wall ends at b with air past it (free), the panels stop half a step of the angle short
// (Lan's quasi-vortex-lattice, exact for a flat plate).
function spaced(a, b, n, free = false) {
  const s = n + (free ? 0.5 : 0), at = (t) => a + (b - a) * Math.sin((t / s) * (PI / 2)), edges = range(n + 1, at);
  return { edges, mid: range(n, (i) => (free ? at(i + 0.5) : (edges[i] + edges[i + 1]) / 2)) };
}
const even = (a, b, n) => { const edges = range(n + 1, (i) => a + ((b - a) * i) / n); return { edges, mid: range(n, (i) => (edges[i] + edges[i + 1]) / 2) }; };
// The panels of a surface F(u, v), their normals on the side of `out`.
function surface(panels, F, U, V, out, tag = {}) {
  for (let i = 0; i < U.mid.length; i++) for (let j = 0; j < V.mid.length; j++) {
    const [u0, u1] = [U.edges[i], U.edges[i + 1]], [v0, v1] = [V.edges[j], V.edges[j + 1]], fu = (U.mid[i] - u0) / (u1 - u0), fv = (V.mid[j] - v0) / (v1 - v0);
    let q = [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)];
    const c = [0, 1, 2].map((d) => (q[0][d] * (1 - fu) + q[1][d] * fu) * (1 - fv) + (q[3][d] * (1 - fu) + q[2][d] * fu) * fv);
    let n = cross(sub(q[2], q[0]), sub(q[3], q[1])).map((x) => x / 2);
    if (dot(n, out(c)) < 0) { q = q.reverse(); n = n.map((x) => -x); }
    const A = norm(n);
    panels.push({ q, c, n: n.map((x) => x / A), A, ...tag });
  }
}
// A stopped tube of radius a and no wall thickness, its mouth at z = 0.
function tube(panels, a, fine, deep = 2.5 * a) {
  const nt = Math.round(8 * fine), th = even(0, PI / 2, nt), r0 = a * Math.sqrt(PI / 2 / nt / Math.sin(PI / 2 / nt)); // a polygon of the circle's area
  surface(panels, (t, z) => [r0 * Math.cos(t), r0 * Math.sin(t), z], th, spaced(-deep, 0, Math.round(12 * fine), true), (c) => [c[0], c[1], 0]);
  surface(panels, (r, t) => [r * Math.cos(t), r * Math.sin(t), -deep], even(0, r0, Math.round(4 * fine)), th, () => [0, 0, -1]);
}
// The velocity at p along n of a unit ring round q (Biot–Savart, edge by edge).
function ring(p, n, q) {
  let v = 0;
  for (let e = 0; e < 4; e++) {
    const a = q[e], b = q[(e + 1) & 3], ax = p[0] - a[0], ay = p[1] - a[1], az = p[2] - a[2], bx = p[0] - b[0], by = p[1] - b[1], bz = p[2] - b[2];
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, c2 = cx * cx + cy * cy + cz * cz;
    if (c2 < 1e-24) continue;
    const la = Math.sqrt(ax * ax + ay * ay + az * az), lb = Math.sqrt(bx * bx + by * by + bz * bz);
    const along = (ax - bx) * (ax / la - bx / lb) + (ay - by) * (ay / la - by / lb) + (az - bz) * (az / la - bz / lb);
    v += (along / (4 * PI * c2)) * (cx * n[0] + cy * n[1] + cz * n[2]);
  }
  return v;
}
// Its potential there: the solid angle it fills over 4π.
function potential(p, q) {
  const r = q.map((x) => sub(x, p)), l = r.map(norm);
  const tri = (i, j, k) => 2 * Math.atan2(dot(r[i], cross(r[j], r[k])), l[i] * l[j] * l[k] + dot(r[i], r[j]) * l[k] + dot(r[j], r[k]) * l[i] + dot(r[i], r[k]) * l[j]);
  return (tri(0, 1, 2) + tri(0, 2, 3)) / (4 * PI);
}
// The rings' strengths that give the air the normal velocity vn(panel) at every wall.
function solve(panels, vn) {
  const N = panels.length, A = panels.map((i) => { const row = new Float64Array(N + 1); row[N] = vn(i); for (const m of MIRRORS) { const c = mirror(i.c, m), n = mirror(i.n, m); for (let j = 0; j < N; j++) row[j] += ring(c, n, panels[j].q); } return row; });
  // the same ring on every panel of a closed body moves no air: fix its mean at nothing
  const bar = panels.flatMap((p, i) => (p.bar ? [i] : [])), one = Math.abs(A[0][0]) / Math.max(1, bar.length);
  for (const i of bar) for (const j of bar) A[i][j] += one;
  for (let c = 0; c < N; c++) {
    let p = c; for (let i = c + 1; i < N; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
    [A[c], A[p]] = [A[p], A[c]];
    for (let i = c + 1; i < N; i++) { const f = A[i][c] / A[c][c]; if (f) for (let k = c; k <= N; k++) A[i][k] -= f * A[c][k]; }
  }
  const x = new Float64Array(N);
  for (let i = N - 1; i >= 0; i--) { let t = A[i][N]; for (let k = i + 1; k < N; k++) t -= A[i][k] * x[k]; x[i] = t / A[i][i]; }
  return x;
}
// Air let in deep inside the tube at 1 m³/s: its own field at the walls.
const source = (p, z0) => { const d = sub(p, [0, 0, z0]), r = norm(d); return d.map((x) => x / (4 * PI * r ** 3)); };

// Two closed forms to try the panels on: the air a disc of radius 1 moving face on carries with it over
// ρ (8/3), and the length the air outside adds to an open pipe over its radius (0.6133, Levine and
// Schwinger, for one that goes on for ever).
export function discMass(fine = 1.5) {
  const p = [], nt = Math.round(8 * fine), r0 = Math.sqrt(PI / 2 / nt / Math.sin(PI / 2 / nt));
  surface(p, (r, t) => [r0 * r * Math.cos(t), r0 * r * Math.sin(t), 0], spaced(0, 1, Math.round(14 * fine), true), even(0, PI / 2, nt), () => [0, 0, 1]);
  const x = solve(p, () => 1);
  return 4 * p.reduce((s, q, i) => s + x[i] * q.A, 0);
}
export function endCorrection(fine = 1.5) {
  const p = [], z0 = -4, z = -2; tube(p, 1, fine, 5);
  const x = solve(p, (q) => -dot(source(q.c, z0), q.n));
  // halfway up the pipe the potential is −(|z| + the end's length)/πa² for the 1 m³/s through it
  return -PI * (p.reduce((s, q, i) => s + x[i] * MIRRORS.reduce((t, m) => t + potential(mirror([0, 0, z], m), q.q), 0), 0) - 1 / (4 * PI * (z - z0))) + z;
}

// What the engines call m_g S_b, over ρ: the push on a bar's mode (its shape w(x) up, x from its
// middle) for each unit the flow out of the tube quickens by. The bar is L × b × h, flat underneath, g above
// the mouth of a tube of radius a.
export function push({ L, b, h, a, g, w }, fine = 1) {
  const p = [], bar = { bar: true }, n = (k) => Math.round(k * fine), out = (...v) => () => v;
  tube(p, a, fine);
  const near = Math.min(1.5 * a, L / 4), X1 = even(0, near, n(8)), X2 = spaced(near, L / 2, n(9)), X = { edges: [...X1.edges, ...X2.edges.slice(1)], mid: [...X1.mid, ...X2.mid] };
  const Y = spaced(0, b / 2, n(7)), T = even(0, 1, 2);
  surface(p, (x, y) => [x, y, g + h], X, Y, out(0, 0, 1), bar); surface(p, (x, y) => [x, y, g], X, Y, out(0, 0, -1), bar);
  surface(p, (x, t) => [x, b / 2, g + h * t], X, T, out(0, 1, 0), bar); surface(p, (y, t) => [L / 2, y, g + h * t], Y, T, out(1, 0, 0), bar);
  const x = solve(p, (q) => -dot(source(q.c, -1.5 * a), q.n));
  // the potential on the bar is its rings' strength, but for a constant that pushes nothing
  return Math.abs(4 * p.reduce((s, q, i) => s + (q.bar ? x[i] * w(q.c[0]) * q.n[2] * q.A : 0), 0));
}
