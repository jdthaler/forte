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

#include <complex>
#include <cstdint>
#include <vector>

#include "forte/fft.h"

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
// mean = ⟨Δ⟩, the energy; slope = −∂⟨Δ⟩/∂β at fixed Ω (at Ω = 0 the variance of Δ); h and hb its
// two halves, ⟨h⟩ and ⟨h̄⟩ (h − h̄ the spin: equal when the ring does not turn); and the lattice's
// own share of them (the primaries' p_L²/4 and p_R²/4, without the oscillators: the circle's
// zero modes), with ⟨h h̄⟩ over the lattice, in lh, lhb, lhhb (summed over every part as weighed).
struct Ensemble { double Z, mean, slope, h = 0, hb = 0, lh = 0, lhb = 0, lhhb = 0; };
Ensemble ensemble(Theory t, double R, double beta, double omega = 0);
// The β whose mean dimension is `mean` (> 0) at rotation omega, by Newton's method in ln β from
// `guess` (0: none), at most `iterations` steps (the engine takes a few a chunk, from the last
// chunk's). The ensemble at that β in *at, when given.
double solveBeta(Theory t, double R, double mean, double omega = 0, double guess = 0, int iterations = 60, Ensemble *at = nullptr);

// ---- Probes ----
//
// A strike is a probe. HEAT is the heat a mallet leaves: the ring shares it out in equilibrium
// (above). The others are a local operator O acting on a ring at temperature 1/β turning at Ω; what
// it sounds is the ring's spectral function,
//   G(t, x) = Tr ρ O(t, x) O(0, 0) = Σ_{m,n} ρ_m |⟨n|O|m⟩|² e^(−iωt + iΔs·x),  ω = E_n − E_m, Δs = s_n − s_m,
// a line at each |ω|: the ring taking ω from the probe (ω > 0) or giving it (ω < 0). At β = ∞ the
// ring is in its vacuum and G is the operator's own conformal family. Three operators every theory has:
//   ENERGY: the energy density T + T̄ (Δ = 2, spin ±2), its lines the Virasoro modes L_{−k} and L̄_{−k}:
//     ⟨L_k L_{−k}⟩ = (2k⟨h⟩ + (k³ − k)/12)/(1 − e^(−β_L k)) (the algebra, with c = 1, and KMS), exact in
//     every theory from its ⟨h⟩, β_L = β(1 − Ω) (and the right movers' with ⟨h̄⟩, β_R = β(1 + Ω)).
//   MODULUS: the one exactly marginal operator (Δ = 2, spin 0): ∂X∂̄X on the circle and the orbifold,
//     Σ_a J^a J̄^a on T, O and I.
//   LIGHTEST: the lightest operator (Δ = the gap, spin 0): cos(X/R) on the circle (momentum; the
//     winding's below R = 1), the twist field on the orbifold up to R = 2, on T, O and I the first rung
//     of a rotor ladder.
// Cold, each is exact in every theory: a scalar of dimension Δ (h = h̄ = Δ/2) has lines at Δ + N,
// weights Σ_{a+b=N} (2h)_a (2h)_b/(a! b!) = (2Δ)_N/N!, spins a − b. Hot, ENERGY is exact everywhere;
// MODULUS and LIGHTEST are computed on the circle, from the free boson by Wick's theorem (its zero
// modes in the lattice's ensemble, its oscillators each in its own); on the other theories they
// stay cold (their hot spectra need the theory's OPE coefficients).
enum Probe { HEAT = 0, ENERGY = 1, MODULUS = 2, LIGHTEST = 3 };
constexpr int PROBES = 4;
// A probe's line at w > 0 (in units of the energy per unit Δ): the weight of the ring taking it
// (pa) and giving it (pe), each with its cross-spectrum at a second pickup θ round the ring,
// Σ_s P_s e^(isθ) over the line's spins s (the momentum the ring takes with it, as it takes w).
// key: the line's name, kept as R moves: k for ENERGY and MODULUS (w = k), N for a cold family,
// (j + 2048)·4096 + N + 2048 for LIGHTEST on a hot circle, w = jΔ + N.
struct ProbeLine { uint32_t key; double w, pa, pe, xar, xai, xer, xei; };
// The Δ that sits on the key's note: 1 for ENERGY and MODULUS (their lowest lines are 2, 3, 4 …
// times it, a missing fundamental), the gap for LIGHTEST and HEAT.
double probeNote(Probe p, Theory t, double R);
// Whether the probe's hot spectrum is computed for the theory (else a hot ring sounds as a cold one).
bool probeHot(Probe p, Theory t);
// What probeLines works in, allocated once.
struct ProbeWork {
  forte::FFT fft;                                 // the oscillators' distributions, by their generating functions
  std::vector<std::complex<double>> a, b, c, d, e; // (each the FFT's size)
  std::vector<ProbeLine> raw;                     // lines before they merge
  ProbeWork();
};
// The probe's lines up to w ≤ D (at most 64), in increasing w, lines of one w merged (the lowest
// key), the strongest `max` of them (by w·(pa + pe)); beta ≤ 0: a cold ring. The weight at w = 0
// (no sound: the operator's mean square), as Σ P e^(isθ), in dc[0], dc[1] when given. Allocates
// nothing.
int probeLines(Probe p, Theory t, double R, double beta, double omega, double theta, double D, ProbeLine *out, int max, ProbeWork &work, double *dc = nullptr);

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
