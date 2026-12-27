// cimbalom-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, number, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { TUNING_KEEP } from '../../shared/tuning.js';
import { INSTRUMENT } from './cimbalom-instrument.js';
import { wasmModel } from './cimbalom-wasm.js';
import { courses } from './cimbalom-map.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const M = await wasmModel();

const $ = (s) => document.querySelector(s);
const HEAD = '#e8e2d0';
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 60, course = null, state = null, decay = [], forceSeq = -1, force = null;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { if (key !== focus) decay = []; focus = key; update(); },
  onParam: (id) => { if (['build', 'detune', 'bridge', 'loss', 'strike', '*', ...TUNING_KEEP].includes(id)) update(); },
  onPanic: () => { decay = []; },
  onMessage: (m) => {
    if (m.type !== 'state') return;
    state = m;
    if (m.key === focus) {
      const t = performance.now() / 1000;
      decay.push([t, m.level]);
      while (decay.length && decay[0][0] < t - 8) decay.shift();
    }
    if (m.forceSeq !== forceSeq && m.forceN > 0) { forceSeq = m.forceSeq; force = { dt: m.forceDt, f: m.force.slice(0, m.forceN), on: m.onTime, n: m.contacts, peak: m.peakF }; read(); }
  },
});

const len = (L) => (L >= 1 ? `${L.toFixed(2)} m` : `${(L * 100).toFixed(L < 0.1 ? 1 : 0)} cm`);
const SIDE = { whole: '', right: ' · the right of the treble bridge (its left a fifth above)', left: ' · the left of the treble bridge (its right a fifth below)' };

// The focused key's course and the spectrum's markers: the struck side's partials and the far side's.
function update() {
  const P = shell.P;
  course = M.course(focus, P);
  const near = M.partials(focus, P, { fmax: 20000, nmax: 48 }), far = course.Lfar > 0 ? M.partials(focus, P, { far: true, fmax: 20000, nmax: 32 }) : [];
  spectrum.set(course.f0, [
    ...near.map((p, i) => ({ f: p.f, alpha: 0.25 + 0.6 * Math.exp(-i / 10) })),
    ...far.map((p, i) => ({ f: p.f, color: css('--accent-2'), alpha: 0.2 + 0.5 * Math.exp(-i / 8) })),
  ]);
  $('#course-key').textContent = noteName(focus);
  const wire = course.wound ? 'copper-wound' : 'steel';
  $('#course-read').textContent = `${course.strings} ${wire} strings · ${len(course.L)} struck · ${course.T.toFixed(0)} N each${SIDE[course.side]}`;
  read();
}

function read() {
  if (force) $('#contact-read').textContent = `${(force.on * 1000).toFixed(2)} ms on the strings · ${force.n} ${force.n === 1 ? 'contact' : 'contacts'} · up to ${force.peak.toFixed(1)} N`;
}

// ---- view 1: one string of the course, its far side, the hammer and the dampers -----------------
const scv = $('#strings'), hands = handles(shell, scv);
let ampScale = 1e-3;
animate(() => {
  const { ctx, w, h } = fit(scv);
  ctx.clearRect(0, 0, w, h);
  hands.begin(ctx);
  if (!course) return;
  const s = state && state.key === focus && state.shaped ? state : null;
  const L = course.L, Lf = course.Lfar, total = L + Lf;
  const x0 = 16, x1 = w - 16, sx = (x1 - x0) / total, yc = h * 0.55;
  // the struck side runs from the bridge it is nearer (X = 0) away from it: on the right of the
  // dulcimer's treble bridge it runs right; on its left, or a whole string, it runs left
  const leftward = course.side !== 'right';
  const bridgeX = leftward ? x0 + L * sx : x0 + Lf * sx;
  const X = (u) => (leftward ? bridgeX - u * sx : bridgeX + u * sx);      // struck side, u from the bridge
  const Xf = (u) => (leftward ? bridgeX + u * sx : bridgeX - u * sx);     // far side
  const ends = [X(L), bridgeX, ...(Lf > 0 ? [Xf(Lf)] : [])];
  // the amplitude scale follows the loudest swing, slowly
  let mx = 0;
  if (s) { for (const a of s.a) mx += Math.abs(a); for (const b of s.b) mx += Math.abs(b); }
  ampScale = Math.max(mx, ampScale * 0.995, 1e-4);
  const sy = (0.32 * h) / ampScale;
  // the damper bar under the course
  ctx.fillStyle = s && s.damped ? 'rgba(220, 80, 70, 0.55)' : 'rgba(255,255,255,0.08)';
  ctx.fillRect(Math.min(X(L * 0.62), X(L * 0.78)), yc + 10, Math.abs(X(L * 0.78) - X(L * 0.62)), 6);
  // the string, at rest and moving
  ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.moveTo(Math.min(...ends), yc); ctx.lineTo(Math.max(...ends), yc); ctx.stroke();
  const draw = (amps, len, Xof, color) => {
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const u = (i / 160) * len;
      let y = 0;
      if (amps) for (let n = 0; n < amps.length; n++) y += amps[n] * Math.sin(((n + 1) * Math.PI * u) / len);
      const xx = Xof(u), yy = yc + y * sy;
      if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
    }
    ctx.stroke(); ctx.lineWidth = 1;
  };
  if (Lf > 0) draw(s ? s.b : null, Lf, Xf, css('--accent-2'));
  draw(s ? s.a : null, L, X, css('--accent'));
  // the bridges: the struck side's, and the other ends
  ctx.fillStyle = css('--text');
  for (const e of ends) { ctx.beginPath(); ctx.moveTo(e - 5, yc + 9); ctx.lineTo(e + 5, yc + 9); ctx.lineTo(e, yc + 1); ctx.closePath(); ctx.fill(); }
  // the hammer's head, over the strike point
  const xh = s ? s.xh : shell.P.strike * L;
  let y0 = 0;
  if (s) for (let n = 0; n < s.a.length; n++) y0 += s.a[n] * Math.sin(((n + 1) * Math.PI * xh) / L);
  const gap = s && s.gap >= 0 ? s.gap : 3; // mm above the strings
  const hy = Math.max(10, yc + y0 * sy - 7 - Math.min(gap * 6, 0.35 * h));
  ctx.fillStyle = HEAD; ctx.beginPath(); ctx.ellipse(X(xh), hy, 9, 6, 0, 0, 2 * Math.PI); ctx.fill();
  ctx.strokeStyle = HEAD; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(xh), hy - 5); ctx.lineTo(X(xh) + (leftward ? 40 : -40), hy - 30); ctx.stroke(); ctx.lineWidth = 1;
  hands.handle({ x: X(shell.P.strike * L), y: hy, params: ['strike'], cursor: 'ew-resize', set: (x) => ({ strike: ((leftward ? bridgeX - x : x - bridgeX) / sx) / L }) });
  // labels
  const mid = { align: 'center', color: css('--muted') }, wide = (a, b) => Math.abs(b - a);
  say(ctx, { basic: 'the struck side', advanced: `${number(course.f0, 1)} Hz` }, (X(0) + X(L)) / 2, h - 6, mid);
  if (Lf > 0) say(ctx, { basic: wide(Xf(0), Xf(Lf)) > 170 ? 'the far side sings along' : null, advanced: `${number(course.ffar, 1)} Hz` }, (Xf(0) + Xf(Lf)) / 2, h - 6, mid);
  const larger = Math.round(sy / 1000 / sx) || 1;
  say(ctx, { advanced: larger > 1 ? `swing ${number(larger)}× larger` : 'swing to scale' }, x0, 12, { color: css('--muted') });
  scaleBar(ctx, x1 - 90, 18, 100 / sx, 'cm', { want: 80 });
}, scv);

// ---- view 2: the decay of the focused key ------------------------------------------------------
const dcv = $('#decay'), decayTools = viewTools(dcv, { span: { label: 'Time', options: { s2: '2 s', s8: '8 s' }, value: 's8' } });
animate(() => {
  const { ctx, w, h } = fit(dcv);
  ctx.clearRect(0, 0, w, h);
  const top = 30, range = 120, now = performance.now() / 1000, secs = viewLevel() === 2 ? +decayTools.span.slice(1) : 8;
  const F = frame(ctx, w, h, { x: { lo: -secs, hi: 0, name: 'time', unit: 's', words: ['earlier', 'now'] }, y: { lo: top - range, hi: top, name: 'force on the bridge', short: 'level', unit: 'dB re 1 N', words: ['quiet', 'loud'] } });
  const X = (t) => F.X(t - now), { Y } = F;
  F.read();
  if (decay.length < 2) return;
  ctx.save(); ctx.beginPath(); ctx.rect(F.box.l, 0, F.box.r - F.box.l, h); ctx.clip();
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.5; ctx.beginPath();
  decay.forEach(([t, d], i) => { const yy = Y(Math.max(top - range, Math.min(top, d))); if (i) ctx.lineTo(X(t), yy); else ctx.moveTo(X(t), yy); });
  ctx.stroke(); ctx.lineWidth = 1;
  ctx.restore();
  $('#decay-read').textContent = `${noteName(focus)} · ${decay[decay.length - 1][1] > -150 ? `${decay[decay.length - 1][1].toFixed(0)} dB re 1 N` : 'silent'}`;
}, dcv);

// ---- view 3: the last stroke's force --------------------------------------------------------------
const ccv = $('#contact');
animate(() => {
  const { ctx, w, h } = fit(ccv);
  ctx.clearRect(0, 0, w, h);
  const n = force?.f.length ?? 0, T = force ? n * force.dt : 0.002, pk = force ? Math.max(1e-6, ...force.f) : 1;
  const F = frame(ctx, w, h, { x: { lo: 0, hi: 1000 * T, name: 'time', unit: 'ms', words: ['it lands', 'it leaves'] }, y: { lo: 0, hi: 1.06 * pk, name: 'force', unit: 'N', words: [null, 'harder'] } });
  if (!force) { say(ctx, { basic: 'play a key to see its hammer stroke', advanced: 'play a key to see its hammer stroke' }, (F.box.l + F.box.r) / 2, h / 2, { align: 'center', color: css('--muted') }); return; }
  const X = (t) => F.X(1000 * t), { Y } = F;
  ctx.fillStyle = 'rgba(224, 149, 90, 0.25)'; ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(X(0), Y(0));
  for (let i = 0; i < n; i++) ctx.lineTo(X((i + 0.5) * force.dt), Y(force.f[i]));
  ctx.lineTo(X(T), Y(0)); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1;
  say(ctx, { basic: 'each hump: the hammer on the string', advanced: `peak ${number(pk, 1)} N · ∫F dt ${number(1000 * force.f.reduce((a, b) => a + b, 0) * force.dt, 2)} N·ms` }, F.box.r - 4, F.box.t + 12, { align: 'right', color: css('--muted') });
  F.read();
}, ccv);

// ---- view 4: every string, from the player's seat -------------------------------------------------
const mcv = $('#map'), mapHands = handles(shell, mcv), MAPS = { cimbalom: courses('cimbalom'), dulcimer: courses('dulcimer') };
for (const [build, map] of Object.entries(MAPS)) for (const c of map) for (const p of c.parts) p.wound = M.course(p.key, { ...shell.P, build }).wound;
const COPPER = '208 138 78', PLAIN = '195 208 218';
animate(() => {
  const { ctx, w, h } = fit(mcv);
  ctx.clearRect(0, 0, w, h);
  mapHands.begin(ctx);
  const P = shell.P, map = MAPS[P.build] ?? MAPS.cimbalom, padX = 6, top = 4, foot = 16;
  const X = (x) => padX + x * (w - 2 * padX), Y = (y) => h - foot - y * (h - foot - top), row = (h - foot - top) / map.length;
  // how brightly each key's course is lit: from 60 dB under a newton on the bridge to 20 dB over it
  const ringing = state?.ringing ?? [], loudestNow = Math.max(-200, ...ringing.map((r) => r.level));
  const named = new Set(ringing.filter((r) => r.level > Math.max(-30, loudestNow - 16)).map((r) => r.key)); // (not the ones that only ring along)
  const lit = new Map(ringing.map((r) => [r.key, Math.max(0, Math.min(1, (r.level + 60) / 80))]));
  // the soundboard, and the bridges the strings cross: a line through each one's caps
  ctx.fillStyle = 'rgb(150 100 55 / 0.16)'; ctx.beginPath();
  const near = map[0], far = map[map.length - 1];
  ctx.moveTo(X(near.ends[0]), h - foot); ctx.lineTo(X(far.ends[0]), top); ctx.lineTo(X(far.ends[1]), top); ctx.lineTo(X(near.ends[1]), h - foot); ctx.closePath(); ctx.fill();
  ctx.font = '9px "Forte Sans", system-ui, sans-serif'; ctx.textAlign = 'center';
  const names = [];
  let shared = null;
  for (const c of map) {
    const y = Y(c.y);
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgb(195 208 218 / 0.13)'; ctx.beginPath(); ctx.moveTo(X(c.ends[0]), y); ctx.lineTo(X(c.ends[1]), y); ctx.stroke(); // the whole wire, to its pins
    const loudest = Math.max(0, ...c.parts.map((p) => (p.rest ? 0 : lit.get(p.key) ?? 0)));
    for (const p of c.parts) {
      const own = p.rest ? 0 : lit.get(p.key) ?? 0, u = P.build === 'dulcimer' ? Math.max(own, 0.6 * loudest) : own; // (the dulcimer's two parts share their bridge, and ring together)
      const one = p.wound ? COPPER : PLAIN;
      ctx.lineWidth = 1 + 2.2 * u; ctx.strokeStyle = u > 0 ? `color-mix(in srgb, rgb(${one}), white ${(60 * u).toFixed(0)}%)` : `rgb(${one})`;
      ctx.globalAlpha = p.rest ? 0.3 + 0.7 * u : 0.5 + 0.5 * u;
      ctx.beginPath(); ctx.moveTo(X(p.x0) + 1, y); ctx.lineTo(X(p.x1) - 1, y); ctx.stroke();
      ctx.globalAlpha = 1;
      if (p.rest) continue;
      if (named.has(p.key)) names.push({ x: X(p.at), y, name: noteName(p.key), on: true });
      else if (p.key % 12 === 0) names.push({ x: X(p.at), y, name: noteName(p.key) });
      if (p.key === focus) shared = c.parts.filter((q) => q.key !== focus).map((q) => noteName(q.key));
      mapHands.note({ box: [X(p.x0), y - row / 2, X(p.x1), y + row / 2], key: p.key });
    }
    ctx.fillStyle = '#b8894f'; for (const b of c.bridges) ctx.fillRect(X(b) - 1.5, y - Math.min(3, row / 2.4), 3, Math.min(6, row / 1.2));
  }
  for (const n of names.sort((a, b) => (a.on ? 1 : 0) - (b.on ? 1 : 0))) { // the sounding ones' names on top
    if (!viewLevel()) break;
    const wide = ctx.measureText(n.name).width + 6;
    ctx.fillStyle = n.on ? css('--accent') : 'rgb(20 22 26 / 0.85)'; ctx.beginPath(); ctx.roundRect(n.x - wide / 2, n.y - 6, wide, 12, 3); ctx.fill();
    ctx.fillStyle = n.on ? '#14161a' : '#c9d2da'; ctx.fillText(n.name, n.x, n.y + 3);
  }
  say(ctx, { basic: 'you sit here', advanced: 'you sit here' }, w / 2, h - 4, { align: 'center', color: css('--muted') });
  $('#map-read').textContent = !shared ? `${noteName(focus)} is past its compass` : shared.length ? `${noteName(focus)} · ${shared.join(' · ')}: one string` : `${noteName(focus)}: a string of its own`;
}, mcv);

update();
