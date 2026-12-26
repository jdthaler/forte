// project8-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { tunedFreq } from '../../shared/tuning.js';
import { INSTRUMENT } from './project8-instrument.js';
import { wasmModel } from './project8-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();
const K = model.constants;

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum });
let focus = 60;

const WINDOW = 6;      // s of the receiver's record on screen
const tracks = [];     // { key, t, df, amp } points from the engine's frames
const events = [];     // collisions and ends: { t, key, df, kind }
const lastDf = new Map();
let state = { at: 0, voices: [] }; // the latest state of every trapped electron
const births = [];     // energies of the electrons played (keV)

const now = () => performance.now() / 1000;
const hue = (key) => `hsl(${(((key - 21) * 47) % 360 + 360) % 360} 80% 70%)`;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; update(); },
  onParam: () => update(),
  onMessage: (m) => {
    const t = now();
    if (m.type === 'frame') {
      state = { at: t, voices: m.voices };
      for (const v of m.voices) { tracks.push({ key: v.key, t, df: v.dfMHz, amp: v.amp }); lastDf.set(v.key, v.dfMHz); }
      while (tracks.length && tracks[0].t < t - WINDOW) tracks.shift();
    } else if (m.type === 'birth') {
      births.push(m.K / 1000);
      if (births.length > 2000) births.shift();
      lastDf.set(m.key, (model.cyclotron(shell.P.field, m.K) - model.cyclotron(shell.P.field, m.Kref)) / 1e6);
    } else if (m.type === 'collision' || m.type === 'end') {
      const df = lastDf.get(m.key);
      if (df !== undefined && !(m.type === 'end' && m.reason === 'replaced')) events.push({ t, key: m.key, df, kind: m.type === 'end' ? (m.reason === 'released' ? 'released' : 'out') : m.out ? 'out' : 'jump' });
      while (events.length && events[0].t < t - WINDOW) events.shift();
    }
  },
});

const fmtHz = (f) => (f >= 1e9 ? `${(f / 1e9).toFixed(3)} GHz` : f >= 1e6 ? `${(f / 1e6).toFixed(0)} MHz` : f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(f < 10 ? 2 : 1)} Hz`);
const refEnergy = (P) => (P.source === 'tritium' ? K.T2_ENDPOINT : P.source === 'energy' ? P.energy * 1000 : K.KR_K);
const refName = (P) => (P.source === 'tritium' ? 'the endpoint' : P.source === 'energy' ? 'the start' : 'the krypton line');

function update() {
  const P = shell.P, Kr = refEnergy(P), f = tunedFreq(P, focus), g = 1 + Kr / K.ME_EV;
  const tr = model.trap(P, Kr);
  // the note, and its ceiling: the frequency it would reach if the electron cooled to rest
  const markers = [{ f, alpha: 0.9 }, { f: f * g, alpha: 0.6, color: css('--accent-2') }];
  if (P.receiver === 'antennas') for (let n = 2; n <= 6; n++) markers.push({ f: n * f, alpha: 0.35 });
  spectrum.set(f, markers);
  $('#focus-name').textContent = noteName(focus);
  const theta = (Math.acos(tr.cosMax) * 180) / Math.PI;
  $('#trap-read').textContent = `τ = ${model.coolingTime(P.field).toFixed(2)} s · bounce ${fmtHz(tr.fa)} (${fmtHz((tr.fa * f) / tr.f)} here) · holds θ > ${theta.toFixed(2)}°${P.receiver === 'guide' ? ` · h ≤ ${tr.hWall.toFixed(2)}` : ''}`;
  const cutoff = model.guideCutoff(), below = P.receiver === 'guide' && tr.f < cutoff; // the guide carries nothing yet
  $('#rx-read').textContent = `MHz above ${refName(P)}, ${fmtHz(tr.f)} in ${P.field.toFixed(3)} T${below ? ` · silent until it cools past the guide’s ${(cutoff / 1e9).toFixed(1)} GHz` : ''}`;
}

// The receiver: every electron's frequency in the real trap against time, the last few seconds.
const receiverTools = viewTools($('#waterfall'), { span: { label: 'Time', options: { short: '2 s', long: '6 s' }, value: 'long' } });
animate(() => {
  const { ctx, w, h } = fit($('#waterfall'));
  ctx.clearRect(0, 0, w, h);
  const t1 = now(), last = viewLevel() === 2 && receiverTools.span === 'short' ? 2 : WINDOW, t0 = t1 - last;
  let lo = 0, hi = 0;
  for (const p of tracks) { lo = Math.min(lo, p.df); hi = Math.max(hi, p.df); }
  if (hi - lo < 20) hi = lo + 20;
  const span = hi - lo; lo -= 0.05 * span; hi += 0.08 * span;
  const F = frame(ctx, w, h, {
    x: { lo: -last, hi: 0, name: 'time', unit: 's', words: ['earlier', 'now'] },
    y: { lo, hi, name: `frequency above ${refName(shell.P)}`, short: 'frequency', unit: 'MHz', words: ['lower', 'higher'] },
  });
  const X = (t) => F.X(t - t1), Y = F.Y;
  // the reference
  ctx.strokeStyle = css('--accent-2'); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(F.box.l, Y(0)); ctx.lineTo(F.box.r, Y(0)); ctx.stroke(); ctx.setLineDash([]);
  if (!tracks.length) say(ctx, { basic: 'play a key: each electron draws a line that climbs as it tires', advanced: 'play a key: each electron chirps upwards as it radiates' }, F.box.l + 8, Y(0) - 8, { color: css('--muted') });
  // the tracks, as dots that fade with the electron's signal
  for (const p of tracks) {
    if (p.t < t0) continue;
    ctx.fillStyle = hue(p.key); ctx.globalAlpha = Math.min(1, 0.25 + p.amp);
    ctx.fillRect(X(p.t) - 1, Y(p.df) - 1, 2.5, 2.5);
  }
  ctx.globalAlpha = 1;
  let named = false;
  for (const e of events) {
    if (e.t < t0) continue;
    const x = X(e.t), y = Y(e.df);
    ctx.strokeStyle = hue(e.key);
    if (e.kind === 'jump') { ctx.beginPath(); ctx.arc(x, y, 3, 0, 2 * Math.PI); ctx.stroke(); }
    else if (e.kind === 'out') { ctx.beginPath(); ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); ctx.stroke(); }
    if (!named && e.kind !== 'released') { named = true; say(ctx, { basic: e.kind === 'jump' ? 'it hit a gas molecule' : 'knocked out of the trap', advanced: e.kind === 'jump' ? 'scattered' : 'left the trap' }, Math.min(x + 7, F.box.r - 130), y + 14, { color: hue(e.key) }); }
  }
  F.read();
}, $('#waterfall'));

// The trap: the field along the axis, and every trapped electron bouncing in it.
const trapHands = handles(shell, $('#trap'));
animate(() => {
  const { ctx, w, h } = fit($('#trap'));
  ctx.clearRect(0, 0, w, h);
  trapHands.begin(ctx);
  const P = shell.P, zw = model.trap(P, refEnergy(P)).zWall, far = trapHands.steady('along', 1.2 * zw) * 1000, up = trapHands.steady('up', 1.45 * P.depth); // mm and millitesla
  const F = frame(ctx, w, h, {
    x: { lo: -far, hi: far, name: 'along the axis, z', short: 'z', unit: 'mm', words: ['one end', 'the other end'] },
    y: { lo: 0, hi: up, name: `field over B₀ = ${P.field.toFixed(3)} T`, short: 'B − B₀', unit: 'mT', words: ['weaker', 'stronger field'] },
  });
  const { l: x0, r: x1, t: yTop, b: yBot } = F.box, X = (u) => F.X(u * zw * 1000), Y = (b) => F.Y(b * P.depth); // u = z / z_wall; b = (B − B₀) / depth
  // the field: rising as z² to the walls, then held there (the trap's end coils)
  ctx.strokeStyle = css('--text'); ctx.lineWidth = 1.5; ctx.beginPath();
  for (let i = 0; i <= 120; i++) { const u = -1.2 + (2.4 * i) / 120, b = Math.min(1, u * u) + (Math.abs(u) > 1 ? 0.3 * Math.min(1, (Math.abs(u) - 1) * 6) : 0); if (i) ctx.lineTo(X(u), Y(b)); else ctx.moveTo(X(u), Y(b)); }
  ctx.stroke(); ctx.lineWidth = 1;
  ctx.strokeStyle = css('--grid'); ctx.setLineDash([3, 4]);
  for (const u of [-1, 1]) { ctx.beginPath(); ctx.moveTo(X(u), yTop); ctx.lineTo(X(u), yBot); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(x0, Y(0)); ctx.lineTo(x1, Y(0)); ctx.stroke(); ctx.setLineDash([]);
  say(ctx, { basic: 'a stronger field turns it back', advanced: `walls at ±${(zw * 1000).toFixed(zw < 0.01 ? 2 : 1)} mm, +${P.depth < 1 ? P.depth.toFixed(2) : P.depth.toFixed(1)} mT` }, X(1) - 12, Y(1) - 6, { align: 'right', color: css('--muted') });
  // the electrons: z = depth · sin ψ of the wall, ψ carried on from the last frame at the bounce frequency
  const dt = now() - state.at;
  for (const v of state.voices) {
    const psi = v.psi + 2 * Math.PI * v.fa * dt, u = v.depth * Math.sin(psi), b = u * u;
    ctx.strokeStyle = hue(v.key); ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.moveTo(X(-v.depth), Y(v.depth ** 2)); ctx.lineTo(X(v.depth), Y(v.depth ** 2)); ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = hue(v.key);
    ctx.beginPath(); ctx.arc(X(u), Y(b) - 4, 2.5 + 4 * Math.min(1, v.amp), 0, 2 * Math.PI); ctx.fill();
  }
  if (state.voices.length) say(ctx, { basic: 'the electron, to and fro', advanced: 'its bounce, slowed as the sound is' }, (x0 + x1) / 2, Y(0) - 16, { align: 'center', color: css('--muted') });
  F.read();
  trapHands.handle({ x: X(1), y: Y(1), params: ['length', 'depth'], set: (x, y) => ({ length: (P.length * F.unX(x)) / 1000 / zw, depth: F.unY(y) }) }); // the wall's top
}, $('#trap'));

// The energies of the electrons played, over tritium's β spectrum.
const energyTools = viewTools($('#energies'), { part: { label: 'Energies', options: { all: 'All', end: 'The endpoint' } }, scale: { label: 'Counts', options: { linear: 'Linear', log: 'Log' } } });
const energyHands = handles(shell, $('#energies'));
animate(() => {
  const { ctx, w, h } = fit($('#energies'));
  ctx.clearRect(0, 0, w, h);
  energyHands.begin(ctx);
  const P = shell.P, adv = viewLevel() === 2, end = adv && energyTools.part === 'end', log = adv && energyTools.scale === 'log';
  const from = end ? 17.4 : 0, top = end ? 18.8 : energyHands.steady('top', Math.max(19, P.source === 'energy' ? P.energy * 1.1 : 19)); // keV
  const bins = 76, width = (top - from) / bins, counts = new Array(bins).fill(0);
  for (const k of births) { const i = Math.floor((k - from) / width); if (i >= 0 && i < bins) counts[i]++; }
  const most = Math.max(1, ...counts);
  const F = frame(ctx, w, h, {
    x: { lo: from, hi: top, name: 'energy', unit: 'keV', words: ['slow electrons', 'fast'] },
    y: { lo: log ? 0.5 : 0, hi: most / 0.9, scale: log ? 'log' : 'linear', name: `electrons per ${width < 0.1 ? `${(width * 1000).toFixed(0)} eV` : `${width.toFixed(2)} keV`}`, short: 'electrons', format: (v) => (Number.isInteger(v) ? String(v) : v.toPrecision(2)), words: ['few', 'many'] },
  });
  const X = F.X, padL = F.box.l, base = F.box.b, Yn = (n) => F.Y(Math.max(log ? 0.5 : 0, n));
  // the β spectrum, scaled to the histogram's tallest bin when there is one
  const curve = []; let peak = 0;
  for (let i = 0; i <= 200; i++) { const k = from + (K.T2_ENDPOINT / 1000 - from) * (i / 200), v = model.betaSpectrum(k * 1000); curve.push([k, v]); peak = Math.max(peak, v); }
  ctx.strokeStyle = css('--muted'); ctx.beginPath();
  curve.forEach(([k, v], i) => { const y = Yn((v / peak) * most); if (i) ctx.lineTo(X(k), y); else ctx.moveTo(X(k), y); });
  ctx.stroke();
  ctx.fillStyle = css('--accent'); ctx.globalAlpha = 0.8;
  counts.forEach((c, i) => { if (c) ctx.fillRect(X(from + i * width) + 0.5, Yn(c), Math.max(1, X(from + width) - X(from) - 1), base - Yn(c)); });
  ctx.globalAlpha = 1;
  for (const [k, c, name] of [[K.KR_K / 1000, css('--accent-2'), 'Kr'], [K.T2_ENDPOINT / 1000, css('--text'), 'E₀']]) {
    if (k > top) continue;
    ctx.strokeStyle = c; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(k), 8); ctx.lineTo(X(k), base); ctx.stroke(); ctx.setLineDash([]);
    say(ctx, name === 'Kr' ? { basic: 'krypton', advanced: '⁸³ᵐKr' } : { basic: 'the most tritium gives', advanced: 'E₀' }, X(k) + (name === 'Kr' ? -4 : end ? 4 : -4), name === 'Kr' ? 34 : 18, { align: name === 'Kr' || !end ? 'right' : 'left', color: c });
    energyHands.choice({ seg: [X(k), 8, X(k), base], params: ['source'], set: () => ({ source: name === 'Kr' ? 'krypton' : 'tritium' }) });
  }
  if (P.source === 'energy' && !end) energyHands.handle({ x: X(P.energy), y: base, params: ['energy'], cursor: 'ew-resize', set: (x) => ({ energy: F.unX(x) }) });
  say(ctx, { basic: births.length ? null : 'grey: what tritium’s decays give', advanced: `${births.length} electron${births.length === 1 ? '' : 's'}; grey: tritium’s β spectrum, scaled` }, padL + 6, F.box.t + 12, { color: css('--muted') });
  F.read();
}, $('#energies'));

update();
