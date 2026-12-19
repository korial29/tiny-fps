// The own player predicted in the Dictator's fight (boss/): the mode changes nothing of a red
// player's own steps (his class's kit, no pool of health of his own), so the client's prediction
// must agree with the host's exactly while the Dictator sits his throne and his first wave comes
// in. HIGHLINE, his lair's map, passed explicitly.
import { describe, expect, it } from 'vitest';
import { ATTACKERS, PHASE, WAVES } from '../../shared/boss/data';
import { HIGHLINE } from '../../shared/map';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import type { PlayerState, Snapshot } from '../../shared/types';
import { peer, roster } from '../../../test/room';
import { STEP } from '../../../test/predict';
import { createPredictor } from './predict';

const FIELDS = ['hp', 'armor', 'down', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw'] as const;
const pick = (p: PlayerState) => Object.fromEntries(FIELDS.map(f => [f, p[f]]));

/** The own player walks and jumps on red's roof, his inputs `lag` ticks late, for `n` ticks. */
const run = (lag = 4, n = 150) => {
  const room = new Room({ mode: 'boss', map: 'highline', bots: 4 }, HIGHLINE);
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
  const me = room['peers'].get(conn)!;
  const pred = createPredictor(room.world);
  room.tick();
  const told = roster(conn);
  const teams = new Map(told.players.map(p => [p.id, p.team]));
  pred.you(me.info.id, me.info.team, undefined, teams);
  const sent: ArrayBuffer[] = [];
  const predicted: (Record<string, unknown> | undefined)[] = [];
  const host: Record<string, unknown>[] = [];
  let last: Snapshot | undefined;
  let seen = 0;
  for (let k = 0; k < n + lag; k++) {
    if (k < n) {
      const keys = (k % 50 < 30 ? KEY.FORWARD : KEY.LEFT) | (k % 37 === 0 ? KEY.JUMP : 0);
      sent.push(encodeInput(pred.step({ keys, yaw: 0.3, pitch: 0 }, k * STEP)));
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
    }
    for (; seen < conn.bins.length; seen++) {
      last = decodeSnapshot(conn.bins[seen])!;
      pred.snapshot(last, k * STEP);
    }
  }
  const differ = host.flatMap((h, j) =>
    !predicted[j] || JSON.stringify(h) === JSON.stringify(predicted[j]) ? [] : [j],
  );
  return { differ, team: me.info.team, last, told };
};

describe('the own player predicted against the Dictator', () => {
  it('agrees with the host exactly, the fight on the wire', () => {
    const { differ, team, last, told } = run();
    expect(team).toBe(ATTACKERS);
    expect(told.boss).toBeGreaterThanOrEqual(0);
    expect(differ).toEqual([]);
    expect(last?.boss).toMatchObject({ phase: PHASE.THRONE, wave: 1, left: WAVES[0] });
  });
});
