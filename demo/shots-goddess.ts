// Kazehime's acts in her nave (Fly.goddess): a move of the report's (src/client/pose/report/kaze.ts) played on the
// page's clock by the page's first fighter (Config.squad), told as snapshots tell it; the second is her killer, where
// the move has one. A tree from before her acts shows her as she hangs.
import type { executioner } from '../src/client/pose/report/execution';
import type { KAZE_MOVES } from '../src/client/pose/report/kaze';
import type * as Borne from '../src/client/kaze/state';
import type * as State from '../src/client/kaze/state';
import { DRAFT, HEIGHT } from '../src/shared/boss/kaze/data';
import { DOWN_TICKS } from '../src/shared/constants/guns';
import { TICK_HZ } from '../src/shared/constants/core';
import { MODE } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import type { World } from '../src/shared/world';
import type { Fly } from './shots-types';

const [state] = Object.values(
  import.meta.glob<typeof State>('../src/client/kaze/state.ts', { eager: true }),
);
const [moves] = Object.values(
  import.meta.glob<{ KAZE_MOVES: typeof KAZE_MOVES }>('../src/client/pose/report/kaze.ts', {
    eager: true,
  }),
);
const [exec] = Object.values(
  import.meta.glob<{ executioner: typeof executioner }>('../src/client/pose/report/execution.ts', {
    eager: true,
  }),
);

const [borne] = Object.values(
  import.meta.glob<Partial<typeof Borne>>('../src/client/kaze/state.ts', { eager: true }),
);

/** A red carried by one of her updrafts, `t` seconds in (shared/boss/kaze/wind.ts): up, held, let down. */
const ride = (p: PlayerState, [x, floor, z]: readonly number[], t: number): void => {
  borne?.loft?.([{ x, z, t: DRAFT.wind }]);
  const up = DRAFT.up / TICK_HZ;
  const rise = Math.min(DRAFT.lift * t, DRAFT.top * (1 - Math.exp(-3 * t)));
  const y = t < up ? rise : Math.max(0, DRAFT.top - DRAFT.fall * (t - up));
  const flies = y > 0 && t > 0;
  Object.assign(p, { x, y: floor + y, z, vx: 0, vz: 0, ground: !flies });
  p.mode = flies ? MODE.AIR : MODE.GROUND;
  p.vy = t >= up ? -DRAFT.fall : DRAFT.lift * Math.exp(-3 * t);
};

let on: { cam: Fly['goddess']; k: number; killer?: ReturnType<typeof executioner> } | undefined;

/** Moves her on to `elapsed` seconds after the reset: whom the frame draws of `squad`. */
export const goddessAt = (
  cam: Fly['goddess'],
  squad: PlayerState[],
  world: World,
  elapsed: number,
): PlayerState[] => {
  if (!cam || !state) {
    return squad;
  }
  const [me, foe] = squad;
  const move = moves?.KAZE_MOVES[cam.move];
  const [x, y, z] = cam.at;
  if (cam.move === 'updraft') {
    ride(foe, cam.at, elapsed - 0.8);
    return [foe];
  }
  const to = Math.floor(elapsed * TICK_HZ + 1e-6);
  if (on?.cam !== cam || to < on.k) {
    on = { cam, k: -1 };
    state.setKaze(undefined);
    Object.assign(me, { x, y, z, yaw: (cam.yaw * Math.PI) / 180, vx: 0, vy: 0, vz: 0 });
    Object.assign(me, { ground: true, wield: false, lock: 0, foe: 0, exec: 0, down: 0 });
    if (move?.killer) {
      on.killer = exec.executioner(me, move.killer.blade, move.killer.from, world);
    }
  }
  if (!move) {
    me.y = y + (cam.low ? 0 : HEIGHT.altar);
    state.setKaze(me.id, state.LOOKS[cam.low ? 1 : 0]);
    return [me];
  }
  while (on.k < to) {
    const k = ++on.k;
    const dies = move.kaze!.dies;
    if (dies === undefined || k < dies) {
      move.host?.(k, me);
    } else {
      me.down = Math.max(1, DOWN_TICKS - (k - dies));
    }
    on.killer?.step(k);
    state.tellKaze(me.id, move.kaze!.word(k, me) as never);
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
