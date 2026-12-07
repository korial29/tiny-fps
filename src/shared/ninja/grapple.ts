// The kusarigama as a grapple (the user, 2026-12-04): the throw that finds no foe within HOOK_RANGE
// catches the wall or the roof down the look, within GRAPPLE.range, and pulls the ninja there
// (physics/tow.ts). What it catches is found as the chain leaves, by the host and the predicting
// client alike; the pull starts when the chain has had the time to get there. A foe, a hull or a parry
// on its way is the host's to tell (room/hook.ts), and ends it. Only the map's brushes hold it: no door, vehicle,
// body or bare ground of the relief, nothing `slick` or `sheer` and nothing past the map's bound.
//
// `tow` is TOW_OUT while the chain flies to the point (`biteX`, `biteY`, `biteZ`), then counts the
// ticks before the next. No DOM, no Node API.
import { TICK_HZ } from '../constants/core';
import { eyeHeight } from '../physics';
import { loose, pulled } from '../physics/tow';
import { bound } from '../relief';
import { MODE } from '../types';
import type { PlayerState } from '../types';
import { near, ray } from '../world';
import type { World } from '../world';
import { GRAPPLE, HOOK_COOL, HOOK_OUT, TOW_OUT } from './constants';

type Vec3 = [number, number, number];

/** Whether the mode is the pull or the hang at its end. */
export const onChain = (mode: number): boolean => mode === MODE.TOW || mode === MODE.DANGLE;

/** Whether the chain of `p` flies to a wall or holds him on one. */
export const grappling = (p: PlayerState): boolean => p.tow === TOW_OUT || onChain(p.mode);

/** Ends the grapple of `p`: he falls on, and a chain on its way catches nothing. */
export const unhook = (p: PlayerState): void => {
  if (p.tow === TOW_OUT) {
    p.tow = 0;
  }
  if (onChain(p.mode)) {
    loose(p);
  }
};

/** The distance from `o` along the unit `d` to what the chain of `p` can catch; undefined when there is nothing. */
const caught = (p: PlayerState, w: World, o: Vec3, d: Vec3): number | undefined => {
  const t = ray(w, o, d, GRAPPLE.range);
  const [x, y, z] = o.map((v, a) => v + d[a] * t);
  // Hanging there his feet are over the kill floor (over a sea there is a bed to stand on).
  const low = w.def.water === undefined && y - GRAPPLE.arms <= w.def.floor;
  if (t >= GRAPPLE.range || low) {
    return undefined;
  }
  const at = { x, z, vx: 0, vz: 0 };
  bound(at, w);
  if (at.x !== x || at.z !== z) {
    return undefined;
  }
  const on = near(w, x, z, 0.01)
    .map(i => w.def.brushes[i])
    .filter(b => [x, y, z].every((v, a) => v > b.min[a] - 1e-3 && v < b.max[a] + 1e-3));
  // Not the floor he is over: a throw that misses a foe on it does not drag him along.
  const under = on.some(
    ({ min, max }) =>
      max[1] <= p.y + 0.01 && p.x > min[0] && p.x < max[0] && p.z > min[2] && p.z < max[2],
  );
  return on.length && !under && !on.some(b => b.slick || b.sheer) ? t : undefined;
};

/** The chain of `p` leaves his hand: the point it will catch, if any. None with a flag, seated, or too soon after the last. */
export const anchor = (p: PlayerState, w: World): void => {
  if (p.tow || p.laden || p.mode === MODE.RIDE) {
    return;
  }
  const c = Math.cos(p.pitch);
  const o: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
  const d: Vec3 = [-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c];
  const t = caught(p, w, o, d);
  if (t !== undefined) {
    p.tow = TOW_OUT;
    // What the wire keeps.
    [p.biteX, p.biteY, p.biteZ] = o.map((v, a) => Math.round((v + d[a] * t) * 32) / 32);
  }
};

/** One step of it, whatever the ninja holds: the wait, or the chain on its way, which then pulls. */
export const reach = (p: PlayerState): void => {
  if (p.tow !== TOW_OUT) {
    p.tow = Math.max(0, (p.tow ?? 0) - 1);
    return;
  }
  const free = p.mode <= MODE.WALLRUN || p.mode === MODE.SLIDE || p.mode === MODE.CROUCH;
  if (!free || p.stun || p.laden) {
    p.tow = 0;
    return;
  }
  const [dx, dy, dz] = [p.biteX! - p.x, p.biteY! - p.y - eyeHeight(p), p.biteZ! - p.z];
  const gone = ((HOOK_COOL - p.rail!) * HOOK_OUT) / TICK_HZ;
  if (gone * gone >= dx * dx + dy * dy + dz * dz) {
    p.tow = GRAPPLE.cool;
    pulled(p);
  }
};
