// tines-model.cpp — the tine piano key's mechanics (tines-model.h).

#include "tines-model.h"

#include <algorithm>
#include <cmath>
#include <cstring>

#include "forte/linalg.h"

namespace forte::tines {

static double clamp(double x, double a, double b) { return std::min(b, std::max(a, x)); }
static double tKey(int m) { return clamp((double)(m - KEY_LO) / (KEY_HI - KEY_LO), 0, 1); } // past E1–E7: its ends

double keyFreq(int m) { return 440 * std::pow(2.0, (m - 69) / 12.0); }

// The factory's striking line (Rhodes service manual, chapter 4): 2 1/4 inches from the clamp at the
// lowest tine, 1/8 inch at the highest, and here an exponential between them, as the tines' lengths go.
double strikeLine(int m) { return 57.15e-3 * std::pow(3.175 / 57.15, (double)(m - KEY_MIN) / (KEY_MAX - KEY_MIN)); }

std::string noteName(int m) {
  static const char *const NAMES[12] = {"C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"};
  return std::string(NAMES[m % 12]) + std::to_string(m / 12 - 1);
}

// Hermite cubic shape functions on an element of length l at ξ ∈ [0,1].
static std::array<double, 4> hermite(double xi, double l) {
  return {1 - 3 * xi * xi + 2 * std::pow(xi, 3), l * (xi - 2 * xi * xi + std::pow(xi, 3)), 3 * xi * xi - 2 * std::pow(xi, 3),
          l * (-xi * xi + std::pow(xi, 3))};
}

Cantilever cantilever(double L, double d, double ms, double s, int nel, int nModes) {
  const double E = STEEL.E, rho = STEEL.rho;
  const double A = (PI * d * d) / 4, I = (PI * std::pow(d, 4)) / 64, EI = E * I, mu = rho * A;
  const double l = L / nel;
  const int NF = 2 * (nel + 1);
  std::vector<double> Kf((size_t)NF * NF, 0.0), Mf((size_t)NF * NF, 0.0);
  const double ke[4][4] = {{12, 6 * l, -12, 6 * l}, {6 * l, 4 * l * l, -6 * l, 2 * l * l}, {-12, -6 * l, 12, -6 * l}, {6 * l, 2 * l * l, -6 * l, 4 * l * l}};
  const double me[4][4] = {{156, 22 * l, 54, -13 * l}, {22 * l, 4 * l * l, 13 * l, -3 * l * l}, {54, 13 * l, 156, -22 * l}, {-13 * l, -3 * l * l, -22 * l, 4 * l * l}};
  const double kc = EI / std::pow(l, 3), mc = (mu * l) / 420;
  for (int e = 0; e < nel; e++) {
    const int dof[4] = {2 * e, 2 * e + 1, 2 * e + 2, 2 * e + 3};
    for (int a = 0; a < 4; a++) for (int b = 0; b < 4; b++) {
      Kf[dof[a] * NF + dof[b]] += kc * ke[a][b];
      Mf[dof[a] * NF + dof[b]] += mc * me[a][b];
    }
  }
  if (ms > 0) {
    const int e = std::min(nel - 1, (int)std::floor(s / l));
    const double xi = s / l - e;
    const auto Nv = hermite(xi, l);
    const int dof[4] = {2 * e, 2 * e + 1, 2 * e + 2, 2 * e + 3};
    for (int a = 0; a < 4; a++) for (int b = 0; b < 4; b++) Mf[dof[a] * NF + dof[b]] += ms * Nv[a] * Nv[b];
  }
  // rigid translation of the whole tine (incl. the clamped node)
  std::vector<double> g(NF, 0.0);
  for (int i = 0; i < NF; i++) for (int j = 0; j < NF; j += 2) g[i] += Mf[i * NF + j];
  double mt = 0;
  for (int i = 0; i < NF; i += 2) mt += g[i];
  // clamp node 0
  const int N = NF - 2;
  Matrix K(N, N), M(N, N);
  for (int i = 0; i < N; i++) for (int j = 0; j < N; j++) { K(i, j) = Kf[(i + 2) * NF + j + 2]; M(i, j) = Mf[(i + 2) * NF + j + 2]; }
  const int nv = std::min(nModes, N);
  Cantilever c;
  c.L = L; c.d = d; c.mu = mu; c.EI = EI; c.mt = mt; c.ms = ms; c.s = s; c.nel = nel; c.N = N; c.nModes = nv;
  const auto eig = genEig(K, M);
  if (!eig) { c.nModes = 0; return c; }
  c.X.assign((size_t)N * nv, 0.0);
  for (int n = 0; n < nv; n++) {
    c.omega.push_back(std::sqrt(eig->lambda[n]));
    for (int i = 0; i < N; i++) c.X[i * nv + n] = eig->X(i, n);
    double G = 0;
    for (int i = 0; i < N; i++) G += c.X[i * nv + n] * g[i + 2];
    // sign: tip displacement positive
    const double tip = c.X[(N - 2) * nv + n];
    if (tip < 0) { for (int i = 0; i < N; i++) c.X[i * nv + n] *= -1; G = -G; }
    c.Gamma.push_back(G);
  }
  return c;
}

double Cantilever::shape(int n, double x) const {
  const double l = L / nel, xx = clamp(x, 0, L);
  const int e = std::min(nel - 1, (int)std::floor(xx / l));
  const double xi = xx / l - e;
  const auto Nv = hermite(xi, l);
  auto dofVal = [&](int gd) { return gd < 2 ? 0.0 : X[(gd - 2) * nModes + n]; };
  return Nv[0] * dofVal(2 * e) + Nv[1] * dofVal(2 * e + 1) + Nv[2] * dofVal(2 * e + 2) + Nv[3] * dofVal(2 * e + 3);
}

// The harp's pickups stand further from the bass tines, which swing further: at the default 1.7 mm at
// middle C, 3.2 mm at E1 (the manual's widest, 1/8 inch) and 0.8 mm at E7, an exponential between.
static constexpr double GAP_END = 0.245; // E7's gap over E1's
Pickup pickupFor(int m, const double *P) {
  const double gap = P[p::gap] * 1e-3 * std::pow(GAP_END, tKey(m) - tKey(60)); // the knob's at middle C
  const double wid = std::sqrt(gap * gap + std::pow(P[p::poleRadius] * 1e-3, 2));
  const double gain = std::pow(10.0, (P[p::voicing] * std::log2(keyFreq(m) / 261.63)) / 20);
  return {gap, wid, P[p::offset] * wid, gain};
}

// Young's modulus of a rubber of Shore A hardness S, in MPa (Gent 1958).
static double gent(double S) { return 0.0981 * (56 + 7.62336 * S) / (0.137505 * (254 - 2.54 * S)); }

// The factory's tips (service manual, chapter 4): neoprene of 30, 50, 70 and 90 durometer up the
// keyboard, and "wrapped (extra hard)" ones from C♯6, taken here as 95. The stiffness follows their
// modulus, read between the middles of their ranges so that no step is heard where they change.
HammerTip hammerDefaults(int m) {
  const double t = tKey(m);
  static constexpr double KEY[] = {36, 55.5, 65.5, 77.5, 96.5}, SHORE[] = {30, 50, 70, 90, 95};
  const double x = clamp(m, KEY[0], KEY[4]);
  int i = 0;
  while (i < 3 && x > KEY[i + 1]) i++;
  const double a = (x - KEY[i]) / (KEY[i + 1] - KEY[i]), E = std::pow(gent(SHORE[i]), 1 - a) * std::pow(gent(SHORE[i + 1]), a);
  return {4.5e-3 * (1 - t) + 4e-3 * t, 8e6 * E / gent(30), 2.0};
}

// The air's drag on a cylinder moving across it, ½ρC_d·d·|v|v on each metre: from a mode of unit
// mass and shape φ swinging by Q at ω it takes, a cycle, what a loss of (4/3π)·½ρC_d·d·∫|φ|³dx·ωQ
// nepers a second does. Here over the tip's swing A = Q·φ(L). C_d = 1.2, the plateau's (Re of a few
// hundred at a loud note's tip).
static double airDrag(const KeyModel &km, const VoiceData &v, double d) {
  const int f = fundamentalOf(v.pk.data(), v.freq.data(), v.n);
  if (f < 0) return 0;
  const double RHO = 1.2, CD = 1.2;
  const int col = km.modes[f].col, nx = 48;
  double I = 0;
  for (int i = 0; i <= nx; i++) { // Simpson
    double y = km.X[km.iu * km.n + col];
    for (int j = 0; j < km.nq; j++) y += km.tine.shape(j, km.tine.L * i / nx) * km.X[(1 + j) * km.n + col];
    I += (i == 0 || i == nx ? 1 : i % 2 ? 4 : 2) * std::pow(std::fabs(y), 3);
  }
  I *= km.tine.L / nx / 3;
  return 4 / (3 * PI) * 0.5 * RHO * CD * d * I / std::fabs(v.pk[f]);
}

KeyModel computeKey(int m, const double *P, double fs) {
  KeyModel km;
  // the key's pitch in the keyboard's tuning (exactly keyFreq at the defaults): the tine is cut,
  // and its tone bar and grommet tuned, to it; the voicing and the pickup stay the key's
  const double f0 = keyFreq(m) * tuningOf(P).ratio(m), om0 = 2 * PI * f0;
  const double d = P[p::tineDiameter] * 1e-3;
  const double mu = STEEL.rho * PI * d * d / 4;
  // geometry is self-similar in L (spring mass ∝ tine mass, position ∝ L), so f₁ ∝ 1/L²: solve
  // once at 10 cm, then scale the length to tune the key
  const double Lr = 0.1;
  const Cantilever ref = cantilever(Lr, d, P[p::springMass] * mu * Lr, P[p::springPos] * Lr, 16, 1);
  if (ref.nModes < 1) return km;
  const double L = Lr * std::sqrt(ref.omega[0] / om0);
  const double fmax = std::min(18000.0, 0.45 * 2 * fs);
  Cantilever tine = cantilever(L, d, P[p::springMass] * mu * L, P[p::springPos] * L, 24, MAX_TINE_MODES);
  if (tine.nModes < 1) return km;
  int nq = 0;
  while (nq < tine.nModes && tine.omega[nq] / (2 * PI) < fmax) nq++;
  nq = std::max(1, nq);

  // tone bar, block, mount
  const double Mb = std::max(1e-6, P[p::barMass] * tine.mt);
  const double omB = om0 * std::pow(2.0, P[p::barTune] / 1200);
  const double Gb = std::sqrt(0.75 * Mb); // a stiff bar turning on its thin neck: Γ² = (M/2)²/(M/3)
  // mounting block + effective harp mass on a rubber grommet; the grommet's resonance is set per
  // register, as a fraction of the note frequency
  const double M0 = P[p::blockMass] * tine.mt;
  const double K0 = M0 * std::pow(P[p::mountRatio] * om0, 2);
  const double c0 = 2 * P[p::mountDamp] * std::sqrt(K0 * M0);

  const int n = nq + 2, iu = 0, ip = nq + 1;
  Matrix Mm = Matrix::Zero(n, n), Km = Matrix::Zero(n, n);
  Mm(0, 0) = tine.mt + Mb + M0;
  for (int j = 0; j < nq; j++) {
    Mm(iu, 1 + j) = Mm(1 + j, iu) = tine.Gamma[j];
    Mm(1 + j, 1 + j) = 1;
    Km(1 + j, 1 + j) = std::pow(tine.omega[j], 2);
  }
  Mm(iu, ip) = Mm(ip, iu) = Gb;
  Mm(ip, ip) = 1;
  Km(0, 0) = K0;
  Km(ip, ip) = omB * omB;
  const auto eig = genEig(Km, Mm);
  if (!eig) return km;
  const Vector &lambda = eig->lambda;
  const Matrix &X = eig->X;

  // damping (diagonal in the uncoupled coordinates) projected onto coupled modes
  const double b1 = 0.25 * P[p::tineLoss], b3 = 4e-8 * P[p::hfLoss];
  std::vector<double> cDiag(n, 0.0);
  cDiag[0] = c0;
  for (int j = 0; j < nq; j++) cDiag[1 + j] = 2 * (b1 + b3 * std::pow(tine.omega[j], 2));
  // the bell (mode 2) dies faster still in the bass: 0.5 s at E2, not the 7 s that steel's own loss
  // would leave it. A fit to a recorded 1977 Mark I (tines/README.md), its cause unknown.
  if (nq > 1) cDiag[2] += 2 * 13 * (P[p::hfLoss] / 0.7) / (1 + std::pow(tine.omega[1] / (2 * PI * 1000), 4));
  cDiag[ip] = 2 * 0.12 * P[p::barLoss];

  const double line = strikeLine(m), xh = clamp(P[p::strike] * line, 0.02 * L, 0.6 * L);
  const double xd = 0.6 * L; // damper felt
  std::vector<double> phiH, phiTip, phiD;
  for (int j = 0; j < nq; j++) { phiH.push_back(tine.shape(j, xh)); phiTip.push_back(tine.shape(j, L)); phiD.push_back(tine.shape(j, xd)); }

  // the strike points a note's own slide reads between (STRIKES)
  std::vector<double> phiS((size_t)STRIKES * nq);
  for (int g = 0; g < STRIKES; g++) {
    const double xg = clamp((STRIKE_LO + (STRIKE_HI - STRIKE_LO) * g / (STRIKES - 1)) * line, 0.02 * L, 0.6 * L);
    for (int j = 0; j < nq; j++) phiS[(size_t)g * nq + j] = tine.shape(j, xg);
  }
  std::vector<std::array<double, STRIKES>> wsOf;

  std::vector<Mode> modes;
  for (int k = 0; k < n; k++) {
    const double om = std::sqrt(std::max(lambda[k], 0.0));
    auto col = [&](int i) { return X(i, k); };
    double sig = 0, w = col(iu), pk = col(iu), wd = col(iu), tineE = 0;
    for (int i = 0; i < n; i++) sig += 0.5 * cDiag[i] * std::pow(col(i), 2);
    for (int j = 0; j < nq; j++) {
      w += phiH[j] * col(1 + j);
      pk += phiTip[j] * col(1 + j);
      wd += phiD[j] * col(1 + j);
      tineE += std::pow(col(1 + j), 2);
    }
    // rough energy split (ignores the inertial cross terms)
    const double barE = std::pow(col(ip), 2), blockE = Mm(0, 0) * std::pow(col(iu), 2), tot = tineE + barE + blockE;
    modes.push_back({k, om / (2 * PI), sig, w, pk, std::pow(wd / phiD[0], 2), tineE / tot, barE / tot, blockE / tot});
    std::array<double, STRIKES> wg{};
    for (int g = 0; g < STRIKES; g++) {
      wg[g] = col(iu);
      for (int j = 0; j < nq; j++) wg[g] += phiS[(size_t)g * nq + j] * col(1 + j);
    }
    wsOf.push_back(wg);
  }
  // keep audible modes
  std::vector<std::array<double, STRIKES>> wsKept;
  for (size_t i = 0; i < modes.size(); i++) if (modes[i].f < 0.45 * 2 * fs && modes[i].f > 5) { km.modes.push_back(modes[i]); wsKept.push_back(wsOf[i]); }

  const HammerTip hd = hammerDefaults(m);
  const Pickup pu = pickupFor(m, P);
  km.ok = true;
  km.key = m;
  Info &info = km.info;
  info.key = m; info.f0 = f0; info.L = L; info.d = d; info.mt = tine.mt; info.ms = tine.ms; info.s = tine.s; info.xh = xh; info.line = line;
  for (int j = 0; j < nq; j++) info.tineRatios.push_back(tine.omega[j] / tine.omega[0]);
  info.f1tine = tine.omega[0] / (2 * PI); info.Mb = Mb; info.M0 = M0; info.fBar = omB / (2 * PI); info.gap = pu.gap; info.wid = pu.wid;
  km.nq = nq; km.xh = xh;
  km.n = n; km.iu = iu; km.ip = ip;
  km.X.resize((size_t)n * n);
  for (int i = 0; i < n; i++) for (int c = 0; c < n; c++) km.X[i * n + c] = X(i, c);
  km.tine = std::move(tine);

  VoiceData &v = km.voice;
  v.key = m; v.n = (int)km.modes.size();
  for (int i = 0; i < v.n; i++) {
    const Mode &md = km.modes[i];
    v.freq[i] = md.f; v.sigma[i] = md.sigma; v.dampW[i] = md.dampW; v.w[i] = md.w; v.pk[i] = md.pk;
    for (int g = 0; g < STRIKES; g++) v.ws[(size_t)i * STRIKES + g] = wsKept[i][g];
  }
  v.hammer = {hd.mass * P[p::hammerMass], hd.K * P[p::hardness], hd.p + P[p::tipExp], P[p::hysteresis]};
  v.pickup = pu;
  v.hasDamper = m <= 94;
  v.air = airDrag(km, v, d);
  return km;
}

bool isModelParam(int i) {
  switch (i) {
    case p::tineDiameter: case p::springMass: case p::springPos: case p::strike:
    case p::barMass: case p::barTune: case p::blockMass: case p::mountRatio: case p::mountDamp:
    case p::hardness: case p::tipExp: case p::hammerMass: case p::hysteresis:
    case p::tineLoss: case p::hfLoss: case p::barLoss:
    // the keyboard's tuning: every key's pitch
    case p::pitch: case p::temperament: case p::tuningRoot: case p::cents1: case p::cents2: case p::cents3: case p::cents4:
    case p::cents5: case p::cents6: case p::cents7: case p::cents8: case p::cents9: case p::cents10: case p::cents11: return true;
    default: return false;
  }
}

// FNV-1a over the values' bits (−0 as 0), kept below 2⁵² so a double carries it exactly.
uint64_t modelVersion(const double *P, double fs) {
  uint64_t h = 1469598103934665603ull;
  auto add = [&](double v) {
    v += 0.0;
    uint64_t b;
    std::memcpy(&b, &v, 8);
    for (int k = 0; k < 8; k++) { h ^= (b >> (8 * k)) & 0xff; h *= 1099511628211ull; }
  };
  add(fs);
  for (int i = 0; i < p::count; i++) if (isModelParam(i)) add(P[i]);
  return (h & ((1ull << 52) - 1)) | 1; // never 0
}

int packVoiceData(const VoiceData &d, double *out) {
  const double head[PACK_HEAD] = {(double)d.version, (double)d.key, (double)d.n, d.hammer.mass, d.hammer.K, d.hammer.p, d.hammer.alpha,
                                  d.pickup.gap, d.pickup.wid, d.pickup.yoff, d.pickup.gain, d.hasDamper ? 1.0 : 0.0, d.air};
  std::memcpy(out, head, sizeof head);
  double *o = out + PACK_HEAD;
  const int n = d.n;
  for (const std::array<double, MAX_MODES> *a : {&d.freq, &d.sigma, &d.dampW, &d.w, &d.pk}) { std::copy_n(a->begin(), n, o); o += n; }
  std::copy_n(d.ws.begin(), STRIKES * n, o);
  return PACK_HEAD + (5 + STRIKES) * n;
}

bool unpackVoiceData(const double *in, int count, VoiceData &d) {
  if (count < PACK_HEAD) return false;
  const int n = (int)in[2];
  if (n < 0 || n > MAX_MODES || count < PACK_HEAD + (5 + STRIKES) * n) return false;
  d = VoiceData{};
  d.version = (uint64_t)in[0]; d.key = (int)in[1]; d.n = n;
  d.hammer = {in[3], in[4], in[5], in[6]};
  d.pickup = {in[7], in[8], in[9], in[10]};
  d.hasDamper = in[11] != 0; d.air = in[12];
  const double *o = in + PACK_HEAD;
  for (std::array<double, MAX_MODES> *a : {&d.freq, &d.sigma, &d.dampW, &d.w, &d.pk}) { std::copy_n(o, n, a->begin()); o += n; }
  std::copy_n(o, STRIKES * n, d.ws.begin());
  return true;
}

int fundamentalOf(const double *pk, const double *f, int n) {
  double top = 0;
  for (int i = 0; i < n; i++) top = std::max(top, std::fabs(pk[i]));
  int at = -1;
  for (int i = 0; i < n; i++) if (std::fabs(pk[i]) >= 0.3 * top && (at < 0 || f[i] < f[at])) at = i;
  return at;
}

double flux(double Y, double w) { return std::pow(1 + std::pow(Y / w, 2), -1.5); }

} // namespace forte::tines
