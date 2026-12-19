// clavecin-web.cpp — the model's functions the page's views and the tests call
// (clavecin/src/clavecin-wasm.js), and the engine's test hooks (its conductor and its pairs).

#include "clavecin-engine.h"
#include "forte/web.h"

using namespace forte::clavecin;
using Voice = ClavecinEngine::Voice;

extern "C" {
// A bell cast for f: f2, D, H, mass, C; then its modes up to fMax with eta and the strike height:
// their number, then per mode m, k, f, sigma, reach, rad.
FORTE_EXPORT int clavecin_bell(double f, double eta, double strikeH, double fMax, double *out) {
  const Bell b = bellOf(f);
  BellMode modes[TIMBRE_MODES];
  const int n = bellModes(b, eta, strikeH, fMax, modes);
  int k = 0;
  for (double v : {b.f2, b.D, b.H, b.mass, b.C, (double)n}) out[k++] = v;
  for (int j = 0; j < n; j++) for (double v : {(double)modes[j].m, (double)modes[j].k, modes[j].f, modes[j].sigma, modes[j].reach, modes[j].rad}) out[k++] = v;
  return k;
}
FORTE_EXPORT double clavecin_breakdown(double d) { return breakdown(d); }
FORTE_EXPORT double clavecin_spark_gap(double dV) { return sparkGap(dV); }
FORTE_EXPORT double clavecin_contact_charge(double r, double E) { return contactCharge(r, E); }
FORTE_EXPORT double clavecin_clapper_cap(double r) { return clapperCap(r); }
FORTE_EXPORT double clavecin_clapper_mass(double r) { return clapperMass(r); }
FORTE_EXPORT double clavecin_hertz_k(double r) { return hertzK(r); }
FORTE_EXPORT double clavecin_hertz_time(double m, double K, double v) { return hertzTime(m, K, v); }
FORTE_EXPORT double clavecin_hertz_share(double w, double tau) { return hertzShare(w, tau); }
FORTE_EXPORT double clavecin_radiation(int l, double ka) { return radiationEfficiency(l, ka); }
FORTE_EXPORT double clavecin_corona(double V, double V0) { return corona(V, V0); }
FORTE_EXPORT double clavecin_key_time(double ms, double v) { return keyTime(ms, v); }
FORTE_EXPORT double clavecin_row_pan(int key) { return rowPan(key); }
// The constants: KEY_LO, KEY_HI, C_COND, C_JAR, LEVER_GAP, EPS0, GRAV, the table's T, H, volume, λ₂.
FORTE_EXPORT void clavecin_constants(double *out) {
  const double v[11] = {(double)KEY_LO, (double)KEY_HI, C_COND, C_JAR, LEVER_GAP, EPS0, GRAV, TIMBRE_T, TIMBRE_H, TIMBRE_VOLUME, TIMBRE_LAM2};
  for (int i = 0; i < 11; i++) out[i] = v[i];
}

// The tests' hooks, on the engine of a handle (forte_engine).
// The conductor: 0 V, 1 the indicator's V, 2 load, 3 leak, 4 corona, 5 globe (A), 6 its capacitance.
FORTE_EXPORT double clavecin_charge(ClavecinEngine *e, int which) {
  switch (which) {
    case 0: return e->V;
    case 1: return e->Vi;
    case 2: return e->Iload;
    case 3: return e->Ileak;
    case 4: return e->Icorona;
    case 5: return e->Iglobe;
    case 6: return e->cap();
    default: return 0;
  }
}
FORTE_EXPORT void clavecin_set_charge(ClavecinEngine *e, double V) { e->setCharge(V); }
// A key's pair, or null; its fields: 0 key, 1 down, 2 x, 3 v, 4 q, 5 lever, 6 V_B, 7 strokes,
// 8 sparks, 9 last stroke (m/s), 10 last spark (J), 11 D, 12 modes, 13 level, 14 clapper mass.
FORTE_EXPORT Voice *clavecin_pair(ClavecinEngine *e, int key) { return e->voiceOf(key); }
FORTE_EXPORT double clavecin_pair_get(Voice *v, int which) {
  switch (which) {
    case 0: return v->key;
    case 1: return v->down;
    case 2: return v->x;
    case 3: return v->v;
    case 4: return v->q;
    case 5: return v->y;
    case 6: return v->VB;
    case 7: return v->strokes;
    case 8: return v->sparks;
    case 9: return v->lastStroke;
    case 10: return v->lastSpark;
    case 11: return v->bell.D;
    case 12: return v->A.n;
    case 13: return v->level;
    case 14: return v->m;
    case 15: return v->leverSparks;
    case 16: return v->lastLever;
    default: return 0;
  }
}
}
