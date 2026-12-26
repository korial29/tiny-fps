// The player cylinder against the boxes: push out, slide, jostle other bodies, floor and ceiling spans.
import { PLAYER_H, PLAYER_R, STEP_H } from '../constants/core';
import { CROWD_MAX, CROWD_PUSH } from '../constants/movement';
import { ground } from '../relief';
import { atPoint, bodyTop, near } from '../world';
import type { Brush, World } from '../world';
import { clamp } from '../maths/clamp';
import { EPS, SKIN, sqrt, len } from './maths';
import type { Pos } from './maths';

/**
 * Whether the brush stops a body of height h whose feet are at y when it walks sideways into it: a
 * bound (Brush.sheer) at any height over its foot, so nobody gets over it.
 */
export const blocks = (b: Brush, y: number, h: number): boolean =>
  bodyTop(b) > y + STEP_H + SKIN && b.min[1] < y + h - SKIN;

/** The closest point of the brush footprint to (x, z), as the offset from it to (x, z). */
export const gap = (b: Brush, x: number, z: number): [dx: number, dz: number] => [
  x - clamp(x, b.min[0], b.max[0]),
  z - clamp(z, b.min[2], b.max[2]),
];

/**
 * Pushes the player out of every brush that blocks it and that the circle overlaps, deepest first
 * (up to 4 passes: two walls in a corner settle in two). The push is along the vector from the
 * closest point of the box, so against a side it is the normal (the other axis keeps moving: the
 * slide) and at an edge it is radial: a player running at a corner slides round it. Deepest first
 * matters on a flat wall made of several boxes: the corner of the next box is always shallower
 * than the normal push of the box the player is on, so it never pulls him back along the wall.
 * A centre inside a footprint (it never gets there by walking, see below) leaves by the nearest
 * side. Returns the whole push, for the caller to take the speed into the wall away.
 *
 * Tunnelling is impossible: a step is at most the xeno's dash, DASH_SPEED * XENO_DASH / TICK_HZ
 * = 0.37 m (a man's 0.27), and each push leaves
 * the centre at least PLAYER_R = 0.4 m from the footprint of every box it started beside, so a
 * step of that size cannot bring the centre across one, however thin. The candidates come from
 * near() with twice PLAYER_R, enough for the one push of at most PLAYER_R that matters.
 */
export const push = (p: Pos, w: World, h: number): [x: number, z: number] =>
  shove(p, w, h, PLAYER_R);

/**
 * push() for a circle of radius r: a rover's body is a few of them. What flies `over` an open map
 * (WorldDef.open) meets a bound at its real height: its parapets only hold those on the ground.
 */
export const shove = (
  p: Pos,
  w: World,
  h: number,
  r: number,
  over = false,
): [x: number, z: number] => {
  const { brushes } = w.def;
  const ids = near(w, p.x, p.z, 2 * r);
  const reach = (r - EPS) ** 2;
  let [tx, tz] = [0, 0];
  for (let pass = 0; pass < 4; pass++) {
    let best = 0;
    let px = 0;
    let pz = 0;
    for (const i of ids) {
      const b = brushes[i];
      if (!blocks(b, p.y, h) || (over && b.max[1] <= p.y)) {
        continue;
      }
      const [dx, dz] = gap(b, p.x, p.z);
      const d2 = dx * dx + dz * dz;
      if (d2 >= reach) {
        continue;
      }
      if (d2) {
        const d = sqrt(d2);
        if (r - d > best) {
          best = r - d;
          px = (dx / d) * best;
          pz = (dz / d) * best;
        }
        continue;
      }
      // Centre inside: the nearest of the four sides, then the radius beyond it.
      const out: [number, number, number][] = [
        [p.x - b.min[0], -1, 0],
        [b.max[0] - p.x, 1, 0],
        [p.z - b.min[2], 0, -1],
        [b.max[2] - p.z, 0, 1],
      ];
      const [m, nx, nz] = out.reduce((a, c) => (c[0] < a[0] ? c : a));
      if (m + r > best) {
        best = m + r;
        [px, pz] = [nx * best, nz * best];
      }
    }
    if (!best) {
      break;
    }
    p.x += px;
    p.z += pz;
    tx += px;
    tz += pz;
  }
  return [tx, tz];
};

/**
 * A solid that moves, which the players walk into and stand on: a rover's body (hull(), rover.ts).
 * The stadium of radius r round the segment a to b on the floor plane, from the height of the
 * segment (between those of a and b) up h.
 */
export interface Body {
  a: [x: number, y: number, z: number];
  b: [x: number, y: number, z: number];
  r: number;
  h: number;
  /**
   * Another player (crowd.ts): pushed out of only by CROWD_PUSH of the overlap a step, at most
   * CROWD_MAX, from any height that overlaps his (no STEP_H to step onto him), and never a floor
   * or a ceiling (span()): one who drops on a head slides off it.
   */
  soft?: boolean;
  /** An enemy of the mover's: the katana's cuts step toward him (gun/lunge.ts stepIn()). */
  foe?: boolean;
}

/** The offset from the closest point of a body's axis to (x, z), and the height of its bottom there. */
export const gapTo = (o: Body, x: number, z: number): [dx: number, dz: number, y: number] => {
  const [[ax, ay, az], [bx, by, bz]] = [o.a, o.b];
  const [ux, uz] = [bx - ax, bz - az];
  const l2 = ux * ux + uz * uz;
  const t = l2 ? clamp(((x - ax) * ux + (z - az) * uz) / l2, 0, 1) : 0;
  return [x - ax - t * ux, z - az - t * uz, ay + t * (by - ay)];
};

/** A conservative horizontal bound around a body's axis, expanded by the other radius. */
export const nearBody = (o: Body, x: number, z: number, radius: number): boolean =>
  x >= Math.min(o.a[0], o.b[0]) - radius &&
  x <= Math.max(o.a[0], o.b[0]) + radius &&
  z >= Math.min(o.a[2], o.b[2]) - radius &&
  z <= Math.max(o.a[2], o.b[2]) + radius;

/**
 * push() for the bodies: the player's circle out of each body that blocks it (as blocks() a
 * brush), along the line from its axis. A centre on the axis leaves by the body's right (a is its
 * front). A body moves on its own clock and may be deep in him: the push is as deep as it needs,
 * but for a player's (Body.soft), which pushes him out a share of the way each step.
 */
export const jostle = (p: Pos, bodies: readonly Body[], h: number): [x: number, z: number] => {
  let [tx, tz] = [0, 0];
  for (const o of bodies) {
    const r = o.r + PLAYER_R;
    if (!nearBody(o, p.x, p.z, r)) {
      continue;
    }
    const [dx, dz, y] = gapTo(o, p.x, p.z);
    const d2 = dx * dx + dz * dz;
    const over = o.soft ? SKIN : STEP_H + SKIN;
    if (d2 >= (r - EPS) ** 2 || y + o.h <= p.y + over || y >= p.y + h - SKIN) {
      continue;
    }
    const d = sqrt(d2);
    const [ux, uz] = [o.b[0] - o.a[0], o.b[2] - o.a[2]];
    const l = len(ux, uz);
    // A player on another's axis (both on one spot) leaves along +x: the other, stepping next,
    // then finds him on that side and leaves along -x.
    const [nx, nz] = d ? [dx / d, dz / d] : l ? [uz / l, -ux / l] : [1, 0];
    const m = o.soft ? Math.min(CROWD_MAX, CROWD_PUSH * (r - d)) : r - d;
    p.x += nx * m;
    p.z += nz * m;
    tx += nx * m;
    tz += nz * m;
  }
  return [tx, tz];
};

/**
 * The floor and the ceiling under the player: the highest top the player can stand on (at most
 * STEP_H above the feet) and the lowest bottom above the head, among the boxes and the bodies the
 * circle overlaps; the other players (Body.soft) are neither.
 * Every top between the feet and the fall is a candidate and so is every bottom above the head,
 * however far: a fall of any speed stops on the first top under the circle, and a rise (at most
 * DOUBLE_JUMP_SPEED / TICK_HZ = 0.12 m a step) cannot pass a bottom. Only a corner clipped by under a
 * millimetre of overlap at one end of a step and none at the other could slip past.
 */
export const span = (
  p: Pos,
  w: World,
  h: number,
  bodies: readonly Body[] = [],
): [floor: number, ceil: number] => {
  const { brushes } = w.def;
  const reach = (PLAYER_R - EPS) ** 2;
  // The relief is a floor whatever its height: a body is never inside the ground.
  let floor = ground(w, p.x, p.z);
  let ceil = Infinity;
  for (const i of near(w, p.x, p.z, PLAYER_R)) {
    const b = brushes[i];
    const [dx, dz] = gap(b, p.x, p.z);
    if (dx * dx + dz * dz >= reach) {
      continue;
    }
    if (bodyTop(b) <= p.y + STEP_H + SKIN) {
      floor = Math.max(floor, b.max[1]);
    } else if (b.min[1] >= p.y + h - SKIN) {
      ceil = Math.min(ceil, b.min[1]);
    }
  }
  for (const o of bodies) {
    if (o.soft || !nearBody(o, p.x, p.z, o.r + PLAYER_R)) {
      continue;
    }
    const [dx, dz, y] = gapTo(o, p.x, p.z);
    if (dx * dx + dz * dz >= (o.r + PLAYER_R - EPS) ** 2) {
      continue;
    }
    if (y + o.h <= p.y + STEP_H + SKIN) {
      floor = Math.max(floor, y + o.h);
    } else if (y >= p.y + h - SKIN) {
      ceil = Math.min(ceil, y);
    }
  }
  return [floor, ceil];
};

/**
 * The highest floor under the point (x, z) at most as high as y: the ground of the relief, or the
 * top of a brush the point is over. For a rover's wheel.
 */
export const floorAt = (w: World, x: number, z: number, y: number): number => {
  let floor = ground(w, x, z);
  for (const i of atPoint(w, x, z)) {
    const b = w.def.brushes[i];
    const { min, max } = b;
    if (x >= min[0] && x <= max[0] && z >= min[2] && z <= max[2] && bodyTop(b) <= y) {
      floor = Math.max(floor, max[1]);
    }
  }
  return floor;
};

/** Whether a standing body fits where the player is: no ceiling or box within PLAYER_H. */
export const canStand = (p: Pos, w: World): boolean => {
  const reach = (PLAYER_R - EPS) ** 2;
  return near(w, p.x, p.z, PLAYER_R).every(i => {
    const b = w.def.brushes[i];
    const [dx, dz] = gap(b, p.x, p.z);
    return dx * dx + dz * dz >= reach || !blocks(b, p.y, PLAYER_H);
  });
};

/** Whether no box meets the circle at (x, z) between the heights y0 and y1. */
export const clear = (w: World, x: number, z: number, y0: number, y1: number): boolean => {
  const reach = (PLAYER_R - EPS) ** 2;
  return near(w, x, z, PLAYER_R).every(i => {
    const b = w.def.brushes[i];
    const [dx, dz] = gap(b, x, z);
    return dx * dx + dz * dz >= reach || bodyTop(b) <= y0 || b.min[1] >= y1;
  });
};
