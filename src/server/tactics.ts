// A tactics room on the server (multiplayer lot 6, 2026-12-21): the match of Rules.tactics
// (tactics/match.ts createMatch()) in place of a plain Room, its two commander seats taken by the
// people who join (tactics/seating.ts).
import { generated, routed } from '../shared/gen/index';
import { register } from '../shared/gen/registry';
import { parseText } from '../shared/protocol/text';
import type { ClientText } from '../shared/protocol/text';
import { createMatch } from '../shared/tactics/match';
import type { Match } from '../shared/tactics/match';
import { createSeating } from '../shared/tactics/seating';
import type { Conn, Rules } from '../shared/types';

// The generated variants (Rules.tactics.mapSeed) are drawn here as the clients draw them: the
// server has no lazy chunk to wait for.
register(generated, routed);

export interface TacticsRoom {
  match: Match;
  /** A text or binary frame from `conn`: a person's join seats him, the rest goes to the room. */
  receive(conn: Conn, data: string | ArrayBuffer): void;
  /** `conn` closed: his seat to the AI commander, his body to a bot. */
  leave(conn: Conn): void;
  /** The match stopped for good. */
  stop(): void;
}

/** The match of `rules` started, held at its requisition; `wait` the seconds it waits for its commanders. */
export const tacticsRoom = (rules: NonNullable<Rules['tactics']>, wait?: number): TacticsRoom => {
  const match = createMatch({
    map: rules.map,
    seed: rules.seed,
    ...(rules.mapSeed === undefined ? {} : { mapSeed: rules.mapSeed }),
  });
  const seating = createSeating(match, wait);
  match.start();
  const { room } = match;
  return {
    match,
    receive(conn, data) {
      if (typeof data === 'string' && room.peers.get(conn) === null) {
        const msg = parseText<ClientText>(data);
        if (msg?.t === 'join') {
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
