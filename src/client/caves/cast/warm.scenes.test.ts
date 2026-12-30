// What the caves' scenes draw is all built while they load (bodies.ts and warm.ts; see warm.test.ts).
import { beforeAll, describe, expect, it } from 'vitest';
import { built, openCaves, warmMatch } from '../../../../test/caves-warm';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { through } from '../../render/shots';
import { warmBrood } from '../../survival/warm';
import { Verts } from '../../verts';
import { castOf } from './index';
import { warmScenes } from './warm';

let world: World;
beforeAll(async () => {
  const caves = await openCaves();
  world = caves.world;
  warmMatch(caves.def);
  warmBrood(caves.def).forEach(through);
  warmScenes(caves.def).forEach(through);
}, 60_000);

describe('the caves’ warm-up', () => {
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
});
