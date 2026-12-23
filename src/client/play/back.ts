// The seconds until the own player down in the landing is back (assault/back.ts, the room's own
// rules), counted on the snapshots' clock: the host holds his `down` at DOWN_TICKS until then, which
// showed "2.0" all along (the user, 2026-12-22). In capture the flag and deathmatch, the wait of
// respawn/ from his fall. No DOM.
import { TICK_HZ } from '../../shared/constants/core';
import { backIn } from '../../shared/assault/back';
import type { AssaultDef } from '../../shared/assault/types';
import type { Snapshot } from '../../shared/types';

export interface Back {
  /**
   * At the latest snapshot `s`, the own player `id` being drawn down or not, `team` each player's
   * team: his seconds left. NaN while a barge someone holds decides it, Infinity when the match ends
   * first; undefined when he is up or there is neither a landing nor a `wait` (ticks from the fall).
   */
  left(
    s: Snapshot | undefined,
    id: number,
    down: boolean,
    team: (id: number) => number | undefined,
    wait?: number,
  ): number | undefined;
}

export const createBack = (def: AssaultDef | undefined): Back => {
  /** The round's tick he fell at, and whether the summit was locked then. */
  let fell = -1;
  let locked = true;
  /** The host tick (u16) he fell at, outside the landing. */
  let felled: number | undefined;
  let attack = 0;
  let of: (id: number) => number | undefined = () => undefined;
  const attacks = (id: number) => of(id) === attack;

  return {
    left: (s, id, down, team, wait) => {
      const a = s?.assault;
      if (wait !== undefined && s && !a) {
        if (!down) {
          felled = undefined;
          return undefined;
        }
        felled ??= s.tick;
        return Math.max(0, wait - ((s.tick - felled) & 0xffff)) / TICK_HZ;
      }
      if (!def || !s || !a || !down) {
        fell = -1;
        return undefined;
      }
      if (fell < 0 || a.t < fell) {
        [fell, locked] = [a.t, a.locked];
      }
      [attack, of] = [a.attack, team];
      return s.over
        ? Infinity
        : Math.max(0, backIn(def, a, id, fell, locked, s.players, attacks) / TICK_HZ);
    },
  };
};
