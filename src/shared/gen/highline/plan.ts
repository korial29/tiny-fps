// Red's half of a generated Highline drawn as a grid: the blocks (the tower, the buildings, the
// plaza's half) and the crossings that join them, before any brush (connect.ts, place.ts).
// No DOM, no Node API.
import { RISE } from '../../highline/constants';
import type { Draw } from '../random';
import {
  DECK,
  DESCENT,
  EXTRA,
  JUMP_GAP,
  LEVELS,
  MARGIN,
  MAX_CLIMB,
  MAX_GAP,
  MID_WIDTH,
  PLAZA_HALF,
  PLAZA_LEVELS,
  ROW_DEPTH,
  ROW_GAP,
  ROWS,
  SIDE_WIDTH,
  STREET,
  TOWER_DEPTH,
  TOWER_SIDE,
  TREAD,
  VOID,
  WAY,
} from './data';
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
  return g > 0 && g <= MAX_GAP ? { e, span, aLow } : undefined;
};

/** The crossing two blocks get, or none when no jump, bridge or stair joins them. */
const linkOf = (blocks: Block[], a: number, b: number): Link | undefined => {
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
      dh < 1e-9
        ? g <= JUMP_GAP
          ? 'jump'
          : 'bridge'
        : dh <= MAX_CLIMB && runOf(dh) <= g + deep / 2
          ? 'stairs'
          : undefined;
    return kind && { a, b, axis, e: f.e, low, span: f.span, kind };
  }
  return undefined;
};

/** Red's half from the draws, or none when its blocks cannot all be joined. */
export const plan = (d: Draw): Plan | undefined => {
  const widths = [d.step(SIDE_WIDTH), d.step(MID_WIDTH), d.step(SIDE_WIDTH)];
  const streets = [d.step(STREET), d.step(STREET)];
  const cols: [number, number][] = [];
  let x = MARGIN;
  widths.forEach((w, i) => {
    cols.push([x, x + w]);
    x += w + (streets[i] ?? 0);
  });
  const width = x + MARGIN;
  // Distances from the centre line: the plaza's half, then each row and its gap, then the tower.
  const rows = d.int(ROWS);
  const half = d.step(PLAZA_HALF);
  const bands: [number, number][] = [];
  let at = half;
  for (let k = 0; k < rows; k++) {
    at += d.step(ROW_GAP);
    bands.push([at, (at += d.step(ROW_DEPTH))]);
  }
  at += d.step(ROW_GAP);
  bands.push([at, at + TOWER_DEPTH]);
  const zed = at + TOWER_DEPTH;
  const hole = d.chance(VOID[rows - ROWS[0]])
    ? { col: d.pick([0, 2]), row: d.int([0, rows - 1]) }
    : undefined;
  const blocks: Block[] = [];
  const add = (col: number, row: number, kind: Block['kind'], h: number) => {
    const [z0, z1] = bands[row];
    blocks.push({
      q: [cols[col][0], zed + z0, cols[col][1], zed + z1],
      h,
      kind,
      col,
      row,
      kept: [],
      open: [],
    });
  };
  add(1, rows, 'tower', DECK);
  // Each column steps down toward the plaza a level at most a row (DESCENT), from the tower's
  // side roofs and, in the middle, from under the tower's deck.
  const last = LEVELS.length - 1;
  const level = [d.pick(TOWER_SIDE), last, d.pick(TOWER_SIDE)];
  for (const col of [0, 2]) {
    add(col, rows, 'cell', LEVELS[level[col]]);
  }
  for (let row = rows - 1; row >= 0; row--) {
    for (let col = 0; col < cols.length; col++) {
      level[col] = Math.min(last, Math.max(0, level[col] + d.pick(DESCENT)));
      if (hole?.col !== col || hole.row !== row) {
        add(col, row, 'cell', LEVELS[level[col]]);
      }
    }
  }
  const plaza = blocks.length;
  const heights = PLAZA_LEVELS.filter(
    h => blocks.filter(b => b.row === 0 && Math.abs(b.h - h) <= MAX_CLIMB).length >= 2,
  );
  if (!heights.length) {
    return undefined;
  }
  blocks.push({
    q: [cols[0][0], zed, cols[2][1], zed + half],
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
      const l = b > a && linkOf(blocks, a, b);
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
    links.push(l);
    joined.add(l.a).add(l.b);
  }
  if (joined.size < blocks.length) {
    return undefined;
  }
  for (const l of all) {
    if (!links.includes(l) && (l.a === plaza || l.b === plaza || d.chance(EXTRA))) {
      links.push(l);
    }
  }
  if (links.filter(l => l.a === plaza || l.b === plaza).length < 2) {
    return undefined;
  }
  return { blocks, plaza, links, zed, width };
};
