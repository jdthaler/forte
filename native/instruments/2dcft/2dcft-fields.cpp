// 2dcft-fields.cpp — a theory's primaries, Virasoro's and its chiral algebra's (2dcft-fields.h).

#include "2dcft-fields.h"

#include <algorithm>
#include <cmath>
#include <unordered_map>

#include "2dcft-rational.h"
#include "forte/fdlibm.h"

namespace forte::cft {

namespace {

namespace fd = forte::fdlibm;
constexpr double SAME = 1e-9; // two weights this close are one

using Pairs = std::vector<Field>;
bool same(const Field &a, const Field &b) { return std::fabs(a.h - b.h) <= SAME && std::fabs(a.hb - b.hb) <= SAME; }
// lightest first: by Δ, then |spin|, then the one of h > h̄ (as the model lists its own)
bool lighter(const Field &a, const Field &b) {
  const double da = a.h + a.hb, db = b.h + b.hb, sa = std::fabs(a.h - a.hb), sb = std::fabs(b.h - b.hb);
  if (std::fabs(da - db) > SAME) return da < db;
  if (std::fabs(sa - sb) > SAME) return sa < sb;
  return a.h - a.hb > b.h - b.hb + SAME;
}

// ---- Virasoro's, from a theory's states ----

// The states N levels above a Virasoro primary of weight h at central charge c ≥ 1
double level(double c, double h, int N) {
  int null = h < SAME ? 1 : 0; // (the level of its null state, 0: none)
  if (std::fabs(c - 1) < SAME) { const double k = std::round(2 * std::sqrt(h)); if (std::fabs(k * k / 4 - h) < SAME) null = (int)k + 1; }
  return partitions(N) - (null > 0 && N >= null ? partitions(N - null) : 0);
}
bool isKey(const Field &x) { return x.h + x.hb > SAME && x.h > x.hb - SAME; } // (a primary and its mirror image: the one of h > h̄ names both)
// Theory t's to Δ ≤ D (c ≥ 1, no radius), each representation's states taken away from the lightest up, until there are FIELDS keys
Pairs virasoroTo(Theory t, double D, int &found) {
  std::vector<State> held(2048);
  int n;
  while ((n = states(t, 1, D, held.data(), (int)held.size())) >= (int)held.size()) held.resize(4 * held.size());
  const double c = centralCharge(t);
  const auto name = [](double h, double hb) { return (std::llround(h * 1e7) << 32) + std::llround(hb * 1e7); };
  std::unordered_map<long long, double> left; // (h and h̄ to 10⁻⁷)
  left.reserve(2 * n);
  for (int i = 0; i < n; i++) left[name(held[i].h, held[i].hb)] += held[i].count;
  Pairs out;
  found = 0;
  for (int i = 0; i < n && found < FIELDS; i++) {
    const double h = held[i].h, hb = held[i].hb, count = std::round(left[name(h, hb)]);
    if (count < 1) continue;
    out.push_back({h, hb});
    found += isKey(out.back());
    for (int a = 0; h + hb + a <= D + SAME; a++) for (int b = 0; h + hb + a + b <= D + SAME; b++) left[name(h + a, hb + b)] -= count * level(c, h, a) * level(c, hb, b);
  }
  return out;
}

Pairs invariant(Theory t) { // (the model's fields, every one: a minimal model's pairs, a table's representations, a product's)
  Pairs f;
  for (const auto &[h, hb] : ::cft::model::rational::fields(t)) f.push_back({h, hb});
  return f;
}
Pairs virasoroOf(Theory t) {
  if (isMinimal(t)) return invariant(t);
  int found = 0;
  for (double D = 1;; D *= 1.5) { const Pairs f = virasoroTo(t, D, found); if (found >= FIELDS || D >= 32) return f; }
}

// ---- The chiral algebra's ----

double least(std::initializer_list<int> labels, int m, bool r, int x) { // the lightest h_{r,s} of a block, λ in r's place or s's, x the other
  double h = INFINITY;
  for (int l : labels) { const double d = r ? (m + 1) * l - m * x : (m + 1) * x - m * l; h = std::min(h, (d * d - 1) / (4.0 * m * (m + 1))); }
  return h;
}
Pairs minimalExtended(Theory t) {
  const int m = minimalM(t);
  const bool r = minimalSide(t) == 'r';
  const int g = r ? m : m + 1, other = r ? m + 1 : m;
  const char series = minimalSeries(t);
  if (series == 'A' || (series == 'D' && g % 4 == 0)) return invariant(t);
  Pairs f;
  // (g is even, so the other side's number is odd, and (x, λ) = (other − x, g − λ) leaves x its lower half)
  for (int x = 1; x <= (other - 1) / 2; x++) {
    const auto at = [&](std::initializer_list<int> block) { return least(block, m, r, x); };
    const auto paired = [&](double h) { f.push_back({h, h}); };
    if (series == 'D') for (int l = 1; l <= g / 2; l += 2) paired(at({l, g - l}));
    else if (g == 12) { paired(at({1, 7})); paired(at({4, 8})); paired(at({5, 11})); }
    else if (g == 30) { paired(at({1, 11, 19, 29})); paired(at({7, 13, 17, 23})); }
    else { // E₇
      for (int l : {1, 5, 7, 9}) paired(at({l, 18 - l}));
      const double a = at({9}), b = at({3, 15});
      f.push_back({a, b}); f.push_back({b, a});
    }
  }
  return f;
}
// SU(2)_1's orbifolds by a group Γ of rotations: the least spins of its double cover's representations, twice (2j); and its
// turns, 2πa/N about an axis whose turns in Γ are M-fold, which Γ turns over or not. A twisted representation is x/2N, x = 2N n + a.
struct Turn { int N, a, M; bool over; };
Pairs rotationsOf(std::initializer_list<int> spins, std::initializer_list<Turn> turns) {
  Pairs f;
  for (int j : spins) f.push_back({j * j / 4.0, j * j / 4.0});
  for (const Turn &u : turns) {
    const int period = 2 * u.N * u.M;
    for (int i = 0; i < 2 * u.M; i++) {
      int x = (u.a + u.N * i) % period;
      if (2 * x > period) x -= period;
      if (u.over && x < 0) continue;
      const double h = (double)x * x / (4.0 * u.N * u.N);
      f.push_back({h, h});
    }
  }
  return f;
}
Pairs extendedOf(Theory t) {
  if (t == TETRAHEDRAL) return rotationsOf({0, 2, 4, 4, 1, 3, 3}, {{3, 1, 3, false}, {3, -1, 3, false}, {2, 1, 2, true}});
  if (t == OCTAHEDRAL) return rotationsOf({0, 2, 4, 4, 6, 1, 3, 5}, {{4, 1, 4, false}, {2, 1, 4, true}, {3, 1, 3, false}, {2, 1, 2, true}});
  if (t == ICOSAHEDRAL) return rotationsOf({0, 2, 4, 6, 6, 1, 3, 5, 7}, {{5, 1, 5, false}, {5, 2, 5, false}, {3, 1, 3, false}, {2, 1, 2, true}});
  if (isMinimal(t)) return minimalExtended(t);
  if (t >= ISING0 && t < BEYOND0) {
    Pairs f;
    for (double h : {0.0, 1.0 / 16, 0.5}) for (const Field &x : minimalExtended(static_cast<Theory>(MINIMAL0 + (t - ISING0)))) f.push_back({h + x.h, h + x.hb});
    return f;
  }
  return invariant(t);
}

// ---- The lists ----

struct Catalog { Pairs all; std::vector<int> of[2]; };
const std::vector<Catalog> &catalogs() {
  static const std::vector<Catalog> built = [] {
    std::vector<Catalog> all(THEORIES);
    for (int i = 0; i < THEORIES; i++) {
      const Theory t = static_cast<Theory>(i);
      if (t == CIRCLE || t == ORBIFOLD) continue;
      Catalog &c = all[i];
      c.all = primaries(t);
      for (const Algebra a : {Algebra::virasoro, Algebra::extended}) {
        Pairs f = a == Algebra::virasoro ? virasoroOf(t) : extendedOf(t);
        std::stable_sort(f.begin(), f.end(), lighter);
        std::vector<int> &places = c.of[(int)a];
        for (const Field &x : f) {
          if (!isKey(x)) continue;
          if ((int)places.size() == FIELDS) break;
          int k = 0;
          while (k < (int)c.all.size() && !same(c.all[k], x)) k++;
          if (k == (int)c.all.size()) c.all.push_back(x);
          if (std::find(places.begin(), places.end(), k) == places.end()) places.push_back(k);
        }
      }
    }
    return all;
  }();
  return built;
}
const Catalog NONE;
const Catalog &catalogOf(Theory t) { return t >= 0 && t < THEORIES ? catalogs()[t] : NONE; }

bool onLines(Theory t) { return t == CIRCLE || t == ORBIFOLD; }
bool levelled(const Operator &q) { return q.up != 0 || q.upb != 0; }
bool current(Theory t, const Operator &q) { return t == CIRCLE && q.m == 0 && q.n == 0 && q.up == 1 && q.upb == 0; }

} // namespace

const std::vector<Field> &fieldsOf(Theory t) { return catalogOf(t).all; }
const std::vector<int> &primariesOf(Algebra a, Theory t) { return catalogOf(t).of[(int)a]; }
void fieldsReady() { catalogs(); }

int indexOf(Theory t, int place) { const int own = primaries(t).size(); return place < own ? place + 1 : LISTED + place - own + 1; }
int keptIndex(Theory t, int index) {
  if (fieldsOf(t).empty()) return 1; // (the lines, the generic theory)
  const int own = primaries(t).size(), more = (int)fieldsOf(t).size() - own;
  return index <= LISTED || more <= 0 ? std::clamp(index, 1, std::max(1, own)) : LISTED + std::min(index - LISTED, more);
}

bool modelled(Theory t, const Operator &q) { return onLines(t) ? !levelled(q) : keptIndex(t, q.index) <= LISTED; }

Field fieldOf(Theory t, double R, const Operator &q) {
  if (onLines(t)) {
    const Field f = primaryOf(t, R, q);
    return {f.h + q.up, f.hb + q.upb};
  }
  if (modelled(t, q)) return primaryOf(t, R, q);
  return fieldsOf(t)[primaries(t).size() + keptIndex(t, q.index) - LISTED - 1];
}

bool strikes(Probe p, Theory t, const Operator &q) {
  if (p != PRIMARY || modelled(t, q)) return probeExists(p, t, q);
  const Field f = fieldOf(t, 1, q);
  return f.h + f.hb > 0;
}

double noteOf(Probe p, Theory t, double R, const Operator &q) {
  if (p != PRIMARY || modelled(t, q)) return probeNote(p, t, R, q);
  const Field f = fieldOf(t, R, q);
  return f.h + f.hb > 0 ? f.h + f.hb : gapOf(t, R);
}

bool warmOf(Probe p, Theory t, const Operator &q, double R) {
  return p != PRIMARY || modelled(t, q) ? probeHot(p, t, q, R) : current(t, q);
}

int operatorLines(Theory t, double R, double beta, double omega, double theta, double D, ProbeLine *out, int max, ProbeWork &work, double *dc, const Operator &q, double reach, double flux) {
  if (modelled(t, q)) return probeLines(PRIMARY, t, R, beta, omega, theta, D, out, max, work, dc, q, reach, flux);
  if (dc) dc[0] = dc[1] = 0;
  const Field f = fieldOf(t, R, q);
  D = std::min(D, 64.0);
  int n = 0;
  if (beta > 0 && beta < 1e290 && current(t, q)) { // ∂X on a ring at β_L: its spins those the ring takes, +k
    const double b = beta * (1 - turnable(omega));
    for (int k = 1; k <= (int)(D + SAME) && n < max; k++) {
      const double pa = k / -fd::expm1(-b * k), pe = pa * fd::exp(-b * k), cs = fd::cos(k * theta), sn = fd::sin(k * theta);
      out[n++] = {(uint32_t)(k - 1), (double)k, pa, pe, pa * cs, pa * sn, pe * cs, pe * sn};
    }
    return n;
  }
  // a cold family as the model has its own (2dcft-model.h PRIMARY): N ≤ D levels up, Σ_{a+b=N} (2h)_a (2h̄)_b/(a! b!), of spin
  // h − h̄ + a − b
  constexpr int LEVELS = 65;
  double wa[LEVELS], wb[LEVELS];
  wa[0] = wb[0] = 1;
  for (int k = 1; k < LEVELS; k++) { wa[k] = wa[k - 1] * (2 * f.h + k - 1) / k; wb[k] = wb[k - 1] * (2 * f.hb + k - 1) / k; }
  for (int N = 0; N < LEVELS && N <= D + SAME && n < max; N++) {
    double p = 0, xr = 0, xi = 0;
    for (int a = 0; a <= N; a++) {
      const double w = wa[a] * wb[N - a], s = (f.h - f.hb + 2 * a - N) * theta;
      p += w; xr += w * fd::cos(s); xi += w * fd::sin(s);
    }
    out[n++] = {(uint32_t)N, f.h + f.hb + N, p, 0, xr, xi, 0, 0};
  }
  return n;
}

} // namespace forte::cft
