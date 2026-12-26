// Kazehime's wind on a body (docs/KAZEHIME.md "Gust", "Updrafts"): run after the physics' step, by the host and by the
// client's prediction alike, on the state the snapshot carries: exact float32 on both sides. It moves nobody
// through a box, nor off the floor of the arena.
import { PLAYER_R, STEP_H, TICK_HZ } from '../../constants/core';
import { floorAt, shove } from '../../physics/collision';
import { f32, forward, len } from '../../physics/maths';
import { enter, heightOf } from '../../physics/state';
import { MODE } from '../../types';
import type { Draft, Gust, KazeState, PlayerState } from '../../types';
import { ray } from '../../world';
import type { World } from '../../world';
import type { Lair } from '../data';
import { inside } from '../jarl/ground';
import { DRAFT, GUST } from './data';

/** What of her blows on a body. */
export type Wind = Pick<KazeState, 'gust' | 'drafts'>;

/** The modes the wind moves a body in: on his feet or in the air. One who holds a wall or a ledge holds on. */
const LOOSE: ReadonlySet<number> = new Set([MODE.GROUND, MODE.AIR, MODE.SLIDE, MODE.CROUCH]);

/** Ticks an updraft lasts, told to the last of its slow fall. */
export const DRAFT_LIFE = DRAFT.wind + DRAFT.up + DRAFT.fade;

/** Whether the updraft lifts at the age `t`. */
export const lifts = ({ t }: Pick<Draft, 't'>): boolean =>
  t >= DRAFT.wind && t < DRAFT.wind + DRAFT.up;

/** Whether a gust blows, past its tell. */
export const blowing = (g: Gust | undefined): g is Gust => !!g && g.t > 0 && g.t <= GUST.ticks;

/** Whether a box upwind shelters the body whose feet are at (x, y, z) from the gust toward `yaw`. */
export const sheltered = (
  w: World,
  { x, y, z }: Pick<PlayerState, 'x' | 'y' | 'z'>,
  yaw: number,
): boolean => {
  const [fx, fz] = forward(yaw);
  return ray(w, [x, y + 1, z], [-fx, 0, -fz], GUST.lee) < GUST.lee - 1e-3;
};

/** Moves `p` by (dx, dz) at most: out of the boxes, and along one axis or not at all where the arena's floor ends. */
const waft = (w: World, lair: Lair, p: PlayerState, dx: number, dz: number): void => {
  const { x, z } = p;
  const held = (): boolean =>
    inside(lair, p.x, p.z) &&
    floorAt(w, p.x, p.z, p.y + STEP_H) > Math.min(p.y, lair.arena[1]) - 2 * STEP_H;
  for (const [ax, az] of [
    [dx, dz],
    [dx, 0],
    [0, dz],
  ]) {
    [p.x, p.z] = [f32(x + ax), f32(z + az)];
    shove(p, w, heightOf(p), PLAYER_R);
    [p.x, p.z] = [f32(p.x), f32(p.z)];
    if (held()) {
      return;
    }
  }
  [p.x, p.z] = [x, z];
};

/** One tick of the wind on `p`, after his step. */
export const blow = (w: World, lair: Lair, p: PlayerState, { gust, drafts }: Wind): void => {
  if (p.down || p.lock || !LOOSE.has(p.mode)) {
    return;
  }
  if (blowing(gust) && !sheltered(w, p, gust.yaw)) {
    const [fx, fz] = forward(gust.yaw);
    waft(w, lair, p, (fx * GUST.push) / TICK_HZ, (fz * GUST.push) / TICK_HZ);
  }
  const up = p.y - lair.arena[1];
  for (const d of drafts) {
    const off = len(p.x - d.x, p.z - d.z);
    if (lifts(d) && off <= DRAFT.r && up < DRAFT.top + 1) {
      if (p.mode !== MODE.AIR) {
        enter(p, MODE.AIR);
      }
      p.ground = false;
      p.vy = f32(Math.min(DRAFT.lift, (DRAFT.top - up) * 6));
      return;
    }
    if (d.t >= DRAFT.wind && off <= DRAFT.glide && p.mode === MODE.AIR && p.vy < -DRAFT.fall) {
      p.vy = -DRAFT.fall;
    }
  }
};

/** The wind a tick on. */
export const passed = ({ gust, drafts }: Wind): Wind => ({
  ...(gust && gust.t > 1 ? { gust: { ...gust, t: gust.t - 1 } } : {}),
  drafts: drafts.map(d => ({ ...d, t: d.t + 1 })).filter(d => d.t < DRAFT_LIFE),
});
