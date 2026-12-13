// 2dcft-minimal.cpp — the unitary minimal models (2dcft-minimal.h).

#include "2dcft-minimal.h"

#include <algorithm>
#include <array>
#include <cmath>
#include <map>

#include "forte/fdlibm.h"

namespace forte::cft::minimal {

namespace fd = forte::fdlibm;

namespace {

constexpr double PI = 3.14159265358979323846264338327950288;
constexpr int KEEP = 32;         // levels kept for each label (more are summed when asked)
constexpr int M_MIN = 3, M_MAX = 30;

// The Kac table of M(m + 1, m).
struct Kac {
  int m = 0, p = 0, pp = 0;
  double c = 0, norm = 0;
  std::vector<int> r, s, index; // index[(m + 1)r + s]: the label of (r, s) or its partner
  std::vector<double> h;
  std::vector<std::array<double, KEEP + 1>> d;
  std::vector<double> sinR, sinS;
  double rocha(int a, int N) const {
    const int x = p * r[a] - pp * s[a], y = p * r[a] + pp * s[a], rs = r[a] * s[a];
    double sum = 0;
    const int nmax = 2 + static_cast<int>(std::sqrt((N + 1.0) / (static_cast<double>(p) * pp)));
    for (int n = -nmax; n <= nmax; n++) {
      const long long base = static_cast<long long>(p) * pp * n * n;
      const long long A = base + static_cast<long long>(n) * x, B = base + static_cast<long long>(n) * y + rs;
      if (A <= N) sum += partitions(static_cast<int>(N - A));
      if (B <= N) sum -= partitions(static_cast<int>(N - B));
    }
    return sum;
  }
  void build(int mm) {
    m = mm; p = m + 1; pp = m;
    c = 1 - 6.0 / (static_cast<double>(p) * pp);
    norm = 2 * std::sqrt(2.0 / (static_cast<double>(p) * pp));
    index.assign((m + 1) * (m + 1), -1);
    for (int rr = 1; rr <= m - 1; rr++)
      for (int ss = 1; ss <= m; ss++) {
        if (index[(m + 1) * rr + ss] >= 0) continue;
        const int a = static_cast<int>(r.size());
        r.push_back(rr); s.push_back(ss);
        const double x = static_cast<double>(p) * rr - static_cast<double>(pp) * ss;
        h.push_back((x * x - 1) / (4.0 * p * pp));
        index[(m + 1) * rr + ss] = a;
        index[(m + 1) * (m - rr) + (m + 1 - ss)] = a;
      }
    d.resize(r.size());
    for (std::size_t a = 0; a < r.size(); a++)
      for (int N = 0; N <= KEEP; N++) d[a][N] = rocha(static_cast<int>(a), N);
    sinR.resize((m - 1) * (m - 1));
    sinS.resize(m * m);
    for (int i = 1; i <= m - 1; i++)
      for (int j = 1; j <= m - 1; j++) sinR[(i - 1) * (m - 1) + (j - 1)] = fd::sin(PI * p * i * j / pp);
    for (int i = 1; i <= m; i++)
      for (int j = 1; j <= m; j++) sinS[(i - 1) * m + (j - 1)] = fd::sin(PI * pp * i * j / p);
  }
  int label(int rr, int ss) const { return index[(m + 1) * rr + ss]; }
  double S(int a, int b) const {
    const int sign = ((1 + s[a] * r[b] + r[a] * s[b]) & 1) ? -1 : 1;
    return norm * sign * sinR[(r[a] - 1) * (m - 1) + (r[b] - 1)] * sinS[(s[a] - 1) * m + (s[b] - 1)];
  }
};

// An SU(2) modular invariant of Coxeter number hc (level hc − 2): N[λ][λ′], 1 ≤ λ, λ′ ≤ hc − 1
// (Cappelli, Itzykson and Zuber).
std::vector<int> su2(char kind, int hc) {
  std::vector<int> N(hc * hc, 0);
  auto add = [&](int a, int b, int k) { N[a * hc + b] += k; };
  auto block = [&](std::initializer_list<int> B) { for (int a : B) for (int b : B) add(a, b, 1); };
  if (kind == 'A') {
    for (int l = 1; l < hc; l++) add(l, l, 1);
  } else if (kind == 'D') {
    if (hc % 4 == 2) { // D_{2ρ+2}, level 4ρ
      const int rho = (hc - 2) / 4;
      for (int l = 1; l <= 2 * rho - 1; l += 2) for (int a : {l, hc - l}) for (int b : {l, hc - l}) add(a, b, 1);
      add(2 * rho + 1, 2 * rho + 1, 2);
    } else { // D_{2ρ+1}, level 4ρ − 2
      const int rho = hc / 4;
      for (int l = 1; l < hc; l += 2) add(l, l, 1);
      add(2 * rho, 2 * rho, 1);
      for (int l = 2; l <= 2 * rho - 2; l += 2) { add(l, hc - l, 1); add(hc - l, l, 1); }
    }
  } else if (hc == 12) { // E₆
    block({1, 7}); block({4, 8}); block({5, 11});
  } else if (hc == 18) { // E₇
    block({1, 17}); block({5, 13}); block({7, 11}); block({9});
    for (int a : {3, 15}) { add(a, 9, 1); add(9, a, 1); }
  } else if (hc == 30) { // E₈
    block({1, 11, 19, 29}); block({7, 13, 17, 23});
  }
  return N;
}

struct Model {
  const Kac *K = nullptr;
  char series = 'A';
  std::vector<Pair> pairs;
  double gap = 1;
  int lightest = 0, vacuum = 0;
};

struct Catalog {
  Kac kac[M_MAX + 1];
  Model model[MINIMALS];
  Catalog() {
    for (int m = M_MIN; m <= M_MAX; m++) kac[m].build(m);
    int t = 0;
    for (int m = M_MIN; m <= M_MAX; m++) {
      for (char series : {'A', 'D', 'E'}) {
        const int p = m + 1, pp = m;
        if (series == 'D' && m < 5) continue;
        const bool eS = p == 12 || p == 18 || p == 30, eR = pp == 12 || pp == 18 || pp == 30;
        if (series == 'E' && !eS && !eR) continue;
        Model &M = model[t++];
        M.K = &kac[m]; M.series = series;
        // the invariant on the side whose Coxeter number allows it (D: even; E: 12, 18, 30), A on the other
        const bool onS = series == 'D' ? p % 2 == 0 : eS;
        const std::vector<int> Nr = su2(series == 'A' || onS ? 'A' : series, pp), Ns = su2(series == 'A' || !onS ? 'A' : series, p);
        std::map<std::pair<int, int>, double> z;
        for (int r1 = 1; r1 < pp; r1++) for (int r2 = 1; r2 < pp; r2++) {
          const int nr = Nr[r1 * pp + r2];
          if (!nr) continue;
          for (int s1 = 1; s1 < p; s1++) for (int s2 = 1; s2 < p; s2++) {
            const int ns = Ns[s1 * p + s2];
            if (ns) z[{kac[m].label(r1, s1), kac[m].label(r2, s2)}] += 0.5 * nr * ns;
          }
        }
        double best = 1e300;
        for (const auto &[ab, mult] : z) {
          M.pairs.push_back({ab.first, ab.second, mult});
          const double delta = kac[m].h[ab.first] + kac[m].h[ab.second];
          // the lightest, a scalar where one is as light
          if (delta > 1e-12 && (delta < best - 1e-12 || (std::abs(delta - best) <= 1e-12 && ab.first == ab.second))) { best = delta; M.lightest = ab.first; }
        }
        M.gap = best;
        M.vacuum = kac[m].label(1, 1);
      }
    }
  }
};
const Catalog &catalog() { static const Catalog c; return c; }
const Model &model(Theory t) { return catalog().model[t - MINIMAL0]; }

} // namespace

bool is(Theory t) { return t >= MINIMAL0 && t < MINIMAL0 + MINIMALS; }
int mOf(Theory t) { return model(t).K->m; }
char seriesOf(Theory t) { return model(t).series; }
double c(Theory t) { return model(t).K->c; }
int labels(Theory t) { return static_cast<int>(model(t).K->h.size()); }
double h(Theory t, int a) { return model(t).K->h[a]; }
double level(Theory t, int a, int N) {
  const Kac &K = *model(t).K;
  if (N < 0) return 0;
  return N <= KEEP ? K.d[a][N] : K.rocha(a, N);
}
const std::vector<Pair> &pairs(Theory t) { return model(t).pairs; }
double gap(Theory t) { return model(t).gap; }
int lightest(Theory t) { return model(t).lightest; }
double S(Theory t, int a, int b) { return model(t).K->S(a, b); }
int vacuum(Theory t) { return model(t).vacuum; }
int kacR(Theory t, int a) { return model(t).K->r[a]; }
int kacS(Theory t, int a) { return model(t).K->s[a]; }
int label(Theory t, int r, int s) {
  const Kac &K = *model(t).K;
  return K.label(std::clamp(r, 1, K.m - 1), std::clamp(s, 1, K.m));
}

namespace {
// every label directly at β (≥ 2: q ≤ e^(−2), so KEEP levels reach 1e−27 of the first), those over
// hmax left out (0)
void direct(const Kac &K, double beta, Chi *out, double hmax) {
  const double q = fd::exp(-beta);
  for (std::size_t a = 0; a < K.h.size(); a++) {
    const double h = K.h[a];
    if (h > hmax) { out[a] = {0, h, h * h}; continue; }
    double v = 0, x = 0, x2 = 0, w = fd::exp(-beta * h);
    for (int N = 0; N <= KEEP; N++) {
      const double t = K.d[a][N] * w, e = h + N;
      v += t; x += t * e; x2 += t * e * e;
      w *= q;
      if (w * 1e5 < 1e-19 * v) break; // (d ≤ p(32) < 10⁴)
    }
    out[a] = v > 0 ? Chi{v, x / v, x2 / v} : Chi{0, h, h * h};
  }
}
} // namespace

void characters(Theory t, double beta, Chi *out, double *lnScale) {
  const Kac &K = *model(t).K;
  const int n = static_cast<int>(K.h.size());
  if (lnScale) *lnScale = 0;
  if (beta >= 2) { direct(K, beta, out, 700 / beta); return; }
  // hot: χ_a(β) = e^((β̃ − β)c/24) Σ_k S_ak χ_k(β̃), β̃ = 4π²/β ≥ 2π², where only the lightest labels count
  const double bt = 4 * PI * PI / beta, u = bt / beta, c24 = K.c / 24;
  Chi dual[MAX_LABELS];
  direct(K, bt, dual, 60 / bt);
  const double pref = lnScale ? 1 : fd::exp((bt - beta) * c24);
  if (lnScale) *lnScale = (bt - beta) * c24;
  for (int a = 0; a < n; a++) {
    double F = 0, F1 = 0, F2 = 0, A = 0;
    for (int k = 0; k < n; k++) {
      if (dual[k].v == 0) continue;
      const double w = K.S(a, k) * dual[k].v;
      F += w; F1 += w * dual[k].x; F2 += w * dual[k].x2; A += std::abs(w);
    }
    if (!(F > 1e-11 * A)) {
      // a heavy label, far under the vacuum's character: its terms cancel to rounding, so it is summed
      // directly (it converges, being heavy), or left out where even that is under rounding
      const double q = fd::exp(-beta), h = K.h[a];
      double v = 0, x = 0, x2 = 0, w = fd::exp(-beta * h);
      bool done = false;
      for (int N = 0; N <= MAX_LEVEL; N++) {
        const double t = (N <= KEEP ? K.d[a][N] : K.rocha(a, N)) * w, e = h + N;
        v += t; x += t * e; x2 += t * e * e;
        w *= q;
        if (N > 4 && t < 1e-17 * v) { done = true; break; }
      }
      out[a] = done && v > 0 ? Chi{lnScale ? v * fd::exp(-*lnScale) : v, x / v, x2 / v} : Chi{0, h, h * h};
      continue;
    }
    const double m1 = F1 / F, x = (u + 1) * c24 - u * m1;
    const double var = (2 * u / beta) * (c24 - m1) + u * u * (F2 / F - m1 * m1);
    out[a] = {pref * F, x, var + x * x};
  }
}

std::complex<double> character(Theory t, int a, double tau1, double tau2) {
  const Kac &K = *model(t).K;
  // q = e^(2πiτ); q^(h − c/24) Σ_N d(N) q^N, levels while |q|^N matters
  const double aq = fd::exp(-2 * PI * tau2);
  const std::complex<double> q(aq * fd::cos(2 * PI * tau1), aq * fd::sin(2 * PI * tau1));
  const double e = K.h[a] - K.c / 24;
  std::complex<double> sum = 0, qN = 1;
  for (int N = 0; N <= MAX_LEVEL; N++) {
    sum += level(t, a, N) * qN;
    qN *= q;
    if (std::abs(qN) * (1 + level(t, a, N + 1)) < 1e-18 * std::abs(sum)) break;
  }
  const double mag = fd::exp(-2 * PI * tau2 * e), ph = 2 * PI * tau1 * e;
  return sum * std::complex<double>(mag * fd::cos(ph), mag * fd::sin(ph));
}

} // namespace forte::cft::minimal
