// 2dcft-sheet.js — the String view's physics: the ring as a closed string, each point σ of it at the
// place X(σ, t) the boson gives it on its target, and the energy the probe left running round it. Both
// are exact:
//
// The probe's energy. An operator O of weights (h, h̄) struck at σ = 0 leaves the ring in the state
// Σ_{N,N̄} A(Δ + N + N̄) L₋₁^N L̄₋₁^N̄ |h, h̄⟩ / (N! N̄!): its conformal family, each level as loud as
// the probe's pulse lets through and the ring's cooling has left (A below, as the engine shares the
// strike out: 2dcft-engine.cpp, probeRingLines). Its energy density is T(σ + t) + T̄(σ − t), two
// halves that run round the ring at v in opposite directions without changing shape. The left half's
// Fourier modes are the matrix elements ⟨N| L_k |M⟩, which the global conformal Ward identity gives in
// closed form: the three-point function ⟨O T O⟩ = h z₁₂² / (z − z₁)²(z − z₂)², expanded,
//   ⟨h| L₁^N L_(M−N) L₋₁^M |h⟩ / (N! M!) = h Σ_l (N − l + 1)(M − l + 1) (2h − 2)_l / l!,
// for any quasi-primary O (T itself, h = 2, included). With A = e^(−εE) it sums to the density of
// e^(−εH) O|0⟩, h sinh²ε / 2π(cosh ε − cos x)² (test/2dcft-tests.mjs checks both).
//
// The field, on the circle and the orbifold: the boson's value X on the ring, as the angle
// φ = X/r round its target circle (2πr its circumference). A ring in equilibrium is a mixture of
// coherent states (its P function, Glauber–Sudarshan: each oscillator's amplitude α a complex Gaussian
// with ⟨|α|²⟩ the Bose–Einstein n̄), and a coherent state's field ⟨φ(σ, t)⟩ is a classical wave
// that moves exactly as the free field does. So the String draws one such state, drawn from the
// ring's ensemble: its zero modes (momentum m, winding n) from the lattice's Boltzmann weights, its
// waves each from its own n̄, at β_L = β(1 − Ω) for the left movers and β_R = β(1 + Ω) for the right.
// The vacuum's own fluctuations (the same at every temperature) are in every coherent state, so the
// picture leaves them out. On the orbifold (φ ≡ −φ) the ring is in one of three sectors: untwisted,
// a circle state and its mirror image, or twisted round one of the two fixed points φ = 0, π, where
// φ comes back to −φ round the ring (half-integer waves); the parity projection keeps the even
// states, which weighs each coherent state by (1 + ⟨α|−α⟩)/2, ⟨α|−α⟩ = e^(−2Σ|α|²). That makes each
// sector a mixture of two Gaussians: n̄, and n̄/(1 + 2n̄) with weight Π 1/(1 + 2n̄) (sampled so).
//
// One uniform number U picks the discrete parts (sector, zero modes, mixture), by the outcomes'
// cumulative probabilities in order of energy, and fixed normal deviates the waves; as the ring cools
// the same U and deviates give its state at each moment (each drawn from the ensemble then), so the
// picture changes smoothly but for a quantum's jump now and then.

const TAU = 2 * Math.PI;

// ---- The probe's energy ---------------------------------------------------------------------------

// ⟨h| L₁^N L_(M−N) L₋₁^M |h⟩ / (N! M!), for N, M ≤ n: a symmetric table (rows N, columns M).
export function wardTable(h, n) {
  const c = new Float64Array(n + 1); // (2h − 2)_l / l!
  c[0] = 1;
  for (let l = 1; l <= n; l++) c[l] = (c[l - 1] * (2 * h - 2 + l - 1)) / l;
  const B = new Float64Array((n + 1) * (n + 1));
  for (let N = 0; N <= n; N++) {
    for (let M = N; M <= n; M++) {
      let s = 0;
      for (let l = 0; l <= N; l++) s += (N - l + 1) * (M - l + 1) * c[l];
      B[N * (n + 1) + M] = B[M * (n + 1) + N] = h * s;
    }
  }
  return B;
}

// (2h)_N / N!: the norm of L₋₁^N |h⟩ / N!.
const norms = (h, n) => {
  const v = new Float64Array(n + 1);
  v[0] = 1;
  for (let N = 1; N <= n; N++) v[N] = (v[N - 1] * (2 * h + N - 1)) / N;
  return v;
};

// The energy density of O's family on a cold ring: { left, right, mean } on G points of x ∈ [0, 2π),
// left the half that runs as σ + t (T's), right as σ − t (T̄'s), in units of Δ per radian, with
// ∫(left + right) dx = mean, the state's ⟨Δ⟩. amp(E) is each level's amplitude, E = Δ + N + N̄.
export function familyDensity(h, hb, amp, { G = 256, nmax = 160 } = {}) {
  const D = h + hb;
  // the levels that matter: up to where the weight a² × norm has fallen 1e-14 below its largest
  let n = 0, top = 0;
  for (let N = 0; N <= nmax; N++) {
    const a = amp(D + N);
    const w = a * a * Math.max(1, (N + 1) ** Math.max(0, 2 * Math.max(h, hb) + 1));
    top = Math.max(top, w);
    n = N;
    if (N > 2 && w < 1e-14 * top) break;
  }
  const nl = h > 0 ? n : 0, nr = hb > 0 ? n : 0;
  const nL = norms(h, nl), nR = norms(hb, nr);
  // one half's Fourier modes C_k = Σ_N̄ n̄_N̄ Σ_M A(Δ + M + k + N̄) A(Δ + M + N̄) B_(M+k, M), and the norm
  const half = (hw, nw, own, other, no) => {
    const B = hw > 0 ? wardTable(hw, nw) : null, C = new Float64Array(nw + 1);
    let norm = 0;
    for (let Nb = 0; Nb <= no; Nb++) {
      const a = Array.from({ length: nw + 1 }, (_, N) => amp(D + N + Nb));
      for (let N = 0; N <= nw; N++) norm += other[Nb] * own[N] * a[N] * a[N];
      if (!B) continue;
      for (let k = 0; k <= nw; k++) {
        let s = 0;
        for (let M = 0; M + k <= nw; M++) s += a[M + k] * a[M] * B[(M + k) * (nw + 1) + M];
        C[k] += other[Nb] * s;
      }
    }
    return { C, norm };
  };
  const L = half(h, nl, nL, nR, nr), R = half(hb, nr, nR, nL, nl);
  const norm = L.norm; // the same either way
  const density = (C) => {
    const out = new Float64Array(G);
    if (!(norm > 0)) return out;
    for (let i = 0; i < G; i++) {
      const x = (TAU * i) / G;
      let s = C[0];
      for (let k = 1; k < C.length; k++) s += 2 * C[k] * Math.cos(k * x);
      out[i] = s / (TAU * norm);
    }
    return out;
  };
  const left = density(L.C), right = density(R.C);
  return { left, right, mean: norm > 0 ? (L.C[0] + R.C[0]) / norm : 0, norm };
}

// A probe's family as the engine shares the strike out: each level's power cut by the pulse,
// e^(−(2πτ E/Δn)²) (τ in periods of the note, Δn the note's Δ), and cooled, e^(−u E/Δn) (u the
// note's e-folds since the strike). The weights of O = T + T̄ are T's and T̄'s, half each. Λ + Λ̄'s (2dcft-lambda.h, at
// opts.c) the same, each half Λ's own family (h = 4, norm c(5c + 22)/10) and T's it carries on the ring (h = 2, norm
// ((5c + 22)/60)² c/2) by their norms, drawn as T's is (their cross terms left out).
export function probeDensity(probe, delta, note, tau, cooled, opts, field = null) {
  const amp = (E) => Math.exp(-0.5 * ((TAU * tau * E) / note) ** 2 - (0.5 * cooled * E) / note);
  if (probe === 'energy') {
    const t = familyDensity(2, 0, amp, opts), tb = familyDensity(0, 2, amp, opts);
    return { left: t.left.map((v) => v / 2), right: tb.right.map((v) => v / 2), mean: (t.mean + tb.mean) / 2 };
  }
  if (probe === 'lambda') {
    const c = opts?.c ?? 1, own = (c * (5 * c + 22)) / 10, carried = (c * (5 * c + 22) ** 2) / 7200;
    const half = (h4, h2, side) => {
      const a = familyDensity(...h4, amp, opts), b = familyDensity(...h2, amp, opts), wa = own * a.norm, wb = carried * b.norm, all = wa + wb;
      return { d: a[side].map((v, i) => (all > 0 ? (wa * v + wb * b[side][i]) / all : 0)), mean: all > 0 ? (wa * a.mean + wb * b.mean) / all : 0 };
    };
    const l = half([4, 0], [2, 0], 'left'), r = half([0, 4], [0, 2], 'right');
    return { left: l.d.map((v) => v / 2), right: r.d.map((v) => v / 2), mean: (l.mean + r.mean) / 2 };
  }
  if (field) { // a primary of weights (h, h̄); with its mirror image (pair), half each, the image's halves the other way round
    const own = familyDensity(field.h, field.hb, amp, opts);
    if (!field.pair) return own;
    const both = own.left.map((v, i) => (v + own.right[i]) / 2);
    return { ...own, left: both, right: both };
  }
  return familyDensity(delta / 2, delta / 2, amp, opts);
}

// ---- The field ------------------------------------------------------------------------------------

const MODES = 48; // waves each way, on the integers (or the half-integers, twisted)

// What one ring keeps for its picture: U and the waves' deviates.
export function seed(random = Math.random) {
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(TAU * random());
  const waves = () => Array.from({ length: MODES }, () => [normal(), normal()]);
  return { U: random(), phi0: TAU * random(), L: waves(), R: waves() };
}

const nbar = (beta, n) => 1 / Math.expm1(beta * n);

// The lattice's points (m, n) by their energy on a still ring, m²/2R² + n²R²/2, within the bounds
// (kept: the views ask every frame).
let lat = { key: '', list: [] };
// (under a flux a, signed: the momenta m + a, in the frame of R ≥ 1; below R = 1 the windings w + a)
function lattice(R, mMax, wMax, a = 0) {
  const key = `${R} ${mMax} ${wMax} ${a}`;
  if (lat.key === key) return lat.list;
  const list = [];
  const dm = R >= 1 ? a : 0, dw = R >= 1 ? 0 : a;
  for (let m = -mMax; m <= mMax; m++) {
    for (let w = -wMax; w <= wMax; w++) list.push({ m: m + dm, w: w + dw, h: ((m + dm) / R + (w + dw) * R) ** 2 / 4, hb: ((m + dm) / R - (w + dw) * R) ** 2 / 4 });
  }
  list.sort((a, b) => a.h + a.hb - (b.h + b.hb) || a.m - b.m || a.w - b.w);
  lat = { key, list };
  return list;
}

// The ensemble's discrete outcomes, in order of energy, each { p, ... }: on the circle the lattice's
// (m, n); on the orbifold also the sector and, where the parity projection acts, which of the two
// Gaussians (reduced: n̄/(1 + 2n̄)). betaL, betaR: the left and right movers' β (Infinity: cold). flux: Φ/Φ₀
// through the ring (the circle's: 2dcft-model.h), its momenta then m + a, a = Φ/Φ₀ − its nearest whole number,
// so that even a cold ring's string slides round (a persistent current, the way the flux points).
export const signedFlux = (phi) => phi - Math.round(phi);
export function outcomes(theory, R, betaL, betaR, flux = 0) {
  const a = theory === 'circle' ? signedFlux(flux) : 0, r1 = R >= 1 ? R : 1 / R, h0 = (a / r1) ** 2 / 4;
  if (!(betaL < Infinity && betaR < Infinity)) {
    const ground = (x) => ({ sector: theory === 'circle' ? 'circle' : 'untwisted', m: R >= 1 ? x : 0, w: R >= 1 ? 0 : x, h: h0, hb: h0, reduced: false });
    return Math.abs(Math.abs(a) - 0.5) < 1e-12 ? [{ ...ground(a), p: 0.5 }, { ...ground(-a), p: 0.5 }] : [{ ...ground(a), p: 1 }];
  }
  // every point whose Boltzmann weight is above e^(−60): β_min (m/R ± nR)²/4 < 60 for both, so
  // |m|/R, |n|R < 2√(60/β_min)
  const b = Math.min(betaL, betaR), r = 2 * Math.sqrt(60 / b);
  const points = lattice(R, Math.ceil(r * R) + (a ? 1 : 0), Math.ceil(r / R) + (a ? 1 : 0), a);
  const osc = (half, sign) => {
    // Π_k 1/(1 ∓ q^k), q^k = e^(−βk), both ways
    let lnZ = 0;
    for (let i = 1; i < 4000; i++) {
      const k = half ? i - 0.5 : i, a = Math.exp(-betaL * k), c = Math.exp(-betaR * k);
      lnZ -= Math.log1p(-sign * a) + Math.log1p(-sign * c);
      if (a < 1e-17 && c < 1e-17) break;
    }
    return Math.exp(lnZ);
  };
  const out = [];
  const weigh = (l) => Math.exp(-(betaL * (l.h - h0) + betaR * (l.hb - h0))); // (from the ground state's, h0 under a flux)
  if (theory === 'circle') {
    for (const l of points) out.push({ sector: 'circle', ...l, reduced: false, p: weigh(l) });
  } else {
    const Z = osc(false, 1), Zg = osc(false, -1), Zt = osc(true, 1), Ztg = osc(true, -1), g = Math.exp(-(betaL + betaR) / 16);
    const twisted = [0, Math.PI].flatMap((fixed) => [
      { sector: 'twisted', fixed, m: 0, w: 0, h: 1 / 16, hb: 1 / 16, reduced: true, p: (g * Ztg) / 2 },
      { sector: 'twisted', fixed, m: 0, w: 0, h: 1 / 16, hb: 1 / 16, reduced: false, p: (g * Zt) / 2 }]);
    for (const l of points) {
      if (l.m === 0 && l.w === 0) {
        out.push({ sector: 'untwisted', ...l, reduced: true, p: Zg / 2 }, { sector: 'untwisted', ...l, reduced: false, p: Z / 2 });
      } else {
        if (twisted.length && l.h + l.hb > 1 / 8) out.push(...twisted.splice(0)); // in order of energy
        out.push({ sector: 'untwisted', ...l, reduced: false, p: (weigh(l) * Z) / 2 });
      }
    }
    out.push(...twisted);
  }
  const total = out.reduce((s, o) => s + o.p, 0);
  for (const o of out) o.p /= total;
  return out;
}

// The ring's state for its picture: the outcome U picks, and each wave's complex amplitude u (its field
// 2 Re u e^(ik(σ ± t))), from the seed's deviates. R, the radius (κ = R², the field's stiffness).
export function fieldState(theory, R, betaL, betaR, s, flux = 0) {
  const all = outcomes(theory, R, betaL, betaR, flux);
  let acc = 0, o = all[all.length - 1];
  for (const x of all) { acc += x.p; if (s.U < acc) { o = x; break; } }
  const half = o.sector === 'twisted', kappa = R * R;
  const waves = (beta, dev) => dev.map(([a, b], i) => {
    const k = half ? i + 0.5 : i + 1;
    let nb = beta < Infinity ? nbar(beta, k) : 0;
    if (o.reduced) nb /= 1 + 2 * nb;
    const scale = Math.sqrt(nb / 2 / (2 * kappa * k)); // α = √n̄ (a + ib)/√2, u = α/√(2κk)
    return [k, scale * a, scale * b];
  });
  return { ...o, kappa, phi0: half ? o.fixed : s.phi0, left: waves(betaL, s.L), right: waves(betaR, s.R) };
}

// An open strip's string on the two lines (2dcft-strip.h), at G + 1 points σ from 0 to π at time t (a trip across and
// back is 2π): its zero mode and standing waves. ends: 'DD' (a Dirichlet brane at each end, the string stretched
// from φa to φa − 2π·stretch, the stretch w + δ its sector), 'NN' (free ends, the string moving round at stretch/κ, its
// momentum) or 'DN' (held at σ = 0, free at π: its waves half-integer). Each wave k sin(kσ) (DD), cos(kσ) (NN) or
// sin((k − ½)σ) (DN) with a thermal amplitude at β, √(n̄/κk) × the seed's normal deviate, and its phase from the seed.
export function openString({ ends, phiA = 0, stretch = 0, kappa = 1, beta = Infinity, seed: s }, t, G = 128) {
  const out = new Float64Array(G + 1);
  const waves = s.L.map(([a, b], i) => {
    const k = ends === 'DN' ? i + 0.5 : i + 1, nb = beta < Infinity ? nbar(beta, k) : 0;
    return [k, Math.sqrt(nb / (kappa * k)) * Math.hypot(a, b), Math.atan2(b, a)];
  });
  for (let c = 0; c <= G; c++) {
    const sigma = (Math.PI * c) / G;
    let v = ends === 'NN' ? phiA + (stretch / kappa) * t : ends === 'DD' ? phiA - 2 * stretch * sigma : phiA;
    for (const [k, A, ph] of waves) if (A) v += A * (ends === 'NN' ? Math.cos(k * sigma) : Math.sin(k * sigma)) * Math.cos(k * t + ph);
    out[c] = v;
  }
  return out;
}

// The field's energy in this state, in units of Δ: its zero modes' h + h̄ and each wave's k|α|².
export function fieldEnergy(f) {
  let e = f.h + f.hb;
  for (const [k, a, b] of [...f.left, ...f.right]) e += 2 * f.kappa * k * k * (a * a + b * b);
  return e;
}

// φ(σ, t) on a grid: rows of times ts, columns of G points round the ring, into out (rows × G).
// φ = φ₀ + (m/κ) t + nσ + Σ 2 Re(u e^(ik(σ + t))) [left] + 2 Re(ũ e^(ik(σ − t))) [right].
export function fieldGrid(f, ts, G, out = new Float64Array(ts.length * G)) {
  // each half as a function of its own variable on a fine periodic grid (period 4π, for the half-integers)
  const S = 4 * G, table = (waves) => {
    const v = new Float64Array(S);
    for (const [k, a, b] of waves) {
      if (!(a || b)) continue;
      for (let i = 0; i < S; i++) {
        const x = (2 * TAU * i) / S;
        v[i] += 2 * (a * Math.cos(k * x) - b * Math.sin(k * x));
      }
    }
    return v;
  };
  const L = table(f.left), R = table(f.right);
  const at = (v, x) => {
    const y = (((x / (2 * TAU)) % 1) + 1) % 1 * S, i = Math.floor(y), j = (i + 1) % S, w = y - i;
    return v[i % S] * (1 - w) + v[j] * w;
  };
  for (let r = 0; r < ts.length; r++) {
    const t = ts[r];
    for (let c = 0; c < G; c++) {
      const sigma = (TAU * c) / G;
      out[r * G + c] = f.phi0 + (f.m / f.kappa) * t + f.w * sigma + at(L, sigma + t) + at(R, sigma - t);
    }
  }
  return out;
}
