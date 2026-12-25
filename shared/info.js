// info.js — what an ⓘ button opens: a small window over the page with an explanation in it (a
// control's hint, a view's caption). Nothing on the page moves for it, and there is one at a time:
// opening another closes it. It stays while you play the keys and use what it explains, so you can
// read and listen at once, and goes with ✕, Escape, the same ⓘ again or a press anywhere else.
//
//   explains(button, { title, text, near, sides })
//     button  the ⓘ (its aria-expanded follows)
//     title   the window's title
//     text    a string, or the element that holds the explanation, which stays where it is, out of
//             sight: the window shows a copy that follows it as it changes
//     near    what it explains (the control, the view): the window opens beside it, not over it,
//             and moves with it as the page scrolls
//     sides   where to try, in order: 'above', 'below', 'left', 'right'. Unless given, a control's
//             in a drawer goes beside the drawer, any other's above it. The window also keeps off
//             the keys, and where it fits nowhere takes the roomier of above and below and scrolls

import { unfocus } from './focus.js';

const GAP = 8; // px, from what it explains and from the edges
const LEAST = 130, MOST = 0.6; // with less room than this above and below (px, and of its height) it covers what it explains instead

let pop = null, title, text; // the window, made the first time one opens
let open = null; // { button, near, sides, text, at }: at, where `near` was when the window was placed

function make() {
  const el = (tag, cls) => { const e = document.createElement(tag); e.className = cls; return e; };
  pop = el('div', 'forte-info-pop');
  pop.id = 'forte-info-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-labelledby', 'forte-info-title');
  pop.hidden = true;
  const head = el('div', 'forte-info-head'), close = el('button', 'forte-info-close');
  title = el('b', 'forte-info-title');
  title.id = 'forte-info-title';
  close.type = 'button';
  close.textContent = '✕';
  close.title = 'Close';
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', () => { const b = open?.button, back = pop.contains(document.activeElement); closeInfo(); if (back) { b?.focus({ preventScroll: true }); unfocus(b); } });
  head.append(title, close);
  text = el('div', 'forte-info-text');
  text.setAttribute('aria-live', 'polite'); // read out as it opens: it sits at the end of the page
  pop.append(head, text);
  document.body.append(pop);
}

function fill() {
  const from = open.text;
  if (typeof from === 'string') { text.textContent = from; return; }
  const copy = from.cloneNode(true);
  for (const e of copy.querySelectorAll('[id]')) e.removeAttribute('id');
  text.replaceChildren(...copy.childNodes);
}

function place() {
  const keys = document.querySelector('body > footer'), s = pop.style;
  s.left = s.top = '0px'; s.translate = s.maxHeight = '';
  const n = open.near.getBoundingClientRect();
  const right = innerWidth - GAP, floor = Math.min(innerHeight, keys?.offsetHeight ? keys.getBoundingClientRect().top : innerHeight) - GAP; // (a plugin's views have no keys)
  // what it explains, as much of it as is in sight
  const top = Math.min(Math.max(n.top, 0), floor), bottom = Math.max(Math.min(n.bottom, floor), top);
  const most = Math.max(LEAST, floor - GAP);
  if (pop.offsetHeight > most) s.maxHeight = `${most}px`; // (the style sheet's own is lower on a tall window)
  const w = pop.offsetWidth, h = pop.offsetHeight;
  const room = { above: top - 2 * GAP, below: floor - bottom - GAP, left: n.left - 2 * GAP, right: right - n.right - GAP };
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  let side = open.sides.find((d) => room[d] >= (d === 'above' || d === 'below' ? h : w)), tall = h;
  if (!side) {
    side = room.above > room.below ? 'above' : 'below';
    if (room[side] < Math.max(LEAST, MOST * h)) side = 'over';
    else { tall = room[side]; s.maxHeight = `${tall}px`; }
  }
  // beside it, below the line its ⓘ is on: the next view's title, and its ⓘ, stay in sight
  const line = open.button.getBoundingClientRect().bottom + GAP;
  if ((side === 'left' || side === 'right') && line + tall > floor && floor - line >= MOST * h) { tall = floor - line; s.maxHeight = `${tall}px`; }
  const x = side === 'left' ? n.left - GAP - w : side === 'right' ? n.right + GAP : side === 'over' ? n.right - w - GAP : n.left;
  const y = side === 'above' ? top - GAP - tall : side === 'below' ? bottom + GAP : line;
  s.left = `${clamp(x, GAP, right - w)}px`;
  s.top = `${clamp(y, GAP, Math.max(GAP, floor - tall))}px`;
  open.at = n;
}

// While it is open it goes where what it explains goes, whatever moves that: the page or its panel
// scrolling, a control above it coming or going.
function follow() {
  if (!open) return;
  const n = open.near.getBoundingClientRect(), dx = Math.round(n.left - open.at.left), dy = Math.round(n.top - open.at.top);
  const to = dx || dy ? `${dx}px ${dy}px` : '';
  if (pop.style.translate !== to) pop.style.translate = to;
  requestAnimationFrame(follow);
}

const refresh = new MutationObserver(() => { if (open) { fill(); place(); } });
// its ⓘ scrolled out of sight, or gone with its view, its drawer or Discover: the window goes too
const sight = new IntersectionObserver((seen) => { if (open && seen.some((e) => e.target === open.button) && !seen.at(-1).isIntersecting) closeInfo(); });

export function closeInfo() {
  if (!open) return;
  open.button.setAttribute('aria-expanded', 'false');
  refresh.disconnect(); sight.disconnect();
  open = null;
  pop.hidden = true;
}

const usual = (near) => (near.closest('#forte-midi') ? ['left', 'above', 'below'] : near.closest('.forte-drawer') ? ['right', 'above', 'below'] : ['above', 'below', 'right', 'left']);

export function explains(button, { title: name, text: from, near, sides }) {
  button.setAttribute('aria-controls', 'forte-info-pop');
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => {
    const again = open?.button === button;
    closeInfo();
    if (!again) {
      if (!pop) make();
      open = { button, near, sides: sides ?? usual(near), text: from };
      title.textContent = name;
      fill();
      pop.classList.toggle('long', text.textContent.length > 600);
      pop.hidden = false;
      text.scrollTop = 0;
      place();
      button.setAttribute('aria-expanded', 'true');
      if (typeof from !== 'string') refresh.observe(from, { childList: true, characterData: true, subtree: true });
      sight.observe(button);
      requestAnimationFrame(follow);
    }
    unfocus(button);
  });
}

if (typeof document !== 'undefined') {
  // a press elsewhere closes it, but not one that turns out to scroll (it ends in pointercancel),
  // nor one that began in it
  let began = null;
  const mine = (t) => !!t?.closest && (pop.contains(t) || open.near.contains(t) || !!t.closest('#keyboard'));
  document.addEventListener('pointerdown', (e) => { began = e.target; }, true);
  document.addEventListener('pointerup', (e) => { if (open && !mine(began) && !mine(e.target)) closeInfo(); }, true);
  // (before any other Escape: a drawer the ⓘ is in stays open)
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { closeInfo(); e.stopPropagation(); } }, true);
  addEventListener('resize', () => { if (open) place(); });
}
