// How the caves' brood shares its ways over the walls and the ceiling (caves/data.ts ALOFT, bot/caves/): how
// many are at it at once, and never two down on him too close; and the page told of the next (CavesWire.diver).
import type { BroodSight } from '../../bot/caves/types';
import { ALOFT } from '../../caves/data';
import type { Room } from '../../room';
import { XENOS } from '../../survival';
import { isCrawler, isZombie } from '../../survival/crawler/kits';
import { NOBODY } from '../../types';
import type { Player } from '../shared';

/** A xenomorph of the brood, up: the crawlers and the zombies keep to the floor. */
const climber = (p: Player): boolean =>
  !!p.bot &&
  p.info.team === XENOS &&
  !p.state.down &&
  !p.grave &&
  !isCrawler(p.info) &&
  !isZombie(p.info);

/** Sight.brood of `p`, asked as each of the bots thinks: what those before it began this tick counts. */
export const broodSight = (
  room: Room,
  p: Player,
  players: readonly Player[],
): { brood?: BroodSight } => {
  const { caves } = room.ctf;
  if (!caves || !climber(p)) {
    return {};
  }
  // Those that wait in their lairs are in no fight yet.
  const up = players.filter(q => climber(q) && !caves.waiting.has(q.info.id));
  const free = Math.max(1, Math.round(ALOFT.SHARE * up.length));
  const since = room.ticks - caves.came;
  return {
    brood: {
      climbs: up.filter(q => q.bot!.aloft).length < free,
      dives: since + ALOFT.WARN >= ALOFT.GAP,
      leaps: since >= ALOFT.GAP,
    },
  };
};

/** After `p` has thought: when it comes down on him, now or once its warning is over, the next one waits from there. */
export const heed = (room: Room, p: Player): void => {
  const { caves } = room.ctf;
  if (caves && p.bot!.dive >= 0) {
    caves.came = room.ticks + p.bot!.dive;
  }
};

/** The one that warns, for his page: after the steps, before the tick's frame. */
export const warn = (room: Room, players: readonly Player[]): void => {
  const { state } = room.ctf.caves!;
  const p = players.find(q => climber(q) && q.bot!.dive > 0);
  [state.diver, state.dive] = p ? [p.info.id, p.bot!.dive] : [NOBODY, 0];
};
