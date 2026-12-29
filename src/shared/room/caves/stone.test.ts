// The real caves: a xenomorph down in the stream comes up the stone he stands on. It waited at its foot for good (2026-12-29).
// And one that runs up a wall beside him lets go of it again, instead of hanging under the rock for good.
import { describe, expect, it } from 'vitest';
import { act } from '../../../../test/caves';
import { peer } from '../../../../test/room';
import { CAVES } from '../../caves/level';
import { PART } from '../../caves/types';
import { TICK_HZ } from '../../constants/core';
import { ROLE } from '../../kit';
import { Room } from '../../room';
import { KEY, MODE, SIDE } from '../../types';
import type { PlayerState } from '../../types';
import { enter } from './body';
import { readyCaves } from './ready';

type Spot = readonly [x: number, y: number, z: number];

/** A xenomorph at `from`, a marine kept at `at` in `part`: `look` at them each tick, until it says so or `secs` have gone. */
const face = (
  part: number,
  at: Spot,
  from: Spot,
  secs: number,
  look: (foe: PlayerState) => boolean,
) => {
  readyCaves();
  const room = new Room(
    { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: part },
    CAVES,
  );
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role: ROLE.MARINE }));
  const [man] = room.humans();
  act(room, man, KEY.FORWARD);
  const stand = () =>
    Object.assign(man.state, { x: at[0], y: at[1], z: at[2], vx: 0, vy: 0, vz: 0, hp: 8 });
  stand();
  const foe = enter(room, 'xeno', { at: [...from], yaw: 0, on: 'floor' }, 0)!;
  for (let t = 0; t < secs * TICK_HZ && !look(foe.state); t++) {
    stand();
    act(room, man);
  }
};

describe('caves: a xenomorph on its way to him', () => {
  it('climbs out of the stream to him on a stone', () => {
    const at: Spot = [-20.6, 5.25, -21];
    let near = Infinity;
    face(PART.RIVER, at, [-21, 0, -26], 12, p => {
      near = Math.hypot(p.x - at[0], p.y - at[1], p.z - at[2]);
      return near < 3 && p.mode !== MODE.CLING;
    });
    expect(near).toBeLessThan(3);
  });

  it('lets go of a wall it ran up beside him, once under the rock', () => {
    let t = 0;
    let held = 0;
    face(PART.ASCENT, [19.77, 35, 44.31], [20.4, 35, 42.7], 5, p => {
      // On its way over the floor first: this is no lair's wall.
      if (++t === 10) {
        Object.assign(p, { x: 19.4, y: 43.5, z: 43.4, mode: MODE.CLING, wall: SIDE.WEST });
        Object.assign(p, { vx: 0, vy: 0, vz: 0, ground: false });
      }
      held += +(t > 10 && p.mode === MODE.CLING);
      return false;
    });
    expect(held).toBeGreaterThan(10);
    expect(held).toBeLessThan(3 * TICK_HZ);
  });
});
