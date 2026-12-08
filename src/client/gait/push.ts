// The weights of a wall jump's push (clip/kick.ts), apart from its posing (kick.ts) so that the
// wall-run's holds (reach.ts) and the hands' curl (soldier/animate.ts) read them alone.
import { OFF_WALL, PUSH } from '../clip/kick';
import { span } from '../shape/ease';
import { ease } from './maths';
import type { Leap } from './leap';

/** How much of the wall-run's holds on the wall (reach.ts) a kick has let go: 0 to 1. */
export const offWall = (l: Readonly<Leap>) =>
  l.wall && l.cue.t != Infinity ? l.w * ease(span(l.cue.t, 0, OFF_WALL)) : 0;

/** The push's weight this frame: whole, then out over PUSH. 0 for no kick. */
export const pushOf = (l: Readonly<Leap>) =>
  l.wall && l.cue.t != Infinity ? l.w * (1 - ease(span(l.cue.t, PUSH[0], PUSH[1]))) : 0;
