// world.js — the world an instrument's controls stand over: a planet seen from orbit, turning slowly
// under them. Each family of instruments has its own (WORLDS below; `world` in shared/registry.js, and
// <body data-world> on the page), so the ground says at a glance what kind of thing is being played.
//
// Its horizon is at the middle of the controls while any view is on, so the views have the dark of
// space behind them and are easy to read; with every view off it rises to the middle of where they
// were, and the planet is seen clearly. (On a phone the page scrolls, and the world with it; while the
// controls are below what is in sight, only a glow is, over the bars at the bottom.) The
// controls and the keys are on dark glass (shared/layout.css); under it this draws the ground out of
// focus, which costs nothing here, and the browser's own blur over a moving picture would.
//
// It is one canvas behind the page (WebGL 2), and never in the way of the instrument: its pictures
// load once the page has, it draws at 30 frames a second at most and only where the planet is, and a
// hidden page draws nothing. Without a graphics processor it stands still, and without WebGL 2 the
// page is plainly dark.
//
//   motion(), setMotion(m)   the Background motion, 'slow', 'fast' or 'off': one choice for every page
//                            in this browser (shared/quality.js shows it). Slow, unless the system asks
//                            for less motion
//   onMotion(f)              told when it changes, in this tab or another
//
// The grounds (shared/worlds/) are drawn by tools/make-worlds.py: strips that close on themselves,
// 2048 px of the page round and 2560 px from the horizon towards you.

import { inPlugin } from './in-plugin.js';

const WORLDS = {
  giant: { ground: 'giant', air: '#ffd9a6' },
  copper: { ground: 'copper', air: '#8ff0dc' },
  molten: { ground: 'molten', light: 'molten-light', air: '#ffc27a' }, // light in its cracks, in the instrument's colour
  ice: { ground: 'ice', air: '#a9dcff' },
  dunes: { ground: 'dunes', air: '#ffcf9c' },
  rings: { ground: 'rings', air: 'accent' }, // no ground: rings of light, in the instrument's colour
};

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

// ---- the planet --------------------------------------------------------------------------------
// Every length is in the page's own pixels. Seen from above its pole, a ring of ground at a distance s
// from the limb is a circle about the pole, so the ground turns by sliding along its strip.
const SHADE = `#version 300 es
precision highp float;
uniform vec2 size;       // of the canvas, in its pixels
uniform float dpr, R, horizon, turn, up; // up: 0 to 1 as it first appears
uniform int kind;        // 1: light in its cracks; 2: made of light
uniform sampler2D ground, light;
uniform vec3 air, accent;
uniform vec4 pane[2];    // what is under glass: x, y, width, height
out vec4 colour;
const vec3 SPACE = vec3(5., 6., 10.) / 255.;
const float NEAR = 4600.; // how far off the ground is, for how it narrows towards the limb
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / dpr;
  float W = size.x / dpr, glass = 0.;
  for (int i = 0; i < 2; i++) {
    vec2 h = pane[i].zw * .5, d = abs(p - pane[i].xy - h) - h + 16.; // corners rounded as shared/layout.css has them
    glass = max(glass, clamp(.5 - (length(max(d, 0.)) + min(max(d.x, d.y), 0.) - 16.) * dpr, 0., 1.));
  }
  vec2 q = vec2(p.x - W * .5, p.y - horizon - R);
  float r = length(q), s = acos(min(r / R, .999995)) * NEAR, soft = mix(1., 9., glass), blur = glass * 3.3;
  float lit = exp(-pow((p.x / W - .68) / .42, 2.));             // the light comes over the horizon, right of the middle
  vec2 at = vec2((atan(q.x, -q.y) * NEAR + turn) / 2048., s / 2560.);
  vec3 tx = texture(ground, at, blur).rgb, v = tx * (.34 + 1.30 * exp(-s / 420.) * (.35 + .65 * lit));
  if (kind == 1) v += accent * texture(light, at, blur).r * (.55 + .75 * exp(-s / 620.));
  if (kind == 2) v = mix(accent, vec3(1.), .18) * tx.r * (2.6 * exp(-s / 340.) + .55) * (.40 + .75 * lit) + SPACE;
  float in_ = max(R - r, 0.), out_ = max(r - R, 0.), glow = .16 + .84 * exp(-pow((p.x / W - .68) / .50, 2.));
  v += air * (.55 * exp(-in_ / (1.2 + soft)) + .20 * exp(-in_ / 12.)) * (.25 + .75 * lit);
  vec3 sky = SPACE + (mix(air, vec3(1.), .55) * .80 * exp(-out_ / (.8 + soft)) + air * (.42 * exp(-out_ / 11.) + .20 * exp(-out_ / 38.) + .05 * exp(-out_ / 100.)))
    * glow * smoothstep(300., 200., out_);
  v = mix(sky, v, smoothstep(-soft * .5, soft * .5, (R - r) * (glass > 0. ? 1. : dpr)));
  colour = vec4(mix(SPACE, v, up) + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
const FLAT = '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }';

function planet(canvas, gl, world, accent) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, FLAT], [gl.FRAGMENT_SHADER, SHADE]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const place = {}, u = (name) => (place[name] ??= gl.getUniformLocation(program, name));
  const fine = gl.getExtension('EXT_texture_filter_anisotropic');
  const texture = async (unit, name) => {
    const res = await fetch(new URL(`worlds/${name}.webp`, import.meta.url));
    if (!res.ok) throw new Error(`${name}: ${res.status}`);
    const picture = await createImageBitmap(await res.blob());
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(fine.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    picture.close();
  };
  return {
    async load() {
      await Promise.all([texture(0, world.ground), world.light && texture(1, world.light)]);
      gl.uniform1i(u('ground'), 0); gl.uniform1i(u('light'), world.light ? 1 : 0);
      gl.uniform1i(u('kind'), world.light ? 1 : world.air === 'accent' ? 2 : 0);
      gl.uniform3fv(u('accent'), rgb(accent)); gl.uniform3fv(u('air'), rgb(world.air === 'accent' ? accent : world.air));
    },
    draw({ horizon, R, turn, up, panes, scale }) {
      const w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(5 / 255, 6 / 255, 10 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      const top = Math.max(0, Math.floor((horizon - 300) * scale)); // above this is only space
      if (top >= h) return;
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h - top);
      gl.uniform2f(u('size'), w, h); gl.uniform1f(u('dpr'), scale); gl.uniform1f(u('R'), R); gl.uniform1f(u('horizon'), horizon);
      gl.uniform1f(u('turn'), turn); gl.uniform1f(u('up'), up); gl.uniform4fv(u('pane[0]'), panes.flat());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
function rgb(colour) {
  const g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
  g.fillStyle = colour; g.fillRect(0, 0, 1, 1);
  return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255);
}

// ---- where it is on the page -------------------------------------------------------------------
const NONE = [0, 0, 0, 0];
/** Put the instrument's world under its page (shared/layout.js, once its bars are there). `phone` is a media query. */
export function raiseWorld({ views, controls, bar, footer, header, phone }) {
  const world = WORLDS[document.body.dataset.world];
  if (!world || inPlugin || !bar || !footer) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'forte-world';
  canvas.setAttribute('aria-hidden', 'true');
  // (never alpha: false, though it paints every pixel: Chromium then leaves out what is under it, and with no
  // graphics processor what stands on it brightens with every frame)
  let gl = canvas.getContext('webgl2', { antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
  const slow = !gl; // no graphics processor: a still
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
    const p = planet(canvas, gl, world, getComputedStyle(document.body).getPropertyValue('--accent').trim());
    if (!p) return;
    try { await p.load(); } catch { return; } // no pictures (offline, say): plainly dark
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
