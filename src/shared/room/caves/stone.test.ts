// The real caves: a xenomorph down in the stream comes up the stone he stands on. It waited at its foot for good (2026-12-29).
import { describe, expect, it } from 'vitest';
import { act } from '../../../../test/caves';
import { peer } from '../../../../test/room';
import { CAVES } from '../../caves/level';
import { PART } from '../../caves/types';
import { TICK_HZ } from '../../constants/core';
import { MODE } from '../../types';
import { ROLE } from '../../kit';
import { Room } from '../../room';
import { KEY } from '../../types';
import { enter } from './body';
import { readyCaves } from './ready';

describe('caves: the river', () => {
  it('has them climb out of the stream to him on a stone', () => {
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
    const stand = () =>
      Object.assign(man.state, { x: -20.6, y: 5.25, z: -21, vx: 0, vy: 0, vz: 0, hp: 8 });
    stand();
    const p = enter(room, 'xeno', { at: [-21, 0, -26], yaw: 0, on: 'floor' }, 0)!;
    const near = () =>
      Math.hypot(p.state.x - man.state.x, p.state.y - man.state.y, p.state.z - man.state.z);
    let t = 0;
    while (t < 12 * TICK_HZ && (near() > 3 || p.state.mode === MODE.CLING)) {
      stand();
      act(room, man);
      t++;
    }
    expect(near()).toBeLessThan(3);
  });
});
