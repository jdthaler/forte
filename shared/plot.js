// plot.js — how much a view says. The reader chooses, with the switch in the views' bar
// (shared/layout.js), for every instrument at once:
//   minimal    as a page opens: the picture alone, and what can be dragged
//   basic      a few plain words: which way is higher, longer, louder; no symbols, units or numbers
//   advanced   what a physicist needs to read it: every axis named, with its unit and numbers, a scale
//              bar on a drawing, a key to a map's colours, the values at the pointer, and the view's
//              own tools (viewTools): units, scales, spans, and Hold. None of them changes the sound.
// A view states each axis once, both ways, and `frame` draws what the level asks for:
//   const F = frame(ctx, w, h, {
//     x: { lo: 0, hi: 20, name: 'time', unit: 'ms', words: ['the strike', 'later'] },
//     y: { lo: 20, hi: 20000, scale: 'log', name: 'frequency', unit: 'Hz', words: ['low', 'high'] },
//   });
//   … draw with F.X(ms) and F.Y(hz), inside F.box …
//   say(ctx, { basic: 'it rings on', advanced: 'τ = 3.1 s' }, x, y);
//   F.read(); // last, over the picture: the values at the pointer
// On the page, a heading's numbers (.card-head > .muted) show on Advanced, and a .plain-line beside
// it on Basic; a .legend.plain stands in for the .legend on Basic (shared/layout.css).
// A view that draws only when something changes redraws when told by onViews(f).

export const VIEW_LEVELS = ['minimal', 'basic', 'advanced'];
const KEY = 'forte/view-level/v2';
const page = typeof document === 'undefined' ? null : document.documentElement;
let level = 'minimal';
try { const s = localStorage.getItem(KEY); if (VIEW_LEVELS.includes(s)) level = s; } catch { /* no storage: minimal */ }
if (page) page.dataset.views = level;
const waiting = new Set();
const redraw = () => { for (const f of waiting) f(); };
/** 0, 1 or 2: minimal, basic or advanced. */
export const viewLevel = () => VIEW_LEVELS.indexOf(level);
export function setViewLevel(to) {
  level = to;
  if (page) page.dataset.views = to;
  try { localStorage.setItem(KEY, to); } catch { /* not kept */ }
  redraw();
}
/** Call f when what a view should say changes: the level, one of its tools, or where the pointer is. */
export function onViews(f) { waiting.add(f); }

const css = (n) => getComputedStyle(page).getPropertyValue(n).trim();
export const FONT = '10.5px "Forte Sans", system-ui, sans-serif', PLAIN = '12px "Forte Sans", system-ui, sans-serif';

/** Numbers 1, 2 or 5 × 10ⁿ apart, about n of them, from lo to hi; .digits after the point tell them apart. */
export function niceTicks(lo, hi, n = 5) {
  const a = Math.min(lo, hi), b = Math.max(lo, hi), raw = (b - a) / n, out = Object.assign([], { digits: 0 });
  if (!(raw > 0) || !Number.isFinite(raw)) return Object.assign([a], { digits: 0 });
  const p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw * 0.999);
  for (let i = Math.ceil(a / step - 1e-9); i * step <= b + 1e-9 * step; i++) out.push(i * step);
  if (out.length < 2 && n < 12) return niceTicks(lo, hi, 1.5 * n); // one number alone is no scale
  out.digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  return out;
}
/** Those for a logarithmic scale: 1, 2 and 5 of each decade, or the decades alone where there are many. */
export function logTicks(lo, hi, n = 8) {
  const a = Math.min(lo, hi), b = Math.max(lo, hi), decades = Math.log10(b / a), of = decades * 3 <= n + 2 ? [1, 2, 5] : [1], every = of.length > 1 ? 1 : Math.max(1, Math.ceil(decades / n)), out = [];
  for (let e = Math.floor(Math.log10(a)); e <= Math.ceil(Math.log10(b)); e++) if (e % every === 0) for (const k of of) { const v = Number(`${k}e${e}`); if (v >= a * (1 - 1e-9) && v <= b * (1 + 1e-9)) out.push(v); }
  return out.length > 1 ? out : niceTicks(lo, hi, 4);
}
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** A number as an axis writes it: 0.05, −40, 10⁻⁶. */
export function number(v, digits = null) {
  const m = Math.abs(v), e = m ? Math.floor(Math.log10(m) + 1e-9) : 0;
  let s;
  if (m && (e < -3 || e > 5)) {
    const k = Number((m / 10 ** e).toPrecision(2)), pow = `10${e < 0 ? '⁻' : ''}${[...String(Math.abs(e))].map((d) => SUP[d]).join('')}`;
    s = k === 1 ? pow : `${k}×${pow}`;
  } else s = digits === null ? String(Number(m.toPrecision(3))) : m.toFixed(digits);
  return v < 0 && Number(s) !== 0 ? `−${s}` : s;
}

const hertz = (v, digits) => (Math.abs(v) >= 1000 ? `${number(v / 1000)}k` : number(v, digits)); // 500, 1k, 2k: a frequency in Hz

const SCALES = {
  linear: [(v) => v, (u) => u],
  log: [Math.log, Math.exp],
  sqrt: [(v) => Math.sqrt(Math.max(0, v)), (u) => u * u],
};
export const axisName = (a) => (a.unit ? `${a.name} (${a.unit})` : a.name);
const PADS = [{ x: 8, y: 8, far: 8, top: 8 }, { x: 24, y: 26, far: 10, top: 10 }, { x: 34, y: 52, far: 12, top: 10 }]; // px round the picture, by level: under it, at its left, at its right, above it

/**
 * The frame of a plot: draws the axes as the level asks, and returns the picture's place and scales,
 * { X, Y, Y2, box: { l, t, r, b }, lv, read(more) }. An axis: { lo, hi, scale?: 'log' | 'sqrt', name,
 * unit?, words?: [at its low end, at its high end], short?: a name for a
 * small picture, ticks?: [v], format?(v), digits? }; lo may be above hi,
 * to turn it round. y2 is a second quantity, on the right. `lines: false` leaves the ticks outside a
 * picture that fills the box (a map); `fill` colours the box, behind the lines. Two plots on one canvas
 * have a frame each, w × h at (left, top).
 * @typedef {{ lo: number, hi: number, scale?: string, name?: string, unit?: string, words?: string[], short?: string,
 *   ticks?: number[], format?: (v: number) => string, digits?: number }} Axis
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {{ x?: Axis, y?: Axis, y2?: Axis, lines?: boolean, fill?: string | null, left?: number, top?: number, equal?: boolean }} axes
 */
export function frame(ctx, w, h, { x, y, y2, lines = true, fill = null, left = 0, top = 0, equal = false }) {
  const lv = viewLevel(), p = PADS[lv];
  const box = { l: y ? p.y : p.far, t: p.top, r: w - (y2 && lv ? p.y : p.far), b: h - (x ? p.x : p.top) };
  box.r = Math.max(box.l + 1, box.r); box.b = Math.max(box.t + 1, box.b);
  if (equal) { // one unit as long both ways: the axis with room to spare shows more
    const ux = (x.hi - x.lo) / (box.r - box.l), uy = (y.hi - y.lo) / (box.b - box.t), u = Math.max(ux, uy);
    const grow = (a, by) => ({ ...a, lo: (a.lo + a.hi) / 2 - ((a.hi - a.lo) * by) / 2, hi: (a.lo + a.hi) / 2 + ((a.hi - a.lo) * by) / 2 });
    x = grow(x, u / ux); y = grow(y, u / uy);
  }
  const scale = (a, from, to) => {
    if (!a) return [() => from, () => null];
    const [f, g] = SCALES[a.scale ?? 'linear'], f0 = f(a.lo), f1 = f(a.hi);
    return [(v) => from + ((to - from) * (f(v) - f0)) / (f1 - f0), (px) => g(f0 + ((f1 - f0) * (px - from)) / (to - from))];
  };
  const [X, unX] = scale(x, box.l, box.r), [Y, unY] = scale(y, box.b, box.t), [Y2, unY2] = scale(y2, box.b, box.t);
  const ticksOf = (a, n) => a.ticks ?? (a.scale === 'log' ? logTicks(a.lo, a.hi, n) : niceTicks(a.lo, a.hi, n));
  const write = (a, ticks) => a.format ?? ((v) => (a.unit === 'Hz' ? hertz : number)(v, a.digits ?? ticks.digits ?? null));
  const muted = css('--muted');
  if (ctx.canvas?.dataset) { // what the axes are, for a check of every page to read
    const says = [x, y, y2].filter(Boolean).map(axisName).join(' | ');
    const had = ctx.canvas.dataset.axes, known = had?.split(' || ').includes(says);
    if (!known) ctx.canvas.dataset.axes = had && (left || top) ? `${had} || ${says}` : says;
  }
  ctx.save(); ctx.translate(left, top); ctx.lineWidth = 1; ctx.textBaseline = 'alphabetic';
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(box.l, box.t, box.r - box.l, box.b - box.t); }
  ctx.fillStyle = muted;
  const upright = (at, text, align, along) => { ctx.save(); ctx.translate(at, along); ctx.rotate(-Math.PI / 2); ctx.textAlign = align; put(ctx, text, 0, 0); ctx.restore(); const n = ctx.measureText(text).width, y0 = along - { left: n, center: n / 2, right: 0 }[align]; taken(ctx, at - 9, y0, at + 2, y0 + n); };
  const flat = (text, at, y0) => { put(ctx, text, at, y0); const n = ctx.measureText(text).width, x0 = at - { left: 0, center: n / 2, right: n }[ctx.textAlign]; taken(ctx, x0, y0 - 9, x0 + n, y0 + 2); };
  const line = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  const fitsIn = (text, room) => ctx.measureText(text).width <= room;
  const fitting = (a, room) => [axisName(a), axisName({ ...a, name: a.short ?? a.name.split(',')[0] }), a.short ?? a.name.split(',')[0]].find((t) => fitsIn(t, room)) ?? a.unit ?? ''; // the longest that fits
  if (lv === 2) {
    ctx.font = FONT; ctx.strokeStyle = css('--grid');
    if (x) {
      const ticks = ticksOf(x, Math.max(3, Math.min(10, (box.r - box.l) / 70))), text = write(x, ticks);
      let clear = -Infinity; // numbers that would touch the last one are left out
      ctx.textAlign = 'center';
      for (const v of [...ticks].sort((a, b) => X(a) - X(b))) {
        const at = X(v), t = text(v), half = ctx.measureText(t).width / 2;
        if (at < box.l - 0.5 || at > box.r + 0.5) continue;
        line(at, lines ? box.t : box.b, at, box.b + 3);
        const c = Math.max(half + 1, Math.min(w - half - 1, at));
        if (c - half < clear) continue;
        flat(t, c, box.b + 14); clear = c + half + 6;
      }
      const name = fitting(x, w - 4), half = ctx.measureText(name).width / 2;
      flat(name, Math.max(half + 2, Math.min(w - half - 2, (box.l + box.r) / 2)), box.b + 28);
    }
    for (const [a, at, side] of /** @type {[Axis, (v: number) => number, number][]} */ ([[y, Y, -1], [y2, Y2, 1]])) {
      if (!a) continue;
      const edge = side < 0 ? box.l : box.r, ticks = ticksOf(a, Math.max(2, Math.min(8, (box.b - box.t) / 34))), text = write(a, ticks);
      let clear = Infinity;
      ctx.textAlign = side < 0 ? 'right' : 'left';
      for (const v of [...ticks].sort((p0, p1) => at(p1) - at(p0))) {
        const py = at(v);
        if (py < box.t - 0.5 || py > box.b + 0.5) continue;
        line(edge + 3 * side, py, side < 0 && lines ? box.r : edge, py);
        if (py > clear) continue;
        flat(text(v), edge + 6 * side, py + 3.5); clear = py - 12;
      }
      upright(side < 0 ? 11 : w - 4, fitting(a, h - 4), 'center', Math.max(h / 2, 0) + (fitsIn(axisName(a), box.b - box.t) ? (box.t + box.b - h) / 2 : 0));
    }
  } else if (lv === 1) { // the plain words, each at its end, the high end's with an arrow
    ctx.font = PLAIN;
    const fits = (a, room) => ctx.measureText(a.words.filter(Boolean).join('  →   ')).width < room;
    if (x?.words) {
      const [lo, hi] = x.words;
      if (lo && fits(x, box.r - box.l)) { ctx.textAlign = 'left'; flat(lo, box.l, h - 7); }
      if (hi) { ctx.textAlign = 'right'; flat(`${hi} →`, box.r, h - 7); }
    }
    for (const [a, at] of /** @type {[Axis, number][]} */ ([[y, 15], [y2, w - 8]])) {
      if (!a?.words) continue;
      const [lo, hi] = a.words;
      if (lo && fits(a, box.b - box.t)) upright(at, lo, 'left', box.b);
      if (hi && fitsIn(`${hi} →`, box.b - box.t + 8)) upright(at, `${hi} →`, 'right', box.t);
    }
  }
  ctx.restore();
  const out = (f, by) => (v) => f(v) + by, back = (f, by) => (px) => f(px - by);
  if (left || top) return framed({ X: out(X, left), Y: out(Y, top), Y2: out(Y2, top), unX: back(unX, left), unY: back(unY, top), unY2: back(unY2, top), box: { l: box.l + left, r: box.r + left, t: box.t + top, b: box.b + top } });
  return framed({ X, Y, Y2, unX, unY, unY2, box });
  function framed(at) { return { ...at, lv, read: reader(ctx, at, [x, y, y2]) }; }
}
// The values at the pointer in a frame: read(), or read(more), whose more({ x, y, y2 }, px, py) says them its own way.
const reader = (ctx, { unX, unY, unY2, box }, [x, y, y2]) => (more = null) => reading(ctx, box, (px, py) => {
  const says = (a, v) => (a && Number.isFinite(v) ? `${a.name} ${a.format && a.reads !== true ? a.format(v) : number(Number(v.toPrecision(3)))}${a.unit ? ` ${a.unit}` : ''}` : null);
  const at = { x: unX(px), y: unY(py), y2: unY2(py) };
  return more ? more(at, px, py) : [says(x, at.x), says(y, at.y), says(y2, at.y2)].filter(Boolean).join(' · ');
});

/** Words on the picture: those for this level (a string is for both), with a dark edge, so a line behind doesn't cut them. */
// A drawing full of symbols and numbers written with ctx.fillText: call this before it draws, and they show on Advanced
// alone (what frame, say, scaleBar and colourKey write shows as they say).
export function textOnAdvanced(ctx) {
  if (viewLevel() === 2) delete ctx.fillText; else ctx.fillText = () => {};
}
// A place with words on it, for the ones said later in the same picture to stay off (canvas.said, emptied by views.js's fit).
function taken(ctx, x0, y0, x1, y1) {
  const m = ctx.getTransform?.();
  if (m && ctx.canvas?.said) ctx.canvas.said.push([m.a * x0 + m.e, m.d * y0 + m.f, m.a * x1 + m.e, m.d * y1 + m.f]);
}
const put = (ctx, ...a) => (Object.hasOwn(ctx, 'fillText') ? Object.getPrototypeOf(ctx).fillText : ctx.fillText).apply(ctx, a);

export function say(ctx, words, x, y, { align = 'left', color = null, size = null, fixed = false } = {}) {
  const lv = viewLevel(), text = lv === 2 ? words.advanced : lv === 1 ? words.basic : null;
  if (!text) return;
  ctx.save();
  ctx.font = size ? `${size}px "Forte Sans", system-ui, sans-serif` : lv === 1 ? PLAIN : FONT;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.globalAlpha = 1; ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(8,8,12,0.75)'; ctx.lineWidth = 3; ctx.fillStyle = color ?? css('--text');
  const [lines, tx, ty] = within(ctx, text, x, y, align, fixed);
  lines.forEach((t, i) => { ctx.strokeText(t, tx, ty + 14 * i); put(ctx, t, tx, ty + 14 * i); });
  ctx.restore();
}

// Words stay in their canvas: one wider than it is broken in two, at a dot, a stop or a space (whichever comes first
// in that order and lets both halves in), and then it is moved in from the edges. And they stay off the words said
// before them in this picture (canvas.said, emptied by views.js's fit), a line down or up from where they were put,
// unless `fixed`. A turned context is left alone.
function within(ctx, text, x, y, align, fixed) {
  let lines = text.split('\n');
  const m = ctx.getTransform?.(), canvas = ctx.canvas;
  if (!m || !(m.a > 0) || !(m.d > 0) || m.b || m.c || !canvas) return [lines, x, y];
  const l = 3 - m.e / m.a, r = (canvas.width - m.e) / m.a - 3, t = 11 - m.f / m.d, b = (canvas.height - m.f) / m.d - 4;
  const wide = (q) => ctx.measureText(q).width, given = lines.length;
  lines = lines.flatMap((q) => (wide(q) <= r - l ? [q] : halves(q, r - l, wide)));
  const more = 14 * (lines.length - 1);
  if (lines.length > given && y > (t + b) / 2) y -= 14 * (lines.length - given); // (low in the picture, the second line goes above)
  const w = Math.max(...lines.map(wide)), part = align === 'right' ? 1 : align === 'center' ? 0.5 : 0;
  if (w <= r - l) x = Math.min(Math.max(x, l + w * part), r - w * (1 - part));
  y = Math.max(t, Math.min(y, b - more));
  const said = canvas.said ?? [], box = (at) => [m.a * (x - w * part) + m.e, m.d * (at - 9) + m.f, m.a * (x + w * (1 - part)) + m.e, m.d * (at + more + 2) + m.f];
  const free = (at) => { const [p, q, u, v] = box(at); return !said.some((o) => Math.min(u, o[2]) - Math.max(p, o[0]) > 2 * m.a && Math.min(v, o[3]) - Math.max(q, o[1]) > 3 * m.d); };
  if (!fixed) y = [0, 13, -13, 26, -26].map((d) => y + d).find((at) => at >= t && at <= b - more && free(at)) ?? y;
  said.push(box(y));
  return [lines, x, y];
}
function halves(q, room, wide) {
  for (const [at, keep] of [[/ · /g, 0], [/[;:,] /g, 1], [/ /g, 0]]) {
    const cuts = [...q.matchAll(at)].map((c) => [q.slice(0, c.index + keep), q.slice(c.index + c[0].length)]).filter((c) => c.every((h) => wide(h) <= room));
    if (cuts.length) return cuts.sort((c, d) => Math.max(...c.map(wide)) - Math.max(...d.map(wide)))[0];
  }
  return [q];
}

/** The longest round length (1, 2 or 5 × 10ⁿ) up to `want` pixels, at perPx units to the pixel. */
export function roundLength(perPx, want) {
  const raw = perPx * want, p = 10 ** Math.floor(Math.log10(raw) + 1e-9);
  return Number(([5, 2, 1].find((k) => k * p <= raw * (1 + 1e-9)) * p).toPrecision(1));
}
/** A scale bar, on Advanced: about `want` px long, for a drawing at perPx units to the pixel. (x, y) is its left or lower end. */
export function scaleBar(ctx, x, y, perPx, unit, { want = 70, vertical = false } = {}) {
  if (viewLevel() !== 2 || !(perPx > 0) || !Number.isFinite(perPx)) return;
  const len = roundLength(perPx, want), px = len / perPx, q = 3;
  ctx.save(); ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.85; ctx.lineWidth = 1.5; ctx.setLineDash([]); ctx.beginPath();
  for (const [a, b, c, d] of vertical ? [[-q, 0, q, 0], [0, 0, 0, -px], [-q, -px, q, -px]] : [[0, -q, 0, q], [0, 0, px, 0], [px, -q, px, q]]) { ctx.moveTo(x + a, y + b); ctx.lineTo(x + c, y + d); }
  ctx.stroke(); ctx.restore();
  const text = { advanced: `${number(len)} ${unit}` };
  if (vertical) say(ctx, text, x + 7, y - px / 2 + 4, { fixed: true }); else say(ctx, text, x + px / 2, y - 6, { align: 'center', fixed: true });
}

/**
 * The key to a map's colours: on Advanced a strip with its name, unit and end values, on Basic the
 * two words. (x, y) is its left top; at(u), u = 0 … 1, gives the colour.
 */
export function colourKey(ctx, x, y, { at, lo, hi, name, unit = '', words = null, width = 90 }) {
  const lv = viewLevel();
  if (!lv || (lv === 1 && !words)) return;
  const steps = 30, top = y + (lv === 2 ? 14 : 0);
  ctx.save();
  for (let i = 0; i < steps; i++) { ctx.fillStyle = at((i + 0.5) / steps); ctx.fillRect(x + (width * i) / steps, top, width / steps + 0.5, 7); }
  ctx.restore();
  if (lv === 2) say(ctx, { advanced: unit ? `${name} (${unit})` : name }, x, y + 9);
  const end = (v) => (typeof v === 'string' ? v : number(v));
  say(ctx, { basic: words?.[0], advanced: end(lo) }, x, top + 19, { fixed: true });
  say(ctx, { basic: words?.[1], advanced: end(hi) }, x + width, top + 19, { align: 'right', fixed: true });
}

/**
 * A view's own tools, in a row under its picture on Advanced: viewTools(canvas, { time: { label: 'Time',
 * options: { ms: 'ms', periods: 'Periods' } }, … }) returns the values chosen, live: { time: 'ms' }.
 * They change how it is drawn, never the sound. `hold` adds a button that stands a moving view still:
 * the view reads .held.
 * @param {HTMLCanvasElement} canvas
 * @param {Record<string, { label: string, options: Record<string, string>, value?: string, title?: string }>} [tools]
 * @param {{ hold?: boolean, changed?: (id: string, value: any) => void }} [how]
 * @returns {Record<string, any>}
 */
export function viewTools(canvas, tools = {}, { hold = false, changed = () => {} } = {}) {
  const values = { held: false }, make = (tag, name, text) => { const e = document.createElement(tag); if (name) e.className = name; if (text) e.textContent = text; return e; };
  let row = canvas.nextElementSibling;
  if (!row?.classList.contains('view-tools')) { row = make('div', 'view-tools'); canvas.after(row); }
  const press = (b, on) => b.setAttribute('aria-pressed', String(on));
  for (const [id, { label, options, value, title }] of Object.entries(tools)) {
    values[id] = value ?? Object.keys(options)[0];
    const group = make('div', 'view-tool'), seg = make('div', 'view-seg');
    group.setAttribute('role', 'group'); group.setAttribute('aria-label', label);
    if (title) group.title = title;
    group.append(make('span', '', label), seg);
    for (const [v, text] of Object.entries(options)) {
      const b = make('button', '', text);
      b.type = 'button'; press(b, values[id] === v);
      b.addEventListener('click', () => { values[id] = v; for (const o of seg.children) press(o, o === b); changed(id, v); redraw(); });
      seg.append(b);
    }
    row.append(group);
  }
  if (hold) {
    const b = make('button', 'view-hold', 'Hold');
    b.type = 'button'; b.title = 'Stand the picture still (the sound goes on)'; press(b, false);
    b.addEventListener('click', () => { values.held = !values.held; press(b, values.held); changed('held', values.held); redraw(); });
    row.append(b);
  }
  return values;
}

// The values at the pointer, on Advanced, on a cross-hair: frame's read().
const pointers = new WeakMap();
function reading(ctx, box, text) {
  const canvas = ctx.canvas;
  if (!canvas?.addEventListener) return;
  if (!pointers.has(canvas)) {
    pointers.set(canvas, null);
    const at = (p) => { pointers.set(canvas, p); if (viewLevel() === 2) redraw(); };
    canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); at([e.clientX - r.x, e.clientY - r.y]); });
    canvas.addEventListener('pointerleave', () => at(null));
  }
  const p = pointers.get(canvas);
  if (viewLevel() !== 2 || !p || p[0] < box.l || p[0] > box.r || p[1] < box.t || p[1] > box.b) return;
  const s = text(p[0], p[1]);
  if (!s) return;
  ctx.save();
  ctx.setLineDash([2, 3]); ctx.lineWidth = 1; ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.35;
  ctx.beginPath(); ctx.moveTo(p[0], box.t); ctx.lineTo(p[0], box.b); ctx.moveTo(box.l, p[1]); ctx.lineTo(box.r, p[1]); ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.font = FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const tw = ctx.measureText(s).width + 12, x = Math.max(2, Math.min(box.r - tw, p[0] + 10)), y = p[1] - 26 > box.t ? p[1] - 26 : Math.min(box.b - 18, p[1] + 12);
  ctx.fillStyle = 'rgba(12,12,18,0.92)'; ctx.strokeStyle = css('--grid'); ctx.beginPath(); ctx.roundRect(x, y, tw, 18, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = css('--text'); put(ctx, s, x + 6, y + 12.5);
  ctx.restore();
}
