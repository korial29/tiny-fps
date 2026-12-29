// The Terrans' evacuation ship: the tactics' transport (client/dropship/), its bay open.
import { ROLE } from '../../../shared/kit';
import { BACK } from '../../dropship/data';
import { paintOf } from '../../dropship/fleet';
import { TERRAN as KIND } from '../../dropship/model';
import { teamRgb } from '../../flag/flag';
import { assembled } from './assemble';
import { cabin } from './cabin';
import { TERRAN as T } from './data';
import { crest } from './kit';

/** The Terrans' blue: the tactics' second side. */
const BLUE = 1;

export const terran = () =>
  assembled(KIND, paintOf(BLUE), teamRgb(BLUE), still => {
    cabin(still, { ...T, door: T.frame, lamp: [1.7, 0.42, 0.3], bays: 5 });
    // The star on its back, for who looks down on it.
    const { star, hump } = BACK;
    crest(still, ROLE.MARINE, [0, hump[1][1] + 0.004, star.z], [1, 0, 0], [0, 0, -1], star.r);
  });
