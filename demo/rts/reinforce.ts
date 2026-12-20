// Reinforcements (lot 2, 2026-12-20, after Ground Control): each side's points, what a squad's
// reinforcement costs, and where it lands. The buildings on the points lend their holder a bonus:
// the relay (A) lifts the fog over the enemy's markers (fog.ts), the generator (B) makes
// reinforcements cheaper, the landing pad (C) takes them in place of the side's landing zone.
// Pure, no DOM (reinforce.test.ts); tactics.ts keeps the bank and the drops under way.
import { ashore, navOf } from '../../src/shared/nav';
import type { Vec3 } from '../../src/shared/nav';
import type { World } from '../../src/shared/world';
import {
  DROP_DELAY,
  GENERATOR_CUT,
  INCOME_BASE,
  INCOME_POINT,
  LANDING,
  MAX_SIZE,
  SQUAD_TYPES,
  TOP_UP,
  TOP_UP_AT,
} from './data';
import type { Kinds } from './data';
import { openAt, openZone } from './zone';
import { rebuyOf } from './force';
import type { Point } from './points';

/** The bonus of each point's building, A to C. */
export const BONUSES = ['relay', 'generator', 'pad'] as const;
export type Bonus = (typeof BONUSES)[number];

/** Whether `team` holds the point whose building lends `b`. */
export const holds = (points: readonly Point[], team: number, b: Bonus): boolean => {
  const p = points[BONUSES.indexOf(b)];
  // A bare point (Point.bare) has no building to lend its bonus.
  return p?.owner === team && !p.bare;
};

/** A side's points a second: the base, and more for each control point it holds. */
export const incomeOf = (team: number, points: readonly Point[]): number =>
  INCOME_BASE + INCOME_POINT * points.filter(p => p.owner === team).length;

/**
 * What a squad with `up` fighters standing or in flight costs to reinforce: topped up with
 * TOP_UP_AT or fewer (and short of its type's size), bought back whole (at half its `type`'s price, rebuyOf()) when wiped out with none in flight, nothing to buy otherwise (Infinity); the generator's cut
 * off with `cheaper`. `type` indexes `kinds`.
 */
export const costOf = (
  up: number,
  cheaper: boolean,
  type: number,
  kinds: Kinds = SQUAD_TYPES,
): number => {
  const full =
    up >= kinds[type].size
      ? Infinity
      : up === 0
        ? rebuyOf(type, kinds)
        : up <= TOP_UP_AT
          ? TOP_UP
          : Infinity;
  return cheaper ? Math.round(full * (1 - GENERATOR_CUT)) : full;
};

/** A reinforcement under way: the fighters who land, where, and the tick they land at. */
export interface Drop {
  team: number;
  /** The squad's key (Squad.n). */
  n: number;
  ids: number[];
  at: Vec3;
  due: number;
}

/** The drop of `ids` for squad `n` of `team` at `at`, bought at tick `now`. */
export const dropOf = (
  team: number,
  n: number,
  ids: number[],
  at: Vec3,
  now: number,
  hz: number,
): Drop => ({
  team,
  n,
  ids: ids.slice(0, MAX_SIZE),
  at,
  due: now + DROP_DELAY * hz,
});

const zones = new WeakMap<World, Vec3[]>();

/**
 * Each side's landing zone: LANDING metres from its base toward the other's, on the nav's floor,
 * so that the two lie mirrored on a mirrored map; where that spot has a roof over it (Tranquility's
 * base in its dome, lot 4, 2026-12-20), the nearest level floor under open sky out toward the
 * other base (zone.ts). Found once a world.
 */
export const landingOf = (w: World, team: number): Vec3 => {
  let known = zones.get(w);
  if (!known) {
    zones.set(w, (known = []));
  }
  const had = known[team];
  if (had) {
    return [...had];
  }
  const [mine, theirs] = [w.def.teams[team].base, w.def.teams[1 - team].base];
  const d = Math.hypot(theirs[0] - mine[0], theirs[2] - mine[2]) || 1;
  const v: Vec3 = [
    mine[0] + ((theirs[0] - mine[0]) * LANDING) / d,
    mine[1],
    mine[2] + ((theirs[2] - mine[2]) * LANDING) / d,
  ];
  let at = ashore(navOf(w), w, v) ?? v;
  if (!openAt(w, at[0], at[1], at[2], 1)) {
    const open = openZone(w, mine, theirs);
    at = open ? (ashore(navOf(w), w, open) ?? open) : at;
  }
  known[team] = at;
  return [...at];
};

/**
 * Where a reinforcement of `team` lands: the landing pad (C) when it holds it and asks for it
 * (`pad`: Shift with R), or when it holds it and the pad lies nearer the squad's goal than its
 * landing zone; else the landing zone.
 */
export const landsAt = (
  w: World,
  points: readonly Point[],
  team: number,
  goal: Vec3 | undefined,
  pad: boolean,
): Vec3 => {
  const zone = landingOf(w, team);
  const c = points[BONUSES.indexOf('pad')];
  if (!c || c.owner !== team || c.bare) {
    return zone;
  }
  const far = (v: Vec3) => (goal ? Math.hypot(v[0] - goal[0], v[2] - goal[2]) : Infinity);
  return pad || far(c.at) < far(zone) ? c.at : zone;
};
