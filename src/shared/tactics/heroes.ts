// Each seat's hero (moved out of tactics.ts in multiplayer lot 2, 2026-12-21): where he stands, his
// takeover of a fighter of his army once down (takeover.ts), and his squad's bot that plays him
// while his commander looks through the tactics view. The seats and the squads are tactics.ts's,
// handed in. No DOM.
import { Bot } from '../bot/index';
import type { Intent } from '../bot/index';
import { TICK_HZ } from '../constants/core';
import type { Room } from '../room';
import type { PlayerState } from '../types';
import { DEATH_VIEW } from './data';
import { heroSight } from './hero';
import type { Seat } from './seats';
import type { Squad } from './squads';
import { heirOf, swapBodies } from './takeover';

/** The hero's bot's skill (the room's bots play at 4 on this page). */
export const SKILL = 4;

type Player = ReturnType<Room['players']>[number];

/**
 * Seat `seat`'s hero played by hand (Tab, Seat.possessed) or by his squad's bot, as the room reads
 * his page's inputs (Player.driven, multiplayer lot 5): only while possessed.
 */
export const reins = (room: Room, seat: Seat): void => {
  const me =
    seat.hero === undefined ? undefined : room.players().find(p => p.info.id === seat.hero);
  if (me) {
    me.driven = seat.possessed;
  }
};

/** Where a hero stands (createHeroes().heroStatus()). */
export type HeroStatus = 'up' | 'dying' | 'down' | 'none';

export const createHeroes = (o: {
  room: Room;
  seats: () => readonly Seat[];
  squads: () => Squad[];
  alive: (id: number) => PlayerState | undefined;
  byId: () => ReadonlyMap<number, Player>;
  ticks: () => number;
  /** The fighters out of the match: a takeover moves the hero's place in it to his heir's. */
  dead: Set<number>;
  /** The drops, the bench and the roll told of a takeover (tactics.ts). */
  swap: (a: number, b: number) => void;
  refresh: () => void;
  /** Whether the match is under way (setup() done). */
  ready: () => boolean;
}) => {
  const { alive, dead } = o;

  /** The seat whose hero is fighter `id`, if any. */
  const seatOfHero = (id: number): Seat | undefined => o.seats().find(s => s.hero === id);

  /** The hero who leads `sq` by hand (his seat's Tab), else undefined. */
  const leadOf = (sq: Squad): number | undefined => {
    const s = o.seats().find(q => q.possessed && q.hero !== undefined && sq.ids.includes(q.hero));
    return s?.hero;
  };

  /** The bot that plays fighter `id`: his seat's while he is a hero not played by hand, else the room's. */
  const botOf = (id: number): Bot | undefined => {
    const s = seatOfHero(id);
    return s && !s.possessed ? s.bot : o.byId().get(id)?.bot;
  };

  /** Fighter `id` just went down: a hero's down is counted. */
  const downed = (id: number) => {
    const s = seatOfHero(id);
    if (s && !dead.has(id)) {
      s.downs++;
      s.downAt = o.ticks();
    }
  };

  /**
   * Where seat `seat`'s hero stands: up; down within the death view ('dying'); down past it with
   * a fighter of his army up to take over ('down', done at the next tick out of his eyes); or none
   * up. A seat without a hero: 'up'.
   */
  const heroStatus = (seat: Seat | undefined): HeroStatus => {
    const hero = seat?.hero;
    const me = hero === undefined ? undefined : o.byId().get(hero);
    if (!seat || hero === undefined || !me || alive(hero)) {
      return 'up';
    }
    if (o.ticks() - seat.downAt < DEATH_VIEW * TICK_HZ) {
      return 'dying';
    }
    return heirOf(o.squads(), hero, me.info.team, alive, me.state) === undefined ? 'none' : 'down';
  };

  /** Seat `seat`'s hero takes over his heir's body (takeover.ts); the fighter lies where he fell. */
  const takeOver = (seat: Seat) => {
    const hero = seat.hero!;
    const me = o.byId().get(hero)!;
    const heir = heirOf(o.squads(), hero, me.info.team, alive, me.state);
    const p = heir === undefined ? undefined : o.byId().get(heir);
    if (!p) {
      return;
    }
    swapBodies(me, p, o.squads());
    o.swap(hero, p.info.id);
    dead.delete(hero);
    dead.add(p.info.id);
    seat.bot = new Bot(hero, SKILL);
    seat.tookAt = o.ticks();
    o.room.roster();
    o.refresh();
  };

  /** Seat `seat`'s hero's input while the tactics view is on: his squad's bot plays him. */
  const heroIntent = (seat: Seat | undefined): Intent | undefined => {
    const hero = seat?.hero;
    if (!o.ready() || !seat || seat.possessed || hero === undefined || !seat.bot) {
      return undefined;
    }
    if (o.room.ctf.over) {
      return undefined;
    }
    const me = o.byId().get(hero);
    return me ? seat.bot.think(heroSight(o.room, me, o.byId().values())) : undefined;
  };

  return { seatOfHero, leadOf, botOf, downed, heroStatus, takeOver, heroIntent };
};
