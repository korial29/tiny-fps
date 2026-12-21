// A runner a landing barge carries (mode 'assault', shared/assault carry()) stands on its deck: the
// carry gives him the barge's speed, which the stride read as a run (the user, 2026-12-21: "les
// soldats courent dans le bateau, il doivent rester statique"). The client knows he rides by his
// speed alone: a running lane's (bargeSpot()), to the float32, which no step of his own gives. His
// moves are then read against the deck, and what the gait keeps in the world rides with it. No DOM.
import { bargeSpot } from '../../shared/assault';
import type { BargeLane } from '../../shared/assault/types';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Vec3 } from '../mesh';
import type { State } from './state';

/** Each lane's carry velocity, made once per map's lanes. */
const speeds = new WeakMap<readonly BargeLane[], Vec3[]>();

const speedsOf = (lanes: readonly BargeLane[]): Vec3[] => {
  let v = speeds.get(lanes);
  if (!v) {
    v = lanes.map(l => {
      const s = bargeSpot(l, 0, 0);
      return [s.vx, s.vy, s.vz];
    });
    speeds.set(lanes, v);
  }
  return v;
};

/**
 * The deck's velocity under `p` when a running barge carries him; undefined on his own feet.
 * `last` is the deck he stood on the frame before: as the drawn state eases from the barge's last
 * moving tick to its grounding (predict.ts lerp()), his speed falls along the same line, and that is
 * still the deck's, slowing; a speed of naught is his own, ashore.
 */
export const deckOf = (
  world: Pick<World, 'def'> | undefined,
  p: Pick<PlayerState, 'vx' | 'vy' | 'vz' | 'mode' | 'down'>,
  last?: Vec3,
): Vec3 | undefined => {
  const lanes = world?.def.assault?.barges;
  if (!lanes || p.mode !== MODE.GROUND || p.down) {
    return undefined;
  }
  for (const v of speedsOf(lanes)) {
    if (p.vx === v[0] && p.vy === v[1] && p.vz === v[2]) {
      return v;
    }
  }
  return last && slowing(p, last) ? [p.vx, p.vy, p.vz] : undefined;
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
