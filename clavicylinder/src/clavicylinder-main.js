// clavicylinder-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './clavicylinder-instrument.js';
import { wasmModel, TRACE } from './clavicylinder-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const phys = await wasmModel();

const $ = (s) => document.querySelector(s);
const TAU = 2 * Math.PI;
const spectrum = new SpectrumView($('#spectrum'), { fLo: 50, fHi: 16000 });
new SpectrogramView($('#spectrogram'), { spectrum });
let focus = 60, bar = null, state = null;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'press', step: 0.2 },
  holdHint: { ms: 400, text: 'Hold the key down: the bar sings only while its key holds it against the turning glass.' },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onMessage: (m) => { if (m.type === 'state') state = m; },
  onNoteOn: (key) => { focus = key; shell.keys.focus(key); update(); },
  onParam: () => update(),
});

// The glass's speed at the cloth, and the force the computer keys press the cloth on it with
// (velocity 0.5–1.5×, as the engine takes it), from which the finger lets up as the bar sings.
const glassSpeed = (P) => TAU * phys.CYL_R * P.speed;
const keyForce = (P) => P.press * bar.reg * (0.5 + P.velocity);
// Where the bar starts to speak, from linear stability: the friction's fall at the glass's speed,
// μ′(V), feeds the lowest mode as a negative damping N|μ′|c₁²/(2m) that must outrun its loss σ₁
// (the cloth's spring in series, stiff next to the bar at its note, is left out).
function threshold(P) {
  const f = phys.friction(P.wet, P.grip, bar.L), V = glassSpeed(P), x = V / f.v0, m1 = bar.modes[0];
  const slope = (2 * f.dmu * x) / (f.v0 * (1 + x * x) ** 2) - f.beta;
  return slope > 0 ? (2 * m1.sigma * bar.m) / (slope * m1.c * m1.c) : Infinity;
}

function update() {
  const P = shell.P;
  bar = phys.bar(focus, P);
  const m1 = bar.modes[0];
  spectrum.set(m1.f, bar.modes.map((m) => ({ f: m.f, alpha: 0.3 + 0.6 * Math.min(1, Math.abs(m.e / m1.e)) })));
  for (const id of ['#focus-name', '#focus-name-2']) $(id).textContent = noteName(focus);
  $('#modes').innerHTML = '<tr><th>mode</th><th>f (Hz)</th><th>ratio</th><th>T60 (s)</th><th>at the cloth</th><th>to the bridge</th></tr>'
    + bar.modes.map((m, n) => `<tr><td>${n + 1}</td><td>${m.f.toFixed(1)}</td><td>${(m.f / m1.f).toFixed(3)}</td><td>${(6.91 / m.sigma).toFixed(2)}</td>`
      + `<td>${(m.c / m1.c).toFixed(2)}</td><td>${(m.e / m1.e).toFixed(2)}</td></tr>`).join('');
  info();
}

function info() {
  const P = shell.P, b = bar, Nc = threshold(P), V = glassSpeed(P);
  const st = state && state.key === focus && state.touch ? state : null;
  const N = st ? st.N : keyForce(P);
  const rows = [
    ['bar', `${(b.L * 100).toFixed(1)} cm × ${(phys.WIDTH * 1000).toFixed(1)} × ${(b.h * 1000).toFixed(2)} mm of iron · ${(b.m * 1000).toFixed(0)} g`],
    ['rubbed', b.post ? `on a ${(phys.POST * 100).toFixed(1)} cm iron post, ⅜ of the length from the back` : `on its bent-up back end (${(b.arm * 100).toFixed(1)} cm)`],
    ['cords', Math.abs(b.xs - phys.NODE) < 1e-4 ? `on the nodes, ${(100 * b.xs).toFixed(1)} % from each end` : `${(100 * b.xs).toFixed(1)} % from each end (the nodes are at ${(100 * phys.NODE).toFixed(1)} %)`],
    ['glass', `${(V * 100).toFixed(0)} cm/s under the cloth at ${(st ? st.rev : P.speed).toFixed(2)} rev/s`],
    ['speaks above', Number.isFinite(Nc) ? `${Nc.toFixed(2)} N on the glass (${((Nc * 1000) / 9.81).toFixed(0)} g)` : 'never: the cloth no longer grabs'],
    [st ? 'key now' : 'computer keys', `${st ? '' : 'at first '}${N.toFixed(2)} N · ${(N / Nc).toFixed(1)} × threshold${st ? ` · stuck ${(100 * st.stick).toFixed(0)} % of the time` : ''}`],
  ];
  $('#info').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

// ---- views -----------------------------------------------------------------------
// Each view has its own loop and skips drawing while its card is hidden.
let strobe = 0, lastT = 0, infoT = 0;
const visible = (cv) => cv.offsetParent !== null;
const loop = (cv, draw) => animate((t) => { if (visible(cv)) draw(t); }, cv);
loop($('#bar'), drawBar);
loop($('#contact'), drawContact);
animate((t) => {
  const dt = Math.min(0.1, (t - lastT) / 1000); lastT = t; strobe += dt * TAU * 0.7;
  if (t - infoT > 250 && visible($('#info'))) { infoT = t; if (bar) info(); }
});

// The bar from the side, with the glass cylinder over its rubbed point: its bending in slow
// motion from the engine's modal state (each mode's q cos s + (q̇/ω) sin s), hugely exaggerated.
const barHands = handles(shell, $('#bar')), barTools = viewTools($('#bar'), { swing: { label: 'Swing', options: { fit: 'As large as fits', x30: '× 30', x100: '× 100' } } });
function drawBar() {
  const { ctx, w, h } = fit($('#bar'));
  ctx.clearRect(0, 0, w, h);
  barHands.begin(ctx);
  if (!bar) return;
  const b = bar, st = state && state.key === focus ? state : null;
  // to scale: the bar across most of the width, the cylinder (6.8 cm) as large as that allows
  const x0 = 26, x1 = w - 26, s = Math.min((x1 - x0) / b.L, (0.42 * h) / (2 * phys.CYL_R + 0.04));
  const len = b.L * s, bx0 = (x0 + x1 - len) / 2, R = phys.CYL_R * s;
  const X = (u) => bx0 + u * len;
  const lift = b.post ? phys.POST * s : b.arm * s; // the rubbed point stands this far above the bar
  const xr = b.post ? X(b.xc) : X(1);
  // from the top down (a phone shows only the top of a tall card): the glass, the bar, the key
  const cy = Math.max(14, Math.min(0.5 * (h - (2 * R + lift + 48)), 0.1 * h)) + R, yBar = cy + R + 4 + lift;
  // deflection, from the engine's modes
  let wave = () => 0, slope = () => 0, peak = 0;
  if (st && st.nm) {
    const cs = Math.cos(strobe), sn = Math.sin(strobe), amp = [];
    for (let j = 0; j < Math.min(st.nm, b.modes.length); j++) {
      const wv = TAU * b.modes[j].f, a = st.q[j] * cs + (st.q[8 + j] / wv) * sn;
      amp.push(a); peak = Math.max(peak, Math.hypot(st.q[j], st.q[8 + j] / wv) * 2);
    }
    wave = (u) => amp.reduce((sum, a, j) => sum + a * phys.modeShape(j, u), 0);
    slope = (u) => amp.reduce((sum, a, j) => sum + a * phys.modeSlope(j, u), 0); // per unit of the length
  }
  const fixed = viewLevel() === 2 && barTools.swing !== 'fit' ? +barTools.swing.slice(1) * s : null; // px per metre of swing
  const scale = peak > 1e-12 ? Math.min(fixed ?? Infinity, ((fixed ? 0.12 : 0.045) * h) / peak) : 0;
  $('#bar-scale').textContent = peak > 1e-12 ? `the ends swing ±${(peak * 1e6).toFixed(1)} µm (shown ×${Math.round(scale / s).toLocaleString()})` : `${(b.L * 100).toFixed(1)} cm long`;
  // the key under the bar, and the soundboard's bridge it is pinned to
  const touch = st && st.touch;
  ctx.fillStyle = css('--grid');
  ctx.fillRect(x0, yBar + 18, x1 - x0, 5);
  ctx.fillStyle = touch ? css('--accent-2') : css('--muted');
  ctx.globalAlpha = 0.5; ctx.fillRect(bx0 + 0.1 * len, yBar + 8, 0.8 * len, 8); ctx.globalAlpha = 1;
  const quiet = { color: css('--muted') };
  say(ctx, { basic: 'key', advanced: 'key, on the soundboard’s bridge' }, x0, yBar + 36, quiet);
  scaleBar(ctx, x1 - 80, yBar + 40, 100 / s, 'cm', { want: 70 });
  // cords on cork at the nodes
  for (const u of [b.xs, 1 - b.xs]) {
    const x = X(u);
    ctx.fillStyle = '#c9a27a'; ctx.beginPath(); ctx.moveTo(x - 5, yBar + 8); ctx.lineTo(x + 5, yBar + 8); ctx.lineTo(x, yBar + 2); ctx.closePath(); ctx.fill();
  }
  // the bar
  const Y = (u) => yBar - scale * wave(u);
  ctx.strokeStyle = css('--text'); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = 0; i <= 120; i++) { const u = i / 120; if (i) ctx.lineTo(X(u), Y(u)); else ctx.moveTo(X(u), Y(u)); }
  // the bent end rises from the last part of the bar
  if (!b.post) ctx.lineTo(X(1) + lift * 0.15, Y(1) - lift);
  ctx.stroke();
  // the post, riveted upright, swings with the bar's slope (the same exaggeration)
  const sway = b.post ? (-lift * scale * slope(b.xc)) / len : 0;
  if (b.post) { ctx.beginPath(); ctx.moveTo(xr, Y(b.xc)); ctx.lineTo(xr + sway, Y(b.xc) - lift); ctx.stroke(); }
  ctx.lineWidth = 1; ctx.lineCap = 'butt';
  // the cloth on the rubbed point: green while it sticks to the glass
  const stuck = touch && Math.abs(st.trS[TRACE - 1]) < 1e-6 * Math.max(st.V, 1e-3);
  const tipY = (b.post ? Y(b.xc) : Y(1)) - lift, tipX = b.post ? xr + sway : X(1) + lift * 0.15;
  ctx.fillStyle = touch ? (stuck ? '#7ddc9a' : css('--accent-2')) : css('--muted');
  ctx.fillRect(tipX - 6, tipY - 5, 12, 6);
  // the glass cylinder, turning toward the player (the bottom moves the cloth forward)
  const th = st ? st.theta : 0, ccx = b.post ? xr : X(1) + lift * 0.15;
  ctx.fillStyle = 'rgba(159,231,255,0.08)'; ctx.strokeStyle = css('--accent');
  ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ccx, cy, R, 0, TAU); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1;
  ctx.strokeStyle = css('--muted');
  for (let i = 0; i < 12; i++) { const a = -th + (i * TAU) / 12; ctx.beginPath(); ctx.moveTo(ccx + 0.78 * R * Math.cos(a), cy + 0.78 * R * Math.sin(a)); ctx.lineTo(ccx + 0.9 * R * Math.cos(a), cy + 0.9 * R * Math.sin(a)); ctx.stroke(); }
  say(ctx, { basic: 'turns', advanced: `${(st ? st.rev : shell.P.speed).toFixed(2)} rev/s` }, ccx, cy + 3, { align: 'center', ...quiet });
  say(ctx, { basic: 'wet glass', advanced: 'wet glass' }, ccx + (ccx > w / 2 ? -R - 6 : R + 6), cy - R * 0.5, { align: ccx > w / 2 ? 'right' : 'left', ...quiet });
  say(ctx, { basic: 'metal bar' }, bx0 - 8, yBar + 3, { align: 'right', ...quiet }); say(ctx, { advanced: 'front' }, x0, yBar - 9, quiet); say(ctx, { advanced: 'back' }, x1, yBar - 9, { align: 'right', ...quiet });
  // the cord nearer the front, and the glass over the post (the bent-up end of a high key's bar stays under it)
  barHands.handle({ x: X(b.xs), y: yBar + 9, params: ['cords'], cursor: 'ew-resize', set: (x) => ({ cords: (x - bx0) / len - phys.NODE }) });
  if (b.post) barHands.handle({ x: xr, y: yBar - lift, params: ['contact'], cursor: 'ew-resize', set: (x) => ({ contact: (x - bx0) / len - phys.POST_AT }) });
}

// Slip speed under the cloth (glass minus cloth), last TRACE samples.
const slipHands = handles(shell, $('#contact')), slipTools = viewTools($('#contact'), { span: { label: 'Time', options: { x1: 'All', x2: '½', x4: '¼' } } });
function drawContact() {
  const { ctx, w, h } = fit($('#contact'));
  ctx.clearRect(0, 0, w, h);
  slipHands.begin(ctx);
  const st = state && state.key === focus ? state : null;
  const fs = shell.audio ? shell.audio.ctx.sampleRate : 48000;
  const V = st && st.V > 0 ? st.V : glassSpeed(shell.P);
  let vmax = 1.6 * V, vmin = -0.2 * V;
  if (st) for (let i = 0; i < TRACE; i++) { vmax = Math.max(vmax, st.trS[i] * 1.05); vmin = Math.min(vmin, st.trS[i] * 1.05); }
  [vmin, vmax] = slipHands.steady('speed', [vmin, vmax]);
  const n = viewLevel() === 2 ? TRACE / +slipTools.span.slice(1) : TRACE, from = TRACE - n;
  const F = frame(ctx, w, h, { x: { lo: 0, hi: (1000 * n) / fs, name: 'time', unit: 'ms', words: ['a moment', 'later'] }, y: { lo: 100 * vmin, hi: 100 * vmax, name: 'slip speed', unit: 'cm/s', words: ['stuck', 'slipping'] } });
  const { l, r, t: top, b: y0 } = F.box, X = (i) => l + ((r - l) * (i - from)) / (n - 1), Y = (v) => F.Y(100 * v);
  ctx.strokeStyle = css('--muted'); ctx.setLineDash([4, 3]);
  for (const v of [0, V]) { ctx.beginPath(); ctx.moveTo(l, Y(v)); ctx.lineTo(r, Y(v)); ctx.stroke(); }
  ctx.setLineDash([]);
  say(ctx, { basic: 'the glass’s speed', advanced: `V, the glass: ${(100 * V).toFixed(1)} cm/s` }, l + 5, Y(V) - 5, { color: css('--muted') });
  F.read();
  const speedRing = () => slipHands.handle({ x: r - 8, y: Y(glassSpeed(shell.P)), params: ['speed'], cursor: 'ns-resize', set: (_, y) => ({ speed: (shell.P.speed * F.unY(y)) / 100 / glassSpeed(shell.P) }) });
  if (!st || !st.touch) { $('#contact-read').textContent = 'key up: the bar is off the glass'; speedRing(); return; }
  let sticks = 0;
  ctx.fillStyle = 'rgba(125,220,154,0.18)';
  for (let i = 0; i < TRACE; i++) if (Math.abs(st.trS[i]) < 1e-6 * V) { sticks++; if (i >= from) ctx.fillRect(X(i) - 0.5, top, (r - l) / n + 1, y0 - top); }
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.5; ctx.beginPath();
  for (let i = from; i < TRACE; i++) { const x = X(i), y = Y(st.trS[i]); if (i > from) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  ctx.stroke(); ctx.lineWidth = 1;
  speedRing();
  $('#contact-read').textContent = `${st.N.toFixed(2)} N on the glass · stuck ${((100 * sticks) / TRACE).toFixed(0)} % of the time`;
}

shell.keys.focus(focus);
update();
