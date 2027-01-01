// cyclotron-model.cpp — the bunch's guiding centres and their own field.

#include "cyclotron-model.h"

#include <algorithm>
#include <cmath>
#include <numbers>

#include "forte/fdlibm.h"
#include "cyclotron-params.h"

namespace forte::cyclotron {

double k0e(double u) {
  if (u <= 2) {
    const double t = u * u / 14.0625, i0 = 1 + t * (3.5156229 + t * (3.0899424 + t * (1.2067492 + t * (0.2659732 + t * (0.0360768 + t * 0.0045813)))));
    const double s = u * u / 4, k = -fdlibm::log(u / 2) * i0 - 0.57721566 + s * (0.42278420 + s * (0.23069756 + s * (0.03488590 + s * (0.00262698 + s * (0.00010750 + s * 0.00000740)))));
    return k * fdlibm::exp(u);
  }
  const double s = 2 / u;
  return (1.25331414 + s * (-0.07832358 + s * (0.02189568 + s * (-0.01062446 + s * (0.00587872 + s * (-0.00251540 + s * 0.00053208)))))) / std::sqrt(u);
}

Fft::Fft(int n) : n(n), rev(n), tw(n) {
  int bits = 0;
  while ((1 << bits) < n) bits++;
  for (int i = 0; i < n; i++) { int r = 0; for (int b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  for (int k = 0; k < n; k++) tw[k] = {fdlibm::cos(TAU * k / n), -fdlibm::sin(TAU * k / n)};
}

void Fft::run(std::complex<double> *z, bool inverse) const {
  double *a = reinterpret_cast<double *>(z);
  for (int i = 0; i < n; i++) if (i < rev[i]) { std::swap(a[2 * i], a[2 * rev[i]]); std::swap(a[2 * i + 1], a[2 * rev[i] + 1]); }
  const double sg = inverse ? -1 : 1;
  int len = 1;
  // one radix-2 pass where the length is an odd power of two, then radix-4 (two passes at once)
  int bits = 0; while ((1 << bits) < n) bits++;
  if (bits & 1) {
    for (int i = 0; i < n; i += 2) {
      const double br = a[2 * i + 2], bi = a[2 * i + 3];
      a[2 * i + 2] = a[2 * i] - br; a[2 * i + 3] = a[2 * i + 1] - bi; a[2 * i] += br; a[2 * i + 1] += bi;
    }
    len = 2;
  }
  for (; len < n; len *= 4) {
    const int st = n / (4 * len);
    for (int k = 0; k < len; k++) {
      const double w1r = tw[2 * k * st].real(), w1i = sg * tw[2 * k * st].imag(); // the inner pair's
      const double w2r = tw[k * st].real(), w2i = sg * tw[k * st].imag();         // the outer's
      for (int i = k; i < n; i += 4 * len) {
        double *p0 = a + 2 * i, *p1 = p0 + 2 * len, *p2 = p1 + 2 * len, *p3 = p2 + 2 * len;
        const double b1r = p1[0] * w1r - p1[1] * w1i, b1i = p1[0] * w1i + p1[1] * w1r;
        const double b3r = p3[0] * w1r - p3[1] * w1i, b3i = p3[0] * w1i + p3[1] * w1r;
        const double c0r = p0[0] + b1r, c0i = p0[1] + b1i, c1r = p0[0] - b1r, c1i = p0[1] - b1i;
        const double s2r = p2[0] + b3r, s2i = p2[1] + b3i, s3r = p2[0] - b3r, s3i = p2[1] - b3i;
        const double d2r = s2r * w2r - s2i * w2i, d2i = s2r * w2i + s2i * w2r;
        const double tr = s3r * w2r - s3i * w2i, ti = s3r * w2i + s3i * w2r; // × −i (forward) or i
        const double d3r = sg * ti, d3i = -sg * tr;
        p0[0] = c0r + d2r; p0[1] = c0i + d2i; p2[0] = c0r - d2r; p2[1] = c0i - d2i;
        p1[0] = c1r + d3r; p1[1] = c1i + d3i; p3[0] = c1r - d3r; p3[1] = c1i - d3i;
      }
    }
  }
}

Field::Field(int cells) : G(cells), N(2 * cells), fft(2 * cells), a((cells + 1) * 2 * cells), line(2 * cells), rho(cells * cells), ex(cells * cells), ey(cells * cells) {
  for (Kernel &k : made) k.g.resize((G + 1) * (G + 1));
}

// The kernel's transform on the doubled grid: real and even, so a quarter of it says it all.
const Field::Kernel &Field::kernel(double wx, double wy, double sz) {
  clock++;
  Kernel *k = &made[0];
  for (Kernel &m : made) {
    if (m.bx == wx && m.by == wy && m.sz == sz) { m.used = clock; return m; }
    if (m.used < k->used) k = &m;
  }
  k->bx = wx; k->by = wy; k->sz = sz; k->used = clock;
  const double hx = 2 * wx / (G - 1), hy = 2 * wy / (G - 1), c = 1 / (8 * sz * sz), s0 = 1 / (2 * std::sqrt(std::numbers::pi) * sz);
  std::vector<double> &g = k->g;
  for (int i = 0; i <= G; i++) for (int j = 0; j <= G; j++) {
    double v = 0;
    if (i < 2 && j < 2) { // near the middle, where it peaks, a cell's average
      for (int p = 0; p < 4; p++) for (int q = 0; q < 4; q++) {
        const double x = (i + (p + 0.5) / 4 - 0.5) * hx, y = (j + (q + 0.5) / 4 - 0.5) * hy;
        v += k0e((x * x + y * y) * c) / 16;
      }
    } else v = k0e((i * hx * i * hx + j * hy * j * hy) * c);
    g[i * (G + 1) + j] = v * s0;
  }
  // a cosine transform each way, by the FFT of the even extension
  for (int i = 0; i <= G; i++) {
    for (int j = 0; j < N; j++) line[j] = g[i * (G + 1) + std::min(j, N - j)];
    fft.run(line.data(), false);
    for (int j = 0; j <= G; j++) g[i * (G + 1) + j] = line[j].real();
  }
  for (int j = 0; j <= G; j++) {
    for (int i = 0; i < N; i++) line[i] = g[std::min(i, N - i) * (G + 1) + j];
    fft.run(line.data(), false);
    for (int i = 0; i <= G; i++) g[i * (G + 1) + j] = line[i].real() / ((double)N * N);
  }
  return *k;
}

void Field::drift(const double *x, const double *y, const uint8_t *alive, int n, double cx, double cy, double sz, double q, double *vx, double *vy) {
  // the box: three times the bunch's spread, in steps of a fifth
  double ax = 0, ay = 0; int m = 0;
  for (int i = 0; i < n; i++) if (alive[i]) { ax += std::fabs(x[i] - cx); ay += std::fabs(y[i] - cy); m++; }
  if (!m) return;
  const double f = 1.2533 * 3.2 / m, lo = 0.3 * sz;
  const auto stepUp = [](double v) { return fdlibm::pow(1.2, std::ceil(fdlibm::log(v) / fdlibm::log(1.2))); };
  bx = stepUp(std::max(ax * f, lo)); by = stepUp(std::max(ay * f, lo));
  const Kernel &k = kernel(bx, by, sz);
  const double hx = 2 * bx / (G - 1), hy = 2 * by / (G - 1), ix0 = bx - cx, iy0 = by - cy;
  std::fill(rho.begin(), rho.end(), 0.0);
  for (int i = 0; i < n; i++) {
    if (!alive[i]) continue;
    const double u = (x[i] + ix0) / hx, v = (y[i] + iy0) / hy;
    if (!(u >= 0 && u < G - 1 && v >= 0 && v < G - 1)) continue;
    const int a = (int)u, b = (int)v; const double p = u - a, r = v - b;
    double *c = &rho[a * G + b];
    c[0] += (1 - p) * (1 - r); c[1] += (1 - p) * r; c[G] += p * (1 - r); c[G + 1] += p * r;
  }
  // two real rows at a time along y, into columns of ky = 0 … G
  for (int i = 0; i < G; i += 2) {
    for (int j = 0; j < G; j++) line[j] = {rho[i * G + j], rho[(i + 1) * G + j]};
    std::fill(line.begin() + G, line.end(), 0.0);
    fft.run(line.data(), false);
    for (int j = 0; j <= G; j++) {
      const std::complex<double> A = line[j], B = std::conj(line[(N - j) % N]);
      a[j * N + i] = 0.5 * (A + B);
      const std::complex<double> D = 0.5 * (A - B);
      a[j * N + i + 1] = {D.imag(), -D.real()};
    }
  }
  for (int j = 0; j <= G; j++) {
    std::complex<double> *c = &a[j * N];
    std::fill(c + G, c + N, 0.0);
    fft.run(c, false);
    for (int i = 0; i < N; i++) c[i] *= k.g[std::min(i, N - i) * (G + 1) + j];
    fft.run(c, true);
  }
  double *phi = rho.data();
  for (int i = 0; i < G; i += 2) {
    for (int j = 0; j <= G; j++) {
      const std::complex<double> A = a[j * N + i], B = a[j * N + i + 1];
      line[j] = {A.real() - B.imag(), A.imag() + B.real()};
      if (j > 0 && j < G) line[N - j] = {A.real() + B.imag(), -A.imag() + B.real()};
    }
    fft.run(line.data(), true);
    for (int j = 0; j < G; j++) { phi[i * G + j] = line[j].real(); phi[(i + 1) * G + j] = line[j].imag(); }
  }
  const double dx = -q / (2 * hx), dy = -q / (2 * hy);
  for (int i = 0; i < G; i++) for (int j = 0; j < G; j++) {
    const int i0 = std::max(i - 1, 0), i1 = std::min(i + 1, G - 1), j0 = std::max(j - 1, 0), j1 = std::min(j + 1, G - 1);
    ex[i * G + j] = (phi[i1 * G + j] - phi[i0 * G + j]) * dx * (i1 - i0 == 2 ? 1 : 2);
    ey[i * G + j] = (phi[i * G + j1] - phi[i * G + j0]) * dy * (j1 - j0 == 2 ? 1 : 2);
  }
  // E × B: pushed outward (x), a particle falls back (−y); pushed forward, it goes outward
  const double Q = q * m;
  for (int i = 0; i < n; i++) {
    if (!alive[i]) { vx[i] = vy[i] = 0; continue; }
    const double u = (x[i] + ix0) / hx, v = (y[i] + iy0) / hy;
    double Ex, Ey;
    if (u >= 0 && u < G - 1 && v >= 0 && v < G - 1) {
      const int a = (int)u, b = (int)v, c = a * G + b; const double p = u - a, r = v - b;
      const double w0 = (1 - p) * (1 - r), w1 = (1 - p) * r, w2 = p * (1 - r), w3 = p * r;
      Ex = w0 * ex[c] + w1 * ex[c + 1] + w2 * ex[c + G] + w3 * ex[c + G + 1];
      Ey = w0 * ey[c] + w1 * ey[c + 1] + w2 * ey[c + G] + w3 * ey[c + G + 1];
    } else { // outside, the whole charge from afar
      const double rx = x[i] - cx, ry = y[i] - cy, r2 = rx * rx + ry * ry, g = Q / (r2 * std::sqrt(r2));
      Ex = g * rx; Ey = g * ry;
    }
    vx[i] = Ey; vy[i] = -Ex;
  }
}

// The same even sequence for every bunch (Halton's, bases 2 and 3), as points of a Gaussian and of an
// evenly filled disc of the same rms radius in each direction.
struct Points {
  std::array<double, PARTICLES> gx, gy, dx, dy;
  Points() {
    const auto halton = [](int i, int b) { double f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i /= b; } return r; };
    for (int i = 0; i < PARTICLES; i++) {
      const double u = halton(i + 1, 2), v = TAU * halton(i + 1, 3), r = std::sqrt(-2 * fdlibm::log(1 - u * (1 - fdlibm::exp(-3.5 * 3.5 / 2)))), d = 2 * std::sqrt(u);
      gx[i] = r * fdlibm::cos(v); gy[i] = r * fdlibm::sin(v); dx[i] = d * fdlibm::cos(v); dy[i] = d * fdlibm::sin(v);
    }
  }
};

constexpr double MIX = 0.45;

void Bunch::inject(const Shape &m, int particles) {
  static const Points pt;
  n = left = std::min(particles, PARTICLES);
  R = m.R0; inmost = 0.6 * m.R0; sz = m.sz; dt0 = dt1 = 0; spin = 0;
  for (int i = 0; i < n; i++) {
    const double a = m.sx * (pt.gx[i] + m.edge * (pt.dx[i] - pt.gx[i])), th = m.sy * (pt.gy[i] + m.edge * (pt.dy[i] - pt.gy[i])) / R;
    x[i] = (R + a) * fdlibm::cos(th) - R; y[i] = (R + a) * fdlibm::sin(th);
    alive[i] = 1;
  }
  cx = cy = spreadX = spreadY = 0;
  measure();
}

void Bunch::measure() {
  // the middle of what is within reach of where it was: the core, when there is one
  const double reach = spreadX > 0 ? 1.5 * (spreadX + spreadY) : 1e9, r2 = reach * reach;
  double sx = 0, sy = 0, xx = 0, yy = 0, xy = 0; int k = 0;
  for (int i = 0; i < n; i++) if (alive[i]) {
    const double dx = x[i] - cx, dy = y[i] - cy;
    if (dx * dx + dy * dy < r2) { sx += dx; sy += dy; xx += dx * dx; yy += dy * dy; xy += dx * dy; k++; }
  }
  if (k) {
    const double u = sx / k, v = sy / k, a = xx / k - u * u, b = yy / k - v * v, c = xy / k - u * v;
    cx += u; cy += v;
    oval = a + b > 0 ? std::sqrt((a - b) * (a - b) + 4 * c * c) / (a + b) : 0;
  }
  double ax = 0, ay = 0, o = 0, oo = 0;
  for (int i = 0; i < n; i++) if (alive[i]) { const double r = out(i); ax += std::fabs(x[i] - cx); ay += std::fabs(y[i] - cy); o += r; oo += r * r; }
  if (left) { spreadX = 1.2533 * ax / left; spreadY = 1.2533 * ay / left; mid = o / left; broad = std::sqrt(std::max(oo / left - mid * mid, 0.0)); }
}

void Bunch::step(Fields &f, double lambda, double dt, double dR2, int h, double phase) {
  if (lambda > 0 && left > 1) {
    const bool fine = !f.cheap && std::max(spreadX, spreadY) > 3.4 * sz;
    (fine ? f.fine : f.coarse).drift(x.data(), y.data(), alive.data(), n, cx, cy, sz, lambda / n, vx.data(), vy.data());
    // the middle's own drift and turning: what is near it, as a solid body
    const double near2 = 0.25 * (spreadX + spreadY) * (spreadX + spreadY);
    double sx = 0, sy = 0, px = 0, py = 0, pp = 0, rot = 0; int k = 0;
    for (int i = 0; i < n; i++) if (alive[i]) {
      const double dx = x[i] - cx, dy = y[i] - cy, r2 = dx * dx + dy * dy;
      if (r2 < near2) { sx += vx[i]; sy += vy[i]; px += dx; py += dy; pp += r2; rot += dx * vy[i] - dy * vx[i]; k++; }
    }
    if (k) { sx /= k; sy /= k; }
    const double w = pp > 0 ? (rot - (px * sy - py * sx)) / pp : 0;
    spin = std::fabs(w);
    // Adams–Bashforth (for steps of any length), on each particle's turning about the middle,
    // v/z, rather than on its drift v: a round bunch's particles turn on circles, and so it keeps its size
    // however long it turns. Close to the middle v/z says nothing, and there only the solid body's turning
    // is taken so; what is left of the drift is added as it is.
    double c1 = 1, c2 = 0, c3 = 0;
    if (dt1 > 0) {
      const double p = dt0, q = dt0 + dt1, h3 = dt * dt / 3, h2 = dt / 2;
      // (the third order damps what swings, by 3/8 of the fourth power of its angle a step, and the second
      // makes it grow by 1/4: mixed so, an oval core goes on turning for as long as it would)
      c3 = MIX * (h3 + p * h2) / (q * dt1); c2 = -MIX * (h3 + q * h2) / (p * dt1) - (1 - MIX) * h2 / p; c1 = 1 - c2 - c3;
    } else if (dt0 > 0) { c2 = -dt / dt0 / 2; c1 = 1 - c2; }
    const double mx = (c1 * sx + c2 * ux + c3 * wx) * dt, my = (c1 * sy + c2 * uy + c3 * wy) * dt, soft = 0.15 * near2 + 1e-12;
    c1 *= dt; c2 *= dt; c3 *= dt;
    for (int i = 0; i < n; i++) {
      if (!alive[i]) continue;
      const double dx = x[i] - cx, dy = y[i] - cy, ax = vx[i] - sx + w * dy, ay = vy[i] - sy - w * dx, d = 1 / (dx * dx + dy * dy + soft), e0 = soft * d;
      const Past now = {(ax * dx + ay * dy) * d, w + (ay * dx - ax * dy) * d, ax * e0, ay * e0}, &p = one[i], &q = two[i];
      const double ar = c1 * now.qr + c2 * p.qr + c3 * q.qr, br = c1 * now.qi + c2 * p.qi + c3 * q.qi;
      const double b2 = br * br, e = 1 + ar * (1 + ar * (0.5 + ar / 6));
      const double co = 1 - b2 / 2 * (1 - b2 / 12 * (1 - b2 / 30 * (1 - b2 / 56))), si = br * (1 - b2 / 6 * (1 - b2 / 20 * (1 - b2 / 42)));
      // (the rest comes in all through the step, so on average it turns with half of it: without that, whatever
      // goes round slower than the core would creep inward)
      const double rx = c1 * now.ex + c2 * p.ex + c3 * q.ex, ry = c1 * now.ey + c2 * p.ey + c3 * q.ey, ha = 1 + ar / 2, hb = br / 2;
      x[i] = cx + mx + e * (dx * co - dy * si) + rx * ha - ry * hb;
      y[i] = cy + my + e * (dx * si + dy * co) + ry * ha + rx * hb;
      two[i] = p; one[i] = now;
    }
    cx += mx; cy += my; wx = ux; wy = uy; ux = sx; uy = sy; dt1 = dt0; dt0 = dt;
  } else { spin = 0; dt0 = dt1 = 0; }
  // the climb: each particle's R² grows by its own voltage, at its own angle, which it keeps
  if (dR2 != 0) {
    const double g = dR2, R2 = std::sqrt(R * R + g), cp = fdlibm::cos(phase), sp = fdlibm::sin(phase);
    for (int i = 0; i < n; i++) {
      if (!alive[i]) continue;
      const double X = R + x[i], Y = y[i], r2 = X * X + Y * Y, r1 = 1 / std::sqrt(r2), c = X * r1, s = Y * r1;
      double hc = c, hs = s;
      for (int j = 1; j < h; j++) { const double t = hc * c - hs * s; hs = hs * c + hc * s; hc = t; }
      const double k = std::sqrt(std::max(1 + g * (hc * cp - hs * sp) / (cp * r2), 1e-4));
      x[i] = X * k - R2; y[i] = Y * k;
      if (r2 * k * k < inmost * inmost) lose(i); // slowed down so far that it runs into what stands in the middle
    }
    R = R2;
  }
  measure();
}

// --- the machine ---

constexpr double SPHERE = 11.180339887498949; // 5^(3/2): a uniform ball's radius cubed over its rms sizes' product
constexpr double STANDARD = SPHERE * 10 * (0.04 * TAU * ORBIT) * 12; // mm³: the bunch the current is given for

double firstOrbit(double f) { return ORBIT * fdlibm::pow(C4 / f, 1.0 / 3); }

static Shape shapeOf(double f, const double *P) {
  const double R0 = firstOrbit(f);
  return {R0, P[p::width], std::min(P[p::length] * TAU * ORBIT, 0.12 * TAU * R0), P[p::height], P[p::edge]};
}

double chargeShare(double f, double v, const double *P) {
  const Shape s = shapeOf(f, P);
  const double q = P[p::current] * fdlibm::pow(std::max(v, 0.0), STRIKE) * (STANDARD / (SPHERE * s.sx * s.sy * s.sz)) * (C4 / f);
  return q / (1 + q / LIMIT);
}

double turnRate(double f, double share) { return TAU * f * 0.5 * (1 - std::sqrt(1 - share)); }

void Beam::inject(double f, const double *P, int particles) {
  const Shape s = shapeOf(f, P);
  f0 = f; charge = 1; time = 0; peelT = peeled = 0;
  volume = SPHERE * s.sx * s.sy * s.sz;
  b.inject(s, particles);
}

double Beam::strength(double v, const double *P) const { return volume * std::min(turnRate(f0, chargeShare(f0, v, P)), FASTEST) * charge; }

// A share eps of a radian of the core's turning a step, between 3.5 and 16 ms; fine enough for a fast
// climb and a fast extraction.
double Beam::stepTime(double v, const double *P, double eps) const {
  const double w = std::max(b.spin, 0.5 * strength(v, P) / volume);
  double dt = std::min(0.016, eps / std::max(w, 1e-3));
  const double R1 = b.n ? firstOrbit(f0) * P[p::grow] : 0;
  if (R1 > b.R * 1.0001) dt = std::min(dt, P[p::climb] / 12);
  if (peelT > 0) dt = std::min(dt, peelT / 8);
  return std::max(dt, 0.0035);
}

void Beam::step(Fields &field, double v, const double *P, double dt) {
  constexpr int H[] = {1, 2, 4, 6};
  const double R0 = firstOrbit(f0), to = R0 * P[p::grow], d = to * to - b.R * b.R;
  const double most = std::max(P[p::grow] * P[p::grow] - 1, 0.5) * R0 * R0 * dt / P[p::climb];
  const double dR2 = std::fabs(d) < 1e-6 * R0 * R0 ? 0 : std::clamp(d, -most, most);
  b.step(field, strength(v, P), dt, dR2, H[(int)P[p::harmonic]], P[p::phase] * (TAU / 360));
  if (dR2 > 0 && P[p::jaw] < 119.5) b.jaws(0.5 * P[p::jaw]);
  time += dt;
  charge *= fdlibm::exp(-dt / P[p::lifetime]);
  if (peelT > 0) {
    peeled += dt;
    if (peeled >= peelT) b.septum(-1e9);
    else b.septum(peelTop + (peelEnd - peelTop) * peeled / peelT);
    if (b.left) b.measure();
  }
}

int Beam::tableSize(double f, double top) {
  const double m = std::min(top / f, (double)MAX_HARMONICS);
  int n = 256;
  while (n < MAX_TABLE && n < 6 * m) n *= 2;
  return n;
}

// y/x's arctangent for |y| ≤ |x|, to 1e-7 (the minimax polynomial of Hastings, 1955), then the octants
static inline double angle(double y, double x) {
  const double ax = std::fabs(x), ay = std::fabs(y), lo = std::min(ax, ay), hi = std::max(ax, ay), t = hi > 0 ? lo / hi : 0, s = t * t;
  double a = t * (0.9999993329 + s * (-0.3332985605 + s * (0.1994653599 + s * (-0.1390853351 + s * (0.0964200441 + s * (-0.0559098861 + s * (0.0218612288 + s * -0.0040540580)))))));
  if (ay > ax) a = TAU / 4 - a;
  if (x < 0) a = TAU / 2 - a;
  return y < 0 ? -a : a;
}

void Beam::listen(const double *P, double probe, double f, double top, const Fft &fft, std::complex<double> *w, float *out) const {
  const int N = fft.size(), M = std::min({(int)(top / f), MAX_HARMONICS, N / 4});
  for (int i = 0; i < N; i++) w[i] = 0;
  // each cup catches the beam over a smooth width, (1 − u²)² out to where it is half a width wide at half its height
  const double half = P[p::slit] * 0.9239, xl = b.mid + probe - 0.5 * P[p::spacing], xr = b.mid + probe + 0.5 * P[p::spacing], k = 1 / half;
  double sl = 0, sr = 0;
  for (int i = 0; i < b.n; i++) {
    if (!b.alive[i]) continue;
    const double X = b.R + b.x[i], Y = b.y[i], r = b.out(i);
    const double ul = (r - xl) * k, ur = (r - xr) * k, a = 1 - ul * ul, c = 1 - ur * ur;
    const double gl = a > 0 ? a * a : 0, gr = c > 0 ? c * c : 0;
    if (!(gl > 0 || gr > 0)) continue;
    // ahead in the orbit, it comes sooner
    double at = -angle(Y, X) * (N / TAU); if (at < 0) at += N;
    const int j = (int)at; const double t = at - j; const int j0 = j & (N - 1), j1 = (j + 1) & (N - 1);
    w[j0] += std::complex<double>{gl * (1 - t), gr * (1 - t)};
    w[j1] += std::complex<double>{gl * t, gr * t};
    sl += gl; sr += gr;
  }
  // a cup far from the core is turned up, though not all the way
  const double n = b.n, gainL = 1 / (sl + 0.12 * n), gainR = 1 / (sr + 0.12 * n);
  fft.run(w, false);
  // each harmonic as the cup passes it: the particles' own circles blur it, the cup's response rolls it
  // off, the amplifier's capacitor weakens the lowest, and the grid's own rounding is undone
  const double own = P[p::swirl] / b.R, late = TAU * f * PICKUP_SIGMA;
  const double blur = 0.5 * (own * own + late * late), rc = f / P[p::cutoff], px = TAU / 2 / N;
  w[0] = 0;
  for (int m = 1; m <= N / 2; m++) {
    if (m > M) { w[m] = 0; w[N - m] = 0; continue; }
    const double r = m * rc, d = 1 / (r * r + 1), s = m * px * m * px, g = fdlibm::exp(-blur * m * m) * (1 + s * (1.0 / 3 + s * (1.0 / 15 + s * 2 / 189)));
    const double hr = g * r * r * d, hi = g * r * d;
    const double ar = w[m].real(), ai = w[m].imag(), br = w[N - m].real(), bi = w[N - m].imag();
    w[m] = {ar * hr - ai * hi, ar * hi + ai * hr};
    w[N - m] = {br * hr + bi * hi, bi * hr - br * hi};
  }
  fft.run(w, true);
  for (int i = 0; i < N; i++) { out[2 * i] = (float)(w[i].real() * gainL); out[2 * i + 1] = (float)(w[i].imag() * gainR); }
}

} // namespace forte::cyclotron
