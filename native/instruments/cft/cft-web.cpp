// cft-web.cpp — the model's functions the page's views and the tests call (cft/src/cft-wasm.js).

#include <vector>

#include "forte/web.h"
#include "cft-engine.h"
#include "cft-model.h"

using namespace forte::cft;

namespace {
Theory theoryOf(int t) { return static_cast<Theory>(t < 0 ? 0 : t >= THEORIES ? THEORIES - 1 : t); }
}

extern "C" {
// The theory's distinct dimensions up to D with their degeneracies: (Δ, count) pairs in out.
FORTE_EXPORT int cft_spectrum(int t, double R, double D, double *out, int max) {
  std::vector<Line> ls(max);
  const int n = spectrum(theoryOf(t), R, D, ls.data(), max);
  for (int i = 0; i < n; i++) { out[2 * i] = ls[i].delta; out[2 * i + 1] = ls[i].count; }
  return n;
}
// The same with h and h̄ apart: (h, h̄, count) triples.
FORTE_EXPORT int cft_states(int t, double R, double D, double *out, int max) {
  std::vector<State> ss(max);
  const int n = states(theoryOf(t), R, D, ss.data(), max);
  for (int i = 0; i < n; i++) { out[3 * i] = ss[i].h; out[3 * i + 1] = ss[i].hb; out[3 * i + 2] = ss[i].count; }
  return n;
}
FORTE_EXPORT double cft_gap(int t, double R) { return gap(theoryOf(t), R); }
FORTE_EXPORT double cft_gap_of(int t, double R) { return gapOf(theoryOf(t), R); }
FORTE_EXPORT double cft_partition(int t, double R, double tau1, double tau2) { return partition(theoryOf(t), R, tau1, tau2); }
FORTE_EXPORT double cft_partitions(int k) { return partitions(k); }
FORTE_EXPORT double cft_partitions2(int N) { return partitions2(N); }
// The ring in equilibrium, turning at omega: Z, ⟨Δ⟩ and −∂⟨Δ⟩/∂β in out.
FORTE_EXPORT void cft_ensemble(int t, double R, double beta, double omega, double *out) {
  const Ensemble e = ensemble(theoryOf(t), R, beta, omega);
  out[0] = e.Z; out[1] = e.mean; out[2] = e.slope;
}
FORTE_EXPORT double cft_solve_beta(int t, double R, double mean, double omega) { return solveBeta(theoryOf(t), R, mean, omega); }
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
FORTE_EXPORT int cft_moving_families(int t, double R, double D, double *out, int max) {
  std::vector<Family> fs(max);
  const int n = std::min(movingFamilies(theoryOf(t), R, D, fs.data(), max), max);
  for (int i = 0; i < n; i++) { const Family &F = fs[i]; double *o = out + 5 * i; o[0] = F.key; o[1] = F.m; o[2] = F.n; o[3] = F.d0; o[4] = F.count; }
  return n;
}
// What a ring plays, as the engine does: theory t at radius R turning at omega, its lightest line
// at f (Hz), holding eps quanta, lines under fmax, K at most, the second pickup theta (radians)
// round: (key, frequency, amplitude, cos ψ, sin ψ) for each line in out, then its temperature in
// quanta and β (out[5K], out[5K + 1]).
FORTE_EXPORT int cft_ring_lines(int t, double R, double omega, double f, double eps, double fmax, int K, double theta, double *out) {
  static Ring *ring = new Ring();
  static Scratch *scratch = new Scratch();
  std::vector<uint32_t> keys(K);
  std::vector<double> freqs(K), amps(K), cpsi(K), spsi(K);
  ring->start(theoryOf(t));
  ring->update(R, omega, f, eps, fmax, 60);
  const int n = ring->lines(K, theta, *scratch, {keys.data(), freqs.data(), amps.data(), cpsi.data(), spsi.data()});
  for (int i = 0; i < n; i++) { double *o = out + 5 * i; o[0] = keys[i]; o[1] = freqs[i]; o[2] = amps[i]; o[3] = cpsi[i]; o[4] = spsi[i]; }
  out[5 * K] = ring->kT(); out[5 * K + 1] = ring->beta;
  return n;
}
}
