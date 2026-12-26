// clavecin-engine.h — the real-time Clavecin électrique, on the engine contract (forte/engine.h).
//
//   globe ─▶ conductor V ─▶ rod ─▶ bell A ┐                      ┌─▶ bell A's modes ─▶ the air
//                                          ├ clapper (q, x, v) ─┤
//            key ─▶ lever ─▶ bell B (V_B) ┘   sparks, strokes    └─▶ bell B's modes ─▶ the air
//
// Per sample: the globe charges the conductor, which leaks into the air and brushes off as corona
// past its limit. Every held key's lever moves between the charged rod and the earthed one, bell B
// following it (sparks across what is left of either gap carry its charge). Every clapper is pushed
// by its charge in the field between its two bells and pulled back by gravity on its thread; at a
// spark its charge jumps to that bell's, at a touch it also bounces, striking the bell's modes: what
// both come away with is worked out once for each pair, its Hertz contact integrated through the
// bell's own modes (blowOf), and scaled by each stroke's speed. The charge it takes from bell A comes
// from the conductor. Each bell's modes are exact two-pole recursions; each radiates as the Carillon's do, and each spark's
// crack is a pressure pulse carrying its share of the spark's energy.
//
// One voice per key, holding the pair and its clapper; voices live in a fixed pool, built in noteOn
// from the FEM's table (timbre-table.h): nothing is allocated after construction.
#pragma once

#include <algorithm>
#include <array>
#include <cstdint>

#include "clavecin-model.h"
#include "clavecin-params.h"
#include "forte/engine.h"
#include "forte/expression.h"
#include "forte/lift.h"

namespace forte::clavecin {

// What the engine posts for the page (clavecin/src/clavecin-wasm.js gathers them into its 'charge'
// message).
namespace msg {
enum : uint16_t {
  state = 1,  // key (the focus, 0: none): V, globe current, leak, corona, load, V_B, x/gap, v, q/q_c, lever, indicator's V, sparks/s, strokes/s, last spark (µJ), last stroke (m/s), D, gap, r
  keys = 2,   // the pairs sounding: (key, x/gap, flags: 1 a spark at A, 2 at B, 4 a stroke at A, 8 at B, 16 at the lever, since the last) triples
};
}

constexpr double MPE_BEND = 0.1; // a key's own bend: its pair swinging toward the listener or away, ten cents at most

class ClavecinEngine : public Engine {
 public:
  static constexpr int POOL = 48;
  static constexpr int MODES = TIMBRE_MODES;
  explicit ClavecinEngine(double fs);

  void setParams(const double *P) override;
  void noteOn(int key, double velocity) override;
  void noteOff(int key, double velocity) override;
  void allNotesOff() override;
  void pressure(double value, int key) override; // the globe turned harder, from the newest key
  void noteBend(double ratio, int key) override { expr.setBend(ratio, key); }
  void slide(double value, int key) override { expr.setSlide(value, key); } // how far short of earth a key's lever stops
  int voiceCount() const override;
  void process(float *L, float *R, int n) override;

  struct Bells { // one bell's modes: two-pole recursions on its modal velocities
    int n = 0;
    int j[MODES]; // which of the table's
    double f[MODES], sigma[MODES], hit[MODES], rad[MODES], a1[MODES], a2[MODES], cs[MODES], y1[MODES], y2[MODES]; // hit: its velocity after a blow, per m/s of the clapper's
  };
  struct Voice {
    int key = 0;
    bool inUse = false, down = false, dead = true;
    Bell bell;            // the pair's size (both cast alike; B tuned `unison` cents above A)
    Bells A, B;
    double gA[2] = {}, gB[2] = {}; // pans
    double x = 0, v = 0, q = 0;    // the clapper: m from the middle (toward B), m/s, C
    double y = 0, yTo = 0, yRate = 0; // the lever: 0 on the charged rod, 1 on earth; where it goes; how fast (per second)
    double leverQuiet = 0;         // s: the lever's gaps deionising after a spark
    double leverWait = -1;         // s: a lever's spark waiting for its free electron (< 0: the field is not enough)
    double VB = 0;                 // bell B's potential
    double r = 0.003, m = 0, gap = 0.005, L = 0.1, e = 0.5, Ceff = 0; // the clapper's; e: the speed it keeps off its bell
    double bent = 1, bentNow = 1;  // the Doppler factor (a note's own bend) wanted and applied
    double peak = 0, level = 0, age = 0, quiet = 0;
    double lastSpark = 0, lastStroke = 0; // J, m/s
    int flags = 0;                 // since the last post: 1 spark A, 2 spark B, 4 stroke A, 8 stroke B, 16 spark at the lever
    int strokes = 0, sparks = 0, leverSparks = 0; // counts (the tests')
    double lastLever = 0;          // J: the lever's last spark
    bool fresh = true;             // its key found both bells at the rod's potential, and it has met neither since
    std::uint32_t cast = 0;        // the settings it was made with (ClavecinEngine::settings)
  };

  // read by the tests (through the WebAssembly's hooks)
  std::array<Voice, POOL> pool{};
  std::array<int, 128> byKey{};
  double V = 0;          // the conductor's potential (V)
  double Vi = 0;         // the indicator's isolated bell (V)
  double Iload = 0, Ileak = 0, Icorona = 0, Iglobe = 0; // A, averaged over the last block
  std::uint32_t lagSeed = 0x9e3779b9u; // the levers' spark lags, drawn in turn
  double cap() const { return C_COND + (P[p::jar] > 0.5 ? C_JAR : 0); }
  void setCharge(double v) { V = v; Vi = v; }
  Voice *voiceOf(int key) { return key >= 0 && key < 128 && byKey[key] >= 0 ? &pool[byKey[key]] : nullptr; }

 private:
  void build(Voice &v, int key);
  void cast(Voice &v); // its bells, clapper and blow from the settings, whatever still rings ringing on
  void coefs(Bells &b, double bend);
  void strike(Voice &v, Bells &b, double speed);
  void processBlock(float *L, float *R, int n);
  void postView();
  // where a held key's lever stops: on earth, or short of it by its own slide's gap or the knob's
  double reachOf(int key) const { return 1 - std::clamp(expr.slideOr(key, P[p::leverGap]), 0.0, 0.5 * LEVER_GAP) / LEVER_GAP; }

  std::array<double, p::count> P{};
  std::uint32_t settings = 0; // counts the changes of the settings a pair is made with
  bool hasParams = false, charged = false;
  const double dt;
  Tuning tuning;
  NoteExpression expr{MPE_BEND};
  NewestKey newest;
  std::array<double, 128> lean{};
  double leanCh = 0;
  int focus = 0, blocks = 0;
  double sparkRate = 0, strokeRate = 0; // per second, smoothed (the focus pair's)
  int sparksSeen = 0, strokesSeen = 0, rateKey = -1;
};

} // namespace forte::clavecin
