// What the caves draw is built while they load, not in the frame that first shows it (docs/PERFORMANCE.md rule 5): a woman of the
// lost squad, seen near on the river's rock, froze one 460 ms (monkey, seed 1, 2026-12-29).
import { beforeAll, describe, expect, it } from 'vitest';
import { CAVES_MAP, CAVES_RANK, SQUAD } from '../../../shared/caves/data';
import { loadCaves } from '../../../shared/caves/load';
import { mapOf } from '../../../shared/maps';
import { STILL } from '../../../shared/physics';
import { KIND, RISE } from '../../../shared/survival/crawler/data';
import type { Choice, PlayerState } from '../../../shared/types';
import { build } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { shaped } from '../../body/glove';
import type { Vec3 } from '../../mesh';
import { filled, used } from '../../render/store';
import { through, warmSteps } from '../../render/shots';
import type { Runner } from '../../soldier/types';
import { setKin } from '../../survival/crawler/kin';
import { createHorde } from '../../survival/horde';
import { setLook } from '../../survival/look';
import { warmBrood } from '../../survival/warm';
import { Verts } from '../../verts';
import { arms, loadWeapons } from '../../weapons/kit';
import { createDead } from '../dead';
import { BODY } from '../dead/data';
import { HOST, KIN } from './host';
import { loadCavesKit } from '../kit';
import { HANDS, warmBodies } from './bodies';
import { castOf } from './index';
import { warmScenes } from './warm';

let world: World;
let hands = 0;
beforeAll(async () => {
  await loadCaves();
  await loadWeapons();
  await loadCavesKit();
  const def = mapOf(CAVES_MAP);
  world = build(def);
  setLook('survival');
  // As play/entry.ts runs them.
  [...warmSteps(0, false, def), ...warmBrood(def)].forEach(through);
  const before = shaped;
  warmBodies(def).forEach(through);
  hands = shaped - before;
  warmScenes(def).forEach(through);
}, 60_000);

/**
 * What `draw` built, said by `what`: nothing when all of it was there. The `hands` of a rising zombie are left out: a step
 * of their curl is 2 to 5 ms in Node, and all of them in the squad's skins some 100 MB.
 */
const built = (what: string, draw: () => void, hands = true): string[] => {
  const was = [filled, used, shaped];
  draw();
  const now = [filled, used, hands ? shaped : was[2]].map((v, i) => v - was[i]);
  return now.some(Boolean) ? [`${what}: ${now.join(' ')}`] : [];
};

describe('the caves’ warm-up', () => {
  it('asks the cache for as many hands as it builds', () => {
    expect(hands).toBeGreaterThan(0);
    expect(hands).toBeLessThanOrEqual(HANDS);
  });

  it('leaves no body of the lost squad to build, whoever finds it and from however far', () => {
    const { finds } = world.def.caves!;
    const dead = createDead(finds);
    const late = (['gear', 'ninja', 'hunter'] as const).flatMap(set =>
      finds.flatMap(({ at: [x, y, z] }, i) =>
        [30, 13, 8, 4.5, 2].flatMap(d =>
          built(`${set} ${i} from ${d} m`, () =>
            dead(new Verts(), [], [x, y + d, z], 1, undefined, set),
          ),
        ),
      ),
    );
    expect(late).toEqual([]);
  });

  it('gives no actor the id of one of the dead, who would be dressed as him', () => {
    const dead = world.def.caves!.finds.map((_, i) => BODY.id - i);
    expect([...KIN.map(a => a.id), HOST].filter(id => dead.includes(id))).toEqual([]);
  });

  it('leaves nothing of its scenes to build', () => {
    const eyes: Record<string, Vec3> = {
      latched: [8.4, 4.7, 25.4],
      ceiling: [8.7, 17.1, -47.5],
      threat: [76, 36.6, 53],
    };
    const late = world.def
      .caves!.scenes.filter(s => eyes[s.kind])
      .flatMap(scene => {
        const act = castOf(scene, world);
        return Array.from({ length: 600 }, (_, i) => i / 60).flatMap(t =>
          built(`${scene.kind} at ${t}`, () =>
            act.draw({
              v: new Verts(),
              pieces: [],
              eye: act.view?.(t).at ?? eyes[scene.kind],
              t,
              dt: 1 / 60,
            }),
          ),
        );
      });
    expect(late).toEqual([]);
  });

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
