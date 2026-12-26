// 2dcft-tree.h — the tree of the settings: what the menus have chosen (2dcft-params.js branchOf, and after it).
//
// A setting means something only on some theories. The menus choose, each among what the menus before it leave (the
// Mode; the Family and the menu under it; Criticality; Shape; the Probe and its operator, or its boundary state; Channel;
// an end's kind and place), and the sliders move within what they chose. Everything here goes by the menus alone, never
// by where a slider stands, as what the page shows does; and what it does not show does nothing: the engine asks the tree
// for it and gets the value that leaves it out (a mass, a flux or a gauge of 0, a cold ring, T + T̄ at a pickup). So no
// slider can make another setting stop applying, and moving one moves the sound without a jump.
#pragma once

#include "2dcft-keys.h" // (Operator)
#include "2dcft-mirror.h"
#include "2dcft-model.h"
#include "2dcft-strip.h"

namespace forte::cft {

// The theory the controls name (2dcft-params.js member): the Family's, and in it the one its sliders or list name. A
// family that runs across c = 1 names a minimal model below it, and at it a point of the orbifold line, pinned at its
// radius (the ℤ₄ parafermions at √3, the N = 1 model m = 4 and the coset SU(2)₂ × SU(2)₂ / SU(2)₄ at √6), as the free
// fermions name the circle's at √2; R is 0 where the ring's radius is the Radius's.
struct Member { Theory theory; double R = 0; };
Member memberOf(const double *P);

// Which theory it is as far as the settings go: the circle and the orbifold, each on its own Radius; the minimal models;
// T, O and I; the circle gauged part of the way; the two free fermions, which a mass can take off criticality; the generic
// theory; and the families that run across c = 1 or past it, whose members have only what all of them have (none of what
// the orbifold or a minimal model met on the way has of its own).
enum class Branch { circle, orbifold, minimal, isolated, gauged, ising, dirac, generic, series };

struct Tree {
  Branch branch = Branch::circle;
  bool byPrimary = false; // the mode picks the operator (Primaries, Arpeggio): one closed conformal ring, no strip, mass, gauge or flux
  bool mirrors = false;   // Mode: Mirror: as closed and conformal, struck with heat, or by T-duality by the vertex operator or twist field named
  mirror::Turn turn = mirror::S; // and the way its answer's torus is turned: the Duality, T on the two lines alone, elsewhere S
  bool still = false;     // by ST and ST⁻¹, no Rotation (2dcft-mirror.h)
  Probe asked = HEAT;     // what a strike does: the Probe, or heat where the branch lacks it (the Probe's own operator: struck)
  bool open = false;      // a strip
  bool dual = false;      // heard in its S-dual channel
  bool massive = false;   // Criticality: with a mass …
  bool massFlux = false;  // … and a flux, which leaves the Dirac fermion one of its two masses, on both sides of 0
  bool gauged = false;    // the circle under Gauge
  bool fluxed = false;    // a flux threads the ring
  int slides = 0;         // what a note's own slide moves (slideTo_): the choice where it is there, else the rotation

  // the controls' values as the ring has them: 0 where the branch has none
  double rotation(double omega) const { return still ? 0 : omega; }
  double mass(double mu) const { return !massive ? 0 : massFlux ? -(mu < 0 ? -mu : mu) : mu; }
  double flux(double phi) const { return fluxed ? phi : 0; }
  double gauge(double g) const { return gauged ? g : 0; }
  // the share of the Ring temperature a strike of p finds (2dcft-params.js warmth): all of it under T + T̄ and Λ; for
  // the others 1 where the branch computes them warm and 0 where they strike a cold ring, and on the orbifold a cosine's
  // coming down from 1 at h, h̄ = COOLER to 0 at the model's WARM_H, past which its warm ring is not computed: so that
  // a Radius taking it past there cools it on the way, and it never goes cold all at once
  double warmth(Probe p, const Operator &q, double R) const;
  // a pickup's own operator: under the Probe T + T̄, the boson's on the circle, ε on the Ising model; else EAR_SAME (0)
  int ear(int op) const;
};
Tree treeOf(const double *P);

constexpr double COOLER = 1.1;
double warmShare(double h, double hb);

// An operator's strike as the controls name it (asked neither heat nor a quench): the probe and, a primary, which. The
// Probe's own, but for what a slider could take away: on the orbifold the lightest operator is σ, whatever the radius
// (past R = 2 a cosine is lighter); a vertex operator with m = n = 0, the identity, strikes the first operator of its
// family with a sound, T + T̄; and where a family is at a point of the orbifold line, its index-th primary is the
// index-th after the identity's on that point's Primaries keyboard (2dcft-keys.h).
struct Strike { Probe probe = HEAT; Operator primary; };
Strike struckBy(const double *P, const Tree &t, const Member &m);

// The boundary states the controls name: a strip's two ends (End a and End b; heard S-dual a strip has end a's at both,
// and on the orbifold both are of its kind), and a quench's. A brane's place, at: on the circle φ/180° (X = at·πR); on the
// orbifold 0 or 1 where Place sticks it to a fixed point, a fractional brane, and else its position, held AT_FREE short of
// both, a whole brane with its image. (Not in the S-dual channel, which has the stuck ones alone. A quench is heard there as
// the strip with its brane at both ends, cold where the strike was hard, and its string from a free brane to its image,
// the lighter the nearer they are, takes all the energy down out of hearing as they come together. A strip is heard as
// the quench of its brane, and a cold one from a brane halfway along, which lacks the odd momenta, is two octaves above
// one from a hair to its side.)
constexpr double AT_FREE = 1e-6;
strip::Ends endsOf(const double *P, const Tree &t);
Boundary quenchOf(const double *P, const Tree &t);
// whether a brane of the orbifold's is stuck at a fixed point, and so of another kind than a free one
inline bool stuck(const Boundary &b) { return b.at <= 0 || b.at >= 1; }

// The Rational lock's N (0: off)
int lockOf(const double *P);

} // namespace forte::cft
