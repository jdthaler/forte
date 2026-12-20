// mpe.h — MPE (MIDI Polyphonic Expression, MMA/AMEI 2018), as shared/mpe.js has it: a controller
// that gives each note a channel of its own, so that channel's pitch bend, pressure and CC74
// (slide) are that note's alone.
//
// Zones: the lower zone's master is channel 1 and its members 2, 3, …; the upper zone's master is
// channel 16 and its members 15, 14, …. The MPE Configuration Message (RPN 6 on a master: how many
// member channels, 0 for none) sets a zone up and resets its members' bend to ±48 semitones; RPN 0
// on a member changes that for the zone. What a master sends (its bend, pressure, controllers) is
// every note's, as plain MIDI is: the instrument's wheel bends by kBendSemitones.
//
// A note's slide (CC74) is how far its finger has moved from where it landed, and which way: 0 where
// it landed (none: the instrument's own setting), 1 at the key's top end (CC74 127, away from the
// player), −1 at its bottom end (0). So a finger resting mid-key on a Seaboard leaves the note as the
// computer keys play it, and one sliding up and one sliding down move it opposite ways (slideFrom).
//
// A channel's bend, pressure and CC74 are its note's from its note-on to its note-off, as the
// specification has it (§3.3: a note ceases to be affected by its channel after its Note Off),
// and what came on the channel before the note-on is where the note starts. The instruments keep
// a note's own expression by key, so a key's is its newest note's: a note struck on a key another
// channel still holds (a repeat whose last note-off comes late, a second finger on the key) takes
// the key from it, and the other channel moves it no more. A note let go with its pressure still
// up leaves its key unpressed (a finger gone presses nothing), and the next note on that key starts
// as hard as its own channel says (none, unless it sent some before its note-on).
//
// The mode: auto (the default) plays plain MIDI until a controller sends the configuration
// message, so an ordinary keyboard plays as ever; on plays as if the lower zone had 15 members
// until one says otherwise; off plays a controller that sent the message as a keyboard: its notes
// play, and what its member channels send of their own (bend, pressure, CC74) is no one's, so no
// note moves on its own and none moves them all. The zones it announces are kept, for on again.
#pragma once

#include <cmath>
#include <cstdint>

#include "forte/tuning.h"

namespace forte {

namespace mpe {
enum Mode : int { autoDetect = 0, on = 1, off = 2 };
inline constexpr int kModes = 3;
inline const char *const kModeNames[] = {"Auto", "On", "Off"};
inline constexpr double kMemberBend = 48; // semitones: a member's bend, until RPN 0 says otherwise
inline constexpr double kMaxBend = 96;    // semitones: no note bends further
} // namespace mpe

class MpeDecoder {
 public:
  // What a note's own channel sends, for that note (its key).
  struct Sink {
    virtual void noteBend(int key, double semitones) = 0;
    virtual void noteSlide(int key, double value) = 0;    // CC74 from where it landed, −1..1 (slideFrom); NaN: none
    virtual void notePressure(int key, double value) = 0; // channel pressure / 127
    virtual ~Sink() = default;
  };

  MpeDecoder() { reset(); }
  void setMode(int m);
  int mode() const { return mode_; }
  // Reads one MIDI message (status, data 1, data 2). True when it was MPE's own (a member channel's
  // pitch bend, channel pressure or CC74, handed to the sink as its note's; Off: to no one): the host
  // does nothing more with it. A member's note-on first hands the sink the key's bend and slide (and
  // its pressure, where that differs from what the key had; Off: nothing), then returns false: the
  // host plays the note as ever.
  bool midi(const uint8_t *d, Sink &sink);
  bool active() const { return members(0) > 0 || members(1) > 0; } // channels are notes' own now
  int members(int zone) const;      // 0: the lower zone, 1: the upper
  bool isMember(int channel) const; // 0-based
  double memberBend(int zone) const { return range_[zone]; }
  void reset();                     // forget every configuration message and channel
  // take another decoder's zones and member bend ranges (not its notes): the Forte app's next
  // instrument hears the controller as the last one did
  void adoptZones(const MpeDecoder &o) {
    for (int z = 0; z < 2; z++) { zone_[z] = o.zone_[z]; range_[z] = o.range_[z]; }
  }

 private:
  struct Channel {
    int note = -1;     // the note it plays (−1: none)
    int key = -1;      // the key it moves (−1: none: let go, or taken by a newer note on the key)
    double bend = 0;   // −1 … 1
    double slide = 0;  // 0 … 1, NaN: none yet
    double land = NAN; // the slide where the finger landed, NaN: not yet
    double press = 0;  // 0 … 1, as last sent
    int rpnMsb = 127, rpnLsb = 127; // the RPN data entry goes to (127: none)
    int dataMsb = -1;
  };
  int zoneOf(int channel) const;    // the zone a member channel is in, else −1
  int heard(int zone) const;        // its members from configuration messages alone
  int heardZoneOf(int channel) const; // the zone by those alone (Off), else −1
  void configure(int zone, int count);
  int mode_ = mpe::autoDetect;
  int zone_[2] = {-1, -1};          // members per zone, from a configuration message (−1: none came)
  double range_[2] = {mpe::kMemberBend, mpe::kMemberBend};
  Channel ch_[16];
  double given_[128] = {}; // the pressure each key was last handed
  void press(int key, double v, Sink &sink) { given_[key] = v; sink.notePressure(key, v); }
};

// A note's pitch bend as a frequency ratio: `semitones` along the keyboard's tuning from `key`
// (between keys the cents in between, as a glide), so a slide to the next key lands on its tuned
// pitch; 2^(semitones/12) in equal temperament.
double bendRatio(const Tuning &t, int key, double semitones);

// How far a slide u (0..1) has moved from where the finger landed, and which way: NaN (none) where
// it landed or before it landed, 1 at the key's top end, −1 at its bottom end. As shared/mpe.js slideFrom.
inline double slideFrom(double land, double u) {
  if (!(land == land) || !(u == u) || u == land) return NAN;
  return u > land ? (u - land) / (1 - land) : -(land - u) / land;
}

} // namespace forte
