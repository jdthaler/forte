// tonewheel-viz.js — generator map, Leslie top view, the vibrato's scanner, output spectrum/scope.

import { NUM_WHEELS, PC_NAMES } from './tonewheels.js';
import { fit, css } from '../../shared/views.js';
import { frame, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';

// The model the views draw from: the WebAssembly's (tonewheel-wasm.js wasmModel), which the page
// hands over (useModel) before it draws.
let wheelSpec, leslieGeometry, scannerTap;
export function useModel(m) { ({ wheelSpec, leslieGeometry, scannerTap } = m); }

export const BAR_COLORS = { brown: '#c48756', white: '#ece6d8', black: '#8c867c' };

// ---------------------------------------------------------------------------
export class GeneratorView {
  constructor(canvas, onHover) {
    this.cv = canvas;
    this.cents = new Float64Array(NUM_WHEELS + 1);
    this.activity = new Float64Array(NUM_WHEELS + 1);
    this.hover = null;
    this.harmonic = false;
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      const w = this.wheelAt(e.clientX - r.left);
      if (w !== this.hover) { this.hover = w; onHover(w); }
    });
    canvas.addEventListener('mouseleave', () => { this.hover = null; onHover(null); });
  }
  wheelAt(x) {
    const { padL, slot } = this.layout ?? { padL: 0, slot: 1 }; // as last drawn
    const i = Math.floor((x - padL) / slot) + 1;
    return i >= 1 && i <= NUM_WHEELS ? i : null;
  }
  draw() {
    const { ctx, w, h } = fit(this.cv);
    ctx.clearRect(0, 0, w, h);
    const accent = css('--accent'), blue = css('--accent-2'), top = Math.round(h * 0.26), yg = h * 0.17;
    const firsts = Array.from({ length: Math.ceil(NUM_WHEELS / 12) }, (_, i) => 1 + 12 * i); // each octave's C
    const most = Math.max(2.2, ...Array.from(this.cents, Math.abs)) * 1.05;
    const F = frame(ctx, w, h - top, { top,
      x: { lo: 0.5, hi: NUM_WHEELS + 0.5, name: 'wheel, by its note', ticks: firsts, format: (i) => `C${wheelSpec(i).octave}`, words: ['low notes', 'high notes'] },
      y: { lo: -most, hi: most, name: 'off equal temperament', short: 'off ET', unit: '¢', words: ['flat', 'sharp'] } });
    const padL = F.box.l, slot = (F.box.r - padL) / NUM_WHEELS, yc = F.Y(0), scale = yc - F.Y(1);
    this.layout = { padL, slot };
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    for (const i of firsts) { const x = padL + (i - 1) * slot; ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x, F.box.b); ctx.stroke(); }
    say(ctx, { basic: 'lit: the wheels you hear', advanced: 'lit: sounding, and how loud' }, padL + 2, 12, { color: css('--muted') });
    for (let i = 1; i <= NUM_WHEELS; i++) {
      const x = padL + (i - 1) * slot;
      const c = this.cents[i];
      ctx.fillStyle = c >= 0 ? accent : blue;
      if (this.harmonic) ctx.globalAlpha = 0.35;
      ctx.fillRect(x + slot * 0.15, Math.min(yc, yc - c * scale), slot * 0.7, Math.max(1, Math.abs(c) * scale));
      ctx.globalAlpha = 1;
      const a = this.activity[i];
      if (a > 0) {
        const rr = Math.min(slot * 1.6, 2 + 5 * Math.sqrt(a));
        const grd = ctx.createRadialGradient(x + slot / 2, yg, 0, x + slot / 2, yg, rr * 2);
        grd.addColorStop(0, 'rgba(255,214,140,0.95)');
        grd.addColorStop(1, 'rgba(255,170,60,0)');
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(x + slot / 2, yg, rr * 2, 0, 2 * Math.PI); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        ctx.beginPath(); ctx.arc(x + slot / 2, yg, Math.max(1, slot * 0.22), 0, 2 * Math.PI); ctx.fill();
      }
      if (i === this.hover) {
        ctx.strokeStyle = css('--text');
        ctx.strokeRect(x, 4, slot, F.box.b - 4);
      }
    }
    F.read(({ x }) => { const i = Math.max(1, Math.min(NUM_WHEELS, Math.round(x))); return `wheel ${i}, ${PC_NAMES[(i - 1) % 12]}${wheelSpec(i).octave}: ${this.cents[i].toFixed(2)} ¢`; });
  }
}

// ---------------------------------------------------------------------------
export class LeslieView {
  constructor(canvas, hands) {
    this.cv = canvas; this.hands = hands;
    this.st = null;
    this.t = 0;
  }
  set(st) { this.st = st; this.t = performance.now(); }
  draw(P) {
    const { ctx, w, h } = fit(this.cv);
    ctx.clearRect(0, 0, w, h);
    this.hands.begin(ctx);
    const muted = css('--muted');
    const st = this.st;
    const dt = st ? (performance.now() - this.t) / 1000 : 0;
    const hornA = st ? st.hornAng + 2 * Math.PI * st.hornHz * dt : 0;
    const drumA = st ? st.drumAng + 2 * Math.PI * st.drumHz * dt : 1.3;
    const { wall, micDist: D } = leslieGeometry(P), sp = (P.micSpread * Math.PI) / 360;
    const mics = [[-Math.sin(sp) * D, Math.cos(sp) * D], [Math.sin(sp) * D, Math.cos(sp) * D]];
    const cab = wall - 0.02; // wall is the reflecting surface; draw the panel just inside it
    const top = cab + 0.06;
    const xMax = Math.max(0.4, cab + 0.1, Math.sin(sp) * D + 0.15), yMax = Math.max(0.45, cab + 0.1, Math.cos(sp) * D + 0.15);
    const s = this.hands.steady('scale', Math.min((w - 20) / (2 * xMax), (h - 30) / (yMax + top + 0.04)));
    if (!(s > 5)) return; // too small to draw
    const cx = w / 2, cy = 14 + top * s;
    const X = (x) => cx + x * s, Y = (y) => cy + y * s;

    // cabinet
    ctx.fillStyle = '#3a2a1c'; ctx.strokeStyle = '#6b5038'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(X(-cab), Y(-cab), 2 * cab * s, 2 * cab * s, 6); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1;

    // drum (bass rotor): dark cylinder with a scoop opening
    ctx.fillStyle = '#211a14';
    ctx.beginPath(); ctx.arc(X(0), Y(0), 0.15 * s, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = '#8a6b4a'; ctx.lineWidth = 4;
    const da = Math.atan2(Math.cos(drumA), Math.sin(drumA));
    ctx.beginPath(); ctx.arc(X(0), Y(0), 0.15 * s, da - 0.6, da + 0.6); ctx.stroke();
    ctx.lineWidth = 1;

    // sound paths from horn mouth to mics
    const rh = P.hornRadius, k = rh / 0.18; // horn drawn to scale
    const hx = rh * Math.sin(hornA), hy = rh * Math.cos(hornA);
    ctx.strokeStyle = 'rgba(240,179,90,0.25)';
    ctx.setLineDash([3, 4]);
    if (P.leslieOn) for (const [mx, my] of mics) { ctx.beginPath(); ctx.moveTo(X(hx), Y(hy)); ctx.lineTo(X(mx), Y(my)); ctx.stroke(); }
    ctx.setLineDash([]);

    // horn: one live bell + a dummy counterweight
    const ux = Math.sin(hornA), uy = Math.cos(hornA), px = -uy, py = ux;
    ctx.strokeStyle = '#cfc6b8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(X(-0.1 * k * ux), Y(-0.1 * k * uy)); ctx.lineTo(X(0.12 * k * ux), Y(0.12 * k * uy)); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = '#e9e1d2';
    ctx.beginPath();
    ctx.moveTo(X(0.1 * k * ux + 0.015 * px), Y(0.1 * k * uy + 0.015 * py));
    ctx.lineTo(X(rh * ux + 0.06 * px), Y(rh * uy + 0.06 * py));
    ctx.lineTo(X(rh * ux - 0.06 * px), Y(rh * uy - 0.06 * py));
    ctx.lineTo(X(0.1 * k * ux - 0.015 * px), Y(0.1 * k * uy - 0.015 * py));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7d756a';
    ctx.beginPath(); ctx.arc(X(-0.12 * k * ux), Y(-0.12 * k * uy), 0.03 * s, 0, 2 * Math.PI); ctx.fill();

    // mics
    mics.forEach(([mx, my], i) => {
      ctx.fillStyle = css('--accent-2');
      ctx.beginPath(); ctx.arc(X(mx), Y(my), 5, 0, 2 * Math.PI); ctx.fill();
      say(ctx, { basic: i ? 'right ear' : 'left ear', advanced: i ? 'R mic' : 'L mic' }, X(mx), Y(my) + 18, { align: 'center', color: muted });
    });
    if (!P.leslieOn) say(ctx, { basic: 'switched off', advanced: 'bypassed' }, 8, h - 8, { color: muted });
    say(ctx, { basic: 'a horn and a drum,\nturning in a box', advanced: `horn (treble), r ${(100 * rh).toFixed(0)} cm\ndrum (bass), r 15 cm` }, 8, 14, { color: muted });
    scaleBar(ctx, w - 90, h - 8, 100 / s, 'cm', { want: 60 });
    // the right microphone (the left one mirrors it), and the cabinet, tapped as Space does it
    const [mx, my] = mics[1];
    this.hands.handle({ x: X(mx), y: Y(my), params: ['micDist', 'micSpread'], set: (x, y) => { const right = Math.max(0, x - cx); return { micDist: Math.hypot(right, y - cy) / s, micSpread: (Math.atan2(right, y - cy) * 360) / Math.PI }; } });
    this.hands.choice({ box: [X(-cab), Y(-cab), X(cab), Y(cab)], params: ['leslie'], set: () => ({ leslie: P.leslie === 'fast' ? 'slow' : 'fast', leslieOn: true }) });
  }
}

// ---------------------------------------------------------------------------
export class OutputView {
  constructor(canvas) {
    this.cv = canvas;
    this.analyser = null;
    this.focus = null; // [{actual, ideal, color, level}]
    this.tools = viewTools(canvas, {
      freq: { label: 'Frequency', options: { log: 'Log', linear: 'Linear' } },
      scope: { label: 'Scope', options: { p3: '3 periods', p1: '1 period' } },
    }, { hold: true });
  }
  setAnalyser(a) {
    this.analyser = a;
    this.fft = new Float32Array(a.frequencyBinCount);
    this.td = new Float32Array(a.fftSize);
  }
  draw(f8) {
    const { ctx, w, h } = fit(this.cv);
    ctx.clearRect(0, 0, w, h);
    const grid = css('--grid'), sw = Math.round(w * 0.66), fLo = 30, fHi = 12000, adv = viewLevel() === 2;
    const F = frame(ctx, sw, h, { x: { lo: fLo, hi: fHi, ...(adv && this.tools.freq === 'linear' ? {} : { scale: 'log' }), name: 'frequency', unit: 'Hz', words: ['low notes', 'high notes'] }, y: { lo: -100, hi: -10, name: 'level', unit: 'dB of full scale', words: ['quiet', 'loud'] } });
    const { X, Y, box: { t: padT, b: floor } } = F;
    if (this.focus) {
      for (const m of this.focus) {
        if (m.level <= 0 || m.actual < fLo || m.actual > fHi) continue;
        ctx.strokeStyle = m.color; ctx.globalAlpha = 0.25 + 0.6 * m.level;
        ctx.beginPath(); ctx.moveTo(X(m.actual), padT); ctx.lineTo(X(m.actual), floor); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    if (this.analyser) {
      const held = adv && this.tools.held;
      if (!held) { this.analyser.getFloatFrequencyData(this.fft); this.analyser.getFloatTimeDomainData(this.td); }
      const fs = this.analyser.context.sampleRate, N = this.fft.length;
      ctx.beginPath();
      let started = false;
      for (let i = 1; i < N; i++) {
        const f = (i * fs) / (2 * N);
        if (f < fLo || f > fHi) continue;
        const d = Math.max(-100, Math.min(-10, this.fft[i]));
        if (started) ctx.lineTo(X(f), Y(d)); else { ctx.moveTo(X(f), Y(d)); started = true; }
      }
      ctx.strokeStyle = css('--accent');
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.lineWidth = 1;

      // scope: ~3 periods of the 8′ pitch, triggered on a rising zero crossing
      const per = f8 ? fs / f8 : 200;
      const span = Math.min(this.td.length / 2, Math.max(64, Math.round((adv && this.tools.scope === 'p1' ? 1 : 3) * per)));
      let trig = 0;
      for (let i = 1; i < this.td.length - span; i++) if (this.td[i - 1] < 0 && this.td[i] >= 0) { trig = i; break; }
      let mx = 1e-4;
      for (let i = 0; i < span; i++) mx = Math.max(mx, Math.abs(this.td[trig + i]));
      const S = frame(ctx, w - sw, h, { left: sw, x: { lo: 0, hi: (1000 * span) / fs, name: 'time', unit: 'ms', words: ['a moment', 'later'] }, y: { lo: -1.1 * mx, hi: 1.1 * mx, name: 'left channel, of full scale', short: 'left channel', words: [null, 'the wave'] } });
      ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(S.box.l, S.Y(0)); ctx.lineTo(S.box.r, S.Y(0)); ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < span; i++) {
        const px = S.X((1000 * i) / fs), py = S.Y(this.td[trig + i]);
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.strokeStyle = css('--accent-2');
      ctx.stroke();
      S.read();
    } else say(ctx, { basic: 'press a key', advanced: 'Press a key to see the output' }, w / 2, h / 2, { align: 'center', color: css('--muted') });
    F.read();
  }
}

// ---------------------------------------------------------------------------

// The vibrato's delay line, from the preamp at its left to its last section, and the scanner on it: the
// nine taps each setting is wired to (unevenly spaced, as the organ's: the model's scannerTap), where the
// scanner is, and below, where it has been in the last half second, blue as it moves away (later and
// later, so flat) and amber as it comes back (sharp).
const PLATES = 8; // the rotor passes this many gaps between plates each way
export class ScannerView {
  constructor(canvas, hands) {
    this.cv = canvas; this.hands = hands;
    this.st = null;
    this.phase = 0; this.t = 0; // of the sweep, out and back, 0 to 1; at time t, ms
    this.path = []; // where it has been: [t, tap, moving away]
  }
  set(st) { this.st = st; }
  // cents: how far the scanner bends the pitch, either way, where its taps are farthest apart, on an ideal line
  swing(P) {
    let step = 0;
    if (P.vib !== 'off') for (let j = 0; j < PLATES; j++) step = Math.max(step, scannerTap(+P.vib[1], j + 1, P.sections) - scannerTap(+P.vib[1], j, P.sections));
    return (1200 / Math.LN2) * 2 * PLATES * step * P.sectionDelay * 1e-6 * P.scanRate * (this.st?.shaft ?? 1);
  }
  draw(P) {
    const { ctx, w, h } = fit(this.cv);
    ctx.clearRect(0, 0, w, h);
    this.hands.begin(ctx);
    const muted = css('--muted'), text = css('--text'), away = css('--accent-2'), back = css('--accent');
    const N = P.sections, on = P.vib !== 'off', set = on ? +P.vib[1] : 0, now = performance.now();
    const at = (phase) => (on ? scannerTap(set, PLATES * (1 - Math.abs(2 * phase - 1)), N) : 0); // the section it hears, by its phase
    const depth = at(0.5), wired = on ? Array.from({ length: PLATES + 1 }, (_, j) => scannerTap(set, j, N)) : [];
    // the sweep turns at its rate, held to where the engine says the scanner is
    const dt = Math.min(0.1, (now - this.t) / 1000), turning = on && this.st ? P.scanRate * this.st.shaft : 0;
    const t0ms = this.t, from = this.phase;
    this.t = now;
    this.phase = (from + turning * dt) % 1;
    // the taps it passed since the last frame, which fall between frames
    if (turning && dt < 0.1) for (let j = Math.floor(from * 2 * PLATES) + 1; j / (2 * PLATES) < from + turning * dt; j++) {
      const q = j / (2 * PLATES), p = q % 1;
      this.path.push([t0ms + ((q - from) / turning) * 1000, at(p), p > 0 && p <= 0.5]);
    }
    if (turning) {
      const half = Math.min(1, this.st.scanPos / PLATES) / 2;
      const off = [half, 1 - half].map((p) => ((p - this.phase + 1.5) % 1) - 0.5).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
      this.phase = (this.phase + 0.2 * off + 1) % 1;
    }
    const tap = at(this.phase);
    if (turning) this.path.push([now, tap, this.phase < 0.5]);
    while (this.path.length && now - this.path[0][0] > 500) this.path.shift();

    const y = Math.max(44, h * 0.27), low = y + Math.min(30, h * 0.13), under = Math.round(low + 4);
    // below: where it has been, the latest at the top, across the line's delay
    const F = frame(ctx, w, h - under, { top: under, x: { lo: 0, hi: (N * P.sectionDelay) / 1000, name: 'delay along the line', unit: 'ms', words: ['at once', 'later'] }, y: { lo: -0.5, hi: 0, name: 'time', unit: 's', words: ['before', 'now'] } });
    const x0 = F.box.l, x1 = F.box.r, step = (x1 - x0) / N, X = (k) => x0 + k * step, coil = Math.min(9, step * 0.32);
    // the ladder: a coil from each tap to the next, a capacitor from each to earth
    ctx.lineWidth = 1.4;
    for (let k = 0; k <= N; k++) {
      ctx.strokeStyle = ctx.fillStyle = on && k <= depth + 0.01 ? 'rgba(236,230,216,0.75)' : 'rgba(236,230,216,0.24)';
      if (k < N) {
        const a = X(k), m = step / 2 - 1.5 * coil;
        ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(a + m, y);
        for (let q = 0; q < 3; q++) ctx.arc(a + m + (q + 0.5) * coil, y, coil / 2, Math.PI, 0);
        ctx.lineTo(X(k + 1), y); ctx.stroke();
      }
      if (k) {
        const r = Math.min(5, step * 0.3), c = (y + low) / 2;
        ctx.beginPath(); ctx.moveTo(X(k), y); ctx.lineTo(X(k), c - 2); ctx.moveTo(X(k), c + 2); ctx.lineTo(X(k), low);
        ctx.moveTo(X(k) - r, c - 2); ctx.lineTo(X(k) + r, c - 2); ctx.moveTo(X(k) - r, c + 2); ctx.lineTo(X(k) + r, c + 2); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(X(k), y, 2, 0, 2 * Math.PI); ctx.fill();
    }
    // the nine taps the scanner is wired to
    ctx.fillStyle = text;
    for (const k of wired) { ctx.beginPath(); ctx.arc(X(k), y, 3.5, 0, 2 * Math.PI); ctx.fill(); }
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(236,230,216,0.3)';
    ctx.beginPath(); ctx.moveTo(X(1), low); ctx.lineTo(x1, low); ctx.stroke();
    say(ctx, { advanced: 'in' }, x0 - 8, y + 4, { align: 'right', color: muted });
    // how far each setting sweeps: tap one to choose it
    for (const n of [1, 2, 3]) {
      const x = X(scannerTap(n, PLATES, N)), its = on && +P.vib[1] === n;
      ctx.fillStyle = its ? back : muted;
      const label = `${P.vib[0] === 'C' ? 'C' : 'V'}${n}`;
      say(ctx, { basic: label, advanced: label }, x, y - 22, { align: 'center', color: its ? back : muted });
      ctx.beginPath(); ctx.moveTo(x - 4, y - 17); ctx.lineTo(x + 4, y - 17); ctx.lineTo(x, y - 11); ctx.fill();
      this.hands.choice({ box: [x - 16, y - 36, x + 16, y - 8], params: ['vib'], set: () => ({ vib: `${P.vib[0] === 'C' ? 'C' : 'V'}${n}` }) });
    }
    const t0 = F.box.t, t1 = F.box.b, Y = (t) => t0 + ((now - t) / 500) * (t1 - t0);
    ctx.lineWidth = 2;
    for (let i = 1; i < this.path.length; i++) {
      const [ta, a] = this.path[i - 1], [tb, b, out] = this.path[i];
      if (tb - ta > 200 || Math.abs(b - a) > depth / 2 + 1) continue; // the page asleep, or the setting changed
      ctx.strokeStyle = out ? away : back;
      ctx.beginPath(); ctx.moveTo(X(a), Y(ta)); ctx.lineTo(X(b), Y(tb)); ctx.stroke();
    }
    ctx.lineWidth = 1;
    if (on) {
      ctx.strokeStyle = this.phase < 0.5 ? away : back;
      ctx.beginPath(); ctx.moveTo(X(tap), y); ctx.lineTo(X(tap), t0); ctx.stroke();
      ctx.fillStyle = this.phase < 0.5 ? away : back;
      ctx.beginPath(); ctx.arc(X(tap), y, 6, 0, 2 * Math.PI); ctx.fill();
    } else say(ctx, { basic: 'switched off', advanced: 'switched off: the signal goes round the line' }, (x0 + x1) / 2, (t0 + t1) / 2, { align: 'center' });
    F.read();
  }
}

export { PC_NAMES };
