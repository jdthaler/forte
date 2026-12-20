// 2dcft-generic.h — a generic CFT: any theory of central charge c, as far as what every one of them has fixes it.
//
// Every 2d CFT has its vacuum and the stress tensor's family over it, the Virasoro descendants L₋ₙ₁ … L₋ₙₖ|0⟩ (each
// nᵢ ≥ 2, L₋₁ annihilating the vacuum), and the same on the right: the vacuum's character
//   χ₀(τ) = q^(−c/24) Π_{n≥2} 1/(1 − qⁿ),   q = e^(2πiτ),
// which at c > 1 has no other null states. What else a theory holds is its own; but its torus partition function is
// modular invariant, and S (τ → −1/τ) takes the vacuum's character to a sum over the other representations,
//   χ₀(−1/τ) = ∫₀^∞ dP S₀(P) χ_P(τ),   χ_P(τ) = q^(P²)/η(τ),   S₀(P) = 4√2 sinh(2πbP) sinh(2πP/b) ≥ 0,
// h = (c − 1)/24 + P², c = 1 + 6(b + 1/b)² (the modular S kernel of the Virasoro algebra; at c < 25, b is a phase and
// S₀ = 4√2 |sinh(2πbP)|²): a density of non-degenerate primaries above the threshold (c − 1)/24 a side, which every
// theory must have to be modular invariant at all, and which at high temperature holds almost all of its states
// (Cardy, Nucl. Phys. B 270 (1986) 186). The generic theory here is the one with nothing else:
//   Z = χ₀(τ) χ̄₀(τ̄) + χ₀(−1/τ) χ̄₀(−1/τ̄),
// the vacuum and its S image, symmetric under S by construction (not under T: the image's spins are not whole numbers,
// so no real theory has exactly this Z; T + T̄, which only ever hears ⟨h⟩ and ⟨h̄⟩, never asks for one). It is the
// large-c answer of Hartman, Keller and Stoica (JHEP 09 (2014) 118) for every theory whose light spectrum is no denser
// than the vacuum's, a theory with a gravity dual: in AdS₃ the two terms are its two saddles, thermal AdS (the vacuum,
// the boundary gravitons its descendants) and the BTZ black hole (its S image), and the free energy jumps from one to
// the other at the self-dual β = 2π, the Hawking–Page transition (Maldacena and Strominger, JHEP 12 (1998) 005).
//
// Units as the model's (2dcft-model.h): the ring's circumference 2π, so that a state of dimension Δ has energy Δ above
// the vacuum's, and the ring at β turning at Ω holds its left movers at β_L = β(1 − Ω), its right movers at β_R =
// β(1 + Ω). S takes the two to 4π²/β_L and 4π²/β_R, and Z(β_L, β_R) = A + B, A = χ₀(β_L) χ₀(β_R) the vacuum's, B =
// χ₀(4π²/β_L) χ₀(4π²/β_R) its image's, with χ₀(β) = e^(cβ/24) Π_{n≥2} 1/(1 − e^(−nβ)). The two weigh alike at the
// self-dual point, β_L = β_R = 2π, at every c: below it (colder) the vacuum's states hold the ring, above it the image's;
// the crossover is ~6/c wide in β, so at large c a jump. Its mean weights, ⟨h⟩ = c/24 − ∂ ln Z/∂β_L,
//   ⟨h⟩_A = Σ_{n≥2} n/(e^(nβ_L) − 1)   (the vacuum's descendants'; 0 cold),
//   ⟨h⟩_B = c/24 + (4π²/β_L²)(c/24 − Σ_{n≥2} n/(e^(nβ′_L) − 1)),  β′_L = 4π²/β_L   (at least (c − 1)/24: the image's
//   states are all above its threshold; c/24 + π²c/6β_L² hot, Cardy's),
// weighed by A/Z and B/Z; and the same on the right.
//
// What a strike sounds is T + T̄'s spectral function, which in every theory is the Virasoro algebra's and KMS's (the
// model's ENERGY probe): lines at k, weight (2k⟨h⟩ + c(k³ − k)/12)/(1 − e^(−β_L k)) taken (and that times e^(−β_L k)
// given) on the left, the same with ⟨h̄⟩ and β_R on the right. With the ensemble above it is exact for this Z; a real
// theory of central charge c adds its own light states to ⟨h⟩, by about e^(−βΔ) cold and e^(−4π²Δ/β) hot (Δ their
// dimensions), the most near the self-dual point. At c → ∞ the weights over c are (k³ − k)/12 cold (β > 2π) and (k/12)(k² + 4π²/β²) hot:
// the note itself, L₋₁'s line at k = 1 (missing on a cold ring: L₋₁|0⟩ = 0), comes in at once with the black hole.
#pragma once

#include <cstdint>

#include "2dcft-massive.h" // (forte::cft names the model's theories as its own)
#include "2dcft-model.h"

namespace forte::cft::generic {

// The central charges the generic theory takes: from 1 (below it every unitary theory is a minimal model, the
// catalog's, and S₀ is no longer positive) to 1000.
constexpr double C_MIN = 1, C_MAX = 1000;
inline double keptC(double c) { return c >= C_MIN ? (c <= C_MAX ? c : C_MAX) : C_MIN; }

// The chiral pieces at q = e^(−β), β > 0: the log of Euler's function, ln φ(q) = ln Π_{n≥1} (1 − qⁿ) = ln η + β/24,
// and its derivative in β, Σ_{n≥1} n/(e^(nβ) − 1), summed directly for β ≥ 2π and through η's S transform below it,
// η(i·β/2π) = √(2π/β) η(i·2π/β); and the vacuum character's ln χ₀(β) and mean level, Σ_{n≥2} n/(e^(nβ) − 1).
double lnEuler(double beta);
double eulerLevel(double beta);
double lnVacuum(double c, double beta);
double vacuumLevel(double beta);

// The ring at β_L, β_R (≤ 0 or infinite: cold, in its vacuum): ln Z (Z = A + B as above), ⟨h⟩ and ⟨h̄⟩, ⟨Δ⟩ = ⟨h⟩ + ⟨h̄⟩
// (the energy over the vacuum's), and black, B/Z, the black hole's share.
struct Ensemble { double lnZ = 0, h = 0, hb = 0, mean = 0, black = 0; };
Ensemble ensemble(double c, double bL, double bR);

// T + T̄'s lines on a ring of central charge c at β_L, β_R (≤ 0: cold) up to w ≤ D, the second pickup θ round, as the
// model's ENERGY probe's (2dcft-model.h probeLines: key k, w = k, the left movers' spin +k, the right movers' −k).
// Returns how many (at most ⌊D⌋). Allocates nothing.
int energyLines(double c, double bL, double bR, double D, double theta, ProbeLine *out);

} // namespace forte::cft::generic
