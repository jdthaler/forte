// storagering-web.cpp — the model's functions the page's views call (storagering/src/storagering-wasm.js) and the tests.

#include "forte/web.h"
#include "storagering-model.h"
#include "storagering-params.h"

using namespace forte::storagering;

extern "C" {
// One key's ring for parameters P and key pressure: frev, fsyn, Qs, sigma, sigmaDelta, chroma, D, mu in out.
FORTE_EXPORT void storagering_ring_of(int key, const double *P, double pressure, double *out) {
  const Ring r = ringOf(key, P, pressure);
  const double v[] = {r.frev, r.fsyn, r.Qs, r.sigma, r.sigmaDelta, r.chroma, r.D, r.mu};
  for (int i = 0; i < 8; i++) out[i] = v[i];
}
// The amplitude-detuning factor N turns after a kick of Z σ, alpha the damping a turn: re and im in out.
FORTE_EXPORT void storagering_detuning(double N, double mu, double alpha, double Z, double *out) {
  const std::complex<double> g = detuning(N, mu, alpha, Z);
  out[0] = g.real(); out[1] = g.imag();
}
FORTE_EXPORT double storagering_chromatic(double D, double rho) { return chromatic(D, rho); }
FORTE_EXPORT double storagering_form_factor(double n, double sigma) { return formFactor(n, sigma); }
// The centroid N turns after a kick of Z σ (constant parameters, P's injection phase error): env and x in out.
FORTE_EXPORT void storagering_centroid(double N, int key, const double *P, double Z, double *out) {
  const Centroid c = centroid(N, ringOf(key, P), Z, P[p::tune], P[p::damping], P[p::phase]);
  out[0] = c.env; out[1] = c.x;
}
}
