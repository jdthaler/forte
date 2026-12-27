// pyrophone-views.js — the page's drawings: the bifurcation diagram, the tube
// with its standing wave, and the phase portrait of mode 1.

import { fit, css } from '../../shared/views.js';
import { frame, number, say, viewLevel, viewTools } from '../../shared/plot.js';
import { betaOn, flowShape, pressureShape } from './pyrophone-model.js';

const roundTo = (v) => +v.toPrecision(2);
const FONT = '10px "Forte Sans", system-ui, sans-serif';
const line = (ctx, pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
const dot = (ctx, x, y, r, fill = true) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); if (fill) ctx.fill(); else ctx.stroke(); };

// The β axis is logarithmic and spans the threshold and every key's operating point. It is
// measured from the flames' own unit, so while the flame is dragged along the tube its gain stays
// put and the threshold and the fold slide past it.
export function betaRange(tune, P) {
  const r = tune.betaRef;
  return [0.12 * r, Math.max(2.4 * r, tune.mode ? 1.3 * tune.betaH : 0, 1.25 * betaOn(P, 1, r, tune.betaMax))];
}

// ---- bifurcation diagram ------------------------------------------------------
// st = { bif, tune, P, live, focus, trail: [[β, y]…] }
const toolsOf = new WeakMap(), toolsFor = (cv, make) => toolsOf.get(cv) ?? toolsOf.set(cv, viewTools(cv, make)).get(cv);
export function drawBif(cv, st) {
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const { bif, tune, P } = st, acc = css('--accent'), acc2 = css('--accent-2'), muted = css('--muted'), text = css('--text');
  const tools = toolsFor(cv, { gain: { label: 'Gain', options: { log: 'Log', linear: 'Linear' } } });
  const [b0, b1] = betaRange(tune, P), yMax = 1.05;
  const F = frame(ctx, w, h, { x: { lo: b0, hi: b1, scale: viewLevel() === 2 && tools.gain === 'linear' ? 'linear' : 'log', name: 'heater gain β', words: ['a small flame', 'a big flame'] }, y: { lo: 0, hi: yMax, name: 'amplitude at the flame, |u′| / ū', words: ['silent', 'loud'] } });
  const { Y } = F, X = (b) => F.X(Math.max(b, b0 * 0.5)), { l: padL, t: padT } = F.box, padR = w - F.box.r, padB = h - F.box.b, quiet = { color: muted };
  ctx.font = FONT; ctx.lineWidth = 1;
  // heat transfer reversal
  ctx.setLineDash([2, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  line(ctx, [[padL, Y(1 / 3)], [w - padR, Y(1 / 3)]]);
  ctx.setLineDash([]); ctx.fillStyle = muted; ctx.textAlign = 'right';
  say(ctx, { advanced: 'u′ = −ū/3: the flow reverses' }, padL + 4, Y(1 / 3) - 4, quiet);
  // operating range: keys down (velocity 0…1) and keys up
  const bOn0 = betaOn(P, 0, tune.betaRef, tune.betaMax), bOn1 = betaOn(P, 1, tune.betaRef, tune.betaMax), bUp = P.keyup * tune.betaRef;
  ctx.fillStyle = 'rgba(255,122,69,0.08)'; ctx.fillRect(X(bOn0), padT, X(bOn1) - X(bOn0), h - padT - padB);
  ctx.fillStyle = acc; ctx.textAlign = 'center'; ctx.globalAlpha = 0.8;
  say(ctx, { basic: 'key down', advanced: 'keys down' }, (X(bOn0) + X(bOn1)) / 2, padT + 10, { align: 'center', color: acc });
  ctx.strokeStyle = acc; ctx.setLineDash([1, 3]); line(ctx, [[X(betaOn(P, P.velocity, tune.betaRef, tune.betaMax)), padT + 14], [X(betaOn(P, P.velocity, tune.betaRef, tune.betaMax)), h - padB]]);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = acc2; ctx.fillStyle = acc2;
  const xu = bUp > b0 ? X(bUp) : padL + 1;
  line(ctx, [[xu, padT + 14], [xu, h - padB]]); ctx.setLineDash([]);
  say(ctx, { basic: bUp > b0 ? 'key up' : '← key up', advanced: bUp > b0 ? 'keys up' : '← keys up' }, xu + (bUp > b0 ? 0 : 26), padT + 10, { align: 'center', color: acc2 });
  // the families of limit cycles
  const f1 = bif.fam[0];
  [bif.fam[1], f1].forEach((f, k) => {
    if (!f) return;
    const col = k ? acc : acc2, pts = [[f.hopf.beta, 0], ...f.pts.map((p) => [p.beta, p.y])];
    const stab = [false, ...f.pts.map((p) => p.stable)];
    ctx.strokeStyle = col; ctx.lineWidth = 2;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i][0] > b1 * 1.05 && pts[i - 1][0] > b1 * 1.05) continue;
      ctx.setLineDash(stab[i] ? [] : [5, 4]); ctx.globalAlpha = stab[i] ? 1 : 0.8;
      line(ctx, [[X(pts[i - 1][0]), Y(pts[i - 1][1])], [X(pts[i][0]), Y(pts[i][1])]]);
    }
    ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.lineWidth = 1;
    ctx.fillStyle = col; ctx.textAlign = 'left';
    const last = f.pts[f.pts.length - 1];
    if (last) say(ctx, f.mode === 1 ? { basic: 'the note', advanced: 'mode 1 (the note)' } : { basic: 'its octave', advanced: 'mode 2 (octave)' }, Math.min(X(last.beta), w - 110) + 4, Y(last.y) + 13, { color: col });
  });
  // the silent state: stable up to the Hopf point, unstable beyond
  const bH = tune.mode ? tune.betaH : b1;
  ctx.strokeStyle = text; ctx.lineWidth = 2;
  line(ctx, [[padL, Y(0)], [X(bH), Y(0)]]);
  ctx.setLineDash([5, 4]); line(ctx, [[X(bH), Y(0)], [w - padR, Y(0)]]); ctx.setLineDash([]); ctx.lineWidth = 1;
  // bistable zone, Hopf point, fold
  const fs = tune.mode === 1 || tune.mode === 2 ? bif.fam[tune.mode - 1] : null; // the family that speaks first
  if (fs && fs.fold) {
    ctx.fillStyle = 'rgba(124,184,255,0.10)'; ctx.fillRect(X(fs.fold.beta), padT, X(bH) - X(fs.fold.beta), h - padT - padB);
    ctx.fillStyle = tune.mode === 1 ? acc : acc2; dot(ctx, X(fs.fold.beta), Y(fs.fold.y), 3.5);
    say(ctx, { basic: 'it stops here…', advanced: 'fold' }, X(fs.fold.beta) - 6, Y(fs.fold.y) + 4, { align: 'right', color: tune.mode === 1 ? acc : acc2 });
  }
  if (tune.mode) {
    ctx.fillStyle = text; dot(ctx, X(bH), Y(0), 3.5);
    say(ctx, { basic: '…and starts here', advanced: tune.mode === 1 ? 'Hopf' : `Hopf (mode ${tune.mode})` }, X(bH) + 6, Y(0) - 6);
  }
  // the focused tube's path, and every sounding tube now
  if (st.trail.length > 1) {
    ctx.strokeStyle = text; ctx.globalAlpha = 0.35;
    line(ctx, st.trail.map(([b, y]) => [X(b), Y(y)])); ctx.globalAlpha = 1;
  }
  for (const [key, b, a1, a2, down] of st.live.pts || []) {
    const y = Math.max(a1, a2);
    ctx.fillStyle = a2 > a1 ? acc2 : acc; ctx.strokeStyle = text;
    const r = key === st.focus ? 5 : 3;
    ctx.globalAlpha = down ? 1 : 0.6; dot(ctx, X(b), Y(Math.min(y, yMax)), r);
    if (key === st.focus) dot(ctx, X(b), Y(Math.min(y, yMax)), r + 2, false);
  }
  ctx.globalAlpha = 1;
  F.read();
}

// ---- the tube ------------------------------------------------------------------
// A vertical glass tube (bottom = draught inlet), with gas slices displaced by
// the acoustic motion and shaded by the pressure, the flame, and the pressure
// and velocity profiles beside it. state = { eta, vel, W, beta, live, xf, P, info }
export function drawTube(cv, s) {
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const N = s.eta.length, acc = css('--accent'), acc2 = css('--accent-2'), muted = css('--muted'), text = css('--text');
  const top = 14, bot = h - 18, tx = Math.min(w * 0.3, 120), tw = Math.min(46, w * 0.12);
  const Yx = (x) => bot - (bot - top) * x;
  s.hands?.begin(ctx);
  // fields along the tube
  const M = 80, u = new Float64Array(M + 1), p = new Float64Array(M + 1), xi = new Float64Array(M + 1);
  let pm = 1e-9, um = 1e-9;
  for (let i = 0; i <= M; i++) {
    const x = i / M;
    let uu = 0, pp = 0, dd = 0;
    for (let j = 0; j < N; j++) {
      const f = flowShape(s.sys, j, x);
      uu += s.eta[j] * f; pp -= s.vel[j] * pressureShape(s.sys, j, x); dd -= (s.vel[j] / s.sys.w[j] ** 2) * f;
    }
    u[i] = uu; p[i] = pp; xi[i] = dd; pm = Math.max(pm, Math.abs(pp)); um = Math.max(um, Math.abs(uu));
  }
  const sc = s.scale; // shared amplitude scale (smoothed by the caller)
  // hot gas above the flame, cold air below it
  const yf = Yx(s.xf);
  ctx.fillStyle = 'rgba(255,122,69,0.10)'; ctx.fillRect(tx - tw / 2, top, tw, yf - top);
  ctx.fillStyle = 'rgba(124,184,255,0.08)'; ctx.fillRect(tx - tw / 2, yf, tw, bot - yf);
  const beside = { align: 'right', color: muted };
  if (yf - top > 60) say(ctx, { basic: 'hot gas', advanced: 'hot gas' }, tx - tw / 2 - 6, (top + yf) / 2 + 3, beside);
  if (bot - yf > 60) say(ctx, { basic: 'cold air', advanced: 'cold air' }, tx - tw / 2 - 6, (yf + 15 + bot) / 2 + 3, beside);
  // glass
  ctx.strokeStyle = 'rgba(200,225,255,0.55)'; ctx.lineWidth = 2;
  line(ctx, [[tx - tw / 2, top], [tx - tw / 2, bot]]); line(ctx, [[tx + tw / 2, top], [tx + tw / 2, bot]]);
  ctx.lineWidth = 1;
  // gas slices: displaced by ξ, coloured by pressure
  for (let i = 0; i <= 28; i++) {
    const x = i / 28, k = Math.round(x * M), d = (0.06 * xi[k]) / Math.max(sc.xi, 1e-9), pr = p[k] / Math.max(sc.p, 1e-9);
    const y = Yx(Math.min(1, Math.max(0, x + d)));
    const c = pr > 0 ? `rgba(255,122,69,${0.25 + 0.6 * Math.min(1, pr)})` : `rgba(124,184,255,${0.25 + 0.6 * Math.min(1, -pr)})`;
    ctx.strokeStyle = c; line(ctx, [[tx - tw / 2 + 3, y], [tx + tw / 2 - 3, y]]);
  }
  // the flame: size follows the heat release
  const q = Math.max(0, s.q ?? 0.3), fl = 6 + 22 * Math.min(1.4, q);
  const g = ctx.createRadialGradient(tx, yf - fl * 0.3, 1, tx, yf - fl * 0.3, fl);
  g.addColorStop(0, 'rgba(255,240,190,0.95)'); g.addColorStop(0.35, 'rgba(255,140,60,0.75)'); g.addColorStop(1, 'rgba(255,90,30,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(tx, yf - fl * 0.3, tw * 0.32, fl, 0, 0, 2 * Math.PI); ctx.fill();
  ctx.fillStyle = muted; ctx.font = FONT; ctx.textAlign = 'right';
  const by = tx - tw / 2 - 6, right = { align: 'right', color: muted };
  say(ctx, { basic: 'flame', advanced: 'flame' }, by, yf + 3, right);
  say(ctx, { basic: 'top, open', advanced: 'x = L, open' }, by, top + 8, right); say(ctx, { basic: 'bottom, open', advanced: 'x = 0, open' }, by, bot, right);
  say(ctx, { advanced: `x_f = ${(s.xf * 100).toFixed(0)} % of L` }, by, yf + 15, right);
  s.hands?.handle({ x: tx, y: yf, params: ['xf'], cursor: 'ns-resize', area: [tx - tw / 2, top, tx + tw / 2, bot], set: (x, y) => ({ xf: (bot - y) / (bot - top) }) });
  // profiles
  const px0 = tx + tw / 2 + 24, pw = w - px0 - 12;
  if (pw > 40) {
    const cx = px0 + pw / 2;
    ctx.strokeStyle = css('--grid'); line(ctx, [[cx, top], [cx, bot]]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = acc; line(ctx, Array.from({ length: M + 1 }, (_, i) => [cx + (0.45 * pw * p[i]) / Math.max(sc.p, 1e-9), Yx(i / M)]));
    ctx.strokeStyle = acc2; line(ctx, Array.from({ length: M + 1 }, (_, i) => [cx + (0.45 * pw * u[i]) / Math.max(sc.u, 1e-9), Yx(i / M)]));
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]); ctx.strokeStyle = muted; line(ctx, [[px0, yf], [px0 + pw, yf]]); ctx.setLineDash([]);
    // what the curves' full width stands for: pressure in units of ρcū, velocity in ū, the mean draught
    say(ctx, { basic: 'squeeze', advanced: `p′, ± ${number(roundTo(sc.p / 0.45 / 2))} ρcū across` }, px0, top + 2, { color: acc });
    say(ctx, { basic: 'movement', advanced: `u′, ± ${number(roundTo(sc.u / 0.45 / 2))} ū across` }, px0 + pw, top + 2, { align: 'right', color: acc2 });
  }
  if (s.label) say(ctx, { advanced: s.label }, 6, h - 4);
  return { pm, um, xm: Math.max(...xi.map(Math.abs)) };
}

// ---- phase portrait of mode 1 ----------------------------------------------------
// trail: ring of (η₁, η̇₁/W) pairs, newest at ti; rings: [{ r, stable }] predicted cycles.
export function drawPhase(cv, s) {
  const { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const acc = css('--accent'), muted = css('--muted'), text = css('--text');
  const reach = 1.15 * Math.max(s.scale, 1e-6), F = frame(ctx, w, h, { equal: true, x: { lo: -reach, hi: reach, name: 'η₁, the air’s velocity in mode 1, over ū', short: 'η₁', words: ['down', 'up'] }, y: { lo: -reach, hi: reach, name: 'its rate, η̇₁ / ω', words: null } });
  const cx = F.X(0), cy = F.Y(0), k = F.X(1) - cx, R = k * Math.max(s.scale, 1e-6);
  ctx.strokeStyle = css('--grid'); line(ctx, [[cx - R * 1.15, cy], [cx + R * 1.15, cy]]); line(ctx, [[cx, cy - R * 1.15], [cx, cy + R * 1.15]]);
  say(ctx, { basic: 'the ring: it sings\nthe middle: silence' }, F.box.l + 4, F.box.t + 12, { color: muted });
  for (const r of s.rings) {
    ctx.strokeStyle = r.stable ? acc : css('--warn'); ctx.setLineDash(r.stable ? [] : [5, 4]); ctx.globalAlpha = 0.55; ctx.lineWidth = 1.5;
    dot(ctx, cx, cy, Math.min(r.r * k, R * 1.3), false);
  }
  ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.lineWidth = 1;
  const t = s.trail, n = t.length / 2;
  if (s.live) {
    ctx.strokeStyle = text;
    for (let seg = 0; seg < 8; seg++) {
      ctx.globalAlpha = 0.1 + 0.11 * seg;
      ctx.beginPath();
      for (let i = 0; i <= n / 8 && seg * (n / 8) + i < n; i++) { // (not on from the newest to the oldest)
        const idx = ((s.ti / 2 + seg * (n / 8) + i) % n) * 2, X = cx + k * t[idx], Y = cy - k * t[idx + 1];
        if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  (s.lines || []).forEach((l, i) => say(ctx, { advanced: l }, F.box.l + 6, 20 + 14 * i));
  F.read();
}
