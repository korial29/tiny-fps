// A runner on a landing barge running in (mode 'assault', shared/assault/barge.ts) moves with its
// deck: his speed in the world is the barge's and his own, which the stride read as a run (the user,
// 2026-12-21: "les soldats courent dans le bateau, il doivent rester statique"). The client knows he
// rides by where he is: over the well deck of a barge running in at the landing's clock, the one it
// is drawn at (assault/barge/motion.ts). His moves are then read against the deck: still, he stands
// braced on it; he walks and jumps on it as on any floor (the user, 2026-12-22). What the gait keeps
// in the world rides with it. No DOM.
import { RUN_TICKS, bargeOff, bargeSpeed } from '../../shared/assault';
import { shoreWorld } from '../../shared/assault/barge';
import { runOf, usualLanes } from '../../shared/assault/lanes';
import type { LaneState } from '../../shared/assault/lanes';
import type { BargeLane } from '../../shared/assault/types';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { WELL } from './data/deck';
import type { State } from './state';

/** The deck under a rider: its barge's lane, the round's tick it set out, the ticks into its run he was drawn at, and its velocity. */
export interface Deck {
  lane: BargeLane;
  start: number;
  ticks: number;
  v: Vec3;
}

/** The landing's round tick the barges are drawn at this frame (CtfScene.landing); none off the landing. */
let clock: number | undefined;
/** The lanes' times with it (assault/lanes.ts); none: the usual waves. */
let times: readonly LaneState[] | undefined;

/** Sets the landing's clock for the frame's runners (play/frame/scene.ts, render/fill.ts, pose-report). */
export const setLanding = (t: number | undefined, lanes?: readonly LaneState[]): void => {
  [clock, times] = [t, lanes];
};

/** The deck that carries `p`, standing on it or in a jump over it; undefined on his own feet. */
export const deckOf = (
  world: Pick<World, 'def'> | undefined,
  p: Pick<PlayerState, 'x' | 'y' | 'z' | 'mode' | 'down'>,
  t = clock,
): Deck | undefined => {
  const lanes = world?.def.assault?.barges;
  if (!lanes || t === undefined || !(t >= 0) || p.mode === MODE.SWIM || p.down) {
    return undefined;
  }
  const states = times ?? usualLanes(lanes.length, t);
  for (const [k, lane] of lanes.entries()) {
    const ticks = runOf(states[k], t);
    if (ticks !== undefined && ticks < RUN_TICKS && overWell(lane, ticks, p)) {
      const [vx, vz] = bargeSpeed(lane, ticks);
      return { lane, start: states[k].start, ticks, v: [vx, 0, vz] };
    }
  }
  return undefined;
};

/** Whether `p` is on or over the well deck of the barge on `lane`, `ticks` into its run. */
const overWell = (
  lane: BargeLane,
  ticks: number,
  p: Pick<PlayerState, 'x' | 'y' | 'z'>,
): boolean => {
  const { from, to } = lane;
  const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
  const d = Math.hypot(dx, dz) || 1;
  const [hx, hz] = [dx / d, dz / d];
  const [offX, offZ] = bargeOff(lane, ticks);
  // From the bow, back along the heading and across to its right (-hz, hx).
  const [ox, oz] = [p.x - to[0] - offX, p.z - to[2] - offZ];
  const back = -(ox * hx + oz * hz);
  const across = -ox * hz + oz * hx;
  const up = p.y - to[1];
  return (
    back >= WELL.bow &&
    back <= WELL.stern &&
    Math.abs(across) <= WELL.half &&
    up >= -WELL.up &&
    up <= WELL.jump
  );
};

/** `p` as he moves against the deck `on` under him. A copy; `p` itself without a deck. */
export const onDeck = (p: PlayerState, on: Deck | undefined): PlayerState =>
  on ? { ...p, vx: p.vx - on.v[0], vy: p.vy - on.v[1], vz: p.vz - on.v[2] } : p;

/** The map with the grounded barges' decks and ramps in it, for the feet of who walks off them. */
export const underfoot = (w: World): World => shoreWorld(w, times, clock);

/**
 * The deck he was on at the last update has gone on since, to the landing's clock or to its
 * grounding: what the gait keeps in the world (the last state, the feet where they stand and where
 * they left, the edge he hangs from) goes along, so that the feet stay planted on the deck and he
 * steps for his own way alone.
 */
export const rideDeck = (me: State, was: Deck): void => {
  const now = clock === undefined ? RUN_TICKS : clock - was.start;
  const [ax, az] = bargeOff(was.lane, was.ticks);
  const [bx, bz] = bargeOff(was.lane, now);
  const [dx, dz] = [bx - ax, bz - az];
  me.q.x += dx;
  me.q.z += dz;
  me.lip[0] += dx;
  me.lip[1] += dz;
  for (const f of me.feet) {
    [f.x, f.z, f.px, f.pz] = [f.x + dx, f.z + dz, f.px + dx, f.pz + dz];
  }
};
