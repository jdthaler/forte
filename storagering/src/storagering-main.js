// storagering-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './storagering-instrument.js';
import { PICKUP_SIGMA } from './storagering-model.js';
import { wasmModel } from './storagering-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum });
let focus = 60, injected = -1e9, kick = 0; // the last key played, when (performance.now), and its kick

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; injected = performance.now(); kick = shell.P.kick; inject(kick, shell.P.phase, injected); update(); },
  onParam: () => update(),
});

// The lines the pickup's spectrum shows: the harmonics, weighed by the bunch's form factor, and
// the betatron sidebands beside them (the lowest, at the tune times f_rev, beside no harmonic).
function spectrumLines(r, P, fmax = 12000) {
  const out = [], sig = Math.hypot(r.sigma, PICKUP_SIGMA * r.frev);
  const swing = P.pickup === 'delta' ? 1 : Math.min(1, P.kick * P.size); // the difference signal is all oscillation
  const sideband = (s) => { if (P.kick > 0) out.push({ f: s * r.frev, amp: swing * model.formFactor(s, sig), kind: 'sideband' }); };
  sideband(P.tune);
  for (let n = 1; n * r.frev < fmax; n++) {
    out.push({ f: n * r.frev, amp: model.formFactor(n, sig), kind: 'harmonic' });
    sideband(n - P.tune); sideband(n + P.tune);
  }
  return out;
}

function update() {
  const P = shell.P, r = model.ringOf(focus, P);
  const lines = spectrumLines(r, P).filter((l) => l.amp > 0.02);
  spectrum.set(r.frev, lines.map((l) => ({ f: l.f, alpha: 0.2 + 0.6 * l.amp, color: l.kind === 'sideband' ? css('--accent-2') : undefined })));
  $('#focus-name').textContent = noteName(focus);
  $('#focus-name2').textContent = noteName(focus);
  $('#focus-name3').textContent = noteName(focus);
  const row = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;
  const left = (t) => Math.exp(-t / P.damping), pc = (v) => `${(100 * v).toPrecision(2)} %`; // what radiation leaves of the oscillation after t s
  $('#ringtab').innerHTML = [
    row('revolution frequency f_rev', `${r.frev.toFixed(2)} Hz`),
    row('synchrotron frequency', `${r.fsyn.toFixed(2)} Hz (Qs = ${r.Qs.toFixed(4)})`),
    row('betatron sidebands', `(n ± ${P.tune.toFixed(3)})·f_rev: ${[P.tune, 1 - P.tune, 1 + P.tune].sort((a, b) => a - b).map((s) => (s * r.frev).toFixed(1)).join(', ')} Hz, …`),
    row('chromaticity of this ring', `Q′ = ${r.chroma.toFixed(1)}`),
    row('dephasing D = Q′σδ/Qs', `${r.D.toFixed(2)}: the signal falls to ${pc(left(0.5 / r.fsyn) * model.chromatic(r.D, -(left(0.5 / r.fsyn) ** 2)))} half way, back to ${pc(left(1 / r.fsyn) * model.chromatic(r.D, left(1 / r.fsyn) ** 2))}`),
    row('bunch length', `${(100 * r.sigma).toFixed(2)} % of the ring: harmonic ${Math.max(1, Math.round(1 / (2 * Math.PI * r.sigma)))} is down 4.3 dB`),
    row('amplitude detuning', `μ = ${(r.mu * 1e4).toFixed(2)}×10⁻⁴ per turn at 1σ`),
  ].join('');
}

// The phase-space view's particles, tracked from one frame to the next: their transverse place
// (x, p, in σ), arrival time and energy (t, e, in the bunch's own spreads). Four at a time are
// mirror images and take mirrored quanta, so so few make a steady centroid.
const gauss = (() => {
  let s = 12345;
  const u = () => { // mulberry32: evenly spread in pairs too
    s = (s + 0x6d2b79f5) | 0;
    let v = Math.imul(s ^ (s >>> 15), 1 | s);
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
    return (((v ^ (v >>> 14)) >>> 0) + 0.5) / 4294967296;
  };
  return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
})();
const parts = Array.from({ length: 800 }, () => ({ x: 0, p: 0, t: 0, e: 0 }));
const fours = (f) => { // f(particle, its x, p, t and e numbers)
  for (let i = 0; i < parts.length; i += 4) {
    const x = gauss(), p = gauss(), t = gauss(), e = gauss();
    for (let k = 0; k < 4; k++) { const a = k & 1 ? -1 : 1, b = k & 2 ? -1 : 1; f(parts[i + k], a * x, a * p, b * t, b * e); }
  }
};
let tracked = 0; // up to when (performance.now)
function inject(kick, late, at) {
  fours((q, x, p, t, e) => Object.assign(q, { x: x + kick, p, t: t + late, e }));
  tracked = at;
}
inject(0, 0, performance.now());
// Bring them up to now, in steps of 20 ms at most, in the frame turning with the tune. There a
// particle's phase slips by its amplitude detuning and, through the chromaticity, by D = Q′σδ/Qs
// times how far its arrival time has moved. Radiation damps both oscillations, and its quanta keep
// the beam its size.
function track(now, r, P) {
  const seconds = Math.min(20, Math.max(0, now - tracked) / 1000), steps = Math.ceil(seconds / 0.02), dt = seconds / steps;
  tracked = now;
  const keep = Math.exp(-dt / P.damping), keep2 = keep * keep, nx = Math.sqrt(1 - keep2), nt = Math.sqrt(1 - keep2 * keep2);
  const phi = 2 * Math.PI * r.fsyn * dt, cs = Math.cos(phi), sn = Math.sin(phi), detune = 2 * Math.PI * r.mu * r.frev * dt;
  for (let s = 0; s < steps; s++) fours((q, gx, gp, gt, ge) => {
    const t = keep2 * (q.t * cs + q.e * sn) + nt * gt, e = keep2 * (q.e * cs - q.t * sn) + nt * ge;
    const a = detune * (q.x * q.x + q.p * q.p) + r.D * (t - q.t), c = Math.cos(a), d = Math.sin(a);
    const x = keep * (q.x * c - q.p * d) + nx * gx, p = keep * (q.x * d + q.p * c) + nx * gp;
    q.x = x; q.p = p; q.t = t; q.e = e;
  });
}

const phaseHands = handles(shell, $('#phase'));
animate(() => {
  const { ctx, w, h } = fit($('#phase'));
  ctx.clearRect(0, 0, w, h);
  phaseHands.begin(ctx);
  const P = shell.P, r = model.ringOf(focus, P), N = (Math.max(0, performance.now() - injected) / 1000) * r.frev;
  const reach = phaseHands.steady('sigma', Math.max(kick, P.kick, 1) + 3.2), quiet = { color: css('--muted') };
  const F = frame(ctx, w, h, { equal: true, x: { lo: -reach, hi: reach, name: 'position x, in beam sizes', short: 'x', unit: 'σ', words: ['left', 'right'] }, y: { lo: -reach, hi: reach, name: 'angle x′, in the beam’s spread', short: 'x′', unit: 'σ′', words: ['heading left', 'heading right'] } });
  const cx = F.X(0), cy = F.Y(0), sc = F.X(1) - cx;
  ctx.strokeStyle = css('--grid');
  ctx.strokeStyle = css('--muted'); ctx.globalAlpha = 0.35;
  for (const rr of [1, 2, 3]) { ctx.beginPath(); ctx.arc(cx, cy, rr * sc, 0, 2 * Math.PI); ctx.stroke(); }
  ctx.globalAlpha = 1;
  track(performance.now(), r, P);
  let mx = 0, my = 0;
  ctx.fillStyle = css('--accent');
  ctx.globalAlpha = 0.75;
  for (const { x, p } of parts) {
    mx += x; my += p;
    ctx.fillRect(cx + x * sc - 1.5, cy - p * sc - 1.5, 3, 3);
  }
  ctx.globalAlpha = 1;
  mx /= parts.length; my /= parts.length;
  ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx + mx * sc, cy - my * sc, 7, 0, 2 * Math.PI); ctx.stroke(); ctx.lineWidth = 1;
  say(ctx, { basic: 'the middle of the bunch', advanced: 'centroid' }, cx + mx * sc, cy - my * sc - 13, { align: 'center', color: css('--accent-2') });
  if (injected > 0) say(ctx, { advanced: `turn ${Math.floor(N)}` }, F.box.l + 6, F.box.t + 13, quiet);
  say(ctx, { advanced: 'rings: 1, 2, 3 σ' }, F.box.r - 4, F.box.b - 6, { align: 'right', ...quiet });
  phaseHands.handle({ x: cx + P.kick * sc, y: cy, params: ['kick'], cursor: 'ew-resize', set: (x) => ({ kick: (x - cx) / sc }) }); // where the next bunch is kicked to
  F.read();
}, $('#phase'));

// The same particles from the side: where each is along the bunch, its head (the first to arrive) on
// the right, and its transverse place x in the frame turning with the tune, coloured by its energy.
// Chromaticity turns each particle's phase by D times how far its arrival time has moved, so half a
// synchrotron period after the kick, when each has crossed to the other end, the bunch is the wave
// kick·cos(2D t): none of its wobble lost, all of it cancelled. A whole period on it is straight again.
const sideHands = handles(shell, $('#side'));
animate(() => {
  const { ctx, w, h } = fit($('#side'));
  ctx.clearRect(0, 0, w, h);
  sideHands.begin(ctx);
  const P = shell.P, r = model.ringOf(focus, P), now = performance.now();
  track(now, r, P);
  // (the head arrives first: later is to the left)
  const reach = sideHands.steady('sigma', Math.max(kick, P.kick, 1) + 3);
  const F = frame(ctx, w, h, { x: { lo: 4.3, hi: -4.3, name: 'arrival, late (+) or early (−), in bunch lengths', short: 'arrival', unit: 'σ_t', words: ['the tail', 'the head'] }, y: { lo: -reach, hi: reach, name: 'position x', unit: 'σ', words: ['left', 'right'] } });
  const cx = F.X(0), cy = F.Y(0), sy = cy - F.Y(1), sx = F.X(-1) - cx;
  ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.moveTo(F.box.l, cy); ctx.lineTo(F.box.r, cy); ctx.stroke();
  let mean = 0;
  const slices = Array.from({ length: 33 }, () => ({ n: 0, x: 0 })); // a quarter of a bunch length each, from −4 to 4
  ctx.globalAlpha = 0.85;
  for (const { x, t, e } of parts) {
    mean += x / parts.length;
    const s = slices[Math.round(4 * t) + 16];
    if (s) { s.n++; s.x += x; }
    const u = Math.max(-1, Math.min(1, e / 1.6)); // its energy, from 1.6 spreads below the bunch's to 1.6 above
    ctx.fillStyle = `hsl(${u < 0 ? 210 : 20} 90% ${(u < 0 ? 66 : 62) + 26 * (1 - Math.abs(u))}%)`;
    ctx.fillRect(cx - t * sx - 1.5, cy - x * sy - 1.5, 3, 3);
  }
  ctx.globalAlpha = 1;
  // each slice's middle along the bunch, over it and its neighbours, where there are enough to say
  ctx.strokeStyle = '#f0f0ec'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 1, on = false; i < 32; i++) {
    const three = [slices[i - 1], slices[i], slices[i + 1]], n = three.reduce((a, s) => a + s.n, 0);
    if (n < 24) { on = false; continue; }
    const X = cx - ((i - 16) / 4) * sx, Y = cy - (three.reduce((a, s) => a + s.x, 0) / n) * sy;
    if (on) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    on = true;
  }
  ctx.stroke();
  ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
  ctx.beginPath(); ctx.moveTo(F.box.l, cy - mean * sy); ctx.lineTo(F.box.r, cy - mean * sy); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
  say(ctx, { basic: 'dashed: what the pickup feels', advanced: 'dashed: the centroid ⟨x⟩' }, F.box.l + 6, F.box.t + 13, { color: css('--accent-2') });
  F.read();
  const since = ((now - injected) / 1000) * r.fsyn;
  $('#side-read').textContent = injected > 0 && since < 99.95 ? `${since.toFixed(1)} synchrotron periods` : '';
  sideHands.handle({ x: cx - P.phase * sx, y: cy - P.kick * sy, params: ['kick', 'phase'], set: (x, y) => ({ kick: (cy - y) / sy, phase: (cx - x) / sx }) }); // where the next bunch goes in
}, $('#side'));

const bpmTools = viewTools($('#bpm'), { span: { label: 'Shown', options: { n100: '100 turns', s2: '2 s' }, value: 's2' } });
// The pickup's reading on every turn since the last note (the last two seconds of it), and the
// model's envelope ±|x̄|.
animate(() => {
  const { ctx, w, h } = fit($('#bpm'));
  ctx.clearRect(0, 0, w, h);
  const P = shell.P, r = model.ringOf(focus, P), now = Math.max(0, performance.now() - injected) / 1000;
  const turns = viewLevel() === 2 && bpmTools.span === 'n100', span = turns ? 100 / r.frev : 2, t0 = Math.max(0, now - span), most = 1.08 * Math.max(kick, 0.5);
  const F = frame(ctx, w, h, { x: { lo: turns ? Math.floor(t0 * r.frev) : t0, hi: turns ? Math.floor(t0 * r.frev) + 100 : t0 + span, name: turns ? 'turn' : 'time since the kick', short: 'time', unit: turns ? '' : 's', ...(turns ? { format: (v) => v.toFixed(0) } : {}), words: ['the kick', 'later'] }, y: { lo: -most, hi: most, name: 'mean position ⟨x⟩', short: '⟨x⟩', unit: 'σ', words: ['left', 'right'] } });
  const { l, r: right, t: top, b: floor } = F.box, cy = F.Y(0), sc = cy - F.Y(1), X = (t) => l + ((right - l) * (t - t0)) / span;
  ctx.strokeStyle = css('--grid');
  ctx.beginPath(); ctx.moveTo(l, cy); ctx.lineTo(right, cy); ctx.stroke();
  ctx.strokeStyle = css('--accent-2'); ctx.globalAlpha = 0.35; ctx.setLineDash([2, 4]);
  for (let k = Math.max(1, Math.ceil(t0 * r.fsyn)); k / r.fsyn < t0 + span; k++) { const x = X(k / r.fsyn); ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, floor); ctx.stroke(); } // synchrotron periods
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  if (!(kick > 0) || now > 60) { F.read(); return; }
  ctx.fillStyle = css('--accent-2'); ctx.globalAlpha = 0.18; ctx.beginPath();
  const cols = Math.max(2, Math.floor(w / 2)), env = [];
  for (let i = 0; i <= cols; i++) { const t = t0 + (span * i) / cols; env.push(t <= now ? model.centroid(t * r.frev, focus, P, kick).env : 0); }
  env.forEach((v, i) => { const x = l + ((right - l) * i) / cols; if (i) ctx.lineTo(x, cy - v * sc); else ctx.moveTo(x, cy - v * sc); });
  for (let i = cols; i >= 0; i--) ctx.lineTo(l + ((right - l) * i) / cols, cy + env[i] * sc);
  ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = css('--accent');
  const n0 = Math.ceil(t0 * r.frev), n1 = Math.floor(now * r.frev), step = Math.max(1, Math.floor((n1 - n0) / 4000));
  for (let n = n0; n <= n1; n += step) { const c = model.centroid(n, focus, P, kick); ctx.fillRect(X(n / r.frev) - 1, cy - c.x * sc - 1, 2, 2); }
  say(ctx, { basic: 'one dot for each time round', advanced: `dotted: synchrotron periods, ${(1000 / r.fsyn).toFixed(0)} ms` }, l + 6, top + 13, { color: css('--muted') });
  F.read();
}, $('#bpm'));

update();
