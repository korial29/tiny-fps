// A man up on a fallen trunk or a step of the guards' plain (docs/CAVES.md "The chief"; the user, 2026-12-31: "you can climb on a
// rock and kill everyone without doing anything"): their halberds reach him, and a blow that lands throws him down.
// Beside ward.ts, which melee.ts reads in every match: nothing of host.ts here.
import { PERCH } from '../../caves/data';
import { forward, norm } from '../../physics';
import { floorAt } from '../../physics/collision';
import type { PlayerState } from '../../types';
import type { World } from '../../world';
import type { Room } from '../../room';
import type { Player } from '../shared';

type Place = Pick<PlayerState, 'x' | 'y' | 'z'>;

/** Metres a floor may be over the feet that stand on it: rounding. */
const EDGE = 0.02;

/** Whether what `q` stands on, or is over in a jump, is PERCH.step above the feet of `p`: a ring and a crescent go by under him. */
export const aloft = (world: World, p: Place, { x, y, z }: Place): boolean =>
  floorAt(world, x, z, y + EDGE) >= p.y + PERCH.step;

/** The way down from where `q` stands, the nearest to straight away from `p`; undefined: none, the place is wider than that. */
const wayDown = (world: World, p: Place, q: Place): readonly [number, number] | undefined => {
  const away = Math.atan2(p.x - q.x, p.z - q.z);
  const low = floorAt(world, q.x, q.z, q.y + EDGE) - PERCH.step;
  for (const aside of PERCH.asides) {
    const [dx, dz] = forward(norm(away + aside));
    if (floorAt(world, q.x + dx * PERCH.far, q.z + dz * PERCH.far, q.y + PERCH.over) <= low) {
      return [dx, dz];
    }
  }
  return undefined;
};

/** How a blow of `by` throws `foe`, (dx, dz) at `push` m/s: as any, but one of the caves' guards at a man up on something throws him down from it. */
export const thrown = (
  { ctf: { caves }, world }: Room,
  by: Player,
  foe: Player,
  [dx, dz]: readonly [number, number],
  push: number,
): readonly [number, number, number] => {
  const i = caves?.owner.get(by.info.id);
  // Over the plain, not over the guard: he may have climbed on it too.
  const plain = i === undefined ? undefined : caves!.state.def.ambushes[i].arena?.at[1];
  if (plain === undefined || !aloft(world, { ...by.state, y: plain }, foe.state)) {
    return [dx, dz, push];
  }
  return [...(wayDown(world, by.state, foe.state) ?? [dx, dz]), PERCH.push];
};
