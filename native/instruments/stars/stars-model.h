// stars-model.h — the Star Keyboard's physics (with V8's math, forte/fdlibm.h, so that every key's
// star is the same to the last bit everywhere): the scaling relations, the evolutionary track, the
// asymptotic p modes, the mixed modes, the tuning of each key and the δ Scuti stars.
//
// Units: frequencies of the star in μHz, of the sound in Hz (= μHz × 10⁻⁶ × K); masses, radii and
// luminosities in solar units; temperatures in K; period spacings in s.
#pragma once

#include <cstdint>
#include <vector>

#include "forte/tuning.h"

namespace forte::stars {

constexpr int KEY_LO = 21, KEY_HI = 108; // A0–C8: the keys it plays
constexpr int PAN_LO = 36, PAN_HI = 96;  // C2–C7: the keyboard the pan is drawn across (the keys beyond sit at its ends)
constexpr double K0 = 510700;           // the speed-up that puts the Sun on G6
constexpr int MAX_MODES = 340;          // m components per star, at most
constexpr double VIS[4] = {1, 1.5, 0.6, 0.05};

struct Sun { double numax, dnu, teff, rot; };
extern const Sun SUN;

// JavaScript's Math.round (halves up), Math.min and Math.max (NaN wins)
double jsRound(double x);
inline double jsMin(double a, double b) { return a != a || b != b ? a + b : a < b ? a : b; }
inline double jsMax(double a, double b) { return a != a || b != b ? a + b : a > b ? a : b; }

double keyFreq(double m);
double cents(double a, double b);

// A star: mass, radius, temperature, luminosity, its place s on the track, its stage and its track's mass.
enum class Stage : int { dwarf, subgiant, giant, dscuti };
struct StarState { double M = 0, R = 0, T = 0, L = 0, s = 0; Stage stage = Stage::dwarf; double track = 0; };
// Seismic parameters (μHz, s).
struct Seismic { double dnu = 0, numax = 0, eps = 0, d02 = 0, d01 = 0, alpha = 0, fwhm = 0, gamma = 0, dPi = 0, q = 0; };
// A multiplet (one n, l): its frequency, ζ, observed power and linewidth.
struct Multiplet { int l = 0; double n = 0, nu = 0, zeta = 0, power = 0, gamma = 0; };

StarState zams(double M);
StarState starAt(double s, double M);
Seismic seismic(const StarState &st);
std::vector<Multiplet> multiplets(const Seismic &sz, double span = 4);
double heardPitch(const std::vector<Multiplet> &ms);
// How a star's linewidths grow with frequency (stars/README.md, section 4):
//   ln Γ(ν)/Γ(ν_max) = α ln(ν/ν_max) + δ·dipShape(ln(ν/ν_max)),
// a power law with a plateau about ν_max, the form of Lund et al. (2017). α and δ fall with T_eff, as
// in their 66 dwarfs (T_eff held to 5500–6650 K); from 2000 μHz down they go over to the red giants'
// at 500 and below: no plateau, and α = 1.5, as Ball et al. (2018) have it for them.
double linewidthSlope(double T, double numax); // α
double linewidthDip(double T, double numax);   // δ
double dipShape(double lnx);                   // 0 at ν_max, 1 far from it
StarState starForPitch(double nuTarget, double M);
double legendre(int l, int m, double x);
double Elm(int l, int m, double incl);

// Deterministic random numbers: a seeded xorshift32.
struct Rng {
  uint32_t s;
  explicit Rng(double seed);
  double operator()() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s / 4294967296.0; }
};

// What builds a star: the kind, the track's mass, the speed-up, and the keyboard's tuning (each
// key's target pitch is its equal-tempered one times tuning.ratio(key): the star is found for it).
struct StarParams { int family = 0; double mass = 1, speedup = K0; forte::Tuning tuning{}; };

// A key's star: what the engine needs, per m component (keyStar's modes), and what the views draw.
struct Star {
  int key = 0;
  double K = K0;
  bool dscuti = false;
  int N = 0;
  std::vector<double> f, zeta, p, gamma, wEnv, wCore, asat;
  std::vector<int8_t> l, m;
  std::vector<int> mult;
  // the views'
  StarState star;
  Seismic sz;
  std::vector<Multiplet> kept, all; // the played multiplets, and every one the model has
  std::vector<int> keptAt;          // where each played one is in all
  double norm = 0, pitch = 0, target = 0;
  void resize(int n);
};
Star keyStar(int key, const StarParams &P);

} // namespace forte::stars
