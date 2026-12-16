// The map's pure logic: what each node shows, where the dots of a path fall, and where the hero
// stands at a time of his walk. No DOM: the drawing reads these.
import { STAGES } from '../../../src/client/campaign/data';
import type { Campaign } from '../../../src/client/campaign/state';
import { DOT_CLEAR, DOT_GAP, NODES, WALK_DELAY, WALK_SPEED } from './data';
import type { Pt } from './data';

/** A node won, the one to play, or not reached yet; the palace stays locked. */
export type NodeState = 'won' | 'current' | 'locked';

/** The state of each node, the stages' then the palace's. */
export const nodeStates = (c: Campaign): NodeState[] =>
  NODES.map((_, i) =>
    i < STAGES.length && i < c.stage
      ? 'won'
      : i == c.stage && i < STAGES.length
        ? 'current'
        : 'locked',
  );

/** The length of a path, in map pixels. */
export const lengthOf = (path: readonly Pt[]): number => {
  let d = 0;
  for (let i = 1; i < path.length; i++) {
    d += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  }
  return d;
};

/** The point at distance `d` along a path, held at its ends, and the way it heads there. */
export const pointAt = (path: readonly Pt[], d: number): Pt & { dx: number; dy: number } => {
  let left = Math.max(0, d);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len == 0) {
      continue;
    }
    if (left <= len || i == path.length - 1) {
      const k = Math.min(1, left / len);
      return {
        x: a.x + (b.x - a.x) * k,
        y: a.y + (b.y - a.y) * k,
        dx: (b.x - a.x) / len,
        dy: (b.y - a.y) / len,
      };
    }
    left -= len;
  }
  const end = path[path.length - 1];
  return { x: end.x, y: end.y, dx: 0, dy: 0 };
};

/** A dot of a path: where it is, rounded to a pixel, and how far along the path it lies. */
export interface Dot extends Pt {
  at: number;
}

/**
 * The dots of a path, every DOT_GAP pixels, spread evenly between its ends and none within
 * DOT_CLEAR of either end, where the nodes stand.
 */
export const dotsOf = (path: readonly Pt[]): Dot[] => {
  const len = lengthOf(path);
  const span = len - 2 * DOT_CLEAR;
  if (span < 0) {
    return [];
  }
  const n = Math.max(1, Math.round(span / DOT_GAP) + 1);
  const step = n > 1 ? span / (n - 1) : 0;
  return Array.from({ length: n }, (_, i) => {
    const at = n > 1 ? DOT_CLEAR + i * step : len / 2;
    const p = pointAt(path, at);
    return { x: Math.round(p.x), y: Math.round(p.y), at };
  });
};

/**
 * The leg to walk when the map shows: after a win that leaves a stage to play, the one from the
 * stage just won to the next. None after a defeat, at the start, or once the campaign is over.
 */
export const walkOf = (c: Campaign, justWon: boolean): number | undefined =>
  justWon && c.lives > 0 && c.stage >= 1 && c.stage < STAGES.length ? c.stage - 1 : undefined;

/** The walk at time `t` since the map showed. */
export interface WalkAt {
  /** The hero's feet. */
  x: number;
  y: number;
  /** Pixels walked: the leg's dots up to here are shown. */
  walked: number;
  /** Heading left: the sprite is mirrored. */
  left: boolean;
  /** On his way, not waiting at either end. */
  moving: boolean;
  /** Arrived: the next node is the current one. */
  done: boolean;
}

/** The whole walk's time, in seconds: the pause, then the leg at WALK_SPEED. */
export const walkTime = (path: readonly Pt[]): number => WALK_DELAY + lengthOf(path) / WALK_SPEED;

/** Whether the hero faces left at `d` along a path: the way of the last leg piece that went sideways. */
export const leftAt = (path: readonly Pt[], d: number): boolean => {
  let left = false;
  let start = 0;
  for (let i = 1; i < path.length && start <= d; i++) {
    const dx = path[i].x - path[i - 1].x;
    if (Math.abs(dx) > 1e-6) {
      left = dx < 0;
    }
    start += Math.hypot(dx, path[i].y - path[i - 1].y);
  }
  return left;
};

/** The hero on `path` at `t` seconds: still during WALK_DELAY, then walking, then arrived. */
export const walkAt = (path: readonly Pt[], t: number): WalkAt => {
  const len = lengthOf(path);
  const walked = Math.min(len, Math.max(0, (t - WALK_DELAY) * WALK_SPEED));
  const p = pointAt(path, walked);
  const done = walked >= len;
  return {
    x: p.x,
    y: p.y,
    walked,
    left: leftAt(path, walked),
    moving: walked > 0 && !done,
    done,
  };
};
