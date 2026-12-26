// universe-engine.h — the real-time part, on the engine contract (forte/engine.h). A voice is one
// key's universe: its harmonics are the waves of the acoustic peaks, each a sine at m times the
// note whose amplitude follows that wave from the beginning to recombination (the model's table,
// on a clock the player sets), then holds the pattern the sky shows, or streams away.
//
// A note's own slide (MPE) is its universe's baryon density, from the knob's default up to its top
// as it slides up the key, and as far below in log ω_b as it slides down: its waves follow the
// universe with that many baryons, at the same moment of its history. Those
// universes are a family built ahead, as the key's is (RUNGS of them, evenly in log ω_b, each a
// table like the key's), and a note between two of them plays the two blended in log ω_b: they lie
// so close that the blend is within about 1 % of a universe built for the note's own (the tests).
#pragma once

#include <array>
#include <cmath>
#include <atomic>
#include <memory>
#include <vector>

#include "forte/background.h"
#include "forte/engine.h"
#include "forte/expression.h"
#include "forte/lift.h"
#include "forte/press.h"
#include "universe-model.h"
#include "universe-params.h"

namespace forte::universe {

// Messages to the page: the struck key's universe as it plays.
enum MessageType : uint16_t { kState = 0 };
// What the page packs for the engine (universe_offer): the table as floats, the sky's, the
// Doppler's and the plasma's, each harmonic's NT values in turn.
constexpr int OFFER_SIZE = 3 * MAX_HARMONICS * NT;
// The family a note's own slide plays: RUNGS universes evenly in log ω_b, the knob's default
// baryons the middle one (rung HALF), its top (kParams) the last, and as far below the first, where
// a slide down to the key's end takes it (shared/expression.js slideBottom); rung j has rungBaryons(j).
constexpr int HALF = 8, RUNGS = 2 * HALF + 1;
double rungBaryons(int j);

class EarlyUniverseEngine : public Engine {
 public:
  explicit EarlyUniverseEngine(double fs);
  ~EarlyUniverseEngine() override;
  void setParams(const double *P) override;
  void noteOn(int key, double velocity) override;
  void noteOff(int key, double velocity) override;
  void setSustain(bool on) override;
  void noteBend(double ratio, int key) override { expr.setBend(ratio, key); } // the plasma's sound speed: every wave faster or slower
  void slide(double value, int key) override { expr.setSlide(value, key); }   // its baryon density: the odd harmonics against the even
  void pressure(double value, int key) override { press.set(value, key, ownPressure); }   // its primordial amplitude, up to twice
  void allNotesOff() override;
  int voiceCount() const override { return (int)voices.size(); }
  void process(float *L, float *R, int n) override;
  // A universe the page built with its own WebAssembly model (no threads there), its table in
  // offerBuffer: the next note takes it instead of building it on the audio thread. cos: ω_b, ω_c,
  // N_eff, Y_p, then τ*, r_s* and k₁. False if it is not for the parameters set.
  bool offer(const double *cos);
  // The same for rung j of the family (cos: its ω_b, then as offer's); false if it is not that rung's
  // for the parameters set.
  bool offerRung(int j, const double *cos);
  static float offerBuffer[OFFER_SIZE];

 private:
  static constexpr int kMaxVoices = 32;
  using Data = KeyData<Universe>;
  struct Voice {
    int key = 0;
    Data::Ref uni;          // its universe
    double f = 0;           // the fundamental (Hz)
    double bent = 1;        // the plasma's sound speed, over its own (a note's own bend)
    double gl = 1, gr = 1;  // its place across the keyboard
    double velocity = 0;
    double amp = 1;         // its primordial amplitude over the usual (Press: up to twice)
    forte::Held hold;       // its own pressure, once it comes, sets its level in place of the strike (forte/press.h)
    int count = 0;          // harmonics played
    std::array<double, MAX_HARMONICS> c{}, s{}, rc{}, rs{}; // each harmonic's phasor, and its turn a sample
    std::array<double, MAX_HARMONICS> e{}, q{};            // the amplitudes now: cos and sin parts
    std::array<double, MAX_HARMONICS> s0{}, v0{}, p0{};    // the values the light streams from
    double u = 0;           // conformal time over recombination's
    double x1 = 0;          // the fundamental's free-streaming phase, k₁ Δτ
    double xr = 0;          // the part of it since the key came up
    double attack = 0;      // samples into the note (its first 2 ms are a ramp)
    double fade = 1;        // a stolen voice fades out
    bool held = true, released = false, streaming = false, stolen = false, done = false;
    double liftK = 1; // how many times longer than usual its light takes to stream away after this lift (forte/lift.h)
    double baryons = NAN; // its own slide's ω_b, as it plays it (NaN: its universe's own)
    double k1tau = 0;     // k₁ τ* of the universe its light left, once free
  };
  // The universe a voice plays now: its own (a), or for its own slide two of the family blended,
  // w of b
  struct Tables { const Universe *a = nullptr, *b = nullptr; double w = 0; };
  Tables tablesOf(const Voice &v, int &builds);
  void startStreaming(Voice &v, const Tables &t);
  void amplitudes(Voice &v, const Tables &t, double *e, double *q) const;
  void report(const Voice &v);
  void retune(Voice &v) const; // each wave's turn a sample, at the voice's sound speed
  uint64_t versionOf(const double *P) const;
  uint64_t familyVersion(const double *P) const; // the family's: the cosmology but its baryons
  std::unique_ptr<Universe> unpack(const double *cos) const; // a table the page offered (offerBuffer)

  std::array<double, p::count> P{};
  bool hasParams = false, sustain = false;
  forte::Pressures press; // each key's pressure (MPE), and the channel's
  forte::NoteExpression expr{2}; // each key's own bend: its plasma's sound speed, ±2 semitones
  int focus = -1, sinceReport = 0;
  uint64_t version = 0;
  // the cosmology of the version the worker builds (it checks the version before and after)
  struct Snapshot { std::atomic<uint64_t> version{0}; std::atomic<double> ob{0}, oc{0}, neff{0}, yp{0}; } snap;
  std::unique_ptr<Universe> offered; // the page's, for offeredVersion
  uint64_t offeredVersion = 0;
  Data data;
  Data::Ref latest;         // the last universe ready: a note before the next one is built plays it
  // the family, keyed by rung, for the cosmology without its baryons (fam: its version; famSnap: what
  // the worker builds it for), and the rungs the page offered
  uint64_t fam = 0;
  struct FamilySnapshot { std::atomic<uint64_t> version{0}; std::atomic<double> oc{0}, neff{0}, yp{0}; } famSnap;
  std::array<std::unique_ptr<Universe>, RUNGS> offeredRung;
  std::array<uint64_t, RUNGS> offeredRungVersion{};
  Data family;
  std::vector<Voice> voices; // reserved: never reallocates
};

} // namespace forte::universe
