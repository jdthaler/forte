// glass-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, number, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './glass-instrument.js';
import { wasmModel, MIC, TRACE } from './glass-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const phys = await wasmModel();

const $ = (s) => document.querySelector(s);
const TAU = 2 * Math.PI;
const spectrum = new SpectrumView($('#spectrum'), { fLo: 80, fHi: 16000 });
new SpectrogramView($('#spectrogram'), { spectrum });
let focus = 69, model = null, state = null, zoomA = null;
const famColor = (n) => css(`--n${Math.min(n, 6)}`);

const shell = createShell({
  ...INSTRUMENT,
  base: 60,
  arrows: { param: 'press', step: 0.5 },
  holdHint: { ms: 400, text: 'Hold the key: a glass sings only while the finger stays on its rim, and takes about half a second to speak.' },
  onAudio: (a) => {
    spectrum.setAnalyser(a.analyser);
    zoomA = a.ctx.createAnalyser(); zoomA.fftSize = 16384; // the doublet zoom's own ear (closeTo)
    a.node.connect(zoomA);
  },
  onMessage: (m) => { if (m.type === 'state') state = m; },
  onNoteOn: (key) => { focus = key; shell.keys.focus(key); update(); },
  onParam: () => update(),
});

// ---- model-side numbers for the focused bowl ----------------------------------
function update() {
  const P = shell.P;
  model = phys.bowl(focus, P);
  const m2 = model.modes[0];
  spectrum.set(0, model.modes.flatMap((m) => [m.f1, m.f2].map((f) => ({ f, color: famColor(m.n), alpha: 0.35 + 0.6 * Math.min(1, m.rad / m2.rad / 30) }))));
  $('#focus-name').textContent = noteName(focus);
  $('#focus-name-2').textContent = noteName(focus);
  $('#modes').innerHTML = '<tr><th>family</th><th>f (Hz)</th><th>ratio</th><th>ring</th><th>split (Hz)</th><th>Bryan B</th><th>T60 (s)</th><th>radiation</th><th>water</th></tr>'
    + model.modes.map((m) => `<tr><td><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${famColor(m.n)};margin-right:6px"></i>(${m.n},0)</td>`
      + `<td>${m.f.toFixed(1)}</td><td>${(m.f / m2.f).toFixed(3)}</td><td>${phys.ringRatio(m.n).toFixed(3)}</td><td>${(m.f2 - m.f1).toFixed(2)}</td>`
      + `<td>${m.bryan.toFixed(3)}</td><td>${(6.91 / m.sigma).toFixed(1)}</td><td>${(20 * Math.log10(m.rad / m2.rad)).toFixed(0)} dB</td>`
      + `<td>${m.load > 1e-6 ? `${(1200 * Math.log2(m.f / m.fEmpty)).toFixed(0)} ¢` : '–'}</td></tr>`).join('');
  info();
}

function info() {
  const P = shell.P, b = model, m2 = b.modes[0];
  const Nc = phys.speakingThreshold(focus, P, b), V = phys.rimSpeed(focus, P.speed);
  const Nnow = state && state.key === focus && state.touch ? state.N : null;
  const rows = [
    ['bowl', `${(200 * b.a / 2.54).toFixed(2)} in across · wall ${(b.h * 1e3).toFixed(2)} mm · ${(b.mass * 1e3).toFixed(0)} g`],
    ['rim speed', `${(V * 100).toFixed(1)} cm/s at ${P.speed.toFixed(2)} rev/s`],
    ['speaks above', Number.isFinite(Nc) ? `${Nc.toFixed(2)} N of finger force` : 'never (friction does not weaken)'],
    ['finger now', Nnow !== null ? `${Nnow.toFixed(2)} N · ${(Nnow / Nc).toFixed(1)} × threshold` : `${(phys.regulation(focus) * P.press * (0.6 + 0.8 * P.velocity)).toFixed(2)} N for the computer keys`],
    ['pattern drift', `(1 − B)Ω: the free (2,0) pattern turns at ${((1 - m2.bryan) * P.speed).toFixed(2)} rev/s`],
    ['warble', `${(4 * P.speed).toFixed(1)} Hz, ±${((m2.f2 - m2.f1) / 2).toFixed(2)} Hz (the doublet passing under the finger)`],
    ['lab coupling', `γ = n(1 − B)Ω = ${phys.transport(m2, P.speed).toFixed(1)} s⁻¹`],
  ];
  $('#info').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

// ---- views -----------------------------------------------------------------------
// The rim, looking along the spindle: radial displacement of every family, played
// back in slow motion from the engine's modal state (complex amplitude A = q − i q̇/ω).
// Each view has its own loop and skips drawing while its card is hidden.
let strobe = 0, lastT = 0, infoT = 0;
const visible = (cv) => cv.offsetParent !== null;
const loop = (cv, draw) => animate((t) => { if (visible(cv)) draw(t); }, cv);
loop($('#bowl'), drawBowl);
loop($('#contact'), drawContact);
loop($('#zoom'), drawZoom);
animate((t) => {
  const dt = Math.min(0.1, (t - lastT) / 1000); lastT = t; strobe += dt * TAU * 0.8;
  if (t - infoT > 250 && visible($('#info'))) { infoT = t; if (model) info(); }
});

function drawBowl() {
  const { ctx, w, h } = fit($('#bowl'));
  ctx.clearRect(0, 0, w, h);
  if (!model) return;
  const cx = w / 2, cy = h / 2 + 6, R = Math.max(4, Math.min(w, h) * 0.34);
  const st = state && state.key === focus ? state : null, th = st ? st.theta : 0;
  const amps = [];
  let peak = 0;
  if (st) {
    for (let j = 0; j < st.nm; j++) {
      const m = model.modes[j], wv = TAU * m.f, fs = shell.audio ? shell.audio.ctx.sampleRate : 48000;
      const qc = st.q[4 * j], qs = st.q[4 * j + 1], vc = (qc - st.q[4 * j + 2]) * fs, vs = (qs - st.q[4 * j + 3]) * fs;
      amps.push({ m, cr: qc, ci: -vc / wv, sr: qs, si: -vs / wv });
      peak = Math.max(peak, m.n * Math.hypot(qc, vc / wv, qs, vs / wv));
    }
  }
  const scale = peak > 1e-9 ? (0.16 * R) / peak : 0, exaggerate = (scale * model.a) / R; // (px per metre of the rim's motion, over px per metre of the bowl)
  $('#bowl-scale').textContent = peak > 1e-9 ? `rim moves ±${number(peak * 1e6, 1)} µm` : '';
  // glass outline (deformed) — angles measured clockwise from the top (the finger)
  const P = (phi, r) => [cx + r * Math.sin(phi), cy - r * Math.cos(phi)];
  const radial = (phi) => {
    let wsum = 0;
    for (const a of amps) {
      const x = a.m.n * (phi - th - a.m.psi), c = Math.cos(x), s = Math.sin(x), cs = Math.cos(strobe), sn = Math.sin(strobe);
      wsum += -a.m.n * ((a.cr * cs - a.ci * sn) * c + (a.sr * cs - a.si * sn) * s);
    }
    return wsum;
  };
  ctx.lineWidth = 2; ctx.strokeStyle = css('--accent'); ctx.fillStyle = 'rgba(159,231,255,0.06)';
  ctx.beginPath();
  for (let i = 0; i <= 240; i++) { const phi = (i / 240) * TAU, [x, y] = P(phi, R + scale * radial(phi)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1;
  // undeformed rim, ticks that turn with the glass, and the irregularity axes of (2,0)
  ctx.strokeStyle = css('--grid'); ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = css('--muted');
  for (let i = 0; i < 24; i++) { const phi = th + (i * TAU) / 24, [x1, y1] = P(phi, R * 0.86), [x2, y2] = P(phi, R * (i % 6 ? 0.9 : 0.8)); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  const m2 = model.modes[0];
  ctx.fillStyle = css('--accent-2');
  for (let i = 0; i < 4; i++) { const [x, y] = P(th + m2.psi + (i * Math.PI) / 2, R * 0.72); ctx.beginPath(); ctx.arc(x, y, 3.5, 0, TAU); ctx.fill(); }
  // spin arrow
  ctx.strokeStyle = css('--muted'); ctx.beginPath(); ctx.arc(cx, cy, R * 0.45, -Math.PI / 2 + 0.3, -Math.PI / 2 + 1.4); ctx.stroke();
  const [ax, ay] = P(1.4, R * 0.45); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - 7, ay - 2); ctx.lineTo(ax - 2, ay - 7); ctx.closePath(); ctx.fillStyle = css('--muted'); ctx.fill();
  const mid = { align: 'center', color: css('--muted') };
  say(ctx, { basic: 'turning', advanced: `${(st ? st.rot : shell.P.speed).toFixed(2)} rev/s` }, cx, cy + 4, mid);
  scaleBar(ctx, 8, h - 6, (100 * model.a) / R, 'cm', { want: 0.6 * R });
  if (viewLevel() === 2) say(ctx, { advanced: `rim’s motion ${number(exaggerate, 0)}× larger` }, w - 6, h - 6, { align: 'right', color: css('--muted') });
  // finger at the top: green while stuck to the glass
  const stuck = st && st.touch && st.trS[TRACE - 1] === 0;
  const [fx, fy] = P(0, R + 16);
  ctx.fillStyle = st && st.touch ? (stuck ? '#7ddc9a' : css('--accent-2')) : css('--grid');
  ctx.beginPath(); ctx.ellipse(fx, fy - 6, 9, 15, 0, 0, TAU); ctx.fill();
  say(ctx, { basic: st && st.touch ? (stuck ? 'the finger sticks' : 'the finger slips') : 'the finger', advanced: st && st.touch ? (stuck ? 'finger, stuck' : 'finger, slipping') : 'finger' }, fx - 15, fy - 4, { align: 'right', color: css('--muted') });
  // the two microphones
  MIC.forEach((a, i) => { const [x, y] = P(a, R + 30); ctx.fillStyle = css('--text'); ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); say(ctx, { basic: i ? 'right ear' : 'left ear', advanced: i ? 'R mic' : 'L mic' }, x + (Math.sin(a) < 0 ? -7 : 7), y + 4, { align: Math.sin(a) < 0 ? 'right' : 'left', color: css('--muted') }); });
}

// The whole instrument, from where its player sits: the bowls nested on the spindle, the biggest at the left,
// each brim standing out of the next bigger bowl and turning away over the top. Franklin's colours
// (his letter to Beccaria, 1762): the seven prismatic ones for the naturals, white for the semitones.
const PAINT = { 0: '226 62 52', 2: '238 138 44', 4: '240 212 70', 5: '70 176 90', 7: '62 126 226', 9: '92 84 200', 11: '164 84 196' };
const nestHands = handles(shell, $('#nest')), diameters = new Map(); // key → its bowl's diameter, m (the same whatever the settings)
const diameter = (key) => { if (!diameters.has(key)) diameters.set(key, 2 * phys.bowl(key, shell.P).a); return diameters.get(key); };
let turned = 0, nestT = 0; // the spindle's angle, rad
loop($('#nest'), (t) => {
  const { ctx, w, h } = fit($('#nest'));
  ctx.clearRect(0, 0, w, h);
  nestHands.begin(ctx);
  const P = shell.P, [lo, hi] = P.fullRange ? INSTRUMENT.range : INSTRUMENT.compass.keys, n = hi - lo + 1;
  turned = (turned + TAU * (state ? state.rot : P.speed) * Math.min(0.1, (t - nestT) / 1000)) % TAU; nestT = t;
  const cy = h / 2 - 6, sy = (h - 34) / diameter(lo), pad = 14, lean = 0.07; // lean: how far round the bowls' mouths are seen
  const s = (w - 2 * pad - lean * diameter(lo) * sy / 2) / n, x0 = pad + (lean * diameter(lo) * sy) / 2;
  const bowls = Array.from({ length: n }, (_, i) => ({ key: lo + i, x: x0 + (i + 1) * s, a: (diameter(lo + i) * sy) / 2 }));
  const sounding = new Map((state?.bowls ?? []).map((b) => [b.key, b]));
  // the near side of a brim (its left, as the mouths face a little toward us), at height y from the spindle
  const near = (b, y) => b.x - lean * b.a * Math.sqrt(Math.max(0, 1 - (y / b.a) ** 2));
  ctx.fillStyle = '#8d8f96'; ctx.fillRect(2, cy - 5, w - 4, 10); // the spindle
  const glow = (b) => { const o = sounding.get(b.key); return o ? Math.max(0, Math.min(1, (20 * Math.log10(o.peak + 1e-9) + 50) / 44)) : 0; };
  for (const b of bowls) { // from the biggest, each inside the last
    const paint = PAINT[b.key % 12] ?? '232 236 240', lit = glow(b), g = ctx.createLinearGradient(0, cy - b.a, 0, cy + b.a);
    ctx.beginPath(); ctx.ellipse(b.x - s, cy, lean * b.a, b.a, 0, Math.PI / 2, 1.5 * Math.PI); ctx.lineTo(b.x, cy - b.a); ctx.ellipse(b.x, cy, lean * b.a, b.a, 0, -Math.PI / 2, Math.PI / 2); ctx.closePath();
    ctx.fillStyle = '#10181d'; ctx.fill(); // (what is behind it)
    const deep = 0.3 + 0.7 * lit;
    g.addColorStop(0, `rgb(${paint} / ${0.55 * deep})`); g.addColorStop(0.3, `rgb(${paint} / ${deep})`); g.addColorStop(1, `rgb(${paint} / ${0.35 * deep})`);
    ctx.fillStyle = g; ctx.fill();
  }
  const last = bowls[n - 1]; // the smallest one's mouth
  ctx.fillStyle = 'rgb(8 12 15 / 0.6)'; ctx.beginPath(); ctx.ellipse(last.x, cy, lean * last.a, last.a, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8d8f96'; ctx.fillRect(last.x, cy - 2.5, w - 2 - last.x, 5);
  // the brims, and streaks along the glass that turn with it, up the near side and away over the top
  for (const b of bowls) {
    const lit = glow(b);
    ctx.strokeStyle = `rgb(225 245 255 / ${0.35 + 0.65 * lit})`; ctx.lineWidth = 1 + lit;
    ctx.beginPath(); ctx.ellipse(b.x, cy, lean * b.a, b.a, 0, Math.PI / 2, 1.5 * Math.PI); ctx.stroke();
  }
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgb(255 255 255 / 0.4)';
  for (let q = 0; q < 6; q++) {
    const phi = ((((q * TAU) / 6 - turned) % TAU) + TAU) % TAU; // from the top, toward us
    if (phi >= Math.PI) continue;
    ctx.beginPath();
    bowls.forEach((b, i) => { const y = -b.a * Math.cos(phi), x = near(b, y); if (i) ctx.lineTo(x, cy + y); else { ctx.moveTo(x - s, cy + y); ctx.lineTo(x, cy + y); } });
    ctx.stroke();
  }
  // the fingers, on the near side of the brims toward the top
  const tip = Math.max(3.5, Math.min(8, 0.6 * s));
  for (const b of bowls) if (sounding.get(b.key)?.touch) { const y = -0.7 * b.a; ctx.fillStyle = '#e8b894'; ctx.beginPath(); ctx.ellipse(near(b, y) - s / 2, cy + y + 1.3 * tip, tip, 2.1 * tip, 0, 0, TAU); ctx.fill(); }
  const quiet = { align: 'center', color: css('--muted') };
  scaleBar(ctx, w - 50, 0.22 * h, 100 / sy, 'cm', { want: 0.16 * h, vertical: true });
  for (const b of bowls) {
    if (b.key % 12 === 0) say(ctx, { basic: noteName(b.key), advanced: noteName(b.key) }, b.x - s / 2, h - 4, quiet);
    const x = b.x - 0.7 * lean * b.a;
    nestHands.note({ box: [x - s, cy - b.a, x, cy + b.a], key: b.key });
  }
  const at = sounding.has(focus) ? focus : null;
  $('#nest-read').textContent = at === null ? `${n} bowls` : `${noteName(at)}: ${(100 * diameter(at)).toFixed(0)} cm across`;
}, $('#nest'));

// Slip speed under the finger (glass minus skin), last TRACE samples.
const slipHands = handles(shell, $('#contact')), slipTools = viewTools($('#contact'), { span: { label: 'Time', options: { all: '21 ms', near: '5 ms' } } });
function drawContact() {
  const { ctx, w, h } = fit($('#contact'));
  ctx.clearRect(0, 0, w, h);
  slipHands.begin(ctx);
  const st = state && state.key === focus ? state : null;
  const V = phys.rimSpeed(focus, shell.P.speed);
  let vmax = 1.6 * V;
  if (st) for (let i = 0; i < TRACE; i++) vmax = Math.max(vmax, Math.abs(st.trS[i]) * 1.05);
  vmax = slipHands.steady('speed', vmax);
  const near = viewLevel() === 2 && slipTools.span === 'near', ms = near ? 5 : 21, step = 21 / (TRACE - 1), from = near ? Math.ceil(TRACE - 1 - ms / step) : 0;
  const F = frame(ctx, w, h, { x: { lo: -ms, hi: 0, name: 'time', unit: 'ms', words: ['earlier', 'now'] }, y: { lo: 0, hi: 100 * vmax, name: 'glass past the skin', short: 'slip speed', unit: 'cm/s', words: ['stuck', 'slipping'] } });
  const X = (i) => F.X((i - (TRACE - 1)) * step), Y = (v) => F.Y(100 * v), { l: padL, r: right, t: top, b: y0 } = F.box;
  ctx.strokeStyle = css('--muted'); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(padL, Y(V)); ctx.lineTo(right, Y(V)); ctx.stroke(); ctx.setLineDash([]);
  say(ctx, { basic: 'the glass’s own speed', advanced: `rim, V = ${number(100 * V, 1)} cm/s` }, padL + 5, Y(V) - 5);
  const speedRing = () => slipHands.handle({ x: right - 8, y: Y(V), params: ['speed'], cursor: 'ns-resize', set: (_, y) => ({ speed: (shell.P.speed * F.unY(y)) / 100 / V }) });
  if (!st || !st.touch) { $('#contact-read').textContent = 'finger lifted'; speedRing(); F.read(); return; }
  let sticks = 0;
  ctx.fillStyle = 'rgba(125,220,154,0.18)';
  for (let i = 0; i < TRACE; i++) if (st.trS[i] === 0) { sticks++; if (i >= from) ctx.fillRect(X(i) - 0.5, top, (right - padL) / (TRACE - from) + 1, y0 - top); }
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.5; ctx.beginPath();
  for (let i = from; i < TRACE; i++) { const x = X(i), y = Y(st.trS[i]); if (i > from) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  ctx.stroke(); ctx.lineWidth = 1;
  speedRing();
  F.read();
  $('#contact-read').textContent = `${st.N.toFixed(2)} N · stuck ${((100 * sticks) / TRACE).toFixed(0)} % of the time`;
}

// Narrow-band view around the (2,0) doublet: live long FFT and the model's lines.
const zoomHands = handles(shell, $('#zoom')), zoomTools = viewTools($('#zoom'), { from: { label: 'Frequency', options: { off: 'From the middle', hz: 'Hz' } }, window: { label: 'Window', options: { s1: '0.7 s', s3: '2.7 s' }, value: 's3', title: 'How long a stretch of sound the spectrum is taken from: a longer one tells closer lines apart' } });

// The sound close to one frequency, finer than an analyser's own transform can tell (0.7 s at the most): what is new
// in the sound since the last look is turned down by that frequency, averaged over blocks of samples, and kept for
// 2.7 s. The amplitude at any frequency near it is then a Fourier sum over the last of it, under a Hann window.
const BLOCK = 256, KEPT = 512, MATCH = 64;
const near = { f: 0, re: new Float64Array(KEPT), im: new Float64Array(KEPT), at: 0, sum: [0, 0], n: 0, angle: 0, heard: null, when: 0, wave: null };
function closeTo(f) {
  const fs = zoomA.context.sampleRate, size = zoomA.fftSize, wave = (near.wave ??= new Float32Array(size)), time = zoomA.context.currentTime;
  zoomA.getFloatTimeDomainData(wave);
  const fresh = near.f !== f;
  // where the last look ended: its last samples, found again about as far back as the clock says
  let from = -1;
  if (near.heard && !fresh) {
    const guess = size - MATCH - Math.round((time - near.when) * fs), same = (i) => { for (let k = 0; k < MATCH; k++) if (wave[i + k] !== near.heard[k]) return false; return true; };
    for (let d = 0; d <= 4096 && from < 0; d++) for (const i of [guess + d, guess - d]) if (i >= 0 && i + MATCH <= size && same(i)) { from = i + MATCH; break; }
  }
  if (from < 0) { near.f = f; near.re.fill(0); near.im.fill(0); near.sum = [0, 0]; near.n = 0; from = 0; } // a new note, or a gap: from the start
  const turn = (TAU * f) / fs, c = Math.cos(turn), s = Math.sin(turn);
  let x = Math.cos(near.angle), y = Math.sin(near.angle);
  for (let i = from; i < size; i++) {
    near.sum[0] += wave[i] * x; near.sum[1] -= wave[i] * y;
    [x, y] = [x * c - y * s, x * s + y * c];
    if (++near.n === BLOCK) { near.re[near.at] = near.sum[0] / BLOCK; near.im[near.at] = near.sum[1] / BLOCK; near.at = (near.at + 1) % KEPT; near.sum = [0, 0]; near.n = 0; }
  }
  near.angle = Math.atan2(y, x); near.heard = wave.slice(size - MATCH); near.when = time;
}
/** The amplitude at `off` Hz from that frequency, over the last `blocks` of it. */
function nearAmp(off, blocks) {
  const turn = (-TAU * off * BLOCK) / zoomA.context.sampleRate, c = Math.cos(turn), s = Math.sin(turn);
  let x = 1, y = 0, re = 0, im = 0, total = 0;
  for (let k = 0; k < blocks; k++) {
    const i = (near.at - blocks + k + KEPT) % KEPT, w = 0.5 - 0.5 * Math.cos((TAU * (k + 0.5)) / blocks);
    re += w * (near.re[i] * x - near.im[i] * y); im += w * (near.re[i] * y + near.im[i] * x); total += w;
    [x, y] = [x * c - y * s, x * s + y * c];
  }
  return (2 * Math.hypot(re, im)) / total;
}
function drawZoom() {
  const { ctx, w, h } = fit($('#zoom'));
  ctx.clearRect(0, 0, w, h);
  zoomHands.begin(ctx);
  if (!model) return;
  const m2 = model.modes[0], rot = shell.P.speed, lines = phys.freeLines(m2, rot);
  const span = zoomHands.steady('span', Math.max(4, 1.6 * Math.max(...lines.map((l) => Math.abs(l.f - m2.f))), 1.2 * (m2.f2 - m2.f1)));
  const off = viewLevel() < 2 || zoomTools.from === 'off', fLo = m2.f - span, fHi = m2.f + span;
  const F = frame(ctx, w, h, { x: { lo: off ? -span : fLo, hi: off ? span : fHi, name: off ? `frequency, from ${m2.f.toFixed(1)} Hz` : 'frequency', short: 'frequency', unit: 'Hz', format: (v) => (off && v > 0 ? `+${number(v)}` : off ? number(v) : v.toFixed(span > 5 ? 0 : 1)), words: ['a hair lower', 'a hair higher'] }, y: { lo: -90, hi: 0, name: 'level', unit: 'dB of full scale', words: ['quiet', 'loud'] } });
  const X = (f) => F.X(off ? f - m2.f : f), Y = (d) => F.Y(d), { l: padL, r: right, t: top, b: floor } = F.box;
  ctx.setLineDash([4, 3]); ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 1.5;
  for (const f of [m2.f1, m2.f2]) { ctx.beginPath(); ctx.moveTo(X(f), top); ctx.lineTo(X(f), floor); ctx.stroke(); }
  ctx.setLineDash([]); ctx.strokeStyle = css('--accent'); ctx.globalAlpha = 0.7;
  for (const l of lines) { ctx.globalAlpha = 0.1 + 0.8 * l.w; ctx.beginPath(); ctx.moveTo(X(l.f), top + 10); ctx.lineTo(X(l.f), floor); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.lineWidth = 1;
  if (zoomA) {
    closeTo(m2.f);
    const blocks = viewLevel() === 2 && zoomTools.window === 's1' ? 128 : KEPT;
    ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.8; ctx.beginPath();
    for (let px = padL; px <= right; px++) {
      const y = Y(Math.max(-90, Math.min(0, 20 * Math.log10(nearAmp(((2 * (px - padL)) / (right - padL) - 1) * span, blocks) + 1e-9))));
      if (px > padL) ctx.lineTo(px, y); else ctx.moveTo(px, y);
    }
    ctx.stroke(); ctx.globalAlpha = 1;
  }
  const pair = { color: css('--accent-2') };
  say(ctx, { basic: 'two notes, a hair apart', advanced: `split ${(m2.f2 - m2.f1).toFixed(2)} Hz` }, X(m2.f), floor - 8, { align: 'center', ...pair });
  // the upper member, pulled away from the note or back to it
  const perCent = shell.P.split > 0 ? (m2.f2 - m2.f1) / shell.P.split : (m2.f * Math.LN2) / 1200; // Hz of split per cent of it
  zoomHands.handle({ x: X(m2.f2), y: top + 14, params: ['split'], cursor: 'ew-resize', set: (x) => ({ split: (2 * (fLo + ((x - padL) * (fHi - fLo)) / (right - padL) - m2.f)) / perCent }) });
  $('#zoom-read').textContent = `split ${(m2.f2 - m2.f1).toFixed(2)} Hz · a free pattern sweeps past a fixed ear at ${(4 * (1 - m2.bryan) * rot).toFixed(2)} Hz`;
  F.read();
}

shell.keys.focus(focus);
update();
