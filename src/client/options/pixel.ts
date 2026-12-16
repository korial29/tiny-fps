// The pixel-art mode's switch (the user, 2026-12-16): the Options tab's checkbox and the P key flip
// it, the choice is kept for the next visit, and `?pixel=1` or `?pixel=0` forces it on or off for
// the visit (the perf harness does). The mode is the default since V3 (pixel-art plan, PR 8): a
// visit with no choice kept draws in pixel art, and a classic render chosen before is kept. It lives
// apart from render/pixel/ (a lazy chunk): the entry reads it, and the chunk loads only once the
// mode is on.
const STORE = 'tiny-fps:pixel';

/** The visit's `?pixel=` forced, '1' or '0'; anything else does not count. */
const forced = () => new URLSearchParams(globalThis.location?.search).get('pixel');
/** The choice of the last visit, '1' or '0'. Storage throws when blocked, or is absent: none then. */
const kept = () => {
  try {
    return localStorage.getItem(STORE);
  } catch {
    return null;
  }
};

/** The forced value first, then the kept one, else on: the default since V3. */
const first = () => {
  for (const v of [forced(), kept()]) {
    if (v === '1' || v === '0') {
      return v === '1';
    }
  }
  return true;
};

let on = first();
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
