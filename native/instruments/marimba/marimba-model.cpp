// marimba-model.cpp — the marimba's and the xylophone's physics (marimba-model.h).

#include "marimba-model.h"

#include <algorithm>
#include <numbers>

#include "marimba-bars.h"

namespace forte::marimba {

using std::numbers::pi;
using vibraphone::BarModes;
using vibraphone::BendMode;
using vibraphone::TorsMode;

static double clamp(double x, double a, double b) { return std::min(b, std::max(a, x)); }
static int kindOf(int kind) { return kind == XYLOPHONE ? XYLOPHONE : MARIMBA; }
// How far along its compass a key sits, 0 at the bottom and 1 at the top (held past the ends).
static double tKey(int kind, int k) { const Compass c = COMPASS[kindOf(kind)]; return clamp((double)(k - c.lo) / (c.hi - c.lo), 0, 1); }

// ---------------------------------------------------------------------------
// The bars

// A line through the points (key, value), held past its ends.
struct Knot { double k, v; };
template <int N> static double line(const Knot (&p)[N], double k) {
  if (k <= p[0].k) return p[0].v;
  for (int i = 1; i < N; i++) if (k <= p[i].k) return p[i - 1].v + ((p[i].v - p[i - 1].v) * (k - p[i - 1].k)) / (p[i].k - p[i - 1].k);
  return p[N - 1].v;
}
// How far up the keyboard the overtones are kept in tune: f₂/f₁ of the bars of the University of
// Iowa's marimba and xylophone, played in an anechoic chamber (lines through what their recordings
// give, key by key), and the last marimba bar whose third mode is held at 10.
static constexpr Knot R2_M[] = {{73, 4}, {76, 3.93}, {79, 3.75}, {84, 3.27}, {90, 2.96}, {96, 2.5}};
static constexpr Knot R2_X[] = {{82, 3}, {84, 2.88}, {88, 2.65}, {96, 2.56}, {108, 2.25}};
static constexpr int R3_TOP = 61;
// The cut's length: chosen so that the bars come out about as long as real ones, and the upper ones'
// third mode, which nothing tunes, about where it was recorded (README, section 2).
static constexpr Knot A_M[] = {{36, 0.95}, {48, 0.92}, {55, 0.75}, {60, 0.6}, {72, 0.45}, {79, 0.35}, {96, 0.3}};
static constexpr Knot CF_M[] = {{R3_TOP, 0.31}, {72, 0.2}};
static constexpr Knot A_X[] = {{72, 0.85}, {84, 0.45}};
static constexpr Knot CF_X[] = {{65, 0.45}, {72, 0.25}, {84, 0.2}};

Blank barBlank(int kind, int k) {
  const double t = tKey(kind, k);
  if (kindOf(kind) == XYLOPHONE) // Yamaha's concert xylophone: every bar 40 mm wide and 23 mm thick
    return {0.040, 0.023, line(CF_X, k), line(A_X, k), line(R2_X, k), 0};
  // the marimba's: 71 to 41 mm wide, 24 to 21 mm thick; in the bass a cut nearly as long as the
  // bar, higher up a shorter one
  return {0.071 * std::pow(0.041 / 0.071, t), 0.024 - 0.003 * t, line(CF_M, k), line(A_M, k),
          k > COMPASS[MARIMBA].hi ? 0 : line(R2_M, k), k <= R3_TOP ? 10.0 : 0};
}

static constexpr bool IS_ACC[12] = {0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0};
static constexpr double SPACE = 0.010; // m between neighbouring naturals
// x of key k's centre, from the bottom of the compass's outer edge (x = 0), naturals side by side
// and each accidental over the gap between two naturals.
Layout barLayout(int kind, int k) {
  const int lo = COMPASS[kindOf(kind)].lo;
  const bool accidental = IS_ACC[k % 12];
  if (accidental) return {true, barLayout(kind, k - 1).x + (barBlank(kind, k - 1).b + SPACE) / 2};
  double x = 0;
  if (k < lo) { // the frame carried on to the left of the compass
    x = -SPACE - barBlank(kind, k).b / 2;
    for (int m = k + 1; m < lo; m++) if (!IS_ACC[m % 12]) x -= barBlank(kind, m).b + SPACE;
  } else for (int m = lo; m <= k; m++) if (!IS_ACC[m % 12]) x += m == k ? barBlank(kind, m).b / 2 : barBlank(kind, m).b + SPACE;
  return {false, x};
}
double frameLength(int kind) {
  const int hi = COMPASS[kindOf(kind)].hi;
  return barLayout(kind, hi).x + barBlank(kind, hi).b / 2;
}
std::array<double, 2> barPan(int kind, int k, double width) {
  // the pan spans the compass's frame; the bars past it take its end bars' places
  const double p = width * clamp((2 * barLayout(kind, k).x) / frameLength(kind) - 1, -1, 1), a = ((p + 1) * pi) / 4;
  return {std::cos(a), std::sin(a)};
}

// The cut of a blank: cf (its flat share) and D (its depth/h₀) are the tuning's.
static Cut cutOf(const Blank &bl, double cf, double D, double L) { return {bl.h0, (bl.A * L) / 2, (cf * bl.A * L) / 2, D * bl.h0}; }
static std::array<double, 3> freqs(const Blank &bl, double cf, double D, double L) { return vibraphone::bendingFreqs3(cutOf(bl, cf, D, L), L, bl.b, 3, ROSEWOOD); }

// Newton's method with a finite-difference Jacobian for as many unknowns as the bar has modes to
// tune: the length L (mode 1 on the note), the cut's depth D (mode 2 at r2) and its flat share cf
// (mode 3 at r3). What is not tuned stays as `start` and the blank have it.
Tuned tuneBar(int kind, int k, const Tuned &start) {
  kind = kindOf(kind);
  const Blank bl = barBlank(kind, k);
  const double f1 = keyFreq(k);
  const int n = bl.r3 > 0 ? 3 : bl.r2 > 0 ? 2 : 1;
  using V = std::array<double, 3>; // ln L, D, cf
  V u = {std::log(start.L), start.D, bl.r3 > 0 ? start.cf : bl.cf};
  auto res = [&](const V &v) -> V {
    const auto f = freqs(bl, v[2], v[1], std::exp(v[0]));
    return {std::log(f[0] / f1), n > 1 ? std::log(f[1] / f[0] / bl.r2) : 0, n > 2 ? std::log(f[2] / f[0] / bl.r3) : 0};
  };
  auto norm = [](const V &x) { return std::hypot(x[0], x[1], x[2]); };
  V r = res(u);
  int it = 0;
  for (; it < 60 && std::fabs(r[0]) + std::fabs(r[1]) + std::fabs(r[2]) > 1e-9; it++) {
    double m[3][4] = {};
    for (int j = 0; j < n; j++) {
      V v = u;
      v[j] += 1e-6;
      const V rj = res(v);
      for (int i = 0; i < n; i++) m[i][j] = (rj[i] - r[i]) / 1e-6;
    }
    for (int i = 0; i < n; i++) m[i][3] = -r[i];
    V step = {0, 0, 0};
    for (int c = 0; c < n; c++) { // Gauss elimination, the largest pivot first
      int p = c;
      for (int i = c + 1; i < n; i++) if (std::fabs(m[i][c]) > std::fabs(m[p][c])) p = i;
      std::swap(m[c], m[p]);
      for (int i = c + 1; i < n; i++) { const double q = m[i][c] / m[c][c]; for (int j = c; j < 4; j++) m[i][j] -= q * m[c][j]; }
    }
    for (int i = n - 1; i >= 0; i--) { double s = m[i][3]; for (int j = i + 1; j < n; j++) s -= m[i][j] * step[j]; step[i] = s / m[i][i]; }
    double s = std::min(1.0, 0.08 / std::max({std::fabs(step[1]), std::fabs(step[2]), 1e-12}));
    bool moved = false;
    for (int bt = 0; bt < 14 && !moved; bt++, s *= 0.5) { // backtrack until the residual falls
      const V un = {u[0] + s * step[0], u[1] + s * step[1], u[2] + s * step[2]};
      if (!(un[1] >= 0 && un[1] < 0.92 && un[2] >= 0 && un[2] < 0.95)) continue;
      const V rn = res(un);
      if (norm(rn) < norm(r)) { u = un; r = rn; moved = true; }
    }
    if (!moved) break;
  }
  const double cents = 1200 / std::numbers::ln2;
  return {std::exp(u[0]), u[1], u[2], {cents * r[0], cents * r[1], cents * r[2]}, it};
}

Geometry barGeometry(int kind, int k, double depth, double ratio) {
  kind = kindOf(kind);
  k = std::min(KEY_MAX, std::max(KEY_MIN, k));
  const Blank bl = barBlank(kind, k);
  // the tuned cut from the table; until the table is made (tools/marimba-bars.mjs), a guess
  // that the loop below brings to pitch
  const bool tabled = BAR_COUNT == KEY_MAX - KEY_MIN + 1;
  const double cf = tabled ? BAR_TABLE[kind][k - KEY_MIN].cf : bl.cf;
  // (deepened past the tuned cut, the cut would stop with a twentieth of the bar left under it, CUT_MAX:
  // a cut through the bar leaves none to solve. No bar gets there, the deepest tuned cut being 0.71.)
  const double D = std::min((tabled ? BAR_TABLE[kind][k - KEY_MIN].D : 0.4) * depth, vibraphone::CUT_MAX);
  double L = tabled ? BAR_TABLE[kind][k - KEY_MIN].L : std::sqrt(0.6 * bl.h0 * std::sqrt(ROSEWOOD.E / ROSEWOOD.rho) / keyFreq(k));
  if (!tabled || depth != 1 || ratio != 1) {
    // at a fixed shape f₁ ∝ 1/L², nearly (shear and rotary inertia add a little)
    L /= std::sqrt(ratio);
    for (int it = 0; it < 12; it++) {
      const double r = freqs(bl, cf, D, L)[0] / (keyFreq(k) * ratio);
      L *= std::sqrt(r);
      if (std::fabs(r - 1) < 1e-9) break;
    }
  }
  return {kind, k, L, bl.b, bl.h0, cf, bl.A, D, depth, cutOf(bl, cf, D, L)};
}

// The bar moving normal to itself radiates as a line of dipoles (as the vibraphone's):
// J = ∫(1 − μ²)|I(μ)|² dμ, with the dipoles' density per unit length at each point of the bar.
static double radiationJ(const std::vector<double> &xs, const std::vector<double> &shape, const std::vector<double> &density, double k, double L) {
  const int nx = (int)xs.size(), NM = 24;
  double J = 0;
  for (int j = 0; j < NM; j++) {
    const double mu = -1 + (2 * (j + 0.5)) / NM;
    double re = 0, im = 0;
    for (int i = 0; i < nx; i++) {
      const double wq = (i == 0 || i == nx - 1 ? 0.5 : 1) * (xs[1] - xs[0]);
      const double ph = k * (xs[i] - L / 2) * mu, v = density[i] * shape[i] * wq;
      re += v * std::cos(ph); im += v * std::sin(ph);
    }
    J += (1 - mu * mu) * (re * re + im * im) * (2.0 / NM);
  }
  return J;
}

// The dipole a slice of the bar makes, per unit length and velocity, over ρ₀: a body that moves in
// air stirs up a dipole of (the air it displaces + the air it carries along), here the slice's own
// b × h and the added mass of a rectangle, a flat strip's πb²/4 times 1 (thin) to 1.51 (square).
double dipoleArea(double b, double h) { return (pi * b * b / 4) * (1 + 0.513 * std::pow(h / b, 0.53)) + b * h; }

double interp(const std::vector<double> &xs, const std::vector<double> &ys, double x) {
  const int n = (int)xs.size();
  const double u = clamp(((x - xs[0]) / (xs[n - 1] - xs[0])) * (n - 1), 0, n - 1 - 1e-9), i = std::floor(u), f = u - i;
  return ys[(int)i] * (1 - f) + ys[(int)i + 1] * f;
}
double interp(const double *ys, int nx, double L, double x) {
  const double u = clamp((x / L) * (nx - 1), 0, nx - 1 - 1e-9), i = std::floor(u), f = u - i;
  return ys[(int)i] * (1 - f) + ys[(int)i + 1] * f;
}

BarModel barModel(int kind, int k, double depth, double ratio) {
  const Geometry g = barGeometry(kind, k, depth, ratio);
  const BarModes m = vibraphone::barModes(g.cut, g.L, g.b, 97, 3, 5, 2, ROSEWOOD);
  const double c = C_AIR, rho = RHO_AIR;
  const std::vector<double> &xs = m.xs, &w1 = m.bend[0].w;
  // the cords pass through the bar at mode 1's nodes
  std::vector<double> nodes;
  for (size_t i = 1; i < xs.size(); i++) if (w1[i - 1] * w1[i] < 0) nodes.push_back(xs[i - 1] + ((xs[i] - xs[i - 1]) * w1[i - 1]) / (w1[i - 1] - w1[i]));
  auto at = [&](const std::vector<double> &sh, double x) { return interp(xs, sh, x); };
  auto slope = [&](const std::vector<double> &sh, double x) { return (at(sh, x + 1e-4) - at(sh, x - 1e-4)) / 2e-4; };
  auto supportSigma = [&](const std::vector<double> &sh) {
    double s = 0;
    for (double x : nodes) s = s + 0.5 * SUPPORT.r * (std::pow(at(sh, x), 2) + std::pow(SUPPORT.halfWidth * slope(sh, x), 2) / 3);
    return s;
  };
  // the cords run through holes drilled across the bar, so a bar that twists rubs along them: ½ r
  // times the mean square, over the width, of the motion ψ·y
  auto twistSigma = [&](const std::vector<double> &psi) {
    double s = 0;
    for (double x : nodes) s += (0.5 * SUPPORT.r * std::pow(at(psi, x) * g.b, 2)) / 12;
    return s;
  };
  std::vector<double> area(xs.size()); // the dipoles' density along the bar
  for (size_t i = 0; i < xs.size(); i++) area[i] = dipoleArea(g.b, vibraphone::thickness(g.cut, xs[i] - g.L / 2));
  auto dip = [&](double kw) { return 1 / std::sqrt(1 + std::pow((kw * g.b) / 2, 2)); };
  BarModel model{g.kind, g.key, g, xs, {}, nodes, m.mass, g.h0 - g.cut.d};
  for (size_t n = 0; n < m.bend.size(); n++) {
    const BendMode &md = m.bend[n];
    const double kw = (TAU * md.f) / c, J = radiationJ(xs, md.w, area, kw, g.L);
    const double sigRad = (rho * c * std::pow(kw, 4) * J * std::pow(dip(kw), 2)) / (32 * pi);
    model.modes.push_back({false, (int)n + 1, md.f, md.f / m.bend[0].f, md.sym, md.w, supportSigma(md.w), sigRad, (kw * std::sqrt(J) * dip(kw)) / 2});
  }
  for (size_t n = 0; n < m.tors.size(); n++) {
    const TorsMode &md = m.tors[n];
    const double kw = (TAU * md.f) / c, J = radiationJ(xs, md.psi, std::vector<double>(xs.size(), (pi * std::pow(g.b, 4) * kw) / 128), kw, g.L);
    const double sigRad = (rho * c * std::pow(kw, 4) * J * std::pow(dip(kw), 2)) / (32 * pi);
    model.modes.push_back({true, (int)n + 1, md.f, md.f / m.bend[0].f, md.sym, md.psi, twistSigma(md.psi), sigRad, (kw * std::sqrt(J) * dip(kw)) / 2});
  }
  return model;
}

// ---------------------------------------------------------------------------
// The resonators

double tubeRadius(int kind, int k) {
  const double t = tKey(kind, k);
  return kindOf(kind) == XYLOPHONE ? 0.026 * std::pow(0.015 / 0.026, t) : 0.045 * std::pow(0.020 / 0.045, t);
}

double mouthVolume(const double *w, int nx, double L, double b, double a, double offset) {
  const int N = 64;
  const double xc = L / 2 + offset * L;
  double Sb = 0;
  for (int i = 0; i < N; i++) {
    const double x = -a + (2 * a * (i + 0.5)) / N, chord = std::min(b, 2 * std::sqrt(std::max(0.0, a * a - x * x)));
    const double X = xc + x;
    if (X < 0 || X > L) continue; // past the bar's end: nothing above the mouth there
    Sb += chord * interp(w, nx, L, X) * ((2 * a) / N);
  }
  return Sb;
}

TubeState tubeState(double a, double b, double L, double f1, double gap, double detune) {
  const double g = std::max(1e-3, gap), S = pi * a * a;
  // cut so that, with the bar in place, its first resonance is the bar's (× the detune)
  const double wT = TAU * f1 * std::pow(2.0, detune / 1200), lx = vibraphone::gapInertance(1, g, a, b, L) * S;
  const double le = -lx + std::sqrt(lx * lx + std::pow((pi * C_AIR) / (2 * wT), 2));
  TubeState ts{};
  ts.le = le; ts.length = le - 0.61 * a;
  ts.ma = (RHO_AIR * le) / (2 * S);
  ts.mg = vibraphone::gapInertance(RHO_AIR, g, a, b, L);
  for (int m = 0; m < 2; m++) {
    const double om = ((2 * m + 1) * pi * C_AIR) / (2 * le); // a quarter wave, then three quarters
    ts.Ka[m] = ts.ma * om * om;
    ts.ft[m] = std::sqrt(ts.Ka[m] / (ts.ma + ts.mg)) / TAU;
    const double f = ts.ft[m], k = (TAU * f) / C_AIR, sw = 2.95e-5 * std::sqrt(f) / a * C_AIR;
    // radiation from the mouth (a small monopole); the walls' boundary layers and the plug at the
    // closed end (thermal: it sits at a pressure antinode), scaled from the walls' as the
    // vibraphone's, both more than a smooth pipe's (TUBE_LOSS)
    const double Rrad = (RHO_AIR * C_AIR * k * k) / (4 * pi), Rwall = 2 * sw * ts.ma;
    const double Rplug = (0.32 * sw * 2 * ts.ma / (pi * a * le)) * pi * a * a;
    ts.R[m] = Rrad + TUBE_LOSS * (Rwall + Rplug);
  }
  return ts;
}

// ---------------------------------------------------------------------------

VoiceData voiceData(int kind, int k, double depth, double ratio) {
  const BarModel bar = barModel(kind, k, depth, ratio);
  const int nx = (int)bar.xs.size(), N = (int)bar.modes.size();
  VoiceData d;
  d.key = k; d.kind = kindOf(kind); d.depth = depth; d.ratio = ratio; d.L = bar.geom.L; d.b = bar.geom.b; d.a = tubeRadius(kind, k);
  d.nx = nx; d.N = N; d.nb = 0;
  d.w.resize(N * nx);
  for (int i = 0; i < N; i++) {
    const Mode &m = bar.modes[i];
    std::copy(m.w.begin(), m.w.end(), d.w.begin() + i * nx);
    if (!m.tors) d.nb++;
    d.f.push_back(m.f);
    d.tors.push_back(m.tors ? 1 : 0);
    d.sigFixed.push_back(m.sigSup + m.sigRad);
    d.out.push_back(m.out);
  }
  d.pan = barPan(kind, k);
  return d;
}

// key, kind, depth, ratio, L, b, a, nx, N, nb, pan (2), then N × (f, tors, sigFixed, out), then w (N × nx)
int packVoiceData(const VoiceData &d, double *out) {
  int n = 0;
  for (double v : {(double)d.key, (double)d.kind, d.depth, d.ratio, d.L, d.b, d.a, (double)d.nx, (double)d.N, (double)d.nb, d.pan[0], d.pan[1]}) out[n++] = v;
  for (int i = 0; i < d.N; i++) for (double v : {d.f[i], (double)d.tors[i], d.sigFixed[i], d.out[i]}) out[n++] = v;
  for (double v : d.w) out[n++] = v;
  return n;
}
bool unpackVoiceData(const double *in, int n, VoiceData &d) {
  if (n < PACK_HEAD) return false;
  const int nx = (int)in[7], N = (int)in[8];
  if (!(nx >= 2 && nx <= 128 && N >= 2 && N <= 8 && n == PACK_HEAD + 4 * N + N * nx)) return false;
  d.key = (int)in[0]; d.kind = (int)in[1]; d.depth = in[2]; d.ratio = in[3]; d.L = in[4]; d.b = in[5]; d.a = in[6];
  d.nx = nx; d.N = N; d.nb = (int)in[9]; d.pan = {in[10], in[11]};
  const double *m = in + PACK_HEAD;
  d.f.resize(N); d.tors.resize(N); d.sigFixed.resize(N); d.out.resize(N);
  for (int i = 0; i < N; i++, m += 4) { d.f[i] = m[0]; d.tors[i] = m[1] != 0; d.sigFixed[i] = m[2]; d.out[i] = m[3]; }
  d.w.assign(m, m + N * nx);
  return true;
}

} // namespace forte::marimba
