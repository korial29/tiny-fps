// A runner a landing barge carries (mode 'assault', shared/assault carry()) stands on its deck: the
// carry gives him the barge's speed, which the stride read as a run (the user, 2026-12-21: "les
// soldats courent dans le bateau, il doivent rester statique"). The client knows he rides by where
// he stands: on the well deck of a barge running in at the landing's clock (the same carry that
// draws it, assault/barge/motion.ts), and moving as it does. His moves are then read against the
// deck, and what the gait keeps in the world rides with it. No DOM.
import { RUN_TICKS, bargeSpot, phaseOf } from '../../shared/assault';
import type { BargeLane } from '../../shared/assault/types';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { WELL } from './data/deck';
import type { State } from './state';

/** The landing's round tick the barges are drawn at this frame (CtfScene.landing); none off the landing. */
let clock: number | undefined;

/** Sets the landing's clock for the frame's runners (play/frame/scene.ts, render/fill.ts, pose-report). */
export const setLanding = (t: number | undefined): void => {
  clock = t;
};

/** The deck's velocity under `p` when a running barge carries him; undefined on his own feet. */
export const deckOf = (
  world: Pick<World, 'def'> | undefined,
  p: Pick<PlayerState, 'x' | 'y' | 'z' | 'vx' | 'vy' | 'vz' | 'mode' | 'down'>,
  last?: Vec3,
  t = clock,
): Vec3 | undefined => {
  const lanes = world?.def.assault?.barges;
  if (!lanes || t === undefined || !(t >= 0) || p.mode !== MODE.GROUND || p.down) {
    return undefined;
  }
  const ticks = phaseOf(t);
  if (ticks > RUN_TICKS + WELL.grace) {
    return undefined;
  }
  for (const lane of lanes) {
    const v = laneSpeed(lane);
    if (!onWell(lane, Math.min(ticks, RUN_TICKS), p)) {
      continue;
    }
    // On the deck and carried: the lane's speed to the float32 (shared/assault bargeSpot()), or,
    // as the drawn state eases from the last moving tick to the grounding (predict.ts lerp()), less
    // of it along the same line: the deck's, slowing. Naught, or another way, is his own step.
    if (p.vx === v[0] && p.vy === v[1] && p.vz === v[2]) {
      return v;
    }
    return last && slowing(p, v) ? [p.vx, p.vy, p.vz] : undefined;
  }
  return undefined;
};

/** A lane's carry velocity (bargeSpot()'s while it runs), made once a lane. */
const speeds = new WeakMap<BargeLane, Vec3>();
const laneSpeed = (lane: BargeLane): Vec3 => {
  let v = speeds.get(lane);
  if (!v) {
    const at = bargeSpot(lane, 0, 0);
    v = [at.vx, at.vy, at.vz];
    speeds.set(lane, v);
  }
  return v;
};

/** Whether `p` stands on the well deck of the barge on `lane`, `ticks` into its run. */
const onWell = (lane: BargeLane, ticks: number, p: Pick<PlayerState, 'x' | 'y' | 'z'>): boolean => {
  const [from, to] = [lane.from, lane.to];
  const u = ticks / RUN_TICKS;
  const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
  const d = Math.hypot(dx, dz) || 1;
  const [hx, hz] = [dx / d, dz / d];
  // From the bow, back along the heading and across to its right (-hz, hx).
  const [ox, oz] = [p.x - (from[0] + dx * u), p.z - (from[2] + dz * u)];
  const back = -(ox * hx + oz * hz);
  const across = -ox * hz + oz * hx;
  const y = from[1] + (to[1] - from[1]) * u;
  return (
    back >= WELL.bow &&
    back <= WELL.stern &&
    Math.abs(across) <= WELL.half &&
    Math.abs(p.y - y) <= WELL.up
  );
};

/** Whether `p`'s speed is `v`'s along its line, less of it but not none (float32's slack). */
const slowing = (p: Pick<PlayerState, 'vx' | 'vy' | 'vz'>, v: Vec3): boolean => {
  const vv = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
  const k = (p.vx * v[0] + p.vy * v[1] + p.vz * v[2]) / vv;
  const off = Math.hypot(p.vx - k * v[0], p.vy - k * v[1], p.vz - k * v[2]);
  return k > 1e-3 && k <= 1 + 1e-6 && off <= 1e-4 * Math.sqrt(vv);
};

/** `p` as he moves against the deck `v` under him: standing on it, still. A copy; `p` itself without a deck. */
export const onDeck = (p: PlayerState, v: Vec3 | undefined): PlayerState =>
  v ? { ...p, vx: p.vx - v[0], vy: p.vy - v[1], vz: p.vz - v[2] } : p;

/**
 * The deck carried the body from `me.q` to `p` since the last frame: what the gait keeps in the
 * world (the last state, the feet where they stand and where they left) goes along, so that the
 * feet stay planted on the deck and no step is taken to catch the body up.
 */
export const rideDeck = (me: State, p: Pick<PlayerState, 'x' | 'y' | 'z'>): void => {
  const [dx, dy, dz] = [p.x - me.q.x, p.y - me.q.y, p.z - me.q.z];
  me.q.x += dx;
  me.q.y += dy;
  me.q.z += dz;
  for (const f of me.feet) {
    [f.x, f.y, f.z, f.px, f.pz] = [f.x + dx, f.y + dy, f.z + dz, f.px + dx, f.pz + dz];
    [f.gy, f.ly, f.tg] = [f.gy + dy, f.ly + dy, f.tg + dy];
  }
};
