// A turn's replay on the map, as a timeline: the player's changes first, then the rivals', each
// with its arrow (an enemy's) and its colour spreading from the border it was taken across. Pure:
// times, owners and pixel distances; the drawing reads them frame by frame.
import { NEIGHBOURS, NEUTRAL } from '../../../src/client/conquest/data';
import type { Change } from '../../../src/client/conquest/types';
import { H, RAID_REACH, REPLAY, W } from './data';
import type { Pt } from './data';
import { indexOf, links } from './territories';
import type { Areas } from './territories';

export interface Step {
  change: Change;
  /** The territory's index on the map. */
  index: number;
  /** The owners before this step, by territory id. */
  before: Record<string, number>;
  /** The territories the new owner came from: held by it and next to this one, before the step. */
  attackers: number[];
  /** An enemy's change: the arrow from its attacker (or from the wild for a raid) to the target. */
  arrow?: { from: Pt; to: Pt };
  /** When the step starts, its colour starts spreading, and it ends, in seconds from the replay's start. */
  start: number;
  spread: number;
  end: number;
}

/** The owners before a turn's changes: the changes undone from the last. */
export const ownersBefore = (
  after: Record<string, number>,
  log: readonly Change[],
): Record<string, number> => {
  const o = { ...after };
  for (let i = log.length - 1; i >= 0; i--) {
    o[log[i].territory] = log[i].from;
  }
  return o;
};

/** The player's changes first, then the others, each group in the log's order. */
export const ordered = (log: readonly Change[], role: number): Change[] => {
  const mine = (c: Change) => c.cause == 'attack' && c.to == role;
  return [...log.filter(mine), ...log.filter(c => !mine(c))];
};

/** Where a raid comes from: out of the wild, away from the map's middle. */
export const wild = (to: Pt, reach: number = RAID_REACH): Pt => {
  const dx = to.x - W / 2;
  const dy = to.y - H / 2;
  const d = Math.hypot(dx, dy) || 1;
  return {
    x: Math.round(Math.min(W - 4, Math.max(4, to.x + (dx / d) * reach))),
    y: Math.round(Math.min(H - 4, Math.max(4, to.y + (dy / d) * reach))),
  };
};

/** The timeline of a turn's changes, ending on the owners `after`. */
export const plan = (
  areas: Areas,
  log: readonly Change[],
  after: Record<string, number>,
  role: number,
): Step[] => {
  const owners = ownersBefore(after, log);
  const touching = new Set(areas.borders.map(([a, b]) => `${a}|${b}`));
  const shares = (a: string, b: string) => touching.has(`${a}|${b}`) || touching.has(`${b}|${a}`);
  let t = 0;
  return ordered(log, role).map(change => {
    const index = indexOf(change.territory);
    const before = { ...owners };
    const near = NEIGHBOURS[change.territory] ?? [];
    const held = change.to == NEUTRAL ? [] : near.filter(n => before[n] == change.to);
    // A neighbour across a shared border first, a linked one after.
    held.sort((a, b) => Number(shares(b, change.territory)) - Number(shares(a, change.territory)));
    const attackers = held.map(indexOf);
    // The player's own gains, his attack and a surrender, come with no arrow.
    const enemy = change.cause != 'attack' && change.cause != 'surrender';
    const to = areas.anchors[index];
    const arrow = !enemy
      ? undefined
      : attackers.length
        ? { from: areas.anchors[attackers[0]], to }
        : change.cause == 'raid'
          ? { from: wild(to), to }
          : undefined;
    const start = t;
    const spread = start + (arrow ? REPLAY.arrow : REPLAY.lead);
    const end = spread + REPLAY.spread;
    t = end + REPLAY.hold;
    owners[change.territory] = change.to;
    return { change, index, before, attackers, arrow, start, spread, end };
  });
};

/** The replay's whole length, in seconds. */
export const lengthOf = (steps: readonly Step[]): number =>
  steps.length ? steps[steps.length - 1].end + REPLAY.hold : 0;

/**
 * The start a replay takes when hurried at `now` (ms, performance.now()): its clock past the last
 * step, so the next frame completes every step (the user, 2026-12-18: a faster conquest).
 */
export const hurriedStart = (steps: readonly Step[], now: number): number =>
  now - (lengthOf(steps) + 1) * 1000;

/** How far a step has gone at `t`: 0 before its start, the arrow, then the spread to 1. */
export const progress = (s: Step, t: number): { arrow: number; spread: number } => ({
  arrow: Math.min(1, Math.max(0, (t - s.start) / Math.max(1e-6, s.spread - s.start))),
  spread: Math.min(1, Math.max(0, (t - s.spread) / (s.end - s.spread))),
});

/**
 * The pixels of territory `index` the new colour spreads from: its border with the attackers,
 * else a link's end on it, else its whole edge (a raid or an uprising, coming from all round).
 */
export const sourcesOf = (areas: Areas, index: number, attackers: readonly number[]): number[] => {
  const { at, cells, edge } = areas;
  const from = new Set(attackers);
  // Next to an attacker, across the border (1 pixel) or a cleared gap (a few).
  const out = [...cells[index]].filter(k => {
    if (!edge[k]) {
      return false;
    }
    const x = k % W;
    const y = (k / W) | 0;
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        const u = x + i;
        const v = y + j;
        if (u >= 0 && v >= 0 && u < W && v < H && from.has(at[v * W + u])) {
          return true;
        }
      }
    }
    return false;
  });
  if (out.length) {
    return out;
  }
  for (const l of links()) {
    const end =
      l.ia == index && from.has(l.ib) ? l.from : l.ib == index && from.has(l.ia) ? l.to : 0;
    if (end) {
      return [end.y * W + end.x];
    }
  }
  return [...cells[index]].filter(k => edge[k]);
};

/** Each pixel's distance from the sources inside territory `index`, in steps; -1 outside. */
export const spreadOf = (
  areas: Areas,
  index: number,
  sources: readonly number[],
): { dist: Int32Array; max: number } => {
  const dist = new Int32Array(W * H).fill(-1);
  let front = sources.filter(k => areas.at[k] == index);
  front.forEach(k => (dist[k] = 0));
  let max = 0;
  for (let d = 1; front.length; d++) {
    const next: number[] = [];
    for (const k of front) {
      const x = k % W;
      for (const o of [x + 1 < W ? k + 1 : -1, x > 0 ? k - 1 : -1, k + W, k - W]) {
        if (o >= 0 && o < W * H && dist[o] < 0 && areas.at[o] == index) {
          dist[o] = d;
          max = d;
          next.push(o);
        }
      }
    }
    front = next;
  }
  return { dist, max };
};
