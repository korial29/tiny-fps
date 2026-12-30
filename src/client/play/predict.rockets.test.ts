// The wrist laser's rockets, locked under LASER_ROCKETS_RANK in a ranked room (the user, 2026-12-30),
// predicted as the host plays them for a Hunter who joins a match under way, falls, comes back and is promoted at its end.
import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { ROOFTOPS } from '../../shared/map';
import { LASER_ROCKETS_RANK } from '../../shared/rank/data';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { REPEATER_ROCKETS, REPEATER_ROUNDS } from '../../shared/repeater/constants';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { join, peer, roster } from '../../../test/room';
import { STEP } from '../../../test/predict';
import { createPredictor } from './predict';

const FIELDS = ['flak', 'shells', 'flaked', 'shots', 'cool', 'burst', 'loading', 'x', 'y', 'z'];
const pick = (p: PlayerState) => JSON.stringify(FIELDS.map(f => +(p[f as keyof PlayerState] ?? 0)));

const LAG = 4;
const LASER = KEY.RAIL | KEY.RIFLE;

/** He fires salvos and presses G now and then; put down after his input DOWN, his rank `to` told after PROMOTED at the match's end. */
const [N, DOWN, PROMOTED] = [420, 150, 330];
const run = (rank: number, to = rank) => {
  const room = new Room({ ranked: true, bots: 0, mode: 'zone' }, ROOFTOPS);
  // Someone plays already: he comes late.
  join(room, 'first');
  for (let k = 0; k < 90; k++) {
    room.tick();
  }
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me', rank, role: ROLE.HUNTER }));
  const me = room['peers'].get(conn)!;
  const pred = createPredictor(room.world);
  const told = () => {
    const { players } = roster(conn);
    const own = players.find(p => p.id === me.info.id)!;
    pred.you(own.id, own.team, own.role, new Map(players.map(p => [p.id, p.team])), own.rank);
  };
  told();
  const spawned = { ...me.state };
  const sent: ArrayBuffer[] = [];
  const mine: (string | undefined)[] = [];
  const differ: number[] = [];
  let seen = 0;
  let checked = 0;
  for (let k = 0; k < N + LAG; k++) {
    if (k < N) {
      const keys = LASER | (k % 50 < 25 ? KEY.FIRE : 0) | (k % 35 === 5 ? KEY.SPECIAL : 0);
      sent.push(encodeInput(pred.step({ keys, yaw: 0, pitch: 0 }, k * STEP)));
      const own = pred.me(1);
      mine.push(own && pick(own));
    }
    const j = k - LAG;
    if (j >= 0) {
      room.receive(conn, sent[j]);
    }
    room.tick();
    if (j >= 0) {
      // The news of his fall takes its way to him.
      if (mine[j] && !(j > DOWN && j <= DOWN + LAG + 2)) {
        checked++;
        if (mine[j] !== pick(me.state)) {
          differ.push(j);
        }
      }
      if (j === DOWN) {
        room['harm'](me, Infinity);
      }
      if (j === PROMOTED && to !== rank) {
        room['ctf'].over = true;
        room.receive(conn, JSON.stringify({ t: 'body', body: 0, role: ROLE.HUNTER, rank: to }));
        room['ctf'].over = false;
        told();
      }
    }
    for (; seen < conn.bins.length; seen++) {
      pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
    }
  }
  const last = { ...me.state };
  room['restart']([...room['peers'].values()] as never);
  return { differ, checked, spawned, last, next: { ...me.state } };
};

describe('the wrist laser’s rockets predicted by rank', () => {
  it('carries none under rank 7 and all of them from it, for a late joiner, through a death', () => {
    for (const [rank, rockets] of [
      [2, 0],
      [LASER_ROCKETS_RANK - 1, 0],
      [LASER_ROCKETS_RANK, REPEATER_ROCKETS],
    ]) {
      const { differ, checked, spawned, last } = run(rank);
      expect(differ, `rank ${rank}`).toEqual([]);
      expect(checked).toBeGreaterThan(350);
      expect(spawned).toMatchObject({ flak: REPEATER_ROUNDS, shells: rockets });
      expect(last.flak).toBeLessThan(REPEATER_ROUNDS);
      // Some launched since his return, where he has any.
      expect(last.shells, `rank ${rank}`).toBeLessThanOrEqual(Math.max(0, rockets - 1));
    }
  });

  it('agrees through a promotion, whose rockets come with the next spawn', () => {
    const { differ, last, next } = run(LASER_ROCKETS_RANK - 1, LASER_ROCKETS_RANK);
    expect(differ).toEqual([]);
    expect(last.shells).toBe(0);
    expect(next).toMatchObject({ flak: REPEATER_ROUNDS, shells: REPEATER_ROCKETS });
  });
});
