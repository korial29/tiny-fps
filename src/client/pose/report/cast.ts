// The caves' scenes (caves/cast/) as moves: the marine of `latched` alone, on the yard's floor in place of the ledge; and
// each of the brood of `ceiling` under the yard's.
import { TICK_HZ } from '../../../shared/constants/core';
import { CEILING } from '../../../shared/constants/health';
import { ROLE } from '../../../shared/kit';
import { HOST_LOOK, KIN, LEECH, hostAt, latchedOn, pinAt } from '../../caves/cast/host';
import { castKin } from '../../survival/crawler/kin';
import { MAN, T } from '../../caves/cast/latched.data';
import { crosserAt } from '../../caves/cast/ceiling';
import { BROOD } from '../../caves/cast/ceiling.data';
import type { Move } from './moves';

/** The scene's part from `from` to `to`, seconds. */
const part = (from: number, to: number): Move => {
  const [, x0, , z0, yaw] = MAN[0];
  const at = (k: number) => from + k / TICK_HZ;
  return {
    ...{ secs: to - from, at: [0, 0, 40], yaw, speed: 0, keys: () => 0, once: true },
    host: (k, p) => {
      const man = hostAt(at(k));
      Object.assign(p, man, { id: 1, x: man.x - x0, y: 0, z: 40 + man.z - z0 });
    },
    pin: k => pinAt(at(k)),
  };
};

/** The yard's ceiling (yard.ts CAVE): its height, and its middle from the hall's. */
const [ROOF, OVER, ASIDE] = [4.6, 207.7, 8];
/** The brood's names here, in the scene's order. */
const BY = ['run', 'close', 'look', 'fits', 'far'];

export const ROOF_MOVES: Record<string, Move> = Object.fromEntries(
  BROOD.map((c, i): [string, Move] => {
    const from = c.way[0][0] + 1 / TICK_HZ;
    const secs = c.way.at(-1)![0] - from - 1 / TICK_HZ;
    const [, x, z] = c.way[0];
    const at = [x + OVER, ROOF - CEILING.H, z + ASIDE] as [number, number, number];
    return [
      `scene${BY[i]}`,
      {
        ...{ secs, at, yaw: 0, speed: 0, keys: () => 0, once: true },
        host: (k, p) => {
          const it = crosserAt(c, [ROOF, ROOF], from + k / TICK_HZ);
          if (it) {
            Object.assign(p, it, { id: p.id, x: it.x + OVER, z: it.z + ASIDE });
          }
        },
      },
    ];
  }),
);

export const CAST_MOVES: Record<string, Move> = {
  // Giving ground and firing, to its leap; then with it up his leg and his back, to the latch, where the survival's own fight has him.
  scenefire: part(0, T.grab),
  sceneclimb: part(T.grab, T.latch),
  // The latch's own fight, and how he reels in it.
  scenereel: {
    ...part(T.latch, T.dead - 0.02),
    mate: {
      id: LEECH,
      look: { ...HOST_LOOK, role: ROLE.XENO },
      at: (_, p) => (castKin(KIN), [latchedOn(p)]),
    },
  },
};
