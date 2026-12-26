// tine.js — the page's small helpers for the tine piano: the key range, note names and the
// tone bar's drawn shape. The mechanics (the tine's finite elements, the coupled tine, tone bar
// and block, the pickup) are the C++ in native/instruments/tines, run here as WebAssembly
// (tines-wasm.js).

export const KEY_LO = 28, KEY_HI = 100; // the Mark I's 73 keys, E1–E7
export const KEY_MIN = 21, KEY_MAX = 108; // what it plays: the 88-key Mark I and II's A0–C8
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const noteName = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);

// The bar turning stiffly on its thin neck, normalised to unit modal mass as the model's
// (∫ φ² dx = 1 over a bar of length 1), for drawing it.
export const barShape = (xi) => Math.sqrt(3) * xi;
