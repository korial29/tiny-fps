// The pixel-art mode's switch and grain (the user, 2026-12-16): the Options tab's checkbox and the P key flip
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

/**
 * The pixel-art mode's grain (the user, 2026-12-16): CSS pixels to an art pixel, along each side,
 * one of PIXEL_SIZES, the Options tab's choice kept for the next visit; `?art=` forces one for the
 * visit. Each is a whole number of device pixels on a 2x screen (2, 3 and 4): another (0.75) gives
 * art pixels of two sizes, which crawl as the view turns. Coarse is the safe grain (PIXEL_SIZE): Fine read
 * a foe at 70 m as a figure, not a blob, but cost +15 ms of GPU up close on Landfall and
 * Seraphfall (20 ms a frame against 5, measured 2026-12-16); the user kept Coarse and left the
 * finer grains as options, named heavier.
 */
export const PIXEL_SIZES: readonly (readonly [size: number, name: string])[] = [
  [2, 'Coarse'],
  [1.5, 'Medium (heavier)'],
  [1, 'Fine (much heavier)'],
];
export const PIXEL_SIZE = 2;
/**
 * The Options tab's choice: one of PIXEL_SIZES, or AUTO (the default since 2026-12-16, the user:
 * "detect the machine's power and set the right option"): the finest grain the GPU holds, which
 * the pixel mode measures in a match (render/pixel/auto.ts) and keeps under AUTO_STORE. Coarse until
 * it has.
 */
export const AUTO = 'auto';
export type Grain = number | typeof AUTO;
const SIZE_STORE = 'tiny-fps:pixel-size';
const AUTO_STORE = 'tiny-fps:pixel-auto';
const known = (v: string | null) => PIXEL_SIZES.find(([s]) => `${s}` === v)?.[0];
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const keep = (key: string, v: string) => {
  try {
    localStorage.setItem(key, v);
  } catch {
    // Not kept.
  }
};

let choice: Grain = (() => {
  const kept = read(SIZE_STORE);
  return (
    known(new URLSearchParams(globalThis.location?.search).get('art')) ??
    (kept === AUTO ? AUTO : known(kept)) ??
    AUTO
  );
})();
/** The Auto grain found so far, kept from visit to visit; none before the first measure. */
let found = known(read(AUTO_STORE));
/** The grain drawn: the choice, or Auto's as it stood at the match's start (armPixelSize()). */
let size = typeof choice === 'number' ? choice : (found ?? PIXEL_SIZE);
const sizeWatchers = new Set<(size: number) => void>();

const apply = (next: number) => {
  size = next;
  sizeWatchers.forEach(w => w(next));
};

/** CSS pixels to an art pixel in the mode, one of PIXEL_SIZES. */
export const pixelSize = () => size;

/** The Options tab's choice: a size or AUTO. */
export const pixelChoice = (): Grain => choice;

/** The grain Auto has found, none before its first measure. */
export const autoSize = () => found;

/**
 * Sets the choice (one of PIXEL_SIZES or AUTO; another is ignored), keeps it, and draws at it from
 * the next frame: a size as it is, Auto at what it has found.
 */
export const setPixelSize = (next: Grain) => {
  if (next !== AUTO && known(`${next}`) === undefined) {
    return;
  }
  choice = next;
  keep(SIZE_STORE, `${next}`);
  apply(next === AUTO ? (found ?? PIXEL_SIZE) : next);
};

/**
 * What Auto has measured (render/pixel/auto.ts): kept, and drawn from the next match on
 * (armPixelSize()), never in the middle of one (the user, 2026-12-16).
 */
export const setAutoSize = (next: number) => {
  if (known(`${next}`) !== undefined) {
    found = next;
    keep(AUTO_STORE, `${next}`);
    // The size drawn stays; the menu names the new finding.
    sizeWatchers.forEach(w => w(size));
  }
};

/** At a match's start: Auto's latest finding becomes the grain drawn. */
export const armPixelSize = () => {
  if (choice === AUTO && size !== (found ?? PIXEL_SIZE)) {
    apply(found ?? PIXEL_SIZE);
  }
};

/** Calls `watch` on every change of the grain drawn; returns the way to stop. */
export const onPixelSize = (watch: (size: number) => void) => {
  sizeWatchers.add(watch);
  return () => void sizeWatchers.delete(watch);
};
