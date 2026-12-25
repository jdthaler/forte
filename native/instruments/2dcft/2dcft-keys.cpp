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
bool sameKey(const KeyField &a, const KeyField &b) { return kindOf(a) == kindOf(b) && std::fabs(a.h - b.h) <= SAME && std::fabs(a.hb - b.hb) <= SAME; }

// The lightest `max` keys, kept in order as candidates come: a candidate one already has (the same kind, of the same
// weights) is not taken again; past max the heaviest goes. Of a primary with spin and its mirror image only the one of
// h > h̄ is taken, for the two (every theory's primaries come with their mirror images).
struct Lightest {
  KeyField *out; int max, n = 0;
  void take(KeyField k) {
    if (max <= 0 || spinOf(k) < -SAME) return;
    k.primary.pair = spinOf(k) > SAME;
    for (int i = 0; i < n; i++) if (sameKey(out[i], k)) return;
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

int keyFields(Theory t, double R, KeyField *out, int max) {
  if (max <= 0) return 0;
  out[0] = KeyField{}; // the identity's: T + T̄
  if (max == 1 || static_cast<int>(t) >= THEORIES) return 1; // (the generic theory: a continuum of primaries, no key)
  Lightest keys{out + 1, std::min(max - 1, KEY_PRIMARIES)};
  if (t == CIRCLE || t == ORBIFOLD) {
    const bool orb = t == ORBIFOLD;
    const double Rd = dual(R);
    int p = 0, q = 0;
    if (rationalSquare(Rd, &p, &q)) {
      // the classes of the extended algebra (2dcft-keys.h): each at its lightest, (m, n) in the box
      const int pq = p * q;
      for (int a = -p; a <= p; a++) for (int b = -q; b <= q; b++) {
        const int j = a * q + b * p, jb = a * q - b * p;
        if (j <= -pq || j > pq || jb <= -pq || jb > pq || (j == 0 && jb == 0)) continue;
        KeyField k = vertexKey(a, b, Rd, orb);
        k.h = (double)j * j / (4.0 * pq); k.hb = (double)jb * jb / (4.0 * pq); // (the class's exact weights, at R² = p/q)
        keys.take(k);
      }
    } else {
      // every vertex operator (or cosine), (m, n) and (−m, −n) one key: as far as Δ ≤ KEY_D, the ellipse
      // m²/2R² + n²R²/2 ≤ KEY_D (R ≥ 1)
      const int M = (int)std::ceil(Rd * std::sqrt(2 * KEY_D)), N = (int)std::ceil(std::sqrt(2 * KEY_D) / Rd);
      for (int a = 0; a <= std::min(M, KEY_CHARGE); a++) for (int b = -std::min(N, KEY_CHARGE); b <= std::min(N, KEY_CHARGE); b++) {
        if (a == 0 && b <= 0) continue;
        const KeyField k = vertexKey(a, b, Rd, orb);
        if (k.h + k.hb <= KEY_D) keys.take(k);
      }
    }
    if (orb) { // the twist fields σ and τ, and ∂X∂̄X
      KeyField s; s.probe = PRIMARY; s.primary.m = 0; s.primary.n = 0; s.primary.sector = 1; s.h = s.hb = 1.0 / 16; keys.take(s);
      KeyField u = s; u.primary.sector = 2; u.h = u.hb = 9.0 / 16; keys.take(u);
      KeyField d; d.probe = MODULUS; d.h = d.hb = 1; keys.take(d);
    }
    // below R = 1 the same operators, named in the T-dual frame: (m, n) at R is (n, m) at 1/R
    if (R < 1) for (int i = 0; i < keys.n; i++) if (keys.out[i].probe == PRIMARY && keys.out[i].primary.sector == 0) std::swap(keys.out[i].primary.m, keys.out[i].primary.n);
    return 1 + keys.n;
  }
  const std::vector<Field> &f = primaries(t);
  for (int i = 0; i < (int)f.size(); i++) {
    KeyField k; k.probe = PRIMARY; k.primary.m = 0; k.primary.n = 0; k.primary.index = i + 1; k.h = f[i].h; k.hb = f[i].hb;
    keys.take(k);
  }
  return 1 + keys.n;
}

} // namespace forte::cft
