// A tactics room on the server (multiplayer lot 6, 2026-12-21): the match of Rules.tactics
// (tactics/match.ts createMatch()) in place of a plain Room, its two commander seats taken by the
// people who join (tactics/seating.ts).
import { generated, routed } from '../shared/gen/index';
import { openOf } from '../shared/gen/open';
import { register } from '../shared/gen/registry';
import { parseText } from '../shared/protocol/text';
import type { ClientText, ServerText } from '../shared/protocol/text';
import { createMatch } from '../shared/tactics/match';
import type { Match } from '../shared/tactics/match';
import { OTHER_WORLD, drawSeed, printOf } from '../shared/tactics/open';
import { createSeating } from '../shared/tactics/seating';
import type { Conn, Rules } from '../shared/types';

// The open maps (Rules.tactics.open) are drawn here as the pages draw them: the server has no lazy
// chunk to wait for.
register(generated, routed, openOf);

/**
 * Why a person who joins once the match has ended is refused: the room would replay its map, and a
 * new match draws a new one (the user, 2026-12-23). The commanders' pages leave after the end screen.
 */
export const MATCH_OVER = 'This match is over: create a new one';

export interface TacticsRoom {
  match: Match;
  /** A page connected: it is told the map played, to draw it before it joins (ServerText 'world'). */
  greet(conn: Conn): void;
  /** A text or binary frame from `conn`: a person's join seats him, the rest goes to the room. */
  receive(conn: Conn, data: string | ArrayBuffer): void;
  /** `conn` closed: his seat to the AI commander, his body to a bot. */
  leave(conn: Conn): void;
  /** The match stopped for good. */
  stop(): void;
}

/** The match of `rules` started, held till its commanders are ready; `wait` the seconds it waits for its commanders. */
export const tacticsRoom = (rules: NonNullable<Rules['tactics']>, wait?: number): TacticsRoom => {
  const open = drawSeed(rules.map, rules.open);
  const match = createMatch({ map: rules.map, seed: rules.seed, open });
  const print = printOf(match.def);
  const world = JSON.stringify({
    t: 'world',
    map: match.map,
    open,
    print,
  } satisfies ServerText);
  const refuse = (conn: Conn, why: string) =>
    conn.send(JSON.stringify({ t: 'full', why } satisfies ServerText));
  let over = false;
  match.on('end', () => (over = true));
  const seating = createSeating(match, wait);
  match.start();
  const { room } = match;
  return {
    match,
    greet: conn => conn.send(world),
    receive(conn, data) {
      if (typeof data === 'string' && room.peers.get(conn) === null) {
        const msg = parseText<ClientText>(data);
        if (msg?.t !== 'join') {
          return;
        }
        if (msg.world !== print) {
          // A page from before the open maps, or that drew another one: it would play on its own world.
          refuse(conn, OTHER_WORLD);
        } else if (over) {
          refuse(conn, MATCH_OVER);
        } else {
          seating.join(conn, msg);
        }
        return;
      }
      room.receive(conn, data);
    },
    leave: conn => seating.leave(conn),
    stop() {
      seating.stop();
      match.destroy();
    },
  };
};
