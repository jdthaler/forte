// cristal-model.cpp — the cristal Baschet's physics (cristal-model.h).

#include "cristal-model.h"

#include <algorithm>
#include <limits>
#include <vector>

#include "cristal-tuning.h"
#include "forte/linalg.h"

namespace forte::cristal {

constexpr double PI = std::numbers::pi;

double tuningWeight(int key) { return 0.01 * std::pow(2.0, (60 - key) / (key < 60 ? 24.0 : 12.0)); }

// A beam held at both ends: cos βL cosh βL = 1, whose first root is βL = 4.7300407.
double secondShaft(double len, double f) {
  return f * 8 * PI * len * len / (4.7300407449 * 4.7300407449 * cSteel());
}

// Hermite beam elements (x, θ at each node): the stem from the collector (node 0, clamped) to the
// block, and the second shaft beside it. Neither stretches, so the block moves only sideways, one x
// for both tops, and bends between them. The rod and its weight sit on the stem's node at h: their
// mass on its x, the rod's turning and bending on its θ (it is clamped by its end). A mode's pull
// on the collector is the reaction at the two feet, the rows of K − ω²M for the feet's x.
int stemModes(const Build &b, double zeta, Mode *out, int max, int elements) {
  const int NE = elements, NS = std::max(2, elements / 3), n1 = std::clamp((int)std::lround(NE * b.height), 1, NE - 1), n2 = NE - n1;
  const int S = 2 * NE, G = S + 2 * (NS - 1) + 1, N = G + 1; // the stem's nodes 1…NE, the second shaft's inner ones and its top's θ, then (G) the rod's bending
  const double s = b.len * b.height; // the rod's height: a node, with n1 elements below it and n2 above
  Matrix K = Matrix::Zero(N, N), M = Matrix::Zero(N, N);
  Vector fk = Vector::Zero(N), fm = Vector::Zero(N); // the feet's rows
  const int TOP = 2 * (NE - 1);                      // the tops' shared x (the stem's top θ is TOP + 1)
  const auto beam = [&](double l, double EI, double rA, std::array<int, 4> id, bool foot) {
    const double l2 = l * l, ks = EI / (l2 * l), ms = (rA * l) / 420;
    const double k[4][4] = {{12, 6 * l, -12, 6 * l}, {6 * l, 4 * l2, -6 * l, 2 * l2}, {-12, -6 * l, 12, -6 * l}, {6 * l, 2 * l2, -6 * l, 4 * l2}};
    const double m[4][4] = {{156, 22 * l, 54, -13 * l}, {22 * l, 4 * l2, 13 * l, -3 * l2}, {54, 13 * l, 156, -22 * l}, {-13 * l, -3 * l2, -22 * l, 4 * l2}};
    for (int c = 0; c < 4; c++) {
      if (id[c] < 0) continue;
      for (int a = 0; a < 4; a++) if (id[a] >= 0) { K(id[a], id[c]) += ks * k[a][c]; M(id[a], id[c]) += ms * m[a][c]; }
      if (foot) { fk(id[c]) += ks * k[0][c]; fm(id[c]) += ms * m[0][c]; }
    }
  };
  const auto area = [](double d) { return PI * d * d / 4; };
  const auto EI = [](double d) { return E_STEEL * PI * std::pow(d, 4) / 64; };
  const auto z = [&](int i) { return i <= n1 ? (s * i) / n1 : s + ((b.len - s) * (i - n1)) / n2; };
  for (int i = 0; i < NE; i++) beam(z(i + 1) - z(i), EI(STEM_D), RHO_STEEL * area(STEM_D), {2 * i - 2, i ? 2 * i - 1 : -1, 2 * i, 2 * i + 1}, i == 0);
  for (int i = 0; i < NS; i++) {
    const bool last = i == NS - 1;
    beam(b.len / NS, EI(b.second), RHO_STEEL * area(b.second), {i ? S + 2 * i - 2 : -1, i ? S + 2 * i - 1 : -1, last ? TOP : S + 2 * i, last ? G - 1 : S + 2 * i + 1}, i == 0);
  }
  const Matrix second = [&] { Matrix m = M; for (int i = 0; i < S; i++) for (int j = 0; j < S; j++) m(i, j) = 0; return m; }();
  M(TOP, TOP) += RHO_STEEL * BLOCK_W * b.block * BLOCK_L;
  beam(SPAN, E_STEEL * BLOCK_W * std::pow(b.block, 3) / 12, RHO_STEEL * BLOCK_W * b.block, {-1, TOP + 1, -1, G - 1}, false);
  const int tip = 2 * n1 - 2;
  M(tip, tip) += ROD_M + b.weight;
  M(tip + 1, tip + 1) += ROD_TURN * ROD_TURN; M(tip + 1, G) = M(G, tip + 1) = ROD_TURN; M(G, G) = 1;
  K(G, G) = std::pow(2 * PI * ROD_F, 2);
  const auto eig = genEig(K, M);
  if (!eig) return 0;
  int c = 0;
  bool shaft = false; // the second shaft's first bending is always kept: it sits by the note's octave
  for (int i = 0; i < N && c < max; i++) {
    const double om2 = std::max(1.0, eig->lambda(i)), f = std::sqrt(om2) / (2 * PI);
    if (f > 16000) break;
    const auto x = eig->X.col(i);
    const double t = x(tip), r = fk.dot(x) - om2 * fm.dot(x), own = x.dot(second * x);
    // (these shares, signed, add up to −1: the feet carry all of the finger's steady pull)
    if (std::fabs(t * r) / om2 < 2e-3 && (shaft || own < 0.5)) continue;
    shaft |= own >= 0.5;
    const double turn = ROD_TURN * x(tip + 1) + x(G); // (ROD_TURN² θ² + 2 ROD_TURN θ g + g², the rod's about its clamp)
    out[c++] = {f, zeta, t, r, own, turn * turn};
  }
  return c;
}

// Whether mode `main` holds the note against the others under the finger.
// Once the finger presses well past the thresholds, as it does to play, a mode grows as tip² (one
// over its mass at the finger); but a slower mode sticks for longer in each cycle and takes over
// more readily, most of all an octave below, where every other slip of the note feeds it.
// (And it must swing the rod, not only rock it: a quarter of the swing free of the stem, 1/mass.)
// How well it holds it: 1 or more, it does.
static double holds(const Mode *m, int n, int main, double mass) {
  const double t = m[main].tip * m[main].tip;
  double by = 4 * t * mass;
  for (int i = 0; i < n; i++) {
    if (i == main) continue;
    const double need = i > main ? 1.2 : std::fabs(m[main].f / m[i].f - 2) < 0.12 ? 3 : 1.6;
    by = std::min(by, t / (need * m[i].tip * m[i].tip));
  }
  return by;
}

// Cut the stem (s.height and s.weight given) so that the mode the finger drives most is at `target`:
// f ∝ len^(−3/2) near enough, so len ← len (f/target)^(2/3) converges in a few steps, the second
// shaft made to stay at SECOND times the note. (A few steps in, the mode nearest the target is kept,
// or two alike would take turns.)
static bool cut(Stem &s, double target, double zeta, int elements) {
  for (int it = 0; it < 60; it++) {
    s.second = secondShaft(s.len, SECOND * target);
    s.count = stemModes({s.len, s.height, s.weight, s.second}, zeta, s.modes.data(), MODES, elements);
    if (!s.count) return false;
    const auto better = [&](const Mode &a, const Mode &b) { return it < 8 ? a.tip * a.tip > b.tip * b.tip : std::fabs(std::log(a.f / target)) < std::fabs(std::log(b.f / target)); };
    s.main = 0;
    for (int i = 1; i < s.count; i++) if (better(s.modes[i], s.modes[s.main])) s.main = i;
    const double r = s.modes[s.main].f / target;
    if (std::fabs(r - 1) < (elements < ELEMENTS ? 1e-6 : 1e-11)) return true;
    s.len *= std::pow(r, it < 30 ? 2.0 / 3 : 1.0 / 3); // (halved steps if it has not settled)
  }
  return false;
}

// A key's stem, cut to its pitch. With the rod low on the stem, a stem cut for the middle notes can
// have two modes the finger drives alike, and the rod then sounds whichever wins, not the note. So,
// as a maker would, try a heavier tuning weight on a shorter stem, or a lighter one on a longer, and
// then the rod a little higher up, until one mode holds the note (searched on a coarser stem, a tenth of the work).
Stem stem(int key, const StemParams &P) {
  Stem s;
  s.key = key;
  s.f0 = 440 * std::pow(2.0, (key - 69) / 12.0) * P.ratio;
  // cut sharp by as much as the rod sounds flat at the reference touch (cristal-tuning.h, CUT)
  const double target = s.f0 * std::pow(2.0, (key >= KEY_MIN && key <= KEY_MAX ? CUT[key - KEY_MIN] : 0) / 1200.0);
  const double EI = E_STEEL * PI * std::pow(STEM_D, 4) / 64;
  const auto start = [&](double h, double w) {
    s.height = h; s.weight = w * tuningWeight(key);
    s.len = std::cbrt((192 * EI) / (std::pow(2 * PI * target, 2) * (ROD_M + s.weight)));
  };
  double best = 0, bh = 0.5, bw = 1;
  for (double h = P.height; best < 1; h = std::min(0.5, h + 0.02)) {
    for (const double w : {1.0, 1.5, 2.25, 3.4, 0.5, 0.1}) {
      start(h, w);
      const double by = cut(s, target, P.loss, ELEMENTS / 2) ? holds(s.modes.data(), s.count, s.main, ROD_M + s.weight) : 0;
      if (by > best) best = by, bh = h, bw = w;
      if (best >= 1) break;
    }
    if (h >= 0.5) break;
  }
  start(bh, bw); // (the best there was, where none holds it)
  cut(s, target, P.loss, ELEMENTS);
  // FLESH at half the rod's length against its moment of inertia, 1/s
  const double rate = FLESH * (ROD_L * ROD_L / 4) / (ROD_TURN * ROD_TURN);
  for (int i = 0; i < s.count; i++) if (i != s.main) s.modes[i].zeta = std::min(0.5, OTHER_LOSS * P.loss + rate * s.modes[i].rock / (4 * PI * s.modes[i].f));
  // the order the Quality keeps them in
  int shaft = -1;
  for (int i = 0; i < s.count && shaft < 0; i++) if (i != s.main && s.modes[i].second >= 0.5) shaft = i; // (its first bending)
  for (int i = 0; i < s.count; i++) s.rank[i] = i;
  const auto weigh = [&](int i) { return i == s.main ? 1e30 : i == shaft ? 1e20 : std::fabs(s.modes[i].tip * s.modes[i].col); };
  std::sort(s.rank.begin(), s.rank.begin() + s.count, [&](int a, int b) { return weigh(a) > weigh(b); });
  return s;
}

Friction friction(double wet) {
  const double w = std::clamp(wet, 0.0, 1.0), dry = std::clamp((0.6 - w) / 0.6, 0.0, 1.0);
  const double dmu = 0.05 + 1.65 * (w / 0.85) * (w / 0.85); // 1.7 at the default 85 %: μs = 2
  return {0.3 + dmu, 0.3, 0.02, 0.02 * (1 + 5 * dry)};
}

double threshold(const Mode &m, double uf, const Friction &f) {
  const double dmu = f.mus - f.mud;
  if (!(dmu > 0)) return std::numeric_limits<double>::infinity();
  const double mass = 1 / (m.tip * m.tip), x = 1 + std::fabs(uf) / f.v0;
  return (2 * m.zeta * 2 * PI * m.f * mass * f.v0 * x * x) / dmu;
}

double speakingThreshold(const Stem &s, double uf, const Friction &f) {
  double t = std::numeric_limits<double>::infinity();
  for (int i = 0; i < s.count; i++) t = std::min(t, threshold(s.modes[i], uf, f));
  return t;
}

double maxForce(const Mode &m, double uf, const Friction &f) {
  const double mass = 1 / (m.tip * m.tip);
  return (PI * std::fabs(uf) * mass * 2 * PI * m.f) / (2 * (f.mus - f.mud));
}

double regulation(int key) {
  static const std::array<double, NK> table = [] {
    std::array<double, NK> t{};
    const Friction f = friction(0.85);
    for (int k = KEY_MIN; k <= KEY_MAX; k++) t[k - KEY_MIN] = speakingThreshold(stem(k, StemParams{}), U_REF, f);
    return t;
  }();
  if (key >= KEY_MIN && key <= KEY_MAX) return table[key - KEY_MIN];
  return speakingThreshold(stem(key, StemParams{}), U_REF, friction(0.85));
}

double whiskerLength(int i) { return 0.6 * std::pow(1.5 / 0.6, i / double(WHISKERS - 1)); }
double whiskerSway(int i) {
  const double L = whiskerLength(i), bl = 1.8751040687;
  return (bl * bl) / (2 * PI * L * L) * (WHISKER_D / 4) * cSteel();
}

} // namespace forte::cristal
