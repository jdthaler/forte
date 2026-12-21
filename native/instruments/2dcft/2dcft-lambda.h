// 2dcft-lambda.h — Λ, the vacuum's next operator after T: in every theory, and the first whose sound c shapes.
//
// T + T̄ hears a theory only through c and ⟨h⟩, and c only as a factor on every line (2dcft-generic.h): on a cold ring
// its lines are c(k³ − k)/12, the same shape at every c. The vacuum's family holds more than T, the same in every
// theory: at level 4, beside T's descendant ∂²T, one quasi-primary (L₁ takes it to 0),
//   Λ = (TT) − (3/10) ∂²T,   |Λ⟩ = (L₋₂L₋₂ − (3/5) L₋₄)|0⟩,   ⟨Λ|Λ⟩ = c(5c + 22)/10,
// a theory's own only in that its norm is not c times a number (it is null at c = 0 and at the Lee–Yang model's
// c = −22/5, neither of which is here). On the ring (z = e^w, the ring's circumference 2π) it is not quite Λ: a
// quasi-primary of weight 4 moves under the exponential map with the Schwarzian {z, w} = −½,
//   Λ_ring(w) = z⁴Λ(z) − ((5c + 22)/60) z²T(z) + c(5c + 22)/2880
// (whose zero mode is Bazhanov, Lukyanov and Zamolodchikov's I₃ = 2Σₙ L₋ₙLₙ + L₀² − (c + 2)L₀/12 + c(5c + 22)/2880),
// so the ring's Fourier modes of Λ are A_n = Λ_n − ((5c + 22)/60) L_n (and a constant at n = 0). Struck into the
// vacuum, A₋ₖ makes Λ's own descendants (norms C(k + 3, 7) ⟨Λ|Λ⟩) and T's ((5c + 22)/60)² C(k + 1, 3) c/2, which are
// orthogonal (Λ is quasi-primary): line k carries
//   W_k = (c(5c + 22)/10) C(k + 3, 7) + (c(5c + 22)²/7200) C(k + 1, 3),
// T's share (5c + 22)/720 · C(k + 1, 3) against C(k + 3, 7). At small c Λ's own lines, growing as k⁷, carry it past
// k = 4; at large c T's, growing as k³, carry it up to k ≈ (6c)^(1/4) (9 at c = 1000): Λ sounds darker the larger c is, as T + T̄
// does at c = 1000. (k = 1: 0, L₋₁ kills the vacuum, a missing fundamental as T + T̄'s.)
//
// Warm. A line's weight is the commutator's ⟨[A_k, A₋ₖ]⟩ (taken over 1 − e^(−βk), given that times e^(−βk): KMS, as T
// + T̄'s). On the ring, a field's Fourier modes commute through its square-bracket (cylinder) modes,
// [A_k, B₋ₖ] = Σ_{m≥0} (k^m/m!) o(a[m]b), o the zero mode (an even m gives a w-derivative, whose zero mode is 0), so
//   ⟨[A_k, A₋ₖ]⟩ = k⁷/7! z₇ + k⁵/5! z₅ + k³/3! z₃ + k z₁,   z_m = ⟨o(Λ[m]Λ)⟩,
// with, in the Virasoro algebra (any module; ω̃ = T on the ring), Λ[7]Λ = c(5c + 22)/10, Λ[5]Λ = (4/5)(5c + 22) ω̃,
// Λ[3]Λ = (2/5)(5c + 64) L[−2]ω̃ − (252/25) L[−4]1 and Λ[1]Λ = 8 L[−2]²ω̃ + 2(c + 4) L[−4]ω̃ + 2 L[−3]² 1 − (64/5) L[−6]1.
// Zhu's recursion (J. Amer. Math. Soc. 9 (1996) 237–302) gives each one's trace over a module as its
// moments of L₀ − c/24, μ_j = ⟨(L₀ − c/24)^j⟩, and the Eisenstein series E₂, E₄, E₆ at q = e^(−β):
//   z₇ = c(5c + 22)/10,   z₅ = (4/5)(5c + 22) μ₁,   z₃ = (5c + 64)((2/5) μ₂ − (1/15) E₂ μ₁ + (c/3600) E₄),
//   z₁ = 8μ₃ − 4E₂μ₂ + (E₂²/3 + (c + 7) E₄/30) μ₁ − c(c + 10) E₆/3024
// (cold, μ_j = (h − c/24)^j and every E = 1: the vacuum's W_k above). In a highest-weight state of weight h the same
// with μ_j = (h − c/24)^j: the circle's ground state under a flux.
//
// The generic theory (2dcft-generic.h) holds the ring in two saddles, weighed by A/Z and B/Z. The vacuum's family's
// moments are its character's cumulants (D = q d/dq = −d/dβ of ln χ₀). Its S image's are not needed: Zhu's one-point
// functions of a state of weight w are modular forms of weight w, so the image's are the vacuum's at the dual
// temperature β′ = 4π²/β, times τ^(−w) at τ = iβ/2π: (−1)^(w/2) (2π/β)^w, w = 7 − m. (On T, the same takes the
// image's ⟨h⟩ to c/24 + (4π²/β²)(c/24 − ⟨h⟩_vacuum(β′)), 2dcft-generic.h's.)
#pragma once

#include "2dcft-massive.h" // (forte::cft names the model's theories as its own)
#include "2dcft-model.h"

namespace forte::cft::lambda {

// A side of a ring (its left movers, or its right): the moments μ₁, μ₂, μ₃ of L₀ − c/24 and the Eisenstein series
// E₂, E₄, E₆ at its q (all 1 cold)
struct Side { double mu1 = 0, mu2 = 0, mu3 = 0, E2 = 1, E4 = 1, E6 = 1; };
// cold, in a highest-weight state of weight h (the vacuum's 0); the vacuum's family at β > 0, any β (its sums turned
// by S below the self-dual β = 2π, as 2dcft-generic.cpp's)
Side highest(double c, double h);
Side vacuum(double c, double beta);
// The one-point functions z₁, z₃, z₅, z₇ of Λ[m]Λ on a side; the vacuum's S image's at β (from the vacuum's at 4π²/β)
struct Ones { double z1 = 0, z3 = 0, z5 = 0, z7 = 0; };
Ones ones(double c, const Side &s);
Ones dualOnes(double c, double beta);
// ⟨[A_k, A₋ₖ]⟩ from them; and the cold vacuum's, W_k, in closed form (the test of the two)
double commutator(const Ones &z, double k);
double cold(double c, double k);

// Λ + Λ̄'s lines up to w ≤ D, the second pickup θ round, as T + T̄'s (2dcft-generic.h energyLines: key k, w = k, the
// left movers' spin +k, the right movers' −k). On a cold ring of central charge c whose sides are in highest-weight
// states of weights hL and hR (the vacuum's: 0); on the generic theory's ring at β_L, β_R (≤ 0: cold). Return how many
// (at most ⌊D⌋). Allocate nothing.
int coldLines(double c, double hL, double hR, double D, double theta, ProbeLine *out);
int genericLines(double c, double bL, double bR, double D, double theta, ProbeLine *out);

} // namespace forte::cft::lambda
