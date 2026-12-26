// steelpan-engine.cpp — the steel pan's engine (steelpan-engine.h).

#include "steelpan-engine.h"

#include <algorithm>
#include <cmath>

#include "forte/dsp.h"

namespace forte::steelpan {

constexpr double OUT = 0.31;
constexpr double BEND_T = 0.02;   // s: a note's own bend glides as the instruments that bend glide theirs
constexpr double QUIET = 2e-6;    // a note below this (in thicknesses) and done ringing goes to sleep
constexpr int GRACE = 2048;       // samples a note stays alive after it wakes, to be driven
constexpr int POST = 512;         // samples between the views' messages
constexpr double STICK_T60 = 0.15; // s: a stick resting on a note after a fast lift
// Press: a full press holds the note's fundamental at HOLD times the swing the hardest stroke gives
// it, however hard it was struck (forte/press.h Sustainer), through a driver coil under the note's
// centre, where its fundamental swings most and its octave and third partials not at all
constexpr double HOLD = 1;
constexpr size_t MAX_COUPLINGS = NKEYS * 8 * 2 * kModes, MAX_WALL = NKEYS * kModes * 4;

SteelPanEngine::SteelPanEngine(double fs) : Engine(fs), notes(NKEYS) {
  for (int k = 0; k < NKEYS; k++) {
    notes[k].key = KEY_MIN + k;
    std::tie(notes[k].gl, notes[k].gr) = keyPan(KEY_MIN + k);
  }
  live.reserve(NKEYS);
  couplings.reserve(MAX_COUPLINGS);
  wallCouplings.reserve(MAX_WALL);
  buildWall();
}

// The skirt's ring modes, as exact two-pole resonators, up to the notes' top frequency.
void SteelPanEngine::buildWall() {
  const double top = std::min(18000.0, 0.45 * fs);
  wall.count = 0;
  for (int i = 0; i < kRingOrders; i++) {
    const double f = ringFreq(i + 2);
    if (f >= top) break;
    const ModeCoeffs c = modeCoeffs(f, kRingLoss * TAU * f, fs);
    for (int k = 2 * i; k < 2 * i + 2; k++) { wall.a1[k] = c.a1; wall.a2[k] = c.a2; wall.b[k] = c.b; wall.w[k] = TAU * f; }
    wall.count = 2 * i + 2;
  }
}

void SteelPanEngine::setParams(const double *p) {
  for (int i = 0; i < p::count; i++) P[i] = p[i];
  hasParams = true;
  version++;
  g = kRise * P[p::rise];
  for (int i : live) retune(notes[i]); // the notes sounding keep their motion, on the new modes
  couplingsDirty = true;
}

// The note's modes and their resonators, with the hand's damping if it is on the note.
void SteelPanEngine::retune(Note &v) {
  v.nm = noteModes(v.key, P.data(), std::min(18000.0, 0.45 * fs));
  coefs(v);
  const int nt = noteTriples(v.nm, v.tri.data());
  for (int n = 0, q = 0; n <= kModes; n++) {
    while (q < nt && std::max(v.tri[q].j, v.tri[q].k) < n) q++;
    v.triBelow[n] = q;
  }
  v.version = version;
}

void SteelPanEngine::coefs(Note &v) {
  const double w1 = TAU * v.nm.m[0].f;
  const double mute = v.damped ? sigmaFromT60(v.touch > 0 ? STICK_T60 : P[p::mute] * v.liftK) : 0;
  for (int i = 0; i < kModes; i++) {
    if (i >= v.nm.count) { v.a1[i] = v.a2[i] = v.b[i] = v.out[i] = v.wc[i] = 0; v.w[i] = 1; continue; }
    const Mode &m = v.nm.m[i];
    v.wc[i] = shape(m.i, m.j, 0, 0);
    const ModeCoeffs c = modeCoeffs(m.f * v.bent, m.sigma + mute, fs);
    v.a1[i] = c.a1; v.a2[i] = c.a2; v.b[i] = c.b;
    v.w[i] = TAU * m.f * v.bent;
    v.out[i] = OUT * m.rad * fs / w1; // radiated ∝ surface velocity: the mode's ẏ, in units of ω₁
  }
}

void SteelPanEngine::activate(Note &v) {
  if (v.active) return;
  v.y1.fill(0); v.y2.fill(0); v.F.fill(0);
  v.active = true; v.struck = false; v.damped = false; v.released = false; v.age = 0; v.press = Press{}; v.sus = Sustainer{};
  v.bent = expr.bendOf(v.key); // bent before it rang
  v.run = kTuned;
  retune(v);
  live.push_back(int(&v - notes.data()));
  couplingsDirty = true;
}

// A stroke: an impulse of force on every mode, shaped by the contact (a half-sine pulse) and by
// where it lands (along: the key's own slide, or the knob). The note keeps what it was doing: the
// strike adds to it.
void SteelPanEngine::strike(Note &v, double velocity) {
  if (v.version != version) retune(v);
  // Quality: at Medium and Low a stroke rings at most 8 and 6 modes, none of the untuned ones above
  // 16 and 12 kHz (they come by frequency: the highest go)
  const int most = pick(kModes, 8, 6);
  const double top = pick<double>(INFINITY, 16000, 12000);
  int run = std::min(kTuned, v.nm.count);
  while (run < v.nm.count && run < most && v.nm.m[run].f < top) run++;
  if (run > v.run) couplingsDirty = true; // its upper modes now meet the neighbours' and the skirt's
  v.run = std::max(v.run, run);
  const double f1 = v.nm.m[0].f, tau = contactTime(P[p::contact], f1, velocity), along = expr.slideOr(v.key, P[p::along]);
  for (int i = 0; i < run; i++) {
    Mode m = v.nm.m[i];
    if (along != P[p::along]) m.shape = shape(m.i, m.j, along, P[p::across]);
    v.y1[i] += v.b[i] * strikeGain(m, f1, tau) * velocity * fs;
  }
  v.struck = true; v.age = 0;
}

void SteelPanEngine::damp(Note &v, bool on) {
  if (v.damped == on) return;
  v.damped = on;
  retune(v);
}

// A hand laid on a note also stills the notes beside it that were only ringing along.
void SteelPanEngine::mute(Note &v) {
  damp(v, true);
  Neighbour nb[8];
  for (int i = 0, n = neighbours(v.key, (int)P[p::layout], nb); i < n; i++) {
    Note &u = notes[nb[i].key - KEY_MIN];
    if (u.active && !u.struck && !u.held) damp(u, true);
  }
}

void SteelPanEngine::noteOn(int key, double velocity) {
  if (!hasParams || key < KEY_MIN || key > KEY_MAX) return;
  Note &v = notes[key - KEY_MIN];
  activate(v);
  Neighbour nb[8];
  for (int i = 0, n = neighbours(key, (int)P[p::layout], nb); i < n; i++) {
    Note &u = notes[nb[i].key - KEY_MIN];
    activate(u);
    if (!u.struck) damp(u, false); // free to ring along again
  }
  v.touch = 0; v.liftK = 1;
  damp(v, false);
  v.held = true; v.released = false; v.vel = velocity; v.hand = false;
  v.rollIn = fs / P[p::rollRate];
  strike(v, velocity);
  v.tuneNow = true; // Press: the sustainer, on this stroke
  focus = key;
}

// Lift: the hand muting on release lands gently on a slow lift (a longer tail) and firmly on a fast
// one; with the notes let ring, a fast lift rests the stick on the note a moment, damping it.
void SteelPanEngine::noteOff(int key, double velocity) {
  if (key < KEY_MIN || key > KEY_MAX) return;
  Note &v = notes[key - KEY_MIN];
  v.held = false;
  if (!v.active) return;
  if (P[p::letRing] > 0.5) {
    if (const double t = liftPast(velocity); t > 0 && !v.damped) { v.touch = (int)(0.06 * t * fs); damp(v, true); }
    return;
  }
  v.released = true;
  v.liftK = liftScale(velocity);
  if (!sustain) mute(v);
}

void SteelPanEngine::setSustain(bool on) {
  sustain = on;
  if (!on) for (int i : live) if (notes[i].released && !notes[i].damped) { notes[i].liftK = 1; mute(notes[i]); }
}

void SteelPanEngine::allNotesOff() {
  presses.clear();
  for (int i : live) { notes[i].active = false; notes[i].held = false; }
  live.clear();
  couplings.clear();
  wallCouplings.clear();
  wall.y1.fill(0); wall.y2.fill(0); wall.F.fill(0); wall.driven.fill(false); wall.nOn = 0;
  focus = -1;
}

// The roll: the wheel's (a firm press sustains the note instead, and its own slide moves its sticks).
double SteelPanEngine::rollOf(const Note &) const { return P[p::roll]; }

int SteelPanEngine::voiceCount() const {
  int n = 0;
  for (int i : live) n += notes[i].struck;
  return n;
}

// The steel between neighbouring notes: a spring between each pair of their modes (all those they
// run) that are nearly in tune with each other (the others hardly exchange energy),
// V = ½K(xₐ − x_b)², K = κωₐω_b·√(mₐm_b), κ = coupling·weight: the two moving together don't stretch
// it, so the note the ear hears keeps its pitch, and the lighter note swings farther. Out of tune by δ,
// the other hardly follows, and the spring would only stiffen a note against it: the tuner, who tunes
// each note in place, has taken that out, so xₐ² and x_b² keep 1 / (1 + (δ/κ)²) of it. And the skirt: a spring between each note mode and each ring
// mode near it, V = k·xₚ·(cos nθ y_c + sin nθ y_s) with k = wall·ωₚω_n, θ where the note sits.
void SteelPanEngine::rebuildCouplings() {
  couplings.clear();
  wallCouplings.clear();
  couplingsDirty = false;
  Neighbour nb[8];
  // Quality: at Medium and Low only the tuned modes meet the neighbours', and at Low the skirt is still
  const int most = pick(kModes, kTuned, kTuned);
  if (P[p::coupling] > 0) for (int ia : live) {
    const Note &a = notes[ia];
    for (int t = 0, n = neighbours(a.key, (int)P[p::layout], nb); t < n; t++) {
      if (nb[t].key < a.key) continue; // each pair once
      const int ib = nb[t].key - KEY_MIN;
      const Note &b = notes[ib];
      if (!b.active) continue;
      const double r = std::sqrt(noteMass(b.key) / noteMass(a.key)); // K/mₐ = k·r, K/m_b = k/r
      for (int p = 0; p < std::min(a.run, most); p++) for (int q = 0; q < std::min(b.run, most); q++) {
        const double wa = a.w[p], wb = b.w[q], delta = std::fabs(wa - wb) / std::max(wa, wb), kap = P[p::coupling] * nb[t].weight; // (as the notes are bent)
        if (delta < kWindow && couplings.size() < MAX_COUPLINGS)
          couplings.push_back({ia, p, ib, q, kap * wa * wb * r, kap * wa * wb / r, 1 / (1 + (delta / kap) * (delta / kap))});
      }
    }
  }
  if (P[p::wall] > 0 && pick(true, true, false)) for (int ia : live) {
    const Note &a = notes[ia];
    const double th = noteAzimuth(a.key, (int)P[p::layout]);
    for (int p = 0; p < a.run; p++) for (int s = 0; s < wall.count; s += 2) {
      const double fa = a.nm.m[p].f, fw = wall.w[s] / TAU, n = s / 2 + 2;
      if (std::fabs(fa - fw) >= kWindow * fw || wallCouplings.size() + 2 > MAX_WALL) continue;
      const double k = P[p::wall] * a.w[p] * wall.w[s];
      wallCouplings.push_back({ia, p, s, k * std::cos(n * th)});
      wallCouplings.push_back({ia, p, s + 1, k * std::sin(n * th)});
    }
  }
  wakeWall();
}

void SteelPanEngine::wakeWall() {
  wall.driven.fill(false);
  for (const WallCoupling &c : wallCouplings) wall.driven[c.s] = true;
  const double quiet = pick(QUIET, 2e-5, 1e-4);
  wall.nOn = 0;
  for (int k = 0; k < wall.count; k++) {
    if (wall.driven[k] || std::fabs(wall.y1[k]) + std::fabs(wall.y2[k]) >= quiet) wall.on[wall.nOn++] = k;
    else wall.y1[k] = wall.y2[k] = wall.F[k] = 0;
  }
}

double SteelPanEngine::wallEnergy() const {
  double e = 0;
  for (int s = 0; s < wall.count; s++) { // ½ω²A², A from the last two samples (as amplitude())
    const double th = wall.w[s] / fs, a2 = wall.y1[s] * wall.y1[s] + wall.y2[s] * wall.y2[s] - 2 * wall.y1[s] * wall.y2[s] * std::cos(th);
    e += 0.5 * wall.w[s] * wall.w[s] * std::max(0.0, a2) / (std::sin(th) * std::sin(th));
  }
  return e;
}

double SteelPanEngine::amplitude(const Note &v, int p) const {
  const double th = v.w[p] / fs, s = std::sin(th);
  const double a2 = v.y1[p] * v.y1[p] + v.y2[p] * v.y2[p] - 2 * v.y1[p] * v.y2[p] * std::cos(th);
  return s > 1e-9 ? std::sqrt(std::max(0.0, a2)) / s : std::fabs(v.y1[p]);
}

void SteelPanEngine::process(float *L, float *R, int n) {
  for (int i = 0; i < n; i++) L[i] = R[i] = 0;
  for (int i : live) if (Note &v = notes[i]; v.touch > 0 && (v.touch -= n) <= 0) { v.touch = 0; damp(v, false); } // the stick lifts off
  // Press: how hard each held note's key is pressed (a firm press sustains it: below)
  for (int i : live) {
    Note &v = notes[i];
    v.press.follow(v.held ? presses.of(v.key) : 0, n, fs);
    if (v.tuneNow) { // the sustainer, tuned on the fundamental as the stroke has left it
      v.tuneNow = false;
      v.sus.tune(v.nm.m[0].sigma, 1, v.nm.m[0].f * v.bent, hardest(v.w[0] * amplitude(v, 0), v.vel, 1), HOLD, fs);
    }
    if (!(v.held && v.press.on() && v.sus.ready())) v.sus.rest();
    const double to = expr.bendOf(v.key), was = v.bent; // Glide: a hand on the note's rim
    if (was != to) { v.bent = glideTo(was, to, n / fs, BEND_T); coefs(v); couplingsDirty = true; }
  }
  if (couplingsDirty) rebuildCouplings(); // notes come or gone, or bent out of tune with their neighbours or into it
  for (int s = 0; s < n; s++) {
    for (const Coupling &c : couplings) {
      Note &a = notes[c.a], &b = notes[c.b];
      const double ya = a.y1[c.p], yb = b.y1[c.q];
      a.F[c.p] -= c.ka * (c.own * ya - yb);
      b.F[c.q] -= c.kb * (c.own * yb - ya);
    }
    // the skirt: pushed by the notes and pushing back; it radiates nothing
    for (const WallCoupling &c : wallCouplings) {
      Note &a = notes[c.a];
      a.F[c.p] -= c.k * wall.y1[c.s];
      wall.F[c.s] -= c.k * a.y1[c.p];
    }
    for (int j = 0; j < wall.nOn; j++) {
      const int k = wall.on[j];
      const double y = wall.a1[k] * wall.y1[k] - wall.a2[k] * wall.y2[k] + wall.b[k] * wall.F[k];
      wall.y2[k] = wall.y1[k]; wall.y1[k] = y; wall.F[k] = 0;
    }
    double l = 0, r = 0;
    for (int i : live) {
      Note &v = notes[i];
      // the dome's forces among the modes it runs
      domeForces(v.tri.data(), v.triBelow[v.run], v.run, v.y1.data(), v.w.data(), g * v.w[0] * v.w[0], v.F.data());
      if (v.held && v.press.on() && v.sus.ready()) { // Press: the driver coil, at the centre
        const double Fd = v.sus.force(v.y1[0], v.press.p, fs);
        for (int p = 0; p < v.run; p++) v.F[p] += v.wc[p] * Fd;
      }
      double out = 0, Q = 0;
      for (int p = 0; p < v.run; p++) {
        const double y = v.a1[p] * v.y1[p] - v.a2[p] * v.y2[p] + v.b[p] * v.F[p];
        out += v.out[p] * (y - v.y1[p]); // its velocity: no sound from the dome's slow sag
        v.y2[p] = v.y1[p]; v.y1[p] = y; v.F[p] = 0;
        Q += v.w[p] * v.w[p] * y * y;
      }
      if (const double most = kYield * v.w[0] * v.w[0]; Q > most) { // struck again and again, as hard as can be: the steel yields
        const double k = std::sqrt(most / Q);
        for (int p = 0; p < v.run; p++) { v.y1[p] *= k; v.y2[p] *= k; }
      }
      l += v.gl * out; r += v.gr * out;
      if (v.held) { // a roll: the sticks strike again while the key is down, with the roll up
        const double amt = rollOf(v);
        if (amt > 0.005 && --v.rollIn <= 0) {
          rng = rng * 1664525u + 1013904223u;
          strike(v, v.vel * amt * (v.hand ? 0.85 : 1));
          v.hand = !v.hand;
          v.rollIn = (fs / P[p::rollRate]) * (1 + 0.06 * ((rng >> 8) / 16777216.0 - 0.5));
        }
      }
    }
    L[s] = (float)l; R[s] = (float)r;
  }
  // asleep: notes that have rung out and are no longer driven (Quality: sooner at Medium and Low,
  // 20 and 34 dB above High's −108 dB under a full stroke)
  bool changed = false;
  const double quiet = pick(QUIET, 2e-5, 1e-4);
  for (size_t k = 0; k < live.size();) {
    Note &v = notes[live[k]];
    v.age += n;
    double e = 0;
    for (int p = 0; p < v.run; p++) e = std::max(e, std::fabs(v.y1[p]) + std::fabs(v.y2[p]));
    const bool rolling = v.held && (rollOf(v) > 0.005 || v.press.on());
    if (!std::isfinite(e)) e = 0; // a numerical failure: let it go
    if (e < quiet && v.age > GRACE && !rolling) {
      v.active = false; v.struck = false;
      live[k] = live.back(); live.pop_back();
      changed = true;
    } else k++;
  }
  if (changed) couplingsDirty = true;
  if (wall.nOn > 0 && !couplingsDirty) wakeWall(); // its modes left ringing on their own sleep once quiet
  if ((sincePost += n) >= POST) { sincePost = 0; postViews(); }
}

void SteelPanEngine::postViews() {
  if (!messages) return;
  if (focus >= 0 && notes[focus - KEY_MIN].active) {
    const Note &v = notes[focus - KEY_MIN];
    Message m;
    m.type = msgNote; m.key = (int16_t)focus; m.count = kTuned + 2;
    for (int p = 0; p < kTuned; p++) m.values[p] = (float)amplitude(v, p);
    double four = 0; // the untuned modes at the double octave, the pair (3,1) and (2,2)
    for (int p = kTuned; p < v.run; p++) if (std::fabs(v.nm.m[p].f / v.nm.m[0].f - 4) < 4 * kWindow) four = std::hypot(four, amplitude(v, p));
    m.values[kTuned] = (float)four;
    m.values[kTuned + 1] = (float)(v.age / fs);
    post(m);
  }
  Message m;
  m.type = msgPan;
  int k = 0;
  for (int i : live) {
    const Note &v = notes[i];
    double a = 0;
    for (int p = 0; p < kTuned; p++) a += amplitude(v, p);
    if (a < 1e-4) continue;
    if (k < 15) { m.values[2 * k] = (float)v.key; m.values[2 * k + 1] = (float)a; k++; }
    else { // keep the loudest fifteen
      int lo = 0;
      for (int j = 1; j < 15; j++) if (m.values[2 * j + 1] < m.values[2 * lo + 1]) lo = j;
      if (a > m.values[2 * lo + 1]) { m.values[2 * lo] = (float)v.key; m.values[2 * lo + 1] = (float)a; }
    }
  }
  m.key = (int16_t)k; m.count = (uint16_t)(2 * k);
  post(m);
}

} // namespace forte::steelpan
