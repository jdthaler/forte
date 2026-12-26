// harpsichord-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './harpsichord-instrument.js';
import { KEY_LO, KEY_HI, ROWS, jackSpeed, isVirginal } from './harpsichord-params.js';
import { wasmModel } from './harpsichord-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();
const THICK = 0.45e-3; // m: the plectrum's thickness (as harpsichord-model.h has it), for the drawing
const t60 = (sigma) => Math.log(1000) / sigma;

const $ = (s) => document.querySelector(s);
const ROW_COL = { front: '#f4d39b', back: '#c98b5a', four: '#7cc8ff', lute: '#ff8fa3' };
const ROW_NAME = { front: 'front 8′', back: 'back 8′', four: '4′', lute: 'lute' };
// a virginal has one row, on its one choir
const rowName = (row) => (row === 'back' && isVirginal(shell.P) ? '8′' : ROW_NAME[row]);
const ALL_ROWS = () => (isVirginal(shell.P) ? ['back'] : ['front', 'back', 'four', 'lute']);
const WIRE_COL = { iron: '#9fb4c8', brass: '#d9a441', gut: '#e8d2a6' };
const spectro = new SpectrogramView($('#spectrogram'), { fLo: 30, fHi: 14000, dbTop: -30 });
let focus = 60, vel = 0.7, analyser = null, fft = null, sim = null, simT0 = 0, engineInfo = null, simTimer = 0, combState = null;

const shell = createShell({
  ...INSTRUMENT,
  base: 48,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => { analyser = a.analyser; spectro.setAnalyser(analyser); fft = new Float32Array(analyser.frequencyBinCount); },
  onNoteOn: (key, v) => { focus = key; vel = v; shell.keys.focus(key); engineInfo = null; update(); runSim(); },
  onParam: () => { update(); clearTimeout(simTimer); simTimer = setTimeout(runSim, 120); },
  onMessage: (m) => {
    // the engine's own release, for the row the slow-motion view shows
    const row = shownRow();
    if (m.type === 'pluck' && row && m.key === focus && m.choir === ROWS[row].string && m.lute === (row === 'lute')) engineInfo = m;
  },
});

// The row whose pluck the slow-motion view shows: the first one that plucks this key.
const shownRow = () => model.registration(shell.P).rows[0] || null;

// ---- the slow-motion pluck: the model's own pluck, offline --------------------------------
function runSim() {
  const row = shownRow();
  if (!row) { sim = null; $('#pluck-info').textContent = ''; $('#pluck-read').textContent = 'no row plucks on this manual: engage a register'; return; }
  const r = model.simulatePluck(focus, row, shell.P, { V: jackSpeed(vel), sec: 0.25, every: 2, until: 0.004 });
  sim = { ...r, row, V: jackSpeed(vel) };
  simT0 = performance.now() / 1000;
  const rel = r.rel, i0 = r.trace.F.findIndex((f) => f > 0);
  const tTouch = i0 >= 0 ? r.trace.t[i0] : 0;
  $('#pluck-key').textContent = noteName(focus);
  $('#pluck-read').textContent = `${rowName(row)} · jack ${(100 * sim.V).toFixed(0)} cm/s${rel ? ` · string let go ${(rel.u * 1e3).toFixed(2)} mm up` : ''}`;
  $('#pluck-info').innerHTML = rel
    ? [`<span>lets go after ${((r.released - tTouch) * 1000).toFixed(1)} ms</span>`, `<span>F = ${rel.F.toFixed(2)} N</span>`, `<span>string up ${(rel.u * 1e3).toFixed(2)} mm</span>`,
      `<span>plectrum bent ${(rel.w * 1e3).toFixed(2)} mm, ${(rel.theta * 180 / Math.PI).toFixed(0)}° at the string</span>`, `<span>slid ${((rel.s - r.pl.s0) * 1e3).toFixed(2)} mm to the tip</span>`,
      `<span>energy ${(r.st.energy() * 1e3).toFixed(2)} mJ</span>`].join('')
    : 'the plectrum did not let go';
}

// A hand on the jack lifts it, HAND_SLOW times slower than a key does, and its speed becomes the key's: ten times
// the speed lets the string go only 4 % (C6) to 23 % (C2) higher.
const HAND_SLOW = 25;
const pcv = $('#pluck');
const jackHands = handles(shell, pcv), pluckTools = viewTools(pcv, { play: { label: 'Slowed to', options: { s3: '3 s', s10: '10 s' } } });
let lift = null; // { y: the jack's height under the hand (m), at: when it last moved (s), v: how fast (m/s, as the jack) }
function liftTo(y) {
  const t = performance.now() / 1000, dt = lift ? t - lift.at : 0;
  const was = lift && dt < 0.5 ? lift : null, v = was && dt > 0 ? (HAND_SLOW * (y - was.y)) / dt : 0;
  lift = { y, at: t, v: was ? was.v + (v - was.v) * (1 - Math.exp(-dt / 0.06)) : 0 };
  if (!(lift.v > 0.01)) return null; // still, or on its way down
  vel = Math.min(1, Math.max(0.05, Math.log10(lift.v / jackSpeed(0))));
  return { velocity: vel };
}
animate(() => {
  const { ctx, w, h } = fit(pcv);
  ctx.clearRect(0, 0, w, h);
  jackHands.begin(ctx);
  const quiet = { color: css('--muted') };
  if (!sim) { say(ctx, { basic: 'play a key', advanced: 'play a key' }, 12, 18, quiet); return; }
  const tr = sim.trace, n = tr.t.length, T = tr.t[n - 1] - tr.t[0];
  // play the pluck over 3 s or more, hold 1 s, loop
  const play = viewLevel() === 2 ? +pluckTools.play.slice(1) : 3, hold = 1, ph = ((performance.now() / 1000 - simT0) % (play + hold)) / play;
  let k = Math.min(n - 1, Math.max(0, Math.floor(Math.min(1, ph) * (n - 1))));
  if (lift && performance.now() / 1000 - lift.at > 1.5) { lift = null; simT0 = performance.now() / 1000; }
  if (lift) { k = tr.y.findIndex((y) => y >= lift.y); if (k < 0) k = n - 1; }
  const pl = sim.pl, len = pl.len, d = sim.S.d;
  // layout: the scene on the left and the time plot on the right (wide), or stacked
  const wide = w > 1.5 * h, sceneW = wide ? Math.min(w * 0.5, h * 1.25) : w, sceneH = wide ? h : Math.max(40, h * 0.6);
  // geometry: z (along the plectrum) → x, height → y; 1 mm = s px
  // (a string plucked near its middle, as on a muselar, gives way further: the scene grows to hold it)
  let yTop = 0;
  for (let i = 0; i < n; i++) yTop = Math.max(yTop, tr.y[i], tr.u[i] + d);
  const zMin = -1.6e-3, zMax = len + 1.4e-3, yMin = -1.8e-3, yMax = Math.max(5.2e-3, yTop + 1.2e-3);
  const s = Math.min((sceneW - 20) / (zMax - zMin), (sceneH - 12) / (yMax - yMin));
  const ox = 10 + (sceneW - 20 - s * (zMax - zMin)) / 2;
  const X = (z) => ox + (z - zMin) * s, Y = (y) => 6 + (yMax - y) * s;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, sceneW, sceneH); ctx.clip(); // the scene stays in its own area
  // string rest level
  ctx.strokeStyle = css('--muted'); ctx.globalAlpha = 0.5; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(X(zMin), Y(0)); ctx.lineTo(X(zMax), Y(0)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  // jack and tongue (to the left of the plectrum's root)
  const yj = tr.y[k], F = tr.F[k], sC = tr.s[k];
  ctx.fillStyle = '#3a3226'; ctx.strokeStyle = '#6b5a40';
  ctx.fillRect(X(zMin), Y(yj + 3e-3), X(0) - X(zMin), Y(yj - 6e-3) - Y(yj + 3e-3));
  ctx.strokeRect(X(zMin) + 0.5, Y(yj + 3e-3) + 0.5, X(0) - X(zMin) - 1, Y(yj - 6e-3) - Y(yj + 3e-3) - 1);
  ctx.save(); ctx.translate(X(zMin) + 12, Y(yj - 1e-3)); ctx.rotate(-Math.PI / 2); say(ctx, { basic: 'jack', advanced: 'jack' }, 0, 0, quiet); ctx.restore();
  const grip = 1.6e-3; // the ring, this far over the plectrum's root
  jackHands.handle({
    x: (X(zMin) + X(0)) / 2, y: Y(yj + grip), params: ['velocity'], name: 'Jack', cursor: 'ns-resize', area: [X(zMin) - 6, 0, X(0) + 2, sceneH],
    set: (x, y) => liftTo(Math.min(tr.y[n - 1], Math.max(tr.y[0], yMax - (y - 6) / s - grip))),
  });
  // the plectrum, bent by F at s: a cubic up to s (deflection F c(s), slope F g(s)), straight beyond
  const ws = F * model.beamC(pl, sC), th = F * model.beamG(pl, sC), th2 = THICK;
  const defl = (z) => {
    if (F <= 0) return 0;
    if (z >= sC) return ws + th * (z - sC);
    const u = z / sC, a = 3 * ws - th * sC, b = th * sC - 2 * ws; // Hermite with w(0) = w'(0) = 0
    return a * u * u + b * u * u * u;
  };
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) { const z = (len * i) / 40; const y = yj - defl(z); if (i) ctx.lineTo(X(z), Y(y)); else ctx.moveTo(X(z), Y(y)); }
  for (let i = 40; i >= 0; i--) { const z = (len * i) / 40; const y = yj - defl(z) - th2 * (1 - 0.15 * (pl.tau || 0) * (z / len)); ctx.lineTo(X(z), Y(y)); }
  ctx.closePath(); ctx.fillStyle = sim.row === 'four' ? '#7cc8ff' : css('--accent'); ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
  say(ctx, { basic: pl.material === 'quill' ? 'a feather’s quill' : 'plastic plectrum', advanced: `${pl.material === 'quill' ? 'quill' : 'Delrin'} plectrum, ℓ = ${(len * 1e3).toFixed(1)} mm` }, X(0) + 4, sceneH - 4, quiet);
  scaleBar(ctx, sceneW - 76, wide ? 22 : 38, 1000 / s, 'mm', { want: 50 });
  // the string: a circle of its diameter (×1), at its height and sideways position
  const relI = sim.released !== null ? Math.round((sim.released - tr.t[0]) / (tr.t[1] - tr.t[0])) : n;
  const zS = k < relI ? tr.z[k] : pl.s0 + (tr.z[Math.max(0, relI - 1)] - pl.s0) * Math.exp(-(k - relI) / 6);
  const uS = tr.u[k], rS = Math.max(2.5, (d / 2) * s);
  ctx.fillStyle = WIRE_COL[sim.S.mat.name];
  ctx.beginPath(); ctx.arc(X(zS), Y(uS + d / 2), rS, 0, 2 * Math.PI); ctx.fill();
  say(ctx, { basic: 'string, end on', advanced: `${sim.S.mat.name} string, ${(d * 1e3).toFixed(2)} mm` }, Math.min(X(zS) + rS + 4, sceneW - (viewLevel() === 2 ? 118 : 92)), Y(uS + d / 2) - rS - 2);
  if (F > 0) { // the force on the string, as an arrow
    const a = Math.min(40, 14 * F);
    ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(zS), Y(uS) + 2); ctx.lineTo(X(zS), Y(uS) + 2 + a); ctx.stroke(); ctx.lineWidth = 1;
  }
  ctx.restore();
  // time plot: force (N) and string height (mm)
  const plotY0 = wide ? 14 : sceneH + 8, ph2 = h - plotY0;
  say(ctx, { basic: `${(play / Math.max(T, 1e-4)).toFixed(0)} times slower`, advanced: `${((tr.t[k] - tr.t[0]) * 1000).toFixed(1)} of ${(T * 1000).toFixed(1)} ms (${(play / Math.max(T, 1e-4)).toFixed(0)}× slower)` }, w - 8, 12, { align: 'right', ...quiet });
  if (ph2 > 20) {
    let Fm = 0.5, Um = 1e-3;
    for (let i = 0; i < n; i++) { Fm = Math.max(Fm, tr.F[i]); Um = Math.max(Um, Math.abs(tr.u[i])); }
    const left = wide ? Math.round(sceneW) : 0, uMm = (1000 * Um) / 0.9;
    const G = frame(ctx, w - left, ph2, { left, top: plotY0, x: { lo: 0, hi: 1000 * Math.max(T, 1e-6), name: 'time', unit: 'ms', words: ['the jack rises', 'later'] }, y: { lo: 0, hi: Fm / 0.9, name: 'force', unit: 'N', words: [null, 'push'] }, y2: viewLevel() === 2 ? { lo: -uMm, hi: uMm, name: 'string’s height', short: 'height', unit: 'mm' } : null });
    const { l: x0, r: x1, t: ceil, b: floor } = G.box, tX = (t) => G.X(1000 * (t - tr.t[0])), yF = G.Y, yU = (u) => (ceil + floor) / 2 - ((1000 * u) / uMm) * ((floor - ceil) / 2);
    ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < n; i++) { const X1 = tX(tr.t[i]), Y1 = yF(tr.F[i]); if (i) ctx.lineTo(X1, Y1); else ctx.moveTo(X1, Y1); }
    ctx.stroke();
    ctx.strokeStyle = '#9fb4c8'; ctx.beginPath();
    for (let i = 0; i < n; i++) { const X1 = tX(tr.t[i]), Y1 = yU(tr.u[i]); if (i) ctx.lineTo(X1, Y1); else ctx.moveTo(X1, Y1); }
    ctx.stroke(); ctx.lineWidth = 1;
    if (sim.released !== null) { ctx.strokeStyle = css('--muted'); ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(tX(sim.released), ceil); ctx.lineTo(tX(sim.released), floor); ctx.stroke(); ctx.setLineDash([]); say(ctx, { basic: 'it lets go', advanced: 'release' }, tX(sim.released) - 4, ceil + 12, { align: 'right', ...quiet }); }
    ctx.strokeStyle = css('--text'); ctx.beginPath(); ctx.moveTo(tX(tr.t[k]), ceil); ctx.lineTo(tX(tr.t[k]), floor); ctx.stroke();
    say(ctx, { basic: 'push of the plectrum', advanced: 'force' }, x0 + 4, ceil + 12, { color: css('--accent') });
    say(ctx, { basic: 'the string’s height', advanced: 'string’s height' }, x0 + 4, ceil + 26, { color: '#9fb4c8' });
    if (engineInfo) say(ctx, { advanced: `engine: ${engineInfo.F.toFixed(2)} N, ${(engineInfo.u * 1e3).toFixed(2)} mm` }, x1 - 4, floor - 4, { align: 'right', ...quiet });
    G.read();
  }
}, pcv);

// ---- the scale -----------------------------------------------------------------------------
const scv = $('#scale');
let scaleRows = [];
function update() {
  const P = shell.P, reg = model.registration(P);
  scaleRows = [];
  for (let m = KEY_LO; m <= KEY_HI; m++) {
    const e = model.stringDesign(m, 'back', P), f = model.stringDesign(m, 'four', P);
    scaleRows.push({ m, L8: e.L, L4: f.L, B8: e.B, B4: f.B, mat8: e.mat.name, mat4: f.mat.name, x: { front: model.pluckPoint(m, 'front', P), back: model.pluckPoint(m, 'back', P), four: model.pluckPoint(m, 'four', P), lute: model.pluckPoint(m, 'lute', P) } });
  }
  const S = model.stringDesign(focus, 'back', P), parts = model.stringPartials(S, P).partials;
  $('#scale-read').textContent = `${noteName(focus)} 8′: ${(S.L * 1000).toFixed(0)} mm ${S.mat.name} ⌀${(S.d * 1000).toFixed(2)} · ${S.T.toFixed(0)} N · B ${S.B.toExponential(1)} · T₆₀ ${t60(parts[0].sigma).toFixed(1)} s`;
  $('#scale-read').title = `${noteName(focus)}, back 8′ string: length, wire, tension (stress ${(S.stress / 1e9).toFixed(2)} GPa), inharmonicity, and its fundamental’s decay time`;
  combState = { reg, P };
  // the spectrogram's ticks: each plucking row's comb notches, at k·f₁/β
  const notches = [];
  for (const row of reg.rows) {
    const R = model.stringDesign(focus, ROWS[row].string, P), beta = model.pluckPoint(focus, row, P) / R.L, f1 = R.f0 / Math.sqrt(1 + R.B);
    for (let k = 1; (k * f1) / beta < 14000; k++) notches.push({ f: (k * f1) / beta, color: ROW_COL[row] });
  }
  spectro.set(S.f0, notches);
}
const scaleHands = handles(shell, scv), scaleTools = viewTools(scv, { show: { label: 'Show', options: { all: 'All', len: 'Lengths', pluck: 'Plucking', B: 'B' } } });
animate(() => {
  const { ctx, w, h } = fit(scv);
  ctx.clearRect(0, 0, w, h);
  scaleHands.begin(ctx);
  if (!scaleRows.length) return;
  const F = frame(ctx, w, h, {
    x: { lo: KEY_LO, hi: KEY_HI, name: 'key', words: ['low notes', 'high notes'], ticks: Array.from({ length: Math.floor((KEY_HI - 36) / 12) + 1 }, (_, i) => 36 + 12 * i), format: noteName },
    y: { lo: 0.4, hi: 250, scale: 'log', name: 'from the nut', unit: 'cm', words: ['short', 'long'], ticks: [1, 3, 10, 30, 100], format: String },
    y2: viewLevel() === 2 ? { lo: 1e-6, hi: 2e-3, scale: 'log', name: 'inharmonicity B', ticks: [1e-5, 1e-4, 1e-3], format: (B) => `10${{ '-5': '⁻⁵', '-4': '⁻⁴', '-3': '⁻³' }[Math.round(Math.log10(B))]}` } : null });
  const { X, box: { t: y0, b: y1 } } = F, Y = (L) => F.Y(100 * L), YB = (B) => y1 - ((Math.log(B) - Math.log(1e-6)) / Math.log(2e3)) * (y1 - y0);
  const shows = (what) => viewLevel() !== 2 || ['all', what].includes(scaleTools.show);
  // strings, coloured by what they are made of (a virginal has no 4′)
  const virginal = isVirginal(shell.P);
  if (shows('len')) for (const [key, mk, w2] of virginal ? [['L8', 'mat8', 3]] : [['L8', 'mat8', 3], ['L4', 'mat4', 2]]) {
    for (let i = 1; i < scaleRows.length; i++) {
      const a = scaleRows[i - 1], b = scaleRows[i];
      ctx.strokeStyle = WIRE_COL[b[mk]]; ctx.lineWidth = w2;
      ctx.beginPath(); ctx.moveTo(X(a.m), Y(a[key])); ctx.lineTo(X(b.m), Y(b[key])); ctx.stroke();
    }
  }
  ctx.lineWidth = 1;
  if (shows('len')) { say(ctx, { basic: 'how long the strings are', advanced: '8′' }, X(KEY_LO) + 4, Y(scaleRows[0].L8) + (viewLevel() === 1 ? 15 : -5), { color: css('--muted') }); if (!virginal) say(ctx, { advanced: '4′' }, X(KEY_LO) + 4, Y(scaleRows[0].L4) + 12, { color: css('--muted') }); }
  // plucking points (distance from the nut): engaged rows bold
  const rows = combState ? combState.reg.rows : [];
  if (shows('pluck')) for (const row of ALL_ROWS()) {
    ctx.strokeStyle = ROW_COL[row]; ctx.globalAlpha = rows.includes(row) ? 1 : 0.35; ctx.setLineDash(rows.includes(row) ? [] : [2, 3]);
    ctx.beginPath();
    scaleRows.forEach((r, i) => { const y = Y(r.x[row]); if (i) ctx.lineTo(X(r.m), y); else ctx.moveTo(X(r.m), y); });
    ctx.stroke();
  }
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  // name each row's curve where they do not collide
  for (const [row, at, dy] of [['front', 0.18, 11], ['back', 0.3, -3], ['four', 0.62, -3], ['lute', 0.3, -3]].filter(([r]) => shows('pluck') && ALL_ROWS().includes(r))) {
    const r = scaleRows[Math.round((scaleRows.length - 1) * at)];
    if (viewLevel() === 2 || row === 'front' || virginal) say(ctx, { basic: 'where each is plucked', advanced: rowName(row) }, X(r.m) + 2, Y(r.x[row]) + dy, { color: ROW_COL[row] });
  }
  ctx.globalAlpha = 1;
  // each row's plucking point is set at c² (a virginal's line of jacks as a whole)
  const at = scaleRows.find((r) => r.m === 72), metres = (y) => F.unY(y) / 100;
  if (at && shows('pluck')) for (const row of ALL_ROWS()) {
    const id = virginal ? 'jackLine' : { front: 'xFront', back: 'xBack', four: 'xFour', lute: 'xLute' }[row];
    if (rows.includes(row) || !rows.length) scaleHands.handle({ x: X(72), y: Y(at.x[row]), params: [id], cursor: 'ns-resize', set: (x, y) => ({ [id]: metres(y) * 1000 - (virginal ? at.x[row] * 1000 - shell.P.jackLine : 0) }) });
  }
  // inharmonicity
  ctx.strokeStyle = '#d8a0ff';
  if (viewLevel() !== 1 && shows('B')) for (const k of virginal ? ['B8'] : ['B8', 'B4']) { ctx.setLineDash(k === 'B4' ? [3, 3] : []); ctx.beginPath(); scaleRows.forEach((r, i) => { const y = YB(r[k]); if (i) ctx.lineTo(X(r.m), y); else ctx.moveTo(X(r.m), y); }); ctx.stroke(); }
  ctx.setLineDash([]);
  // focus key
  ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(X(focus), y0); ctx.lineTo(X(focus), y1); ctx.stroke(); ctx.globalAlpha = 1;
  F.read(({ x, y, y2 }) => `${noteName(Math.round(x))} · ${y.toPrecision(3)} cm · B ${y2.toExponential(1)}`);
}, scv);

// ---- the comb and the live spectrum -----------------------------------------------------
const ccv = $('#comb'), combTools = viewTools(ccv, { freq: { label: 'Frequency', options: { log: 'Log', linear: 'Linear' } } }, { hold: true });
animate(() => {
  const { ctx, w, h } = fit(ccv);
  ctx.clearRect(0, 0, w, h);
  const fLo = 30, fHi = 14000, dbTop = 0, dbRange = 90, adv = viewLevel() === 2;
  const F = frame(ctx, w, h, { x: { lo: fLo, hi: fHi, ...(adv && combTools.freq === 'linear' ? {} : { scale: 'log' }), name: 'frequency', unit: 'Hz', words: ['low notes', 'high notes'] }, y: { lo: dbTop - dbRange - 20, hi: dbTop - 20, name: 'level', unit: 'dB of full scale', words: ['quiet', 'loud'] } });
  const { X, box: { r: right, t: padT } } = F, Y = (d) => F.Y(d - 20); // (the plot's top is 20 dB under full scale)
  // live output
  let livePk = -200;
  if (analyser) {
    if (!(adv && combTools.held)) analyser.getFloatFrequencyData(fft);
    const fs = analyser.context.sampleRate, N = fft.length;
    ctx.beginPath();
    let started = false;
    for (let i = 1; i < N; i++) {
      const f = (i * fs) / (2 * N);
      if (f < fLo || f > fHi) continue;
      const d = Math.max(dbTop - dbRange, Math.min(dbTop, fft[i] + 20));
      if (fft[i] + 20 > livePk) livePk = fft[i] + 20;
      if (started) ctx.lineTo(X(f), Y(d)); else { ctx.moveTo(X(f), Y(d)); started = true; }
    }
    ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.45; ctx.stroke(); ctx.globalAlpha = 1;
  }
  F.read();
  if (!combState) return;
  const { reg, P } = combState, top = livePk > -80 ? Math.min(-3, livePk) : -12;
  let yLab = padT + 12;
  for (const row of reg.rows) {
    const ch = ROWS[row].string, S = model.stringDesign(focus, ch, P), x = model.pluckPoint(focus, row, P), beta = x / S.L;
    // stems: partial n's bridge force ∝ sin(nπβ)/n (the stiffness cancels: bₙ φₙ(x)/ωₙ² ∝ sin(kₙx)/kₙ)
    const k1 = Math.PI / S.L, col = ROW_COL[row];
    ctx.strokeStyle = col; ctx.lineWidth = 2;
    for (let n = 1; n <= 120; n++) {
      const kn = n * k1, f = Math.sqrt((S.T * kn * kn + S.EI * kn ** 4) / S.mu) / (2 * Math.PI);
      if (f > fHi) break;
      const a = Math.abs(Math.sin(kn * x)) / n, db = top + 20 * Math.log10(a / Math.max(1e-9, Math.abs(Math.sin(k1 * x))) + 1e-9);
      if (db < dbTop - dbRange) continue;
      ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(X(f), Y(dbTop - dbRange)); ctx.lineTo(X(f), Y(db)); ctx.stroke();
    }
    // the comb's envelope |sin(πβf/f₁)| f₁/f
    ctx.lineWidth = 1; ctx.setLineDash([4, 3]); ctx.globalAlpha = 0.9; ctx.beginPath();
    const f1 = S.f0 / Math.sqrt(1 + S.B);
    for (let i = 0; i <= 400; i++) {
      const f = fLo * (fHi / fLo) ** (i / 400), u = f / f1;
      const a = Math.abs(Math.sin(Math.PI * beta * u)) / Math.max(u, 1e-3), db = Math.max(dbTop - dbRange, top + 20 * Math.log10(a / Math.abs(Math.sin(Math.PI * beta)) + 1e-9));
      if (i) ctx.lineTo(X(f), Y(db)); else ctx.moveTo(X(f), Y(db));
    }
    ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    say(ctx, { basic: row === reg.rows[0] ? 'dashed: it dips at the tones a pluck there misses' : null, advanced: `${rowName(row)}: β = x/L = ${beta.toFixed(3)} (1/${(1 / beta).toFixed(1)}), notches at ${(f1 / beta).toFixed(0)} Hz × k` }, right - 4, yLab, { align: 'right', color: col });
    yLab += 14;
  }
}, ccv);

update();
runSim();
