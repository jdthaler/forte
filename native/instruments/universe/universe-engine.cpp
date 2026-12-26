// universe-engine.cpp — the Early Universe's engine (universe-engine.h).

#include "universe-engine.h"

#include <algorithm>
#include <cmath>
#include <cstring>
#include <numbers>

#include "forte/dsp.h"

namespace forte::universe {

constexpr double OUT = 0.05;        // the output's gain: a forte note peaks about 0.3
constexpr double ATTACK_S = 0.002;  // s: the first instant's ramp (the beginning is a step, which would click)
constexpr double STEAL_T = 0.005;   // s: a stolen voice fades with this time constant
constexpr double REPORT_HZ = 30;    // state messages to the page a second
constexpr double BEND_T = 0.02;    // s: a note's own bend glides this fast
constexpr int BLOCK = 32;           // samples between the amplitudes' updates (they glide between)
constexpr double PI = std::numbers::pi;
constexpr double FADE_FROM = 4 * PI, FADE_TO = 6 * PI; // the streaming fundamental's phase over which a note ends
constexpr double WELLS_TO = PI;     // the phase after the key comes up by which the wells' share has gone (one release time)

float EarlyUniverseEngine::offerBuffer[OFFER_SIZE];

double rungBaryons(int j) {
  const ParamInfo &b = kParams[p::baryons];
  return b.def * std::pow(b.max / b.def, (j - HALF) / (double)HALF);
}

EarlyUniverseEngine::EarlyUniverseEngine(double fs)
    : Engine(fs), data([this](int, uint64_t v) -> std::unique_ptr<Universe> {
        // the page's universe, if it gave one for this version (only without threads: no race)
        if (offered && offeredVersion == v) { offeredVersion = 0; return std::move(offered); }
        if (snap.version.load(std::memory_order_acquire) != v) return nullptr;
        const Cosmology c{snap.ob.load(std::memory_order_relaxed), snap.oc.load(std::memory_order_relaxed),
                          snap.neff.load(std::memory_order_relaxed), snap.yp.load(std::memory_order_relaxed)};
        auto u = buildUniverse(c);
        return snap.version.load(std::memory_order_acquire) == v ? std::move(u) : nullptr;
      }),
      family([this](int j, uint64_t v) -> std::unique_ptr<Universe> {
        if (j < 0 || j >= RUNGS) return nullptr;
        // the page's, if it gave this rung for this family (only without threads, as above)
        if (offeredRung[j] && offeredRungVersion[j] == v) { offeredRungVersion[j] = 0; return std::move(offeredRung[j]); }
        if (famSnap.version.load(std::memory_order_acquire) != v) return nullptr;
        const Cosmology c{rungBaryons(j), famSnap.oc.load(std::memory_order_relaxed),
                          famSnap.neff.load(std::memory_order_relaxed), famSnap.yp.load(std::memory_order_relaxed)};
        auto u = buildUniverse(c);
        return famSnap.version.load(std::memory_order_acquire) == v ? std::move(u) : nullptr;
      }) {
  voices.reserve(2 * kMaxVoices);
}

EarlyUniverseEngine::~EarlyUniverseEngine() {
  for (Voice &v : voices) data.release(v.uni);
  data.release(latest);
}

uint64_t EarlyUniverseEngine::familyVersion(const double *p) const {
  uint64_t h = 1469598103934665603ull;
  for (const int i : {p::darkMatter, p::neutrinos, p::helium}) {
    uint64_t b;
    std::memcpy(&b, &p[i], sizeof b);
    h = (h ^ b) * 1099511628211ull;
  }
  return h | 1; // never 0, which means none
}

uint64_t EarlyUniverseEngine::versionOf(const double *p) const {
  uint64_t h = 1469598103934665603ull;
  for (const int i : {p::baryons, p::darkMatter, p::neutrinos, p::helium}) {
    uint64_t b;
    std::memcpy(&b, &p[i], sizeof b);
    h = (h ^ b) * 1099511628211ull;
  }
  return h | 1; // never 0, which means none
}

void EarlyUniverseEngine::setParams(const double *p) {
  for (int i = 0; i < p::count; i++) P[i] = p[i];
  const uint64_t v = versionOf(P.data());
  if (!hasParams || v != version) {
    version = v;
    snap.version.store(0, std::memory_order_release);
    snap.ob.store(P[p::baryons], std::memory_order_relaxed);
    snap.oc.store(P[p::darkMatter], std::memory_order_relaxed);
    snap.neff.store(P[p::neutrinos], std::memory_order_relaxed);
    snap.yp.store(P[p::helium], std::memory_order_relaxed);
    snap.version.store(version, std::memory_order_release);
#if FORTE_THREADS
    data.prepare(version, 0, 0, 0); // built on the worker, ahead of the next note
#endif
  }
  if (const uint64_t f = familyVersion(P.data()); !hasParams || f != fam) {
    fam = f;
    famSnap.version.store(0, std::memory_order_release);
    famSnap.oc.store(P[p::darkMatter], std::memory_order_relaxed);
    famSnap.neff.store(P[p::neutrinos], std::memory_order_relaxed);
    famSnap.yp.store(P[p::helium], std::memory_order_relaxed);
    famSnap.version.store(fam, std::memory_order_release);
#if FORTE_THREADS
    family.prepare(fam, 0, RUNGS - 1, 0); // on its worker, ahead of a slide
#endif
  }
  hasParams = true;
}

std::unique_ptr<Universe> EarlyUniverseEngine::unpack(const double *cos) const {
  auto u = std::make_unique<Universe>();
  u->c = {cos[0], cos[1], cos[2], cos[3]};
  u->tauStar = cos[4]; u->rsStar = cos[5]; u->k1 = cos[6];
  const float *t = offerBuffer;
  for (int m = 0; m < MAX_HARMONICS; m++) for (int j = 0; j < NT; j++) {
    u->sky[m][j] = t[(0 * MAX_HARMONICS + m) * NT + j];
    u->doppler[m][j] = t[(1 * MAX_HARMONICS + m) * NT + j];
    u->plasma[m][j] = t[(2 * MAX_HARMONICS + m) * NT + j];
  }
  return u;
}

bool EarlyUniverseEngine::offer(const double *cos) {
  std::array<double, p::count> q = P;
  q[p::baryons] = cos[0]; q[p::darkMatter] = cos[1]; q[p::neutrinos] = cos[2]; q[p::helium] = cos[3];
  if (!hasParams || versionOf(q.data()) != version) return false;
  offered = unpack(cos);
  offeredVersion = version;
  return true;
}

bool EarlyUniverseEngine::offerRung(int j, const double *cos) {
  std::array<double, p::count> q = P;
  q[p::darkMatter] = cos[1]; q[p::neutrinos] = cos[2]; q[p::helium] = cos[3];
  if (!hasParams || j < 0 || j >= RUNGS || cos[0] != rungBaryons(j) || familyVersion(q.data()) != fam) return false;
  if (family.peek(j, fam)) return true; // (built already)
  offeredRung[j] = unpack(cos);
  offeredRungVersion[j] = fam;
  return true;
}

// The universe voice v plays now. Without a slide of its own, its own; with one, the two rungs of
// the family about its baryons, blended in log ω_b, once both are ready (until then, its own).
// Without threads a rung the page has not offered is built here, at most `builds` a block.
EarlyUniverseEngine::Tables EarlyUniverseEngine::tablesOf(const Voice &v, int &builds) {
  Tables t{v.uni.data};
  const double ob = expr.slideOr(v.key, NAN);
  if (ob != ob) return t;
  const ParamInfo &b = kParams[p::baryons];
  const double x = std::clamp(HALF + HALF * std::log(ob / b.def) / std::log(b.max / b.def), 0.0, RUNGS - 1.0);
  const int j = std::min((int)x, RUNGS - 2);
  Data::Ref r[2];
  for (int i = 0; i < 2; i++) {
    r[i] = family.peek(j + i, fam);
    if (!r[i] && builds > 0) { builds--; r[i] = family.get(j + i, fam); } // (threads: asked for)
    if (!r[i]) return t;
  }
  return {r[0].data, r[1].data, x - j};
}


void EarlyUniverseEngine::setSustain(bool on) {
  sustain = on;
  int builds = 0;
  if (!on) for (Voice &v : voices) if (!v.held && !v.released) { v.released = true; if (!v.streaming) startStreaming(v, tablesOf(v, builds)); }
}

void EarlyUniverseEngine::allNotesOff() {
  for (Voice &v : voices) data.release(v.uni);
  voices.clear();
}

// The light goes free: from now on what is left where we listen fades as the waves stream away
// (whatever its baryons do from here: the light no longer feels them).
void EarlyUniverseEngine::startStreaming(Voice &v, const Tables &t) {
  const double j = std::min(v.u, 1.0) * (NT - 1);
  const int i = std::min((int)j, NT - 2);
  const double w = j - i;
  const auto at = [&](const auto &T) { return T[i] + w * (T[i + 1] - T[i]); };
  for (int m = 0; m < v.count; m++) {
    const Universe &U = *t.a;
    v.s0[m] = at(U.sky[m]); v.v0[m] = at(U.doppler[m]); v.p0[m] = at(U.plasma[m]);
    if (t.b) {
      const Universe &B = *t.b;
      v.s0[m] += t.w * (at(B.sky[m]) - v.s0[m]); v.v0[m] += t.w * (at(B.doppler[m]) - v.v0[m]); v.p0[m] += t.w * (at(B.plasma[m]) - v.p0[m]);
    }
  }
  // the waves' lengths, fixed now: k₁ = π / r_s* of the universe it was in
  const Universe &A = *t.a;
  v.k1tau = A.k1 * A.tauStar;
  if (t.b) v.k1tau += t.w * (t.b->k1 * t.b->tauStar - v.k1tau);
  v.streaming = true;
  v.x1 = v.xr = 0;
}

// Each harmonic's amplitudes now, the cosine's (the temperature) and the sine's (the Doppler
// shift, a quarter cycle on), without the tilt and velocity.
void EarlyUniverseEngine::amplitudes(Voice &v, const Tables &t, double *e, double *q) const {
  const Universe &U = *t.a;
  const bool plasma = (int)P[p::listener] == listener_::plasma, dop = !plasma && P[p::doppler] > 0.5;
  if (!v.streaming) {
    const double j = std::min(v.u, 1.0) * (NT - 1);
    const int i = std::min((int)j, NT - 2);
    const double w = j - i;
    for (int m = 0; m < v.count; m++) {
      const auto &T = plasma ? U.plasma[m] : U.sky[m];
      e[m] = T[i] + w * (T[i + 1] - T[i]);
      q[m] = dop ? U.doppler[m][i] + w * (U.doppler[m][i + 1] - U.doppler[m][i]) : 0;
    }
    if (t.b) {
      // its own slide: the rung above, blended in
      const Universe &B = *t.b;
      for (int m = 0; m < v.count; m++) {
        const auto &T = plasma ? B.plasma[m] : B.sky[m];
        e[m] += t.w * (T[i] + w * (T[i + 1] - T[i]) - e[m]);
        if (dop) q[m] += t.w * (B.doppler[m][i] + w * (B.doppler[m][i + 1] - B.doppler[m][i]) - q[m]);
      }
    }
    return;
  }
  // Free streaming. Light that went free with Θ₀ + ψ and the fluid's velocity √3 V = θ/k reaches one
  // place, after x = kΔτ, from a sphere of that radius. Averaged over the directions it comes from,
  // the temperature (with the climb) is (Θ₀ + ψ) j₀ − √3 V j₁, and the part that differs from one side
  // to the other, the dipole, 3(Θ₀ + ψ) j₁ + 3√3 V (j₀ − 2j₁/x), its rms over the directions 1/√3 of
  // that: V itself at x = 0, the Doppler shift. The sky is both; inside the plasma it is the average
  // without the climb, so once the waves have run out Θ₀ stays at −ψ, where the wells hold it. The
  // wells stay for ever and a let-go note can't: their share fades out in one release time.
  const double fade = v.x1 <= FADE_FROM ? 1 : v.x1 >= FADE_TO ? 0 : 0.5 + 0.5 * std::cos(PI * (v.x1 - FADE_FROM) / (FADE_TO - FADE_FROM));
  const double wells = v.xr >= WELLS_TO ? 0 : 0.5 + 0.5 * std::cos(PI * v.xr / WELLS_TO), r3 = std::sqrt(3.0);
  for (int m = 0; m < v.count; m++) {
    const double x = (m + 1) * v.x1, a = j0(x), b = j1(x), s = v.s0[m], u = plasma || dop ? v.v0[m] : 0;
    e[m] = fade * (s * a - r3 * u * b - (plasma ? wells * (s - v.p0[m]) : 0));
    q[m] = plasma ? 0 : fade * (r3 * s * b + 3 * u * (x < 1e-3 ? 1.0 / 3 : a - 2 * b / x));
  }
}

void EarlyUniverseEngine::noteOn(int key, double velocity) {
  if (!hasParams || key < 0 || key > 127) return;
  press.reset(key);
  Data::Ref r = data.get(0, version);
  if (r) {
    if (r.entry != latest.entry) { data.acquire(r); data.release(latest); latest = r; }
  } else r = latest; // still being built: the last one ready plays
  if (!r) return;
  // the same key again: the sounding note lets its light go
  int builds = 1;
  for (Voice &x : voices) if (x.key == key && x.held) { x.held = false; x.released = true; if (!x.streaming) startStreaming(x, tablesOf(x, builds)); }
  // past the voice limit (fewer at Medium and Low Quality), the oldest released voice, or else
  // the oldest, fades out
  int live = 0;
  Voice *victim = nullptr;
  for (Voice &x : voices) {
    if (x.stolen) continue;
    live++;
    if (!victim || (x.released && !victim->released)) victim = &x;
  }
  if (live >= pick(kMaxVoices, 20, 12) && victim) victim->stolen = true;
  if ((int)voices.size() >= 2 * kMaxVoices) {
    auto it = std::find_if(voices.begin(), voices.end(), [](const Voice &x) { return x.stolen; });
    if (it == voices.end()) it = voices.begin();
    data.release(it->uni);
    voices.erase(it);
  }
  voices.emplace_back();
  Voice &v = voices.back();
  v.key = key;
  v.uni = r;
  data.acquire(r);
  v.velocity = velocity;
  v.f = keyFreq(key) * tuningOf(P.data()).ratio(key);
  v.bent = expr.bendOf(key);
  const double top = std::min(0.45 * fs, 20000.0);
  v.count = std::clamp((int)std::floor(top / v.f), 0, pick(MAX_HARMONICS, 16, 10));
  const auto [l, rr] = keyPan(key);
  v.gl = l; v.gr = rr;
  // each wave's place along where we listen: a phase of its own, the same for a key every time
  uint32_t seed = 0x9e3779b9u ^ (uint32_t)(key * 2654435761u);
  for (int m = 0; m < v.count; m++) {
    seed = seed * 1664525u + 1013904223u;
    const double ph = TAU * (seed / 4294967296.0);
    v.c[m] = std::cos(ph); v.s[m] = std::sin(ph);
  }
  retune(v);
  const Tables t = tablesOf(v, builds);
  v.baryons = t.b ? expr.slideOr(key, NAN) : NAN;
  amplitudes(v, t, v.e.data(), v.q.data());
  focus = key;
  sinceReport = (int)(fs / REPORT_HZ);
}

void EarlyUniverseEngine::retune(Voice &v) const {
  for (int m = 0; m < v.count; m++) {
    const double w = (TAU * (m + 1) * v.f * v.bent) / fs;
    v.rc[m] = std::cos(w); v.rs[m] = std::sin(w);
  }
}

// Lift: how fast the freed light streams away: up to four times sooner after a fast lift, up to four
// times later after a slow one.
void EarlyUniverseEngine::noteOff(int key, double velocity) {
  const double s = liftScale(velocity);
  int builds = 0;
  for (Voice &v : voices) if (v.key == key && v.held) {
    v.held = false;
    if (!sustain) { v.released = true; v.liftK = s * s; if (!v.streaming) startStreaming(v, tablesOf(v, builds)); }
  }
}

void EarlyUniverseEngine::process(float *L, float *R, int n) {
  for (int i = 0; i < n; i++) L[i] = R[i] = 0;
  if (!hasParams) { data.audioCycle(); family.audioCycle(); return; }
  const double cosmic = 1 / (std::max(0.01, P[p::recombination]) * fs); // the table's time a sample
  const double free = PI / (std::max(0.01, P[p::release]) * fs);        // the fundamental's streaming phase a sample, released
  const double tilt = 0.5 * (P[p::tilt] - 2);                           // each harmonic's share: m^((n_s − 2)/2)
  const bool plasma = (int)P[p::listener] == listener_::plasma;
  const double steal = std::exp(-1 / (STEAL_T * fs)), attackN = ATTACK_S * fs;
  std::array<double, MAX_HARMONICS> e1, q1, w;
  int builds = 1; // without threads, a rung of the family the page has not offered, built here: one a block
  for (Voice &v : voices) {
    // its universe now: its own, or for its own slide the family's about its baryons
    const Tables tab = tablesOf(v, builds);
    v.baryons = tab.b ? expr.slideOr(v.key, NAN) : NAN;
    // the plasma's sound speed (a note's own bend): every wave faster or slower, those it takes past
    // the band's top silent
    if (const double to = expr.bendOf(v.key); v.bent != to) { v.bent = glideTo(v.bent, to, n / fs, BEND_T); retune(v); }
    // Press: a larger primordial amplitude, up to twice: every wave the larger with it (linear)
    v.amp = glideTo(v.amp, 1 + press.of(v.key), n / fs, PRESS_GLIDE);
    // and once the key's own pressure comes, it sets the level in place of the strike
    if (v.held) { if (press.came(v.key)) v.hold.came(); v.hold.step(n / fs); }
    const double vel = v.hold.vel(v.velocity, v.amp - 1);
    for (int m = 0; m < v.count; m++) w[m] = (m + 1) * v.f * v.bent < 0.48 * fs ? OUT * vel * v.amp * std::pow(m + 1.0, tilt) : 0;
    for (int i0 = 0; i0 < n; i0 += BLOCK) {
      const int len = std::min(BLOCK, n - i0);
      // the clock: conformal time up to recombination, then (inside the plasma, or once let go)
      // the light streaming away
      if (!v.streaming) {
        v.u += len * cosmic;
        if (v.u >= 1) { v.u = 1; if (plasma) startStreaming(v, tab); }
      } else {
        // k₁ Δτ: by the cosmic clock while the key is held, by the release's once it is let go
        const double dx = len * (v.released ? free / v.liftK : v.k1tau * cosmic);
        v.x1 += dx;
        if (v.released) v.xr += dx;
        if (v.x1 >= FADE_TO) v.done = true;
      }
      amplitudes(v, tab, e1.data(), q1.data());
      const double gl = v.gl, gr = v.gr, inv = 1.0 / len;
      for (int m = 0; m < v.count; m++) {
        double c = v.c[m], s = v.s[m], e = v.e[m], q = v.q[m];
        const double de = (e1[m] - e) * inv, dq = (q1[m] - q) * inv, rc = v.rc[m], rs = v.rs[m], g = w[m];
        double a = v.attack, f = v.fade;
        for (int i = i0; i < i0 + len; i++) {
          e += de; q += dq;
          const double env = (a < attackN ? 0.5 - 0.5 * std::cos(PI * a / attackN) : 1) * f;
          const double y = g * env * (e * c + q * s);
          L[i] = (float)(L[i] + gl * y); // a Float32Array's +=
          R[i] = (float)(R[i] + gr * y);
          const double t = c * rc - s * rs;
          s = s * rc + c * rs; c = t;
          a += 1;
          if (v.stolen) f *= steal;
        }
        // keep the phasor on the unit circle
        const double k = 1.5 - 0.5 * (c * c + s * s);
        v.c[m] = c * k; v.s[m] = s * k; v.e[m] = e1[m]; v.q[m] = q1[m];
      }
      v.attack += len;
      if (v.stolen) { v.fade *= std::pow(steal, len); if (v.fade < 1e-4) v.done = true; }
    }
  }
  if (focus >= 0 && (sinceReport += n) >= fs / REPORT_HZ) {
    sinceReport = 0;
    for (const Voice &v : voices) if (v.key == focus && !v.stolen) { report(v); break; }
  }
  std::erase_if(voices, [this](Voice &v) { if (v.done) data.release(v.uni); return v.done; });
  data.audioCycle();
  family.audioCycle();
}

// What the page draws: where the struck key's universe is in its history, and its light.
void EarlyUniverseEngine::report(const Voice &v) {
  Message m;
  m.type = kState; m.key = (int16_t)v.key; m.count = 8;
  m.values[0] = (float)v.u;
  m.values[1] = (float)v.x1;
  m.values[2] = v.streaming ? 1 : 0;
  m.values[3] = v.released ? 1 : 0;
  m.values[4] = v.held ? 1 : 0;
  m.values[5] = (float)v.velocity;
  m.values[6] = (float)v.baryons; // its own slide's (NaN: none)
  m.values[7] = (float)v.xr;
  post(m);
}

} // namespace forte::universe
