// The defence waiting on the map: where its attack comes from, for the arrow shown before the
// briefing. Pure: points and a colour. A counter-attack comes from the rival's nearest territory
// next to the threatened one; a xeno raid or an uprising from the wild, as a raid replays.
import {
  FACTION_COLOURS,
  FACTION_NAMES,
  NEIGHBOURS,
  TERRITORIES,
} from '../../../src/client/conquest/data';
import type { Conquest, Pending } from '../../../src/client/conquest/types';
import { RAID_REACH } from './data';
import type { Pt } from './data';
import { signOf } from '../war/orders';
import { CAUSE_COLOURS } from './icons';
import type { Sign } from './icons';
import { wild } from './replay';
import { indexOf } from './territories';
import type { Areas } from './territories';

export interface Threat {
  /** The threatened territory's index on the map. */
  index: number;
  from: Pt;
  to: Pt;
  colour: string;
  /** The event's sign over it. */
  sign: Sign;
}

const arrowOf = (areas: Areas, c: Conquest, p: Pending): Threat => {
  const index = indexOf(p.territory);
  const to = areas.anchors[index];
  const near =
    p.kind == 'counter'
      ? (NEIGHBOURS[p.territory] ?? [])
          .filter(n => c.owners[n] == p.enemy)
          .map(n => areas.anchors[indexOf(n)])
          .sort((a, b) => Math.hypot(a.x - to.x, a.y - to.y) - Math.hypot(b.x - to.x, b.y - to.y))
      : [];
  const sign = signOf(p.kind);
  return {
    index,
    sign,
    from: near[0] ?? wild(to, RAID_REACH * 2),
    to,
    colour:
      p.kind == 'counter' && p.enemy !== undefined
        ? FACTION_COLOURS[p.enemy].main
        : CAUSE_COLOURS[sign],
  };
};

/** The threat of a conquest's pending defence; none for an attack or when nothing is pending. */
export const threatOf = (areas: Areas, c: Conquest): Threat | undefined => {
  const p: Pending | undefined = c.phase == 'fight' ? c.pending : undefined;
  return p && p.kind != 'attack' ? arrowOf(areas, c, p) : undefined;
};

export interface Forecast extends Threat {
  /** The warning, e.g. "Expected: Krigare counter-attack on Salt Flats". */
  text: string;
}

/** The event announced for this turn's enemy phase (the user, 2026-12-18), while the player picks; none otherwise. */
export const forecastOf = (areas: Areas, c: Conquest): Forecast | undefined => {
  const p = c.phase == 'pick' ? c.forecast : undefined;
  if (!p || p.kind == 'attack') {
    return undefined;
  }
  const name = TERRITORIES.find(t => t.id == p.territory)?.name ?? p.territory;
  const what =
    p.kind == 'counter'
      ? `${p.enemy === undefined ? 'rival' : FACTION_NAMES[p.enemy]} counter-attack on ${name}`
      : p.kind == 'raid'
        ? `xeno raid on ${name}`
        : `uprising in ${name}, insurgent city or escort`;
  return { ...arrowOf(areas, c, p), text: `Expected: ${what}` };
};
