// The pixel-art mode's switch (the user, 2026-12-16): the Options tab's checkbox and the P key flip
// it, the choice is kept for the next visit, and `?pixel=1` still forces it on. It lives apart from
// render/pixel/ (a lazy chunk): the entry reads it, and the chunk loads only once the mode is on.
const STORE = 'tiny-fps:pixel';

const forced = () => new URLSearchParams(globalThis.location?.search).get('pixel') === '1';
/** The choice of the last visit. Storage throws when blocked, or is absent: off then. */
const kept = () => {
  try {
    return localStorage.getItem(STORE) == '1';
  } catch {
    return false;
  }
};

let on = forced() || kept();
const watchers = new Set<(on: boolean) => void>();

/** Whether the pixel-art mode is on. */
export const pixelOn = () => on;

/** Turns the mode on or off, keeps the choice and tells the watchers. */
export const setPixel = (next: boolean) => {
  on = next;
  try {
    localStorage.setItem(STORE, next ? '1' : '0');
  } catch {
    // Not kept.
  }
  watchers.forEach(w => w(next));
};

/** Calls `watch` on every change; returns the way to stop. */
export const onPixel = (watch: (on: boolean) => void) => {
  watchers.add(watch);
  return () => void watchers.delete(watch);
};
