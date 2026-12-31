// toast.js — a line over the keys that says what just happened, and goes by itself (#toast).

let toastTimer = 0;
// a note over the keys; with an action ([label, run]), a button that does it, and longer to reach
export function toast(msg, action, ms = action ? 9000 : 3500) {
  const t = globalThis.document?.querySelector('#toast'); // (none in Node, where the tools import this)
  if (!t) return;
  t.textContent = msg; t.hidden = false;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toast-action'; b.textContent = action[0];
    b.addEventListener('click', () => { t.hidden = true; action[1](); });
    t.append(' ', b);
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}
