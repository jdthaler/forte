// windharp-model.h — the physics of the Wind Harp: the wake and its shedding, each key's string,
// the linear analysis of lock-in (de Langre 2006) and the harmonic balance of the locked state,
// the shutters and the soundbox. The functions the engine uses give the same numbers to the last
// bit everywhere (V8's fdlibm for powers and trigonometry).
#pragma once

#include <numbers>

#include "forte/tuning.h"

namespace forte::windharp {

constexpr double TAU = 2 * std::numbers::pi;
constexpr int KEY_LO = 55, KEY_HI = 96; // G3–C7, the 42 keys the soundbox's taper is drawn on
// What it plays, A0–E7. Below G3 the strings are ropes (A0: 38 mm thick, 3.4 m long). Above E7 a
// string thin enough to shed at its note (St·U₀/D) has Re = U₀D/ν below RE_C at the reference wind:
// E7 sheds at Re 50, F7 would need 45, and no diameter reaches a note above ~2.7 kHz.
constexpr int KEY_MIN = 21, KEY_MAX = 100;
double keyFreq(double m);               // 440 · 2^((m − 69)/12), as V8 computes it

// ---- air and the wake ----------------------------------------------------------------------------
struct Air { double rho, nu, c; };
inline constexpr Air AIR{1.204, 1.516e-5, 343}; // 20 °C, sea level
struct Wake { double eps, A, CL0, gamma; };
inline constexpr Wake WAKE{0.3, 12, 0.3, 0.8};  // Facchinetti, de Langre & Biolley (2004a)
constexpr double RE_C = 47;                     // no shedding below this
constexpr double RE_FULL = 60;                  // the shedding's full strength from here (the model's ramp)
constexpr double U_REF = 4.0;                   // m/s: the wind each key's own string is cut for
constexpr double U_MAX = 8;                     // m/s: the wind slider's top (2 U_REF)
constexpr double U_TOP = 1.5 * U_MAX;           // m/s: the strongest wind that blows (gusts, aftertouch and the slider together)
constexpr double CORR = 5;                      // spanwise correlation length of a fixed cylinder's lift, in diameters

double strouhal(double Re); // Williamson & Brown (1998) to Re 150, Norberg (1987) from 300
double onset(double Re);    // the onset factor r(Re)
double vdpKappa(double e);  // the van der Pol limit cycle's frequency over its linear one

struct Shedding { double Re, St, r, fs, Om; bool sheds; };
Shedding shedding(double U, double D); // a fixed cylinder of diameter D in wind U

// ---- the strings ---------------------------------------------------------------------------------
struct Nylon { double rho, E; };
inline constexpr Nylon NYLON{1140, 4e9};
constexpr double L_REF = 0.8; // m: the scale, L = L_REF (f₀/100 Hz)^−½
constexpr int N_MAX = 30;     // modes (and wake stations) per string at most (a Message holds 30)

double diameterFor(double f, double U = U_REF);

// The parameters a string's design reads (windharp-params.js): n0, tuning (0 keys, 1 unison),
// unison (MIDI key), mass (winding ×), q (Q), and the keyboard's tuning (forte/tuning.h): on top
// of the harp's own, it moves each string's target by its key's ratio (by the unison key's, tuned
// in unison), and the key's pitch fNote with it, which the gauge is cut to shed at.
struct DesignParams { double n0 = 3; int tuning = 0; double unison = 55, mass = 1, q = 500; forte::Tuning keyboard; };
// A string's place in its key's course: how many cents its tuning is off, and the wind it is cut to
// sound its note in, over U_REF.
struct CourseOffset { int idx = 0, course = 1; double cents = 0, wind = 1; };

struct StringDesign {
  int key = 0;
  double D = 0, L = 0, T = 0, m = 0, ms = 0, mf = 0, mu = 0, B = 0, f0 = 0;
  double f[N_MAX] = {};
  int N = 0, n0 = 1; // its modes, and the harmonic it sounds in the wind it is cut for
  double zeta = 0, Re0 = 0, stress = 0;
  bool unison = false;
  double St0 = 0, fNote = 0, target = 0, lc = 0, cents = 0, wind = 1;
  int idx = 0, course = 1;
};
StringDesign stringDesign(int key, const DesignParams &P, const CourseOffset &o = {});

// The harmonic a key sounds at the reference wind: n0, or in unison the harmonic of the unison
// nearest the key's note.
int homeHarmonic(int key, const DesignParams &P);

// A key's course: strings of one tuning and several thicknesses, as old harps had. A string locks
// only within about ±2.4 % of the winds that shed at its harmonics, and those lie 20–50 % apart. So
// each string is cut to sound the note in a wind COURSE_STEP (in ln U) from its neighbour's, about a
// band's width, as many as reach the next harmonic, five at most: where one lets go as the wind
// changes, the next takes over. The first is the key's own (it sounds at U_REF), then in turn one
// for a stronger wind and one for a weaker.
constexpr int COURSE_MAX = 5;
constexpr double COURSE_STEP = 0.044, COURSE_CENTS = 0.6; // the others are tuned within this of the first (seeded)
int courseSize(int n0);
int courseOffsets(int key, int n0, CourseOffset *out, int most = COURSE_MAX); // returns how many

// ---- the linear analysis (de Langre 2006) --------------------------------------------------------
struct Harmonic { Shedding sh; double delta, lam, M, AM, wn; };
Harmonic harmonicParams(const StringDesign &S, int n, double U);
struct Root { double re, im; };
void coupledRoots(double delta, double lam, double AM, double eps, Root out[4]);
Root flutterGrowth(double delta, double lam, double AM, double eps = 0);
struct Band { int n; double lo, hi, mid, growth, AM; bool sheds; };
bool lockBand(const StringDesign &S, int n, Band &out);

// ---- the locked state: harmonic balance ----------------------------------------------------------
struct BalanceState { double w, Q, Y, P; };
constexpr int BALANCE_MAX = 8;
int balance(double delta, double lam, double AM, double M, double eps, double r, BalanceState *out); // returns how many (at most BALANCE_MAX)
bool lockedState(double delta, double lam, double AM, double M, double eps, double r, BalanceState &out);
double stationResponse(double F, double w, double r, double eps = WAKE.eps);
void modeShapeAt(int n, int J, double *out);
struct Locked { double w, Y; };
bool lockedDist(const Harmonic &h, const double *shape, int J, Locked guess, Locked &out, double eps = WAKE.eps);
double lockedAmplitude(const StringDesign &S, int n, double U);
struct LockedRange { Band band; double upTo, downTo, Ymid, Yup, Ydown; };
bool lockedRange(const StringDesign &S, int n, LockedRange &out);
inline double massDamping(const StringDesign &S) { return S.mu * S.zeta; }

// ---- shutters ------------------------------------------------------------------------------------
double shutterOpen(double v);  // s: a shutter opens in this (velocity 0 … 1)
double shutterReach(double v); // the part of the string it uncovers
double shutterClose(double v); // s: and shuts in this (v < 0: no release velocity)

// ---- gusts ---------------------------------------------------------------------------------------
struct Gust { double ratio, w2; };
inline constexpr Gust GUST{6, 0.38};

// ---- the soundbox --------------------------------------------------------------------------------
struct BoxMode { double f, Q, G; int sign[2]; };
struct Box { double r, mBass, mTreble, ropes, shelfF1, shelfF2; BoxMode modes[5]; }; // the top's mass per area at G3 and C7 (kg/m²)
inline constexpr Box BOX{1, 4, 0.36, 0.125, 500, 4000, {
  {140, 6, 1.8, {1, 1}}, // the air in the box
  {235, 8, 1.7, {1, -1}},
  {370, 9, 1.6, {1, 1}},
  {580, 10, 1.5, {1, -1}},
  {900, 10, 1.4, {1, 1}},
}};
double topMass(int key);
double boxGain(int key);

} // namespace forte::windharp
