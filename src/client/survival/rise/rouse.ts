// A runner's rise from the body it took, kept frame by frame (soldier/animate.ts). No DOM.
import { RISE } from '../../../shared/survival/crawler/data';
import type { PlayerState } from '../../../shared/types';
import type { Pose } from '../../rig';
import type { Runner } from '../../soldier/types';
import { victimOf } from '../crawler/kin';
import { FELL } from './data';
import { falling, riseOn } from './rise';

/** The body of a man the room never had, as last drawn: lying, or still on his feet, and then it falls first. */
export interface Left {
  laid?: Pose;
  stood?: Pose;
}

/** Those bodies, by the id their zombie gives (the caves' scenes). */
const bodies = new Map<number, Left>();
export const leaveBody = (id: number, left: Left): void => void bodies.set(id, left);

/**
 * How far up `r` is, a zombie drawn as `p`, and the body it gets up from, as that one was last drawn
 * lying: from its first frame, or it stood there for one.
 */
export const rouse = (r: Runner, p: PlayerState, dt: number, book: Map<number, Runner>) => {
  if (!p.rise) {
    r.rise = r.corpse = r.felled = undefined;
    return;
  }
  r.rise = riseOn(r.rise, p.rise, dt);
  const man = victimOf(p.id);
  if (!r.corpse && man !== undefined) {
    const left = bodies.get(man);
    r.corpse = book.get(man)?.laid ?? left?.laid;
    r.felled = r.corpse ? undefined : left?.stood;
  }
  if (r.felled) {
    const u = Math.min(1, (r.rise * RISE) / FELL);
    r.corpse = falling(r.felled, u);
    r.felled = u < 1 ? r.felled : undefined;
  }
};
