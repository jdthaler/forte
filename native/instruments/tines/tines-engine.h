// tines-engine.h — the real-time tine piano, on the engine contract (forte/engine.h): coupled
// tine/tone-bar modes, a neoprene hammer, the nonlinear electromagnetic pickup, the harp's wiring,
// the suitcase vibrato, the amp's drive and the speaker.
//
//   hammer (implicit, hysteretic) ─▶ coupled modes (exact two-pole recursions), 2× oversampled
//   tip position ─▶ pickup Φ(Y) = (1 + ((Y + yoff)/w)²)^(-3/2), emf ∝ −dΦ/dt ─▶ Σ voices
//   ─▶ harp resonance ─▶ stereo vibrato ─▶ amp drive ─▶ half-band decimation ─▶ speaker
//
// Each key's modes (tines-model.h, the page's noteData) are built off the audio thread by
// forte/background.h for the 'model' parameters as they stand; a note whose key is not built yet
// waits for it (a few ms). The WebAssembly has no threads: the page builds the data with its own
// WebAssembly model and offers it with the note (offer), and the engine keeps the last data sent
// per key. The pickups move live from the parameters. Voices come from a fixed pool:
// nothing is allocated in process().
#pragma once

#include <array>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <vector>

#include "forte/background.h"
#include "forte/damper.h"
#include "forte/engine.h"
#include "forte/lift.h"
#include "forte/press.h"
#include "forte/expression.h"
#include "forte/settle.h"
#include "tines-model.h"
#include "tines-params.h"

namespace forte::tines {

// What the engine posts for the page (tines/src/tines-wasm.js turns them into its 'hammer' and
// 'error' messages).
namespace msg {
enum : uint16_t {
  hammer = 1, // key: the hammer left the tine; contactMs, Fmax
  error = 2,  // key: numerical instability, the voice is silenced
};
}

class TinesEngine : public Engine {
 public:
  static constexpr int OS = 2;          // the voices run 2× oversampled
  static constexpr int MAXN = 2048;     // output samples per internal block
  static constexpr int POOL = 160;      // voices, sounding or dying
  static constexpr int MAX_VOICES = 40; // sounding at once: beyond this the quietest is released
  static constexpr int T = 63;          // decimation FIR taps
  static constexpr double NOTE_BEND = 48; // semitones: one note's own bend (MPE) at most
  explicit TinesEngine(double fs);

  void setParams(const double *P) override;
  void noteOn(int key, double velocity) override; // velocity: the hammer's speed in m/s
  void noteOff(int key, double velocity) override;
  void setSustain(bool on) override { setPedal(on ? 1 : 0); }
  void setPedal(double x) override; // part way down, the felts rest partly on what they damp (forte/damper.h)
  void allNotesOff() override;
  void bend(double value) override; // the tuning springs slide: every fork's stiffness ×r², its notes ×r
  void noteBend(double ratio, int key) override; // one fork's spring slides: its stiffness ×r², on top of the wheel's
  // a note's own slide: where its hammer strikes (strike), from its next strike
  void slide(double value, int key) override { expr.setSlide(value, key); }
  void pressure(double value, int key) override { presses.set(value, key); } // a sustainer by the pickup: the note swells and holds
  int voiceCount() const override { return nVoices; }
  void process(float *L, float *R, int n) override;
  // A key's voice data from the page (packVoiceData), kept for that key's notes until the next
  // is sent. Only without threads (WebAssembly).
  bool offer(const double *packed, int n);
  double *offerBuffer() { return offered.data(); } // where the page writes it (PACK_MAX numbers)
  // whether key's modes are built for the parameters as they are (the tests wait for it)
  bool ready(int key) { return bool(data.get(key, version)); }

  struct Biquad {
    double b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0, z1 = 0, z2 = 0;
    void set(bool lowpass, double f, double Q, double fs);
    double run(double x) {
      const double y = b0 * x + z1;
      z1 = b1 * x - a1 * y + z2;
      z2 = b2 * x - a2 * y;
      return y;
    }
    void settle() { forte::settle(z1, z2); }
  };

  struct Voice {
    int key = 0, N = 0, Nall = 0; // N: the modes still played (Medium and Low drop the ones decayed away), of Nall
    int os = OS;                  // this voice's oversampling: Low plays its voices at the output rate
    double prune = 0, deathRel = 0, loudest = 0; // Medium, Low: a mode / the voice ends this far below the loudest
    uint64_t version = 0;
    bool inUse = false;
    double k = 0;
    std::array<double, MAX_MODES> q{}, q1{}, a1{}, a2{}, a1d{}, a2d{}, w{}, w0{}, bw{}, pk{}, bp{}, om{}, sig{}, dw{}, om0{};
    // om0: the modes unbent; bend: the ratio om is tuned to, the wheel's × the note's own (own, gliding to its key's)
    double comp = 0, bend = 1, own = 1;
    Hammer hammer{};
    double wid = 0, wid1 = 0, tWid = 0, yoff = 0, yoff1 = 0, tYoff = 0, gain = 0, gain1 = 0, tGain = 0;
    bool pickupMoving = false;
    double phiPrev = 0;
    bool hasDamper = true;
    double air = 0; // the air's drag on the fundamental (VoiceData)
    bool keyDown = true, damped = false, killing = false, dead = false, hammerOn = false, contact = false;
    int contactSamples = 0, hammerSamples = 0, quiet = 0;
    double Fmax = 0, peak = 0, age = 0, yMin = 0, yMax = 0, damperSigma = 0;
    double liftK = 1; // how many times longer than usual its damper takes
    double grip = 1;  // the share of its damper on the tine, the pedal part way (forte/damper.h)
    double swing() const; // m: how far the tine swings under the damper
    void lifted(double scale) { if (scale != liftK) { liftK = scale; setDamper(damperSigma); } }
    double eta = 0, etaPrev = 0, dPrev = -1, kOverM = 0, alphaK = 0;

    void start(TinesEngine &eng, int key, const VoiceData &d);
    double flux(double Y) const { const double z = 1 + std::pow(Y / wid, 2); return 1 / (z * std::sqrt(z)); }
    void retargetPickup(const Pickup &pu);
    void setDamper(double sd);
    void tune(double r); // the modes at r × om0: a1, a2, bw, bp, comp (then setDamper for a1d, a2d)
    void updateDamping(const TinesEngine &eng);
    Press press;   // how hard its key is pressed (forte/press.h)
    Sustainer sus; // Press: a driver coil beside the pickup, fed from it, pushing the tine's tip (bp)
    double struckAt = 0; // m/s: its last strike's hammer speed
    Blow blow;           // its force on the fundamental, as the hammer strikes (forte/press.h)
    void tuneSustainer();
    // a note's own slide: where its hammer strikes (times the factory's line; NaN: the knob's, as built)
    std::array<double, STRIKES * MAX_MODES> ws{};
    double aimed = NAN;
    void aim(double at);
    void kill() { killing = true; setDamper(damperSigma); damped = true; }
    void strike(double v);
    double contactForce(double dFree);
    void render(double *buf, int n, TinesEngine &eng);
    void pruneModes();
  };

  // read by the tests and the slow-motion view (through the WebAssembly's hooks), in the order
  // they started
  std::array<Voice *, POOL> voices{};
  int nVoices = 0;
  std::array<Voice *, 128> byKey{};
  Voice *last = nullptr; // the voice the latest noteOn struck

 private:
  using Data = KeyData<VoiceData>;
  void strikeKey(int key, double velocity, const VoiceData &d);
  void retryPending();
  void trimVoices(const Voice *keep);
  void snapLive();
  void block(float *L, float *R, int off, int n);

  std::array<double, p::count> P{};
  bool hasParams = false;
  bool sustain = false; // the pedal is down, clear of the tines
  DamperPedal pedal;
  const double fs2;
  const int hammerMax;
  const double aSm, aPick, aPick1; // aPick1: for Low's voices, at the output rate
  bool overLimit = false;
  // the output stage: harp resonance, vibrato, drive, decimation, speaker
  std::array<double, T> fir{};
  std::array<double, 128> histL{}, histR{};
  int hi = 0, sameLR = T; // sameLR: how many of the latest samples were the same on both sides (up to T)
  Biquad harp, hpL, hpR, lpL, lpR;
  double tremPhase = 0;
  double bendTo = 1, bendNow = 1; // pitch bend: the ratio, and where the glide is
  Presses presses; // each key's pressure and the channel's
  NoteExpression expr{NOTE_BEND};  // each key's own bend (MPE)
  double sCable = 0, sResQ = 0, sTone = 0, sDrive = 0, sDepth = 0, sMaster = 1;
  bool gliding = false;
  std::vector<double> mono, mono1; // the voices' sum at 2× (and at 1×, Low's voices)

  // the voice data, built off the audio thread for each version of the model parameters
  struct Snapshot { std::atomic<uint64_t> version{0}; std::array<std::atomic<double>, p::count> P{}; };
  std::array<Snapshot, 8> snapshots;
  int snapAt = 0;
  uint64_t version = 0;
  int focus = 60;
  Data data;
#if !FORTE_THREADS
  std::array<VoiceData, 128> sent{};
  std::array<bool, 128> hasSent{};
#endif
  std::array<double, PACK_MAX> offered{};
  std::array<Voice, POOL> pool{};
  int nextSlot = 0;
  // notes whose key is still being built (only with threads)
  struct Pending { int key; double velocity; bool off; };
  std::array<Pending, 64> pending{};
  int nPending = 0;

  friend struct Voice;
};

} // namespace forte::tines
