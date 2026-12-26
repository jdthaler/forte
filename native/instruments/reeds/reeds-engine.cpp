// reeds-engine.cpp — the reed piano's engine (reeds-engine.h).

#include "reeds-engine.h"

#include <algorithm>
#include <cmath>
#include <numbers>

namespace forte::reeds {

constexpr double OUT = 3.8;          // volts at the preamp → output units
constexpr double DIRECT = 0.72;      // direct out, trimmed 2.9 dB below the speakers' passband
constexpr double HAMMER_MAX = 0.03;  // s: longest the hammer may stay in flight
constexpr double KILL = 300;         // s⁻¹: voice stealing / panic / a re-strike with new reed parameters
constexpr double GLIDE = 0.02;       // s: the gap, the rest height and the tremolo's depth follow their knobs at this rate
constexpr double XFADE = 0.02;       // s: switching between speakers and direct out crossfades over this
constexpr double XMAX = SLOT_Y.n - 3 - 1e-9; // last table position the cubic interpolation can use
// A mode bent past this fraction of the reeds' rate stays there: it is far above the output's
// band (the decimator removes it) and its recursion stays stable. Only a note's own bend goes so far.
constexpr double TOP = 0.45;

static int jsRound(double x) { return (int)std::floor(x + 0.5); } // Math.round

// ---- a voice: one reed -------------------------------------------------------------------------

void ReedEngine::Voice::start(const ReedEngine &eng, int key_, const VoiceData &d) {
  *this = Voice{};
  inUse = true;
  // Quality: Medium and Low play the reed at the output rate, not twice it (its aliasing stays
  // below what the slot's harmonics leave), leave out the modes above 16 kHz, drop each mode once
  // it has decayed 80 / 60 dB below the strongest, and end a reed 70 / 60 dB below its loudest
  const double fTop = eng.quality == Quality::high ? INFINITY : 16000;
  prune = eng.pick(0.0, 1e-4, 1e-3); deathRel = eng.pick(0.0, 3e-4, 1e-3);
  os = eng.pick(OS, 1, 1);
  hMax = os == OS ? eng.hammerMax : jsRound(HAMMER_MAX * eng.fs);
  key = key_; N = 0; k = 1 / (os == OS ? eng.fs2 : eng.fs); version = d.version;
  for (int j = 0; j < d.n; j++) {
    if (d.freq[j] > fTop && N) continue;
    const int i = N++;
    om0[i] = TAU * d.freq[j]; sig[i] = d.sigma[j]; dw[i] = d.dampW[j];
    w[i] = w0[i] = d.w[j]; pk[i] = d.pk[j];
    for (int g = 0; g < STRIKES; g++) ws[(size_t)i * STRIKES + g] = d.ws[(size_t)j * STRIKES + g];
  }
  Nall = N;
  own = eng.expr.bendOf(key);
  tune(eng.bendNow * own);
  hits = 0;
  hammer = d.hammer;
  liftK = 1;
  press = Press{}; sus = Sustainer{};
  setDamper(eng.damperSigma);
}

void ReedEngine::Voice::tune(double r) {
  double cmp = 0;
  for (int i = 0; i < Nall; i++) {
    const double o = std::min(om0[i] * r, TAU * TOP / k), s = sig[i];
    om[i] = o;
    const double rr = std::exp(-s * k), od = std::sqrt(std::max(o * o - s * s, 1e-6));
    a1[i] = 2 * rr * std::cos(od * k); a2[i] = rr * rr;
    const double b = (k * rr * std::sin(od * k)) / od; // response to a unit force impulse (unit modal mass)
    bw[i] = b * w[i]; cmp += b * w[i] * w[i];
    bp[i] = b * pk[i];
  }
  comp = cmp; // strike-point compliance over one step: Σ b w²
  stopFor(N);
  bend = r;
}

// the same at the slot, for the frame stop: Σ b pk² over the modes played
void ReedEngine::Voice::stopFor(int n) {
  double cpk = 0;
  for (int i = 0; i < n; i++) cpk += bp[i] * pk[i];
  cStop = cpk; stopDen = 1 / (1 + STOP.K * cpk);
}

void ReedEngine::Voice::setDamper(double sd) {
  if (!killing && grip < 1) { // the pedal part way: the poles drawn in by the part of it left
    for (int i = 0; i < Nall; i++) drawIn(a1[i], a2[i], sd * grip * dw[i] / liftK * k, a1d[i], a2d[i]);
    return;
  }
  for (int i = 0; i < Nall; i++) {
    const double s = sig[i] + (killing ? KILL : sd * dw[i] / liftK), o = om[i];
    const double r = std::exp(-s * k), od = std::sqrt(std::max(o * o - s * s, 1e-6));
    a1d[i] = 2 * r * std::cos(od * k); a2d[i] = r * r;
  }
}

void ReedEngine::Voice::updateDamping(const ReedEngine &eng) {
  if (killing) { damped = true; return; }
  const bool off = keyDown || eng.sustain;
  const double g = off || eng.pedal.up() ? 1 : eng.pedal.grip(swing());
  if (g != grip) { grip = g; setDamper(eng.damperSigma); }
  damped = !off && g > 0;
}

// Under the felt, at 70 % of the reed's length.
double ReedEngine::Voice::swing() const {
  double s = 0;
  for (int i = 0; i < N; i++) { const double B = strikeWeight(&ws[(size_t)i * STRIKES], 0.7) * twoPoleAmplitude(q[i], q1[i], a1[i], a2[i]); s += B * B; }
  return std::sqrt(s);
}

// Strike the reed at `at` of its length from now on (NaN: where the data was built for), its
// modes weighted at that point.
void ReedEngine::Voice::aim(double at) {
  if (at == aimed || (at != at && aimed != aimed)) return;
  aimed = at;
  for (int i = 0; i < Nall; i++) w[i] = at == at ? strikeWeight(&ws[(size_t)i * STRIKES], at) : w0[i];
  tune(bend);
}

// Press: a sustainer, a driver coil under the reed's tip fed from the pickup. Tuned on the reed's
// fundamental (its lowest mode the slot hears) as the hammer leaves: a full press holds the tip's
// swing there at HOLD times what the hardest blow (MIDI's 127: HAMMER_VMAX) gives it, however hard
// it was struck (forte/press.h Sustainer).
constexpr double HOLD = 1;
void ReedEngine::Voice::tuneSustainer() {
  double top = 0;
  for (int i = 0; i < N; i++) top = std::max(top, std::fabs(pk[i]));
  int f = -1;
  for (int i = 0; i < N; i++) if (std::fabs(pk[i]) >= 0.1 * top && (f < 0 || om[i] < om[f])) f = i;
  if (f < 0) return;
  const double B = twoPoleAmplitude(q[f], q1[f], a1[f], a2[f]);
  sus.tune(sig[f], pk[f], om[f] / TAU, hardest(std::fabs(pk[f]) * om[f] * B, struckAt, HAMMER_VMAX), HOLD, 1 / k);
}

void ReedEngine::Voice::kill(const ReedEngine &eng) {
  if (killing) return;
  killing = true; setDamper(eng.damperSigma); damped = true;
}

// Launch the hammer from just below the reed's current position at speed v.
void ReedEngine::Voice::strike(double v) {
  struckAt = v;
  if (N != Nall) { N = Nall; stopFor(N); } // every mode takes the blow
  double uu = 0;
  for (int i = 0; i < N; i++) uu += w[i] * q[i];
  eta = uu - 1.5 * v * k; etaPrev = eta - v * k;
  dPrev = -1; dPrev2 = -1; hammerOn = true; hammerSamples = 0; contact = false;
  contactSamples = 0; Fmax = 0;
  kOverM = (k * k) / hammer.mass;
  halfAlpha = hammer.alpha / (2 * k); // centred difference for d(δ^p)/dt
  yMin = 0; yMax = 0;
}

// Felt force F = K δ^p + K α d(δ^p)/dt, solved implicitly with the reed's and the hammer's
// response in the same step; the elastic part is the discrete gradient of V = K δ^(p+1)/(p+1),
// so the strike conserves energy exactly (Chatziioannou & van Walstijn 2015).
double ReedEngine::Voice::contactForce(double dFree) {
  const double C = comp + kOverM, d0 = dPrev2;
  fd0 = d0; fV0 = d0 > 0 ? (hammer.K * std::pow(d0, hammer.p + 1)) / (hammer.p + 1) : 0; fP0 = d0 > 0 ? std::pow(d0, hammer.p) : 0;
  dPrev2 = dPrev;
  if (dFree <= 0 && d0 <= 0) { dPrev = dFree; return 0; }
  // g(D) = D + C F(D) − dFree is increasing; the root lies in [dFree − C F(dFree), dFree]
  double hi = dFree, lo = dFree - C * felt(dFree) - 1e-15, D = 0.5 * (lo + hi);
  for (int it = 0; it < 60; it++) {
    const double F = felt(D), g = D + C * F - dFree;
    if (g > 0) hi = D; else lo = D;
    if (hi - lo <= 1e-13 * (std::fabs(dFree) + 1e-9)) break;
    const double e = 1e-9 * (std::fabs(D) + 1e-9), dg = 1 + (C * (felt(D + e) - F)) / e;
    double Dn = D - g / dg;
    if (!(Dn > lo && Dn < hi)) Dn = 0.5 * (lo + hi);
    D = Dn;
  }
  dPrev = D;
  return felt(D);
}

// the felt's force for a compression D at the next step (previous-but-one step in fd0, fV0, fP0)
double ReedEngine::Voice::felt(double D) const {
  const double K = hammer.K, p = hammer.p, Dp = D > 0 ? std::pow(D, p) : 0, dd = D - fd0;
  const double el = std::fabs(dd) > 1e-15 ? ((D > 0 ? (K * Dp * D) / (p + 1) : 0) - fV0) / dd : K * Dp;
  const double f = el + K * halfAlpha * (Dp - fP0);
  return f > 0 ? f : 0;
}

// Adds this reed's capacitance change δC(t) = C(y₀ + y) − C(y₀) (farads) to buf. While a knob
// glides, the slot (table, y₀ and the rest values) moves linearly across the block from the
// engine's current state to its next (…N) one.
void ReedEngine::Voice::render(double *buf, int n, const ReedEngine &eng) {
  double *Q = q.data(), *Q1 = q1.data();
  const double *PK = pk.data(), *BP = bp.data();
  const double *A1 = damped ? a1d.data() : a1.data(), *A2 = damped ? a2d.data() : a2.data();
  const bool drive = !damped && press.on() && sus.ready(); // Press: the sustainer pushes the tip
  if (!drive) sus.rest();
  const double rate = 1 / k;
  const double *c = eng.capA, *cB = eng.capB, ty0 = SLOT_Y.min, idy = 1 / SLOT_Y.step, xmax = XMAX;
  const bool bl = eng.blend, two = eng.twoTables;
  const double inv = 1.0 / n, kF = eng.kF, yS = STOP.y, kS = STOP.K, sDen = stopDen, cS = cStop;
  const double y0a = eng.y0, cRa = eng.cRest, dRa = eng.dRest, dy0 = eng.y0N - y0a, dcR = eng.cRestN - cRa, ddR = eng.dRestN - dRa;
  double y0 = y0a, cRest = cRa, dRest = dRa, t = 0;
  double pkMax = 0, ymn = yMin, ymx = yMax;
  for (int s = 0; s < n; s++) {
    double y = 0;
    if (!hammerOn) {
      for (int i = 0; i < N; i++) {
        const double q0 = Q[i], qn = A1[i] * q0 - A2[i] * Q1[i];
        Q1[i] = q0; Q[i] = qn; y += PK[i] * qn;
      }
      if (drive) {
        const double F = sus.force(y, press.p, rate);
        for (int i = 0; i < N; i++) Q[i] += BP[i] * F;
      }
    } else {
      const double *W = w.data(), *BW = bw.data();
      double uf = 0;
      for (int i = 0; i < N; i++) {
        const double q0 = Q[i], qn = A1[i] * q0 - A2[i] * Q1[i];
        Q1[i] = q0; Q[i] = qn; uf += W[i] * qn;
      }
      const double etaF = 2 * eta - etaPrev;
      const double F = contactForce(etaF - uf);
      etaPrev = eta; eta = etaF - kOverM * F;
      if (F > 0) {
        for (int i = 0; i < N; i++) Q[i] += BW[i] * F;
        contact = true; contactSamples++;
        if (F > Fmax) Fmax = F;
      }
      for (int i = 0; i < N; i++) y += PK[i] * Q[i];
      if (++hammerSamples > hMax || (contact && F == 0 && dPrev < -2e-4)) { hammerOn = false; tuneSustainer(); }
    }
    if (bl) { t = (s + 1) * inv; y0 = y0a + t * dy0; cRest = cRa + t * dcR; dRest = dRa + t * ddR; }
    // the frame: a stiff elastic stop at |y₀ + y| = H − h/2, solved implicitly
    const double ya = y0 + y;
    if (ya > yS || ya < -yS) {
      const double Fs = kS * ((ya > 0 ? yS : -yS) - ya) * sDen;
      for (int i = 0; i < N; i++) Q[i] += BP[i] * Fs;
      y += cS * Fs; hits++;
    }
    if (y < ymn) ymn = y; else if (y > ymx) ymx = y;
    // the slot: C(y₀ + y) and dC/dy by Catmull–Rom on the Laplace table
    double x = (y0 + y - ty0) * idy;
    if (x < 1) x = 1; else if (x > xmax) x = xmax;
    const int j = (int)x;
    const double f = x - j;
    double p0 = c[j - 1], p1 = c[j], p2 = c[j + 1], p3 = c[j + 2];
    double b1 = 0.5 * (p2 - p0), b2 = p0 - 2.5 * p1 + 2 * p2 - 0.5 * p3, b3 = 0.5 * (p3 - p0) + 1.5 * (p1 - p2);
    double C = ((b3 * f + b2) * f + b1) * f + p1, dCdx = (3 * b3 * f + 2 * b2) * f + b1;
    if (two) { // the gap is gliding: blend toward the next block's table
      p0 = cB[j - 1]; p1 = cB[j]; p2 = cB[j + 1]; p3 = cB[j + 2];
      b1 = 0.5 * (p2 - p0); b2 = p0 - 2.5 * p1 + 2 * p2 - 0.5 * p3; b3 = 0.5 * (p3 - p0) + 1.5 * (p1 - p2);
      C += t * (((b3 * f + b2) * f + b1) * f + p1 - C); dCdx += t * ((3 * b3 * f + 2 * b2) * f + b1 - dCdx);
    }
    buf[s] += C - cRest;
    // the field pulls the reed toward higher C: F = ½V² dC/dy (static part balanced at rest)
    const double Fe = kF * (dCdx * idy - dRest);
    for (int i = 0; i < N; i++) Q[i] += BP[i] * Fe;
    const double a = y < 0 ? -y : y;
    if (a > pkMax) pkMax = a;
  }
  yMin = ymn; yMax = ymx; peak = pkMax;
  if (!(pkMax < 0.05)) { dead = true; return; } // 5 cm: numerically blown up
  if (pkMax > loudest) loudest = pkMax;
  if (!hammerOn) {
    quiet = pkMax < std::max(damped && grip >= 1 ? 3e-8 : 3e-9, deathRel * loudest) ? quiet + 1 : 0;
    if (quiet > 40) dead = true;
    if (prune > 0) pruneModes();
  }
}

// Medium and Low: a mode whose part of the reed's swing at the slot (its weight there × amplitude) has
// decayed `prune` below the strongest's is no longer played. It moves past N, kept (and still
// tuned and damped) for the key's next strike.
void ReedEngine::Voice::pruneModes() {
  std::array<double, MAX_MODES> e{};
  double top = 0;
  for (int i = 0; i < N; i++) {
    // a two-pole recursion's amplitude from its last two samples
    const double c = a1[i] / (2 * std::sqrt(a2[i])), s2 = std::max(1 - c * c, 1e-12);
    e[i] = pk[i] * pk[i] * std::max(q[i] * q[i] + q1[i] * q1[i] - 2 * c * q[i] * q1[i], 0.0) / s2;
    top = std::max(top, e[i]);
  }
  const int n0 = N;
  for (int i = N - 1; i >= 0; i--) {
    if (e[i] >= top * prune * prune) continue;
    const int j = --N;
    if (i == j) continue;
    for (auto *a : {&q, &q1, &a1, &a2, &a1d, &a2d, &w, &w0, &bw, &pk, &bp, &om, &sig, &dw, &om0}) std::swap((*a)[i], (*a)[j]);
    std::swap_ranges(&ws[(size_t)i * STRIKES], &ws[(size_t)i * STRIKES] + STRIKES, &ws[(size_t)j * STRIKES]); // its weights along the strike line with it (aim)
    std::swap(e[i], e[j]);
  }
  if (N != n0) stopFor(N);
}

// ---- the engine --------------------------------------------------------------------------------

ReedEngine::ReedEngine(double fs)
    : Engine(fs), fs2(OS * fs), hammerMax(jsRound(HAMMER_MAX * (OS * fs))), capA(capTables[0].data()), capB(capTables[1].data()),
      dc(12, fs), mixStep(1 / (XFADE * fs)),
      data([this](int key, uint64_t v) -> std::unique_ptr<VoiceData> {
        if (key < KEY_MIN || key > KEY_MAX) return nullptr;
        // the knobs of that version (a snapshot the audio thread may be rewriting: check)
        for (Snapshot &s : snapshots) {
          if (s.version.load(std::memory_order_acquire) != v) continue;
          const double solder = s.solder.load(std::memory_order_relaxed), strike = s.strike.load(std::memory_order_relaxed),
                       hardness = s.hardness.load(std::memory_order_relaxed);
          Tuning tuning; // the keyboard's: its ratios are all keyModel and reedVersion read
          for (int i = 0; i < 12; i++) tuning.r[i] = s.ratio[i].load(std::memory_order_relaxed);
          std::atomic_thread_fence(std::memory_order_acquire);
          if (s.version.load(std::memory_order_relaxed) != v) return nullptr;
          KeyModel m = keyModel(key, solder, strike, hardness, fs2, tuning);
          if (!m.reed.ok) return nullptr;
          return std::make_unique<VoiceData>(m.voice);
        }
        return nullptr;
      }) {
  // decimator: Blackman-windowed sinc, cutoff at the output Nyquist
  double sum = 0;
  for (int i = 0; i < T; i++) {
    const double m = i - (T - 1) / 2.0, x = TAU * 0.23 * m;
    fir[i] = (m == 0 ? 1 : std::sin(x) / x) * (0.42 - 0.5 * std::cos((TAU * i) / (T - 1)) + 0.08 * std::cos((2 * TAU * i) / (T - 1)));
    sum += fir[i];
  }
  for (int i = 0; i < T; i++) fir[i] /= sum;
}

void ReedEngine::restAt(const double *c, double y, double &C, double &D) const {
  const double x = std::min(std::max((y - SLOT_Y.min) / SLOT_Y.step, 1.0), XMAX);
  const int j = (int)x;
  const double f = x - j;
  const double p0 = c[j - 1], p1 = c[j], p2 = c[j + 1], p3 = c[j + 2];
  const double b1 = 0.5 * (p2 - p0), b2 = p0 - 2.5 * p1 + 2 * p2 - 0.5 * p3, b3 = 0.5 * (p3 - p0) + 1.5 * (p1 - p2);
  C = ((b3 * f + b2) * f + b1) * f + p1;
  D = ((3 * b3 * f + 2 * b2) * f + b1) / SLOT_Y.step;
}

void ReedEngine::setParams(const double *np) {
  const bool first = !hasParams;
  for (int i = 0; i < p::count; i++) P[i] = np[i];
  hasParams = true;
  const double k = 1 / fs2;
  // the slot glides to the new gap and rest height in process()
  gapT = P[p::gap]; y0T = P[p::offset] * 1e-3;
  if (first) {
    gap = P[p::gap]; y0 = y0T; fillCap(capA, P[p::gap]);
    restAt(capA, y0, cRest, dRest);
    mix = (int)P[p::output] == output_::speaker ? 1 : 0;
    tremAt = P[p::tremDepth];
  }
  kF = 0.5 * P[p::bias] * P[p::bias];
  // comb node: exact update for δC linear within a step
  const Node node = pickupNode(P[p::rbias], P[p::bias]);
  const double A = std::exp(-k / node.tau);
  nodeA = A; nodeB = -node.gain * (node.tau / k) * (1 - A);
  // the volume ahead of the power amplifier, which clips softly at AMP_CLIP on both sides
  drive = 0.45 * std::pow(16.0, P[p::drive]);
  tremInc = P[p::tremRate] / fs2;
  // photocell: fast to light up, slow to go dark (CdS)
  tremGlide = 1 - std::exp(-k / GLIDE);
  ldrOn = 1 - std::exp(-k / 0.004); ldrOff = 1 - std::exp(-k / 0.035);
  // speaker: two 4"×8" ovals on the open-backed lid
  spk[0].set(Biquad::hp, 130, 0.9, fs);          // cone resonance (suspension + moving mass)
  spk[1].set(Biquad::peak, 2600, 2.2, fs, 6);     // cone break-up
  spk[2].set(Biquad::lp, 6000, 0.8, fs);          // voice-coil inductance, cone mass
  spk[3].set(Biquad::peak, 900, 1.0, fs, -2.5);   // dip between the lid's baffle step and break-up
  hpA = std::exp((-TAU * 280) / fs);              // open back: front–rear cancellation below ~c/2d
  // a new version of every key's reed: built off the audio thread, nearest the last key first
  const Tuning tuning = tuningOf(P.data()); // the keyboard's: every reed is cut to its key's pitch
  const uint64_t v = reedVersion(P[p::solder], P[p::strike], P[p::hardness], fs2, tuning);
  if (first || v != version) {
    if (v != version) {
      version = v;
      snapAt = (snapAt + 1) % (int)snapshots.size();
      Snapshot &s = snapshots[snapAt];
      s.version.store(0, std::memory_order_relaxed);
      std::atomic_thread_fence(std::memory_order_release);
      s.solder.store(P[p::solder], std::memory_order_relaxed);
      s.strike.store(P[p::strike], std::memory_order_relaxed);
      s.hardness.store(P[p::hardness], std::memory_order_relaxed);
      for (int i = 0; i < 12; i++) s.ratio[i].store(tuning.r[i], std::memory_order_relaxed);
      s.version.store(version, std::memory_order_release);
    }
#if FORTE_THREADS
    data.prepare(version, KEY_MIN, KEY_MAX, focus);
#endif
  }
}

bool ReedEngine::offer(const double *packed, int n) {
#if FORTE_THREADS
  (void)packed; (void)n;
  return false;
#else
  auto d = std::make_unique<VoiceData>();
  if (!unpackVoiceData(packed, n, *d) || d->key < 0 || d->key > 127) return false;
  offered = std::move(d);
  return true;
#endif
}

void ReedEngine::setPedal(double x) {
  pedal.x = x;
  const bool falls = sustain && !pedal.down();
  sustain = pedal.down();
  for (int i = 0; i < nVoices; i++) {
    Voice &v = *voices[i];
    if (falls && v.liftK != 1) { v.liftK = 1; v.setDamper(damperSigma); } // the pedal's dampers fall as they always did
    v.updateDamping(*this);
  }
}

void ReedEngine::noteOn(int key, double velocity) {
  if (!hasParams || key < 0 || key > 127) return;
  focus = key;
#if !FORTE_THREADS
  // the reed the page sent with this note, whatever its version
  if (offered && offered->key == key) {
    const std::unique_ptr<VoiceData> d = std::move(offered);
    strikeKey(key, velocity, *d);
    return;
  }
#endif
  if (key < KEY_MIN || key > KEY_MAX) return;
  if (const Data::Ref r = data.get(key, version)) { strikeKey(key, velocity, *r.data); return; }
  // the reed is being built (a few ms): the note waits for it
  for (int i = 0; i < nPending; i++) if (pending[i].key == key) { pending[i] = {key, velocity, false}; return; }
  if (nPending < (int)pending.size()) pending[nPending++] = {key, velocity, false};
}

void ReedEngine::retryPending() {
  int j = 0;
  for (int i = 0; i < nPending; i++) {
    const Pending pd = pending[i];
    const Data::Ref r = data.get(pd.key, version);
    if (!r) { pending[j++] = pd; continue; }
    strikeKey(pd.key, pd.velocity, *r.data);
    if (pd.off) noteOff(pd.key, -1);
  }
  nPending = j;
}

// A free voice; with every one busy, the quietest that is already fading out.
ReedEngine::Voice *ReedEngine::allocate() {
  for (int i = 0; i < POOL; i++) {
    Voice &u = pool[(nextSlot + i) % POOL];
    if (!u.inUse) { nextSlot = (nextSlot + i + 1) % POOL; return &u; }
  }
  int best = -1;
  for (int i = 0; i < nVoices; i++) if (voices[i]->killing && (best < 0 || voices[i]->peak < voices[best]->peak)) best = i;
  if (best < 0) return nullptr;
  Voice *v = voices[best];
  if (byKey[v->key] == v) byKey[v->key] = nullptr;
  for (int i = best; i + 1 < nVoices; i++) voices[i] = voices[i + 1];
  nVoices--;
  return v;
}

void ReedEngine::strikeKey(int key, double velocity, const VoiceData &d) {
  Voice *v = byKey[key];
  if (!v || v->dead || v->killing || v->version != d.version) {
    if (v && !v->dead) v->kill(*this); // struck again with new reed parameters: the old reed fades out quickly
    Voice *slot = allocate();
    if (!slot) return;
    slot->start(*this, key, d);
    v = slot;
    voices[nVoices++] = v;
    byKey[key] = v;
  }
  if (v->own != expr.bendOf(key)) { v->own = expr.bendOf(key); v->tune(bendNow * v->own); v->setDamper(damperSigma); } // struck again: at the key's own bend
  v->aim(expr.slideOr(key, NAN)); // its own slide: where the hammer strikes
  v->keyDown = true; v->updateDamping(*this);
  v->strike(hammerSpeed(velocity));
  if (nVoices > pick(maxVoices, 20, 10)) { // Quality: Medium and Low let fewer reeds sound at once
    Voice *victim = nullptr;
    double score = INFINITY;
    for (int i = 0; i < nVoices; i++) { Voice *u = voices[i]; if (u != v && !u->killing && u->peak < score) { score = u->peak; victim = u; } }
    if (victim) victim->kill(*this);
  }
}

void ReedEngine::noteOff(int key, double velocity) {
  if (key < 0 || key > 127) return;
  for (int i = 0; i < nPending; i++) if (pending[i].key == key) pending[i].off = true;
  // how fast the damper falls: a slow lift leaves a longer tail, a fast one a shorter (forte/lift.h)
  if (Voice *v = byKey[key]) {
    v->keyDown = false;
    if (const double s = liftScale(velocity); s != v->liftK) { v->liftK = s; v->setDamper(damperSigma); }
    v->updateDamping(*this);
  }
}

void ReedEngine::allNotesOff() {
  nPending = 0;
  presses.clear();
  for (int i = 0; i < nVoices; i++) voices[i]->kill(*this);
}

void ReedEngine::bend(double value) {
  bendTo = std::pow(2.0, std::clamp(value, -1.0, 1.0) * kBendSemitones / 12);
}

void ReedEngine::noteBend(double ratio, int key) { expr.setBend(ratio, key); }

void ReedEngine::process(float *L, float *R, int n) {
  if (nPending) retryPending();
  for (int at = 0; at < n; at += BLOCK) processBlock(L + at, R + at, std::min(BLOCK, n - at));
  data.audioCycle();
}

void ReedEngine::processBlock(float *L, float *R, int n) {
  const int n2 = n * OS;
  std::fill(mono.begin(), mono.begin() + n2, 0.0);
  // glide the slot toward the knobs: this block runs from the current state to the next
  const bool gl = gap != gapT, yl = y0 != y0T;
  blend = gl || yl; twoTables = gl;
  if (blend) {
    const double a = 1 - std::exp(-n / (GLIDE * fs));
    double gN = gap + a * (gapT - gap), yN = y0 + a * (y0T - y0);
    if (std::fabs(gapT - gN) < 1e-6 * gapT) gN = gapT;
    if (std::fabs(y0T - yN) < 1e-9) yN = y0T;
    if (gl) fillCap(capB, gN);
    restAt(gl ? capB : capA, yN, cRestN, dRestN);
    gapN = gN; y0N = yN;
  } else { y0N = y0; cRestN = cRest; dRestN = dRest; }
  // pitch bend, the wheel's and each note's own, glides as the slot does; the reeds whose bend
  // moved are retuned each block
  if (bendNow != bendTo) {
    bendNow += (1 - std::exp(-n / (GLIDE * fs))) * (bendTo - bendNow);
    if (std::fabs(bendNow - bendTo) < 1e-9) bendNow = bendTo;
  }
  for (int i = 0; i < nVoices; i++) {
    Voice &v = *voices[i];
    v.own = glideTo(v.own, expr.bendOf(v.key), n / fs, GLIDE);
    if (v.bend != bendNow * v.own) { v.tune(bendNow * v.own); v.setDamper(damperSigma); }
    if (pedal.part()) v.updateDamping(*this); // the felt part way off: what it still reaches
    v.press.follow(v.keyDown ? presses.of(v.key) : 0, n, fs); // Press: the sustainer (render)
  }
  if (hasParams) {
    bool low = false; // Medium's and Low's reeds, at the output rate: summed apart, then each sample held twice
    for (int i = 0; i < nVoices; i++) {
      if (voices[i]->os == OS) voices[i]->render(mono.data(), n2, *this);
      else {
        if (!low) { std::fill(mono1.begin(), mono1.begin() + n, 0.0); low = true; }
        voices[i]->render(mono1.data(), n, *this);
      }
    }
    if (low) for (int s = 0; s < n; s++) { mono[2 * s] += mono1[s]; mono[2 * s + 1] += mono1[s]; }
  }
  if (hasExtra) { for (int s = 0; s < n2; s++) mono[s] += extra[s]; hasExtra = false; }
  if (blend) {
    if (gl) std::swap(capA, capB);
    gap = gapN; y0 = y0N; cRest = cRestN; dRest = dRestN;
    blend = twoTables = false;
  }
  int j = 0;
  for (int i = 0; i < nVoices; i++) {
    Voice *v = voices[i];
    if (v->dead) { if (byKey[v->key] == v) byKey[v->key] = nullptr; v->inUse = false; } else voices[j++] = v;
  }
  nVoices = j;
  if (!hasParams) { std::fill(L, L + n, 0.0f); std::fill(R, R + n, 0.0f); return; }

  const int Th = (T - 1) >> 1;
  const double A = nodeA, B = nodeB, D = drive / AMP_CLIP, iD = 1 / D, depth = P[p::tremDepth], inc = tremInc, glide = tremGlide;
  const double mixT = (int)P[p::output] == output_::speaker ? 1 : 0, mStep = mixStep;
  double uu = u, xp = xPrev, lr = ldr, dp = tremAt, ph = tremPhase, mx = mix;
  int h = hi;
  for (int s = 0; s < n2; s++) {
    // comb node voltage (AC part), v′ = −v/τ − (V_b/C0) δC′
    const double x = mono[s];
    uu = A * uu + B * (x - xp); xp = x;
    // tremolo: the oscillator lights an LED on its positive half-cycles; as the photocell beside it
    // lights up it shunts the preamp's feedback to ground, so the preamp's gain goes up. Turning the
    // control up (dp, gliding) also takes the gain down that the dark photocell leaves: the
    // throb's floor falls as its crest rises, and the mean level stays
    ph += inc; if (ph >= 1) ph -= 1;
    const double led = depth != 0 ? depth * std::max(0.0, std::sin(TAU * ph)) : 0; // (no sine to work out with the tremolo off)
    lr += (led > lr ? ldrOn : ldrOff) * (led - lr);
    dp += glide * (depth - dp);
    double v = PREAMP_GAIN * uu * (1 + 3 * lr) / (1 + 1.5 * dp);
    // the power amplifier, between rails of ±22.5 V, runs out of swing alike on both sides
    v = iD * std::tanh(D * v);
    h = (h + 1) & 63; hist[h] = hist[h + 64] = v;
    if (s & 1) {
      const int b = h + 64, e = b - T + 1;
      double a = fir[Th] * hist[b - Th];
      for (int t = 0; t < Th; t++) a += fir[t] * (hist[b - t] + hist[e + t]);
      const double o = dc.run(a);
      // the speakers always run, so switching outputs is a crossfade, not a jump
      const double yh = hpA * (hpY1 + o - hpX1); hpX1 = o; hpY1 = yh;
      const double sp = spk[3].run(spk[2].run(spk[1].run(spk[0].run(yh))));
      L[s >> 1] = (float)(OUT * (DIRECT * o + mx * (sp - DIRECT * o)));
      if (mx != mixT) mx = mixT > mx ? std::min(mixT, mx + mStep) : std::max(mixT, mx - mStep);
    }
  }
  u = settled(uu); xPrev = xp; ldr = settled(lr); tremAt = settled(dp); tremPhase = ph; hi = h; mix = mx;
  dc.settle(); settle(hpX1, hpY1);
  for (Biquad &b : spk) b.settle();
  for (int i = 0; i < n; i++) R[i] = L[i];
}

} // namespace forte::reeds
