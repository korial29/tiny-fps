import { beforeAll, describe, expect, it } from 'vitest';
import { bargeSpot } from '../../shared/assault';
import { BEACHHEAD } from '../../shared/beachhead/level';
import { MODE } from '../../shared/types';
import { load, replay } from '../pose/report/run';
import { JOINT as J } from '../rig';
import { deckOf } from './deck';

const world = { def: BEACHHEAD };
const lane = BEACHHEAD.assault!.barges[1];
const carried = { ...bargeSpot(lane, 2, 90), mode: MODE.GROUND, down: 0 };

// The user, 2026-12-21: "les soldats courent dans le bateau, il doivent rester statique".
describe('a runner on a landing barge', () => {
  beforeAll(load);

  it('knows the deck under him by his speed alone', () => {
    const v = deckOf(world, carried);
    expect(v).toEqual([carried.vx, carried.vy, carried.vz]);
    // On his own feet: another speed, another map, down, in the air.
    expect(deckOf(world, { ...carried, vx: carried.vx * 0.999 })).toBeUndefined();
    expect(deckOf({ def: { ...BEACHHEAD, assault: undefined } }, carried)).toBeUndefined();
    expect(deckOf(world, { ...carried, down: 5 })).toBeUndefined();
    expect(deckOf(world, { ...carried, mode: MODE.AIR })).toBeUndefined();
    // Eased to the grounding the deck slows along its line; stopped, he is ashore.
    const half = { ...carried, vx: carried.vx / 2, vz: carried.vz / 2 };
    expect(deckOf(world, half, v)).toEqual([half.vx, half.vy, half.vz]);
    expect(deckOf(world, half)).toBeUndefined();
    expect(deckOf(world, { ...carried, vx: 0, vz: 0 }, v)).toBeUndefined();
    expect(deckOf(world, { ...half, vz: 0.5 }, v)).toBeUndefined();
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
