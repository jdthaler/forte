// ringdown-viz.js — QNM plane, Kerr cross-section, strain / spectrum.

import { spinFromU } from './ringdown-params.js';
import { frame, say, viewLevel, onViews } from '../../shared/plot.js';

function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
function fit(cv) {
  const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
  const w = Math.max(10, Math.round(r.width)), h = Math.max(10, Math.round(r.height));
  const W = Math.round(w * dpr), H = Math.round(h * dpr); // integers, or the bitmap is reset every frame
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const ctx = cv.getContext('2d');
  ctx.setTransform(W / w, 0, 0, H / h, 0, 0);
  return { ctx, w, h };
}
export const L_COLORS = { 2: '#7cc0ff', 3: '#ffb35a', 4: '#8fe38f' };

// A canvas view that redraws only when it has changed and is visible: data
// changes call touch(); size changes (including being shown again from the
// Views menu) are caught by a ResizeObserver, and its hands (shared/handles.js) wake it. Subclasses or owners set draw().
export class Lazy {
  constructor(canvas, hands = null) {
    this.cv = canvas; this.hands = hands; this.dirty = true;
    onViews(() => { this.dirty = true; });
    if (globalThis.ResizeObserver) new ResizeObserver(() => { this.dirty = true; }).observe(canvas);
  }
  touch() { this.dirty = true; }
  frame() { const due = this.hands?.awake() || this.dirty; if (due && this.cv.offsetParent !== null) { this.dirty = false; this.draw(); } }
}

// ---------------------------------------------------------------------------
export function drawPlane(cv, bank, a, excited, hands, { tools = {}, Msun = 60 } = {}) {
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  hands.begin(ctx);
  const hz = tools.freq === 'hz', perM = 1 / (2 * Math.PI * Msun * 4.925491e-6); // Mω = 1, in Hz
  const xMax = 2.1, yMax = 0.75, lv = viewLevel();
  const F = frame(ctx, w, h, {
    x: { lo: 0, hi: xMax, name: hz ? 'frequency Re ω / 2π' : 'frequency Re Mω', unit: hz ? 'Hz' : '', words: ['lower', 'higher pitch'], ...(hz ? { ticks: [0, 100, 200, 300, 400, 500, 600, 700, 800, 1000, 1200, 1400, 1600, 2000, 3000, 4000, 6000].filter((f, i, t) => f / perM <= xMax && (f === 0 || f / perM / xMax > 0)).map((f) => f / perM), format: (v) => (v * perM).toFixed(0) } : {}) },
    y: { lo: yMax, hi: 0, scale: 'sqrt', ticks: [0, 0.01, 0.05, 0.1, 0.2, 0.4, 0.7], format: (v) => String(v), name: 'damping −Im Mω, √ scale', words: ['dies at once', 'rings longer'] },
  });
  const { X, box: { t: top, b: bot } } = F, Y = (d) => F.Y(Math.max(0, d));
  // horizon frequency lines m·Ω_H
  const rp = 1 + Math.sqrt(1 - a * a), OmH = a / (2 * rp);
  ctx.font = '10.5px system-ui, sans-serif'; ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(177,140,255,0.5)'; ctx.fillStyle = 'rgba(177,140,255,0.8)'; ctx.textAlign = 'center';
  for (let m = 1; m <= 4 && lv === 2; m++) {
    if (m * OmH > xMax) break;
    ctx.beginPath(); ctx.moveTo(X(m * OmH), top); ctx.lineTo(X(m * OmH), bot); ctx.stroke();
    ctx.fillText(`${m}Ω_H`, X(m * OmH), bot - 4);
  }
  ctx.setLineDash([]);
  // trajectories
  for (const md of bank.modes) {
    ctx.strokeStyle = L_COLORS[md.l]; ctx.globalAlpha = md.n === 0 ? 0.45 : 0.2; ctx.lineWidth = md.n === 0 ? 1.2 : 0.8;
    if (md.m < 0) ctx.setLineDash([3, 3]);
    ctx.beginPath();
    for (let i = 0; i < md.re.length; i++) { const px = X(md.re[i]), py = Y(Math.exp(md.lim[i])); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.globalAlpha = 1; ctx.lineWidth = 1;
  // where each mode is now
  for (const md of bank.modes) {
    const o = bank.omega(md.l, md.m, md.n, a);
    ctx.fillStyle = L_COLORS[md.l]; ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(X(o.re), Y(-o.im), 2, 0, 2 * Math.PI); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // excited modes
  const maxA = Math.max(1e-12, ...excited.map((e) => e.level));
  for (const e of excited) {
    const o = bank.omega(e.l, e.m, e.n, a);
    const r = 3 + 9 * Math.max(0, 1 + Math.log10(e.level / maxA) / 2);
    ctx.strokeStyle = L_COLORS[e.l]; ctx.fillStyle = L_COLORS[e.l]; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(X(o.re), Y(-o.im), r, 0, 2 * Math.PI); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
    say(ctx, { advanced: `(${e.l},${e.m},${e.n})`, basic: e.l === 2 && e.m === 2 && e.n === 0 ? 'the note' : e.l === 4 && e.m === 4 && !e.n ? 'overtones' : null }, X(o.re) + (e.m < e.l ? -r - 4 : r + 4), Y(-o.im) + (e.n ? 10 : e.m < e.l ? -7 : -5), { align: e.m < e.l ? 'right' : 'left' });
  }
  ctx.lineWidth = 1;
  // the fundamental, (2, 2, 0), pulled along its line: the spin whose place on it is nearest the pointer
  const at = (spin) => { const o = bank.omega(2, 2, 0, spin); return [X(o.re), Y(-o.im)]; }, [x, y] = at(a);
  hands.handle({ x, y, params: ['spinU'], set: (px, py) => {
    let best = 0, near = Infinity;
    for (let u = 0; u <= 6; u += 0.02) { const [qx, qy] = at(spinFromU(u)), d = Math.hypot(qx - px, qy - py); if (d < near) { near = d; best = u; } }
    return { spinU: best };
  } });
  F.read((at, px, py) => { const re = ((px - F.box.l) / (F.box.r - F.box.l)) * xMax, im = yMax * ((py - top) / (bot - top)) ** 2, tau = Msun * 4.925491e-3 / im; return `${(re * perM).toFixed(0)} Hz · dies by e in ${tau.toFixed(2)} ms · Q ${(re / (2 * im)).toFixed(1)}`; });
}

// ---------------------------------------------------------------------------
export function drawKerr(cv, a, iotaDeg, hands, { tools = {}, rPlusKm = 0 } = {}) {
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  hands.begin(ctx);
  const muted = css('--muted');
  const lv = viewLevel(), sc = Math.min((h * 0.43) / 2.6, w * (lv ? 0.125 : 0.2)), cx = lv ? Math.max(sc * 2.35, Math.min(w * 0.42, w - sc * 2.2 - 170)) : w / 2, cy = h / 2;
  const curve = (rOf, close = true) => {
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const th = (Math.PI * 2 * i) / 120, r = rOf(th);
      const x = Math.sqrt(r * r + a * a) * Math.sin(th), z = r * Math.cos(th);
      if (i) ctx.lineTo(cx + sc * x, cy - sc * z); else ctx.moveTo(cx + sc * x, cy - sc * z);
    }
    if (close) ctx.closePath();
  };
  const rp = 1 + Math.sqrt(1 - a * a), rm = 1 - Math.sqrt(1 - a * a);
  // ergosphere
  curve((th) => 1 + Math.sqrt(1 - a * a * Math.cos(th) ** 2));
  ctx.fillStyle = 'rgba(177,140,255,0.12)'; ctx.fill(); ctx.strokeStyle = 'rgba(177,140,255,0.6)'; ctx.setLineDash([4, 3]); ctx.stroke(); ctx.setLineDash([]);
  // outer horizon
  curve(() => rp); ctx.fillStyle = '#000'; ctx.fill(); ctx.strokeStyle = '#7d6bb8'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.lineWidth = 1;
  // inner horizon and ring singularity
  if (rm > 1e-3) { curve(() => rm); ctx.strokeStyle = 'rgba(125,107,184,0.5)'; ctx.stroke(); }
  ctx.fillStyle = '#ff6b6b';
  ctx.beginPath(); ctx.arc(cx + sc * a, cy, 2, 0, 2 * Math.PI); ctx.arc(cx - sc * a, cy, 2, 0, 2 * Math.PI); ctx.fill();
  // spin axis
  ctx.strokeStyle = muted; ctx.beginPath(); ctx.moveTo(cx, cy + sc * 2.3); ctx.lineTo(cx, cy - sc * 2.3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy - sc * 2.3); ctx.lineTo(cx - 4, cy - sc * 2.3 + 8); ctx.lineTo(cx + 4, cy - sc * 2.3 + 8); ctx.closePath(); ctx.fillStyle = muted; ctx.fill();
  // observer direction
  const io = (iotaDeg * Math.PI) / 180, L = sc * 2.6;
  ctx.strokeStyle = css('--accent-2'); ctx.setLineDash([2, 3]);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + L * Math.sin(io), cy - L * Math.cos(io)); ctx.stroke(); ctx.setLineDash([]);
  const km = tools.length === 'km', perKm = rPlusKm / rp, len = (r) => (km ? `${(r * perKm).toFixed(0)} km` : `${r.toFixed(2)} M`), rE = 2;
  say(ctx, { basic: 'you', advanced: `you, ι = ${iotaDeg.toFixed(0)}°` }, cx + L * Math.sin(io) + 14, cy - L * Math.cos(io) + 4, { color: css('--accent-2') });
  const violet = 'rgba(190,160,255,0.95)', rx = Math.sqrt(rp * rp + a * a), ex = Math.sqrt(rE * rE + a * a), lx = cx + sc * ex + 22;
  const lead = (text, x, y, tx, ty, color) => { const says = lv === 2 ? text.advanced : lv === 1 ? text.basic : null; if (!says) return; ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx - 4, ty - 4); ctx.stroke(); ctx.restore(); says.split('\n').forEach((t, i) => say(ctx, { basic: t, advanced: t }, tx, ty + 14 * i, { color })); };
  lead({ basic: 'past here,\nnothing comes back', advanced: `horizon r₊ = ${len(rp)}` }, cx + sc * rx * 0.94, cy + sc * rp * 0.34, lx, cy + sc * 0.62 + 6, css('--text'));
  lead({ basic: 'space itself is\ndragged round here', advanced: `ergosphere, out to ${len(rE)}` }, cx + sc * (rx + ex) / 2, cy, lx, cy - 4, violet);
  lead({ advanced: `ring singularity, a = ${a.toFixed(3)} M` }, cx + sc * a + 3, cy + 2, lx, cy + sc * 1.3, '#ff8a8a');
  say(ctx, { basic: 'it spins about this line', advanced: 'spin axis' }, cx - 8, cy - sc * 2.3 + 11, { align: 'right', color: muted });
  if (lv === 2) { // a ruler along the bottom, in the units chosen
    const unit = km ? 100 * Math.ceil(perKm / 100) / perKm : 1, y = h - 14;
    ctx.save(); ctx.strokeStyle = ctx.fillStyle = css('--text'); ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.moveTo(cx - sc * 2.6, y); ctx.lineTo(cx - sc * 2.6 + sc * unit, y);
    for (const q of [0, unit]) { ctx.moveTo(cx - sc * 2.6 + sc * q, y - 4); ctx.lineTo(cx - sc * 2.6 + sc * q, y + 4); } ctx.stroke();
    ctx.font = '10.5px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(km ? `${(unit * perKm).toFixed(0)} km` : `1 M (GM/c² = ${perKm.toFixed(0)} km)`, cx - sc * 2.6 + sc * unit + 8, y + 3.5); ctx.restore();
  }
  const l = Math.min(L, h / 2 - 11);
  hands.handle({ x: cx + l * Math.sin(io), y: cy - l * Math.cos(io), params: ['inclination'], set: (x, y) => ({ inclination: (Math.atan2(Math.max(0, x - cx), cy - y) * 180) / Math.PI }) });
}

// ---------------------------------------------------------------------------
export class WaveView extends Lazy {
  constructor(cv, tools = {}) { super(cv); this.mode = 'wave'; this.d = null; this.tools = tools; }
  set(d) { this.d = d; this.touch(); }   // { hp, hx, dur, fs, modes }: evenly spaced over dur seconds
  draw() {
    const { ctx, w, h } = fit(this.cv);
    ctx.clearRect(0, 0, w, h);
    const d = this.d, muted = css('--muted'), grid = css('--grid');
    ctx.font = '10px system-ui, sans-serif';
    if (!d) { ctx.fillStyle = muted; ctx.textAlign = 'center'; ctx.fillText('Play a key', w / 2, h / 2); return; }
    const padL = 40, padR = 10, top = 8, bot = h - 18;
    if (this.mode === 'wave') {
      const tM = this.tools.time === 'M', log = this.tools.size === 'log', part = this.tools.span === 'start' ? 0.35 : 1;
      const N = d.hp.length, n = Math.max(2, Math.round(N * part)), T = (d.dur * 1000 * (n - 1)) / (N - 1), M = d.Msun * 4.925491e-3; // GM/c³, ms
      let mx = 1e-12;
      for (let i = 0; i < N; i++) mx = Math.max(mx, Math.abs(d.hp[i]), Math.abs(d.hx[i]));
      const F = frame(ctx, w, h, {
        x: { lo: 0, hi: tM ? T / M : T, name: tM ? 'time, in GM/c³' : 'time', unit: tM ? '' : 'ms', words: ['the collision', 'time'] },
        y: log ? { lo: -60, hi: 0, name: 'strain |h|, re its peak', unit: 'dB', words: [null, 'stronger'] } : { lo: -1.05, hi: 1.05, name: 'strain h, re its peak', words: [null, 'squeeze and stretch'], ticks: [-1, -0.5, 0, 0.5, 1], format: (q) => String(q).replace('-', '−') },
      });
      const { box } = F, X = (i) => box.l + ((box.r - box.l) * i) / (n - 1), Y = (q) => (log ? Math.min(box.b, F.Y(20 * Math.log10(Math.abs(q) / mx + 1e-9))) : F.Y(q / mx));
      if (!log) { ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(box.l, Y(0)); ctx.lineTo(box.r, Y(0)); ctx.stroke(); }
      ctx.lineWidth = 1.4;
      for (const [arr, col] of [[d.hx, css('--cross')], [d.hp, css('--plus')]]) {
        ctx.strokeStyle = col; ctx.beginPath();
        for (let i = 0; i < n; i++) { if (i) ctx.lineTo(X(i), Y(arr[i])); else ctx.moveTo(X(i), Y(arr[i])); }
        ctx.stroke();
      }
      ctx.lineWidth = 1;
      const m = d.modes.find((q) => q.l === 2 && q.m === 2 && q.n === 0);
      if (m) say(ctx, { advanced: `(2,2,0): ${m.f.toFixed(1)} Hz, τ ${(m.tau * 1000).toFixed(2)} ms, Q ${m.Q.toFixed(1)}` }, box.r - 4, box.t + 12, { align: 'right', color: muted });
      say(ctx, { basic: 'the new hole rings like a bell…' }, box.l + (box.r - box.l) * 0.3, box.t + 14, { color: css('--text') });
      say(ctx, { basic: '…and is still' }, box.r - 6, F.Y(0) - 12, { align: 'right', color: css('--text') });
      F.read((at, px, py) => { const u = (px - box.l) / (box.r - box.l), i = Math.round(u * (n - 1)), t = u * T, f = (q) => (q / mx).toFixed(3).replace('-', '−'); return `${tM ? `${(t / M).toFixed(1)} GM/c³` : `${t.toFixed(2)} ms`} · h₊ ${f(d.hp[i])} · h× ${f(d.hx[i])}`; });
    } else {
      // Lorentzian lines: |Σ C₊/(γ + 2πi(f − f_n))|
      const fLo = 20, fHi = Math.min(20000, d.fs / 2);
      const X = (f) => padL + ((w - padL - padR) * Math.log(f / fLo)) / Math.log(fHi / fLo);
      const N = 600, vals = new Float64Array(N);
      let mx = -Infinity;
      for (let i = 0; i < N; i++) {
        const f = fLo * (fHi / fLo) ** (i / (N - 1));
        let re = 0, im = 0;
        for (const md of d.modes) {
          for (const sgn of [1, -1]) {           // positive and mirror frequency
            const dr = md.gamma, di = 2 * Math.PI * (f - sgn * md.f), den = dr * dr + di * di;
            const cr = sgn > 0 ? md.cpr : md.cpr, ci = sgn > 0 ? md.cpi : -md.cpi;
            re += (cr * dr + ci * di) / den; im += (ci * dr - cr * di) / den;
          }
        }
        vals[i] = 20 * Math.log10(Math.hypot(re, im) + 1e-30);
        mx = Math.max(mx, vals[i]);
      }
      const Y = (db) => top + ((bot - top) * (mx - db)) / 60;
      ctx.strokeStyle = grid; ctx.fillStyle = muted; ctx.textAlign = 'center';
      for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { if (f > fHi) continue; ctx.beginPath(); ctx.moveTo(X(f), top); ctx.lineTo(X(f), bot); ctx.stroke(); ctx.fillText(f >= 1000 ? `${f / 1000}k` : `${f}`, X(f), h - 4); }
      ctx.strokeStyle = css('--plus'); ctx.beginPath();
      for (let i = 0; i < N; i++) { const f = fLo * (fHi / fLo) ** (i / (N - 1)); const y = Y(Math.max(mx - 60, vals[i])); if (i) ctx.lineTo(X(f), y); else ctx.moveTo(X(f), y); }
      ctx.stroke();
      ctx.textAlign = 'left'; ctx.fillStyle = muted;
      for (const md of d.modes) if (md.n === 0) ctx.fillText(`${md.l}${md.m}${md.n}`, X(md.f) + 2, top + 10);
      ctx.fillText('h₊ spectrum (dB): each mode a Lorentzian of width γ/π', padL + 4, bot - 4);
    }
  }
}
