// ionchain-engine.h — the Ion Chain on the engine contract (forte/engine.h).
//
//   each key: a trap whose axial frequency is the note, holding the crystal of ionchain-model.h;
//   each normal mode an exact damped oscillator, kept as a phasor c (displacement Re c), so a
//   change of the trap's frequency, its losses or its crystal keeps the motion where it is
//   a key's press: a laser pulse, a kick to each mode's velocity; a restrike adds to what rings
//   the sound: the image current each mode's velocity drives in the two electrodes, left and right,
//   what they hear oppositely a quarter of a cycle apart, so that mono keeps it
//   held, a mode loses energy only to the electrodes' resistor; a key let go turns on the cooling
//   laser (Space and CC64 keep it off)
//   the mod wheel's radial pull, moved while keys sound: the crystal is solved again, and each
//   voice's motion, as the ions' displacements and velocities, goes onto the new modes
//   a note's own slide (MPE): its own trap's radial pull, as the wheel's but for that key alone,
//   its crystal solved for it, and its motion carried onto that crystal's modes as the wheel's is
//
// With V8's fdlibm for exp, sin and cos, so the WebAssembly and the plugins ring alike. A fixed
// pool of voices, each with the crystal it plays; the wheel's crystal (an eigenproblem of up to
// 40 × 40) is solved in setParams, when the ions or the radial pull change, and a note's own in
// process, a little a block (WORK), the notes taking turns.
#pragma once

#include <array>
#include <cstdint>

#include "forte/engine.h"
#include "forte/lift.h"
#include "forte/expression.h"
#include "forte/press.h"
#include "forte/tuning.h"
#include "ionchain-model.h"
#include "ionchain-params.h"

namespace forte::ionchain {

// What the engine posts (ionchain/src/ionchain-wasm.js): the newest voice's ions, in two parts.
namespace msg {
enum : uint16_t { axial = 1, radial = 2 };
}

struct Voice {
  bool alive = false, held = false, cooled = false, stolen = false;
  double push = 0;  // the laser's push now, the share of the resistor's loss it makes up (Press)
  double coolK = 1; // the cooling laser's strength after this lift, × the usual (forte/lift.h)
  int key = 0, N = 0, M = 0;
  int64_t born = 0;
  double alpha = 0; // its trap's radial pull, ω_x / ω_z: the wheel's, or its own slide's
  bool own = false; // its own slide sets alpha (else it follows the wheel's)
  Crystal crys;     // the crystal it plays, whose modes its motion is in
  double f0 = 0;   // the key's note: the trap's axial frequency, heard
  double bend = 1; // its own bend (MPE), gliding
  double fNow = 0; // its axial frequency as last tuned: the note × the wheel's bend × its own
  double lam[MAXM] = {}, wl[MAXM] = {}, wr[MAXM] = {}, sR[MAXM] = {}, sD[MAXM] = {};
  bool on[MAXM] = {}; // modes it plays (Quality)
  // per mode: the phasor, its step per sample, its output weights (Re and Im), and the σ and ω_d they were made for
  double cr[MAXM] = {}, ci[MAXM] = {}, rr[MAXM] = {}, ri[MAXM] = {};
  double lr[MAXM] = {}, li[MAXM] = {}, gr[MAXM] = {}, gi[MAXM] = {};
  double sig[MAXM] = {}, wd[MAXM] = {};
};

class IonChainEngine : public Engine {
 public:
  static constexpr int kPool = 40, kMaxVoices = 32;
  explicit IonChainEngine(double fs);
  void setParams(const double *P) override;
  void noteOn(int key, double velocity) override;
  void noteOff(int key, double velocity) override;
  void setSustain(bool on) override;
  void allNotesOff() override;
  void bend(double value) override;
  void noteBend(double ratio, int key) override { expr.setBend(ratio, key); }
  void slide(double value, int key) override { expr.setSlide(value, key); } // its own trap's radial pull
  void pressure(double value, int key) override { press.set(value, key); }
  int voiceCount() const override;
  void process(float *L, float *R, int n) override;

  // read by the tests (ionchain-web.cpp)
  std::array<Voice, kPool> voices;
  Crystal crystal;
  Couplings cpl;
  Voice *newest = nullptr;

 private:
  void tune(Voice &v, bool keep = true);
  void motion(const Voice &v, double *q, double *qd) const;
  void place(Voice &v, const double *q, const double *qd);
  void take(Voice &v, const Couplings &k); // its crystal's modes, and these couplings
  void recouple(Voice &v);                 // its crystal's couplings for the parameters now, its motion kept
  void join(Voice &v, const Crystal &c);   // onto crystal c, its motion carried onto c's modes
  void cool(Voice &v, double k = 1);
  double energy(const Voice &v) const;
  double slideOf(const Voice &v) const;    // the radial pull its trap has now: its own slide's, or the wheel's

  std::array<double, p::count> P{};
  bool hasP = false, sustain = false;
  int64_t clock = 0;
  double bendNow = 1, bendTo = 1;
  double keyTarget[128] = {};
  forte::NoteExpression expr{12};
  forte::Pressures press;
  int stateEvery = 0, sinceState = 0;
  void slides(); // notes' own slides, before a block
  int turn = 0;  // the voice whose own slide is solved next, when more than one waits
  int pending = -1, pendingKey = -1; // the voice whose own crystal is being solved (−1: none), and its key
  double spent = 0; // the work that solve has taken
  Crystal solved; // that crystal, as far as its solve has got (its alpha: the one it is solved for)
};

} // namespace forte::ionchain
