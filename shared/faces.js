// faces.js — how a control is drawn. The rule, on every page (Jesse, 2026-12-27): a value is a slider;
// a choice is a row of push buttons where there are few to choose from, and a dropdown where there are
// many; on or off is a switch; and each has its name on top, but for the switches of a set (the levers
// below), which have theirs at the right. The exceptions are what a player of the real
// instrument pulls or presses, one for each sound it adds, and reads at a glance as a set: `face` on a
// checkbox draws it in the Controls panel as a
//   'drawknob' (a pipe organ's or a harmonium's stop), 'lever' (a harpsichord's hand stop) or
//   'tab' (a Clavinet's rocker).
// (The Tonewheel Organ's drawbars and tabs are its page's own.) The page's own input stays, out of
// sight, for the keyboard and screen readers. `pedal: true` on a checkbox above the keys draws it as a
// pedal (shared/layout.js). `slider: true` on a dropdown draws it as a slider with a stop for each option,
// in the list's order, the option's name its readout: for a long list with an order of its own (2d CFTs'
// theories in order of c). Styled in shared/layout.css.
//
// A dropdown of up to four options (FEW) becomes push buttons by itself (pushButtons, below), named by the
// options' names up to their explanation ("Waveguide", not "Waveguide (TE₁₁)"), or by `shortLabels`, one to
// an option; what the short names leave out stands behind the ⓘ (hintOf). Where the buttons don't
// fit on one line it stays the dropdown.

import { controlOwns } from './focus.js';

// a face's name: the label without its explanation, "(…)", or the name on the instrument
const faceName = (p) => p.faceLabel ?? p.label.replace(/\s*\([^()]*\)\s*$/, '');

// Give a parameter's .param its face, once the page has built it: wrap holds its label and input
// (and, for a slider, the .row with the .val). reset() puts the default back. Returns { show } for the
// page to call when the value changes, where there is something to show: a slider's slot is filled up to it.
export function dress(wrap, p, input, { reset = () => {} } = {}) {
  if (p.pedal) wrap.dataset.pedal = '';
  if (input?.tagName === 'SELECT') return p.slider ? listSlider(wrap, input, reset) : pushButtons(wrap, p, input);
  if (input?.type === 'range') { // filled from its left end to the cap (--fill)
    const show = () => input.style.setProperty('--fill', fillOf(input));
    input.addEventListener('input', show);
    show();
    return { show };
  }
  if (!p.face || !input) return null;
  wrap.dataset.face = p.face; // its label, restyled
  const name = faceName(p), lab = wrap.querySelector('label');
  if (lab && name !== p.label) { lab.textContent = name; lab.title = p.label; input.setAttribute('aria-label', p.label); }
  return null;
}

const FEW = 4; // as many options as are push buttons
// an option's name up to its explanation
const legend = (name) => name.replace(/\s*[(:,·].*$/, '').trim() || name;
/** The short names of a choice's push buttons, one to an option, or null where it is a dropdown: too many, or two alike. */
export function buttonNames(p) {
  if (p.type !== 'select' || p.slider || p.options.length < 2 || p.options.length > FEW) return null;
  const names = p.shortLabels ?? p.options.map(([, name]) => legend(name));
  return new Set(names).size === names.length ? names : null;
}

/** What a control's ⓘ shows, as an element, or null: its hint, and under it what the short names of its push buttons leave out. */
export function hintOf(p, face) {
  const cut = face?.names?.some((short, i) => short !== p.options[i][1]);
  if (!p.hint && !cut) return null;
  const el = document.createElement('div');
  el.className = 'hint'; el.textContent = p.hint ?? '';
  if (cut) p.options.forEach(([, name], i) => {
    const line = document.createElement('div');
    line.className = 'option'; line.textContent = name.toLowerCase().includes(face.names[i].toLowerCase()) ? name : `${face.names[i]}: ${name}`;
    el.append(line);
  });
  return el;
}

// A choice as push buttons side by side, one of them down. The dropdown stays, out of sight, the control the
// page sets and reads, for the keyboard and screen readers, and comes back wherever the buttons don't fit on
// one line (data-choice: 'buttons' or 'menu'). show() follows it, and its options where they come and go.
function pushButtons(wrap, p, select) {
  const names = buttonNames(p);
  if (!names) return null;
  const short = new Map(p.options.map(([value], i) => [String(value), names[i]]));
  const row = document.createElement('div');
  row.className = 'forte-choice';
  row.setAttribute('aria-hidden', 'true'); // the dropdown is the control
  row.addEventListener('click', (e) => {
    const i = [...row.children].indexOf(e.target.closest('span'));
    if (i < 0 || i === select.selectedIndex) return;
    select.selectedIndex = i;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  // the arrows press the next button, where a dropdown's could open its list over them (on a Mac)
  select.addEventListener('keydown', (e) => {
    const to = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.code];
    if (!to || wrap.dataset.choice !== 'buttons' || !controlOwns(e)) return;
    e.preventDefault();
    row.children[select.selectedIndex + to]?.click();
  });
  let made = '', need = 0; // the options it has buttons for, and the width they take
  const fit = () => {
    if (!wrap.clientWidth) return; // not on show
    if (!need) { row.classList.add('measuring'); need = row.offsetWidth; row.classList.remove('measuring'); }
    wrap.dataset.choice = need <= wrap.clientWidth ? 'buttons' : 'menu';
  };
  const show = () => {
    const options = [...select.options], now = options.map((o) => `${o.value}\t${o.text}`).join('\n');
    if (now !== made) {
      made = now; need = 0;
      row.replaceChildren(...options.map((o) => { const b = document.createElement('span'); b.textContent = short.get(o.value); b.title = o.text; return b; }));
      fit();
    }
    [...row.children].forEach((b, i) => b.classList.toggle('on', i === select.selectedIndex));
  };
  wrap.dataset.choice = 'buttons';
  select.before(row);
  show();
  new ResizeObserver(fit).observe(wrap);
  document.fonts?.ready.then(() => { need = 0; fit(); });
  return { show, names };
}

// how far along its slot a slider's cap is (any range: 0–1000, or a stop's index)
export const fillOf = (input) => `${(100 * (+input.value - +input.min)) / Math.max(1, +input.max - +input.min)}%`;

// A dropdown as a slider: a stop for each option, the option's name its readout, which keeps the room
// the longest name takes (data-widest, as a slider's). The dropdown stays, out of sight, the control
// the page sets and reads; the slider takes its id, so its label names the slider. show() follows it.
function listSlider(wrap, select, reset) {
  const lab = wrap.querySelector('label'), n = select.options.length;
  const row = document.createElement('div'), val = document.createElement('span'), range = document.createElement('input');
  row.className = 'row'; val.className = 'val';
  val.dataset.widest = [...select.options].map((o) => o.text).sort((a, b) => b.length - a.length)[0] ?? '';
  range.type = 'range'; range.min = 0; range.max = Math.max(1, n - 1); range.step = 1;
  range.dataset.stops = ''; range.style.setProperty('--stops', Math.max(1, n - 1)); // its scale marks each option
  range.id = select.id; select.removeAttribute('id'); select.hidden = true; select.tabIndex = -1;
  row.append(lab, val);
  wrap.insertBefore(row, select);
  wrap.insertBefore(range, select);
  const show = () => {
    const i = Math.max(0, select.selectedIndex), text = select.options[i]?.text ?? '';
    range.value = i; val.textContent = text;
    range.setAttribute('aria-valuetext', text);
    range.style.setProperty('--fill', `${(100 * i) / Math.max(1, n - 1)}%`);
  };
  range.addEventListener('input', () => {
    if (+range.value !== select.selectedIndex) {
      select.selectedIndex = +range.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    show();
  });
  range.addEventListener('dblclick', reset);
  show();
  return { el: range, show };
}
