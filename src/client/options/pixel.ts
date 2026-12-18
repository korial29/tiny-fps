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
 * spite of its GPU cost up close. Since 2026-12-18 it is the grain Auto (the default choice) starts
 * each map in and comes back to; PIXEL_SIZE, the coarsest, is where it stops stepping down.
 */
export const PIXEL_DEFAULT = 1;
/**
 * The Options tab's choice: one of PIXEL_SIZES, or AUTO (the user, 2026-12-16: "detect the
 * machine's power and set the right option"): the finest grain the GPU holds, which the pixel mode
 * measures in a match (render/pixel/auto.ts).
 * Per map since 2026-12-18 (the user agreed): Fine costs 20-22 ms of GPU at Landfall's high views
 * on an M-series Mac, while Highline and Tranquility hold 60 frames a second in it. Auto draws a map
 * in Fine (PIXEL_DEFAULT, the reference look) until a match there misses the refresh, then from
 * the next match on in a coarser grain kept for that map alone (AUTO_STORE, keyed by the map), and
 * back in a finer one once a match shows it fits again, with room to spare. It is the default
 * choice (GRAIN_DEFAULT); a grain the player picks (or ?art=) is drawn as it is, never changed.
 */
export const AUTO = 'auto';
export type Grain = number | typeof AUTO;
/** The choice of a player who never picked one: Auto, which draws Fine where the GPU holds it. */
export const GRAIN_DEFAULT: Grain = AUTO;
const SIZE_STORE = 'tiny-fps:pixel-size';
/** Auto's grain by map (JSON, map key to grain); a map not in it draws ANY's, else Fine. */
const AUTO_STORE = 'tiny-fps:pixel-auto-maps';
/** Auto's one grain for every map, kept before 2026-12-18: read once as ANY's, then dropped. */
const OLD_AUTO_STORE = 'tiny-fps:pixel-auto';
/** The key of the grain a map not measured yet starts from (an old single finding). */
const ANY = '*';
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
    GRAIN_DEFAULT
  );
})();
/** Auto's grains by map, kept from visit to visit; the old single finding moves under ANY. */
const found: Record<string, number> = (() => {
  const out: Record<string, number> = {};
  try {
    const kept: unknown = JSON.parse(stored(AUTO_STORE) ?? '{}');
    if (kept && typeof kept === 'object') {
      for (const [k, v] of Object.entries(kept)) {
        const s = known(`${v}`);
        if (s !== undefined) {
          out[k] = s;
        }
      }
    }
  } catch {
    // A store not readable starts afresh.
  }
  const old = known(stored(OLD_AUTO_STORE));
  if (old !== undefined) {
    out[ANY] ??= old;
    keep(AUTO_STORE, JSON.stringify(out));
    try {
      localStorage.removeItem(OLD_AUTO_STORE);
    } catch {
      // Not kept.
    }
  }
  return out;
})();
/** The map of the match under way (armPixelSize()), none before the first. */
let map: string | undefined;
/** Auto's grain for `at`: its own, else the one a new map starts from, else Fine. */
const autoOf = (at: string | undefined) =>
  (at !== undefined ? found[at] : undefined) ?? found[ANY] ?? PIXEL_DEFAULT;
/** The grain drawn: the choice, or Auto's for the map as it stood at the match's start (armPixelSize()). */
let size = typeof choice === 'number' ? choice : autoOf(map);
const sizeWatchers = new Set<(size: number) => void>();

const apply = (next: number) => {
  size = next;
  sizeWatchers.forEach(w => w(next));
};

/** CSS pixels to an art pixel in the mode, one of PIXEL_SIZES. */
export const pixelSize = () => size;

/** The Options tab's choice: a size or AUTO. */
export const pixelChoice = (): Grain => choice;

/** The map of the match under way, as armPixelSize() was given it. */
export const pixelMap = () => map;

/**
 * Auto's grain for `at` (the match's map by default): the one measured there, else the one a new
 * map starts from (Fine, unless an older Auto found another).
 */
export const autoSize = (at = map) => autoOf(at);

/** The grain Auto starts a map not measured yet in: Fine, unless an older Auto found another. */
export const autoStart = () => autoOf(undefined);

/** The maps Auto draws in another grain than autoStart()'s, with their grain (the menu names them). */
export const autoOthers = (): [map: string, size: number][] =>
  Object.entries(found).filter(([k, s]) => k !== ANY && s !== autoStart());

/**
 * Sets the choice (one of PIXEL_SIZES or AUTO; another is ignored), keeps it, and draws at it from
 * the next frame: a size as it is, Auto at its grain for the match's map.
 */
export const setPixelSize = (next: Grain) => {
  if (next !== AUTO && known(`${next}`) === undefined) {
    return;
  }
  choice = next;
  keep(SIZE_STORE, `${next}`);
  apply(next === AUTO ? autoOf(map) : next);
};

/**
 * What Auto has measured on `at` (render/pixel/auto.ts; the match's map by default): kept, and drawn
 * from the next match there on (armPixelSize()), never in the middle of one (the user, 2026-12-16).
 */
export const setAutoSize = (next: number, at = map) => {
  if (known(`${next}`) !== undefined && at !== undefined) {
    found[at] = next;
    keep(AUTO_STORE, JSON.stringify(found));
    // The size drawn stays; the menu names the new finding.
    sizeWatchers.forEach(w => w(size));
  }
};

/**
 * At a match's start on the map `at` (a key of shared/maps.ts MAPS): Auto's grain for it becomes
 * the grain drawn, before the renderer builds its targets.
 */
export const armPixelSize = (at?: string) => {
  map = at;
  if (choice === AUTO && size !== autoOf(map)) {
    apply(autoOf(map));
  }
};

/** Calls `watch` on every change of the grain drawn; returns the way to stop. */
export const onPixelSize = (watch: (size: number) => void) => {
  sizeWatchers.add(watch);
  return () => void sizeWatchers.delete(watch);
};
