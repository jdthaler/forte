// clavecin-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { TUNING_KEEP, tuningRatio } from '../../shared/tuning.js';
import { INSTRUMENT, KEY_LO, KEY_HI } from './clavecin-instrument.js';
import { wasmModel } from './clavecin-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const M = await wasmModel();

const $ = (s) => document.querySelector(s);
const HIST_SEC = 10, FLASH = 0.12; // s: the history's span, and how long a spark's flash lasts
const BRONZE = '#b8894a', SILK = '#d8d2c0', BRASS_W = '#c9a640', IRON = '#6a6660', LIMIT = '#9fb4c8', RATE = '#c98aff';
let focus = 84, msg = null, clock = 0, dark = false;
const hist = { t: new Float64Array(2048), V: new Float64Array(2048), VB: new Float64Array(2048), rate: new Float64Array(2048), n: 0 };
const flashes = new Map(); // key → { A, B, lever }: when its last sparks flew (the page's clock)
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers

const shell = createShell({
  ...INSTRUMENT,
  base: 72,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; shell.keys.focus?.(key); update(); },
  onParam: (id) => { if (['eta', 'strike', 'unison', 'fullRange', '*', ...TUNING_KEEP].includes(id)) { rowCache = null; update(); } },
  onMessage: (m) => {
    if (m.type !== 'charge') return;
    msg = m;
    clock += (2 * 128) / m.fs;
    for (const p of m.pairs) {
      if (!(p.flags & 19)) continue;
      const f = flashes.get(p.key) ?? { A: -1, B: -1, lever: -1 };
      if (p.flags & 1) f.A = clock;
      if (p.flags & 2) f.B = clock;
      if (p.flags & 16) f.lever = clock;
      flashes.set(p.key, f);
    }
    push({ t: clock, V: m.V / 1000, VB: m.key === focus ? m.VB / 1000 : NaN, rate: m.strokeRate });
    const n = m.pairs.length;
    $('#row-read').textContent = `${n} pair${n === 1 ? '' : 's'} sounding · conductor ${(m.V / 1000).toFixed(1)} kV`;
    $('#charge-read').textContent = `globe ${(m.globe * 1e6).toFixed(2)} µA · clappers ${(m.load * 1e6).toFixed(3)} µA · leak ${(m.leak * 1e6).toFixed(3)} µA · corona ${(m.corona * 1e6).toFixed(2)} µA`;
    if (m.key === focus) pairRead(m);
  },
});

function push(o) {
  const N = hist.t.length, i = hist.n % N;
  for (const k in o) hist[k][i] = o[k];
  hist.n++;
}
const mm = (x, d = 1) => `${(x * 1000).toFixed(d)} mm`;
const cm = (x) => `${(x * 100).toFixed(1)} cm`;
const kv = (v) => `${(v / 1000).toFixed(1)} kV`;
const freqOf = (key) => 440 * 2 ** ((key - 69) / 12) * tuningRatio(shell.P, key);

// The focused key's bell as the engine casts it (the model is deterministic).
let B = null;
function update() {
  const P = shell.P;
  B = M.bell(freqOf(focus), { eta: P.eta, strike: P.strike, fMax: 20000 });
  const top = Math.max(...B.modes.map((m) => m.reach * m.rad)) || 1;
  spectrum.set(0, B.modes.map((m) => ({ f: m.f, alpha: 0.25 + 0.65 * Math.min(1, Math.sqrt((m.reach * m.rad) / top)) })));
  $('#spec-read').textContent = `${noteName(focus)}: a bronze bowl, its modes at 1 : ${(B.modes[1]?.f / B.modes[0].f).toFixed(2)} : ${(B.modes[2]?.f / B.modes[0].f).toFixed(2)}`;
  $('#pair-key').textContent = noteName(focus);
  if (!msg || msg.key !== focus) pairRead(null);
}
function pairRead(m) {
  const P = shell.P, r = M.clapperRadius(P.ball, focus);
  const rows = [
    `bells ${cm(B.D)} across, ${B.mass < 1 ? `${(B.mass * 1000).toFixed(0)} g` : `${B.mass.toFixed(2)} kg`}, ${(B.C * 1e12).toFixed(1)} pF with its wire`,
    `clapper ${mm(2 * r)} across, ${(M.clapperMass(r) * 1000).toFixed(2)} g, ${mm(P.gap)} from each bell`,
  ];
  if (m) {
    rows.push(`second bell ${kv(m.VB)} · lever ${m.lever >= 0.999 ? 'on earth' : m.lever <= 0.001 ? 'on the charged rod' : `${mm((1 - m.lever) * M.LEVER_GAP)} from earth`}`);
    rows.push(`${m.strokeRate.toFixed(1)} strokes, ${m.sparkRate.toFixed(1)} sparks a second · last stroke ${(100 * m.strokeV).toFixed(1)} cm/s`);
    rows.push(Math.abs(m.V - m.Vi) > 6000 ? (m.V > m.Vi ? 'the indicator rings: the globe is charging the conductor' : 'the indicator rings: the charge has run low') : 'the indicator hangs still');
  } else rows.push('play the key to set its clapper going');
  $('#pair-info').innerHTML = rows.map((s) => `<span>${s}</span>`).join('');
}

// A spark: a small star, bright as it flies and fading over FLASH seconds.
function star(ctx, x, y, age, size) {
  const a = 1 - age / FLASH;
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#e8f0ff'; ctx.fillStyle = '#ffffff'; ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 4 + 0.3; ctx.moveTo(x - size * Math.cos(t), y - size * Math.sin(t)); ctx.lineTo(x + size * Math.cos(t), y + size * Math.sin(t)); }
  ctx.stroke();
  ctx.shadowColor = '#9fb8ff'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, size / 3), 0, 2 * Math.PI); ctx.fill();
  ctx.restore();
}

// ---- view 1: the row of bells --------------------------------------------------------------------------
// Every pair along the rod, to scale (a log scale with the full range open), each clapper where the
// engine has it, and a flash at each spark.
const rcv = $('#row'), rowHands = handles(shell, rcv);
let rowCache = null;
function rowGeom(w, h) {
  const [lo, hi] = shell.P.fullRange ? INSTRUMENT.range : [KEY_LO, KEY_HI];
  return { lo, hi, cw: (w - 12) / (hi - lo + 1), x0: 6, rod: 0.2 * h };
}
animate(() => {
  const { ctx, w, h } = fit(rcv);
  ctx.clearRect(0, 0, w, h);
  rowHands.begin(ctx);
  ctx.font = '10px "Forte Sans", system-ui, sans-serif';
  const P = shell.P, R = rowGeom(w, h), n = R.hi - R.lo + 1, ink = css('--muted');
  if (!rowCache || rowCache.lo !== R.lo || rowCache.hi !== R.hi) {
    const D = [];
    for (let k = R.lo; k <= R.hi; k++) D.push(M.bell(freqOf(k), { fMax: 2000 }).D);
    rowCache = { lo: R.lo, hi: R.hi, D, Dmax: Math.max(...D), Dmin: Math.min(...D) };
  }
  const C = rowCache, logScale = n > 30;
  const big = Math.min(0.5 * R.cw - 1, 0.36 * h); // the largest bell's width
  const size = (D) => (logScale ? 0.25 + 0.75 * (Math.log(D / C.Dmin) / Math.log(C.Dmax / C.Dmin)) : D / C.Dmax) * big;
  // the rod on its silk cords
  ctx.strokeStyle = SILK; ctx.beginPath(); ctx.moveTo(R.x0 + 10, 0); ctx.lineTo(R.x0 + 10, R.rod); ctx.moveTo(w - 16, 0); ctx.lineTo(w - 16, R.rod); ctx.stroke();
  ctx.strokeStyle = IRON; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(R.x0, R.rod); ctx.lineTo(w - 6, R.rod); ctx.stroke(); ctx.lineWidth = 1;
  const live = new Map((msg ? msg.pairs : []).map((p) => [p.key, p.x]));
  const lip = R.rod + 0.16 * h + big / 2, earth = Math.min(h - 18, lip + 0.14 * h);
  for (let i = 0; i < n; i++) {
    const key = R.lo + i, cx = R.x0 + (i + 0.5) * R.cw, r = Math.max(1.5, size(C.D[i]) / 2), g = Math.max(1, 0.15 * r);
    const ax = cx - r - g, bx = cx + r + g;
    for (const [x, wire] of [[ax, BRASS_W], [bx, SILK]]) {
      ctx.strokeStyle = wire; ctx.beginPath(); ctx.moveTo(x, R.rod); ctx.lineTo(x, lip - r); ctx.stroke();
      ctx.fillStyle = BRONZE; ctx.beginPath(); ctx.arc(x, lip, r, Math.PI, 2 * Math.PI); ctx.closePath(); ctx.fill();
    }
    rowHands.note({ box: [cx - R.cw / 2, R.rod, cx + R.cw / 2, earth], key });
    const xr = live.get(key), sounding = xr !== undefined;
    ctx.strokeStyle = SILK; ctx.beginPath(); ctx.moveTo(cx, R.rod); ctx.lineTo(cx + (sounding ? xr * g : 0), lip - 0.3 * r); ctx.stroke();
    ctx.fillStyle = sounding ? css('--accent') : '#8a7a5a';
    ctx.beginPath(); ctx.arc(cx + (sounding ? xr * g : 0), lip - 0.3 * r, Math.max(1.2, 0.18 * r), 0, 2 * Math.PI); ctx.fill();
    const f = flashes.get(key);
    if (f) {
      star(ctx, ax + r, lip - 0.3 * r, clock - f.A, Math.max(3, 0.4 * r));
      star(ctx, bx - r, lip - 0.3 * r, clock - f.B, Math.max(3, 0.4 * r));
      star(ctx, bx, earth - 4, clock - f.lever, Math.max(4, 0.6 * r));
    }
    // the lever under the second bell: up on earth while its key is held
    const y = sounding ? 1 : 0;
    ctx.strokeStyle = IRON; ctx.beginPath(); ctx.moveTo(bx, lip); ctx.lineTo(bx, earth - 8 + 6 * (1 - y)); ctx.stroke();
    if (key === focus) { ctx.strokeStyle = css('--accent-2'); ctx.strokeRect(cx - R.cw / 2 + 1, R.rod + 4, R.cw - 2, earth - R.rod - 2); }
  }
  ctx.fillStyle = ink;
  ctx.fillRect(R.x0, earth, w - 12, 2); // the earthed rod
  const quiet = { color: ink };
  say(ctx, { basic: 'low notes', advanced: noteName(R.lo) }, R.x0, h - 4, quiet);
  say(ctx, { basic: 'high notes →', advanced: noteName(R.hi) }, w - 6, h - 4, { align: 'right', ...quiet });
  say(ctx, { basic: 'a rod to the ground', advanced: logScale ? 'bells on a log scale · the earthed rod' : 'bells to scale · the earthed rod' }, w / 2, h - 4, { align: 'center', ...quiet });
  say(ctx, { basic: 'a rod full of electric charge', advanced: 'the charged rod, on silk' }, R.x0 + 16, R.rod - 6, quiet);
  if (!logScale) scaleBar(ctx, w - 110, R.rod - 8, (100 * C.Dmax) / big, 'cm', { want: 50 });
}, rcv);

// ---- view 2: the charge ---------------------------------------------------------------------------------
const ccv = $('#charge'), chargeTools = viewTools(ccv, { span: { label: 'Time', options: { s3: '3 s', s10: '10 s' }, value: 's10' } });
animate(() => {
  const { ctx, w, h } = fit(ccv);
  ctx.clearRect(0, 0, w, h);
  const adv = viewLevel() === 2, secs = adv && chargeTools.span === 's3' ? 3 : HIST_SEC, N = hist.t.length, n = Math.min(hist.n, N), t0 = clock - secs;
  const P = shell.P;
  let hi = (P.limit / 1000) * 1.15, rMax = 15;
  for (let j = 0; j < n; j++) { const i = (hist.n - 1 - j) % N; if (hist.t[i] < t0) break; hi = Math.max(hi, hist.V[i] * 1.05); rMax = Math.max(rMax, 1.15 * hist.rate[i]); }
  const F = frame(ctx, w, h, { x: { lo: -secs, hi: 0, name: 'time', unit: 's', words: ['earlier', 'now'] }, y: { lo: 0, hi, name: 'voltage', unit: 'kV', words: ['little charge', 'much charge'] }, y2: adv ? { lo: 0, hi: rMax, name: 'strokes', unit: 'per s' } : null });
  const { Y, box: { l: padL, r: right, t: padT, b: floor } } = F, YR = (r) => floor - (r / rMax) * (floor - padT), X = (t) => F.X(t - clock);
  const line = (arr, Yf, col) => {
    ctx.strokeStyle = col; ctx.beginPath();
    let started = false;
    for (let j = n - 1; j >= 0; j--) {
      const i = (hist.n - 1 - j) % N, t = hist.t[i], v = arr[i];
      if (t < t0 || !Number.isFinite(v)) { started = false; continue; }
      if (started) ctx.lineTo(X(t), Yf(v)); else { ctx.moveTo(X(t), Yf(v)); started = true; }
    }
    ctx.stroke();
  };
  ctx.strokeStyle = LIMIT; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(padL, Y(P.limit / 1000)); ctx.lineTo(right, Y(P.limit / 1000)); ctx.stroke(); ctx.setLineDash([]);
  line(hist.rate, YR, RATE);
  ctx.lineWidth = 1.8; line(hist.VB, Y, css('--accent-2')); line(hist.V, Y, css('--accent')); ctx.lineWidth = 1;
  if (!n) say(ctx, { basic: 'play a note', advanced: 'start audio and play' }, padL + 6, padT + 14, { color: css('--muted') });
  F.read();
}, ccv);

// ---- view 3: a pair, close up -------------------------------------------------------------------------
// The two bowls to scale, mouths down, the clapper between their lips where the engine has it, the
// lever below on its charged rod or the earthed one; in the dark, only the sparks and the corona.
const pcv = $('#pair'), pairHands = handles(shell, pcv), darkBtn = $('#dark');
darkBtn.addEventListener('click', () => { dark = !dark; darkBtn.setAttribute('aria-pressed', String(dark)); });
animate(() => {
  const { ctx, w, h } = fit(pcv);
  ctx.clearRect(0, 0, w, h);
  pairHands.begin(ctx);
  if (!B) return;
  const P = shell.P, m = msg && msg.key === focus ? msg : null, live = msg?.pairs.find((p) => p.key === focus);
  if (dark) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); }
  ctx.font = '10px "Forte Sans", system-ui, sans-serif';
  const R = B.D / 2, g = P.gap, r = M.clapperRadius(P.ball, focus);
  // the bowls as large as fit, leaving room below their label for the lever between its two rods
  const span = 4 * R + 2 * (g + r) + 0.02, room = 0.86 * h - 52;
  const s = Math.max(1, Math.min((0.92 * w) / span, (0.42 * h) / (R + 0.01), room / (R + M.LEVER_GAP), (room - 14) / R));
  const cx = w / 2, rodY = 14, lipY = rodY + 0.14 * h + R * s, aX = cx - (R + g + r) * s, bX = cx + (R + g + r) * s;
  const strikeY = lipY - P.strike * B.H * s, x = live ? live.x * g : 0, clX = cx + x * s;
  const leverRodY = h - 14, earthY = leverRodY - Math.max(14, M.LEVER_GAP * s), y = m ? m.lever : live ? 1 : 0;
  const leverY = leverRodY - y * (leverRodY - earthY);
  const glow = (P.limit > 0 ? Math.min(1, (m ? m.V : P.limit) / 20000) : 0);
  if (!dark) {
    ctx.strokeStyle = IRON; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0.05 * w, rodY); ctx.lineTo(0.95 * w, rodY); ctx.stroke(); ctx.lineWidth = 1;
    const quiet = { color: css('--muted') };
    say(ctx, { basic: 'charged rod', advanced: `charged rod · ${kv(m ? m.V : P.limit)}` }, 0.05 * w, rodY + 13, quiet);
    say(ctx, { basic: 'the clapper swings between them' }, 0.05 * w, h - 5, quiet);
    scaleBar(ctx, w - 100, rodY + 14, 100 / s, 'cm', { want: 50 });
    // bell A on its brass wire, bell B on silk with its wire down to the lever
    ctx.strokeStyle = BRASS_W; ctx.beginPath(); ctx.moveTo(aX, rodY); ctx.lineTo(aX, lipY - R * s); ctx.stroke();
    ctx.strokeStyle = SILK; ctx.beginPath(); ctx.moveTo(bX, rodY); ctx.lineTo(bX, lipY - R * s); ctx.stroke();
    ctx.strokeStyle = BRASS_W; ctx.beginPath(); ctx.moveTo(bX + 0.6 * R * s, lipY - 0.4 * R * s); ctx.lineTo(bX + 0.6 * R * s, leverY); ctx.stroke();
    for (const [X0, tint] of [[aX, 1], [bX, m ? Math.max(0, Math.min(1, m.VB / Math.max(1, m.V))) : 1]]) {
      ctx.fillStyle = BRONZE; ctx.beginPath(); ctx.arc(X0, lipY, R * s, Math.PI, 2 * Math.PI); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `rgba(159, 184, 255, ${0.15 + 0.6 * tint * glow})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X0, lipY, R * s + 2, Math.PI, 2 * Math.PI); ctx.stroke(); ctx.lineWidth = 1;
    }
    // the clapper on its silk
    ctx.strokeStyle = SILK; ctx.beginPath(); ctx.moveTo(cx, rodY + 4); ctx.lineTo(clX, strikeY); ctx.stroke();
    ctx.fillStyle = '#d9b860'; ctx.beginPath(); ctx.arc(clX, strikeY, Math.max(2, r * s), 0, 2 * Math.PI); ctx.fill();
    // the lever, the charged rod it rests on, the earthed rod above it
    ctx.fillStyle = IRON; ctx.fillRect(bX - 0.2 * R * s, leverRodY, 0.8 * R * s + 20, 3);
    ctx.fillStyle = '#4a7a4a'; ctx.fillRect(bX - 0.2 * R * s, earthY - 3, 0.8 * R * s + 20, 3);
    ctx.strokeStyle = IRON; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bX - 0.2 * R * s - 30, leverY + 6); ctx.lineTo(bX + 0.6 * R * s + 14, leverY); ctx.stroke(); ctx.lineWidth = 1;
    say(ctx, { basic: 'to the ground', advanced: 'earthed rod' }, bX - 0.2 * R * s - 4, earthY, { align: 'right', ...quiet });
    say(ctx, { advanced: 'charged rod' }, bX - 0.2 * R * s - 4, leverRodY + 10, { align: 'right', ...quiet });
  } else {
    // in the dark: the corona's glow at the rod, faint outlines, and the sparks
    ctx.strokeStyle = `rgba(150, 110, 255, ${0.15 + 0.5 * glow * Math.min(1, (m?.corona ?? 0) / 2e-7)})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0.05 * w, rodY); ctx.lineTo(0.95 * w, rodY); ctx.stroke(); ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(120, 130, 170, 0.25)';
    for (const X0 of [aX, bX]) { ctx.beginPath(); ctx.arc(X0, lipY, R * s, Math.PI, 2 * Math.PI); ctx.stroke(); }
  }
  if (!dark) pairHands.handle({ x: cx, y: strikeY, params: ['strike'], cursor: 'ns-resize', set: (nx, ny) => ({ strike: (lipY - ny) / (B.H * s) }) });
  const f = flashes.get(focus), big = Math.max(5, 2.2 * r * s);
  if (f) {
    star(ctx, aX + R * s, strikeY, clock - f.A, big);
    star(ctx, bX - R * s, strikeY, clock - f.B, big);
    star(ctx, bX + 0.6 * R * s, (earthY + leverRodY) / 2, clock - f.lever, 1.6 * big);
  }
  say(ctx, { basic: dark ? 'sparks, as you would see them in the dark' : null, advanced: `${cm(B.D)} bowls · gaps ${mm(g)}` }, cx, lipY + 15, { align: 'center', color: dark ? '#8890b0' : css('--muted') });
}, pcv);

update();
