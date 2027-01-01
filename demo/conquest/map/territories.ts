// The conquest's territories on the map, pixel by pixel: which one each pixel belongs to, their
// borders, where each one's crest and label stand, and the links drawn between those that share
// no border. Pure: built once from the terrain, the drawing and the tests read it.
import { NEIGHBOURS, PALACE, TERRITORIES } from '../../../src/client/conquest/data';
import { GAP, H, LINKS, MOON, MOON_SECTORS, W } from './data';
import type { Pt } from './data';
import { ANCHORS, COAST, COAST_STEP, OUTLINES, SPACE } from './shapes.data';

/** A pixel that belongs to no territory: the sea, space, the wild land between. */
export const NONE = 255;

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
  /** Where each territory's crest and name go (shapes.data.ts). */
  anchors: Pt[];
  /** Each territory's bounding box, inclusive. */
  boxes: Box[];
  /** Each territory's pixel count. */
  sizes: number[];
  /** The pairs of territory ids that share a border, each once, the lower index first. */
  borders: [string, string][];
}

/** Whether a map pixel is past the planet's rim. */
export const inSpace = (x: number, y: number): boolean =>
  Math.hypot(x - SPACE.x, y - SPACE.y) < SPACE.r;

/** Whether a map pixel is on the planet's ground: short of its rim and of the sea. */
export const onLand = (x: number, y: number): boolean => {
  const i = Math.min(COAST.length - 2, Math.floor(x / COAST_STEP));
  const k = x / COAST_STEP - i;
  return !inSpace(x, y) && y <= COAST[i] + (COAST[i + 1] - COAST[i]) * k;
};

/** An outline with its corners cut, twice over (Chaikin): a border on a map, not a polygon. */
const smooth = (at: readonly Pt[], rounds = 2): readonly Pt[] =>
  rounds == 0
    ? at
    : smooth(
        at.flatMap((a, i) => {
          const b = at[(i + 1) % at.length];
          const on = (k: number): Pt => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
          return [on(0.25), on(0.75)];
        }),
        rounds - 1,
      );

/** Fills an outline's pixels on the planet's ground with `i`, row by row between its crossings (even-odd). */
const fill = (raw: Uint8Array, at: readonly Pt[], i: number) => {
  const ys = at.map(p => p.y);
  const last = Math.min(H - 1, Math.ceil(Math.max(...ys)));
  for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= last; y++) {
    const cuts: number[] = [];
    for (let j = 0; j < at.length; j++) {
      const a = at[j];
      const b = at[(j + 1) % at.length];
      if (a.y > y + 0.5 != b.y > y + 0.5) {
        cuts.push(a.x + ((b.x - a.x) * (y + 0.5 - a.y)) / (b.y - a.y));
      }
    }
    cuts.sort((p, q) => p - q);
    for (let j = 0; j + 1 < cuts.length; j += 2) {
      const x1 = Math.min(W - 0.5, cuts[j + 1]);
      for (let x = Math.max(0, Math.ceil(cuts[j] - 0.5)); x + 0.5 < x1; x++) {
        if (onLand(x, y)) {
          raw[y * W + x] = i;
        }
      }
    }
  }
};

/** The moon's sector a point of its disc falls in. */
const sectorAt = (dx: number, dy: number): number => {
  const a = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
  // Before the first sector's angle is the last one's, round the circle.
  const s = MOON_SECTORS.filter(m => a >= m.from).at(-1) ?? MOON_SECTORS[MOON_SECTORS.length - 1];
  return indexOf(s.id);
};

/** The territory each pixel falls in before the gaps are cleared. */
const painted = (): Uint8Array => {
  const raw = new Uint8Array(W * H).fill(NONE);
  for (const o of OUTLINES) {
    fill(raw, smooth(o.at), indexOf(o.id));
  }
  for (let y = MOON.y - MOON.r; y <= MOON.y + MOON.r; y++) {
    for (let x = MOON.x - MOON.r; x <= MOON.x + MOON.r; x++) {
      if (Math.hypot(x - MOON.x, y - MOON.y) <= MOON.r) {
        raw[y * W + x] = sectorAt(x - MOON.x, y - MOON.y);
      }
    }
  }
  return raw;
};

/** Keeps of each territory the piece its anchor stands on: a gap may cut a few pixels off. */
const whole = (at: Uint8Array) => {
  const kept = new Uint8Array(W * H);
  IDS.forEach((id, i) => {
    const todo = [ANCHORS[id].y * W + ANCHORS[id].x];
    while (todo.length) {
      const k = todo.pop()!;
      if (at[k] != i || kept[k]) {
        continue;
      }
      kept[k] = 1;
      const x = k % W;
      if (x > 0) {
        todo.push(k - 1);
      }
      if (x < W - 1) {
        todo.push(k + 1);
      }
      if (k >= W) {
        todo.push(k - W);
      }
      if (k < W * (H - 1)) {
        todo.push(k + W);
      }
    }
  });
  at.forEach((_, k) => {
    if (!kept[k]) {
      at[k] = NONE;
    }
  });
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
  const raw = painted();
  // Clear a strip of no one's land wherever two territories that are not neighbours meet.
  const at = raw.slice();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const a = raw[y * W + x];
      if (a == NONE) {
        continue;
      }
      // Deep in its own land, which the four corners of the strip's reach tell: nothing to clear.
      if (
        [-GAP, GAP].every(j =>
          [-GAP, GAP].every(
            d =>
              raw[Math.min(H - 1, Math.max(0, y + j)) * W + Math.min(W - 1, Math.max(0, x + d))] ==
              a,
          ),
        )
      ) {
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
  whole(at);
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
  for (let d = 0; front.length; d++) {
    const next: number[] = [];
    for (const k of front) {
      const a = at[k];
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
    anchors: IDS.map(id => ANCHORS[id]),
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
