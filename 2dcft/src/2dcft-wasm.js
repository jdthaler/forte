// 2dcft-wasm.js — the engine and model, built as WebAssembly from the physics in C++
// (native/instruments/2dcft): CftWasmEngine, with the engine contract, and the model's functions
// for the views and the tests.

import { GROUPS, MINIMALS, BEYONDS, PAGE_ONLY } from './2dcft-params.js';
import { wasmEngine, scratch, nativeParams, nativeValue } from '../../shared/wasm.js';

// (the descriptor's wasm field names it; this module also runs in the AudioWorklet, which has no URL)
const BUILD = { id: '2dcft', name: 'CftWasmEngine', groups: GROUPS, pageOnly: PAGE_ONLY, binary: () => new URL('../wasm/2dcft.wasm', import.meta.url).href };

// the catalog in the engine's order: the c = 1 theories, then the minimal models by their ids (A3, A4, …), the
// Ising model times each (IA3, IA4, …), and the other theories past c = 1 (Z5, …, N5, …, W5, W6, C33, C43, TT)
export const THEORIES = ['circle', 'orbifold', 'tetrahedral', 'octahedral', 'icosahedral', ...MINIMALS.map(([id]) => id),
  ...MINIMALS.map(([id]) => `I${id}`), ...BEYONDS.map(([id]) => id)];
// (and past them the generic theory of any central charge, 2dcft-generic.h: GENERIC, which T + T̄ and Λ strike)
export const GENERIC = 'generic';
const RINGS = [...THEORIES, GENERIC];
const BRANCHES = ['circle', 'orbifold', 'minimal', 'isolated', 'gauged', 'ising', 'dirac', 'generic', 'series']; // (2dcft-tree.h Branch)
export const PROBES = ['heat', 'energy', 'modulus', 'lightest', 'quench', 'primary', 'lambda'];
// what a pickup reads, and its own operator (2dcft-engine.h Read, EarOp; 2dcft-params.js READS, EARS)
export const READ_IDS = ['o', 'dt', 'dth', 'd', 'db'];
export const EAR_IDS = ['same', 'tmt', 't', 'tb', 'mod', 'j', 'jb', 'eps'];

// The C++ engine's messages (2dcft-engine.h) into the page's: 'frame', every ring ringing now: its
// key, its energy (in quanta of its note) and temperature (in quanta: a heated ring's, or a quenched
// one's 1/β, β = 2τ₀) or the e-folds its note has cooled since the strike (an operator's), its radius, the frequency of its note
// (Hz), its theory and its probe, its rim speed (Rotation, or its note's own slide), a quenched ring's
// boundary state (boundaryOf), a primary's operator, the flux through it (flux quanta), and a strip's ends a and b (null: a
// ring). The engine sends a frame as several messages, each saying how many rings are
// still to come.
// A primary's operator from the engine's one number (2dcft-engine.h primaryCode): m + 128 + 256(n + 128) + 65536 × its
// sector's code + 262144 index. The code (2dcft-keys.h sectorCode) is the sector's place here, or 3 for a pair: a primary
// with spin and its mirror image, O + Ō, a key of the Primaries keyboard.
export const SECTORS = ['untwisted', 'sigma', 'tau'];
const PAIR = 4;
const operatorOf = (m, n, code, place) => ({ m, n, sector: code % PAIR, index: place % 256, pair: code >= PAIR, up: Math.floor(place / 256) % 256, upb: Math.floor(place / 65536) });
export const primaryOfCode = (code, place = 1) => operatorOf((code % 256) - 128, (Math.floor(code / 256) % 256) - 128, Math.floor(code / 65536), place);
// A boundary state from the engine's one number (2dcft-engine.h boundaryCode): neumann + 2r + 64s + 2048 × 1024 at.
export const boundaryOf = (code) => ({ neumann: code % 2 === 1, r: Math.floor(code / 2) % 32, s: Math.floor(code / 64) % 32, at: Math.floor(code / 2048) / 1024 });
// 'said', in the dialogue modes (2dcft-engine.h kSaid): what: 'asked' (a strike), 'answered' or 'emptied'; the primary the
// ring held (a), the one struck (b) and the one it answers with (c), each { key: its place on the Primaries keyboard, or −1,
// probe, primary }; and that answer's odds.
export const SAID = ['asked', 'answered', 'emptied'];
// 'turned', in Mode: Mirror (2dcft-engine.h kTurned): a strike's torus, y = β/2π of the ring (0: struck by a primary, T-dual), its
// frequency f and its answer's, to (as heard), the answer's twist (radians), and s until it sounds.
export const TURNS = ['s', 'st', 'sti', 't'];
// 'note', in Mode: Canon (2dcft-engine.h kNote): what: 'yours' (a strike), 'yoursEnds', 'answer' (its image, when it is known),
// 'answerEnds', 'cleared'; the note's id (its answer's the same), and s until it sounds, its length (null: not known yet), its
// frequency and how that climbs: f/(1 − climb·t)² t after it starts, until `until`.
export const ROLL = ['yours', 'yoursEnds', 'answer', 'answerEnds', 'cleared'];
function views(m, at) {
  if (m.type === 1) {
    const v = m.values, one = (i) => ({ key: v[i], probe: PROBES[v[i + 1]], primary: primaryOfCode(v[i + 2]) });
    return { type: 'said', what: SAID[v[0]], a: one(1), b: one(4), c: one(7), p: v[10] };
  }
  if (m.type === 3) { const v = m.values; return { type: 'turned', key: m.key, turn: TURNS[v[0]], y: v[1], f: v[2], to: v[3], twist: v[4], in: v[5] }; }
  if (m.type === 2) { const v = m.values; return { type: 'note', what: ROLL[v[0]], id: v[1], in: v[2], length: v[3] < 0 ? null : v[3], f: v[4], climb: v[5], until: v[6] }; }
  if (m.type !== 0) return null;
  const v = m.values, rings = (at.frame ??= []);
  for (let i = 0; i + 11 < v.length; i += 12) {
    const probe = PROBES[Math.floor(v[i + 5] / 256)], heat = probe === 'heat' || probe === 'quench';
    // (a strip's ends: a in the boundary's place, b last; 0 there: a ring)
    const strip = v[i + 10] > 0 ? { a: boundaryOf(v[i + 7]), b: boundaryOf(v[i + 10]) } : null;
    rings.push({ key: v[i], eps: v[i + 1], kT: heat ? v[i + 2] : 0, cooled: heat ? 0 : v[i + 2], R: v[i + 3], f: v[i + 4], theory: RINGS[v[i + 5] % 256], probe, omega: v[i + 6], boundary: boundaryOf(v[i + 7]), primary: primaryOfCode(v[i + 8], v[i + 11]), flux: v[i + 9], strip });
  }
  if (m.key > 0) return null;
  at.frame = null;
  return { type: 'frame', rings };
}

const Base = wasmEngine(BUILD, { messages: views });
// The engine, with the tests' hook: e.sounding, every line it sounds now ({ key, f (Hz), amp, L, R: each pickup's weight
// on it, a complex number's [re, im] })
export class CftWasmEngine extends Base {
  get sounding() {
    const x = Base.exports, s = scratch(x), max = Math.floor(s.size / 56), n = x.cft_sounding(x.forte_engine(this.h), s.at, max), v = s.f64(7 * n);
    return Array.from({ length: n }, (_, i) => { const o = v.subarray(7 * i, 7 * i + 7); return { key: o[0], f: o[1], amp: o[2], L: [o[3], o[4]], R: [o[5], o[6]] }; });
  }
}
export const ready = () => CftWasmEngine.ready();

// A family's key (2dcft-model.h): a fixed line's index, or MOVING + (m << 16) + (n << 8) + N.
export const MOVING = 2 ** 28;
export const family = (key) => (key >= MOVING ? { m: ((key - MOVING) >> 16) & 255, n: ((key - MOVING) >> 8) & 255, N: (key - MOVING) & 255, negative: !!((key - MOVING) & 2 ** 24) } : { line: key });

// The model, computed by the WebAssembly (2dcft-model.cpp), theories by name (THEORIES).
export async function wasmModel() {
  const x = await ready(), s = scratch(x), params = nativeParams(BUILD);
  const T = (t) => Math.max(0, RINGS.indexOf(t));
  const generic = (t) => t === GENERIC;
  const Pr = (p) => Math.max(0, PROBES.indexOf(p));
  const K = (kind) => (kind === 'dirac' ? 2 : kind === 'ising' ? 1 : 0);
  // a boundary state as the exports take it: Neumann, its place on the orbifold, a minimal model's (r, s)
  const B = ({ neumann = false, at = 0, r = 1, s = 1 } = {}) => [neumann ? 1 : 0, at, r, s];
  // a primary's operator as the exports take it: m, n, its sector's code (0 untwisted, 1 σ, 2 τ, or its name; 3 a pair), index
  const Q = ({ m = 1, n = 0, sector = 0, index = 1, pair = false, up = 0, upb = 0 } = {}) => [m, n, (typeof sector === 'string' ? Math.max(0, SECTORS.indexOf(sector)) : sector) + (pair ? PAIR : 0), index + 256 * (up + 256 * upb)];
  // a call that writes up to `max` records of `width` numbers: into the scratch, or a buffer of its own when
  // bigger (copied out before it is freed)
  const call = (width, max, fn) => {
    const bytes = 8 * width * max, own = bytes > s.size ? x.malloc(bytes) : 0, at = own || s.at;
    try {
      const n = fn(at);
      const a = new Float64Array(x.memory.buffer, at, width * n);
      return Array.from({ length: n }, (_, i) => Array.from(a.subarray(width * i, width * (i + 1))));
    } finally { if (own) x.free(own); }
  };
  return {
    THEORIES,
    PROBES,
    // the theory's distinct dimensions up to D: [{ delta, count }]
    spectrum: (t, R, D, max = 4000) => call(2, max, (at) => x.cft_spectrum(T(t), R, D, at, max)).map(([delta, count]) => ({ delta, count })),
    // its states with h and h̄ apart: [{ h, hb, count }] (flux: Φ/Φ₀ through the ring, the circle's; then its twisted sector's)
    states: (t, R, D, max = 20000, flux = 0) => call(3, max, (at) => x.cft_states(T(t), R, D, at, max, flux)).map(([h, hb, count]) => ({ h, hb, count })),
    gap: (t, R) => x.cft_gap(T(t), R),       // from the spectrum
    // the Rational lock: the radius the Radius control K gives with the lock at N (0: K itself), and the
    // rationals it holds, R² = p/q: [{ p, q }]
    lockedRadius: (K, N) => x.cft_locked_radius(K, Math.round(N) || 0),
    rationals: (N, max = 512) => call(2, max, (at) => x.cft_rationals(Math.round(N) || 0, at, max)).map(([p, q]) => ({ p, q })),
    gapOf: (t, R) => x.cft_gap_of(T(t), R),  // in closed form, as the engine has it
    // the torus partition function at τ = τ1 + iτ2 (under a flux, the twisted sector's)
    partition: (t, R, tau1, tau2, flux = 0) => x.cft_partition(T(t), R, tau1, tau2, flux),
    // the flux a ring hears: Φ/Φ₀'s distance to the nearest whole number, in [0, ½]
    fluxOf: (phi) => x.cft_flux_of(phi),
    partitions: (k) => x.cft_partitions(k),
    partitions2: (N) => x.cft_partitions2(N),
    // the ring at β turning at Ω: { Z, mean: ⟨Δ⟩, slope: −∂⟨Δ⟩/∂β, h: ⟨h⟩, hb: ⟨h̄⟩, and the lattice's
    // own ⟨h⟩, ⟨h̄⟩ and ⟨h h̄⟩: lh, lhb, lhhb, and ground } (under a flux Z and mean from the twisted ground state's;
    // turning fast, Z from the least Δ − Δ₀ − Ωs, ground, ≤ 0: 2dcft-model.h)
    // (the generic theory at central charge c, 2dcft-generic.h: { lnZ, Z, mean, h, hb, black: the black hole's share })
    ensemble(t, R, beta, omega = 0, flux = 0, c = 100) {
      if (generic(t)) { const om = Math.max(-0.9999, Math.min(0.9999, omega)); return this.generic.ensemble(c, beta * (1 - om), beta * (1 + om)); }
      x.cft_ensemble(T(t), R, beta, omega, s.at, flux);
      const [Z, mean, slope, h, hb, lh, lhb, lhhb, ground] = s.f64(9);
      return { Z, mean, slope, h, hb, lh, lhb, lhhb, ground };
    },
    // a probe's spectral function (2dcft-model.h): { lines: [{ key, w, pa, pe, xa: [re, im], xe: [re, im] }], dc: [re, im] }
    // (a hot vertex operator's strongest max lines as a pulse that many periods of its note long reaches them; 0: as they are)
    // (the generic theory's at central charge c: T + T̄'s)
    probeSpectrum({ probe, theory = 'circle', R = 1, beta = 0, omega = 0, theta = 0, D = 64, max = 8192, primary = {}, pulse = 0, flux = 0, c = 100 }) {
      let dc = [0, 0];
      const lines = call(8, max + 1, (at) => {
        const n = x.cft_probe_spectrum(Pr(probe), T(theory), R, beta, omega, theta, D, at, max, ...Q(primary), pulse, flux, c);
        dc = Array.from(new Float64Array(x.memory.buffer, at + 8 * 8 * max, 2));
        return n;
      }).map(([key, w, pa, pe, xar, xai, xer, xei]) => ({ key, w, pa, pe, xa: [xar, xai], xe: [xer, xei] }));
      return { lines, dc };
    },
    probeNote: (probe, t, R, primary = {}) => (generic(t) ? 1 : x.cft_probe_note(Pr(probe), T(t), R, ...Q(primary))),
    // the Δ whose quanta Ring temperature counts (the note's; a Primary strike's, the theory's lightest state's, so every
    // primary strikes the same ring)
    kTUnit: (probe, t, R, primary = {}) => (generic(t) ? 1 : x.cft_kt_unit(Pr(probe), T(t), R, ...Q(primary))),
    // a primary probe's operator: the (h, h̄) one names, and a theory's list of them, lightest first (none on the lines);
    // a c = 1 theory's Virasoro primaries to D, [{ h, hb, count }]
    primary(t, R, primary = {}) { x.cft_primary(T(t), R, ...Q(primary), s.at); const [h, hb] = s.f64(2); return { h, hb }; },
    primaries: (t) => (generic(t) ? [] : call(2, 64, (at) => x.cft_primaries(T(t), at, 64)).map(([h, hb]) => ({ h, hb }))),
    virasoroPrimaries: (t, R, D, max = 4000) => call(3, max, (at) => x.cft_virasoro_primaries(T(t), R, D, at, max)).map(([h, hb, count]) => ({ h, hb, count })),
    // the Primaries keyboard (2dcft-keys.h): theory t's keys at radius R from middle C up, the identity's first, each
    // { probe, primary: { m, n, sector, index, pair }, h, hb } (pair: O + Ō); the circle's 2pq classes at R² = p/q, [{ h, hb }]; and R² as
    // p/q in lowest terms with 2pq ≤ 128, { p, q }, or null
    keys: (t, R = 1, algebra = 'extended') => call(7, 49, (at) => x.cft_keys(algebra === 'extended' ? 1 : 0, T(t), R, at, 49)).map(([p, m, n, code, index, h, hb]) => ({ probe: PROBES[p], primary: operatorOf(m, n, code, index), h, hb })),
    // and those after the identity's as a Primary strike names them by number where a family is at a point of the orbifold
    // line (2dcft-tree.h struckBy), each alone, without its mirror image: [{ h, hb, name, probe, primary }]
    pointPrimaries: (t, R) => call(7, 49, (at) => x.cft_keys(1, T(t), R, at, 49)).slice(1).map(([p, m, n, code, index, h, hb]) => {
      const primary = { ...operatorOf(m, n, code, index), pair: false };
      return { h, hb, probe: PROBES[p], primary, name: PROBES[p] === 'modulus' ? '∂X∂̄X' : ['', 'σ, a twist field', 'τ, an excited twist field'][primary.sector] };
    }),
    fuses: (t) => !!x.cft_fuses(T(t)), // whether theory t's fusion is built here (fuse)
    // what the primaries of two keys (as keys gives them) fuse into (2dcft-fusion.h), struck tau periods of the Ring note
    // long: [{ key: its place in the list, or −1, probe, primary, h, hb, p: its odds }], likeliest first; none where the
    // theory's fusion is not known here
    fuse: (t, R, a, b, tau = 0.06, max = 1200) => call(9, max, (at) => {
      new Float64Array(x.memory.buffer, at, 14).set([a, b].flatMap((k) => [Pr(k.probe), ...Q(k.primary), k.h, k.hb]));
      return x.cft_fuse(T(t), R, tau, at, max);
    }).map(([key, p, m, n, code, index, h, hb, odds]) => ({ key, probe: PROBES[p], primary: operatorOf(m, n, code, index), h, hb, p: odds })).sort((a, b) => b.p - a.p),
    fused: () => x.cft_fused(), // the odds the last fuse's outcomes had together before it shared them out: 1 where the keys list them all
    circleClasses: (p, q, max = 256) => call(2, max, (at) => x.cft_circle_classes(p, q, at, max)).map(([h, hb]) => ({ h, hb })),
    rationalSquare(R) { return x.cft_rational_square(R, s.at) ? (([p, q]) => ({ p, q }))(s.f64(2)) : null; },
    // what a probe's ring plays, as the engine does (pulse in periods of the note, as the Probe time
    // control), the right pickup theta round the ring from the strike and the left thetaL the other way, each reading
    // readR, readL (READS' ids) with an operator earR, earL (EARS' ids): { lines: [{ key, f, amp, gl, gr }], total },
    // gl and gr each pickup's weight on the line, [re, im]. madeAt: the radius its spectrum was made at, its lines
    // moved to R, as a ring's whose radius moves between the engine's computings of its weights (by default R). On the
    // generic theory, T + T̄'s at its central charge c. flipR: the right hears its read with the sign changed (a
    // mirrored pickup's ∂_θ or T − T̄: 2dcft-params.js pickupsOf)
    probeLines({ probe, theory = 'circle', R = 1, kT = 0, omega = 0, f = 261.63, eps = 1, cooled = 0, pulse = 0.06, fmax = 20000, K = 96, theta = 0, primary = {}, flux = 0,
      thetaL = 0, readL = 'o', readR = 'o', earL = 'same', earR = 'same', madeAt = 0, c = 100, flipR = false }) {
      let total = 0;
      const lines = call(7, K + 1, (at) => {
        const n = x.cft_probe_lines(Pr(probe), T(theory), R, kT, omega, f, eps, cooled, pulse / f, fmax, K, theta, at, ...Q(primary), flux,
          thetaL, READ_IDS.indexOf(readL), READ_IDS.indexOf(readR), EAR_IDS.indexOf(earL), EAR_IDS.indexOf(earR), madeAt, c, flipR ? 1 : 0);
        total = new Float64Array(x.memory.buffer, at + 8 * 7 * K, 1)[0];
        return n;
      }).map(([key, fr, amp, rr, ri, lr, li]) => ({ key, f: fr, amp, gr: [rr, ri], gl: [lr, li] }));
      return { lines, total };
    },
    solveBeta: (t, R, mean, omega = 0, flux = 0) => x.cft_solve_beta(T(t), R, mean, omega, flux),
    // the quench (2dcft-model.h, Quench): whether a theory has its boundary state; its Z(β) (without e^(β/12)),
    // ⟨Δ⟩ and variance; the β of a mean Δ; and its kinds of state up to D: [{ key, m, N, twisted, d, w }]. The
    // boundary state b (Boundary): { neumann, at, r, s }, by default a Dirichlet brane at X = 0 or the identity's.
    quenchable: (t) => !!x.cft_quenchable(T(t)),
    // whether a strike with the probe is that probe on the theory (no modulus on the minimal models, no quench without a
    // boundary state: the engine heats instead)
    probeExists: (p, t, primary = {}) => (generic(t) ? p === 'energy' || p === 'lambda' : !!x.cft_probe_exists(Pr(p), T(t), ...Q(primary))),
    // whether a strike with the probe finds the ring warm at a Ring temperature above 0 (2dcft-model.h probeHot): T + T̄
    // everywhere, every probe on the circle, the orbifold's modulus, lightest, σ and cosines up to h, h̄ ≤ 3/2 at R, the
    // Ising model's σ and ε; elsewhere the operator strikes a cold ring
    probeHot: (p, t, R = 1, primary = {}) => (generic(t) ? p === 'energy' || p === 'lambda' : !!x.cft_probe_hot(Pr(p), T(t), R, ...Q(primary))),
    // the minimal models: c (1 on the c = 1 catalog), m (0 there) and series; the Kac table's labels, h, S, vacuum, lightest
    centralCharge: (t, c = 100) => (generic(t) ? c : x.cft_central_charge(T(t))),
    minimal: (t) => {
      const m = x.cft_minimal_m(T(t));
      if (!m) return null;
      const n = x.cft_minimal_labels(T(t));
      return { m, series: String.fromCharCode(x.cft_minimal_series(T(t))), c: x.cft_central_charge(T(t)), labels: n, vacuum: x.cft_minimal_vacuum(T(t)), lightest: x.cft_minimal_lightest(T(t)),
        h: (a) => x.cft_minimal_h(T(t), a), S: (a, b) => x.cft_minimal_s(T(t), a, b),
        kac: (a) => { const v = x.cft_minimal_kac(T(t), a); return { r: Math.floor(v / 64), s: v % 64 }; },
        // a D or E model's graph: the side it is on ('r' or 's', null on the A series), its nodes, node a's share of
        // exponent λ's eigenvectors; and the boundary state (r, s)'s weight on label j's states
        side: x.cft_minimal_side(T(t)) ? String.fromCharCode(x.cft_minimal_side(T(t))) : null, nodes: x.cft_minimal_nodes(T(t)),
        share: (a, l) => x.cft_minimal_share(T(t), a, l), weight: (r, s, j) => x.cft_minimal_weight(T(t), r, s, j),
        // each label's character at β as the engine has it: [{ v, x, x2 }] (Σ_N d(N) e^(−β(h + N)), ⟨h⟩ and ⟨h²⟩ over
        // its states), v as it is (its scale put back: it overflows on the hottest rings)
        chars: (beta) => {
          const r = call(3, n + 1, (at) => x.cft_minimal_chars(T(t), beta, at, n + 1)), scale = Math.exp(r[n][0]);
          return r.slice(0, n).map(([v, x1, x2]) => ({ v: v * scale, x: x1, x2 }));
        },
        // its partition function's terms, mult × χ_a χ̄_b
        pairs: () => call(3, 4 * n, (at) => x.cft_minimal_pairs(T(t), at, 4 * n)).map(([a, b, mult]) => ({ a, b, mult })) };
    },
    // the theories past c = 1, for the tests: a family's member ('Z' parafermions k = a, 'C' the coset (a, b), 'W' W₃(a,
    // a + 1)), its torus partition function, its number of representations and one's character at real β (dual: from
    // its modular transform)
    family: (kind, a, b = 0) => ({
      partition: (t1, t2) => x.cft_family_partition(kind.charCodeAt(0), a, b, t1, t2),
      labels: x.cft_family_labels(kind.charCodeAt(0), a, b),
      character: (label, beta, dual = false) => x.cft_family_character(kind.charCodeAt(0), a, b, label, beta, dual ? 1 : 0),
    }),
    quenchEnsemble(t, R, beta, b = {}, flux = 0) {
      x.cft_quench_ensemble(T(t), R, beta, s.at, ...B(b), flux);
      const [Z, mean, variance] = s.f64(3);
      return { Z, mean, variance };
    },
    quenchBeta: (t, R, mean, b = {}, flux = 0) => x.cft_quench_beta(T(t), R, mean, ...B(b), flux),
    quenchLines: (t, R, D, max = 8000, b = {}, flux = 0) => call(6, max, (at) => x.cft_quench_lines(T(t), R, D, at, max, ...B(b), flux)).map(([key, m, N, tw, d, w]) => ({ key, m, N, twisted: !!tw, d, w })),
    // what a quenched ring plays, as the engine does: { lines: [{ key, f, amp, cpsi, spsi }], kT (1/β in quanta), beta (2τ₀),
    // crossed, direct }. dual: in its S-dual channel, the strip (B, B), where it has one (2dcft-engine.h Ring): then
    // crossed, beta the strip's and direct the quench's β
    quench({ theory = 'circle', R = 1, f = 261.63, eps = 1, fmax = 20000, K = 96, theta = 0, boundary = {}, flux = 0, dual = false } = {}) {
      let kT = 0, beta = 0, crossed = 0, direct = 0;
      const lines = call(5, K + 1, (at) => {
        const n = x.cft_quench_ring_lines(T(theory), R, f, eps, fmax, K, theta, at, ...B(boundary), flux, dual ? 1 : 0);
        [kT, beta, crossed, direct] = new Float64Array(x.memory.buffer, at + 8 * 5 * K, 4);
        return n;
      }).map(([key, fr, amp, cpsi, spsi]) => ({ key, f: fr, amp, cpsi, spsi }));
      return { lines, kT, beta, crossed: crossed > 0, direct };
    },
    // The open strip (2dcft-strip.h), between ends a and b, each a boundary state as a quench's ({ neumann, at, r, s }):
    // whether the theory has strips; its ends as it keeps them; its ground state's h, its gap and (a minimal model) each
    // label's multiplicity n^i_ab; its Z(β) from the ground state, ⟨Δ⟩ and variance; its distinct Δ up to D with their
    // counts; and what it plays, as the engine does (as quench below)
    stripHas: (t) => !!x.cft_strip_has(T(t)),
    stripKept(t, a = {}, b = {}) {
      x.cft_strip_kept(T(t), s.at, ...B(a), ...B(b));
      const v = s.f64(8), one = (o) => ({ neumann: !!v[o], at: v[o + 1], r: v[o + 2], s: v[o + 3] });
      return { a: one(0), b: one(4) };
    },
    strip(t, R, a = {}, b = {}) {
      const L = x.cft_strip_info(T(t), R, s.at, ...B(a), ...B(b)), v = s.f64(2 + L);
      return { ground: v[0], gap: v[1], multiplicity: Array.from(v.subarray(2)) };
    },
    stripEnsemble(t, R, beta, a = {}, b = {}) {
      x.cft_strip_ensemble(T(t), R, beta, s.at, ...B(a), ...B(b));
      const [Z, mean, variance] = s.f64(3);
      return { Z, mean, variance };
    },
    stripBeta: (t, R, mean, a = {}, b = {}) => x.cft_strip_beta(T(t), R, mean, ...B(a), ...B(b)),
    stripLines: (t, R, D, a = {}, b = {}, max = 8000) => // (the ground state first, at 0)
      call(2, max, (at) => x.cft_strip_lines(T(t), R, D, at, max, ...B(a), ...B(b))).map(([d, count]) => ({ d, count })),
    // its states up to D, the ground state's too, each kind with its column: a minimal model's representation's h, a
    // string's stretch w + δ on the lines (0 where it has none)
    stripStates: (t, R, D, a = {}, b = {}, max = 8000) => call(3, max, (at) => x.cft_strip_states(T(t), R, D, at, max, ...B(a), ...B(b))).map(([d, count, column]) => ({ d, count, column })),
    // (dual: a strip (a, a) in its closed channel, the quench of a)
    stripRing({ theory = 'circle', R = 1, f = 261.63, eps = 1, fmax = 20000, K = 96, a = {}, b = {}, dual = false } = {}) {
      let kT = 0, beta = 0, crossed = 0, direct = 0;
      const lines = call(5, K + 1, (at) => {
        const n = x.cft_strip_ring_lines(T(theory), R, f, eps, fmax, K, at, ...B(a), ...B(b), dual ? 1 : 0);
        [kT, beta, crossed, direct] = new Float64Array(x.memory.buffer, at + 8 * 5 * K, 4);
        return n;
      }).map(([key, fr, amp, cpsi, spsi]) => ({ key, f: fr, amp, cpsi, spsi }));
      return { lines, kT, beta, crossed: crossed > 0, direct };
    },
    // what the menus have chosen as the engine reads the controls P (2dcft-tree.h), at radius R, for the tests
    tree(P, R = 1) {
      const n = params.length;
      s.f64(n).set(params.map((p) => nativeValue(p, P[p.id])));
      x.cft_tree(s.at, R, s.at + 8 * n);
      const [theory, fixedR, branch, asked, open, dual, massive, gauged, slides, mass, flux, gauge, earL, earR, lock, probe, primary, place, warmth, bound, a, b, turn, rotation] = s.f64(24, 8 * n);
      return { theory: RINGS[theory], fixedR, branch: BRANCHES[branch], asked: PROBES[asked], open: !!open, dual: !!dual, massive: !!massive, gauged: !!gauged, slides: ['spin', 'flux', 'mass'][slides], mass, flux, gauge,
        earL: EAR_IDS[earL], earR: EAR_IDS[earR], lock, probe: PROBES[probe], primary: primaryOfCode(primary, place), warmth, bound: boundaryOf(bound), a: boundaryOf(a), b: boundaryOf(b), turn: turn < 0 ? null : TURNS[turn], rotation };
    },
    // the lines as the engine lists them: fixed ones, and moving families at R: [{ key, m, n, d0, count }]
    fixedLines: (t, D, max = 4000) => call(5, max, (at) => x.cft_fixed_lines(T(t), D, at, max)).map(([key, m, n, d0, count]) => ({ key, m, n, d0, count })),
    fixedSpins: (t, D, max = 20000) => call(3, max, (at) => x.cft_fixed_spins(T(t), D, at, max)).map(([line, s, count]) => ({ line, s, count })),
    // (under a flux on the circle, the momentum signed: m at R ≥ 1, n below)
    movingFamilies: (t, R, D, max = 4000, flux = 0) => call(5, max, (at) => x.cft_moving_families(T(t), R, D, at, max, flux)).map(([key, m, n, d0, count]) => ({ key, m, n, d0, count })),
    // what a ring plays, as the engine does: { lines: [{ key, f, amp, cpsi, spsi }], kT, beta, crossed, direct }
    // (mass: μ = mL/2π, on the Ising model and the Dirac point: massive below; dual: in its S-dual channel, the ring at
    // β′ = 4π²/(β(1 − Ω²)) turning the other way, where it has one: then crossed, beta β′ and direct β; gauge: the circle
    // gauged that far to its orbifold, 2dcft-gauge.h)
    ring({ theory = 'circle', R = 1, omega = 0, f = 261.63, eps = 1, fmax = 20000, K = 96, theta = 0, flux = 0, mass = 0, dual = false, gauge = 0 } = {}) {
      let kT = 0, beta = 0, crossed = 0, direct = 0;
      const lines = call(5, K + 1, (at) => {
        const n = x.cft_ring_lines(T(theory), R, omega, f, eps, fmax, K, theta, at, flux, mass, dual ? 1 : 0, gauge);
        [kT, beta, crossed, direct] = new Float64Array(x.memory.buffer, at + 8 * 5 * K, 4);
        return n;
      }).map(([key, fr, amp, cpsi, spsi]) => ({ key, f: fr, amp, cpsi, spsi }));
      return { lines, kT, beta, crossed: crossed > 0, direct };
    },
    // the generic theory of central charge c (2dcft-generic.h): the vacuum and its S image. Its ring at β_L, β_R (≤ 0:
    // cold): { lnZ, Z, mean: ⟨Δ⟩, h, hb, black: the black hole's share, B/Z }; and its chiral pieces at q = e^(−β): ln φ(q)
    // (Euler's function), its derivative in β, Σ n/(e^(nβ) − 1), the vacuum character's ln χ₀(β) and its mean level
    generic: {
      ensemble(c, bL, bR) {
        x.cft_generic_ensemble(c, bL, bR, s.at);
        const [lnZ, h, hb, mean, black] = s.f64(5);
        return { lnZ, Z: Math.exp(lnZ), mean, h, hb, black };
      },
      lnEuler: (beta) => x.cft_generic_ln_euler(beta),
      eulerLevel: (beta) => x.cft_generic_euler_level(beta),
      lnVacuum: (c, beta) => x.cft_generic_ln_vacuum(c, beta),
      vacuumLevel: (beta) => x.cft_generic_vacuum_level(beta),
    },
    // Λ, the vacuum's next operator after T (2dcft-lambda.h): its ring modes' ⟨[A_k, A₋ₖ]⟩ over the vacuum's family at β
    // (≤ 0: cold), over its S image's at β (the generic theory's black hole), in a cold highest-weight state of weight h;
    // and the cold vacuum's in closed form, W_k
    lambda: {
      vacuum: (c, beta, k) => x.cft_lambda_vacuum(c, beta, k),
      dual: (c, beta, k) => x.cft_lambda_dual(c, beta, k),
      highest: (c, h, k) => x.cft_lambda_highest(c, h, k),
      closed: (c, k) => x.cft_lambda_closed(c, k),
    },
    // the circle gauged g of the way to its orbifold (2dcft-gauge.h): the mixture (1 − g) Z_circle + g Z_orb's ensemble,
    // the β of a mean Δ, and its fixed lines (each Δ's states on the circle and on the orbifold)
    gauge: {
      ensemble(R, beta, omega = 0, g = 0) {
        x.cft_gauge_ensemble(R, beta, omega, g, s.at);
        const [Z, mean, slope, h, hb, spin] = s.f64(6);
        return { Z, mean, slope, h, hb, spin };
      },
      beta: (R, mean, omega = 0, g = 0) => x.cft_gauge_beta(R, mean, omega, g),
      lines: (D = 64, max = 8000) => call(4, max, (at) => x.cft_gauge_lines(D, at, max)).map(([key, d, circle, orbifold]) => ({ key, d, circle, orbifold })),
    },
    // the free fermions a mass takes off criticality (2dcft-massive.h): kind 'ising' or 'dirac' (kind(t, R): which, or
    // null), μ = mL/2π, energies in 2π/L over the NS vacuum; flux: Φ/Φ₀ through the ring, which the Dirac fermion's
    // two-vacua side (μ < 0) takes (casimir's af: the fermions' own, half the circle's fluxOf)
    massive: {
      kind: (t, R) => [null, 'ising', 'dirac'][x.cft_massive_kind(T(t), R)],
      casimir: (mu, af = 0) => { x.cft_massive_casimir(mu, s.at, af); const [ns, r] = s.f64(2); return { ns, r }; },
      gap: (kind, mu) => x.cft_massive_gap(K(kind), mu),
      cEff: (kind, mu) => x.cft_massive_ceff(K(kind), mu),
      ensemble(kind, mu, beta, omega = 0, flux = 0) {
        x.cft_massive_ensemble(K(kind), mu, beta, omega, s.at, flux);
        const [Z, mean, slope, h, hb] = s.f64(5);
        return { Z, mean, slope, h, hb };
      },
      beta: (kind, mu, mean, omega = 0, flux = 0) => x.cft_massive_beta(K(kind), mu, mean, omega, flux),
      // the engine's patterns (states up to their momenta's signs) up to a level Σ n|k|: [{ E, ramond, level, count }]
      patterns: (kind, mu, level, max = 4000, flux = 0) => call(4, max, (at) => x.cft_massive_patterns(K(kind), mu, level, at, max, flux)).map(([e, r, lv, count]) => ({ E: e, ramond: !!r, level: lv, count })),
      // every state of the engine's catalog up to E: [{ E, P, count, ramond, level }]
      states: (kind, mu, E, max = 40000, flux = 0) => call(5, max, (at) => x.cft_massive_states(K(kind), mu, E, at, max, flux)).map(([e, p, count, r, level]) => ({ E: e, P: p, count, ramond: !!r, level })),
    },
  };
}

globalThis.CftWasmEngine = CftWasmEngine;
