// A bot at a jeep's wheel under its commander's orders (the user, 2026-12-22): the shortest way with
// room for it (grid.ts), slower through the bends, round the vehicles it meets, never over an edge.
// It drives with a player's own keys and look (rover/drive.ts). Its gunner fires on the move
// (bot/ride.ts passenger()). Pure but for its memory of its way, no DOM (jeep.test.ts).
import type { Intent } from '../../bot/types';
import { flat, toward, turn } from '../../bot/geometry';
import { TICK_HZ } from '../../constants/core';
import type { Vec3 } from '../../nav';
import { forward } from '../../physics';
import { vacant } from '../../rover/vacant';
import { KEY } from '../../types';
import type { Rover } from '../../types';
import type { World } from '../../world';
import { blocked } from '../cover';
import {
  BACK_UP,
  BEND,
  BRAKES,
  CRAWL,
  FAST,
  GRIP,
  LOOK,
  LOOK_V,
  MEET,
  MOVED,
  NARROW,
  RANGE,
  REPLAN,
  ROUND,
  STUCK,
  THERE,
  WALL,
  WIDE,
} from './data';
import { gridOf, roomAt, straight, wayOf } from './grid';

/** What a jeep is about this tick: a spot to drive to, a foe to stop within range of, or neither: it stands. */
export interface Errand {
  to?: Vec3;
  foe?: { x: number; y: number; z: number };
}

/** The chest of a foe, and the gunner's eyes over the jeep's middle. */
const [CHEST, EYES] = [1, 1.2];

export const createJeep = (w: World) => {
  const grid = gridOf(w);
  let way: Vec3[] = [];
  /** The point of `way` it drives to now, where the way goes and when it was planned. */
  let next = 0;
  let goal: Vec3 | undefined;
  let planned = -Infinity;
  /** Ticks it has stood while it meant to drive, and when it stops backing out. */
  let still = 0;
  let back = -Infinity;
  /** Turning round where there is no room to: when it stops going forward, and the ticks it has met a wall for. */
  let fore = -Infinity;
  let met = 0;
  const against = (speed: number) => {
    met = speed < 0.3 ? met + 1 : 0;
    if (met < WALL * TICK_HZ) {
      return false;
    }
    met = 0;
    return true;
  };

  /** Standing: the brake, then the handbrake. */
  const stand = (r: Rover): Intent => {
    const [fx, fz] = forward(r.yaw);
    const v = r.vx * fx + r.vz * fz;
    still = 0;
    return {
      keys: v > 1 ? KEY.BACK : v < -1 ? KEY.FORWARD : KEY.JUMP,
      yaw: r.yaw,
      pitch: 0,
    };
  };

  const plan = (r: Rover, to: Vec3, t: number) => {
    way = wayOf(w, [r.x, r.y, r.z], to) ?? [];
    [next, goal, planned] = [0, to, t];
  };

  /** The point `ahead` metres on along the way from the jeep. */
  const along = (r: Rover, ahead: number): Vec3 => {
    let from: Vec3 = [r.x, r.y, r.z];
    let left = ahead;
    for (let k = next; k < way.length; k++) {
      const d = flat(from[0], from[2], way[k][0], way[k][2]);
      if (d > left) {
        const s = left / d;
        return [
          from[0] + (way[k][0] - from[0]) * s,
          way[k][1],
          from[2] + (way[k][2] - from[2]) * s,
        ];
      }
      left -= d;
      from = way[k];
    }
    return from;
  };

  /** The speed it may have now: every bend ahead, and the way's end, taken at theirs. */
  const allowed = (r: Rover): number => {
    let from: Vec3 = [r.x, r.y, r.z];
    let [s, v] = [0, FAST];
    let yaw = r.yaw;
    for (let k = next; k < way.length && s < 40; k++) {
      const d = flat(from[0], from[2], way[k][0], way[k][2]);
      const on = d > 0.5 ? toward(from[0], from[2], way[k][0], way[k][2]) : yaw;
      // The bend at the way's last point, its radius by how sharp it is and how early it is cut.
      const off = Math.abs(turn(yaw, on));
      if (k > next && off > 0.05) {
        const bend = Math.max(BEND, Math.sqrt((GRIP * (LOOK + 1)) / (2 * Math.sin(off / 2))));
        v = Math.min(v, Math.sqrt(bend * bend + 2 * BRAKES * Math.max(0, s - 2)));
      }
      s += d;
      [from, yaw] = [way[k], on];
    }
    const end = way.length ? s : 0;
    return Math.min(v, s < 40 ? Math.sqrt(2 * BRAKES * Math.max(0, end - THERE / 2)) : FAST);
  };

  /** `to`, moved aside of the nearest vehicle on the way there: round its right when it is dead ahead. */
  const round = (r: Rover, to: Vec3, fleet: readonly Rover[]): Vec3 | undefined => {
    const d = flat(r.x, r.z, to[0], to[2]) || 1;
    const [ux, uz] = [(to[0] - r.x) / d, (to[2] - r.z) / d];
    for (const o of fleet) {
      if (o === r || vacant(o) || Math.abs(o.y - r.y) > 3) {
        continue;
      }
      const [dx, dz] = [o.x - r.x, o.z - r.z];
      // Ahead of it, and to its right.
      const [a, b] = [dx * ux + dz * uz, dz * ux - dx * uz];
      const wide = ROUND + (o.ship ? 3 : 0);
      if (a < 0 || a > MEET || Math.abs(b) > wide) {
        continue;
      }
      for (const s of b > 0.8 ? [-1, 1] : [1, -1]) {
        const v: Vec3 = [o.x - uz * s * wide, to[1], o.z + ux * s * wide];
        if (roomAt(grid, v[0], v[2]) > WIDE - 0.8) {
          return v;
        }
      }
    }
    return undefined;
  };

  return {
    /** Metres of way left, 0 with none. */
    left: (r: Rover): number =>
      way
        .slice(next)
        .reduce(([s, x, z], p) => [s + flat(x, z, p[0], p[2]), p[0], p[2]], [0, r.x, r.z] as [
          number,
          number,
          number,
        ])[0],
    /** The driver's input at tick `t`. */
    think(r: Rover, e: Errand, t: number, fleet: readonly Rover[]): Intent {
      const { foe } = e;
      const to: Vec3 | undefined = foe ? [foe.x, foe.y, foe.z] : e.to;
      const sees =
        !!foe &&
        flat(r.x, r.z, foe.x, foe.z) < RANGE &&
        !blocked(w, [r.x, r.y + EYES, r.z], [foe.x, foe.y + CHEST, foe.z]);
      if (!to || sees) {
        return stand(r);
      }
      const moved = goal ? flat(goal[0], goal[2], to[0], to[2]) : Infinity;
      if (moved > (foe ? MOVED : 0.5) && t - planned > (goal && foe ? REPLAN * TICK_HZ : 0)) {
        plan(r, to, t);
      }
      const speed = Math.hypot(r.vx, r.vz);
      const [fx, fz] = forward(r.yaw);
      // Past the points it has come up to, or gone by.
      while (next < way.length - 1) {
        const [p, q] = [way[next], way[next + 1]];
        const gone = (r.x - p[0]) * (q[0] - p[0]) + (r.z - p[2]) * (q[2] - p[2]) > 0;
        const d = flat(r.x, r.z, p[0], p[2]);
        if (d > 2 && !(gone && d < 8)) {
          break;
        }
        next++;
      }
      const end = way.at(-1);
      if (!end || flat(r.x, r.z, end[0], end[2]) < THERE) {
        return stand(r);
      }
      const aside = round(r, along(r, Math.min(MEET, LOOK + LOOK_V * speed + 4)), fleet);
      let at = aside ?? along(r, LOOK + LOOK_V * speed);
      // Turned so wide that something stands between it and its way: a new way from where it is.
      const cut = !aside && !straight(grid, [r.x, r.y, r.z], at, NARROW);
      if (cut && t - planned > TICK_HZ / 3) {
        plan(r, to, t);
        at = along(r, LOOK);
      }
      const yaw = toward(r.x, r.z, at[0], at[2]);
      const err = Math.abs(turn(r.yaw, yaw));
      if (t < back) {
        if (!against(speed)) {
          // Backing out, its nose coming round toward its way.
          return { keys: KEY.BACK, yaw, pitch: 0 };
        }
        // Something behind it: forward again, a little farther round.
        [back, fore] = [-Infinity, t + BACK_UP * TICK_HZ];
      }
      if (t < fore && err > 0.9) {
        if (!against(speed)) {
          return { keys: speed < BEND ? KEY.FORWARD : 0, yaw, pitch: 0 };
        }
        [back, fore] = [t + BACK_UP * TICK_HZ, -Infinity];
        return { keys: KEY.BACK, yaw, pitch: 0 };
      }
      still = speed < CRAWL ? still + 1 : 0;
      if (still > STUCK * TICK_HZ) {
        still = 0;
        back = t + BACK_UP * TICK_HZ;
        plan(r, to, t);
        return { keys: KEY.BACK, yaw, pitch: 0 };
      }
      // Its way behind it and no floor ahead to turn round on: backward first.
      if (err > 1.6 && speed < 4 && roomAt(grid, r.x + fx * 5, r.z + fz * 5) < WIDE + 1) {
        back = t + BACK_UP * TICK_HZ;
        return { keys: KEY.BACK, yaw, pitch: 0 };
      }
      const want = Math.min(allowed(r), err > 0.9 ? BEND : FAST, aside ? 10 : cut ? BEND : FAST);
      const keys = speed < want ? KEY.FORWARD : speed > want + 1.5 ? KEY.BACK : 0;
      return { keys, yaw, pitch: 0 };
    },
  };
};

export type Jeep = ReturnType<typeof createJeep>;
