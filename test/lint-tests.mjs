// The linter's own check of new lines (tools/long-lines.mjs). Run: node test/lint-tests.mjs

import assert from 'node:assert/strict';
import { MOST, lengthOf, tooLong } from '../tools/long-lines.mjs';
import { test, done } from './suite.mjs';

const code = (n) => 'x'.repeat(n);

test('a line counts its code, and 20 characters at most of each text', () => {
  assert.equal(lengthOf(code(90)), 90);
  assert.equal(lengthOf(`hint: '${code(400)}', def: 1`), 'hint: '.length + 20 + ', def: 1'.length);
  assert.equal(lengthOf("say('it\\'s', \"a\", `b`)"), "say('it\\'s', \"a\", `b`)".length);
});

test('a diff’s added lines are checked, each where it stands now', () => {
  const diff = ['--- a/a.js', '+++ b/a.js', '@@ -3 +3,2 @@', '-old', '+short', `+${code(MOST + 1)}`, '@@ -9,0 +11 @@', `+${code(MOST)}`,
    '--- /dev/null', '+++ b/b/c.mjs', '@@ -0,0 +1 @@', `+${code(500)}`].join('\n');
  assert.deepEqual(tooLong(diff), [{ file: 'a.js', line: 4, length: MOST + 1 }, { file: 'b/c.mjs', line: 1, length: 500 }]);
});

test('a long line that was there, moved or indented anew, is let be', () => {
  const diff = ['--- a/a.js', '+++ /dev/null', '@@ -1 +0,0 @@', `-  ${code(300)}`, '--- a/b.js', '+++ b/b.js', '@@ -0,0 +7 @@', `+${code(300)}`].join('\n');
  assert.deepEqual(tooLong(diff), []);
});

await done();
