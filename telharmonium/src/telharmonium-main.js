// telharmonium-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './telharmonium-instrument.js';
import { wasmModel } from './telharmonium-wasm.js';
import { tunedFreq } from '../../shared/tuning.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();
const { HARMONICS } = model;
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'), { fLo: 25, fHi: 12000 });
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 60, state = null;
const relays = new Map(); // key → { shaft, teeth, manual, root }, as the engine closed it

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  holdHint: { ms: 400, text: 'Hold the key down: its relay stays closed, and its alternators sound, while it is held.' },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onMessage: (m) => {
    if (m.type === 'state') state = m;
    else if (m.type === 'relay') { if (m.on) relays.set(m.key, m); else relays.delete(m.key); }
  },
  onNoteOn: (key) => { focus = key; update(); },
  onParam: () => update(),
});

const fmtHz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(f < 100 ? 2 : 1)} Hz`);
const dB = (a) => 20 * Math.log10(Math.max(a, 1e-9));

// A shaft's turning rate at full speed: the engine's unit (keyTarget[60 + pc] / 128 teeth).
const unit = (P, pc) => tunedFreq(P, 60 + pc) / 128;
// The alternator a key plays: the engine's own (once its relay closed), or what it would close alone.
function assignOf(key, P) {
  const r = relays.get(key);
  if (r) return { shaft: r.shaft, teeth: r.teeth, manual: r.manual, root: r.root };
  const pc = key % 12, root = P.shafts === 'eight' && !model.built(pc) ? key - 4 : -1;
  return { ...model.assign(key, root), manual: key >= P.split ? 1 : 0, root };
}
// Its harmonics: frequency, the stop's level, and whether the shaft carries the alternator.
function harmonicsOf(key, P) {
  const a = assignOf(key, P), base = a.teeth * unit(P, a.shaft), out = [];
  for (let h = 1; h <= HARMONICS; h++) {
    const f = h * base, level = model.stopLevel(P[`${a.manual ? 'm' : 'a'}${h}`]);
    out.push({ h, f, level, exists: h === 1 || f <= P.top, teeth: a.teeth * h });
  }
  return { ...a, base, harmonics: out };
}

function update() {
  const P = shell.P, k = harmonicsOf(focus, P);
  $('#focus-name').textContent = `${noteName(focus)} · ${NAMES[k.shaft]} shaft`;
  spectrum.set(k.base, k.harmonics.filter((x) => x.exists && x.level > 0).map((x) => ({ f: x.f, alpha: 0.25 + 0.7 * x.level })));
  info();
}

function info() {
  const P = shell.P, k = harmonicsOf(focus, P), et = tunedFreq(P, focus), cents = state?.cents ?? 0;
  const teeth1906 = (t) => (t >= 16 ? `${t / 16}` : `${t}/16`);
  const rpm = unit(P, k.shaft) * 16 * 60;
  const just = k.root >= 0 ? `the just ${(focus - k.root) % 12 === 4 ? 'major third (5 : 4)' : 'minor seventh (7 : 4)'} of ${noteName(k.root)}, ${(1200 * Math.log2(k.base / et)).toFixed(1)} ¢ from equal temperament` : 'its own shaft, equal temperament';
  const on = k.harmonics.filter((x) => x.exists && x.level > 0);
  const rows = [
    ['note', `${fmtHz(k.base)} · ${just}`],
    ['alternator', `${teeth1906(k.teeth)} teeth on the ${NAMES[k.shaft]} shaft (turning ${rpm.toFixed(0)} rpm, counted as the 1906 C-shaft’s)`],
    ['harmonics', on.length ? on.map((x) => `${x.h}: ${fmtHz(x.f)} (${x.level >= 0.999 ? 'full' : `${dB(x.level).toFixed(0)} dB`})`).join(' · ') : 'every stop off'],
    ['missing', k.harmonics.filter((x) => !x.exists).map((x) => x.h).join(', ') || 'none: the shaft carries all eight'],
    ['manual', `${k.manual ? 'II (melody)' : 'I (accompaniment)'}, on its own line`],
    ['motor', `${cents >= 0 ? '+' : ''}${cents.toFixed(2)} ¢ · load ${(100 * (state?.load ?? 0)).toFixed(0)} % of ten full notes`],
  ];
  $('#info').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
}

// ---- views -----------------------------------------------------------------------
const visible = (cv) => cv.offsetParent !== null;
let infoT = 0;
animate((t) => { if (t - infoT > 250 && visible($('#info'))) { infoT = t; info(); } });

// The shafts: each alternator in use, a drum at its place by teeth, lit by how many keys use it;
// its teeth stripes sweep as it turns (slowed down a thousandfold).
const T_LO = 3, T_HI = 15; // log2 of the engine's teeth (A0's own alternator: 8)
animate((t) => {
  const cv = $('#shafts');
  if (!visible(cv)) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const P = shell.P, eight = P.shafts === 'eight', speed = 2 ** ((state?.cents ?? 0) / 1200);
  const use = new Map(); // `${shaft}:${teeth}` → count
  for (const key of relays.keys()) for (const x of harmonicsOf(key, P).harmonics) if (x.exists) {
    const id = `${assignOf(key, P).shaft}:${x.teeth}`;
    use.set(id, (use.get(id) || 0) + (x.level > 0 ? 1 : 0.25));
  }
  const left = viewLevel() ? 20 : 0;
  const F = frame(ctx, w - left, h, { left, x: { lo: 2 ** T_LO, hi: 2 ** T_HI, scale: 'log', name: 'teeth on the alternator', short: 'teeth', words: ['low tones', 'high tones'], ticks: [8, 32, 128, 512, 2048, 8192, 32768], format: String }, y: null, lines: false }), { X } = F;
  const { l: padL, r: right, b: foot, t: headroom } = F.box, rowH = (foot - headroom) / 12;
  const ink = css('--text'), muted = css('--muted'), grid = css('--grid'), acc = css('--accent');
  for (let pc = 0; pc < 12; pc++) {
    const y = headroom + (pc + 0.5) * rowH, missing = eight && !model.built(pc);
    say(ctx, { basic: NAMES[pc], advanced: NAMES[pc] }, 4, y + 3.5, { size: Math.min(11, rowH), color: missing ? muted : ink });
    ctx.strokeStyle = missing ? grid : muted; ctx.setLineDash(missing ? [3, 4] : []);
    ctx.lineWidth = Math.max(1, rowH * 0.12);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(right, y); ctx.stroke();
    ctx.setLineDash([]); ctx.lineWidth = 1;
  }
  const drumW = Math.max(4, Math.min(14, (right - padL) / 60)), drumH = Math.max(3, rowH * 0.72);
  for (const [id, n] of use) {
    const [shaft, teeth] = id.split(':').map(Number), x = X(teeth), y = headroom + (shaft + 0.5) * rowH;
    ctx.globalAlpha = Math.min(1, 0.35 + 0.3 * n);
    ctx.fillStyle = acc; ctx.fillRect(x - drumW / 2, y - drumH / 2, drumW, drumH);
    // the teeth sweeping past: stripes moving at the drum's rate, slowed
    const rate = (teeth * unit(P, shaft) * speed) / 1000, phase = ((t / 1000) * rate) % 1;
    ctx.strokeStyle = css('--accent-ink'); ctx.globalAlpha *= 0.6;
    for (let s = 0; s < 3; s++) {
      const yy = y - drumH / 2 + (((s / 3 + phase) % 1) * drumH);
      ctx.beginPath(); ctx.moveTo(x - drumW / 2, yy); ctx.lineTo(x + drumW / 2, yy); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  F.read(({ x }) => `${Math.round(x)} teeth`);
  const c = state?.cents ?? 0;
  $('#shafts-read').textContent = `motor ${c >= 0 ? '+' : ''}${c.toFixed(1)} ¢ · ${relays.size} key${relays.size === 1 ? '' : 's'} down`;
}, $('#shafts'));

// The buses: each manual's eight, the current one note gets now (the robbing law, with the notes on
// it), over the tick of what a single note gets at that stop.
const busHands = handles(shell, $('#buses')), NOTCHES = [1, 2, 3, 4, 5, 6, 7, 8]; // a stop's notches, 0 its off
const busTools = viewTools($('#buses'), { level: { label: 'Level', options: { db: 'dB', linear: 'Linear' } } });
animate(() => {
  const cv = $('#buses');
  if (!visible(cv)) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  busHands.begin(ctx);
  const P = shell.P, N = [new Array(HARMONICS).fill(0), new Array(HARMONICS).fill(0)];
  for (const key of relays.keys()) { const k = harmonicsOf(key, P); for (const x of k.harmonics) if (x.exists) N[k.manual][x.h - 1]++; }
  const range = 36, linear = viewLevel() === 2 && busTools.level === 'linear', head = 14, half = Math.round((w + (viewLevel() ? 16 : 0)) / 2);
  for (let m = 0; m < 2; m++) {
    const F = frame(ctx, m ? w - half : half, h - head, { left: m ? half : 0, top: head, lines: !m,
      x: { lo: 0.5, hi: HARMONICS + 0.5, name: 'harmonic', words: ['low', 'high tones'], ticks: Array.from({ length: HARMONICS }, (_, i) => i + 1), format: String },
      y: m ? null : linear ? { lo: 0, hi: 1.05, name: 'current, of a full stop', short: 'current' } : { lo: -range, hi: 0, name: 'current, of a full stop', short: 'current', unit: 'dB', words: ['soft', 'loud'] } });
    const { l: x0, r: x1, t: padT, b: foot } = F.box, colW = (x1 - x0) / HARMONICS, Y = (g) => (linear ? foot - ((foot - padT) * g) / 1.05 : padT + ((foot - padT) * -Math.max(-range, dB(g))) / range);
    say(ctx, { basic: m ? 'the melody’s keys' : 'the accompaniment’s keys', advanced: m ? 'II · melody' : 'I · accompaniment' }, x0, 13, { color: css('--muted') });
    for (let i = 0; i < HARMONICS; i++) {
      const level = model.stopLevel(P[`${m ? 'm' : 'a'}${i + 1}`]), n = N[m][i];
      const x = x0 + i * colW + colW * 0.15, bw = colW * 0.7;
      if (level > 0) {
        const g = n ? model.busGain(n, level, P.robbing) : level;
        ctx.fillStyle = m ? css('--accent-2') : css('--accent'); ctx.globalAlpha = n ? 0.9 : 0.25;
        ctx.fillRect(x, Y(g), bw, foot - Y(g));
        ctx.globalAlpha = 1; ctx.strokeStyle = css('--text'); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - 2, Y(level)); ctx.lineTo(x + bw + 2, Y(level)); ctx.stroke(); ctx.lineWidth = 1;
        if (n > 1) say(ctx, { advanced: `×${n}` }, x + bw / 2, Math.min(Y(g), Y(level)) - 4, { align: 'center' });
      }
      // the stop: tapped, its tick goes to the notch nearest that height (0 at the foot)
      const id = `${m ? 'm' : 'a'}${i + 1}`;
      busHands.choice({ box: [x0 + i * colW, padT - 8, x0 + (i + 1) * colW, h], params: [id], name: 'a stop, at the height you want it', set: (_, y) => ({ [id]: y > foot ? 0 : NOTCHES.reduce((a, b) => (Math.abs(Y(model.stopLevel(b)) - y) < Math.abs(Y(model.stopLevel(a)) - y) ? b : a)) }) });
    }
    F.read(({ x }) => `harmonic ${Math.max(1, Math.min(HARMONICS, Math.round(x)))}`);
  }
}, $('#buses'));

// The response from the switchboard to the air, with the focused key's harmonics on it.
const F_LO = 30, F_HI = 10000;
let tapFor = '', tapNow = 1; // the output transformer's tap, as the engine sets it (a long cable's loss is not all made up)
function tapOf(P) {
  const id = `${P.cable} ${P.distance}`;
  if (id !== tapFor) { tapFor = id; tapNow = model.lineTap(P.cable, P.distance); }
  return tapNow;
}
const respTools = viewTools($('#response'), { range: { label: 'Range', options: { d60: '60 dB', d100: '100 dB' } } });
animate(() => {
  const cv = $('#response');
  if (!visible(cv)) return;
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const P = shell.P, top = 10, range = viewLevel() === 2 ? +respTools.range.slice(1) : 60;
  const F = frame(ctx, w, h, { x: { lo: F_LO, hi: F_HI, scale: 'log', name: 'frequency', unit: 'Hz', words: ['low notes', 'high notes'] }, y: { lo: top - range, hi: top, name: 'response', unit: 'dB', words: ['lost', 'gets through'] } });
  const { X, Y, box: { t: padT, b: floor } } = F;
  const tap = tapOf(P);
  const line = (f) => (P.distance > 0 ? model.lineExact(f, P.cable, P.distance).abs / tap : 1);
  const ref = model.receiver(1000, 'telephone').abs * model.horn(1000, 1.8).abs;
  const air = (f) => (model.receiver(f, P.receiver, P.horn > 0).abs * model.horn(f, P.horn).abs * model.voicing(f, P.voicing)) / ref;
  const curve = (fn, dash, color) => {
    ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < 240; i++) { const f = F_LO * (F_HI / F_LO) ** (i / 239), y = Math.max(padT, Math.min(floor, Y(dB(fn(f))))); if (i) ctx.lineTo(X(f), y); else ctx.moveTo(X(f), y); }
    ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
  };
  curve(line, [5, 4], css('--accent-2'));
  curve((f) => line(f) * air(f), [], css('--text'));
  const k = harmonicsOf(focus, P);
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2;
  for (const x of k.harmonics) {
    if (!x.exists || x.level <= 0 || x.f < F_LO || x.f > F_HI) continue;
    const d = dB(x.level * line(x.f) * air(x.f));
    ctx.beginPath(); ctx.moveTo(X(x.f), floor); ctx.lineTo(X(x.f), Math.max(padT, Y(d))); ctx.stroke();
  }
  ctx.lineWidth = 1;
  F.read();
}, $('#response'));

update();
