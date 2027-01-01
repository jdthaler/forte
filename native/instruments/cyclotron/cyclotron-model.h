// cyclotron-model.h — one bunch in an isochronous cyclotron, with its own charge.
//
// Every particle goes round the machine once a turn on a small circle of its own (the betatron
// motion) about a guiding centre, and only the guiding centre moves slowly: outward as the bunch is
// accelerated, and, pushed by the charge of the others, sideways to the push (the E × B drift). This
// follows the guiding centres (Cerfon 2016: the two-dimensional Euler equation of an ideal fluid,
// the charge its vorticity), in the frame that turns with the beam: x outward, y forward, in mm
// from the reference orbit, and time in seconds.
//
// The field is that of a bunch Gaussian in height (rms sz), averaged over it, in free space:
//   G(r) = exp(u) K0(u) / (2 √π sz),  u = r² / (8 sz²)       (1/r from afar)
// found on a grid by FFT (Hockney & Eastwood's doubled grid); the drift is Λ ẑ-rotated ∇G, Λ in mm³/s.
#pragma once

#include <array>
#include <cmath>
#include <complex>
#include <cstdint>
#include <vector>

namespace forte::cyclotron {

constexpr double TAU = 6.283185307179586;
constexpr int PARTICLES = 2048;      // a bunch's, at High

// exp(u)·K0(u), the modified Bessel function scaled (Abramowitz & Stegun 9.8.1, 9.8.5, 9.8.6)
double k0e(double u);

// A complex FFT, for the grid's rows and columns and the harmonics: radix 2 and 4, in place.
class Fft {
 public:
  explicit Fft(int n);
  int size() const { return n; }
  void run(std::complex<double> *x, bool inverse) const; // unscaled both ways
 private:
  int n;
  std::vector<int> rev;
  std::vector<std::complex<double>> tw;
};

// The self-field: particles in, the drift of each (for Λ = 1) out.
class Field {
 public:
  explicit Field(int cells);
  // Drift of the n particles (x, y from the centre cx, cy) for a bunch of height sz, each of charge q
  // (w: 0 for one that is gone). Steps in size so that the kernels it has made serve again.
  void drift(const double *x, const double *y, const uint8_t *alive, int n, double cx, double cy, double sz, double q, double *vx, double *vy);
  // the last drift's box: half-widths, mm
  double boxX() const { return bx; }
  double boxY() const { return by; }
 private:
  struct Kernel { double bx = 0, by = 0, sz = 0; uint64_t used = 0; std::vector<double> g; };
  const Kernel &kernel(double bx, double by, double sz);
  int G, N;                          // cells, and twice as many
  Fft fft;
  std::vector<std::complex<double>> a; // (G + 1) columns … the padded transform, x across
  std::vector<std::complex<double>> line;
  std::vector<double> rho, ex, ey;
  std::array<Kernel, 24> made;
  uint64_t clock = 0;
  double bx = 0, by = 0;
};

// Two grids: the finer for a bunch whose charge the coarser one's cells would blur more than its height
// does already (a long, thin or flat one), unless told to do with the coarser.
struct Fields {
  Field fine{64}, coarse{32};
  bool cheap = false;
};

// A bunch of particles on its orbit.
struct Shape { double R0, sx, sy, sz, edge; }; // mm: the orbit, the rms width across it, length along it and height; 0 a Gaussian … 1 an evenly filled oval

class Bunch {
 public:
  // the particles come from one even sequence, so a bunch is always the same
  void inject(const Shape &s, int particles);
  // One step of dt with the field of the particles as they are (lambda: mm³/s for all those injected),
  // the reference orbit's R² growing by dR2, on the RF's harmonic h, phase (rad) off its crest.
  void step(Fields &f, double lambda, double dt, double dR2, int h, double phase);
  void lose(int i) { if (alive[i]) { alive[i] = 0; left--; } }
  double out(int i) const { const double X = R + x[i]; return std::sqrt(X * X + y[i] * y[i]) - R; } // how far out it goes round, over the reference orbit
  void jaws(double half) { for (int i = 0; i < n; i++) if (alive[i] && std::fabs(out(i) - mid) > half) lose(i); } // scrape what is farther than that from the middle of the beam
  void septum(double at) { for (int i = 0; i < n; i++) if (alive[i] && out(i) > at) lose(i); }                    // peel off what goes round outside it
  void measure();                    // the middle and the spreads
  int n = 0, left = 0;               // particles injected, and those still there
  double R = 0, sz = 7;              // the reference orbit and the height, mm
  double spin = 0;                   // how fast the core turned in the last step, rad/s
  double cx = 0, cy = 0;             // the core's middle
  double spreadX = 0, spreadY = 0;   // mean |x|, |y| from the middle × √(π/2): rms, for a Gaussian
  double mid = 0, broad = 0;         // how far out its particles go round, over the reference orbit: the mean, and the rms about it
  double oval = 1;                   // how far the core is from round: 0, as broad every way … 1, a line
  std::array<double, PARTICLES> x{}, y{};
  std::array<uint8_t, PARTICLES> alive{};
 private:
  std::array<double, PARTICLES> vx{}, vy{}; // drifts now
  struct Past { double qr, qi, ex, ey; };     // a particle's turning about the middle, and the rest of its drift
  std::array<Past, PARTICLES> one{}, two{};   // a step ago, and two
  double inmost = 0;                 // mm: no orbit is smaller
  double ux = 0, uy = 0, wx = 0, wy = 0, dt0 = 0, dt1 = 0; // the middle's drift then, and those steps
};

// --- the machine a key plays, from the parameters (cyclotron-params.h) ---

constexpr double C4 = 261.6255653005986;
constexpr double ORBIT = 100;            // mm: the C4 machine's first orbit; a key's is ORBIT·(C4/f)^(1/3)
constexpr double LIMIT = 0.4;            // the share of the limiting charge a bunch never quite reaches
constexpr double PICKUP_SIGMA = 20e-6;   // s: the cup's and its cable's response, a Gaussian of this rms width
constexpr double FASTEST = 120;          // rad/s: no bunch is given more charge than turns it so fast
constexpr double STRIKE = 1.5;           // the charge goes as the strike's velocity to this
constexpr int MAX_HARMONICS = 200, MAX_TABLE = 1024;

double firstOrbit(double f);             // mm
// The share of the limiting charge (Baartman 2013: where the charge's push would overcome the focusing)
// a bunch injected at velocity v holds, in the key at f.
double chargeShare(double f, double v, const double *P);
double turnRate(double f, double share); // rad/s: how fast a round bunch of uniform density turns, ω·½(1 − √(1 − share))

class Beam {
 public:
  void inject(double f, const double *P, int particles);
  double stepTime(double v, const double *P, double eps) const; // s: what the next step should be
  void step(Fields &f, double v, const double *P, double dt);
  void release(double seconds) { if (!(peelT > 0)) { peelT = seconds; peeled = 0; peelTop = b.mid + 2.5 * b.broad; peelEnd = b.mid - 2.5 * b.broad; } }
  bool gone() const { return b.left == 0 || (peelT > 0 && peeled >= peelT); }
  double strength(double v, const double *P) const; // mm³/s: what the field's drift is multiplied by, for the whole bunch
  // What the two cups hear in a turn: table[2i], table[2i + 1], the inner and the outer, i < size, as a
  // wave of harmonics of f up to top (Hz). size: a power of two, work: as many complex numbers.
  static int tableSize(double f, double top);
  void listen(const double *P, double probe, double f, double top, const Fft &fft, std::complex<double> *work, float *table) const;
  Bunch b;
  double f0 = C4;                        // the key's revolution frequency as it was injected
  double charge = 1, time = 0;           // what is left of it, of those circling; s since injection
  double peelT = 0;                      // s: the extraction's length, once it has begun
 private:
  double volume = 1, peeled = 0, peelTop = 0, peelEnd = 0;
};

} // namespace forte::cyclotron
