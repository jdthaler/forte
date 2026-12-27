// calliope-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { TUNING_KEEP, tuningCents, tuningRatio } from '../../shared/tuning.js';
import { INSTRUMENT, KEY_LO, KEY_HI } from './calliope-instrument.js';
import { wasmModel } from './calliope-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const M = await wasmModel();

const $ = (s) => document.querySelector(s);
const PSI = 6894.757, P_A = M.P_A, HIST_SEC = 10;
const HOT = M.T_HOT - 273.15; // °C: a bell's wall, hot
const BOIL = '#e58a6a', FIRE = '#f0a040', LINE = '#9fb4c8';
let focus = 72, msg = null, clock = 0;
const hist = { t: new Float64Array(1024), pb: new Float64Array(1024), pm: new Float64Array(1024), inn: new Float64Array(1024), draw: new Float64Array(1024), fire: new Float64Array(1024), n: 0 };
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers

// A key's whistle (voiced by a linear analysis, about a millisecond a key) goes with its note to the
// engine, built by the page's WebAssembly model, so the audio thread never voices it. Built ahead, a
// key at a time, when the page is idle.
const packed = new Map();
const voicing = (P) => `${P.cutup}|${P.gain}|${P.offset}|${tuningCents(P).join()}`; // (the bells are set for the keyboard's tuning too)
function keyData(key, P) {
  const id = `${key}|${voicing(P)}`;
  let d = packed.get(id);
  if (!d) { d = M.keyModels(key, P); if (packed.size > 256) packed.clear(); packed.set(id, d); }
  return d;
}
const noteData = (key, vel, P) => keyData(key, P);
let warm = null;
function warmUp() {
  clearTimeout(warm);
  const v = voicing(shell.P), keys = [];
  const [lo, hi] = shell.P.fullRange ? INSTRUMENT.range : INSTRUMENT.compass.keys; // the keys that play
  for (let k = lo; k <= hi; k++) if (!packed.has(`${k}|${v}`)) keys.push(k);
  keys.sort((a, b) => Math.abs(a - focus) - Math.abs(b - focus));
  const step = () => {
    const k = keys.shift();
    if (k === undefined || v !== voicing(shell.P)) return;
    keyData(k, shell.P);
    warm = setTimeout(step, 15);
  };
  warm = setTimeout(step, 200);
}

const psi = (p) => (p - P_A) / PSI; // absolute Pa → psi on the gauge
const shell = createShell({
  ...INSTRUMENT,
  noteData,
  base: 60,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; shell.keys.focus?.(key); update(); },
  onParam: (id) => { if (['cutup', 'gain', 'offset', 'fullRange', '*', ...TUNING_KEEP].includes(id)) warmUp(); update(); },
  onMessage: (m) => {
    if (m.type !== 'steam') return;
    msg = m;
    clock += (6 * 128) / m.fs;
    push({ t: clock, pb: psi(m.pb), pm: psi(m.pm), inn: m.mIn, draw: m.draw, fire: m.fire });
    $('#steam-read').textContent = `boiler ${psi(m.pb).toFixed(1)} psi · manifold ${psi(m.pm).toFixed(1)} psi · ${m.whistles} whistle${m.whistles === 1 ? '' : 's'} blowing`;
    $('#press-read').textContent = `drawn ${m.draw.toFixed(2)} kg/s · fire ${m.fire.toFixed(2)} of ${shell.P.steaming.toFixed(2)} kg/s`;
    if (m.key === focus) bellRead(m);
  },
});

function push(o) {
  const N = hist.t.length, i = hist.n % N;
  for (const k in o) hist[k][i] = o[k];
  hist.n++;
}
const mm = (x, d = 0) => `${(x * 1000).toFixed(d)} mm`;
const len = (L) => (L >= 1 ? `${L.toFixed(2)} m` : `${(L * 100).toFixed(L < 0.1 ? 1 : 0)} cm`);

// The focused key's whistle as the engine voices it (the model is deterministic).
let W = null;
function update() {
  const P = shell.P, f = 440 * 2 ** ((focus - 69) / 12) * tuningRatio(P, focus);
  W = M.whistle(f, P, M.tuning(f));
  const r = M.cHot() / 343.2; // the air-equivalent bell's modes, heard in the hot bell
  spectrum.set(0, W.modes.map((m) => ({ f: m.f * r, alpha: 0.35 + 0.5 * Math.min(1, 40 / m.Q) })));
  $('#spec-read').textContent = `${noteName(focus)}: a stopped bell, odd modes 1 : 3 : 5 · Q₁ ${W.Q1.toFixed(0)}`;
  $('#bell-key').textContent = noteName(focus);
  $('#bell-info').innerHTML = [
    `bell Ø${mm(W.D)}, ${len(Math.max(0, W.L))} long`,
    `slit ${mm(W.h, 1)} wide, all round`,
    `cut-up ${mm(W.W)} (${(W.W / W.D).toFixed(2)} of the bell’s width)`,
    `steam ${M.whistleFlow(f, P_A + P.pressure, P.cutup).toFixed(3)} kg/s at ${(P.pressure / PSI).toFixed(0)} psi`,
  ].map((s) => `<span>${s}</span>`).join('');
  if (!msg || msg.key !== focus) bellRead(null);
}
function bellRead(m) {
  const T = m ? m.wall : shell.P.start === 'cold' ? shell.P.airTemp : HOT;
  const c = m ? m.c : M.bellSound(T + 273.15), x = m ? m.steam : M.bellSteam(T + 273.15);
  const cents = 1200 * Math.log2(c / M.cHot());
  $('#bell-read').textContent = `wall ${T.toFixed(0)} °C · ${(100 * x).toFixed(0)} % steam · sound ${c.toFixed(0)} m/s · ${cents > -0.5 ? 'at pitch' : `${(-cents).toFixed(0)} ¢ flat`}`;
}

// ---- view 1: the steam ------------------------------------------------------------------------------
// The boiler and its fire at the left, the reducing valve, the line to the manifold, and the whistles
// standing on it in a row, each bell tinted by its wall's warmth and lit while its valve is open.
const wallColour = (T) => {
  const u = Math.max(0, Math.min(1, (T - 10) / (HOT - 10))); // 10 °C blue, copper once hot
  const a = [90, 140, 210], b = [214, 140, 70];
  return `rgb(${a.map((v, i) => Math.round(v + u * (b[i] - v))).join(',')})`;
};
const UNITS = { unit: { label: 'Pressure in', options: { psi: 'psi', kpa: 'kPa' } } };
// a gauge pressure (psi) as the view's Pressure in says
const PER = { psi: 1, kpa: PSI / 1000 }, NAME = { psi: 'psi', kpa: 'kPa' }, unitOf = (tools) => (viewLevel() === 2 ? tools.unit : 'psi');
const gauge = (p, tools, d = 0) => `${(p * PER[unitOf(tools)]).toFixed(d)} ${NAME[unitOf(tools)]}`;
const scv = $('#steam'), steamHands = handles(shell, scv), steamTools = viewTools(scv, UNITS);
function rowGeom(w, h, P) {
  const [lo, hi] = P.fullRange ? INSTRUMENT.range : [KEY_LO, KEY_HI];
  const x0 = Math.min(0.3 * w, 150), cw = (w - x0 - 6) / (hi - lo + 1);
  return { lo, hi, x0, cw, base: 0.62 * h };
}
animate(() => {
  const { ctx, w, h } = fit(scv);
  ctx.clearRect(0, 0, w, h);
  steamHands.begin(ctx);
  ctx.font = '10px "Forte Sans", system-ui, sans-serif';
  const P = shell.P, m = msg, ink = css('--muted'), copper = '#b87333', iron = '#5e5a55';
  const pb = m ? psi(m.pb) : P.boiler / PSI, pm = m ? psi(m.pm) : Math.min(P.pressure, P.boiler) / PSI;
  const R = rowGeom(w, h, P);
  for (let key = R.lo; key <= R.hi; key++) steamHands.note({ box: [R.x0 + (key - R.lo) * R.cw, 0, R.x0 + (key - R.lo + 1) * R.cw, R.base + 8], key });
  // the boiler: a drum with its water, the fire under it glowing with what it burns
  const bx = 6, bw = Math.max(40, R.x0 - 56), by = 0.42 * h, bh = 0.4 * h;
  const fireOn = m ? Math.min(1, m.fire / Math.max(1e-6, P.steaming)) : 0;
  ctx.fillStyle = `rgba(240, 140, 50, ${0.15 + 0.6 * fireOn})`;
  ctx.fillRect(bx + 4, by + bh + 2, bw - 8, h - by - bh - 16);
  ctx.fillStyle = 'rgba(90, 150, 210, 0.45)'; ctx.fillRect(bx, by + 0.45 * bh, bw, 0.55 * bh);
  ctx.strokeStyle = iron; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.stroke(); ctx.lineWidth = 1;
  const quiet = { align: 'center', color: ink }, mid = { align: 'center' };
  say(ctx, { basic: 'steam', advanced: 'boiler' }, bx + bw / 2, by + 0.3 * bh, mid);
  say(ctx, { advanced: gauge(pb, steamTools) }, bx + bw / 2, by + 0.3 * bh + 12, mid);
  const kg = `${P.water < 100 ? P.water.toFixed(0) : (10 * Math.round(P.water / 10)).toFixed(0)} kg`;
  say(ctx, { basic: 'water', advanced: bw >= 90 ? `${kg} of water` : kg }, bx + bw / 2, by + 0.75 * bh, quiet);
  say(ctx, { basic: 'fire', advanced: 'fire' }, bx + bw / 2, h - 4, quiet);
  // the reducing valve and the line to the manifold
  const lx = bx + bw, ly = by + 8, mx = R.x0 - 2, my = R.base, rx = R.x0 - 8, vx = (lx + rx) / 2 - 7;
  ctx.strokeStyle = iron; ctx.lineWidth = Math.max(2, Math.min(7, (P.line / 0.065) * 4));
  ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(rx, ly); ctx.lineTo(rx, my); ctx.lineTo(mx, my); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#7a6a50'; ctx.beginPath(); ctx.moveTo(vx, ly - 7); ctx.lineTo(vx + 14, ly + 7); ctx.lineTo(vx + 14, ly - 7); ctx.lineTo(vx, ly + 7); ctx.closePath(); ctx.fill();
  say(ctx, { basic: 'valve', advanced: 'reducing\nvalve' }, (lx + rx) / 2, ly + 20, quiet);
  // the manifold, and its gauge
  ctx.fillStyle = iron; ctx.fillRect(R.x0 - 2, my - 3, w - R.x0 - 2, 8);
  const gr = Math.min(0.12 * h, 26), gx = R.x0 + 0.5 * (w - R.x0), gy = Math.min(my + 14 + gr, h - 30);
  ctx.strokeStyle = css('--text'); ctx.beginPath(); ctx.arc(gx, gy, gr, Math.PI, 2 * Math.PI); ctx.stroke();
  const full = Math.max(60, Math.ceil(P.boiler / PSI / 20) * 20), ang = Math.PI + Math.PI * Math.min(1, pm / full);
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + gr * Math.cos(ang), gy + gr * Math.sin(ang)); ctx.stroke(); ctx.lineWidth = 1;
  say(ctx, { basic: 'the steam’s push on the whistles', advanced: `manifold ${gauge(pm, steamTools, 1)}` }, gx, gy + (viewLevel() === 2 ? 24 : 16), mid);
  say(ctx, { advanced: '0' }, gx - gr, gy + 11, quiet); say(ctx, { advanced: gauge(full, steamTools).split(' ')[0] }, gx + gr, gy + 11, quiet);
  // the whistles: a bell per key over its valve, its height and width to scale (log scale with the full range)
  const open = new Map((m ? m.keys : []).map((k) => [k.key, k.lift]));
  const n = R.hi - R.lo + 1, top = 0.06 * h, room = R.base - top - 10;
  if (!rowCache || rowCache.lo !== R.lo || rowCache.hi !== R.hi || rowCache.cut !== P.cutup) {
    const L = [], D = [];
    for (let k = R.lo; k <= R.hi; k++) { const wk = M.whistle(440 * 2 ** ((k - 69) / 12), P); L.push(Math.max(wk.L, 1e-3)); D.push(wk.D); }
    rowCache = { lo: R.lo, hi: R.hi, cut: P.cutup, L, D, Lmax: Math.max(...L), Lmin: Math.min(...L), Dmax: Math.max(...D) };
  }
  const C = rowCache, full2 = n > 40;
  const H = (L) => (full2 ? Math.log(L / C.Lmin) / Math.log(C.Lmax / C.Lmin) : L / C.Lmax) * (room - 6) + 6;
  for (let i = 0; i < n; i++) {
    const key = R.lo + i, ph = H(C.L[i]), pw = Math.max(1, Math.min(R.cw - 1, R.cw * (0.3 + 0.65 * (C.D[i] / C.Dmax))));
    const x = R.x0 + i * R.cw + (R.cw - pw) / 2, y = R.base - 8 - ph, T = m && m.walls[key] !== undefined ? m.walls[key] : P.start === 'cold' ? P.airTemp : HOT;
    ctx.fillStyle = iron; ctx.fillRect(x + pw / 2 - 1, R.base - 8, 2, 6); // the valve's stem up to the cup
    ctx.fillStyle = wallColour(T); ctx.fillRect(x, y, pw, ph);
    ctx.fillStyle = '#4a3f30'; ctx.fillRect(x - 0.5, y - 2, pw + 1, 2); // the stopped top
    const lit = open.get(key) ?? 0;
    if (lit > 0.01) { // the steam blowing from the mouth
      ctx.fillStyle = `rgba(235, 235, 235, ${0.25 + 0.5 * lit})`;
      ctx.beginPath(); ctx.ellipse(x + pw / 2, R.base - 9, pw / 2 + 3 + 4 * lit, 3 + 3 * lit, 0, 0, 2 * Math.PI); ctx.fill();
    }
    if (key === focus) { ctx.strokeStyle = css('--accent-2'); ctx.strokeRect(x - 1.5, y - 3.5, pw + 3, ph + 4); }
  }
  const above = Math.max(10, top - 1);
  say(ctx, { basic: 'low', advanced: noteName(R.lo) }, R.x0, above, { color: ink });
  say(ctx, { basic: 'high →', advanced: noteName(R.hi) }, w - 4, above, { align: 'right', color: ink });
  say(ctx, { basic: 'blue cold, copper hot', advanced: full2 ? 'bells on a log scale · blue cold, copper hot' : 'bells to scale · blue cold, copper hot' }, (R.x0 + w) / 2, above, quiet);
  if (!full2) scaleBar(ctx, w - 48, top + 0.5 * room, (100 * C.Lmax) / room, 'cm', { want: 0.35 * room, vertical: true });
}, scv);
let rowCache = null;

// ---- view 2: the pressures ------------------------------------------------------------------------------
const pcv = $('#pressures'), pressTools = viewTools(pcv, { span: { label: 'Time', options: { s3: '3 s', s10: '10 s' }, value: 's10' }, ...UNITS });
animate(() => {
  const { ctx, w, h } = fit(pcv);
  ctx.clearRect(0, 0, w, h);
  const adv = viewLevel() === 2, secs = adv && pressTools.span === 's3' ? 3 : HIST_SEC, per = PER[unitOf(pressTools)], N = hist.t.length, n = Math.min(hist.n, N), t0 = clock - secs;
  const P = shell.P;
  let hi = Math.max(P.boiler, P.pressure) / PSI * 1.08, qMax = Math.max(0.05, 1.15 * P.steaming);
  for (let j = 0; j < n; j++) { const i = (hist.n - 1 - j) % N; if (hist.t[i] < t0) break; hi = Math.max(hi, hist.pb[i] * 1.05); qMax = Math.max(qMax, 1.15 * hist.draw[i], 1.15 * hist.inn[i]); }
  const F = frame(ctx, w, h, { x: { lo: -secs, hi: 0, name: 'time', unit: 's', words: ['earlier', 'now'] }, y: { lo: 0, hi: hi * per, name: 'pressure', unit: NAME[unitOf(pressTools)], words: ['weak', 'strong'] }, y2: adv ? { lo: 0, hi: qMax, name: 'steam', unit: 'kg/s' } : null });
  const { box: { l: padL, r: right, t: padT, b: floor } } = F, Y = (p) => F.Y(p * per), YQ = (q) => floor - (q / qMax) * (floor - padT), X = (t) => F.X(t - clock);
  const line = (arr, Yf, col, dash = []) => {
    ctx.strokeStyle = col; ctx.setLineDash(dash); ctx.beginPath();
    let started = false;
    for (let j = n - 1; j >= 0; j--) { const i = (hist.n - 1 - j) % N, t = hist.t[i]; if (t < t0) continue; if (started) ctx.lineTo(X(t), Yf(arr[i])); else { ctx.moveTo(X(t), Yf(arr[i])); started = true; } }
    ctx.stroke(); ctx.setLineDash([]);
  };
  ctx.strokeStyle = LINE; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(padL, Y(Math.min(P.pressure, P.boiler) / PSI)); ctx.lineTo(right, Y(Math.min(P.pressure, P.boiler) / PSI)); ctx.stroke(); ctx.setLineDash([]);
  line(hist.fire, YQ, FIRE);
  line(hist.draw, YQ, css('--accent-2'));
  ctx.lineWidth = 1.8; line(hist.pb, Y, BOIL); line(hist.pm, Y, css('--accent')); ctx.lineWidth = 1;
  if (!n) say(ctx, { basic: 'play a note', advanced: 'start audio and play' }, padL + 6, padT + 14, { color: css('--muted') });
  F.read();
}, pcv);

// ---- view 3: a whistle, cut through ------------------------------------------------------------------------
// The cup under the bell, its annular slit, the jet crossing the cut-up to the bell's lip, and the bell,
// stopped at the top, to scale; the steam inside tinted by how much of it there is.
const bcv = $('#bell'), bellTools = viewTools(bcv, UNITS);
animate(() => {
  const { ctx, w, h } = fit(bcv);
  ctx.clearRect(0, 0, w, h);
  ctx.font = '10px "Forte Sans", system-ui, sans-serif';
  if (!W) return;
  const m = msg && msg.key === focus ? msg : null, open = m ? (m.keys.find((k) => k.key === focus)?.lift ?? 0) : 0;
  const T = m ? m.wall : shell.P.start === 'cold' ? shell.P.airTemp : HOT, x = m ? m.steam : M.bellSteam(T + 273.15);
  const total = W.L + W.W + 0.5 * W.D, s = Math.min((h - 26) / total, (0.42 * w) / W.D), cx = 0.3 * w;
  const bw = W.D * s, bL = W.L * s, gap = W.W * s, cupH = Math.max(8, 0.35 * W.D * s), yCup = h - 12, yLip = yCup - cupH - gap, yTop = yLip - bL;
  // the cup and its stem
  ctx.fillStyle = '#5e5a55'; ctx.fillRect(cx - 4, yCup, 8, 12);
  ctx.fillStyle = '#7a6a50'; ctx.beginPath(); ctx.roundRect(cx - bw / 2 - 2, yCup - cupH, bw + 4, cupH, 3); ctx.fill();
  // the jet: a sheet of steam from the slit round the cup's rim up to the lip, spreading as it goes
  if (open > 0.01) {
    for (const side of [-1, 1]) {
      const x0 = cx + side * (bw / 2 + 1), sp = Math.max(1.5, 0.25 * gap);
      const g = ctx.createLinearGradient(0, yCup - cupH, 0, yLip);
      g.addColorStop(0, `rgba(240, 240, 240, ${0.7 * open})`); g.addColorStop(1, `rgba(240, 240, 240, ${0.25 * open})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0 - 1, yCup - cupH); ctx.lineTo(x0 + 1, yCup - cupH); ctx.lineTo(x0 + sp, yLip); ctx.lineTo(x0 - sp, yLip); ctx.closePath(); ctx.fill();
    }
  }
  // the bell: copper, stopped at the top, its gas inside
  ctx.fillStyle = `rgba(235, 235, 235, ${0.08 + 0.35 * (x / M.xHot())})`; ctx.fillRect(cx - bw / 2, yTop, bw, bL);
  ctx.strokeStyle = wallColour(T); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - bw / 2, yLip); ctx.lineTo(cx - bw / 2, yTop); ctx.lineTo(cx + bw / 2, yTop); ctx.lineTo(cx + bw / 2, yLip); ctx.stroke(); ctx.lineWidth = 1;
  // dimensions
  ctx.fillStyle = css('--muted'); ctx.strokeStyle = css('--muted'); ctx.textAlign = 'left';
  const dx = cx + bw / 2 + 10;
  const dim = (y1, y2, label) => { if (!viewLevel()) return; ctx.beginPath(); ctx.moveTo(dx, y1); ctx.lineTo(dx, y2); ctx.moveTo(dx - 3, y1); ctx.lineTo(dx + 3, y1); ctx.moveTo(dx - 3, y2); ctx.lineTo(dx + 3, y2); ctx.stroke(); say(ctx, label, dx + 7, (y1 + y2) / 2 + 3, { color: css('--muted') }); };
  dim(yTop, yLip, { basic: 'the bell: longer is lower', advanced: `bell ${len(W.L)}` });
  dim(yLip, yCup - cupH, { basic: 'steam blows across here', advanced: `cut-up ${mm(W.W)}` });
  say(ctx, { advanced: `Ø${mm(W.D)}` }, cx, yTop - 4 > 10 ? yTop - 4 : yTop + 12, { align: 'center', color: css('--muted') });
  const tx = Math.max(dx + 90, 0.62 * w);
  const lines = m && open > 0.01
    ? [`slit ${gauge(m.pSlit / PSI, bellTools, 1)}`, `jet leaves at ${m.Ux.toFixed(0)} m/s`, `reaches the lip at ${m.Ue.toFixed(0)} m/s`, `jet delay θ ${m.theta.toFixed(1)} (voiced at ${M.THETA})`]
    : ['valve shut', `voiced for ${gauge(M.P_DESIGN / PSI, bellTools)}, θ ${M.THETA}`];
  say(ctx, { basic: open > 0.01 ? 'blowing' : 'shut', advanced: lines.join('\n') }, viewLevel() === 2 ? Math.min(tx, w - 150) : tx, 16);
}, bcv);

update();
warmUp();
