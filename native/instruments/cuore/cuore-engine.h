// cuore-engine.h — the real-time part, on the engine contract (forte/engine.h). A voice is one
// key's crystal (cuore-model.h): its heater fires a pulse of heat at the key's rate in the
// crystal's own time, and the network is stepped at the sped-up time per sample (ROS2, split at
// each pulse so it lands between samples where it falls). The sound is the thermistor's voltage
// off its rest, averaged about each sample (so that pulses shorter than a sample don't alias),
// through the amplifier, less an offset that follows its mean, as a share of the digitiser's full
// scale.
#pragma once

#include <array>
#include <vector>

#include "forte/dsp.h"
#include "forte/engine.h"
#include "forte/lift.h"
#include "forte/press.h"
#include "forte/expression.h"
#include "cuore-model.h"
#include "cuore-params.h"

namespace forte::cuore {

class CuoreEngine : public Engine {
 public:
  explicit CuoreEngine(double fs);
  void setParams(const double *P) override;
  void noteOn(int key, double velocity) override;
  void noteOff(int key, double velocity) override;
  void setSustain(bool on) override;
  void allNotesOff() override { for (Voice &v : voices) v.active = false; }
  void pressure(double value, int key) override;
  void bend(double value) override;
  void noteBend(double ratio, int key) override { expr.setBend(ratio, key); }
  // a note's slide: its own thermistor's bias, set as its crystal starts (the sink stays shared)
  void slide(double value, int key) override { expr.setSlide(value, key); }
  int voiceCount() const override;
  void process(float *L, float *R, int n) override;
  // what the tests read: the substeps a sample takes, and the most crystals that sound at once
  int substeps() const { return sub; }
  int maxVoices() const { return pick(kMaxVoices, 24, 12); }

 private:
  static constexpr int kMaxVoices = 48;
  struct Voice {
    bool active = false, held = false;
    int key = 0, quiet = 0;
    uint64_t age = 0;
    bool firing = false;
    double vel = 0, press = 0, phase = 0, bendNow = 1, gl = 0, gr = 0, sinceEnd = 0;
    Held hold; // its own pressure, once it comes, sets its pulses in place of the strike (forte/press.h)
    double inc = 0, E = 0; // this block's: the heater's phase a sample, and its pulse (J)
    double fade = 0, fadeLeft = 0, cut = 1, g = 1; // a lift's (forte/lift.h): a slow one's fading pulses (s), a fast one's cut (its gain's factor a sample, and the gain)
    Bolometer::State y{};
    double acc[4] = {};    // the voltage off its rest, averaged about the next four samples, as far as it has come (Smooth)
    double off = 0, offRate = 0; // the front end's offset, which follows the pulses' mean (its share a sample)
    bool quick = false;    // a pulse has just landed that the crystal passes on within a step
    bool own = false;      // its own bias (a slide before its strike): its bolometer and rest
    double bias = 0;
    Bolometer bolo;
    Bolometer::State rest{};
  };
  const Bolometer &boloOf(const Voice &v) const { return v.own ? v.bolo : bolo; }
  const Bolometer::State &restOf(const Voice &v) const { return v.own ? v.rest : rest; }
  void bias(Voice &v); // its bolometer at its own bias, the other knobs as they are
  std::array<double, p::count> P{};
  bool hasParams = false, sustain = false;
  Bolometer bolo;
  Bolometer::State rest{};
  double speedup = 440, dtReal = 0, scale = 1, chanPress = 0, wheel = 1, wheelTarget = 1;
  int sub = 1, frame = 0;
  uint64_t clock = 0;
  NoteExpression expr{48};
  std::vector<Voice> voices; // kMaxVoices of them, active or not: never reallocates
  DCBlock dcL, dcR;
};

} // namespace forte::cuore
