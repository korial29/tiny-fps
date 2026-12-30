// What the ambushes' zombies draw as they rise is all built while the caves load (warm.test.ts). Without the match's own warm
// steps, which this check does not stand on: all it finds there is the brood's or the squad's.
import { beforeAll, describe, expect, it } from 'vitest';
import { built, openCaves } from '../../../../test/caves-warm';
import { CAVES_RANK, SQUAD } from '../../../shared/caves/data';
import { STILL } from '../../../shared/physics';
import { KIND, RISE } from '../../../shared/survival/crawler/data';
import type { Choice, PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import { through } from '../../render/shots';
import type { Runner } from '../../soldier/types';
import { setKin } from '../../survival/crawler/kin';
import { createHorde } from '../../survival/horde';
import { warmBrood } from '../../survival/warm';
import { Verts } from '../../verts';
import { arms } from '../../weapons/kit';
import { warmBodies } from './bodies';

let world: World;
beforeAll(async () => {
  const caves = await openCaves();
  world = caves.world;
  warmBrood(caves.def).forEach(through);
  warmBodies(caves.def).forEach(through);
}, 60_000);

describe('the caves’ warm-up', () => {
  it('leaves nothing to build of the squad’s zombies as they rise and walk', () => {
    const late = SQUAD.flatMap((man, i) => {
      const id = 40 + i;
      setKin([{ id, kind: KIND.ZOMBIE }]);
      const horde = createHorde(world);
      const book = new Map<number, Runner>();
      const looks = new Map([[id, { ...man, rank: CAVES_RANK } as Choice]]);
      const builds = new Map([[id, man.body ?? 0]]);
      return Array.from({ length: 60 * (RISE + 1) }, (_, k) => k).flatMap(k => {
        const p = {
          ...STILL,
          ...{ id, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, fists: true },
          ...(k < 60 * RISE && { rise: 60 * RISE - k }),
        } as PlayerState;
        const drawn = () => {
          arms.animate(book, [p], 1 / 60, world, undefined, [], builds, looks);
          for (const [lod, away] of [
            [0, 30],
            [1, 9],
            [3, 2],
          ]) {
            const [v, pieces, r] = [new Verts(), [], book.get(id)!];
            horde.begin([p], undefined, [0, 1.6, away]);
            horde.wears(p, arms.soldier(v, r, [1, 1, 1], lod, false, true, pieces), r, pieces);
          }
        };
        return built(`zombie ${i} at ${k}`, drawn, false);
      });
    });
    setKin([]);
    expect(late).toEqual([]);
  });
});
