// clavecin-model.h — the physics of Delaborde's Clavecin électrique (1759): its bells, the clappers that
// shuttle charge between them, the sparks that jump the last of each gap, and the charge the globe
// keeps on the conductor.
//
// Delaborde (Le clavessin électrique, Paris 1761, pp. 3–5): an iron rod, hung from the ceiling on silk
// cords and charged from the globe's conductor, carries two bells in unison for each note. One hangs
// from it by a brass wire, so it is always charged; the other by a silk cord, its own brass wire
// running down to a small iron lever that rests on a second charged rod. Between the two hangs a
// clapper on a silk thread. A key lifts the lever onto a rod that is not insulated, so the second bell
// goes to earth: the clapper, charged from the first bell, is drawn to the second, gives up its charge
// there and takes the opposite, is driven back, and so strikes the two "with such speed that only an
// undulating sound results", like the organ's tremblant fort, for as long as the key is held. Let it up
// and the lever falls back on the charged rod, both bells are at one potential, and the clapper stops.
// In the dark, "brilliant sparks burst at each sound, like little wandering stars".
//
// The bells are hemispherical bowls (his plate II, fig. 5): their modes come from the Carillon's
// axisymmetric FEM, solved once (tools/clavecin-timbre.mjs, timbre-table.h), with the Carillon's
// losses and radiation. Nothing here allocates.
#pragma once

#include <cmath>
#include <cstdint>
#include <numbers>

#include "timbre-table.h"

namespace forte::clavecin {

constexpr double PI = std::numbers::pi, TAU = 2 * PI;
constexpr int KEY_LO = 72, KEY_HI = 96;   // c²–c⁴: two octaves, bells 10.7 cm to 2.7 cm across
constexpr int KEY_MIN = 21, KEY_MAX = 108; // A0–C8 with the full range open
inline double keyFreq(double k) { return 440 * std::pow(2.0, (k - 69) / 12); }

constexpr double EPS0 = 8.8541878128e-12; // F/m
constexpr double GRAV = 9.80665;          // m/s²
constexpr double P_BAR = 1.01325;         // the air's pressure (bar), at sea level
// Bell bronze (as the Carillon's), the clapper's brass, the air at 20 °C.
struct Metal { double E, rho, nu; };
inline constexpr Metal BRONZE = {105e9, 8700, 0.33};
inline constexpr Metal BRASS = {100e9, 8500, 0.34};
struct Air { double rho, c; };
inline constexpr Air AIR = {1.2, 343};
inline const double C_BRONZE = std::sqrt(BRONZE.E / BRONZE.rho); // m/s

// ---- the bells ---------------------------------------------------------------------------------------------
// A bell cast to sound f at its fundamental, the (2,0) mode (as a handbell's or a clock bell's note is
// its lowest partial): the same bowl at every key, so its diameter goes as 1/f.
struct Bell {
  double f2, D, H, mass, C; // Hz, m, m, kg, its capacitance with its wire and lever (F)
};
constexpr double C_WIRE = 3e-12; // the brass wire and the lever's, beside the bell's own 4πε₀ D/2
Bell bellOf(double f2);
// Every mode of a bell, ready to play: frequency, decay rate σ (1/s; internal loss + radiation), its
// motion at the strike per unit impulse (m/s per N·s) and its radiated pressure 1 m off per unit
// modal velocity (as the Carillon's: radiation efficiency of a sphere's order-ℓ harmonic at ka).
struct BellMode { int m, k; double f, sigma, reach, rad; };
int bellModes(const Bell &b, double eta, double strikeH, double fMax, BellMode *out);
double radiationEfficiency(int l, double ka);
double horizonGain(int m);
// the fundamental's height of the table's w (the motion at a strike height, fraction of H above the lip)
double strikeMotion(const TimbreMode &m, double h);

// ---- sparks ------------------------------------------------------------------------------------------------
// The breakdown voltage of a gap d (m) in air between nearly flat electrodes (Kuffel, Zaengl & Kuffel,
// High Voltage Engineering, 2000, eq. 5.103, from Sohst's and Schröder's constants at 1 bar, 20 °C):
//   V_b = 6.72 √(pd) + 24.36 pd  kV,  p in bar, d in cm;
// and its inverse, the gap that a potential difference just breaks down.
double breakdown(double d);
double sparkGap(double dV);

// ---- the clapper ------------------------------------------------------------------------------------------
// A brass ball of radius r on a silk thread of length L, between two bells whose lips stand `gap`
// from its surface. A ball touching a flat electrode in a field E takes the charge
//   q = (π²/6) · 4πε₀ r² E   (Mednis 2009; the classic result for a sphere on a plane)
// and is driven by q·E. Its potential, in the field between the bells, is the field's at its centre
// plus q over its capacitance near the plane, (π²/6) · 4πε₀ r, so that touching either bell it is at
// that bell's.
constexpr double CONTACT_K = PI * PI / 6;
inline double contactCharge(double r, double E) { return CONTACT_K * 4 * PI * EPS0 * r * r * E; }
inline double clapperCap(double r) { return CONTACT_K * 4 * PI * EPS0 * r; }
inline double clapperMass(double r) { return (4.0 / 3) * PI * r * r * r * BRASS.rho; }
// The Hertz contact of a brass ball on bronze: its stiffness K (F = K δ^1.5) and how long a blow at v
// lasts, as the Carillon's clapper (carillon-model.h hertzTime).
double hertzK(double r);
inline double hertzTime(double m, double K, double v) { return 3.2145 * std::pow(m / K, 0.4) * std::pow(v, -0.2); }
// The share a mode at ω takes of a half-sine force of duration τ: |F(ω)|/F(0).
double hertzShare(double w, double tau);

// ---- the conductor -----------------------------------------------------------------------------------------
// The rods, bells and the globe's prime conductor hold charge as C_COND; a Leyden jar (Delaborde's third
// experiment: a phial half full of water, standing in water) adds C_JAR. The globe charges them with
// the current its turning gives; the air leaks it away (a time constant the knob gives), and above the
// conductor's limit it brushes off into the air as corona, I = k V (V − V₀) (the form of Townsend's relation), so the
// charge cannot rise far past it.
constexpr double C_COND = 60e-12, C_JAR = 1e-9;
constexpr double CORONA_I = 1e-6, CORONA_DV = 1500; // the corona carries this much this far above the limit
inline double corona(double V, double V0) { return V > V0 ? (CORONA_I / (V0 * CORONA_DV)) * V * (V - V0) : 0; }

// The lever's throw between the charged rod and the earthed one: half a pouce (Delaborde gives none). The
// two rods must not spark to each other at the highest charge, nor the lever's two gaps in turn
// when it is half way (breakdown(LEVER_GAP / 2) = 22 kV, above the conductor's limit and its corona).
constexpr double LIGNE = 0.0022558;   // m: the French line, a twelfth of the pouce
constexpr double LEVER_GAP = 6 * LIGNE; // m
// How long the key takes to bring the lever over at velocity v (the knob's time at 0.7, twice as long
// for each 0.15 softer).
inline double keyTime(double ms, double v) { return 1e-3 * ms * std::pow(2.0, (0.7 - v) / 0.15); }

// Pans: the bells hang along the rod, the bass at the left; each pair's two bells a little apart.
double rowPan(int key);

} // namespace forte::clavecin
