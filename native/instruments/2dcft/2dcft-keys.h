// 2dcft-keys.h — primaries as keys (Modes: Virasoro primaries and Extended primaries; Jesse, 2026-12-21 and 2026-12-26): one
// ring, and each key one of the theory's primaries struck into it, so that the theory's spectrum is the keyboard's scale.
// The two modes differ in which primaries (2dcft-fields.h): Virasoro's, which past c = 1 run on without end, or those of all
// the theory's chiral algebra, of which a rational theory has finitely many: a finite keyboard.
//
// The ring has one size, L, set by the Ring note f₁ = v/L, the frequency of a state of Δ = 1 (every line at w quanta
// sounds at w·f₁). The identity sits on middle C, and its key strikes T + T̄, the first operator in its module with a
// sound (lines at 2, 3, 4 … × f₁, the note itself missing); the theory's primaries follow it up the keyboard, lightest
// first (by Δ = h + h̄, then |s| = |h − h̄|), each (h, h̄) once: operators of one (h, h̄), such as e^(iX/R) and
// e^(−iX/R), sound alike. A primary with spin, O of weights (h, h̄), and its mirror image Ō, of (h̄, h), share a key
// (Jesse, 2026-12-25), which strikes their sum O + Ō, as the identity's strikes T + T̄ (2dcft-fields.h Operator): every theory
// here is its own mirror image, so each primary's is among its primaries. A key past the last plays nothing. Of the KEY_PRIMARIES
// lightest, on the two lines (elsewhere 2dcft-fields.h primariesOf):
//   - the circle at R² = p/q (lowest terms, 2pq ≤ LOCK_MAX), extended: states of h̄ = 0, h = pq (and their mirrors) join the
//     currents in the chiral algebra, and its 2pq primaries are the classes of the charges (j, j̄) = (mq + np, mq − np) mod 2pq
//     (h = j²/4pq, h̄ = j̄²/4pq at the class's lightest, j and j̄ in (−pq, pq], reached by (m, n) with |m| ≤ p, |n| ≤ q:
//     a shift of j by 2pq is (m, n) → (m + p, n + q), of j̄ by 2pq (m + p, n − q)); (j, j̄) and (−j, −j̄) are a key
//     between them, and so are the mirror images (j̄, j). So a key is a pair (|m|, |n|) of the box, 0 ≤ |m| ≤ p and
//     0 ≤ |n| ≤ q, which (p − |m|, q − |n|) names too (never itself, p and q not both even): the keyboard has
//     (p + 1)(q + 1)/2 keys, the identity's (0, 0) among them. At any other radius
//     (where R² is no such fraction) every vertex operator e^(i(mX/R + nRX̃)) is a primary of the U(1)s, and the keyboard
//     never ends;
//   - the orbifold at R² = p/q, extended: the circle's keys' cosines (that of the class (pq, pq), which the reflection splits into
//     two primaries of one (h, h̄), among them), the twist fields σ and τ (each twice, at the two fixed points: a key
//     each), and ∂X∂̄X, the primary of the vacuum module's odd half (the modulus): 3 keys more than the circle's, with
//     the identity's (Dijkgraaf, Verlinde and Verlinde's N + 7 primaries at N = pq). At any other radius every cosine cos(mX/R + nRX̃), with σ, τ and ∂X∂̄X;
//   - Virasoro's, at every radius: each vertex operator or cosine, and those above them (2dcft-fields.h), a radius of a whole
//     2j found within a part in a million, as a rational one is;
//   - the generic theory: its primaries are a continuum (2dcft-generic.h), so the identity's key alone plays.
// Each is the PRIMARY probe (its cold family exact in every theory, warm where 2dcft-fields.h warmOf has it), ∂X∂̄X
// the model's MODULUS, the identity's T + T̄ its ENERGY.
#pragma once

#include "2dcft-fields.h"
#include "2dcft-model.h"

namespace forte::cft {

constexpr int KEY_FIRST = 60;     // middle C: the identity's key
constexpr int KEY_PRIMARIES = FIELDS; // primaries after it, at most, 48: up to C8
constexpr int KEY_CHARGE = 127;   // a vertex operator's |m| and |n| on a key (the circle at R² = 64 reaches m = 48)

// An operator as the page and the messages carry it, m, n and two codes: its sector's, 0 untwisted, 1 σ, 2 τ, and 4 more for a
// pair (with its mirror image); and its place's, index + 256 up + 65536 upb.
inline int sectorCode(const Operator &q) { return q.sector + (q.pair ? 4 : 0); }
inline int placeCode(const Operator &q) { return q.index + 256 * (q.up + 256 * q.upb); }
inline Operator operatorOf(int m, int n, int code, int place) { return {{m, n, code % 4, place % 256}, code >= 4, place / 256 % 256, place / 65536}; }

// One key: what strikes it (ENERGY for the identity, MODULUS for ∂X∂̄X, else PRIMARY) and which
// primary, with its weights.
struct KeyField {
  Probe probe = ENERGY;
  Operator primary;
  double h = 0, hb = 0; // (a pair's: O's, h > h̄)
};
// R² as p/q in lowest terms with 2pq ≤ LOCK_MAX, within a part in a million of it (p and q in *p, *q; the presets give
// radii to six places, √2 as 1.414214); false at any other radius.
bool rationalSquare(double R, int *p, int *q);
// The keys of theory t at radius R, its primaries of the algebra a (R matters on the two lines; a radius below 1 is taken at its
// T-dual): [0] the identity, then the primaries as above, at most KEY_PRIMARIES of them. Returns how many (≤ max). Allocates
// nothing once fieldsReady.
int keyFields(Algebra a, Theory t, double R, KeyField *out, int max);
// The warm orbifold's ⟨O Ō⟩ for O = cos(mX/R + nRX̃), Ō = cos(mX/R − nRX̃): in the lattice's traces with g, O and Ō take a
// state (±m, 0) to (0, ±n) and g carries it on round, and in the twisted sectors every cosine acts alike on the fixed
// points. With a = (m/R + nR)/2 and b = (m/R − nR)/2 (h = a², h̄ = b²), contracting the oscillators of e^(iaX_L + ibX_R)
// with those of e^(ibX_L + iaX_R) leaves on each side the correlator of a vertex operator of weight |ab| with itself,
// times a constant, the self-contractions' excess, δ = |a| − |b|:
//   the trace with g:   e^(−βδ²/4) exp(2δ² Σ_{r=1,2,…} 1/(r(e^(βr) + 1))),
//   the twisted sector: 4^(−δ²) exp(−2δ² Σ_{r=½,3/2,…} n_r/r), n_r = 1/(e^(βr) − 1), and with g −1/(e^(βr) + 1)
// (β each side's own). So its lines are a cosine's of weights (|ab|, |ab|) in the orbifold's sectors (the model's
// warm::cosineSectors), those weighed by these: the sectors' shares U, Ug, T, Tg times both sides' constants (U's 0).
struct CrossSectors { double h = 0, Ug = 0, T = 0, Tg = 0; };
CrossSectors crossSectors(double h, double hb, double bL, double bR, double Ug, double T, double Tg);
// The circle's 2pq classes at R² = p/q as (h, h̄) pairs, every one (the identity's first), for the tests. Returns how
// many (≤ max).
int circleClasses(int p, int q, double *h, double *hb, int max);

} // namespace forte::cft
