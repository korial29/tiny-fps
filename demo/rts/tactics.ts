// The tactics layer over the page's room (lot 1, 2026-12-19): the squads and their orders
// (Room.orders, src/shared/bot/order.ts), the control points and the 120 s count, no respawn, the
// enemy commander, and the hero driven by a bot of his squad while the tactics view is on. Run
// after each room tick (main.ts wraps Room.tick); no DOM.
import { Bot } from '../../src/shared/bot';
import type { Seen, Sight } from '../../src/shared/bot';
import { TICK_HZ } from '../../src/shared/constants/core';
import { ashore, navOf } from '../../src/shared/nav';
import type { Vec3 } from '../../src/shared/nav';
import type { Room } from '../../src/shared/room';
import { respawn } from '../../src/shared/physics';
import { grant } from '../../src/shared/rank';
import { EV } from '../../src/shared/types';
import type { PlayerState } from '../../src/shared/types';
import { command, reinforcing } from './commander';
import {
  COMMAND_EVERY,
  COVER_EVERY,
  COVER_MOVED,
  BUDGET,
  DEFAULT_FORCE,
  DROP_RANK,
  FOG_EVERY,
  HELD_DOWN,
  POINT_R,
  WIN_HOLD,
} from './data';
import { costOfForce, enemyForce } from './force';
import type { Force } from './force';
import { capture, majority, pointsOf, winnerOf } from './points';
import type { Point } from './points';
import { coverFor } from './cover';
import { holdsHigh } from './height';
import { seenBy } from './fog';
import { dropLanding } from './dropship/land';
import { nextFormation } from './formation';
import { centreOf, ordersOf, squadsOf, staged } from './squads';
import { costOf, dropOf, holds, incomeOf, landsAt } from './reinforce';
import type { Bonus, Drop } from './reinforce';
import type { Command, Squad } from './squads';

/** Ticks between two refreshes of the fighters' orders (a follower's ring moves with the hero). */
const REFRESH = 15;
/** The hero's bot's skill (the room's bots play at 4 on this page). */
const SKILL = 4;

type Player = ReturnType<Room['players']>[number];

/** How a match ended (the end screen, board.ts). */
export interface Result {
  /** The winning team, or -1 for a draw. */
  winner: number;
  /**
   * The majority held WIN_HOLD seconds, or the clock ran out. No win on a wipe since the
   * reinforcements (lot 2): a side wiped out buys its squads back (rebuyOf()), the points decide.
   */
  reason: 'points' | 'time';
  /** Seconds the match lasted. */
  seconds: number;
  squads: { team: number; n: number; type: number; up: number; of: number; kills: number }[];
  /** The reinforcements each side bought. */
  bought: number[];
}

/**
 * `seed` picks the enemy commander's force for the match (force.ts enemyForce()); each match
 * after the first, on the same page, draws the next.
 */
export const createTactics = (room: Room, map: string, seed = 0) => {
  let squads: Squad[] = [];
  /** Each side's requisition, by team, and the matches begun on the page (the enemy's pick moves on with them). */
  let forces: Force[] = [DEFAULT_FORCE, DEFAULT_FORCE];
  let matches = 0;
  /** The fighters of the room in no squad (a side's force is smaller than the room's): out of the match from the start. */
  let benched = new Set<number>();
  let points: Point[] = pointsOf(map, room.world);
  const held = [0, 0];
  let winner = -1;
  const dead = new Set<number>();
  let hero: number | undefined;
  let heroBot: Bot | undefined;
  let possessed = false;
  let ticks = 0;
  let over = false;
  let ready = false;
  /** Ticks of the match on, and each side's fighters up at the last tick. */
  let played = 0;
  let upNow = [0, 0];
  /** The match's end, from its last tick, while the end screen shows. */
  let result: Result | undefined;
  /** Each side's reinforcement points, the drops under way, and the reinforcements each bought. */
  const bank = [0, 0];
  let drops: Drop[] = [];
  const bought = [0, 0];
  /** The enemies each side sees through the fog (fog.ts), looked at every FOG_EVERY seconds. */
  let fog: Set<number>[] = [new Set(), new Set()];
  const look = () => {
    const fighters = room.players().map(p => ({ team: p.info.team, ...p.state }));
    fog = [0, 1].map(t => seenBy(room.world, t, fighters, holds(points, t, 'relay')));
  };
  /** The fighters landed this tick: their EV.RESPAWN (the spawn's effect) is no death. */
  const landed = new Set<number>();
  /** Each enemy squad's point, so that the commander's orders do not start a march afresh. */
  const goingTo = new Map<Squad, number | undefined>();

  let byId = new Map<number, Player>();
  const alive = (id: number): PlayerState | undefined => {
    const p = byId.get(id)?.state;
    return p && !p.down ? p : undefined;
  };
  const heroTeam = () => (hero === undefined ? 0 : (byId.get(hero)?.info.team ?? 0));

  /** The commands whose squad has regrouped short of its point (squads.ts staged()). */
  const grouped = new WeakSet<Command>();

  /** Every fighter armed with his class's loadout at DROP_RANK, as dropped in (rank/index.ts grant()). */
  const arm = () => {
    for (const p of room.players()) {
      grant(p.state, { ...room.kit(p), rank: DROP_RANK });
    }
  };

  /** The fighters' orders afresh from their squads' commands. */
  const refresh = () => {
    room.orders.clear();
    for (const sq of squads) {
      const led = possessed && hero !== undefined && sq.ids.includes(hero);
      const s: Squad = led
        ? { ...sq, command: { kind: 'follow', lead: hero! } }
        : { ...sq, command: staged(sq, alive, points, grouped) };
      // Every order lends the high-ground bonus (src/shared/bot/height/, lot 4).
      for (const [id, o] of ordersOf(room.world, s, alive, led ? hero : undefined)) {
        room.orders.set(id, { ...o, high: true });
      }
    }
    lookHigh();
  };

  /** The squads most of whose fighters up hold the high ground over their enemy, at the last refresh. */
  let high = new Set<Squad>();
  const lookHigh = () => {
    const foeOf = (id: number) =>
      (id === hero && !possessed ? heroBot : byId.get(id)?.bot)?.view().foe ?? -1;
    high = new Set(
      squads.filter(sq =>
        holdsHigh(
          sq.ids.flatMap(id => {
            const p = alive(id);
            const q = p && alive(foeOf(id));
            return p ? [{ y: p.y, ...(q ? { foeY: q.y } : {}) }] : [];
          }),
        ),
      ),
    );
  };

  /** Everyone up and placed afresh, the points neutral, the count at 0, every squad holding. */
  const reset = () => {
    byId = new Map(room.players().map(p => [p.info.id, p]));
    points = pointsOf(map, room.world);
    held.fill(0);
    // The points the requisition left unspent are the bank at the drop.
    forces.forEach((force, t) => (bank[t] = BUDGET - costOfForce(force)));
    bought.fill(0);
    drops = [];
    winner = -1;
    played = 0;
    result = undefined;
    dead.clear();
    goingTo.clear();
    arm();
    squads = squadsOf(
      room.players().map(p => ({ id: p.info.id, team: p.info.team, state: p.state })),
      hero,
      forces,
    );
    bench();
    refresh();
    look();
  };

  /** Everyone in no squad is out of the match, and stays down (the draw hides him, main.ts). */
  const bench = () => {
    const inSquad = new Set(squads.flatMap(s => s.ids));
    benched = new Set(room.players().flatMap(p => (inSquad.has(p.info.id) ? [] : [p.info.id])));
    for (const id of benched) {
      dead.add(id);
    }
  };

  /** The squads of the forces, each fighter given his squad's class. */
  const dress = () => {
    squads = squadsOf(
      room.players().map(p => ({ id: p.info.id, team: p.info.team, state: p.state })),
      hero,
      forces,
    );
    for (const sq of squads) {
      for (const id of sq.ids) {
        const p = room.players().find(q => q.info.id === id)!;
        p.info = { ...p.info, role: sq.role };
      }
    }
  };

  /** The squads made from the room's players, each fighter given his squad's class, and the match restarted. */
  const setup = (heroId: number, force: Force = DEFAULT_FORCE) => {
    hero = heroId;
    heroBot = new Bot(heroId, SKILL);
    const team = room.players().find(p => p.info.id === heroId)?.info.team ?? 0;
    forces = [0, 1].map(t => (t === team ? force : enemyForce(seed + matches)));
    matches++;
    dress();
    room.roster();
    room.restart(room.players());
    reset();
    ready = true;
  };

  /** The enemy commander's look at the field: each of its squads toward its point. */
  const commandEnemy = () => {
    const team = 1 - heroTeam();
    const mine = squads.filter(s => s.team === team);
    const runners = room.players().map(p => ({ team: p.info.team, ...p.state }));
    const to = command(
      team,
      points,
      runners,
      mine.map(s => centreOf(s, alive)),
    );
    mine.forEach((sq, k) => {
      const i = to[k];
      if (i !== undefined && goingTo.get(sq) !== i) {
        goingTo.set(sq, i);
        sq.command = { kind: 'move', at: points[i].at };
      }
    });
  };

  /**
   * The enemy commander's buys, every tick (lot 4, 2026-12-20): a wiped squad, then its weakest,
   * reinforced as soon as it can pay (commander.ts reinforcing()), on the landing pad (C) when it
   * holds it; as many as the bank covers.
   */
  const spendEnemy = () => {
    const team = 1 - heroTeam();
    const mine = squads.filter(s => s.team === team);
    for (let k = pick(mine, team); k !== undefined && buy(mine[k], true); k = pick(mine, team)) {
      // Bought: the next one, if the bank still covers it.
    }
  };
  const pick = (mine: readonly Squad[], team: number) =>
    reinforcing(
      mine.map(sq => ({ up: sq.ids.length - missing(sq).length, cost: priceOf(sq) })),
      bank[team],
    );

  /** After each room tick. */
  const after = () => {
    if (!ready) {
      return;
    }
    if (room.ctf.over) {
      if (!over) {
        result = resultOf();
      }
      over = true;
      return;
    }
    if (over) {
      // The end screen is over: the room put everyone back at a spawn for a new match.
      over = false;
      // The enemy commander requisitions afresh for the new match.
      forces[1 - heroTeam()] = enemyForce(seed + matches++);
      dress();
      room.roster();
      reset();
    }
    ticks++;
    played++;
    const players = room.players();
    byId = new Map(players.map(p => [p.info.id, p]));
    // No respawn: a fighter down stays down, and one the kill floor put back at a spawn is out too.
    for (const p of players) {
      if (p.state.down > 0 || (p.state.ev & EV.RESPAWN && !landed.has(p.info.id))) {
        dead.add(p.info.id);
      }
      if (dead.has(p.info.id)) {
        p.state.down = Math.max(p.state.down, HELD_DOWN);
      }
    }
    // The hero's class, should his page's profile send another one.
    const me = hero === undefined ? undefined : byId.get(hero);
    const role = squads.find(s => s.ids.includes(hero!))?.role;
    if (me && role !== undefined && me.info.role !== role) {
      me.info = { ...me.info, role };
      room.roster();
    }
    const runners = players.map(p => ({ team: p.info.team, ...p.state }));
    capture(points, runners, 1 / TICK_HZ);
    const m = majority(points);
    if (m >= 0) {
      held[m] = Math.min(WIN_HOLD, held[m] + 1 / TICK_HZ);
    }
    for (const t of [0, 1]) {
      bank[t] += incomeOf(t, points) / TICK_HZ;
    }
    landed.clear();
    land();
    upNow = [0, 1].map(t => players.filter(p => p.info.team === t && !p.state.down).length);
    winner = winnerOf(held);
    // The counts stay out of the room's score: each change of it is a 'capture' beat with its sound
    // on the client (play/beats.ts), one a second; the page's own bar shows them (board.ts). The
    // winner's score is set once, at WIN_HOLD (Rules.scoreLimit), and the room ends the match.
    if (winner >= 0) {
      room.ctf.score = [0, 0];
      room.ctf.score[winner] = WIN_HOLD;
    }
    if (ticks % Math.round(FOG_EVERY * TICK_HZ) === 0) {
      look();
    }
    if (ticks % (COMMAND_EVERY * TICK_HZ) === 1) {
      commandEnemy();
    }
    spendEnemy();
    if (ticks % (COVER_EVERY * TICK_HZ) === 0) {
      settle();
    }
    if (ticks % REFRESH === 0) {
      refresh();
    }
  };

  /** A squad's fighters down, the reinforcement it may buy. */
  /**
   * A squad's fighters down and not already in a drop: what a reinforcement brings. A second drop
   * may follow one under way, so that a squad never counts more than its fighters, those in
   * flight with them (the main session, 2026-12-20).
   */
  const flying = (sq: Squad) =>
    new Set(drops.filter(d => d.team === sq.team && d.n === sq.n).flatMap(d => d.ids));
  const missing = (sq: Squad) => {
    const on = flying(sq);
    return sq.ids.filter(id => !alive(id) && !on.has(id));
  };
  /** What reinforcing `sq` costs now, its fighters in flight counted up: Infinity, nothing to buy. */
  const priceOf = (sq: Squad): number =>
    costOf(sq.ids.length - missing(sq).length, holds(points, sq.team, 'generator'), sq.type);
  /**
   * Buys `sq` its reinforcement when its side can pay: its fighters down land DROP_DELAY seconds
   * on, at the landing pad with `pad` (or when nearer its goal) if its side holds it, else at the
   * side's landing zone. Whether it was bought.
   */
  const buy = (sq: Squad, pad = false): boolean => {
    const cost = priceOf(sq);
    if (!(cost <= bank[sq.team])) {
      return false;
    }
    const c = sq.command;
    const goal = c.kind === 'move' || c.kind === 'attack' ? c.at : centreOf(sq, alive);
    bank[sq.team] -= cost;
    bought[sq.team]++;
    drops.push(
      dropOf(
        sq.team,
        sq.n,
        missing(sq),
        landsAt(room.world, points, sq.team, goal, pad),
        ticks,
        TICK_HZ,
      ),
    );
    return true;
  };
  /**
   * The drops due this tick: each fighter back on his feet in a spread round the landing spot, his
   * class's kit at DROP_RANK, the spawn's effect with him (EV.RESPAWN); he joins his squad's order.
   */
  const land = () => {
    const due = drops.filter(d => d.due <= ticks);
    if (!due.length) {
      return;
    }
    drops = drops.filter(d => d.due > ticks);
    for (const d of due) {
      const sq = squads.find(q => q.team === d.team && q.n === d.n);
      // Out of the dropship at the ramp's foot (dropship/land.ts), never under its hull.
      const places = dropLanding(room.world, d.at, d.team).places;
      d.ids.forEach((id, k) => {
        const p = byId.get(id);
        if (!p || alive(id)) {
          return;
        }
        dead.delete(id);
        landed.add(id);
        respawn(p.state, room.world, p.info.team, room.kit(p));
        Object.assign(p.state, {
          x: places[k][0],
          y: places[k][1],
          z: places[k][2],
          vx: 0,
          vy: 0,
          vz: 0,
        });
        grant(p.state, { ...room.kit(p), rank: DROP_RANK });
        // A squad that holds: the newcomer holds by his mates, or where he landed.
        const c = sq?.command;
        if (c?.kind === 'hold') {
          c.spots.set(id, centreOf(sq!, q => (q === id ? undefined : alive(q))) ?? places[k]);
        }
      });
    }
    refresh();
  };

  /** The nearest enemy up to `at`, else his side's base: where the threat comes from. */
  const threatTo = (team: number, at: Vec3): Vec3 => {
    let best: { at: Vec3; d: number } | undefined;
    for (const p of room.players()) {
      if (p.info.team !== team && !p.state.down) {
        const d = Math.hypot(p.state.x - at[0], p.state.z - at[2]);
        if (!best || d < best.d) {
          best = { at: [p.state.x, p.state.y, p.state.z], d };
        }
      }
    }
    return best?.at ?? room.world.def.teams[1 - team].base;
  };
  /** Where each threat to a squad in cover was when its cover was taken. */
  const coverFrom = new Map<Squad, Vec3>();
  /** Every fighter of `sq` up behind cover from the nearest threat (cover.ts), or where he stands. */
  const takeCover = (sq: Squad) => {
    const middle = centreOf(sq, alive);
    if (!middle) {
      return;
    }
    const threat = threatTo(sq.team, middle);
    const takers = sq.ids.flatMap(id => {
      const p = alive(id);
      return p ? [{ id, at: [p.x, p.y, p.z] as Vec3 }] : [];
    });
    const { spots, low } = coverFor(room.world, takers, threat);
    for (const t of takers) {
      if (!spots.has(t.id)) {
        spots.set(t.id, t.at);
      }
    }
    coverFrom.set(sq, threat);
    sq.command = { kind: 'hold', spots, why: 'cover', low };
  };
  /**
   * A squad that stands on a point of its side's it was sent to takes cover there; one in cover
   * takes it afresh once its threat has moved COVER_MOVED metres.
   */
  const settle = () => {
    for (const sq of squads) {
      const c = sq.command;
      if (c.kind === 'hold' && c.why === 'cover') {
        const middle = centreOf(sq, alive);
        const was = coverFrom.get(sq);
        const now = middle && threatTo(sq.team, middle);
        if (was && now && Math.hypot(now[0] - was[0], now[2] - was[2]) > COVER_MOVED) {
          takeCover(sq);
        }
        continue;
      }
      if (c.kind !== 'move' || (possessed && hero !== undefined && sq.ids.includes(hero))) {
        continue;
      }
      const on = points.find(
        p => p.owner === sq.team && Math.hypot(p.at[0] - c.at[0], p.at[2] - c.at[2]) <= POINT_R,
      );
      const up = sq.ids.map(alive).filter(p => !!p);
      if (
        on &&
        up.length &&
        up.every(p => Math.hypot(p.x - on.at[0], p.z - on.at[2]) <= POINT_R + 3)
      ) {
        takeCover(sq);
      }
    }
  };

  /** The match's end as it stands at its last tick: who won, why, each squad's survivors and kills. */
  const resultOf = (): Result => {
    const frags = new Map(room.ctf.tally().map(t => [t.id, t.frags]));
    const team = winner >= 0 ? winner : room.ctf.winner();
    return {
      winner: team,
      reason: winner < 0 ? 'time' : 'points',
      seconds: played / TICK_HZ,
      squads: squads.map(sq => ({
        team: sq.team,
        n: sq.n,
        type: sq.type,
        up: sq.ids.filter(id => !dead.has(id) && !byId.get(id)?.state.down).length,
        of: sq.ids.length,
        kills: sq.ids.reduce((k, id) => k + (frags.get(id) ?? 0), 0),
      })),
      bought: [...bought],
    };
  };

  /** The hero's input while the tactics view is on: his squad's bot plays him. */
  const heroIntent = () => {
    if (!ready || possessed || hero === undefined || !heroBot || room.ctf.over) {
      return undefined;
    }
    const me = byId.get(hero);
    if (!me) {
      return undefined;
    }
    const seen = (q: Player): Seen => ({
      id: q.info.id,
      team: q.info.team,
      state: q.state,
      ...(q.bot ? { bot: true } : {}),
    });
    const order = room.orders.get(hero);
    const sight: Sight = {
      me: seen(me),
      others: [...byId.values()].filter(q => q !== me).map(seen),
      flags: room.ctf.flags,
      world: room.world,
      balls: room.balls,
      clouds: room.clouds,
      kit: room.kit(me),
      squad: room.squads[me.info.team],
      ...(order ? { order } : {}),
    };
    return heroBot.think(sight);
  };

  /** Where an order lands: a control point clicked near is the point itself, else the nav's floor. */
  const landing = (hit: Vec3): Vec3 => {
    const p = points.find(
      q =>
        Math.hypot(q.at[0] - hit[0], q.at[2] - hit[2]) < POINT_R * 1.5 &&
        Math.abs(q.at[1] - hit[1]) < 6,
    );
    return p ? p.at : (ashore(navOf(room.world), room.world, hit) ?? hit);
  };

  const give = (sq: Squad, c: Command) => {
    sq.command = c;
    refresh();
  };

  return {
    setup,
    after,
    heroIntent,
    landing,
    /** The hero played by hand (Tab): his squad follows him. */
    possess(on: boolean) {
      possessed = on;
      if (!on && hero !== undefined) {
        // Back to the tactics view: his squad holds where it is until told otherwise.
        const sq = squads.find(s => s.ids.includes(hero!));
        if (sq) {
          this.hold(sq);
        }
      }
      refresh();
    },
    move: (sq: Squad, at: Vec3, facing?: number) =>
      give(sq, facing === undefined ? { kind: 'move', at } : { kind: 'move', at, facing }),
    /** The next formation for the squad (key F): its present order laid again. */
    formation(sq: Squad) {
      sq.formation = nextFormation(sq.formation);
      refresh();
    },
    /** Stop (key S): no more order, each holds where he stands and still fires at what he sees. */
    stop(sq: Squad) {
      this.hold(sq, 'stop');
    },
    /** Cover (key C): each behind the obstacle nearest him from the threat (cover.ts). */
    cover(sq: Squad) {
      takeCover(sq);
      refresh();
    },
    attack: (sq: Squad, foe: number) => {
      const p = alive(foe);
      if (p) {
        give(sq, { kind: 'attack', at: [p.x, p.y, p.z], foe });
      }
    },
    hold(sq: Squad, why: 'hold' | 'stop' = 'hold') {
      const spots = new Map<number, Vec3>();
      for (const id of sq.ids) {
        const p = alive(id);
        if (p) {
          spots.set(id, [p.x, p.y, p.z]);
        }
      }
      give(sq, { kind: 'hold', spots, why });
    },
    stance(sq: Squad) {
      sq.aggressive = !sq.aggressive;
      refresh();
    },
    /** Reinforces `sq` (R; `pad`: Shift with R, on the landing pad if its side holds it). */
    buy: (sq: Squad, pad = false) => buy(sq, pad),
    /** What reinforcing `sq` costs now (Infinity: nothing to buy, or a drop under way). */
    priceOf,
    /** Each side's reinforcement points and what they earn a second. */
    bank: () => bank,
    income: (team: number) => incomeOf(team, points),
    /** The drops under way, and the seconds till each lands. */
    drops: () => drops.map(d => ({ ...d, left: (d.due - ticks) / TICK_HZ })),
    bought: () => bought,
    /** Whether `team` sees fighter `id`: its own, or an enemy out of the fog (fog.ts). */
    sees: (team: number, id: number) => byId.get(id)?.info.team === team || fog[team].has(id),
    /** Whether `team` holds the building that lends `b` (reinforce.ts BONUSES). */
    holds: (team: number, b: Bonus) => holds(points, team, b),
    alive,
    team: heroTeam,
    hero: () => hero,
    squads: () => squads,
    /** Whether fighter `id` is in no squad: out of the match, to be left undrawn. */
    benched: (id: number) => benched.has(id),
    /** Each side's requisition, by team. */
    forces: () => forces,
    points: () => points,
    held: () => held,
    winner: () => winner,
    up: (sq: Squad) => sq.ids.filter(id => alive(id)).length,
    /** Whether most of `sq`'s fighters up hold the high ground over their enemy (height.ts). */
    high: (sq: Squad) => high.has(sq),
    /** Each side's fighters up. */
    sides: () => upNow,
    /** The match's end while the end screen shows, else undefined. */
    result: () => (over ? result : undefined),
    /** Seconds of the match so far. */
    seconds: () => played / TICK_HZ,
  };
};

export type Tactics = ReturnType<typeof createTactics>;
