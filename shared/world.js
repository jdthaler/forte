// world.js — the world an instrument's controls stand over: a planet seen from orbit, turning slowly
// under them. Each family of instruments has its own kind of world (`world` in shared/registry.js, and
// <body data-world> on the page), so the ground says at a glance what sort of thing is being played,
// and each instrument its own planet (shared/planets.js, which draws them).
//
// Its horizon is at the middle of the controls while any view is on, so the views have the dark of
// space behind them and are easy to read; with every view off it rises to the middle of where they
// were, and the planet is seen clearly. (On a phone the page scrolls, and the world with it; while the
// controls are below what is in sight, only a glow is, over the bars at the bottom.) The
// controls and the keys are on dark glass (shared/layout.css); under it this draws the ground out of
// focus, which costs nothing here, and the browser's own blur over a moving picture would.
//
// It is one canvas behind the page (WebGL 2), and never in the way of the instrument: its ground is
// drawn once the page has loaded, a piece a frame; after that it draws 30 frames a second at most, and
// only where the planet is; and a hidden page draws nothing. Without a graphics processor it is coarse
// and stands still, and without WebGL 2 the page is plainly dark.
//
//   motion(), setMotion(m)   the Background motion, 'slow', 'fast' or 'off': one choice for every page
//                            in this browser (shared/quality.js shows it). Slow, unless the system asks
//                            for less motion
//   onMotion(f)              told when it changes, in this tab or another

import { inPlugin } from './in-plugin.js';
import { planet, planetOf } from './planets.js';

// ---- how it moves ------------------------------------------------------------------------------
export const MOTIONS = [['slow', 'Slow'], ['fast', 'Fast'], ['off', 'Off']];
const KEY = 'forte.motion', SPEED = { slow: 9, fast: 26, off: 0 }; // px a second, at the horizon
const listeners = new Set();
let chosen = read();
function read() {
  try { const m = localStorage.getItem(KEY); if (m in SPEED) return m; } catch { /* storage unavailable */ }
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'off' : 'slow';
}
export const motion = () => chosen;
export const onMotion = (f) => listeners.add(f);
export function setMotion(m) {
  if (!(m in SPEED) || m === chosen) return;
  chosen = m;
  try { localStorage.setItem(KEY, m); } catch { /* for this page only */ }
  for (const f of listeners) f(m);
}
globalThis.addEventListener?.('storage', (e) => { if (e.key === KEY) { const m = read(); if (m !== chosen) { chosen = m; for (const f of listeners) f(m); } } });

/** Whether a program stands in for the graphics processor (some browsers say so only by its name). */
function software(gl) {
  const known = gl.getExtension('WEBGL_debug_renderer_info');
  return /swiftshader|llvmpipe|softpipe|basic render/i.test(gl.getParameter(known ? known.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}

// ---- where it is on the page -------------------------------------------------------------------
const NONE = [0, 0, 0, 0];
/** Put the instrument's world under its page (shared/layout.js, once its bars are there). `phone` is a media query. */
export function raiseWorld({ views, controls, bar, footer, header, phone }) {
  const numbers = planetOf(document.body.dataset.world, document.body.dataset.instrument);
  if (!numbers || inPlugin || !bar || !footer) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'forte-world';
  canvas.setAttribute('aria-hidden', 'true');
  // (never alpha: false, though it paints every pixel: Chromium then leaves out what is under it, and with no
  // graphics processor what stands on it brightens with every frame)
  let gl = canvas.getContext('webgl2', { antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
  const slow = !gl || software(gl); // no graphics processor: a still
  gl ??= canvas.getContext('webgl2', { antialias: false, depth: false });
  if (!gl) return;
  document.body.append(canvas);

  const box = (e) => e.getBoundingClientRect(), tall = (e) => !!e && box(e).height > 0;
  const view = () => [...(views?.querySelectorAll('.forte-stage > .card') ?? [])].some(tall);
  // the horizon, and what is under glass
  let goal = 0, panes = [NONE, NONE];
  function measure() {
    const f = box(footer);
    const b = tall(bar) ? box(bar) : { left: f.left, width: 0, top: f.top - 70, bottom: f.top - 70 }; // no bar in a shared link's picture (tools/make-previews.mjs): just above the keys
    const c = tall(controls) ? box(controls) : b;
    const v = views && box(views);
    goal = !view() && v?.height ? (v.top + v.bottom) / 2 : (b.top + c.bottom) / 2;
    if (phone.matches) {
      const low = Math.abs(b.bottom - f.top) < 24 ? b.top : f.top; // the bar rests on the keys until the page scrolls to the controls
      goal = Math.min(goal, low + 36);
      panes = [tall(controls) ? [c.left, c.top, c.width, c.height] : NONE, NONE];
    } else panes = [[b.left, b.top, b.width, c.bottom - b.top], [f.left, f.top, f.width, f.height]];
  }

  let drawn = null, horizon = null, turn = 300, up = 0, last = 0, asked = 0, settle = 0;
  const speed = () => (slow ? 0 : SPEED[chosen]);
  function frame(now) {
    asked = 0;
    if (!drawn) return;
    const dt = Math.min(0.1, (now - (last || now)) / 1000), moved = speed() > 0;
    if (dt && dt < 0.03 && horizon === goal && up === 1) { ask(); return; } // thirty a second is enough
    last = now;
    turn = (turn + dt * speed()) % 2048;
    up = moved ? Math.min(1, up + dt * 1.6) : 1;
    // it glides to a new place, or, with the motion off, is simply there
    horizon = horizon === null || !moved || Math.abs(goal - horizon) < 0.5 ? goal : horizon + (goal - horizon) * (1 - Math.exp(-dt / 0.35));
    drawn.draw({ horizon, R: 3.19444 * Math.max(innerWidth, 1100) * (phone.matches ? 0.55 : 1), turn, up, panes, scale: slow ? 1 : Math.min(devicePixelRatio || 1, 2) });
    if (moved || horizon !== goal) ask(); else last = 0;
  }
  function ask() { if (!asked && drawn) asked = requestAnimationFrame(frame); }
  const again = () => {
    clearTimeout(settle);
    if (slow) settle = setTimeout(() => { measure(); ask(); }, 200); // (drawing it is work: once things have come to rest)
    else { measure(); ask(); }
  };

  async function start() {
    const p = planet(canvas, gl, numbers, getComputedStyle(document.body).getPropertyValue('--accent').trim(), slow ? 768 : phone.matches ? 2048 : 3072);
    try { await p.load(); } catch (e) { if (!gl.isContextLost()) console.warn(e); return; } // plainly dark
    drawn = p; horizon = null; last = 0;
    measure(); ask();
    canvas.classList.add('on');
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); drawn = null; canvas.classList.remove('on'); });
  canvas.addEventListener('webglcontextrestored', start);
  const sizes = new ResizeObserver(again);
  for (const e of [header, views, bar, controls, footer]) if (e) sizes.observe(e);
  if (views) new MutationObserver(again).observe(views, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  addEventListener('scroll', () => { // it scrolls with the page, with no glide
    if (!phone.matches || !drawn) return;
    const was = goal;
    if (slow) { again(); return; }
    measure(); if (horizon !== null) horizon += goal - was; ask();
  }, { passive: true });
  addEventListener('resize', again);
  onMotion(() => { last = 0; ask(); });
  const idle = (f) => (globalThis.requestIdleCallback ? requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 200)); // (a slow device with its views moving is never idle)
  if (document.readyState === 'complete') idle(start); else addEventListener('load', () => idle(start), { once: true });
}
