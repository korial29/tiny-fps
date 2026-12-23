// Capture the flag's fall into the void (the user, 2026-12-23), predicted as the host plays it: he
// lies at the kill floor from the same step on both sides, and the host alone brings him back.
import { expect, it } from 'vitest';
import { peer } from '../../../test/room';
import { STEP } from '../../../test/predict';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY, MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createPredictor } from './predict';

const LAG = 4;
const pick = ({ x, y, z, vx, vy, vz, mode, down, hp, ammo }: PlayerState) =>
  JSON.stringify([x, y, z, vx, vy, vz, mode, down, hp, ammo]);

it('agrees with the host on a fall under the kill floor', () => {
  const room = new Room({ mode: 'ctf', map: 'highline', bots: 0 });
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
  const me = room['peers'].get(conn)!;
  Object.assign(me.state, {
    x: 900,
    y: room.world.def.floor + 12,
    z: 900,
    mode: MODE.AIR,
    ground: false,
  });
  const pred = createPredictor(room.world);
  pred.you(me.info.id, me.info.team);
  const sent: ArrayBuffer[] = [];
  const predicted: (string | undefined)[] = [];
  let seen = 0;
  let checked = 0;
  let down = 0;
  for (let k = 0; k < 200; k++) {
    sent.push(encodeInput(pred.step({ keys: KEY.FORWARD, yaw: 0, pitch: 0 }, k * STEP)));
    const own = pred.me(1);
    predicted.push(own && pick(own));
    const j = k - LAG;
    if (j >= 0) {
      room.receive(conn, sent[j]);
    }
    room.tick();
    if (j >= 0 && predicted[j]) {
      down += me.state.down ? 1 : 0;
      expect(predicted[j], `input ${j}`).toBe(pick(me.state));
      checked++;
    }
    for (; seen < conn.bins.length; seen++) {
      pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
    }
  }
  expect(down).toBeGreaterThan(20);
  expect(checked).toBeGreaterThan(100);
});
