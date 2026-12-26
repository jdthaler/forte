// 2dcft-web.cpp — the model's functions the page's views and the tests call (2dcft/src/2dcft-wasm.js).

#include <algorithm>
#include <cmath>
#include <iterator>
#include <vector>

#include "forte/web.h"
#include "2dcft-engine.h"
#include "2dcft-fusion.h"
#include "2dcft-gauge.h"
#include "2dcft-model.h"
#include "2dcft-minimal.h"
#include "2dcft-params.h"
#include "2dcft-rational.h"
#include "2dcft-tree.h"
#include "forte/fdlibm.h"

using namespace forte::cft;
namespace fd = forte::fdlibm;

namespace {
Theory theoryOf(int t) { return static_cast<Theory>(t < 0 ? 0 : t >= THEORIES ? THEORIES - 1 : t); }
// (and with the generic theory past the catalog, GENERIC, for the probes' exports that take it: T + T̄'s at its c)
Theory theoryOrGeneric(int t) { return t == THEORIES ? GENERIC : theoryOf(t); }
Probe probeOf(int p) { return static_cast<Probe>(p < 0 ? 0 : p > LAMBDA ? static_cast<int>(LAMBDA) : p); } // (Λ, the instrument's own, one past the model's)
ProbeWork &work() { static ProbeWork *w = new ProbeWork(); return *w; }
}

extern "C" {
// The theory's distinct dimensions up to D with their degeneracies: (Δ, count) pairs in out.
FORTE_EXPORT int cft_spectrum(int t, double R, double D, double *out, int max) {
  std::vector<Line> ls(max);
  const int n = spectrum(theoryOf(t), R, D, ls.data(), max);
  for (int i = 0; i < n; i++) { out[2 * i] = ls[i].delta; out[2 * i + 1] = ls[i].count; }
  return n;
}
// The same with h and h̄ apart: (h, h̄, count) triples (under a flux, Φ/Φ₀, the twisted sector's).
FORTE_EXPORT int cft_states(int t, double R, double D, double *out, int max, double flux) {
  std::vector<State> ss(max);
  const int n = states(theoryOf(t), R, D, ss.data(), max, flux);
  for (int i = 0; i < n; i++) { out[3 * i] = ss[i].h; out[3 * i + 1] = ss[i].hb; out[3 * i + 2] = ss[i].count; }
  return n;
}
FORTE_EXPORT double cft_gap(int t, double R) { return gap(theoryOf(t), R); }
// The Rational lock (2dcft-model.h): the radius the Radius control K gives with the lock at N; and the
// rationals it holds, R² = p/q, written to out as p, q pairs (returns how many).
static RationalLock webLock;
FORTE_EXPORT double cft_locked_radius(double K, int N) { webLock.set(N); return fd::exp(webLock.lnR(fd::log(K))); }
FORTE_EXPORT int cft_rationals(int N, double *out, int max) {
  webLock.set(N);
  const int n = std::min(webLock.count(), max);
  for (int i = 0; i < n; i++) { out[2 * i] = webLock.p(i); out[2 * i + 1] = webLock.q(i); }
  return n;
}
FORTE_EXPORT double cft_gap_of(int t, double R) { return gapOf(theoryOf(t), R); }
FORTE_EXPORT double cft_partition(int t, double R, double tau1, double tau2, double flux) { return partition(theoryOf(t), R, tau1, tau2, flux); }
FORTE_EXPORT double cft_flux_of(double phi) { return fluxOf(phi); }
FORTE_EXPORT double cft_partitions(int k) { return partitions(k); }
FORTE_EXPORT double cft_partitions2(int N) { return partitions2(N); }
// The ring in equilibrium, turning at omega: Z, ⟨Δ⟩, −∂⟨Δ⟩/∂β, ⟨h⟩, ⟨h̄⟩, the lattice's ⟨h⟩, ⟨h̄⟩, ⟨h h̄⟩, and Z's ground in out.
// (flux: Φ/Φ₀ through the ring, on the circle; then the last of these are ⟨…⟩ from the twisted ground state's: 2dcft-model.h)
FORTE_EXPORT void cft_ensemble(int t, double R, double beta, double omega, double *out, double flux) {
  const Ensemble e = ensemble(theoryOf(t), R, beta, omega, flux);
  out[0] = e.Z; out[1] = e.mean; out[2] = e.slope; out[3] = e.h; out[4] = e.hb; out[5] = e.lh; out[6] = e.lhb; out[7] = e.lhhb; out[8] = e.ground;
}
// A probe's spectral function on a ring at β (≤ 0: cold) turning at omega, the second pickup theta
// round: (key, w, pa, pe, Re xa, Im xa, Re xe, Im xe) for each line up to D, the strongest max of
// them; then the weight at w = 0 (Re, Im) at out[8·max], out[8·max + 1].
// (PRIMARY's operator is the last four arguments of these: m, n, sector (2dcft-keys.h sectorCode: 3, a pair O + Ō), index)
static Operator primaryArg(int qm, int qn, int qs, int qi) { return operatorOf(qm, qn, qs, qi); }
// (c: the generic theory's central charge, which T + T̄ and Λ strike, 2dcft-generic.h and 2dcft-lambda.h)
FORTE_EXPORT int cft_probe_spectrum(int p, int t, double R, double beta, double omega, double theta, double D, double *out, int max, int qm, int qn, int qs, int qi, double pulse, double flux, double c) {
  std::vector<ProbeLine> ls(std::max(max, (int)D + 1));
  double dc[2] = {0, 0};
  const Operator q = primaryArg(qm, qn, qs, qi);
  const double om = turnable(omega), bt = beta > 0 && std::isfinite(beta) ? beta : 0;
  // (Λ: the instrument's own, 2dcft-lambda.h; warm on the generic theory, else cold, under a flux in the circle's ground state)
  const bool generic = theoryOrGeneric(t) == GENERIC;
  int n;
  if (probeOf(p) == LAMBDA) {
    const ZeroModes g = !generic && theoryOf(t) == CIRCLE && fluxOf(flux) != 0 ? zeroModes(CIRCLE, R, 0, 0, fluxOf(flux)) : ZeroModes{};
    n = std::min(max, generic ? lambda::genericLines(c, bt * (1 - om), bt * (1 + om), std::min(D, D_MAX), theta, ls.data())
                              : lambda::coldLines(centralCharge(theoryOf(t)), g.h, g.hb, std::min(D, D_MAX), theta, ls.data()));
  } else if (probeOf(p) == PRIMARY && !generic && q.pair) {
    PairWork pw(max);
    n = pairLines(theoryOf(t), R, bt, omega, theta, D, ls.data(), max, work(), pw, dc, q, reachOf(pulse, noteOf(PRIMARY, theoryOf(t), R, q)));
  } else n = generic ? std::min(max, generic::energyLines(c, bt * (1 - om), bt * (1 + om), std::min(D, D_MAX), theta, ls.data()))
    : probeOf(p) == PRIMARY ? operatorLines(theoryOf(t), R, beta, omega, theta, D, ls.data(), max, work(), dc, q, reachOf(pulse, noteOf(PRIMARY, theoryOf(t), R, q)), flux)
                     : probeLines(probeOf(p), theoryOf(t), R, beta, omega, theta, D, ls.data(), max, work(), dc, q, reachOf(pulse, noteOf(probeOf(p), theoryOf(t), R, q)), flux);
  for (int i = 0; i < n; i++) {
    const ProbeLine &l = ls[i];
    double *o = out + 8 * i;
    o[0] = l.key; o[1] = l.w; o[2] = l.pa; o[3] = l.pe; o[4] = l.xar; o[5] = l.xai; o[6] = l.xer; o[7] = l.xei;
  }
  out[8 * max] = dc[0]; out[8 * max + 1] = dc[1];
  return n;
}
FORTE_EXPORT double cft_probe_note(int p, int t, double R, int qm, int qn, int qs, int qi) { return noteOf(modelProbe(probeOf(p)), theoryOf(t), R, primaryArg(qm, qn, qs, qi)); }
// the Δ whose quanta Ring temperature counts for the probe (2dcft-engine.h kTUnit)
FORTE_EXPORT double cft_kt_unit(int p, int t, double R, int qm, int qn, int qs, int qi) { return kTUnit(probeOf(p), theoryOf(t), R, primaryArg(qm, qn, qs, qi)); }
// Λ (2dcft-lambda.h), for the tests and the views: ⟨[A_k, A₋ₖ]⟩ over the vacuum's family at β (≤ 0: cold), over its S
// image's at β (the generic theory's black hole), in a cold highest-weight state of weight h, and W_k's closed form
FORTE_EXPORT double cft_lambda_vacuum(double c, double beta, double k) { return lambda::commutator(lambda::ones(c, beta > 0 ? lambda::vacuum(c, beta) : lambda::highest(c, 0)), k); }
FORTE_EXPORT double cft_lambda_dual(double c, double beta, double k) { return lambda::commutator(lambda::dualOnes(c, beta), k); }
FORTE_EXPORT double cft_lambda_highest(double c, double h, double k) { return lambda::commutator(lambda::ones(c, lambda::highest(c, h)), k); }
FORTE_EXPORT double cft_lambda_closed(double c, double k) { return lambda::cold(c, k); }
// PRIMARY's operators: the (h, h̄) one names (out[0], out[1]); a theory's list of them (h, h̄ pairs, returns
// how many); and, for the tests, a c = 1 theory's Virasoro primaries up to D (h, h̄, multiplicity)
FORTE_EXPORT void cft_primary(int t, double R, int qm, int qn, int qs, int qi, double *out) {
  const Field f = fieldOf(theoryOf(t), R, primaryArg(qm, qn, qs, qi));
  out[0] = f.h; out[1] = f.hb;
}
FORTE_EXPORT int cft_primaries(int t, double *out, int max) {
  const std::vector<Field> &f = primaries(theoryOf(t));
  const int n = std::min((int)f.size(), max);
  for (int i = 0; i < n; i++) { out[2 * i] = f[i].h; out[2 * i + 1] = f[i].hb; }
  return n;
}
// The Primaries keyboard (2dcft-keys.h): theory t's keys at radius R, the identity's first, each (probe, m, n,
// sector's code (sectorCode), index, h, h̄) (returns how many); the circle's 2pq classes at R² = p/q, (h, h̄) each; and whether R² is such a
// fraction, p and q in out
FORTE_EXPORT int cft_keys(int a, int t, double R, double *out, int max) {
  KeyField k[KEY_PRIMARIES + 1];
  const int n = keyFields(a ? Algebra::extended : Algebra::virasoro, theoryOrGeneric(t), R, k, std::min(max, KEY_PRIMARIES + 1));
  for (int i = 0; i < n; i++) {
    double *o = out + 7 * i;
    o[0] = k[i].probe; o[1] = k[i].primary.m; o[2] = k[i].primary.n; o[3] = sectorCode(k[i].primary); o[4] = placeCode(k[i].primary); o[5] = k[i].h; o[6] = k[i].hb;
  }
  return n;
}
FORTE_EXPORT int cft_fuses(int t) { return fusion::has(theoryOrGeneric(t)); }
// What key a's primary and key b's fuse into (2dcft-fusion.h), a strike tau periods of the Ring note long: each outcome
// (its key's place in the list, or −1; probe, m, n, sector's code, index, h, h̄; its odds), a primary once (returns how many; 0
// where the theory's fusion is not known here). The two keys come in out, each (probe, m, n, sector's code, index, h, h̄), as
// cft_keys gives it. fused: the odds of the primaries listed, before they are shared out among them (1 where all are).
static double fused = 0;
FORTE_EXPORT double cft_fused() { return fused; }
FORTE_EXPORT int cft_fuse(int t, double R, double tau, double *out, int max) {
  static fusion::Channel *ch = new fusion::Channel[fusion::CHANNELS];
  const Theory th = theoryOrGeneric(t);
  if (!fusion::has(th)) return 0;
  const auto keyAt = [](const double *v) { KeyField k; k.probe = probeOf((int)v[0]); k.primary = operatorOf((int)v[1], (int)v[2], (int)v[3], (int)v[4]); k.h = v[5]; k.hb = v[6]; return k; };
  const KeyField a = keyAt(out), b = keyAt(out + 7);
  KeyField keys[KEY_PRIMARIES + 1];
  const int n = keyFields(Algebra::extended, th, R, keys, KEY_PRIMARIES + 1);
  fusion::Op ops[fusion::OPS];
  const int na = fusion::opsOf(th, R, a, ops, fusion::OPS);
  int count = 0, heard = 0; // (the operators of a with an outcome among the primaries listed)
  fused = 0;
  for (int i = 0; i < na; i++) {
    double listed = 0;
    const int c = fusion::channels(th, R, ops[i], b, tau, keys, n, ch, &listed);
    heard += c > 0; fused += listed / na;
    for (int j = 0; j < c; j++) {
      const KeyField &f = ch[j].field;
      const double v[8] = {(double)ch[j].key, (double)f.probe, (double)f.primary.m, (double)f.primary.n, (double)sectorCode(f.primary), (double)f.primary.index, f.h, f.hb};
      int at = 0;
      while (at < count && !std::equal(v, v + 8, out + 9 * at)) at++;
      if (at == count) { if (count == max) continue; std::copy(v, v + 8, out + 9 * count); out[9 * count + 8] = 0; count++; }
      out[9 * at + 8] += ch[j].p;
    }
  }
  for (int i = 0; i < count; i++) out[9 * i + 8] /= heard;
  return count;
}
FORTE_EXPORT int cft_circle_classes(int p, int q, double *out, int max) {
  std::vector<double> h(max), hb(max);
  const int n = circleClasses(p, q, h.data(), hb.data(), max);
  for (int i = 0; i < n; i++) { out[2 * i] = h[i]; out[2 * i + 1] = hb[i]; }
  return n;
}
FORTE_EXPORT int cft_rational_square(double R, double *out) {
  int p = 0, q = 0;
  if (!rationalSquare(R, &p, &q)) return 0;
  out[0] = p; out[1] = q;
  return 1;
}
FORTE_EXPORT int cft_virasoro_primaries(int t, double R, double D, double *out, int max) {
  const std::vector<PrimaryCount> f = virasoroPrimaries(theoryOf(t), R, D);
  const int n = std::min((int)f.size(), max);
  for (int i = 0; i < n; i++) { out[3 * i] = f[i].h; out[3 * i + 1] = f[i].hb; out[3 * i + 2] = f[i].count; }
  return n;
}
// What a probe's ring plays, as the engine does: probe p on theory t at radius R, kT quanta of its
// note warm, turning at omega; its note at f (Hz); the strike's eps quanta, age e-folds since, its
// pulse tau (s); lines under fmax, K at most, the right pickup theta round one way and the left thetaL the other,
// each reading readR, readL (Read) with an operator of its own opR, opL (EarOp, with T + T̄ at the strike): (key,
// frequency, amplitude, the right's weight re and im, the left's re and im) for each line in out, then the power of
// all of them at out[7K]. (tau in seconds: the engine's is its Probe time over the note's frequency.)
// (flux: Φ/Φ₀ through the ring, as the engine's: the lines at R, under the flux given; madeAt > 0: the spectrum made
// at that radius and its lines moved to R, as a ring's between the engine's computings of its weights, probeW)
// (c: the generic theory's central charge, where t is it: then the probe is T + T̄, whatever p says)
// (flipR: the right pickup hears its read with the sign changed, a mirrored pickup's ∂_θ or T − T̄: Ear::flip)
FORTE_EXPORT int cft_probe_lines(int p, int t, double R, double kT, double omega, double f, double eps, double age, double tau, double fmax, int K, double theta, double *out, int qm, int qn, int qs, int qi, double flux,
                                 double thetaL, int readL, int readR, int opL, int opR, double madeAt, double c, int flipR) {
  static EarWork *ew = new EarWork();
  static ProbeSpectrum *S = new ProbeSpectrum();
  static Scratch *scratch = new Scratch();
  const Theory th = theoryOrGeneric(t);
  Probe pr = probeOf(p);
  if (th == GENERIC && pr != LAMBDA) pr = ENERGY; // (the generic theory's: T + T̄ or Λ)
  const Operator q = keptPrimary(th, pr, primaryArg(qm, qn, qs, qi), KEY_CHARGE);
  if (th != CIRCLE && th != ORBIFOLD) R = madeAt = 1;
  const double Rm = madeAt > 0 ? madeAt : R, beta = probeBeta(pr, th, Rm, kT, omega, q);
  const double a = th == CIRCLE ? fluxOf(flux) : 0;
  opL = earOpOf(opL, pr, th); opR = earOpOf(opR, pr, th);
  const bool boson = th == CIRCLE && (opL == EAR_MOD || opL == EAR_J || opL == EAR_JB || opR == EAR_MOD || opR == EAR_J || opR == EAR_JB);
  S->probe = pr; S->primary = q; S->theory = th; S->R = pr == PRIMARY || boson ? Rm : dual(Rm); S->beta = beta > 0 && ringHot(pr, th, q, Rm) ? beta : 0; S->flux = a;
  S->omega = S->beta > 0 ? omega : 0;
  S->c = th == GENERIC ? generic::keptC(c) : 0;
  S->tau = (S->beta > 0 && (pr == PRIMARY || (pr == LIGHTEST && th == ORBIFOLD))) || (a != 0 && (pr == PRIMARY || pr == LIGHTEST)) ? tau * f : 0; // (in periods of the note, as the engine's)
  S->ears[0] = {-thetaL, readL, opL}; S->ears[1] = {theta, readR, opR, flipR != 0};
  S->theta = theta != 0 ? std::abs(theta) : std::abs(thetaL);
  const double note = noteOf(modelProbe(pr), th, Rm, q);
  S->D = S->beta > 0 && th != CIRCLE && pr != MODULUS ? reachedD(reachOf(S->tau, note), note, f) : D_MAX; // (as the engine's)
  S->n = spectrumLines(*S, S->theta, S->lines.data(), work(), ew->pair, reachOf(S->tau, note));
  pickupWeights(*S, note, work(), *ew);
  std::vector<uint32_t> keys(K);
  std::vector<double> freqs(K), amps(K), cpsi(K), spsi(K), lre(K), lim(K);
  double total = 0;
  const int n = probeRingLines(*S, R, noteOf(modelProbe(pr), th, R, q), f, fmax, eps, age, tau, K, *scratch, {keys.data(), freqs.data(), amps.data(), cpsi.data(), spsi.data(), lre.data(), lim.data()}, &total, a);
  for (int i = 0; i < n; i++) { double *o = out + 7 * i; o[0] = keys[i]; o[1] = freqs[i]; o[2] = amps[i]; o[3] = cpsi[i]; o[4] = spsi[i]; o[5] = lre[i]; o[6] = lim[i]; }
  out[7 * K] = total;
  return n;
}
FORTE_EXPORT double cft_solve_beta(int t, double R, double mean, double omega, double flux) { return solveBeta(theoryOf(t), R, mean, omega, 0, 60, nullptr, flux); }
// The quench (2dcft-model.h): the boundary state's Z(β) (without e^(β/12)), ⟨Δ⟩ and its variance in out;
// the β of a mean Δ; and its kinds of state up to D, (key, m, N, twisted, Δ, weight) each. The boundary state
// (Boundary) is the last four arguments: Neumann (or Dirichlet), its place on the orbifold, a minimal model's (r, s).
FORTE_EXPORT int cft_quenchable(int t) { return quenchable(theoryOf(t)); }
// Whether a strike with the probe finds the ring warm, at a Ring temperature above 0 (2dcft-model.h probeHot), as the
// engine has it: T + T̄ everywhere; on the circle every probe; on the orbifold the modulus, the lightest, σ and its
// cosines up to WARM_H at R; on the Ising model σ and ε
FORTE_EXPORT int cft_probe_hot(int p, int t, double R, int qm, int qn, int qs, int qi) {
  const Theory th = theoryOf(t);
  const Probe pr = probeOf(p);
  return ringHot(pr, th, keptPrimary(th, pr, primaryArg(qm, qn, qs, qi), KEY_CHARGE), th == CIRCLE || th == ORBIFOLD ? R : 1); // (Λ: cold, but on the generic theory)
}
FORTE_EXPORT int cft_probe_exists(int p, int t, int qm, int qn, int qs, int qi) { return probeOf(p) == LAMBDA || strikes(probeOf(p), theoryOf(t), keptPrimary(theoryOf(t), probeOf(p), primaryArg(qm, qn, qs, qi), KEY_CHARGE)); }
// the minimal models (2dcft-minimal.h): c, m, the series ('A', 'D', 'E' as a char code; 0 on c = 1), the Kac
// table's labels and their h, the S-matrix, the vacuum's label and each label's (r, s) as 64r + s, the lightest
// scalar's label
FORTE_EXPORT double cft_central_charge(int t) { return centralCharge(theoryOf(t)); }
// The generic theory of central charge c (2dcft-generic.h): the ring at β_L, β_R (≤ 0: cold): ln Z, ⟨h⟩, ⟨h̄⟩, ⟨Δ⟩ and
// the black hole's share in out; and its chiral pieces, ln φ(e^(−β)), Σ n/(e^(nβ) − 1), ln χ₀(β) and χ₀'s mean level
FORTE_EXPORT void cft_generic_ensemble(double c, double bL, double bR, double *out) {
  const generic::Ensemble e = generic::ensemble(c, bL, bR);
  out[0] = e.lnZ; out[1] = e.h; out[2] = e.hb; out[3] = e.mean; out[4] = e.black;
}
FORTE_EXPORT double cft_generic_ln_euler(double beta) { return generic::lnEuler(beta); }
FORTE_EXPORT double cft_generic_euler_level(double beta) { return generic::eulerLevel(beta); }
FORTE_EXPORT double cft_generic_ln_vacuum(double c, double beta) { return generic::lnVacuum(c, beta); }
FORTE_EXPORT double cft_generic_vacuum_level(double beta) { return generic::vacuumLevel(beta); }
FORTE_EXPORT int cft_minimal_m(int t) { return minimalM(theoryOf(t)); }
FORTE_EXPORT int cft_minimal_series(int t) { return minimalSeries(theoryOf(t)); }
FORTE_EXPORT int cft_minimal_labels(int t) { return isMinimal(theoryOf(t)) ? minimal::labels(theoryOf(t)) : 0; }
FORTE_EXPORT double cft_minimal_h(int t, int a) { return minimal::h(theoryOf(t), a); }
FORTE_EXPORT double cft_minimal_s(int t, int a, int b) { return minimal::S(theoryOf(t), a, b); }
FORTE_EXPORT int cft_minimal_vacuum(int t) { return minimal::vacuum(theoryOf(t)); }
FORTE_EXPORT int cft_minimal_kac(int t, int a) { return 64 * minimal::kacR(theoryOf(t), a) + minimal::kacS(theoryOf(t), a); }
FORTE_EXPORT int cft_minimal_lightest(int t) { return minimal::lightest(theoryOf(t)); }
// a D or E model's graph: its side ('r' or 's' as a char code; 0 on the A series), its nodes, and node a's share of
// exponent λ's eigenvectors; and a boundary state (r, s)'s weight on label j's states (2dcft-minimal.h)
FORTE_EXPORT int cft_minimal_side(int t) { return isMinimal(theoryOf(t)) ? minimal::graphSide(theoryOf(t)) : 0; }
FORTE_EXPORT int cft_minimal_nodes(int t) { return isMinimal(theoryOf(t)) ? minimal::nodes(theoryOf(t)) : 0; }
FORTE_EXPORT double cft_minimal_share(int t, int a, int l) { return isMinimal(theoryOf(t)) ? minimal::graphShare(theoryOf(t), a, l) : 0; }
FORTE_EXPORT double cft_minimal_weight(int t, int r, int s, int j) { return isMinimal(theoryOf(t)) ? minimal::boundaryWeight(theoryOf(t), r, s, j) : 0; }
// each label's character at β as the engine sums it (2dcft-minimal.h characters): (v, ⟨h⟩, ⟨h²⟩) triples, v
// e^(−lnScale) of the character, then lnScale in a last triple's first place (returns the labels and one)
FORTE_EXPORT int cft_minimal_chars(int t, double beta, double *out, int max) {
  if (!isMinimal(theoryOf(t)) || max < minimal::labels(theoryOf(t)) + 1) return 0;
  const int n = minimal::labels(theoryOf(t));
  minimal::Chi ch[minimal::MAX_LABELS];
  double scale = 0;
  minimal::characters(theoryOf(t), beta, ch, &scale);
  for (int a = 0; a < n; a++) { out[3 * a] = ch[a].v; out[3 * a + 1] = ch[a].x; out[3 * a + 2] = ch[a].x2; }
  out[3 * n] = scale; out[3 * n + 1] = out[3 * n + 2] = 0;
  return n + 1;
}
// its partition function's terms, mult × χ_a χ̄_b: (a, b, mult) triples, as many as fit in max (returns how many)
FORTE_EXPORT int cft_minimal_pairs(int t, double *out, int max) {
  if (!isMinimal(theoryOf(t))) return 0;
  const std::vector<minimal::Pair> &ps = minimal::pairs(theoryOf(t));
  const int n = std::min((int)ps.size(), max);
  for (int i = 0; i < n; i++) { out[3 * i] = ps[i].a; out[3 * i + 1] = ps[i].b; out[3 * i + 2] = ps[i].mult; }
  return n;
}
// the theories past c = 1 (2dcft-rational.h), for the tests: a family's member (kind 'Z', 'C' or 'W' as a char
// code) outside the catalog too: its torus partition function, its number of representations, and one's
// character at real β, summed over its levels or (dual) from its modular transform
FORTE_EXPORT double cft_family_partition(int kind, int a, int b, double t1, double t2) { return rational::familyPartition(static_cast<char>(kind), a, b, t1, t2); }
FORTE_EXPORT int cft_family_labels(int kind, int a, int b) { return rational::familyLabels(static_cast<char>(kind), a, b); }
FORTE_EXPORT double cft_family_character(int kind, int a, int b, int label, double beta, int dual) { return rational::familyCharacter(static_cast<char>(kind), a, b, label, beta, dual != 0); }
static Boundary boundary(int neumann, double at, int r, int s) { return {neumann != 0, at, r, s}; }
FORTE_EXPORT void cft_quench_ensemble(int t, double R, double beta, double *out, int neumann, double at, int r, int s, double flux) {
  const QuenchEnsemble e = quenchEnsemble(theoryOf(t), R, beta, boundary(neumann, at, r, s), flux);
  out[0] = e.Z; out[1] = e.mean; out[2] = e.var;
}
FORTE_EXPORT double cft_quench_beta(int t, double R, double mean, int neumann, double at, int r, int s, double flux) {
  return quenchBeta(theoryOf(t), R, mean, 0, 60, nullptr, boundary(neumann, at, r, s), flux);
}
FORTE_EXPORT int cft_quench_lines(int t, double R, double D, double *out, int max, int neumann, double at, int r, int s, double flux) {
  std::vector<QuenchLine> ls(max);
  const int n = std::min(quenchLines(theoryOf(t), R, D, ls.data(), max, boundary(neumann, at, r, s), flux), max);
  for (int i = 0; i < n; i++) { const QuenchLine &l = ls[i]; double *o = out + 6 * i; o[0] = l.key; o[1] = l.m; o[2] = l.N; o[3] = l.twisted; o[4] = l.d; o[5] = l.w; }
  return n;
}
// The fixed lines and the moving families, as the engine lists them: (key, m, n, d0, count).
FORTE_EXPORT int cft_fixed_lines(int t, double D, double *out, int max) {
  std::vector<Family> fs(max);
  const int n = fixedLines(theoryOf(t), D, fs.data(), max);
  for (int i = 0; i < n; i++) { const Family &F = fs[i]; double *o = out + 5 * i; o[0] = F.key; o[1] = F.m; o[2] = F.n; o[3] = F.d0; o[4] = F.count; }
  return n;
}
// The fixed lines' states by spin: (line, spin, count) triples, as many as fit in max.
FORTE_EXPORT int cft_fixed_spins(int t, double D, double *out, int max) {
  std::vector<Family> fs(4096);
  std::vector<Spin> sp;
  const int n = fixedLines(theoryOf(t), D, fs.data(), (int)fs.size(), &sp);
  int k = 0;
  for (int i = 0; i < n; i++)
    for (int j = 0; j < fs[i].sn && k < max; j++, k++) { out[3 * k] = i; out[3 * k + 1] = sp[fs[i].so + j].s; out[3 * k + 2] = sp[fs[i].so + j].count; }
  return k;
}
FORTE_EXPORT int cft_moving_families(int t, double R, double D, double *out, int max, double flux) {
  std::vector<Family> fs(max);
  const int n = std::min(movingFamilies(theoryOf(t), R, D, fs.data(), max, flux), max);
  for (int i = 0; i < n; i++) { const Family &F = fs[i]; double *o = out + 5 * i; o[0] = F.key; o[1] = F.m; o[2] = F.n; o[3] = F.d0; o[4] = F.count; }
  return n;
}
// What a ring plays, as the engine does: theory t at radius R turning at omega, its lightest line
// at f (Hz), holding eps quanta, lines under fmax, K at most, the second pickup theta (radians)
// round: (key, frequency, amplitude, cos ψ, sin ψ) for each line in out, then its temperature in
// quanta and β (out[5K], out[5K + 1]), whether it plays its S-dual channel (dual: Ring::update's), and the β its energy
// gives in the direct channel (out[5K + 2], out[5K + 3]: β itself when not crossed).
// cft_quench_ring_lines: the same for a quenched ring (no turning: its states have no spin), its 1/β
// in quanta and β = 2τ₀ after the lines (crossed: its strip's).
static int ringLines(int t, bool quench, double R, double omega, double f, double eps, double fmax, int K, double theta, double *out, const Boundary &b, double flux, double mass = 0,
                     bool open = false, const strip::Ends &e = {}, bool dual = false, double gauge = 0) {
  static Ring *ring = new Ring();
  static Scratch *scratch = new Scratch();
  std::vector<uint32_t> keys(K);
  std::vector<double> freqs(K), amps(K), cpsi(K), spsi(K);
  ring->start(theoryOf(t), quench, b, open, e);
  ring->update(R, omega, f, eps, fmax, 60, flux, mass, dual, gauge);
  const int n = ring->lines(K, theta, *scratch, {keys.data(), freqs.data(), amps.data(), cpsi.data(), spsi.data()});
  for (int i = 0; i < n; i++) { double *o = out + 5 * i; o[0] = keys[i]; o[1] = freqs[i]; o[2] = amps[i]; o[3] = cpsi[i]; o[4] = spsi[i]; }
  out[5 * K] = ring->kT(); out[5 * K + 1] = ring->beta; out[5 * K + 2] = ring->crossed; out[5 * K + 3] = ring->direct;
  return n;
}
// (flux: Φ/Φ₀ through the ring, on the circle; mass: μ = mL/2π, on a free-fermion point: 2dcft-massive.h; gauge: the
// circle's Gauge, 2dcft-gauge.h)
FORTE_EXPORT int cft_ring_lines(int t, double R, double omega, double f, double eps, double fmax, int K, double theta, double *out, double flux, double mass, int dual, double gauge) {
  return ringLines(t, false, R, omega, f, eps, fmax, K, theta, out, {}, flux, mass, false, {}, dual != 0, gauge);
}
FORTE_EXPORT int cft_quench_ring_lines(int t, double R, double f, double eps, double fmax, int K, double theta, double *out, int neumann, double at, int r, int s, double flux, int dual) {
  return ringLines(t, true, R, 0, f, eps, fmax, K, theta, out, boundary(neumann, at, r, s), flux, 0, false, {}, dual != 0);
}
// ---- The open strip (2dcft-strip.h): its ends a and b each as (neumann, at, r, s), as a quench's boundary state ----
extern "C++" {
namespace {
strip::Ends endsOf(int na, double ata, int ra, int sa, int nb, double atb, int rb, int sb) { return {boundary(na, ata, ra, sa), boundary(nb, atb, rb, sb)}; }
strip::Spectrum &stripOf(int t, double R, strip::Ends e) { static strip::Spectrum *s = new strip::Spectrum(); s->set(theoryOf(t), R, e); return *s; }
}
}
FORTE_EXPORT int cft_strip_has(int t) { return strip::has(theoryOf(t)); }
// The strip's ends as it keeps them (2dcft-strip.h kept), into out: a's and b's (neumann, at, r, s)
FORTE_EXPORT void cft_strip_kept(int t, double *out, int na, double ata, int ra, int sa, int nb, double atb, int rb, int sb) {
  const strip::Ends k = strip::kept(theoryOf(t), endsOf(na, ata, ra, sa, nb, atb, rb, sb));
  const Boundary *b[2] = {&k.a, &k.b};
  for (int i = 0; i < 2; i++) { out[4 * i] = b[i]->neumann; out[4 * i + 1] = b[i]->at; out[4 * i + 2] = b[i]->r; out[4 * i + 3] = b[i]->s; }
}
// Its ground state's h and its gap, then (a minimal model) each label's multiplicity n^i_ab, into out: returns how many labels
FORTE_EXPORT int cft_strip_info(int t, double R, double *out, int na, double ata, int ra, int sa, int nb, double atb, int rb, int sb) {
  const strip::Spectrum &S = stripOf(t, R, endsOf(na, ata, ra, sa, nb, atb, rb, sb));
  out[0] = S.ground(); out[1] = S.gap();
  const int L = isMinimal(theoryOf(t)) ? minimal::labels(theoryOf(t)) : 0;
  for (int i = 0; i < L; i++) out[2 + i] = S.multiplicity(i);
  return L;
}
// In equilibrium at β: Z (from its ground state), ⟨Δ⟩ and its variance, into out
FORTE_EXPORT void cft_strip_ensemble(int t, double R, double beta, double *out, int na, double ata, int ra, int sa, int nb, double atb, int rb, int sb) {
  const QuenchEnsemble e = stripOf(t, R, endsOf(na, ata, ra, sa, nb, atb, rb, sb)).ensemble(beta);
  out[0] = e.Z; out[1] = e.mean; out[2] = e.var;
}
FORTE_EXPORT double cft_strip_beta(int t, double R, double mean, int na, double ata, int ra, int sa, int nb, double atb, int rb, int sb) {
  return strip::solveBeta(stripOf(t, R, endsOf(na, ata, ra, sa, nb, atb, rb, sb)), mean);
}
// Its distinct Δ up to D, the ground state's (0) first, in increasing order, with how many states, (Δ, count) pairs:
// returns how many
FORTE_EXPORT int cft_strip_lines(int t, double R, double D, double *out, int max, int na, double ata, int ra, int sa, int nb, double atb, int rb, int sb) {
  const strip::Spectrum &S = stripOf(t, R, endsOf(na, ata, ra, sa, nb, atb, rb, sb));
  std::vector<strip::Line> ls(strip::STRIP_LINES);
  const int n = std::min(S.lines(D, ls.data(), (int)ls.size(), true), (int)ls.size());
  std::sort(ls.begin(), ls.begin() + n, [](const strip::Line &a, const strip::Line &b) { return a.d < b.d; });
  int k = 0;
  for (int i = 0; i < n;) {
    int j = i;
    double c = 0;
    while (j < n && ls[j].d - ls[i].d <= 1e-9 * (ls[i].d + 1)) c += ls[j++].count;
    if (k < max) { out[2 * k] = ls[i].d; out[2 * k + 1] = c; }
    k++; i = j;
  }
  return std::min(k, max);
}
// Its states up to D, the ground state's too, each kind with its column (Spectrum::column), (Δ, count, column)
// triples, in no particular order: returns how many
FORTE_EXPORT int cft_strip_states(int t, double R, double D, double *out, int max, int na, double ata, int ra, int sa, int nb, double atb, int rb, int sb) {
  const strip::Spectrum &S = stripOf(t, R, endsOf(na, ata, ra, sa, nb, atb, rb, sb));
  std::vector<strip::Line> ls(strip::STRIP_LINES);
  const int n = std::min({S.lines(D, ls.data(), (int)ls.size(), true), (int)ls.size(), max});
  for (int i = 0; i < n; i++) { out[3 * i] = ls[i].d; out[3 * i + 1] = ls[i].count; out[3 * i + 2] = S.column(ls[i].key); }
  return n;
}
// What a strip plays, as the engine does (cft_ring_lines' lines and temperature; crossed, its quench's)
FORTE_EXPORT int cft_strip_ring_lines(int t, double R, double f, double eps, double fmax, int K, double *out, int na, double ata, int ra, int sa, int nb, double atb, int rb, int sb, int dual) {
  return ringLines(t, false, R, 0, f, eps, fmax, K, 0, out, {}, 0, 0, true, endsOf(na, ata, ra, sa, nb, atb, rb, sb), dual != 0);
}
// ---- The circle gauged part of the way (2dcft-gauge.h): g from 0 (the circle) to 1 (the orbifold) ----
// The mixture's ensemble at R, β, Ω: Z, ⟨Δ⟩, slope, ⟨h⟩, ⟨h̄⟩, spin into out
FORTE_EXPORT void cft_gauge_ensemble(double R, double beta, double omega, double g, double *out) {
  const Ensemble e = gauge::ensemble(R, beta, omega, g);
  out[0] = e.Z; out[1] = e.mean; out[2] = e.slope; out[3] = e.h; out[4] = e.hb; out[5] = e.spin;
}
FORTE_EXPORT double cft_gauge_beta(double R, double mean, double omega, double g) { return gauge::solveBeta(R, mean, omega, g); }
// Its fixed lines up to D: (key, Δ, the circle's states, the orbifold's) for each, into out; returns how many
FORTE_EXPORT int cft_gauge_lines(double D, double *out, int max) {
  int k = 0;
  for (const gauge::Line &l : gauge::lines().lines) {
    if (l.d > D) break;
    if (k < max) { double *o = out + 4 * k; o[0] = l.key; o[1] = l.d; o[2] = l.circle; o[3] = l.orbifold; }
    k++;
  }
  return std::min(k, max);
}
// ---- The massive free fermions (2dcft-massive.h): kind 1 the Ising model, 2 the Dirac fermion ----
namespace {
massive::Kind kindOf(int k) { return k == 2 ? massive::DIRAC : k == 1 ? massive::ISING : massive::NONE; }
}
// The free fermion theory t is at radius R: 0 none, 1 Ising, 2 Dirac.
FORTE_EXPORT int cft_massive_kind(int t, double R) { return massive::kindOf(theoryOf(t), R); }
// Per Majorana, the NS and R ground states' energies (2π/L): out = E_NS, E_R; under a flux af in the fermion's
// quanta (the Dirac fermion's), E(½ + af) and E(af).
FORTE_EXPORT void cft_massive_casimir(double mu, double *out, double af) { const massive::Casimir c = massive::casimir(mu, af); out[0] = c.ns; out[1] = c.r; }
namespace {
// the fermions' flux a ring of kind k at μ takes from a flux Φ (flux quanta) through it, as the engine's
double fermionsFlux(massive::Kind k, double mu, double flux) { return massive::fermionFlux(k, mu, fluxOf(flux)); }
}
FORTE_EXPORT double cft_massive_gap(int k, double mu) { return massive::gap(kindOf(k), mu); }
FORTE_EXPORT double cft_massive_ceff(int k, double mu) { return massive::cEff(kindOf(k), mu); }
// The ensemble at β turning at Ω: out = Z, ⟨E⟩, −∂⟨E⟩/∂β, ⟨h⟩, ⟨h̄⟩ (h, h̄ = (E ± P)/2).
// (flux: Φ/Φ₀ through the ring, which the Dirac fermion's two-vacua side takes)
FORTE_EXPORT void cft_massive_ensemble(int k, double mu, double beta, double omega, double *out, double flux) {
  const Ensemble e = massive::ensemble(kindOf(k), mu, beta, omega, nullptr, fermionsFlux(kindOf(k), mu, flux));
  out[0] = e.Z; out[1] = e.mean; out[2] = e.slope; out[3] = e.h; out[4] = e.hb;
}
FORTE_EXPORT double cft_massive_beta(int k, double mu, double mean, double omega, double flux) {
  return massive::solveBeta(kindOf(k), mu, mean, omega, 0, 60, nullptr, 1e-12, nullptr, nullptr, fermionsFlux(kindOf(k), mu, flux));
}
// The catalog's patterns up to a level (Σ n|k|): (E, R, level, count) records, at most max. Returns how many it wrote.
FORTE_EXPORT int cft_massive_patterns(int k, double mu, double levelMax, double *out, int max, double flux) {
  const massive::Kind kind = kindOf(k);
  if (kind == massive::NONE) return 0;
  const massive::Catalog &C = massive::catalog(kind, mu);
  static massive::Tables *T = nullptr;
  if (!T) { T = new massive::Tables(); T->reserve(); }
  const double af = fermionsFlux(kind, mu, flux);
  T->build(C, mu, 1, 0, massive::casimir(mu, af), 0, af);
  int n = 0;
  for (std::size_t p = 0; p < C.patterns.size() && n < max; p++) {
    const massive::Pattern &P = C.patterns[p];
    const double level = C.groups[P.group].level;
    if (level > levelMax) continue;
    double *o = out + 4 * n++;
    o[0] = T->energy[p]; o[1] = P.ramond; o[2] = level; o[3] = massive::patternCount(C, P);
  }
  return n;
}
// Every state of the catalog's patterns with E ≤ Emax (2π/L, over the NS vacuum): (E, P, count, R, level) records,
// a pattern's states by their momenta (each mode's signs), at most max. Returns how many it wrote.
FORTE_EXPORT int cft_massive_states(int k, double mu, double Emax, double *out, int max, double flux) {
  const massive::Kind kind = kindOf(k);
  if (kind == massive::NONE) return 0;
  const massive::Catalog &C = massive::catalog(kind, mu);
  massive::Tables T;
  const double af = fermionsFlux(kind, mu, flux);
  T.build(C, mu, 1, 0, massive::casimir(mu, af), 0, af);
  int n = 0;
  std::vector<double> dist, next; // counts by momentum, offset by off
  for (const massive::Pattern &P : C.patterns) {
    const double E = massive::patternEnergy(C, T, P);
    if (E > Emax) continue;
    if (C.branches) {
      // by branch: each filled state's momentum ±(|j| ± a_f), in halves of a whole and in a_f, (x, c): P = x/2 + c·a_f
      std::vector<std::pair<std::pair<int, int>, double>> st{{{0, 0}, 1}}, nx;
      const auto spread = [&](const std::vector<std::pair<std::pair<int, int>, double>> &ways) {
        nx.clear();
        for (const auto &[at, c] : st)
          for (const auto &[d, w] : ways) {
            const std::pair<int, int> y{at.first + d.first, at.second + d.second};
            auto it = std::find_if(nx.begin(), nx.end(), [&](const auto &e) { return e.first == y; });
            if (it == nx.end()) nx.push_back({y, c * w}); else it->second += c * w;
          }
        st.swap(nx);
      };
      if (P.ramond && P.zero == 1) spread({{{0, 1}, 1}, {{0, -1}, 1}}); // the zero modes at ±a_f (both: 0)
      for (uint32_t i = P.first; i < P.first + P.count; i++) {
        const int q = C.occ[i].k2, k2 = q >> 1, c = q & 1 ? -1 : 1;
        if (C.occ[i].n == 1) spread({{{k2, c}, 1}, {{-k2, -c}, 1}});
      }
      for (const auto &[at, c] : st) {
        if (n < max) { double *o = out + 5 * n; o[0] = E; o[1] = 0.5 * at.first + at.second * af; o[2] = c; o[3] = P.ramond; o[4] = C.groups[P.group].level; }
        n++;
      }
      continue;
    }
    const int range = 2 * (int)std::ceil(C.levelMax) + 4; // |P| ≤ Σ n|k| ≤ levelMax, in halves
    const int off = range;
    dist.assign(2 * range + 1, 0); dist[off] = P.ramond ? (C.species == 2 ? (P.zero == 1 ? 2 : 1) : 1) : 1;
    for (uint32_t i = P.first; i < P.first + P.count; i++) {
      const int k2 = C.occ[i].k2, m = C.occ[i].n;
      // the n-filled states of |k| by momentum, in halves: (shift, count)
      std::vector<std::pair<int, double>> ways;
      if (C.species == 1) { if (m == 1) ways = {{k2, 1}, {-k2, 1}}; else ways = {{0, 1}}; }
      else if (m == 1 || m == 3) ways = {{k2, 2}, {-k2, 2}};
      else if (m == 2) ways = {{2 * k2, 1}, {0, 4}, {-2 * k2, 1}};
      else ways = {{0, 1}};
      next.assign(2 * range + 1, 0);
      for (int x = 0; x <= 2 * range; x++) {
        if (dist[x] == 0) continue;
        for (const auto &[d, c] : ways) { const int y = x + d; if (y >= 0 && y <= 2 * range) next[y] += dist[x] * c; }
      }
      dist.swap(next);
    }
    for (int x = 0; x <= 2 * range; x++) {
      if (dist[x] == 0) continue;
      if (n < max) { double *o = out + 5 * n; o[0] = E; o[1] = 0.5 * (x - off); o[2] = dist[x]; o[3] = P.ramond; o[4] = C.groups[P.group].level; }
      n++;
    }
  }
  return std::min(n, max);
}
// ---- The tests' hooks ----
// What the menus have chosen, as the engine reads the controls P (2dcft-tree.h): the theory and the radius its family pins
// it at, the branch, what a strike does (the probe the menus ask for), whether it is a strip, S-dual, with a mass, gauged,
// what a slide moves, the mass, the flux and the gauge the ring has, each pickup's operator, and the Rational lock's N; then
// what strikes, the probe and its operator (primaryCode), the share of the Ring temperature it finds at radius R, a quench's
// boundary state and a strip's ends (strip::endCode); and Mode: Mirror's answer (its mirror::Turn, or −1) and the Rotation the
// ring has, into out: 23 numbers
FORTE_EXPORT void cft_tree(const double *P, double R, double *out) {
  const Tree t = treeOf(P);
  const Member m = memberOf(P);
  const Strike s = t.byPrimary ? Strike{} : struckBy(P, t, m);
  const strip::Ends e = t.open ? strip::kept(m.theory, endsOf(P, t)) : strip::Ends{};
  const double v[] = {(double)m.theory, m.R, (double)t.branch, (double)t.asked, (double)t.open, (double)t.dual, (double)t.massive, (double)t.gauged, (double)t.slides,
                      t.mass(P[p::mass]), t.flux(P[p::flux]), t.gauge(P[p::gauge]), (double)t.ear((int)P[p::earL]), (double)t.ear((int)P[p::earR]), (double)lockOf(P),
                      (double)s.probe, primaryCode(s.primary), (double)placeCode(s.primary), t.warmth(s.probe, s.primary, R), boundaryCode(keptBoundary(m.theory, s.probe == QUENCH, quenchOf(P, t))), strip::endCode(e.a), strip::endCode(e.b), t.mirrors ? (double)t.turn : -1, t.rotation(P[p::rotation])};
  std::copy(std::begin(v), std::end(v), out);
}
// The lines an engine sounds now, every ring's: (its key, the line's frequency in Hz, its amplitude, and each pickup's
// weight on it, the left's re and im, the right's) into out, at most max; returns how many
FORTE_EXPORT int cft_sounding(forte::Engine *e, double *out, int max) {
  const auto &engine = *static_cast<CftEngine *>(e);
  int n = 0;
  for (const CftEngine::Voice &v : engine.voices) {
    if (!v.on) continue;
    for (int i = 0; i < v.count && n < max; i++) {
      const int s = v.order[i];
      const double o[] = {(double)v.key, v.w[s] * engine.fs / (2 * 3.14159265358979323846), v.amp[s], v.lr[s], v.li[s], v.rr[s], v.ri[s]};
      std::copy(std::begin(o), std::end(o), out + 7 * n++);
    }
  }
  return n;
}
}
