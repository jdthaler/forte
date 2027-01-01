// tonewheel-engine.cpp — the tonewheel organ's engine (tonewheel-engine.h).

#include "tonewheel-engine.h"

#include <algorithm>
#include <cmath>

#include "forte/fdlibm.h"

namespace forte::tonewheel {

namespace fd = forte::fdlibm;

namespace {

constexpr double PI = 3.141592653589793;
constexpr double TAU = 2 * PI;
constexpr double C_SOUND = 343;
constexpr double HARM[9] = {0.5, 1.5, 1, 2, 3, 4, 5, 6, 8}; // drawbar footages as harmonics of 8'
constexpr double SUPPLY_TAU = 0.03; // s: the synchronous motor following its supply's frequency
constexpr double SMOOTH_T = 0.015; // s: live gains, drive and crossover glide (no zipper noise)
// The vibrato channel's make-up gain: the line's taps carry 0.72 of its input, and this brings V and C
// to about 1 dB below and above the organ with the vibrato off.
constexpr double VIB_GAIN = 1.2;

// The key's speed, m/s, from its velocity: 0.2 to 1.4 m/s, the presses Moro, McPherson and Sandler
// (2017) recorded on a C-3. At KEY_SPEED the nine contacts close over the spread; a key let go with no
// lift comes up at LIFT_SPEED, about as fast as a middling press goes down.
constexpr double KEY_SPEED = 0.5, LIFT_SPEED = 0.9;
double keySpeedOf(double velocity) { return 0.2 * fd::pow(7.0, velocity); }
// Fast percussion starts this much louder than slow, so that the two sound as strong (the service
// manual: its bias is reduced, "which increases output signal about 50%").
constexpr double PERC_FAST = 1.5;

// The swell pedal (the AO-28's expression control): a vane moves between a plate fed by the first
// stage and a plate fed through an RC divider, which passes the bass at SWELL_FLOOR and rolls off
// above SWELL_CORNER. The vane picks up a mix of the two in proportion to its coupling: the
// treble follows the pedal over 40 dB, the bass stays louder as the pedal closes (+15 dB shut,
// none open), the loudness compensation organists describe. Both numbers are estimates.
constexpr double SWELL_FLOOR = 0.056, SWELL_CORNER = 250;

// Tube drive: a triode biased off-centre, y = n·(tanh(k·x + B0) − tanh B0). The bias B0 sits
// outside the gain k = 15·drive², so the curve stays asymmetric (even harmonics) without turning
// into a rectifier. n is set so a full chord (DRIVE_REF) comes out at its own level.
constexpr double DRIVE_B0 = 0.25, DRIVE_REF = 0.25;
const double DRIVE_TB0 = fd::tanh(DRIVE_B0);
double driveNorm(double k) { return k > 1e-6 ? DRIVE_REF / (fd::tanh(k * DRIVE_REF + DRIVE_B0) - DRIVE_TB0) : 0; }
bool near(double a, double b) { return std::fabs(a - b) <= 1e-7 * (1 + std::fabs(b)); }

// Math.round: the nearest integer, halves up
double jsRound(double x) { const double r = std::floor(x); return x - r >= 0.5 ? r + 1 : r; }

// Ring buffer read with cubic Hermite interpolation at a fractional delay.
double readFrac(const double *buf, int mask, int w, double delay) {
  const double pos = w - delay;
  const double fi = std::floor(pos), f = pos - fi;
  const int i = (int)fi;
  const double x0 = buf[(i - 1) & mask], x1 = buf[i & mask], x2 = buf[(i + 1) & mask], x3 = buf[(i + 2) & mask];
  const double c1 = 0.5 * (x2 - x0), c2 = x0 - 2.5 * x1 + 2 * x2 - 0.5 * x3, c3 = 0.5 * (x3 - x0) + 1.5 * (x1 - x2);
  return ((c3 * f + c2) * f + c1) * f + x1;
}

} // namespace

void Biquad::set(bool lowpass, double f, double Q, double fs) {
  const double w = (TAU * f) / fs, c = fd::cos(w), al = fd::sin(w) / (2 * Q), a0 = 1 + al;
  if (lowpass) { b0 = (1 - c) / 2 / a0; b1 = (1 - c) / a0; b2 = b0; }
  else { b0 = (1 + c) / 2 / a0; b1 = -(1 + c) / a0; b2 = b0; }
  a1 = (-2 * c) / a0; a2 = (1 - al) / a0;
}

Params paramsOf(const double *P) {
  Params q;
  q.tuning = (int)P[p::tuning];
  q.levels = (int)P[p::levels];
  q.mains = P[p::mains]; q.relief = P[p::relief]; q.drift = P[p::drift] / 100; q.crosstalk = P[p::crosstalk]; q.leakage = P[p::leakage];
  q.keyboard = tuningOf(P);
  for (int d = 0; d < 9; d++) q.drawbars[d] = (int)P[p::drawbar1 + d];
  q.motor = P[p::motor] > 0;
  q.inertia = P[p::inertia]; q.spinUp = P[p::spinUp]; q.loading = P[p::loading];
  q.spread = P[p::spread]; q.bounce = P[p::bounce]; q.contactTime = P[p::contactTime]; q.travel = P[p::travel];
  q.percOn = P[p::percOn] > 0; q.percSoft = P[p::percSoft] > 0; q.percFast = P[p::percFast] > 0; q.percThird = P[p::percThird] > 0;
  q.percFastTau = P[p::percFastTau]; q.percSlowTau = P[p::percSlowTau]; q.percLevel = P[p::percLevel];
  q.vib = (int)P[p::vib];
  q.sections = P[p::sections]; q.sectionDelay = P[p::sectionDelay]; q.scanRate = P[p::scanRate];
  q.expression = P[p::expression]; q.drive = P[p::drive];
  // the horn's speeds and the rotors' inertia; the drum keeps its speeds' share of the horn's, and each
  // time constant its share of the inertia (a real Leslie's, the defaults in tonewheel-engine.h)
  const Params real;
  q.hornSlow = P[p::rotorSlow]; q.drumSlow = q.hornSlow * (real.drumSlow / real.hornSlow);
  q.hornFast = P[p::rotorFast]; q.drumFast = q.hornFast * (real.drumFast / real.hornFast);
  const double J = P[p::rotorInertia];
  q.hornAccel = J * real.hornAccel; q.hornDecel = J * real.hornDecel; q.drumAccel = J * real.drumAccel; q.drumDecel = J * real.drumDecel;
  q.hornRadius = P[p::hornRadius]; q.micDist = P[p::micDist]; q.micSpread = P[p::micSpread];
  q.balance = P[p::balance]; q.crossover = P[p::crossover]; q.reflections = P[p::reflections];
  // the Leslie switch: bypassed, or on at a speed (bypassing it leaves the speed the rotors spin
  // to as it was: the setParams below keeps it)
  const int les = (int)P[p::leslie];
  q.leslieOn = les != leslie_::bypass;
  q.leslie = les == leslie_::fast ? Params::fast : les == leslie_::stop ? Params::stop : Params::slow;
  return q;
}

OrganEngine::OrganEngine(double fs) : Engine(fs), dt(1 / fs), tone(fs), swK(1 - fd::exp(-TAU * SWELL_CORNER / fs)), loK(1 - fd::exp(-TAU * DRUM_LOW / fs)), aSm(1 - fd::exp(-dt / SMOOTH_T)) {
  hornHz = p.hornSlow; drumHz = p.drumSlow;
  for (int w = 1; w < NW; w++) { const double ph = TAU * rand(); cr[w] = fd::cos(ph); ci[w] = fd::sin(ph); }
  for (int k = 0; k < NUM_KEYS; k++) { keys[k].key = KEY_MIN + k; keys[k].idx = k; }
  updateDerived();
  snapLive();
}

void OrganEngine::configure() {
  updateRotations();
  for (int i = 0; i < nArr; i++) initKeyOsc(*keyArr[i]);
}

void OrganEngine::setParams(const double *P) {
  Params next = paramsOf(P);
  if (!next.leslieOn) next.leslie = p.leslie;
  apply(next);
}

void OrganEngine::apply(const Params &next) {
  const double prevSections = p.sections;
  p = next;
  if (p.sections != prevSections) { std::fill(I, I + 64, 0.0); std::fill(V, V + 65, 0.0); }
  updateDerived();
  for (int i = 0; i < nArr; i++) { Key &k = *keyArr[i]; if (k.down) { k.reach = reachOf(k.key); contacts(k); } } // the held keys follow the travel knob
  // the generator: built on the first call, rebuilt when a parameter it depends on changes
  const double of[7] = {(double)p.tuning, (double)p.levels, p.mains, p.relief, p.drift, p.crosstalk, p.leakage};
  if (!haveGen || !std::equal(of, of + 7, genOf) || !(p.keyboard == genKeyboard)) {
    std::copy(of, of + 7, genOf);
    genKeyboard = p.keyboard;
    GenParams q;
    q.tuning = p.tuning; q.levels = p.levels; q.mains = p.mains; q.relief = p.relief; q.drift = p.drift;
    q.crosstalk = p.crosstalk; q.leakage = p.leakage; q.keyboard = p.keyboard;
    buildGenerator(gen, q, fs);
    haveGen = true;
    configure();
  }
  // glide while anything is audible; jump when only the leakage hiss is left
  if (nArr || peak > 1e-3) gliding = true; else snapLive();
}

// Targets of the parameters that glide while the organ plays.
void OrganEngine::liveTargets() {
  // the vane's share of the open plate (expGain, the treble's level) and of the shut one
  tPre = 0.11 * expGain;
  tPreLo = 0.11 * (1 - expGain) * SWELL_FLOOR;
  tDrive = p.drive;
  tLam = p.loading;
  tMaster = p.master;
  tHornG = std::min(1.0, 1 + p.balance);
  tDrumG = std::min(1.0, 1 - p.balance);
  tRefl = p.reflections;
  tXo = p.crossover;
}

void OrganEngine::snapLive() {
  liveTargets();
  sPre = sPre1 = tPre; sPreLo = sPreLo1 = tPreLo; sDrive = tDrive; sLam = tLam; sMaster = tMaster;
  sHornG = tHornG; sDrumG = tDrumG; sRefl = tRefl; sXo = tXo;
  driveK = 15 * sDrive * sDrive; driveN = driveNorm(driveK);
  setCrossover(sXo);
  gliding = false;
}

void OrganEngine::setCrossover(double f) {
  const double q = 0.7071;
  lp1.set(true, f, q, fs); lp2.set(true, f, q, fs);
  hp1.set(false, f, q, fs); hp2.set(false, f, q, fs);
}

void OrganEngine::updateDerived() {
  alphaC = p.contactTime <= 0 ? 1 : 1 - fd::exp(-dt / (p.contactTime * 1e-6));
  const double tau = p.percFast ? p.percFastTau : p.percSlowTau;
  percDecay = fd::exp(-dt / tau);
  for (int d = 0; d < 9; d++) { const int n = p.drawbars[d]; dbg[d] = n <= 0 ? 0 : fd::pow(10, (-3.0 * (8 - n)) / 20); }
  if (p.percOn) {
    dbg[8] = 0; // the 1' contacts are borrowed to key the percussion
    if (!p.percSoft) for (int d = 0; d < 9; d++) dbg[d] *= 0.708;
  }
  percGain = p.percOn ? p.percLevel * (p.percSoft ? 0.5 : 1) * (p.percFast ? PERC_FAST : 1) : 0;
  const double os = 2, h = dt / os;
  lcTau = std::max(p.sectionDelay * 1e-6, 1.25 * h);
  lcN = (int)std::max(2.0, std::min(60.0, jsRound(p.sections)));
  lcK = h / lcTau;
  for (int k = 0; k <= lcN; k++) {
    const bool divided = k < DIVIDERS && k < lcN;
    lineG[k] = divided ? LINE_Z0 / (LINE_TOP[k] + LINE_FOOT[k]) : 0;
    tapG[k] = divided ? LINE_FOOT[k] / (LINE_TOP[k] + LINE_FOOT[k]) : 1;
  }
  for (int j = 0; j < PLATES; j++) {
    const double at = scannerTap((p.vib + 2) % 3 + 1, j, lcN);
    tapAt[j] = std::min(lcN - 1, (int)at);
    tapFrac[j] = at - tapAt[j];
  }
  swell();
  liveTargets();
}

void OrganEngine::updateRotations() {
  if (!haveGen) return;
  for (int w = 1; w < NW; w++) {
    const double d = TAU * gen.wheelHz[w] * shaft * dt;
    rc[w] = fd::cos(d); rs[w] = fd::sin(d);
    // renormalise the phasor to stop amplitude drift
    const double m = cr[w] * cr[w] + ci[w] * ci[w];
    const double s = 1.5 - 0.5 * m;
    cr[w] *= s; ci[w] *= s;
  }
  for (int i = 0; i < nArr; i++) updateKeyRot(*keyArr[i]);
}

// "harmonic" (ideal additive) mode: each key owns nine exact harmonics
void OrganEngine::initKeyOsc(Key &k) {
  if (!k.osc) {
    k.osc = true;
    for (int d = 0; d < 9; d++) { const double ph = TAU * rand(); k.hc[d] = fd::cos(ph); k.hs[d] = fd::sin(ph); k.hv[d] = 0; k.hmute[d] = 0; }
  }
  updateKeyRot(k);
}

void OrganEngine::updateKeyRot(Key &k) {
  if (!k.osc || !haveGen) return;
  const double f0 = gen.keyHz[k.idx];
  for (int d = 0; d < 9; d++) {
    const double f = f0 * HARM[d];
    const double dd = f < 0.45 * fs ? TAU * f * shaft * dt : 0;
    k.hrc[d] = fd::cos(dd); k.hrs[d] = fd::sin(dd);
    k.hmute[d] = f < 0.45 * fs ? 0 : 1;
    const double m = k.hc[d] * k.hc[d] + k.hs[d] * k.hs[d], s = 1.5 - 0.5 * m;
    k.hc[d] *= s; k.hs[d] *= s;
  }
}

// Nine contact springs touch their busbars at slightly different points in the key travel (order),
// and each may bounce. A faster key closes them closer together; on the way up they open in reverse.
void OrganEngine::schedule(Key &k, bool closing, double keySpeed) {
  const double spread = p.spread * 1e-3 * fs * KEY_SPEED / keySpeed;
  int n = 0;
  for (int d = 0; d < 9; d++) {
    int64_t t = now + 1 + (int64_t)jsRound((closing ? k.order[d] : 1 - k.order[d]) * spread * (0.95 + 0.1 * rand()));
    k.ev[n++] = {t, (uint8_t)d, (uint8_t)(closing ? 1 : 0)};
    const int nb = (int)std::floor(p.bounce * (1 + 3 * rand()));
    for (int b = 0; b < nb && n + 2 <= MAX_EVENTS; b++) {
      t += (int64_t)std::max(1.0, jsRound((0.04 + 0.2 * rand()) * 1e-3 * fs * (1 + b)));
      k.ev[n++] = {t, (uint8_t)d, (uint8_t)(closing ? 0 : 1)};
      t += (int64_t)std::max(1.0, jsRound((0.03 + 0.15 * rand()) * 1e-3 * fs));
      k.ev[n++] = {t, (uint8_t)d, (uint8_t)(closing ? 1 : 0)};
    }
  }
  // by time, keeping the order of equal times (an insertion sort, which is stable)
  for (int i = 1; i < n; i++) {
    const ContactEvent e = k.ev[i];
    int j = i;
    while (j > 0 && k.ev[j - 1].t > e.t) { k.ev[j] = k.ev[j - 1]; j--; }
    k.ev[j] = e;
  }
  k.nev = n;
  k.evi = 0;
}

// velocity 0..1 (MIDI velocity / 127; the computer keys play 100): it sets the key speed
void OrganEngine::noteOn(int key, double velocity) {
  const int idx = key - KEY_MIN;
  if (idx < 0 || idx > NUM_KEYS - 1) return;
  Key &k = keys[idx];
  if (!k.live) {
    // each key's contacts have their own fixed geometry: down the travel the 1' touches first and the
    // 16' last on every key (as on a C-3's upper manual), and those between a little out of their even places
    Rng kr(1000 + key);
    for (int d = 0; d < 9; d++) { k.order[d] = (8 - d) / 8.0 + (d > 0 && d < 8 ? 0.2 * (kr() - 0.5) : 0); k.g[d] = 0; k.tgt[d] = 0; k.sw[d] = 0; }
    for (int d = 0; d < 9; d++) { int r = 0; for (int e = 0; e < 9; e++) r += k.order[e] < k.order[d] || (k.order[e] == k.order[d] && e < d); k.rank[d] = (uint8_t)r; }
    k.down = false; k.nev = 0; k.evi = 0; k.osc = false;
    if (haveGen && gen.harmonic) initKeyOsc(k);
    k.live = true; nLive++;
    keyArr[nArr++] = &k;
  }
  if (k.down) return;
  if (held == 0) percEnv = 1; // single trigger: re-arms only when all keys are up
  held++;
  k.down = true;
  newest.down(key);
  press[key] = 0;
  k.reach = reachOf(key);
  contacts(k);
  swell();
  schedule(k, true, keySpeedOf(velocity));
}

// Lift: the key's speed coming up, which spreads its nine contacts' opening: a slow lift opens them
// one by one (up to four times as far apart, each with its click), a fast one nearly together.
void OrganEngine::noteOff(int key, double velocity) {
  const int idx = key - KEY_MIN;
  if (idx < 0 || idx > NUM_KEYS - 1) return;
  Key &k = keys[idx];
  if (!k.live || !k.down) return;
  k.down = false;
  held = std::max(0, held - 1);
  newest.up(key);
  press[key] = 0;
  swell();
  const double s = liftScale(velocity);
  schedule(k, false, LIFT_SPEED / (s * s));
}

// Slide: how far a key goes down. Its nine contacts touch their busbars at different points of
// the travel (their order), so a key held part way closes only the first few of them, from the 1' up
// the row of drawbars; the knob sets every key's, a key's own slide its own.
int OrganEngine::reachOf(int key) const {
  const double t = std::clamp(expr.slideOr(key, p.travel), 0.1, 1.0);
  return (int)std::floor(t * 9 + 0.5);
}
void OrganEngine::contacts(Key &k) { for (int d = 0; d < 9; d++) k.tgt[d] = k.sw[d] && k.rank[d] < k.reach; }
void OrganEngine::slide(double value, int key) {
  expr.setSlide(value, key);
  const int idx = key - KEY_MIN;
  if (idx < 0 || idx > NUM_KEYS - 1) return;
  Key &k = keys[idx];
  if (k.live && k.down) { k.reach = reachOf(key); contacts(k); }
}

// Press: the swell pedal, from the newest held key. Its press opens the swell from where the pedal
// is the rest of the way (channel pressure: every key's); the vane's share glides as the pedal's.
void OrganEngine::pressure(double value, int key) {
  const double x = std::clamp(value == value ? value : 0.0, 0.0, 1.0);
  if (key < 0) chanPress = x;
  else if (key < 128) press[key] = x;
  swell();
}
void OrganEngine::swell() {
  const int k = newest.key();
  const double x = std::max(k >= 0 && k < 128 ? press[k] : 0.0, chanPress);
  const double e = p.expression + (1 - p.expression) * x;
  const double g = fd::pow(10, ((e - 1) * 40) / 20);
  if (g == expGain) return;
  expGain = g;
  liveTargets();
  if (nArr || peak > 1e-3) gliding = true;
}

void OrganEngine::bend(double value) { bendTo = fd::pow(2.0, std::max(-1.0, std::min(1.0, value)) * kBendSemitones / 12); }

void OrganEngine::allNotesOff() {
  for (int i = 0; i < nArr; i++) if (keyArr[i]->down) noteOff(keyArr[i]->key, -1);
}

// every 768 samples (6 blocks of 128, as the page's views expect): the state for the views
void OrganEngine::tick(int n) {
  stateClock += n;
  if (stateClock >= 768) { stateClock -= 768; postState(); }
}
void OrganEngine::postState() {
  Message m;
  m.type = msg::state;
  const double s[8] = {shaft, hornAng, hornHz, drumAng, drumHz, scanPos, (double)lcN, percEnv};
  m.count = 8;
  for (int i = 0; i < 8; i++) m.values[i] = (float)s[i];
  post(m);
}

void OrganEngine::process(float *L, float *R, int n) { render(L, R, n); }
void OrganEngine::processDouble(double *L, double *R, int n) { render(L, R, n); }

template <class T> void OrganEngine::render(T *L, T *R, int n) {
  std::fill(L, L + n, T(0)); std::fill(R, R + n, T(0));
  if (!haveGen) { tick(n); return; }
  const Generator &g = gen;
  const double dtb = n * dt;

  // motor: synchronous lock when powered, viscous + Coulomb coast-down when not
  if (p.motor) speed += (1 - speed) * (1 - fd::exp(-dtb / p.spinUp));
  else speed = std::max(0.0, speed - (speed / p.inertia + 0.012) * dtb);
  // pitch bend: the supply's frequency, which the synchronous motor follows within ~30 ms (a
  // variable-frequency drive; the coasting shaft has no supply to follow), and the newest held key's
  // own bend with it (MPE: one motor, so one key's)
  supply += ((p.motor ? bendTo * expr.bendOf(newest.key()) : 1) - supply) * (1 - fd::exp(-dtb / SUPPLY_TAU));
  if (std::fabs(supply - 1) < 1e-12) supply = 1;
  shaft = speed * supply;
  updateRotations();

  // Leslie rotor speeds: first-order approach with separate up/down times
  const double tgtH = p.leslie == Params::fast ? p.hornFast : p.leslie == Params::slow ? p.hornSlow : 0;
  const double tgtD = p.leslie == Params::fast ? p.drumFast : p.leslie == Params::slow ? p.drumSlow : 0;
  hornHz += (tgtH - hornHz) * (1 - fd::exp(-dtb / (tgtH > hornHz ? p.hornAccel : p.hornDecel)));
  drumHz += (tgtD - drumHz) * (1 - fd::exp(-dtb / (tgtD > drumHz ? p.drumAccel : p.drumDecel)));

  const double *lvl = g.level, *A2 = g.a2, *A3 = g.a3, *LK = g.leak, *XT = g.xtalk, *TP = g.taper;
  const int16_t *PT = g.partner, *KM = g.keyMap;
  const int16_t *percMap = p.percThird ? g.perc3 : g.perc2;
  const double *percT = p.percThird ? g.perc3t : g.perc2t;
  const int percD = p.percThird ? 4 : 3;
  const bool harmonic = g.harmonic, toned = p.levels == Levels::b3;
  const bool vibOn = p.vib > 0, chorus = p.vib >= 4;
  const double scanInc = p.scanRate * shaft * dt;
  // the line's input, end and foot (CHORUS_R between it and earth, in the chorus settings), and its coils
  const double foot = chorus ? CHORUS_R / LINE_Z0 : 0, in = 1 / (1 + foot * lineG[0]);
  const double coil = COIL_R / LINE_Z0, first = 1 / (1 + lcK * (foot * in + coil)), next = 1 / (1 + lcK * coil);
  const double endK = lcK * LINE_C / LINE_END_C, end = 1 / (1 + endK * LINE_Z0 / LINE_END);
  // as leslieGeometry(p), without allocating
  const double wall = std::max(CABINET, p.hornRadius + 0.04), D = std::max(p.micDist, wall + MIC_CLEAR);
  const double sp = (p.micSpread * PI) / 360;
  mics[0] = -fd::sin(sp) * D; mics[1] = fd::cos(sp) * D; mics[2] = fd::sin(sp) * D; mics[3] = mics[1];
  const double rH = p.hornRadius, rD = 0.15;
  const double hornInc = TAU * hornHz * dt, drumInc = TAU * drumHz * dt;
  // live parameters: glide sample by sample towards their targets while gliding
  const bool glide = gliding;
  const double aS = aSm;
  double pre = sPre, preLo = sPreLo, pre1 = sPre1, preLo1 = sPreLo1, lam = sLam, master = sMaster, hornG = sHornG, drumG = sDrumG, refl = sRefl;
  double dK = driveK, dN = driveN;
  double pk = 0;

  for (int s = 0; s < n; s++) {
    if (glide) {
      // the swell pedal in two stages, so its gain has no kink (a kink in a gain is a click on a
      // bass-heavy sound)
      pre1 += (tPre - pre1) * aS; pre += (pre1 - pre) * aS; preLo1 += (tPreLo - preLo1) * aS; preLo += (preLo1 - preLo) * aS;
      lam += (tLam - lam) * aS; master += (tMaster - master) * aS;
      hornG += (tHornG - hornG) * aS; drumG += (tDrumG - drumG) * aS; refl += (tRefl - refl) * aS;
      if (sDrive != tDrive) {
        sDrive += (tDrive - sDrive) * aS;
        if (std::fabs(tDrive - sDrive) < 1e-6) sDrive = tDrive;
        dK = 15 * sDrive * sDrive; dN = driveNorm(dK);
      }
      if (sXo != tXo) {
        sXo += (tXo - sXo) * aS;
        if (std::fabs(tXo - sXo) < 0.01) sXo = tXo;
        setCrossover(sXo);
      }
    }
    // --- tonewheels (EMF ∝ shaft speed)
    double leakSum = 0;
    for (int w = 1; w < NW; w++) {
      const double c = cr[w], si = ci[w];
      const double nc = c * rc[w] - si * rs[w], ns = c * rs[w] + si * rc[w];
      cr[w] = nc; ci[w] = ns;
      const double val = shaft * lvl[w] * (ns + A2[w] * 2 * ns * nc + A3[w] * (3 * ns - 4 * ns * ns * ns));
      v[w] = val;
      leakSum += LK[w] * val;
    }

    // --- contacts → busbars
    for (int d = 0; d < 10; d++) { num[d] = 0; den[d] = 0; }
    for (int j = 0; j < nArr; j++) {
      Key &k = *keyArr[j];
      while (k.evi < k.nev && k.ev[k.evi].t <= now) { const ContactEvent &e = k.ev[k.evi++]; k.sw[e.d] = e.s; k.tgt[e.d] = e.s && k.rank[e.d] < k.reach; }
      if (harmonic && k.osc) {
        for (int d = 0; d < 9; d++) {
          const double c = k.hc[d], si = k.hs[d];
          const double nc = c * k.hrc[d] - si * k.hrs[d], ns = c * k.hrs[d] + si * k.hrc[d];
          k.hc[d] = nc; k.hs[d] = ns;
          k.hv[d] = k.hmute[d] ? 0 : shaft * ns;
        }
      }
      for (int d = 0; d < 9; d++) {
        double gg = k.g[d];
        const double t = k.tgt[d];
        if (gg != t) {
          gg += (t - gg) * alphaC;
          if (std::fabs(gg - t) < 1e-5) gg = t;
          k.g[d] = gg;
        }
        if (gg > 0) {
          // the contact's wire: conductance t (relative to WIRE_REF's) into the busbar
          const int w = KM[k.idx * 9 + d];
          const double x = harmonic && k.osc ? lvl[w] * k.hv[d] : v[w] + XT[w] * v[PT[w]];
          const double gt = gg * TP[k.idx * 9 + d];
          num[d] += gt * x;
          den[d] += gt;
        }
      }
      if (k.g[8] > 0 && percGain > 0) {
        const int w = percMap[k.idx];
        const double x = harmonic && k.osc ? lvl[w] * k.hv[percD] : v[w] + XT[w] * v[PT[w]];
        const double gt = k.g[8] * percT[k.idx];
        num[9] += gt * x;
        den[9] += gt;
      }
    }
    // busbar loading, Millman's theorem: wheels feeding a busbar through wires of conductance
    // t/R_s (R_s = WIRE_REF), loaded by R_L, give Σtv·(1+λ)/(1+λΣt), λ = R_L/R_s
    double x = 0;
    for (int d = 0; d < 9; d++) if (den[d] > 0) x += dbg[d] * num[d] * (1 + lam) / (1 + lam * den[d]);
    x += leakSum;

    // --- scanner vibrato: LC ladder (2× oversampled, symplectic Euler)
    if (vibOn) {
      for (int o = 0; o < 2; o++) {
        I[1] = (I[1] + lcK * (x * in - V[1])) * first;
        for (int k = 2; k <= lcN; k++) I[k] = (I[k] + lcK * (V[k - 1] - V[k])) * next;
        for (int k = 1; k < lcN; k++) V[k] = (V[k] + lcK * (I[k] - I[k + 1])) / (1 + lcK * lineG[k]);
        V[lcN] = (V[lcN] + endK * I[lcN]) * end;
      }
      const double under = foot * in * (I[1] + lineG[0] * x); // the foot's own voltage: the dry share of a chorus
      V[0] = x - under;
      scanPhase += scanInc;
      if (scanPhase >= 1) scanPhase -= 1;
      const double tri = 1 - std::fabs(2 * scanPhase - 1);
      scanPos = (PLATES - 1) * tri;
      const int j = std::min(PLATES - 2, (int)scanPos);
      const double f = scanPos - j;
      auto tap = [&](int q) { const int i = tapAt[q]; return (1 - tapFrac[q]) * V[i] * tapG[i] + tapFrac[q] * V[i + 1] * tapG[i + 1]; };
      x = VIB_GAIN * (under + (1 - f) * tap(j) + f * tap(j + 1));
    }

    // --- the percussion joins after the vibrato, and the swell pedal turns down the two together
    if (den[9] > 0) x += percGain * percEnv * num[9] * (1 + lam) / (1 + lam * den[9]);
    percEnv *= percDecay;
    if (toned) x = tone.run(x);
    swLp += swK * (x - swLp);
    x = pre * x + preLo * swLp;

    // --- tube drive (biased soft clip, see DRIVE_B0) and the coupling capacitor
    if (dK > 1e-6) x = dN * (fd::tanh(dK * x + DRIVE_B0) - DRIVE_TB0);
    const double yDC = x - dcIn + 0.9995 * dcOut;
    dcIn = x; dcOut = yDC; x = yDC;

    double yl, yr;
    if (!p.leslieOn) {
      yl = yr = x;
    } else {
      // --- Leslie: crossover, then moving sources heard by two mics
      const double lo = lp2.run(lp1.run(x)), hi = hp2.run(hp1.run(x));
      wi = (wi + 1) & MASK;
      // the drum's sound: the share that turns with it, and the bass that comes from its fixed
      // compartment (DRUM_LOW), a second-order pair with the turning one the right way up, in step
      // with the horn at the crossover
      lo1 += loK * (lo - lo1); lo2 += loK * (lo1 - lo2);
      hornBuf[wi] = hi; drumBuf[wi] = lo - 2 * lo1 + lo2; bassBuf[wi] = -lo2;
      hornAng += hornInc; if (hornAng > TAU) hornAng -= TAU;
      drumAng += drumInc; if (drumAng > TAU) drumAng -= TAU;
      const double sh = fd::sin(hornAng), chh = fd::cos(hornAng);
      const double sd = fd::sin(drumAng), cd = fd::cos(drumAng);
      // the fixed bass, from the axis and its image in the rear wall: as far from either mic
      const double far = fd::hypot(mics[0], mics[1] + 2 * wall);
      yl = yr = drumG * DRUM_MEAN * (readFrac(bassBuf, MASK, wi, (D / C_SOUND) * fs) + 0.5 * refl * (D / far) * readFrac(bassBuf, MASK, wi, (far / C_SOUND) * fs));
      for (int m = 0; m < 2; m++) {
        const double mx = mics[2 * m], my = mics[2 * m + 1];
        // horn: its mouth at radius rH; plus its image in the rear wall. The mics are outside the
        // cabinet; dd ≥ 5 cm guards the 1/r law.
        double dx = mx - rH * sh, dy = my - rH * chh, dd = std::max(0.05, fd::hypot(dx, dy));
        double ca = (dx * sh + dy * chh) / dd;
        double y = hornG * HORN_LEVEL * hornPattern(ca) * (D / dd) * readFrac(hornBuf, MASK, wi, (dd / C_SOUND) * fs);
        dy = my + 2 * wall + rH * chh; dd = fd::hypot(dx, dy);
        ca = (dx * sh - dy * chh) / dd;
        y += refl * hornG * HORN_LEVEL * hornPattern(ca) * (D / dd) * readFrac(hornBuf, MASK, wi, (dd / C_SOUND) * fs);
        // drum: rotating baffle, broader pattern
        dx = mx - rD * sd; dy = my - rD * cd; dd = std::max(0.05, fd::hypot(dx, dy));
        ca = (dx * sd + dy * cd) / dd;
        y += drumG * drumPattern(ca) * (D / dd) * readFrac(drumBuf, MASK, wi, (dd / C_SOUND) * fs);
        dy = my + 2 * wall + rD * cd; dd = fd::hypot(dx, dy);
        ca = (dx * sd - dy * cd) / dd;
        y += 0.5 * refl * drumG * drumPattern(ca) * (D / dd) * readFrac(drumBuf, MASK, wi, (dd / C_SOUND) * fs);
        if (m == 0) yl += y; else yr += y;
      }
    }
    yl *= master; yr *= master;
    L[s] = (T)yl; R[s] = (T)yr;
    const double a = std::max(std::fabs(yl), std::fabs(yr));
    if (a > pk) pk = a;
    now++;
  }

  // the glide: write back, and stop once everything has arrived
  if (glide) {
    if (near(pre, tPre) && near(pre1, tPre) && near(preLo, tPreLo) && near(preLo1, tPreLo) && near(lam, tLam) && near(master, tMaster) && near(hornG, tHornG) && near(drumG, tDrumG)
        && near(refl, tRefl) && sDrive == tDrive && sXo == tXo) {
      pre = pre1 = tPre; preLo = preLo1 = tPreLo; lam = tLam; master = tMaster; hornG = tHornG; drumG = tDrumG; refl = tRefl;
      gliding = false;
    }
    sPre = pre; sPreLo = preLo; sPre1 = pre1; sPreLo1 = preLo1; sLam = lam; sMaster = master; sHornG = hornG; sDrumG = drumG; sRefl = refl;
    driveK = dK; driveN = dN;
  }

  // retire keys whose contacts are all open
  int j = 0;
  for (int i = 0; i < nArr; i++) {
    Key *k = keyArr[i];
    bool any = k->down || k->evi < k->nev;
    for (int d = 0; d < 9 && !any; d++) if (k->g[d] > 0) any = true;
    if (any) keyArr[j++] = k;
    else { k->live = false; nLive--; }
  }
  nArr = j;
  if (!(pk < 1e3)) { // NaN or blow-up: reset the delay line and rotors
    std::fill(I, I + 64, 0.0); std::fill(V, V + 65, 0.0);
    std::fill(hornBuf, hornBuf + BUF_LEN, 0.0); std::fill(drumBuf, drumBuf + BUF_LEN, 0.0); std::fill(bassBuf, bassBuf + BUF_LEN, 0.0);
    lo1 = lo2 = 0;
    Message m;
    m.type = msg::error;
    post(m);
  }
  tone.settle();
  peak = pk;
  tick(n);
}

template void OrganEngine::render<float>(float *, float *, int);
template void OrganEngine::render<double>(double *, double *, int);

} // namespace forte::tonewheel
