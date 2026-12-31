// moves.js — what a controller's touch controls and the five dimensions of a held key move on an
// instrument, as the player chooses it, and where they have moved it to. The slots: a Seaboard RISE's
// faders 1–3 and its XY pad's X and Y (shared/midi.js FADERS), and Strike, Glide, Slide, Press and Lift
// (shared/expression.js). A page's MIDI panel has the dropdowns (shared/midi-panel.js, and shared/rise.js the
// faders' on the Seaboard's drawing); a plugin's window has them in a card of their own (movesGroup).
//
// A fader moves a control across its whole range, slider, dropdown or switch, and its slider goes with it:
// the descriptor's `faders` until another is chosen, or nothing.
//
// A dimension does what the instrument gives it (`own`: the note's own pitch, its own slide, its own
// press), until a control is chosen for it, any slider of the instrument. Then it moves that control for
// every note, from where its slider stands as far as the end chosen with it (`to`), and the slider stays
// put: what the engine is sent has the value moved (apply), and a mark on the slider shows where it is now
// (marks). Glide and Slide go either way, the other way as far again (or, where the slider has no room
// that way, the same way, as shared/expression.js slideBottom has it). The newest finger's strike, glide
// and slide lead, and the hardest press; when the last finger leaves, a glide or a slide stays where it
// was until the next note, as a note's own does. In place of what the instrument gives Glide, Slide and
// Press; as well as what it gives Strike and Lift, which still set how loud and how the note ends.
//
// The marks show the instrument's own too, wherever that comes to moving a control: its own slide (on the
// parameter it slides, one mark a finger), and what the descriptor's `shows` says of its press or glide:
//   shows: { press: (x, P) => ({ param: value }), glide: (semitones, P) => … }   one mark a finger, or
//   shows: { press: { of: 'hardest' | 'newest', at: (x, P) => … } }   one for them all
// where x is 0…1 and value what the engine then plays with. (`slide: (value, P) => …` where a slide's
// parameter isn't simply set to the value: 2d CFTs; `slide: { of: 'newest' }` where every note has the newest
// one's: the arcs' one gap.) test/moves-tests.mjs holds each press to its engine.
//
// Choices are the player's, not the sound's: kept in this browser for each instrument (forte/<id>/moves/v1:
// only what differs from the instrument's own), and no preset, link or song changes them.

import { FADERS, controllersOf, oneWaySlide, mpeMode } from './midi.js';
import { EXPRESSION, EXPRESSION_IDS, responds, slideOf } from './expression.js';
import { TUNING_KEEP } from './tuning.js';
import { unfocus } from './focus.js';
import { oneValue } from './readout.js';
/** @import { Instrument, Params } from './types.js' */

export const DIMENSIONS = [
  ['strike', 'Strike', 'how fast a finger lands: the velocity'],
  ['glide', 'Glide', 'a finger moving sideways: the note’s own pitch bend'],
  ['slide', 'Slide', 'a finger moving up and down the key: CC74'],
  ['press', 'Press', 'pressing into the key: the note’s own pressure'],
  ['lift', 'Lift', 'how fast a finger leaves: the release velocity'],
];
const DIMS = DIMENSIONS.map(([id]) => id);
/**
 * The slots, in order: { id, name, tag, cc } a fader or the pad's X or Y; { id, name, dim } a dimension.
 * @type {{ id: string, name: string, tag?: string, cc?: number, dim?: boolean }[]}
 */
export const SLOTS = [
  ...FADERS.map(([cc, name], i) => ({ id: ['fader1', 'fader2', 'fader3', 'padX', 'padY'][i], name, tag: i < 3 ? String(i + 1) : name.slice(-1), cc })),
  ...DIMENSIONS.map(([id, name]) => ({ id, name, dim: true })),
];
const slotOf = (id) => SLOTS.find((s) => s.id === id);
export const GLIDE_REACH = 6; // semitones: a glide this far takes its control all the way
const EVERY = 8;              // ms: how often the engine is sent a moved value, at most (a note-on doesn't wait)

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Where value v of parameter p is along its slider, 0…1 (in log(value) for a log one). */
export const sliderAt = (p, v) => (p.log ? Math.log(v / p.min) / Math.log(p.max / p.min) : (v - p.min) / (p.max - p.min));
/** The value of parameter p at u (0…1) along its slider, on its step. */
export function sliderValue(p, u) {
  let v = p.log ? p.min * (p.max / p.min) ** u : p.min + (p.max - p.min) * u;
  if (p.step) v = Math.round(v / p.step) * p.step;
  return clamp(v, p.min, p.max);
}
/** The end of parameter p's slider farther from value v: how far a dimension takes it unless told. */
export const farEnd = (p, v) => (sliderAt(p, v) > 0.5 + 1e-9 ? p.min : p.max);

/**
 * Parameters moved: moved, a list of [p, from (its value), to, amount (−1…1)], to { id: value }. Each goes from
 * where it stands toward `to` by its amount, along its slider, a negative one the other way, and several on
 * one parameter add up. down 'same' (the slider has no room the other way, at its end) goes toward `to` too,
 * 'none' stays.
 */
export function moveAll(moved, oneWay = 'both') {
  const at = new Map();
  for (const [p, from, to, amount] of moved) {
    if (!amount) continue;
    const u0 = sliderAt(p, from), d = sliderAt(p, to) - u0;
    if (Math.abs(d) < 1e-9) continue;
    const room = d > 0 ? u0 > 1e-6 : u0 < 1 - 1e-6; // any the other way?
    const s = amount < 0 && !room ? (oneWay === 'up' ? 0 : -amount) : amount;
    at.set(p, (at.get(p) ?? u0) + s * d);
  }
  return Object.fromEntries([...at].map(([p, u]) => [p.id, sliderValue(p, clamp(u, 0, 1))]));
}

const isSlider = (p) => !p.type && !p.stops;

/**
 * An instrument's moves. I: its descriptor (with `console` for the parameters it keeps its own way); P(): its
 * parameters' values now (a console's among them); shown(id): whether its page shows a control with the
 * settings as they are; set(id, value): a parameter moved by hand; changed(): the engine is due what apply()
 * gives (at most every 8 ms; flush() at once); paint(): the marks moved. store: where the browser keeps the
 * choices ('' : nowhere). mode() and oneWay(): MPE's mode and what a slide down does without room for it.
 * In a plugin's window (native/plugin/editor.html) the plugin keeps the choices and moves the controls
 * (native/plugin/moves.h): chose(slot id) hands it one made here, and follow() takes what it says.
 * @param {{ I: Instrument, P: () => Params, shown?: (id: string) => boolean,
 *   set?: (id: string, value: any) => void, changed?: () => void, paint?: () => void, store?: string,
 *   mode?: () => any, oneWay?: () => any, chose?: (id: string) => void }} how
 */
export function createMoves({ I, P, shown = () => true, set = () => {}, changed = () => {}, paint = () => {}, store = `forte/${I.id}/moves/v1`, mode = mpeMode, oneWay = oneWaySlide, chose = () => {} }) {
  const groups = [...I.groups, ...(I.console?.groups ?? [])];
  const never = new Set([...(I.pageOnly ?? []), ...EXPRESSION_IDS, ...TUNING_KEEP]);
  const params = groups.flatMap((g) => g.params);
  const byId = new Map(params.map((p) => [p.id, p]));
  const desk = new Set((I.console?.groups ?? []).flatMap((g) => g.params.map((p) => p.id)));
  const own = controllersOf(I);          // CC → what the descriptor gives it
  const map = { ...own };                // … and what it moves now (the page's `controllers`)
  const slideP = byId.get(slideOf(I)?.param);
  // the dropdown that picks what its own slide moves (2d CFTs)
  const choice = byId.get(/** @type {any} */ (I.mpe?.slide)?.choice);
  const can = (slot, p) => !!p && !never.has(p.id) && p !== choice && (!slot.dim || isSlider(p));

  // ---- the choices, kept in this browser ----
  const chosen = {}; // a fader: a parameter's id, or '' for nothing; a dimension: { param, to }
  try {
    for (const [id, c] of Object.entries(JSON.parse((store && localStorage.getItem(store)) || '{}'))) {
      const slot = slotOf(id);
      if (!slot) continue;
      if (!slot.dim) { if (c === '' || can(slot, byId.get(c))) chosen[id] = c; }
      else if (can(slot, byId.get(c?.param)) && Number.isFinite(c.to)) { const p = byId.get(c.param); chosen[id] = { param: p.id, to: clamp(c.to, p.min, p.max) }; }
    }
  } catch { /* corrupt, or storage blocked */ }
  const save = () => { if (store) try { if (Object.keys(chosen).length) localStorage.setItem(store, JSON.stringify(chosen)); else localStorage.removeItem(store); } catch { /* storage blocked */ } };
  const remap = () => {
    for (const s of SLOTS) if (!s.dim) { if (s.id in chosen) { if (chosen[s.id]) map[s.cc] = chosen[s.id]; else delete map[s.cc]; } else if (s.cc in own) map[s.cc] = own[s.cc]; else delete map[s.cc]; }
  };
  remap();

  // ---- the fingers, and how far each dimension is ----
  const fingers = new Map(); // key → { glide (semitones), slide (−1…1), press (0…1), own (its slide's value, NaN: none) }, the newest last
  const amount = Object.fromEntries(DIMS.map((d) => [d, 0]));
  let channel = 0; // the channel's pressure, every note's
  const count = { strike: 0, lift: 0 }, watchers = new Set(); // how many of each so far; who is told as any of it moves (watch)
  const finger = (key) => { let f = fingers.get(key); if (!f) fingers.set(key, f = { glide: 0, slide: 0, press: 0, own: NaN }); return f; };
  const newest = () => { let last = null; for (const f of fingers.values()) last = f; return last; };

  let sent = -Infinity, timer = 0, pending = false, last = '';
  const flush = () => { if (!pending) return; pending = false; clearTimeout(timer); sent = performance.now(); changed(); };
  const due = () => {
    if (pending) return;
    pending = true;
    const wait = sent + EVERY - performance.now();
    if (wait <= 0) flush(); else timer = setTimeout(flush, wait);
  };
  const update = () => {
    const n = newest();
    if (n) { amount.glide = clamp(n.glide / GLIDE_REACH, -1, 1); amount.slide = n.slide; }
    amount.press = Math.max(channel, ...[...fingers.values()].map((f) => f.press));
    const now = DIMS.map((d) => (chosen[d] ? amount[d] : 0)).join();
    if (now !== last) { last = now; due(); }
    paint();
    for (const fn of watchers) fn();
  };

  // what the dimensions with a control chosen make of it now: { id: value }
  const live = (now = P()) => moveAll(DIMS.filter((d) => chosen[d] && amount[d]).map((d) => [byId.get(chosen[d].param), now[chosen[d].param], chosen[d].to, amount[d]]), oneWay());

  const switchOf = (d) => `${d}On`;
  const isOn = (d) => P()[switchOf(d)] !== false;
  const tell = (id = null) => { if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('forte-moves', { detail: id })); };

  const moves = {
    I, map, chosen, byId,
    /** Whether a control is chosen for dimension d in place of what the instrument gives it: its own isn't to sound. */
    takes: (d) => !!chosen[d] && d !== 'strike' && d !== 'lift',
    /** What the engine and the chain are given: the settings Q (as the page keeps them), with what is moved moved. */
    apply(Q) {
      const at = Object.entries(live()), its = (yes) => Object.fromEntries(at.filter(([id]) => desk.has(id) === yes));
      if (!at.length) return Q;
      const C = I.console, on = its(true);
      return { ...Q, ...its(false), ...(Object.keys(on).length && C.put({ ...C.get(Q), ...on }, Q)) };
    },
    flush,
    live,
    P,
    tell,

    // ---- what the player does ----
    strike(key, vel) { const f = finger(key); fingers.delete(key); fingers.set(key, f); amount.strike = clamp(vel, 0, 1); count.strike++; update(); },
    glide(key, semitones) { finger(key).glide = semitones; update(); },
    /** s: how far it has slid (NaN: none); value: what its own slide sends the engine */
    slide(key, s, value = NaN) { const f = finger(key); f.slide = Number.isNaN(s) ? 0 : s; f.own = value; update(); },
    press(key, x) { if (key === null || key === undefined) channel = x; else if (x || fingers.has(key)) finger(key).press = x; update(); },
    lift(key, vel) { fingers.delete(key); if (vel !== undefined) { amount.lift = clamp(vel, 0, 1); count.lift++; } update(); },
    /** fn() after any of these. */
    watch(fn) { watchers.add(fn); return () => watchers.delete(fn); },
    /** The hands now, as the instrument hears them: the newest finger's strike, glide (semitones) and slide (−1…1), the
        hardest press, the last lift; down, whether a finger is; count, the strikes and the lifts so far. */
    hands() {
      const n = newest();
      return { strike: amount.strike, glide: n?.glide ?? 0, slide: n?.slide ?? 0, press: amount.press, lift: amount.lift, down: !!n, count: { ...count } };
    },
    /** A control set by hand, or a preset: with no finger down, what stayed where the last one left it lets go. */
    rest(id = null) {
      if (fingers.size) return;
      for (const d of DIMS) if (d !== 'press' && (id === null || chosen[d]?.param === id)) amount[d] = 0;
      update();
    },
    panic() { fingers.clear(); channel = 0; for (const d of DIMS) amount[d] = 0; update(); },

    /**
     * Where the player's hands have the sliders now: Map parameter id → { at: [0…1 along the slider, …], value },
     * the value the newest finger's.
     */
    marks() {
      const out = new Map(), now = P(), Q = { ...now, ...live(now) };
      const add = (values) => {
        for (const [id, v] of Object.entries(values ?? {})) {
          const p = byId.get(id);
          if (!p || !isSlider(p) || !Number.isFinite(v)) continue;
          const u = clamp(sliderAt(p, v), 0, 1);
          if (Math.abs(u - sliderAt(p, now[id])) < 1e-4 && !out.has(id)) continue; // at the cap: nothing to mark
          const m = out.get(id) ?? { at: [], value: v };
          if (!m.at.some((x) => Math.abs(x - u) < 1e-4)) m.at.push(u);
          m.value = clamp(v, p.min, p.max);
          out.set(id, m);
        }
      };
      add(live(now));
      const shows = (d, of) => { // the instrument's own
        const s = I.shows?.[d];
        if (!s || moves.takes(d) || !isOn(d)) return;
        const xs = [...fingers.values()].map(of);
        if (typeof s === 'function') { for (const x of xs.map((v) => (d === 'press' ? Math.max(v, channel) : v))) if (x) add(s(x, Q)); return; }
        const x = s.of === 'newest' ? xs.at(-1) ?? 0 : xs.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
        const most = d === 'press' ? Math.max(x, channel) : x;
        if (most) add(s.at(most, Q));
      };
      if (slideP && !moves.takes('slide') && isOn('slide')) {
        const its = I.shows?.slide, one = typeof its === 'object' && its.of === 'newest';
        for (const f of one ? [newest()] : fingers.values()) if (f && !Number.isNaN(f.own) && f.slide) add(typeof its === 'function' ? its(f.own, Q) : { [slideP.id]: f.own });
      }
      shows('glide', (f) => f.glide);
      shows('press', (f) => f.press);
      return out;
    },

    // ---- choosing ----
    /** What slot id moves now: 'own' (a dimension's as the instrument gives it), '' (nothing), or a parameter's id. */
    now(id) {
      const s = slotOf(id);
      if (!s.dim) { const c = map[s.cc]; return (typeof c === 'object' ? c?.param : c) ?? ''; }
      return chosen[id] ? chosen[id].param : responds(I, switchOf(id)) && isOn(id) ? 'own' : '';
    },
    /** A slot's list: [group, [[value, name], …]]: 'own', '' and the parameters it can move with the settings as they are. */
    options(id) {
      const s = slotOf(id), at = moves.now(id), top = [];
      if (s.dim && responds(I, switchOf(id))) {
        if (id === 'slide' && choice) for (const [k, name] of choice.options) { if (!choice.offers || choice.offers(k, P())) top.push([`own:${k}`, `Each note’s own: ${name.split(':')[0]}`]); }
        else top.push(['own', id === 'slide' ? `Each note’s own: ${plain(slideP.label)}` : `Each note’s own ${id}`]);
      }
      top.push(['', 'Nothing']);
      const out = [['', top]];
      for (const g of groups) {
        const list = g.params.filter((p) => p.id === at || (can(s, p) && shown(p.id))).map((p) => [p.id, plain(p.label)]);
        if (list.length) out.push([g.title, list]);
      }
      return out;
    },
    /** The value its dropdown shows: now(), an own slide with a choice of its own by that ('own:flux'). */
    value(id) { const at = moves.now(id); return at === 'own' && id === 'slide' && choice ? `own:${choice.shows ? choice.shows(P()) : P()[choice.id]}` : at; },
    choose(id, value) {
      const s = slotOf(id);
      if (!s.dim) {
        const c = own[s.cc];
        if (value === ((typeof c === 'object' ? c?.param : c) ?? '')) delete chosen[id]; else chosen[id] = value;
        remap();
      } else if (value === '' || value.startsWith('own')) {
        delete chosen[id];
        if (value.startsWith('own:') && choice) set(choice.id, value.slice(4));
        if (responds(I, switchOf(id))) set(switchOf(id), value !== '');
      } else {
        const p = byId.get(value);
        chosen[id] = { param: value, to: farEnd(p, P()[value]) };
      }
      save(); due(); paint(); tell(id); chose(id);
    },
    /** How far dimension id takes the control chosen for it: its end's value (null: none chosen). */
    reach: (id) => chosen[id]?.to ?? null,
    setReach(id, to) { if (!chosen[id]) return; chosen[id].to = to; save(); due(); paint(); tell(); chose(id); },
    /** Whether anything is chosen that isn't the instrument's own. */
    any: () => Object.keys(chosen).length > 0,
    /** Every slot back to what the instrument gives it. */
    reset() { const were = Object.keys(chosen); for (const id of were) delete chosen[id]; remap(); save(); due(); paint(); tell(); were.forEach((id) => chose(id)); },
    /**
     * A plugin's (its poll, native/plugin/plugin.cpp movesValue): what each slot moves, { slot id: as chosen has it },
     * and touch, its fingers and amounts ({ f, a, ch }; null: none).
     */
    follow({ choices, touch } = /** @type {{ choices?: any, touch?: any }} */ ({})) {
      if (choices) {
        for (const id of Object.keys(chosen)) delete chosen[id];
        Object.assign(chosen, choices);
        remap(); tell();
      }
      if (touch !== undefined) {
        fingers.clear();
        (touch?.f ?? []).forEach(([glide, slide, press, own = NaN], i) => fingers.set(i, { glide, slide, press, own }));
        DIMS.forEach((d, i) => { amount[d] = touch?.a[i] ?? 0; });
        channel = touch?.ch ?? 0;
      }
    },
    /** In a line, what dimension d does here. */
    says(d) {
      const c = chosen[d];
      if (!c) return says(I, params, d, isOn(d), mode());
      const name = plain(byId.get(c.param).label);
      if (mode() === 'off' && (d === 'glide' || d === 'slide')) return UNHEARD;
      return {
        strike: `the hardest strike takes ${name} there, for every note, besides how loud it is`,
        glide: `gliding ${GLIDE_REACH} semitones up takes ${name} there, for every note, and down as far the other way; no pitch bends`,
        slide: `sliding to the key’s top takes ${name} there, for every note, and down as far the other way`,
        press: `a full press takes ${name} there, for every note; the hardest press leads`,
        lift: `the fastest lift takes ${name} there, for every note, until the next lift`,
      }[d];
    },
  };
  return moves;
}

const plain = (label) => label.replace(/\u00ad/g, '');
const UNHEARD = 'nothing while MPE is off (its switch is with the devices plugged in)';

/** What dimension d does on instrument I as its descriptor has it, in a line; on: its Expression switch; mode: MPE's. */
export function says(I, params, d, on = true, mode = mpeMode()) {
  if (!I) return '';
  const { bend = 0, slide = false, press = false } = I.mpe ?? {};
  if (mode === 'off' && (d === 'glide' || d === 'slide')) return UNHEARD;
  if (!on) { const hint = EXPRESSION.params.find((q) => q.id === `${d}On`).hint; return hint.slice(hint.indexOf('Off:')); } // 'Off: …', what the switch off does
  const wp = params.find((p) => p.id === slideOf(I)?.param); // what a slide moves (shared/expression.js)
  switch (d) {
    case 'strike': return I.strike === false ? 'nothing here' : typeof I.strike === 'string' ? I.strike : 'how loud, as a key’s velocity';
    case 'glide': return bend && I.glide ? I.glide : press && bend ? `presses the key as the wheel does, up to ${bend} semitones`
      : bend ? `bends the note alone, up to ±${bend} semitones` : 'nothing here: each note keeps its own pitch';
    case 'slide': return slide && wp ? `${plain(wp.label)}, for that note alone, up or down as the finger slides from where it landed` : 'nothing here';
    case 'press': return I.aftertouch || 'nothing here';
    default: return I.lift || 'nothing here: every note is let go alike';
  }
}

/** The page's moves: shared/shell.js gives them once; pageMoves() returns them, or null on a page without. */
let page = null;
export function pageMoves(moves) { if (moves) page = moves; return page; }

/**
 * Mark a slider's .param where its value has been moved to: at, places 0…1 along it (one a finger), from
 * where its cap stands (base). shared/layout.css draws them: --marks on the slider, and --trail in its slot
 * from the cap to the marks.
 */
export function markSlider(wrap, at, base) {
  // the cap's centre travels from half its width (--cap-w, shared/layout.css) to that short of the end
  const x = (u, d = 0) => `calc(var(--cap-w, 14px) * ${(0.5 - u).toFixed(4)} + ${d}px + ${(100 * u).toFixed(2)}%)`;
  const lo = Math.min(base, ...at), hi = Math.max(base, ...at);
  wrap.dataset.moved = '';
  wrap.style.setProperty('--marks', at.map((u) => {
    const l = (d) => x(u, d);
    return `linear-gradient(90deg, transparent ${l(-4)}, var(--mark-glow) ${l(-1.5)}, var(--mark) ${l(-1.5)} ${l(1.5)}, var(--mark-glow) ${l(1.5)}, transparent ${l(4)})`;
  }).join(', '));
  wrap.style.setProperty('--trail', `linear-gradient(90deg, transparent ${x(lo)}, var(--mark-glow) ${x(lo)} ${x(hi)}, transparent ${x(hi)})`);
}

// ---- the dropdowns -----------------------------------------------------------------------------------

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

/** Slot id's dropdown, which follows the choice wherever it is made ('forte-moves'). */
export function movePicker(moves, id, { label = slotOf(id).name, domId = '' } = {}) {
  const sel = el('select', 'forte-move');
  if (domId) sel.id = domId;
  sel.setAttribute('aria-label', slotOf(id).dim ? `What ${label} moves` : `What ${slotOf(id).name} (CC ${slotOf(id).cc}) moves`);
  const fill = () => {
    const list = moves.options(id), key = JSON.stringify(list);
    if (sel.dataset.list !== key) {
      sel.dataset.list = key;
      sel.replaceChildren(...list.flatMap(([title, options]) => {
        const os = options.map(([v, name]) => new Option(name, v));
        if (!title) return os;
        const g = document.createElement('optgroup'); g.label = title; g.append(...os);
        return [g];
      }));
    }
    sel.value = moves.value(id);
    sel.title = sel.selectedOptions[0]?.text ?? '';
  };
  sel.addEventListener('change', () => { moves.choose(id, sel.value); unfocus(sel); });
  document.addEventListener('forte-moves', fill);
  fill();
  return sel;
}

/** How far dimension id takes its control: a slider of that control's values, shown while one is chosen. */
export function moveReach(moves, id, { domId = '' } = {}) {
  const row = el('div', 'forte-reach'), lab = el('label', '', 'As far as'), val = el('span', 'val'), input = el('input');
  input.type = 'range'; input.min = 0; input.max = 1000; input.step = 1;
  if (domId) { input.id = domId; lab.htmlFor = domId; }
  input.setAttribute('aria-label', `How far ${slotOf(id).name} takes it`);
  row.append(lab, input, val);
  const show = (dragging = false) => {
    const to = moves.reach(id), p = to === null ? null : moves.byId.get(moves.chosen[id].param);
    row.hidden = !p;
    if (!p) { input.setAttribute('aria-valuetext', 'no control chosen'); return; }
    if (!dragging) input.value = Math.round(1000 * sliderAt(p, to));
    input.style.setProperty('--fill', `${+input.value / 10}%`);
    const text = p.fmt ? oneValue(p.fmt(to, moves.P())) : String(to); // (a format may read the other settings)
    val.textContent = text;
    input.setAttribute('aria-valuetext', text);
  };
  input.addEventListener('input', () => { moves.setReach(id, sliderValue(moves.byId.get(moves.chosen[id].param), +input.value / 1000)); show(true); });
  document.addEventListener('forte-moves', () => show(document.activeElement === input));
  show();
  return row;
}

/** What a slot's ⓘ says; 'chosen', what choosing a control for a dimension does. */
export const slotHint = (id) => HINTS[id] ?? `A Seaboard RISE’s three faders and its XY pad, or any controller that sends the same CCs. Each moves the control chosen for it across its whole range, a dropdown through its options and a switch on from halfway, and the control’s own slider moves with it. Kept in this browser for this instrument, whatever the preset.`;

/** A plugin's window's card: every slot with its dropdown, and what each dimension then does (native/plugin/editor.html). */
export function movesGroup(moves) {
  const det = el('details', 'group forte-moves');
  det.open = true;
  det.append(el('summary', '', 'MPE and faders'));
  const said = [];
  for (const s of SLOTS) {
    const wrap = el('div', `param forte-move-param${s.dim ? ' dim' : ''}`), lab = el('label', '', s.dim ? s.name : s.id === 'fader1' ? 'Fader 1' : s.name);
    lab.htmlFor = `move-${s.id}`;
    wrap.append(lab, movePicker(moves, s.id, { domId: `move-${s.id}` }));
    if (s.dim) {
      const what = el('p', 'forte-move-what');
      said.push(() => { what.textContent = moves.says(s.id); });
      wrap.append(moveReach(moves, s.id, { domId: `move-${s.id}-to` }), what);
    }
    wrap.append(el('div', 'hint', HINTS[s.id] ?? `CC ${s.cc}, as a Seaboard RISE’s ${s.name.startsWith('Pad') ? `XY pad sends its ${s.tag}` : `${s.name.toLowerCase()} sends it`} (or any controller): it moves the control chosen here across its whole range, a dropdown through its options and a switch on from halfway. The control’s own slider moves with it. Kept in this browser for this instrument, whatever the preset.`));
    det.append(wrap);
  }
  const reset = el('button', 'forte-move-reset', 'Back to the instrument’s own');
  reset.type = 'button';
  reset.title = 'Every fader and dimension as this instrument has it';
  reset.addEventListener('click', () => { moves.reset(); unfocus(reset); });
  det.append(reset);
  const show = () => { for (const f of said) f(); reset.disabled = !moves.any(); };
  document.addEventListener('forte-moves', show);
  document.addEventListener('forte-mpe', show);
  show();
  return det;
}
const CHOSEN = ' Or choose any slider of the instrument: it then moves for every note, from where it stands as far as the end you set';
const HINTS = {
  chosen: 'Or choose any slider of the instrument for one of them: it then moves that control for every note, from where the slider stands as far as the end you set, and a mark on the slider shows where it is. The switch at the end of each line turns it off here.',
  strike: `How fast a finger lands (a MIDI key’s velocity).${CHOSEN} by the hardest strike, and stays there until the next note. The strike still sets how loud the note is; Nothing plays every note alike.`,
  glide: `A finger moving sideways along the keys: the note’s own pitch bend (MPE).${CHOSEN} by a glide of ${GLIDE_REACH} semitones up, and as far the other way down (or the same way, where it has no room), with the newest finger; the notes then keep their pitch.`,
  slide: `A finger moving up or down the key: the note’s own CC74 (MPE).${CHOSEN} at the key’s top end, and as far the other way at its bottom (or the same way, where it has no room), with the newest finger.`,
  press: `Pressing into a held key: the note’s own pressure (MPE), or aftertouch.${CHOSEN} by a full press, with the finger that presses hardest.`,
  lift: `How fast a finger leaves (a MIDI key’s release velocity).${CHOSEN} by the fastest lift, and stays there until the next. The lift still does what it does here too.`,
};
