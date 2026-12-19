// 2dcft-massive.cpp — the massive free fermions (2dcft-massive.h).

#include "2dcft-massive.h"

#include <algorithm>
#include <cmath>

#include "forte/fdlibm.h"

namespace forte::cft::massive {

namespace fd = forte::fdlibm;

namespace {
constexpr double PI = 3.14159265358979323846;
constexpr Theory ISING_THEORY = static_cast<Theory>(MINIMAL0); // the minimal model A, m = 3, first of them

// One sector's states, split by the parity of their fermion number: weight W, and Σ weight·E, ·G (G = E − ΩP),
// ·P and ·E·G, all relative to a common scale e^(scale).
struct Split {
  double W[2] = {1, 0}, A[2] = {0, 0}, B[2] = {0, 0}, P[2] = {0, 0}, C[2] = {0, 0};
  double scale = 0;
  // a mode of energy e and momentum k, weight x = e^(−β(e − Ωk)): its states empty (as they were) or filled (the
  // parity turned over, and e, g, k added)
  void add(double e, double k, double g, double x) {
    const double W0 = W[0], W1 = W[1], A0 = A[0], A1 = A[1], B0 = B[0], B1 = B[1], P0 = P[0], P1 = P[1], C0 = C[0], C1 = C[1];
    W[0] = W0 + x * W1; W[1] = W1 + x * W0;
    A[0] = A0 + x * (A1 + e * W1); A[1] = A1 + x * (A0 + e * W0);
    B[0] = B0 + x * (B1 + g * W1); B[1] = B1 + x * (B0 + g * W0);
    P[0] = P0 + x * (P1 + k * W1); P[1] = P1 + x * (P0 + k * W0);
    C[0] = C0 + x * (C1 + e * B1 + g * A1 + e * g * W1); C[1] = C1 + x * (C0 + e * B0 + g * A0 + e * g * W0);
    if (W[0] + W[1] > 1e200) { // (kept in range: everything over e^460)
      const double s = 1e-200;
      for (int p = 0; p < 2; p++) { W[p] *= s; A[p] *= s; B[p] *= s; P[p] *= s; C[p] *= s; }
      scale += 460.51701859880916; // ln 1e200
    }
  }
};

// a sector's modes into its split, each species times: k ∈ ℤ + a, the zero mode (a = 0) once each. A mode's
// e^(−β(ε − Ωk)) falls with |k| once k/ε > |Ω| (before, on a fast-turning massive ring, the modes along Ω come
// down toward it): the modes stop past there, once both signs are under e^(−40), or at MODES_MAX.
constexpr int MODES_MAX = 20000;
void sectorOf(Split &S, double a, int species, double mu, double beta, double omega) {
  const auto mode = [&](double k) {
    const double e = std::sqrt(mu * mu + k * k), g = e - omega * k;
    if (beta * g > 40) return false;
    const double x = fd::exp(-beta * g);
    for (int s = 0; s < species; s++) S.add(e, k, g, x);
    return true;
  };
  if (a == 0) mode(0);
  for (int j = a == 0 ? 1 : 0; j < MODES_MAX; j++) {
    const double k = a + j;
    const bool up = mode(k), down = mode(-k);
    if (!up && !down && k > std::abs(omega) * std::sqrt(mu * mu + k * k)) break;
  }
}
// the Dirac fermion's sector (b = ½ NS, 0 R) under a flux af: each |j| ∈ ℤ + b its two branches, |j| ± af, each
// with its two states ±|P| (2dcft-massive.h); j = 0 (R) its inner branch alone, the zero modes at ±af
void branchSector(Split &S, double b, double mu, double beta, double omega, double af) {
  const auto mode = [&](double k) {
    const double e = std::sqrt(mu * mu + k * k), g = e - omega * k;
    if (beta * g > 40) return false;
    S.add(e, k, g, fd::exp(-beta * g));
    return true;
  };
  for (int j = 0; j < MODES_MAX; j++) {
    const double J = b + j;
    if (J == 0) { mode(af); mode(-af); continue; }
    const bool o1 = mode(J + af), o2 = mode(-J - af), i1 = mode(J - af), i2 = mode(-J + af);
    const double k = J - af;
    if (!o1 && !o2 && !i1 && !i2 && k > std::abs(omega) * std::sqrt(mu * mu + k * k)) break;
  }
}
} // namespace

Kind kindOf(Theory t, double R) {
  if (t == ISING_THEORY) return ISING;
  if (t == CIRCLE && std::abs(R - std::sqrt(2.0)) <= DIRAC_NEAR) return DIRAC;
  return NONE;
}

Casimir casimir(double mu, double af) {
  mu = std::abs(mu);
  if (af != 0) {
    // modes at ℤ + x: E(x), x = ½ + af (NS) and af (R), from Re 1/(e^(y − iθ) − 1), θ = 2πx, written so that
    // nothing cancels near y = 0: e^(−y)(−expm1(−y) − 2 sin²(θ/2)) / (expm1(−y)² + 4 e^(−y) sin²(θ/2))
    if (mu == 0) { const auto e = [](double x) { return 0.5 * (x * x - x + 1.0 / 6); }; return {e(0.5 + af), e(af)}; }
    constexpr double h = 0.125;
    const double sn = fd::sin(PI * (0.5 + af)), sr = fd::sin(PI * af), s2n = sn * sn, s2r = sr * sr;
    double ns = 0, r = 0;
    for (int j = 1; j < 4000; j++) {
      const double u = j * h, eu = fd::exp(u), ch = 0.5 * (eu + 1 / eu), sh = 0.5 * (eu - 1 / eu);
      const double x = 2 * PI * mu * ch;
      if (x > 80) break;
      const double f = mu * mu * sh * sh, ex = fd::exp(-x), d = -fd::expm1(-x), d2 = d * d;
      ns += f * ex * (d - 2 * s2n) / (d2 + 4 * ex * s2n);
      r += f * ex * (d - 2 * s2r) / (d2 + 4 * ex * s2r);
    }
    return {2 * h * ns, 2 * h * r};
  }
  if (mu == 0) return {-1.0 / 24, 1.0 / 12};
  // q = μ cosh u: ∫ μ² sinh²u du/(e^(2πμ cosh u) ∓ 1), its integrand even in u and analytic within π/2 of the real
  // line, so the trapezoid rule's error is e^(−π²/h) (h = 1/8: e^(−79)); out to where e^(−2πμ cosh u) < e^(−80)
  constexpr double h = 0.125;
  double ns = 0, r = 0;
  for (int j = 1; j < 4000; j++) {
    const double u = j * h, eu = fd::exp(u), ch = 0.5 * (eu + 1 / eu), sh = 0.5 * (eu - 1 / eu);
    const double x = 2 * PI * mu * ch;
    if (x > 80) break;
    const double f = mu * mu * sh * sh, ex = fd::exp(-x);
    r += f / fd::expm1(x);   // 1/(e^x − 1)
    ns += f * ex / (1 + ex); // 1/(e^x + 1)
  }
  return {-2 * h * ns, 2 * h * r};
}

double gap(Kind k, double mu, const Casimir *cs) {
  const Casimir c = cs ? *cs : casimir(mu);
  const double D = c.r - c.ns, pair = 2 * std::sqrt(mu * mu + 0.25), m = std::abs(mu);
  if (k == DIRAC) return mu < 0 ? std::min(2 * D, pair) : std::min(2 * D + m, pair);
  return mu < 0 ? std::min(D, pair) : std::min(D + m, pair);
}

double cEff(Kind k, double mu) { return -12 * (k == DIRAC ? 2 : 1) * casimir(mu).ns; }

Ensemble ensemble(Kind k, double mu, double beta, double omega, const Casimir *cs, double af) {
  omega = turnable(omega);
  const int species = k == DIRAC ? 2 : 1;
  const double m = std::abs(mu);
  if (!(k == DIRAC && mu < 0)) af = 0; // (a flux on the Dirac fermion's two-vacua side alone)
  const Casimir c = cs ? *cs : casimir(mu, af);
  const double off = species * (c.r - c.ns); // the R sector's ground state over the NS vacuum
  Split ns, r;
  if (af != 0) { branchSector(ns, 0.5, m, beta, omega, af); branchSector(r, 0, m, beta, omega, af); }
  else { sectorOf(ns, 0.5, species, m, beta, omega); sectorOf(r, 0, species, m, beta, omega); }
  const int rp = mu < 0 ? 0 : 1; // the R sector's parity: odd, but even on the side of two vacua (ordered Ising, the Dirac fermion below 0)
  // the two sectors' parts, the R one shifted by its offset and e^(−β·off), on a common scale
  double W1 = ns.W[0], A1 = ns.A[0], B1 = ns.B[0], P1 = ns.P[0], C1 = ns.C[0];
  double W2 = r.W[rp], A2 = r.A[rp] + off * r.W[rp], B2 = r.B[rp] + off * r.W[rp], P2 = r.P[rp];
  double C2 = r.C[rp] + off * (r.A[rp] + r.B[rp]) + off * off * r.W[rp];
  double l1 = ns.scale, l2 = r.scale - beta * off;
  const double top = std::max(l1, l2), s1 = fd::exp(l1 - top), s2 = fd::exp(l2 - top);
  const double W = W1 * s1 + W2 * s2;
  const double A = A1 * s1 + A2 * s2, B = B1 * s1 + B2 * s2, P = P1 * s1 + P2 * s2, C = C1 * s1 + C2 * s2;
  Ensemble e;
  e.Z = W * fd::exp(top);
  e.mean = A / W;
  const double G = B / W;
  e.slope = C / W - e.mean * G;
  const double p = P / W;
  e.h = 0.5 * (e.mean + p); e.hb = 0.5 * (e.mean - p);
  return e;
}

double solveBeta(Kind k, double mu, double mean, double omega, double guess, int iterations, Ensemble *at, double tol, const Casimir *cs, const Ensemble *from, double af) {
  if (!(k == DIRAC && mu < 0)) af = 0;
  const Casimir C = cs ? *cs : casimir(mu, af);
  const double c = k == DIRAC ? 1 : 0.5, w = turnable(omega);
  // (the critical point's ⟨E⟩ → (cπ²/6β²)(1/(1 − Ω)² + 1/(1 + Ω)²) hot)
  const double cardy = PI * std::sqrt(c * (1 / ((1 - w) * (1 - w)) + 1 / ((1 + w) * (1 + w))) / (6 * mean));
  double u = fd::log(guess > 0 ? guess : cardy), lo = -50, hi = 50;
  const double target = fd::log(mean);
  Ensemble e{};
  for (int i = 0; i < std::max(iterations, 1); i++) {
    const double beta = fd::exp(u);
    e = i == 0 && from && guess > 0 ? *from : ensemble(k, mu, beta, omega, &C, af); // (the first step from the ensemble at hand)
    if (!(e.mean > 0) || !std::isfinite(e.mean)) { hi = u; u = std::max(u - 1, 0.5 * (u + lo)); continue; } // too cold to hold anything
    const double f = fd::log(e.mean) - target;
    if (f > 0) lo = u; else hi = u; // too hot: β up
    if (std::abs(f) < tol) break;
    const double d = -beta * e.slope / e.mean; // d ln⟨E⟩/d ln β
    double step = d < 0 ? -f / d : (f > 0 ? 1 : -1);
    step = std::clamp(step, -2.0, 2.0);
    double next = u + step;
    if (next <= lo || next >= hi) next = 0.5 * (lo + hi);
    u = next;
  }
  if (at) *at = e;
  return fd::exp(u);
}

// ---- Patterns ----

namespace {
Catalog build(int species, int rParity, double levelMax) {
  Catalog c;
  c.species = species; c.levelMax = levelMax;
  const int maxN = 2 * species, top2 = static_cast<int>(2 * levelMax);
  // every pattern of a sector by depth-first search over |k| (k2 = 2|k|: NS odd, R even and > 0), level in halves
  struct Raw { int ramond, zero, level2; std::vector<Occ> occ; uint32_t node; };
  std::vector<Raw> raw;
  std::vector<Occ> stack;
  c.nodes.push_back({0, 0, 0, 0}); // the root
  uint32_t at = 0;                  // the node the search is at
  for (int ramond = 0; ramond < 2; ramond++) {
    const int k0 = ramond ? 2 : 1;
    const auto rec = [&](auto &&self, int k2, int level2, int fermions) -> void {
      if (k2 > top2 - level2) {
        for (int z = 0; z <= (ramond ? species : 0); z++) {
          if ((fermions + z) % 2 != (ramond ? rParity : 0)) continue;
          raw.push_back({ramond, z, level2, stack, at});
        }
        return;
      }
      const uint32_t parent = at;
      for (int n = 0; n <= maxN && level2 + n * k2 <= top2; n++) {
        if (n) {
          stack.push_back({static_cast<uint16_t>(k2), static_cast<uint8_t>(n), static_cast<uint16_t>(5 * k2 + n)});
          c.nodes.push_back({parent, static_cast<uint16_t>(5 * k2 + n), static_cast<uint16_t>(k2), static_cast<uint8_t>(n)});
          at = static_cast<uint32_t>(c.nodes.size() - 1);
        }
        self(self, k2 + 2, level2 + n * k2, fermions + n);
        if (n) stack.pop_back();
        at = parent;
      }
    };
    rec(rec, k0, 0, 0);
  }
  // by sector, then level, each group's patterns together (the vacuum, NS at level 0 with nothing filled, left out)
  std::stable_sort(raw.begin(), raw.end(), [](const Raw &a, const Raw &b) { return a.ramond != b.ramond ? a.ramond < b.ramond : a.level2 < b.level2; });
  for (const Raw &x : raw) {
    if (!x.ramond && x.level2 == 0) continue;
    if (c.groups.empty() || c.groups.back().ramond != x.ramond || c.groups.back().level != 0.5 * x.level2)
      c.groups.push_back({static_cast<uint8_t>(x.ramond), 0.5 * x.level2, static_cast<uint32_t>(c.patterns.size()), 0});
    c.groups.back().count++;
    c.patterns.push_back({static_cast<uint32_t>(c.occ.size()), static_cast<uint8_t>(x.occ.size()), static_cast<uint8_t>(x.ramond), static_cast<uint8_t>(x.zero),
                          static_cast<uint32_t>(c.groups.size() - 1), x.node});
    c.occ.insert(c.occ.end(), x.occ.begin(), x.occ.end());
  }
  return c;
}
// The Dirac fermion's two-vacua side by branch (2dcft-massive.h): each |j| its outer and inner branch as two modes,
// q = 2·k2 (outer) and 2·k2 + 1 (inner), 0 to 2 of each's states filled; NS and R both even; groups by sector,
// level and axial charge m = C₊ − C₋ (+ z − 1 in R).
Catalog buildBranches(double levelMax) {
  Catalog c;
  c.species = 2; c.branches = true; c.levelMax = levelMax;
  const int top2 = static_cast<int>(2 * levelMax);
  struct Raw { int ramond, zero, level2, m; std::vector<Occ> occ; uint32_t node; };
  std::vector<Raw> raw;
  std::vector<Occ> stack;
  c.nodes.push_back({0, 0, 0, 0});
  uint32_t at = 0;
  const auto push = [&](int q, int n) {
    stack.push_back({static_cast<uint16_t>(q), static_cast<uint8_t>(n), static_cast<uint16_t>(5 * q + n)});
    c.nodes.push_back({at, static_cast<uint16_t>(5 * q + n), static_cast<uint16_t>(q), static_cast<uint8_t>(n)});
    at = static_cast<uint32_t>(c.nodes.size() - 1);
  };
  for (int ramond = 0; ramond < 2; ramond++) {
    const auto rec = [&](auto &&self, int k2, int level2, int fermions, int charge) -> void {
      if (k2 > top2 - level2) {
        for (int z = 0; z <= (ramond ? 2 : 0); z++) {
          if ((fermions + z) % 2) continue;
          raw.push_back({ramond, z, level2, charge + (ramond ? z - 1 : 0), stack, at});
        }
        return;
      }
      const uint32_t parent = at;
      for (int no = 0; no <= 2; no++)
        for (int ni = 0; ni <= 2; ni++) {
          if (level2 + (no + ni) * k2 > top2) continue;
          if (no) push(2 * k2, no);
          const uint32_t mid = at;
          if (ni) push(2 * k2 + 1, ni);
          self(self, k2 + 2, level2 + (no + ni) * k2, fermions + no + ni, charge + no - ni);
          if (ni) { stack.pop_back(); at = mid; }
          if (no) stack.pop_back();
          at = parent;
        }
    };
    rec(rec, ramond ? 2 : 1, 0, 0, 0);
  }
  std::stable_sort(raw.begin(), raw.end(), [](const Raw &a, const Raw &b) {
    return a.ramond != b.ramond ? a.ramond < b.ramond : a.level2 != b.level2 ? a.level2 < b.level2 : a.m < b.m;
  });
  for (const Raw &x : raw) {
    if (!x.ramond && x.level2 == 0) continue;
    const Group *G = c.groups.empty() ? nullptr : &c.groups.back();
    if (!G || G->ramond != x.ramond || G->level != 0.5 * x.level2 || G->m != x.m)
      c.groups.push_back({static_cast<uint8_t>(x.ramond), 0.5 * x.level2, static_cast<uint32_t>(c.patterns.size()), 0, x.m});
    c.groups.back().count++;
    c.patterns.push_back({static_cast<uint32_t>(c.occ.size()), static_cast<uint8_t>(x.occ.size()), static_cast<uint8_t>(x.ramond), static_cast<uint8_t>(x.zero),
                          static_cast<uint32_t>(c.groups.size() - 1), x.node});
    c.occ.insert(c.occ.end(), x.occ.begin(), x.occ.end());
  }
  return c;
}
} // namespace

const Catalog &catalog(Kind k, double mu) {
  static const Catalog disordered = build(1, 1, LEVEL_ISING), ordered = build(1, 0, LEVEL_ISING), dirac = build(2, 1, LEVEL_DIRAC), vacua = buildBranches(LEVEL_VACUA);
  if (k == DIRAC) return mu < 0 ? vacua : dirac;
  return mu < 0 ? ordered : disordered;
}

void Tables::reserve() {
  const int most = std::max(2 * (static_cast<int>(std::max(LEVEL_ISING, LEVEL_DIRAC)) + 1) + 1, 2 * (2 * (static_cast<int>(LEVEL_VACUA) + 1) + 1));
  for (std::vector<double> *v : {&eps, &rho, &lead, &e1}) v->reserve(most);
  w.reserve(5 * most);
  std::size_t n = 0, nodes = 0;
  for (const Catalog *c : {&catalog(ISING, 1), &catalog(ISING, -1), &catalog(DIRAC, 1), &catalog(DIRAC, -1)}) { n = std::max(n, c->patterns.size()); nodes = std::max(nodes, c->nodes.size()); }
  energy.reserve(n);
  merged.reserve(n);
  nodeE.reserve(nodes); nodeW.reserve(nodes);
}

void Tables::build(const Catalog &c, double m, double b, double om, const Casimir &cs, double merge, double flux) {
  if (!c.branches) flux = 0;
  const bool moved = &c != cat || m != mu || flux != af || eps.empty();
  cat = &c; species = c.species; mu = m; beta = b; omega = turnable(om); af = flux;
  kmax = static_cast<int>(c.levelMax) + 1;
  offR = species * (cs.r - cs.ns);
  const double am = std::abs(mu), bo = beta * std::abs(omega);
  const double r0 = fd::exp(-beta * offR);
  if (c.branches) { // the zero modes at ±a_f
    zeroE = std::sqrt(am * am + af * af);
    const double l = fd::exp(-beta * (zeroE - std::abs(omega) * af)), q = fd::exp(-beta * zeroE);
    zeroRho = fd::exp(-2 * bo * af);
    zeroW[0] = r0; zeroW[1] = r0 * l * (1 + zeroRho); zeroW[2] = r0 * q * q;
  } else {
    const double z1 = fd::exp(-beta * am);
    zeroE = am; zeroRho = 1;
    zeroW[0] = r0; zeroW[1] = r0 * species * z1; zeroW[2] = species == 2 ? r0 * z1 * z1 : 0;
  }
  const int n2 = c.branches ? 2 * (2 * kmax + 1) : 2 * kmax + 1, first = c.branches ? 2 : 1;
  if (moved) {
    eps.assign(n2, 0);
    for (int k2 = first; k2 < n2; k2++) { const double k = momentumOf(k2); eps[k2] = std::sqrt(am * am + k * k); }
  }
  w.assign(5 * n2, 0); rho.assign(n2, 1); lead.assign(n2, 1); e1.assign(n2, 1);
  for (int k2 = first; k2 < n2; k2++) {
    const double k = momentumOf(k2), e = eps[k2];
    // ρ = e^(−2β|Ω|k): a state of momentum against Ω's sign, over one along it
    const double r = fd::exp(-2 * bo * k), l = fd::exp(-beta * (e - std::abs(omega) * k)), q = fd::exp(-beta * e);
    rho[k2] = r; lead[k2] = l; e1[k2] = q;
    double *x = &w[5 * k2];
    x[0] = 1;
    if (species == 1 || c.branches) {
      x[1] = l * (1 + r);      // ±k (by branch: ±|P|)
      x[2] = q * q;            // both: momentum 0
    } else {
      x[1] = 2 * l * (1 + r);  // ±k, either Majorana
      x[2] = l * l * (1 + r * r) + 4 * q * q; // ±2k once each, 0 four ways
      x[3] = 2 * l * q * q * (1 + r);
      x[4] = q * q * q * q;
    }
  }
  const std::size_t nn = c.nodes.size();
  nodeW.resize(nn);
  nodeW[0] = 1;
  for (std::size_t i = 1; i < nn; i++) nodeW[i] = nodeW[c.nodes[i].parent] * w[c.nodes[i].at];
  if (moved) {
    nodeE.resize(nn);
    nodeE[0] = 0;
    for (std::size_t i = 1; i < nn; i++) nodeE[i] = nodeE[c.nodes[i].parent] + c.nodes[i].n * eps[c.nodes[i].k2];
    energy.resize(c.patterns.size());
    for (std::size_t p = 0; p < c.patterns.size(); p++) { const Pattern &P = c.patterns[p]; energy[p] = nodeE[P.node] + (P.ramond ? offR + P.zero * zeroE : 0); }
    merged.resize(c.groups.size());
    for (std::size_t g = 0; g < c.groups.size(); g++) {
      const Group &G = c.groups[g];
      double lo = energy[G.first], hi = lo;
      for (uint32_t p = G.first; p < G.first + G.count; p++) { lo = std::min(lo, energy[p]); hi = std::max(hi, energy[p]); }
      merged[g] = hi - lo <= merge * lo;
    }
  }
}

void crossTables(const Tables &T, double theta, double *xr, double *xi) {
  const bool br = T.cat && T.cat->branches;
  const int n2 = br ? 2 * (2 * T.kmax + 1) : 2 * T.kmax + 1;
  const double sg = T.omega < 0 ? -1 : 1;
  for (int j = 0; j < 5 * n2; j++) { xr[j] = 1; xi[j] = 0; }
  if (br) {
    // each branch's ±|P| (n = 1), the one along Ω weighing 1 and the other ρ; both (n = 2) momentum 0; the zero modes'
    // ±a_f at z = 1 (z = 2: 0)
    const double r0 = T.zeroRho;
    xr[1] = fd::cos(theta * T.af); xi[1] = sg * fd::sin(theta * T.af) * (1 - r0) / (1 + r0);
    for (int q = 2; q < n2; q++) {
      const double k = T.momentumOf(q), r = T.rho[q];
      xr[5 * q + 1] = fd::cos(theta * k); xi[5 * q + 1] = sg * fd::sin(theta * k) * (1 - r) / (1 + r);
    }
    return;
  }
  for (int k2 = 1; k2 < n2; k2++) {
    const double k = 0.5 * k2, c1 = fd::cos(theta * k), s1 = fd::sin(theta * k), r = T.rho[k2];
    double *a = xr + 5 * k2, *b = xi + 5 * k2;
    // ±k (n = 1, and the Dirac fermion's 3), the one along Ω weighing 1 and the other ρ
    a[1] = c1; b[1] = sg * s1 * (1 - r) / (1 + r);
    if (T.species == 2) {
      a[3] = a[1]; b[3] = b[1];
      // its n = 2: ±2k once each, 0 four times
      const double p = T.lead[k2] * T.lead[k2], z = 4 * T.e1[k2] * T.e1[k2], all = p * (1 + r * r) + z, c2 = c1 * c1 - s1 * s1, s2 = 2 * s1 * c1;
      a[2] = (p * (1 + r * r) * c2 + z) / all; b[2] = sg * p * (1 - r * r) * s2 / all;
    }
  }
}

double patternEnergy(const Catalog &c, const Tables &T, const Pattern &p) {
  double e = p.ramond ? T.offR + p.zero * T.zeroE : 0;
  for (uint32_t i = p.first; i < p.first + p.count; i++) e += c.occ[i].n * T.eps[c.occ[i].k2];
  return e;
}


double patternCount(const Catalog &c, const Pattern &p) {
  static const double ising[3] = {1, 2, 1}, dirac[5] = {1, 4, 6, 4, 1}, zeros[2][3] = {{1, 1, 0}, {1, 2, 1}};
  double n = p.ramond ? zeros[c.species - 1][p.zero] : 1;
  for (uint32_t i = p.first; i < p.first + p.count; i++) n *= c.species == 1 || c.branches ? ising[c.occ[i].n] : dirac[c.occ[i].n];
  return n;
}

void nodeCross(const Catalog &c, const double *xr, const double *xi, double *re, double *im) {
  re[0] = 1; im[0] = 0;
  for (std::size_t i = 1; i < c.nodes.size(); i++) {
    const Node &N = c.nodes[i];
    const double a = re[N.parent], b = im[N.parent], x = xr[N.at], y = xi[N.at];
    re[i] = a * x - b * y; im[i] = a * y + b * x;
  }
}

void patternCross(const Catalog &c, const double *xr, const double *xi, const Pattern &p, double &re, double &im) {
  re = 1; im = 0;
  for (uint32_t i = p.first; i < p.first + p.count; i++) {
    const int j = c.occ[i].at;
    const double r2 = re * xr[j] - im * xi[j], i2 = re * xi[j] + im * xr[j];
    re = r2; im = i2;
  }
  zeroCross(c, xr, xi, p, re, im);
}

} // namespace forte::cft::massive
