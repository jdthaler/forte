// calliope-model.h — the physics of a steam calliope: its boiler and steam line, its valves, the
// steam jets of its whistles and the gas in their bells.
//
//   fire ─▶ boiler p_b: its water flashes to steam as the pressure falls, C_b dp_b/dt = ṁ_fire − ṁ_in
//              │
//   reducing valve (holds p_r) ─▶ steam line (ṁ ≤ A_l √(2ρ_b Δp/K_l)) ─▶ manifold p_m:
//              (V_m/R_s T_m) dp_m/dt = ṁ_in − Σ ṁ_whistle
//              │ each key's balanced valve, lift a, and its whistle's slit in series
//              ▼
//   the slit: steam expands to the air, U_x = √(2γ/(γ−1)·R_s T₀·(1 − (p_a/p₀)^((γ−1)/γ))), and its
//   flow is choked; the jet drags in the gas around it (ρ) as it crosses the cut-up W and keeps its
//   momentum, so its centre line reaches the lip at U_e = 2.47 √(G U_x h/(ρ W)), G the slit's mass
//   flux (a plane turbulent jet, Rajaratnam 1976)
//              ▼
//   the bell: a stopped flue pipe (the Pipe Organ's jets and modes, pipes-flue.h) in the gas the bell
//   holds: steam and the air its jet draws in, at the wall's temperature, with no more steam than
//   saturates there. c = √(γ_mix R T/M_mix): a cold whistle sounds as on air, a hot one, whose wall
//   has come to the dew point of what its jet brings it (82 °C, half steam), 20 % higher.
//
// Sources: Stoddard's patent (US 13,668, 1855: whistles on a steam chest, each valve two poppets of
// slightly different sizes on one stem); the Delta Queen's calliope, built by Thomas J. Nichol in 1923
// (32 notes, whistles of rolled sheet copper, bottom C about 6 inches across: Vasconcelos on
// steamboats.org and in the MMD); steam whistles' acoustics as Wikipedia's "Steam whistle" gathers
// them (quarter-wave bells; Barry and Ommundsen: steam 18–22 % above air on elongate whistles;
// Ommundsen: field speeds of sound in steam of 404 and 412 m/s; Gilbert 1897: a discharge
// coefficient of 0.72); IAPWS-IF97 for saturated steam. Units: SI. Nothing here allocates.
#pragma once

#include <array>
#include <cmath>
#include <numbers>
#include <optional>

#include "forte/dsp.h"
#include "pipes-model.h"

namespace forte::calliope {

using pipes::AIR;
using pipes::PipeModel;
using pipes::Voicing;

constexpr int KEY_LO = 60, KEY_HI = 91;   // c¹–g³: 32 whistles, as the Delta Queen's
constexpr int KEY_MIN = 21, KEY_MAX = 108; // A0–C8, with the full range open: the same scales, carried on
constexpr double P_A = 101325;             // the atmosphere (Pa)
constexpr double T_0C = 273.15;

// ---- steam and air ------------------------------------------------------------------------------
// IAPWS-IF97 region 4: the saturation line, both ways (p in Pa, T in K).
double satPressure(double T);
double satTemp(double p);
double satSlope(double p);                 // dT_sat/dp (K/Pa)
double latentHeat(double T);               // J/kg: Watson's correlation through 2256.4 kJ/kg at 100 °C
constexpr double R_U = 8.314462618;        // J/(mol K)
constexpr double M_W = 0.018015, M_A = 0.028965; // kg/mol: water, dry air
constexpr double CP_W = 33.9, CP_A = 29.2; // J/(mol K): steam and air as ideal gases, near 60–100 °C
constexpr double R_S = R_U / M_W;          // J/(kg K): steam
constexpr double GAMMA_S = 1.135;          // steam's isentropic exponent from dry and saturated, some of it condensing on the way (Zeuner; steam that stayed vapour would have about 1.3)
constexpr double C_W = 4250;               // J/(kg K): the boiler's water near 140 °C
// A steam–air mixture with steam mole fraction x at T: its speed of sound.
double mixSound(double T, double x);
// The gas in a bell whose wall is at T: steam up to what saturates at T, and no more than xHot(),
// the share the jet brings to a hot bell with the air it draws in.
double bellSteam(double T);
double bellSound(double T);
// A hot bell: its wall has come to the dew point of what the jet brings it, where steam stops
// condensing on it, so the gas is saturated at tHot(). The one number fitted: tHot() is where that gas
// sounds STEAM_RATIO above the whistle blown cold (on air, at 20 °C), Barry and Ommundsen's 18–22 % for
// elongate whistles. It comes to 81.7 °C and half steam, and steam mixed with 20 °C air to that share
// settles within a degree of it by its enthalpy (test/calliope-tests.mjs).
constexpr double STEAM_RATIO = 1.20, T_COLD = T_0C + 20;
double tHot(); // K
double xHot(); // the steam that saturates at tHot()
double cHot(); // bellSound(tHot())

// Steam from p0 (absolute, saturated) expanding to the air: the jet's speed once it has expanded
// (isentropic, some of the steam condensing as it cools), and the mass flux through a nozzle
// (kg/(m² s), choked below the critical ratio).
double jetSpeed(double p0);
double massFlux(double p0);
constexpr double CD_SLIT = 0.72;           // the slits' discharge coefficient (field tests)
constexpr double K_JET = 2.47;             // a plane turbulent jet: U_m/U₀ = 2.47 √(b₀/x) (Rajaratnam 1976)
inline double jetSpread(double h, double W) { return std::min(1.0, K_JET * std::sqrt(h / W)); }
// How fast the jet reaches the lip at the slit's pressure p0, against how fast at P_DESIGN. A jet
// crossing still gas of density ρ keeps its momentum, G U_x h per metre of slit, so its centre line has
// U_e = K_JET √(G U_x h/(ρ W)), and U_e goes as √(G U_x). A choked slit's steam leaves denser as the
// pressure rises, so this grows faster than U_x. At P_DESIGN the expanded steam (G/U_x = 0.80 kg/m³) is
// as dense as a hot bell's gas (0.81), and U_e is jetSpread(h, W) U_x.
double jetReach(double p0);

// ---- the whistles -------------------------------------------------------------------------------
// Bells of rolled copper on a scale through the Delta Queen's bottom C (about 6 inches across) at c¹,
// narrowing as f^−0.85 up the compass to 33 mm at g³ (and widening below c¹ as f^−0.5); the
// annular slit under each bell 1.6 mm wide at c¹, as √D; the mouth all round but its webs (90 %).
constexpr double D_REF = 0.152, BELL_EXP = 0.85, BELL_EXP_BASS = 0.5, H_REF = 1.6e-3, MOUTH = 0.9;
inline const double F_REF = keyFreq(KEY_LO);
inline double bellD(double f) { return D_REF * std::pow(f / F_REF, f >= F_REF ? -BELL_EXP : -BELL_EXP_BASS); }
inline double slitH(double D) { return H_REF * std::sqrt(D / D_REF); }
// Voiced for P_DESIGN, hot: the cut-up W where the spread jet crosses it at θ = U_e/(fW) = THETA,
//   W^(3/2) = K_JET U_x √h / (θ f),
// with the jet loop gain GAIN times the Pipe Organ's.
constexpr double P_DESIGN = 275790;        // Pa gauge: 40 psi (the Mississippi Queen's calliope is tuned at up to 15, its steam reduced to 50: Elbers 1998)
constexpr double THETA = 13, GAIN = 0.5;
double cutW(double f);
// The air-equivalent pipe: the bell's acoustics run in the Pipe Organ's model (air at 343 m/s) with
// the pipe's own time sped up by c/343 (FluePipe::retime), so the pipe is cut as an air pipe for
// f·343/c_hot, and its jet is the steam's divided by the same.
struct Whistle {
  double f = 0, D = 0, h = 0, W = 0, Ux = 0, Ue = 0, slit = 0; // the note, bell, slit, cut-up (m); jets (m/s); slit area (m²)
};
Whistle whistle(double f, double cutup = 1);
PipeModel pipeModel(double f, const Voicing &v, double tune = 0);
double tuning(double f); // the engine's measured correction (calliope-tuning.h, tools/calliope-tuning.mjs)
double thetaAt(const PipeModel &pipe, double Ue, double r); // θ of a jet U_e (m/s, real) in gas r = c/343

// ---- the valves -----------------------------------------------------------------------------------
// Each whistle stands on a balanced poppet valve (Stoddard: two poppets of unequal size on one stem)
// whose port is VALVE_SLIT times its slit's area: the port and the slit in series, so the slit has
// p·a²/(a² + 1) of the manifold's pressure (90 % wide open). A key opens it over openTime, a half
// cosine, and the steam and its spring shut it over closeTime.
constexpr double VALVE_SLIT = 3;
inline double slitShare(double lift) { const double a = VALVE_SLIT * lift; return (a * a) / (a * a + 1); }
inline double openTime(double velocity, double ms) { return (ms / 1000) * std::pow(2.0, (0.7 - std::clamp(velocity, 0.0, 1.0)) / 0.3); }

// ---- the steam: boiler, reducing valve, line and manifold ------------------------------------------
// The boiler's water flashes to steam as the pressure falls: each pascal gives
//   C_b = m_w c_w (dT_sat/dp) / h_fg   kg of steam.
// The fire holds it at its pressure: full steaming below 90 % of it, none at it.
inline double boilerStore(double mw, double p) { const double T = satTemp(p); return (mw * C_W * satSlope(p)) / latentHeat(T); }
constexpr double FIRE_BAND = 0.1;
inline double fire(double rate, double pb, double pSet) { return rate * std::clamp((pSet - pb) / (FIRE_BAND * pSet), 0.0, 1.0); }
// The line: a pipe with K_LINE velocity heads of loss (its bends, valves and length), carrying at
// most A√(2ρ Δp/K) from the boiler; the reducing valve opens to hold the manifold at its setting,
// answering in REG_T. The manifold: about V_M (a guess: no source gives one).
constexpr double K_LINE = 8, V_M = 0.02, REG_T = 0.01;
inline double lineArea(double d) { return std::numbers::pi * d * d / 4; }
inline double steamDensity(double p) { return p / (R_S * satTemp(p)); } // absolute p, saturated (ideal gas)
inline double lineFlow(double d, double pb, double pm) { // kg/s, absolute pressures
  if (pb <= pm) return 0;
  return lineArea(d) * std::sqrt((2 * steamDensity(pb) * (pb - pm)) / K_LINE);
}
// What a whistle draws (kg/s) with its slit's absolute pressure p0.
inline double whistleFlow(const Whistle &w, double p0) { return CD_SLIT * w.slit * massFlux(p0); }

// ---- the bells' walls --------------------------------------------------------------------------------
// Rolled sheet copper (Nichol's) of thickness t: steam condensing on it while it blows heats it
// towards tHot() (H_IN, slowed by the air in the bell); idle, it cools through the air on both faces
// (H_OUT) towards what the manifold under it keeps it at, `held` of the way from the air's
// temperature to tHot() (heat up its valve, and steam leaking past it).
constexpr double RHO_C_CU = 8960.0 * 385.0, H_IN = 1500, H_OUT = 15;
inline double warmTime(double t) { return (RHO_C_CU * t) / H_IN; }
inline double coolTime(double t) { return (RHO_C_CU * t) / H_OUT; }

// ---- where it is heard ------------------------------------------------------------------------------
// ISO 9613-1: the air's absorption (dB/m) at f for temperature T (K), relative humidity rh (%) and
// pressure p (Pa).
double airAbsorption(double f, double T, double rh, double p = P_A);
// The calliope on a boat's roof, H_SOURCE above the water, heard H_EAR above it at a distance d:
// the path the water's reflection adds.
constexpr double H_SOURCE = 10, H_EAR = 1.7;
inline double reflectionPath(double d) { return std::hypot(d, H_SOURCE + H_EAR) - std::hypot(d, H_SOURCE - H_EAR); }

// Stereo: the whistles stand in a row, the biggest at the left (−1 … 1).
double rowPan(int key);

} // namespace forte::calliope
