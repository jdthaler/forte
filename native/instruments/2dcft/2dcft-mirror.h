// 2dcft-mirror.h — the same torus turned (Mode: Mirror; Jesse, 2026-12-25): a key's ring is answered by one of its duals,
// S, ST, ST⁻¹ or T.
//
// A ring of circumference L at inverse temperature β sweeps a torus in imaginary time, the plane modulo two steps: L round
// the ring and iβv up it, so τ = iy, y = βv/L (β/2π in units of the energy per unit Δ). Its partition function knows the torus and
// not which of its loops was called space, so every loop that goes once round is the circumference of a ring with the
// same Z. The answers are the three shortest besides the ring's own:
//   S     the loop up it: a ring of circumference L′ = yL at y′ = 1/y (τ → −1/τ)
//   ST    the diagonal: L′ = √(1 + y²) L at y′ = y/(1 + y²), and with a twist: once up it, the ring has turned by
//         1/(1 + y²) of itself (τ → −1/(τ + 1) = (−1 + iy)/(1 + y²))
//   ST⁻¹  the other diagonal: the same ring, twisted the other way
// At the same v an answer sounds L/L′ times as high. How hard a key is struck is what y goes by, so it sets how far off the
// answer is, and L what temperature the answer has: kT′ = ħv/L by S. The two are one ring at y = 1.
//
// The twist is e^(2πisθ) on a state of spin s, θ = ∓1/(1 + y²): a turn of the ring by θ between one end of the torus and the
// other. Two pickups θ apart hear just that, Σ_s P_s e^(2πisθ), so it is heard as the right pickup moved round by it
// (in a still ring, whose states of spin s and −s are as many, the two twists differ only where the pickups are apart).
//
// A turning ring (Rotation Ω) has y_L = y(1 − Ω) and y_R = y(1 + Ω) for its two chiral halves; by S each goes to its own
// inverse: L′ = √(y_L y_R) L, turning the other way. By ST its loop would lie partly in real time, so there the ring is still.
//
//   T     (T-duality, on the two lines): the ring as it is, its theory's radius R read as 1/R, which is the same theory
//         with momentum and winding exchanged. A strike by the primary (m, n) is answered by (n, m), Δ′/Δ times as high:
//         R⁴ for a pure momentum
#pragma once

#include <cmath>
#include <utility>

#include "2dcft-keys.h"

namespace forte::cft::mirror {

enum Turn : int { S = 0, ST = 1, ST_INVERSE = 2, T_DUAL = 3 };

// The answer to a ring at β turning at Ω (Ω = 0 but by S): how many times as high it sounds, its own β′ and Ω′, and the angle
// (radians) its twist moves the right pickup by.
struct Image { double ratio = 1, beta = 0, omega = 0, twist = 0; };
inline Image image(Turn turn, double beta, double omega = 0) {
  constexpr double TURN = 6.283185307179586;
  const double y = beta / TURN;
  if (turn == S) {
    const double still = 1 - omega * omega;
    return {1 / (y * std::sqrt(still)), TURN / (y * still), -omega, 0};
  }
  if (turn == T_DUAL) return {1, beta, omega, 0};
  const double long2 = 1 + y * y;
  return {1 / std::sqrt(long2), TURN * y / long2, 0, (turn == ST ? -1 : 1) * TURN / long2};
}
// T-duality on a primary: momentum for winding (a twist field, σ or τ of the orbifold, to a sum of the two, at its own Δ)
inline Operator swapped(Operator q) {
  if (q.sector == 0) std::swap(q.m, q.n);
  return q;
}

} // namespace forte::cft::mirror
