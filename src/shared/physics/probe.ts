// What is around the player: the walls and ledges it can take, and what is under it.
import {
  CLIMB_INSET,
  GRAB_FACING,
  GRAB_GAP,
  GRAB_MAX,
  GRAB_MIN,
  GRAB_REACH,
  HANG_H,
  JUMP_BUFFER_TICKS,
  ROLL_MIN_SPEED,
  ROLL_TICKS,
  ROLL_WINDOW,
  SPRINT_SPEED,
  WALL_REACH,
} from '../constants/movement';
import { PLAYER_H, PLAYER_R, STEP_H } from '../constants/core';
import { CLING_HOLD } from '../constants/health';
import { MODE } from '../types';
import type { PlayerState } from '../types';
import { near } from '../world';
import type { Brush, World } from '../world';
import { DT, SKIN, TOUCH, forward, f32, TOWARD } from './maths';
import type { Pos } from './maths';
import { span, clear, floorAt } from './collision';
import { big, gravity } from './state';

/**
 * The axis of a side (0 for x, 2 for z, the index into a brush corner) and the sign toward it,
 * with the player's coordinate on that axis and on the other one.
 */
export const along = (p: Pos, side: number) => {
  const [nx, nz] = TOWARD[side];
  const a = nx ? 0 : 2;
  return { a, o: 2 - a, sign: nx || nz, c: nx ? p.x : p.z, co: nx ? p.z : p.x };
};

/**
 * The distance of the circle's centre to the face of the brush that looks at the player on
 * `side`, when the centre is beside that face (not past its end) and the face is within reach of
 * the cylinder; else undefined. `wide` lets the centre be that far past the face's ends.
 */
export const faceDist = (
  b: Brush,
  p: Pos,
  side: number,
  reach: number,
  wide = 0,
): number | undefined => {
  const { a, o, sign, c, co } = along(p, side);
  const dist = ((sign > 0 ? b.min[a] : b.max[a]) - c) * sign;
  return dist >= PLAYER_R - TOUCH &&
    dist <= PLAYER_R + reach &&
    co >= b.min[o] - wide &&
    co <= b.max[o] + wide
    ? dist
    : undefined;
};

/**
 * The gap between the cylinder and a wall on `side` that covers the body from the knees to the
 * head and is within WALL_REACH (the nearest one), or undefined when there is none. Never a bound
 * (Brush.sheer: nobody runs along it). With `grip`, only a wall the xenomorph can hold: never a
 * `slick` one.
 */
export const wallGap = (p: Pos, w: World, side: number, grip = false): number | undefined => {
  let best: number | undefined;
  for (const i of near(w, p.x, p.z, PLAYER_R + WALL_REACH)) {
    const b = w.def.brushes[i];
    const d = faceDist(b, p, side, WALL_REACH);
    if (
      d !== undefined &&
      !b.sheer &&
      !(grip && b.slick) &&
      b.min[1] < p.y + STEP_H &&
      b.max[1] > p.y + PLAYER_H
    ) {
      best = Math.min(best ?? Infinity, Math.max(0, d - PLAYER_R));
    }
  }
  return best;
};

export interface Ledge {
  side: number;
  /** Height of the top. */
  top: number;
  /** Where the body hangs: the centre coordinate on the axis of the side. */
  hang: number;
  /**
   * Where a swimmer's centre goes across the side's axis when he takes hold: in front of the top,
   * CORNER_IN from its end, when he took it by its corner (beside it); else where he is.
   */
  across?: number;
}

/** How far in from a top's end a swimmer who took it by its corner climbs onto it (m). */
const CORNER_IN = 0.1;
/** How far the cylinder may be off a corner for a swimmer to take it (m), and the cosine of how far he may look off it. */
const [CORNER_TOUCH, CORNER_LOOK] = [0.05, 0.9];

/**
 * A swimmer's hold on a box's corner: the centre beside the face on `side` (past its end) and in
 * front of its plane, the cylinder against the corner (within CORNER_TOUCH) and the look (fx, fz)
 * at it (within CORNER_LOOK). Swimming straight at a corner of a rock's boxes, he is stopped on it
 * with his centre past both faces' ends (the islets' boxes follow their walls within 0.16 m, the
 * user, 2026-12-11). Returns where his centre goes across the axis, in front of the top; else
 * undefined. Any wider, a bot swimming along a wall to its way out took a corner on the way.
 */
const cornerHold = (b: Brush, p: Pos, side: number, fx: number, fz: number): number | undefined => {
  const { a, o, sign, c, co } = along(p, side);
  const dist = ((sign > 0 ? b.min[a] : b.max[a]) - c) * sign;
  const past = co < b.min[o] ? b.min[o] - co : co - b.max[o];
  const d = Math.sqrt(dist * dist + past * past);
  if (dist < 0 || past <= 0 || d > PLAYER_R + CORNER_TOUCH) {
    return undefined;
  }
  // The look along the side's axis and across it, toward the corner.
  const [la, lo] = a === 0 ? [fx, fz] : [fz, fx];
  const toward = (la * sign * dist + lo * (co < b.min[o] ? 1 : -1) * past) / d;
  if (toward < CORNER_LOOK) {
    return undefined;
  }
  const inset = Math.min(CORNER_IN, (b.max[o] - b.min[o]) / 2);
  return co < b.min[o] ? b.min[o] + inset : b.max[o] - inset;
};

/**
 * The highest ledge the player can catch: on a side he faces and is not locked out of, a top
 * GRAB_MIN to GRAB_MAX above the feet on a box that goes down at least 0.25 m under it, with the
 * hands' reach (GRAB_REACH) from the cylinder, the body clear while it hangs and rises, and the
 * top clear above where the climb ends. A swimmer (`afloat`) climbs straight out, never hangs: the
 * hanging body's room is not asked for, and his hands find a top beside him, within his width, on
 * a rock's stepped wall; with none, he takes a top by its corner (cornerHold()).
 */
export const ledgeAt = (p: PlayerState, w: World, afloat = false): Ledge | undefined =>
  catchAt(p, w, afloat, false) ?? (afloat ? catchAt(p, w, true, true) : undefined);

/** ledgeAt() on the tops' faces, or with `corners` (a swimmer who has none) on their corners only. */
const catchAt = (
  p: PlayerState,
  w: World,
  afloat: boolean,
  corners: boolean,
): Ledge | undefined => {
  const [fx, fz] = forward(p.yaw);
  let best: Ledge | undefined;
  for (let side = 1; side <= 4; side++) {
    const [nx, nz] = TOWARD[side];
    if (side === p.wall || fx * nx + fz * nz < GRAB_FACING) {
      continue;
    }
    const { a, sign } = along(p, side);
    for (const i of near(w, p.x, p.z, PLAYER_R + GRAB_REACH)) {
      const b = w.def.brushes[i];
      const top = b.max[1];
      const dy = top - p.y;
      // A bound's top (Brush.sheer) is no ledge: nobody climbs onto it.
      const across = corners ? cornerHold(b, p, side, fx, fz) : undefined;
      if (
        b.sheer ||
        (corners
          ? across === undefined
          : faceDist(b, p, side, GRAB_REACH, afloat ? PLAYER_R : 0) === undefined) ||
        dy < GRAB_MIN ||
        dy > GRAB_MAX ||
        b.min[1] > top - 0.25 ||
        (best && best.top >= top)
      ) {
        continue;
      }
      const face = sign > 0 ? b.min[a] : b.max[a];
      const hang = face - sign * (PLAYER_R + GRAB_GAP);
      const land = face + sign * CLIMB_INSET;
      const [hx, hz] = a === 0 ? [hang, p.z] : [p.x, hang];
      const [lx, lz] = a === 0 ? [land, across ?? p.z] : [across ?? p.x, land];
      if (
        (afloat || clear(w, hx, hz, Math.min(p.y, top - HANG_H) + SKIN, top + PLAYER_H)) &&
        clear(w, lx, lz, top + SKIN, top + PLAYER_H)
      ) {
        best = across === undefined ? { side, top, hang } : { side, top, hang, across };
      }
    }
  }
  return best;
};

/** Whether the centre is over the top of the ledge, CLIMB_INSET in from its edge. */
export const over = (p: PlayerState, w: World): boolean => {
  const { a, o, sign, c, co } = along(p, p.wall);
  return near(w, p.x, p.z, 0).some(i => {
    const b = w.def.brushes[i];
    const depth = sign > 0 ? c - b.min[a] : b.max[a] - c;
    return f32(b.max[1]) === p.edge && co >= b.min[o] && co <= b.max[o] && depth >= CLIMB_INSET;
  });
};

/**
 * Whether the player falls onto the floor under him within ROLL_WINDOW / 2 ticks, from a big drop
 * (big()) for a class jumping at `jump`, with that floor running on along his way for `room` ticks
 * of the roll at his speed (up to the sprint's): the moment to press crouch and roll (MODE.ROLL),
 * as the bots do. The whole roll by default; ROLL_LOCK when a jump will take him out of it; false
 * for any floor. On a floor too short for it the roll would carry him off: he lands hard instead.
 */
export const rollSoon = (
  p: PlayerState,
  w: World,
  jump: number,
  room: number | false = ROLL_TICKS,
): boolean => {
  if (p.mode !== MODE.AIR || p.vy >= 0) {
    return false;
  }
  const [floor] = span(p, w, PLAYER_H);
  const [h, g, t] = [p.y - floor, gravity(w), (ROLL_WINDOW / 2) * DT];
  if (h > -p.vy * t + 0.5 * g * t * t || !big(Math.sqrt(p.vy * p.vy + 2 * g * h), w, jump)) {
    return false;
  }
  if (room === false) {
    return true;
  }
  const v = Math.hypot(p.vx, p.vz);
  const run = Math.max(ROLL_MIN_SPEED, Math.min(v, SPRINT_SPEED)) * room * DT;
  const [dx, dz] = v > 0.1 ? [p.vx / v, p.vz / v] : forward(p.yaw);
  for (let d = 0.5; d <= run + PLAYER_R; d += 0.5) {
    if (Math.abs(floorAt(w, p.x + dx * d, p.z + dz * d, floor + STEP_H) - floor) > STEP_H) {
      return false;
    }
  }
  return true;
};

/** Whether the player will be back on a floor within the jump buffer: a press now is kept for it. */
export const landingSoon = (p: PlayerState, w: World): boolean => {
  if (p.vy >= 0) {
    return false;
  }
  const [floor] = span(p, w, PLAYER_H);
  const t = JUMP_BUFFER_TICKS * DT;
  return p.y - floor <= -p.vy * t + 0.5 * gravity(w) * t * t;
};

interface Hold {
  /** The gap between the cylinder and the wall. */
  gap: number;
  /** The highest top of the wall, and where its face is on the side's axis. */
  top: number;
  face: number;
}

/**
 * The wall on `side` the xenomorph can hold: faces within WALL_REACH that rise CLING_HOLD over its
 * feet and start under its head, none `slick` nor `sheer` (the user, 2026-12-06: on Landfall it
 * climbed the forest's 40 m solid and walked over the trees); undefined when there is none.
 */
export const holdAt = (p: Pos, w: World, side: number): Hold | undefined => {
  const { a, sign } = along(p, side);
  let best: Hold | undefined;
  for (const i of near(w, p.x, p.z, PLAYER_R + WALL_REACH)) {
    const b = w.def.brushes[i];
    const d = faceDist(b, p, side, WALL_REACH);
    if (
      d !== undefined &&
      !b.slick &&
      !b.sheer &&
      b.max[1] > p.y + CLING_HOLD &&
      b.min[1] < p.y + PLAYER_H
    ) {
      const gap = Math.max(0, d - PLAYER_R);
      best = {
        gap: Math.min(best?.gap ?? Infinity, gap),
        top: Math.max(best?.top ?? -Infinity, b.max[1]),
        face: sign > 0 ? b.min[a] : b.max[a],
      };
    }
  }
  return best;
};
