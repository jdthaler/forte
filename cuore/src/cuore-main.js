// cuore-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame as axes, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { tunedFreq } from '../../shared/tuning.js';
import { INSTRUMENT } from './cuore-instrument.js';
import { wasmModel } from './cuore-wasm.js';
import { attachVibrations } from '../../shared/vibrations.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 69, focusVel = null;
let frame = { crystals: [] }; // the engine's latest state of every sounding crystal

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key, vel) => { focus = key; focusVel = vel; update(); },
  onMessage: (m) => { if (m.type === 'frame') frame = m; },
  onPanic: () => { frame = { crystals: [] }; vibrations.stop(); },
  onParam: () => update(),
});

// What shakes CUORE's crystals: its cryostat's pulse-tube coolers, and the sea
const vibrations = attachVibrations(shell, {
  id: 'cuore',
  cooler: 'CUORE’s cryostat is cooled by pulse-tube coolers, each letting helium at high pressure into its cold head and out again 1.4 times a second. Their shaking reaches the crystals, so CUORE times the coolers against one another to cancel as much of it as it can (D’Addabbo et al. 2018). You hear one of them: the valve’s thunk, the gas’s hiss in and its sigh out, and the valve’s motor ticking.',
  sea: 'CUORE’s crystals hear the sea. Waves in the Tyrrhenian and the Adriatic, 50 to 100 km from the Gran Sasso, shake the mountain with microseisms, and the detectors’ noise near 0.6 Hz rises and falls with the waves’ height (the CUORE collaboration, 2024). You hear the surf, rising and falling with the swell.',
});

const sig = (v, d = 3) => Number(v.toPrecision(d)).toLocaleString('en-US', { maximumSignificantDigits: d });
const fmtTime = (s) => (s < 1 ? `${sig(s * 1000)} ms` : s < 120 ? `${sig(s)} s` : `${sig(s / 60)} min`);

// The time between a pulse's 10 % and 90 % on its rise, and between its 90 % and 30 % on its fall,
// as CUORE quotes them.
function times(x, dt) {
  let peak = 0, at = 0;
  x.forEach((v, i) => { if (v > peak) { peak = v; at = i; } });
  let r10 = 0, r90 = 0, d90 = at, d30 = at;
  for (let i = 0; i <= at; i++) { if (!r10 && x[i] >= 0.1 * peak) r10 = i; if (!r90 && x[i] >= 0.9 * peak) r90 = i; }
  for (let i = at; i < x.length; i++) { if (d90 === at && x[i] < 0.9 * peak) d90 = i; if (x[i] < 0.3 * peak) { d30 = i; break; } }
  return { peak, rise: (r90 - r10) * dt, decay: (d30 - d90) * dt };
}

// One pulse's spectrum at the pitches the page plays it at: the crystal's and thermistor's response, the same
// whichever key plays (dB under its highest). x: the pulse, dt apart in the crystal's time.
function response(x, dt, speedup, points = 90) {
  const out = [];
  for (let i = 0; i <= points; i++) {
    const f = 25 * (18000 / 25) ** (i / points), a = (2 * Math.PI * f * dt) / speedup;
    if (a > Math.PI) break; // finer than the pulse was worked out
    const cr = Math.cos(a), ci = Math.sin(a);
    let re = 0, im = 0, pr = 1, pi = 0; // the phasor turns a step at a time
    for (const v of x) { re += v * pr; im += v * pi; const t = pr * cr - pi * ci; pi = pr * ci + pi * cr; pr = t; }
    out.push({ f, v: Math.hypot(re, im) });
  }
  const top = Math.max(1e-30, ...out.map((q) => q.v));
  return out.map(({ f, v }) => ({ f, db: 20 * Math.log10(Math.max(1e-9, v / top)) }));
}

let view = null; // the focus key's pulses: { t, x, lin, rest, … }

function update() {
  const P = shell.P, rest = model.rest(P);
  const f = tunedFreq(P, focus), speedup = P.periodA4 * 440, period = speedup / f; // s of the crystal's time
  const vel = focusVel ?? P.velocity, E = P.energy * vel;
  // the pulses on screen: four seconds, or two and a half heater periods
  const span = Math.min(Math.max(4, 2.5 * period), 60), n = 1200, dt = span / n;
  const tr = model.train(P, E, period, dt, n, { sub: Math.max(2, Math.ceil(dt / 0.002)) });
  const x = Array.from(tr.V, (v) => rest.V - v);
  // a small pulse scaled up: what the thermistor would give if it answered in proportion
  const small = model.train(P, 1e-3, period, dt, n, { sub: Math.max(2, Math.ceil(dt / 0.002)) });
  const lin = Array.from(small.V, (v) => ((rest.V - v) * E) / 1e-3);
  // one pulse alone, for its times and its spectrum
  const one = model.train(P, E, 0, 0.002, 2000, { sub: 1, stride: 2 });
  const single = Array.from(one.V, (v) => rest.V - v), t1 = times(single, 0.004);
  view = { x, lin, span, period, rest, E, t1 };
  // the note's harmonics: the pulse's spectrum at n × the heater's rate (in the crystal's time)
  const top = Math.min(40, Math.floor(18000 / f)), amps = [];
  for (let h = 1; h <= top; h++) {
    const w = (2 * Math.PI * h) / period;
    let re = 0, im = 0;
    single.forEach((v, i) => { re += v * Math.cos(w * i * 0.004); im += v * Math.sin(w * i * 0.004); });
    amps.push(Math.hypot(re, im));
  }
  const most = Math.max(1e-30, ...amps);
  spectrum.set(f, amps.map((a, i) => ({ f: (i + 1) * f, alpha: 0.2 + 0.7 * Math.sqrt(a / most) })).filter((m) => m.alpha > 0.22), response(single, 0.004, speedup));
  $('#focus-name').textContent = noteName(focus);
  $('#pulse-read').textContent = `${sig(E, 3)} MeV every ${fmtTime(period)} · peak ${sig(t1.peak * 1e6)} µV · rise ${fmtTime(t1.rise)} · fall ${fmtTime(t1.decay)}`;
  $('#pulse-more').textContent = `Speed-up ${sig(speedup)}×: the heater on ${noteName(focus)} fires every ${fmtTime(period)} here and ${f.toFixed(1)} times a second in the sound.`;
  $('#bolo-read').textContent = `${sig(rest.mass)} g TeO₂ · C = ${sig(rest.Cc * 1e9)} nJ/K · R = ${sig(rest.R / 1e6)} MΩ at rest`;
}

// The pulses: the thermistor's voltage off its rest (µV, as the bolometer gives it), in the
// crystal's time, with the proportional answer dashed.
const pulseTools = viewTools($('#pulse'), { span: { label: 'Time', options: { all: 'All', rise: 'The first rise' } }, unit: { label: 'Height', options: { uv: 'µV', kev: 'keV' }, title: 'In keV: the energy a pulse in proportion would have' } });
const pulseHands = handles(shell, $('#pulse'));
animate(() => {
  const { ctx, w, h } = fit($('#pulse'));
  ctx.clearRect(0, 0, w, h);
  pulseHands.begin(ctx);
  if (!view) return;
  const { x, lin, span } = view;
  const [lo, hi] = pulseHands.steady('volts', [Math.min(0, ...x) * 1.1, Math.max(1e-12, ...x, ...lin) * 1.1]);
  const peak = lin.reduce((m, v, i) => (v > lin[m] ? i : m), 0), adv = viewLevel() === 2, kev = adv && pulseTools.unit === 'kev' && lin[peak] > 0;
  const times = kev ? (view.E * 1000) / lin[peak] : 1e6, until = adv && pulseTools.span === 'rise' ? Math.min(span, 0.6) : span;
  const F = axes(ctx, w, h, {
    x: { lo: 0, hi: until, name: 'the crystal’s own time', short: 'time', unit: 's', words: ['a hit', 'later'] },
    y: { lo: lo * times, hi: hi * times, name: kev ? 'height, as energy' : 'height', short: 'height', unit: kev ? 'keV' : 'µV', words: ['cold', 'warm'] },
  });
  const X = (i) => F.X((i / (x.length - 1)) * span), Y = (v) => F.Y(v * times);
  ctx.save(); ctx.beginPath(); ctx.rect(F.box.l, 0, F.box.r - F.box.l, h); ctx.clip();
  ctx.strokeStyle = css('--muted'); ctx.setLineDash([4, 4]); ctx.beginPath();
  lin.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)))); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2; ctx.beginPath();
  x.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)))); ctx.stroke(); ctx.lineWidth = 1;
  ctx.restore();
  say(ctx, { basic: 'dashed: if it answered in proportion', advanced: 'dashed: in proportion to the energy' }, F.box.r - 4, F.box.t + 12, { align: 'right', color: css('--muted') });
  F.read();
  // the pulse in proportion, whose height is the energy's
  if (lin[peak] > 0) pulseHands.handle({ x: X(peak), y: Y(lin[peak]), params: ['energy'], cursor: 'ns-resize', set: (_, y) => ({ energy: (shell.P.energy * F.unY(y)) / times / lin[peak] }) });
}, $('#pulse'));

// The bolometer: the crystal, its thermistor and heater, its clips and frame, and the bias
// circuit, each glowing by how far above the sink it is now (the focus crystal's latest frame,
// or its rest).
animate(() => {
  const { ctx, w, h } = fit($('#bolometer'));
  ctx.clearRect(0, 0, w, h);
  if (!view) return;
  const P = shell.P, rest = view.rest, Ts = P.tbase * 1e-3;
  const c = frame.crystals.find((k) => k.key === focus) ?? frame.crystals[0];
  const now = c ? { V: c.V, Te: c.Te, Tc: c.Tc, Tt: c.Tt } : rest;
  // a glow from 0 (the sink) to 1 (a hot pulse's top), on a square-root scale so rest shows too
  const scaleT = Math.max(1e-6, view.E * 1.602e-13 / Math.max(rest.Cc, 1e-15));
  const glow = (T) => Math.min(1, Math.sqrt(Math.max(0, T - Ts) / (scaleT + (rest.Te - Ts))));
  const tint = (g, base) => { const [r, gg, b] = base; return `rgb(${Math.round(r + (255 - r) * g)}, ${Math.round(gg + (170 - gg) * g)}, ${Math.round(b + (90 - b) * g)})`; };
  const parts = [
    ['electrons (NTD)', now.Te, [30, 30, 34]],
    ['crystal (TeO₂)', now.Tc, [40, 70, 110]],
    ['Teflon clips', now.Tt, [200, 200, 205]],
  ];
  // the legend: each part's temperature now, and the thermistor's resistance and voltage
  const lv = viewLevel(), plain = ['the thermometer', 'the crystal', 'its holders', 'copper, colder than space'];
  const rows = lv === 0 ? [] : [...parts.map(([name, T, base]) => [name, `${(T * 1e3).toFixed(3)} mK`, tint(glow(T), base)]),
    ['copper (sink)', `${P.tbase.toFixed(3)} mK`, '#6b3d22'],
    ['thermistor', `${sig(model.resistance(P.t0, now.V, now.Te) / 1e6)} MΩ`, null],
    ['its voltage', `${(now.V * 1e3).toFixed(3)} mV`, null]].filter((r, i) => lv === 2 || i < plain.length).map(([name, value, colour], i) => [lv === 2 ? `${name}: ${value}` : plain[i], colour]);
  ctx.font = lv === 1 ? '12px "Forte Sans", system-ui, sans-serif' : '11px "Forte Sans", system-ui, sans-serif';
  const legendW = 16 + Math.max(0, ...rows.map(([text]) => ctx.measureText(text).width)), step = lv === 1 ? 18 : 15;
  // the schematic beside the legend when both fit, else above it
  const beside = (w - legendW - 12) / 1.75 >= h * 0.3;
  const s = beside ? Math.min(h * 0.6, (w - legendW - 12) / 1.75) : Math.min(w * 0.55, (h - rows.length * step - 16) / 1.6);
  const cx = beside ? s * 0.8 + 4 : w / 2, cy = beside ? h * 0.46 : s * 0.75 + 4;
  // the copper frame and the plate below it, at the sink's temperature
  ctx.fillStyle = '#6b3d22'; ctx.fillRect(cx - s * 0.75, cy + s * 0.72, s * 1.5, s * 0.1);
  ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 3; ctx.strokeRect(cx - s * 0.68, cy - s * 0.68, s * 1.36, s * 1.36); ctx.lineWidth = 1;
  // the Teflon clips at the corners
  ctx.fillStyle = tint(glow(now.Tt), parts[2][2]);
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ctx.fillRect(cx + dx * s * 0.56 - s * 0.07, cy + dy * s * 0.56 - s * 0.07, s * 0.14, s * 0.14);
  // the crystal
  ctx.fillStyle = tint(glow(now.Tc), parts[1][2]);
  ctx.fillRect(cx - s / 2, cy - s / 2, s, s);
  ctx.strokeStyle = css('--accent'); ctx.strokeRect(cx - s / 2, cy - s / 2, s, s);
  // the thermistor (its electrons) and the heater on its face
  const chip = s * 0.16;
  ctx.fillStyle = tint(glow(now.Te), parts[0][2]);
  ctx.fillRect(cx - chip / 2, cy - chip * 0.6, chip, chip * 1.2);
  ctx.fillStyle = '#9aa0aa'; ctx.fillRect(cx + s * 0.2, cy + s * 0.24, chip * 0.7, chip * 0.35);
  // the bias wires out to the load resistors and the amplifier
  ctx.strokeStyle = css('--muted'); ctx.beginPath(); ctx.moveTo(cx + chip / 2, cy); ctx.lineTo(cx + s * 0.85, cy); ctx.stroke();
  const lx = beside ? cx + s * 0.95 : Math.max(4, (w - legendW) / 2), ly = beside ? cy - (rows.length * step) / 2 : cy + s * 0.85 + 8;
  rows.forEach(([text, colour], i) => {
    const y = ly + i * step + 8;
    if (colour) { ctx.fillStyle = colour; ctx.fillRect(lx, y - 8, 10, 10); }
    ctx.fillStyle = css('--muted'); ctx.fillText(text, lx + 16, y + 1);
  });
  scaleBar(ctx, cx - s / 2 + 6, cy + s / 2 - 8, 5 / s, 'cm', { want: s * 0.45 }); // a crystal is a 5 cm cube
}, $('#bolometer'));

update();
