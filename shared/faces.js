// faces.js — controls drawn as the instrument has them. The rule is a plain slider for a value, a
// dropdown for a choice and a switch for on or off, on every page (Jesse, 2026-12-27). The exceptions are
// what a player of the real instrument pulls or presses, one for each sound it adds, and reads at a glance
// as a set: `face` on a checkbox draws it in the Controls panel as a
//   'drawknob' (a pipe organ's or a harmonium's stop), 'lever' (a harpsichord's hand stop) or
//   'tab' (a Clavinet's rocker).
// (The Tonewheel Organ's drawbars and tabs are its page's own.) The page's own input stays, out of
// sight, for the keyboard and screen readers. `pedal: true` on a checkbox above the keys draws it as a
// pedal (shared/layout.js). `slider: true` on a dropdown draws it as a slider with a stop for each option,
// in the list's order, the option's name its readout: for a long list with an order of its own (2d CFTs'
// theories in order of c). Styled in shared/layout.css.

// a face's name: the label without its explanation, "(…)", or the name on the instrument
const faceName = (p) => p.faceLabel ?? p.label.replace(/\s*\([^()]*\)\s*$/, '');

// Give a parameter's .param its face, once the page has built it: wrap holds its label and input
// (and, for a slider, the .row with the .val). reset() puts the default back. Returns { show } for the
// page to call when the value changes, where there is something to show: a slider's slot is filled up to it.
export function dress(wrap, p, input, { reset = () => {} } = {}) {
  if (p.pedal) wrap.dataset.pedal = '';
  if (p.slider && input?.tagName === 'SELECT') return listSlider(wrap, input, reset);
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
