// pipes-tests.cpp — the pipe organ in C++: the pipe against tube acoustics and against the same model
// written again in Python, the packed form the page sends, the engine on pitch, the pitch wheel and a key's
// own bend (MPE), a key that waits for its pipes to be voiced (forte/background.h) and keeps them
// while the voicing changes, the views' messages, and ten keys within the CPU budget. The physics tests are the JavaScript suite's, run
// on the WebAssembly (node test/pipes-tests.mjs).

#include <chrono>
#include <cmath>
#include <cstdlib>
#include <memory>
#include <numbers>
#include <thread>
#include <vector>

#include "check.h"
#include "forte/dsp.h"
#include "pipes-engine.h"
#include "tuning-table.h"

using namespace forte;
using namespace forte::pipes;

static std::vector<double> defaults() {
  std::vector<double> P(p::count);
  for (int i = 0; i < p::count; i++) P[i] = kParams[i].def;
  return P;
}
static const Voicing VOICED = {1, 1, 0.8};
static std::vector<float> render(PipeEngine &e, int n, std::vector<float> *right = nullptr) {
  std::vector<float> L(n), R(n);
  for (int i = 0; i < n; i += 128) e.process(L.data() + i, R.data() + i, std::min(128, n - i));
  if (right) *right = R;
  return L;
}
// render blocks, giving the worker time, until n voices sound (a note waits for its key's pipes)
static bool until(PipeEngine &e, int n) {
  std::vector<float> L(128), R(128);
  for (int i = 0; i < 4000 && e.nVoices < n; i++) { e.process(L.data(), R.data(), 128); std::this_thread::sleep_for(std::chrono::milliseconds(1)); }
  return e.nVoices >= n;
}
static double cents(double a, double b) { return 1200 * std::log2(a / b); }
static double rel(double a, double b) { return std::fabs(a / b - 1); }
// |DTFT| of x[a, b) at f, Hann-windowed
static double tone(const std::vector<float> &x, double f, int a, int b, double fs) {
  double re = 0, im = 0;
  for (int i = a; i < b; i++) { const double h = 0.5 - 0.5 * std::cos(TAU * (i - a) / (b - a)); re += h * x[i] * std::cos(TAU * f * i / fs); im += h * x[i] * std::sin(TAU * f * i / fs); }
  return std::hypot(re, im);
}
// the strongest partial within ±20 ¢ of f (a scan, then ternary search)
static double peakNear(const std::vector<float> &x, double f, int a, int b, double fs) {
  double best = f, bv = -1;
  for (double c = -20; c <= 20; c += 0.5) { const double fr = f * std::pow(2.0, c / 1200), v = tone(x, fr, a, b, fs); if (v > bv) { bv = v; best = fr; } }
  double lo = best * std::pow(2.0, -0.5 / 1200), hi = best * std::pow(2.0, 0.5 / 1200);
  for (int it = 0; it < 30; it++) { const double m1 = (2 * lo + hi) / 3, m2 = (lo + 2 * hi) / 3; if (tone(x, m1, a, b, fs) > tone(x, m2, a, b, fs)) hi = m2; else lo = m1; }
  return 0.5 * (lo + hi);
}

TEST("pipe: the modes solve kX + atan(kΔL_mouth) = nπ (open, X = L + 0.6133a) or (n − ½)π (stopped, X = L), a tube with the mouth's air in series: near 1 : 2 : 3 and 1 : 3 : 5, stretched; Rayleigh's conductivity 2r for a circle") {
  for (double f : {65.41, 261.6, 1046.5}) {
    const PipeModel o = pipeModel(f, false, VOICED), s = pipeModel(f, true, VOICED);
    for (const PipeModel *R : {&o, &s}) for (int i = 0; i < R->nModes; i++) {
      const double k = R->modes[i].om / AIR.c, X = R->stopped ? R->L : R->L + LS_END * R->geo.a, q = (R->stopped ? i + 0.5 : i + 1) * std::numbers::pi;
      CHECK(rel(k * X + std::atan(k * R->geo.dLm), q) < 1e-12);
      const double stretch = R->modes[i].f / R->modes[0].f / (R->stopped ? 2 * i + 1 : i + 1);
      CHECK(i == 0 || (stretch > 1 && stretch < 1.7));
    }
    CHECK(s.L / o.L > 0.3 && s.L / o.L < 0.6);
  }
  CHECK(rel(ellipseConductivity(0.01, 0.01), 0.02) < 1e-12);
  CHECK(rel(toepferD(keyFreq(36)), 0.1555) < 1e-12 && rel(toepferD(keyFreq(52)), 0.1555 / 2) < 1e-12);
}

TEST("pipe: the voicing written again in Python from the README's equations (its modes by bisection, its root by Newton on a numerical slope) gives the same pipes: c¹ Principal, c Gedackt, a Mixture pipe re-voiced, within 1e-8") {
  struct Row { int key, rank; Voicing v; double tune, L, A, fRes, Q1, W, re, im; int n; };
  const Row rows[] = {
    {60, 0, VOICED, 1.0026064754807125, 0.5525531824847119, 60.07201513822907, 261.65974900323306, 86.46538035226394, 0.009325350829412047, 45.345351687619406, 1648.0224228188056, 10},
    {48, 2, VOICED, 0.9975780708529854, 0.5462109192263953, 42.053669169741276, 131.88484402525648, 114.04509619745272, 0.02373725665668521, 22.056535489959735, 820.0180130482747, 6},
    {72, 4, {1.3, 0.7, 0.9}, 1.0014259072897322, 0.08181513350680765, 27.664597135886332, 1588.0281013466013, 46.45424193061884, 0.0020204926797059435, 288.4405855286718, 9831.202509280094, 7},
  };
  for (const Row &r : rows) {
    const double f = pipeFreq(r.key, r.rank);
    const bool stopped = RANK[r.rank].stopped;
    CHECK(rel(tuning(f, stopped), r.tune) < 1e-14);
    ModelOptions o;
    o.tune = tuning(f, stopped);
    PipeModel R = pipeModel(f, stopped, r.v, o);
    CHECK(rel(R.L, r.L) < 1e-8 && rel(R.A, r.A) < 1e-8 && rel(R.fRes, r.fRes) < 1e-8 && rel(R.Q1, r.Q1) < 1e-8 && rel(R.geo.W, r.W) < 1e-12 && R.nModes == r.n);
    const auto s = linearRoot(R, P_NOM, 0);
    CHECK(s && rel(s->re, r.re) < 1e-7 && rel(s->im, r.im) < 1e-8);
  }
}

TEST("pipe: every pipe of every rank speaks (its fundamental's root has Re s > 0) at the default wind, A0–C8; the tuning table is the JavaScript's") {
  for (int k = KEY_MIN; k <= KEY_MAX; k++) {
    const KeyModels km = keyModels(k, VOICED);
    for (int r = 0; r < RANKS; r++) {
      PipeModel R = km.pipes[r];
      const auto s = linearRoot(R, P_NOM, 0);
      CHECK(s && s->re > 0);
    }
  }
  // the rows from 60 Hz (where C's pipes are read) as they were tuned; the full range's below them
  const auto row = [](const TuneRow *t, size_t n, double x) { for (size_t i = 0; i < n; i++) if (t[i].x == x) return t[i].tune; return 0.0; };
  CHECK(row(TUNING_OPEN, std::size(TUNING_OPEN), 5.906891) == 1.0041209 && row(TUNING_STOPPED, std::size(TUNING_STOPPED), 5.906891) == 0.9951376);
  CHECK(TUNING_OPEN[0].x < std::log2(27.5) && TUNING_STOPPED[0].x < std::log2(27.5));
  CHECK(tuning(10, false) == TUNING_OPEN[0].tune && tuning(1e5, true) == TUNING_STOPPED[std::size(TUNING_STOPPED) - 1].tune);
}

TEST("packed: a key's pipes round-trip through the page's packed form (all the engine reads of them)") {
  const KeyModels a = keyModels(53, {0.8, 1.4, 0.2}, 1.03); // (cut for a tuning a little sharp)
  std::vector<double> buf(PACKED_MAX);
  const int n = packKeyModels(a, buf.data());
  CHECK(n <= PACKED_MAX);
  KeyModels b;
  CHECK(unpackKeyModels(buf.data(), n, b));
  CHECK(b.key == 53 && b.design == a.design && b.ratio == a.ratio && a.pipes[0].f == pipeFreq(53, 0) * 1.03);
  for (int r = 0; r < RANKS; r++) {
    const PipeModel &x = a.pipes[r], &y = b.pipes[r];
    CHECK(x.f == y.f && x.stopped == y.stopped && x.M == y.M && x.A == y.A && x.nModes == y.nModes);
    CHECK(x.geo.W == y.geo.W && x.geo.b == y.geo.b && x.geo.H == y.geo.H && x.geo.y0 == y.geo.y0 && x.geo.h == y.geo.h && x.geo.dd == y.geo.dd && x.geo.Sm == y.geo.Sm && x.geo.ul == y.geo.ul);
    for (int m = 0; m < x.nModes; m++) CHECK(x.modes[m].om == y.modes[m].om && x.modes[m].sigma == y.modes[m].sigma && x.modes[m].M == y.modes[m].M && x.modes[m].top == y.modes[m].top);
  }
  CHECK(!unpackKeyModels(buf.data(), n - 1, b));
}

TEST("engine: a key sounds its note on the Principal, Octave and Gedackt (±3 ¢), at 44.1 and 48 kHz") {
  for (double fs : {44100.0, 48000.0}) for (int r : {0, 1, 2}) for (int key : {KEY_LO, 60, KEY_HI}) {
    auto P = defaults();
    P[p::noise] = 0;
    P[p::principal] = r == 0; P[p::octave] = r == 1; P[p::gedackt] = r == 2;
    auto ep = std::make_unique<PipeEngine>(fs); // on the heap: it is too big for a WebAssembly stack
    PipeEngine &e = *ep;
    e.setParams(P.data());
    e.noteOn(key, 0.7); // with threads the key's pipes may not be voiced yet: the note waits for them
    CHECK(until(e, 1));
    const double sec = r == 2 || key < 48 ? 1.4 : 1.0;
    const auto L = render(e, (int)(sec * fs));
    const double f0 = pipeFreq(key, r), f = peakNear(L, f0, (int)((sec - 0.4) * fs), (int)(sec * fs), fs);
    CHECK(std::fabs(cents(f, f0)) < 3);
    double pk = 0;
    for (float v : L) pk = std::max(pk, (double)std::fabs(v));
    CHECK(pk > 0.01 && pk < 0.5);
  }
}

TEST("engine: past the manual, A0's Principal (slow to speak) and C8's Octave (run at 4×) sound their notes (±3 ¢) at 44.1 and 48 kHz, bounded") {
  for (double fs : {44100.0, 48000.0}) for (int key : {KEY_MIN, KEY_MAX}) {
    const int r = key == KEY_MIN ? 0 : 1;
    auto P = defaults();
    P[p::noise] = 0;
    P[p::principal] = r == 0; P[p::octave] = r == 1; P[p::gedackt] = 0;
    auto ep = std::make_unique<PipeEngine>(fs);
    PipeEngine &e = *ep;
    e.setParams(P.data());
    e.noteOn(key, 0.7);
    CHECK(until(e, 1));
    const double sec = key == KEY_MIN ? 4.5 : 0.8;
    const auto L = render(e, (int)(sec * fs));
    const double f0 = pipeFreq(key, r), f = peakNear(L, f0, (int)((sec - 0.6) * fs), (int)(sec * fs), fs);
    CHECK(std::fabs(cents(f, f0)) < 3);
    double pk = 0;
    for (float v : L) { CHECK(std::isfinite(v)); pk = std::max(pk, (double)std::fabs(v)); }
    CHECK(pk > 0.01 && pk < 2);
  }
}

TEST("engine: pitch bend warms or cools the organ's air: a sounding pipe follows, two semitones at the wheel's ends") {
  const double fs = 48000;
  for (int r : {0, 2}) for (int key : {KEY_LO, 60, KEY_HI}) for (double v : {1.0, -1.0}) {
    auto P = defaults();
    P[p::noise] = 0;
    P[p::principal] = r == 0; P[p::octave] = 0; P[p::gedackt] = r == 2;
    auto ep = std::make_unique<PipeEngine>(fs);
    PipeEngine &e = *ep;
    e.setParams(P.data());
    e.noteOn(key, 0.7);
    CHECK(until(e, 1));
    render(e, (int)(0.6 * fs));
    e.bend(v);
    const double sec = r == 2 || key < 48 ? 1.2 : 0.8;
    const auto L = render(e, (int)(sec * fs));
    const double f0 = pipeFreq(key, r) * std::pow(2.0, 2 * v / 12), f = peakNear(L, f0, (int)((sec - 0.4) * fs), (int)(sec * fs), fs);
    CHECK(std::fabs(cents(f, f0)) < 3);
  }
}

TEST("engine: a key's own bend (MPE) warms or cools the air in its pipes alone: a sounding pipe follows an octave either way, sounds as the wheel bent as far, and a key held beside it stays") {
  const double fs = 48000;
  const auto setup = [](std::vector<double> &P, int r) { P[p::noise] = 0; P[p::principal] = r == 0; P[p::octave] = 0; P[p::gedackt] = r == 2; };
  for (int r : {0, 2}) for (int key : {KEY_LO, 60, KEY_HI}) for (double st : {12.0, -12.0}) {
    const int other = key + 4;
    double f = 0, g[2];
    for (int bent = 0; bent < 2; bent++) { // the key held beside it against the same without the bend
      auto P = defaults();
      setup(P, r);
      auto ep = std::make_unique<PipeEngine>(fs);
      PipeEngine &e = *ep;
      e.configure(1, true);
      e.setParams(P.data());
      e.noteOn(key, 0.7);
      e.noteOn(other, 0.7);
      CHECK(until(e, 2));
      render(e, (int)(0.6 * fs));
      if (bent) e.noteBend(std::pow(2.0, st / 12), key);
      render(e, (int)((r == 2 || key < 48 ? 1.2 : 0.8) * fs));
      if (bent) f = e.byKey[key]->pipes[r].freq();
      g[bent] = e.byKey[other]->pipes[r].freq();
    }
    const double want = pipeFreq(key, r) * std::pow(2.0, st / 12);
    std::printf("       %s %d %+.0f: %.2f ¢ (the other key %.3f ¢)\n", r ? "G8" : "P8", key, st, cents(f, want), cents(g[1], g[0]));
    CHECK(std::fabs(cents(f, want)) < 6);
    CHECK(std::fabs(cents(g[1], g[0])) < 0.1);
  }
  for (int key : {48, 72}) for (double v : {1.0, -1.0}) { // the wheel's end and the key's own bend as far
    double f[2], level[2];
    for (int own = 0; own < 2; own++) {
      auto P = defaults();
      setup(P, 0);
      auto ep = std::make_unique<PipeEngine>(fs);
      PipeEngine &e = *ep;
      e.configure(1, true);
      e.setParams(P.data());
      e.noteOn(key, 0.7);
      CHECK(until(e, 1));
      render(e, (int)(0.6 * fs));
      if (own) e.noteBend(std::pow(2.0, 2 * v / 12), key); else e.bend(v);
      const auto L = render(e, (int)(0.8 * fs));
      f[own] = e.voices[0]->pipes[0].freq();
      double s = 0;
      for (int i = (int)(0.4 * fs); i < (int)(0.8 * fs); i++) s += (double)L[i] * L[i];
      level[own] = s;
    }
    CHECK(std::fabs(cents(f[1], f[0])) < 0.2);
    CHECK(std::fabs(std::sqrt(level[1] / level[0]) - 1) < 0.01);
  }
}

TEST("engine: a key's bend of 1 (MPE's reset) and a slide leave the sound bit-identical, the wheel moving too, in blocks of 128 or 1000") {
  for (double fs : {44100.0, 48000.0}) for (int block : {128, 1000}) {
    std::vector<float> out[2];
    for (int mpe = 0; mpe < 2; mpe++) {
      auto P = defaults();
      P[p::mixture] = 1; P[p::gedackt] = 1;
      auto ep = std::make_unique<PipeEngine>(fs);
      PipeEngine &e = *ep;
      e.setParams(P.data());
      const int keys[3] = {41, 60, 76};
      std::vector<float> L(block), R(block);
      // every key's pipes built first, so the notes start in the same block on both runs (with
      // threads, a note waits for its key's however long the build takes)
      for (int i = 0; i < 5000 && !(e.ready(41) && e.ready(60) && e.ready(76)); i++) { e.process(L.data(), R.data(), block); std::this_thread::sleep_for(std::chrono::milliseconds(1)); }
      CHECK(e.ready(41) && e.ready(60) && e.ready(76));
      for (int k : keys) { if (mpe) { e.noteBend(1, k); e.slide(NAN, k); } e.noteOn(k, 0.8); }
      CHECK(e.nVoices == 3);
      const int n = (int)(0.6 * fs / block);
      for (int b = 0; b < n; b++) {
        if (b == n / 2) { e.bend(-0.6); if (mpe) for (int k : keys) { e.noteBend(1, k); e.slide(NAN, k); } }
        e.process(L.data(), R.data(), block);
        out[mpe].insert(out[mpe].end(), L.begin(), L.end());
        out[mpe].insert(out[mpe].end(), R.begin(), R.end());
      }
    }
    CHECK(out[0] == out[1]);
  }
}

TEST("engine: every key's own bend swept across its octave each way (and past it) every block, with the wheel, on a chord of every stop at 44.1, 48 and 96 kHz, stays finite and bounded") {
  for (double fs : {44100.0, 48000.0, 96000.0}) {
    auto P = defaults();
    P[p::octave] = 1; P[p::gedackt] = 1; P[p::mixture] = 1; P[p::fullRange] = 1;
    auto ep = std::make_unique<PipeEngine>(fs);
    PipeEngine &e = *ep;
    e.setParams(P.data());
    const int keys[6] = {KEY_MIN, KEY_LO, 55, 67, KEY_HI, KEY_MAX};
    for (int k : keys) e.noteOn(k, 1);
    CHECK(until(e, 6));
    std::vector<float> L(128), R(128);
    double pk = 0;
    bool finite = true;
    const int blocks = (int)(1.2 * fs / 128);
    for (int b = 0; b < blocks; b++) {
      const double t = b * 128 / fs;
      for (int j = 0; j < 6; j++) e.noteBend(std::pow(2.0, 14 * std::sin(TAU * (1.5 + 0.4 * j) * t + j) / 12), keys[j]);
      if (b % 16 == 0) e.bend(std::sin(TAU * 0.7 * t));
      if (b == blocks / 2) for (int k : keys) e.noteOff(k, -1);
      e.process(L.data(), R.data(), 128);
      for (int i = 0; i < 128; i++) { finite = finite && std::isfinite(L[i]) && std::isfinite(R[i]); pk = std::max(pk, (double)std::fabs(L[i])); }
    }
    std::printf("       %.1f kHz: peak %.2f\n", fs / 1000, pk);
    CHECK(finite);
    CHECK(pk < 4);
  }
}

TEST("engine: a held key keeps its pipes while the voicing changes; pressed again it is re-voiced, the old pipes fading") {
  const double fs = 48000;
  auto P = defaults();
  auto ep = std::make_unique<PipeEngine>(fs);
  PipeEngine &e = *ep;
  e.setParams(P.data());
  e.noteOn(60, 0.7);
  if (!until(e, 1)) { CHECK(false); return; }
  const KeyModels *first = e.voices[0]->models;
  P[p::cutup] = 1.4;
  e.setParams(P.data());
  for (int i = 0; i < 20; i++) { render(e, 128); std::this_thread::sleep_for(std::chrono::milliseconds(2)); }
  CHECK(e.nVoices == 1 && e.voices[0]->models == first && first->design.cutup == 1);
  e.noteOn(60, 0.7);
  until(e, 2);
  CHECK(e.nVoices == 2 && e.voices[0]->fading && e.voices[1]->models->design.cutup == 1.4 && e.byKey[60] == e.voices[1]);
  render(e, (int)(0.4 * fs)); // the old voice has faded and let go of its pipes
  CHECK(e.nVoices == 1 && e.voices[0]->models->design.cutup == 1.4);
  e.noteOff(60, -1);
  render(e, (int)(2.5 * fs));
  CHECK(e.nVoices == 0 && e.voiceCount() == 0);
}

TEST("engine: the views' messages: the focused pipe's traces in pieces, then the wind and the pipe") {
  const double fs = 48000;
  auto P = defaults();
  SpscQueue<Message> q(8192);
  auto ep = std::make_unique<PipeEngine>(fs);
  PipeEngine &e = *ep;
  e.messages = &q;
  e.setParams(P.data());
  e.noteOn(64, 0.7);
  until(e, 1);
  render(e, (int)(0.3 * fs));
  Message m;
  int states = 0, pieces = 0, last = 0;
  bool good = true;
  while (q.pop(m)) {
    if (m.type == msg::state) { states++; good = good && m.key == 64 && m.count == 21 && last == 36; last = 0; }
    else { pieces++; last++; good = good && m.type >= msg::v && m.type <= msg::qin && m.key == 64; }
  }
  CHECK(good && states > 3 && pieces == 36 * states);
  // the last state: chest pressure near the bellows', one pipe, the Principal at e¹'s pitch
  CHECK(std::fabs(m.values[0] - 700) < 50 && m.values[2] > 690 && m.values[4] == 1 && m.values[6] == 0);
  CHECK(std::fabs(m.values[7] - keyFreq(64)) < 0.01 && m.values[15] > 20 && m.values[19] == PipeEngine::TRACE);
}

TEST("CPU: ten keys at 48 kHz (Principal 8′; then with Octave 4′ and Gedackt 8′, 30 pipes) take a small part of a core") {
  if (std::getenv("CI")) { std::printf("       (timing; skipped on CI)\n"); return; }
  const double fs = 48000;
  for (int stops = 1; stops <= 3; stops += 2) {
    auto P = defaults();
    P[p::octave] = stops == 3; P[p::gedackt] = stops == 3;
    auto ep = std::make_unique<PipeEngine>(fs);
    PipeEngine &e = *ep;
    e.setParams(P.data());
    for (int k : {48, 52, 55, 60, 64, 67, 71, 72, 76, 79}) e.noteOn(k, 0.8);
    until(e, 10);
    std::vector<float> L(128), R(128);
    for (int b = 0; b < (int)(0.5 * fs / 128); b++) e.process(L.data(), R.data(), 128); // the pipes speak
    const auto t0 = std::chrono::steady_clock::now();
    const int blocks = (int)(4 * fs / 128);
    for (int b = 0; b < blocks; b++) e.process(L.data(), R.data(), 128);
    const double share = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count() / 4;
    std::printf("       10 keys, %d pipes: %.2f %% of a core\n", e.voiceCount(), 100 * share);
    CHECK(e.voiceCount() == 10 * stops);
    CHECK(share < (stops == 1 ? 0.15 : 0.3));
  }
  // and a key's six pipes, voiced off the audio thread
  const auto t1 = std::chrono::steady_clock::now();
  for (int k = KEY_LO; k <= KEY_HI; k++) keyModels(k, {1.3, 1, 0.8});
  std::printf("       a key's pipes: %.2f ms to voice\n", 1000 * std::chrono::duration<double>(std::chrono::steady_clock::now() - t1).count() / (KEY_HI - KEY_LO + 1));
}

int main() { return check::run(); }
