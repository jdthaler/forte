// cristal-model.h — the physics: the cristal Baschet (Bernard and François Baschet, 1952), glass
// rods stroked by wet fingers, each clamped on a steel stem whose bending is the note.
//
// Each key is a resonator after Couineaux, Ablitzer and Gautier (2023, 2025): two threaded steel
// shafts stand on the collector, the heavy bar that carries the vibration to the radiators, and a
// steel block joins their tops. One, the stem (Ø 3.76 mm), carries the glass rod (243 × Ø 7.8 mm),
// clamped by its end, and a tuning weight, at a height h of its length; the other, the second
// shaft, stands beside it and holds up its half of the block. The finger slides along the rod, so
// friction pulls the rod along its axis, which bends the stem. The shafts and the block are
// Euler–Bernoulli beam elements; the modes come from the generalised eigenproblem K x = ω² M x, and
// the stem is cut so that the mode the finger drives most is the note. The friction is Couineaux's
// fit to a wet finger on glass:
//   μ(Δv) = μd + (μs − μd)/(1 + |Δv|/V0),  μs = 2, μd = 0.3, V0 = 2 cm/s,
// and a mode starts to oscillate where the friction's fall outruns its damping:
//   F_N > 2 ζ ω m V0 (1 + u_f/V0)² / (μs − μd),
// with m the mode's mass at the rod and u_f the finger's speed. SI units. Nothing here allocates
// but stem(), which the engine runs off the audio thread.
#pragma once

#include <array>
#include <cmath>
#include <numbers>

namespace forte::cristal {

constexpr int KEY_LO = 36, KEY_HI = 84;  // C2–C6, the cristal's four octaves (Couineaux 2023: C1–C5, French names)
constexpr int KEY_MIN = 21, KEY_MAX = 108, NK = KEY_MAX - KEY_MIN + 1; // A0–C8, with the full range open
constexpr int MODES = 8;                 // modes kept a key (below 16 kHz, and passing some of the finger's pull to the feet)

// The parts (Couineaux, Ablitzer and Gautier 2025, Table 1 and Fig. 2)
constexpr double E_STEEL = 2.2e11, RHO_STEEL = 7900;
constexpr double E_GLASS = 5.0e10, RHO_GLASS = 2400;
constexpr double STEM_D = 3.76e-3;               // the vibrating threaded stem
constexpr double ROD_L = 0.243, ROD_D = 7.8e-3;  // the glass rod
constexpr double ROD_M = RHO_GLASS * std::numbers::pi * ROD_D * ROD_D / 4 * ROD_L; // 27.9 g
// Clamped by one end, the rod turns with its clamp and bends: its first bending mode there (βL =
// 1.8751: 84 Hz), which the clamp's turning drives through Γ = 2 √M L/(βL)². Its Γ² is 97 % of the
// rod's moment of inertia M L²/3 (the rest is its higher bendings, at 528 Hz and up, left out: the
// finger lies on the glass)
constexpr double ROD_BL = 1.8751040687;
inline const double ROD_F = ROD_BL * ROD_BL / (2 * std::numbers::pi * ROD_L * ROD_L) * std::sqrt(E_GLASS / RHO_GLASS) * ROD_D / 4;
inline const double ROD_TURN = 2 * std::sqrt(ROD_M) * ROD_L / (ROD_BL * ROD_BL);
// The block across the tops (their plongeoir), 90 × 20 × 6 mm of steel, 85 g; SPAN, how far apart
// the shafts stand under it, is read off their drawings (it hardly matters: the block hardly bends)
constexpr double BLOCK_L = 0.09, BLOCK_W = 0.02, BLOCK_T = 0.006, SPAN = 0.05;
// The second shaft's own first bending, held at both ends, as a multiple of the note. Couineaux's (Ø 4.5 mm
// and as long as the stem, 245 mm) bends at 352 Hz where the note is 186 Hz: 1.89 times. Every key's keeps that.
constexpr double SECOND = 1.89;
// The note's mode loses least (Couineaux 2023, measured); every other mode this many times more, and
// the modes that rock the rod lose more again: the glass then moves across the finger that lies on
// it, whose flesh resists by FLESH N·s/m halfway along the rod (both our estimates)
constexpr double OTHER_LOSS = 5, FLESH = 1.5;
constexpr double STROKE = 0.20;                  // m of the rod the finger travels in a stroke
// The collector every stem is bolted to: a heavy bar's mass on its mounts' spring (our estimate)
constexpr double COLLECTOR_M = 2, COLLECTOR_F = 20, COLLECTOR_ZETA = 0.02;
constexpr int ELEMENTS = 12;                     // beam elements along the stem (a third as many along the second shaft)

// The tuning weight on each stem's rod clamp: 20 g at C2, 10 g at C4, then halving every octave up
// (our estimate: heavier ones in the bass bring the rod's rocking close under the lowest notes).
double tuningWeight(int key);

struct Mode {
  double f, zeta;  // Hz; damping ratio
  double tip;      // the mode's shape at the rod, along its axis (mass-normalised: 1/tip² is its mass there)
  double col;      // its pull on the collector: the force at the two feet per unit of the mode (N/(m·√kg))
  double second = 0; // how much of its motion is the second shaft's (its share of the kinetic energy)
  double rock = 0;   // and how much is the glass rod's rocking and bending about its clamp
};

// A resonator's build: the stem's length (m), the rod's height on it (0..1), the weight at its clamp
// (kg), the second shaft's diameter (m) and the block's thickness (m; the tests make it immovable).
struct Build { double len, height, weight, second, block = BLOCK_T; };
// Its modes, each of loss ζ: ascending, up to max; the count.
int stemModes(const Build &b, double zeta, Mode *out, int max, int elements = ELEMENTS);
// The second shaft's diameter that puts its own bending (held at both ends, len long) at f (Hz).
double secondShaft(double len, double f);

// The parameters a stem depends on (P.height, P.loss) and its key's tuning: the ratio of its pitch
// to equal temperament's at A = 440 Hz (forte/tuning.h), which its stem is cut to.
struct StemParams { double height = 0.47, loss = 9e-4, ratio = 1; };
// Everything the engine and the views need for one key.
struct Stem {
  int key = 0;
  double f0 = 0, len = 0, weight = 0, height = 0, second = 0; // (height: P.height, or higher where the note needs it; second: the second shaft's diameter)
  int count = 0, main = 0; // modes kept; which is the note
  std::array<Mode, MODES> modes{};
  std::array<int, MODES> rank{}; // the modes in the order the Quality keeps them: the note, the second shaft's, then those that pass most to the feet
};
Stem stem(int key, const StemParams &P);

// Friction of a wet finger on glass (Couineaux 2023, after Derler's measurements): the static and
// sliding coefficients, V0, and the fingerprint ridges' random part.
struct Friction { double mus, mud, v0, noise; };
Friction friction(double wet);
inline double mu(double u, const Friction &f) { return f.mud + (f.mus - f.mud) / (1 + std::fabs(u) / f.v0); }

// The normal force (N) at which steady sliding at speed uf destabilises mode m: the friction's
// negative damping N (μs − μd) / (V0 (1 + uf/V0)²) equal to the mode's own, 2 ζ ω m.
double threshold(const Mode &m, double uf, const Friction &f);
// The lowest over a stem's modes (infinity if none can go).
double speakingThreshold(const Stem &s, double uf, const Friction &f);
// Key regulation: each key's threshold for a wet finger at the reference speed and the default
// build, which the finger's force is a multiple of (scaled by (1 + u/V0)² to its speed).
constexpr double U_REF = 0.1;
double regulation(int key);

// The upper bound of the stick–slip regime for one mode (Gautier et al. 2010, after Schelleng):
// F_max = π u √(k m) / (2 (μs − μd)), k = m ω².
double maxForce(const Mode &m, double uf, const Friction &f);

// The whiskers: steel wires Ø 1 mm clamped at one end in the collector, 0.6–1.5 m.
constexpr int WHISKERS = 24;
constexpr double WHISKER_D = 1e-3, WHISKER_ETA = 1e-3;
double whiskerLength(int i);
inline double cSteel() { return std::sqrt(E_STEEL / RHO_STEEL); }
// clamped–free: its n-th stretching mode (n = 1, 2, …), (2n − 1) c / 4L, and its first bending mode
inline double whiskerStretch(int i, int n) { return (2 * n - 1) * cSteel() / (4 * whiskerLength(i)); }
double whiskerSway(int i);

} // namespace forte::cristal
