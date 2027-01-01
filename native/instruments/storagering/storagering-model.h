// storagering-model.h — the physics: a storage ring heard through a beam
// pickup. Each key is a ring with one bunch; injection kicks it off orbit, and its betatron
// oscillation dephases through the chromaticity (coming back every synchrotron period, a little less
// each time as radiation damping wears the memory out) and the amplitude detuning (for good). The
// undamped ring is Meller et al.'s (SSC-N-360, 1987); the damping and its quanta are carried exactly.
#pragma once

#include <complex>

#include "forte/tuning.h"

namespace forte::storagering {

constexpr double PRESS_GAIN = 3;       // full key pressure: the RF voltage × (1 + 3)
constexpr double PICKUP_SIGMA = 20e-6; // s: the pickup's cable and amplifier, a Gaussian of this rms width
constexpr double OCTUPOLE_UNIT = 1e-4; // the amplitude-detuning parameter is in units of 10⁻⁴
constexpr int REF_KEY = 60;            // the lattice parameters are given for the C4 ring

// One key's ring under the parameters P (indexed as in storagering-params.h), with key pressure 0..1, and
// the keyboard's tuning T (tuningOf(P), which the engine keeps rather than makes every turn): the
// ring's f_rev is the key's equal-tempered pitch times T.ratio(key). The chromaticity is P's, or
// the ring's own (a note's slide: its sextupoles, set apart from the others').
struct Ring { double frev, fsyn, Qs, sigma, sigmaDelta, chroma, D, mu; };
Ring ringOf(int key, const double *P, double pressure, const forte::Tuning &T);
Ring ringOf(int key, const double *P, double pressure, const forte::Tuning &T, double chroma);
Ring ringOf(int key, const double *P, double pressure = 0);

// The kicked beam's centroid under amplitude detuning, with radiation damping the oscillations and
// its quanta holding the beam at one σ. A detuning turn multiplies a Gaussian beam's distribution by
// e^(iκr²) (κ = 2πμ, r the amplitude in σ), as far as the centroid is concerned: it stays a Gaussian,
// with a complex variance v and a complex mean √w. So this is exact, whatever changes on the way.
struct Kicked {
  std::complex<double> g{1}, w{0}, v{1}; // the centroid over the kick, its mean squared, its variance (σ²)
  void kick(double Z) { g = 1; w = Z * Z; v = 1; }
  void turn(double mu, double keep); // one turn on: keep, the amplitude radiation leaves of 1
};
// The same after N turns with constant parameters, in closed form: alpha is the damping a turn,
// 1/(f_rev·τx). Without damping it is Meller et al.'s factor, with θ = 4πμN.
std::complex<double> detuning(double N, double mu, double alpha, double Z);
// The chromatic factor. A particle's betatron phase runs ahead by D times how far its arrival time
// has moved since injection (in bunch lengths); rho is how much of that arrival time the ring still
// remembers, e^(−t/τs)·cos φs (φs the synchrotron phase since injection).
double chromatic(double D, double rho);
// The centroid (in beam sizes) N turns after a kick of Z σ, the bunch late by late σ, with constant
// parameters.
struct Centroid { double env, x; };
Centroid centroid(double N, const Ring &r, double Z, double q, double tauX, double late);
// The Gaussian bunch's form factor at harmonic n, σ its rms length as a share of the ring.
double formFactor(double n, double sigma);

} // namespace forte::storagering
