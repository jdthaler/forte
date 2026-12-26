// blackhole-model.h — from a key press to the gravitational waves of a ringing black hole.
//
// Each key is a Kerr black hole whose (2,2,0) quasinormal mode sounds the key's pitch; its other
// modes fall where general relativity puts them, read from the Leaver table (qnm-table.h,
// converted from blackhole/data/qnm-table.json) by the same cubic Hermite interpolation. A binary
// merger of mass ratio q excites them (Kamaretsos et al.'s fits), seen at an inclination ι
// through the spin-weighted spheroidal harmonics; an optional inspiral chirps into the merger.
// With V8's fdlibm for exp, log, pow, sin, cos and atan2, and V8's log10 and Math.hypot, so a
// key's voice is the same to the last bit in the WebAssembly and the plugins.
#pragma once

#include "forte/tuning.h"

namespace forte::blackhole {

constexpr double MSUN_S = 4.925490947e-6; // G M☉ / c³ in seconds
constexpr double MSUN_KM = 1.476625;      // G M☉ / c² in km
constexpr double TC_MAX = 2;              // longest inspiral (s)
constexpr int KEY_LO = 21, KEY_HI = 108;  // A0–C8: the keys it plays (and caches)
constexpr int MAX_MODES = 16;             // a voice's modes (keyVoice makes at most 12)

// Math.log10 and Math.hypot (two arguments) as V8 computes them
double log10(double x);
double hypot2(double a, double b);

double keyFreq(double m);
double spinFromU(double u);
double uFromSpin(double a);

// ---- the QNM table, interpolated ----
struct Omega { double re, im; };
// Mω of (l, m, n) at spin a (M = 1); false if the table has no such mode
bool omega(int l, int m, int n, double a, Omega &out);
// the table as the views draw it: its spins (u) and each mode's Re Mω and log(−Im Mω) per spin
int tableSize();                 // spins
int tableModes();                // modes
const double *tableU();
void tableMode(int i, int &l, int &m, int &n, const double *&re, const double *&lim);

// ₛY_lm(θ, φ = 0), real
double swsh(int s, int l, int m, double theta);

// ₛS_lm(θ, φ = 0; c), the spin-weighted spheroidal harmonic for complex c = aω (M = 1): the
// angular function of the mode, which mixes in the spherical harmonics of the same m and other l
// as aω grows: unit norm on the sphere, its ₛY_lm part real and positive, so it is ₛY_lm at c = 0.
struct Spheroidal {
  static constexpr int N = 14; // ₛY_jm with j = max(|m|, |s|) … + N − 1
  int s = 0, l = 0, m = 0, lmin = 0;
  double bre[N] = {}, bim[N] = {}; // the coefficient of ₛY_{lmin+j, m}
  double Are = 0, Aim = 0;         // the separation constant
};
void spheroidal(int s, int l, int m, double cre, double cim, Spheroidal &out);
Omega spheroidalAt(const Spheroidal &S, double theta); // ₛS_lm(θ), as (re, im)

// ---- a key's voice: everything the engine needs for one key at the current settings ----
// The model's parameters (the descriptor's kind: 'model').
struct ModelParams {
  double spinU = 0, massRatio = 1.2, inclination = 30, t0 = 5, overtones = 1, retrograde = 0;
  bool inspiral = false;
  double inspiralOct = 1.5;
  forte::Tuning tuning; // the keyboard's (forte/tuning.h): the (2,2,0) mode sounds keyFreq × its ratio
  bool operator==(const ModelParams &) const = default;
};

struct Mode {
  int l = 0, m = 0, n = 0;
  double f = 0, gamma = 0, tau = 0, Q = 0, amp = 0;
  double cpr = 0, cpi = 0, cxr = 0, cxi = 0; // h₊ = Re(C₊ζ), h× = −Im(C×ζ)
};
// the inspiral and merger: the leading-order (quadrupole) chirp, τ_c from its end at fStart; past the
// innermost stable orbit a plunge, τ_P from its end there; from fJoin the merger, of time constant tauM
struct Chirp {
  double Mc = 0, fStart = 0, fIsco = 0, f220 = 0, tc = 0, cp = 0, cx = 0;
  double amp = 0, psi = 0, tcP = 0, fJoin = 0, tauM = 0, fadeT = 0;
};
struct Info { double key = 0, f0 = 0, a = 0, M = 0, Msun = 0, nu = 0, rPlusKm = 0, OmegaH = 0, hawkingK = 0; };
struct KeyVoice {
  int key = 0;
  int count = 0;
  Mode modes[MAX_MODES];
  bool hasChirp = false;
  Chirp chirp;
  Info info;
};

// The modes' angular functions depend on the spin and the inclination but not on the key, so a
// caller that builds many keys' voices can keep them here (one per thread).
struct Angular {
  double a = -1, iota = -1;
  bool have[5][9][3] = {};      // (l, m + 4, n)
  Omega y[5][9][3], ym[5][9][3]; // ₋₂S_lm(ι; aω) and ₋₂S_lm(π − ι; aω)
};
void keyVoice(int key, const ModelParams &P, double fs, KeyVoice &v, Angular *angular = nullptr);

// ---- the chirp's schedule in closed form ----
// The plunge starts at time t1 (frequency f1), the merger at tJ (z = f/f₂₂₀ there zJ) and the
// ringdown at t2; phi1 and phiJ the phases there, sJ the merger's own clock at tJ, gain the
// amplitude's scale.
struct Schedule { double f1, t1, phi1, tJ, phiJ, sJ, zJ, t2, gain; };
Schedule chirpSchedule(const Chirp &ch);
// its frequency (Hz), phase (rad) and amplitude at time t ≤ t2 (after it, held as they are at t2)
struct ChirpPoint { double f, phi, amp; };
ChirpPoint chirpAt(const Chirp &ch, const Schedule &s, double t);

// The note's strain, h₊ and h×, at n evenly spaced times (the page's plot); returns its duration.
double strainCurve(const KeyVoice &v, int n, float *hp, float *hx);

} // namespace forte::blackhole
