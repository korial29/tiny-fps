// The ninja pulled to the wall his kusarigama's chain caught, and hanging there by it (MODE.TOW,
// MODE.DANGLE). ninja/grapple.ts tells what it catches and when; here he is moved, by the same walls
// and floors as ever (fly()).
import { AIR_JUMPS, DASH_COOLDOWN, DASH_TICKS, VAULT_SPEED } from '../constants/movement';
import { PLAYER_H, PLAYER_R } from '../constants/core';
import { GRAPPLE } from '../ninja/constants';
import { EV, KEY, MODE, SIDE } from '../types';
import type { PlayerState } from '../types';
import { near } from '../world';
import type { World } from '../world';
import type { Ctl } from './control';
import { fly } from './fly';
import { grab } from './ledge';
import { clamp } from '../maths/clamp';
import { DT, f32, len } from './maths';
import { ledgeAt } from './probe';
import { enter } from './state';

/** Near enough, m: the wire keeps the point to 1/32 m. */
const CLOSE = 0.05;
/** A step that moves him less than this share of what it should is stopped by something. */
const STUCK = 0.25;

/** The pull starts: whatever he was doing ends, his air jump too, and the next ledge is free to take. */
export const pulled = (p: PlayerState): void => {
  enter(p, MODE.TOW);
  p.dash = Math.min(p.dash, DASH_COOLDOWN - DASH_TICKS);
  p.jumps = 0;
  p.wall = SIDE.NONE;
  p.edge = 0;
};

/** The chain lets go: he falls on with some of his speed, going up at `hop` m/s at least. */
export const loose = (p: PlayerState, hop = -Infinity): void => {
  enter(p, MODE.AIR);
  p.vx = f32(p.vx * GRAPPLE.keep);
  p.vz = f32(p.vz * GRAPPLE.keep);
  p.vy = f32(clamp(p.vy * GRAPPLE.keep, hop, GRAPPLE.up));
  p.coyote = 0;
  p.buffer = 0;
};

/** The height of his feet at the point caught: on a top he stands, on a wall he hangs under it. */
const footing = (p: PlayerState, w: World): number => {
  const [x, y, z] = [p.biteX!, p.biteY!, p.biteZ!];
  const top = near(w, x, z, CLOSE).some(i => {
    const { min, max } = w.def.brushes[i];
    return (
      Math.abs(max[1] - y) < CLOSE &&
      Math.min(x - min[0], max[0] - x, z - min[2], max[2] - z) > CLOSE
    );
  });
  return top ? y : y - GRAPPLE.arms;
};

/** At the end of the pull, or hanging: takes the ledge he faces, up to GRAPPLE.lip over his own reach. */
const hold = (p: PlayerState, w: World, c: Ctl): boolean => {
  const l = ledgeAt(p, w) ?? ledgeAt({ ...p, y: p.y + GRAPPLE.lip }, w);
  if (l) {
    grab(p, l, c.kit.dashes);
  }
  return !!l;
};

/** A step on the chain. A jump lets go of it at any time; so does a crouch, a stumble or a flag. */
export const tow = (p: PlayerState, w: World, c: Ctl): void => {
  const hangs = p.mode === MODE.DANGLE;
  if (c.jump || c.stumble || p.laden || c.keys & KEY.CROUCH) {
    if (c.jump && hangs) {
      // Off the wall, the way he wants to go, else the way he looks.
      const [x, z] = c.wx || c.wz ? [c.wx, c.wz] : [c.fx, c.fz];
      [p.vx, p.vz] = [x, z].map(v => (v * VAULT_SPEED) / GRAPPLE.keep);
      p.vy = GRAPPLE.up / GRAPPLE.keep;
    }
    loose(p, c.jump ? GRAPPLE.hop : undefined);
    p.ev |= c.jump ? EV.JUMP : 0;
    return;
  }
  if (hangs) {
    if (!hold(p, w, c) && p.t >= GRAPPLE.hang) {
      loose(p);
    }
    return;
  }
  const foot = footing(p, w);
  const [dx, dy, dz] = [p.biteX! - p.x, foot - p.y, p.biteZ! - p.z];
  const flat = len(dx, dz);
  // To a wall, as near as his body goes; stopped by one on the way, straight up or down first.
  const way = Math.max(0, flat - (foot === p.biteY ? 0 : PLAYER_R));
  const climbs = p.t > 0 && !p.vx && !p.vz && Math.abs(dy) > CLOSE;
  const go = climbs ? 0 : way;
  const far = len(go, dy);
  const step = Math.min(GRAPPLE.speed, far / DT);
  const k = far ? step / far : 0;
  [p.vx, p.vy, p.vz] = flat ? [(dx / flat) * go * k, dy * k, (dz / flat) * go * k] : [0, dy * k, 0];
  const [x, y, z] = [p.x, p.y, p.z];
  const hit = fly(p, w, PLAYER_H, 0, false, c.bodies);
  const stuck = len(len(p.x - x, p.y - y), p.z - z) < STUCK * step * DT;
  if (stuck && !climbs && Math.abs(dy) > CLOSE && hit < 0) {
    p.vx = p.vz = 0;
    return;
  }
  // Stopped on the way up, or there, or the chain will pull no more.
  if (!stuck && step * DT < far && p.t < GRAPPLE.most) {
    return;
  }
  if (hit >= 0) {
    enter(p, MODE.GROUND);
    p.vx *= GRAPPLE.keep;
    p.vz *= GRAPPLE.keep;
    p.jumps = AIR_JUMPS;
    p.dashes = c.kit.dashes;
    p.ev |= EV.LAND;
    p.fall = hit;
  } else if (!hold(p, w, c)) {
    enter(p, MODE.DANGLE);
    p.vx = p.vy = p.vz = 0;
  }
};
