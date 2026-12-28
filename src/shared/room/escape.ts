// The escape in the room (Rules.escape, escape/, docs/ESCAPE.md): the way out that wins, and the flight's
// reinforcements, in by the gates he does not see. The rest is the infiltration's (room/infiltration.ts).
import { ATTACKERS } from '../assassination/data';
import { flat } from '../bot/geometry';
import { GATE_NEAR, RESERVE, RESERVE_ALL, RESERVE_EVERY } from '../escape/data';
import { inZone } from '../escape/state';
import { STEP } from '../escape/types';
import { SHOULDERS } from '../infiltration/data';
import { eyeHeight } from '../physics';
import type { Room } from '../room';
import { KEY } from '../types';
import type { PlayerState } from '../types';
import { hidden } from '../world';
import type { Spawn } from '../world';
import { bodyOf } from './garrison';
import { repost } from './infiltration';
import type { Player } from './shared';

/** The gate nearest him of those out of his sight and not too near; undefined while he is by them all. */
const gateFor = (room: Room, gates: readonly Spawn[], man: PlayerState): Spawn | undefined => {
  const eyes = man.y + eyeHeight(man);
  const off = ([x, , z]: Spawn) => flat(man.x, man.z, x, z);
  return gates
    .filter(
      g =>
        off(g) >= GATE_NEAR &&
        hidden(room.world, [man.x, eyes, man.z], [g[0], g[1] + eyeHeight(man) - SHOULDERS, g[2]]),
    )
    .sort((a, b) => off(a) - off(b))[0];
};

/** One more reinforcement in, when one is due: RESERVE up at most, RESERVE_ALL in all, a fallen one's body first. */
const reinforce = (room: Room, man: Player): void => {
  const escape = room.ctf.escape!;
  if (escape.sent >= RESERVE_ALL || escape.ticks < escape.next) {
    return;
  }
  const late = () => room.players().filter(p => escape.late(p.info.id));
  const lying = late().find(p => p.state.down === 1);
  if (!lying && late().length >= RESERVE) {
    return;
  }
  const gate = gateFor(room, escape.state.def.gates, man.state);
  if (!gate) {
    return;
  }
  let p = lying;
  if (p) {
    const { shots, hits } = p.state;
    escape.station(gate, p.info.id);
    p.state = { ...room.place(p.info.id, p.info.team, [], room.kit(p)), shots, hits };
    repost(room, p);
  } else {
    escape.station(gate);
    escape.bodies++;
    // In at his post (station()), as any of the garrison.
    room.fill();
    p = late().at(-1);
    room.roster();
  }
  if (p) {
    escape.summon(p.info.id, bodyOf(man));
    escape.sent++;
    escape.next = escape.ticks + RESERVE_EVERY;
  }
};

/** The keys that are a move of his own: not the weapon's choice, which his page sends from behind its menu. */
const PLAYED =
  KEY.FORWARD |
  KEY.BACK |
  KEY.LEFT |
  KEY.RIGHT |
  KEY.JUMP |
  KEY.SPRINT |
  KEY.DASH |
  KEY.CROUCH |
  KEY.FIRE |
  KEY.SPECIAL |
  KEY.RELOAD |
  KEY.USE;

/** A person's step came in: the first with a move of his own starts the escape (2026-12-28). */
export const rouse = (room: Room, keys: number): void => {
  const { escape } = room.ctf;
  if (escape && keys & PLAYED) {
    escape.awake = true;
  }
};

/** Whether the escape waits for him to play, the garrison and its lamps standing still meanwhile. */
export const waits = (room: Room): boolean => !!room.ctf.escape && !room.ctf.escape.awake;

/** One tick of the escape, after the players' steps: who leaves, who comes in, and whether he is out. */
export const flee = (room: Room, players: readonly Player[]): void => {
  const { escape, hit } = room.ctf;
  if (!escape || room.ctf.over) {
    return;
  }
  if (players.filter(p => p.bot).length > escape.size) {
    // The last match's reinforcements.
    room.fill();
    room.roster();
  }
  const man = players.find(p => p.info.team === ATTACKERS);
  if (!man) {
    return;
  }
  if (man.state.down) {
    if (!escape.recalled) {
      escape.recalled = true;
      room
        .players()
        .filter(p => escape.late(p.info.id) && !p.state.down)
        .forEach(p => repost(room, p));
    }
    return;
  }
  if (escape.recalled) {
    escape.resume();
  }
  if (escape.state.step !== STEP.FLIGHT) {
    return;
  }
  if (inZone(escape.state.def.exit, man.state)) {
    // Won, as by the officer's down (assassination/).
    hit!.downs = room.rules.scoreLimit;
    return;
  }
  reinforce(room, man);
};
