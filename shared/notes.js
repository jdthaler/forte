// notes.js — "How it works" on every instrument page: the instrument's README,
// rendered in a dialog, so the physics is one tap from the keys, with the
// instrument's version and, under its name, what it is in a line (the page's .sub). The button sits next to the page title; a link to
// …/#about opens the notes straight away.
// The README's "Files" section (for developers) is left out; its links point
// at the repository. They open on "Where to start", the eight presets to try first and what to hear in
// each, with what comes after it folded under its headings.
// Imported by shared/nav.js.

import { renderMarkdown } from './markdown.js';
import { byId, FORTE_VERSION } from './registry.js';

const REPO = 'https://github.com/jdthaler/forte/blob/live/';
const HASH = '#about';
const GUIDE = 'Where to start'; // the README's section the notes open at, the rest folded after it
const root = new URL(document.body.dataset.root ?? '../', location.href);
const here = new URL('.', location.href);
const dir = here.pathname.startsWith(root.pathname) ? here.pathname.slice(root.pathname.length) : ''; // e.g. 'gongs/'
const title = document.querySelector('body > header h1');
const line = document.querySelector('body > header .brand .sub')?.textContent.trim() ?? ''; // what the instrument is
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let dialog = null, body = null, loaded = null;
const inst = byId(document.body.dataset.instrument || '');
const name = () => title?.textContent.trim() || 'Notes';

// A dialog with the notes' look: a bar (kicker, title, Close) over a scrolling body. Keys
// pressed in it scroll it instead of playing the instrument; keys already held when it opened
// still let go normally. Closing it takes its hash (if it has one) off the URL. Your presets
// (shared/user-presets.js) use it too.
export function sheet(kicker, id, hash, extra = '') {
  const d = document.createElement('dialog');
  d.className = `forte-notes ${extra}`;
  d.setAttribute('aria-labelledby', id);
  d.innerHTML = `
    <div class="forte-notes-bar">
      <div><span class="forte-notes-kicker">${kicker}</span><span class="forte-notes-ver"></span><h2 id="${id}"></h2></div>
      <button type="button" class="forte-notes-close">Close ✕</button>
    </div>
    <div class="forte-notes-body" tabindex="-1"></div>`;
  d.querySelector(`#${id}`).textContent = name();
  d.querySelector('.forte-notes-close').addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // the backdrop
  const pressed = new Set();
  d.addEventListener('keydown', (e) => { pressed.add(e.code); e.stopPropagation(); });
  d.addEventListener('keyup', (e) => { if (pressed.delete(e.code)) e.stopPropagation(); });
  d.addEventListener('close', () => {
    pressed.clear();
    if (hash && location.hash === hash) history.replaceState(null, '', location.pathname + location.search);
  });
  document.body.appendChild(d);
  return d;
}
export function show(d, hash) {
  if (!d.open) {
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    d.querySelector('.forte-notes-body').focus({ preventScroll: true });
  }
  if (hash && location.hash !== hash) history.replaceState(null, '', hash);
}

function build() {
  dialog = sheet('How it works', 'forte-notes-title', HASH);
  if (inst?.version) {
    const v = document.createElement('a');
    v.className = 'forte-version';
    v.href = `${REPO}CHANGELOG.md`;
    v.target = '_blank'; v.rel = 'noopener';
    v.textContent = `v${inst.version}`;
    v.title = `${inst.name} ${inst.version} · Forte ${FORTE_VERSION} — changelog`;
    dialog.querySelector('.forte-notes-ver').append(v);
  }
  if (line) {
    const p = document.createElement('p');
    p.className = 'forte-notes-line';
    p.textContent = line[0].toUpperCase() + line.slice(1);
    dialog.querySelector('#forte-notes-title').after(p);
  }
  body = dialog.querySelector('.forte-notes-body');
  body.innerHTML = '<p class="forte-notes-status">Loading…</p>';
  // the contents' own links (#about-…) scroll within the notes
  body.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    const to = body.querySelector(a.getAttribute('href'));
    for (let d = to?.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    to?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
}

// Folded notes (markdown.js) get a button that opens every section, to read through or to search
function folds(text) {
  const all = [...text.querySelectorAll('details')];
  if (!all.length) return;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'forte-notes-all';
  const open = () => all.every((d) => d.open);
  const say = () => { toggle.textContent = open() ? 'Fold every section' : 'Open every section'; };
  toggle.addEventListener('click', () => { const to = !open(); for (const d of all) d.open = to; say(); });
  for (const d of all) d.addEventListener('toggle', say);
  say();
  all[0].before(toggle);
}

function load() {
  loaded ??= fetch(new URL('README.md', here))
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
    .then((md) => {
      // the README's line for GitHub readers ("Part of Forte. Play it at …") says nothing on the page itself
      md = md.replace(/^Part of \[Forte\]\(\.\.\/README\.md\)[^]*?(?:\n[ \t]*\n|(?![^]))/m, '');
      const { html, sections } = renderMarkdown(md, { base: REPO + dir, skip: ['Files'], idPrefix: 'about-', fold: GUIDE });
      const toc = sections.length > 2
        ? `<nav class="forte-notes-toc" aria-label="Contents">${sections.map((s) => `<a href="#${s.id}">${esc(s.text)}</a>`).join('')}</nav>`
        : '';
      body.innerHTML = `${toc}<article class="forte-notes-text">${html}</article>
        <p class="forte-notes-src">These notes are this instrument’s <a href="${REPO}${dir}README.md" target="_blank" rel="noopener">README</a>, with its source code.</p>`;
      folds(body.querySelector('.forte-notes-text'));
    })
    .catch(() => {
      loaded = null; // try again next time
      body.innerHTML = `<p class="forte-notes-status">The notes didn’t load. Read them on <a href="${REPO}${dir}README.md" target="_blank" rel="noopener">GitHub</a>.</p>`;
    });
  return loaded;
}

export function openNotes() {
  if (!dialog) build();
  show(dialog, HASH);
  return load();
}

if (title) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'forte-about';
  btn.title = 'The physics of this instrument';
  btn.setAttribute('aria-label', 'How it works');
  btn.innerHTML = '<span class="forte-about-i" aria-hidden="true">i</span><span class="forte-about-label">How it works</span>';
  btn.addEventListener('click', openNotes);
  title.after(btn);
  const fromHash = () => { if (location.hash === HASH) openNotes(); };
  fromHash();
  window.addEventListener('hashchange', fromHash);
}
