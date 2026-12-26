// The other players as soft solids for one step: bodies that push a mover out of them gently.
import { PLAYER_R } from '../constants/core';
import { MODE } from '../types';
import type { PlayerState } from '../types';
import { DREAD_BOX } from '../boss/dread/data';
import type { Body } from './collision';
import { heightOf } from './state';

type Other = Pick<
  PlayerState,
  'id' | 'x' | 'y' | 'z' | 'mode' | 'down' | 'lock' | 'dread' | 'stun'
>;

/** Whether `p` stands in the world as a body the others walk into: up, in no lock, not seated. */
const solidOf = (p: Other): boolean => !p.down && !p.lock && p.mode !== MODE.RIDE;

/**
 * The players `me` meets in his step (Body.soft): every other one up, in no lock (a glory kill, an
 * execution, a saber lock: the two close in on each other) and not seated in a rover. None for a
 * mover who is down, locked or seated. The host passes the others as they are when the step
 * runs, the client's prediction the latest snapshot's: the same float32 values while they stand.
 * The Dreadnought (boss/dread/) is as wide as its hull, and no man pushes it;
 * nor does it push a man it has thrown off (stun): it goes on past him, and his way stays the same on both sides.
 * `foe` tells his enemies (Body.foe).
 */
export const crowd = (
  players: readonly Other[],
  me: Other,
  foe: (id: number) => boolean = () => false,
): Body[] =>
  solidOf(me) && !me.dread
    ? players
        .filter(q => q.id !== me.id && solidOf(q) && !(q.dread && me.stun))
        .map(q => ({
          a: [q.x, q.y, q.z],
          b: [q.x, q.y, q.z],
          r: q.dread ? DREAD_BOX[0] : PLAYER_R,
          h: q.dread ? DREAD_BOX[1] : heightOf(q),
          soft: true,
          foe: foe(q.id),
        }))
    : [];
