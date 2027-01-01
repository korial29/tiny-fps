// What the map's panel tells of the war (the user, 2027-01-01: "clearer information on the events, the
// attacks"): the enemy's next move and what it costs, the targets of this turn and what each brings,
// what changed hands last turn. Pure: words from the conquest's state, the panel lays them out.
import {
  CAPITAL,
  FACTION_NAMES,
  NEIGHBOURS,
  NEUTRAL,
  TERRITORIES,
} from '../../../src/client/conquest/data';
import { stands } from '../../../src/client/conquest/enemy';
import { lastLog, targets } from '../../../src/client/conquest/state';
import type { Cause, Change, Conquest, Pending } from '../../../src/client/conquest/types';
import type { Sign } from '../map/icons';
import { MODE_WORDS, targetBrief } from '../map/tip';

const nameOf = (id: string): string => TERRITORIES.find(t => t.id == id)?.name ?? id;
const factionName = (f: number | undefined): string =>
  f === undefined ? 'Rival' : (FACTION_NAMES[f] ?? 'Mercenaries');

/** The sign of an event against the player (map/icons.ts). */
export const signOf = (kind: Pending['kind']): Sign => kind;

/** "Krigare counter-attack", "Xeno raid", "Uprising". */
const eventName = (p: Pending): string =>
  p.kind == 'counter'
    ? `${factionName(p.enemy)} counter-attack`
    : p.kind == 'raid'
      ? 'Xeno raid'
      : 'Uprising';

/** What a lost defence of `p` costs. */
const costOf = (c: Conquest, p: Pending): string =>
  p.territory == CAPITAL[c.role]
    ? 'Your capital falls: the conquest is lost'
    : p.kind == 'counter'
      ? `${factionName(p.enemy)} take it`
      : 'It turns neutral';

/** An attack won on `id` that would leave the announced counter-attack no ground to come from. */
export const cutsOff = (c: Conquest, id: string): boolean => {
  const f = c.forecast;
  if (f?.kind != 'counter' || !NEIGHBOURS[f.territory].some(n => c.owners[n] == f.enemy)) {
    return false;
  }
  const owners = { ...c.owners, [id]: c.role };
  if (CAPITAL[c.owners[id]] == id) {
    // Its capital taken, a rival surrenders all it holds (state.ts collapse()).
    for (const t of TERRITORIES) {
      if (c.owners[t.id] == c.owners[id]) {
        owners[t.id] = c.role;
      }
    }
  }
  return !stands({ ...c, owners }, f);
};

export interface Danger {
  sign: Sign;
  /** The match waits now, or comes after the player's attack. */
  now: boolean;
  title: string;
  place: string;
  territory: string;
  /** When it comes and what is played. */
  match: string;
  /** What a defeat costs. */
  cost: string;
  /** How to stop it, when a target of this turn can. */
  stop?: string;
}

/** The enemy's move: the defence waiting, else the one announced; none on a quiet turn. */
export const dangerOf = (c: Conquest): Danger | undefined => {
  const now = c.phase == 'fight';
  const p = now ? c.pending : c.phase == 'pick' ? c.forecast : undefined;
  if (!p || p.kind == 'attack') {
    return undefined;
  }
  const cut = now ? [] : targets(c).filter(id => cutsOff(c, id));
  // An uprising is fought in the insurgent city or as an escort, known once it waits (map/threat.ts).
  const city = p.kind == 'uprising' && (!now || p.mode == 'uprising');
  const match = city ? `insurgent city${now ? '' : ' or escort'}` : MODE_WORDS[p.mode];
  return {
    sign: signOf(p.kind),
    now,
    title: eventName(p),
    place: nameOf(p.territory),
    territory: p.territory,
    match: `${now ? 'Now' : 'After your attack'}: ${match}`,
    cost: costOf(c, p),
    ...(cut.length ? { stop: `take ${cut.map(nameOf).join(' or ')}` } : {}),
  };
};

export interface Target {
  id: string;
  name: string;
  owner: number;
  /** The matches its attack may draw. */
  match: string;
  /** The foes, and what a win brings. */
  odds: string;
  /** Taking it can stop the announced counter-attack. */
  cuts: boolean;
}

/** The targets offered this turn. */
export const targetsOf = (c: Conquest, rank: number): Target[] =>
  targets(c).map(id => ({
    id,
    name: nameOf(id),
    owner: c.owners[id] ?? NEUTRAL,
    ...targetBrief(c, id, rank),
    cuts: cutsOff(c, id),
  }));

/** One change of owner in words, as the player `role` reads it. */
export const wordsOf = (ch: Change, role: number): string => {
  const place = nameOf(ch.territory);
  const from =
    ch.from == NEUTRAL ? '' : ch.from == role ? ' from you' : ` from ${factionName(ch.from)}`;
  switch (ch.cause) {
    case 'raid':
      return `Xenos drove you out of ${place}`;
    case 'uprising':
      return `${place} rose up and is neutral`;
    case 'surrender':
      return `${factionName(ch.from)} surrendered ${place}`;
    default:
      return `${ch.to == role ? 'You' : factionName(ch.to)} took ${place}${from}`;
  }
};

/** What changed hands in the turn just played. */
export const reportOf = (c: Conquest): { cause: Cause; text: string; lost: boolean }[] =>
  lastLog(c).map(ch => ({
    cause: ch.cause,
    text: wordsOf(ch, c.role),
    lost: ch.from == c.role,
  }));
