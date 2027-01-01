// storagering-model.cpp — the storage ring's physics.

#include "storagering-model.h"

#include <cmath>

#include "forte/dsp.h"
#include "storagering-params.h"

namespace forte::storagering {

// Every ring is the same lattice cell repeated, more of them in a bigger (lower) ring: the
// chromaticity and the amplitude detuning are the C4 ring's, scaled by f_rev(C4)/f_rev. (The cells
// are the key's ring's, as it was built for equal temperament: the tuning moves f_rev alone, as a
// slightly larger or smaller ring of the same cells.)
Ring ringOf(int key, const double *P, double pressure, const forte::Tuning &T) { return ringOf(key, P, pressure, T, P[p::chroma]); }

Ring ringOf(int key, const double *P, double pressure, const forte::Tuning &T, double chroma) {
  Ring r{};
  const double f = keyFreq(key);
  r.frev = f * T.ratio(key);
  const double V = 1 + PRESS_GAIN * pressure, cells = keyFreq(REF_KEY) / f;
  r.fsyn = P[p::synch] * std::sqrt(V);
  r.Qs = r.fsyn / r.frev;
  r.sigma = P[p::bunch] * std::pow(V, -0.25);
  r.sigmaDelta = P[p::spread] * std::pow(V, 0.25);
  r.chroma = chroma * cells;
  r.D = (r.chroma * r.sigmaDelta) / r.Qs;
  r.mu = P[p::octupole] * OCTUPOLE_UNIT * cells;
  return r;
}

Ring ringOf(int key, const double *P, double pressure) { return ringOf(key, P, pressure, tuningOf(P)); }

void Kicked::turn(double mu, double keep) {
  const std::complex<double> k(0, TAU * mu), u = 1.0 / (1.0 - 2.0 * k * v), u2 = u * u;
  g *= keep * u2 * std::exp(k * w * u);
  w *= keep * keep * u2;
  v = 1.0 + (v * u - 1.0) * (keep * keep);
}

// Kicked's recursion in the limit of small steps is a Riccati equation, which tanh solves.
std::complex<double> detuning(double N, double mu, double alpha, double Z) {
  const std::complex<double> s2(1, -4 * TAU * mu / alpha), s = std::sqrt(s2);
  const std::complex<double> e = std::exp(-2 * alpha * N * s), d = s * (1.0 + e) + (s2 + 1.0) * (1.0 - e) / 2.0;
  return 4.0 * s2 * std::exp(alpha * N * (1.0 - 2.0 * s) - Z * Z * (s2 - 1.0) * (1.0 - e) / (4.0 * d)) / (d * d);
}

double chromatic(double D, double rho) { return std::exp(-D * D * (1 - rho)); }

Centroid centroid(double N, const Ring &r, double Z, double q, double tauX, double late) {
  const double alpha = 1 / (r.frev * tauX), rho = std::exp(-2 * alpha * N) * std::cos(TAU * r.Qs * N);
  const std::complex<double> g = Z * chromatic(r.D, rho) * detuning(N, r.mu, alpha, Z);
  return {std::abs(g), (g * std::polar(1.0, TAU * q * N + r.D * late * (rho - 1))).real()};
}

double formFactor(double n, double sigma) {
  const double x = TAU * n * sigma;
  return std::exp(-0.5 * x * x);
}

} // namespace forte::storagering
