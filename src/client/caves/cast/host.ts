// The scenes' actors and the marine of `latched` at any moment of it: where he is, what he holds, whose he is (latched.data.ts).
import { CAVES_RANK, SQUAD } from '../../../shared/caves/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { DOWN_TICKS } from '../../../shared/constants/guns';
import { GLORY_TICKS } from '../../../shared/constants/health';
import { ROLE } from '../../../shared/kit';
import { STILL } from '../../../shared/physics';
import { KIND } from '../../../shared/survival/crawler/data';
import type { Choice, PlayerState } from '../../../shared/types';
import { basis } from '../../mesh';
import type { Runner } from '../../soldier/types';
import { MAN, SHOTS, T } from './latched.data';
import { ease, span } from '../../shape/ease';
import { reel, tense, thrash } from './thrash';
import { through } from './track';
import type { Key } from './track';

/** Ids no room gives, off the dead's (dead/data.ts) and the rehearsal's (survival/warm.ts). */
export const [HOST, LEECH, RISER] = [-31, -32, -33];
/** The guards of `threat` where no room has them (the harness, the warm-up), in its order: their chief first. Past the dead's own ids (dead/data.ts BODY.id
 * and down, one a find). */
export const GUARDS = [-91, -92, -93, -94, -95, -96];
export const HOST_LOOK: Choice = {
  ...SQUAD[0],
  role: ROLE.MARINE,
  body: SQUAD[0].body ?? 0,
  // As the room's zombies are: his uniform alone, or he would lose his plates as he rises.
  rank: CAVES_RANK,
} as Choice;
export const KIN = [
  { id: LEECH, kind: KIND.CRAWLER },
  { id: RISER, kind: KIND.ZOMBIE, of: HOST },
  ...GUARDS.map((id, i) => ({ id, kind: KIND.GUARD, ...(i ? {} : { chief: true as const }) })),
];

export const UP = {
  ...STILL,
  ...{ vy: 0, pitch: 0, ground: true, ammo: -1, hp: 100, rifled: false },
} as unknown as PlayerState;

/** Someone on `keys` at `t`, at the speed he goes along them. */
export const on = (id: number, keys: readonly Key[], t: number): PlayerState => {
  const h = 0.5 / TICK_HZ;
  const [a, b] = [through(keys, t - h), through(keys, t + h)];
  const [x, y, z, yaw = 0, pitch = 0] = through(keys, t);
  return {
    ...UP,
    id,
    x,
    y,
    z,
    yaw,
    pitch,
    vx: (b[0] - a[0]) / (2 * h),
    vz: (b[2] - a[2]) / (2 * h),
  };
};

/** The ticks left of `secs` from `from`, as a snapshot counts them down. */
export const left = (from: number, secs: number, t: number) =>
  Math.max(0, Math.ceil((from + secs - t) * TICK_HZ));

/** The marine at `t`: his weapon in hand until it is out of them, the latch's lock, then down. */
export const hostAt = (t: number): PlayerState => {
  const p = on(HOST, MAN, t);
  const shots = SHOTS.filter(at => at <= t).length;
  Object.assign(
    p,
    t < T.drop ? { rifled: true, ammo: 30, cap: 30, mag: 30, shots } : { fists: true, shots },
  );
  if (t >= T.latch && t < T.dead) {
    Object.assign(p, { lock: Math.max(1, left(T.latch, GLORY_TICKS / TICK_HZ, t)), foe: LEECH });
  } else if (t >= T.dead) {
    Object.assign(p, { hp: 0, down: Math.max(1, DOWN_TICKS - Math.floor((t - T.dead) * TICK_HZ)) });
  }
  return p;
};

/** The crawler on his face, face to face with him `man`. */
export const latchedOn = (man: PlayerState): PlayerState => {
  const [, , f] = basis(man.yaw, 0);
  const [x, z] = [man.x + 0.5 * f[0], man.z + 0.5 * f[2]];
  const lock = man.lock ?? 1;
  return { ...UP, id: LEECH, x, y: man.y, z, yaw: man.yaw + Math.PI, lock, foe: HOST };
};

/** What is laid over his gait: how he braces as he fires, then his fight with it while it climbs him, then how he reels blind under it. */
export const pinAt = (t: number): Runner['pin'] => {
  if (t >= T.dead) {
    return undefined;
  }
  if (t >= T.latch) {
    return pose => reel(pose, (t - T.latch) * TICK_HZ);
  }
  const e = (t - T.grab) * TICK_HZ;
  const w = 1 - ease(span(e, 0, 10));
  return pose => thrash(w ? tense(pose, t * TICK_HZ, w) : pose, e);
};
