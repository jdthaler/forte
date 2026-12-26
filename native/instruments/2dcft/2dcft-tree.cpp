// 2dcft-tree.cpp — what the menus have chosen (2dcft-tree.h).

#include "2dcft-tree.h"

#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <iterator>

#include "2dcft-engine.h" // (LAMBDA, GENERIC and the pickups' operators)
#include "2dcft-params.h"

namespace forte::cft {

namespace {
int whole(const double *P, int id, int lo, int hi) { return std::clamp((int)std::lround(P[id]), lo, hi); }
int at(const double *P, int id) { return (int)std::lround(P[id]); }
int minimalIndex(int series, int m) { // in the catalog's order: m = 3 … 30, at each A, then D (m ≥ 5), then E
  static constexpr int E_AT[] = {11, 12, 17, 18, 29, 30};
  const auto hasE = [](int q) { for (int e : E_AT) if (e == q) return true; return false; };
  if (series == series_::D) m = std::max(m, 5);
  if (series == series_::E) { int best = E_AT[0]; for (int e : E_AT) if (std::abs(e - m) < std::abs(best - m)) best = e; m = best; }
  int i = 0;
  for (int q = 3; q < m; q++) i += 1 + (q >= 5) + hasE(q);
  return i + (series == series_::D ? 1 : series == series_::E ? 1 + (m >= 5) : 0);
}
// a theory past c = 1 by its id (All 1 < c < 3/2's keys, 2dcft-params.js KNOWN): Z5 … Z9, N5 … N30, Ising × a minimal
// model (IA4 …), W5, W6, C33, C43, TT
Theory knownTheory(const char *id) {
  const int n = std::atoi(id + (id[0] == 'I' ? 2 : 1));
  switch (id[0]) {
    case 'Z': return static_cast<Theory>(BEYOND0 + n - 5);
    case 'N': return static_cast<Theory>(BEYOND0 + 5 + n - 5);
    case 'I': return static_cast<Theory>(ISING0 + minimalIndex(id[1] == 'D' ? series_::D : id[1] == 'E' ? series_::E : series_::A, n));
    case 'W': return static_cast<Theory>(BEYOND0 + 31 + (n == 6));
    case 'C': return static_cast<Theory>(BEYOND0 + 33 + (id[1] == '4'));
    default: return static_cast<Theory>(BEYOND0 + 35); // TT
  }
}
} // namespace

Member memberOf(const double *P) {
  const auto minimal = [](int series, int m) { return static_cast<Theory>(MINIMAL0 + minimalIndex(series, m)); };
  const auto beyond = [](int i) { return static_cast<Theory>(BEYOND0 + i); }; // Z5 … Z9, N5 … N30, W5, W6, C33, C43, TT
  const int series = whole(P, p::series, 0, series_::E), m = whole(P, p::m, 3, 30);
  switch (whole(P, p::theory, 0, theory_::generic)) {
    case theory_::minimal: return {minimal(series, m)};
    case theory_::orbifold: return {ORBIFOLD};
    case theory_::isolated: return {static_cast<Theory>(TETRAHEDRAL + whole(P, p::isolated, 0, 2))};
    case theory_::fermions: return at(P, p::fermion) == fermion_::dirac ? Member{CIRCLE, std::sqrt(2.0)} : Member{minimal(series_::A, 3)};
    case theory_::parafermions: {
      const int k = whole(P, p::k, 2, 9);
      if (k == 2) return {minimal(series_::A, 3)};
      if (k == 3) return {minimal(series_::D, 5)};
      if (k == 4) return {ORBIFOLD, std::sqrt(3.0)};
      return {beyond(k - 5)};
    }
    case theory_::superconformal:
      if (m == 3) return {minimal(series_::A, 4)};
      if (m == 4) return {ORBIFOLD, std::sqrt(6.0)};
      return {beyond(5 + m - 5)};
    case theory_::w3: {
      const int q = whole(P, p::p, 4, 6);
      return {q == 4 ? minimal(series_::D, 5) : beyond(31 + q - 5)};
    }
    case theory_::coset: { // k and l one theory either way round; l at most the largest under c = 3/2
      const int k = whole(P, p::ck, 1, 4), l = std::min(whole(P, p::cl, 1, 28), k <= 2 ? 28 : 7 - k);
      const int a = std::min(k, l), b = std::max(k, l);
      if (a == 1) return {minimal(series_::A, b + 2)};
      if (a == 2) return b == 2 ? Member{ORBIFOLD, std::sqrt(6.0)} : Member{beyond(5 + b + 2 - 5)};
      return {beyond(b == 3 ? 33 : 34)};
    }
    case theory_::ising: return {static_cast<Theory>(ISING0 + minimalIndex(series, m))};
    case theory_::tt: return {beyond(35)};
    case theory_::allBelow: return {static_cast<Theory>(MINIMAL0 + whole(P, p::below, 0, (int)std::size(kKeys_below) - 1))};
    case theory_::allOne: return {static_cast<Theory>(CIRCLE + whole(P, p::one, 0, (int)std::size(kKeys_one) - 1))};
    case theory_::allAbove: return {knownTheory(kKeys_above[whole(P, p::above, 0, (int)std::size(kKeys_above) - 1)])};
    case theory_::generic: return {GENERIC};
    default: return {CIRCLE}; // the circle, and gauged
  }
}

namespace {
Branch branchOf(const double *P) {
  switch (whole(P, p::theory, 0, theory_::generic)) {
    case theory_::minimal: case theory_::allBelow: return Branch::minimal;
    case theory_::circle: return Branch::circle;
    case theory_::orbifold: return Branch::orbifold;
    case theory_::allOne: return at(P, p::one) == one_::circle ? Branch::circle : at(P, p::one) == one_::orbifold ? Branch::orbifold : Branch::isolated;
    case theory_::isolated: return Branch::isolated;
    case theory_::gauged: return Branch::gauged;
    case theory_::fermions: return at(P, p::fermion) == fermion_::dirac ? Branch::dirac : Branch::ising;
    case theory_::generic: return Branch::generic;
    default: return Branch::series;
  }
}
Probe probeOf(double v) { return static_cast<Probe>(std::clamp((int)std::lround(v), 0, static_cast<int>(LAMBDA))); }
static_assert(static_cast<int>(probe_::lambda) == static_cast<int>(LAMBDA), "the Probe control's Λ is the engine's LAMBDA");
} // namespace

Tree treeOf(const double *P) {
  Tree t;
  const Branch b = t.branch = branchOf(P);
  const auto is = [b](auto... of) { return ((b == of) || ...); };
  const int mode = at(P, p::mode);
  t.byPrimary = mode == mode_::virasoro || mode == mode_::extended || mode == mode_::fusion || mode == mode_::arpeggio;
  // Mode: Mirror: the ring's torus, so a closed conformal ring, heated; by T-duality, on the two lines, struck by a primary
  t.mirrors = mode == mode_::mirror;
  if (t.mirrors) {
    t.turn = static_cast<mirror::Turn>(whole(P, p::duality, mirror::S, mirror::T_DUAL));
    if (t.turn == mirror::T_DUAL && !is(Branch::circle, Branch::orbifold, Branch::dirac)) t.turn = mirror::S;
    t.still = t.turn == mirror::ST || t.turn == mirror::ST_INVERSE;
  }
  const bool rings = !t.byPrimary && !t.mirrors;
  // off criticality, gauged, or cut open where boundary states with a choice of two are built: heated
  t.massive = rings && is(Branch::ising, Branch::dirac) && at(P, p::criticality) != criticality_::critical;
  t.massFlux = t.massive && b == Branch::dirac && at(P, p::criticality) == criticality_::massFlux;
  t.gauged = rings && b == Branch::gauged;
  const bool stripable = is(Branch::circle, Branch::orbifold, Branch::minimal, Branch::ising, Branch::dirac);
  t.open = rings && stripable && !t.massive && at(P, p::shape) == shape_::strip;
  // the Probe, where the branch has it: no modulus but on the c = 1 catalog, a quench everywhere but on T, O and I, and
  // on the generic theory T + T̄ and Λ alone
  Probe probe = probeOf(P[p::probe]);
  if (b == Branch::generic) probe = probe == LAMBDA && !t.mirrors ? LAMBDA : ENERGY;
  else if (t.mirrors) probe = t.turn == mirror::T_DUAL ? PRIMARY : HEAT;
  else if (t.massive || t.gauged || t.open) probe = HEAT;
  else if (probe == MODULUS && !is(Branch::circle, Branch::orbifold, Branch::isolated, Branch::dirac)) probe = HEAT;
  else if (probe == QUENCH && b == Branch::isolated) probe = HEAT;
  t.asked = probe;
  // the S-dual channel: of a heated ring, a strip, and a quench where the theory has strips; none off criticality. A
  // ring in it holds no flux
  t.dual = rings && !t.massive && (probe == HEAT || (probe == QUENCH && stripable)) && at(P, p::channel) == channel_::dual;
  t.fluxed = rings && is(Branch::circle, Branch::dirac) && !t.open && !t.dual && (!t.massive || t.massFlux);
  const int slide = at(P, p::slideTo);
  t.slides = (slide == slideTo_::flux && t.fluxed) || (slide == slideTo_::mass && t.massive) ? slide : (int)slideTo_::spin;
  return t;
}

double warmShare(double h, double hb) { return std::clamp((WARM_H - std::max(h, hb)) / (WARM_H - COOLER), 0.0, 1.0); }

double Tree::warmth(Probe p, const Operator &q, double R) const {
  if (p == ENERGY || p == LAMBDA) return 1;
  switch (branch) {
    case Branch::circle: case Branch::gauged: case Branch::dirac: case Branch::ising: return 1;
    case Branch::orbifold: {
      if (p != PRIMARY || q.sector != 0) return 1;
      const double l = (q.m / R + q.n * R) / 2, r = (q.m / R - q.n * R) / 2;
      return warmShare(l * l, r * r);
    }
    default: return 0;
  }
}

int Tree::ear(int op) const {
  if (byPrimary || asked != ENERGY || op < EAR_SAME || op > EAR_EPS) return EAR_SAME;
  if (op >= EAR_MOD && op <= EAR_JB) return branch == Branch::circle || branch == Branch::dirac ? op : (int)EAR_SAME;
  if (op == EAR_EPS) return branch == Branch::ising ? op : (int)EAR_SAME;
  return op;
}

Strike struckBy(const double *P, const Tree &t, const Member &m) {
  Strike s;
  s.probe = t.asked;
  if (t.asked == LIGHTEST && t.branch == Branch::orbifold) return {PRIMARY, keptPrimary(ORBIFOLD, PRIMARY, {{0, 0, 1, 1}})};
  if (t.asked != PRIMARY) return s;
  if (m.theory == ORBIFOLD && t.branch == Branch::series) {
    KeyField keys[KEY_PRIMARIES + 1];
    const int n = keyFields(Algebra::extended, m.theory, m.R, keys, KEY_PRIMARIES + 1);
    if (n < 2) return {ENERGY, {}};
    const KeyField &k = keys[std::clamp(at(P, p::primary), 1, n - 1)];
    s.probe = k.probe;
    s.primary = keptPrimary(m.theory, k.probe, {static_cast<const Primary &>(k.primary)}, KEY_CHARGE); // (alone, without its mirror image)
    return s;
  }
  s.primary = keptPrimary(m.theory, PRIMARY, {{at(P, p::momentum), at(P, p::winding), at(P, p::twist), at(P, p::primary)}});
  if (!probeExists(PRIMARY, m.theory, s.primary)) return {ENERGY, {}}; // (the identity)
  return s;
}

namespace {
// (a brane's place on the theory: Place says whether its position does)
double placeOf(const double *P, const Tree &t, int place, int position) {
  const double x = P[position] / 180;
  if (t.branch != Branch::orbifold) return x;
  const int to = at(P, place);
  if (to == place_::free && !t.dual) return std::clamp(x, AT_FREE, 1 - AT_FREE);
  return to == place_::pi ? 1 : 0; // (S-dual, it is stuck: at X = 0, if it says free)
}
} // namespace

strip::Ends endsOf(const double *P, const Tree &t) {
  const Boundary a{at(P, p::braneA) == braneA_::neumann, placeOf(P, t, p::placeA, p::braneAtA), at(P, p::cardyRA), at(P, p::cardySA)};
  if (t.dual) return {a, a};
  return {a, {at(P, p::braneB) == braneB_::neumann, placeOf(P, t, p::placeB, p::braneAtB), at(P, p::cardyRB), at(P, p::cardySB)}}; // (the orbifold's of a's kind: strip::kept)
}

Boundary quenchOf(const double *P, const Tree &t) {
  if (t.branch == Branch::series) return {}; // (the identity's)
  return {at(P, p::brane) == brane_::neumann, placeOf(P, t, p::place, p::braneAt), at(P, p::cardyR), at(P, p::cardyS)};
}

int lockOf(const double *P) { return std::atoi(kKeys_lock[whole(P, p::lock, 0, (int)std::size(kKeys_lock) - 1)] + 1); } // ("off", "n4" … "n128")

} // namespace forte::cft
