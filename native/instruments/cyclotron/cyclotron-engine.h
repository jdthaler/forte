// cyclotron-engine.h — the real-time part, on the engine contract (forte/engine.h). A voice is one
// cyclotron with one bunch in it. Every few milliseconds the bunch goes a step on, and what the two
// cups would hear in a turn of it becomes a wave table; between two steps the voice crossfades from
// one table to the next, read at the revolution frequency. The tables are made one step ahead, so
// the steps of a chord's beams can be spread over the blocks.
#pragma once

#include <array>
#include <complex>
#include <memory>
#include <vector>

#include "forte/engine.h"
#include "forte/expression.h"
#include "forte/lift.h"
#include "forte/press.h"
#include "cyclotron-model.h"
#include "cyclotron-params.h"

namespace forte::cyclotron {

class CyclotronEngine : public Engine {
 public:
  explicit CyclotronEngine(double fs);
  void setParams(const double *P) override;
  void noteOn(int key, double velocity) override;
  void noteOff(int key, double velocity) override;
  void setSustain(bool on) override;
  void allNotesOff() override { active = 0; pressed.clear(); }
  void pressure(double value, int key) override;
  void bend(double value) override { wheelTo = value; }
  void noteBend(double ratio, int key) override { expr.setBend(ratio, key); }
  void slide(double value, int key) override { expr.setSlide(value, key); } // a note's own probe position
  int voiceCount() const override { return active; }
  void process(float *L, float *R, int n) override;

 private:
  static constexpr int kPool = 24;
  struct Table { int size = 256; std::array<float, 2 * (MAX_TABLE + 3)> v{}; }; // pairs, one before the first and two past the last
  struct Voice {
    Beam beam;
    std::array<Table, 3> tables;
    int now = 0;                     // the table it fades from; then the one it fades to, and the one made ahead
    bool ready = false;              // that one is made
    double len = 1, at = 0, lenNext = 1; // samples: this fade's length, how far it is, and the next one's
    int key = 0;
    double f = 0, ph = 0, strike = 0, v = 0; // Hz, its tuned pitch; turns; the strike; what it holds at
    double gain = 0, rise = 0;       // its level, and its first milliseconds'
    double bent = 1, probe = 0;
    Held held;
    bool released = false, out = false, last = false; // its key is up; the septum is in; its last table, of nothing, is made
    double cost = 1;
  };
  void listen(Voice &v, Table &t);
  void advance(Voice &v);            // one step on, and its table
  void extract(Voice &v, double seconds);
  double heldAt(const Voice &v) const;
  std::array<double, p::count> P{};
  forte::Tuning tuning;
  forte::NoteExpression expr{48};
  forte::Pressures pressed;
  Fields fields;
  Fft f256{256}, f512{512}, f1024{1024};
  std::vector<std::complex<double>> work;
  std::vector<std::unique_ptr<Voice>> voices; // the first `active` sound, oldest first
  int active = 0;
  double wheel = 0, wheelTo = 0, credit = 0, top;
  bool hasParams = false, sustain = false;
};

} // namespace forte::cyclotron
