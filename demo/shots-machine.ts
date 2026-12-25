// The Dreadnought's acts in its yard (Fly.machine): a move of the report's (src/client/pose/report/dread.ts)
// played on the page's clock by the page's first fighter (Config.squad), told as snapshots tell it; the second
// is its killer, where the move has one. A tree from before its acts shows it as it stands.
import type { executioner } from '../src/client/pose/report/execution';
import type { DREAD_MOVES } from '../src/client/pose/report/dread';
import type * as State from '../src/client/dread/state';
import { ACT } from '../src/shared/boss/data';
import { DREAD_GIRTH, MISSILES, SLAM } from '../src/shared/boss/dread/data';
import { RING_LIFE } from '../src/shared/boss/dread/ring';
import { DOWN_TICKS } from '../src/shared/constants/guns';
import { TICK_HZ } from '../src/shared/constants/core';
import type { BossState, PlayerState, Ring, Strike } from '../src/shared/types';
import { setBoss } from '../src/client/survival/look';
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

/** Where its missiles fall, off it (its right, ahead): two on who stands before it, the rest round him. */
const FALLS = [
  [0.4, 13],
  [3.6, 10.5],
  [-4.4, 12],
  [-1.5, 8],
  [5.4, 15.5],
  [-5, 17],
];
/** What the room would add to the word of its acts: the missiles' marks, its fist's rings (room/boss/dread/). */
let strikes: Strike[] = [];
let rings: Ring[] = [];
let act = -1;
let told: { tick: number; over: boolean; boss: BossState; players: PlayerState[] } | undefined;
const tells = (k: number, me: PlayerState, word: Partial<BossState>): BossState => {
  const { x, y, z } = me;
  const [s, c] = [Math.sin(me.yaw), Math.cos(me.yaw)];
  strikes = strikes.map(q => ({ ...q, t: q.t - 1 })).filter(q => q.t > 0);
  rings = rings.map(r => ({ ...r, t: r.t + 1 })).filter(r => r.t < RING_LIFE);
  if (word.act !== act) {
    act = word.act!;
    if (act === ACT.MISSILES) {
      strikes = FALLS.slice(0, MISSILES.n).map(([aside, ahead], i) => ({
        ...{ x: x + c * aside - s * ahead, y, z: z - s * aside - c * ahead },
        t: MISSILES.wind + i * MISSILES.gap,
      }));
    } else if (act === ACT.SLAM) {
      rings.push({ x, y, z, t: 0 });
      again = k + SLAM.gap;
      twice = word.t! > SLAM.ticks + 8;
    }
  }
  if (twice && k === again) {
    rings.push({ x, y, z, t: 0 });
  }
  return {
    ...{ wave: 0, left: 0, hp: 200, foe: -1, stones: 0, bursts: [], strikes },
    ...(word as Pick<BossState, 'phase' | 'act' | 't'>),
    dread: { ...word.dread!, rings },
  };
};
let [again, twice] = [0, false];

/** The snapshot of its fight as machineAt() last moved it on, as CtfScene.duel; none without one. */
export const machineTold = (cam: Fly['machine']): object | undefined =>
  cam && on ? told : undefined;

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
    [strikes, rings, act, told, twice] = [[], [], -1, undefined, false];
    setBoss(me.id, 'dreadnought');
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
    const boss = tells(k, me, move.dread!.word(k, me));
    state.tellDread(me.id, boss);
    told = { tick: k & 0xffff, over: false, boss, players: [{ ...me }] };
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
