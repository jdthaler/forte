// expression.js — the five ways a held key is played beyond which key it is, as a Seaboard
// names them: Strike (how hard it goes down: velocity), Glide (its own pitch bend, MPE), Slide
// (its own CC74, MPE), Press (aftertouch and MPE pressure) and Lift (how fast it comes up:
// release velocity). Every instrument has a switch for each, in its Expression group: the ones
// that make little sense on it are off by default and in its presets (expression(), offInPresets:
// on a piano, its own bend, press and slide), and anyone can turn any of them on or off.
//
// The switches are the page's parameters (they go in P, presets, songs and links), not the
// engine's: shell.js adds the group, and the worklet (shared/worklet.js) holds back what a switch
// that is off would let through (createGate). The plugins have the same five as their own
// parameters (native/plugin/plugin.cpp), saved under the same ids.
//
// A page shows only the switches its instrument answers to (responds): Strike unless its
// descriptor says `strike: false`, Glide where `mpe.bend` is more than 0, Slide where
// `mpe.slide` (with a parameter to slide: slideOf), Press where it has `aftertouch` or `mpe.press`,
// and Lift where it has `lift` (what a slow or a fast release does).

/** @import { Group } from './types.js' */

export const EXPRESSION_IDS = ['strikeOn', 'glideOn', 'slideOn', 'pressOn', 'liftOn'];

/** @type {Group} */
export const EXPRESSION = {
  id: 'expression',
  title: 'Expression',
  open: false,
  params: [
    { id: 'strikeOn', label: 'Strike: how hard a key goes down', type: 'checkbox', def: true, hint: 'Off: every note as hard as the computer keys play.' },
    { id: 'glideOn', label: 'Glide: a note’s own pitch bend', type: 'checkbox', def: true, hint: 'MPE. Off: each note stays on its key’s pitch (the pitch wheel still bends them all).' },
    { id: 'slideOn', label: 'Slide: a note’s own slide (CC74)', type: 'checkbox', def: true, hint: 'MPE. Off: a finger moving along the key does nothing (the mod wheel still works).' },
    { id: 'pressOn', label: 'Press: pressing into a held key', type: 'checkbox', def: true, hint: 'Aftertouch and MPE pressure. Off: ignored.' },
    { id: 'liftOn', label: 'Lift: how fast a key comes up', type: 'checkbox', def: true, hint: 'Release velocity. Off: every release at the instrument’s usual speed.' },
  ],
};

export const EXPRESSION_DEFAULTS = Object.fromEntries(EXPRESSION.params.map((p) => [p.id, p.def]));

/**
 * An instrument's Expression group: the shared one, with the switches for the dimensions in `off`
 * (from 'strike', 'glide', 'slide', 'press', 'lift') off by default, as making little sense on it.
 * A descriptor puts it last in its groups, and gives its presets the same (offInPresets).
 */
export const expression = (off = []) => (off.length
  ? { ...EXPRESSION, params: EXPRESSION.params.map((p) => (off.includes(p.id.slice(0, -2)) ? { ...p, def: false } : p)) }
  : EXPRESSION);

/** Instrument descriptor I's Expression group (its own: expression()), or the shared one. */
export const expressionOf = (I) => I.groups?.find((g) => g.id === EXPRESSION.id) ?? EXPRESSION;

/** Whether instrument descriptor I answers to switch `id` (one of EXPRESSION_IDS). */
export function responds(I, id) {
  switch (id) {
    case 'strikeOn': return I.strike !== false;
    case 'glideOn': return (I.mpe?.bend ?? 0) > 0;
    case 'slideOn': return !!I.mpe?.slide && !!slideOf(I);
    case 'pressOn': return !!I.aftertouch || !!I.mpe?.press;
    case 'liftOn': return !!I.lift;
    default: return true;
  }
}

/**
 * The parameter a note's own slide (CC74) sets for that note alone, as { param, max, min }: the one
 * the descriptor's `mpe.slide` names (a parameter's id, or { param, max, min, oneWay }), else its mod
 * wheel's (`mpe.slide: true`); null for none. A slide is signed (shared/mpe.js slideFrom): at rest
 * (where the finger landed) the parameter's own value; at the key's top end `max` (the parameter's
 * maximum unless given), as the wheel fully up would set it; at its bottom end `min`, unless given
 * as far the other way (slideBottom). Between them as the wheel goes (shared/midi.js slideValue).
 */
export function slideOf(I) {
  const s = I.mpe?.slide, w = typeof s === 'string' || (s && typeof s === 'object') ? s : I.modWheel;
  if (!w) return null;
  const sl = typeof w === 'string' ? { param: w } : { ...w };
  const p = I.groups?.flatMap((g) => g.params).find((q) => q.id === sl.param);
  if (!p) return sl;
  sl.max ??= p.max;
  sl.min ??= slideBottom(p, sl.max, sl.oneWay);
  return sl;
}

/**
 * Where a slide down to the key's bottom end takes parameter p, when one up to its top takes it to
 * `top`: as far the other way from its default (in log(value) for a log one), or to the end of its
 * range where that is nearer. Where the range leaves no room that way (its default at the end of
 * it: a bebung, a plunger, a pallet open fully), or the slide's `oneWay` says the engine hears only
 * one way (the clavier's own felt, from none), down takes it to `top` as up does.
 */
export function slideBottom(p, top, oneWay = false) {
  const v = Math.min(p.max, Math.max(p.min, p.log ? (p.def * p.def) / top : 2 * p.def - top));
  return oneWay || v === p.def ? top : v;
}

/**
 * An instrument's presets with the dimensions that make little sense on it turned off in each
 * (`dims` from 'strike', 'glide', 'slide', 'press', 'lift'), as its defaults have them
 * (expression(dims)). A preset that sets a switch itself keeps its own.
 */
export const offInPresets = (presets, dims) =>
  presets.map((pr) => ({ ...pr, p: { ...Object.fromEntries(dims.map((d) => [`${d}On`, false])), ...pr.p } }));

/** The switches instrument I doesn't answer to (yet): its pages hide them, and its plugin and saved presets leave them out. */
export const unanswered = (I) => EXPRESSION_IDS.filter((id) => !responds(I, id));

/** A descriptor's groups with the Expression group after them (once). */
export const withExpression = (groups) => (groups.some((g) => g.id === EXPRESSION.id) ? groups : [...groups, EXPRESSION]);

/**
 * What the engine is sent, with the switches applied (shared/worklet.js). message(m) gives the
 * message to pass on (maybe changed), or null to drop it; params(P, send) reads the switches from
 * a new P, and a switch just turned off lets go of what it held (a bent note back on its pitch, a
 * slid one back to the wheel, a pressed one to no pressure), through send. keyVelocity: the
 * velocity a note gets with Strike off when P has no `velocity` (the computer keys').
 */
export function createGate(keyVelocity = 0.75) {
  let strike = true, glide = true, slide = true, press = true, lift = true, fixed = keyVelocity;
  const bent = new Set(), slid = new Set(), pressed = new Set(); // keys (null: the channel) holding some
  return {
    params(P, send) {
      if (!P) return;
      fixed = typeof P.velocity === 'number' ? P.velocity : keyVelocity;
      strike = P.strikeOn !== false; lift = P.liftOn !== false;
      if (glide && P.glideOn === false) for (const key of bent) send({ type: 'noteBend', key, value: 1 });
      if (slide && P.slideOn === false) for (const key of slid) send({ type: 'slide', key, value: NaN });
      if (press && P.pressOn === false) for (const key of pressed) send({ type: 'pressure', key, value: 0 });
      glide = P.glideOn !== false; slide = P.slideOn !== false; press = P.pressOn !== false;
      if (!glide) bent.clear();
      if (!slide) slid.clear();
      if (!press) pressed.clear();
    },
    message(m) {
      switch (m.type) {
        case 'noteOn': return strike ? m : { ...m, velocity: fixed };
        case 'noteOff': return lift || m.velocity === undefined ? m : { ...m, velocity: undefined };
        case 'noteBend': // a note's own bend (1: none, as a note struck plain starts)
          if (m.value === 1) { bent.delete(m.key); return m; }
          if (!glide) return null;
          bent.add(m.key); return m;
        case 'slide':
          if (Number.isNaN(m.value)) { slid.delete(m.key); return m; }
          if (!slide) return null;
          slid.add(m.key); return m;
        case 'pressure': {
          const key = m.key ?? null;
          if (!press) return null;
          if (m.value > 0) pressed.add(key); else pressed.delete(key);
          return m;
        }
        case 'panic': bent.clear(); slid.clear(); pressed.clear(); return m;
        default: return m;
      }
    },
  };
}
