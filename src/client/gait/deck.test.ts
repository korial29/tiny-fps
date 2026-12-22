import { beforeAll, describe, expect, it } from 'vitest';
import { RUN_TICKS, bargeSpot } from '../../shared/assault';
import { BEACHHEAD } from '../../shared/beachhead/level';
import { spawn } from '../../shared/physics';
import { MODE } from '../../shared/types';
import { build } from '../../shared/world';
import { load, replay } from '../pose/report/run';
import { JOINT as J } from '../rig';
import { deckOf, onDeck } from './deck';

const world = { def: BEACHHEAD };
const lane = BEACHHEAD.assault!.barges[1];
const T = 90;
const carried = { ...bargeSpot(lane, 2, T), mode: MODE.GROUND, down: 0 };

// The user, 2026-12-21: "les soldats courent dans le bateau, il doivent rester statique".
describe('a runner on a landing barge', () => {
  beforeAll(load);

  it('knows the deck under him by where he is on it at the landing clock', () => {
    const v = [carried.vx, 0, carried.vz];
    expect(deckOf(world, carried, T)?.v).toEqual(v);
    // Walking on it, or in a jump over it, it carries him too (the user, 2026-12-22).
    expect(deckOf(world, { ...carried, x: carried.x + 1, z: carried.z + 0.5 }, T)?.v).toEqual(v);
    expect(deckOf(world, { ...carried, y: carried.y + 1.2, mode: MODE.AIR }, T)?.v).toEqual(v);
    // No clock, another map, down, swimming: on his own feet.
    expect(deckOf(world, carried)).toBeUndefined();
    expect(deckOf({ def: { ...BEACHHEAD, assault: undefined } }, carried, T)).toBeUndefined();
    expect(deckOf(world, { ...carried, down: 5 }, T)).toBeUndefined();
    expect(deckOf(world, { ...carried, mode: MODE.SWIM }, T)).toBeUndefined();
    // Off its deck: on the beach, in the sea beside it, or where the barge was a second ago.
    for (const [x, y, z] of [
      // On the wet sand ahead of the lane's grounding.
      [lane.to[0] + 6, lane.to[1], lane.to[2]],
      [carried.x, carried.y, carried.z + 4],
      [carried.x - 13, carried.y, carried.z],
    ]) {
      expect(deckOf(world, { ...carried, x, y, z }, T)).toBeUndefined();
    }
  });

  it('reads his own speed against it: still as he stands, his walk as he walks', () => {
    const deck = deckOf(world, carried, T);
    const p = { ...spawn(1, build(BEACHHEAD), 0), ...carried };
    const still = onDeck(p, deck);
    expect(Math.hypot(still.vx, still.vz)).toBeLessThan(1e-5);
    expect(onDeck({ ...p, vz: p.vz + 3 }, deck).vz).toBeCloseTo(3, 5);
  });

  it('leaves him on his own feet once it has grounded', () => {
    const end = { ...bargeSpot(lane, 2, RUN_TICKS), mode: MODE.GROUND, down: 0 };
    expect(deckOf(world, end, RUN_TICKS - 0.5)).toBeDefined();
    expect(deckOf(world, end, RUN_TICKS)).toBeUndefined();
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
