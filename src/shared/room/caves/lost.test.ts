// One of the brood he has lost for LOST.TICKS, in the real caves: near him again where the way waits for it, else gone (lost.ts).
import { expect, it } from 'vitest';
import { act } from '../../../../test/caves';
import { peer } from '../../../../test/room';
import { LOST } from '../../caves/data';
import { CAVES } from '../../caves/level';
import { CAVES_PLACES } from '../../caves/places';
import { PART } from '../../caves/types';
import { ROLE } from '../../kit';
import { Room } from '../../room';
import { KEY } from '../../types';
import { enter } from './body';
import { readyCaves } from './ready';

const { ambushes, parts } = CAVES_PLACES;

it.each([true, false])('is found again after a while, its ambush holding: %s', hold => {
  readyCaves();
  const escapeStep = hold ? PART.NEST : PART.CRYSTALS;
  const room = new Room(
    { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep },
    CAVES,
  );
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role: ROLE.MARINE }));
  const [man] = room.humans();
  act(room, man, KEY.FORWARD);
  const i = ambushes.findIndex(
    a => !!a.hold === hold && a.kind === 'crawler' && a.part === escapeStep,
  );
  const p = enter(room, 'crawler', { at: [-8.5, 0, 45], yaw: 0, on: 'floor' }, i)!;
  room.ctf.caves!.owner.set(p.info.id, i);
  // Both kept where they are: it down in the pit, he at his part's start.
  const [x, y, z] = parts[escapeStep].back;
  const wait = (n: number) => {
    for (let k = 0; k < n; k++) {
      Object.assign(man.state, { x, y, z, vx: 0, vy: 0, vz: 0, hp: 8 });
      Object.assign(p.state, { x: -8.5, y: 0, z: 45 });
      act(room, man);
    }
  };
  const off = () => Math.hypot(p.state.x - x, p.state.y - y, p.state.z - z);
  wait(LOST.TICKS - LOST.EVERY);
  expect([room.players().includes(p), off() > 30]).toEqual([true, true]);
  for (let k = 0; k < 2 * LOST.EVERY + 2 && room.players().includes(p) && off() > 30; k++) {
    wait(1);
  }
  expect(room.players().includes(p)).toBe(hold);
  if (hold) {
    expect(off()).toBeLessThan(30);
  }
});
