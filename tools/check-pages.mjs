// check-pages.mjs — open every page in headless Chromium at the sizes CLAUDE.md names and check
// what a layout regression breaks: errors in the console, a page that scrolls sideways (as
// loaded, with the menus, Controls and every view turned on, and with audio started), the
// controls each page should place (the perform controls above the keys, the ⓘ buttons, "Default
// settings" among the presets and the Presets menu on the controls' bar, the keys,
// the Quality choice in the header, set while audio plays, and the latency beside the CPU readout
// once it plays), that each toggle turns its view or
// group of controls off and on (and on the desktop, that what's turned on is still on after a
// reload, that each bar's fold button folds its panel away and back, and that the handle shares the
// height), that a preset picked from the menu plays, that the volume is the first of the Controls at every level and
// the rest that every instrument has alike (Acoustics, Keyboard, Tuning) the last, that no control's name takes two
// lines at any level and that names, sliders, switches, buttons and menus side by side are level, that the MIDI panel is there only where the browser has Web MIDI, and MIDI | Keys out of sight until Enable MIDI; that MIDI then takes the keys' place with the
// devices, the MPE switch, what each finger does and the MIDI settings in sight, that it folds away
// and back and that Keys brings the keys back, that the views open on Basic, that Minimal leaves no word on them and
// Advanced adds the numbers and tools, and that no picture is squeezed by them, and that the header has no MIDI status beside it, and
// that the keys fold away and come back, at every size, the guided tour (Tour in the header, each step showing its views, and every control
// as it was once it ends; on the desktop and the phone), the views that can be changed
// (shared/handles.js: each ring a view draws is inside it, dragged moves its control, and has the hand
// that says so beside the view's title; on the desktop and the phone), that the spectrum's lines follow the note with
// no other view on (on the desktop), what a screen reader finds (every
// control named in words, the views' canvases named, sliders' values said as shown; on the desktop
// and the phone), what axe-core finds against the accessibility standard (WCAG 2.1, levels A and AA: contrast, names,
// roles, on the desktop and the phone, as the page opens and with every control and view on), and the front page's
// Listen buttons (one for each instrument with a demo and each in Start here, and two in turn play).
//
// Usage: node tools/check-pages.mjs [--base <git ref>] [--base-json <files>] [--json <file>]
//                                    [--shard k/n] [filter]
//   filter       only the pages whose path contains it (gongs, index, credits, template)
//   --base main  also open the same pages from <ref> (a git worktree, served on a second port)
//                and list every count that differs: what a change meant to leave alone shouldn't
//   --base-json a.json,b.json
//                with --base, compare with the counts an earlier run on <ref> wrote with --json
//                (CI keeps main's), opening only the pages of <ref>'s that they don't have
//   --json f     write every page's counts to f
//   --shard k/n  only every nth page, from the kth (1 ≤ k ≤ n): CI checks the pages on n machines
//   --timeout s  fail a page view that takes longer than s seconds (300): one that hangs
// Needs Playwright (the cloud sessions have it installed globally; CI installs it), and axe-core
// (npm run setup) for the accessibility standard, which it leaves out, and says so, without it.
// Exits 1 when a check fails; differences from --base are reported, not failed.

import { createServer } from 'node:http';
import { readFile, stat, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { availableParallelism, tmpdir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { INSTRUMENTS, START } from '../shared/registry.js';

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const base = opt('--base');
const baseJson = opt('--base-json');
const jsonOut = opt('--json');
const [shardK, shardN] = (opt('--shard') ?? '1/1').split('/').map(Number);
if (!(shardN >= 1 && shardK >= 1 && shardK <= shardN)) throw new Error('--shard wants k/n, with 1 ≤ k ≤ n');
const timeoutS = Number(opt('--timeout') ?? 300);
const filter = args[0] || '';
const ROOT = resolve(new URL('..', import.meta.url).pathname);
const DEMOS = JSON.parse(await readFile(join(ROOT, 'examples/index.json'), 'utf8'));
const LISTEN = [...INSTRUMENTS.filter((i) => i.ready), ...START].filter((i) => DEMOS[i.id]?.length).length; // the front page's Listen buttons

async function playwright() {
  try { return await import('playwright'); } catch { /* not local: try the global install */ }
  const g = execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim();
  return import(join(g, 'playwright', 'index.mjs'));
}
const { chromium, devices } = await playwright();
const axe = await readFile(join(ROOT, 'tools/node_modules/axe-core/axe.min.js'), 'utf8').catch(() => null);
if (!axe && process.env.CI) throw new Error('no axe-core: npm run setup first');
if (!axe) console.log('The accessibility standard is not checked: axe-core is missing (npm run setup).');

const PAGES = ['', 'credits/', 'docs/template/', ...INSTRUMENTS.filter((i) => i.ready).map((i) => `${i.id}/`)]
  .filter((p) => (p || 'index').includes(filter))
  .filter((_, i) => i % shardN === shardK - 1);

// CLAUDE.md's sizes: an iPhone with touch and without Web MIDI (no iOS browser has it), an iPad
// both ways, a desktop and a narrow desktop window.
const phone = devices['iPhone 13'], pad = devices['iPad Pro 11'];
const SIZES = [
  { name: 'phone', ...phone, viewport: { width: 390, height: 664 }, ios: true },
  { name: 'phone-landscape', ...phone, viewport: { width: 750, height: 340 }, ios: true },
  { name: 'ipad', ...pad, ios: true },
  { name: 'ipad-landscape', ...pad, viewport: { width: pad.viewport.height, height: pad.viewport.width }, ios: true },
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'narrow', viewport: { width: 900, height: 800 } },
];

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg', '.m4a': 'audio/mp4', '.mid': 'audio/midi', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };

// A static server for one checkout, on a free port of localhost (a secure context, so the
// AudioWorklet runs).
function serve(root) {
  const server = createServer(async (req, res) => {
    let path = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!path.startsWith(root + sep) && path !== root) { res.writeHead(403).end(); return; }
    try {
      if ((await stat(path)).isDirectory()) path = join(path, 'index.html');
      const body = await readFile(path);
      res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ server, url: `http://localhost:${server.address().port}/` })));
}

// What one page shows, counted in the page.
const COUNT = () => {
  const n = (s) => document.querySelectorAll(s).length;
  const opts = [...document.querySelectorAll('.forte-presets option, select.forte-presets option')].map((o) => o.textContent);
  return {
    performControls: n('.forte-perform .param:not(:has(#p-volume))'), // above the keys
    volume: [...document.querySelectorAll('#p-volume')].filter((e) => e.checkVisibility()).length,
    controls: n('#controls .param'),
    info: n('.forte-info'),
    presets: opts.length,
    defaultSettings: opts.includes('Default settings'),
    keys: n('.wk'),
    views: n('.forte-view-toggles button'),
    mainControls: [...document.querySelectorAll('.forte-main .param, .forte-main [data-main], .forte-main .forte-surface')].filter((e) => e.checkVisibility()).length, // what the page opens on (a phone: below the views)
    controlLevels: [...document.querySelectorAll('.forte-levels button')].filter((e) => e.checkVisibility()).length, // Minimal, Basic, Advanced
    viewLevels: [...document.querySelectorAll('.forte-view-levels button')].filter((e) => e.checkVisibility()).length, // and the views' own
    viewTools: n('.view-tools > *'), // what Advanced lets you change in the views
    controlGroups: n('#controls [data-key]'),
    hands: [...document.querySelectorAll('canvas')].filter((c) => c.handles).length, // views that can be changed
    viewsOn: n('.forte-view-toggles button[aria-pressed="true"]'),
    presetsMenu: [...document.querySelectorAll('.forte-controls-bar #preset')].filter((e) => e.checkVisibility()).length,
    presetKinds: document.querySelector('#preset-kind')?.checkVisibility() ? document.querySelector('#preset-kind').options.length : 0,
    sharedGroups: ((all) => ['Output', 'Acoustics', 'Keyboard', 'Tuning'].filter((t, i) => all.at(i && i - 4) === t))([...document.querySelectorAll('#groups > *')].map((e) => (e.querySelector('summary') ?? e).textContent.trim())).length,
    controllerGroups: [...document.querySelectorAll('#groups > .group > summary')].filter((e) => ['Expression', 'MPE and faders'].includes(e.textContent.trim())).length,
    midiPanel: n('.forte-midi'),
    listen: n('button[data-src]'),
    quality: [...document.querySelectorAll('header #quality')].filter((e) => e.checkVisibility()).length,
    tour: [...document.querySelectorAll('body > header .forte-tour-start')].filter((e) => e.checkVisibility()).length,
  };
};
const WIDE = () => document.documentElement.scrollWidth - window.innerWidth;

// Chromium as Playwright ships it decodes no AAC, so each demo that is served plays as a second
// of quiet WAV instead: what's checked is the page, not the codec.
const WAV = (() => {
  const rate = 8000, n = rate, b = Buffer.alloc(44 + 2 * n);
  b.write('RIFF', 0); b.writeUInt32LE(36 + 2 * n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(2 * rate, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(2 * n, 40);
  return b;
})();
// How long a click may wait for its target to be ready: seconds, on a runner busy with eight pages.
const CLICK = { timeout: 10_000 };

// A page has opened when it has fetched what it asks for and its own scripts have run. Half a second
// with nothing to fetch can come before that on a busy runner (between a module and the ones it
// imports), and a page counted then has no keys yet. Its load event waits for its modules, but not for
// what they do after awaiting the model's WebAssembly, which is to build the controls and the keys: so an
// instrument's page has opened once it has both (without them in 30 s it is checked as it is, and fails).
const QUIET = { waitUntil: 'networkidle', timeout: 30_000 };
const BUILT = () => !document.body.matches('[data-instrument]') || !!(document.querySelector('.wk') && document.querySelector('#preset option[value="__default"]'));
async function opened(tab, going) {
  await going;
  await tab.waitForLoadState('load', { timeout: 30_000 });
  await tab.waitForFunction(BUILT, null, { timeout: 30_000 }).catch(() => {});
}

// Listen on two cards in turn: each should say ■ Stop and play its own demo.
async function listen(tab) {
  const out = [], buttons = tab.locator('button[data-src]');
  for (const i of [0, 1]) {
    const b = buttons.nth(i);
    if (!(await b.count())) break;
    await b.scrollIntoViewIfNeeded();
    await b.click(CLICK);
    // the first demo can take a moment to start on a busy machine
    await tab.waitForFunction(() => document.querySelector('#player').currentTime > 0, null, { timeout: 5000 }).catch(() => {});
    const s = await tab.evaluate(() => { const a = document.querySelector('#player'); return { src: a.src, paused: a.paused, t: a.currentTime }; });
    const src = await b.getAttribute('data-src'), text = await b.textContent();
    if (!text.includes('Stop') || s.paused || !(s.t > 0) || !s.src.endsWith(src)) out.push(`Listen doesn't play ${src} (reads "${text.trim()}", ${s.paused ? 'paused' : `at ${s.t.toFixed(2)} s`})`);
  }
  return out;
}

// Each toggle turns its view off and on again, the button and what it shows both following; every
// view is on at the end, and every control (controlLevels). Returns how many toggles there are.
const ROWS = [
  ['.forte-view-toggles button', '.forte-stage > .card', 'view'],
];
const TOGGLES = (sel) => [...document.querySelectorAll(sel)].map((b) => b.getAttribute('aria-pressed') === 'true');
const SHOWN = (sel) => [...document.querySelectorAll(sel)].map((c) => c.offsetParent !== null);
// A page opens with no view on: its main ones (data-perform), for the steps before every one is.
const MAIN_VIEWS = () => [...document.querySelectorAll('.forte-view-toggles button')].slice(0, document.querySelectorAll('.forte-stage > .card[data-perform]').length).forEach((b) => b.click());
async function toggles(tab, broken) {
  let n = 0;
  for (const [row, items, what] of ROWS) {
    const buttons = await tab.locator(row).all();
    n += buttons.length;
    for (const [i, b] of buttons.entries()) {
      const name = (await b.textContent()).trim();
      if (!(await b.isVisible())) { broken.push(`the "${name}" toggle is hidden`); continue; }
      for (const want of [true, false, true]) { // on (if it was off), off, and on again
        if ((await tab.evaluate(TOGGLES, row))[i] === want) continue;
        await b.click(CLICK).catch(() => {});
        if ((await tab.evaluate(TOGGLES, row))[i] !== want || (await tab.evaluate(SHOWN, items))[i] !== want) broken.push(`the "${name}" toggle doesn't turn its ${what} ${want ? 'on' : 'off'}`);
      }
    }
  }
  return n;
}
// Minimal | Basic | Advanced (shared/layout.js): the page opens on Minimal, the volume and the
// descriptor's main; Basic adds its basic to them; Advanced shows every group, those back where they
// belong; and Minimal again the same as at first. Every control is on at the end.
const LEVEL = () => ({
  few: [...document.querySelectorAll('.forte-main .param')].map((p) => p.querySelector('[id^="p-"]')?.id),
  listed: document.querySelectorAll('#controls :is([data-main], [data-basic])').length,
  groups: [...document.querySelectorAll('#groups > [data-key]')].filter((g) => g.offsetParent !== null).length,
  first: [...document.querySelectorAll('#groups .param')].find((p) => p.offsetParent !== null)?.querySelector('[id^="p-"]')?.id,
  home: [...document.querySelectorAll('#groups :is([data-main], [data-basic])')].filter((p) => p.closest('details.group')).length,
  on: [...document.querySelectorAll('.forte-levels button')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent).join(),
});
// the names among the controls that take two lines or are cut off (Jesse, 2026-12-27: "too long to fit in its space")
const LONG_NAMES = () => {
  const out = new Set();
  for (const lab of document.querySelectorAll('#controls .param:not([data-face=drawknob], [data-face=tab]) label')) { // (engraved on a stop or a tab, a name may take two)
    if (lab.offsetParent === null) continue;
    const tops = [];
    for (const t of lab.childNodes) {
      if (t.nodeType !== Node.TEXT_NODE || !t.data.trim()) continue;
      const r = document.createRange(); r.selectNodeContents(t);
      for (const { top, height } of r.getClientRects()) if (!tops.some((y) => Math.abs(y - top) < height / 2)) tops.push(top);
    }
    if (tops.length > 1 || (lab.scrollWidth > lab.clientWidth + 1 && getComputedStyle(lab).overflowX !== 'visible')) out.add(lab.textContent.trim());
  }
  return [...out];
};
// the controls out of line (Jesse, 2026-12-27: "a name and a slider, or a name and a toggle ... should probably be
// vertically aligned"): among Minimal's and Basic's, side by side, the names are level and so is what they name; in
// Advanced each control is a whole number of cells (shared/layout.css --cell-h) below the first of its line of groups
const CROOKED = () => {
  const out = [], mid = (e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; };
  const cells = [...document.querySelectorAll('#controls .param:not([data-face])')].filter((p) => p.checkVisibility()).map((p) => {
    const lab = p.querySelector('label, .forte-pedal-name'), what = [...p.querySelectorAll(':scope > :is(.forte-choice, select, input, button:not(.forte-info))')].find((e) => e.checkVisibility() && e.offsetHeight > 4);
    return lab && what && { name: lab.textContent.trim(), y: mid(lab), at: mid(what), line: Math.round(p.closest('details.group')?.getBoundingClientRect().top ?? NaN) };
  }).filter(Boolean).sort((a, b) => a.y - b.y);
  const lines = new Map();
  if (document.body.classList.contains('main-controls')) for (const c of cells) { const y = [...lines.keys()].find((k) => Math.abs(k - c.at) < 25) ?? c.at; lines.set(y, [...(lines.get(y) ?? []), c]); }
  else for (const c of cells) lines.set(c.line, [...(lines.get(c.line) ?? []), c]);
  const probe = document.querySelector('#controls').appendChild(Object.assign(document.createElement('i'), { style: 'position: absolute; height: var(--cell-h)' })), cell = probe.offsetHeight;
  probe.remove();
  for (const [first, ...rest] of lines.values()) for (const c of rest) {
    const down = c.y - first.y, off = document.body.classList.contains('main-controls') ? down : down - cell * Math.round(down / cell);
    if (Math.abs(off) > 1.5 || Math.abs(c.at - c.y - first.at + first.y) > 1.5) out.push(`${c.name} (${off.toFixed(0)} px, and ${(c.at - c.y - first.at + first.y).toFixed(0)} px under its name, from ${first.name})`);
  }
  return out;
};
async function controlLevels(tab) {
  const out = [];
  const names = async (level) => { const long = await tab.evaluate(LONG_NAMES); if (long.length) out.push(`on ${level}, names too long for a line: ${long.join('; ')}`); };
  const level = async (at) => { const off = await tab.evaluate(CROOKED); if (off.length) out.push(`on ${at}, controls out of line: ${off.join('; ')}`); };
  const show = async (at) => {
    await tab.locator('.forte-levels button', { hasText: at }).click(CLICK); await tab.waitForTimeout(150);
    const s = await tab.evaluate(LEVEL);
    if (s.on !== at) out.push(`${at} pressed, ${s.on || 'nothing'} is on`);
    if (await tab.evaluate(WIDE) > 0) out.push(`scrolls sideways on ${at}`);
    await names(at);
    await level(at);
    return s;
  };
  const first = await tab.evaluate(LEVEL);
  if (first.on !== 'Minimal' || first.few[0] !== 'p-volume' || first.groups) out.push(`the page opens on ${first.on}, with ${first.few.length} controls, ${first.few[0]} the first, and ${first.groups} groups`);
  const basic = await show('Basic');
  if (!(basic.few.length > first.few.length) || basic.few[0] !== 'p-volume' || basic.groups || !first.few.every((id) => basic.few.includes(id))) out.push(`Basic shows ${basic.few.length} controls, ${basic.few[0]} the first, and ${basic.groups} groups, to Minimal's ${first.few.length}`);
  const every = await show('Advanced');
  if (every.first !== 'p-volume') out.push(`Advanced opens with ${every.first}, not the volume`);
  if (every.few.length || !every.groups || every.home !== every.listed) out.push(`Advanced shows ${every.groups} groups, with ${every.home} of the ${every.listed} controls of Minimal and Basic back in them`);
  const again = await show('Minimal');
  if (again.few.join() !== first.few.join() || again.groups) out.push('Minimal, pressed again, does not bring its controls back');
  await show('Advanced');
  return out;
}
// The views' own Minimal | Basic | Advanced (shared/plot.js), with every view on: the page opens on Basic, its plain
// lines in place of the numbers and tools; Minimal leaves the pictures and their titles, without a word; Advanced
// has the numbers and the tools, and every picture keeps a size to be read at. Basic is on at the end.
const SAYS = () => {
  const seen = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent !== null && e.textContent.trim()).length;
  return {
    on: [...document.querySelectorAll('.forte-view-levels button')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent).join(),
    plain: seen('#views :is(.plain-line, .legend.plain)'), exact: seen('#views :is(.card-head > .muted, .view-tools)'), legends: seen('#views .legend'),
    low: [...document.querySelectorAll('.forte-stage > .card canvas')].filter((c) => c.offsetParent !== null && c.clientHeight < 100).map((c) => `${c.id || 'a picture'} ${c.clientHeight}px`),
  };
};
async function viewLevels(tab) {
  const out = [], opens = await tab.evaluate(SAYS);
  if (opens.on !== 'Basic') out.push(`the views open on ${opens.on || 'no level'}`);
  await tab.evaluate(() => { // the words drawn on the pictures from here on, and how many pictures were begun (views.js's fit)
    window.forteWords = []; window.fortePictures = 0;
    const write = CanvasRenderingContext2D.prototype.fillText, begin = CanvasRenderingContext2D.prototype.setTransform;
    CanvasRenderingContext2D.prototype.setTransform = function (...m) { if (this.canvas.offsetParent && this.canvas.closest('.forte-stage')) window.fortePictures++; return begin.apply(this, m); };
    CanvasRenderingContext2D.prototype.fillText = function (t, ...at) { if (this.canvas.offsetParent && this.canvas.closest('.forte-stage')) window.forteWords.push(`${this.canvas.id}: ${t}`); return write.call(this, t, ...at); };
  });
  for (const level of ['Minimal', 'Advanced', 'Basic']) {
    await tab.locator('.forte-view-levels button', { hasText: level }).click(CLICK); await tab.waitForTimeout(100);
    await tab.evaluate(() => { window.forteWords.length = 0; window.fortePictures = 0; });
    // (a page with every view on can take over 250 ms a frame on a busy runner: wait for one, not for a time)
    await tab.waitForFunction(() => window.fortePictures > 0, null, { timeout: 10000 }).catch(() => out.push(`no picture drawn in 10 s with the views on ${level}`));
    await tab.waitForTimeout(250);
    const s = await tab.evaluate(SAYS), words = await tab.evaluate(() => [...new Set(window.forteWords)]);
    if (s.on !== level) out.push(`${level} pressed for the views, ${s.on || 'nothing'} is on`);
    if (await tab.evaluate(WIDE) > 0) out.push(`scrolls sideways with the views on ${level}`);
    if (s.low.length) out.push(`the views on ${level} squeeze ${s.low.join(', ')}`);
    if (level === 'Minimal' && (s.plain || s.exact || s.legends || words.length)) out.push(`Minimal still says something: ${s.plain + s.exact + s.legends} lines${words.length ? `, ${words.slice(0, 3).join('; ')}` : ''}`);
    if (level === 'Basic' && (!s.plain || s.exact || !words.length)) out.push(`Basic shows ${s.plain} plain lines, ${s.exact} of Advanced's, ${words.length} words on the pictures`);
    if (level === 'Advanced' && (s.plain || !s.exact || !words.length)) out.push(`Advanced shows ${s.exact} lines of numbers and tools, ${s.plain} plain ones, ${words.length} words on the pictures`);
  }
  return out;
}
// With everything on: still on after a reload, each panel folded away and back by its bar, the
// height shared by the handle.
async function remembered(tab) {
  const out = [], levels = tab.locator('.forte-view-levels button');
  await levels.filter({ hasText: 'Advanced' }).click(CLICK);
  await opened(tab, tab.reload(QUIET));
  await tab.waitForTimeout(300);
  if ((await tab.evaluate(SAYS)).on !== 'Advanced') out.push('the views turned to Advanced are not on it after a reload');
  await levels.filter({ hasText: 'Basic' }).click(CLICK); // (what most people see: the rest is checked on it)
  for (const [row, items, what] of ROWS) {
    if (!(await tab.evaluate(TOGGLES, row)).every(Boolean) || !(await tab.evaluate(SHOWN, items)).every(Boolean)) out.push(`the ${what} turned on are not on after a reload`);
  }
  // the views' button folds them away, the controls taking the room, and brings them back
  const HEIGHTS = () => [document.querySelector('#views'), document.querySelector('#controls')].map((e) => e.offsetHeight);
  const every = (await tab.evaluate(LEVEL)).groups;
  if (!every) out.push('Advanced is not on after a reload');
  const fold = tab.locator('.forte-views-bar .forte-fold');
  await fold.click(CLICK).catch(() => {});
  await tab.waitForTimeout(150);
  const folded = await tab.evaluate(HEIGHTS);
  if (folded[0] !== 0 || !(folded[1] > 0)) out.push(`folding the views leaves them ${folded[0]}px and the controls ${folded[1]}px`);
  if ((await tab.evaluate(LEVEL)).groups !== every) out.push('the controls are not all shown with the views folded away');
  if (await tab.evaluate(WIDE) > 0) out.push('scrolls sideways with the views folded away');
  await fold.click(CLICK).catch(() => {});
  await tab.waitForTimeout(150);
  if ((await tab.evaluate(HEIGHTS)).some((x) => !(x > 0))) out.push('the views\' fold button doesn\'t bring them back');
  // the handle: dragged down, the views take more of the height and the controls less
  const before = await tab.evaluate(HEIGHTS), handle = await tab.locator('.forte-split').boundingBox().catch(() => null);
  if (!handle) out.push('no handle to share the height');
  else {
    const x = handle.x + handle.width / 2, y = handle.y + handle.height / 2;
    await tab.mouse.move(x, y); await tab.mouse.down(); await tab.mouse.move(x, y + 60, { steps: 4 }); await tab.mouse.up();
    await tab.waitForTimeout(150);
    const after = await tab.evaluate(HEIGHTS);
    if (!(after[0] > before[0] + 30 && after[1] < before[1] - 30)) out.push(`dragging the handle 60px down takes the views from ${before[0]} to ${after[0]}px and the controls from ${before[1]} to ${after[1]}px`);
    // all the way down it hides the controls, leaving their bar, whose button brings them back
    await tab.mouse.move(x, y + 60); await tab.mouse.down(); await tab.mouse.move(x, y + 900, { steps: 8 }); await tab.mouse.up();
    await tab.waitForTimeout(150);
    const gone = await tab.evaluate(HEIGHTS), show = tab.locator('.forte-controls-bar .forte-fold');
    if (gone[1] !== 0) out.push(`the handle dragged all the way down leaves the controls ${gone[1]}px`);
    if (await tab.evaluate(WIDE) > 0) out.push('scrolls sideways with the controls hidden');
    await show.click(CLICK).catch(() => {});
    await tab.waitForTimeout(150);
    if (!((await tab.evaluate(HEIGHTS))[1] > 0)) out.push('the controls\' button doesn\'t bring them back');
    // from Minimal, dragged up it goes on to Basic and to Advanced
    await tab.locator('.forte-levels button', { hasText: 'Minimal' }).click(CLICK).catch(() => {});
    await tab.waitForTimeout(150);
    const at = await tab.locator('.forte-split').boundingBox(), seen = [];
    await tab.mouse.move(x, at.y + at.height / 2); await tab.mouse.down();
    for (let up = 8; up < at.y && !seen.includes('Advanced'); up += 16) {
      await tab.mouse.move(x, at.y - up);
      const on = (await tab.evaluate(LEVEL)).on;
      if (seen.at(-1) !== on) seen.push(on);
    }
    await tab.mouse.up();
    if (seen.join() !== 'Minimal,Basic,Advanced') out.push(`dragging the handle up from Minimal goes through ${seen.join(', ')}`);
  }
  return out;
}

// The presets, on the controls' bar (shared/preset-menus.js): two menus, the kinds (Start here, the
// headings) and the presets of the one chosen, eight picks at first; choosing a kind opens its own. On
// a phone held upright, one, which opens on the eight picks with the headings folded, and one unfolds.
// A preset picked plays and stays named by it. Then the keys fold away, leaving their bar, and come back.
async function presetsAndKeys(tab) {
  const out = [], second = '.forte-presets:has(> #preset)', first = '.forte-preset-kind';
  await tab.locator(second).scrollIntoViewIfNeeded(CLICK).catch(() => {});
  const coarse = await tab.evaluate(() => matchMedia('(any-pointer: coarse)').matches);
  const press = async (s) => {
    const at = await tab.locator(s).boundingBox().catch(() => null);
    if (!at) return false;
    const x = at.x + at.width / 2, y = at.y + at.height / 2;
    if (coarse) await tab.touchscreen.tap(x, y); else await tab.mouse.click(x, y);
    await tab.waitForTimeout(150);
    return true;
  };
  const MENU = () => { // what the open menu shows
    const m = document.querySelector('.forte-dropdown'), n = (q) => [...(m?.querySelectorAll(q) ?? [])].filter((e) => e.checkVisibility()).length;
    return { rows: n('.forte-dropdown-option'), picks: n('.forte-dropdown-option[data-pick]'), under: n('[role=group] > .forte-dropdown-option'), of: document.querySelector('select.forte-open')?.id ?? '' };
  };
  const two = await tab.locator(first).isVisible().catch(() => false);
  if (!tab.url().includes('/docs/template/') && await press(second)) { // (the template's few presets have no picks)
    await tab.locator('.forte-dropdown-option').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {}); // (a busy machine takes longer to open it)
    const shut = await tab.evaluate(MENU);
    if (shut.picks !== 8) out.push(`the Presets menu opens on ${shut.picks} picks, not eight`);
    if (shut.under) out.push('the Presets menu opens with a heading unfolded');
    if (!two) {
      await tab.evaluate(() => document.querySelector('.forte-dropdown-fold')?.click());
      if (shut.picks && !(await tab.evaluate(MENU)).under) out.push('a heading of the Presets menu doesn\'t unfold');
    }
    await tab.keyboard.press('Escape');
    if (await tab.evaluate(() => !!document.querySelector('.forte-dropdown'))) out.push('Escape doesn\'t shut the Presets menu');
    if (two) {
      await press(first);
      const kinds = await tab.evaluate(MENU), many = await tab.evaluate(() => document.querySelectorAll('#preset optgroup').length + 1);
      if (kinds.of !== 'preset-kind' || kinds.rows !== many) out.push(`the menu of the kinds of preset lists ${kinds.rows}, not ${many}`);
      const want = await tab.evaluate(() => { document.querySelectorAll('.forte-dropdown-option')[1]?.click(); return document.querySelector('#preset optgroup')?.children.length; });
      await tab.waitForTimeout(150);
      const its = await tab.evaluate(MENU);
      if (its.of !== 'preset' || its.rows !== want) out.push(`choosing a kind of preset opens ${its.of === 'preset' ? its.rows : 'none'} of its ${want}`);
      await tab.keyboard.press('Escape');
    }
  }
  const v = await tab.evaluate(() => [...(document.querySelector('#preset')?.options ?? [])].find((o) => o.value && !o.value.startsWith('__') && !o.disabled)?.value);
  if (v) {
    await tab.locator('#preset').selectOption(v).catch(() => {});
    await tab.waitForTimeout(200);
    const menu = await tab.evaluate(() => document.querySelector('#preset')?.value);
    if (menu !== v) out.push(`a preset from the menu doesn't play (the menu says "${menu}")`);
  }
  const KEYS = () => document.querySelector('#keyboard')?.offsetHeight ?? 0;
  const fold = tab.locator('.forte-keys-fold');
  if (!(await fold.isVisible().catch(() => false))) { out.push('no button to fold the keys away'); return out; }
  let stopped = ''; // what kept the click from landing, if anything did
  await fold.click(CLICK).catch((e) => { const log = e.message.replace(/\x1b\[\d+m/g, '').split('\n').map((l) => l.trim()); stopped = log.findLast((l) => /intercepts|not stable|not visible|outside/.test(l)) ?? log[0]; });
  await tab.waitForTimeout(250);
  if (await tab.evaluate(KEYS)) out.push(`the keys don't fold away${stopped && ` (the click: ${stopped.slice(0, 200)})`}`);
  if (!(await tab.locator('.forte-kbmap').isVisible())) out.push('no small keyboard in the bar with the keys folded away');
  if (await tab.evaluate(WIDE) > 0) out.push('scrolls sideways with the keys folded away');
  await fold.click(CLICK).catch(() => {});
  await tab.waitForTimeout(250);
  if (!(await tab.evaluate(KEYS))) out.push('the keys don\'t come back');
  return out;
}

// MIDI in the keys' place (shared/layout.js, shared/midi-panel.js), where the browser has Web MIDI:
// once it is on, MIDI | Keys over the keys swaps them for the devices plugged in, the MPE switch,
// the MIDI settings and what each finger does. The button that hides the keys hides this too. It is
// the MIDI status: the header shows none. The settings only a MIDI device's keys follow (the velocity curve,
// Octave) show while one is plugged in, and only then (PLUG gives the page one that isn't there).
const MIDI_PANEL = () => {
  const seen = (s) => !!document.querySelector(s)?.checkVisibility();
  return {
    settings: ['touch', 'oneWaySlide', 'octave', 'transpose'].filter((id) => seen(`.forte-midi #${id}`)).length, swap: seen('.forte-kbbar .forte-swap'), shown: seen('.forte-midi'), keys: seen('#keyboard'), status: seen('body > header #midi'),
    missing: Object.entries({ 'the devices': '.forte-midi .forte-midi-devices', 'the MPE switch': '.forte-midi .forte-mpe-switch [role="switch"]', 'what each finger does': '.forte-midi .forte-midi-finger' })
      .filter(([, s]) => !seen(s)).map(([name]) => name),
  };
};
const PLUG = (on) => {
  const { inputs } = window.midiSeen;
  if (on) inputs.set('check', { id: 'check', name: 'A keyboard', state: 'connected', onmidimessage: null }); else inputs.delete('check');
  window.midiSeen.onstatechange();
};
async function midiPanel(tab) {
  const out = [], look = () => tab.evaluate(MIDI_PANEL);
  const press = async (s) => { await tab.locator(s).click(CLICK).catch(() => {}); await tab.waitForTimeout(350); };
  const wide = async (how) => { if (await tab.evaluate(WIDE) > 0) out.push(`scrolls sideways with ${how}`); };
  let s = await look();
  if (s.swap || s.shown) out.push('MIDI | Keys, or the MIDI panel, shows before MIDI is on');
  await tab.evaluate(() => { // the page's access to MIDI, where PLUG can plug a device in
    const ask = navigator.requestMIDIAccess.bind(navigator);
    navigator.requestMIDIAccess = async (o) => { const acc = await ask(o); return o?.sysex ? acc : (window.midiSeen = { inputs: new Map(acc.inputs), onstatechange: null }); };
  });
  await press('#midi-btn');
  s = await look();
  if (!s.swap) { out.push('no MIDI | Keys over the keys once MIDI is on'); return out; }
  if (s.status) out.push('a MIDI status in the header, beside the MIDI panel');
  const was = s.shown;
  if (!was) { await wide('MIDI | Keys over the keys'); await press('.forte-kbbar .forte-swap button:first-child'); s = await look(); }
  if (!s.shown || s.keys) out.push(`MIDI doesn't take the keys' place (the panel ${s.shown ? 'shown' : 'hidden'}, the keys ${s.keys ? 'shown' : 'hidden'})`);
  else if (s.missing.length) out.push(`the MIDI panel is without ${s.missing.join(', ')}`);
  await wide('the MIDI panel in the keys\' place');
  if (s.settings) out.push(`${s.settings} of the MIDI settings show with no MIDI device plugged in`);
  if (await tab.evaluate(() => !!window.midiSeen)) {
    await tab.evaluate(PLUG, true);
    s = await look();
    if (s.settings < 4) out.push(`${s.settings} of the 4 MIDI settings with a MIDI device plugged in`);
    await wide('a MIDI device plugged in');
    await tab.evaluate(PLUG, false);
    if ((await look()).settings) out.push('the MIDI settings stay once the MIDI device is unplugged');
  }
  await press('.forte-keys-fold');
  s = await look();
  if (s.shown || s.keys) out.push('the MIDI panel doesn\'t fold away');
  await press('.forte-keys-fold');
  s = await look();
  if (!s.shown || s.keys) out.push('the MIDI panel doesn\'t come back');
  await press('.forte-kbbar .forte-swap button:last-child');
  s = await look();
  if (s.shown || !s.keys) out.push('Keys doesn\'t bring the keys back');
  return out;
}

// With less motion asked for, a change of the layout happens at once (shared/forte.css): folding the
// controls away and bringing them back starts no transition, however short, which would leave the
// panel without its height until the next frame.
const AT_ONCE = async () => {
  const fold = document.querySelector('.forte-controls-bar .forte-fold'), main = document.querySelector('main');
  if (!fold?.checkVisibility() || !main) return [];
  const late = () => main.getAnimations().map((a) => a.transitionProperty ?? a.animationName);
  fold.click();
  const away = late();
  for (let n = 0; n < 3; n++) await new Promise(requestAnimationFrame); // folded, and drawn so
  fold.click();
  const out = [...new Set([...away, ...late()])];
  return out.length ? [`with Reduce Motion on, folding the controls and bringing them back waits for a transition (${out.join(', ')})`] : [];
};

// An ⓘ (shared/info.js) opens a small window inside the page's, over it: nothing else on the page
// moves or changes size. One at a time: another's replaces it, and Escape closes it. Tried on a
// view's (whose window opens right by the ⓘ, not beyond the view), a control's and, where one is in
// sight, the strip's.
const PLACES = () => JSON.stringify([...document.querySelectorAll('.param, #views .card, .forte-bar, details.group, body > footer')].filter((e) => e.checkVisibility())
  .map((e) => { const r = e.getBoundingClientRect(); return [e.id, r.width, r.height, Math.round(r.left + scrollX), Math.round(r.top + scrollY)]; }).concat(document.documentElement.scrollHeight));
// What differs between two of those, for a failure to say
const moved = (before, after) => {
  const a = JSON.parse(before), b = JSON.parse(after);
  if (a.length !== b.length) return `${a.length} parts on show, then ${b.length}`;
  const say = (x) => (Array.isArray(x) ? `${x[1]}×${x[2]} at ${x[3]}, ${x[4]}` : `a page ${x} px tall`);
  return a.flatMap((x, i) => (say(x) === say(b[i]) ? [] : [`${x[0] || `part ${i + 1}`}: ${say(x)}, then ${say(b[i])}`])).slice(0, 5).join('; ');
};
const INFO = () => {
  const p = document.querySelector('.forte-info-pop'), r = p?.checkVisibility() ? p.getBoundingClientRect() : null;
  const b = document.querySelector('.forte-info[aria-expanded="true"]')?.getBoundingClientRect(); // how far the window is from its ⓘ
  const far = r && b ? Math.round(Math.hypot(Math.max(0, r.left - b.right, b.left - r.right), Math.max(0, r.top - b.bottom, b.top - r.bottom))) : 0;
  return { far, n: document.querySelectorAll('.forte-info[aria-expanded="true"]').length, title: r && p.querySelector('.forte-info-title').textContent, text: r && p.querySelector('.forte-info-text').textContent.trim(),
    inside: !!r && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 };
};
// (On a phone the header, the controls' bar and the keys stick over the page as it scrolls: the ⓘ is
// scrolled clear of them, or the click lands on one of those. False where nothing clears it.)
const CLEAR = (b) => {
  const clear = () => { const r = b.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b; };
  b.scrollIntoView({ block: 'center' });
  for (let y = innerHeight - 20; y > 0 && !clear(); y -= 15) window.scrollBy(0, b.getBoundingClientRect().y - y);
  return clear();
};
// Where things are, once they have settled: a view's picture takes its size at its next frame, which
// on a busy machine comes well after the click or the scroll before this step, and moves what is under it.
async function settled(tab) {
  let last = null, now = await tab.evaluate(PLACES);
  const drawn = () => tab.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); })); // (however late that frame comes)
  for (let n = 0; n < 30 && now !== last; n++) { await tab.waitForTimeout(150); await drawn(); last = now; now = await tab.evaluate(PLACES); }
  return now;
}
async function infoWindows(tab) {
  const out = [];
  let last = null;
  for (const [where, sel] of [['a view', '#views'], ['a control', '#controls'], ['the strip', '.forte-perform']]) {
    const b = tab.locator(`${sel} .forte-info:visible`).first();
    if (!(await b.count())) continue;
    if (!(await b.evaluate(CLEAR))) { // under the explanation still open, perhaps
      await tab.keyboard.press('Escape');
      if (!(await b.evaluate(CLEAR))) { out.push(`the ⓘ of ${where} is covered wherever the page is scrolled`); continue; }
    }
    const before = await settled(tab), at = await b.boundingBox();
    await tab.mouse.click(at.x + at.width / 2, at.y + at.height / 2); // (not click(), which may scroll the page first)
    await tab.waitForTimeout(100);
    const s = await tab.evaluate(INFO);
    if (s.n !== 1 || !s.title || !s.text) out.push(`the ⓘ of ${where} opens ${s.n} explanation(s)${s.title && !s.text ? ', with no text' : ''}`);
    else if (!s.inside) out.push(`the explanation of ${where} ("${s.title}") runs out of the window`);
    else if (where === 'a view' && s.far > 24) out.push(`the explanation of ${where} ("${s.title}") opens ${s.far}px from its ⓘ`);
    const after = await tab.evaluate(PLACES);
    if (after !== before) out.push(`the ⓘ of ${where} moves the page (${moved(before, after)})`);
    last = s;
  }
  if (!last) return out;
  await tab.keyboard.press('Escape');
  if ((await tab.evaluate(INFO)).title) out.push('Escape doesn\'t close an explanation');
  // a view's numbers (.details) are in its window, and back in the view, out of sight, once it closes
  out.push(...await tab.evaluate(() => {
    const bad = [];
    for (const card of [...document.querySelectorAll('.forte-stage > .card')].filter((c) => c.checkVisibility() && c.querySelector('.details'))) {
      const name = card.querySelector('h2').textContent, b = card.querySelector('.forte-info'), n = card.querySelectorAll('.details').length;
      if (card.querySelector('.details').checkVisibility()) bad.push(`the numbers of ${name} show under its picture`);
      b?.click();
      const shown = [...document.querySelectorAll('.forte-info-pop .details')].filter((d) => d.checkVisibility());
      if (shown.length !== n) bad.push(`the ⓘ of ${name} doesn't open its numbers`);
      // (before a key is played some have none yet, and say so)
      else if (shown.some((d) => ![...d.children].some((e) => e.tagName !== 'H3' && e.textContent.trim()))) bad.push(`the ⓘ of ${name} opens a heading with nothing under it`);
      b?.click();
      if (card.querySelectorAll('.details').length !== n) bad.push(`the numbers of ${name} don't go back when its ⓘ closes`);
    }
    return bad;
  }));
  return out;
}

// The guided tour (shared/tour.js), from Tour to Done: every step shows its card and at least one
// view, the page doesn't scroll sideways, and once it ends every control is as it was.
const CONTROLS = () => [...document.querySelectorAll('#controls [id^="p-"]')].map((e) => `${e.id}=${e.type === 'checkbox' ? e.checked : e.value}`).join(' ');
async function guidedTour(tab) {
  const out = [];
  const before = await tab.evaluate(CONTROLS);
  await tab.locator('.forte-tour-start').click(CLICK);
  for (let i = 0; i < 12; i++) {
    await tab.waitForTimeout(400);
    const s = await tab.evaluate(() => ({
      card: !!document.querySelector('.forte-tour')?.checkVisibility(),
      title: document.querySelector('.forte-tour-title')?.textContent,
      views: [...document.querySelectorAll('.forte-stage > .card')].filter((c) => !c.hidden).length,
      done: document.querySelector('.forte-tour-next')?.textContent === 'Done',
    }));
    if (!s.card) { out.push(`the tour's card is not shown at step ${i + 1}`); break; }
    if (!s.views) out.push(`tour step "${s.title}" shows no view`);
    if (await tab.evaluate(WIDE) > 0) out.push(`scrolls sideways at tour step "${s.title}"`);
    await tab.locator('.forte-tour-next').click(CLICK);
    if (s.done) break;
  }
  await tab.waitForTimeout(300);
  if (await tab.locator('.forte-tour').isVisible().catch(() => false)) out.push('Done doesn\'t end the tour');
  const after = await tab.evaluate(CONTROLS);
  if (after !== before) out.push('the tour leaves the controls changed');
  return out;
}

// A key held that plays nothing (B♭-1, past every instrument's keys, as a MIDI keyboard would send it) is
// named at the keyboard's edge and lights nothing, until it is let go (shared/keyboard.js silent).
async function silentKey(tab) {
  const send = (...data) => tab.evaluate(async (d) => {
    const { pageMIDI } = await import(new URL('/shared/midi.js', location.href).href);
    const was = document.querySelectorAll('#keyboard .down').length;
    pageMIDI().onMIDI({ data: new Uint8Array(d) });
    return { edge: document.querySelector('#keyboard .kb-beyond.low')?.textContent ?? '', lit: document.querySelectorAll('#keyboard .down').length - was };
  }, data);
  const held = await send(0x90, 10, 90), after = await send(0x80, 10, 0), out = [];
  if (!held.edge.includes('B♭-1')) out.push('a key held past the instrument\'s range isn\'t named at the keyboard\'s edge');
  if (held.lit) out.push('a key held that plays nothing lights a key');
  if (after.edge) out.push('a silent key let go is still named at the keyboard\'s edge');
  return out;
}

// What a screen reader finds, from Chromium's accessibility tree: every control named in words
// (not ◀ or ⌨), every view's canvas named, every slider's value said as the page shows it.
const CONTROL_ROLES = new Set(['button', 'checkbox', 'slider', 'combobox', 'link', 'textbox', 'searchbox', 'radio', 'switch', 'tab', 'menuitem', 'spinbutton', 'DisclosureTriangle']);
// The views that can be changed (shared/handles.js), every one on: each ring dragged 30 px one way or another
// moves the control it stands for (its label by the pointer says so), and is let go where it was.
async function rings(tab) {
  await tab.evaluate(() => { for (const b of document.querySelectorAll('.forte-view-toggles button[aria-pressed="false"]')) b.click(); });
  // (and each view drawn at the size it has settled to: its rings stand where its last frame put them, and a
  // busy machine can take longer over that frame than any fixed wait)
  await settled(tab);
  await tab.evaluate(() => new Promise((drawn) => { requestAnimationFrame(() => requestAnimationFrame(drawn)); }));
  return tab.evaluate(() => {
    const out = [], tip = () => document.querySelector('.forte-view-tip')?.textContent;
    for (const cv of document.querySelectorAll('canvas')) {
      if (!cv.handles || cv.offsetParent === null) continue;
      const list = cv.handles.list(), card = cv.closest('.card'), name = card?.dataset.view ?? cv.id;
      if (list.length && !card?.querySelector('.forte-hand:not([hidden])')) out.push(`no hand beside "${name}", which can be changed`);
      const b = cv.getBoundingClientRect(), point = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { pointerId: 99, pointerType: 'mouse', bubbles: true, button: type === 'pointermove' ? -1 : 0, clientX: b.left + x, clientY: b.top + y }));
      for (const t of list.filter((x) => x.how === 'handle')) {
        const what = `the ring for ${t.params.join(', ')} in "${name}"`;
        if (t.x < 0 || t.y < 0 || t.x > b.width || t.y > b.height) { out.push(`${what} is outside it (${Math.round(t.x)}, ${Math.round(t.y)} in ${Math.round(b.width)} × ${Math.round(b.height)})`); continue; }
        point('pointerdown', t.x, t.y);
        const was = tip();
        const moved = [[30, 0], [-30, 0], [0, 30], [0, -30]].some(([dx, dy]) => { point('pointermove', t.x + dx, t.y + dy); return tip() !== was; });
        point('pointermove', t.x, t.y); point('pointerup', t.x, t.y);
        if (!moved) out.push(`dragging ${what} moves nothing`);
      }
    }
    return out;
  });
}
async function accessible(ctx, tab) {
  const out = [], cdp = await ctx.newCDPSession(tab);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const bad = new Map();
  for (const n of nodes) {
    if (n.ignored || !CONTROL_ROLES.has(n.role?.value)) continue;
    const name = (n.name?.value ?? '').trim();
    if (/[\p{L}\p{N}]/u.test(name)) continue;
    const k = `${n.role.value} "${name}"`;
    bad.set(k, (bad.get(k) ?? 0) + 1);
  }
  for (const [k, c] of bad) out.push(`a ${k} has no name a screen reader can say${c > 1 ? ` (${c} of them)` : ''}`);
  const dom = await tab.evaluate(() => ({
    canvases: [...document.querySelectorAll('#views canvas')].filter((c) => !c.getAttribute('aria-label') && c.getAttribute('aria-hidden') !== 'true').length,
    sliders: [...document.querySelectorAll('.param input[type=range]')].filter((i) => i.closest('.param').querySelector('.val') && !i.getAttribute('aria-valuetext')).map((i) => i.id),
  }));
  if (dom.canvases) out.push(`${dom.canvases} view canvas(es) without a name`);
  if (dom.sliders.length) out.push(`sliders without their value as text: ${dom.sliders.slice(0, 4).join(', ')}${dom.sliders.length > 4 ? ', …' : ''}`);
  await cdp.detach();
  return out;
}

// What axe-core finds against the accessibility standard, WCAG 2.1 levels A and AA. It can't judge the contrast of what
// stands on a picture (the planet), and leaves that out. Two names it takes for a mismatch are meant: “How it works” has
// an i in a ring beside it, and the organ's two-way switches show both their sides and are named for what they switch.
const MEANT = { 'label-content-name-mismatch': '.forte-about, .tilt' };
async function standard(tab, state) {
  if (!axe) return [];
  await tab.evaluate(axe);
  const found = await tab.evaluate(async (meant) => {
    // (a colour on its way to another has a contrast of its own)
    await Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => {})));
    const { violations } = await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'], resultTypes: ['violations'], restoreScroll: true });
    return violations.map((v) => [v, v.nodes.map((n) => n.target.join(' ')).filter((sel) => !(meant[v.id] && document.querySelector(sel)?.matches(meant[v.id])))])
      .filter(([, where]) => where.length).map(([v, where]) => `${v.help} (${v.id}): ${where.slice(0, 3).join(', ')}${where.length > 3 ? ` and ${where.length - 3} more` : ''}`);
  }, MEANT);
  return found.map((f) => `accessibility, ${state}: ${f}`);
}

// What a page sends to the speakers, heard: window.heard() is its loudest sample just now.
const HEAR = () => {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext)) {
      const ear = this.context.createAnalyser(), x = new Float32Array(ear.fftSize = 2048);
      connect.call(this, ear);
      window.heard = () => { ear.getFloatTimeDomainData(x); return x.reduce((m, v) => Math.max(m, Math.abs(v)), 0); };
    }
    return connect.call(this, to, ...rest);
  };
};
// Panic silences everything, what needs no key (drones, an arc's hiss) and the room's tail too, until the next key,
// which sounds again.
async function panic(tab) {
  const r = await tab.evaluate(async () => {
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const key = (type) => dispatchEvent(new KeyboardEvent(type, { code: 'KeyZ', key: 'z', bubbles: true }));
    const sounds = async () => { let most = 0; for (let i = 0; i < 60 && most < 1e-3; i++) { await wait(100); most = Math.max(most, window.heard?.() ?? 0); } return most >= 1e-3; };
    key('keydown');
    const first = await sounds();
    document.querySelector('#panic').click(); await wait(500);
    const left = window.heard?.() ?? 0;
    key('keyup'); key('keydown');
    const again = await sounds();
    key('keyup');
    return { first, left, again };
  });
  const f = [];
  if (!r.first) f.push('a key makes no sound');
  if (r.left > 1e-5) f.push(`half a second after Panic it still sounds (${(20 * Math.log10(r.left)).toFixed(0)} dB)`);
  if (r.first && !r.again) f.push('after Panic the next key makes no sound');
  return f;
}

// A view can be the only one on (a page opens with none): alone, the spectrum's lines still follow the note played,
// though the page may work them out as it draws another view (shared/views.js: before).
async function spectrumAlone(tab) {
  const same = await tab.evaluate(async () => {
    const view = document.querySelector('#spectrum')?.view;
    if (!view) return false;
    const card = view.cv.closest('.card'), cards = [...document.querySelectorAll('.forte-stage > .card')];
    document.querySelectorAll('.forte-view-toggles button').forEach((b, i) => { if ((b.getAttribute('aria-pressed') === 'true') !== (cards[i] === card)) b.click(); });
    await new Promise((r) => setTimeout(r, 300)); // what the views themselves change as they come and go
    // (a slow machine may take a second or two to work out a note before it sounds)
    const lines = () => JSON.stringify([view.f0, view.markers.map((m) => m.f)]), first = lines();
    for (const code of ['KeyY', 'KeyZ']) {
      const key = (type) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
      key('keydown');
      for (let i = 0; i < 50 && lines() === first; i++) await new Promise((r) => setTimeout(r, 100));
      key('keyup');
      if (lines() !== first) return false;
    }
    return true;
  });
  return same ? ['with no other view on, the spectrum’s lines don’t follow the note'] : [];
}

// How long one page view may take. A view takes half a minute or so, two at most on a machine
// loaded far past its cores; one that hangs (a call into a page whose renderer never answers waits for ever) fails by
// name, with the step it was at, and its context is closed so the other views carry on.
const VIEW_TIMEOUT = timeoutS * 1000;
const later = (ms) => new Promise((ok) => setTimeout(ok, ms).unref());

async function checkPage(browser, url, page, size) {
  const at = { step: 'opening a context', ctx: null }, t0 = performance.now();
  let timer;
  const hung = new Promise((ok) => { timer = setTimeout(() => ok('hung'), VIEW_TIMEOUT); });
  const view = viewPage(browser, url, page, size, at);
  try {
    const r = await Promise.race([view, hung]);
    if (r !== 'hung') return { ...r, ms: Math.round(performance.now() - t0) };
    view.catch(() => {}); // it fails once its context is closed below
    const { errors, wide, broken } = at, where = await Promise.race([stuckIn(at, url), later(15_000).then(() => 'the page doesn\'t answer the debugger')]);
    return { page: page || 'index', size: size.name, counts: null, errors: [...(errors ?? []), `timed out after ${VIEW_TIMEOUT / 1000} s while ${at.step} (${where})`],
      wide: [...(wide ?? [])], broken: [...(broken ?? [])], ms: Math.round(performance.now() - t0), timedOut: at.step };
  } finally {
    clearTimeout(timer);
    // closing a context whose renderer hangs can hang too: give it a while, then leave it
    if (at.ctx) await Promise.race([at.ctx.close().catch(() => {}), later(15_000)]);
  }
}

// Where a page that stopped answering is: the JavaScript it is running, paused by the debugger (which
// interrupts even a loop that never ends; it has to be attached before), or that it runs none.
async function stuckIn(at, url) {
  if (!at.debug) return 'no page yet';
  try {
    const paused = new Promise((ok) => at.debug.once('Debugger.paused', ok));
    await at.debug.send('Debugger.pause');
    const p = await Promise.race([paused, later(5_000).then(() => null)]);
    if (!p) return 'running no JavaScript';
    return `running ${p.callFrames.slice(0, 5).map((f) => `${f.functionName || '(anonymous)'} ${(f.url || at.scripts.get(f.location.scriptId) || '').replace(url, '')}:${f.location.lineNumber + 1}`).join(' < ')}`;
  } catch (e) { return `the debugger: ${e.message.split('\n')[0]}`; }
}

async function viewPage(browser, url, page, size, at) {
  const { name, ios, ...device } = size;
  const ctx = at.ctx = await browser.newContext({ ...device, deviceScaleFactor: 1 });
  if (ios) await ctx.addInitScript(() => { delete Navigator.prototype.requestMIDIAccess; });
  await ctx.addInitScript(HEAR);
  const tab = await ctx.newPage();
  at.debug = await ctx.newCDPSession(tab); // for stuckIn()
  at.scripts = new Map();
  at.debug.on('Debugger.scriptParsed', (e) => at.scripts.set(e.scriptId, e.url));
  await at.debug.send('Debugger.enable');
  await tab.route('**/*.m4a', async (route) => {
    const res = await route.fetch();
    await route.fulfill(res.ok() ? { status: 200, contentType: 'audio/wav', body: WAV } : { response: res });
  });
  const errors = at.errors = [], wide = at.wide = [], broken = at.broken = [];
  const step = (s) => { at.step = s; };
  tab.on('pageerror', (e) => errors.push(e.message));
  tab.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  tab.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url().replace(url, '')}`); });
  const sideways = async (state) => { const w = await tab.evaluate(WIDE); if (w > 0) wide.push(`${state} (+${w}px)`); };
  const click = async (sel) => {
    const el = tab.locator(sel).first();
    if (await el.isVisible().catch(() => false)) { await el.click(CLICK).catch(() => {}); await tab.waitForTimeout(250); return true; }
    return false;
  };
  try {
    step('loading the page');
    await opened(tab, tab.goto(url + page, QUIET));
    await tab.waitForTimeout(500);
    step('counting what the page shows');
    await sideways('loaded');
    const counts = await tab.evaluate(COUNT);
    await tab.evaluate(MAIN_VIEWS);
    await tab.waitForTimeout(150);
    step('reading the accessibility tree');
    if (name === 'desktop' || name === 'phone') broken.push(...await accessible(ctx, tab));
    step('checking the accessibility standard');
    if (name === 'desktop' || name === 'phone') broken.push(...await standard(tab, 'as it opens'));
    if (name === 'desktop') broken.push(...await tab.evaluate(LEGENDS));
    step('playing Listen');
    if (!page) broken.push(...await listen(tab));
    step('opening the instrument menu');
    if (await click('details.forte-switch > summary')) { step('measuring the open menu'); await sideways('menu open'); step('closing the menu'); await click('details.forte-switch > summary'); }
    step('opening Controls');
    // (on a phone the bar's button scrolls to the controls and back: at once here, as for anyone who asks
    // for less motion. A smooth scroll starts when the browser is ready, on a busy machine well after
    // the click, and then moved the page under the next step)
    await tab.emulateMedia({ reducedMotion: 'reduce' });
    broken.push(...await tab.evaluate(AT_ONCE));
    if (await click('.forte-controls-bar .forte-fold')) { await sideways('Controls folded, or on a phone in sight'); await tab.keyboard.press('Escape'); await click('.forte-controls-bar .forte-fold'); }
    await tab.emulateMedia({ reducedMotion: null });
    step('opening explanations');
    if (counts.info) broken.push(...await infoWindows(tab));
    step('showing every control');
    if (counts.controlLevels) broken.push(...await controlLevels(tab));
    step('turning the views off and on');
    if (await toggles(tab, broken)) { await tab.waitForTimeout(250); await sideways('every view on'); }
    step('changing how much the views say');
    if (counts.views) broken.push(...await viewLevels(tab));
    step('checking the accessibility standard with everything on');
    if ((name === 'desktop' || name === 'phone') && counts.views) {
      const level = (at) => tab.locator('.forte-view-levels button', { hasText: at }).click(CLICK);
      await level('Advanced'); broken.push(...await standard(tab, 'every control and view on')); await level('Basic');
    }
    step('reloading and folding');
    if (name === 'desktop' && counts.views) broken.push(...await remembered(tab));
    step('choosing a preset and folding the keys');
    if (counts.presets) broken.push(...await presetsAndKeys(tab));
    step('putting MIDI in the keys\' place');
    if (counts.midiPanel) broken.push(...await midiPanel(tab));
    step('starting audio');
    // no "Start audio" (it shows only for a MIDI keyboard before a click): a key starts it, and here its click does
    if (await tab.locator('#start').isVisible()) broken.push('"Start audio" shows with no MIDI keyboard plugged in');
    if (await tab.evaluate(() => { const b = document.querySelector('#start'); b?.click(); return !!b; })) {
      await tab.waitForTimeout(500); await sideways('audio started');
      // the latency beside the CPU readout, a dash until the engine's first CPU report (shared/latency.js)
      step('reading the latency');
      const ms = await tab.waitForFunction(() => document.querySelector('header #latency .forte-num')?.textContent.match(/\d+/)?.[0], null, { timeout: 8000 }).then((h) => h.jsonValue(), () => '');
      if (!/^\d+$/.test(ms)) broken.push('no latency beside the CPU readout once the audio plays (shared/latency.js)');
      // the Quality choice reaches the playing engine (shared/quality.js), and back
      step('changing Quality while audio plays');
      const q = await tab.evaluate(() => { const s = document.querySelector('#quality'); if (!s) return false; for (const v of ['low', 'medium', 'high']) { s.value = v; s.dispatchEvent(new Event('change')); } return true; });
      if (q) await tab.waitForTimeout(250);
    }
    step('pressing Panic');
    if (name === 'desktop' && counts.keys) broken.push(...await panic(tab));
    step('holding a key that plays nothing');
    if (counts.keys) broken.push(...await silentKey(tab));
    step('taking the guided tour');
    if ((name === 'desktop' || name === 'phone') && counts.tour) broken.push(...await guidedTour(tab));
    step('playing a song');
    step('dragging the views’ rings');
    if ((name === 'desktop' || name === 'phone') && counts.hands) broken.push(...await rings(tab));
    step('showing the spectrum alone');
    if (name === 'desktop' && counts.views) broken.push(...await spectrumAlone(tab));
    step('done');
    return { page: page || 'index', size: name, counts, errors, wide, broken };
  } catch (e) {
    return { page: page || 'index', size: name, counts: null, errors: [...errors, `${e.message.split('\n')[0]} (while ${at.step})`], wide, broken };
  }
}

// The swatches of the keys under the views have the colours the views are drawn in: shared/views.js reads
// them from the page itself, and the page's body may have another accent (shared/layout.css, data-world).
const LEGENDS = () => {
  const colour = (value) => { const e = document.createElement('i'); e.style.background = value; document.body.append(e); const c = getComputedStyle(e).backgroundColor; e.remove(); return c; };
  const page = getComputedStyle(document.documentElement), f = [];
  for (const i of document.querySelectorAll('.legend i')) {
    const name = i.getAttribute('style')?.match(/var\((--[\w-]+)\)/)?.[1];
    if (name && getComputedStyle(i).backgroundColor !== colour(page.getPropertyValue(name))) f.push(`the key “${i.parentElement.textContent.trim()}” is not in its line's colour`);
  }
  return f;
};

// The checks: what every instrument page must have, whatever else a change does to it.
function failures(r, instrument) {
  const f = [...r.errors.map((e) => `error: ${e}`), ...r.wide.map((w) => `scrolls sideways: ${w}`), ...r.broken];
  const c = r.counts;
  if (c && r.page === 'index' && c.listen !== LISTEN) f.push(`${c.listen} Listen buttons, not ${LISTEN} (one for each instrument with a demo, and for each in Start here)`);
  if (!c || !instrument) return f;
  if (!c.keys) f.push('no keys');
  if (!c.info) f.push('no ⓘ buttons');
  if (!c.defaultSettings) f.push('no "Default settings" among the presets');
  if (c.volume !== 1) f.push(`${c.volume} Volume controls in sight, not one`);
  if (!c.views) f.push('no toggles for the views');
  if (c.viewsOn) f.push(`the page opens with ${c.viewsOn} views on, not on its planet`);
  if (c.views && c.viewLevels !== 3) f.push(`the page opens with ${c.viewLevels} of the views' Minimal, Basic and Advanced`);
  if (!(c.mainControls > 1 && c.controlLevels === 3)) f.push(`the page opens on ${c.mainControls} controls (the volume and the descriptor's main), with ${c.controlLevels} of Minimal, Basic and Advanced`);
  if (!c.presetsMenu) f.push('no Presets menu on the controls\' bar');
  if (c.sharedGroups < 4) f.push(`${c.sharedGroups} of the groups every instrument has in their places among the Controls (Output first; Acoustics, Keyboard and Tuning last)`);
  if (c.controllerGroups) f.push(`${c.controllerGroups} of Expression and MPE and faders among the Controls, not in the MIDI panel`);
  const midi = !SIZES.find((s) => s.name === r.size)?.ios; // (iOS sizes: no Web MIDI)
  if (midi && !c.midiPanel) f.push('no MIDI panel, with Web MIDI');
  if (!midi && c.midiPanel) f.push('a MIDI panel, without Web MIDI');
  if (!c.quality) f.push('no Quality choice in the header');
  if (!c.tour) f.push('no Tour in the header (a guided tour: shared/tour.js)');
  return f;
}

async function run(root, label, pages = PAGES) {
  const { server, url } = await serve(root);
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const jobs = pages.flatMap((p) => SIZES.map((s) => [p, s]));
  const out = [], hung = [];
  const width = Math.min(jobs.length, Math.max(4, availableParallelism() * 2));
  // A view that hangs is opened once more, in a new context: on GitHub's runners about one view in
  // 400 stops answering at a step as plain as opening the instrument menu, a different page each run,
  // and none has in thousands of views elsewhere with the same Chromium. A page that hangs twice
  // fails; either way the hang is listed, with what the page was running.
  await Promise.all(Array.from({ length: width }, async () => {
    while (jobs.length) {
      const [p, s] = jobs.shift();
      let r = await checkPage(browser, url, p, s);
      if (r.timedOut) { hung.push(r); r = await checkPage(browser, url, p, s); }
      out.push(r);
    }
  }));
  // (a context left open by a view that hung can keep the browser from closing)
  await Promise.race([browser.close().catch(() => {}), later(30_000)]);
  server.close();
  const key = (r) => `${r.page} ${r.size}`;
  out.sort((a, b) => key(a).localeCompare(key(b)));
  const slowest = out.reduce((a, b) => (b.ms > a.ms ? b : a));
  if (label) console.log(`${label}: ${out.length} page views`);
  for (const r of hung) console.log(`HUNG  ${r.page} ${r.size}${label ? ` (${label.trim()})` : ''}: ${r.errors.at(-1)}; ${out.find((o) => o.page === r.page && o.size === r.size).timedOut ? 'hung again' : 'passed when opened again'}`);
  console.log(`  the slowest page view took ${(slowest.ms / 1000).toFixed(0)} s (${slowest.page} ${slowest.size})`);
  return out;
}

const t0 = performance.now();
const results = await run(ROOT);
let failed = 0;
for (const r of results) {
  const instrument = INSTRUMENTS.some((i) => `${i.id}/` === r.page) || r.page === 'docs/template/';
  const f = failures(r, instrument);
  if (f.length) { failed++; console.log(`FAIL  ${r.page} ${r.size}`); for (const l of f.slice(0, 8)) console.log(`      ${l}`); }
}
console.log(`${results.length - failed}/${results.length} page views passed (${PAGES.length} pages × ${SIZES.length} sizes${shardN > 1 ? `, shard ${shardK}/${shardN}` : ''}) in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
if (jsonOut) await writeFile(jsonOut, JSON.stringify(results, null, 1));

// The base's counts: from the files an earlier run on it wrote (those that are there), and for
// any page they don't have, such as one from a file not written yet, from opening the base's.
async function baseCounts() {
  const files = baseJson ? baseJson.split(',').filter(Boolean) : [];
  const saved = (await Promise.all(files.map((f) => readFile(f, 'utf8').then(JSON.parse, () => null)))).filter(Boolean).flat();
  const have = new Set(saved.map((r) => `${r.page} ${r.size}`));
  const missing = PAGES.filter((p) => SIZES.some((s) => !have.has(`${p || 'index'} ${s.name}`)));
  if (files.length) console.log(`\n${base}: ${PAGES.length - missing.length} pages' counts from its own run${missing.length ? `; opening ${missing.length} pages it has none for` : ''}`);
  if (!missing.length) return saved;
  const dir = await mkdtemp(join(tmpdir(), 'forte-base-'));
  execFileSync('git', ['-C', ROOT, 'worktree', 'add', '--detach', dir, base], { stdio: 'ignore' });
  try {
    return [...saved, ...await run(dir, `\n${base}`, missing)];
  } finally {
    execFileSync('git', ['-C', ROOT, 'worktree', 'remove', '--force', dir], { stdio: 'ignore' });
    await rm(dir, { recursive: true, force: true });
  }
}

if (base) {
  const before = new Map((await baseCounts()).map((r) => [`${r.page} ${r.size}`, r]));
  let differ = 0;
  for (const r of results) {
    const b = before.get(`${r.page} ${r.size}`);
    if (!b?.counts || !r.counts) continue;
    const d = Object.keys(r.counts).filter((k) => r.counts[k] !== b.counts[k]).map((k) => `${k} ${b.counts[k]} → ${r.counts[k]}`);
    if (d.length) { differ++; console.log(`DIFF  ${r.page} ${r.size}: ${d.join(', ')}`); }
  }
  console.log(differ ? `${differ} page views differ from ${base}` : `every page view counts the same as ${base}`);
}
process.exit(failed ? 1 : 0);
