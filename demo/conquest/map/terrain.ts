// What lies under each pixel of the map, and how high: space past the planet's rim, the southern
// sea and its beach, the volcano under the palace, Seraphfall's rift, the megacity round
// Highline, the launch pad, and wild land everywhere else, with hills in the middle. Pure maths.
import { H, PAD, SPACE, W } from './data';
import type { Pt } from './data';
import { fbm, noise } from './pixels';

export type Ground = 'space' | 'sea' | 'sand' | 'ash' | 'rift' | 'city' | 'pad' | 'land';

/** The sea's edge: the beach ends here and the sea begins below. A bay opens under the launch pad. */
export const coastY = (x: number): number =>
  296 + 4 * Math.sin(x / 17) + 2.5 * Math.sin(x / 7 + 2) - 25 * Math.exp(-(((x - 420) / 38) ** 2));

/** The beach's depth above the sea. */
export const BEACH = 17;

/** The launch pad's concrete. */
export const PAD_RECT = { x: PAD.x - 26, y: PAD.y - 18, w: 56, h: 36 };

/** The volcano under the palace. */
export const VOLCANO = { x: 118, y: 62, rx: 100, ry: 58 };
/** Seraphfall: the rift torn into the ground, its glowing rim included. */
export const RIFT = { x: 330, y: 105, rx: 62, ry: 40 };
/** The megacity's spread: its downtown at the centre, suburbs thinning out to the edge. */
export const MEGACITY = { x: 135, y: 205, rx: 195, ry: 105 };
/** The hills' crest, between the megacity and the launch pad. */
export const CREST: readonly Pt[] = [
  { x: 300, y: 190 },
  { x: 350, y: 175 },
  { x: 395, y: 192 },
];

/** An ellipse whose edge wobbles: inside when below 1. */
export const blob = (x: number, y: number, e: typeof VOLCANO, seed: number) => {
  const a = Math.atan2(y - e.y, x - e.x);
  const wobble = 1 + 0.07 * Math.sin(5 * a + seed) + 0.04 * Math.sin(11 * a + 2 * seed);
  return Math.hypot((x - e.x) / e.rx, (y - e.y) / e.ry) / wobble;
};

export const inSpace = (x: number, y: number): boolean =>
  Math.hypot(x - SPACE.x, y - SPACE.y) < SPACE.r;

/** How built up the megacity is at a point: 1 downtown, falling to 0 past the suburbs. */
export const density = (x: number, y: number): number => {
  const d = Math.hypot((x - MEGACITY.x) / MEGACITY.rx, (y - MEGACITY.y) / MEGACITY.ry);
  // Ragged edges: districts reach out and fields cut in.
  return (
    Math.max(0, 1 - d + (fbm(x, y, 46, 62, 3) - 0.5) * 0.45) * (0.7 + fbm(x, y, 40, 61, 3) * 0.6)
  );
};

/** Where the megacity stands: built up enough, short of the beach and the volcano. */
export const inCity = (x: number, y: number): boolean =>
  density(x, y) > 0.12 && y < coastY(x) - BEACH - 3 && blob(x, y, VOLCANO, 1) > 1.04;

export const groundAt = (x: number, y: number): Ground => {
  if (inSpace(x, y)) {
    return 'space';
  }
  const coast = coastY(x);
  if (y >= coast) {
    return 'sea';
  }
  if (y >= coast - BEACH + 3 * Math.sin(x / 23)) {
    return 'sand';
  }
  if (blob(x, y, VOLCANO, 1) < 1) {
    return 'ash';
  }
  if (blob(x, y, RIFT, 4) < 1.18) {
    return 'rift';
  }
  if (inCity(x, y)) {
    return 'city';
  }
  const r = PAD_RECT;
  if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
    return 'pad';
  }
  return 'land';
};

const GROUNDS: readonly Ground[] = ['space', 'sea', 'sand', 'ash', 'rift', 'city', 'pad', 'land'];
let grid: Uint8Array | undefined;

/** The ground of a map pixel (whole, on the map), worked out once for the whole map and kept. */
export const groundOf = (x: number, y: number): Ground => {
  if (!grid) {
    grid = new Uint8Array(W * H);
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        grid[j * W + i] = GROUNDS.indexOf(groundAt(i, j));
      }
    }
  }
  return GROUNDS[grid[y * W + x]];
};

/** The distance from a point to a segment. */
const toSegment = (p: Pt, a: Pt, b: Pt): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const k = Math.max(
    0,
    Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)),
  );
  return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy);
};

/** The distance from a point to a polyline. */
export const toPath = (p: Pt, path: readonly Pt[]): number => {
  let d = Infinity;
  for (let i = 1; i < path.length; i++) {
    d = Math.min(d, toSegment(p, path[i - 1], path[i]));
  }
  return d;
};

/**
 * The land's height, about 0 to 1: rolling ground, the volcano's cone, the hills' crest; it
 * sinks to the shore. The light reads it for relief.
 */
export const heightAt = (x: number, y: number): number => {
  let h = fbm(x, y, 90, 3) * 0.5;
  const v = 1 - blob(x, y, VOLCANO, 1);
  if (v > 0) {
    // The cone, ribbed by gullies running down from the top.
    const a = Math.atan2(y - VOLCANO.y, x - VOLCANO.x);
    h += 0.9 * v ** 1.2 + 0.06 * v * Math.sin(a * 13 + fbm(x, y, 20, 9) * 6);
  }
  const crest = toPath({ x, y }, CREST);
  h += 0.55 * Math.exp(-((crest / 22) ** 2)) * (0.5 + fbm(x, y, 17, 5));
  const shore = coastY(x) - y;
  return h * Math.min(1, Math.max(0, shore / 50));
};

/** Points every half pixel along a polyline, bent a little by noise so it never runs ruler-straight. */
export const along = (path: readonly Pt[], wobble: number, seed: number): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2);
    for (let k = 0; k < n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n;
      const y = a.y + ((b.y - a.y) * k) / n;
      out.push({
        x: x + (noise(x, y, 11, seed) - 0.5) * wobble,
        y: y + (noise(x, y, 11, seed + 1) - 0.5) * wobble,
      });
    }
  }
  return out;
};
