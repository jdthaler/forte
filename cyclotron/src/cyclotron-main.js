// cyclotron-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, scaleBar, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { keyFreq } from '../../shared/dsp.js';
import { INSTRUMENT } from './cyclotron-instrument.js';
import { JAW_OPEN } from './cyclotron-params.js';
import { wasmModel } from './cyclotron-wasm.js';

// The views draw what the engine plays: a beam of their own, from the same C++, which goes the same
// way as the last note's.
const model = await wasmModel(), beam = new model.Beam();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum });
let top = 1; // the pulse view’s scale
let focus = 60, vel = 0.7, state = 'waiting', held = false, pedal = false, last = 0; // waiting: the next note's bunch, before it is injected

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key, v) => { focus = key; vel = v; held = true; state = 'circling'; fresh(); update(); },
  onNoteOff: (key) => { if (key === focus) { held = false; if (!pedal) letGo(); } },
  onSustain: (on) => { pedal = on; if (!on && !held) letGo(); },
  onPanic: () => { held = false; state = 'waiting'; fresh(); },
  onParam: () => { if (state === 'waiting') fresh(); update(); },
});
const freq = () => keyFreq(focus);
function fresh() { beam.inject(freq(), shell.P); last = performance.now(); }
function letGo() { if (state === 'circling') { state = 'leaving'; beam.release(shell.P.extract); } }

// Bring the beam up to now: as far as the sound is, unless the page was away.
function now() {
  const t = performance.now(), dt = Math.min(0.1, (t - last) / 1000);
  if (state === 'waiting' || dt < 0.012) return;
  last = t;
  beam.run(vel, shell.P, dt);
  if (beam.state.left === 0) { state = 'waiting'; fresh(); }
}

function update() {
  const P = shell.P, f = freq(), share = model.chargeShare(f, vel, P), w = model.turnRate(f, share), R0 = model.firstOrbit(f);
  spectrum.set(f, Array.from({ length: Math.min(60, Math.floor(12000 / f)) }, (_, i) => ({ f: (i + 1) * f, alpha: 0.5 })));
  for (const e of document.querySelectorAll('.focus-name')) e.textContent = noteName(focus);
  const row = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;
  $('#machine-tab').innerHTML = [
    row('revolution frequency', `${f.toFixed(2)} Hz`),
    row('orbits, first to last', `${R0.toFixed(0)} to ${(R0 * P.grow).toFixed(0)} mm, in ${Math.round(P.climb * f)} turns`),
    row('speed there', `${((2 * Math.PI * R0 * P.grow * f) / 1000).toFixed(0)} m/s`),
    row('charge, of the most it could hold', `${(100 * share).toFixed(1)} %`),
    row('a round bunch of that charge turns', `${w < 0.1 ? 'not at all' : `once in ${Math.round((1000 * 2 * Math.PI) / w)} ms,
      ${Math.round((2 * Math.PI * f) / w)} turns of the machine`}`),
  ].join('');
}

// Each particle's colour says where in the bunch it began: its head in the accent, its tail in the
// second colour, so the winding up shows.
const headFirst = (() => {
  const b = new model.Beam().inject(261.6, { ...shell.P, length: 0.04, width: 10 }), p = b.particles.slice();
  b.drop();
  const order = Array.from({ length: p.length / 2 }, (_, i) => i).sort((i, j) => p[2 * j + 1] - p[2 * i + 1]);
  return [order.slice(0, order.length / 2), order.slice(order.length / 2)];
})();
function particles(ctx, X, Y, size) {
  const p = beam.particles;
  for (const [half, color] of [[0, '--accent'], [1, '--accent-2']]) {
    ctx.fillStyle = css(color); ctx.globalAlpha = 0.6;
    for (const i of headFirst[half]) { const x = p[2 * i], y = p[2 * i + 1];
      if (!Number.isNaN(x)) ctx.fillRect(X(x, y) - size / 2, Y(x, y) - size / 2, size, size); } // (NaN: lost)
  }
  ctx.globalAlpha = 1;
}

// The bunch from above, in the frame that goes round with it: outward to the right, the way it goes up.
const bunchHands = handles(shell, $('#bunch')), bunchTools = viewTools($('#bunch'),
  { reach: { label: 'Across', options: { n120: '120 mm', n240: '240 mm', n480: '480 mm' }, value: 'n240' } });
animate(() => {
  const { ctx, w, h } = fit($('#bunch'));
  ctx.clearRect(0, 0, w, h);
  bunchHands.begin(ctx); now();
  const P = shell.P, s = beam.state, sy = P.length * 2 * Math.PI * 100, reach = bunchHands.steady('reach',
    Math.max({ n120: 60, n240: 120, n480: 240 }[bunchTools.reach], 1.7 * sy)), quiet = { color: css('--muted') };
  const F = frame(ctx, w, h, { equal: true, x: { lo: -reach, hi: reach, name: 'outward of the middle', short: 'outward', unit: 'mm',
    words: ['inward', 'outward'] }, y: { lo: -reach * 0.75, hi: reach * 0.75, name: 'ahead', unit: 'mm', words: ['behind', 'ahead'] } });
  const { l, r, t, b } = F.box;
  ctx.save(); ctx.beginPath(); ctx.rect(l, t, r - l, b - t); ctx.clip();
  // the beam goes round the machine's middle, far off to the left: a ring of it, r0 to r1 mm from the middle
  // of the beam, as this stretch of it lies
  const cx = F.X(0), cy = F.Y(0), k = F.X(1) - cx, mx = F.X(-s.orbit - s.cx), my = F.Y(-s.cy),
    beamAt = s.orbit + s.mid, span = Math.min(1.5, (1.5 * (b - t)) / k / beamAt);
  const arc = (c, back) => ctx.arc(mx, my, Math.max(0, (beamAt + c) * k), back ? span : -span, back ? -span : span, back);
  const ring = (r0, r1) => { ctx.beginPath(); arc(r1, false); arc(r0, true); ctx.fill(); };
  // the two cups, as broad as they catch
  const cups = [P.probe - P.spacing / 2, P.probe + P.spacing / 2];
  ctx.fillStyle = css('--text'); ctx.globalAlpha = 0.07;
  for (const c of cups) ring(c - P.slit / 2, c + P.slit / 2);
  ctx.globalAlpha = 0.5; ctx.strokeStyle = css('--text'); ctx.setLineDash([3, 5]);
  for (const c of cups) { ctx.beginPath(); arc(c, false); ctx.stroke(); }
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  if (P.jaw < JAW_OPEN) { ctx.fillStyle = css('--muted'); ctx.globalAlpha = 0.35;
    ring(-4 * reach, -P.jaw / 2); ring(P.jaw / 2, 4 * reach); ctx.globalAlpha = 1; } // the collimators' jaws
  particles(ctx, (x) => F.X(x - s.cx), (x, y) => F.Y(y - s.cy), 2);
  // the next bunch's own shape, to take hold of by its corner
  const sx = P.width;
  ctx.strokeStyle = css('--text'); ctx.globalAlpha = state === 'waiting' ? 0.6 : 0.2; ctx.beginPath();
  ctx.ellipse(cx, cy, Math.SQRT2 * sx * k, Math.SQRT2 * sy * k, 0, 0, 2 * Math.PI); ctx.stroke(); ctx.globalAlpha = 1;
  ctx.restore();
  const low = b - 16 - my, across = (c) => mx + Math.sqrt(Math.max(0, ((beamAt + c) * k) ** 2 - low * low));
  // where that ring of the beam passes the cups' handle
  bunchHands.handle({ x: across(P.probe), y: b - 16, params: ['probe'], cursor: 'ew-resize',
    area: [l, b - 34, r, b], set: (x) => ({ probe: Math.hypot(x - mx, low) / k - beamAt }) });
  bunchHands.handle({ x: cx + sx * k, y: cy - sy * k, params: ['width', 'length'],
    set: (x, y) => ({ width: (x - cx) / k, length: (cy - y) / (k * 2 * Math.PI * 100) }) });
  say(ctx, { basic: { waiting: 'the next bunch, before it goes in', circling: 'its own charge winds it up', leaving: 'peeled off and out' }[state],
    advanced: state === 'waiting' ? 'at injection' : `turn ${Math.round(s.time * freq())} · rms ${s.spreadX.toFixed(0)} × ${s.spreadY.toFixed(0)} mm` }, l + 6, t + 14, quiet);
  say(ctx, { basic: 'the cups', advanced: 'inner cup, outer cup' }, across(P.probe), b - 30, { align: 'center', ...quiet });
  F.read();
}, $('#bunch'));

// The whole machine from above, at one turn in two seconds: the magnet's four sectors, the two gaps where
// the voltage is, the orbits so far and the bunch.
const machineHands = handles(shell, $('#machine'));
animate(() => {
  const { ctx, w, h } = fit($('#machine'));
  ctx.clearRect(0, 0, w, h);
  machineHands.begin(ctx); now();
  const P = shell.P, s = beam.state, R0 = model.firstOrbit(freq()), R1 = R0 * P.grow, edge = machineHands.steady('edge', 1.25 * Math.max(R1, s.orbit, 2 * R0));
  const cx = w / 2, cy = h / 2, k = (Math.min(w, h) / 2 - 6) / edge, A = (performance.now() / 2000) * 2 * Math.PI;
  ctx.fillStyle = css('--accent-2');
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.25; ctx.globalAlpha = 0.1;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, edge * k, a, a + Math.PI / 4); ctx.fill(); }
  ctx.globalAlpha = 0.5; ctx.strokeStyle = css('--muted'); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, edge * k, 0, 2 * Math.PI); ctx.stroke();
  ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(cx - edge * k, cy); ctx.lineTo(cx + edge * k, cy); ctx.stroke(); ctx.setLineDash([]);
  // the spiral: R² grows evenly, drawn with one line for about every twelfth of the way
  ctx.strokeStyle = css('--accent'); ctx.globalAlpha = 0.35;
  const at = (R1 * R1 - R0 * R0) ? Math.min(1, Math.max(0, (s.orbit ** 2 - R0 * R0) / (R1 * R1 - R0 * R0))) : 1, turns = 12 * at, end = A - 2 * Math.PI * turns;
  ctx.beginPath();
  for (let i = 0, n = Math.max(2, Math.ceil(72 * turns)); i <= n; i++) { const u = i / n,
    r = Math.sqrt(R0 * R0 + u * (s.orbit ** 2 - R0 * R0)) * k, a = end + 2 * Math.PI * turns * u;
    ctx.lineTo(cx + r * Math.cos(a), cy - r * Math.sin(a)); }
  ctx.stroke(); ctx.globalAlpha = 1;
  ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.4; ctx.setLineDash([2, 5]); ctx.beginPath();
  ctx.arc(cx, cy, R1 * k, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  const c = Math.cos(A), d = Math.sin(A);
  particles(ctx, (x, y) => cx + ((s.orbit + x) * c - y * d) * k, (x, y) => cy - ((s.orbit + x) * d + y * c) * k, 1.6);
  say(ctx, { basic: 'every time round takes as long, however far', advanced: `orbit ${s.orbit.toFixed(0)} mm of ${R1.toFixed(0)} · ${freq().toFixed(1)} turns a second` }, 8, 14, { color: css('--muted') });
  say(ctx, { basic: 'pushed on here', advanced: 'accelerating gaps' }, 8, cy - 6, { color: css('--muted') });
  scaleBar(ctx, 12, h - 12, 1 / k, 'mm');
  machineHands.handle({ x: cx + R1 * k * Math.SQRT1_2, y: cy + R1 * k * Math.SQRT1_2,
    params: ['grow'], set: (x, y) => ({ grow: Math.hypot(x - cx, y - cy) / k / R0 }) });
}, $('#machine'));

// What the cups hear each time the bunch comes by, from the model: the same wave the engine plays.
animate(() => {
  const { ctx, w, h } = fit($('#pulse'));
  ctx.clearRect(0, 0, w, h); now();
  const f = freq(), p = beam.pulse(shell.P, f), N = model.PAIRS;
  let most = 1; for (let i = 0; i < p.length; i++) if (Math.abs(p[i]) > most) most = Math.abs(p[i]);
  top = Math.max(most * 1.1, top * 0.985);
  const F = frame(ctx, w, h, { x: { lo: -0.25, hi: 0.25, name: 'time', short: 'time', unit: 'turns', words: ['sooner', 'later'] },
    y: { lo: -0.3 * top, hi: top, name: 'current in the cup, over its mean', short: 'current', words: ['less', 'more'] } });
  ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.moveTo(F.box.l, F.Y(0)); ctx.lineTo(F.box.r, F.Y(0)); ctx.stroke();
  for (const [c, color] of [[0, '--accent'], [1, '--accent-2']]) {
    ctx.strokeStyle = css(color); ctx.lineWidth = 2; ctx.beginPath();
    for (let i = -N / 4; i <= N / 4; i++) ctx.lineTo(F.X(i / N), F.Y(p[2 * ((i + N) % N) + c]));
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  say(ctx, { basic: 'a sharper pulse is a brighter note', advanced: `one turn is ${(1000 / f).toFixed(2)} ms` }, F.box.l + 6, F.box.t + 14, { color: css('--muted') });
  F.read();
}, $('#pulse'));


fresh();
update();
