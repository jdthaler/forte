// bar-radiation.h — what a bar that bends or twists in free air radiates by itself, for the bars of the
// Vibraphone and the Celesta (vibraphone/README.md, section 3).
//
// A small body moving through air at U is a dipole of strength (its added mass/ρ₀ + its own volume) U
// (Landau & Lifshitz, Fluid Mechanics, §11), so a narrow bar is a line of dipoles, and a mode loses
// σ = ρ₀ c k⁴ J/32π for unit modal mass, J from radiationJ() below.
#pragma once

#include <cmath>

namespace forte {

// The dipole strength per unit length and velocity, over ρ₀, of a bar b wide and h thick moving along
// h: a strip's added mass, πb²/4, raised by the rectangle's thickness (the fit is within ½ % of the
// potential flow for h/b from 0.05 to 0.5), and its section b·h.
inline double barDipole(double b, double h) { return (3.141592653589793 * b * b) / 4 * (1 + 0.57 * std::pow(h / b, 0.61)) + b * h; }

// J = ∫(1 − μ²)|I(μ)|² dμ, I the transform along the bar of the mode's shape × strength(X, kr), its
// dipole strength per unit length X from the centre, for the wave that leaves at angle cosine μ, whose
// wavenumber across the bar is kr = k√(1 − μ²). A bar as wide as the wavelength can do no more than its
// two faces sending plane waves up and down, 2ρ₀ω/kr each unit of `faces` (m or m³ per unit length: the
// square of the motion across the width, integrated over it): s is what the dipole would radiate over
// that, and 1/√(1 + s²) takes one to the other. shape: nx points evenly spaced along the bar, L long.
template <class Strength>
double radiationJ(const double *shape, int nx, double L, Strength strength, double faces, double k) {
  constexpr int NM = 24;
  const double dx = L / (nx - 1);
  double J = 0;
  for (int j = 0; j < NM; j++) {
    const double mu = -1 + (2 * (j + 0.5)) / NM, kr = k * std::sqrt(1 - mu * mu);
    double re = 0, im = 0;
    for (int i = 0; i < nx; i++) {
      const double wq = (i == 0 || i == nx - 1 ? 0.5 : 1) * dx, X = i * dx - L / 2;
      const double D = strength(X, kr), s = (kr * kr * kr * D * D) / (16 * faces);
      const double ph = k * X * mu, v = (D * shape[i] * wq) / std::sqrt(std::sqrt(1 + s * s));
      re += v * std::cos(ph); im += v * std::sin(ph);
    }
    J += (1 - mu * mu) * (re * re + im * im) * (2.0 / NM);
  }
  return J;
}
// The same for a mode that bends a bar b wide, h(X) thick, and for one that twists it: its two edges move
// opposite ways, a quadrupole across the bar (πb⁴kr/128 per unit length: an estimate).
template <class Thickness>
double bendingRadiationJ(const double *w, int nx, double L, double b, Thickness h, double k) {
  return radiationJ(w, nx, L, [&](double X, double) { return barDipole(b, h(X)); }, b, k);
}
inline double torsionRadiationJ(const double *psi, int nx, double L, double b, double k) {
  return radiationJ(psi, nx, L, [&](double, double kr) { return (3.141592653589793 * b * b * b * b * kr) / 128; }, (b * b * b) / 12, k);
}

} // namespace forte
