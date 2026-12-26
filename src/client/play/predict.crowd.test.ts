import { describe, expect, it } from 'vitest';
import { PLAYER_R } from '../../shared/constants/core';
import { ROOFTOPS } from '../../shared/map';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import type { Conn } from '../../shared/types';
import { createPredictor } from './predict';
import { STEP, world } from '../../../test/predict';

describe('prediction against the room with soft player collision', () => {
  it('agrees exactly while the own player walks into a standing teammate, who stops him', () => {
    const room = new Room({}, ROOFTOPS);
    const conn: Conn & { bins: ArrayBuffer[] } = {
      bins: [],
      send: d => typeof d !== 'string' && conn.bins.push(d),
    };
    const join = (c: Conn, name: string) => {
      room.connect(c);
      room.receive(c, JSON.stringify({ t: 'join', name }));
    };
    // Red (id 0, the player under test), blue (1), red (2): his teammate.
    const [foe, mate]: Conn[] = [{ send: () => {} }, { send: () => {} }];
    join(conn, 'me');
    join(foe, 'foe');
    join(mate, 'mate');
    const me = room['peers'].get(conn)!.state;
    const friend = room['peers'].get(mate)!;
    expect(friend.info.team).toBe(room['peers'].get(conn)!.info.team);
    // The teammate stands 1.5 m north of him, on the open start roof: he never sends an input.
    Object.assign(me, { x: 6, y: 10, z: 72, vx: 0, vy: 0, vz: 0 });
    Object.assign(friend.state, { x: 6, y: 10, z: 70.5, vx: 0, vy: 0, vz: 0 });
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
    let checked = 0;
    for (let k = 1; k <= 90; k++) {
      const input = pred.step({ keys: KEY.FORWARD, yaw: 0, pitch: 0 }, k * STEP);
      room.receive(conn, encodeInput(input));
      room.tick();
      // The prediction of this step, before the host's snapshot of it resets him.
      const guess = pred.me(1);
      const last = conn.bins.at(-1);
      const host = last && decodeSnapshot(last)!.players.find(p => p.id === 0);
      if (guess && host && host.ack === input.seq) {
        checked++;
        for (const f of ['x', 'y', 'z', 'vx', 'vy', 'vz'] as const) {
          expect(guess[f], `${f} at step ${k}`).toBe(host[f]);
        }
      }
      feed(k);
    }
    expect(checked).toBeGreaterThan(40);
    // Stopped about two radii from him, who has not moved.
    expect(friend.state.z).toBe(70.5);
    expect(me.z - friend.state.z).toBeGreaterThan(2 * PLAYER_R - 0.06);
    expect(me.z - friend.state.z).toBeLessThan(2 * PLAYER_R);
  });

  it('agrees exactly on the step in of a cut toward a standing foe', () => {
    const room = new Room({}, ROOFTOPS);
    const conn: Conn & { bins: ArrayBuffer[] } = {
      bins: [],
      send: d => typeof d !== 'string' && conn.bins.push(d),
    };
    const other: Conn = { send: () => {} };
    for (const [c, name] of [
      [conn, 'me'],
      [other, 'foe'],
    ] as const) {
      room.connect(c);
      room.receive(c, JSON.stringify({ t: 'join', name }));
    }
    const me = room['peers'].get(conn)!.state;
    const foe = room['peers'].get(other)!;
    Object.assign(me, { x: 6, y: 10, z: 72, vx: 0, vy: 0, vz: 0, blade: true, wield: true });
    Object.assign(foe.state, { x: 6, y: 10, z: 69.4, vx: 0, vy: 0, vz: 0 });
    room.tick();
    const pred = createPredictor(world);
    pred.you(
      0,
      0,
      undefined,
      new Map([
        [0, 0],
        [foe.info.id, 1],
      ]),
    );
    let seen = 0;
    const feed = (k: number) => {
      for (; seen < conn.bins.length; seen++) {
        pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
      }
    };
    feed(0);
    let checked = 0;
    // Up to the strike, whose shock moves the foe.
    for (let k = 1; k <= 14; k++) {
      const keys = KEY.BLADE | (k === 1 ? KEY.FIRE : 0);
      const input = pred.step({ keys, yaw: 0, pitch: 0 }, k * STEP);
      room.receive(conn, encodeInput(input));
      room.tick();
      const guess = pred.me(1);
      const last = conn.bins.at(-1);
      const host = last && decodeSnapshot(last)!.players.find(p => p.id === 0);
      if (guess && host && host.ack === input.seq) {
        checked++;
        for (const f of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'swing'] as const) {
          expect(guess[f], `${f} at step ${k}`).toBe(host[f]);
        }
      }
      feed(k);
    }
    expect(checked).toBeGreaterThan(5);
    expect(72 - me.z).toBeGreaterThan(0.6);
  });
});
