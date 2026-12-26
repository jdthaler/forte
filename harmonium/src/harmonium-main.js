// harmonium-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, number, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './harmonium-instrument.js';
import { RANKS, AIR, CD, areaAt, engaged } from './harmonium-data.js';
import { wasmModel } from './harmonium-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
// (areaAt only reads the reed's area table, which the model built.)
const phys = await wasmModel();

const $ = (s) => document.querySelector(s);
const RANK_COL = ['#c98bff', '#ff9fb0', '#ffd27a', '#7cc8ff', '#9fe39f'];
let focus = 60, msg = null, shown = 1, model = null, thr = null, thrTimer = 0;
const BEAT_SEC = 4, WIND_SEC = 8;
const spectrum = new SpectrumView($('#spectrum'), { fLo: 30, fHi: 16000 });
new SpectrogramView($('#spectrogram'), { spectrum });
const envHist = { t: new Float64Array(4096), v: new Float64Array(4096), n: 0 };
const windHist = { t: new Float64Array(1024), P: new Float64Array(1024), E: new Float64Array(1024), U: new Float64Array(1024), n: 0 };
let clock = 0, envKey = 0; // seconds of audio seen, from the engine's posts; the key the envelope belongs to

const shell = createShell({
  ...INSTRUMENT,
  base: 48,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; shell.keys.focus?.(key); updateModel(); },
  onParam: () => { updateModel(); },
  onMessage: (m) => {
    if (m.type !== 'reed') return;
    msg = m;
    if (m.key !== envKey) { envKey = m.key; envHist.n = 0; } // the envelope is the focused key's: start afresh
    for (let i = 0; i < m.nEnv; i++) { clock += m.dtEnv; push(envHist, { t: clock, v: m.env[i] }); }
    push(windHist, { t: clock, P: m.P, E: m.Ptarget, U: m.Uair });
    if (m.key && (m.key !== focus || m.rank !== shown)) { focus = m.key; shown = m.rank; updateModel(); }
    $("#wind-read").textContent = `${m.P.toFixed(0)} Pa · ${(m.Uair * 1000).toFixed(2)} L/s · ${m.reeds} reed${m.reeds === 1 ? '' : 's'} speaking`;
  },
});

function push(h, o) {
  const N = h.t.length, i = h.n % N;
  for (const k in o) h[k][i] = o[k];
  h.n++;
}
const span = (s) => `<span>${s}</span>`;

// The focused key's reed, as the engine built it (the model is deterministic), and its
// threshold pressure from the linear analysis (computed a moment after the knobs stop moving).
function updateModel() {
  const P = shell.P, on = engaged(P);
  if (!on[shown]) shown = [1, 2, 3, 0, 4].find((r) => on[r]) ?? 1;
  model = phys.reedModel(phys.rankFreq(focus, shown, P), P);
  // the spectrum's markers: the key's pitch on every rank that speaks, in the ranks' colours
  spectrum.set(phys.rankFreq(focus, shown, P), RANKS.flatMap((r, i) => (on[i] ? [{ f: phys.rankFreq(focus, i, P), color: RANK_COL[i] }] : [])));
  const g = model.geo, md = model.modes;
  $('#slot-key').textContent = noteName(focus);
  $('#slot-read').textContent = `${RANKS[shown].name} reed: ${(g.L * 1e3).toFixed(1)} × ${(g.b * 1e3).toFixed(1)} × ${(g.h * 1e3).toFixed(2)} mm brass${g.mu > 0 ? `, tip weight ${(model.M * 1e3).toFixed(2)} g` : ''}`;
  clearTimeout(thrTimer);
  thrTimer = setTimeout(() => {
    thr = phys.threshold(model, 2e4);
    info();
  }, 80);
  info();
  void md;
}
function info() {
  if (!model) return;
  const g = model.geo;
  $('#slot-info').innerHTML = [
    span(`natural ${model.fNat.toFixed(1)} Hz, sounds ${model.fSound.toFixed(1)} Hz`),
    span(`set ${(g.y0 * 1e3).toFixed(2)} mm, clearance ${(g.delta * 1e6).toFixed(0)} µm, plate ${(g.e * 1e3).toFixed(2)} mm`),
    span(`cell ${(model.V * 1e6).toFixed(model.V < 1e-6 ? 2 : 1)} cm³ (resonance ${model.fCell.toFixed(0)} Hz), throat ℓ/A ${model.throatLA.toFixed(0)} m⁻¹`),
    span(thr ? `starts above ${thr.P.toFixed(0)} Pa` : 'threshold: —'),
  ].join('');
}

// ---- view 1: the reed in its slot, a cycle stretched over two seconds ------------------------
// One period out of the engine's trace: between the last two upward crossings of the mean.
function period(m) {
  const n = m.n, y = m.y;
  if (!n) return null;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += y[i];
  mean /= n;
  const ups = [];
  for (let i = 1; i < n; i++) if (y[i - 1] < mean && y[i] >= mean) ups.push(i - 1 + (mean - y[i - 1]) / (y[i] - y[i - 1]));
  if (ups.length < 2) return null;
  return { a: ups[ups.length - 2], b: ups[ups.length - 1], mean };
}
const lerp = (arr, u) => { const i = Math.max(0, Math.min(arr.length - 2, Math.floor(u))), f = u - i; return arr[i] + (arr[i + 1] - arr[i]) * f; };
let frozen = null;
const scv = $('#slot'), slotHands = handles(shell, scv), slotTools = viewTools(scv, { pace: { label: 'One cycle takes', options: { s2: '2 s', s8: '8 s' } } });
const cycleSec = () => (viewLevel() === 2 ? +slotTools.pace.slice(1) : 2), cyclePhase = () => ((performance.now() / 1000) % cycleSec()) / cycleSec(); // the replay both views share
animate(() => {
  const { ctx, w, h } = fit(scv);
  ctx.clearRect(0, 0, w, h);
  slotHands.begin(ctx);
  if (!model) return;
  const g = model.geo, live = msg && msg.key === focus && msg.n ? msg : null;
  const per = live ? period(live) : null;
  if (per) frozen = { y: Float64Array.from(live.y), U: Float64Array.from(live.U), A: Float64Array.from(live.A), dp: Float64Array.from(live.dp), per, dt: live.dtTrace, P: live.P };
  // the cycle, looped over 2 s; at rest when nothing sounds
  let y = -g.y0, U = 0, A = model.Anom, dp = 0, yMin = -g.y0, yMax = g.e + g.h, phase = 0;
  const fr = frozen && msg && msg.key === focus ? frozen : null;
  if (fr) {
    const { a, b } = fr.per;
    phase = cyclePhase();
    const u = a + phase * (b - a);
    y = lerp(fr.y, u); U = lerp(fr.U, u); A = lerp(fr.A, u); dp = lerp(fr.dp, u);
    for (let i = Math.floor(a); i <= Math.ceil(b); i++) { yMin = Math.min(yMin, fr.y[i]); yMax = Math.max(yMax, fr.y[i]); }
  }
  // layout: the cut on the left, the open-area bar on the right
  const barW = 22, x0 = 8, x1 = w - barW - 16;
  const span = g.L * 1.25, [top, bot] = slotHands.steady('swing', [yMin - g.h - 0.08 * g.L, Math.max(yMax, g.e + g.h) + 0.08 * g.L]);
  const s = Math.min((x1 - x0) / span, (h - 34) / (bot - top));
  const ox = x0 + 0.12 * g.L * s + ((x1 - x0) - span * s) / 2, oy = 22 + ((h - 34) - (bot - top) * s) / 2;
  const X = (x) => ox + x * s, Y = (wv) => oy + (wv - top) * s;
  // the wind above the plate, and the reed's cell below it, each shaded by its pressure
  const Pw = fr ? fr.P : shell.P.pressure, pRef = Math.max(100, Pw), pc = fr ? Pw - dp : 0;
  const shade = (p, a, b) => { ctx.globalAlpha = Math.max(0.03, Math.min(0.28, 0.12 * (p / pRef))); ctx.fillRect(X(-0.12 * g.L), Y(a), X(g.L * 1.13) - X(-0.12 * g.L), Y(b) - Y(a)); };
  ctx.fillStyle = css('--accent'); shade(Pw, top, 0); shade(pc, g.e, bot); ctx.globalAlpha = 1;
  const quiet = { color: css('--muted') }, right = { align: 'right', ...quiet };
  say(ctx, { basic: 'air pushes down ↓', advanced: `wind ${Pw.toFixed(0)} Pa ↓` }, X(g.L * 1.13) - 3, Y(top) + 12, right); say(ctx, { advanced: `cell ${number(pc, 0)} Pa` }, X(g.L * 1.13) - 3, Y(bot) - 4, right);
  // the plate: solid under the rivet and beyond the tip; the slot between (its walls dashed)
  ctx.fillStyle = '#4a4f5c';
  ctx.fillRect(X(-0.12 * g.L), Y(0), X(0) - X(-0.12 * g.L), Y(g.e) - Y(0));
  ctx.fillRect(X(g.L + g.delta), Y(0), X(g.L * 1.13) - X(g.L + g.delta), Y(g.e) - Y(0));
  ctx.strokeStyle = '#4a4f5c'; ctx.setLineDash([3, 3]);
  for (const wv of [0, g.e]) { ctx.beginPath(); ctx.moveTo(X(0), Y(wv)); ctx.lineTo(X(g.L + g.delta), Y(wv)); ctx.stroke(); }
  ctx.setLineDash([]);
  say(ctx, { basic: 'the slot it swings through', advanced: `plate ${(g.e * 1e3).toFixed(1)} mm, slot` }, X(g.L * 0.45), Y(g.e) + 13, quiet);
  scaleBar(ctx, x0 + 4, h - 6, 1000 / s, 'mm', { want: 0.2 * (x1 - x0) });
  // the set (rest): dashed
  ctx.strokeStyle = css('--muted'); ctx.globalAlpha = 0.5; ctx.setLineDash([2, 3]); ctx.beginPath();
  for (let i = 0; i <= 40; i++) { const u = i / 40, wv = -g.y0 * phys.modeShape(g.lam[0], u); if (i) ctx.lineTo(X(u * g.L), Y(wv)); else ctx.moveTo(X(u * g.L), Y(wv)); }
  ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  // the tongue: thickness h above its downstream face w(x) = y ψ(x)
  ctx.beginPath();
  for (let i = 0; i <= 50; i++) { const u = i / 50, wv = y * phys.modeShape(g.lam[0], u); if (i) ctx.lineTo(X(u * g.L), Y(wv)); else ctx.moveTo(X(u * g.L), Y(wv)); }
  for (let i = 50; i >= 0; i--) { const u = i / 50, wv = y * phys.modeShape(g.lam[0], u) - g.h; ctx.lineTo(X(u * g.L), Y(wv)); }
  ctx.closePath(); ctx.fillStyle = '#d9a441'; ctx.fill();
  if (g.mu > 0) { const r = Math.max(2, 0.04 * g.L * s); ctx.fillStyle = '#b8862e'; ctx.fillRect(X(g.L) - 2 * r, Y(y - g.h) - r, 2 * r, r); }
  // the rivet
  ctx.fillStyle = '#8a8f9c'; ctx.fillRect(X(-0.1 * g.L), Y(-g.h) - 0.05 * g.L * s, X(0.06 * g.L) - X(-0.1 * g.L), 0.05 * g.L * s);
  // the jet through the gap at the tip
  if (fr) {
    const Umax = Math.max(1e-9, ...fr.U.map(Math.abs)), q = Math.max(-1, Math.min(1, U / Umax));
    const xt = X(g.L + g.delta * 0.5), yt = Y(Math.max(y, 0) + 0.5 * g.e + 0.3 * g.h);
    ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1 + 3 * Math.abs(q); ctx.globalAlpha = 0.25 + 0.75 * Math.abs(q);
    const len = 0.12 * g.L * s * q;
    ctx.beginPath(); ctx.moveTo(xt + 4, yt); ctx.lineTo(xt + 4 + 0.6 * Math.abs(len), yt + len); ctx.stroke();
    ctx.lineWidth = 1; ctx.globalAlpha = 1;
  }
  // the open area, as a bar against the area at the set
  const Aset = areaAt(model.table, -g.y0, {}).A, Amin = areaAt(model.table, 0.5 * g.e, {}).A;
  const bh = h - 34, by = 18, frac = Math.min(1, A / (2 * Aset));
  ctx.strokeStyle = css('--grid'); ctx.strokeRect(w - barW - 6 + 0.5, by + 0.5, barW, bh);
  ctx.fillStyle = css('--accent'); ctx.fillRect(w - barW - 6, by + bh * (1 - frac), barW, bh * frac);
  ctx.strokeStyle = css('--muted'); ctx.setLineDash([2, 2]);
  for (const a of [Aset, Amin]) { const yy = by + bh * (1 - Math.min(1, a / (2 * Aset))); ctx.beginPath(); ctx.moveTo(w - barW - 8, yy); ctx.lineTo(w - 4, yy); ctx.stroke(); }
  ctx.setLineDash([]);
  say(ctx, { advanced: `${(A * 1e6).toFixed(1)} mm²` }, w - 2, by + bh + 13, { align: 'right' });
  say(ctx, { basic: 'open', advanced: 'open' }, w - 2, by - 5, right);
  if (fr) {
    const f = live ? live.f[shown] : 0, T = (fr.per.b - fr.per.a) * fr.dt;
    say(ctx, { basic: 'a brass tongue, swinging', advanced: `${f ? f.toFixed(1) : (1 / T).toFixed(1)} Hz, shown ${(cycleSec() / T).toFixed(0)}× slower · tip ${number(y * 1e3, 2)} mm` }, x0, 12, quiet);
  } else say(ctx, { basic: 'play a key', advanced: 'at rest: play a key' }, x0, 12, quiet);
  // the set: how far the tongue's tip rests off the plate
  slotHands.handle({ x: X(g.L), y: Y(-g.y0), params: ['set'], cursor: 'ns-resize', set: (_, y) => ({ set: (shell.P.set * -(top + (y - oy) / s)) / g.y0 }) });
}, scv);

// ---- view 2: flow against displacement --------------------------------------------------------
const lcv = $('#loop'), loopHands = handles(shell, lcv);
animate(() => {
  const { ctx, w, h } = fit(lcv);
  ctx.clearRect(0, 0, w, h);
  loopHands.begin(ctx);
  if (!model) return;
  const g = model.geo, fr = frozen && msg && msg.key === focus ? frozen : null;
  const P = fr ? fr.P : shell.P.pressure, xq = Math.sqrt((2 * Math.max(P, 0)) / AIR.rho);
  let yLo = -g.y0 - 0.1 * g.L, yHi = g.e + g.h + 0.1 * g.L;
  if (fr) for (let i = 0; i < fr.y.length; i++) { yLo = Math.min(yLo, fr.y[i]); yHi = Math.max(yHi, fr.y[i]); }
  const pad = 0.05 * (yHi - yLo);
  [yLo, yHi] = loopHands.steady('tip', [yLo - pad, yHi + pad]);
  const q = { A: 0, dA: 0 }, qs = (yv) => CD * areaAt(model.table, yv, q).A * xq;
  let uMax = 1e-9, uMin = 0;
  for (let i = 0; i <= 100; i++) uMax = Math.max(uMax, qs(yLo + ((yHi - yLo) * i) / 100));
  if (fr) for (const u of fr.U) { uMax = Math.max(uMax, u); uMin = Math.min(uMin, u); }
  const uPad = 0.06 * (uMax - uMin); uMax += uPad; uMin -= uMin < 0 ? uPad : 0;
  const F = frame(ctx, w, h, { x: { lo: 1000 * yLo, hi: 1000 * yHi, name: 'tip’s position, off the plate', short: 'tip', unit: 'mm', words: ['above', 'below'] }, y: { lo: 1000 * uMin, hi: 1000 * uMax, name: 'flow', unit: 'L/s', words: [null, 'more air'] } });
  const X = (yv) => F.X(1000 * yv), Y = (u) => F.Y(1000 * u), { t: padT, b: floor, l: padL } = F.box, quiet = { color: css('--muted') };
  // the slot: inside it the gap is only the clearance
  ctx.fillStyle = '#3a3f4a'; ctx.globalAlpha = 0.6; ctx.fillRect(X(0), padT, X(g.e + g.h) - X(0), floor - padT); ctx.globalAlpha = 1;
  say(ctx, { basic: 'inside its slot, it shuts the air off', advanced: 'in the slot' }, X(0) + 3, padT + 11, quiet);
  if (uMin < 0) { ctx.strokeStyle = css('--muted'); ctx.beginPath(); ctx.moveTo(padL, Y(0)); ctx.lineTo(F.box.r, Y(0)); ctx.stroke(); }
  // the set
  ctx.strokeStyle = css('--muted'); ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(X(-g.y0), padT); ctx.lineTo(X(-g.y0), floor); ctx.stroke(); ctx.setLineDash([]);
  say(ctx, { basic: 'at rest', advanced: 'set' }, X(-g.y0) + 4, floor - 6, quiet);
  loopHands.handle({ x: X(-g.y0), y: Math.max((padT + floor) / 2, floor - 32), params: ['set'], cursor: 'ew-resize', set: (x) => ({ set: (shell.P.set * -(F.unX(x) / 1000)) / g.y0 }) });
  // quasi-steady: c_d A(y) √(2P/ρ)
  ctx.strokeStyle = '#9fb4c8'; ctx.setLineDash([4, 3]); ctx.beginPath();
  for (let i = 0; i <= 160; i++) { const yv = yLo + ((yHi - yLo) * i) / 160; if (i) ctx.lineTo(X(yv), Y(qs(yv))); else ctx.moveTo(X(yv), Y(qs(yv))); }
  ctx.stroke(); ctx.setLineDash([]);
  F.read();
  if (!fr) { say(ctx, { basic: 'play a key', advanced: 'play a key' }, padL + 6, padT + 26, quiet); $('#loop-read').textContent = `at ${P.toFixed(0)} Pa`; return; }
  // the live loop (the last cycles, older fainter), and a dot where view 1 is
  const n = fr.y.length;
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.5;
  for (let i = 1; i < n; i++) { ctx.globalAlpha = 0.15 + 0.85 * (i / n); ctx.beginPath(); ctx.moveTo(X(fr.y[i - 1]), Y(fr.U[i - 1])); ctx.lineTo(X(fr.y[i]), Y(fr.U[i])); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.lineWidth = 1;
  const { a, b } = fr.per, u = a + cyclePhase() * (b - a);
  ctx.fillStyle = css('--text'); ctx.beginPath(); ctx.arc(X(lerp(fr.y, u)), Y(lerp(fr.U, u)), 3.5, 0, 2 * Math.PI); ctx.fill();
  let lo = Infinity, hi = -Infinity;
  for (let i = Math.floor(a); i <= Math.ceil(b); i++) { lo = Math.min(lo, fr.y[i]); hi = Math.max(hi, fr.y[i]); }
  $('#loop-read').textContent = `at ${P.toFixed(0)} Pa · swing ${((hi - lo) * 500).toFixed(2)} mm (${((hi - lo) / 2 / g.L * 100).toFixed(0)} % of the length)`;
}, lcv);

// ---- view 3: the musette's beats -------------------------------------------------------------------
function smoothed(win, t0) { // oldest first: running rms of the block rms values over `win` blocks
  const N = envHist.t.length, n = Math.min(envHist.n, N), t = [], v = [];
  let first = n;
  for (let k = 0; k < n; k++) { const i = (envHist.n - 1 - k) % N; if (envHist.t[i] < t0) break; first = k; }
  let acc = 0;
  const q = [];
  for (let k = first; k >= 0; k--) {
    const i = (envHist.n - 1 - k) % N, e2 = envHist.v[i] * envHist.v[i];
    q.push(e2); acc += e2;
    if (q.length > win) acc -= q.shift();
    t.push(envHist.t[i]); v.push(Math.sqrt(Math.max(0, acc) / q.length));
  }
  return { t, v };
}
const bcv = $('#beats'), beatTools = viewTools(bcv, { span: { label: 'Time', options: { s1: '1 s', s4: '4 s' }, value: 's4' } });
animate(() => {
  const { ctx, w, h } = fit(bcv);
  ctx.clearRect(0, 0, w, h);
  const secs = viewLevel() === 2 ? +beatTools.span.slice(1) : BEAT_SEC, tEnd = clock, t0 = tEnd - secs;
  const F = frame(ctx, w, h, { x: { lo: -secs, hi: 0, name: 'time', unit: 's', words: ['earlier', 'now'] }, y: { lo: 0, hi: 1, name: 'sound pressure, of its peak', short: 'rms, of peak', words: ['quiet', 'loud'] } });
  const X = (t) => F.X(t - tEnd), { t: padT, b: floor } = F.box;
  // the block rms, smoothed over about one period of the note (at least 12 ms)
  const m0 = msg && msg.key === focus ? msg : null, fNote = m0 && m0.f[shown] ? m0.f[shown] : model ? model.fSound : 262;
  const dtE = m0 ? m0.dtEnv : 128 / 48000, win = Math.max(1, Math.round(Math.max(1.5 / fNote, 0.012) / dtE));
  const sm = smoothed(win, t0);
  let vmax = 1e-6;
  for (const v of sm.v) vmax = Math.max(vmax, v);
  const Y = (v) => F.Y(v / vmax);
  ctx.fillStyle = css('--accent'); ctx.globalAlpha = 0.8; ctx.beginPath();
  let tMaxAt = tEnd, vm = -1;
  if (sm.t.length) {
    ctx.moveTo(X(sm.t[0]), floor);
    for (let k = 0; k < sm.t.length; k++) {
      ctx.lineTo(X(sm.t[k]), Y(sm.v[k]));
      if (sm.t[k] > tEnd - 1.5 && sm.v[k] > vm) { vm = sm.v[k]; tMaxAt = sm.t[k]; }
    }
    ctx.lineTo(X(sm.t[sm.t.length - 1]), floor); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // the musette: reeds of the focused key and their predicted beats
  const m = msg && msg.key === focus ? msg : null;
  const f = m ? [1, 2, 3].map((r) => ({ r, f: m.f[r] })).filter((x) => x.f > 0) : [];
  if (f.length >= 2) {
    const beats = [];
    for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) beats.push(Math.abs(f[i].f - f[j].f));
    beats.sort((a, b) => a - b);
    const fb = beats[0];
    if (fb > 0.05) {
      // the predicted beat period, from the loudest swell of the last 1.5 s
      ctx.strokeStyle = css('--accent-2'); ctx.globalAlpha = 0.95; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
      const tick = (t) => { ctx.beginPath(); ctx.moveTo(X(t), padT); ctx.lineTo(X(t), floor); ctx.stroke(); };
      const tFirst = sm.t.length ? Math.max(t0, sm.t[0]) : t0;
      for (let t = tMaxAt; t > tFirst; t -= 1 / fb) tick(t);
      for (let t = tMaxAt + 1 / fb; t < tEnd; t += 1 / fb) tick(t);
      say(ctx, { basic: 'dashed: where each swell should come', advanced: 'dashed: 1/Δf' }, F.box.l + 4, padT + 11, { color: css('--accent-2') });
      ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.lineWidth = 1;
    }
    F.read();
    $('#beat-read').textContent = `beats ${beats.map((b) => b.toFixed(2)).join(', ')} per second`;
    $('#beat-info').innerHTML = f.map((x) => `<span style="color:${RANK_COL[x.r]}">${RANKS[x.r].name} ${x.f.toFixed(2)} Hz</span>`).join(' · ');
  } else {
    $('#beat-read').textContent = shell.P.musette === 'off' ? 'musette off: one reed, no beats' : 'play a key';
    $('#beat-info').innerHTML = m && m.f[1] ? `<span>8′ ${m.f[1].toFixed(2)} Hz</span>` : '';
  }
}, bcv);

// ---- view 4: the wind ------------------------------------------------------------------------------
const wcv = $('#wind'), windHands = handles(shell, wcv), windTools = viewTools(wcv, { span: { label: 'Time', options: { s2: '2 s', s8: '8 s' }, value: 's8' } });
animate(() => {
  const { ctx, w, h } = fit(wcv);
  ctx.clearRect(0, 0, w, h);
  windHands.begin(ctx);
  const adv = viewLevel() === 2, secs = adv ? +windTools.span.slice(1) : WIND_SEC, N = windHist.t.length, n = Math.min(windHist.n, N), t0 = clock - secs;
  let pMax = Math.max(shell.P.pressure * 1.25, thr ? thr.P * 1.2 : 0, 200), uMax = 1e-3;
  for (let k = 0; k < n; k++) { const i = (windHist.n - 1 - k) % N; if (windHist.t[i] < t0) break; pMax = Math.max(pMax, windHist.P[i] * 1.1, windHist.E[i] * 1.1); uMax = Math.max(uMax, windHist.U[i] * 1.2); }
  pMax = windHands.steady('pressure', pMax);
  const F = frame(ctx, w, h, { x: { lo: -secs, hi: 0, name: 'time', unit: 's', words: ['earlier', 'now'] }, y: { lo: 0, hi: pMax, name: 'pressure', unit: 'Pa', words: ['weak', 'strong'] }, y2: adv ? { lo: 0, hi: 1000 * uMax, name: 'air drawn', unit: 'L/s' } : null });
  const { Y, box: { l: padL, r: right, t: padT, b: floor } } = F, X = (t) => F.X(t - clock), YU = (u) => floor - (u / uMax) * (floor - padT);
  const line = (arr, Yf, col, dash = []) => {
    ctx.strokeStyle = col; ctx.setLineDash(dash); ctx.beginPath();
    let started = false;
    for (let k = n - 1; k >= 0; k--) { const i = (windHist.n - 1 - k) % N; const t = windHist.t[i]; if (t < t0) continue; if (started) ctx.lineTo(X(t), Yf(arr[i])); else { ctx.moveTo(X(t), Yf(arr[i])); started = true; } }
    ctx.stroke(); ctx.setLineDash([]);
  };
  line(windHist.U, YU, '#ffd27a');
  line(windHist.E, Y, '#9fb4c8', [4, 3]);
  ctx.lineWidth = 1.8; line(windHist.P, Y, css('--accent')); ctx.lineWidth = 1;
  if (thr) {
    ctx.strokeStyle = '#ff6b6b'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(padL, Y(thr.P)); ctx.lineTo(right, Y(thr.P)); ctx.stroke(); ctx.setLineDash([]);
    say(ctx, { basic: 'too weak below here: the reed stays still', advanced: `${noteName(focus)} ${RANKS[shown].name} starts above ${thr.P.toFixed(0)} Pa` }, padL + 4, Y(thr.P) - 4, { color: '#ff6b6b' });
  }
  windHands.handle({ x: right, y: Y(shell.P.pressure), params: ['pressure'], cursor: 'ns-resize', set: (_, y) => ({ pressure: F.unY(y) }) });
  F.read();
}, wcv);

updateModel();
