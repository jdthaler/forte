// cyclotron-engine.cpp — the Vortex Cyclotron's engine (cyclotron-engine.h).

#include "cyclotron-engine.h"

#include <algorithm>
#include <cmath>

#include "forte/dsp.h"
#include "forte/fdlibm.h"

namespace forte::cyclotron {

constexpr double OUT = 0.025;
constexpr double RISE = 0.003;      // s: a note's first turns fade in this fast
constexpr double SLIDE_T = 0.02;    // s: a probe, and a bend, glide with this time constant
constexpr double CUT = 0.012;       // s: a beam that makes room for another is thrown out this fast
constexpr double STEP[] = {0.35, 0.35, 0.4}; // rad: the core's turning in a step, by quality

CyclotronEngine::CyclotronEngine(double fs) : Engine(fs), work(MAX_TABLE), top(std::min(17000.0, 0.45 * fs)) {
  for (int i = 0; i < kPool; i++) voices.push_back(std::make_unique<Voice>());
}

void CyclotronEngine::setParams(const double *p) {
  for (int i = 0; i < p::count; i++) P[i] = p[i];
  tuning = tuningOf(P.data());
  for (int i = 0; i < active; i++) voices[i]->f = forte::keyFreq(voices[i]->key) * tuning.ratio(voices[i]->key);
  hasParams = true;
}

// The velocity a note's charge is as great as now: its strike's, and what its key's pressure adds, or
// (MPE's own pressure) sets in its place (forte/press.h Held).
double CyclotronEngine::heldAt(const Voice &v) const {
  const double p = pressed.of(v.key), base = v.held.vel(v.strike, p);
  return v.held.own ? std::max(base, 0.0) : base + p * std::max(1.25 - base, 0.25);
}

void CyclotronEngine::listen(Voice &v, Table &t) {
  const double f = v.f * v.bent * fdlibm::pow(2.0, wheel * kBendSemitones / 12);
  t.size = Beam::tableSize(f, top);
  const Fft &fft = t.size == 256 ? f256 : t.size == 512 ? f512 : f1024;
  float *a = t.v.data() + 2;
  v.beam.listen(P.data(), v.probe, f, top, fft, work.data(), a);
  const int n = t.size;
  for (int c = 0; c < 2; c++) { a[c - 2] = a[2 * (n - 1) + c]; a[2 * n + c] = a[c]; a[2 * (n + 1) + c] = a[2 + c]; }
}

void CyclotronEngine::advance(Voice &v) {
  fields.cheap = quality != Quality::high;
  const double dt = v.beam.stepTime(v.v, P.data(), STEP[(int)quality]);
  v.probe = glideTo(v.probe, expr.slideOr(v.key, P[p::probe]), dt, SLIDE_T);
  Table &t = v.tables[(v.now + 2) % 3];
  if (v.beam.gone()) { t.size = 256; t.v.fill(0); v.last = true; }
  else { v.beam.step(fields, v.v, P.data(), dt); listen(v, t); }
  v.lenNext = std::max(dt * fs, 32.0);
  v.ready = true;
}

void CyclotronEngine::extract(Voice &v, double seconds) {
  if (v.out) return;
  v.out = true;
  v.beam.release(std::max(seconds, 0.01));
}

void CyclotronEngine::setSustain(bool on) {
  sustain = on;
  if (!on) for (int i = 0; i < active; i++) if (voices[i]->released) extract(*voices[i], P[p::extract]);
}

void CyclotronEngine::noteOn(int key, double velocity) {
  if (!hasParams) return;
  // the key's own beam, if it still circles, makes way for the new one; and past the quality's number
  // of beams the oldest goes
  int circling = 0;
  for (int i = 0; i < active; i++) { if (voices[i]->key == key) extract(*voices[i], CUT); circling += !voices[i]->out; }
  const int most = pick(16, 10, 6);
  for (int i = 0; i < active && circling >= most; i++) if (!voices[i]->out) { extract(*voices[i], CUT); circling--; }
  if (active == kPool) { std::rotate(voices.begin(), voices.begin() + 1, voices.end()); active--; }
  int waiting = 0;
  for (int i = 0; i < active; i++) waiting += !voices[i]->ready;
  Voice &v = *voices[active++];
  v.key = key;
  v.f = forte::keyFreq(key) * tuning.ratio(key);
  v.strike = velocity;
  pressed.reset(key);
  v.held.start();
  v.v = heldAt(v);
  v.gain = fdlibm::pow(v.v, STRIKE); v.rise = 0;
  v.bent = expr.bendOf(key); v.probe = expr.slideOr(key, P[p::probe]);
  v.released = v.out = v.last = v.ready = false;
  v.ph = 1 - std::min(0.5, 0.1 + 0.004 * v.f); // the bunch comes by within a few milliseconds
  v.now = 0;
  v.beam.inject(v.f, P.data(), pick(PARTICLES, 1536, 1024));
  listen(v, v.tables[0]);
  v.tables[1] = v.tables[0];
  v.at = 0; v.len = (0.005 + 0.0007 * waiting) * fs;
}

// Lift: how fast the septum moves in, from four times the extraction time to a quarter of it.
void CyclotronEngine::noteOff(int key, double velocity) {
  const double s = liftScale(velocity);
  for (int i = 0; i < active; i++) {
    Voice &v = *voices[i];
    if (v.key == key && !v.released) { v.released = true; if (!sustain) extract(v, P[p::extract] * s * s); }
  }
}

void CyclotronEngine::pressure(double value, int key) {
  pressed.set(value, key, ownPressure);
  for (int i = 0; i < active; i++) voices[i]->held.pressed(key, voices[i]->key, ownPressure);
}

void CyclotronEngine::process(float *L, float *R, int n) {
  for (int i = 0; i < n; i++) L[i] = R[i] = 0;
  if (!hasParams || !active) return;
  const double dt = n / fs;
  wheel = glideTo(wheel, wheelTo, dt, SLIDE_T);
  const double shift = fdlibm::pow(2.0, wheel * kBendSemitones / 12);
  // the steps due soonest first: as many a block as the beams need on average, and any that can't wait
  for (int i = 0; i < active; i++) credit += n / voices[i]->lenNext;
  for (;;) {
    Voice *next = nullptr;
    for (int i = 0; i < active; i++) { Voice &v = *voices[i]; if (!v.ready && !v.last && (!next || v.len - v.at < next->len - next->at)) next = &v; }
    if (!next || (credit < 1 && next->len - next->at > n)) break;
    advance(*next);
    credit = std::max(credit - 1, 0.0);
  }
  credit = std::min(credit, 1.0);
  for (int i = 0; i < active; i++) {
    Voice &v = *voices[i];
    v.held.step(dt);
    const double to = heldAt(v);
    v.v = glideTo(v.v, to, dt, PRESS_GLIDE);
    const double g1 = fdlibm::pow(v.v, STRIKE) * v.beam.charge, dg = (g1 - v.gain) / n, up = 1 / (RISE * fs);
    v.bent = glideTo(v.bent, expr.bendOf(v.key), dt, SLIDE_T);
    const double inc = v.f * v.bent * shift / fs;
    for (int s = 0; s < n; s++) {
      if (v.at >= v.len) { // on to the next table
        if (v.last) { v.now = -1; break; }
        if (!v.ready) advance(v);
        v.at -= v.len; v.len = v.lenNext; v.now = (v.now + 1) % 3; v.ready = false;
      }
      const double mix = v.at / v.len;
      double l = 0, r = 0;
      for (int k = 0; k < 2; k++) {
        const Table &t = v.tables[(v.now + k) % 3];
        const double x = v.ph * t.size; const int j = (int)x; const double u = x - j, w = k ? mix : 1 - mix;
        const float *a = t.v.data() + 2 * j; // the one before
        const double c0 = u * (-0.5 + u * (1 - 0.5 * u)), c1 = 1 + u * u * (-2.5 + 1.5 * u), c2 = u * (0.5 + u * (2 - 1.5 * u)), c3 = u * u * (-0.5 + 0.5 * u);
        l += w * (c0 * a[0] + c1 * a[2] + c2 * a[4] + c3 * a[6]);
        r += w * (c0 * a[1] + c1 * a[3] + c2 * a[5] + c3 * a[7]);
      }
      if (v.rise < 1) v.rise = std::min(1.0, v.rise + up);
      v.gain += dg;
      const double g = OUT * v.gain * v.rise;
      L[s] = (float)(L[s] + g * l); R[s] = (float)(R[s] + g * r);
      v.ph += inc; if (v.ph >= 1) v.ph -= (int)v.ph;
      v.at += 1;
    }
    v.gain = g1;
  }
  // the beams that are out make room, the others keeping their order
  int kept = 0;
  for (int i = 0; i < active; i++) if (voices[i]->now >= 0) { if (kept != i) std::swap(voices[kept], voices[i]); kept++; }
  active = kept;
}

} // namespace forte::cyclotron
