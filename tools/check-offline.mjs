// check-offline.mjs — the site works offline (sw.js, tools/offline.mjs), in headless Chromium.
//
// Serves the checkout on localhost with a service-worker list made from it (the committed one is
// the last release's), turns the service worker on there (localStorage 'forte/offline'), opens the
// front page and waits for the copy, then takes the server off the network and opens every page:
// each must load from the copy without an error, and its audio start (the worklet and the
// WebAssembly). Then releases: the server comes back with a changed file, the pages find the new
// sw.js and download that file alone, and the release reaches them as shared/boot.js says: pages
// in use hold it back and show a note with Reload, which takes it at once; a page still in use
// then says so and reloads once hidden; a fresh page reloads into it by itself, and says so; and
// it takes over on the way to the next page when the other page open is fresh. Then the front page's
// Reload and reset (shared/reset.js): it brings a release at once and clears the settings, but the
// player's own presets only when told to, and changes nothing without a network. An address the site
// doesn't have shows the 404 page offline. Before all that, a visit that goes wrong with no copy yet:
// when a file doesn't come, the page says so and its Reload brings it whole (shared/boot.js); and
// whatever its stored settings hold, it opens.
//
// Usage: node tools/check-offline.mjs [filter]    filter: only the instrument pages whose id has it
// Needs Playwright, as tools/check-pages.mjs does. Exits 1 when a check fails.

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { INSTRUMENTS, paramsStore } from '../shared/registry.js';
import { offlineFiles, withFiles, hashOf } from './offline.mjs';

const filter = process.argv[2] || '';
const ROOT = resolve(new URL('..', import.meta.url).pathname);
const TO = `${INSTRUMENTS.find((i) => i.ready).id}/`; // the page the release test moves to
const PAGES = ['', 'credits/', ...INSTRUMENTS.filter((i) => i.ready && i.id.includes(filter)).map((i) => `${i.id}/`)];

async function playwright() {
  try { return await import('playwright'); } catch { /* not local: try the global install */ }
  const g = execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim();
  return import(join(g, 'playwright', 'index.mjs'));
}
const { chromium } = await playwright();

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.md': 'text/markdown',
  '.m4a': 'audio/mp4', '.webmanifest': 'application/manifest+json' };

// The checkout, with what `over` says in place of its files; `down` takes it off the network
// (every connection dropped), and `lost` one file: { file, how }, a status or 'dropped'; `asked`
// counts what reached it.
const site = { over: {}, down: false, asked: [], lost: null };
let files = offlineFiles();
site.over['sw.js'] = withFiles(readFileSync(join(ROOT, 'sw.js'), 'utf8'), files);
const server = createServer(async (req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1);
  site.asked.push(rel);
  if (site.down || (site.lost?.file === rel && site.lost.how === 'dropped')) { req.socket.destroy(); return; }
  if (site.lost?.file === rel) { res.writeHead(site.lost.how).end('no'); return; }
  if (rel in site.over) { res.writeHead(200, { 'content-type': MIME[extname(rel)] }).end(site.over[rel]); return; }
  let path = normalize(join(ROOT, rel));
  if (!path.startsWith(ROOT + sep) && path !== ROOT) { res.writeHead(403).end(); return; }
  try {
    if ((await stat(path)).isDirectory()) path = join(path, 'index.html');
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' }).end(await readFile(path));
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => { try { localStorage.setItem('forte/offline', 'on'); } catch { /* none */ } });
await ctx.route((u) => !u.href.startsWith(url), (route) => route.abort()); // GitHub's API, fonts: no network
const fails = [];
const fail = (s) => { fails.push(s); console.log(`FAIL  ${s}`); };
const watch = (tab, errors) => {
  tab.on('pageerror', (e) => errors.push(e.message));
  tab.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errors.push(m.text()); });
};
const t0 = performance.now();
// Nothing here waits for ever: an answer a page never gets is a failure, and so is a run that stops.
let step = 'the first visit';
const soon = (p, ms = 15000) => Promise.race([p, new Promise((_, no) => { setTimeout(() => no(new Error('no answer')), ms).unref(); })]);
setTimeout(() => { fail(`stopped for good at: ${step}`); process.exit(1); }, 15 * 60e3).unref();

// A visit with no copy to fall back on, and a file that doesn't come: the page would stay empty, so it
// says why, and Reload brings it whole. One ordinary instrument's page stands for them all.
{
  const PAGE = 'kalimba', bare = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  await bare.route((u) => !u.href.startsWith(url), (route) => route.abort());
  const keys = (tab) => tab.waitForFunction(() => document.querySelector('#keyboard .wk'), null, { timeout: 10000 }).then(() => true, () => false);
  for (const [file, how] of [[`${PAGE}/wasm/${PAGE}.wasm`, 503], [`${PAGE}/wasm/${PAGE}.wasm`, 'dropped'], ['shared/tuning.js', 503], [`${PAGE}/src/${PAGE}-main.js`, 'dropped'], ['shared/layout.css', 503]]) {
    step = `${file} lost (${how})`;
    const tab = await bare.newPage();
    site.lost = { file, how };
    await tab.goto(`${url}${PAGE}/`, { waitUntil: 'load' });
    const said = await tab.waitForFunction(() => document.querySelector('.forte-warning')?.textContent, null, { timeout: 8000 }).then((h) => h.jsonValue(), () => '');
    if (!/didn’t load/.test(said)) fail(`${file} lost (${how}): the page says "${said}", not that part of it didn't load`);
    site.lost = null;
    if (said) await Promise.all([tab.waitForEvent('load', { timeout: 20000 }), tab.click('.forte-warning button')]).catch((e) => fail(`${step}: Reload: ${e.message.split('\n')[0]}`));
    if (!(await keys(tab)) || await tab.$('.forte-warning')) fail(`${step}: Reload doesn't bring the page whole`);
    await tab.close();
  }
  // stored settings that are JSON but no settings (a page stopped at them once, at every load)
  for (const stored of ['5', 'true', '"x"', 'null', '[]', '{"volume":"x"}', '{"a":']) {
    step = `settings stored as ${stored}`;
    const tab = await bare.newPage(), errors = [];
    watch(tab, errors);
    await tab.addInitScript(([k, v]) => localStorage.setItem(k, v), [paramsStore(PAGE), stored]);
    await tab.goto(`${url}${PAGE}/`, { waitUntil: 'load' });
    if (!(await keys(tab)) || errors.length) fail(`with its ${step}, the page doesn't open: ${errors[0] ?? 'no keys'}`);
    await tab.close();
  }
  await bare.close();
  console.log(`lost files and bad settings in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}

// The first visit: the copy is made, and the page is under the service worker without a reload.
const front = await ctx.newPage();
await front.goto(url, { waitUntil: 'load' });
const made = await front.evaluate(async () => {
  await navigator.serviceWorker.ready;
  for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100));
  const cache = await caches.open('forte-offline');
  return { controlled: !!navigator.serviceWorker.controller, kept: (await cache.keys()).length };
});
if (!made.controlled) fail('the first visit\'s page is not under the service worker');
if (made.kept !== Object.keys(files).length) fail(`the copy has ${made.kept} files, not the list's ${Object.keys(files).length}`);
console.log(`copy made: ${made.kept} files in ${((performance.now() - t0) / 1000).toFixed(1)} s`);

// Offline: every page loads from the copy, and its audio starts.
site.down = true; site.asked = [];
for (const page of PAGES) {
  step = `${page || 'index'} offline`;
  const tab = await ctx.newPage(), errors = [];
  watch(tab, errors);
  try {
    const res = await tab.goto(url + page, { waitUntil: 'load', timeout: 20000 });
    if (!res?.ok()) errors.push(`HTTP ${res?.status()}`);
    await tab.waitForTimeout(300);
    if (page && await tab.evaluate(() => { const b = document.querySelector('#start'); b?.click(); return !!b; })) {
      const ran = await tab.waitForFunction(() => { const c = document.querySelector('#cpu'); return !c || /\d/.test(c.querySelector('.forte-num')?.textContent); }, null, { timeout: 8000 }).then(() => true, () => false);
      if (!ran) errors.push('audio does not start offline');
      const state = await tab.evaluate(() => document.querySelector('#cpu')?.textContent.trim());
      if (/error|fail/i.test(state ?? '')) errors.push(`#cpu says "${state}"`);
    }
  } catch (e) { errors.push(e.message.split('\n')[0]); }
  if (errors.length) fail(`${page || 'index'} offline: ${errors.slice(0, 4).join('; ')}`);
  await tab.close();
}
site.asked = site.asked.filter((f) => f !== 'sw.js'); // the browser asking for a new release, as it should
if (site.asked.length) fail(`offline, the pages still asked the server for ${site.asked.length} files (${[...new Set(site.asked)].slice(0, 6).join(", ")})`);
console.log(`${PAGES.length} pages offline in ${((performance.now() - t0) / 1000).toFixed(1)} s`);

// An address the site doesn't have: the 404 page, offline too.
{
  step = 'a missing page';
  const tab = await ctx.newPage();
  const res = await tab.goto(`${url}no-such-page/`).catch(() => null);
  const text = await tab.textContent('h1').catch(() => '');
  if (res?.status() !== 404 || !/Not here/.test(text)) fail(`offline, a missing page shows HTTP ${res?.status()} "${text}", not the 404 page`);
  await tab.close();
}

// Releases: landing.js changes, and each downloads in the background, that file only. Pages in use
// hold one back and say it is ready; Reload takes it at once, and a page still in use then says so
// and reloads once it is hidden and quiet; a fresh page reloads into it by itself, and says so; and
// on the way to the next page it takes over when every other page open can reload too.
site.down = false;
let mark = '';
const release = (n) => {
  step = `release ${n}`;
  mark = `\n// release ${n} ${Date.now()}\n`;
  site.over['landing.js'] = readFileSync(join(ROOT, 'landing.js'), 'utf8') + mark;
  files = { ...files, 'landing.js': hashOf(Buffer.from(site.over['landing.js'])) };
  site.over['sw.js'] = withFiles(readFileSync(join(ROOT, 'sw.js'), 'utf8'), files);
  site.asked = [];
};
const errors = [];
const open = async (path, inUse) => {
  const tab = await ctx.newPage();
  watch(tab, errors);
  // a page in use: a key pressed on it as it loads (shared/boot.js)
  if (inUse) await tab.addInitScript(() => addEventListener('DOMContentLoaded', () => dispatchEvent(new KeyboardEvent('keydown'))));
  await tab.goto(url + path, { waitUntil: 'load' });
  return tab;
};
const landing = (tab) => soon(tab.evaluate(() => fetch('/landing.js').then((r) => r.text())));
const isNew = async (tab) => (await landing(tab).catch(() => '')).includes(mark);
const update = (tab) => tab.evaluate(async () => {
  const reg = await navigator.serviceWorker.ready;
  await reg.update().catch(() => {});
  for (let i = 0; i < 100 && !reg.waiting; i++) await new Promise((r) => setTimeout(r, 100));
  return !!reg.waiting;
});
// the note's text (shared/boot.js), once it says what `re` does, or '' after `ms`; through reloads
const noted = async (tab, re, ms = 6000) => {
  let text = '';
  for (const t = Date.now(); Date.now() - t < ms; await new Promise((r) => setTimeout(r, 150))) {
    text = await tab.evaluate(() => document.querySelector('.forte-update')?.textContent ?? '').catch(() => '');
    if (re.test(text)) return text;
  }
  return '';
};
const go = async (tab) => {
  const card = tab.locator(`a[href="${TO}"]`).first();
  await card.scrollIntoViewIfNeeded();
  await Promise.all([tab.waitForURL(`**/${TO}`, { timeout: 10000 }), card.click()]);
  await tab.waitForLoadState('load');
};
const hide = (tab) => tab.evaluate(() => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
  document.dispatchEvent(new Event('visibilitychange'));
});
await front.close();

// 1. Two pages in use: the release waits, and each says it is ready.
release(1);
const a = await open('', true), b = await open(TO, true);
const touchedB = Date.now();
if (!(await update(a))) fail('the new release does not download');
const fetched = site.asked.filter((f) => f !== 'sw.js' && !/\.(m4a|jpg)$/.test(f) && !PAGES.includes(f) && !f.startsWith('landing.js?'));
if (!site.asked.includes('landing.js')) fail('the new release does not fetch the changed file');
if (fetched.filter((f) => f !== 'landing.js').length > 2) fail(`the new release fetches ${fetched.length} files, not only the changed one (${fetched.slice(0, 5).join(', ')}…)`);
if (!(await noted(a, /new version of Forte is ready/))) fail('a page in use doesn\'t say a new release is ready');
if (await isNew(a) || await isNew(b)) fail('the new release took over while two pages were in use');
// 2. On the way to the next page, with the other page in use: it still waits.
await go(a);
if (await isNew(a)) fail('with a second page in use, the new release took over on the way to the next page (that page would mix two releases)');
// 3. Reload takes it at once; the other page, in use, says so.
await b.evaluate(() => { window.forteKept = true; });
await a.locator('.forte-update-go').waitFor({ timeout: 5000 }).catch(() => fail('no Reload on the note of a page in use'));
await Promise.all([a.waitForEvent('load', { timeout: 10000 }), a.click('.forte-update-go')]).catch((e) => fail(`Reload: ${e.message.split('\n')[0]}`));
if (!(await isNew(a))) fail('Reload doesn\'t load the new release');
if (!(await noted(b, /updated in another tab/))) fail('a page in use doesn\'t say another page took the new release');
if (!(await b.evaluate(() => window.forteKept === true).catch(() => false))) fail('a page in use reloaded when another page took the new release');
// 4. Hidden, ten seconds after its last touch: it reloads by itself, and says Forte was updated.
const reloaded = b.waitForEvent('load', { timeout: 30000 }).then(() => true, () => false);
await hide(b);
await new Promise((r) => setTimeout(r, Math.max(0, touchedB + 10500 - Date.now())));
await b.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))).catch(() => {});
if (!(await reloaded)) fail('a hidden page doesn\'t reload into the new release');
if (!(await noted(b, /has been updated/))) fail('a page that reloaded by itself doesn\'t say Forte was updated');
await a.close(); await b.close();

// 5. A fresh page (nothing touched) reloads into a release by itself.
release(2);
const c = await open('', false);
await update(c).catch(() => {}); // (the reload can come first)
if (!(await noted(c, /has been updated/, 10000))) fail('a fresh page doesn\'t reload into the new release by itself, or doesn\'t say so');
if (!(await isNew(c))) fail('the fresh page isn\'t the new release');

// 6. A page in use moves to the next page, a fresh one is open: the release takes over on the way,
// and the fresh page reloads into it.
await c.evaluate(() => dispatchEvent(new KeyboardEvent('keydown')));
release(3);
const d = await open(TO, false);
await update(d).catch(() => {});
if (!(await noted(d, /new version of Forte is ready/))) fail('a fresh page beside one in use doesn\'t say a new release is ready');
if (await isNew(d)) fail('a fresh page took the new release while another page was in use');
await Promise.all([d.waitForEvent('load', { timeout: 10000 }), go(c)]).catch(() => fail('the fresh page doesn\'t reload when the page in use moves on'));
if (!(await isNew(c))) fail('with the other page fresh, the new release did not take over on the way to the next page');
if (!(await isNew(d))) fail('the fresh page didn\'t reload into the new release');
await d.close();

// 7. Reload and reset, at the foot of the front page, with another page open: a release that came out a
// moment ago, every setting gone, the player's own presets kept, and the other page's settings gone too.
{
  const kept = (tab) => tab.evaluate(() => Object.keys(localStorage).filter((k) => k !== 'forte/offline' && !/\/unsure$/.test(k)).sort().join(' '));
  const mine = 'forte/ribbon/presets/v1';
  const set = (tab) => tab.evaluate((k) => {
    localStorage.setItem(k, JSON.stringify([{ name: 'Glassy', values: {} }]));
    localStorage.setItem('forte.quality', 'low'); localStorage.setItem('forte/controls/v2', 'advanced');
  }, mine);
  const press = async (tab, too) => {
    await tab.click('.foot [data-sheet="reset"]');
    if (!/Glassy \(/.test(await tab.textContent('#reset-mine'))) fail('Reload and reset doesn\'t name the presets saved here');
    if (await tab.isChecked('#reset-too')) fail('Reload and reset would delete the player\'s own presets unasked');
    if (too) await tab.check('#reset-too');
    await tab.click('.reset-go');
  };
  await c.goto(url, { waitUntil: 'load' });
  await set(c);
  const e = await open('ribbon/', true);
  await e.evaluate(() => { window.forteKept = true; });
  site.down = true; // no network: nothing changes
  await press(c, true);
  await c.waitForFunction(() => /nothing has changed/.test(document.querySelector('#reset-msg').textContent), null, { timeout: 10000 }).catch(() => fail('Reload and reset without a network doesn\'t say so'));
  if (!(await kept(c)).includes(mine) || !(await kept(c)).includes('forte.quality')) fail('Reload and reset cleared something without a network');
  await c.click('#reset-cancel');
  site.down = false;
  release(4);
  await Promise.all([c.waitForEvent('load', { timeout: 20000 }), press(c, false)]).catch((x) => fail(`Reload and reset: ${x.message.split('\n')[0]}`));
  if (!(await noted(c, /every setting back at its start/))) fail('after Reload and reset, the front page doesn\'t say so');
  if (!(await isNew(c))) fail('Reload and reset doesn\'t bring the new release');
  await e.waitForFunction(() => !window.forteKept, null, { timeout: 5000 }).catch(() => fail('a page open in another tab keeps its settings after Reload and reset'));
  await e.close();
  if (await kept(c) !== mine) fail(`after Reload and reset the browser keeps "${await kept(c)}", not just the player's own presets`);
  // the same release again: only the settings, and this time the presets with them
  await set(c);
  await Promise.all([c.waitForEvent('load', { timeout: 20000 }), press(c, true)]).catch((x) => fail(`Reload and reset, with the presets: ${x.message.split('\n')[0]}`));
  await noted(c, /every setting back at its start/);
  if (await kept(c) !== '') fail(`after Reload and reset with the presets too the browser keeps "${await kept(c)}"`);
}
if (errors.length) fail(`releases: ${[...new Set(errors)].slice(0, 4).join('; ')}`);

// Offline after the releases: the copy is the last one, and it alone.
step = 'offline after the releases';
site.down = true;
await c.goto(url, { waitUntil: 'load' }).catch((e) => fail(`the front page doesn't open offline after the release: ${e.message.split('\n')[0]}`));
if (!(await isNew(c))) fail('offline after the release, the copy is not the new release');
const left = await c.evaluate(async () => (await (await caches.open('forte-offline')).keys()).filter((r) => /\/landing\.js\?/.test(r.url)).length);
if (left !== 1) fail(`the copy keeps ${left} landing.js, not just the new release's`);

await browser.close();
server.close();
console.log(fails.length ? `${fails.length} offline check${fails.length === 1 ? '' : 's'} failed` : `the site works offline (${PAGES.length} pages, releases, and Reload and reset) in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
process.exit(fails.length ? 1 : 0);
