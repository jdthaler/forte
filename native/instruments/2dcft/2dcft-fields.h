// 2dcft-fields.h — a theory's primaries, of two algebras (Modes: Virasoro primaries and Extended primaries; Jesse, 2026-12-26).
//
// "Primary" is said of a symmetry algebra: a state that all its lowering modes annihilate. Two of them are natural here.
//   Virasoro: the conformal symmetry alone, L_n and L̄_n, which every theory has. A theory's states part into its
//     representations, each a primary's (h, h̄) with its descendants. Below c = 1 a unitary theory has finitely many (the
//     Kac table's); from c = 1 up infinitely many (Cardy), however simple the theory is.
//   Extended: all the theory's holomorphic operators (those of h̄ = 0, and their mirror images), its chiral algebra. It
//     holds Virasoro's T, and whatever else the theory has: currents, W₃'s of weight 3, vertex operators. The larger the
//     algebra the fewer its primaries, each gathering many of Virasoro's; a rational theory has finitely many.
//
// Virasoro's, as (h, h̄), each once:
//   - below c = 1: the modular invariant's pairs of Kac labels;
//   - the circle: a vertex operator's family under its currents, q^(j²)/η a side (h = j², j = (m/R + nR)/2), is one
//     Virasoro representation unless 2j is whole, where L₀'s null states part it: q^(j²)/η = Σ_{a≥0} χ_(|j|+a)², c = 1's
//     degenerate characters χ_(k²/4) = (q^(k²/4) − q^((k+2)²/4))/η. So its primaries are (m, n)'s with each side a(2|j| + a) levels
//     up, a = 0, 1, 2 … on a side of whole 2j and a = 0 on another. The identity's (j = j̄ = 0) are (a², b²): the currents
//     ∂X and ∂̄X, ∂X∂̄X, and polynomials in them at 4, 9 …; every radius has them;
//   - the orbifold: a cosine's as its vertex operator's; the identity's (a², b²) with a + b even (the primary at a² has a
//     factors of ∂X's sign under X → −X: SU(2)'s half turn on a spin a's m = 0 state); and the twisted sector's, whose
//     characters are q^(k²/16)/η's over odd k: (k²/16, l²/16), k ≡ ±1 mod 8 on both sides over σ (1/16), ±3 over τ (9/16);
//   - T, O and I and the theories past c = 1: their states less each primary's representation, lightest first: p(N) states
//     N levels above h, less p(N − 1) at h = 0, and at c = 1 less p(N − k − 1) at h = k²/4 (above c = 1 no other h > 0
//     of a unitary theory has null states: Kac's determinant).
//
// The chiral algebra's (its holomorphic operators read off the partition function, so it is all there is):
//   - the minimal models' A series, and the D series whose graph has an odd number of nodes: Virasoro itself, and the two
//     lists are one. The D series of an even one (Coxeter number g ≡ 2 mod 4), E₆, E₇ and E₈: larger, the representations the
//     blocks of their invariants (Cappelli, Itzykson and Zuber's), λ the graph's side's Kac index: D {λ, g − λ} for odd λ (g/2 alone, twice),
//     E₆ {1, 7}, {4, 8}, {5, 11}; E₈ {1, 11, 19, 29}, {7, 13, 17, 23}; and E₇ D₁₀'s with {9} and {3, 15} exchanged on one side
//     (Böckenhauer and Evans). The
//     three-state Potts model is D's first, its algebra W₃: 𝟙, σ, ε and Z (σ, Z and their conjugates one (h, h̄) each);
//   - the circle at R² = p/q and the orbifold there: 2dcft-keys.h's classes. At any other radius the circle's is its two currents'
//     and every vertex operator is a primary; the orbifold's, the even polynomials in the current, with every cosine, σ, τ and ∂X∂̄X;
//   - T, O and I: SU(2)_1's operators left alone by the rotations Γ of the tetrahedron, octahedron or icosahedron, whose
//     representations number 21 (Dong and Jiang), 28, and 37 (Wu and Zhang), each paired with itself (h = h̄). Untwisted: one for each
//     representation ρ of Γ's double cover, at h = j² for the least spin j that holds ρ. Twisted by a turn of 2πa/N whose axis
//     has M-fold turns in Γ: (n + a/2N)², n a multiple of ½ mod M, n and −n − a/N one where Γ turns the axis over;
//   - Ising × a minimal model: the two factors' together; the theories past c = 1: the representations the model lists.
#pragma once

#include <vector>

#include "2dcft-massive.h" // (forte::cft names the model's theories as its own)
#include "2dcft-model.h"

namespace forte::cft {

enum class Algebra : int { virasoro = 0, extended = 1 };

// A primary's operator as a key strikes it: the primary O itself (the model's Primary: on the lines m, n and the sector,
// elsewhere its place in the theory's list, indexOf below), up and upb levels above it on the left and on the right (the
// lines' Virasoro primaries within a vertex operator's or a twist field's family, above), or, with its mirror image Ō beside it, their sum
// (O + Ō)/√2 (pair: O has spin). Its two-point function is the two's own, half each, and their cross terms:
//   - Ō on a ring turning at Ω is O on one turning at −Ω, seen in a mirror: the same lines, X_Ō(φ; Ω) = X_O(φ; −Ω)*. So
//     where the ring turns no way (a cold one never does) the pair's lines are O's, each as strong, heard at φ by
//     Re X_O(φ): waves both ways round, standing, as T + T̄'s are;
//   - ⟨O Ō⟩ = 0 cold (two primaries), and on the circle at any temperature (its charges); not on the warm orbifold,
//     whose reflection g gives a trace of its own: crossSectors (2dcft-keys.h).
struct Operator : Primary {
  bool pair = false;
  int up = 0, upb = 0;
  bool operator==(const Operator &) const = default;
};

// Every primary of either algebra a strike can put into theory t's ring, but the identity's (none on the lines, whose m, n
// and sector name theirs): the model's own list first (2dcft-model.h primaries), then what the two lists below add to it.
const std::vector<Field> &fieldsOf(Theory t);
// An Operator's index there: from 1 in the model's list, as the Primary control counts it, and from LISTED + 1 in what is added
// (at most 127); and one as the theory keeps it, past either's end its last.
constexpr int LISTED = 128;
int indexOf(Theory t, int place);
int keptIndex(Theory t, int index);
// The algebra's, as places in it, from 0: each (h, h̄) once, at least the FIELDS lightest (with h ≥ h̄). Built once for all the
// theories (fieldsReady, never on the audio thread).
constexpr int FIELDS = 48;
const std::vector<int> &primariesOf(Algebra a, Theory t);
void fieldsReady();

// The weights of the operator q names at radius R, {0, 0} the identity's
Field fieldOf(Theory t, double R, const Operator &q);
// Whether it is the model's own (2dcft-model.h Primary): the rest, its levels above a vertex operator or its place past the
// model's list, are known by their weights alone, as a cold family is
bool modelled(Theory t, const Operator &q);
// The model's probeExists, probeNote and probeHot for any of them. The currents' sum ∂X + ∂̄X is warm on the circle: J_k's
// ⟨[J_k, J_−k]⟩ = k at any temperature, so its lines at k are k/(1 − e^(−βk)) taken and k/(e^(βk) − 1) given, each side at its own β;
// any other of the levels above strikes a warm ring as a cold one.
bool strikes(Probe p, Theory t, const Operator &q);
double noteOf(Probe p, Theory t, double R, const Operator &q);
bool warmOf(Probe p, Theory t, const Operator &q, double R = 0);
// and its probeLines (PRIMARY), of O alone
int operatorLines(Theory t, double R, double beta, double omega, double theta, double D, ProbeLine *out, int max, ProbeWork &work, double *dc, const Operator &q, double reach = 0, double flux = 0);

} // namespace forte::cft
