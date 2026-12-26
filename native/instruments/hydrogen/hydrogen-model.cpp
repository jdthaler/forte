// hydrogen-model.cpp — a hydrogen atom's lines and a gas of them glowing (hydrogen-model.h).

#include "hydrogen-model.h"

#include <algorithm>
#include <cmath>
#include <numbers>

#include "forte/fdlibm.h"
#include "hydrogen-params.h"
#include "hydrogen-recombination.h"

namespace forte::hydrogen {

constexpr double PI = std::numbers::pi;

Level levelOf(int s) {
  int n = 1;
  while (stateOf(n + 1, 0) <= s) n++;
  return {n, s - stateOf(n, 0)};
}
Pair lineLevels(int line) {
  int n = 2;
  while (lineOf(n + 1, 1) <= line) n++;
  return {n, line - lineOf(n, 1) + 1};
}

double lineHz(int n, int m) { return MU * RYDBERG_HZ * (1.0 / (m * m) - 1.0 / (n * n)); }
double wavelengthNm(int n, int m) { return C_LIGHT / lineHz(n, m) * 1e9; }

// ln k!, for k up to the largest the radial functions and 6-j symbols need
static double lnFact(int k) {
  static const auto table = [] {
    std::array<double, 4 * NMAX + 8> t{};
    for (int i = 2; i < (int)t.size(); i++) t[i] = t[i - 1] + std::log((double)i);
    return t;
  }();
  return table[k];
}

// Gauss–Laguerre nodes and weights (weight e^(−x)) with K points, by Newton's method on L_K
// (Numerical Recipes' gaulag), cached for every K the radial integrals use.
struct Quadrature { std::vector<double> x, w; };
static const Quadrature &laguerre(int K) {
  static std::vector<Quadrature> cache(NMAX + 4);
  Quadrature &q = cache[K];
  if (!q.x.empty()) return q;
  q.x.resize(K); q.w.resize(K);
  double z = 0;
  for (int i = 0; i < K; i++) {
    if (i == 0) z = 3.0 / (1 + 2.4 * K);
    else if (i == 1) z += 15.0 / (1 + 2.5 * K);
    else { const double ai = i - 1; z += ((1 + 2.55 * ai) / (1.9 * ai)) * (z - q.x[i - 2]); }
    double p1 = 1, p2 = 0, pp = 1;
    for (int it = 0; it < 100; it++) {
      p1 = 1; p2 = 0;
      for (int j = 0; j < K; j++) { const double p3 = p2; p2 = p1; p1 = ((2 * j + 1 - z) * p2 - j * p3) / (j + 1); }
      pp = K * (p1 - p2) / z;
      const double z1 = z;
      z = z1 - p1 / pp;
      if (std::fabs(z - z1) <= 1e-15 * std::fabs(z)) break;
    }
    q.x[i] = z;
    q.w[i] = -1 / (pp * K * p2);
  }
  return q;
}

// The radial function R_nl(r) without its e^(−r/n): N (2r/n)^l L_{n−l−1}^{(2l+1)}(2r/n).
static double radialPoly(int n, int l, double r) {
  const double lnN = 0.5 * (3 * std::log(2.0 / n) + lnFact(n - l - 1) - std::log(2.0 * n) - lnFact(n + l));
  const double y = 2 * r / n, a = 2 * l + 1;
  const int k = n - l - 1;
  double l0 = 1, l1 = k == 0 ? 1 : 1 + a - y;
  for (int i = 1; i < k; i++) { const double l2 = ((2 * i + 1 + a - y) * l1 - (i + a) * l0) / (i + 1); l0 = l1; l1 = l2; }
  return std::exp(lnN + l * std::log(y)) * l1;
}

// ∫ R_nl R_mk r³ dr: e^(−βr), β = 1/n + 1/m, times a polynomial of degree n + m + 1, so
// K = ⌈(n + m + 2)/2⌉ + 1 points of Gauss–Laguerre in x = βr integrate it exactly.
double radial(int n, int l, int m, int k) {
  const double beta = 1.0 / n + 1.0 / m;
  const int K = (n + m + 3) / 2 + 1;
  const Quadrature &q = laguerre(K);
  double s = 0;
  for (int i = 0; i < K; i++) {
    const double r = q.x[i] / beta;
    s += q.w[i] * radialPoly(n, l, r) * radialPoly(m, k, r) * r * r * r;
  }
  return s / beta;
}

// A = (4/3) α³ ω³ (l_max / (2l + 1)) |⟨r⟩|² in atomic units; the reduced mass scales ω³ by μ³ and
// ⟨r⟩² by 1/μ², so A by μ.
double einsteinA(int n, int l, int m, int k) {
  const double w = 0.5 * (1.0 / (m * m) - 1.0 / (n * n)), R = radial(n, l, m, k);
  return MU * (4.0 / 3) * ALPHA * ALPHA * ALPHA * w * w * w * (std::max(l, k) / (2.0 * l + 1)) * R * R / AU_TIME;
}

double oscillator1s(int n) {
  const double w = 0.5 * (1 - 1.0 / (n * n)), R = radial(n, 1, 1, 0);
  return (2.0 / 3) * w * R * R;
}

double recombination(int n, int l, double T) {
  // 4-point Lagrange interpolation of log α in log T
  const double x = std::clamp((std::log10(T) - RECOMB_LOG_T0) / RECOMB_DLOG_T, 0.0, RECOMB_T - 1.0);
  const int i0 = std::clamp((int)x - 1, 0, RECOMB_T - 4);
  const float *a = kRecombination[stateOf(n, l)];
  double y = 0;
  for (int i = i0; i < i0 + 4; i++) {
    double c = 1;
    for (int j = i0; j < i0 + 4; j++) if (j != i) c *= (x - j) / (double)(i - j);
    y += c * a[i];
  }
  return std::pow(10.0, y);
}

// Racah's formula, in logarithms. Arguments doubled.
static double triangle(int a, int b, int c) { // ln Δ(abc)
  return 0.5 * (lnFact((a + b - c) / 2) + lnFact((a - b + c) / 2) + lnFact((-a + b + c) / 2) - lnFact((a + b + c) / 2 + 1));
}
static bool coupled(int a, int b, int c) { return c >= std::abs(a - b) && c <= a + b && (a + b + c) % 2 == 0; }
double sixj(int j1, int j2, int j3, int j4, int j5, int j6) {
  if (!coupled(j1, j2, j3) || !coupled(j1, j5, j6) || !coupled(j4, j2, j6) || !coupled(j4, j5, j3)) return 0;
  const int a1 = (j1 + j2 + j3) / 2, a2 = (j1 + j5 + j6) / 2, a3 = (j4 + j2 + j6) / 2, a4 = (j4 + j5 + j3) / 2;
  const int b1 = (j1 + j2 + j4 + j5) / 2, b2 = (j2 + j3 + j5 + j6) / 2, b3 = (j3 + j1 + j6 + j4) / 2;
  const double lnD = triangle(j1, j2, j3) + triangle(j1, j5, j6) + triangle(j4, j2, j6) + triangle(j4, j5, j3);
  double s = 0;
  for (int t = std::max({a1, a2, a3, a4}); t <= std::min({b1, b2, b3}); t++) {
    const double ln = lnD + lnFact(t + 1) - lnFact(t - a1) - lnFact(t - a2) - lnFact(t - a3) - lnFact(t - a4) - lnFact(b1 - t) - lnFact(b2 - t) - lnFact(b3 - t);
    s += (t % 2 ? -1 : 1) * std::exp(ln);
  }
  return s;
}

// E_nj = mc² [(1 + (α/(n − δ))²)^(−1/2) − 1], δ = j + ½ − √((j + ½)² − α²), in hartree (mc² = 1/α²);
// written with expm1 and log1p, since the shift is α² of the level.
double diracShift(int n, double j, double alphaScale) {
  const double a = ALPHA * alphaScale, kappa = j + 0.5;
  const double delta = a * a / (kappa + std::sqrt(kappa * kappa - a * a)); // κ − √(κ² − α²), without cancelling
  const double x = a / (n - delta);
  const double E = std::expm1(-0.5 * std::log1p(x * x)) / (a * a);
  return MU * (E + 0.5 / (n * n));
}

// Electrons striking atoms in 1s: Anderson, Ballance, Badnell & Summers (J. Phys. B 33, 2000, 1255),
// table 2, from R-matrix cross-sections averaged over a Maxwellian, for every nl up to n = 5, at
// their temperatures up to 10 eV (the lamp's hottest is 8.6; their later set, in OPEN-ADAS, is
// higher above that); linear in log T between them, level below 0.5 eV. Past n = 5 each l keeps n = 5's
// strength times (5/n)³, as a Rydberg series' cross-sections fall; l > 4 gets none (5g has already
// only a hundredth of its shell's).
double collisionStrength(int n, int l, double T) {
  constexpr int TEMPS = 5;
  static constexpr double eV[TEMPS] = {0.5, 1, 3, 5, 10};
  static constexpr double U[14][TEMPS] = {
    {.260, .296, .325, .337, .356}, {.427, .536, .857, 1.15, 1.75},                                       // 2s 2p
    {.0645, .0689, .0772, .0806, .0833}, {.111, .126, .186, .240, .313}, {.0617, .0656, .0781, .0898, .110}, // 3s 3p 3d
    {.0213, .0251, .0318, .0338, .0348}, {.0381, .0470, .0739, .0941, .123}, {.0287, .0312, .0402, .0472, .0574}, // 4s 4p 4d
    {.0118, .0111, .0105, .0106, .0111},                                                                  // 4f
    {.0140, .0169, .0191, .0192, .0188}, {.0260, .0312, .0404, .0474, .0571}, {.0201, .0218, .0247, .0275, .0315}, // 5s 5p 5d
    {.00879, .00887, .00942, .00995, .0109}, {.00436, .00386, .00279, .00235, .00188}};                   // 5f 5g
  if (n < 2 || l < 0 || l >= n || l > 4) return 0;
  if (n > 5) return collisionStrength(5, l, T) * (125.0 / ((double)n * n * n));
  const double *u = U[stateOf(n, l) - 1];
  const double E = std::clamp(KB_HARTREE * T * 27.211386245988, eV[0], eV[TEMPS - 1]);
  int i = 0;
  while (i < TEMPS - 2 && E > eV[i + 1]) i++;
  return u[i] + (u[i + 1] - u[i]) * std::log(E / eV[i]) / std::log(eV[i + 1] / eV[i]);
}
// (relative to n = 2's Boltzmann factor, which only scales every level alike)
void hydrogenDischarge(double T, int top, double *p) {
  const double kT = KB_HARTREE * T;
  for (int n = 2; n <= top; n++) {
    const double boltzmann = std::exp(-MU * 0.5 * (0.25 - 1.0 / (n * n)) / kT);
    for (int l = 0; l < n; l++) p[stateOf(n, l)] = collisionStrength(n, l, T) * boltzmann;
  }
}

// The quasi-static Stark effect: the ions' fields split level n into components (3/2) n (n₁ − n₂)
// e a₀ F, and in a plasma of ion density N the typical field is Holtsmark's normal field
// F₀ = 2.603 e N^(2/3) / 4πε₀. The line's components spread over (3/2) F₀ [n(n − 1) + m(m − 1)]
// either side; its FWHM is STARK × F₀ [n(n − 1) + m(m − 1)], with STARK = 4.25 set by Hβ's measured
// width (4.8 nm at 10¹⁷ cm⁻³: Gigosos, González & Cardeñoso 2003), which then also gives Inglis
// and Teller's limit (the tests check both). Hα is the exception: over a third of its light
// is in components the field does not shift, so it keeps a sharp centre, 1.098 nm wide at 10¹⁷ cm⁻³ (the
// same paper), where the rule above would give 5: its size is set to that, 1.74 in place of 8. The
// other lines with such a centre (Lyα, Paα …) keep the rule, for want of a figure.
double starkSize(int n, int m) { return n == 3 && m == 2 ? 1.74 : n * (n - 1) + m * (m - 1); }
double starkWidth(int n, int m, double N) {
  const double F0 = 2.603 * std::pow(N * A0_CM * A0_CM * A0_CM, 2.0 / 3); // atomic units
  return STARK * F0 * starkSize(n, m) / (0.5 * (1.0 / (m * m) - 1.0 / (n * n)));
}

double dopplerWidth(double T, double mass) { return std::sqrt(8 * std::log(2.0) * KB_HARTREE * T / (MH_C2 * mass)); }

// Every A at once: for each pair of shells n > m the quadrature's nodes are shared, so the radial
// functions of every l are evaluated once a node (y^l by multiplication, the normalisations once).
void hydrogenShell(int n, int m, std::vector<Transition> &out) {
  static const auto norm = [] { // N_nl
    std::array<std::array<double, NMAX>, NMAX + 1> t{};
    for (int n = 1; n <= NMAX; n++) for (int l = 0; l < n; l++) t[n][l] = std::exp(0.5 * (3 * std::log(2.0 / n) + lnFact(n - l - 1) - std::log(2.0 * n) - lnFact(n + l)));
    return t;
  }();
  const double beta = 1.0 / n + 1.0 / m;
  const int K = (n + m + 3) / 2 + 1;
  const Quadrature &q = laguerre(K);
  std::array<double, NMAX> In{}, Ip{};      // ∫ for k = l − 1 and k = l + 1
  std::array<double, NMAX> Rn{}, Rm{};
  auto fill = [](int n, double y, std::array<double, NMAX> &R) {
    // R[l] = N_nl y^l L_{n−l−1}^{(2l+1)}(y), without e^(−r/n), which the quadrature's weight holds
    static const auto inv = [] { std::array<double, NMAX + 2> t{}; for (int i = 1; i < (int)t.size(); i++) t[i] = 1.0 / i; return t; }();
    double pw = 1;
    for (int l = 0; l < n; l++) {
      const int k = n - l - 1;
      const double a = 2 * l + 1;
      double l0 = 1, l1 = k == 0 ? 1 : 1 + a - y;
      for (int i = 1; i < k; i++) { const double l2 = ((2 * i + 1 + a - y) * l1 - (i + a) * l0) * inv[i + 1]; l0 = l1; l1 = l2; }
      R[l] = norm[n][l] * pw * l1;
      pw *= y;
    }
  };
  for (int i = 0; i < K; i++) {
    const double r = q.x[i] / beta;
    fill(n, 2 * r / n, Rn);
    fill(m, 2 * r / m, Rm);
    const double w = q.w[i] * r * r * r;
    for (int l = 0; l < n; l++) {
      if (l >= 1 && l - 1 < m) In[l] += w * Rn[l] * Rm[l - 1];
      if (l + 1 < m) Ip[l] += w * Rn[l] * Rm[l + 1];
    }
  }
  const double wm = 0.5 * (1.0 / (m * m) - 1.0 / (n * n));
  const double c = MU * (4.0 / 3) * ALPHA * ALPHA * ALPHA * wm * wm * wm / AU_TIME;
  for (int l = 0; l < n; l++) {
    for (int k : {l - 1, l + 1}) {
      if (k < 0 || k >= m) continue;
      const double R = (k < l ? In[l] : Ip[l]) / beta;
      out.push_back({(uint32_t)stateOf(n, l), (uint32_t)stateOf(m, k), (uint32_t)lineOf(n, m), (uint8_t)n, (uint8_t)l, (uint8_t)m, (uint8_t)k,
                     c * (std::max(l, k) / (2.0 * l + 1)) * R * R, 1.0 / (m * m) - 1.0 / (n * n)});
    }
  }
}

// The transitions grouped by the state they feed, from the ground state up (in the order given
// within each), the lines' transitions, and every state's decay rates.
void Gas::index() {
  std::vector<Transition> all = std::move(tr);
  into.assign(states + 1, 0);
  for (const Transition &t : all) into[t.to + 1]++;
  for (int i = 0; i < states; i++) into[i + 1] += into[i];
  tr.resize(all.size());
  std::vector<int> fill(into.begin(), into.end() - 1);
  for (const Transition &t : all) tr[fill[t.to]++] = t;
  gamma.assign(states, 0);
  gammaB.assign(states, 0);
  for (const Transition &t : tr) {
    gamma[t.from] += t.A;
    if (!line[t.line].trapped) gammaB[t.from] += t.A;
  }
  for (int i = 0; i < states; i++) if (extra[i] > 0) { gamma[i] += extra[i]; gammaB[i] += extra[i]; }
  lineStart.assign(lines + 1, 0);
  for (const Transition &t : tr) lineStart[t.line + 1]++;
  for (int k = 0; k < lines; k++) lineStart[k + 1] += lineStart[k];
  byLine.resize(tr.size());
  std::vector<int> at(lineStart.begin(), lineStart.end() - 1);
  for (int i = 0; i < (int)tr.size(); i++) byLine[at[tr[i].line]++] = i;
}

// Hydrogen: every nl up to n = NMAX, every allowed nl → mk; a line is n → m.
static Gas hydrogenGas() {
  Gas a;
  a.kind = GasKind::hydrogen;
  a.states = STATES; a.lines = LINES; a.ground = 1; a.mass = 1;
  a.refHz = lineHz(3, 2);
  a.E.resize(STATES); a.g.resize(STATES); a.extra.assign(STATES, 0); a.code.resize(STATES);
  for (int n = 1; n <= NMAX; n++) for (int l = 0; l < n; l++) {
    a.E[stateOf(n, l)] = MU * (1 - 1.0 / (n * n));
    a.g[stateOf(n, l)] = 2 * (2 * l + 1);
    a.code[stateOf(n, l)] = n * 100 + l;
  }
  a.extra[stateOf(2, 0)] = A_2S;
  a.line.resize(LINES);
  for (int n = 2; n <= NMAX; n++) for (int m = 1; m < n; m++) {
    Line &L = a.line[lineOf(n, m)];
    L.ratio = ratio(n, m);
    L.nm = wavelengthNm(n, m);
    L.stark = STARK * starkSize(n, m) / (0.5 * (1.0 / (m * m) - 1.0 / (n * n)));
    L.upper = stateOf(n, 0); L.lower = stateOf(m, 0);
    L.trapped = m == 1;
  }
  for (int n = 2; n <= NMAX; n++) for (int m = 1; m < n; m++) hydrogenShell(n, m, a.tr);
  a.index();
  for (int s = 0; s < DISPLAY; s++) a.display.push_back(s); // every nl up to n = 7
  return a;
}

const Gas &gasOf(GasKind kind) {
  static const Gas hydrogen = hydrogenGas();
  if (kind == GasKind::helium) { static const Gas helium = heliumGas(); return helium; }
  if (kind == GasKind::molecular) { static const Gas molecular = molecularGas(); return molecular; }
  return hydrogen;
}
const Gas &atom() { return gasOf(GasKind::hydrogen); }

Lamp lampOf(const double *P) {
  Lamp L;
  L.gas = (GasKind)std::clamp((int)P[p::gas], 0, GASES - 1);
  L.excitation = (Excitation)(int)P[p::excitation];
  L.T = P[p::temperature];
  L.laserN = std::clamp((int)std::lround(P[p::laserLevel]), 2, NMAX);
  L.caseB = P[p::caseB] > 0.5;
  L.glow = P[p::glow] * 1e-9;
  L.atoms = P[p::atoms] / 100;
  return L;
}

static void hydrogenPump(const Lamp &lamp, double *p) {
  switch (lamp.excitation) {
    case Excitation::discharge:
      hydrogenDischarge(lamp.T, NMAX, p);
      break;
    case Excitation::recombination:
      for (int n = 2; n <= NMAX; n++) for (int l = 0; l < n; l++) p[stateOf(n, l)] = recombination(n, l, lamp.T) * 1e13;
      break;
    case Excitation::laser:
      p[stateOf(lamp.laserN, 1)] = 1;
      break;
    default:
      break;
  }
}

void pump(const Lamp &lamp, double *p) {
  const Gas &a = gasOf(lamp.gas);
  for (int i = 0; i < a.states; i++) p[i] = 0;
  if (lamp.excitation == Excitation::thermal) {
    // collisions with a hot gas hold every level at its Boltzmann share N = g e^(−E/kT): each is
    // filled at the rate it empties, less what the levels above already feed it at that share
    // (never below none: a level the cascade overfills sits a little above its share)
    const double kT = KB_HARTREE * lamp.T, E0 = a.E[a.ground];
    std::vector<double> G(a.states), N(a.states);
    drain(lamp, G.data());
    for (int i = a.ground; i < a.states; i++) N[i] = a.g[i] * std::exp(-(a.E[i] - E0) * 0.5 / kT);
    for (int i = a.ground; i < a.states; i++) {
      double feed = 0;
      for (int x = a.into[i]; x < a.into[i + 1]; x++) feed += a.tr[x].A * N[a.tr[x].from];
      p[i] = std::max(0.0, G[i] * N[i] - feed);
    }
    if (lamp.gas == GasKind::molecular) shareAtoms(a, lamp, p);
    return;
  }
  if (lamp.gas == GasKind::helium) heliumPump(a, lamp, p);
  else if (lamp.gas == GasKind::molecular) molecularPump(a, lamp, p);
  else hydrogenPump(lamp, p);
}

void drain(const Lamp &lamp, double *gamma) {
  const Gas &a = gasOf(lamp.gas);
  for (int i = 0; i < a.states; i++) gamma[i] = (lamp.caseB ? a.gammaB[i] : a.gamma[i]) + (i < a.slowStates ? SLOW_CLOCK : 1) / lamp.glow;
}

void steady(const Lamp &lamp, double *N) {
  const Gas &a = gasOf(lamp.gas);
  std::vector<double> p(a.states), G(a.states);
  pump(lamp, p.data());
  drain(lamp, G.data());
  for (int i = a.states - 1; i >= 0; i--) {
    double s = p[i];
    for (int t = a.into[i]; t < a.into[i + 1]; t++) s += a.tr[t].A * N[a.tr[t].from];
    N[i] = s / G[i];
  }
}

void linePowers(const Lamp &lamp, const double *N, double *L) {
  const Gas &a = gasOf(lamp.gas);
  for (int k = 0; k < a.lines; k++) L[k] = 0;
  for (const Transition &t : a.tr) {
    if (lamp.caseB && a.line[t.line].trapped) continue;
    L[t.line] += t.A * N[t.from] * t.e;
  }
}

// The angular factor of nlj → mkj′ within nl → mk: the share (2j + 1)/2(2l + 1) of nl in j, times
// (2j′ + 1)(2l + 1) {k ½ j′; j 1 l}², which sums to 1 over j′ for each j (so the rates add up to A).
// It depends on l, k = l ± 1, j = l ± ½ and j′ = k ± ½ alone: a table.
static double angular(int l, int k, int tj, int tk) {
  static const auto table = [] {
    std::array<std::array<double, 8>, NMAX> t{};
    for (int l = 0; l < NMAX; l++)
      for (int d = 0; d < 2; d++)
        for (int a = 0; a < 2; a++)
          for (int b = 0; b < 2; b++) {
            const int k = l + (d ? 1 : -1), tj = 2 * l + (a ? 1 : -1), tk = 2 * k + (b ? 1 : -1);
            if (k < 0 || tj < 1 || tk < 1) continue;
            const double s6 = sixj(2 * k, 1, tk, tj, 2, 2 * l);
            t[l][4 * d + 2 * a + b] = (tj + 1) / (2.0 * (2 * l + 1)) * (tk + 1) * (2 * l + 1) * s6 * s6;
          }
    return t;
  }();
  return table[l][4 * (k > l) + 2 * (tj > 2 * l) + (tk > 2 * k)];
}

// Hydrogen's line n → m by (j, j′), j′ = j or j ± 1: slot 3(j − ½) + (j′ − j + 1); their ratios
// times `scale` (the reference line's frequency over Hα's).
int hydrogenComponents(const Gas &a, int line, int hline, const double *N, double alphaScale, double scale, Component *out) {
  const Pair pr = lineLevels(hline);
  double w[3 * NMAX] = {};
  for (int x = a.lineStart[line]; x < a.lineStart[line + 1]; x++) {
    const Transition &t = a.tr[a.byLine[x]];
    const double rate = t.A * N[t.from];
    if (!(rate > 0)) continue;
    for (int tj : {2 * t.l - 1, 2 * t.l + 1}) {
      if (tj < 1) continue;
      for (int tk : {2 * t.k - 1, 2 * t.k + 1}) {
        if (tk < 1 || std::abs(tj - tk) > 2) continue;
        w[3 * ((tj - 1) / 2) + (tk - tj + 2) / 2] += rate * angular(t.l, t.k, tj, tk);
      }
    }
  }
  double total = 0;
  for (int i = 0; i < 3 * pr.n; i++) total += w[i];
  // Dirac's shifts for this α, every n and j (cached: the engine asks for every line at once)
  static double cachedScale = -1;
  static std::array<std::array<double, NMAX>, NMAX + 1> shift;
  if (alphaScale != cachedScale) {
    for (int n = 1; n <= NMAX; n++) for (int i = 0; i < n; i++) shift[n][i] = diracShift(n, i + 0.5, alphaScale);
    cachedScale = alphaScale;
  }
  int count = 0;
  const double bohr = 0.5 * MU * (1.0 / (pr.m * pr.m) - 1.0 / (pr.n * pr.n));
  for (int i = 0; i < 3 * pr.n; i++) {
    if (!(w[i] > 0)) continue;
    const int tj = 2 * (i / 3) + 1, tk = tj + 2 * (i % 3) - 2;
    const double dE = bohr + shift[pr.n][(tj - 1) / 2] - shift[pr.m][(tk - 1) / 2];
    out[count++] = {tj, tk, dE / (0.5 * MU * HALPHA) * scale, w[i] / total};
  }
  return count;
}

int components(GasKind gas, int line, const double *N, double alphaScale, Component *out) {
  const Gas &a = gasOf(gas);
  if (gas == GasKind::helium) return heliumComponents(a, line, alphaScale, out);
  if (gas == GasKind::molecular) {
    // the atoms' lines as hydrogen's; the molecule's are one tone each (no fine structure here)
    if (line >= a.atomLines) return hydrogenComponents(a, line, line - a.atomLines, N, alphaScale, a.line[line].ratio / ratio(lineLevels(line - a.atomLines).n, lineLevels(line - a.atomLines).m), out);
    out[0] = {0, 0, a.line[line].ratio, 1};
    return 1;
  }
  return hydrogenComponents(a, line, line, N, alphaScale, 1, out);
}

// ∫₀^∞ e^(−s) f(s) ds by Gauss–Laguerre (24 points: both integrands are smooth and slow)
template <class F> static double laguerreIntegral(F f) {
  const Quadrature &q = laguerre(24);
  double s = 0;
  for (int i = 0; i < 24; i++) s += q.w[i] * f(q.x[i]);
  return s;
}
// P(y) = max(0.2, 0.276 e^y E₁(y)), with e^y E₁(y) = ∫ e^(−s)/(y + s) ds (y ≥ 0.5 here: ΔE ≫ kT)
double vanRegemorter(double y) { return std::max(0.2, 0.276 * laguerreIntegral([y](double x) { return 1 / (std::max(y, 0.5) + x); })); }
// Ω(E) = Ω₀ (ΔE/E)² over the Maxwellian above threshold: ∫ e^(−s) / (1 + u s)² ds
double exchangeShape(double u) { return laguerreIntegral([u](double x) { return 1 / ((1 + u * x) * (1 + u * x)); }); }

// The step response.

Glow::Glow() {
  // room for the largest gas, so that build() never allocates (it runs on the audio thread)
  int lines = 0, states = 0, tr = 0;
  for (int k = 0; k < GASES; k++) {
    const Gas &a = gasOf((GasKind)k);
    lines = std::max(lines, a.lines); states = std::max(states, a.states); tr = std::max(tr, (int)a.tr.size());
  }
  const int keep = std::min(lines, std::max(LINES, 3 * BAND_KEPT));
  for (Grid &g : grids) {
    g.table.reserve((size_t)ROWS * keep);
    g.pops.reserve((size_t)ROWS * DISPLAY);
    g.cols.reserve(keep); g.disp.reserve(DISPLAY);
  }
  kept.reserve(lines); order.reserve(lines); clockOf.reserve(lines); steadyPower.reserve(lines); width.reserve(lines); keptOf.reserve(lines);
  colOf.reserve(lines); dispCol.reserve(DISPLAY);
  acc.reserve(lines); compStart.reserve(lines + 1); comps.reserve((size_t)keep * 8);
  p.reserve(states); G.reserve(states); N.reserve(states); Nold.reserve(states); Nss.reserve(states);
}

void Glow::build(const Lamp &L) {
  lamp = L;
  gas = &gasOf(L.gas);
  const Gas &a = *gas;
  p.assign(a.states, 0); G.assign(a.states, 0); Nss.assign(a.states, 0);
  pump(lamp, p.data());
  drain(lamp, G.data());
  steady(lamp, Nss.data());
  acc.assign(a.lines, 0);
  linePowers(lamp, Nss.data(), acc.data());
  const double top = *std::max_element(acc.begin(), acc.end());
  kept.clear(); steadyPower.clear(); width.clear(); clockOf.clear();
  keptOf.assign(a.lines, -1);
  total = 0;
  // past hydrogen's few lines, each band (ultraviolet, visible, infrared) keeps its strongest
  // BAND_KEPT: the quieter ones are far below anything the engine plays
  if (a.kind != GasKind::hydrogen) {
    for (int band = 0; band < 3; band++) {
      order.clear();
      for (int k = 0; k < a.lines; k++) {
        const double nm = a.line[k].nm;
        if (acc[k] > KEPT * top && (nm < 380 ? 0 : nm <= 750 ? 1 : 2) == band) order.push_back(k);
      }
      if ((int)order.size() <= BAND_KEPT) continue;
      std::nth_element(order.begin(), order.begin() + BAND_KEPT, order.end(), [&](int x, int y) { return acc[x] > acc[y]; });
      for (size_t i = BAND_KEPT; i < order.size(); i++) acc[order[i]] = 0;
    }
  }
  for (int k = 0; k < a.lines; k++) {
    if (!(acc[k] > KEPT * top)) continue;
    keptOf[k] = (int)kept.size();
    kept.push_back(k);
    steadyPower.push_back(acc[k]);
    total += acc[k];
  }
  for (size_t j = 0; j < kept.size(); j++) clockOf.push_back(a.line[kept[j]].upper < a.slowStates ? 1 : 0);
  // natural widths from both levels' rates out, weighted by each transition's steady power: their
  // light (trapped or not) and the glow's drain, which cuts the wave short as a decay does (the
  // ground state, where the trapped lines end, does not drain)
  const auto drained = [&](int i) { return (i < a.slowStates ? SLOW_CLOCK : 1) / lamp.glow; };
  for (size_t j = 0; j < kept.size(); j++) {
    double w = 0, s = 0;
    for (int x = a.lineStart[kept[j]]; x < a.lineStart[kept[j] + 1]; x++) {
      const Transition &t = a.tr[a.byLine[x]];
      const double r = t.A * Nss[t.from];
      w += r * (a.gamma[t.from] + drained(t.from) + a.gamma[t.to] + (a.line[t.line].trapped ? 0 : drained(t.to)));
      s += r;
    }
    width.push_back(s > 0 ? w / s / (2 * PI) : 0);
  }
  alphaScale = -1;
  // the grids: the fast levels', and the slow ladder's, if the gas has one
  Grid &f = grids[0], &sl = grids[1];
  f.on = true; f.lo = a.slowStates; f.hi = a.states; f.first = std::max(a.ground, a.slowStates);
  sl.on = a.slowStates > 0; sl.lo = 0; sl.hi = a.slowStates; sl.first = 0;
  // the slow ladder is fed by the fast levels' steady glow, as part of its pump
  for (int i = 0; i < a.slowStates; i++)
    for (int x = a.into[i]; x < a.into[i + 1]; x++) if ((int)a.tr[x].from >= a.slowStates) p[i] += a.tr[x].A * Nss[a.tr[x].from];
  colOf.assign(kept.size(), 0);
  dispCol.assign(a.display.size(), 0);
  N.assign(a.states, 0);
  Nold.assign(a.states, 0);
  for (int c = 0; c < 2; c++) {
    Grid &g = grids[c];
    g.cols.clear(); g.disp.clear();
    for (size_t j = 0; j < kept.size(); j++) if (clockOf[j] == c) { colOf[j] = (int)g.cols.size(); g.cols.push_back((int)j); }
    for (size_t s = 0; s < a.display.size(); s++) if ((a.display[s] < a.slowStates ? 1 : 0) == c) { dispCol[s] = (int)g.disp.size(); g.disp.push_back((int)s); }
    if (!g.on) { g.computed = 0; continue; }
    // the grid: linear over the fastest level's first four lives (a row every 0.06 of one), then
    // geometric out to 25 lives of the slowest
    double gmax = 0, gmin = INFINITY;
    for (int i = g.first; i < g.hi; i++) { gmax = std::max(gmax, G[i]); gmin = std::min(gmin, G[i]); }
    g.tauS = 4 / gmax;
    g.h = std::log(1 + 25 / gmin / g.tauS) / (ROWS - 1);
    g.table.assign((size_t)ROWS * g.cols.size(), 0.0f);
    g.pops.assign((size_t)ROWS * g.disp.size(), 0.0f);
    g.t = 0;
    g.computed = 1; // row 0: t = 0, nothing lit yet
  }
  built = true;
}

void Glow::tune(double scale) {
  if (scale == alphaScale) return;
  alphaScale = scale;
  comps.clear(); compStart.clear();
  Component c[MAX_COMPONENTS];
  for (size_t j = 0; j < kept.size(); j++) {
    compStart.push_back((int)comps.size());
    const int n = components(lamp.gas, kept[j], Nss.data(), scale, c);
    for (int i = 0; i < n; i++) comps.push_back(c[i]);
  }
  compStart.push_back((int)comps.size());
}

double Glow::timeOf(int row, int clock) const { const Grid &g = grids[clock]; return g.tauS * std::expm1(g.h * row); }

// One step of a grid's cascade, from its top state down: each level relaxes exactly toward its
// pump and feed, with the feed averaged over the step from the levels above, which have already
// stepped. (The slow ladder's feed from the fast levels is in its pump.)
void Glow::step(Grid &g, double dt) {
  const Gas &a = *gas;
  for (int i = g.lo; i < g.hi; i++) Nold[i] = N[i];
  for (int i = g.hi - 1; i >= g.first; i--) {
    double feed = p[i];
    for (int k = a.into[i]; k < a.into[i + 1]; k++) {
      const Transition &x = a.tr[k];
      if ((int)x.from >= g.hi) continue;
      feed += x.A * 0.5 * (Nold[x.from] + N[x.from]);
    }
    const double e = std::exp(-G[i] * dt);
    N[i] = N[i] * e + feed * (1 - e) / G[i];
  }
}

void Glow::record(Grid &g, int row) {
  const Gas &a = *gas;
  for (int j : g.cols) acc[j] = 0;
  for (const Transition &x : a.tr) {
    if ((int)x.from < g.lo || (int)x.from >= g.hi) continue;
    const int j = keptOf[x.line];
    if (j >= 0) acc[j] += x.A * N[x.from] * x.e;
  }
  float *r = &g.table[(size_t)row * g.cols.size()];
  for (size_t c = 0; c < g.cols.size(); c++) r[c] = (float)acc[g.cols[c]];
  float *q = &g.pops[(size_t)row * g.disp.size()];
  for (size_t c = 0; c < g.disp.size(); c++) q[c] = (float)N[a.display[g.disp[c]]];
}

bool Glow::ensureGrid(Grid &g, double time, int &maxRows) {
  const int c = &g == &grids[0] ? 0 : 1;
  while (g.computed < ROWS && timeOf(g.computed - 1, c) < time && maxRows-- > 0) {
    const double t1 = timeOf(g.computed, c);
    const double dt = (t1 - g.t) / 2;
    step(g, dt); step(g, dt);
    g.t = t1;
    record(g, g.computed);
    g.computed++;
  }
  return g.computed == ROWS || timeOf(g.computed - 1, c) >= time;
}

bool Glow::ensure(double time, int maxRows) {
  if (!built) return false;
  return ensureGrid(grids[0], time, maxRows);
}
bool Glow::ensure(double time, double tSlow, int maxRows) {
  if (!built) return false;
  const bool done = ensureGrid(grids[0], time, maxRows);
  return grids[1].on ? ensureGrid(grids[1], tSlow, maxRows) && done : done;
}

// a row's value at time t, linear between the rows (the last computed row past them)
static double lerpRows(const std::vector<float> &v, size_t width, int computed, double x, size_t j) {
  const int i = (int)x;
  if (i >= computed - 1) return v[(size_t)(computed - 1) * width + j];
  const double f = x - i;
  const float *r = &v[(size_t)i * width + j];
  return r[0] + f * (r[width] - r[0]);
}
double Glow::powerAt(int j, double time) const {
  const Grid &g = grids[clockOf[j]];
  if (!(time > 0)) return 0;
  return lerpRows(g.table, g.cols.size(), g.computed, std::log1p(time / g.tauS) / g.h, colOf[j]);
}
double Glow::powerAtRow(int j, double row) const {
  if (!(row >= 0)) return 0;
  const Grid &g = grids[clockOf[j]];
  return lerpRows(g.table, g.cols.size(), g.computed, row, colOf[j]);
}
double Glow::popAt(int s, double time, double tSlow) const {
  const int c = gas->display[s] < gas->slowStates ? 1 : 0;
  const Grid &g = grids[c];
  const double t = c ? tSlow : time;
  if (!(t > 0)) return 0;
  return lerpRows(g.pops, g.disp.size(), g.computed, std::log1p(t / g.tauS) / g.h, dispCol[s]);
}

double Rng::uniform() {
  uint32_t t = (s += 0x6D2B79F5u);
  t = (t ^ (t >> 15)) * (t | 1u);
  t ^= t + (t ^ (t >> 7)) * (t | 61u);
  return ((t ^ (t >> 14)) >> 8) / 16777216.0;
}
double Rng::gauss() { return (uniform() + uniform() - 1) * 2.449489742783178; } // √6

} // namespace forte::hydrogen
