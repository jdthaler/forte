// idle-tests.cpp — an instrument let go falls silent, and costs nothing while it is. One program an
// instrument (forte_<slug>_idle_tests, tests/CMakeLists.txt): at its default settings a chord over the
// whole compass is held, let go, and followed by a minute of silence. By then
//   - nothing grows, and what is left has no offset: a loop whose gain passes 1 at any frequency, zero
//     too, is inaudible for minutes and then drowns the instrument (issue 394);
//   - nothing decays on into subnormal numbers, which WebAssembly cannot flush to zero and which made
//     idle instruments cost ten times what playing them did (forte/settle.h). The processor says so
//     itself, on x86: a flag for any arithmetic on one.
// "all" as an argument does the same for every preset, printing where the subnormals were.
#include <algorithm>
#include <chrono>
#include <cstring>
#include <memory>
#include <thread>

#include "check.h"
#include "forte/instrument.h"

#if defined(__SSE2__) || defined(_M_X64)
#include <immintrin.h>
#define HAS_FLAG 1
#endif

const forte::InstrumentInfo &forte_instrument();

namespace {
constexpr double FS = 48000;
constexpr int N = 128;

struct Idle { double loudest = 0, early = 0, late = 0, mean = 0, slowUntil = -1; bool slowAtEnd = false; };

Idle idle(int preset, double secs) {
  const forte::InstrumentInfo &I = forte_instrument();
  const std::unique_ptr<forte::Engine> e(I.create(FS));
  std::vector<double> P(I.paramCount);
  for (int i = 0; i < I.paramCount; i++) P[i] = I.params[i].def;
  if (preset >= 0) for (int j = 0; j < I.presets[preset].count; j++) P[I.presets[preset].values[j].param] = I.presets[preset].values[j].value;
  e->setParams(P.data());
  float L[N], R[N];
  Idle r;
  double sum = 0;
  const auto run = [&](double s, double &most) {
    for (double t = 0; t < s; t += N / FS) {
      e->process(L, R, N);
      for (int i = 0; i < N; i++) { most = std::max({most, std::fabs((double)L[i]), std::fabs((double)R[i])}); sum += L[i]; }
    }
  };
  // engines build their keys on another thread, so time passes here too
  const auto wait = [] { std::this_thread::sleep_for(std::chrono::milliseconds(200)); };
  const int lo = I.compass >= 0 ? I.compassLo : I.keyLo, hi = I.compass >= 0 ? I.compassHi : I.keyHi;
  run(0.01, r.loudest); wait();
  for (int k = lo; k <= hi; k += 5) e->noteOn(k, 0.8);
  run(0.05, r.loudest); wait();
  run(0.6, r.loudest);
  for (int k = lo; k <= hi; k += 5) e->noteOff(k, 0.5);
  const auto silence = [&](double from, double to, double &most) {
    for (double t = from; t < to; t += N / FS) {
#ifdef HAS_FLAG
      _mm_setcsr(_mm_getcsr() & ~0x3fu);
      run(N / FS / 2, most);
      if (_mm_getcsr() & _MM_EXCEPT_DENORM) { r.slowUntil = t; r.slowAtEnd = t > secs - 3; }
#else
      run(N / FS / 2, most);
#endif
    }
  };
  silence(0, 5, r.early);
  double between = 0;
  silence(5, secs - 3, between);
  sum = 0;
  silence(secs - 3, secs, r.late);
  r.mean = sum / (3 * FS);
  return r;
}
} // namespace

TEST("a minute after its notes, nothing has grown and no offset is left") {
  const Idle r = idle(-1, 60);
  std::printf("       loudest %.2g, first 5 s of the release %.2g, a minute on %.2g (mean %.2g)\n", r.loudest, r.early, r.late, r.mean);
  CHECK(r.late <= std::max(1e-3, r.loudest));
  CHECK(std::fabs(r.mean) < 1e-4);
#ifdef HAS_FLAG
  if (r.slowUntil >= 0) std::printf("       subnormal numbers until %.1f s\n", r.slowUntil);
  CHECK(!r.slowAtEnd);
#endif
}

int main(int argc, char **argv) {
  if (argc > 1 && !std::strcmp(argv[1], "all")) {
    const forte::InstrumentInfo &I = forte_instrument();
    for (int i = 0; i < I.presetCount; i++) {
      const Idle r = idle(i, 60);
      const bool bad = r.slowAtEnd || std::fabs(r.mean) > 1e-4 || r.late > std::max(1e-3, r.loudest);
      std::printf("%s %-14s %-50.50s a minute on %.2g (mean %.2g), subnormal until %.1f s\n", bad ? "FAIL" : "ok  ", I.slug, I.presets[i].name, r.late, r.mean, r.slowUntil);
      if (bad) check::failed()++;
    }
    return check::failed() ? 1 : 0;
  }
  return check::run();
}
