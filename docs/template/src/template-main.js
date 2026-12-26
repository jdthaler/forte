// template-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../../shared/views.js';
import { say, scaleBar, viewTools } from '../../../shared/plot.js';
import { INSTRUMENT } from './template-instrument.js';
import { wasmModel } from './template-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 60;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; update(); },
  onParam: () => update(),
});

function update() {
  const modes = model.keyModes(focus, shell.P);
  spectrum.set(modes[0].f, modes.map((m) => ({ f: m.f, alpha: 0.3 + 0.6 * Math.min(1, Math.abs(m.amp)) })));
  $('#focus-name').textContent = noteName(focus);
  $('#bar-read').textContent = `${noteName(focus)} · ${modes[0].f.toFixed(1)} Hz`;
  $('#modes').innerHTML = '<tr><th>mode</th><th>f (Hz)</th><th>ratio</th><th>T60 (s)</th><th>strike gain</th></tr>'
    + modes.map((m, n) => `<tr><td>${n + 1}</td><td>${m.f.toFixed(1)}</td><td>${(m.f / modes[0].f).toFixed(3)}</td><td>${(6.91 / m.sigma).toFixed(2)}</td><td>${m.amp.toFixed(3)}</td></tr>`).join('');
}

// The bar: its first four mode shapes, and where the mallet lands. What it says follows Minimal, Basic and Advanced
// (shared/plot.js), and Advanced has a tool of its own: how many of the shapes to draw.
const barTools = viewTools($('#bar'), { modes: { label: 'Modes', options: { 2: '2', 4: '4' }, value: '4' } });
animate(() => {
  const { ctx, w, h } = fit($('#bar'));
  ctx.clearRect(0, 0, w, h);
  const x0 = 24, x1 = w - 24, cols = [css('--accent'), css('--accent-2'), '#9fe39f', '#d8a0ff'];
  const N = Number(barTools.modes);
  for (let n = 0; n < N; n++) {
    const yc = ((n + 0.5) * h) / N, A = h / (3 * N);
    ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.moveTo(x0, yc); ctx.lineTo(x1, yc); ctx.stroke();
    ctx.strokeStyle = cols[n]; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 200; i++) { const u = i / 200, X = x0 + u * (x1 - x0), Y = yc - (A * model.modeShape(n, u)) / 2; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }
    ctx.stroke(); ctx.lineWidth = 1;
    say(ctx, { basic: ['the note', 'higher', 'higher still', 'the highest'][n], advanced: `mode ${n + 1}, βL = ${model.BETA_L[n].toFixed(3)}` }, x0, yc - A - 2, { color: css('--muted') });
  }
  const xs = x0 + shell.P.strike * (x1 - x0);
  ctx.strokeStyle = css('--text'); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(xs, 0); ctx.lineTo(xs, h); ctx.stroke(); ctx.setLineDash([]);
  say(ctx, { basic: 'the mallet', advanced: `the mallet, ${shell.P.strike.toFixed(2)} L` }, xs + 5, 12);
  scaleBar(ctx, x1 - 90, h - 6, 1 / (x1 - x0), 'L', { want: 70 });
}, $('#bar'));

update();
