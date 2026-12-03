import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { LIMB } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { Verts } from '../verts';
import { animate } from './animate';
import { soldier } from './draw';
import type { Runner } from './types';

/** The frames of a rehearsal, how long each is (short: the hands pass by every step of their curl) and how many a slice draws. */
const [FRAMES, DT, SLICE] = [120, 1 / 240, 4];

const book = new Map<number, Runner>();
/** The frames drawn so far: a page rehearses once. */
let n = 0;

/**
 * A marine beheaded and drawn close up, for nobody: the first glory kill then finds his hands going
 * limp built and its code compiled, some 10 ms of its first frame and 4 to 7 of the next ones. A step
 * of the renderer's warm-up (render.ts warmSteps()), a slice at a time: true while there is more to do.
 */
export const rehearse = () => {
  const out = new Verts();
  for (const end = Math.min(n + SLICE, FRAMES); n < end; n++) {
    const up: PlayerState = {
      ...STILL,
      ...{ id: -1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 1 },
    };
    const p = n ? { ...up, hp: 0, down: FRAMES, lost: LIMB.HEAD } : up;
    const looks = new Map([[p.id, { role: ROLE.MARINE }]]);
    animate(book, [p], DT, undefined, undefined, [], undefined, looks);
    out.length = 0;
    soldier(out, book.get(p.id)!, [1, 1, 1], 3, false, true, []);
  }
  return n < FRAMES;
};
