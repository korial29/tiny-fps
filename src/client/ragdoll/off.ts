// Which arm each xeno that lives goes without (PlayerState.lost, arm.ts), kept once it is down. Apart from
// arm.ts, which draws: the entry's sounds read it too. No DOM.
import { LIMB } from '../../shared/types';
import type { PlayerState } from '../../shared/types';

/** The arm each player was last seen up without, by id: his runner is a new one when his own eyes give way to it. */
const off = new Map<number, number>();

/** The LIMB of the arm the living xeno `p` goes without, NONE for whole. */
export const armOff = (p: Pick<PlayerState, 'lost' | 'down'>): number =>
  !p.down && (p.lost === LIMB.ARM_L || p.lost === LIMB.ARM_R) ? p.lost : LIMB.NONE;

/** Player `p` as this frame shows him: what is off him while he is up. */
export const noted = (p: Pick<PlayerState, 'id' | 'lost' | 'down'>) => {
  if (p.down) {
    return;
  }
  const limb = armOff(p);
  if (limb) {
    off.set(p.id, limb);
  } else if (off.size) {
    off.delete(p.id);
  }
};

/** The LIMB of the arm player `id` was last seen up without. */
export const armLeft = (id: number): number | undefined => off.get(id);
