// The leader on the landing's first barge (Fly.leader; src/client/assault/leader/): the camera and the riders carried by the drawn hull.
import { LEAD_TICKS, RUN_TICKS } from '../../src/shared/assault';
import { offAfter } from '../../src/shared/assault/lanes';
import type { LaneState } from '../../src/shared/assault/lanes';
import { TICK_HZ } from '../../src/shared/constants/core';
import { SLOTS } from '../../src/shared/assault/data';
import type { PlayerState } from '../../src/shared/types';
import { teamRgb } from '../../src/client/flag/flag';
import { frameOf } from '../../src/client/assault/barge/draw';
import { barges } from '../../src/client/assault/barge/motion';
import type { Fly, Vec3 } from '../shots-types';
import { world } from './scene';

type Told = NonNullable<Fly['leader']>;

/** Seconds after the grounding the last of them is off. */
const EMPTY = 1.5;
/** The lanes' times of a round's first crossing at its tick `t`, as the room keeps them: every barge at sea from the start. */
export const firstLanes = (t: number): LaneState[] => {
  const left = LEAD_TICKS + RUN_TICKS + EMPTY * TICK_HZ;
  const off = t >= left ? offAfter(LEAD_TICKS, left) : 0;
  return (world.def.assault?.barges ?? []).map(() => ({ start: LEAD_TICKS, off, was: 0 }));
};

const hullAt = (k: number, t: number) => {
  const b = barges(world.def.assault?.barges ?? [], t, firstLanes(t)).find(p => p.lane === k);
  return b && { ...frameOf(b), yaw: b.yaw };
};

/** The eye and what it looks at, given across, up and back of the bow, as the hull has them at the round's tick `t`. */
export const aboardShip = (l: Told, t: number, eye: Vec3, at: Vec3): [Vec3, Vec3] => {
  const h = hullAt(l.lane, t);
  return h ? [h.world(eye), h.world(at)] : [eye, at];
};

/** The page's fighters on the slots, but the camera's own (Told.seat): off the barge once it has grounded. */
export const seated = (l: Told, t: number, squad: PlayerState[]): void => {
  const h = hullAt(l.lane, Math.min(t, LEAD_TICKS + RUN_TICKS));
  const free = SLOTS.filter((_, i) => i !== l.seat);
  squad.forEach((p, i) => {
    const s = free[i];
    if (h && s) {
      const [x, y, z] = h.world([s[0], 0, s[1]]);
      Object.assign(p, {
        x,
        y: t > LEAD_TICKS + RUN_TICKS + 40 ? -50 : y,
        z,
        yaw: h.yaw,
        ground: true,
      });
    }
  });
};

/** CtfScene.leader for it: a ref from before draws nobody. */
export const ledBy = (l: Told) => ({
  ...{ faction: l.faction, lane: l.lane, color: teamRgb(0), from: l.from },
  bursts: l.bursts?.map(([tick, side]) => ({ tick, side })),
});
