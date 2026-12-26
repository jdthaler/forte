// 2dcft-engine.h — the real-time part, on the engine contract (forte/engine.h). Each key is a ring of
// one c = 1 theory (2dcft-model.h), sized so that its lightest state is the key's note. A strike leaves
// energy in it, which it shares out as heat; what is heard is its thermal spectrum, every line at a
// state's energy, as loud as the energy that state holds, with random phases: the strongest lines
// as oscillators, turned exactly once a sample, their amplitudes and frequencies moved once a chunk.
#pragma once

#include <array>
#include <complex>
#include <cstdint>
#include <vector>

#include "forte/engine.h"
#include "forte/expression.h"
#include "forte/press.h"
#include "2dcft-canon.h"
#include "2dcft-fusion.h"
#include "2dcft-gauge.h"
#include "2dcft-generic.h"
#include "2dcft-keys.h"
#include "2dcft-lambda.h"
#include "2dcft-mirror.h"
#include "2dcft-massive.h"
#include "2dcft-model.h"
#include "2dcft-params.h"
#include "2dcft-strip.h"
#include "2dcft-tree.h"

namespace forte::cft {

constexpr int MAX_LINES = 96;       // lines a ring sounds at once, at High (Medium 48, Low 24)
constexpr int MAX_FAMILIES = 2048;  // moving families a ring keeps (fewer: its cut comes down)
constexpr double D_MAX = 64;        // the highest Δ a ring ever plays
constexpr double EDGE = 8;          // a probe's lines go out over this much of Δ under it (probeRingLines)
constexpr double LINE_FLOOR = 1e-8; // a line's power under which it is not played, over the ring's (−80 dB)
// The generic theory of any central charge c (2dcft-generic.h), one past the model's catalog: no states of its own to
// list, so only an operator's ring is ever of it (T + T̄'s), and nothing of the model's is asked of it.
constexpr Theory GENERIC = static_cast<Theory>(THEORIES);
// Λ, the vacuum's next operator after T (2dcft-lambda.h), one past the model's probes: the instrument's own, so the
// model is asked of it only what it is of T + T̄ (whose lines sit where Λ's do, on whole multiples of the note: modelProbe),
// and its lines are its own. Warm only on the generic theory; cold, every theory's vacuum (or the circle's ground state
// under a flux).
constexpr Probe LAMBDA = static_cast<Probe>(PROBES);
inline Probe modelProbe(Probe p) { return p == LAMBDA ? ENERGY : p; }
inline bool ringHot(Probe p, Theory t, const Operator &q, double R) { return p == LAMBDA ? t == GENERIC : warmOf(p, t, q, R); }

// The fixed lines of every theory, built once (the first engine builds them, never the audio thread).
struct Catalog {
  std::vector<Family> fixed[THEORIES];
  std::vector<Spin> spins[THEORIES]; // each fixed line's states by spin (Family::so, sn)
  int most = 0; // the most lines any theory has
  Catalog();
};
const Catalog &catalog();
// The highest Δ a theory's fixed lines go to: 64, or 800 gaps on the isolated theories (where
// they crowd in: their lines are k/72, k/288 and k/1800 apart).
double fixedMax(Theory t);

constexpr int QUENCH_MAX = 4096; // a quenched ring's kinds of state, at most (its cut keeps them under 1500)

// A massive ring's patterns (2dcft-massive.h): the most any of the three catalogs has, with their groups.
int massiveMost();
// What a scratch for Ring::lines needs: a power and an index for every line a ring can have, a quenched ring's
// states, and a massive ring's lines' energies and keys.
struct Scratch {
  std::vector<double> power, energy, weight, nodeRe, nodeIm; // (weight: a massive ring's patterns'; nodeRe, nodeIm: its nodes' cross-spectra)
  std::vector<int> index, from; // (from: a massive line's pattern, or −1 − its group)
  std::vector<uint32_t> key;
  std::vector<QuenchLine> q;
  std::vector<strip::Line> sl; // (a strip's states)
  Scratch()
      : power(std::max({catalog().most + MAX_FAMILIES, QUENCH_MAX, massiveMost(), strip::STRIP_LINES})), energy(power.size()), weight(power.size()), nodeRe(power.size()), nodeIm(power.size()), index(power.size()), from(power.size()), key(power.size()),
        q(QUENCH_MAX), sl(strip::STRIP_LINES) {}
};

// One key's ring: its theory, radius and lines, and its temperature; or, quenched, released from a
// boundary state (2dcft-model.h, Quench), with β = 2τ₀ in place of the temperature's, found from its
// energy the same way; or cut open, a strip between two ends (2dcft-strip.h), heated as a ring is.
//
// Or any of the three heard in its S-dual channel (Channel). The torus's partition function is modular invariant,
// Z(τ) = Z(−1/τ): the ring at β, a circle of circumference L through a Euclidean time β, is the same torus as the ring
// at β′ = 4π²/β with the two directions swapped (β in units of the energy per unit Δ, 2πv/L: the torus's sides L and
// βL/2π). Turning, its two chiral halves at β_L = β(1 − Ω) and β_R = β(1 + Ω) go to 4π²/β_L and 4π²/β_R: the ring at
// β′ = 4π²/(β(1 − Ω²)) turning the other way, Ω′ = −Ω. So a hard strike, a hot ring, is heard as the cold one with
// the same Z, and a cold ring as a hot one; the two meet at the self-dual β = 2π. A quench's amplitude is a cylinder
// between two copies of its boundary state, whose other channel is the strip between them: a quench of B at β is the
// strip (B, B) at β̃ = 2π²/β (Cardy's condition, 2dcft-strip.h), and a strip (a, a) the quench of a. Each is sized as
// the direct one is, its lightest line on the key's note. Not under a flux (its dual has a twist in time, a chemical
// potential: weights of both signs, nothing a ring can hold), a mass (no longer conformal), or on a strip with two
// different ends (its closed channel's weights, ⟨a|j⟩⟨j|b⟩, can be negative): those play directly.
//
// A heated circle can also be gauged part of the way to its orbifold (Gauge, 2dcft-gauge.h): the mixture
// (1 − g) Z_circle + g Z_orb at one temperature, its states the circle's (the reflection's odd ones weighing 1 − g)
// and the twisted sectors' (g), its gap the circle's on the note. It holds no flux and no mass (a flux is not even
// under the reflection, and the massive orbifold is not built), and is modular invariant, so it has its dual channel.
class Ring {
 public:
  Ring() { moving.resize(MAX_FAMILIES); tables.reserve(); }
  // (a quenched ring's boundary state: b, kept to what the theory reads of it, so that two of one state compare equal;
  // a strip's ends: e, kept so too, where the theory has strips)
  void start(Theory t, bool quenched = false, const Boundary &b = {}, bool open = false, const strip::Ends &e = {});
  // A ringing ring's boundary conditions moved, its kind kept (a quench's boundary state, a strip's ends): the brane's places
  // as they glide (CftEngine::follow). Its energy and temperature stay; its strip's spectrum is made again.
  void place(const Boundary &b, const strip::Ends &e);
  // The ring at radius R (circle and orbifold only), turning at omega, its lightest line at f (Hz),
  // holding eps quanta of its lightest state's energy: its temperature, solved in `iterations`
  // Newton steps from the last (a fresh ring solves it in full), and its lines past fmax left out; under a flux
  // through it (flux quanta, the circle's: 2dcft-model.h fluxOf), its twisted sector's. With a mass mu = mL/2π
  // (≠ 0) on a free-fermion point (the Ising model, the circle at R = √2: 2dcft-massive.h), heated, it is that
  // free fermion off criticality.
  // dual: in its S-dual channel, where it has one (above). g: a heated circle's Gauge, 0 to 1 (above).
  void update(double R, double omega, double f, double eps, double fmax, int iterations, double flux = 0, double mu = 0, bool dual = false, double g = 0);
  // Its strongest lines, up to K, each with power over LINE_FLOOR of the ring's: their keys
  // (Family::key), frequencies (Hz) and amplitudes (Σ a²/2 = eps, for all the ring's lines), in key
  // order; and as heard by a second pickup theta (radians) round the ring from the first, each line's phase
  // there over the first's, ψ (cos and sin): its states of spin s are s·theta ahead, so the two
  // pickups' cross-spectrum is Σ_s P_s e^(isθ), whose real part cos ψ keeps (the sign of ψ that of
  // the imaginary part, or the line's own when that is none). A heated ring's states ring each at a
  // phase of its own, so the two pickups hear every line alike, only turned. Returns how many.
  // (An operator's ring, probeRingLines, gives each pickup a weight of its own: the right's in cpsi
  // and spsi, the left's in lre and lim, each a line's complex weight there over its own.)
  struct Out { uint32_t *key; double *freq, *amp, *cpsi, *spsi, *lre = nullptr, *lim = nullptr; };
  int lines(int K, double theta, Scratch &s, const Out &o) const;

  Theory theory = CIRCLE;
  bool quench = false;
  Boundary bound;
  bool open = false;  // a strip, between ends (2dcft-strip.h)
  strip::Ends ends;
  double R = 1, omega = 0, f = 0, fmax = 0, eps = 0;
  double flux = 0; // through it, in flux quanta (Φ/Φ₀; the circle only)
  massive::Kind kind = massive::NONE; // the free fermion it is, when it has a mass (heated: 2dcft-massive.h)
  double mass = 0;  // and its μ = mL/2π (0 when it is none)
  double gauge = 0; // how far its reflection is gauged, 0 (the circle) to 1 (the orbifold): a heated circle's only, else 0
  double gap = 1, beta = 0, Z = 1, mean = 0; // (what it plays: crossed, the dual channel's)
  bool crossed = false; // playing its S-dual channel (update's dual, where it has one)
  double direct = 0;    // the β its energy gives in the direct channel (β itself, uncrossed)
  double ground = 0; // Z's from it: Ensemble::ground (a fast-turning ring's under a flux, ≤ 0; else 0)
  // A ring turning near v under a flux holds at least its lowest state of Δ − Ωs, whose Δ can be more than
  // eps quanta: then it is in that state (β at its most), its lines from its own ⟨Δ⟩, at the strike's
  // power (over = mean/⟨Δ⟩ < 1); crossed, its dual channel's lines at the strike's power, mean/⟨Δ⟩ at β; else 1.
  double over = 1;
  // what it plays: a boundary state's lines (quenched, or a strip (a, a) crossed), a strip's (open, or a quench crossed)
  bool playsQuench() const { return quench != crossed && (quench || open); }
  bool playsStrip() const { return open != crossed && (quench || open); }
  double kT() const { return beta > 0 ? 1 / (beta * gap) : 0; } // the temperature, in quanta of the gap

 private:
  void enumerate(double cut);
  double cutNow() const; // the highest Δ worth playing now
  int quenchedLines(int K, Scratch &s, const Out &o, const Boundary &b) const;
  int stripLines(int K, Scratch &s, const Out &o) const;
  void playStrip(double bt), playQuench(double bq); // (crossed)
  strip::Spectrum spec; // a strip's, at specAt (its radius): its own, or a quench's crossed, (B, B)
  double specAt = -1;
  double lightest = 0, lightestAt = -1; // a strip's crossed, the quench of its end: that state's lightest line's Δ, at that radius
  strip::Ends specEnds;
  bool dualable = false; // whether its kind has a dual channel at all (a strip of two different ends has none)
  double low = 0;        // crossed, the Δ its lines are listed up to at least (cutNow)
  Boundary closed;       // a strip (a, a)'s crossed: the quench of a
  int massiveLines(int K, double theta, Scratch &s, const Out &o) const;
  massive::Tables tables; // a massive ring's, at its μ, β and rim speed
  std::vector<Family> moving;
  // the ensemble at the last chunk's β, and what it was taken at: the next chunk's solve starts from it when only
  // the energy has moved (Ring::update)
  Ensemble solved{};
  double solvedR = -1, solvedOmega = 0, solvedA = 0;
  double solvedMu = NAN, solvedAf = 0; // (a massive ring's: the μ and the fermions' flux its last ensemble was at)
  double solvedG = 0; // (and the Gauge it was at)
  massive::Casimir cas{}, cas0{}; // and its ground states' energies, at casMu under casAf and with no flux
  double casMu = NAN, casAf = NAN;
  int nMoving = 0, nFixed = 0;
  double encR = -1, encCut = -1, encA = -1, encG = -1;
  double a = 0; // fluxOf(flux) on the circle, else 0
};

// ---- Probe rings ----
//
// A ring struck by an operator (2dcft-model.h, Probe): its lines are the operator's spectral function
// at the ring's temperature, as many as PROBE_LINES of the strongest, shared by every key on one
// theory, radius, temperature, rotation and pickups (PROBE_CACHE of them kept, the oldest replaced).
//
// What a pickup reads of such a ring (2dcft-params.js readL, readR): the operator that struck it, O, or one of
// its first descendants, the same correlator differentiated where it is read: ∂ₜO, ∂_θO, ∂O = (∂ₜ + ∂_θ)/2 (the
// change in h, the left movers'), ∂̄O = (∂ₜ − ∂_θ)/2 (in h̄, the right movers'), each in units of the note's Δ.
enum Read : int { READ_O = 0, READ_DT, READ_DTH, READ_D, READ_DB };
// and with T + T̄ at the strike an operator of its own (earL, earR): T + T̄ itself, T − T̄, T, T̄; on the circle the
// boson's ∂X∂̄X (the modulus), ∂X and ∂̄X; on the Ising model ε.
enum EarOp : int { EAR_SAME = 0, EAR_TMT, EAR_T, EAR_TB, EAR_MOD, EAR_J, EAR_JB, EAR_EPS };
// Those a ring of theory t struck by p has: an operator of its own only with T + T̄ at the strike, the boson's only on
// the circle and ε only on the Ising model; else EAR_SAME. (Which of them the settings offer is the tree's: Tree::ear.)
int earOpOf(int op, Probe p, Theory t);
// A pickup: where it sits round the ring from the strike (radians, φ: the right's θ_R one way, the left's −θ_L the
// other), what it reads and its operator, and whether it hears it with the sign changed (a mirrored pickup's: below).
struct Ear {
  double phi = 0;
  int read = READ_O, op = EAR_SAME;
  bool flip = false;
  bool operator==(const Ear &e) const { return phi == e.phi && read == e.read && op == e.op && flip == e.flip; }
  bool operator!=(const Ear &e) const { return !(*this == e); }
};
// Pickups (2dcft-params.js pickupsOf): Independent, each pickup by its own controls; Duplicate, the right does what
// the left does (its angle, the other way round, its read and its operator); Mirrored, the right is the left's mirror
// image across the strike. A mirror (parity, θ → −θ) exchanges the left movers and the right movers: ∂O ↔ ∂̄O, T ↔ T̄,
// ∂X ↔ ∂̄X, while ∂_θ and T − T̄ change sign. (Where the strike and the ring are their own mirror images, the two
// mirrored pickups hear the same: a test checks it.)
inline int mirrorRead(int r) { return r == READ_D ? READ_DB : r == READ_DB ? READ_D : r; }
inline int mirrorOp(int o) { return o == EAR_T ? EAR_TB : o == EAR_TB ? EAR_T : o == EAR_J ? EAR_JB : o == EAR_JB ? EAR_J : o; }
inline bool mirrorFlips(int read, int op) { return (read == READ_DTH) != (op == EAR_TMT); }
constexpr int PROBE_LINES = 512;
constexpr int PROBE_CACHE = 32;
constexpr int PROBE_EVERY = 4; // chunks: a ring whose radius moves has its spectrum's weights computed again this often (its lines' frequencies every chunk)
constexpr int PROBE_EVERY_V = 16; // (and a vertex operator's, summed from its starts, costlier: a hot Primary, or under a flux cos(X/R) or a Primary)
constexpr int PROBE_EVERY_W = 32; // (and the orbifold's warm lightest operator, twist field and cosines, costlier still: 2dcft-warm.h)
constexpr int PROBE_EVERY_T = 64; // (and its warm excited twist field τ, the costliest: TAU_KT)
constexpr double F_LOW = 20; // Hz: a probe's lines under this are not played (a hot ring's can come near 0)
constexpr double LEVEL_MAX = 100; // the pickups are levelled by at most this, 40 dB (probeRingLines)
struct ProbeSpectrum {
  Probe probe = HEAT;
  Operator primary;  // PRIMARY's operator
  Theory theory = CIRCLE;
  double R = -1, beta = 0, omega = 0;
  double theta = 0;  // the angle its lines' xa and xe were made at (a pickup's, to save making them again there)
  double tau = 0;    // a hot vertex operator's pulse (periods of its note), which picks the lines kept; else 0
  double D = D_MAX;  // how far its lines were made (a warm ring's past the circle: as far as its pulse reaches, reachedD)
  double flux = 0;   // fluxOf of the flux through the ring (the circle's), else 0
  double c = 0;      // the generic theory's central charge (GENERIC), else 0
  Ear ears[2];       // the pickups, left and right
  uint64_t used = 0;
  int n = 0;
  std::vector<ProbeLine> lines;
  // each pickup's weight on each line, over the line's own at the strike, pa + pe (pickupWeights), and what it would
  // hear there reading T + T̄'s own descendant, by which it is levelled (probeRingLines)
  std::vector<std::complex<double>> g[2], ref[2];
  ProbeSpectrum() : lines(PROBE_LINES) { for (int e = 0; e < 2; e++) { g[e].resize(PROBE_LINES); ref[e].resize(PROBE_LINES); } }
};
// What pickupWeights works in, allocated once: a spectrum's lines made again at another angle, and their weights there
// (and for a pair O + Ō, 2dcft-keys.h, its mirror image's lines and the two's together: at most `max` of each)
constexpr int CROSS_LINES = 1024; // the warm orbifold's ⟨O Ō⟩ (warm::cosineSectors: 511 of the trace with g, 64 of the twisted sectors)
struct PairWork {
  std::vector<ProbeLine> mirror, sum;
  explicit PairWork(int max = PROBE_LINES) : mirror(max), sum(2 * max + CROSS_LINES) {}
};
struct EarWork {
  std::vector<ProbeLine> lines;
  std::vector<std::complex<double>> x, xp, xm;
  PairWork pair;
  EarWork() : lines(PROBE_LINES), x(PROBE_LINES), xp(PROBE_LINES), xm(PROBE_LINES) {}
};
// S's pickups' weights (S.g, S.ref) on its lines, from S.ears (note: the Δ on the note, which a descendant's
// weight is in units of). A line's weight at φ is X(φ) = xa + xe there, Σ_s P_s e^(isφ) over its states' spins s
// (X(−φ) its conjugate, the weights being real; X(0) = pa + pe), made again at each angle needed: ∂ₜ takes it by
// i w, ∂_θ is dX/dφ. With T + T̄ at the strike each line at level k is T's (spin +k) and T̄'s (−k): X = c_T e^(ikφ) +
// c_T̄ e^(−ikφ), ∂_θ taking the two apart, and an operator of its own hears each half by what it shares with T or
// T̄ (2dcft-engine.cpp pickupWeights).
void pickupWeights(ProbeSpectrum &S, double note, ProbeWork &work, EarWork &ew);
// S's probe's lines (2dcft-model.h probeLines) at the angle theta, up to S.D, into out (PROBE_LINES): the model's, or on
// the generic theory T + T̄'s at its c (2dcft-generic.h energyLines), or a pair of primaries' (pairLines)
int spectrumLines(const ProbeSpectrum &S, double theta, ProbeLine *out, ProbeWork &work, PairWork &pw, double reach);
// The lines of a pair's sum (O + Ō)/√2 (2dcft-keys.h Operator), as probeLines gives one primary's, each O's own: O's and
// its mirror image's, half each, and the warm orbifold's ⟨O Ō⟩ (crossSectors); `max` of them at most (pw's). (No flux: a
// pair is the Primaries keyboard's, whose ring has none.)
int pairLines(Theory t, double R, double beta, double omega, double theta, double D, ProbeLine *out, int max, ProbeWork &work, PairWork &pw,
              double *dc, const Operator &q, double reach);
// what a pulse tau periods of the note long reaches of a line at w, e^(−reach·w²) (probeLines' reach)
double reachOf(double tau, double note);
// How far a warm ring's lines past the circle are made (the orbifold's and the Ising model's operators, but the modulus):
// as far as its pulse reaches (reach, reachOf), its lines past w with reach·(w² − w₀²) > REACHED weaker than its note's
// by e^(−60) (w₀ the note, or on a key under 4 F_LOW the lowest a heard line can be); their cost goes with it
// (2dcft-warm.h). D_MAX with no pulse.
constexpr double REACHED = 60;
double reachedD(double reach, double note, double fKey);
// The Δ whose quanta Ring temperature counts for a probe: its note's (probeNote), but for a Primary strike the theory's
// lightest state's (the gap, the default primary's note), whichever primary strikes: so that every primary strikes the
// same ring, as hot as the one before it. (In quanta of its own note a heavier primary's ring would be hotter, and a
// pickup away from the strike, which a hot ring screens from it by e^(−4πh̄Tx), would fall silent: README §8.)
double kTUnit(Probe p, Theory t, double R, const Operator &q = {});
// The β of a probe's ring kT quanta of kTUnit warm (0: cold), turning at omega: kT is its hotter
// movers', kT/(1 − |Ω|) the ring's own, so that a ring turning ever nearer v stays as warm on the side
// that turns with it and its other side freezes (held at its own kT, it would hold unbounded energy).
// The orbifold's excited twist field τ's ring is held at TAU_KT quanta of its own note at most (13.5 of σ's): past this
// its spectrum (a block for each state of the lattice the heat fills, 2dcft-warm.h) costs more than one chunk can spare
// (10 ms at 1.5). A Ring temperature of 4 quanta of the gap is under half of it; only the Primaries keyboard's, in quanta
// of Δ = 1, reaches it.
constexpr double TAU_KT = 1.5;
double probeBeta(Probe p, Theory t, double R, double kT, double omega = 0, const Operator &q = {});
// A line's w on a ring at radius R under a flux a (fluxOf), of a spectrum computed at S.R and S.flux (the lightest
// operator's lines move with R: jΔ + N, Δ the gap, and a vertex operator's with R and the flux; the others' do not).
double probeW(const ProbeSpectrum &S, const ProbeLine &l, double R, double a = 0);
// A probe ring's lines as heard: the spectrum's lines at radius R (Δ = note on f0, Hz), each as loud as the energy
// it carries (w·(pa + pe)), reached by a pulse of width tau (e^(−(2πfτ)²) in power), the strike's eps
// quanta shared among them; then cooled, age e-folds of the note's line since: a line at f holds
// e^(−max(f/f0, ½)·age) of its share (every line losing its energy at a rate in proportion to its
// frequency, a constant Q, as a cold ring's lines do). Lines past fmax or under F_LOW are not heard;
// the K strongest are kept, given the power of those left out. As Ring::lines: in key order, with
// each pickup's weight on each line (S.g: the right's in o.cpsi and o.spsi, the left's in o.lre and o.lim), the two
// levelled together so that the louder, reading the struck operator's own descendant where it sits (S.ref), would be as
// loud as a pickup at the strike reading O (by at most LEVEL_MAX; none, when neither hears any of it): the other keeps
// its share. The power of all of them in *total, when given.
int probeRingLines(const ProbeSpectrum &S, double R, double note, double f0, double fmax, double eps, double age, double tau, int K,
                   Scratch &s, const Ring::Out &o, double *total = nullptr, double a = 0);

// Messages to the page: every ring that rings, about thirty times a second (FRAME_T), eleven numbers
// each (its key, its energy in quanta, its temperature in quanta (a quenched ring's 1/β, β = 2τ₀; an operator's: the e-folds its
// note has cooled since the strike, its age), its radius, the frequency of its note, its theory and
// probe, theory + 256 × probe, its rim speed, a quenched ring's boundary state, boundaryCode, and a primary's operator,
// primaryCode, and the flux through it, in flux quanta, and a strip's end b, strip::endCode, or 0: a ring (its end a in the boundary's
// place)), FRAME_RINGS to a message; a message's key is how many more rings the
// frame's later messages hold (0: this one ends it). One empty frame says the last has gone.
// And in the dialogue modes, what is said: kSaid, at a strike and at its answer (SAID_VALUES numbers: which, Said; then the
// primary the ring holds, the one struck and the one it answers with, each its key (−1: past the keyboard), its probe and
// its primaryCode; and the answer's odds), and when the ring is emptied (kEmptied: every one of them the identity).
// In Mode: Canon, the phrase and its answer, a note at a time: kNote, ROLL_VALUES numbers: which, Roll; the note's number (its
// answer's the same); then, a strike's (yours, or the answer's when it is known), how long until it sounds, its length (−1:
// not yet known), its frequency, and how that climbs (canon::Image climb, until); a release's, its length.
// And in Mode: Mirror, a strike's torus: kTurned, TURNED_VALUES numbers: which answer (mirror::Turn), the ring's y = β/2π, its
// frequency and its answer's (as heard: brought within reach by octaves), the answer's twist (radians), and how long until it sounds.
enum MessageType : uint16_t { kFrame = 0, kSaid = 1, kNote = 2, kTurned = 3 };
constexpr int TURNED_VALUES = 6;
enum Roll : int { kYours = 0, kYoursEnds = 1, kAnswer = 2, kAnswerEnds = 3, kCleared = 4 };
constexpr int ROLL_VALUES = 7;
enum Said : int { kAsked = 0, kAnswered = 1, kEmptied = 2 };
constexpr int SAID_VALUES = 11;
constexpr int FRAME_RINGS = 2;
constexpr int FRAME_VALUES = 12;
// A quench's boundary state as a ring of theory t keeps it: only what the theory reads of it (the brane on the
// lines, its place on the orbifold, a minimal model's Kac label in one form), the identity's when not quenched.
Boundary keptBoundary(Theory t, bool quench, const Boundary &b);
// PRIMARY's operator as a ring of theory t keeps it: m and n on the lines ((m, n) and (−m, −n) one on the orbifold),
// the sector there, the index elsewhere (held to the theory's list); the default when not that probe. (m and n held to
// ±charge: the controls' PRIMARY_CHARGE, a key's of the Primaries keyboard KEY_CHARGE)
Operator keptPrimary(Theory t, Probe p, const Operator &q, int charge = PRIMARY_CHARGE);
// and, but for its place (2dcft-keys.h placeCode), as one number a float holds exactly: m + 128 + 256(n + 128) + 65536 sectorCode
double primaryCode(const Operator &q);
// a boundary state as one number a float holds exactly: strip::endCode
double boundaryCode(const Boundary &b);
constexpr double FRAME_T = 1.0 / 30;
constexpr double ANSWER_TOP = 4000; // Hz: an answer that would sound higher comes down by octaves
constexpr double ANSWER_LOW = 27.5; // Hz: and one that would sound lower comes up by them (Mode: Mirror)

class CftEngine : public Engine {
 public:
  static constexpr int kMaxVoices = 32;
  explicit CftEngine(double fs);
  void setParams(const double *P) override;
  void noteOn(int key, double velocity) override;
  void noteOff(int key, double velocity) override;
  void setSustain(bool on) override;
  void allNotesOff() override;
  void bend(double value) override { wheel = value; }
  void noteBend(double ratio, int key) override { expr.setBend(ratio, key); }
  void slide(double value, int key) override { expr.setSlide(value, key); }
  void pressure(double value, int key) override { presses.set(value, key); }
  int voiceCount() const override;
  void process(float *L, float *R, int n) override;

  struct Voice {
    bool on = false, down = false, damped = false;
    bool struck = false; // a strike since the last chunk: its lines may jump at once
    int key = 0, K = MAX_LINES;
    uint64_t seed = 0, age = 0;
    Ring ring;
    double fKey = 0;     // its lightest line at rest (Hz), in the keyboard's tuning
    double bend = 1;     // the bend now (a ratio: the ring's size, over its own)
    double lnR = 0;      // ln of its radius now
    double fixedR = 0;   // the radius its family pins it at (a point of the c = 1 lines: the ℤ₄ parafermions' √3), or 0: the Radius's
    double eps = 0;      // its energy, in quanta of its lightest state
    double lift = 1;     // its damper's time over the control's (Lift)
    Probe probe = HEAT;  // what struck it
    Operator primary;    // and, a primary, which
    bool keyed = false;  // a key of the Primaries keyboard (Modes: Virasoro and Extended primaries, 2dcft-keys.h): its note Δ·f₁ on one ring
    bool silent = false; // and one whose key has gone past the theory's last primary (its radius moved): fading out
    // a step of the Arpeggio (Mode: Arpeggio): which of the theory's primaries struck it, 0 the lightest, or −1: a key's
    // own strike; how many octaves down it was brought (Octaves); the key's own note (Hz), which the lightest sounds; and
    // how long until its damper falls (Step length)
    int rung = -1, octave = 0;
    double fNote = 0, gate = 0;
    // the ring's answer, on no key: in Mode: Fusion its own primary's, down until its Answer length is up; in Mode: Canon
    // the image of a note played, `note` that note's number, its time running speed times as fast as the phrase's (and
    // climbing: canon::Image)
    bool reply = false;
    int note = 0;
    double speed = 1, climb = 0, until = 0, sounded = 0;
    // in Mode: Mirror, the ring turned: which way (−1: no such answer), its twist (radians: how far its right pickup is moved
    // round), and its energy in its own quanta over the strike's, share, whose loudness it has: eps the loudness, eps·share the
    // energy it is as warm as
    int turn = -1;
    // (by T, the primary's partner: its pitch over its strike's at that strike, ratio, which the radius moves)
    double twist = 0, share = 1, ratio = 1;
    bool closed() const { return keyed || rung >= 0; } // struck by a primary of its own: a closed conformal ring, no flux, mass or gauge
    double cooled = 0;   // a probe ring: e-folds its note's line has lost since the strike (2dcft-model.h)
    double tau = 0;      // and the pulse that struck it, in periods of its note (Probe time, followed as it rings)
    // and the energy its lines hold (quanta), as the last chunk played them, with any strike since: eps, which sets
    // them, counts each line as losing its energy at the note's rate, and the overtones lose theirs faster, so a ring
    // whose overtones have gone holds far less than eps. A strike or a press is weighed against this, and a ring
    // held = true has eps set by the next chunk so that its lines hold it.
    double holds = 0;
    bool held = false;
    double specR = -1;   // the radius its spectrum's weights were computed at
    double omega = 0;    // its rim speed now (in v): Rotation, or its note's own slide
    double specOm = 0;   // and the rim speed its spectrum's weights were computed at
    double flux = 0;     // the flux through it now (flux quanta): Flux, and its note's own slide
    double specA = 0;    // and fluxOf of the flux its spectrum's weights were computed at
    double mass = 0;     // its mass μ = mL/2π now: Mass, and its note's own slide (a free-fermion point's ring takes it: 2dcft-massive.h)
    Ear specEars[2];     // and the pickups (left, right) and the Ring temperature they were computed at
    double specKT = 0;
    double specTau = 0;  // (and the pulse)
    double gauge = 0;    // how far its reflection is gauged now: Gauge, gliding (a heated circle takes it: Ring)
    double charge = 0;   // the generic theory's central charge now (GENERIC: Central charge c, gliding), else 0
    double specC = 0;    // and the c its spectrum's weights were computed at
    double since = 0;    // s since its last strike: a quench's front spreads from it (Light cone: quenchCorrelation)
    double coneBeta = 0; // as wide as the τ₀ the strike left (β = 2τ₀, taken at its first chunk: the ring's own drifts as it cools)
    Press press;
    // its oscillators: slots, and the ones sounding in key order; after them in order, stale of the ring it was before
    // it was made over (CftEngine::follow), matched to no line, held while its new lines swell in, then fading out,
    // madeOver s ago (or −1: none)
    static constexpr int SLOTS = 2 * MAX_LINES;
    int count = 0, freeCount = 0, stale = 0;
    double madeOver = -1;
    int order[SLOTS], free[SLOTS];
    uint32_t okey[SLOTS];
    double zr[SLOTS], zi[SLOTS], amp[SLOTS], target[SLOTS], w[SLOTS];
    // each pickup's weight on it (the left's lr + i li, the right's rr + i ri), now and where it goes
    double lr[SLOTS], li[SLOTS], rr[SLOTS], ri[SLOTS], lrTo[SLOTS], liTo[SLOTS], rrTo[SLOTS], riTo[SLOTS];
    double gone[SLOTS];              // a fading one is freed under this amplitude
    double wAt[SLOTS], wc[SLOTS], ws[SLOTS];     // cos and sin of its turn a sample, at the w they were taken at
    bool fading[SLOTS];
    void clear();
  };
  // read by the tests (through the WebAssembly's hooks)
  std::vector<Voice> voices;
  // whether a key plays anything with the settings as they are: on the Primaries keyboard, one past the last doesn't
  bool plays(int key) const { return !keyed() || !named(key).silent; }

 private:
  void chunk(float *L, float *R, int n);
  void frame();
  // The ring a strike on key would make now, as the controls name it (each part as a ring keeps it, to compare): its
  // theory and the radius its family pins it at, the probe and its operator, a quench's boundary state, and whether it
  // is a strip, between which ends. (The Rational lock set first.)
  struct Named {
    Theory theory = CIRCLE;
    double fixedR = 0;
    Probe probe = HEAT;
    Operator primary;
    Boundary bound;
    bool open = false;
    strip::Ends ends;
    bool keyed = false;   // a primaries mode: the key's own primary (2dcft-keys.h); then each key names its own
    bool silent = false;  // and a key past the theory's last primary, which plays nothing
  };
  // (rung: a step of the Arpeggio's primary, below; −1, a key's own strike)
  Named named(int key, int rung = -1) const;
  // Mode: Primaries (2dcft-keys.h): whether it is on; the keys of theory t at radius R, made again only when they change;
  // and the pulse a ring struck by p takes, Probe time in periods of its note (on the Primaries keyboard, Probe time is
  // in periods of the Ring note: every key hears one pulse)
  // (Mode: Fusion has the same keyboard, and the ring answers: converse)
  Algebra algebra() const { return std::lround(P[p::mode]) == mode_::virasoro ? Algebra::virasoro : Algebra::extended; } // whose primaries they are
  bool keyed() const { return std::lround(P[p::mode]) == mode_::virasoro || std::lround(P[p::mode]) == mode_::extended || fuses(); }
  const KeyField *keyOf(Theory t, double R, int key) const;
  double pulseOf(Probe pr, Theory t, double R, const Operator &q) const;
  mutable KeyField keyMap[KEY_PRIMARIES + 1];
  mutable int keyCount = 0;
  mutable Algebra keyAlgebra = Algebra::extended;
  mutable Theory keyTheory = CIRCLE;
  mutable double keyR = -1;
  // Mode: Arpeggio. Every held key is a ring of its own, whose lightest primary sounds the key's note, and the steps strike
  // the theory's primaries into the held rings one after another, lightest first (2dcft-keys.h's list, without the
  // identity): every held key at the first primary, then every one at the second, and so on for as many as Primaries says,
  // so that with one it is a chord's own arpeggio, and one key climbs the theory's spectrum, each primary at its Δ over
  // the lightest's times the key's note. A step is a strike of its own (strike), let go of after its Step length.
  bool arpeggio() const { return std::lround(P[p::mode]) == mode_::arpeggio; }
  bool byPrimary() const { return keyed() || arpeggio(); } // (the mode picks the operator: one closed conformal ring, no strip, mass, gauge or flux)
  int rungs() const;             // how many primaries it climbs now
  struct Echo;
  struct Facing;
  Voice *strike(int key, double velocity, int rung = -1, const KeyField *said = nullptr, const Echo *echo = nullptr, const Facing *face = nullptr);
  void step();                   // the next step: a strike
  void arpeggiate(double dt);    // the steps' clock, once a chunk; and a change of the Mode under held keys
  bool holding() const;          // whether any key is held (or was, under the pedal)
  double heldVel[128] = {};      // each held key's strike, 0: not held
  bool heldDown[128] = {};       // and whether its key is down still (else the pedal holds it)
  int lastStep = -1, stepUp = 1; // the last step, 128 × its primary + its key, and which way Up and down is going
  double toStep = 0;             // s until the next
  bool stepping = false;         // the steps run
  int wasMode = -1;              // the Mode at the last chunk
  // Mode: Fusion (2dcft-fusion.h). The ring holds a primary, 𝟙 to begin with. A strike sounds its key's primary and, Answer
  // after later, the ring answers: with one of the primaries the two fuse into, picked by its odds, which it then holds. So
  // a phrase is answered in its own rhythm, each note by what it made of the one before. The answer rings for Answer
  // length, on a ring of the one size, brought down by whole octaves to be Within so many of the lightest primary, and
  // under ANSWER_TOP in any case. A new theory, or Panic, empties the ring to 𝟙.
  bool fuses() const { return std::lround(P[p::mode]) == mode_::fusion; }
  void converse(double dt);      // the answers' clocks, once a chunk
  void empty();                  // the ring back to 𝟙
  double ringRadius() const;     // the radius the controls name
  struct Ask { int key; KeyField field; double velocity, in; };
  static constexpr int ASKS = 32;
  Ask asks[ASKS];                // the strikes still to be answered, in order
  int asked = 0;
  Theory heldTheory = CIRCLE;    // the theory it is held in, the primary the ring holds and its key's place (−1: past the keyboard)
  bool holdsOne = false;         // (none yet: 𝟙)
  fusion::Op heldOp;
  KeyField heldField;
  int heldKey = 0;
  std::vector<fusion::Channel> channels;
  // Mode: Canon (2dcft-canon.h). The keyboard is Ring sizes', and the ring listens: a phrase is what is played until every key
  // has been up for Answer after, and then its image is played, all of it (When: at a rest). While you play (DILATE and
  // INVERT, which need not know the phrase's end), each note has its image Answer after behind instead, and an image faster than
  // the phrase, which would catch up with it, starts again as far behind when it does. The controls are the answer's as
  // they are the phrase's; bends, slides and presses are not repeated.
  bool canons() const { return std::lround(P[p::mode]) == mode_::canon; }
  bool answering(const Voice &v) const { return v.keyed ? fuses() : v.turn >= 0 ? tree.mirrors && v.turn == tree.turn : canons(); } // whether an answer's own mode is still on
  struct Note { int id = 0, key = 0; double velocity = 0, on = 0, off = 0, speed = 1; bool down = false, echoed = false; };
  struct Echo { int id = 0, key = 0; double velocity = 0, f = 0, in = 0; canon::Image m; }; // (m.length < 0: not known yet, its key still down)
  static constexpr int NOTES = 256;
  Note notes[NOTES];              // the phrase
  Echo echoes[NOTES];             // the images still to sound
  int noted = 0, echoing = 0, noteId = 0;
  bool phrase = false;            // one is being played
  double clock = 0, origin = 0, rest = 0; // s: the phrase's, the time its images are measured from, and how long every key has been up
  double mirrored(double f) const;       // f in the mirror (INVERT)
  void listen(int key, double velocity); // a strike heard
  void letGo(int key);                   // a key up
  void repeat(double dt);                // the phrase's clock and its images', once a chunk
  void quiet();                          // the phrase and its images forgotten
  void roll(Roll what, int id, double in = 0, double length = 0, double f = 0, double climb = 0, double until = 0);
  // Mode: Mirror (2dcft-mirror.h). The keyboard is Ring sizes', each ring closed and conformal (no strip, mass, gauge or flux)
  // and struck with heat, or by T a primary; and Answer after each strike the torus the ring sweeps then is played turned, by
  // the loop the Duality names, for Answer length. The answer is a ring of its own, at the temperature the turn gives it, with
  // the strike's loudness (its own energy may be next to none, or many times more), and it cools as every ring does.
  // What it is struck with, and which way its answer is turned, are the tree's (Tree::mirrors, turn, still).
  struct Facing { int key = 0; mirror::Turn turn = mirror::S; double f = 0, in = 0, eps = 0, share = 1, omega = 0, twist = 0, ratio = 1; };
  Facing facing[NOTES];            // the answers still to sound
  int faced = 0;
  void face(const Voice &v, double add); // v, just struck with so much energy, will be answered
  void reflect(double dt);               // the answers' clock, once a chunk
  void say(Said what, const KeyField &b, int bKey, const KeyField &c, int cKey, double odds);
  uint64_t dice = 0x6172706567670000ull; // Random's and By heat's
  // A ringing ring follows the controls (held notes change as the settings do): a brane's place glides, over dt s, and
  // anything else named makes it over into the ring a strike would make now, holding the energy it holds.
  void follow(Voice &v, const Named &n, double dt);
  const ProbeSpectrum &spectrumOf(Probe p, Theory t, double R, double beta, double omega, const Ear *ears, const Operator &q = {}, double tau = 0, double flux = 0, double fKey = 0, double c = 0);
  // where a ring's rim speed, flux and mass go: the controls', as the tree has them, with the note's own slide (MPE) on
  // the one it moves (Tree::slides), signed (up the key or down): up to 0.6 of v, half a flux quantum, or 2 of μ
  // (reply: an answer's own ring, in Mode: Fusion and Canon, which no finger is on, and no slide moves)
  double spinOf(int key, bool reply = false) const;
  double fluxOn(int key, bool reply = false) const;
  double massOn(int key, bool reply = false) const;
  std::array<double, p::count> P{};
  Tree tree; // what P's menus have chosen (setParams)
  bool hasParams = false, sustain = false, told = true;
  double wheel = 0, toFrame = 0;
  uint64_t strikes = 0;
  NoteExpression expr{24};
  Presses presses;
  RationalLock lock;  // Rational lock: the Radius control onto the rational radii
  Scratch scratch;
  ProbeWork work;
  EarWork earWork;
  std::array<ProbeSpectrum, PROBE_CACHE> spectra;
  uint64_t uses = 0, chunks = 0;
  uint32_t keys[MAX_LINES];
  double freqs[MAX_LINES], amps[MAX_LINES], cpsi[MAX_LINES], spsi[MAX_LINES], lre[MAX_LINES], lim[MAX_LINES];
  std::vector<double> bufL, bufR;
};

} // namespace forte::cft
