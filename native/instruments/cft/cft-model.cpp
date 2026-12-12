// cft-model.cpp — the c = 1 catalog's spectra, and a ring of it in equilibrium (cft-model.h).

#include "cft-model.h"

#include <algorithm>
#include <cmath>
#include <vector>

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
    return {S / (c.prod * c.prod), 2 * c.mean - s1, 2 * c.var + S2 / S - s1 * s1};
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
  return {L.s / (cl.prod * cr.prod), cl.mean + cr.mean + h + hb, (1 - omega) * (vh + cov) + (1 + omega) * (cov + vhb)};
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
    if (g > 0) lo = u; else hi = u; // too hot: β must grow
    const double slope = -b * e.slope / e.mean;
    double next = slope < 0 ? u - g / slope : 0.5 * (lo + hi);
    next = std::clamp(next, u - 2, u + 2);
    if (!(next > lo && next < hi)) next = 0.5 * (lo + hi);
    u = next;
  }
  if (at) *at = e;
  return fd::exp(u);
}

// ---- What a ring plays ----

int fixedLines(Theory t, double D, Family *out, int max, std::vector<Spin> *spins) {
  D = std::min(D, 64.0);
  constexpr int S = 64; // |spin| ≤ Δ ≤ 64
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

} // namespace forte::cft
