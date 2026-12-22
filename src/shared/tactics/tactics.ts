// The tactics layer over the page's room (lot 1, 2026-12-19): the squads and their orders
// (Room.orders, src/shared/bot/order.ts), the control points and the 120 s count, no respawn, the
// enemy commander, and the hero driven by a bot of his squad while the tactics view is on. Run
// after each room tick (match.ts wraps Room.tick); no DOM.
//
// Two commander seats (multiplayer lot 2, 2026-12-21, seats.ts): seat t commands team t, its hero,
// requisition, bank and fog held by that index; the AI commander (ai.ts) plays each 'ai' seat. A
// room drives a seat through order() and possess(); solo is setup(), the player's seat human.
import { Bot } from '../bot/index';
import { TICK_HZ } from '../constants/core';
import type { Vec3 } from '../nav';
import type { Room } from '../room';
import { grant } from '../rank/index';
import { EV } from '../types';
import type { PlayerState } from '../types';
import {
  COMMAND_EVERY,
  COVER_EVERY,
  DEFAULT_FORCE,
  DROP_RANK,
  FOG_EVERY,
  HELD_DOWN,
  WIN_HOLD,
} from './data';
import type { Kinds } from './data';
import { SHOP } from './force';
import type { Force, Shop } from './force';
import { capture, defended, majority, pointsOf, winnerOf, wipedOf } from './points';
import type { Point } from './points';
import { endOf, resultOf } from './result';
import type { Result, TacticsResult } from './result';
import { createSettle } from './settle';
import { createAi } from './ai';
import { SKILL, createHeroes, reins } from './heroes';
import { seatOf } from './seats';
import type { Seat, SeatPlan } from './seats';
import { holdsHigh } from './height';
import { onRadar, seenBy } from './fog';
import { createDrops } from './drops';
import { createOrders, createSeatOrders } from './orders';
import { createRecruits } from './recruit';
import { createTraining } from './training';
import { ordersOf, squadsOf, staged } from './squads';
import { flanksOf, holds, incomeOf, landingOf } from './reinforce';
import type { Bonus } from './reinforce';
import type { Command, Squad } from './squads';
import { isCrew } from './vehicles/fleet';
import { createGarage } from './vehicles/garage';
import { enemyPick, leftWith, stocked } from './vehicles/shop';

/** Ticks between two refreshes of the fighters' orders (a follower's ring moves with the hero). */
const REFRESH = 15;

type Player = ReturnType<Room['players']>[number];

/**
 * What a match is played with (mount.ts, 2026-12-20), by side: the hero's (`mine`) and the enemy
 * commander's (`foe`). Each unset part is the demo's.
 */
export interface TacticsSetup {
  /** Each side's budget and kinds (SHOP: BUDGET over SQUAD_TYPES). */
  mine?: Shop;
  foe?: Shop;
  /** The enemy's force, by index into its kinds: drawn from `seed` in its shop when unset. */
  foeForce?: Force;
  /** The hero's side starts each match holding the point nearest its landing zone. */
  defend?: boolean;
  /**
   * The player's own body armed at this rank with all its weapons, as his ranked profile gives
   * (the conquest's offensive, 2026-12-20): his squads' fighters keep their kinds' loadouts.
   */
  heroRank?: number;
  /** The level the fighters of the side opposite the player's play at (0 to 7): the room's when unset. */
  foeSkill?: number;
}

/**
 * `seed` picks the enemy commander's force for the match (force.ts enemyForce()); each match
 * after the first, on the same page, draws the next.
 */
export const createTactics = (room: Room, map: string, seed = 0, o: TacticsSetup = {}) => {
  let squads: Squad[] = [];
  /** Each side's shop, by team: the hero's side's and the foe's once setup() knows his team. */
  let shops: Shop[] = [SHOP, SHOP];
  const kinds = (): Kinds[] => shops.map(sh => sh.kinds);
  /** The commander seats, by team (seats.ts): both the AI's until setup(). */
  let seats: Seat[] = [seatOf({ kind: 'ai' }), seatOf({ kind: 'ai' })];
  /** The player's seat: the setup's `mine` shop and `defend` are its; the default seat of the API. */
  let side = 0;
  /** Each side's requisition, by team, and the matches begun on the page (the enemy's pick moves on with them). */
  const forces: Force[] = [DEFAULT_FORCE, DEFAULT_FORCE];
  let matches = 0;
  /** The fighters of the room in no squad (a side's force is smaller than the room's): out of the match from the start. */
  let benched = new Set<number>();
  let points: Point[] = pointsOf(map, room.world);
  const held = [0, 0];
  let winner = -1;
  /** Each side's vehicles requisitioned (kinds), by team; none on a map without motor pools (vehicles/). */
  const garages: (readonly number[])[] = [[], []];
  /** Whether the match ends on a side wiped out (points.ts wipedOf()). */
  let wiped = false;
  const dead = new Set<number>();
  let ticks = 0;
  let over = false;
  let ready = false;
  /** Ticks of the match on, and each side's fighters up at the last tick. */
  let played = 0;
  let upNow = [0, 0];
  /** The match's end, from its last tick, while the end screen shows. */
  let result: Result | undefined;
  /** Each side's reinforcement points and the reinforcements each bought (the drops: drops.ts). */
  const bank = [0, 0];
  const bought = [0, 0];
  /** The enemies each side sees through the fog (fog.ts), looked at every FOG_EVERY seconds. */
  let fog: Set<number>[] = [new Set(), new Set()];
  const look = () => {
    const fighters = room.players().map(p => ({
      team: p.info.team,
      ...p.state,
      ...garage.over(p.info.id),
    }));
    fog = [0, 1].map(t => seenBy(room.world, t, fighters, radarsOf(t)));
  };
  /** The flank points `team` holds, each a radar (fog.ts onRadar(), the user's identical flanks). */
  const radarsOf = (team: number) => flanksOf(points, team).map(p => p.at);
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

  /** The commands whose squad has regrouped short of its point (squads.ts staged()). */
  const grouped = new WeakSet<Command>();

  /**
   * Fighter `p` armed with his squad's kind's loadout (its rank, DROP_RANK by default, and its
   * weapons), as dropped in (rank/index.ts grant()); one in no squad with his class's at DROP_RANK.
   */
  const armOne = (p: Player) => {
    if (!p.bot && o.heroRank !== undefined) {
      grant(p.state, { ...room.kit(p), rank: o.heroRank });
      return;
    }
    const sq = squads.find(q => q.ids.includes(p.info.id));
    const kind = sq && shops[sq.team].kinds[sq.type];
    grant(p.state, { ...room.kit(p), rank: kind?.rank ?? DROP_RANK }, kind?.weapons);
  };
  const arm = () => {
    for (const p of room.players()) {
      armOne(p);
    }
  };

  /** The fighters' orders afresh from their squads' commands. */
  const refresh = () => {
    room.orders.clear();
    fleet?.orders(room.orders);
    for (const sq of squads) {
      garage.chase(sq);
      const lead = leadOf(sq);
      const s: Squad =
        lead !== undefined
          ? { ...sq, command: { kind: 'follow', lead } }
          : { ...sq, command: staged(sq, alive, points, grouped) };
      // Every order lends the high-ground bonus (src/shared/bot/height/, lot 4).
      for (const [id, o] of ordersOf(room.world, s, alive, lead)) {
        room.orders.set(id, { ...o, high: true });
      }
    }
    lookHigh();
  };

  /** The squads most of whose fighters up hold the high ground over their enemy, at the last refresh. */
  let high = new Set<Squad>();
  const lookHigh = () => {
    const foeOf = (id: number) => botOf(id)?.view().foe ?? -1;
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
    if (o.defend) {
      defended(points, landingOf(room.world, side), side);
    }
    held.fill(0);
    for (const s of seats) {
      s.downs = 0;
      s.tookAt = undefined;
    }
    // The points the requisition left unspent are the bank at the drop.
    forces.forEach((force, t) => (bank[t] = leftWith(force, garages[t], shops[t])));
    bought.fill(0);
    reinforce.reset();
    training.reset();
    winner = -1;
    wiped = false;
    played = 0;
    result = undefined;
    dead.clear();
    goingTo.clear();
    squads = squadsOf(
      room.players().map(p => ({ id: p.info.id, team: p.info.team, state: p.state })),
      heroes(),
      forces,
      kinds(),
    );
    arm();
    bench();
    fleet?.reset(garages);
    refresh();
    look();
  };

  /** Everyone in no squad is out of the match, and stays down (the draw hides him, view.ts). */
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
      heroes(),
      forces,
      kinds(),
    );
    for (const sq of squads) {
      for (const id of sq.ids) {
        const p = room.players().find(q => q.info.id === id)!;
        p.info = { ...p.info, role: sq.role };
      }
    }
    fleet?.dress();
  };

  /**
   * The match restarted with seats `plans`, by team (a human's force, the AI's drawn: foeForce()),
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
      if (p.kind === 'human') {
        forces[t] = p.force ?? DEFAULT_FORCE;
        garages[t] = shops[t].vehicles ? (p.vehicles ?? []) : [];
      } else {
        requisition(t);
      }
    });
    matches++;
    dress();
    room.roster();
    room.restart(room.players());
    reset();
    ready = true;
  };

  /** The solo match: `heroId`'s seat human with `force`, the other the AI's. */
  const setup = (heroId: number, force: Force = DEFAULT_FORCE) => {
    const team = room.players().find(p => p.info.id === heroId)?.info.team === 1 ? 1 : 0;
    const me: SeatPlan = { kind: 'human', hero: heroId, force };
    const ai: SeatPlan = { kind: 'ai' };
    setupSeats(team === 0 ? [me, ai] : [ai, me], team);
  };

  /** An AI commander's force and vehicles for the next match: the setup's force, else drawn from the seed. */
  const requisition = (team: number) => {
    const { force, vehicles } = o.foeForce
      ? { force: o.foeForce, vehicles: [] }
      : enemyPick(seed + matches, shops[team], team);
    [forces[team], garages[team]] = [force, vehicles];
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
      // Each AI commander requisitions afresh for the new match.
      seats.forEach((st, t) => {
        if (st.kind === 'ai') {
          requisition(t);
        }
      });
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
    // Each hero's class, should his page's profile send another one (or a takeover give him one).
    for (const { hero } of seats) {
      const me = hero === undefined ? undefined : byId.get(hero);
      const role = squads.find(s => s.ids.includes(hero!))?.role;
      if (me && role !== undefined && me.info.role !== role) {
        me.info = { ...me.info, role };
        room.roster();
      }
    }
    // Seated crews take no point, and are no fighter up (the user, 2026-12-22).
    const foot = players.filter(p => !isCrew(p.info.id));
    const runners = foot.map(p => ({ team: p.info.team, ...p.state }));
    capture(points, runners, 1 / TICK_HZ);
    const m = majority(points);
    if (m >= 0) {
      held[m] = Math.min(WIN_HOLD, held[m] + 1 / TICK_HZ);
    }
    for (const t of [0, 1]) {
      bank[t] += incomeOf(t, points) / TICK_HZ;
    }
    landed.clear();
    training.step();
    land();
    fleet?.tick();
    upNow = [0, 1].map(t => foot.filter(p => p.info.team === t && !p.state.down).length);
    winner = winnerOf(held);
    const coming = [...reinforce.list(), ...training.running(), ...garage.living()];
    const out = winner < 0 ? wipedOf(upNow, coming) : [];
    wiped = out.length > 0;
    if (out.length === 1) {
      winner = 1 - out[0];
    }
    // The counts stay out of the room's score: each change of it is a 'capture' beat with its sound
    // on the client (play/beats.ts), one a second; the page's own bar shows them (board.ts). The
    // winner's score is set once, at WIN_HOLD (Rules.scoreLimit), and the room ends the match; both
    // sides' when they wiped each other out in the same tick, a draw.
    if (winner >= 0 || wiped) {
      const score = (t: number) => (winner < 0 || winner === t ? WIN_HOLD : 0);
      room.ctf.score = [score(0), score(1)];
    }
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
    squads: () => squads,
    points: () => points,
    shops: () => shops,
    alive,
    byId: () => byId,
    dead,
    benched: () => benched,
    landed,
    bank,
    bought,
    ticks: () => ticks,
    armOne,
    refresh,
  });
  const { missing, priceOf, buy, land } = reinforce;
  const field = { room, squads: () => squads, shops: () => shops, bank, send: reinforce.send };
  const training = createTraining({ ...field, ...createRecruits(field) });

  /** Whether `team` sees fighter `id`: its own, or an enemy out of the fog (fog.ts). */
  const sees = (team: number, id: number) => byId.get(id)?.info.team === team || fog[team].has(id);

  /** The vehicles (vehicles/, the user, 2026-12-22), on a map with motor pools alone. */
  const garage = createGarage({
    room,
    seats: () => seats,
    shops: () => shops,
    squads: () => squads,
    points: () => points,
    bank,
    sees,
    alive,
    byId: () => byId,
    dead,
    benched: () => benched,
    landed,
    ticks: () => ticks,
    armOne,
  });
  const { fleet, pilots } = garage;

  const { seatOfHero, leadOf, botOf, downed, heroStatus, takeOver, heroIntent } = createHeroes({
    room,
    seats: () => seats,
    squads: () => squads,
    alive,
    byId: () => byId,
    ticks: () => ticks,
    dead,
    swap: reinforce.swap,
    refresh,
    ready: () => ready,
  });

  const { commandEnemy, spendEnemy } = createAi({
    room,
    squads: () => squads,
    points: () => points,
    shops: () => shops,
    alive,
    bank,
    goingTo,
    missing,
    priceOf,
    buy,
  });

  const { takeCover, settle } = createSettle({
    room,
    squads: () => squads,
    points: () => points,
    alive,
    led: sq => leadOf(sq) !== undefined,
  });

  /** The match's end as it stands at its last tick: who won, why, each squad's survivors and kills. */
  const endNow = (): Result =>
    resultOf({
      winner,
      wiped,
      byTime: room.ctf.winner(),
      seconds: played / TICK_HZ,
      // A squad bought whose dropship never landed is no squad lost.
      squads: squads.filter(sq => !sq.ids.every(id => benched.has(id))),
      kinds: kinds(),
      up: id => !dead.has(id) && !byId.get(id)?.state.down,
      frags: new Map(room.ctf.tally().map(t => [t.id, t.frags])),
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
    squads: () => squads,
    byId: () => byId,
    sees,
    alive,
    buy,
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
      const sq = squads.find(s => s.ids.includes(hero));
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
    /** Reinforces `sq` (R; `pad`: Shift with R, on a flank its side holds, A or C). */
    buy: (sq: Squad, pad = false) => buy(sq, pad),
    /** Seat `seat`'s click on a new squad of `type`, or its loading's `cancel` (training.ts): refused to the AI's. */
    recruit: (seat: number, type: number, pad = false, cancel = false) =>
      seats[seat]?.kind === 'human' &&
      (cancel ? training.cancel(seat, type) : training.click(seat, type, pad)),
    /** `team`'s squads being loaded. */
    trainings: (team = side) => training.list(team),
    /** The vehicles, both sides' (vehicles/fleet.ts), or none on a map without motor pools. */
    fleet,
    /** Seat `seat`'s order to its vehicle `slot` (fleet.order()): refused to the AI's. */
    vehicleOrder: garage.order,
    /** Buys seat `seat` a vehicle of `kind` from its bank: whether it was bought. Its price: fleet.priceOf(). */
    buyVehicle: garage.buy,
    /** Each side's vehicles requisitioned (kinds), by team. */
    garages: () => garages,
    /** What reinforcing `sq` costs now (Infinity: nothing to buy, or a drop under way). */
    priceOf,
    /** Each side's reinforcement points and what they earn a second. */
    bank: () => bank,
    income: (team: number) => incomeOf(team, points),
    /** The drops under way, and the seconds till each lands. */
    drops: () => reinforce.list().map(d => ({ ...d, left: (d.due - ticks) / TICK_HZ })),
    bought: () => bought,
    sees,
    /** Whether `team` holds a building that lends `b` (reinforce.ts ROLES): either flank, or B. */
    holds: (team: number, b: Bonus) => holds(points, team, b),
    /** Whether `at` lies under the radar of a flank `team` holds (fog.ts onRadar()). */
    onRadar: (team: number, at: Vec3) => onRadar(radarsOf(team), { x: at[0], z: at[2] }),
    alive,
    /** The player's seat's team. */
    team: () => side,
    /** Seat `seat`'s hero (the player's by default). */
    hero: (seat = side) => seats[seat]?.hero,
    /** The seat whose hero is fighter `id`, if any. */
    seatOfHero,
    squads: () => squads,
    /** Whether fighter `id` is in no squad: out of the match, to be left undrawn. */
    benched: (id: number) => benched.has(id),
    /** Each side's requisition, by team. */
    forces: () => forces,
    /** Each side's budget and kinds, by team. */
    shops: () => shops,
    /** The kind of squad `sq` (data.ts SquadKind). */
    kindOf: (sq: Squad) => shops[sq.team].kinds[sq.type],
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
    held: () => held,
    winner: () => winner,
    up: (sq: Squad) => sq.ids.filter(id => alive(id)).length,
    /** Whether most of `sq`'s fighters up hold the high ground over their enemy (height.ts). */
    high: (sq: Squad) => high.has(sq),
    /** Each side's fighters up. */
    sides: () => upNow,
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
