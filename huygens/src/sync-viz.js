// sync-viz.js — devil's staircase / Arnold tongues, firing raster.

import { noteName } from './tuning.js';
import { frame, onViews, say, viewLevel, viewTools } from '../../shared/plot.js';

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

export const JUST_MARKS = [
  [1, 1, 'unison'], [16, 15, '16:15'], [9, 8, '9:8'], [7, 6, '7:6'], [6, 5, '6:5'], [5, 4, '5:4'], [4, 3, '4:3'],
  [7, 5, '7:5'], [3, 2, '3:2'], [8, 5, '8:5'], [5, 3, '5:3'], [7, 4, '7:4'], [9, 5, '9:5'], [15, 8, '15:8'], [2, 1, '2:1'],
];
const PLAIN_MARKS = { unison: 'unison', '5:4': 'third', '4:3': 'fourth', '3:2': 'fifth', '5:3': 'sixth', '2:1': 'octave' };
const PARTS = { octave: [0, 1200], third: [280, 420], fifth: [640, 760] }; // cents
const cents = (p, q) => 1200 * Math.log2(p / q);
// colour a lock by its complexity (p + q): simple ratios bright and warm
function lockColor(code) {
  const p = Math.floor(code / 100), q = code % 100, c = p + q;
  const hue = (200 + c * 23) % 360, light = Math.max(30, 70 - c * 2);
  return `hsl(${hue} 80% ${light}%)`;
}

// Redraw a view only when it has changed, it is visible, and the page is
// animating: data changes call touch(); size changes (including being shown
// again from the Views menu) are caught by a ResizeObserver, and its hands (shared/handles.js) wake it.
class Lazy {
  constructor(canvas) {
    this.cv = canvas; this.dirty = true;
    onViews(() => this.touch());
    if (globalThis.ResizeObserver) new ResizeObserver(() => { this.dirty = true; }).observe(canvas);
  }
  touch() { this.dirty = true; }
  frame() { const due = this.hands?.awake() || this.dirty; if (due && this.cv.offsetParent !== null) { this.dirty = false; this.draw(); } }
}

export class StairView extends Lazy {
  constructor(canvas, hands = null) {
    super(canvas);
    this.hands = hands;
    this.stair = null;       // { xs, ys }
    this.rows = [];          // tongue rows: { kick, xs, row }
    this.nRows = 24; this.kmax = 0.15;
    this.kick = 0.06;
    this.marks = [];         // current chord: natural intervals (cents)
    this.tools = viewTools(canvas, { part: { label: 'Intervals', options: { octave: 'An octave', third: 'Thirds', fifth: 'The fifth' } }, pull: { label: 'Pull', options: { far: '± 40 cents', near: '± 10' } } });
  }
  reset(full) { this.stair = null; if (full) this.rows = []; this.touch(); }
  draw() {
    const { ctx, w, h } = fit(this.cv);
    ctx.clearRect(0, 0, w, h);
    this.hands?.begin(ctx);
    const muted = css('--muted'), grid = css('--grid'), text = css('--text');
    const adv = viewLevel() === 2, [c0, c1] = PARTS[adv ? this.tools.part : 'octave'], range = adv && this.tools.pull === 'near' ? 10 : 40, half = Math.round(h * 0.47);
    const A = frame(ctx, w, half - 8, { top: 8, y: { lo: -range, hi: range, ticks: [-range, -range / 2, 0, range / 2, range], name: 'pull', unit: 'cents', words: ['pulled flat', 'pulled sharp'] } });
    const B = frame(ctx, w, h - half, { top: half, fill: 'rgba(0,0,0,0.25)', x: { lo: c0, hi: c1, ticks: c1 - c0 > 600 ? [0, 200, 400, 600, 800, 1000, 1200] : undefined, name: 'interval, before they pull', short: 'interval', unit: 'cents', words: ['the same note', 'an octave apart'] }, y: { lo: 0, hi: this.kmax * 100, ticks: [0, 5, 10, 15], name: 'coupling', unit: '%', words: ['weak', 'strong'] } });
    const X = B.X, { l: padL, r: right, b: bot } = B.box, top = A.box.t, mid = A.box.b, inside = (x) => x >= padL - 0.5 && x <= right + 0.5;
    // just-ratio guides
    for (const [p, q, name] of JUST_MARKS) {
      const x = X(cents(p, q));
      if (!inside(x)) continue;
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke();
      if (p + q <= 13 || c1 - c0 < 600) say(ctx, { basic: PLAIN_MARKS[name], advanced: name }, Math.max(18, Math.min(w - 18, x)), 13, { align: 'center', color: muted });
    }
    // --- top: pull = measured − natural interval
    const Y = A.Y;
    ctx.save(); ctx.beginPath(); ctx.rect(padL, 0, right - padL, h); ctx.clip();
    if (adv) { ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(padL, Y(0)); ctx.lineTo(right, Y(0)); ctx.stroke(); }
    if (this.stair) {
      const { xs, ys } = this.stair;
      ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.5; ctx.beginPath();
      let pen = false;
      for (let i = 0; i < xs.length; i++) {
        const v = ys[i] - xs[i];
        if (!Number.isFinite(v)) { pen = false; continue; }
        const y = Y(Math.max(-range, Math.min(range, v)));
        if (pen) ctx.lineTo(X(xs[i]), y); else { ctx.moveTo(X(xs[i]), y); pen = true; }
      }
      ctx.stroke(); ctx.lineWidth = 1;
    } else { ctx.fillStyle = muted; ctx.textAlign = 'center'; ctx.font = '12px system-ui, sans-serif'; ctx.fillText('computing…', (padL + w) / 2, (top + mid) / 2); }
    // --- bottom: tongue map
    const t0 = B.box.t, YK = (k) => B.Y(100 * k);
    for (const r of this.rows) {
      if (!r) continue;
      const y0 = YK(r.kick + this.kmax / (2 * this.nRows)), y1 = YK(r.kick - this.kmax / (2 * this.nRows));
      const dx = r.xs[1] - r.xs[0];
      for (let i = 0; i < r.xs.length; i++) {
        if (!r.row[i]) continue;
        ctx.fillStyle = lockColor(r.row[i]);
        ctx.fillRect(X(r.xs[i] - dx / 2), y0, Math.max(1, X(dx) - X(0) + 0.5), y1 - y0 + 0.5);
      }
    }
    ctx.strokeStyle = text; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(padL, YK(this.kick)); ctx.lineTo(right, YK(this.kick)); ctx.stroke(); ctx.setLineDash([]);
    // current chord's intervals above its lowest note
    for (const m of this.marks) {
      const c = ((m % 1200) + 1200) % 1200 || (m > 0 ? 1200 : 0);
      ctx.fillStyle = css('--accent-2');
      ctx.beginPath(); ctx.arc(X(c), YK(this.kick), 4.5, 0, 2 * Math.PI); ctx.fill();
      ctx.beginPath(); ctx.arc(X(c), Y(0), 3.5, 0, 2 * Math.PI); ctx.fill();
    }
    ctx.restore();
    say(ctx, { basic: 'coloured: they fall into step', advanced: 'coloured: locked, a colour for each p:q' }, padL + 6, t0 + 13);
    A.read(({ y }, px) => `${B.unX(px).toFixed(0)} cents · pull ${y.toFixed(1)} cents`); B.read(({ x, y }) => `${x.toFixed(0)} cents · ${y.toFixed(1)} %`);
    this.hands?.handle({ x: right - 8, y: YK(this.kick), params: ['kick'], cursor: 'ns-resize', area: [padL, t0, right, bot], set: (_, y) => ({ kick: B.unY(y) / 100 }) });
  }
}

// Firing raster, triggered on the lowest note so a locked chord stands still. pairs: the locks found
// (lock-analysis.js), each row's with the lowest note written at its end.
export class RasterView extends Lazy {
  constructor(canvas) { super(canvas); this.state = null; this.pairs = []; this.tools = viewTools(canvas, { span: { label: 'Show', options: { two: '2 periods', four: '4 periods' }, value: 'four' } }); }
  set(st) { this.state = st; this.touch(); }
  draw() {
    const { ctx, w, h } = fit(this.cv);
    ctx.clearRect(0, 0, w, h);
    const st = this.state, muted = css('--muted');
    ctx.font = '11px system-ui, sans-serif';
    if (!st || !st.fires.length) {
      ctx.fillStyle = muted; ctx.textAlign = 'center';
      ctx.fillText('Hold a chord: each row is one oscillator, each tick a lamp firing', w / 2, h / 2);
      return;
    }
    const rows = [...st.fires].filter((r) => r.times.length > 2).sort((a, b) => a.key - b.key);
    if (!rows.length) return;
    const root = rows[0], nr = root.times.length;
    const per = (root.times[nr - 1] - root.times[Math.max(0, nr - 9)]) / (Math.min(nr, 9) - 1);
    const turns = viewLevel() === 2 && this.tools.span === 'two' ? 2 : 4, span = turns * per;
    // trigger: of the root firings that leave a full window after them, the
    // latest one shared with the most other notes (a locked chord's pattern
    // restarts there, so the picture stands still)
    const others = rows.slice(1).map((r) => new Set(r.times));
    let trig = root.times[0], best = -1;
    for (let i = nr - 1; i >= 0; i--) {
      const t = root.times[i];
      if (t + span > st.t) continue;
      if (st.t - t > 0.6 * st.fs + span) break;
      let shared = 0;
      for (const s of others) if (s.has(t)) shared++;
      if (shared > best) { best = shared; trig = t; }
    }
    const F = frame(ctx, w - 34 - (rows.length > 1 ? 34 : 0), h, { left: 34, x: { lo: 0, hi: (1000 * span) / st.fs, name: 'time', unit: 'ms', words: ['a flash of the lowest note', 'later'] } });
    const { l: padL, r: right, b: floor } = F.box, rh = Math.min(26, (floor - 6) / rows.length);
    const X = (t) => F.X((1000 * (t - trig)) / st.fs);
    ctx.font = '11px system-ui, sans-serif';
    rows.forEach((r, i) => {
      const y = 6 + i * rh;
      ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(padL, y, right - padL, rh - 3);
      say(ctx, { basic: noteName(r.key), advanced: noteName(r.key) }, padL - 6, y + rh / 2 + 3, { align: 'right', color: muted });
      ctx.fillStyle = css('--accent');
      for (const t of r.times) {
        if (t < trig - 1 || t > trig + span) continue;
        ctx.fillRect(X(t) - 1, y + 2, 2, rh - 7);
      }
      const pr = i > 0 && this.pairs.find((p) => p.a.key === root.key && p.b.key === r.key);
      if (!pr) return;
      say(ctx, { basic: pr.lock ? 'in step' : 'drifts', advanced: pr.lock ? `${pr.lock.p}:${pr.lock.q}` : 'drifts' }, right + 6, y + rh / 2 + 3, { color: pr.lock ? css('--text') : muted });
    });
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    for (let k = 0; k <= turns; k++) { ctx.beginPath(); ctx.moveTo(X(trig + k * per), 2); ctx.lineTo(X(trig + k * per), floor); ctx.stroke(); }
    F.read(({ x }) => `${x.toFixed(2)} ms`);
  }
}
