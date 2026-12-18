// Red's half of a generated Highline drawn as a grid: the blocks (the tower, the buildings, some
// merged (merge.ts), the plaza's half) and the crossings that join them, before any brush (connect.ts, place.ts).
// No DOM, no Node API.
import { RISE } from '../../highline/constants';
import type { Draw } from '../random';
import {
  BANDS,
  CLIMB,
  CLIMB_DH,
  COLUMNS,
  DECK,
  DESCENT,
  EXTRA,
  JUMP_GAP,
  LEVELS,
  MARGIN,
  MAX_CLIMB,
  MAX_GAP,
  MID_WIDTH,
  PLAZAS,
  ROUTES,
  ROW_DEPTH,
  ROW_GAP,
  ROWS,
  SIDE_WIDTH,
  STREET,
  STRIDE,
  TOWER_DEPTH,
  TOWER_LEVEL,
  TOWER_SIDE,
  TREAD,
  VOID,
  WAY,
} from './data';
import { merge } from './merge';
import type { Cell } from './merge';
import type { Block, Link, Plan, Rect } from './types';

/** Metres of a lane's side a crossing keeps from the ends of the edge it crosses. */
const SIDE = 1.5;

/** The metres a stair from `dh` below runs. */
export const runOf = (dh: number): number => Math.ceil(dh / RISE - 1e-9) * TREAD;

/** How `a` and `b` face each other across a gap along `axis`, when they do: the gap's edges, the low side, the shared span. */
const facing = (
  a: Rect,
  b: Rect,
  axis: 0 | 2,
): (Pick<Link, 'e' | 'span'> & { aLow: boolean }) | undefined => {
  const [u0, u1, v0, v1] = axis === 2 ? [0, 2, 1, 3] : [1, 3, 0, 2];
  const span: [number, number] = [Math.max(a[u0], b[u0]), Math.min(a[u1], b[u1])];
  if (span[1] - span[0] < WAY + 2 * SIDE) {
    return undefined;
  }
  const aLow = a[v1] <= b[v0];
  const e: [number, number] = aLow ? [a[v1], b[v0]] : [b[v1], a[v0]];
  const g = e[1] - e[0];
  return g > -1e-9 && g <= MAX_GAP ? { e, span, aLow } : undefined;
};

/** The crossing two blocks get, or none when no jump, bridge or stair joins them. */
const linkOf = (d: Draw, blocks: Block[], a: number, b: number): Link | undefined => {
  for (const axis of [0, 2] as const) {
    const f = facing(blocks[a].q, blocks[b].q, axis);
    if (!f) {
      continue;
    }
    const low = f.aLow ? a : b;
    const g = f.e[1] - f.e[0];
    const dh = Math.abs(blocks[a].h - blocks[b].h);
    // The stair runs over the gap and on into the lower block, short of its far side.
    const lower = blocks[blocks[a].h < blocks[b].h ? a : b].q;
    const deep = axis === 2 ? lower[3] - lower[1] : lower[2] - lower[0];
    const kind =
      g < 1e-9
        ? dh < 1e-9
          ? 'walk'
          : undefined
        : dh < 1e-9
          ? g <= JUMP_GAP
            ? 'jump'
            : 'bridge'
          : // Not onto the tower: its band round the deck (edges.ts) would cover the ledge.
            a > 0 && g <= JUMP_GAP && dh <= CLIMB_DH + 1e-9 && d.chance(CLIMB)
            ? 'climb'
            : dh <= MAX_CLIMB && runOf(dh) <= g + deep / 2
              ? 'stairs'
              : undefined;
    return kind && { a, b, axis, e: f.e, low, span: f.span, kind };
  }
  return undefined;
};

/** Red's half from the draws, or none when its blocks cannot all be joined with any plaza's shape. */
export const plan = (d: Draw): Plan | undefined => {
  for (const shape of d.shuffle(Object.keys(PLAZAS) as Plan['shape'][])) {
    const p = drawn(d, shape);
    if (p) {
      return p;
    }
  }
  return undefined;
};

/** Red's half with a plaza of `shape`, or none when its blocks cannot all be joined. */
const drawn = (d: Draw, shape: Plan['shape']): Plan | undefined => {
  const n = d.int(COLUMNS);
  const tc = d.int([0, n - 1]);
  const cols: [number, number][] = [];
  let x = MARGIN;
  for (let c = 0; c < n; c++) {
    const w = d.step(c === tc ? MID_WIDTH : SIDE_WIDTH[n - 2]);
    cols.push([x, x + w]);
    x += w + (c < n - 1 ? d.step(STREET) : 0);
  }
  const width = x + MARGIN;
  // Distances from the centre line: the plaza's half, then each row and its gap, then the tower.
  const rows = d.int(ROWS[n - 2]);
  const half = d.step(PLAZAS[shape].half);
  const bands: [number, number][] = [];
  let at = half;
  for (let k = 0; k < rows; k++) {
    at += d.step(ROW_GAP);
    bands.push([at, (at += d.step(ROW_DEPTH))]);
  }
  at += d.step(ROW_GAP);
  bands.push([at, at + TOWER_DEPTH]);
  const zed = at + TOWER_DEPTH;
  const sides = cols.map((_, c) => c).filter(c => c !== tc);
  const hole = d.chance(VOID[rows - 2])
    ? { col: d.pick(sides), row: d.int([0, rows - 1]) }
    : undefined;
  const cell = (col: number, row: number, h: number): Cell => {
    const [z0, z1] = bands[row];
    return { col, row, q: [cols[col][0], zed + z0, cols[col][1], zed + z1], h };
  };
  const blocks: Block[] = [];
  const add = ({ col, row, q, h }: Cell, kind: Block['kind']) =>
    blocks.push({ q, h, kind, col, row, kept: [], open: [] });
  add(cell(tc, rows, DECK), 'tower');
  // Each column comes down from the tower's row toward the plaza into its route's band (a high
  // route, a low one), STRIDE levels a row at most.
  const routes = d.shuffle(ROUTES.slice(0, n));
  const level = cols.map((_, c) => (c === tc ? TOWER_LEVEL : d.pick(TOWER_SIDE)));
  for (const c of sides) {
    add(cell(c, rows, LEVELS[level[c]]), 'cell');
  }
  const grid: (Cell | undefined)[][] = cols.map(() => []);
  for (let row = rows - 1; row >= 0; row--) {
    for (let c = 0; c < n; c++) {
      const [lo, hi] = BANDS[routes[c]];
      const was = level[c];
      const to = Math.min(hi, Math.max(lo, was + d.pick(DESCENT)));
      level[c] = Math.min(was + STRIDE, Math.max(was - STRIDE, to));
      if (hole?.col !== c || hole.row !== row) {
        grid[c][row] = cell(c, row, LEVELS[level[c]]);
      }
    }
  }
  for (const c of merge(d, grid)) {
    add(c, 'cell');
  }
  const plaza = blocks.length;
  const near = blocks.filter(b => b.row === 0);
  // The bridge spans two columns side by side; the other shapes the whole width.
  const from = shape === 'bridge' ? d.int([0, n - 2]) : 0;
  const [px0, px1] =
    shape === 'bridge' ? [cols[from][0], cols[from + 1][1]] : [cols[0][0], cols[n - 1][1]];
  const heights = PLAZAS[shape].levels.filter(
    h =>
      near.filter(b => b.q[0] < px1 && b.q[2] > px0 && Math.abs(b.h - h) <= MAX_CLIMB).length >= 2,
  );
  if (!heights.length) {
    return undefined;
  }
  blocks.push({
    q: [px0, zed, px1, zed + half],
    h: d.pick(heights),
    kind: 'plaza',
    col: -1,
    row: -1,
    kept: [],
    open: [],
  });
  const all: Link[] = [];
  blocks.forEach((_, a) =>
    blocks.forEach((__, b) => {
      const l = b > a && linkOf(d, blocks, a, b);
      if (l) {
        all.push(l);
      }
    }),
  );
  // A tree from the tower joins every block, its links drawn at random; then some more, and every
  // way onto the plaza.
  const joined = new Set([0]);
  const links: Link[] = [];
  for (;;) {
    const out = all.filter(l => joined.has(l.a) !== joined.has(l.b));
    if (!out.length) {
      break;
    }
    const l = d.pick(out);
    links.push({ ...l, tree: true });
    joined.add(l.a).add(l.b);
  }
  if (joined.size < blocks.length) {
    return undefined;
  }
  for (const l of all) {
    if (
      !links.some(t => t.a === l.a && t.b === l.b) &&
      (l.a === plaza || l.b === plaza || d.chance(EXTRA))
    ) {
      links.push(l);
    }
  }
  if (links.filter(l => l.a === plaza || l.b === plaza).length < 2) {
    return undefined;
  }
  return { blocks, plaza, shape, links, zed, width };
};
