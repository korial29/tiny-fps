// Reinforcements (lot 2, 2026-12-20, after Ground Control): each side's points, what a squad's
// reinforcement costs, and where it lands. The buildings on the points lend their holder a bonus:
// since the user's identical flanks (2026-12-21, data.ts RADAR_R) each flank, A (the relay mast)
// and C (the landing pad) alike, takes its holder's drops forward in place of the side's landing
// zone and shows the enemies round it (fog.ts); the centre, B's generator, makes reinforcements
// cheaper. Lot 2 (2026-12-20) gave A the fog over the whole map and C alone the drops: the point
// near blue lent the stronger bonus.
// Pure, no DOM (reinforce.test.ts); tactics.ts keeps the bank and the drops under way.
import { ashore, navOf } from '../nav';
import type { Vec3 } from '../nav';
import type { World } from '../world';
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

/** The role of each point's building, A to C: a flank (drop and radar) or the centre (generator). */
export const ROLES = ['flank', 'centre', 'flank'] as const;
/** What a building lends: a flank's forward drop and radar, or the centre's generator. */
export type Bonus = 'flank' | 'generator';

/** Whether point `p` lends `team` its building's bonus: it holds it, and a building stands there. */
const lends = (p: Point | undefined, team: number): p is Point =>
  !!p && p.owner === team && !p.bare;

/** The flank points `team` holds with their building (Point.bare lends nothing), A then C. */
export const flanksOf = (points: readonly Point[], team: number): Point[] =>
  points.filter((p, i) => ROLES[i] === 'flank' && lends(p, team));

/** Whether `team` holds a point that lends `b`: a flank (either), or the centre's generator. */
export const holds = (points: readonly Point[], team: number, b: Bonus): boolean =>
  b === 'flank' ? flanksOf(points, team).length > 0 : lends(points[ROLES.indexOf('centre')], team);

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

/**
 * The squad a side's last chance brings back (the user, 2026-12-23), by its place in `squads`: a
 * wiped one first, then the one short of the most fighters (`lost`), the first of two alike. One
 * with a drop already on its way (`coming`) comes after the others, so that what was paid for is
 * not lost; undefined when none is short of anyone.
 */
export const neediest = (
  squads: readonly { up: number; lost: number; coming: boolean }[],
): number | undefined => {
  const rank = (s: (typeof squads)[number]) => [+!s.coming, +(s.up === 0), s.lost];
  let best: number | undefined;
  squads.forEach((s, k) => {
    if (!s.lost) {
      return;
    }
    const [a, b] = [rank(s), best === undefined ? [-1] : rank(squads[best])];
    const i = a.findIndex((v, j) => v !== b[j]);
    if (i >= 0 && a[i] > b[i]) {
      best = k;
    }
  });
  return best;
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

/** The drop of `ids` for squad `n` of `team` at `at`, sent at tick `now`, `delay` seconds long. */
export const dropOf = (
  team: number,
  n: number,
  ids: number[],
  at: Vec3,
  now: number,
  hz: number,
  delay: number = DROP_DELAY,
): Drop => ({
  team,
  n,
  ids: ids.slice(0, MAX_SIZE),
  at,
  due: now + delay * hz,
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
 * Where a reinforcement of `team` lands: with `pad` (Shift with R; the AI commander always asks),
 * the flank it holds nearest the squad's goal, the fight it is sent to (either flank alike, the
 * user's identical flanks, 2026-12-21), the one nearer home on a tie; without, the nearer to that
 * goal of its landing zone and the flanks it holds. A goal unknown (a squad wiped out holding): the
 * flank nearest the enemy's zone with `pad`, else the landing zone.
 */
export const landsAt = (
  w: World,
  points: readonly Point[],
  team: number,
  goal: Vec3 | undefined,
  pad: boolean,
): Vec3 => {
  const zone = landingOf(w, team);
  const flanks = flanksOf(points, team).map(p => p.at);
  if (!flanks.length || (!goal && !pad)) {
    return zone;
  }
  const to = goal ?? landingOf(w, 1 - team);
  const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  // Two flanks as near the goal (B, the middle of a mirrored map): the one nearer home, on either side.
  const better = (v: Vec3, a: Vec3) =>
    flat(v, to) < flat(a, to) || (flat(v, to) === flat(a, to) && flat(v, zone) < flat(a, zone));
  const nearest = (from: Vec3[]) => from.reduce((a, v) => (better(v, a) ? v : a));
  return nearest(pad ? flanks : [zone, ...flanks]);
};
