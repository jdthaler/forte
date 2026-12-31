// suite.mjs — what every suite (test/*-tests.mjs) runs its tests with.
//
//   import { test, done } from './suite.mjs';
//   test('what holds', () => { assert.ok(…); });    (await it when it is async)
//   await done();                                    the last line: the verdict, and the exit code
//
// With CI set, as on GitHub, a test of speed is skipped: its budget is set on a desktop machine, and
// shared runners are slower and noisier. It is one by its name, which begins with CPU, or has “real
// time” or “costlier” in it.

const TIMING = /^CPU|real[- ]time|costlier/;

let failures = 0, over = false;
const running = [];

const passed = (name, t0) => {
  const s = (performance.now() - t0) / 1000;
  console.log('  ok  ', s < 1 ? name : `${name} (${s.toFixed(1)} s)`);
};
const failed = (name, e) => {
  failures++;
  console.log('  FAIL', name, '\n       ', String(e?.message ?? e).replace(/\n/g, '\n        '));
};

/** Runs one test and says how it went; a promise when the test is async. The suite goes on after a failure. */
export function test(name, fn) {
  if (process.env.CI && TIMING.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return undefined; }
  const t0 = performance.now();
  try {
    const r = fn();
    if (typeof r?.then !== 'function') { passed(name, t0); return undefined; }
    const p = r.then(() => passed(name, t0), (e) => failed(name, e));
    running.push(p);
    return p;
  } catch (e) { failed(name, e); return undefined; }
}

/** Waits for any async test still running, says how the suite went and ends it. */
export async function done() {
  await Promise.all(running);
  over = true;
  const verdict = failures ? `\n${failures} FAILED\n` : '\nall passed\n';
  await new Promise((written) => { process.stdout.write(verdict, written); }); // (exit would cut off what a pipe hasn't taken yet)
  process.exit(failures ? 1 : 0);
}

// A suite that stops short of done() hasn't passed.
process.on('exit', (code) => {
  if (over || code) return;
  console.log('  FAIL the suite ended without done()');
  process.exitCode = 1;
});
