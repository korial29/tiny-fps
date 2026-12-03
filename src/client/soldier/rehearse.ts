import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { LIMB } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { rest, solve } from '../rig';
import { palette } from '../skin/head';
import { Verts } from '../verts';
import { animate } from './animate';
import { soldier } from './draw';
import { gloves } from './hands';
import { createRunner } from './runner';
import type { Runner } from './types';

/** The frames of a rehearsal, how long each is (short: the hands pass by every step of their curl) and how many a slice draws. */
const [FRAMES, DT, SLICE] = [120, 1 / 240, 4];

/** The steps of the curl (notch() in hands.ts) a woman's hands go limp through: from a fist to a dead hand's 0.3. */
const CURLS = Array.from({ length: 15 }, (_, i) => (20 - i) / 20);

const book = new Map<number, Runner>();
/** The frames drawn so far, then her hands: a page rehearses once. */
let n = 0;

/**
 * Her hands closed `curl`, in a marine's gloves: alone, as the rest of her is built only once one
 * comes (outfit()). Some 4 ms a frame of the first kill of one.
 */
const herHands = (curl: number, up: PlayerState) => {
  const r = createRunner(up, undefined, 1, { role: ROLE.MARINE });
  r.curls = [curl, curl];
  const s = solve(rest([0, 0, 0], 0, 1));
  const colors = palette([1, 1, 1], undefined, undefined, true);
  gloves(new Verts(), r, s, colors, 3, true, LIMB.HEAD, true);
};

/**
 * A marine beheaded and drawn close up, for nobody: the first glory kill then finds his hands going
 * limp built and its code compiled, some 10 ms of its first frame and 4 to 7 of the next ones. A step
 * of the renderer's warm-up (render.ts warmSteps()), a slice at a time: true while there is more to do.
 */
export const rehearse = () => {
  const out = new Verts();
  const up: PlayerState = {
    ...STILL,
    ...{ id: -1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 1 },
  };
  const all = FRAMES + CURLS.length;
  for (const end = Math.min(n + SLICE, all); n < end; n++) {
    if (n >= FRAMES) {
      herHands(CURLS[n - FRAMES], up);
      continue;
    }
    const p = n ? { ...up, hp: 0, down: FRAMES, lost: LIMB.HEAD } : up;
    const looks = new Map([[p.id, { role: ROLE.MARINE }]]);
    animate(book, [p], DT, undefined, undefined, [], undefined, looks);
    out.length = 0;
    soldier(out, book.get(p.id)!, [1, 1, 1], 3, false, true, []);
  }
  return n < all;
};
