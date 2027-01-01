// The own player predicted in Kazehime's wind (boss/kaze/wind.ts): the host's float32 values, tick for tick, his
// inputs late, as a gust carries him, against a cover and a wall too, and as an updraft lifts him.
import { describe, expect, it } from 'vitest';
import { STEP } from '../../../test/predict';
import { relieve } from '../../../test/relieve';
import { join, peer, roster } from '../../../test/room';
import { ALTAR_AT, COVERS, DECK, FLOOR } from '../../shared/altar/data';
import { ACT, PHASE } from '../../shared/boss/data';
import { GUST, SUMMON } from '../../shared/boss/kaze/data';
import { yawOff, yawOn } from '../../shared/boss/orbs';
import { PLAYER_R } from '../../shared/constants/core';
import { mapOf } from '../../shared/maps';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import type { Throne } from '../../shared/boss/match';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createPredictor } from './predict';

const FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'mode', 'ground', 'held', 'hp'] as const;
const pick = (p: PlayerState) => FIELDS.map(f => Number(p[f] ?? 0));
const { FORWARD, LEFT, JUMP } = KEY;
const LAG = 5;

/** `me` at (x, z) as `blow` sets her wind going, for `n` ticks; she attacks no more. */
const run = (
  [x, z]: readonly [number, number],
  set: (throne: Throne) => void,
  keys: (k: number) => number,
  n = 200,
) => {
  const room = new Room(
    { mode: 'boss', boss: 'kazehime', bots: 0 },
    mapOf('seraphfall', 'boss', undefined, 'kazehime'),
  );
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
  join(room, 'mate');
  room.tick();
  const me = room['peers'].get(conn)!;
  const throne = room.ctf.boss!;
  relieve(room);
  for (let k = 0; k < SUMMON + 1; k++) {
    room.tick();
  }
  Object.assign(me.state, { x: Math.fround(x), y: DECK, z: Math.fround(z), vx: 0, vy: 0, vz: 0 });
  // Her priests down: they would come at him and strike him.
  for (const { priest } of throne.kaze.shrines) {
    const p = room.players().find(q => q.info.id === priest);
    if (p) {
      room.harm(p, 100);
    }
  }
  throne.go(ACT.FIGHT);
  set(throne);
  conn.bins.length = 0;
  while (!conn.bins.length) {
    throne.kaze.pause = 1000;
    room.tick();
  }
  const pred = createPredictor(room.world, { map: 'seraphfall' });
  pred.you(
    me.info.id,
    me.info.team,
    me.info.role,
    new Map(roster(conn).players.map(p => [p.id, p.team])),
  );
  const sent: ArrayBuffer[] = [];
  const [guess, host]: [number[][], number[][]] = [[], []];
  let seen = 0;
  const feed = (k: number) => {
    for (; seen < conn.bins.length; seen++) {
      const s = decodeSnapshot(conn.bins[seen])!;
      const { shrines } = s.boss!.kaze!;
      // As play/net.ts does.
      s.players.forEach(p => {
        p.kaze = p.id === throne.boss || undefined;
        p.shrine = shrines.some(o => o.id === p.id) || undefined;
      });
      pred.snapshot(s, k * STEP);
    }
  };
  feed(0);
  for (let k = 0; k < n + LAG; k++) {
    throne.kaze.pause = 1000;
    if (k < n) {
      sent.push(encodeInput(pred.step({ keys: keys(k), yaw: 0, pitch: 0 }, k * STEP)));
      guess.push(pick(pred.me(1)!));
    }
    if (k >= LAG) {
      room.receive(conn, sent[k - LAG]);
    }
    room.tick();
    if (k >= LAG) {
      host.push(pick(me.state));
    }
    feed(k);
  }
  return { guess, host };
};

const gust =
  (yaw: number, wait = 20) =>
  (throne: Throne): void => {
    throne.kaze.gust = { yaw: yawOff(yawOn(yaw)), t: GUST.ticks + wait };
  };
const EAST = -Math.PI / 2;
const [AX, AZ] = ALTAR_AT;

describe('the own player predicted in Kazehime’s wind', () => {
  it('carried by a gust, still, running and jumping: agrees with the host exactly', () => {
    for (const keys of [
      () => 0,
      (k: number) => FORWARD | (k > 50 ? LEFT : 0) | (k % 40 ? 0 : JUMP),
    ]) {
      const { guess, host } = run([AX - 6, AZ + 4], gust(EAST), keys);
      expect(guess).toEqual(host);
      expect(host.at(-1)![0]).not.toBeCloseTo(host[0][0], 0);
    }
  });

  it('pushed against a cover and against the wall: agrees exactly, and goes through neither', () => {
    const [x0, z0, , z1] = COVERS.find(([a]) => a > AX)!;
    const cover = run([x0 - 3, (z0 + z1) / 2], gust(EAST), () => 0);
    expect(cover.guess).toEqual(cover.host);
    expect(Math.max(...cover.host.map(h => h[0]))).toBeLessThan(x0 - PLAYER_R + 0.01);
    expect(cover.host.at(-1)![0]).toBeGreaterThan(x0 - PLAYER_R - 0.1);
    const wall = run([FLOOR[2] - 2, AZ + 6], gust(EAST), () => 0);
    expect(wall.guess).toEqual(wall.host);
    expect(Math.max(...wall.host.map(h => h[0]))).toBeLessThan(FLOOR[2] - PLAYER_R + 0.01);
  });

  it('lifted by an updraft and let down slowly: agrees with the host exactly', () => {
    const { guess, host } = run(
      [AX, AZ + 6],
      throne => {
        throne.phase = PHASE.EYE;
        // She hangs over the eye's middle, away from the draft, as in her fight.
        throne.kaze.eye = { x: AX - 4, z: AZ + 6, r: 9 };
        [throne.kaze.settled, throne.kaze.still] = [true, 10_000];
        throne.kaze.drafts = [{ x: AX, z: AZ + 6, t: 40 }];
      },
      k => (k > 120 && k < 180 ? FORWARD : 0),
      260,
    );
    expect(guess).toEqual(host);
    expect(Math.max(...host.map(h => h[1]))).toBeGreaterThan(DECK + 4);
  });
});
