// The caves' brood under the rock (Fly.hang): the page's first fighter (Config.squad) up a wall, across the ceiling
// to him, its wait, its warning and its drop, played by the real rules in the map itself (src/client/pose/report/
// hang.ts). A tree from before it shows the squad where it stands.
import { had } from './had';
import type * as Falls from '../src/client/caves/grit';
import type * as Kit from '../src/client/caves/kit';
import type * as Hang from '../src/client/pose/report/hang';
import { TICK_HZ } from '../src/shared/constants/core';
import type { PlayerState } from '../src/shared/types';
import type { World } from '../src/shared/world';
import type { Out } from '../src/client/verts';
import type { Fly, Vec3 } from './shots-types';

const [hang] = Object.values(
  import.meta.glob<typeof Hang>('../src/client/pose/report/hang.ts', { eager: true }),
);
/** The caves' own code (src/client/caves/kit.ts), for a move of the brood's in the yard; a tree from before has it among the classes'. */
export const { loadCavesKit } = had(
  import.meta.glob<typeof Kit>('../src/client/caves/kit.ts', { eager: true }),
);
const [falls] = Object.values(
  import.meta.glob<typeof Falls>('../src/client/caves/grit.ts', { eager: true }),
);
const grit = falls?.createGrit();
/** The grit under it as it is about to drop (caves/grit.ts), as a match draws it. */
export const gritAt = (cam: Fly['hang'], squad: PlayerState[], dt: number, eye: Vec3) =>
  cam && grit && ((v: Out) => grit.draw({ v, eye, dt, others: [squad[0]] }));
let on: { cam: Fly['hang']; k: number; go: ReturnType<typeof Hang.hunting> } | undefined;

/** Moves it on to `elapsed` seconds after the reset: whom the frame draws of `squad`. */
export const hangAt = (
  cam: Fly['hang'],
  squad: PlayerState[],
  world: World,
  elapsed: number,
): PlayerState[] => {
  if (!cam || !hang) {
    return squad;
  }
  const to = Math.floor(elapsed * TICK_HZ + 1e-6);
  if (on?.cam !== cam || to < on.k) {
    on = { cam, k: -1, go: hang.hunting(cam as Hang.Hung, world) };
  }
  while (on.k < to) {
    on.go(++on.k, squad[0]);
  }
  return [squad[0]];
};
