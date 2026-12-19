// clavecin-model.cpp — the Clavecin électrique's physics (clavecin-model.h).

#include "clavecin-model.h"

#include <algorithm>

namespace forte::clavecin {

// ---- the bells ---------------------------------------------------------------------------------------------
Bell bellOf(double f2) {
  Bell b;
  b.f2 = f2;
  b.D = (std::sqrt(TIMBRE_LAM2) / TAU) * C_BRONZE / f2; // f = √λ/(2π) · √(E/ρ) / D
  b.H = TIMBRE_H * b.D;
  b.mass = TIMBRE_VOLUME * b.D * b.D * b.D * BRONZE.rho;
  b.C = 4 * PI * EPS0 * (b.D / 2) + C_WIRE;
  return b;
}

double strikeMotion(const TimbreMode &m, double h) {
  if (h <= STRIKE_H[0]) return m.w[0];
  for (int i = 1; i < STRIKE_N; i++)
    if (h <= STRIKE_H[i]) { const double t = (h - STRIKE_H[i - 1]) / (STRIKE_H[i] - STRIKE_H[i - 1]); return m.w[i - 1] + t * (m.w[i] - m.w[i - 1]); }
  return m.w[STRIKE_N - 1];
}

// |h_ℓ′(x)|², the spherical Hankel function's derivative, by upward recurrence (as the Carillon's).
static double hankelPrime2(int l, double x) {
  const double j0 = std::sin(x) / x, y0 = -std::cos(x) / x;
  if (l == 0) {
    const double dj = -(std::sin(x) / x - std::cos(x)) / x, dy = (std::cos(x) / x + std::sin(x)) / x;
    return dj * dj + dy * dy;
  }
  const double j1 = j0 / x - std::cos(x) / x, y1 = y0 / x - std::sin(x) / x;
  double jm = j0, ym = y0, jn = j1, yn = y1;
  for (int k = 1; k < l; k++) {
    const double jp = ((2 * k + 1) / x) * jn - jm, yp = ((2 * k + 1) / x) * yn - ym;
    jm = jn; ym = yn; jn = jp; yn = yp;
  }
  const double dj = jm - ((l + 1) / x) * jn, dy = ym - ((l + 1) / x) * yn;
  return dj * dj + dy * dy;
}
double radiationEfficiency(int l, double ka) { return 1 / (ka * ka * hankelPrime2(l, ka)); }
double horizonGain(int m) {
  double a = 1;
  for (int k = 1; k <= m; k++) a *= (2.0 * k) / (2 * k + 1);
  return m == 0 ? 1 : 2 / a;
}

int bellModes(const Bell &b, double eta, double strikeH, double fMax, BellMode *out) {
  const double D = b.D, sw = 1 / std::sqrt(BRONZE.rho * D * D * D);
  int n = 0;
  for (int j = 0; j < TIMBRE_MODES; j++) {
    const TimbreMode &m = TIMBRE_TABLE[j];
    const double f = b.f2 * m.r;
    if (f > fMax) continue;
    const double k = TAU * f / AIR.c, ka = k * m.a * D;
    const double eff = radiationEfficiency(std::max(1, m.m), ka), Iphys = m.I / (BRONZE.rho * D);
    BellMode &o = out[n++];
    o.m = m.m; o.k = m.k; o.f = f;
    o.sigma = PI * f * eta + (AIR.rho * AIR.c * eff * Iphys) / 2;
    o.reach = strikeMotion(m, strikeH) * sw;
    o.rad = AIR.rho * AIR.c * std::sqrt((eff * Iphys * horizonGain(m.m)) / (4 * PI));
  }
  return n;
}

// ---- sparks ------------------------------------------------------------------------------------------------
double breakdown(double d) {
  if (!(d > 0)) return 0;
  const double pd = P_BAR * d * 100; // bar·cm
  return 1e3 * (6.72 * std::sqrt(pd) + 24.36 * pd);
}
double sparkGap(double dV) {
  if (!(dV > 0)) return 0;
  const double kV = dV / 1e3, s = (-6.72 + std::sqrt(6.72 * 6.72 + 4 * 24.36 * kV)) / (2 * 24.36); // s = √(pd)
  return (s * s) / P_BAR / 100;
}

// ---- the clapper ------------------------------------------------------------------------------------------
double hertzK(double r) {
  const double Es = 1 / ((1 - BRASS.nu * BRASS.nu) / BRASS.E + (1 - BRONZE.nu * BRONZE.nu) / BRONZE.E);
  return (4.0 / 3) * Es * std::sqrt(r);
}
double hertzShare(double w, double tau) {
  const double x = w * tau / PI;
  if (std::fabs(x - 1) < 1e-6) return PI / 4;
  return std::fabs(std::cos(w * tau / 2) / (1 - x * x));
}

double rowPan(int key) {
  const double t = std::clamp((key - 60) / 48.0, 0.0, 1.0);
  return -0.6 + 1.2 * t;
}

} // namespace forte::clavecin
