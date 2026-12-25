// 2dcft-strip.cpp — the open strip (2dcft-strip.h).

#include "2dcft-strip.h"

#include <algorithm>
#include <cmath>

#include "2dcft-minimal.h"
#include "forte/fdlibm.h"

namespace forte::cft::strip {

namespace fd = forte::fdlibm;

namespace {

constexpr double BETA_MIN = 0.01, BETA_MAX = 1e7; // (as the model's)
constexpr int LEVELS = 512;                        // the counting tables' reach (Δ ≤ 64: N ≤ 64, K ≤ 128)

// The strip's counting numbers: p(N) (the model's), partitions of K into odd parts (the mixed strip's half-integer
// modes, K half-levels up), and partitions of N into an even number of parts (the orbifold's even oscillations),
// e(N) = (p(N) + c(N))/2, c the coefficients of Π 1/(1 + qⁿ) (+1 for each even count of parts, −1 for each odd).
struct Counts {
  double odd[LEVELS + 1], even[LEVELS + 1];
  Counts() {
    double c[LEVELS + 1];
    for (int N = 0; N <= LEVELS; N++) { odd[N] = c[N] = N == 0 ? 1 : 0; }
    for (int n = 1; n <= LEVELS; n++) {
      for (int N = n; N <= LEVELS; N++) c[N] -= c[N - n];                // × 1/(1 + qⁿ)
      if (n % 2) for (int N = n; N <= LEVELS; N++) odd[N] += odd[N - n]; // × 1/(1 − qⁿ), n odd
    }
    const double *p = partitionTable();
    for (int N = 0; N <= LEVELS; N++) even[N] = 0.5 * ((N <= MAX_LEVEL ? p[N] : partitions(N)) + c[N]);
  }
};
const Counts &counts() { static const Counts c; return c; }

// SU(2)'s fusion numbers at Coxeter number h (labels 1 … h − 1): N_ij^k = 1 when |i − j| < k < min(i + j, 2h − i − j)
// with i + j + k odd, else 0.
int su2(int h, int i, int j, int k) {
  return k > std::abs(i - j) && k < std::min(i + j, 2 * h - i - j) && ((i + j + k) & 1) ? 1 : 0;
}

// A D or E graph's adjacency, numbered as the model's (2dcft-minimal.cpp graphOf): D_n a chain of nodes 1 … n − 2 with
// n − 1 and n both on n − 2; E₆, E₇, E₈ a chain 1 … n − 1 with n on n − 3. Its nodes, at most 16 (D₁₆ at m = 30).
constexpr int NODES_MAX = 16;
struct Graph {
  int n = 0;
  int link[NODES_MAX][NODES_MAX] = {};
};
Graph graphOf(char series, int hc) {
  Graph G;
  const int n = series == 'D' ? hc / 2 + 1 : hc == 12 ? 6 : hc == 18 ? 7 : 8;
  G.n = n;
  const auto join = [&](int a, int b) { G.link[a][b] = G.link[b][a] = 1; };
  if (series == 'D') { for (int a = 0; a + 1 < n - 2; a++) join(a, a + 1); join(n - 3, n - 2); join(n - 3, n - 1); }
  else { for (int a = 0; a + 1 < n - 1; a++) join(a, a + 1); join(n - 4, n - 1); }
  return G;
}

// The lattice's sums over w ≥ from: Σ e^(−β(x − x₀)), Σ x e^(…) and Σ x² e^(…), x = u(w + δ)², x₀ the least of them,
// the terms out to e^(−50).
struct Sums { double s0, s1, s2, x0; };
Sums lattice(double u, double delta, int from, double beta) {
  // the w nearest −δ (within the range), outward from it
  const int w0 = std::max(from, static_cast<int>(std::lround(-delta)));
  const auto x = [&](int w) { return u * (w + delta) * (w + delta); };
  double x0 = x(w0);
  if (w0 + 1 >= from && x(w0 + 1) < x0) x0 = x(w0 + 1);
  if (w0 - 1 >= from && x(w0 - 1) < x0) x0 = x(w0 - 1);
  const double reach = x0 + 50 / beta;
  Sums s{0, 0, 0, x0};
  const auto add = [&](int w) {
    const double xw = x(w), e = fd::exp(-beta * (xw - x0));
    s.s0 += e; s.s1 += xw * e; s.s2 += xw * xw * e;
  };
  for (int w = w0; ; w++) { if (x(w) > reach && w > -delta) break; add(w); }
  for (int w = w0 - 1; w >= from; w--) { if (x(w) > reach && w < -delta) break; add(w); }
  return s;
}

// A product of oscillators, Π_n (1 ∓ e^(−β(n − shift)))^(−1) (− : bosons, + : the twisted trace's signs): its logarithm,
// −∂/∂β of it (the mean, formally) and ∂²/∂β² (the variance, formally), the factors out to e^(−40).
struct Moments { double lnZ, mean, var; };
Moments oscillators(double beta, double shift, bool twisted) {
  Moments m{0, 0, 0};
  for (int k = 1; ; k++) {
    const double n = k - shift, x = fd::exp(-beta * n);
    if (x < 1e-18) break;
    if (!twisted) {
      m.lnZ -= fd::log1p(-x);
      m.mean += n * x / (1 - x);
      m.var += n * n * x / ((1 - x) * (1 - x));
    } else {
      m.lnZ -= fd::log1p(x);
      m.mean -= n * x / (1 + x);
      m.var -= n * n * x / ((1 + x) * (1 + x));
    }
  }
  return m;
}

// the ensemble as parts, each Z_c (from the ground state's) with its mean and variance (formal, where a part's signs
// alternate): Z = Σ Z_c, ⟨Δ⟩ = Σ Z_c m_c / Z, ⟨Δ²⟩ = Σ Z_c (v_c + m_c²)/Z
struct Parts {
  double Z = 0, M1 = 0, M2 = 0;
  void add(double lnZ, double mean, double var) {
    const double z = fd::exp(lnZ);
    Z += z; M1 += z * mean; M2 += z * (var + mean * mean);
  }
  QuenchEnsemble result() const {
    if (!(Z > 0)) return {0, 0, 0};
    const double mean = M1 / Z;
    return {Z, mean, std::max(0.0, M2 / Z - mean * mean)};
  }
};

bool onLine(Theory t) { return t == CIRCLE || t == ORBIFOLD; }

} // namespace

bool has(Theory t) { return onLine(t) || isMinimal(t); }

Ends kept(Theory t, const Ends &e) {
  Ends k;
  if (!has(t)) return k;
  const auto one = [&](const Boundary &b, bool neumann) {
    Boundary x;
    if (onLine(t)) { x.neumann = neumann; x.at = std::clamp(b.at, 0.0, 1.0); return x; }
    const int m = minimalM(t);
    if (minimalSide(t)) { // D or E: (x, a), x on the A side (Coxeter hA), a a node
      const bool onS = minimalSide(t) == 's';
      const int hA = onS ? m : m + 1;
      const int xa = std::clamp(onS ? b.r : b.s, 1, hA - 1), a = std::clamp(onS ? b.s : b.r, 1, minimalNodes(t));
      x.r = onS ? xa : a; x.s = onS ? a : xa;
      return x;
    }
    // A: a Kac label, as the one of (r, s) and (m − r, m + 1 − s) with the smaller r (and the smaller s where r = m/2)
    const int r = std::clamp(b.r, 1, m - 1), s = std::clamp(b.s, 1, m);
    if (2 * r > m) { x.r = m - r; x.s = m + 1 - s; } else { x.r = r; x.s = s; }
    if (2 * x.r == m) x.s = std::min(x.s, m + 1 - x.s);
    return x;
  };
  k.a = one(e.a, e.a.neumann);
  k.b = one(e.b, t == ORBIFOLD ? e.a.neumann : e.b.neumann); // (the orbifold's ends of one kind: 2dcft-strip.h)
  return k;
}

double endCode(const Boundary &b) {
  const double at = b.at <= 0 ? 0 : b.at >= 1 ? 1024 : std::clamp(std::round(1024 * b.at), 1.0, 1023.0);
  return (b.neumann ? 1 : 0) + 2 * b.r + 64 * b.s + 2048 * at;
}

void Spectrum::set(Theory theory, double R, const Ends &raw) {
  const Ends e = kept(theory, raw);
  t = theory; terms = 0; minimal_ = false; labels = 0;
  h0 = 0; g = 1;
  if (!has(t)) return;
  if (isMinimal(t)) {
    // n_i over the Kac table's rectangle: r on its side (Coxeter m), s on its (m + 1); a D or E graph's nimrep on its side
    minimal_ = true;
    labels = minimal::labels(t);
    for (int i = 0; i < labels; i++) n[i] = 0;
    const int m = minimalM(t);
    const char side = minimalSide(t);
    double V[32][NODES_MAX] = {}; // (V_λ e_b, λ = 1 … hG − 1: its a entry read below)
    int hG = 0, ga = 0;
    if (side) {
      const Graph G = graphOf(minimalSeries(t), side == 's' ? m + 1 : m);
      hG = side == 's' ? m + 1 : m;
      const int gb = (side == 's' ? e.b.s : e.b.r) - 1;
      ga = (side == 's' ? e.a.s : e.a.r) - 1;
      V[1][gb] = 1;
      for (int l = 1; l + 1 < hG && l + 1 < 32; l++)
        for (int a = 0; a < G.n; a++) {
          double v = 0;
          for (int c = 0; c < G.n; c++) v += G.link[a][c] * V[l][c];
          V[l + 1][a] = v - (l > 1 ? V[l - 1][a] : 0);
        }
    }
    for (int r = 1; r <= m - 1; r++)
      for (int s = 1; s <= m; s++) {
        double c;
        if (!side) c = su2(m, e.a.r, e.b.r, r) * su2(m + 1, e.a.s, e.b.s, s);
        else if (side == 's') c = su2(m, e.a.r, e.b.r, r) * V[s][ga];
        else c = V[r][ga] * su2(m + 1, e.a.s, e.b.s, s);
        if (c != 0) n[minimal::label(t, r, s)] += c;
      }
    // (each label is two cells of the rectangle, (r, s) and its partner (m − r, m + 1 − s): the fusion numbers' two terms)
    h0 = 1e300;
    for (int i = 0; i < labels; i++) if (n[i] > 0.5) h0 = std::min(h0, minimal::h(t, i));
    g = 1e300;
    for (int i = 0; i < labels; i++) {
      if (!(n[i] > 0.5)) continue;
      for (int N = 0; N <= 2; N++) {
        const double d = minimal::h(t, i) + N - h0;
        if (d > 1e-12 && minimal::level(t, i, N) > 0.5) { g = std::min(g, d); break; }
      }
    }
    return;
  }
  // the two lines: in the frame of r = dual(R) ≥ 1, a Dirichlet end's lattice of stretched strings h = r²(w + δ)², a
  // Neumann one's (w + δ)²/r², δ the ends' distance apart as a fraction of the circle, (at_a − at_b)/2
  const double r = dual(std::clamp(R, R_MIN, R_MAX)), u = e.a.neumann ? 1 / (r * r) : r * r;
  bool placed = false; // whether a position moves its lattice
  const auto lat = [&](double delta, int from) { Term &x = term[terms++]; x.kind = Term::LATTICE; x.u = u; x.delta = delta; x.from = from; x.h = 0; };
  if (t == CIRCLE) {
    if (e.a.neumann != e.b.neumann) { Term &x = term[terms++]; x.kind = Term::HALF; x.h = 1.0 / 16; }
    else { lat(0.5 * (e.a.at - e.b.at), -1 << 20); placed = true; }
  } else {
    const bool fa = e.a.at <= 0 || e.a.at >= 1, fb = e.b.at <= 0 || e.b.at >= 1; // fractional at the segment's ends
    placed = !fa || !fb;
    if (!fa && !fb) { lat(0.5 * (e.a.at - e.b.at), -1 << 20); lat(0.5 * (e.a.at + e.b.at), -1 << 20); }
    else if (fa != fb) lat(0.5 * (e.a.at - e.b.at), -1 << 20);
    else if ((e.a.at <= 0) == (e.b.at <= 0)) { // both at one end: each |w| > 0 once, and the even oscillations
      lat(0, 1);
      Term &x = term[terms++]; x.kind = Term::EVEN; x.h = 0;
    } else lat(0.5, 0); // at the two ends: each w ≥ 0 at δ = ½
  }
  // the ground state and the note's Δ: the lowest states of each term; where a position moves the strings, those of the
  // branes together, δ = 0 (a string wound once, u, or the first oscillation, 1)
  h0 = 1e300;
  for (int i = 0; i < terms; i++) {
    const Term &x = term[i];
    h0 = std::min(h0, x.kind == Term::LATTICE ? x.h + lattice(x.u, x.delta, x.from, 1).x0 : x.h);
  }
  if (placed) { g = std::min(u, 1.0); return; }
  Line low[512];
  const int k = std::min(lines(2.5, low, 512), 512);
  g = 1e300;
  for (int i = 0; i < k; i++) if (low[i].count > 0.5) g = std::min(g, low[i].d);
}

QuenchEnsemble Spectrum::ensemble(double beta) const {
  if (!has(t)) return {1, 0, 0};
  if (minimal_) {
    minimal::Chi chi[MAX_LABELS];
    double lnScale = 0;
    minimal::characters(t, beta, chi, &lnScale);
    double Z = 0, M1 = 0, M2 = 0;
    for (int i = 0; i < labels; i++) {
      if (!(n[i] > 0)) continue;
      const double z = n[i] * chi[i].v;
      Z += z; M1 += z * chi[i].x; M2 += z * chi[i].x2;
    }
    if (!(Z > 0)) return {1, 0, 0};
    const double x = M1 / Z;
    return {fd::exp(std::min(700.0, fd::log(Z) + lnScale + beta * h0)), std::max(0.0, x - h0), std::max(0.0, M2 / Z - x * x)};
  }
  Parts P;
  const Moments bos = oscillators(beta, 0, false);
  for (int i = 0; i < terms; i++) {
    const Term &x = term[i];
    if (x.kind == Term::LATTICE) {
      const Sums s = lattice(x.u, x.delta, x.from, beta);
      if (!(s.s0 > 0)) continue;
      const double ml = s.s1 / s.s0, vl = s.s2 / s.s0 - ml * ml;
      P.add(-beta * (x.h + s.x0 - h0) + fd::log(s.s0) + bos.lnZ, x.h + ml - h0 + bos.mean, vl + bos.var);
    } else if (x.kind == Term::HALF) {
      const Moments m = oscillators(beta, 0.5, false);
      P.add(-beta * (x.h - h0) + m.lnZ, x.h - h0 + m.mean, m.var);
    } else { // EVEN: ½(Π (1 − qⁿ)⁻¹ + Π (1 + qⁿ)⁻¹)
      const Moments tw = oscillators(beta, 0, true);
      P.add(-beta * (x.h - h0) + bos.lnZ - 0.6931471805599453, x.h - h0 + bos.mean, bos.var);
      P.add(-beta * (x.h - h0) + tw.lnZ - 0.6931471805599453, x.h - h0 + tw.mean, tw.var);
    }
  }
  return P.result();
}

int Spectrum::lines(double D, Line *out, int max, bool ground) const {
  int k = 0;
  const auto put = [&](uint32_t key, double d, double count) {
    if (!(d > (ground ? -1e-9 : 1e-12)) || !(count > 0.5)) return;
    if (k < max) out[k] = {key, d, count};
    k++;
  };
  if (!has(t)) return 0;
  const double top = D * (1 + 1e-12);
  if (minimal_) {
    for (int i = 0; i < labels; i++) {
      if (!(n[i] > 0.5)) continue;
      const double h = minimal::h(t, i) - h0;
      for (int N = 0; h + N <= top; N++) put(1u + (static_cast<uint32_t>(i) << 8) + static_cast<uint32_t>(N), h + N, n[i] * minimal::level(t, i, N));
    }
    return k;
  }
  const double *p = partitionTable();
  const Counts &C = counts();
  for (int i = 0; i < terms; i++) {
    const Term &x = term[i];
    const uint32_t base = 1u + (static_cast<uint32_t>(i) << 20);
    if (x.kind == Term::LATTICE) {
      const double reach = top - (x.h - h0); // u(w + δ)² ≤ reach
      if (reach < 0) continue;
      const int wa = std::max(x.from, static_cast<int>(std::ceil(-x.delta - std::sqrt(reach / x.u)) - 1)), wb = static_cast<int>(std::floor(-x.delta + std::sqrt(reach / x.u)) + 1);
      for (int w = wa; w <= wb && w < 512; w++) {
        if (w < -511) continue;
        const double d = x.h + x.u * (w + x.delta) * (w + x.delta) - h0;
        for (int N = 0; d + N <= top && N <= MAX_LEVEL; N++) put(base + (static_cast<uint32_t>(w + 512) << 8) + static_cast<uint32_t>(N), d + N, p[N]);
      }
    } else if (x.kind == Term::HALF) {
      for (int K = 0; x.h - h0 + 0.5 * K <= top && K <= LEVELS; K++) put(base + static_cast<uint32_t>(K), x.h - h0 + 0.5 * K, C.odd[K]);
    } else {
      for (int N = 0; x.h - h0 + N <= top && N <= LEVELS; N++) put(base + static_cast<uint32_t>(N), x.h - h0 + N, C.even[N]);
    }
  }
  return k;
}

double Spectrum::column(uint32_t key) const {
  if (!key) return 0;
  const uint32_t k = key - 1;
  if (minimal_) return minimal::h(t, static_cast<int>(k >> 8));
  const int i = static_cast<int>(k >> 20);
  if (i >= terms || term[i].kind != Term::LATTICE) return 0;
  return static_cast<int>((k >> 8) & 0xfff) - 512 + term[i].delta;
}

double solveBeta(const Spectrum &s, double mean, double guess, int iterations, QuenchEnsemble *at, double tol) {
  if (!(mean > 0)) { if (at) *at = s.ensemble(BETA_MAX); return BETA_MAX; }
  double lo = fd::log(BETA_MIN), hi = fd::log(BETA_MAX);
  double u = fd::log(std::clamp(guess > 0 ? guess : 1 / mean, BETA_MIN, BETA_MAX));
  const double target = fd::log(mean);
  QuenchEnsemble e{};
  for (int i = 0; i <= iterations; i++) {
    const double b = fd::exp(u);
    e = s.ensemble(b);
    const double g = fd::log(e.mean) - target;
    if (std::abs(g) < tol || i == iterations) break;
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

} // namespace forte::cft::strip
