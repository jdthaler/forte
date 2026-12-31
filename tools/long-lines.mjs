// long-lines.mjs — no new line of script runs past 160 characters (part of npm run lint).
// Usage: node tools/long-lines.mjs [base]     the lines added since the base (origin/main)
//
// Only the lines a change adds: the older code has thousands of longer ones, which are split as they are
// worked on. A line that only moved, or was indented anew, isn't an added one. A text (a hint, a message)
// counts for 20 characters at most, as breaking it up makes it no easier to read.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const MOST = 160;
const TEXT = 20;

/** A line's length with each text in it, '…', "…" or `…`, cut to its first characters. */
export const lengthOf = (line) => line.trimEnd().replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, (s) => s.slice(0, TEXT)).length;

/** The lines too long among those a diff (git diff -U0) adds: [{ file, line, length }]. */
export function tooLong(diff) {
  const lines = diff.split('\n'), moved = new Set(lines.filter((l) => /^-(?!-- )/.test(l)).map((l) => l.slice(1).trim()));
  const found = [];
  let file = '', at = 0;
  for (const l of lines) {
    if (l.startsWith('+++ ')) file = l.replace(/^\+\+\+ (?:b\/)?/, '');
    else if (l.startsWith('@@')) at = +/\+(\d+)/.exec(l)[1];
    else if (l.startsWith('+')) {
      const text = l.slice(1), length = lengthOf(text);
      if (length > MOST && !moved.has(text.trim())) found.push({ file, line: at, length });
      at++;
    }
  }
  return found;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const base = process.argv[2] ?? 'origin/main', scripts = ['--', '*.js', '*.mjs'];
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 2 ** 28, stdio: ['ignore', 'pipe', 'ignore'] });
  let from;
  try { from = git('merge-base', base, 'HEAD').trim(); } catch { console.log(`long lines: not checked (no ${base} here)`); process.exit(0); }
  // the files git doesn't know yet count whole
  const fresh = git('ls-files', '-z', '--others', '--exclude-standard', ...scripts).split('\0').filter(Boolean)
    .map((f) => `+++ b/${f}\n@@ +1 @@\n${readFileSync(f, 'utf8').split('\n').map((l) => `+${l}`).join('\n')}`);
  const found = tooLong([git('diff', '-U0', '--no-color', '--no-ext-diff', from, ...scripts), ...fresh].join('\n'));
  for (const { file, line, length } of found) console.log(`${file}:${line}  ${length} characters`);
  if (found.length) { console.log(`\n${found.length} new lines over ${MOST} characters (tools/long-lines.mjs): break them up`); process.exit(1); }
}
