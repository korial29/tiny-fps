// The conquest's territories on the map, pixel by pixel: which one each pixel belongs to, their
// borders, where each one's crest and label stand, and the links drawn between those that share
// no border. Pure: built once from the terrain, the drawing and the tests read it.
import { NEIGHBOURS, PALACE, TERRITORIES } from '../../../src/client/conquest/data';
import {
  H,
  LINKS,
  MOON,
  MOON_SECTORS,
  PALACE_REACH,
  SEED_REACH,
  SEED_WARP,
  SEEDS,
  SERAPH_CORE,
  SERAPH_RIM,
  SERAPH_TILT,
  W,
} from './data';
import type { Pt } from './data';
import { fbm, noise } from './pixels';
import { blob, groundOf, RIFT, VOLCANO } from './terrain';

/** A pixel that belongs to no territory: the sea, space, the wild land between. */
export const NONE = 255;

/** Pixels kept clear between two territories that are not neighbours, so they never touch. */
const GAP = 2;

/** Every territory's id by its index on the map: the 12 of the conquest, then the palace. */
export const IDS: readonly string[] = [...TERRITORIES.map(t => t.id), PALACE];

export const indexOf = (id: string): number => IDS.indexOf(id);

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface Areas {
  /** The territory's index at each pixel (row by row), or NONE. */
  at: Uint8Array;
  /** 1 on a territory's edge: a pixel with a side on another territory or on no one's land. */
  edge: Uint8Array;
  /** Each pixel's distance to its territory's edge, 0 on the edge, held at 255. */
  depth: Uint8Array;
  /** Each territory's pixels, as indices into `at`. */
  cells: Int32Array[];
  /** The deepest point of each territory, furthest from its edge: its crest and label go there. */
  anchors: Pt[];
  /** Each territory's bounding box, inclusive. */
  boxes: Box[];
  /** Each territory's pixel count. */
  sizes: number[];
  /** The pairs of territory ids that share a border, each once, the lower index first. */
  borders: [string, string][];
}

const SERAPH = ['ash-chapel', 'broken-nave', 'bell-ruins'].map(indexOf);
const PLANET = Object.entries(SEEDS).flatMap(([id, pts]) => pts.map(p => ({ i: indexOf(id), p })));

/** The territory a map pixel (whole, on the map) falls in before the gaps are cleared. */
export const rawAt = (x: number, y: number): number => {
  const g = groundOf(x, y);
  if (g == 'space') {
    const dx = x - MOON.x;
    const dy = y - MOON.y;
    if (Math.hypot(dx, dy) > MOON.r) {
      return NONE;
    }
    // The sectors' edges wander along the craters a little.
    const a = ((Math.atan2(dy, dx) * 180) / Math.PI + 360 + (noise(x, y, 7, 121) - 0.5) * 16) % 360;
    let s = MOON_SECTORS[MOON_SECTORS.length - 1].id;
    for (const sector of MOON_SECTORS) {
      if (a >= sector.from) {
        s = sector.id;
      }
    }
    return indexOf(s);
  }
  if (g == 'sea') {
    return NONE;
  }
  if (blob(x, y, VOLCANO, 1) < PALACE_REACH) {
    return indexOf(PALACE);
  }
  if (blob(x, y, SERAPH_RIM, 6) < 1) {
    if (blob(x, y, RIFT, 4) < SERAPH_CORE) {
      return SERAPH[0];
    }
    const south = y - RIFT.y - SERAPH_TILT * (x - RIFT.x) + (noise(x, y, 9, 122) - 0.5) * 10 > 0;
    return south ? SERAPH[2] : SERAPH[1];
  }
  const wx = x + (fbm(x, y, 28, 123, 3) - 0.5) * SEED_WARP;
  const wy = y + (fbm(x, y, 28, 124, 3) - 0.5) * SEED_WARP;
  let best = NONE;
  let near = SEED_REACH;
  for (const { i, p } of PLANET) {
    const d = Math.hypot(wx - p.x, wy - p.y);
    if (d < near) {
      near = d;
      best = i;
    }
  }
  return best;
};

/** Whether two territories may touch, by index (NONE last): the same one, or neighbours in the conquest. */
const MAY = (() => {
  const n = IDS.length + 1;
  const m = new Uint8Array(n * n);
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < n; b++) {
      const free = a == b || a == IDS.length || b == IDS.length;
      m[a * n + b] = free || NEIGHBOURS[IDS[a]]?.includes(IDS[b]) ? 1 : 0;
    }
  }
  return m;
})();
const may = (a: number, b: number): boolean =>
  MAY[Math.min(a, IDS.length) * (IDS.length + 1) + Math.min(b, IDS.length)] == 1;

const build = (): Areas => {
  const raw = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      raw[y * W + x] = rawAt(x, y);
    }
  }
  // Clear a strip of no one's land wherever two territories that are not neighbours meet.
  const at = raw.slice();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const a = raw[y * W + x];
      if (a == NONE) {
        continue;
      }
      search: for (let j = -GAP; j <= GAP; j++) {
        for (let i = -GAP; i <= GAP; i++) {
          const u = x + i;
          const v = y + j;
          if (u >= 0 && v >= 0 && u < W && v < H && !may(a, raw[v * W + u])) {
            at[y * W + x] = NONE;
            break search;
          }
        }
      }
    }
  }
  const edge = new Uint8Array(W * H);
  const boxes: Box[] = IDS.map(() => ({ x0: W, y0: H, x1: -1, y1: -1 }));
  const sizes = IDS.map(() => 0);
  const pairs = new Set<string>();
  // Distance to the edge, by rounds inward from the edge pixels.
  const depth = new Int32Array(W * H).fill(-1);
  let front: number[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      const a = at[k];
      if (a == NONE) {
        continue;
      }
      sizes[a]++;
      const b = boxes[a];
      b.x0 = Math.min(b.x0, x);
      b.y0 = Math.min(b.y0, y);
      b.x1 = Math.max(b.x1, x);
      b.y1 = Math.max(b.y1, y);
      for (let s = 0; s < 4; s++) {
        const u = x + (s == 0 ? 1 : s == 1 ? -1 : 0);
        const v = y + (s == 2 ? 1 : s == 3 ? -1 : 0);
        const o = u >= 0 && v >= 0 && u < W && v < H ? at[v * W + u] : NONE;
        if (o != a) {
          edge[k] = 1;
          if (o != NONE) {
            pairs.add(a < o ? `${a},${o}` : `${o},${a}`);
          }
        }
      }
      if (edge[k]) {
        depth[k] = 0;
        front.push(k);
      }
    }
  }
  const anchors: Pt[] = IDS.map(() => ({ x: 0, y: 0 }));
  const deepest = IDS.map(() => -1);
  for (let d = 0; front.length; d++) {
    const next: number[] = [];
    for (const k of front) {
      const a = at[k];
      if (d > deepest[a]) {
        deepest[a] = d;
        anchors[a] = { x: k % W, y: (k / W) | 0 };
      }
      for (const o of [k + 1, k - 1, k + W, k - W]) {
        if (o >= 0 && o < W * H && depth[o] < 0 && at[o] == a) {
          depth[o] = d + 1;
          next.push(o);
        }
      }
    }
    front = next;
  }
  const borders = [...pairs]
    .map(s => s.split(',').map(Number))
    .sort((p, q) => p[0] - q[0] || p[1] - q[1])
    .map(([a, b]) => [IDS[a], IDS[b]] as [string, string]);
  const cells = sizes.map(n => new Int32Array(n));
  const fill = sizes.map(() => 0);
  for (let k = 0; k < W * H; k++) {
    const a = at[k];
    if (a != NONE) {
      cells[a][fill[a]++] = k;
    }
  }
  return {
    at,
    edge,
    depth: Uint8Array.from(depth, d => Math.min(255, Math.max(0, d))),
    cells,
    anchors,
    boxes,
    sizes,
    borders,
  };
};

let built: Areas | undefined;

/** The territories, built on first use and kept. */
export const areas = (): Areas => (built ??= build());

/** The territory at a map pixel, or NONE off the map. */
export const territoryAt = (x: number, y: number): number => {
  x = Math.floor(x);
  y = Math.floor(y);
  return x >= 0 && y >= 0 && x < W && y < H ? areas().at[y * W + x] : NONE;
};

/** The links drawn between territories, by index. */
export const links = () => LINKS.map(l => ({ ...l, ia: indexOf(l.a), ib: indexOf(l.b) }));
