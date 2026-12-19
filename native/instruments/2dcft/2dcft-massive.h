// 2dcft-massive.h — leaving criticality: the two free-fermion theories here given a mass (2dcft-model.h).
//
// The Ising model (c = ½) is a free Majorana fermion, and the circle at R = √2 (the Dirac point, c = 1) a free
// Dirac fermion, two Majoranas. Each has a relevant operator that leaves it free when added to its action, its
// mass term: Ising's energy operator ε (h = h̄ = ½, the temperature's distance from T_c), the Dirac fermion's
// ψ̄ψ (Δ = 1). With it the theory flows from the critical point (the ring much smaller than the correlation
// length ξ = 1/m) to a gapped one with no long-range physics (c = 0, the ring much larger), and nothing about it
// is scale invariant any more: what a ring sounds depends on its size in correlation lengths, L/ξ = mL.
//
// Units: energies and momenta in 2π/L (ħ = v = 1), so that at the critical point a state's energy is its Δ, and
// the mass as μ = mL/2π. A mode of momentum k (a whole number or a half) has energy ε_k = √(μ² + k²); the ring's
// states are Fock states of the modes, each mode empty or filled, in two sectors:
//   Neveu–Schwarz (NS), the fermion antiperiodic round the ring: k ∈ ℤ + ½;
//   Ramond (R), periodic: k ∈ ℤ, its zero mode k = 0 of energy |μ|.
// The Ising model takes, of the NS sector, the states with an even number of fermions, and of the R sector those
// with an odd number in its disordered phase (T > T_c: μ > 0) and an even number in its ordered phase (T < T_c:
// μ < 0), the zero mode counted (Fonseca and Zamolodchikov, J. Stat. Phys. 110 (2003) 527, §2). At μ = 0 the two agree, and are the Ising model's
// four Virasoro towers: NS even 1 and ε, R the spin field σ (h = h̄ = 1/16). Disordered, the R sector's lightest
// state is a fermion at rest, the one particle at mass m; ordered, it is the R sector's ground state itself,
// which on a large ring sinks to the NS vacuum: the two vacua of the broken symmetry, split by the tunnelling
// between them, e^(−mL) small.
// The circle at R = √2 has two masses, two operators of Δ = 1 and spin 0 that leave it free, one for each sign of
// μ here. Above 0 its winding operator cos(R X̃): NS states with an even number of fermions and R states with an
// odd number, both Majoranas' counted together; one vacuum, and the lightest state a fermion at rest in the R
// sector, as the disordered Ising model's, two of them. It breaks the winding symmetry, the one a flux through
// the ring threads (2dcft-model.h fluxOf), so it takes no flux. Below 0 its momentum operator cos(2X/R), which
// keeps it: the mass ψ̄ψ of the Dirac fermion whose charge F is twice the winding number (F = 2n, and a fermion
// has n = ½), so that the ring's states, of even F, take the flux Φ in its own quanta as a fermion takes Φ/2.
// NS and R states both with an even number of fermions: two vacua, the NS sector's and the R sector's, split by
// the tunnelling between them as Ising's ordered phase's are. In either case the sign of μ is the operator's
// choice, not the mass's (a chiral rotation turns over either one's sign): each takes |μ|.
//
// Under a flux, a_f = fluxOf(Φ)/2 ∈ [0, ¼] in the fermion's quanta, the fermions' momenta are shifted, a particle's
// by +a_f and an antiparticle's by −a_f: the modes of |j| (j ∈ ℤ + ½ or ℤ, as above) part into two branches of
// two states each, the outer |P| = |j| + a_f (a particle along +, an antiparticle along −) and the inner
// |P| = |j| − a_f, each of energy √(μ² + P²) and momenta ±|P|; the R sector's zero mode is the inner branch of
// j = 0, its two states at ±a_f. Each sector's ground state is the NS (or R) vacuum with the modes so shifted
// (below), the NS one still the lowest (a_f ≤ ¼), so the ring's energies are measured from it, and the note stays
// the gap with no flux, as the circle's does under a flux. At μ = 0 these are the circle's states under the flux:
// a state's axial charge m = C₊ − C₋ (+ z − 1 in the R sector: z its zero modes filled, C± its fermions on each
// branch) is the circle's momentum, Δ = m²/4 + n² + N, shifted by m·a_f (2dcft-model.h Family::delta).
//
// Each sector's ground state has its own Casimir energy, which with a mass is no longer −c/12 (per Majorana,
// in 2π/L, the bulk's energy, the same in both, left out):
//   E_R(μ) = 2∫_|μ|^∞ √(q² − μ²) dq/(e^(2πq) − 1),  E_NS(μ) = −2∫_|μ|^∞ √(q² − μ²) dq/(e^(2πq) + 1),
// 1/12 and −1/24 at μ = 0 (c/12 above −c/24: σ's Δ = 1/8 over the vacuum), both going as e^(−2π|μ|) to 0 as the
// ring grows. Every energy here is measured from the NS vacuum's. The effective central charge the ring's ground
// state gives, c_eff = −12 E_NS (per Majorana; ×2 for Dirac), falls from the critical point's c to 0 along the
// flow. Under a flux, half the Dirac fermion's (each "Majorana" of it) with its modes at ℤ + x:
//   E(x) = 2∫_|μ|^∞ √(q² − μ²) Re 1/(e^(2πq − 2πix) − 1) dq = (μ/π) Σ_n cos(2πnx) K₁(2πμn)/n,
// x = a_f for R and ½ + a_f for NS (x = 0, ½ the two above); at μ = 0, (x² − x + 1/6)/2 (x in [0, 1]).
#pragma once

#include <cstdint>
#include <vector>

#include "2dcft-model.h"

// The model is the 2D CFT model's (jdthaler/2dcft, namespace cft::model), which PhuzzBox's Conformal Ring
// plays too; the engine names it as its own, as it did when the model lived here.
namespace forte::cft { using namespace ::cft::model; }

namespace forte::cft::massive {

// Which free fermion: none (the theory is no free-fermion point, or the mass is 0), the Ising model, the Dirac fermion
// (μ > 0: one vacuum; μ < 0: two, and a flux).
enum Kind : int { NONE = 0, ISING = 1, DIRAC = 2 };
// The flux a ring of kind k at mass μ takes, in the fermion's quanta: a_f = a/2 on the Dirac fermion's two-vacua
// side (a = fluxOf(Φ), the circle's), none elsewhere
inline double fermionFlux(Kind k, double mu, double a) { return k == DIRAC && mu < 0 ? 0.5 * a : 0; }
// The free-fermion point theory t is at radius R, if any: Ising (the minimal model A, m = 3), or the circle within
// DIRAC_NEAR of R = √2. The orbifold at √2, two Ising models, takes no mass here.
constexpr double DIRAC_NEAR = 1e-6;
Kind kindOf(Theory t, double R);
// Per Majorana: the NS and R sectors' ground-state energies (above), in 2π/L, under a flux af (a_f) their E(½ + a_f)
// and E(a_f).
struct Casimir { double ns, r; };
Casimir casimir(double mu, double af = 0);
// The lightest state's energy over the vacuum, with no flux: disordered Ising min(D + μ, 2ε_½), ordered Ising
// min(D, 2ε_½), Dirac above 0 min(2D + |μ|, 2ε_½), below 0 min(2D, 2ε_½), D = E_R − E_NS.
double gap(Kind k, double mu, const Casimir *c = nullptr); // (c: casimir(mu), if it is at hand)
// The effective central charge on the ring, −12 E_NS per Majorana.
double cEff(Kind k, double mu);

// The ring in equilibrium, as 2dcft-model.h's Ensemble: Z = Σ e^(−β(E − ΩP)) from the NS vacuum, mean ⟨E⟩,
// slope −∂⟨E⟩/∂β at fixed Ω, h and hb the means of (E ± P)/2. Exact: each sector's modes multiplied in one at a
// time, keeping their states with an even and with an odd number of fermions apart (no cancellation), every mode
// with e^(−β(ε_k − Ωk)) ≥ e^(−40) (the rest under 1e-17 of the whole). af: the flux (fermionFlux), its c casimir(μ, af).
Ensemble ensemble(Kind k, double mu, double beta, double omega = 0, const Casimir *c = nullptr, double af = 0);
// The β whose ⟨E⟩ is mean, by Newton's method in ln β (as solveBeta), from guess (0: from the critical point's
// Cardy formula; from: the ensemble there, if it is at hand), within tol of ln mean.
double solveBeta(Kind k, double mu, double mean, double omega = 0, double guess = 0, int iterations = 60, Ensemble *at = nullptr, double tol = 1e-12,
                 const Casimir *c = nullptr, const Ensemble *from = nullptr, double af = 0);

// ---- What a massive ring plays ----
//
// Its states as patterns: which modes are filled, by |k| (a pattern's states differ only in the signs of their
// momenta, so they have one energy): occupancy n of each |k| > 0 (Ising 1 or 2, the two signs; Dirac 1 to 4, two
// Majoranas each way) and of the zero mode (R; Ising 0 or 1, Dirac 0, 1 or 2), at most LEVEL_MAX of level, the
// pattern's energy at μ = 0 (Σ n|k|, over the NS vacuum; its Δ there less the R sector's 1/8 or ¼). Each pattern's
// energy at μ is the sector's offset (R: D, or 2D for Dirac) + z|μ| + Σ n ε_k, its states' momenta come from the
// signs. Patterns of one sector and level make a group, which at μ = 0 is the critical theory's line at that Δ.
// The Dirac fermion's two-vacua side is cataloged by branch (a flux parts them): each mode a branch of a |j|, q =
// 2·k2 + b (b = 0 the outer, 1 the inner), 1 or 2 of its two states filled, the zero mode (R) 0, 1 or 2; a group
// is a sector, a level (Σ n|j|) and an axial charge m (above), the circle's momentum, each group one line of the
// circle under a flux at μ = 0.
struct Occ { uint16_t k2; uint8_t n; uint16_t at; }; // |k| = k2/2 (by branch: the mode q), n of its modes filled; at = 5 k2 + n (5q + n), its place in Tables::w
struct Pattern {
  uint32_t first;   // its entries in Catalog::occ
  uint8_t count;    // how many
  uint8_t ramond;   // 1: the R sector
  uint8_t zero;     // the R sector's zero modes filled
  uint32_t group;   // its group (sector and level), Catalog::groups
  uint32_t node;    // its modes, a node of Catalog::nodes
};
// The patterns' modes as a tree: each node one more |k| filled (n of it) than its parent, the root (0) none, every
// parent before its children; a pattern is a node with its zero modes. Weights and energies go down it, one
// product or sum a node.
struct Node { uint32_t parent; uint16_t at, k2; uint8_t n; };
struct Group { uint8_t ramond; double level; uint32_t first, count; int m = 0; }; // its patterns, consecutive in Catalog::patterns; m: by branch, its axial charge
struct Catalog {
  std::vector<Occ> occ;
  std::vector<Node> nodes;
  std::vector<Pattern> patterns;
  std::vector<Group> groups;
  int species = 1;
  bool branches = false; // (the Dirac fermion's two-vacua side: its modes by branch, above)
  double levelMax = 0;
};
// Ising's disordered phase (R odd), its ordered phase (R even), the Dirac fermion's one-vacuum side (R odd) and its
// two-vacua side (R even, by branch), up to these levels (some 4300, 4300, 4800 and 4500 patterns: by branch a level
// holds many more). Built once, the first time (not the audio thread: the engine builds them). The two-vacua
// side's states sit mostly in its vacua (its gap the tunnelling, small), so a lower level holds a strike.
constexpr double LEVEL_ISING = 24, LEVEL_DIRAC = 20, LEVEL_VACUA = 12;
const Catalog &catalog(Kind k, double mu);
// A pattern's states: how many (its states' multiplicity), Σ_states e^(−β(E − ΩP)) from tables (below), and
// Σ_states e^(−β(E − ΩP)) e^(iPθ) over that, the cross-spectrum at a second pickup θ round the ring.
// Tables, built per chunk at (μ, β, Ω): each |k| ≤ the catalog's level, its energy ε and for each n the weight of
// the n-filled states of |k|, Σ e^(−β(nε − ΩP)) (each at most 1: ε ≥ |k|); and every pattern's energy, built again
// only when μ or the catalog changes. Its vectors are sized once, for the largest catalog (reserve): build
// allocates nothing after.
struct Tables {
  const Catalog *cat = nullptr;
  int species = 1, kmax = 0; // k2 ≤ 2 kmax
  double mu = 0, beta = 0, omega = 0, af = 0;
  double offR = 0;           // the R sector's ground state's energy over the NS vacuum's
  double zeroW[3] = {1, 0, 0}; // the R sector's zero modes' weights, z = 0, 1, 2 filled, times its ground state's e^(−β offR)
  double zeroE = 0;          // a zero mode's energy, |μ| (by branch √(μ² + a_f²), at momenta ±a_f)
  double zeroRho = 1;        // (by branch: e^(−2β|Ω|a_f), the zero mode against Ω over the one along it)
  std::vector<double> eps;   // ε at k2 (index k2; by branch at q)
  std::vector<double> w;     // the weight at k2 of n filled, w[k2·5 + n]
  std::vector<double> rho, lead, e1; // at k2: e^(−2β|Ω|k), e^(−β(ε − |Ω|k)), e^(−βε)
  std::vector<double> energy; // each pattern's
  std::vector<double> nodeE, nodeW; // each node's Σ n ε and Π of its weights (energies: as energy)
  std::vector<uint8_t> merged; // each group's: its patterns' energies within merge of each other's (build's)
  void reserve();
  void build(const Catalog &c, double mu, double beta, double omega, const Casimir &cs, double merge = 0, double af = 0);
  // a mode's |P|: |k| = k2/2, by branch |j| ± a_f
  double momentumOf(int q) const { return cat && cat->branches ? 0.5 * (q >> 1) + (q & 1 ? -af : af) : 0.5 * q; }
};
// The n-filled states of each |k| at a second pickup θ round the ring: Σ e^(−β(nε − ΩP)) e^(iPθ) over
// Σ e^(−β(nε − ΩP)), into xr and xi at k2·5 + n (5 (2 kmax + 1) of each; by branch at q·5 + n), and the zero modes'
// (by branch, at ±a_f) at z = 1, 2 (xr[z], xi[z]).
constexpr int CROSS_MAX = 5 * (4 * (static_cast<int>(LEVEL_ISING) + 1) + 2);
void crossTables(const Tables &T, double theta, double *xr, double *xi);
double patternEnergy(const Catalog &c, const Tables &T, const Pattern &p); // (from ε: Tables::energy holds it)
inline double patternWeight(const Catalog &, const Tables &T, const Pattern &p) { return T.nodeW[p.node] * (p.ramond ? T.zeroW[p.zero] : 1); }
// The nodes' cross-spectra at a second pickup (crossTables'), into re and im (one each a node): a pattern's is its
// node's, times (by branch, where the zero modes have momenta) its zero modes' at xr[z], xi[z]
void nodeCross(const Catalog &c, const double *xr, const double *xi, double *re, double *im);
double patternCount(const Catalog &c, const Pattern &p);
// its cross-spectrum (re, im) over its weight, from crossTables'
void patternCross(const Catalog &c, const double *xr, const double *xi, const Pattern &p, double &re, double &im);
// (re, im) times a pattern's zero modes' cross-spectrum: by branch, where they have momenta ±a_f
inline void zeroCross(const Catalog &c, const double *xr, const double *xi, const Pattern &p, double &re, double &im) {
  if (!c.branches || !p.ramond || !p.zero) return;
  const double x = xr[p.zero], y = xi[p.zero], r2 = re * x - im * y;
  im = re * y + im * x; re = r2;
}

} // namespace forte::cft::massive
