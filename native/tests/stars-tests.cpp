// stars-tests.cpp — the Star Keyboard in C++: V8's tan, log1p, log2 and log10, every key's star
// and the engine's sound against the WebAssembly's to the last bit, a note that waits for its star
// to be built (forte/background.h), the views' messages, a flood of notes, any block length, and
// ten stars within the CPU budget. The physics tests are the JavaScript suite's, run on the
// WebAssembly (node test/stars-tests.mjs).

#include <chrono>
#include <cmath>
#include <cstdlib>
#include <memory>
#include <thread>
#include <vector>

#include "check.h"
#include "forte/fdlibm.h"
#include "forte/queue.h"
#include "stars-engine.h"

using namespace forte;
using namespace forte::stars;

static std::vector<double> defaults() {
  std::vector<double> P(p::count);
  for (int i = 0; i < p::count; i++) P[i] = kParams[i].def;
  return P;
}
// wait (giving the worker time) until a key's star is built
static bool waitFor(StarEngine &e, int key) {
  for (int i = 0; i < 4000 && !e.ready(key); i++) std::this_thread::sleep_for(std::chrono::milliseconds(1));
  return e.ready(key);
}
static bool render(StarEngine &e, double sec, int block = 128, double *peak = nullptr) {
  std::vector<float> L(block), R(block);
  bool finite = true;
  for (int s = 0; s < (int)(sec * e.fs); s += block) {
    e.process(L.data(), R.data(), block);
    for (int i = 0; i < block; i++) {
      finite = finite && std::isfinite(L[i]) && std::isfinite(R[i]);
      if (peak) *peak = std::max({*peak, (double)std::fabs(L[i]), (double)std::fabs(R[i])});
    }
  }
  return finite;
}

// What V8 gives (Node 22): x, Math.tan(x), Math.log1p(|x|), Math.log2(|x|), Math.log10(|x|)
static const double MATH[][5] = {
  {0.29999999999999999, 0.30933624960962325, 0.26236426446749106, -1.7369655941662063, -0.52287874528033762},
  {1.1000000000000001, 1.9647596572486523, 0.74193734472937733, 0.13750352374993502, 0.041392685158225070},
  {2.7000000000000002, -0.47272762910303728, 1.3083328196501789, 1.4329594072761063, 0.43136376415898736},
  {-4.2000000000000002, -1.7777797745088417, 1.6486586255873816, 2.0703893278913981, 0.62324929039790045},
  {13.369999999999999, 1.0371437355220769, 2.6651427000909336, 3.7409275603186281, 1.1261314072619844},
  {61.500000000000000, -4.1051415023203797, 4.1351665567423561, 5.9425145053392399, 1.7888751157754168},
  {0.000010000000000000001, 0.000010000000000333334, 0.0000099999500003333319, -16.609640474436812, -5},
  {0.78500000000000003, 0.99920399010504268, 0.57941841523160242, -0.34923544088309766, -0.10513034325474745},
  {1000, 1.4703241557027185, 6.9087547793152204, 9.9657842846620870, 3},
};
TEST("stars: V8's tan, log1p, log2 and log10 (fdlibm), to the last bit") {
  for (const auto &v : MATH) {
    const double a = std::fabs(v[0]);
    CHECK(fdlibm::tan(v[0]) == v[1] && fdlibm::log1p(a) == v[2] && fdlibm::log2(a) == v[3] && fdlibm::log10(a) == v[4]);
  }
  CHECK(fdlibm::log10(100) == 2 && fdlibm::log2(0.25) == -2 && fdlibm::log1p(0) == 0 && fdlibm::tan(0) == 0);
}

// What the WebAssembly model gives (stars/wasm, its own build of the same C++): family, mass, speed-up, key; N, f[0], f[N−1], Σ p·f, the heard
// pitch, T_eff and R of the star
struct StarVector { int family; double mass, speedup; int key, N; double f0, fN, pf, pitch, T, R; };
static const StarVector STARS[] = {
  {0, 1, 510700, 36, 340, 31.89096363770278, 97.49611003400705, 327.58957428480784, 65.40639027729227, 4810.654617693486, 5.106299515593207},
  {0, 1, 510700, 60, 239, 143.9400026347757, 382.4626011031654, 1335.1960539659246, 261.62556116905165, 4955.0761582504665, 2.5392195432095206},
  {0, 1, 510700, 91, 224, 1035.7898213360465, 2138.6913310473165, 7942.066576683178, 1567.9816438571993, 5777.012859183886, 1.000018078766733},
  {0, 1.45, 777000, 50, 340, 72.26709059833325, 218.92378401424443, 752.4141132150677, 146.83238142885256, 5070.697455433069, 4.998519697898186},
  {0, 0.9, 350000, 96, 260, 1374.130133293241, 2818.426696636993, 10620.660322625894, 2093.004373608916, 4240.501447676193, 0.6437515646408076},
  {1, 1, 510700, 57, 17, 220, 305.89702483247964, 329.89667773640497, 220, 7500, 1.0606395843646286},
};
TEST("stars: every key's star (the track's tuning, mixed modes, δ Scuti) is the page's WebAssembly's, to the last bit") {
  for (const StarVector &v : STARS) {
    const Star d = keyStar(v.key, {v.family, v.mass, v.speedup});
    double pf = 0;
    for (int i = 0; i < d.N; i++) pf += d.p[i] * d.f[i];
    CHECK(d.N == v.N && d.f[0] == v.f0 && d.f[d.N - 1] == v.fN && pf == v.pf && d.pitch == v.pitch && d.star.T == v.T && d.star.R == v.R);
  }
}

// What the WebAssembly engine plays (48 kHz, 128-sample blocks): C3 at 0.8 and G4 at 0.6; the pedal at block
// 60, C3 up at 80; rotation × 12 and damping × 2 at 100; aftertouch 0.5 on G4 at 150; pedal and G4
// up at 200. Every 997th sample of L and R, and Σ|L| + |R| over 375 blocks.
static const double SUM = 2601.0546833385793;
static const double SAMPLES[] = {
  0.0052242944948375225, 0.0033970712684094906, -0.0010713584488257766, -0.001515423646196723, 0.031170397996902466, 0.0312870591878891, -0.0018067099153995514, -0.004709860775619745, 0.016436824575066566, 0.016840379685163498, -0.04507595673203468, -0.03630036488175392, 0.04788195714354515, 0.039311353117227554, -0.010344158858060837, -0.009385189972817898, -0.0012012266088277102, 0.0040496885776519775, -0.0656961128115654, -0.0474386066198349, -0.03459020331501961, -0.019901316612958908, 0.0021560199093073606, 0.0005303312209434807, 0.0033200085163116455, 0.0005268977838568389, -0.01171776745468378, -0.012245320715010166, 0.024065695703029633, 0.01927216909825802, 0.017231976613402367, 0.010627181269228458, -0.024868594482541084, -0.025079209357500076, -0.02358466573059559, -0.029193146154284477, -0.05651849880814552, -0.035109151154756546, 0.006610265467315912, 0.00835330504924059, 0.015502022579312325, 0.00529378280043602, -0.043640539050102234, -0.032230276614427567, -0.011754226870834827, -0.014670508913695812, 0.012794412672519684, -0.012843302451074123, -0.028391622006893158, -0.02884182147681713, 0.021442627534270287, 0.004309362266212702, 0.011437921784818172, -0.002375186188146472, -0.04820210114121437, -0.034891191869974136, 0.023297084495425224, 0.009103982709348202, 0.033032335340976715, 0.013006326742470264, -0.05159970745444298, -0.048447176814079285, 0.017427664250135422, -0.0010012334678322077, 0.004579390864819288, -0.002642768668010831, -0.008855680003762245, -0.010418323799967766, -0.04876990616321564, -0.047397907823324203, -0.0344143807888031, -0.02426198311150074, -0.03699485957622528, -0.0356062687933445, 0.07224253565073013, 0.05592072382569313, -0.04339670017361641, -0.03283470869064331, -0.025303173810243607, -0.010920069180428982, -0.03296629339456558, -0.028437325730919838, -0.035810474306344986, -0.02174394205212593, -0.0017805906245484948, -0.010553348809480667, -0.06317570805549622, -0.035622917115688324, 0.03155941888689995, 0.018654152750968933, 0.04686037451028824, 0.0425405390560627, 0.019814901053905487, 0.007314634509384632, 0.007874895818531513, 0.003870580578222871, -0.016866536810994148, -0.00997574720531702,
};
TEST("stars: the engine plays what the page's WebAssembly plays, sample for sample (its seeded convection, flare and warm-up)") {
  auto e = std::make_unique<StarEngine>(48000);
  auto P = defaults();
  e->setParams(P.data());
  CHECK(waitFor(*e, 48) && waitFor(*e, 67)); // the page sends its stars; here the worker builds them
  std::vector<float> L(128), R(128);
  std::vector<double> got;
  double sum = 0;
  for (int b = 0; b < 375; b++) {
    if (b == 0) { e->noteOn(48, 0.8); e->noteOn(67, 0.6); }
    if (b == 60) e->setSustain(true);
    if (b == 80) e->noteOff(48, -1);
    if (b == 100) { auto Q = P; Q[p::spin] = 12; Q[p::damping] = 2; e->setParams(Q.data()); }
    if (b == 150) e->pressure(0.5, 67);
    if (b == 200) { e->setSustain(false); e->noteOff(67, -1); }
    e->process(L.data(), R.data(), 128);
    for (int i = 0; i < 128; i++) { sum += std::fabs((double)L[i]) + std::fabs((double)R[i]); if ((b * 128 + i) % 997 == 0) { got.push_back(L[i]); got.push_back(R[i]); } }
  }
  CHECK(got.size() == std::size(SAMPLES));
  int same = 0;
  for (size_t i = 0; i < got.size() && i < std::size(SAMPLES); i++) same += got[i] == SAMPLES[i];
  CHECK(same == (int)std::size(SAMPLES));
  CHECK(sum == SUM);
}

TEST("stars: a note waits for its star to be built; a new mass builds every key again, and a key pressed again plays the new star while the old one fades") {
  auto e = std::make_unique<StarEngine>(48000);
  auto P = defaults();
  e->setParams(P.data());
  e->noteOn(40, 0.8); // a red giant: some milliseconds
  for (int i = 0; i < 4000 && e->voiceCount() < 1; i++) { render(*e, 128 / 48000.0); std::this_thread::sleep_for(std::chrono::milliseconds(1)); }
  CHECK(e->voiceCount() == 1 && e->byKey[40] && e->byKey[40]->held);
  P[p::mass] = 1.5;
  e->setParams(P.data());
  CHECK(waitFor(*e, 40));
  const StarEngine::Voice *old = e->byKey[40];
  const int N = old->N;
  e->noteOn(40, 0.8);
  CHECK(e->voiceCount() == 2 && old->fading && e->byKey[40] != old && e->byKey[40]->N != N);
  render(*e, 0.2);
  CHECK(e->voiceCount() == 1);
}

TEST("stars: the views' messages: every 0.06 s the focus star's amplitudes in parts of 30, its summary last") {
  auto e = std::make_unique<StarEngine>(48000);
  SpscQueue<Message> q(1024);
  e->messages = &q;
  auto P = defaults();
  e->setParams(P.data());
  CHECK(waitFor(*e, 60));
  e->noteOn(60, 0.7);
  render(*e, 0.5);
  Message m;
  int parts = 0, sums = 0, N = 0, next = 0;
  bool ordered = true;
  while (q.pop(m)) {
    if (m.type == msg::ampsPart) { ordered = ordered && m.key == next; next += m.count; parts++; }
    else if (m.type == msg::amps) {
      N = (int)m.values[0];
      ordered = ordered && next == N && m.key == 60 && m.values[1] > 0 && m.values[2] == 1 && m.values[3] == 0;
      next = 0; sums++;
    }
  }
  CHECK(N == e->byKey[60]->N && ordered);
  CHECK(sums >= 7 && sums <= 9 && parts == sums * ((N + 29) / 30));
}

TEST("stars: a flood of notes stays within the pool; then each note fades the quietest older star until 14 sound; aftertouch drives harder; Panic fades every star") {
  auto e = std::make_unique<StarEngine>(48000);
  auto P = defaults();
  P[p::damping] = 10;
  e->setParams(P.data());
  for (int k = KEY_LO; k <= KEY_HI; k++) CHECK(waitFor(*e, k));
  for (int round = 0; round < 3; round++)
    for (int k = KEY_LO; k <= KEY_HI; k++) { e->noteOn(k, 0.6); if (k % 4 == 0) render(*e, 128 / 48000.0); }
  CHECK(e->voiceCount() <= StarEngine::POOL);
  CHECK(render(*e, 0.3));
  const auto live = [&] { int n = 0; for (int i = 0; i < e->voiceCount(); i++) n += !e->voices[i]->fading; return n; };
  CHECK(live() > 14); // all pressed within 50 ms of each other: none could be stolen
  for (int i = 0, k = KEY_LO; i < 200 && live() > 14; i++, k = k == KEY_HI ? KEY_LO : k + 1)
    if (e->byKey[k] && !e->byKey[k]->fading) { e->noteOn(k, 0.6); render(*e, 0.06); } // (a star just pressed is not stolen)
  CHECK(live() == 14);
  e->pressure(1, -1);
  for (int i = 0; i < e->voiceCount(); i++) CHECK(e->voices[i]->pressure == 2);
  e->allNotesOff();
  render(*e, 0.1);
  CHECK(e->voiceCount() == 0);
}

TEST("stars: any block length (1 to 4096 samples) at 44.1 to 192 kHz plays without NaN, at a level near the 128-sample one") {
  for (double fs : {44100.0, 96000.0, 192000.0}) {
    double ref = 0;
    for (int block : {128, 1, 37, 1024, 4096}) {
      auto e = std::make_unique<StarEngine>(fs);
      auto P = defaults();
      e->setParams(P.data());
      CHECK(waitFor(*e, 72));
      e->noteOn(72, 1);
      double peak = 0;
      CHECK(render(*e, 0.4, block, &peak));
      if (block == 128) ref = peak;
      CHECK(peak > 0.5 * ref && peak < 2 * ref);
    }
  }
}

static double cpu(const std::vector<int> &keys) {
  const double fs = 48000;
  auto e = std::make_unique<StarEngine>(fs);
  auto P = defaults();
  e->setParams(P.data());
  for (int k : keys) waitFor(*e, k);
  for (int k : keys) e->noteOn(k, 0.8);
  std::vector<float> L(128), R(128);
  for (int b = 0; b < 40; b++) e->process(L.data(), R.data(), 128);
  const auto t0 = std::chrono::steady_clock::now();
  const int blocks = (int)(4 * fs / 128);
  for (int b = 0; b < blocks; b++) e->process(L.data(), R.data(), 128);
  return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count() / 4;
}
TEST("CPU: ten stars across the keyboard, and ten red giants (the most modes), held and driven at 48 kHz, take a small part of a core") {
  if (std::getenv("CI")) { std::printf("       (timing; skipped on CI)\n"); return; }
  const double a = cpu({36, 42, 48, 54, 60, 66, 72, 78, 84, 90}), b = cpu({36, 37, 38, 39, 40, 41, 42, 43, 44, 45});
  std::printf("       across the keyboard %.1f %% of a core; red giants %.1f %%\n", 100 * a, 100 * b);
  CHECK(a < 0.2 && b < 0.25);
}

int main() { return check::run(); }
