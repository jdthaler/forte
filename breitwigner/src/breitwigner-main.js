// breitwigner-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName, keyFreq } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame as axes, number, say, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './breitwigner-instrument.js';
import { wasmModel } from './breitwigner-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly, and
// the states the engine says are ringing (its frames, thirty times a second).
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers

const now = () => performance.now() / 1000;
const fmtHz = (f) => (f >= 100 ? `${f.toFixed(0)} Hz` : f >= 10 ? `${f.toFixed(1)} Hz` : f >= 0.1 ? `${f.toFixed(2)} Hz` : `${(f * 1000).toPrecision(3)} mHz`);
const fmtT = (t) => (t >= 120 ? `${(t / 60).toFixed(1)} min` : t >= 1 ? `${t.toFixed(1)} s` : t >= 1e-3 ? `${(t * 1000).toPrecision(3)} ms` : `${(t * 1e6).toFixed(0)} μs`);

let focus = 69;                       // the last key struck
let frame = { at: 0, states: [] };    // every ringing state, from the engine
const SPAN = 6;                       // s of the decay law on screen
const HEAVY = 128;                    // a key's heavier state is under its key + this
const traces = new Map();             // key → [{ t, db, gap }]: its |ψ|² over the last SPAN seconds
const births = new Map();             // key → { t, db, fwhm }: its last strike, as the frames saw it
const TURNS = 1.5;                    // the Amplitude view's slow motion: turns a second
let spin = null;                      // the last key's state, replayed slowly: { key, r, th, fed, trail, last }

const live = () => (now() - frame.at < 0.5 ? frame.states : []); // (frames stop when the audio does)
const db = (amp) => 20 * Math.log10(Math.max(amp, 1e-9));        // |ψ|² in dB

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; reborn(); update(); },
  onParam: () => update(),
  onPanic: () => { frame = { at: now(), states: [] }; },
  onMessage: (m) => { if (m.type === 'frame') onFrame(m.states); },
});

// A frame from the engine: each state's |ψ| joins its key's trace. A level that rose, or a key
// back after a silence, is a new strike.
function onFrame(states) {
  const t = now();
  frame = { at: t, states };
  for (const s of states) {
    const id = s.heavy ? s.key + HEAVY : s.key;
    let tr = traces.get(id);
    if (!tr) traces.set(id, tr = []);
    const d = db(s.amp), last = tr[tr.length - 1];
    const gap = !last || t - last.t > 0.2, struck = gap || d > last.db + 0.2;
    if (struck) births.set(id, { t, db: d, fwhm: s.fwhm });
    tr.push({ t, db: d, gap });
  }
  for (const [key, tr] of traces) {
    while (tr.length && tr[0].t < t - SPAN - 1) tr.shift();
    if (!tr.length) { traces.delete(key); births.delete(key); }
  }
  marks();
}

// the spectrum's markers: the ringing keys' masses, or the last key's while nothing rings
function marks() {
  const ringing = live();
  spectrum.set(0, ringing.length ? ringing.map((s) => ({ f: s.f, alpha: 0.25 + 0.6 * Math.min(1, s.amp) })) : [1, ...(shell.P.heavier ? [model.HEAVY_MASS] : [])].map((up) => ({ f: up * model.key(focus, shell.P).mass, alpha: 0.35 })));
}

// the last key's state starts its slow-motion life again: made at once, or fed by its source for
// the Formation time's turns (fed, in radians), as though its key were held that long
function reborn() {
  const fed = 2 * Math.PI * model.key(focus, shell.P).mass * shell.P.formation;
  spin = { key: focus, r: fed > 0 ? 0 : 1, th: 0, fed, trail: [], last: now() };
}
// |ψ| after turning through θ (radians), at rate = Γ/2M a radian, fed for the first `fed` of them
// (breitwigner-model.h: formed()), 1 when its source stops
const radius = (th, rate, fed) => (th < fed ? Math.expm1(-rate * th) / Math.expm1(-rate * fed) : Math.exp(-rate * (th - fed)));

function update() {
  const k = model.key(focus, shell.P);
  $('#lines-read').textContent = `${noteName(focus)} · Γ = ${fmtHz(k.fwhm)} · τ = ${fmtT(k.tau)}`;
  $('#turn-read').textContent = `${noteName(focus)} · × ${Math.exp(-Math.PI * k.share).toFixed(4)} a turn`;
  marks();
}

// ---- Lines: every ringing key's Breit–Wigner line, at its mass ----------------------------------
// On the keyboard's scale all but the widest lines are needles, so the last key's line is drawn
// again at the right under a glass, ±4 Γ across.
const F_LO = 24, F_HI = 9000;
let lineTop = 1; // the most |ψ|² the Lines show
const lineHands = handles(shell, $('#lines')), lineTools = viewTools($('#lines'), { level: { label: 'Height', options: { linear: 'Linear', log: 'Log' } }, reach: { label: 'Glass', options: { r4: '±4 Γ', r20: '±20 Γ' } } });
animate(() => {
  const { ctx, w, h } = fit($('#lines'));
  ctx.clearRect(0, 0, w, h);
  lineHands.begin(ctx);
  // the scale: |ψ|² to 1, one strike's worth, or as high as the fullest state goes: strikes in step and a press fill
  // one past it. The top follows at once and comes back slowly
  const fullest = Math.max(1, ...live().map((s) => s.amp * s.amp));
  lineTop = Math.max(fullest, 1 + (lineTop - 1) * 0.985);
  const TOP = lineTop > 1.001 ? 1.06 * lineTop : 1, adv = viewLevel() === 2, log = adv && lineTools.level === 'log', reach = adv && lineTools.reach === 'r20' ? 20 : 4;
  const beside = Math.round(w - Math.min(280, Math.max(116, 0.38 * w))); // the glass, from here
  const F = axes(ctx, beside, h, { x: { lo: F_LO, hi: F_HI, scale: 'log', name: 'mass, as a frequency', short: 'mass', unit: 'Hz', words: ['light, low', 'heavy'] }, y: { lo: log ? 1e-4 * TOP : 0, hi: TOP, ...(log ? { scale: 'log' } : {}), name: 'line height |ψ|²', short: '|ψ|²', words: ['gone', 'full'] } });
  const glassF = axes(ctx, w - beside, h, { left: beside, x: { lo: -reach, hi: reach, name: '(f − M) / Γ', words: null }, y: null });
  const gx0 = glassF.box.l, gw = glassF.box.r - gx0, { l: padL, r: right, t: padT, b: y0 } = F.box, H = y0 - padT, { X, unX } = F, up = (v) => F.Y(log ? Math.max(1e-4 * TOP, v) : v);
  const style = (color, ghost) => {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.5;
    if (ghost) { ctx.setLineDash([4, 4]); ctx.globalAlpha = 0.55; ctx.stroke(); ctx.setLineDash([]); }
    else { ctx.globalAlpha = 0.22; ctx.fill(); ctx.globalAlpha = 0.95; ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.lineWidth = 1;
  };
  // one line on the keyboard's scale: its height |ψ|² (how much of the state is left), its width Γ
  const draw = (f0, G, height, color, ghost) => {
    if (!(f0 > F_LO && f0 < F_HI) || !(height > 0)) return;
    const wide = (log ? 60 : 8) * G, xa = Math.max(padL, Math.floor(X(Math.max(F_LO, f0 - wide)))), xb = Math.min(right, Math.ceil(X(Math.min(F_HI, f0 + wide)))), xp = X(f0);
    ctx.beginPath();
    ctx.moveTo(xa, y0);
    for (let x = xa; x <= xb; x++) {
      if (x > xp && x - 1 < xp) ctx.lineTo(xp, up(height)); // the peak itself, between two pixels
      ctx.lineTo(x, up(height * model.line(unX(x), f0, G)));
    }
    if (xb <= xp) ctx.lineTo(xp, up(height));
    ctx.lineTo(Math.max(xb, xp), y0);
    style(color, ghost);
  };
  // the same line under the glass: u = (f − M)/Γ from −4 to 4, or 20 (Γ as it was, while the line is being dragged wider)
  const U = glassF.X;
  const glass = (height, ghost) => {
    if (!(height > 0)) return;
    ctx.beginPath(); ctx.moveTo(gx0, y0);
    for (let x = gx0; x <= gx0 + gw; x++) { const u = glassF.unX(x) * (seen / G); ctx.lineTo(x, up(height / (1 + 4 * u * u))); }
    ctx.lineTo(gx0 + gw, y0);
    style(css('--accent'), ghost);
  };
  // the last key's line whole, dashed, as the engine has it now (or the controls, once it has gone);
  // within it, what is left of its state, and every other ringing key's
  const ringing = live(), mine = ringing.find((s) => s.key === focus && !s.heavy), k = model.key(focus, shell.P);
  const f0 = mine ? mine.f : k.mass, G = mine ? mine.fwhm : k.fwhm, left = mine ? mine.amp * mine.amp : 0, seen = lineHands.steady('width', G);
  for (const s of ringing) if (s.key !== focus) draw(s.f, s.fwhm, s.amp * s.amp, css('--accent-2'));
  draw(f0, G, 1, css('--accent'), true);
  const upper = ringing.find((s) => s.key === focus && s.heavy); // its heavier state's line, the same way
  if (upper || shell.P.heavier) {
    const f = f0 * model.HEAVY_MASS, wide = upper ? upper.fwhm : model.totalWidth(k.mass * model.HEAVY_MASS, k.share * model.HEAVY_SHARE, 0);
    draw(upper ? upper.f : f, wide, model.HEAVY_AMP ** 2, css('--accent'), true);
    if (upper) draw(upper.f, wide, upper.amp ** 2, css('--accent'));
  }
  if (mine) draw(f0, G, left, css('--accent'));
  // the glass: its frame, a thread to the line it shows, the line, and its width at half its height
  ctx.strokeStyle = css('--grid');
  ctx.strokeRect(gx0 + 0.5, padT + 0.5, gw - 1, H);
  if (f0 > F_LO && f0 < F_HI) {
    ctx.strokeStyle = css('--muted'); ctx.globalAlpha = 0.5; ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.moveTo(X(f0), padT); ctx.lineTo(gx0, padT + 10); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  if (TOP > 1) { // where 1 is, once something is fuller
    ctx.strokeStyle = css('--muted'); ctx.globalAlpha = 0.5; ctx.setLineDash([1, 4]); ctx.beginPath(); ctx.moveTo(padL, up(1)); ctx.lineTo(right, up(1)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    say(ctx, { basic: 'one strike’s worth', advanced: fullest > 1.005 ? `fullest ${fullest.toFixed(fullest < 9.95 ? 1 : 0)}` : '' }, padL + 4, up(1) - 4, { color: css('--muted') });
  }
  glass(1, true);
  glass(left, false);
  const y = up(0.5);
  ctx.strokeStyle = css('--text'); ctx.fillStyle = css('--text'); ctx.globalAlpha = 0.8;
  const side = (0.5 * G) / seen;
  ctx.beginPath(); ctx.moveTo(U(-side), y); ctx.lineTo(U(side), y); ctx.moveTo(U(-side), y - 3); ctx.lineTo(U(-side), y + 3); ctx.moveTo(U(side), y - 3); ctx.lineTo(U(side), y + 3); ctx.stroke();
  ctx.globalAlpha = 1;
  say(ctx, { advanced: `Γ = ${fmtHz(G)}` }, gx0 + 5, padT + 13); say(ctx, { basic: 'wide: gone soon' }, U(0), h - 7, { align: 'center', color: css('--muted') }); say(ctx, { advanced: `M = ${fmtHz(f0)}` }, gx0 + gw - 5, padT + 13, { align: 'right' });
  lineHands.handle({ x: U((0.5 * k.fwhm) / seen), y, params: ['width'], cursor: 'ew-resize', set: (x) => ({ width: (shell.P.width * Math.max(0.01, 2 * glassF.unX(x)) * seen) / k.fwhm }) });
  F.read();
}, $('#lines'));

// ---- Decay law: |ψ|² of every ringing key against time, on a logarithmic scale ---------------------
const decayTools = viewTools($('#decay'), { span: { label: 'Time', options: { s2: '2 s', s6: '6 s' }, value: 's6' }, level: { label: '|ψ|²', options: { log: 'Log', linear: 'Linear' } } });
const DB_LO = -60;
let dbTop = 0; // … and the most the Decay law shows, dB over one strike's
animate(() => {
  const { ctx, w, h } = fit($('#decay'));
  ctx.clearRect(0, 0, w, h);
  const adv = viewLevel() === 2, secs = adv ? +decayTools.span.slice(1) : SPAN, linear = adv && decayTools.level === 'linear', t1 = now(), top = Math.max(0, ...[...traces.values()].flatMap((tr) => tr.map((q) => q.db)));
  dbTop = Math.max(top, dbTop * 0.985);
  const DB_HI = dbTop > 0.05 ? dbTop + 1 : 0, share = (d) => 10 ** (d / 10);
  const F = axes(ctx, w, h, { x: { lo: -secs, hi: 0, name: 'time', unit: 's', words: ['earlier', 'now'] }, y: { lo: linear ? 0 : share(DB_LO), hi: share(DB_HI), ...(linear ? {} : { scale: 'log' }), name: 'what is left, |ψ|²', short: '|ψ|²', words: ['almost gone', 'whole'] } });
  const X = (t) => F.X(t - t1), Y = (d) => F.Y(share(d)), { l: padL, r: right, t: padT, b: floor } = F.box;
  ctx.save();
  ctx.beginPath(); ctx.rect(padL, padT, right - padL, floor - padT); ctx.clip();
  const trace = (tr, color, width) => {
    ctx.beginPath();
    let pen = false;
    for (const q of tr) {
      if (q.gap) pen = false;
      const x = X(q.t), y = Y(q.db);
      if (pen) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      pen = true;
    }
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); ctx.lineWidth = 1;
  };
  ctx.globalAlpha = 0.7;
  for (const [key, tr] of traces) if (key % HEAVY !== focus) trace(tr, css('--accent-2'), 1.5);
  ctx.globalAlpha = 1;
  if (traces.has(focus + HEAVY)) trace(traces.get(focus + HEAVY), css('--accent'), 1.2);
  const b = births.get(focus);
  if (b && b.fwhm > 0) { // the last key's own law: e^(−t/τ), a straight line of 4.34 dB a lifetime
    const slope = (10 / Math.LN10) / model.lifetime(b.fwhm), tEnd = Math.min(t1, b.t + (b.db - DB_LO) / slope);
    ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.6; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(X(b.t), Y(b.db));
    for (let i = 1; i <= 40; i++) { const t = b.t + ((tEnd - b.t) * i) / 40; ctx.lineTo(X(t), Y(b.db - slope * (t - b.t))); }
    ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    say(ctx, { basic: 'dashed: the law of chance', advanced: `dashed: e^(−t/τ), τ = ${fmtT(model.lifetime(b.fwhm))}` }, padL + 6, floor - 7, { color: css('--muted') });
  }
  if (traces.has(focus)) trace(traces.get(focus), css('--accent'), 2);
  ctx.restore();
  F.read();
}, $('#decay'));

// ---- Amplitude: the last key's ψ in the complex plane, in slow motion ------------------------------
const turnTools = viewTools($('#argand'), { pace: { label: 'Turns a second', options: { t15: '1.5', t3: '0.3' } } });
animate(() => {
  const { ctx, w, h } = fit($('#argand'));
  ctx.clearRect(0, 0, w, h);
  const gauge = 22, F = axes(ctx, w - gauge, h, { equal: true, x: { lo: -1.05, hi: 1.05, name: 'Re ψ', words: null }, y: { lo: -1.05, hi: 1.05, name: 'Im ψ', words: null } });
  const cx = F.X(0), cy = F.Y(0), R = Math.max(4, F.X(1) - cx);
  const k = model.key(focus, shell.P), fed = 2 * Math.PI * k.mass * shell.P.formation;
  ctx.strokeStyle = css('--grid');
  ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.stroke();
  F.read(({ x, y }) => `|ψ| ${number(Math.hypot(x, y), 2)} · phase ${number((Math.atan2(y, x) * 180) / Math.PI, 0)}°`);
  // its whole life as the controls have it: out while its source feeds it (the Formation time),
  // then in, r = e^(−(Γ/2M)θ), to a hundredth; forty turns at most
  const rate = k.share / 2, turns = Math.min(40, fed / (2 * Math.PI) + Math.log(100) / (2 * Math.PI * rate)), N = Math.ceil(turns * 90);
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const th = (2 * Math.PI * turns * i) / N, r = R * radius(th, rate, fed), x = cx + r * Math.cos(th), y = cy - r * Math.sin(th);
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.strokeStyle = css('--accent'); ctx.globalAlpha = 0.28; ctx.stroke(); ctx.globalAlpha = 1;
  if (!spin) return;
  // the state itself, replayed at TURNS turns a second: its width the one it has now
  const t = now(), dth = 2 * Math.PI * (viewLevel() === 2 && turnTools.pace === 't3' ? 0.2 : 1) * TURNS * Math.min(0.1, t - spin.last);
  spin.last = t;
  const mine = live().find((s) => s.key === spin.key), per = mine ? mine.fwhm / mine.f : model.key(spin.key, shell.P).share;
  if (spin.th < spin.fed || spin.r > 0.004) {
    spin.r = spin.th < spin.fed ? radius(spin.th + dth, per / 2, spin.fed) : spin.r * Math.exp((-per / 2) * dth); // fed, then left alone
    spin.th += dth;
    spin.trail.push([spin.r * Math.cos(spin.th), spin.r * Math.sin(spin.th)]);
    if (spin.trail.length > 6000) spin.trail.shift();
  }
  ctx.beginPath();
  spin.trail.forEach(([re, im], i) => { if (i) ctx.lineTo(cx + R * re, cy - R * im); else ctx.moveTo(cx + R * re, cy - R * im); });
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.5; ctx.stroke(); ctx.lineWidth = 1;
  const x = cx + R * spin.r * Math.cos(spin.th), y = cy - R * spin.r * Math.sin(spin.th);
  // what is heard: its imaginary part
  const gx = w - gauge + 4;
  say(ctx, { basic: 'what you hear →', advanced: 'heard: Im ψ →' }, w - 4, h - 6, { align: 'right', color: css('--accent-2') });
  ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.moveTo(gx, cy - R); ctx.lineTo(gx, cy + R); ctx.stroke();
  ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(gx, y); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(gx, cy); ctx.lineTo(gx, y); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = css('--text'); ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 2 * Math.PI); ctx.fill();
}, $('#argand'));

update();
