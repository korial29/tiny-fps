import { MAX_PIXELS } from '../render/constants';

// The render (the user, 2026-12-17): Classic or Pixel, the Options tab's Render list and the
// P key switch it, the choice is kept for the next visit, and `?look=classic|pixel` forces one
// for the visit; `?pixel=1` or `?pixel=0` forces Pixel or Classic (the perf and shot harnesses).
// The Comic look was deleted (the user, 2026-12-18: only the pixel mode is improved from here, in
// three qualities); `?look=comic` and a kept 'comic' read as Pixel.
// Pixel is the default since V3 (pixel-art plan, PR 8): a visit with no choice kept draws in pixel
// art; the switch kept before the list (`tiny-fps:pixel`, 1 or 0) reads as Pixel or Classic. It
// lives apart from render/pixel/ (a lazy chunk): the entry reads it, and the chunk loads only once
// a mode that needs it is on.
export const LOOKS = ['classic', 'pixel'] as const;
export type Look = (typeof LOOKS)[number];
/** The names the Options tab and the controls give them, in LOOKS' order. */
export const LOOK_NAMES: Record<Look, string> = {
  classic: 'Classic',
  pixel: 'Pixel',
};
const STORE = 'tiny-fps:look';
/** The pixel switch kept before the Render list: '1' Pixel, '0' Classic. */
const OLD_STORE = 'tiny-fps:pixel';

const isLook = (v: string | null): v is Look => (LOOKS as readonly (string | null)[]).includes(v);
/** A look read from a URL or the store: 'comic' (gone) reads as Pixel; none for another. */
const read = (v: string | null): Look | undefined =>
  v === 'comic' ? 'pixel' : isLook(v) ? v : undefined;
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
  return read(v) ?? old(q.get('pixel')) ?? read(kept) ?? old(stored(OLD_STORE)) ?? 'pixel';
};

let current = first();
const watchers = new Set<(look: Look) => void>();

/** The render drawn. */
export const look = () => current;

/** Whether the pixel mode's pipeline draws. */
export const pixelOn = () => current === 'pixel';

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

/** The P key: the next render in LOOKS' order, round from Pixel to Classic. */
export const nextLook = () => setLook(LOOKS[(LOOKS.indexOf(current) + 1) % LOOKS.length]);

/** Calls `watch` on every change; returns the way to stop. */
export const onLook = (watch: (look: Look) => void) => {
  watchers.add(watch);
  return () => void watchers.delete(watch);
};

/**
 * Ultra's value in PIXEL_SIZES (the user, 2026-12-28: a sharper picture, not a stronger pixel-art
 * look): an art pixel to a device pixel, whatever the screen's ratio (render/pixel/size.ts native()).
 */
export const NATIVE = 0;

/**
 * The pixel-art mode's quality (the user, 2026-12-18): CSS pixels to an art pixel, along each side,
 * one of PIXEL_SIZES: Low, Medium, High or Ultra, the Options tab's "Quality" kept for the next visit;
 * `?art=` forces one for the visit. The Comic look and the Auto grain (a measure of the GPU that
 * picked a grain per map) are gone: the player picks, and High is the default. Each is a whole
 * number of device pixels on a 2x screen (4, 3 and 2): another gives art pixels of two sizes,
 * which crawl as the view turns. Fine (now High) costs +15 ms of GPU up close on Landfall and
 * Seraphfall (20 ms a frame against 5, measured 2026-12-16), which is why Low and Medium exist; the
 * user chose it as the default (2026-12-17: "pixel display Fine by default").
 * Ultra (2026-12-28) is the screen's own resolution, for a GPU that can: four times High's pixels
 * on a 2x screen.
 */
export const PIXEL_SIZES: readonly (readonly [size: number, name: string])[] = [
  [2, 'Low'],
  [1.5, 'Medium'],
  [1, 'High'],
  [NATIVE, 'Ultra'],
];
/**
 * Whether Ultra draws a sharper picture than High in a window of w x h CSS pixels at the pixel ratio
 * `dpr`: more device pixels than CSS ones, or a window over MAX_PIXELS, whose canvas High leaves
 * under the screen's. Elsewhere (a 1x screen up to 1080p) High is native already: Ultra draws as
 * High and the menu does not offer it, but the choice stays kept for the next screen.
 */
export const sharper = (w: number, h: number, dpr: number) => dpr > 1 || w * h > MAX_PIXELS;
/** The grain a new player gets: High. */
export const PIXEL_DEFAULT = 1;
const SIZE_STORE = 'tiny-fps:pixel-size';
/** The keys of the Auto grain, gone since 2026-12-18: dropped once on load. */
const OLD_AUTO_STORES = ['tiny-fps:pixel-auto-maps', 'tiny-fps:pixel-auto'];
const known = (v: string | null) => PIXEL_SIZES.find(([s]) => `${s}` === v)?.[0];

try {
  OLD_AUTO_STORES.forEach(key => localStorage.removeItem(key));
} catch {
  // Storage blocked or absent.
}

/** The grain drawn: ?art=, else the kept one, else High (a kept 'auto' or unknown value included). */
let size: number =
  known(new URLSearchParams(globalThis.location?.search).get('art')) ??
  known(stored(SIZE_STORE)) ??
  PIXEL_DEFAULT;
const sizeWatchers = new Set<(size: number) => void>();

/** CSS pixels to an art pixel in the mode, one of PIXEL_SIZES (NATIVE, 0, for Ultra). */
export const pixelSize = () => size;

/** Sets the grain (one of PIXEL_SIZES; another is ignored), keeps it, and draws at it from the next frame. */
export const setPixelSize = (next: number) => {
  if (known(`${next}`) === undefined) {
    return;
  }
  size = next;
  try {
    localStorage.setItem(SIZE_STORE, `${next}`);
  } catch {
    // Not kept.
  }
  sizeWatchers.forEach(w => w(next));
};

/** Calls `watch` on every change of the grain drawn; returns the way to stop. */
export const onPixelSize = (watch: (size: number) => void) => {
  sizeWatchers.add(watch);
  return () => void sizeWatchers.delete(watch);
};
