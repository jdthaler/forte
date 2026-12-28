// landing.js — the front page: tabs for the kinds of instrument (from the registry's
// SECTIONS; the URL's #hash remembers the choice), a search box (shared/search.js;
// the URL's ?q=… remembers it), a Start here row with what is new, instrument cards with demo playback, and three overlays (About,
// Credits, and Reload and reset, also at #about, #credits and #reset).

import { INSTRUMENTS, SECTIONS, START, isNew, FORTE_VERSION } from './shared/registry.js';
import { renderMarkdown } from './shared/markdown.js';
import { FIELDS, words, hits, matches, correct } from './shared/search.js';
import { savedPresets, clearSettings, resetOthers, newest, loadNewest } from './shared/reset.js';

const $ = (s) => document.querySelector(s);
const attr = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const main = $('#instruments'), cats = $('#cats'), bar = $('#bar'), player = $('#player');
const box = $('#q'), found = $('#found');
let examples = {};
let playing = null;

const ALL = 'all';
const SHEETS = ['about', 'credits', 'reset']; // the overlays, by id and hash
let shown = ALL; // the tab, kept while the hash names an overlay
const current = () => {
  const h = location.hash.slice(1);
  if (SHEETS.includes(h)) return shown;
  return (shown = SECTIONS.some((s) => s.id === h) ? h : ALL);
};
const ready = INSTRUMENTS.filter((i) => i.ready);
const sectionOf = (id) => SECTIONS.find((s) => s.id === id);

// The search, kept in the URL's query (?q=…)
function readQuery() { box.value = new URLSearchParams(location.search).get('q') ?? ''; }
function writeQuery() {
  const q = box.value.trim();
  const url = `${location.pathname}${q ? `?${new URLSearchParams({ q })}` : ''}${location.hash}`;
  if (url !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', url);
}
const searching = () => words(box.value).length > 0;

// The text of a card's field, with what the search matched marked
function marked(s, ws) {
  let out = '', k = 0;
  for (const [a, b] of hits(s, ws)) { out += attr(s.slice(k, a)) + `<mark>${attr(s.slice(a, b))}</mark>`; k = b; }
  return out + attr(s.slice(k));
}

// a card's button that plays the instrument's first demo
function listenButton(inst) {
  const demo = (examples[inst.id] || [])[0];
  return demo ? `<button type="button" data-src="examples/${inst.id}/${demo.file}" data-name="${attr(inst.name)}" title="${attr(demo.title)}" aria-label="Listen to ${attr(inst.name)}">▶ Listen</button>` : '';
}
const NEW = '<span class="new">New</span>';
// A card opens its instrument wherever it is pressed but on Listen. Its longer tagline, what it is after
// and its physics show only where the search found something in them.
function card(inst) {
  return `
    <article class="card ready" style="--c: ${inst.accent}" data-id="${inst.id}">
      <h3><a class="card-link" href="${inst.id}/" data-f="name">${attr(inst.name)}</a>${isNew(inst) ? ` ${NEW}` : ''}</h3>
      <p data-f="line">${attr(inst.line)}</p>
      <div class="also" data-f="tagline">${attr(inst.tagline)}</div>
      ${inst.after ? `<div class="also">after <span data-f="after">${attr(inst.after)}</span></div>` : ''}
      <div class="also" data-f="physics">${attr(inst.physics)}</div>
      <div class="actions">${listenButton(inst)}</div>
    </article>`;
}

// Above the sections on a plain visit (the All tab, nothing searched for): a few to
// begin with (the registry's START), and what is new, the newest first
function startHere() {
  const news = ready.filter((i) => isNew(i)).sort((a, b) => b.added.localeCompare(a.added));
  return `
    <section class="section start" id="start-here" aria-labelledby="h-start">
      <div class="section-head"><h2 id="h-start">Start here</h2></div>
      <div class="start-row">${START.map(({ id, why }) => {
    const inst = ready.find((i) => i.id === id);
    return `<article class="card" style="--c: ${inst.accent}"><h3><a class="card-link" href="${id}/">${attr(inst.name)}</a></h3><p>${attr(why)}</p><div class="actions">${listenButton(inst)}</div></article>`;
  }).join('')}</div>
      ${news.length ? `<p class="news">${NEW} ${news.map((i) => `<a href="${i.id}/" style="--c: ${i.accent}" title="${attr(i.line)}">${attr(i.name)}</a>`).join(' ')}</p>` : ''}
    </section>`;
}

// Every section's cards, built once (and again when the demos arrive); the tabs and the
// search then only hide what they leave out (apply).
function render() {
  if (playing) player.pause();
  main.innerHTML = startHere() + SECTIONS.map((sec) => {
    const list = INSTRUMENTS.filter((i) => i.section === sec.id);
    const soon = list.filter((i) => !i.ready);
    return `
      <section class="section" id="sec-${sec.id}" data-sec="${sec.id}" aria-labelledby="h-${sec.id}">
        <div class="section-head"><h2 id="h-${sec.id}">${sec.title}</h2><p>${sec.blurb.replace('prior art and credits', '<a href="credits/" data-sheet="credits">prior art and credits</a>')}</p></div>
        <div class="grid">${list.filter((i) => i.ready).map(card).join('')}</div>
        ${soon.length ? `<p class="workshop"><span class="muted">In the workshop:</span> ${soon.map((i) => `<span class="soon" style="--c: ${i.accent}" title="${attr(i.tagline)}">${i.name}</span>`).join(' ')}</p>` : ''}
      </section>`;
  }).join('') + '<p class="none" id="none" hidden></p>';
  for (const b of main.querySelectorAll('button[data-src]')) {
    b.addEventListener('click', () => {
      if (playing === b) { player.pause(); return; }
      if (playing) listening(playing, false);
      player.src = b.dataset.src;
      player.play().catch(() => {});
      playing = b;
      listening(b, true);
    });
  }
  apply();
}
// a Listen button says what it plays, and what it stops, to a screen reader too
function listening(b, on) {
  b.classList.toggle('on', on);
  b.textContent = on ? '■ Stop' : '▶ Listen';
  b.setAttribute('aria-label', `${on ? 'Stop' : 'Listen to'} ${b.dataset.name}`);
}
player.addEventListener('pause', () => { if (playing) { listening(playing, false); playing = null; } });
player.addEventListener('ended', () => player.dispatchEvent(new Event('pause')));
// a demo that can't be had (offline: the demos aren't kept, sw.js) lets its button go back
player.addEventListener('error', () => player.dispatchEvent(new Event('pause')));

function renderTabs(counts, cur) {
  const on = searching();
  const tab = (id, label, n, title) => `<a href="#${id}" data-cat="${id}" title="${attr(title)}"${id === cur ? ' aria-current="true"' : ''}${on && !n ? ' class="empty"' : ''}>${label}<span class="n">${n}</span></a>`;
  cats.innerHTML = [
    tab(ALL, 'All', counts.all, on ? 'Every instrument that matches' : 'Every instrument'),
    ...SECTIONS.map((s) => tab(s.id, s.short, counts[s.id], s.title)),
  ].join('');
}

// Show what the tab and the search leave in, with the search's words marked
function apply() {
  const cur = current(), ws = correct(words(box.value), ready), on = searching(); // a slip stands for the words it could mean
  const hit = new Set(ready.filter((i) => matches(i, ws)).map((i) => i.id));
  const counts = { all: hit.size };
  for (const s of SECTIONS) counts[s.id] = ready.filter((i) => i.section === s.id && hit.has(i.id)).length;
  renderTabs(counts, cur);
  let shownCards = 0;
  const start = $('#start-here');
  start.hidden = cur !== ALL || on;
  if (start.hidden && playing && start.contains(playing)) player.pause();
  for (const sec of main.querySelectorAll('section[data-sec]')) {
    const inTab = cur === ALL || sec.dataset.sec === cur;
    let n = 0;
    for (const c of sec.querySelectorAll('.card[data-id]')) {
      const show = inTab && hit.has(c.dataset.id);
      c.hidden = !show;
      if (show) {
        n++;
        const inst = INSTRUMENTS.find((i) => i.id === c.dataset.id);
        for (const el of c.querySelectorAll('[data-f]')) {
          const html = marked(inst[el.dataset.f], ws);
          if (el.innerHTML !== html) el.innerHTML = html;
        }
      } else if (playing && c.contains(playing)) player.pause();
    }
    sec.hidden = !inTab || (on && !n);
    sec.querySelector('.workshop')?.toggleAttribute('hidden', on);
    shownCards += n;
  }
  // what was found, and a way back
  const none = $('#none');
  if (none) {
    none.hidden = !(on && !shownCards);
    if (!none.hidden) {
      const elsewhere = cur !== ALL && counts.all;
      none.innerHTML = elsewhere
        ? `Nothing in ${attr(sectionOf(cur).short)} matches, but ${counts.all} instrument${counts.all > 1 ? 's' : ''} in other sections ${counts.all > 1 ? 'do' : 'does'}. <button type="button" data-go="all">Show ${counts.all > 1 ? 'them' : 'it'}</button>`
        : `No instrument matches${ws.length ? ` “${attr(box.value.trim())}”` : ''}. <button type="button" data-go="clear">Clear the search</button>`;
    }
  }
  found.hidden = !on || !shownCards; // (with nothing to show, #none says so)
  if (!found.hidden) found.innerHTML = `${shownCards} of ${cur === ALL ? ready.length : ready.filter((i) => i.section === cur).length} instruments <button type="button" data-go="clear">Clear</button>`;
}

// Show every tab, or clear the search
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-go]');
  if (!b) return;
  if (b.dataset.go === 'all') { history.pushState(null, '', location.pathname + location.search); apply(); return; }
  box.value = '';
  writeQuery();
  apply();
  box.focus({ preventScroll: true });
});

// When the search changes with the bar stuck to the top of the window, the list
// starts again just under it.
// (measured from what is under the bar: a stuck bar's own offsetTop is where it is stuck)
const toTop = () => { const top = $('.found-wrap').offsetTop - bar.offsetHeight; if (window.scrollY > top) window.scrollTo({ top }); };
box.addEventListener('input', () => { writeQuery(); apply(); toTop(); });
box.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (box.value) { box.value = ''; writeQuery(); apply(); } else box.blur(); e.preventDefault(); }
  if (e.key === 'Enter') {
    e.preventDefault();
    const shownNow = [...main.querySelectorAll('.card[data-id]')].filter((c) => !c.hidden && !c.closest('section').hidden);
    if (shownNow.length === 1) shownNow[0].querySelector('.card-link').click(); // the only one: open it
    else box.blur(); // (puts a phone's keyboard away, to see the list)
  }
});
// "/" goes to the search, as on many sites
document.addEventListener('keydown', (e) => {
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  e.preventDefault();
  box.focus();
  box.select();
});

// The tabs change the hash without jumping: if the bar is stuck to the top of the window, the
// new list starts just under it.
cats.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-cat]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const id = a.dataset.cat;
  if (id === current()) return;
  history.pushState(null, '', `${location.pathname}${location.search}${id === ALL ? '' : `#${id}`}`);
  apply();
  toTop();
  cats.querySelector(`[data-cat="${id}"]`)?.focus({ preventScroll: true });
});
// Back and Forward: the overlay the address names is open, and only that one (Back closes one)
function syncSheets() {
  const h = location.hash.slice(1);
  for (const o of SHEETS) if (o !== h) $(`#${o}`).close();
  if (SHEETS.includes(h)) openSheet(h);
}
window.addEventListener('popstate', () => { syncSheets(); readQuery(); apply(); });
window.addEventListener('hashchange', () => {
  const h = location.hash.slice(1);
  if (SHEETS.includes(h)) openSheet(h); else { syncSheets(); apply(); }
});

// The overlays: dialogs over the page, each with its hash while it is open. Opened from the page,
// one gets a history entry of its own ({ sheet } in its state), so Back closes it, as a phone's
// Back is expected to; opened from another, it takes that one's entry. A link straight to one
// (#about) opens it in the entry it came with.
function openSheet(id) {
  const d = $(`#${id}`);
  if (id === 'credits') loadCredits();
  if (id === 'reset') offerReset();
  for (const o of SHEETS) if (o !== id) $(`#${o}`).close();
  if (!d.open) {
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    d.querySelector('.forte-notes-body').focus({ preventScroll: true });
  }
  if (location.hash === `#${id}`) return;
  if (SHEETS.includes(location.hash.slice(1))) history.replaceState(history.state?.sheet ? { sheet: id } : null, '', `#${id}`);
  else history.pushState({ sheet: id }, '', `#${id}`);
}
for (const id of SHEETS) {
  const d = $(`#${id}`);
  d.querySelector('.forte-notes-close').addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // the backdrop
  // Closed by its button, its backdrop or Escape (not by Back, which has left its hash already):
  // step back over its own entry, so the history keeps no dead one; or, in the entry it came with,
  // put the tab's hash back (else the next search would show every tab, and so would a reload).
  d.addEventListener('close', () => {
    if (location.hash !== `#${id}`) return;
    if (history.state?.sheet) history.back();
    else history.replaceState(null, '', location.pathname + location.search + (shown === ALL ? '' : `#${shown}`));
  });
}
// anything marked data-sheet opens its overlay (a link still works in a new tab)
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-sheet]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  openSheet(a.dataset.sheet);
});

// Credits: docs/PRIOR_ART.md, rendered as on credits/ (credits/credits.js), on first opening
const REPO = 'https://github.com/jdthaler/forte/blob/live/';
const credits = $('#credits'), cbody = credits.querySelector('.forte-notes-body');
let creditsLoaded = null;
function loadCredits() {
  creditsLoaded ??= fetch('docs/PRIOR_ART.md')
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((md) => {
      const { html, sections } = renderMarkdown(md, { base: `${REPO}docs/`, idPrefix: 'c-', skip: ['Contents'] });
      cbody.querySelector('.forte-notes-text').innerHTML = html;
      cbody.querySelector('.forte-notes-toc').innerHTML = sections.map((s) => `<a href="#${s.id}">${attr(s.text)}</a>`).join('');
    })
    .catch(() => {
      creditsLoaded = null; // try again next time
      cbody.querySelector('.forte-notes-text').innerHTML = `<p class="forte-notes-status">The credits didn’t load. Read them on <a href="${REPO}docs/PRIOR_ART.md">GitHub</a>.</p>`;
    });
}
// the contents' own links (#c-…) scroll within the credits
cbody.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#c-"]');
  if (!a) return;
  e.preventDefault();
  cbody.querySelector(a.getAttribute('href'))?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});

// Reload and reset (shared/reset.js): the newest release first, and only once it is here are the
// settings cleared, so a press without a network changes nothing. The player's own presets stay
// unless their box is ticked: nothing brings them back.
const reset = $('#reset'), RESET = 'forte/was-reset';
let asked = 0; // which press this is: closing the window calls it off
const resetSays = (text, busy = false) => { $('#reset-msg').textContent = text; reset.querySelector('.reset-go').disabled = busy; };
function offerReset() {
  let mine = [];
  try { mine = savedPresets(localStorage); } catch { /* storage unavailable */ }
  const names = mine.flatMap((m) => m.names.map((n) => `${n} (${INSTRUMENTS.find((i) => i.id === m.instrument)?.name ?? m.instrument})`));
  const n = names.length, more = n - 6;
  $('#reset-presets').hidden = !n;
  $('#reset-mine').textContent = `Your ${n > 1 ? `${n} saved presets stay` : 'saved preset stays'}: ${names.slice(0, more > 1 ? 6 : n).join(', ')}${more > 1 ? ` and ${more} more` : ''}.`;
  $('#reset-too').checked = false;
  $('#reset-too-label').textContent = `Delete ${n > 1 ? 'them' : 'it'} too, for good`;
  resetSays('');
}
reset.querySelector('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const press = ++asked, presets = $('#reset-too').checked;
  resetSays('Getting the latest version…', true);
  try { await newest(); } catch {
    if (press === asked) resetSays('The latest version couldn’t be loaded, so nothing has changed. Try again when you are online.');
    return;
  }
  if (press !== asked) return;
  try { clearSettings({ presets }); sessionStorage.setItem(RESET, '1'); } catch { /* storage unavailable: nothing is kept */ }
  history.replaceState(null, '', location.pathname);
  loadNewest();
  setTimeout(() => location.reload(), 5000); // (should the new release not answer)
});
reset.addEventListener('close', () => { asked++; });
$('#reset-cancel').addEventListener('click', () => reset.close());
// and once the page is back, what happened, for a few seconds
function saysReset() {
  try { if (!sessionStorage.getItem(RESET)) return; sessionStorage.removeItem(RESET); resetOthers(); } catch { return; }
  const note = document.createElement('div');
  note.className = 'forte-update';
  note.setAttribute('role', 'status');
  note.textContent = `Forte ${FORTE_VERSION}, with every setting back at its start.`;
  document.body.append(note);
  setTimeout(() => note.remove(), 6000);
}

$('#forte-version').textContent = FORTE_VERSION;
$('#top-version').textContent = `v${FORTE_VERSION}`;
$('#top-version').title = `Forte ${FORTE_VERSION}: what has changed`;
$('#about-version').textContent = FORTE_VERSION;
readQuery();
render();
saysReset();
if (SHEETS.includes(location.hash.slice(1))) openSheet(location.hash.slice(1));
fetch('examples/index.json').then((r) => (r.ok ? r.json() : {})).then((j) => { examples = j; render(); }).catch(() => {});
