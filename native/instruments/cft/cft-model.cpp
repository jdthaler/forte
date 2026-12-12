// cft-model.cpp — the c = 1 catalog's spectra, and a ring of it in equilibrium (cft-model.h).

#include "cft-model.h"

#include <algorithm>
#include <cmath>
#include <map>
#include <vector>

#include "cft-minimal.h"

#include "forte/fdlibm.h"

namespace forte::cft {

namespace fd = forte::fdlibm;

namespace {

constexpr double TAU_ = 6.283185307179586476925286766559;

struct Tables {
  double p[MAX_LEVEL + 1], p2[MAX_LEVEL + 1];
  Tables() {
    // Euler's partitions by the coin-change recursion: p(k) ways to write k as a sum of parts
    std::fill(p, p + MAX_LEVEL + 1, 0.0);
    p[0] = 1;
    for (int part = 1; part <= MAX_LEVEL; part++)
      for (int k = part; k <= MAX_LEVEL; k++) p[k] += p[k - part];
    for (int N = 0; N <= MAX_LEVEL; N++) {
      double s = 0;
      for (int k = 0; k <= N; k++) s += p[k] * p[N - k];
      p2[N] = s;
    }
  }
};
const Tables &tables() { static const Tables t; return t; }

// The primaries of the circle at radius r with Δ ≤ D: f(m, n, h, h̄).
template <class F> void lattice(double r, double D, F f) {
  const double s = std::sqrt(2 * D);
  const int M = static_cast<int>(std::floor(r * s)), N = static_cast<int>(std::floor(s / r));
  for (int m = -M; m <= M; m++) {
    for (int n = -N; n <= N; n++) {
      const double a = m / r, b = n * r, h = (a + b) * (a + b) / 4, hb = (a - b) * (a - b) / 4;
      if (h + hb <= D * (1 + 1e-12)) f(m, n, h, hb);
    }
  }
}

bool near(double a, double b) { return std::abs(a - b) <= 1e-9 * (1 + std::abs(a)); }

} // namespace

double dual(double R) { return R >= 1 ? R : 1 / R; }

bool isMinimal(Theory t) { return minimal::is(t); }
int minimalM(Theory t) { return isMinimal(t) ? minimal::mOf(t) : 0; }
char minimalSeries(Theory t) { return isMinimal(t) ? minimal::seriesOf(t) : 0; }
double centralCharge(Theory t) { return isMinimal(t) ? minimal::c(t) : 1; }

namespace {
// A minimal model's dimensions are whole numbers over 4m(m + 1) (h = (x² − 1)/4pp′): keyed so, states
// of one Δ (and one spin) meet exactly
long long den(Theory t) { const long long m = minimal::mOf(t); return 4 * m * (m + 1); }
long long keyOf(double x, long long d) { return std::llround(x * d); }
// every state of the minimal model up to Δ ≤ D: f(h, h̄, count), one call per primary pair and levels
template <class F> void minimalStatesDo(Theory t, double D, F f) {
  for (const minimal::Pair &P : minimal::pairs(t)) {
    const double ha = minimal::h(t, P.a), hb = minimal::h(t, P.b);
    for (int N = 0; ha + hb + N <= D * (1 + 1e-12) && N <= MAX_LEVEL; N++) {
      const double da = minimal::level(t, P.a, N);
      if (da == 0) continue;
      for (int M = 0; ha + hb + N + M <= D * (1 + 1e-12) && M <= MAX_LEVEL; M++) {
        const double db = minimal::level(t, P.b, M);
        if (db != 0) f(ha + N, hb + M, P.mult * da * db);
      }
    }
  }
}
} // namespace

bool probeExists(Probe p, Theory t) {
  if (p == MODULUS) return !isMinimal(t);
  if (p == QUENCH) return quenchable(t);
  return true;
}

int parts(Theory t, double R, Part *o) {
  switch (t) {
    case CIRCLE: o[0] = {dual(R), 1}; return 1;
    case ORBIFOLD: o[0] = {dual(R), 0.5}; o[1] = {2, 1}; o[2] = {1, -0.5}; return 3;
    case TETRAHEDRAL: o[0] = {1, -0.5}; o[1] = {2, 0.5}; o[2] = {3, 1}; return 3;
    case OCTAHEDRAL: o[0] = {1, -0.5}; o[1] = {2, 0.5}; o[2] = {3, 0.5}; o[3] = {4, 0.5}; return 4;
    case ICOSAHEDRAL: o[0] = {1, -0.5}; o[1] = {2, 0.5}; o[2] = {3, 0.5}; o[3] = {5, 0.5}; return 4;
  }
  return 0;
}

double partitions(int k) { return k < 0 || k > MAX_LEVEL ? 0 : tables().p[k]; }
double partitions2(int N) { return N < 0 || N > MAX_LEVEL ? 0 : tables().p2[N]; }

int spectrum(Theory t, double R, double deltaMax, Line *out, int max) {
  if (isMinimal(t)) {
    const long long d = den(t);
    std::map<long long, double> by;
    minimalStatesDo(t, std::min(deltaMax, static_cast<double>(MAX_LEVEL)), [&](double h, double hb, double c) { by[keyOf(h + hb, d)] += c; });
    int k = 0;
    for (const auto &[key, c] : by) { if (k < max) out[k] = {static_cast<double>(key) / d, c}; k++; }
    return std::min(k, max);
  }
  Part ps[MAX_PARTS];
  const int np = parts(t, R, ps);
  const double D = std::min(deltaMax, static_cast<double>(MAX_LEVEL));
  std::vector<Line> all;
  for (int i = 0; i < np; i++) {
    const Part P = ps[i];
    lattice(P.radius, D, [&](int, int, double h, double hb) {
      const double d = h + hb;
      for (int N = 0; d + N <= D * (1 + 1e-12); N++) all.push_back({d + N, P.weight * partitions2(N)});
    });
  }
  std::stable_sort(all.begin(), all.end(), [](const Line &a, const Line &b) { return a.delta < b.delta; });
  int k = 0;
  for (std::size_t i = 0; i < all.size();) {
    Line l = all[i++];
    while (i < all.size() && near(all[i].delta, l.delta)) l.count += all[i++].count;
    if (std::abs(l.count) < 1e-6) continue; // the ±1/2's of the isolated theories cancel exactly
    if (k < max) out[k] = l;
    k++;
  }
  return std::min(k, max);
}

int states(Theory t, double R, double deltaMax, State *out, int max) {
  if (isMinimal(t)) {
    const long long d = den(t);
    std::map<std::pair<long long, long long>, double> by; // (Δ, h) keys: in increasing Δ, then h
    minimalStatesDo(t, std::min(deltaMax, static_cast<double>(MAX_LEVEL)), [&](double h, double hb, double c) { by[{keyOf(h + hb, d), keyOf(h, d)}] += c; });
    int k = 0;
    for (const auto &[key, c] : by) {
      const double h = static_cast<double>(key.second) / d, hb = static_cast<double>(key.first - key.second) / d;
      if (k < max) out[k] = {h, hb, c};
      k++;
    }
    return std::min(k, max);
  }
  Part ps[MAX_PARTS];
  const int np = parts(t, R, ps);
  const double D = std::min(deltaMax, static_cast<double>(MAX_LEVEL));
  std::vector<State> all;
  for (int i = 0; i < np; i++) {
    const Part P = ps[i];
    lattice(P.radius, D, [&](int, int, double h, double hb) {
      for (int a = 0; h + hb + a <= D * (1 + 1e-12); a++)
        for (int b = 0; h + hb + a + b <= D * (1 + 1e-12); b++)
          all.push_back({h + a, hb + b, P.weight * partitions(a) * partitions(b)});
    });
  }
  // sort by Δ, then h; equal pairs merge
  std::stable_sort(all.begin(), all.end(), [](const State &a, const State &b) {
    const double da = a.h + a.hb, db = b.h + b.hb;
    return near(da, db) ? (near(a.h, b.h) ? false : a.h < b.h) : da < db;
  });
  int k = 0;
  for (std::size_t i = 0; i < all.size();) {
    State s = all[i];
    std::size_t j = i + 1;
    // gather every entry with the same (h, h̄) in this run of equal Δ
    std::vector<char> used;
    while (j < all.size() && near(all[j].h + all[j].hb, s.h + s.hb)) j++;
    used.assign(j - i, 0);
    for (std::size_t a = i; a < j; a++) {
      if (used[a - i]) continue;
      State m = all[a];
      used[a - i] = 1;
      for (std::size_t b = a + 1; b < j; b++)
        if (!used[b - i] && near(all[b].h, m.h) && near(all[b].hb, m.hb)) { m.count += all[b].count; used[b - i] = 1; }
      if (std::abs(m.count) < 1e-6) continue;
      if (k < max) out[k] = m;
      k++;
    }
    i = j;
  }
  return std::min(k, max);
}

double gap(Theory t, double R) {
  Line ls[64];
  const int n = spectrum(t, R, 1.01, ls, 64);
  for (int i = 0; i < n; i++)
    if (ls[i].delta > 1e-9) return ls[i].delta;
  return 1;
}

double partition(Theory t, double R, double tau1, double tau2) {
  if (isMinimal(t)) {
    // Z = Σ mult χ_a(τ) conj(χ_b(τ)), the characters with their q^(h − c/24)
    std::vector<std::complex<double>> chi(minimal::labels(t));
    for (int a = 0; a < minimal::labels(t); a++) chi[a] = minimal::character(t, a, tau1, tau2);
    double z = 0;
    for (const minimal::Pair &P : minimal::pairs(t)) z += P.mult * (chi[P.a] * std::conj(chi[P.b])).real();
    return z;
  }
  Part ps[MAX_PARTS];
  const int np = parts(t, R, ps);
  // |η|² = |q|^(1/12) Π |1 − q^k|²
  const double aq = fd::exp(-TAU_ * tau2);
  double eta2 = fd::exp(-TAU_ * tau2 / 12), qk = 1;
  for (int k = 1; k < 100000; k++) {
    qk *= aq;
    if (qk < 1e-20) break;
    eta2 *= 1 - 2 * qk * fd::cos(TAU_ * k * tau1) + qk * qk;
  }
  const double D = 48 / (TAU_ * tau2) + 1; // e^(−2πτ2Δ) < e^(−48) past it
  double z = 0;
  for (int i = 0; i < np; i++) {
    double s = 0;
    lattice(ps[i].radius, D, [&](int m, int n, double h, double hb) {
      s += fd::cos(TAU_ * tau1 * m * n) * fd::exp(-TAU_ * tau2 * (h + hb));
    });
    z += ps[i].weight * s;
  }
  return z / eta2;
}

double gapOf(Theory t, double R) {
  if (isMinimal(t)) return minimal::gap(t);
  const double r2 = R * R, lightest = std::min(1 / (2 * r2), r2 / 2); // a unit of momentum or of winding
  switch (t) {
    case CIRCLE: return lightest;
    case ORBIFOLD: return std::min(lightest, 1.0 / 8); // or the twist fields σ, (1/16, 1/16)
    case TETRAHEDRAL: return 1.0 / 18;
    case OCTAHEDRAL: return 1.0 / 32;
    case ICOSAHEDRAL: return 1.0 / 50;
  }
  return 1;
}

// ---- The ring, hot ----

namespace {

constexpr double BETA_MIN = 0.01, BETA_MAX = 1e7; // past these the ring is hotter or colder than anything it plays

// Θ(x) = Σ_m e^(−x m²) and its two moments, Σ m² e^(−x m²) and Σ m⁴ e^(−x m²), over all m.
// e^(−x m²) by recurrence, e^(−x(m+1)²) = e^(−x m²)·e^(−x(2m+1)): one exp each.
struct Theta { double t0, t1, t2; };
Theta theta(double x) {
  const double r = fd::exp(-x), r2 = r * r;
  double term = 1, step = r, t0 = 1, t1 = 0, t2 = 0; // term = e^(−x m²), step = e^(−x(2m+1))
  for (int m = 1; m < 20000; m++) {
    term *= step; step *= r2;
    if (term < 1e-19 * t0) break;
    const double m2 = static_cast<double>(m) * m;
    t0 += 2 * term; t1 += 2 * m2 * term; t2 += 2 * m2 * m2 * term;
  }
  return {t0, t1, t2};
}

// One chiral boson's oscillators at inverse temperature b: Π(1 − u_k), ⟨level⟩ = Σ k u/(1 − u) and
// its variance Σ k² u/(1 − u)², u_k = e^(−bk).
struct Chiral { double prod, mean, var; };
Chiral chiral(double b) {
  const double q = fd::exp(-b);
  double u = 1, prod = 1, mean = 0, var = 0;
  for (int k = 1; k < 100000; k++) {
    u *= q;
    if (u < 1e-19) break;
    const double w = u / (1 - u);
    prod *= 1 - u; mean += k * w; var += static_cast<double>(k) * k * w / (1 - u);
  }
  return {prod, mean, var};
}

// A circle's lattice turning: the sums over (m, n) of e^(−β(A m² + B n² − Ω mn)) (A = 1/2r², B = r²/2)
// and of h, h̄ and their products with it, h = (m/r + nr)²/4, h̄ = (m/r − nr)²/4. Each term is at
// most e^(−β(1−|Ω|)(A m² + B n²)) (since |mn| ≤ A m² + B n²), which bounds the ranges.
struct Lattice { double s, h, hb, hh, hhb, hbhb; };
Lattice turning(double r, double beta, double omega) {
  const double A = 1 / (2 * r * r), B = r * r / 2;
  // each row (one m) peaks at n* = Ωm/2B, at e^(−βAm²(1 − Ω²)), and falls as e^(−βB(n − n*)²) on
  // either side: summed outward from the peak, every step's ratio is under 1
  const int M = static_cast<int>(std::sqrt(46 / (beta * A * (1 - omega * omega)))) + 1;
  const int N = static_cast<int>(std::sqrt(46 / (beta * B))) + 2;
  const double eB2 = fd::exp(-2 * beta * B);
  Lattice L{0, 0, 0, 0, 0, 0};
  auto add = [&](int m, int n, double w) {
    const double pl = m / r + n * r, pr = m / r - n * r, h = pl * pl / 4, hb = pr * pr / 4;
    L.s += w; L.h += w * h; L.hb += w * hb; L.hh += w * h * h; L.hhb += w * h * hb; L.hbhb += w * hb * hb;
  };
  for (int m = -M; m <= M; m++) {
    const int n0 = static_cast<int>(std::lround(omega * m / (2 * B)));
    const double w0 = fd::exp(-beta * (A * m * m + B * n0 * n0 - omega * m * n0));
    add(m, n0, w0);
    double w = w0, ratio = fd::exp(-beta * (B * (2 * n0 + 1) - omega * m)); // up: n → n + 1
    for (int n = n0 + 1; n <= n0 + N; n++) { w *= ratio; ratio *= eB2; add(m, n, w); }
    w = w0; ratio = fd::exp(-beta * (B * (1 - 2 * n0) + omega * m));          // down: n → n − 1
    for (int n = n0 - 1; n >= n0 - N; n--) { w *= ratio; ratio *= eB2; add(m, n, w); }
  }
  return L;
}

} // namespace

Ensemble ensemble(Theory t, double R, double beta, double omega) {
  if (isMinimal(t)) {
    // Z = Σ mult χ_a(β(1 − Ω)) χ_b(β(1 + Ω)): each pair's h and h̄ from its two characters
    // (each side's characters scaled by its own e^(−lnScale), so that a very hot side's do not overflow
    // its moments; Z is unscaled at the end)
    minimal::Chi L[minimal::MAX_LABELS], Rt[minimal::MAX_LABELS];
    const double bl = beta * (1 - omega), br = beta * (1 + omega);
    double sl = 0, sr = 0;
    minimal::characters(t, bl, L, &sl);
    const minimal::Chi *Rc = L;
    sr = sl;
    if (omega != 0) { minimal::characters(t, br, Rt, &sr); Rc = Rt; }
    double Z = 0, H = 0, HB = 0, H2 = 0, HB2 = 0, HHB = 0;
    for (const minimal::Pair &P : minimal::pairs(t)) {
      const minimal::Chi &a = L[P.a], &b = Rc[P.b];
      const double w = P.mult * a.v * b.v;
      Z += w; H += w * a.x; HB += w * b.x; H2 += w * a.x2; HB2 += w * b.x2; HHB += w * a.x * b.x;
    }
    const double h = H / Z, hb = HB / Z, vh = H2 / Z - h * h, vhb = HB2 / Z - hb * hb, cov = HHB / Z - h * hb;
    return {Z * fd::exp(sl + sr), h + hb, (1 - omega) * (vh + cov) + (1 + omega) * (cov + vhb), h, hb, 0, 0, 0};
  }
  Part ps[MAX_PARTS];
  const int np = parts(t, R, ps);
  if (omega == 0) {
    // not turning: both chiral halves alike, and each lattice a product of two theta functions
    const Chiral c = chiral(beta);
    double S = 0, S1 = 0, S2 = 0;
    for (int i = 0; i < np; i++) {
      const double r2 = ps[i].radius * ps[i].radius, A = 1 / (2 * r2), B = r2 / 2;
      const Theta a = theta(A * beta), b = theta(B * beta);
      S += ps[i].weight * a.t0 * b.t0;
      S1 -= ps[i].weight * (A * a.t1 * b.t0 + B * a.t0 * b.t1);
      S2 += ps[i].weight * (A * A * a.t2 * b.t0 + 2 * A * B * a.t1 * b.t1 + B * B * a.t0 * b.t2);
    }
    const double s1 = S1 / S;
    // the lattice's ⟨h h̄⟩: h h̄ = (A m² − B n²)², so its mean is A²⟨m⁴⟩ − 2AB⟨m²n²⟩ + B²⟨n⁴⟩
    double HH = 0;
    for (int i = 0; i < np; i++) {
      const double r2 = ps[i].radius * ps[i].radius, A = 1 / (2 * r2), B = r2 / 2;
      const Theta a = theta(A * beta), b = theta(B * beta);
      HH += ps[i].weight * (A * A * a.t2 * b.t0 - 2 * A * B * a.t1 * b.t1 + B * B * a.t0 * b.t2) / 4;
    }
    const double mean = 2 * c.mean - s1;
    return {S / (c.prod * c.prod), mean, 2 * c.var + S2 / S - s1 * s1, mean / 2, mean / 2, -s1 / 2, -s1 / 2, HH / S};
  }
  // turning: the left movers at β(1 − Ω), the right movers at β(1 + Ω)
  const double bl = beta * (1 - omega), br = beta * (1 + omega);
  const Chiral cl = chiral(bl), cr = chiral(br);
  Lattice L{0, 0, 0, 0, 0, 0};
  for (int i = 0; i < np; i++) {
    const Lattice l = turning(ps[i].radius, beta, omega);
    const double w = ps[i].weight;
    L.s += w * l.s; L.h += w * l.h; L.hb += w * l.hb; L.hh += w * l.hh; L.hhb += w * l.hhb; L.hbhb += w * l.hbhb;
  }
  const double h = L.h / L.s, hb = L.hb / L.s;
  const double vh = cl.var + L.hh / L.s - h * h, vhb = cr.var + L.hbhb / L.s - hb * hb, cov = L.hhb / L.s - h * hb;
  // −∂⟨Δ⟩/∂β = Cov(Δ, (1 − Ω)h + (1 + Ω)h̄)
  return {L.s / (cl.prod * cr.prod), cl.mean + cr.mean + h + hb, (1 - omega) * (vh + cov) + (1 + omega) * (cov + vhb),
          cl.mean + h, cr.mean + hb, h, hb, L.hhb / L.s};
}

double solveBeta(Theory t, double R, double mean, double omega, double guess, int iterations, Ensemble *at) {
  if (!(mean > 0)) { if (at) *at = ensemble(t, R, BETA_MAX, omega); return BETA_MAX; }
  // Newton on u = ln β for g(u) = ln⟨Δ⟩ − ln mean, which falls as β grows: g′ = −β·slope/⟨Δ⟩. Kept
  // inside the bracket it has narrowed to (halved when a step would leave it).
  double lo = fd::log(BETA_MIN), hi = fd::log(BETA_MAX);
  double u = fd::log(std::clamp(guess > 0 ? guess : 1 / mean, BETA_MIN, BETA_MAX));
  const double target = fd::log(mean);
  Ensemble e{};
  for (int i = 0; i <= iterations; i++) {
    const double b = fd::exp(u);
    e = ensemble(t, R, b, omega);
    const double g = fd::log(e.mean) - target;
    if (std::abs(g) < 1e-12 || i == iterations) break;
    if (!(g <= 0)) lo = u; else hi = u; // too hot (or overflowed): β must grow
    const double slope = -b * e.slope / e.mean;
    double next = slope < 0 ? u - g / slope : 0.5 * (lo + hi);
    next = std::clamp(next, u - 2, u + 2);
    if (!(next > lo && next < hi)) next = 0.5 * (lo + hi);
    u = next;
  }
  if (at) *at = e;
  return fd::exp(u);
}

// ---- Probes ----

namespace {

constexpr int KO = 96;            // oscillator modes and levels a probe's sums go to (D ≤ 64, and room for the hot ring's emission)
constexpr int NB = 96;            // a chiral half's levels, −NB … NB
constexpr int RAW = 32768;        // lines before they merge
constexpr double TINY = 1e-300;
constexpr double SMALL = 1e-18;   // a weight under this (of the whole) is no line

bool coldBeta(double beta) { return !(beta > 0) || !(beta < 1e290); }

// n_k = 1/(e^(bk) − 1), the Bose occupation of a chiral boson's k-th mode at inverse temperature b
double bose(double b, int k) { return 1 / fd::expm1(b * k); }

struct Cx { double re, im; };

// Lines at whole w, taken (w > 0) and given (w < 0), and the rest at w = 0.
struct Bins {
  double pa[65] = {}, pe[65] = {}, xa[65][2] = {}, xe[65][2] = {}, dc[2] = {};
  // a transition of weight P to w (taken: w > 0), its spin s, at the second pickup's e^(isθ) = e
  void add(int w, double P, Cx e) {
    if (w > 0) { pa[w] += P; xa[w][0] += P * e.re; xa[w][1] += P * e.im; }
    else if (w < 0) { pe[-w] += P; xe[-w][0] += P * e.re; xe[-w][1] -= P * e.im; } // given: its spin from the ring giving it, −s
    else { dc[0] += P * e.re; dc[1] += P * e.im; }
  }
  int out(int D, ProbeLine *o) const {
    int n = 0;
    for (int k = 1; k <= D; k++) {
      if (!(pa[k] + pe[k] > 0)) continue;
      o[n++] = {static_cast<uint32_t>(k), static_cast<double>(k), pa[k], pe[k], xa[k][0], xa[k][1], xe[k][0], xe[k][1]};
    }
    return n;
  }
};

// A cold ring probed by a scalar primary of weights (h, h): its conformal family, lines at 2h + N
// with weights Σ_{a+b=N} c_a c_b, c_a = (2h)_a/a!, spins a − b.
int coldFamily(double h, double D, double theta, ProbeLine *o) {
  double c[KO + 1];
  c[0] = 1;
  for (int a = 1; a <= KO; a++) c[a] = c[a - 1] * (2 * h + a - 1) / a;
  int n = 0;
  for (int N = 0; N <= KO && 2 * h + N <= D * (1 + 1e-12); N++) {
    double P = 0, xr = 0, xi = 0;
    for (int a = 0; a <= N; a++) {
      const double w = c[a] * c[N - a], s = (2 * a - N) * theta;
      P += w; xr += w * fd::cos(s); xi += w * fd::sin(s);
    }
    o[n++] = {static_cast<uint32_t>(N), 2 * h + N, P, 0, xr, xi, 0, 0};
  }
  return n;
}

// T + T̄: Virasoro modes, from ⟨h⟩ and ⟨h̄⟩ and the movers' temperatures (b ≤ 0: cold), at central charge c:
// ⟨[L_k, L_−k]⟩ = 2k⟨h⟩ + c(k³ − k)/12.
int energyLines(double hL, double hR, double bL, double bR, double D, double theta, ProbeLine *o, double c = 1) {
  int n = 0;
  for (int k = 1; k <= static_cast<int>(D + 1e-9); k++) {
    const double vac = c * (static_cast<double>(k) * k * k - k) / 12;
    const double AL = 2 * k * hL + vac, AR = 2 * k * hR + vac;
    const double qL = bL > 0 ? fd::exp(-bL * k) : 0, qR = bR > 0 ? fd::exp(-bR * k) : 0;
    const double paL = bL > 0 ? AL / -fd::expm1(-bL * k) : AL, paR = bR > 0 ? AR / -fd::expm1(-bR * k) : AR;
    const double peL = paL * qL, peR = paR * qR;
    if (!(paL + paR > 0)) continue;
    const double cs = fd::cos(k * theta), sn = fd::sin(k * theta);
    // the left movers' lines carry spin +k (taken or given: the ring gives back what L_k takes), the right movers' −k
    o[n++] = {static_cast<uint32_t>(k), static_cast<double>(k), paL + paR, peL + peR,
              (paL + paR) * cs, (paL - paR) * sn, (peL + peR) * cs, (peL - peR) * sn};
  }
  return n;
}

// The modulus on a hot circle: ∂X∂̄X = (α_0 + oscillators)(ᾱ_0 + oscillators), α_0² = 2h of the lattice.
// One chiral current's correlator without its zero mode, O(t) = Σ_k k[(1 + n_k) e^(−ikt) + n_k e^(ikt)]:
// a line at a ≠ 0 (taken a > 0, given a < 0) of weight |a|(1 + n_a) or |a| n_|a|, spin ±a.
int modulusLines(double R, double beta, double omega, double D, double theta, ProbeLine *o, double *dc) {
  const Ensemble e = ensemble(CIRCLE, R, beta, omega);
  const double bL = beta * (1 - omega), bR = beta * (1 + omega);
  double OL[2 * KO + 1], OR[2 * KO + 1];
  for (int k = 1; k <= KO; k++) {
    const double nL = bose(bL, k), nR = bose(bR, k);
    OL[KO + k] = k * (1 + nL); OL[KO - k] = k * nL;
    OR[KO + k] = k * (1 + nR); OR[KO - k] = k * nR;
  }
  OL[KO] = OR[KO] = 0;
  Cx es[4 * KO + 1];
  for (int s = -2 * KO; s <= 2 * KO; s++) es[s + 2 * KO] = {fd::cos(s * theta), fd::sin(s * theta)};
  auto E = [&](int s) { return es[s + 2 * KO]; };
  Bins B;
  const int Dw = static_cast<int>(D + 1e-9);
  // ⟨α_0² ᾱ_0²⟩, the mean square: no line
  B.add(0, 4 * e.lhhb, {1, 0});
  for (int a = -KO; a <= KO; a++) {
    if (a == 0) continue;
    // the zero mode of one side with the other's oscillators: 2⟨h̄⟩ O_L(t) + 2⟨h⟩ O_R(t)
    if (std::abs(a) <= Dw) {
      B.add(a, 2 * e.lhb * OL[KO + a], E(a));   // left: spin a
      B.add(a, 2 * e.lh * OR[KO + a], E(-a));   // right: spin −a
    }
    // both sides' oscillators: O_L(t) O_R(t)
    const int bmin = std::max(-KO, -Dw - a), bmax = std::min(KO, Dw - a);
    for (int b = bmin; b <= bmax; b++) {
      if (b == 0) continue;
      B.add(a + b, OL[KO + a] * OR[KO + b], E(a - b));
    }
  }
  if (dc) { dc[0] = B.dc[0]; dc[1] = B.dc[1]; }
  return B.out(Dw, o);
}

// The oscillators of cos(X/r)'s two chiral halves (weight H each) in their ensembles at inverse
// temperatures bL and bR (> 0), by their generating functions on FFT_N points t = 2πj/FFT_N: each
// half's, Σ_N P(N) e^(−iNt), is the vacuum's (1 − e^(−it))^(−2H) = Σ_N (2H)_N/N! e^(−iNt) (to N ≤ NB)
// times each mode's thermal factor exp(x_k(e^(−ikt) + e^(ikt) − 2)), x_k = 2H n_k/k (as many quanta
// of k taken as given, each a Poisson count of mean x_k). Into Po[N], Xo[N] (N mod FFT_N): the two
// halves' energies added, Σ_a P_L(a) P_R(N − a), and the same with each pair's spin a − (N − a) at
// the second pickup, e^(i(2a − N)θ). Each half spans −S … NB + S, S its thermal spread, and the
// two −2S … 2NB + 2S: inside FFT_N with room.
constexpr int FFT_N = 512;
void vertexHalves(double H, double bL, double bR, double theta, ProbeWork &w, double *Po, std::complex<double> *Xo) {
  using C = std::complex<double>;
  C *V = w.a.data(), *L = w.b.data(), *R = w.c.data(), *Lt = w.d.data(), *Rt = w.e.data();
  // the vacuum's, and each half's thermal factor exp(E(t)), E = Σ_k x_k(e^(−ikt) + e^(ikt)) − 2Σx_k
  std::fill(V, V + FFT_N, C(0));
  double c = 1;
  for (int N = 0; N <= NB; N++) { V[N] = c; c *= (2 * H + N) / (N + 1); }
  w.fft.forward(V);
  for (int half = 0; half < 2; half++) {
    C *E = half ? R : L;
    const double b = half ? bR : bL;
    std::fill(E, E + FFT_N, C(0));
    double sum = 0;
    for (int k = 1; k < FFT_N / 2; k++) {
      const double x = 2 * H * bose(b, k) / k;
      if (!(x > 1e-18)) break; // n_k falls as k grows
      E[k] = E[FFT_N - k] = x; sum += x;
    }
    E[0] = -2 * sum;
    w.fft.forward(E);
    for (int j = 0; j < FFT_N; j++) E[j] = V[j] * fd::exp(E[j].real()); // the half's generating function
  }
  // the energies added: the product of the two
  for (int j = 0; j < FFT_N; j++) Lt[j] = L[j] * R[j];
  w.fft.inverse(Lt);
  for (int j = 0; j < FFT_N; j++) Po[j] = Lt[j].real();
  // with the spins: P_L(a) e^(iaθ) and P_R(b) e^(−ibθ), the halves' distributions turned, then together
  w.fft.inverse(L); w.fft.inverse(R);
  for (int j = 0; j < FFT_N; j++) {
    const int n = j < FFT_N / 2 ? j : j - FFT_N;
    const double cs = fd::cos(n * theta), sn = fd::sin(n * theta);
    Lt[j] = L[j].real() * C(cs, sn); Rt[j] = R[j].real() * C(cs, -sn);
  }
  w.fft.forward(Lt); w.fft.forward(Rt);
  for (int j = 0; j < FFT_N; j++) Xo[j] = Lt[j] * Rt[j];
  w.fft.inverse(Xo);
}

// cos(X/r) on a hot circle (r ≥ 1): the zero modes jump m → m ± 1 (w = (2m + 1)/2r², the ring
// taking the winding n's spin n with it), weighed by the lattice's ensemble; the two oscillator
// halves add their energies (the left's spin its energy, the right's minus it).
int lightestLines(double R, double beta, double omega, double D, double theta, ProbeLine *raw, int maxRaw, ProbeWork &work, double *dc) {
  const double r = dual(R), A = 1 / (2 * r * r), B = r * r / 2, H = A / 2, delta = 2 * H;
  const double bL = beta * (1 - omega), bR = beta * (1 + omega);
  // the zero modes: each m's weight and cross-spectrum, summed over n
  const int M = std::min(64, static_cast<int>(std::sqrt(46 / (beta * A * (1 - omega * omega)))) + 1);
  const int Nn = std::min(200, static_cast<int>(std::sqrt(46 / (beta * B))) + 2);
  double P0[129];
  Cx X0[129];
  double S = 0;
  for (int m = -M; m <= M; m++) {
    const int n0 = static_cast<int>(std::lround(omega * m / (2 * B)));
    double p = 0;
    Cx x{0, 0};
    for (int n = n0 - Nn; n <= n0 + Nn; n++) {
      const double ex = -beta * (A * m * m + B * n * n - omega * m * n);
      if (ex < -46) continue;
      const double w = fd::exp(ex);
      p += w; x.re += w * fd::cos(n * theta); x.im += w * fd::sin(n * theta);
    }
    P0[m + 64] = p; X0[m + 64] = x; S += p;
  }
  // the oscillators: the two halves' energies added (N mod FFT_N), and their spins
  double Po[FFT_N];
  std::complex<double> Xo[FFT_N];
  vertexHalves(H, bL, bR, theta, work, Po, Xo);
  double most = 0;
  for (int i = 0; i < FFT_N; i++) most = std::max(most, Po[i]);
  // the lines, each zero-mode jump m → m + 1 with each oscillator energy N, the ring taking
  // w = jΔ + N > 0 (j = 2m + 1); and its partner, the ring giving it back: m' = −m − 1, −N
  int n = 0;
  if (dc) dc[0] = dc[1] = 0;
  auto at = [](int N) { return N < 0 ? N + FFT_N : N; };
  for (int m = -M; m <= M; m++) {
    const double p0 = P0[m + 64] / S;
    if (p0 < SMALL) continue;
    const Cx x0{X0[m + 64].re / S, X0[m + 64].im / S};
    const int j = 2 * m + 1, mg = -m - 1;
    const bool partner = mg >= -M;
    const double pg = partner ? P0[mg + 64] / S : 0;
    const Cx xg = partner ? Cx{X0[mg + 64].re / S, X0[mg + 64].im / S} : Cx{0, 0};
    const int lo = std::max(-FFT_N / 2 + 1, static_cast<int>(std::floor(-j * delta))), hi = std::min(FFT_N / 2 - 1, static_cast<int>(std::ceil(D - j * delta)));
    for (int N = lo; N <= hi; N++) {
      const double w = j * delta + N;
      if (w > D * (1 + 1e-12) || w < -1e-9) continue;
      // (the FFT's rounding, ~1e−16 of the most, is no line: a weight under 1e−13 of it is taken as none)
      const double qa = Po[at(N)] > 1e-13 * most ? Po[at(N)] : 0, qe = Po[at(-N)] > 1e-13 * most ? Po[at(-N)] : 0;
      const double pa = p0 * qa, pe = pg * qe;
      if (!(pa > SMALL) && !(pe > SMALL)) continue;
      const Cx xa = qa > 0 ? Cx{x0.re * Xo[at(N)].real() - x0.im * Xo[at(N)].imag(), x0.re * Xo[at(N)].imag() + x0.im * Xo[at(N)].real()} : Cx{0, 0};
      // given: its spin the other way, the conjugate
      const Cx xe = qe > 0 ? Cx{xg.re * Xo[at(-N)].real() - xg.im * Xo[at(-N)].imag(), -(xg.re * Xo[at(-N)].imag() + xg.im * Xo[at(-N)].real())} : Cx{0, 0};
      if (w < 1e-9) { if (dc) { dc[0] += xa.re; dc[1] += xa.im; } continue; } // (its partner is a jump at w = 0 of its own)
      if (n >= maxRaw) continue;
      raw[n++] = {static_cast<uint32_t>((j + 2048) * 4096 + (N + 2048)), w, pa, pe, xa.re, xa.im, xe.re, xe.im};
    }
  }
  return n;
}

} // namespace

ProbeWork::ProbeWork() : fft(FFT_N), a(FFT_N), b(FFT_N), c(FFT_N), d(FFT_N), e(FFT_N), raw(RAW) {}

double probeNote(Probe p, Theory t, double R) { return p == ENERGY || p == MODULUS ? 1 : gapOf(t, R); }

bool probeHot(Probe p, Theory t) { return p == HEAT || p == ENERGY || t == CIRCLE; }

int probeLines(Probe p, Theory t, double R, double beta, double omega, double theta, double D, ProbeLine *out, int max, ProbeWork &work, double *dc) {
  D = std::min(D, 64.0);
  if (dc) dc[0] = dc[1] = 0;
  if (p != HEAT && p != QUENCH && !probeExists(p, t)) return 0; // (no modulus on the minimal models: the engine heats instead)
  const bool cold = coldBeta(beta) || !probeHot(p, t);
  ProbeLine *raw = work.raw.data();
  int n = 0;
  switch (p) {
    case HEAT: case QUENCH: return 0;
    case ENERGY: {
      const double c = centralCharge(t);
      if (cold) { n = energyLines(0, 0, 0, 0, D, theta, raw, c); break; }
      const Ensemble e = ensemble(t, R, beta, omega);
      n = energyLines(e.h, e.hb, beta * (1 - omega), beta * (1 + omega), D, theta, raw, c);
      break;
    }
    case MODULUS:
      n = cold ? coldFamily(1, D, theta, raw) : modulusLines(R, beta, omega, D, theta, raw, dc);
      break;
    case LIGHTEST:
      n = cold ? coldFamily(gapOf(t, R) / 2, D, theta, raw) : lightestLines(R, beta, omega, D, theta, raw, RAW, work, dc);
      break;
  }
  // lines of one w are one line; then the strongest max of them, in increasing w. Only the lightest
  // operator's can meet, (j − j')Δ whole for odd j, j' (Δ = 1/2R², rational R² with a small
  // denominator); else the strongest are taken first, and only they are sorted.
  const auto byW = [](const ProbeLine &a, const ProbeLine &b) { return a.w < b.w; };
  const auto byPower = [](const ProbeLine &a, const ProbeLine &b) { return a.w * (a.pa + a.pe) > b.w * (b.pa + b.pe); };
  bool meet = false;
  if (p == LIGHTEST && !cold) {
    const double delta = 1 / (2 * dual(R) * dual(R));
    int J = 1;
    for (int i = 0; i < n; i++) J = std::max(J, static_cast<int>(raw[i].key / 4096) - 2048);
    for (int q = 1; q <= J && !meet; q++) { const double x = 2 * q * delta; meet = std::abs(x - std::round(x)) < 1e-9 * std::max(1.0, x); }
  }
  if (!meet) {
    if (n > max) { std::nth_element(raw, raw + max, raw + n, byPower); n = max; }
    std::sort(raw, raw + n, byW);
    std::copy(raw, raw + n, out);
    return n;
  }
  std::sort(raw, raw + n, byW);
  int m = 0;
  for (int i = 0; i < n;) {
    ProbeLine l = raw[i++];
    while (i < n && raw[i].w - l.w <= 1e-9 * l.w) {
      const ProbeLine &q = raw[i++];
      l.pa += q.pa; l.pe += q.pe; l.xar += q.xar; l.xai += q.xai; l.xer += q.xer; l.xei += q.xei;
      l.key = std::min(l.key, q.key);
    }
    raw[m++] = l;
  }
  if (m > max) {
    std::nth_element(raw, raw + max, raw + m, byPower);
    m = max;
    std::sort(raw, raw + m, byW);
  }
  std::copy(raw, raw + m, out);
  return m;
}

// ---- Quench ----

bool quenchable(Theory t) { return t == CIRCLE || t == ORBIFOLD || (isMinimal(t) && minimal::seriesOf(t) == 'A'); }

namespace {
// The odd-part partition numbers q(K): ways to write K as a sum of odd parts.
struct OddParts {
  double q[MAX_LEVEL + 1];
  OddParts() {
    std::fill(q, q + MAX_LEVEL + 1, 0.0);
    q[0] = 1;
    for (int part = 1; part <= MAX_LEVEL; part += 2)
      for (int k = part; k <= MAX_LEVEL; k++) q[k] += q[k - part];
  }
};
const OddParts &oddParts() { static const OddParts t; return t; }

// The twisted Ishibashi state's part, e^(−β/8) / Π_k (1 − e^(−β(2k−1))): its sum, mean Δ and variance.
QuenchEnsemble twistedPart(double beta) {
  const double z = fd::exp(-beta), z2 = z * z;
  double u = z, prod = 1, mean = 0.125, var = 0; // u = e^(−β(2k−1))
  for (int k = 1; k < 100000; k++) {
    if (u < 1e-19) break;
    const double o = 2 * k - 1, w = u / (1 - u);
    prod *= 1 - u; mean += o * w; var += o * o * w / (1 - u);
    u *= z2;
  }
  return {fd::exp(-beta / 8) / prod, mean, var};
}
} // namespace

QuenchEnsemble quenchEnsemble(Theory t, double R, double beta) {
  if (isMinimal(t)) {
    // Cardy's state of the identity, Σ_j √S_0j |j⟩⟩: Z = Σ_j S_0j χ_j(2β), its states at Δ = 2(h_j + N)
    minimal::Chi c[minimal::MAX_LABELS];
    minimal::characters(t, 2 * beta, c);
    const int v = minimal::vacuum(t);
    double Z = 0, M1 = 0, M2 = 0;
    for (int j = 0; j < minimal::labels(t); j++) {
      const double w = minimal::S(t, v, j) * c[j].v;
      Z += w; M1 += w * 2 * c[j].x; M2 += w * 4 * c[j].x2;
    }
    const double mean = M1 / Z;
    return {Z, mean, M2 / Z - mean * mean};
  }
  const double r = dual(R), a = 1 / (2 * r * r), g2 = 1 / (1.4142135623730951 * r);
  // the Dirichlet state: Θ(aβ) over the momenta, times the paired oscillators at 2β
  const Theta th = theta(a * beta);
  const Chiral c = chiral(2 * beta);
  const double U = g2 * th.t0 / c.prod;
  const double um = a * th.t1 / th.t0 + 2 * c.mean;
  const double uv = a * a * (th.t2 / th.t0 - (th.t1 / th.t0) * (th.t1 / th.t0)) + 4 * c.var;
  if (t != ORBIFOLD) return {U, um, uv};
  const QuenchEnsemble tw = twistedPart(beta);
  const double wu = 0.5 * U, wt = 0.7071067811865476 * tw.Z, Z = wu + wt;
  const double mean = (wu * um + wt * tw.mean) / Z;
  const double m2 = (wu * (uv + um * um) + wt * (tw.var + tw.mean * tw.mean)) / Z;
  return {Z, mean, m2 - mean * mean};
}

double quenchBeta(Theory t, double R, double mean, double guess, int iterations, QuenchEnsemble *at) {
  if (!(mean > 0)) { if (at) *at = quenchEnsemble(t, R, BETA_MAX); return BETA_MAX; }
  double lo = fd::log(BETA_MIN), hi = fd::log(BETA_MAX);
  double u = fd::log(std::clamp(guess > 0 ? guess : 1 / mean, BETA_MIN, BETA_MAX));
  const double target = fd::log(mean);
  QuenchEnsemble e{};
  for (int i = 0; i <= iterations; i++) {
    const double b = fd::exp(u);
    e = quenchEnsemble(t, R, b);
    const double g = fd::log(e.mean) - target;
    if (std::abs(g) < 1e-12 || i == iterations) break;
    if (!(g <= 0)) lo = u; else hi = u;
    const double slope = -b * e.var / e.mean;
    double next = slope < 0 ? u - g / slope : 0.5 * (lo + hi);
    next = std::clamp(next, u - 2, u + 2);
    if (!(next > lo && next < hi)) next = 0.5 * (lo + hi);
    u = next;
  }
  if (at) *at = e;
  return fd::exp(u);
}

int quenchLines(Theory t, double R, double D, QuenchLine *out, int max) {
  if (!quenchable(t)) return 0;
  D = std::min(D, 64.0);
  if (isMinimal(t)) {
    // the A series' Cardy state of the identity: label j's states N levels up, S_0j d_j(N) of them at 2(h_j + N); m = j
    const int v = minimal::vacuum(t);
    int n = 0;
    for (int j = 0; j < minimal::labels(t); j++) {
      const double hj = minimal::h(t, j), S0 = minimal::S(t, v, j);
      for (int N = 0; 2 * (hj + N) <= D * (1 + 1e-12) && N < 128; N++) {
        if (j == v && N == 0) continue; // the vacuum: no sound
        const double d = minimal::level(t, j, N);
        if (d == 0) continue;
        if (n < max) out[n] = {1u + 128u * static_cast<uint32_t>(j) + static_cast<uint32_t>(N), j, N, false, 2 * (hj + N), S0 * d};
        n++;
      }
    }
    return n;
  }
  const double r = dual(R), a = 1 / (2 * r * r), g2 = 1 / (1.4142135623730951 * r), half = t == ORBIFOLD ? 0.5 : 1;
  int n = 0;
  const int M = static_cast<int>(std::floor(std::sqrt(D / a) + 1e-9));
  for (int m = 0; m <= M; m++) {
    const double dm = a * m * m;
    for (int N = 0; dm + 2 * N <= D * (1 + 1e-12); N++) {
      if (m == 0 && N == 0) continue; // the vacuum: no sound
      if (n < max) out[n] = {1u + 64u * static_cast<uint32_t>(m) + static_cast<uint32_t>(N), m, N, false, dm + 2 * N, half * g2 * (m ? 2 : 1) * partitions(N)};
      n++;
    }
  }
  if (t == ORBIFOLD) {
    const double s = 0.7071067811865476;
    for (int K = 0; 0.125 + K <= D * (1 + 1e-12); K++) {
      const double q = oddParts().q[K];
      if (q == 0) continue; // never: every K is a sum of ones
      if (n < max) out[n] = {(1u << 24) + static_cast<uint32_t>(K), 0, K, true, 0.125 + K, s * q};
      n++;
    }
  }
  return n;
}

// ---- What a ring plays ----

int fixedLines(Theory t, double D, Family *out, int max, std::vector<Spin> *spins) {
  D = std::min(D, 64.0);
  constexpr int S = 64; // |spin| ≤ Δ ≤ 64
  if (isMinimal(t)) {
    // every line a fixed one: (Δ, spin) keyed exactly (den), counts summed
    const long long d = den(t);
    std::map<long long, std::map<int, double>> by;
    minimalStatesDo(t, D, [&](double h, double hb, double c) { by[keyOf(h + hb, d)][static_cast<int>(std::lround(h - hb))] += c; });
    int k = 0;
    for (const auto &[key, row] : by) {
      Family F{static_cast<uint32_t>(k), 0, 0, static_cast<double>(key) / d, 0}; // (the vacuum too, at Δ = 0, silent, as on the other theories)
      F.so = spins ? static_cast<int>(spins->size()) : 0;
      for (const auto &[sp, c] : row) {
        if (std::abs(c) < 1e-6) continue;
        F.count += std::round(c);
        if (spins && k < max) { spins->push_back({std::clamp(sp, -S, S), std::round(c)}); F.sn++; }
      }
      if (F.count == 0) { if (spins) spins->resize(F.so); continue; }
      if (k < max) out[k] = F;
      k++;
    }
    return std::min(k, max);
  }
  // the circles that no radius moves, and the oscillator tower over the vacuum of the one that does
  Part fixed[MAX_PARTS];
  int nf = 0;
  double tower = 0;
  switch (t) {
    case CIRCLE: tower = 1; break;
    case ORBIFOLD: tower = 0.5; fixed[nf++] = {2, 1}; fixed[nf++] = {1, -0.5}; break;
    default: nf = parts(t, 1, fixed); break;
  }
  // their primaries by (Δ, spin h − h̄), each summed
  struct Primary { double delta; int s; double count; };
  std::vector<Primary> ps;
  if (tower != 0) ps.push_back({0, 0, tower});
  for (int i = 0; i < nf; i++) {
    const Part P = fixed[i];
    lattice(P.radius, D, [&](int, int, double h, double hb) { ps.push_back({h + hb, static_cast<int>(std::lround(h - hb)), P.weight}); });
  }
  std::sort(ps.begin(), ps.end(), [](const Primary &a, const Primary &b) { return near(a.delta, b.delta) ? a.s < b.s : a.delta < b.delta; });
  std::vector<Primary> merged;
  for (const Primary &p : ps) {
    if (!merged.empty() && near(merged.back().delta, p.delta) && merged.back().s == p.s) merged.back().count += p.count;
    else merged.push_back(p);
  }
  // the dimensions their oscillators reach, Δ0 + N, each once
  std::vector<double> ds;
  for (const Primary &p : merged)
    for (int N = 0; p.delta + N <= D * (1 + 1e-12); N++) ds.push_back(p.delta + N);
  std::sort(ds.begin(), ds.end());
  std::vector<double> lines;
  for (double d : ds) if (lines.empty() || !near(lines.back(), d)) lines.push_back(d);
  // each line's states by spin: a primary of spin s0, N levels up, has p(a)p(b) states of spin
  // s0 + a − b (a + b = N)
  std::vector<double> bySpin(lines.size() * (2 * S + 1), 0.0);
  for (const Primary &p : merged) {
    for (int N = 0; p.delta + N <= D * (1 + 1e-12); N++) {
      const double d = p.delta + N;
      std::size_t li = std::lower_bound(lines.begin(), lines.end(), d - 1e-9 * (1 + d)) - lines.begin();
      double *row = &bySpin[li * (2 * S + 1)];
      for (int a = 0; a <= N; a++) {
        const int s = std::clamp(p.s + a - (N - a), -S, S);
        row[s + S] += p.count * partitions(a) * partitions(N - a);
      }
    }
  }
  int k = 0;
  for (std::size_t li = 0; li < lines.size(); li++) {
    const double *row = &bySpin[li * (2 * S + 1)];
    Family F{static_cast<uint32_t>(k), 0, 0, lines[li], 0};
    F.so = spins ? static_cast<int>(spins->size()) : 0;
    for (int s = -S; s <= S; s++) {
      const double c = row[s + S];
      if (std::abs(c) < 1e-6) continue; // the ±1/2's cancel exactly
      F.count += std::round(c);
      if (spins && k < max) { spins->push_back({s, std::round(c)}); F.sn++; }
    }
    if (F.count == 0) { if (spins) spins->resize(F.so); continue; }
    if (k < max) out[k] = F;
    k++;
  }
  return std::min(k, max);
}

int movingFamilies(Theory t, double R, double D, Family *out, int max) {
  if (t != CIRCLE && t != ORBIFOLD) return 0;
  // ½ Z_R on the orbifold: (m, n) and (−m, −n) make one state (cos and sin of the boson; only the even
  // survive), so a family of 2 or 4 lattice states counts 1 or 2 there
  const double w = t == CIRCLE ? 1 : 0.5, r2 = R * R;
  D = std::min(D, 64.0);
  const int M = static_cast<int>(std::floor(R * std::sqrt(2 * D))), Nw = static_cast<int>(std::floor(std::sqrt(2 * D) / R));
  int k = 0;
  for (int m = 0; m <= M && m < 256; m++) {
    for (int n = 0; n <= Nw && n < 256; n++) {
      if (m == 0 && n == 0) continue;
      const double d = m * m / (2 * r2) + n * n * r2 / 2;
      const double mult = w * (m > 0 ? 2 : 1) * (n > 0 ? 2 : 1);
      for (int N = 0; d + N <= D && N < 256; N++) {
        if (k < max) out[k] = {MOVING | static_cast<uint32_t>(m << 16) | static_cast<uint32_t>(n << 8) | static_cast<uint32_t>(N), m, n, static_cast<double>(N), mult * partitions2(N)};
        k++;
      }
    }
  }
  return k;
}

// ---- The rational lock ----

void RationalLock::set(int N) {
  N = std::clamp(N, 0, LOCK_MAX);
  if (N == n) return;
  n = N; m = 0;
  const double uMax = 2 * fd::log(R_MAX), uMin = 2 * fd::log(R_MIN);
  // every p/q in lowest terms with 2pq ≤ N and R² in reach, in increasing order
  for (int a = 1; 2 * a <= N; a++)
    for (int b = 1; 2 * a * b <= N; b++) {
      int g = a, h = b;
      while (h) { const int t = g % h; g = h; h = t; }
      if (g != 1) continue;
      const double u = fd::log((double)a / b);
      if (u < uMin - 1e-12 || u > uMax + 1e-12 || m == LOCK_POINTS) continue;
      P[m] = a; Q[m] = b; x[m] = u; m++;
    }
  // insertion sort by x (a few hundred at most, once per N)
  for (int i = 1; i < m; i++)
    for (int j = i; j > 0 && x[j] < x[j - 1]; j--) { std::swap(x[j], x[j - 1]); std::swap(P[j], P[j - 1]); std::swap(Q[j], Q[j - 1]); }
  for (int i = 0; i < m; i++) { const double w = LOCK_WIDTH / (P[i] * Q[i]); lo[i] = x[i] - w; hi[i] = x[i] + w; }
  // neighbours that would crowd share LOCK_FILL of their gap by their widths; the ends stop at the travel's
  for (int i = 0; i + 1 < m; i++) {
    const double wa = hi[i] - x[i], wb = x[i + 1] - lo[i + 1], room = LOCK_FILL * (x[i + 1] - x[i]);
    if (wa + wb > room) { hi[i] = x[i] + room * wa / (wa + wb); lo[i + 1] = x[i + 1] - room * wb / (wa + wb); }
  }
  if (m) { lo[0] = std::max(lo[0], uMin); hi[m - 1] = std::min(hi[m - 1], uMax); }
}

double RationalLock::lnR(double lnK) const {
  const double uMax = 2 * fd::log(R_MAX), uMin = 2 * fd::log(R_MIN);
  const double u = std::clamp(2 * lnK, uMin, uMax);
  if (m == 0) return u / 2;
  // the first plateau whose upper edge is at or above u
  int lo_ = 0, hi_ = m;
  while (lo_ < hi_) { const int mid = (lo_ + hi_) / 2; if (hi[mid] < u) lo_ = mid + 1; else hi_ = mid; }
  const int j = lo_;
  if (j < m && u >= lo[j]) return x[j] / 2;                   // on its plateau
  // on the ramp below plateau j (from the one before it, or from the travel's end)
  const double a0 = j > 0 ? hi[j - 1] : uMin, x0 = j > 0 ? x[j - 1] : uMin;
  const double a1 = j < m ? lo[j] : uMax, x1 = j < m ? x[j] : uMax;
  return (a1 > a0 ? x0 + (u - a0) * (x1 - x0) / (a1 - a0) : x1) / 2;
}

} // namespace forte::cft
