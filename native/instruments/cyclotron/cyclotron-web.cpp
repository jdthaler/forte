// cyclotron-web.cpp — the model's functions the page's views and the tests call
// (cyclotron/src/cyclotron-wasm.js): a beam of its own, which goes the way the engine's do.

#include <memory>

#include "forte/web.h"
#include "cyclotron-model.h"
#include "cyclotron-params.h"

using namespace forte::cyclotron;

namespace {
struct Shown {
  Beam beam;
  Fields field;
  Fft fft{MAX_TABLE};
  std::array<std::complex<double>, MAX_TABLE> work;
  std::array<float, 2 * MAX_TABLE> pulse{};
  std::array<float, 2 * PARTICLES> at{};
};
}

extern "C" {
FORTE_EXPORT double cyclotron_first_orbit(double f) { return firstOrbit(f); }
FORTE_EXPORT double cyclotron_charge_share(double f, double v, const double *P) { return chargeShare(f, v, P); }
FORTE_EXPORT double cyclotron_turn_rate(double f, double share) { return turnRate(f, share); }

FORTE_EXPORT Shown *cyclotron_beam() { return new Shown; }
FORTE_EXPORT void cyclotron_beam_drop(Shown *s) { delete s; }
FORTE_EXPORT void cyclotron_beam_inject(Shown *s, double f, const double *P, int particles) { s->beam.inject(f, P, particles); }
FORTE_EXPORT void cyclotron_beam_release(Shown *s, double seconds) { s->beam.release(seconds); }
// On by `seconds`, in steps of eps of a radian of the core's turning (the engine's own: 0.3); the steps taken.
FORTE_EXPORT int cyclotron_beam_run(Shown *s, double v, const double *P, double seconds, double eps) {
  int steps = 0;
  for (double t = seconds; t > 1e-9 && !s->beam.gone(); steps++) { const double dt = std::min(t, s->beam.stepTime(v, P, eps)); s->beam.step(s->field, v, P, dt); t -= dt; }
  return steps;
}
// left (share), orbit, middle x and y, spread x and y (mm), the core's turning (rad/s), charge, time, how far out it goes round over the orbit (mean and rms, mm)
FORTE_EXPORT void cyclotron_beam_state(Shown *s, double *out) {
  const Bunch &b = s->beam.b;
  const double v[] = {b.n ? (double)b.left / b.n : 0, b.R, b.cx, b.cy, b.spreadX, b.spreadY, b.spin, s->beam.charge, s->beam.time, b.mid, b.broad};
  for (int i = 0; i < 11; i++) out[i] = v[i];
}
// x and y of each particle (mm from the reference orbit: outward, forward); NaN for one that is lost
FORTE_EXPORT float *cyclotron_beam_particles(Shown *s) {
  const Bunch &b = s->beam.b;
  for (int i = 0; i < b.n; i++) { s->at[2 * i] = b.alive[i] ? (float)b.x[i] : NAN; s->at[2 * i + 1] = b.alive[i] ? (float)b.y[i] : NAN; }
  return s->at.data();
}
FORTE_EXPORT int cyclotron_beam_count(Shown *s) { return s->beam.b.n; }
// what the two cups hear in a turn of it (MAX_TABLE pairs), at frequency f up to `top`
FORTE_EXPORT float *cyclotron_beam_pulse(Shown *s, const double *P, double probe, double f, double top) {
  s->beam.listen(P, probe, f, top, s->fft, s->work.data(), s->pulse.data());
  return s->pulse.data();
}
}
