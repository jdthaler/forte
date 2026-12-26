// organ-viz.js — generator map, Leslie top view, the vibrato's scanner, output spectrum/scope.

import { NUM_WHEELS, PC_NAMES } from './tonewheels.js';

// The model the views draw from: the WebAssembly's (organ-wasm.js wasmModel), which the page
// hands over (useModel) before it draws.
let wheelSpec, leslieGeometry, scannerTap;
export function useModel(m) { ({ wheelSpec, leslieGeometry, scannerTap } = m); }

function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

function fit(cv) {
  const dpr = window.devicePixelRatio || 1;
  const r = cv.getBoundingClientRect();
  const w = Math.max(10, Math.round(r.width)), h = Math.max(10, Math.round(r.height));
  const W = Math.round(w * dpr), H = Math.round(h * dpr); // integers, or the bitmap is reset every frame
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const ctx = cv.getContext('2d');
  ctx.setTransform(W / w, 0, 0, H / h, 0, 0);
  return { ctx, w, h };
}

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
      const w = this.wheelAt(e.clientX - r.left, r.width);
      if (w !== this.hover) { this.hover = w; onHover(w); }
    });
    canvas.addEventListener('mouseleave', () => { this.hover = null; onHover(null); });
  }
  layout(w) { const padL = 34, padR = 8; return { padL, slot: (w - padL - padR) / NUM_WHEELS }; }
  wheelAt(x, w) {
    const { padL, slot } = this.layout(w);
    const i = Math.floor((x - padL) / slot) + 1;
    return i >= 1 && i <= NUM_WHEELS ? i : null;
  }
  draw() {
    const { ctx, w, h } = fit(this.cv);
    ctx.clearRect(0, 0, w, h);
    const { padL, slot } = this.layout(w);
    const muted = css('--muted'), accent = css('--accent'), blue = css('--accent-2'), grid = css('--grid');
    const yc = h * 0.6, scale = (h * 0.3) / 2.2, yg = h * 0.17;
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = muted; ctx.strokeStyle = grid; ctx.textAlign = 'right';
    for (const c of [-2, -1, 0, 1, 2]) {
      ctx.beginPath(); ctx.moveTo(padL, yc - c * scale); ctx.lineTo(w - 8, yc - c * scale); ctx.stroke();
      if (c % 2 === 0) ctx.fillText(`${c > 0 ? '+' : ''}${c}¢`, padL - 4, yc - c * scale + 3);
    }
    ctx.textAlign = 'center';
    for (let w0 = 1; w0 <= NUM_WHEELS; w0 += 12) {
      const x = padL + (w0 - 1) * slot;
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x, h - 14); ctx.stroke();
      ctx.fillText(`C${wheelSpec(w0).octave}`, x + 6 * slot, h - 3);
    }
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
        ctx.strokeRect(x, 4, slot, h - 20);
      }
    }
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
    const muted = css('--muted'), text = css('--text');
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
    ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center';
    mics.forEach(([mx, my], i) => {
      ctx.fillStyle = css('--accent-2');
      ctx.beginPath(); ctx.arc(X(mx), Y(my), 5, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = muted;
      ctx.fillText(i ? 'R mic' : 'L mic', X(mx), Y(my) + 17);
    });
    ctx.textAlign = 'left';
    ctx.fillStyle = text;
    if (!P.leslieOn) { ctx.fillStyle = muted; ctx.fillText('bypassed', 8, h - 8); }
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
  }
  setAnalyser(a) {
    this.analyser = a;
    this.fft = new Float32Array(a.frequencyBinCount);
    this.td = new Float32Array(a.fftSize);
  }
  draw(f8) {
    const { ctx, w, h } = fit(this.cv);
    ctx.clearRect(0, 0, w, h);
    const muted = css('--muted'), grid = css('--grid');
    const padL = 34, padB = 18, padT = 6, sw = w * 0.66;
    const fLo = 30, fHi = 12000;
    const X = (f) => padL + ((sw - padL) * Math.log(f / fLo)) / Math.log(fHi / fLo);
    const Y = (d) => padT + ((h - padT - padB) * (-10 - d)) / 90;
    ctx.font = '10px system-ui, sans-serif';
    ctx.strokeStyle = grid; ctx.fillStyle = muted; ctx.textAlign = 'center';
    for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) {
      ctx.beginPath(); ctx.moveTo(X(f), padT); ctx.lineTo(X(f), h - padB); ctx.stroke();
      ctx.fillText(f >= 1000 ? `${f / 1000}k` : `${f}`, X(f), h - 5);
    }
    ctx.textAlign = 'right';
    for (let d = -10; d >= -100; d -= 30) {
      ctx.beginPath(); ctx.moveTo(padL, Y(d)); ctx.lineTo(sw, Y(d)); ctx.stroke();
      ctx.fillText(`${d}`, padL - 4, Y(d) + 3);
    }
    if (this.focus) {
      for (const m of this.focus) {
        if (m.level <= 0 || m.actual < fLo || m.actual > fHi) continue;
        ctx.strokeStyle = m.color; ctx.globalAlpha = 0.25 + 0.6 * m.level;
        ctx.beginPath(); ctx.moveTo(X(m.actual), padT); ctx.lineTo(X(m.actual), h - padB); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    if (this.analyser) {
      this.analyser.getFloatFrequencyData(this.fft);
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
      this.analyser.getFloatTimeDomainData(this.td);
      const x0 = sw + 14, x1 = w - 4, y0 = padT + 4, y1 = h - padB;
      ctx.strokeStyle = grid;
      ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      const per = f8 ? fs / f8 : 200;
      const span = Math.min(this.td.length / 2, Math.max(64, Math.round(3 * per)));
      let trig = 0;
      for (let i = 1; i < this.td.length - span; i++) if (this.td[i - 1] < 0 && this.td[i] >= 0) { trig = i; break; }
      let mx = 1e-4;
      for (let i = 0; i < span; i++) mx = Math.max(mx, Math.abs(this.td[trig + i]));
      ctx.beginPath();
      for (let i = 0; i < span; i++) {
        const px = x0 + ((x1 - x0) * i) / (span - 1), py = (y0 + y1) / 2 - (((y1 - y0) / 2) * 0.9 * this.td[trig + i]) / mx;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.strokeStyle = css('--accent-2');
      ctx.stroke();
      ctx.fillStyle = muted; ctx.textAlign = 'left';
      ctx.fillText('scope (left channel)', x0 + 4, y0 + 12);
    } else {
      ctx.fillStyle = muted; ctx.textAlign = 'center';
      ctx.fillText('Press a key to see the output', w / 2, h / 2);
    }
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
    const muted = css('--muted'), text = css('--text'), away = css('--accent-2'), back = css('--accent'), grid = css('--grid');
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

    const x0 = 40, x1 = w - 24, y = Math.max(44, h * 0.3), step = (x1 - x0) / N, X = (k) => x0 + k * step;
    const coil = Math.min(9, step * 0.32), low = y + Math.min(30, h * 0.13);
    ctx.font = '11px system-ui, sans-serif';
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
    ctx.fillStyle = muted; ctx.textAlign = 'right'; ctx.fillText('in', x0 - 8, y + 4);
    // how far each setting sweeps: tap one to choose it
    ctx.textAlign = 'center';
    for (const n of [1, 2, 3]) {
      const x = X(scannerTap(n, PLATES, N)), its = on && +P.vib[1] === n;
      ctx.fillStyle = its ? back : muted;
      ctx.fillText(`${P.vib[0] === 'C' ? 'C' : 'V'}${n}`, x, y - 22);
      ctx.beginPath(); ctx.moveTo(x - 4, y - 17); ctx.lineTo(x + 4, y - 17); ctx.lineTo(x, y - 11); ctx.fill();
      this.hands.choice({ box: [x - 16, y - 36, x + 16, y - 8], params: ['vib'], set: () => ({ vib: `${P.vib[0] === 'C' ? 'C' : 'V'}${n}` }) });
    }
    // where it has been, the latest at the top
    const t0 = low + 14, t1 = h - 22;
    ctx.strokeStyle = grid; ctx.fillStyle = muted; ctx.textAlign = 'center';
    const every = [5, 10, 20].find((q) => q * step >= 44) ?? N;
    for (let k = 0; k <= N; k += every) {
      ctx.beginPath(); ctx.moveTo(X(k), t0); ctx.lineTo(X(k), t1); ctx.stroke();
      ctx.fillText(`${((k * P.sectionDelay) / 1000).toFixed(2)}${k ? '' : ' ms'}`, X(k), h - 7);
    }
    const Y = (t) => t0 + ((now - t) / 500) * (t1 - t0);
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
    } else { ctx.fillStyle = text; ctx.fillText('switched off: the signal goes round the line', (x0 + x1) / 2, (t0 + t1) / 2); }
  }
}

export { PC_NAMES };
