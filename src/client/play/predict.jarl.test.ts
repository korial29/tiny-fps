// The own player predicted in the Jarl's hands (boss/jarl/grasp.ts) and after: the host's float32 values,
// tick for tick, while he is held, thrown and slowed, his inputs late. The host alone knows when each
// starts and ends, so the ticks its word takes to come are left out, and nothing else.
import { describe, expect, it } from 'vitest';
import { STEP } from '../../../test/predict';
import { relieve } from '../../../test/relieve';
import { join, peer, roster } from '../../../test/room';
import { ACT, PHASE } from '../../shared/boss/data';
import { ROAR } from '../../shared/boss/jarl/data';
import { SNAP_EVERY } from '../../shared/constants/core';
import { mapOf } from '../../shared/maps';
import { floorAt } from '../../shared/physics';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createPredictor } from './predict';

const FIELDS = [
  ...(['x', 'y', 'z', 'vx', 'vy', 'vz'] as const),
  ...(['mode', 'dash', 'stun', 'daze', 'slow', 'ground', 'held', 'hp'] as const),
] as const;
const pick = (p: PlayerState) => FIELDS.map(f => p[f] ?? 0);
const { FORWARD, SPRINT, DASH, JUMP, LEFT, USE, FIRE } = KEY;

const LAG = 5;

/** What the host has done with him, at one tick: a change is a word of its own. */
type Told = 'held' | 'stun' | 'slow' | '';

const run = (phase: number, keys: (k: number) => number, n = 300) => {
  const room = new Room(
    { mode: 'boss', boss: 'jarl', bots: 0 },
    mapOf('landfall', 'boss', undefined, 'jarl'),
  );
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
  join(room, 'mate');
  room.tick();
  const me = room['peers'].get(conn)!;
  const throne = room.ctf.boss!;
  relieve(room);
  const boss = room.players().find(p => p.info.id === throne.boss)!;
  const mate = room.players().find(p => p.info.name === 'mate')!;
  for (let k = 0; k < ROAR; k++) {
    room.tick();
  }
  throne.phase = phase;
  /** Before him, for his hand or his howl. */
  const { x, y, z } = boss.state;
  // In float32, as his own steps leave him and as the wire tells him.
  const [mx, mz] = [Math.fround(x), Math.fround(z + 1.7)];
  Object.assign(me.state, { x: mx, y: Math.fround(floorAt(room.world, mx, mz, y + 0.5)), z: mz });
  Object.assign(mate.state, { x: x + 14, z });
  throne.foe = me.info.id;
  throne.aim = Math.PI;
  throne.go(phase === PHASE.HUNT ? ACT.GRAB_WIND : ACT.HOWL_WIND, 40);
  conn.bins.length = 0;
  while (!conn.bins.length) {
    room.tick();
  }
  const pred = createPredictor(room.world, { map: 'landfall' });
  pred.you(
    me.info.id,
    me.info.team,
    me.info.role,
    new Map(roster(conn).players.map(p => [p.id, p.team])),
  );
  const [sent, guess, host, told]: [ArrayBuffer[], unknown[][], unknown[][], Told[]] = [
    ...([[], []] as [ArrayBuffer[], unknown[][]]),
    ...([[], []] as [unknown[][], Told[]]),
  ];
  let seen = 0;
  const feed = (k: number) => {
    for (; seen < conn.bins.length; seen++) {
      pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
    }
  };
  feed(0);
  for (let k = 0; k < n + LAG; k++) {
    if (k < n) {
      // Away from him: a body that moves is soft, and not the same on both sides (physics/crowd.ts).
      const yaw = Math.PI + Math.sin(k / 30) / 2;
      sent.push(encodeInput(pred.step({ keys: keys(k), yaw, pitch: 0.2 }, k * STEP)));
      guess.push(pick(pred.me(1)!));
    }
    // He does nothing more, once each has been seen: no second blow blurs it.
    if (throne.act === ACT.REST || (phase === PHASE.RAGE && throne.act === ACT.FIGHT)) {
      throne.go(ACT.REST, 200);
    }
    if (k >= LAG) {
      room.receive(conn, sent[k - LAG]);
    }
    room.tick();
    if (k >= LAG) {
      host.push(pick(me.state));
      const held = throne.jarl.held?.id === me.info.id;
      told.push(held ? 'held' : me.state.stun ? 'stun' : me.state.slow ? 'slow' : '');
    }
    feed(k);
  }
  /**
   * The ticks at which the client could not know yet: from a word of the host (a hold, a throw, a howl,
   * a point of health) to its coming, for the inputs already sent. A stumble or a howl that runs
   * out is no word: his own steps count it.
   */
  const blind = new Set<number>();
  told.forEach((t, k) => {
    const hurt = k > 0 && host[k].at(-1) !== host[k - 1].at(-1);
    if (k > 0 && (hurt || (t !== told[k - 1] && t !== ''))) {
      for (let j = 0; j <= LAG + 2 * SNAP_EVERY; j++) {
        blind.add(k + j);
      }
    }
  });
  const kept = told.map((_, k) => k).filter(k => !blind.has(k));
  return {
    guess: kept.map(k => guess[k]),
    host: kept.map(k => host[k]),
    count: (t: Told) => kept.filter(k => told[k] === t).length,
  };
};

describe('the own player predicted against the Jarl', () => {
  it.each([
    ['still', (): number => 0],
    [
      'pushing every key',
      (k: number) =>
        k < 50 ? 0 : FORWARD | SPRINT | LEFT | (k % 9 ? 0 : JUMP | DASH | USE | FIRE),
    ],
  ])('held then thrown, %s: agrees with the host exactly', (_, keys) => {
    const { guess, host, count } = run(PHASE.HUNT, keys);
    expect(count('held')).toBeGreaterThan(40);
    expect(count('stun')).toBeGreaterThan(30);
    expect(count('')).toBeGreaterThan(40);
    expect(guess).toEqual(host);
  });

  it('slowed by the howl: agrees with the host exactly', () => {
    const { guess, host, count } = run(PHASE.RAGE, k => FORWARD | SPRINT | (k % 50 ? 0 : JUMP));
    expect(count('slow')).toBeGreaterThan(80);
    expect(guess).toEqual(host);
  });
});
