// preset-menus.js — the presets as two dropdowns, side by side: the first says which kind (Start here,
// the headings the instrument's presets are under, Your presets) and the second, the page's #preset,
// lists only that kind's, so neither is ever long. Choosing a kind opens its presets at once and
// changes no sound; leaving without choosing one goes back to the kind of the preset playing.
// #preset keeps every option (tours, program changes and the RISE's arrows step through them all):
// those of the other kinds are marked data-off, which shared/dropdown.js and the page's CSS leave
// out. On a phone held upright, which has no room for two, the first is hidden and #preset's own
// panel folds the kinds under their headings.
//
//   presetMenus(sel, one)   makes the first dropdown for #preset, and gives the element to put before
//                           it; one is the MediaQueryList of the sizes with one menu
// The first follows the second: a 'forte-named' event on #preset says its choice was changed by code.

import { openDropdown } from './dropdown.js';

const START = 'Start here', YOURS = 'Your presets';

export function presetMenus(sel, one) {
  const box = document.createElement('div'), kind = document.createElement('select');
  box.className = 'forte-presets forte-preset-kind'; // (a finger opens Forte's panel: shared/dropdown.js)
  kind.id = 'preset-kind';
  kind.setAttribute('aria-label', 'Kind of preset');
  box.append(kind);

  const kindOf = (o) => { const g = o.parentElement; return g?.tagName !== 'OPTGROUP' ? START : g.label === 'Save and share' ? YOURS : g.label; };
  const has = (o, k) => kindOf(o) === k || (k === START && 'pick' in o.dataset);

  // #preset lists the kind on show
  function list() {
    const all = one.matches, k = kind.value;
    if (all) delete sel.dataset.kind; else sel.dataset.kind = k === START ? 'start' : k === YOURS ? 'yours' : 'heading';
    for (const o of sel.options) o.toggleAttribute('data-off', !all && o.value !== '' && !has(o, k));
    for (const g of sel.querySelectorAll('optgroup')) g.toggleAttribute('data-off', !all && ![...g.children].some((o) => has(o, k)));
  }
  // the kind of the preset playing: the one it was chosen from (Start here lists presets of the others), and
  // while none plays (Custom configuration) the last
  let from = START;
  function follow() {
    const o = sel.selectedOptions[0];
    if (o && o.value !== '' && !has(o, from)) from = kindOf(o);
    kind.value = from;
    list();
  }
  function chosen() { const o = sel.selectedOptions[0]; if (o && o.value !== '' && has(o, kind.value)) from = kind.value; }
  function fill() {
    const was = kind.value, kinds = [START, ...new Set([...sel.querySelectorAll('optgroup')].map((g) => kindOf(g.firstElementChild ?? g)))];
    if (kinds.length !== kind.options.length || kinds.some((k, i) => kind.options[i].value !== k)) {
      kind.replaceChildren(...kinds.map((k) => new Option(k, k)));
      kind.value = kinds.includes(was) ? was : START;
      if (!kinds.includes(from)) from = START;
    }
    follow();
  }
  fill();
  new MutationObserver(fill).observe(sel, { childList: true, subtree: true }); // your own come and go
  for (const ev of ['change', 'forte-chosen']) sel.addEventListener(ev, chosen);
  for (const ev of ['change', 'forte-named']) sel.addEventListener(ev, () => queueMicrotask(follow)); // (after the page's own listeners: an action leaves the choice as it was)
  one.addEventListener('change', list);
  kind.addEventListener('change', list);
  kind.addEventListener('forte-chosen', (e) => openDropdown(sel, e.detail.touch)); // from Forte's panel: the presets, at once
  sel.addEventListener('forte-shut', () => setTimeout(follow)); // left without choosing one (or with: the same)
  // by the keyboard, whose system list opens nothing more: until it leaves the two
  for (const s of [kind, sel]) s.addEventListener('blur', () => setTimeout(() => { if (![kind, sel].includes(document.activeElement) && !sel.classList.contains('forte-open')) follow(); }));
  return box;
}
