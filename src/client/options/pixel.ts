// The render (the user, 2026-12-17): Classic, Pixel or Comic, the Options tab's Render list and the
// P key cycle it, the choice is kept for the next visit, and `?look=classic|pixel|comic` forces one
// for the visit; `?pixel=1` or `?pixel=0` forces Pixel or Classic (the perf and shot harnesses).
// Pixel is the default since V3 (pixel-art plan, PR 8): a visit with no choice kept draws in pixel
// art; the switch kept before the list (`tiny-fps:pixel`, 1 or 0) reads as Pixel or Classic. Comic
// draws through the pixel mode's pipeline at its grain (render/pixel/comic.ts): pixelOn() holds for
// both. It lives apart from render/pixel/ (a lazy chunk): the entry reads it, and the chunk loads
// only once a mode that needs it is on.
export const LOOKS = ['classic', 'pixel', 'comic'] as const;
export type Look = (typeof LOOKS)[number];
/** The names the Options tab and the controls give them, in LOOKS' order. */
export const LOOK_NAMES: Record<Look, string> = {
  classic: 'Classic',
  pixel: 'Pixel',
  comic: 'Comic',
};
const STORE = 'tiny-fps:look';
/** The pixel switch kept before the Render list: '1' Pixel, '0' Classic. */
const OLD_STORE = 'tiny-fps:pixel';

const isLook = (v: string | null): v is Look => (LOOKS as readonly (string | null)[]).includes(v);
const old = (v: string | null): Look | undefined =>
  v === '1' ? 'pixel' : v === '0' ? 'classic' : undefined;
/** Storage throws when blocked, or is absent: none then. */
const stored = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

/** The visit's forced look (?look=, else ?pixel=), then the kept one (or the old switch's), else Pixel. */
const first = (): Look => {
  const q = new URLSearchParams(globalThis.location?.search);
  const kept = stored(STORE);
  const v = q.get('look');
  return (
    (isLook(v) ? v : undefined) ??
    old(q.get('pixel')) ??
    (isLook(kept) ? kept : undefined) ??
    old(stored(OLD_STORE)) ??
    'pixel'
  );
};

let current = first();
const watchers = new Set<(look: Look) => void>();

/** The render drawn. */
export const look = () => current;

/** Whether the pixel mode's pipeline draws: Pixel or Comic. */
export const pixelOn = () => current !== 'classic';

/** Whether the comic look is on. */
export const comicOn = () => current === 'comic';

/** Sets the render, keeps the choice and tells the watchers; a name not in LOOKS is ignored. */
export const setLook = (next: Look) => {
  if (!isLook(next)) {
    return;
  }
  current = next;
  try {
    localStorage.setItem(STORE, next);
    localStorage.removeItem(OLD_STORE);
  } catch {
    // Not kept.
  }
  watchers.forEach(w => w(next));
};

/** The P key: the next render in LOOKS' order, round from Comic to Classic. */
export const nextLook = () => setLook(LOOKS[(LOOKS.indexOf(current) + 1) % LOOKS.length]);

/** Calls `watch` on every change; returns the way to stop. */
export const onLook = (watch: (look: Look) => void) => {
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
 * The grain a new player gets: Fine (the user, 2026-12-17: "pixel display Fine by default"), in
 * spite of its GPU cost up close; PIXEL_SIZE stays Auto's safe grain before it has measured.
 */
export const PIXEL_DEFAULT = 1;
/**
 * The Options tab's choice: one of PIXEL_SIZES, or AUTO (the user, 2026-12-16: "detect the
 * machine's power and set the right option"): the finest grain the GPU holds, which the pixel mode
 * measures in a match (render/pixel/auto.ts) and keeps under AUTO_STORE; Coarse until it has.
 * Not the default (PIXEL_DEFAULT is); Auto stays an option.
 */
export const AUTO = 'auto';
export type Grain = number | typeof AUTO;
const SIZE_STORE = 'tiny-fps:pixel-size';
const AUTO_STORE = 'tiny-fps:pixel-auto';
const known = (v: string | null) => PIXEL_SIZES.find(([s]) => `${s}` === v)?.[0];
const keep = (key: string, v: string) => {
  try {
    localStorage.setItem(key, v);
  } catch {
    // Not kept.
  }
};

let choice: Grain = (() => {
  const kept = stored(SIZE_STORE);
  return (
    known(new URLSearchParams(globalThis.location?.search).get('art')) ??
    (kept === AUTO ? AUTO : known(kept)) ??
    PIXEL_DEFAULT
  );
})();
/** The Auto grain found so far, kept from visit to visit; none before the first measure. */
let found = known(stored(AUTO_STORE));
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
