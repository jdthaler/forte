// tubular-engine.h — the real-time tubular bells, on the engine contract (forte/engine.h).
//
//   mallet (Hertz contact, implicit) ─▶ every bending mode of the struck tube (exact two-pole
//     recursions; the lowest eight as pairs, for the tube is not quite round)
//   damper bar ─▶ extra loss on every mode of a tube whose key is up, unless the pedal is down
//   output = each mode's pressure at two microphones in front of the frame (its gain and phase,
//   from the line of dipoles the tube is: tubular-model.h)
//
// One voice per tube: striking a ringing tube hits it where it is. A firm press holds its strike
// note's three partials (modes 4–6) with a bow at the cap (forte/press.h Sustainer, one on each),
// striking it no more. Each tube's modes (a few ms to
// find and to radiate) are built off the audio thread by forte/background.h, for the tubes the
// knobs make and the keyboard's tuning (each tube cut to its key's pitch); in the WebAssembly the
// page builds them with its own model and sends each note its tube (the page's noteData). A note
// whose tube is not built yet waits for it. Voices come from a fixed pool: nothing is allocated in
// process().
#pragma once

#include <array>
#include <atomic>
#include <cstdint>
#include <memory>

#include "forte/background.h"
#include "forte/damper.h"
#include "forte/engine.h"
#include "forte/lift.h"
#include "forte/press.h"
#include "forte/expression.h"
#include "tubular-model.h"
#include "tubular-params.h"

namespace forte::tubular {

// What the engine posts for the page (tubular/src/tubular-wasm.js turns them into its 'tube' and
// 'error' messages).
namespace msg {
enum : uint16_t {
  tube = 1,  // the focus key (0: none); amp[16] (each mode's amplitude), E, contactMs, Fmax, damp, malletOn
  error = 2, // key: a tube's numerical failure
};
}
inline constexpr int VIEW_MODES = 16;

class TubularEngine : public Engine {
 public:
  static constexpr int POOL = 48;      // voices, sounding or fading (at most 24 sound at once)
  static constexpr int BLOCK_MAX = 1024;
  explicit TubularEngine(double fs);

  void setParams(const double *P) override;
  void noteOn(int key, double velocity) override;
  void noteOff(int key, double velocity) override;
  void setSustain(bool on) override { setPedal(on ? 1 : 0); }
  void setPedal(double x) override { pedal.x = x; } // part way down, the felt rests partly on what it damps (forte/damper.h)
  void slide(double value, int key) override { expr.setSlide(value, key); } // the key's mallet face, at its next strike
  // Glide: the tube swinging on its cord, toward the listener or away: a Doppler shift of a few cents
  void noteBend(double ratio, int key) override { expr.setBend(ratio, key); }
  void pressure(double value, int key) override { presses.set(value, key); } // a firm press bows the tube, holding its note as loud as the press
  void allNotesOff() override;
  int voiceCount() const override { return nVoices; }
  void process(float *L, float *R, int n) override;
  // A tube its page's model built already (packTube; the page's noteData), for the next note on
  // that key, so the audio thread needn't build it. Only without threads (WebAssembly): with
  // them, the worker builds every tube ahead.
  bool offer(const double *packed, int n);

  using Data = KeyData<Tube>;
  struct Voice {
    int key = 0, N = 0;
    const Tube *d = nullptr;
    Data::Ref ref;
    uint64_t version = 0;
    bool inUse = false;
    // the oscillators: the tube's N modes, then the second of each of the lowest PAIRS (mode i − N)
    static constexpr int OSC = MAX_MODES + PAIRS;
    int osc = 0; // how many
    std::array<double, OSC> dir{}; // how far each one's own direction lies along the mallet's: cos θ, sin θ (1: not a pair)
    const Mode &mode(int i) const { return d->m[i < N ? i : i - N]; }
    double freq(int i) const { return i < N ? d->m[i].f : d->m[i - N].f * (1 + d->split); }
    std::array<double, OSC> q{}, q1{}, a1{}, a2{}, bc{}, ws{}, bws{}, sig{};
    std::array<double, OSC> l0{}, l1{}, r0{}, r1{}; // each microphone's y = c₀q[n] + c₁q[n−1]
    // the farther microphone hears the tube later: its channel waits `lag` samples in a ring (the
    // fraction of a sample, and every path's own difference, are in the modes' phases)
    static constexpr int RING = 512;
    std::array<float, RING> ring{};
    int lag = 0, late = 0, at = 0; // samples; which channel (0 left, 1 right); the ring's place
    std::array<bool, OSC> cut{}; // modes at or above 0.45 fs (or Quality's top): left out
    double compModes = 0;
    bool malletOn = false, contact = false;
    double eta = 0, etaPrev = 0, dPrev = -1, dPrev2 = -1;
    int inFlight = 0, contactSamples = 0;
    double Fmax = 0, lastContactMs = 0;
    bool released = false;
    double damp = 0, dampSet = -1;
    double dampAt = 0;    // m²: the strike note's modes' mean square shape under the damper
    double swing() const; // m: how far the tube swings there (forte/damper.h)
    double bent = 1; // its sound × this (a note's own bend: the tube swinging)
    double liftK = 1; // how many times longer than usual its damper takes to stop it (forte/lift.h)
    Press press; // how hard its key is pressed (forte/press.h)
    static constexpr int BOWED = 3, FIRST_BOWED = 3; // Press: the strike note's partials, modes 4–6
    std::array<Sustainer, BOWED> sus{}; // the bow on each, tuned as the mallet leaves
    std::array<double, BOWED> wb{};     // each one's weight at the cap, where the bow is
    bool tuneNow = false;
    double struck = 0; // the last stroke's velocity
    double fade = 1;
    bool fading = false, dead = false;
    double age = 0;
    double E = 0, Emax = 0;
    double top = 0, floor = 0; // Quality's, when the tube was struck: its highest mode (Hz), and where it is let go (× its most energy)
    Mallet mal{};
    double kOverM = 0, halfAlpha = 0;
    double fd0 = 0, fV0 = 0, fP0 = 0; // the contact's step: compression, potential and δ^p two steps back

    void start(TubularEngine &eng, Data::Ref r, uint64_t ver);
    void coefs(const TubularEngine &eng);
    void strike(const TubularEngine &eng, double velocity);
    double face(double D) const;
    double contactForce(double dFree, double C);
    void render(float *L, float *R, int n, TubularEngine &eng);
  };

  // read by the tests (through the WebAssembly's hooks), in the order they started
  std::array<Voice *, POOL> voices{};
  int nVoices = 0;
  std::array<Voice *, 128> byKey{};
  Voice *focus = nullptr;

 private:
  void strikeKey(int key, double velocity, Data::Ref r);
  void retryPending();
  void processBlock(float *L, float *R, int n);
  void postFocus();

  std::array<double, p::count> P{};
  bool hasParams = false;
  DamperPedal pedal;
  Presses presses; // each key's pressure and the channel's (forte/press.h)
  NoteExpression expr{0.1}; // each key's own mallet face, and its bend (ten cents either way)
  // the tubes' version: a new one when what cuts them changes (the metal, the section, the cap, the
  // microphones' distance, the tuning); its snapshot (a ring, read by the builder) holds those
  uint64_t version = 0;
  struct Build { double material = 0, diameter = 0, wall = 0, cap = 0, distance = 0; forte::Tuning tuning; bool operator==(const Build &) const; };
  Build built;
  struct Snapshot {
    std::atomic<double> material{0}, diameter{38.1}, wall{1.6}, cap{120}, distance{3};
    std::atomic<double> ratio[12] = {1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1};
  };
  std::array<Snapshot, 8> snapshots;
  Data data;
  std::unique_ptr<Tube> offered;
  std::array<Voice, POOL> pool{};
  // notes whose tube is still being built (only with threads)
  struct Pending { int key; double velocity; bool off; };
  std::array<Pending, 64> pending{};
  int nPending = 0;
  int blocks = 0;
  int malletMax;
  Message view; // kept between posts
};

} // namespace forte::tubular
