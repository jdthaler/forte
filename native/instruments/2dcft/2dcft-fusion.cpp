// 2dcft-fusion.cpp — what two primaries fuse into (2dcft-fusion.h).

#include "2dcft-fusion.h"

#include <algorithm>
#include <cmath>
#include <complex>
#include <cstdlib>

#include "2dcft-rational.h"
#include "forte/fdlibm.h"

namespace forte::cft::fusion {

namespace fd = forte::fdlibm;

namespace {

constexpr double PI = 3.14159265358979323846;
constexpr double SAME = 1e-7; // two weights this close are one

// ---- SU(2) and SU(3) ----

// SU(2)'s fusion number at Coxeter number h (labels 1 … h − 1), and the sine its quantum dimensions are ratios of
bool su2(int h, int i, int j, int k) { return k > std::abs(i - j) && k < std::min(i + j, 2 * h - i - j) && ((i + j + k) & 1); }
double sine(int h, int k) { return fd::sin(PI * k / h); }
// the odds of k in i × j, d_k/(d_i d_j)
double su2Odds(int h, int i, int j, int k) { return su2(h, i, j, k) ? sine(h, k) * sine(h, 1) / (sine(h, i) * sine(h, j)) : 0; }

// SU(3) at height H = level + 3: its weights as (a, b), a, b ≥ 1, a + b < H. S up to a factor: Σ_w ε(w) e^(−2πi (w·λ, μ)/H)
std::complex<double> su3S(int H, int a, int b, int c, int d) {
  // λ's three orthogonal components times 3, and μ's: (2a + b, −a + b, −a − 2b)
  const int x[3] = {2 * a + b, b - a, -a - 2 * b}, y[3] = {2 * c + d, d - c, -c - 2 * d};
  static constexpr int W[6][4] = {{0, 1, 2, 1}, {1, 2, 0, 1}, {2, 0, 1, 1}, {1, 0, 2, -1}, {0, 2, 1, -1}, {2, 1, 0, -1}};
  std::complex<double> s = 0;
  for (const auto &w : W) {
    const double ph = -2 * PI * (x[w[0]] * y[0] + x[w[1]] * y[1] + x[w[2]] * y[2]) / (9.0 * H);
    s += static_cast<double>(w[3]) * std::complex<double>(fd::cos(ph), fd::sin(ph));
  }
  return s;
}
double su3Dim(int H, int a, int b) { return sine(H, a) * sine(H, b) * sine(H, a + b); } // (up to a factor)
constexpr int SU3_MAX = 32; // the weights at a height, at most (W₃(6, 7)'s 7: fifteen)
// λ × μ's fusion numbers with every weight ν of the height (Verlinde), and the weights
int su3Fuse(int H, int a, int b, int c, int d, int (*nu)[2], double *N) {
  int n = 0;
  for (int e = 1; e < H; e++) for (int f = 1; e + f < H; f++) { nu[n][0] = e; nu[n][1] = f; N[n] = 0; n++; }
  double norm = 0;
  for (int s = 0; s < n; s++) {
    const std::complex<double> one = su3S(H, 1, 1, nu[s][0], nu[s][1]);
    norm += std::norm(one);
    const std::complex<double> f = su3S(H, a, b, nu[s][0], nu[s][1]) * su3S(H, c, d, nu[s][0], nu[s][1]) / one;
    for (int k = 0; k < n; k++) N[k] += (f * std::conj(su3S(H, nu[k][0], nu[k][1], nu[s][0], nu[s][1]))).real();
  }
  for (int k = 0; k < n; k++) N[k] = std::round(N[k] / norm);
  return n;
}

// ---- The E graphs ----

// the pairs (λ, λ̄) of E's invariant at Coxeter number h: blocks, each of which pairs with itself all through, and E₇'s
// (3 + 15) with 9
struct Pairs { int n = 0, l[32], lb[32]; };
Pairs pairsOf(int h) {
  Pairs P;
  const auto add = [&](int a, int b) { P.l[P.n] = a; P.lb[P.n] = b; P.n++; };
  const auto block = [&](std::initializer_list<int> v) { for (int a : v) for (int b : v) add(a, b); };
  if (h == 12) { block({1, 7}); block({4, 8}); block({5, 11}); }
  else if (h == 18) { block({1, 17}); block({5, 13}); block({7, 11}); block({9}); add(3, 9); add(15, 9); add(9, 3); add(9, 15); }
  else { block({1, 11, 19, 29}); block({7, 13, 17, 23}); }
  return P;
}
bool exponent(int h, int l) {
  const Pairs P = pairsOf(h);
  for (int i = 0; i < P.n; i++) if (P.l[i] == l && P.lb[i] == l) return true;
  return false;
}
// The graph's eigenvector of exponent λ, of length one: three arms (one, two and n − 4 nodes long) on a node. Along an
// arm of L nodes it goes as sin θ(L + 1 − d) at the d-th from the middle, θ = πλ/h. Returns its nodes: the middle, then
// the arms', the longest arm's end last: the node 1 of the graph's algebra (Pasquier).
int eigenvector(int h, int l, double *v) {
  const int arm[3] = {1, 2, h == 12 ? 2 : h == 18 ? 3 : 4};
  const double th = PI * l / h;
  double at[3], mid = 1;
  int zero[3], nz = 0;
  for (int k = 0; k < 3; k++) { at[k] = fd::sin(th * (arm[k] + 1)); if (std::fabs(at[k]) < 1e-9) zero[nz++] = k; }
  double c[3] = {0, 0, 0};
  if (nz == 0) for (int k = 0; k < 3; k++) c[k] = 1 / at[k];
  else { // (the middle is a node of the wave: two arms hold it, each against the other)
    mid = 0;
    c[zero[0]] = 1 / fd::sin(th * arm[zero[0]]); c[zero[1]] = -1 / fd::sin(th * arm[zero[1]]);
  }
  int n = 0;
  v[n++] = mid;
  for (int k = 0; k < 3; k++) for (int d = 1; d <= arm[k]; d++) v[n++] = c[k] * fd::sin(th * (arm[k] + 1 - d));
  double s = 0;
  for (int i = 0; i < n; i++) s += v[i] * v[i];
  for (int i = 0; i < n; i++) v[i] /= std::sqrt(s);
  return n;
}
// |M_λμν|, the graph's algebra (the node 1: the end of the longest arm, the last here), or SU(2)'s fusion number where a
// label is no exponent
double graphM(int h, int l, int m, int n) {
  if (!su2(h, l, m, n)) return 0;
  if (!exponent(h, l) || !exponent(h, m) || !exponent(h, n)) return 1;
  double a[8], b[8], c[8], one[8], s = 0;
  eigenvector(h, l, a); eigenvector(h, m, b);
  const int N = eigenvector(h, n, c);
  eigenvector(h, 1, one);
  for (int i = 0; i < N; i++) s += a[i] * b[i] * c[i] / one[i];
  s = std::fabs(s);
  return s < 1e-9 ? 0 : s;
}

// ---- A theory's factors ----

// Each a family of labels: KAC, a minimal model (m, its series and the side its graph is on); PF, the ℤ_k parafermions;
// COSET, SU(2)_k × SU(2)_l/SU(2)_{k+l}; W3, W₃(k, k + 1)
struct Factor { enum Kind { KAC, PF, COSET, W3 } kind = KAC; int k = 3, l = 0; char series = 'A', side = 0; };
constexpr int SLOTS = LABELS / 2; // a product's factor's labels, at most: a lone factor may have twice as many

Factor minimalOf(Theory t) { return {Factor::KAC, minimalM(t), 0, minimalSeries(t), minimalSide(t)}; }
int factorsOf(Theory t, Factor *f) {
  const int i = static_cast<int>(t);
  if (i >= MINIMAL0 && i < ISING0) { f[0] = minimalOf(t); return 1; }
  if (i >= ISING0 && i < BEYOND0) { f[0] = minimalOf(static_cast<Theory>(MINIMAL0)); f[1] = minimalOf(static_cast<Theory>(i - ISING0 + MINIMAL0)); return 2; }
  const rational::Entry &e = rational::entry(t);
  switch (e.kind) {
    case 'Z': f[0] = {Factor::PF, e.a}; return 1;
    case 'N': f[0] = {Factor::COSET, e.a - 2, 2}; return 1;
    case 'C': f[0] = {Factor::COSET, e.a, e.b}; return 1;
    case 'W': f[0] = {Factor::W3, e.a}; return 1;
    default: f[0] = f[1] = Factor{Factor::KAC, 4}; return 2; // (the tricritical Ising model squared)
  }
}
// A factor's labels, a[0], a[1] …: KAC, the A side's label and the other's (both A's on the A series; on D ν, then g; on
// E the place of its pair); PF, l and m; COSET, r, s and t from 0, and on the fixed label which half; W3, the two weights.
struct Label { int a[LABELS] = {}; };
int coxeterA(const Factor &f) { return f.series != 'A' && f.side == 'r' ? f.k + 1 : f.k; }       // the A side's Coxeter number
int coxeterG(const Factor &f) { return f.series != 'A' && f.side == 'r' ? f.k : f.k + 1; }       // and the graph's
bool fixedLabel(const Factor &f, const Label &x) { return f.kind == Factor::COSET && f.l == 2 && 2 * x.a[0] == f.k && x.a[1] == 1; }

double kacWeight(int m, int r, int s) { const double u = r * (m + 1) - s * m; return (u * u - 1) / (4.0 * m * (m + 1)); }
double pfWeight(int k, int l, int m) {
  m = ((m % (2 * k)) + 2 * k) % (2 * k);
  if (m > k) m = 2 * k - m;
  return l * (l + 2) / (4.0 * (k + 2)) - m * m / (4.0 * k) + (m > l ? (m - l) / 2.0 : 0);
}
double su3Norm(int a, int b) { return 2.0 * (a * a + a * b + b * b) / 3; }
void weights(const Factor &f, const Label &x, double *h, double *hb) {
  switch (f.kind) {
    case Factor::KAC: {
      const int hc = coxeterG(f);
      int nu = x.a[1], nb = x.a[1];
      if (f.series == 'D' && x.a[2]) nb = hc - nu;
      if (f.series == 'E') { const Pairs P = pairsOf(hc); nu = P.l[x.a[1]]; nb = P.lb[x.a[1]]; }
      const bool r = f.series != 'A' && f.side == 'r'; // (the graph's side the r)
      *h = r ? kacWeight(f.k, nu, x.a[0]) : kacWeight(f.k, x.a[0], nu);
      *hb = r ? kacWeight(f.k, nb, x.a[0]) : kacWeight(f.k, x.a[0], nb);
      return;
    }
    case Factor::PF: *h = *hb = pfWeight(f.k, x.a[0], x.a[1]); return;
    case Factor::COSET: {
      const int k = f.k, l = f.l, r = x.a[0], s = x.a[1], t = x.a[2];
      // the vertex operator's weight and the parafermion's; a level up where s passes r + t by two (N = 1's G over its
      // vacuum, 3/2 and not 1/2: the state it would be is null); and the fixed label's second half a level up
      const double u = (r + 1) * (k + l + 2) - (t + 1) * (k + 2);
      *h = *hb = (u * u - l * l) / (4.0 * l * (k + 2) * (k + l + 2)) + pfWeight(l, s, r - t)
                 + (s >= r + t + 2 || l - s >= (k - r) + (k + l - t) + 2 ? 1 : 0) + x.a[3];
      return;
    }
    case Factor::W3: {
      const int p = f.k;
      *h = *hb = (su3Norm((p + 1) * x.a[0] - p * x.a[2], (p + 1) * x.a[1] - p * x.a[3]) - 2) / (2.0 * p * (p + 1));
      return;
    }
  }
}
// Every label of a factor, each primary once: of those that name one (the coset's identification, (r, s) and
// (m − r, m + 1 − s)), the first
template <class F> void labelsDo(const Factor &f, F each) {
  Label x;
  const auto first = [](const Label &a, const Label &b) { for (int i = 0; i < LABELS; i++) if (a.a[i] != b.a[i]) return a.a[i] < b.a[i]; return true; };
  switch (f.kind) {
    case Factor::KAC: {
      const int ha = coxeterA(f), hc = coxeterG(f);
      const Pairs P = f.series == 'E' ? pairsOf(hc) : Pairs{};
      const int top = f.series == 'E' ? P.n : hc;
      for (x.a[0] = 1; x.a[0] < ha; x.a[0]++) for (x.a[1] = f.series == 'E' ? 0 : 1; x.a[1] < top; x.a[1]++) {
        Label y = x;
        y.a[0] = ha - x.a[0]; y.a[1] = hc - x.a[1];
        if (f.series == 'E') for (int i = 0; i < P.n; i++) if (P.l[i] == hc - P.l[x.a[1]] && P.lb[i] == hc - P.lb[x.a[1]]) y.a[1] = i;
        if (!first(x, y)) continue;
        x.a[2] = 0;
        if (f.series != 'D') { each(x); continue; }
        // D: at h ≡ 0 mod 4 an odd ν pairs with itself (g = 0) and an even one with J ν (g = 1); at h ≡ 2 mod 4 every ν is
        // odd, and pairs with both
        const bool odd = x.a[1] & 1;
        if (hc % 4 == 0) { x.a[2] = !odd; each(x); }
        else if (odd) for (x.a[2] = 0; x.a[2] < 2; x.a[2]++) each(x);
        x.a[2] = 0;
      }
      return;
    }
    case Factor::PF:
      for (x.a[0] = 0; x.a[0] <= f.k; x.a[0]++) for (x.a[1] = x.a[0] & 1; x.a[1] < 2 * f.k; x.a[1] += 2) {
        Label y; y.a[0] = f.k - x.a[0]; y.a[1] = (x.a[1] + f.k) % (2 * f.k);
        if (first(x, y)) each(x);
      }
      return;
    case Factor::COSET:
      for (x.a[0] = 0; x.a[0] <= f.k; x.a[0]++) for (x.a[1] = 0; x.a[1] <= f.l; x.a[1]++) for (x.a[2] = (x.a[0] + x.a[1]) & 1; x.a[2] <= f.k + f.l; x.a[2] += 2) {
        Label y; y.a[0] = f.k - x.a[0]; y.a[1] = f.l - x.a[1]; y.a[2] = f.k + f.l - x.a[2];
        if (!first(x, y)) continue;
        for (x.a[3] = 0; x.a[3] < (first(y, x) ? 2 : 1); x.a[3]++) each(x);
        x.a[3] = 0;
      }
      return;
    case Factor::W3: {
      const int p = f.k;
      for (x.a[0] = 1; x.a[0] < p; x.a[0]++) for (x.a[1] = 1; x.a[0] + x.a[1] < p; x.a[1]++)
        for (x.a[2] = 1; x.a[2] < p + 1; x.a[2]++) for (x.a[3] = 1; x.a[2] + x.a[3] < p + 1; x.a[3]++) {
          const auto turn = [&](const Label &u) { Label v; v.a[0] = p - u.a[0] - u.a[1]; v.a[1] = u.a[0]; v.a[2] = p + 1 - u.a[2] - u.a[3]; v.a[3] = u.a[2]; return v; };
          const Label y = turn(x), z = turn(y);
          if (first(x, y) && first(x, z)) each(x);
        }
      return;
    }
  }
}
// what a × b leaves a factor in: each(c, its odds), any of a primary's labels (they add up to 1)
template <class F> void fuseDo(const Factor &f, const Label &a, const Label &b, F each) {
  Label c;
  switch (f.kind) {
    case Factor::KAC: {
      const int ha = coxeterA(f), hc = coxeterG(f);
      if (f.series == 'E') {
        const Pairs P = pairsOf(hc);
        double w[32], sum = 0;
        for (int i = 0; i < P.n; i++) {
          const double M = graphM(hc, P.l[a.a[1]], P.l[b.a[1]], P.l[i]) * graphM(hc, P.lb[a.a[1]], P.lb[b.a[1]], P.lb[i]);
          sum += w[i] = M > 0 ? M * std::sqrt(sine(hc, P.l[i]) * sine(hc, P.lb[i])) : 0;
        }
        for (c.a[0] = 1; c.a[0] < ha; c.a[0]++) {
          const double pr = su2Odds(ha, a.a[0], b.a[0], c.a[0]);
          if (pr > 0) for (c.a[1] = 0; c.a[1] < P.n; c.a[1]++) if (w[c.a[1]] > 0) each(c, pr * w[c.a[1]] / sum);
        }
        return;
      }
      c.a[2] = a.a[2] ^ b.a[2];
      for (c.a[0] = 1; c.a[0] < ha; c.a[0]++) {
        const double pr = su2Odds(ha, a.a[0], b.a[0], c.a[0]);
        if (pr > 0) for (c.a[1] = 1; c.a[1] < hc; c.a[1]++) { const double ps = su2Odds(hc, a.a[1], b.a[1], c.a[1]); if (ps > 0) each(c, pr * ps); }
      }
      return;
    }
    case Factor::PF:
      c.a[1] = (a.a[1] + b.a[1]) % (2 * f.k);
      for (c.a[0] = 0; c.a[0] <= f.k; c.a[0]++) { const double p = su2Odds(f.k + 2, a.a[0] + 1, b.a[0] + 1, c.a[0] + 1); if (p > 0) each(c, p); }
      return;
    case Factor::COSET: {
      const int K[3] = {f.k + 2, f.l + 2, f.k + f.l + 2};
      const bool fa = fixedLabel(f, a) && 2 * a.a[2] == f.k + f.l, fb = fixedLabel(f, b) && 2 * b.a[2] == f.k + f.l;
      // S_xf/S_1f, f the fixed label: ± 1 on even labels, else 0
      const auto sign = [](const Label &x) { return (x.a[0] | x.a[1] | x.a[2]) & 1 ? 0 : ((x.a[0] + x.a[1] + x.a[2]) / 2) & 1 ? -1 : 1; };
      for (c.a[0] = 0; c.a[0] <= f.k; c.a[0]++) {
        const double p0 = su2Odds(K[0], a.a[0] + 1, b.a[0] + 1, c.a[0] + 1);
        if (p0 > 0) for (c.a[1] = 0; c.a[1] <= f.l; c.a[1]++) {
          const double p1 = su2Odds(K[1], a.a[1] + 1, b.a[1] + 1, c.a[1] + 1);
          if (p1 > 0) for (c.a[2] = 0; c.a[2] <= f.k + f.l; c.a[2]++) {
            const double p = p0 * p1 * su2Odds(K[2], a.a[2] + 1, b.a[2] + 1, c.a[2] + 1);
            if (!(p > 0)) continue;
            const bool fc = fixedLabel(f, c) && 2 * c.a[2] == f.k + f.l;
            c.a[3] = 0;
            if (fa && fb) { // (the half of each: those c whose sign is theirs, twice as often)
              const int s = sign(c) * (a.a[3] == b.a[3] ? 1 : -1);
              if (s >= 0) each(c, s > 0 ? 2 * p : p);
            } else if (fc && (fa || fb)) { // (kept or exchanged)
              const int half = fa ? a.a[3] : b.a[3], s = sign(fa ? b : a);
              if (s != 0) { c.a[3] = s > 0 ? half : 1 - half; each(c, p); }
              else for (c.a[3] = 0; c.a[3] < 2; c.a[3]++) each(c, p / 2);
            } else if (fc) for (c.a[3] = 0; c.a[3] < 2; c.a[3]++) each(c, p / 2);
            else each(c, p);
          }
        }
      }
      return;
    }
    case Factor::W3: {
      int n1[SU3_MAX][2], n2[SU3_MAX][2];
      double N1[SU3_MAX], N2[SU3_MAX];
      const int p = f.k, c1 = su3Fuse(p, a.a[0], a.a[1], b.a[0], b.a[1], n1, N1), c2 = su3Fuse(p + 1, a.a[2], a.a[3], b.a[2], b.a[3], n2, N2);
      const double d1 = su3Dim(p, a.a[0], a.a[1]) * su3Dim(p, b.a[0], b.a[1]) / su3Dim(p, 1, 1), d2 = su3Dim(p + 1, a.a[2], a.a[3]) * su3Dim(p + 1, b.a[2], b.a[3]) / su3Dim(p + 1, 1, 1);
      for (int i = 0; i < c1; i++) if (N1[i] > 0) for (int j = 0; j < c2; j++) if (N2[j] > 0) {
        c.a[0] = n1[i][0]; c.a[1] = n1[i][1]; c.a[2] = n2[j][0]; c.a[3] = n2[j][1];
        each(c, N1[i] * su3Dim(p, n1[i][0], n1[i][1]) / d1 * N2[j] * su3Dim(p + 1, n2[j][0], n2[j][1]) / d2);
      }
      return;
    }
  }
}

// a product's operator from its factors' labels, and back
Op opOf(int nf, const Label &x, const Label &y) { Op o; for (int i = 0; i < LABELS; i++) o.a[i] = nf == 1 ? x.a[i] : i < SLOTS ? x.a[i] : y.a[i - SLOTS]; return o; }
Label labelOf(int nf, const Op &o, int f) { Label x; for (int i = 0; i < (nf == 1 ? LABELS : SLOTS); i++) x.a[i] = o.a[f * SLOTS + i]; return x; }

// whether k strikes a primary of these weights: its own, or its mirror image's (a pair, 2dcft-keys.h)
bool strikes(const KeyField &k, double h, double hb, double near = SAME) {
  return (std::fabs(k.h - h) < near && std::fabs(k.hb - hb) < near) || (k.primary.pair && std::fabs(k.h - hb) < near && std::fabs(k.hb - h) < near);
}
int keyWith(double h, double hb, const KeyField *keys, int n) {
  for (int i = 0; i < n; i++) if (strikes(keys[i], h, hb)) return i;
  return -1;
}

// ---- The two lines ----

// an operator there: its kind (the vertex operators and cosines, σ, τ, ∂X∂̄X), and a vertex operator's m and n
enum { VERTEX = 0, SIGMA = 1, TAU = 2, MARGINAL = 3 };
Op lineOp(int kind, int m = 0, int n = 0) { Op o; o.a[0] = kind; o.a[1] = m; o.a[2] = n; return o; }

// (m, n) at R² = p/q taken to its class's lightest (2dcft-keys.h): j = mq + np and j̄ = mq − np into (−pq, pq]
void reduce(int p, int q, int *m, int *n) {
  const int pq = p * q;
  int j = *m * q + *n * p, jb = *m * q - *n * p;
  const auto wrap = [&](int x) { x %= 2 * pq; if (x <= -pq) x += 2 * pq; if (x > pq) x -= 2 * pq; return x; };
  j = wrap(j); jb = wrap(jb);
  *m = (j + jb) / (2 * q); *n = (j - jb) / (2 * p);
}
// the operator as a key strikes it: with spin, a pair, named by the one of h > h̄
KeyField lineField(double R, const Op &o) {
  KeyField k;
  if (o.a[0] == MARGINAL) { k.probe = MODULUS; k.h = k.hb = 1; return k; }
  if (o.a[0] != VERTEX) { k.probe = PRIMARY; k.primary.m = k.primary.n = 0; k.primary.sector = o.a[0]; k.h = k.hb = o.a[0] == SIGMA ? 1.0 / 16 : 9.0 / 16; return k; }
  int m = o.a[1], n = o.a[2];
  if (m == 0 && n == 0) return k; // (the identity)
  if (m < 0 || (m == 0 && n < 0)) { m = -m; n = -n; }
  if (m * n < 0) n = -n; // (h − h̄ = mn)
  k.probe = PRIMARY; k.primary.m = m; k.primary.n = n; k.primary.sector = 0; k.primary.pair = m * n != 0;
  k.h = (m / R + n * R) * (m / R + n * R) / 4; k.hb = (m / R - n * R) * (m / R - n * R) / 4;
  return k;
}
// K(k) of the modulus k² = x, by the arithmetic and geometric means
double ellipticK(double x) {
  double a = 1, b = std::sqrt(1 - x);
  for (int i = 0; i < 40 && std::fabs(a - b) > 1e-15 * a; i++) { const double c = (a + b) / 2; b = std::sqrt(a * b); a = c; }
  return PI / (2 * a);
}

constexpr double HEAVIEST = 64;   // the heaviest Δ a ring plays (D_MAX)
constexpr double LATTICE_LN = 30; // a cosine this many e-folds under the likeliest is left out

int lineChannels(Theory t, double R, const Op &a, const KeyField &b, double tau, const KeyField *keys, int nk, Channel *out) {
  // the frame R ≥ 1, where the keys' classes are (T-duality: (m, n) at R is (n, m) at 1/R)
  const bool swapped = R < 1;
  const double Rd = swapped ? 1 / R : R;
  int p = 0, q = 0;
  const bool rational = rationalSquare(Rd, &p, &q);
  int count = 0;
  double sum = 0;
  const auto add = [&](Op o, double w) {
    if (!(w > 0) || count >= CHANNELS) return;
    if (o.a[0] == VERTEX) {
      if (swapped) std::swap(o.a[1], o.a[2]);
      if (rational) reduce(p, q, &o.a[1], &o.a[2]);
      if (swapped) std::swap(o.a[1], o.a[2]);
      if (std::abs(o.a[1]) > KEY_CHARGE || std::abs(o.a[2]) > KEY_CHARGE) return;
      if (t == ORBIFOLD && (o.a[1] < 0 || (o.a[1] == 0 && o.a[2] < 0))) { o.a[1] = -o.a[1]; o.a[2] = -o.a[2]; }
    }
    Channel &c = out[count];
    c.op = o; c.field = lineField(R, o);
    if (c.field.h + c.field.hb > HEAVIEST) return; // (heavier than a ring plays: the other outcome's)
    for (int i = 0; i < count; i++) if (out[i].op == o) { out[i].p += w; sum += w; return; }
    c.p = w; sum += w; count++;
  };
  const int ka = a.a[0], kb = b.probe == ENERGY ? VERTEX : b.probe == MODULUS ? MARGINAL : b.primary.sector;
  const int bm = b.probe == PRIMARY ? b.primary.m : 0, bn = b.probe == PRIMARY ? b.primary.n : 0;
  // the vertex operators b strikes: its own and its conjugate (a cosine's two halves), and their mirror images
  const int struck[4][2] = {{bm, bn}, {-bm, -bn}, {bm, -bn}, {-bm, bn}}, ns = b.primary.pair ? 4 : 2;
  const bool aOne = ka == VERTEX && a.a[1] == 0 && a.a[2] == 0, bOne = kb == VERTEX && bm == 0 && bn == 0;
  if (bOne) add(a, 1);
  else if (aOne) { // (any of the key's operators)
    if (kb == VERTEX) for (int i = 0; i < ns; i++) add(lineOp(VERTEX, struck[i][0], struck[i][1]), 1);
    else add(lineOp(kb), 1);
  } else if (ka == VERTEX && kb == VERTEX) {
    for (int i = 0; i < ns; i++) {
      int m = a.a[1] + struck[i][0], n = a.a[2] + struck[i][1];
      if (swapped) std::swap(m, n);
      if (rational) reduce(p, q, &m, &n);
      if (swapped) std::swap(m, n);
      if (t == ORBIFOLD && m == 0 && n == 0) { add(lineOp(VERTEX), 0.5); add(lineOp(MARGINAL), 0.5); }
      else add(lineOp(VERTEX, m, n), 1);
    }
  } else if (ka == MARGINAL && kb == MARGINAL) add(lineOp(VERTEX), 1);
  else if (ka == MARGINAL || kb == MARGINAL) {
    const int o = ka == MARGINAL ? kb : ka;
    if (o != VERTEX) add(lineOp(o == SIGMA ? TAU : SIGMA), 1);
    else if (ka == VERTEX) add(a, 1);
    else for (int i = 0; i < ns; i++) add(lineOp(VERTEX, struck[i][0], struck[i][1]), 1);
  } else if (ka == VERTEX || kb == VERTEX) { add(lineOp(SIGMA), 1); add(lineOp(TAU), 1); }
  else {
    // two twist fields: 𝟙 (or ∂X∂̄X) and every cosine
    add(ka == kb ? lineOp(VERTEX) : lineOp(MARGINAL), 1);
    if (rational) {
      for (int m = -p; m <= p; m++) for (int n = -q; n <= q; n++) {
        const int j = m * q + n * p, jb = m * q - n * p, pq = p * q;
        if (j <= -pq || j > pq || jb <= -pq || jb > pq || (j == 0 && jb == 0)) continue;
        add(swapped ? lineOp(VERTEX, n, m) : lineOp(VERTEX, m, n), 1);
      }
    } else {
      // (the two strikes 2 tau periods apart: x = e^(−4π tau); a strike as sharp as a hundredth of one at the sharpest)
      const double x = fd::exp(-4 * PI * std::max(tau, 0.01)), up = PI * ellipticK(1 - x) / ellipticK(x);
      const double most = std::min(HEAVIEST, LATTICE_LN / up);
      const int M = std::min(KEY_CHARGE, (int)std::floor(R * std::sqrt(2 * most))), N = std::min(KEY_CHARGE, (int)std::floor(std::sqrt(2 * most) / R));
      for (int m = 0; m <= M; m++) for (int n = m == 0 ? 1 : -N; n <= N; n++) {
        const double D = (m * m / (R * R) + n * n * R * R) / 2;
        if (D <= most) add(lineOp(VERTEX, m, n), 2 * fd::exp(-up * D));
      }
    }
  }
  // (at a rational radius a key has its class's exact weights, 1/4pq or more apart, and R² is within a millionth of p/q)
  for (int i = 0; i < count; i++) {
    out[i].p /= sum;
    out[i].key = -1;
    for (int k = 0; k < nk && out[i].key < 0; k++)
      if (keys[k].probe == out[i].field.probe && (keys[k].probe != PRIMARY || (keys[k].primary.sector == out[i].field.primary.sector && strikes(keys[k], out[i].field.h, out[i].field.hb, rational ? 1e-4 : SAME)))) out[i].key = k;
  }
  return count;
}

} // namespace

bool has(Theory t) { return t == CIRCLE || t == ORBIFOLD || (static_cast<int>(t) >= MINIMAL0 && static_cast<int>(t) < THEORIES); }

int opsOf(Theory t, double R, const KeyField &k, Op *out, int max) {
  (void)R;
  int n = 0;
  if (t == CIRCLE || t == ORBIFOLD) {
    if (max < 4) return 0;
    if (k.probe == MODULUS) out[n++] = lineOp(MARGINAL);
    else if (k.probe != PRIMARY) out[n++] = lineOp(VERTEX);
    else if (k.primary.sector != 0) out[n++] = lineOp(k.primary.sector);
    else {
      const int a = k.primary.m, b = k.primary.n;
      out[n++] = lineOp(VERTEX, a, b);
      if (t == CIRCLE) out[n++] = lineOp(VERTEX, -a, -b);
      if (k.primary.pair) out[n++] = lineOp(VERTEX, a, -b);
      if (k.primary.pair && t == CIRCLE) out[n++] = lineOp(VERTEX, -a, b);
    }
    return n;
  }
  if (!has(t)) return 0;
  Factor f[2];
  const int nf = factorsOf(t, f);
  labelsDo(f[0], [&](const Label &x) {
    double h, hb;
    weights(f[0], x, &h, &hb);
    if (nf == 1) { if (strikes(k, h, hb) && n < max) out[n++] = opOf(1, x, {}); return; }
    labelsDo(f[1], [&](const Label &y) {
      double g, gb;
      weights(f[1], y, &g, &gb);
      if (strikes(k, h + g, hb + gb) && n < max) out[n++] = opOf(2, x, y);
    });
  });
  return n;
}

int channels(Theory t, double R, const Op &a, const KeyField &b, double tau, const KeyField *keys, int n, Channel *out, double *listed) {
  if (listed) *listed = t == CIRCLE || t == ORBIFOLD ? 1 : 0;
  if (t == CIRCLE || t == ORBIFOLD) return lineChannels(t, R, a, b, tau, keys, n, out);
  if (!has(t)) return 0;
  Factor f[2];
  const int nf = factorsOf(t, f);
  Op struck[OPS];
  const int ns = opsOf(t, R, b, struck, OPS);
  int count = 0;
  double sum = 0;
  const auto add = [&](const Label &x, const Label &y, double p) {
    double h, hb, g = 0, gb = 0;
    weights(f[0], x, &h, &hb);
    if (nf == 2) weights(f[1], y, &g, &gb);
    const int k = keyWith(h + g, hb + gb, keys, n);
    if (k < 0 || count >= CHANNELS) return; // (one of the primaries past the 48 listed)
    Channel &c = out[count++];
    c.op = opOf(nf, x, y); c.field = keys[k]; c.key = k; c.p = p;
    sum += p;
  };
  for (int i = 0; i < ns; i++)
    fuseDo(f[0], labelOf(nf, a, 0), labelOf(nf, struck[i], 0), [&](const Label &x, double p) {
      if (nf == 1) add(x, {}, p);
      else fuseDo(f[1], labelOf(nf, a, 1), labelOf(nf, struck[i], 1), [&](const Label &y, double r) { add(x, y, p * r); });
    });
  for (int i = 0; i < count; i++) out[i].p /= sum;
  if (listed) *listed = ns > 0 ? sum / ns : 0;
  return count;
}

} // namespace forte::cft::fusion
