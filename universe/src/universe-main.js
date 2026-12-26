// universe-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { colourKey, frame, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { tunedFreq } from '../../shared/tuning.js';
import { INSTRUMENT } from './universe-instrument.js';
import { wasmModel } from './universe-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum });
const H = model.HARMONICS, NT = model.NT, FADE_FROM = 4 * Math.PI, FADE_TO = 6 * Math.PI, WELLS_TO = Math.PI; // (as universe-engine.cpp)
let focus = 60, sent = null, state = null, stateAt = 0;
let uni = null, bg = null, curve = null, curveFor = '', curveTimer = 0;
let offered = '', offerTimer = 0, play = null;

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => { spectrum.setAnalyser(a.analyser); sent = null; offered = ''; offerFamily(); },
  // the universe the engine plays, built here once for each cosmology, so the audio thread needn't
  noteData: (key, vel, P) => {
    const u = model.universe(P);
    if (sent === u.id) return undefined;
    sent = u.id;
    return u.offer;
  },
  onNoteOn: (key) => { focus = key; state = null; update(); },
  onParam: () => update(),
  onMessage: (m) => { if (m.type === 'state' && m.key === focus) { state = m; stateAt = performance.now(); } },
});

const j0 = (x) => (Math.abs(x) < 1e-4 ? 1 - (x * x) / 6 : Math.sin(x) / x);
const j1 = (x) => (Math.abs(x) < 1e-3 ? x / 3 : Math.sin(x) / (x * x) - Math.cos(x) / x);

function update() {
  const P = shell.P;
  uni = model.universe(P);
  bg = model.background(P);
  const f1 = tunedFreq(P, focus);
  const top = Math.min(20000, 0.45 * 48000);
  spectrum.set(f1, Array.from({ length: H }, (_, m) => ({ f: (m + 1) * f1, alpha: m % 2 ? 0.35 : 0.75 })).filter((x) => x.f < top));
  $('#focus-name').textContent = noteName(focus);
  const id = uni.id;
  if (curveFor !== id) { clearTimeout(curveTimer); curveTimer = setTimeout(() => buildCurve(P, id), 150); }
  table();
  offerFamily();
}

// A note's own slide plays its baryons from the family of universes about them, which differ
// from the knob's in their baryons alone (universe-engine.h): built here once the other
// ingredients settle, one universe at a time, and offered to the engine, so the audio thread
// needn't build them.
function offerFamily() {
  const P = shell.P, id = model.familyId(P);
  if (P.slideOn === false || !shell.audio || offered === id) return;
  clearTimeout(offerTimer);
  let j = 0;
  const next = () => {
    if (model.familyId(shell.P) !== id || !shell.audio) return;
    shell.post(model.rung(shell.P, j).offer);
    if (++j < model.RUNGS) offerTimer = setTimeout(next, 25);
    else offered = id;
  };
  offerTimer = setTimeout(next, 300);
}
// The universe the struck note plays, where its own slide has moved its baryons: the two of the
// family about them, blended in log ω_b as the engine blends them (once the page has built them);
// null for the knob's. Once its light is free, the one it left.
function slid(t) {
  if (t.streaming) return play?.key === state?.key ? play : null;
  const b = state?.baryons;
  const R = model.RUNGS, lo = model.rungBaryons(0), hi = model.rungBaryons(R - 1);
  if (!(b > 0) || performance.now() - stateAt > 300) return (play = null);
  const x = Math.max(0, Math.min(R - 1, ((R - 1) * Math.log(b / lo)) / Math.log(hi / lo))), j = Math.min(Math.floor(x), R - 2);
  if (!model.hasRung(shell.P, j) || !model.hasRung(shell.P, j + 1)) return (play = null);
  const a = model.rung(shell.P, j), c = model.rung(shell.P, j + 1), w = x - j;
  return (play = { key: state.key, baryons: b, a, b: c, w, k1tau: a.k1 * a.tauStar + w * (c.k1 * c.tauStar - a.k1 * a.tauStar) });
}
// harmonic m's temperature and side-to-side part (valueOf) now, in the universe the note plays
function harmonic(m, t, s) {
  if (!s) return valueOf(uni.sky[m - 1], uni.doppler[m - 1], uni.plasma[m - 1], m, t);
  const a = valueOf(s.a.sky[m - 1], s.a.doppler[m - 1], s.a.plasma[m - 1], m, t), b = valueOf(s.b.sky[m - 1], s.b.doppler[m - 1], s.b.plasma[m - 1], m, t);
  return { e: a.e + s.w * (b.e - a.e), q: a.q + s.w * (b.q - a.q) };
}

// The waves between the harmonics too, for the picture: KN wavelengths from long to short, each
// evolved as the engine's harmonics are (in the background update() set).
const KN = 96, HMAX = 12.5;
function buildCurve(P, id) {
  if (model.universe(P).id !== id) return;
  model.background(P);
  const ts = Array.from({ length: NT }, (_, j) => (bg.tauStar * j) / (NT - 1));
  const hs = Array.from({ length: KN }, (_, i) => 0.15 + ((HMAX - 0.15) * i) / (KN - 1));
  const rows = hs.map((h) => model.evolve(h * uni.k1, ts));
  curve = { hs, sky: rows.map((r) => Float32Array.from(r, (o) => o.sky)), doppler: rows.map((r) => Float32Array.from(r, (o) => o.doppler)), plasma: rows.map((r) => Float32Array.from(r, (o) => o.plasma)) };
  curveFor = id;
}

// Where the struck note is: u (conformal time over recombination's), and once the light is free, x1
function now() {
  const P = shell.P;
  if (!state) return { u: 1, x1: 0, streaming: false, idle: true };
  const dt = (performance.now() - stateAt) / 1000;
  if (!state.streaming) return { u: Math.min(1, state.u + dt / P.recombination), x1: 0, streaming: false };
  const rate = state.released ? Math.PI / P.release : (play?.key === state.key ? play.k1tau : uni.k1 * uni.tauStar) / P.recombination;
  return { u: state.u, x1: state.x1 + dt * rate, xr: state.released ? state.xr + dt * rate : 0, streaming: true, from: state.u };
}
// a wave's temperature and its part that differs from side to side (the Doppler shift, until the light
// is let go) now, from its table rows (sky, doppler, plasma at NT times), as the engine's amplitudes()
function valueOf(sky, dop, pl, h, t) {
  const plasma = shell.P.listener === 'plasma', withDop = !plasma && shell.P.doppler;
  const at = (row, u) => { const j = Math.min(1, u) * (NT - 1), i = Math.min(NT - 2, Math.floor(j)), w = j - i; return row[i] + w * (row[i + 1] - row[i]); };
  if (!t.streaming) return { e: at(plasma ? pl : sky, t.u), q: withDop ? at(dop, t.u) : 0 };
  const x = h * t.x1, fade = t.x1 <= FADE_FROM ? 1 : t.x1 >= FADE_TO ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * (t.x1 - FADE_FROM)) / (FADE_TO - FADE_FROM));
  const a = j0(x), b = j1(x), s = at(sky, t.from), v = plasma || withDop ? at(dop, t.from) : 0, r3 = Math.sqrt(3);
  const wells = !plasma || t.xr >= WELLS_TO ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * t.xr) / WELLS_TO);
  return {
    e: fade * (s * a - r3 * v * b - wells * (s - at(pl, t.from))),
    q: plasma ? 0 : fade * (r3 * s * b + 3 * v * (x < 1e-3 ? 1 / 3 : a - (2 * b) / x)),
  };
}

// the universe's age at conformal time τ (Mpc): ∫ a dτ, with a = Aτ² + Bτ
const MPC_YEARS = 3.0856775814913673e22 / 299792458 / 3.15576e7;
const ageAt = (tau) => (bg.A * tau ** 3 / 3 + bg.B * tau ** 2 / 2) * MPC_YEARS;
const fmtN = (v, d = 0) => v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
function table() {
  const k1 = Math.PI / bg.rsStar;
  const rows = [
    ['Matter–radiation equality', `z = ${fmtN(bg.zEq)}`, 'z = 3402'],
    ['Recombination (the visibility’s peak)', `z = ${fmtN(bg.zStar, 1)}`, 'z = 1089.92'],
    ['The universe’s age then', `${fmtN(bg.ageStar / 1000)} thousand years`, ''],
    ['Sound horizon then, r_s*', `${bg.rsStar.toFixed(1)} Mpc`, '144.43 Mpc'],
    ['Baryon loading then, R*', bg.RStar.toFixed(3), ''],
    ['Damping wavenumber, k_D', `${bg.kdStar.toFixed(4)} Mpc⁻¹ (harmonic ${(bg.kdStar / k1).toFixed(1)})`, '0.1409 Mpc⁻¹'],
    ['First harmonic’s wave, π / r_s*', `${k1.toFixed(4)} Mpc⁻¹, ${(2 * bg.rsStar).toFixed(0)} Mpc long`, ''],
  ];
  $('#cosmo').innerHTML = '<tr><th></th><th>this universe</th><th>Planck 2018</th></tr>'
    + rows.map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join('');
}

// The waves: every wavelength's temperature now, the harmonics as bars, and the history below.
// Where Planck measured the first peaks of the temperature spectrum (2018 results. I, table 5), on the scale of the
// waves: a wave of k = mπ/r_s* is seen at the multipole mπ/θ*, and 100 θ* = 1.0411 (2018 results. VI).
const PLANCK_PEAKS = [220.6, 538.1, 809.8, 1147.8, 1446.8, 1779, 2075].map((l) => (l * 0.010411) / Math.PI);
const waveTools = viewTools($('#waves'), { by: { label: 'Waves by', options: { harmonic: 'Harmonic', k: 'k', l: 'ℓ' }, title: 'k: the wavenumber, per Mpc; ℓ: the multipole it would have on Planck’s sky' } });
const waveHands = handles(shell, $('#waves'));
animate(() => {
  const { ctx, w, h } = fit($('#waves'));
  ctx.clearRect(0, 0, w, h);
  waveHands.begin(ctx);
  if (!uni) return;
  const t = now(), histH = viewLevel() ? 26 : 14, W = Math.max(10, w - 60), hmax = Math.max(4, Math.min(HMAX, Math.floor(W / 28)));
  // the scale: the largest the harmonics reach at recombination
  let top = 0.5;
  for (let m = 0; m < H; m++) top = Math.max(top, Math.abs(uni.sky[m][NT - 1]), Math.abs(uni.plasma[m][NT - 1]));
  const by = viewLevel() === 2 ? waveTools.by : 'harmonic', per = { harmonic: 1, k: Math.PI / bg.rsStar, l: Math.PI / 0.010411 }[by]; // (θ* = 0.010411 rad: the sound horizon on Planck's sky)
  // Drawn where gravity's wells are, as the textbooks do (the engine's waves start as hills): a compression is hotter, and up.
  const nu = 0.2271 * shell.P.neutrinos, psi = 20 / (15 + (4 * nu) / (1 + nu)); // the potential every wave starts with
  const F = frame(ctx, w, h - histH, {
    x: { lo: 0, hi: hmax * per, ticks: by === 'harmonic' ? Array.from({ length: hmax }, (_, m) => m + 1) : undefined, name: { harmonic: 'harmonic m, k = mπ/r_s*', k: 'wavenumber k', l: 'multipole ℓ' }[by], short: by === 'harmonic' ? 'harmonic' : undefined, unit: by === 'k' ? 'per Mpc' : '', words: ['long waves', 'short waves'] },
    y: { lo: -1.08 * top / psi, hi: 1.08 * top / psi, name: '(Θ₀ + ψ) / |ψ at the start|', short: '(Θ₀ + ψ) / |ψ|', words: ['cooler', 'hotter'] },
  });
  const X = (m) => F.X(m * per), Y = (v) => F.Y(-v / psi), y0 = Y(0), { l: padL } = F.box, padR = w - F.box.r;
  ctx.strokeStyle = css('--grid');
  ctx.beginPath(); ctx.moveTo(padL, y0); ctx.lineTo(w - padR, y0); ctx.stroke();
  // Planck's peaks, along the top
  ctx.strokeStyle = css('--text'); ctx.fillStyle = css('--muted'); ctx.globalAlpha = 0.8;
  for (const m of PLANCK_PEAKS) if (m <= hmax) { ctx.beginPath(); ctx.moveTo(X(m), 1); ctx.lineTo(X(m), 9); ctx.stroke(); }
  ctx.globalAlpha = 1; say(ctx, { basic: 'the real sky’s', advanced: 'Planck’s peaks' }, X(PLANCK_PEAKS.findLast((m) => m <= hmax)) + 6, 10, { color: css('--muted') });
  // the harmonics: bars, the odd ones (compressions at recombination) in the accent
  const bw = Math.max(3, Math.min(14, W / hmax / 3));
  const own = slid(t);
  for (let m = 1; m <= Math.min(hmax, H); m++) {
    const v = harmonic(m, t, own);
    ctx.fillStyle = m % 2 ? css('--accent') : css('--accent-2');
    ctx.globalAlpha = 0.85;
    const a = Y(v.e);
    ctx.fillRect(X(m) - bw / 2, Math.min(a, y0), bw, Math.abs(a - y0));
    if (v.q) { ctx.globalAlpha = 0.35; const b = Y(v.q); ctx.fillRect(X(m) + bw / 2, Math.min(b, y0), bw / 2, Math.abs(b - y0)); }
    ctx.globalAlpha = 1;
  }
  // every wave between them (the knob's universe's: not drawn while a note slides its own)
  if (curve && curveFor === uni.id && !own) {
    for (const [part, dash] of [['e', []], ['q', [3, 3]]]) {
      if (part === 'q' && (shell.P.listener === 'plasma' || (!shell.P.doppler && !t.streaming))) continue;
      ctx.strokeStyle = css('--text'); ctx.globalAlpha = part === 'e' ? 0.75 : 0.45; ctx.setLineDash(dash);
      ctx.beginPath();
      curve.hs.forEach((hh, i) => {
        if (hh > hmax + 0.2) return;
        const v = valueOf(curve.sky[i], curve.doppler[i], curve.plasma[i], hh, t)[part];
        if (i) ctx.lineTo(X(hh), Y(v)); else ctx.moveTo(X(hh), Y(v));
      });
      ctx.stroke();
    }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  // the history: from the beginning to recombination (and the light streaming away after)
  F.read(({ x, y }) => `${by === 'harmonic' ? `m = ${x.toFixed(1)}` : by === 'k' ? `k = ${x.toFixed(4)} per Mpc` : `ℓ = ${x.toFixed(0)}`} · ${y.toFixed(2)}`);
  const hy = h - histH + 6, hx0 = padL, hx1 = w - padR - 40, HX = (u) => hx0 + (hx1 - hx0) * Math.min(1, u);
  ctx.strokeStyle = css('--grid'); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(hx0, hy); ctx.lineTo(hx1, hy); ctx.stroke();
  ctx.strokeStyle = css('--accent'); ctx.beginPath(); ctx.moveTo(hx0, hy); ctx.lineTo(HX(t.streaming ? t.from : t.u), hy); ctx.stroke();
  ctx.lineWidth = 1;
  const ueq = bg.tauEq / bg.tauStar;
  ctx.fillStyle = css('--muted');
  if (ueq < 1) { ctx.fillRect(HX(ueq) - 0.5, hy - 5, 1, 10); say(ctx, { basic: 'dark matter takes over', advanced: 'equality' }, Math.min(HX(ueq) + 9, hx1 - 110), hy + 14, { color: css('--muted') }); }
  // Equality's place: with a the scale factor, a/a_eq = (1 + (√2 − 1)τ/τ_eq)² − 1, and a_eq goes as 1 over all the
  // matter there is. More dark matter: sooner.
  waveHands.handle({ x: HX(ueq), y: hy, params: ['darkMatter'], cursor: 'ew-resize', set: (x) => {
    const u = Math.max(0.02, (x - hx0) / (hx1 - hx0)), sinceEq = (1 + bg.zEq) / (1 + bg.zStar), want = (1 + (Math.SQRT2 - 1) / u) ** 2 - 1;
    return { darkMatter: ((shell.P.darkMatter + shell.P.baryons) * want) / sinceEq - shell.P.baryons };
  } });
  ctx.fillRect(HX(1) - 0.5, hy - 6, 1, 12);
  say(ctx, { basic: w > 420 ? 'the light goes free, at 380 000 years' : null, advanced: 'recombination' }, HX(1), hy + 14, { align: 'right', color: css('--muted') });
  const label = t.idle ? 'at recombination' : t.streaming ? 'the light streams away' : `${fmtN(ageAt(t.u * bg.tauStar))} years`;
  if (t.streaming) say(ctx, { basic: '→ free', advanced: '→ free' }, hx1 + 6, hy + 3, { color: css('--muted') });
  $('#epoch').textContent = own ? `${label} · its own Ω_b h² = ${own.baryons.toFixed(4)}` : label;
}, $('#waves'));

// The sky: a patch made of the note's waves, in every direction, coloured as the microwave
// background's maps are.
const SKY = 80, MAXH = 12;
let sky = null;
function skyWaves() {
  let seed = 12345;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const waves = [];
  const span = 3; // the patch: three sound horizons across, so harmonic m's wave (k = mπ / r_s*) turns 3πm across it
  for (let m = 1; m <= MAXH; m++) {
    const n = 2 + m;
    for (let d = 0; d < n; d++) {
      const th = 2 * Math.PI * rnd(), ph = 2 * Math.PI * rnd(), kx = Math.PI * m * Math.cos(th) * span, ky = Math.PI * m * Math.sin(th) * span;
      const c = new Float32Array(SKY * SKY), s = new Float32Array(SKY * SKY);
      for (let j = 0; j < SKY; j++) for (let i = 0; i < SKY; i++) { const a = (kx * i + ky * j) / SKY + ph; c[j * SKY + i] = Math.cos(a); s[j * SKY + i] = Math.sin(a); }
      waves.push({ m, c, s, w: 1 / Math.sqrt(n) });
    }
  }
  return waves;
}
const field = new Float32Array(SKY * SKY);
const offscreen = document.createElement('canvas');
offscreen.width = offscreen.height = SKY;
let skyTop = 1;
// Planck's colours: blue, through white, to orange and red
const CMB = [[0, 0, 0.55], [0.1, 0.45, 1], [0.85, 0.92, 1], [1, 0.85, 0.45], [1, 0.4, 0.05], [0.6, 0, 0]];
function cmb(v) {
  const x = Math.max(0, Math.min(0.9999, 0.5 + 0.5 * v)) * (CMB.length - 1), i = Math.floor(x), f = x - i;
  return CMB[i].map((a, k) => 255 * (a + f * (CMB[i + 1][k] - a)));
}
const skyTools = viewTools($('#sky'), { size: { label: 'Size in', options: { mpc: 'Mpc', deg: 'Degrees' }, title: 'Degrees: as wide as it would look on our sky' } });
animate(() => {
  const { ctx, w, h } = fit($('#sky'));
  ctx.clearRect(0, 0, w, h);
  if (!uni) return;
  sky ??= skyWaves();
  const t = now(), tilt = 0.5 * (shell.P.tilt - 2), own = slid(t);
  const amp = Array.from({ length: MAXH }, (_, m) => {
    const v = harmonic(m + 1, t, own);
    return { e: v.e * (m + 1) ** tilt, q: v.q * (m + 1) ** tilt };
  });
  field.fill(0);
  for (const wv of sky) {
    const { e, q } = amp[wv.m - 1], a = e * wv.w, b = q * wv.w;
    if (!a && !b) continue;
    const c = wv.c, s = wv.s;
    for (let i = 0; i < field.length; i++) field[i] += a * c[i] + b * s[i];
  }
  let mx = 0;
  for (let i = 0; i < field.length; i++) mx = Math.max(mx, Math.abs(field[i]));
  skyTop = Math.max(mx, skyTop * 0.98, 1e-6);
  const g = offscreen.getContext('2d'), img = g.createImageData(SKY, SKY);
  for (let i = 0; i < field.length; i++) { const [r, gg, b] = cmb(field[i] / skyTop); img.data[4 * i] = r; img.data[4 * i + 1] = gg; img.data[4 * i + 2] = b; img.data[4 * i + 3] = 255; }
  g.putImageData(img, 0, 0);
  const side = Math.max(4, Math.min(w, h)), left = (w - side) / 2;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(offscreen, left, 0, side, side);
  const deg = viewLevel() === 2 && skyTools.size === 'deg', wide = deg ? ((3 * bg.rsStar) / 13873) * (180 / Math.PI) : 3 * bg.rsStar; // (13 873 Mpc: how far off the microwave background is)
  scaleBar(ctx, left + 10, side - 10, wide / side, deg ? '°' : 'Mpc', { want: side * 0.35 });
  const beside = left > 120, kx = beside ? 10 : left + 10;
  colourKey(ctx, kx, 8, { at: (u) => `rgb(${cmb(2 * u - 1).map(Math.round).join(',')})`, lo: '−1', hi: '1', name: 'δT, of its most', words: ['cooler', 'hotter'], width: 90 });
  say(ctx, { advanced: 'three sound horizons across' }, beside ? 10 : left + side - 8, beside ? side - 10 : side - 10, { align: beside ? 'left' : 'right' });
}, $('#sky'));

update();
