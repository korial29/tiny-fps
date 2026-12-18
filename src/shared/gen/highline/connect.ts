// The crossings of a generated Highline half as brushes (plan.ts Link): a bridge, a stair on its
// landing, or a jump between two team strips with its two leaps for the bots. No DOM, no Node API.
import { box, pad, stairs } from '../../highline/brushes';
import { BASE, RED } from '../../highline/constants';
import { leap } from '../../routes/legs';
import type { Leg, P } from '../../routes/legs';
import { TEX } from '../../types';
import type { Brush } from '../../world';
import type { Draw } from '../random';
import {
  CLEAR,
  CLIMB_BACK,
  LAND,
  RAIL,
  RAIL_H,
  RUN_UP,
  SLAB,
  STRIP,
  TAKE_OFF,
  TRIES,
  TRIM_H,
  WAY,
} from './data';
import { runOf } from './plan';
import type { Block, Link, Plan, Rect, Vec3 } from './types';

/** A jump's link: where its run-up starts and its leap. */
export interface Jump {
  from: Vec3;
  legs: Leg[];
}

/**
 * A crossing as the routes take it (routes.ts): a point on each roof at the end of its lane, the
 * low side's (along the axis) first, and for a jump its leaps, low side to high then back.
 */
export interface Pass {
  link: Link;
  ends: [Vec3, Vec3];
  jumps?: [Jump, Jump];
}

/** Metres of roof kept clear past a bridge's or a stair's end, and before a stair's foot. */
const APRON = 3;
/** Metres inside the far end of a crossing's kept roof where its route's point stands, and how far a walk's points stand off its edge. */
const SHORT = 0.6;
const STEP_OFF = 2;

/** Whether two footprints overlap. */
export const overlaps = (a: Rect, b: Rect): boolean =>
  a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** The footprint from `u0` to `u1` along the axis, over the lane from `o`, CLEAR wider each side. */
const zone = (axis: 0 | 2, o: number, u0: number, u1: number): Rect => {
  const [s0, s1] = [Math.min(u0, u1), Math.max(u0, u1)];
  return axis === 2 ? [o - CLEAR, s0, o + WAY + CLEAR, s1] : [s0, o - CLEAR, s1, o + WAY + CLEAR];
};

/** The roof each side of the gap keeps for a crossing: [low side, high side] along the axis. */
const zones = (l: Link, blocks: Block[], o: number): [Rect, Rect] => {
  const [e0, e1] = l.e;
  const hi = l.low === l.a ? l.b : l.a;
  if (l.kind === 'jump' || l.kind === 'climb') {
    return [zone(l.axis, o, e0 - RUN_UP - 1, e0), zone(l.axis, o, e1, e1 + RUN_UP + 1)];
  }
  if (l.kind === 'bridge') {
    return [zone(l.axis, o, e0 - APRON, e0), zone(l.axis, o, e1, e1 + APRON)];
  }
  // A stair runs from the higher roof's edge back over the gap and on into the lower roof.
  const run = runOf(Math.abs(blocks[l.a].h - blocks[l.b].h));
  const over = Math.max(0, run - (e1 - e0)) + APRON;
  return blocks[l.low].h < blocks[hi].h
    ? [zone(l.axis, o, e0 - over, e0), zone(l.axis, o, e1, e1 + APRON)]
    : [zone(l.axis, o, e0 - APRON, e0), zone(l.axis, o, e1, e1 + over)];
};

/** A point at `u` along the axis and `v` across it, as (x, z). */
const at = (axis: 0 | 2, u: number, v: number): P => (axis === 2 ? [v, u] : [u, v]);

/** The brushes of a crossing on the lane from `o`, and its jumps. */
const crossing = (l: Link, blocks: Block[], o: number): [Brush[], Jump[]] => {
  const [e0, e1] = l.e;
  const hi = l.low === l.a ? l.b : l.a;
  const [h0, h1] = [blocks[l.low].h, blocks[hi].h];
  const pt = (u: number, v: number, y: number): Vec3 => {
    const [x, z] = at(l.axis, u, v);
    return [x, y, z];
  };
  // A parapet each side over the gap, from `y0` to `y1`: nobody is knocked off a crossing.
  const rails = (y0: number, y1: number, tex: number) => [
    box(pt(e0, o - RAIL, y0), pt(e1, o, y1), tex),
    box(pt(e0, o + WAY, y0), pt(e1, o + WAY + RAIL, y1), tex),
  ];
  if (l.kind === 'bridge') {
    return [
      [
        box(pt(e0, o, h0 - SLAB), pt(e1, o + WAY, h0), TEX.STEEL),
        ...rails(h0 - SLAB, h0 + RAIL_H, TEX.STEEL),
      ],
      [],
    ];
  }
  if (l.kind === 'stairs') {
    const [lo, up] = h0 < h1 ? [h0, h1] : [h1, h0];
    const run = runOf(up - lo);
    // From the foot to the top: up toward the high side's edge, or down toward the low side's.
    const [a, b] = h0 < h1 ? [e1 - run, e1] : [e0 + run, e0];
    return [
      [
        box(pt(e0, o, BASE), pt(e1, o + WAY, lo), TEX.CONCRETE),
        ...stairs(l.axis, a, b, o, o + WAY, lo, up, lo),
        ...rails(BASE, up + RAIL_H, TEX.CONCRETE),
      ],
      [],
    ];
  }
  const m = o + WAY / 2;
  const strip = (u0: number, u1: number, y: number) => {
    const [x0, z0] = at(l.axis, Math.min(u0, u1), o);
    const [x1, z1] = at(l.axis, Math.max(u0, u1), o + WAY);
    return pad(x0, y, z0, x1, y + TRIM_H, z1, RED);
  };
  const jump = (u: number, s: number, y: number, v: number, w: number): Jump => {
    const [x, z] = at(l.axis, u - s * RUN_UP, m);
    return {
      from: [x, y, z],
      legs: [leap(at(l.axis, u - s * TAKE_OFF, m), at(l.axis, v + s * LAND, m), w)],
    };
  };
  // A climb's strip on the higher roof stands back from the edge: the ledge's top stays clear
  // where the climb comes up (probe.ts ledgeAt).
  const [b0, b1] = l.kind === 'climb' ? (h1 > h0 ? [0, CLIMB_BACK] : [CLIMB_BACK, 0]) : [0, 0];
  return [
    [strip(e0 - b0 - STRIP, e0 - b0, h0), strip(e1 + b1, e1 + b1 + STRIP, h1)],
    [jump(e0, 1, h0, e1, h1), jump(e1, -1, h1, e0, h0)],
  ];
};

/** The points of a crossing's lane from `o` at `u0` on its low side and `u1` on its high side, each on its roof. */
const ends = (l: Link, blocks: Block[], o: number, u0: number, u1: number): [Vec3, Vec3] => {
  const m = o + WAY / 2;
  const [x0, z0] = at(l.axis, u0, m);
  const [x1, z1] = at(l.axis, u1, m);
  return [
    [x0, blocks[l.low].h, z0],
    [x1, blocks[l.low === l.a ? l.b : l.a].h, z1],
  ];
};

/** Every crossing of the plan as brushes and jumps, each on a lane clear of the others; none when one finds no room. */
export const connect = (
  d: Draw,
  p: Plan,
): { brushes: Brush[]; jumps: Jump[]; passes: Pass[] } | undefined => {
  const brushes: Brush[] = [];
  const jumps: Jump[] = [];
  const passes: Pass[] = [];
  const built: Link[] = [];
  for (const l of p.links) {
    const hi = l.low === l.a ? l.b : l.a;
    const [s0, s1] = l.span;
    if (l.kind === 'walk') {
      // Two wings of one building: no parapet between them, nothing built; a lane kept across.
      p.blocks[l.low].open.push([l.axis === 2 ? 3 : 2, s0, s1]);
      p.blocks[hi].open.push([l.axis === 2 ? 1 : 0, s0, s1]);
      const o = (s0 + s1 - WAY) / 2;
      const [e0, e1] = l.e;
      p.blocks[l.low].kept.push(zone(l.axis, o, e0 - STEP_OFF - 1, e0));
      p.blocks[hi].kept.push(zone(l.axis, o, e1, e1 + STEP_OFF + 1));
      passes.push({ link: l, ends: ends(l, p.blocks, o, e0 - STEP_OFF, e1 + STEP_OFF) });
      built.push(l);
      continue;
    }
    let placed = false;
    for (let k = 0; k < TRIES && !placed; k++) {
      const o = d.step([s0 + CLEAR, s1 - CLEAR - WAY]);
      const [zl, zh] = zones(l, p.blocks, o);
      if (p.blocks[l.low].kept.some(q => overlaps(q, zl))) {
        continue;
      }
      if (p.blocks[hi].kept.some(q => overlaps(q, zh))) {
        continue;
      }
      p.blocks[l.low].kept.push(zl);
      p.blocks[hi].kept.push(zh);
      // The parapets open onto the crossing's lane, its rails taking over from them.
      const gap: [number, number] = [o, o + WAY];
      p.blocks[l.low].open.push([l.axis === 2 ? 3 : 2, ...gap]);
      p.blocks[hi].open.push([l.axis === 2 ? 1 : 0, ...gap]);
      const [b, j] = crossing(l, p.blocks, o);
      brushes.push(...b);
      jumps.push(...j);
      // The routes' points: near the far end of each side's kept roof, on the lane's middle.
      const [u0, u1] = l.axis === 2 ? [zl[1], zh[3]] : [zl[0], zh[2]];
      passes.push({
        link: l,
        ends: ends(l, p.blocks, o, u0 + SHORT, u1 - SHORT),
        ...(j.length ? { jumps: [j[0], j[1]] as [Jump, Jump] } : {}),
      });
      placed = true;
    }
    if (placed) {
      built.push(l);
    } else if (l.tree) {
      return undefined;
    }
  }
  // Two ways onto the plaza at least.
  if (built.filter(l => l.a === p.plaza || l.b === p.plaza).length < 2) {
    return undefined;
  }
  p.links = built;
  return { brushes, jumps, passes };
};
