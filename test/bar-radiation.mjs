// bar-radiation.mjs — what a bar radiates by itself, worked out apart from the engines, for the tests of
// the two that share it (native/core/include/forte/bar-radiation.h): the Vibraphone and the Celesta. Two
// limits: a bar narrow against the wave, and one wide against it.

// The dipole strength per unit length and velocity of a b × h rectangle moving along h in two-dimensional potential
// flow, exactly: the map z′ = C√(1 − 2cos 2α ζ⁻² + ζ⁻⁴) takes the unit circle to the rectangle, with sides
// h/2 = 2C∫₀^α √(sin²α − sin²φ) dφ and b/2 = 2C∫_α^(π/2) √(sin²φ − sin²α) dφ, and the flow far off is that of a
// dipole 4πC² cos²α (a strip, α = 0: πb²/4; a square: its known added mass, 1.51 π(b/2)², and its own area b²).
export function rectDipole(b, h) {
  const int = (f, x0, x1, n = 2000) => { let s = 0; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; s += f(x0 + (x1 - x0) * u * u * (3 - 2 * u)) * (x1 - x0) * 6 * u * (1 - u) / n; } return s; };
  const sides = (al) => { const s2 = Math.sin(al) ** 2, r = (x) => Math.sqrt(Math.max(0, x)); return [2 * int((p) => r(Math.sin(p) ** 2 - s2), al, Math.PI / 2), 2 * int((p) => r(s2 - Math.sin(p) ** 2), 0, al)]; };
  let lo = 0, hi = Math.PI / 2;
  for (let i = 0; i < 50; i++) { const al = (lo + hi) / 2, [B, H] = sides(al); if (H / B < h / b) lo = al; else hi = al; }
  const al = (lo + hi) / 2, C = b / 2 / sides(al)[0];
  return 4 * Math.PI * C * C * Math.cos(al) ** 2;
}

// σ (s⁻¹) of a mode of unit modal mass, w at points evenly spaced along a plain bar L long, b wide and h
// thick, radiating at f into air (c, rho) as a line of dipoles: ρ₀ck⁴/32π ∫(1 − μ²)|∫ D w e^(ikxμ) dx|² dμ.
export function lineOfDipoles({ b, h, L, w, f, c, rho }) {
  const q = (2 * Math.PI * f) / c, D = rectDipole(b, h), nx = w.length, dx = L / (nx - 1);
  let J = 0;
  for (let j = 0; j < 200; j++) {
    const mu = -1 + (2 * (j + 0.5)) / 200; let re = 0, im = 0;
    for (let i = 0; i < nx; i++) { const v = D * w[i] * dx * (i && i < nx - 1 ? 1 : 0.5), ph = q * (i * dx - L / 2) * mu; re += v * Math.cos(ph); im += v * Math.sin(ph); }
    J += ((1 - mu * mu) * (re * re + im * im)) / 100;
  }
  return (rho * c * q ** 4 * J) / (32 * Math.PI);
}

// σ of a bar so wide that each face sends a plane wave: (ρ₀c/ρh)·k/√(k² − β²), β its bending wave's own
// number, a wave in the air leaving at sin θ = β/k; density: the bar's.
export function twoFaces({ density, h, beta, f, c, rho }) {
  const q = (2 * Math.PI * f) / c;
  return (((rho * c) / (density * h)) * q) / Math.sqrt(q * q - beta * beta);
}
