// calliope-model.cpp — the steam calliope's physics (calliope-model.h).

#include "calliope-model.h"

#include <algorithm>

#include "calliope-tuning.h"

namespace forte::calliope {

namespace {
constexpr double PI = std::numbers::pi;
// IAPWS-IF97, region 4 (the saturation line): its ten coefficients.
constexpr double N[11] = {0, 0.11670521452767e4, -0.72421316598621e6, -0.17073846940092e2, 0.12020824702470e5, -0.32325550322333e7,
                          0.14915108613530e2, -0.48232657361591e4, 0.40511340542057e6, -0.23855557567849, 0.65017534844798e3};
} // namespace

double satPressure(double T) {
  const double th = T + N[9] / (T - N[10]);
  const double A = th * th + N[1] * th + N[2], B = N[3] * th * th + N[4] * th + N[5], C = N[6] * th * th + N[7] * th + N[8];
  const double x = (2 * C) / (-B + std::sqrt(B * B - 4 * A * C));
  return 1e6 * x * x * x * x;
}

double satTemp(double p) {
  const double be = std::pow(p / 1e6, 0.25);
  const double E = be * be + N[3] * be + N[6], F = N[1] * be * be + N[4] * be + N[7], G = N[2] * be * be + N[5] * be + N[8];
  const double D = (2 * G) / (-F - std::sqrt(F * F - 4 * E * G));
  return (N[10] + D - std::sqrt((N[10] + D) * (N[10] + D) - 4 * (N[9] + N[10] * D))) / 2;
}

double satSlope(double p) { const double d = 1e-4 * p; return (satTemp(p + d) - satTemp(p - d)) / (2 * d); }

double latentHeat(double T) {
  constexpr double TC = 647.096, T_100 = T_0C + 100;
  return 2256.4e3 * std::pow(std::max(0.0, TC - T) / (TC - T_100), 0.38);
}

double mixSound(double T, double x) {
  const double M = x * M_W + (1 - x) * M_A, cp = x * CP_W + (1 - x) * CP_A, g = cp / (cp - R_U);
  return std::sqrt((g * R_U * T) / M);
}

double tHot() {
  static const double T = [] {
    const double target = STEAM_RATIO * mixSound(T_COLD, satPressure(T_COLD) / P_A);
    double lo = T_COLD, hi = T_0C + 99;
    for (int i = 0; i < 60; i++) { const double m = (lo + hi) / 2; (mixSound(m, satPressure(m) / P_A) < target ? lo : hi) = m; }
    return (lo + hi) / 2;
  }();
  return T;
}
double xHot() { static const double x = satPressure(tHot()) / P_A; return x; }
double bellSteam(double T) { return std::min(xHot(), satPressure(T) / P_A); }
double bellSound(double T) { return mixSound(T, bellSteam(T)); }
double cHot() { static const double c = bellSound(tHot()); return c; }

double jetSpeed(double p0) {
  if (p0 <= P_A) return 0;
  const double g = GAMMA_S, T0 = satTemp(p0);
  return std::sqrt(((2 * g) / (g - 1)) * R_S * T0 * (1 - std::pow(P_A / p0, (g - 1) / g)));
}

double massFlux(double p0) {
  if (p0 <= P_A) return 0;
  const double g = GAMMA_S, T0 = satTemp(p0), r = P_A / p0, rc = std::pow(2 / (g + 1), g / (g - 1));
  if (r <= rc) return p0 * std::sqrt(g / (R_S * T0)) * std::pow(2 / (g + 1), (g + 1) / (2 * (g - 1)));
  const double rho0 = p0 / (R_S * T0);
  return std::sqrt(((2 * g) / (g - 1)) * p0 * rho0 * (std::pow(r, 2 / g) - std::pow(r, (g + 1) / g)));
}

double jetReach(double p0) {
  static const double at = massFlux(P_A + P_DESIGN) * jetSpeed(P_A + P_DESIGN);
  return std::sqrt(massFlux(p0) * jetSpeed(p0) / at);
}

double cutW(double f) {
  const double h = slitH(bellD(f)), Ux = jetSpeed(P_A + P_DESIGN);
  const double W = std::pow((K_JET * Ux * std::sqrt(h)) / (THETA * f), 2.0 / 3);
  return jetSpread(h, W) < 1 ? W : Ux / (THETA * f); // (a jet that has not begun to spread)
}

Whistle whistle(double f, double cutup) {
  Whistle w;
  w.f = f; w.D = bellD(f); w.h = slitH(w.D); w.W = cutW(f) * cutup;
  w.Ux = jetSpeed(P_A + P_DESIGN); w.Ue = jetSpread(w.h, w.W) * w.Ux;
  w.slit = MOUTH * PI * w.D * w.h;
  return w;
}

// ---- the bell, voiced as an air-equivalent stopped pipe -----------------------------------------
// The Pipe Organ's voicing (pipes-model.cpp pipeModel), at the whistle's own jet rather than the
// organ's wind: the mouth all round, the slit and cut-up of the whistle, the loop gain set and the
// resonance placed for the hot bell's jet at P_DESIGN.
namespace {
using pipes::Geometry;
using pipes::Mode;
void jetGeometry(Geometry &geo, double W, double off) {
  const double h = geo.h, H = geo.H, b = 0.4 * h, y0 = off * b, dd = (4 / PI) * std::sqrt(2 * h * W), Sm = H * W;
  const double sech2 = 1 / std::pow(std::cosh(y0 / b), 2);
  geo.W = W; geo.b = b; geo.y0 = y0; geo.dd = dd; geo.Sm = Sm;
  geo.Kj = (AIR.rho * dd * H * h * sech2) / (Sm * Sm);
  geo.dLm = pipes::mouthCorrection(geo.Sp, H, W);
}
void setLength(PipeModel &pipe, double Le) {
  pipe.Le = Le; pipe.M = (AIR.rho * Le) / (2 * pipe.geo.Sp);
  pipe.nModes = 0;
  for (int n = 1; n <= pipes::MODES_STOPPED; n++) {
    const double fn = pipes::modeFreq(n, Le, true);
    if (fn > pipes::F_MAX) break;
    const double sig = pipes::modeSigma(fn, pipe.geo.a, Le, 1);
    pipe.modes[pipe.nModes++] = {n, fn, TAU * fn, sig, (TAU * fn) / (2 * sig), 2 * n - 1, pipe.M, 0};
  }
}
void setGain(PipeModel &pipe, double g, double U) {
  if (pipe.nModes == 0) { pipe.A = 0; return; }
  const Mode &m1 = pipe.modes[0];
  const double tau = pipe.geo.W / (pipes::CP * U), lp = 1 / pipes::jsHypot(1, (m1.om * tau) / pipes::PHI_C);
  pipe.A = (2 * m1.sigma * pipe.M * g) / (m1.om * pipe.Kj * lp);
}
} // namespace

PipeModel pipeModel(double f, const Voicing &v, double tune) {
  const double rh = cHot() / AIR.c, fe = f / rh;
  const Whistle w = whistle(f, 1);
  const double U = w.Ue / rh, p = 0.5 * AIR.rho * U * U; // the design jet in the air-equivalent pipe
  const double g = pipes::voicedGain(fe) * GAIN * v.gain;
  PipeModel pipe;
  pipe.f = fe; pipe.stopped = true; pipe.theta = THETA;
  Geometry &geo = pipe.geo;
  geo.D = w.D; geo.a = w.D / 2; geo.Sp = PI * geo.a * geo.a; geo.H = MOUTH * PI * w.D; geo.h = w.h; geo.stopped = true; geo.dLt = 0;
  jetGeometry(geo, w.W, v.offset); pipe.Kj = geo.Kj;
  setLength(pipe, AIR.c / (4 * fe));
  setGain(pipe, g, U);
  for (int it = 0; it < 8; it++) {
    const std::optional<pipes::Cx> s = pipes::linearRoot(pipe, p, 0);
    if (!s) break;
    const double k = fe / (s->im / TAU);
    setLength(pipe, pipe.Le / k); setGain(pipe, g, U);
    if (std::fabs(k - 1) < 1e-8) break;
  }
  if (tune != 0 && tune != 1) { setLength(pipe, pipe.Le / tune); setGain(pipe, g, U); }
  pipe.L = pipe.Le - geo.dLm; // the bell's speaking length, as cut
  if (v.cutup != 1) { // the Cut-up knob: the bell raised or lowered over its cup, its jet spread over the new gap
    const double W2 = w.W * v.cutup, U2 = jetSpread(w.h, W2) * w.Ux / rh;
    jetGeometry(geo, W2, v.offset); pipe.Kj = geo.Kj;
    setLength(pipe, pipe.L + geo.dLm); setGain(pipe, g, U2);
  }
  pipe.fRes = pipe.modes[0].f;
  pipe.Q1 = pipe.modes[0].Q;
  pipe.gain = g;
  return pipe;
}

double tuning(double f) {
  const int n = (int)std::size(TUNING);
  const double x = std::log2(f);
  if (x <= TUNING[0].x) return TUNING[0].tune;
  for (int i = 1; i < n; i++) if (x <= TUNING[i].x) { const double x0 = TUNING[i - 1].x, y0 = TUNING[i - 1].tune, x1 = TUNING[i].x, y1 = TUNING[i].tune; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
  return TUNING[n - 1].tune;
}

double thetaAt(const PipeModel &pipe, double Ue, double r) { return Ue / (r * pipe.f * pipe.geo.W); }

double airAbsorption(double f, double T, double rh, double p) {
  constexpr double PR = 101325, T0 = 293.15, T01 = 273.16;
  const double pa = p / PR, tr = T / T0;
  const double psat = std::pow(10.0, -6.8346 * std::pow(T01 / T, 1.261) + 4.6151);
  const double h = (rh * psat) / pa;
  const double frO = pa * (24 + (4.04e4 * h * (0.02 + h)) / (0.391 + h));
  const double frN = pa * std::pow(tr, -0.5) * (9 + 280 * h * std::exp(-4.170 * (std::pow(tr, -1.0 / 3) - 1)));
  const double f2 = f * f;
  return 8.686 * f2 * (1.84e-11 / pa * std::sqrt(tr) + std::pow(tr, -2.5) * (0.01275 * std::exp(-2239.1 / T) / (frO + f2 / frO) + 0.1068 * std::exp(-3352.0 / T) / (frN + f2 / frN)));
}

double rowPan(int key) {
  const double u = std::clamp((double)(key - KEY_LO) / (KEY_HI - KEY_LO), 0.0, 1.0);
  return -0.6 + 1.2 * u;
}

} // namespace forte::calliope
