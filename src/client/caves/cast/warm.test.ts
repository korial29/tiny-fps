// What the caves draw is built while they load, not in the frame that first shows it (docs/PERFORMANCE.md rule 5): a woman of the
// lost squad, seen near on the river's rock, froze one 460 ms (monkey, seed 1, 2026-12-29).
// Here the lost squad's bodies and the hands they keep; the scenes in warm.scenes.test.ts, the zombies in warm.rise.test.ts.
import { beforeAll, describe, expect, it } from 'vitest';
import { built, openCaves, warmMatch } from '../../../../test/caves-warm';
import type { World } from '../../../shared/world';
import { shaped } from '../../body/glove';
import { through } from '../../render/shots';
import { Verts } from '../../verts';
import { createDead } from '../dead';
import { BODY } from '../dead/data';
import { HOST, KIN } from './host';
import { HANDS, warmBodies } from './bodies';

let world: World;
let hands = 0;
beforeAll(async () => {
  const caves = await openCaves();
  world = caves.world;
  warmMatch(caves.def);
  const before = shaped;
  warmBodies(caves.def).forEach(through);
  hands = shaped - before;
}, 60_000);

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
});
