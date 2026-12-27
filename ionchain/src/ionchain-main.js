// ionchain-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './ionchain-instrument.js';
import { wasmModel } from './ionchain-wasm.js';
import { tunedFreq } from '../../shared/tuning.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();
const { SLOW } = model;

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'), { fLo: 25, fHi: 16000 });
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 60, ions = null, ionsAt = 0, kickAt = -1e9, crystal = null;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'aniso', step: 0.25 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onMessage: (m) => { if (m.type === 'ions') { ions = m; ionsAt = performance.now(); } },
  onNoteOn: (key) => { focus = key; kickAt = performance.now(); shell.keys.focus?.(key); update(); },
  onParam: () => update(),
});

const live = () => (ions && ions.key === focus && performance.now() - ionsAt < 300 ? ions : null);
const fmtHz = (f) => (f >= 1e6 ? `${(f / 1e6).toFixed(2)} MHz` : f >= 1000 ? `${(f / 1000).toFixed(f >= 1e5 ? 0 : 1)} kHz` : `${f.toFixed(f < 10 ? 2 : 1)} Hz`);
const dB = (a) => 20 * Math.log10(Math.max(a, 1e-9));

// What each mode sounds like for the focused key: its frequency, and how loud the pulse and the
// electrodes make it (the kick through the pulse's spectrum, times what the two electrodes hear).
function heard(P) {
  const st = live(), f = st ? st.f : tunedFreq(P, focus);
  const tau = P.pulse * 1e-6;
  const modes = crystal.lam.map((l, m) => {
    const fm = f * Math.sqrt(l);
    const a = Math.abs(crystal.kick[m] * model.pulse(SLOW * fm, tau)) * Math.hypot(crystal.wl[m], crystal.wr[m]) * model.sounding(l);
    return { m, f: fm, ratio: Math.sqrt(l), a, axial: axialShare(m) > 0.5 };
  });
  const top = Math.max(1e-12, ...modes.map((x) => x.a));
  for (const x of modes) x.rel = x.a / top;
  return { f, modes, st };
}
// how much of mode m's motion is along the axis
function axialShare(m) {
  let s = 0;
  for (let j = 0; j < crystal.N; j++) s += crystal.B[2 * j + 1][m] ** 2;
  return s;
}

// The trap's radial pull ω_x/ω_z for the focused note: the wheel's, or the note's own where its
// Slide has moved its trap (the engine reports it in single precision). A note of another number of
// ions, still ringing as a preset changes it, says nothing of this crystal.
function pull(P) {
  const st = live();
  return st && st.z.length === P.ions && Math.abs(st.alpha - P.aniso) > 1e-5 * P.aniso ? st.alpha : P.aniso;
}
let pulled = NaN;

function update() {
  const P = shell.P;
  pulled = pull(P);
  crystal = model.modes(pulled === P.aniso ? P : { ...P, aniso: pulled });
  const { f, modes } = heard(P);
  $('#focus-name').textContent = noteName(focus);
  spectrum.set(f, modes.filter((x) => x.rel > 1e-3 && x.f < 16000).map((x) => ({ f: x.f, alpha: Math.max(0.15, Math.min(0.95, 0.95 + dB(x.rel) / 60)), color: x.axial ? undefined : css('--accent-2') })));
  info();
}

function info() {
  const P = shell.P, { f, modes, st } = heard(P), a = pulled;
  const fz = SLOW * f, ell = model.lengthScale(fz) * 1e6, ac = model.zigzagAlpha(crystal.N);
  const shown = modes.filter((x) => x.rel > 0.01).sort((a, b) => a.f - b.f);
  const rows = [
    ['trap', `${noteName(focus)} · ${fmtHz(f)} heard, a ⁴⁰Ca⁺ trap at ${fmtHz(fz)} along the axis and ${fmtHz(fz * a)} across it${a === P.aniso ? '' : ' (its own Slide)'}`],
    ['crystal', `${crystal.N === 1 ? 'one ion' : `${crystal.N} ions, ${crystal.zigzag ? 'a zigzag' : 'a line'} ${(2 * crystal.reach * ell).toFixed(1)} µm long`}; ℓ = ${ell.toFixed(2)} µm${crystal.N > 1 ? `, spacing ${(crystal.spacing * ell).toFixed(1)} µm` : ''}`],
    ['zigzag', crystal.N < 2 ? 'one ion has nothing to buckle' : `below ω_x = ${ac.toFixed(2)} ω_z (now ${a.toFixed(2)})`],
    ['heard', shown.length ? shown.map((x) => `×${x.ratio.toFixed(3)}${x.axial ? '' : ' (radial)'} ${dB(x.rel).toFixed(0)} dB`).join(' · ') : 'nothing: the electrodes hear none of the modes the pulse rings'],
  ];
  if (st) rows.push(['cooling', st.cooled ? 'on: the cooling laser slows the ions' : 'off while the key is held']);
  $('#info').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

// ---- views -----------------------------------------------------------------------
const visible = (cv) => cv.offsetParent !== null;
let infoT = 0, pullT = 0;
animate((t) => { if (t - infoT > 250 && visible($('#info'))) { infoT = t; info(); } });
// a note sliding its trap, or letting go of its slide: its crystal, a few times a second
animate((t) => { if (t - pullT > 120) { pullT = t; if (pull(shell.P) !== pulled) update(); } });

// The crystal, as a camera on the trap sees it: the ions glowing in the cooling light and moving as the
// last kick set them going, slowed until the eye can follow it (one turn of the trap in SLOW_TURN
// seconds), the electrodes beside them, and the laser's line flashing when a key is struck.
//
// The motion is the model's: each mode swings from the kick at its own √λ, so the push starts at the
// ions the beam hit and travels down the chain. How far each ion swings is what the engine reports
// (its RMS displacement), so each mode is scaled as the note's motion dies away: through the resistor
// at its own rate, and faster in the cooling light once the key is up. It is exaggerated to fit when
// the key is struck or its trap's radial pull changes, and by as much from then on.
const SLOW_TURN = 1.6;
let scale = 0, scaledFor = '', motion = null; // motion: { for, amp[m], t0, at }, the kick the view replays
// The modes' amplitudes just after the last kick, and their decay rates (1/s) with the key down
function kicked(c, f, P) {
  const tau = P.pulse * 1e-6;
  return c.lam.map((l, m) => (l > 1e-9 ? (c.kick[m] * model.pulse(SLOW * f * Math.sqrt(l), tau)) / Math.sqrt(l) : 0));
}
// how far off the axis the chain is at z: on the straight line between the ions either side (as the
// engine aims its beam, ionchain-model.cpp)
function chainAt(c, z) {
  if (!c.zigzag) return 0;
  let lo = -1, hi = -1;
  for (let j = 0; j < c.N; j++) {
    if (c.z[j] <= z + 1e-9 && (lo < 0 || c.z[j] > c.z[lo])) lo = j;
    if (c.z[j] >= z - 1e-9 && (hi < 0 || c.z[j] < c.z[hi])) hi = j;
  }
  if (lo < 0) lo = hi;
  if (hi < 0) hi = lo;
  const gap = c.z[hi] - c.z[lo];
  return c.x[lo] + (gap > 1e-9 ? ((c.x[hi] - c.x[lo]) * (z - c.z[lo])) / gap : 0);
}
const crystalHands = handles(shell, $('#crystal'));
animate((t) => {
  const cv = $('#crystal');
  if (!visible(cv) || !crystal) return;
  const { ctx, w, h } = fit(cv);
  crystalHands.begin(ctx);
  ctx.fillStyle = '#05040c'; ctx.fillRect(0, 0, w, h);
  const P = shell.P, st = live(), c = crystal;
  const R = P.distance * c.reach, phi = (P.side * Math.PI) / 180;
  const ex = R * Math.sin(phi), ez = R * Math.cos(phi);
  // fit the ions and, when they are near, the electrodes
  const spanZ = Math.max(c.reach, Math.min(Math.abs(ez), 2.2 * c.reach)) * 1.15, spanX = Math.max(c.reach * 0.35, Math.min(Math.abs(ex), 2.2 * c.reach) * 1.15, 0.6);
  const k = Math.min((w * 0.5) / spanZ, (h * 0.5) / spanX);
  const X = (z) => w / 2 + z * k, Y = (x) => h / 2 - x * k;
  const acc = css('--accent');
  // the trap's axis
  ctx.strokeStyle = 'rgba(160,140,255,0.18)'; ctx.setLineDash([4, 6]);
  ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke(); ctx.setLineDash([]);
  // the electrodes (where they fit)
  ctx.fillStyle = '#c9b46a';
  for (const s of [1, -1]) {
    const px = X(s * ez), py = Y(s * ex);
    if (px < -20 || px > w + 20 || py < -20 || py > h + 20) continue;
    const ang = Math.atan2(-(s * ex), s * ez);
    ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
    ctx.fillRect(0, -Math.min(h * 0.18, 40), 6, 2 * Math.min(h * 0.18, 40));
    ctx.restore();
  }
  // the laser pulse: a line through the chain at the beam's place and its angle, flashing as a key strikes
  // (faint between strikes: where it will pass, and its angle to take hold of)
  const since = (performance.now() - kickAt) / 1000;
  const th = (P.angle * Math.PI) / 180, zEnd = c.N > 1 ? Math.max(...c.z) : 0, zb = P.beam * zEnd, xb = chainAt(c, zb), L = 4 * Math.max(spanZ, spanX);
  ctx.strokeStyle = `rgba(150,110,255,${since < 0.35 ? 0.55 * (1 - since / 0.35) + 0.12 : 0.12})`;
  ctx.lineWidth = Math.max(2, P.waist * c.spacing * k * 2);
  ctx.beginPath(); ctx.moveTo(X(zb - L * Math.cos(th)), Y(xb - L * Math.sin(th))); ctx.lineTo(X(zb + L * Math.cos(th)), Y(xb + L * Math.sin(th))); ctx.stroke();
  ctx.lineWidth = 1;
  // (the ring that sets the angle: out along the pulse, as far as the picture has room for, which in a
  // narrow and tall one is less than its height would give; on the pulse's near side where the beam is at the edge)
  const EDGE = 12, way = X(zb) > w - EDGE - 50 ? -1 : 1, ux = way * Math.cos(th), uy = -way * Math.sin(th);
  const toEdge = (p, u, size) => (Math.abs(u) < 1e-6 ? Infinity : ((u > 0 ? size - EDGE : EDGE) - p) / u);
  const arm = Math.min(0.36 * h, toEdge(X(zb), ux, w), toEdge(Y(xb), uy, h));
  crystalHands.handle({ x: X(zb) + arm * ux, y: Y(xb) + arm * uy, params: ['angle'], set: (x, y) => ({ angle: (Math.atan2(way * (Y(xb) - y), way * (x - X(zb))) * 180) / Math.PI }) });
  if (zEnd > 0) crystalHands.handle({ x: X(zb), y: Y(xb), params: ['beam'], cursor: 'ew-resize', set: (x) => ({ beam: (x - w / 2) / k / zEnd }) });
  // the ions, where the slowed motion has them now, and faintly the track each is swinging over
  const zs = st?.z ?? [], xs = st?.x ?? [];
  const most = Math.max(1e-12, ...zs, ...xs);
  const fitFor = `${kickAt} ${st?.alpha}`;
  if (fitFor !== scaledFor) { scaledFor = fitFor; scale = 0; motion = null; }
  scale = Math.max(scale, most); // the exaggeration: the loudest ion's motion since then
  if (st && !motion) motion = { t0: performance.now(), a: kicked(c, st.f, P) };
  const at = new Float64Array(2 * c.N), rms = new Float64Array(2 * c.N); // x, z of each ion: now, and its swing's size
  if (st && motion) {
    const s = (performance.now() - motion.t0) / 1000, turn = (2 * Math.PI * s) / SLOW_TURN;
    for (let m = 0; m < c.M; m++) {
      const a = motion.a[m] * Math.exp(-c.sR[m] * s);
      if (!a) continue;
      const now = a * Math.sin(Math.sqrt(c.lam[m]) * turn);
      for (let d = 0; d < 2 * c.N; d++) { at[d] += c.B[d][m] * now; rms[d] += (c.B[d][m] * a) ** 2 / 2; }
    }
  }
  // the engine's own size for the motion, over the model's: the note's loudness, and what the cooling has taken
  let own = 0, mine = 0;
  for (let j = 0; j < c.N; j++) { own += (zs[j] ?? 0) ** 2 + (xs[j] ?? 0) ** 2; mine += rms[2 * j] + rms[2 * j + 1]; }
  const share = mine > 0 && scale > 0 ? Math.sqrt(own / mine) / scale : 0;
  const room = 0.2 * Math.min(c.N > 1 ? c.spacing : 1, 1);
  const r0 = Math.max(2.5, Math.min(9, 0.12 * c.spacing * k));
  const cooled = st?.cooled;
  for (let j = 0; j < c.N; j++) {
    const az = scale > 0 && zs[j] ? (room * zs[j]) / scale : 0, ax = scale > 0 && xs[j] ? (room * xs[j]) / scale : 0;
    // its track: as far as a steady swing of that size goes, √2 the RMS
    ctx.fillStyle = 'rgba(150,110,255,0.16)';
    ctx.beginPath(); ctx.ellipse(X(c.z[j]), Y(c.x[j]), r0 * 0.7 + Math.SQRT2 * az * k, r0 * 0.7 + Math.SQRT2 * ax * k, 0, 0, 2 * Math.PI); ctx.fill();
    const cx = X(c.z[j] + room * share * at[2 * j + 1]), cy = Y(c.x[j] + room * share * at[2 * j]);
    const rz = r0, rx = r0;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rz, rx) * 1.3);
    const bright = cooled ? 1 : 0.85;
    g.addColorStop(0, `rgba(235,225,255,${bright})`); g.addColorStop(0.35, acc); g.addColorStop(1, 'rgba(120,80,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, cy, rz * 1.3, rx * 1.3, 0, 0, 2 * Math.PI); ctx.fill();
  }
  const pale = { color: 'rgba(220,210,255,0.8)' }, ell = model.lengthScale(SLOW * (st ? st.f : tunedFreq(P, focus))) * 1e6; // µm
  const state = st ? (st.cooled ? 'cooling' : 'ringing') : '';
  say(ctx, { basic: `${c.N === 1 ? 'one atom, floating' : `${c.N} atoms, floating in a ${c.zigzag ? 'zigzag' : 'line'}`}${state === 'cooling' ? ': laser light is stilling them' : ''}`, advanced: `${c.N} ⁴⁰Ca⁺ ion${c.N > 1 ? 's' : ''} · ${c.zigzag ? 'zigzag' : 'line'}${state && ` · ${state}`} · ω_x = ${pulled.toFixed(2)} ω_z${st ? ` · motion slowed ${(SLOW * st.f * SLOW_TURN).toExponential(0).replace('e+', ' × 10^').replace(/\^(\d+)/, (_, n) => [...n].map((q) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[q]).join(''))} times, its size not to scale` : ''}` }, 8, 16, pale);
  say(ctx, { basic: 'the laser strikes here', advanced: `laser, ${P.angle.toFixed(0)}° to the axis` }, X(zb) + (X(zb) > w / 2 ? -10 : 10), Math.min(h - 26, Y(xb) + Math.max(26, r0 * 3)), { align: X(zb) > w / 2 ? 'right' : 'left', ...pale });
  scaleBar(ctx, w - 100, h - 10, ell / k, 'µm', { want: 80 });
}, $('#crystal'));

// The normal modes: each one's shape (the ions' displacements, swinging slowly), its frequency
// over the trap's, and how loud the pulse and the electrodes make it now.
const modeTools = viewTools($('#modes'), { unit: { label: 'Frequency', options: { ratio: '× the trap’s', hz: 'Heard', real: 'In the trap' } } });
animate((t) => {
  const cv = $('#modes');
  if (!visible(cv) || !crystal) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const P = shell.P, c = crystal, { modes } = heard(P);
  const list = modes.slice().sort((a, b) => a.f - b.f);
  const M = list.length, cols = Math.max(1, Math.round(Math.sqrt((M * w) / Math.max(h, 1) / 3))), rows = Math.ceil(M / cols);
  const cw = w / cols, ch = h / rows;
  const span = Math.max(c.reach, 0.6) * 1.25;
  const ink = css('--text'), muted = css('--muted'), acc = css('--accent'), acc2 = css('--accent-2'), grid = css('--grid');
  ctx.font = '10px "Forte Sans", system-ui, sans-serif';
  list.forEach((x, i) => {
    const ox = (i % cols) * cw, oy = Math.floor(i / cols) * ch;
    const k = Math.min((cw * 0.42) / span, (ch * 0.3) / Math.max(span * 0.4, 0.5));
    const X = (z) => ox + cw / 2 + z * k, Y = (r) => oy + ch * 0.58 - r * k;
    ctx.strokeStyle = grid; ctx.strokeRect(ox + 1, oy + 1, cw - 2, ch - 2);
    // its loudness: a bar along the bottom, 60 dB long
    const lv = Math.max(0, 1 + dB(x.rel) / 60);
    ctx.fillStyle = x.axial ? acc : acc2; ctx.globalAlpha = 0.5;
    ctx.fillRect(ox + 3, oy + ch - 5, (cw - 6) * lv, 3); ctx.globalAlpha = 1;
    // the ions, displaced along the mode, swinging at a slowed rate that keeps the ratios
    const ph = Math.sin((t / 1000) * 2 * Math.PI * 0.35 * x.ratio), amp = 0.35 * Math.max(c.spacing, 0.6);
    for (let j = 0; j < c.N; j++) {
      const dz = c.B[2 * j + 1][x.m] * amp * ph, dxr = c.B[2 * j][x.m] * amp * ph;
      ctx.fillStyle = lv > 0 ? acc : muted;
      ctx.beginPath(); ctx.arc(X(c.z[j] + dz), Y(c.x[j] + dxr), Math.max(1.5, Math.min(4, cw / 40)), 0, 2 * Math.PI); ctx.fill();
    }
    ctx.fillStyle = lv > 0 ? ink : muted; ctx.textAlign = 'left';
    const level = viewLevel() === 2;
    say(ctx, { advanced: modeTools.unit === 'hz' ? fmtHz(x.f) : modeTools.unit === 'real' ? fmtHz(SLOW * x.f) : `×${x.ratio.toFixed(3)}` }, ox + 4, oy + 12, { color: lv > 0 ? ink : muted });
    if (ch > 40 && cw > 90) say(ctx, { basic: x.axial ? 'along the line' : 'across it', advanced: x.axial ? 'axial' : 'radial' }, level ? ox + cw - 4 : ox + 4, oy + 12, { align: level ? 'right' : 'left', color: muted });
    if (level && ch > 60) say(ctx, { advanced: x.rel > 1e-3 ? `${dB(x.rel).toFixed(0).replace('-', '−')} dB` : 'silent' }, ox + cw - 4, oy + ch - 9, { align: 'right', color: muted });
  });
}, $('#modes'));

update();
