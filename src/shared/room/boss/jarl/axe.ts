// The Jarl's axe thrown (docs/JARL.md "Throw"): straight down the way told, sent back by a wall, the
// ground or its range, then to his hand wherever he is; it takes from whom it meets, once each way.
import { THROW } from '../../../boss/jarl/data';
import type { Raid, Thrown } from '../../../boss/jarl/state';
import type { Throne } from '../../../boss/match';
import { PLAYER_R, TICK_HZ } from '../../../constants/core';
import { forward } from '../../../physics';
import { FRAG } from '../../../protocol/text';
import { tallOf } from '../../../survival/crawler/body';
import type { PlayerState } from '../../../types';
import { ray } from '../../../world';
import type { Room } from '../../../room';
import type { Player } from '../../shared';
import { wound } from '../body';

type Vec3 = [number, number, number];

const STEP = THROW.pace / TICK_HZ;

/** The slope of a throw from his hand to the chest of `q`, radians. */
export const slope = (p: PlayerState, q: PlayerState): number =>
  Math.atan2(
    q.y + tallOf(q) * 0.6 - p.y - THROW.hand,
    Math.max(1, Math.hypot(q.x - p.x, q.z - p.z)),
  );

/** The axe leaves his hand, down his aim. */
export const hurl = (throne: Throne, p: PlayerState): void => {
  throne.jarl.axe = {
    ...{ x: p.x, y: p.y + THROW.hand, z: p.z },
    ...{ yaw: throne.aim, pitch: throne.jarl.pitch },
    ...{ back: false, run: 0, met: new Set() },
  };
};

/** Whether the axe's middle, gone `d` from `a` this tick, comes within THROW.r of the body `q`. */
const strikes = (a: Vec3, d: Vec3, q: PlayerState): boolean => {
  const flat = d[0] * d[0] + d[2] * d[2];
  const u = flat ? Math.max(0, Math.min(1, ((q.x - a[0]) * d[0] + (q.z - a[2]) * d[2]) / flat)) : 0;
  const y = a[1] + d[1] * u;
  return (
    Math.hypot(a[0] + d[0] * u - q.x, a[2] + d[2] * u - q.z) < THROW.r + PLAYER_R &&
    y > q.y - THROW.r &&
    y < q.y + tallOf(q) + THROW.r
  );
};

/** This tick's way of the axe as a unit, and its length; the end of the way out turns it back. */
const way = (room: Room, axe: Thrown, hand: Vec3): [unit: Vec3, step: number] => {
  if (!axe.back) {
    const [[fx, fz], c] = [forward(axe.yaw), Math.cos(axe.pitch)];
    const d: Vec3 = [fx * c, Math.sin(axe.pitch), fz * c];
    const free = ray(room.world, [axe.x, axe.y, axe.z], d, STEP);
    axe.run += free;
    if (free < STEP || axe.run >= THROW.range) {
      axe.back = true;
      axe.met.clear();
    }
    return [d, free];
  }
  const to = [hand[0] - axe.x, hand[1] - axe.y, hand[2] - axe.z];
  const far = Math.hypot(...to) || 1;
  return [[to[0] / far, to[1] / far, to[2] / far], Math.min(STEP, far)];
};

/** One tick of the axe out; true when it is back in his hand. */
export const fling = (room: Room, r: Raid, boss: Player, up: readonly Player[]): boolean => {
  const { axe } = r;
  if (!axe) {
    return false;
  }
  const p = boss.state;
  const hand: Vec3 = [p.x, p.y + THROW.hand, p.z];
  const from: Vec3 = [axe.x, axe.y, axe.z];
  const [u, step] = way(room, axe, hand);
  const d: Vec3 = [u[0] * step, u[1] * step, u[2] * step];
  for (const foe of up) {
    if (!axe.met.has(foe.info.id) && strikes(from, d, foe.state)) {
      axe.met.add(foe.info.id);
      wound(room, boss, foe, THROW.hit, FRAG.BLADE, u[0], u[2]);
    }
  }
  [axe.x, axe.y, axe.z] = [from[0] + d[0], from[1] + d[1], from[2] + d[2]];
  if (axe.back && Math.hypot(hand[0] - axe.x, hand[1] - axe.y, hand[2] - axe.z) < STEP) {
    r.axe = undefined;
    return true;
  }
  return false;
};
