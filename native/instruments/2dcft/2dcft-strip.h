// 2dcft-strip.h — the open strip: the theory on a segment, a boundary condition at each of its two ends (2dcft-model.h).
//
// A ring is the theory on a circle. Cut it open and give each end a conformal boundary condition, a and b, and it is
// a strip of width L, whose states are the open strings stretched between the two ends. Only one chiral algebra acts
// on them (the boundaries reflect the left movers into the right movers, so the strip has one Virasoro algebra, not
// two), and a state of weight h has energy πvh/L above the strip's vacuum, half a ring's per unit of dimension, and no
// momentum: a strip has no rotation and its states no spin. What fills it is the open channel's spectrum, which
// Cardy's condition fixes from the two boundary states (Cardy, Nucl. Phys. B 324 (1989) 581): the annulus between
// them, seen as a closed string between |a⟩ and |b⟩, is the open strings' trace,
//   ⟨a| q̃^(H/2) |b⟩ = Tr_ab q^(L₀ − c/24) = Σ_i n^i_ab χ_i(q),
// so that the strip holds n^i_ab copies of representation i, whole numbers, never negative.
//   Minimal models, A series: Cardy's states are the representations, and n^i_ab the fusion numbers N_ab^i
//     (Verlinde), each the product of two SU(2)s' (of Coxeter numbers m and m + 1) summed over the Kac table's
//     rectangle. The Ising model's three: (1, 1) the spins up, (1, 3) down, (1, 2) free; a strip up–up holds the
//     identity's states alone, up–down ε's, free–free the identity's and ε's.
//   D and E: Behrend, Pearce, Petkova and Zuber's states (x, a), x the A side's index and a a node of the graph:
//     n = N_xy^r (V_λ)_ab, V the graph's fusion matrices (its nimrep: V₁ = 1, V₂ the adjacency matrix,
//     V_(λ+1) = V₂V_λ − V_(λ−1)), over the rectangle's cells (r, λ) (Nucl. Phys. B 579 (2000) 707, §3).
//   The circle: D-branes. Dirichlet at two points of the circle, X_a and X_b, apart by a fraction δ of it: the
//     strings stretched between them winding w times, h = r²(w + δ)² + N, with p(N) oscillations N levels up (the
//     frame of r = dual(R) ≥ 1, as the quench's). Neumann at both ends, with Wilson lines: the same in the T-dual
//     frame, h = (w + δ)²/r² + N. One of each: the field is fixed at one end and free at the other, its modes
//     half-integer, h = 1/16 + K/2, K a sum of odd parts (as many as K has partitions into odd parts), at every R.
//   The orbifold: the segment's branes (the quench's): a bulk brane inside it with its image, |D(x)⟩ + |D(−x)⟩ over
//     √2, and at either end the fractional brane, half the point's state and a twisted one. Between two bulk branes
//     the strings from one to the other and to its image, the circle's at x_a − x_b and x_a + x_b; between a bulk and
//     a fractional brane the circle's alone; between two fractional ones at one end the states even under X → −X
//     (½(Σ_w q^(r²w²)/η + η(q)/η(q²)): the oscillations with an even count, and each |w| once), and at the two ends
//     half the circle's strings between them (each w ≥ 0 at δ = ½). Both ends the same kind (Dirichlet or Neumann):
//     a strip between the two kinds there needs the twisted sectors' overlaps, which are not built here.
// The theories past c = 1 and T, O and I have no strips here (their boundary states with a choice of two are not
// built), as under a mass none: a massive strip is not a conformal one.
//
// Units: a strip's Δ is its states' h above its ground state's, h₀ (the lightest h it holds), so that, as on the ring,
// its energy is Δ × the unit (πv/L) and its note the lightest state above the ground, its gap. But where a brane's
// position slides the strings between the ends, the note is the gap with the branes together (δ = 0), as a ring's under a
// flux is its gap with none: a position then moves the lines and never the strip's size, which would follow the shortest
// string's Δ to 0 as δ nears ½, where two are as short, and jump back to the next state's there.
#pragma once

#include <cstdint>

#include "2dcft-massive.h" // (forte::cft names the model's theories as its own)
#include "2dcft-model.h"

namespace forte::cft::strip {

// Whether theory t has strips here: the circle, the orbifold and the minimal models.
bool has(Theory t);

// A strip's two ends, as Boundary each (2dcft-model.h): on the lines a brane, Dirichlet or Neumann (in the frame of
// R ≥ 1), at a place, at ∈ [0, 1]: X = at·πr from 0 (round the circle on the circle, along the segment on the
// orbifold), or a Wilson line from 0 to π (Neumann); on the orbifold at the ends (at = 0, 1) the fractional brane. On a
// minimal model of the A series a Kac label (r, s); on D and E (r, s) with the index on the graph's side a node of it.
struct Ends {
  Boundary a, b;
  bool operator==(const Ends &) const = default;
};
// The ends as a strip of theory t keeps them: only what the theory reads of them (a brane's kind and place on the lines,
// the orbifold's both of a's kind; a Kac label held to the table, as the one of it and its partner with the smaller r;
// on D and E the A side's index held to its range and the node to the graph's).
Ends kept(Theory t, const Ends &e);
// and as one number a float holds exactly (the engine's frames): b's kind + 2r + 64s +
// 2048 × round(1024 at), 0 and 1024 only where at is 0 or 1 itself (on the orbifold, a brane stuck there)
double endCode(const Boundary &b);

// One kind of the strip's states: Δ over the ground state, how many states (whole, positive), and its name, kept as R
// moves: 1 + (term << 20) + ((w + 512) << 8) + N for a lattice's (a stretched string winding w, N levels up),
// 1 + (term << 20) + K for the other terms' (the mixed strip's K half-levels, the even oscillations' N), and on a
// minimal model 1 + (label << 8) + N, label i's states N levels up.
struct Line { uint32_t key; double d, count; };
constexpr int MAX_TERMS = 2;
constexpr int STRIP_LINES = 4096; // the most a strip lists (its cut comes down past it)

// A strip of theory t at radius R between ends e: its spectrum as terms in closed form on the lines, as
// representations with their multiplicities on a minimal model. Allocation-free (the engine sets it on the audio
// thread when a strike makes one, and again as R moves).
class Spectrum {
 public:
  void set(Theory t, double R, const Ends &e);
  Theory theory() const { return t; }
  double ground() const { return h0; } // the lightest h the strip holds (absolute)
  double gap() const { return g; }     // the Δ on its note: its lightest Δ > 0, a position's branes together (above)
  // The strip in equilibrium at β (in units of the energy per unit Δ): Z = Σ e^(−βΔ) from its ground state, the mean
  // Δ and its variance (−∂⟨Δ⟩/∂β). Exact: on the lines its lattice sums and oscillator products, on a minimal model
  // its representations' characters (2dcft-minimal.h).
  QuenchEnsemble ensemble(double beta) const;
  // Its kinds of state with 0 < Δ ≤ D (ground: 0 ≤ Δ, the ground states too), writing at most max, in no particular
  // order (states of one Δ in two kinds not merged). Returns how many it wrote.
  int lines(double D, Line *out, int max, bool ground = false) const;
  // On a minimal model: representation i's multiplicity n^i_ab (0 elsewhere)
  double multiplicity(int i) const { return minimal_ && i >= 0 && i < MAX_LABELS ? n[i] : 0; }
  // Where a kind of state (a Line's key) belongs, for the States view: on a minimal model its representation's h, on
  // the lines its string's stretch w + δ (0 for the twisted and even oscillations, which have none)
  double column(uint32_t key) const;

  static constexpr int MAX_LABELS = 435;

 private:
  struct Term {
    enum Kind : uint8_t { LATTICE, HALF, EVEN } kind = LATTICE;
    double u = 1, delta = 0; // a lattice's: h = h + u(w + δ)² + N over w ≥ from
    int from = -1 << 20;
    double h = 0;
  };
  Theory t = CIRCLE;
  bool minimal_ = false;
  int terms = 0;
  Term term[MAX_TERMS];
  int labels = 0;
  double n[MAX_LABELS] = {};
  double h0 = 0, g = 1;
};

// The β whose mean Δ is mean (> 0), by Newton's method in ln β from guess (0: from Cardy's formula for one chiral
// half), as solveBeta (2dcft-model.h), until ln⟨Δ⟩ is within tol of ln mean. The ensemble there in *at.
double solveBeta(const Spectrum &s, double mean, double guess = 0, int iterations = 60, QuenchEnsemble *at = nullptr, double tol = 1e-12);

} // namespace forte::cft::strip
