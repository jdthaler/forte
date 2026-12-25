// damper.h — the damper pedal part way down (half-pedalling): how much of a damper is left on what
// it damps, for the instruments whose pedal lifts felts off strings, tines, reeds, bars and tubes.
//
// A damper at rest sinks into its own felt under its weight. The pedal takes that weight up, and
// then lifts the felt clear, so part way down it only touches lightly, or only what still swings
// far enough to reach it: a loud note is braked until its swing falls short of the felt, and what is
// left rings on (Lehtonen, Askenfelt & Välimäki 2009, doi:10.1121/1.3162438, who measured those
// three stages on a grand piano).
//
// The felt is a hammer's: F = K [δᵖ + α d(δᵖ)/dt], δ its compression, so what it takes from a small
// motion is a resistance K α p δᵖ⁻¹, with p = 3 as δ². In units of the compression δ₀ it rests at
// (SINK), its face h over the resting string (−1 with the pedal up), a swing a sin θ meets the
// resistance (a sin θ − h)² of the whole damper's while a sin θ > h, and loses over a cycle
//
//   g(h, a) = (1/π) ∫ cos²θ (a sin θ − h)² dθ   over the contact
//
// of what the whole damper takes from it: h² for a small swing, nothing once a < h. The engines
// multiply their damper's rate by it, worked out again every block from the swing. Never more than
// the whole damper. The felt's stiffness (a little sharp while it touches) and the partials its
// knocks would stir are left out.
#pragma once

#include <algorithm>
#include <cmath>
#include <numbers>

namespace forte {

// g(h, a) above: the felt's face h over what it damps at rest, and the swing a, both in SINKs.
inline double feltGrip(double h, double a) {
  if (h <= -1) return 1;
  a = std::fabs(a);
  double g = 0;
  if (a <= -h) g = h * h + 0.25 * a * a; // in contact all the way round
  else if (a > h) {
    const double s = h / a, c = std::sqrt(1 - s * s), arc = std::numbers::pi - 2 * std::asin(s);
    const double c0 = 0.5 * arc - s * c, c1 = (2.0 / 3) * c * c * c, c2 = 0.125 * arc + 0.25 * s * c * (1 - 2 * s * s);
    g = (a * a * c2 - 2 * a * h * c1 + h * h * c0) / std::numbers::pi;
  }
  return std::min(g, 1.0);
}

// The pedal, from 0 (up) to 1 (down), as a continuous one sends it (CC64 / 127). A switch sends only
// the ends. Its first part is free travel (TAKE), then it takes the felts' weight up until they only
// just touch (CLEAR), then lifts them, slowly at first; from DOWN on it is down, for a pedal that
// never quite reaches 127. How the travel is shared out is a choice: a piano's felts leave the
// strings in a few millimetres of it, too few of a MIDI pedal's steps to play.
struct DamperPedal {
  static constexpr double TAKE = 0.3, CLEAR = 0.7, DOWN = 0.95;
  static constexpr double SINK = 0.5e-3; // m: how far a damper sinks into its felt (a choice: none was found measured)
  static constexpr double TOP = 10;      // SINKs over the string, all the way down
  double x = 0;

  bool up() const { return x <= TAKE; }
  bool down() const { return x >= DOWN; }
  bool part() const { return !up() && !down(); }
  // the felt's face over what it damps at rest, in SINKs
  double height() const {
    constexpr double slope = 1 / (CLEAR - TAKE), over = 1 - CLEAR;
    const double d = x - CLEAR;
    return d <= 0 ? std::max(-1.0, d * slope) : d * slope + d * d * (TOP - over * slope) / (over * over);
  }
  // the share of the whole damper on something swinging by `swing` metres where the felt meets it
  double grip(double swing) const { return up() ? 1 : down() ? 0 : feltGrip(height(), swing / SINK); }
};

// A two-pole mode's recursion (a1, a2) with an extra loss of x nepers a step, for the small x of a
// felt: its poles drawn in, its frequency as it was. Cheap enough to do every block.
inline void drawIn(double a1, double a2, double x, double &A1, double &A2) {
  const double r = 1 - x + 0.5 * x * x;
  A1 = a1 * r; A2 = a2 * r * r;
}

} // namespace forte
