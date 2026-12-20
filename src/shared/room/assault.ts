// The landing in the room (assault/): the attackers boarded in barge waves and carried to the shore,
// a dead attacker waiting for the next wave (back at a fallen bunker once one fell), the defenders
// sent to the rear and back there DEFEND_DOWN seconds after a down (DEFEND_LATE at the summit). Assault (assault/match.ts) keeps the rules; this moves the bodies by them.
import { TICK_HZ } from '../constants/core';
import { DOWN_TICKS } from '../constants/guns';
import { RUN_TICKS, WAVE_TICKS, carry, phaseOf } from '../assault';
import { DEFEND_DOWN, DEFEND_LATE, SLOTS } from '../assault/data';
import type { Seat } from '../assault/types';
import type { Assault } from '../assault/match';
import { respawn } from '../physics';
import { norm } from '../physics/maths';
import { MODE } from '../types';
import type { Input } from '../types';
import type { Room } from '../room';
import type { Player } from './shared';
import { tend } from './gun';
import { shell } from './shells';

/** Puts `p` on his feet, kit whole, at a seat of the rear, still. */
const toRear = (room: Room, a: Assault, p: Player, fresh: boolean): void => {
  if (fresh) {
    respawn(p.state, room.world, p.info.team, room.kit(p));
  }
  const rear = a.def.rear;
  toSeat(room, p, rear[p.info.id % rear.length]);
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

/** The slots of this wave no one rides, barge by barge: [lane, slot]. */
const freeSlots = (a: Assault): [number, number][] => {
  const taken = new Set([...a.aboard.values()].map(([k, s]) => k * SLOTS.length + s));
  return a.def.barges.flatMap((_, k) =>
    SLOTS.flatMap((_, s): [number, number][] => (taken.has(k * SLOTS.length + s) ? [] : [[k, s]])),
  );
};

/** Boards `p` on a free slot, kit whole, `ticks` into the run; false when the barges are full. */
const board = (room: Room, a: Assault, p: Player, ticks: number): boolean => {
  const free = freeSlots(a)[0];
  if (!free) {
    return false;
  }
  respawn(p.state, room.world, p.info.team, room.kit(p));
  const [lane, slot] = free;
  carry(p.state, undefined, a.def.barges[lane], slot, ticks);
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
  const done = a.tick(
    players.filter(p => !p.state.down).map(p => ({ team: p.info.team, state: p.state })),
  );
  if (done === 'done') {
    return;
  }
  // The shells on the beach, after the bunkers' count: a fall this tick stops them (room/shells.ts).
  shell(room, a, players);
  const ticks = phaseOf(a.t);
  const byId = new Map(players.map(p => [p.info.id, p]));
  for (const [id, [lane, slot]] of a.aboard) {
    const p = byId.get(id);
    if (!p || p.state.down || p.info.team !== a.attack) {
      a.aboard.delete(id);
    } else {
      carry(p.state, undefined, a.def.barges[lane], slot, ticks);
      // Grounded: the ramp is down, his next input moves him.
      if (ticks >= RUN_TICKS) {
        a.aboard.delete(id);
      }
    }
  }
  // Join order: the same boarding on every run.
  const sorted = [...players].sort((p, q) => p.info.id - q.info.id);
  const ahead = a.t > 0 ? forwardOf(a) : undefined;
  let seated = 0;
  for (const p of sorted) {
    const id = p.info.id;
    const start = a.t === 0 || !a.seen.has(id);
    if (p.info.team === a.attack) {
      if (a.aboard.has(id)) {
        continue;
      }
      // A wave sets out: the round's start boards everyone, a later one the dead and the newcomers.
      const due = ticks === 0 && (start || p.state.down > 0);
      // A newcomer boards the barges on their way, if a slot is free.
      const late = start && ticks < RUN_TICKS && !ahead;
      if (due && ahead) {
        // A bunker fell: the wave comes back at its forward spawn, not in the barges.
        a.seen.add(id);
        forward(room, p, ahead, seated++);
      } else if ((due || late) && board(room, a, p, ticks)) {
        a.seen.add(id);
      } else if (start) {
        // No slot, or the barges have grounded: he waits for the next wave, as the dead do.
        a.seen.add(id);
        p.state.down = DOWN_TICKS;
      } else if (p.state.down) {
        p.state.down = DOWN_TICKS;
      }
    } else if (start) {
      a.seen.add(id);
      toRear(room, a, p, a.t === 0);
    } else if (p.state.down) {
      // A defender lies DEFEND_DOWN in all, DEFEND_LATE once the summit is unlocked: his own count
      // (DOWN_TICKS) waits until the rest is over.
      const lie = a.locked() ? DEFEND_DOWN : DEFEND_LATE;
      const left = a.rest.get(id) ?? lie * TICK_HZ - DOWN_TICKS;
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
 * Player `p`'s input, while a barge carries him: his look alone (carry()), and true; false when he
 * is on his own feet and the input is his step's.
 */
export const aboard = (room: Room, p: Player, input: Input): boolean => {
  const a = room.ctf.assault;
  const at = a?.aboard.get(p.info.id);
  if (!a || !at) {
    return false;
  }
  carry(p.state, input, a.def.barges[at[0]], at[1], phaseOf(a.t));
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
    toRear(room, a, p, false);
  }
};
