// calliope-engine.h — the real-time steam calliope, on the engine contract (forte/engine.h).
//
//   fire ─▶ boiler p_b ─▶ reducing valve ─▶ line ─▶ manifold p_m ─▶ key's valve ─▶ slit ─▶ jet ─▶ bell (pipes-flue.h) ─▶ air ─▶ listener
//
// Per sample the steam is integrated (the whistles' draw from the sample before): the boiler, the
// reducing valve opening to hold its setting as far as the line can carry, the manifold. Each
// key's valve opens or shuts, and every sounding whistle steps its jet and modes with the jet its
// slit gives it: the steam's expansion to the air, its momentum spread over the cut-up, in the time of
// the gas in its bell. Whistles that sound at 2 kHz or more run at twice the sample rate (4× from 6 kHz),
// brought down by a 63-tap half-band FIR. Each block every bell's wall warms while it blows and
// cools while it rests, and a sounding bell is retimed for the gas it holds. Last, what the
// listener hears: the air's absorption over the distance (a linear-phase FIR) and the water's
// reflection.
//
// One voice per key holds its whistle. A key's whistle (a linear analysis solved by Newton) is
// built off the audio thread by forte/background.h for the voicing the knobs are at; a note whose
// key is not built yet waits for it. Voices come from a fixed pool with their delay lines' memory:
// nothing is allocated in process().
#pragma once

#include <algorithm>
#include <array>
#include <atomic>
#include <complex>
#include <cstdint>
#include <memory>
#include <vector>

#include "forte/background.h"
#include "forte/convolver.h"
#include "forte/fft.h"
#include "forte/engine.h"
#include "forte/lift.h"
#include "forte/expression.h"
#include "calliope-model.h"
#include "calliope-params.h"
#include "pipes-flue.h"

namespace forte::calliope {

// What the engine posts for the page (calliope/src/calliope-wasm.js turns them into its 'steam'
// message).
namespace msg {
enum : uint16_t {
  state = 1, // key (the last played, 0: none); pb, pm, pr, mIn, draw, fire, store, pSet, pBoiler, whistles, then the key's lift, pSlit, Ux, Ue, theta, wall (°C), steam share, c, cents from hot, Uj
  keys = 2,  // the keys sounding: (key, the valve's lift) pairs
  warm = 3,  // key: the first of up to 30 keys; each bell's wall temperature (°C)
};
}

// What a key's whistle is cut for: the voicing and the keyboard's tuning for the key.
struct Design {
  Voicing voicing;
  double ratio = 1;
  bool operator==(const Design &) const = default;
};
// A key's whistle, voiced: what a note needs and the page's model can send (packKeyModels).
struct KeyModels {
  int key = 0;
  Design design;
  Whistle w;
  PipeModel pipe;
};
KeyModels keyModels(int key, const Design &d);
// Packed as numbers: key, cutup, gain, offset, ratio; the whistle's f, D, h, W, Ux, Ue, slit; the
// pipe's f, M, A, W, b, H, y0, h, dd, Sm, D, the number of modes and each mode's ω and σ.
int packKeyModels(const KeyModels &k, double *out);
bool unpackKeyModels(const double *in, int n, KeyModels &k);
constexpr int PACKED_MAX = 5 + 7 + 12 + 2 * pipes::MODES_OPEN;
inline const double RATIO_MIN = *std::min_element(kPitches, kPitches + kPitchCount) / 440 * std::pow(2.0, -2 * kCentsRange / 1200);
inline const double RATIO_MAX = *std::max_element(kPitches, kPitches + kPitchCount) / 440 * std::pow(2.0, 2 * kCentsRange / 1200);
constexpr double MPE_BEND = 12; // a key's own bend slides its whistle an octave either way, bell and cup together
// Where the listener is: on the deck (10 m), on the levee (200 m), across the river (a mile), or
// five miles off.
constexpr double LISTEN_D[4] = {10, 200, 1609, 8047};

class CalliopeEngine : public Engine {
 public:
  static constexpr int MAX_KEYS = 20;   // keys sounding at once
  static constexpr int POOL = 40;       // voices, sounding or fading
  static constexpr int BLOCK_MAX = 1024;
  static constexpr int NOISE_N = pipes::FLUE_NOISE_N;
  static constexpr int FIR_N = 63;
  static constexpr int AIR_N = 1023;    // the air's absorption and the water's reflection: a linear-phase FIR this long (47 Hz apart at 48 kHz), by FFT
  static constexpr int TABLE_N = 1024;  // the jet's speed and reach and the slit's flux, tabulated on √(p − p_a)
  explicit CalliopeEngine(double fs, double fOS = 2000);
  int osFor(double f) const { return f >= 3 * fOS ? 4 : f >= fOS ? 2 : 1; }

  void setParams(const double *P) override;
  void noteOn(int key, double velocity) override;
  void noteOff(int key, double velocity) override;
  void allNotesOff() override;
  void pressure(double value, int key) override; // leaning on a key opens the reducing valve towards the boiler's pressure
  void bend(double value) override;              // every bell slid shorter or longer
  void noteBend(double ratio, int key) override { expr.setBend(ratio, key); }
  void slide(double value, int key) override;    // how far one key opens its valve
  int voiceCount() const override;
  bool ready(int key) { return bool(data.get(key, version)); }
  void process(float *L, float *R, int n) override;

  // The tests' and tools' options: the turbulence's seed, following every whistle's pitch, and a
  // still supply (the manifold held at the steam pressure, the boiler and line out of it).
  void configure(uint32_t seed, bool track, bool still = false);
  bool offer(const double *packed, int n);
  bool useModels(const double *packed, int n);
  void setWall(int key, double T) { if (key >= 0 && key < 128) wall[key] = T; } // a bell's wall (K): the tests'

  using Data = KeyData<KeyModels>;
  using Pipe = pipes::FluePipe;

  struct Voice {
    int key = 0;
    uint64_t version = 0;
    Pipe pipe;
    double lift = 0, lift0 = 0, t = 0, dur = 0; // the valve: its lift (a share of full), where a move started, how long it has gone, how long it takes
    double depth = 1; // how far a held key opens it (the travel knob, or the key's own slide)
    bool moving = false, down = false, fading = false, dead = false, inUse = false;
    double closeK = 1; // the lift's pace on closing (forte/lift.h)
    double fade = 1, env = 0, age = 0, gl = 0, gr = 0, nb = 1, rGas = 1;
    double pSlit = 0, Ux = 0, Ue = 0;
    const KeyModels *models = nullptr;
    Data::Ref ref;
    std::vector<double> lines;
  };

  // read (and some written) by the tests, through the WebAssembly's hooks
  std::array<Voice *, POOL> voices{};
  int nVoices = 0;
  std::array<Voice *, 128> byKey{};
  double travelOf(int key) const { return std::clamp(expr.slideOr(key, P[p::travel]), 0.05, 1.0); }
  std::array<double, NOISE_N> noise{};
  // the steam (absolute pressures): the boiler, the manifold, the reducing valve's setting, and the
  // flows of the last sample
  double pb = 0, pm = 0, pr = 0, mIn = 0, draw = 0, fired = 0, store = 0;
  std::array<double, 128> wall{}; // each bell's wall (K)
  bool still = false;
  double lean = 0;

 private:
  double rand();
  bool startKey(int key, double velocity, const KeyModels *models, Data::Ref ref);
  Voice *freeVoice(size_t need);
  void retryPending();
  void processBlock(float *L, float *R, int n);
  void decimate(float *L, float *R, int n);
  void decimate4(int n);
  void warmWalls(double dt);
  void designAir();
  void listen(float *L, float *R, int n);
  void postView();
  int voiceCountNow() const;
  struct Jet { double speed = 0, reach = 0, flux = 0; }; // m/s once expanded; its speed at the lip against the design's; kg/(m² s)
  Jet jetOf(double p0) const; // from the tables

  std::array<double, p::count> P{};
  bool hasParams = false, started = false, track = false;
  const double fOS, h;
  uint32_t seed = 1;
  // the design each version was built for (a ring the worker reads)
  struct Shared { std::atomic<double> cutup{1}, gain{1}, offset{0.4}, ratio[12] = {1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1}; };
  std::array<Shared, 16> designs{};
  Design design;
  Tuning tuning;
  uint64_t version = 0;
  Data data;
  std::unique_ptr<KeyModels> offered;
  std::vector<std::unique_ptr<KeyModels>> custom;
  size_t lineMax = 0;
  std::array<Voice, POOL> pool{};
  struct Pending { int key; double velocity; bool off; double offVelocity; };
  std::array<Pending, 64> pending{};
  int nPending = 0;
  double nz = 0, bendNow = 1, bendTo = 1, startWas = -1;
  NoteExpression expr{MPE_BEND};
  std::array<double, 128> leanKey{};
  // the jet's tables, on u = √(p₀ − p_a)
  std::array<double, TABLE_N + 1> jetT{}, reachT{}, fluxT{};
  double uStep = 1;
  // the decimator
  std::array<double, FIR_N> fir{};
  std::array<double, 2 * FIR_N> histL{}, histR{};
  int hpos = 0;
  std::array<double, 2 * BLOCK_MAX> hiL{}, hiR{};
  std::array<double, 2 * FIR_N> hist4L{}, hist4R{};
  int h4pos = 0, quiet4 = FIR_N;
  std::array<double, 4 * BLOCK_MAX> hi4L{}, hi4R{};
  std::array<double, BLOCK_MAX> loL{}, loR{};
  // the listener: the air's FIR with the reflection folded in, convolved by FFT
  std::vector<float> airIR = std::vector<float>(AIR_N + 64);
  FFT airFFT{AIR_N + 1};
  std::vector<std::complex<double>> airH = std::vector<std::complex<double>>(AIR_N + 1);
  Convolver airL, airR;
  std::array<float, BLOCK_MAX> airIn{};
  double refD = 0;
  int listenAt = 0;
  double airT = 0, airRH = 0;
  // the view's averages
  double sumIn = 0, sumDraw = 0, sumFire = 0;
  int sumN = 0, blocks = 0;
  int focusKey = 0;
};

} // namespace forte::calliope
