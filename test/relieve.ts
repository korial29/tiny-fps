// A capital boss's guards beaten (boss/wave.ts), for the tests that start with his fight: his cinematic and his
// order over, the next tick plays the first of his opening act.
import { ACT } from '../src/shared/boss/data';
import type { Room } from '../src/shared/room';

export const relieve = (room: Room): void => {
  const throne = room.ctf.boss!;
  if (!throne.waving()) {
    throw new Error('he fights already');
  }
  if (!throne.wave) {
    room.tick();
  }
  throne.wait = 0;
  throne.go(ACT.WATCH);
  room
    .players()
    .filter(p => throne.guards.includes(p.info.id))
    .forEach(p => room.harm(p, Infinity));
  // That tick sends them out: his opening act starts.
  room.tick();
};
