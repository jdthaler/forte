// views.js — canvas helpers and the views most instruments want: a live
// log-frequency spectrum with model markers, a scrolling spectrogram, and a
// triggered oscilloscope.

import { FONT, frame, number, viewLevel, viewTools } from './plot.js';

export function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

// Size a canvas to its CSS box at device resolution; returns a 2-D context in CSS pixels.
export function fit(cv) {
  const dpr = window.devicePixelRatio || 1;
  const r = cv.getBoundingClientRect();
  const w = Math.max(10, Math.round(r.width)), h = Math.max(10, Math.round(r.height));
  const W = Math.round(w * dpr), H = Math.round(h * dpr); // integers, or the bitmap is reset every frame
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const ctx = cv.getContext('2d');
  ctx.setTransform(W / w, 0, 0, H / h, 0, 0);
  cv.said = []; // a new picture: no words on it yet (plot.js's say)
  return { ctx, w, h };
}

// Call draw() every animation frame (the browser pauses this in hidden tabs),
// skipping frames while `canvas` is hidden (a folded or unselected view tab).
// With the system's Reduce Motion on, a few times a second instead: the views still follow
// what's played, a step at a time, without scrolling or swinging smoothly; but at once when a
// view's box changes size (the window's, or views turned on beside it), or it would stand there
// stretched, its rings (handles.js) out of place, until the next step. Every page's views draw
// through this (or call `stepped`).
export const STEP_MS = 250;
const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
/** Should a frame at time t (ms) be drawn, the last having been drawn at `last`? */
export const stepped = (t, last) => !reduce.matches || !(t - last < STEP_MS);
export function animate(draw, canvas = null) {
  let last = -Infinity, width = 0, height = 0;
  const loop = (t) => {
    requestAnimationFrame(loop);
    if (canvas && canvas.offsetParent === null) return;
    const w = canvas?.clientWidth ?? 0, h = canvas?.clientHeight ?? 0;
    if (!stepped(t, last) && w === width && h === height) return;
    last = t; width = w; height = h; draw(t);
  };
  requestAnimationFrame(loop);
}

const HZ = { name: 'frequency', unit: 'Hz', words: ['low notes', 'high notes'] };
const hz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(f < 100 ? 1 : 0)} Hz`);
const dB = (d) => `${d.toFixed(0).replace('-', '−')} dB`;
// what a shared view is, in plain words beside its heading (on Basic), unless the page has its own
function plainLine(canvas, text) {
  const head = canvas.closest('.card')?.querySelector('.card-head');
  if (!head || head.querySelector('.plain-line')) return;
  const line = document.createElement('span'); line.className = 'plain-line'; line.textContent = text;
  head.querySelector('h2')?.after(line);
}

// Live spectrum: level against frequency, both logarithmic (or, by its tools on Advanced, linear).
// set(f0, markers): faint harmonic grid on f0, and vertical markers [{ f, color?, alpha? }] for the
// model's modes. A page that works them out only when a view needs them passes before(), which sets them: it
// is asked at each frame this view or the spectrogram that follows it draws, as either can be the only one on.
export class SpectrumView {
  constructor(canvas, { fLo = 25, fHi = 20000, dbTop = -10, dbRange = 100, before = null } = {}) {
    this.cv = canvas; this.fLo = fLo; this.fHi = fHi; this.dbTop = dbTop; this.dbRange = dbRange; this.before = before;
    this.analyser = null; this.f0 = 0; this.markers = []; this.peak = 0;
    this.tools = viewTools(canvas, {
      freq: { label: 'Frequency', options: { log: 'Log', linear: 'Linear' } },
      level: { label: 'Level', options: { db: 'dB', linear: 'Linear' } },
    }, { hold: true });
    plainLine(canvas, 'every tone you hear now; the coloured lines are those to expect');
    canvas.view = this; // (for tools/check-pages.mjs)
    animate(() => this.draw(), canvas);
  }
  setAnalyser(a) { this.analyser = a; this.fft = new Float32Array(a.frequencyBinCount); }
  // behind: a response drawn faintly behind the live spectrum, [{ f, db }] up the scale, its top at 0 dB (drawn a
  // little under the plot's top: its shape is what it shows, not its height)
  set(f0, markers = [], behind = null) { this.f0 = f0; this.markers = markers; this.behind = behind; }
  draw() {
    this.before?.();
    const { ctx, w, h } = fit(this.cv);
    ctx.clearRect(0, 0, w, h);
    const { fLo, fHi, dbTop, dbRange, tools } = this, advanced = viewLevel() === 2;
    const linear = advanced && tools.level === 'linear', a = this.analyser;
    if (a && !(advanced && tools.held)) a.getFloatFrequencyData(this.fft);
    const fs = a?.context.sampleRate ?? 48000, N = this.fft?.length ?? 1, from = Math.max(1, Math.ceil((fLo * 2 * N) / fs)), to = Math.min(N - 1, Math.floor((fHi * 2 * N) / fs));
    if (linear && a) { // the loudest line in view at the top: up at once, down over a second or so
      let most = -Infinity;
      for (let i = from; i <= to; i++) if (this.fft[i] > most) most = this.fft[i];
      this.peak = Math.max(1e-4, 10 ** (most / 20), this.peak * 0.985);
    }
    const F = frame(ctx, w, h, {
      x: { ...HZ, lo: fLo, hi: fHi, ...(advanced && tools.freq === 'linear' ? {} : { scale: 'log' }) },
      y: linear ? { lo: 0, hi: 1.05 * (this.peak || 1), name: 'amplitude, of full scale' } : { lo: dbTop - dbRange, hi: dbTop, name: 'level', unit: 'dB of full scale', words: ['quiet', 'loud'] },
    });
    const { X, box } = F, level = linear ? (d) => F.Y(10 ** (d / 20)) : (d) => F.Y(Math.max(dbTop - dbRange, Math.min(dbTop, d)));
    if (this.f0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      for (let n = 2; n * this.f0 < fHi && n < 48; n++) { ctx.beginPath(); ctx.moveTo(X(n * this.f0), box.t); ctx.lineTo(X(n * this.f0), box.b); ctx.stroke(); }
    }
    if (this.behind?.length && !linear) {
      const pts = this.behind.filter((q) => q.f >= fLo && q.f <= fHi), y = (d) => level(dbTop - 8 + d);
      ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(X(q.f), y(q.db)) : ctx.moveTo(X(q.f), y(q.db))));
      ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 1.5; ctx.globalAlpha = 0.7; ctx.stroke();
      if (pts.length) { ctx.lineTo(X(pts[pts.length - 1].f), box.b); ctx.lineTo(X(pts[0].f), box.b); ctx.fillStyle = css('--accent-2'); ctx.globalAlpha = 0.12; ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    ctx.lineWidth = 2;
    for (const m of this.markers) {
      if (!(m.f >= fLo && m.f <= fHi)) continue;
      ctx.strokeStyle = m.color || css('--accent'); ctx.globalAlpha = m.alpha ?? 0.75;
      ctx.beginPath(); ctx.moveTo(X(m.f), box.b); ctx.lineTo(X(m.f), box.t + 8); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.lineWidth = 1;
    if (a) {
      ctx.beginPath();
      for (let i = from; i <= to; i++) { const x = X((i * fs) / (2 * N)), y = level(this.fft[i]); if (i > from) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.7; ctx.stroke(); ctx.globalAlpha = 1;
    }
    F.read(({ x: f }) => { // the live level there, the pointer's own height being no reading of it
      const d = a ? this.fft[Math.max(1, Math.min(N - 1, Math.round((f * 2 * N) / fs)))] : -Infinity, near = this.f0 ? f / this.f0 : 0;
      return [hz(f), a ? (d < dbTop - dbRange - 30 ? 'silent' : linear ? number(10 ** (d / 20))  : dB(d)) : null, near >= 0.95 && near < 48 ? `${near.toFixed(2)} × the note` : null].filter(Boolean).join(' · ');
    });
  }
}

// Live spectrogram: time across (now at the right), log frequency up, level as
// colour, from the instrument's accent. It scrolls at `secs` seconds across,
// whatever the frame rate. Follow a SpectrumView with { spectrum }: its
// analyser, range and markers. Otherwise setAnalyser(a) and set(f0, markers);
// markers [{ f, color? }] are ticks just inside the picture's left and right edges (where
// the newest sound comes in), beside the frequency labels. For a narrow band,
// log: false and ticks(fLo, fHi) → [{ f, text }] label a linear axis, in `unit` (write(f) gives a
// frequency in it, for the reading at the pointer); auto: true
// puts the loudest recent level at the top (for a sound with no fixed level). On Advanced it has a key
// to its colours, and tools for its time, range and scale.
export class SpectrogramView {
  /**
   * @param {any} canvas
   * @param {{ spectrum?: SpectrumView | null, fLo?: number, fHi?: number, dbTop?: number, dbRange?: number, secs?: number,
   *   log?: boolean, ticks?: ((lo: number, hi: number) => { f: number, text: string }[]) | null, auto?: boolean, unit?: string,
   *   write?: (f: number) => string }} [how]
   */
  constructor(canvas, { spectrum = null, fLo, fHi, dbTop, dbRange = 80, secs = 6, log = true, ticks = null, auto = false, unit = 'Hz', write = hz } = {}) {
    this.cv = canvas; this.spectrum = spectrum; this.secs = secs; this.log = log; this.ticks = ticks; this.auto = auto;
    this.unit = unit; this.write = write;
    this.ref = -80; this.analyser = null; this.f0 = 0; this.markers = []; this.img = null; this.t = 0; this.acc = 0;
    this.fLo = fLo ?? spectrum?.fLo ?? 40;
    this.fHi = fHi ?? spectrum?.fHi ?? 16000;
    this.dbTop = dbTop ?? (spectrum ? spectrum.dbTop - 10 : -20);
    this.dbRange = dbRange;
    this.tools = viewTools(canvas, {
      span: { label: 'Time', options: Object.fromEntries([Math.round(secs / 2), secs, secs * 3].map((t) => [t, `${t} s`])), value: String(secs) },
      ...(log ? { freq: { label: 'Frequency', options: { log: 'Log', linear: 'Linear' } } } : {}),
      range: { label: 'Range', options: Object.fromEntries([Math.round(dbRange / 2), dbRange].map((d) => [d, `${d} dB`])), value: String(dbRange) },
    }, { hold: true });
    plainLine(canvas, 'the last few seconds: brighter is louder');
    animate((t) => this.draw(t), canvas);
  }
  setAnalyser(a) { this.analyser = a; }
  set(f0, markers = []) { this.f0 = f0; this.markers = markers; }
  freq(u) { return this.isLog ? this.fLo * (this.fHi / this.fLo) ** u : this.fLo + (this.fHi - this.fLo) * u; } // u = 0 at the bottom, 1 at the top
  // 256 colours: the card's background, through the accent, to near white
  palette() {
    const accent = css('--accent'), bg = css('--card') || '#1a1a1e';
    if (this.lut && this.lutKey === accent + bg) return this.lut;
    const probe = document.createElement('canvas').getContext('2d');
    const rgb = (c) => {
      probe.fillStyle = '#000'; probe.fillStyle = c;
      const h = String(probe.fillStyle);
      if (h[0] === '#') return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      return (h.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
    };
    const a = rgb(bg), c = rgb(accent), b = c.map((v, i) => 0.35 * v + 0.65 * a[i]), d = c.map((v) => v + (255 - v) * 0.85);
    const lut = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i++) {
      const t = i / 255, [p, q, u] = t < 0.35 ? [a, b, t / 0.35] : t < 0.75 ? [b, c, (t - 0.35) / 0.4] : [c, d, (t - 0.75) / 0.25];
      for (let k = 0; k < 3; k++) lut[i * 3 + k] = p[k] + (q[k] - p[k]) * u;
    }
    this.lutKey = accent + bg; this.lut = lut;
    return lut;
  }
  draw(now) {
    this.spectrum?.before?.();
    const { ctx, w, h } = fit(this.cv);
    const a = this.spectrum?.analyser ?? this.analyser;
    const markers = this.spectrum ? this.spectrum.markers : this.markers, f0 = this.spectrum ? this.spectrum.f0 : this.f0;
    const { fLo, fHi, tools } = this, lv = viewLevel(), advanced = lv === 2;
    const secs = advanced ? Number(tools.span) : this.secs, range = advanced ? Number(tools.range) : this.dbRange;
    this.isLog = this.log && !(advanced && tools.freq === 'linear');
    const lut = this.palette(), key = advanced && w >= 300 ? 44 : 0; // room at the right for the key to the colours
    ctx.clearRect(0, 0, w, h);
    const ticks = this.ticks?.(fLo, fHi);
    const F = frame(ctx, w - key, h, {
      x: { lo: -secs, hi: 0, name: 'time', unit: 's', words: ['earlier', 'now'] },
      y: { ...HZ, unit: this.unit, lo: fLo, hi: fHi, ...(this.isLog ? { scale: 'log' } : {}), ...(ticks ? { ticks: ticks.map((q) => q.f), format: (v) => ticks.find((q) => q.f === v)?.text ?? number(v) } : {}) },
      lines: false,
    });
    const { box, Y } = F, x1 = box.r; // the right edge of the picture: now
    const dpr = this.cv.width / w, W = Math.max(2, Math.round((box.r - box.l) * dpr)), H = Math.max(2, Math.round((box.b - box.t) * dpr));
    const gap = this.t ? now - this.t : 0;
    const band = `${fLo} ${fHi} ${this.isLog} ${secs}`;
    if (!this.img || this.img.width !== W || this.img.height !== H || this.band !== band || gap > secs * 1000) { // new, resized, another band, or back after a long gap
      this.band = band;
      this.img = document.createElement('canvas'); this.img.width = W; this.img.height = H;
      const g = this.img.getContext('2d'); g.fillStyle = `rgb(${lut[0]},${lut[1]},${lut[2]})`; g.fillRect(0, 0, W, H);
      this.col = null; this.acc = 0;
    }
    // how far to scroll: W pixels every `secs` seconds, or not at all while held
    this.t = now; this.acc = advanced && tools.held ? 0 : this.acc + (Math.min(gap, secs * 1000) * W) / (secs * 1000);
    const n = Math.min(W, Math.floor(this.acc));
    if (n > 0) {
      this.acc -= n;
      const g = this.img.getContext('2d');
      g.globalCompositeOperation = 'copy'; g.drawImage(this.img, -n, 0); g.globalCompositeOperation = 'source-over';
      const col = g.createImageData(n, H), px = col.data;
      if (a) {
        if (!this.fft || this.fft.length !== a.frequencyBinCount) { this.fft = new Float32Array(a.frequencyBinCount); this.rows = null; }
        a.getFloatFrequencyData(this.fft);
        const N = this.fft.length, fs = a.context.sampleRate;
        if (!this.rows || this.rows.length !== H + 1 || this.rowsKey !== `${fs} ${band}`) { // each row's bins, edge to edge
          this.rows = new Int32Array(H + 1); this.rowsKey = `${fs} ${band}`;
          for (let y = 0; y <= H; y++) this.rows[y] = Math.min(N - 1, Math.max(1, Math.round((this.freq(1 - y / H) * 2 * N) / fs)));
        }
        if (this.auto) { // the loudest bin in view: up at once, down over a few seconds, never below -80 dB
          let mx = -Infinity;
          for (let b = this.rows[H]; b <= this.rows[0]; b++) if (this.fft[b] > mx) mx = this.fft[b];
          this.ref = Math.max(-80, mx > this.ref ? mx : this.ref + 0.003 * n * (mx - this.ref));
        }
        const top = this.auto ? this.ref + 3 : this.dbTop;
        for (let y = 0; y < H; y++) {
          let d = -Infinity; // the loudest bin in the row, so a narrow line high up is not lost
          for (let b = this.rows[y + 1]; b <= this.rows[y]; b++) if (this.fft[b] > d) d = this.fft[b];
          const k = Math.round(255 * Math.max(0, Math.min(1, 1 - (top - d) / range))) * 3;
          for (let x = 0; x < n; x++) { const q = (y * n + x) * 4; px[q] = lut[k]; px[q + 1] = lut[k + 1]; px[q + 2] = lut[k + 2]; px[q + 3] = 255; }
        }
      } else for (let q = 0; q < px.length; q += 4) { px[q] = lut[0]; px[q + 1] = lut[1]; px[q + 2] = lut[2]; px[q + 3] = 255; }
      g.putImageData(col, W - n, 0);
    }
    ctx.drawImage(this.img, box.l, box.t, box.r - box.l, box.b - box.t);
    if (key) { // the colours' levels, loudest at the top
      const x = x1 + 12, H1 = box.b - box.t, top = this.auto ? 0 : this.dbTop;
      for (let i = 0; i < 40; i++) { const k = Math.round((255 * (39 - i)) / 39) * 3; ctx.fillStyle = `rgb(${lut[k]},${lut[k + 1]},${lut[k + 2]})`; ctx.fillRect(x, box.t + (H1 * i) / 40, 8, H1 / 40 + 0.5); }
      ctx.font = FONT; ctx.fillStyle = css('--muted'); ctx.textAlign = 'left';
      for (const u of H1 > 60 ? [0, 0.5, 1] : [0, 1]) ctx.fillText(number(top - range * u), x + 12, box.t + H1 * u + (u === 0 ? 8 : u === 1 ? 0 : 4));
      ctx.fillText('dB', x + 12, box.b + 14);
    }
    // the model's lines, as ticks just inside both edges of the picture
    const tick = (f, t) => { ctx.fillRect(box.l, Y(f) - t / 2, 6, t); ctx.fillRect(x1 - 7, Y(f) - t / 2, 7, t); };
    if (f0 > fLo && f0 < fHi) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; tick(f0, 1); }
    for (const m of markers) {
      if (!(m.f > fLo && m.f < fHi)) continue;
      ctx.globalAlpha = m.alpha ?? 0.75; ctx.fillStyle = m.color || css('--accent');
      tick(m.f, 2);
    }
    ctx.globalAlpha = 1;
    F.read(({ x, y }) => `${this.write(y)} · ${(-x).toFixed(2)} s ago`);
  }
}

// Oscilloscope, triggered on a rising zero crossing; `periods` cycles of f0 if set.
export class ScopeView {
  constructor(canvas, { ms = 20 } = {}) {
    this.cv = canvas; this.ms = ms; this.analyser = null; this.f0 = 0; this.periods = 3;
    this.tools = viewTools(canvas, { time: { label: 'Time', options: { ms: 'ms', periods: 'Periods' } } }, { hold: true });
    animate(() => this.draw(), canvas);
  }
  setAnalyser(a) { this.analyser = a; this.buf = new Float32Array(a.fftSize); }
  setPitch(f0, periods = 3) { this.f0 = f0; this.periods = periods; }
  draw() {
    const { ctx, w, h } = fit(this.cv), a = this.analyser, fs = a?.context.sampleRate ?? 48000, x = this.buf, advanced = viewLevel() === 2;
    ctx.clearRect(0, 0, w, h);
    if (a && !(advanced && this.tools.held)) a.getFloatTimeDomainData(x);
    const span = Math.max(2, Math.min((x?.length ?? 2048) / 2, Math.round(fs * (this.f0 ? this.periods / this.f0 : this.ms / 1000))));
    let t0 = 0, pk = 1e-4;
    if (a) {
      for (let i = 1; i < x.length - span; i++) if (x[i - 1] <= 0 && x[i] > 0) { t0 = i; break; }
      for (let i = t0; i < t0 + span; i++) pk = Math.max(pk, Math.abs(x[i]));
    }
    const most = 1.19 * Math.max(pk, 0.05), turns = advanced && this.tools.time === 'periods' && this.f0;
    const F = frame(ctx, w, h, {
      x: turns ? { lo: 0, hi: (span / fs) * this.f0, name: 'time, in periods of the note' } : { lo: 0, hi: (1000 * span) / fs, name: 'time', unit: 'ms', words: [null, 'time'] },
      y: { lo: -most, hi: most, name: 'signal, of full scale', words: [null, 'louder'] },
    });
    const { box, X, Y } = F, last = turns ? (span / fs) * this.f0 : (1000 * span) / fs;
    ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.moveTo(box.l, Y(0)); ctx.lineTo(box.r, Y(0)); ctx.stroke();
    if (!a) return;
    ctx.beginPath();
    for (let i = 0; i < span; i++) { const u = X((last * i) / (span - 1)), v = Y(x[t0 + i]); if (i) ctx.lineTo(u, v); else ctx.moveTo(u, v); }
    ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.5; ctx.stroke(); ctx.lineWidth = 1;
    F.read();
  }
}
