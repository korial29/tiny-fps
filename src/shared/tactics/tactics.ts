// The tactics layer over the page's room (lot 1, 2026-12-19): the squads and their orders
// (Room.orders, src/shared/bot/order.ts), the control points and the 120 s count, no respawn, the
// enemy commander, and the hero driven by a bot of his squad while the tactics view is on. Run
// after each room tick (match.ts wraps Room.tick); no DOM.
//
// Two commander seats (multiplayer lot 2, 2026-12-21, seats.ts): seat t commands team t, its hero,
// start, bank and fog held by that index; the AI commander (ai.ts) plays each 'ai' seat. A
// room drives a seat through order() and possess(); solo is setup(), the player's seat human.
import { Bot } from '../bot/index';
import { TICK_HZ } from '../constants/core';
import type { Room } from '../room';
import { served } from '../room/supply';
import { supply } from './supply';
import { EV } from '../types';
import type { PlayerState } from '../types';
import { COMMAND_EVERY, COVER_EVERY, FOG_EVERY, HELD_DOWN, MAX_SQUADS } from './data';
import type { Kinds } from './data';
import { dressed } from './dress';
import { SHOP } from './force';
import type { Force, Shop } from './force';
import { defended, pointsOf } from './points';
import type { Point } from './points';
import { endOf, resultOf } from './result';
import type { Result, TacticsResult } from './result';
import { createMuster } from './muster';
import { createRefresh } from './refresh';
import { createRoll } from './roll';
import { createScore } from './score';
import { createSettle } from './settle';
import type { TacticsSetup } from './setup';
import { createWatch } from './watch';
import { createAi } from './ai';
import { SKILL, createHeroes, reins } from './heroes';
import { seatOf } from './seats';
import type { Seat, SeatPlan } from './seats';
import { createDrops } from './drops';
import { createOrders, createSeatOrders } from './orders';
import { createRecruits } from './recruit';
import { createTraining } from './training';
import { holds, incomeOf, landingOf } from './reinforce';
import type { Bonus } from './reinforce';
import type { Squad } from './squads';
import { createGarage } from './vehicles/garage';
import { leftWith, startOf, stocked } from './vehicles/shop';
import type { Start } from './vehicles/shop';

/** Ticks between two refreshes of the fighters' orders (a follower's ring moves with the hero). */
const REFRESH = 15;

type Player = ReturnType<Room['players']>[number];

/**
 * `seed` draws which side's plane flies the lower for the match (garage's `low`); each match after
 * the first, on the same page, takes the other.
 */
export const createTactics = (room: Room, map: string, seed = 0, o: TacticsSetup = {}) => {
  /** Each side's shop, by team: the hero's side's and the foe's once setup() knows his team. */
  let shops: Shop[] = [SHOP, SHOP];
  const kinds = (): Kinds[] => shops.map(sh => sh.kinds);
  const kindOf = (sq: Squad) => shops[sq.team].kinds[sq.type];
  /** The commander seats, by team (seats.ts): both the AI's until setup(). */
  let seats: Seat[] = [seatOf({ kind: 'ai' }), seatOf({ kind: 'ai' })];
  /** The player's seat: the setup's `mine` shop and `defend` are its; the default seat of the API. */
  let side = 0;
  /** The squads each side starts with, by team, and the matches begun on the page. */
  const forces: Force[] = [[], []];
  let matches = 0;
  let points: Point[] = pointsOf(map, room.world);
  /** The vehicles each side starts with (kinds), by team; none on a map without motor pools (vehicles/). */
  const garages: (readonly number[])[] = [[], []];
  const dead = new Set<number>();
  let ticks = 0;
  let over = false;
  let ready = false;
  /** Ticks of the match on. */
  let played = 0;
  /** The match's end, from its last tick, while the end screen shows. */
  let result: Result | undefined;
  /** Each side's reinforcement points and the squads each bought (recruit.ts). */
  const bank = [0, 0];
  const bought = [0, 0];
  /** The fighters landed this tick: their EV.RESPAWN (the spawn's effect) is no death. */
  const landed = new Set<number>();
  /** Each AI squad's point, so that the commander's orders do not start a march afresh. */
  const goingTo = new Map<Squad, number | undefined>();

  let byId = new Map<number, Player>();
  const alive = (id: number): PlayerState | undefined => {
    const p = byId.get(id)?.state;
    return p && !p.down ? p : undefined;
  };
  const heroes = () => seats.map(s => s.hero);

  /** The fighters' orders afresh (refresh.ts), handed to the pieces made before it. */
  const refresh = () => orderly.refresh();

  const muster = createMuster({
    room,
    shops: () => shops,
    kinds,
    forces,
    heroes,
    dead,
    ...(o.heroRank === undefined ? {} : { heroRank: o.heroRank }),
  });
  const { squads, benched, armOne } = muster;
  const frags = () => new Map(room.ctf.tally().map(t => [t.id, t.frags]));
  /** The kind of fighter `id`'s squad. */
  const kindOfId = (id: number) => {
    const sq = squads().find(s => s.ids.includes(id));
    return sq && kindOf(sq);
  };
  const roll = createRoll({ squads, frags });
  const { look, sees, onRadar } = createWatch({
    room,
    points: () => points,
    byId: () => byId,
    over: id => garage.over(id),
    kindOf: kindOfId,
  });

  /** Everyone up and placed afresh, the points neutral, the count at 0, every squad holding. */
  const reset = () => {
    byId = new Map(room.players().map(p => [p.info.id, p]));
    points = pointsOf(map, room.world);
    if (o.defend) {
      defended(points, landingOf(room.world, side), side);
    }
    score.reset();
    for (const s of seats) {
      s.downs = 0;
      s.tookAt = undefined;
    }
    // What its start leaves of its budget is a side's bank from the first tick.
    forces.forEach((force, t) => (bank[t] = leftWith({ force, vehicles: garages[t] }, shops[t])));
    bought.fill(0);
    reinforce.reset();
    training.reset();
    fresh();
    played = 0;
    result = undefined;
    dead.clear();
    goingTo.clear();
    muster.enroll();
    roll.reset();
    muster.arm();
    muster.bench();
    garage.reset(garages);
    refresh();
    look();
  };

  /** The squads of the forces and the vehicles' crews, each fighter given his class. */
  const dress = () => {
    muster.dress();
    fleet?.dress();
  };

  /**
   * The match restarted with seats `plans`, by team,
   * the squads made from the room's players, each fighter given his squad's class. `mine`, the
   * player's seat, gets the setup's `mine` shop (the other `foe`) and its `defend`: the first human
   * seat's when unset, else 0.
   */
  const setupSeats = (plans: readonly [SeatPlan, SeatPlan], mine?: number) => {
    seats = plans.map(seatOf);
    for (const s of seats) {
      s.bot = s.hero === undefined ? undefined : new Bot(s.hero, SKILL);
      reins(room, s);
    }
    const first = plans.findIndex(p => p.kind === 'human');
    side = mine ?? Math.max(0, first);
    shops = [0, 1].map(t =>
      stocked(t === side ? (o.mine ?? SHOP) : (o.foe ?? SHOP), room.world.def),
    );
    if (o.foeSkill !== undefined) {
      for (const p of room.players()) {
        if (p.bot && p.info.team !== side) {
          p.bot = new Bot(p.info.id, o.foeSkill);
        }
      }
    }
    plans.forEach((p, t) => {
      const { force, vehicles } = startWith(p, t);
      [forces[t], garages[t]] = [force, shops[t].vehicles ? vehicles : []];
    });
    matches++;
    dress();
    room.roster();
    room.restart(room.players());
    reset();
    ready = true;
  };

  /** The solo match: `heroId`'s seat human, with `force` when given, the other the AI's. */
  const setup = (heroId: number, force?: Force) => {
    const team = room.players().find(p => p.info.id === heroId)?.info.team === 1 ? 1 : 0;
    const me: SeatPlan = { kind: 'human', hero: heroId, ...(force ? { force } : {}) };
    const ai: SeatPlan = { kind: 'ai' };
    setupSeats(team === 0 ? [me, ai] : [ai, me], team);
  };

  /** What `team` starts with: the force given for a test or a picture, its plan's or the setup's, else startOf()'s. */
  const startWith = (p: SeatPlan, team: number): Start => {
    const given = (p.kind === 'human' ? p.force : undefined) ?? o.forces?.[+(team !== side)];
    const vehicles = p.kind === 'human' ? p.vehicles : undefined;
    return given ? { force: given, vehicles: vehicles ?? [] } : startOf(shops[team]);
  };

  /** After each room tick. */
  const after = () => {
    if (!ready) {
      return;
    }
    if (room.ctf.over) {
      if (!over) {
        result = endNow();
      }
      over = true;
      return;
    }
    if (over) {
      // The end screen is over: the room put everyone back at a spawn for a new match.
      over = false;
      matches++;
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
        downed(p.info.id);
        dead.add(p.info.id);
      }
      if (dead.has(p.info.id)) {
        p.state.down = Math.max(p.state.down, HELD_DOWN);
      }
    }
    for (const st of seats) {
      if (heroStatus(st) === 'down' && !st.possessed) {
        takeOver(st);
      }
    }
    // Each hero's class and trait, should his page's profile send another one (or a takeover give him one).
    for (const { hero } of seats) {
      const me = hero === undefined ? undefined : byId.get(hero);
      const sq = squads().find(s => s.ids.includes(hero!));
      const trait = sq && kindOf(sq).trait;
      if (me && sq && (me.info.role !== sq.role || me.info.trait !== trait)) {
        me.info = dressed(me.info, sq.role, trait);
        room.roster();
      }
    }
    for (const p of players) {
      if (!p.state.down && !served(room, p)) {
        supply(p.state, room.kit(p));
      }
    }
    score.earn();
    landed.clear();
    training.step();
    reinforce.land();
    // Before a last chance is judged: a squad lost this tick leaves its slot to the free one.
    roll.strike(sq => sq.ids.some(id => alive(id)) || reinforce.coming(sq));
    garage.tick();
    score.judge();
    if (ticks % Math.round(FOG_EVERY * TICK_HZ) === 0) {
      look();
    }
    const ais = [0, 1].filter(t => seats[t].kind === 'ai');
    if (ticks % (COMMAND_EVERY * TICK_HZ) === 1) {
      ais.forEach(commandEnemy);
      ais.forEach(t => pilots?.command(t));
    }
    ais.forEach(spendEnemy);
    if (ticks % (COMMAND_EVERY * TICK_HZ) === 1) {
      ais.forEach(t => pilots?.spend(t));
    }
    if (ticks % (COVER_EVERY * TICK_HZ) === 0) {
      settle();
    }
    if (ticks % REFRESH === 0) {
      refresh();
    }
  };

  const reinforce = createDrops({
    room,
    squads,
    points: () => points,
    alive,
    byId: () => byId,
    dead,
    benched,
    landed,
    bought,
    ticks: () => ticks,
    armOne,
    refresh,
  });
  const generator = (team: number) => holds(points, team, 'generator');
  const field = { room, squads, shops: () => shops, bank, generator, roll, benched, heroes };
  const { raise, enlist } = createRecruits({ ...field, send: reinforce.send });
  const training = createTraining({ ...field, enlist });
  /**
   * The free squad of `team`'s last chance, `men` fighters at most (vehicles/chance.ts): a new one
   * of the kind it lost last while a slot is free, else its neediest one's fallen (the user,
   * 2026-12-24), as when it has lost none yet. Which, or none short of anyone.
   */
  const rally = (team: number, men: number): Squad | undefined => {
    const kind = roll.lostKinds(team).at(-1);
    const taken = squads().filter(s => s.team === team).length + training.list(team).length;
    const sq = kind !== undefined && taken < MAX_SQUADS ? raise(team, kind) : undefined;
    if (sq) {
      reinforce.fly(sq, false);
    }
    return sq ?? reinforce.rally(team, men);
  };
  /** Fighters `a` and `b` changed bodies (takeover.ts): and places in the drops, on the bench and in the kills. */
  const swap = (a: number, b: number) => {
    reinforce.swap(a, b);
    roll.swap(a, b);
    const bench = benched();
    const [x, y] = [a, b].filter(id => bench.has(id));
    if (x !== undefined && y === undefined) {
      bench.delete(x);
      bench.add(x === a ? b : a);
    }
  };

  /** The vehicles (vehicles/, the user, 2026-12-22), on a map with motor pools alone. */
  const garage = createGarage({
    room,
    seats: () => seats,
    shops: () => shops,
    squads,
    points: () => points,
    bank,
    sees,
    alive,
    byId: () => byId,
    dead,
    benched,
    landed,
    ticks: () => ticks,
    flying: () => reinforce.list().flatMap(d => d.ids),
    rally,
    low: () => (seed + matches) & 1,
    armOne,
  });
  const { fleet, pilots } = garage;

  const { seatOfHero, leadOf, botOf, downed, heroStatus, takeOver, heroIntent } = createHeroes({
    room,
    seats: () => seats,
    squads,
    alive,
    byId: () => byId,
    ticks: () => ticks,
    dead,
    swap,
    refresh,
    ready: () => ready,
  });

  const orderly = createRefresh({
    room,
    squads,
    points: () => points,
    alive,
    leadOf,
    botOf,
    garage,
  });
  const { high } = orderly;
  const score = createScore({
    kindOf: kindOfId,
    room,
    points: () => points,
    bank,
    // The user, 2026-12-24: it may still build, a loading (held too) or its cheapest squad's price
    // in the bank with a slot free. A crew in its vehicle fights on.
    stays: team =>
      [...reinforce.list(), ...garage.living()].some(d => d.team === team) ||
      training.list(team).length > 0 ||
      shops[team].kinds.some((_, k) => training.price(team, k) <= bank[team]),
  });

  const { commandEnemy, spendEnemy, fresh } = createAi({
    room,
    squads,
    points: () => points,
    shops: () => shops,
    alive,
    bank,
    goingTo,
    training,
  });

  const { takeCover, settle } = createSettle({
    room,
    squads,
    points: () => points,
    alive,
    led: sq => leadOf(sq) !== undefined,
  });

  /** The match's end as it stands at its last tick: who won, why, each squad's survivors and kills. */
  const endNow = (): Result =>
    resultOf({
      winner: score.winner(),
      wiped: score.wiped(),
      byTime: room.ctf.winner(),
      seconds: played / TICK_HZ,
      // A squad bought whose dropship never landed is no squad lost.
      squads: squads().filter(sq => !sq.ids.every(id => benched().has(id))),
      kinds: kinds(),
      up: id => !dead.has(id) && !byId.get(id)?.state.down,
      kills: roll.kills,
      lost: roll.lost(),
      bought,
      vehicles: garage.account(),
    });

  const orders = createOrders({
    room,
    points: () => points,
    alive,
    takeCover,
    refresh,
  });
  const { landing, move, formation, hold, stop, cover, retreat, attack, stance } = orders;
  const order = createSeatOrders({
    orders,
    seats: () => seats,
    squads,
    byId: () => byId,
    sees,
    alive,
  });

  /** Seat `seat`'s hero played by hand (Tab, `on`) or by his squad's bot: his squad follows him. */
  const possess = (on: boolean, seat = side) => {
    const st = seats[seat];
    if (!st) {
      return;
    }
    st.possessed = on;
    reins(room, st);
    const hero = st.hero;
    if (!on && hero !== undefined) {
      // Back to the tactics view: his squad holds where it is until told otherwise.
      const sq = squads().find(s => s.ids.includes(hero));
      if (sq) {
        hold(sq);
      }
    }
    refresh();
  };

  return {
    setup,
    setupSeats,
    after,
    /** Seat `seat`'s hero's input while the tactics view is on: his squad's bot plays him. */
    heroIntent: (seat = side) => heroIntent(seats[seat]),
    landing,
    possess,
    order,
    /** The commander seats, by team (seats.ts). */
    seats: (): readonly Seat[] => seats,
    move,
    formation,
    stop,
    cover,
    retreat,
    attack,
    hold,
    stance,
    /** Seat `seat`'s click on a new squad of `type`, or its loading's `cancel` (training.ts): refused to the AI's. */
    recruit: (seat: number, type: number, pad = false, cancel = false) =>
      seats[seat]?.kind === 'human' &&
      (cancel ? training.cancel(seat, type) : training.click(seat, type, pad)),
    /** The squads lost this match, the first first (roll.ts). */
    lost: roll.lost,
    /** What a squad of `type` more costs `team` now (Infinity: no slot left). */
    squadPrice: training.price,
    /** `team`'s squads being loaded. */
    trainings: (team = side) => training.list(team),
    /** The vehicles, both sides' (vehicles/fleet.ts), or none on a map without motor pools. */
    fleet,
    /** Seat `seat`'s order to its vehicle `slot` (fleet.order()): refused to the AI's. */
    vehicleOrder: garage.order,
    /** Seat `seat`'s click on a vehicle of `kind`, or its loading's cancel, as recruit(). Its price: fleet.priceOf(). */
    buyVehicle: garage.click,
    /** `team`'s jeep being loaded. */
    vehicleLoading: (team = side) => garage.loading(team),
    /** The vehicles each side started with (kinds), by team. */
    garages: () => garages,
    /** The sides' last chances come this match, plane and squad, whatever the fog (vehicles/chance.ts). */
    chances: garage.chances,
    /** Each side's reinforcement points and what they earn a second. */
    bank: () => bank,
    income: (team: number) => incomeOf(team, points),
    /** The drops under way, and the seconds till each lands. */
    drops: () => reinforce.list().map(d => ({ ...d, left: (d.due - ticks) / TICK_HZ })),
    bought: () => bought,
    sees,
    /** Whether `team` holds a building that lends `b` (reinforce.ts ROLES): either flank, or B. */
    holds: (team: number, b: Bonus) => holds(points, team, b),
    onRadar,
    alive,
    /** The player's seat's team. */
    team: () => side,
    /** Seat `seat`'s hero (the player's by default). */
    hero: (seat = side) => seats[seat]?.hero,
    /** The seat whose hero is fighter `id`, if any. */
    seatOfHero,
    squads,
    /** Whether fighter `id` is in no squad: out of the match, to be left undrawn. */
    benched: (id: number) => benched().has(id),
    /** The squads each side started with (kinds), by team. */
    forces: () => forces,
    /** Each side's budget and kinds, by team. */
    shops: () => shops,
    /** The kind of squad `sq` (data.ts SquadKind). */
    kindOf,
    /** The times seat `seat`'s hero went down this match. */
    heroDowns: (seat = side) => seats[seat]?.downs ?? 0,
    /** Where seat `seat`'s hero stands (heroes.ts). */
    heroStatus: (seat = side) => heroStatus(seats[seat]),
    /** Seconds since seat `seat`'s last takeover (undefined: none this match). */
    sinceTakeover: (seat = side) => {
      const at = seats[seat]?.tookAt;
      return at === undefined ? undefined : (ticks - at) / TICK_HZ;
    },
    points: () => points,
    held: score.held,
    winner: score.winner,
    up: (sq: Squad) => sq.ids.filter(id => alive(id)).length,
    high,
    /** Each side's fighters up. */
    sides: score.sides,
    /** The match's end while the end screen shows, else undefined. */
    result: () => (over ? result : undefined),
    /** The match's end from seat `seat`'s side, its hero's downs with it, while the end screen shows. */
    end: (seat = side): TacticsResult | undefined =>
      over && result ? endOf(result, seat, seats[seat]?.downs ?? 0) : undefined,
    /** Seconds of the match so far. */
    seconds: () => played / TICK_HZ,
  };
};

export type Tactics = ReturnType<typeof createTactics>;
