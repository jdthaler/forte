// guard.js — used by every AudioWorklet wrapper. A thrown error or a NaN must not
// silence the page for good (a NaN would also lodge in the room reverb and limiter
// downstream): zero the block, start the engine afresh at the same settings (`fresh`, at most
// once a second: whatever of the failed one's state went bad is gone with it; between, or with
// no `fresh`, stop its voices), and tell the page (at most once a second), with failed: true,
// so that it stops keeping these settings (shared/shell.js).

const now = () => (globalThis.performance?.now ? globalThis.performance.now() : Date.now());

export function runGuarded(proc, L, R, n, stopAll, fresh) {
  try { proc.engine.process(L, R, n); } catch (err) { return fail(proc, L, R, stopAll, fresh, `Audio engine error: ${err.message}`); }
  for (let i = 0; i < n; i++) if (!Number.isFinite(L[i] + R[i])) return fail(proc, L, R, stopAll, fresh, 'The model went numerically unstable at these settings; its notes were stopped.');
}

function fail(proc, L, R, stopAll, fresh, message) {
  L.fill(0); R.fill(0);
  const t = now();
  let renewed = false;
  if (fresh && !(t - (proc.lastFresh ?? -Infinity) < 1000)) { proc.lastFresh = t; try { fresh(); renewed = true; } catch { /* the old one stays */ } }
  if (!renewed) try { stopAll(); } catch { /* keep going */ }
  if (!(t - (proc.lastFail ?? -Infinity) < 1000)) { proc.lastFail = t; proc.port.postMessage({ type: 'error', message, failed: true }); }
}
