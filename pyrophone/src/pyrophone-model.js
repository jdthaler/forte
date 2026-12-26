// pyrophone-model.js — the singing tube's constants, the keys' heater gain, and the one-mode
// Rayleigh formula the tests check the C++ against. The model itself (the tube, its linear
// stability, the limit cycles by harmonic balance, the tuning) is the C++'s
// (native/instruments/pyrophone/pyrophone-model.cpp), which the page and the tests call through
// pyrophone-wasm.js. No DOM, no audio.
//
// Each key is a glass tube, open at both ends, with a flame at x_f (a fraction
// of the length, measured from the bottom). The model is the Galerkin model of
// a Rijke tube (Heckl 1990; Balasubramanian & Sujith 2008; Juniper 2011),
// nondimensionalised with the tube length L and the sound speed c, so that
// time is in units of L/c and every tube obeys the same equations:
//
//   ∂u/∂t + ∂p/∂x = 0
//   ∂p/∂t + ∂u/∂x + ζ p = q̇ δ(x − x_f)
//   q̇ = β [ √|1/3 + u_f(t − τ)| − √(1/3) ]          modified King's law (Heckl 1990)
//
// u is the acoustic velocity in units of the mean (draught) velocity, so the
// heat transfer reverses where u_f = −1/3. β is the heater gain in the
// normalisation of Magri & Juniper (2013); the linear gain is (√3/2)β. With
// open–open modes
//   u = Σ η_j cos(jπx),   p = −Σ (η̇_j / jπ) sin(jπx)
// projecting onto sin(jπx) gives one oscillator per mode,
//   η̈_j + ζ_j η̇_j + (jπ)² η_j = −2 jπ sin(jπ x_f) q̇,
// coupled only through the flame: u_f = Σ cos(jπ x_f) η_j. With two gases the
// modes are those of the two parts joined at the flame (tubeC in the C++): each
// has its own frequency ω_j, no longer a whole multiple of the lowest, its own
// flow c_j at the flame and its own drive g_j.
//
// Damping (Matveev 2003, in the form of Juniper 2011): ζ_j = c₁ j² + c₂ √j (j here ω_j/π),
// radiation from the open ends (∝ ω²) plus the viscous–thermal boundary layer
// on the wall (∝ √ω). Here c₁ and c₂ come from the tube's bore (pyrophone-model.cpp, damping).

export const N_MODES = 10;
export const B_MAX = 2.2;                                // top of the heater-gain range the model covers
export const T_HOT = 425;                                // K, the gas above the flame of a singing tube
export const T_COLD = 293;                               // K, the air drawn in below it
export const GAIN = Math.sqrt(3) / 2; // d heat / du at u = 0

// The flow and the pressure of mode j (0-based) of the tube sys at the height x (0 the bottom, 1 the top).
export const flowShape = (sys, j, x) => (x < sys.xf ? Math.cos(sys.k[j] * x) : sys.top[j] * Math.cos(sys.kh[j] * (1 - x)));
export const pressureShape = (sys, j, x) => (x < sys.xf ? Math.sin(sys.k[j] * x) : ((-sys.top[j] * sys.kh[j]) / sys.k[j]) * Math.sin(sys.kh[j] * (1 - x))) / sys.k[j];

// Weak-coupling (single-mode, first-order) growth rate and frequency of mode j in the tube sys
// (the C++'s, pyrophone-wasm.js tube), the check on its exact root:
//   s ≈ −ζ_j/2 − (√3/4) β (c_j g_j/ω_j) [sin(ω_jτ) + i cos(ω_jτ)] + i ω_j
// Rayleigh's criterion in one line: mode j is driven where −c_j g_j sin(ω_jτ) > 0, which in a tube
// of one gas is where sin(2jπx_f)·sin(jπτ) > 0.
export function weakRoot(sys, j, beta) {
  const z = sys.zeta[j - 1], w = sys.w[j - 1], r = (-GAIN / 2) * beta * ((sys.cf[j - 1] * sys.g[j - 1]) / w);
  return [-z / 2 + r * Math.sin(w * sys.tau), w + r * Math.cos(w * sys.tau)];
}

// Heater gain for a key pressed at velocity v: the key parts the flames,
// β = K β_⅓ (0.4 + 0.6 v), with the flame power K in units of the threshold β_⅓ of the same
// tube with its flames a third of the way up (the tuning's betaRef), so that it means the same
// for every bore, damping and lag, and stays the same flame as it moves along the tube; below
// the scream (the tuning's betaMax). Key up: β = (key-up fraction) × β_⅓.
export const betaOn = (P, v, betaRef, betaMax = B_MAX) => Math.min(betaMax, P.flame * betaRef * (0.4 + 0.6 * v));
