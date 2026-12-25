// 2dcft-keys.h — primaries as keys (Mode: Primaries; Jesse, 2026-12-21): one ring, and each key one of the theory's
// primaries struck into it, so that the theory's spectrum is the keyboard's scale and a rational theory has a finite
// keyboard.
//
// The ring has one size, L, set by the Ring note f₁ = v/L, the frequency of a state of Δ = 1 (every line at w quanta
// sounds at w·f₁). The identity sits on middle C, and its key strikes T + T̄, the first operator in its module with a
// sound (lines at 2, 3, 4 … × f₁, the note itself missing); the theory's primaries follow it up the keyboard, one key
// each, lightest first (by Δ = h + h̄, then |s| = |h − h̄|, then the larger h), each (h, h̄) once: operators of one
// (h, h̄), such as e^(iX/R) and e^(−iX/R), sound alike, while (h, h̄) and (h̄, h) are mirror images, a key each. A key
// past the last plays nothing. Which primaries:
//   - the minimal models, the theories past c = 1 and T, O and I: the model's list (2dcft-model.h primaries: the
//     modular invariant's pairs; the chiral algebra's representations; T, O and I's Virasoro primaries, as their
//     extended algebras are not built here, so their keyboards run on);
//   - the circle at R² = p/q (lowest terms, 2pq ≤ LOCK_MAX): states of h̄ = 0, h = pq (and their mirrors) extend the
//     chiral algebra, and its 2pq primaries are the classes of the charges (j, j̄) = (mq + np, mq − np) mod 2pq
//     (h = j²/4pq, h̄ = j̄²/4pq at the class's lightest, j and j̄ in (−pq, pq], reached by (m, n) with |m| ≤ p, |n| ≤ q:
//     a shift of j by 2pq is (m, n) → (m + p, n + q), of j̄ by 2pq (m + p, n − q)); (j, j̄) and (−j, −j̄) are a key
//     between them, and only (0, 0) and (pq, pq) are their own, so the keyboard has pq + 1 keys. At any other radius
//     (where R² is no such fraction) every vertex operator e^(i(mX/R + nRX̃)) is a primary of the U(1)s, and the keyboard
//     never ends;
//   - the orbifold at R² = p/q: the circle's classes' cosines, a key for each pair (j, j̄), (−j, −j̄) (pq − 1 of them),
//     the class (pq, pq) (which the reflection splits into two primaries of one (h, h̄): a key), the twist fields σ and τ
//     (each twice, at the two fixed points: a key each), and ∂X∂̄X, the primary of the vacuum module's odd half (the
//     modulus): pq + 4 keys with the identity's (Dijkgraaf, Verlinde and Verlinde's N + 7 primaries at N = pq). At any
//     other radius every cosine cos(mX/R + nRX̃), with σ, τ and ∂X∂̄X;
//   - the generic theory: its primaries are a continuum (2dcft-generic.h), so the identity's key alone plays.
// Each is the model's PRIMARY probe (its cold family exact in every theory, warm where the model has it), the
// orbifold's ∂X∂̄X its MODULUS, the identity's T + T̄ its ENERGY.
#pragma once

#include "2dcft-massive.h" // (forte::cft names the model's theories as its own)
#include "2dcft-model.h"

namespace forte::cft {

constexpr int KEY_FIRST = 60;     // middle C: the identity's key
constexpr int KEY_PRIMARIES = 48; // primaries after it, at most: up to C8
constexpr int KEY_CHARGE = 127;   // a vertex operator's |m| and |n| on a key (the circle at R² = 64 reaches m = 48)

// One key: what strikes it (ENERGY for the identity, MODULUS for the orbifold's ∂X∂̄X, else PRIMARY) and which
// primary, with its weights.
struct KeyField {
  Probe probe = ENERGY;
  Primary primary;
  double h = 0, hb = 0;
};
// R² as p/q in lowest terms with 2pq ≤ LOCK_MAX, within a part in a million of it (p and q in *p, *q; the presets give
// radii to six places, √2 as 1.414214); false at any other radius.
bool rationalSquare(double R, int *p, int *q);
// The keys of theory t at radius R (R matters on the two lines; a radius below 1 is taken at its T-dual): [0] the
// identity, then the primaries as above, at most KEY_PRIMARIES of them. Returns how many (≤ max). Allocates nothing.
int keyFields(Theory t, double R, KeyField *out, int max);
// The circle's 2pq classes at R² = p/q as (h, h̄) pairs, every one (the identity's first), for the tests. Returns how
// many (≤ max).
int circleClasses(int p, int q, double *h, double *hb, int max);

} // namespace forte::cft
