// What a guard does of his own in a special attack of their chief's (moves.ts), or beaten (caves/cast/beaten.ts): nothing, for all but him.
import type { Vec3 } from '../../mesh';
import type { Attack } from '../attack';

/** What he does of his own in one, over a row of keys.ts. */
export interface Own {
  /** How much he stands on his rest pose, not on the gait's. */
  w: number;
  /** How much he is turning round; the way he goes as he does. */
  whirl: number;
  /** Half of a step round in his whirl, metres: a scene that stops him in it has his feet go on from there. */
  half: number;
  way: number;
  /** How much his left fist is on his thigh. */
  prop: number;
  /** How far his hips are held square to his way, no lag behind it as he turns. */
  square: number;
  /** How much his halberd stands on the ground, his hands going with it, and where its butt is: to his right, up, ahead of his place. */
  stick: number;
  butt: Vec3;
  /** How much he is down on his left knee; where that knee is, as `butt`; the way from it to its ankle, of length 1. */
  kneel: number;
  knee: Vec3;
  shin: Vec3;
}
export const createOwn = (): Own => ({
  ...{ w: 0, whirl: 0, half: 0, way: 0, prop: 0 },
  ...{ square: 0, stick: 0, butt: [0, 0, 0], kneel: 0, knee: [0, 0, 0], shin: [0, 0, -1] },
});

/** Whether `a` is one of his specials, not a blow every guard has. */
export const isSpecial = (a: Attack | undefined): boolean =>
  !!a && a.kind !== 'thrust' && a.kind !== 'swing';
