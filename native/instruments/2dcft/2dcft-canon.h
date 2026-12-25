// 2dcft-canon.h — a phrase moved by a conformal map (Mode: Canon; Jesse, 2026-12-25): the ring hears what you play and gives
// it back as the theory's own symmetries move it.
//
// A conformal theory has no length of its own. Its ring's circumference L and the time of what happens on it scale
// together: a phrase of strikes on rings of size L at times t is as good a history of the theory as the same strikes on
// rings of size L/s at times t/s, its every line s times as high. So the interval of an answer and its tempo are one: an
// octave up is twice as fast, as a tape run at twice the speed is, but here the instrument that comes back is the same
// instrument. More generally any map t → t′ of time does this near each moment, by its own rate, s = dt/dt′, and the
// maps under which every correlator of the theory's operators struck at one place is unchanged (but for a factor s^Δ to each)
// are the ones the line's conformal group has, t′ = (αt + β)/(γt + δ): a wait, a dilation, and the special conformal map,
// whose rate changes on the way; with t → −t beside them, as the theories here are their own mirror images in time.
//   DILATE   t′ = t/s
//   REVERSE  t′ = (T − t)/s: the phrase backwards, each note's end its beginning. (Its strikes and its cooling run forwards
//            all the same: a ring's losses are the one thing here that knows which way time goes.)
//   CLIMB    t′ = t/(1 + κt): starts as you played it, and at the phrase's end, T, runs s = (1 + κT)² as fast and as high
//   INVERT   a ring of radius r and one of radius r₀²/r are images of each other under the plane's inversion x → r₀² x/|x|²
//            (which takes a state to its conjugate), so each note comes back at f₀²/f, as high over the mirror's as it was
//            under it, in the time it was played
// The maps are of a ring's own time too: an answer's ring cools s times as fast.
#pragma once

#include <algorithm>
#include <cmath>

#include "forte/fdlibm.h"

namespace forte::cft::canon {

enum Map : int { DILATE = 0, REVERSE = 1, CLIMB = 2, INVERT = 3 };

// A note's image: when it starts after the phrase's own start, how long it is, how fast its ring's time runs at its start
// (and how many times as high it is), and how that rate changes on: speed/(1 − climb·t)² t after its start, until it stops
// changing, `until` after (the phrase's end).
struct Image { double at = 0, length = 0, speed = 1, climb = 0, until = 0; };

// The image of a note from on to off in a phrase of length T. by: the rate s for DILATE and REVERSE; for CLIMB what it
// comes to at T.
inline Image image(Map map, double on, double off, double T, double by) {
  Image m;
  switch (map) {
    case DILATE: m.at = on / by; m.length = (off - on) / by; m.speed = by; break;
    case REVERSE: m.at = (T - off) / by; m.length = (off - on) / by; m.speed = by; break;
    case CLIMB: {
      const double k = T > 0 ? (std::sqrt(by) - 1) / T : 0, u = 1 + k * on;
      m.at = on / u; m.length = off / (1 + k * off) - m.at;
      m.speed = u * u; m.climb = k * u;
      m.until = T / (1 + k * T) - m.at;
      break;
    }
    case INVERT: m.at = on; m.length = off - on; break;
  }
  return m;
}
// the rate t after the image's start, over the one at its start
inline double rateAt(double climb, double until, double t) {
  if (climb == 0) return 1;
  const double u = 1 - climb * std::clamp(t, 0.0, until);
  return 1 / (u * u);
}

} // namespace forte::cft::canon
