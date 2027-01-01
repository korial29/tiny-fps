// The own player predicted against the Dreadnought (boss/dread/): the host's float32 values, tick for tick,
// as he runs into its hull and along it, as its foot throws him off and as its charge makes him
// stumble, his inputs late. The host alone knows when a blow lands, so the ticks its word takes to come
// are left out, and nothing else.
import { describe, expect, it } from 'vitest';
import { STEP } from '../../../test/predict';
import { relieve } from '../../../test/relieve';
import { join, peer, roster } from '../../../test/room';
import { ACT, PHASE } from '../../shared/boss/data';
import { DREAD_BOX, WAKE } from '../../shared/boss/dread/data';
import { PLAYER_R, SNAP_EVERY } from '../../shared/constants/core';
import { mapOf } from '../../shared/maps';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createPredictor } from './predict';

const FIELDS = [
  ...(['x', 'y', 'z', 'vx', 'vy', 'vz'] as const),
  ...(['mode', 'dash', 'stun', 'daze', 'ground', 'held', 'hp'] as const),
] as const;
const pick = (p: PlayerState) => FIELDS.map(f => p[f] ?? 0);
const { FORWARD, LEFT, JUMP } = KEY;

const LAG = 5;
/** East: `me` stands to its west, and runs at it. */
const EAST = -Math.PI / 2;

/** `me` stands `d` metres west of it as `act` is told; then it stands still and blows no more. */
const run = (
  { act, phase, d, ticks: told }: { act: number; phase: number; d: number; ticks: number },
  keys: (k: number) => number,
  n = 200,
) => {
  const room = new Room(
    { mode: 'boss', boss: 'dreadnought', bots: 0 },
    mapOf('highline', 'boss', undefined, 'dreadnought'),
  );
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
  join(room, 'mate');
  room.tick();
  const me = room['peers'].get(conn)!;
  const throne = room.ctf.boss!;
  const boss = room.players().find(p => p.info.id === throne.boss)!;
  const mate = room.players().find(p => p.info.name === 'mate')!;
  relieve(room);
  for (let k = 0; k < WAKE + 1; k++) {
    room.tick();
  }
  throne.phase = phase;
  const { x, y, z } = boss.state;
  Object.assign(me.state, { x: Math.fround(x - d), y, z: Math.fround(z), vx: 0, vy: 0, vz: 0 });
  Object.assign(mate.state, { x: x + 2, y, z: z - 8 });
  throne.foe = me.info.id;
  [throne.aim, throne.dread.line] = [-EAST, -EAST];
  throne.go(act, told);
  conn.bins.length = 0;
  while (!conn.bins.length) {
    room.tick();
  }
  const pred = createPredictor(room.world, { map: 'highline' });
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
      // As play/net.ts does, by the roster.
      s.players.forEach(p => (p.dread = p.id === throne.boss || undefined));
      pred.snapshot(s, k * STEP);
    }
  };
  feed(0);
  /** The nearest he came to its axis on the floor plane. */
  let near = Infinity;
  for (let k = 0; k < n + LAG; k++) {
    if (k < n) {
      const input = { keys: keys(k), yaw: EAST, pitch: 0 };
      sent.push(encodeInput(pred.step(input, k * STEP)));
      guess.push(pick(pred.me(1)!) as number[]);
    }
    if ([ACT.FIGHT, ACT.STOMP, ACT.REST].some(a => a === throne.act)) {
      throne.go(ACT.VENT, 1000);
    }
    if (k >= LAG) {
      room.receive(conn, sent[k - LAG]);
    }
    room.tick();
    if (k >= LAG) {
      host.push(pick(me.state) as number[]);
    }
    near = Math.min(near, Math.hypot(me.state.x - boss.state.x, me.state.z - boss.state.z));
    feed(k);
  }
  const blind = new Set<number>();
  host.forEach((h, k) => {
    if (k && h.at(-1) !== host[k - 1].at(-1)) {
      for (let j = 0; j <= LAG + 2 * SNAP_EVERY; j++) {
        blind.add(k + j);
      }
    }
  });
  const kept = host.map((_, k) => k).filter(k => !blind.has(k));
  return {
    guess: kept.map(k => guess[k]),
    host: kept.map(k => host[k]),
    stunned: kept.filter(k => host[k][FIELDS.indexOf('stun')]).length,
    near,
    lost: host[0].at(-1)! - host.at(-1)!.at(-1)!,
  };
};

describe('the own player predicted against the Dreadnought', () => {
  it('runs into its hull and slides round it: agrees with the host exactly', () => {
    const still = { act: ACT.VENT, phase: PHASE.FORTRESS, d: 4, ticks: 1000 };
    const { guess, host, near } = run(
      still,
      k => FORWARD | (k > 60 ? LEFT : 0) | (k % 70 ? 0 : JUMP),
    );
    expect(guess).toEqual(host);
    // Stopped by its hull, not a man's.
    expect(near).toBeGreaterThan(DREAD_BOX[0] + PLAYER_R - 0.35);
    expect(near).toBeLessThan(DREAD_BOX[0] + PLAYER_R + 0.2);
  });

  it('thrown off by its foot: agrees with the host exactly', () => {
    const stomp = { act: ACT.STOMP_WIND, phase: PHASE.FORTRESS, d: 2.5, ticks: 30 };
    const { guess, host, stunned, lost } = run(stomp, () => 0);
    expect(lost).toBeGreaterThan(0);
    expect(stunned).toBeGreaterThan(15);
    expect(guess).toEqual(host);
  });

  it('thrown aside by its charge: agrees with the host exactly', () => {
    const ram = { act: ACT.RAM_WIND, phase: PHASE.CORE, d: 7, ticks: 20 };
    const { guess, host, stunned, lost } = run(ram, () => 0);
    expect(lost).toBeGreaterThan(0);
    expect(stunned).toBeGreaterThan(15);
    expect(guess).toEqual(host);
  });
});
