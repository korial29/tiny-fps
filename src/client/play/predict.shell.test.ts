// The own player predicted against the Dictator's shell of stones (boss/ward.ts): the host's float32
// values, tick for tick, his inputs late, as he runs, dashes, jumps and slides into it.
import { describe, expect, it } from 'vitest';
import { barOf } from '../../shared/boss';
import { ACT, LAIRS, PHASE, WAVES } from '../../shared/boss/data';
import { WARD_R } from '../../shared/boss/ward';
import { PALACE_KEY } from '../../shared/palace/data';
import { PALACE } from '../../shared/palace/level';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { STEP } from '../../../test/predict';
import { peer, roster } from '../../../test/room';
import { createPredictor } from './predict';

const [ax, ay, az] = LAIRS[PALACE_KEY].arena;
const FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'mode', 'dash', 'stun'] as const;
const pick = (p: PlayerState) => FIELDS.map(f => p[f]);
const { FORWARD, SPRINT, DASH, JUMP, CROUCH } = KEY;

const run = (keys: (k: number) => number, x: number, lag = 5, n = 200) => {
  const room = new Room({ mode: 'boss', map: PALACE_KEY, bots: 0 }, PALACE);
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
  room.tick();
  const me = room['peers'].get(conn)!;
  const throne = room.ctf.boss!;
  for (let k = 0; k < WAVES.length; k++) {
    throne.guards.forEach(id =>
      room.harm(
        room.players().find(p => p.info.id === id)!,
        Infinity,
      ),
    );
    room.tick();
  }
  [throne.phase, throne.hp, throne.seated] = [PHASE.SHELL, barOf(PHASE.SHELL), false];
  Object.assign(me.state, { x: ax + x, y: ay, z: az + 6, vx: 0, vy: 0, vz: 0 });
  const still = () => {
    throne.go(ACT.GATHER, 200);
    throne.shell.shoved = 99;
  };
  still();
  conn.bins.length = 0;
  while (!conn.bins.length) {
    room.tick();
  }
  const pred = createPredictor(room.world, { map: PALACE_KEY });
  pred.you(
    me.info.id,
    me.info.team,
    me.info.role,
    new Map(roster(conn).players.map(p => [p.id, p.team])),
  );
  const [sent, guess, host]: [ArrayBuffer[], unknown[][], unknown[][]] = [[], [], []];
  let [seen, nearest] = [0, Infinity];
  const feed = (k: number) => {
    for (; seen < conn.bins.length; seen++) {
      pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
    }
  };
  feed(0);
  for (let k = 0; k < n + lag; k++) {
    if (k < n) {
      sent.push(encodeInput(pred.step({ keys: keys(k), yaw: 0, pitch: 0 }, k * STEP)));
      guess.push(pick(pred.me(1)!));
    }
    still();
    if (k >= lag) {
      room.receive(conn, sent[k - lag]);
    }
    room.tick();
    if (k >= lag) {
      host.push(pick(me.state));
      nearest = Math.min(nearest, Math.hypot(me.state.x - ax, me.state.z - az));
    }
    feed(k);
  }
  return { guess, host, nearest };
};

describe('the own player predicted against the shell', () => {
  it.each([
    ['a sprint', (): number => FORWARD | SPRINT],
    ['a dash', (k: number) => FORWARD | SPRINT | (k % 90 === 20 ? DASH : 0)],
    ['a slide', (k: number) => FORWARD | SPRINT | (k > 24 && k < 90 ? CROUCH : 0)],
    ['jumps', (k: number) => FORWARD | SPRINT | (k % 14 < 3 ? JUMP : 0)],
  ])('agrees with the host exactly: %s', (_, keys) => {
    for (const x of [0, 0.7]) {
      const { guess, host, nearest } = run(keys, x);
      expect(nearest).toBeLessThan(WARD_R + 0.3);
      expect(guess).toEqual(host);
    }
  });
});
