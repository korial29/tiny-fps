// The own player predicted through the Jarl's cinematic and the wave of his guards (shared/boss/wave.ts): the host's
// float32 values, tick for tick, his inputs late. The host alone knows when the cinematic ends: the inputs sent
// before its word comes are left out, and nothing else.
import { expect, it } from 'vitest';
import { STEP } from '../../../test/predict';
import { peer, roster } from '../../../test/room';
import { ACT } from '../../shared/boss/data';
import { INTRO } from '../../shared/boss/wave';
import { SNAP_EVERY } from '../../shared/constants/core';
import { mapOf } from '../../shared/maps';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createPredictor } from './predict';

const pick = (p: PlayerState) =>
  (['x', 'y', 'z', 'vx', 'vy', 'vz', 'mode', 'dash', 'ground', 'held'] as const).map(
    f => p[f] ?? 0,
  );
const { FORWARD, SPRINT, JUMP, LEFT, RIGHT } = KEY;
const LAG = 5;

it.each([
  ['to its end', Infinity],
  ['skipped', 90],
])('agrees with the host exactly through the cinematic, %s, and the wave', (_, skip) => {
  const room = new Room(
    { mode: 'boss', boss: 'jarl', bots: 0 },
    mapOf('landfall', 'boss', undefined, 'jarl'),
  );
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
  while (!conn.bins.length) {
    room.tick();
  }
  const me = room['peers'].get(conn)!;
  const throne = room.ctf.boss!;
  const pred = createPredictor(room.world, { map: 'landfall' });
  pred.you(
    me.info.id,
    me.info.team,
    me.info.role,
    new Map(roster(conn).players.map(p => [p.id, p.team])),
  );
  const [sent, guess, host, acts]: [ArrayBuffer[], unknown[][], unknown[][], number[]] = [
    ...([[], []] as [ArrayBuffer[], unknown[][]]),
    ...([[], []] as [unknown[][], number[]]),
  ];
  let seen = 0;
  const feed = (k: number) => {
    for (; seen < conn.bins.length; seen++) {
      pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
    }
  };
  feed(0);
  const end = Math.min(skip, INTRO);
  const n = end + 260;
  for (let k = 0; k < n + LAG; k++) {
    if (k < n) {
      // One way till the cinematic is over: a fresh key would skip it.
      const side = k < end || k % 80 < 40 ? LEFT : RIGHT;
      const keys = FORWARD | SPRINT | side | (k >= skip && k % 30 < 3 ? JUMP : 0);
      const yaw = Math.sin(k / 30) / 2;
      sent.push(encodeInput(pred.step({ keys, yaw, pitch: 0 }, k * STEP)));
      guess.push(pick(pred.me(1)!));
    }
    // The guards stay off: a blow is a word of the host's.
    throne.guards.forEach((id, i) => {
      const g = room.players().find(p => p.info.id === id)!;
      Object.assign(g.state, { x: 45 + 2 * i, z: 17 });
    });
    if (k >= LAG) {
      room.receive(conn, sent[k - LAG]);
    }
    room.tick();
    if (k >= LAG) {
      host.push(pick(me.state));
      acts.push(throne.act);
    }
    feed(k);
  }
  const over = acts.indexOf(ACT.WATCH);
  expect(Math.abs(over - end)).toBeLessThan(4);
  expect(acts.slice(over).every(a => a === ACT.WATCH)).toBe(true);
  const kept = host.map((_h, k) => k).filter(k => k < over || k > over + LAG + 2 * SNAP_EVERY);
  expect(kept.map(k => guess[k])).toEqual(kept.map(k => host[k]));
  expect(host[over - 1]).toEqual(host[0]);
  expect(host.at(-1)).not.toEqual(host[0]);
});
