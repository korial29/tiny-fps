// Assassination's officer in the room (assassination/): chosen at a round's start among the
// defenders, kept until the round ends, chosen again when he leaves. His health at most is his
// officer's kit's (Room.kit()); the roster names him to everyone.
import { officerKit } from '../assassination';
import type { Room } from '../room';
import type { Player } from './shared';

/** Keeps or chooses the officer among `players`, once a tick; a new one comes in at his officer's health. */
export const appoint = (room: Room, players: readonly Player[]): void => {
  const hit = room.ctf.hit;
  if (
    !hit ||
    // The escape has none.
    room.ctf.escape ||
    !hit.appoint(
      players.map(p => ({ id: p.info.id, team: p.info.team, bot: !!p.bot, since: p.since })),
    )
  ) {
    return;
  }
  const officer = players.find(p => p.info.id === hit.officer);
  if (officer && !officer.state.down) {
    officer.state.hp = officerKit(room.fierce(officer)).hp;
  }
  room.roster();
};
