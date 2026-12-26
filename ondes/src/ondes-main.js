// ondes-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './ondes-instrument.js';
import { wasmModel } from './ondes-wasm.js';
import { tunedFreq } from '../../shared/tuning.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'), { fLo: 25, fHi: 16000 });
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 60, state = null, stateAt = 0;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'vibrato', step: 2 },
  holdHint: { ms: 400, text: 'Hold the key down: the note sounds while the intensity key stays pressed.' },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onMessage: (m) => { if (m.type === 'state') { state = m; stateAt = performance.now(); } },
  onNoteOn: (key) => { focus = key; shell.keys.focus(key); update(); },
  onParam: () => update(),
});

const live = () => (state && state.key === focus && performance.now() - stateAt < 300 ? state : null);
const fmtHz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(f < 10 ? 2 : 1)} Hz`);

// The focused note: what the engine says it plays, or its note in the keyboard's tuning.
function note(P) {
  const st = live(), f = st ? st.f : tunedFreq(P, focus), K = P.pull;
  const delta = st ? st.delta : model.trim(f, K);
  return { st, f, K, delta, r: model.ratio(delta, K) };
}

function update() {
  const P = shell.P, { f } = note(P);
  $('#focus-name').textContent = noteName(focus);
  const markers = [];
  for (let k = 1; k <= 12 && k * f < 16000; k++) markers.push({ f: k * f, alpha: k === 1 ? 0.9 : 0.35 });
  spectrum.set(f, markers);
  info();
}

function info() {
  const P = shell.P, { st, f, K, delta, r } = note(P);
  const F = st ? st.F : model.keyForce(P.velocity);
  const rows = [
    ['note', `${noteName(focus)} · ${fmtHz(f)}${st ? ' (sounding)' : ''}`],
    ['oscillators', `the variable one ${fmtHz(delta)} from the fixed one, near 80 kHz${st && st.drift ? ` (drifting ${st.drift >= 0 ? '+' : ''}${st.drift.toFixed(2)} Hz)` : ''}`],
    ['pull', K > 0 ? `locks within ${fmtHz(K)}: the beat is √(Δ² − K²) = ${fmtHz(model.beat(delta, K))}, its harmonics falling as ${r.toFixed(4)}ⁿ` : 'none: the beat is Δ itself, a pure sine'],
    ['intensity key', `${F.toFixed(2)} N on the powder: ${model.levelDb(F).toFixed(1)} dB SPL${st ? '' : ' (the computer keys’ velocity)'}`],
  ];
  $('#info').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

// ---- views -----------------------------------------------------------------------
const visible = (cv) => cv.offsetParent !== null;
let infoT = 0;
animate((t) => { if (t - infoT > 250 && visible($('#info'))) { infoT = t; info(); } });

// One cycle of the beat: φ against time, integrated (RK4) through Adler's equation over a period.
function cycle(delta, K, n = 360) {
  const W = 2 * Math.PI, D = W * delta, k = W * K, Om = Math.sqrt(Math.max(D * D - k * k, 1e-9)), T = W / Om, h = T / n;
  const phi = new Float64Array(n + 1), f = (p) => D - k * Math.sin(p);
  let p = -Math.PI;
  for (let i = 0; i <= n; i++) {
    phi[i] = p;
    const k1 = f(p), k2 = f(p + (h * k1) / 2), k3 = f(p + (h * k2) / 2), k4 = f(p + h * k3);
    p += (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
  }
  return phi;
}
// What the drawer makes of a cycle of φ, phi's even steps in time, T s in all (as the engine's
// timbres, before their band-limiting).
function timbres(phi, P, T) {
  const a = P.balance, { mean, fund } = model.detector(a), n = phi.length - 1;
  const on = ['tO', 'tC', 'tg', 'tG', 'tN'].filter((id) => P[id]), share = on.length ? 1 / Math.sqrt(on.length) : 0;
  const wave = Array.from(phi, (p) => {
    const x = Math.cos(p), y = Math.sin(p);
    let v = 0;
    if (P.tO) v += share * (Math.sqrt(1 + a * a + 2 * a * x) - mean) / fund;
    if (P.tC) v += share * (2 * Math.max(x, 0) - 2 / Math.PI);
    if (P.tg) v += share * (Math.PI / 4) * Math.atan2(x, Math.abs(y));
    if (P.tG) v += share * (Math.PI / 4) * Math.sign(x);
    v += P.octave * (3 * Math.PI / 4) * (Math.abs(x) - 2 / Math.PI);
    return v;
  });
  if (P.tN) { // the nasillard's pulse through its high-pass: round the cycle twice to settle, then once more, drawn
    const c = 1 - Math.exp((-2 * Math.PI * model.NASAL_HZ * T) / n);
    let low = 0;
    for (let i = 0; i <= 3 * n; i++) {
      const x = share * model.NASAL_GAIN * ((Math.cos(phi[i % n]) > Math.cos(Math.PI * P.width) ? 1 : 0) - P.width);
      low += c * (x - low);
      if (i >= 2 * n) wave[i - 2 * n] += x - low;
    }
  }
  return wave;
}

const beatTools = viewTools($('#beat'), { cycles: { label: 'Beats shown', options: { c1: '1', c2: '2', c4: '4' }, value: 'c2' } });
animate((t) => {
  const cv = $('#beat');
  if (!visible(cv)) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const P = shell.P, { f, K, delta } = note(P), phi = cycle(delta, K), n = phi.length - 1;
  const acc = css('--accent'), acc2 = css('--accent-2'), grid = css('--grid'), muted = css('--muted');
  // the circle, with the phase's speed around it, and the phase now (one cycle every 1.6 s)
  const R = Math.max(4, Math.min(viewLevel() ? (h - 44) / 3.1 : h * 0.31, w * 0.13)), cx = R * 1.6 + 6, cy = viewLevel() ? Math.min(h - R * 1.5 - 4, h / 2 + 16) : h / 2;
  ctx.strokeStyle = grid; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.stroke();
  ctx.strokeStyle = acc2; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const p = (2 * Math.PI * i) / 120, s = (delta - K * Math.sin(p)) / delta, r = R * (1 + 0.45 * s);
    const X = cx + r * Math.cos(p), Y = cy - r * Math.sin(p);
    if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
  }
  ctx.stroke();
  const u = ((t / 1600) % 1) * n, i0 = Math.floor(u), p = phi[i0] + (phi[Math.min(n, i0 + 1)] - phi[i0]) * (u - i0);
  ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(cx + R * Math.cos(p), cy - R * Math.sin(p), Math.max(2, R / 10), 0, 2 * Math.PI); ctx.fill();
  ctx.strokeStyle = acc; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R * Math.cos(p), cy - R * Math.sin(p)); ctx.stroke();
  say(ctx, { basic: 'one oscillator\nruns round the other', advanced: 'phase φ round the circle,\ndφ/dt outward' }, 8, 14, { color: muted });
  // a few cycles of the wave, the phase now marked
  const hz = Math.max(1, model.beat(delta, K)), cycles = viewLevel() === 2 ? +beatTools.cycles.slice(1) : 2, left = Math.round(cx + R * 1.6 + 8), wave = timbres(phi, P, 1 / hz);
  const top = Math.max(1e-3, ...wave.map(Math.abs));
  const F = frame(ctx, w - left, h, { left, x: { lo: 0, hi: (1000 * cycles) / hz, name: 'time', unit: 'ms', words: ['a moment', 'later'] }, y: { lo: -1.1 * top, hi: 1.1 * top, name: 'the drawer’s wave, of a sine’s height', short: 'wave', words: [null, 'the wave you hear'] } });
  const { l: x0, r: x1, t: ceil, b: floor } = F.box;
  ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(x0, F.Y(0)); ctx.lineTo(x1, F.Y(0)); ctx.stroke();
  if (x1 > x0 + 10) {
    ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.beginPath();
    for (let c = 0; c < cycles; c++) for (let i = 0; i <= n; i += 2) {
      const X = x0 + ((x1 - x0) * (c + i / n)) / cycles, Y = F.Y(wave[i]);
      if (c === 0 && i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
    }
    ctx.stroke(); ctx.lineWidth = 1;
    const xm = x0 + ((x1 - x0) * (u / n)) / cycles;
    ctx.strokeStyle = acc2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(xm, ceil); ctx.lineTo(xm, floor); ctx.stroke(); ctx.setLineDash([]);
    F.read();
  }
  $('#beat-read').textContent = `Δ ${delta.toFixed(1)} · K ${K.toFixed(2)} · beat ${fmtHz(model.beat(delta, K))}`;
}, $('#beat'));

// The diffuseurs: the springs', the tam-tam's and the palme's lines on a log axis, the note's harmonics below.
const F_LO = 30, F_HI = 8000;
const rowHands = handles(shell, $('#diffuseurs'));
animate(() => {
  const cv = $('#diffuseurs');
  if (!visible(cv)) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  rowHands.begin(ctx);
  const P = shell.P, { f } = note(P);
  const left = 56, F = frame(ctx, w - left, h, { left, x: { lo: F_LO, hi: F_HI, scale: 'log', name: 'frequency', unit: 'Hz', words: ['low notes', 'high notes'] }, y: null }), { X } = F, { r: right, b: floor } = F.box;
  const rows = [
    { name: 'springs', plain: 'springs', id: 'dR', level: P.dR, lines: springLines() },
    { name: 'tam-tam', plain: 'a gong', id: 'dM', level: P.dM, lines: gongLines(P.gongD / 100) },
    { name: 'palme', plain: 'strings', id: 'dPalme', level: P.dPalme, modes: 8, lines: Array.from({ length: model.PALME }, (_, i) => ({ f: tunedFreq(P, 57 + i), a: 1 })) },
  ];
  const rowH = floor / (rows.length + 1);
  const harm = [];
  for (let k = 1; k * f < F_HI && k <= 64; k++) harm.push(k * f);
  // Does the note ring a line at fl? A spring's or the plate's line is one mode; a string has them at
  // every multiple of its note, its first few rung by the note's first few.
  const near = (r) => Math.abs(r - 1) < 0.006;
  const rings = (fl, modes) => (modes
    ? harm.slice(0, modes).some((x) => { const n = Math.round(x / fl); return n >= 1 && n <= modes && near(x / (n * fl)); })
    : harm.some((x) => near(x / fl)));
  rows.forEach((r, j) => {
    const y0 = j * rowH + 4, y1 = (j + 1) * rowH - 2;
    say(ctx, { basic: r.plain, advanced: r.name }, 4, (y0 + y1) / 2 + 3, { color: r.level > 0 ? css('--text') : css('--muted') });
    for (const l of r.lines) {
      if (l.f < F_LO || l.f > F_HI) continue;
      const hit = rings(l.f, r.modes);
      ctx.strokeStyle = hit ? css('--accent') : css('--accent-2');
      ctx.globalAlpha = (r.level > 0 ? (hit ? 1 : 0.35 + 0.4 * Math.min(1, r.level)) : 0.15) * Math.min(1, 0.25 + l.a);
      ctx.lineWidth = hit ? 2.5 : 1;
      ctx.beginPath(); ctx.moveTo(X(l.f), y0); ctx.lineTo(X(l.f), y1); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.lineWidth = 1;
    rowHands.choice({ box: [2, y0, right, y1], params: [r.id], set: () => ({ [r.id]: r.level > 0 ? 0 : shell.DEFAULTS[r.id] || 0.5 }) });
  });
  const y0 = rows.length * rowH + 4, y1 = floor - 2;
  say(ctx, { basic: 'your note', advanced: 'note' }, 4, (y0 + y1) / 2 + 3);
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2;
  harm.forEach((x, k) => { ctx.beginPath(); ctx.moveTo(X(x), y1); ctx.lineTo(X(x), y1 - (y1 - y0) / (1 + 0.5 * k)); ctx.stroke(); });
  ctx.lineWidth = 1;
  F.read();
}, $('#diffuseurs'));

let springCache = null, gongCache = { d: -1, lines: [] };
function springLines() {
  if (springCache) return springCache;
  const out = [], eps = 1 / model.SPRING_R;
  for (const L of model.springLengths) {
    for (let n = 1; n < 400; n++) {
      const k = (n * Math.PI) / L, fr = model.springOmega(k) / (2 * Math.PI);
      if (k > eps && fr > F_HI) break;
      if (fr >= F_LO) out.push({ f: fr, a: 0.6 });
    }
  }
  return (springCache = out);
}
function gongLines(d) {
  if (gongCache.d === d) return gongCache.lines;
  const hz = model.plateHz(d), modes = model.plateModes(), top = Math.max(...modes.map((m) => m.w * m.w));
  const lines = modes.map((m) => ({ f: hz * m.lam * m.lam, a: (m.w * m.w) / top })).filter((l) => l.a > 1e-3);
  gongCache = { d, lines };
  return lines;
}

update();
