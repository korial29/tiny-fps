import { BREATH, breathe, holding } from '../water/breath';
import type { Room } from '../room';
import type { Player } from './shared';

/**
 * A step of the breath of `p`: out of air under the water he loses 1 hp each BREATH.HURT ticks, his
 * armour no help. The xenomorph, at home in the water, needs none.
 */
export const drown = (room: Room, p: Player): void => {
  if (room.kit(p).xeno) {
    return;
  }
  const held = holding(p.state, room.world);
  p.air = p.state.down ? BREATH.HOLD : breathe(p.air ?? BREATH.HOLD, held);
  if (held && p.air < 0 && p.air % BREATH.HURT === 0 && !room.ctf.over) {
    const { armor } = p.state;
    p.state.armor = 0;
    if (!room.harm(p, 1)) {
      p.state.armor = armor;
    }
  }
};
