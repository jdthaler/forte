// shell-controls.js — an instrument page's controls (shared/shell.js): each parameter's slider, menu or box in its
// group, what each shows of the settings and of the hands that move it, and which of them show.

import { dress, hintOf } from './faces.js';
import { EXPRESSION_IDS, responds } from './expression.js'; // the Expression switches
import { unfocus } from './focus.js';
import { markSlider, sliderAt, sliderValue } from './moves.js';
import { readout } from './readout.js'; // a slider's value, in the room beside its name
/** @import { Config, Shell } from './types.js' */

const toSlider = (p, v) => 1000 * sliderAt(p, v), fromSlider = (p, t) => sliderValue(p, t / 1000);
const nearest = (list, v) => list.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(list[b] - v) ? i : b), 0);

// every text a slider shows across its travel, ends and default included, which its readout has to have room
// for (shared/readout.js); digits are counted alike, as they are all as wide
function travel(p) {
  const seen = new Map();
  for (let t = 0; t <= 1000; t++) { // every place its slider stops
    for (const v of t === 0 ? [p.min, p.max, p.def, fromSlider(p, t)] : [fromSlider(p, t)]) {
      try { const x = String(p.fmt ? p.fmt(v) : v); seen.set(x.replace(/[0-9]/g, '0'), x); } catch { /* a format that needs more than the value */ }
    }
  }
  return seen.values();
}

// the brackets that end a name, "Strike point (from centre)", in a span of their own: beside its control it is
// Strike point (shared/layout.css), and the whole in its ⓘ, its tooltip and to a screen reader
const GLOSS = /^(.*\S)(\s+\([^()]*\))$/;
function gloss(label, name) {
  const of = label && GLOSS.exec(name);
  if (!of) return;
  const span = document.createElement('span');
  span.className = 'gloss'; span.textContent = of[2];
  label.replaceChildren(of[1], span); label.title = name;
}

/** @param {{ cfg: Config, shell: Shell, moves: any }} how */
export function createControls({ cfg, shell, moves }) {
  const controls = new Map();  // id → { p, input, val, wrap, face, say, stops? }
  const marked = new Set();    // those MPE is moving now
  const groupNotes = [];       // [what an empty group says, its parameters' ids]
  const slides = /** @type {any} */ (cfg.mpe?.slide)?.choice; // the dropdown for what a slide moves: in the MIDI panel, as Slide's (shared/moves.js)

  // A slider that picks one of a few values (stops: true, every step from min to max; or stops(P), the values the
  // other settings allow, in order): a position for each, one apart, which its cap clicks into and its scale marks
  // (data-stops, --stops: shared/layout.css). A value between them shows at the nearest; the value stays as it is.
  const stopsOf = (p) => {
    if (typeof p.stops === 'function') return p.stops(shell.P);
    return Array.from({ length: Math.round((p.max - p.min) / p.step) + 1 }, (_, i) => +(p.min + i * p.step).toFixed(9));
  };
  const restop = (c) => {
    const list = stopsOf(c.p);
    if (c.stops && list.join() === c.stops.join()) return false;
    c.stops = list;
    c.input.max = list.length - 1;
    c.input.style.setProperty('--stops', Math.max(1, list.length - 1));
    return true;
  };

  // ---- building them ---------------------------------------------------------------
  const select = (p, wrap) => {
    wrap.innerHTML = `<label for="p-${p.id}">${p.label}</label>`;
    const input = document.createElement('select'); input.id = `p-${p.id}`;
    for (const [k, name] of p.options) input.add(new Option(name, k));
    input.addEventListener('change', () => { shell.setParam(p.id, typeof p.def === 'number' ? +input.value : input.value); unfocus(input); });
    wrap.appendChild(input);
    return input;
  };
  const checkbox = (p, wrap) => {
    wrap.classList.add('check');
    const input = document.createElement('input'); input.type = 'checkbox'; input.id = `p-${p.id}`;
    input.addEventListener('change', () => { shell.setParam(p.id, input.checked); unfocus(input); });
    const lab = document.createElement('label'); lab.htmlFor = input.id; lab.textContent = p.label;
    wrap.append(input, lab);
    return input;
  };
  const slider = (p, wrap) => {
    wrap.innerHTML = `<div class="row"><label for="p-${p.id}">${p.label}</label><span class="val"></span></div>`;
    const input = document.createElement('input');
    input.type = 'range'; input.min = '0'; input.max = '1000'; input.step = '1'; input.id = `p-${p.id}`;
    if (p.stops) input.dataset.stops = '';
    input.addEventListener('input', () => {
      const c = controls.get(p.id);
      shell.setParam(p.id, c.stops ? c.stops[+input.value] : fromSlider(p, +input.value), true);
    });
    input.addEventListener('dblclick', () => shell.setParam(p.id, p.def));
    wrap.appendChild(input);
    return input;
  };
  function control(p) {
    const wrap = document.createElement('div');
    wrap.className = 'param';
    if (p.strip) wrap.dataset.perform = ''; // in the strip above the keys (shared/layout.js)
    const input = (p.type === 'select' ? select : p.type === 'checkbox' ? checkbox : slider)(p, wrap);
    const val = wrap.querySelector('.val');
    // a face: the control drawn as the instrument has it (shared/faces.js), named without the
    // explanation; the whole label stays its accessible name
    const face = dress(wrap, p, input, { reset: () => shell.setParam(p.id, p.def) });
    if (!wrap.dataset.face) gloss(wrap.querySelector('label'), p.label);
    const hint = hintOf(p, face);
    if (hint) wrap.appendChild(hint);
    return { p, input, val, wrap, face, hint };
  }
  function group(g) {
    const det = document.createElement('details');
    det.className = 'group'; det.open = g.open !== false;
    det.innerHTML = `<summary>${g.title}</summary>`;
    if (g.id) det.dataset.group = g.id;
    if (g.bank) det.dataset.bank = '';
    // faces first, side by side, then the rest (the page's order, not the parameters')
    for (const p of [...g.params].sort((a, b) => Number(!!b.face) - Number(!!a.face))) {
      if (EXPRESSION_IDS.includes(p.id) && !responds(cfg, p.id)) continue; // a switch for what this instrument doesn't answer to (yet)
      if (p.id === slides || p.control === false) continue;
      const { hint, ...made } = control(p);
      /** @type {typeof made & { say?: (text: string) => void, stops?: number[] }} */
      const c = made;
      det.appendChild(c.wrap);
      if (c.val) {
        const write = readout(c.val, () => travel(p), hint);
        c.say = (text) => { write(text); c.input.setAttribute('aria-valuetext', text); };
      }
      controls.set(p.id, c);
      if (p.stops && c.input.type === 'range') restop(c);
    }
    // a group whose every control is hidden by the others' settings says so, not just its title
    const none = document.createElement('p');
    none.className = 'muted group-empty'; none.hidden = true;
    none.textContent = g.empty ?? 'Nothing to set here with the other settings as they are.';
    det.appendChild(none);
    groupNotes.push([none, g.params.map((p) => p.id)]);
    return det;
  }
  for (const g of cfg.groups) if (!g.params.every((p) => p.id === slides)) document.querySelector('#groups').appendChild(group(g));
  // Minimal's controls, the volume first, and those Basic adds (shared/layout.js shows them, in this order)
  for (const [which, ids] of Object.entries({ main: ['volume', ...(cfg.main ?? [])], basic: cfg.basic ?? [] })) {
    ids.forEach((id, i) => { const c = controls.get(id); if (c) c.wrap.dataset[which] = i; });
  }

  // ---- what each shows -------------------------------------------------------------
  function refresh(id, dragging = false) {
    const c = controls.get(id);
    if (!c) return;
    if (EXPRESSION_IDS.includes(id)) tellSwitches(); // a Seaboard's panel shows it too
    const v = shell.P[id];
    if (c.p.type === 'select') { c.input.value = c.p.shows ? c.p.shows(shell.P) : v; c.face?.show(); }
    else if (c.p.type === 'checkbox') c.input.checked = !!v;
    else {
      if (!dragging) c.input.value = c.stops ? nearest(c.stops, v) : toSlider(c.p, v);
      c.face?.show();
      c.say(c.p.fmt ? c.p.fmt(v, shell.P) : String(v)); // a format may read the other settings (fmt(v, P))
      if (marked.has(id)) showMarks(); // (its readout is where it is moved to)
    }
  }
  // Where MPE has the sliders now (moves.marks): a mark on each for each finger that moves it, and its readout there
  // while one does; its cap stays where it is set (shared/layout.css --marks, --trail)
  function showMarks() {
    const now = moves.marks();
    for (const id of marked) {
      if (now.has(id)) continue;
      marked.delete(id);
      const c = controls.get(id);
      for (const v of ['--marks', '--trail']) c.wrap.style.removeProperty(v);
      delete c.wrap.dataset.moved;
      refresh(id);
    }
    for (const [id, m] of now) {
      const c = controls.get(id);
      if (c?.input.type !== 'range' || !c.val) continue;
      marked.add(id);
      markSlider(c.wrap, m.at, sliderAt(c.p, shell.P[id]));
      c.say(c.p.fmt ? c.p.fmt(m.value, { ...shell.P, [id]: m.value }) : String(m.value));
    }
  }
  // a dropdown's list, a shortcut's or a parameter's that offers(value, P): the options it offers with the settings as
  // they are, and the one it shows, shows(P) where it has one (what a choice the settings leave no room for comes to)
  const offer = ({ p, input, face }) => {
    const now = p.shows ? p.shows(shell.P) : shell.P[p.id];
    const list = p.options.filter(([k]) => k === now || p.offers(k, shell.P)).map(([k, name]) => [k, p.optionName?.(k, shell.P) ?? name]);
    if (list.map((o) => o.join('\t')).join('\n') !== [...input.options].map((o) => `${o.value}\t${o.textContent}`).join('\n')) {
      input.replaceChildren(...list.map(([k, name]) => new Option(name, k)));
    }
    input.value = now;
    face?.show();
  };

  // ---- which of them show ----------------------------------------------------------
  let listed = '';
  function show() {
    const all = [...controls.values()];
    for (const { p, wrap } of all) {
      wrap.hidden = p.showIf ? !p.showIf(shell.P) : false;
      if (p.mainIf) wrap.classList.toggle('more-only', !p.mainIf(shell.P));
    }
    for (const c of all) if (typeof c.p.stops === 'function' && c.stops && restop(c)) refresh(c.p.id);
    for (const c of all) if (c.p.offers) offer(c);
    for (const [note, ids] of groupNotes) note.hidden = ids.some((id) => !controls.get(id)?.wrap.hidden);
    // MPE and faders lists the controls that show, and follows the switches
    const key = all.map((c) => +c.wrap.hidden).join('') + [...EXPRESSION_IDS, slides].map((id) => shell.P[id]).join()
      + (slides ? shell.ALL.find((p) => p.id === slides).shows?.(shell.P) : '');
    if (key !== listed) { listed = key; moves.tell(); }
  }

  // ---- the Expression switches in the MIDI panel (shared/midi-panel.js) -------------------------
  // The panel asks for them ('forte-switches?') once it is up, and the shell answers with
  // 'forte-switches' ({ id: on } for each switch this instrument answers to), and again whenever
  // one changes, whatever changed it; the panel turns one with 'forte-switch' ({ id, on }), as its
  // checkbox here would.
  let telling = false;
  function tellSwitches() {
    if (telling) return;
    telling = true;
    queueMicrotask(() => {
      telling = false;
      const detail = Object.fromEntries(EXPRESSION_IDS.filter((id) => controls.has(id)).map((id) => [id, !!shell.P[id]]));
      document.dispatchEvent(new CustomEvent('forte-switches', { detail }));
    });
  }
  document.addEventListener('forte-switches?', tellSwitches);
  document.addEventListener('forte-switch', (e) => {
    const { id, on } = e.detail ?? {};
    if (EXPRESSION_IDS.includes(id) && controls.has(id)) shell.setParam(id, !!on);
  });

  return {
    show, refresh, showMarks,
    refreshAll() { for (const id of controls.keys()) refresh(id); },
    /** The readouts whose format reads the other settings (fmt(v, P), two arguments), but these: written again. */
    refreshOthers(ids) {
      for (const [id, c] of controls) if (!ids.includes(id) && c.p.fmt?.length > 1 && c.p.type !== 'select' && c.p.type !== 'checkbox') refresh(id);
    },
    shown: (id) => !controls.get(id)?.wrap.hidden,
  };
}
