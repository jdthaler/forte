// breitwigner-engine.cpp — the Breit-Wigner Keyboard's engine (breitwigner-engine.h).

#include "breitwigner-engine.h"

#include <algorithm>
#include <cmath>

#include "forte/dsp.h"
#include "forte/fdlibm.h"

namespace forte::breitwigner {

namespace fd = forte::fdlibm;
constexpr double OUT = 0.3;     // a state made at full velocity, as it is heard
constexpr double FLOOR = 1e-5;  // |ψ| under which a state is gone (100 dB under a full one)
constexpr double GLIDE = 0.02;  // s: a width or a boost follows its control, wheel or finger this fast

void BreitWignerEngine::setParams(const double *p) {
  for (int i = 0; i < p::count; i++) P[i] = p[i];
  hasParams = true;
  for (int key = 0; key < KEYS; key++) if (states[key].on) states[key].mass = keyMass(key, P.data()); // the tuning may have moved
}

int BreitWignerEngine::voiceCount() const {
  int n = 0;
  for (const State &s : states) n += s.on;
  return n;
}

// The pedal keeps the key-up channel shut; let go, it opens for every key that is up.
void BreitWignerEngine::setSustain(bool on) {
  sustain = on;
  if (!on) for (State &s : states) if (s.on && !s.down) s.open = true;
}

void BreitWignerEngine::allNotesOff() {
  for (State &s : states) { s.on = false; s.down = false; s.open = false; s.zr = s.zi = 0; s.form = 0; s.dr = s.di = 0; s.press = {}; s.heavy = {}; }
  presses.clear();
}

// A key's state, with nothing in it yet: its mass, width and boost as its key, the controls and the hands have them now.
void BreitWignerEngine::begin(int key) {
  State &s = states[key];
  s = {};
  s.on = true;
  s.mass = keyMass(key, P.data());
  s.share = keyShare(key, expr.slideOr(key, P[p::width]), P[p::power]);
  const double w = wheel > 0 ? fd::pow(2.0, wheel * kBendSemitones / 12) : 1;
  s.gamma = w * expr.bendOf(key);
}

// A key makes its state, added to what the key still holds (amplitudes add, so a second strike
// can raise or cancel the first). With no Formation time it is made at once: an amplitude of the
// key's velocity on the real axis, so the note starts from nothing, as a sine. Otherwise the key
// starts a source, turning with the state, that runs while the key is held, for that time at
// most: as strong as makes the velocity's amplitude in the whole time, at the width the state has
// now (formed(), breitwigner-model.h). A source still running from the last strike stops. The key
// is down again, so its key-up channel shuts. With the control on, the same strike, or the same
// source, makes its heavier state too.
void BreitWignerEngine::noteOn(int key, double velocity) {
  if (!hasParams || key < 0 || key >= KEYS) return;
  State &s = states[key];
  presses.reset(key);
  if (!s.on) begin(key);
  s.down = true; s.open = false; s.lift = 1;
  const int n = (int)std::lround(P[p::formation] * fs);
  s.heavy.made = P[p::heavier] > 0.5;
  if (n < 1) {
    s.form = 0; s.dr = s.di = 0; s.zr += velocity;
    if (s.heavy.made) s.heavy.zr += HEAVY_AMP * velocity;
    return;
  }
  const Lab lab = boosted(s.mass, totalWidth(s.mass, s.share, 0), s.gamma); // its key-up channel shut
  s.form = n; s.dr = velocity / formed(n / fs, lab.fwhm); s.di = 0;
}

// The key's source stops. Lift: how wide the key-up channel opens: half as wide for the slowest
// lift, twice for the fastest.
void BreitWignerEngine::noteOff(int key, double velocity) {
  if (key < 0 || key >= KEYS) return;
  State &s = states[key];
  if (!s.down) return;
  s.down = false; s.form = 0; s.dr = s.di = 0;
  s.lift = 1 / liftScale(velocity);
  if (!sustain) s.open = true;
}

void BreitWignerEngine::frame() {
  int left = 0;
  for (const State &s : states) left += s.on ? 1 + s.heavy.rings() : 0;
  if (left == 0 && told) return;
  told = left == 0;
  Message m;
  m.type = kFrame;
  int c = 0;
  for (int key = 0; key < KEYS; key++) {
    const State &s = states[key];
    if (!s.on) continue;
    const auto put = [&](double id, double zr, double zi, double f, double fwhm) {
      const double vals[4] = {id, std::sqrt(zr * zr + zi * zi), f, fwhm};
      for (int i = 0; i < 4; i++) m.values[4 * c + i] = (float)vals[i];
      left--;
      if (++c == FRAME_STATES) { m.count = (uint16_t)(4 * c); m.key = (int16_t)left; post(m); c = 0; }
    };
    put(key, s.zr, s.zi, s.f, s.fwhm);
    if (s.heavy.rings()) put(key + HEAVIER, s.heavy.zr, s.heavy.zi, s.heavy.f, s.heavy.fwhm);
  }
  if (c > 0 || told) { m.count = (uint16_t)(4 * c); m.key = 0; post(m); }
}

void BreitWignerEngine::process(float *L, float *R, int n) {
  for (int i = 0; i < n; i++) L[i] = 0;
  if (hasParams) {
    const double dt = n / fs;
    // the wheel is a boost too: up only (no frame sees a state with less than its rest energy)
    const double wheelG = wheel > 0 ? fd::pow(2.0, wheel * kBendSemitones / 12) : 1;
    for (int key = 0; key < KEYS; key++) {
      State &s = states[key];
      if (!s.on) { // decayed away, but its key is still down: a press makes its state again, from nothing
        if (!s.down || !(presses.of(key) > 0)) continue;
        begin(key);
        s.down = true;
      }
      s.share = glideTo(s.share, keyShare(key, expr.slideOr(key, P[p::width]), P[p::power]), dt, GLIDE);
      s.gamma = glideTo(s.gamma, wheelG * expr.bendOf(key), dt, GLIDE);
      s.press.follow(s.down ? presses.of(key) : 0, n, fs);
      // partial widths add: its own and the key-up channel's once it is open
      const double channels = s.open ? P[p::release] * s.lift : 0;
      const Lab lab = boosted(s.mass, totalWidth(s.mass, s.share, channels), s.gamma);
      s.f = lab.f; s.fwhm = lab.fwhm;
      if (lab.f != s.fc || lab.fwhm != s.wc) { // e^((−πΓ + 2πif)/fs): exact for a state left alone
        const double r = fd::exp(-(TAU / 2) * lab.fwhm / fs), a = TAU * lab.f / fs;
        s.ur = fd::cos(a); s.ui = fd::sin(a);
        s.rr = r * s.ur; s.ri = r * s.ui; s.r = r;
        s.k = formed(1 / fs, lab.fwhm);
        s.fc = lab.f; s.wc = lab.fwhm;
      }
      double zr = s.zr, zi = s.zi, dr = s.dr, di = s.di;
      const double rr = s.rr, ri = s.ri, ur = s.ur, ui = s.ui, k = s.k;
      int fed = std::min(n, s.form);
      // Press: production, a beam at the state's own energy making it as it decays, in step with it: a
      // source of πΓ·T a second, so each sample adds (1 − r)·T to |ψ| as it loses (1 − r)·|ψ|, and |ψ|
      // goes to T = Press × p (the amplitude a key at full velocity makes is 1: how hard it was struck
      // is the attack's alone) at the line's own rate, T + (|ψ₀| − T)·e^(−πΓt), from whatever is left
      // of the state, or from nothing. While the key's own source runs (the Formation time), that
      // source makes it.
      const bool beam = s.form == 0 && s.press.on();
      if (beam) {
        const double m = std::sqrt(zr * zr + zi * zi), a = TAU / 2 * lab.fwhm * P[p::press] * s.press.p;
        dr = m > 0 ? a * zr / m : a; di = m > 0 ? a * zi / m : 0;
        fed = n;
      }
      Heavier &q = s.heavy;
      if (q.made || q.rings()) { // the same source feeds it, turning at the note's mass, not its own
        const Lab up = boosted(s.mass * HEAVY_MASS, totalWidth(s.mass * HEAVY_MASS, s.share * HEAVY_SHARE, channels), s.gamma);
        q.f = up.f; q.fwhm = up.fwhm;
        if (up.f != q.fc || up.fwhm != q.wc) {
          const double r = fd::exp(-(TAU / 2) * up.fwhm / fs), a = TAU * up.f / fs;
          q.rr = r * fd::cos(a); q.ri = r * fd::sin(a);
          const Off k2 = formedOff(1 / fs, up.fwhm, up.f - lab.f);
          q.kr = HEAVY_AMP * k2.re; q.ki = HEAVY_AMP * k2.im;
          q.fc = up.f; q.wc = up.fwhm;
        }
        const bool carried = up.f < 0.49 * fs;
        const int by = q.made ? fed : 0;
        double hr = q.zr, hi = q.zi, er = dr, ei = di;
        for (int i = 0; i < n; i++) {
          if (carried) L[i] = (float)(L[i] + OUT * hi);
          double t = hr * q.rr - hi * q.ri; hi = hr * q.ri + hi * q.rr; hr = t;
          if (i < by) {
            t = er * ur - ei * ui; ei = er * ui + ei * ur; er = t;
            hr += q.kr * er - q.ki * ei; hi += q.kr * ei + q.ki * er;
          }
        }
        if (hr * hr + hi * hi < FLOOR * FLOOR && !(by > 0)) hr = hi = 0;
        q.zr = hr; q.zi = hi;
      }
      const bool heard = lab.f < 0.49 * fs; // boosted past what the sample rate carries, it turns unheard
      int i = 0;
      // fed by its source: z ← r·z + k·d, with d turned first, exact for a source that turns with
      // the state (the integral over the sample of the source, decaying from where it entered)
      for (; i < fed; i++) {
        if (heard) L[i] = (float)(L[i] + OUT * zi);
        double t = zr * rr - zi * ri; zi = zr * ri + zi * rr; zr = t;
        t = dr * ur - di * ui; di = dr * ui + di * ur; dr = t;
        zr += k * dr; zi += k * di;
      }
      if (heard) {
        for (; i < n; i++) {
          L[i] = (float)(L[i] + OUT * zi); // a Float32Array's +=
          const double t = zr * rr - zi * ri; zi = zr * ri + zi * rr; zr = t;
        }
      } else {
        for (; i < n; i++) { const double t = zr * rr - zi * ri; zi = zr * ri + zi * rr; zr = t; }
      }
      if (!beam) s.form -= fed;
      if (s.form == 0) dr = di = 0;
      s.zr = zr; s.zi = zi; s.dr = dr; s.di = di;
      const double e = zr * zr + zi * zi + q.zr * q.zr + q.zi * q.zi;
      if (s.form > 0 || beam ? !std::isfinite(e) : !(e > FLOOR * FLOOR)) { // decayed (or not a number): gone
        const bool down = s.down && std::isfinite(e); // (its key may still be held, and pressed later)
        s = {};
        s.down = down;
      }
    }
    toFrame -= dt;
    if (toFrame <= 0 && messages) { frame(); toFrame += FRAME_T; if (toFrame <= 0) toFrame = FRAME_T; }
  }
  for (int i = 0; i < n; i++) R[i] = L[i];
}

} // namespace forte::breitwigner
