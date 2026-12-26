// tess-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, number, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './tess-instrument.js';
import { wasmModel } from './tess-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 69;

const SECTOR = 27.4 * 86400; // s: TESS watches each strip of sky for two of its 13.7-day orbits
const CADENCE = 120;         // s: the two-minute cadence of its target stars
const DETECT = 7.3;          // the signal-to-noise a candidate needs (TESS's pipeline uses 7.1 σ)

const planets = new Map();   // key → when it started, for the slow-motion transits
let sustain = false;
const now = () => performance.now() / 1000;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; if (!planets.has(key)) planets.set(key, { t0: now(), held: true }); else planets.get(key).held = true; update(); },
  onNoteOff: (key) => { const p = planets.get(key); if (p) { p.held = false; if (!sustain) planets.delete(key); } },
  onSustain: (on) => { sustain = on; if (!on) for (const [k, p] of planets) if (!p.held) planets.delete(k); },
  onPanic: () => planets.clear(),
  onParam: () => update(),
});

const sig = (v, d = 3) => Number(v.toPrecision(d)).toLocaleString('en-US', { maximumSignificantDigits: d });
const fmtTime = (s) => (s < 3600 ? `${sig(s / 60)} min` : s < 2 * 86400 ? `${sig(s / 3600)} h` : `${sig(s / 86400)} d`);
const fmtDepth = (d) => (d >= 0.01 ? `${sig(d * 100)} %` : `${sig(d * 1e6)} ppm`);

// A star's colour from its temperature (a blackbody's, roughly, as the eye sees it).
function starColour(t) {
  const stops = [[3000, [255, 170, 110]], [4000, [255, 200, 150]], [5000, [255, 228, 200]], [5800, [255, 244, 232]], [7000, [222, 230, 255]]];
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  const [t0, a] = stops[i], [t1, b] = stops[i + 1], f = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
  return a.map((c, j) => Math.round(c + f * (b[j] - c)));
}

// A seeded generator, so the simulated sector stays put until something changes.
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function gauss(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

const YEAR = 1500; // points round the year, as the strip under the light curve draws it
let curve = null; // the focus key's transit: model and a simulated sector of TESS data

function update() {
  const P = shell.P, o = model.orbit(focus, P);
  // the light curve's harmonics: the note's, as loud as the model says
  const H = Math.max(1, Math.min(400, Math.floor(20000 / o.freq)));
  const c = model.harmonics(focus, P, H), top = Math.max(1e-30, ...c.slice(1).map(Math.abs));
  const markers = [];
  for (let n = 1; n <= H; n++) if (Math.abs(c[n]) > 1e-3 * top) markers.push({ f: n * o.freq, alpha: 0.25 + 0.65 * Math.sqrt(Math.abs(c[n]) / top) });
  spectrum.set(o.freq, markers);

  // a sector of two-minute data folded on the planet's year, around the transit
  const w = o.phiT > 0 ? Math.min(0.5, 2.2 * o.phiT) : 0.05;
  const span = 2 * w * o.period;                       // s on screen
  const transits = Math.max(1, Math.floor(SECTOR / o.period));
  const total = transits * span / CADENCE;              // two-minute points on screen
  const sigma = model.noise(P.tmag, CADENCE);
  const shown = Math.max(1, Math.min(2500, Math.round(total)));
  const binned = sigma / Math.sqrt(Math.max(1, total / shown));
  const r = rng(focus * 7919 + Math.round(P.tmag * 10) + Math.round(P.impact * 1000));
  const pts = [];
  for (let i = 0; i < shown; i++) pts.push((r() * 2 - 1) * w);
  const dips = model.dips(focus, P, pts);
  const data = pts.map((f, i) => [f, -dips[i] + (P.noise ? binned * gauss(r) : 0)]);
  const line = [];
  for (let i = 0; i <= 400; i++) line.push(-w + (2 * w * i) / 400);
  const model1 = model.dips(focus, P, line);
  // the matched filter's signal-to-noise over the sector: √(Σ δ²) / σ over the points in transit
  let snr = 0;
  if (o.phiT > 0) {
    const inT = Array.from({ length: 200 }, (_, i) => -o.phiT + (2 * o.phiT * (i + 0.5)) / 200);
    const d = model.dips(focus, P, inT), mean2 = d.reduce((s, x) => s + x * x, 0) / d.length;
    snr = Math.sqrt(transits * (2 * o.phiT * o.period / CADENCE) * mean2) / sigma;
  }
  // the whole year, drawn to scale under it: the transit's share of it is the pulse's width
  const year = model.dips(focus, P, Array.from({ length: YEAR + 1 }, (_, i) => i / YEAR - 0.5));
  curve = { o, w, data, line, model1, year, snr, transits, spread: P.noise ? binned : 0 };
  $('#focus-name').textContent = noteName(focus);
  $('#lc-read').textContent = o.phiT > 0
    ? `year ${fmtTime(o.period)} · depth ${fmtDepth(o.depth)} · transit ${fmtTime(2 * o.phiT * o.period)} · a = ${sig(o.aR)} R★`
    : `year ${fmtTime(o.period)} · the planet misses the star`;
  $('#lc-snr').textContent = o.phiT > 0
    ? (o.period <= SECTOR ? `${transits} transit${transits > 1 ? 's' : ''} in a sector` : `a sector catches one transit ${sig((100 * SECTOR) / o.period, 2)} % of the time`)
      + ` · signal-to-noise ${sig(snr, 2)}: ${snr >= DETECT ? (o.period <= SECTOR ? 'TESS finds it' : 'then TESS sees it') : 'lost in the noise'}`
    : '';
  $('#star-read').textContent = `u₁ = ${o.u1.toFixed(2)}, u₂ = ${o.u2.toFixed(2)} · Rp/R★ = ${sig(o.k)} · speed-up ${sig(o.speedup, 2)}×`;
}

// The star and its planets: the limb-darkened disc, and each sounding key's planet crossing it
// on its chord, slowed down (the A4 planet goes round in four seconds).
const transitHands = handles(shell, $('#transit'));
animate(() => {
  const { ctx, w, h } = fit($('#transit'));
  ctx.clearRect(0, 0, w, h);
  transitHands.begin(ctx);
  if (!curve) return;
  const P = shell.P, o = curve.o, R = Math.min(w / 4.6, h / 2.6), cx = w / 2, cy = h / 2;
  const [cr, cg, cb] = starColour(P.teff);
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
  for (let i = 0; i <= 12; i++) {
    const r = Math.min(0.999, i / 12), m = 1 - Math.sqrt(1 - r * r), I = Math.max(0, 1 - o.u1 * m - o.u2 * m * m);
    g.addColorStop(r, `rgb(${Math.round(cr * I)}, ${Math.round(cg * I)}, ${Math.round(cb * I)})`);
  }
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.fill();
  // the chord every planet crosses on (one impact parameter for the keyboard)
  const yb = cy + o.b * R, rp = Math.max(1.5, o.k * R);
  ctx.strokeStyle = css('--grid'); ctx.setLineDash([4, 5]);
  ctx.beginPath(); ctx.moveTo(0, yb); ctx.lineTo(w, yb); ctx.stroke(); ctx.setLineDash([]);
  // the planet at mid-transit, by its edge; the chord, by its left
  ctx.globalAlpha = 0.6; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(cx, yb, rp, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  transitHands.handle({ x: cx - 1.6 * R, y: yb, params: ['impact'], cursor: 'ns-resize', set: (x, y) => ({ impact: (y - cy) / R / (1 + o.k) }) });
  transitHands.handle({ x: cx + rp, y: yb, params: ['planetRadius'], cursor: 'ew-resize', set: (x) => ({ planetRadius: (P.planetRadius * (x - cx)) / (o.k * R) }) });
  const t = now();
  for (const [key, p] of planets) {
    const q = model.orbit(key, P);
    const rate = Math.min(q.freq / 440, 4) / 4;               // years a second, slowed
    const th = 2 * Math.PI * ((t - p.t0) * rate - 0.12);
    if (Math.cos(th) <= 0) continue;                         // behind the star
    const x = cx + q.aR * Math.sin(th) * R, y = cy + q.aR * q.cosi * Math.cos(th) * R;
    if (x < -rp || x > w + rp) continue;
    ctx.fillStyle = '#05070c'; ctx.strokeStyle = css('--accent');
    ctx.beginPath(); ctx.arc(x, y, Math.max(2, q.k * R), 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    say(ctx, { basic: noteName(key), advanced: noteName(key) }, x, y - Math.max(2, q.k * R) - 5, { align: 'center' });
  }
  const muted = { color: css('--muted') }, rate = Math.min(o.freq / 440, 4) / 4;
  say(ctx, { basic: planets.size ? 'the planet hides a little of the star' : 'play a key to start a planet across it', advanced: `the planet is ${number(Number(o.k.toPrecision(3)))} of the star’s radius, crossing ${number(Number(o.b.toFixed(2)))} R★ from its middle` }, 6, 14, muted);
  say(ctx, { advanced: `1 s here is ${number(Number((rate * o.period / 86400).toPrecision(2)))} days · u₁ ${o.u1.toFixed(2)}, u₂ ${o.u2.toFixed(2)}` }, 6, h - 7, muted);
  scaleBar(ctx, w - 100, h - 10, 1 / R, 'R★', { want: 80 });
}, $('#transit'));

const curveTools = viewTools($('#lightcurve'), { time: { label: 'Time', options: { hours: 'Hours', phase: 'Phase' } }, points: { label: 'Points', options: { on: 'On', off: 'Off' }, title: 'TESS’s two-minute points, with the star’s photon noise' } });
// The light curve: the focus key's transit as the model has it (the line), and a sector of TESS's
// two-minute points folded on the planet's year, with the star's photon noise.
animate(() => {
  const { ctx, w, h } = fit($('#lightcurve'));
  ctx.clearRect(0, 0, w, h);
  if (!curve) return;
  const { o, w: half, data, line, model1, year, spread } = curve;
  const adv = viewLevel() === 2, foot = Math.min(adv ? 78 : 62, 0.4 * h), upper = h - foot;
  const depth = Math.max(o.depth, 1e-6);
  const lo = -depth * 1.25 - Math.min(spread * 2, depth * 2), hi = depth * 0.35 + Math.min(spread * 2, depth * 2);
  const phase = adv && curveTools.time === 'phase', wide = phase ? 1 : o.period / 3600, small = o.depth < 0.01, times = small ? 1e6 : 100;
  const F = frame(ctx, w, upper, {
    x: { lo: -half * wide, hi: half * wide, name: phase ? 'phase, in years of the planet' : 'time from mid-transit', short: phase ? 'phase' : 'time', unit: phase ? '' : 'h', words: ['before', 'after'] },
    y: { lo: lo * times, hi: hi * times, name: 'change in brightness', short: 'brightness', unit: small ? 'ppm' : '%', words: ['dimmer', 'brighter'] },
  });
  const X = (f) => F.X(f * wide), Y = (v) => F.Y(v * times), { l: x0, r: x1, t: y0, b: y1 } = F.box;
  ctx.fillStyle = css('--accent-2'); ctx.globalAlpha = 0.5;
  if (!adv || curveTools.points === 'on') for (const [f, v] of data) { const yy = Y(v); if (yy >= y0 && yy <= y1) ctx.fillRect(X(f) - 1, yy - 1, 2, 2); }
  ctx.globalAlpha = 1; ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2; ctx.beginPath();
  line.forEach((f, i) => { const yy = Y(-model1[i]); if (i) ctx.lineTo(X(f), yy); else ctx.moveTo(X(f), yy); });
  ctx.stroke(); ctx.lineWidth = 1;
  if (o.phiT > 0) say(ctx, { basic: 'the planet in front', advanced: `depth ${fmtDepth(o.depth)}` }, X(0), Y(-o.depth) + 16, { align: 'center' });
  F.read();
  // one year of the planet, to scale: the same dip, as wide as it is for this key
  const B = frame(ctx, w, foot, { top: upper, x: { lo: -0.5, hi: 0.5, ticks: [-0.5, -0.25, 0, 0.25, 0.5], name: 'one year of the planet', words: ['one whole year of the planet', null] }, y: { lo: 1, hi: 0, ticks: [], name: 'dip' } });
  const s0 = B.box.t + 4, strip = B.box.b - s0, S = B.X;
  ctx.fillStyle = css('--accent-2'); ctx.globalAlpha = 0.14; ctx.fillRect(S(-half), s0 - 4, S(half) - S(-half), strip + 6);
  ctx.strokeStyle = css('--grid'); ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.moveTo(X(-half), y1); ctx.lineTo(S(-half), s0 - 4); ctx.moveTo(X(half), y1); ctx.lineTo(S(half), s0 - 4); ctx.stroke();
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.5; ctx.beginPath();
  year.forEach((d, i) => { const yy = s0 + (d / depth) * (strip - 4); if (i) ctx.lineTo(S(i / YEAR - 0.5), yy); else ctx.moveTo(S(-0.5), yy); });
  ctx.stroke(); ctx.lineWidth = 1;
  say(ctx, { basic: o.phiT > 0 ? null : 'this planet misses the star', advanced: o.phiT > 0 ? `${sig(200 * o.phiT, 2)} % of it in transit` : 'no transit' }, x1 - 4, s0 + strip - 6, { align: 'right', color: css('--muted') });
}, $('#lightcurve'));

update();
