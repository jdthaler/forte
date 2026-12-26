// cristal-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { tunedFreq } from '../../shared/tuning.js';
import { INSTRUMENT } from './cristal-instrument.js';
import { wasmModel, TRACE } from './cristal-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const TAU = 2 * Math.PI;
const spectrum = new SpectrumView($('#spectrum'), { fLo: 40, fHi: 16000 });
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 60, stem = null, state = null, env = 0;

const shell = createShell({
  ...INSTRUMENT,
  base: 48,
  arrows: { param: 'press', step: 1 },
  holdHint: { ms: 400, text: 'Hold the key: the finger strokes the rod while it is down, and the rod takes a moment to start singing.' },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onMessage: (m) => { if (m.type === 'state') state = m; },
  onNoteOn: (key) => { focus = key; update(); },
  onPanic: () => { state = null; },
  onParam: () => update(),
});

const fmtHz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(f < 100 ? 1 : 0)} Hz`);
const fmtN = (n) => (n >= 100 ? `${n.toFixed(0)} N` : n >= 1 ? `${n.toFixed(2)} N` : `${(n * 1000).toFixed(0)} mN`);
const fmtM = (m) => (m >= 1 ? `${m.toFixed(m >= 10 ? 0 : 1)} kg` : `${(m * 1000).toFixed(m >= 0.01 ? 0 : 1)} g`);
const speed = (P) => P.stroke * 10 ** (P.velocity - 0.6); // the computer keys' stroke (cristal-engine.cpp speedOf)

function update() {
  const P = shell.P;
  stem = model.stem(focus, P);
  const main = stem.modes[stem.main], f = tunedFreq(P, focus);
  const markers = [];
  for (let n = 1; n <= 16 && n * f < 16000; n++) markers.push({ f: n * f, alpha: 0.15 + 0.7 / n });
  stem.modes.forEach((m, i) => { if (i !== stem.main) markers.push({ f: m.f, color: css('--accent-2'), alpha: 0.7 }); });
  spectrum.set(f, markers);
  $('#focus-name').textContent = noteName(focus);
  $('#focus-name-2').textContent = noteName(focus);
  $('#res-read').textContent = `stem ${(stem.len * 100).toFixed(1)} cm · weight ${(stem.weight * 1000).toFixed(0)} g`;
  const fr = model.friction(P.wet);
  // the modes' names: the note, the second shaft's own bending, those below the note and those above
  const shaft = stem.modes.findIndex((m, i) => i !== stem.main && m.second >= 0.5);
  let over = 0;
  const t60 = (m) => 6.91 / (m.zeta * TAU * m.f);
  const label = (i) => (i === stem.main ? '<b>the note</b>' : i === shaft ? 'second shaft' : i < stem.main ? 'below' : `overtone ${++over}`);
  $('#modes').innerHTML = '<tr><th>mode</th><th>f</th><th>× note</th><th>mass at the rod</th><th>speaks above</th><th>T60</th></tr>'
    + stem.modes.map((m, i) => `<tr><td>${label(i)}</td>`
      + `<td>${fmtHz(m.f)}</td><td>${(m.f / main.f).toFixed(3)}</td><td>${fmtM(1 / (m.tip * m.tip))}</td>`
      + `<td>${Number.isFinite(model.threshold(m, speed(P), P.wet)) ? fmtN(model.threshold(m, speed(P), P.wet)) : 'never'}</td>`
      + `<td>${t60(m).toFixed(t60(m) < 1 ? 2 : 1)} s</td></tr>`).join('');
  info(fr);
}

function info(fr = model.friction(shell.P.wet)) {
  const P = shell.P, main = stem.modes[stem.main], U = speed(P);
  const th = model.threshold(main, U, P.wet), fmax = model.maxForce(main, U, P.wet);
  const live = state && state.key === focus && state.touch ? state : null;
  const N = live ? live.N : model.regulation(focus) * ((1 + U / fr.v0) / (1 + model.U_REF / fr.v0)) ** 2 * P.press;
  const rows = [
    ['note', `${noteName(focus)} · ${fmtHz(tunedFreq(P, focus))}: the stem’s bending mode`],
    ['stem', `steel Ø ${(model.STEM_D * 1000).toFixed(2)} mm, ${(stem.len * 100).toFixed(1)} cm from the collector to the block, the rod ${(stem.height * 100).toFixed(0)} % up`],
    ['second shaft', `steel Ø ${(stem.second * 1000).toFixed(1)} mm, as long, its top joined to the stem’s by a 9 cm steel block`],
    ['rod', `glass ${(model.ROD_L * 100).toFixed(1)} cm × Ø ${(model.ROD_D * 1000).toFixed(1)} mm, ${(model.ROD_M * 1000).toFixed(1)} g, clamped by its end, with a ${(stem.weight * 1000).toFixed(1)} g weight`],
    ['friction', `still ${fr.mus.toFixed(2)}, sliding ${fr.mud.toFixed(2)} (falls over ${(fr.v0 * 100).toFixed(0)} cm/s of slip)`],
    ['stroke', `${(U * 100).toFixed(1)} cm/s along the rod for the computer keys`],
    ['speaks above', Number.isFinite(th) ? fmtN(th) : 'never: the friction does not fall'],
    ['finger now', `${fmtN(N)}${Number.isFinite(th) ? ` · ${(N / th).toFixed(1)} × threshold` : ''}${live ? '' : ' for the computer keys'}`],
    ['upper limit', Number.isFinite(fmax) ? `${fmtN(fmax)}: the finger holds the rod for nearly half of each cycle, and the note is three semitones flat` : '–'],
  ];
  $('#info').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

// ---- views -----------------------------------------------------------------------
const visible = (cv) => cv.offsetParent !== null;
const loop = (cv, draw) => animate((t) => { if (visible(cv)) draw(t); }, cv);
let infoT = 0, lastT = 0, strobe = 0;
loop($('#resonator'), drawResonator);
loop($('#contact'), drawContact);
animate((t) => {
  const dt = Math.min(0.1, (t - lastT) / 1000); lastT = t; strobe += dt * TAU * 1.2;
  const live = state && state.key === focus ? state : null;
  env = Math.max(Math.abs(live ? live.amp : 0), env * Math.exp(-dt / 0.3));
  if (t - infoT > 250 && visible($('#info'))) { infoT = t; if (stem) info(); }
});

// A beam's deflection, held at both ends, under a point load at a (x, a in 0..1): the shape the stem
// bends to, near enough, in its note's mode (the rod's mass is most of what
// moves, and the block at the top hardly does).
function bend(x, a) {
  if (x > a) return bend(1 - x, 1 - a);
  const b = 1 - a;
  return b * b * x * x * (3 * a - 3 * a * x - b * x);
}

const rodHands = handles(shell, $('#resonator'));
function drawResonator() {
  const { ctx, w, h } = fit($('#resonator'));
  ctx.clearRect(0, 0, w, h);
  rodHands.begin(ctx);
  if (!stem) return;
  const live = state && state.key === focus ? state : null;
  const top = 18, bot = h - 22, H = Math.max(10, bot - top), cx = w * 0.32;
  const a = stem.height, peak = bend(a, a) || 1;
  const swing = env > 1e-7 ? Math.min(w * 0.08, 6 + 4 * Math.log10(env / 1e-7)) * Math.sin(strobe * 6) : 0;
  const X = (u) => cx + (swing * bend(u, a)) / peak; // u from the foot (0) to the block (1)
  const Y = (u) => bot - u * H;
  // the collector below, the second shaft standing on it behind the stem, and the block across their tops
  const sx = cx - Math.min(w * 0.13, H * 0.25);
  ctx.fillStyle = css('--muted');
  ctx.fillRect(cx - w * 0.22, bot, w * 0.44, 8);
  ctx.fillRect(sx - 10, top - 8, cx - sx + 20, 8);
  ctx.strokeStyle = css('--muted'); ctx.lineWidth = Math.max(1.5, Math.min(9, (2 * stem.second) / model.STEM_D));
  ctx.beginPath(); ctx.moveTo(sx, bot); ctx.lineTo(sx, top); ctx.stroke();
  const quiet = { color: css('--muted') };
  say(ctx, { basic: 'to the sound horn', advanced: 'collector' }, cx + w * 0.22 + 6, bot + 8, quiet);
  say(ctx, { advanced: 'block' }, cx + 16, top - 1, quiet);
  scaleBar(ctx, 14, bot - 0.25 * H, (100 * stem.len) / H, 'cm', { want: 0.35 * H, vertical: true });
  say(ctx, { advanced: env > 1e-7 ? `rod’s end ± ${(env * 1e6).toPrecision(2)} µm, drawn large` : null }, w - 8, bot + 8, { align: 'right', ...quiet });
  // the stem
  ctx.strokeStyle = css('--text'); ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) { const u = i / 60; if (i) ctx.lineTo(X(u), Y(u)); else ctx.moveTo(X(u), Y(u)); }
  ctx.stroke();
  // the rod, clamped by its end, and the weight
  const ry = Y(a), rx = X(a), rl = Math.min(w * 0.55, H * 1.2);
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = Math.max(4, Math.min(9, h * 0.035)); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + rl * 0.88, ry); ctx.stroke();
  ctx.lineCap = 'butt';
  const wb = 6 + Math.min(14, 40 * Math.sqrt(stem.weight));
  ctx.fillStyle = css('--accent-2'); ctx.fillRect(rx - wb / 2, ry + 5, wb, wb * 0.6);
  rodHands.handle({ x: cx, y: ry, params: ['height'], cursor: 'ns-resize', set: (_, y) => ({ height: (bot - y) / H }) });
  say(ctx, { basic: 'glass rod: stroke it with a wet finger', advanced: 'glass rod' }, w - 8, ry + 20, { align: 'right', ...quiet });
  say(ctx, { basic: 'steel stem', advanced: 'stem' }, cx + 10, (ry + top) / 2, quiet);
  // the finger along the rod
  if (live && (live.touch || live.N > 0)) {
    const along = Math.min(1, live.pos / model.STROKE), dir = live.uf >= 0 ? 1 : -1;
    const fx = rx + rl * (0.84 - 0.78 * (dir > 0 ? along : 1 - along)), fy = ry - 10;
    ctx.fillStyle = live.stick ? css('--accent') : css('--muted');
    ctx.beginPath(); ctx.ellipse(fx, fy, 9, 6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = css('--muted'); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(fx + 12 * dir, fy - 4); ctx.lineTo(fx + 28 * dir, fy - 4); ctx.lineTo(fx + 23 * dir, fy - 8); ctx.stroke();
    $('#contact-read').textContent = `${(Math.abs(live.uf) * 100).toFixed(1)} cm/s · ${fmtN(live.N)}`;
  }
}

const contactTools = viewTools($('#contact'), { span: { label: 'Time', options: { x1: 'All', x2: '½', x4: '¼' } } });
function drawContact() {
  const { ctx, w, h } = fit($('#contact'));
  ctx.clearRect(0, 0, w, h);
  const live = state && state.key === focus ? state : null;
  if (!live) return;
  const V = live.trV, U = live.trU;
  let m = 0.02;
  for (let i = 0; i < TRACE; i++) { m = Math.max(m, Math.abs(V[i])); if (Number.isFinite(U[i])) m = Math.max(m, Math.abs(U[i])); }
  const n = viewLevel() === 2 ? TRACE / +contactTools.span.slice(1) : TRACE, from0 = TRACE - n, fs = shell.audio ? shell.audio.ctx.sampleRate : 48000;
  const F = frame(ctx, w, h, { x: { lo: 0, hi: (1000 * n) / fs, name: 'time', unit: 'ms', words: ['a moment', 'later'] }, y: { lo: -119 * m, hi: 119 * m, name: 'speed along the rod', short: 'speed', unit: 'cm/s', words: ['back', 'forward'] } });
  const { l, r, t: ceil, b: floor } = F.box, y = (v) => F.Y(100 * v), x = (i) => l + ((i - from0) / (n - 1)) * (r - l);
  ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.moveTo(l, y(0)); ctx.lineTo(r, y(0)); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.rect(l, ceil, r - l, floor - ceil); ctx.clip();
  // stuck: where the rod moves with the finger
  // (at the usual touch that is a few hundredths of a cycle: each band is drawn at least 3 pixels wide)
  ctx.fillStyle = 'rgba(168,230,207,0.16)';
  for (let i = 0; i < TRACE; i++) {
    const from = i;
    while (i < TRACE && Number.isFinite(U[i]) && Math.abs(V[i] - U[i]) < 1e-5) i++;
    if (i > from) { const wide = Math.max(3, x(i) - x(from)); ctx.fillRect((x(from) + x(i) - wide) / 2, ceil, wide, floor - ceil); }
  }
  ctx.setLineDash([4, 4]); ctx.strokeStyle = css('--accent-2'); ctx.beginPath();
  let pen = false;
  for (let i = 0; i < TRACE; i++) { if (!Number.isFinite(U[i])) { pen = false; continue; } if (pen) ctx.lineTo(x(i), y(U[i])); else { ctx.moveTo(x(i), y(U[i])); pen = true; } }
  ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.5; ctx.beginPath();
  for (let i = 0; i < TRACE; i++) { if (i) ctx.lineTo(x(i), y(V[i])); else ctx.moveTo(x(i), y(V[i])); }
  ctx.stroke(); ctx.lineWidth = 1;
  ctx.restore();
  say(ctx, { basic: 'shaded: the rod sticks to the finger', advanced: 'shaded: stuck' }, l + 6, ceil + 13, { color: css('--muted') });
  F.read();
}

update();
