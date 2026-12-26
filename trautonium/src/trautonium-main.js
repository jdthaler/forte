// trautonium-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './trautonium-instrument.js';
import { wasmModel } from './trautonium-wasm.js';
import { tunedFreq } from '../../shared/tuning.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();
const { V_STRIKE, V_EXT, CAP } = model;
const SWING = V_STRIKE - V_EXT;

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'), { fLo: 25, fHi: 16000 });
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 60, state = null, stateAt = 0;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'f1', step: 50 },
  holdHint: { ms: 400, text: 'Hold the key down: the note sounds while the finger keeps the wire on the rail.' },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onMessage: (m) => { if (m.type === 'state') { state = m; stateAt = performance.now(); } },
  onNoteOn: (key) => { focus = key; shell.keys.focus(key); update(); },
  onParam: () => update(),
});

const live = () => (state && state.key === focus && performance.now() - stateAt < 300 ? state : null);
const fmtR = (r) => (r >= 1e6 ? `${(r / 1e6).toFixed(2)} MΩ` : `${(r / 1e3).toFixed(1)} kΩ`);
const fmtHz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(f < 10 ? 2 : 1)} Hz`);

// What the circuit predicts for the focused key: its note in the keyboard's tuning (the engine's
// keyTarget), the capture window and each divider's pulse.
function predict(P) {
  const st = live();
  const f = st ? st.f : tunedFreq(P, focus);
  const delta = model.window(P.sync, P.supply);
  const divs = [1, 2, 3, 4].map((i) => {
    const n = P[`div${i}`], level = P[`sub${i}`], m = model.lockCount(n, P.slack, delta);
    return { n, level, m, own: n * (1 + P.slack) };
  });
  return { f, delta, divs, st };
}

function update() {
  const P = shell.P, { f, divs } = predict(P);
  $('#focus-name').textContent = noteName(focus);
  const markers = [{ f, alpha: 0.9 }];
  for (const d of divs) if (d.level > 0) markers.push({ f: d.m ? f / d.m : f / d.own, alpha: 0.4 + 0.5 * d.level, color: css('--accent-2') });
  for (let i = 1; i <= 4; i++) if (P[`g${i}`] > 0) markers.push({ f: P[`f${i}`], alpha: 0.25, color: css('--muted') });
  spectrum.set(f, markers);
  info();
}

function info() {
  const P = shell.P, { f, delta, divs, st } = predict(P);
  const R = model.wireR(f, P.supply), g = model.periods(P.supply);
  const rows = [
    ['note', `${noteName(focus)} · ${fmtHz(f)}${st ? ' (sounding)' : ''}`],
    ['wire', `${fmtR(R)} where the finger is, charging ${CAP * 1e9} nF (half as much an octave up)`],
    ['lamp', `strikes at ${V_STRIKE} V, goes out at ${V_EXT} V, charging toward ${P.supply.toFixed(0)} V: a period is RC × ${g.toFixed(3)} = ${(1000 / f).toFixed(2)} ms`],
    ['sync', `${(P.sync * SWING).toFixed(2)} V a flash: a divider fires with the master when its own firing is due within ${(100 * delta).toFixed(1)} % of its period (the slack is ${(100 * P.slack / (1 + P.slack)).toFixed(1)} %)`],
    ...divs.map((d, i) => {
      const measured = st && st.counts[i] > 0 ? st.counts[i] : null;
      const m = measured ?? d.m, what = m ? `every ${m === 1 ? '' : `${ordinal(m)} `}flash${m !== d.n ? ` (a pulse early: ÷${m})` : ''} · ${fmtHz(f / m)}`
        : `slips: runs on its own at ${fmtHz(f / d.own)}, ${(1200 * Math.log2(d.own / d.n)).toFixed(0)} ¢ flat of f/${d.n}`;
      return [`÷${d.n}${d.level > 0 ? '' : ' (off)'}`, what];
    }),
  ];
  if (st) rows.push(['pressure', `${(100 * st.p).toFixed(0)} % · first circuit at ${fmtHz(st.f1)}`]);
  $('#info').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}
const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

// ---- views -----------------------------------------------------------------------
const visible = (cv) => cv.offsetParent !== null;
let infoT = 0;
animate((t) => { if (t - infoT > 250 && visible($('#info'))) { infoT = t; info(); } });

// The lamps: each one's capacitor voltage, from the model's charging curve V = S + (V_e − S) e^(−x g / r)
// (x in master periods, r its time constant over the master's), reset where the engine says it fires.
const lampTools = viewTools($('#lamps'), { shown: { label: 'Flashes shown', options: { auto: 'As needed', f6: '6', f25: '25' } } });
animate((t) => {
  const cv = $('#lamps');
  if (!visible(cv)) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const P = shell.P, { f, divs } = predict(P), S = P.supply, g = model.periods(S), K = P.sync * SWING;
  const st = live();
  const on = divs.map((d, i) => ({ ...d, m: st && st.counts[i] > 0 ? st.counts[i] : st ? 0 : d.m })).filter((d) => d.level > 0); // the dividers that sound
  const lamps = [{ n: 1, level: P.master, m: 1, own: 1, master: true }, ...on];
  const adv = viewLevel() === 2, N = adv && lampTools.shown !== 'auto' ? +lampTools.shown.slice(1) : Math.min(25, Math.max(4, ...lamps.map((l) => (l.m || Math.ceil(l.own)) + 1)));
  const left = [0, 92, 62][viewLevel()];
  const F = frame(ctx, w - left, h, { left, lines: false, x: { lo: 0, hi: (1000 * N) / f, name: 'time', unit: 'ms', words: ['a moment', 'later'] }, y: null });
  const { l: padL, r: right, b: floor } = F.box, rowH = floor / lamps.length, X = (x) => padL + ((right - padL) * x) / N;
  const ink = css('--text'), muted = css('--muted'), grid = css('--grid'), acc = css('--accent'), acc2 = css('--accent-2');
  // the master's flashes, down every row
  ctx.strokeStyle = grid;
  for (let k = 0; k <= N; k++) { ctx.beginPath(); ctx.moveTo(X(k), 0); ctx.lineTo(X(k), floor); ctx.stroke(); }
  lamps.forEach((l, r) => {
    const y0 = r * rowH + rowH * 0.85, y1 = r * rowH + rowH * 0.15;
    const Y = (v) => y0 + ((y1 - y0) * (v - V_EXT)) / SWING;
    // the band the master's kick reaches: a divider in it fires
    if (!l.master && K > 0) { ctx.fillStyle = acc2; ctx.globalAlpha = 0.15; ctx.fillRect(padL, Y(V_STRIKE), right - padL, Y(V_STRIKE - K) - Y(V_STRIKE)); ctx.globalAlpha = 1; }
    ctx.strokeStyle = grid; ctx.setLineDash([3, 3]);
    for (const v of [V_STRIKE, V_EXT]) { ctx.beginPath(); ctx.moveTo(padL, Y(v)); ctx.lineTo(right, Y(v)); ctx.stroke(); }
    ctx.setLineDash([]);
    if (rowH > 40) for (const v of [V_STRIKE, V_EXT]) say(ctx, { advanced: `${v} V` }, right - 3, Y(v) - 3, { align: 'right', color: muted });
    const mid = r * rowH + rowH * 0.45;
    say(ctx, { basic: l.master ? 'your note' : 'a lower note', advanced: l.master ? 'master' : `÷${l.n}` }, 4, mid, { color: l.level > 0 ? ink : muted });
    say(ctx, { basic: l.master ? null : l.m ? `${l.m} times slower` : 'out of step', advanced: l.master ? fmtHz(f) : l.m ? `fires on ${l.m}` : 'slips' }, 4, mid + 13, { color: muted });
    // its firings: every m-th flash, or (slipping) every `own` periods, drifting past the flashes
    const span = l.master ? 1 : l.m || l.own, tc = l.master ? 1 : l.own;
    const phase = l.master || l.m ? 0 : (((t / 1000) * 0.5 * (l.own % 1 || 0.25)) % span);
    ctx.strokeStyle = l.master ? acc : acc2; ctx.globalAlpha = l.level > 0 ? 1 : 0.35; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x0 = phase - span; x0 < N; x0 += span) {
      let first = true;
      for (let i = 0; i <= 60; i++) {
        const x = x0 + (span * i) / 60;
        if (x < 0 || x > N) continue;
        const v = S + (V_EXT - S) * Math.exp((-(x - x0) * g) / tc);
        if (first) { ctx.moveTo(X(x), Y(V_EXT)); ctx.lineTo(X(x), Y(v)); first = false; } else ctx.lineTo(X(x), Y(v));
      }
      if (x0 + span <= N && !first) ctx.lineTo(X(x0 + span), Y(V_EXT)); // the discharge
    }
    ctx.stroke();
    // the kicks at each flash, while it charges
    if (!l.master && K > 0) {
      ctx.lineWidth = 1;
      for (let k = 1; k <= N; k++) {
        const since = (((k - phase) % span) + span) % span;
        if (since < 1e-6) continue; // it fired on this flash
        const v = S + (V_EXT - S) * Math.exp((-since * g) / tc);
        ctx.beginPath(); ctx.moveTo(X(k), Y(v)); ctx.lineTo(X(k), Y(Math.min(V_STRIKE + 2, v + K))); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1; ctx.lineWidth = 1;
  });
  if (!on.length) say(ctx, { basic: 'turn up a divider to see it here', advanced: 'no divider sounds: raise a divider’s level to see it here' }, (padL + right) / 2, 12, { align: 'center', color: muted });
  F.read();
  $('#lamps-read').textContent = `${N} flashes of the master · ${fmtHz(f)}`;
}, $('#lamps'));

// The circuits' response (the model's), with the focused note's harmonics on it.
const F_LO = 30, F_HI = 12000, hands = handles(shell, $('#circuits'));
const circuitTools = viewTools($('#circuits'), { range: { label: 'Range', options: { d50: '50 dB', d80: '80 dB' } } });
animate(() => {
  const cv = $('#circuits');
  if (!visible(cv)) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  hands.begin(ctx);
  const P = shell.P, { f, divs } = predict(P);
  const top = 20, range = viewLevel() === 2 ? +circuitTools.range.slice(1) : 50;
  const F = frame(ctx, w, h, { x: { lo: F_LO, hi: F_HI, scale: 'log', name: 'frequency', unit: 'Hz', words: ['low notes', 'high notes'] }, y: { lo: top - range, hi: top, name: 'level', unit: 'dB', words: ['quiet', 'loud'] } });
  const { X, Y, box: { t: padT, b: floor } } = F;
  const dB = (a) => 20 * Math.log10(Math.max(a, 1e-6));
  // the note's harmonics, each a sawtooth's 1/k, through the circuits
  const ks = [];
  for (let k = 1; k * f < F_HI && k <= 96; k++) ks.push(k);
  const resp = model.response(ks.map((k) => k * f), P);
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2;
  ks.forEach((k, i) => {
    const db = dB((P.master * resp[i] * 4) / k);
    if (db < top - range) return;
    ctx.beginPath(); ctx.moveTo(X(k * f), floor); ctx.lineTo(X(k * f), Math.max(padT, Y(db))); ctx.stroke();
  });
  // the dividers' notes
  ctx.strokeStyle = css('--accent-2');
  for (const d of divs) if (d.level > 0) {
    const fd = d.m ? f / d.m : f / d.own;
    if (fd < F_LO) continue;
    const db = dB(d.level * model.response([fd], P)[0] * 4);
    ctx.beginPath(); ctx.moveTo(X(fd), floor); ctx.lineTo(X(fd), Math.max(padT, Y(db))); ctx.stroke();
  }
  // the response
  const fsx = Array.from({ length: 240 }, (_, i) => F_LO * (F_HI / F_LO) ** (i / 239)), rs = model.response(fsx, P);
  ctx.strokeStyle = css('--text'); ctx.lineWidth = 1.5; ctx.beginPath();
  fsx.forEach((x, i) => { const y = Math.max(padT, Math.min(floor, Y(dB(rs[i])))); if (i) ctx.lineTo(X(x), y); else ctx.moveTo(X(x), y); });
  ctx.stroke(); ctx.lineWidth = 1;
  // each circuit's ring on the curve at its frequency: along to tune it, up and down for the level that takes the curve there
  for (const i of [1, 2, 3, 4]) {
    const at = P[`f${i}`];
    hands.handle({
      x: X(at), y: Math.max(padT, Math.min(floor, Y(dB(model.response([at], P)[0])))), params: [`f${i}`, `g${i}`],
      set: (x, y) => {
        const fi = Math.max(80, Math.min(6000, F.unX(x))), want = 10 ** (F.unY(y) / 20);
        let lo = 0, hi = 1;
        for (let k = 0; k < 12; k++) { const g = (lo + hi) / 2; if (model.response([fi], { ...shell.P, [`f${i}`]: fi, [`g${i}`]: g })[0] < want) lo = g; else hi = g; }
        return { [`f${i}`]: fi, [`g${i}`]: hi > 0.999 ? 1 : lo < 0.001 ? 0 : hi };
      },
    });
  }
  F.read();
}, $('#circuits'));

update();
