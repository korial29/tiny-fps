// The RIVER's brood when he dives (caves/drowned.data.ts), in the real caves: none of it goes after him in the water.
import { expect, it } from 'vitest';
import { act } from '../../../test/caves';
import { peer } from '../../../test/room';
import { swimTo } from '../../../test/swim';
import { SWUM } from './drowned.data';
import { CAVES } from './level';
import { CAVES_PLACES } from './places';
import { PART } from './types';
import { ROLE } from '../kit';
import { encodeInput } from '../protocol/input';
import { Room } from '../room';
import { KEY, MODE } from '../types';
import { enter } from '../room/caves/body';
import { readyCaves } from '../room/caves/ready';

it('keeps the river’s xenomorphs out of the tunnel, and loses them', () => {
  readyCaves();
  const room = new Room(
    { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: PART.RIVER },
    CAVES,
  );
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role: ROLE.MARINE }));
  const [man] = room.humans();
  act(room, man, KEY.FORWARD);
  const i = CAVES_PLACES.ambushes.findIndex(a => a.part === PART.RIVER);
  const foes = [
    [-16, 7, -56],
    [-18.6, 7, -55],
  ].map(at => enter(room, 'xeno', { at: at as [number, number, number], yaw: 0, on: 'floor' }, i)!);
  foes.forEach(f => room.ctf.caves!.owner.set(f.info.id, i));
  const [x, y, z] = SWUM[0];
  Object.assign(man.state, { x, y, z, vx: 0, vy: 0, vz: 0 });
  let [k, wet, bitten] = [1, -99, 0];
  // Half a minute: he swims to the well and stays in it.
  for (let t = 0; t < 1800; t++) {
    const p = man.state;
    bitten += p.hp < 8 && p.x > 0 ? 1 : 0;
    p.hp = 8;
    while (k + 1 < SWUM.length - 3 && Math.hypot(p.x - SWUM[k][0], p.z - SWUM[k][2]) < 0.8) {
      k++;
    }
    const there = Math.hypot(p.x - SWUM[k][0], p.z - SWUM[k][2]) < 0.8;
    const input = { keys: there ? 0 : KEY.FORWARD, ...swimTo(p, SWUM[k]) };
    room.receive(conn, encodeInput({ seq: 100 + t, ...input }));
    room.tick();
    for (const f of foes) {
      wet = Math.max(wet, f.state.mode === MODE.SWIM ? f.state.x : -99);
    }
  }
  // At most round the pool's surface, before the tunnel; then gone (lost.ts).
  expect(wet).toBeLessThan(0);
  expect(bitten).toBe(0);
  expect(foes.some(f => room.players().includes(f))).toBe(false);
});
