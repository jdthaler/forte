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
// The Dirac fermion takes NS states with an even number of fermions and R states with an odd number, both
// Majoranas' counted together: the circle at R = √2 with its winding operator cos(R X̃) (Δ = R²/2 = 1, spin 0) as
// the mass, whose vacuum is unique (the momentum operator cos(2X/R), also Δ = 1, would leave two, as Ising's
// ordered phase does). Its lightest state is then a fermion at rest in the R sector, as the disordered Ising
// model's, two of them (the particle and its antiparticle). The sign of the Dirac mass is no physics (a chiral
// rotation turns it over): it takes |μ|.
//
// Each sector's ground state has its own Casimir energy, which with a mass is no longer −c/12 (per Majorana,
// in 2π/L, the bulk's energy, the same in both, left out):
//   E_R(μ) = 2∫_|μ|^∞ √(q² − μ²) dq/(e^(2πq) − 1),  E_NS(μ) = −2∫_|μ|^∞ √(q² − μ²) dq/(e^(2πq) + 1),
// 1/12 and −1/24 at μ = 0 (c/12 above −c/24: σ's Δ = 1/8 over the vacuum), both going as e^(−2π|μ|) to 0 as the
// ring grows. Every energy here is measured from the NS vacuum's. The effective central charge the ring's ground
// state gives, c_eff = −12 E_NS (per Majorana; ×2 for Dirac), falls from the critical point's c to 0 along the
// flow.
#pragma once

#include <cstdint>
#include <vector>

#include "2dcft-model.h"

// The model is the 2D CFT model's (jdthaler/2dcft, namespace cft::model), which PhuzzBox's Conformal Ring
// plays too; the engine names it as its own, as it did when the model lived here.
namespace forte::cft { using namespace ::cft::model; }

namespace forte::cft::massive {

// Which free fermion: none (the theory is no free-fermion point, or the mass is 0), the Ising model, the Dirac fermion.
enum Kind : int { NONE = 0, ISING = 1, DIRAC = 2 };
// The free-fermion point theory t is at radius R, if any: Ising (the minimal model A, m = 3), or the circle within
// DIRAC_NEAR of R = √2. The orbifold at √2, two Ising models, takes no mass here.
constexpr double DIRAC_NEAR = 1e-6;
Kind kindOf(Theory t, double R);
// Per Majorana: the NS and R sectors' ground-state energies (above), in 2π/L.
struct Casimir { double ns, r; };
Casimir casimir(double mu);
// The lightest state's energy over the vacuum: disordered Ising min(D + μ, 2ε_½), ordered Ising min(D, 2ε_½),
// Dirac min(2D + |μ|, 2ε_½), D = E_R − E_NS.
double gap(Kind k, double mu, const Casimir *c = nullptr); // (c: casimir(mu), if it is at hand)
// The effective central charge on the ring, −12 E_NS per Majorana.
double cEff(Kind k, double mu);

// The ring in equilibrium, as 2dcft-model.h's Ensemble: Z = Σ e^(−β(E − ΩP)) from the NS vacuum, mean ⟨E⟩,
// slope −∂⟨E⟩/∂β at fixed Ω, h and hb the means of (E ± P)/2. Exact: each sector's modes multiplied in one at a
// time, keeping their states with an even and with an odd number of fermions apart (no cancellation), every mode
// with e^(−β(ε_k − Ωk)) ≥ e^(−40) (the rest under 1e-17 of the whole).
Ensemble ensemble(Kind k, double mu, double beta, double omega = 0, const Casimir *c = nullptr);
// The β whose ⟨E⟩ is mean, by Newton's method in ln β (as solveBeta), from guess (0: from the critical point's
// Cardy formula; from: the ensemble there, if it is at hand), within tol of ln mean.
double solveBeta(Kind k, double mu, double mean, double omega = 0, double guess = 0, int iterations = 60, Ensemble *at = nullptr, double tol = 1e-12,
                 const Casimir *c = nullptr, const Ensemble *from = nullptr);

// ---- What a massive ring plays ----
//
// Its states as patterns: which modes are filled, by |k| (a pattern's states differ only in the signs of their
// momenta, so they have one energy): occupancy n of each |k| > 0 (Ising 1 or 2, the two signs; Dirac 1 to 4, two
// Majoranas each way) and of the zero mode (R; Ising 0 or 1, Dirac 0, 1 or 2), at most LEVEL_MAX of level, the
// pattern's energy at μ = 0 (Σ n|k|, over the NS vacuum; its Δ there less the R sector's 1/8 or ¼). Each pattern's
// energy at μ is the sector's offset (R: D, or 2D for Dirac) + z|μ| + Σ n ε_k, its states' momenta come from the
// signs. Patterns of one sector and level make a group, which at μ = 0 is the critical theory's line at that Δ.
struct Occ { uint16_t k2; uint8_t n; uint16_t at; }; // |k| = k2/2, n of its modes filled; at = 5 k2 + n, its place in Tables::w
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
struct Group { uint8_t ramond; double level; uint32_t first, count; }; // its patterns, consecutive in Catalog::patterns
struct Catalog {
  std::vector<Occ> occ;
  std::vector<Node> nodes;
  std::vector<Pattern> patterns;
  std::vector<Group> groups;
  int species = 1;
  double levelMax = 0;
};
// Ising's disordered phase (R odd), its ordered phase (R even) and the Dirac fermion (R odd), up to these levels
// (some 4300, 4300 and 4800 patterns). Built once, the first time (not the audio thread: the engine builds them).
constexpr double LEVEL_ISING = 24, LEVEL_DIRAC = 20;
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
  double mu = 0, beta = 0, omega = 0;
  double offR = 0;           // the R sector's ground state's energy over the NS vacuum's
  double zeroW[3] = {1, 0, 0}; // the R sector's zero modes' weights, z = 0, 1, 2 filled, times its ground state's e^(−β offR)
  std::vector<double> eps;   // ε at k2 (index k2)
  std::vector<double> w;     // the weight at k2 of n filled, w[k2·5 + n]
  std::vector<double> rho, lead, e1; // at k2: e^(−2β|Ω|k), e^(−β(ε − |Ω|k)), e^(−βε)
  std::vector<double> energy; // each pattern's
  std::vector<double> nodeE, nodeW; // each node's Σ n ε and Π of its weights (energies: as energy)
  std::vector<uint8_t> merged; // each group's: its patterns' energies within merge of each other's (build's)
  void reserve();
  void build(const Catalog &c, double mu, double beta, double omega, const Casimir &cs, double merge = 0);
};
// The n-filled states of each |k| at a second pickup θ round the ring: Σ e^(−β(nε − ΩP)) e^(iPθ) over
// Σ e^(−β(nε − ΩP)), into xr and xi at k2·5 + n (5 (2 kmax + 1) of each).
constexpr int CROSS_MAX = 5 * (2 * (static_cast<int>(LEVEL_ISING) + 1) + 1);
void crossTables(const Tables &T, double theta, double *xr, double *xi);
double patternEnergy(const Catalog &c, const Tables &T, const Pattern &p); // (from ε: Tables::energy holds it)
inline double patternWeight(const Catalog &, const Tables &T, const Pattern &p) { return T.nodeW[p.node] * (p.ramond ? T.zeroW[p.zero] : 1); }
// The nodes' cross-spectra at a second pickup (crossTables'), into re and im (one each a node): a pattern's is its
// node's (the zero modes have no momentum)
void nodeCross(const Catalog &c, const double *xr, const double *xi, double *re, double *im);
double patternCount(const Catalog &c, const Pattern &p);
// its cross-spectrum (re, im) over its weight, from crossTables'
void patternCross(const Catalog &c, const double *xr, const double *xi, const Pattern &p, double &re, double &im);

} // namespace forte::cft::massive
