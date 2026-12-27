import { expect, it } from 'vitest';
import { ROOFTOPS } from '../../shared/map';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import type { Conn } from '../../shared/types';
import { createPredictor } from './predict';
import { STEP, world } from '../../../test/predict';

const { BLADE, FIRE, FORWARD, GUARD, LEFT, SPRINT } = KEY;

it('agrees exactly with the room through the katana’s guard: up, walking, let go, cut out of', () => {
  const room = new Room({}, ROOFTOPS);
  const conn: Conn & { bins: ArrayBuffer[] } = {
    bins: [],
    send: d => typeof d !== 'string' && conn.bins.push(d),
  };
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
  const me = room['peers'].get(conn)!.state;
  Object.assign(me, { x: 6, y: 10, z: 72, vx: 0, vy: 0, vz: 0, blade: true, wield: true });
  room.tick();
  const pred = createPredictor(world);
  pred.you(0, 0);
  let seen = 0;
  const feed = (k: number) => {
    for (; seen < conn.bins.length; seen++) {
      pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
    }
  };
  feed(0);
  let [checked, guarded] = [0, 0];
  for (let k = 1; k <= 140; k++) {
    const arm = k % 47 < 25 ? GUARD : k % 47 === 30 ? BLADE | FIRE : BLADE;
    const keys = arm | SPRINT | (k % 60 < 30 ? FORWARD : LEFT);
    const input = pred.step({ keys, yaw: 0, pitch: 0 }, k * STEP);
    room.receive(conn, encodeInput(input));
    room.tick();
    const guess = pred.me(1);
    const host = decodeSnapshot(conn.bins.at(-1)!)!.players.find(p => p.id === 0);
    if (guess && host?.ack === input.seq) {
      checked++;
      guarded += +!!host.guard;
      for (const f of ['x', 'z', 'vx', 'vz', 'swing', 'guard'] as const) {
        expect(guess[f] ?? 0, `${f} at step ${k}`).toBe(host[f] ?? 0);
      }
    }
    feed(k);
  }
  expect(checked).toBeGreaterThan(30);
  expect(guarded).toBeGreaterThan(15);
});
