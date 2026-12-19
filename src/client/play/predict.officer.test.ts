// Assassination's officer predicted as the host plays him (assassination/): his kit's extra health,
// which a respawn gives, comes from the roster's officer and must agree with the host's exactly.
// ROOFTOPS, passed explicitly.
import { describe, expect, it } from 'vitest';
import { OFFICER_HP } from '../../shared/assassination/data';
import { HP_MAX } from '../../shared/constants/health';
import { ROOFTOPS } from '../../shared/map';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { EV, KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { join, peer, roster } from '../../../test/room';
import { STEP } from '../../../test/predict';
import { createPredictor } from './predict';

const FIELDS = ['hp', 'armor', 'down', 'x', 'y', 'z', 'vx', 'vy', 'vz'] as const;
const pick = (p: PlayerState) => Object.fromEntries(FIELDS.map(f => [f, p[f]]));

/**
 * An assassination room on ROOFTOPS: a red player, then the own one on blue, the officer, who walks,
 * is put down by the host after his input `downAt` and comes back, his inputs `lag` ticks late.
 * `officer`: the predictor is told he is the officer, as the roster tells the client.
 */
const run = (officer: boolean, lag = 4, n = 240, downAt = 30) => {
  const room = new Room({ mode: 'assassination', bots: 0 }, ROOFTOPS);
  join(room, 'red');
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
  const me = room['peers'].get(conn)!;
  const id = me.info.id;
  const pred = createPredictor(room.world);
  room.tick();
  const told = roster(conn);
  const teams = new Map(told.players.map(p => [p.id, p.team]));
  pred.you(id, me.info.team, undefined, teams, undefined, undefined, officer);
  const sent: ArrayBuffer[] = [];
  const predicted: (Record<string, unknown> | undefined)[] = [];
  const host: Record<string, unknown>[] = [];
  let up = -1;
  let seen = 0;
  for (let k = 0; k < n + lag; k++) {
    if (k < n) {
      const keys = k % 40 < 20 ? KEY.FORWARD : KEY.LEFT;
      sent.push(encodeInput(pred.step({ keys, yaw: 0, pitch: 0 }, k * STEP)));
      const own = pred.me(1);
      predicted.push(own ? pick(own) : undefined);
    }
    const j = k - lag;
    if (j >= 0 && j < n) {
      room.receive(conn, sent[j]);
    }
    room.tick();
    if (j >= 0 && j < n) {
      host.push(pick(me.state));
      if (j > downAt && up < 0 && me.state.ev & EV.RESPAWN) {
        up = j;
      }
      if (j == downAt) {
        room['harm'](me, Infinity);
      }
    }
    for (; seen < conn.bins.length; seen++) {
      pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
    }
  }
  const unknown = (j: number) => !predicted[j] || (j > downAt && j <= downAt + lag + 2);
  const differ = host.flatMap((h, j) =>
    unknown(j) || JSON.stringify(h) === JSON.stringify(predicted[j]) ? [] : [j],
  );
  return { differ, officer: told.officer === id, back: host[up] };
};

describe('assassination’s officer predicted', () => {
  it('agrees with the host exactly on his extra health after a respawn', () => {
    const { differ, officer, back } = run(true);
    expect(officer).toBe(true);
    expect(differ).toEqual([]);
    expect(back).toMatchObject({ hp: Math.round(HP_MAX * OFFICER_HP), down: 0 });
  });

  it('disagrees when the predictor misses that he is the officer', () => {
    expect(run(false).differ.length).toBeGreaterThan(0);
  });
});
