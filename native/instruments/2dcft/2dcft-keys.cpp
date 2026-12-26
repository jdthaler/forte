// 2dcft-keys.cpp — primaries as keys (2dcft-keys.h).

#include "2dcft-keys.h"

#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <numeric>

#include "forte/fdlibm.h"

namespace forte::cft {

namespace {

constexpr double SAME = 1e-9;   // two weights this close are one
constexpr double RATIONAL_NEAR = 1e-6; // R² this close to p/q (relatively) is p/q: the presets' radii to six places, as the
                                       // Dirac point's (2dcft-massive.h DIRAC_NEAR)
constexpr double LN4 = 1.38629436111989061883;
constexpr double KEY_D = 64;    // the heaviest Δ a key reaches for (the highest a ring plays, D_MAX)
constexpr int KEY_DENOMINATOR = 8; // R as a/b, b up to this, is a radius of whole 2j (as √(p/q) of a whole √pq is)

double spinOf(const KeyField &k) { return k.h - k.hb; }
// a kind of operator: a vertex operator or cosine (with its (h, h̄)), σ, τ, ∂X∂̄X, or one of a theory's list
int kindOf(const KeyField &k) { return k.probe == MODULUS ? 3 : k.primary.sector; }
// lighter first: by Δ, then its spin (as the model lists a theory's primaries: 2dcft-model.h primaries), then its kind
// (on the orbifold a cosine before σ or τ of the same weights)
bool lighter(const KeyField &a, const KeyField &b) {
  const double da = a.h + a.hb, db = b.h + b.hb;
  if (std::fabs(da - db) > SAME) return da < db;
  if (std::fabs(spinOf(a) - spinOf(b)) > SAME) return spinOf(a) < spinOf(b);
  return kindOf(a) < kindOf(b);
}
bool sameWeights(const KeyField &a, const KeyField &b) { return std::fabs(a.h - b.h) <= SAME && std::fabs(a.hb - b.hb) <= SAME; }

// The lightest `max` keys, kept in order as candidates come: a candidate one already has (of the same weights, and, where kinds
// are told apart, as the orbifold's are, the same kind, but for one known by its weights alone) is not taken again; past max the heaviest goes. Of a primary with spin
// and its mirror image only the one of h > h̄ is taken, for the two (every theory's primaries come with their mirror images).
struct Lightest {
  KeyField *out; int max; bool kinds; int n = 0;
  void take(KeyField k) {
    if (max <= 0 || spinOf(k) < -SAME) return;
    k.primary.pair = spinOf(k) > SAME;
    const bool above = k.primary.up || k.primary.upb; // (known by its weights alone: 2dcft-fields.h)
    for (int i = 0; i < n; i++) if (sameWeights(out[i], k) && (above || !kinds || kindOf(out[i]) == kindOf(k))) return;
    if (n == max && !lighter(k, out[n - 1])) return;
    int i = n < max ? n++ : n - 1;
    while (i > 0 && lighter(k, out[i - 1])) { out[i] = out[i - 1]; i--; }
    out[i] = k;
  }
};

KeyField vertexKey(int m, int n, double R, bool cosine) {
  KeyField k;
  k.probe = PRIMARY;
  if (cosine && (m < 0 || (m == 0 && n < 0))) { m = -m; n = -n; } // (cos: (m, n) and (−m, −n) one)
  k.primary.m = m; k.primary.n = n; k.primary.sector = 0;
  k.h = (m / R + n * R) * (m / R + n * R) / 4; k.hb = (m / R - n * R) * (m / R - n * R) / 4;
  return k;
}

} // namespace

bool rationalSquare(double R, int *p, int *q) {
  if (!(R > 0)) return false;
  const double r2 = dual(R) * dual(R);
  for (int b = 1; 2 * b <= LOCK_MAX; b++) {
    const long a = std::lround(r2 * b);
    if (a < 1 || 2 * a * b > LOCK_MAX) break; // (a grows with b: past LOCK_MAX no larger b brings it back)
    if (std::gcd((long)b, a) != 1 || std::fabs(r2 - (double)a / b) > RATIONAL_NEAR * r2) continue;
    *p = (int)a; *q = b;
    return true;
  }
  return false;
}

int circleClasses(int p, int q, double *h, double *hb, int max) {
  // each class (j, j̄), both in (−pq, pq], is reached by one (m, n) in the box: m = (j + j̄)/2q, n = (j − j̄)/2p
  const int pq = p * q;
  int n = 0;
  for (int a = -p; a <= p; a++) for (int b = -q; b <= q; b++) {
    const int j = a * q + b * p, jb = a * q - b * p;
    if (j <= -pq || j > pq || jb <= -pq || jb > pq) continue;
    if (n < max) { h[n] = (double)j * j / (4.0 * pq); hb[n] = (double)jb * jb / (4.0 * pq); }
    n++;
  }
  return std::min(n, max);
}

CrossSectors crossSectors(double h, double hb, double bL, double bR, double Ug, double T, double Tg) {
  namespace fd = forte::fdlibm;
  const double a = std::sqrt(h), b = std::sqrt(hb), d2 = (a - b) * (a - b);
  double lug = 0, lt = 0, ltg = 0;
  for (const double beta : {bL, bR}) {
    double ug = 0, tw = 0, tg = 0; // Σ 1/(r(e^(βr) + 1)); Σ n_r/r; Σ 1/(r(e^(βr) + 1)) over the half-integers
    for (int i = 1; 0.5 * i * beta < 40; i++) {
      const double r = 0.5 * i, e = fd::exp(beta * r);
      if (i % 2 == 0) ug += 1 / (r * (e + 1));
      else { tw += 1 / (r * (e - 1)); tg += 1 / (r * (e + 1)); }
    }
    lug += -beta * d2 / 4 + 2 * d2 * ug;
    lt += -LN4 * d2 - 2 * d2 * tw;
    ltg += -LN4 * d2 + 2 * d2 * tg;
  }
  return {a * b, Ug * fd::exp(lug), T * fd::exp(lt), Tg * fd::exp(ltg)};
}

namespace {

// ∂X∂̄X's key
KeyField modulusKey() { KeyField d; d.probe = MODULUS; d.h = d.hb = 1; return d; }
KeyField twistKey(int sector) { KeyField s; s.probe = PRIMARY; s.primary.m = s.primary.n = 0; s.primary.sector = sector; s.h = s.hb = sector == 1 ? 1.0 / 16 : 9.0 / 16; return s; }

// every vertex operator (or cosine) at Rd ≥ 1, (m, n) and (−m, −n) one key: as far as Δ ≤ KEY_D, the ellipse
// m²/2R² + n²R²/2 ≤ KEY_D
template <class F> void vertexDo(double Rd, bool orb, F f) {
  const int M = std::min(KEY_CHARGE, (int)std::ceil(Rd * std::sqrt(2 * KEY_D))), N = std::min(KEY_CHARGE, (int)std::ceil(std::sqrt(2 * KEY_D) / Rd));
  for (int a = 0; a <= M; a++) for (int b = -N; b <= N; b++) {
    if (a == 0 && b <= 0) continue;
    const KeyField k = vertexKey(a, b, Rd, orb);
    if (k.h + k.hb <= KEY_D) f(k);
  }
}

// The keys of the lines' extended algebra (2dcft-keys.h)
void extendedKeys(Lightest &keys, double Rd, bool orb) {
  int p = 0, q = 0;
  if (rationalSquare(Rd, &p, &q)) {
    // the classes, each at its lightest, (m, n) in the box
    const int pq = p * q;
    for (int a = -p; a <= p; a++) for (int b = -q; b <= q; b++) {
      const int j = a * q + b * p, jb = a * q - b * p;
      if (j <= -pq || j > pq || jb <= -pq || jb > pq || (j == 0 && jb == 0)) continue;
      KeyField k = vertexKey(a, b, Rd, orb);
      k.h = (double)j * j / (4.0 * pq); k.hb = (double)jb * jb / (4.0 * pq); // (the class's exact weights, at R² = p/q)
      keys.take(k);
    }
  } else vertexDo(Rd, orb, [&](const KeyField &k) { keys.take(k); });
  if (orb) { keys.take(twistKey(1)); keys.take(twistKey(2)); keys.take(modulusKey()); }
}

// The radius a six-place one stands for: √(p/q), or a/b of a small b; else itself
double meant(double Rd) {
  int p = 0, q = 0;
  if (rationalSquare(Rd, &p, &q)) return std::sqrt((double)p / q);
  for (int b = 1; b <= KEY_DENOMINATOR; b++) { const double r = std::round(Rd * b) / b; if (std::fabs(Rd - r) <= RATIONAL_NEAR * Rd) return r; }
  return Rd;
}
// 2|j| of a side of weight h = j², where it is whole; −1 where it is not
int wholeOf(double h) { const double x = 2 * std::sqrt(h), k = std::round(x); return std::fabs(x - k) <= SAME * std::max(1.0, x) ? (int)k : -1; }

// Virasoro's (2dcft-fields.h): every vertex operator or cosine (the model's own, struck first, so that where one above another
// has its weights it is the one kept: it is warm on a warm ring), and those above them, a(2|j| + a) levels up a side of whole 2|j|
void virasoroKeys(Lightest &keys, double Rd, bool orb) {
  Rd = meant(Rd);
  // the currents' own first, ∂X + ∂̄X (not on the orbifold) and ∂X∂̄X, which stay where they are as the radius moves (at
  // R = 1 vertex operators have their weights too)
  KeyField one; one.primary.m = one.primary.n = 0;
  if (!orb) { KeyField j = one; j.probe = PRIMARY; j.primary.up = 1; j.h = 1; keys.take(j); }
  keys.take(modulusKey());
  vertexDo(Rd, orb, [&](const KeyField &k) { keys.take(k); });
  if (orb) for (int sector = 1; sector <= 2; sector++) keys.take(twistKey(sector));
  const auto above = [&](const KeyField &k, bool even) {
    const int j = wholeOf(k.h), jb = wholeOf(k.hb);
    for (int a = 0; a == 0 || (j >= 0 && k.h + k.hb + a * (j + a) <= KEY_D); a++) for (int b = 0; b == 0 || (jb >= 0 && k.h + k.hb + a * (j + a) + b * (jb + b) <= KEY_D); b++) {
      if ((a == 0 && b == 0) || (even && (a + b) % 2 != 0)) continue;
      KeyField x = k;
      x.probe = PRIMARY; x.primary.up = a * (j + a); x.primary.upb = b * (jb + b);
      x.h = k.h + x.primary.up; x.hb = k.hb + x.primary.upb;
      keys.take(x);
    }
  };
  above(one, orb);
  vertexDo(Rd, orb, [&](const KeyField &k) { if (wholeOf(k.h) >= 0 || wholeOf(k.hb) >= 0) above(k, false); });
  // the twisted sector's, (k²/16, l²/16), k and l odd, ±1 mod 8 over σ and ±3 over τ
  if (orb) for (int sector = 1; sector <= 2; sector++) for (int k = 1; k * k <= 16 * KEY_D; k += 2) for (int l = 1; k * k + l * l <= 16 * KEY_D; l += 2) {
    const auto over = [&](int x) { return (x % 8 == 1 || x % 8 == 7) == (sector == 1); };
    if (!over(k) || !over(l)) continue;
    KeyField x = twistKey(sector);
    const int low = sector == 1 ? 1 : 9;
    x.primary.up = (k * k - low) / 16; x.primary.upb = (l * l - low) / 16;
    x.h = k * k / 16.0; x.hb = l * l / 16.0;
    keys.take(x);
  }
}

} // namespace

int keyFields(Algebra a, Theory t, double R, KeyField *out, int max) {
  if (max <= 0) return 0;
  out[0] = KeyField{}; // the identity's: T + T̄
  if (max == 1 || static_cast<int>(t) >= THEORIES) return 1; // (the generic theory: a continuum of primaries, no key)
  Lightest keys{out + 1, std::min(max - 1, KEY_PRIMARIES), t == ORBIFOLD};
  if (t == CIRCLE || t == ORBIFOLD) {
    (a == Algebra::virasoro ? virasoroKeys : extendedKeys)(keys, dual(R), t == ORBIFOLD);
    // below R = 1 the same operators, named in the T-dual frame: (m, n) at R is (n, m) at 1/R
    if (R < 1) for (int i = 0; i < keys.n; i++) if (keys.out[i].probe == PRIMARY && keys.out[i].primary.sector == 0) std::swap(keys.out[i].primary.m, keys.out[i].primary.n);
    return 1 + keys.n;
  }
  const std::vector<Field> &f = fieldsOf(t);
  for (const int i : primariesOf(a, t)) {
    KeyField k; k.probe = PRIMARY; k.primary.m = 0; k.primary.n = 0; k.primary.index = indexOf(t, i); k.h = f[i].h; k.hb = f[i].hb;
    keys.take(k);
  }
  return 1 + keys.n;
}

} // namespace forte::cft
