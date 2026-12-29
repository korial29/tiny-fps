// The caves' spiders go down at the first hit of anything (the user, 2026-12-29: "one shot"). Survival's keep their health.
import type { Room } from '../../room';
import { isCrawler } from '../../survival/crawler/kits';
import type { Player } from '../shared';

export const squashed = (room: Room, foe: Player): boolean =>
  !!room.ctf.caves && isCrawler(foe.info);
