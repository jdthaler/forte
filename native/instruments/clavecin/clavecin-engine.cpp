// clavecin-engine.cpp — the real-time Clavecin électrique (clavecin-engine.h).

#include "clavecin-engine.h"

#include <algorithm>
#include <cstring>

#include "forte/settle.h"

namespace forte::clavecin {

namespace {
constexpr double OUT = 1;            // pressure 1 m off (Pa) → full-scale audio
constexpr double PEND_Q = 100;       // the clapper's swing on its silk: its quality factor (the silk's own losses)
constexpr double SPARK_REST = 50e-6; // s: a gap that has just sparked must deionise before it sparks again
// A spark does not jump the moment the field is enough: it waits for a free electron to start its avalanche, a
// random wait (the statistical time lag). Drawn for each of the levers' sparks from an exponential with this mean,
// a choice rather than a measurement, so that the levers of a chord put down together spark a little apart.
constexpr double LEVER_LAG = 0.2e-3;
constexpr double SILENT = 1e-7;      // a released pair is done once its bells fall this far below their loudest (energy: 70 dB)
constexpr double PAN_PAIR = 0.06;    // the two bells of a pair, either side of the pair's place
constexpr double C_INDICATOR = 10e-12, INDICATOR_RATE = 8; // the indicator's isolated bell, and its strokes per second
inline int maxVoices(Quality q) { return q == Quality::high ? 36 : q == Quality::medium ? 20 : 12; }
inline int maxModes(Quality q) { return q == Quality::high ? TIMBRE_MODES : q == Quality::medium ? 12 : 8; }
inline void pan(double p, double g[2]) { const double a = (std::clamp(p, -1.0, 1.0) + 1) * PI / 4; g[0] = std::cos(a); g[1] = std::sin(a); }
} // namespace

ClavecinEngine::ClavecinEngine(double fs) : Engine(fs), dt(1 / fs) {
  byKey.fill(-1);
}

void ClavecinEngine::setParams(const double *v) {
  settings++;
  std::memcpy(P.data(), v, sizeof(double) * p::count);
  hasParams = true;
  tuning = tuningOf(P.data());
  if (!charged) { V = P[p::limit]; Vi = V; charged = true; } // the globe has been turned until the indicator fell silent
}

int ClavecinEngine::voiceCount() const {
  int n = 0;
  for (const Voice &v : pool) n += v.inUse;
  return n;
}

void ClavecinEngine::coefs(Bells &b, double bend) {
  for (int j = 0; j < b.n; j++) {
    const double w = TAU * b.f[j] * bend * dt, rr = std::exp(-b.sigma[j] * dt);
    b.a1[j] = 2 * rr * std::cos(w); b.a2[j] = rr * rr; b.cs[j] = std::cos(w) / rr;
  }
}

void ClavecinEngine::cast(Voice &v) {
  v.cast = settings;
  v.bell = bellOf(keyFreq(v.key) * tuning.ratio(v.key));
  v.r = clapperRadius(P[p::ball], v.key); v.m = clapperMass(v.r); v.gap = P[p::gap]; v.L = P[p::thread]; v.Ceff = clapperCap(v.r);
  const Blow blow = blowOf(v.bell, v.r, P[p::strike], P[p::bounce], BLOW_SPEED);
  v.e = blow.bounce;
  BellMode modes[TIMBRE_MODES];
  int n = bellModes(v.bell, P[p::eta], P[p::strike], 0.45 * fs, modes);
  if (n > maxModes(quality)) { // Medium and Low keep the modes that send out the most sound from a blow: (amplitude·rad)²/σ
    auto heard = [&](const BellMode &m) { return blow.amp[m.j] * blow.amp[m.j] * m.rad * m.rad / m.sigma; };
    std::stable_sort(modes, modes + n, [&](const BellMode &a, const BellMode &b) { return heard(a) > heard(b); });
    n = maxModes(quality);
  }
  const double up = std::pow(2.0, P[p::unison] / 1200);
  for (Bells *b : {&v.A, &v.B}) {
    double y1[TIMBRE_MODES] = {}, y2[TIMBRE_MODES] = {}; // what still rings, by the table's modes
    for (int i = 0; i < b->n; i++) { y1[b->j[i]] = b->y1[i]; y2[b->j[i]] = b->y2[i]; }
    b->n = n;
    for (int i = 0; i < n; i++) {
      const BellMode &m = modes[i];
      b->j[i] = m.j; b->f[i] = m.f * (b == &v.B ? up : 1); b->sigma[i] = m.sigma; b->hit[i] = blow.amp[m.j]; b->rad[i] = m.rad;
      b->y1[i] = y1[m.j]; b->y2[i] = y2[m.j];
    }
  }
  coefs(v.A, v.bentNow); coefs(v.B, v.bentNow);
}

void ClavecinEngine::build(Voice &v, int key) {
  v.key = key;
  v.A.n = v.B.n = 0; // nothing rings
  v.bentNow = v.bent = expr.bendOf(key);
  cast(v);
  const double p0 = rowPan(key);
  pan(p0 - PAN_PAIR, v.gA); pan(p0 + PAN_PAIR, v.gB);
  // the clapper hangs still between its bells, all at the rod's potential, no field between them
  v.x = v.v = 0; v.y = 0; v.VB = V; v.q = 0; v.leverQuiet = 0; v.leverWait = -1;
  v.peak = v.level = v.age = v.quiet = 0; v.strokes = v.sparks = v.leverSparks = 0; v.lastLever = 0; v.flags = 0;
  v.dead = false;
}

void ClavecinEngine::noteOn(int key, double velocity) {
  if (!hasParams || key < 0 || key > 127) return;
  Voice *v = voiceOf(key);
  if (!v) {
    int live = 0, freeIdx = -1, steal = -1;
    double quietest = INFINITY, oldest = -1;
    for (int i = 0; i < POOL; i++) {
      const Voice &u = pool[i];
      if (!u.inUse) { if (freeIdx < 0) freeIdx = i; continue; }
      live++;
      if (!u.down && u.level < quietest) { quietest = u.level; steal = i; }
    }
    if (live >= maxVoices(quality) || freeIdx < 0) {
      if (steal < 0) for (int i = 0; i < POOL; i++) if (pool[i].inUse && pool[i].age > oldest) { oldest = pool[i].age; steal = i; }
      if (steal < 0) return;
      byKey[pool[steal].key] = -1;
      freeIdx = steal;
    }
    v = &pool[freeIdx];
    build(*v, key);
    v->inUse = true;
    byKey[key] = freeIdx;
  } else if (v->cast != settings) cast(*v); // still ringing, and the settings have changed since
  v->down = true; v->age = 0; v->quiet = 0;
  v->yTo = reachOf(key);
  v->yRate = 1 / std::max(1e-3, keyTime(P[p::travel], velocity));
  v->fresh = std::fabs(V - v->VB) <= 0.1 * V; // (a key that comes back quickly finds its clapper still running)
  newest.down(key);
}

void ClavecinEngine::noteOff(int key, double velocity) {
  Voice *v = voiceOf(key);
  newest.up(key);
  if (!v || !v->down) return;
  v->down = false;
  v->yTo = 0;
  // the lever falls back as the key comes up: in the knob's time for a middling lift (or none), twice
  // as long for every 0.1 slower
  v->yRate = 1 / std::max(1e-4, 1e-3 * P[p::travel] * fdlibm::pow(2.0, (0.5 - liftSpeed(velocity)) / 0.1));
}

void ClavecinEngine::allNotesOff() {
  for (Voice &v : pool) if (v.inUse && v.down) { v.down = false; v.yTo = 0; v.yRate = 1 / std::max(1e-3, 1e-3 * P[p::travel]); }
  newest.clear();
}

void ClavecinEngine::pressure(double value, int key) {
  value = std::clamp(value, 0.0, 1.0);
  if (key < 0) leanCh = value; else if (key < 128) lean[key] = value;
}

void ClavecinEngine::strike(Voice &v, Bells &b, double speed) {
  for (int j = 0; j < b.n; j++) {
    const double dv = -speed * b.hit[j];
    b.y1[j] += dv; b.y2[j] += dv * b.cs[j];
  }
  v.lastStroke = speed; v.strokes++;
}

void ClavecinEngine::process(float *L, float *R, int n) {
  for (int i = 0; i < n; i++) L[i] = R[i] = 0;
  if (!hasParams) return;
  while (n > 0) {
    const int m = std::min(n, 128);
    processBlock(L, R, m);
    L += m; R += m; n -= m;
  }
}

void ClavecinEngine::processBlock(float *L, float *R, int n) {
  const double Cs = cap(), tauLeak = P[p::leak], V0 = P[p::limit];
  const int nk = newest.key();
  const double press = std::max(leanCh, nk >= 0 ? lean[nk] : 0.0);
  Iglobe = P[p::globe] + 2e-6 * press; // Press: the globe turned harder
  const double crackK = std::sqrt(P[p::crack] * AIR.rho * AIR.c / (8 * PI * dt)); // a spark's W (J) → its two-sample pulse (Pa, 1 m off)
  double sumLeak = 0, sumCorona = 0, sumLoad = 0;
  // the voices sounding, their Doppler (a note's own bend) glided
  Voice *act[POOL];
  int na = 0;
  for (Voice &v : pool) {
    if (!v.inUse) continue;
    act[na++] = &v;
    v.bent = expr.bendOf(v.key);
    if (v.bent != v.bentNow) {
      v.bentNow = glideTo(v.bentNow, v.bent, n * dt, 0.02);
      coefs(v.A, v.bentNow); coefs(v.B, v.bentNow);
    }
    const double to = v.down ? reachOf(v.key) : 0.0;
    v.yTo = to;
  }
  static thread_local double outL[128], outR[128], crackL[129], crackR[129];
  for (int i = 0; i <= n; i++) { crackL[i] = crackR[i] = 0; if (i < n) outL[i] = outR[i] = 0; }
  for (int i = 0; i < n; i++) {
    // the conductor
    const double Ileak = V * Cs / tauLeak, Ic = corona(V, V0);
    V += dt * (Iglobe - Ileak - Ic) / Cs;
    if (V < 0) V = 0;
    sumLeak += Ileak; sumCorona += Ic;
    double dQ = 0; // charge the clappers and levers take from the conductor this sample
    // A bell joined to the conductor shares its charge with it at once: both go to (C V + C_B V_B)/(C + C_B).
    // Taken in turn, so any number joining together share exactly.
    auto share = [&](Voice &v) {
      const double Vn = (Cs * V + v.bell.C * v.VB) / (Cs + v.bell.C);
      dQ += Cs * (V - Vn); V = Vn; v.VB = Vn;
    };
    for (int a = 0; a < na; a++) {
      Voice &v = *act[a];
      // the lever
      if (v.y != v.yTo) {
        const double step = v.yRate * dt;
        v.y = v.y < v.yTo ? std::min(v.yTo, v.y + step) : std::max(v.yTo, v.y - step);
      }
      // bell B: on the charged rod, on earth, or between, sparking across what is left of either gap once the
      // field is enough and its lag is up; a spark still waiting when the lever lands goes at the touch
      auto leverSpark = [&](bool toRod) {
        double W;
        if (toRod) { const double d = V - v.VB; W = 0.5 * (Cs * v.bell.C / (Cs + v.bell.C)) * d * d; share(v); }
        else { W = 0.5 * v.bell.C * v.VB * v.VB; v.VB = 0; }
        const double a = crackK * std::sqrt(W);
        crackL[i] += a * v.gB[0]; crackR[i] += a * v.gB[1]; crackL[i + 1] -= a * v.gB[0]; crackR[i + 1] -= a * v.gB[1];
        v.lastLever = W; v.leverSparks++; v.flags |= 16; v.leverQuiet = SPARK_REST; v.leverWait = -1;
      };
      if (v.y <= 0) { if (v.leverWait >= 0) leverSpark(true); else if (v.VB != V) share(v); }
      else if (v.y >= 1) { if (v.leverWait >= 0) leverSpark(false); else v.VB = 0; }
      else {
        const int side = std::fabs(V - v.VB) >= breakdown(v.y * LEVER_GAP) ? 1 : std::fabs(v.VB) >= breakdown((1 - v.y) * LEVER_GAP) ? 2 : 0;
        if (!side) v.leverWait = -1;
        else if (v.leverQuiet <= 0) {
          if (v.leverWait < 0) { // xorshift32, then an exponential wait
            lagSeed ^= lagSeed << 13; lagSeed ^= lagSeed >> 17; lagSeed ^= lagSeed << 5;
            v.leverWait = -LEVER_LAG * fdlibm::log((lagSeed + 0.5) / 4294967296.0);
          }
          if ((v.leverWait -= dt) < 0) leverSpark(side == 1);
        }
      }
      if (v.leverQuiet > 0) v.leverQuiet -= dt;
      // the clapper
      const double VA = V, d = 2 * (v.gap + v.r), E = (VA - v.VB) / d, w0 = std::sqrt(GRAV / v.L);
      if (v.fresh) { // its first charge, as the field comes on: the nearer bell's, which drives it to the other
        const double q0 = ionCharge(v.r, E);
        if (std::fabs(v.q) < std::fabs(q0)) {
          const double q = (std::fabs(v.q) > 0.5 * std::fabs(q0) ? v.q * q0 < 0 : v.x > 0) ? -q0 : q0; // (and as the field grows, more of the same)
          if (q > 0) { V -= (q - v.q) / Cs; dQ += q - v.q; } // off the charged bell; the other's comes from the earth
          v.q = q;
        }
      }
      const bool idle = !v.down && std::fabs(E) < 1 && std::fabs(v.v) < 1e-6 && std::fabs(v.x) < 1e-7;
      if (!idle) {
        const double F = v.q * E - v.m * w0 * w0 * v.x - (v.m * w0 / PEND_Q) * v.v;
        v.v += (F / v.m) * dt;
        v.x += v.v * dt;
        const double xA = -(v.gap + v.r);
        auto Vf = [&](double x) { return VA + (v.VB - VA) * (x - xA) / d; };
        const double sA = v.gap + v.x, sB = v.gap - v.x;
        auto spark = [&](bool atB, double sGap) {
          const double Ve = atB ? v.VB : VA, qn = v.Ceff * (Ve - Vf(v.x)), dq = qn - v.q;
          const double W = 0.5 * std::fabs(dq) * std::fabs(v.q / v.Ceff + Vf(v.x) - Ve);
          if (atB && v.y > 0) { if (v.y < 1) v.VB -= dq / v.bell.C; } // a bell off the rod: its own charge, or earth's
          else { V -= dq / Cs; dQ += dq; if (atB) v.VB = V; }           // the conductor's
          v.q = qn;
          if (sGap > 0) {
            const double a = crackK * std::sqrt(W), *g = atB ? v.gB : v.gA;
            crackL[i] += a * g[0]; crackR[i] += a * g[1]; crackL[i + 1] -= a * g[0]; crackR[i + 1] -= a * g[1];
            v.lastSpark = W; v.sparks++; v.flags |= atB ? 2 : 1;
          }
          v.fresh = false;
        };
        if (sB <= 0) {
          v.x = v.gap;
          spark(true, 0);
          if (v.v > 0) { strike(v, v.B, v.v); v.flags |= 8; v.v = -v.e * v.v; }
        } else if (sA <= 0) {
          v.x = -v.gap;
          spark(false, 0);
          if (v.v < 0) { strike(v, v.A, -v.v); v.flags |= 4; v.v = -v.e * v.v; }
        } else {
          const double phi = Vf(v.x) + v.q / v.Ceff;
          if (v.quiet <= 0 && std::fabs(phi - v.VB) >= breakdown(sB)) { spark(true, sB); v.quiet = SPARK_REST; }
          else if (v.quiet <= 0 && std::fabs(phi - VA) >= breakdown(sA)) { spark(false, sA); v.quiet = SPARK_REST; }
        }
        if (v.quiet > 0) v.quiet -= dt;
      }
      // the bells
      double pa = 0, pb = 0;
      for (int j = 0; j < v.A.n; j++) {
        const double y = v.A.a1[j] * v.A.y1[j] - v.A.a2[j] * v.A.y2[j];
        v.A.y2[j] = v.A.y1[j]; v.A.y1[j] = y; pa += v.A.rad[j] * y;
      }
      for (int j = 0; j < v.B.n; j++) {
        const double y = v.B.a1[j] * v.B.y1[j] - v.B.a2[j] * v.B.y2[j];
        v.B.y2[j] = v.B.y1[j]; v.B.y1[j] = y; pb += v.B.rad[j] * y;
      }
      outL[i] += pa * v.gA[0] + pb * v.gB[0];
      outR[i] += pa * v.gA[1] + pb * v.gB[1];
    }
    sumLoad += dQ / dt;
  }
  for (int i = 0; i < n; i++) { L[i] += (float)(OUT * (outL[i] + crackL[i])); R[i] += (float)(OUT * (outR[i] + crackR[i])); }
  // the trailing half of a crack at the block's end
  if (crackL[n] != 0 || crackR[n] != 0) { L[n - 1] += (float)(OUT * crackL[n]); R[n - 1] += (float)(OUT * crackR[n]); }
  Ileak = sumLeak / n; Icorona = sumCorona / n; Iload = sumLoad / n;
  // the indicator: Delaborde's pair with one bell on silk, which rings until it has caught the
  // conductor's charge up, and again once the conductor has fallen well below it
  {
    const double vth = 6000, dV = V - Vi;
    if (std::fabs(dV) > vth) {
      const double E = std::fabs(dV) / (2 * (P[p::gap] + P[p::ball]));
      Vi += (dV > 0 ? 1 : -1) * 2 * contactCharge(P[p::ball], E) / C_INDICATOR * INDICATOR_RATE * n * dt;
    }
  }
  // voices done
  for (int a = 0; a < na; a++) {
    Voice &v = *act[a];
    v.age += n * dt;
    for (auto *b : {&v.A, &v.B}) { settleAll(b->y1, b->n); settleAll(b->y2, b->n); }
    double e = 0;
    for (int j = 0; j < v.A.n; j++) e += v.A.y1[j] * v.A.y1[j];
    for (int j = 0; j < v.B.n; j++) e += v.B.y1[j] * v.B.y1[j];
    v.level = e; v.peak = std::max(v.peak, e);
    // the clapper still, or swinging too little to reach either bell again
    const double w0 = std::sqrt(GRAV / v.L), still = v.v * v.v + w0 * w0 * v.x * v.x < 0.25 * w0 * w0 * v.gap * v.gap;
    if (!v.down && v.y <= 0 && still && (e < SILENT * v.peak || e < 1e-30)) {
      v.inUse = false; v.dead = true;
      if (byKey[v.key] >= 0 && &pool[byKey[v.key]] == &v) byKey[v.key] = -1;
    }
  }
  if (++blocks % 2 == 0) postView();
}

void ClavecinEngine::postView() {
  if (!messages) return;
  const int nk = newest.key();
  Voice *f = voiceOf(nk >= 0 ? nk : focus);
  if (nk >= 0) focus = nk;
  // the focused pair's strokes and sparks a second, averaged over about a second
  const double tb = 2 * 128 * dt, a = 1 - std::exp(-tb / 1.0);
  if (f && (f->key != rateKey || f->strokes < strokesSeen || f->sparks < sparksSeen)) { rateKey = f->key; sparksSeen = f->sparks; strokesSeen = f->strokes; sparkRate = strokeRate = 0; }
  if (f) {
    sparkRate += a * ((f->sparks - sparksSeen) / tb - sparkRate); sparksSeen = f->sparks;
    strokeRate += a * ((f->strokes - strokesSeen) / tb - strokeRate); strokesSeen = f->strokes;
  }
  Message s;
  s.type = msg::state; s.key = (int16_t)(f ? f->key : 0);
  const double qc = f ? contactCharge(f->r, std::fabs(V - f->VB) / (2 * (f->gap + f->r))) : 0;
  const double vals[] = {V, Iglobe, Ileak, Icorona, Iload, f ? f->VB : 0, f ? f->x / f->gap : 0, f ? f->v : 0, f && qc > 0 ? f->q / qc : 0, f ? f->y : 0,
                         Vi, sparkRate, strokeRate, f ? f->lastSpark * 1e6 : 0, f ? f->lastStroke : 0, f ? f->bell.D : 0, P[p::gap], f ? f->r : P[p::ball]};
  s.count = sizeof(vals) / sizeof(vals[0]);
  for (int i = 0; i < s.count; i++) s.values[i] = (float)vals[i];
  post(s);
  Message k;
  k.type = msg::keys; k.key = 0;
  for (Voice &v : pool) {
    if (!v.inUse) continue;
    if (k.count + 3 > 30) break;
    k.values[k.count++] = (float)v.key; k.values[k.count++] = (float)(v.x / v.gap); k.values[k.count++] = (float)v.flags;
    v.flags = 0;
  }
  post(k);
}

} // namespace forte::clavecin
