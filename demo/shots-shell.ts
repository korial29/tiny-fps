// The Dictator's shell of stones on the shots page (Fly.shell): the snapshots a room would send, played
// on the page's clock, so that the match's own path draws it (Decor.shell, src/client/boss/shell/).
// The page's first fighter (Config.squad) is the Dictator, put over the arena's middle, or gliding
// there from his knee in his RISE.
import { TICK_HZ } from '../src/shared/constants/core';
import type * as Acts from '../src/shared/boss/acts';
import type * as Fight from '../src/shared/boss/data';
import type * as Orbs from '../src/shared/boss/orbs';
import type * as Stones from '../src/shared/boss/stones';
import type * as Model from '../src/client/dictator/state';
import type { Burst, PlayerState } from '../src/shared/types';
import { setBoss } from '../src/client/survival/look';
import type { Fly } from './shots-types';

// A tree from before the shell (a --ref) has not all of these: its picture is the empty hall.
const [acts] = Object.values(
  import.meta.glob<typeof Acts>('../src/shared/boss/acts.ts', { eager: true }),
);
const [fight] = Object.values(
  import.meta.glob<typeof Fight>('../src/shared/boss/data.ts', { eager: true }),
);
const [orbs] = Object.values(
  import.meta.glob<typeof Orbs>('../src/shared/boss/orbs.ts', { eager: true }),
);
const [rows] = Object.values(
  import.meta.glob<typeof Stones>('../src/shared/boss/stones.ts', { eager: true }),
);
const [model] = Object.values(
  import.meta.glob<typeof Model>('../src/client/dictator/state.ts', { eager: true }),
);

/** Where he knelt before his RISE, and the arena's middle. */
const [FROM, HOME] = [
  [2.5, 0, 0.5],
  [0, 0, -3],
];
const STONES = 24;
/** The bearing from him of who stands south of him, a little east: the harness's `front` camera. */
const SOUTH = Math.PI + 0.32;

/** The snapshot of the fight at `now` ms, `elapsed` s after the reset, as CtfScene.duel; none without `shell`. */
export const shellOf = (
  shell: Fly['shell'],
  squad: PlayerState[],
  now: number,
  elapsed: number,
): object | undefined => {
  if (!shell || !squad.length || !acts || !fight || !orbs || !rows || !model) {
    return undefined;
  }
  // A snapshot each second tick, as the room sends them.
  const tick = 2 * Math.floor((now * TICK_HZ) / 2000);
  const at = elapsed - (now / 1000 - tick / TICK_HZ);
  const [from, act, long] = shell.acts.filter(a => a[0] <= at).at(-1) ?? shell.acts[0];
  const left = Math.max(0, Math.round((from + long - at) * TICK_HZ));
  const { ACT, PHASE } = fight;
  const glide = (left - acts.RISE_SHOCK) / acts.GLIDE;
  const u = act === ACT.RISE ? 1 - Math.max(0, Math.min(1, glide)) : 1;
  const k = u * u * (3 - 2 * u);
  const fall = act === ACT.BROKEN ? Math.max(0, 1 - 4 * (at - from)) : 1;
  const [x, y, z] = HOME.map((h, i) => FROM[i] + (h + (i === 1 ? acts.FLOAT : 0) - FROM[i]) * k);
  // Empty-handed, as the room has him in this phase.
  Object.assign(squad[0], { wield: false, x, y: y * fall, z, ground: y * fall === 0 });
  setBoss(squad[0].id);
  let stones = 2 ** STONES - 1;
  for (const i of shell.gone ?? []) {
    stones &= ~(1 << i);
  }
  for (const [t, i] of shell.breaks ?? []) {
    if (t <= at) {
      const k = i === -2 ? rows.struckStone(stones, SOUTH, tick - (at - t) * TICK_HZ) : i;
      stones = k < 0 ? 0 : stones & ~(1 << k);
    }
  }
  const bursts = (shell.bursts ?? [])
    .map(([t, kind, yaw, pitch, seed]): Burst => {
      const b = orbs.burst(kind, yaw, pitch, seed);
      return { ...b, t: Math.round((at - t) * TICK_HZ) };
    })
    .filter(b => b.t >= 0 && b.t < orbs.lifeOf(b.kind));
  model.setPhase(PHASE.SHELL);
  model.setAct(act, 4 * Math.ceil(left / 4));
  model.setBursts?.(bursts, tick & 0xffff);
  return {
    tick: tick & 0xffff,
    over: false,
    players: squad,
    boss: {
      ...{ phase: PHASE.SHELL, wave: 3, left: 0, hp: 200, act, t: 4 * Math.ceil(left / 4) },
      ...{ foe: -1, strikes: [], stones, bursts },
    },
  };
};
