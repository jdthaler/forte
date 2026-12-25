// 2dcft-engine.cpp — the 2d CFTs' engine (2dcft-engine.h).

#include "2dcft-engine.h"

#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <iterator>

#include "forte/dsp.h"
#include "forte/fdlibm.h"
#include "forte/lift.h"
#include "2dcft-warm.h" // (the hot twist field's line keys: warm::TWIST)

namespace forte::cft {

namespace fd = forte::fdlibm;

constexpr double OUT = 0.04;      // a line's amplitude for a ring holding one quantum in it alone, √2 of it
constexpr double EPS_END = 1e-9;  // quanta under which a ring is silent (115 dB under a hard strike)
constexpr double START = 0.01;    // a line that joins starts this far under its amplitude and swells in a chunk
constexpr double R_GLIDE = 0.05;  // s: the radius follows its control or the wheel this fast, the rim speed its control or finger
// A gliding flux lands once within this of where it goes, and its lines that meet there (at a whole or a half
// quantum) merge, rather than sound on as two a hair apart, beating too slowly to hear at a phase the glide left.
constexpr double FLUX_LAND = 1e-3;
constexpr double B_GLIDE = 0.02;  // s: and a bend this fast
constexpr int CHUNK = 128;        // samples between the rings' updates
constexpr double SWELL_T = 0.01;  // s: a line that joins or leaves a sounding ring (not at a strike) fades over this, 60 dB
constexpr double PSI_T = 0.02;    // s: each pickup's weight on a line follows the controls this fast
constexpr double CHUNK_TOL = 1e-6; // a ringing ring's ln⟨Δ⟩ is solved this near its energy's each chunk (Ring::update)
// A gliding mass lands once within this of where it goes: a ring whose mass goes back to 0 has every group of its
// lines one line again (MASS_MERGE: the R sector's parted first, by the zero mode's |μ|) when it lands, and the
// critical ring takes them on.
constexpr double MASS_LAND = 1e-6;
// A massive ring's group of patterns (2dcft-massive.h) is one line while its energies are within this of each
// other (as at μ = 0, where they are one Δ: so a mass that comes up from 0 parts them smoothly), else a line each.
constexpr double MASS_MERGE = 1e-5;
constexpr double MASS_TOL = 1e-5; // a ring whose mass glides has its ln⟨E⟩ solved this near its energy's each chunk (0.0001 dB)
// A gliding Gauge lands once within this of where it goes: back at 0, a ring is the circle again, its twisted lines
// gone (from under −60 dB, fading as any line that leaves).
constexpr double GAUGE_LAND = 1e-6;
constexpr double C_LAND = 1e-6; // (the generic theory's c, as a share of it)
constexpr double TAU_LAND = 1e-6; // (and a ringing operator's pulse, Probe time)

// A quench spreading between the pickups (Light cone): let go from a boundary state, the ring holds pairs of
// quasiparticles leaving every point at once, one each way at v, so two points r apart (the shorter way round) are
// uncorrelated until the pair from halfway between them reaches both, at t* = r/2v, and correlated after (Calabrese
// and Cardy): their correlation crosses over through the cross-ratio η = 1/(1 + e^(−π(t − t*)/τ₀)), a step as wide as
// τ₀. At v, t* is at most a quarter of the ring's light time, Δ_gap/4 of the note's period, so the front is slowed:
// T is the time it takes to reach pickups opposite each other (a quarter of the ring each way), so pickups θ apart
// (radians, the shorter way) meet it at t* = Tθ/π, and τ₀ = β/2 (β in units of L/2πv) is a time τ₀ = βT/π in it.
// Each line is heard by the two pickups at a phase φ of its own (random, from its key) times 1 − η, half each way:
// uncorrelated, a wide image, before the front, and the line in the middle after it. η, from t (s since the
// strike), the separation θ and the ring's β.
static double quenchCorrelation(double t, double theta, double beta, double T) {
  if (!(T > 0)) return 1;
  const double tau0 = std::max(beta, 1e-9) * T / (TAU / 2), x = -(TAU / 2) * (t - T * theta / (TAU / 2)) / tau0;
  return x > 700 ? 0 : 1 / (1 + fd::exp(x));
}
constexpr uint32_t GROUP_KEY = 1u << 25, PATTERN_KEY = 1u << 26; // (a massive ring's lines' keys, past every fixed line's)
// A ring in its dual channel is held under DUAL_COLD inverse gaps of β (its lightest lines then the whole of its sound:
// any a gap over them e^(−40), 174 dB, under), where its weights stay inside a double, and under
// DUAL_HOT quanta of temperature (its lines then reach some 1500 notes up, past the ear on every key), where its Z
// does (a cold ring's dual on a theory of a small gap would be hotter without end as it cools).
constexpr double DUAL_COLD = 40, DUAL_HOT = 64;
static double dualBeta(double beta, double gap) { return std::clamp(beta, 1 / (DUAL_HOT * gap), DUAL_COLD / gap); }
constexpr double TWO_PI2 = TAU * TAU / 2; // 2π²

// ---- The catalog's fixed lines ----

double fixedMax(Theory t) { return t == CIRCLE || t == ORBIFOLD ? D_MAX : std::min(D_MAX, 800 * gapOf(t, 1)); }

Catalog::Catalog() {
  std::vector<Family> buf(20000);
  for (int t = 0; t < THEORIES; t++) {
    const int n = fixedLines(static_cast<Theory>(t), fixedMax(static_cast<Theory>(t)), buf.data(), (int)buf.size(), &spins[t]);
    fixed[t].assign(buf.begin(), buf.begin() + n);
    most = std::max(most, n);
  }
}

const Catalog &catalog() { static const Catalog c; return c; }

// ---- A ring ----

Boundary keptBoundary(Theory t, bool quench, const Boundary &b) {
  Boundary k;
  if (!quench || !quenchable(t)) return k;
  if (t == CIRCLE || t == ORBIFOLD) { k.neumann = b.neumann; if (t == ORBIFOLD) k.at = std::clamp(b.at, 0.0, 1.0); }
  else if (isMinimal(t) && minimalSide(t)) {
    // a D or E model's (x, a): the A side's index held to its range, as the one of x and hA − x that is smaller (they
    // weigh the states alike), and the node to the graph's
    const int m = minimalM(t);
    const bool onS = minimalSide(t) == 's';
    const int hA = onS ? m : m + 1, x = std::clamp(onS ? b.r : b.s, 1, hA - 1), a = std::clamp(onS ? b.s : b.r, 1, minimalNodes(t));
    const int y = std::min(x, hA - x);
    k.r = onS ? y : a; k.s = onS ? a : y;
  } else if (isMinimal(t)) {
    // its label, (r, s) or its partner (m − r, m + 1 − s), as the one with r ≤ m − 1, s ≤ m and the smaller r
    const int m = minimalM(t), r = std::clamp(b.r, 1, m - 1), s = std::clamp(b.s, 1, m);
    if (2 * r > m) { k.r = m - r; k.s = m + 1 - s; } else { k.r = r; k.s = s; }
    if (2 * k.r == m) k.s = std::min(k.s, m + 1 - k.s); // (r, s) and (r, m + 1 − s) alike
  }
  return k;
}

void Ring::start(Theory t, bool quenched, const Boundary &b, bool opened, const strip::Ends &e) {
  open = opened && strip::has(t);
  theory = t; quench = quenched && quenchable(t) && !open; beta = 0; direct = 0; crossed = false; encR = -1; encCut = -1; encA = -1; nMoving = 0; nFixed = 0; eps = 0; flux = 0; a = 0; solvedR = -1;
  kind = massive::NONE; mass = 0; gauge = 0; solvedG = 0; encG = -1;
  place(b, e);
}

void Ring::place(const Boundary &b, const strip::Ends &e) {
  ends = open ? strip::kept(theory, e) : strip::Ends{};
  bound = keptBoundary(theory, quench, b);
  // the other channel: a quench's strip (B, B) where the theory has strips, a strip (a, a)'s quench of a; a heated ring's
  // its own at β′
  dualable = open ? ends.a == ends.b : quench ? strip::has(theory) : true;
  specEnds = open ? ends : quench && dualable ? strip::kept(theory, {bound, bound}) : strip::Ends{};
  closed = open && dualable ? keptBoundary(theory, true, ends.a) : Boundary{};
  specAt = -1; // (a strip's spectrum made again at the next update)
}

double boundaryCode(const Boundary &b) {
  return (b.neumann ? 1 : 0) + 2 * b.r + 64 * b.s + 2048 * std::round(1024 * std::clamp(b.at, 0.0, 1.0));
}

// The lines worth listing: up to twice the mean dimension and 24 temperatures above it (past it the
// ring's energy-weighted power falls under 10⁻⁶ of its whole on every theory and radius), and no
// higher than the ear goes.
double Ring::cutNow() const {
  // (mean/over: the ⟨Δ⟩ it plays; crossed, at least up to the lines that hold its energy cold, low: a dual can be far
  // colder than any ring its energy heats)
  const double hot = beta > 0 ? std::max(2 * mean / over + 24 / (beta * (playsStrip() || playsQuench() ? 1 : 1 - std::abs(omega))), crossed ? low : 0) : D_MAX; // the hotter movers'
  if (playsStrip()) return std::min(hot, f > 0 ? gap * fmax / f : D_MAX); // (a strip's own gap, its own Δ)
  return std::min({fixedMax(theory), hot, f > 0 ? gap * fmax / f : D_MAX});
}

void Ring::enumerate(double cut) {
  if (gauge > 0) { // (the circle's fixed lines and its orbifold's: 2dcft-gauge.h)
    const std::vector<gauge::Line> &gl = gauge::lines().lines;
    nFixed = (int)(std::upper_bound(gl.begin(), gl.end(), cut, [](double d, const gauge::Line &l) { return d < l.d; }) - gl.begin());
  } else {
    const std::vector<Family> &fx = catalog().fixed[theory];
    nFixed = (int)(std::upper_bound(fx.begin(), fx.end(), cut, [](double d, const Family &l) { return d < l.d0; }) - fx.begin());
  }
  // too many moving families (a hot ring far from the self-dual point): fewer, the heaviest left out
  for (int tries = 0; tries < 20; tries++) {
    nMoving = movingFamilies(theory, R, cut, moving.data(), MAX_FAMILIES, a);
    if (nMoving <= MAX_FAMILIES) break;
    cut *= 0.85;
  }
  nMoving = std::min(nMoving, MAX_FAMILIES);
  encR = R; encCut = cut; encA = a; encG = gauge > 0;
}

void Ring::update(double radius, double turning, double freq, double energy, double top, int iterations, double phi, double mu, bool dual, double g) {
  R = theory == CIRCLE || theory == ORBIFOLD ? std::clamp(radius, R_MIN, R_MAX) : 1;
  // (the circle within DIRAC_NEAR of √2 is the Dirac point, 2dcft-massive.h, and played there: its lines that meet at √2
  // are one, as its mass's groups are, rather than a hair apart and summed with frozen phases)
  if (theory == CIRCLE && massive::kindOf(theory, R) == massive::DIRAC) R = std::sqrt(2.0);
  omega = open ? 0 : turnable(turning); f = freq; eps = energy; fmax = top; // (a strip neither turns nor holds a flux)
  // (gauged, a heated circle holds no flux: the reflection takes it to its opposite)
  gauge = theory == CIRCLE && !open && !quench ? std::clamp(g, 0.0, 1.0) : 0;
  flux = open || gauge > 0 ? 0 : phi; a = theory == CIRCLE && !open && gauge == 0 ? fluxOf(phi) : 0;
  // (each solve starts from the last chunk's β in the direct channel, whichever channel it plays)
  const bool warm = direct > 0;
  // a free fermion with a mass (2dcft-massive.h): its own ensemble and lines. Moving on or off it, or across Ising's
  // T_c, the ring keeps its β (the two meet where it turns) and nothing else.
  const massive::Kind k = quench || open || mu == 0 || gauge > 0 ? massive::NONE : massive::kindOf(theory, R);
  if (k != kind || (k != massive::NONE && (mu < 0) != (mass < 0))) { solvedR = -1; solvedMu = NAN; encR = -1; encCut = -1; }
  kind = k; mass = k == massive::NONE ? 0 : mu;
  if (kind != massive::NONE) {
    // (under a flux, on the Dirac fermion's two-vacua side, its fermions' momenta shifted by af: the gap stays the
    // ring's with none, the note, as the circle's under a flux)
    const double af = massive::fermionFlux(kind, mass, a);
    a = 0; crossed = false;
    if (!(mass == casMu)) { cas0 = massive::casimir(mass); casMu = mass; casAf = NAN; }
    if (!(af == casAf)) { cas = af == 0 ? cas0 : massive::casimir(mass, af); casAf = af; }
    gap = massive::gap(kind, mass, &cas0);
    mean = eps * gap;
    Ensemble e;
    const bool same = warm && mass == solvedMu && omega == solvedOmega && af == solvedAf;
    // (a gliding mass or flux moves ⟨E⟩ more a chunk than cooling does: it is solved to MASS_TOL, two ensembles a chunk)
    beta = direct = massive::solveBeta(kind, mass, mean, omega, direct, warm ? iterations : 60, &e, warm ? (same ? CHUNK_TOL : MASS_TOL) : 1e-12, &cas, same ? &solved : nullptr, af);
    solved = e; solvedMu = mass; solvedOmega = omega; solvedAf = af;
    Z = e.Z; ground = 0;
    over = e.mean > mean * (1 + 1e-6) ? mean / e.mean : 1;
    tables.build(massive::catalog(kind, mass), mass, beta, omega, cas, MASS_MERGE, af);
    return;
  }
  // its S-dual channel (Ring, above), where it has one: none under a flux
  crossed = dual && dualable && a == 0;
  if (open) { // a strip: its open strings' spectrum (2dcft-strip.h), all spin 0, its own gap on the note
    if (R != specAt) { spec.set(theory, R, specEnds); specAt = R; }
    QuenchEnsemble q;
    direct = strip::solveBeta(spec, eps * spec.gap(), direct, warm ? iterations : 60, &q);
    if (crossed) playQuench(TWO_PI2 / direct); // (a, a): its closed channel, the quench of a
    else { gap = spec.gap(); mean = eps * gap; beta = direct; Z = q.Z; ground = 0; over = 1; }
    return;
  }
  if (quench) { // a boundary state's spectrum, all spin 0: no turning, and nothing to list ahead
    QuenchEnsemble q;
    direct = quenchBeta(theory, R, eps * gapOf(theory, R), direct, warm ? iterations : 60, &q, bound, a);
    if (crossed) playStrip(TWO_PI2 / direct); // its open channel, the strip (B, B)
    else { gap = gapOf(theory, R); mean = eps * gap; beta = direct; Z = q.Z; ground = 0; over = 1; }
    return;
  }
  gap = gapOf(theory, R);
  mean = eps * gap;
  // A ringing ring's β moves a little a chunk: its solve starts from the last, from the ensemble there when the
  // radius and the flux are where they were (the rim speed may have moved), and stops once ⟨Δ⟩ is within CHUNK_TOL of the
  // energy (its lines' powers then within 10⁻⁵ of their own, and the next chunk starts from where this one is,
  // so nothing builds up); a fresh ring solves in full.
  Ensemble e;
  const bool same = warm && R == solvedR && a == solvedA && gauge == solvedG;
  if (gauge > 0) direct = gauge::solveBeta(R, mean, omega, gauge, direct, warm ? iterations : 60, &e, warm ? CHUNK_TOL : 1e-12, same ? &solved : nullptr, solvedOmega);
  else direct = solveBeta(theory, R, mean, omega, direct, warm ? iterations : 60, &e, a, same ? &solved : nullptr, warm ? CHUNK_TOL : 1e-12, solvedOmega);
  solved = e; solvedR = R; solvedOmega = omega; solvedA = a; solvedG = gauge;
  if (crossed) {
    // the torus with its two sides swapped: each chiral half's β to 4π²/β, so β′ = 4π²/(β(1 − Ω²)), turning the other
    // way, its lines at the strike's power
    beta = dualBeta(2 * TWO_PI2 / (direct * (1 - omega * omega)), gap); omega = -omega;
    low = 2 * gap / (1 - std::abs(omega)); // (cold, it is in its states of least Δ − Ωs, none past gap/(1 − |Ω|))
    const Ensemble d = gauge > 0 ? gauge::ensemble(R, beta, omega, gauge) : ensemble(theory, R, beta, omega);
    Z = d.Z; ground = d.ground;
    over = d.mean > 0 ? mean / d.mean : 0;
  } else {
    beta = direct;
    Z = e.Z; ground = e.ground;
    over = e.mean > mean * (1 + 1e-6) ? mean / e.mean : 1; // (no β holds so little: Ring::over)
  }
  const double cut = cutNow();
  if (R != encR || a != encA || cut > encCut || encG != (gauge > 0)) enumerate(std::min(fixedMax(theory), cut * 1.25)); // room to heat a little before the next
}

// Crossed, a quench's strip (B, B) at β̃ (its open channel), or a strip (a, a)'s quench of a at β (its closed one): its
// own gap on the note, its lines at the strike's power.
void Ring::playStrip(double bt) {
  if (R != specAt) { spec.set(theory, R, specEnds); specAt = R; }
  gap = spec.gap(); mean = eps * gap; beta = dualBeta(bt, gap); low = 2 * gap;
  const QuenchEnsemble q = spec.ensemble(beta);
  Z = q.Z; ground = 0; over = q.mean > 0 ? mean / q.mean : 0;
}
void Ring::playQuench(double bq) {
  gap = gapOf(theory, R); mean = eps * gap; beta = dualBeta(bq, gap);
  const QuenchEnsemble q = quenchEnsemble(theory, R, beta, closed);
  Z = q.Z; ground = 0; over = q.mean > 0 ? mean / q.mean : 0;
  // (its lightest line can be far over the ring's gap, ε's on the Ising model's free boundary 8 ×: cold, var/mean is
  // the Δ that holds its energy)
  low = 2 * std::max(gap, q.mean > 0 ? q.var / q.mean : 0);
}

namespace {
constexpr int SPIN_MAX = 64; // |s| ≤ Δ ≤ D_MAX
struct C { double re, im; };
C mul(C a, C b) { return {a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re}; }
} // namespace

int Ring::lines(int K, double theta, Scratch &s, const Out &o) const {
  K = std::min(K, MAX_LINES);
  if (!(eps > 0) || !(Z > 0)) return 0;
  if (playsQuench()) return quenchedLines(K, s, o, quench ? bound : closed);
  if (playsStrip()) return stripLines(K, s, o);
  if (kind != massive::NONE) return massiveLines(K, theta, s, o);
  const Catalog &cat = catalog();
  const std::vector<Family> &fx = cat.fixed[theory];
  const std::vector<Spin> &spins = cat.spins[theory];
  // gauged (2dcft-gauge.h), its fixed lines are the circle's and the orbifold's, each state weighed 1 − g on the circle
  // and g on the orbifold, and its moving families the circle's, weighed 1 − g/2
  const bool gauged = gauge > 0;
  const gauge::Lines &GL = gauge::lines();
  const auto fixedAt = [&](int i) -> Family {
    if (!gauged) return fx[i];
    const gauge::Line &l = GL.lines[i];
    Family F{};
    F.key = l.key; F.m = F.n = 0; F.d0 = l.d; F.count = (1 - gauge) * l.circle + gauge * l.orbifold; F.so = l.so; F.sn = l.sn;
    return F;
  };
  const auto spinAt = [&](int k) -> Spin {
    if (!gauged) return spins[k];
    const gauge::Spin &q = GL.spins[k];
    return {q.s, (1 - gauge) * q.circle + gauge * q.orbifold};
  };
  const double cut = std::min(cutNow(), encCut), r2 = R * R, toPower = 2 * over / (gap * Z), toMoving = toPower * (gauged ? gauge::movingWeight(gauge) : 1);
  const bool turns = omega != 0, twists = theta != 0;
  const double *pt = partitionTable(), *pt2 = partitionTable2(); // (N ≤ 64 here, inside both)
  // e^(−βΔ) of the moving families from three tables: Δ = m²/2R² + n²R²/2 + N
  double Em[256], En[256], Q[256];
  // and under a flux, the momentum's (m at R ≥ 1, n below) two signs, e^(−βu(k² + 2ka)) and e^(−βu(k² − 2ka)), u its unit
  double Ep[256], Eq[256];
  const bool tw = a != 0;
  {
    const double a = fd::exp(-beta / (2 * r2)), b = fd::exp(-beta * r2 / 2), q = fd::exp(-beta);
    double ta = 1, sa = a, tb = 1, sb = b, tq = 1; // e^(−x m²) by e^(−x(m+1)²) = e^(−x m²)·e^(−x(2m+1))
    for (int i = 0; i < 256; i++) {
      Em[i] = ta; En[i] = tb; Q[i] = tq;
      ta *= sa; sa *= a * a; tb *= sb; sb *= b * b; tq *= q;
    }
  }
  if (tw) {
    const double u = R >= 1 ? 1 / (2 * r2) : r2 / 2, x2 = fd::exp(-2 * beta * u);
    double tp = 1, sp = fd::exp(-beta * u * (1 + 2 * a)), tq = 1, sq = fd::exp(-beta * u * (1 - 2 * a));
    for (int i = 0; i < 256; i++) { Ep[i] = tp; Eq[i] = tq; tp *= sp; sp *= x2; tq *= sq; sq *= x2; }
  }
  // turning, a state of spin s weighs e^(βΩs) more. As the rim nears v at a fixed energy β grows without
  // bound, and e^(βΩs) with it, so each line is weighed from its state of most spin along Ω, s*, at
  // e^(−β(Δ − Ωs*)) (Δ ≥ |s*|: at most 1), and its other states by ew[|s − s*|] = e^(−β|Ω||s − s*|) ≤ 1.
  // A moving family's s* is sign(Ω)(|mn| + N), its primary's spin and every oscillator on the turning
  // side, its oscillators' share by level DN[N] = Σ_a p(a) p(N − a) ew[2(N − a)]; and its e^(−β(Δ − |Ω|k)),
  // k = |mn| + N, from the tables times es[k] = e^(β|Ω|k) while that is finite.
  const double bo = beta * std::abs(omega);
  const int sg = omega < 0 ? -1 : 1;
  double ew[2 * SPIN_MAX + 1], es[2 * SPIN_MAX + 1], DN[65];
  if (turns) {
    const double e1 = fd::exp(-bo);
    ew[0] = 1;
    for (int k = 1; k <= 2 * SPIN_MAX; k++) ew[k] = ew[k - 1] * e1;
    for (int k = 0; k <= 2 * SPIN_MAX; k++) es[k] = bo * k < 600 ? fd::exp(bo * k) : 0;
    for (int N = 0; N <= 64; N++) {
      double d = 0;
      for (int a = 0; a <= N; a++) d += pt[a] * pt[N - a] * ew[2 * (N - a)];
      DN[N] = d;
    }
  }
  // under a flux a moving family's primary spin is |mn| ± a·j (j its n at R ≥ 1, else its m; + where its
  // momentum is positive): its e^(β|Ω|·±aj) from Ea and Eb (Ea 0 from where it would overflow: then by exp), its
  // e^(±iajθ) at the second pickup from Ca
  double Ea[256], Eb[256];
  C Ca[256];
  if (turns && tw) {
    const double up = fd::exp(bo * a), down = fd::exp(-bo * a);
    Ea[0] = Eb[0] = 1;
    for (int i = 1; i < 256; i++) { Ea[i] = Ea[i - 1] > 0 && Ea[i - 1] <= 1e250 / up ? Ea[i - 1] * up : 0; Eb[i] = Eb[i - 1] * down; }
  }
  if (twists && tw) {
    const C step{fd::cos(a * theta), fd::sin(a * theta)};
    Ca[0] = {1, 0};
    for (int i = 1; i < 256; i++) Ca[i] = mul(Ca[i - 1], step);
  }
  const auto fluxSpin = [&](const Family &F, int &mn, int &j) { // mn = |mn|, j; the sign of a's part
    const int mm = std::abs(F.m), nn = std::abs(F.n);
    mn = mm * nn; j = R >= 1 ? nn : mm;
    return (R >= 1 ? F.m : F.n) >= 0;
  };
  // a fixed line's s*: its spin furthest along Ω
  auto sStar = [&](const Family &F) {
    int x = std::clamp(spinAt(F.so).s, -SPIN_MAX, SPIN_MAX);
    for (int k = 1; k < F.sn; k++) { const int sk = std::clamp(spinAt(F.so + k).s, -SPIN_MAX, SPIN_MAX); if (sg * sk > sg * x) x = sk; }
    return x;
  };
  const double floor = LINE_FLOOR * 2 * eps;
  int n = 0, all = 0;
  double heard = 0; // the power of every line the ear can hear, kept or not
  for (int i = 0; i < nFixed; i++, all++) {
    const Family F = fixedAt(i);
    const double d = F.d0;
    s.power[all] = 0;
    if (d <= 0 || d > cut || f * d / gap >= fmax) continue;
    double c = F.count, e;
    if (turns && F.sn > 0) {
      const int x = sStar(F);
      c = 0;
      for (int k = 0; k < F.sn; k++) { const Spin sp = spinAt(F.so + k); c += sp.count * ew[std::abs(std::clamp(sp.s, -SPIN_MAX, SPIN_MAX) - x)]; }
      e = fd::exp(-beta * (d - omega * x - ground));
    } else {
      if (turns) c = 0;
      e = fd::exp(-beta * d);
    }
    const double pw = toPower * c * e * d;
    s.power[all] = pw; heard += pw;
    if (pw > floor) s.index[n++] = all;
  }
  for (int i = 0; i < nMoving; i++, all++) {
    const Family &F = moving[i];
    const double d = F.delta(R, a);
    s.power[all] = 0;
    if (d > cut || f * d / gap >= fmax) continue;
    double c = F.count, e;
    if (!tw) e = Em[F.m] * En[F.n] * Q[(int)F.d0];
    else if (R >= 1) e = (F.m >= 0 ? Ep[F.m] : Eq[-F.m]) * En[F.n] * Q[(int)F.d0];
    else e = Em[F.m] * (F.n >= 0 ? Ep[F.n] : Eq[-F.n]) * Q[(int)F.d0];
    if (turns && tw) {
      // its primary's spins ±(m + a)n, not whole: e^(β|Ω|(|mn| + N)) from es, e^(±β|Ω|aj) from Ea or Eb
      const double sp = F.spin(R, a);
      const int N = (int)F.d0;
      int mn, j;
      const bool pos = fluxSpin(F, mn, j);
      const bool tabled = ground == 0 && mn <= SPIN_MAX && j < 256 && Ea[j] > 0 && es[mn + N] > 0; // (else by exp, from Z's ground)
      const double e2 = !(sp > 0) ? 0 : tabled ? ew[2 * mn] * (pos ? Eb[j] * Eb[j] : Ea[j] * Ea[j]) : fd::exp(-2 * bo * sp);
      c = F.count / pt2[N] * (sp > 0 ? 0.5 * (1 + e2) : 1) * DN[N];
      e = tabled ? e * es[mn + N] * (pos ? Ea[j] : Eb[j]) : fd::exp(-beta * (d - std::abs(omega) * (sp + N) - ground));
    } else if (turns) {
      // its primary's spins ±mn (two states each when both m and n are nonzero, else spin 0), then its oscillators'
      const int mn = std::min(std::abs(F.m * F.n), SPIN_MAX), N = (int)F.d0, k = mn + N;
      const double lat = mn ? 0.5 * (1 + ew[2 * mn]) : 1;
      c = F.count / pt2[N] * lat * DN[N];
      e = es[k] > 0 ? e * es[k] : fd::exp(-beta * (d - std::abs(omega) * k));
    }
    const double pw = toMoving * c * e * d;
    s.power[all] = pw; heard += pw;
    if (pw > floor) s.index[n++] = all;
  }
  if (n > K) {
    std::nth_element(s.index.begin(), s.index.begin() + K, s.index.begin() + n, [&](int a, int b) { return s.power[a] > s.power[b]; });
    n = K;
  }
  // the lines left out (the faintest, past K) give their power to the ones kept, so a ring sounds as
  // loud at every Quality; what is above the ear is gone
  double kept = 0;
  for (int j = 0; j < n; j++) kept += s.power[s.index[j]];
  const double share = kept > 0 ? std::sqrt(heard / kept) : 0;
  // the second pickup: each chosen line's cross-spectrum X = Σ_s P_s e^(isθ) over its P = Σ_s P_s
  C et[2 * SPIN_MAX + 1];
  if (twists) for (int k = -SPIN_MAX; k <= SPIN_MAX; k++) et[k + SPIN_MAX] = {fd::cos(theta * k), fd::sin(theta * k)};
  double dl[MAX_LINES], pl[MAX_LINES];
  C xl[MAX_LINES];
  uint32_t kl[MAX_LINES];
  int ord[MAX_LINES];
  for (int j = 0; j < n; j++) {
    const int i = s.index[j];
    const Family F = i < nFixed ? fixedAt(i) : moving[i - nFixed];
    kl[j] = F.key; dl[j] = F.delta(R, a); pl[j] = s.power[i]; xl[j] = {1, 0}; ord[j] = j;
    if (!twists) continue;
    C x{0, 0};
    double total = 0;
    // (each state weighed against its line's s*, as its power was)
    if (i < nFixed) {
      const int xs = turns && F.sn > 0 ? sStar(F) : 0;
      for (int k = 0; k < F.sn; k++) {
        const Spin sp = spinAt(F.so + k);
        const int s1 = std::clamp(sp.s, -SPIN_MAX, SPIN_MAX), sk = s1 + SPIN_MAX;
        const double w = sp.count * (turns ? ew[std::abs(s1 - xs)] : 1);
        x.re += w * et[sk].re; x.im += w * et[sk].im;
        total += w;
      }
    } else {
      const int mn = std::min(std::abs(F.m * F.n), SPIN_MAX), N = (int)F.d0;
      C lat = {1, 0};
      double latP = 1;
      const double sp = tw ? F.spin(R, a) : 0;
      if (tw && sp > 0) { // the primary's spins ±(m + a)n
        int mn2, j;
        const bool pos = fluxSpin(F, mn2, j), tabled = mn2 <= SPIN_MAX && j < 256;
        const double e2 = !turns ? 1 : tabled && Ea[j] > 0 ? ew[2 * mn2] * (pos ? Eb[j] * Eb[j] : Ea[j] * Ea[j]) : fd::exp(-2 * bo * sp);
        const double wp = turns && sg < 0 ? e2 : 1, wm = turns && sg > 0 ? e2 : 1;
        const C ej = tabled ? mul(et[SPIN_MAX + mn2], pos ? Ca[j] : C{Ca[j].re, -Ca[j].im}) : C{fd::cos(sp * theta), fd::sin(sp * theta)};
        const double cs = ej.re, sn = ej.im;
        lat = {0.5 * (wp + wm) * cs, 0.5 * (wp - wm) * sn};
        latP = 0.5 * (wp + wm);
      } else if (!tw && mn) {
        const double wp = turns && sg < 0 ? ew[2 * mn] : 1, wm = turns && sg > 0 ? ew[2 * mn] : 1; // spin +mn, −mn
        lat = {0.5 * (wp * et[SPIN_MAX + mn].re + wm * et[SPIN_MAX - mn].re), 0.5 * (wp * et[SPIN_MAX + mn].im + wm * et[SPIN_MAX - mn].im)};
        latP = 0.5 * (wp + wm);
      }
      C dn{0, 0};
      double dP = 0;
      for (int a = 0; a <= N; a++) {
        const int s1 = 2 * a - N, sk = std::clamp(s1, -SPIN_MAX, SPIN_MAX) + SPIN_MAX;
        const double w = pt[a] * pt[N - a] * (turns ? ew[std::min(std::abs(s1 - sg * N), 2 * SPIN_MAX)] : 1);
        dn.re += w * et[sk].re; dn.im += w * et[sk].im;
        dP += w;
      }
      x = mul(lat, dn); total = latP * dP;
    }
    if (total > 0) xl[j] = {x.re / total, x.im / total};
  }
  // families of one Δ (where they meet: at R = 1 the currents and the (±1, ±1) states, …) are one
  // line, as their states are: their powers add, and so do their cross-spectra. Its key is the
  // lowest of theirs.
  std::sort(ord, ord + n, [&](int a, int b) { return dl[a] < dl[b]; });
  int m = 0;
  for (int a = 0; a < n;) {
    int b = a + 1;
    while (b < n && dl[ord[b]] - dl[ord[a]] <= 1e-9 * dl[ord[a]]) b++;
    double pw = 0;
    C x{0, 0};
    uint32_t key = kl[ord[a]];
    for (int c = a; c < b; c++) { const int j = ord[c]; pw += pl[j]; x.re += pl[j] * xl[j].re; x.im += pl[j] * xl[j].im; key = std::min(key, kl[j]); }
    o.key[m] = key; o.freq[m] = f * dl[ord[a]] / gap; o.amp[m] = share * std::sqrt(pw);
    // cos ψ = Re X / P; the sign of ψ: Im X's, or (no imaginary part: the line is even in spin) its own
    const double c = pw > 0 ? std::clamp(x.re / pw, -1.0, 1.0) : 1, sn = std::sqrt(std::max(0.0, 1 - c * c));
    const bool up = std::abs(x.im) > 1e-12 * pw ? x.im > 0 : (key * 2654435761u) & 0x80000000u;
    o.cpsi[m] = c; o.spsi[m] = up ? sn : -sn;
    m++; a = b;
  }
  // back in key order, as the engine's oscillators are
  for (int j = 0; j < m; j++) ord[j] = j;
  std::sort(ord, ord + m, [&](int a, int b) { return o.key[a] < o.key[b]; });
  for (int j = 0; j < m; j++) { kl[j] = o.key[ord[j]]; dl[j] = o.freq[ord[j]]; pl[j] = o.amp[ord[j]]; xl[j] = {o.cpsi[ord[j]], o.spsi[ord[j]]}; }
  for (int j = 0; j < m; j++) { o.key[j] = kl[j]; o.freq[j] = dl[j]; o.amp[j] = pl[j]; o.cpsi[j] = xl[j].re; o.spsi[j] = xl[j].im; }
  n = m;
  return n;
}

// A quenched ring's lines: each kind of state its boundary state holds, as loud as the energy it
// holds, w Δ e^(−βΔ) (normalised as a heated ring's: Σ a²/2 = eps), every one of spin 0, so the two
// pickups hear them alike.
int Ring::quenchedLines(int K, Scratch &s, const Out &o, const Boundary &bound) const {
  const double cut = cutNow(), toPower = 2 * over / (gap * Z), r = bound.neumann ? 1 / dual(R) : dual(R), u = 1 / (2 * r * r);
  const double phi = bound.neumann ? 0 : a; // (a Neumann state keeps its own under a flux: 2dcft-model.h)
  const int nq = std::min(quenchLines(theory, R, cut, s.q.data(), (int)s.q.size(), bound, phi), (int)s.q.size());
  // e^(−βΔ) from tables: e^(−βu m²) (under a flux e^(−βu(m² ± 2mφ)), m's two signs), e^(−2βN), e^(−βK)
  double Em[256], Eq[256], Q2[65], QK[65];
  {
    const double x = fd::exp(-beta * u), q = fd::exp(-beta);
    double t = 1, step = phi != 0 ? fd::exp(-beta * u * (1 + 2 * phi)) : x, tn = 1, sn = phi != 0 ? fd::exp(-beta * u * (1 - 2 * phi)) : 0;
    for (int i = 0; i < 256; i++) { Em[i] = t; t *= step; step *= x * x; }
    if (phi != 0) for (int i = 0; i < 256; i++) { Eq[i] = tn; tn *= sn; sn *= x * x; }
    double tq = 1, tk = 1;
    for (int i = 0; i <= 64; i++) { Q2[i] = tq; QK[i] = tk; tq *= q * q; tk *= q; }
  }
  const double e8 = fd::exp(-beta / 8);
  const bool minimalRing = isRational(theory); // (its Δ = 2(h_j + N) have no tables)
  const double floor = LINE_FLOOR * 2 * eps;
  int n = 0;
  double heard = 0;
  for (int i = 0; i < nq; i++) {
    const QuenchLine &l = s.q[i];
    s.power[i] = 0;
    if (l.d > cut || f * l.d / gap >= fmax) continue;
    const double e = minimalRing ? fd::exp(-beta * l.d) : l.twisted ? e8 * QK[std::min(l.N, 64)] : (l.m >= 0 ? Em[std::min(l.m, 255)] : Eq[std::min(-l.m, 255)]) * Q2[std::min(l.N, 64)];
    const double pw = toPower * l.w * e * l.d;
    s.power[i] = pw; heard += pw;
    if (pw > floor) s.index[n++] = i;
  }
  if (n > K) {
    std::nth_element(s.index.begin(), s.index.begin() + K, s.index.begin() + n, [&](int x, int y) { return s.power[x] > s.power[y]; });
    n = K;
  }
  double kept = 0;
  for (int j = 0; j < n; j++) kept += s.power[s.index[j]];
  const double share = kept > 0 ? std::sqrt(heard / kept) : 0;
  // kinds of one Δ (where they meet: m²/2r² + 2N = m′²/2r² + 2N′ at rational r², the twisted ones on
  // the untwisted at r² = 4, …) are one line, its key the lowest of theirs
  int ord[MAX_LINES];
  for (int j = 0; j < n; j++) ord[j] = s.index[j];
  std::sort(ord, ord + n, [&](int x, int y) { return s.q[x].d < s.q[y].d; });
  uint32_t kl[MAX_LINES];
  double dl[MAX_LINES], pl[MAX_LINES];
  int m = 0;
  for (int i = 0; i < n;) {
    int j = i + 1;
    double pw = s.power[ord[i]];
    uint32_t key = s.q[ord[i]].key;
    while (j < n && s.q[ord[j]].d - s.q[ord[i]].d <= 1e-9 * s.q[ord[i]].d) { pw += s.power[ord[j]]; key = std::min(key, s.q[ord[j]].key); j++; }
    kl[m] = key; dl[m] = s.q[ord[i]].d; pl[m] = pw; m++;
    i = j;
  }
  int by[MAX_LINES];
  for (int j = 0; j < m; j++) by[j] = j;
  std::sort(by, by + m, [&](int x, int y) { return kl[x] < kl[y]; });
  for (int j = 0; j < m; j++) {
    const int i = by[j];
    o.key[j] = kl[i]; o.freq[j] = f * dl[i] / gap; o.amp[j] = share * std::sqrt(pl[i]);
    o.cpsi[j] = 1; o.spsi[j] = 0;
  }
  return m;
}

// A strip's lines: each kind of its states, as loud as the energy it holds, count·Δ e^(−βΔ) (normalised as a heated
// ring's: Σ a²/2 = eps), spin 0, so the two pickups hear them alike. Kinds of one Δ are one line, the lowest key.
int Ring::stripLines(int K, Scratch &s, const Out &o) const {
  double cut = cutNow();
  int nq = 0;
  for (int tries = 0; tries < 20; tries++) { // (too many: fewer, the heaviest left out)
    nq = spec.lines(cut, s.sl.data(), (int)s.sl.size());
    if (nq <= (int)s.sl.size()) break;
    cut *= 0.85;
  }
  nq = std::min(nq, (int)s.sl.size());
  const double toPower = 2 * over / (gap * Z), floor = LINE_FLOOR * 2 * eps;
  int n = 0;
  double heard = 0;
  for (int i = 0; i < nq; i++) {
    const strip::Line &l = s.sl[i];
    s.power[i] = 0;
    if (f * l.d / gap >= fmax) continue;
    const double pw = toPower * l.count * fd::exp(-beta * l.d) * l.d;
    s.power[i] = pw; heard += pw;
    if (pw > floor) s.index[n++] = i;
  }
  if (n > K) {
    std::nth_element(s.index.begin(), s.index.begin() + K, s.index.begin() + n, [&](int x, int y) { return s.power[x] > s.power[y]; });
    n = K;
  }
  double kept = 0;
  for (int j = 0; j < n; j++) kept += s.power[s.index[j]];
  const double share = kept > 0 ? std::sqrt(heard / kept) : 0;
  int ord[MAX_LINES];
  for (int j = 0; j < n; j++) ord[j] = s.index[j];
  std::sort(ord, ord + n, [&](int x, int y) { return s.sl[x].d < s.sl[y].d; });
  uint32_t kl[MAX_LINES];
  double dl[MAX_LINES], pl[MAX_LINES];
  int m = 0;
  for (int i = 0; i < n;) {
    int j = i + 1;
    double pw = s.power[ord[i]];
    uint32_t key = s.sl[ord[i]].key;
    while (j < n && s.sl[ord[j]].d - s.sl[ord[i]].d <= 1e-9 * s.sl[ord[i]].d) { pw += s.power[ord[j]]; key = std::min(key, s.sl[ord[j]].key); j++; }
    kl[m] = key; dl[m] = s.sl[ord[i]].d; pl[m] = pw; m++;
    i = j;
  }
  int by[MAX_LINES];
  for (int j = 0; j < m; j++) by[j] = j;
  std::sort(by, by + m, [&](int x, int y) { return kl[x] < kl[y]; });
  for (int j = 0; j < m; j++) {
    const int i = by[j];
    o.key[j] = kl[i]; o.freq[j] = f * dl[i] / gap; o.amp[j] = share * std::sqrt(pl[i]);
    o.cpsi[j] = 1; o.spsi[j] = 0;
  }
  return m;
}

// ---- A massive ring ----

namespace {
// Each massive catalog's groups' keys. At μ = 0 a group (a sector's level) is one line of the critical theory: the
// Ising model's fixed line at its Δ, or the line the circle's families at R = √2 make there, which takes the
// lowest of their keys (Ring::lines). It takes that key, so that a ring whose mass glides to or from 0 hands its
// lines on to the critical ring's own. Its lead, the pattern with the most states, keeps the key when a mass
// parts the group's lines (the others join it, from PATTERN_KEY).
struct MassiveKeys {
  static constexpr int CATALOGS = 4;
  const massive::Catalog *cat[CATALOGS];
  std::vector<uint32_t> key[CATALOGS], lead[CATALOGS];
  int most = 0;
  MassiveKeys() {
    cat[0] = &massive::catalog(massive::ISING, 1); cat[1] = &massive::catalog(massive::ISING, -1); cat[2] = &massive::catalog(massive::DIRAC, 1);
    cat[3] = &massive::catalog(massive::DIRAC, -1);
    // the critical theory's lines at their Δ, each with the lowest key of the families there; by branch (the Dirac
    // fermion's two-vacua side, whose lines a flux parts by their momentum m: 2dcft-massive.h), the circle's
    // families under a flux, each with its momentum (the fixed ones' 0) and its Δ with none
    struct Line { double d; int m; uint32_t key; bool operator<(const Line &o) const { return d < o.d; } };
    const auto lines = [](bool dirac, bool byM, double D) {
      std::vector<Line> at;
      const Theory t = dirac ? CIRCLE : static_cast<Theory>(MINIMAL0);
      for (const Family &F : catalog().fixed[t]) if (F.d0 <= D) at.push_back({F.d0, 0, F.key});
      if (dirac) {
        std::vector<Family> buf(1 << 16);
        const int n = std::min(movingFamilies(CIRCLE, std::sqrt(2.0), D, buf.data(), (int)buf.size(), byM ? 0.25 : 0), (int)buf.size());
        for (int i = 0; i < n; i++) at.push_back({buf[i].delta(std::sqrt(2.0)), buf[i].m, buf[i].key});
      }
      std::stable_sort(at.begin(), at.end());
      return at;
    };
    for (int c = 0; c < CATALOGS; c++) {
      const massive::Catalog &C = *cat[c];
      const bool dirac = c >= 2;
      const double offR = dirac ? 0.25 : 0.125;
      const auto at = lines(dirac, C.branches, C.levelMax + (C.branches ? 2 : 1)); // (by branch: listed by their Δ under the flux, under 1 over their Δ with none)
      for (uint32_t g = 0; g < C.groups.size(); g++) {
        const massive::Group &G = C.groups[g];
        const double d = G.level + (G.ramond ? offR : 0);
        uint32_t k = UINT32_MAX;
        for (auto it = std::lower_bound(at.begin(), at.end(), Line{d * (1 - 1e-9), 0, 0}); it != at.end() && it->d <= d * (1 + 1e-9); ++it)
          if (!C.branches || it->m == G.m) k = std::min(k, it->key);
        key[c].push_back(k == UINT32_MAX ? GROUP_KEY | g : k); // (past the critical lines listed: a key of its own)
        uint32_t best = G.first;
        for (uint32_t p = G.first; p < G.first + G.count; p++)
          if (massive::patternCount(C, C.patterns[p]) > massive::patternCount(C, C.patterns[best])) best = p;
        lead[c].push_back(best);
      }
      most = std::max({most, (int)(C.patterns.size() + C.groups.size()), (int)C.nodes.size()});
    }
  }
  int of(const massive::Catalog &C) const { return &C == cat[0] ? 0 : &C == cat[1] ? 1 : &C == cat[2] ? 2 : 3; }
};
const MassiveKeys &massiveKeys() { static const MassiveKeys k; return k; }
} // namespace

int massiveMost() { return massiveKeys().most; }

// A massive ring's lines: each group of patterns one line while a mass has not parted their energies (MASS_MERGE),
// else each pattern its own, as loud as the energy its states hold (normalised as a heated ring's: Σ a²/2 = eps); at
// the second pickup each pattern's states by their momenta (massive::patternCross).
int Ring::massiveLines(int K, double theta, Scratch &s, const Out &o) const {
  const massive::Catalog &C = massive::catalog(kind, mass);
  const MassiveKeys &mk = massiveKeys();
  const int ci = mk.of(C);
  const massive::Tables &T = tables;
  const double cut = cutNow(), toPower = 2 * over / (gap * Z), floor = LINE_FLOOR * 2 * eps, top = gap * fmax / f;
  int n = 0, all = 0;
  double heard = 0, held = 0; // the power of every line the ear can hear, kept or not; and of every line listed
  double *pe = s.energy.data(), *pp = s.power.data();
  uint32_t *pk = s.key.data();
  int *pf = s.from.data(), *pi = s.index.data();
  const auto add = [&](double e, double w, uint32_t key, int from) {
    const double pw = toPower * w * e;
    held += pw;
    if (e > cut || e >= top) return;
    heard += pw;
    if (!(pw > floor)) return;
    pe[all] = e; pp[all] = pw; pk[all] = key; pf[all] = from; pi[n++] = all;
    all++;
  };
  const double *energy = T.energy.data();
  for (uint32_t g = 0; g < C.groups.size(); g++) {
    const massive::Group &G = C.groups[g];
    // (every one of its patterns past the cut: Ring::cutNow; by branch a fermion of the inner one has |P| = |j| − a_f
    // ≥ |j|/2, so its patterns are at least half its level up)
    if ((C.branches ? 0.5 : 1) * G.level + (G.ramond ? T.offR : 0) > cut) continue;
    if (G.count == 1) { add(energy[G.first], massive::patternWeight(C, T, C.patterns[G.first]), mk.key[ci][g], (int)G.first); continue; }
    if (!T.merged[g]) {
      const uint32_t lead = mk.lead[ci][g], end = G.first + G.count;
      for (uint32_t p = G.first; p < end; p++) add(energy[p], massive::patternWeight(C, T, C.patterns[p]), p == lead ? mk.key[ci][g] : PATTERN_KEY | p, (int)p);
      continue;
    }
    double sw = 0, swe = 0;
    for (uint32_t p = G.first; p < G.first + G.count; p++) {
      const double w = massive::patternWeight(C, T, C.patterns[p]);
      s.weight[p] = w; sw += w; swe += w * T.energy[p];
    }
    if (sw > 0) add(swe / sw, sw, mk.key[ci][g], -1 - (int)g);
  }
  // the states past the catalog's levels (a hot ring's: 2dcft-massive.h), as loud as they would be, if the ear hears them
  if (C.levelMax < cut && C.levelMax < top) heard += std::max(0.0, 2 * eps - held);
  if (n > K) {
    std::nth_element(s.index.begin(), s.index.begin() + K, s.index.begin() + n, [&](int a, int b) { return s.power[a] > s.power[b]; });
    n = K;
  }
  double kept = 0;
  for (int j = 0; j < n; j++) kept += s.power[s.index[j]];
  const double share = kept > 0 ? std::sqrt(heard / kept) : 0;
  // each kept line's cross-spectrum over its weight, then lines of one energy (where two cross) made one, the lowest key
  double dl[MAX_LINES], pl[MAX_LINES], xr[MAX_LINES], xi[MAX_LINES];
  uint32_t kl[MAX_LINES];
  int ord[MAX_LINES];
  double cr[massive::CROSS_MAX], ci2[massive::CROSS_MAX];
  bool merges = false; // (a kept line of a whole group: every node's cross-spectrum, once)
  for (int j = 0; j < n && !merges; j++) merges = s.from[s.index[j]] < 0;
  if (theta != 0) {
    massive::crossTables(T, theta, cr, ci2);
    if (merges) massive::nodeCross(C, cr, ci2, s.nodeRe.data(), s.nodeIm.data());
  }
  for (int j = 0; j < n; j++) {
    const int i = s.index[j];
    dl[j] = s.energy[i]; pl[j] = s.power[i]; kl[j] = s.key[i]; xr[j] = 1; xi[j] = 0; ord[j] = j;
    if (theta == 0) continue;
    const int from = s.from[i];
    if (from >= 0) { massive::patternCross(C, cr, ci2, C.patterns[from], xr[j], xi[j]); continue; }
    const massive::Group &G = C.groups[-1 - from];
    double sw = 0, sr = 0, si = 0;
    for (uint32_t p = G.first; p < G.first + G.count; p++) {
      const uint32_t node = C.patterns[p].node;
      const double w = s.weight[p];
      double re = s.nodeRe[node], im = s.nodeIm[node];
      massive::zeroCross(C, cr, ci2, C.patterns[p], re, im);
      sw += w; sr += w * re; si += w * im;
    }
    if (sw > 0) { xr[j] = sr / sw; xi[j] = si / sw; }
  }
  std::sort(ord, ord + n, [&](int a, int b) { return dl[a] < dl[b]; });
  int m = 0;
  for (int a = 0; a < n;) {
    int b = a + 1;
    while (b < n && dl[ord[b]] - dl[ord[a]] <= 1e-9 * dl[ord[a]]) b++;
    double pw = 0, re = 0, im = 0;
    uint32_t key = kl[ord[a]];
    for (int c = a; c < b; c++) { const int j = ord[c]; pw += pl[j]; re += pl[j] * xr[j]; im += pl[j] * xi[j]; key = std::min(key, kl[j]); }
    o.key[m] = key; o.freq[m] = f * dl[ord[a]] / gap; o.amp[m] = share * std::sqrt(pw);
    const double c = pw > 0 ? std::clamp(re / pw, -1.0, 1.0) : 1, sn = std::sqrt(std::max(0.0, 1 - c * c));
    const bool up = std::abs(im) > 1e-12 * pw ? im > 0 : (key * 2654435761u) & 0x80000000u;
    o.cpsi[m] = c; o.spsi[m] = up ? sn : -sn;
    m++; a = b;
  }
  for (int j = 0; j < m; j++) ord[j] = j;
  std::sort(ord, ord + m, [&](int a, int b) { return o.key[a] < o.key[b]; });
  for (int j = 0; j < m; j++) { kl[j] = o.key[ord[j]]; dl[j] = o.freq[ord[j]]; pl[j] = o.amp[ord[j]]; xr[j] = o.cpsi[ord[j]]; xi[j] = o.spsi[ord[j]]; }
  for (int j = 0; j < m; j++) { o.key[j] = kl[j]; o.freq[j] = dl[j]; o.amp[j] = pl[j]; o.cpsi[j] = xr[j]; o.spsi[j] = xi[j]; }
  return m;
}

// ---- Probe rings ----

double kTUnit(Probe p, Theory t, double R, const Primary &q) {
  return p == PRIMARY ? gapOf(t, R) : probeNote(modelProbe(p), t, R, q);
}

double probeBeta(Probe p, Theory t, double R, double kT, double omega, const Primary &q) {
  double T = kT * kTUnit(p, t, R, q);
  if (t == ORBIFOLD && p == PRIMARY && q.sector == 2) T = std::min(T, TAU_KT * probeNote(PRIMARY, t, R, q));
  return T > 0 ? 1 / (T * (1 - std::abs(turnable(omega)))) : 0;
}

Operator keptPrimary(Theory t, Probe p, const Operator &q, int charge) {
  Operator k;
  if (p != PRIMARY) return k;
  k.pair = q.pair && !(t == ORBIFOLD && q.sector > 0); // (σ and τ are their own mirror images)
  if (t == CIRCLE || (t == ORBIFOLD && q.sector <= 0)) {
    k.m = std::clamp(q.m, -charge, charge); k.n = std::clamp(q.n, -charge, charge);
    if (t == ORBIFOLD && (k.m < 0 || (k.m == 0 && k.n < 0))) { k.m = -k.m; k.n = -k.n; } // cos: (m, n) and (−m, −n) one
    return k;
  }
  k.m = 0; k.n = 0;
  if (t == ORBIFOLD) { k.sector = std::clamp(q.sector, 1, 2); return k; }
  k.index = std::clamp(q.index, 1, std::max(1, (int)primaries(t).size()));
  return k;
}

// what a pulse τ periods of the note long reaches of a line at w, as e^(−reach·w²) (2dcft-model.h probeLines)
double reachOf(double tau, double note) { return tau > 0 && note > 0 ? (TAU * tau / note) * (TAU * tau / note) : 0; }
double reachedD(double reach, double note, double fKey) {
  if (!(reach > 0) || !(note > 0)) return D_MAX;
  const double w0 = note * std::max(1.0, fKey > 0 ? 4 * F_LOW / fKey : 1.0);
  return std::min(D_MAX, std::ceil(std::sqrt(w0 * w0 + REACHED / reach))); // (whole, so that a radius moving moves it seldom)
}

double primaryCode(const Operator &q) { return (q.m + 128) + 256 * (q.n + 128) + 65536 * sectorCode(q) + 262144 * q.index; }

double probeW(const ProbeSpectrum &S, const ProbeLine &l, double R, double a) {
  if (S.theory != CIRCLE) a = 0;
  if (S.flux != 0 && (S.probe == PRIMARY || S.probe == LIGHTEST)) {
    // under a flux, a vertex operator's lines (and cos(X/R)'s two): |A mq (j ± 2a) + B nq k + N| in the frame they were
    // made in (below R = 1 the T-dual's: (m, n) as (n, m)), − on V₋'s (key with 1 << 31)
    if (R == S.R && a == S.flux) return l.w;
    const int mq0 = S.probe == LIGHTEST ? 1 : S.primary.m, nq0 = S.probe == LIGHTEST ? 0 : S.primary.n;
    const bool swapped = S.probe == PRIMARY && S.R < 1; // (LIGHTEST's are made at dual(R), its own)
    const int mq = swapped ? nq0 : mq0, nq = swapped ? mq0 : nq0;
    const double r = S.probe == LIGHTEST ? dual(R) : swapped ? 1 / R : R, A = 1 / (2 * r * r), B = r * r / 2;
    const uint32_t key = l.key & 0x7fffffffu;
    const double sg = l.key & 0x80000000u ? -1 : 1;
    const int N = static_cast<int>(key % 512) - 256, k = static_cast<int>((key / 512) % 2048) - 1024, j = static_cast<int>(key / (512 * 2048)) - 256;
    return std::abs(A * mq * (j + 2 * sg * a) + B * nq * k + N);
  }
  // the orbifold's twist field σ, hot (its own probe or the lightest up to r = 2): each line a jump |1/8 + K − m²/2r² −
  // n²r²/2| between a state of the circle's lattice and the twisted sector's (2dcft-warm.h twistLines), at r = dual(R)
  if (S.theory == ORBIFOLD && S.beta > 0 && (l.key & warm::TWIST) && (S.probe == LIGHTEST || S.probe == PRIMARY)) {
    const double r = dual(R);
    if (r == S.R) return l.w;
    const int m = static_cast<int>((l.key >> 22) & 0xff), n = static_cast<int>((l.key >> 14) & 0xff), K = static_cast<int>(l.key & 0x3fff) - 8192;
    return std::abs(0.125 + K - m * m / (2 * r * r) - n * n * r * r / 2);
  }
  if (S.probe == PRIMARY) {
    // a vertex operator's lines move with R (on the orbifold its cosine's, the twisted sector's at whole w among them:
    // keyed j = k = 0); the others' do not
    if ((S.theory != CIRCLE && !(S.theory == ORBIFOLD && S.primary.sector == 0)) || R == S.R) return l.w;
    if (S.beta > 0) {
      const int N = static_cast<int>(l.key % 512) - 256, k = static_cast<int>((l.key / 512) % 2048) - 1024, j = static_cast<int>(l.key / (512 * 2048)) - 256;
      // (in the frame the lines were made in: below R = 1 the T-dual's, where (m, n) is (n, m))
      if (S.R < 1) return S.primary.n * j * R * R / 2 + S.primary.m * k / (2 * R * R) + N;
      return S.primary.m * j / (2 * R * R) + S.primary.n * k * R * R / 2 + N;
    }
    const Field f = primaryOf(S.theory, R, S.primary);
    return f.h + f.hb + l.key; // its family: Δ + N
  }
  if (S.probe != LIGHTEST || (S.theory != CIRCLE && S.theory != ORBIFOLD) || dual(R) == S.R) return l.w;
  const double delta = gapOf(S.theory, R);
  // jΔ + N (on the hot orbifold past r = 2, cos(X/r)'s: Δ = 1/2r², the twisted sector's at j = 0)
  if (S.beta > 0) return (static_cast<int>(l.key / 4096) - 2048) * (S.theory == ORBIFOLD ? 1 / (2 * dual(R) * dual(R)) : delta) + (static_cast<int>(l.key % 4096) - 2048);
  return delta + l.key; // a cold family: Δ + N
}

// The pickups' weights on a spectrum's lines (2dcft-engine.h). A pickup at φ hears a line by X(φ) = xa + xe there, the
// line's states of spin s turned by e^(isφ), so a line whose states come in pairs of spin ±s reaches it as cos sφ: a
// struck ring rings as a drum does, its lines standing round it, with nodes. (A heated ring's states each ring at a
// phase of their own, so its pickups hear its lines alike, Ring::lines.) The derivatives are taken across EAR_STEP.
namespace {
constexpr double EAR_STEP = 1e-4;
} // namespace

int earOpOf(int op, Probe p, Theory t) {
  if (p != ENERGY || op < EAR_SAME || op > EAR_EPS) return EAR_SAME;
  if (op >= EAR_MOD && op <= EAR_JB) return t == CIRCLE ? op : static_cast<int>(EAR_SAME);
  if (op == EAR_EPS) return t == MINIMAL0 ? op : static_cast<int>(EAR_SAME);
  return op;
}

int pairLines(Theory t, double R, double beta, double omega, double theta, double D, ProbeLine *out, int max, ProbeWork &work, PairWork &pw,
              double *dc, const Primary &q, double reach) {
  max = std::min(max, static_cast<int>(pw.mirror.size()));
  const bool warm = beta > 0 && beta < 1e290 && probeHot(PRIMARY, t, q, R); // (probeLines' own bounds)
  const double om = warm ? turnable(omega) : 0;
  int n = probeLines(PRIMARY, t, R, beta, om, theta, D, out, max, work, dc, q, reach);
  if (om == 0 && !(warm && t == ORBIFOLD)) { // Ō's lines are O's, heard the other way round
    for (int i = 0; i < n; i++) out[i].xai = out[i].xei = 0;
    if (dc) dc[1] = 0;
    return n;
  }
  ProbeLine *sum = pw.sum.data();
  int m = 0;
  const auto half = [&](const ProbeLine *l, int k, double sign) {
    for (int i = 0; i < k; i++) sum[m++] = {l[i].key, l[i].w, l[i].pa / 2, l[i].pe / 2, l[i].xar / 2, sign * l[i].xai / 2, l[i].xer / 2, sign * l[i].xei / 2};
  };
  double dm[2] = {dc ? dc[0] : 0, dc ? dc[1] : 0}, dx[2] = {0, 0};
  half(out, n, 1);
  if (om != 0) n = probeLines(PRIMARY, t, R, beta, -om, theta, D, pw.mirror.data(), max, work, dm, q, reach);
  half(om != 0 ? pw.mirror.data() : out, n, -1);
  if (t == ORBIFOLD) {
    const double bL = beta * (1 - om), bR = beta * (1 + om);
    const warm::Sectors s = warm::sectors(ensemble(CIRCLE, R, beta, om).Z, bL, bR);
    const Field f = primaryOf(t, R, q);
    const CrossSectors c = crossSectors(f.h, f.hb, bL, bR, s.Ug, s.T, s.Tg);
    // keyed as O's lines are (2dcft-model.cpp vertexLines, in its frame), the trace with g's between (±m, 0) and (0, ±n):
    // w = |m²/2r² − n²r²/2| + N, which is mj/2r² + nkr²/2 + N at (j, k) = ±(m, −n)
    const double r = dual(R);
    const int mq = R >= 1 ? q.m : q.n, nq = R >= 1 ? q.n : q.m, up = std::abs(mq) / r >= std::abs(nq) * r ? 1 : -1;
    m += warm::cosineSectors(c.h, c.h, up * mq, -up * nq, bL, bR, theta, std::min(D, 64.0), {0, c.Ug, c.T, c.Tg}, sum + m, std::min(CROSS_LINES, static_cast<int>(pw.sum.size()) - m), work, dx,
                             [](int j, int k, int N) { return static_cast<uint32_t>(((j + 256) * 2048 + (k + 1024)) * 512 + (N + 256)); });
  }
  if (dc) { dc[0] = (dc[0] + dm[0]) / 2 + dx[0]; dc[1] = (dc[1] - dm[1]) / 2 + dx[1]; }
  // the lines at one w are one (as probeLines merges a vertex operator's), and a sum under 0 is rounding
  const auto byW = [](const ProbeLine &a, const ProbeLine &b) { return a.w < b.w; };
  std::sort(sum, sum + m, byW);
  int k = 0;
  for (int i = 0; i < m;) {
    ProbeLine l = sum[i];
    int j = i + 1;
    for (; j < m && sum[j].w - sum[i].w < 1e-6; j++) {
      const ProbeLine &o = sum[j];
      l.key = std::min(l.key, o.key);
      l.pa += o.pa; l.pe += o.pe; l.xar += o.xar; l.xai += o.xai; l.xer += o.xer; l.xei += o.xei;
    }
    i = j;
    if (!(l.pa > 0)) l.pa = l.xar = l.xai = 0;
    if (!(l.pe > 0)) l.pe = l.xer = l.xei = 0;
    if (l.pa + l.pe > 0) sum[k++] = l;
  }
  if (k > max) { // the strongest the pulse reaches, in increasing w
    const auto reached = [&](const ProbeLine &l) { return l.w * (l.pa + l.pe) * fd::exp(-reach * l.w * l.w); };
    std::nth_element(sum, sum + max, sum + k, [&](const ProbeLine &a, const ProbeLine &b) { return reached(a) > reached(b); });
    k = max;
    std::sort(sum, sum + k, byW);
  }
  std::copy(sum, sum + k, out);
  return k;
}

int spectrumLines(const ProbeSpectrum &S, double theta, ProbeLine *out, ProbeWork &work, PairWork &pw, double reach) {
  if (S.probe == LAMBDA) {
    // Λ: on the generic theory warm (its two saddles); else cold, in the vacuum or, under a flux, the circle's ground state
    const double om = turnable(S.omega);
    if (S.theory == GENERIC) return lambda::genericLines(S.c, S.beta * (1 - om), S.beta * (1 + om), S.D, theta, out);
    const ZeroModes g = S.flux != 0 ? zeroModes(S.theory, S.R, 0, 0, S.flux) : ZeroModes{};
    return lambda::coldLines(centralCharge(S.theory), g.h, g.hb, S.D, theta, out);
  }
  if (S.theory == GENERIC) {
    const double om = turnable(S.omega);
    return generic::energyLines(S.c, S.beta * (1 - om), S.beta * (1 + om), S.D, theta, out);
  }
  if (S.probe == PRIMARY && S.primary.pair) return pairLines(S.theory, S.R, S.beta, S.omega, theta, S.D, out, PROBE_LINES, work, pw, nullptr, S.primary, reach);
  return probeLines(S.probe, S.theory, S.R, S.beta, S.omega, theta, S.D, out, PROBE_LINES, work, nullptr, S.primary, reach, S.flux);
}

void pickupWeights(ProbeSpectrum &S, double note, ProbeWork &work, EarWork &ew) {
  using cx = std::complex<double>;
  const int n = S.n;
  const double u = 1 / note, reach = reachOf(S.tau, note);
  // X(φ) of every line into dst: at the strike its weight; at the angle the lines were made at, theirs; else made again
  // there (the same lines, in the same order: their keys matched), the left's way round as the conjugate
  const auto at = [&](double phi, cx *dst) {
    if (phi == 0) { for (int i = 0; i < n; i++) dst[i] = S.lines[i].pa + S.lines[i].pe; return; }
    const ProbeLine *src = S.lines.data();
    int nX = n;
    if (std::abs(phi) != S.theta) {
      nX = spectrumLines(S, std::abs(phi), ew.lines.data(), work, ew.pair, reach);
      src = ew.lines.data();
    }
    for (int i = 0, j = 0; i < n; i++) {
      const ProbeLine *q = nullptr;
      if (j < nX && src[j].key == S.lines[i].key) q = &src[j++];
      else for (int m = 0; m < nX; m++) if (src[m].key == S.lines[i].key) { q = &src[m]; j = m + 1; break; }
      const cx c = q ? cx(q->xar + q->xer, q->xai + q->xei) : cx(0);
      dst[i] = phi < 0 ? std::conj(c) : c;
    }
  };
  // With T + T̄ at the strike, a line of T at level k carries ⟨[L_k, L_−k]⟩ = 2k⟨h⟩ + c(k³ − k)/12 = W, and of T̄ the
  // same with ⟨h̄⟩, W̄ (each also by its movers' coth(β_{L,R}k/2) in xa + xe: the same for every operator that shares
  // the line's half, so the halves' ratios below are the commutator's). An operator of its own hears each half by what
  // it shares with it, normalised by its own two-point function as T + T̄ is (T's c/2 a side: T or T̄ alone √2 times):
  // T − T̄ by ±1; T or T̄ by √2; on the circle (L_−k = Σ a_−k+j a_j/2, a_0 = p_L) the modulus ∂X∂̄X through its a_k ā_0
  // by ⟨[a_k p_R, L_−k]⟩ = k⟨p_L p_R⟩, ∂X through a_k by k⟨p_L⟩ (T̄'s half: ā_k, p_L and p_R exchanged), each against
  // T + T̄'s √c; on the Ising model ε, through the σ states ([L_k, ε(1)] = (k + 1)h ε + ∂ε), by k h_ε ⟨ε⟩ (h_ε = ½),
  // ⟨ε⟩ the ring's one-point function: silent cold.
  bool zm = false, eps = false;
  for (const Ear &e : S.ears) { zm = zm || (e.op >= EAR_MOD && e.op <= EAR_JB); eps = eps || e.op == EAR_EPS; }
  const ZeroModes z = zm && S.theory != GENERIC ? zeroModes(S.theory, S.R, S.beta, S.omega, S.flux) : ZeroModes{};
  double hh = z.h, hhb = z.hb, one = 0;
  if (eps && S.beta > 0 && S.theory != GENERIC) {
    const double om = turnable(S.omega);
    one = isingEnergy(S.beta * (1 - om), S.beta * (1 + om));
    const Ensemble e = ensemble(S.theory, S.R, S.beta, S.omega, S.flux);
    hh = e.h; hhb = e.hb;
  }
  const double cc = S.theory == GENERIC ? S.c : centralCharge(S.theory), rc = std::sqrt(cc);
  for (int side = 0; side < 2; side++) {
    const Ear &e = S.ears[side];
    cx *X = ew.x.data(), *Xp = ew.xp.data(), *Xm = ew.xm.data();
    at(e.phi, X);
    const bool turned = e.read == READ_DTH || e.read == READ_D || e.read == READ_DB || e.op != EAR_SAME;
    if (turned) { at(e.phi + EAR_STEP, Xp); at(e.phi - EAR_STEP, Xm); }
    for (int i = 0; i < n; i++) {
      const ProbeLine &l = S.lines[i];
      const double P = l.pa + l.pe, w = l.w;
      if (!(P > 0)) { S.g[side][i] = S.ref[side][i] = 0; continue; }
      const cx x = X[i], dx = turned ? (Xp[i] - Xm[i]) / (2 * EAR_STEP) : cx(0), iw(0, w * u);
      cx r;
      switch (e.read) {
        case READ_DT: r = iw * x; break;
        case READ_DTH: r = u * dx; break;
        case READ_D: r = 0.5 * (iw * x + u * dx); break;
        case READ_DB: r = 0.5 * (iw * x - u * dx); break;
        default: r = x; break;
      }
      S.ref[side][i] = r / P;
      if (e.op == EAR_SAME) { S.g[side][i] = r / P; continue; }
      const double k = w;
      if (!(k > 1e-9)) { S.g[side][i] = 0; continue; }
      const cx q = dx / cx(0, k), cT = 0.5 * (x + q), cTb = 0.5 * (x - q);
      const double vir = cc * (k * k * k - k) / 12, W = 2 * k * hh + vir, Wb = 2 * k * hhb + vir;
      const double over = W > 1e-12 ? 1 / W : 0, overB = Wb > 1e-12 ? 1 / Wb : 0;
      double fT = 0, fTb = 0;
      switch (e.op) {
        case EAR_TMT: fT = 1; fTb = -1; break;
        case EAR_T: fT = std::sqrt(2.0); break;
        case EAR_TB: fTb = std::sqrt(2.0); break;
        case EAR_MOD: fT = k * z.plpr * over * rc; fTb = k * z.plpr * overB * rc; break;
        case EAR_J: fT = k * z.pl * over * rc; break;
        case EAR_JB: fTb = k * z.pr * overB * rc; break;
        case EAR_EPS: fT = k * 0.5 * one * over * rc; fTb = k * 0.5 * one * overB * rc; break;
        default: break;
      }
      // each half, a left or a right mover, differentiated as its own states are (∂_θ: ±ik)
      const cx eL = fT * cT, eR = fTb * cTb, ik(0, k * u);
      cx g;
      switch (e.read) {
        case READ_DT: g = ik * (eL + eR); break;
        case READ_DTH: g = ik * (eL - eR); break;
        case READ_D: g = ik * eL; break;
        case READ_DB: g = ik * eR; break;
        default: g = eL + eR; break;
      }
      S.g[side][i] = g / P;
    }
    if (e.flip) for (int i = 0; i < n; i++) S.g[side][i] = -S.g[side][i]; // (a mirrored pickup's ∂_θ or T − T̄)
  }
}

int probeRingLines(const ProbeSpectrum &S, double R, double note, double f0, double fmax, double eps, double age, double tau, int K,
                   Scratch &s, const Ring::Out &o, double *total, double a) {
  K = std::min(K, MAX_LINES);
  if (total) *total = 0;
  if (!(eps > 0) || S.n == 0 || !(f0 > 0)) return 0;
  const double c = (TAU * tau) * (TAU * tau), toF = f0 / note;
  // each line's w at this radius (in s.power for now), and the lowest heard
  double W = 0, flo = fmax;
  for (int i = 0; i < S.n; i++) {
    const double w = probeW(S, S.lines[i], R, a), f = toF * w;
    s.power[i] = w;
    if (f >= F_LOW && f < fmax) flo = std::min(flo, f);
  }
  // each line's share of the strike: the energy it carries, w (pa + pe), as the pulse reaches it
  // (against the lowest line heard, so that nothing underflows: the shares are normalised)
  double ws[PROBE_LINES];
  for (int i = 0; i < S.n; i++) {
    const ProbeLine &l = S.lines[i];
    const double w = s.power[i], f = toF * w;
    ws[i] = w; s.power[i] = 0;
    if (f < F_LOW || f >= fmax) continue;
    const double pw = w * (l.pa + l.pe) * fd::exp(-c * (f * f - flo * flo));
    s.power[i] = pw; W += pw;
  }
  if (!(W > 0)) return 0;
  // the strike's energy shared out, then cooled: a line at a × the note keeps e^(−a·age) of its share
  // (power 2P, so that a²/2 = P)
  double heard = 0;
  for (int i = 0; i < S.n; i++) {
    if (s.power[i] <= 0) continue;
    const double a = std::max(ws[i] / note, 0.5);
    const double pw = 2 * eps * (s.power[i] / W) * fd::exp(-(a - 1) * age);
    s.power[i] = pw; heard += pw;
  }
  if (total) *total = heard / 2;
  int n = 0;
  for (int i = 0; i < S.n; i++) if (s.power[i] > LINE_FLOOR * heard) s.index[n++] = i;
  if (n > K) {
    std::nth_element(s.index.begin(), s.index.begin() + K, s.index.begin() + n, [&](int a, int b) { return s.power[a] > s.power[b]; });
    n = K;
  }
  double kept = 0;
  for (int j = 0; j < n; j++) kept += s.power[s.index[j]];
  const double share = kept > 0 ? std::sqrt(heard / kept) : 0;
  // the pickups levelled together: the louder of them, reading the struck operator's own descendant where it sits, as
  // loud as a pickup at the strike reading O (so one at a node, or reading the quieter half, keeps its share)
  double loudest = 0;
  for (int e = 0; e < 2; e++) {
    double at = 0;
    for (int j = 0; j < n; j++) at += s.power[s.index[j]] * std::norm(S.ref[e][s.index[j]]);
    loudest = std::max(loudest, at);
  }
  const double lv = loudest > 1e-24 * kept ? std::min(std::sqrt(kept / loudest), LEVEL_MAX) : 1, level[2] = {lv, lv};
  // in key order, as the engine's oscillators are
  int ord[MAX_LINES];
  for (int j = 0; j < n; j++) ord[j] = s.index[j];
  std::sort(ord, ord + n, [&](int a, int b) { return S.lines[a].key < S.lines[b].key; });
  for (int j = 0; j < n; j++) {
    const ProbeLine &l = S.lines[ord[j]];
    o.key[j] = l.key; o.freq[j] = toF * ws[ord[j]]; o.amp[j] = share * std::sqrt(s.power[ord[j]]);
    const std::complex<double> gl = level[0] * S.g[0][ord[j]], gr = level[1] * S.g[1][ord[j]];
    o.cpsi[j] = gr.real(); o.spsi[j] = gr.imag();
    if (o.lre) { o.lre[j] = gl.real(); o.lim[j] = gl.imag(); }
  }
  return n;
}

// ---- The engine ----

namespace {
// SplitMix64: a line's phase at its start, from its ring's seed and its key
uint64_t mix(uint64_t x) {
  x += 0x9E3779B97F4A7C15ull;
  x = (x ^ (x >> 30)) * 0xBF58476D1CE4E5B9ull;
  x = (x ^ (x >> 27)) * 0x94D049BB133111EBull;
  return x ^ (x >> 31);
}
int minimalIndex(int series, int m) { // in the catalog's order: m = 3 … 30, at each A, then D (m ≥ 5), then E
  static constexpr int E_AT[] = {11, 12, 17, 18, 29, 30};
  const auto hasE = [](int q) { for (int e : E_AT) if (e == q) return true; return false; };
  if (series == series_::D) m = std::max(m, 5);
  if (series == series_::E) { int best = E_AT[0]; for (int e : E_AT) if (std::abs(e - m) < std::abs(best - m)) best = e; m = best; }
  int i = 0;
  for (int q = 3; q < m; q++) i += 1 + (q >= 5) + hasE(q);
  return i + (series == series_::D ? 1 : series == series_::E ? 1 + (m >= 5) : 0);
}
// The theory the controls name (2dcft-params.js member): the Family's, and in it the one its sliders or list name. A
// family that runs across c = 1 names a minimal model below it, and at it a point of the orbifold line, pinned at its
// radius (the ℤ₄ parafermions at √3, the N = 1 model m = 4 and the coset SU(2)₂ × SU(2)₂ / SU(2)₄ at √6); R is 0
// where the ring's radius is the Radius's.
struct Member { Theory theory; double R = 0; };
// a theory past c = 1 by its id (All 1 < c < 3/2's keys, 2dcft-params.js KNOWN): Z5 … Z9, N5 … N30, Ising × a minimal
// model (IA4 …), W5, W6, C33, C43, TT
Theory knownTheory(const char *id) {
  const int n = std::atoi(id + (id[0] == 'I' ? 2 : 1));
  switch (id[0]) {
    case 'Z': return static_cast<Theory>(BEYOND0 + n - 5);
    case 'N': return static_cast<Theory>(BEYOND0 + 5 + n - 5);
    case 'I': return static_cast<Theory>(ISING0 + minimalIndex(id[1] == 'D' ? series_::D : id[1] == 'E' ? series_::E : series_::A, n));
    case 'W': return static_cast<Theory>(BEYOND0 + 31 + (n == 6));
    case 'C': return static_cast<Theory>(BEYOND0 + 33 + (id[1] == '4'));
    default: return static_cast<Theory>(BEYOND0 + 35); // TT
  }
}
Member memberOf(const double *P) {
  const auto whole = [&](int id, int lo, int hi) { return std::clamp((int)std::lround(P[id]), lo, hi); };
  const auto minimal = [](int series, int m) { return static_cast<Theory>(MINIMAL0 + minimalIndex(series, m)); };
  const auto beyond = [](int i) { return static_cast<Theory>(BEYOND0 + i); }; // Z5 … Z9, N5 … N30, W5, W6, C33, C43, TT
  const int series = whole(p::series, 0, series_::E), m = whole(p::m, 3, 30);
  switch (whole(p::theory, 0, theory_::generic)) {
    case theory_::minimal: return {minimal(series, m)};
    case theory_::orbifold: return {ORBIFOLD};
    case theory_::isolated: return {static_cast<Theory>(TETRAHEDRAL + whole(p::isolated, 0, 2))};
    case theory_::parafermions: {
      const int k = whole(p::k, 2, 9);
      if (k == 2) return {minimal(series_::A, 3)};
      if (k == 3) return {minimal(series_::D, 5)};
      if (k == 4) return {ORBIFOLD, std::sqrt(3.0)};
      return {beyond(k - 5)};
    }
    case theory_::superconformal:
      if (m == 3) return {minimal(series_::A, 4)};
      if (m == 4) return {ORBIFOLD, std::sqrt(6.0)};
      return {beyond(5 + m - 5)};
    case theory_::w3: {
      const int q = whole(p::p, 4, 6);
      return {q == 4 ? minimal(series_::D, 5) : beyond(31 + q - 5)};
    }
    case theory_::coset: { // k and l one theory either way round; l at most the largest under c = 3/2
      const int k = whole(p::ck, 1, 4), l = std::min(whole(p::cl, 1, 28), k <= 2 ? 28 : 7 - k);
      const int a = std::min(k, l), b = std::max(k, l);
      if (a == 1) return {minimal(series_::A, b + 2)};
      if (a == 2) return b == 2 ? Member{ORBIFOLD, std::sqrt(6.0)} : Member{beyond(5 + b + 2 - 5)};
      return {beyond(b == 3 ? 33 : 34)};
    }
    case theory_::ising: return {static_cast<Theory>(ISING0 + minimalIndex(series, m))};
    case theory_::tt: return {beyond(35)};
    case theory_::allBelow: return {static_cast<Theory>(MINIMAL0 + whole(p::below, 0, (int)std::size(kKeys_below) - 1))};
    case theory_::allOne: return {static_cast<Theory>(CIRCLE + whole(p::one, 0, (int)std::size(kKeys_one) - 1))};
    case theory_::allAbove: return {knownTheory(kKeys_above[whole(p::above, 0, (int)std::size(kKeys_above) - 1)])};
    case theory_::generic: return {GENERIC};
    default: return {CIRCLE};
  }
}
Probe probeOf(double v) { return static_cast<Probe>(std::clamp((int)std::lround(v), 0, static_cast<int>(LAMBDA))); }
static_assert(static_cast<int>(probe_::lambda) == static_cast<int>(LAMBDA), "the Probe control's Λ is the engine's LAMBDA");
bool onLine(Theory t) { return t == CIRCLE || t == ORBIFOLD; }
// The Δ the Arpeggio puts on a held key's note: the theory's lightest state's, its first primary's (the generic theory's
// T + T̄ its own note)
double arpNote(Probe p, Theory t, double R) { return t == GENERIC ? probeNote(modelProbe(p), t, R) : kTUnit(PRIMARY, t, R); }
constexpr int ARP_WITHIN = 6; // Octaves: past this, every primary where its Δ puts it
} // namespace

void CftEngine::Voice::clear() {
  on = down = damped = false;
  count = 0; freeCount = SLOTS; stale = 0; madeOver = -1;
  for (int i = 0; i < SLOTS; i++) free[i] = SLOTS - 1 - i;
  eps = 0; press = {}; lift = 1; probe = HEAT; keyed = silent = false; rung = -1; octave = 0; fNote = gate = 0; reply = false; note = 0; speed = 1; climb = until = sounded = 0; cooled = 0; tau = 0; specTau = 0; holds = 0; held = false; specR = -1; fixedR = 0; flux = 0; specA = 0; mass = 0; gauge = 0; since = 0; coneBeta = 0; charge = 0; specC = 0;
  for (int i = 0; i < SLOTS; i++) wAt[i] = NAN; // no turn taken yet
}

CftEngine::CftEngine(double fs) : Engine(fs), voices(kMaxVoices), channels(fusion::CHANNELS), bufL(CHUNK), bufR(CHUNK) {
  catalog(); gauge::lines(); // built here, never on the audio thread
  primaries(CIRCLE); // (and every theory's primaries with it)
  massiveMost();      // (the massive free fermions' catalogs and their keys)
  for (Voice &v : voices) v.clear();
}

void CftEngine::setParams(const double *p) {
  for (int i = 0; i < p::count; i++) P[i] = p[i];
  hasParams = true;
  const Tuning tuning = tuningOf(P.data());
  // the tuning may have moved (a Canon's answer, on no key, keeps the pitch it was given)
  for (Voice &v : voices) if (v.on && (!v.reply || v.keyed)) v.fKey = v.fNote = keyFreq(v.key) * tuning.ratio(v.key);
}

int CftEngine::voiceCount() const {
  int n = 0;
  for (const Voice &v : voices) n += v.on;
  return n == 0 && (stepping || asked > 0 || echoing > 0) ? 1 : n; // (an arpeggio between two steps still plays, and a ring about to answer)
}

void CftEngine::setSustain(bool on) {
  sustain = on;
  if (!on) for (int k = 0; k < 128; k++) if (!heldDown[k]) heldVel[k] = 0; // (the pedal holds an arpeggio's keys too)
  if (!on) for (Voice &v : voices) if (v.on && !v.down) v.damped = true;
}

void CftEngine::allNotesOff() {
  for (Voice &v : voices) v.clear();
  presses.clear();
  std::fill(std::begin(heldVel), std::end(heldVel), 0.0);
  std::fill(std::begin(heldDown), std::end(heldDown), false);
  stepping = false;
  empty();
  if (canons()) quiet();
}

// A probe's spectrum for these, from the cache or computed (and kept, in place of the one used
// longest ago). What it does not depend on is left out of its name, so that more rings share it.
const ProbeSpectrum &CftEngine::spectrumOf(Probe p, Theory t, double R, double beta, double omega, const Ear *ears, const Operator &q, double tau, double flux, double fKey, double c) {
  if (t != GENERIC) c = 0;
  const bool hot = beta > 0 && ringHot(p, t, q, R);
  if (!hot) { beta = 0; omega = 0; }
  const double a = t == CIRCLE && p != HEAT && p != QUENCH ? fluxOf(flux) : 0;
  // (a hot vertex operator has more lines than are kept: those its pulse reaches are, so the pulse names it too, and so
  // the orbifold's hot lightest, σ or cos(X/r) with its twisted sectors; under a flux, cos(X/R) and every vertex
  // operator, cold too, are summed so)
  if (!(hot && (p == PRIMARY || (p == LIGHTEST && t == ORBIFOLD))) && !(a != 0 && (p == PRIMARY || p == LIGHTEST))) tau = 0;
  // R and 1/R are one theory (but a vertex operator's (m, n) at R is (n, m) at 1/R: its own R; and the boson's own
  // operators at a pickup tell them apart, p_L p_R changing sign)
  const bool boson = ears[0].op == EAR_MOD || ears[0].op == EAR_J || ears[0].op == EAR_JB || ears[1].op == EAR_MOD || ears[1].op == EAR_J || ears[1].op == EAR_JB;
  // (the orbifold's twist field σ, hot, at dual(R): its lines move with R, as the lightest's)
  if (p == PRIMARY) R = t == CIRCLE || (t == ORBIFOLD && q.sector == 0) ? R : t == ORBIFOLD && hot ? dual(R) : 1;
  else if (!(boson && t == CIRCLE)) R = onLine(t) && (hot || p == LIGHTEST || a != 0) ? dual(R) : 1;
  // (a warm ring past the circle's lines made as far as its pulse reaches: reachedD)
  const double note = probeNote(modelProbe(p), t, R, q), D = hot && t != CIRCLE && p != MODULUS ? reachedD(reachOf(tau, note), note, fKey) : D_MAX;
  for (ProbeSpectrum &S : spectra) {
    if (S.R >= 0 && S.probe == p && S.primary == q && S.theory == t && S.R == R && S.beta == beta && S.omega == omega && S.ears[0] == ears[0] && S.ears[1] == ears[1] && S.tau == tau && S.flux == a && S.D == D && S.c == c) { S.used = ++uses; return S; }
  }
  ProbeSpectrum *S = &spectra[0];
  for (ProbeSpectrum &x : spectra) if (x.used < S->used) S = &x;
  // its lines made at a pickup's angle (the right's, else the left's), which so costs nothing more there
  const double theta = ears[1].phi != 0 ? std::abs(ears[1].phi) : std::abs(ears[0].phi);
  S->probe = p; S->primary = q; S->theory = t; S->R = R; S->beta = beta; S->omega = omega; S->theta = theta; S->tau = tau; S->flux = a; S->D = D; S->c = c; S->used = ++uses;
  S->ears[0] = ears[0]; S->ears[1] = ears[1];
  S->n = spectrumLines(*S, theta, S->lines.data(), work, earWork.pair, reachOf(tau, note));
  pickupWeights(*S, note, work, earWork);
  return *S;
}

// A slide arrives as Rotation would take it, signed: SLIDE_MAX at the key's top end, −SLIDE_MAX at its
// bottom (the descriptor's mpe.slide, mirrored about Rotation's default of 0: shared/expression.js slideOf)
constexpr double SLIDE_MAX = 0.6;
// (A slide moves: Mass, up to MASS_SLIDE more at the key's top end and as much less at its bottom; Flux,
// half a quantum more or less)
constexpr double MASS_SLIDE = 2;
// What a slide moves on a ring of theory t whose radius is going to R: A slide moves' choice, where the ring has it, and
// its rotation where it has not, as the page offers them (2dcft-params.js slideTargets): a flux on the circle alone, and
// not while the Dirac point's mass above 0 leaves it nothing to thread (2dcft-massive.h); a mass at the two
// free-fermion points
int CftEngine::slideTarget(Theory t, double R) const {
  const int to = (int)std::lround(P[p::slideTo]);
  if (byPrimary()) return slideTo_::spin; // (the Primaries keyboard and the Arpeggio: no flux, no mass, a conformal ring)
  if (t == CIRCLE && P[p::gauge] > 0) return slideTo_::spin; // (a gauged circle holds no flux and no mass: Ring)
  const bool free = massive::kindOf(t, R) != massive::NONE;
  if (to == slideTo_::flux && t == CIRCLE && !(free && P[p::mass] > 0)) return to;
  if (to == slideTo_::mass && free) return to;
  return slideTo_::spin;
}
double CftEngine::slideSpin(int key, int to) const { return to == slideTo_::spin ? expr.slideOr(key, 0) : 0; }
double CftEngine::slideFlux(int key, int to) const { return to == slideTo_::flux ? 0.5 * expr.slideOr(key, 0) / SLIDE_MAX : 0; }
double CftEngine::slideMass(int key, int to) const { return to == slideTo_::mass ? MASS_SLIDE * expr.slideOr(key, 0) / SLIDE_MAX : 0; }
// The mass a ring at the free-fermion point takes: its own (gliding) on the Ising model, and on the circle while
// its radius is at R = √2 and stays there (one gliding past it takes none)
double CftEngine::massOf(const Voice &v, double lnTarget) const {
  if (v.ring.theory == CIRCLE && std::abs(fd::exp(lnTarget) - std::sqrt(2.0)) > massive::DIRAC_NEAR) return 0;
  return v.mass;
}

// The ring a strike on key makes now, as the controls name it.
CftEngine::Named CftEngine::named(int key, int rung) const {
  Named n;
  const Member member = memberOf(P.data());
  n.theory = member.theory; n.fixedR = member.R;
  if (byPrimary()) {
    // Mode: Primaries (2dcft-keys.h): one closed ring at the radius the controls name, and the key's own primary (none:
    // a key past the last, silent); no strip, no gauge, no mass, no flux, no boundary state. Mode: Arpeggio: the key's own
    // ring, as closed, and the step's primary (the generic theory's, whose primaries are a continuum: its T + T̄)
    n.keyed = keyed();
    const double R = n.fixedR > 0 ? n.fixedR : fd::exp(lock.lnR(fd::log(std::clamp(P[p::radius], R_MIN, R_MAX))));
    const KeyField *k = keyOf(n.theory, R, n.keyed ? key : n.theory == GENERIC ? KEY_FIRST : KEY_FIRST + 1 + std::max(0, rung));
    if (!k) { n.silent = true; n.probe = ENERGY; return n; }
    n.probe = k->probe;
    n.primary = keptPrimary(n.theory, k->probe, k->primary, KEY_CHARGE);
    n.bound = keptBoundary(n.theory, false, {});
    return n;
  }
  // (the generic theory has T + T̄ and Λ alone: whatever else the Probe says, T + T̄ strikes)
  Probe probe = probeOf(P[p::probe]);
  if (n.theory == GENERIC && probe != LAMBDA) probe = ENERGY;
  // a primary's operator, as the controls name it
  const Operator asked = keptPrimary(n.theory, probe, {{(int)std::lround(P[p::momentum]), (int)std::lround(P[p::winding]), (int)std::lround(P[p::twist]), (int)std::lround(P[p::primary])}});
  if (n.theory != GENERIC && probe != LAMBDA && !probeExists(probe, n.theory, asked)) probe = HEAT; // no boundary state built, no modulus, or the identity: struck with heat
  // cut open (Shape: a strip, where the theory has them: 2dcft-strip.h), between the two ends the controls name (End a
  // and End b, beside Shape): heated
  n.open = std::lround(P[p::shape]) == shape_::strip && strip::has(n.theory);
  // (a brane's place: its position is its angle φ = X/R round the target, in degrees; the model takes at = φ/180°)
  if (n.open) n.ends = strip::kept(n.theory, {{std::lround(P[p::braneA]) == braneA_::neumann, P[p::braneAtA] / 180, (int)std::lround(P[p::cardyRA]), (int)std::lround(P[p::cardySA])},
                                               {std::lround(P[p::braneB]) == braneB_::neumann, P[p::braneAtB] / 180, (int)std::lround(P[p::cardyRB]), (int)std::lround(P[p::cardySB])}});
  if (n.open) probe = HEAT;
  // gauged part of the way to its orbifold (Gauge: Ring), a circle has no operator probe or boundary state built here either
  if (n.theory == CIRCLE && !n.open && P[p::gauge] > 0) probe = HEAT;
  // a free fermion with a mass is no conformal theory: no operator probe or boundary state here, so it is heated
  // (a key's own slide can move the mass: a key of its own, then; key −1, none)
  const double R = n.fixedR > 0 ? n.fixedR : fd::exp(lock.lnR(fd::log(std::clamp(P[p::radius], R_MIN, R_MAX))));
  n.bySlide = probe != HEAT && massive::kindOf(n.theory, R) != massive::NONE;
  if (n.bySlide && P[p::mass] + slideMass(key, slideTarget(n.theory, R)) != 0) probe = HEAT;
  n.probe = probe;
  n.primary = probe == PRIMARY ? asked : Operator{};
  // a quench's boundary state, as the controls name it (and as a ring keeps it, to compare)
  n.bound = keptBoundary(n.theory, probe == QUENCH, {std::lround(P[p::brane]) == brane_::neumann, P[p::braneAt] / 180, (int)std::lround(P[p::cardyR]), (int)std::lround(P[p::cardyS])});
  return n;
}

// The Primaries keyboard's key (KEY_FIRST the identity's), or none past the theory's last primary; its keys made again
// only when the theory or the radius changes (never while a radius glides: R is where it goes)
const KeyField *CftEngine::keyOf(Theory t, double R, int key) const {
  if (!onLine(t)) R = 1;
  if (t != keyTheory || R != keyR) { keyCount = keyFields(t, R, keyMap, KEY_PRIMARIES + 1); keyTheory = t; keyR = R; }
  const int i = key - KEY_FIRST;
  return i >= 0 && i < keyCount ? &keyMap[i] : nullptr;
}
// The pulse a ring struck by pr takes, in periods of its note: the Probe time; on the Primaries keyboard the Probe time
// is in periods of the Ring note (Δ = 1), so that every key's ring hears one pulse, Δ times as many of its note's
double CftEngine::pulseOf(Probe pr, Theory t, double R, const Primary &q) const {
  return keyed() ? P[p::pulse] * probeNote(modelProbe(pr), t, onLine(t) ? R : 1, q) : P[p::pulse];
}

// A ringing ring follows the controls, as its radius does: held, a key's sound changes as the settings do (Jesse,
// 2026-12-20). A brane's place (a strip's end's, or the orbifold's quench's) glides there as the radius does, the
// strip's lines moving with it. Anything else the controls name (the theory, the shape, an end's or the boundary
// state's kind or Cardy state, the probe or its operator) makes the ring over into the one a strike would make now,
// holding the energy its lines hold: heated or quenched, that energy shared out again; an operator's, its lines as the
// operator would have left them, as far cooled as the last operator's were (struck by heat, as just struck), holding
// it (Voice::held). Its old lines hold while the new ones swell in from START, over STALE_HOLD, then fade out as any
// line that leaves (SWELL_T): no strike, no hit, its power held within a dB or two through it.
constexpr double STALE_HOLD = 0.006; // s
constexpr double AT_LAND = 1e-4;     // a gliding brane's place lands once within this (of the half turn, 0.018°) of where it goes
void CftEngine::follow(Voice &v, const Named &n, double dt) {
  Ring &g = v.ring;
  const auto placeless = [](Boundary b) { b.at = 0; return b; };
  if (n.silent) { // (a key gone past the last primary: what it plays fades out, as a make-over's old lines do)
    if (v.silent) return;
    v.silent = true; v.eps = v.holds = 0; v.held = false;
    for (int i = 0; i < v.count + v.stale; i++) {
      const int s = v.order[i];
      if (!v.fading[s]) { v.fading[s] = true; v.gone[s] = v.amp[s] * 1e-3; }
      v.target[s] = v.gone[s];
    }
    v.stale += v.count; v.count = 0; v.madeOver = 0;
    return;
  }
  const bool sameKind = !v.silent && v.keyed == n.keyed && g.theory == n.theory && v.fixedR == n.fixedR && v.probe == n.probe && v.primary == n.primary && g.open == n.open && placeless(g.bound) == placeless(n.bound) &&
                        placeless(g.ends.a) == placeless(n.ends.a) && placeless(g.ends.b) == placeless(n.ends.b);
  if (sameKind) {
    if (g.bound == n.bound && g.ends == n.ends) return;
    const auto glide = [&](double now, double to) { const double x = glideTo(now, to, dt, R_GLIDE); return std::fabs(x - to) < AT_LAND ? to : x; };
    Boundary b = g.bound; b.at = glide(b.at, n.bound.at);
    strip::Ends e = g.ends; e.a.at = glide(e.a.at, n.ends.a.at); e.b.at = glide(e.b.at, n.ends.b.at);
    g.place(b, e);
    return;
  }
  const bool wasOp = v.probe != HEAT && v.probe != QUENCH, isOp = n.probe != HEAT && n.probe != QUENCH;
  const double holds = wasOp ? v.holds : v.eps; // (what its lines hold)
  if (n.fixedR != v.fixedR) v.lnR = n.fixedR > 0 ? fd::log(n.fixedR) : lock.lnR(fd::log(std::clamp(P[p::radius], R_MIN, R_MAX)));
  v.fixedR = n.fixedR;
  if (n.theory != GENERIC) v.charge = 0;
  else if (g.theory != GENERIC) v.charge = generic::keptC(P[p::charge]);
  g.start(n.theory, n.probe == QUENCH, n.bound, n.open, n.ends);
  if (v.keyed && !n.keyed) v.fKey = keyFreq(v.key) * tuningOf(P.data()).ratio(v.key); // (its key's own note again)
  v.probe = n.probe; v.primary = n.primary; v.keyed = n.keyed; v.silent = false;
  v.eps = holds;
  if (isOp) {
    if (!wasOp) v.cooled = 0;
    v.holds = holds; v.held = holds > 0; v.tau = v.specTau = pulseOf(n.probe, n.theory, fd::exp(v.lnR), n.primary); v.specR = -1;
  } else { v.cooled = 0; v.holds = 0; v.held = false; }
  v.coneBeta = -1; // (a quench's front from the strike, as wide as the τ₀ it holds now: chunk)
  // its lines, sounding or stale, all stale now
  for (int i = 0; i < v.count + v.stale; i++) {
    const int s = v.order[i];
    if (!v.fading[s]) { v.fading[s] = true; v.gone[s] = v.amp[s] * 1e-3; }
    v.target[s] = v.gone[s];
  }
  v.stale += v.count; v.count = 0; v.madeOver = 0;
}

// A strike leaves energy in the key's ring: the hardest strike's times the velocity squared, as a
// mallet's kinetic energy goes. A ring still ringing takes it on top (energies add), made over first if the controls
// have changed since its last chunk (follow).
void CftEngine::noteOn(int key, double velocity) {
  if (!hasParams || key < 0 || key > 127 || !(velocity > 0)) return;
  presses.reset(key);
  heldVel[key] = velocity; heldDown[key] = true;
  if (!arpeggio()) {
    strike(key, velocity);
    if (canons()) listen(key, velocity);
    if (!fuses()) return;
    // Mode: Fusion: the ring will answer (a key past the theory's last primary strikes nothing)
    converse(0); // (its theory now, if it has changed since the last chunk)
    const KeyField *k = keyOf(memberOf(P.data()).theory, ringRadius(), key);
    if (!k || asked == ASKS) return;
    asks[asked++] = {key, *k, velocity, P[p::answerAfter]};
    say(kAsked, *k, key - KEY_FIRST, {}, -1, 0);
    return;
  }
  // Mode: Arpeggio: the first key of a chord starts the steps at once, and the others join in as their turns come
  if (wasMode != mode_::arpeggio) arpeggiate(0); // (the Mode changed since the last chunk: what rang under it let go)
  if (!stepping) { stepping = true; lastStep = -1; stepUp = 1; step(); toStep = 1 / P[p::arpRate]; }
}

// A strike on key's ring, by its own operator or (rung ≥ 0) as a step of the Arpeggio: a ring for each primary a key's
// steps strike, so that the one before rings on (operators' strikes add up, on one ring or on several of one size).
// said: the ring's answer (Mode: Fusion), that primary's, on a ring of its own. echo: its answer (Mode: Canon), the image
// of a note, on a ring sized to it.
void CftEngine::strike(int key, double velocity, int rung, const KeyField *said, const Echo *echo) {
  lock.set((int)P[p::lock]);
  const bool reply = said || echo;
  Named n = named(said ? KEY_FIRST : echo ? -1 : key, rung);
  if (said) { n.probe = said->probe; n.primary = keptPrimary(n.theory, said->probe, said->primary, KEY_CHARGE); }
  Voice *v = nullptr;
  for (Voice &x : voices) if (x.on && x.key == key && x.rung == rung && x.reply == reply && (!echo || (!x.keyed && x.climb == 0 && echo->m.climb == 0 && std::fabs(x.fKey / echo->f - 1) < 1e-9)) && (!said || (x.probe == n.probe && x.primary == n.primary && x.ring.theory == n.theory))) { v = &x; break; }
  if (n.silent) { if (v) follow(*v, n, INFINITY); return; } // (a key past the theory's last primary plays nothing)
  if (v) follow(*v, n, INFINITY);
  else {
    for (Voice &x : voices) if (!x.on) { v = &x; break; }
    if (!v) { // every ring rings: the coolest goes
      v = &voices[0];
      for (Voice &x : voices) if (x.eps < v->eps) v = &x;
    }
    v->clear();
    v->on = true; v->key = key; v->rung = rung; v->reply = reply;
    v->K = pick(MAX_LINES, MAX_LINES / 2, MAX_LINES / 4);
    v->seed = mix(0x6366740000000000ull + 1000003ull * (uint64_t)key + strikes);
    v->fKey = v->fNote = echo ? echo->f : keyFreq(key) * tuningOf(P.data()).ratio(key);
    const double w = fd::pow(2.0, wheel * kBendSemitones / 12);
    v->bend = w * (reply ? 1 : expr.bendOf(key));
    v->fixedR = n.fixedR;
    v->lnR = n.fixedR > 0 ? fd::log(n.fixedR) : lock.lnR(fd::log(std::clamp(P[p::radius], R_MIN, R_MAX)));
    const int to = slideTarget(n.theory, n.fixedR > 0 ? n.fixedR : fd::exp(lock.lnR(fd::log(std::clamp(P[p::radius], R_MIN, R_MAX)))));
    v->omega = std::clamp(P[p::rotation] + (reply ? 0 : slideSpin(key, to)), -OMEGA_MAX, OMEGA_MAX); // a slide adds to Rotation, or to Flux
    v->flux = P[p::flux] + (reply ? 0 : slideFlux(key, to));
    v->mass = P[p::mass] + (reply ? 0 : slideMass(key, to));
    v->gauge = P[p::gauge];
    v->charge = n.theory == GENERIC ? generic::keptC(P[p::charge]) : 0;
    v->ring.start(n.theory, n.probe == QUENCH, n.bound, n.open, n.ends);
    v->probe = n.probe; v->primary = n.primary; v->keyed = n.keyed;
    if (v->closed()) { v->flux = v->mass = v->gauge = 0; } // (the Primaries keyboard's ring, and the Arpeggio's: conformal, with no flux)
  }
  if (rung >= 0) {
    // brought down by whole octaves until it is within Octaves of the key (a ring as many times larger)
    const double R = onLine(n.theory) ? fd::exp(v->lnR) : 1, up = fd::log2(probeNote(modelProbe(v->probe), n.theory, R, v->primary) / arpNote(v->probe, n.theory, R));
    const int within = (int)std::lround(P[p::arpOctaves]);
    v->octave = within > ARP_WITHIN ? 0 : std::max(0, (int)std::floor(up + 1e-9) - within + 1);
    v->gate = P[p::arpLength] / P[p::arpRate];
  }
  if (said) {
    // within so many octaves of the lightest primary (Within), and no higher than ANSWER_TOP
    const double R = onLine(n.theory) ? fd::exp(v->lnR) : 1, note = probeNote(modelProbe(v->probe), n.theory, R, v->primary);
    const int within = (int)std::lround(P[p::arpOctaves]);
    v->octave = within > ARP_WITHIN ? 0 : std::max(0, (int)std::floor(fd::log2(note / kTUnit(PRIMARY, n.theory, R)) + 1e-9) - within + 1);
    while (v->octave < 12 && note * P[p::ringNote] * std::ldexp(1.0, -v->octave) > ANSWER_TOP) v->octave++;
    v->gate = P[p::answerLength];
  }
  if (echo) { v->note = echo->id; v->speed = echo->m.speed; v->climb = echo->m.climb; v->until = echo->m.until; v->sounded = 0; v->gate = echo->m.length < 0 ? INFINITY : echo->m.length; }
  const double add = P[p::energy] * velocity * velocity;
  if (v->probe != HEAT && v->probe != QUENCH) {
    // an operator's strike: its lines start afresh, mixed with what still rings by the energy its lines hold (by eps, which
    // outlasts the overtones, a soft strike on a ring whose overtones had gone took that ring's age, and was barely heard)
    const double was = v->holds;
    v->cooled = was + add > 0 ? v->cooled * was / (was + add) : 0;
    v->tau = v->specTau = pulseOf(v->probe, v->ring.theory, fd::exp(v->lnR), v->primary);
    v->holds = was + add;
    if (was > 0) { v->eps = was + add; v->held = true; } // (the next chunk sets eps so that the lines hold it)
    else v->eps += add;
  } else v->eps += add;
  v->struck = true; v->since = 0;
  v->down = true; v->damped = false; v->lift = 1; v->age = ++strikes;
  // Quality: past 16 rings at Medium and 8 at Low, the oldest is damped as on key-up
  if (quality != Quality::high) {
    int ringing = 0;
    for (const Voice &x : voices) ringing += x.on && !x.damped;
    if (ringing > pick(kMaxVoices, 16, 8)) {
      Voice *old = nullptr;
      for (Voice &x : voices) if (x.on && !x.damped && &x != v && (!old || x.age < old->age)) old = &x;
      if (old) old->damped = true;
    }
  }
}

// ---- Mode: Arpeggio (2dcft-engine.h) ----

int CftEngine::rungs() const {
  const Member m = memberOf(P.data());
  const int asked = std::max(1, (int)std::lround(P[p::arpPrimaries]));
  if (m.theory == GENERIC) return 1; // (its T + T̄ alone)
  const double R = m.R > 0 ? m.R : fd::exp(lock.lnR(fd::log(std::clamp(P[p::radius], R_MIN, R_MAX))));
  keyOf(m.theory, R, KEY_FIRST);
  return std::clamp(keyCount - 1, 1, asked);
}

bool CftEngine::holding() const {
  for (double v : heldVel) if (v > 0) return true;
  return false;
}

// The next step, a strike: after the last one in its Order. A step is named by 128 × its primary + its key, so that Up
// takes every held key at one primary before it goes on to the next, and keys that come and go leave its place alone.
void CftEngine::step() {
  lock.set((int)P[p::lock]);
  const int n = rungs(), order = (int)std::lround(P[p::arpOrder]);
  const auto held = [&](int s) { return heldVel[s % 128] > 0; };
  const auto from = [&](int s, int by) { for (s += by; s >= 0 && s < 128 * n; s += by) if (held(s)) return s; return -1; };
  const auto roll = [&] { return (double)(mix(dice++) >> 11) * 0x1.0p-53; };
  int next = -1;
  if (order == arpOrder_::up) { next = from(lastStep, 1); if (next < 0) next = from(-1, 1); }
  else if (order == arpOrder_::down) { next = lastStep < 0 ? -1 : from(std::min(lastStep, 128 * n), -1); if (next < 0) next = from(128 * n, -1); }
  else if (order == arpOrder_::updown) { // (its two ends once each)
    next = from(stepUp > 0 ? lastStep : std::min(lastStep, 128 * n), stepUp);
    if (next < 0) { stepUp = -stepUp; next = from(stepUp > 0 ? std::max(lastStep, -1) : std::min(lastStep, 128 * n), stepUp); }
    if (next < 0) next = from(-1, 1); // (one step alone, or the keys changed)
  } else {
    // Random: any held key and primary, but the last step again; By heat: any held key, and each primary as often as a ring
    // at the Ring temperature holds it, its Boltzmann factor e^(−(Δ − Δ₁)/kT) (a cold ring: the lightest alone)
    const bool heat = order == arpOrder_::heat;
    const Member m = memberOf(P.data());
    const double R = m.R > 0 ? m.R : fd::exp(lock.lnR(fd::log(std::clamp(P[p::radius], R_MIN, R_MAX)))), kT = P[p::ringTemp];
    double weight[KEY_PRIMARIES], sum = 0;
    int keys = 0;
    for (double v : heldVel) keys += v > 0;
    for (int r = 0; r < n; r++) {
      const KeyField *k = heat && r > 0 ? keyOf(m.theory, R, KEY_FIRST + 1 + r) : nullptr, *one = k ? keyOf(m.theory, R, KEY_FIRST + 1) : nullptr;
      weight[r] = !k ? 1 : kT > 0 ? fd::exp(-((k->h + k->hb) / (one->h + one->hb) - 1) / kT) : 0;
      sum += weight[r];
    }
    const bool again = heat || keys * n < 2; // (By heat may strike one twice running: it is a draw)
    for (int tries = 0; tries < 64 && next < 0 && keys > 0; tries++) {
      double x = roll() * sum;
      int r = 0;
      while (r < n - 1 && x >= weight[r]) x -= weight[r++];
      int at = (int)(roll() * keys), key = 0;
      for (key = 0; key < 128; key++) if (heldVel[key] > 0 && at-- == 0) break;
      if (key < 128 && (again || 128 * r + key != lastStep)) next = 128 * r + key;
    }
    if (next < 0) next = from(-1, 1);
  }
  if (next < 0) { stepping = false; return; }
  lastStep = next;
  strike(next % 128, heldVel[next % 128], next / 128);
}

void CftEngine::arpeggiate(double dt) {
  const int mode = (int)std::lround(P[p::mode]);
  if (mode != wasMode) {
    // the Mode moved under held keys: into the Arpeggio, their rings are let go and the steps take them up; out of it, each
    // held key keeps the ring its last step struck, which the controls now make over (follow), and the others are let go
    const bool in = mode == mode_::arpeggio, out = wasMode == mode_::arpeggio;
    if (in || out) for (Voice &v : voices) {
      if (!v.on) continue;
      bool keep = false;
      if (out && v.rung >= 0 && heldVel[v.key] > 0 && !v.damped) {
        keep = true;
        for (const Voice &x : voices) keep &= !(x.on && x.key == v.key && x.rung >= 0 && x.age > v.age);
      }
      if (!keep) { v.down = false; v.damped = true; v.lift = 1; }
      else { v.rung = -1; v.octave = 0; v.down = heldDown[v.key]; v.fKey = v.fNote; }
    }
    stepping = false;
    if (in && holding()) { stepping = true; lastStep = -1; stepUp = 1; toStep = 0; }
    wasMode = mode;
  }
  if (mode != mode_::arpeggio) return;
  // the steps let go of once their Step length is up (the pedal keeps their dampers off, as a key's)
  for (Voice &v : voices) {
    if (!v.on || v.rung < 0 || !v.down) continue;
    v.gate -= dt;
    if (v.gate <= 0) { v.down = false; if (!sustain) v.damped = true; }
  }
  if (!stepping) return;
  if (!holding()) { stepping = false; return; }
  // (its clock keeps its time whatever the chunks; a chunk's strikes are made at its start)
  toStep -= dt;
  const double every = 1 / P[p::arpRate];
  if (toStep > every) toStep = every; // (a faster Rate from now on)
  if (toStep <= 0) { step(); toStep = std::max(toStep + every, 0.0); }
}

// ---- Mode: Fusion (2dcft-engine.h, 2dcft-fusion.h) ----

double CftEngine::ringRadius() const {
  const Member m = memberOf(P.data());
  return m.R > 0 ? m.R : fd::exp(lock.lnR(fd::log(std::clamp(P[p::radius], R_MIN, R_MAX))));
}

void CftEngine::say(Said what, const KeyField &b, int bKey, const KeyField &c, int cKey, double odds) {
  if (!messages) return;
  Message m;
  m.type = kSaid; m.key = 0; m.count = SAID_VALUES;
  const double vals[SAID_VALUES] = {(double)what, (double)heldKey, (double)heldField.probe, primaryCode(heldField.primary), (double)bKey, (double)b.probe, primaryCode(b.primary), (double)cKey, (double)c.probe, primaryCode(c.primary), odds};
  for (int i = 0; i < SAID_VALUES; i++) m.values[i] = (float)vals[i];
  post(m);
}

void CftEngine::empty() {
  asked = 0; holdsOne = false; heldField = KeyField{}; heldKey = 0;
  say(kEmptied, {}, 0, {}, 0, 0);
}

void CftEngine::converse(double dt) {
  const bool on = fuses();
  // (an answer, a Canon's too, lets go when its length is up, the pedal holding its damper off; or when the Mode has moved on)
  for (Voice &v : voices) {
    if (!v.on || !v.reply || v.damped) continue;
    const bool mine = answering(v);
    if (v.down) v.gate -= dt;
    if (v.gate <= 0 || !mine) v.down = false;
    if (!v.down && (!sustain || !mine)) v.damped = true;
  }
  if (!on) { asked = 0; return; }
  const Theory t = memberOf(P.data()).theory;
  if (t != heldTheory) { heldTheory = t; empty(); }
  if (asked == 0) return;
  const double R = onLine(t) ? ringRadius() : 1;
  int left = 0;
  for (int i = 0; i < asked; i++) {
    Ask a = asks[i];
    a.in -= dt;
    if (a.in > 0) { asks[left++] = a; continue; }
    if (!fusion::has(t)) continue; // (T, O, I and the generic theory: no answer)
    keyOf(t, R, KEY_FIRST); // (its keys made)
    fusion::Op ops[fusion::OPS];
    if (!holdsOne) { fusion::opsOf(t, R, KeyField{}, ops, fusion::OPS); heldOp = ops[0]; holdsOne = true; }
    const int n = fusion::channels(t, R, heldOp, a.field, P[p::pulse], keyMap, keyCount, channels.data());
    double x = (double)(mix(dice++) >> 11) * 0x1.0p-53;
    int k = 0;
    while (k < n - 1 && x >= channels[k].p) x -= channels[k++].p;
    fusion::Channel c;
    if (n > 0) c = channels[k];
    else { fusion::opsOf(t, R, a.field, ops, fusion::OPS); c.op = ops[0]; c.field = a.field; c.key = a.key - KEY_FIRST; c.p = 1; } // (all it makes is past the primaries listed: it holds the one struck)
    // (its odds, with every channel of one primary)
    double odds = 0;
    for (int j = 0; j < n; j++) if (channels[j].field.probe == c.field.probe && channels[j].field.primary == c.field.primary) odds += channels[j].p;
    say(kAnswered, a.field, a.key - KEY_FIRST, c.field, c.key, n > 0 ? odds : 1);
    heldOp = c.op; heldField = c.field; heldKey = c.key;
    strike(c.key >= 0 ? KEY_FIRST + c.key : 127, a.velocity, -1, &c.field);
  }
  asked = left;
}

// ---- Mode: Canon (2dcft-engine.h, 2dcft-canon.h) ----

void CftEngine::roll(Roll what, int id, double in, double length, double f, double climb, double until) {
  if (!messages) return;
  Message m;
  m.type = kNote; m.key = 0; m.count = ROLL_VALUES;
  const double vals[ROLL_VALUES] = {(double)what, (double)id, in, length, f, climb, until};
  for (int i = 0; i < ROLL_VALUES; i++) m.values[i] = (float)vals[i];
  post(m);
}

void CftEngine::quiet() {
  noted = echoing = 0; phrase = false;
  roll(kCleared, 0);
}

void CftEngine::listen(int key, double velocity) {
  letGo(key); // (struck again before it was let go)
  if (!phrase) { phrase = true; clock = origin = 0; noted = 0; }
  rest = 0;
  const double f = keyFreq(key) * tuningOf(P.data()).ratio(key);
  const int map = (int)std::lround(P[p::canonMap]);
  noteId = (noteId + 1) % 1000000;
  roll(kYours, noteId, 0, -1, f);
  if (noted == NOTES) return;
  Note &n = notes[noted++];
  n = {noteId, key, velocity, clock, clock, 1, true, false};
  if (std::lround(P[p::canonWhen]) != canonWhen_::along || (map != canon::DILATE && map != canon::INVERT) || echoing == NOTES) return;
  // while you play: the image Answer after behind, or, where it has caught up with you, as far behind again from here
  const double s = map == canon::DILATE ? fd::pow(2.0, P[p::canonInterval] / 12) : 1, after = P[p::answerAfter];
  if (after + (clock - origin) / s < clock - origin) origin = clock;
  Echo &e = echoes[echoing++];
  e = Echo{};
  e.id = n.id; e.key = key; e.velocity = velocity;
  e.in = after + (clock - origin) / s - (clock - origin);
  e.m.length = -1; e.m.speed = s;
  e.f = map == canon::INVERT ? mirrored(f) : f * s;
  n.speed = s; n.echoed = true;
  roll(kAnswer, e.id, e.in, -1, e.f);
}

double CftEngine::mirrored(double f) const {
  const int key = (int)std::lround(P[p::canonMirror]);
  const double f0 = keyFreq(key) * tuningOf(P.data()).ratio(key);
  return f0 * f0 / f;
}

void CftEngine::letGo(int key) {
  for (int i = 0; i < noted; i++) {
    Note &n = notes[i];
    if (!n.down || n.key != key) continue;
    n.down = false; n.off = clock;
    roll(kYoursEnds, n.id, 0, n.off - n.on);
    if (!n.echoed) continue;
    // its image, sounding or still to sound, now has a length (a faster one may be past it already: it ends here)
    double length = (n.off - n.on) / n.speed;
    for (int j = 0; j < echoing; j++) if (echoes[j].id == n.id) echoes[j].m.length = length;
    for (Voice &v : voices) if (v.on && v.reply && !v.keyed && v.note == n.id && v.down) { v.gate = length - v.sounded; length = std::max(length, v.sounded); }
    roll(kAnswerEnds, n.id, 0, length);
    notes[i--] = notes[--noted];
  }
}

void CftEngine::repeat(double dt) {
  if (!canons()) { if (phrase || echoing > 0) quiet(); return; }
  if (phrase) {
    clock += dt;
    bool down = false;
    double T = 0;
    for (int i = 0; i < noted; i++) { down |= notes[i].down; T = std::max(T, notes[i].off); }
    rest = down ? 0 : rest + dt;
    if (rest >= P[p::answerAfter]) { // the phrase is over: its image, from now
      const canon::Map map = static_cast<canon::Map>((int)std::lround(P[p::canonMap]));
      const double by = fd::pow(2.0, P[map == canon::CLIMB ? p::canonClimb : p::canonInterval] / 12);
      double first = INFINITY; // (the notes' own start: those answered as they were played are not in it)
      for (int i = 0; i < noted; i++) first = std::min(first, notes[i].on);
      for (int i = 0; i < noted && echoing < NOTES; i++) {
        const Note &n = notes[i];
        const double f = keyFreq(n.key) * tuningOf(P.data()).ratio(n.key);
        Echo &e = echoes[echoing++];
        e = Echo{};
        e.id = n.id; e.key = n.key; e.velocity = n.velocity;
        e.m = canon::image(map, n.on - first, n.off - first, T - first, by);
        e.in = e.m.at;
        e.f = map == canon::INVERT ? mirrored(f) : f * e.m.speed;
        roll(kAnswer, e.id, e.in, e.m.length, e.f, e.m.climb, e.m.until);
      }
      phrase = false; noted = 0;
    }
  }
  int left = 0;
  for (int i = 0; i < echoing; i++) {
    Echo e = echoes[i];
    e.in -= dt;
    if (e.in > 0) { echoes[left++] = e; continue; }
    strike(e.key, e.velocity, -1, nullptr, &e);
  }
  echoing = left;
}

// Key up: the damper comes down on the ring, unless the pedal holds it off. Lift: a slow lift lets
// it down twice as slowly, a fast one twice as fast.
void CftEngine::noteOff(int key, double velocity) {
  if (key < 0 || key > 127) return;
  heldDown[key] = false;
  if (canons()) letGo(key);
  if (!sustain) heldVel[key] = 0;
  else if (arpeggio()) return; // (the pedal keeps its steps going)
  for (Voice &v : voices) {
    if (!v.on || v.key != key || !v.down || v.reply) continue;
    v.down = false;
    v.lift = liftScale(velocity);
    if (!sustain) v.damped = true;
  }
}

void CftEngine::frame() {
  int left = 0;
  for (const Voice &v : voices) left += v.on;
  if (left == 0 && told) return;
  told = left == 0;
  Message m;
  m.type = kFrame;
  int c = 0;
  // the last struck first: the Arpeggio's rings, a key's each, in the order the page is to show them
  const Voice *order[kMaxVoices];
  int rings = 0;
  for (const Voice &v : voices) {
    if (!v.on) continue;
    int i = rings++;
    while (i > 0 && order[i - 1]->age < v.age) { order[i] = order[i - 1]; i--; }
    order[i] = &v;
  }
  for (int r = 0; r < rings; r++) {
    const Voice &v = *order[r];
    // (a Canon's answer is on no key: the one nearest its pitch)
    const double key = v.reply && !v.keyed ? std::round(69 + 12 * fd::log(v.ring.f / keyFreq(69)) / fd::log(2.0)) : v.key;
    const double vals[FRAME_VALUES] = {key, v.eps, v.probe == HEAT || v.probe == QUENCH ? v.ring.kT() : v.cooled, v.ring.R, v.ring.f, (double)(v.ring.theory + 256 * v.probe), v.ring.crossed ? -v.ring.omega : v.ring.omega,
                                       v.ring.open ? strip::endCode(v.ring.ends.a) : boundaryCode(v.ring.bound), primaryCode(v.primary), v.ring.flux, v.ring.open ? strip::endCode(v.ring.ends.b) : 0};
    for (int i = 0; i < FRAME_VALUES; i++) m.values[FRAME_VALUES * c + i] = (float)vals[i];
    left--;
    if (++c == FRAME_RINGS) { m.count = (uint16_t)(FRAME_VALUES * c); m.key = (int16_t)left; post(m); c = 0; }
  }
  if (c > 0 || told) { m.count = (uint16_t)(FRAME_VALUES * c); m.key = 0; post(m); }
}

void CftEngine::process(float *L, float *R, int n) {
  for (int i = 0; i < n; i++) L[i] = R[i] = 0;
  if (hasParams) {
    for (int i = 0; i < n; i += CHUNK) chunk(L + i, R + i, std::min(CHUNK, n - i));
    toFrame -= n / fs;
    if (toFrame <= 0 && messages) { frame(); toFrame += FRAME_T; if (toFrame <= 0) toFrame = FRAME_T; }
  }
}

// One chunk of every ring: its controls, its temperature, its lines, then the oscillators.
void CftEngine::chunk(float *L, float *R, int n) {
  chunks++;
  const double dt = n / fs, fmax = std::min(0.45 * fs, 20000.0);
  // the pickups: the right θ_R round the ring from the strike one way, the left θ_L the other, each reading O or a
  // descendant of it, and with T + T̄ at the strike an operator of its own (where the theory has it); Pickups on
  // Duplicate or Mirrored, the right's taken from the left's (mirrorRead, mirrorOp)
  const int link = static_cast<int>(std::lround(P[p::pickupLink]));
  const bool linked = link != pickupLink_::independent, mirrored = link == pickupLink_::mirrored;
  const double thetaL = P[p::pickupL] * (TAU / 360), thetaR = linked ? thetaL : P[p::pickupR] * (TAU / 360);
  const int readL = static_cast<int>(P[p::readL]), readR = !linked ? static_cast<int>(P[p::readR]) : mirrored ? mirrorRead(readL) : readL;
  const int earL = static_cast<int>(P[p::earL]), earR = !linked ? static_cast<int>(P[p::earR]) : mirrored ? mirrorOp(earL) : earL;
  const bool dual = std::lround(P[p::channel]) == channel_::dual; // (Channel: Ring::update)
  const double most = fd::pow(1000.0, dt / SWELL_T), glidePsi = 1 - fd::exp(-dt / PSI_T);
  const double wheelR = fd::pow(2.0, wheel * kBendSemitones / 12);
  lock.set((int)P[p::lock]); // the Radius's rational lock (its table built again only when it changes)
  arpeggiate(dt);
  converse(dt);
  repeat(dt);
  const bool arp = arpeggio();
  const Named asNamed = arp ? Named{} : named(-1); // (what the controls name for every key: named)
  for (Voice &v : voices) {
    if (!v.on) continue;
    // what it is, as the controls name it now (follow)
    // (on the Primaries keyboard each key names its own; a held key on the lines keeps its primary as the radius moves,
    // its pitch gliding with its Δ, until it is struck again: a strike plays what the key is then)
    // (an Arpeggio's step its own primary, kept so too as the radius moves; and what a change of the Mode has let go of
    // fades out as it is: arpeggiate)
    if (arp != (v.rung >= 0) || (v.reply && !answering(v))) {
    } else if (asNamed.keyed || arp) {
      Named n = named(v.key, v.rung);
      if (v.reply) { // (an answer keeps its primary, and falls silent in another theory)
        n.silent = v.silent || n.theory != v.ring.theory || n.fixedR != v.fixedR;
        n.probe = v.probe; n.primary = v.primary;
      } else if (v.closed() && !v.silent && n.theory == v.ring.theory && n.fixedR == v.fixedR && onLine(n.theory)) { n.probe = v.probe; n.primary = v.primary; n.silent = false; }
      follow(v, n, dt);
    } else follow(v, asNamed.bySlide && !v.reply ? named(v.key) : asNamed, dt);
    // the radius, the rim speed (Rotation, or the note's own slide) and the size, gliding; the
    // energy: cooling, the damper, the heater
    const double lnTarget = v.fixedR > 0 ? fd::log(v.fixedR) : lock.lnR(fd::log(std::clamp(P[p::radius], R_MIN, R_MAX)));
    v.lnR = glideTo(v.lnR, lnTarget, dt, R_GLIDE);
    const int to = slideTarget(v.ring.theory, fd::exp(lnTarget));
    v.omega = glideTo(v.omega, std::clamp(P[p::rotation] + (v.reply ? 0 : slideSpin(v.key, to)), -OMEGA_MAX, OMEGA_MAX), dt, R_GLIDE);
    const double fluxTo = v.closed() ? 0 : P[p::flux] + (v.reply ? 0 : slideFlux(v.key, to));
    v.flux = glideTo(v.flux, fluxTo, dt, R_GLIDE);
    if (std::fabs(v.flux - fluxTo) < FLUX_LAND) v.flux = fluxTo;
    const double massTo = v.closed() ? 0 : P[p::mass] + (v.reply ? 0 : slideMass(v.key, to));
    v.mass = glideTo(v.mass, massTo, dt, R_GLIDE);
    if (std::fabs(v.mass - massTo) < MASS_LAND) v.mass = massTo;
    const double gaugeTo = v.closed() ? 0 : P[p::gauge];
    v.gauge = glideTo(v.gauge, gaugeTo, dt, R_GLIDE);
    if (std::fabs(v.gauge - gaugeTo) < GAUGE_LAND) v.gauge = gaugeTo;
    if (v.ring.theory == GENERIC) { // (its c, in ln c as the radius in ln R; landing on it, so that its spectrum stops being made again)
      const double cTo = generic::keptC(P[p::charge]);
      v.charge = fd::exp(glideTo(fd::log(v.charge), fd::log(cTo), dt, R_GLIDE));
      if (std::fabs(v.charge - cTo) < C_LAND * cTo) v.charge = cTo;
    }
    const double omega = v.omega;
    // (a Canon's image climbing: its own time running faster as it goes, and its pitch with it)
    const double climbed = v.reply ? canon::rateAt(v.climb, v.until, v.sounded + dt / 2) : 1, speed = v.speed * climbed;
    v.sounded += dt;
    v.bend = glideTo(v.bend, wheelR * (v.reply ? 1 : expr.bendOf(v.key)), dt, B_GLIDE);
    v.press.follow(v.down && !v.reply ? presses.of(v.key) : 0, n, fs);
    double rate = speed * (1 / P[p::cooling] + (v.damped ? 1 / (P[p::damper] * v.lift) : 0));
    const double heat = P[p::press] * v.press.p * v.press.p;
    int k = 0;
    if (v.probe == HEAT || v.probe == QUENCH) { // heated or quenched: its energy shared out, cooling
      if (v.eps < heat) v.eps = heat + (v.eps - heat) * fd::exp(-dt / ATTACK_T);
      else v.eps = std::max(heat, v.eps * fd::exp(-rate * dt));
      if (!(v.eps > EPS_END)) { v.clear(); continue; }
      v.ring.update(fd::exp(v.lnR), omega, v.fKey * v.bend * climbed, v.eps, fmax, 4, v.flux, massOf(v, lnTarget), dual, v.gauge);
      // (its states each ring at a phase of their own, so only how far apart the pickups are matters)
      k = v.ring.lines(v.K, thetaL + thetaR, scratch, {keys, freqs, amps, cpsi, spsi});
      for (int j = 0; j < k; j++) { lre[j] = 1; lim[j] = 0; }
      if (thetaL + thetaR == 0) for (int j = 0; j < k; j++) { cpsi[j] = 1; spsi[j] = 0; }
      // a quench, with the pickups apart, as its front reaches them (Light cone: quenchCorrelation): each line at
      // ±φ/2 at the two, φ its own phase times 1 − η (not in its S-dual channel: that is a strip, with no light cone)
      if (v.since == 0 || v.coneBeta < 0) v.coneBeta = v.ring.beta;
      const double apart = std::min(thetaL + thetaR, TAU - (thetaL + thetaR));
      if (v.probe == QUENCH && v.ring.playsQuench() && v.ring.quench && apart > 0 && P[p::lightCone] > 0) {
        const double c = quenchCorrelation(v.since, apart, v.coneBeta, P[p::lightCone]);
        if (c < 1) for (int j = 0; j < k; j++) {
          const double phi = (1 - c) * (TAU * (double)(mix(v.seed ^ keys[j] ^ 0x6c63000000000000ull) >> 11) * 0x1.0p-53 - TAU / 2);
          lre[j] = fd::cos(phi / 2); lim[j] = -fd::sin(phi / 2); cpsi[j] = fd::cos(phi / 2); spsi[j] = fd::sin(phi / 2);
        }
      }
      v.since += dt * speed;
    } else {
      // a probe ring: its lines lose their energy, each at a rate in proportion to its frequency
      // (cooled counts the note's e-folds); a press keeps striking it, so its lines are partly fresh. The press goes by
      // the energy the lines hold, as a strike does (Voice::holds), and sets what they are to hold this chunk, to. Probe
      // time is followed as it rings, gliding (in ln τ, as the radius in ln R): its lines as the pulse would have left
      // them, holding what they hold.
      // (on the Primaries keyboard every key's ring is one ring, the Ring note's: its lines at w·f₁, the Probe time in
      // periods of f₁ and the Cooling time its Δ = 1 line's, so that a line at f loses its power as e^(−(f/f₁)·t/τ)
      // whichever key struck it)
      const Theory t = v.ring.theory;
      const double R = onLine(t) ? std::clamp(fd::exp(v.lnR), R_MIN, R_MAX) : 1;
      const double note = probeNote(modelProbe(v.probe), t, R, v.primary);
      if (v.keyed) v.fKey = note * P[p::ringNote] * std::ldexp(1.0, -v.octave); // (an answer, brought down)
      // (a step of the Arpeggio: its primary's Δ over the lightest's on the key's note)
      if (v.rung >= 0) v.fKey = v.fNote * note / arpNote(v.probe, t, R) * std::ldexp(1.0, -v.octave);
      const double f0 = v.fKey * v.bend * climbed, tauTo = v.keyed ? P[p::pulse] * note : P[p::pulse];
      if (v.keyed) rate = note / P[p::cooling] + (v.damped ? 1 / (P[p::damper] * v.lift) : 0);
      if (v.tau != tauTo) {
        v.tau = fd::exp(glideTo(fd::log(v.tau), fd::log(tauTo), dt, R_GLIDE));
        if (std::fabs(v.tau - tauTo) < TAU_LAND * tauTo) v.tau = tauTo;
        v.held = true;
      }
      const double H = v.holds;
      double to = v.held ? H : 0; // (0: what eps gives them)
      if (H < heat) {
        to = heat + (H - heat) * fd::exp(-dt / ATTACK_T);
        v.cooled = v.cooled * H / to;
      } else {
        const double loss = rate * dt, kept = fd::exp(-loss);
        v.eps *= kept; v.cooled += loss;
        if (H * kept < heat) { v.cooled *= H * kept / heat; to = heat; } // the press makes up what it lost
        else to *= kept;
      }
      if (to > 0) v.eps = to; // (near enough: set below)
      // its spectrum's weights at its radius, or (the radius moving) at the last one, on all but
      // every PROBE_EVERY-th chunk (the rings taking turns), its lines' frequencies at its radius;
      // so too the rim speed, the flux, the pickups, the Ring temperature, the generic theory's c and the pulse (a change
      // of the pickups or the temperature would otherwise have every ring's spectrum computed again in one chunk)
      const int turn = static_cast<int>(&v - voices.data());
      const double a = t == CIRCLE ? fluxOf(v.flux) : 0, kT = P[p::ringTemp];
      const bool warmTwist = t == ORBIFOLD && (v.probe == PRIMARY || v.probe == LIGHTEST) && kT > 0;
      const int every = warmTwist && v.probe == PRIMARY && v.primary.sector == 2 ? PROBE_EVERY_T : warmTwist ? PROBE_EVERY_W : v.probe == PRIMARY || (v.probe == LIGHTEST && a != 0) ? PROBE_EVERY_V : PROBE_EVERY;
      const int opL = v.closed() ? (int)EAR_SAME : earOpOf(earL, v.probe, t), opR = v.closed() ? (int)EAR_SAME : earOpOf(earR, v.probe, t); // (a key's pickups hear its own operator)
      const Ear ears[2] = {{-thetaL, readL, opL}, {thetaR, readR, opR, mirrored && mirrorFlips(readL, opL)}};
      if (v.specR < 0 || ((R != v.specR || omega != v.specOm || a != v.specA || ears[0] != v.specEars[0] || ears[1] != v.specEars[1] || kT != v.specKT || v.charge != v.specC || v.tau != v.specTau) && (chunks + turn) % every == 0)) {
        v.specR = R; v.specOm = omega; v.specA = a; v.specEars[0] = ears[0]; v.specEars[1] = ears[1]; v.specKT = kT; v.specC = v.charge; v.specTau = v.tau;
      }
      const double Rs = v.specR;
      // (the Ring temperature in quanta of kTUnit's Δ; on the Primaries keyboard, of the Ring note: every key's ring as warm)
      // (and in the Arpeggio, of the lightest's: the orbifold's ∂X∂̄X, whose own quanta are heavier, on a ring as warm)
      const double kTs = v.keyed ? v.specKT / kTUnit(v.probe, t, Rs, v.primary) : v.rung >= 0 ? v.specKT * arpNote(v.probe, t, Rs) / kTUnit(v.probe, t, Rs, v.primary) : v.specKT;
      const ProbeSpectrum &S = spectrumOf(v.probe, t, Rs, probeBeta(v.probe, t, Rs, kTs, v.specOm, v.primary), v.specOm, v.specEars, v.primary, v.specTau, v.specA, v.fKey, v.specC);
      double total = 0;
      k = probeRingLines(S, R, note, f0, fmax, v.eps, v.cooled, v.tau / f0, v.K, scratch, {keys, freqs, amps, cpsi, spsi, lre, lim}, &total, a);
      if (to > 0 && total > 0) { // the lines made to hold it (their power in proportion to eps, their shape cooled's alone)
        const double s = to / total, sa = std::sqrt(s);
        v.eps *= s; total = to;
        for (int j = 0; j < k; j++) amps[j] *= sa;
      }
      v.holds = total; v.held = false;
      if (!(total > EPS_END)) {
        if (v.stale == 0) { v.clear(); continue; }
        k = 0; // (made over into a ring with nothing to play: what it was fades out first)
      }
      v.ring.R = R; v.ring.f = f0; v.ring.eps = v.eps; v.ring.omega = omega; v.ring.flux = v.flux;
    }

    // the lines against the oscillators, both in key order: a line kept moves its oscillator; a new
    // one takes a free slot and swells in from START, at its phase; an oscillator whose line has gone
    // fades out and is freed. At a strike they jump at once; otherwise they move no faster than
    // SWELL_T allows, so lines that meet or part as the radius moves never click.
    const bool attack = v.struck;
    v.struck = false;
    int merged[Voice::SLOTS], m = 0, a = 0, b = 0;
    while (a < v.count || b < k) {
      if (b >= k || (a < v.count && v.okey[v.order[a]] < keys[b])) { // gone
        const int s = v.order[a++];
        if (!v.fading[s]) { v.fading[s] = true; v.gone[s] = v.amp[s] * 1e-3; }
        else if (v.amp[s] <= v.gone[s]) { v.free[v.freeCount++] = s; continue; } // faded
        v.target[s] = v.gone[s];
        merged[m++] = s;
      } else if (a >= v.count || keys[b] < v.okey[v.order[a]]) { // new
        if (v.freeCount == 0) { b++; continue; } // no slot this chunk: the next
        const int s = v.free[--v.freeCount];
        const double phase = TAU * (double)(mix(v.seed ^ keys[b]) >> 11) * 0x1.0p-53;
        v.okey[s] = keys[b]; v.fading[s] = false;
        v.amp[s] = START * amps[b]; v.target[s] = amps[b];
        v.zr[s] = v.amp[s] * fd::cos(phase); v.zi[s] = v.amp[s] * fd::sin(phase);
        v.w[s] = TAU * freqs[b] / fs;
        v.lr[s] = v.lrTo[s] = lre[b]; v.li[s] = v.liTo[s] = lim[b]; v.rr[s] = v.rrTo[s] = cpsi[b]; v.ri[s] = v.riTo[s] = spsi[b];
        merged[m++] = s; b++;
      } else { // kept
        const int s = v.order[a++];
        v.fading[s] = false; v.target[s] = amps[b]; v.w[s] = TAU * freqs[b] / fs;
        v.lrTo[s] = lre[b]; v.liTo[s] = lim[b]; v.rrTo[s] = cpsi[b]; v.riTo[s] = spsi[b];
        merged[m++] = s; b++;
      }
    }
    // a faded slot that came back as a new line is fine: it was freed above and taken again
    // and what it was before it was made over (follow): matched to none, held over STALE_HOLD, then fading out, after
    // these in order
    const int sorted = m;
    for (int i = 0; i < v.stale; i++) {
      const int s = v.order[v.count + i];
      if (v.amp[s] <= v.gone[s]) { v.free[v.freeCount++] = s; continue; } // faded
      merged[m++] = s;
    }
    v.count = sorted; v.stale = m - sorted;
    const bool hold = v.madeOver >= 0 && v.madeOver < STALE_HOLD;
    v.madeOver = v.stale > 0 ? v.madeOver + dt : -1;
    for (int i = 0; i < m; i++) v.order[i] = merged[i];

    // the oscillators: z turns by e^(iω) and grows by g a sample, from amp toward its target over the
    // chunk; each pickup hears Im(z g) of its weight g on the line (the left's, the right's), each weight
    // gliding to its own target over the chunk (in a straight line, so that one that passes through 0, a pickup
    // crossing a node, does). Each line's turn is set first, then the lines run four abreast through the chunk:
    // the same products and sums, in the same order into each sample, as one line at a time, but four
    // recurrences at once keep the processor busy. A ring whose pickups all hear every line as the strike does
    // (weight 1) is mono; one whose left pickup does, and whose weights rest, takes the shorter sum.
    double *outL = bufL.data(), *outR = bufR.data();
    for (int i = 0; i < n; i++) outL[i] = outR[i] = 0;
    double zr[Voice::SLOTS], zi[Voice::SLOTS], cr[Voice::SLOTS], ci[Voice::SLOTS], gl[Voice::SLOTS];
    double wl[4][Voice::SLOTS], dw[4][Voice::SLOTS]; // the weights' lr, li, rr, ri now, and their steps a sample
    bool stereo = false, leftOne = true;
    for (int j = 0; j < m; j++) {
      const int s = v.order[j];
      const double goal = j >= sorted && hold ? v.amp[s] : attack && j < sorted ? v.target[s] : std::clamp(v.target[s], v.amp[s] / most, v.amp[s] * most);
      const double g = v.amp[s] > 0 ? fd::pow(goal / v.amp[s], 1.0 / n) : 1;
      if (v.w[s] != v.wAt[s]) { v.wAt[s] = v.w[s]; v.wc[s] = fd::cos(v.w[s]); v.ws[s] = fd::sin(v.w[s]); }
      cr[j] = g * v.wc[s]; ci[j] = g * v.ws[s];
      zr[j] = v.zr[s]; zi[j] = v.zi[s]; gl[j] = goal;
      double *now[4] = {&v.lr[s], &v.li[s], &v.rr[s], &v.ri[s]};
      const double to[4] = {v.lrTo[s], v.liTo[s], v.rrTo[s], v.riTo[s]};
      for (int q = 0; q < 4; q++) {
        const double d = to[q] - *now[q], next = std::abs(d) < 1e-9 ? to[q] : *now[q] + d * glidePsi;
        wl[q][j] = *now[q]; dw[q][j] = (next - *now[q]) / n;
        *now[q] = next;
      }
      if (wl[0][j] != 1 || wl[1][j] != 0 || dw[0][j] != 0 || dw[1][j] != 0) leftOne = false;
      if (!leftOne || wl[2][j] != 1 || wl[3][j] != 0 || dw[2][j] != 0 || dw[3][j] != 0) stereo = true;
    }
    int j = 0;
    if (stereo) {
      for (; j + 4 <= m; j += 4) {
        double r0 = zr[j], i0 = zi[j], r1 = zr[j + 1], i1 = zi[j + 1], r2 = zr[j + 2], i2 = zi[j + 2], r3 = zr[j + 3], i3 = zi[j + 3];
        const double a0 = cr[j], b0 = ci[j], a1 = cr[j + 1], b1 = ci[j + 1], a2 = cr[j + 2], b2 = ci[j + 2], a3 = cr[j + 3], b3 = ci[j + 3];
        double c0 = wl[2][j], s0 = wl[3][j], c1 = wl[2][j + 1], s1 = wl[3][j + 1], c2 = wl[2][j + 2], s2 = wl[3][j + 2], c3 = wl[2][j + 3], s3 = wl[3][j + 3];
        bool rest = leftOne;
        for (int q = 0; q < 4 && rest; q++) rest = dw[2][j + q] == 0 && dw[3][j + q] == 0;
        if (rest) { // the left at weight 1 and the right's at rest (as they most often are)
          for (int i = 0; i < n; i++) {
            double t;
            t = r0 * a0 - i0 * b0; i0 = r0 * b0 + i0 * a0; r0 = t;
            t = r1 * a1 - i1 * b1; i1 = r1 * b1 + i1 * a1; r1 = t;
            t = r2 * a2 - i2 * b2; i2 = r2 * b2 + i2 * a2; r2 = t;
            t = r3 * a3 - i3 * b3; i3 = r3 * b3 + i3 * a3; r3 = t;
            double l = outL[i], r = outR[i];
            l += i0; r += i0 * c0 + r0 * s0;
            l += i1; r += i1 * c1 + r1 * s1;
            l += i2; r += i2 * c2 + r2 * s2;
            l += i3; r += i3 * c3 + r3 * s3;
            outL[i] = l; outR[i] = r;
          }
          zr[j] = r0; zi[j] = i0; zr[j + 1] = r1; zi[j + 1] = i1; zr[j + 2] = r2; zi[j + 2] = i2; zr[j + 3] = r3; zi[j + 3] = i3;
          continue;
        }
        double p0 = wl[0][j], q0 = wl[1][j], p1 = wl[0][j + 1], q1 = wl[1][j + 1], p2 = wl[0][j + 2], q2 = wl[1][j + 2], p3 = wl[0][j + 3], q3 = wl[1][j + 3];
        const double dp0 = dw[0][j], dq0 = dw[1][j], dp1 = dw[0][j + 1], dq1 = dw[1][j + 1], dp2 = dw[0][j + 2], dq2 = dw[1][j + 2], dp3 = dw[0][j + 3], dq3 = dw[1][j + 3];
        const double dc0 = dw[2][j], ds0 = dw[3][j], dc1 = dw[2][j + 1], ds1 = dw[3][j + 1], dc2 = dw[2][j + 2], ds2 = dw[3][j + 2], dc3 = dw[2][j + 3], ds3 = dw[3][j + 3];
        for (int i = 0; i < n; i++) {
          double t;
          t = r0 * a0 - i0 * b0; i0 = r0 * b0 + i0 * a0; r0 = t;
          t = r1 * a1 - i1 * b1; i1 = r1 * b1 + i1 * a1; r1 = t;
          t = r2 * a2 - i2 * b2; i2 = r2 * b2 + i2 * a2; r2 = t;
          t = r3 * a3 - i3 * b3; i3 = r3 * b3 + i3 * a3; r3 = t;
          double l = outL[i], r = outR[i];
          l += i0 * p0 + r0 * q0; r += i0 * c0 + r0 * s0;
          l += i1 * p1 + r1 * q1; r += i1 * c1 + r1 * s1;
          l += i2 * p2 + r2 * q2; r += i2 * c2 + r2 * s2;
          l += i3 * p3 + r3 * q3; r += i3 * c3 + r3 * s3;
          outL[i] = l; outR[i] = r;
          p0 += dp0; q0 += dq0; c0 += dc0; s0 += ds0;
          p1 += dp1; q1 += dq1; c1 += dc1; s1 += ds1;
          p2 += dp2; q2 += dq2; c2 += dc2; s2 += ds2;
          p3 += dp3; q3 += dq3; c3 += dc3; s3 += ds3;
        }
        zr[j] = r0; zi[j] = i0; zr[j + 1] = r1; zi[j + 1] = i1; zr[j + 2] = r2; zi[j + 2] = i2; zr[j + 3] = r3; zi[j + 3] = i3;
      }
      for (; j < m; j++) {
        double r0 = zr[j], i0 = zi[j], p0 = wl[0][j], q0 = wl[1][j], c0 = wl[2][j], s0 = wl[3][j];
        const double a0 = cr[j], b0 = ci[j], dp0 = dw[0][j], dq0 = dw[1][j], dc0 = dw[2][j], ds0 = dw[3][j];
        for (int i = 0; i < n; i++) {
          const double t = r0 * a0 - i0 * b0; i0 = r0 * b0 + i0 * a0; r0 = t;
          outL[i] += i0 * p0 + r0 * q0; outR[i] += i0 * c0 + r0 * s0;
          p0 += dp0; q0 += dq0; c0 += dc0; s0 += ds0;
        }
        zr[j] = r0; zi[j] = i0;
      }
    } else {
      for (; j + 4 <= m; j += 4) {
        double r0 = zr[j], i0 = zi[j], r1 = zr[j + 1], i1 = zi[j + 1], r2 = zr[j + 2], i2 = zi[j + 2], r3 = zr[j + 3], i3 = zi[j + 3];
        const double a0 = cr[j], b0 = ci[j], a1 = cr[j + 1], b1 = ci[j + 1], a2 = cr[j + 2], b2 = ci[j + 2], a3 = cr[j + 3], b3 = ci[j + 3];
        for (int i = 0; i < n; i++) {
          double t;
          t = r0 * a0 - i0 * b0; i0 = r0 * b0 + i0 * a0; r0 = t;
          t = r1 * a1 - i1 * b1; i1 = r1 * b1 + i1 * a1; r1 = t;
          t = r2 * a2 - i2 * b2; i2 = r2 * b2 + i2 * a2; r2 = t;
          t = r3 * a3 - i3 * b3; i3 = r3 * b3 + i3 * a3; r3 = t;
          double l = outL[i];
          l += i0; l += i1; l += i2; l += i3;
          outL[i] = l;
        }
        zr[j] = r0; zi[j] = i0; zr[j + 1] = r1; zi[j + 1] = i1; zr[j + 2] = r2; zi[j + 2] = i2; zr[j + 3] = r3; zi[j + 3] = i3;
      }
      for (; j < m; j++) {
        double r0 = zr[j], i0 = zi[j];
        const double a0 = cr[j], b0 = ci[j];
        for (int i = 0; i < n; i++) {
          const double t = r0 * a0 - i0 * b0; i0 = r0 * b0 + i0 * a0; r0 = t;
          outL[i] += i0;
        }
        zr[j] = r0; zi[j] = i0;
      }
    }
    // a ring the model failed on (a line not finite: none should be) is let go unheard, and the others play on
    double sum = 0;
    for (int i = 0; i < n; i++) sum += outL[i] + outR[i];
    if (!std::isfinite(sum)) { v.clear(); continue; }
    // land exactly on the goal (the turns' rounding never accumulates)
    for (int q = 0; q < m; q++) {
      const int s = v.order[q];
      const double mag = std::sqrt(zr[q] * zr[q] + zi[q] * zi[q]), fix = mag > 0 ? gl[q] / mag : 0;
      v.zr[s] = zr[q] * fix; v.zi[s] = zi[q] * fix; v.amp[s] = gl[q];
    }
    for (int i = 0; i < n; i++) { // a Float32Array's +=
      L[i] = (float)(L[i] + OUT * outL[i]);
      R[i] = (float)(R[i] + OUT * (stereo ? outR[i] : outL[i]));
    }
  }
}

} // namespace forte::cft
