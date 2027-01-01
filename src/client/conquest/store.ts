// The conquest kept in the browser (the user, 2026-12-16): a return to the page goes on where it
// was left. Anything unreadable or inconsistent is no conquest at all.
import { RANK_MAX } from '../../shared/rank/data';
import { MODES } from '../../shared/mode';
import {
  CAPITAL,
  FACTIONS,
  NEUTRAL,
  POOLS,
  SKILLS,
  TERRITORIES,
  bossAt,
  capitalMode,
  landsAt,
} from './data';
import { infiltrationOn, landingOn, offensiveOn, poolOn } from './enemy';
import { STAR_MAX } from './stars';
import type { Cause, Change, Conquest, Pending, Phase } from './types';

const KEY = 'tiny-fps-conquest';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const whole = (v: unknown, lo: number, hi: number): v is number =>
  Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

const ids = new Set(TERRITORIES.map(t => t.id));
const known = (v: unknown): v is string => typeof v == 'string' && ids.has(v);
const holder = (v: unknown): v is number => v === NEUTRAL || FACTIONS.includes(v as number);
const PHASES: readonly Phase[] = ['pick', 'fight', 'over', 'done'];
const CAUSES: readonly Cause[] = [
  'attack',
  'defence',
  'expand',
  'clash',
  'raid',
  'uprising',
  'surrender',
];
/** The modes each kind of pending match may have (a neutral attack's are POOLS.neutral). */
const MODE: Record<Pending['kind'], readonly string[]> = {
  attack: [],
  counter: POOLS.counter,
  raid: ['survival'],
  uprising: POOLS.uprising,
};
const RIVAL_MODES: readonly string[] = POOLS.rival;
const TURNS = 9999;

const pendingOk = (p: Partial<Pending> | undefined, c: Conquest): boolean => {
  if (!p || typeof p != 'object' || !known(p.territory) || !(p.kind! in MODE)) {
    return false;
  }
  const rival = FACTIONS.includes(p.enemy as number) && p.enemy != c.role;
  // The offensive is drawn on OFFENSIVE_REGIONS' territories alone (enemy.ts poolOn()).
  if (p.mode == 'offensive' && !offensiveOn(p.territory)) {
    return false;
  }
  if (p.kind == 'attack') {
    return p.enemy === undefined
      ? (POOLS.neutral as readonly string[]).includes(p.mode!) && c.owners[p.territory] == NEUTRAL
      : rival &&
          c.owners[p.territory] == p.enemy &&
          // A capital's attack stays its one mode (data.ts capitalMode).
          (CAPITAL[p.enemy!] == p.territory
            ? p.mode == capitalMode(p.territory)
            : RIVAL_MODES.includes(p.mode!) && (p.mode != 'assault' || landingOn(p.territory)));
  }
  return (
    (MODE[p.kind!].includes(p.mode!) ||
      (p.kind == 'counter' && p.mode == 'assault' && landsAt(p.territory))) &&
    c.owners[p.territory] == c.role &&
    (p.kind == 'counter' ? rival : p.enemy === undefined)
  );
};

/**
 * An attack on a capital saved as the match it was before its boss took it (2026-12-25: the landing
 * on Driftwood Cove, capture the flag on Cinder Roof): his fight.
 */
const upgraded = (p: Pending | undefined): Pending | undefined =>
  p?.kind == 'attack' &&
  p.enemy !== undefined &&
  CAPITAL[p.enemy] == p.territory &&
  bossAt(p.territory) &&
  p.mode == (landsAt(p.territory) ? 'assault' : 'ctf')
    ? { ...p, mode: 'boss' }
    : p;

/**
 * An assassination saved where it is no longer drawn (Tranquility, since the night infiltration,
 * 2026-12-28): another mode of its pool, not the one last played when there is a choice.
 */
const moved = (p: Pending | undefined, last: Conquest['lastMode']): Pending | undefined => {
  if (p?.mode != 'assassination' || !known(p.territory) || infiltrationOn(p.territory)) {
    return p;
  }
  const pool = poolOn(POOLS.rival, p.territory);
  return { ...p, mode: pool.find(m => m != last) ?? pool[0] };
};

/** An uprising saved as the deathmatch it was before the insurgent city took its place (2027-01-01): the city. */
const risen = (p: Pending | undefined): Pending | undefined =>
  p?.kind == 'uprising' && p.mode == 'deathmatch' ? { ...p, mode: 'uprising' } : p;

/** The pending match of a save as it is played today. */
const current = (c: Conquest): Pending | undefined => risen(moved(upgraded(c.pending), c.lastMode));

const changeOk = (e: Partial<Change>): boolean =>
  !!e &&
  typeof e == 'object' &&
  known(e.territory) &&
  holder(e.from) &&
  holder(e.to) &&
  CAUSES.includes(e.cause as Cause);

/** A saved value that is a conquest, else undefined. */
export const parse = (v: unknown): Conquest | undefined => {
  const c = v as Conquest | null;
  if (
    !c ||
    typeof c != 'object' ||
    !FACTIONS.includes(c.role) ||
    !whole(c.skill, 0, SKILLS - 1) ||
    !whole(c.seed, -(2 ** 31), 2 ** 31 - 1) ||
    !whole(c.rng, -(2 ** 31), 2 ** 31 - 1) ||
    !whole(c.turn, 0, TURNS) ||
    !PHASES.includes(c.phase) ||
    !c.owners ||
    typeof c.owners != 'object' ||
    !c.taken ||
    typeof c.taken != 'object' ||
    !Array.isArray(c.offered) ||
    !Array.isArray(c.log) ||
    c.log.length != c.turn + 1 ||
    !TERRITORIES.every(t => holder(c.owners[t.id])) ||
    Object.keys(c.owners).length != TERRITORIES.length ||
    !Object.keys(c.taken).every(
      id => known(id) && c.owners[id] == c.role && whole(c.taken[id], 0, c.turn),
    ) ||
    !c.offered.every(id => known(id) && c.owners[id] != c.role) ||
    new Set(c.offered).size != c.offered.length ||
    c.offered.length > 3 ||
    !c.log.every(t => Array.isArray(t) && t.every(changeOk))
  ) {
    return undefined;
  }
  const mine = TERRITORIES.filter(t => c.owners[t.id] == c.role).length;
  const ok =
    c.phase == 'pick'
      ? c.offered.length >= 1 &&
        !c.pending &&
        c.owners[CAPITAL[c.role]] == c.role &&
        mine < TERRITORIES.length
      : c.phase == 'fight'
        ? !c.offered.length && pendingOk(current(c), c)
        : !c.offered.length &&
          !c.pending &&
          (c.phase == 'done' ? mine == TERRITORIES.length : c.owners[CAPITAL[c.role]] != c.role);
  if (!ok) {
    return undefined;
  }
  const { role, skill, seed, rng, turn, phase, offered, owners, taken, log } = c;
  const streak = whole(c.streak, 0, TURNS) ? c.streak : 0;
  const out: Conquest = {
    role,
    skill,
    seed,
    rng,
    turn,
    phase,
    offered: [...offered],
    owners: Object.fromEntries(TERRITORIES.map(t => [t.id, owners[t.id]])),
    taken: { ...taken },
    streak,
    log: log.map(t =>
      t.map(e => ({ territory: e.territory, from: e.from, to: e.to, cause: e.cause })),
    ),
  };
  if (
    MODES.includes(c.lastMode as never) ||
    c.lastMode == 'offensive' ||
    c.lastMode == 'uprising'
  ) {
    out.lastMode = c.lastMode;
  }
  if (whole(c.broke, 1, TURNS)) {
    out.broke = c.broke;
  }
  const n = c.nemesis;
  if (
    n &&
    typeof n.name == 'string' &&
    n.name.length > 0 &&
    n.name.length < 40 &&
    FACTIONS.includes(n.role) &&
    whole(n.rank, 1, RANK_MAX)
  ) {
    out.nemesis = { name: n.name, role: n.role, rank: n.rank };
  }
  if (c.looks && typeof c.looks == 'object') {
    const looks = Object.entries(c.looks).filter(
      ([k, v]) => TERRITORIES.some(t => t.region == k) && typeof v == 'string' && v.length < 40,
    );
    if (looks.length) {
      out.looks = Object.fromEntries(looks);
    }
  }
  if (c.stars && typeof c.stars == 'object') {
    const stars = Object.entries(c.stars).filter(([k, v]) => known(k) && whole(v, 1, STAR_MAX));
    if (stars.length) {
      out.stars = Object.fromEntries(stars);
    }
  }
  // The palace's fight (palace.ts), once every territory is held.
  const palace = c.palace;
  if (
    phase == 'done' &&
    palace &&
    typeof palace == 'object' &&
    whole(palace.tries, 0, TURNS) &&
    typeof palace.won == 'boolean'
  ) {
    out.palace = { tries: palace.tries, won: palace.won };
    if (whole(palace.stars, 1, STAR_MAX)) {
      out.palace.stars = palace.stars;
    }
  }
  const forecast = risen(c.forecast);
  if (
    (phase == 'pick' || phase == 'fight') &&
    forecast &&
    pendingOk(forecast, c) &&
    forecast.kind != 'attack'
  ) {
    const { territory, kind, mode, enemy } = forecast;
    out.forecast =
      enemy === undefined ? { territory, kind, mode } : { territory, kind, mode, enemy };
  }
  // The caves come before the first turn alone (caves.ts exile()).
  if (c.jailed === true && phase == 'pick' && turn == 0) {
    out.jailed = true;
  }
  if (phase == 'fight') {
    const { territory, kind, mode, enemy } = current(c)!;
    out.pending =
      enemy === undefined ? { territory, kind, mode } : { territory, kind, mode, enemy };
  }
  return out;
};

// The storage is reached inside each try: a page whose site data is blocked throws on `localStorage` itself.
export const load = (store?: Store): Conquest | undefined => {
  try {
    return parse(JSON.parse((store ?? localStorage).getItem(KEY) ?? 'null'));
  } catch {
    return undefined;
  }
};

export const save = (c: Conquest, store?: Store) => {
  try {
    (store ?? localStorage).setItem(KEY, JSON.stringify(c));
  } catch {
    // No storage (a private window): the conquest lasts as long as the page.
  }
};

/** The factions that beat the Dictator, kept apart from the conquest: a new one does not wipe them. */
const WON_KEY = 'tiny-fps-conquest-won';

/** The factions (their classes) that completed a conquest, in the order they did. */
export const loadWins = (store?: Store): number[] => {
  try {
    const v: unknown = JSON.parse((store ?? localStorage).getItem(WON_KEY) ?? '[]');
    return Array.isArray(v) ? [...new Set(v.filter(f => FACTIONS.includes(f as number)))] : [];
  } catch {
    return [];
  }
};

/** Marks a conquest completed by `role`'s faction. */
export const saveWin = (role: number, store?: Store) => {
  const wins = loadWins(store);
  try {
    if (!wins.includes(role)) {
      (store ?? localStorage).setItem(WON_KEY, JSON.stringify([...wins, role]));
    }
  } catch {
    // No storage: the badge lasts as long as the page.
  }
};

/** Forgets the conquest: a new one picks its faction again. */
export const clear = (store?: Store) => {
  try {
    (store ?? localStorage).removeItem(KEY);
  } catch {
    // No storage: nothing kept.
  }
};
