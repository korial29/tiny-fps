// The landing in the room (assault/): the attackers boarded in barge waves and carried to the shore,
// a dead attacker waiting for the next wave (back at a fallen bunker once one fell), the defenders
// sent to the rear and back there DEFEND_DOWN seconds after a down (DEFEND_LATE at the summit). Assault (assault/match.ts) keeps the rules; this moves the bodies by them.
import { TICK_HZ } from '../constants/core';
import { DOWN_TICKS } from '../constants/guns';
import { RUN_TICKS, WAVE_TICKS, stand } from '../assault';
import { aboardAt, carry, sail } from '../assault/barge';
import { runOf } from '../assault/lanes';
import { DEFEND_DOWN, DEFEND_LATE, SLOTS } from '../assault/data';
import { drawSeat } from '../assault/rear';
import type { Seat } from '../assault/types';
import type { Assault } from '../assault/match';
import { respawn } from '../physics';
import { norm } from '../physics/maths';
import { MODE } from '../types';
import type { Input } from '../types';
import type { Room } from '../room';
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

/**
 * The forward spawn of this wave (BunkerDef.forward): a fallen bunker's seats, the fallen taken in
 * turn wave after wave when both fell; none while every bunker holds.
 */
const forwardOf = (a: Assault): Seat[] | undefined => {
  const fallen = a.def.bunkers.filter((_, k) => a.fallen[k]);
  return fallen.length ? fallen[Math.floor(a.t / WAVE_TICKS) % fallen.length].forward : undefined;
};

/** Brings `p` back at the `n`th seat of `seats`, kit whole. */
const forward = (room: Room, p: Player, seats: readonly Seat[], n: number): void => {
  respawn(p.state, room.world, p.info.team, room.kit(p));
  toSeat(room, p, seats[n % seats.length]);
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
 * One tick of the landing, before the match's (Ctf.tick): the rules' tick over the living (Assault),
 * then the bodies. At a round's tick 0 every attacker boards and every defender goes to the rear,
 * kit whole; at each wave the attackers down board, or come back at a fallen bunker's forward spawn
 * (forwardOf()); the barges carry their riders until they ground; an attacker down waits for the
 * next wave, a defender DEFEND_DOWN seconds (DEFEND_LATE once the summit is unlocked). Nothing outside
 * this mode, nor once the match is over.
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
  const wave = a.t % WAVE_TICKS === 0;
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
  const ahead = a.t > 0 ? forwardOf(a) : undefined;
  let seated = 0;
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
      const due = (ahead ? wave : sailed) && (start || p.state.down > 0);
      // A newcomer boards the barges on their way, if a slot is free.
      const late = start && running && !ahead;
      if (due && ahead) {
        // A bunker fell: the wave comes back at its forward spawn, not in the barges.
        a.seen.add(id);
        forward(room, p, ahead, seated++);
      } else if ((due || late) && board(room, a, p, !late)) {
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
      const lie = a.locked() ? DEFEND_DOWN : DEFEND_LATE;
      const left = a.rest.get(id) ?? lie * TICK_HZ - DOWN_TICKS + 1;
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
