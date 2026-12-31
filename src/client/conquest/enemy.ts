// The enemy phase after each of the player's fights (the user, 2026-12-16): the rivals expand,
// then one event strikes the player. Works on a draft, which the caller owns.
import {
  EVENT_WEIGHTS,
  FACTIONS,
  landsAt,
  NEIGHBOURS,
  NEUTRAL,
  NO_INFILTRATION,
  POOLS,
  RIVAL_CLASH,
  RIVAL_EXPAND,
  TERRITORIES,
  UPRISING_TURNS,
} from './data';
import { OFFENSIVE_REGIONS } from './offensive/data';
import { draw, pick } from './rand';
import type { Cause, Conquest, Mission, Pending } from './types';

/** The territory ids a faction holds. */
export const held = (c: Conquest, who: number): string[] =>
  TERRITORIES.filter(t => c.owners[t.id] == who).map(t => t.id);

/** Gives `id` to `to`, logging the change. A territory the player loses is no longer "taken". */
export const give = (c: Conquest, id: string, to: number, cause: Cause) => {
  c.log[c.turn].push({ territory: id, from: c.owners[id], to, cause });
  c.owners[id] = to;
  delete c.taken[id];
};

const reach = (c: Conquest, who: number, owner: number): string[] =>
  held(c, who).flatMap(id => NEIGHBOURS[id].filter(n => c.owners[n] == owner));

/**
 * Each rival in turn: with probability RIVAL_EXPAND takes a neutral territory next to its own; with
 * none in reach, with probability RIVAL_CLASH (the rule's coin flip) takes one of the other
 * rival's next to its own, never the player's. A rival with no territory is out and stays out.
 */
export const expand = (c: Conquest) => {
  for (const r of FACTIONS.filter(f => f != c.role)) {
    if (!held(c, r).length) {
      continue;
    }
    const free = reach(c, r, NEUTRAL);
    if (free.length) {
      if (draw(c) < RIVAL_EXPAND) {
        give(c, pick(c, free), r, 'expand');
      }
      continue;
    }
    const other = FACTIONS.find(f => f != c.role && f != r)!;
    const prey = reach(c, r, other);
    if (prey.length && draw(c) < RIVAL_CLASH) {
      give(c, pick(c, prey), r, 'clash');
    }
  }
};

/**
 * Whether `territory` may draw the offensive (offensive/data.ts OFFENSIVE_REGIONS): never
 * Landfall's capital (data.ts landsAt(); lot 5, 2026-12-20), which plays the Jarl's fight and the
 * landing, though a rival holding it might else draw it from the pools.
 */
export const offensiveOn = (territory: string): boolean =>
  OFFENSIVE_REGIONS.has(TERRITORIES.find(t => t.id == territory)?.region ?? '') &&
  !landsAt(territory);

/**
 * Whether an attack on a rival's `territory` may draw the landing (the user, 2026-12-31): Landfall's lesser lands. Its capital
 * keeps the Jarl's fight, and its own landing when it is defended (event()).
 */
export const landingOn = (territory: string): boolean =>
  TERRITORIES.find(t => t.id == territory)?.region == 'landfall' && !landsAt(territory);

/** Whether `territory` may draw assassination (data.ts NO_INFILTRATION). */
export const infiltrationOn = (territory: string): boolean =>
  !NO_INFILTRATION.has(TERRITORIES.find(t => t.id == territory)?.region ?? '');

/**
 * The modes of `pool` a match on `territory` may draw: the offensive where offensiveOn() alone,
 * assassination where infiltrationOn(), the landing where landingOn().
 */
export const poolOn = <M extends Mission>(pool: readonly M[], territory: string): M[] =>
  pool.filter(
    m =>
      (m != 'offensive' || offensiveOn(territory)) &&
      (m != 'assault' || landingOn(territory)) &&
      (m != 'assassination' || infiltrationOn(territory)),
  );

/**
 * The mode of a match on `territory` drawn from `pool` (poolOn()), seeded by the conquest's
 * generator: not the one just played (Conquest.lastMode) when the pool has another. A single mode
 * draws nothing.
 */
export const modeFrom = (c: Conquest, all: readonly Mission[], territory: string): Mission => {
  const pool = poolOn(all, territory);
  const fresh = pool.filter(m => m != c.lastMode);
  const from = fresh.length ? fresh : pool;
  return from.length > 1 ? pick(c, from) : from[0];
};

/**
 * The event against the player: a kind by EVENT_WEIGHTS among the possible ones, its target and
 * its attacker at random. None when no kind is possible. `avoid`, the territory of the match just
 * played, is never the target: no two matches in a row on the same map (the user, 2026-12-17).
 */
export const event = (c: Conquest, avoid?: string): Pending | undefined => {
  const mine = held(c, c.role).filter(id => id != avoid);
  const counters = mine.flatMap(id =>
    NEIGHBOURS[id]
      .filter(n => FACTIONS.includes(c.owners[n]) && c.owners[n] != c.role)
      .map(n => ({ id, enemy: c.owners[n] })),
  );
  const rebels = mine.filter(
    id => c.taken[id] !== undefined && c.turn - c.taken[id] < UPRISING_TURNS,
  );
  const options = [
    { kind: 'counter' as const, w: EVENT_WEIGHTS.counter, n: counters.length },
    { kind: 'raid' as const, w: EVENT_WEIGHTS.raid, n: mine.length },
    { kind: 'uprising' as const, w: EVENT_WEIGHTS.uprising, n: rebels.length },
  ].filter(o => o.n > 0);
  if (!options.length) {
    return undefined;
  }
  let r = draw(c) * options.reduce((s, o) => s + o.w, 0);
  const o = options.find(o => (r -= o.w) < 0) ?? options[options.length - 1];
  if (o.kind == 'counter') {
    const { id, enemy } = pick(c, counters);
    return {
      territory: id,
      kind: 'counter',
      mode: landsAt(id) ? 'assault' : modeFrom(c, POOLS.counter, id),
      enemy,
    };
  }
  if (o.kind == 'raid') {
    return { territory: pick(c, mine), kind: 'raid', mode: 'survival' };
  }
  const id = pick(c, rebels);
  return { territory: id, kind: 'uprising', mode: modeFrom(c, POOLS.uprising, id) };
};

/**
 * Whether an announced event still stands after the player's move and the rivals' expansion
 * (the user, 2026-12-18): the target is still his and is not the territory just played; a counter
 * still has its attacker next to the target; an uprising is still within UPRISING_TURNS. A false
 * answer is a quiet turn: the reward of a pre-emptive strike.
 */
export const stands = (c: Conquest, f: Pending, avoid?: string): boolean => {
  if (c.owners[f.territory] != c.role || f.territory == avoid) {
    return false;
  }
  if (f.kind == 'counter') {
    return NEIGHBOURS[f.territory].some(n => c.owners[n] == f.enemy);
  }
  if (f.kind == 'uprising') {
    return c.taken[f.territory] !== undefined && c.turn - c.taken[f.territory] < UPRISING_TURNS;
  }
  return true;
};
