// 2dcft-gauge.cpp — the circle gauged part of the way (2dcft-gauge.h).
#include "2dcft-gauge.h"

#include <algorithm>
#include <cmath>

#include "forte/fdlibm.h"

namespace forte::cft::gauge {

namespace fd = forte::fdlibm;

namespace {
constexpr double D_TOP = 64;                       // as the catalog's fixed lines (2dcft-engine.cpp fixedMax)
constexpr double BETA_MIN = 0.01, BETA_MAX = 1e7;  // as the model's solve
bool same(double a, double b) { return std::abs(a - b) <= 1e-9 * (1 + std::abs(a)); }

Lines build() {
  std::vector<Family> c(20000), o(20000);
  std::vector<::cft::model::Spin> cs, os;
  const int nc = fixedLines(CIRCLE, D_TOP, c.data(), (int)c.size(), &cs), no = fixedLines(ORBIFOLD, D_TOP, o.data(), (int)o.size(), &os);
  Lines L;
  int i = 0, j = 0;
  while (i < nc || j < no) {
    // the next Δ, from either list or both
    const bool fromC = i < nc && (j >= no || c[i].d0 <= o[j].d0 || same(c[i].d0, o[j].d0));
    const bool fromO = j < no && (i >= nc || o[j].d0 <= c[i].d0 || same(c[i].d0, o[j].d0));
    Line l;
    l.d = fromC ? c[i].d0 : o[j].d0;
    l.key = fromC ? c[i].key : TWIST_KEY + o[j].key;
    l.circle = fromC ? c[i].count : 0;
    l.orbifold = fromO ? o[j].count : 0;
    l.so = (int)L.spins.size();
    // its states by spin, the two lists' merged (each in increasing spin)
    const ::cft::model::Spin *a = fromC ? &cs[c[i].so] : nullptr, *b = fromO ? &os[o[j].so] : nullptr;
    const int na = fromC ? c[i].sn : 0, nb = fromO ? o[j].sn : 0;
    int x = 0, y = 0;
    while (x < na || y < nb) {
      const bool ta = x < na && (y >= nb || a[x].s <= b[y].s), tb = y < nb && (x >= na || b[y].s <= a[x].s);
      L.spins.push_back({ta ? a[x].s : b[y].s, ta ? a[x].count : 0, tb ? b[y].count : 0});
      x += ta; y += tb;
    }
    l.sn = (int)L.spins.size() - l.so;
    L.lines.push_back(l);
    i += fromC; j += fromO;
  }
  return L;
}
} // namespace

const Lines &lines() { static const Lines L = build(); return L; }

Ensemble ensemble(double R, double beta, double omega, double g) {
  g = std::clamp(g, 0.0, 1.0);
  if (g == 0) return ::cft::model::ensemble(CIRCLE, R, beta, omega);
  if (g == 1) return ::cft::model::ensemble(ORBIFOLD, R, beta, omega);
  const Ensemble a = ::cft::model::ensemble(CIRCLE, R, beta, omega), b = ::cft::model::ensemble(ORBIFOLD, R, beta, omega);
  Ensemble e{};
  e.Z = (1 - g) * a.Z + g * b.Z;
  const double pa = (1 - g) * a.Z / e.Z, pb = g * b.Z / e.Z;
  const auto mix = [&](double x, double y) { return pa * x + pb * y; };
  e.mean = mix(a.mean, b.mean); e.h = mix(a.h, b.h); e.hb = mix(a.hb, b.hb);
  e.lh = mix(a.lh, b.lh); e.lhb = mix(a.lhb, b.lhb); e.lhhb = mix(a.lhhb, b.lhhb);
  // −∂⟨Δ⟩/∂β: each theory's own, and the shift of weight between them, ∂ ln Z_i/∂β = −E_i (E_i = ⟨Δ − Ωs⟩_i)
  const double Ea = a.mean - omega * (a.h - a.hb), Eb = b.mean - omega * (b.h - b.hb), E = mix(Ea, Eb);
  e.slope = mix(a.slope, b.slope) + pa * (Ea - E) * a.mean + pb * (Eb - E) * b.mean;
  // Cov(Δ, s) over the mixture: E[Δs] − ⟨Δ⟩⟨s⟩, E_i[Δs] = spin_i + ⟨Δ⟩_i⟨s⟩_i
  const double sa = a.h - a.hb, sb = b.h - b.hb;
  e.spin = mix(a.spin + a.mean * sa, b.spin + b.mean * sb) - e.mean * mix(sa, sb);
  return e;
}

double solveBeta(double R, double mean, double omega, double g, double guess, int iterations, Ensemble *at, double tol, const Ensemble *known, double knownOmega) {
  if (!(mean > 0)) { if (at) *at = ensemble(R, BETA_MAX, omega, g); return BETA_MAX; }
  // Newton on u = ln β for ln⟨Δ⟩ − ln mean, which falls as β grows, kept inside the bracket it narrows to; from the
  // ensemble at guess when it is known (at another rim speed, its ⟨Δ⟩ moved to first order, an estimate only)
  double lo = fd::log(BETA_MIN), hi = fd::log(BETA_MAX), u = fd::log(std::clamp(guess > 0 ? guess : 1 / mean, BETA_MIN, BETA_MAX));
  const bool from = known && guess >= BETA_MIN && guess <= BETA_MAX;
  const double target = fd::log(mean), dOmega = turnable(omega) - turnable(knownOmega);
  Ensemble e{};
  double b = 0;
  for (int i = 0; i <= iterations; i++) {
    const bool estimate = i == 0 && from && dOmega != 0;
    double f;
    if (i == 0 && from) {
      b = guess; e = *known;
      if (estimate) e.mean = std::max(e.mean + b * e.spin * dOmega, 0.5 * e.mean);
      f = fd::log(e.mean) - target;
      if ((!estimate && std::abs(f) < tol) || i == iterations) break;
    } else {
      b = fd::exp(u); e = ensemble(R, b, omega, g);
      f = fd::log(e.mean) - target;
      if (std::abs(f) < tol || i == iterations) break;
    }
    if (!estimate) { if (!(f <= 0)) lo = u; else hi = u; }
    const double slope = -b * e.slope / e.mean;
    double next = slope < 0 ? u - f / slope : 0.5 * (lo + hi);
    next = std::clamp(next, u - 2, u + 2);
    if (!(next > lo && next < hi)) next = 0.5 * (lo + hi);
    u = next;
  }
  if (at) *at = e;
  return b;
}

} // namespace forte::cft::gauge
