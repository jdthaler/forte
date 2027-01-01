// reset.js — what the front page's Reload and reset does (landing.js has its button and dialog):
// the newest release, and every setting this browser keeps back to where a first visit finds it.
//
//   savedPresets(store)            the player's own presets in it, [{ instrument, names }]: a reset
//                                  leaves them unless the player says otherwise, for they can't be had back
//   clearSettings({ presets })     takes every setting off this browser (presets: those presets too)
//   await newest(); loadNewest();  the newest release downloaded, then the page loaded from it
//
// Every key Forte keeps begins forte/ or forte. (test/reset-tests.mjs checks), so what is cleared
// needs no list here.

const OURS = /^forte[/.]/, PRESETS = /^forte\/([^/]+)\/presets\/v\d+$/;
const KEPT = ['forte/offline']; // no setting: it turns the offline copy on where the site is built (shared/boot.js)

const keysOf = (store) => Array.from({ length: store.length }, (_, i) => store.key(i));

export function savedPresets(store) {
  const all = [];
  for (const k of keysOf(store)) {
    const instrument = k.match(PRESETS)?.[1];
    if (!instrument) continue;
    let list = [];
    try { list = JSON.parse(store.getItem(k)); } catch { /* corrupt */ }
    const names = (Array.isArray(list) ? list : []).map((pr) => pr?.name).filter((n) => typeof n === 'string');
    if (names.length) all.push({ instrument, names });
  }
  return all;
}

export function clearSettings({ presets = false, stores = [localStorage, sessionStorage] } = {}) {
  for (const store of stores) for (const k of keysOf(store)) {
    if (OURS.test(k) && !KEPT.includes(k) && (presets || !PRESETS.test(k))) store.removeItem(k);
  }
}

// Forte pages open in other tabs still hold their settings, and would keep them again at the next
// change: this has each reload (shared/boot.js).
export function resetOthers() { localStorage.setItem('forte/reset', String(Date.now())); localStorage.removeItem('forte/reset'); }

// The newest release, downloaded; it throws when the site can't be reached or a file doesn't come.
// Where the service worker keeps a copy of the site, that is its next release (shared/boot.js).
// Elsewhere (a private window, localhost) the browser may still hold old files of its own: each is
// fetched past it.
export async function newest() {
  const copy = window.forteRelease?.get();
  if (copy) return copy;
  const root = new URL('../', import.meta.url), sw = await fetch(new URL('sw.js', root), { cache: 'reload' });
  if (!sw.ok) throw new Error(`sw.js: HTTP ${sw.status}`);
  const listed = siteFiles(await sw.text()).map((f) => new URL(f, root).href);
  const loaded = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(root.href));
  const todo = [...new Set([...loaded, ...listed])];
  await Promise.all(Array.from({ length: 6 }, async () => { // (as a browser does from one host)
    for (let u; (u = todo.shift());) { // (what this page loaded may be gone from the newest release)
      const r = await fetch(u, { cache: 'reload' });
      if (!r.ok && listed.includes(u)) throw new Error(`${u}: HTTP ${r.status}`);
      await r.arrayBuffer();
    }
  }));
}
export function loadNewest() { if (window.forteRelease) window.forteRelease.load(); else location.reload(); }

// The files sw.js lists, as the pages ask for them (ribbon/, not ribbon/index.html)
export const siteFiles = (sw) => [...sw.matchAll(/^ {2}("(?:[^"\\]|\\.)+"): '[0-9a-f]+',$/gm)].map((m) => JSON.parse(m[1]).replace(/(^|\/)index\.html$/, '$1'));
