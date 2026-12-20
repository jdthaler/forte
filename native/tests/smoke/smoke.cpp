// smoke.cpp — a test instrument for the shared plugin (tests/plugin-tests.cpp): struck sines,
// a pedal, a mod wheel, two faders, two parameters, a compass, a preset, and one voice at Low quality; the pitch
// wheel and each note's own bend and slide (its ring time) move a sounding sine at once, pressure doubles a
// note's level, and its release velocity sets how fast it is damped. The Expression switches end its parameters. It proved
// the plugin pipeline in CI until the template was ported; it is not built as a plugin.

#include <cmath>
#include <numbers>
#include <vector>

#include "forte/expression.h"
#include "forte/instrument.h"

namespace {

using namespace forte;

enum { kDecay, kVolume, kFullRange, kStrikeOn, kGlideOn, kSlideOn, kPressOn, kLiftOn, kCount };
const FormatSegment kSeconds[] = {{INFINITY, "", " s", 1, 0, 2, false, false, false, false}};
const FormatSegment kDb[] = {{0.0005, "", " dB", 0, -60, 1, false, false, false, false}, {INFINITY, "", " dB", 20, 0, 1, true, false, false, false}};
const ParamInfo kParams[kCount] = {
  {"decay", "Ring time", "Tone", ParamKind::continuous, 0.1, 10, 1, 0, true, true, nullptr, 0, kSeconds, 1},
  {"volume", "Volume", "Output", ParamKind::continuous, 0, 2, 0.8, 0.01, false, true, nullptr, 0, kDb, 2},
  {"fullRange", "Full range", "Keys", ParamKind::toggle, 0, 1, 0, 1, false, false, nullptr, 0, nullptr, 0},
  {"strikeOn", "Strike", "Expression", ParamKind::toggle, 0, 1, 1, 1, false, false, nullptr, 0, nullptr, 0},
  {"glideOn", "Glide", "Expression", ParamKind::toggle, 0, 1, 1, 1, false, false, nullptr, 0, nullptr, 0},
  {"slideOn", "Slide", "Expression", ParamKind::toggle, 0, 1, 1, 1, false, false, nullptr, 0, nullptr, 0},
  {"pressOn", "Press", "Expression", ParamKind::toggle, 0, 1, 1, 1, false, false, nullptr, 0, nullptr, 0},
  {"liftOn", "Lift", "Expression", ParamKind::toggle, 0, 1, 1, 1, false, false, nullptr, 0, nullptr, 0},
};
const PresetValue kLong[] = {{kDecay, 6}};
const Preset kPresets[] = {{"Long ring", kLong, 1}};
const uint16_t kKeep[] = {kVolume};
const Controller kFaders[] = {{107, kDecay}, {109, kFullRange}}; // a Seaboard RISE's faders 1 and 2

class SmokeEngine : public Engine {
 public:
  explicit SmokeEngine(double fs) : Engine(fs) { voices.reserve(32); }
  void setParams(const double *P) override { decay = P[kDecay]; } // the volume is the chain's
  void noteOn(int key, double velocity) override {
    double f = 440 * std::pow(2.0, (key - 69) / 12.0), w = 2 * std::numbers::pi * f / fs;
    if ((int)voices.size() < pick(32, 8, 1)) { voices.push_back({w, 0, 0.2 * velocity, 0, key}); tune(voices.back()); } // Quality: fewer voices
  }
  void bend(double v) override { wheel = std::pow(2.0, v * kBendSemitones / 12); for (auto &x : voices) tune(x); }
  void noteBend(double r, int key) override { expr.setBend(r, key); for (auto &x : voices) if (x.key == key) tune(x); }
  void slide(double v, int key) override { expr.setSlide(v, key); for (auto &x : voices) if (x.key == key && !x.off) tune(x); }
  void noteOff(int key, double velocity) override { for (auto &v : voices) if (v.key == key) { v.off = true; v.lift = velocity; if (!sustain) damp(v); } }
  void pressure(double value, int key) override { for (auto &v : voices) if (v.key == key || key < 0) v.press = 1 + value; }
  void setSustain(bool on) override { sustain = on; if (!on) for (auto &v : voices) if (v.off) damp(v); }
  void allNotesOff() override { voices.clear(); }
  int voiceCount() const override { return (int)voices.size(); }
  void process(float *L, float *R, int n) override {
    for (int i = 0; i < n; i++) {
      double s = 0;
      for (auto &v : voices) { s += v.a * v.press * std::sin(v.ph); v.ph += v.w; v.a *= v.r; }
      L[i] = R[i] = (float)s;
    }
    std::erase_if(voices, [](const Voice &v) { return v.a < 1e-5; });
  }

 private:
  struct Voice { double w0, ph, a, r; int key; bool off = false; double w = 0, press = 1, lift = -1; };
  void damp(Voice &v) { v.r = std::exp(-6.9 / ((v.lift < 0 ? 0.1 : 0.4 - 0.35 * v.lift) * fs)); } // a fast lift damps it at once, a slow one lets it ring
  void tune(Voice &v) { v.w = v.w0 * wheel * expr.bendOf(v.key); if (!v.off) v.r = std::exp(-6.9 / (expr.slideOr(v.key, decay) * fs)); }
  std::vector<Voice> voices;
  NoteExpression expr{48};
  double wheel = 1;
  bool sustain = false;
  double decay = 1;
};

const InstrumentInfo kInfo = {
  .slug = "smoke", .name = "Forte Smoke Test", .version = "0.0.1", .description = "CI-only: proves the plugin pipeline.", .auSubtype = "Smok",
  .vst3Id = {0x46, 0x6f, 0x72, 0x74, 0x65, 0x53, 0x6d, 0x6f, 0x6b, 0x65, 0x54, 0x65, 0x73, 0x74, 0x00, 0x01},
  .params = kParams, .paramCount = kCount, .presets = kPresets, .presetCount = 1, .keep = kKeep, .keepCount = 1,
  .keyLo = 21, .keyHi = 108, .compassLo = 36, .compassHi = 96, .compass = kFullRange, .space = Space::sustain, .modWheel = kDecay, .modWheelMax = 10, .slide = kDecay, .slideMax = 10, .slideMin = 10,
  .controllers = kFaders, .controllerCount = 2,
  .chain = {.volume = kVolume},
  .create = [](double fs) -> Engine * { return new SmokeEngine(fs); },
};

} // namespace

const forte::InstrumentInfo &forte_instrument() { return kInfo; }
