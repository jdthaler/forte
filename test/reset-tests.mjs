// The front page's Reload and reset (shared/reset.js): what it clears and what it leaves, and the
// files it fetches where there is no offline copy. tools/check-offline.mjs presses the button itself.
// Run: node test/reset-tests.mjs

import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { INSTRUMENTS } from '../shared/registry.js';
import { savedPresets, clearSettings, siteFiles, newest } from '../shared/reset.js';
import { filesIn } from '../tools/offline.mjs';

let failures = 0;
function test(name, fn) {
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const R = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, R), 'utf8');

// a browser's storage, its keys in the order they were set
class Store extends Map {
  get length() { return this.size; }
  key(i) { return [...this.keys()][i] ?? null; }
  getItem(k) { return super.get(k) ?? null; }
  removeItem(k) { super.delete(k); }
}
const mine = JSON.stringify([{ name: 'Glassy', values: {} }, { name: 'Dark hall', values: {} }]);
const browser = () => new Store([
  ['forte/piano/params/v1', '{}'], ['forte/piano/params/v1/unsure', '1'], ['forte/piano/presets/v1', mine], ['forte/organ/presets/v1', '[]'],
  ['forte/gongs/presets/v1', 'not JSON'], ['forte/midi/v1', '1'], ['forte.quality', 'low'], ['forte.motion', 'off'], ['forte/offline', 'on'], ['somebody-else', 'theirs'],
]);

console.log('what is cleared');
test('every setting goes but the player\'s own presets, the offline switch and what isn\'t Forte\'s', () => {
  const local = browser(), session = new Store([['forte/latency-warned', '1']]);
  clearSettings({ stores: [local, session] });
  assert.deepEqual([...local.keys()], ['forte/piano/presets/v1', 'forte/organ/presets/v1', 'forte/gongs/presets/v1', 'forte/offline', 'somebody-else']);
  assert.equal(local.getItem('forte/piano/presets/v1'), mine);
  assert.equal(session.size, 0);
});
test('the player\'s own presets go too when they are asked to', () => {
  const local = browser();
  clearSettings({ presets: true, stores: [local] });
  assert.deepEqual([...local.keys()], ['forte/offline', 'somebody-else']);
});
test('the presets it names first are the player\'s own, by instrument', () => {
  assert.deepEqual(savedPresets(browser()), [{ instrument: 'piano', names: ['Glassy', 'Dark hall'] }]);
});

// Every key a page keeps something under, from the code: setItem's first argument, or what the name there stands for
test('every key a page keeps a setting under is one the reset finds', () => {
  const code = [...readdirSync(new URL('shared/', R)).filter((f) => f.endsWith('.js')).map((f) => `shared/${f}`), 'landing.js',
    ...INSTRUMENTS.filter((i) => i.ready && existsSync(new URL(`${i.id}/src/`, R))).flatMap((i) => readdirSync(new URL(`${i.id}/src/`, R)).filter((f) => f.endsWith('.js')).map((f) => `${i.id}/src/${f}`))];
  let seen = 0;
  for (const f of code) {
    const s = read(f);
    for (const [, literal, name] of s.matchAll(/(?:local|session)Storage\.setItem\((?:(['"`][^'"`]*['"`])|([\w$]+)),/g)) {
      if (f === 'shared/tour.js') continue; // (it puts back keys it found there)
      const value = (n) => s.match(new RegExp(`(?:const|let|,)\\s*${n} = ([^;,]+)`))?.[1] ?? '';
      let key = literal ?? value(name);
      key = key.replace(/^`\$\{([\w$]+)\}/, (_, n) => value(n)); // (one key made from another)
      assert.match(key, /^(['"`]forte[/.]|paramsStore\()/, `${f}: ${name ?? literal} is ${key || 'unknown'}`);
      seen++;
    }
  }
  assert.ok(seen > 20, `${seen} keys`);
});

console.log('the files');
test('without an offline copy, it fetches the site\'s files as the pages ask for them', () => {
  const sw = read('sw.js'), files = siteFiles(sw), listed = Object.keys(filesIn(sw));
  assert.equal(files.length, listed.length);
  for (const f of ['', 'piano/', 'credits/', '404.html', 'shared/boot.js', 'landing.js']) assert.ok(files.includes(f), f || 'the front page');
});

// newest() on a site of three files, each answering with the status given it (404 when none is)
const fetched = async (status) => {
  const root = new URL('../', import.meta.url).href, asked = [], real = globalThis.fetch;
  globalThis.window = {};
  globalThis.fetch = async (url) => {
    const f = String(url).slice(root.length);
    asked.push(f);
    return new Response(f === 'sw.js' ? "  \"index.html\": '0a',\n  \"landing.js\": '0b',\n  \"shared/boot.js\": '0c',\n" : 'x', { status: status[f] ?? 404 });
  };
  try { await newest(); return { asked }; } catch (e) { return { asked, error: e.message }; } finally { globalThis.fetch = real; delete globalThis.window; }
};
const whole = { 'sw.js': 200, '': 200, 'landing.js': 200, 'shared/boot.js': 200 };
const got = await fetched(whole), broken = await fetched({ ...whole, 'shared/boot.js': 503 }), none = await fetched({ ...whole, 'sw.js': 500 });
test('it fetches each file of the newest release', () => {
  assert.equal(got.error, undefined);
  assert.deepEqual(got.asked.sort(), ['', 'landing.js', 'shared/boot.js', 'sw.js']);
});
test('a file the server doesn\'t give stops it, so nothing is cleared', () => {
  assert.match(broken.error ?? '', /shared\/boot\.js: HTTP 503/);
  assert.match(none.error ?? '', /sw\.js: HTTP 500/);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
