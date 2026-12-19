// apostrophes.mjs — what a player reads uses typeset quotes, ’ and ‘, never the straight one ('):
// the labels, hints and presets, the registry's lines, the tours, the pages' own text, the plugin
// window's. (How it works is typeset as it is shown: shared/markdown.js.) This finds a straight
// quote in the string literals of the site's JavaScript and in its pages' text, and with --fix
// typesets it by the rules of typesetQuotes() in shared/markdown.js, whose feet and primes (the
// organ's 8' drawbar, κ') stay; code, comments and regular expressions are left alone.
//
// Usage: node tools/apostrophes.mjs [--fix] [file ...]
//        (no files: every page's JavaScript and HTML, shared/ and native/plugin/editor.html)
// test/site-tests.mjs fails on any it finds.

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { typesetQuotes } from '../shared/markdown.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['node_modules', 'test', 'tools', 'native', 'examples', 'docs', 'changes', 'plugins', 'experiments', 'build']);

// The spans of a script's string literals and template chunks: [start, end, quote].
export function literals(src) {
  const out = [], stack = [];
  let i = 0, prev = '';
  const n = src.length;
  const regexCan = () => /(^|[(,=:[!&|?{};+\-*%<>~^]|\breturn|\btypeof)\s*$/.test(prev);
  const template = () => { // from i, inside a template: its text up to ` or ${
    const s = i;
    while (i < n && src[i] !== '`' && !(src[i] === '$' && src[i + 1] === '{')) i += src[i] === '\\' ? 2 : 1;
    out.push([s, i, '`']);
    if (src[i] === '`') { i++; prev = '`'; } else { stack.push('${'); i += 2; prev = '{'; }
  };
  while (i < n) {
    const c = src[i];
    if (stack.length && c === '}' && stack.at(-1) === '${') { stack.pop(); i++; template(); continue; }
    if (stack.length && c === '{') { stack.push('{'); i++; prev = '{'; continue; }
    if (stack.length && c === '}' && stack.at(-1) === '{') { stack.pop(); i++; prev = '}'; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    if (c === "'" || c === '"') {
      const s = ++i;
      while (i < n && src[i] !== c && src[i] !== '\n') i += src[i] === '\\' ? 2 : 1;
      out.push([s, i, c]); i++; prev = c; continue;
    }
    if (c === '`') { i++; template(); continue; }
    if (c === '/' && regexCan()) {
      let cls = false;
      for (i++; i < n && src[i] !== '\n'; i++) {
        if (src[i] === '\\') { i++; continue; }
        if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; else if (src[i] === '/' && !cls) break;
      }
      i++;
      while (/[a-z]/.test(src[i] ?? '')) i++;
      prev = 'x'; continue;
    }
    prev = (prev + c).slice(-16);
    i++;
  }
  return out;
}

// A literal's text, typeset as shared/markdown.js typesets How it works (an escaped \' too); a
// template's chunk after a ${…} follows a word.
const unescape = (raw) => raw.replace(/\\'/g, "'");
const marks = (t) => t.split("'").length - 1;
const typesetIn = (raw, quote, glued) => {
  const t = typesetQuotes(unescape(raw), glued);
  return quote === "'" ? t.replace(/'/g, "\\'") : t;
};
const strayIn = (raw, glued) => { const t = unescape(raw); return marks(t) - marks(typesetQuotes(t, glued)); };

function fixScript(src) {
  let out = '', at = 0, found = 0;
  for (const [s, e, q] of literals(src)) {
    const raw = src.slice(s, e), glued = q === '`' && src[s - 1] === '}', k = strayIn(raw, glued);
    if (!k) continue;
    found += k;
    out += src.slice(at, s) + typesetIn(raw, q, glued);
    at = e;
  }
  return { text: out + src.slice(at), found };
}

// HTML: the inline scripts as scripts; the rest, text and attribute values, as text (no attribute
// here is in single quotes); styles left alone.
function fixHtml(src) {
  let found = 0;
  const text = src.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)|(<style\b[^>]*>[\s\S]*?<\/style>)|([^<]+|<[^>]*>)/g, (all, open, body, close, style, rest) => {
    if (open) { const r = fixScript(body); found += r.found; return open + r.text + close; }
    if (style) return style;
    const t = typesetQuotes(rest), k = marks(rest) - marks(t);
    found += k;
    return t;
  });
  return { text, found };
}

export function fix(file, src) {
  return /\.html$/.test(file) ? fixHtml(src) : fixScript(src);
}

function* walk(d) {
  for (const name of readdirSync(d)) {
    if (SKIP.has(name) || name.startsWith('.')) continue;
    const p = join(d, name), st = statSync(p);
    if (st.isDirectory()) yield* walk(p);
    else if (/\.(m?js|html)$/.test(name)) yield p;
  }
}
export const siteFiles = () => [...walk(ROOT), join(ROOT, 'native/plugin/editor.html')];

// Every straight apostrophe a player would read: [{ file, count }].
export function strays(files = siteFiles()) {
  const out = [];
  for (const f of files) {
    const { found } = fix(f, readFileSync(f, 'utf8'));
    if (found) out.push({ file: relative(ROOT, f), count: found });
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), write = args[0] === '--fix';
  const files = (write ? args.slice(1) : args).map((f) => join(process.cwd(), f));
  let total = 0;
  for (const f of files.length ? files : siteFiles()) {
    const src = readFileSync(f, 'utf8'), { text, found } = fix(f, src);
    if (!found) continue;
    total += found;
    console.log(`${relative(ROOT, f)}: ${found}`);
    if (write) writeFileSync(f, text);
  }
  console.log(total ? `${total} straight apostrophe${total > 1 ? 's' : ''}${write ? ' typeset' : ': node tools/apostrophes.mjs --fix'}` : 'none');
  if (total && !write) process.exitCode = 1;
}
