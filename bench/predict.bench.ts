// The client's prediction replay (src/client/play/predict.ts): a snapshot resets the own player to
// the host's state and replays the inputs the host has not acknowledged yet.
import { describe, test } from 'vitest';
import { createPredictor } from '../src/client/play/predict';
import { ROOFTOPS } from '../src/shared/map';
import { decodeSnapshot } from '../src/shared/protocol/decode';
import { Room } from '../src/shared/room';
import { KEY } from '../src/shared/types';
import type { Conn } from '../src/shared/types';
import { build } from '../src/shared/world';
import { TIMEOUT } from './match';

/** Unacknowledged inputs a snapshot replays: a sixth of a second of play at 60 Hz. */
const PENDING = 10;
/** Snapshots a measured call handles. */
const SNAPS = 10;
/** Milliseconds between two snapshots, as the host sends them (30 Hz). */
const GAP = 1000 / 30;

describe('prediction', () => {
  test('replay, 10 unacknowledged inputs', { timeout: TIMEOUT }, async ({ bench }) => {
    // Highline with ROOFTOPS passed explicitly, 8 bots and the player under test (the first to join).
    const room = new Room({ bots: 8, botSkill: 4, lockMap: true, map: 'highline' }, ROOFTOPS);
    let last: ArrayBuffer | undefined;
    const conn: Conn = {
      send: d => {
        if (typeof d !== 'string') {
          last = d;
        }
      },
    };
    room.connect(conn);
    room.receive(conn, JSON.stringify({ t: 'join', name: 'bench' }));
    for (let i = 0; i < 300; i++) {
      room.tick();
    }
    const snap = last && decodeSnapshot(last);
    if (!snap) {
      throw new Error('the room sent no snapshot');
    }
    const me = room['peers'].get(conn)!.info;
    const pred = createPredictor(build(ROOFTOPS));
    pred.you(me.id, me.team);
    let now = 0;
    pred.snapshot(snap, now);
    // The host never hears of these inputs: every snapshot after them replays all ten.
    for (let i = 0; i < PENDING; i++) {
      now += 1000 / 60;
      pred.step({ keys: KEY.FORWARD, yaw: i * 0.01, pitch: 0 }, now);
    }
    await bench(`replay ${PENDING} inputs on ${SNAPS} snapshots`, () => {
      for (let i = 0; i < SNAPS; i++) {
        now += GAP;
        pred.snapshot(snap, now);
      }
    }).run();
  });
});
