// nmr-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame as axes, number, say, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { tunedFreq } from '../../shared/tuning.js';
import { INSTRUMENT } from './nmr-instrument.js';
import { wasmModel } from './nmr-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum });
let focus = 60;

// each sample's chemical groups, in the order of the model's table
const NAMES = {
  ethanol: ['CH₃', 'CH₂', 'OH'],
  ethanolFast: ['CH₃', 'CH₂', 'OH'],
  water: ['HDO'],
  ethylAcetate: ['CH₃', 'CH₃CO', 'OCH₂'],
  propanol: ['(CH₃)₂', 'CH'],
};
const SPLIT = ['singlet', 'doublet', 'triplet', 'quartet', 'quintet', 'sextet', 'septet'];
const OF = ['', 'doublets', 'triplets', 'quartets'];
// a group's multiplet, first order: its neighbours' protons, the larger coupling first
function multiplet(s, i) {
  const n = s.couplings.filter((c) => c.a === i || c.b === i).map((c) => ({ n: s.groups[c.a === i ? c.b : c.a].n, J: c.J })).sort((a, b) => b.J - a.J);
  if (!n.length) return 'singlet';
  return n.map((x, j) => (j ? `of ${OF[x.n] ?? `${x.n + 1}-lets`}` : SPLIT[x.n] ?? `${x.n + 1}-let`)).join(' ') + ` (J ${n.map((x) => x.J.toFixed(0)).join(', ')} Hz)`;
}

const WINDOW = 4;       // s of the receiver's record on screen
const traces = [];      // { t, key, heard, bound } from the engine's frames (heard: the couplings' beat with it)
const pulses = [];      // π pulse times
const strikes = [];     // { t, key }
const began = new Map(); // key → { at, age }: when its note began on the page's clock, by its frames (when), and its last frame's age
const mzOf = new Map(); // key → { mz, t }: each sample's magnetisation along the field when last set
let frame = { at: 0, voices: [] };
const now = () => performance.now() / 1000;
// When a voice's frame was: a frame comes late by however busy the page is, never early, so its note
// began when the earliest of them says, creeping later by a tenth to follow the sound when it is held
// up (at once, past a quarter of a second).
function when(v, t) {
  const b = began.get(v.key), at = t - v.age;
  let s = b && v.age >= b.age ? Math.min(at, b.at + 0.1 * (v.age - b.age)) : at;
  if (at > s + 0.25) s = at;
  began.set(v.key, { at: s, age: v.age });
  return s + v.age;
}
const hue = (key) => `hsl(${(((key - 21) * 47) % 360 + 360) % 360} 80% 68%)`;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; update(); },
  onParam: () => update(),
  onMessage: (m) => {
    const t = now();
    if (m.type === 'frame') {
      frame = { at: t, voices: m.from ? [...frame.voices, ...m.voices] : m.voices };
      for (const v of m.voices) { traces.push({ t: when(v, t), key: v.key, heard: v.heard, bound: v.bound }); mzOf.set(v.key, { mz: v.mz, t }); }
      while (traces.length && traces[0].t < t - WINDOW) traces.shift();
    } else if (m.type === 'strike') {
      strikes.push({ t, key: m.key });
      mzOf.set(m.key, { mz: m.mzAfter, t });
      while (strikes.length && strikes[0].t < t - WINDOW) strikes.shift();
    } else if (m.type === 'pulse') {
      pulses.push(t);
      for (const k of m.keys) mzOf.set(k.key, { mz: k.mz, t });
      while (pulses.length && pulses[0] < t - WINDOW) pulses.shift();
    }
  },
});

const fmtHz = (f) => (f >= 1e9 ? `${(f / 1e9).toFixed(3)} GHz` : f >= 1e6 ? `${(f / 1e6).toFixed(1)} MHz` : f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(f < 10 ? 2 : 1)} Hz`);
const fmtT = (s) => (s < 0.1 ? `${(s * 1000).toFixed(1)} ms` : `${s.toFixed(2)} s`);
let sys = model.keySystem(focus, shell.P), smp = model.sample(shell.P.sample);

// where the receiver hears 0 ppm, Hz: 0, unless the key tunes the receiver
const zero = (s) => s.fAnchor - s.anchor * 1e-6 * s.f0;
// the field's spread at a key, as a line width (Hz, full width at half height), and with T₂
const spreadOf = (P, f0) => P.shim * 1e-9 * f0;
const widthOf = (P, f0) => spreadOf(P, f0) + 1 / (Math.PI * Math.min(P.t2, 2 * P.t1));

function update() {
  const P = shell.P;
  sys = model.keySystem(focus, P);
  smp = model.sample(P.sample);
  const f = tunedFreq(P, focus), names = NAMES[P.sample] ?? [];
  const strong = sys.lines.filter((l) => l.intensity > 0.004);
  spectrum.set(f, strong.map((l) => ({ f: l.f, alpha: Math.min(0.9, 0.25 + 3 * l.intensity) })));
  for (const id of ['#focus-name', '#spins-key', '#nmr-key']) $(id).textContent = noteName(focus);
  const dv = spreadOf(P, sys.f0), w = widthOf(P, sys.f0);
  $('#nmr-read').textContent = `${fmtHz(sys.f0)} · lines ${w < 10 ? w.toFixed(2) : w.toFixed(0)} Hz wide`;
  const rows = [
    ['note', `${noteName(focus)}, ${f.toFixed(2)} Hz: the ${names[smp.groups.findIndex((g) => g.ppm === sys.anchor)] ?? 'lowest'} line, ${sys.anchor} ppm`],
    ['Larmor frequency', `${fmtHz(sys.f0)} (protons)`],
    ['field B₀', `${sys.B0.toFixed(2)} T${sys.B0 > model.STRONGEST_T ? ` · stronger than any magnet built (${model.STRONGEST_T} T)` : ''}`],
    ...smp.groups.map((g, i) => [names[i] ?? `group ${i + 1}`, `${g.ppm} ppm → ${fmtHz(g.ppm * 1e-6 * sys.f0 + zero(sys))} · ${g.n} H · ${multiplet(smp, i)}`]),
    ['field spread', `${P.shim < 10 ? P.shim.toFixed(1) : P.shim.toFixed(0)} ppb = ${fmtHz(dv)}: dephased in T₂′ ≈ ${fmtT(1 / (Math.PI * Math.max(dv, 1e-9)))}`],
    ['T₂*', fmtT(1 / (Math.PI * w))],
    ['lines', `${sys.lines.length} (the spins’ transitions, exactly)`],
  ];
  $('#info').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

// The unit distribution of the field's spread (full width 1), as N quantiles: each arrow's speed.
function quantiles(profile, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const q = (i + 0.5) / n;
    if (profile === 'gradient') out.push(q - 0.5);
    else if (profile === 'gauss') {
      // the normal quantile, through Winitzki's approximation of erf⁻¹ (plenty for a picture)
      const x = 2 * q - 1, a = 0.147, l = Math.log(1 - x * x), t = 2 / (Math.PI * a) + l / 2;
      out.push((Math.sign(x) * Math.sqrt(Math.sqrt(t * t - l / a) - t) * Math.SQRT2) / 2.3548200450309493);
    } else out.push(0.5 * Math.tan(Math.PI * (q - 0.5)));
  }
  return out;
}

// The spins: the fan of isochromats in the rotating frame, for the key last played.
const spinTools = viewTools($('#spins'), { frame: { label: 'Frame', options: { rot: 'Rotating', lab: 'Laboratory' } } });
animate(() => {
  const { ctx, w, h } = fit($('#spins'));
  ctx.clearRect(0, 0, w, h);
  const P = shell.P, lab = viewLevel() === 2 && spinTools.frame === 'lab', turn = lab ? (0.5 * Math.PI * now()) % (2 * Math.PI) : 0; // the lab's: the whole fan going round at the Larmor frequency, slowed down
  const F = axes(ctx, w, h, { equal: true, x: { lo: -1.1, hi: 1.1, name: lab ? 'M_x' : 'M_x′', unit: 'of M₀', words: null }, y: { lo: -1.1, hi: 1.1, name: lab ? 'M_y' : 'M_y′', unit: 'of M₀', words: null } });
  const cx = F.X(0), cy = F.Y(0), r = Math.max(8, F.X(1) - cx), quiet = { color: css('--muted') };
  ctx.strokeStyle = css('--grid');
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
  const v = frame.voices.find((x) => x.key === focus) ?? frame.voices[frame.voices.length - 1];
  ctx.fillStyle = css('--muted');
  if (!v) { say(ctx, { basic: 'play a key', advanced: 'play a key' }, F.box.l + 6, F.box.t + 13, quiet); $('#spins-read').textContent = ''; return; }
  const ks = model.keySystem(v.key, P);
  const rate = 2 * Math.PI * spreadOf(P, ks.f0); // S per second
  const S = v.S + rate * Math.min(0.1, now() - frame.at);
  const len = r * Math.min(1, Math.abs(v.bound));
  // what T₂ and diffusion leave: the ring an echo can reach
  ctx.strokeStyle = css('--accent-2'); ctx.setLineDash([3, 4]);
  ctx.beginPath(); ctx.arc(cx, cy, len, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = hue(v.key); ctx.globalAlpha = 0.55; ctx.lineWidth = 1.2;
  for (const u of quantiles(P.profile, 24)) {
    const a = -Math.PI / 2 + u * S + turn; // starting along the receiver's axis (up)
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + len * Math.cos(a), cy + len * Math.sin(a)); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.lineWidth = 3; ctx.strokeStyle = css('--text');
  const net = r * v.fan; // the sum, along the axis (negative: a gradient's sinc past its zero)
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + net * Math.sin(turn), cy - net * Math.cos(turn)); ctx.stroke(); ctx.lineWidth = 1;
  say(ctx, { basic: 'white: what you hear', advanced: 'white: ΣM, the signal' }, F.box.l + 6, F.box.t + 13);
  say(ctx, { basic: 'thin: atoms drifting apart', advanced: lab ? `lab frame, ${fmtHz(ks.f0)} slowed to ¼ Hz` : 'dashed: what T₂ leaves' }, F.box.l + 6, F.box.b - 6, quiet);
  F.read();
  $('#spins-read').textContent = `${noteName(v.key)} · ${fmtT(v.age)} after its pulse · ${(100 * Math.abs(v.fan) / Math.max(1e-9, Math.abs(v.bound))).toFixed(0)} % in step`;
}, $('#spins'));

const rxTools = viewTools($('#receiver'), { span: { label: 'Time', options: { s1: '1 s', s4: '4 s' }, value: 's4' } });
// The receiver: each sample's signal over the last few seconds, with what an echo could bring back.
animate(() => {
  const { ctx, w, h } = fit($('#receiver'));
  ctx.clearRect(0, 0, w, h);
  const secs = viewLevel() === 2 ? +rxTools.span.slice(1) : WINDOW, t1 = now(), t0 = t1 - secs;
  const F = axes(ctx, w, h, { x: { lo: -secs, hi: 0, name: 'time', unit: 's', words: ['earlier', 'now'] }, y: { lo: 0, hi: 1, name: 'signal |M⊥|', unit: 'of M₀', words: ['quiet', 'loud'] } });
  const X = (t) => F.X(t - t1), Y = (a) => F.Y(Math.min(1, Math.abs(a))), top = F.box.t;
  ctx.save(); ctx.beginPath(); ctx.rect(F.box.l, 0, F.box.r - F.box.l, h); ctx.clip();
  // pulses: the strikes' (90°, small) and the pedal's (π, tall)
  ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 2;
  for (const p of pulses) { ctx.beginPath(); ctx.moveTo(X(p), 0); ctx.lineTo(X(p), top + 6); ctx.stroke(); }
  ctx.lineWidth = 1;
  for (const s of strikes) { ctx.strokeStyle = hue(s.key); ctx.beginPath(); ctx.moveTo(X(s.t), 2); ctx.lineTo(X(s.t), top - 2); ctx.stroke(); }
  // each key's trace
  const byKey = new Map();
  for (const p of traces) { if (!byKey.has(p.key)) byKey.set(p.key, []); byKey.get(p.key).push(p); }
  for (const [key, pts] of byKey) {
    ctx.strokeStyle = hue(key);
    ctx.setLineDash([2, 3]); ctx.globalAlpha = 0.6; ctx.beginPath();
    pts.forEach((p, i) => { if (i && p.t - pts[i - 1].t < 0.2) ctx.lineTo(X(p.t), Y(p.bound)); else ctx.moveTo(X(p.t), Y(p.bound)); });
    ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.lineWidth = 1.5; ctx.beginPath();
    pts.forEach((p, i) => { if (i && p.t - pts[i - 1].t < 0.2) ctx.lineTo(X(p.t), Y(p.heard)); else ctx.moveTo(X(p.t), Y(p.heard)); });
    ctx.stroke(); ctx.lineWidth = 1;
  }
  ctx.restore();
  say(ctx, { basic: 'dashed: what a pedal press could bring back', advanced: 'dashed: what an echo can refocus' }, F.box.l + 6, F.box.b - 6, { color: css('--muted') });
  F.read();
}, $('#receiver'));

// The NMR spectrum of the key's magnet: ppm falling to the right, as chemists plot it, and in hertz below.
const specHands = handles(shell, $('#nmrspec')), specTools = viewTools($('#nmrspec'), { unit: { label: 'Shift', options: { ppm: 'ppm', hz: 'Hz' } }, zoom: { label: 'Show', options: { all: 'Every line', one: 'The tallest' } } });
animate(() => {
  const { ctx, w, h } = fit($('#nmrspec'));
  ctx.clearRect(0, 0, w, h);
  specHands.begin(ctx);
  const P = shell.P, names = NAMES[P.sample] ?? [], adv = viewLevel() === 2;
  const ppms = smp.groups.map((g) => g.ppm);
  const f0 = sys.f0, f00 = zero(sys), tall = sys.lines.reduce((a, b) => (b.intensity > a.intensity ? b : a)), mine = ((tall.f - f00) / f0) * 1e6;
  const one = Math.max(30, 4 * widthOf(P, f0)) / (f0 * 1e-6); // ppm: the tallest line's multiplet, 30 Hz each way
  const [lo, hi] = adv && specTools.zoom === 'one' ? [mine - one, mine + one] : [Math.min(...ppms) - 0.45, Math.max(...ppms) + 0.45]; // ppm
  const inHz = adv && specTools.unit === 'hz', at = (ppm) => (inHz ? ppm * 1e-6 * f0 + f00 : ppm);
  const F = axes(ctx, w, h, { x: { lo: at(hi), hi: at(lo), name: inHz ? 'frequency, as heard' : 'chemical shift δ', short: inHz ? 'frequency' : 'δ', unit: inHz ? 'Hz' : 'ppm', words: ['higher', 'lower'] }, y: { lo: 0, hi: 1.25, name: 'intensity, of the tallest', short: 'intensity', words: [null, 'louder'] } });
  const { l: pad, r: right, t: top, b: base } = F.box, wide = right - pad, X = (ppm) => pad + ((hi - ppm) / (hi - lo)) * wide, hzPerPx = ((hi - lo) * 1e-6 * f0) / Math.max(1, wide);
  const width = Math.max(widthOf(P, f0), 1.5 * hzPerPx); // Hz: at least a pixel or two
  const n = Math.max(2, Math.floor(wide)), ys = new Float64Array(n + 1);
  const gauss = P.profile === 'gauss', box = P.profile === 'gradient';
  for (const l of sys.lines) {
    if (Math.abs(l.intensity) < 1e-5) continue;
    const c = (l.f - f00) / f0 * 1e6, i0 = Math.max(0, Math.floor((hi - c - 8 * width / (f0 * 1e-6)) / (hi - lo) * n)), i1 = Math.min(n, Math.ceil((hi - c + 8 * width / (f0 * 1e-6)) / (hi - lo) * n));
    for (let i = i0; i <= i1; i++) {
      const d = ((hi - (i / n) * (hi - lo)) - c) * 1e-6 * f0; // Hz from the line
      const x = d / width;
      ys[i] += l.intensity * (gauss ? Math.exp(-4 * Math.LN2 * x * x) : box ? 1 / (1 + (2 * x) ** 16) : 1 / (1 + 4 * x * x));
    }
  }
  let most = 0;
  for (const y of ys) most = Math.max(most, y);
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.3; ctx.beginPath();
  for (let i = 0; i <= n; i++) { const y = F.Y(ys[i] / most); if (i) ctx.lineTo(pad + (i * wide) / n, y); else ctx.moveTo(pad, y); }
  ctx.stroke(); ctx.lineWidth = 1;
  smp.groups.forEach((g, i) => { if (g.ppm > lo && g.ppm < hi) say(ctx, { advanced: names[i] }, X(g.ppm), top + 11, { align: 'center' }); });
  // the strongest line's side, on whichever has more room, half its width off its middle: the field's spread, over
  // what T₂ leaves anyway (a field so poor that the line's side is off the picture leaves the ring at the edge)
  const mid = X(mine), to = mid < w / 2 ? 1 : -1;
  const side = Math.max(pad, Math.min(right, mid + (to * width) / 2 / hzPerPx)), there = Math.max(0, Math.min(n, Math.round(((side - pad) * n) / wide)));
  specHands.handle({ x: side, y: F.Y(ys[there] / most), params: ['shim'], cursor: 'ew-resize', set: (x) => {
    const W = 2 * to * (Math.max(pad, Math.min(right, x)) - mid) * hzPerPx, shim = (W - (widthOf(P, f0) - spreadOf(P, f0))) / (1e-9 * f0);
    return { shim: W > 1.51 * hzPerPx ? shim : Math.min(P.shim, shim) }; // (sharper than a pixel shows: no wider for being touched)
  } });
  F.read();
}, $('#nmrspec'));

// Every key's magnetisation along the field, growing back toward equilibrium by T₁.
const mzHands = handles(shell, $('#mz'));
animate(() => {
  const { ctx, w, h } = fit($('#mz'));
  ctx.clearRect(0, 0, w, h);
  mzHands.begin(ctx);
  const P = shell.P, t = now(), n = 88, cs = [24, 36, 48, 60, 72, 84, 96, 108];
  const F = axes(ctx, w, h, { x: { lo: 20.5, hi: 108.5, name: 'key', ticks: cs, format: (v) => noteName(Math.round(v)), words: ['low notes', 'high notes'] }, y: { lo: -1, hi: 1, name: 'M_z, along the field', short: 'M_z', unit: 'of M₀', words: ['flipped', 'ready'] } });
  const pad = F.box.l, right = F.box.r, mid = F.Y(0), amp = mid - F.Y(1), bw = (right - pad) / n;
  ctx.strokeStyle = css('--muted'); ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.moveTo(pad, mid); ctx.lineTo(right, mid); ctx.stroke(); ctx.globalAlpha = 1;
  for (let i = 0; i < n; i++) {
    const key = 21 + i, s = mzOf.get(key);
    const mz = s ? 1 - (1 - s.mz) * Math.exp(-(t - s.t) / P.t1) : 1;
    ctx.fillStyle = mz >= 0 ? css('--accent') : css('--accent-2');
    ctx.globalAlpha = key === focus ? 1 : 0.7;
    const y = mid - mz * amp;
    ctx.fillRect(pad + i * bw + 0.5, Math.min(mid, y), Math.max(1, bw - 1), Math.max(1, Math.abs(y - mid)));
  }
  ctx.globalAlpha = 1;
  // where the hardest strike leaves a rested key: M₀ cos θ
  const left = mid - Math.cos((P.flip * Math.PI) / 180) * amp;
  ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.5; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(pad, left); ctx.lineTo(right, left); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  say(ctx, { basic: 'how far the hardest strike tips it', advanced: `M₀ cos θ, θ = ${P.flip.toFixed(0)}°` }, right - 20, left + (left > mid ? -6 : 14), { align: 'right' });
  mzHands.handle({ x: right - 9, y: left, params: ['flip'], cursor: 'ns-resize', set: (_, y) => ({ flip: (Math.acos(Math.max(-1, Math.min(1, (mid - y) / amp))) * 180) / Math.PI }) });
  F.read(({ x, y }) => `${noteName(Math.round(x))} · ${number(y, 2)} M₀`);
}, $('#mz'));

update();
