// His state as his gait and his own body are to be posed under the sabre: no weapon in hand, no cut, no guard. What he holds and
// does with it is laid over that (pose.ts).
import type { PlayerState } from '../../../shared/types';

export const bare = (p: PlayerState): PlayerState => ({
  ...p,
  ...{ wield: false, blade: false, fists: false, railed: false, rifled: false, flaked: false },
  ...{ rocketed: false, ammo: -1, swing: 0, charge: 0, guard: 0 },
});
