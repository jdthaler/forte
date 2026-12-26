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

static double motionAt(const double *w, double h) {
  if (h <= STRIKE_H[0]) return w[0];
  for (int i = 1; i < STRIKE_N; i++)
    if (h <= STRIKE_H[i]) { const double t = (h - STRIKE_H[i - 1]) / (STRIKE_H[i] - STRIKE_H[i - 1]); return w[i - 1] + t * (w[i] - w[i - 1]); }
  return w[STRIKE_N - 1];
}
double strikeMotion(const TimbreMode &m, double h) { return motionAt(m.w, h); }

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
    o.j = j; o.m = m.m; o.k = m.k; o.f = f;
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
// λ·speed for a ball that keeps `e` of its speed off a block too heavy to move: from
// m v dv = −K δ^1.5 (1 + λ v) dδ in and out to the same depth, a − ln(1 + a) = −ea − ln(1 − ea), a = λ·speed.
static double dragOf(double e) {
  if (e >= 1) return 0;
  double lo = 0, hi = 1 / std::max(e, 1e-3);
  for (int i = 0; i < 60; i++) {
    const double a = 0.5 * (lo + hi);
    (-e * a - std::log1p(-e * a) < a - std::log1p(a) ? lo : hi) = a;
  }
  return 0.5 * (lo + hi);
}
Blow blowOf(const Bell &b, double r, double strikeH, double metal, double speed) {
  constexpr int N = TIMBRE_MODES + STIFF_MODES, COARSE = 8;
  constexpr double T_MAX = 2.5e-3; // s: by then a ball still chattering has gone with the bell
  const double D = b.D, sw = 1 / std::sqrt(BRONZE.rho * D * D * D), m = clapperMass(r), K = hertzK(r), lam = dragOf(metal) / speed;
  const double dt = hertzTime(m, K, speed) / 40;
  double w[N], g[N], x[N] = {}, v[N] = {}, c[N], s[N], cc[N], sc[N]; // each mode: ω, its motion at the strike, ω × its displacement, its velocity
  double A = 0, G = 1 / m;
  for (int j = 0; j < N; j++) {
    const bool heard = j < TIMBRE_MODES;
    w[j] = TAU * b.f2 * (heard ? TIMBRE_TABLE[j].r : STIFF_TABLE[j - TIMBRE_MODES].r);
    g[j] = motionAt(heard ? TIMBRE_TABLE[j].w : STIFF_TABLE[j - TIMBRE_MODES].w, strikeH) * sw;
    c[j] = std::cos(w[j] * dt); s[j] = std::sin(w[j] * dt); cc[j] = std::cos(w[j] * dt * COARSE); sc[j] = std::sin(w[j] * dt * COARSE);
    G += g[j] * g[j];
  }
  // the bell whole: a thin hemisphere's centre of mass is half its radius above the lip, and its moment of
  // inertia about a level axis there 5/12 M R²
  const double R = 0.5 * D * (1 - TIMBRE_T), arm = 0.5 * R - strikeH * b.H, give = 1 / b.mass + arm * arm / (5.0 / 12 * b.mass * R * R);
  G += give;
  double vb = speed, xb = 0, p = 0, xr = 0, t = 0, loss = 0; // the ball; the momentum given; the bell whole, at the strike; the metals' loss
  Blow o{};
  bool on = true;
  o.hits = 1;
  auto turn = [&](const double *cj, const double *sj, double h) { // everything moves freely for h
    for (int j = 0; j < N; j++) { const double q = x[j] * cj[j] + v[j] * sj[j]; v[j] = v[j] * cj[j] - x[j] * sj[j]; x[j] = q; }
    xb += vb * h; xr += p * give * h; t += std::fabs(h);
  };
  while (true) {
    turn(on ? c : cc, on ? s : sc, on ? dt : COARSE * dt);
    double lip = xr, lipV = p * give;
    for (int j = 0; j < N; j++) { lip += g[j] * x[j] / w[j]; lipV += g[j] * v[j]; }
    const double d = xb - lip;
    if (d > 0) {
      if (!on) { // met again: back a coarse step, and on in fine ones
        for (int j = 0; j < N; j++) sc[j] = -sc[j];
        turn(cc, sc, -COARSE * dt);
        for (int j = 0; j < N; j++) sc[j] = -sc[j];
        t -= 2 * COARSE * dt; on = true; o.hits++;
        continue;
      }
      const double F0 = K * d * std::sqrt(d), rel = vb - lipV, F = std::max(0.0, F0 * (1 + lam * rel) / (1 + 0.5 * F0 * lam * G * dt)), J = F * dt;
      loss += (F - F0) * (rel - 0.5 * G * J) * dt;
      vb -= J / m; p += J;
      for (int j = 0; j < N; j++) v[j] += J * g[j];
    } else {
      if (on && t > 2 * dt) { if (o.time == 0) o.time = t; on = false; }
      A = 0;
      for (int j = 0; j < N; j++) A += std::fabs(g[j]) * std::sqrt(x[j] * x[j] + v[j] * v[j]) / w[j]; // as far as the lip can swing
      if (!on && vb < p * give && xb < xr - A) break;
    }
    if (t > T_MAX && !on) break;
  }
  o.bounce = std::clamp(-vb / speed, 0.0, 1.0);
  for (int j = 0; j < N; j++) {
    const double e = x[j] * x[j] + v[j] * v[j];
    if (j < TIMBRE_MODES) { o.amp[j] = std::copysign(std::sqrt(e), g[j]) / speed; o.heard += 0.5 * e; } else o.rest += 0.5 * e;
  }
  o.rest += 0.5 * give * p * p;
  o.ball = 0.5 * m * vb * vb;
  return o;
}

double rowPan(int key) {
  const double t = std::clamp((key - 60) / 48.0, 0.0, 1.0);
  return -0.6 + 1.2 * t;
}

} // namespace forte::clavecin
