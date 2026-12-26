// reeds-engine.h — the real-time reed piano, on the engine contract (forte/engine.h):
//
//   reeds (modes + felt hammer) ─▶ C(y) of each reed in its slot ─▶ Σ δC
//   ─▶ comb node (R·C0 high-pass) ─▶ preamp, its gain the tremolo's (LED + photocell)
//   ─▶ power amplifier, clipping ─▶ ↓2 ─▶ speakers (two 4"×8" ovals) or direct out
//
// The reeds and everything up to the decimator run 2× oversampled. The gap and the reed's rest
// height glide (the C(y) table is blended from block to block), and switching outputs crossfades.
//
// Each key's reed (keyModel, the page's noteData) is built off the audio thread by
// forte/background.h for the solder, strike and hardness the knobs are at; a note whose reed is
// not built yet waits for it (a few ms). The WebAssembly has no threads: the page builds the reed
// with its own WebAssembly model and offers it with the note (offer), as the vibraphone's bars.
// Voices come from a fixed pool and copy their reed's few modes: nothing is allocated in process().
#pragma once

#include <array>
#include <atomic>
#include <cstdint>
#include <memory>

#include "forte/background.h"
#include "forte/damper.h"
#include "forte/dsp.h"
#include "forte/engine.h"
#include "forte/lift.h"
#include "forte/press.h"
#include "forte/expression.h"
#include "reeds-model.h"
#include "reeds-params.h"

namespace forte::reeds {

class ReedEngine : public Engine {
 public:
  static constexpr int OS = 2;
  static constexpr int BLOCK = 128;   // samples per block at the output rate (longer calls are split)
  static constexpr int POOL = 96;     // voices, sounding or fading
  static constexpr double NOTE_BEND = 48; // semitones: one note's own bend (MPE) at most
  explicit ReedEngine(double fs);

  void setParams(const double *P) override;
  void noteOn(int key, double velocity) override;
  void noteOff(int key, double velocity) override;
  void setSustain(bool on) override { setPedal(on ? 1 : 0); }
  void setPedal(double x) override; // part way down, the felts rest partly on what they damp (forte/damper.h)
  void allNotesOff() override;
  void bend(double value) override; // every reed's bending stiffness ×r², its notes ×r
  void noteBend(double ratio, int key) override; // one reed's stiffness ×r², on top of the wheel's
  // a note's own slide: where its hammer strikes (strike), from its next strike
  void slide(double value, int key) override { expr.setSlide(value, key); }
  void pressure(double value, int key) override { presses.set(value, key); } // a sustainer at the tip: the note swells and holds
  int voiceCount() const override { return nVoices; }
  void process(float *L, float *R, int n) override;
  // A reed its page's model built already (packVoiceData; the page's noteData), for the next
  // note on that key, so the audio thread needn't build it. Only without threads (WebAssembly):
  // with them, the worker builds every key ahead.
  bool offer(const double *packed, int n);
  // whether key's reed is built for the knobs as they are (the tests wait for it)
  bool ready(int key) { return bool(data.get(key, version)); }

  struct Voice {
    int key = 0, N = 0, Nall = 0; // N: the modes still played (Medium and Low drop the ones decayed away), of Nall
    uint64_t version = 0;
    bool inUse = false;
    double k = 0;
    int os = OS, hMax = 0; // this voice's oversampling (Medium and Low play their reeds at the output rate), the hammer's longest flight
    double liftK = 1; // how many times longer than usual its damper takes (forte/lift.h)
    double grip = 1;  // the share of its damper on the reed, the pedal part way (forte/damper.h)
    double swing() const; // m: how far the reed swings under the damper
    double prune = 0, deathRel = 0, loudest = 0; // Medium, Low: a mode / the voice ends this far below the loudest
    std::array<double, MAX_MODES> q{}, q1{}, a1{}, a2{}, a1d{}, a2d{}, w{}, w0{}, bw{}, pk{}, bp{}, om{}, sig{}, dw{}, om0{};
    // om0: the modes unbent; bend: the ratio om is tuned to, the wheel's × the note's own (own, gliding to its key's)
    double bend = 1, own = 1;
    double comp = 0, cStop = 0, stopDen = 1;
    int hits = 0;
    Hammer hammer{};
    bool keyDown = true, damped = false, killing = false, dead = false, hammerOn = false, contact = false;
    int quiet = 0, hammerSamples = 0, contactSamples = 0;
    double peak = 0, yMin = 0, yMax = 0, Fmax = 0;
    double eta = 0, etaPrev = 0, dPrev = -1, dPrev2 = -1, kOverM = 0, halfAlpha = 0;
    double fd0 = 0, fV0 = 0, fP0 = 0; // the contact's previous-but-one step: compression, potential, δ^p

    void start(const ReedEngine &eng, int key, const VoiceData &d);
    void setDamper(double sd);
    void tune(double r); // the modes at r × om0: a1, a2, bw, bp, comp, the stop (then setDamper)
    void updateDamping(const ReedEngine &eng);
    Press press;   // how hard its key is pressed (forte/press.h)
    Sustainer sus; // Press: a driver coil under the reed's tip, fed from the pickup, pushing the tip (bp)
    double struckAt = 0; // m/s: its last strike's hammer speed
    void tuneSustainer();
    // a note's own slide: where its hammer strikes (a fraction of the reed; NaN: the knob's, as built)
    std::array<double, STRIKES * MAX_MODES> ws{};
    double aimed = NAN;
    void aim(double at);
    void kill(const ReedEngine &eng);
    void strike(double v);
    double contactForce(double dFree);
    double felt(double D) const;
    void render(double *buf, int n, const ReedEngine &eng);
    void pruneModes();
    void stopFor(int n); // the frame stop's compliance over the first n modes
  };

  // read by the tests and the views (through the WebAssembly's hooks), in the order they started
  std::array<Voice *, POOL> voices{};
  int nVoices = 0;
  std::array<Voice *, 128> byKey{};
  // the engine's state the tests read (fs2, the slot, the comb node)
  const double fs2;
  const int hammerMax;
  double damperSigma = LOSS.damper;
  double bendTo = 1, bendNow = 1; // pitch bend: the ratio, and where the glide is
  Presses presses; // each key's pressure and the channel's
  NoteExpression expr{NOTE_BEND};  // each key's own bend (MPE)
  double kF = 0, nodeA = 0, nodeB = 0;
  double *capA, *capB; // C(y) for the current gap and, while it glides, the next block's
  double y0 = 0, y0N = 0, cRest = 0, cRestN = 0, dRest = 0, dRestN = 0;
  bool blend = false, twoTables = false, sustain = false; // sustain: the pedal is down, clear of the reeds
  DamperPedal pedal;
  // A test's own signal added to the comb's δC (2 × the block's samples), once, in the next block.
  std::array<double, BLOCK * OS> extra{};
  bool hasExtra = false;

 private:
  using Data = KeyData<VoiceData>;
  void strikeKey(int key, double velocity, const VoiceData &d);
  void retryPending();
  void restAt(const double *c, double y, double &C, double &D) const;
  void processBlock(float *L, float *R, int n);
  Voice *allocate();

  std::array<double, p::count> P{};
  bool hasParams = false;
  const int maxVoices = 32;
  std::array<double, BLOCK * OS> mono{};
  std::array<double, BLOCK> mono1{}; // Medium's and Low's reeds, at the output rate
  // decimator: Blackman-windowed sinc, symmetric (applied folded)
  static constexpr int T = 47;
  std::array<double, T> fir{};
  std::array<double, 128> hist{};
  int hi = 0;
  double u = 0, xPrev = 0, ldr = 0, tremAt = 0, tremPhase = 0;
  DCBlock dc;
  std::array<Biquad, 4> spk{};
  double hpA = 0, hpX1 = 0, hpY1 = 0;
  std::array<double, SLOT_Y.n> capTables[2]{};
  double gap = 0, gapT = 0, gapN = 0, y0T = 0;
  double mix = 1, mixStep;
  double drive = 1, tremInc = 0, tremGlide = 0, ldrOn = 0, ldrOff = 0;

  // the reeds, built off the audio thread for each version of solder, strike, hardness and the tuning
  struct Snapshot { std::atomic<uint64_t> version{0}; std::atomic<double> solder{1}, strike{0.4}, hardness{1}, ratio[12] = {1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1}; };
  std::array<Snapshot, 8> snapshots;
  int snapAt = 0;
  uint64_t version = 0;
  int focus = 60;
  Data data;
  std::unique_ptr<VoiceData> offered;
  std::array<Voice, POOL> pool{};
  int nextSlot = 0;
  // notes whose reed is still being built (only with threads)
  struct Pending { int key; double velocity; bool off; };
  std::array<Pending, 64> pending{};
  int nPending = 0;
};

} // namespace forte::reeds
