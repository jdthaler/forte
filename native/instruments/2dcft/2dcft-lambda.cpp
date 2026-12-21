// 2dcft-lambda.cpp — Λ, the vacuum's next operator after T (2dcft-lambda.h).
#include "2dcft-lambda.h"

#include <algorithm>
#include <cmath>

#include "2dcft-generic.h"
#include "forte/fdlibm.h"

namespace forte::cft::lambda {

namespace fd = forte::fdlibm;

namespace {
constexpr double PI = 3.14159265358979323846264338327950288;
constexpr double TAU = 2 * PI;
constexpr double TAU2 = TAU * TAU; // 4π², S's β ↔ 4π²/β
constexpr double LN_TINY = 41.5;   // the terms kept: down to 1e-18 of the first (2dcft-generic.cpp's)
// Lambert series at q = e^(−β) from n = from: Σ n^p qⁿ/(1 − qⁿ) (E₂'s, E₄'s, E₆'s), and the cumulants' Σ n² qⁿ/(1 − qⁿ)²
// and Σ n³ qⁿ (1 + qⁿ)/(1 − qⁿ)³ (β ≥ 2π here, or the dual's: at most 7 terms)
double lambert(double b, int p, int from) {
  double s = 0;
  for (int n = from; (n - from) * b < LN_TINY; n++) { const double q = fd::exp(-n * b); s += std::pow(n, p) * q / (1 - q); }
  return s;
}
double second(double b, int from) {
  double s = 0;
  for (int n = from; (n - from) * b < LN_TINY; n++) { const double q = fd::exp(-n * b), u = 1 - q; s += double(n) * n * q / (u * u); }
  return s;
}
double third(double b, int from) {
  double s = 0;
  for (int n = from; (n - from) * b < LN_TINY; n++) { const double q = fd::exp(-n * b), u = 1 - q; s += double(n) * n * n * q * (1 + q) / (u * u * u); }
  return s;
}
// E₂, E₄, E₆ at β ≥ 2π, from their q-series
void eisenstein(double b, double &E2, double &E4, double &E6) {
  E2 = 1 - 24 * lambert(b, 1, 1);
  E4 = 1 + 240 * lambert(b, 3, 1);
  E6 = 1 - 504 * lambert(b, 5, 1);
}
double binomial(double n, int k) {
  if (n < k) return 0;
  double v = 1;
  for (int i = 0; i < k; i++) v = v * (n - i) / (i + 1);
  return v;
}
} // namespace

Side highest(double c, double h) {
  const double m = h - c / 24;
  return {m, m * m, m * m * m, 1, 1, 1};
}

Side vacuum(double c, double b) {
  Side s;
  double k1, k2, k3;
  if (b >= TAU) {
    // χ₀ = q^(−c/24) Π_{n≥2} 1/(1 − qⁿ): its cumulants, D^j ln χ₀
    k1 = -c / 24 + lambert(b, 1, 2);
    k2 = second(b, 2);
    k3 = third(b, 2);
    eisenstein(b, s.E2, s.E4, s.E6);
  } else {
    // through η's S transform, ln χ₀ = (c − 1)β/24 − ½ ln(2π/β) + π²/6β − Σ_{n≥1} ln(1 − e^(−nβ′)) + ln(1 − e^(−β)),
    // β′ = 4π²/β, differentiated (L1, L2, L3 the dual's sums); and E₂(τ) = −(2π/β)² E₂(τ′) + 12/β, E₄(τ) = (2π/β)⁴
    // E₄(τ′), E₆(τ) = −(2π/β)⁶ E₆(τ′), τ′ = −1/τ
    const double d = TAU2 / b, L1 = lambert(d, 1, 1), L2 = second(d, 1), L3 = third(d, 1);
    const double b2 = b * b, b3 = b2 * b, b4 = b3 * b, b5 = b4 * b, b6 = b5 * b, pi2 = PI * PI, pi4 = pi2 * pi2, pi6 = pi4 * pi2;
    const double em = fd::expm1(b), ep = em + 1;
    k1 = -(c - 1) / 24 - 1 / (2 * b) + pi2 / (6 * b2) - (4 * pi2 / b2) * L1 - 1 / em;
    k2 = -1 / (2 * b2) + pi2 / (3 * b3) - (8 * pi2 / b3) * L1 + (16 * pi4 / b4) * L2 - ep / (em * em);
    k3 = -1 / b3 + pi2 / b4 - (24 * pi2 / b4) * L1 + (96 * pi4 / b5) * L2 - (64 * pi6 / b6) * L3 - ep * (ep + 1) / (em * em * em);
    double E2, E4, E6;
    eisenstein(d, E2, E4, E6);
    const double f = TAU / b, f2 = f * f;
    s.E2 = -f2 * E2 + 12 / b;
    s.E4 = f2 * f2 * E4;
    s.E6 = -f2 * f2 * f2 * E6;
  }
  s.mu1 = k1;
  s.mu2 = k2 + k1 * k1;
  s.mu3 = k3 + 3 * k1 * k2 + k1 * k1 * k1;
  return s;
}

Ones ones(double c, const Side &s) {
  Ones z;
  z.z7 = c * (5 * c + 22) / 10;
  z.z5 = 0.8 * (5 * c + 22) * s.mu1;
  z.z3 = (5 * c + 64) * (0.4 * s.mu2 - s.E2 * s.mu1 / 15 + c * s.E4 / 3600);
  z.z1 = 8 * s.mu3 - 4 * s.E2 * s.mu2 + (s.E2 * s.E2 / 3 + (c + 7) * s.E4 / 30) * s.mu1 - c * (c + 10) * s.E6 / 3024;
  return z;
}

Ones dualOnes(double c, double b) {
  Ones z = ones(c, vacuum(c, TAU2 / b));
  const double f2 = (TAU / b) * (TAU / b); // τ^(−w) = (−1)^(w/2) (2π/β)^w
  z.z5 *= -f2;
  z.z3 *= f2 * f2;
  z.z1 *= -f2 * f2 * f2;
  return z;
}

double commutator(const Ones &z, double k) {
  const double k2 = k * k, k3 = k2 * k;
  return k3 * k2 * k2 * z.z7 / 5040 + k3 * k2 * z.z5 / 120 + k3 * z.z3 / 6 + k * z.z1;
}

double cold(double c, double k) { return c * (5 * c + 22) / 10 * binomial(k + 3, 7) + c * (5 * c + 22) * (5 * c + 22) / 7200 * binomial(k + 1, 3); }

namespace {
// lines from each side's commutator at k (cL, cR: callables), β_L and β_R (≤ 0: cold)
template <class FL, class FR>
int linesOf(FL cL, FR cR, double bL, double bR, double D, double theta, ProbeLine *o) {
  int n = 0;
  for (int k = 1; k <= static_cast<int>(D + 1e-9); k++) {
    const double AL = std::max(0.0, cL(k)), AR = std::max(0.0, cR(k));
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
} // namespace

int coldLines(double c, double hL, double hR, double D, double theta, ProbeLine *out) {
  // (the vacuum's in closed form, whose note is exactly 0: Zhu's sums leave it a rounding's worth either way)
  const Ones zL = ones(c, highest(c, hL)), zR = ones(c, highest(c, hR));
  return linesOf([&](int k) { return hL == 0 ? cold(c, k) : commutator(zL, k); }, [&](int k) { return hR == 0 ? cold(c, k) : commutator(zR, k); }, 0, 0, D, theta, out);
}

int genericLines(double c, double bL, double bR, double D, double theta, ProbeLine *out) {
  c = generic::keptC(c);
  if (!(bL > 0) || !(bR > 0) || std::isinf(bL) || std::isinf(bR)) return coldLines(c, 0, 0, D, theta, out);
  // each side in the two saddles, weighed by the black hole's share (both sides', 2dcft-generic.h ensemble)
  const double black = generic::ensemble(c, bL, bR).black;
  const Ones aL = ones(c, vacuum(c, bL)), aR = ones(c, vacuum(c, bR)), xL = dualOnes(c, bL), xR = dualOnes(c, bR);
  const auto mix = [&](const Ones &a, const Ones &x, int k) { return (black < 1 ? (1 - black) * commutator(a, k) : 0) + (black > 0 ? black * commutator(x, k) : 0); };
  return linesOf([&](int k) { return mix(aL, xL, k); }, [&](int k) { return mix(aR, xR, k); }, bL, bR, D, theta, out);
}

} // namespace forte::cft::lambda
