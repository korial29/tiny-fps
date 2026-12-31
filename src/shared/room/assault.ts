// The landing in the room (assault/): the attackers boarded in barge waves and carried to the shore,
// a dead attacker waiting for the next wave, the defenders sent to the rear and back there
// DEFEND_DOWN seconds after a down (DEFEND_LATE at the summit). Assault (assault/match.ts) and
// assault/back.ts keep the rules; this moves the bodies by them.
import { DOWN_TICKS } from '../constants/guns';
import { RUN_TICKS, stand } from '../assault';
import { restTicks } from '../assault/back';
import { aboardAt, carry, sail } from '../assault/barge';
import { runOf } from '../assault/lanes';
import { SLOTS } from '../assault/data';
import { drawSeat } from '../assault/rear';
import type { Seat } from '../assault/types';
import type { Assault } from '../assault/match';
import { respawn } from '../physics';
import { norm } from '../physics/maths';
import { MODE } from '../types';
import type { Input } from '../types';
import type { Room } from '../room';
import { NO_ACK } from './shared';
import type { Player } from './shared';
import { sailOn } from './barges';
import { tend } from './gun';
import { shell } from './shells';
import { cutByWire } from './wire';

/**
 * Puts `p` on his feet, kit whole, at a seat of the rear drawn for him (drawSeat()), still: off his
 * last one and off `bodies`, the living he may find there.
 */
const toRear = (
  room: Room,
  a: Assault,
  p: Player,
  fresh: boolean,
  bodies: readonly Player[],
): void => {
  if (fresh) {
    respawn(p.state, room.world, p.info.team, room.kit(p));
  }
  const id = p.info.id;
  const up = bodies.filter(q => q !== p && !q.state.down).map(q => q.state);
  const was = a.seats.get(id);
  const k = drawSeat(a.def.rear, up, a.seed, a.game, a.round, id, was);
  a.seats.set(id, { n: (was?.n ?? 0) + 1, last: k });
  toSeat(room, p, a.def.rear[k]);
};

/** Puts `p` at `seat`, still, on the ground. */
const toSeat = (room: Room, p: Player, [x, y, z, yaw]: Seat): void => {
  Object.assign(p.state, {
    x: Math.fround(x),
    y: Math.fround(y),
    z: Math.fround(z),
    yaw: Math.fround(norm(yaw)),
    vx: 0,
    vy: 0,
    vz: 0,
    mode: MODE.GROUND,
  });
  room.ctf.place(p.info.id, p.state);
};

/** The slots no one rides of the barges running in, or of those setting out now (`first`): [lane, slot]. */
const freeSlots = (a: Assault, first: boolean): [number, number][] => {
  const taken = new Set([...a.aboard.values()].map(([k, s]) => k * SLOTS.length + s));
  return a.lanes.flatMap((l, k) => {
    const ticks = runOf(l, a.t) ?? RUN_TICKS;
    return ticks >= (first ? 1 : RUN_TICKS)
      ? []
      : SLOTS.flatMap((_, s): [number, number][] =>
          taken.has(k * SLOTS.length + s) ? [] : [[k, s]],
        );
  });
};

/** Boards `p` on a free slot, kit whole, of the barges setting out now (`first`) or of any running in; false when they are full. */
const board = (room: Room, a: Assault, p: Player, first: boolean): boolean => {
  const free = freeSlots(a, first)[0];
  if (!free) {
    return false;
  }
  respawn(p.state, room.world, p.info.team, room.kit(p));
  const [lane, slot] = free;
  stand(p.state, a.def.barges[lane], slot, a.t - a.lanes[lane].start);
  a.aboard.set(p.info.id, free);
  room.ctf.place(p.info.id, p.state);
  return true;
};

/**
 * Whether the match's first barges, everyone aboard, wait at sea for a first person in play: the room stands still meanwhile
 * (Room.held). A page joins before it loads its scene, and on this map sends its first input once its loading bar is over
 * (client/play/frame/simulate.ts): half the crossing went by under it, and the leader was silent (the user, 2026-12-31). Assault.wait
 * ticks at most; not without a person in the room, nor in a room ticked by hand (the tests).
 */
export const waits = (room: Room, players: readonly Player[]): boolean => {
  const a = room.ctf.assault;
  if (!a?.wait || a.t !== 0 || a.round > 1 || !room.halt) {
    return false;
  }
  const people = players.filter(p => !p.bot);
  if (!people.length || people.some(p => p.ack !== NO_ACK)) {
    a.wait = 0;
    return false;
  }
  a.wait--;
  return true;
};

/**
 * One tick of the landing, before the match's (Ctf.tick): the rules' tick over the living (Assault),
 * then the bodies. At a round's tick 0 every attacker boards and every defender goes to the rear,
 * kit whole; at each wave the attackers down board, all round (until 2026-12-22 they came back at a
 * fallen bunker, past the beach); the barges carry their riders until they ground; an attacker down
 * waits for the next wave, a defender DEFEND_DOWN seconds (DEFEND_LATE once the summit is unlocked).
 * Nothing outside this mode, nor once the match is over.
 */
export const land = (room: Room, players: readonly Player[]): void => {
  // The bunkers' guns: who is off them, and the cooling of those nobody holds (room/gun.ts).
  tend(room, players);
  const a = room.ctf.assault;
  if (!a || room.ctf.over) {
    return;
  }
  const was = a.t;
  const done = a.tick(
    players.filter(p => !p.state.down).map(p => ({ team: p.info.team, state: p.state })),
  );
  if (done === 'done') {
    return;
  }
  // The shells on the beach, after the bunkers' count: a fall this tick stops them (room/shells.ts).
  shell(room, a, players);
  cutByWire(room, players);
  // The barges go on, with whoever is over their decks; a slot is free again once its rider is down,
  // over the side or, grounded, on his way out.
  if (a.t === was + 1) {
    players.forEach(p => carry(room.world, a.lanes, p.state, was));
  }
  const sailed = sailOn(a, players);
  const running = a.lanes.some(l => (runOf(l, a.t) ?? RUN_TICKS) < RUN_TICKS);
  const riding = new Set(
    players
      .filter(p => p.info.team === a.attack && aboardAt(a.def, a.lanes, p.state, a.t))
      .map(p => p.info.id),
  );
  for (const id of [...a.aboard.keys()]) {
    if (!riding.has(id)) {
      a.aboard.delete(id);
    }
  }
  // Join order: the same boarding on every run.
  const sorted = [...players].sort((p, q) => p.info.id - q.info.id);
  // The defenders put at the rear this tick: at a round's start the others have yet to be moved.
  const placed: Player[] = [];
  for (const p of sorted) {
    const id = p.info.id;
    const start = a.t === 0 || !a.seen.has(id);
    if (p.info.team === a.attack) {
      if (a.aboard.has(id)) {
        continue;
      }
      // Barges set out: the round's start boards everyone, a later wave the dead and the newcomers.
      const due = sailed && (start || p.state.down > 0);
      // A newcomer boards the barges on their way, if a slot is free.
      const late = start && running;
      if ((due || late) && board(room, a, p, !late)) {
        a.seen.add(id);
      } else if (start) {
        // No slot, or the barges have grounded: he waits for the next wave, as the dead do.
        a.seen.add(id);
        a.owed ||= due;
        p.state.down = DOWN_TICKS;
      } else if (p.state.down) {
        // Short of a slot, a lane still held to thank: on the next one freed.
        a.owed ||= due;
        p.state.down = DOWN_TICKS;
      }
    } else if (start) {
      a.seen.add(id);
      toRear(room, a, p, a.t === 0, a.t === 0 ? placed : players);
      placed.push(p);
    } else if (p.state.down) {
      // A defender lies DEFEND_DOWN in all, DEFEND_LATE once the summit is unlocked: his own count
      // (DOWN_TICKS, which the landing stops at 1: gun.ts step()) waits until the rest is over.
      const left = a.rest.get(id) ?? restTicks(a.locked()) - DOWN_TICKS + 1;
      if (left > 0) {
        p.state.down = DOWN_TICKS;
      }
      a.rest.set(id, Math.max(0, left - 1));
    } else {
      a.rest.delete(id);
    }
  }
};

/**
 * Player `p`'s input, while a barge carries him: his step on its deck (sail()), and true; false when
 * he is ashore, on a barge aground or in the water, and the input is his step's in the map.
 */
export const aboard = (room: Room, p: Player, input: Input): boolean => {
  const a = room.ctf.assault;
  if (!a) {
    return false;
  }
  const on = aboardAt(a.def, a.lanes, p.state, a.t);
  if (!on) {
    return false;
  }
  const others = room.players().map(q => q.state);
  sail(p.state, input, room.world, on, others, on.ticks, room.kit(p));
  return true;
};

/**
 * Player `p` was put back at a spawn (EV.RESPAWN): a defender comes back at the rear; an attacker,
 * up from a fall into the void, lies down again and waits for the next wave.
 */
export const reland = (room: Room, p: Player): void => {
  const a = room.ctf.assault;
  if (!a || room.ctf.over) {
    return;
  }
  if (p.info.team === a.attack) {
    p.state.down = DOWN_TICKS;
  } else {
    toRear(room, a, p, false, room.players());
  }
};
