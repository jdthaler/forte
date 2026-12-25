// kalimba-engine.h — the real-time part, on the engine contract (forte/engine.h). Each plucked
// tine is a set of modes whose net force drives the box; the box (its top, the air in the hole,
// the caps on it) is one for all the tines.
#pragma once
#include <array>
#include <vector>
#include "forte/engine.h"
#include "forte/expression.h"
#include "forte/lift.h"
#include "forte/press.h"
#include "kalimba-model.h"
#include "kalimba-params.h"
namespace forte::kalimba {

// The box in time: the (1,1) mode and the hole's air coupled through the cavity, and the higher
// plate modes, each integrated by the trapezoidal rule (unconditionally stable, and cheap to
// rebuild while a finger moves over the hole); the caps bounce on the top.
class Body {
 public:
  explicit Body(double fs) : fs(fs) {}
  void set(const Box &box, int caps);
  // One sample: generalised forces on the plate modes in, sound pressure (Pa at 1 m) out.
  double run(const double *F);
  void settle(); // once a block: no subnormal numbers as it dies away
  // A tine pressed down with force F at weights w before it is let go: the top's static sag
  // under it (and the force the trapezoidal rule last saw), so the release starts from rest.
  void preload(double F, const double *w);
  void reset();
  double capRing() const { return capOut; }
 private:
  double fs;
  Box box{};
  // (1,1) mode and hole: x = [q, U], v = [q', U']; s[n+1] = Ad s[n] + Bd (f[n] + f[n+1])
  double Ad[4][4]{}, Bd[4]{}, s[4]{};
  double K11 = 0, M11 = 1, invIh = 0;
  struct Mode { double Ad[2][2], Bd[2], x = 0, v = 0, K, M, R, S; };
  std::array<Mode, PLATE_MODES> modes{}; // [0] unused: the (1,1) mode is in s
  std::array<double, PLATE_MODES> fPrev{};
  struct CapState { double phi[PLATE_MODES]; double z = 0, zd = 0; bool contact = true; double a1[2], a2[2], b[2], y1[2]{}, y2[2]{}; };
  std::array<CapState, MAX_CAPS> caps{};
  int capCount = 0;
  double capOut = 0;
};

class KalimbaEngine : public Engine {
 public:
  explicit KalimbaEngine(double fs);
  void setParams(const double *P) override;
  void noteOn(int key, double velocity) override;
  void noteOff(int key, double velocity) override;
  // a note's own slide: where the thumb pushes its tine down (pluck), at its next pluck
  void slide(double value, int key) override { own.setSlide(value, key); }
  // Glide: a fingernail pressing the tine down on its bridge, shortening it: up to a semitone sharp
  void noteBend(double ratio, int key) override { own.setBend(ratio, key); }
  void pressure(double value, int key) override { presses.set(value, key); } // a sustainer on the tine: the note swells and holds
  void setSustain(bool on) override;
  void allNotesOff() override;
  int voiceCount() const override { return (int)voices.size(); }
  void process(float *L, float *R, int n) override;
 private:
  static constexpr int kMaxVoices = 48;
  struct Resonator { double a1, a2, y1, y2; };
  struct Voice {
    int key = 0;
    std::array<Resonator, MAX_MODES> modes{};
    int count = 0;
    std::array<double, PLATE_MODES> w{}; // where it drives the plate modes
    double level = 1, start = 0;         // start: Σ|force| at release, for when it has died away
    double floor = 1e-5;                 // …this far under it (Quality's, when it was plucked)
    bool released = false, damped = false, grabbed = false;
    double fing = 0;   // the fingertip's damping per sample after this lift (0: the usual; forte/lift.h)
    Press press;       // how hard its key is pressed (forte/press.h)
    // Press: a sustainer, a driver coil under the steel tine fed from a pickup that hears its
    // fundamental (mode fund), holding it at up to HOLD times the swing the hardest pluck gives it
    Sustainer sus;
    int fund = 0;
    double bf = 0; // the fundamental's input gain (a unit force's step, the mode mass-normalised)
    int touch = 0;     // samples the thumb still rests on the tine after a fast lift
    std::array<double, MAX_MODES> f{}, sg{}; // its modes' frequencies (as plucked, unbent) and losses
    double bent = 1;   // its modes × this (a note's own bend)
  };
  void rebuildBody();
  std::array<double, p::count> P{};
  Presses presses; // each key's pressure and the channel's
  NoteExpression own{0, 1}; // each key's own slide, and its bend (up only, a semitone at most; forte/expression.h)
  bool hasParams = false, sustain = false;
  double cover = -1, coverTarget = 0, builtBox = -1, builtHole = -1, builtCover = -1;
  int builtCaps = -1;
  std::vector<Voice> voices; // reserved: never reallocates
  Body body;
};

} // namespace forte::kalimba
