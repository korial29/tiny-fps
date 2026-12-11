import { describe, expect, it } from 'vitest';
import { BUMP_SPEED } from '../../shared/constants/movement';
import { ROOFTOPS } from '../../shared/map';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import type { Conn } from '../../shared/types';
import { createPredictor } from './predict';
import { STEP, world } from '../../../test/predict';

describe('prediction of the bump (2026-12-11, the user)', () => {
  it("agrees exactly with the host on the charger's brake when his dash bumps a standing enemy", () => {
    const room = new Room({}, ROOFTOPS);
    const conn: Conn & { bins: ArrayBuffer[] } = {
      bins: [],
      send: d => typeof d !== 'string' && conn.bins.push(d),
    };
    const join = (c: Conn, name: string) => {
      room.connect(c);
      room.receive(c, JSON.stringify({ t: 'join', name }));
    };
    // Red (id 0, the player under test), blue (1): the enemy he dashes into.
    const other: Conn = { send: () => {} };
    join(conn, 'me');
    join(other, 'foe');
    const me = room['peers'].get(conn)!.state;
    const foe = room['peers'].get(other)!;
    expect(foe.info.team).not.toBe(room['peers'].get(conn)!.info.team);
    // The enemy stands 3 m north of him, on the open start roof, and never sends an input.
    Object.assign(me, { x: 6, y: 10, z: 72, vx: 0, vy: 0, vz: 0 });
    Object.assign(foe.state, { x: 6, y: 10, z: 69, vx: 0, vy: 0, vz: 0 });
    room.tick();

    const pred = createPredictor(world);
    pred.you(
      0,
      0,
      undefined,
      new Map([
        [0, 0],
        [1, 1],
      ]),
    );
    let seen = 0;
    const feed = (k: number) => {
      for (; seen < conn.bins.length; seen++) {
        pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
      }
    };
    feed(0);
    let [checked, braked, hit] = [0, false, false];
    for (let k = 1; k <= 40; k++) {
      // Runs for a few steps, then dashes at him.
      const keys = KEY.FORWARD | (k > 4 && k < 8 ? KEY.DASH : 0);
      const input = pred.step({ keys, yaw: 0, pitch: 0 }, k * STEP);
      room.receive(conn, encodeInput(input));
      room.tick();
      const guess = pred.me(1);
      braked ||= !!guess?.ram;
      hit ||= !!foe.state.bump;
      const last = conn.bins.at(-1);
      const host = last && decodeSnapshot(last)!.players.find(p => p.id === 0);
      if (guess && host && host.ack === input.seq) {
        checked++;
        for (const f of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'dash', 'ram'] as const) {
          expect(guess[f], `${f} at step ${k}`).toBe(host[f]);
        }
      }
      feed(k);
    }
    expect(checked).toBeGreaterThan(15);
    // The host bumped him, and the prediction braked the charger with it.
    expect(hit).toBe(true);
    expect(braked).toBe(true);
    expect(Math.hypot(me.vx, me.vz)).toBeLessThanOrEqual(BUMP_SPEED + 1e-5);
  });
});
