// calliope-engine.cpp — the steam calliope's engine (calliope-engine.h).

#include "calliope-engine.h"

#include <algorithm>
#include <cmath>

namespace forte::calliope {

namespace {
constexpr double OUT = 1e-3;    // output per m³/s² of the mouths' volume acceleration (calibrated: about −18 dBFS for c¹ at the defaults)
constexpr double FADE = 0.03;    // s: a stolen key fades out over this
constexpr double BEND_T = 0.02;  // s: the pitch wheel's glide
constexpr double YOUNG = 0.05;   // s: a key this young is never stolen
constexpr double GLIDE = 0.02;   // s: the hiss knob glides
constexpr double RAISE_T = 0.15; // s: the reducing valve's setting follows the pedal
constexpr double NOISE = 6e-3;   // turbulence: velocity fluctuations at the slit of NOISE × U_j × the knob
constexpr double P_MAX = 1.6e6;  // Pa above the air: the jet's tables reach this far
constexpr double BLOW = 0.05;    // a valve open this far blows its bell (it warms)
constexpr int POST_BLOCKS = 6;
constexpr double PI = std::numbers::pi;
// Quality: the modes a whistle keeps at Medium and Low (at most this many, up to this frequency)
constexpr int MEDIUM_MODES = 5, LOW_MODES = 4;
constexpr double MEDIUM_F = 10000, LOW_F = 7000;
inline double celsius(double T) { return T - T_0C; }
} // namespace

// ---- a key's whistle, and its packed form ---------------------------------------------------------

KeyModels keyModels(int key, const Design &d) {
  KeyModels k;
  k.key = key; k.design = d;
  const double f = keyFreq(key) * d.ratio;
  k.w = whistle(f, d.voicing.cutup);
  k.pipe = pipeModel(f, d.voicing, tuning(f));
  return k;
}

int packKeyModels(const KeyModels &k, double *out) {
  int n = 0;
  for (double v : {(double)k.key, k.design.voicing.cutup, k.design.voicing.gain, k.design.voicing.offset, k.design.ratio}) out[n++] = v;
  for (double v : {k.w.f, k.w.D, k.w.h, k.w.W, k.w.Ux, k.w.Ue, k.w.slit}) out[n++] = v;
  const PipeModel &R = k.pipe;
  const pipes::Geometry &g = R.geo;
  for (double v : {R.f, R.M, R.A, g.W, g.b, g.H, g.y0, g.h, g.dd, g.Sm, g.D, (double)R.nModes}) out[n++] = v;
  for (int m = 0; m < R.nModes; m++) { out[n++] = R.modes[m].om; out[n++] = R.modes[m].sigma; }
  return n;
}

bool unpackKeyModels(const double *in, int n, KeyModels &k) {
  int i = 0;
  const auto take = [&](double &v) { if (i >= n) return false; v = in[i++]; return true; };
  double key = 0;
  Design &d = k.design;
  if (!take(key) || !take(d.voicing.cutup) || !take(d.voicing.gain) || !take(d.voicing.offset) || !take(d.ratio)) return false;
  k.key = (int)key;
  Whistle &w = k.w;
  for (double *v : {&w.f, &w.D, &w.h, &w.W, &w.Ux, &w.Ue, &w.slit}) if (!take(*v)) return false;
  PipeModel &R = k.pipe;
  R = PipeModel{};
  pipes::Geometry &g = R.geo;
  double modes = 0;
  for (double *v : {&R.f, &R.M, &R.A, &g.W, &g.b, &g.H, &g.y0, &g.h, &g.dd, &g.Sm, &g.D, &modes}) if (!take(*v)) return false;
  R.stopped = g.stopped = true;
  g.a = g.D / 2; g.Sp = PI * g.a * g.a;
  if (!(modes >= 0 && modes <= pipes::MODES_OPEN)) return false;
  R.nModes = (int)modes;
  for (int m = 0; m < R.nModes; m++) {
    pipes::Mode &md = R.modes[m];
    if (!take(md.om) || !take(md.sigma)) return false;
    md.M = R.M; md.top = 0;
    md.n = m + 1; md.f = md.om / TAU; md.Q = md.om / (2 * md.sigma); md.harm = 2 * m + 1;
  }
  if (R.nModes) { R.fRes = R.modes[0].f; R.Q1 = R.modes[0].Q; }
  return i == n;
}

// ---- the engine ---------------------------------------------------------------------------------------

CalliopeEngine::CalliopeEngine(double fs, double fOS)
    : Engine(fs),
      fOS(fOS), h(1 / fs),
      data([this](int key, uint64_t ver) -> std::unique_ptr<KeyModels> {
        const Shared &s = designs[ver & 15];
        Design d;
        d.voicing = {s.cutup.load(std::memory_order_relaxed), s.gain.load(std::memory_order_relaxed), s.offset.load(std::memory_order_relaxed)};
        d.ratio = s.ratio[((key % 12) + 12) % 12].load(std::memory_order_relaxed);
#if !FORTE_THREADS
        if (offered && offered->key == key && offered->design == d) return std::move(offered);
#endif
        return std::make_unique<KeyModels>(keyModels(key, d));
      }) {
  configure(1, false);
  pipes::halfband(fir);
  // the jet's speed and the slit's mass flux, on u = √(p₀ − p_a), where both start as √ of it
  uStep = std::sqrt(P_MAX) / TABLE_N;
  for (int i = 0; i <= TABLE_N; i++) { const double u = i * uStep, p0 = P_A + u * u; jetT[i] = jetSpeed(p0); fluxT[i] = massFlux(p0); }
  // each voice's delay line: enough for the longest key at the widest cut-up and the slowest jet
  // it is kept for, in any tuning (a line is longest at the lowest pitch of each oversampling band)
  const double cutMax = kParams[p::cutup].max, rMin = mixSound(T_0C - 30, 0) / AIR.c;
  for (int k = KEY_MIN; k <= KEY_MAX; k++) {
    const double f0 = keyFreq(k);
    size_t most = 0;
    for (double f : {f0 * RATIO_MIN, fOS, 3 * fOS}) {
      if (f < f0 * RATIO_MIN || f > f0 * RATIO_MAX) continue;
      const double W = cutW(f) * cutMax;
      most = std::max(most, (size_t)Pipe::lineLength((W / pipes::CP) * fs * osFor(f) / rMin));
    }
    lineMax = std::max(lineMax, most);
  }
#if FORTE_THREADS
  for (Voice &v : pool) v.lines.assign(lineMax, 0.0);
#endif
  wall.fill(T_HOT);
}

double CalliopeEngine::rand() { // xorshift32: seeded, so renders repeat exactly
  seed ^= seed << 13; seed ^= seed >> 17; seed ^= seed << 5;
  return seed / 4294967296.0 - 0.5;
}

void CalliopeEngine::configure(uint32_t s, bool tr, bool st) {
  seed = s ? s : 1; track = tr; still = st;
  for (int i = 0; i < NOISE_N; i++) noise[i] = rand();
}

double CalliopeEngine::jetOf(double p0) const {
  if (p0 <= P_A) return 0;
  const double x = std::sqrt(p0 - P_A) / uStep;
  const int i = std::min(TABLE_N - 1, (int)x);
  const double f = std::min(1.0, x - i);
  return jetT[i] + f * (jetT[i + 1] - jetT[i]);
}
double CalliopeEngine::fluxOf(double p0) const {
  if (p0 <= P_A) return 0;
  const double x = std::sqrt(p0 - P_A) / uStep;
  const int i = std::min(TABLE_N - 1, (int)x);
  const double f = std::min(1.0, x - i);
  return fluxT[i] + f * (fluxT[i + 1] - fluxT[i]);
}

bool CalliopeEngine::offer(const double *packed, int n) {
#if FORTE_THREADS
  (void)packed; (void)n;
  return false;
#else
  auto d = std::make_unique<KeyModels>();
  if (!unpackKeyModels(packed, n, *d) || d->key < 0 || d->key > 127) return false;
  offered = std::move(d);
  return true;
#endif
}

bool CalliopeEngine::useModels(const double *packed, int n) {
  auto d = std::make_unique<KeyModels>();
  if (!unpackKeyModels(packed, n, *d)) return false;
  custom.push_back(std::move(d));
  return true;
}

void CalliopeEngine::slide(double value, int key) {
  expr.setSlide(value, key);
  if (key < 0 || key > 127) return;
  if (Voice *v = byKey[key]; v && v->down && !v->fading) v->depth = travelOf(key);
}

void CalliopeEngine::setParams(const double *v) {
  for (int i = 0; i < p::count; i++) P[i] = v[i];
  const bool first = !hasParams;
  hasParams = true;
  for (int i = 0; i < nVoices; i++) { Voice *u = voices[i]; if (u->down && !u->fading) u->depth = travelOf(u->key); } // the held keys follow the knob
  const Tuning t = tuningOf(P.data()); // the keyboard's: a change of it cuts new whistles for the next notes
  Design d;
  d.voicing = {P[p::cutup], P[p::gain], P[p::offset]};
  if (first || !(d == design) || !(t == tuning)) {
    design = d; tuning = t; version++;
    Shared &s = designs[version & 15];
    s.cutup.store(d.voicing.cutup, std::memory_order_relaxed); s.gain.store(d.voicing.gain, std::memory_order_relaxed); s.offset.store(d.voicing.offset, std::memory_order_relaxed);
    for (int i = 0; i < 12; i++) s.ratio[i].store(t.r[i], std::memory_order_relaxed);
    data.prepare(version, KEY_MIN, KEY_MAX, focusKey ? focusKey : 72);
  }
  if (P[p::start] != startWas) { // the bells start over: warm, or at the air's temperature
    startWas = P[p::start];
    wall.fill((int)P[p::start] == start_::cold ? T_0C + P[p::airTemp] : T_HOT);
  }
  if (!started) { // the boiler at its pressure, the manifold at the steam's, before the first note
    started = true;
    pb = P_A + P[p::boiler];
    pr = P_A + std::min(P[p::pressure], P[p::boiler]);
    pm = pr; mIn = draw = 0;
    nz = NOISE * P[p::noise];
  }
  if (first || (int)P[p::listen] != listenAt || P[p::airTemp] != airT || P[p::humidity] != airRH) {
    listenAt = (int)P[p::listen]; airT = P[p::airTemp]; airRH = P[p::humidity];
    designAir();
  }
}

// The listener's filter: the air's absorption over the distance as a linear-phase FIR (frequency
// sampling, Hann-windowed), and the path the water's reflection adds.
void CalliopeEngine::designAir() {
  const int at = std::clamp(listenAt, 0, 3);
  if (at == 0) { refD = 0; return; }
  const double d = LISTEN_D[at], T = T_0C + airT;
  // sampled on AIR_N + 1 frequencies, made zero-phase by the inverse FFT, then windowed to AIR_N taps
  constexpr int N = AIR_N + 1, M = (AIR_N - 1) / 2;
  for (int j = 0; j <= N / 2; j++) {
    const double H = std::pow(10.0, (-airAbsorption((fs * j) / N, T, airRH) * d) / 20);
    airH[j] = H; if (j > 0 && j < N / 2) airH[N - j] = H;
  }
  const double H0 = airH[0].real();
  airFFT.inverse(airH.data());
  std::array<double, AIR_N> k{};
  double sum = 0;
  for (int n = 0; n < AIR_N; n++) {
    const double wdw = 0.5 - 0.5 * std::cos((TAU * (n + 0.5)) / AIR_N);
    k[n] = airH[(n - M + N) % N].real() * wdw; sum += k[n];
  }
  for (double &c : k) c *= H0 / sum; // keep the lowest frequencies' level
  // the water's reflection: the same, refD samples later (linear interpolation); the two averaged
  refD = std::min(60.0, (reflectionPath(d) / mixSound(T, satPressure(T) * airRH / 100 / P_A)) * fs);
  const int di = (int)refD;
  const double df = refD - di;
  const int len = AIR_N + di + 1;
  std::fill(airIR.begin(), airIR.end(), 0.0f);
  for (int n = 0; n < AIR_N; n++) {
    airIR[n] += (float)(0.5 * k[n]);
    airIR[n + di] += (float)(0.5 * (1 - df) * k[n]);
    airIR[n + di + 1] += (float)(0.5 * df * k[n]);
  }
  airL.setIR(airIR.data(), len, 1, 64); airR.setIR(airIR.data(), len, 1, 64);
}

CalliopeEngine::Voice *CalliopeEngine::freeVoice(size_t need) {
  Voice *v = nullptr;
  for (Voice &u : pool) if (!u.inUse) { v = &u; break; }
  if (!v) {
    int best = -1;
    for (int i = 0; i < nVoices; i++) if (voices[i]->fading && (best < 0 || voices[i]->fade < voices[best]->fade)) best = i;
    if (best < 0) return nullptr;
    v = voices[best];
    if (byKey[v->key] == v) byKey[v->key] = nullptr;
    data.release(v->ref);
    std::copy(voices.begin() + best + 1, voices.begin() + nVoices, voices.begin() + best);
    nVoices--;
  }
  if (v->lines.size() < need) {
#if FORTE_THREADS
    return nullptr;
#else
    v->lines.assign(need, 0.0);
#endif
  }
  return v;
}

bool CalliopeEngine::startKey(int key, double velocity, const KeyModels *models, Data::Ref ref) {
  Voice *v = byKey[key];
  if (v && (v->dead || v->fading || v->version != version)) { if (!v->dead) { v->fading = true; v->down = false; v->moving = false; } v = nullptr; }
  const double rGas = bellSound(wall[key]) / AIR.c;
  if (!v) {
    const size_t need = Pipe::lineLength((models->pipe.geo.W / pipes::CP) * fs * osFor(models->w.f) / std::min(rGas, mixSound(T_0C - 30, 0) / AIR.c));
    v = freeVoice(need);
    if (!v) return false;
    v->inUse = true; v->key = key; v->version = version; v->models = models; v->ref = ref; v->nb = expr.bendOf(key); v->rGas = rGas;
    data.acquire(ref);
    pipes::FlueSetup s;
    s.fs = fs; s.os = osFor(models->w.f); s.noise = noise.data(); s.track = track;
    s.maxModes = pick(pipes::MODES_OPEN, MEDIUM_MODES, LOW_MODES); s.maxF = pick<double>(INFINITY, MEDIUM_F, LOW_F); // Quality: Medium and Low leave out the highest modes
    s.draw = rand();
    v->pipe.init(s, &models->pipe, 0, v->lines.data(), rGas * bendNow * v->nb);
    v->lift = 0; v->t = 0; v->dur = 0;
    v->fade = 1; v->env = 0; v->age = 0;
    v->down = false; v->fading = false; v->dead = false; v->moving = false;
    v->pSlit = v->Ux = v->Ue = 0;
    const double pan = rowPan(key), ang = ((pan * 0.85 + 1) * PI) / 4;
    v->gl = std::cos(ang); v->gr = std::sin(ang);
    voices[nVoices++] = v; byKey[key] = v;
    int live = 0;
    for (int i = 0; i < nVoices; i++) if (!voices[i]->fading && !voices[i]->dead) live++;
    if (live > pick(MAX_KEYS, 12, 8)) { // the quietest released key (never a young one) fades out; Medium and Low let fewer keys sound
      Voice *victim = nullptr;
      double score = INFINITY;
      for (int i = 0; i < nVoices; i++) {
        Voice *u = voices[i];
        if (u == v || u->fading || u->age < YOUNG) continue;
        const double sc = (u->down ? 1e6 : 0) + u->env;
        if (sc < score) { score = sc; victim = u; }
      }
      if (victim) victim->fading = true;
    }
  }
  v->nb = expr.bendOf(key);
  // the key lifts the valve, from wherever it has closed to
  v->depth = travelOf(key);
  v->down = true; v->moving = true; v->closeK = 1; v->lift0 = v->lift; v->t = 0;
  v->dur = openTime(velocity, P[p::open]) * std::max(0.05, std::fabs(v->depth - v->lift));
  v->pipe.asleep = false;
  focusKey = key;
  return true;
}

void CalliopeEngine::noteOn(int key, double velocity) {
  if (!hasParams || key < 0 || key > 127) return;
  if (!custom.empty()) { startKey(key, velocity, custom.back().get(), {}); return; }
  const Data::Ref r = data.get(key, version);
  if (r) { startKey(key, velocity, r.data, r); return; }
  for (int i = 0; i < nPending; i++) if (pending[i].key == key) { pending[i] = {key, velocity, false, -1}; return; }
  if (nPending < (int)pending.size()) pending[nPending++] = {key, velocity, false, -1};
}

void CalliopeEngine::retryPending() {
  int j = 0;
  for (int i = 0; i < nPending; i++) {
    const Pending pd = pending[i];
    const Data::Ref r = data.get(pd.key, version);
    if (!r) { pending[j++] = pd; continue; }
    startKey(pd.key, pd.velocity, r.data, r);
    if (pd.off) noteOff(pd.key, pd.offVelocity);
  }
  nPending = j;
}

// Lift: the valve shuts at the pace the finger lets it: a slow lift lets it close gently (up to
// twice the closing time), a fast one snaps it shut in half.
void CalliopeEngine::noteOff(int key, double velocity) {
  if (key < 0 || key > 127) return;
  for (int i = 0; i < nPending; i++) if (pending[i].key == key) { pending[i].off = true; pending[i].offVelocity = velocity; }
  leanKey[key] = 0;
  Voice *v = byKey[key];
  if (!v) return;
  const double r = liftScale(velocity);
  v->down = false; v->moving = true; v->lift0 = v->lift; v->t = 0;
  v->closeK = r;
  v->dur = (P[p::close] / 1000) * r * std::max(0.05, v->lift);
}

void CalliopeEngine::allNotesOff() {
  nPending = 0;
  for (int i = 0; i < nVoices; i++) { Voice *v = voices[i]; v->fading = true; v->down = false; v->moving = false; }
  leanKey.fill(0);
}

void CalliopeEngine::pressure(double value, int key) {
  const double x = std::clamp(value, 0.0, 1.0);
  if (key < 0) { lean = x; return; }
  if (key < 128) leanKey[key] = x;
}

int CalliopeEngine::voiceCountNow() const {
  int n = 0;
  for (int i = 0; i < nVoices; i++) if (!voices[i]->pipe.asleep) n++;
  return n;
}
int CalliopeEngine::voiceCount() const { return voiceCountNow(); }

void CalliopeEngine::bend(double value) {
  bendTo = std::pow(2.0, std::clamp(value, -1.0, 1.0) * kBendSemitones / 12);
}

// Every bell's wall, a block at a time: blowing, it warms towards the steam's temperature; resting,
// it cools towards what the manifold keeps it at.
void CalliopeEngine::warmWalls(double dt) {
  const double t = P[p::wall], Ta = T_0C + P[p::airTemp], Trest = Ta + P[p::held] * (T_HOT - Ta);
  const double kW = 1 - std::exp(-dt / warmTime(t)), kC = 1 - std::exp(-dt / coolTime(t));
  std::array<bool, 128> blowing{};
  for (int i = 0; i < nVoices; i++) { const Voice *v = voices[i]; if (!v->dead && v->lift > BLOW && v->pSlit > 0) blowing[v->key] = true; }
  for (int k = 0; k < 128; k++) {
    double &T = wall[k];
    if (blowing[k]) T += (std::max(T_HOT, T) - T) * kW;
    else T += (Trest - T) * kC;
  }
}

void CalliopeEngine::process(float *L, float *R, int n) {
  for (int at = 0, m; at < n; at += m) {
    bool own = false;
    for (int i = 0; i < nVoices && !own; i++) own = voices[i]->nb != expr.bendOf(voices[i]->key);
    m = std::min(bendNow != bendTo || own ? 128 : 256, n - at);
    if (bendNow != bendTo) {
      bendNow += (bendTo - bendNow) * (1 - std::exp(-m / (BEND_T * fs)));
      if (std::fabs(bendNow - bendTo) < 1e-9) bendNow = bendTo;
    }
    if (hasParams) warmWalls(m / fs);
    for (int i = 0; i < nVoices; i++) {
      Voice &v = *voices[i];
      if (own) v.nb = glideTo(v.nb, expr.bendOf(v.key), m / fs, BEND_T);
      v.rGas = bellSound(wall[v.key]) / AIR.c;
      const double r = v.rGas * bendNow * v.nb;
      if (v.pipe.R && std::fabs(v.pipe.rt - r) > 1e-9 * r) v.pipe.retime(r);
    }
    processBlock(L + at, R + at, m);
  }
  data.audioCycle();
}

void CalliopeEngine::processBlock(float *L, float *R, int n) {
  std::fill(L, L + n, 0.0f); std::fill(R, R + n, 0.0f);
  if (!hasParams) return;
  if (nPending) retryPending();
  // the reducing valve's setting: the steam pressure, raised towards the boiler's by the pedal and the keys' pressure
  double leanMax = lean;
  for (int i = 0; i < nVoices; i++) if (voices[i]->down) leanMax = std::max(leanMax, leanKey[voices[i]->key]);
  const double raise = std::max(P[p::raise], leanMax), pSet = std::min(P[p::pressure], P[p::boiler]);
  const double prTo = P_A + pSet + raise * std::max(0.0, P[p::boiler] - pSet), pBoil = P_A + P[p::boiler];
  const double kR = 1 - std::exp(-h / RAISE_T), g = 1 - std::exp(-h / GLIDE), nzT = NOISE * P[p::noise];
  const double fadeK = 1 - h / FADE, dLine = P[p::line], mw = P[p::water], rate = P[p::steaming];
  for (int k = 0; k < nVoices; k++) if (voices[k]->down) voices[k]->pipe.asleep = false;
  double p_b = pb, p_m = pm, p_r = pr, dr = draw, nzs = nz;
  bool any4 = false;
  int last4 = 0;
  store = boilerStore(mw, pb);
  const double Tm = satTemp(pm), kM = (R_S * Tm) / V_M, gReg = V_M / (R_S * Tm * REG_T);
  for (int i = 0; i < n; i++) {
    nzs += g * (nzT - nzs);
    p_r += kR * (prTo - p_r);
    double fi = 0, in = 0;
    if (!still) {
      // the boiler: the fire against the steam taken from it; the safety valve at its setting
      fi = fire(rate, p_b - P_A, P[p::boiler]);
      // the reducing valve opens to hold its setting, as far as the line can carry
      in = std::min(std::max(0.0, p_r - p_m) * gReg, lineFlow(dLine, p_b, p_m));
      p_b += (h * (fi - in)) / store;
      if (p_b > pBoil) p_b = pBoil;
      if (p_b < P_A) p_b = P_A;
      p_m += h * kM * (in - dr);
      if (p_m < P_A) p_m = P_A;
    } else { p_m = p_r; p_b = pBoil; }
    mIn = in; fired = fi;
    sumIn += in; sumFire += fi;
    double drawn = 0, l1 = 0, r1 = 0, l2a = 0, l2b = 0, r2a = 0, r2b = 0, l4[4] = {0, 0, 0, 0}, r4[4] = {0, 0, 0, 0};
    const double gauge = p_m - P_A;
    for (int k = 0; k < nVoices; k++) {
      Voice *v = voices[k];
      if (v->dead) continue;
      // the valve: lifted by the key (a half-cosine over its opening time), held, or shut by the steam and its spring
      double s = v->lift;
      if (v->moving) {
        v->t += h;
        const double u = std::min(1.0, v->t / std::max(v->dur, 1e-6)), to = v->down ? v->depth : 0;
        s = v->lift0 + (to - v->lift0) * 0.5 * (1 - std::cos(PI * u));
        if (u >= 1) { v->moving = false; s = to; }
      } else if (v->down && s != v->depth) { // held, and moved to another depth: the finger takes it there at its opening pace
        const double step = h / (P[p::open] / 1000);
        s = v->depth > s ? std::min(v->depth, s + step) : std::max(v->depth, s - step);
      }
      v->lift = s;
      Pipe &q = v->pipe;
      if (q.asleep) continue;
      const Whistle &w = v->models->w;
      // the valve's port and the slit in series: the slit's pressure; the steam's jet and its draw
      const double ps = gauge * slitShare(s), p0 = P_A + ps;
      const double Ux = jetOf(p0), Ue = Ux * (w.Ue / w.Ux);
      v->pSlit = ps; v->Ux = Ux; v->Ue = Ue;
      drawn += CD_SLIT * w.slit * fluxOf(p0);
      const double Uj = Ue / v->rGas, iU = Uj > 0 ? 1 / Uj : 0; // in the bell's own time: a bend scales the whistle whole, its cut-up with its bell, so the jet keeps its voicing
      q.foot = ps; q.Uj = Uj;
      double s1 = 0, s2a = 0, s2b = 0, s4[4] = {0, 0, 0, 0};
      bool q4 = false;
      if (q.os == 2) { q.step(Uj, iU, nzs); s2a = q.out; q.step(Uj, iU, nzs); s2b = q.out; }
      else if (q.os == 4) { for (int j = 0; j < 4; j++) { q.step(Uj, iU, nzs); s4[j] = q.out; } q4 = true; }
      else { q.step(Uj, iU, nzs); s1 = q.out; }
      const double fade = v->fade;
      if (v->fading) v->fade = fade * fadeK;
      const double gF = OUT * fade * q.rt; // the bell's flow in real time
      s1 *= gF; s2a *= gF; s2b *= gF;
      l1 += v->gl * s1; r1 += v->gr * s1;
      l2a += v->gl * s2a; l2b += v->gl * s2b; r2a += v->gr * s2a; r2b += v->gr * s2b;
      double as = s1 + s2a;
      if (q4) {
        for (int j = 0; j < 4; j++) { s4[j] *= gF; l4[j] += v->gl * s4[j]; r4[j] += v->gr * s4[j]; }
        as += s4[0]; any4 = true; last4 = i;
      }
      as = std::fabs(as);
      v->env = as > v->env ? as : v->env * 0.9998;
    }
    dr = drawn; sumDraw += drawn; sumN++;
    loL[i] = l1; loR[i] = r1;
    hiL[2 * i] = l2a; hiL[2 * i + 1] = l2b; hiR[2 * i] = r2a; hiR[2 * i + 1] = r2b;
    for (int j = 0; j < 4; j++) { hi4L[4 * i + j] = l4[j]; hi4R[4 * i + j] = r4[j]; }
  }
  pb = p_b; pm = p_m; pr = p_r; draw = dr; nz = nzs;
  if (any4 || quiet4 < FIR_N) decimate4(n);
  quiet4 = any4 ? std::min(FIR_N, 4 * (n - 1 - last4)) : std::min(FIR_N, quiet4 + 4 * n);
  decimate(L, R, n);
  for (int i = 0; i < n; i++) { L[i] = (float)(L[i] + loL[i]); R[i] = (float)(R[i] + loR[i]); }
  if (listenAt != 0) listen(L, R, n);
  // retire: valve shut, whistle quiet
  for (int k = 0; k < nVoices; k++) {
    Voice *v = voices[k];
    v->age += n / fs;
    if (v->fading && v->fade < 1e-4) { v->dead = true; continue; }
    Pipe &q = v->pipe;
    if (!q.asleep && v->lift == 0 && q.energy() < 1e-14) { q.asleep = true; q.reset(); q.foot = q.Uj = 0; v->pSlit = v->Ux = v->Ue = 0; }
    if (q.asleep && !v->down && v->lift == 0) v->dead = true;
  }
  int j = 0;
  for (int k = 0; k < nVoices; k++) {
    Voice *v = voices[k];
    if (v->dead) {
      if (byKey[v->key] == v) byKey[v->key] = nullptr;
      data.release(v->ref);
      v->ref = {}; v->inUse = false;
    } else voices[j++] = v;
  }
  nVoices = j;
  if (messages && ++blocks >= POST_BLOCKS) { blocks = 0; postView(); }
}

// What the listener hears: the air's absorption (designAir's FIR) and, off the water, the reflection
// arriving refD samples later, the two averaged so the bass keeps its level: one impulse response,
// convolved by FFT (forte/convolver.h).
void CalliopeEngine::listen(float *L, float *R, int n) {
  std::copy(L, L + n, airIn.begin()); std::fill(L, L + n, 0.0f); airL.process(airIn.data(), L, n);
  std::copy(R, R + n, airIn.begin()); std::fill(R, R + n, 0.0f); airR.process(airIn.data(), R, n);
}

// 2× → 1×: the half-band FIR, whose every other tap (but the centre) is zero.
void CalliopeEngine::decimate(float *L, float *R, int n) {
  constexpr int M = FIR_N, c = (M - 1) / 2;
  int p = hpos;
  for (int i = 0; i < n; i++) {
    for (int k = 0; k < 2; k++) { const double xl = hiL[2 * i + k], xr = hiR[2 * i + k]; histL[p] = histL[p + M] = xl; histR[p] = histR[p + M] = xr; p = p + 1 == M ? 0 : p + 1; }
    double sl = fir[c] * histL[p + M - 1 - c], sr = fir[c] * histR[p + M - 1 - c];
    for (int t = 0; t < M; t += 2) { const int q = p + M - 1 - t; sl += fir[t] * histL[q]; sr += fir[t] * histR[q]; }
    L[i] = (float)sl; R[i] = (float)sr;
  }
  hpos = p;
}

// 4× → 2×, the same half-band at twice the rate, added into the 2× stream.
void CalliopeEngine::decimate4(int n) {
  constexpr int M = FIR_N, c = (M - 1) / 2;
  int p = h4pos;
  for (int i = 0; i < 2 * n; i++) {
    for (int k = 0; k < 2; k++) { const double xl = hi4L[2 * i + k], xr = hi4R[2 * i + k]; hist4L[p] = hist4L[p + M] = xl; hist4R[p] = hist4R[p + M] = xr; p = p + 1 == M ? 0 : p + 1; }
    double sl = fir[c] * hist4L[p + M - 1 - c], sr = fir[c] * hist4R[p + M - 1 - c];
    for (int t = 0; t < M; t += 2) { const int q = p + M - 1 - t; sl += fir[t] * hist4L[q]; sr += fir[t] * hist4R[q]; }
    hiL[i] += sl; hiR[i] += sr;
  }
  h4pos = p;
}

// Live data for the page's views: the steam, the key last played, the keys sounding and the bells' walls.
void CalliopeEngine::postView() {
  const double N = sumN ? sumN : 1;
  Message s;
  s.type = msg::state;
  s.key = (int16_t)focusKey;
  const Voice *f = focusKey ? byKey[focusKey] : nullptr;
  const double Tw = focusKey ? wall[focusKey] : T_HOT, x = bellSteam(Tw), c = bellSound(Tw);
  const double th = f && f->models ? thetaAt(f->models->pipe, f->Ue, f->rGas) : 0;
  const double v[20] = {pb, pm, pr, sumIn / N, sumDraw / N, sumFire / N, store, P_A + std::min(P[p::pressure], P[p::boiler]), P_A + P[p::boiler], (double)voiceCountNow(),
                        f ? f->lift : 0, f ? f->pSlit : 0, f ? f->Ux : 0, f ? f->Ue : 0, th, celsius(Tw), x, c, 1200 * std::log2(c / cHot()), f ? f->pipe.Uj : 0};
  for (int i = 0; i < 20; i++) s.values[i] = (float)v[i];
  s.count = 20;
  post(s);
  sumIn = sumDraw = sumFire = 0; sumN = 0;
  Message k;
  k.type = msg::keys;
  int m = 0;
  for (int i = 0; i < nVoices && m < 15; i++) {
    const Voice *u = voices[i];
    if (u->dead || u->lift <= 0) continue;
    k.values[2 * m] = (float)u->key; k.values[2 * m + 1] = (float)(u->lift * u->fade); m++;
  }
  k.count = (uint16_t)(2 * m);
  post(k);
  const int lo = P[p::fullRange] != 0 ? KEY_MIN : KEY_LO, hi = P[p::fullRange] != 0 ? KEY_MAX : KEY_HI;
  for (int a = lo; a <= hi; a += 30) {
    Message w;
    w.type = msg::warm; w.key = (int16_t)a;
    int c2 = 0;
    for (int key = a; key <= hi && c2 < 30; key++) w.values[c2++] = (float)celsius(wall[key]);
    w.count = (uint16_t)c2;
    post(w);
  }
}

} // namespace forte::calliope
