// fortepiano-model.h — the physics: a Viennese fortepiano after Anton Walter (Vienna, 1790s): thin
// brass and iron strings, two to a note, at a tenth of a modern piano's tension, struck by
// leather-covered hammers of about a gram from a Viennese action, on a thin spruce soundboard.
// The left knee lever (the moderator) slides a strip of cloth between the hammers and the strings.
// SI units throughout.
//
// Each key is 1 to 3 stiff strings pinned at the nut and the bridge, each with two transverse
// polarisations, V (into the soundboard) and H. Partial n of a stiff string:
//   ωₙ² = (T kₙ² + EI kₙ⁴)/μ,   fₙ = n f₀ √(1 + B n²)/√(1 + B),   B = π² EI/(T L²)
// pushing on the bridge with F = Σ bₙ qₙ, bₙ = ±√(2/μL)(T kₙ + EI kₙ³). The bridge moves with
// velocity G·F: a rank-one damping shared by every mode of a polarisation (Weinreich's double
// decay), G the soundboard's driving-point admittance: a plate glued down all round whose modes
// radiate to two far-field microphones (Rayleigh integral). The hammer is a mass on a nonlinear,
// hysteretic leather spring, F = K[δᵖ + α d(δᵖ)/dt]₊; with the moderator, a layer of cloth in
// series with it, F = K_c[(δ_c/h)^p_c + α_c d(δ_c/h)^p_c/dt]₊.
//
// The models allocate (vectors): they are built off the audio thread (forte/background.h), or in
// place without threads (WebAssembly).
#pragma once

#include <array>
#include <cmath>
#include <cstdint>
#include <numbers>
#include <vector>

#include "forte/tuning.h"

namespace forte::fortepiano {

constexpr int KEY_LO = 29, KEY_HI = 91;  // Walter's compass, FF–g³, which the scale and pan are drawn on
constexpr int KEY_MIN = 21, KEY_MAX = 108; // what it plays: the 88 keys, A0–C8, the scale carried on
constexpr int BRASS_TOP = 47;            // B: brass up to here, iron above (the Walter wire)
struct Wire { double E, rho, strength; };
constexpr Wire IRON = {1.9e11, 7800, 0.8e9};   // soft iron wire, a third as strong as later steel
constexpr Wire BRASS = {1.05e11, 8500, 0.6e9}; // yellow brass wire

// Key velocity 0..1 → hammer speed, 0.2 … 4 m/s.
inline double hammerSpeed(double vel) { return 0.2 * std::pow(20.0, std::min(1.0, std::max(0.0, vel))); }

// The parameters the models depend on (the descriptor's, as the engine has them: a choice is its
// index). Defaults as in fortepiano-params.js.
struct ModelParams {
  int wire = 0;       // 0 walter (brass bass, iron treble), 1 iron, 2 brass
  int stringing = 0;  // 0 two, 1 three from c² up, 2 one
  bool stretch = true;
  double stiffness = 1, detune = 1.5, loss = 1, boardH = 4;
  double hardness = 1, hammerMass = 1, strike = 0.11;
  Tuning tuning;      // the keyboard's (forte/tuning.h): each key's pitch, before the stretch
};
ModelParams modelParams(const double *P); // from the engine's parameters (fortepiano-params.h order)

constexpr double PARTIAL_MAX = 10000; // Hz: no partial of a string above this is kept

// ---- scale design ------------------------------------------------------------------------------
double scaleLength(double m);   // the speaking length, m
double wireDiameter(double m);
bool isBrass(int m, int wire);
const Wire &wireOf(int m, int wire);
int stringCount(int m, int stringing);
double jitter(double m, double s = 0);

// A hammer: its mass (kg), the leather's K and p, the width of its contact on the string (m).
struct HammerDefaults { double mass, K, p, width; };
HammerDefaults hammerDefaults(double m);
// The moderator's cloth: F = K_c (δ_c/h)^p_c over the hammer's face, with its own hysteresis.
struct Cloth { double F0, p, alpha; };
constexpr Cloth CLOTH = {15, 2.5, 1e-3}; // N at full compression, exponent, s (a soft, lossy cloth: chosen, not measured)
constexpr double LEATHER_ALPHA = 4e-5;   // s: the leather's hysteresis

struct Scale {
  int key = 0;
  double f0 = 0, cents = 0, L = 0, d = 0, mu = 0;
  bool brass = false;
  double T = 0, EI = 0, B = 0, stress = 0, cT = 0, strength = 0;
};
Scale stringScale(int m, const ModelParams &P);
double stretchCents(int m, const ModelParams &P);
inline double octaveStretch(double B) { return 1200 * std::log2(std::sqrt(1 + 4 * B) / std::sqrt(1 + B)); }
double partialFreq(const Scale &S, int n);

// ---- the soundboard ------------------------------------------------------------------------------
// A rectangle a × b standing in for the Viennese board (thin spruce with a few light ribs), bending
// stiffness D = Dh·h³ and mass ρh = ρ·h for thickness h, loss factor η, the bridge's mass mb; the
// modes up to fmax (at most maxModes); air's sound speed c, the microphones' elevation θ (degrees)
// and the radiating edge's short-circuit length ℓ.
struct BoardConst { double a, b, Dh, rho, eta, mb, fmax; int maxModes; double c, theta, ell; };
constexpr BoardConst BOARD = {1.45, 0.82, 1.4e9, 600, 0.05, 0.02, 6000, 360, 343, 35, 0.4};
constexpr double BOARD_REF = 4; // mm: the thickness the microphones' trim is set on
constexpr double MIC_TRIM = 0.77;
constexpr int MAX_MODES = 1400; // modes a key may have, both polarisations of all its strings (the engine's CAP)
constexpr int SEGMENTS = 3;
inline int keySegment(int m) { return m < 52 ? 0 : m < 72 ? 1 : 2; }
std::array<double, 2> bridgePoint(int s);
// A clamped beam's mode with m half waves (the soundboard's shape along either side): z = βa, its
// value at the fraction u of the width, and its transform ∫₀ᵃ X(x) e^{iκx} dx, {re, im}.
struct ClampedShape {
  double z, sigma, A, C;
  explicit ClampedShape(int m);
  double at(double u) const;
  std::array<double, 2> ft(double kap, double a) const;
};

constexpr int RES_BANDS = 6, RES_PTS = 24;
constexpr double RES_STEP = 1.25;
extern const double RES_Q;
double bandPass(double f, double fc);
double highPass4(double f, double fc);

struct BoardModel {
  double boardH = 3, D = 0, rhoh = 0, fmax = BOARD.fmax;
  int K = 0;
  std::vector<double> omega, sigma, phi, RL, RR; // phi: K × SEGMENTS
  std::vector<int> m, n;
  double fRes = 0;
  std::array<double, RES_BANDS> resF{};
  std::array<double, RES_BANDS * 2 * SEGMENTS> res{};
  double Ginf = 0, mb = 0, fBridge = 0, f11 = 0, density = 0, fc = 0, micGain = 0;
};
// fmax and maxModes bound the modal band (the tests widen it to check the residual path against
// every mode).
BoardModel boardModel(double boardH, double fmax = BOARD.fmax, int maxModes = BOARD.maxModes);
std::array<double, 2> boardMobility(const BoardModel &B, int seg, double f);
double boardResponse(const BoardModel &B, int seg, double f, int mic);

// ---- one key -----------------------------------------------------------------------------------
struct Loss { double b1, b3; };
constexpr Loss LOSS = {0.35, 2.0e-9};           // iron: air drag, internal friction
constexpr double BRASS_B1 = 1.3, BRASS_B3 = 3; // brass's, as multiples of iron's

struct Partial {
  int n = 0;
  double k = 0, f = 0, w = 0, b = 0, sigInt = 0, GV = 0, bridgeV = 0, phiH = 0, damp = 0, stretch = 0;
};
// The hammer: its mass and the leather's K (the whole hammer's, for all its strings), p, and its
// hysteresis α; with the moderator, the cloth's force scale, exponent, hysteresis and thickness h
// (h = 0: no cloth). The cloth is the engine's to set, at each blow (the knee lever moves it).
struct Hammer { double mass = 0, K = 0, p = 0, alpha = 0, cF = 0, cp = 0, calpha = 0, ch = 0; };

// Strings × partials, flattened, partial by partial (the unison strings of a partial side by side,
// lowest partial first). The strings move in the vertical polarisation only (V): nV = n, and no H
// modes (the engine's H range is empty). A real bridge turns some of the sideways motion into
// vertical; here the sideways polarisation would not be heard, so it is left out.
struct KeyModel {
  int key = 0;
  Scale S;
  int ns = 1;
  std::array<double, 3> det{};
  std::vector<Partial> partials;
  int seg = 0;
  double beta = 0, xh = 0, wH = 0, xd = 0;
  Hammer hammer;
  bool hasDamper = false;
  // How many times as fast as at middle C its damper stops it. A pad of resistance R takes the share
  // R/Z₀ of a wave that passes under it (Z₀ = √(Tμ)) and so f₀R/Z₀ of the string's motion in a
  // second. From middle C up every pad takes the same share, so the rate rises with the pitch; below
  // it the pads are bigger, and the rate stays.
  double pad = 1;
  int n = 0, nV = 0;
  // tension modulation: the wire's stretch stiffness, ΔT = kc·∫u_x² (kc = EA/2L), and each
  // mode's stretch weight g = ∫φ′² = k²/μ (a mode's share of ∫u_x² per q², and ∂ω²/∂T)
  double kc = 0;
  std::vector<double> freq, sigma, w, c, bf, damp, g;
  std::vector<uint8_t> str;
  std::vector<uint16_t> idx;
};
KeyModel keyModel(int m, const ModelParams &P, const BoardModel &board, double fs = 48000);
// Each mode's share of the hammer's blow (KeyModel::w) for a strike at `strike` of the string's
// length (a note's own slide), as keyModel computes it.
void strikeWeights(const KeyModel &d, double strike, double *w);

struct DecayRates { double prompt, after; };
DecayRates decayRates(const Partial &p, int ns);

} // namespace forte::fortepiano
