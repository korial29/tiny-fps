// What lies under each pixel of the map: space past the planet's rim, the southern sea and its
// beach, the volcano round the palace, the ruins' paving, Highline's streets, the launch pad, and
// grass everywhere else. Pure maths on the map's numbers.
import { LEGS, NODES, PAD, SPACE } from './data';
import type { Pt } from './data';

export type Ground = 'space' | 'sea' | 'sand' | 'ash' | 'ruin' | 'city' | 'pad' | 'grass';

/** The sea's edge: the beach ends here and the sea begins below. A bay opens under the launch pad. */
export const coastY = (x: number): number =>
  157 +
  2.5 * Math.sin(x / 9) +
  1.5 * Math.sin(x / 3.7 + 2) -
  14 * Math.exp(-(((x - 224) / 20) ** 2));

/** The beach's depth above the sea. */
export const BEACH = 9;

/** Highline's blocks: its streets' centres, across and down; the city spans the outer ones. */
export const STREETS_X = [12, 34, 54, 74, 96];
export const STREETS_Y = [98, 112, 126, 140];
export const STREET = 4;

/** The launch pad's concrete. */
export const PAD_RECT = { x: PAD.x - 14, y: PAD.y - 10, w: 30, h: 20 };

/** An ellipse whose edge wobbles: inside when below 1. */
const blob = (
  x: number,
  y: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
) => {
  const a = Math.atan2(y - cy, x - cx);
  const wobble = 1 + 0.08 * Math.sin(5 * a + seed) + 0.05 * Math.sin(11 * a + 2 * seed);
  return Math.hypot((x - cx) / rx, (y - cy) / ry) / wobble;
};

/** The volcano under the palace. */
export const VOLCANO = { x: 60, y: 38, rx: 52, ry: 32 };
/** Seraphfall's paving round its ruins. */
export const RUINS = { x: 176, y: 50, rx: 40, ry: 19 };

export const inSpace = (x: number, y: number): boolean =>
  Math.hypot(x - SPACE.x, y - SPACE.y) < SPACE.r;

export const groundAt = (x: number, y: number): Ground => {
  if (inSpace(x, y)) {
    return 'space';
  }
  const coast = coastY(x);
  if (y >= coast) {
    return 'sea';
  }
  if (y >= coast - BEACH) {
    return 'sand';
  }
  if (blob(x, y, VOLCANO.x, VOLCANO.y, VOLCANO.rx, VOLCANO.ry, 1) < 1) {
    return 'ash';
  }
  if (blob(x, y, RUINS.x, RUINS.y, RUINS.rx, RUINS.ry, 4) < 1) {
    return 'ruin';
  }
  const sx = STREETS_X;
  const sy = STREETS_Y;
  if (
    x >= sx[0] - 2 &&
    x <= sx[sx.length - 1] + 1 &&
    y >= sy[0] - 2 &&
    y <= sy[sy.length - 1] + 1
  ) {
    return 'city';
  }
  const r = PAD_RECT;
  if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
    return 'pad';
  }
  return 'grass';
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

/** How far a point is from the nearest path and the nearest node: scenery keeps clear of both. */
export const clearance = (p: Pt): { path: number; node: number } => {
  let path = Infinity;
  for (const leg of LEGS) {
    for (let i = 1; i < leg.length; i++) {
      path = Math.min(path, toSegment(p, leg[i - 1], leg[i]));
    }
  }
  const node = Math.min(...NODES.map(n => Math.hypot(p.x - n.x, p.y - n.y)));
  return { path, node };
};
