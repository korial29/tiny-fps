import { beforeAll, describe, expect, it } from 'vitest';
import { RUN_TICKS, bargeSpot } from '../../shared/assault';
import { BEACHHEAD } from '../../shared/beachhead/level';
import { MODE } from '../../shared/types';
import { load, replay } from '../pose/report/run';
import { JOINT as J } from '../rig';
import { deckOf } from './deck';

const world = { def: BEACHHEAD };
const lane = BEACHHEAD.assault!.barges[1];
const T = 90;
const carried = { ...bargeSpot(lane, 2, T), mode: MODE.GROUND, down: 0 };

// The user, 2026-12-21: "les soldats courent dans le bateau, il doivent rester statique".
describe('a runner on a landing barge', () => {
  beforeAll(load);

  it('knows the deck under him by where he stands on it at the landing clock', () => {
    const v = deckOf(world, carried, undefined, T);
    expect(v).toEqual([carried.vx, carried.vy, carried.vz]);
    // No clock, another map, down, in the air: on his own feet.
    expect(deckOf(world, carried)).toBeUndefined();
    expect(
      deckOf({ def: { ...BEACHHEAD, assault: undefined } }, carried, undefined, T),
    ).toBeUndefined();
    expect(deckOf(world, { ...carried, down: 5 }, undefined, T)).toBeUndefined();
    expect(deckOf(world, { ...carried, mode: MODE.AIR }, undefined, T)).toBeUndefined();
    // The barge's speed to the float32, but off its deck: on the beach, in the sea beside it, or
    // where the barge was a second ago.
    for (const [x, y, z] of [
      // On the wet sand ahead of the lane's grounding.
      [lane.to[0] + 6, lane.to[1], lane.to[2]],
      [carried.x, carried.y, carried.z + 4],
      [carried.x - 13, carried.y, carried.z],
    ]) {
      expect(deckOf(world, { ...carried, x, y, z }, undefined, T)).toBeUndefined();
      expect(deckOf(world, { ...carried, x, y, z }, v, T)).toBeUndefined();
    }
    // On the deck, his own step (another speed): his own.
    expect(deckOf(world, { ...carried, vx: carried.vx * 0.999, vz: 1 }, v, T)).toBeUndefined();
  });

  it('still rides it through the grounding, and is ashore after', () => {
    const v = deckOf(world, carried, undefined, T)!;
    // The drawn state eased from the last moving tick to the grounding: the deck slowing.
    const end = { ...bargeSpot(lane, 2, RUN_TICKS), mode: MODE.GROUND, down: 0 };
    const easing = { ...end, x: end.x - 0.1, vx: carried.vx / 2, vz: carried.vz / 2 };
    expect(deckOf(world, easing, v, RUN_TICKS - 0.5)).toEqual([easing.vx, easing.vy, easing.vz]);
    expect(deckOf(world, easing, v, RUN_TICKS + 0.5)).toEqual([easing.vx, easing.vy, easing.vz]);
    expect(deckOf(world, easing, undefined, RUN_TICKS + 0.5)).toBeUndefined();
    // Grounded and stopped, or walking off: his own feet.
    expect(deckOf(world, end, v, RUN_TICKS + 1)).toBeUndefined();
    expect(deckOf(world, { ...easing, vz: 0.5 }, v, RUN_TICKS + 1)).toBeUndefined();
  });

  it.each(['marine', 'ninja', 'hunter', 'xeno'])(
    'stands braced on the deck all its run, never a step (%s)',
    role => {
      const feet: number[][] = [];
      let steps = -1;
      let low = 1;
      replay({ role, move: 'barge' }, ({ i, p, r, s }) => {
        steps = r.gait.steps;
        // Braced from the first frame, until the grounding's (the last) eases him out of it.
        low = i < 359 ? Math.min(low, r.gait.aboard) : low;
        // Where each ankle stands against the carried body.
        const [l, rt] = [s.pos[J.FOOT_L], s.pos[J.FOOT_R]];
        feet.push([l[0] - p.x, l[2] - p.z, rt[0] - p.x, rt[2] - p.z]);
      });
      expect(steps).toBe(0);
      expect(low).toBe(1);
      // The swell moves him, but the feet stay where they stand on the deck.
      const drift = Math.max(
        ...feet.map(f =>
          Math.max(...[0, 2].map(k => Math.hypot(f[k] - feet[0][k], f[k + 1] - feet[0][k + 1]))),
        ),
      );
      expect(drift).toBeLessThan(0.08);
    },
  );
});
