// abracadabra-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame as axes, number, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { tunedFreq } from '../../shared/tuning.js';
import { INSTRUMENT } from './abracadabra-instrument.js';
import { sci } from './abracadabra-params.js';
import { wasmModel } from './abracadabra-wasm.js';
import { SEG, segment, curve, hum, sigmas } from './abracadabra-search.js';
import { attachVibrations } from '../../shared/vibrations.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();
const K = model.constants, THERMAL = model.thermalFlux(); // μΦ₀ rms

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum });
let focus = 60;
let frame = { at: 0, voices: [] }; // every charged key, from the engine's frames

// The search: the last key struck, mixed down to its axion, averaged in spectra of SEG samples
// (abracadabra-search.js). charge: the most its magnet has held while they were taken.
const search = { key: -1, rate: 64, re: [], im: [], sum: null, n: 0, bins: [], charge: 0 };
function resetSearch(key) { Object.assign(search, { key, re: [], im: [], sum: null, n: 0, charge: 0 }); }

const now = () => performance.now() / 1000;
const faOf = (P, key) => K.SCALE * tunedFreq(P, key);
const fmtHz = (f) => (f >= 1e6 ? `${(f / 1e6).toFixed(3)} MHz` : f >= 1000 ? `${(f / 1000).toFixed(1)} kHz` : `${f.toFixed(f < 10 ? 2 : 1)} Hz`);
const fmtMass = (m) => (m >= 1e-9 ? `${(m * 1e9).toFixed(2)} neV` : `${(m * 1e12).toFixed(0)} peV`);
const fmtFlux = (x) => (x >= 1e5 ? `${(x / 1e6).toFixed(x < 1e7 ? 2 : 1)} Φ₀` : `${x.toFixed(x < 1 ? 3 : x < 1000 ? 1 : 0)} μΦ₀`);
const fmtT = (t) => (t >= 60 ? `${(t / 60).toFixed(1)} min` : t >= 1 ? `${t.toFixed(1)} s` : `${(t * 1000).toFixed(0)} ms`);

const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; update(); },
  onPanic: () => vibrations.stop(),
  onParam: () => { update(); resetSearch(search.key); },
  onMessage: (m) => {
    if (m.type === 'frame') frame = { at: now(), voices: m.voices };
    else if (m.type === 'base') {
      if (m.key !== search.key) resetSearch(m.key);
      search.rate = m.rate;
      search.re.push(...m.re); search.im.push(...m.im);
      while (search.re.length >= SEG) { accumulate(); search.re.splice(0, SEG / 2); search.im.splice(0, SEG / 2); }
    }
  },
});

// The pulse-tube cooler of ABRACADABRA's dilution refrigerator, whose thump shakes the detector
const vibrations = attachVibrations(shell, {
  id: 'abracadabra',
  cooler: 'ABRACADABRA-10 cm hangs in a dilution refrigerator cooled by a pulse-tube cooler: a rotary valve lets helium at high pressure into the cold head and out again 1.4 times a second, and its thump is one of the experiment’s main sources of vibration (Ouellet et al. 2019, the design paper). You hear the valve’s thunk, the gas’s hiss in and its sigh out, and the valve’s motor ticking.',
});

// The bins the search shows: from a little below the axion's rest frequency to well past its
// line, at the segment's resolution.
function binsFor(P, key) {
  const fa = faOf(P, key), mean = model.lineMean(fa, P.halo, K.V_LAB), spread = model.lineSpread(fa, P.halo, K.V_LAB);
  const df = search.rate / SEG, top = Math.min(search.rate / 2 - df, Math.max(8 * df, mean + 4 * spread, P.stream > 0 ? 1.6 * fa * P.streamSpeed ** 2 / (2 * K.C_KMS ** 2) : 0));
  const lo = -Math.max(3 * df, top / 4), bins = [];
  for (let d = Math.floor(lo / df) * df; d <= top; d += df) bins.push(d);
  return bins;
}
function accumulate() {
  const P = shell.P;
  if (!search.sum) { search.bins = binsFor(P, search.key); search.sum = new Float64Array(search.bins.length); }
  segment(search.re, search.im, search.rate, search.bins).forEach((p, b) => { search.sum[b] += p; });
  search.n++;
}

function update() {
  const P = shell.P, f = tunedFreq(P, focus), fa = K.SCALE * f;
  const offset = model.lineMean(fa, P.halo, K.V_LAB);
  spectrum.set(f + offset, [{ f: f + offset, alpha: 0.9 }]);
  $('#focus-name').textContent = noteName(focus);
  const flux = model.pickupFlux(P.coupling, K.RHO_DM, P.field, P.size / 100);
  $('#toroid-read').textContent = `axion ${fmtMass(model.axionMass(fa))}, ${fmtHz(fa)} · coherent for ${fmtT(model.coherenceTime(fa, P.halo, K.V_LAB))} · ${sci(flux / K.PHI0, 1)} Φ₀ in the pickup`;
}

const hue = (key) => `hsl(${(((key - 21) * 47) % 360 + 360) % 360} 70% 66%)`;

// The toroid, seen from above at an angle: its field circling inside it, and the axion's flux
// through the pickup loop in the hole, slowed to a swing a second.
let swing = 0, lastT = now();
animate(() => {
  const { ctx, w, h } = fit($('#toroid'));
  ctx.clearRect(0, 0, w, h);
  const t = now(), dt = Math.min(0.1, t - lastT); lastT = t;
  const P = shell.P, v = frame.voices.find((x) => x.key === focus) ?? frame.voices[frame.voices.length - 1];
  const charge = v ? v.charge : 0, amp = v ? v.field * v.charge : 0;
  swing += 2 * Math.PI * dt;
  const a = amp * Math.cos(swing);
  // ABRACADABRA-10 cm's proportions: 3 to 6 cm in radius, 12 cm tall, the loop 2 cm across the hole
  const sq = 0.42, tilt = Math.sqrt(1 - sq * sq), cx = w / 2;
  const R = Math.max(10, Math.min(w * 0.4, (h - 30) / (2 * sq + (2 * tilt * K.ABRA_H) / (2 * K.ABRA_R_OUT))));
  const Ri = (R * K.ABRA_R_IN) / K.ABRA_R_OUT, H = (R * tilt * K.ABRA_H) / K.ABRA_R_OUT;
  const top = 4 + R * sq + Math.max(0, (h - 22 - 2 * R * sq - H) / 2), bot = top + H, ym = (top + bot) / 2;
  const ell = (r, y, start = 0, end = 2 * Math.PI, ccw = false) => ctx.ellipse(cx, y, r, r * sq, 0, start, end, ccw);
  const copper = css('--accent-2'), axion = css('--accent');
  ctx.strokeStyle = copper; ctx.lineWidth = 1.2;
  // the hole's far wall and floor, seen through the front
  ctx.globalAlpha = 0.45; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ell(Ri, bot, Math.PI, 2 * Math.PI); ctx.stroke();
  ctx.beginPath(); ell(R, bot, Math.PI, 2 * Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - Ri, top); ctx.lineTo(cx - Ri, bot); ctx.moveTo(cx + Ri, top); ctx.lineTo(cx + Ri, bot); ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  // the pickup loop at mid-height, glowing with the flux through it
  const rl = (Ri * K.ABRA_LOOP) / K.ABRA_R_IN;
  ctx.strokeStyle = axion; ctx.lineWidth = 1.5 + 3 * Math.min(1, Math.abs(a)); ctx.globalAlpha = 0.4 + 0.6 * Math.min(1, Math.abs(a));
  ctx.beginPath(); ell(rl, ym); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 1;
  // the axion's field through the hole: an arrow up or down, as long as the flux
  const len = Math.max(-1, Math.min(1, a)) * H * 0.8;
  if (Math.abs(len) > 2) {
    ctx.strokeStyle = axion; ctx.fillStyle = axion; ctx.lineWidth = 2.5;
    const y0 = ym + len / 2, y1 = ym - len / 2, dir = Math.sign(len);
    ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, y1 - dir * 6); ctx.lineTo(cx - 5, y1 + dir * 2); ctx.lineTo(cx + 5, y1 + dir * 2); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 1;
  }
  // the near walls, see-through: the outer one and the hole's
  ctx.strokeStyle = copper; ctx.fillStyle = 'rgba(224,154,90,0.16)';
  ctx.beginPath(); ctx.moveTo(cx - R, top); ctx.lineTo(cx - R, bot); ell(R, bot, Math.PI, 0, true); ctx.lineTo(cx + R, top); ell(R, top, 0, Math.PI); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - R, top); ctx.lineTo(cx - R, bot); ell(R, bot, Math.PI, 0, true); ctx.lineTo(cx + R, top); ctx.stroke();
  ctx.beginPath(); ell(Ri, bot, 0, Math.PI); ctx.stroke();
  // the top face, an annulus, brighter as the magnet charges
  ctx.beginPath(); ell(R, top); ell(Ri, top, 2 * Math.PI, 0, true);
  ctx.fillStyle = `rgba(224,154,90,${0.14 + 0.3 * charge})`; ctx.fill();
  ctx.beginPath(); ell(R, top); ctx.stroke(); ctx.beginPath(); ell(Ri, top); ctx.stroke();
  // the magnet's field circling on the top face, and the effective current along it, which swings
  const N = 18, rm = (R + Ri) / 2;
  for (let i = 0; i < N; i++) {
    const th = (2 * Math.PI * i) / N + 0.15 * t, x = cx + rm * Math.cos(th), y = top + rm * sq * Math.sin(th);
    const tx = -Math.sin(th), ty = Math.cos(th) * sq, m = Math.hypot(tx, ty), ux = tx / m, uy = ty / m, L = Math.min(9, R / 10);
    ctx.globalAlpha = 0.25 + 0.75 * charge; ctx.strokeStyle = copper; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - ux * L, y - uy * L); ctx.lineTo(x + ux * L, y + uy * L); ctx.lineTo(x + ux * L - (ux * 4 - uy * 3), y + uy * L - (uy * 4 + ux * 3)); ctx.stroke();
    if (Math.abs(a) > 0.02) {
      const s = Math.sign(a), r = 1.5 + 3 * Math.min(1, Math.abs(a));
      ctx.globalAlpha = Math.min(1, Math.abs(a)); ctx.fillStyle = axion;
      ctx.beginPath(); ctx.arc(x + s * ux * L * 0.4, y + s * uy * L * 0.4, r, 0, 2 * Math.PI); ctx.fill();
    }
  }
  ctx.globalAlpha = 1; ctx.lineWidth = 1;
  const quiet = { color: css('--muted') };
  say(ctx, { basic: v ? 'dark matter makes the hole hum' : 'a magnet, wound like a doughnut', advanced: `${(P.size < 100 ? `${P.size.toFixed(0)} cm` : `${(P.size / 100).toFixed(1)} m`)} · ${(P.field * charge).toFixed(2)} T of ${P.field.toFixed(P.field < 1 ? 2 : 1)} T` }, 6, h - 6, quiet);
  if (v) say(ctx, { advanced: `${fmtFlux(v.flux * v.field)} at the SQUID · noise ${fmtFlux(v.noise)}` }, w - 6, h - 6, { align: 'right', ...quiet });
  scaleBar(ctx, 10, 22, P.size / 2 / R, 'cm', { want: 60 });
}, $('#toroid'));

// The search: the averaged spectrum near the last key's axion, with the noise floor and the line
// the halo predicts.
const searchHands = handles(shell, $('#search')), searchTools = viewTools($('#search'), { level: { label: 'Level', options: { flux: 'μΦ₀²/Hz', over: 'Over the noise' } } });
animate(() => {
  const { ctx, w, h } = fit($('#search'));
  ctx.clearRect(0, 0, w, h);
  searchHands.begin(ctx);
  const P = shell.P, key = search.key >= 0 ? search.key : focus, fa = faOf(P, key);
  const bins = search.sum ? search.bins : binsFor(P, key), df = search.rate / SEG;
  search.charge = Math.max(search.charge, frame.voices.find((x) => x.key === key)?.charge ?? 0);
  const sig = model.squidFlux(P.coupling, K.RHO_DM, P.field, P.size / 100) * (search.charge || 1);
  const floor = P.noise ** 2;
  // the noise in each bin: the SQUID's, and the resonant circuit's own hum
  const circuit = P.readout === 'resonant' ? { Q: P.q, fa } : null, quiet = linesIn(P, fa, bins, df, circuit);
  const still = quiet.hum.map((v) => floor + THERMAL ** 2 * v);
  // what the halo predicts the bars average to: the line's power in each bin, per Hz, over the noise
  const expect = quiet.line.map((v, b) => still[b] + sig * sig * v);
  const avg = search.sum ? Array.from(search.sum, (v) => v / search.n) : null;
  const over = viewLevel() === 2 && searchTools.level === 'over' && still.every((v) => v > 0), as = (v, b) => (over ? v / still[b] : v); // every bin over its own noise
  const all = [...expect.map(as), ...(avg ?? []).map(as)].filter((v) => v > 0);
  let lo = Math.log10(Math.max(1e-6, Math.min(...all, over ? 1 : floor || 1e9) * 0.5)), hi = Math.log10(Math.max(...all) * 2);
  if (!(hi > lo)) { lo = -2; hi = 2; }
  [lo, hi] = searchHands.steady(over ? 'over' : 'decades', [lo, hi]);
  const F = axes(ctx, w, h, { x: { lo: bins[0] - df / 2, hi: bins[0] + (bins.length - 0.5) * df, name: 'frequency above the axion’s', short: 'frequency', unit: 'Hz', words: ['slow dark matter', 'fast'] }, y: { lo: 10 ** lo, hi: 10 ** hi, scale: 'log', name: over ? 'power over the noise' : 'flux noise power', short: 'power', unit: over ? '' : 'μΦ₀²/Hz', words: ['quiet', 'loud'] } });
  const { X, box: { l: padL, r: right, b: base } } = F, Y = (v) => F.Y(Math.max(v, 10 ** lo));
  if (avg) {
    ctx.fillStyle = css('--accent'); ctx.globalAlpha = 0.85;
    avg.forEach((v, b) => { const x = X(bins[b] - df / 2), y = Y(as(v, b)); ctx.fillRect(x + 0.5, y, Math.max(1, X(df) - X(0) - 1), base - y); });
    ctx.globalAlpha = 1;
  }
  if (floor > 0 || circuit) { ctx.strokeStyle = css('--muted'); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(padL, Y(as(still[0], 0))); still.forEach((v, b) => ctx.lineTo(X(bins[b]), Y(as(v, b)))); ctx.lineTo(right, Y(as(still[still.length - 1], still.length - 1))); ctx.stroke(); ctx.setLineDash([]); }
  ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 1.5; ctx.beginPath();
  expect.forEach((v, b) => { const x0 = X(bins[b] - df / 2), x1 = X(bins[b] + df / 2), y = Y(as(v, b)); if (b) ctx.lineTo(x0, y); else ctx.moveTo(x0, y); ctx.lineTo(x1, y); });
  ctx.stroke(); ctx.lineWidth = 1;
  // the floor is the SQUID's noise, squared
  if (!over) searchHands.handle({ x: right - 8, y: Y(floor), params: ['noise'], cursor: 'ns-resize', set: (_, y) => ({ noise: y >= base ? 0 : Math.sqrt(F.unY(y)) }) });
  F.read();
  // the readout: how long it has averaged, and how far the axion's bins stand above the noise
  let read = `${noteName(key)}: hold a key to average`;
  if (avg && search.n > 0) {
    const picked = expect.flatMap((v, b) => (v > still[b] * 1.05 ? [b] : []));
    const T = (SEG / search.rate) * (search.n + 1) / 2;
    read = `${noteName(key)}: ${search.n} spectr${search.n === 1 ? 'um' : 'a'}, ${T.toFixed(0)} s`;
    if (still.every((v) => v > 0) && picked.length) read += ` · the axion’s bins ${sigmas(avg.map((v, b) => v / still[b]), picked, 1, search.n).toFixed(1)} σ above the noise`;
  }
  $('#search-read').textContent = read;
}, $('#search'));

// The line in the search's bins, and the resonant circuit's hum, worked out again only when something in them changes.
let linesAt = '', lines = null;
function linesIn(P, fa, bins, df, circuit) {
  const at = [fa, P.halo, P.stream, P.streamSpeed, bins[0], bins.length, df, circuit?.Q].join();
  if (at !== linesAt) {
    linesAt = at;
    lines = {
      line: curve((d, v0, vlab) => model.lineBelow(d, fa, v0, vlab), bins, df, { v0: P.halo, vlab: K.V_LAB, share: P.stream, vs: P.streamSpeed, sigma: K.STREAM_SIGMA, circuit }),
      hum: circuit ? hum(bins, df, circuit) : bins.map(() => 0),
    };
  }
  return lines;
}

// Where it sits: coupling against mass, log–log.
const planeHands = handles(shell, $('#plane')), planeTools = viewTools($('#plane'), { mass: { label: 'Axion', options: { ev: 'Mass, eV', hz: 'Frequency, Hz' } } }), HZ_PER_EV = 2.417989e14; // e/h
animate(() => {
  const { ctx, w, h } = fit($('#plane'));
  ctx.clearRect(0, 0, w, h);
  planeHands.begin(ctx);
  const P = shell.P, m0 = -11, m1 = -6, g0 = -20, g1 = -5, k = viewLevel() === 2 && planeTools.mass === 'hz' ? HZ_PER_EV : 1;
  const F = axes(ctx, w, h, { x: { lo: k * 10 ** m0, hi: k * 10 ** m1, scale: 'log', name: k > 1 ? 'the axion’s frequency' : 'the axion’s mass', short: k > 1 ? 'frequency' : 'mass', unit: k > 1 ? 'Hz' : 'eV', ...(k > 1 ? { format: number } : {}), words: ['lighter', 'heavier'] }, y: { lo: 10 ** g0, hi: 10 ** g1, scale: 'log', name: 'coupling to photons, g', short: 'g', unit: 'GeV⁻¹', words: ['shy', 'easy to see'] } });
  const X = (m) => F.X(k * m), { Y, box: { l: padL, r: right, t: top, b: base } } = F, quiet = { color: css('--muted') };
  // the keyboard's masses
  const kLo = model.axionMass(faOf(P, 21)), kHi = model.axionMass(faOf(P, 108));
  ctx.fillStyle = css('--accent'); ctx.globalAlpha = 0.08; ctx.fillRect(X(kLo), top, X(kHi) - X(kLo), base - top); ctx.globalAlpha = 1;
  // CAST and the stars: everything above is ruled out
  ctx.fillStyle = css('--muted'); ctx.globalAlpha = 0.18; ctx.fillRect(padL, top, right - padL, Y(6.6e-11) - top); ctx.globalAlpha = 1;
  say(ctx, { basic: 'already ruled out', advanced: 'CAST, stars: ruled out' }, padL + 5, Y(6.6e-11) - 5, quiet);
  // ABRACADABRA-10 cm: the masses its two runs searched, and its best limit
  ctx.strokeStyle = css('--accent-2'); ctx.fillStyle = css('--accent-2');
  const yA = Y(3.2e-11);
  ctx.beginPath(); ctx.moveTo(X(0.31e-9), yA + 8); ctx.lineTo(X(0.31e-9), yA + 12); ctx.lineTo(X(8.27e-9), yA + 12); ctx.lineTo(X(8.27e-9), yA + 8); ctx.stroke();
  ctx.beginPath(); ctx.arc(X(2.99e-9), yA, 3, 0, 2 * Math.PI); ctx.fill();
  say(ctx, { basic: 'the real search', advanced: 'ABRACADABRA-10 cm' }, X(8.27e-9) + 5, yA + 16, { color: css('--accent-2') });
  // the QCD axion: g = (α / 2π f_a) |E/N − 1.92|, m = 5.70 μeV × 10¹² GeV / f_a (KSVZ: E/N = 0; DFSZ: 8/3)
  const qcd = (m, c) => ((7.2973525693e-3 / (2 * Math.PI)) * c * m) / (5.7e-6 * 1e12);
  ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.6;
  for (const c of [1.92, Math.abs(8 / 3 - 1.92)]) { ctx.beginPath(); ctx.moveTo(X(10 ** m0), Y(qcd(10 ** m0, c))); ctx.lineTo(X(10 ** m1), Y(qcd(10 ** m1, c))); ctx.stroke(); }
  ctx.globalAlpha = 1; say(ctx, { basic: 'where theory expects it', advanced: 'QCD axion: KSVZ, DFSZ' }, X(3e-8), Y(qcd(3e-8, 1.92)) - 8, { align: 'center' });
  // this universe's coupling, and the keys sounding
  ctx.strokeStyle = css('--accent'); ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(kLo), Y(P.coupling)); ctx.lineTo(X(kHi), Y(P.coupling)); ctx.stroke(); ctx.setLineDash([]);
  for (const v of frame.voices) { ctx.fillStyle = hue(v.key); ctx.beginPath(); ctx.arc(X(model.axionMass(faOf(P, v.key))), Y(P.coupling), 3 + 3 * Math.min(1, v.field * v.charge), 0, 2 * Math.PI); ctx.fill(); }
  planeHands.handle({ x: X(kHi) + 9, y: Y(P.coupling), params: ['coupling'], cursor: 'ns-resize', set: (_, y) => ({ coupling: F.unY(y) }) });
  say(ctx, { basic: 'this keyboard', advanced: 'the keys' }, X(kLo), Y(P.coupling) - 8, { color: css('--accent') });
  F.read();
}, $('#plane'));

update();
