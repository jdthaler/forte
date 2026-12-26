// fortepiano-model.cpp — the fortepiano's physics (fortepiano-model.h).

#include "fortepiano-model.h"

#include <algorithm>
#include <complex>

#include "forte/dsp.h"
#include "fortepiano-params.h"

namespace forte::fortepiano {

namespace {
constexpr double PI = std::numbers::pi, TAU = 2 * PI;
double clamp(double x, double a, double b) { return std::min(b, std::max(a, x)); }
double sq(double x) { return x * x; }
// Math.sign(x || 1): ±1, and 1 for 0 or NaN
double signOr1(double x) { return x == 0 || std::isnan(x) ? 1 : x > 0 ? 1 : -1; }

// Piecewise-linear through the points, extrapolated beyond the ends (as the piano's).
template <size_t N>
double interp(double m, const double (&pts)[N][2]) {
  if (m <= pts[0][0]) return pts[0][1] + ((pts[1][1] - pts[0][1]) * (m - pts[0][0])) / (pts[1][0] - pts[0][0]);
  for (size_t i = 1; i < N; i++) {
    if (m <= pts[i][0] || i == N - 1) return pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * (m - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0]);
  }
  return 0;
}
} // namespace

ModelParams modelParams(const double *P) {
  ModelParams M;
  M.wire = (int)P[p::wire]; M.stringing = (int)P[p::stringing]; M.stretch = P[p::stretch] != 0;
  M.stiffness = P[p::stiffness]; M.detune = P[p::detune]; M.loss = P[p::loss]; M.boardH = P[p::boardH];
  M.hardness = P[p::hardness]; M.hammerMass = P[p::hammerMass];
  M.strike = P[p::strike]; M.maxFreq = P[p::maxFreq];
  M.tuning = tuningOf(P);
  return M;
}

// ---- scale design ------------------------------------------------------------------------------

// From c¹ up, a Pythagorean scale (L ∝ 1/f), so every iron string stands at the same stress,
// 4ρ(Lf)² = 0.65 GPa, four fifths of its breaking stress; below c¹ the strings are foreshortened
// (L ∝ f^−0.61) to fit the case, so the bass stands at lower stress. The lengths are those of
// an Austrian piano of about 1790–95 (Metropolitan Museum 505526): c² 27.6 cm, FF 160 cm (its
// longest, 160.6), f³ 10.3 (its shortest, 10.6). Past FF the same, softly held under 2.2 m.
double scaleLength(double m) {
  if (m >= 60) return 0.552 * std::pow(2.0, -(m - 60) / 12);
  const double L = 0.552 * std::pow(2.0, 0.61 * (60 - m) / 12);
  return L / std::pow(1 + std::pow(L / 2.2, 6), 1.0 / 6);
}
// Gauges: iron 0.40 mm at g³ thickening to 0.58 mm at c; brass 0.62 mm at B thickening to 1.0 mm
// at FF. The gauge is the key's, whatever the wire is made of.
double wireDiameter(double m) {
  if (m <= BRASS_TOP) return 0.62e-3 * std::pow(2.0, 0.40 * (BRASS_TOP - m) / 12);
  return 0.40e-3 * std::pow(2.0, 0.15 * (KEY_HI - m) / 12);
}
bool isBrass(int m, int wire) { return wire == wire_::brass || (wire == wire_::walter && m <= BRASS_TOP); }
const Wire &wireOf(int m, int wire) { return isBrass(m, wire) ? BRASS : IRON; }

int stringCount(int m, int stringing) {
  if (stringing == stringing_::one) return 1;
  if (stringing == stringing_::three) return m >= 72 ? 3 : 2;
  return 2;
}

double jitter(double m, double s) { const double x = std::sin(m * 12.9898 + s * 78.233) * 43758.5453; return x - std::floor(x); }

// The hammers: a wooden core under layers of leather, about a gram, lighter up the keyboard (1.3 g
// at FF, 1.0 g at c¹, 0.6 g at g³). The leather is far stiffer and more nonlinear than felt; its K
// rises up the keyboard so that the blow shortens as the strings do (a contact τ ∝ (M/K)^(1/(p+1)):
// four times the stiffness per octave and the mass, about 0.4 ms at c¹ against a rigid stop at
// 1.5 m/s). The contact patch narrows from 12 mm in the bass to 3 mm in the treble.
HammerDefaults hammerDefaults(double m) {
  static const double M[][2] = {{29, 1.3e-3}, {60, 1.0e-3}, {91, 0.6e-3}};
  const double mass = clamp(interp(m, M), 0.4e-3, 1.5e-3), p = 3.0;
  const double K = 3.4e11 * (mass / 1.0e-3) * std::pow(2.0, 2.0 * (m - 60) / 12);
  return {mass, K, p, clamp(0.007 + (60 - m) * 0.00016, 0.003, 0.012)};
}

// Geometry, tension and inharmonicity of key m, its tension solved so the stiff string's
// fundamental lands on the target f0. The scale (lengths, gauges) is the key's; its cents are the
// target's from 12-TET at A = 440 Hz (the tuning's and the stretch's).
static Scale scaleAt(int m, const ModelParams &P, double f0) {
  const Wire &W = wireOf(m, P.wire);
  const double L = scaleLength(m), d = wireDiameter(m);
  const double mu = (W.rho * PI * d * d) / 4;
  const double EI = (W.E * PI * std::pow(d, 4) * P.stiffness) / 64;
  const double k1 = PI / L, Tflex = 4 * L * L * f0 * f0 * mu;
  const double T = std::max(0.05 * Tflex, Tflex - EI * k1 * k1);
  const double B = (PI * PI * EI) / (T * L * L);
  Scale S;
  S.key = m; S.f0 = f0; S.cents = 1200 * std::log2(f0 / keyFreq(m)); S.L = L; S.d = d; S.mu = mu; S.brass = isBrass(m, P.wire);
  S.T = T; S.EI = EI; S.B = B; S.stress = T / ((PI * d * d) / 4); S.cT = std::sqrt(T / mu); S.strength = W.strength;
  return S;
}

// The key's pitch in the keyboard's tuning (exactly keyFreq at the defaults), then stretched.
static double tunedFreq(int m, const ModelParams &P) { return keyFreq(m) * P.tuning.ratio(m); }
Scale stringScale(int m, const ModelParams &P) { return scaleAt(m, P, tunedFreq(m, P) * std::pow(2.0, stretchCents(m, P) / 1200)); }

// Stretch tuning: each octave beatless (partial 2 of the lower note on the fundamental of the
// upper), outward from a temperament octave around A4; iterated, as B depends on the tension.
// On the keyboard's tuning: its octaves are 2 : 1, so the stretch keeps them beatless in any.
constexpr int NKEYS = KEY_MAX - KEY_MIN + 1;
static std::array<double, NKEYS> stretchTable(const ModelParams &P) {
  std::array<double, NKEYS> D{}, s{};
  const int T0 = 63, T1 = 74, A4 = 69;
  auto S = [&](int m) { return s[std::min(NKEYS - 1, std::max(0, m - KEY_MIN))]; };
  for (int it = 0; it < 3; it++) {
    for (int m = KEY_MIN; m <= KEY_MAX; m++) s[m - KEY_MIN] = octaveStretch(scaleAt(m, P, tunedFreq(m, P) * std::pow(2.0, D[m - KEY_MIN] / 1200)).B);
    D[A4 - KEY_MIN] = 0;
    for (int m = A4 + 1; m <= T1; m++) D[m - KEY_MIN] = D[m - 1 - KEY_MIN] + S(m - 7) / 12;
    for (int m = A4 - 1; m >= T0; m--) D[m - KEY_MIN] = D[m + 1 - KEY_MIN] - S(m - 6) / 12;
    for (int m = T1 + 1; m <= KEY_MAX; m++) D[m - KEY_MIN] = D[m - 12 - KEY_MIN] + S(m - 12);
    for (int m = T0 - 1; m >= KEY_MIN; m--) D[m - KEY_MIN] = D[m + 12 - KEY_MIN] - S(m);
  }
  return D;
}
double stretchCents(int m, const ModelParams &P) {
  if (!P.stretch || m < KEY_MIN || m > KEY_MAX) return 0;
  // the table for the last wire, stiffness and tuning, per thread (the engine's worker, or the views)
  struct Memo { int wire = -1; double stiffness = 0; Tuning tuning; std::array<double, NKEYS> D{}; };
  thread_local Memo memo;
  if (memo.wire != P.wire || memo.stiffness != P.stiffness || !(memo.tuning == P.tuning)) {
    memo.D = stretchTable(P); memo.wire = P.wire; memo.stiffness = P.stiffness; memo.tuning = P.tuning;
  }
  return memo.D[m - KEY_MIN];
}

double partialFreq(const Scale &S, int n) { const double k = (n * PI) / S.L; return std::sqrt((S.T * k * k + S.EI * std::pow(k, 4)) / S.mu) / TAU; }

// Fourier transform of a Hann window of total width w (the leather's contact patch).
static double hannFT(double k, double w) {
  const double a = (k * w) / 2;
  if (a < 1e-6) return 1;
  const double den = 1 - sq(a / PI);
  return std::fabs(den) < 1e-6 ? 0.5 : std::sin(a) / a / den;
}

// ---- the soundboard ------------------------------------------------------------------------------

// The bridge's three points, along a diagonal that misses the board's centre and its other nodal
// lines of low modes (a point at the centre would drive only the odd–odd modes).
std::array<double, 2> bridgePoint(int s) { const double t = (s + 0.5) / SEGMENTS; return {BOARD.a * (0.08 + 0.73 * t), BOARD.b * (0.74 - 0.34 * t)}; }

// The board is glued down all round, so its edges are clamped: mode m across a width a has the shape
// of a clamped beam's,
//   X(x) = cosh βx − cos βx − σ (sinh βx − sin βx),   cos βa · cosh βa = 1,   ∫₀ᵃ X² dx = a,
// written with exponentials that fall from either edge, which cannot overflow:
//   X(x) = A e^{−βx} + C e^{−β(a−x)} − cos βx + σ sin βx,   A = (1 + σ)/2,   C = (1 − σ) e^{βa}/2.
ClampedShape::ClampedShape(int m) {
  z = (m + 0.5) * PI; // βa, by Newton's method
  for (int it = 0; it < 6; it++) z -= (std::cos(z) - 1 / std::cosh(z)) / (-std::sin(z) + std::sinh(z) / sq(std::cosh(z)));
  const double e = std::exp(-z), c = std::cos(z), s = std::sin(z);
  C = (c - s - e) / (1 - 2 * e * s - e * e);
  sigma = 1 - 2 * C * e;
  A = (1 + sigma) / 2;
}
double ClampedShape::at(double u) const { return A * std::exp(-z * u) + C * std::exp(-z * (1 - u)) - std::cos(z * u) + sigma * std::sin(z * u); }

// ∫₀ᵃ X(x) e^{iκx} dx, as {re, im}.
std::array<double, 2> ClampedShape::ft(double kap, double a) const {
  using cd = std::complex<double>;
  const cd i(0, 1), edge = std::polar(1.0, kap * a); // e^{iκa}
  const double b = z / a, e = std::exp(-z);
  auto E = [&](double w) -> cd { return std::fabs(w) * a < 1e-9 ? cd(a) : (std::polar(1.0, w * a) - 1.0) / (i * w); }; // ∫ e^{iwx}
  const cd up = E(kap + b), dn = E(kap - b);
  const cd r = A * (1.0 - e * edge) / cd(b, -kap) + C * (edge - e) / cd(b, kap) - (up + dn) / 2.0 + sigma * (up - dn) / (2.0 * i);
  return {r.real(), r.imag()};
}

// A clamped plate's mode (m, n), from those shapes by Rayleigh's quotient (Warburton 1954): ω in
// units of √(D/ρh), with ∫ X′² dx = H/a, H = σz(σz − 2).
static double clampedOmega(const ClampedShape &X, const ClampedShape &Y, double a, double b) {
  auto H = [](const ClampedShape &s) { return s.sigma * s.z * (s.sigma * s.z - 2); };
  return std::sqrt(sq(sq(X.z / a)) + sq(sq(Y.z / b)) + 2 * H(X) * H(Y) / sq(a * b));
}

const double RES_Q = (std::sqrt(RES_STEP) / (RES_STEP - 1)) * std::sqrt(std::numbers::sqrt2 - 1);
double bandPass(double f, double fc) { return 1 / (1 + RES_Q * RES_Q * sq(f / fc - fc / f)); }
double highPass4(double f, double fc) { const double u = std::pow(f / fc, 4); return u / (1 + u); }

static double meanResponse(const BoardModel &B);

// The plate's modes, their shapes at the bridge points and radiation to the two mics, and the
// residual path of the modes above the modal band (without the microphones' gain).
static BoardModel buildBoard(double boardH, double fmax = BOARD.fmax, int maxModes = BOARD.maxModes) {
  const double h = boardH * 1e-3; // mm → m
  const double D = BOARD.Dh * h * h * h, rhoh = BOARD.rho * h, a = BOARD.a, b = BOARD.b;
  const double cB = std::sqrt(D / rhoh), wMax = TAU * fmax, wTop = std::pow(RES_STEP, RES_BANDS) * wMax;
  struct M { int m, n; double w; };
  std::vector<M> all;
  std::vector<ClampedShape> X; // X[m − 1]: the shape with m half waves, along either side
  auto beam = [&](int m) -> const ClampedShape & { while ((int)X.size() < m) X.emplace_back((int)X.size() + 1); return X[m - 1]; };
  for (int m = 1;; m++) {
    const ClampedShape Xm = beam(m);
    for (int n = 1;; n++) {
      const double w = cB * clampedOmega(Xm, beam(n), a, b);
      if (w >= wTop) break;
      all.push_back({m, n, w});
    }
    if (all.empty() || all.back().m < m) break;
  }
  std::stable_sort(all.begin(), all.end(), [](const M &x, const M &y) { return x.w < y.w; });
  int K = 0;
  while (K < (int)all.size() && K < maxModes && all[K].w < wMax) K++;
  const double fRes = K < (int)all.size() ? std::min(fmax, all[K].w / TAU) : fmax;
  const double N = 1 / std::sqrt(rhoh * a * b); // ∫ X² dx = a: each mode of unit mass
  BoardModel B;
  B.boardH = boardH; B.D = D; B.rhoh = rhoh; B.fmax = fmax; B.K = K; B.fRes = fRes;
  B.omega.resize(K); B.sigma.resize(K); B.phi.resize(K * SEGMENTS); B.RL.resize(K); B.RR.resize(K); B.m.resize(K); B.n.resize(K);
  std::array<double, 2> pts[SEGMENTS];
  for (int i = 0; i < SEGMENTS; i++) pts[i] = bridgePoint(i);
  const double th = (BOARD.theta * PI) / 180;
  const double mics[2] = {(-20 * PI) / 180, (-65 * PI) / 180}; // azimuths: a spaced pair on one side, so that the low modes reach both in phase
  auto shape = [&](int m, int n, int i) { return N * X[m - 1].at(pts[i][0] / a) * X[n - 1].at(pts[i][1] / b); };
  auto radiation = [&](int m, int n, double w, int j) {
    const double kap = (w / BOARD.c) * std::sin(th);
    const double kl = (w / BOARD.c) * BOARD.ell, shortCircuit = kl / std::hypot(1.0, kl);
    const double kx = kap * std::cos(mics[j]), ky = kap * std::sin(mics[j]);
    const auto [xr, xi] = X[m - 1].ft(kx, a);
    const auto [yr, yi] = X[n - 1].ft(ky, b);
    const double qr = xr * yr - xi * yi, qi = xr * yi + xi * yr, c = -(kx * a + ky * b) / 2;
    const double pr = qr * std::cos(c) - qi * std::sin(c), pi = qr * std::sin(c) + qi * std::cos(c);
    return N * std::hypot(pr, pi) * signOr1(pr + pi) * shortCircuit;
  };
  for (int k = 0; k < K; k++) {
    const M &x = all[k];
    B.omega[k] = x.w; B.sigma[k] = (BOARD.eta * x.w) / 2; B.m[k] = x.m; B.n[k] = x.n;
    for (int i = 0; i < SEGMENTS; i++) B.phi[k * SEGMENTS + i] = shape(x.m, x.n, i);
    B.RL[k] = radiation(x.m, x.n, x.w, 0); B.RR[k] = radiation(x.m, x.n, x.w, 1);
  }
  // the residual path: band centres, and gains per band, segment and mic [band][2·seg + mic]
  constexpr int NO = 2 * SEGMENTS;
  std::array<double, RES_BANDS * NO> want{};
  auto &res = B.res;
  for (int k = 0; k < RES_BANDS; k++) B.resF[k] = fRes * std::pow(RES_STEP, k + 0.5);
  for (size_t t = K; t < all.size(); t++) {
    const M &x = all[t];
    const int k = (int)std::floor(std::log(x.w / (TAU * fRes)) / std::log(RES_STEP));
    if (k < 0 || k >= RES_BANDS) continue;
    for (int i = 0; i < SEGMENTS; i++) {
      const double p = shape(x.m, x.n, i);
      for (int j = 0; j < 2; j++) { const double r = radiation(x.m, x.n, x.w, j) * p; const int o = k * NO + 2 * i + j; want[o] += r * r; res[o] += r; }
    }
  }
  std::array<double, RES_BANDS * RES_BANDS> Lk{}; // Lk[j·B + k]: mean |HP₄ · BPⱼ|² over band k
  for (int k = 0; k < RES_BANDS; k++) {
    const double f1 = fRes * std::pow(RES_STEP, k), df = (RES_STEP - 1) * f1;
    for (int t = 0; t < RES_PTS; t++) {
      const double f = f1 * std::pow(RES_STEP, (t + 0.5) / RES_PTS);
      for (int j = 0; j < RES_BANDS; j++) Lk[j * RES_BANDS + k] += sq(highPass4(f, fRes) * bandPass(f, B.resF[j])) / RES_PTS;
    }
    for (int o = k * NO; o < (k + 1) * NO; o++) { want[o] *= (TAU * B.resF[k]) / (4 * BOARD.eta * df); res[o] = signOr1(res[o]); }
  }
  // gains: Σⱼ gⱼ² Lk[j, k] = want[k] for every band k (non-negative, by projected Gauss–Seidel)
  for (int o = 0; o < NO; o++) {
    std::array<double, RES_BANDS> g2{};
    for (int it = 0; it < 200; it++) for (int k = 0; k < RES_BANDS; k++) {
      double r = want[k * NO + o];
      for (int j = 0; j < RES_BANDS; j++) if (j != k) r -= g2[j] * Lk[j * RES_BANDS + k];
      g2[k] = std::max(0.0, r / Lk[k * RES_BANDS + k]);
    }
    for (int k = 0; k < RES_BANDS; k++) res[k * NO + o] *= std::sqrt(g2[k]);
  }
  B.Ginf = 1 / (8 * std::sqrt(D * rhoh));
  B.mb = BOARD.mb; B.fBridge = 1 / (TAU * BOARD.mb * B.Ginf);
  B.f11 = all.empty() ? 0 : all[0].w / TAU;
  B.density = ((a * b) / 2) * std::sqrt(rhoh / D);
  B.fc = (sq(BOARD.c) / TAU) * std::sqrt(rhoh / D);
  return B;
}

// The microphones' gain, a recording engineer's trim set once on the 4 mm board.
BoardModel boardModel(double boardH, double fmax, int maxModes) {
  static const double ref = meanResponse(buildBoard(BOARD_REF));
  BoardModel B = buildBoard(boardH, fmax, maxModes);
  B.micGain = MIC_TRIM / ref;
  return B;
}

// RMS force → pressure response over a typical string spectrum (flat to 300 Hz, then ∝ 1/f).
static double meanResponse(const BoardModel &B) {
  double e = 0, nf = 0;
  for (int i = 0; i < 96; i++) { const double f = 80 * std::pow(60.0, i / 95.0), w = 1 / (1 + sq(f / 300)); e += w * sq(boardResponse(B, 1, f, 0)); nf += w; }
  return std::sqrt(e / nf);
}

// Driving-point admittance at bridge point seg, with the bridge's mass in series: {Re, Im} s/kg.
std::array<double, 2> boardMobility(const BoardModel &B, int seg, double f) {
  const double w = TAU * f;
  double re = 0, im = 0;
  if (f > B.fRes) re = B.Ginf;  // above the modal band the board looks like an infinite plate
  else {
    for (int k = 0; k < B.K; k++) {
      const double p2 = sq(B.phi[k * SEGMENTS + seg]), d = sq(B.omega[k]) - w * w, s2 = 2 * B.sigma[k] * w;
      const double den = d * d + s2 * s2;
      re += (p2 * w * s2) / den; im += (p2 * w * d) / den;
    }
  }
  const double yy = re * re + im * im, zr = re / yy, zi = -im / yy + w * B.mb, zz = zr * zr + zi * zi;
  return {zr / zz, -zi / zz};
}

// Pressure at microphone mic per newton of bridge force at segment seg (before micGain).
double boardResponse(const BoardModel &B, int seg, double f, int mic) {
  const double w = TAU * f;
  const std::vector<double> &R = mic ? B.RR : B.RL;
  double re = 0, im = 0;
  for (int k = 0; k < B.K; k++) {
    const double g = R[k] * B.phi[k * SEGMENTS + seg] * -w * w, d = sq(B.omega[k]) - w * w, s2 = 2 * B.sigma[k] * w, den = d * d + s2 * s2;
    re += (g * d) / den; im -= (g * s2) / den;
  }
  double r2 = 0;
  for (int k = 0; k < RES_BANDS; k++) r2 += sq(B.res[k * 2 * SEGMENTS + 2 * seg + mic] * highPass4(f, B.fRes) * bandPass(f, B.resF[k]));
  return std::sqrt(re * re + im * im + r2) / std::hypot(1.0, w * B.mb * B.Ginf);
}

// ---- one key -----------------------------------------------------------------------------------

KeyModel keyModel(int m, const ModelParams &P, const BoardModel &board, double fs) {
  KeyModel d;
  const Scale S = stringScale(m, P);
  const int ns = stringCount(m, P.stringing);
  const HammerDefaults hd = hammerDefaults(m);
  const double beta = clamp(P.strike, 0.02, 0.5), xh = beta * S.L;
  const double wH = std::min({hd.width, 2 * xh, 0.5 * S.L});
  const double fmax = std::min(P.maxFreq, 0.45 * fs);
  const double dk = P.detune * (0.6 + 0.8 * jitter(m));
  const std::array<double, 3> det = ns == 1 ? std::array<double, 3>{0, 0, 0} : ns == 2 ? std::array<double, 3>{-dk / 2, dk / 2, 0} : std::array<double, 3>{-dk / 2, 0, dk / 2};
  const double b1 = LOSS.b1 * P.loss * (S.brass ? BRASS_B1 : 1), b3 = LOSS.b3 * P.loss * (S.brass ? BRASS_B3 : 1);
  const int seg = keySegment(m);
  const double xd = 0.16 * S.L, wd = std::min(0.02, 0.3 * S.L);
  const double nrm = std::sqrt(2 / (S.mu * S.L));

  for (int n = 1;; n++) {
    const double k = (n * PI) / S.L, w = std::sqrt((S.T * k * k + S.EI * std::pow(k, 4)) / S.mu), f = w / TAU;
    if ((f >= fmax && n > 1) || 2 * ns * n > MAX_MODES) break; // (only an ideal string in the low bass reaches MAX_MODES)
    const double b = nrm * (n % 2 ? -1 : 1) * (S.T * k + S.EI * std::pow(k, 3));
    const double sigInt = b1 + b3 * w * w;
    double GV = boardMobility(board, seg, f)[0];
    // strong coupling: a partial cannot drain faster than the board can lose it (Gough 1981)
    const double bridgeV = std::min((GV * (S.T + S.EI * k * k)) / S.L, (BOARD.eta * w) / 4);
    GV = (bridgeV * S.L) / (S.T + S.EI * k * k);
    Partial p;
    p.n = n; p.k = k; p.f = f; p.w = w; p.b = b; p.sigInt = sigInt; p.GV = GV; p.bridgeV = bridgeV;
    p.phiH = nrm * std::sin(k * xh) * hannFT(k, wH);
    p.damp = 1 - (std::sin(k * wd) * std::cos(2 * k * xd)) / (k * wd); // 2⟨sin²kx⟩ over the damper's cloth
    p.stretch = 1200 * std::log2(f / (n * S.f0));
    d.partials.push_back(p);
  }

  const int np = (int)d.partials.size(), N = ns * np;
  d.freq.resize(N); d.sigma.resize(N); d.w.resize(N); d.c.resize(N); d.bf.resize(N); d.damp.resize(N); d.g.resize(N); d.str.resize(N); d.idx.resize(N);
  int i = 0;
  for (const Partial &p : d.partials) {
    for (int s = 0; s < ns; s++) {
      const double f = p.f * std::pow(2.0, det[s] / 1200), w = TAU * f;
      d.freq[i] = f; d.sigma[i] = p.sigInt;
      d.w[i] = p.phiH / ns;
      d.c[i] = (std::sqrt(p.GV) * p.b) / w;
      d.bf[i] = p.b; d.damp[i] = p.damp; d.g[i] = (p.k * p.k) / S.mu; d.str[i] = (uint8_t)s; d.idx[i] = (uint16_t)p.n;
      i++;
    }
  }
  d.key = m; d.S = S; d.ns = ns; d.det = det; d.seg = seg; d.beta = beta; d.xh = xh; d.wH = wH; d.xd = xd;
  // the hammer strikes all ns strings at once: its mass and leather are the whole hammer's
  d.hammer = {hd.mass * P.hammerMass, hd.K * P.hardness, hd.p, LEATHER_ALPHA, 0, 0, 0, 0};
  d.hasDamper = m <= KEY_HI;
  d.pad = std::max(1.0, S.f0 / keyFreq(60));
  d.kc = (wireOf(m, P.wire).E * (PI * S.d * S.d / 4)) / (2 * S.L); // the wire's stretch stiffness EA/2L
  d.n = N; d.nV = N;
  return d;
}

void strikeWeights(const KeyModel &d, double strike, double *w) {
  const HammerDefaults hd = hammerDefaults(d.key);
  const double beta = clamp(strike, 0.02, 0.5), xh = beta * d.S.L;
  const double wH = std::min({hd.width, 2 * xh, 0.5 * d.S.L});
  const double nrm = std::sqrt(2 / (d.S.mu * d.S.L));
  for (int i = 0; i < d.n; i++) {
    const double k = (d.idx[i] * PI) / d.S.L;
    w[i] = (nrm * std::sin(k * xh) * hannFT(k, wH)) / d.ns;
  }
}

DecayRates decayRates(const Partial &p, int ns) {
  const double prompt = p.sigInt + ns * p.bridgeV;
  const double after = ns > 1 ? std::min(prompt, p.sigInt) : prompt; // one string: one decay
  return {prompt, after};
}

} // namespace forte::fortepiano
