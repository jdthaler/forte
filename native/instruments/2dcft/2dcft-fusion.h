// 2dcft-fusion.h — what two primaries fuse into (Mode: Fusion; Jesse, 2026-12-25): the ring holds a primary a, a strike by
// a primary b leaves it in one of the families of a × b, and the ring answers with that family's primary, c.
//
// The operator O_b struck on the state |a⟩ leaves a superposition of the families c with N_ab^c ≠ 0, and the share
// of c is the c term of ⟨a|O_b O_b|a⟩. The sharper the strike, the nearer the two O_b come, and the more the identity
// alone carries their product: the share is then |F_c1|² C_abc² of the crossing matrix F and the structure constant C, and
// with C_abc² = F_1c/F_c1 (Moore and Seiberg) it is
//   P(c) = F_1c F_c1 = N_ab^c d_c/(d_a d_b),
// d the quantum dimensions, d_a = S_a1/S_11. They add up to 1 (Σ_c N_ab^c d_c = d_a d_b), and struck by b's for ever the
// ring is in family a as often as d_a²/Σd² = S_a1², as an infinitely hot ring is (Cardy): P(a → c) d_a² = P(c → a) d_c².
//
// Most of the theories are made of SU(2)'s fusion, whose odds at Coxeter number h are sin(πk/h) sin(π/h)/(sin(πi/h)
// sin(πj/h)) for each k of i × j:
//   - a minimal model's A series: (r, s) of the Kac table, r at m and s at m + 1, each by itself;
//   - its D series, the ℤ₂ orbifold of A's: the field (ν, J^g ν) of label ν and twist g, J ν = h − ν, on the graph's side; ν
//     fuses as A's does, and g adds modulo 2 (the orbifold's own symmetry), so that the scalars of g = 0 fuse among themselves;
//   - its E series: the pairs (λ, λ̄) of the invariant, each weighed by N_λμ^ν's √d_ν on its two sides and by the relative
//     structure constants, which are the graph's (Petkova and Zuber): for scalars M_λμν = Σ_a ψ_a^λ ψ_a^μ ψ_a^ν/ψ_a^1, and a
//     spinning field's √|M| from its left side times √|M| from its right. Exact on E₆ and E₈, whose blocks fuse as the
//     Ising model's and Fibonacci's; on E₇ the fields (3, 9), (15, 9) and their mirrors have a label that is no
//     exponent of the graph, whose M is taken as N;
//   - the ℤ_k parafermions: (l, m), l by SU(2)_k and m adding modulo 2k;
//   - the cosets SU(2)_k × SU(2)_l/SU(2)_{k+l}, the N = 1 minimal models (l = 2) among them: (r, s, t), each by itself; the
//     N = 1 models' fixed label (m even) is two primaries, the Ramond ground state's two halves, c/24 and c/24 + 1, which a
//     primary of even labels keeps or exchanges by the sign of S_bf/S_1f;
//   - W₃(p, p + 1): SU(3)'s at levels p − 3 and p − 2 (Verlinde's formula);
//   - a product: each factor by itself.
// On the two lines:
//   - the circle: momentum and winding add. A key is a vertex operator and its conjugate, (m, n) and (−m, −n), so a strike
//     adds its charges or takes them away, evenly; at R² = p/q the sum is taken to its class's lightest (2dcft-keys.h);
//   - the orbifold: cos a × cos b = cos(a + b) + cos(a − b), evenly, a neutral one being 𝟙 or ∂X∂̄X, evenly; a cosine takes σ
//     to σ or τ evenly; ∂X∂̄X exchanges σ and τ, 𝟙 and itself, and leaves a cosine; σ × σ and τ × τ give 𝟙 and every
//     cosine, σ × τ ∂X∂̄X and every cosine. At R² = p/q the cosines are finitely many and the 2pq classes even. At any other
//     radius they never end, and a sharp strike would go on for ever up; a strike of a width has thermal odds: the correlator
//     of four twist fields is the circle's partition function on the torus that covers the ring twice (Dixon, Friedan,
//     Martinec and Shenker), and the share of (m, n) is q^Δ, q = e^(−πK(1 − x)/K(x)) the nome of their cross ratio x.
// The model lists at most 48 of a theory's primaries: where it has more, the odds are shared among those. T, O and I
// (whose Virasoro primaries are listed, not their extended algebras') and the generic theory (a continuum) have no
// fusion here.
#pragma once

#include "2dcft-keys.h"

namespace forte::cft::fusion {

constexpr int LABELS = 6;       // the numbers that name an operator, at most (a product's: three for each factor)
constexpr int CHANNELS = 2048;  // the outcomes of a strike, at most
constexpr int OPS = 32;         // the operators a key stands for, at most (and at least 4 to be given to opsOf)
struct Op { int a[LABELS] = {}; bool operator==(const Op &o) const { for (int i = 0; i < LABELS; i++) if (a[i] != o.a[i]) return false; return true; } };
struct Channel { Op op; KeyField field; int key = -1; double p = 0; }; // an outcome: its labels, its operator, its key's place in the list given (−1: past it), its odds

bool has(Theory t); // whether the theory's fusion is known here
// The operators a key stands for, those of its weights and, a pair's, of its mirror image's (it strikes any of them as
// often: the sharper the strike, the less they interfere), into out (OPS of them).
// Returns how many (≤ max). Allocates nothing, as all of these.
int opsOf(Theory t, double R, const KeyField &k, Op *out, int max);
// What a ring that holds a is left in by a strike of the key b, tau periods of the ring's Δ = 1 long, on theory t at radius
// R, whose keys are keys[0 … n − 1] (keyFields): each outcome with its odds, which add up to 1. Returns how many (0: none).
// listed: what they added up to before they were shared out, the odds of the primaries listed (1 where all are).
int channels(Theory t, double R, const Op &a, const KeyField &b, double tau, const KeyField *keys, int n, Channel *out, double *listed = nullptr);

} // namespace forte::cft::fusion
