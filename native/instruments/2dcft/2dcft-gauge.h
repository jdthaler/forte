// 2dcft-gauge.h — the circle with its reflection gauged part of the way (Gauge): between the circle and its orbifold.
//
// The orbifold is the circle with the reflection X → −X gauged: its partition function sums the circle's over the
// four ways a ℤ₂ bundle can wind round the torus, a twist (or none) along space and along time, Z_ab, each a quarter
// of the sum's weight once normalised (Ginsparg, Nucl. Phys. B 295 (1988) 153):
//   Z_orb = ½ (Z₊₊ + Z₊₋ + Z₋₊ + Z₋₋),   Z₊₊ = Z_circle,
// Z₊₋ the circle's trace with the reflection inserted (its states even under it count +1, odd ones −1), Z₋₊ and Z₋₋
// the twisted sectors, the strings closed only up to the reflection, pinned at its two fixed points (Δ = ⅛ + k).
// Gauging part of the way weighs the three twisted bundles by g instead, and the trivial one by what keeps the vacuum
// once:
//   Z_g = (1 − g/2) Z₊₊ + (g/2)(Z₊₋ + Z₋₊ + Z₋₋) = (1 − g) Z_circle + g Z_orb,
// which is the circle at g = 0 and the orbifold at g = 1. In between, each state the reflection keeps counts once,
// each odd one 1 − g, and each twisted one g: the projection fades in as the twisted sectors do. It is a mixture of
// the two theories at one temperature, the ring the circle with probability (1 − g) Z_circle/Z_g and the orbifold with
// the rest, and like each of them modular invariant (S and T permute the three twisted bundles among themselves).
// Its states are the two theories' own, at their own Δ: the moving families are the circle's (the orbifold has each
// (m, n) family's even half, as many states again, so the mixture's weigh 1 − g/2 of the circle's), and the fixed lines
// the circle's oscillator tower over its vacuum, (1 − g) of it, and the orbifold's fixed lines, g of them, each Δ one
// line (the tower's lines, at whole Δ, in both; the twisted ones, at ⅛ + k, in the orbifold's alone).
#pragma once

#include <cstdint>
#include <vector>

#include "2dcft-massive.h" // (forte::cft names the model's theories as its own)
#include "2dcft-model.h"

namespace forte::cft::gauge {

// The mixture's fixed lines, the circle's and the orbifold's by Δ: each with its states on the circle and on the
// orbifold (whole counts), and by spin (spins: so … so + sn − 1). key: the circle's line's own where it has the Δ
// (Family::key, its index), else TWIST_KEY + the orbifold's, so that a ring whose Gauge moves keeps its lines' names.
struct Line { uint32_t key; double d, circle, orbifold; int so = 0, sn = 0; };
struct Spin { int s; double circle, orbifold; };
struct Lines { std::vector<Line> lines; std::vector<Spin> spins; };
constexpr uint32_t TWIST_KEY = 1u << 27; // (past every fixed line's index and the massive rings' keys, under MOVING)
const Lines &lines(); // built once, from the catalog's (fixedLines up to Δ = 64)

// How much of the circle's moving families the mixture holds: 1 − g/2.
inline double movingWeight(double g) { return 1 - g / 2; }

// The mixture at radius R, β, rim speed Ω (2dcft-model.h ensemble), gauged g of the way (0 the circle, 1 the
// orbifold): Z = (1 − g) Z_circle + g Z_orb, and its means and −∂⟨Δ⟩/∂β (slope) and Cov(Δ, s) (spin) over both.
Ensemble ensemble(double R, double beta, double omega, double g);
// The β whose ⟨Δ⟩ is mean, by Newton's method in ln β from guess (0: none), as solveBeta (2dcft-model.h), its first
// step from known when that is the ensemble at guess (at the rim speed knownOmega). The ensemble there in *at.
double solveBeta(double R, double mean, double omega, double g, double guess = 0, int iterations = 60, Ensemble *at = nullptr, double tol = 1e-12,
                 const Ensemble *known = nullptr, double knownOmega = 0);

} // namespace forte::cft::gauge
