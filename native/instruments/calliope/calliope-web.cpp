// calliope-web.cpp — the model's functions the page's views and the tests call
// (calliope/src/calliope-wasm.js), a key's packed whistle for the engine, and the engine's test
// hooks (its steam, walls, voices and whistles).

#include "calliope-engine.h"
#include "forte/web.h"

using namespace forte::calliope;
using Voice = CalliopeEngine::Voice;
using Pipe = CalliopeEngine::Pipe;

extern "C" {
// One whistle (whistle(f, cutup)) and its bell voiced (pipeModel(f, voicing, tune)) into out,
// returning how many numbers: f, D, h, W, Ux, Ue, slit; then the pipe's f (air-equivalent), theta,
// A, M, Le, L, fRes, Q1, gain, H, the number of modes, then per mode f, sigma, Q.
FORTE_EXPORT int calliope_whistle(double f, double cutup, double gain, double offset, double tune, double *out) {
  const Whistle w = whistle(f, cutup);
  const PipeModel R = pipeModel(f, {cutup, gain, offset}, tune);
  int n = 0;
  for (double v : {w.f, w.D, w.h, w.W, w.Ux, w.Ue, w.slit, R.f, R.theta, R.A, R.M, R.Le, R.L, R.fRes, R.Q1, R.gain, R.geo.H, (double)R.nModes}) out[n++] = v;
  for (int k = 0; k < R.nModes; k++) for (double v : {R.modes[k].f, R.modes[k].sigma, R.modes[k].Q}) out[n++] = v;
  return n;
}
// The linear analysis of that bell (air-equivalent) at jet pressure p (½ρU², pipes-model.h
// linearRoot): mode n's root (Re s, Im s) into out; 0 if lost.
FORTE_EXPORT int calliope_linear_root(double f, double cutup, double gain, double offset, double tune, double p, int n, double *out) {
  PipeModel R = pipeModel(f, {cutup, gain, offset}, tune);
  const std::optional<forte::pipes::Cx> s = forte::pipes::linearRoot(R, p, n);
  if (!s) return 0;
  out[0] = s->re; out[1] = s->im;
  return 1;
}
FORTE_EXPORT double calliope_tuning(double f) { return tuning(f); }
FORTE_EXPORT double calliope_sat_pressure(double T) { return satPressure(T); }
FORTE_EXPORT double calliope_sat_temp(double p) { return satTemp(p); }
FORTE_EXPORT double calliope_sat_slope(double p) { return satSlope(p); }
FORTE_EXPORT double calliope_latent(double T) { return latentHeat(T); }
FORTE_EXPORT double calliope_mix_sound(double T, double x) { return mixSound(T, x); }
FORTE_EXPORT double calliope_bell_steam(double T) { return bellSteam(T); }
FORTE_EXPORT double calliope_bell_sound(double T) { return bellSound(T); }
FORTE_EXPORT double calliope_x_hot() { return xHot(); }
FORTE_EXPORT double calliope_c_hot() { return cHot(); }
FORTE_EXPORT double calliope_jet_speed(double p0) { return jetSpeed(p0); }
FORTE_EXPORT double calliope_mass_flux(double p0) { return massFlux(p0); }
FORTE_EXPORT double calliope_jet_reach(double p0) { return jetReach(p0); }
FORTE_EXPORT double calliope_spread(double h, double W) { return jetSpread(h, W); }
FORTE_EXPORT double calliope_cut_w(double f) { return cutW(f); }
FORTE_EXPORT double calliope_bell_d(double f) { return bellD(f); }
FORTE_EXPORT double calliope_slit_h(double D) { return slitH(D); }
FORTE_EXPORT double calliope_slit_share(double lift) { return slitShare(lift); }
FORTE_EXPORT double calliope_open_time(double v, double ms) { return openTime(v, ms); }
FORTE_EXPORT double calliope_boiler_store(double mw, double p) { return boilerStore(mw, p); }
FORTE_EXPORT double calliope_fire(double rate, double pb, double pSet) { return fire(rate, pb, pSet); }
FORTE_EXPORT double calliope_line_flow(double d, double pb, double pm) { return lineFlow(d, pb, pm); }
FORTE_EXPORT double calliope_steam_density(double p) { return steamDensity(p); }
FORTE_EXPORT double calliope_whistle_flow(double f, double cutup, double p0) { return whistleFlow(whistle(f, cutup), p0); }
FORTE_EXPORT double calliope_warm_time(double t) { return warmTime(t); }
FORTE_EXPORT double calliope_cool_time(double t) { return coolTime(t); }
FORTE_EXPORT double calliope_air_absorption(double f, double T, double rh, double p) { return airAbsorption(f, T, rh, p); }
FORTE_EXPORT double calliope_reflection_path(double d) { return reflectionPath(d); }
FORTE_EXPORT double calliope_row_pan(int key) { return rowPan(key); }
// The constants: P_A, T_HOT, T_COLD, STEAM_RATIO, P_DESIGN, THETA, K_JET, CD_SLIT, VALVE_SLIT, D_REF,
// H_REF, MOUTH, K_LINE, V_M, H_SOURCE, H_EAR, KEY_LO, KEY_HI, GAMMA_S, R_S, the four listening distances.
FORTE_EXPORT void calliope_constants(double *out) {
  const double v[24] = {P_A, tHot(), T_COLD, STEAM_RATIO, P_DESIGN, THETA, K_JET, CD_SLIT, VALVE_SLIT, D_REF, H_REF, MOUTH, K_LINE, V_M, H_SOURCE, H_EAR,
                        (double)KEY_LO, (double)KEY_HI, GAMMA_S, R_S, LISTEN_D[0], LISTEN_D[1], LISTEN_D[2], LISTEN_D[3]};
  for (int i = 0; i < 24; i++) out[i] = v[i];
}
// A key's whistle, packed (packKeyModels) into out, returning how many numbers: what the page sends
// with a note, and its engine takes (calliope_offer); P is indexed as in calliope-params.h.
FORTE_EXPORT int calliope_key_models(int key, const double *P, double *out) {
  Design d;
  d.voicing = {P[p::cutup], P[p::gain], P[p::offset]}; d.ratio = tuningOf(P).ratio(key);
  return packKeyModels(keyModels(key, d), out);
}
// A whistle for f cut with the correction `tune`, packed (the tuning tool's: tools/calliope-tuning.mjs
// plays it with calliope_use_models).
FORTE_EXPORT int calliope_whistle_packed(double f, double cutup, double gain, double offset, double tune, double *out) {
  KeyModels k;
  k.key = 0; k.design.voicing = {cutup, gain, offset};
  k.w = whistle(f, cutup); k.pipe = pipeModel(f, k.design.voicing, tune);
  return packKeyModels(k, out);
}
FORTE_EXPORT int calliope_offer(CalliopeEngine *e, const double *packed, int n) { return e->offer(packed, n); }
FORTE_EXPORT int calliope_use_models(CalliopeEngine *e, const double *packed, int n) { return e->useModels(packed, n); }
FORTE_EXPORT void calliope_configure(CalliopeEngine *e, unsigned seed, int track, int still) { e->configure(seed, track != 0, still != 0); }
FORTE_EXPORT int calliope_ready(CalliopeEngine *e, int key) { return e->ready(key); }

// The tests' hooks, on the engine of a handle (forte_engine).
// The steam: 0 pb, 1 pm, 2 pr, 3 mIn, 4 draw, 5 fired, 6 store (absolute pressures, kg/s, kg/Pa).
static double *steamField(CalliopeEngine *e, int which) {
  double *f[] = {&e->pb, &e->pm, &e->pr, &e->mIn, &e->draw, &e->fired, &e->store};
  return which >= 0 && which < 7 ? f[which] : nullptr;
}
FORTE_EXPORT double calliope_steam(CalliopeEngine *e, int which) { double *f = steamField(e, which); return f ? *f : 0; }
FORTE_EXPORT void calliope_set_steam(CalliopeEngine *e, int which, double v) { if (double *f = steamField(e, which)) *f = v; }
FORTE_EXPORT double calliope_wall(CalliopeEngine *e, int key) { return key >= 0 && key < 128 ? e->wall[key] : 0; }
FORTE_EXPORT void calliope_set_wall(CalliopeEngine *e, int key, double T) { e->setWall(key, T); }
FORTE_EXPORT double *calliope_noise(CalliopeEngine *e) { return e->noise.data(); }
// The voices in order, a key's voice (byKey) or null; a voice's fields: 0 key, 1 down, 2 fading,
// 3 lift, 4 env, 5 fade, 6 pSlit, 7 Ux, 8 Ue, 9 rGas; its whistle's: 0 freq() (real), 1 Uj, 2 asleep,
// 3 os, 4 the number of modes it plays, 5 its frequency (air-equivalent), 6 rt.
FORTE_EXPORT int calliope_voices(CalliopeEngine *e) { return e->nVoices; }
FORTE_EXPORT Voice *calliope_voice(CalliopeEngine *e, int i) { return i >= 0 && i < e->nVoices ? e->voices[i] : nullptr; }
FORTE_EXPORT Voice *calliope_by_key(CalliopeEngine *e, int key) { return key >= 0 && key < 128 ? e->byKey[key] : nullptr; }
FORTE_EXPORT double calliope_voice_get(Voice *v, int which) {
  switch (which) {
    case 0: return v->key;
    case 1: return v->down;
    case 2: return v->fading;
    case 3: return v->lift;
    case 4: return v->env;
    case 5: return v->fade;
    case 6: return v->pSlit;
    case 7: return v->Ux;
    case 8: return v->Ue;
    case 9: return v->rGas;
    default: return 0;
  }
}
FORTE_EXPORT double calliope_pipe_get(Voice *v, int which) {
  const Pipe &q = v->pipe;
  switch (which) {
    case 0: return q.freq();
    case 1: return q.Uj;
    case 2: return q.asleep;
    case 3: return q.os;
    case 4: return q.n;
    case 5: return q.R ? q.R->f : 0;
    case 6: return q.rt;
    default: return 0;
  }
}
}
