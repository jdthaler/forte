// electricgrand-engine.h — the real-time electric grand, on the engine contract (forte/engine.h).
//
// Each sounding key is a Voice: every partial of every unison string in both polarisations, as
// exactly discretised damped oscillators, coupled through the bridge. Within one polarisation the
// bridge is a rank-one damping shared by every mode, solved implicitly with a centred bridge
// velocity (Sherman–Morrison: one scalar per polarisation per sample). The hammer is a mass on a
// nonlinear hysteretic spring, F = K[δ^p + α d(δ^p)/dt]₊, solved by a scalar Newton iteration
// together with the bridge. The piezo hears the bridge force of both polarisations; the vertical
// force also drives the soundboard, when there is one: plate modes heard by two microphones, plus
// the residual path of the modes above the modal band. Every key's piezo feeds one preamplifier (its
// RC high-pass and EQ), whose signal goes to two outputs with the tremolo between them, and then
// comes the blend with the microphones.
//
// A key's model (its partials, a few hundred µs; more with a soundboard) and the soundboard's (a
// few ms) are built off the audio thread (forte/background.h), for the parameters they depend on; a
// note whose key is not built yet waits for it, a new board's microphones for theirs. Without
// threads (WebAssembly) both are built in place. Voices come from a fixed pool: nothing is
// allocated in process().
//
// Sympathetic strings (forte/sympathetic.h): every key whose damper is up (the pedal, a held key,
// the keys above E6) rings along through the bridge, as a group of its unison's lowest partials
// driven by the bridge velocities of every voice and group but its own key's. The piezo and the
// soundboard hear their force on the bridge as they hear a voice's.
#pragma once

#include <array>
#include <atomic>
#include <bit>
#include <cmath>
#include <cstdint>
#include <memory>
#include <vector>

#include "forte/background.h"
#include "forte/damper.h"
#include "forte/dsp.h"
#include "forte/engine.h"
#include "forte/expression.h"
#include "forte/lift.h"
#include "forte/press.h"
#include "forte/longitudinal.h"
#include "forte/sympathetic.h"
#include "electricgrand-model.h"
#include "electricgrand-params.h"

namespace forte::electricgrand {

// What the engine posts for the page (electricgrand/src/electricgrand-wasm.js turns it into the page's message).
namespace msg {
enum : uint16_t {
  error = 1, // key: a voice's numerical instability
};
}

constexpr int MODE_BUDGET = 4000;  // oscillators across all voices (default; the page may lower it)
constexpr double C_PIEZO = 10e-9;  // F, capacitance of the piezo elements
struct Eq { double bass, mid, midQ, treble; };
constexpr Eq EQ = {120, 1000, 0.8, 3500}; // Hz
constexpr int BOARD_MODES = BOARD.maxModes;
// The preamp's stereo tremolo, as the CP-80 manual's block diagram has it (its values are typical
// ones, not Yamaha's): an oscillator lights one LED per output, in antiphase, and the
// photocell beside each shunts its output through the depth pot: gain 1 − depth·Kℓ/(1 + Kℓ) for
// light ℓ. Photocells light fast and go dark slowly (a VTL5C3: 2.5 ms on, 35 ms off).
struct Trem { double K, on, off, glide; };
constexpr Trem TREM = {9, 0.004, 0.035, 0.01}; // full light and depth: −20 dB; time constants in s

// First-order analog section (b1 s + b0)/(a1 s + a0), bilinear with prewarping at fw.
class RC1 {
 public:
  RC1 &set(double b1, double b0, double a1, double a0, double fw, double fs);
  RC1 &highpass(double f, double fs);
  RC1 &lowShelf(double f, double g, double fs);
  RC1 &highShelf(double f, double g, double fs);
  double run(double x) { const double y = B0 * x + B1 * x1 - A1 * y1; x1 = x; y1 = y; return y; }
  void settle() { forte::settle(x1, y1); }

 private:
  double B0 = 1, B1 = 0, A1 = 0, x1 = 0, y1 = 0;
};

// The soundboard's filter coefficients, built with its model.
struct BoardCoefs {
  double boardH = 9;
  int K = 0;
  std::array<double, BOARD_MODES> a1{}, a2{}, rl{}, rr{};
  std::array<double, BOARD_MODES * SEGMENTS> ph{};
  double lpG = 0;
  std::array<double, RES_BANDS * 2 * SEGMENTS> res{};
  std::array<Biquad, 4 * RES_BANDS> rf{}; // [band][mic][stage]
  std::array<Biquad, 4> rh{};
};

// What the worker builds: a key's model and what a voice derives from it alone (the slots of keys
// KEY_MIN…KEY_MAX), or the soundboard (slot 0).
struct Built {
  KeyModel d;
  std::vector<double> om, sig, h, bh, u, beta, a1, a2, ep; // ep: a1's change per newton of tension
  double comp0 = 0;
  std::unique_ptr<BoardCoefs> board;
};

class GrandEngine : public Engine {
 public:
  static constexpr int POOL = 64;     // voices, sounding or fading out
  static constexpr int CAP = 1400;    // modes per voice: the most any key has is 1304 (concert stringing, key 31, 16 kHz)
  static constexpr int BLOCK = 128;   // process() runs in blocks of at most this
  explicit GrandEngine(double fs);

  void setParams(const double *P) override;
  void noteOn(int key, double velocity) override;
  void noteOff(int key, double velocity) override;
  // a note's own slide: where its hammer strikes (strike), from its next blow
  void slide(double value, int key) override { if (key >= 0 && key < 128) slid[key] = value; }
  // Glide: a finger pressing a note's strings behind the bridge, tightening them: up to a semitone sharp
  void noteBend(double ratio, int key) override { expr.setBend(ratio, key); }
  // Press: a sustainer over a held note's strings (an EBow): it swells and holds the note
  void pressure(double value, int key) override { presses.set(value, key); }
  void setSustain(bool on) override { setPedal(on ? 1 : 0); }
  void setPedal(double x) override; // part way down, the felts rest partly on what they damp (forte/damper.h)
  void allNotesOff() override;
  int voiceCount() const override { return nVoices; }
  void process(float *L, float *R, int n) override;
  // The page's { type: 'budget', modes }: lower (or restore) the oscillator budget.
  void budget(double modes);
  // the tests: whether the key's model for the current parameters is built (asks for it if not)
  bool ready(int key) { return bool(data.get(key, version)); }
  bool boardReady() const { return (int)P[p::mount] != mount_::board || (board && board->c.boardH == P[p::boardH]); }
  // the sympathetic strings: a group per key (the tests read it)
  static constexpr int SYM_MODES = 16;     // partials per key and polarisation
  static constexpr double SYM_FMAX = 4000; // Hz: none above
  Sympathetic sym;
  // Quality (forte/engine.h): Medium and Low strike a voice with fewer partials (none above fTop()
  // but the first eight, none from the nTop()-th on), stop its fading top partials and the voice
  // itself sooner, hold the oscillators under a lower ceiling (the page's budget below it still
  // rules), and give each sympathetic string fewer partials (Medium) or none (Low)
  double fTop() const { return pick<double>(INFINITY, 6000, 4500); }
  int nTop() const { return pick(1 << 30, 80, 56); }
  bool keeps(const KeyModel &d, int i) const { return d.idx[i] < nTop() && (d.freq[i] < fTop() || d.idx[i] <= 8); } // (idx: partial n, from 1)
  int symModes() const { return pick(SYM_MODES, 3, 0); }
  // and the longitudinal modes from fewer partials (Medium) or none (Low)
  int longPartials() const { return pick(Longitudinal::PARTIALS, 12, 0); }
  int longModes() const { return pick(Longitudinal::MODES, 2, 0); }
  bool symReady(int key) const { return symVer[key] != 0; }

  using Data = KeyData<Built>;
  struct Voice {
    int key = 0, N = 0, nV = 0, ns = 1, nVa = 0, nHa = 0, seg = 0;
    int nVq = 0, nHq = 0; // the partials a strike sets going (fewer below High Quality)
    double k = 0;
    uint64_t version = 0;
    bool inUse = false;
    Data::Ref ref;
    const Built *b = nullptr;
    double *q = nullptr, *q1 = nullptr, *a1d = nullptr, *a2d = nullptr; // the voice's own (the pool's)
    double *hO = nullptr, *bhO = nullptr; // its own h and bh, for a strike off the key's (a slide)
    // A held key's bent strings take the damped recursion's arrays (its damper is up), which the
    // damper's take back at once when it falls (bentIn: a1d, a2d hold the string's own, bent)
    bool bentIn = false;
    // Press (forte/press.h): a sustainer over the strings where the hammer strikes (an EBow), on the
    // modes its amplifier's band reaches (drv: up to DRIVEN, below DRIVE_TOP times the fundamental)
    Press press;
    Sustainer sus;
    double struckAt = 0; // m/s: its last strike's hammer speed
    Blow blow;           // its force on the fundamental, as the hammer strikes (forte/press.h)
    static constexpr int DRIVEN = 48;
    std::array<int, DRIVEN> drv{};
    int nd = 0;
    void tuneSustainer();
    double bent = 1;     // its frequencies × this (a note's own bend, engine.h noteBend)
    double aimed = 0;                     // the strike position h and bh are for
    void aim(const GrandEngine &eng, double strike);
    const double *a1 = nullptr, *a2 = nullptr, *h = nullptr, *bh = nullptr, *u = nullptr, *beta = nullptr, *bf = nullptr, *om = nullptr, *sig = nullptr, *dmp = nullptr;
    // tension modulation: stretch weights, a1's change per newton, each mode's string; each
    // string's δT, its tension and stretch stiffness; still stretched enough to matter
    const double *gw = nullptr, *ep = nullptr;
    const uint8_t *str = nullptr;
    double dT[3] = {0, 0, 0}, Tt = 0, kcGain = 0;
    bool stretched = false;
    // longitudinal modes (forte/longitudinal.h): the force along the string at the bridge, which
    // the piezo and the board hear with the vertical force
    Longitudinal lon;
    void startLong(const GrandEngine &eng, const KeyModel &d);
    double comp0 = 0, comp = 0, invV = 1, invH = 1, kapV = 0, kapH = 0, swV = 0, swH = 0, rhoV = 0, rhoH = 0;
    Hammer hammer;
    bool hasDamper = false;
    double dropThr = 0, quietThr = 2e-6;
    bool keyDown = false, damped = false, killing = false, dead = false, hammerOn = false, contact = false;
    double peak = 0, age = 0, struck = -INFINITY;
    int quiet = 0;
    double eta = 0, etaPrev = 0, dPrev = -1, F = 0, FV = 0, FH = 0, Fmax = 0, v0 = 0, kOverM = 0, alphaK = 0, damperSigma = 0;
    int contactSamples = 0, hammerSamples = 0;
    // the bridge sums of each sample of the block (Σ u Δq, centred: the bridge velocity), and the
    // hammer step's
    std::array<double, BLOCK> sbV{}, sbH{};
    double hsV = 0, hsH = 0;

    int active() const { return nVa + nHa; }
    void start(const GrandEngine &eng, Data::Ref r, uint64_t ver);
    void bridgeSums();
    bool quietTop(int i1);
    void dropTop();
    void coef(double *A1, double *A2, bool kill, double sd) const;
    void setDamper(double sd);
    double liftK = 1; // how many times longer than usual its damper takes
    double grip = 1;  // the share of its damper on the strings, the pedal part way (forte/damper.h)
    double swing() const; // m: how far its strings swing under the damper
    void lifted(double scale) { if (scale != liftK) { liftK = scale; setDamper(damperSigma); } }
    void updateDamping(const GrandEngine &eng);
    void kill() { if (killing) return; killing = true; setDamper(damperSigma); damped = true; }
    void strike(double v);
    double contactForce(double dFree);
    void hammerStep(const double *A1, const double *A2, const GrandEngine &eng, bool kc);
    void render(double *PZ, double *SEG, int n, GrandEngine &eng);
  };

  // read by the tests and the page's slow-motion view (through the WebAssembly's hooks), in the
  // order they started
  std::array<Voice *, POOL> voices{};
  int nVoices = 0;
  std::array<Voice *, 128> byKey{};

  // The soundboard: its coefficients and its state, kept for the last few thicknesses.
  struct BoardSlot {
    bool used = false;
    BoardCoefs c;
    std::array<double, BOARD_MODES> e0{}, e1{};
    std::array<double, SEGMENTS> lp{};
    int quiet = 0;
    void run(const double *SEG, double *ML, double *MR, int n, bool active);
  };

 private:
  void run(float *L, float *R, int n);
  void retryPending();
  Voice *freeVoice();
  void enforceBudget(const Voice *keep);
  BoardSlot *boardFor(double boardH);
  BoardSlot *install(const BoardCoefs &c);
  std::unique_ptr<Built> build(int key, uint64_t version);
  const BoardModel &workerBoard(double boardH);
  void symFetch();                                  // the groups' partials, from each key's model
  void symSet(int key, const Built &b, uint64_t ver);
  void symRoute(int key);
  void symRun(double *PZ, double *SEG, int n);
  static uint64_t boardVersion(double h) { return std::bit_cast<uint64_t>(h + 0.0); } // the board's id: its thickness (−0 is 0)

  std::array<double, p::count> P{};
  std::array<double, 128> slid = nanKeys(); // each key's own strike position (NaN: P's)
  Presses presses;                          // each key's pressure and the channel's
  NoteExpression expr{0, 1};                // each key's own bend: up only, a semitone at most
  static std::array<double, 128> nanKeys() { std::array<double, 128> a; a.fill(NAN); return a; }
  bool hasParams = false, sustain = false; // sustain: the pedal is down, clear of the strings
  DamperPedal pedal;
  std::array<double, p::count> phys{}; // the physics parameters the key models were built for
  uint64_t version = 0;
  int focus = 60;
  int maxModes = MODE_BUDGET;
  const int hammerMax, repeat;
  std::unique_ptr<double[]> store; // the voices' own arrays: q, q1, a1d, a2d
  std::array<Voice, POOL> pool{};
  struct Pending { int key; double velocity; bool off; };
  std::array<Pending, 128> pending{};
  int nPending = 0;
  std::array<double, BLOCK> pZ{}, mL{}, mR{};
  std::array<double, SEGMENTS * BLOCK> seg{};
  RC1 hp, lo, hi; // the preamplifier's: one for every key's piezo
  Biquad mid;
  double mix = 0;
  // the tremolo: its oscillator's phase (0…1) and step, each photocell's light and their time
  // constants, the depth (gliding to the knob's)
  double tremPhase = 0, tremInc = 0, ldrOn = 0, ldrOff = 0, tremDepth = 0, tremGlide = 0;
  std::array<double, 2> ldr{};
  std::array<BoardSlot, 5> boards{};
  BoardSlot *board = nullptr;
  double wantBoard = NAN; // a thickness whose board is being built (only with threads)
  // per key: held down; whether it has a damper; the version its group was built from (0: none);
  // its segment of the bridge; its voices' bridge velocities (a key may have an old voice still
  // fading)
  std::array<uint8_t, 128> down{}, symDamper{}, symSeg{};
  std::array<uint64_t, 128> symVer{};
  std::array<std::array<double, BLOCK>, 128> ownV{}, ownH{};
  std::array<int, 128> ownAt{};
  int symNext = 0, symStamp = 0;
  double symDamperSigma = -1, symPickH = -1;
  Quality symQuality = Quality::high; // the Quality the groups were built at
  bool symHush = false; // Panic: the groups wait for the voices to fade
  std::array<double, BLOCK> tV{}, tH{};

  // the parameters of each version, for the worker (a ring: it builds the latest)
  std::array<std::array<std::atomic<double>, p::count>, 8> snapshots{};
  std::unique_ptr<BoardModel> wBoard; // the worker's last board model (only the worker touches it)
  Data data; // last: its worker uses the members above, and stops before they go
};

} // namespace forte::electricgrand
