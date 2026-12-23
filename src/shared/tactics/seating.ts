// The two commander seats of a tactics match shared over a server (multiplayer lot 6, 2026-12-21):
// who takes a seat, and what happens when he leaves. No DOM, no Node API: src/server/tactics.ts
// feeds it the sockets.
//
// - A person who joins takes the first seat no human holds (red, then blue): the seat of the team
//   he joins. A third one is refused ({ t: 'full', why: SEATS_TAKEN }); spectators and fighters
//   who are not commanders are a later lot's.
// - He takes a bot's body on his team in place (same id, same spot, same squad), so the room's
//   count and the squads do not change: the room's own join only fills an empty room.
// - A commander who leaves leaves his body on the field, a bot of his squad, and his seat to the
//   AI commander, who plays on mid-match. Whoever joins next takes that seat back, in the body the
//   last commander left when it is still a bot there: there are no accounts to tell who it was.
// - While the requisition holds the room, the match starts once every human seat is ready (an AI
//   seat is at once: hook.ts), or `wait` seconds after the first seat was taken (READY_WAIT), a
//   seat not ready by then deploying DEFAULT_FORCE.
import { Bot } from '../bot/index';
import { INPUT_BURST } from '../constants/core';
import type { ClientText } from '../protocol/text';
import { cleanName, unique } from '../room/shared';
import type { Player } from '../room/shared';
import type { Conn } from '../types';
import { READY_WAIT } from './data';
import { SKILL, reins } from './heroes';
import type { Match } from './match';
import type { SeatPlan } from './seats';
import { isCrew } from './vehicles/fleet';

/** Why a third person is refused (ServerText 'full'). */
export const SEATS_TAKEN = 'Both commander seats are taken';

type Join = Extract<ClientText, { t: 'join' }>;

export const createSeating = (m: Match, wait = READY_WAIT) => {
  const { room, tactics: t, hook } = m;
  /** Each seat's last commander's body: the one whoever takes the seat back is given. */
  const last: (number | undefined)[] = [undefined, undefined];
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Seat `seat` given to `hero`, or (undefined) to the AI commander. */
  const give = (seat: number, hero: number | undefined) => {
    if (room.held) {
      // Before the drop: the seats set up afresh, the requisition of this one forgotten.
      const plans = t
        .seats()
        .map((s, k): SeatPlan =>
          k === seat
            ? hero === undefined
              ? { kind: 'ai' }
              : { kind: 'human', hero }
            : s.kind === 'human'
              ? { kind: 'human', ...(s.hero === undefined ? {} : { hero: s.hero }) }
              : { kind: 'ai' },
        ) as [SeatPlan, SeatPlan];
      t.setupSeats(plans);
      hook.unready(seat);
    } else {
      // Mid-match: the seat changes hands, the match goes on.
      const s = t.seats()[seat];
      if (hero === undefined) {
        Object.assign(s, { kind: 'ai', possessed: false });
        delete s.hero;
        delete s.bot;
      } else {
        Object.assign(s, { kind: 'human', hero, bot: new Bot(hero, SKILL), possessed: false });
        reins(room, s);
      }
    }
    room.roster();
  };

  /** Bot `p`'s body played from `conn` by the person who joined with `msg`. */
  const adopt = (conn: Conn, p: Player, msg: Join) => {
    room.peers.delete(p.conn);
    room.peers.set(conn, p);
    p.conn = conn;
    delete p.bot;
    delete p.watch;
    const taken = room.players().flatMap(q => (q === p ? [] : [q.info.name]));
    const info = { ...p.info, name: unique(cleanName(msg.name) || `Player ${p.info.id}`, taken) };
    delete info.bot;
    p.info = info;
    p.bank = INPUT_BURST;
    p.ack = 0xffff;
  };

  /** The body a person taking seat `seat` is given: its last commander's, else a fighter of a squad up, else any bot. */
  const bodyFor = (seat: number): Player | undefined => {
    const bots = room.players().filter(p => p.bot && p.info.team === seat && !isCrew(p.info.id));
    const inSquad = new Set(t.squads().flatMap(sq => sq.ids));
    return (
      bots.find(p => p.info.id === last[seat]) ??
      bots.find(p => inSquad.has(p.info.id) && !p.state.down) ??
      bots.at(-1)
    );
  };

  return {
    /** Person `conn` joins with `msg`: seated, or refused when both seats have a commander. */
    join(conn: Conn, msg: Join): void {
      const seat = t.seats().findIndex(s => s.kind === 'ai');
      if (seat < 0) {
        conn.send(JSON.stringify({ t: 'full', why: SEATS_TAKEN }));
        return;
      }
      const body = bodyFor(seat);
      let me: Player | null | undefined;
      if (body) {
        adopt(conn, body, msg);
        me = body;
      } else {
        // An empty room: its own join fills it with bots (Rules.bots: ALL), him on red.
        room.join(conn, msg.name, msg);
        me = room.peers.get(conn);
      }
      if (!me) {
        return;
      }
      last[me.info.team] = me.info.id;
      if (room.held && !timer) {
        timer = setTimeout(() => hook.lapse(), wait * 1000);
        hook.countdown(wait);
      }
      // The roster of the seat's change tells the wait, its countdown set first.
      give(me.info.team, me.info.id);
    },
    /** Person `conn` left: his body stays on, a bot's, and his seat goes to the AI commander. */
    leave(conn: Conn): void {
      const p = room.peers.get(conn);
      if (!p) {
        room.disconnect(conn);
        return;
      }
      const seat = hook.seat(p.info.id);
      const bot: Conn = { send: () => undefined };
      room.peers.delete(conn);
      room.peers.set(bot, p);
      p.conn = bot;
      p.bot = new Bot(p.info.id, room.rules.botSkill);
      // His inputs continue the bot's: the room acks the bot's seq as it did his.
      p.seq = p.ack;
      delete p.driven;
      delete p.watch;
      p.info = { ...p.info, bot: true };
      if (seat === undefined) {
        room.roster();
      } else {
        give(seat, undefined);
      }
    },
    /** The requisition's timer stopped (the room is going). */
    stop(): void {
      clearTimeout(timer);
    },
  };
};

export type Seating = ReturnType<typeof createSeating>;
