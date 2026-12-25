// handles.js — views you can change: a view draws the instrument, and what it draws can be taken hold of. Drag the
// mallet along the bar, the pickup along the string or a point along its curve and the control it stands for moves;
// tap a figure, a level or a theory and it is chosen. The controls stay the one place a setting is kept: a view only
// moves them, by hand, as their sliders would (so the presets, the morph and a link follow), and a note already
// sounding hears it as it hears the slider. Every instrument does it alike:
//
//   - what can be dragged wears a white ring, the same in every view, which grows under the pointer; what can be
//     tapped is outlined under it. A note the view draws (a pan's, a tube) plays while it is pressed. The view's title
//     has a hand beside its ⓘ, which says what can be done here and lights all of it up for a moment (a finger has
//     no hover);
//   - the control's name and value show beside the pointer as it moves;
//   - a double click puts the control back to its default, as on its slider;
//   - on a touch screen a drag starts on its ring, so the page still scrolls from anywhere else in the view, and a tap
//     elsewhere in the ring's area moves it there;
//   - in Perform, the views' rings wait for the pointer (or a tap), so the pictures stay pictures;
//   - in a plugin's window the views move the plugin's parameters, and the host records them.
//
//   const hands = handles(shell, canvas);
//   animate(() => {
//     const { ctx, w, h } = fit(canvas);
//     hands.begin(ctx);                       // each frame: what can be changed is listed as it is drawn
//     …
//     hands.handle({ x, y, params: ['strike'], set: (x) => ({ strike: (x - x0) / (x1 - x0) }), area: [x0, 0, x1, h] });
//     hands.choice({ box: [l, t, r, b], params: ['figure'], set: () => ({ figure: 3 }) });
//   }, canvas);
//
// handle({ x, y, params, set, area?, id?, cursor?, reach? })
//   x, y      where its ring is, in the canvas's CSS pixels
//   params    the ids of the controls it moves (their names and values are shown; a double click resets them)
//   set(x, y) → { id: value }, the controls with the ring at (x, y); each is rounded to its step and kept within its range
//   area      [left, top, right, bottom], or a test (x, y) → boolean: where a tap (or a mouse pressed) puts the ring
//   id        tells apart two handles that move the same controls (default: the params)
//   cursor    'ew-resize' or 'ns-resize' for one that moves only along or only up and down
// choice({ box | x, y, r? | seg | band, params, set, id? }): a box [l, t, r, b], a point (within r, default 12 px), a line
//   seg [x0, y0, x1, y1] or a ring drawn round a point, band [x, y, r0, r1]; set(x, y) → the controls it chooses, or
//   null for nothing there. The nearest wins, a point before the line it is on. The hand names it by its params, or by
//   name ('a theory'). With { name, act() } in place of params and set, one that changes only what is shown (a mode to
//   look at), named by name.
// note({ box | x, y, r? | seg | band, key }): a note drawn: pressed, it plays that key.
// steady(name, value): for a view whose scale fits what it shows, so that a ring stays under the pointer: the value
//   as it is, but while a ring here is held the value it had when it was taken. The view fits itself again once it is
//   let go, so a ring there goes no farther than the picture's edge: const top = hands.steady('top', Math.max(...));
// awake(): for a view that draws only when something changes: whether its hands need this frame drawn too. Ask it once
//   a frame.
//
// A page with controls of its own (not shared/shell.js's) passes { P, ALL, DEFAULTS, set(changes) } in place of a shell
// (P a getter where it is replaced). test/handles-tests.mjs checks this file, and tools/check-pages.mjs drags every
// page's rings and looks for the control moving.

import { css } from './views.js';
import { host, pluginValue } from './in-plugin.js';

const MOUSE = 14, FINGER = 26; // how near a ring's middle the pointer takes it, px
const NEAR = 12;               // how near a choice's point or line
const SLOP = 10;               // a tap stays within this
const RING = 7;                // the ring's radius

/** A value as its control would take it: on its step, within its range (undefined: not a number at all). */
export function tidy(p, v) {
  if (p.type === 'select' || p.type === 'checkbox') return v;
  if (!Number.isFinite(v)) return undefined;
  if (p.step) v = +(Math.round(v / p.step) * p.step).toFixed(9);
  return Math.min(p.max, Math.max(p.min, v));
}
const inside = (a, x, y) => (typeof a === 'function' ? !!a(x, y) : x >= a[0] && x <= a[2] && y >= a[1] && y <= a[3]);
/** How far (x, y) is from a choice, px (0 inside a box; Infinity out of its reach). */
export function distance(t, x, y) {
  if (t.box) return inside(t.box, x, y) ? 0 : Infinity;
  if (t.band) { const d = Math.hypot(x - t.band[0], y - t.band[1]); return d >= t.band[2] && d <= t.band[3] ? 0 : Infinity; }
  if (!t.seg) { const d = Math.hypot(x - t.x, y - t.y); return d <= Math.max(NEAR, t.r ?? 0) ? d : Infinity; }
  const [x0, y0, x1, y1] = t.seg, dx = x1 - x0, dy = y1 - y0;
  const u = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
  const d = Math.hypot(x - x0 - u * dx, y - y0 - u * dy);
  return d <= NEAR ? d + 6 : Infinity; // (a point on the line first)
}
/** What a pointer at (x, y) takes: { t, how }, how 'grab' (a ring), 'pick' (a choice), 'play' (a note) or 'place' (a
 * ring's area). */
export function take(list, x, y, reach = MOUSE) {
  let best = null, bd = Infinity;
  for (const t of list) {
    if (t.how !== 'handle') continue;
    const d = Math.hypot(x - t.x, y - t.y), closer = d < bd - 1 || (Math.abs(d - bd) <= 1 && t.area && inside(t.area, x, y)); // (of two rings on one spot, the one whose side this is)
    if (d <= Math.max(reach, t.reach ?? 0) && closer) { best = t; bd = d; }
  }
  if (best) return { t: best, how: 'grab' };
  for (const t of list) if (t.how !== 'handle') { const d = distance(t, x, y); if (d < bd) { best = t; bd = d; } }
  if (best) return { t: best, how: best.how === 'note' ? 'play' : 'pick' };
  for (const t of list) if (t.how === 'handle' && t.area && inside(t.area, x, y)) { const d = Math.hypot(x - t.x, y - t.y); if (d < bd) { best = t; bd = d; } }
  return best ? { t: best, how: 'place' } : null;
}
/** A control's value in words, as its slider or dropdown shows it. */
export function say(p, v, P) {
  if (p.type === 'select') return p.optionName?.(v, P) ?? p.options.find(([k]) => k === v)?.[1] ?? String(v);
  if (p.type === 'checkbox') return v ? 'on' : 'off';
  return p.fmt ? p.fmt(v, { ...P, [p.id]: v }) : String(v);
}

// the label by the pointer, one for the page
let tipEl = null, tipTimer = 0;
function tip(lines, x, y, ms = 0) {
  clearTimeout(tipTimer);
  if (!lines?.length) { if (tipEl) tipEl.hidden = true; return; }
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'forte-view-tip'; tipEl.setAttribute('aria-hidden', 'true'); document.body.append(tipEl); }
  tipEl.replaceChildren(...lines.map(([name, value]) => {
    const row = document.createElement('div'), b = document.createElement('b');
    row.textContent = value ? `${name} ` : name;
    if (value) { b.textContent = value; row.append(b); }
    return row;
  }));
  tipEl.hidden = false;
  const b = tipEl.getBoundingClientRect(), W = innerWidth;
  tipEl.style.left = `${Math.max(6, Math.min(W - b.width - 6, x - b.width / 2))}px`;
  tipEl.style.top = `${y - b.height < 6 ? y + 34 : y - b.height}px`;
  if (ms) tipTimer = setTimeout(() => { tipEl.hidden = true; }, ms);
}

const HAND = '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M6.2 8.6V2.9a1.15 1.15 0 0 1 2.3 0v4.2l3.9.8c.8.2 1.3.9 1.2 1.7l-.5 3.1c-.2 1.2-1.1 2-2.3 2H8.3c-.7 0-1.3-.3-1.8-.8L3.1 10.3a1.05 1.05 0 0 1 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';

export function handles(shell, canvas) {
  let list = [], ctx = null, near = 0, lit = 0, over = null, stirred = true, performed = false;
  const kept = new Map(); // a fitted view's scales, by name
  const drags = new Map(), taps = new Map(), played = new Map(); // by pointer
  const byId = new Map(shell.ALL.map((p) => [p.id, p]));
  const at = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const performing = () => document.body.classList.contains('perform');
  const now = () => performance.now();
  const names = (t) => (t.name ? [t.name] : t.params.map((id) => byId.get(id)?.label ?? id));
  const values = (t) => t.params.map((id) => [byId.get(id)?.label ?? id, byId.has(id) ? say(byId.get(id), shell.P[id], shell.P) : '']);

  // ---- the settings: the page's own, and in a plugin's window the plugin's --------------------------------
  const at0 = host ? new Map(host.describe.params.map((q, i) => [q.id, i])) : null;
  const hold = (t, on) => { if (host) for (const id of t.params) if (at0.has(id)) host.gesture?.(at0.get(id), on); };
  function apply(raw) {
    if (!raw) return null;
    const changes = {};
    for (const [id, v] of Object.entries(raw)) { const p = byId.get(id), x = p ? tidy(p, v) : v; if (x !== undefined) changes[id] = x; }
    if (host) for (const [id, v] of Object.entries(changes)) if (at0.has(id) && shell.P[id] !== v) host.set?.(at0.get(id), pluginValue(byId.get(id), v));
    shell.set(changes);
    return changes;
  }

  const choose = (t, x, y) => {
    if (t.act) { t.act(x, y); return null; }
    const raw = t.set(x, y), held = raw && { params: Object.keys(raw) };
    if (!raw) return null;
    hold(held, true);
    const c = apply(raw);
    hold(held, false);
    return c;
  };
  const play = (key, on) => { // (in a plugin's window the window plays it)
    if (host) host.note?.(key, on ? 0.7 : 0);
    else if (on) shell.noteOn?.(key, 0.7);
    else shell.noteOff?.(key);
  };

  // ---- listing them, as the view draws ----------------------------------------------------------------------
  const nameOf = (t) => t.id ?? `${t.how}:${t.params?.join() ?? t.key}`;
  const shows = () => !performing() || now() < near || drags.size > 0;
  const isOver = (t) => over?.id === nameOf(t) || [...drags.values()].some((d) => d.id === nameOf(t));
  const ring = (x, y, r, hot) => {
    ctx.save(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI);
    if (hot) { ctx.fillStyle = css('--accent'); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1; }
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.75; ctx.stroke();
    ctx.restore();
  };
  const outline = (t, hot) => {
    ctx.save(); ctx.setLineDash([]); ctx.globalAlpha = hot ? 0.95 : 0.6; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath();
    if (t.box) { const [l, tp, r, b] = t.box; ctx.roundRect(l - 1, tp - 1, r - l + 2, b - tp + 2, 4); }
    else if (t.band) { const [x, y, r0, r1] = t.band; ctx.arc(x, y, r1, 0, 2 * Math.PI); ctx.moveTo(x + r0, y); ctx.arc(x, y, r0, 0, 2 * Math.PI); }
    else if (t.seg) { ctx.globalAlpha *= 0.5; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.moveTo(t.seg[0], t.seg[1]); ctx.lineTo(t.seg[2], t.seg[3]); }
    else ctx.arc(t.x, t.y, Math.max(7, t.r ?? 0), 0, 2 * Math.PI);
    ctx.stroke(); ctx.restore();
  };
  let badge = null, told = null;
  // the hand beside the view's title: what can be changed here, and a tap on it lights that up
  function tell() {
    const uniq = (how) => [...new Set(list.filter((t) => t.how === how).flatMap(names))];
    const drag = uniq('handle'), tap = [...new Set(list.filter((t) => t.how === 'choice' && t.set).flatMap(names))], acts = [...new Set(list.filter((t) => t.act).map((t) => t.name))];
    const notes = list.some((t) => t.how === 'note'), key = `${drag.join()}|${tap.join()}|${acts.join()}|${notes}`;
    if (key === told) return;
    told = key;
    if (!badge) {
      const h2 = canvas.closest('.card')?.querySelector('.card-head h2');
      if (!h2) return;
      badge = document.createElement('button');
      badge.type = 'button'; badge.className = 'forte-hand'; badge.innerHTML = HAND;
      badge.addEventListener('click', () => {
        lit = near = now() + 2500;
        const b = badge.getBoundingClientRect();
        tip(badge.title.split('\n').map((x) => [x]), b.left + b.width / 2, b.top - 6, 4000);
        badge.blur();
      });
      h2.append(badge);
    }
    const text = [
      drag.length ? `Drag the ring${uniq('handle').length > 1 ? 's' : ''}: ${drag.join(', ')}` : '',
      tap.length ? `Tap to choose: ${tap.join(', ')}` : '',
      ...acts.map((a) => `Tap: ${a}`),
      notes ? 'Press a note to play it' : '',
    ].filter(Boolean);
    badge.hidden = !text.length;
    badge.title = text.join('\n'); badge.setAttribute('aria-label', `In this view. ${text.join('. ')}`);
  }
  const api = {
    /** The start of a frame: what the last one listed is forgotten once this one has listed its own. */
    begin(c) { ctx = c; if (list.length || told) tell(); list = []; },
    handle(t) {
      if (!Number.isFinite(t.x) || !Number.isFinite(t.y)) return;
      list.push({ ...t, how: 'handle' });
      if (shows()) { const hot = isOver(list[list.length - 1]) || now() < lit; ring(t.x, t.y, hot ? RING + 3 : RING, hot); }
    },
    choice(t) {
      list.push({ ...t, how: 'choice' });
      const hot = !!over?.same?.(t);
      if (hot || now() < lit) outline(t, hot);
    },
    note(t) { api.choice(t); list[list.length - 1].how = 'note'; },
    /** A fitted view's scale: as it is, or, while a ring here is held, as it was when the ring was taken. */
    steady(name, value) {
      if (drags.size && kept.has(name)) return kept.get(name);
      kept.set(name, value);
      return value;
    },
    /** For a view that draws only on a change: whether to draw this frame for its hands (and one more once they rest). */
    awake() {
      const p = performing(), on = drags.size > 0 || !!over || now() < Math.max(near, lit) || p !== performed || (list.length > 0 && told === null);
      const due = on || stirred;
      stirred = on; performed = p;
      return due;
    },
    list: () => list,
  };
  canvas.handles = api; // (for tools/check-pages.mjs)

  // ---- the pointer ------------------------------------------------------------------------------------------
  const shapeOf = (t) => t.box ?? t.seg ?? t.band ?? [t.x, t.y], kindOf = (t) => ['box', 'seg', 'band'].find((k) => t[k]);
  const sameAs = (t) => (u) => kindOf(t) === kindOf(u) && shapeOf(t).every((v, i) => Math.abs(v - shapeOf(u)[i]) < 1);
  const showTip = (lines, e, up) => tip(lines, e.clientX, e.clientY - up);
  function hover(e) {
    const [x, y] = at(e);
    let got = take(list, x, y);
    near = now() + 3000;
    const offers = got?.how === 'pick' ? offered(got.t, x, y) : null; // (null: nothing to choose there after all)
    if (got?.how === 'pick' && !offers) got = null;
    canvas.style.cursor = !got ? '' : got.how === 'grab' ? got.t.cursor ?? 'grab' : 'pointer';
    over = !got || got.how === 'place' ? null : { id: got.how === 'grab' ? nameOf(got.t) : null, how: got.how, t: got.t, same: got.how === 'grab' ? null : sameAs(got.t) };
    if (got?.how === 'grab') showTip(values(got.t), e, 16);
    else if (offers) showTip(offers, e, 16);
    else tip(null);
  }
  // what a choice would set, in words: the controls it changes (all of them, when it is what is set already), and at
  // most four; null when there is nothing to choose
  const worded = (c, P) => {
    const all = Object.entries(c).filter(([id]) => byId.has(id)).map(([id, v]) => [byId.get(id), tidy(byId.get(id), v)]), moved = all.filter(([p, v]) => v !== P[p.id]);
    return (moved.length ? moved : all).slice(0, 4).map(([p, v]) => [p.label, say(p, v, { ...P, ...c })]);
  };
  function offered(t, x, y) {
    if (t.act) return [[t.name, '']];
    const c = t.set(x, y);
    return c ? worded(c, shell.P) : null;
  }
  function move(d, e) {
    const [x, y] = at(e);
    d.t = list.find((t) => t.how === 'handle' && nameOf(t) === d.id) ?? d.t; // as the view last drew it
    let to = [x - d.dx, y - d.dy];
    if (kept.size) { const b = canvas.getBoundingClientRect(); to = [b.width, b.height].map((size, i) => Math.max(RING, Math.min(size - RING, to[i]))); } // off its picture, a fitted view's ring would be out of sight
    apply(d.t.set(...to));
    showTip(values(d.t), e, e.pointerType === 'mouse' ? 16 : 44);
  }
  const start = (e, t, dx, dy) => {
    drags.set(e.pointerId, { id: nameOf(t), t, dx, dy }); hold(t, true);
    try { canvas.setPointerCapture(e.pointerId); } catch { /* gone */ }
    canvas.style.cursor = t.cursor ?? 'grabbing';
  };
  canvas.classList.add('forte-handled');
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const [x, y] = at(e), mouse = e.pointerType === 'mouse', got = take(list, x, y, mouse ? MOUSE : FINGER);
    near = now() + 3000;
    if (!got) return;
    if (got.how === 'grab') { start(e, got.t, x - got.t.x, y - got.t.y); showTip(values(got.t), e, mouse ? 16 : 44); }
    else if (got.how === 'place' && mouse) { start(e, got.t, 0, 0); move(drags.get(e.pointerId), e); }
    else if (got.how === 'play') {
      played.set(e.pointerId, got.t.key); play(got.t.key, true);
      try { canvas.setPointerCapture(e.pointerId); } catch { /* gone */ }
    } else taps.set(e.pointerId, { x, y }); // a finger may be about to scroll the page: on its way up, if it stayed
  });
  // a finger on a ring or a note holds it, and doesn't scroll the page (a touch elsewhere does, as ever)
  canvas.addEventListener('touchstart', (e) => { if (drags.size + played.size && e.cancelable) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointermove', (e) => {
    const d = drags.get(e.pointerId);
    if (d) move(d, e);
    else if (e.pointerType === 'mouse') hover(e);
  });
  const end = (e) => {
    const d = drags.get(e.pointerId), tapped = taps.get(e.pointerId), mouse = e.pointerType === 'mouse';
    taps.delete(e.pointerId);
    if (played.has(e.pointerId)) { play(played.get(e.pointerId), false); played.delete(e.pointerId); }
    if (d) { drags.delete(e.pointerId); hold(d.t, false); near = now() + 3000; if (mouse) hover(e); else tip(null); return; }
    if (!tapped || e.type !== 'pointerup') return;
    const [x, y] = at(e), got = take(list, x, y, mouse ? MOUSE : FINGER);
    if (!got || got.how === 'grab' || got.how === 'play' || Math.hypot(x - tapped.x, y - tapped.y) > SLOP) return;
    const said = mouse ? null : offered(got.t, x, y);
    choose(got.t, x, y);
    if (said) tip(said, e.clientX, e.clientY - 30, 1600);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !drags.has(e.pointerId)) { over = null; near = 0; tip(null); } });
  // back to the default, as a double click on the slider
  canvas.addEventListener('dblclick', (e) => {
    const got = take(list, ...at(e));
    if (got?.how !== 'grab') return;
    e.stopImmediatePropagation(); // (the view may have a double click of its own)
    apply(Object.fromEntries(got.t.params.map((id) => [id, shell.DEFAULTS[id]])));
    showTip(values(got.t), e, 16);
  });
  return api;
}
