// The Dictator's storm on the shots page (Fly.storm): the snapshots a room would send, played on the
// page's clock, so that the match's own path draws it (Decor.storm, src/client/boss/storm/). The
// page's first fighter (Config.squad) is the Dictator, put where the camera has him.
import { TICK_HZ } from '../src/shared/constants/core';
import type * as Acts from '../src/shared/boss/acts';
import type * as Fight from '../src/shared/boss/data';
import type * as Model from '../src/client/dictator/state';
import type { PlayerState } from '../src/shared/types';
import { setBoss } from '../src/client/survival/look';
import type { Fly } from './shots-types';

// A tree from before the storm (a --ref) has none of these: its picture is the empty hall.
const [acts] = Object.values(
  import.meta.glob<typeof Acts>('../src/shared/boss/acts.ts', { eager: true }),
);
const [fight] = Object.values(
  import.meta.glob<typeof Fight>('../src/shared/boss/data.ts', { eager: true }),
);
const [model] = Object.values(
  import.meta.glob<typeof Model>('../src/client/dictator/state.ts', { eager: true }),
);

/** The snapshot of the fight at `now` ms, `elapsed` s after the reset, as CtfScene.duel; none without `storm`. */
export const duelOf = (
  storm: Fly['storm'],
  squad: PlayerState[],
  now: number,
  elapsed: number,
): object | undefined => {
  if (!storm || !squad.length || !acts || !fight || !model) {
    return undefined;
  }
  const { RISE, RISE_SHOCK, WARN } = acts;
  const { ACT, PHASE } = fight;
  const him = squad[0];
  const [x, y, z] = storm.him;
  Object.assign(him, { x, y, z, ground: y === 0 });
  setBoss(him.id);
  // A snapshot each second tick, as the room sends them.
  const tick = 2 * Math.floor((now * TICK_HZ) / 2000);
  const at = elapsed - (now / 1000 - tick / TICK_HZ);
  const strikes = storm.falls
    .map(([sx, sz, t]) => ({ x: sx, y: 0, z: sz, t: Math.round((t - at) * TICK_HZ) }))
    .filter(s => s.t > 0 && s.t <= WARN);
  // The shock leaves RISE_SHOCK before the rise's end.
  const left = storm.rise === undefined ? -1 : Math.round((storm.rise - at) * TICK_HZ) + RISE_SHOCK;
  const rising = left > 0 && left <= RISE;
  const [act, t] = rising ? [ACT.RISE, 4 * Math.ceil(left / 4)] : [ACT.CAST, 0];
  model.setPhase(PHASE.STORM);
  model.setAct(act, t);
  return {
    tick: tick & 0xffff,
    over: false,
    players: squad,
    boss: { phase: PHASE.STORM, wave: 3, left: 0, hp: 200, act, t, foe: -1, strikes },
  };
};
