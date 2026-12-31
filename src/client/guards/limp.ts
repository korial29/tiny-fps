// A dead guard's hands going limp, built while the palace loads: a step of their curl (notch() in soldier/hands.ts) near and close each,
// 2 to 5 ms in the frame that first drew it, on every body of the first wave that falls.
import type { Step } from '../render/shots';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import type { Runner } from '../soldier/types';
import { WARM_LIMP } from '../survival/data';
import { scratch } from '../verts';
import { arms } from '../weapons/kit';
import { MANNEQUIN } from './state';

/** The levels his hands are drawn at: near, close. */
const LEVELS = [1, 3];
/** Two hands a step a level, kept as long as the match (keepHands() in body/glove.ts). */
const HANDS = 2 * LEVELS.length * WARM_LIMP.length;

export const limp = (helmets: boolean, armor: boolean): Step[] => {
  const book = new Map<number, Runner>();
  const man = {
    ...STILL,
    ...{ id: MANNEQUIN, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: -1 },
    ...{ halberd: true, blade: true, wield: true },
  } as PlayerState;
  const look = new Map([[MANNEQUIN, { role: ROLE.MARINE, body: 0 }]]);
  return [
    () => {
      arms.keepHands(HANDS);
      arms.animate(book, [man], 1 / 60, undefined, undefined, [], undefined, look);
    },
    ...LEVELS.flatMap(lod =>
      WARM_LIMP.map(c => () => {
        const r = book.get(MANNEQUIN)!;
        r.curls = [c, c];
        scratch(v => arms.soldier(v, r, [1, 1, 1], lod, helmets, armor, []));
      }),
    ),
  ];
};
