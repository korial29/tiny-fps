// A remote commander's side of the match (multiplayer lot 7, 2026-12-21): what the host's tactics
// layer tells its own page, made from what a server's tactics room sends ours. The MSG_TACTICS
// frame (protocol/tactics.ts) gives our squads, their orders and fighters, the points, the hold,
// the drops we may see, the bank and whom we see through the fog; the roster gives each runner's
// team; the snapshots, through the frames the game draws, where each fighter stands. No DOM.
//
// What our page cannot know stays out: the enemy's squads (one stand-in holds every enemy our
// snapshots carry, so that a click may pick him), his bank (NaN), and the high ground's or a
// drop's exact fighters (a squad with a drop under way buys nothing more, as the host's says).
import { DEATH_VIEW } from '../../../src/shared/tactics/data';
import { FORMATIONS } from '../../../src/shared/tactics/formation';
import type { Shop } from '../../../src/shared/tactics/force';
import type { HeroStatus } from '../../../src/shared/tactics/heroes';
import { landingAt, pointsOf } from '../../../src/shared/tactics/points';
import type { Point } from '../../../src/shared/tactics/points';
import { costOf, flanksOf, holds, incomeOf } from '../../../src/shared/tactics/reinforce';
import type { Result } from '../../../src/shared/tactics/result';
import type { Command, Squad } from '../../../src/shared/tactics/squads';
import { heirOf } from '../../../src/shared/tactics/takeover';
import { onRadar } from '../../../src/shared/tactics/fog';
import { isCrew } from '../../../src/shared/tactics/vehicles/fleet';
import type { TacticsFrame, TacticsSquad } from '../../../src/shared/protocol/tactics';
import type { PlayerState } from '../../../src/shared/types';
import type { World } from '../../../src/shared/world';
import type { Side } from './types';

/** A squad's command from its order on the wire: the panel reads its kind, the marks its spot. */
const commandOf = (q: TacticsSquad, hero: number | undefined): Command => {
  switch (q.order) {
    case 'move':
      return { kind: 'move', at: q.at! };
    case 'retreat':
      return { kind: 'move', at: q.at!, why: 'retreat' };
    case 'attack':
      return { kind: 'attack', at: q.at!, foe: -1 };
    case 'follow':
      return { kind: 'follow', lead: hero ?? -1 };
    default:
      return { kind: 'hold', spots: new Map(), why: q.order };
  }
};

export const remoteSide = (o: {
  map: string;
  world: World;
  shop: Shop;
  team: () => number;
  hero: () => number | undefined;
  /** Each runner's team, from the roster. */
  teamOf: (id: number) => number | undefined;
  /** Seconds, for the hero's death view: performance.now() by default. */
  now?: () => number;
}) => {
  const now = o.now ?? (() => performance.now() / 1000);
  /** The points where they stand, neutral till a frame tells their holders. */
  const points: Point[] = pointsOf(o.map, o.world);
  /** Our squads, kept from frame to frame (the controls hold a selected one), and the enemy's stand-in. */
  const ours: Squad[] = [];
  const foe: Squad = {
    team: 1,
    n: 0,
    type: 0,
    role: 0,
    ids: [],
    command: { kind: 'hold', spots: new Map() },
    aggressive: true,
    formation: FORMATIONS[0],
  };
  const high = new Set<Squad>();
  let frame: TacticsFrame | undefined;
  /** The fighters seen up once: one of a squad bought and still in flight (recruit.ts) is not drawn. */
  const landed = new Set<number>();
  let states = new Map<number, PlayerState>();
  let result: Result | undefined;
  /** When our hero went down (now()), his downs this match, and our last takeover's time. */
  let downAt: number | undefined;
  let downs = 0;
  let tookAt: number | undefined;

  const alive = (id: number) => {
    const p = states.get(id);
    return p && !p.down ? p : undefined;
  };
  const squads = () => [...ours, foe];
  const mine = () => ours.filter(s => s.team === o.team());

  const side: Side = {
    team: o.team,
    hero: o.hero,
    squads,
    alive,
    sees: (team, id) => o.teamOf(id) === team || !!frame?.seen.includes(id),
    bank: () => [0, 1].map(t => (t === o.team() ? (frame?.bank ?? 0) : NaN)),
    priceOf: sq =>
      side.drops().some(d => d.team === sq.team && d.n === sq.n)
        ? Infinity
        : costOf(
            sq.ids.filter(id => alive(id)).length,
            holds(points, sq.team, 'generator'),
            sq.type,
            o.shop.kinds,
          ),
    landing: hit => landingAt(points, o.world, hit),
    drops: () => frame?.drops ?? [],
    trainings: () => frame?.trainings ?? [],
    held: () => frame?.held ?? [0, 0],
    high: sq => high.has(sq),
    income: team => incomeOf(team, points),
    points: () => points,
    result: () => result,
    sides: () => frame?.up ?? [0, 0],
    strength: () => frame?.of ?? [0, 0],
    kindOf: sq => o.shop.kinds[sq.type],
    up: sq => sq.ids.filter(id => alive(id)).length,
    // A vehicle's crew is in no squad: the snapshot carries it only while it is aboard.
    benched: id =>
      !isCrew(id) &&
      o.teamOf(id) === o.team() &&
      !!frame &&
      !(landed.has(id) && mine().some(s => s.ids.includes(id))),
    onRadar: (team, at) =>
      onRadar(
        flanksOf(points, team).map(p => p.at),
        { x: at[0], z: at[2] },
      ),
    chances: () => frame?.chances ?? [],
    vehicles: () => frame?.vehicles ?? [],
    loading: () => frame?.loading,
    heroStatus: (): HeroStatus => {
      const hero = o.hero();
      const me = hero === undefined ? undefined : states.get(hero);
      if (hero === undefined || !me || !me.down || downAt === undefined) {
        return 'up';
      }
      if (now() - downAt < DEATH_VIEW) {
        return 'dying';
      }
      return heirOf(mine(), hero, alive, me) === undefined ? 'none' : 'down';
    },
    sinceTakeover: () => (tookAt === undefined ? undefined : now() - tookAt),
  };

  return {
    side,
    /** A MSG_TACTICS frame of our team's: our squads, in place, and the points' holders. */
    frame(f: TacticsFrame) {
      frame = f;
      f.points.forEach((p, k) => {
        if (points[k]) {
          points[k].owner = p.owner;
          points[k].bar = p.bar;
        }
      });
      const team = o.team();
      const hero = o.hero();
      ours.length = Math.min(ours.length, f.squads.length);
      high.clear();
      f.squads.forEach((q, n) => {
        const sq = (ours[n] ??= { ...foe, ids: [] });
        // The hero first in his squad, as the host's squads have him (squads.ts squadsOf()).
        const ids =
          hero !== undefined && q.ids.includes(hero)
            ? [hero, ...q.ids.filter(id => id !== hero)]
            : q.ids;
        Object.assign(sq, {
          team,
          n,
          type: q.type,
          role: o.shop.kinds[q.type]?.role ?? 0,
          ids,
          command: commandOf(q, hero),
          aggressive: q.aggressive,
          formation: FORMATIONS[q.formation] ?? FORMATIONS[0],
        });
        if (q.high) {
          high.add(sq);
        }
      });
      foe.team = 1 - team;
    },
    /** The runners of the frame the game drew, and our own body: who stands where, and our hero's falls. */
    look(all: readonly PlayerState[], me: PlayerState | undefined) {
      states = new Map(all.map(p => [p.id, p]));
      if (me) {
        states.set(me.id, me);
      }
      for (const p of states.values()) {
        if (!p.down) {
          landed.add(p.id);
        }
      }
      // An enemy's vehicle is aimed at as a vehicle (vehicles/aim.ts), its crew never as fighters.
      foe.ids = all.filter(p => o.teamOf(p.id) === 1 - o.team() && !isCrew(p.id)).map(p => p.id);
      const hero = o.hero();
      const body = hero === undefined ? undefined : states.get(hero);
      if (!body || result) {
        return;
      }
      if (body.down && downAt === undefined) {
        downAt = now();
        downs++;
      } else if (!body.down && downAt !== undefined) {
        // Up again mid-match: the host gave him his heir's body (takeover.ts).
        downAt = undefined;
        tookAt = now();
      }
    },
    /** A match's end, both sides' account; undefined once the next one starts. */
    end(r: Result | undefined) {
      result = r;
      if (!r) {
        downs = 0;
        downAt = tookAt = undefined;
      }
    },
    heroDowns: () => downs,
    /** Where fighter `id` stands, up or down, at the last frame drawn. */
    body: (id: number) => states.get(id),
  };
};

export type RemoteSide = ReturnType<typeof remoteSide>;
