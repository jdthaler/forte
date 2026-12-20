// 2dcft-generic.cpp — a generic CFT of central charge c: the vacuum and its S image (2dcft-generic.h).
#include "2dcft-generic.h"

#include <cmath>

#include "forte/fdlibm.h"

namespace forte::cft::generic {

namespace fd = forte::fdlibm;

namespace {
constexpr double TAU = 6.283185307179586476925286766559;
constexpr double TAU2 = TAU * TAU; // 4π², S's β ↔ 4π²/β
// the terms kept: down to 1e-18 of the first, past a double's reach of the sum (they fall by e^(−β) each)
constexpr double LN_TINY = 41.5; // −ln 1e-18
// Σ_{n≥from} ln(1 − e^(−nβ)) and Σ_{n≥from} n/(e^(nβ) − 1), directly (β ≥ 2π: at most 7 terms)
double logs(double b, int from) {
  double s = 0;
  for (int n = from; (n - from) * b < LN_TINY; n++) s += fd::log1p(-fd::exp(-n * b));
  return s;
}
double levels(double b, int from) {
  double s = 0;
  for (int n = from; (n - from) * b < LN_TINY; n++) { const double q = fd::exp(-n * b); s += n * q / (1 - q); }
  return s;
}
bool cold(double b) { return !(b > 0) || std::isinf(b); }
} // namespace

double lnEuler(double b) {
  if (b >= TAU) return logs(b, 1);
  // ln φ(e^(−β)) = ½ ln(2π/β) − π²/6β + β/24 + ln φ(e^(−4π²/β))
  return 0.5 * fd::log(TAU / b) - TAU2 / (24 * b) + b / 24 + logs(TAU2 / b, 1);
}
double eulerLevel(double b) {
  if (b >= TAU) return levels(b, 1);
  // its derivative: π²/6β² − 1/2β + 1/24 − (4π²/β²) Σ n/(e^(4π²n/β) − 1)
  return TAU2 / (24 * b * b) - 0.5 / b + 1.0 / 24 - (TAU2 / (b * b)) * levels(TAU2 / b, 1);
}
// (L₋₁ kills the vacuum: its character lacks the n = 1 factor)
double lnVacuum(double c, double b) { return c * b / 24 - (b >= TAU ? logs(b, 2) : lnEuler(b) - fd::log(-fd::expm1(-b))); }
double vacuumLevel(double b) { return b >= TAU ? levels(b, 2) : eulerLevel(b) - 1 / fd::expm1(b); }

Ensemble ensemble(double c, double bL, double bR) {
  Ensemble e;
  c = keptC(c);
  if (cold(bL) || cold(bR)) return e; // the vacuum: Z = 1 (over its Casimir energy's), every mean 0
  const double dL = TAU2 / bL, dR = TAU2 / bR; // the S image's
  const double lnA = lnVacuum(c, bL) + lnVacuum(c, bR), lnB = lnVacuum(c, dL) + lnVacuum(c, dR), d = lnA - lnB;
  const double x = fd::exp(-std::abs(d)), black = d >= 0 ? x / (1 + x) : 1 / (1 + x);
  e.lnZ = (d >= 0 ? lnA : lnB) + fd::log1p(x);
  e.black = black;
  // ⟨h⟩ = c/24 − ∂ ln Z/∂β_L, each term's weighed by its share
  const double hA = vacuumLevel(bL), hbA = vacuumLevel(bR);
  const double hB = c / 24 + (TAU2 / (bL * bL)) * (c / 24 - vacuumLevel(dL)), hbB = c / 24 + (TAU2 / (bR * bR)) * (c / 24 - vacuumLevel(dR));
  e.h = (1 - black) * hA + black * hB;
  e.hb = (1 - black) * hbA + black * hbB;
  e.mean = e.h + e.hb;
  return e;
}

int energyLines(double c, double bL, double bR, double D, double theta, ProbeLine *o) {
  c = keptC(c);
  if (cold(bL) || cold(bR)) bL = bR = 0;
  const Ensemble e = ensemble(c, bL, bR);
  int n = 0;
  for (int k = 1; k <= static_cast<int>(D + 1e-9); k++) {
    const double vac = c * (static_cast<double>(k) * k * k - k) / 12;
    const double AL = 2 * k * e.h + vac, AR = 2 * k * e.hb + vac;
    const double qL = bL > 0 ? fd::exp(-bL * k) : 0, qR = bR > 0 ? fd::exp(-bR * k) : 0;
    const double paL = bL > 0 ? AL / -fd::expm1(-bL * k) : AL, paR = bR > 0 ? AR / -fd::expm1(-bR * k) : AR;
    const double peL = paL * qL, peR = paR * qR;
    if (!(paL + paR > 0)) continue;
    const double cs = fd::cos(k * theta), sn = fd::sin(k * theta);
    // the left movers' lines carry spin +k (taken or given), the right movers' −k
    o[n++] = {static_cast<uint32_t>(k), static_cast<double>(k), paL + paR, peL + peR, (paL + paR) * cs, (paL - paR) * sn, (peL + peR) * cs, (peL - peR) * sn};
  }
  return n;
}

} // namespace forte::cft::generic
