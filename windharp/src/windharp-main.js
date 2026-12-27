// windharp-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, say, scaleBar, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './windharp-instrument.js';
import { TAU, U_REF, U_MAX, AIR, RE_C } from './windharp-model.js';
import { wasmModel } from './windharp-wasm.js';

// The views draw what the engine plays: its model, the same C++, built as WebAssembly.
const phys = await wasmModel();
const shedding = (U, D) => phys.shedding(U, D);

const $ = (s) => document.querySelector(s);
let focus = 60, harp = null, analyser = null;
const spectrum = new SpectrumView($('#spectrum'), { fLo: 60, fHi: 8000 });

const shell = createShell({
  ...INSTRUMENT,
  base: 60,
  arrows: { param: 'wind', step: 0.05 },
  holdHint: { ms: 400, text: 'Hold the key: the shutter must stay open while the wind sets the string singing, up to a second in the bass.' },
  onAudio: (a) => { analyser = a.ctx.createAnalyser(); analyser.fftSize = 8192; analyser.smoothingTimeConstant = 0; a.node.connect(analyser); spectrum.setAnalyser(analyser); },
  onNoteOn: (key) => { focus = key; shell.keys.focus?.(key); update(); },
  onParam: () => update(),
  onMessage: (m) => { if (m.type === 'harp') { harp = m; if (m.key >= 0 && m.key !== focus) { focus = m.key; update(); } } },
});

// ---- the focus key's strings and their map (the bands at once; each locked range a frame at a time) --------
// S is the key's first string, the one cut for U_REF; the others of its course are thicker and thinner.
let F = null;
const fmtHz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(f < 100 ? 1 : 0)} Hz`);
function update() {
  const P = shell.P, S = phys.stringDesign(focus, P), id = S.in.join('|'); // the key, the design parameters and the keyboard's tuning
  if (!F || F.id !== id) {
    const strings = phys.courseOffsets(focus, P).map((o) => phys.stringDesign(focus, P, o)), bands = [];
    strings.forEach((s, i) => { for (let n = 1; n <= s.N; n++) { const b = phys.lockBand(s, n); if (b && b.lo < U_MAX * 1.05) bands.push({ ...b, i, range: null, Y: null }); } });
    F = { id, S, strings, bands, next: 0, home: S.n0 };
  }
  const name = noteName(focus);
  $('#map-key').textContent = name; $('#tab-key').textContent = name;
  // the spectrum's markers: the string's modes (the one it locks on at U₀ brighter), and where the key's strings shed now
  spectrum.set(0, [...Array.from(S.f.slice(0, S.N), (f, i) => ({ f, color: css('--accent-2'), alpha: i + 1 === F.home ? 0.9 : 0.35 })), ...F.strings.map((s, i) => ({ f: shedding(P.wind, s.D).fs, color: css('--accent'), alpha: i ? 0.4 : 1 }))]);
  table();
}
function refine() { // one harmonic's locked range per frame
  if (!F || F.next >= F.bands.length) return;
  const b = F.bands[F.next++], S = F.strings[b.i], r = phys.lockedRange(S, b.n);
  b.range = r || { downTo: b.lo, upTo: b.hi, Ymid: 0 };
  b.Y = r ? r.Ymid : phys.lockedAmplitude(S, b.n, b.mid);
  table();
}
function table() {
  if (!F) return;
  const S = F.S, P = shell.P, Re0 = S.Re0, nowU = harp?.Uv || P.wind, own = F.bands.filter((b) => b.i === 0), nowRe = (nowU * S.D) / AIR.nu;
  const row = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;
  $('#info').innerHTML = [
    row('strings to the key', F.strings.length === 1 ? 'one' : `${['', '', 'two', 'three', 'four', 'five'][F.strings.length]}, cut for winds of ${F.strings.map((s) => s.wind * U_REF).sort((x, y) => x - y).map((u) => (u === U_REF ? u : u.toFixed(2))).join(', ')} m/s (what follows is the one for ${U_REF})`),
    row('diameter', `${(S.D * 1e3).toFixed(S.D < 1e-3 ? 3 : 2)} mm nylon${P.mass > 1 ? `, wound (× ${P.mass.toFixed(2)} mass)` : ''}${F.strings.length > 1 ? `; the others ${F.strings.slice(1).map((s) => s.D * 1e3).sort((x, y) => x - y).map((d) => d.toFixed(S.D < 1e-3 ? 3 : 2)).join(', ')}` : ''}`),
    row('length, tension', `${(S.L * 100).toFixed(1)} cm, ${S.T.toFixed(S.T < 100 ? 1 : 0)} N (${(S.stress / 1e6).toFixed(0)} MPa)`),
    row('fundamental', `${fmtHz(S.f0)}, inharmonicity B = ${S.B.toExponential(1)}`),
    row('sounds at U₀', S.unison ? `harmonic ${S.n0} of the unison: ${fmtHz(S.f[S.n0 - 1])}` : `harmonic ${S.n0}: ${fmtHz(S.f[S.n0 - 1])}`),
    row('Reynolds number', `${Re0.toFixed(0)} at ${U_REF} m/s; ${nowRe.toFixed(0)} now${nowRe < RE_C ? ' (no shedding)' : ''}`),
    row('mass ratio m* = m/ρD²', `${S.mu.toFixed(0)}`),
    row('mass–damping m*ζ', `${phys.massDamping(S).toFixed(2)} (Scruton number ${(2 * phys.massDamping(S)).toFixed(2)})`),
  ].join('');
  $('#bands').innerHTML = '<tr><th>n</th><th>f_n</th><th>band (m/s)</th><th>holds (m/s)</th><th>growth</th><th>Ŷ/D</th></tr>'
    + own.map((b) => `<tr><td>${b.n}${b.n === F.home ? ' ◂' : ''}</td><td>${fmtHz(S.f[b.n - 1])}</td><td>${b.lo.toFixed(2)}–${b.hi.toFixed(2)}</td><td>${b.range ? `${b.range.downTo.toFixed(2)}–${b.range.upTo.toFixed(2)}` : '…'}</td><td>${b.growth.toFixed(1)}/s</td><td>${b.Y === null ? '…' : b.Y ? b.Y.toFixed(3) : '—'}</td></tr>`).join('');
  $('#tab-read').textContent = `${S.N} modes, ${S.N} wake stations`;
}

// ---- the lock-in map ------------------------------------------------------------------------------
const mapCv = $('#map'), trail = [];
const mapHands = handles(shell, mapCv);
animate(() => {
  refine();
  if (!F) return;
  const { ctx, w, h } = fit(mapCv);
  ctx.clearRect(0, 0, w, h);
  mapHands.begin(ctx);
  const S = F.S, lv = viewLevel();
  const u0 = 1, u1 = U_MAX, fLo = 0.75 * S.f0, fHi = Math.min(S.f[S.N - 1] * 1.08, shedding(u1, S.D).fs * 1.2);
  const harmonic = (n) => `${n} ${noteName(Math.round(69 + 12 * Math.log2(S.f[n - 1] / 440)))}`, inView = [...S.f].slice(0, S.N).filter((f) => f >= fLo && f <= fHi);
  const F2 = frame(ctx, w, h, {
    x: { lo: u0, hi: u1, name: 'wind', unit: 'm/s', words: ['a breath', 'a strong wind'] },
    y: { lo: fLo, hi: fHi, scale: 'log', name: 'frequency', unit: 'Hz', words: ['low', 'high'] },
    y2: lv === 2 ? { lo: fLo, hi: fHi, scale: 'log', ticks: inView, format: (f) => harmonic(S.f.indexOf(f) + 1), name: 'harmonic of the string' } : null,
  });
  const { X, Y } = F2, { l: padL, t: padT } = F2.box, W = F2.box.r - padL, H = F2.box.b - padT;
  ctx.font = '10px "Forte Sans", system-ui, sans-serif'; ctx.lineWidth = 1;
  // no shedding below Re = 47
  const Uc = (RE_C * AIR.nu) / S.D;
  if (Uc > u0) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(padL, padT, Math.min(W, X(Uc) - padL), H); say(ctx, { basic: 'too slow', advanced: 'Re < 47' }, padL + 4, padT + 13, { color: css('--muted') }); }
  // the wind the keys are tuned for
  ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.moveTo(X(U_REF), padT); ctx.lineTo(X(U_REF), padT + H); ctx.stroke(); ctx.setLineDash([]);
  // harmonics, their bands and locked ranges
  const live = harp && harp.key === focus ? harp : null, lockN = live && live.amp > 0.004 ? live.lock : 0;
  const strings = live ? F.strings.slice(0, live.course) : F.strings; // (a lower Quality plays fewer)
  const lockOf = (i) => (live && live.strings[2 * i + 1] > 0.004 ? live.strings[2 * i] : 0);
  for (let n = 1; n <= S.N; n++) {
    const f = S.f[n - 1]; if (f < fLo || f > fHi) continue;
    ctx.strokeStyle = n === lockN ? css('--accent') : 'rgba(255,255,255,0.16)'; ctx.lineWidth = n === lockN ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(padL, Y(f)); ctx.lineTo(padL + W, Y(f)); ctx.stroke();
    if (n === lockN) say(ctx, { basic: 'singing now', advanced: `locked on ${n}, ${fmtHz(f)}` }, padL + 6, Y(f) - 5, { color: css('--accent') });
  }
  ctx.lineWidth = 1;
  for (const b of F.bands) {
    const f = S.f[b.n - 1]; if (f < fLo || f > fHi || b.lo > u1 || b.i >= strings.length) continue; // (the strings' harmonics are the same, within their stiffness)
    const y = Y(f), th = Math.max(5, Math.min(12, H / 18));
    if (b.range) { ctx.fillStyle = css('--hyst'); ctx.fillRect(X(Math.max(u0, b.range.downTo)), y - th / 2, X(Math.min(u1, b.range.upTo)) - X(Math.max(u0, b.range.downTo)), th); }
    ctx.fillStyle = b.sheds ? css('--band') : 'rgba(255,255,255,0.15)';
    ctx.fillRect(X(Math.max(u0, b.lo)), y - th / 2, Math.max(2, X(Math.min(u1, b.hi)) - X(Math.max(u0, b.lo))), th);
  }
  // each string's Strouhal frequency, the key's first brightest
  ctx.strokeStyle = css('--strouhal');
  strings.forEach((s, i) => {
    ctx.lineWidth = i ? 1 : 1.5; ctx.globalAlpha = i ? 0.4 : 1; ctx.beginPath();
    let started = false;
    for (let k = 0; k <= 200; k++) { const U = u0 + ((u1 - u0) * k) / 200; if (U * s.D < RE_C * AIR.nu) continue; const y = Y(shedding(U, s.D).fs); if (y > padT + H) continue; if (y < padT) break; if (started) ctx.lineTo(X(U), y); else { ctx.moveTo(X(U), y); started = true; } }
    ctx.stroke();
  });
  ctx.lineWidth = 1; ctx.globalAlpha = 1;
  // the wind set, by the axis (the gusts blow about it)
  mapHands.handle({ x: X(shell.P.wind), y: padT + H, params: ['wind'], cursor: 'ew-resize', area: [padL, padT, padL + W, h], set: (x) => ({ wind: u0 + ((x - padL) * (u1 - u0)) / W }) });
  // the wind now, a dot on each string's curve, and the first's recent past
  if (live) {
    const U = live.Uv;
    trail.push(U); if (trail.length > 150) trail.shift();
    ctx.fillStyle = css('--accent-2');
    for (let i = 0; i < trail.length; i++) { const u = trail[i]; if (u < Math.max(u0, Uc) || u > u1) continue; ctx.globalAlpha = (0.3 * i) / trail.length; ctx.beginPath(); ctx.arc(X(u), Y(shedding(u, S.D).fs), 2, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (U >= u0 && U <= u1) {
      const x = X(U);
      strings.forEach((s, i) => {
        const n = lockOf(i);
        ctx.beginPath(); ctx.arc(x, Y(Math.max(fLo, Math.min(fHi, shedding(U, s.D).fs))), i ? 3 : 5, 0, TAU); ctx.fill();
        if (n) { ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, Y(S.f[n - 1]), 7, 0, TAU); ctx.stroke(); ctx.lineWidth = 1; }
      });
    }
    $('#map-read').textContent = `${U.toFixed(2)} m/s · f_s ${fmtHz(shedding(U, live.D).fs)} · ${lockN ? `locked on ${lockN}: ${fmtHz(S.f[lockN - 1])}` : 'not locked'}`;
  } else $('#map-read').textContent = `wind ${shell.P.wind.toFixed(2)} m/s · play a key`;
  say(ctx, { advanced: `tuned for ${U_REF} m/s` }, X(U_REF) + 4, padT + H - 5, { color: css('--muted') });
  F2.read(({ x, y }) => `${x.toFixed(2)} m/s · ${fmtHz(y)}`);
}, mapCv);

// ---- the string and its wake, slowed down --------------------------------------------------------
const stCv = $('#street'), vortices = [], cr = new Float64Array(30), ci = new Float64Array(30), dph = new Float64Array(30);
let psi = 0, lastT = 0;
const streetTools = viewTools(stCv, {
  pace: { label: 'Shown at', options: { '0.35': '0.35 Hz', '0.70': '0.7 Hz', '1.40': '1.4 Hz' }, value: '0.70', title: 'How fast the locked harmonic turns here' },
  swing: { label: 'Swing', options: { '×1': '× 1', '×20': '× 20', '×50': '× 50' }, value: '×20', title: 'How much the string’s motion across the wind is magnified, below' },
});
animate((t) => {
  const adv = viewLevel() === 2, SLOW = adv ? Number(streetTools.pace) : 0.7, times = adv ? Number(streetTools.swing.slice(1)) : 20; // Hz: the locked harmonic, as shown
  const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0; lastT = t;
  const { ctx, w, h } = fit(stCv);
  ctx.fillStyle = css('--air'); ctx.fillRect(0, 0, w, h);
  const m = harp && harp.key === focus ? harp : null;
  const N = m ? m.N : 0, J = m ? m.J : 0;
  const locked = m && m.amp > 0.004;
  // complex amplitudes: a(t) = Re(c e^{iωt}), c = a − i v/ω. Shown slowed down: the locked harmonic (or,
  // unlocked, the string's own harmonic) turns at SLOW Hz, every other mode and the wake in proportion;
  // each display phase advances by its own rate, so nothing jumps when the dominant mode changes.
  let wd = 1;
  if (m) { for (let n = 0; n < N; n++) { cr[n] = m.a[n]; ci[n] = -m.v[n] / m.w[n]; } wd = (locked ? m.w[m.lock - 1] : m.w[(m.home || 1) - 1]) || m.w[0]; }
  for (let n = 0; n < N; n++) dph[n] = (dph[n] + TAU * SLOW * dt * (m.w[n] / wd)) % (TAU * 1e6);
  const topH = Math.round(h * 0.38), x0 = 18, x1 = w - 18, yc = topH * 0.55, ampPx = topH * 0.36;
  // the string from the side
  const Yat = (u) => { let y = 0; if (!m) return 0; for (let n = 0; n < N; n++) { const ph = dph[n]; y += (cr[n] * Math.cos(ph) - ci[n] * Math.sin(ph)) * Math.sin((n + 1) * Math.PI * u); } return y / m.D; };
  const gain = ampPx / 0.12; // Ŷ/D = 0.12 fills the band
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(x0, yc); ctx.lineTo(x1, yc); ctx.stroke();
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i <= 160; i++) { const u = i / 160, y = yc - gain * Math.max(-0.14, Math.min(0.14, Yat(u))); if (i) ctx.lineTo(x0 + u * (x1 - x0), y); else ctx.moveTo(x0, y); }
  ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = css('--muted'); ctx.fillRect(x0 - 6, yc - 10, 5, 20); ctx.fillRect(x1 + 1, yc - 10, 5, 20); // bridge and block
  // the shutter: covers what is not yet uncovered
  if (m) { const xs = x0 + m.x * (x1 - x0); ctx.fillStyle = 'rgba(160,160,170,0.28)'; ctx.fillRect(xs, yc - ampPx - 6, x1 - xs, 2 * ampPx + 12); }
  // wake stations: brightness by swing, ring when shedding in step with the string
  for (let j = 0; j < J; j++) {
    const u = (j + 0.5) / J, x = x0 + u * (x1 - x0), qa = Math.min(3, Math.hypot(m.q[j], m.qv[j] / (m.Om || 1))) / 3;
    ctx.fillStyle = css('--vortex'); ctx.globalAlpha = 0.15 + 0.85 * qa * m.e[j];
    ctx.beginPath(); ctx.arc(x, yc + ampPx + 12, 3 + 3 * qa, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // across the string at its liveliest point: the cylinder and its street
  let ju = 0.5;
  if (m && N) { const n = m.lock || 1; ju = 0.5 / n; }
  const yb = topH + (h - topH) * 0.5, R = Math.max(5, Math.min(16, (h - topH) * 0.09)), cx = Math.max(R * 3, w * 0.16);
  // the swing across the wind, magnified (a locked string moves a few per cent of its diameter)
  const cyl = yb - 2 * R * times * Math.max(-0.12, Math.min(0.12, Yat(ju)));
  const blowing = m && m.x > 0.02 && m.Re > RE_C;
  // the wind arriving: streamlines of potential flow round the cylinder, y = d(1 + R²/(x² + d²)) upstream
  ctx.strokeStyle = 'rgba(143,196,255,0.22)'; ctx.globalAlpha = blowing ? 1 : 0.3;
  for (let k = -3; k <= 3; k++) {
    if (!k) continue;
    const d = k * R * 1.3; ctx.beginPath();
    for (let x = 2; x <= cx; x += 3) { const dx = x - cx, y = cyl + d * (1 + (R * R) / (dx * dx + d * d)); if (x === 2) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // shedding: the wake's phase at the station nearest the antinode, run slowly; a vortex at each half turn
  // the wake sheds at the string's frequency when locked, at its own (κΩ) when not
  const wq = !m ? 1 : locked ? 1 : (0.9944 * (m.Om || wd)) / wd;
  if (blowing) {
    const k0 = Math.floor(psi / Math.PI);
    psi += TAU * SLOW * dt * wq;
    const k1 = Math.min(k0 + 2, Math.floor(psi / Math.PI));
    for (let k = k0 + 1; k <= k1; k++) vortices.push({ x: cx + R * 1.1, y: cyl + (k % 2 ? 1 : -1) * R * 0.55, s: k % 2 ? 1 : -1, a: 0 });
  }
  const lam = 4.3 * 2 * R, speed = lam * SLOW * wq; // spacing ≈ 4.3 D, two vortices per period
  for (const v of vortices) { v.x += speed * dt; v.a += dt; }
  while (vortices.length && (vortices[0].x > w + 2 * R || vortices.length > 60)) vortices.shift();
  for (const v of vortices) {
    const fade = Math.max(0, 1 - (v.x - cx) / (w - cx + R)), r = R * (0.55 + 0.35 * Math.min(1, v.a * SLOW * 2));
    ctx.strokeStyle = v.s > 0 ? css('--vortex') : css('--accent-2'); ctx.globalAlpha = 0.85 * fade; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const th = (i / 40) * TAU * 1.6, rr = (r * i) / 40, ang = v.s * th - v.a * 4 * v.s; const px = v.x + rr * Math.cos(ang), py = v.y + rr * Math.sin(ang); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.lineWidth = 1;
  // the cylinder
  ctx.fillStyle = css('--accent'); ctx.beginPath(); ctx.arc(cx, cyl, R, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(cx, yb - R * 3.2); ctx.lineTo(cx, yb + R * 3.2); ctx.stroke(); ctx.setLineDash([]);
  if (m) {
    $('#street-read').textContent = `${noteName(m.key)} · ${locked ? `locked on harmonic ${m.lock}, swing ${(m.amp * 100).toFixed(1)} % of D` : m.Re < RE_C ? `Re ${m.Re.toFixed(0)}: no shedding` : 'shedding, not locked'} · D ${(m.D * 1e3).toFixed(2)} mm`;
  } else $('#street-read').textContent = 'play a key';
  const muted = css('--muted');
  say(ctx, { basic: 'the string, from the side', advanced: m ? `from the side: ${(F?.S.L ?? 0).toFixed(2)} m long, its swing in diameters D, ±0.12 D to the band` : 'from the side' }, x0, 13, { color: muted });
  say(ctx, { basic: 'cut across: the wind sheds whirls, left and right in turn', advanced: `across it, shown ${m ? Math.round((locked ? m.w[m.lock - 1] : wd) / (TAU * SLOW)) : 1} times slower, the swing × ${times}` }, x0, h - 8, { color: muted });
  if (m) scaleBar(ctx, w - 70, h - 10, (m.D * 1e3) / (2 * R), 'mm', { want: 50 });
}, stCv);

// ---- spectrogram: the shared one, over the strings' range, with the spectrum's markers as ticks ----
new SpectrogramView($('#spec'), { spectrum, fLo: 120, fHi: 6000, dbTop: -35, dbRange: 70 });

update();
