// birdsong-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, number, say, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './birdsong-instrument.js';
import { wasmModel } from './birdsong-wasm.js';
import { tunedFreq } from '../../shared/tuning.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();
const { ALPHA_REST } = model;

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'), { fLo: 25, fHi: 16000 });
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 72, vel = null, state = null, stateAt = 0;
const path = []; // the newest note's recent (tension, α): its gesture

const shell = createShell({
  ...INSTRUMENT,
  base: 72, // Z = C5, Q = C6: songbirds whistle from about C6 up
  arrows: { param: 'rate', step: 0.5 },
  holdHint: { ms: 400, text: 'Hold the key down: the bird sings while its breath lasts.' },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onMessage: (m) => {
    if (m.type !== 'state') return;
    if (!state || state.key !== m.key) path.length = 0;
    state = m; stateAt = performance.now();
    path.push([m.tension, m.alpha]);
    if (path.length > 40) path.shift();
  },
  onNoteOn: (key, v) => { focus = key; vel = v; shell.keys.focus?.(key); update(); },
  onParam: () => update(),
});

const live = () => (state && state.key === focus && performance.now() - stateAt < 300 ? state : null);
const fmtHz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(f < 10 ? 2 : 1)} Hz`);

// The note's breath as the engine sets it (birdsong-engine.cpp tune): the drive past the onset for
// its velocity, and the limit cycle there.
let cyc = null, cycKey = '';
function predict(P) {
  const v = Math.min(1, Math.max(0, vel ?? P.velocity));
  const beta = -P.tension, d = P.drive * (0.25 + 0.75 * v), alpha = model.onset(beta) - d;
  const k = `${alpha}|${beta}`;
  if (k !== cycKey) {
    cycKey = k;
    const c = model.cycle(alpha, beta);
    cyc = { ...c, pts: c.ok ? model.cyclePoints(alpha, beta, 240) : [], fixed: model.fixedPoints(alpha, beta) };
  }
  const f = tunedFreq(P, focus), fo = P.track ? model.tunedMouth(f) : P.oec;
  return { alpha, beta, d, f, fo, c: cyc };
}

function update() {
  const P = shell.P, { f, fo } = predict(P);
  $('#focus-name').textContent = noteName(focus);
  const markers = [];
  for (let k = 1; k <= 12; k++) markers.push({ f: k * f, alpha: k === 1 ? 0.9 : 0.5 / Math.sqrt(k) });
  if (fo !== f) markers.push({ f: fo, alpha: 0.4, color: css('--accent-2') }); // the mouth, off the note
  spectrum.set(f, markers);
}

const visible = (cv) => cv.offsetParent !== null;

// ---- the pressure–tension plane ------------------------------------------------------
const T_LO = -0.2, T_HI = 1, A_TOP = -0.45, A_BOT = ALPHA_REST + 0.02;
const planeHands = handles(shell, $('#plane'));
animate(() => {
  const cv = $('#plane');
  if (!visible(cv)) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  planeHands.begin(ctx);
  const P = shell.P, { alpha, d } = predict(P), st = live();
  const F = frame(ctx, w, h, {
    x: { lo: T_LO, hi: T_HI, name: 'labial tension −β', words: ['slack', 'tight: higher'] },
    y: { lo: A_BOT, hi: A_TOP, format: (v) => number(-v), name: 'pressure −α', words: ['breathing', 'blowing hard'] },
  });
  const { X, Y } = F, { l: padL, t: padT, r: right, b: foot } = F.box;
  const muted = css('--muted'), grid = css('--grid'), acc = css('--accent'), acc2 = css('--accent-2');
  // the labia swing above the onset line
  ctx.fillStyle = acc; ctx.globalAlpha = 0.08; ctx.beginPath(); ctx.moveTo(X(T_LO), Y(A_TOP));
  for (let i = 0; i <= 120; i++) { const t = T_LO + ((T_HI - T_LO) * i) / 120; ctx.lineTo(X(t), Y(model.onset(-t))); }
  ctx.lineTo(X(T_HI), Y(A_TOP)); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  // axes: α = 0, tension = 0, the rest
  ctx.strokeStyle = grid;
  ctx.beginPath(); ctx.moveTo(X(T_LO), Y(0)); ctx.lineTo(X(T_HI), Y(0)); ctx.moveTo(X(0), Y(A_TOP)); ctx.lineTo(X(0), Y(A_BOT)); ctx.stroke();
  ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(X(T_LO), Y(ALPHA_REST)); ctx.lineTo(X(T_HI), Y(ALPHA_REST)); ctx.stroke(); ctx.setLineDash([]);
  // the onset: saddle-node (dashed) left of tension 1/4, Hopf (solid) right of it
  ctx.lineWidth = 2; ctx.strokeStyle = acc2;
  ctx.setLineDash([6, 4]); ctx.beginPath();
  for (let i = 0; i <= 80; i++) { const t = T_LO + ((0.25 - T_LO) * i) / 80; const y = Y(model.onset(-t)); if (i) ctx.lineTo(X(t), y); else ctx.moveTo(X(t), y); }
  ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(X(0.25), Y(0)); ctx.lineTo(X(T_HI), Y(0)); ctx.stroke(); ctx.lineWidth = 1;
  say(ctx, { basic: 'the bird sings above this line', advanced: 'Hopf bifurcation, α = 0' }, X(T_HI) - 2, Y(0) + 14, { align: 'right', color: acc2 });
  say(ctx, { advanced: 'saddle-node' }, X(0.08) - 4, Y(model.onset(-0.08)) + 14, { align: 'right', color: acc2 });
  say(ctx, { basic: 'silent', advanced: 'at rest' }, X(T_LO) + 4, Y(ALPHA_REST) - 4, { color: muted });
  // where the note's breath is headed, and the gesture so far
  planeHands.handle({ x: X(P.tension), y: Y(alpha), params: ['tension', 'drive'], area: [padL, padT, right, foot], set: (x, y) => {
    const tension = Math.max(-0.2, Math.min(1, F.unX(x))), a = F.unY(y);
    return { tension, drive: ((model.onset(-tension) - a) * P.drive) / d };
  } });
  if (st && path.length) {
    ctx.strokeStyle = acc; ctx.globalAlpha = 0.6; ctx.beginPath();
    path.forEach(([t, a], i) => (i ? ctx.lineTo(X(t), Y(a)) : ctx.moveTo(X(t), Y(a))));
    ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(X(st.tension), Y(st.alpha), 4.5, 0, 2 * Math.PI); ctx.fill();
  }
  F.read();
  const kind = P.tension > 0.25 ? 'Hopf onset: a pure tone grows' : 'saddle-node onset: born at full swing';
  $('#plane-read').textContent = st ? `α ${st.alpha.toFixed(3)} · tension ${st.tension.toFixed(2)} · ${kind}` : `${kind} · drive ${d.toFixed(3)} past it`;
}, $('#plane'));

// ---- the labia's phase portrait --------------------------------------------------------
animate(() => {
  const cv = $('#labia');
  if (!visible(cv)) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const P = shell.P, { c, f } = predict(P), st = live();
  const muted = css('--muted'), acc = css('--accent'), acc2 = css('--accent-2');
  if (!c.ok) { say(ctx, { basic: 'they are still here: no sound', advanced: 'no limit cycle: the labia rest' }, 10, 20, { color: muted }); return; }
  const xs = [c.xmin, c.xmax, ...c.fixed.filter((x) => Math.abs(x) < 2)];
  const x0 = Math.min(...xs), x1 = Math.max(...xs), mx = 0.12 * (x1 - x0 || 1), vy = 1.15 * Math.max(Math.abs(c.vmin), Math.abs(c.vmax), 1e-3);
  const F = frame(ctx, w, h, {
    x: { lo: x0 - mx, hi: x1 + mx, name: 'opening x, scaled', short: 'opening x', words: ['closed', 'open'] },
    y: { lo: -vy, hi: vy, name: 'speed dx/dτ', words: ['closing', 'opening'] },
  });
  const { X, Y } = F;
  ctx.strokeStyle = acc2; ctx.lineWidth = 2; ctx.beginPath();
  c.pts.forEach(([x, v], i) => (i ? ctx.lineTo(X(x), Y(v)) : ctx.moveTo(X(x), Y(v))));
  ctx.closePath(); ctx.stroke(); ctx.lineWidth = 1;
  // the fixed points: crosses
  ctx.strokeStyle = muted;
  for (const x of c.fixed) { const px = X(x), py = Y(0); ctx.beginPath(); ctx.moveTo(px - 4, py - 4); ctx.lineTo(px + 4, py + 4); ctx.moveTo(px + 4, py - 4); ctx.lineTo(px - 4, py + 4); ctx.stroke(); }
  if (st) {
    ctx.fillStyle = acc;
    st.trail.forEach(([x, v], i) => { ctx.globalAlpha = 1 - i / (st.trail.length + 2); ctx.beginPath(); ctx.arc(X(x), Y(v), i ? 3 : 5, 0, 2 * Math.PI); ctx.fill(); });
    ctx.globalAlpha = 1;
  }
  if (c.fixed.length) say(ctx, { advanced: '× fixed points' }, F.box.r - 4, F.box.t + 12, { align: 'right', color: muted });
  F.read();
  $('#labia-read').textContent = `Ω ${c.omega.toFixed(3)} in τ · γ = ${(2 * Math.PI * f / c.omega).toFixed(0)}/s for ${fmtHz(f)}${st ? ` · singing ${fmtHz(st.fSung)}` : ''}`;
}, $('#labia'));

// ---- the vocal tract -------------------------------------------------------------------
const F_LO = 100, F_HI = 20000, DB = 48;
const tractTools = viewTools($('#tract'), { scale: { label: 'Frequency', options: { log: 'Log', linear: 'Linear' } } });
animate(() => {
  const cv = $('#tract');
  if (!visible(cv)) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const P = shell.P, { c, f, fo } = predict(P), st = live();
  const L = P.trachea / 100, r = P.reflect, Q = P.q, foNow = P.track && st ? st.fo : fo;
  const H = (x) => model.tracheaGain(x, L, r) * model.oecGain(x, foNow, Q);
  const linear = viewLevel() === 2 && tractTools.scale === 'linear';
  const F = frame(ctx, w, h, {
    x: { lo: linear ? 0 : F_LO, hi: F_HI, scale: linear ? 'linear' : 'log', name: 'frequency', unit: 'Hz', words: ['low', 'high'] },
    y: { lo: -DB, hi: 0, ticks: [0, -12, -24, -36, -48], name: 'level under the peak', short: 'level', unit: 'dB', words: ['quiet', 'loud'] },
  });
  const { X, Y } = F, { t: padT, b: foot } = F.box;
  const muted = css('--muted'), acc = css('--accent'), acc2 = css('--accent-2');
  // the response, normalised to its peak
  const N = 300, resp = [];
  let top = 1e-12;
  for (let i = 0; i <= N; i++) { const x = F_LO * (F_HI / F_LO) ** (i / N), g = H(x); resp.push([x, g]); top = Math.max(top, g); }
  ctx.strokeStyle = acc2; ctx.lineWidth = 2; ctx.beginPath();
  resp.forEach(([x, g], i) => { const y = Y(Math.max(-DB, 20 * Math.log10(g / top))); if (i) ctx.lineTo(X(x), y); else ctx.moveTo(X(x), y); });
  ctx.stroke(); ctx.lineWidth = 1;
  // the trachea's resonances
  ctx.fillStyle = muted; ctx.textAlign = 'center'; ctx.font = '10px "Forte Sans", system-ui, sans-serif';
  if (viewLevel() === 2) for (let n = 1; n <= 9; n += 2) { const fr = (n * model.C_AIR) / (4 * L); if (fr > F_HI) break; ctx.fillText('▾', X(fr), padT + 8); }
  // the harmonics: the labia's (faint) and out of the beak (bright), each relative to its loudest
  if (c.ok) {
    let c0 = 1e-12, o0 = 1e-12;
    const hs = c.c.map((a, k) => { const fk = (k + 1) * f, o = fk < F_HI ? a * H(fk) : 0; c0 = Math.max(c0, a); o0 = Math.max(o0, o); return [fk, a, o]; });
    for (const [fk, a, o] of hs) {
      if (fk < F_LO || fk > F_HI) continue;
      const px = X(fk);
      ctx.strokeStyle = muted; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(px - 1, foot); ctx.lineTo(px - 1, Y(Math.max(-DB, 20 * Math.log10(a / c0)))); ctx.stroke();
      ctx.globalAlpha = 1; ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + 1, foot); ctx.lineTo(px + 1, Y(Math.max(-DB, 20 * Math.log10(o / o0)))); ctx.stroke(); ctx.lineWidth = 1;
    }
  }
  say(ctx, {
    basic: P.track && Math.abs(fo / f - 1) < 1e-6 ? 'the mouth is opened to suit the note' : null,
    advanced: `▾ trachea ${P.trachea.toFixed(1)} cm, c/4L = ${fmtHz(model.C_AIR / (4 * L))}\nmouth ${fmtHz(foNow)}${!P.track ? '' : fo < f ? ' (as small as it goes)' : fo > f ? ' (as wide as it goes)' : ' (on the note)'}`,
  }, F.box.l + 6, padT + 24);
  F.read();
}, $('#tract'));

update();
