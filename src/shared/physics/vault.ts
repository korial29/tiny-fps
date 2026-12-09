// The vault over a low obstacle while running (MODE.VAULT; the user, 2026-12-08: Mirror's Edge's,
// automatic): where it starts, and its steps. The body rises onto the top before it meets the face,
// the hands carry it over with the speed kept, and it comes down beyond, or ends on the top of a
// deep one. The obstacle is found again at each step from `edge` (its top) and `wall` (its side),
// so a snapshot is enough to carry on.
import {
  AIR_JUMPS,
  CLIMB_INSET,
  COYOTE_TICKS,
  SLIDE_MIN_SPEED,
  VAULT_CLEAR,
  VAULT_DEPTH,
  VAULT_DROP,
  VAULT_FACING,
  VAULT_HIGH,
  VAULT_LEAD,
  VAULT_MAX_TICKS,
  VAULT_MIN_SPEED,
  VAULT_RISE,
} from '../constants/movement';
import { PLAYER_H, PLAYER_R, STEP_H } from '../constants/core';
import { EV, KEY, MODE, SIDE } from '../types';
import type { PlayerState } from '../types';
import { near } from '../world';
import type { World } from '../world';
import { DT, SKIN, TOWARD, f32, len } from './maths';
import type { Pos } from './maths';
import { blocks, clear, floorAt } from './collision';
import { along, faceDist } from './probe';
import type { Ctl } from './control';
import { fly } from './fly';
import { enter } from './state';

/** How far ahead (m) the run of boxes of an obstacle is looked for: past VAULT_DEPTH from any lead. */
const AHEAD = 4;
/** The gap (m) left between the far face and the cylinder where the landing beyond is checked. */
const BEYOND = 0.05;
/** The step (m) between the points where the room over the obstacle is checked. */
const PACE = 0.25;

/**
 * The obstacle of top `top` that the line the centre runs on toward `side` crosses, not yet left
 * behind by the cylinder: the distances along the way from the centre to its near face and to its
 * far one, through boxes of the same top that touch along the way (up to VAULT_DEPTH past the
 * first's near face: deeper is deep). Undefined when there is none.
 */
export const hurdle = (
  p: Pos,
  w: World,
  side: number,
  top: number,
): [near: number, far: number] | undefined => {
  const { a, o, sign, c, co } = along(p, side);
  const [nx, nz] = TOWARD[side];
  const runs: [number, number][] = [];
  for (const i of near(w, p.x + (nx * AHEAD) / 2, p.z + (nz * AHEAD) / 2, AHEAD / 2 + PLAYER_R)) {
    const b = w.def.brushes[i];
    if (b.sheer || f32(b.max[1]) !== top || co < b.min[o] || co > b.max[o]) {
      continue;
    }
    const [n, f] = sign > 0 ? [b.min[a] - c, b.max[a] - c] : [c - b.max[a], c - b.min[a]];
    if (f > -PLAYER_R) {
      runs.push([n, f]);
    }
  }
  if (!runs.length) {
    return undefined;
  }
  runs.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  const n0 = runs[0][0];
  let f0 = runs[0][1];
  for (const [n, f] of runs) {
    if (n <= f0 + SKIN && f0 - n0 <= VAULT_DEPTH) {
      f0 = Math.max(f0, f);
    }
  }
  return [n0, f0];
};

/** Whether the circle fits over the top between `from` and `to` m along the way toward `side`. */
const room = (p: Pos, w: World, side: number, top: number, from: number, to: number): boolean => {
  const [nx, nz] = TOWARD[side];
  for (let s = from; ; s = Math.min(to, s + PACE)) {
    if (!clear(w, p.x + nx * s, p.z + nz * s, top + SKIN, top + PLAYER_H)) {
      return false;
    }
    if (s >= to) {
      return true;
    }
  }
};

/**
 * Running on the ground into a low obstacle: starts the vault over it (or onto it) and returns
 * true, or false when there is none to take. Forward held at VAULT_MIN_SPEED or more, the look and
 * the run within VAULT_FACING of a side; on it, within VAULT_LEAD ticks at the speed toward it, a
 * box that rises from the feet to a top over a step and at most VAULT_HIGH up (none taller in the
 * way, and no fixture), room for the body over it, and beyond a thin one a floor at most VAULT_DROP down.
 */
export const vaultAt = (p: PlayerState, w: World, c: Ctl): boolean => {
  const speed = len(p.vx, p.vz);
  if (
    p.mode !== MODE.GROUND ||
    c.kit.xeno ||
    !c.fwd ||
    c.stumble ||
    c.jump ||
    c.dash ||
    p.buffer > 0 ||
    speed < VAULT_MIN_SPEED
  ) {
    return false;
  }
  for (let side = 1; side <= 4; side++) {
    const [nx, nz] = TOWARD[side];
    const vn = (p.vx * nx + p.vz * nz) / speed;
    if (c.fx * nx + c.fz * nz < VAULT_FACING || vn < VAULT_FACING) {
      continue;
    }
    const lead = vn * speed * VAULT_LEAD * DT;
    // The nearest face that stops the body is the obstacle's: up a stair it is the next step but
    // one, whose top is the step after's floor, not a hurdle.
    let top = -Infinity;
    let face = Infinity;
    let tall = false;
    for (const i of near(w, p.x, p.z, PLAYER_R + lead)) {
      const b = w.def.brushes[i];
      const d = faceDist(b, p, side, lead);
      if (d === undefined || d > face + SKIN || !blocks(b, p.y, PLAYER_H)) {
        continue;
      }
      if (d < face - SKIN) {
        [top, face, tall] = [-Infinity, d, false];
      }
      tall ||= b.sheer || b.fixture || b.min[1] > p.y + STEP_H || b.max[1] - p.y > VAULT_HIGH;
      top = Math.max(top, b.max[1]);
    }
    // Up a stair the step before that face is a floor between the feet and its top: no hurdle.
    const before = face - SKIN * 5;
    if (
      tall ||
      top === -Infinity ||
      top - floorAt(w, p.x + nx * before, p.z + nz * before, p.y + STEP_H + SKIN) <= STEP_H + SKIN
    ) {
      continue;
    }
    const edge = f32(top);
    const h = hurdle(p, w, side, edge);
    if (!h) {
      continue;
    }
    const [n, f] = h;
    const deep = f - n > VAULT_DEPTH;
    if (!room(p, w, side, edge, n, deep ? n + VAULT_DEPTH : f + PLAYER_R + BEYOND)) {
      continue;
    }
    if (!deep) {
      // Beyond a thin one: a floor under its top and not too far down, the way down to it clear.
      const s = f + PLAYER_R + BEYOND;
      const [lx, lz] = [p.x + nx * s, p.z + nz * s];
      const floor = floorAt(w, lx, lz, edge);
      if (
        floor < p.y - VAULT_DROP ||
        floor >= edge - SKIN ||
        !clear(w, lx, lz, floor + STEP_H + SKIN, edge + PLAYER_H)
      ) {
        continue;
      }
    }
    enter(p, MODE.VAULT);
    p.edge = edge;
    p.wall = side;
    p.ev |= EV.VAULT;
    return true;
  }
  return false;
};

/** Back on a floor out of the vault: running, or low (a slide when fast) with crouch held. */
const alight = (p: PlayerState, c: Ctl, hit: number): void => {
  p.ev |= EV.LAND;
  p.fall = hit;
  p.jumps = AIR_JUMPS;
  p.dashes = c.kit.dashes;
  p.wall = SIDE.NONE;
  p.edge = 0;
  p.coyote = COYOTE_TICKS;
  p.tuck = 0;
  if (c.keys & KEY.CROUCH) {
    const slide = len(p.vx, p.vz) >= SLIDE_MIN_SPEED;
    enter(p, slide ? MODE.SLIDE : MODE.CROUCH);
    p.ev |= slide ? EV.SLIDE_START : 0;
  } else {
    enter(p, MODE.GROUND);
  }
};

/**
 * One step of the vault. The keys do nothing in it. Through the first VAULT_RISE ticks the feet
 * rise to VAULT_CLEAR over the top, eased out; then gravity. The speed on the floor plane is kept
 * whole: a box met on the way (a vault started close to the face) only holds the body back until
 * it is over it. Feet on the top glide along it; past it they fall to the floor beyond. On a deep
 * obstacle the vault ends on its top once the centre is CLIMB_INSET in from the edge.
 */
export const vault = (p: PlayerState, w: World, c: Ctl): void => {
  const [vx, vz] = [p.vx, p.vz];
  let g = 1;
  if (p.t < VAULT_RISE) {
    // Eased out: the share of the rise left that a square ease covers this tick.
    const r = (VAULT_RISE - p.t - 1) / (VAULT_RISE - p.t);
    p.vy = (Math.max(0, p.edge + VAULT_CLEAR - p.y) * (1 - r * r)) / DT;
    g = 0;
  }
  const hit = fly(p, w, PLAYER_H, g, false, c.bodies);
  [p.vx, p.vz] = [vx, vz];
  if (hit >= 0) {
    if (p.y < p.edge - SKIN) {
      alight(p, c, hit);
      return;
    }
    const h = hurdle(p, w, p.wall, p.edge);
    if (h && h[1] - h[0] > VAULT_DEPTH && h[0] <= -CLIMB_INSET) {
      alight(p, c, hit);
      return;
    }
  }
  if (p.t + 1 >= VAULT_MAX_TICKS) {
    enter(p, MODE.AIR);
    p.edge = 0;
    p.wall = SIDE.NONE;
    p.coyote = 0;
  }
};
