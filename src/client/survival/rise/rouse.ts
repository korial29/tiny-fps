// A runner's rise from the body it took, kept frame by frame (soldier/animate.ts). No DOM.
import type { PlayerState } from '../../../shared/types';
import type { Pose } from '../../rig';
import type { Runner } from '../../soldier/types';
import { victimOf } from '../crawler/kin';
import { riseOn } from './rise';

/** The bodies of men the room never had, as they were last drawn lying, by the id their zombie gives (the caves' scenes). */
const bodies = new Map<number, Pose | undefined>();
export const leaveBody = (id: number, laid: Pose | undefined): void => void bodies.set(id, laid);

/**
 * How far up `r` is, a zombie drawn as `p`, and the body it gets up from, as that one was last drawn
 * lying: from its first frame, or it stood there for one.
 */
export const rouse = (r: Runner, p: PlayerState, dt: number, book: Map<number, Runner>) => {
  if (!p.rise) {
    r.rise = r.corpse = undefined;
    return;
  }
  r.rise = riseOn(r.rise, p.rise, dt);
  const man = victimOf(p.id);
  r.corpse ??= man === undefined ? undefined : (book.get(man)?.laid ?? bodies.get(man));
};
