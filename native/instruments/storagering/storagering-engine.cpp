// storagering-engine.cpp — the storage ring's engine.

#include "storagering-engine.h"

#include <algorithm>
#include <cmath>

#include "forte/dsp.h"

namespace forte::storagering {

constexpr double OUT = 0.03;
// The difference signal is read in units of the injected oscillation, as a position monitor's gain
// is set to the beam it watches: 2x̄/b over the beam size times the kick (at least one σ). It then
// starts every note at the same height, whatever the kick and the beam size, and this brings it to
// the other pickups' loudness while its first, fully coherent turns stay under the limiter.
constexpr double DELTA = 2.0;
constexpr double AHEAD = 2;         // turns: a pulse is queued this long before it arrives
constexpr double REACH = 6;         // a pulse is computed out to ±6 of its σ
constexpr double PRESS_TIME = 0.02; // s: a key's pressure is followed with this time constant
constexpr double SLIDE_T = 0.02;    // s: and a key's slide (its chromaticity)

void StorageRingEngine::Voice::inject(double velocity, const double *P) {
  charge = velocity; Z = P[p::kick];
  beam.kick(Z); phiS = 0; phiB = 0; logS = 0;
  released = false; scraped = false; liftK = 1;
}

// Queue the next turn's pulse, then go one turn on. The chromaticity is P's, or glides a turn at a
// time toward the key's slide (and back to P's once the slide is gone); the tune is P's × the key's
// bend, gliding the same way (kept off the integer resonances, between 0.05 and 0.95).
void StorageRingEngine::Voice::schedule(const double *P, const forte::Tuning &tuning, double fs, double slide, double bend) {
  const bool own = slide == slide;
  if (own) slid = true;
  if (!slid) chroma = P[p::chroma];
  else {
    const double to = own ? slide : P[p::chroma];
    chroma = glideTo(chroma, to, T / fs, SLIDE_T);
    if (!own && chroma == to) slid = false;
  }
  const Ring r = ringOf(key, P, press, tuning, chroma);
  T = fs / r.frev;
  const double rho = std::exp(logS) * std::cos(phiS), late = P[p::phase] * rho; // what is left of the arrival times at injection; and the bunch's, in σ
  // the centroid at the pickup, and (its imaginary part) a quarter betatron wavelength on. The bunch
  // late by `late` σ is off in energy with it, and the chromaticity moves its betatron phase
  const std::complex<double> x = Z * chromatic(r.D, rho) * beam.g * std::polar(1.0, phiB + r.D * (late - P[p::phase]));
  const double sig = std::hypot(r.sigma * T, PICKUP_SIGMA * fs);
  const int i = (head + count) % SLOTS;
  pt[i] = next + late * r.sigma * T;
  pw[i] = (charge * T) / (std::sqrt(TAU) * sig); // a pulse of area charge·T: the train's mean is the charge
  pd[i] = P[p::size] * x.real();
  pe[i] = -P[p::size] * x.imag();
  pk[i] = 1 / (2 * sig * sig);
  pr[i] = REACH * sig;
  if (count < SLOTS) count++; else head = (head + 1) % SLOTS;
  const double tau = scraped ? P[p::scrape] * liftK : P[p::lifetime];
  charge *= std::exp(-1 / (r.frev * tau));
  const double alpha = 1 / (r.frev * P[p::damping]);
  beam.turn(r.mu, std::exp(-alpha));
  phiS += TAU * r.Qs;
  bent = glideTo(bent, bend, T / fs, SLIDE_T);
  phiB += TAU * std::clamp(P[p::tune] * bent, 0.05, 0.95);
  logS -= 2 * alpha;
  press += (pressTarget - press) * (1 - std::exp(-1 / (r.frev * PRESS_TIME)));
  next += T;
}

StorageRingEngine::StorageRingEngine(double fs) : Engine(fs) { voices.reserve(kMaxVoices + 1); }

void StorageRingEngine::setParams(const double *p) {
  for (int i = 0; i < p::count; i++) P[i] = p[i];
  tuning = tuningOf(P.data());
  hasParams = true;
}

void StorageRingEngine::setSustain(bool on) {
  sustain = on;
  if (!on) for (Voice &v : voices) if (v.released && !v.scraped) { v.scraped = true; v.liftK = 1; }
}

void StorageRingEngine::noteOn(int key, double velocity) {
  if (!hasParams) return;
  Voice *v = nullptr;
  for (Voice &x : voices) if (x.key == key) { v = &x; break; }
  if (!v) {
    Voice nv;
    nv.key = key;
    nv.T = fs / (keyFreq(key) * tuning.ratio(key));
    nv.next = 0.5 * nv.T; // the first arrival, half a turn in
    voices.push_back(nv);
    v = &voices.back();
  }
  v->inject(velocity, P.data());
  v->chroma = expr.slideOr(key, P[p::chroma]); v->slid = false; // a slide starts there
  v->bent = expr.bendOf(key); // and a bend
  // Quality: past 24 beams stored at Medium and 12 at Low, the oldest still stored is scraped away
  // (as when its key is let go)
  if (quality != Quality::high) {
    int stored = 0;
    for (const Voice &x : voices) stored += !x.scraped;
    if (stored > pick(kMaxVoices, 24, 12)) for (Voice &x : voices) if (!x.scraped && &x != v) { x.scraped = true; break; }
  }
  if ((int)voices.size() > kMaxVoices) voices.erase(voices.begin()); // the oldest goes
}

// Lift: how the beam is dumped: a slow lift scrapes it away over up to four times the usual, a
// fast one fires the abort kicker (a quarter of it).
void StorageRingEngine::noteOff(int key, double velocity) {
  const double s = liftScale(velocity);
  for (Voice &v : voices) if (v.key == key && !v.released) { v.released = true; if (!sustain) { v.scraped = true; v.liftK = s * s; } }
}

void StorageRingEngine::pressure(double value, int key) {
  for (Voice &v : voices) if (key < 0 || key == v.key) v.pressTarget = value;
}

void StorageRingEngine::process(float *L, float *R, int n) {
  for (int i = 0; i < n; i++) L[i] = R[i] = 0;
  if (!hasParams) return;
  const int mode = (int)P[p::pickup]; // 0: two pickups a quarter betatron wavelength apart, one plate of each; 1: one plate; 2: its pickup's two plates, one less the other
  const double a = std::exp((-TAU * P[p::cutoff]) / fs);
  for (Voice &v : voices) {
    const double dg = mode == 2 ? DELTA / (P[p::size] * std::max(v.Z, 1.0)) : 1;
    for (int i = 0; i < n; i++) {
      const double t = v.t;
      while (t >= v.next - AHEAD * v.T) v.schedule(P.data(), tuning, fs, expr.slideOr(v.key, NAN), expr.bendOf(v.key));
      while (v.count && t > v.pt[v.head] + v.pr[v.head]) { v.head = (v.head + 1) % SLOTS; v.count--; } // pulses gone by
      double s = 0, dsum = 0, esum = 0;
      for (int j = 0, k = v.head; j < v.count; j++, k = (k + 1) % SLOTS) {
        const double u = t - v.pt[k];
        if (u > -v.pr[k] && u < v.pr[k]) { const double g = v.pw[k] * std::exp(-u * u * v.pk[k]); s += g; dsum += g * v.pd[k]; esum += g * v.pe[k]; }
      }
      const double xl = mode == 2 ? dg * dsum : s + dsum, xr = mode == 0 ? s + esum : xl;
      v.hl1 = a * (v.hl1 + xl - v.hl0); v.hl0 = xl;
      v.hr1 = a * (v.hr1 + xr - v.hr0); v.hr0 = xr;
      L[i] = (float)(L[i] + OUT * v.hl1); // a Float32Array's +=
      R[i] = (float)(R[i] + OUT * v.hr1);
      v.t = t + 1;
    }
  }
  std::erase_if(voices, [](const Voice &v) { return v.scraped && v.charge < 1e-4; }); // finished voices, in place
}

} // namespace forte::storagering
