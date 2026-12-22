// What a class comes with in the landing (mode 'assault', docs/ASSAULT.md "Weapons at a spawn"), in
// an unranked room: LAND_ARMS (data.ts), full, at every spawn (the barge, a fallen bunker, the
// rear). spawn() (physics/state.ts) calls it for a world with the landing's places, so the host and
// the predictor arm alike. A ranked room (conquest) keeps its rank's weapons (rank/index.ts grant()).
import type { Kit } from '../kit';
import { arm, classOf } from '../rank';
import type { PlayerState } from '../types';
import { LAND_ARMS } from './data';

/** The fields of a body with no weapon but his class's own blade. */
const bare = (kit: Kit) => ({
  ammo: -1,
  mag: 0,
  charge: 0,
  reload: 0,
  blade: !!kit.katana,
  wield: !!kit.katana,
  side: -1,
  sideMag: 0,
  sided: false,
  rail: -1,
  cap: 0,
  railed: false,
  rifle: -1,
  clip: 0,
  nades: 0,
  flak: -1,
  shells: 0,
  flaked: false,
  rockets: -1,
  tubes: 0,
  rocketed: false,
});

/**
 * `p` with his class's weapons of the landing and no other, full, the rifle in hand for who has the
 * marine's (the client keeps the weapon a spawn puts in hand: play/input.ts chosen()).
 */
export const armLander = (p: PlayerState, kit: Kit): void => {
  const cls = classOf(kit);
  Object.assign(p, bare(kit), { rifled: cls === 'marine' });
  arm(p, kit, LAND_ARMS[cls]);
};
