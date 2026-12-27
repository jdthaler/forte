// voice-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { tunedFreq } from '../../shared/tuning.js';
import { INSTRUMENT } from './voice-instrument.js';
import { VOWEL_NAMES, vowelLabel, singerOf, tractLength } from './voice-params.js';
import { wasmModel } from './voice-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'), { fLo: 40, fHi: 12000 });
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 57, state = null, stateAt = 0, cycle = null;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'vowel', step: 0.25 },
  holdHint: { ms: 400, text: 'Hold the key down: the singer sings as long as it is held.' },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onMessage: (m) => {
    if (m.type === 'state') { state = m; stateAt = performance.now(); }
    else if (m.type === 'cycle') cycle = m;
  },
  onNoteOn: (key) => { focus = key; shell.keys.focus(key); update(); },
  onParam: () => update(),
});

const live = () => (state && state.key === focus && performance.now() - stateAt < 300 ? state : null);
const fmtHz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(f < 100 ? 1 : 0)} Hz`);
const SECTIONS = model.SECTIONS;

// The tract the focused key sings through: its vowel and jaw as the engine has them, or as the
// controls would make them.
function tract(P) {
  const st = live(), length = (st ? st.length : tractLength(P, focus)) / 100, f = tunedFreq(P, focus);
  const vowel = st ? st.vowel : P.vowel;
  const jaw = st ? st.jaw : P.tuning ? model.jawFor(vowel, P.larynx * 1e-4, f, length) : 0;
  const areas = model.areas(vowel, P.larynx * 1e-4, SECTIONS, jaw);
  return { st, f, length, vowel, jaw, areas, formants: model.formants(areas, length, 4) };
}

// what formant tuning has done to the mouth: the jaw opened (past its usual most, wide) or, for a note
// that leaves F1 behind, the lips drawn in; and the tract, drawn shorter for some high notes
const mouth = (J) => (J > 0.01 ? `jaw ${(J * 100).toFixed(0)} % open` : J < -0.01 ? `lips ${(-J * 100).toFixed(0)} % closer` : '');
const cm = (t) => `${(t.length * 100).toFixed(1)} cm`;

let T = null;
function update() {
  const P = shell.P;
  T = tract(P);
  $('#focus-name').textContent = noteName(focus);
  spectrum.set(T.f, T.formants.map((f, i) => ({ f, alpha: 0.9 - 0.15 * i })));
  $('#tract-read').textContent = `${P.singer === 'choir' ? `${singerOf(focus)[0]} · ` : ''}${vowelLabel(T.vowel)}${mouth(T.jaw) ? ` · ${mouth(T.jaw)}` : ''} · ${cm(T)}`;
  info();
}

function info() {
  const P = shell.P, st = live(), t = T ?? tract(P);
  const rows = [
    ['note', `${noteName(focus)} · ${fmtHz(t.f)}${st && st.f > 0 ? ` · sung at ${fmtHz(st.f)}` : ''}`],
    ['folds', st ? `tension Q ${st.Q.toFixed(2)} (Ishizaka and Flanagan’s folds × ${st.Q.toFixed(2)} stiffer, ÷ ${st.Q.toFixed(2)} lighter) · the glottis ${Math.max(0, Math.min(st.a1, st.a2)).toFixed(1)} mm² open now` : `${P.gap.toFixed(1)} mm² apart at rest, ${(P.thick * 100).toFixed(0)} % thick`],
    ['lungs', st ? `${st.Ps.toFixed(1)} cm H₂O · flow ${st.U.toFixed(0)} cm³/s` : `${P.pressure.toFixed(1)} cm H₂O, more for higher notes and harder keys`],
    ['tract', `${P.singer === 'choir' ? `${singerOf(focus)[0]}, ` : ''}${cm(t)}, ${vowelLabel(t.vowel)}${mouth(t.jaw) ? `, the ${mouth(t.jaw)}` : ''}`],
    ['formants', t.formants.map((f, i) => `F${i + 1} ${fmtHz(f)}`).join(' · ')],
  ];
  $('#info').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

// ---- views -----------------------------------------------------------------------
const visible = (cv) => cv.offsetParent !== null;
let infoT = 0;
animate((t) => { if (t - infoT > 250) { infoT = t; if (live()) update(); else if (visible($('#info'))) info(); } });

// One cycle, periodic, read at phase u in [0, 1) (linear between its samples).
const at = (a, u) => { const x = u * a.length, i = Math.floor(x) % a.length, j = (i + 1) % a.length, f = x - Math.floor(x); return a[i] + (a[j] - a[i]) * f; };

// The folds in cross-section, slowed down: one cycle every 1.5 s.
animate((t) => {
  const cv = $('#folds');
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const P = shell.P, LG = model.LG * 1e3; // mm
  const st = live(), c = st && cycle && cycle.key === focus ? cycle : null;
  const u = (t / 1500) % 1;
  // each mass's edge: half the glottis's width there, mm (shut: 0)
  const half = (x) => Math.max(0, (P.gap + 2 * LG * x) / (2 * LG));
  const x1 = c ? at(c.x1, u) : 0, x2 = c ? at(c.x2, u) : 0;
  const top = c ? Math.max(0.05, ...c.x1.map((x) => half(x)), ...c.x2.map((x) => half(x))) : Math.max(0.05, half(0));
  const acc = css('--accent'), acc2 = css('--accent-2'), grid = css('--grid'), muted = css('--muted'), text = css('--text');
  const flowH = Math.max(20, h * [0.3, 0.38, 0.46][viewLevel()]), foldH = h - flowH - 8;
  const cx = w / 2, scale = Math.min(w * 0.18, 60) / top; // px per mm of opening
  const body = Math.min(w * 0.3, 120);
  // the two masses of each fold: lower (thick) and upper (thin), drawn up the airway
  const yBot = foldH * 0.85, yMid = foldH * 0.85 - foldH * 0.45, yTop = yMid - foldH * 0.12;
  ctx.fillStyle = acc;
  for (const s of [-1, 1]) {
    const e1 = cx + s * half(x1) * scale, e2 = cx + s * half(x2) * scale, wall = cx + s * (half(x1) * scale + body);
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(wall, yBot + 6); ctx.lineTo(e1 + s * 3, yBot); ctx.lineTo(e1, yMid); ctx.lineTo(wall, yMid); ctx.closePath(); ctx.fill();
    ctx.fillStyle = acc2;
    ctx.beginPath(); ctx.moveTo(wall, yMid); ctx.lineTo(e2, yMid); ctx.lineTo(e2 + s * 2, yTop); ctx.lineTo(wall, yTop - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = acc;
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = muted; ctx.font = '10px "Forte Sans", system-ui, sans-serif'; ctx.textAlign = 'center';
  if (foldH > 60) { say(ctx, { basic: 'air from the lungs ↑', advanced: 'from the lungs ↑' }, cx, Math.min(foldH - 2, yBot + 18), { align: 'center', color: muted }); say(ctx, { basic: '↑ to the mouth', advanced: '↑ to the tract' }, cx, Math.max(11, yTop - 10), { align: 'center', color: muted }); }
  scaleBar(ctx, 10, 22, 1 / scale, 'mm of opening', { want: 50 });
  // the flow over the cycle
  const f0 = st ? st.f || st.fT : 0, most = c ? Math.max(1, ...c.U) : 1;
  const F = frame(ctx, w, flowH, { top: h - flowH, x: { lo: 0, hi: f0 ? 1000 / f0 : 1, ticks: f0 ? undefined : [], name: 'time, one cycle', short: 'time', unit: 'ms', words: ['one cycle', 'later'] }, y: { lo: 0, hi: 1.08 * most, ticks: c ? undefined : [], name: 'flow', unit: 'cm³/s', words: ['shut', 'open'] } });
  const { l: xl, r: xr, b: y0, t: y1 } = F.box;
  ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(xl, y0); ctx.lineTo(xr, y0); ctx.stroke();
  if (c) {
    const Umax = Math.max(1, ...c.U);
    ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const X = xl + ((xr - xl) * i) / 60, Y = F.Y(Math.max(0, at(c.U, (i / 60) % 1))); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }
    ctx.stroke(); ctx.lineWidth = 1;
    const xm = xl + (xr - xl) * u;
    ctx.strokeStyle = text; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(xm, y0); ctx.lineTo(xm, y1); ctx.stroke(); ctx.setLineDash([]);
    const shut = c.x1.filter((x, i) => Math.min(half(x), half(c.x2[i])) <= 0).length / c.x1.length;
    $('#folds-read').textContent = `${fmtHz(st.f || st.fT)} · shut ${(shut * 100).toFixed(0)} % of each cycle · peak flow ${Umax.toFixed(0)} cm³/s`;
  } else {
    const text = st ? 'the folds are not moving: only breath' : 'play a note';
    say(ctx, { basic: text, advanced: text }, (xl + xr) / 2, (y0 + y1) / 2 + 3, { align: 'center', color: muted });
    $('#folds-read').textContent = '';
  }
}, $('#folds'));

// The tract's profile, and its transfer with the formants and the note's harmonics.
const F_MAX = 5000;
const tractTools = viewTools($('#tract'), { range: { label: 'Range', options: { r40: '40 dB', r70: '70 dB' } } });
animate(() => {
  const cv = $('#tract');
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  if (!T) return;
  const P = shell.P, acc = css('--accent'), acc2 = css('--accent-2'), grid = css('--grid'), muted = css('--muted');
  const profH = Math.max(30, h * (viewLevel() === 2 ? 0.38 : 0.45)), x0 = 10, x1 = w - 10, cy = profH / 2 + 2;
  const rMax = Math.sqrt(9e-4 / Math.PI), sy = (profH / 2 - 4) / rMax;
  ctx.fillStyle = acc2; ctx.globalAlpha = 0.75; ctx.beginPath();
  const n = T.areas.length, X = (i) => x0 + ((x1 - x0) * i) / n;
  ctx.moveTo(X(0), cy);
  for (let i = 0; i < n; i++) { const r = Math.sqrt(T.areas[i] / Math.PI) * sy; ctx.lineTo(X(i), cy - r); ctx.lineTo(X(i + 1), cy - r); }
  for (let i = n - 1; i >= 0; i--) { const r = Math.sqrt(T.areas[i] / Math.PI) * sy; ctx.lineTo(X(i + 1), cy + r); ctx.lineTo(X(i), cy + r); }
  ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = muted; ctx.font = '10px "Forte Sans", system-ui, sans-serif';
  say(ctx, { basic: 'vocal folds', advanced: 'folds' }, x0, profH - 1, { color: muted });
  say(ctx, { basic: 'lips', advanced: 'lips' }, x1, profH - 1, { align: 'right', color: muted });
  scaleBar(ctx, x0 + 6, 14, P.length / (x1 - x0), 'cm', { want: 60 }); // along it, and (upright) across it, as a round tube
  scaleBar(ctx, x1 - 46, cy + 0.5 * sy * 0.01, 100 / sy, 'cm', { want: 0.01 * sy, vertical: true });
  // the transfer, |U_lips / U_glottis|, in dB on a linear frequency axis
  const db = [];
  for (let i = 0; i <= 200; i++) { const f = 20 + ((F_MAX - 20) * i) / 200; db.push(20 * Math.log10(model.transfer(T.areas, T.length, f))); }
  const top = Math.max(...db), range = viewLevel() === 2 && tractTools.range === 'r70' ? 70 : 40;
  const F = frame(ctx, w, h - profH - 4, { top: profH + 4, x: { lo: 0, hi: F_MAX, name: 'frequency', unit: 'Hz', words: ['low tones', 'high tones'] }, y: { lo: top - range, hi: top + 2, name: 'lips’ flow over the folds’', short: 'gain', unit: 'dB', words: ['held back', 'let out'] } });
  const Xf = F.X, y0 = F.box.b, y1 = F.box.t;
  ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.beginPath();
  db.forEach((d, i) => { const f = 20 + ((F_MAX - 20) * i) / 200, Y = F.Y(Math.max(top - range, d)); if (i) ctx.lineTo(Xf(f), Y); else ctx.moveTo(Xf(f), Y); });
  ctx.stroke(); ctx.lineWidth = 1;
  for (let k = 1; k * T.f < F_MAX && k < 200; k++) { ctx.strokeStyle = muted; ctx.beginPath(); ctx.moveTo(Xf(k * T.f), y0); ctx.lineTo(Xf(k * T.f), y0 - 4); ctx.stroke(); }
  ctx.fillStyle = css('--text');
  T.formants.forEach((f, i) => { if (f < F_MAX) say(ctx, { advanced: `F${i + 1}` }, Xf(f), y1 + 10, { align: 'center' }); });
  F.read();
}, $('#tract'));

// The vowel chart: F2 to the left, F1 down, on log axes.
const F1_LO = 200, F1_HI = 1000, F2_LO = 600, F2_HI = 3200;
let pathCache = { key: '', path: [] };
const bark = (f) => 26.81 / (1 + 1960 / f) - 0.53; // the ear's own scale (Traunmüller 1990)
const chartTools = viewTools($('#chart'), { scale: { label: 'Scale', options: { hz: 'Hz', bark: 'Bark' }, title: 'Bark: equal steps sound equally far apart' } });
const chartHands = handles(shell, $('#chart'));
animate(() => {
  const cv = $('#chart');
  if (!visible(cv) || !T) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  chartHands.begin(ctx);
  const P = shell.P, asBark = viewLevel() === 2 && chartTools.scale === 'bark', to = asBark ? bark : (f) => f, how = asBark ? { unit: 'Bark' } : { unit: 'Hz', scale: 'log' };
  const F = frame(ctx, w, h, { x: { lo: to(F2_HI), hi: to(F2_LO), ticks: asBark ? [6, 8, 10, 12, 14, 16] : [3000, 2000, 1500, 1000, 700], name: 'second formant, F2', short: 'F2', words: ['tongue forward', 'tongue back'], ...how }, y: { lo: to(F1_HI), hi: to(F1_LO), ticks: asBark ? [2, 3, 4, 5, 6, 7, 8] : [1000, 700, 500, 300, 200], name: 'first formant, F1', short: 'F1', words: ['mouth open', 'mouth closed'], ...how } });
  const X = (f2) => F.X(to(f2)), Y = (f1) => F.Y(to(f1)), { l, t, r, b } = F.box;
  // (the vowels named: at Peterson and Barney's averages)
  // the mod wheel's path at this length and larynx tube
  const len = tractLength(P, focus), key = `${len}|${P.larynx}`;
  if (pathCache.key !== key) {
    const path = [];
    for (let v = 0; v <= 4.0001; v += 0.1) { const F = model.formants(model.areas(v, P.larynx * 1e-4, SECTIONS), len / 100, 2); if (F.length === 2) path.push(F); }
    pathCache = { key, path };
  }
  ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 2; ctx.beginPath();
  pathCache.path.forEach(([f1, f2], i) => { if (i) ctx.lineTo(X(f2), Y(f1)); else ctx.moveTo(X(f2), Y(f1)); });
  ctx.stroke(); ctx.lineWidth = 1;
  model.VOWELS.forEach((v, i) => say(ctx, { basic: VOWEL_NAMES[i][0], advanced: VOWEL_NAMES[i][1] }, X(v.F[1]), Y(v.F[0]) - 11, { align: 'center', size: 13, color: css('--muted') }));
  if (T.formants.length >= 2) {
    ctx.fillStyle = css('--accent');
    ctx.beginPath(); ctx.arc(X(T.formants[1]), Y(T.formants[0]), 5, 0, 2 * Math.PI); ctx.fill();
    // dragged, or put where the chart is tapped: the vowel on the path nearest there
    const nearest = (x, y) => {
      const pts = pathCache.path.map(([f1, f2]) => [X(f2), Y(f1)]);
      let best = 0, bd = Infinity;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, ay] = pts[i], dx = pts[i + 1][0] - ax, dy = pts[i + 1][1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - ax - u * dx, y - ay - u * dy);
        if (d < bd) { bd = d; best = (i + u) / 10; }
      }
      return best;
    };
    chartHands.handle({ x: X(T.formants[1]), y: Y(T.formants[0]), params: ['vowel'], area: [l, t, r, b], set: (x, y) => ({ vowel: nearest(x, y) }) });
  }
  F.read();
}, $('#chart'));

update();
