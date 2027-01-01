// stickypad-main.js — the page: wires the shell to the engine and draws the views.
// The slow-motion view and the release plot rerun the key's mechanism
// offline (the same Pluck the engine plays), with the engine's model: the
// same C++, built as WebAssembly.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame as axes, number, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './stickypad-instrument.js';
import { wasmModel } from './stickypad-wasm.js';

const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum });
const VELS = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1];
const reedTools = viewTools($('#reed'), { pace: { label: 'The pluck takes', options: { s4: '4.5 s', s15: '15 s' } } });
const show = () => (viewLevel() === 2 && reedTools.pace === 's15' ? 15 : 4.5), HOLD = 1.0; // seconds of slow motion, then a pause
let focus = 60, focusVel = null, sim = null, curve = null, kr = null, shapes = null, t0 = 0, frame = 0, lastRelease = null, dirty = true;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key, vel) => { focus = key; focusVel = vel; dirty = true; },
  onMessage: (m) => { if (m.type === 'release' && m.key === focus) lastRelease = m; },
  onParam: (id) => { if (id === 'velocity') focusVel = null; dirty = true; },
});

const vel = () => focusVel ?? shell.P.velocity;
const mm = (x) => (x * 1e3).toFixed(x < 1e-4 ? 3 : 2);

function update() {
  dirty = false;
  const P = shell.P;
  kr = model.keyReed(focus, P);
  sim = model.simulatePluck(focus, P, vel(), { periods: 5, frames: 600 });
  curve = model.releaseCurve(focus, P, VELS);
  shapes = kr.modes.map((_, n) => Array.from({ length: 41 }, (__, j) => kr.shape(n, (j / 40) * kr.L)));
  t0 = performance.now();
  shell.keys.focus(focus);
  $('#focus-name').textContent = noteName(focus);

  // modes: frequency, sustain with the pad up / pad down, and size at the tip after a release
  const r = sim.rel, cp = P.padC, A1 = Math.abs(kr.modes[0].release * kr.modes[0].phiT);
  const lvl = kr.modes.map((md) => 20 * Math.log10(Math.abs(md.release * md.phiT) / A1 + 1e-12));
  spectrum.set(kr.f0, kr.modes.map((md, n) => ({ f: md.f, alpha: Math.max(0.15, Math.min(0.9, 0.9 + lvl[n] / 80)) })));
  $('#modes').innerHTML = '<tr><th>mode</th><th>f (Hz)</th><th>f / f₁</th><th>T60 held</th><th>T60 pad down</th><th>tip, after release</th></tr>'
    + kr.modes.map((md, n) => {
      const sd = md.sigma + 0.5 * cp * md.phiC * md.phiC; // the foam dashpot's modal damping
      const t = (x) => (x >= 1 ? `${x.toFixed(1)} s` : `${(x * 1e3).toFixed(0)} ms`);
      return `<tr><td>${n + 1}</td><td>${md.f.toFixed(1)}</td><td>${md.ratio.toFixed(2)}</td><td>${t(md.T60)}</td><td>${t(6.91 / sd)}</td><td>${n ? `${lvl[n].toFixed(0)} dB` : '0 dB'}</td></tr>`;
    }).join('');
  const es = P.pickup === 'es', v = model.voicing(focus), vT = model.voicingT(focus);
  const rows = [
    ['reed', `${(kr.L * 1e3).toFixed(1)} × ${(kr.b * 1e3).toFixed(1)} × ${(kr.h * 1e3).toFixed(2)} mm steel, ${kr.Msolder < 1e-6 ? 'no' : `${(kr.Msolder * 1e3).toFixed(kr.Msolder < 1e-4 ? 3 : 2)} g`} solder`],
    ['stiffness at pad', `${(kr.kc / 1e3).toFixed(2)} N/mm (pad at ${(kr.xc * 1e3).toFixed(1)} mm)`],
    ['key speed', `${(model.keySpeed(vel()) * 100).toFixed(1)} cm/s at the pad (velocity ${vel().toFixed(2)})`],
    ['release', r ? `${r.F.toFixed(2)} N at ${mm(r.y)} mm, ${(r.t * 1e3).toFixed(1)} ms after the key starts` : 'none: the bond holds'],
    ['bond', `F₀ = ${(P.tack * 1e3).toFixed(0)} mN → G₀ = ${model.workOfAdhesion(P.tack).toFixed(2)} J/m² over a ${(model.PAD.a0 * 1e3).toFixed(2)} mm disc`],
    ['pickup here', es ? `plate ${(P.plateGap * v).toFixed(2)} mm from the tip, edge ${(P.offset * v).toFixed(2)} mm up` : `pole ${(P.gap * vT).toFixed(2)} mm under the tip`],
  ];
  if (sim) rows.push(['slowed down', `${(4.5 / sim.tEnd).toFixed(0)} times`]);
  $('#info').innerHTML = rows.map(([k, x]) => `<dt>${k}</dt><dd>${x}</dd>`).join('');
}

// ---- slow motion: the reed, the pad, the bond, the pickup ---------------------------
const reedHands = handles(shell, $('#reed'));
function drawReed() {
  const { ctx, w, h } = fit($('#reed'));
  ctx.clearRect(0, 0, w, h);
  reedHands.begin(ctx);
  if (!sim) return;
  const N = sim.t.length, el = ((performance.now() - t0) / 1000) % (show() + HOLD);
  const i = (frame = Math.min(N - 1, Math.floor((Math.min(1, el / show())) * (N - 1))));
  const P = shell.P, es = P.pickup === 'es', v = model.voicing(focus), g = es ? P.plateGap * 1e-3 * v : P.gap * 1e-3 * model.voicingT(focus), ye = P.offset * 1e-3 * v;
  const adv = viewLevel() === 2, hm = (adv ? 0.56 : 0.68) * h, quiet = { color: css('--muted') }, yr = 0.5 * hm, xa = 0.1 * w, xb = 0.78 * w, X = (x) => xa + (x / kr.L) * (xb - xa);
  let ymax = (es ? 0.3 : 0.75) * g; // (the magnet's pole kept in sight)
  for (let j = 0; j < N; j++) ymax = Math.max(ymax, Math.abs(sim.y[j]), Math.abs(sim.yc[j]));
  const s = (0.32 * hm) / ymax, Y = (y) => yr - s * y;
  const rel = sim.rel, iRel = rel ? sim.t.findIndex((t) => t >= rel.t) : N;

  // rest line and clamp
  ctx.strokeStyle = css('--grid'); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(xa, yr); ctx.lineTo(w - 8, yr); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#3a3a44'; ctx.fillRect(xa - 26, yr - 22, 26, 44);
  // pickup
  ctx.fillStyle = css('--muted');
  if (es) {
    const px = xb + 14, ey = Y(ye);
    ctx.fillStyle = css('--accent-2'); ctx.globalAlpha = 0.8; ctx.fillRect(px, Math.min(ey, hm) - 0.32 * hm, 5, 0.32 * hm); ctx.globalAlpha = 1;
    say(ctx, { basic: 'pickup', advanced: 'plate, +300 V' }, px + 9, Math.max(12, ey - 0.25 * hm), quiet);
    ctx.strokeStyle = css('--accent-2'); ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(px - 8, ey); ctx.lineTo(px + 30, ey); ctx.stroke(); ctx.setLineDash([]);
    reedHands.handle({ x: px + 3, y: ey, params: ['offset'], cursor: 'ns-resize', set: (nx, ny) => ({ offset: (((yr - ny) / s) * 1e3) / v }) });
  } else {
    const top = Y(-g), pw = 0.09 * (xb - xa);
    ctx.fillStyle = '#6b6f7a'; ctx.fillRect(xb - pw / 2, top, pw, Math.max(4, hm - top));
    ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 1;
    for (let k = 0; k < 6; k++) { const yy = top + 8 + k * 4; if (yy > hm) break; ctx.beginPath(); ctx.moveTo(xb - pw / 2 - 4, yy); ctx.lineTo(xb + pw / 2 + 4, yy); ctx.stroke(); }
    say(ctx, { basic: 'pickup', advanced: 'pole + coil' }, xb + pw / 2 + 8, Math.min(hm - 4, top + 12), quiet);
    reedHands.handle({ x: xb, y: Math.min(hm - 10, top), params: ['gap'], cursor: 'ns-resize', set: (nx, ny) => ({ gap: (((ny - yr) / s) * 1e3) / model.voicingT(focus) }) });
  }
  // the reed: Σ φ_n(x) q_n, and the solder lump
  const q = sim.q[i], shapeY = (j) => { let y = 0; for (let n = 0; n < shapes.length; n++) y += shapes[n][j] * q[n]; return y; };
  ctx.strokeStyle = css('--steel'); ctx.lineWidth = 3; ctx.beginPath();
  for (let j = 0; j <= 40; j++) { const xx = X((j / 40) * kr.L), yy = Y(shapeY(j)); if (j) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
  ctx.stroke(); ctx.lineWidth = 1;
  const yt = Y(shapeY(40)), bw = 0.12 * (xb - xa);
  const lump = 8 * Math.sqrt(kr.r / 1.68); // the solder, 8 px thick on the default C2; a bare reed has none
  if (lump > 0.5) { ctx.fillStyle = css('--solder'); ctx.fillRect(xb - bw, yt - 1.5 - lump / 2, bw, lump); }
  // the pad: holder, foam, face, and the bond (its width is the bonded radius)
  const xc = X(kr.xc), pw = 0.11 * (xb - xa), face = Y(sim.face[i]) - 2, hold = Math.max(10, Y(sim.h[i]) - 2 - 0.12 * hm);
  ctx.strokeStyle = '#55555f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xc, 0); ctx.lineTo(xc, hold); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#55555f'; ctx.fillRect(xc - pw / 2 - 3, hold - 4, pw + 6, 5);
  ctx.fillStyle = css('--foam'); ctx.globalAlpha = 0.75; ctx.fillRect(xc - pw / 2, hold + 1, pw, Math.max(2, face - hold - 1)); ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  for (let k = 1; k < 4; k++) { const yy = hold + ((face - hold) * k) / 4; ctx.beginPath(); ctx.moveTo(xc - pw / 2, yy); ctx.lineTo(xc + pw / 2, yy); ctx.stroke(); }
  ctx.fillStyle = '#2a2018'; ctx.fillRect(xc - pw / 2, face - 1, pw, 3);
  const a = sim.a[i];
  if (a > model.PAD.aMin) { ctx.fillStyle = css('--bond'); ctx.fillRect(xc - (a * pw) / 2, face + 1, a * pw, 3); }
  say(ctx, { basic: 'sticky pad', advanced: 'pad: foam, tacky face' }, xc + pw / 2 + 6, Math.max(12, hold + 10), quiet);
  scaleBar(ctx, xa, hm - 5, (1000 * kr.L) / (xb - xa), 'mm', { want: 60 });
  scaleBar(ctx, xa + 100, hm - 5, 1000 / s, 'mm', { want: 0.3 * hm, vertical: true });

  // phase readout
  const t = sim.t[i];
  let ph;
  if (!rel || i < iRel) ph = a > 0.98 ? 'stuck to the pad' : `peeling, ${(a * 100).toFixed(0)} % left`;
  else ph = 'ringing free';
  $('#phase').textContent = `${ph} · ${(t * 1e3).toFixed(1)} ms`; // (as wide whatever it says: #phase in the page's style)

  // traces: pad force and tip height, with the release marked
  const most = (arr) => { let m = 1e-12; for (const x of arr) m = Math.max(m, Math.abs(x)); return m; }, mF = most(sim.F), mY = most(sim.y), below = Math.round(hm + 6);
  const F = axes(ctx, w, h - below, { top: below, x: { lo: 0, hi: 1000 * sim.t[N - 1], name: 'time', unit: 'ms', words: ['the key lifts', 'it rings'] }, y: { lo: -mF, hi: mF, name: 'pad force', short: 'force', unit: 'N' }, y2: adv ? { lo: -1000 * mY, hi: 1000 * mY, name: 'tip', unit: 'mm' } : null });
  const { l, r: right, t: ty, b: floor } = F.box, mid = (ty + floor) / 2, half = 0.96 * (mid - ty);
  ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.moveTo(l, mid); ctx.lineTo(right, mid); ctx.stroke();
  for (const [arr, m, col] of [[sim.F, mF, css('--bond')], [sim.y, mY, css('--accent')]]) {
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let j = 0; j < N; j++) { const xx = l + (j / (N - 1)) * (right - l), yy = mid - (half * arr[j]) / m; if (j) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
    ctx.stroke(); ctx.lineWidth = 1;
  }
  const cx = l + (i / (N - 1)) * (right - l);
  ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(cx, ty); ctx.lineTo(cx, floor); ctx.stroke(); ctx.globalAlpha = 1;
  if (rel && iRel < N) {
    const rx = l + (iRel / (N - 1)) * (right - l); ctx.strokeStyle = css('--bond'); ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(rx, ty); ctx.lineTo(rx, floor); ctx.stroke(); ctx.setLineDash([]);
    say(ctx, { basic: 'it lets go', advanced: 'release' }, rx - 4, floor - 3, { align: 'right', color: css('--bond') });
  }
  F.read();
}

// ---- force vs deflection: the spring line, the tack, the release points ---------------
function drawForce() {
  const { ctx, w, h } = fit($('#force'));
  ctx.clearRect(0, 0, w, h);
  if (!sim || !curve) return;
  const P = shell.P;
  const iRel = sim.rel ? sim.t.findIndex((t) => t >= sim.rel.t) : sim.t.length;
  let xm = 1e-9, fm = P.tack;
  for (const c of curve) { xm = Math.max(xm, c.y); fm = Math.max(fm, c.F); }
  for (let j = 0; j < iRel; j++) { xm = Math.max(xm, sim.yc[j]); fm = Math.max(fm, sim.F[j]); }
  xm *= 1.15; fm *= 1.15;
  const F = axes(ctx, w, h, { x: { lo: 0, hi: 1000 * xm, name: 'deflection at the pad', short: 'deflection', unit: 'mm', words: ['at rest', 'pulled up'] }, y: { lo: 0, hi: fm, name: 'force', unit: 'N', words: [null, 'harder'] } });
  const X = (y) => F.X(1000 * y), { Y } = F, padL = F.box.l, right = F.box.r, quiet = { color: css('--muted') };
  // the reed's spring, F = k_c y, and the static tack
  ctx.strokeStyle = css('--steel'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(xm), Y(kr.kc * xm)); ctx.stroke(); ctx.lineWidth = 1;
  const on = Math.min(xm * 0.45, (fm / kr.kc) * 0.5);
  say(ctx, { basic: 'the reed pulls back', advanced: `reed: ${(kr.kc / 1e3).toFixed(2)} N/mm` }, X(on) + 8, Y(kr.kc * on) + 14, { color: css('--steel') });
  ctx.strokeStyle = css('--bond'); ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(padL, Y(P.tack)); ctx.lineTo(right, Y(P.tack)); ctx.stroke(); ctx.setLineDash([]);
  say(ctx, { basic: 'the pad’s stickiness', advanced: `static tack F₀ = ${number(P.tack, 2)} N` }, padL + 5, Y(P.tack) - 5, { color: css('--bond') });
  // this note's drag, as it happens
  ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 1.5; ctx.beginPath();
  for (let j = 0; j < iRel; j++) { if (j) ctx.lineTo(X(sim.yc[j]), Y(sim.F[j])); else ctx.moveTo(X(sim.yc[j]), Y(sim.F[j])); }
  ctx.stroke(); ctx.lineWidth = 1;
  if (frame < iRel) { ctx.fillStyle = css('--accent-2'); ctx.beginPath(); ctx.arc(X(sim.yc[frame]), Y(sim.F[frame]), 4, 0, 2 * Math.PI); ctx.fill(); }
  // release points, slow keys (dim) to fast (bright)
  curve.forEach((c, k) => {
    if (c.stuck) return;
    ctx.fillStyle = css('--accent'); ctx.globalAlpha = 0.3 + (0.7 * k) / (curve.length - 1);
    ctx.beginPath(); ctx.arc(X(c.y), Y(c.F), 3.5, 0, 2 * Math.PI); ctx.fill();
  });
  ctx.globalAlpha = 1;
  const c0 = curve[0], c1 = curve[curve.length - 1];
  if (!c0.stuck) say(ctx, { basic: 'slow key', advanced: `${(c0.V * 100).toFixed(0)} cm/s` }, X(c0.y) - 8, Y(c0.F) + 4, { align: 'right', ...quiet });
  if (!c1.stuck) say(ctx, { basic: 'fast key', advanced: `${(c1.V * 100).toFixed(0)} cm/s` }, X(c1.y) - 8, Y(c1.F) + 4, { align: 'right', ...quiet });
  if (sim.rel) { ctx.strokeStyle = css('--text'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X(sim.rel.y), Y(sim.rel.F), 7, 0, 2 * Math.PI); ctx.stroke(); ctx.lineWidth = 1; }
  if (lastRelease && lastRelease.key === focus) { // the last release the engine actually played
    ctx.strokeStyle = css('--accent'); const x = X(lastRelease.y), y = Y(lastRelease.F);
    ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 6, y); ctx.closePath(); ctx.stroke();
  }
  F.read();
}

// ---- what the pickup hears: its curve, the swing on it, and the signal the two make ----
const hearHands = handles(shell, $('#hears'));
function drawHears() {
  const { ctx, w, h } = fit($('#hears'));
  ctx.clearRect(0, 0, w, h);
  hearHands.begin(ctx);
  if (!sim) return;
  const P = shell.P, es = P.pickup === 'es', v = model.voicing(focus), vT = model.voicingT(focus);
  const g = (es ? P.plateGap * v : P.gap * vT) * 1e-3, ye = P.offset * 1e-3 * v;
  const curveAt = (y) => (es ? model.esCap(y, g, ye) : model.emFlux(y, g));
  // the swing once the reed is free, as its fundamental: ± the most the tip reaches
  const iRel = sim.rel ? sim.t.findIndex((t) => t >= sim.rel.t) : -1;
  let A = 0;
  if (iRel >= 0) for (let j = iRel; j < sim.y.length; j++) A = Math.max(A, Math.abs(sim.y[j]));
  const reach = 1.35 * Math.max(A, 0.1e-3);
  const lo = hearHands.steady('lo', es ? -reach : -Math.max(reach, 1.12 * g)), hi = hearHands.steady('hi', es ? Math.max(reach, 1.3 * ye) : reach);
  const adv = viewLevel() === 2, split = Math.round((adv ? 0.62 : 0.6) * h), unit = es ? 1e12 : 1; // (the coil's flux is as a share of what it is with the tip 1 mm off)
  // the curve, from the pole up (it has no value inside the pole)
  const from = es ? lo : Math.max(lo, -g), n = 160, ys = Array.from({ length: n + 1 }, (_, i) => from + ((hi - from) * i) / n), cs = ys.map(curveAt);
  let c0 = Math.min(...cs), c1 = Math.max(...cs);
  if (!(c1 > c0)) c1 = c0 + 1e-30;
  const room = 0.04 * (c1 - c0), F = axes(ctx, w, split, { x: { lo: 1000 * lo, hi: 1000 * hi, name: 'tip’s height', unit: 'mm', words: ['down', 'up'] }, y: { lo: unit * (c0 - room), hi: unit * (c1 + room), name: es ? 'capacitance' : 'flux, of that at 1 mm', short: es ? 'cap.' : 'flux', unit: es ? 'pF' : '', words: ['weak', 'strong'] } });
  const { l: pad, r: right, t: top, b: base } = F.box, X = (y) => F.X(1000 * y), Y = (c) => F.Y(unit * c);
  const muted = css('--muted'), grid = css('--grid'), accent = css('--accent'), acc2 = css('--accent-2');
  if (A > 0) { ctx.fillStyle = acc2; ctx.globalAlpha = 0.16; ctx.fillRect(X(-A), top, X(A) - X(-A), base - top); ctx.globalAlpha = 1; }
  ctx.save(); ctx.beginPath(); ctx.rect(pad, top, right - pad, base - top); ctx.clip();
  // straight: the curve's own slope where the reed rests
  const d = 1e-7, C0 = curveAt(0), slope = (curveAt(d) - curveAt(-d)) / (2 * d);
  ctx.strokeStyle = muted; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(X(lo), Y(C0 + slope * lo)); ctx.lineTo(X(hi), Y(C0 + slope * hi)); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.beginPath();
  ys.forEach((y, i) => { if (i) ctx.lineTo(X(y), Y(cs[i])); else ctx.moveTo(X(y), Y(cs[i])); });
  ctx.stroke(); ctx.lineWidth = 1;
  ctx.restore();
  // the pickup itself: the pole's face, or the plate's edge
  const at = es ? ye : -g;
  ctx.strokeStyle = muted; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(X(at), top); ctx.lineTo(X(at), base); ctx.stroke(); ctx.setLineDash([]);
  hearHands.handle({ x: X(at), y: base - 8, params: [es ? 'offset' : 'gap'], cursor: 'ew-resize', area: [pad, top, right, base],
    set: (x) => { const y = F.unX(x); return es ? { offset: y / v } : { gap: -y / vT }; } });
  // the tip now, as the slow motion has it
  const yn = sim.y[frame];
  if (Number.isFinite(yn) && yn > from && yn < hi) { ctx.fillStyle = css('--text'); ctx.beginPath(); ctx.arc(X(yn), Y(curveAt(yn)), 4, 0, 2 * Math.PI); ctx.fill(); }
  say(ctx, { basic: 'the pickup’s bend adds the bite', advanced: 'dashed: a straight pickup' }, right - 4, top + 12, { align: 'right', color: muted });
  F.read();
  // the signal over three swings: the T's coil hears how fast the flux changes, the N's rail the capacitance itself
  if (!(A > 0)) return;
  const N = 240, sig = (f) => { const c = Array.from({ length: N + 1 }, (_, i) => f(A * Math.sin((6 * Math.PI * i) / N))); if (es) { const m = c.reduce((s, x) => s + x, 0) / c.length; return c.map((x) => x - m); } return c.map((x, i) => (i < N ? c[i + 1] - x : c[1] - c[0])); };
  const heard = sig((y) => curveAt(es ? y : Math.max(y, -0.98 * g))), pure = sig((y) => C0 + slope * y), m = Math.max(...heard.map(Math.abs), ...pure.map(Math.abs)) || 1;
  const S = axes(ctx, w, h - split, { top: split, x: { lo: 0, hi: 3, name: 'time, in swings', short: 'swings', words: ['three swings', null] }, y: { lo: -1.05, hi: 1.05, name: 'signal' } });
  const yz = S.Y(0), amp = yz - S.Y(1), plot = (a) => { ctx.beginPath(); a.forEach((x, i) => { const px = S.X((3 * i) / N), py = yz - (amp * x) / m; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.stroke(); };
  ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(S.box.l, yz); ctx.lineTo(S.box.r, yz); ctx.stroke();
  ctx.strokeStyle = muted; ctx.setLineDash([4, 4]); plot(pure); ctx.setLineDash([]);
  ctx.strokeStyle = accent; ctx.lineWidth = 1.5; plot(heard); ctx.lineWidth = 1;
  // its second harmonic, from the same samples (the engine's, without the rail's or the coils' own filter)
  const bin = (k) => { let a = 0, b = 0; for (let i = 0; i < N; i++) { const p = (6 * Math.PI * k * i) / N; a += heard[i] * Math.cos(p); b += heard[i] * Math.sin(p); } return Math.hypot(a, b); };
  const db = (k) => 20 * Math.log10(bin(k) / bin(1) + 1e-9), lab = (x) => (x < -60 ? 'none' : `${x.toFixed(0)} dB`);
  $('#hears-read').textContent = `2nd harmonic ${lab(db(2))} · 3rd ${lab(db(3))}`;
}

const shown = (cv) => cv.offsetParent !== null; // views can be hidden from the Views menu
animate(() => { if (dirty) update(); if (shown($('#reed'))) drawReed(); if (shown($('#force'))) drawForce(); if (shown($('#hears'))) drawHears(); });
