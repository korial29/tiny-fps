// The Dreadnought's acts in its yard (Fly.machine): a move of the report's (src/client/pose/report/dread.ts)
// played on the page's clock by the page's first fighter (Config.squad), told as snapshots tell it; the second
// is its killer, where the move has one. A tree from before its acts shows it as it stands.
import type { executioner } from '../src/client/pose/report/execution';
import type { DREAD_MOVES } from '../src/client/pose/report/dread';
import type * as State from '../src/client/dread/state';
import { DREAD_GIRTH } from '../src/shared/boss/dread/data';
import { DOWN_TICKS } from '../src/shared/constants/guns';
import { TICK_HZ } from '../src/shared/constants/core';
import type { PlayerState } from '../src/shared/types';
import type { World } from '../src/shared/world';
import type { Fly } from './shots-types';

const [state] = Object.values(
  import.meta.glob<typeof State>('../src/client/dread/state.ts', { eager: true }),
);
const [moves] = Object.values(
  import.meta.glob<{ DREAD_MOVES: typeof DREAD_MOVES }>('../src/client/pose/report/dread.ts', {
    eager: true,
  }),
);
const [exec] = Object.values(
  import.meta.glob<{ executioner: typeof executioner }>('../src/client/pose/report/execution.ts', {
    eager: true,
  }),
);

let on: { cam: Fly['machine']; k: number; killer?: ReturnType<typeof executioner> } | undefined;

/** Moves it on to `elapsed` seconds after the reset: whom the frame draws of `squad`. */
export const machineAt = (
  cam: Fly['machine'],
  squad: PlayerState[],
  world: World,
  elapsed: number,
): PlayerState[] => {
  if (!cam || !state) {
    return squad;
  }
  const [me, foe] = squad;
  const move = moves?.DREAD_MOVES[cam.move];
  const [x, y, z] = cam.at;
  const to = Math.floor(elapsed * TICK_HZ + 1e-6);
  if (on?.cam !== cam || to < on.k) {
    on = { cam, k: -1 };
    state.setDread(undefined);
    Object.assign(me, { x, y, z, yaw: (cam.yaw * Math.PI) / 180, vx: 0, vy: 0, vz: 0 });
    Object.assign(me, { ground: true, dread: true, wield: false });
    Object.assign(me, { lock: 0, foe: 0, exec: 0, down: 0 });
    if (move?.killer) {
      on.killer = exec.executioner(me, move.killer.blade, move.killer.from, world, DREAD_GIRTH);
    }
  }
  if (!move) {
    state.setDread(me.id);
    return [me];
  }
  while (on.k < to) {
    const k = ++on.k;
    const dies = move.dread!.dies;
    if (dies === undefined || k < dies) {
      move.host?.(k, me);
    } else {
      me.down = Math.max(1, DOWN_TICKS - (k - dies));
    }
    me.y = y;
    on.killer?.step(k);
    state.tellDread(me.id, move.dread!.word(k, me));
  }
  if (!on.killer) {
    return [me];
  }
  // He keeps his own id, which his colour goes by.
  const id = foe.id;
  Object.assign(foe, on.killer.me, { id });
  if (me.lock) {
    me.foe = id;
  }
  return [me, foe];
};
