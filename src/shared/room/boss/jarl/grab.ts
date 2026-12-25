// The Jarl's grab (docs/JARL.md): the red he lifts hangs before him (boss/jarl/grasp.ts, on the host as at
// his client), hurt but never to death, until the others free him or he is thrown on the floor.
import { lairOf } from '../../../boss';
import { ACT } from '../../../boss/data';
import { GRAB, LEVEL, REST_AFTER, THROWN } from '../../../boss/jarl/data';
import { grasp } from '../../../boss/jarl/grasp';
import { opens } from '../../../boss/jarl/ground';
import type { Throne } from '../../../boss/match';
import { PLAYER_H } from '../../../constants/core';
import { forward, stumble } from '../../../physics';
import { clear } from '../../../physics/collision';
import { toCm } from '../../../protocol/jarl';
import { FRAG } from '../../../protocol/text';
import { MODE } from '../../../types';
import type { Input } from '../../../types';
import type { Room } from '../../../room';
import type { Player } from '../../shared';
import { meets, wound } from '../body';

/** The hand closes on `foe`, or on whoever is in its reach; false when it met nobody. */
export const seize = (room: Room, throne: Throne, boss: Player, up: readonly Player[]): boolean => {
  const p = boss.state;
  const met = up.filter(
    r =>
      !r.state.lock &&
      r.state.mode !== MODE.RIDE &&
      (up.length === 1 || r.info.id !== throne.jarl.grabbed) &&
      meets(room, p, r.state, throne.aim, GRAB.reach, GRAB.arc, LEVEL),
  );
  const foe = met.find(r => r.info.id === throne.foe) ?? met[0];
  if (!foe) {
    return false;
  }
  const [fx, fz] = forward(throne.aim);
  const [x, y, z] = [p.x + fx * GRAB.at, p.y + GRAB.up, p.z + fz * GRAB.at];
  // Against a wall, he hangs where he was taken.
  const at = clear(room.world, x, z, y, y + PLAYER_H)
    ? [x, y, z]
    : [foe.state.x, foe.state.y, foe.state.z];
  const r = throne.jarl;
  r.held = { id: foe.info.id, x: toCm(at[0]), y: toCm(at[1]), z: toCm(at[2]) };
  [r.grabbed, r.pried] = [foe.info.id, 0];
  throne.go(ACT.HOLD, up.length === 1 ? GRAB.alone : GRAB.ticks);
  return true;
};

/** Throws `q` down THROWN metres off, where he has a floor and no wall: before the Jarl, else more and more aside. */
const hurlDown = (room: Room, throne: Throne, q: Player, by: number): void => {
  const lair = lairOf(room.mapName, room.world.def, throne.kind);
  const { x, y, z } = q.state;
  for (let k = 0; k < 12; k++) {
    const yaw = throne.aim + (Math.ceil(k / 2) * (k % 2 ? 1 : -1) * Math.PI) / 6;
    const way = forward(yaw);
    if (opens(room.world, lair, [x, y - GRAB.up, z], way, THROWN + 1)) {
      stumble(q.state, way[0], way[1], GRAB.stun, GRAB.push);
      q.state.zap = false;
      // Whose stumble it is: his clients' banner names the thrower (beats.ts).
      q.by = by;
      return;
    }
  }
};

/** A tick of the hold: hurt, then thrown when it ends (`over`); alone, only let go. */
export const squeeze = (
  room: Room,
  throne: Throne,
  boss: Player,
  up: readonly Player[],
  over: boolean,
): void => {
  const r = throne.jarl;
  const foe = up.find(o => o.info.id === r.held?.id);
  if (!foe || foe.state.lock || over) {
    r.held = undefined;
    if (foe && up.length > 1 && !foe.state.lock) {
      hurlDown(room, throne, foe, boss.info.id);
    }
    throne.go(ACT.REST, REST_AFTER);
    return;
  }
  const all = up.length === 1 ? GRAB.alone : GRAB.ticks;
  // Never the last point: a ninja's blows take a share more (kit.frail).
  const spares = foe.state.hp > Math.ceil(GRAB.hit * (room.kit(foe).frail ?? 1));
  if (throne.t < all && (all - throne.t) % GRAB.every === 0 && spares) {
    const [fx, fz] = forward(throne.aim);
    wound(room, boss, foe, GRAB.hit, FRAG.FIST, fx, fz);
  }
};

/** Player `p`'s input while the Jarl holds him: true, his step done; false when he is free. */
export const gripped = (room: Room, p: Player, input: Input): boolean => {
  const held = room.ctf.boss?.jarl.held;
  if (!held || held.id !== p.info.id || p.state.down) {
    return false;
  }
  grasp(p.state, input, held);
  room.ctf.moved(p.state);
  return true;
};
