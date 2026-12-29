// The bodies only the caves bring, built while the match loads (docs/PERFORMANCE.md rule 5): the lost squad on the finds
// (dead/) and the ambushes' zombies, women among them, whom nobody of the room has to be. Nothing built them before a
// frame drew them: the first woman of the squad seen near, on the river's rock, froze it 460 ms, the first man, at the
// pistol, 39 ms (monkey, seed 1, 2026-12-29).
import { CAVES_RANK, SQUAD } from '../../../shared/caves/data';
import type { WorldDef } from '../../../shared/world';
import type { Choice } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { asked } from '../../render/late/asked';
import { outfit } from '../../render/shots';
import type { Step } from '../../render/shots';
import { sliced } from '../../shape/slices';
import { WARM_HANDS } from '../../survival/data';
import { scratch } from '../../verts';
import { arms } from '../../weapons/kit';
import { createDead } from '../dead';
import { BODY, MEN } from '../dead/data';

/** Hands this builds beside the survival's own (survival/data.ts WARM_HANDS): kept as long. */
export const HANDS = 32;
/** An id no player has, for the squad's zombies: theirs is the room's to give. */
const NOBODY = -60;
/** Metres each body is seen from: a level each (dead/data.ts BODY). */
const AWAY = [(BODY.far + BODY.near) / 2, (BODY.near + BODY.close) / 2, BODY.close / 2];

/** The steps that build them, for the map `def`. */
export const warmBodies = (def: WorldDef): Step[] => {
  const { finds } = def.caves!;
  const builds = new Set([...MEN.map(m => m.build), ...SQUAD.map(s => s.body ?? 0)]);
  // A man's skins are every match's (warmSteps()).
  builds.delete(0);
  return [
    () => arms.keepHands(WARM_HANDS + HANDS),
    ...[...builds].flatMap(outfit),
    // One find at a time, what its body misses a piece a slice.
    ...finds.flatMap((find, i) => {
      const dead = createDead(finds, i);
      return AWAY.map(d => {
        const eye: Vec3 = [find.at[0], find.at[1] + d, find.at[2]];
        const draw = () => void scratch(v => dead(v, [], eye, 0, undefined));
        return sliced(function* () {
          for (const make of asked(draw)) {
            yield;
            yield* make();
          }
          yield;
          draw();
        });
      });
    }),
    // White, as the room colours them (shared/room/caves/body.ts).
    ...SQUAD.flatMap((man, i) =>
      arms.fitting(
        NOBODY - i,
        man.body ?? 0,
        { ...man, rank: CAVES_RANK } as Choice,
        [1, 1, 1],
        !!def.helmets,
        !!def.armor,
      ),
    ),
  ];
};
