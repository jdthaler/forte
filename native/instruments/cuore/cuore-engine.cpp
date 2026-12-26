// cuore-engine.cpp — CUORE's engine (cuore-engine.h).

#include "cuore-engine.h"

#include <algorithm>
#include <cmath>
#include <numbers>

#include "forte/fdlibm.h"

namespace forte::cuore {

constexpr double BEND_T = 0.01;    // s: the pitch wheel's glide
constexpr double QUIET = 1e-5;     // a let-go crystal is silent once it is this close to rest
constexpr double OFFSET = 0.1;     // the offset follows the pulses' mean from a tenth of the note's frequency down (5 Hz at least)
constexpr int QUICK = 8;           // the steps a sample takes, at least, just after a pulse the crystal passes on faster than they are
constexpr int FRAME = 1600;        // samples between the page's frames (30 a second)

// Each sample of the sound is the voltage averaged under a cubic B-spline two samples wide each way,
// the anti-aliasing filter: read at one instant a sample, a pulse as short as a sample or two would
// come out as high as where it happened to land. The voltage in a sample goes into the averages
// about four, two samples late in all. Over a step from t0 to t1 of the sample it is taken as a
// straight line and Simpson's rule sums it: exact for the weights' cubics, so that they add up to
// the step's length however a pulse splits the sample, and a steady voltage stays steady.
struct Smooth {
  double a[4] = {}, b[4] = {}; // the shares of the voltage at the step's start and at its end
  Smooth() = default;
  Smooth(double t0, double t1) {
    double w0[4], wm[4], w1[4];
    weights(t0, w0); weights(0.5 * (t0 + t1), wm); weights(t1, w1);
    for (int c = 0; c < 4; c++) { a[c] = (t1 - t0) / 6 * (w0[c] + 2 * wm[c]); b[c] = (t1 - t0) / 6 * (w1[c] + 2 * wm[c]); }
  }
  static void weights(double t, double *w) {
    const double s = 1 - t;
    w[0] = s * s * s / 6; w[1] = 2.0 / 3 - t * t * (1 - t / 2); w[2] = 2.0 / 3 - s * s * (1 - s / 2); w[3] = t * t * t / 6;
  }
};
static void add(double *acc, const double *share, double x) { for (int c = 0; c < 4; c++) acc[c] += share[c] * x; }

CuoreEngine::CuoreEngine(double fs) : Engine(fs), dcL(5, fs), dcR(5, fs) { voices.resize(kMaxVoices); }

void CuoreEngine::setParams(const double *p) {
  for (int i = 0; i < p::count; i++) P[i] = p[i];
  hasParams = true;
  bolo.set(P.data());
  rest = bolo.equilibrium();
  for (Voice &v : voices) if (v.active && v.own) bias(v);
  speedup = P[p::periodA4] * 440;
  dtReal = speedup / fs;
}

void CuoreEngine::bias(Voice &v) {
  std::array<double, p::count> Q = P;
  Q[p::bias] = v.bias;
  v.bolo.set(Q.data());
  v.rest = v.bolo.equilibrium();
}

int CuoreEngine::voiceCount() const {
  int n = 0;
  for (const Voice &v : voices) n += v.active;
  return n;
}

void CuoreEngine::bend(double value) { wheelTarget = fdlibm::pow(2.0, std::clamp(value, -1.0, 1.0) * kBendSemitones / 12); }

void CuoreEngine::pressure(double value, int key) {
  value = std::clamp(value, 0.0, 1.0);
  if (key < 0) { chanPress = value; return; }
  for (Voice &v : voices) if (v.active && v.key == key) { v.press = value; if (v.held && ownPressure) v.hold.came(); }
}

void CuoreEngine::setSustain(bool on) {
  sustain = on;
  if (!on) for (Voice &v : voices) if (v.active && !v.held && v.sinceEnd < 0) v.sinceEnd = 0;
}

void CuoreEngine::noteOn(int key, double velocity) {
  if (!hasParams) return;
  Voice *slot = nullptr;
  for (Voice &v : voices) if (v.active && v.key == key) { slot = &v; break; } // its crystal, perhaps still warm
  if (!slot) {
    // Quality: past 24 crystals at Medium and 12 at Low (48 at High), the oldest's heater stops
    int live = 0;
    Voice *oldest = nullptr;
    for (Voice &v : voices) {
      if (!v.active) { if (!slot) slot = &v; continue; }
      if (v.sinceEnd < 0) { live++; if (!oldest || v.age < oldest->age) oldest = &v; }
    }
    if (oldest && live >= maxVoices()) { oldest->held = false; oldest->sinceEnd = 0; }
    if (!slot) for (Voice &v : voices) if (!slot || v.age < slot->age) slot = &v; // every crystal in use: the oldest goes
    // a slide before the strike: this crystal's own bias, its thermistor at rest there
    const double b = expr.slideOr(key, NAN);
    slot->own = b == b && b != P[p::bias];
    if (slot->own) { slot->bias = std::clamp(b, 0.2, 30.0); bias(*slot); }
    slot->y = restOf(*slot);
    for (double &a : slot->acc) a = 0;
    slot->off = 0;
    slot->press = 0;
    slot->bendNow = wheel * expr.bendOf(key);
    std::tie(slot->gl, slot->gr) = keyPan(key);
  }
  Voice &v = *slot;
  v.active = true; v.held = true; v.key = key; v.vel = velocity; v.age = clock++; v.quiet = 0; v.hold.start();
  v.sinceEnd = -1; // the heater fires
  v.fadeLeft = 0; v.cut = 1; v.g = 1;
  v.phase = 1;     // at once: the first pulse is the attack
}

// Lift: a slow lift fades the pulses out (the heater fires on, ever weaker, for up to 0.5 s); a fast
// one cuts the crystal's cooling tail short (the read-out closing over 30 ms at the fastest).
void CuoreEngine::noteOff(int key, double velocity) {
  const double s = liftScale(velocity), t = liftPast(velocity);
  for (Voice &v : voices) {
    if (!(v.active && v.key == key && v.held)) continue;
    v.held = false;
    if (sustain) continue;
    if (s > 1) { v.fade = v.fadeLeft = 0.5 * (s - 1); continue; }
    v.sinceEnd = 0;
    if (t > 0) v.cut = std::exp(-t / (0.03 * fs));
  }
}

void CuoreEngine::process(float *L, float *R, int n) {
  for (int i = 0; i < n; i++) L[i] = R[i] = 0;
  if (!hasParams) return;
  wheel = glideTo(wheel, wheelTarget, n / fs, BEND_T);
  // substeps a sample: steps of at most 15 ms of the crystal's time (at most 8 at High, 2 at Medium, 1 at Low)
  sub = std::clamp((int)std::ceil(dtReal / H_MAX), 1, pick(8, 2, 1));
  scale = P[p::gain] / ADC_FULL;
  // the sounding voices, sample by sample
  Voice *on[kMaxVoices];
  int count = 0;
  const auto tuning = tuningOf(P.data());
  for (Voice &v : voices) {
    if (!v.active) continue;
    v.bendNow = glideTo(v.bendNow, wheel * expr.bendOf(v.key), n / fs, BEND_T);
    v.inc = keyFreq(v.key) * tuning.ratio(v.key) * v.bendNow / fs;
    v.offRate = 1 - std::exp(-2 * std::numbers::pi * std::max(5 / fs, OFFSET * v.inc));
    const double pr = std::max(v.press, chanPress);
    if (v.held) v.hold.step(n / fs);
    v.E = P[p::energy] * MEV * v.hold.vel(v.vel, pr) * (1 + pr); // the strike's, or its own pressure once that comes
    if (v.fadeLeft > 0) { // a slow lift: the pulses fade out
      v.E *= v.fadeLeft / v.fade;
      if ((v.fadeLeft -= n / fs) <= 0) { v.fadeLeft = 0; v.sinceEnd = 0; }
    }
    v.firing = v.sinceEnd < 0; // the heater fires while the key or the pedal holds it
    on[count++] = &v;
  }
  // the shares of the voltage at each end of the sample's substeps
  double at[9][4] = {};
  for (int s = 0; s < sub; s++) {
    const Smooth w((double)s / sub, (double)(s + 1) / sub);
    for (int c = 0; c < 4; c++) { at[s][c] += w.a[c]; at[s + 1][c] += w.b[c]; }
  }
  for (int i = 0; i < n; i++) {
    // the crystals whose heaters fire this sample step on their own, split where the pulse lands;
    // the rest together
    Bolometer::State *plain[kMaxVoices];
    Voice *of[kMaxVoices];
    int k = 0;
    for (int j = 0; j < count; j++) {
      Voice &v = *on[j];
      if (!v.active) continue;
      const Bolometer &b = boloOf(v);
      const double r = restOf(v)[0];
      // m steps from t0 to t1 of the sample, the voltage into the averages as they go: even ones, or
      // (after a pulse into a crystal that passes it on within a step) short at first and longer on
      auto across = [&](double t0, double t1, int m, bool quick) {
        if (quick) m = std::max(m, QUICK);
        for (int s = 0; s < m; s++) {
          const double x0 = (double)s / m, x1 = (double)(s + 1) / m;
          const double from = t0 + (t1 - t0) * (quick ? x0 * x0 : x0), to = t0 + (t1 - t0) * (quick ? x1 * x1 : x1);
          const Smooth w(from, to);
          add(v.acc, w.a, r - v.y[0]);
          b.safeStep(v.y, (to - from) * dtReal, 6);
          add(v.acc, w.b, r - v.y[0]);
        }
      };
      if (v.firing && v.phase + v.inc >= 1) {
        const double lands = std::clamp((1 - v.phase) / v.inc, 0.0, 1.0); // where in the sample it does
        v.quick = b.crystalTime(restOf(v)) < 2 * dtReal / sub;
        if (lands > 0) across(0, lands, std::max(1, (int)std::ceil(lands * sub)), false);
        b.kick(v.y, v.E);
        if (lands < 1) across(lands, 1, Bolometer::stepsAfterKick((1 - lands) * dtReal, std::max(1, (int)std::ceil((1 - lands) * sub))), v.quick);
        v.phase += v.inc - 1;
      } else if (v.quick) { // the sample after such a pulse, which may have landed at the last one's end
        across(0, 1, sub, true);
        v.quick = false;
        if (v.firing) v.phase += v.inc;
      } else {
        add(v.acc, at[0], r - v.y[0]);
        if (v.own) { // on its own bolometer
          Bolometer::State *one[1] = {&v.y};
          for (int s = 1; s <= sub; s++) { b.stepMany(one, 1, dtReal / sub); add(v.acc, at[s], v.rest[0] - v.y[0]); }
        } else { plain[k] = &v.y; of[k++] = &v; }
        if (v.firing) v.phase += v.inc;
      }
    }
    for (int s = 1; s <= sub; s++) {
      bolo.stepMany(plain, k, dtReal / sub);
      for (int j = 0; j < k; j++) add(of[j]->acc, at[s], rest[0] - of[j]->y[0]);
    }
    for (int j = 0; j < count; j++) {
      Voice &v = *on[j];
      if (!v.active) continue;
      // the thermistor's voltage falls as it warms: the pulse, amplified, less the offset that keeps
      // the pulses' mean off the digitiser's scale (on the high keys they pile up far above it)
      const double x = scale * v.acc[0];
      v.off += v.offRate * (x - v.off);
      const double y = std::clamp(x - v.off, -1.0, 1.0) * v.g;
      v.acc[0] = v.acc[1]; v.acc[1] = v.acc[2]; v.acc[2] = v.acc[3]; v.acc[3] = 0;
      if (v.cut != 1) v.g *= v.cut;
      L[i] += (float)(v.gl * y);
      R[i] += (float)(v.gr * y);
      if (!v.firing) {
        v.sinceEnd += 1 / fs;
        v.quiet = std::fabs(y) < QUIET ? v.quiet + 1 : 0;
        if (v.quiet > 512 || v.sinceEnd > 10) v.active = false;
      }
    }
  }
  for (int i = 0; i < n; i++) { L[i] = (float)dcL.run(L[i]); R[i] = (float)dcR.run(R[i]); }
  dcL.settle(); dcR.settle();
  // the page's frame: each sounding crystal's state (6 a message)
  if ((frame += n) >= FRAME) {
    frame = 0;
    Message m;
    m.type = 0;
    int k = 0;
    for (const Voice &v : voices) {
      if (!v.active || k == 6) continue;
      const float s[] = {(float)v.key, (float)v.y[0], (float)v.y[1], (float)v.y[2], (float)v.y[3]};
      for (int j = 0; j < 5; j++) m.values[5 * k + j] = s[j];
      k++;
    }
    m.count = 5 * k;
    post(m);
  }
}

} // namespace forte::cuore
