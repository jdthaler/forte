// rhodes-viz.js — slow-motion mechanism and pickup transfer.

import { barShape } from './tine.js';
import { fit, css, animate } from '../../shared/views.js';
import { frame, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';

export const MODE_COLORS = { tine: '#7cb8ff', bar: '#d4a94e', block: '#8d8d99' };
export function modeKind(md) {
  if (md.blockFrac > 0.5) return 'block';
  return md.barFrac > md.tineFrac ? 'bar' : 'tine';
}

// ---------------------------------------------------------------------------
export class MotionView {
  constructor(canvas, shell) {
    this.shell = shell; this.hands = handles(shell, canvas);
    this.cv = canvas;
    this.D = null;
    this.speed = 0.005;
    this.t0 = performance.now();
    animate(() => this.draw(), this.cv); // skipped while hidden (shared/views.js)
  }

  // sim: { frames: [Float64Array], eta: Float64Array, dt, model, P, title }
  set(sim) {
    const { model } = sim;
    const { X, n, nq, iu, ip } = model.shapes;
    const L = model.info.L, nx = 80;
    const xs = Float64Array.from({ length: nx }, (_, i) => (L * i) / (nx - 1));
    const phi = [];
    for (let j = 0; j < nq; j++) phi.push(Float64Array.from(xs, (x) => model.tine.shape(j, x)));
    const cols = model.modes.map((m) => m.col);
    const recon = (q) => {
      let u = 0, p = 0;
      const qn = new Float64Array(nq);
      cols.forEach((c, k) => {
        u += X[iu * n + c] * q[k];
        p += X[ip * n + c] * q[k];
        for (let j = 0; j < nq; j++) qn[j] += X[(1 + j) * n + c] * q[k];
      });
      const w = new Float64Array(nx).fill(u);
      for (let j = 0; j < nq; j++) for (let i = 0; i < nx; i++) w[i] += phi[j][i] * qn[j];
      return { u, p, w };
    };
    let maxW = 1e-9;
    for (let f = 0; f < sim.frames.length; f += 2) {
      const r = recon(sim.frames[f]);
      for (let i = 0; i < nx; i++) maxW = Math.max(maxW, Math.abs(r.w[i]));
    }
    this.D = { ...sim, xs, recon, maxW, barNorm: 1 / Math.sqrt(model.info.Mb) };
    this.t0 = performance.now();
  }

  replay() { this.t0 = performance.now(); }

  draw() {
    const { ctx, w, h } = fit(this.cv);
    ctx.clearRect(0, 0, w, h);
    this.hands.begin(ctx);
    const D = this.D, muted = css('--muted');
    if (!D) {
      say(ctx, { basic: 'play a note to see it move', advanced: 'Play a note to see the tine and tone bar move' }, w / 2, h / 2, { align: 'center', color: muted });
      return;
    }
    const total = D.frames.length * D.dt;
    const tw = ((performance.now() - this.t0) / 1000) % (total / this.speed + 0.8);
    const tSim = Math.min(total, tw * this.speed);
    const fi = Math.min(D.frames.length - 1, Math.floor(tSim / D.dt));
    const { u, p, w: disp } = D.recon(D.frames[fi]);
    const info = D.model.info, pu = D.model.voice.pickup;

    // vertical scale fits the swing and the pickup's voicing offset
    const xb = 70, Lpx = Math.min(w * 0.62, w - 170);
    const sx = Lpx / info.L;
    const sy = (h * 0.5) / (2 * D.maxW + Math.abs(pu.yoff));
    const yc = h * 0.55 - (pu.yoff * sy) / 2;
    const X = (x) => xb + x * sx, Y = (d) => yc - d * sy;
    ctx.strokeStyle = 'rgba(200,204,212,0.25)'; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(xb, yc); ctx.lineTo(X(info.L) + 6, yc); ctx.stroke(); ctx.setLineDash([]);

    // harp rail + block
    ctx.fillStyle = '#2b2b33'; ctx.fillRect(xb - 58, yc - 70, 22, 130);
    ctx.fillStyle = '#5b5e66'; ctx.fillRect(xb - 36, Y(u) - 46, 36, 64);
    // tone bar, above the tine, same frame
    const Lb = 0.78 * Lpx, nb = 40;
    ctx.strokeStyle = css('--brass'); ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= nb; i++) {
      const xi = i / nb, d = u + p * D.barNorm * barShape(xi);
      const yy = Y(d) - 34;
      if (i) ctx.lineTo(xb + xi * Lb, yy); else ctx.moveTo(xb, yy);
    }
    ctx.stroke();
    // tine (steel)
    ctx.strokeStyle = css('--steel'); ctx.lineWidth = 3;
    ctx.beginPath();
    D.xs.forEach((x, i) => { if (i) ctx.lineTo(X(x), Y(disp[i])); else ctx.moveTo(X(x), Y(disp[i])); });
    ctx.stroke();
    // tuning spring
    const si = Math.round((info.s / info.L) * (D.xs.length - 1));
    ctx.fillStyle = '#a7aab3';
    ctx.fillRect(X(info.s) - 5, Y(disp[si]) - 5, 10, 10);
    ctx.strokeStyle = '#6f727b'; ctx.lineWidth = 1;
    for (let k = -4; k <= 4; k += 2) { ctx.beginPath(); ctx.moveTo(X(info.s) + k, Y(disp[si]) - 5); ctx.lineTo(X(info.s) + k, Y(disp[si]) + 5); ctx.stroke(); }
    // pickup: pole axis sits at tine displacement −yoff
    // pickup (drawn at a fixed size; only its axis height is to scale)
    const tipX = X(info.L), poleY = Y(-pu.yoff);
    const glow = Math.min(h * 0.3, pu.wid * sy);
    const grd = ctx.createRadialGradient(tipX + 10, poleY, 0, tipX + 10, poleY, glow);
    grd.addColorStop(0, 'rgba(239,90,74,0.28)'); grd.addColorStop(1, 'rgba(239,90,74,0)');
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.ellipse(tipX + 10, poleY, 26, glow, 0, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = '#9a9ca3'; ctx.fillRect(tipX + 8, poleY - 5, 16, 10);
    ctx.fillStyle = '#3a2420'; ctx.fillRect(tipX + 24, poleY - 18, 36, 36);
    ctx.strokeStyle = css('--accent'); ctx.strokeRect(tipX + 24, poleY - 18, 36, 36);
    ctx.strokeStyle = 'rgba(239,90,74,0.5)'; ctx.setLineDash([2, 4]);
    ctx.beginPath(); ctx.moveTo(tipX - 30, poleY); ctx.lineTo(tipX + 8, poleY); ctx.stroke(); ctx.setLineDash([]);
    // hammer
    const xh = X(info.xh), top = Y(D.eta[fi]) + 3;
    if (top < h + 30) {
      ctx.fillStyle = '#1f1f24'; ctx.fillRect(xh - 9, top + 8, 18, 34);
      ctx.fillStyle = '#5a5a63'; ctx.fillRect(xh - 9, top, 18, 9);
    }
    const P = this.shell.P;
    say(ctx, { basic: 'hammer', advanced: 'hammer' }, xh + 14, h - 10, { color: muted });
    this.hands.handle({ x: tipX + 42, y: Y(-P.offset * pu.wid), params: ['offset'], cursor: 'ns-resize', set: (x, y) => ({ offset: (y - yc) / sy / pu.wid }) });
    this.hands.handle({ x: xh, y: h - 14, params: ['strike'], cursor: 'ew-resize', set: (x) => ({ strike: (x - xb) / sx / info.line }) });
    this.hands.handle({ x: xb + P.springPos * Lpx, y: Y(disp[si]), params: ['springPos'], cursor: 'ew-resize', set: (x) => ({ springPos: (x - xb) / Lpx }) });
    // labels
    const quiet = { color: muted }, mid = { align: 'center', color: muted };
    say(ctx, { advanced: `t = ${(tSim * 1000).toFixed(2)} ms` }, 12, 18, { size: 13 });
    say(ctx, { advanced: `tine ${(info.L * 1000).toFixed(1)} mm, its tip swinging ±${(D.maxW * 1000).toFixed(2)} mm · height ×${(sy / sx).toFixed(0)}` }, 110, 18, quiet);
    say(ctx, { basic: 'brass tone bar', advanced: 'tone bar' }, xb + Lb / 2, Y(0) - 50, mid);
    say(ctx, { basic: 'steel tine', advanced: 'tine' }, X(0.6 * info.L), Y(-0.5 * D.maxW) + 18, mid);
    say(ctx, { basic: 'magnet and coil', advanced: 'pickup' }, tipX + 42, poleY + 34, mid);
    say(ctx, { advanced: D.title }, w - 12, 18, { align: 'right' });
    scaleBar(ctx, w - 120, h - 12, 1000 / sx, 'mm', { want: 60 });
    scaleBar(ctx, w - 48, h - 26, 1000 / sy, 'mm', { want: 40, vertical: true });
  }
}

// ---------------------------------------------------------------------------
export class PickupView {
  constructor(canvas, shell) {
    this.shell = shell; this.hands = handles(shell, canvas);
    this.cv = canvas;
    this.D = null;
    this.tools = viewTools(canvas, { wave: { label: 'Output', options: { t3: '3 cycles', t1: '1 cycle' } } });
    animate(() => this.draw(), this.cv); // skipped while hidden (shared/views.js)
  }
  set(d) { this.D = d; } // d.flux(Y, w): the model's flux curve; d.wave: three cycles of the output, at d.fs
  draw() {
    const { ctx, w, h } = fit(this.cv);
    ctx.clearRect(0, 0, w, h);
    this.hands.begin(ctx);
    const D = this.D;
    if (!D) return;
    const muted = css('--muted'), grid = css('--grid'), accent = css('--accent'), adv = viewLevel() === 2;
    const wid = D.wid, span = 3.2 * wid, split = Math.round(h * 0.58), dmax = 0.86 / wid; // dmax: the slope's most, per m
    const F = frame(ctx, w, split, {
      x: { lo: -1000 * span, hi: 1000 * span, name: 'tine’s height at the magnet', short: 'height', unit: 'mm', words: ['below the magnet', 'above it'] },
      y: { lo: 0, hi: 1.05, name: 'flux Φ, of its most', short: 'flux Φ', words: [null, 'magnetism'] },
      y2: adv ? { lo: (-1.1 * dmax) / 1000, hi: (1.1 * dmax) / 1000, name: 'dΦ/dY', unit: 'per mm' } : null,
    });
    const { l: pad, r: right, t: top, b: floor } = F.box, X = (Y) => F.X(1000 * Y), Yc = F.Y, slope = (s) => floor - (floor - top) * (0.5 + (0.4545 * s) / dmax);
    // swing band
    const a = D.yoff + D.yMin, b = D.yoff + D.yMax;
    ctx.fillStyle = 'rgba(124,184,255,0.18)';
    ctx.fillRect(X(a), top, Math.max(2, X(b) - X(a)), floor - top);
    ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(X(0), top); ctx.lineTo(X(0), floor); ctx.stroke();
    // flux curve and its slope
    ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 200; i++) { const Y = -span + (2 * span * i) / 200; const px = X(Y), py = Yc(D.flux(Y, wid)); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke(); ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(239,90,74,0.4)'; ctx.setLineDash([3, 3]); ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const Y = -span + (2 * span * i) / 200, s = (-3 * Y / (wid * wid)) * (1 + (Y / wid) ** 2) ** -2.5;
      const px = X(Y), py = slope(s);
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.stroke(); ctx.setLineDash([]);
    // rest position
    ctx.strokeStyle = css('--accent-2'); ctx.beginPath(); ctx.moveTo(X(D.yoff), top); ctx.lineTo(X(D.yoff), floor); ctx.stroke();
    say(ctx, { basic: 'how far the tine swings', advanced: 'swing' }, Math.max(pad + 4, X(a) + 4), floor - 6, { color: '#7cb8ff' });
    this.hands.handle({ x: X(this.shell.P.offset * wid), y: floor - 6, params: ['offset'], cursor: 'ew-resize', area: [pad, top, right, floor], set: (x) => ({ offset: F.unX(x) / 1000 / wid }) });
    // output waveform
    const whole = D.wave;
    if (!whole?.length) { F.read(); return; }
    const wave = adv && this.tools.wave === 't1' ? whole.subarray(0, Math.max(2, Math.round(whole.length / 3))) : whole;
    let mx = 1e-9;
    for (const v of wave) mx = Math.max(mx, Math.abs(v));
    const O = frame(ctx, w, h - split, { top: split, x: { lo: 0, hi: (1000 * (wave.length - 1)) / D.fs, name: 'time', unit: 'ms', words: ['a moment', 'later'] }, y: { lo: -1.1 * mx, hi: 1.1 * mx, name: 'output, of full scale', short: 'output', words: [null, 'output'] } });
    ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(O.box.l, O.Y(0)); ctx.lineTo(O.box.r, O.Y(0)); ctx.stroke();
    ctx.strokeStyle = css('--accent-2'); ctx.beginPath();
    wave.forEach((v, i) => { const px = O.box.l + ((O.box.r - O.box.l) * i) / (wave.length - 1), py = O.Y(v); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
    ctx.stroke();
    F.read(); O.read();
  }
}
