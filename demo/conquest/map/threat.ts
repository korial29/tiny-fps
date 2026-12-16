// The defence waiting on the map: where its attack comes from, for the arrow shown before the
// briefing. Pure: points and a colour. A counter-attack comes from the rival's nearest territory
// next to the threatened one; a xenomorph raid or an uprising from the wild, as a raid replays.
import { FACTION_COLOURS, NEIGHBOURS } from '../../../src/client/conquest/data';
import type { Conquest, Pending } from '../../../src/client/conquest/types';
import { RAID_REACH } from './data';
import type { Pt } from './data';
import { CAUSE_COLOURS } from './icons';
import { wild } from './replay';
import { indexOf } from './territories';
import type { Areas } from './territories';

export interface Threat {
  /** The threatened territory's index on the map. */
  index: number;
  from: Pt;
  to: Pt;
  colour: string;
}

/** The threat of a conquest's pending defence; none for an attack or when nothing is pending. */
export const threatOf = (areas: Areas, c: Conquest): Threat | undefined => {
  const p: Pending | undefined = c.phase == 'fight' ? c.pending : undefined;
  if (!p || p.kind == 'attack') {
    return undefined;
  }
  const index = indexOf(p.territory);
  const to = areas.anchors[index];
  const near =
    p.kind == 'counter'
      ? (NEIGHBOURS[p.territory] ?? [])
          .filter(n => c.owners[n] == p.enemy)
          .map(n => areas.anchors[indexOf(n)])
          .sort((a, b) => Math.hypot(a.x - to.x, a.y - to.y) - Math.hypot(b.x - to.x, b.y - to.y))
      : [];
  return {
    index,
    from: near[0] ?? wild(to, RAID_REACH * 2),
    to,
    colour:
      p.kind == 'counter' && p.enemy !== undefined
        ? FACTION_COLOURS[p.enemy].main
        : CAUSE_COLOURS[p.kind == 'counter' ? 'attack' : p.kind],
  };
};
