// abracadabra-search.js — the search view's arithmetic: the spectrum of a segment of the last key's
// flux, mixed down to its axion; what the halo's line puts in each of its bins; and how far the
// axion's bins stand above the noise.

// A segment of SEG samples under a Hann window, half overlapping the next, as the experiment
// averages its own. The window spreads a wave over the bins beside its own: a third of its power
// goes to them, on both sides, so the curve is spread the same way as the bars.
export const SEG = 256;
const HANN = Float64Array.from({ length: SEG }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SEG));
const POWER = HANN.reduce((s, h) => s + h * h, 0);

/** The power per Hz of re + i im (SEG samples at `rate` Hz) at each of `bins` (Hz), one-sided as the real signal's. */
export function segment(re, im, rate, bins) {
  return bins.map((d) => {
    let a = 0, b = 0;
    for (let i = 0; i < SEG; i++) {
      const ph = (-2 * Math.PI * d * i) / rate, c = HANN[i] * Math.cos(ph), s = HANN[i] * Math.sin(ph);
      a += re[i] * c - im[i] * s; b += re[i] * s + im[i] * c;
    }
    return (a * a + b * b) / (rate * POWER) / 2;
  });
}

// The window's own spectrum, as power, at the middles of cells a 32nd of a bin wide, out to 16
// bins (80 dB down): (sin πu / πu (1 − u²))², over its integral, 3/2.
const CELLS = 32, REACH = 16 * CELLS;
const SPREAD = Float64Array.from({ length: REACH }, (_, i) => { const u = (i + 0.5) / CELLS; return (2 / 3) * (Math.sin(Math.PI * u) / (Math.PI * u * (1 - u * u))) ** 2; });

/**
 * What an axion of unit power at fa Hz puts in each of `bins` (Hz above fa, df apart), per Hz, on average:
 * the halo's line, and a stream's `share` of the power at vs km/s, sigma km/s across each way, under the
 * segments' window. `below(d, v0, vlab)` is the share of a line's power below d Hz (the model's
 * lineBelow), so none of a line narrower than a cell is missed. `circuit`, { Q, fa }: the resonant
 * readout's, tuned to fa, which passes a wave d Hz off with Q² / (1 + (2Qd/fa)²) of its power.
 */
export function curve(below, bins, df, { v0, vlab, share = 0, vs, sigma, circuit = null }) {
  return spread((d) => (1 - share) * below(d, v0, vlab) + (share > 0 ? share * below(d, sigma * Math.SQRT2, vs) : 0), bins, df,
    circuit ? (d) => circuit.Q ** 2 / (1 + ((2 * circuit.Q * d) / circuit.fa) ** 2) : null);
}
/** The same for that circuit's own hum, of unit power: spread over its resonance, f/Q wide at half its height. */
export const hum = (bins, df, { Q, fa }) => spread((d) => 0.5 + Math.atan((2 * Q * d) / fa) / Math.PI, bins, df);

// A line whose power below d Hz is under(d), each stretch of it times pass(d), in the bins of the segments' spectra.
function spread(under, bins, df, pass = null) {
  const cell = df / CELLS, x0 = bins[0] - REACH * cell;
  const line = new Float64Array(bins.length * CELLS + 2 * REACH);
  for (let i = 0, was = under(x0); i < line.length; i++) { const now = under(x0 + (i + 1) * cell); line[i] = (now - was) * (pass ? pass(x0 + (i + 0.5) * cell) : 1); was = now; }
  return bins.map((_, b) => {
    const at = REACH + b * CELLS; let s = 0;
    for (let i = 0; i < REACH; i++) s += SPREAD[i] * (line[at + i] + line[at - 1 - i]);
    return s / df;
  });
}

/**
 * How many σ of the noise the `picked` bins of the average of n segments, `avg`, stand above `floor`. Under a
 * Hann window neighbouring bins share noise (their powers' correlation is 4/9, and 1/36 two apart), as do
 * half-overlapping segments (1/36), so it averages less than as many separate ones would.
 */
export function sigmas(avg, picked, floor, n) {
  const has = new Set(picked);
  let excess = 0, m = 0;
  for (const b of picked) { excess += avg[b] - floor; m += 1 + (has.has(b + 1) ? 8 / 9 : 0) + (has.has(b + 2) ? 1 / 18 : 0); }
  return excess / (floor * Math.sqrt((m * (1 + (n - 1) / (18 * n))) / n));
}
