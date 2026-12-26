// clavier-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame as axes, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { strikeSpeed, STRENGTH, REST_GAP, PRESS_MAX } from './clavier-params.js';
import { INSTRUMENT } from './clavier-instrument.js';
import { wasmModel } from './clavier-wasm.js';
import { unfocus } from '../../shared/focus.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly; the
// slow motion runs the engine itself.
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const FS = 48000;
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum });
let focus = 60, focusVel = null, pressure = 0, bend = 0;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key, vel) => { focus = key; focusVel = vel; shell.keys.focus(key); update(); simulate(); },
  onSustain: () => simulate(), // Space puts the mute bar on the strings: show it in slow motion
  onParam: (id, v, P, p, dragging) => {
    update();
    if (!dragging && !['volume', 'room', 'gain', 'soft', 'medium', 'treble', 'brilliant', 'velocity'].includes(id)) simulate();
  },
  onPressure: (v, key) => { if (key === null || key === focus) pressure = v; showPress(); },
  onBend: (v) => { bend = Math.max(0, v); showPress(); },
});

const db = (x) => 20 * Math.log10(Math.max(Math.abs(x), 1e-6));

// ---------------------------------------------------------------------------
// The focus key: info, mode table, spectrum markers, pickup comb.

let M = null; // { S, modes, released, X }
// The released string's frequencies are a 100-DOF eigen-solve in the bass
// (~5 ms): keep them per key for the parameters they depend on.
const releasedCache = new Map();
function releasedOf(key, P) {
  const sig = [key, P.stiff, P.gap, P.tip, P.wrap].join();
  if (!releasedCache.has(sig)) {
    let fr = [];
    try { fr = model.releasedFreqs(key, P, 8); } catch { /* singular for odd settings: skip the markers */ }
    if (releasedCache.size > 256) releasedCache.clear();
    releasedCache.set(sig, fr);
  }
  return releasedCache.get(sig);
}
function update() {
  const P = shell.P, { S, modes } = model.keyModel(focus, P, FS), X = model.pickupX(focus, P), [gl, gu] = model.pickupMix(P.pickup);
  const pick = modes.map((m) => gl * model.pickupWeight(m.n, X.lower, S.L) + gu * model.pickupWeight(m.n, X.upper, S.L));
  const pmax = Math.max(...pick.map(Math.abs), 1e-9);
  const released = releasedOf(focus, P);
  M = { S, modes, released, X, pick, pmax };
  spectrum.set(S.f0, [
    ...modes.map((m, i) => ({ f: m.f, alpha: 0.2 + 0.7 * Math.min(1, Math.abs(pick[i]) / pmax) })),
    ...released.map((f) => ({ f, color: css('--accent-2'), alpha: 0.25 })),
  ]);
  $('#focus-name').textContent = noteName(focus);
  $('#focus-sub').textContent = `${S.f0.toFixed(2)} Hz`;
  const v = strikeSpeed(focusVel ?? P.velocity), tau = (P.gap * 1e-3) / v;
  const rows = [
    ['Speaking', `${(S.L * 100).toFixed(1)} cm`], ['Yarn length', `${(S.Ln * 100).toFixed(1)} cm`],
    ['String', S.wound ? `wound, ${(S.D * 1e3).toFixed(2)} mm on a ${(S.d * 1e3).toFixed(2)} mm core` : `plain, ${(S.d * 1e3).toFixed(3)} mm`],
    ['Tension', `${S.T.toFixed(1)} N, ${(S.stress / 1e6).toFixed(0)} MPa (${((100 * S.stress) / STRENGTH).toFixed(0)} % of breaking)`],
    ['Stiffness', `B = ${S.B.toExponential(1)}`], ['Pull off anvil', `${S.pull.toFixed(2)} N`],
    ['Carry time', `${(tau * 1e3).toFixed(2)} ms → first null ${(v / (P.gap * 1e-3) / 1000).toFixed(1)} kHz`],
    ['Full pressure', `+${model.pressureCents(focus, P.press + PRESS_MAX, P).toFixed(0)} ¢`],
    ['Released', released.length ? `${released[0].toFixed(1)} Hz (−${(-1200 * Math.log2(released[0] / S.f0)).toFixed(0)} ¢: the open string, L + Ln)` : '—'],
    ['Pickups', `A ${(X.lower * 100).toFixed(1)} cm, B ${(X.upper * 100).toFixed(1)} cm from tailpiece`],
  ];
  $('#info').innerHTML = rows.map(([k, val]) => `<dt>${k}</dt><dd>${val}</dd>`).join('');
  $('#modes').innerHTML = '<tr><th>n</th><th>f (Hz)</th><th>vs n·f₁</th><th>T60</th><th>pickups</th></tr>'
    + modes.slice(0, 16).map((m, i) => `<tr><td>${m.n}</td><td>${m.f.toFixed(1)}</td><td>${(1200 * Math.log2(m.f / (m.n * S.f0))).toFixed(1)} ¢</td>`
      + `<td>${(6.91 / m.sigma).toFixed(2)} s</td><td>${db(pick[i] / pmax).toFixed(0)} dB</td></tr>`).join('');
  $('#comb-sub').textContent = `${noteName(focus)} · A at x/L = ${(X.lower / S.L).toFixed(3)}, B at ${(X.upper / S.L).toFixed(3)}`;
  showPress();
}

function showPress() {
  const P = shell.P, F = P.press + PRESS_MAX * Math.max(pressure, bend), c = model.pressureCents(focus, F, P);
  $('#press-read').textContent = `${F.toFixed(1)} N · ${c >= 0 ? '+' : ''}${c.toFixed(1)} ¢`;
}

// Pickup comb: what each pickup, and the selected mix, hears of partial n.
const combTools = viewTools($('#comb'), { by: { label: 'Partials by', options: { n: 'Number', hz: 'Frequency' } }, range: { label: 'Range', options: { d40: '40 dB', d80: '80 dB' } } });
animate(() => {
  const cv = $('#comb');
  if (cv.offsetParent === null || !M) return;
  const { ctx, w, h } = fit(cv), P = shell.P, { S, X } = M, [gl, gu] = model.pickupMix(P.pickup);
  ctx.clearRect(0, 0, w, h);
  const n = Math.min(32, Math.max(4, M.modes.length)), adv = viewLevel() === 2;
  const A = [], B = [], C = [];
  for (let i = 1; i <= n; i++) { const a = model.pickupWeight(i, X.lower, S.L), b = model.pickupWeight(i, X.upper, S.L); A.push(a); B.push(b); C.push(gl * a + gu * b); }
  const top = Math.max(...A.map(Math.abs), ...B.map(Math.abs), ...C.map(Math.abs), 1e-9), range = adv ? +combTools.range.slice(1) : 40;
  const hz = adv && combTools.by === 'hz', every = n > 16 ? 4 : 2, fOf = (i) => M.modes[i - 1]?.f ?? i * S.f0;
  const F = axes(ctx, w, h, {
    x: { lo: 0.5, hi: n + 0.5, name: hz ? 'frequency of the partial' : 'partial', unit: hz ? 'Hz' : undefined, words: ['low tones', 'high tones'], ticks: Array.from({ length: Math.ceil(n / every) }, (_, i) => 1 + every * i), format: (i) => (hz ? (fOf(i) >= 1000 ? `${(fOf(i) / 1000).toFixed(1)}k` : fOf(i).toFixed(0)) : `${i}`) },
    y: { lo: -range, hi: 0, name: 'level', unit: 'dB', words: ['weak', 'strong'] } });
  const { l: padL, r: right, b: floor } = F.box, Xp = (i) => F.X(i + 1), Y = (v) => F.Y(Math.max(-range, db(v / top)));
  const bw = Math.max(1, ((right - padL) / n) * 0.6);
  ctx.fillStyle = css('--accent');
  for (let i = 0; i < n; i++) { const y = Y(C[i]); ctx.globalAlpha = C[i] < 0 ? 0.55 : 0.9; ctx.fillRect(Xp(i) - bw / 2, y, bw, Math.max(0, floor - y)); }
  ctx.globalAlpha = 1; ctx.lineWidth = 1.5;
  for (const [arr, col] of [[A, css('--accent-2')], [B, '#7cb8ff']]) {
    ctx.strokeStyle = col; ctx.beginPath();
    arr.forEach((v, i) => (i ? ctx.lineTo(Xp(i), Y(v)) : ctx.moveTo(Xp(i), Y(v))));
    ctx.stroke();
  }
  // what the tone tabs then let through, at each partial's own frequency, under the most they pass
  const tabs = Array.from({ length: n }, (_, i) => model.toneResponse(M.modes[i]?.f ?? (i + 1) * S.f0, P)), most = Math.max(...tabs);
  if (most > 0) {
    ctx.strokeStyle = css('--text'); ctx.setLineDash([4, 3]); ctx.beginPath();
    tabs.forEach((v, i) => { const y = F.Y(Math.max(-range, db(v / most))); if (i) ctx.lineTo(Xp(i), y); else ctx.moveTo(Xp(i), y); });
    ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.lineWidth = 1;
  F.read(({ x }) => { const i = Math.max(1, Math.min(n, Math.round(x))); return `partial ${i} · ${fOf(i).toFixed(1)} Hz · mix ${db(C[i - 1] / top).toFixed(1)} dB · A ${db(A[i - 1] / top).toFixed(1)}, B ${db(B[i - 1] / top).toFixed(1)}`; });
}, $('#comb'));
$('#comb-legend').innerHTML = `<span><i style="background:${css('--accent')}"></i>selected mix (faint: inverted)</span>`
  + `<span><i style="background:${css('--accent-2')}"></i>A · lower pickup</span><span><i style="background:#7cb8ff"></i>B · upper pickup</span><span><i style="background:${css('--text')}"></i>tone tabs (dashed)</span><span>partial number →</span>`;

// ---------------------------------------------------------------------------
// Slow motion: run the real engine for one strike, a hold and a release, then
// replay the string's shape slowly.

let sim = null, simT0 = performance.now(), speed = 0.005, simWant = false, simQueued = false;
$('#speed').addEventListener('change', (e) => { speed = +e.target.value; simT0 = performance.now(); unfocus(e.target); });
$('#replay').addEventListener('click', (e) => { simT0 = performance.now(); unfocus(e.currentTarget); });

// The simulation costs up to ~20 ms (a bass note), so it runs only while the
// view is on screen, and then when the main thread is idle (the view's own
// draw loop asks for it), never in the middle of playing a note.
function simulate() { simWant = true; }
function kickSim() {
  if (!simWant || simQueued) return;
  simQueued = true;
  const go = () => { simQueued = false; if (simWant && $('#string').offsetParent !== null) { simWant = false; runSim(); } };
  if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 300 }); else setTimeout(go, 60);
}
function runSim() {
  const P = shell.P, key = focus, vel = focusVel ?? P.velocity, e = new model.Engine(FS), muted = P.muteOn || shell.sustain;
  e.setParams({ ...P, room: 0 });
  e.setSustain(shell.sustain); e.muteLevel = muted ? P.mute : 0; // the felt is already on the strings
  const S = model.stringDesign(key, P), hold = Math.min(0.09, Math.max(0.012, 4 / S.f0)), tail = Math.min(0.08, Math.max(0.012, 3 / S.fRelease));
  const n1 = Math.round((hold + 0.004) * FS), n2 = Math.round(tail * FS), stride = Math.max(1, Math.ceil((n1 + n2) / 900));
  e.noteOn(key, vel);
  const v = e.byKey.get(key), L = new Float32Array(stride), R = new Float32Array(stride), frames = [];
  for (let t = 0; t < n1 + n2; t += stride) {
    if (t >= n1 && v.down) e.noteOff(key);
    frames.push({ t: t / FS, s: v.s, eta: v.eta, Fa: v.Fa, Fr: v.Fr, down: v.down, q: Float32Array.from(v.q), r: Float32Array.from(v.r) });
    e.process(L, R, stride);
  }
  // shape tables: speaking length (x from the tailpiece) and yarn length (ξ from the anvil)
  const nx = 160, ny = 32, N = v.N, Mm = v.M, sinT = new Float32Array(nx * N), cosT = new Float32Array(ny * Mm);
  for (let i = 0; i < nx; i++) for (let j = 0; j < N; j++) sinT[i * N + j] = Math.sin((v.mdl.modes[j].n * Math.PI * i) / (nx - 1));
  for (let i = 0; i < ny; i++) for (let j = 0; j < Mm; j++) cosT[i * Mm + j] = Math.cos(((j + 0.5) * Math.PI * i) / (ny - 1));
  sim = { frames, S, P: { ...P }, key, vel, nx, ny, N, Mm, sinT, cosT, tRel: n1 / FS, X: model.pickupX(key, P), muted };
  e.destroy(); // (the engine's WebAssembly memory)
  $('#sim-name').textContent = `${noteName(key)} · ${strikeSpeed(vel).toFixed(1)} m/s`;
  simT0 = performance.now();
}

const stringHands = handles(shell, $('#string'));
animate(() => {
  const cv = $('#string');
  if (cv.offsetParent === null) return;
  kickSim();
  const { ctx, w, h } = fit(cv), muted = css('--muted');
  ctx.clearRect(0, 0, w, h);
  stringHands.begin(ctx);
  if (!sim) {
    say(ctx, { basic: 'play a note to see it move', advanced: 'Play a note to see the tangent pin its string' }, w / 2, h / 2, { align: 'center', color: muted });
    return;
  }
  const { frames, S, P, nx, ny, N, Mm, sinT, cosT, X, muted: felt } = sim, last = frames[frames.length - 1].t;
  const tw = ((performance.now() - simT0) / 1000) % (last / speed + 1.2), tS = Math.min(last, tw * speed);
  let fi = 0; while (fi < frames.length - 1 && frames[fi + 1].t <= tS) fi++;
  const F = frames[fi], Lt = S.L + S.Ln, g = S.gap;
  // geometry: tuning pin on the left, yarn, anvil, speaking length, tailpiece on the right
  const x0 = 22, x1 = Math.max(x0 + 10, w - 22), sx = (x1 - x0) / Lt;
  const lo = -REST_GAP - 0.6e-3, hi = Math.max(g, 0.5e-3) + 1.1e-3, sy = (0.78 * h) / (hi - lo), y0 = 0.1 * h - lo * sy;
  const XP = (pos) => x0 + pos * sx, Y = (u) => y0 + u * sy, xa = XP(S.Ln);
  ctx.strokeStyle = 'rgba(200,204,212,0.22)'; ctx.setLineDash([4, 5]);
  ctx.beginPath(); ctx.moveTo(x0, Y(0)); ctx.lineTo(x1, Y(0)); ctx.stroke(); ctx.setLineDash([]);
  // pickups (A under the string, B over it), drawn where they sit along the speaking length
  const [gl, gu] = model.pickupMix(shell.P.pickup), Xnow = model.pickupX(sim.key, shell.P);
  for (const [id, x, up, on, lbl] of [['xLower', Xnow.lower, false, gl !== 0, 'A'], ['xUpper', Xnow.upper, true, gu !== 0, 'B']]) {
    const px = XP(Lt - x), py = up ? Y(lo) + 2 : Y(hi) - 16;
    // (each key's own place follows the bar's slant: what a control's centimetre adds to it here is the same on all)
    if (on) stringHands.handle({ x: px, y: up ? py + 26 : py - 12, params: [id], cursor: 'ew-resize', set: (nx) => ({ [id]: shell.P[id] + (Lt - (nx - x0) / sx - x) * 100 }) });
    ctx.globalAlpha = on ? 1 : 0.35;
    ctx.fillStyle = '#3a2420'; ctx.fillRect(px - 9, py, 18, 14);
    ctx.strokeStyle = css('--accent-2'); ctx.strokeRect(px - 9, py, 18, 14);
    say(ctx, { advanced: lbl }, px, py + 11, { align: 'center' }); say(ctx, { basic: 'pickup' }, px + (px > w - 80 ? -14 : 14), py + 11, { align: px > w - 80 ? 'right' : 'left', color: muted });
    ctx.globalAlpha = 1;
  }
  // mute felt (the Mute checkbox, or Space)
  if (felt) { const mx = XP(Lt - shell.P.muteX * 1e-3); stringHands.handle({ x: mx, y: Y(0) - 26, params: ['muteX'], cursor: 'ew-resize', set: (nx) => ({ muteX: (Lt - (nx - x0) / sx) * 1e3 }) }); ctx.fillStyle = 'rgba(160,140,120,0.6)'; ctx.fillRect(mx - 6, Y(0) - 14, 12, 12); }
  // anvil (below) and tailpiece / tuning pin
  ctx.fillStyle = '#7d828c'; ctx.fillRect(xa - 5, Y(g), 10, Math.max(2, Y(hi) - Y(g)));
  ctx.fillStyle = '#4a4d55'; ctx.fillRect(x1, Y(0) - 18, 8, 36);
  ctx.beginPath(); ctx.arc(x0 - 6, Y(0), 5, 0, 2 * Math.PI); ctx.fill();
  // the string
  const pts = [];
  for (let i = 0; i < ny; i++) { let u = 0; for (let j = 0; j < Mm; j++) u += F.r[j] * cosT[i * Mm + j]; pts.push([XP(S.Ln * (1 - i / (ny - 1))), Y(u)]); }
  pts.reverse();
  for (let i = nx - 1; i >= 0; i--) {
    const xr = i / (nx - 1); let u = F.s * xr;
    for (let j = 0; j < N; j++) u += F.q[j] * sinT[i * N + j];
    pts.push([XP(S.Ln + S.L * (1 - xr)), Y(u)]);
  }
  const yarnEnd = ny;
  ctx.strokeStyle = css('--yarn'); ctx.lineWidth = 7; ctx.globalAlpha = 0.55; ctx.lineCap = 'round';
  ctx.beginPath(); pts.slice(0, yarnEnd).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  ctx.strokeStyle = css('--steel'); ctx.lineWidth = S.wound ? 2.5 : 1.5;
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  ctx.lineWidth = 1;
  // tangent: rubber tip on the key's lever, above the anvil
  const ty = Y(F.eta);
  ctx.fillStyle = css('--rubber'); ctx.fillRect(xa - 8, ty - 12, 16, 12);
  ctx.strokeStyle = css('--accent'); ctx.strokeRect(xa - 8, ty - 12, 16, 12);
  ctx.fillStyle = '#55575f'; ctx.fillRect(xa - 3, Math.min(ty - 12, Y(lo)), 6, Math.max(0, ty - 12 - Y(lo)));
  // labels
  const phase = !F.down ? (F.Fr > 0 ? 'key let go: tangent lifting' : 'released: the whole string swings, the yarn damps it')
    : F.Fa > 0 ? `pinched on the anvil · ${F.Fa.toFixed(1)} N` : F.Fr > 0 ? 'tangent carrying the string down' : 'tangent in flight';
  const mid = { align: 'center', color: muted };
  say(ctx, { basic: phase.split(' · ')[0], advanced: `t = ${(F.t * 1000).toFixed(2)} ms · ${phase}` }, 10, 16);
  say(ctx, { advanced: `string ${(Lt * 100).toFixed(0)} cm · gap ${(g * 1e3).toFixed(2)} mm · height ×${(sy / sx).toFixed(0)}` }, 10, 31, { color: muted });
  say(ctx, { basic: 'yarn', advanced: 'yarn' }, XP(S.Ln / 2), Y(0) + 22, mid);
  say(ctx, { basic: 'anvil', advanced: 'anvil' }, xa, Math.min(h - 3, Y(hi) + 12), mid);
  say(ctx, { advanced: 'tailpiece' }, Math.min(w - 26, x1), Math.min(h - 3, Y(0) + 32), mid);
  scaleBar(ctx, 0.38 * w, h - 8, 100 / sx, 'cm', { want: 70 });
  scaleBar(ctx, 0.32 * w, h - 8, 1000 / sy, 'mm', { want: 0.22 * h, vertical: true });
}, $('#string'));

update();
simulate();
