// Vortex Cyclotron checks. Run: node test/cyclotron-tests.mjs
//
// The beam (the C++ model, through cyclotron-wasm.js), which follows each particle's guiding centre, is checked
// against what is known without it: whole orbits, integrated here turn by turn with the force of every particle on
// every other; the turning of a charge in a magnet, from its equation of motion; Kirchhoff's oval vortex; what an
// uncharged beam must keep; the breaking up of a long thin bunch. What the cups hear is checked against the sum over
// the particles. Then the engine against the model: pitch, the opening of a note, the strike, the press, the probe, the end.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS, PRESETS } from '../cyclotron/src/cyclotron-instrument.js';
import { wasmModel } from '../cyclotron/src/cyclotron-wasm.js';
import { loadEngine } from '../tools/engine.mjs';
import { keyFreq } from '../shared/dsp.js';
import { test, done } from './suite.mjs';

const CyclotronEngine = await loadEngine(INSTRUMENT);
const Model = await wasmModel();

const FS = 48000, TAU = 2 * Math.PI, C4 = keyFreq(60);
const P = (o = {}) => ({ ...DEFAULTS, ...o });
const STILL = { climb: 0.05, grow: 1, lifetime: 600 }; // a beam that only circles

function render(params, sec, events, { quality } = {}) {
  const e = new CyclotronEngine(FS);
  if (quality) e.setQuality(quality);
  e.setParams(params);
  const n = Math.round(sec * FS), L = new Float32Array(n), R = new Float32Array(n), bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
  const ev = [...events].sort((a, b) => a[0] - b[0]);
  for (let s = 0; s < n; s += bl) {
    while (ev.length && ev[0][0] * FS <= s) ev.shift()[1](e);
    e.process(bL, bR, bl);
    const m = Math.min(bl, n - s);
    L.set(bL.subarray(0, m), s); R.set(bR.subarray(0, m), s);
  }
  return [L, R];
}
const note = (key, params, sec, vel = 0.7, more = []) => render(params, sec, [[0, (e) => e.noteOn(key, vel)], ...more]);
function tone(x, f, a, b) { // the amplitude of frequency f in x[a, b), Hann-windowed
  const w = (TAU * f) / FS; let re = 0, im = 0;
  for (let i = a; i < b; i++) { const h = 1 - Math.cos((TAU * (i - a)) / (b - a)); re += h * x[i] * Math.cos(w * i); im += h * x[i] * Math.sin(w * i); }
  return (2 * Math.hypot(re, im)) / (b - a);
}
const at = (t) => Math.round(t * FS);
const rms = (x, a, b) => { let s = 0; for (let i = at(a); i < at(b); i++) s += x[i] * x[i]; return Math.sqrt(s / (at(b) - at(a))); };
const db = (r) => 20 * Math.log10(r);
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${what}: ${a} against ${b}`);
// harmonic m of a set of angles: |mean of e^(imθ)|
const harmonic = (th, m) => { let c = 0, s = 0; for (const a of th) { c += Math.cos(m * a); s += Math.sin(m * a); } return Math.hypot(c, s) / th.length; };
const angles = (p, R) => Array.from({ length: p.length / 2 }, (_, i) => Math.atan2(p[2 * i + 1], R + p[2 * i]));

console.log('physics');
await test('a charge in the magnet and in a round bunch’s field goes round that bunch at turnRate: its equation of motion, integrated', () => {
  const f = 200, w = TAU * f;
  for (const share of [0.05, 0.2, 0.35]) { // the push is k·r outward, k = share·ω²/4: at share 1 nothing holds the charge
    const k = (share * w * w) / 4, dt = 1 / (f * 400), W = Model.turnRate(f, share);
    // in the frame that goes round with the beam, Coriolis and the magnet leave a = ω v × ẑ + k r; started on the slow circle
    let x = 1, y = 0, vx = 0, vy = -W, turned = 0, last = 0;
    const acc = (x, y, vx, vy) => [k * x + w * vy, k * y - w * vx];
    const n = Math.round(0.1 / dt);
    for (let i = 0; i < n; i++) {
      const [a, b] = acc(x, y, vx, vy), [c, d] = acc(x + (vx * dt) / 2, y + (vy * dt) / 2, vx + (a * dt) / 2, vy + (b * dt) / 2);
      x += (vx + (a * dt) / 2) * dt; y += (vy + (b * dt) / 2) * dt; vx += c * dt; vy += d * dt;
      const th = Math.atan2(y, x); turned += th - last - TAU * Math.round((th - last) / TAU); last = th;
    }
    near(-turned / (n * dt), W, 0.004, `share ${share}`);
    near(Math.hypot(x, y), 1, 0.02, 'it stays on its circle');
  }
});

await test('the guiding centres go where whole orbits do: 400 particles, each pushing every other, followed through 120 turns of the machine', () => {
  const N = 400, p = P({ ...STILL, current: 0.05, edge: 0, length: 0.035, width: 8, height: 9 });
  const b = new Model.Beam().inject(C4, p, N), R = b.state.orbit, start = Float64Array.from(b.particles), w = TAU * C4;
  // the force between two particles, each spread over a Gaussian height: 1/r² from afar. r/(r² + z²)^(3/2) averaged over the
  // height between them, which has √2 times the spread
  const sd = Math.SQRT2 * p.height, STEP = 0.25, force = Float64Array.from({ length: 1600 }, (_, i) => {
    const r = Math.max(i * STEP, 1e-3); let s = 0;
    for (let u = -5; u <= 5; u += 0.005) { const z = u * sd;
      s += (Math.exp((-u * u) / 2) * 0.005 * r) / (r * r + z * z + 1) ** 1.5; } // (a millimetre's softening)
    return s / Math.sqrt(TAU);
  });
  const volume = 5 ** 1.5 * p.width * (p.length * TAU * 100) * p.height, S = (Model.chargeShare(C4, 1, p) * w * w * volume) / 4 / N;
  const x = new Float64Array(N), y = new Float64Array(N), vx = new Float64Array(N),
    vy = new Float64Array(N), ax = new Float64Array(N), ay = new Float64Array(N);
  for (let i = 0; i < N; i++) { x[i] = start[2 * i]; y[i] = start[2 * i + 1]; }
  const push = () => {
    ax.fill(0); ay.fill(0);
    for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) {
      const dx = x[i] - x[j], dy = y[i] - y[j], r = Math.sqrt(dx * dx + dy * dy) + 1e-9, u = r / STEP,
        k = Math.min(1598, u | 0), g = (S * (force[k] + (u - k) * (force[k + 1] - force[k]))) / r;
      ax[i] += g * dx; ay[i] += g * dy; ax[j] -= g * dx; ay[j] -= g * dy;
    }
  };
  push();
  for (let i = 0; i < N; i++) { vx[i] = ay[i] / w; vy[i] = -ax[i] / w; } // on their drifts
  const per = 24, dt = 1 / (C4 * per), c = Math.cos(w * dt), s = Math.sin(w * dt);
  const before = angles(start, R); let off = 0, most = 0;
  for (let n = 1; n <= 120 * per; n++) { // a kick, the magnet's exact turning, a kick
    for (let i = 0; i < N; i++) {
      const ux = vx[i] + (ax[i] * dt) / 2, uy = vy[i] + (ay[i] * dt) / 2;
      x[i] += (s * ux + (1 - c) * uy) / w; y[i] += (s * uy - (1 - c) * ux) / w;
      vx[i] = c * ux + s * uy; vy[i] = c * uy - s * ux;
    }
    push();
    for (let i = 0; i < N; i++) { vx[i] += (ax[i] * dt) / 2; vy[i] += (ay[i] * dt) / 2; }
    if (n % (20 * per)) continue;
    b.run(1, p, 20 / C4, 0.1); // it winds up, and then its core, an oval, swings as it turns: both do so together
    const th = angles(Array.from({ length: 2 * N }, (_, i) => (i % 2 ? y[i >> 1] : x[i >> 1])), R), mine = angles(b.particles, R);
    for (const m of [4, 8, 12, 16]) {
      const whole = harmonic(th, m), centres = harmonic(mine, m); off += Math.abs(whole - centres) / 24; most = Math.max(most, whole - harmonic(before, m));
      assert.ok(Math.abs(whole - centres) < 0.06, `turn ${n / per}, harmonic ${m}: whole orbits ${whole}, guiding centres ${centres}`);
    }
  }
  assert.ok(off < 0.025, `${off} on average`);
  assert.ok(most > 0.3, 'and the bunch has wound up');
  b.drop();
});

await test('Kirchhoff’s vortex: a tall, sharp-edged oval turns as a whole, at ζab/(a + b)²', () => {
  const p = P({ ...STILL, current: 0.01, edge: 1, width: 1, length: 0.004, height: 20 }), b = new Model.Beam().inject(C4, p);
  const a = 2, l = 2 * 0.004 * TAU * 100, volume = 5 ** 1.5 * (a / 2) * (l / 2) * 20, strength = volume * Model.turnRate(C4, Model.chargeShare(C4, 1, p));
  // as tall as it is, its particles drift round each other as 2D vortices do, Γ/(2πr), Γ = 2√π·strength/height
  const zeta = (2 * Math.sqrt(Math.PI) * strength) / 20 / (Math.PI * a * l), want = (zeta * a * l) / (a + l) ** 2;
  const lean = () => { // the direction of its long axis
    const q = b.particles, n = q.length / 2; let xx = 0, yy = 0, xy = 0, mx = 0, my = 0;
    for (let i = 0; i < n; i++) { mx += q[2 * i] / n; my += q[2 * i + 1] / n; }
    for (let i = 0; i < n; i++) { const u = q[2 * i] - mx, v = q[2 * i + 1] - my; xx += u * u; yy += v * v; xy += u * v; }
    return Math.atan2(2 * xy, xx - yy) / 2;
  };
  let turned = 0, last = lean(); const T = 1.5 / want;
  for (let i = 0; i < 40; i++) { b.run(1, p, T / 40, 0.1); const t = lean(); let d = t - last; d -= Math.PI * Math.round(d / Math.PI); turned += d; last = t; }
  near(Math.abs(turned) / T, want, 0.05, 'rad/s');
  b.drop();
});

await test('without charge nothing turns: every particle keeps its place in the turn, and the bunch gets narrower as its orbit grows', () => {
  const p = P({ current: 0, edge: 0, climb: 0.5, grow: 3 }), b = new Model.Beam().inject(C4, p),
    before = angles(Float64Array.from(b.particles), b.state.orbit), s0 = b.state;
  b.run(1, p, 1);
  const s1 = b.state, after = angles(b.particles, s1.orbit);
  near(s1.orbit, 3 * s0.orbit, 1e-6, 'the last orbit');
  assert.ok(before.every((a, i) => Math.abs(a - after[i]) < 1e-5), 'angles');
  // R² grows alike for all, so two orbits a distance apart come closer as 1/R
  let d0 = 0, d1 = 0; const q = b.particles;
  for (let i = 0; i < q.length; i += 2) if (Math.abs(after[i / 2]) < 0.05) { const r = Math.hypot(s1.orbit + q[i], q[i + 1]);
    d1 += Math.abs(r - s1.orbit); d0++; }
  assert.ok(d1 / d0 < (1.1 * p.width * Math.sqrt(2 / Math.PI)) / 3, `${d1 / d0} mm from the orbit, on average`);
  b.drop();
});

await test('a round bunch is steady: it keeps its size for 20 s', () => {
  const p = P({ ...STILL, width: 12, length: 12 / (TAU * 100), edge: 0.3 }), b = new Model.Beam().inject(C4, p);
  b.run(0.8, p, 1); const a = b.state; b.run(0.8, p, 19); const z = b.state;
  near((z.spreadX + z.spreadY) / (a.spreadX + a.spreadY), 1, 0.03, 'spread');
  near(z.spreadX, z.spreadY, 0.08, 'round');
  b.drop();
});

await test('a long thin bunch breaks up into beads, which merge until few are left', () => {
  const p = { ...P(PRESETS.find((q) => q.name.startsWith('Beads')).p), grow: 1, climb: 0.05 }, b = new Model.Beam().inject(C4, p);
  const beads = () => { // the peaks along the orbit, over a third of the tallest, with a dip of a half between two
    const h = new Float64Array(120), q = b.particles, R = b.state.orbit;
    for (const a of angles(q, R)) { const k = Math.floor((a * R) / 3 + 60); if (k >= 0 && k < 120) h[k]++; }
    const g = h.map((v, i) => (h[i - 1] ?? 0) + 2 * v + (h[i + 1] ?? 0)), top = Math.max(...g); let n = 0, low = 0, high = 0;
    for (const v of g) {
      if (high) { high = Math.max(high, v); if (v < high / 2) { n++; high = 0; low = v; } } // down the far side: counted
      else { low = Math.min(low, v); if (v > top / 3 && v > 2 * low) high = v; }
    }
    return n;
  };
  assert.equal(beads(), 1);
  let most = 0; for (let i = 0; i < 40; i++) { b.run(0.7, p, 0.02); most = Math.max(most, beads()); }
  assert.ok(most >= 4, `at most ${most} beads`);
  b.run(0.7, p, 6);
  assert.ok(beads() <= most / 2, `${beads()} beads in the end, of ${most}`);
  b.drop();
});

await test('the charge: no more than the machine’s limit, whatever is asked of it; twice the frequency takes half the share for the same turning', () => {
  for (const f of [27.5, 262, 4186]) for (const o of [{}, { width: 1, length: 0.004, height: 2 }]) {
    assert.ok(Model.chargeShare(f, 1, P({ ...o, current: 0.4 })) < 0.4);
  }
  near(Model.turnRate(1000, Model.chargeShare(1000, 0.5, P())), Model.turnRate(2000, Model.chargeShare(2000, 0.5, P())), 0.05, 'the same turning an octave up');
  assert.ok(Model.chargeShare(262, 1, P()) > Model.chargeShare(262, 0.5, P()));
});

await test('high harmonics of the RF slow down a long bunch’s ends: with the voltage’s crest on its middle, the head and tail fall behind onto smaller orbits', () => {
  const outOf = (harmonic) => { // how far out those 0.35 rad from the middle are, mm
    const p = P({ current: 0, harmonic, length: 0.05, edge: 0, climb: 0.5, grow: 2 }), b = new Model.Beam().inject(C4, p); b.run(1, p, 0.6);
    const q = b.particles, R = b.state.orbit; let e = 0, n = 0;
    angles(q, R).forEach((a, i) => { if (Math.abs(Math.abs(a) - 0.35) < 0.05) { e += Math.hypot(R + q[2 * i], q[2 * i + 1]) - R; n++; } });
    b.drop(); return e / n;
  };
  const R0 = Model.firstOrbit(C4), want = (h) => Math.sqrt(R0 * R0 * (1 + 3 * Math.cos(h * 0.35))) - 2 * R0; // R² grows by cos(hθ) of the crest's
  for (const h of ['1', '2', '4']) assert.ok(Math.abs(outOf(h) - want(+h)) < 3.5, `harmonic ${h}: ${outOf(h)} mm, want ${want(+h)}`);
});

console.log('the cups');
await test('what the cups hear is the particles going by: each harmonic is the sum over them, as the cup’s width, its response and its capacitor weigh it', () => {
  const p = P({ probe: 6, spacing: 20, slit: 24, swirl: 3, cutoff: 300 }), f = keyFreq(57), b = new Model.Beam().inject(f, p); b.run(0.7, p, 0.3);
  const q = Float64Array.from(b.particles), s = b.state, n = q.length / 2, wave = Float64Array.from(b.pulse(p, f)), N = Model.PAIRS;
  for (const [c, off] of [[0, -10], [1, 10]]) for (const m of [1, 3, 8, 20, 40]) {
    let re = 0, im = 0, sum = 0;
    for (let i = 0; i < n; i++) {
      const u = (Math.hypot(s.orbit + q[2 * i], q[2 * i + 1]) - s.orbit - s.mid - 6 - off) / (24 * 0.9239),
        g = Math.max(0, 1 - u * u) ** 2, a = Math.atan2(q[2 * i + 1], s.orbit + q[2 * i]);
      re += g * Math.cos(m * a); im += g * Math.sin(m * a); sum += g;
    }
    const own = (m * 3) / s.orbit, late = TAU * m * f * 20e-6; // the particles' own circles, and the cup's response
    const want = ((2 * Math.hypot(re, im)) / (sum + 0.12 * n)) * Math.exp(-(own ** 2 + late ** 2) / 2) * ((m * f) / Math.hypot(m * f, 300));
    let wr = 0, wi = 0;
    for (let i = 0; i < N; i++) { wr += wave[2 * i + c] * Math.cos((TAU * m * i) / N); wi += wave[2 * i + c] * Math.sin((TAU * m * i) / N); }
    assert.ok(Math.abs((2 * Math.hypot(wr, wi)) / N - want) < 0.004, `cup ${c}, harmonic ${m}: ${(2 * Math.hypot(wr, wi)) / N} against ${want}`);
  }
  b.drop();
});

console.log('engine');
await test('each key sounds its pitch, A0 to C8, and nothing but its harmonics', () => {
  for (const key of [21, 40, 60, 84, 108]) {
    const f = keyFreq(key), [x] = note(key, P(), 1.2), a = at(0.7), b = a + Math.round(Math.round(0.4 * f) * (FS / f));
    const own = tone(x, f, a, b), between = tone(x, 1.5 * f, a, b);
    assert.ok(own > 1e-4, `key ${key}: ${own}`);
    assert.ok(between < 0.003 * Math.max(own, tone(x, 2 * f, a, b)), `key ${key} between harmonics: ${between} of ${own}`);
    assert.ok(tone(x, f * 2 ** (30 / 1200), a, at(1.15)) < 0.9 * tone(x, f, a, at(1.15)) || f < 100, `key ${key} is in tune`);
  }
});

await test('the engine plays its model: the harmonics of a held note are those of the same beam’s pulse', () => {
  const key = 57, f = keyFreq(key), p = P({ edge: 0, spacing: 0, lifetime: 600 }),
    [x] = note(key, p, 2.4), b = new Model.Beam().inject(f, p); b.run(0.7, p, 2.2);
  const wave = b.pulse(p, f), N = Model.PAIRS, mine = (m) => { let c = 0, s = 0;
    for (let i = 0; i < N; i++) { c += wave[2 * i] * Math.cos((TAU * m * i) / N); s += wave[2 * i] * Math.sin((TAU * m * i) / N); } return Math.hypot(c, s); };
  const heard = (m) => tone(x, m * f, at(2), at(2.35));
  for (const m of [2, 4, 8, 12]) assert.ok(Math.abs(db(heard(m) / heard(1)) - db(mine(m) / mine(1))) < 1, `harmonic ${m}: ${db(heard(m) / heard(1))} dB against ${db(mine(m) / mine(1))}`);
  b.drop();
});

const bright = (x, f, t) => { let a = 0, b = 0;
  for (let m = 1; m * f < 9000; m++) { const v = tone(x, m * f, at(t), at(t + 0.1)) ** 2; a += v; b += v * m * f; } return b / a; };
await test('a note opens up as its bunch winds up, sooner the harder it is struck; with no charge it stays as it began', () => {
  const f = keyFreq(60), run = (o, v) => note(60, P(o), 2.2, v)[0];
  const soft = run({}, 0.3), hard = run({}, 1), none = run({ current: 0 }, 1);
  assert.ok(bright(hard, f, 2) > 1.7 * bright(hard, f, 0.01), `hard: ${bright(hard, f, 0.01)} to ${bright(hard, f, 2)} Hz`);
  assert.ok(bright(hard, f, 0.2) > 1.1 * bright(soft, f, 0.2), `at 0.2 s: soft ${bright(soft, f, 0.2)}, hard ${bright(hard, f, 0.2)} Hz`);
  near(bright(none, f, 2), bright(none, f, 0.01), 0.1, 'no charge');
});

await test('Strike: the level goes as the charge, the velocity to the 1.5', () => {
  const level = (v) => rms(note(60, P({ current: 0 }), 0.5, v)[0], 0.1, 0.4);
  near(level(1) / level(0.5), 2 ** 1.5, 0.01, 'twice as fast');
});

await test('Press: aftertouch adds beam, and a note’s own pressure (MPE) sets the level it holds at, whatever the strike', () => {
  const own = (v, p) => rms(note(60, P(), 2.4, v, [[0.05, (e) => e.handle({ type: 'pressure', key: 60, value: p, own: true })]])[0], 1.9, 2.3);
  assert.ok(Math.abs(db(own(0.3, 0.7) / own(1, 0.7))) < 1.5, `soft and hard strikes under the same press: ${db(own(0.3, 0.7) / own(1, 0.7))} dB`);
  assert.ok(db(own(0.7, 1) / own(0.7, 0.3)) > 8, 'a harder press holds it louder');
  const plain = rms(note(60, P(), 2, 0.5)[0], 1.5, 1.9),
    leant = rms(note(60, P(), 2, 0.5, [[0.5, (e) => e.handle({ type: 'pressure', key: 60, value: 1 })]])[0], 1.5, 1.9);
  assert.ok(db(leant / plain) > 6, `${db(leant / plain)} dB`);
});

await test('a held note holds: 12 s on, it is as loud and as bright as when its climb was done', () => {
  const f = keyFreq(60), x = note(60, P({ lifetime: 600, climb: 0.5 }), 12.5)[0];
  assert.ok(Math.abs(db(rms(x, 12, 12.4) / rms(x, 3, 3.4))) < 1, `${db(rms(x, 12, 12.4) / rms(x, 3, 3.4))} dB`);
  near(bright(x, f, 12), bright(x, f, 3), 0.2, 'centroid');
});

await test('the beam’s lifetime: an uncharged beam’s level falls by e in it', () => {
  const x = note(60, P({ current: 0, lifetime: 0.5, grow: 1 }), 1.3)[0];
  near(Math.log(rms(x, 0.2, 0.4) / rms(x, 0.9, 1.1)), 0.7 / 0.5, 0.02, 'e-folds in 0.7 s');
});

await test('the key’s end: the septum takes the beam out in the extraction time, sooner after a fast lift; the pedal keeps it circling', () => {
  const end = (o, v) => { const x = note(60, P({ extract: 0.3, ...o }), 3, 0.7, [[1, (e) => e.noteOff(60, v)]])[0];
    let i = x.length - 1; while (i > 0 && Math.abs(x[i]) < 1e-5) i--; return i / FS - 1; };
  const mid = end({}, -1), fast = end({}, 1), slow = end({}, 0);
  assert.ok(mid > 0.15 && mid < 0.36, `${mid} s`);
  assert.ok(fast < 0.5 * mid && slow > 2.5 * mid, `fast ${fast}, slow ${slow} s`);
  const held = render(P(), 2.5, [[0, (e) => e.setSustain(true)], [0.01, (e) => e.noteOn(60, 0.7)],
    [0.1, (e) => e.noteOff(60)], [1.5, (e) => e.setSustain(false)]])[0];
  assert.ok(rms(held, 1.2, 1.4) > 1e-3 && rms(held, 2.2, 2.4) < 1e-6);
});

await test('bends: the wheel two semitones, a note’s own up to 48, and its probe under its slide', () => {
  const f = keyFreq(60), bent = (m, r) => { const x = note(60, P(), 1, 0.7, [[0.2, (e) => e.handle(m)]])[0];
    return tone(x, f * r, at(0.6), at(0.9)) / tone(x, f, at(0.6), at(0.9)); };
  assert.ok(bent({ type: 'bend', value: 1 }, 2 ** (2 / 12)) > 50);
  assert.ok(bent({ type: 'noteBend', key: 60, value: 1.5 }, 1.5) > 50);
  const apart = (x, y) => { const d = x.map((v, i) => v - y[i]); return rms(d, 0.6, 0.9) / rms(y, 0.6, 0.9); };
  const mid = note(60, P(), 1)[0], out = note(60, P(), 1, 0.7, [[0.2, (e) => e.handle({ type: 'slide', key: 60, value: 40 })]])[0],
    set = note(60, P({ probe: 40 }), 1)[0];
  assert.ok(apart(set, mid) > 0.3, `out of the core it is another tone: ${apart(set, mid)}`);
  assert.ok(apart(out, set) < 0.05, `the slide is the Probe position: ${apart(out, set)}`);
});

await test('a sharp oval keeps turning: its upper harmonics swing for as long as it is held, a smooth bunch’s hardly', () => {
  const f = keyFreq(48), swing = (o) => { const x = note(48, P(o), 5, 0.8)[0]; let lo = Infinity, hi = 0;
    for (let t = 2.5; t < 4.9; t += 0.02) { const v = tone(x, 14 * f, at(t), at(t) + Math.round((6 * FS) / f));
      lo = Math.min(lo, v); hi = Math.max(hi, v); } return db(hi / lo); };
  const sharp = swing(PRESETS.find((q) => q.name.startsWith('A sharp oval')).p), smooth = swing({ edge: 0, width: 16 });
  assert.ok(sharp > 6, `sharp: ${sharp} dB`);
  assert.ok(smooth < 3, `smooth: ${smooth} dB`);
});

await test('nothing clicks: a key struck again, a chord past the last voice, and settings moved under a held note stay within the wave’s own slopes', () => {
  const slope = (x, a, b) => { let m = 0; for (let i = at(a) + 1; i < at(b); i++) m = Math.max(m, Math.abs(x[i] - x[i - 1])); return m; };
  const soft = { length: 0.1, width: 20, grow: 1, climb: 0.05, current: 0, swirl: 6 }; // a wave with no edges of its own
  const plain = slope(note(60, P(soft), 1)[0], 0.1, 0.9);
  const again = note(60, P(soft), 1, 0.7, [[0.5, (e) => e.noteOn(60, 0.7)]])[0],
    moved = note(60, P(soft), 1, 0.7, [[0.5, (e) => e.setParams(P({ ...soft, probe: 20, slit: 10 }))]])[0];
  assert.ok(slope(again, 0.1, 0.9) < 2.2 * plain, `struck again: ${slope(again, 0.1, 0.9)} of ${plain}`);
  assert.ok(slope(moved, 0.1, 0.9) < 2.2 * plain, `settings moved: ${slope(moved, 0.1, 0.9)} of ${plain}`);
});

await test('Quality: High keeps 16 beams circling, Medium 10 and Low 6, and a note alone stays the note it was', () => {
  for (const [q, n] of [['high', 16], ['medium', 10], ['low', 6]]) {
    const e = new CyclotronEngine(FS), L = new Float32Array(128), R = new Float32Array(128); e.setQuality(q); e.setParams(P());
    for (let k = 0; k < 20; k++) { e.noteOn(40 + k, 0.5); for (let i = 0; i < 20; i++) e.process(L, R, 128); }
    for (let i = 0; i < 200; i++) e.process(L, R, 128);
    assert.equal(e.voiceCount(), n, q);
  }
  const f = keyFreq(60), of = (q) => render(P(), 2, [[0, (e) => e.noteOn(60, 0.7)]], { quality: q })[0], hi = of('high');
  for (const q of ['medium', 'low']) { const x = of(q); assert.ok(Math.abs(db(rms(x, 1.5, 1.9) / rms(hi, 1.5, 1.9))) < 1);
    near(bright(x, f, 1.7), bright(hi, f, 1.7), 0.2, `${q}: centroid`); }
});

await test('every preset plays at every end of the keyboard, soft and hard, with no number lost', () => {
  for (const q of PRESETS) for (const key of [21, 64, 108]) {
    const [L, R] = note(key, P(q.p), 0.5, key === 64 ? 1 : 0.3);
    assert.ok(L.every(Number.isFinite) && R.every(Number.isFinite), `${q.name}, key ${key}`);
    assert.ok(rms(L, 0.1, 0.5) > 1e-5, `${q.name}, key ${key} is silent`);
  }
});

if (!process.env.CI) await test('ten notes at once take less than half a core', () => {
  const e = new CyclotronEngine(FS), L = new Float32Array(128), R = new Float32Array(128); e.setParams(P());
  for (let i = 0; i < 400; i++) e.process(L, R, 128);
  for (const k of [48, 52, 55, 59, 60, 64, 67, 71, 72, 76]) e.noteOn(k, 0.8);
  const t = performance.now(); for (let i = 0; i < (2 * FS) / 128; i++) e.process(L, R, 128);
  const share = (performance.now() - t) / 2000;
  assert.ok(share < 0.5, `${(100 * share).toFixed(0)} %`);
});

done();
