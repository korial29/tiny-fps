// What lies under each pixel of the map, and how high: space past the planet's rim, the southern
// sea and its beach, the volcano round the palace, the ruins' paving, Highline's streets, the
// launch pad, and wild land everywhere else, with hills in the middle. Pure maths.
import { LEGS, NODES, PAD, SPACE } from './data';
import type { Pt } from './data';
import { fbm } from './pixels';

export type Ground = 'space' | 'sea' | 'sand' | 'ash' | 'ruin' | 'city' | 'pad' | 'land';

/** The sea's edge: the beach ends here and the sea begins below. A bay opens under the launch pad. */
export const coastY = (x: number): number =>
  236 +
  3.5 * Math.sin(x / 13.5) +
  2 * Math.sin(x / 5.5 + 2) -
  20 * Math.exp(-(((x - 336) / 30) ** 2));

/** The beach's depth above the sea. */
export const BEACH = 14;

/** Highline's streets: their centres, across and down; the city spans the outer ones. */
export const STREETS_X = [22, 50, 81, 112, 144];
export const STREETS_Y = [144, 165, 186, 207];
export const STREET = 4;

/** The launch pad's concrete. */
export const PAD_RECT = { x: PAD.x - 22, y: PAD.y - 15, w: 45, h: 30 };

/** The volcano under the palace. */
export const VOLCANO = { x: 92, y: 60, rx: 80, ry: 50 };
/** Seraphfall's paving round its ruins. */
export const RUINS = { x: 262, y: 78, rx: 56, ry: 27 };
/** The hills' crest, across the middle of the land. */
export const CREST: readonly Pt[] = [
  { x: 168, y: 126 },
  { x: 214, y: 120 },
  { x: 250, y: 134 },
];

/** An ellipse whose edge wobbles: inside when below 1. */
export const blob = (x: number, y: number, e: typeof VOLCANO, seed: number) => {
  const a = Math.atan2(y - e.y, x - e.x);
  const wobble = 1 + 0.07 * Math.sin(5 * a + seed) + 0.04 * Math.sin(11 * a + 2 * seed);
  return Math.hypot((x - e.x) / e.rx, (y - e.y) / e.ry) / wobble;
};

export const inSpace = (x: number, y: number): boolean =>
  Math.hypot(x - SPACE.x, y - SPACE.y) < SPACE.r;

export const inCity = (x: number, y: number): boolean =>
  x >= STREETS_X[0] - 2 &&
  x <= STREETS_X[STREETS_X.length - 1] + 1 &&
  y >= STREETS_Y[0] - 2 &&
  y <= STREETS_Y[STREETS_Y.length - 1] + 1;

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
  if (blob(x, y, RUINS, 4) < 1) {
    return 'ruin';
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

/** How far a point is from the nearest path and the nearest node: scenery keeps clear of both. */
export const clearance = (p: Pt): { path: number; node: number } => ({
  path: Math.min(...LEGS.map(leg => toPath(p, leg))),
  node: Math.min(...NODES.map(n => Math.hypot(p.x - n.x, p.y - n.y))),
});

/**
 * The land's height, about 0 to 1: rolling ground, the volcano's cone, the hills' crest; it
 * sinks to the shore. The light reads it for relief.
 */
export const heightAt = (x: number, y: number): number => {
  let h = fbm(x, y, 72, 3) * 0.5;
  const v = 1 - blob(x, y, VOLCANO, 1);
  if (v > 0) {
    // The cone, ribbed by gullies running down from the top.
    const a = Math.atan2(y - VOLCANO.y, x - VOLCANO.x);
    h += 0.9 * v ** 1.2 + 0.06 * v * Math.sin(a * 13 + fbm(x, y, 20, 9) * 6);
  }
  const crest = toPath({ x, y }, CREST);
  h += 0.55 * Math.exp(-((crest / 18) ** 2)) * (0.5 + fbm(x, y, 14, 5));
  const shore = coastY(x) - y;
  return h * Math.min(1, Math.max(0, shore / 40));
};

/** Whether a point keeps clear of every path by `d` pixels. */
export const offPath = (q: Pt, d: number) => LEGS.every(leg => toPath(q, leg) > d);
