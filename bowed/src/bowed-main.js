// bowed-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { handles, tidy } from '../../shared/handles.js';
import { INSTRUMENT } from './bowed-instrument.js';
import { wasmModel } from './bowed-wasm.js';

import { frame, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
const $ = (s) => document.querySelector(s);
const FS = 48000;

// The views draw what the engine plays: the model in C++, built as WebAssembly. The attack map
// bows the focused key's string alone (settleTime on it, at its oversampled rate).
const phys = await wasmModel();
const spectrum = new SpectrumView($('#spectrum'), { fLo: 40, fHi: 16000, dbTop: -10, dbRange: 90 });
new SpectrogramView($('#spectrogram'), { spectrum });
const KIND = { helmholtz: 'Helmholtz motion', multiple: 'multiple slipping (surface sound)', raucous: 'raucous', none: '—' };
let focus = 60, st = null, mean = null;
const trail = [];

const shell = createShell({
  ...INSTRUMENT,
  base: 48,
  arrows: { param: 'force', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onMessage: (m) => {
    if (m.type !== 'state') return;
    if (m.key !== st?.key) mean = null;
    st = m;
    if (m.active) { trail.push([m.beta, m.FN, m.kind]); if (trail.length > 80) trail.shift(); }
    $('#motion-read').innerHTML = m.active ? `<b>${KIND[m.kind]}</b> · ${m.spp.toFixed(2)} slips/period` : '';
    $('#force-read').textContent = m.active ? `F = ${fmtN(m.FN)}` : '';
    info();
  },
  onNoteOn: (key) => { if (key !== focus) { focus = key; trail.length = 0; update(); } },
  onParam: () => update(),
});

const fmtN = (F) => (F >= 1 ? `${F.toFixed(2)} N` : `${(F * 1000).toFixed(F < 0.01 ? 1 : 0)} mN`);
const design = () => phys.loopDesign(focus, shell.P, FS);
const BETA = INSTRUMENT.groups.flatMap((g) => g.params).find((p) => p.id === 'beta');
const betaAt = (b, L = design()) => tidy(BETA, (b * shell.P.beta) / L.beta); // Bow position for the focused key's wheel at b (the treble wheel stands nearer the bridge)

function update() {
  const L = design();
  $('#focus-name').textContent = noteName(focus);
  $('#attack-name').textContent = noteName(focus);
  spectrum.set(L.fKey, [{ f: L.fKey, alpha: 0.6 }]);
  attackMap.invalidate();
  info();
}

function info() {
  const P = shell.P, L = design(), S = phys.schelleng(L, P), h = phys.helmholtz(L.beta, L.vB);
  const F = st && st.key === focus && st.active ? st.FN : phys.keyForce(focus, P.velocity, P);
  const kind = st && st.key === focus && st.active ? st.kind : 'none';
  const rows = [
    ['string', `${(L.L * 100).toFixed(0)} cm, ${L.T.toFixed(0)} N, ${L.wound ? 'wound' : 'plain'} steel`],
    ['wave speed, Z₀', `${L.c.toFixed(0)} m/s, ${L.Z0.toFixed(3)} kg/s`],
    ['free string', `${L.f0.toFixed(2)} Hz (+${(1200 * Math.log2(L.f0 / L.fKey)).toFixed(1)} ¢; bowing flattens it)`],
    ['decay of free string', `T60 = ${(6.91 / L.sigma1).toFixed(1)} s`],
    ['wheel', `no. ${phys.wheelOf(focus) + 1} of 4: β = ${L.beta.toFixed(3)} (${(L.beta * L.L * 1000).toFixed(0)} mm from bridge), v_B = ${(L.vB * 100).toFixed(0)} cm/s`],
    ['Helmholtz slip', `${(h.vSlip * 100).toFixed(0)} cm/s for ${(L.beta * 100).toFixed(0)} % of each period`],
    ['corner amplitude at wheel', `${(L.vB * (1 - L.beta) * 1000 / L.f0).toFixed(2)} mm peak to peak`],
    ['Schelleng F_min … F_max', `${fmtN(S.Fmin)} … ${fmtN(S.Fmax)}`],
    ['voiced touch', `${fmtN(phys.keyForce(focus, 0.7, { ...P, force: 1 }))} at this speed and place`],
    ['force now', `${fmtN(F)} = ${(F / S.Fmax).toFixed(2)} F_max`],
    ['motion', KIND[kind]],
  ];
  $('#info').innerHTML = rows.map(([k, v], i) => `<dt>${k}</dt><dd${i === rows.length - 1 ? ` class="${kind}"` : ''}>${v}</dd>`).join('');
}

// ---- the string ---------------------------------------------------------------
const cvS = $('#string');
let wheelAngle = 0;
const stringHands = handles(shell, cvS);
const stringTools = viewTools(cvS, { heights: { label: 'Heights', options: { large: 'Enlarged', true: 'True to scale' } } }, { hold: true });
animate(() => {
  if (cvS.offsetParent === null) return;
  const { ctx, w, h } = fit(cvS);
  ctx.clearRect(0, 0, w, h);
  stringHands.begin(ctx);
  const L = design();
  const x0 = 26, x1 = Math.max(x0 + 10, w - 26), yc = h * 0.42, X = (u) => x0 + u * (x1 - x0);
  const xb = X(L.beta), R = Math.max(2, Math.min(h * 0.22, 60));
  // bridge and nut
  ctx.fillStyle = css('--spruce');
  ctx.fillRect(x0 - 8, yc - 3, 8, h * 0.5);
  ctx.fillStyle = css('--muted');
  ctx.fillRect(x1, yc - 3, 6, h * 0.5);
  const lv = viewLevel(), foot = yc + h * 0.5 + 12 > h ? h - 6 : yc + h * 0.5 + 14;
  say(ctx, { basic: 'to the soundboard', advanced: 'bridge, x = 0' }, x0 + 4, foot);
  say(ctx, { basic: 'fixed end', advanced: `nut, x = L = ${(L.L * 100).toFixed(1)} cm` }, x1 - 2, foot, { align: 'right' });
  // the wheel, under the string, turning at the bow speed
  const pressed = st && st.key === focus && st.active && st.FN > 0;
  const wy = yc + R + 3;
  wheelAngle += (L.vB / 0.08) / 60;
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2; ctx.globalAlpha = pressed ? 1 : 0.5;
  ctx.beginPath(); ctx.arc(xb, wy, R, 0, 2 * Math.PI); ctx.stroke();
  ctx.lineWidth = 1;
  for (let k = 0; k < 6; k++) {
    const a = wheelAngle + (k * Math.PI) / 3;
    ctx.beginPath(); ctx.moveTo(xb, wy); ctx.lineTo(xb + R * Math.cos(a), wy + R * Math.sin(a)); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // shape and Helmholtz envelope
  const N = 96, env = new Float64Array(N);
  let emax = 1e-9;
  for (let j = 0; j < N; j++) { env[j] = phys.helmholtzEnvelope((j / (N - 1)) * L.L, L.L, L.beta, L.vB, L.f0); emax = Math.max(emax, env[j]); }
  const shape = st && st.key === focus && st.active ? st.shape : null;
  if (shape) {
    if (!mean || mean.length !== N) mean = Float64Array.from(shape);
    else for (let j = 0; j < N; j++) mean[j] += 0.08 * (shape[j] - mean[j]);
  }
  const g = stringTools.heights === 'true' ? (x1 - x0) / L.L : (h * 0.3) / emax;
  ctx.setLineDash([3, 4]); ctx.strokeStyle = css('--muted');
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    for (let j = 0; j < N; j++) { const Y = yc - g * ((mean ? mean[j] : 0) + (sgn * env[j]) / 2); if (j) ctx.lineTo(X(j / (N - 1)), Y); else ctx.moveTo(X(j / (N - 1)), Y); }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = css('--text'); ctx.lineWidth = 2;
  ctx.beginPath();
  for (let j = 0; j < N; j++) { const Y = yc - g * (shape ? shape[j] : 0); if (j) ctx.lineTo(X(j / (N - 1)), Y); else ctx.moveTo(X(j / (N - 1)), Y); }
  ctx.stroke(); ctx.lineWidth = 1;
  // the corner that runs round the string: where the shape bends most, away from the wheel
  if (shape && lv === 1) {
    let at = 0, most = 0;
    for (let j = 6; j < N - 6; j++) { const bend = Math.abs(shape[j - 5] - 2 * shape[j] + shape[j + 5]); if (bend > most && Math.abs(j / (N - 1) - L.beta) > 0.08) { most = bend; at = j; } }
    const cxx = X(at / (N - 1)), cyy = yc - g * shape[at], ty = yc - h * 0.24, tx = Math.max(x0 + 100, Math.min(x1 - 100, cxx));
    ctx.strokeStyle = css('--accent'); ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(cxx, cyy); ctx.lineTo(tx, ty + 6); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = css('--accent'); ctx.beginPath(); ctx.arc(cxx, cyy, 4, 0, 2 * Math.PI); ctx.fill();
    say(ctx, { basic: 'this corner runs round and round' }, tx, ty, { align: 'center' });
  }
  say(ctx, { basic: 'the wheel rubs the string', advanced: `wheel: β = x/L = ${L.beta.toFixed(3)}, v_B = ${(L.vB * 100).toFixed(0)} cm/s, F = ${fmtN(st && st.key === focus && st.active ? st.FN : phys.keyForce(focus, shell.P.velocity, shell.P))}` }, xb + R + 10, wy + 4);
  if (lv === 2) {
    scaleBar(ctx, x1 - 46, yc - h * 0.08, 1000 / g, 'mm', { want: h * 0.22, vertical: true });
    say(ctx, { advanced: `heights × ${Number(((g * L.L) / (x1 - x0)).toPrecision(2))} · dashed: Helmholtz’s envelope` }, x0, 13, { color: css('--muted') });
  }
  stringHands.handle({ x: xb, y: wy, params: ['beta'], cursor: 'ew-resize', set: (x) => ({ beta: betaAt((x - x0) / (x1 - x0)) }) }); // the wheel's axle
}, cvS);

// ---- Schelleng diagram -----------------------------------------------------------
const cvD = $('#schelleng');
const mapHands = handles(shell, cvD);
const mapTools = viewTools(cvD, { place: { label: 'Wheel at', options: { beta: 'β', cm: 'cm' } } });
animate(() => {
  if (cvD.offsetParent === null) return;
  const { ctx, w, h } = fit(cvD);
  ctx.clearRect(0, 0, w, h);
  mapHands.begin(ctx);
  const P = shell.P, L = design();
  const bLo = 0.02, bHi = 0.5;
  const S = (b) => phys.schelleng({ ...L, beta: b }, P, b, L.vB);
  const fLo = Math.max(1e-5, S(bHi).Fmin / 4), fHi = S(bLo).Fmax * 4;
  const decades = []; for (let e = Math.ceil(Math.log10(fLo)); e <= Math.floor(Math.log10(fHi)); e++) decades.push(10 ** e);
  const cm = mapTools.place === 'cm', at = (b) => (cm ? `${Number((b * L.L * 100).toPrecision(2))}` : String(b));
  const fr = frame(ctx, w, h, {
    x: { lo: bLo, hi: bHi, scale: 'log', ticks: [0.02, 0.05, 0.1, 0.2, 0.5], format: at, name: cm ? 'wheel’s distance from the bridge' : 'wheel’s place β = x/L', unit: cm ? 'cm' : '', words: ['wheel near the bridge', 'nearer the middle'] },
    y: { lo: fLo, hi: fHi, scale: 'log', ticks: decades, format: (F) => (F >= 1 ? String(F) : String(Number(F.toPrecision(1)))), name: 'force on the string', unit: 'N', words: ['lighter', 'pressed harder'] },
  });
  const { X, Y, lv } = fr, { l: pl, t: pt } = fr.box, W = fr.box.r - pl, H = fr.box.b - pt;
  const line = (fn) => { ctx.beginPath(); for (let i = 0; i <= 60; i++) { const b = bLo * (bHi / bLo) ** (i / 60), y = Math.max(pt, Math.min(pt + H, Y(fn(b)))); if (i) ctx.lineTo(X(b), y); else ctx.moveTo(X(b), y); } };
  const fill = (top, bot, color) => {
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const b = bLo * (bHi / bLo) ** (i / 60); ctx.lineTo(X(b), Math.max(pt, Math.min(pt + H, Y(top(b))))); }
    for (let i = 60; i >= 0; i--) { const b = bLo * (bHi / bLo) ** (i / 60); ctx.lineTo(X(b), Math.max(pt, Math.min(pt + H, Y(bot(b))))); }
    ctx.closePath(); ctx.fillStyle = color; ctx.globalAlpha = 0.13; ctx.fill(); ctx.globalAlpha = 1;
  };
  fill(() => fHi, (b) => Math.max(S(b).Fmax, S(b).Fmin), css('--rauc'));
  fill((b) => S(b).Fmax, (b) => Math.min(S(b).Fmax, S(b).Fmin), css('--helm'));
  fill((b) => Math.min(S(b).Fmin, S(b).Fmax), () => fLo, css('--multi'));
  ctx.strokeStyle = css('--rauc'); ctx.lineWidth = 1.5; line((b) => S(b).Fmax); ctx.stroke();
  ctx.strokeStyle = css('--multi'); line((b) => S(b).Fmin); ctx.stroke(); ctx.lineWidth = 1;
  const mid = (b) => Y(Math.sqrt(S(b).Fmax * Math.max(S(b).Fmin, 1e-9)));
  say(ctx, { basic: 'too hard: it scratches', advanced: 'raucous' }, pl + W - 8, Math.max(pt + 14, Y(S(0.2).Fmax) - (lv === 1 ? 26 : 30)), { align: 'right' });
  say(ctx, { basic: 'a clear note', advanced: 'Helmholtz motion: one slip a period' }, X(0.026), mid(0.026) + 4);
  say(ctx, { basic: 'too light: thin and whistling', advanced: 'surface sound: several slips a period' }, X(0.026), Math.min(pt + H - 8, Y(S(0.026).Fmin) + (lv === 1 ? 48 : 54)));
  say(ctx, { advanced: 'F_max ∝ v_B/β' }, X(0.045), Y(S(0.045).Fmax) - 8, { color: css('--rauc') });
  say(ctx, { advanced: 'F_min ∝ v_B/β²' }, X(0.16), Y(S(0.16).Fmin) - 7, { color: css('--multi') });
  ctx.globalAlpha = 1;
  // the hand: where Key pressure as it stands puts this key's force at each place of the wheel
  const hand = (beta, force = P.force) => phys.keyForce(focus, P.velocity, { ...P, beta, force });
  ctx.setLineDash([2, 3]); ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.45;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) { const b = BETA.min * (BETA.max / BETA.min) ** (i / 60), y = Y(hand(b)); if (i) ctx.lineTo(X((b * L.beta) / P.beta), y); else ctx.moveTo(X((b * L.beta) / P.beta), y); }
  ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  // the key: voiced force and the live operating point
  const col = (k) => (k === 'helmholtz' ? css('--helm') : k === 'multiple' ? css('--multi') : k === 'raucous' ? css('--rauc') : css('--muted'));
  for (let i = 0; i < trail.length; i++) {
    const [b, F, k] = trail[i];
    if (!(F > fLo)) continue;
    ctx.fillStyle = col(k); ctx.globalAlpha = (0.5 * i) / trail.length;
    ctx.beginPath(); ctx.arc(X(b), Y(F), 2.5, 0, 2 * Math.PI); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const live = st && st.key === focus && st.active && st.FN > fLo;
  const F = live ? st.FN : phys.keyForce(focus, P.velocity, P);
  ctx.beginPath(); ctx.arc(X(L.beta), Y(Math.max(F, fLo)), 6, 0, 2 * Math.PI);
  if (live) { ctx.fillStyle = col(st.kind); ctx.fill(); }
  say(ctx, { basic: 'you are here' }, X(L.beta), Y(Math.max(F, fLo)) + 24, { align: 'center' });
  fr.read((at, px, py) => { const b = bLo * (bHi / bLo) ** ((px - pl) / W), f = fHi * (fLo / fHi) ** ((py - pt) / H); return `β ${b.toFixed(3)} (${(b * L.L * 100).toFixed(1)} cm) · ${fmtN(f)} · ${Number((f / S(b).Fmax).toPrecision(2))} F_max`; });
  // where the controls put a key at rest: the wheel's place and the force
  mapHands.handle({ x: X(L.beta), y: Y(Math.max(phys.keyForce(focus, P.velocity, P), fLo)), params: ['beta', 'force'], area: [pl, pt, pl + W, pt + H],
    set: (x, y) => { const beta = betaAt(bLo * (bHi / bLo) ** ((x - pl) / W)); return { beta, force: (fHi * (fLo / fHi) ** ((y - pt) / H)) / hand(beta, 1) }; } });
}, cvD);

// ---- bow-point velocity ---------------------------------------------------------------
const cvV = $('#bowv');
const velTools = viewTools(cvV, { time: { label: 'Time', options: { ms: 'ms', periods: 'periods' } }, span: { label: 'Show', value: '3', options: { 1: '1', 3: '3', 8: '8 periods' } } }, { hold: true });
let velShown = null;
animate(() => {
  if (cvV.offsetParent === null) return;
  const { ctx, w, h } = fit(cvV);
  ctx.clearRect(0, 0, w, h);
  const L = design(), vB = L.vB, hz = phys.helmholtz(L.beta, vB);
  const vTop = 1.6 * vB, vBot = 1.25 * hz.vSlip, playing = st && st.key === focus && st.active, periods = Number(velTools.span), inPeriods = velTools.time === 'periods';
  const per = playing ? Math.max(4, st.period) : FS / L.f0, span = Math.min((playing ? st.trace.length : 1e9) - 2, Math.round(periods * per)), ms = (span / FS) * 1000;
  const fr = frame(ctx, w, h, {
    x: { lo: 0, hi: inPeriods ? span / per : ms, name: 'time', unit: inPeriods ? 'periods' : 'ms', words: [null, 'time'] },
    y: { lo: vBot * 100, hi: vTop * 100, name: 'string’s speed under the wheel', unit: 'cm/s', words: ['backwards', 'with the wheel'] },
  }), { box, lv } = fr, Y = (v) => fr.Y(v * 100);
  for (const [v, c] of [[vB, '--helm'], [0, '--grid'], [hz.vSlip, '--multi']]) {
    if (lv === 0 && v) continue;
    ctx.strokeStyle = css(c); ctx.setLineDash(v ? [4, 4] : []); ctx.beginPath(); ctx.moveTo(box.l, Y(v)); ctx.lineTo(box.r, Y(v)); ctx.stroke();
  }
  ctx.setLineDash([]);
  if (playing && velTools.held !== true) { // the last window that starts just before a slip
    const x = st.trace, n = x.length; let end = n - 1;
    for (let i = n - 2; i > span; i--) if (x[i] < 0.5 * vB && x[i - 1] >= 0.5 * vB && i + per * 0.3 < n) { end = Math.min(n - 1, i + Math.round(per * 0.3)); break; }
    velShown = Float64Array.from(x.slice(end - span, end + 1));
  }
  if (velShown?.length > 2) {
    const n = velShown.length - 1, XX = (i) => box.l + ((box.r - box.l) * i) / n;
    ctx.strokeStyle = css('--text'); ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i <= n; i++) { const v = Math.max(vBot, Math.min(vTop, velShown[i])); if (i) ctx.lineTo(XX(i), Y(v)); else ctx.moveTo(XX(i), Y(v)); }
    ctx.stroke(); ctx.lineWidth = 1;
    let from = -1, mid = -1, slip = -1; // the longest stretch stuck, and a slip, for the words
    for (let i = 1, start = 0, most = 0; i <= n; i++) { const stuck = velShown[i] > 0.5 * vB; if (!stuck) { if (i - start > most) { most = i - start; mid = start + most / 2; } start = i + 1; if (slip < 0 && velShown[i] < 0.6 * hz.vSlip && i > n * 0.3) slip = i; } }
    if (mid > 0) say(ctx, { basic: 'stuck: dragged along by the wheel' }, XX(mid), Y(vB) - 9, { align: 'center' });
    if (slip > 0) say(ctx, { basic: 'lets go and snaps back' }, XX(slip), box.b - 5, { align: 'center' });
    fr.read((at, px) => { const i = Math.round(((px - box.l) / (box.r - box.l)) * n); return `${((i / FS) * 1000).toFixed(2)} ms · ${(velShown[i] * 100).toFixed(1).replace('-', '−')} cm/s`; });
  }
  say(ctx, { advanced: `sticks at v_B = ${(vB * 100).toFixed(0)} cm/s` }, box.r - 6, Y(vB) - 7, { align: 'right', color: css('--helm') });
  say(ctx, { advanced: `slips at −v_B(1 − β)/β = ${(hz.vSlip * 100).toFixed(0).replace('-', '−')} cm/s` }, box.r - 6, box.b - 6, { align: 'right', color: css('--multi') });
}, cvV);

// ---- attack map (computed here, a few cells per frame) ---------------------------------
const cvA = $('#attack');
const attackMap = (() => {
  const NX = 14, NY = 12, rises = [], fracs = [];
  for (let i = 0; i < NX; i++) rises.push(0.001 * 150 ** (i / (NX - 1)));
  for (let j = 0; j < NY; j++) fracs.push(0.08 + (0.92 * j) / (NY - 1));
  let grid = new Float64Array(NX * NY), done = 0, Fmax = 1, sig = '';
  const signature = (P) => [focus, P.speed, P.beta, P.mus, P.mud, P.v0, P.memory, P.torsionQ, P.losses, P.mobility].join();
  return {
    rises, fracs, NX, NY,
    invalidate() { const s = signature(shell.P); if (s !== sig) { sig = s; done = 0; grid.fill(NaN); } },
    step(budgetMs) {
      if (done >= NX * NY) return;
      const P = shell.P, L = phys.attackLoop(focus, P);
      Fmax = phys.schelleng(L, P).Fmax;
      const t0 = performance.now();
      while (done < NX * NY && performance.now() - t0 < budgetMs) {
        const i = done % NX, j = Math.floor(done / NX);
        grid[done] = phys.settleTime(focus, P, L.vB, fracs[j] * Fmax, rises[i], 0.5) * L.f0; // in periods
        done++;
      }
    },
    get grid() { return grid; }, get done() { return done; }, get Fmax() { return Fmax; },
  };
})();
attackMap.invalidate();
const attackHands = handles(shell, cvA);
animate(() => {
  if (cvA.offsetParent === null) return;
  attackMap.step(6);
  const { ctx, w, h } = fit(cvA);
  ctx.clearRect(0, 0, w, h);
  attackHands.begin(ctx);
  const { NX, NY, rises, fracs, grid } = attackMap;
  const pl = 44, pr = 70, pt = 6, pb = 24, W = Math.max(1, w - pl - pr), H = Math.max(1, h - pt - pb), cw = W / NX, ch = H / NY;
  const shade = (p) => { // periods to settle → light (fast) … dark (slow)
    if (!Number.isFinite(p)) return 'rgb(30,26,34)';
    const u = Math.min(1, Math.log(1 + p) / Math.log(1 + 60));
    return `rgb(${Math.round(240 - 190 * u)},${Math.round(205 - 160 * u)},${Math.round(160 - 105 * u)})`;
  };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const p = grid[j * NX + i];
    if (Number.isNaN(p)) continue;
    ctx.fillStyle = shade(p);
    ctx.fillRect(pl + i * cw, pt + (NY - 1 - j) * ch, Math.ceil(cw), Math.ceil(ch));
  }
  // cell centres: rise time 1 … 150 ms (log) across, F/F_max 0.08 … 1 up
  const XR = (ms) => pl + (Math.log(ms) / Math.log(150) * (NX - 1) + 0.5) * cw;
  const YF = (f) => pt + H - (((f - fracs[0]) / (fracs[NY - 1] - fracs[0])) * (NY - 1) + 0.5) * ch;
  ctx.font = '10px system-ui, sans-serif'; ctx.fillStyle = css('--muted'); ctx.textAlign = 'center';
  for (const r of [1, 3, 10, 30, 100]) ctx.fillText(`${r}`, XR(r), h - 10);
  ctx.fillText('force rise time (ms)', pl + W / 2, h - 0);
  ctx.textAlign = 'right';
  for (const f of [0.2, 0.4, 0.6, 0.8, 1]) ctx.fillText(`${f.toFixed(1)}`, pl - 4, YF(f) + 3);
  ctx.save(); ctx.translate(10, pt + H / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('F / F_max', 0, 0); ctx.restore();
  // legend
  ctx.textAlign = 'left';
  [[2, '2 periods'], [10, '10'], [40, '40'], [Infinity, 'not settled']].forEach(([p, lab], k) => {
    ctx.fillStyle = shade(p); ctx.fillRect(pl + W + 8, pt + 4 + k * 16, 12, 12);
    ctx.fillStyle = css('--muted'); ctx.fillText(lab, pl + W + 24, pt + 14 + k * 16);
  });
  // this key's touch
  const P = shell.P, rise = phys.riseTime(P.velocity, P.attack) * 1000, frac = phys.keyForce(focus, P.velocity, P) / attackMap.Fmax;
  const xx = XR(Math.max(1, Math.min(150, rise))), yy = YF(Math.max(0.08, Math.min(1.04, frac)));
  attackHands.handle({ x: xx, y: yy, params: ['attack', 'force'], area: [pl, pt, pl + W, pt + H], set: (x, y) => ({
    attack: 150 ** (((x - pl) / cw - 0.5) / (NX - 1)) / (phys.riseTime(P.velocity, 1) * 1000),
    force: ((fracs[0] + (((pt + H - y) / ch - 0.5) / (NY - 1)) * (fracs[NY - 1] - fracs[0])) * attackMap.Fmax) / phys.keyForce(focus, P.velocity, { ...P, force: 1 }),
  }) });
  $('#attack-read').textContent = attackMap.done < NX * NY ? `computing ${Math.round((100 * attackMap.done) / (NX * NY))} %` : `touch: ${rise.toFixed(0)} ms rise, ${frac.toFixed(2)} F_max`;
}, cvA);

update();
