// cft-model.h — the physics: the catalog of unitary c = 1 conformal field theories, as spectra, and
// a ring of one of them in thermal equilibrium.
//
// Every unitary c = 1 CFT with a discrete spectrum is a compact boson on a circle of radius R, its
// Z2 orbifold at radius R, or one of three isolated theories, SU(2)_1 orbifolded by the
// tetrahedral, octahedral or icosahedral group (Ginsparg, Applied CFT, §8; proved complete by
// Eberhardt and Levine, arXiv:2609.16111). Radii here put the self-dual point at R = 1, so
// T-duality is R ↔ 1/R (Ginsparg's r is R/√2).
//
// Each theory's torus partition function is a sum of circle partition functions,
//   Z_R = |η|^(−2) Σ_{m,n} q^((m/R + nR)²/4) q̄^((m/R − nR)²/4),
//   Z_orb(R) = (Z_R + 2 Z_2 − Z_1)/2,   Z_T = (−Z_1 + Z_2 + 2 Z_3)/2,
//   Z_O = (−Z_1 + Z_2 + Z_3 + Z_4)/2,   Z_I = (−Z_1 + Z_2 + Z_3 + Z_5)/2,
// so its states are those circles' (with weights ±1/2 and 1 that always add up to whole,
// non-negative counts). A circle's states are a lattice of primaries (momentum m, winding n), with
// h = (m/R + nR)²/4 and h̄ = (m/R − nR)²/4, and each primary's descendants: a + b oscillator levels
// above it, p(a)·p(b) of them, p being the partition numbers (the 1/|η|² of a free boson).
//
// On a ring of circumference L a state of dimension Δ = h + h̄ has energy 2πvΔ/L above the
// vacuum's (Cardy). A key's ring is sized so that its lightest state, the gap, is the key's note:
// state i sounds at f_key · Δ_i / Δ_gap.
#pragma once

#include <cstdint>
#include <vector>

namespace forte::cft {

enum Theory { CIRCLE = 0, ORBIFOLD = 1, TETRAHEDRAL = 2, OCTAHEDRAL = 3, ICOSAHEDRAL = 4 };
constexpr int THEORIES = 5;

constexpr int MAX_PARTS = 5;     // circle partition functions in a theory's sum, at most
constexpr int MAX_LEVEL = 400;   // descendant levels the partition numbers go up to
constexpr double R_MIN = 0.125, R_MAX = 8; // the radii the instrument reaches

// One circle partition function in a theory's sum, Z = Σ weight · Z_radius.
struct Part { double radius, weight; };
// The circle partition functions that make the theory at R (R matters on the two lines only; on
// them R and 1/R are the same theory, and the radius used is the one ≥ 1).
int parts(Theory t, double R, Part *out);

// The radius ≥ 1 that stands for R on its line (T-duality): R itself, or exactly 1/R.
double dual(double R);

// The partition numbers p(k), k ≤ MAX_LEVEL; and the two-boson ones, P2(N) = Σ_k p(k) p(N − k),
// the number of descendant states N levels above a primary, counting both sides.
double partitions(int k);
double partitions2(int N);

// The theory's states as distinct scaling dimensions Δ = h + h̄ (every spin together) with their
// degeneracies, from Δ = 0 (the vacuum, 1) up to deltaMax, in increasing order. Returns how many
// it wrote (at most max; the lowest ones first). Allocates: not for the audio thread.
struct Line { double delta, count; };
int spectrum(Theory t, double R, double deltaMax, Line *out, int max);

// The same states with their weights (h, h̄) apart, for the tests: distinct (h, h̄) pairs up to
// h + h̄ ≤ deltaMax with their degeneracies, in increasing Δ.
struct State { double h, hb, count; };
int states(Theory t, double R, double deltaMax, State *out, int max);

// The lightest operator's dimension, the smallest Δ > 0 (the gap), from the spectrum; and the same
// in closed form (min(1/(2R²), R²/2) on the circle, with 1/8 on the orbifold; 1/18, 1/32 and 1/50
// on the isolated three), which the engine uses.
double gap(Theory t, double R);
double gapOf(Theory t, double R);

// The torus partition function Z(τ, τ̄) at τ = τ1 + iτ2, summed from each circle's lattice and
// |η(τ)|², with the c/24's: Σ q^(h − 1/24) q̄^(h̄ − 1/24).
double partition(Theory t, double R, double tau1, double tau2);

// ---- The ring, hot ----
//
// The ring in equilibrium at inverse temperature β (in units of the energy per unit Δ, so a state
// of dimension Δ has Boltzmann weight e^(−βΔ)), turning at angular velocity Ω (a fraction of the
// speed of its waves, |Ω| < 1): ρ ∝ e^(−β(H − ΩP)), so a state of spin s = h − h̄ (its momentum
// around the ring) weighs e^(−β(Δ − Ωs)) = e^(−β(1−Ω)h − β(1+Ω)h̄): the left movers at temperature
// T/(1 − Ω), the right movers at T/(1 + Ω). Its partition function on the circle of states,
// Z = Σ_i c_i e^(−β(Δ_i − Ωs_i)) (the torus Z at τ = (βΩ + iβ)/2π without its e^(β/12)), is summed
// exactly: each circle's lattice, Σ_{m,n} e^(−β(m²/2R² + n²R²/2 − Ωmn)) (at Ω = 0 a product of two
// theta functions, Θ(β/2R²) Θ(βR²/2)), and the oscillators, 1/Π_k (1 − e^(−β(1−Ω)k))(1 − e^(−β(1+Ω)k)).
// mean = ⟨Δ⟩, the energy; slope = −∂⟨Δ⟩/∂β at fixed Ω (at Ω = 0 the variance of Δ).
struct Ensemble { double Z, mean, slope; };
Ensemble ensemble(Theory t, double R, double beta, double omega = 0);
// The β whose mean dimension is `mean` (> 0) at rotation omega, by Newton's method in ln β from
// `guess` (0: none), at most `iterations` steps (the engine takes a few a chunk, from the last
// chunk's). The ensemble at that β in *at, when given.
double solveBeta(Theory t, double R, double mean, double omega = 0, double guess = 0, int iterations = 60, Ensemble *at = nullptr);

// ---- What a ring plays ----
//
// A ring's lines, each a family of states whose Δ moves with R the same way:
//   Δ(R) = d0 + m²/(2R²) + n²R²/2,
// either a fixed line (m = n = 0: d0 its Δ, which no radius moves: the oscillator tower over the
// vacuum on the circle; on the orbifold that and its twisted states; every state of the isolated
// theories), or the momentum |m| and winding |n| (not both 0) of one of the circle's primaries,
// N = d0 levels of oscillation above it, on the circle or on the orbifold's untwisted sector.
// count: how many states (whole, and never negative). key: the family's name, which a
// family keeps as R moves (fixed lines first, by index; then by m, n and N), in increasing order.
// A moving family's spins are known in closed form: ±mn from its primary (half each when m and n
// are both nonzero, else 0), plus a − b from its oscillators, p(a)·p(b) of them, a + b = N. A fixed
// line's are listed: sn spins from so in the list fixedLines gives.
struct Family {
  uint32_t key;
  int m, n;
  double d0, count;
  int so = 0, sn = 0;
  double delta(double R) const { return d0 + (m * m / (2 * R * R) + n * n * R * R / 2); }
  bool fixed() const { return m == 0 && n == 0; }
};
constexpr uint32_t MOVING = 1u << 28; // the keys of the families that move with R start here
struct Spin { int s; double count; };

// The fixed lines of a theory up to Δ ≤ D, in increasing Δ (each a Family with m = n = 0), and the
// states of each by spin in spins (whole, positive counts). Allocates: the engine builds them once.
int fixedLines(Theory t, double D, Family *out, int max, std::vector<Spin> *spins = nullptr);
// The moving families of the circle or the orbifold at radius R with Δ(R) ≤ D, in key order (none
// for the isolated theories). Returns how many there are, writing at most max (the engine asks
// for fewer lines when there are too many). Allocates nothing.
int movingFamilies(Theory t, double R, double D, Family *out, int max);

} // namespace forte::cft
