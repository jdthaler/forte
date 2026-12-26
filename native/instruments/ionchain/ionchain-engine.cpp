// ionchain-engine.cpp — the Ion Chain's engine (ionchain-engine.h).

#include "ionchain-engine.h"

#include <algorithm>
#include <cmath>
#include <numbers>

#include "forte/dsp.h"
#include "forte/fdlibm.h"

namespace forte::ionchain {

namespace {
constexpr double PI = std::numbers::pi;
constexpr double OUT = 0.12;     // the amplifier: one ion kicked at full velocity peaks near this
constexpr double BEND_T = 0.01;  // the pitch wheel's glide (s)
constexpr double STEAL_T = 0.006; // a stolen voice's fade (s)
constexpr double DONE = 1e-9;    // a cooled voice ends below this (velocity amplitude squared)
// Notes' own slides: the work their crystals' solves may take a block (flops, roughly, as
// solveCrystal counts them; a solve's setting up and its join, EACH, as one factorisation of the
// largest Hessian), and how far one solve moves a note's radial pull (by up to the factor STEP: a
// slide farther goes on in steps, each from the crystal before, so the ions keep their own
// arrangement). A solve that has taken GIVE_UP, forty blocks' work, stops where it got to.
constexpr double WORK = 16.0 * 40 * 40 * 40, STEP = 1.1, GIVE_UP = 40 * WORK, EACH = 40.0 * 40 * 40;
} // namespace

IonChainEngine::IonChainEngine(double fs) : Engine(fs) {
  stateEvery = 128 * (int)std::ceil(fs / 128 / 30); // at most 30 times a second, in whole blocks
}

int IonChainEngine::voiceCount() const {
  int n = 0;
  for (const Voice &v : voices) n += v.alive;
  return n;
}

// A mode's displacement and velocity from its phasor: q = Re c, q̇ = Re((−σ + iω_d) c).
void IonChainEngine::motion(const Voice &v, double *q, double *qd) const {
  for (int m = 0; m < v.M; m++) { q[m] = v.cr[m]; qd[m] = -v.sig[m] * v.cr[m] - v.wd[m] * v.ci[m]; }
}
// And the phasor for a displacement and velocity: c = q − i (q̇ + σ q) / ω_d.
void IonChainEngine::place(Voice &v, const double *q, const double *qd) {
  for (int m = 0; m < v.M; m++) {
    if (!v.on[m]) { v.cr[m] = v.ci[m] = 0; continue; }
    v.cr[m] = q[m]; v.ci[m] = -(qd[m] + v.sig[m] * q[m]) / v.wd[m];
  }
}

// The voice's step and output weights for its frequency now (the note × the wheel's bend × its
// own × √λ) and its losses (the resistor's, less what a pressed key's laser makes up; the
// cooling laser's once cooled; a stolen voice's fade). keep: its motion carried across the change,
// displacement and velocity as they were, or for a new frequency (a bend: the endcaps' voltage,
// changed slowly against the motion) each mode's action, its swing scaled by √(f / f'), as join's.
void IonChainEngine::tune(Voice &v, bool keep) {
  double q[MAXM], qd[MAXM];
  const double f = v.f0 * bendNow * v.bend, nyq = 0.45 * fs;
  if (keep) {
    motion(v, q, qd);
    if (v.fNow > 0 && f != v.fNow) {
      const double r = std::sqrt(f / v.fNow);
      for (int m = 0; m < v.M; m++) { q[m] /= r; qd[m] *= r; }
    }
  }
  v.fNow = f;
  for (int m = 0; m < v.M; m++) {
    const double fm = f * std::sqrt(v.lam[m]), w = 2 * PI * fm;
    const double s = v.sR[m] * (1 - v.push) + (v.cooled ? v.sD[m] * v.coolK : 0) + (v.stolen ? 1 / STEAL_T : 0);
    const double wd = std::sqrt(std::max(w * w - s * s, 1e-6 * w * w)); // (overdamped: barely turning)
    const double a = fdlibm::exp(-s / fs);
    v.rr[m] = a * fdlibm::cos(wd / fs); v.ri[m] = a * fdlibm::sin(wd / fs);
    v.sig[m] = s; v.wd[m] = wd;
    // out = Re(W c) with W = w (−σ + iω_d): the mode's velocity, as each channel hears it. Where the
    // two electrodes agree (half their sum) it is in phase in the two channels; what they hear
    // oppositely (half their difference: the breathing mode) goes to the left an eighth of a cycle
    // ahead and to the right, inverted, an eighth behind: a quarter of a cycle apart, not half, so
    // that it is still there where the two channels are mixed to one
    const double heard = fm < nyq ? sounding(v.lam[m]) : 0;
    const double both = 0.5 * (v.wl[m] + v.wr[m]) * heard, apart = 0.5 * (v.wl[m] - v.wr[m]) * heard * std::numbers::sqrt2 / 2;
    const double wl = both + apart, wr = both - apart; // and i · apart in each
    v.lr[m] = -s * wl - wd * apart; v.li[m] = wd * wl - s * apart;
    v.gr[m] = -s * wr - wd * apart; v.gi[m] = wd * wr - s * apart;
  }
  if (keep) place(v, q, qd);
}

// (A mode softer than LAM_SOFT, the crystal at the buckling itself or free to turn, swings as one
// that stiff: at zero it would let its ions drift off. It isn't heard: sounding.)
void IonChainEngine::take(Voice &v, const Couplings &k) {
  v.N = v.crys.N; v.M = v.crys.M; v.alpha = v.crys.alpha;
  for (int m = 0; m < v.M; m++) {
    v.lam[m] = std::max(v.crys.lam[m], LAM_SOFT); v.wl[m] = k.wl[m]; v.wr[m] = k.wr[m]; v.sR[m] = k.sR[m]; v.sD[m] = k.sD[m];
  }
}

void IonChainEngine::recouple(Voice &v) {
  Couplings k;
  couple(v.crys, P.data(), k);
  take(v, k);
  tune(v);
}

// Onto crystal c (of the voice's ions), as a trap changed slowly against the ions' own motion
// leaves them: each mode keeps its action, E/ω, and its phase (the adiabatic invariant), as the
// modes' shapes turn into c's. Its motion as a_m = √ω_m q_m + i q̇_m / √ω_m (|a_m|² / 2 = E_m / ω_m),
// carried through the ions' coordinates, x = B_before a, then a' = B_cᵀ x (both orthonormal, so
// the actions add up as before): a mode that keeps its shape keeps its action, its swing scaled
// by √(ω / ω'), and only where the shapes mix (the line buckling) does its action go to others.
void IonChainEngine::join(Voice &v, const Crystal &c) {
  double a[MAXM], ad[MAXM], x[MAXM], xd[MAXM], b[MAXM], bd[MAXM];
  motion(v, a, ad);
  const int M = v.M;
  const double f = v.f0 * bendNow * v.bend, was = v.fNow > 0 ? v.fNow : f; // (and a bend since, as tune's)
  for (int m = 0; m < M; m++) { const double r = std::sqrt(was * std::sqrt(v.lam[m])); a[m] *= r; ad[m] /= r; }
  for (int d = 0; d < M; d++) {
    double s = 0, sd = 0;
    for (int m = 0; m < M; m++) { s += v.crys.B[d][m] * a[m]; sd += v.crys.B[d][m] * ad[m]; }
    x[d] = s; xd[d] = sd;
  }
  for (int m = 0; m < M; m++) {
    double s = 0, sd = 0;
    for (int d = 0; d < M; d++) { s += c.B[d][m] * x[d]; sd += c.B[d][m] * xd[d]; }
    const double r = std::sqrt(f * std::sqrt(std::max(c.lam[m], LAM_SOFT)));
    b[m] = s / r; bd[m] = sd * r;
  }
  if (&v.crys != &c) v.crys = c;
  Couplings k;
  couple(v.crys, P.data(), k);
  take(v, k);
  tune(v, false);
  place(v, b, bd);
}

double IonChainEngine::slideOf(const Voice &v) const {
  const double s = expr.slideOr(v.key, NAN);
  return s == s ? std::clamp(s, kParams[p::aniso].min, kParams[p::aniso].max) : P[p::aniso];
}

double IonChainEngine::energy(const Voice &v) const {
  double e = 0;
  for (int m = 0; m < v.M; m++) e += (v.cr[m] * v.cr[m] + v.ci[m] * v.ci[m]) * v.wd[m] * v.wd[m];
  return e;
}

void IonChainEngine::setParams(const double *p) {
  const bool first = !hasP;
  const int N = std::clamp((int)std::lround(p[p::ions]), 1, MAXN);
  const bool solve = first || N != (int)std::lround(P[p::ions]) || p[p::aniso] != P[p::aniso];
  for (int i = 0; i < p::count; i++) P[i] = p[i];
  hasP = true;
  const forte::Tuning tuning = tuningOf(P.data());
  for (int k = 0; k < 128; k++) keyTarget[k] = keyFreq(k) * tuning.ratio(k);
  if (solve) solveCrystal(crystal, N, P[p::aniso], crystal.N == N ? &crystal : nullptr);
  couple(crystal, P.data(), cpl);
  for (Voice &v : voices) {
    if (!v.alive) continue;
    v.f0 = keyTarget[v.key];
    // the wheel's crystal, solved again: its motion onto the new modes; a crystal of other ions
    // rings on as it was, and a note's own slide keeps its own (process)
    if (solve && !v.own && v.N == crystal.N) join(v, crystal);
    else recouple(v);
  }
}

void IonChainEngine::noteOn(int key, double velocity) {
  if (!hasP) return;
  key &= 127;
  press.reset(key);
  Voice *v = nullptr;
  Couplings k;
  for (Voice &x : voices) if (x.alive && x.key == key && !x.stolen) {
    if (x.N == crystal.N) v = &x;
    else if (!x.cooled) cool(x); // another crystal's: let it go and start this one
  }
  if (!v) {
    for (Voice &x : voices) if (!x.alive) { v = &x; break; }
    if (!v) { // every slot rings: the oldest goes at once
      v = &voices[0];
      for (Voice &x : voices) if (x.born < v->born) v = &x;
    }
    *v = Voice{};
    v->alive = true; v->key = key;
    v->f0 = keyTarget[key];
    v->bend = expr.bendOf(key);
    // its trap: the wheel's crystal (a slide of its own takes it on to its own: slides)
    v->crys = crystal;
    v->own = expr.slideOr(key, NAN) == expr.slideOr(key, NAN);
    couple(v->crys, P.data(), k);
    take(*v, k);
    // Quality: Medium and Low leave out the modes the electrodes hardly hear
    double top = 0;
    for (int m = 0; m < v->M; m++) top = std::max({top, std::fabs(v->wl[m]), std::fabs(v->wr[m])});
    const double floor = pick(0.0, 0.03, 0.1) * top, nyq = 0.45 * fs, f = v->f0 * bendNow * v->bend;
    for (int m = 0; m < v->M; m++)
      v->on[m] = quality == Quality::high || (std::max(std::fabs(v->wl[m]), std::fabs(v->wr[m])) > floor && f * std::sqrt(v->lam[m]) < nyq);
    tune(*v, false);
  }
  else couple(v->crys, P.data(), k); // a restrike: the kick on the crystal it plays
  v->born = ++clock;
  v->held = true;
  if (v->cooled) { v->cooled = false; v->coolK = 1; tune(*v); }
  // the pulse: a kick to each mode's velocity, through the pulse's spectrum at the mode's own
  // frequency in the trap (SLOW times the heard one)
  const double tau = P[p::pulse] * 1e-6, f = v->f0 * bendNow * v->bend;
  for (int m = 0; m < v->M; m++) {
    if (!v->on[m]) continue;
    const double dv = velocity * k.kick[m] * pulseSpectrum(SLOW * f * std::sqrt(v->lam[m]), tau);
    v->ci[m] -= dv / v->wd[m];
  }
  newest = v;
  // the voices ringing at once: past the cap the oldest fades out fast
  int live = 0;
  for (const Voice &x : voices) live += x.alive && !x.stolen;
  if (live > pick(kMaxVoices, 16, 8)) {
    Voice *old = nullptr;
    for (Voice &x : voices) if (x.alive && !x.stolen && &x != v && (!old || x.born < old->born)) old = &x;
    if (old) { old->stolen = true; tune(*old); }
  }
}

// Slide: a note's own radial pull. Back to the wheel's, it takes the wheel's crystal; anywhere
// else, a crystal of its own, solved here from the one it plays (so a zigzag keeps its side) in
// steps of up to STEP, with WORK a block, one note's at a time, the notes taking turns: its motion
// goes onto each new crystal's modes, as the wheel's does.
void IonChainEngine::slides() {
  for (Voice &v : voices) {
    if (!v.alive || v.stolen) continue;
    v.own = expr.slideOr(v.key, NAN) == expr.slideOr(v.key, NAN); // (not NaN: a slide of its own)
    if (!v.own && v.N == crystal.N && v.alpha != crystal.alpha) join(v, crystal);
  }
  double work = WORK;
  while (work > 0) {
    if (pending >= 0) {
      Voice &v = voices[pending];
      if (!v.alive || v.stolen || v.key != pendingKey || v.N != solved.N || slideOf(v) == v.alpha) { pending = -1; continue; }
      const double before = work;
      bool done = solveCrystal(solved, v.N, solved.alpha, &solved, &work);
      if (!done && (spent += before - work) > GIVE_UP) { finishCrystal(solved, v.N, solved.alpha); done = true; }
      if (!done) break; // on from here next block
      join(v, solved);
      pending = -1;
      continue;
    }
    // the next note whose own radial pull isn't yet its crystal's
    for (int i = 0; i < kPool && pending < 0; i++) {
      const int at = (turn + i) % kPool;
      const Voice &v = voices[at];
      if (!v.alive || v.stolen) continue;
      const double a = slideOf(v);
      if (a == v.alpha || (!v.own && v.N == crystal.N)) continue;
      const double r = a / v.alpha, step = std::fabs(std::log(r)) > std::log(STEP) ? (r > 1 ? STEP : 1 / STEP) : r;
      pending = at; pendingKey = v.key; spent = 0;
      work -= EACH;
      solved = v.crys;
      solved.alpha = step == r ? a : v.alpha * step;
      turn = (at + 1) % kPool;
    }
    if (pending < 0) break;
  }
}

void IonChainEngine::cool(Voice &v, double k) {
  v.held = false;
  if (!v.cooled) { v.cooled = true; v.coolK = k; tune(v); }
}

// Lift: the cooling laser: a fast lift turns it up, cooling the ions at once (up to four times as
// strong), a slow one gently (a quarter), letting them ring on.
void IonChainEngine::noteOff(int key, double velocity) {
  const double s = liftScale(velocity);
  for (Voice &v : voices) if (v.alive && v.key == (key & 127) && v.held) {
    if (sustain) v.held = false; else cool(v, 1 / (s * s));
  }
}

void IonChainEngine::setSustain(bool on) {
  sustain = on;
  if (!on) for (Voice &v : voices) if (v.alive && !v.held && !v.cooled) cool(v);
}

void IonChainEngine::allNotesOff() {
  for (Voice &v : voices) v.alive = false;
  newest = nullptr;
}

void IonChainEngine::bend(double value) {
  bendTo = fdlibm::pow(2.0, std::clamp(value, -1.0, 1.0) * kBendSemitones / 12);
}

void IonChainEngine::process(float *L, float *R, int n) {
  for (int i = 0; i < n; i++) L[i] = R[i] = 0;
  if (!hasP) return;
  const double dt = n / fs, was = bendNow;
  bendNow = glideTo(bendNow, bendTo, dt, BEND_T);
  slides();
  for (Voice &v : voices) {
    if (!v.alive) continue;
    const double b = glideTo(v.bend, expr.bendOf(v.key), dt, BEND_T);
    // Press: a held key's laser pushes its ions in step with their motion, making up the share of
    // the resistor's loss that the key is pressed: pressed fully they ring on as long as it is held
    const double u = glideTo(v.push, v.held && !v.cooled && !v.stolen ? press.of(v.key) : 0.0, dt, PRESS_GLIDE);
    if (b != v.bend || bendNow != was || u != v.push) { v.bend = b; v.push = u; tune(v); }
    for (int i = 0; i < n; i++) {
      double l = 0, r = 0;
      for (int m = 0; m < v.M; m++) {
        if (!v.on[m]) continue;
        const double cr = v.cr[m] * v.rr[m] - v.ci[m] * v.ri[m], ci = v.cr[m] * v.ri[m] + v.ci[m] * v.rr[m];
        v.cr[m] = cr; v.ci[m] = ci;
        l += v.lr[m] * cr - v.li[m] * ci;
        r += v.gr[m] * cr - v.gi[m] * ci;
      }
      L[i] = (float)(L[i] + OUT * l); // a Float32Array's +=
      R[i] = (float)(R[i] + OUT * r);
    }
    if ((v.cooled || v.stolen) && energy(v) < DONE) { v.alive = false; if (newest == &v) newest = nullptr; }
  }
  if ((sinceState += n) >= stateEvery) {
    sinceState = 0;
    const Voice *v = newest && newest->alive ? newest : nullptr;
    if (v && v->N == crystal.N) {
      // each ion's motion, as a camera sees it: the RMS of its displacement along and across the
      // axis over the modes (in ℓ, before the kick's scale), whether the cooling light is on, and
      // its trap's radial pull (its own slide's, or the wheel's)
      Message a, b;
      a.type = msg::axial; b.type = msg::radial; a.key = b.key = (int16_t)v->key;
      a.values[0] = (float)(v->f0 * bendNow * v->bend); a.values[1] = v->cooled ? 1.f : 0.f; a.values[2] = (float)v->alpha;
      for (int j = 0; j < v->N; j++) {
        double sz = 0, sx = 0;
        for (int m = 0; m < v->M; m++) {
          const double c2 = 0.5 * (v->cr[m] * v->cr[m] + v->ci[m] * v->ci[m]);
          sz += v->crys.B[2 * j + 1][m] * v->crys.B[2 * j + 1][m] * c2;
          sx += v->crys.B[2 * j][m] * v->crys.B[2 * j][m] * c2;
        }
        a.values[3 + j] = (float)std::sqrt(sz); b.values[j] = (float)std::sqrt(sx);
      }
      a.count = (uint16_t)(3 + v->N); b.count = (uint16_t)v->N;
      post(a); post(b);
    }
  }
}

} // namespace forte::ionchain
