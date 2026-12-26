// brass-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, number, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { INSTRUMENT } from './brass-instrument.js';
import { wasmModel } from './brass-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const M = await wasmModel();

const $ = (s) => document.querySelector(s);
const LIPS = '#9fe39f';
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 58, plan = null, segs = null, Z = null, state = null, bore = null, trace = null;

const shell = createShell({
  ...INSTRUMENT,
  base: 48,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; update(); },
  onParam: (id) => { if (['horn', 'bellSize', 'plunger', '*', ...TUNING_KEEP].includes(id)) update(); },
  onMessage: (m) => {
    if (m.type === 'state') { state = m; read(); } else if (m.type === 'bore') bore = m; else if (m.type === 'trace') trace = m;
  },
});

const len = (L) => (L >= 1 ? `${L.toFixed(2)} m` : `${(L * 100).toFixed(L < 0.1 ? 1 : 0)} cm`);
const ord = (n) => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;
const short = (h) => ['trombone', 'trumpet', 'flugelhorn'][h] ?? 'horn';
const VALVE_NAMES = (v) => (v ? [1, 2, 3].filter((k) => v & (1 << (k - 1))).join('+') : 'open');
// what the player does for the key: the horn's size, the partial, the slide or the valves
function fingering(p) {
  const size = p.octave ? `, built ${p.octave > 0 ? `${2 ** p.octave}× as big` : `${2 ** -p.octave}× smaller`}` : '';
  const hand = p.horn === 0 ? `slide in ${ord(Math.max(1, Math.round(p.position)))} position` : `valves ${VALVE_NAMES(p.valves)}`;
  return `${short(p.horn)}${size} · ${ord(p.partial)} partial · ${hand}`;
}

// The focused key's plan, its bore and its input impedance; the spectrum's markers.
function update() {
  const P = shell.P;
  plan = M.plan(focus, P);
  segs = M.bore(focus, P);
  const f = plan.f, N = 240, lo = 0.5 * f, hi = 16 * f;
  const z = M.impedance(focus, P, 48000, lo, hi, N, P.plunger);
  Z = { lo, hi, mag: z.mag };
  const H = [];
  for (let n = 1; n * f < 20000 && n <= 32; n++) H.push({ f: n * f, alpha: n === 1 ? 0.9 : 0.3 + 0.5 * Math.exp(-n / 12) });
  spectrum.set(f, H);
  $('#horn-key').textContent = noteName(focus);
  $('#imp-read').textContent = `the lips buzz on peak ${plan.partial}, ${plan.fPeak.toFixed(1)} Hz`;
  $('#imp-info').innerHTML = `<span>${noteName(focus)}: ${fingering(plan)}</span>`;
  read();
}

// The readouts: what the player is doing now (the engine's), or the plan before a note sounds.
function read() {
  const s = state && state.key === focus ? state : null;
  const L = segs ? segs.reduce((a, t) => a + t.len, 0) : 0;
  if (!s) {
    if (plan) $('#horn-read').textContent = `${fingering(plan)} · ${len(L)} of tubing`;
    $('#wave-read').textContent = '';
    return;
  }
  const cents = s.fm > 0 ? 1200 * Math.log2(s.fm / s.f) : NaN;
  $('#horn-read').textContent = `${fingering(s)} · ${len(s.length + s.slide)} of tubing`;
  $('#wave-read').textContent = `breath ${(s.pm / 1000).toFixed(1)} kPa · lips swing ${(s.swing * 1000).toFixed(2)} mm`
    + (Number.isFinite(cents) ? ` · ${s.fm.toFixed(1)} Hz, ${cents >= 0 ? '+' : ''}${cents.toFixed(0)} ¢` : '');
}

// ---- view 1: the horn unrolled, with its waves -------------------------------------------------
const hcv = $('#horn'), hornHands = handles(shell, hcv);
animate(() => {
  const { ctx, w, h } = fit(hcv);
  ctx.clearRect(0, 0, w, h);
  hornHands.begin(ctx);
  if (!segs) return;
  const snap = bore && bore.key === focus ? bore : null, s = state && state.key === focus ? state : null;
  const total = snap ? snap.length : segs.reduce((a, t) => a + t.len, 0);
  const adv = viewLevel() === 2, below = Math.round(0.34 * h + 6 + (viewLevel() ? 14 : 4)), quiet = { color: css('--muted') };
  let peak = 1000;
  if (snap) { peak = 1; for (let i = 0; i < snap.pf.length; i++) peak = Math.max(peak, Math.abs(snap.pf[i]), Math.abs(snap.pb[i])); }
  const ten = 10 ** Math.floor(Math.log10(peak)), pk = ten * [1, 1.5, 2, 3, 5, 7, 10].find((m) => m * ten >= peak * 0.999), kPa = pk >= 1000; // a round full scale
  const F = frame(ctx, w, h - below, { top: below, x: { lo: 0, hi: total, name: 'along the bore, from the lips', short: 'along the bore', unit: 'm', words: ['at the lips', 'at the bell'] }, y: { lo: kPa ? -pk / 1000 : -pk, hi: kPa ? pk / 1000 : pk, name: 'pressure', unit: kPa ? 'kPa' : 'Pa', words: ['pull', 'push'] } });
  const { X, box: { l: x0, r: x1, t: g0, b: g1 } } = F, sx = (x1 - x0) / total;
  // the bore: its radius, magnified to fill the top third
  const rMax = Math.max(...segs.map((t) => t.r)), top = 6, bh = 0.34 * h, yc = top + bh / 2, sr = hornHands.steady('radius', (0.48 * bh) / rMax);
  // the long, narrow tubes where the wave steepens, shaded
  const xNl = s ? s.xNl : null;
  if (xNl) { ctx.fillStyle = 'rgba(232, 178, 58, 0.08)'; ctx.fillRect(X(0), top, X(xNl) - X(0), g1 - top); say(ctx, { advanced: 'where the wave steepens' }, X(0) + 4, top + 11, quiet); }
  ctx.fillStyle = 'rgba(232, 178, 58, 0.28)'; ctx.strokeStyle = css('--accent');
  // (stretched to the snapshot's length: the slide where the ear has put it)
  const k = total / Math.max(1e-9, segs.reduce((a, t) => a + t.len, 0)), edge = [];
  let x = 0;
  for (const t of segs) { edge.push([x, t.r]); x += k * t.len; edge.push([x, t.r]); }
  ctx.beginPath();
  edge.forEach(([u, r], i) => (i ? ctx.lineTo(X(u), yc - r * sr) : ctx.moveTo(X(u), yc - r * sr)));
  for (let i = edge.length - 1; i >= 0; i--) ctx.lineTo(X(edge[i][0]), yc + edge[i][1] * sr);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  say(ctx, { basic: 'you blow here', advanced: 'mouthpiece' }, x0, top + bh + 11, quiet);
  say(ctx, { basic: 'the bell', advanced: `bell · radius × ${Math.round(sr / sx)}` }, x1, top + bh + 11, { align: 'right', ...quiet });
  scaleBar(ctx, x0 + 0.3 * (x1 - x0), top + bh + 11, 100 / sr, 'cm', { want: 0.3 * bh, vertical: true });
  hornHands.handle({ x: x1 - 2, y: yc - rMax * sr, params: ['bellSize'], cursor: 'ns-resize', set: (_, y) => ({ bellSize: (shell.P.bellSize * (yc - y)) / sr / rMax }) });
  // the waves along it
  const gm = (g0 + g1) / 2, gh = (g1 - g0) / 2;
  ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.moveTo(x0, gm); ctx.lineTo(x1, gm); ctx.stroke();
  if (!snap) { say(ctx, { basic: 'play a key to see its waves', advanced: 'play a key to see its waves' }, (x0 + x1) / 2, gm - 5, { align: 'center', ...quiet }); return; }
  const n = snap.pf.length;
  for (const [arr, col] of [[snap.pb, css('--accent-2')], [snap.pf, css('--accent')]]) {
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < n; i++) { const xx = X(((i + 0.5) / n) * total), yy = gm - (gh * arr[i]) / pk; if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  F.read();
}, hcv);

// ---- view 2: the mouthpiece, the lips and the wave reaching the bell --------------------------
const wcv = $('#wave'), waveTools = viewTools(wcv, {}, { hold: true });
let heldTrace = null;
animate(() => {
  const { ctx, w, h } = fit(wcv);
  ctx.clearRect(0, 0, w, h);
  const adv = viewLevel() === 2;
  if (!(adv && waveTools.held)) heldTrace = trace && { ...trace, pc: trace.pc.slice(), h: trace.h.slice(), pin: trace.pin.slice() };
  const t = heldTrace && heldTrace.key === focus ? heldTrace : null, ms = t && t.dt ? 1000 * t.dt * (t.h.length - 1) : 10;
  // three rows: lips, mouthpiece, bell
  const rows = [[t?.h, LIPS, 'lips', 'the lips open and shut'], [t?.pc, css('--accent-2'), 'cup', 'push of the air at the lips'], [t?.pin, css('--accent'), 'bell', 'what reaches the bell']];
  const foot = viewLevel() === 2 ? 26 : viewLevel() ? 14 : 0, rh = (h - foot) / 3;
  rows.forEach(([arr, col, label, plainly], r) => {
    const n = arr ? arr.length : 0, k = r === 0 ? 1000 : 1; // mm, or Pa
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) { lo = Math.min(lo, arr[i] * k); hi = Math.max(hi, arr[i] * k); }
    if (!arr) { lo = -1; hi = 1; }
    const top = r === 0 ? Math.max(0.01, 1.1 * hi) : 1.1 * Math.max(1, Math.abs(lo), Math.abs(hi)); // the lips' opening from shut (0) up; the pressures about zero
    const last = r === 2, room = viewLevel() === 1 ? 11 : 0, F = frame(ctx, w, rh - room + (last ? foot : 0), { top: rh * r + room, x: last ? { lo: 0, hi: ms, name: 'time', unit: 'ms', words: ['earlier', 'later'] } : null, y: { lo: r === 0 ? 0 : -top, hi: top, name: label, unit: r === 0 ? 'mm' : 'Pa', digits: r === 0 ? undefined : 0 } });
    const { l: x0, r: x1 } = F.box;
    say(ctx, { basic: plainly }, x0, rh * r + 13, { color: css('--muted') });
    if (r) { ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.moveTo(x0, F.Y(0)); ctx.lineTo(x1, F.Y(0)); ctx.stroke(); }
    if (!arr) return;
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < n; i++) { const xx = x0 + (i / (n - 1)) * (x1 - x0), yy = F.Y(Math.max(r === 0 ? 0 : -top, arr[i] * k)); if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
    ctx.stroke(); ctx.lineWidth = 1;
  });
  if (!t) say(ctx, { basic: 'play a key', advanced: 'play a key' }, w / 2, h / 2 - 12, { align: 'center', color: css('--muted') });
}, wcv);

// ---- view 3: the input impedance, with the note's harmonics ------------------------------------
const icv = $('#imp'), impTools = viewTools(icv, { level: { label: '|Z|', options: { log: 'Log', linear: 'Linear' } } });
animate(() => {
  const { ctx, w, h } = fit(icv);
  ctx.clearRect(0, 0, w, h);
  if (!Z || !plan) return;
  const f = plan.f, adv = viewLevel() === 2, linear = adv && impTools.level === 'linear', M6 = 1e6, zs = Z.mag.map((z) => z / M6);
  const zMax = 1.15 * Math.max(...zs), zMin = linear ? 0 : 0.8 * Math.max(1e-6, Math.min(...zs));
  const F = frame(ctx, w, h, { x: { lo: Z.lo, hi: Z.hi, scale: 'log', name: 'frequency', unit: 'Hz', words: ['low notes', 'high notes'] }, y: { lo: zMin, hi: zMax, ...(linear ? {} : { scale: 'log' }), name: '|Z| at the lips', unit: 'MPa·s/m³', words: ['easy to blow', 'pushes back'] } });
  const { X, Y, box: { l: x0, r: x1, t: g0, b: g1 } } = F;
  ctx.strokeStyle = css('--grid');
  for (let n = 1; n * f <= Z.hi; n++) { const xx = X(n * f); ctx.beginPath(); ctx.moveTo(xx, g0); ctx.lineTo(xx, g1); ctx.stroke(); }
  // the peak the lips buzz on
  const xp = X(plan.fPeak);
  ctx.strokeStyle = LIPS; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(xp, g0); ctx.lineTo(xp, g1); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.5; ctx.beginPath();
  zs.forEach((z, i) => { const xx = x0 + (i / (zs.length - 1)) * (x1 - x0), yy = Y(z); if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); });
  ctx.stroke(); ctx.lineWidth = 1;
  for (const n of [1, 2, 4, 8]) if (n * f <= Z.hi * 1.001) say(ctx, { basic: n === 1 ? 'the note' : null, advanced: n === 1 ? 'note' : `${n}` }, X(n * f) + 3, g1 - 4, { color: css('--muted') });
  say(ctx, { basic: 'the lips buzz on this peak', advanced: 'lips' }, xp + 4, g0 + 10, { color: LIPS });
  F.read();
}, icv);

update();
