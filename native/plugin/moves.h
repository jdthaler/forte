// moves.h — what a controller's faders and pad, and the five dimensions of a held key, move on an
// instrument, as the player chose it in the window (MPE and faders): shared/moves.js in C++, whose
// arithmetic this is (native/tests/plugin-tests.cpp plays it, test/moves-tests.mjs the page's).
//
// A fader (CC 107, 109, 111; the pad's X and Y 113, 114: shared/midi.js FADERS) moves a parameter across
// its whole range, and the parameter goes with it: the descriptor's until another is chosen, or nothing.
//
// A dimension (Strike, Glide, Slide, Press, Lift) does what the instrument gives it until a continuous
// parameter is chosen for it. Then it moves that one for every note, from where it stands as far as `to`,
// and the parameter stays put: the engine and the chain are given the values with it moved (apply). Glide
// and Slide go either way, as far again the other (or the same way, where there is no room). The newest
// finger's strike, glide and slide lead, and the hardest press; when the last finger leaves, a glide or a
// slide stays until the next note. In place of what the instrument gives Glide, Slide and Press; as well
// as what it gives Strike and Lift.
//
// The choices are set on the main thread and read by the audio thread, and the fingers and amounts the
// other way round (the window's marks): each its own atomic.

#pragma once

#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>

#include "forte/instrument.h"
#include "forte/params.h"

namespace forte {

struct Moves {
  enum Slot { kFader1, kFader2, kFader3, kPadX, kPadY, kStrike, kGlide, kSlide, kPress, kLift, kSlots };
  static constexpr const char *kIds[kSlots] = {"fader1", "fader2", "fader3", "padX", "padY", "strike", "glide", "slide", "press", "lift"};
  static constexpr int kCc[kStrike] = {107, 109, 111, 113, 114};
  static constexpr int kOwn = -1, kNothing = -2; // else a parameter's index (kNothing: a fader's only; a dimension's nothing is its Expression switch off)
  static constexpr int kDims = kSlots - kStrike;
  static constexpr double kGlideReach = 6;       // semitones: a glide this far takes its parameter all the way
  static constexpr double kEvery = 0.008;        // s: how often the engine is given a moved value, at most (a note-on doesn't wait)

  std::atomic<int> choice[kSlots];
  std::atomic<double> to[kSlots];                // a dimension's end, in its parameter's units
  std::atomic<uint32_t> changes{0};              // the choices' (main thread)

  struct Finger { std::atomic<uint32_t> order{0}; std::atomic<double> glide{0}, slide{0}, press{0}, own{NAN}; }; // order 0: not there; the newest the highest; own: what its own slide gives the engine
  Finger finger[128];
  std::atomic<double> amount[kDims], channel{0}; // −1 … 1 (strike, press and lift 0 … 1); the channel's pressure, every note's

  Moves() {
    for (auto &c : choice) c = kOwn;
    for (auto &t : to) t = 0;
    for (auto &a : amount) a = 0;
  }
  Moves(const Moves &) = delete;

  // ---- the choices (main thread) ----------------------------------------------------------------
  // slot s moves parameter `what` of I (or kOwn, kNothing); what it can't is left as it was
  bool choose(const InstrumentInfo &I, int s, int what, double end = 0) {
    if (s < 0 || s >= kSlots || what < (s < kStrike ? kNothing : kOwn) || what >= I.paramCount) return false;
    if (s >= kStrike && what >= 0) {
      if (I.params[what].kind != ParamKind::continuous || !std::isfinite(end)) return false;
      to[s] = constrain(I.params[what], end);
    }
    choice[s] = what;
    changes.fetch_add(1, std::memory_order_release);
    return true;
  }
  void reset() { for (auto &c : choice) c = kOwn; changes.fetch_add(1, std::memory_order_release); }
  // as the state has them, a line each: "move.<slot> <parameter> <to>", "move.<fader> <parameter>", or
  // "move.<fader> -" for nothing; only what isn't the instrument's own
  std::string text(const InstrumentInfo &I) const {
    std::string t;
    char buf[48];
    for (int s = 0; s < kSlots; s++) {
      const int c = choice[s].load();
      if (c == kOwn) continue;
      t += std::string("move.") + kIds[s] + " " + (c < 0 ? "-" : I.params[c].id);
      if (s >= kStrike) { std::snprintf(buf, sizeof buf, " %.17g", to[s].load()); t += buf; }
      t += "\n";
    }
    return t;
  }
  // one of those lines, its "move.<slot>" and the rest
  void line(const InstrumentInfo &I, const std::string &id, const std::string &rest) {
    for (int s = 0; s < kSlots; s++) {
      if (id.compare(5, std::string::npos, kIds[s]) != 0) continue;
      const size_t sp = rest.find(' ');
      const std::string what = rest.substr(0, sp);
      if (what == "-") { choose(I, s, kNothing); return; }
      for (int i = 0; i < I.paramCount; i++) if (what == I.params[i].id) { choose(I, s, i, sp == std::string::npos ? I.params[i].max : std::strtod(rest.c_str() + sp, nullptr)); return; }
    }
  }

  // ---- the fingers (audio thread) -----------------------------------------------------------------
  // the fader on controller cc whose parameter the player chose (−1: none, or the instrument's own)
  int fader(int cc) const {
    for (int s = 0; s < kStrike; s++) if (kCc[s] == cc) return choice[s].load(std::memory_order_relaxed) == kOwn ? -1 : s;
    return -1;
  }
  bool chosen(int d) const { return choice[kStrike + d].load(std::memory_order_relaxed) >= 0; }
  // whether slot s, a dimension's, has a parameter in place of what the instrument gives it
  bool takes(int s) const { return s != kStrike && s != kLift && chosen(s - kStrike); }

  void strike(int key, double vel) { finger[key].order = ++newest_; set(kStrike, std::clamp(vel, 0.0, 1.0)); update(); }
  void glide(int key, double semitones) { touch(key).glide = semitones; update(); }
  // s: how far it has slid (NaN: none); value: what its own slide gives the engine
  void slide(int key, double s, double value) { Finger &f = touch(key); f.slide = std::isnan(s) ? 0 : s; f.own = value; update(); }
  void press(int key, double x) { // key −1: the channel's
    if (key < 0) channel = x;
    else if (x > 0 || finger[key].order.load(std::memory_order_relaxed)) touch(key).press = x;
    update();
  }
  void lift(int key, double vel) { // vel < 0: a note-off without one
    let(finger[key]);
    if (vel >= 0) set(kLift, std::min(vel, 1.0));
    update();
  }
  // parameter i set by hand (−1: a preset, every one): with no finger down, what stayed where the last
  // one left it lets go
  void rest(int i = -1) {
    if (last()) return;
    for (int d = 0; d < kDims; d++) if (kStrike + d != kPress && (i < 0 || choice[kStrike + d].load(std::memory_order_relaxed) == i)) amount[d] = 0;
    update();
  }
  void panic() {
    for (Finger &f : finger) let(f);
    channel = 0;
    for (auto &a : amount) a = 0;
    update();
  }

  void tick(double seconds) { since_ += seconds; }
  // whether the engine is due the values: moved since it had them, and the last time long enough ago
  // (now: a note-on doesn't wait), or the choices changed
  bool due(bool now = false) {
    const uint32_t c = changes.load(std::memory_order_acquire);
    if (c != seen_) { seen_ = c; moved_ = now = true; }
    if (!moved_ || (!now && since_ < kEvery)) return false;
    moved_ = false; since_ = 0;
    return true;
  }
  // P with what the dimensions move moved, in out: true, or false when nothing is (moveAll). upOnly: a
  // glide or a slide down does nothing where there is no room below (One-way slide on Up only)
  bool apply(const InstrumentInfo &I, const std::vector<double> &P, std::vector<double> &out, bool upOnly) const {
    int which[kDims], n = 0;
    double at[kDims];
    for (int d = 0; d < kDims; d++) {
      const int c = choice[kStrike + d].load(std::memory_order_relaxed);
      const double a = amount[d].load(std::memory_order_relaxed);
      if (c < 0 || a == 0) continue;
      const ParamInfo &p = I.params[c];
      const double u = toNormalized(p, P[c]), way = toNormalized(p, to[kStrike + d].load(std::memory_order_relaxed)) - u;
      if (std::fabs(way) < 1e-9) continue;
      const bool room = way > 0 ? u > 1e-6 : u < 1 - 1e-6; // any the other way?
      int k = 0;
      while (k < n && which[k] != c) k++;
      if (k == n) { which[n] = c; at[n++] = u; }
      at[k] += (a < 0 && !room ? (upOnly ? 0 : -a) : a) * way;
    }
    if (!n) return false;
    std::copy(P.begin(), P.end(), out.begin());
    for (int k = 0; k < n; k++) out[which[k]] = constrain(I.params[which[k]], fromNormalized(I.params[which[k]], std::clamp(at[k], 0.0, 1.0)));
    return true;
  }

private:
  uint32_t newest_ = 0, seen_ = 0;
  bool moved_ = false;
  double since_ = 1, was_[kDims]{};

  void set(int s, double x) { amount[s - kStrike].store(x, std::memory_order_relaxed); }
  static void let(Finger &f) { f.order = 0; f.glide = 0; f.slide = 0; f.press = 0; f.own = NAN; }
  Finger &touch(int key) { Finger &f = finger[key]; if (!f.order.load(std::memory_order_relaxed)) f.order = ++newest_; return f; }
  const Finger *last() const {
    const Finger *n = nullptr;
    uint32_t most = 0;
    for (const Finger &f : finger) if (const uint32_t o = f.order.load(std::memory_order_relaxed); o > most) { most = o; n = &f; }
    return n;
  }
  void update() {
    if (const Finger *n = last()) { set(kGlide, std::clamp(n->glide.load(std::memory_order_relaxed) / kGlideReach, -1.0, 1.0)); set(kSlide, n->slide.load(std::memory_order_relaxed)); }
    double p = channel.load(std::memory_order_relaxed);
    for (const Finger &f : finger) p = std::max(p, f.press.load(std::memory_order_relaxed));
    set(kPress, p);
    for (int d = 0; d < kDims; d++) {
      const double x = chosen(d) ? amount[d].load(std::memory_order_relaxed) : 0;
      if (x != was_[d]) { was_[d] = x; moved_ = true; }
    }
  }
};

} // namespace forte
