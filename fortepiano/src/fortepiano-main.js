// fortepiano-main.js — the page: wires the shell to the engine and draws the views.
// The slow-motion view re-runs the focused key's strike on the main thread with
// the same engine, sample by sample, and records the string: the engine and model
// built as WebAssembly from the C++, as the worklet runs it. The moderator view
// re-runs the same blow bare and through the cloth. The page also keeps the
// engine's oscillator budget in step with the audio thread's measured load.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, number, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './fortepiano-instrument.js';
import { wasmModel } from './fortepiano-wasm.js';
import { tuningRatio } from '../../shared/tuning.js';
import { unfocus } from '../../shared/focus.js';

const model = await wasmModel();
const MODE_BUDGET = 4000; // the engine's default oscillator budget (fortepiano-engine.h)

const $ = (s) => document.querySelector(s);
const FS = 48000, TAU = 2 * Math.PI;
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum });
let focus = 60, focusVel = 0.6, sim = null, pair = null, board = null, boardKey = '', timer = 0, t0 = performance.now();

// CPU: the worklet reports the share of each render quantum spent in the engine
// (about four times a second). Over 60 % on average, or 90 % in the worst
// block, the budget of oscillators shrinks by a quarter (the quietest, oldest
// voices fade); under 30 % it grows back by a tenth. Touch devices, usually
// slower, start from and return to a lower ceiling.
const CEILING = matchMedia('(pointer: coarse)').matches ? 2400 : MODE_BUDGET;
let budget = CEILING;
const sendBudget = () => shell.post({ type: 'budget', modes: budget });
function adapt({ load, peak }) {
  if (!Number.isFinite(load)) return;
  const hot = load > 0.6 || peak > 0.9, cool = load < 0.3 && !(peak > 0.6);
  const next = hot ? Math.max(800, Math.round(budget * 0.75)) : cool ? Math.min(CEILING, Math.round(budget * 1.1)) : budget;
  if (next !== budget) { budget = next; sendBudget(); }
}

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => { spectrum.setAnalyser(a.analyser); sendBudget(); },
  onMessage: (m) => { if (m.type === 'stats') adapt(m); },
  onNoteOn: (key, vel) => { focus = key; focusVel = vel; schedule(); },
  onParam: (id) => { if (id !== 'volume' && id !== 'room' && id !== 'velocity') schedule(); },
});

function schedule() { clearTimeout(timer); timer = setTimeout(update, 40); }

function getBoard(P) {
  if (boardKey !== String(P.boardH)) { board = model.boardModel(P); boardKey = String(P.boardH); }
  return board;
}

// Re-run the strike of `key` with the parameters P and record string 0's vertical
// shape, the hammer, the cloth, and the bridge and contact forces, for a few periods.
function simulate(key, vel, P) {
  const eng = new model.Engine(FS);
  eng.setParams({ ...P });
  const v = eng.noteOn(key, vel), d = v.data, S = d.S, nP = d.partials.length;
  const dur = Math.min(0.08, Math.max(0.02, 2.5 / S.f0)), pre = 0.15 * dur;
  const nS = Math.round(dur * FS), nPre = Math.round(pre * FS), stride = Math.max(1, Math.round((nS + nPre) / 400));
  const NX = 121, nrm = Math.sqrt(2 / (S.mu * S.L)), phi = new Float64Array(nP * NX);
  for (let j = 0; j < nP; j++) for (let i = 0; i < NX; i++) phi[j * NX + i] = nrm * Math.sin((d.partials[j].k * S.L * i) / (NX - 1));
  const frames = [], eta = [], squeeze = [], fB = new Float64Array(nPre + nS), fC = new Float64Array(nPre + nS);
  const v0 = model.hammerSpeed(vel), etaStart = v.eta;
  for (let s = -nPre; s < 0; s += stride) { frames.push(new Float32Array(NX)); eta.push(etaStart + (v0 * s) / FS); squeeze.push(0); }
  const L1 = new Float32Array(1), R1 = new Float32Array(1);
  let lastEta = v.eta, lastVel = v0, tOff = 0;
  for (let s = 0; s < nS; s++) {
    eng.process(L1, R1, 1);
    fB[nPre + s] = v.FV; fC[nPre + s] = v.hammerOn ? v.F : 0;
    if (v.hammerOn) { lastEta = v.eta; lastVel = (v.eta - v.etaPrev) * FS; tOff = s; }
    if (s % stride === 0) {
      const y = new Float32Array(NX);
      for (let j = 0; j < nP; j++) { const q = v.q[j * d.ns]; for (let i = 0; i < NX; i++) y[i] += q * phi[j * NX + i]; }
      frames.push(y); eta.push(v.hammerOn ? v.eta : lastEta + (lastVel * (s - tOff)) / FS); squeeze.push(v.hammerOn ? v.clothDepth : 0);
    }
  }
  // modal amplitudes of string 0 (V) after the strike (the strings of a partial sit side by side)
  const amp = new Float64Array(nP);
  for (let j = 0; j < nP; j++) { // amplitude of a sinusoid from two consecutive samples
    const i = j * d.ns, c = Math.cos((TAU * d.freq[i]) / FS), q0 = v.q[i], q1 = v.q1[i];
    amp[j] = Math.sqrt(Math.max(0, (q0 * q0 + q1 * q1 - 2 * q0 * q1 * c) / (1 - c * c)));
  }
  let maxY = 1e-9;
  for (const y of frames) for (let i = 0; i < NX; i++) maxY = Math.max(maxY, Math.abs(y[i]));
  for (const e of eta) if (Number.isFinite(e)) maxY = Math.max(maxY, Math.min(Math.abs(e), 3 * maxY));
  let Fm = 1e-9, Fc = 1e-9;
  for (let s = 0; s < fB.length; s++) { Fm = Math.max(Fm, Math.abs(fB[s])); Fc = Math.max(Fc, fC[s]); }
  const out = { d, S, frames, eta, squeeze, fB, fC, Fm, Fc, amp, stride, nPre, dur, pre, maxY, contactMs: (v.contactSamples / FS) * 1000, Fmax: v.Fmax, v0, cloth: v.cloth, P: { ...P } };
  eng.destroy?.(); // the WebAssembly engine's memory
  return out;
}

// per-partial levels of a strike heard by the left microphone, in dB under the loudest
const dB = (arr) => { const m = Math.max(...arr, 1e-30); return arr.map((a) => 20 * Math.log10(Math.max(a, 1e-30) / m)); };
function heardAt(r, B) {
  const ps = r.d.partials;
  return ps.map((p, j) => Math.abs(p.b) * r.amp[j] * model.boardResponse(B, r.d.seg, p.f, 0));
}
const centroid = (r, arr) => { let a = 0, b = 0; arr.forEach((x, j) => { a += r.d.partials[j].f * x * x; b += x * x; }); return a / b; };

const sci = (v) => v.toExponential(1);
const signed = (c) => `${c >= 0 ? '+' : ''}${c.toFixed(1)}`;
// the key's pitch from 12-TET at A = 440 Hz: the keyboard's tuning's share and the stretch's
function tuningRow(P, S) {
  const tuned = 1200 * Math.log2(tuningRatio(P, S.key)), stretch = S.cents - tuned;
  if (Math.abs(tuned) < 0.05) return P.stretch === false ? '12-TET' : `${signed(S.cents)} ¢ from 12-TET (stretched: every octave beatless)`;
  return `${signed(S.cents)} ¢ from 12-TET at A = 440 Hz (the tuning ${signed(tuned)} ¢${P.stretch === false ? '' : `, the stretch ${signed(stretch)} ¢: every octave beatless`})`;
}
function update() {
  const P = shell.P, B = getBoard(P);
  sim = simulate(focus, focusVel, P); t0 = performance.now();
  // the moderator view: the same blow bare and through the cloth (at least a millimetre of it)
  const bare = P.moderator ? simulate(focus, focusVel, { ...P, moderator: false }) : sim;
  const clothed = P.moderator ? sim : simulate(focus, focusVel, { ...P, moderator: true, cloth: Math.max(1, P.cloth) });
  const hb = heardAt(bare, B), hc = heardAt(clothed, B), top = Math.max(...hb, ...hc, 1e-30);
  pair = { bare, clothed, lb: hb.map((a) => 20 * Math.log10(Math.max(a, 1e-30) / top)), lc: hc.map((a) => 20 * Math.log10(Math.max(a, 1e-30) / top)) };
  $('#cloth-read').textContent = `contact ${bare.contactMs.toFixed(2)} → ${clothed.contactMs.toFixed(2)} ms · centroid ${centroid(bare, hb).toFixed(0)} → ${centroid(clothed, hc).toFixed(0)} Hz · ${(20 * Math.log10(Math.hypot(...hc) / Math.hypot(...hb))).toFixed(1)} dB`;

  const { d, S, amp } = sim, ps = d.partials, ns = d.ns;
  shell.keys.focus(focus);
  $('#focus-name').textContent = noteName(focus);
  $('#info-sub').textContent = `${S.f0.toFixed(1)} Hz · ${ns} string${ns > 1 ? 's' : ''}`;

  const strike = dB(ps.map((p, j) => amp[j])), heard = dB(heardAt(sim, B));
  spectrum.set(S.f0, ps.map((p, j) => ({ f: p.f, alpha: 0.12 + 0.8 * 10 ** (heard[j] / 40) })));

  const sb = ps[0].bridgeV, dw = TAU * S.f0 * (2 ** (Math.max(...d.det) / 1200) - 2 ** (Math.min(...d.det) / 1200));
  const rows = [
    ['String', `L = ${(S.L * 100).toFixed(1)} cm · ${S.brass ? 'brass' : 'iron'} ⌀${(S.d * 1e3).toFixed(2)} mm`],
    ['Tension', `${S.T.toFixed(0)} N (${((100 * S.stress) / S.strength).toFixed(0)} % of breaking) · μ = ${(S.mu * 1e3).toFixed(2)} g/m`],
    ['Inharmonicity', `B = ${S.B.toExponential(2)}${ps[9] ? ` · 10th partial ${ps[9].stretch >= 0 ? '+' : ''}${ps[9].stretch.toFixed(0)} ¢` : ''}`],
    ['Tuning', tuningRow(P, S)],
    ['Hammer', `${(d.hammer.mass * 1e3).toFixed(2)} g, leather-covered, at ${sim.v0.toFixed(2)} m/s, x = ${(d.xh * 100).toFixed(1)} cm${sim.cloth > 0 ? ` · through ${(sim.cloth * 1e3).toFixed(1)} mm of cloth` : ''} · contact ${sim.contactMs.toFixed(2)} ms, peak ${sim.Fmax.toFixed(1)} N`],
    ['Bridge', `soundboard: Re Y(f₁) = ${sci(ps[0].GV)} s/kg (board mean ${sci(B.Ginf)}) · σ_b = ${sb.toFixed(2)} s⁻¹`],
    ['Unison', ns > 1 ? `coupling ${ns}σ_b = ${(ns * sb).toFixed(2)} s⁻¹ vs mistuning 2πΔf = ${dw.toFixed(2)} s⁻¹ → ${dw > ns * sb ? 'they beat' : 'they lock'}` : 'one string'],
  ];
  $('#info').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  const t60 = (s) => (6.91 / s >= 100 ? '>100' : (6.91 / s).toFixed(s > 3 ? 2 : 1));
  $('#modes').innerHTML = '<tr><th>n</th><th>f (Hz)</th><th>¢ vs n·f₁</th><th>T60 prompt</th><th>T60 after</th><th>strike</th><th>mic</th></tr>'
    + ps.slice(0, 40).map((p, j) => {
      const r = model.decayRates(p, ns);
      return `<tr><td>${p.n}</td><td>${p.f.toFixed(1)}</td><td>${p.stretch >= 0 ? '+' : ''}${p.stretch.toFixed(1)}</td><td>${t60(r.prompt)} s</td><td>${t60(r.after)} s</td><td>${strike[j].toFixed(0)} dB</td><td>${heard[j].toFixed(0)} dB</td></tr>`;
    }).join('');
}

// ---- slow motion ------------------------------------------------------------
let speed = 0.005;
$('#speed').addEventListener('change', (e) => { speed = +e.target.value; t0 = performance.now(); unfocus(e.target); });
$('#replay').addEventListener('click', (e) => { t0 = performance.now(); unfocus(e.currentTarget); });

const motionCanvas = $('#motion'), clothCanvas = $('#cloth');
const motionHands = handles(shell, motionCanvas);
animate(() => {
  if (motionCanvas.offsetParent === null) return; // card hidden
  const { ctx, w, h } = fit(motionCanvas);
  ctx.clearRect(0, 0, w, h);
  motionHands.begin(ctx);
  if (!sim || w < 80 || h < 60) return;
  const { d, S, frames, eta, squeeze, fB, fC, Fm, Fc, stride, dur, pre, maxY, cloth } = sim;
  const total = pre + dur, tw = ((performance.now() - t0) / 1000) % (total / speed + 0.8);
  const t = Math.min(total, tw * speed), fi = Math.min(frames.length - 1, Math.floor((t * FS) / stride));
  const y = frames[fi], NX = y.length;
  const accent = css('--accent'), accent2 = css('--accent-2'), muted = css('--muted'), text = css('--text'), str = css('--string') || text;

  // string, hammer (and the moderator's cloth), bridge
  const x0 = 30, x1 = w - 46, hTop = h * (viewLevel() === 2 ? 0.46 : 0.56), yc = hTop * 0.45, A = (hTop * 0.32) / maxY;
  const quiet = { color: muted }, mid0 = { align: 'center', color: muted };
  const X = (u) => x0 + u * (x1 - x0);
  motionHands.handle({ x: X(shell.P.strike), y: yc + hTop * 0.36, params: ['strike'], cursor: 'ew-resize', set: (x) => ({ strike: (x - x0) / (x1 - x0) }) }); // where the hammer strikes
  ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.moveTo(x0, yc); ctx.lineTo(x1, yc); ctx.stroke();
  ctx.fillStyle = muted; ctx.fillRect(x0 - 8, yc - 3, 8, 14); // the nut on the wrest plank
  say(ctx, { advanced: 'nut' }, x0 - 8, yc + 25, quiet);
  const xh = X(d.beta), ww = Math.max(8, (d.wH / S.L) * (x1 - x0)), et = eta[fi];
  if (Number.isFinite(et)) {
    const top = Math.min(hTop - 4, yc - A * et); // up = the direction of the blow
    const hh = Math.max(2, hTop * 0.3), rr = Math.max(0, Math.min(ww / 2, hh / 2));
    ctx.fillStyle = accent2; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.roundRect(xh - ww / 2, top, ww, hh, [rr, rr, 0, 0]); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = css('--leather'); ctx.beginPath(); ctx.roundRect(xh - ww / 2, top, ww, Math.min(hh, 4), [rr, rr, 0, 0]); ctx.fill();
  }
  if (cloth > 0) { // the cloth hangs between hammer and string, squeezed while the hammer is on
    const sq = squeeze[fi] / cloth, th = Math.max(1.5, 5 * (1 - 0.7 * Math.min(1, sq)));
    ctx.fillStyle = css('--cloth'); ctx.globalAlpha = 0.9;
    ctx.fillRect(xh - ww, yc - A * y[Math.round(d.beta * (NX - 1))] + 1, 2 * ww, th); ctx.globalAlpha = 1;
    say(ctx, { basic: 'cloth', advanced: 'cloth' }, xh, yc - 8, mid0);
  }
  ctx.strokeStyle = str; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < NX; i++) { const px = X(i / (NX - 1)), py = yc - A * y[i]; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  ctx.stroke(); ctx.lineWidth = 1;
  // the bridge on the soundboard; the bar shows the vertical force now
  const Fnow = fB[Math.min(fB.length - 1, Math.round(t * FS))];
  ctx.fillStyle = muted; ctx.beginPath(); ctx.moveTo(x1, yc); ctx.lineTo(x1 - 9, yc + 18); ctx.lineTo(x1 + 9, yc + 18); ctx.fill();
  ctx.fillStyle = accent; ctx.globalAlpha = 0.35 + 0.65 * Math.min(1, Math.abs(Fnow) / Fm);
  ctx.fillRect(x1 - 24, yc + 19, 48, 4); ctx.globalAlpha = 1;
  ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x1 + 22, yc + 8); ctx.lineTo(x1 + 22, yc + 8 - (Fnow / Fm) * hTop * 0.3); ctx.stroke(); ctx.lineWidth = 1;
  say(ctx, { basic: 'soundboard', advanced: 'bridge, soundboard' }, Math.min(x1, w - 48), yc + 37, mid0);
  say(ctx, { basic: 'leather hammer', advanced: `hammer at ${(100 * d.beta).toFixed(1)} % of L` }, Math.max(xh, 60), Math.min(hTop - 2, yc + hTop * 0.5), mid0);
  say(ctx, { basic: 'string', advanced: `t = ${((t - pre) * 1000).toFixed(2)} ms` }, x0, 12, quiet);
  scaleBar(ctx, 0.62 * w, hTop - 4, (100 * S.L) / (x1 - x0), 'cm', { want: 70 });
  scaleBar(ctx, 0.46 * w, hTop - 2, 1000 / A, 'mm', { want: 0.25 * hTop, vertical: true });

  // force traces
  const adv = viewLevel() === 2, B = frame(ctx, w, h - hTop - 6, { top: hTop + 6, x: { lo: -1000 * pre, hi: 1000 * ((fB.length - 1) / FS - pre), name: 'time', unit: 'ms', words: ['the blow', 'later'] }, y: { lo: -Fm / 0.95, hi: Fm / 0.95, name: 'on the bridge', unit: 'N', words: [null, 'push'] }, y2: adv ? { lo: -Fc / 0.95, hi: Fc / 0.95, name: 'hammer’s', unit: 'N' } : null });
  const { l: tx0, r: tx1, t: ty0, b: ty1 } = B.box, mid = (ty0 + ty1) / 2;
  const TX = (s) => tx0 + (s / (fB.length - 1)) * (tx1 - tx0);
  const sc = (ty1 - ty0) / 2;
  ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.moveTo(tx0, mid); ctx.lineTo(tx1, mid); ctx.stroke();
  const trace = (arr, m, col) => {
    ctx.strokeStyle = col; ctx.beginPath();
    const step = Math.max(1, Math.floor(arr.length / (tx1 - tx0)));
    for (let s = 0; s < arr.length; s += step) { const px = TX(s), py = mid - (arr[s] / m) * sc * 0.95; if (s) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke();
  };
  trace(fC, Fc, accent2); ctx.lineWidth = 1.5; trace(fB, Fm, accent); ctx.lineWidth = 1;
  const cx = TX(Math.min(fB.length - 1, t * FS));
  ctx.strokeStyle = text; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(cx, ty0); ctx.lineTo(cx, ty1); ctx.stroke(); ctx.globalAlpha = 1;
  B.read();
}, motionCanvas);

// ---- the moderator: the same blow bare and through the cloth ---------------------
const clothTools = viewTools(clothCanvas, { by: { label: 'Partials by', options: { n: 'Number', hz: 'Frequency' } } });
animate(() => {
  if (clothCanvas.offsetParent === null) return; // card hidden
  const { ctx, w, h } = fit(clothCanvas);
  ctx.clearRect(0, 0, w, h);
  if (!pair || w < 60 || h < 60) return;
  const { bare, clothed, lb, lc } = pair, bareCol = css('--accent-2'), clothCol = css('--cloth');
  // top: the contact force against time, from first touch
  const split = Math.round(h * 0.45);
  const first = (r) => { const i = r.fC.findIndex((f) => f > 0); return i < 0 ? 0 : i; };
  const ib = first(bare), ic = first(clothed);
  const span = Math.max(1, ...[[bare, ib], [clothed, ic]].map(([r, i]) => { let j = r.fC.length - 1; while (j > i && r.fC[j] <= 0) j--; return (j - i) * 1.25; }));
  const Fm = Math.max(bare.Fc, clothed.Fc);
  const A = frame(ctx, w, split, { x: { lo: 0, hi: (1000 * span) / FS, name: 'time', unit: 'ms', words: ['the blow', 'later'] }, y: { lo: 0, hi: 1.05 * Fm, name: 'force', unit: 'N', words: [null, 'push'] } });
  const { l: padL, r: x1 } = A.box;
  const trace = (r, i0, col) => {
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath();
    for (let s = 0; s <= span && i0 + s < r.fC.length; s++) { const px = padL + (s / span) * (x1 - padL), py = A.Y(r.fC[i0 + s]); if (s) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke(); ctx.lineWidth = 1;
  };
  trace(bare, ib, bareCol); trace(clothed, ic, clothCol);
  // bottom: each partial's level at the microphone after the blow
  const nP = Math.min(lb.length, 30), hz = viewLevel() === 2 && clothTools.by === 'hz', partialHz = (j) => bare.d.partials[j - 1].f;
  const B = frame(ctx, w, h - split, { top: split, x: { lo: 0.5, hi: nP + 0.5, name: hz ? 'frequency of the partial' : 'partial', unit: hz ? 'Hz' : undefined, words: ['low tones', 'high tones'], ticks: [1, 5, 10, 15, 20, 25, 30].filter((j) => j <= nP), format: (j) => (hz ? (partialHz(j) >= 1000 ? `${(partialHz(j) / 1000).toFixed(1)}k` : partialHz(j).toFixed(0)) : `${j}`) }, y: { lo: -60, hi: 0, name: 'level', unit: 'dB', words: ['quiet', 'loud'] } });
  const b1 = B.box.b, Y = (v) => B.Y(Math.max(-60, v)), bw = (x1 - padL) / nP;
  for (let j = 0; j < nP; j++) {
    const xb = padL + j * bw, sw = (bw * 0.8) / 2;
    [[lb, bareCol], [lc, clothCol]].forEach(([arr, col], s) => { ctx.fillStyle = col; const yv = Y(arr[j]); ctx.fillRect(xb + bw * 0.1 + s * sw, yv, Math.max(1, sw - 0.5), b1 - yv); });
  }
  A.read(); B.read(({ x }) => { const j = Math.max(1, Math.min(nP, Math.round(x))); return `partial ${j} · ${partialHz(j).toFixed(1)} Hz · bare ${number(lb[j - 1], 0)}, cloth ${number(lc[j - 1], 0)} dB`; });
}, clothCanvas);

update();
