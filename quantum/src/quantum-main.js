// quantum-main.js — the page: wires the shell to the engine and draws the views.
// The packet of each note is computed here (noteData: makePacket, ~1 ms) and sent with the
// noteOn, so the worklet never does setup work.

import { createShell, noteName, toast } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { colourKey, frame, number, onViews, say, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT, fMax as fMaxAt } from './quantum-instrument.js';
import { WELLS, density } from './quantum-waves.js';
import { wasmModel } from './quantum-wasm.js';

// The packets (for the engine and the views) and the views' eigenfunctions come from the
// engine's model: the same C++, built as WebAssembly.
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'), { before: () => ensure() });
new SpectrogramView($('#spectrogram'), { spectrum });
const LIVE_ONLY = new Set(['volume', 'room', 'velocity', 'T1', 'release']); // these don't change the views

let focus = 57, pk = null, onsetAt = null, dirty = true, dephDirty = true, warned = false;
// A key whose revival the tempo lock cannot put on the beat (the n̄ it needs is outside the
// well's range) keeps its pitch; say so, once per setting.
function offBeat(p) {
  if (p.offBeat && !warned) { warned = true; toast(`${noteName(p.key)}: its revival cannot land on the beat at this tempo (n̄ at the well’s limit); it plays in tune, off the beat.`); }
  return p;
}
const fMax = () => fMaxAt(shell?.audio?.ctx.sampleRate || 48000);
const now = () => (shell.audio ? shell.audio.ctx.currentTime : performance.now() / 1000);
const Tphi = () => (shell.P.dephase > 0 ? 1 / shell.P.dephase : Infinity);
const fmtT = (t) => (!Number.isFinite(t) ? '∞' : t < 1 ? `${(t * 1000).toFixed(0)} ms` : `${t.toFixed(t < 10 ? 2 : 1)} s`);

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  noteData: (key, vel, P, fs) => offBeat(model.makePacket(key, P, { fMax: fMaxAt(fs) })),
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { if (key !== focus) { focus = key; dirty = true; } onsetAt = now(); shell.keys.focus(key); },
  onParam: (id) => { if (id === 'dephase') dephDirty = true; else if (!LIVE_ONLY.has(id)) { dirty = true; warned = false; } },
});

// ---- the focused key's packet, its eigenfunctions, and time scales -------------
const carpet = { cv: $('#carpet'), W: 0, H: 0, G: null, img: null, off: null, done: 0, j0: 0, span: 1, ref: 1, lut: null };
let wellG = null, ac = null;
const carpetTools = viewTools($('#carpet'), { time: { label: 'Time in', options: { rev: 'T_rev', s: 's' } }, show: { label: 'Show', options: { revival: 'The revival', bounces: '8 bounces' } } }, { changed: (id) => { if (id === 'show') { dirty = true; } } });
const wellTools = viewTools($('#well'), { show: { label: 'Show', options: { density: '|ψ|²', real: 'Re ψ' } } }), acTools = viewTools($('#autocorr'), { to: { label: 'Up to', options: { all: 'Several T_rev', one: 'The first' } }, level: { label: 'Level', options: { linear: 'Linear', log: 'Log' } } }, { changed: (id) => { if (id === 'to') ac = null; } });
const fewBounces = () => viewLevel() === 2 && carpetTools.show === 'bounces', firstOnly = () => viewLevel() === 2 && acTools.to === 'one' && Number.isFinite(pk.Trev);
let drawnAt = viewLevel(); // (the level changes what these two span)
onViews(() => { if (viewLevel() !== drawnAt) { drawnAt = viewLevel(); dirty = true; } });
// Where the packet is, in each well: the quantity, its natural unit, and the plain words for its two ends.
const PLACES = {
  box: { name: 'position x', unit: 'well widths L', words: ['one wall', 'the other'] },
  harmonic: { name: 'position x', unit: '√(ħ/mω)', words: ['left', 'right'] },
  morse: { name: 'bond stretch x', unit: '1/a', words: ['squeezed', 'stretched'] },
  bouncer: { name: 'height z', unit: 'ℓ', words: ['the floor', 'up'] },
  hydrogen: { name: 'distance r', unit: 'a₀', words: ['the nucleus', 'far out'] },
};
const placeOf = (G) => { const d = G.ys[1] - G.ys[0]; return { ...(PLACES[pk.id] ?? { name: G.label, words: null }), lo: G.ys[0] - d / 2, hi: G.ys[G.ys.length - 1] + d / 2 }; };

function carpetSpan(p) {
  if (fewBounces()) return 8 * p.Tcl;
  if (!Number.isFinite(p.Trev)) return 1.5;
  const sr6 = p.Tsr / 6;
  return Math.min(12, Math.max(0.25, Number.isFinite(sr6) && sr6 < 8 * p.Trev ? 1.1 * sr6 : 1.1 * p.Trev));
}
// Strobe: one frame per classical period, slowly advancing in phase (4 apparent
// bounces per carpet), unless the carpet already resolves the motion.
function strobe(tau) {
  const T = pk.Tcl, step = carpet.span / Math.max(1, carpet.W);
  if (step < T / 10) return tau;
  return T * (Math.floor(tau / T) + ((4 * tau) / carpet.span) % 1);
}

function refresh() {
  dirty = false; dephDirty = true;
  pk = model.makePacket(focus, shell.P, { fMax: fMax() });
  $('#focus-name').textContent = noteName(focus);
  const rev = Number.isFinite(pk.Trev) ? `T_rev ${fmtT(pk.Trev)} = ${(pk.Trev / pk.Tcl).toFixed(0)} periods · collapse ${fmtT(pk.tColl)}` : 'no revivals: equally spaced levels never dephase';
  const sr = Number.isFinite(pk.Tsr) && pk.Tsr < 1e4 ? ` · T_sr ${fmtT(pk.Tsr)}` : '';
  // the tempo lock wanted an n̄ outside the well's range: the pitch is kept, the revival is not on the beat
  const beat = pk.offBeat ? ` · off the beat: T_rev = ${((pk.Trev * shell.P.bpm) / 60).toFixed(2)} beats (n̄ at its ${pk.nbar < 100 ? 'lowest' : 'highest'})` : '';
  $('#carpet-info').textContent = `n̄ ${pk.nbar.toFixed(pk.nbar < 20 ? 1 : 0)} · σₙ ${pk.sigma.toFixed(2)} · ${rev}${sr}${beat}`;
  $('#well-info').textContent = `${WELLS[pk.id].name} · levels ${pk.ns[0]}–${pk.ns[pk.ns.length - 1]}`;
  // spectrum markers: the strongest Bohr lines
  const top = [...pk.pairs].sort((a, b) => Math.abs(b.w) - Math.abs(a.w)).slice(0, 160), wm = Math.abs(top[0]?.w || 1);
  spectrum.set(pk.pitch, top.map((p) => ({ f: p.f, alpha: 0.12 + 0.6 * Math.sqrt(Math.abs(p.w) / wm) })));
  carpet.span = carpetSpan(pk); carpet.G = null; carpet.place = null; wellG = null; ac = null;
}

// ---- carpet ---------------------------------------------------------------------
function lut() {
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const a = hex(css('--card') || '#1a1a1e'), b = hex(css('--accent') || '#73e2b8'), out = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const u = i / 255, m = Math.min(1, u * 1.6), w = Math.max(0, (u - 0.62) / 0.38);
    for (let k = 0; k < 3; k++) out[3 * i + k] = (a[k] + (b[k] - a[k]) * m) * (1 - w) + 255 * w;
  }
  return out;
}
// Density reference: the packet in flight (a quarter and a half period after launch),
// so the launch spike at a turning point does not set the colour scale.
function densityRef(G) {
  let m = 0;
  for (const f of [0.25, 0.5]) { const d = density(pk, G, f * pk.Tcl); let x = 0; for (const v of d) x = Math.max(x, v); m += x / 2; }
  return m || 1;
}
// Image column c shows absolute column j0 + c, at time (j0 + c + ½)·span/W.
function carpetColumn(c, buf) {
  const t = strobe(((carpet.j0 + c + 0.5) * carpet.span) / carpet.W);
  density(pk, carpet.G, t, Tphi(), buf);
  const d = carpet.img.data, L = carpet.lut, H = carpet.H, W = carpet.W;
  for (let r = 0; r < H; r++) {
    const v = (0.5 * (buf[2 * r] + buf[2 * r + 1])) / carpet.ref, i = Math.min(255, Math.round(255 * Math.sqrt(Math.max(0, v))));
    const o = 4 * ((H - 1 - r) * W + c);
    d[o] = L[3 * i]; d[o + 1] = L[3 * i + 1]; d[o + 2] = L[3 * i + 2]; d[o + 3] = 255;
  }
}
function scrollCarpet(j0) { // keep what is still in view, recompute the rest
  const shift = j0 - carpet.j0, W = carpet.W, H = carpet.H, d = carpet.img.data;
  if (shift > 0 && shift < W) {
    for (let r = 0; r < H; r++) d.copyWithin(4 * r * W, 4 * (r * W + shift), 4 * (r * W + W));
    carpet.done = Math.max(0, carpet.done - shift);
  } else carpet.done = 0;
  carpet.j0 = j0;
}
function drawCarpet() {
  ensure();
  const cv = carpet.cv;
  if (cv.offsetParent === null || !pk) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const place = carpet.place ??= placeOf(model.waveGrid(pk, shell.P, 16)), few = fewBounces(), inRev = Number.isFinite(pk.Trev) && !few && (viewLevel() < 2 || carpetTools.time === 'rev');
  const t0 = (carpet.j0 * carpet.span) / Math.max(1, carpet.W), u = inRev ? pk.Trev : 1, ends = [t0 / u, (t0 + carpet.span) / u];
  const F = frame(ctx, w, h, { lines: false, x: { lo: ends[0], hi: ends[1], name: 'time since the strike', short: 'time', unit: inRev ? 'T_rev' : 's', words: ['the strike', 'later'], ...(inRev && ends[1] - ends[0] < 2 ? { ticks: fractions(...ends), format: fraction } : {}) }, y: place });
  const { l: padL, t: padT, r: right, b: floor } = F.box, pw = Math.max(10, right - padL), ph = Math.max(10, floor - padT);
  const W = Math.max(8, Math.min(560, Math.floor(pw))), H = Math.max(8, Math.min(220, Math.floor(ph)));
  if (!carpet.G || W !== carpet.W || H !== carpet.H || dephDirty) {
    if (!carpet.G || H !== carpet.H) carpet.G = model.waveGrid(pk, shell.P, 2 * H);
    carpet.W = W; carpet.H = H; carpet.done = 0; carpet.j0 = 0; dephDirty = false;
    carpet.img = new ImageData(W, H); carpet.lut = lut();
    carpet.off = carpet.off || document.createElement('canvas');
    carpet.off.width = W; carpet.off.height = H;
    carpet.ref = densityRef(carpet.G);
  }
  // scroll in steps of W/4 once "now" passes 85 % of the window
  const tau = onsetAt === null ? -1 : now() - onsetAt, colT = carpet.span / W;
  if (tau > 0 && tau < 600 && !few) {
    if (tau / colT > carpet.j0 + 0.85 * W) scrollCarpet(Math.floor((tau / colT - 0.6 * W) / (W / 4)) * Math.floor(W / 4));
  } else if (carpet.j0) scrollCarpet(0);
  const buf = new Float64Array(2 * H), began = performance.now();
  while (carpet.done < W && performance.now() - began < 6) carpetColumn(carpet.done++, buf);
  carpet.off.getContext('2d').putImageData(carpet.img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(carpet.off, padL, padT, pw, ph);
  const X = (t) => padL + ((t / colT - carpet.j0) / W) * pw;
  if (Number.isFinite(pk.Trev) && X(pk.Trev) - X(0) > 200) {
    const x = X(Math.max(1, Math.ceil(t0 / pk.Trev)) * pk.Trev);
    if (x < right) say(ctx, { basic: 'it comes back together here' }, x - 6, padT + 14, { align: 'right' });
  }
  if (tau >= 0 && tau < 600) {
    const x = X(tau);
    if (x >= padL && x <= padL + pw) { ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, floor); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  const L = carpet.lut;
  colourKey(ctx, right - 100, padT + 4, { at: (v) => { const i = 3 * Math.round(255 * Math.sqrt(v)); return `rgb(${L[i]} ${L[i + 1]} ${L[i + 2]})`; }, lo: 0, hi: 1, name: '|ψ|², of its peak' });
  F.read();
}
// The marks of a revival's fractions, where the packet is several smaller ones: the axis in units of T_rev.
const SPLITS = [[0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [1, '']];
const fractions = (lo, hi) => { const out = []; for (let m = Math.floor(lo); m <= hi; m++) for (const [f] of SPLITS) if (m + f >= lo && m + f <= hi) out.push(m + f); return out; };
const fraction = (v) => { const m = Math.floor(v + 1e-9), f = v - m, s = f < 1e-6 ? '' : (SPLITS.find(([g]) => Math.abs(g - f) < 1e-6)?.[1] ?? number(f)); return s ? `${m || ''}${s}` : `${m}`; };

// ---- the well: V(x), |ψ|² now, the levels and |cₙ|² --------------------------------
const wellBuf = { d: null };
const wellHands = handles(shell, $('#well'));
function drawWell() {
  ensure();
  const cv = $('#well');
  if (cv.offsetParent === null || !pk) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const ladder = Math.max(40, Math.min(110, 0.24 * w)), rows = Math.max(16, Math.min(400, Math.floor(w - ladder - (viewLevel() === 2 ? 64 : 34))));
  if (!wellG || wellG.ys.length !== rows) { wellG = model.waveGrid(pk, shell.P, rows); wellBuf.d = new Float64Array(rows); wellBuf.ref = densityRef(wellG); }
  wellHands.begin(ctx);
  // (a Morse well's depth, in these units, moves with the packet's height in it: held still as a share of the depth)
  const G = wellG, ys = G.ys, E0 = G.Erange[0], E1 = G.D ? wellHands.steady('top', G.Erange[1] / G.D) * G.D : G.Erange[1];
  // energies as frequencies, E/h: the pitch is the spacing of the levels
  const F = frame(ctx, w - ladder, h, { x: placeOf(G), y: { lo: E0 * pk.scale, hi: E1 * pk.scale, name: 'energy E/h', unit: 'Hz', words: ['low energy', 'high'] } });
  const { l: padL, r: right, t: top, b: floor } = F.box, pw = right - padL, ph = floor - top, X = (i) => padL + ((i + 0.5) / rows) * pw, Y = (E) => F.Y(E * pk.scale);
  // the potential
  ctx.strokeStyle = css('--muted'); ctx.lineWidth = 1.5; ctx.beginPath();
  for (let i = 0; i < rows; i++) { const y = Math.max(top, Math.min(floor, Y(G.V(ys[i])))); if (i) ctx.lineTo(X(i), y); else ctx.moveTo(X(i), y); }
  ctx.stroke();
  for (const wall of G.walls || []) { const i = (wall - ys[0]) / (ys[1] - ys[0]) - 0.5, x = X(i); ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, floor); ctx.stroke(); }
  ctx.lineWidth = 1;
  // levels between their turning points, faint by weight
  const cmax = Math.max(...pk.c.map((c) => c * c));
  for (let i = 0; i < pk.ns.length; i++) {
    const p = (pk.c[i] * pk.c[i]) / cmax;
    if (p < 0.01) continue;
    const [a, b] = G.turning(pk.E[i]), ia = (a - ys[0]) / (ys[1] - ys[0]), ib = (b - ys[0]) / (ys[1] - ys[0]);
    ctx.strokeStyle = css('--accent-2'); ctx.globalAlpha = 0.15 + 0.5 * p;
    ctx.beginPath(); ctx.moveTo(X(Math.max(0, ia)), Y(pk.E[i])); ctx.lineTo(X(Math.min(rows - 1, ib)), Y(pk.E[i])); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // |ψ|² now, strobed like the carpet
  const tau = onsetAt === null ? 0 : Math.max(0, now() - onsetAt);
  const real = viewLevel() === 2 && wellTools.show === 'real', d = (real ? realPart : density)(pk, G, strobe(Math.min(tau, 1e4)), Tphi(), wellBuf.d);
  const Ebar = pk.E[Math.min(pk.E.length - 1, Math.max(0, Math.round(pk.nbar) - pk.ns[0]))], base = Y(Ebar), amp = 0.42 * ph;
  ctx.beginPath(); ctx.moveTo(X(0), base);
  for (let i = 0; i < rows; i++) ctx.lineTo(X(i), Math.max(2, base - (amp * d[i]) / (real ? 2 * Math.sqrt(wellBuf.ref) : wellBuf.ref)));
  ctx.lineTo(X(rows - 1), base); ctx.closePath();
  ctx.fillStyle = css('--accent'); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = css('--accent'); ctx.stroke();
  say(ctx, { basic: 'where the particle may be', advanced: real ? 'Re ψ' : '|ψ|²' }, padL + pw / 2, Math.min(floor - 7, base + 18), { align: 'center', color: css('--accent') });
  if (G.D) wellHands.handle({ x: padL + pw - 10, y: Y(shell.P.eta * G.D), params: ['eta'], cursor: 'ns-resize', set: (_, y) => ({ eta: F.unY(y) / pk.scale / G.D }) });
  // ladder: the packet's levels, |cₙ|² as bars (its own, zoomed energy axis)
  const lx = padL + pw + 10, lw = Math.max(10, ladder - 4), nN = pk.ns.length, Ea = pk.E[0], Eb = pk.E[nN - 1];
  const LY = (E) => top + 12 + (ph - 12) * (1 - (Eb === Ea ? 0.5 : 0.04 + 0.92 * (E - Ea) / (Eb - Ea)));
  ctx.fillStyle = css('--accent');
  for (let i = 0; i < nN; i++) {
    const p = (pk.c[i] * pk.c[i]) / cmax, y = LY(pk.E[i]);
    ctx.globalAlpha = 0.25; ctx.fillRect(lx, y - 0.5, lw, 1);
    ctx.globalAlpha = 0.85; ctx.fillRect(lx, y - 1.5, Math.max(1, lw * p), 3);
  }
  ctx.globalAlpha = 1;
  const quiet = { color: css('--muted') };
  say(ctx, { basic: 'its tones', advanced: `n = ${pk.ns[nN - 1]}` }, lx, LY(Eb) - 6, quiet); say(ctx, { advanced: `n = ${pk.ns[0]}` }, lx, LY(Ea) + 13, quiet);
  say(ctx, { advanced: `|cₙ|², to ${number(cmax, 2)}` }, lx, h - 6, quiet);
  F.read();
}
// Re ψ, in the frame turning with the lowest level (pure dephasing leaves it no single value, so without it).
function realPart(p, G, t, _, out) {
  const w = 2 * Math.PI * p.scale;
  out.fill(0);
  for (let i = 0; i < p.ns.length; i++) { const a = p.c[i] * Math.cos(w * (p.E[i] - p.E[0]) * t), phi = G.phi[i]; for (let r = 0; r < out.length; r++) out[r] += a * phi[r]; }
  return out;
}

// ---- autocorrelation, with the revival fractions marked ------------------------------
const acHands = handles(shell, $('#autocorr'));
function computeAC(width) {
  const Trev = pk.Trev, fitted = !Number.isFinite(Trev) ? 1.5 : Math.max(2.25 * Trev, Number.isFinite(pk.Tsr) && pk.Tsr / 2 < 24 * Trev ? 0.55 * pk.Tsr : 0), span = firstOnly() ? 1.1 * Trev : acHands.steady('span', fitted);
  // A return lasts 1/(2πσ) of a period, so σ sets the step; then each column's highest sample is
  // refined to the top of its peak.
  const N = pk.ns.length, p = pk.c.map((c) => c * c), dt = Math.min(pk.Tcl / Math.max(8, 6 * pk.sigma), span / 2000), steps = Math.ceil(span / dt);
  const w = 2 * Math.PI * pk.scale, Tp = Tphi(), deph = Number.isFinite(Tp);
  const re = new Float64Array(N).fill(1), im = new Float64Array(N), cr = new Float64Array(N), ci = new Float64Array(N);
  for (let i = 0; i < N; i++) { const th = w * (pk.E[i] - pk.E[0]) * dt; cr[i] = Math.cos(th); ci[i] = -Math.sin(th); }
  const pure = new Float64Array(width), when = new Float64Array(width), mixed = deph ? new Float64Array(width) : null;
  const overlap = () => { let a = 0, b = 0; for (let i = 0; i < N; i++) { a += p[i] * re[i]; b += p[i] * im[i]; } return a * a + b * b; };
  const phases = (t) => { for (let i = 0; i < N; i++) { const th = w * (pk.E[i] - pk.E[0]) * t; re[i] = Math.cos(th); im[i] = -Math.sin(th); } };
  for (let s = 0; s <= steps; s++) {
    const t = s * dt, px = Math.min(width - 1, Math.floor((t / span) * width)), v = overlap();
    if (v > pure[px]) { pure[px] = v; when[px] = t; }
    for (let i = 0; i < N; i++) { const x = re[i], y = im[i]; re[i] = x * cr[i] - y * ci[i]; im[i] = x * ci[i] + y * cr[i]; }
  }
  for (let px = 0; px < width; px++) {
    const t0 = when[px];
    for (let j = -8; j <= 8; j++) {
      const t = Math.max(0, t0 + (j * dt) / 8);
      phases(t);
      const v = overlap();
      if (v > pure[px]) { pure[px] = v; when[px] = t; }
    }
    if (!deph) continue;
    // Tr ρ(0)ρ(t) = Σ p_m pₙ cos(ω_mn t) e^(−(m−n)²t/T_φ), where the coherent packet returns
    phases(when[px]);
    let sum = 0;
    for (let i = 0; i < N; i++) sum += p[i] * p[i];
    for (let k = 1; k < N; k++) {
      const D = Math.exp((-k * k * when[px]) / Tp);
      if (D < 1e-6) break;
      let g = 0;
      for (let i = 0; i + k < N; i++) g += p[i] * p[i + k] * (re[i] * re[i + k] + im[i] * im[i + k]);
      sum += 2 * D * g;
    }
    mixed[px] = sum;
  }
  return { span, pure, mixed, width };
}
function drawAC() {
  ensure();
  const cv = $('#autocorr');
  if (cv.offsetParent === null || !pk) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  acHands.begin(ctx);
  const log = viewLevel() === 2 && acTools.level === 'log', width = Math.max(8, Math.floor(w) - [16, 36, 64][viewLevel()]);
  if (!ac || ac.width !== width || ac.Tphi !== Tphi()) { ac = computeAC(width); ac.Tphi = Tphi(); }
  const HALVES = { 0: '0', 0.25: '¼', 0.5: '½', 1: '1' };
  const F = frame(ctx, w, h, { x: { lo: 0, hi: ac.span, name: 'time since the strike', short: 'time', unit: 's', words: ['the strike', 'later'] }, y: { lo: log ? 1e-3 : 0, hi: 1, name: 'return probability', short: 'return', words: ['spread out', 'back home'], ...(log ? { scale: 'log' } : { ticks: [0, 0.25, 0.5, 1], format: (v) => HALVES[v] ?? number(Number(v.toFixed(2))) }) } });
  const { X, box: { l: padL, r: right, t: top, b: floor } } = F, Y = (v) => F.Y(log ? Math.max(1e-3, v) : v), pw = right - padL;
  const marks = [], pxRev = Number.isFinite(pk.Trev) ? (pk.Trev / ac.span) * pw : 0;
  if (pxRev > 90) for (let m = 0; m * pk.Trev < ac.span; m++) for (const [f, lab] of [[0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [1, 'T_rev']]) marks.push([(m + f) * pk.Trev, f === 1 ? `${m ? m + 1 : ''}T_rev` : m ? '' : lab]);
  else if (pxRev > 3) { const every = Math.ceil(36 / pxRev); for (let m = 1; m * pk.Trev < ac.span; m++) marks.push([m * pk.Trev, m % every ? '' : `${m}T`]); }
  if (Number.isFinite(pk.Tsr)) for (const [f, lab] of [[1 / 6, 'T_sr/6'], [1 / 3, 'T_sr/3'], [0.5, 'T_sr/2']]) if (f * pk.Tsr < ac.span) marks.push([f * pk.Tsr, lab, true]);
  for (const [t, lab, sr] of marks) {
    const x = X(t);
    ctx.strokeStyle = sr ? css('--accent-2') : 'rgba(255,255,255,0.22)'; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, floor); ctx.stroke(); ctx.setLineDash([]);
    if (lab) say(ctx, { basic: t === pk.Trev ? 'whole again' : null, advanced: lab }, x + 3, top + (sr ? 24 : 11), { color: sr ? css('--accent-2') : css('--muted') });
  }
  const curve = (arr, color, alpha) => {
    ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.beginPath();
    for (let i = 0; i < arr.length; i++) { const x = padL + ((i + 0.5) / arr.length) * pw; if (i) ctx.lineTo(x, Y(arr[i])); else ctx.moveTo(x, Y(arr[i])); }
    ctx.stroke(); ctx.globalAlpha = 1;
  };
  curve(ac.pure, css('--accent'), 0.95);
  if (ac.mixed) curve(ac.mixed, css('--accent-2'), 0.7);
  const tau = onsetAt === null ? -1 : now() - onsetAt;
  if (tau >= 0 && tau <= ac.span) { ctx.strokeStyle = css('--text'); ctx.beginPath(); ctx.moveTo(X(tau), top); ctx.lineTo(X(tau), floor); ctx.stroke(); }
  if (shell.P.lock && shell.P.potential !== 'harmonic' && pxRev > 30) acHands.handle({ x: X(pk.Trev), y: Y(0.75), params: ['beats'], cursor: 'ew-resize', set: (x) => ({ beats: (F.unX(x) * shell.P.bpm) / 60 }) });
  F.read();
  $('#ac-info').textContent = `|⟨ψ(0)|ψ(t)⟩|² over ${fmtT(ac.span)}`;
}

function ensure() { if (dirty) { refresh(); shell.keys.focus(focus); } }
animate(drawCarpet, $('#carpet'));
animate(drawWell, $('#well'));
animate(drawAC, $('#autocorr'));
